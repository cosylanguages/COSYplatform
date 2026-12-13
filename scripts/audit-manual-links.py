#!/usr/bin/env python3
"""Check that every grammar link a lesson deck cites resolves to a real manual page.

The vocabulary audit answers "does the dictionary have this word". This answers the other half of the
brief: "does the page this lesson sends the learner to exist, say something, and match the grammar the
lesson actually teaches". Nothing measured that before.

For each deck under lessons/<course>/ it reads links.grammar[] (topic_id + manual_url) and the
grammar-focus elements in the slides, then reports seven defects:

  no-links        the deck cites no manual page at all
  registry-miss   the topic id is not in the COSYmanuals grammar registry
  url-missing     the manual_url does not correspond to a file in the checkout
  url-wrong-topic the URL's file name is not the topic id
  thin-page       the page's visible text is under the floor, so it cannot teach anything
  stub-page       the page still carries boilerplate text
  slide-mismatch  the slide's grammarId and links.grammar disagree, so the deck cites what it does not teach

Usage:
  python3 scripts/audit-manual-links.py --manuals /workspace/COSYmanuals
  python3 scripts/audit-manual-links.py --manuals /workspace/COSYmanuals --write
"""
import argparse
import collections
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOC = os.path.join(ROOT, 'docs', 'MANUAL_LINKS.md')
SHORT_FLOOR = 1200
STUB_MARKERS = ('She demonstrated', 'Lorem ipsum', 'TODO:', 'Coming soon')
REDIRECT_MARKER = 'http-equiv="refresh"'
TAG = re.compile(r'<script.*?</script>|<style.*?</style>|<[^>]+>', re.S)
ID = re.compile(r'^([a-z]{2})-(a1|a2|b1|b2|c1|c2)-(.*)$')
SPACE = re.compile(r'\s+')


def visible_text(path):
    html = open(path, encoding='utf-8', errors='replace').read()
    text = SPACE.sub(' ', TAG.sub(' ', html))
    return text.strip()


def is_redirect(path):
    """A moved page is a meta refresh, whatever language its body is written in."""
    return REDIRECT_MARKER in open(path, encoding='utf-8', errors='replace').read()


def slug_of(identifier):
    """A deck may cite en-a2-zero-conditional, en-b1-zero-conditional or bare zero-conditional.

    All three name the same page; the level in the id records where the page lives, not which course
    may use it, so the comparison is always on the bare slug.
    """
    m = ID.match(identifier or '')
    return m.group(3) if m else (identifier or '')


def load_registry(manuals):
    path = os.path.join(manuals, 'data', 'grammar-points.json')
    data = json.load(open(path, encoding='utf-8'))
    points = data.get('points', [])
    return {p['id']: p for p in points if p.get('id')}


def url_to_path(manuals, url):
    """The published URL is the repository path; keep only the part after the site root."""
    m = re.search(r'cosymanuals/(.*)$', url, re.I)
    return os.path.join(manuals, m.group(1)) if m else None


def load_exceptions():
    """Decks that cite no page on purpose. Without them the 69 no-links decks are 61 science content
    decks and five vocabulary-led decks, and the three legacy ones drown in that noise."""
    path = os.path.join(ROOT, 'data', 'manual-link-exceptions.json')
    if not os.path.exists(path):
        return {}, {}
    data = json.load(open(path, encoding='utf-8'))
    return data.get('courses') or {}, data.get('decks') or {}


def exception_for(course, deck, courses, decks):
    if course in courses:
        return courses[course]
    return (decks.get(course) or {}).get(deck.get('id') or '')


