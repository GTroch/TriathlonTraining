#!/usr/bin/env python3
"""Baut index.html aus den Quelldateien in src/.

Die eigentliche Entwicklung findet in src/ statt (style.css, body.html,
js/data.js, js/app.js, vendor/*). index.html am Repo-Root ist ein
generiertes Artefakt und wird hier aus src/template.html zusammengesetzt,
indem Zeilen der Form "<!--BUILD:INCLUDE <pfad>-->" durch den Inhalt von
src/<pfad> ersetzt werden. Laeuft lokal (`python3 scripts/build.py`) und
als Schritt im GitHub-Actions-Workflow vor dem Deploy.
Erzeugt daneben auch version.json (gelesen von checkUpdate() in js/app.js),
damit die App fuer die Update-Pruefung nicht die ganze, ca. 700 KB grosse
index.html laden muss, nur um die Versionsnummer per Regex herauszusuchen.

vendor/jsqr.js wird NICHT in index.html eingebettet, sondern unveraendert
als eigenstaendige Datei neben index.html kopiert: die App laedt sie per
loadJsQR() erst bei Bedarf (QR-Code scannen), siehe js/app.js.

Erzeugt ausserdem die plaene-*/index.json-Dateien (siehe
build_archive_index.py), damit das Planarchiv auch beim lokalen Testen
mit python3 -m http.server funktioniert, nicht nur nach dem Deploy.
"""
import json
import os
import re
import shutil

from build_archive_index import build_archive_index

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
INCLUDE_RE = re.compile(r'^<!--BUILD:INCLUDE (.+?)-->\s*$')
VERSION_RE = re.compile(r"const APP_VERSION = '([0-9.]+)'")


def build():
    with open(os.path.join(SRC, 'template.html'), encoding='utf-8') as f:
        template_lines = f.readlines()

    out = []
    for line in template_lines:
        m = INCLUDE_RE.match(line)
        if m:
            inc_path = os.path.join(SRC, *m.group(1).strip().split('/'))
            with open(inc_path, encoding='utf-8') as inc:
                out.append(inc.read())
        else:
            out.append(line)

    out_path = os.path.join(ROOT, 'index.html')
    with open(out_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(''.join(out))
    print(f'index.html erzeugt aus src/ ({sum(len(c) for c in out)} Zeichen).')

    with open(os.path.join(SRC, 'js', 'app.js'), encoding='utf-8') as f:
        m = VERSION_RE.search(f.read())
    if not m:
        raise SystemExit('FEHLER: APP_VERSION in src/js/app.js nicht gefunden.')
    with open(os.path.join(ROOT, 'version.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'version': m.group(1)}, f)
    print(f'version.json erzeugt (Version {m.group(1)}).')

    vendor_out = os.path.join(ROOT, 'vendor')
    os.makedirs(vendor_out, exist_ok=True)
    shutil.copyfile(os.path.join(SRC, 'vendor', 'jsqr.js'), os.path.join(vendor_out, 'jsqr.js'))
    print('vendor/jsqr.js kopiert (wird nur bei Bedarf nachgeladen).')

    build_archive_index(ROOT)


if __name__ == '__main__':
    build()
