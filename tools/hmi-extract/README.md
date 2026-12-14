# MIBHMI.jxe aus dem Update-Paket holen / getting MIBHMI.jxe out of the update package

Delphi MST2 mounts `/ifs1` from `/extbin/apps/bin/vwjxe.ifs` (`/ffs/etc/rc` in `STDF.bin`:
`MountIFS -f /extbin/apps/bin/vwjxe.ifs -T -m /ifs1`). That file is part of `EXTBIN_APPS.bin`: an LZO-compressed QNX
boot image holding `MIBHMI.jxe` and `delphi.jxe`. Read-only Python 3 scripts, nothing from the firmware is executed:

```sh
python3 -I tools/hmi-extract/qnx_lzo.py   <apps.tmp>/bin/vwjxe.ifs vwjxe.imagefs     # LZO1X, checks the size in the header
python3 -I tools/hmi-extract/ifs_ls.py    vwjxe.imagefs 0                             # list
python3 -I tools/hmi-extract/ifs_ls.py    vwjxe.imagefs 0 MIBHMI.jxe MIBHMI.jxe       # extract
python3 -I tools/hmi-extract/hmi_api_check.py MIBHMI.jxe [<MIBHMI.jxe of P0879D>]     # methods the HMI bundle calls
python3 -I tools/hmi-extract/hmi_jar_check.py <built bundle jar> MIBHMI.jxe            # every external reference of the jar
python3 -I tools/hmi-extract/gen-stubs.py MIBHMI.jxe hmi/stubs-k0642d                # local compile stubs (git-ignored)
```

The classes are in `rom.classes` (J9 ROM image), not in `.class` files; `hmi/build.sh` takes either a converted `MIBHMI.jar` or
the stub jar from `hmi/build-stubs.sh`, which first runs `gen-stubs.py` on your own `MIBHMI.jxe` (see `hmi/README.md`). The generated stubs are firmware-derived and git-ignored. Results for K0642D: see `docs/FIRMWARE-ABGLEICH.md`. **Never commit firmware or any file extracted or derived from it** (images, `.jxe`/`.jar`, the generated stubs); hashes and addresses are fine.
