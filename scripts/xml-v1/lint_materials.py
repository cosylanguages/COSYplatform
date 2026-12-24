#!/usr/bin/env python3
"""
Repository-level checks on the converted materials (what no single-file schema can see).

  python3 scripts/xml-v1/lint_materials.py <repo-root>

ERRORS (the structure is ambiguous or broken):
  duplicate-lesson-id      one lesson id pointing at more than one file
  non-ascii-lesson-id      ids must be ASCII (URLs, git quoting, schema IdType)
  duplicate-slot-in-course the same lesson id twice in one course
  slot-number-gap          slot numbers are not 1..n in order
  missing-file / id-mismatch  slot points at nothing, or at a file whose own id differs
WARNINGS (decide, do not block):
  orphan-lesson-file       a lesson file no course points at
  unlinked-slot            a slot with no plan lesson although the course has a plan
  unlinked-plan-lesson     a plan lesson with no slot although the course has a sequence
  placeholder-product      a catalogue entry with content="none"
"""
import collections, glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import convert_course as cc

ASCII_ID = re.compile(r'^[A-Za-z0-9][A-Za-z0-9._-]*$')


def lint(repo):
    results, products, man, status, detail, pbad = cc.convert_all(repo)
    errs, warns = collections.defaultdict(list), collections.defaultdict(list)
    id_files = collections.defaultdict(set)
    referenced = set()
    for name, (C, info, problems) in results.items():
        for k, v in problems:
            errs['missing-file' if k == 'missing-file' else 'id-mismatch'].append(f'{name}: {v}')
        seen = collections.Counter()
        nums = []
        for s in C.iter('slot'):
            lid, f = s.get('lesson'), s.get('file')
            nums.append(int(s.get('number')))
            seen[lid] += 1
            if not ASCII_ID.match(lid):
                errs['non-ascii-lesson-id'].append(f'{name}: {lid}')
            if f:
                id_files[lid].add(os.path.normpath(f)); referenced.add(os.path.normpath(f))
        for lid, n in seen.items():
            if n > 1: errs['duplicate-slot-in-course'].append(f'{name}: {lid} x{n}')
        if nums and nums != list(range(1, len(nums) + 1)):
            errs['slot-number-gap'].append(f'{name}: starts {nums[:3]}.. ends {nums[-2:]}')
        if info['has_plan'] and info['has_seq']:
            un = info['slots'] - info['linked']; pl = info['plan_lessons'] - info['linked']
            if un: warns['unlinked-slot'].append(f'{name}: {un}')
            if pl: warns['unlinked-plan-lesson'].append(f'{name}: {pl}')
    for lid, files in id_files.items():
        if len(files) > 1: errs['duplicate-lesson-id'].append(f'{lid}: {sorted(files)}')
    disk = {os.path.normpath(os.path.relpath(p, repo)) for p in glob.glob(os.path.join(repo, 'lessons', '**', '*'), recursive=True)
            if p.endswith(('.json', '.xml')) and '/_media/' not in p}
    for p in sorted(disk - referenced): warns['orphan-lesson-file'].append(p)
    for lang, P in products.items():
        for c in P.findall('course'):
            if c.get('content') == 'none': warns['placeholder-product'].append(f'{lang}:{c.get("id")}')
    return errs, warns, results


if __name__ == '__main__':
    errs, warns, results = lint(sys.argv[1] if len(sys.argv) > 1 else '.')
    print('ERRORS');   [print(f'  {k:26s}{len(v):5d}   e.g. {v[0][:120]}') for k, v in sorted(errs.items())] if errs else print('  none')
    print('WARNINGS'); [print(f'  {k:26s}{len(v):5d}   e.g. {v[0][:120]}') for k, v in sorted(warns.items())] if warns else print('  none')
    sys.exit(1 if errs else 0)
