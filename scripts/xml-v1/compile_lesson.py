#!/usr/bin/env python3
"""
Compile an AUTHORING lesson into a STUDENT lesson plus a private KEY file.

  COSY_SHUFFLE_SALT=<secret> python3 scripts/xml-v1/compile_lesson.py lesson.xml --out-dir build/
  python3 scripts/xml-v1/compile_lesson.py lesson.xml --out-dir build/ --random-salt   # not reproducible

Writes   <id>.student.xml   publishable; no answers, no teacher notes, nothing in an order that gives an answer away
         <id>.key.xml       PRIVATE; every answer and teacher note, addressed by stable ids

Why shuffling is part of the job, not an extra:
  In the 118 legacy decks the correct quiz option is FIRST in 95% of questions, and 52 of 112 sort blocks list
  their items grouped by box. Removing the "correct" flags alone therefore leaves the answers readable.

Why the shuffle salt is secret:
  If the permutation were seeded from public ids, anyone could recompute it, undo it, and read the original
  order again. The salt is read from the environment (or generated per build) and is never written to the repo.

Blocks that are client-side games (memory, flashcards, hangman, anagram, word-search, crossword) are left as they
are on purpose: they are practice, not assessed, and a browser game needs its content to play.

merge(student, key) rebuilds the authoring lesson. It exists so the test-suite can prove the split loses nothing.
"""
import copy, hashlib, hmac, os, random, re, sys
from lxml import etree

HERE = os.path.dirname(os.path.abspath(__file__))
SCHEMAS = os.path.join(HERE, '..', '..', 'schemas', 'xml')
LESSON_XSD = etree.XMLSchema(etree.parse(os.path.join(SCHEMAS, 'cosy-lesson.xsd')))
KEY_XSD = etree.XMLSchema(etree.parse(os.path.join(SCHEMAS, 'cosy-key.xsd')))


class CompileError(Exception):
    pass


def digest(root):
    return hashlib.sha256(etree.tostring(root, method='c14n')).hexdigest()


def _strip_ws(root):
    """Remove whitespace-only text/tail from structural (non-text) elements so inserted nodes serialise tidily."""
    structural = {'lesson', 'meta', 'slide', 'quiz', 'question', 'matching', 'memory', 'sort', 'order', 'word-order',
                  'correction', 'vocab-list', 'table', 'head', 'row', 'dialogue', 'ul', 'ol', 'links', 'true-false',
                  'gap-fill', 'reading', 'grammar', 'recycling', 'differentiation', 'discussion', 'speaking',
                  'flashcards', 'hangman', 'anagram', 'word-search', 'crossword', 'lesson-key', 'essay'}
    for el in root.iter():
        if not isinstance(el.tag, str):
            continue
        if el.tag in structural:
            if el.text is not None and not el.text.strip():
                el.text = None
            for ch in el:
                if ch.tail is not None and not ch.tail.strip():
                    ch.tail = None


class Ids:
    def __init__(self, root):
        self.used = {e.get('id') for e in root.iter() if isinstance(e.tag, str) and e.get('id')}

    def new(self, base):
        i, n = base, 1
        while i in self.used:
            n += 1
            i = f'{base}-{n}'
        self.used.add(i)
        return i


def prepare(root):
    """Give every key-bearing child a stable id (idempotent). Used by compile() and by the round-trip test."""
    ids = Ids(root)
    for q in root.iter('question'):
        for i, o in enumerate(q.findall('option'), 1):
            if o.get('id') is None:
                o.set('id', ids.new(f"{q.get('id')}-o{i}"))
    for s in root.iter('sort'):
        for i, it in enumerate(s.findall('item'), 1):
            if it.get('id') is None:
                it.set('id', ids.new(f"{s.get('id')}-i{i}"))
    for o in root.iter('order'):
        for i, it in enumerate(o.findall('item'), 1):
            if it.get('id') is None:
                it.set('id', ids.new(f"{o.get('id')}-i{i}"))
    for w in root.iter('word-order'):
        for i, it in enumerate(w.findall('sentence'), 1):
            if it.get('id') is None:
                it.set('id', ids.new(f"{w.get('id')}-s{i}"))
    for c in root.iter('correction'):
        for i, it in enumerate(c.findall('item'), 1):
            if it.get('id') is None:
                it.set('id', ids.new(f"{c.get('id')}-c{i}"))
    return root


