#!/usr/bin/env node
'use strict';
// Erzeugt eine Ziel-Beschreibung (targets/*.json) fuer eine weitere Delphi-MST2-Firmware aus einer
// bestehenden Vorlage. Es werden nur Pruefsummen und Adressen berechnet bzw. geprueft; es wird nichts
// ausgefuehrt und keine Firmware weitergegeben.
//
// Generates a target description (targets/*.json) for another Delphi MST2 firmware from an existing
// template. It only computes/validates hashes and addresses; nothing is executed and no firmware
// is redistributed.
//
// Aufruf / Usage:
//   node tools/make-target.cjs --template targets/MST2_EU_VW_P0879D.json \
//     --apps <apps.tmp> --stdf <STDF.bin> --extbin <EXTBIN_APPS.bin> \
//     --id MST2_EU_VW_P0879D_STD2Nav_EU_VW --region EU --release MST2_EU_VW_P0879D \
//     --variant STD2Nav_EU_VW --mu 0879 --out targets/MST2_EU_VW_P0879D.json

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

function sha256(data) { return crypto.createHash('sha256').update(data).digest('hex'); }

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 2) {
    if (!argv[i].startsWith('--') || argv[i + 1] === undefined) throw new Error(`bad argument: ${argv[i]}`);
    out[argv[i].slice(2)] = argv[i + 1];
  }
  return out;
}

// ELF32 little endian: Dateioffset <-> virtuelle Adresse ueber die PT_LOAD-Segmente / file offset <-> virtual address via PT_LOAD
function elfSegments(data, name) {
  if (data.length < 52 || data.readUInt32BE(0) !== 0x7f454c46 || data[4] !== 1 || data[5] !== 1) {
    throw new Error(`${name}: not an ELF32 little-endian file`);
  }
  const phoff = data.readUInt32LE(28), phentsize = data.readUInt16LE(42), phnum = data.readUInt16LE(44);
  const segments = [];
  for (let i = 0; i < phnum; i += 1) {
    const base = phoff + i * phentsize;
    if (data.readUInt32LE(base) !== 1) continue;
    segments.push({ offset: data.readUInt32LE(base + 4), vaddr: data.readUInt32LE(base + 8), filesz: data.readUInt32LE(base + 16) });
  }
  if (!segments.length) throw new Error(`${name}: no PT_LOAD segment`);
  return segments;
}
function vaddrToOffset(segments, vaddr) {
  const s = segments.find((x) => vaddr >= x.vaddr && vaddr < x.vaddr + x.filesz);
  return s ? vaddr - s.vaddr + s.offset : -1;
}
function offsetToVaddr(segments, offset) {
  const s = segments.find((x) => offset >= x.offset && offset < x.offset + x.filesz);
  return s ? offset - s.offset + s.vaddr : -1;
}
function findAll(data, pattern) {
  const hits = [];
  for (let at = data.indexOf(pattern); at >= 0; at = data.indexOf(pattern, at + 1)) hits.push(at);
  return hits;
}
const hex = (n) => `0x${n.toString(16)}`;

function procmanCore(stdf, templateFile) {
  const marker = Buffer.from('##  core managers\n');
  const found = [];
  for (let start = stdf.indexOf(marker); start >= 0; start = stdf.indexOf(marker, start + 1)) {
    const end = stdf.indexOf(0xff, start);
    if (end < 0) continue;
    const text = stdf.subarray(start, end);
    // procman_core.cfg startet das HMI ueber runHMI.sh; die Werkmodus-Datei procman_mfg.cfg nicht / the core file starts the HMI via runHMI.sh, the factory-mode file does not
    if (text.includes(Buffer.from('runHMI.sh')) && text.includes(Buffer.from('MediaHandler')) && text.includes(Buffer.from('NavigationServer')) && text.includes(Buffer.from('CarPlay'))) found.push(text);
  }
  if (found.length !== 1) throw new Error(`procman_core.cfg: expected exactly one match in STDF, found ${found.length}`);
  return { path: templateFile.path, bytes: found[0].length, sha256: sha256(found[0]) };
}

