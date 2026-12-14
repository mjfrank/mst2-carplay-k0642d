# HMI-Brücke (EU) / HMI bridge (EU)

**Deutsch zuerst – English version below: [English](#english).**

Spät geladenes OSGi-Bündel, das geprüfte CarPlay-Führungsdaten über die originalen Navigations-Schnittstellen des HMI
veröffentlicht (`ASLNavBAPAPI`). Es steuert außerdem die Sichtbarkeit der Werkskarte anhand des Herzschlags des
Videostroms (Typ 111) und stellt den originalen Renderer wieder her, wenn das Video endet. Das Bündel ersetzt oder
verteilt **keine** Original-Klassen.

Übersetzen gegen das `MIBHMI.jar`, das aus der `MIBHMI.jxe` **genau des Zielgeräts** umgewandelt wurde (JDK 8, Quelltext-Stufe 1.3):

```sh
sh hmi/test.sh
sh hmi/build.sh /pfad/zu/MIBHMI.jar
```

(Unter Windows: `hmi\test.ps1` und `hmi\build.ps1 -MibHmi C:\pfad\MIBHMI.jar -JdkBin C:\jdk8\bin`.)

**K0642D ohne umgewandeltes `MIBHMI.jar`:** `hmi/build-stubs.sh` erzeugt aus **deiner eigenen** `MIBHMI.jxe` reine
Übersetzungs-Stubs (nur Signaturen, kein VW-Code) für die 19 VW/OSGi-Typen, die das Bündel nutzt. Diese Stubs sind aus
der Firmware abgeleitet und werden **nicht** eingecheckt (`hmi/stubs-k0642d/` ist git-ignoriert). Danach wird das fertige
Jar gegen die echte `MIBHMI.jxe` geprüft (Besitzerklasse, Klasse/Interface, exakter Deskriptor, Vererbung):

```sh
sh hmi/build-stubs.sh /pfad/zu/MIBHMI.jxe /pfad/zu/jdk8
sh hmi/build.sh hmi/stubs-k0642d/build/MIBHMI-stubs-K0642D.jar /pfad/zu/jdk8
python3 -I tools/hmi-extract/hmi_jar_check.py hmi/build/mst2-eu-rgi-hmi.jar /pfad/zu/MIBHMI.jxe
```

Der Paketbauer trägt es als spät geladenes Bündel Nr. 98 ein und hängt das erzeugte Jar an den Boot-Klassenpfad des HMI.
Es wird keine Original-Java-Klasse überschrieben.

---

<a id="english"></a>

Late-load OSGi bundle that publishes validated CarPlay guidance through the stock navigation APIs of the HMI
(`ASLNavBAPAPI`). It also arbitrates visibility of the factory map from the Type-111 video heartbeat and restores the
stock renderer when the video stops. The bundle does **not** replace or redistribute stock classes.

Compile against the `MIBHMI.jar` converted from the `MIBHMI.jxe` of **exactly the target unit** (JDK 8, source level 1.3):

```sh
sh hmi/test.sh
sh hmi/build.sh /path/to/MIBHMI.jar
```

(On Windows: `hmi\test.ps1` and `hmi\build.ps1 -MibHmi C:\path\MIBHMI.jar -JdkBin C:\jdk8\bin`.)

**K0642D without a converted `MIBHMI.jar`:** `hmi/build-stubs.sh` generates compile-only stubs (signatures only, no VW
code) for the 19 VW/OSGi types the bundle uses from **your own** `MIBHMI.jxe`. These stubs are firmware-derived and are
**not** committed (`hmi/stubs-k0642d/` is git-ignored). The finished jar is then checked against the real `MIBHMI.jxe`
(owner class, class vs. interface, exact descriptor, inheritance):

```sh
sh hmi/build-stubs.sh /path/to/MIBHMI.jxe /path/to/jdk8
sh hmi/build.sh hmi/stubs-k0642d/build/MIBHMI-stubs-K0642D.jar /path/to/jdk8
python3 -I tools/hmi-extract/hmi_jar_check.py hmi/build/mst2-eu-rgi-hmi.jar /path/to/MIBHMI.jxe
```

The stage builder registers it as late-load bundle ID 98 and adds the generated jar to the HMI boot class path. No stock
Java class is overwritten.