def _opaque_id(salt, lid, ids, parent, kind, idx):
    """An id with no positional information: a keyed hash, so neither the order nor the index can be read off it.
    Positional ids (…-o1, …-i2, l3/r3) would undo the shuffle: authors put the right option first."""
    n = 8
    while True:
        h = hmac.new(salt, f'{lid}|{parent}|{kind}|{idx}'.encode('utf-8'), hashlib.sha256).hexdigest()[:n]
        cand = f'{parent}-{h}'
        if cand not in ids.used:
            ids.used.add(cand)
            return cand
        n += 2


def _rng(salt, lesson_id, block_id):
    seed = hmac.new(salt, f'{lesson_id}|{block_id}'.encode('utf-8'), hashlib.sha256).digest()
    return random.Random(int.from_bytes(seed, 'big'))


def _shuffle(items, rng, avoid_identity=False):
    out = list(items)
    for _ in range(50):
        rng.shuffle(out)
        if not avoid_identity or len(out) < 2 or out != list(items):
            break
    return out


def _copy_content(src, dst):
    dst.text = src.text
    for ch in src:
        dst.append(copy.deepcopy(ch))


def compile_lesson(authoring, salt):
    if authoring.get('audience', 'authoring') != 'authoring':
        raise CompileError('input is not an authoring lesson')
    if not salt:
        raise CompileError('a shuffle salt is required')
    S = prepare(copy.deepcopy(authoring))
    lid = S.get('id')
    K = etree.Element('lesson-key', {'format': 'cosy-key/1', 'lesson': lid, 'student-digest': '0' * 64})
    ids = Ids(S)

    # teacher notes first, so positions refer to the authoring child indexes
    for container, target in [(S, lid)] + [(s, s.get('id')) for s in S.findall('slide')]:
        for pos, ch in list(enumerate(container)):
            if ch.tag == 'teacher-note':
                n = etree.SubElement(K, 'teacher-note', {'for': target, 'position': str(pos)})
                for a in ('title', 'kind'):
                    if ch.get(a):
                        n.set(a, ch.get(a))
                _copy_content(ch, n)
        for ch in [c for c in container if c.tag == 'teacher-note']:
            container.remove(ch)

    for quiz in S.iter('quiz'):
        for q in quiz.findall('question'):
            opts = q.findall('option')
            for i, o in enumerate(opts, 1):
                o.set('id', _opaque_id(salt, lid, ids, q.get('id'), 'o', i))
            ok = [o.get('id') for o in opts if o.get('correct') == 'true']
            if not ok:
                raise CompileError(f"question {q.get('id')} has no correct option")
            k = etree.SubElement(K, 'quiz-key', {'for': q.get('id')})
            for r in ok:
                etree.SubElement(k, 'correct', {'ref': r})
            for o in opts:
                o.attrib.pop('correct', None)
                q.remove(o)
            for o in _shuffle(opts, _rng(salt, lid, q.get('id'))):
                q.append(o)
        quiz.set('compiled', 'true')

    for st in S.iter('statement'):
        if st.get('correct') is None:
            raise CompileError(f"statement {st.get('id')} has no answer")
        etree.SubElement(K, 'truth-key', {'for': st.get('id'), 'value': st.get('correct')})
        del st.attrib['correct']

    for g in S.iter('gap'):
        if g.get('answer') is not None:
            etree.SubElement(K, 'gap-key', {'for': g.get('id'), 'answer': g.get('answer')})
            del g.attrib['answer']

    for m in S.iter('matching'):
        pairs = m.findall('pair')
        if not pairs:
            continue
        mid = m.get('id')
        prompts, choices = [], []
        for i, p in enumerate(pairs, 1):
            pid, cid = _opaque_id(salt, lid, ids, mid, 'l', i), _opaque_id(salt, lid, ids, mid, 'r', i)
            pe = etree.Element('prompt', {'id': pid})
            for a in ('left', 'image', 'alt'):
                if p.get(a) is not None:
                    pe.set(a, p.get(a))
            prompts.append(pe)
            choices.append((cid, p.get('right'), pid))
        k = etree.SubElement(K, 'match-key', {'for': mid})
        for cid, _, pid in choices:
            etree.SubElement(k, 'pair', {'prompt': pid, 'choice': cid})
        for p in pairs:
            m.remove(p)
        for pe in prompts:
            m.append(pe)
        for cid, right, _ in _shuffle(choices, _rng(salt, lid, mid)):
            etree.SubElement(m, 'choice', {'id': cid, 'right': right})
        m.set('compiled', 'true')

    for s in S.iter('sort'):
        items = s.findall('item')
        for i, it in enumerate(items, 1):
            it.set('id', _opaque_id(salt, lid, ids, s.get('id'), 'i', i))
        k = etree.SubElement(K, 'sort-key', {'for': s.get('id')})
        for it in items:
            if it.get('box') is None:
                raise CompileError(f"sort item {it.get('id')} has no box")
            etree.SubElement(k, 'place', {'item': it.get('id'), 'box': it.get('box')})
            del it.attrib['box']
            s.remove(it)
        for it in _shuffle(items, _rng(salt, lid, s.get('id'))):
            s.append(it)
        s.set('compiled', 'true')

    for o in S.iter('order'):
        items = o.findall('item')
        for i, it in enumerate(items, 1):
            it.set('id', _opaque_id(salt, lid, ids, o.get('id'), 'i', i))
        k = etree.SubElement(K, 'order-key', {'for': o.get('id')})
        for it in items:
            etree.SubElement(k, 'item', {'ref': it.get('id')})
            o.remove(it)
        for it in _shuffle(items, _rng(salt, lid, o.get('id')), avoid_identity=True):
            o.append(it)
        o.set('compiled', 'true')

    for w in S.iter('word-order'):
        for sent in w.findall('sentence'):
            answer = sent.text or ''
            etree.SubElement(K, 'sentence-key', {'for': sent.get('id'), 'answer': answer})
            tokens = answer.split()
            distinct = len(set(tokens)) > 1
            sent.text = ' | '.join(_shuffle(tokens, _rng(salt, lid, sent.get('id')), avoid_identity=distinct))
        w.set('compiled', 'true')

    for c in S.iter('correction'):
        for it in c.findall('item'):
            if it.get('correct') is not None:
                etree.SubElement(K, 'correction-key', {'for': it.get('id'), 'answer': it.get('correct')})
                del it.attrib['correct']

    S.set('audience', 'student')
    _strip_ws(S)
    K.set('student-digest', digest(S))
    for name, schema, tree in (('student', LESSON_XSD, S), ('key', KEY_XSD, K)):
        if not schema.validate(tree):
            raise CompileError(f'{name} file is not schema-valid: {schema.error_log.last_error}')
    return S, K


