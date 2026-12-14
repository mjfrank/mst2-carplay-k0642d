#include "dcc_qnx.h"
#include "dcc_identify.h"
#include "dcc_guard.h"
#include "dcc_stage.h"

#define DRIVER "/extbin/apps/lib/ipod-drvr-iap2.so"
#define READY "/dev/shmem/mst2-eu-rgi-ready"
#define LOG_FILE "/dev/shmem/mst2-eu-rgi.log"

/* Exact addresses of the stock iAP2 driver, generated from the target description (targets/<train>.json) by
 * tools/target-header.cjs into dcc_target.h: the build is for exactly one train (DCC_TARGET_ID). The containing
 * binary must first match the SHA-256 of that target. Runtime checks below then bind every writable table relative
 * to an exported symbol and refuse any other layout. */
#include "dcc_target.h"
#define IPOD_MODULE_VADDR DCC_IPOD_MODULE_VADDR
#define ADD_BLOB_VADDR DCC_ADD_BLOB_VADDR
#define IDENT_TABLE_VADDR DCC_IDENT_TABLE_VADDR
#define GPS_SLOT_VADDR DCC_GPS_SLOT_VADDR
#define GPS_BUILDER_VADDR DCC_GPS_BUILDER_VADDR
#define CONTROL_TABLE_VADDR DCC_CONTROL_TABLE_VADDR
#define RGI_GROUP 0x52u
#define RGI_COMPONENT 0x0010u
/* Rejection counter of the stock driver, found in link_handle_payload (P0879D: code 0x169b0, dev[0xb0]; K0642D: code
 * 0x123f4, dev[0xa4]): on every IdentificationRejected "n = dev[off]++; if (n > 5) { log; exit(-1); }" followed by
 * ident_info_reject_recv() and a new identification. Nothing else writes it, it is never reset, and
 * ident_info_reject_recv() knows only parameter IDs 6..24, so a rejected group 30 (our component) is never switched off
 * by the stock code. Offering it again every time would make mm-ipod exit on the 7th rejection. We offer it only while
 * the counter is still 0. The offset is checked at start against the instruction words at DCC_REJECT_COUNT_CODE_VADDR. */
#define REJECT_COUNT_OFFSET DCC_REJECT_COUNT_OFFSET
/* Kept in the binary so build-stage.cjs can refuse hooks built for another train. */
__attribute__((used)) static const char dcc_target_id[] = "MST2-TARGET:" DCC_TARGET_ID;
#define LOG_LIMIT 3000

struct message_info {
    const char *name;
    uint16_t flags;
    uint16_t reply;
    const void *parameters;
};
struct message_group {
    const char *name;
    struct message_info *info;
    uint32_t count;
};

static int (*stock_gps_builder)(void *,void *);
static int (*packet_add_blob)(void *,void *,unsigned,const void *,unsigned);
static struct message_info route_messages[5] = {
    [1] = {"RouteGuidanceUpdate",2,0,NULL},
    [2] = {"RouteGuidanceManeuverUpdate",2,0,NULL},
    [4] = {"RouteGuidanceLaneGuidanceInformation",2,0,NULL}
};
int dcc_relay_start(void);
static int guarded;          /* the guard let this part start */
static int relay_started;    /* the relay thread starts with the first identification, not in DT_INIT */

/* Appends one line (the file lives in RAM and starts empty after a reboot); starts over once it is too large. */
static void note(const char *text){
    int fd=open(LOG_FILE,O_WRONLY|O_CREAT,0666);
    off_t end;
    if(fd<0)return;
    end=lseek(fd,0,SEEK_END);
    if(end>LOG_LIMIT){close(fd);fd=open(LOG_FILE,O_WRONLY|O_CREAT|O_TRUNC,0666);if(fd<0)return;}
    write(fd,text,strlen(text));
    close(fd);
}
static void note_count(const char *text,uint32_t value){
    char line[96];size_t n=strlen(text);char digits[11];unsigned d=0;
    if(n>sizeof(line)-14)return;
    memcpy(line,text,n);
    if(value==0)digits[d++]='0';
    while(value&&d<10){digits[d++]=(char)('0'+value%10u);value/=10u;}
    while(d)line[n++]=digits[--d];
    line[n++]='\n';line[n]=0;
    note(line);
}

