#!/usr/bin/env python3
"""Validiert alle Plan-Dateien in plaene-*/ gegen das avg-plan-Format, das
fileToPlans() in index.html akzeptiert, und prueft Uebungs-IDs gegen die
echte EXERCISES-Datenbank. Laeuft lokal (`python3 scripts/validate_plans.py`)
und als Schritt im GitHub-Actions-Workflow vor dem Deploy."""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load_valid_exercise_ids():
    with open(os.path.join(ROOT, 'index.html'), encoding='utf-8') as f:
        html = f.read()
    m = re.search(r'const EXERCISES = \[(.*?)\n\];', html, re.S)
    if not m:
        print('FEHLER: EXERCISES-Datenbank in index.html nicht gefunden.')
        sys.exit(1)
    return set(re.findall(r"id:\s*'([^']+)'", m.group(1)))


def plans_from(obj):
    if isinstance(obj, list):
        return obj
    if isinstance(obj, dict) and isinstance(obj.get('plans'), list):
        return obj['plans']
    if isinstance(obj, dict) and obj.get('days'):
        return [obj]
    return None


def check_plan(pl, path, valid_ids, errors):
    if not isinstance(pl, dict):
        errors.append(f'{path}: Plan ist kein Objekt')
        return
    name = pl.get('name') or '(ohne Namen)'
    days = pl.get('days')
    if not isinstance(days, list) or not days:
        errors.append(f'{path}: Plan "{name}" hat keine "days"-Liste')
        return
    for di, d in enumerate(days):
        if not isinstance(d, dict):
            errors.append(f'{path}: Plan "{name}" Tag {di + 1} ist kein Objekt')
            continue
        dname = d.get('name') or d.get('n') or f'Tag {di + 1}'
        exs = d.get('exercises', d.get('i'))
        if not isinstance(exs, list) or not exs:
            errors.append(f'{path}: Plan "{name}" / "{dname}" hat keine Uebungen')
            continue
        for ei, e in enumerate(exs):
            if not isinstance(e, dict):
                errors.append(f'{path}: Plan "{name}" / "{dname}" Uebung {ei + 1} ist kein Objekt')
                continue
            eid, ename = e.get('id'), e.get('name')
            if not eid and not ename:
                errors.append(f'{path}: Plan "{name}" / "{dname}" Uebung {ei + 1} hat weder "id" noch "name"')
            elif eid and eid not in valid_ids:
                errors.append(f'{path}: Plan "{name}" / "{dname}" Uebung {ei + 1} referenziert unbekannte Uebungs-ID "{eid}"')


def main():
    valid_ids = load_valid_exercise_ids()
    print(f'{len(valid_ids)} bekannte Uebungs-IDs aus index.html geladen.')

    paths = sorted(
        p for p in glob.glob(os.path.join(ROOT, 'plaene-*', '**', '*.json'), recursive=True)
        if os.path.basename(p).lower() != 'index.json'
    )
    if not paths:
        print('Keine Plan-Dateien gefunden.')
        return

    errors = []
    checked = 0
    for path in paths:
        rel = os.path.relpath(path, ROOT).replace(os.sep, '/')
        try:
            with open(path, encoding='utf-8') as f:
                obj = json.load(f)
        except Exception as e:
            errors.append(f'{rel}: ungueltiges JSON ({e})')
            continue
        plans = plans_from(obj)
        if plans is None:
            errors.append(f'{rel}: kein Plan im avg-plan-Format gefunden')
            continue
        for pl in plans:
            check_plan(pl, rel, valid_ids, errors)
        checked += 1

    print(f'{checked} Datei(en) geprueft.')
    if errors:
        print(f'\n{len(errors)} Fehler gefunden:\n')
        for e in errors:
            print(' -', e)
        sys.exit(1)
    print('Alle Plan-Dateien sind gueltig.')


if __name__ == '__main__':
    main()