def merge(student, key):
    """Rebuild the authoring lesson from a student file and its key. Raises if the key does not belong to it."""
    if key.get('student-digest') != digest(student):
        raise CompileError('key does not belong to this student file (digest mismatch)')
    A = copy.deepcopy(student)
    A.set('audience', 'authoring')
    byid = {e.get('id'): e for e in A.iter() if isinstance(e.tag, str) and e.get('id')}
    for k in key:
        t = k.tag
        tgt = byid.get(k.get('for'))
        if t == 'quiz-key':
            right = {c.get('ref') for c in k.findall('correct')}
            for o in tgt.findall('option'):
                if o.get('id') in right:
                    o.set('correct', 'true')
        elif t == 'truth-key':
            tgt.set('correct', k.get('value'))
        elif t == 'gap-key':
            tgt.set('answer', k.get('answer'))
        elif t == 'match-key':
            prompts = {p.get('id'): p for p in tgt.findall('prompt')}
            choices = {c.get('id'): c for c in tgt.findall('choice')}
            order = [p.get('id') for p in tgt.findall('prompt')]
            link = {p.get('prompt'): p.get('choice') for p in k.findall('pair')}
            for ch in list(tgt):
                tgt.remove(ch)
            for pid in order:
                pe = prompts[pid]
                pair = etree.SubElement(tgt, 'pair')
                for a in ('left', 'image', 'alt'):
                    if pe.get(a) is not None:
                        pair.set(a, pe.get(a))
                pair.set('right', choices[link[pid]].get('right'))
        elif t == 'sort-key':
            box = {p.get('item'): p.get('box') for p in k.findall('place')}
            for it in tgt.findall('item'):
                it.set('box', box[it.get('id')])
        elif t == 'order-key':
            items = {i.get('id'): i for i in tgt.findall('item')}
            for i in items.values():
                tgt.remove(i)
            for r in k.findall('item'):
                tgt.append(items[r.get('ref')])
        elif t == 'sentence-key':
            tgt.text = k.get('answer')
        elif t == 'correction-key':
            tgt.set('correct', k.get('answer'))
    for e in A.iter():
        if isinstance(e.tag, str):
            e.attrib.pop('compiled', None)
    notes = [n for n in key if n.tag == 'teacher-note']
    for n in sorted(notes, key=lambda x: (x.get('for'), int(x.get('position')))):
        parent = A if n.get('for') == A.get('id') else byid[n.get('for')]
        note = etree.Element('teacher-note')
        for a in ('title', 'kind'):
            if n.get(a):
                note.set(a, n.get(a))
        _copy_content(n, note)
        parent.insert(min(int(n.get('position')), len(parent)), note)
    return A


