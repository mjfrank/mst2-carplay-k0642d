"""Locate J9 ROM class headers and their members in rom.classes. Read-only.
J9ROMClass starts: U32 romSize, U32 singleScalarStaticCount, SRP className, SRP superclassName, U32 modifiers, U32 extraModifiers,
U32 interfaceCount, SRP interfaces, U32 romMethodCount, SRP romMethods, U32 romFieldCount, SRP romFields.
J9ROMMethod / J9ROMFieldShape start: SRP name, SRP signature, U32 modifiers."""
import struct, sys, zipfile
from collections import defaultdict


def load(path):
    with zipfile.ZipFile(path) as z:
        return z.read('rom.classes')


class Rom:
    def __init__(self, rom):
        self.rom = rom
        self.words = struct.unpack_from(f'<{len(rom) // 4}i', rom, 0)

    def utf8(self, at):
        if at < 0 or at + 2 > len(self.rom): return None
        n = struct.unpack_from('<H', self.rom, at)[0]
        if n == 0 or n > 500 or at + 2 + n > len(self.rom): return None
        try:
            return self.rom[at + 2:at + 2 + n].decode('ascii')
        except UnicodeDecodeError:
            return None

    def srp(self, word_index):
        w = self.words[word_index]
        return None if w == 0 else word_index * 4 + w

    def utf8_positions(self, s):
        b = struct.pack('<H', len(s)) + s.encode()
        out, i = [], self.rom.find(b)
        while i >= 0:
            out.append(i); i = self.rom.find(b, i + 1)
        return out

    def class_header(self, name):
        """Return (start, romSize, super, modifiers, methodCount, fieldCount) of the class whose header names it."""
        targets = set(self.utf8_positions(name))
        hits = []
        for k in range(2, len(self.words) - 10):
            p = k * 4
            if p + self.words[k] not in targets: continue
            size = self.words[k - 2]
            if not (48 <= size < 4_000_000) or size % 4: continue
            sup_at = self.srp(k + 1)
            sup = self.utf8(sup_at) if sup_at is not None else None
            if sup_at is not None and (sup is None or '/' not in sup): continue
            mods = self.words[k + 2] & 0xffffffff
            if mods & 0xffff > 0x7fff or mods & ~0x0fffffff: continue
            mods &= 0xffff
            hits.append(dict(start=p - 8, size=size, superclass=sup, modifiers=mods,
                             interfaces=self.words[k + 4], methods=self.words[k + 6], fields=self.words[k + 8]))
        return hits

    def members(self, start, size):
        """All (name, signature, modifiers) records inside [start, start+size) with name/signature SRPs."""
        out = []
        for k in range(start // 4 + 12, (start + size) // 4 - 2):
            a, b = self.srp(k), self.srp(k + 1)
            if a is None or b is None or not (start <= a < start + size + 4_000_000 or True): continue
            name, sig = self.utf8(a), self.utf8(b)
            if not name or not sig: continue
            if not (sig.startswith('(') or sig[0] in 'BCDFIJSZL['): continue
            if not (name.replace('_', 'a').replace('$', 'a').replace('<', '').replace('>', '').isalnum()): continue
            out.append((name, sig, self.words[k + 2] & 0xffffffff, k * 4))
        return out


ACC = {0x1: 'public', 0x8: 'static', 0x10: 'final', 0x200: 'interface', 0x400: 'abstract'}


def describe(mods):
    return ' '.join(v for k, v in ACC.items() if mods & k) or hex(mods)


if __name__ == '__main__':
    r = Rom(load(sys.argv[1]))
    for name in sys.argv[2:]:
        for h in r.class_header(name):
            print(name, '| super', h['superclass'], '|', describe(h['modifiers']), hex(h['modifiers']),
                  '| methods', h['methods'], 'fields', h['fields'], 'size', h['size'], 'at', hex(h['start']))
