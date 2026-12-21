#!/usr/bin/env python3
"""
Prototype: Lesson Studio document (flat JSON `blocks`) -> <lesson format="cosy-lesson/1">.
Each `heading` block starts a new slide. The Studio has no stage concept today; the converter needs one
(default below). That gap is one of the findings: a Studio slide must carry a stage.
Media blocks (image/audio/video/pdf) are skipped: the Studio stores uploads in Supabase storage and the
reference field is not in the code I read, so I did not guess it.
"""
import json, sys, os, re
from lxml import etree
HERE = os.path.dirname(os.path.abspath(__file__))
XSD = etree.XMLSchema(etree.parse(os.path.join(HERE, '..', '..', 'schemas', 'xml', 'cosy-lesson.xsd')))
LANG = {'English': 'en', 'French': 'fr', 'Spanish': 'es', 'German': 'de', 'Italian': 'it'}

def E(p, tag, text=None, **a):
    e = etree.SubElement(p, tag)
    for k, v in a.items():
        if v is not None and v != '': e.set(k.replace('_', '-'), str(v))
    if text is not None: e.text = text
    return e

def convert(doc, default_stage='input'):
    L = etree.Element('lesson', {'format': 'cosy-lesson/1', 'id': re.sub(r'[^A-Za-z0-9._-]', '-', doc['id']),
                                  'lang': LANG.get(doc.get('language'), 'en'), 'level': doc['level'], 'title': doc['title']})
    slide = None; n = 0
    def new_slide(title):
        nonlocal slide, n; n += 1
        slide = E(L, 'slide', id=f's{n}', title=title, stage=default_stage)
    for b in doc['blocks']:
        t, bid = b['type'], re.sub(r'[^A-Za-z0-9._-]', '-', b.get('id', f'b{n}'))
        if t == 'heading': new_slide(b['text']); 
        elif slide is None: new_slide(doc['title'])
        if t == 'heading':
            if b.get('subtitle'): E(slide, 'instruction', b['subtitle'])
        elif t == 'text': E(slide, 'p', b['content'])
        elif t == 'teacher_note': E(slide, 'teacher-note', b['text'])
        elif t == 'fill_blank':
            g = E(slide, 'gap-fill', id=bid); p = E(g, 'p')
            parts = b['prompt'].split('___'); p.text = parts[0]
            for i, rest in enumerate(parts[1:]):
                gp = E(p, 'gap', id=f'{bid}-g{i+1}', answer='|'.join(b['answers'])); gp.tail = rest
        elif t == 'quiz':
            q = E(E(slide, 'quiz', id=bid), 'question', id=f'{bid}-q1'); E(q, 'prompt', b['question'])
            for o in b['options']: E(q, 'option', o, correct='true' if o == b['answer'] else None)
        elif t == 'true_false':
            tf = E(slide, 'true-false', id=bid)
            for i, s in enumerate(b['statements']): E(tf, 'statement', s['text'], id=f'{bid}-s{i+1}', correct='true' if s['answer'] else 'false')
        elif t == 'matching':
            if b.get('instructions'): E(slide, 'instruction', b['instructions'])
            m = E(slide, 'matching', id=bid)
            for p in b['pairs']: E(m, 'pair', left=p['left'], right=p['right'])
        elif t == 'sort_columns':
            if b.get('instructions'): E(slide, 'instruction', b['instructions'])
            s = E(slide, 'sort', id=bid); ids = {}
            for i, c in enumerate(b['columns']): ids[c] = f'{bid}-box{i+1}'; E(s, 'box', id=ids[c], label=c)
            for it in b['items']: E(s, 'item', it['text'], box=ids[it['column']])
        elif t == 'put_in_order':
            if b.get('instructions'): E(slide, 'instruction', b['instructions'])
            o = E(slide, 'order', id=bid)
            for it in b['items']: E(o, 'item', it)
        elif t == 'word_order':
            w = E(slide, 'word-order', id=bid)
            for s in b['sentences']: E(w, 'sentence', s)
        elif t == 'vocab_list':
            v = E(slide, 'vocab-list', id=bid)
            for it in b['items']: E(v, 'item', word=it['word'], definition=it.get('definition'), example=it.get('example'))
        elif t == 'discussion':
            d = E(slide, 'discussion', id=bid)
            for p in b['prompts']: E(d, 'prompt', p)
        elif t == 'essay': E(E(slide, 'essay', id=bid), 'topic', b['prompt'])
        elif t == 'correction':
            c = E(slide, 'correction', id=bid)
            for p in b['pairs']: E(c, 'item', incorrect=p['incorrect'], correct=p['correct'], note=p.get('note'))
        elif t == 'grammar_focus': E(slide, 'grammar', id=bid, ref=b['grammarId'] or 'unset')
        elif t == 'flashcards':
            f = E(slide, 'flashcards', id=bid)
            for c in b['cards']: E(f, 'card', front=c['front'], back=c['back'])
        elif t == 'memory_match':
            m = E(slide, 'memory', id=bid)
            for p in b['pairs']: E(m, 'pair', left=p['a'], right=p['b'])
        elif t in ('hangman', 'anagram'):
            h = E(slide, t, id=bid)
            for w in b['words']: E(h, 'word', w['word'], hint=w.get('hint'))
        elif t == 'word_search':
            h = E(slide, 'word-search', id=bid, directions=b['directions'])
            for w in b['words']: E(h, 'word', w)
        elif t == 'crossword':
            c = E(slide, 'crossword', id=bid)
            for e in b['entries']: E(c, 'entry', word=e['word'], clue=e['clue'])
        elif t in ('image', 'audio', 'video', 'pdf'): pass
        else: raise ValueError('unmapped studio block ' + t)
    return L

if __name__ == '__main__':
    doc = json.load(open(sys.argv[1], encoding='utf-8'))
    L = convert(doc)
    print('XSD valid:', XSD.validate(L), '' if XSD.validate(L) else XSD.error_log.last_error)
    if len(sys.argv) > 2: open(sys.argv[2], 'wb').write(etree.tostring(L, pretty_print=True, xml_declaration=True, encoding='UTF-8'))