def canonical(root):
    """Canonical form for comparing an authoring lesson with merge(compile(it)): option / sort-item sets are order-free, and
    the opaque ids the compiler put on them are ignored."""
    r = copy.deepcopy(root)
    r.set('audience', 'authoring')
    for e in r.iter():
        if isinstance(e.tag, str):
            e.attrib.pop('compiled', None)
    # ids on options / sort items / order items are opaque after compile(), so compare without them
    for el in list(r.iter('option')) + [i for t in ('sort', 'order') for p in r.iter(t) for i in p.findall('item')]:
        el.attrib.pop('id', None)
    def text_of(x): return ''.join(x.itertext()).strip()
    for q in r.iter('question'):
        kids = q.findall('option')
        for c in kids: q.remove(c)
        for c in sorted(kids, key=lambda x: (text_of(x), x.get('correct') or '')): q.append(c)
    for srt in r.iter('sort'):
        kids = srt.findall('item')
        for c in kids: srt.remove(c)
        for c in sorted(kids, key=lambda x: (x.get('box') or '', text_of(x))): srt.append(c)
    for el in r.iter():
        if isinstance(el.tag, str):
            if el.text is not None and not el.text.strip():
                el.text = None
            if el.tail is not None and not el.tail.strip():
                el.tail = None
    return etree.tostring(r, method='c14n')


def main(argv):
    if not argv or argv[0].startswith('-'):
        print(__doc__)
        return 2
    path = argv[0]
    out = argv[argv.index('--out-dir') + 1] if '--out-dir' in argv else '.'
    if '--random-salt' in argv:
        salt = os.urandom(32)
        print('note: random salt, this build cannot be reproduced', file=sys.stderr)
    else:
        env = os.environ.get('COSY_SHUFFLE_SALT')
        if not env:
            print('error: set COSY_SHUFFLE_SALT (keep it private) or pass --random-salt', file=sys.stderr)
            return 2
        salt = env.encode('utf-8')
    root = etree.parse(path).getroot()
    S, K = compile_lesson(root, salt)
    os.makedirs(out, exist_ok=True)
    for suffix, tree in (('student', S), ('key', K)):
        with open(os.path.join(out, f"{S.get('id')}.{suffix}.xml"), 'wb') as fh:
            fh.write(etree.tostring(tree, pretty_print=True, xml_declaration=True, encoding='UTF-8'))
    print(f"wrote {S.get('id')}.student.xml (publish) and {S.get('id')}.key.xml (PRIVATE)")
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