static int add_route_component(void *device,void *packet){
    static const DccIdentifyProfile profile={
        RGI_COMPONENT,"MST2 EUR Cluster",16,
        255,255,255,255,6,255,6
    };
    uint8_t payload[128];size_t bytes=0;int result=stock_gps_builder(device,packet);
    int fd;uint32_t rejected;
    if(result<0)return result;
    /* Repeated identification after a rejection: leave our component out so the driver cannot reach its limit. */
    rejected=device?*(volatile uint32_t *)((uintptr_t)device+REJECT_COUNT_OFFSET):0u;
    if(dcc_guard_killed()){
        fd=open(READY,O_WRONLY|O_CREAT|O_TRUNC,0666);
        if(fd>=0){write(fd,"omitted\n",8);close(fd);}
        note("kill switch file present, RGI component omitted\n");
        dcc_stage_event("ipod",dcc_stage_ms(),"identification: route guidance component omitted (kill switch)",0,0);
        return result;
    }
    if(rejected!=0u){
        fd=open(READY,O_WRONLY|O_CREAT|O_TRUNC,0666);
        if(fd>=0){write(fd,"omitted\n",8);close(fd);}
        note_count("iPhone rejected the identification, RGI component omitted; rejections so far: ",rejected);
        dcc_stage_event("ipod",dcc_stage_ms(),"identification: component omitted, the phone rejected an identification before, rejections",1,rejected);
        return result;
    }
    if(!relay_started){
        if(dcc_relay_start()!=0){
            fd=open(READY,O_WRONLY|O_CREAT|O_TRUNC,0666);
            if(fd>=0){write(fd,"omitted\n",8);close(fd);}
            note("EU RGI relay thread unavailable; component not offered\n");
            return result;
        }
        relay_started=1;
    }
    if(dcc_identify_component_payload(&profile,payload,sizeof(payload),&bytes)!=DCC_OK||
       packet_add_blob(device,packet,0x1e,payload,(unsigned)bytes)<0){
        note("RGI component rejected locally; stock Identify retained\n");
        return result;
    }
    fd=open(READY,O_WRONLY|O_CREAT|O_TRUNC,0666);
    if(fd>=0){write(fd,"offered\n",8);close(fd);}
    note("EU RGI component offered (rejections so far: 0)\n");
    dcc_stage_event("ipod",dcc_stage_ms(),"identification: route guidance component offered to the phone",0,0);
    dcc_guard_end("ipod");     /* the risky start-up window ended without a crash */
    return result;
}

void dcc_delphi_init(void){
    void *main_image=dlopen(NULL,RTLD_LAZY),*driver,*module,*blob,*ident,*control;
    uintptr_t base;uint32_t *slot;struct message_group *groups;
    if(!main_image||!dlsym(main_image,"ipod_log"))return;
    if(!(guarded=dcc_guard_start("ipod")))return;
    driver=dlopen(DRIVER,RTLD_LAZY|RTLD_GLOBAL);
    module=driver?dlsym(driver,"ipod_module"):NULL;
    blob=driver?dlsym(driver,"packet_addparam_blob"):NULL;
    ident=driver?dlsym(driver,"ident_info_funcs"):NULL;
    control=driver?dlsym(driver,"iap2_ctrl_msg_table"):NULL;
    if(!module||!blob||!ident||!control){note("EU symbols unavailable; stock behavior\n");return;}
    base=(uintptr_t)module-IPOD_MODULE_VADDR;
    if((uintptr_t)blob!=base+ADD_BLOB_VADDR||
       (uintptr_t)ident!=base+IDENT_TABLE_VADDR||
       (uintptr_t)control!=base+CONTROL_TABLE_VADDR){
        note("EU symbol layout mismatch; stock behavior\n");return;
    }
    {   /* The counter offset must be the one the stock code uses: ldr rT,[rN,#off]; add rX,rT,#1; str rX,[rN,#off]; cmp rT,#5 */
        const uint32_t *code=(const uint32_t *)(base+DCC_REJECT_COUNT_CODE_VADDR);
        if((code[0]&0x0ff00fffu)!=(0x05900000u|REJECT_COUNT_OFFSET)||(code[1]&0x0ff00fffu)!=0x02800001u||
           (code[2]&0x0ff00fffu)!=(0x05800000u|REJECT_COUNT_OFFSET)||(code[3]&0x0ff0ffffu)!=0x03500005u){
            note("EU rejection counter mismatch; stock behavior\n");return;
        }
    }
    slot=(uint32_t *)(base+GPS_SLOT_VADDR);
    groups=(struct message_group *)control;
    if(slot[0]!=0x16u||slot[1]!=base+GPS_BUILDER_VADDR||
       groups[RGI_GROUP].name||groups[RGI_GROUP].info||groups[RGI_GROUP].count){
        note("EU writable binding mismatch; stock behavior\n");return;
    }
    stock_gps_builder=(int (*)(void *,void *))(uintptr_t)slot[1];
    packet_add_blob=(int (*)(void *,void *,unsigned,const void *,unsigned))blob;
    {int fd=open(READY,O_WRONLY|O_CREAT|O_TRUNC,0666);if(fd>=0){write(fd,"pending\n",8);close(fd);}}  /* a new mm-ipod: nothing offered yet */
    groups[RGI_GROUP].info=route_messages;
    groups[RGI_GROUP].count=5;
    slot[1]=(uint32_t)(uintptr_t)add_route_component;
    note("EU iAP2 RGI bindings active, ");note(dcc_target_id);note("\n");
}

void dcc_ipod_fini(void){if(guarded)dcc_guard_end("ipod");}
