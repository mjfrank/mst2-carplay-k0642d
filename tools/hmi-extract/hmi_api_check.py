"""usage: python3 -I hmi_api_check.py <MIBHMI.jxe of the target> [<MIBHMI.jxe of P0879D for comparison>]
Resolve J9 ROM method signatures: a J9ROMMethod starts with two self-relative pointers (name, signature) to J9UTF8
strings. For every method name the bundle calls, find words that point to the name string and read the signature next to it."""
import struct, zipfile
from collections import defaultdict

names = ['getNavBAPApi', 'updateBapDistanceToNextManeuver', 'updateBapTurnToInfo', 'updateBapTimeToDestinationRTT',
         'updateBapDistanceToDestination', 'updateBapLaneGuidance', 'getASLFrameworkAPI', 'getServices', 'getASLThreadSwitch',
         'enqueue', 'getASLListManager', 'getGenericASLList', 'updateList', 'getASLPropertyManager', 'valueChangedInteger',
         'setIntItem', 'setStringItem', 'getEventDispatcher', 'sendSafe', 'newEvent',
         'getLaneDirection', 'getGuidanceInfo', 'getLaneDescription', 'getLaneMarkingLeft', 'getLaneMarkingRight', 'getLaneType', 'getLaneSideStreets']

def utf8_at(rom, at):
    n = struct.unpack_from('<H', rom, at)[0]
    if n > 400 or at + 2 + n > len(rom): return None
    return rom[at + 2:at + 2 + n].decode('latin1')

def sigs(rom):
    targets = {}
    for n in names:
        b = struct.pack('<H', len(n)) + n.encode()
        i = rom.find(b)
        while i >= 0:
            targets[i] = n; i = rom.find(b, i + 1)
    out = defaultdict(set)
    words = struct.unpack_from(f'<{len(rom) // 4}i', rom, 0)
    for k, w in enumerate(words):
        p = k * 4
        t = p + w
        if t in targets and k + 1 < len(words):
            s = utf8_at(rom, p + 4 + words[k + 1]) if 0 <= p + 4 + words[k + 1] < len(rom) else None
            if s and s.startswith('('):
                out[targets[t]].add(s)
    return out

import sys
files = sys.argv[1:]
if not files or len(files) > 2: raise SystemExit(__doc__)
res = []
for f in files:
    with zipfile.ZipFile(f) as z:
        res.append(sigs(z.read('rom.classes')))
missing = 0
for n in names:
    have = sorted(res[0][n])
    if not have: missing += 1
    line = f"{'OK  ' if have else 'MISS'} {n}: {have}"
    if len(res) == 2:
        ref = set(res[1][n])
        line += '' if ref <= set(have) else f"  (reference also has {sorted(ref - set(have))})"
    print(line)
print(f"{len(names) - missing} of {len(names)} methods found")
raise SystemExit(1 if missing else 0)
