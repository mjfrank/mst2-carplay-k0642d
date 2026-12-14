"""List (and optionally extract) a QNX image file system. Read-only parser, no execution.
usage: ifs_ls.py <file> <imagefs offset> [<extract path> <out file>]"""
import struct, sys, stat

def parse(b, base):
    assert b[base:base + 7] == b'imagefs', 'no imagefs signature'
    flags = b[base + 7]
    image_size, hdr_dir_size, dir_offset = struct.unpack_from('<III', b, base + 8)
    mount = b[base + 0x48:base + 0x48 + 64].split(b'\0')[0]
    entries = []
    o = base + dir_offset
    end = base + hdr_dir_size
    while o < end:
        size, ext, ino, mode, gid, uid, mtime = struct.unpack_from('<HHIIIII', b, o)
        if size == 0: break
        if stat.S_ISREG(mode):
            off, fsize = struct.unpack_from('<II', b, o + 24)
            name = b[o + 32:o + size].split(b'\0')[0].decode('latin1')
            entries.append(('f', name, off, fsize, mode))
        elif stat.S_ISDIR(mode):
            name = b[o + 24:o + size].split(b'\0')[0].decode('latin1')
            entries.append(('d', name, 0, 0, mode))
        elif stat.S_ISLNK(mode):
            soff, ssize = struct.unpack_from('<HH', b, o + 24)
            name = b[o + 28:o + size].split(b'\0')[0].decode('latin1')
            target = b[o + 24 + soff:o + 24 + soff + ssize].decode('latin1')
            entries.append(('l', f'{name} -> {target}', 0, 0, mode))
        else:
            entries.append(('?', f'mode {mode:o}', 0, 0, mode))
        o += size
    return flags, image_size, mount.decode('latin1'), entries

if __name__ == '__main__':
    b = open(sys.argv[1], 'rb').read()
    base = int(sys.argv[2], 0)
    flags, size, mount, entries = parse(b, base)
    if len(sys.argv) == 5:
        for kind, name, off, fsize, mode in entries:
            if kind == 'f' and name == sys.argv[3]:
                open(sys.argv[4], 'xb').write(b[base + off:base + off + fsize]); print('extracted', name, fsize); break
        else:
            print('not found')
    else:
        print(f'flags {flags:#x} size {size:#x} mount {mount!r} entries {len(entries)}')
        for kind, name, off, fsize, mode in entries:
            print(kind, f'{fsize:>9}', name)