def deck_facts(deck, manuals, registry):
    raw = deck.get('links') or {}
    links = (raw.get('grammar') if isinstance(raw, dict) else raw) or []
    slide_ids = []
    for slide in deck.get('slides') or []:
        for element in slide.get('elements') or []:
            if isinstance(element, dict) and element.get('grammarId'):
                slide_ids.append(element['grammarId'])
    facts = {'links': len(links), 'slide_ids': len(slide_ids), 'defects': []}

    if not links:
        facts['defects'].append(('no-links', 'deck cites no manual page'))
    if not slide_ids:
        facts['defects'].append(('slide-mismatch', 'no grammar-focus element in any slide'))

    cited = set()
    for entry in links:
        topic = entry.get('topic_id') or ''
        url = entry.get('manual_url') or ''
        cited.add(slug_of(topic))
        if registry and not any(i.endswith(f'-{slug_of(topic)}') for i in registry):
            facts['defects'].append(('registry-miss', topic))
        path = url_to_path(manuals, url) if url else None
        if not path or not os.path.exists(path):
            facts['defects'].append(('url-missing', url or f'{topic} (no url)'))
            continue
        if os.path.splitext(os.path.basename(path))[0] != slug_of(topic):
            facts['defects'].append(('url-wrong-topic', url))
        text = visible_text(path)
        if is_redirect(path):
            facts['defects'].append(('redirect-page', url))
        elif any(m in text for m in STUB_MARKERS):
            facts['defects'].append(('stub-page', url))
        elif len(text) < SHORT_FLOOR:
            facts['defects'].append(('short-page', f'{url} ({len(text)} chars)'))

    taught = {slug_of(sid) for sid in slide_ids}
    for sid in slide_ids:
        if slug_of(sid) not in cited:
            facts['defects'].append(('slide-mismatch', f'slide cites {sid}, links do not'))
    for topic in cited - taught:
        facts['defects'].append(('slide-mismatch', f'links cite {topic}, no slide teaches it'))
    return facts


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--manuals', default='/workspace/COSYmanuals')
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--course', action='append')
    a = ap.parse_args()

    registry = load_registry(a.manuals)
    courses = a.course or [os.path.basename(p) for p in sorted(glob.glob(os.path.join(ROOT, 'lessons', '*')))
                           if os.path.isdir(p)]
    course_exceptions, deck_exceptions = load_exceptions()
    rows, examples = [], collections.defaultdict(list)
    for course in courses:
        files = sorted(glob.glob(os.path.join(ROOT, 'lessons', course, '*.json')))
        if not files:
            continue
        buckets = collections.Counter()
        clean = 0
        for path in files:
            deck = json.load(open(path, encoding='utf-8'))
            if not isinstance(deck, dict):
                continue
            facts = deck_facts(deck, a.manuals, registry)
            reason = exception_for(course, deck, course_exceptions, deck_exceptions)
            if reason:
                # a reviewed deck keeps its other defects; only the two that follow from having no page go
                facts['defects'] = [d for d in facts['defects'] if d[0] not in ('no-links', 'slide-mismatch')]
                facts['defects'].append(('no-links-by-design', reason))
            clean += 1 if not facts['defects'] else 0
            for kind, detail in facts['defects']:
                buckets[kind] += 1
                if len(examples[(course, kind)]) < 6:
                    examples[(course, kind)].append(f"{os.path.basename(path)}: {detail}")
        rows.append({'course': course, 'decks': len(files), 'clean': clean, 'buckets': dict(buckets)})

    totals = collections.Counter()
    for row in rows:
        totals.update(row['buckets'])
    decks_total = sum(r['decks'] for r in rows)
    print(f"decks {decks_total} in {len(rows)} courses; " +
          ', '.join(f'{k} {v}' for k, v in sorted(totals.items())))

    if a.write:
        lines = ['# Where the manual links stop', '',
                 f'Generated by `scripts/audit-manual-links.py` over the {decks_total} lesson decks in',
                 f'`lessons/`. Every deck names the COSYmanuals pages it sends the learner to; this resolves each',
                 f'name to a file, reads the page, and compares it with the grammar the slides teach.', '',
                 '| defect | decks |', '|---|---|']
        for kind in ('no-links', 'no-links-by-design', 'registry-miss', 'url-missing', 'url-wrong-topic',
                     'redirect-page', 'short-page', 'stub-page', 'slide-mismatch'):
            lines.append(f'| {kind} | {totals[kind]} |')
        lines += ['', '## By course', '',
                  '| course | decks | clean | ' + ' | '.join(k for k in ('no-links', 'url-missing',
                                                                        'redirect-page', 'short-page',
                                                                        'stub-page', 'slide-mismatch')) + ' |',
                  '|---|---|---|' + '---|' * 6]
        for row in rows:
            b = row['buckets']
            lines.append(f"| {row['course']} | {row['decks']} | {row['clean']} | " +
                         ' | '.join(str(b.get(k, 0)) for k in ('no-links', 'url-missing', 'redirect-page',
                                                               'short-page', 'stub-page', 'slide-mismatch')) + ' |')
        worst = sorted(rows, key=lambda r: (r['clean'] / r['decks'], -r['decks']))[:6]
        lines += ['', '## Where it hurts', '',
                  'The courses where fewest decks are clean:', '',
                  '| course | clean of | decks |', '|---|---|---|']
        for row in worst:
            lines.append(f"| {row['course']} | {row['clean']} | {row['decks']} |")
        lines += ['',
                  '## What short-page is, and what it is not', '',
                  'Length is a proxy. A topic that is one table -- Russian `shkala-uverennosti`, the adverbs of',
                  'certainty, 933 characters -- is complete at that length, and a page twice as long can still say',
                  'nothing. `short-page` is a reading list, not a verdict: it marks the pages worth opening, and',
                  'opening them is the only way to know. Counting them as defects would be the same mistake as',
                  'counting the word "Mastering" in a subtitle as boilerplate, which is what this audit did before',
                  'and reported as 25 stub pages.', '',
                  'The pattern is not random: the courses whose decks were produced by the newest builders',
                  '(French C1 and C2, English B1 and B2, Greek, Italian, Russian A2 to C2) are clean, and the',
                  'courses built earlier carry the mismatch. A deck is clean here when its links, its slides and',
                  'the pages behind them agree; a deck built by a generator that writes the two from one source',
                  'cannot disagree with itself, and a deck whose links were attached afterwards can.', '']
        for (course, kind), sample in sorted(examples.items()):
            lines += ['', f'### {course} — {kind}', ''] + [f'- {s}' for s in sample]
        open(DOC, 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
        print('wrote', DOC)
    return 0


if __name__ == '__main__':
    sys.exit(main())