function make(options) {
  const template = JSON.parse(fs.readFileSync(options.template, 'utf8'));
  const apps = path.resolve(options.apps);
  const result = JSON.parse(JSON.stringify(template));
  result.id = options.id;
  result.region = options.region;
  result.release = options.release;
  result.variant = options.variant;
  result.muVersion = options.mu;
  result.extbinAppsSHA256 = sha256(fs.readFileSync(options.extbin));
  result.sourceArchiveSHA256 = null;

  const notes = [];
  result.requiredEntries = template.requiredEntries.map((entry) => {
    const relative = entry.path.replace(/^extbin\/apps\.tmp\//, '');
    const data = fs.readFileSync(path.join(apps, ...relative.split('/')));
    const same = sha256(data) === entry.sha256;
    notes.push(`${same ? 'identisch/identical' : 'abweichend/different'}  ${relative}`);
    return { path: entry.path, bytes: data.length, sha256: sha256(data) };
  });

  const stdf = fs.readFileSync(options.stdf);
  result.systemImages = { stdf: { archivePath: options.stdfArchivePath || template.systemImages.stdf.archivePath, bytes: stdf.length, sha256: sha256(stdf), procmanCore: procmanCore(stdf, template.systemImages.stdf.procmanCore) } };

  // Statische Bindungen: Bibliotheken muessen bytegleich sein oder die Pruefung der Funktionsanfaenge muss bestehen
  const lib = (name) => fs.readFileSync(path.join(apps, 'lib', name));
  const entryHash = (rel) => result.requiredEntries.find((e) => e.path === `extbin/apps.tmp/${rel}`).sha256;
  const tmplHash = (rel) => template.requiredEntries.find((e) => e.path === `extbin/apps.tmp/${rel}`).sha256;
  // iAP2-Treiber und libiap2client: bytegleich -> Werte der Vorlage; sonst aus Symbolen und Codemustern ableiten (jede
  // Mehrdeutigkeit ist ein Abbruch). / iAP2 driver and libiap2client: byte-identical -> template values; otherwise derive
  // them from symbols and code patterns (any ambiguity stops).
  if (entryHash('lib/ipod-drvr-iap2.so') !== tmplHash('lib/ipod-drvr-iap2.so')) {
    const derived = deriveDriverBindings(lib('ipod-drvr-iap2.so'));
    result.staticBindings.ipodDriverRuntime = derived.runtime;
    result.staticBindings.ipodDrvrIap2.identifyRequestFileOffset = null;
    notes.push(...derived.notes);
  } else if (!template.staticBindings.ipodDriverRuntime.rejectCountOffset) {
    result.staticBindings.ipodDriverRuntime.rejectCountOffset = deriveDriverBindings(lib('ipod-drvr-iap2.so')).runtime.rejectCountOffset;
  }
  if (entryHash('lib/libiap2client.so') !== tmplHash('lib/libiap2client.so')) {
    const cli = lib('libiap2client.so');
    const name = template.staticBindings.libiap2client.rawSendExport;
    const value = dynamicSymbols(cli).get(name);
    const at = value === undefined ? -1 : vaddrToOffset(elfSegments(cli, 'libiap2client.so'), value);
    if (at < 0) throw new Error(`libiap2client.so: ${name} not found`);
    result.staticBindings.libiap2client.rawSendFileOffset = hex(at);
    notes.push(`libiap2client: ${name} bei Dateioffset / at file offset ${hex(at)}`);
  }
  const airplay = lib('libAirPlay.so');
  const segments = elfSegments(airplay, 'libAirPlay.so');
  for (const [name, binding] of Object.entries(template.staticBindings.libAirPlay)) {
    if (binding.prologue === undefined) continue;
    const at = vaddrToOffset(segments, Number.parseInt(binding.virtualAddress, 16));
    const have = at < 0 ? '' : airplay.subarray(at, at + binding.prologue.length / 2).toString('hex');
    if (have !== binding.prologue) throw new Error(`libAirPlay ${name}: prologue mismatch at ${binding.virtualAddress}`);
  }
  notes.push('libAirPlay: alle Funktionsanfaenge stimmen / all prologues match');

  const nav = fs.readFileSync(path.join(apps, 'bin', 'NavigationServer'));
  const navSegments = elfSegments(nav, 'NavigationServer');
  const prologue = Buffer.from(template.staticBindings.navigationServer.transportStreamPackagesReadyPrologue, 'hex');
  const hits = findAll(nav, prologue);
  if (!nav.includes(Buffer.from(template.staticBindings.navigationServer.isoTxPath))) throw new Error('NavigationServer: isoTX transport path missing');
  if (hits.length === 1) {
    const vaddr = offsetToVaddr(navSegments, hits[0]);
    if (vaddr < 0) throw new Error('NavigationServer: prologue is not inside a loadable segment');
    result.staticBindings.navigationServer.transportStreamPackagesReadyVirtualAddress = hex(vaddr);
    notes.push(`NavigationServer: Hook-Funktion bei Dateioffset ${hex(hits[0])} = virtuelle Adresse ${hex(vaddr)}`);
  } else {
    // Nur dokumentiert, von keinem Hook benutzt (der Video-Teil arbeitet ueber abgefangene Systemaufrufe).
    // Documentation only, no hook uses it (the video part works through intercepted system calls).
    result.staticBindings.navigationServer.transportStreamPackagesReadyVirtualAddress = null;
    result.staticBindings.navigationServer.transportStreamPackagesReadyPrologue = null;
    notes.push(`NavigationServer: Funktionsanfang der Vorlage ${hits.length}-mal gefunden, nicht gebunden (nur Dokumentation) / template prologue found ${hits.length} time(s), left unbound (documentation only)`);
  }
  return { result, notes };
}

// ELF-Abschnitte und dynamische Symbole / ELF sections and dynamic symbols
function sections(data) {
  const shoff = data.readUInt32LE(32), shentsize = data.readUInt16LE(46), shnum = data.readUInt16LE(48);
  const list = [];
  for (let i = 0; i < shnum; i += 1) {
    const b = shoff + i * shentsize;
    list.push({ type: data.readUInt32LE(b + 4), offset: data.readUInt32LE(b + 16), size: data.readUInt32LE(b + 20), link: data.readUInt32LE(b + 24), entsize: data.readUInt32LE(b + 36) });
  }
  return list;
}
function dynamicSymbols(data) {
  const all = sections(data);
  const dynsym = all.find((s) => s.type === 11);
  if (!dynsym) throw new Error('no .dynsym');
  const str = all[dynsym.link];
  const out = new Map();
  for (let o = dynsym.offset; o < dynsym.offset + dynsym.size; o += 16) {
    const nameOffset = data.readUInt32LE(o), value = data.readUInt32LE(o + 4), shndx = data.readUInt16LE(o + 14);
    if (!nameOffset || shndx === 0) continue;
    const start = str.offset + nameOffset;
    const name = data.subarray(start, data.indexOf(0, start)).toString('latin1');
    out.set(name, value);
  }
  return out;
}

// Leitet die Werte des iAP2-Treibers ab, auf die ipod_hook.c sich verlaesst. Jeder Wert muss eindeutig sein.
// Derives the iAP2 driver values ipod_hook.c relies on. Every value must be unambiguous.
const IDENT_SLOTS = 64;          // Eintraege von je 8 Byte in ident_info_funcs, die durchsucht werden / 8-byte entries searched
const GPS_PARAMETER_ID = 0x16;   // Identify-Parameter "LocationInformationComponent" (Wort 0 des Platzes / word 0 of the slot)
const RGI_GROUP = 0x52;
function deriveDriverBindings(drv) {
  const segs = elfSegments(drv, 'ipod-drvr-iap2.so');
  const sym = dynamicSymbols(drv);
  const notes = [];
  const need = (name) => {
    const value = sym.get(name);
    if (value === undefined) throw new Error(`ipod-drvr-iap2.so: symbol ${name} missing`);
    return value;
  };
  const module = need('ipod_module'), blob = need('packet_addparam_blob'), ident = need('ident_info_funcs'), control = need('iap2_ctrl_msg_table');
  const identAt = vaddrToOffset(segs, ident);
  if (identAt < 0) throw new Error('ipod-drvr-iap2.so: ident_info_funcs outside the file');
  const gps = [];
  for (let i = 0; i < IDENT_SLOTS; i += 1) {
    const at = identAt + i * 8;
    if (at + 8 > drv.length) break;
    if (drv.readUInt32LE(at) === GPS_PARAMETER_ID) gps.push({ slot: ident + i * 8, builder: drv.readUInt32LE(at + 4) });
  }
  if (gps.length !== 1) throw new Error(`ipod-drvr-iap2.so: expected one GPS slot (word 0 = 0x16), found ${gps.length}`);
  if (vaddrToOffset(segs, gps[0].builder) < 0) throw new Error('ipod-drvr-iap2.so: GPS builder outside the file');
  const groupAt = vaddrToOffset(segs, control + RGI_GROUP * 12);
  if (groupAt < 0 || !drv.subarray(groupAt, groupAt + 12).equals(Buffer.alloc(12))) throw new Error('ipod-drvr-iap2.so: message group 0x52 is not free');
  // Ablehnungszaehler in link_handle_payload: ldr rT,[rN,#off]; add rX,rT,#1; str rX,[rN,#off]; cmp rT,#5
  // Rejection counter in link_handle_payload: ldr rT,[rN,#off]; add rX,rT,#1; str rX,[rN,#off]; cmp rT,#5
  const counters = [];
  const text = segs[0];
  for (let at = text.offset; at + 16 <= text.offset + text.filesz; at += 4) {
    const w0 = drv.readUInt32LE(at);
    if ((w0 & 0x0ff00000) !== 0x05900000) continue;
    const rn = (w0 >>> 16) & 15, rt = (w0 >>> 12) & 15, imm = w0 & 0xfff;
    const w1 = drv.readUInt32LE(at + 4), w2 = drv.readUInt32LE(at + 8), w3 = drv.readUInt32LE(at + 12);
    if ((w1 & 0x0ff00fff) === 0x02800001 && ((w1 >>> 16) & 15) === rt
      && (w2 & 0x0fff0fff) === ((0x05800000 | (rn << 16) | imm) >>> 0)
      && (w3 & 0x0fffffff) === ((0x03500005 | (rt << 16)) >>> 0)) {
      counters.push({ vaddr: offsetToVaddr(segs, at), offset: imm });
    }
  }
  if (counters.length !== 1) throw new Error(`ipod-drvr-iap2.so: expected one rejection counter sequence, found ${counters.length}`);
  notes.push(`ipod-drvr-iap2.so: ipod_module ${hex(module)}, packet_addparam_blob ${hex(blob)}, ident_info_funcs ${hex(ident)}, iap2_ctrl_msg_table ${hex(control)}`);
  notes.push(`ipod-drvr-iap2.so: GPS-Platz / GPS slot ${hex(gps[0].slot)} -> ${hex(gps[0].builder)}; Gruppe / group 0x52 frei / free`);
  notes.push(`ipod-drvr-iap2.so: Ablehnungszaehler / rejection counter device+${hex(counters[0].offset)} (Code bei / code at ${hex(counters[0].vaddr)})`);
  return {
    notes,
    runtime: {
      ipodModule: hex(module),
      packetAddParamBlob: hex(blob),
      identifyBuilderTable: hex(ident),
      gpsBuilderSlot: hex(gps[0].slot),
      gpsBuilder: hex(gps[0].builder),
      controlMessageTable: hex(control),
      controlGroup52InitialBytes: '000000000000000000000000',
      rejectCountOffset: hex(counters[0].offset),
      rejectCountCode: hex(counters[0].vaddr),
    },
  };
}

function main(argv) {
  const o = parseArgs(argv);
  for (const key of ['template', 'apps', 'stdf', 'extbin', 'id', 'region', 'release', 'variant', 'mu', 'out']) {
    if (!o[key]) throw new Error(`missing --${key}`);
  }
  if (fs.existsSync(o.out)) throw new Error(`refusing to overwrite ${o.out}`);
  const { result, notes } = make(o);
  fs.writeFileSync(o.out, `${JSON.stringify(result, null, 2)}\n`, { flag: 'wx' });
  process.stdout.write(`${notes.join('\n')}\nGeschrieben / written: ${o.out}\n`);
}

if (require.main === module) {
  try { main(process.argv.slice(2)); } catch (error) { process.stderr.write(`${error.message}\n`); process.exitCode = 1; }
}
module.exports = { make, elfSegments, vaddrToOffset, offsetToVaddr, dynamicSymbols, deriveDriverBindings };
