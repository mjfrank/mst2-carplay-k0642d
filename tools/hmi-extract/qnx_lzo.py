"""Decompress an LZO-compressed QNX boot image (startup header flags1 bit 0x08) into a plain image file system.
Read-only, pure Python LZO1X decoder (classic lzo1x_d.ch control flow). Nothing is executed.
usage: qnx_lzo.py <compressed.ifs> <out.imagefs>"""
import struct, sys


def lzo1x(src):
    out = bytearray()
    ip = 0
    n = len(src)

    def ext(ip, base):
        t = 0
        while src[ip] == 0:
            t += 255; ip += 1
        return t + base + src[ip], ip + 1

    def copy_match(dist, length):
        start = len(out) - dist
        if start < 0: raise ValueError('lookbehind overrun')
        if dist >= length:
            out.extend(out[start:start + length])
        else:
            for i in range(length):
                out.append(out[start + i])

    state_first = False
    t = 0
    if src[0] > 17:
        t = src[0] - 17; ip = 1
        if t < 4:
            out.extend(src[ip:ip + t]); ip += t
            t = src[ip]; ip += 1
            mode = 'match'
        else:
            out.extend(src[ip:ip + t]); ip += t
            mode = 'first'
    else:
        mode = 'outer'
    while True:
        if mode == 'outer':
            t = src[ip]; ip += 1
            if t < 16:
                if t == 0: t, ip = ext(ip, 15)
                out.extend(src[ip:ip + t + 3]); ip += t + 3
                mode = 'first'
                continue
            mode = 'match'
        if mode == 'first':
            t = src[ip]; ip += 1
            if t < 16:
                dist = 1 + 0x800 + (t >> 2) + (src[ip] << 2); ip += 1
                copy_match(dist, 3)
                mode = 'done'
            else:
                mode = 'match'
        if mode == 'match':
            if t >= 64:
                dist = 1 + ((t >> 2) & 7) + (src[ip] << 3); ip += 1
                copy_match(dist, (t >> 5) + 1)
            elif t >= 32:
                t &= 31
                if t == 0: t, ip = ext(ip, 31)
                d = src[ip] | (src[ip + 1] << 8); ip += 2
                copy_match(1 + (d >> 2), t + 2)
            elif t >= 16:
                high = (t & 8) << 11
                t &= 7
                if t == 0: t, ip = ext(ip, 7)
                d = src[ip] | (src[ip + 1] << 8); ip += 2
                dist = high + (d >> 2)
                if dist == 0:
                    return bytes(out)            # end of stream
                copy_match(dist + 0x4000, t + 2)
            else:
                dist = 1 + (t >> 2) + (src[ip] << 2); ip += 1
                copy_match(dist, 2)
            mode = 'done'
        if mode == 'done':
            t = src[ip - 2] & 3
            if t == 0:
                mode = 'outer'; continue
            out.extend(src[ip:ip + t]); ip += t
            t = src[ip]; ip += 1
            mode = 'match'
        if ip > n: raise ValueError('input overrun')


def decompress_image(b):
    sig, ver, f1, f2, hsz, mach, sva, bias, ipa, rpa, rsz, ssz, stsz, ifpa, ifsz = struct.unpack_from('<IHBBHHIIIIIIIII', b, 0)
    if sig != 0x00ff7eeb: raise ValueError('no QNX startup header')
    if (f1 >> 2) & 7 != 2: raise ValueError('not LZO-compressed')
    o = ssz
    out = bytearray()
    blocks = 0
    while True:
        length = (b[o] << 8) | b[o + 1]; o += 2
        if length == 0: break
        out += lzo1x(b[o:o + length]); o += length; blocks += 1
    if len(out) != ifsz: raise ValueError(f'size mismatch: {len(out):#x} != {ifsz:#x}')
    return bytes(out), blocks


if __name__ == '__main__':
    data, blocks = decompress_image(open(sys.argv[1], 'rb').read())
    open(sys.argv[2], 'xb').write(data)
    print(f'{blocks} blocks, {len(data)} bytes, imagefs signature: {data[:7]!r}')
