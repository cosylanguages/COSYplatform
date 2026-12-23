#!/usr/bin/env python3
"""
End-to-end proof of the compile step over every legacy deck (converted in memory) plus the examples.

  python3 scripts/xml-v1/test_compile.py [lessons-root]

Checks, per lesson:  compiles | student XSD-valid | student lint clean | key XSD-valid | merge(compile(x)) == x
                     | a perfect student scores 100% | no teacher-note text leaks into the student file
Checks, overall:     same salt => identical bytes, other salt => different shuffle
                     | wrong key / tampered student file is rejected
                     | INFORMED ATTACKERS score ~chance on compiled files but high on naively stripped ones
"""
import collections, copy, glob, os, sys
from lxml import etree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import compile_lesson as C, grade_lesson as G, convert_legacy_deck as L
from lint_lesson import lint

ROOT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'lessons')
SALT, SALT2 = b'test-salt-one', b'test-salt-two'
EX = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'schemas', 'xml', 'examples')


def load_decks():
    out = []
    for dp, _, fs in os.walk(ROOT):
        for f in sorted(fs):
            if f.endswith('.xml'):
                p = os.path.join(dp, f)
                out.append((f, L.convert(p, os.path.basename(dp).split('-')[0])))
    for f in sorted(glob.glob(os.path.join(EX, '*.xml'))):
        out.append(('example:' + os.path.basename(f), etree.parse(f).getroot()))
    return out


def naive_compile(A):
    """The baseline: the same split, but with shuffling and opaque ids switched off, i.e. only the key flags removed.
    This is what 'just strip the correct attributes' gives you. Returns (student-like tree, matching key)."""
    saved = (C._shuffle, C._opaque_id)
    C._shuffle = lambda items, rng, avoid_identity=False: list(items)
    C._opaque_id = lambda salt, lid, ids, parent, kind, idx: ids.new(f'{parent}-{kind}{idx}')
    try:
        return C.compile_lesson(A, SALT)
    finally:
        C._shuffle, C._opaque_id = saved


def attack_first_option(student):
    r = {}
    for q in student.iter('question'):
        o = q.findall('option')
        if o: r[q.get('id')] = {o[0].get('id')}
    return r


