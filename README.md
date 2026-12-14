# MST2 CarPlay Maps – CarPlay-Navigation for Delphi-MST2 (EU, Train `MST2_EU_VW_K0642D`, MU 0764)

> [!NOTE]
> **Where this repository comes from (sources).** This is a port to an **older** EU software state. The actual development comes from two
> upstream projects, which serve as the source here:
> 1. **US original:** [`tehfalcon-vw/mst2-nar-carplay-maps`](https://github.com/tehfalcon-vw/mst2-nar-carplay-maps) (`MST2_US_VW_P0867D`, MIT),
>    which builds on [`cartellone99/delphi-carplay-cluster-bridge`](https://github.com/cartellone99/delphi-carplay-cluster-bridge) (MIT).
> 2. **EU fork:** [`Matze89x/mst2d-carplay-aid`](https://github.com/Matze89x/mst2d-carplay-aid) (`MST2_EU_VW_P0879D`) – the EU version this
>    repository is based on directly.
>
> **This repository (`mst2-carplay-k0642d`)** ports the EU work to the **older train `MST2_EU_VW_K0642D` (MU 0764)**, as fitted e.g. in the
> **VW Tiguan II from 2016 with AID 1**. Code and structure are taken almost unchanged from the sources; new here are only the target
> description for `K0642D`, the ARM hooks rebuilt for `K0642D`, the bundle compiled against the `K0642D` HMI, and an SD-autorun installer. The
> vehicle-test history of the betas (see below) belongs to the **source projects on `P0879D`/`P0867D`**, not to this port.

> [!IMPORTANT]
> **Only for the unit `MST2_EU_VW_K0642D` (EU, MU 0764, variant `STD2Nav_EU_VW`).**
> This repository is intended **exclusively for this software state**. It is **not for North America (US/NAR)**, not for the newer EU train
> `MST2_EU_VW_P0879D` (use the [EU fork repository](https://github.com/Matze89x/mst2d-carplay-aid) for that), and not for any other unit or
> train – not even for other EU trains. The installer refuses any other unit.
> **For US units please use the original repository:** <https://github.com/tehfalcon-vw/mst2-nar-carplay-maps>
>
> **And only with the first-generation cluster (Active Info Display, AID 1):** 12.3 inch, 1440×540 pixels, fitted from the start of
> production in 2016 up to calendar week 47/2018. **Not suitable** is the **AID 2 / "Digital Cockpit Pro"** (10.25 inch, 1280×480
> pixels, from calendar week 48/2018 and in the facelift from 2020). **Also not suitable:** the intermediate model **3G0 920 790 E** (from 2020, released between AID 1 and AID 2). The installer cannot check the cluster generation – you must make sure yourself.
>
> **Intended hardware:** a Delphi MST2 navigation unit whose version screen shows the train **`MST2_EU_VW_K0642D` (MU 0764)**, together with an
> **AID 1** (12.3″, 1440×540). The installer does not check part numbers – it recognises the unit only by the firmware files. The part-number
> figures from the source projects refer to their `P0879D` unit and are not re-verified for `K0642D` here.

> [!CAUTION]
> **Port in progress – not yet confirmed in any `K0642D` radio.** This fork is built and rehearsed **on a computer**; the first install into a
> real vehicle is under way (see below). **Proof of the cluster feature (guidance + map) for `K0642D` is still outstanding.**
> The vehicle tests mentioned below (beta 4/6 and beta.15–beta.18) come from the **source projects on `P0879D`** and are listed here only as
> provenance – they were **not** repeated on `K0642D`. Even there, CarPlay and the map in the cluster did not work reliably up to beta.18, and
> beta.18 is checked on a computer only. This project modifies startup files of the infotainment unit and can cause a
> boot loop. Try it only with stable power, a working root shell (serial console or Telnet), verified backups and a recovery
> method. Use at your own risk, for private use only.
> **If anything goes wrong we absolutely need the logs!** Please do not delete or tidy up anything: save the complete log folder on the SD card
> (`sd_lauf…_<ID>`) or the installer output and report it with a short description (without names of paired devices, without VIN and
> serial numbers). Without logs we cannot find the error.

## What it is

CarPlay turn guidance (arrows, street, distance, arrival time, lanes) and a secondary map video for the digital cockpit
(Active Info Display / Virtual Cockpit) on **Delphi MST2** navigation units **of the EU market**, here for the **older train
`MST2_EU_VW_K0642D` (MU 0764)**.

This repository is a **port (fork)** of the EU project
[`Matze89x/mst2d-carplay-aid`](https://github.com/Matze89x/mst2d-carplay-aid) (`MST2_EU_VW_P0879D`), which in turn is a continuation
of the North American original [`tehfalcon-vw/mst2-nar-carplay-maps`](https://github.com/tehfalcon-vw/mst2-nar-carplay-maps) (MIT license)
and builds on [`cartellone99/delphi-carplay-cluster-bridge`](https://github.com/cartellone99/delphi-carplay-cluster-bridge) (MIT license).
License and attribution notices are in [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE).
**All differences from the original** – what is new, what was removed, what stayed the same – are listed in
[`docs/AENDERUNGEN.md`](docs/AENDERUNGEN.md); the comparison of all data with the firmware files, including the dedicated section on
the older train `K0642D`, is in [`docs/FIRMWARE-ABGLEICH.md`](docs/FIRMWARE-ABGLEICH.md).
Also: the change history per beta in [`CHANGELOG.md`](CHANGELOG.md), the system manager's checksums (why length and CRC32 of `runHMI.sh` and
`procman_core.cfg` have to stay the same) in [`docs/INTEGRITAET.md`](docs/INTEGRITAET.md), the capture of the factory stream (from beta.13,
read-only, no picture data) in [`docs/MITSCHNITT.md`](docs/MITSCHNITT.md), the protection against boot loops (from beta.14) and the levels of the CarPlay hooks (from beta.18) in [`docs/SCHUTZ.md`](docs/SCHUTZ.md), the diagnosis with counters and `tools/diagnose.cjs` (from beta.15) in [`docs/DIAGNOSE.md`](docs/DIAGNOSE.md), the video profile with its settings file in [`docs/VIDEOPROFIL.md`](docs/VIDEOPROFIL.md), picture errors, frame rate and what was done about them in [`docs/BILDQUALITAET.md`](docs/BILDQUALITAET.md), related projects and licences in [`docs/QUELLEN.md`](docs/QUELLEN.md).

## Supported unit

There is **exactly one** target. The installer accepts only a unit whose files match the target description
[`targets/MST2_EU_VW_K0642D.json`](targets) exactly; on the slightest mismatch it does nothing.

| Train | MU | Variant | Cluster | Map window (video) | Status |
|---|---|---|---|---|---|
| `MST2_EU_VW_K0642D` | 0764 | `STD2Nav_EU_VW` | **AID 1 only:** 12.3″, 1440×540 | 1010×376 (see below) | compared against the firmware, built and rehearsed in a container; first vehicle install under way, cluster feature **not yet confirmed** |

For comparison: the newer EU train `MST2_EU_VW_P0879D` is served by the [EU fork](https://github.com/Matze89x/mst2d-carplay-aid)
(its target description [`targets/MST2_EU_VW_P0879D.json`](targets) is kept here for the comparison).

Not suitable: **second-generation cluster (AID 2)**, the **intermediate model 3G0 920 790 E (from 2020)**, all other trains (including other EU trains such as `P0879D`), US/NAR units, units without navigation, TechniSat/Preh units (train ends in `T`).

## Cluster (Active Info Display)

| | **AID 1 – suitable** | AID 2 – **not suitable** |
|---|---|---|
| Name | Active Info Display, 1st generation | Active Info Display, 2nd generation ("Digital Cockpit Pro") |
| Size | 12.3 inch, **1440×540** pixels | 10.25 inch, 1280×480 pixels |
| Fitted | start of production 2016 to calendar week 47/2018 | from calendar week 48/2018 (model year 2019) and in the facelift from 2020 |

(The firmware itself does not reveal the cluster generation.)

**Open point – map window and size information:** the program advertises an auxiliary display of **1010×376 pixels**, **244×91 mm**, safe
area 1010×248 from y = 58, to the iPhone. The pixel size 1010×376 comes from the source projects; the millimetre size and the safe area are taken over unchanged from the original. 244×91 mm is, by calculation, the area of a 10.25 inch panel in 8:3
format (AID 2); a 12.3 inch panel (AID 1) would be about 293×110 mm. Whether the 244×91 mm figure fits an AID 1 and how the iPhone applies the size
information (scale, font sizes) is **not verified in a vehicle** and was **not** adapted. Testers, please report what the map looks like in the
cluster (photo).

## What is verified – and what is not

Verified for `K0642D` (without a vehicle):
- **Comparison with the `K0642D` firmware:** the required files and the fixed addresses/function prologues of the hooks were checked
  against the `K0642D` update package; eight of the 18 addresses sit at a different place in `K0642D` and were re-determined for the target
  description (see [`docs/FIRMWARE-ABGLEICH.md`](docs/FIRMWARE-ABGLEICH.md)).
- The **HMI bundle** compiles against the `K0642D` unit's HMI (every stock method it calls exists in `K0642D`'s own `MIBHMI`).
- The **native ARM libraries** are built for `K0642D` and checked with `readelf`/`verify.sh` for shape and imports.
- Protocol, video and configuration building blocks pass the host tests (`npm test`, `ctest`) – code shared with the source projects.
- The **installer** (including the SD autorun) was rehearsed in a container on a mock file tree (with `mksh` and `dash`): check mode, install with double
  backup (unit and SD card), abort when the SD card is not writable, uninstall (originals restored byte for byte, nothing
  stays on the unit), refusal of modified files, rollback on errors, preservation of a community variant of `runHMI.sh` (NavIgnore).

**Not** verified for `K0642D`: anything in a vehicle. The first install into a real radio is under way; **guidance in the cluster, the
map video, CarPlay stability, fallback to the factory map and ignition cycles are not yet confirmed.**

**Provenance – vehicle tests of the source projects (on `P0879D`, not on `K0642D`):** five vehicle tests (beta 4 and beta 6 on two
vehicles, plus beta.15–beta.17 with a remote tester). Installation and uninstall ran cleanly every time. With beta 4/6 the radio switched
off shortly after an iPhone was connected and showed the blue "EMERGENCY UPDATE" screen (normal again after a restart); with beta.15–beta.17
it stayed stable. CarPlay and the map in the cluster did not work reliably there; beta.18 switches the hooks on in levels and is checked on a
computer only. Details: [`docs/FAHRZEUGTESTS.md`](docs/FAHRZEUGTESTS.md).

## Architecture

```text
iPhone (RGI messages)       -> iAP2 driver -> RGI decoder -> state file -> HMI bundle -> NavBAP -> cluster
iPhone (AirPlay stream 111) -> AirPlay hook -> H.264 -> MPEG-TS -> isoTX -> MOST -> cluster map
```

Details are in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). Only these files are modified (backed up first):
`cfg/iap2.cfg`, `hmi/HMI/runHMI.sh`, `hmi/HMI/config/bundles.properties` and `/etc/procman_core.cfg`. The payload lives
under `/extbin/apps/mst2-eu-carplay-maps`.

## Requirements

1. A unit with the train **exactly** `MST2_EU_VW_K0642D` (check the version screen) **and** a first-generation cluster (AID 1, 12.3″, 1440×540).
2. An **already working root shell** (serial console, Telnet, or the SD autorun of an already-installed activator). This project provides no unlock, no firmware and no signature bypass.
3. A FAT32 SD card or USB drive readable **and writable** by the unit (a second backup is stored there).
4. Stable power during installation and first boot.
5. A backup of the original software and a **recovery method you have tried beforehand**.

## Build

Firmware is **not** included. To build a package you need the unpacked stock firmware (`apps.tmp` from `EXTBIN_APPS.bin`) of the
train `MST2_EU_VW_K0642D`, the matching `STDF.bin` and an HMI bundle converted from `MIBHMI.jxe`.

The tools run in a Linux container (Node 22, Clang, LLD, CMake):

```sh
docker build -t mst2d-build:local tools/docker
docker run --rm -v "$PWD":/work -w /work mst2d-build:local sh -c '
  npm test &&
  cmake -S native/rgi   -B build/rgi   && cmake --build build/rgi   && ctest --test-dir build/rgi   &&
  cmake -S native/video -B build/video && cmake --build build/video && ctest --test-dir build/video &&
  TARGET=targets/MST2_EU_VW_K0642D.json sh native/delphi-qnx/build.sh && sh native/delphi-qnx/verify.sh'
```

HMI bundle (JDK 8 required, source level 1.3). The compile stubs are **generated locally from your own `MIBHMI.jxe`** and never
shipped (see [`tools/hmi-extract/`](tools/hmi-extract)):

```sh
sh hmi/test.sh
sh hmi/build-stubs.sh /path/to/MIBHMI.jxe /path/to/jdk8
```

**Verify the firmware against the target description:**

```sh
node tools/analyze-firmware.cjs EXTBIN_APPS.bin report.json
node tools/verify-target.cjs report.json targets/MST2_EU_VW_K0642D.json
node tools/verify-static-bindings.cjs targets/MST2_EU_VW_K0642D.json /path/to/apps.tmp
```

**Build an installable package:**

```sh
node tools/build-stage.cjs targets/MST2_EU_VW_K0642D.json \
  /path/to/apps.tmp /path/to/STDF.bin native/delphi-qnx/build hmi/build/mst2-eu-rgi-hmi.jar /path/to/empty/output-dir
```

**Rehearse the installer without a vehicle** (in the container, on a mock tree):

```sh
sh tools/rehearse-install.sh <stage-dir> <apps.tmp> <procman_core.cfg> [<community-runHMI.sh> [<read-only-dir>]]
```

## Install

Two routes. **Both require an already working root access** – this project provides no unlock.

### A) SD autorun via an already-installed activator (easiest)

If the radio already has a community activator that provides a **`delphi.sh` autorun** (e.g. the "Congo & Duke" activator, which runs
a `delphi.sh` at the root of the SD card as root at MMI startup), the SD card is enough:

1. Put the package at the root of the card, together with `delphi.sh` and the control file `mst2-carplay.conf`.
2. Set **`ACTION=install`** in `mst2-carplay.conf` (`restore` = roll the backup back and remove the patch, `off` = do nothing).
3. Insert the card and **fully reboot the MMI**. `delphi.sh` checks first (`install.sh --check`), installs only if the check passes,
   skips the install if the marker is already present, and then renames itself to `delphi.sh.done` (so it does not run again). Everything
   is logged to `delphi-install.log` on the card.
4. For the **cold boot** that loads the startup files, see the note at the end of this section.

### B) By hand over the root shell

1. Copy the package contents to the root of the card (`install.sh`, `uninstall.sh`, `stage.conf`, `payload/`, `patched/`).
2. Log in as root, keep the connection open for the first reboot, mount the card and check the path (`mount`).
3. **Check first, change nothing:**

   ```sh
   ksh /path/to/card/install.sh --check
   ```

4. If the check passes, disconnect the iPhone and install:

   ```sh
   ksh /path/to/card/install.sh
   ```

5. Only after "Installation completed successfully", remove the card and reboot the unit **manually**.

The installer **first checks that the SD card is writable**; if not, it aborts before anything on the unit is changed. Then it
verifies every affected file (size and, if `sha256sum` exists, SHA-256). **Every file that is modified or overwritten is backed
up twice** (and each copy is verified with `cmp`): on the unit in `/extbin/apps/mst2-eu-carplay-maps-backup` and additionally on
the SD card in `sd-backup/backup-<n>` (next to the installer, with a `MANIFEST.txt`). Only then does it copy and verify the
payload; on any error it restores the originals itself and leaves both backups in place. A known community variant of
`runHMI.sh` (an extra boot class path line, for example the NavIgnore dual navigation patch) is preserved; our jar is only
appended to the first assignment. **Since beta.12** `runHMI.sh` and `procman_core.cfg` are prepared at build time and have the
same length and CRC32 as the originals (the radio's SystemManager checksums them); the installer
only copies them and does not rewrite `runHMI.sh` on the radio.
**Since beta.14** the installer also checks that `/persistence` is writable (it holds the 15-byte journal of the boot-loop protection) and otherwise aborts before any change (exception: a file
`schutz-optional.txt` next to the installer).

> **Don't forget the cold boot.** The startup files (`procman_core.cfg`, `runHMI.sh`) load only on a **full cold boot** – switching
> on/off at the knob is just standby and is not enough. The first real boot afterwards is a **trial run**: if the radio does not stay up
> for at least 2 minutes during it, the project switches itself off on the 3rd one. Details and limits: [`docs/SCHUTZ.md`](docs/SCHUTZ.md).

## Uninstall / recover

With the card mounted and a root shell:

```sh
ksh /path/to/card/uninstall.sh
```

Via the SD autorun, **`ACTION=restore`** in `mst2-carplay.conf` (and a `delphi.sh.done` renamed back to `delphi.sh`) does the same.

The uninstaller restores the four stock files and verifies them, stores a copy of the on-unit backup on the SD card
(`sd-backup/vor-deinstallation-<n>`) and then removes **everything of this project from the unit**: the payload **and** the
backup on the unit. Finally it checks that nothing is left. **The backups on the SD card are kept for analysis.** If the HMI
does not start but the root shell still works, run `uninstall.sh` first. If no shell is reachable any more, only the recovery
method you prepared beforehand remains.

## Volunteer testers

We are looking for testers with exactly this unit (`MST2_EU_VW_K0642D`, AID 1). Procedure, requirements and what to report: [`docs/TESTEN.md`](docs/TESTEN.md).

## What this repository does not contain

No firmware, no signing material, no map data, no vendor files, no files derived from the firmware (no HMI stubs either – those are
generated locally), no Telnet or console unlock (also no files of the community unlocks such as
Congo/Duke or NavIgnore), no code or text of other projects except the MIT-licensed original (see [`docs/QUELLEN.md`](docs/QUELLEN.md)), no vehicle or personal data. A
check script in the development workflow prevents such files from being committed by accident. Contributions must not contain
any of this either.

## License and trademarks

The source is available under the [MIT License](LICENSE). Volkswagen, Audi, Apple, CarPlay and other trademarks belong to their
respective owners. This is an independent community project.
