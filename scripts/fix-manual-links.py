#!/usr/bin/env python3
"""Make a deck's grammar links and its grammar-focus elements agree, additively.

`audit-manual-links.py` reports three kinds of disagreement: a deck links a page no slide teaches, a
slide teaches a page the deck does not link, and a deck has no grammar-focus element at all. The repair
never deletes: a link without a slide gets the slide element the generator would have written, and a
slide without a link gets the link, resolved to the page that exists in the COSYmanuals checkout.

Usage:
  python3 scripts/fix-manual-links.py --manuals /workspace/COSYmanuals --course general-french-a2 --write
"""
import argparse
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ID = re.compile(r'^([a-z]{2})-(a1|a2|b1|b2|c1|c2)-(.*)$')
LEVELS = ['a0', 'a1', 'a2', 'b1', 'b2', 'c1', 'c2']
URL_ROOT = 'https://cosylanguages.github.io/COSYManuals/'


def slug_of(identifier):
    m = ID.match(identifier or '')
    return m.group(3) if m else (identifier or '')


def index_pages(manuals, lang):
    """slug -> {level: url} for every topic page of one language."""
    pages = {}
    for path in glob.glob(os.path.join(manuals, 'manuals', lang, 'grammar', '*', 'topics', '*.html')):
        level = os.path.basename(os.path.dirname(os.path.dirname(path)))
        slug = os.path.splitext(os.path.basename(path))[0]
        pages.setdefault(slug, {})[level] = URL_ROOT + f'manuals/{lang}/grammar/{level}/topics/{slug}.html'
    return pages


def pick_level(levels, wanted):
    """The page for the deck's own level if it exists, else the nearest level by distance."""
    if wanted in levels:
        return wanted
    target = LEVELS.index(wanted) if wanted in LEVELS else 0
    return min(levels, key=lambda l: abs(LEVELS.index(l) - target))


def grammar_slide(deck):
    for slide in deck.get('slides') or []:
        if any(isinstance(e, dict) and e.get('grammarId') for e in slide.get('elements') or []):
            return slide
    for slide in deck.get('slides') or []:
        if 'grammar' in str(slide.get('title', '')).lower() or 'grammaire' in str(slide.get('title', '')).lower():
            return slide
    slides = deck.get('slides') or []
    return slides[4] if len(slides) > 4 else (slides[-1] if slides else None)


def repair(deck, pages):
    lang = deck.get('language') or ''
    level = str(deck.get('level') or '').lower()
    raw = deck.get('links')
    links = (raw.get('grammar') if isinstance(raw, dict) else raw) if raw else []
    if links is None:
        links = []
    slide = grammar_slide(deck)
    taught = [e['grammarId'] for s in deck.get('slides') or []
              for e in s.get('elements') or [] if isinstance(e, dict) and e.get('grammarId')]
    taught_slugs = {slug_of(t) for t in taught}
    linked_slugs = {slug_of(l.get('topic_id')) for l in links}
    changed, unresolved = False, []

    for link in links:
        slug = slug_of(link.get('topic_id'))
        if slug in taught_slugs or slide is None:
            continue
        page = pages.get(slug)
        if not page:
            unresolved.append(slug)
            continue
        new_id = f'{lang}-{pick_level(page, level)}-{slug}'
        if new_id in taught:
            continue
        slide.setdefault('elements', []).append({'type': 'grammar-focus', 'grammarId': new_id})
        taught.append(new_id)
        taught_slugs.add(slug)
        changed = True

    for slug in sorted(taught_slugs - linked_slugs):
        page = pages.get(slug)
        if not page:
            unresolved.append(slug)
            continue
        entry = {'topic_id': slug, 'manual_url': page[pick_level(page, level)]}
        links.append(entry)
        changed = True

    if changed:
        if isinstance(raw, dict):
            raw['grammar'] = links
        else:
            deck['links'] = {'grammar': links}
    return changed, unresolved


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--manuals', default='/workspace/COSYmanuals')
    ap.add_argument('--course', action='append')
    ap.add_argument('--write', action='store_true')
    a = ap.parse_args()

    courses = a.course or [os.path.basename(p) for p in sorted(glob.glob(os.path.join(ROOT, 'lessons', '*')))
                           if os.path.isdir(p)]
    total_changed, unresolved_all = 0, []
    for course in courses:
        files = sorted(glob.glob(os.path.join(ROOT, 'lessons', course, '*.json')))
        cache, changed = {}, 0
        for path in files:
            deck = json.load(open(path, encoding='utf-8'))
            if not isinstance(deck, dict):
                continue
            lang = deck.get('language')
            if not lang:
                continue
            if lang not in cache:
                cache[lang] = index_pages(a.manuals, lang)
            did, unresolved = repair(deck, cache[lang])
            unresolved_all += [(os.path.basename(path), u) for u in unresolved]
            if did:
                changed += 1
                if a.write:
                    json.dump(deck, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
                    open(path, 'a').write('\n')
        total_changed += changed
        if changed:
            print(f'{course}: {changed} deck(s) repaired' + ('' if a.write else ' (dry run)'))
    print(f'decks repaired: {total_changed}; slugs with no page: {len(unresolved_all)}')
    for name, slug in unresolved_all[:10]:
        print(f'  {name}: {slug}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