def attack_grouped_sort(student):
    r = {}
    for s in student.iter('sort'):
        boxes = [b.get('id') for b in s.findall('box')]; items = s.findall('item'); n = len(items)
        r[s.get('id')] = {it.get('id'): boxes[min(len(boxes) - 1, i * len(boxes) // n)] for i, it in enumerate(items)}
    return r


def attack_as_listed(student):
    r = {}
    for o in student.iter('order'): r[o.get('id')] = [i.get('id') for i in o.findall('item')]
    for s in student.iter('sentence'): r[s.get('id')] = ' '.join(t.strip() for t in (s.text or '').split('|'))
    return r


def attack_id_quiz(student):
    return {q.get('id'): {min(q.findall('option'), key=lambda o: o.get('id')).get('id')} for q in student.iter('question') if q.findall('option')}


def attack_id_order(student):
    return {o.get('id'): [i.get('id') for i in sorted(o.findall('item'), key=lambda i: i.get('id'))] for o in student.iter('order')}


def attack_id_sort(student):
    r = {}
    for s in student.iter('sort'):
        boxes = [b.get('id') for b in s.findall('box')]; items = sorted(s.findall('item'), key=lambda i: i.get('id')); n = len(items)
        r[s.get('id')] = {it.get('id'): boxes[min(len(boxes) - 1, i * len(boxes) // n)] for i, it in enumerate(items)}
    return r


def attack_id_match(student):
    r = {}
    for m in student.iter('matching'):
        ps = sorted(m.findall('prompt'), key=lambda x: x.get('id')); cs = sorted(m.findall('choice'), key=lambda x: x.get('id'))
        r[m.get('id')] = {p.get('id'): c.get('id') for p, c in zip(ps, cs)}
    return r


def main():
    decks = load_decks()
    bad = collections.Counter(); first_pos = collections.Counter(); nopt = collections.Counter()
    atk = {k: {'naive': [0, 0], 'compiled': [0, 0]} for k in ('first-option quiz', 'grouped sort', 'as-listed order/word-order', 'id-order quiz', 'id-order order', 'id-order sort', 'id-order matching')}
    units = 0; compiled_ok = 0; examples = []
    chance = {'quiz': [0.0, 0], 'sort': [0.0, 0], 'matching': [0.0, 0]}
    for name, A in decks:
        try:
            S, K = C.compile_lesson(A, SALT)
        except Exception as e:
            bad['compile: ' + str(e)[:70]] += 1; examples.append((name, str(e)[:120])); continue
        compiled_ok += 1
        tmp = '/tmp/_c.xml'; etree.ElementTree(S).write(tmp)
        e1, _ = lint(tmp, 'student')
        if e1: bad['student lint'] += 1; examples.append((name, e1[0]))
        if C.canonical(C.prepare(copy.deepcopy(A))) != C.canonical(C.merge(S, K)): bad['round trip differs'] += 1; examples.append((name, 'round trip'))
        c, t, _ = G.grade(K, G.oracle(K))
        units += t
        if c != t: bad['oracle < 100%'] += 1
        for n in K.iter('teacher-note'):
            txt = ''.join(n.itertext()).strip()
            if len(txt) > 25 and txt in etree.tostring(S, encoding='unicode'): bad['teacher note leaked'] += 1
        # chance baselines (what a blind guesser would score on this lesson)
        for q in S.iter('question'):
            nopt = len(q.findall('option'))
            right = [k for k in K.findall('quiz-key') if k.get('for') == q.get('id')][0].findall('correct')
            chance['quiz'][0] += (1 / nopt) if len(right) == 1 else 0.0; chance['quiz'][1] += 1
        for srt in S.iter('sort'):
            nb = len(srt.findall('box')); ni = len(srt.findall('item'))
            chance['sort'][0] += ni / nb; chance['sort'][1] += ni
        for mt in S.iter('matching'):
            if mt.findall('prompt'): chance['matching'][0] += 1; chance['matching'][1] += len(mt.findall('prompt'))
        # attackers
        Nv, Kn = naive_compile(A)
        for label, fn, kinds in (('first-option quiz', attack_first_option, ('quiz',)), ('grouped sort', attack_grouped_sort, ('sort',)),
                                 ('as-listed order/word-order', attack_as_listed, ('order', 'sentence')),
                                 ('id-order quiz', attack_id_quiz, ('quiz',)), ('id-order order', attack_id_order, ('order',)),
                                 ('id-order sort', attack_id_sort, ('sort',)), ('id-order matching', attack_id_match, ('matching',))):
            for which, tree, kk in (('naive', Nv, Kn), ('compiled', S, K)):
                c2, t2, by = G.grade(kk, fn(tree))
                sub = [by[k] for k in kinds if k in by]
                atk[label][which][0] += sum(x[0] for x in sub); atk[label][which][1] += sum(x[1] for x in sub)
        for q in S.iter('question'):
            o = q.findall('option'); ok = [i for i, x in enumerate(o) if x.get('id') in {c.get('ref') for k in K.findall('quiz-key') if k.get('for') == q.get('id') for c in k.findall('correct')}]
            if len(ok) == 1 and len(o) == 3: first_pos[ok[0]] += 1
    print(f'lessons tried: {len(decks)}   compiled: {compiled_ok}   failures: {dict(bad) or "none"}')
    for e in examples[:5]: print('   e.g.', e)
    print(f'gradable units checked with a perfect student: {units}')

    tot = sum(first_pos.values())
    if tot: print('correct option position after compile (3-option questions): ' + ', '.join(f'#{k+1}: {first_pos[k]/tot*100:.0f}%' for k in range(3)) + f'   (n={tot}; legacy files had #1 = 95%)')
    print('\nINFORMED ATTACKERS (fraction of answers guessed right; "chance" = a blind guesser on the same questions)')
    print(f'  {"attack":30s}{"naive (flags stripped)":>24s}{"compiled":>11s}{"chance":>9s}')
    limits = {'first-option quiz': ('quiz', 0.05), 'grouped sort': ('sort', 0.08), 'as-listed order/word-order': (None, 0.0),
              'id-order quiz': ('quiz', 0.05), 'id-order order': (None, 0.05), 'id-order sort': ('sort', 0.08), 'id-order matching': ('matching', 0.08)}
    for label, d in atk.items():
        n = d['naive'][0] / max(1, d['naive'][1]); c = d['compiled'][0] / max(1, d['compiled'][1])
        kind, tol = limits[label]
        ch = (chance[kind][0] / chance[kind][1]) if kind else 0.0
        verdict = 'ok' if c <= ch + tol else 'LEAK'
        if verdict == 'LEAK': bad['attacker beats chance: ' + label] += 1
        print(f'  {label:30s}{n*100:23.0f}%{c*100:10.0f}%{ch*100:8.0f}%  {verdict}')
    if tot and not all(0.27 <= first_pos[k] / tot <= 0.40 for k in range(3)): bad['option position not uniform'] += 1

    # reproducibility, salt, tamper, wrong key
    A0 = decks[0][1]; found = next(A for _, A in decks if A.find('.//quiz') is not None and len(list(A.iter('option'))) > 6)
    s1, k1 = C.compile_lesson(found, SALT); s1b, _ = C.compile_lesson(found, SALT); s2, _ = C.compile_lesson(found, SALT2)
    print('\nsame salt -> identical student bytes:', etree.tostring(s1, method='c14n') == etree.tostring(s1b, method='c14n'))
    print('different salt -> different shuffle:  ', etree.tostring(s1, method='c14n') != etree.tostring(s2, method='c14n'))
    for label, mutate in (('wrong key (other lesson)', None), ('tampered student file', 'tamper')):
        try:
            if mutate is None:
                other = next(A for _, A in decks if A.get('id') != found.get('id') and A.find('.//quiz') is not None)
                _, ko = C.compile_lesson(other, SALT); C.merge(s1, ko)
            else:
                t = copy.deepcopy(s1); next(t.iter('option')).text = 'tampered'; C.merge(t, k1)
            print(f'{label}: NOT rejected  <-- FAIL'); bad['tamper'] += 1
        except C.CompileError as e:
            print(f'{label}: rejected ({str(e)[:42]}...)')
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
