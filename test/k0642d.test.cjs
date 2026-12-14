'use strict';
// Tests fuer die Portierung auf MST2_EU_VW_K0642D (MU 0764). Nur synthetische Daten, keine Firmware-Bytes.
// Tests for the port to MST2_EU_VW_K0642D (MU 0764). Synthetic data only, no firmware bytes.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { analyzeFile } = require('../tools/analyze-firmware.cjs');
const { verifyReport } = require('../tools/verify-target.cjs');
const { patchProcman, stageConf } = require('../tools/build-stage.cjs');
const { header } = require('../tools/target-header.cjs');
const k = require('../targets/MST2_EU_VW_K0642D.json');
const p = require('../targets/MST2_EU_VW_P0879D.json');

function block(name, payload, type) {
  const h = Buffer.alloc(512);
  h.write(name.slice(0, 100)); h.write('0000644\0', 100); h.write('0000000\0', 108); h.write('0000000\0', 116);
  h.write(payload.length.toString(8).padStart(11, '0') + '\0', 124);
  h.write('00000000000\0', 136); h.fill(32, 148, 156); h.write(type, 156); h.write('ustar  \0', 257);
  const sum = [...h].reduce((a, b) => a + b, 0);
  h.write(sum.toString(8).padStart(6, '0') + '\0 ', 148);
  return Buffer.concat([h, payload, Buffer.alloc((512 - payload.length % 512) % 512)]);
}
async function analyze(t, data) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'delphi-k0642d-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const input = path.join(dir, 'synthetic.bin'); fs.writeFileSync(input, data);
  return analyzeFile(input);
}

test('analyzer reads GNU long-name entries (K0642D archive format)', async (t) => {
  const long = `extbin/apps.tmp/${'a'.repeat(120)}/file.txt`;
  const data = Buffer.concat([block('././@LongLink', Buffer.from(`${long}\0`), 'L'), block(long, Buffer.from('x'), '0'), Buffer.alloc(1024)]);
  const report = await analyze(t, data);
  assert.equal(report.entryCount, 1);
  assert.equal(report.entries[0].path, long);
});

test('analyzer refuses unsafe or dangling GNU long names', async (t) => {
  const unsafe = Buffer.concat([block('././@LongLink', Buffer.from('../evil\0'), 'L'), block('x', Buffer.from('x'), '0'), Buffer.alloc(1024)]);
  await assert.rejects(analyze(t, unsafe), /Unsafe/);
  const dangling = Buffer.concat([block('././@LongLink', Buffer.from('a/b\0'), 'L'), Buffer.alloc(1024)]);
  await assert.rejects(analyze(t, dangling), /without a following entry/);
  const twice = Buffer.concat([block('././@LongLink', Buffer.from('a/b\0'), 'L'), block('././@LongLink', Buffer.from('a/c\0'), 'L'), Buffer.alloc(1024)]);
  await assert.rejects(analyze(t, twice), /Repeated GNU long name/);
});

test('K0642D target is a complete description of its own train', () => {
  assert.equal(k.release, 'MST2_EU_VW_K0642D');
  assert.equal(k.muVersion, '0764');
  assert.equal(k.variant, 'STD2Nav_EU_VW');
  assert.equal(k.requiredEntries.length, p.requiredEntries.length);
  assert.equal(k.extbinAppsSHA256, '35a470f73cc25ea234fa6a4393253705c4ffe2d88d91fd5a611ac26cef80014b');
  assert.equal(k.systemImages.stdf.procmanCore.bytes, 6459);
  assert.deepEqual(k.knownVariants, {});   // die NavIgnore-Variante gehoert zu P0879D / the NavIgnore variant belongs to P0879D
  const rt = k.staticBindings.ipodDriverRuntime;
  assert.deepEqual([rt.ipodModule, rt.packetAddParamBlob, rt.identifyBuilderTable, rt.gpsBuilderSlot, rt.gpsBuilder, rt.controlMessageTable, rt.rejectCountOffset, rt.rejectCountCode],
    ['0x2616c', '0x1d024', '0xa7cf0', '0xa7da0', '0xa188', '0xab070', '0xa4', '0x123f4']);
  assert.equal(k.staticBindings.libiap2client.rawSendFileOffset, '0x131c');
  // libAirPlay ist in beiden Zuegen bytegleich: dieselben Bindungen / libAirPlay is byte-identical in both trains
  assert.deepEqual(k.staticBindings.libAirPlay, p.staticBindings.libAirPlay);
  const lib = (t, name) => t.requiredEntries.find((e) => e.path.endsWith(name)).sha256;
  assert.equal(lib(k, 'lib/libAirPlay.so'), lib(p, 'lib/libAirPlay.so'));
  assert.equal(lib(k, 'lib/libAirPlaySupport.so'), lib(p, 'lib/libAirPlaySupport.so'));
});

