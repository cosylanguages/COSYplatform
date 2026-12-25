#!/usr/bin/env python3
"""Check scripts/data/theme-crosswalk.json against a COSYdictionary checkout.

The crosswalk maps the platform theme grid (t01-t22) onto the dictionary taxonomy. The unit
test only proves the file is internally consistent; this script proves the dictionary still
says what the crosswalk claims, which needs the other repository.

    python3 scripts/check-theme-crosswalk.py --cosydictionary ../COSYdictionary
"""
import argparse
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CROSSWALK = os.path.join(ROOT, 'scripts', 'data', 'theme-crosswalk.json')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cosydictionary', default=os.environ.get('COSYDICTIONARY', '/tmp/COSYdictionary'))
    a = ap.parse_args()

    taxonomy_path = os.path.join(a.cosydictionary, 'taxonomy', 'themes.json')
    if not os.path.exists(taxonomy_path):
        sys.exit(f'no taxonomy at {taxonomy_path}')
    taxonomy = json.load(open(taxonomy_path, encoding='utf-8'))
    themes = taxonomy['domains']['vocabulary']['themes']
    theme_ids = {t['id'] for t in themes}
    sub_ids = {s['id'] for t in themes for s in t.get('subthemes', [])}
    version = taxonomy.get('meta', {}).get('version')

    cw = json.load(open(CROSSWALK, encoding='utf-8'))
    errors = []

    declared = cw['sources'].get('dictionary_version')
    if version and declared != version:
        errors.append(f'taxonomy version is {version}, crosswalk says {declared}')

    reached = set()
    for tid, entry in cw['platform_to_dictionary'].items():
        for target in entry['targets']:
            base = target[:3]
            if base not in theme_ids:
                errors.append(f'{tid}: {target} does not exist in the taxonomy')
            elif len(target) > 3 and target not in sub_ids:
                errors.append(f'{tid}: sub-theme {target} does not exist in the taxonomy')
            reached.add(base)

    diffuse = set(cw['dictionary_only'])
    for tid in diffuse:
        if tid not in theme_ids:
            errors.append(f'dictionary_only: {tid} does not exist in the taxonomy')

    unreached = sorted(theme_ids - reached - diffuse)
    invented = sorted((reached | diffuse) - theme_ids)
    for tid in unreached:
        errors.append(f'taxonomy theme {tid} is neither mapped nor listed as dictionary_only')
    for tid in invented:
        errors.append(f'crosswalk names {tid}, which the taxonomy does not have')

    for tid in cw['proposed']['dictionary']:
        if tid in theme_ids:
            errors.append(f'{tid} is proposed but already exists in the taxonomy')

    gaps = [tid for tid, e in cw['platform_to_dictionary'].items() if e['status'] == 'gap']
    print(f'taxonomy v{version}: {len(theme_ids)} themes, {len(sub_ids)} sub-themes')
    print(f'crosswalk: {len(cw["platform_to_dictionary"])} platform themes, '
          f'{len(reached)} dictionary themes reached, {len(diffuse)} diffuse, {len(gaps)} gaps {gaps}')
    if errors:
        for e in errors:
            print('ERROR', e)
        sys.exit(1)
    print('ok')


if __name__ == '__main__':
    main()
