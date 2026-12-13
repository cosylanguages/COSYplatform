#!/usr/bin/env python3
"""Make a deck's grammar links and its grammar-focus elements agree, additively.

`audit-manual-links.py` reports three kinds of disagreement: a deck links a page no slide teaches, a
slide teaches a page the deck does not link, and a deck has no grammar-focus element at all. The repair
never deletes: a link without a slide gets the slide element the generator would have written, and a
slide without a link gets the link, resolved to the page that exists in the COSYmanuals checkout.

A deck that has neither - five French A2 decks, for example - cannot be reconciled against itself, so the
curriculum is the second source: `--from-curriculum` reads the lesson's `grammarIds` and writes both halves, which
is what the generator would have done had it wired them.

Usage:
  python3 scripts/fix-manual-links.py --manuals /workspace/COSYmanuals --course general-french-a2 --write
  python3 scripts/fix-manual-links.py --manuals /workspace/COSYmanuals --from-curriculum --write
"""
import argparse
import glob
import json
import os
import re
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ID = re.compile(r'^([a-z]{2})-(a1|a2|b1|b2|c1|c2)-(.*)$')
LEVELS = ['a1', 'a1', 'a2', 'b1', 'b2', 'c1', 'c2']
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


LANG_NAME = {'english': 'en', 'french': 'fr', 'russian': 'ru', 'italian': 'it',
             'greek': 'el', 'german': 'de', 'spanish': 'es', 'portuguese': 'pt'}


def course_key(course):
    """`general-french-a2` -> ('fr', 'general', 'a2'); None when the folder names no language."""
    parts = course.split('-')
    for i, part in enumerate(parts):
        if part in LANG_NAME:
            return LANG_NAME[part], '-'.join(parts[:i]), '-'.join(parts[i + 1:])
    return None


def slug(text):
    s = unicodedata.normalize('NFD', str(text).lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    s = s.replace('&', ' e ').replace("'", '-').replace('\u2019', '-')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def curriculum_index(course):
    """slug -> grammarIds for every lesson of the course's curriculum, or {} when there is no file."""
    key = course_key(course)
    if not key:
        return {}
    lang, track, level = key
    path = os.path.join(ROOT, 'curriculums', lang, track, level.split('-')[0].upper() + '.json')
    if not os.path.exists(path):
        return {}
    data = json.load(open(path, encoding='utf-8'))
    out = {}
    for unit in data.get('units') or []:
        for lesson in unit.get('lessons') or []:
            ids = [i for i in lesson.get('grammarIds') or [] if i]
            if ids:
                out[slug(lesson.get('title'))] = ids
    return out


def fill_from_curriculum(deck, lessons, pages):
    """Give a deck with no grammar link and no grammar-focus element the pair its curriculum declares."""
    if not lessons or not deck.get('id'):
        return False, []
    raw = deck.get('links')
    linked = (raw.get('grammar') if isinstance(raw, dict) else raw) or []
    taught = [e['grammarId'] for s in deck.get('slides') or []
              for e in s.get('elements') or [] if isinstance(e, dict) and e.get('grammarId')]
    if linked or taught:
        return False, []
    prefix = f"{deck.get('language')}-{str(deck.get('level') or '').lower()}-"
    key = deck['id'][len(prefix):] if deck['id'].startswith(prefix) else deck['id']
    ids = lessons.get(key) or lessons.get(slug(key)) or []
    slide = grammar_slide(deck)
    if not ids or slide is None:
        return False, []
    level = str(deck.get('level') or '').lower()
    added, unresolved = [], []
    for grammar_id in ids:
        slug_ = slug_of(grammar_id)
        page = pages.get(slug_)
        if not page:
            unresolved.append(slug_)
            continue
        new_id = f"{deck.get('language')}-{pick_level(page, level)}-{slug_}"
        if new_id in taught:
            continue
        added.append({'type': 'grammar-focus', 'grammarId': new_id})
        taught.append(new_id)
        linked.append({'topic_id': slug_, 'manual_url': page[pick_level(page, level)]})
    if not added:
        return False, unresolved
    first = next((i for i, e in enumerate(slide.get('elements') or [])
                  if isinstance(e, dict) and e.get('type') == 'instruction'), 0)
    slide.setdefault('elements', [])
    for offset, element in enumerate(added):
        slide['elements'].insert(first + 1 + offset, element)
    if isinstance(raw, dict):
        raw['grammar'] = linked
    else:
        deck['links'] = {'grammar': linked}
    return True, unresolved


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
    ap.add_argument('--from-curriculum', action='store_true',
                    help='also fill a deck that has no grammar link at all from its curriculum grammarIds')
    ap.add_argument('--write', action='store_true')
    a = ap.parse_args()

    courses = a.course or [os.path.basename(p) for p in sorted(glob.glob(os.path.join(ROOT, 'lessons', '*')))
                           if os.path.isdir(p)]
    total_changed, unresolved_all = 0, []
    for course in courses:
        files = sorted(glob.glob(os.path.join(ROOT, 'lessons', course, '*.json')))
        cache, changed = {}, 0
        lessons = curriculum_index(course) if a.from_curriculum else {}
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
            if a.from_curriculum and not did:
                did, unresolved = fill_from_curriculum(deck, lessons, cache[lang])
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
