#!/bin/sh
# Erzeugt aus DEINER eigenen MIBHMI.jxe lokale Uebersetzungs-Stubs (nur Signaturen, kein VW-Code) und baut daraus ein
# Stub-Jar. Die Stubs sind aus der Firmware abgeleitet und werden NICHT eingecheckt (hmi/stubs-k0642d ist git-ignoriert).
# Generates compile-only stubs (signatures only, no VW code) from YOUR OWN MIBHMI.jxe and builds a stub jar from them.
# The stubs are firmware-derived and are NOT committed (hmi/stubs-k0642d is git-ignored).
#
# Aufruf / Usage:  sh hmi/build-stubs.sh <MIBHMI.jxe des Zielgeraets> [<JDK-8-Verzeichnis | JDK 8 directory>]
#   ->  hmi/stubs-k0642d/build/MIBHMI-stubs-K0642D.jar   (danach / then: sh hmi/build.sh <dieses Jar / that jar>)
set -eu
MIBHMI_JXE="${1:?MIBHMI.jxe des Zielgeraets fehlt / MIBHMI.jxe of the target unit missing}"
JDK="${2:-${JAVA_HOME:-}}"
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
if [ -n "$JDK" ]; then JAVAC="$JDK/bin/javac"; JAR="$JDK/bin/jar"; else JAVAC=javac; JAR=jar; fi
"$JAVAC" -version 2>&1 | grep -q '1\.8\.' || { echo "JDK 8 erforderlich / JDK 8 required"; exit 1; }

# Stubs lokal aus der MIBHMI.jxe erzeugen (git-ignoriert) / generate the stubs locally from the MIBHMI.jxe (git-ignored)
python3 -I "$HERE/../tools/hmi-extract/gen-stubs.py" "$MIBHMI_JXE" "$HERE/stubs-k0642d"

OUT="$HERE/stubs-k0642d/build/classes"
rm -rf "$OUT"; mkdir -p "$OUT"
find "$HERE/stubs-k0642d" -name '*.java' | sort | sed 's/.*/"&"/' > "$OUT.list"
"$JAVAC" -source 1.3 -target 1.3 -nowarn -encoding UTF-8 -d "$OUT" "@$OUT.list"
"$JAR" cf "$HERE/stubs-k0642d/build/MIBHMI-stubs-K0642D.jar" -C "$OUT" .
echo "$HERE/stubs-k0642d/build/MIBHMI-stubs-K0642D.jar"
