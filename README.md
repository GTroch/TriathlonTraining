# TriTeam – Triathlon

Trainingssteuerung für Triathlon (Schwimmen, Radfahren, Laufen, Athletik,
Trainingstagebuch, Planarchiv) als Progressive Web App. Läuft komplett lokal
im Browser, keine Server-Komponente, Daten liegen auf dem Gerät der Nutzerin
bzw. des Nutzers.

## Projektstruktur

```text
src/
  template.html        Grundgerüst der Seite mit <!--BUILD:INCLUDE ...--> Markierungen
  style.css             CSS
  body.html             statisches Markup im <body> (Ansichten, Modal-Grundgerüst)
  js/data.js            Stammdaten: Sportarten, Kategorien, Übungsdatenbank, Planvorlagen
  js/app.js             App-Logik: State, Routing, alle Ansichten
  vendor/               unveränderte Drittanbieter-Bibliotheken (lz-string, qrcode, jsQR)
                         lz-string und qrcode werden in index.html eingebettet; jsqr.js
                         wird nur als eigene Datei kopiert und von der App erst beim
                         QR-Scannen per loadJsQR() nachgeladen (spart ~256 KB beim Start)
scripts/
  build.py                baut index.html aus src/ (ruft die beiden Skripte unten mit auf)
  build_archive_index.py  erzeugt plaene-*/index.json fürs Planarchiv
  validate_plans.py       prüft alle plaene-*/*.json-Dateien
plaene-triathlon/        vom Trainer bereitgestellte Trainingspläne (JSON, Format "avg-plan")
manifest.json, icons/    Web App Manifest + Icons (installierbare PWA)
sw.js                    Service Worker (Offline-Cache)
```

**index.html**, **version.json**, **vendor/jsqr.js** und **plaene-\*/index.json**
sind generierte Dateien und werden nicht im Repository geführt (siehe
`.gitignore`). Bearbeitet wird ausschließlich in `src/` bzw. direkt in den
`plaene-*`-Ordnern; die App-Version steht einzig in `src/js/app.js`
(`APP_VERSION`).

## Lokal entwickeln und testen

```sh
python3 scripts/build.py   # erzeugt index.html, version.json, vendor/jsqr.js und plaene-*/index.json aus src/
python3 -m http.server      # im Projektordner, dann http://localhost:8000/ öffnen
```

Erst nach `scripts/build.py` funktioniert auch das Planarchiv lokal (Code
eingeben, z. B. `triathlon`) – ohne die generierte `plaene-triathlon/index.json`
findet die App keine Pläne.

Ein einfaches `file://`-Öffnen reicht nicht aus: Die App lädt Pläne per
`fetch()` und registriert einen Service Worker, beides braucht `http(s)://`.

Nach jeder Änderung in `src/` erst `scripts/build.py` erneut ausführen, dann
die Seite im Browser neu laden.

## Deploy

Der Workflow [.github/workflows/static.yml](.github/workflows/static.yml)
baut bei jedem Push auf `main` automatisch `index.html` (inkl. `version.json`,
`vendor/jsqr.js` und der `plaene-*/index.json`-Archiv-Verzeichnisse) aus
`src/`, validiert alle Plan-Dateien und veröffentlicht das Ergebnis auf
GitHub Pages. Es ist nicht nötig, generierte Dateien selbst zu committen
oder lokal zu bauen, um einen PR zu erstellen – das übernimmt GitHub Actions.

## Plan-Dateien

Trainingspläne liegen als JSON im Format `avg-plan` unter `plaene-triathlon/`
(ein Ordner pro freischaltbarem Archiv-Code, Name `plaene-<code>`). Neue oder
geänderte Dateien werden beim Push automatisch gegen das Format und die
bekannten Übungs-IDs geprüft (`scripts/validate_plans.py`); ein Fehler dort
stoppt den Deploy, bevor er Nutzerinnen und Nutzer erreicht.
