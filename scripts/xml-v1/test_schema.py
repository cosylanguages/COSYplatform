#!/usr/bin/env python3
"""Negative tests: each mutation of a valid lesson MUST be rejected by the XSD or the lint."""
import copy, sys, os
from lxml import etree
sys.path.insert(0, os.path.dirname(__file__))
from lint_lesson import lint
HERE = os.path.dirname(os.path.abspath(__file__))
XSD = etree.XMLSchema(etree.parse(os.path.join(HERE, '..', '..', 'schemas', 'xml', 'cosy-lesson.xsd')))
base = etree.parse(os.path.join(HERE, '..', '..', 'schemas', 'xml', 'examples', 'en-a1-w1-l3-my-family.xml')).getroot()

def run(name, mutate, by):
    r = copy.deepcopy(base); mutate(r)
    ok_xsd = XSD.validate(r)
    tmp = '/tmp/_neg.xml'; etree.ElementTree(r).write(tmp)
    errs, _ = lint(tmp, 'authoring')
    rejected = (not ok_xsd) or bool(errs)
    layer = 'XSD' if not ok_xsd else ('lint' if errs else '-')
    print(f"{'PASS' if rejected and layer == by else 'FAIL'}  {name:46s} rejected by {layer} (expected {by})")
    return rejected and layer == by

def first(r, tag): return next(r.iter(tag))
def t_stage(r): r.find('slide').set('stage', 'Warm-up & Context')
def t_level(r): r.set('level', 'D9')
def t_dupid(r): s = r.findall('slide'); s[1].set('id', s[0].get('id'))
def t_unknown(r): etree.SubElement(r.find('slide'), 'quizz')
def t_noalt(r):
    i = etree.Element('image'); i.set('src', 'x.png'); r.find('slide').insert(0, i)
def t_badbox(r):
    s = first(r, 'sort'); s.findall('item')[0].set('box', 'nope')
def t_pair(r):
    p = first(r, 'pair'); p.set('left', 'a'); p.set('image', 'b.png')
def t_nocorrect(r):
    q = first(r, 'question')
    for o in q.findall('option'): o.attrib.pop('correct', None)
def t_gapout(r):
    g = etree.Element('gap'); g.set('id', 'zz'); g.set('answer', 'x'); first(r, 'instruction').append(g)
def t_format(r): r.set('format', 'cosy-lesson/2')
def t_video(r):
    v = etree.Element('video'); v.set('provider', 'youtube'); r.find('slide').insert(0, v)   # provider without ref
def t_gapfill_noanswer(r):
    g = etree.Element('gap-fill'); g.set('id', 'gf-test'); p = etree.SubElement(g, 'p'); p.text = 'I '
    gap = etree.SubElement(p, 'gap'); gap.set('id', 'gf-test-g1'); r.find('slide').insert(0, g)

tests = [('stage spelled "Warm-up & Context"', t_stage, 'XSD'), ('level "D9"', t_level, 'XSD'),
         ('duplicate slide id', t_dupid, 'XSD'), ('unknown block <quizz>', t_unknown, 'XSD'),
         ('<image> without alt', t_noalt, 'XSD'), ('sort item pointing at missing box', t_badbox, 'XSD'),
         ('pair with both left and image', t_pair, 'lint'), ('question with no correct option', t_nocorrect, 'lint'),
         ('gap inside <instruction>', t_gapout, 'XSD'), ('wrong format version', t_format, 'XSD'),
         ('video with provider but no ref', t_video, 'lint'), ('gap-fill gap without an answer', t_gapfill_noanswer, 'lint')]
results = [run(*t) for t in tests]
print(f"\n{sum(results)}/{len(results)} negative tests behaved as expected"); sys.exit(0 if all(results) else 1)
