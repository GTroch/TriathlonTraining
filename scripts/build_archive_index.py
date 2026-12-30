#!/usr/bin/env python3
"""Erzeugt fuer jeden Ordner "plaene-<code>" eine index.json mit der Liste
seiner Plan-Dateien, passend zur Code-Eingabe im Planarchiv der App
(archList() in js/app.js). Der Ordnername wird dabei vereinheitlicht
(klein, ohne Umlaute und Sonderzeichen).

Wird von scripts/build.py aufgerufen (auch lokal, damit das Planarchiv beim
Testen mit python3 -m http.server funktioniert) und lief frueher als
eigener Inline-Schritt im GitHub-Actions-Workflow.
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def norm(s):
    s = s.lower()
    for a, b in (('ä', 'ae'), ('ö', 'oe'), ('ü', 'ue'), ('ß', 'ss')):
        s = s.replace(a, b)
    return re.sub('[^a-z0-9]', '', s)[:40]


def build_archive_index(root=ROOT):
    for d in sorted(os.listdir(root)):
        full = os.path.join(root, d)
        if not (os.path.isdir(full) and d.lower().startswith('plaene-')):
            continue
        target_name = 'plaene-' + norm(d[7:])
        target = os.path.join(root, target_name)
        if target_name != d and not os.path.exists(target):
            os.rename(full, target)
            full = target
        files = []
        for r, dirs, fs in os.walk(full):
            dirs[:] = [x for x in dirs if not x.startswith('.')]
            for f in fs:
                if f.lower().endswith('.json') and not (r == full and f.lower() == 'index.json'):
                    files.append(os.path.relpath(os.path.join(r, f), full).replace(os.sep, '/'))
        files.sort()
        with open(os.path.join(full, 'index.json'), 'w', encoding='utf-8') as fh:
            json.dump({'files': files}, fh, ensure_ascii=False)
        print(f'{target_name}: {len(files)} Plan-Dateien')


if __name__ == '__main__':
    build_archive_index()
