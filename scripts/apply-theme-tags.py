#!/usr/bin/env python3
"""Add theme tags declared in scripts/data/theme-tags.json to the units that lack them.

Only missing keys are added, and they are inserted after `title` so that no existing key moves. Units that
already carry a theme are never rewritten: a recut owns its themes, and this script exists for units whose
titles name a situation but which shipped without a tag.

    python3 scripts/apply-theme-tags.py            # report what would change
    python3 scripts/apply-theme-tags.py --write    # apply
"""
import argparse
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TAGS = os.path.join(ROOT, 'scripts', 'data', 'theme-tags.json')
DECLARED = os.path.join(ROOT, 'scripts', 'data', 'unit-metadata.json')


def curriculum_path(course):
    track, lang, level = course.split('-')
    if track == 'general':
        return os.path.join(ROOT, 'curriculums', lang, 'general', level.upper() + '.json')
    return os.path.join(ROOT, 'curriculums', lang, track, level.upper() + '.json')


def insert_after(unit, anchor, key, value):
    """Return a new unit dict with `key` placed after `anchor`, everything else in its original order."""
    out = {}
    placed = False
    for k, v in unit.items():
        out[k] = v
        if k == anchor:
            out[key] = value
            placed = True
    if not placed:
        out[key] = value
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    a = ap.parse_args()
    tags = {k: v for k, v in json.load(open(TAGS, encoding='utf-8')).items() if not k.startswith('_')}
    declared = json.load(open(DECLARED, encoding='utf-8'))

    added = skipped = 0
    for course, units in sorted(tags.items()):
        path = curriculum_path(course)
        if not os.path.exists(path):
            print(f'{course}: no curriculum file at {path}')
            continue
        data = json.load(open(path, encoding='utf-8'))
        changed = False
        for number, meta in units.items():
            slot = next((i for i, u in enumerate(data['units']) if str(u['unit']) == str(number)), None)
            if slot is None:
                print(f'{course}: unit {number} not found')
                continue
            unit = data['units'][slot]
            if unit.get('theme'):
                skipped += 1
                continue
            print(f"{course} unit {number}: {meta['theme']} — {meta['macroFunction'][:50]}")
            unit = insert_after(unit, 'title', 'theme', meta['theme'])
            unit = insert_after(unit, 'theme', 'macroFunction', meta['macroFunction'])
            data['units'][slot] = unit
            added += 1
            changed = True
        if changed:
            declared.setdefault(course, {'units': {}}).setdefault('units', {}).update({
                str(n): {'theme': m['theme'], 'macroFunction': m['macroFunction']} for n, m in units.items()
            })
            if a.write:
                open(path, 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, indent=2) + '\n')

    if a.write:
        open(DECLARED, 'w', encoding='utf-8').write(json.dumps(declared, ensure_ascii=False, indent=2) + '\n')
    print(f'{added} units tagged, {skipped} already had a theme' + ('' if a.write else ' (dry run)'))


if __name__ == '__main__':
    main()
