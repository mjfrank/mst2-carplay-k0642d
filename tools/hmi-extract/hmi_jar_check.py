"""Check a built HMI bundle jar against the MIBHMI.jxe of the target unit. Read-only; nothing is executed.
usage: python3 -I hmi_jar_check.py <mst2-eu-rgi-hmi.jar> <MIBHMI.jxe>
Every method/field reference and implemented interface outside the bundle (packages de/vw/, org/osgi/) must exist
in the ROM: owner class found, class/interface kind as referenced, member with the exact descriptor declared in the
owner or one of its superclasses, and every abstract method of an implemented VW interface implemented by the bundle."""
import os, struct, sys, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rom_classes import Rom, load

EXTERNAL = ('de/vw/', 'org/osgi/')


def parse_class(b):
    if struct.unpack_from('>I', b, 0)[0] != 0xCAFEBABE: raise ValueError('not a class file')
    n = struct.unpack_from('>H', b, 8)[0]
    cp, i, o = [None] * n, 1, 10
    while i < n:
        tag = b[o]
        if tag == 1:
            ln = struct.unpack_from('>H', b, o + 1)[0]; cp[i] = ('utf8', b[o + 3:o + 3 + ln].decode('utf-8')); o += 3 + ln
        elif tag in (3, 4): cp[i] = ('num',); o += 5
        elif tag in (5, 6): cp[i] = ('num',); o += 9; i += 1
        elif tag in (7, 8): cp[i] = ('class' if tag == 7 else 'string', struct.unpack_from('>H', b, o + 1)[0]); o += 3
        elif tag in (9, 10, 11, 12): cp[i] = ({9: 'field', 10: 'method', 11: 'imethod', 12: 'nat'}[tag],) + struct.unpack_from('>HH', b, o + 1); o += 5
        else: raise ValueError(f'constant tag {tag}')
        i += 1
    utf = lambda k: cp[k][1]
    cls = lambda k: utf(cp[k][1])
    this = cls(struct.unpack_from('>H', b, o + 2)[0])
    ic = struct.unpack_from('>H', b, o + 6)[0]
    ifaces = [cls(struct.unpack_from('>H', b, o + 8 + 2 * j)[0]) for j in range(ic)]
    refs = []
    for e in cp:
        if e and e[0] in ('field', 'method', 'imethod'):
            nat = cp[e[2]]
            refs.append((e[0], cls(e[1]), utf(nat[1]), utf(nat[2])))
    # declared methods of this class (for interface implementation checks)
    o += 8 + 2 * ic
    def skip_members(o):
        cnt = struct.unpack_from('>H', b, o)[0]; o += 2; out = []
        for _ in range(cnt):
            _, ni, di, ac = struct.unpack_from('>HHHH', b, o); o += 8
            out.append((utf(ni), utf(di)))
            for _ in range(ac):
                o += 6 + struct.unpack_from('>I', b, o + 2)[0]
        return o, out
    o, _ = skip_members(o)
    o, methods = skip_members(o)
    return this, ifaces, refs, methods


def main(jar, jxe):
    rom = Rom(load(jxe))
    headers = {}
    def header(name):
        if name not in headers:
            hs = [h for h in rom.class_header(name) if h['superclass'] or name == 'java/lang/Object']
            headers[name] = hs[0] if len(hs) == 1 else None
        return headers[name]
    def declared(name):
        h = header(name)
        return {(n, s): m for n, s, m, _ in rom.members(h['start'], h['size'])} if h else {}
    def find_member(owner, n, d):
        seen = 0
        while owner and owner.startswith(EXTERNAL) and seen < 20:
            if (n, d) in declared(owner): return owner
            h = header(owner); owner = h['superclass'] if h else None; seen += 1
        return None
    errors, checked = [], 0
    with zipfile.ZipFile(jar) as z:
        for entry in sorted(z.namelist()):
            if not entry.endswith('.class'): continue
            this, ifaces, refs, methods = parse_class(z.read(entry))
            for kind, owner, n, d in sorted(set(refs)):
                if not owner.startswith(EXTERNAL): continue
                checked += 1
                h = header(owner)
                if not h: errors.append(f'{this}: class {owner} not found'); continue
                is_iface = bool(h['modifiers'] & 0x200)
                if (kind == 'imethod') != is_iface and kind != 'field':
                    errors.append(f'{this}: {owner} referenced as {"interface" if kind == "imethod" else "class"} but is the other'); continue
                if not find_member(owner, n, d):
                    errors.append(f'{this}: {owner}.{n}{"" if d.startswith("(") else ":"}{d} missing')
            for itf in ifaces:
                if not itf.startswith(EXTERNAL): continue
                checked += 1
                h = header(itf)
                if not h or not h['modifiers'] & 0x200: errors.append(f'{this}: interface {itf} not found'); continue
                need = {(n, s) for (n, s), m in declared(itf).items() if s.startswith('(') and m & 0x400}
                miss = need - set(methods)
                if miss: errors.append(f'{this}: does not implement {itf} {sorted(miss)}')
                extra = {m for m in methods if m[0] not in ('<init>', '<clinit>')} - need
                if itf.endswith('NavBap') and extra and not need:
                    errors.append(f'{this}: {itf} has no abstract methods in the ROM')
    for e in errors: print('FAIL', e)
    print(f'{checked - len(errors)} of {checked} external references OK')
    return 1 if errors else 0


if __name__ == '__main__':
    if len(sys.argv) != 3: raise SystemExit(__doc__)
    raise SystemExit(main(sys.argv[1], sys.argv[2]))
