#!/usr/bin/env python3
"""
DRY RUN of the per-language layout. Moves nothing; reports what the move would do and what needs a human decision.

  materials/<lang>/product.xml
  materials/<lang>/<track>/<level>/course.xml                (the main sequence)
  materials/<lang>/<track>/<level>/course.<variant>.xml      (alternative sequences over the same lesson pool)
  materials/<lang>/<track>/<level>/lessons/<file>            (the lesson pool for that group)

A "group" is (lang, track, level). Variants (foundations, inspired ...) share their group's lesson pool.

  python3 scripts/xml-v1/plan_layout.py <repo-root> [--map /tmp/layout-map.tsv]
"""
import collections, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import convert_course as cc


def plan(repo):
    results, products, man, status, detail, pbad = cc.convert_all(repo)
    groups = collections.defaultdict(set)         # file -> {group}
    for name, (C, info, _) in results.items():
        g = (C.get('lang'), C.get('track'), (C.get('level') or 'multi').lower())
        for s in C.iter('slot'):
            if s.get('file'):
                groups[os.path.normpath(s.get('file'))].add(g)
    owner, shared = {}, {}
    for f, gs in groups.items():
        if len(gs) == 1:
            owner[f] = next(iter(gs))
        else:
            # prefer the group whose track matches the file's current folder prefix, else the first alphabetically
            folder = f.split(os.sep)[1]
            match = [g for g in sorted(gs) if folder.startswith(g[1])]
            owner[f] = match[0] if match else sorted(gs)[0]
            shared[f] = (sorted(gs), bool(match))
    target = {f: os.path.join('materials', g[0], g[1], g[2], 'lessons', os.path.basename(f)) for f, g in owner.items()}
    by_target = collections.defaultdict(list)
    for f, t in target.items():
        by_target[t].append(f)
    collisions = {t: fs for t, fs in by_target.items() if len(fs) > 1}
    return results, owner, shared, target, collisions


if __name__ == '__main__':
    repo = sys.argv[1]
    results, owner, shared, target, collisions = plan(repo)
    per = collections.Counter(g[0] for g in owner.values())
    print(f'lesson files that would move: {len(target)}')
    print('per language:', dict(per.most_common()))
    print(f'groups (lang/track/level): {len(set(owner.values()))}')
    ambiguous = {f: v for f, v in shared.items() if not v[1]}
    print(f'files used by courses of more than one group: {len(shared)}  | owner chosen by folder-name match: {len(shared) - len(ambiguous)}  | ambiguous (needs a human): {len(ambiguous)}')
    for f, (gs, _) in list(ambiguous.items())[:3]:
        print('   ambiguous e.g.', f, '->', gs)
    print(f'TARGET COLLISIONS (two different source files, same destination name): {len(collisions)}')
    for t, fs in list(collisions.items())[:3]:
        print('   ', t, '<-', fs)
    if '--map' in sys.argv:
        with open(sys.argv[sys.argv.index('--map') + 1], 'w', encoding='utf-8') as fh:
            for f in sorted(target):
                fh.write(f'{f}\t{target[f]}\n')
        print('map written')
