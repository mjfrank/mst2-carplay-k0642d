#!/bin/sh
# Baut ein Uebersetzungs-Stub-Jar aus hmi/stubs-k0642d (Signaturen aus der MIBHMI.jxe von K0642D, siehe tools/hmi-extract).
# Builds a compile-only stub jar from hmi/stubs-k0642d (signatures taken from the K0642D MIBHMI.jxe, see tools/hmi-extract).
# Usage: sh hmi/build-stubs.sh [<JDK 8 directory>]   ->  hmi/stubs-k0642d/build/MIBHMI-stubs-K0642D.jar   (then: sh hmi/build.sh <that jar>)
set -eu
JDK="${1:-${JAVA_HOME:-}}"
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
if [ -n "$JDK" ]; then JAVAC="$JDK/bin/javac"; JAR="$JDK/bin/jar"; else JAVAC=javac; JAR=jar; fi
"$JAVAC" -version 2>&1 | grep -q '1\.8\.' || { echo "JDK 8 erforderlich / JDK 8 required"; exit 1; }
OUT="$HERE/stubs-k0642d/build/classes"
rm -rf "$OUT"; mkdir -p "$OUT"
find "$HERE/stubs-k0642d" -name '*.java' | sort | sed 's/.*/"&"/' > "$OUT.list"
"$JAVAC" -source 1.3 -target 1.3 -nowarn -encoding UTF-8 -d "$OUT" "@$OUT.list"
"$JAR" cf "$HERE/stubs-k0642d/build/MIBHMI-stubs-K0642D.jar" -C "$OUT" .
echo "$HERE/stubs-k0642d/build/MIBHMI-stubs-K0642D.jar"
