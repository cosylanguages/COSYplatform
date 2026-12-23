#!/usr/bin/env python3
"""
Rules XSD 1.0 cannot express, plus the student-safe profile.

  python3 scripts/xml-v1/lint_lesson.py auto      <file.xml>...   # profile taken from <lesson audience=...> (default authoring)
  python3 scripts/xml-v1/lint_lesson.py authoring <file.xml>...   # semantic checks on an authoring file
  python3 scripts/xml-v1/lint_lesson.py student   <file.xml>...   # additionally: NO answers, NO notes, NO structural keys

Exit code 1 on any error. Warnings never fail.
"""
import sys
from lxml import etree

# Attributes / nodes that carry an answer. A student file may contain none of them.
KEY_ATTRS = [('gap', 'answer'), ('option', 'correct'), ('statement', 'correct'),
             ('correction', None), ('item', 'box')]
# Assessed blocks whose STRUCTURE (or option order) is the answer: a student file needs the compiled, shuffled form.
STRUCTURAL_KEYS = {'quiz': 'option order (the correct option is first in 95% of legacy questions)',
                   'matching': 'pair adjacency', 'order': 'document order',
                   'sort': 'item order / item@box', 'word-order': 'sentence text'}
# Client-side practice games: not assessed, and the browser needs their content to play. Exempt on purpose.
GAMES = {'memory', 'flashcards', 'hangman', 'anagram', 'word-search', 'crossword'}

def lint(path, profile):
    errs, warns = [], []
    root = etree.parse(path).getroot()
    if root.tag != 'lesson': return [f'root is <{root.tag}>, expected <lesson>'], []
    if profile == 'auto': profile = root.get('audience', 'authoring')
    def at(el): return f'line {el.sourceline} <{el.tag}>'

    for im in root.iter('image'):
        if not (im.get('alt') or '').strip(): warns.append(f'{at(im)} has empty alt text (accessibility)')
    for q in root.iter('question'):
        opts = q.findall('option')
        n = sum(1 for o in opts if o.get('correct') == 'true')
        if profile == 'authoring':
            if n == 0: errs.append(f'{at(q)} has no correct option')
            if n > 1 and q.get('kind') != 'multiple': errs.append(f'{at(q)} has {n} correct options but kind is not "multiple"')
    for g in root.iter('gap'):
        anc = [a.tag for a in g.iterancestors()]
        in_task = 'gap-fill' in anc or 'table' in anc
        if profile == 'authoring' and not (g.get('answer') or '').strip():
            (errs if in_task else warns).append(f'{at(g)} has no answer' + ('' if in_task else ' (dialogue blank: not recorded in the source)'))
        elif g.get('answer') and any(not a.strip() for a in g.get('answer').split('|')):
            errs.append(f'{at(g)} answer has an empty alternative')
        if not in_task and 'dialogue' not in anc: errs.append(f'{at(g)} gap outside gap-fill/table/dialogue')
    for v in root.iter('video'):
        if not (v.get('src') or (v.get('provider') and v.get('ref'))): errs.append(f'{at(v)} needs src or provider+ref')
    for p in root.iter('pair'):
        has_l, has_i = p.get('left') is not None, p.get('image') is not None
        if has_l == has_i: errs.append(f'{at(p)} needs exactly one of left | image')
        if has_i and p.get('alt') is None: errs.append(f'{at(p)} picture pair needs alt')
    for m in list(root.iter('matching')) + list(root.iter('memory')):
        pairs, prompts, choices = m.findall('pair'), m.findall('prompt'), m.findall('choice')
        if pairs:
            rights = [p.get('right') for p in pairs]
            if len(rights) != len(set(rights)): errs.append(f'{at(m)} duplicate right values make the task ambiguous')
            if len(rights) < 2: errs.append(f'{at(m)} needs at least 2 pairs')
        else:
            if len(prompts) != len(choices): errs.append(f'{at(m)} has {len(prompts)} prompts but {len(choices)} choices')
            if len(prompts) < 2: errs.append(f'{at(m)} needs at least 2 prompts')
            rights = [c.get('right') for c in choices]
            if len(rights) != len(set(rights)): errs.append(f'{at(m)} duplicate choices make the task ambiguous')
    for s in root.iter('slide'):
        if s.get('stage') == 'homework' and s.get('homework') == 'false': warns.append(f'{at(s)} stage=homework but homework=false')
    g = root.find('.//grammar')
    for g in root.iter('grammar'):
        if g.get('ref') is None and g.find('explanation') is None: errs.append(f'{at(g)} needs ref or explanation')

    if profile == 'student':
        for tag, attr in KEY_ATTRS:
            for el in root.iter(tag):
                if attr and el.get(attr) is not None: errs.append(f'{at(el)} carries key @{attr}')
        for el in root.iter('correction'):
            if any(i.get('correct') is not None for i in el.findall('item')): errs.append(f'{at(el)} carries corrected sentences')
        for el in root.iter('teacher-note'): errs.append(f'{at(el)} teacher note in student file')
        for tag, why in STRUCTURAL_KEYS.items():
            for el in root.iter(tag):
                if el.get('compiled') != 'true':
                    errs.append(f'{at(el)} structure leaks the answer ({why}); needs the compiled student form')
        for el in root.iter('matching'):
            if el.findall('pair'): errs.append(f'{at(el)} still contains <pair>: the pairing is the answer')
        for el in root.iter('sort'):
            if any(i.get('box') is not None for i in el.findall('item')): errs.append(f'{at(el)} items still carry @box')
    return errs, warns

if __name__ == '__main__':
    prof, files = sys.argv[1], sys.argv[2:]
    bad = 0
    for f in files:
        e, w = lint(f, prof)
        for x in w: print(f'WARN  {f}: {x}')
        for x in e: print(f'ERROR {f}: {x}')
        bad += bool(e)
    print(f'{len(files)} files, {bad} with errors'); sys.exit(1 if bad else 0)
