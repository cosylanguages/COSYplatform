#!/usr/bin/env python3
"""
Reference grader for compiled lessons: grade(key, responses) -> (correct, total).

Responses are plain dicts keyed by the stable ids on the student file:
  quiz question id   -> set of option ids         truth statement id -> bool
  gap id             -> str                       matching id        -> {prompt id: choice id}
  sort id            -> {item id: box id}         order id           -> [item ids in the learner's order]
  sentence id        -> str                       correction item id -> str

This is a specification-by-example for the classroom/Supabase side (which should grade server-side, from the key,
and never ship the key to the browser). It also powers the attacker tests in test_compile.py.
"""
import re


def norm(s):
    return re.sub(r'\s+', ' ', s or '').strip().casefold()


def oracle(key):
    """What a perfect student would answer."""
    r = {}
    for k in key:
        t, f = k.tag, k.get('for')
        if t == 'quiz-key': r[f] = {c.get('ref') for c in k.findall('correct')}
        elif t == 'truth-key': r[f] = k.get('value') == 'true'
        elif t == 'gap-key': r[f] = k.get('answer').split('|')[0]
        elif t == 'match-key': r[f] = {p.get('prompt'): p.get('choice') for p in k.findall('pair')}
        elif t == 'sort-key': r[f] = {p.get('item'): p.get('box') for p in k.findall('place')}
        elif t == 'order-key': r[f] = [i.get('ref') for i in k.findall('item')]
        elif t in ('sentence-key', 'correction-key'): r[f] = k.get('answer')
    return r


def grade(key, resp):
    correct = total = 0
    by = {}
    def add(kind, ok, n=1):
        nonlocal correct, total
        total += n; correct += n if ok is True else (ok if isinstance(ok, int) and not isinstance(ok, bool) else 0)
        c, t = by.get(kind, (0, 0)); by[kind] = (c + (n if ok is True else (ok if isinstance(ok, int) and not isinstance(ok, bool) else 0)), t + n)
    for k in key:
        t, f = k.tag, k.get('for')
        got = resp.get(f)
        if t == 'quiz-key': add('quiz', got is not None and set(got) == {c.get('ref') for c in k.findall('correct')})
        elif t == 'truth-key': add('true-false', got is not None and got == (k.get('value') == 'true'))
        elif t == 'gap-key': add('gap', got is not None and norm(got) in {norm(a) for a in k.get('answer').split('|')})
        elif t == 'match-key':
            pairs = k.findall('pair'); g = got or {}
            add('matching', sum(1 for p in pairs if g.get(p.get('prompt')) == p.get('choice')), len(pairs))
        elif t == 'sort-key':
            places = k.findall('place'); g = got or {}
            add('sort', sum(1 for p in places if g.get(p.get('item')) == p.get('box')), len(places))
        elif t == 'order-key': add('order', got is not None and list(got) == [i.get('ref') for i in k.findall('item')])
        elif t in ('sentence-key', 'correction-key'):
            add('sentence' if t == 'sentence-key' else 'correction', got is not None and norm(got) == norm(k.get('answer')))
    return correct, total, by
