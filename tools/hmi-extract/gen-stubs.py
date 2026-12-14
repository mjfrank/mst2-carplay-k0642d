"""Generate the compile-only HMI stubs LOCALLY from your own MIBHMI.jxe. Read-only; nothing is executed, nothing is
committed. The stubs reconstruct only the VW/OSGi API surface the bundle needs and must never be published - they are
derived from the firmware. This generator itself contains only the NAMES the bundle already refers to in its source;
the kinds, superclasses and method/field descriptors are read from your ROM at generation time and written to the
(git-ignored) output folder.

usage: python3 -I gen-stubs.py <MIBHMI.jxe of the target unit> <output dir, e.g. hmi/stubs-k0642d>
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rom_classes import Rom, load

# className (slash form) -> (member names the bundle uses). Super links honoured only within this set.
# These names already appear in the HMI bundle's own source; no firmware data is embedded here.
NEEDED = {
    'de/vw/mib/asl/api/navbap/ASLNavBAPFactory': ['getNavBAPApi'],
    'de/vw/mib/asl/api/navbap/ASLNavBAPAPI': ['updateBapDistanceToDestination', 'updateBapDistanceToNextManeuver',
                                              'updateBapTimeToDestinationRTT', 'updateBapTurnToInfo', 'updateBapLaneGuidance'],
    'de/vw/mib/asl/api/navbap/INavLaneGuidanceDataNavBap': ['getLaneDirection', 'getGuidanceInfo', 'getLaneDescription',
                                                            'getLaneMarkingLeft', 'getLaneMarkingRight', 'getLaneType', 'getLaneSideStreets'],
    'de/vw/mib/asl/framework/api/framework/ASLFrameworkFactory': ['getASLFrameworkAPI'],
    'de/vw/mib/asl/framework/api/framework/ASLFrameworkAPI': ['getServices'],
    'de/vw/mib/asl/framework/api/framework/Services': ['getASLListManager', 'getASLPropertyManager', 'getASLThreadSwitch'],
    'de/vw/mib/genericevents/ThreadSwitchingTarget': ['enqueue'],
    'de/vw/mib/asl/internal/list/ASLListManager': ['getGenericASLList'],
    'de/vw/mib/asl/internal/list/impl/AbstractASLList': ['updateList'],
    'de/vw/mib/asl/internal/list/impl/GenericASLList': [],
    'de/vw/mib/asl/ASLPropertyManager': ['valueChangedInteger'],
    'de/vw/mib/asl/framework/internal/framework/GenericCollector': ['<init>', 'setIntItem', 'setStringItem'],
    'de/vw/mib/asl/framework/internal/framework/ServiceManager': ['eventMain', 'mGenericEventFactory'],
    'de/vw/mib/genericevents/EventGeneric': [],
    'de/vw/mib/genericevents/GenericEvents': ['getEventDispatcher'],
    'de/vw/mib/genericevents/EventFactory': ['newEvent'],
    'de/vw/mib/genericevents/EventDispatcherHSM': ['sendSafe'],
    'org/osgi/framework/BundleContext': [],
    'org/osgi/framework/BundleActivator': ['start', 'stop'],
}
ALLOWED = set(NEEDED) | {'java/lang/String', 'java/lang/Object', 'java/lang/Runnable'}
HEADER = ("// Compile-only stub, GENERATED LOCALLY from your own MIBHMI.jxe by tools/hmi-extract/gen-stubs.py.\n"
          "// Derived from the firmware - never commit or publish. Signatures only, no VW code, never deployed.\n")
PRIM = {'V': 'void', 'Z': 'boolean', 'B': 'byte', 'C': 'char', 'S': 'short', 'I': 'int', 'J': 'long', 'F': 'float', 'D': 'double'}


def jtype(desc, i):
    arr = ''
    while desc[i] == '[':
        arr += '[]'; i += 1
    c = desc[i]
    if c in PRIM:
        return PRIM[c] + arr, i + 1
    if c == 'L':
        j = desc.index(';', i)
        return desc[i + 1:j].replace('/', '.') + arr, j + 1, desc[i + 1:j]
    raise ValueError(desc)


def refs_ok(desc):
    i, out = 0, True
    while i < len(desc):
        c = desc[i]
        if c == '[':
            i += 1; continue
        if c == 'L':
            j = desc.index(';', i)
            if desc[i + 1:j] not in ALLOWED:
                return False
            i = j + 1
        else:
            i += 1
    return True


def params_ret(desc):
    assert desc[0] == '('
    end = desc.index(')')
    args, i = [], 1
    while i < end:
        t = jtype(desc, i); args.append(t[0]); i = t[1]
    ret = jtype(desc, end + 1)[0]
    return args, ret


def default(ret):
    if ret == 'void':
        return ''
    if ret == 'boolean':
        return 'return false;'
    if ret in ('byte', 'char', 'short', 'int', 'long', 'float', 'double'):
        return 'return 0;'
    return 'return null;'


def main(jxe, outdir):
    rom = Rom(load(jxe))
    written = 0
    for name, members in NEEDED.items():
        hs = [h for h in rom.class_header(name) if h['superclass'] or name == 'java/lang/Object']
        if len(hs) != 1:
            raise SystemExit(f'cannot resolve {name} in {jxe}: {len(hs)} headers')
        h = hs[0]
        is_iface = bool(h['modifiers'] & 0x200)
        decl = {}
        for n, d, m, _ in rom.members(h['start'], h['size']):
            decl.setdefault(n, []).append((d, m))
        pkg = os.path.dirname(name).replace('/', '.')
        cls = os.path.basename(name)
        ext = ''
        sup = h['superclass']
        if sup in NEEDED:
            ext = f' extends {sup.replace("/", ".")}'
        lines = [HEADER, f'package {pkg};', '']
        kw = 'interface' if is_iface else ('final class' if (h['modifiers'] & 0x10 and not is_iface) else 'class')
        lines.append(f'public {kw} {cls}{ext} {{')
        emitted = set()
        for mn in members:
            for d, m in decl.get(mn, []):
                if not refs_ok(d):
                    continue
                static = bool(m & 0x8)
                if d.startswith('('):          # method or constructor
                    args, ret = params_ret(d)
                    sig = (mn, tuple(args))
                    if sig in emitted:
                        continue
                    emitted.add(sig)
                    ps = ', '.join(f'{t} a{k}' for k, t in enumerate(args))
                    if mn == '<init>':
                        lines.append(f'    public {cls}({ps}){{}}')
                    elif is_iface:
                        lines.append(f'    {ret} {mn}({ps});')
                    else:
                        lines.append(f'    public {"static " if static else ""}{ret} {mn}({ps}){{ {default(ret)} }}')
                else:                          # field
                    if mn in emitted:
                        continue
                    emitted.add(mn)
                    ft = jtype(d, 0)[0]
                    lines.append(f'    public {"static " if static else ""}{ft} {mn};')
        lines.append('}')
        f = os.path.join(outdir, name + '.java')
        os.makedirs(os.path.dirname(f), exist_ok=True)
        open(f, 'w').write('\n'.join(lines) + '\n')
        written += 1
    print(f'generated {written} stubs into {outdir} (git-ignored; do not publish)')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    main(sys.argv[1], sys.argv[2])
