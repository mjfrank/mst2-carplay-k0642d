# Firmware-Abgleich für `MST2_EU_VW_P0879D`

**Deutsch zuerst – English version below: [English](#english).**

> **Nur für `MST2_EU_VW_P0879D`.** Alle Werte unten gehören zu genau diesem Software-Stand (Zug `MST2_EU_VW_P0879D`, MU `0879`,
> Variante `STD2Nav_EU_VW`). Andere Züge – auch andere EU-Züge – sind nicht abgedeckt, und der Installer lehnt sie ab.
> **Nicht für Nordamerika (US/NAR) gedacht** – dafür das Original-Repository verwenden: <https://github.com/tehfalcon-vw/mst2-nar-carplay-maps>.

## Was verglichen wurde

Die Zielbeschreibung [`targets/MST2_EU_VW_P0879D.json`](../targets/MST2_EU_VW_P0879D.json) wurde aus dem originalen
Firmwarepaket erzeugt und danach auf zwei unabhängigen Wegen gegen die Firmwaredateien geprüft:

1. **Offizieller Weg:** `tools/analyze-firmware.cjs` liest die Originaldatei `EXTBIN_APPS.bin` (2355 Einträge) ohne etwas
   zu entpacken oder auszuführen; `tools/verify-target.cjs` vergleicht den Bericht mit der Zielbeschreibung →
   **14 Pflichtdateien, 0 Fehler.**
2. **Feste Adressen:** `tools/verify-static-bindings.cjs` liest die entpackte Firmware und prüft **18 Werte**, auf die sich
   die Hooks verlassen → **18 von 18 bestanden.** Geprüft werden im iAP2-Treiber `ipod_module`, `packet_addparam_blob`,
   `ident_info_funcs`, `iap2_ctrl_msg_table`, der GPS-Slot (Wort 0 = `0x16`, Wort 1 = Funktionsadresse) und dass die
   Nachrichtengruppe `0x52` unbelegt ist; in `libiap2client` die rohe Sendefunktion; in `libAirPlay` alle acht
   Funktionsanfänge samt Symbol und der Schlüsselableitung; im `NavigationServer` die Transport-Funktion (genau ein
   Treffer, virtuelle Adresse `0x22b350`) und der Pfad `/dev/transport_server/spawn/isoTX`.

Zur Laufzeit prüfen die Hooks auf dem Gerät dieselben Adressen und Funktionsanfänge erneut und tun bei einer Abweichung nichts.

## Fingerabdrücke des Zielgeräts

`EXTBIN_APPS.bin` (SHA-256): `4241058e0d69dfdfaf1b0d7569b5cd42cf8db9c57037d3d6da6e3fbf91d6346c`

| Datei | Bytes | SHA-256 |
|---|---:|---|
| `lib/ipod-drvr-iap2.so` | 783.734 | `2cc1439bd71d3a394291915a8c324d87ce34e985b9be69237ed6905e64394425` |
| `lib/libiap2client.so` | 22.960 | `97854159b74cd401c5faa7e413635693bee0a8c94b6d9183abfdb9d3779004b9` |
| `lib/libAirPlay.so` | 160.384 | `ff1f00e43394c451c8578e4f7e237d0a58ebe9916a8d7b3e25e6132ff8392791` |
| `lib/libAirPlaySupport.so` | 671.036 | `464877138ba69efe1e4c0818bcdf508717a8c07d5b8d022abad2d094f0acea82` |
| `jar/dsiifc.jar` | 1.184.373 | `6a18114142295fe2bd7cf0b739f40e9ce082bbbaa272eb35e2bea02d4bf92341` |
| `cfg/iap2.cfg` | 6.886 | `8d881170f61f520d92108c75df5d07ffe494255716fd899efb7ec7c6c0b4af26` |
| `usr/bin/mm-ipod` | 51.796 | `9df103a24635cdf3a81bcb975861532b2ac8875ffeab75b814e059400d7e6b70` |
| `bin/MediaHandler` | 471.863 | `02cbb116229bfde7f349bfe575c151871bd638439ebd54bd14c7c0528683bf3b` |
| `hmi/HMI/runHMI.sh` | 12.222 | `915877546533cbac2c254e13cbd3d3f0f0fc573b44f5e55317edf4a7afbe83d1` |
| `hmi/HMI/config/bundles.properties` | 9.569 | `1a736f8df9a68c88e5492d2450c5c742910fc49fe95a110b83ef0b83be9c60ca` |
| `bin/CarPlay` | 644.087 | `7a80632c766769f1cb635d805aac3a7543d301f8bdf6d4e37c2ee71d608c54c0` |
| `bin/ClusterServices` | 694.751 | `66bce7f5966eebe7f2e8e2e64e2d7dae84c3fb5492ed3499b2d772c50108c549` |
| `bin/NavigationServer` | 4.902.196 | `0156dacc5bc15d2a8084ea73d11e1e7c0803ad54a5bc7130e24dbbeeaae621b7` |
| `bin/Most` | 1.346.199 | `e63919fc54a71b0a4fe2e550a773b38c061cd73589523c630b4b248bf6e63f94` |
| `STDF.bin` (Boot-Abbild / boot image) | 10.092.544 | `ca4f7ac7264d6fd604f8339ecbedc5793f901fe39ab61986bd89d59367512caf` |
| `procman_core.cfg` (in `STDF.bin`) | 6.444 | `8dcf305d609bda78910814e9b090e51816c0c14d09d613b80b20a6d1de3bd7cf` |

Der Installer prüft die vier Dateien, die er ändert (`iap2.cfg`, `runHMI.sh`, `bundles.properties`, `procman_core.cfg`), auf dem
Gerät mit Größe und – falls `sha256sum` vorhanden ist – SHA-256. Die übrigen Werte dienen dem Paketbau und der Prüfung der Hooks.

## Unterschiede zur Original-Firmware für Nordamerika

Zum Vergleich diente die Zielbeschreibung des Originals (`MST2_US_VW_P0867D`, aus der Git-Historie). Die Spalten zu `K0642D` stammen aus dem
Abgleich im Abschnitt [Älterer EU-Zug `MST2_EU_VW_K0642D`](#k0642d-de):

| Datei | Bytes (US `P0867D`) | Bytes (EU `P0879D`) | US ↔ `P0879D` | Bytes (EU `K0642D`) | `K0642D` ↔ `P0879D` |
|---|---:|---:|---|---:|---|
| `lib/ipod-drvr-iap2.so` | 783.734 | 783.734 | identisch / identical | 731.311 | andere Größe / different size |
| `lib/libiap2client.so` | 22.960 | 22.960 | identisch / identical | 18.605 | andere Größe / different size |
| `lib/libAirPlay.so` | 160.384 | 160.384 | identisch / identical | 160.384 | identisch / identical |
| `lib/libAirPlaySupport.so` | 671.036 | 671.036 | identisch / identical | 671.036 | identisch / identical |
| `jar/dsiifc.jar` | 1.184.373 | 1.184.373 | identisch / identical | 1.147.576 | andere Größe / different size |
| `cfg/iap2.cfg` | 6.886 | 6.886 | gleiche Größe, anderer Inhalt / same size, different content | 5.673 | andere Größe / different size |
| `usr/bin/mm-ipod` | 51.796 | 51.796 | identisch / identical | 40.269 | andere Größe / different size |
| `bin/MediaHandler` | 471.863 | 471.863 | gleiche Größe, anderer Inhalt / same size, different content | 443.319 | andere Größe / different size |
| `hmi/HMI/runHMI.sh` | 12.225 | 12.222 | andere Größe / different size | 12.628 | andere Größe / different size |
| `hmi/HMI/config/bundles.properties` | 9.416 | 9.569 | andere Größe / different size | 8.988 | andere Größe / different size |
| `bin/CarPlay` | 644.087 | 644.087 | gleiche Größe, anderer Inhalt / same size, different content | 579.123 | andere Größe / different size |
| `bin/ClusterServices` | 694.751 | 694.751 | gleiche Größe, anderer Inhalt / same size, different content | 690.043 | andere Größe / different size |
| `bin/NavigationServer` | 4.909.124 | 4.902.196 | andere Größe / different size | 4.652.272 | andere Größe / different size |
| `bin/Most` | 1.346.199 | 1.346.199 | gleiche Größe, anderer Inhalt / same size, different content | 1.410.911 | andere Größe / different size |
| `STDF.bin` (Boot-Abbild / boot image) | 10.092.544 | 10.092.544 | gleiche Größe, anderer Inhalt / same size, different content | 10.092.544 | gleiche Größe, anderer Inhalt / same size, different content |
| `procman_core.cfg` (in `STDF.bin`) | 6.408 | 6.444 | andere Größe / different size | 6.459 | andere Größe / different size |

Folgen: Die Hook-Adressen für iAP2-Treiber und AirPlay gelten unverändert (Bibliotheken bytegleich). Der Hook-Funktionsanfang im
`NavigationServer` liegt an einer anderen Adresse (`0x22cb78` im Original, `0x22b350` hier); nach dem Quelltext wird er nur dokumentiert, der Video-Hook arbeitet über
abgefangene Systemaufrufe. `runHMI.sh`, `bundles.properties`, `iap2.cfg` und `procman_core.cfg` sind eigene EU-Stände, daher der eigene Installer-Abgleich.

<a id="k0642d-de"></a>

## Älterer EU-Zug `MST2_EU_VW_K0642D` (MU 0764): Abgleich mit `P0879D`

> **In Arbeit, nicht freigegeben.** Diese Fork überträgt das Projekt auf den älteren Zug `MST2_EU_VW_K0642D` (MU `0764`, Variante
> `STD2Nav_EU_VW`, z. B. Tiguan II ab 2016 mit AID 1). Die Zielbeschreibung [`targets/MST2_EU_VW_K0642D.json`](../targets/MST2_EU_VW_K0642D.json)
> ist erzeugt und besteht `verify-target` (14/14) und `verify-static-bindings` (18/18). Es gibt noch kein Paket: das HMI-Bündel und die
> ARM-Hooks sind für `K0642D` nicht gebaut, und nichts davon lief in einem Radio.

**Quelle:** Update-Paket `MST2_EU_VW_K0642D_MU0764`, Variante `STD2Nav_EU_VW`; verglichen mit `MST2_EU_VW_P0879D_MU0879`. Das
`P0879D`-Paket wurde vorher gegen die Zielbeschreibung geprüft (`EXTBIN_APPS.bin` mit dem erwarteten SHA-256, `verify-target` 14/14,
`verify-static-bindings` 18/18). Nur gelesen, nichts ausgeführt.

Das `K0642D`-Archiv enthält GNU-Einträge für lange Dateinamen (Typ `L`, 132 Pfade über 100 Zeichen); `tools/analyze-firmware.cjs` liest
sie seit dieser Fork (4258 Einträge gegenüber 2355 bei `P0879D`).

### Fingerabdrücke `K0642D`

`EXTBIN_APPS.bin` (SHA-256): `35a470f73cc25ea234fa6a4393253705c4ffe2d88d91fd5a611ac26cef80014b`

| Datei | Bytes | SHA-256 | gegenüber `P0879D` |
|---|---:|---|---|
| `lib/ipod-drvr-iap2.so` | 731.311 | `61bd892e2eb2aac9adc1835ccd0ba367b848285cbf9422ce57fe522beef47707` | anders |
| `lib/libiap2client.so` | 18.605 | `1ed671adc47528802ff1425b3ecf91e39c15f9b54097b7939a90554283c1b487` | anders |
| `lib/libAirPlay.so` | 160.384 | `ff1f00e43394c451c8578e4f7e237d0a58ebe9916a8d7b3e25e6132ff8392791` | **identisch** |
| `lib/libAirPlaySupport.so` | 671.036 | `464877138ba69efe1e4c0818bcdf508717a8c07d5b8d022abad2d094f0acea82` | **identisch** |
| `jar/dsiifc.jar` | 1.147.576 | `33e6bf869d411f6c6ab2dec48d00279753ae81cbdbe83d60aabe8e291ba4149d` | anders |
| `cfg/iap2.cfg` | 5.673 | `2edb2e43697b9116610d7af0aa4b45441c6960f0d2fe153a12d091410bb25c25` | anders |
| `usr/bin/mm-ipod` | 40.269 | `a74603be0b685e65dc126d802566a8a4e057791bf51ada2b38940a13966fe05f` | anders |
| `bin/MediaHandler` | 443.319 | `90f6260593c349d548087e6147d17e50e057992836e926d1f2ff8299473d244a` | anders |
| `hmi/HMI/runHMI.sh` | 12.628 | `5475556d71be9e1ce687dc0e88bad8b0dec27ae1b87ac897c9f29c5d9dc8f78f` | anders |
| `hmi/HMI/config/bundles.properties` | 8.988 | `905abe4e54fba68996e0782a843ca17330814ed704851f9db9d7a6b009bf8df0` | anders |
| `bin/CarPlay` | 579.123 | `8877532611b17a947a8e9a359614ee28e6e5113853f09bc10a5e53d12b64b99b` | anders |
| `bin/ClusterServices` | 690.043 | `8d31684da7c2949fa9cfa4da523145bc56351eae613f32e178590a84041dd415` | anders |
| `bin/NavigationServer` | 4.652.272 | `fe4636c305e834a8a74fd84680ef62fe2ee7b9664d03bb972d67857f8121d833` | anders |
| `bin/Most` | 1.410.911 | `bfc1340233edc8954dbe2e6c43940229633b41388143687d55108aadf1483ee8` | anders |
| `STDF.bin` (Boot-Abbild) | 10.092.544 | `26f3cd34b2369c1facfa61289d4d4fe5b5b9242f9ad173824caf2f5b644f9954` | gleiche Größe, anderer Inhalt |
| `procman_core.cfg` (in `STDF.bin`) | 6.459 | `15129f8eba8858593f549437d0a9d6e43e8762d8fdf1dd01a0958f0b342204a9` | anders |

### Die 18 festen Adressen in `K0642D`

`tools/verify-static-bindings.cjs` mit der `P0879D`-Zielbeschreibung gegen `K0642D`: **10 von 18 bestanden, 8 Fehler.** Die Spalte
`K0642D` zeigt den Wert, der in `K0642D` an derselben Stelle gefunden wurde (Symbol bzw. gleicher Tabellenplatz).

| Prüfung | `P0879D` | `K0642D` | Ergebnis |
|---|---|---|---|
| `ipod_module` | `0x302c0` | `0x2616c` | verschoben, Symbol vorhanden |
| `packet_addparam_blob` | `0x226c4` | `0x1d024` | verschoben, Symbol vorhanden |
| `ident_info_funcs` | `0xb2720` | `0xa7cf0` | verschoben, Symbol vorhanden |
| `iap2_ctrl_msg_table` | `0xb5ae8` | `0xab070` | verschoben, Symbol vorhanden |
| GPS-Platz (Wort 0 = `0x16`) | `0xb27d0` → `0xe1a0` | `0xa7da0` → `0xa188` | vorhanden, gleicher Platz in der Tabelle (+`0xb0`) |
| Nachrichtengruppe `0x52` unbelegt | 12 Nullbytes | 12 Nullbytes | **frei** wie in `P0879D` |
| `iap2_raw_msg_send` (`libiap2client`) | `0x16e8` | `0x131c` | verschoben, Symbol vorhanden |
| `libAirPlay`: 8 Funktionsanfänge und Schlüsselableitung | – | – | **9 von 9 bestanden** (Bibliothek bytegleich) |
| `NavigationServer`-Funktion (Anfang `f04f2de9ecd04de2…`) | `0x22b350` | nicht gefunden | 1 Kandidat mit anderer Stapelgröße (Dateioffset `0x1bbbfc`), **nicht bestätigt** |
| Pfad `/dev/transport_server/spawn/isoTX` | vorhanden | vorhanden | gleich |

Belegte Gruppen der iAP2-Steuertabelle: `P0879D` `0x10, 0x1d, 0x41, 0x4c, 0x4e, 0x50, 0x57`; `K0642D` `0x1d, 0x41, 0x4c, 0x4e, 0x50`.

### Startdateien

| Datei | `K0642D` gegenüber `P0879D` | Folge für den Paketbau |
|---|---|---|
| `procman_core.cfg` | Zeilen für `NavigationServer` und `CarPlay` **gleich**; Zeile für `MediaHandler` lautet `… -p12 -c0 -c1 -c2 -a"-c../cfg/MHConfig.cfg"` statt `… -p12 -c0         -a"…"`; weitere Dienste ebenfalls mit `-c0 -c1 -c2`, `DebugManager` statt `TraceServer` | `patchProcman` erkennt die `MediaHandler`-Zeile nicht und bricht ab; eigene `K0642D`-Variante nötig |
| `runHMI.sh` | genau eine Basiszeile `BOOTCLASSPATH="/ifs1/delphi.jxe:/ifs1/MIBHMI.jxe:…"`, Testschnittstelle `H28.28.197` statt `H29.319.115` | `patchHmi` passt vom Aufbau her; CRC-neutrale Fassung muss neu gerechnet werden |
| `bundles.properties` | `Bundle.Startup.Lateload = 61,62,75,70,71` wie in `P0879D`, Platz 98 frei | `patchBundles` passt vom Aufbau her |

### Ablehnungszähler im iAP2-Treiber

`ipod_hook.c` liest den Ablehnungszähler des Treibers (`link_handle_payload`: `n = dev[off]++; if (n > 5) exit(-1)`). Gleiche Befehlsfolge in
beiden Zügen, anderer Versatz: `P0879D` Code `0x169b0`, `dev[0xb0]`; `K0642D` Code `0x123f4`, `dev[0xa4]`. Der Versatz steht in der
Zielbeschreibung (`rejectCountOffset`, `rejectCountCode`), wird von `verify-static-bindings` und beim Start vom Hook an den Befehlswörtern geprüft.

`iap2_raw_msg_send` (`libiap2client`) ist in beiden Zügen derselbe Code (nur ein Sprungziel verschoben) und sendet mit IPC-Befehl `0x3000`.
Beide Treiber lesen `[ident]` mit `sendmsgs`/`recvmsgs` aus `iap2.cfg`.

### Was das für eine Portierung heißt

| Teil | Bewertung | Begründung |
|---|---|---|
| Karte im Kombi (AirPlay-Stream 111) | **gut übertragbar** | `libAirPlay.so` und `libAirPlaySupport.so` bytegleich: alle Hook-Adressen und Funktionsanfänge gelten. Das Programm `CarPlay` ist anders, wird aber nur über `libAirPlay.so` geprüft. |
| Routenführung (iAP2 `0x52xx`) | **übertragbar mit neuen Adressen** | Alle Symbole und Tabellen sind vorhanden, Gruppe `0x52` ist frei; die Adressen ändern sich (Tabelle oben). `bin/CarPlay` enthält wie `P0879D` `/dev/ipod0` und `iap2_connect`. |
| Video in den Kombi (`NavigationServer`, `isoTX`) | **offen** | Transportpfad vorhanden; die dokumentierte Hook-Funktion ist in `K0642D` nicht eindeutig gefunden. Laut Quelltext arbeitet der Video-Hook über abgefangene Systemaufrufe; das muss für `K0642D` bestätigt werden. |
| HMI-Bündel (`ASLNavBAPAPI`, `ClusterServices`) | **Schnittstelle vorhanden** | `/ifs1` wird aus `/extbin/apps/bin/vwjxe.ifs` eingehängt (LZO-komprimiertes QNX-Abbild in `EXTBIN_APPS`, entpackt mit [`tools/hmi-extract`](../tools/hmi-extract/README.md)): `MIBHMI.jxe` `K0642D` 39.690.780 Bytes, `P0879D` 42.208.889 Bytes. Alle 9 Klassen und 27 Methoden, die das Bündel aufruft, sind in `K0642D` vorhanden, mit denselben Signaturen. Achtung: `sendSafe(EventGeneric)` gibt es in `P0879D` zusätzlich mit Rückgabewert `boolean`; das Bündel muss gegen das `MIBHMI` von `K0642D` übersetzt werden. Das Bündel ist mit JDK 8 gegen lokal erzeugte Stubs (`hmi/build-stubs.sh` aus der eigenen `MIBHMI.jxe`; git-ignoriert, nicht eingecheckt) übersetzt; `hmi_jar_check.py` bestätigt alle 29 externen Bezüge des fertigen Jars in der echten `MIBHMI.jxe` von `K0642D`. Die Zahlenwerte (Liste 751, Eigenschaft 732, Ereignisse 1074841845/6) sind nicht einzeln geprüft. |
| Installer und Paketbau | **gebaut und geprobt** | Zielbeschreibung erzeugt; Hooks werden je Zug gebaut (`TARGET=… native/delphi-qnx/build.sh`, Kennung in `libmst2_eu_ipod.so`, von `build-stage` geprüft); `procman_core.cfg`-Patcher kennt die `K0642D`-Zeile; `procman_core.cfg` und `runHMI.sh` behalten Länge und CRC32 (am Rechner geprüft); Installer und Deinstaller unverändert (Sicherung auf Gerät und SD-Karte, Wiederherstellung). ARM-Hooks im Container gebaut (`TARGET=targets/MST2_EU_VW_K0642D.json`, `verify.sh` bestanden), Paket mit `build-stage` erzeugt, `tools/rehearse-install.sh` mit dem `K0642D`-Original: alle 12 Proben mit `mksh` und `dash` bestanden, auch in den eingeschränkten Umgebungen `LIMITED=1` und `LIMITED=2` (Deinstallation stellt die Originale byteidentisch wieder her). Nicht im Fahrzeug getestet. |

## Bekannte Auffälligkeit

Die Paketbeschreibung nennt die HMI-Komponente in Version `29.319.112`, das Startskript `runHMI.sh` trägt `H29.319.115`.
Die Abweichung ist nicht geklärt und für den Abgleich ohne Folgen (alle Hashes stimmen).

## Kombi

Die Firmwaredateien verraten nicht, ob ein Kombi der 1. Generation (AID 1; 12,3 Zoll, 1440×540; bis Kalenderwoche 47/2018) oder der 2.
Generation (AID 2; 10,25 Zoll, 1280×480; ab Kalenderwoche 48/2018) angeschlossen ist; dasselbe Radio kann an beiden laufen. Dieses Projekt ist
nur für **AID 1** gedacht (Angabe des Projekteigners); auch das Zwischenmodell **3G0 920 790 E** (ab 2020) ist nicht geeignet. Der `NavigationServer` fragt eine „cluster coding"-Zahl ab (Standardwert der Firmware
bei Unbekanntem: „800er FPK"); sie kann im System-Log erscheinen und wäre eine Gegenprüfung, ist aber nicht ausgewertet.

**Teilenummern:** Die vorgesehene Hardware (Radio `3Q0 035 864` ohne Index oder A/B/C, Kombi AID 1 `5NA 920 791` ohne Index oder A/B; Angabe des Projekteigners) kommt in den
durchsuchten Firmwaredateien nicht vor (Textsuche nach `3Q0 035 864` im Paket `MST2_EU_VW_P0879D_MU0879` samt `metainfo2.txt` und in den
entpackten Dateien, nach `5NA 920 79` in den entpackten Dateien: keine Treffer). Das Ziel wird deshalb allein an den Dateien erkannt,
nicht an Teilenummern.

## So prüfst du es selbst

```sh
node tools/analyze-firmware.cjs EXTBIN_APPS.bin bericht.json
node tools/verify-target.cjs bericht.json targets/MST2_EU_VW_P0879D.json
node tools/verify-static-bindings.cjs targets/MST2_EU_VW_P0879D.json /pfad/zu/apps.tmp
```

Auf dem Gerät selbst prüft `ksh install.sh --check` die betroffenen Dateien, ohne etwas zu ändern.

---

<a id="english"></a>

# Firmware comparison for `MST2_EU_VW_P0879D`

> **Only for `MST2_EU_VW_P0879D`.** All values below belong to exactly this software state (train `MST2_EU_VW_P0879D`, MU `0879`,
> variant `STD2Nav_EU_VW`). Other trains – including other EU trains – are not covered, and the installer refuses them.
> **Not intended for North America (US/NAR)** – use the original repository for that: <https://github.com/tehfalcon-vw/mst2-nar-carplay-maps>.

## What was compared

The target description [`targets/MST2_EU_VW_P0879D.json`](../targets/MST2_EU_VW_P0879D.json) was generated from the original
firmware package and then checked against the firmware files in two independent ways:

1. **Official path:** `tools/analyze-firmware.cjs` reads the original `EXTBIN_APPS.bin` (2355 entries) without extracting or
   executing anything; `tools/verify-target.cjs` compares the report with the target description →
   **14 required files, 0 errors.**
2. **Fixed addresses:** `tools/verify-static-bindings.cjs` reads the unpacked firmware and checks **18 values** the hooks rely
   on → **18 of 18 passed.** In the iAP2 driver: `ipod_module`, `packet_addparam_blob`, `ident_info_funcs`,
   `iap2_ctrl_msg_table`, the GPS slot (word 0 = `0x16`, word 1 = function address) and that message group `0x52` is unused;
   in `libiap2client` the raw send function; in `libAirPlay` all eight function prologues with their symbols and the key
   derivation; in `NavigationServer` the transport function (exactly one match, virtual address
   `0x22b350`) and the path `/dev/transport_server/spawn/isoTX`.

At runtime the hooks on the unit check the same addresses and prologues again and do nothing on a mismatch.

## Fingerprints of the target unit

`EXTBIN_APPS.bin` (SHA-256): `4241058e0d69dfdfaf1b0d7569b5cd42cf8db9c57037d3d6da6e3fbf91d6346c`

| File | Bytes | SHA-256 |
|---|---:|---|
| `lib/ipod-drvr-iap2.so` | 783.734 | `2cc1439bd71d3a394291915a8c324d87ce34e985b9be69237ed6905e64394425` |
| `lib/libiap2client.so` | 22.960 | `97854159b74cd401c5faa7e413635693bee0a8c94b6d9183abfdb9d3779004b9` |
| `lib/libAirPlay.so` | 160.384 | `ff1f00e43394c451c8578e4f7e237d0a58ebe9916a8d7b3e25e6132ff8392791` |
| `lib/libAirPlaySupport.so` | 671.036 | `464877138ba69efe1e4c0818bcdf508717a8c07d5b8d022abad2d094f0acea82` |
| `jar/dsiifc.jar` | 1.184.373 | `6a18114142295fe2bd7cf0b739f40e9ce082bbbaa272eb35e2bea02d4bf92341` |
| `cfg/iap2.cfg` | 6.886 | `8d881170f61f520d92108c75df5d07ffe494255716fd899efb7ec7c6c0b4af26` |
| `usr/bin/mm-ipod` | 51.796 | `9df103a24635cdf3a81bcb975861532b2ac8875ffeab75b814e059400d7e6b70` |
| `bin/MediaHandler` | 471.863 | `02cbb116229bfde7f349bfe575c151871bd638439ebd54bd14c7c0528683bf3b` |
| `hmi/HMI/runHMI.sh` | 12.222 | `915877546533cbac2c254e13cbd3d3f0f0fc573b44f5e55317edf4a7afbe83d1` |
| `hmi/HMI/config/bundles.properties` | 9.569 | `1a736f8df9a68c88e5492d2450c5c742910fc49fe95a110b83ef0b83be9c60ca` |
| `bin/CarPlay` | 644.087 | `7a80632c766769f1cb635d805aac3a7543d301f8bdf6d4e37c2ee71d608c54c0` |
| `bin/ClusterServices` | 694.751 | `66bce7f5966eebe7f2e8e2e64e2d7dae84c3fb5492ed3499b2d772c50108c549` |
| `bin/NavigationServer` | 4.902.196 | `0156dacc5bc15d2a8084ea73d11e1e7c0803ad54a5bc7130e24dbbeeaae621b7` |
| `bin/Most` | 1.346.199 | `e63919fc54a71b0a4fe2e550a773b38c061cd73589523c630b4b248bf6e63f94` |
| `STDF.bin` (Boot-Abbild / boot image) | 10.092.544 | `ca4f7ac7264d6fd604f8339ecbedc5793f901fe39ab61986bd89d59367512caf` |
| `procman_core.cfg` (in `STDF.bin`) | 6.444 | `8dcf305d609bda78910814e9b090e51816c0c14d09d613b80b20a6d1de3bd7cf` |

On the unit the installer checks the four files it changes (`iap2.cfg`, `runHMI.sh`, `bundles.properties`,
`procman_core.cfg`) by size and – if `sha256sum` exists – SHA-256. The other values serve package building and hook verification.

## Differences from the North American original firmware

The comparison used the target description of the original (`MST2_US_VW_P0867D`, from the git history). The `K0642D` columns come from the
comparison in the section [Older EU train `MST2_EU_VW_K0642D`](#k0642d-en):

| File | Bytes (US `P0867D`) | Bytes (EU `P0879D`) | US ↔ `P0879D` | Bytes (EU `K0642D`) | `K0642D` ↔ `P0879D` |
|---|---:|---:|---|---:|---|
| `lib/ipod-drvr-iap2.so` | 783.734 | 783.734 | identisch / identical | 731.311 | andere Größe / different size |
| `lib/libiap2client.so` | 22.960 | 22.960 | identisch / identical | 18.605 | andere Größe / different size |
| `lib/libAirPlay.so` | 160.384 | 160.384 | identisch / identical | 160.384 | identisch / identical |
| `lib/libAirPlaySupport.so` | 671.036 | 671.036 | identisch / identical | 671.036 | identisch / identical |
| `jar/dsiifc.jar` | 1.184.373 | 1.184.373 | identisch / identical | 1.147.576 | andere Größe / different size |
| `cfg/iap2.cfg` | 6.886 | 6.886 | gleiche Größe, anderer Inhalt / same size, different content | 5.673 | andere Größe / different size |
| `usr/bin/mm-ipod` | 51.796 | 51.796 | identisch / identical | 40.269 | andere Größe / different size |
| `bin/MediaHandler` | 471.863 | 471.863 | gleiche Größe, anderer Inhalt / same size, different content | 443.319 | andere Größe / different size |
| `hmi/HMI/runHMI.sh` | 12.225 | 12.222 | andere Größe / different size | 12.628 | andere Größe / different size |
| `hmi/HMI/config/bundles.properties` | 9.416 | 9.569 | andere Größe / different size | 8.988 | andere Größe / different size |
| `bin/CarPlay` | 644.087 | 644.087 | gleiche Größe, anderer Inhalt / same size, different content | 579.123 | andere Größe / different size |
| `bin/ClusterServices` | 694.751 | 694.751 | gleiche Größe, anderer Inhalt / same size, different content | 690.043 | andere Größe / different size |
| `bin/NavigationServer` | 4.909.124 | 4.902.196 | andere Größe / different size | 4.652.272 | andere Größe / different size |
| `bin/Most` | 1.346.199 | 1.346.199 | gleiche Größe, anderer Inhalt / same size, different content | 1.410.911 | andere Größe / different size |
| `STDF.bin` (Boot-Abbild / boot image) | 10.092.544 | 10.092.544 | gleiche Größe, anderer Inhalt / same size, different content | 10.092.544 | gleiche Größe, anderer Inhalt / same size, different content |
| `procman_core.cfg` (in `STDF.bin`) | 6.408 | 6.444 | andere Größe / different size | 6.459 | andere Größe / different size |

Consequences: the hook addresses for the iAP2 driver and AirPlay apply unchanged (byte-identical libraries). The hook
function prologue in `NavigationServer` sits at a different address (`0x22cb78` in the original, `0x22b350` here); according to the source it is only documented, the video hook works through
intercepted system calls. `runHMI.sh`, `bundles.properties`, `iap2.cfg` and `procman_core.cfg` are EU states of their own, hence the installer's own check.

<a id="k0642d-en"></a>

## Older EU train `MST2_EU_VW_K0642D` (MU 0764): comparison with `P0879D`

> **Work in progress, not released.** This fork carries the project over to the older train `MST2_EU_VW_K0642D` (MU `0764`, variant
> `STD2Nav_EU_VW`, e.g. Tiguan II from 2016 with AID 1). The target description [`targets/MST2_EU_VW_K0642D.json`](../targets/MST2_EU_VW_K0642D.json)
> is generated and passes `verify-target` (14/14) and `verify-static-bindings` (18/18). There is no package yet: the HMI bundle and the
> ARM hooks have not been built for `K0642D`, and none of it has run in a radio.

**Source:** update package `MST2_EU_VW_K0642D_MU0764`, variant `STD2Nav_EU_VW`; compared with `MST2_EU_VW_P0879D_MU0879`. The `P0879D`
package was checked against the target description first (`EXTBIN_APPS.bin` with the expected SHA-256, `verify-target` 14/14,
`verify-static-bindings` 18/18). Read only, nothing executed.

The `K0642D` archive contains GNU long-name entries (type `L`, 132 paths over 100 characters); `tools/analyze-firmware.cjs` reads them
since this fork (4258 entries against 2355 for `P0879D`).

### Fingerprints `K0642D`

`EXTBIN_APPS.bin` (SHA-256): `35a470f73cc25ea234fa6a4393253705c4ffe2d88d91fd5a611ac26cef80014b`

| File | Bytes | SHA-256 | against `P0879D` |
|---|---:|---|---|
| `lib/ipod-drvr-iap2.so` | 731.311 | `61bd892e2eb2aac9adc1835ccd0ba367b848285cbf9422ce57fe522beef47707` | different |
| `lib/libiap2client.so` | 18.605 | `1ed671adc47528802ff1425b3ecf91e39c15f9b54097b7939a90554283c1b487` | different |
| `lib/libAirPlay.so` | 160.384 | `ff1f00e43394c451c8578e4f7e237d0a58ebe9916a8d7b3e25e6132ff8392791` | **identical** |
| `lib/libAirPlaySupport.so` | 671.036 | `464877138ba69efe1e4c0818bcdf508717a8c07d5b8d022abad2d094f0acea82` | **identical** |
| `jar/dsiifc.jar` | 1.147.576 | `33e6bf869d411f6c6ab2dec48d00279753ae81cbdbe83d60aabe8e291ba4149d` | different |
| `cfg/iap2.cfg` | 5.673 | `2edb2e43697b9116610d7af0aa4b45441c6960f0d2fe153a12d091410bb25c25` | different |
| `usr/bin/mm-ipod` | 40.269 | `a74603be0b685e65dc126d802566a8a4e057791bf51ada2b38940a13966fe05f` | different |
| `bin/MediaHandler` | 443.319 | `90f6260593c349d548087e6147d17e50e057992836e926d1f2ff8299473d244a` | different |
| `hmi/HMI/runHMI.sh` | 12.628 | `5475556d71be9e1ce687dc0e88bad8b0dec27ae1b87ac897c9f29c5d9dc8f78f` | different |
| `hmi/HMI/config/bundles.properties` | 8.988 | `905abe4e54fba68996e0782a843ca17330814ed704851f9db9d7a6b009bf8df0` | different |
| `bin/CarPlay` | 579.123 | `8877532611b17a947a8e9a359614ee28e6e5113853f09bc10a5e53d12b64b99b` | different |
| `bin/ClusterServices` | 690.043 | `8d31684da7c2949fa9cfa4da523145bc56351eae613f32e178590a84041dd415` | different |
| `bin/NavigationServer` | 4.652.272 | `fe4636c305e834a8a74fd84680ef62fe2ee7b9664d03bb972d67857f8121d833` | different |
| `bin/Most` | 1.410.911 | `bfc1340233edc8954dbe2e6c43940229633b41388143687d55108aadf1483ee8` | different |
| `STDF.bin` (boot image) | 10.092.544 | `26f3cd34b2369c1facfa61289d4d4fe5b5b9242f9ad173824caf2f5b644f9954` | same size, different content |
| `procman_core.cfg` (in `STDF.bin`) | 6.459 | `15129f8eba8858593f549437d0a9d6e43e8762d8fdf1dd01a0958f0b342204a9` | different |

### The 18 fixed addresses in `K0642D`

`tools/verify-static-bindings.cjs` with the `P0879D` target description against `K0642D`: **10 of 18 passed, 8 failures.** The
`K0642D` column shows the value found in `K0642D` at the same place (symbol or same table slot).

| Check | `P0879D` | `K0642D` | Result |
|---|---|---|---|
| `ipod_module` | `0x302c0` | `0x2616c` | moved, symbol present |
| `packet_addparam_blob` | `0x226c4` | `0x1d024` | moved, symbol present |
| `ident_info_funcs` | `0xb2720` | `0xa7cf0` | moved, symbol present |
| `iap2_ctrl_msg_table` | `0xb5ae8` | `0xab070` | moved, symbol present |
| GPS slot (word 0 = `0x16`) | `0xb27d0` → `0xe1a0` | `0xa7da0` → `0xa188` | present, same slot in the table (+`0xb0`) |
| Message group `0x52` unused | 12 zero bytes | 12 zero bytes | **free**, as in `P0879D` |
| `iap2_raw_msg_send` (`libiap2client`) | `0x16e8` | `0x131c` | moved, symbol present |
| `libAirPlay`: 8 prologues and key derivation | – | – | **9 of 9 passed** (library byte-identical) |
| `NavigationServer` function (prologue `f04f2de9ecd04de2…`) | `0x22b350` | not found | 1 candidate with a different stack size (file offset `0x1bbbfc`), **not confirmed** |
| Path `/dev/transport_server/spawn/isoTX` | present | present | same |

Used groups of the iAP2 control table: `P0879D` `0x10, 0x1d, 0x41, 0x4c, 0x4e, 0x50, 0x57`; `K0642D` `0x1d, 0x41, 0x4c, 0x4e, 0x50`.

### Start files

| File | `K0642D` against `P0879D` | Consequence for the package build |
|---|---|---|
| `procman_core.cfg` | lines for `NavigationServer` and `CarPlay` **identical**; the `MediaHandler` line reads `… -p12 -c0 -c1 -c2 -a"-c../cfg/MHConfig.cfg"` instead of `… -p12 -c0         -a"…"`; other services also carry `-c0 -c1 -c2`, `DebugManager` instead of `TraceServer` | `patchProcman` does not recognise the `MediaHandler` line and stops; a `K0642D` variant is needed |
| `runHMI.sh` | exactly one base line `BOOTCLASSPATH="/ifs1/delphi.jxe:/ifs1/MIBHMI.jxe:…"`, test interface `H28.28.197` instead of `H29.319.115` | `patchHmi` fits structurally; the CRC-neutral version must be recomputed |
| `bundles.properties` | `Bundle.Startup.Lateload = 61,62,75,70,71` as in `P0879D`, slot 98 free | `patchBundles` fits structurally |

### Rejection counter in the iAP2 driver

`ipod_hook.c` reads the driver's rejection counter (`link_handle_payload`: `n = dev[off]++; if (n > 5) exit(-1)`). Same instruction sequence
in both trains, different offset: `P0879D` code `0x169b0`, `dev[0xb0]`; `K0642D` code `0x123f4`, `dev[0xa4]`. The offset is in the target
description (`rejectCountOffset`, `rejectCountCode`) and is checked by `verify-static-bindings` and, at start, by the hook against the instruction words.

`iap2_raw_msg_send` (`libiap2client`) is the same code in both trains (only one branch target moved) and sends with IPC command `0x3000`.
Both drivers read `[ident]` with `sendmsgs`/`recvmsgs` from `iap2.cfg`.

### What this means for a port

| Part | Assessment | Reason |
|---|---|---|
| Map in the cluster (AirPlay stream 111) | **carries over well** | `libAirPlay.so` and `libAirPlaySupport.so` byte-identical: all hook addresses and prologues apply. The `CarPlay` program differs but is only checked through `libAirPlay.so`. |
| Route guidance (iAP2 `0x52xx`) | **carries over with new addresses** | All symbols and tables are present, group `0x52` is free; the addresses change (table above). Like `P0879D`, `bin/CarPlay` contains `/dev/ipod0` and `iap2_connect`. |
| Video into the cluster (`NavigationServer`, `isoTX`) | **open** | Transport path present; the documented hook function is not found unambiguously in `K0642D`. According to the source the video hook works through intercepted system calls; this must be confirmed for `K0642D`. |
| HMI bundle (`ASLNavBAPAPI`, `ClusterServices`) | **interface present** | `/ifs1` is mounted from `/extbin/apps/bin/vwjxe.ifs` (an LZO-compressed QNX image in `EXTBIN_APPS`, unpacked with [`tools/hmi-extract`](../tools/hmi-extract/README.md)): `MIBHMI.jxe` `K0642D` 39,690,780 bytes, `P0879D` 42,208,889 bytes. All 9 classes and 27 methods the bundle calls exist in `K0642D` with the same signatures. Note: `P0879D` also has `sendSafe(EventGeneric)` returning `boolean`; the bundle must be compiled against the `MIBHMI` of `K0642D`. The bundle is compiled with JDK 8 against locally generated stubs (`hmi/build-stubs.sh` from your own `MIBHMI.jxe`; git-ignored, not committed); `hmi_jar_check.py` confirms all 29 external references of the finished jar in the real K0642D `MIBHMI.jxe`. The numeric IDs (list 751, property 732, events 1074841845/6) are not checked one by one. |
| Installer and package build | **built and rehearsed** | Target description generated; hooks are built per train (`TARGET=… native/delphi-qnx/build.sh`, id embedded in `libmst2_eu_ipod.so`, checked by `build-stage`); the `procman_core.cfg` patcher knows the `K0642D` line; `procman_core.cfg` and `runHMI.sh` keep length and CRC32 (checked on the computer); installer and uninstaller unchanged (backup on the unit and on the SD card, restore). ARM hooks built in the container (`TARGET=targets/MST2_EU_VW_K0642D.json`, `verify.sh` passed), package produced by `build-stage`, `tools/rehearse-install.sh` with the `K0642D` stock files: all 12 rehearsals passed with `mksh` and `dash`, also in the limited environments `LIMITED=1` and `LIMITED=2` (uninstall restores the stock files byte-identical). Not tested in a vehicle. |

## Known oddity

The package description names the HMI component in version `29.319.112`, while the start script `runHMI.sh` carries `H29.319.115`.
The discrepancy is unexplained and without consequence for the comparison (all hashes match).

## Cluster

The firmware files do not reveal whether a first-generation cluster (AID 1; 12.3 inch, 1440×540; up to calendar week 47/2018) or a
second-generation cluster (AID 2; 10.25 inch, 1280×480; from calendar week 48/2018) is connected; the same radio runs with both. This project
is intended for **AID 1** only (statement of the project owner); the intermediate model **3G0 920 790 E** (from 2020) is not suitable either. `NavigationServer` queries a "cluster coding" number (firmware default when
unknown: "800er FPK"); it may appear in the system log and would be a cross-check, but it has not been evaluated.

**Part numbers:** the intended hardware (radio `3Q0 035 864` no index or A/B/C, cluster AID 1 `5NA 920 791` no index or A/B; statement of the project owner) does not
occur in the searched firmware files (text search for `3Q0 035 864` in the package `MST2_EU_VW_P0879D_MU0879` including `metainfo2.txt`
and in the unpacked files, for `5NA 920 79` in the unpacked files: no hits). The target is therefore recognised by its files alone,
not by part numbers.

## Verify it yourself

```sh
node tools/analyze-firmware.cjs EXTBIN_APPS.bin report.json
node tools/verify-target.cjs report.json targets/MST2_EU_VW_P0879D.json
node tools/verify-static-bindings.cjs targets/MST2_EU_VW_P0879D.json /path/to/apps.tmp
```

On the unit itself `ksh install.sh --check` verifies the affected files without changing anything.