test('the two targets never accept each other', () => {
  const report = (t) => ({ archiveSHA256: t.extbinAppsSHA256, entries: t.requiredEntries.map((e) => ({ ...e })) });
  assert.equal(verifyReport(report(k), k).ok, true);
  assert.equal(verifyReport(report(p), k).ok, false);
  assert.equal(verifyReport(report(k), p).ok, false);
});

test('the hook header is generated per train', () => {
  const kh = header(k), ph = header(p);
  assert.match(kh, /#define DCC_TARGET_ID "MST2_EU_VW_K0642D_STD2Nav_EU_VW"/);
  assert.match(kh, /#define DCC_IPOD_MODULE_VADDR 0x2616cu/);
  assert.match(kh, /#define DCC_REJECT_COUNT_CODE_VADDR 0x123f4u/);
  assert.match(ph, /#define DCC_IPOD_MODULE_VADDR 0x302c0u/);
  assert.throws(() => header({ id: 'x', staticBindings: { ipodDriverRuntime: {} } }), /missing or invalid/);
  const stage = fs.readFileSync(path.join(__dirname, '..', 'tools', 'build-stage.cjs'), 'utf8');
  assert.match(stage, /MST2-TARGET:\$\{target\.id\}/);   // build-stage refuses hooks of another train
});

test('procman patcher accepts the K0642D MediaHandler line and keeps its start conditions', () => {
  const nav = ' -f  NavigationServer       -n"navigationserver"         -l99  -x5   -r               -c6 -a"-fcfg" -a"../cfg/NAV/v0/NC/Delphi/NavServer.cfg"';
  const carplay = ' -f  CarPlay                -n"carplay"                  -l20 -x10 -r   -c15';
  const services = ' -f  CarPlayServices        -n"carplayservices"          -l20 -x10 -r   -c15';
  const kMedia = ' -f  MediaHandler           -n"mediahandler"             -l20 -x10 -p12 -c0 -c1 -c2 -a"-c../cfg/MHConfig.cfg"';
  const pMedia = ' -f  MediaHandler           -n"mediahandler"             -l20 -x10 -p12 -c0         -a"-c../cfg/MHConfig.cfg"';
  const text = (media) => `##  core managers\n${media}\n${nav}\n${services}\n${carplay}\n`;
  const out = patchProcman(text(kMedia));
  assert.match(out, / -f {2}env +-n"mediahandler" +-l20 -x10 -p12 -c0 -c1 -c2 -a"LD_PRELOAD=[^"]+libmst2_eu_launch\.so" -a"MediaHandler" -a"-c\.\.\/cfg\/MHConfig\.cfg"/);
  assert.ok(out.includes(services));   // CarPlayServices bleibt unberuehrt / stays untouched
  assert.match(patchProcman(text(pMedia)), /-p12 -c0 {9}-a"LD_PRELOAD=/);
  assert.throws(() => patchProcman(`${text(kMedia)}${pMedia}\n`), /unrecognized/);
  assert.throws(() => patchProcman(out), /unrecognized/);
});

test('stage.conf names K0642D and offers no foreign runHMI.sh variant', () => {
  const conf = stageConf(k);
  assert.match(conf, /^TARGET_TRAIN='MST2_EU_VW_K0642D'$/m);
  assert.match(conf, /^TARGET_MU='0764'$/m);
  assert.match(conf, /^EXPECT_PROCMAN='6459 15129f8eba8858593f549437d0a9d6e43e8762d8fdf1dd01a0958f0b342204a9'$/m);
  assert.match(conf, /^HMI_VARIANTS='STOCK'$/m);
  assert.doesNotMatch(conf, /NAVIGNORE/);
});
