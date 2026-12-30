#!/usr/bin/env python3
"""Baut index.html aus den Quelldateien in src/.

Die eigentliche Entwicklung findet in src/ statt (style.css, body.html,
js/data.js, js/app.js, vendor/*). index.html am Repo-Root ist ein
generiertes Artefakt und wird hier aus src/template.html zusammengesetzt,
indem Zeilen der Form "<!--BUILD:INCLUDE <pfad>-->" durch den Inhalt von
src/<pfad> ersetzt werden. Laeuft lokal (`python3 scripts/build.py`) und
als Schritt im GitHub-Actions-Workflow vor dem Deploy.
"""
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
INCLUDE_RE = re.compile(r'^<!--BUILD:INCLUDE (.+?)-->\s*$')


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


if __name__ == '__main__':
    build()
