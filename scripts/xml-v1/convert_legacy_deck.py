#!/usr/bin/env python3
"""
One-time migration prototype: <cosy-lesson> (legacy) -> <lesson format="cosy-lesson/1">.

  python3 scripts/xml-v1/convert_legacy_deck.py lessons /tmp/cosy-xml-converted

For every deck it: converts, validates against schemas/cosy-lesson.xsd, and checks PARITY
(same text in the same order, same attribute payload) so nothing is silently dropped.
Ids that the legacy format never had are generated positionally. That is acceptable for a one-time
migration only; ids authored from now on must be stable (see LESSON_XML_V1.md, open decision 4).
"""
import re, sys, os, collections
from lxml import etree

HERE = os.path.dirname(os.path.abspath(__file__))
XSD = etree.XMLSchema(etree.parse(os.path.join(HERE, '..', '..', 'schemas', 'xml', 'cosy-lesson.xsd')))

STAGE = {
    'warm-up': 'warm-up', 'input': 'input', 'grammar': 'grammar', 'pronunciation': 'pronunciation',
    'practice': 'controlled-practice', 'freer-practice': 'freer-practice', 'cool-down': 'cool-down',
    'wrap-up': 'cool-down', 'reading': 'reading-listening', 'reading-listening': 'reading-listening',
    'recycling': 'recycling',
}
INLINE = {'strong', 'em', 'small'}
ID_OK = re.compile(r'^[A-Za-z0-9][A-Za-z0-9._-]*$')
SPEAKER = re.compile(r'^([AB])\s?:\s+(.*)$', re.S)


class Ctx:
    def __init__(self):
        self.ids = set()
        self.counter = collections.Counter()

    def mkid(self, preferred, base):
        if preferred and ID_OK.match(preferred) and preferred not in self.ids:
            self.ids.add(preferred); return preferred
        self.counter[base] += 1
        i = f"{base}-{self.counter[base]}"
        while i in self.ids:
            self.counter[base] += 1; i = f"{base}-{self.counter[base]}"
        self.ids.add(i); return i


def E(parent, tag, text=None, **attrs):
    el = etree.SubElement(parent, tag)
    for k, v in attrs.items():
        if v is not None: el.set(k.replace('_', '-'), str(v))
    if text is not None: el.text = text
    return el


def copy_inline(src, dst):
    """Copy mixed content (text, strong/em/small) preserving order."""
    dst.text = src.text
    for ch in src:
        if ch.tag not in INLINE:
            raise ValueError(f'unexpected inline <{ch.tag}> inside <{src.tag}>')
        n = etree.SubElement(dst, ch.tag); copy_inline(ch, n); n.tail = ch.tail


def block(src, slide, slide_id, ctx):
    t = src.tag
    if t == 'cosy-instruction':
        copy_inline(src, E(slide, 'instruction'))
    elif t == 'cosy-blockquote':
        GAP = '\ue000'                                  # placeholder for an inline <cosy-gap/> blank
        raw = src.text or ''
        for ch in src:
            if ch.tag != 'cosy-gap': raise ValueError(f'unexpected <{ch.tag}> inside cosy-blockquote')
            raw += GAP + (ch.tail or '')
        d = E(slide, 'dialogue')
        for line in raw.split('\n'):
            line = line.strip()
            if not line: continue
            m = SPEAKER.match(line)
            turn = E(d, 'turn', speaker=m.group(1)) if m else E(d, 'turn')
            body = m.group(2) if m else line
            pieces = body.split(GAP)
            turn.text = pieces[0]
            for piece in pieces[1:]:
                g = E(turn, 'gap', id=ctx.mkid(None, f'{slide_id}-dg')); g.tail = piece
    elif t == 'p':
        tag = 'credit' if src.get('class') == 'lesson-credit' else 'p'
        copy_inline(src, E(slide, tag))
    elif t == 'ul':
        ul = E(slide, 'ul')
        for li in src: copy_inline(li, E(ul, 'li'))
    elif t == 'cosy-image':
        E(slide, 'image', src=src.get('src'), alt=src.get('alt'), caption=src.get('caption'))
    elif t == 'cosy-link':
        E(slide, 'link', href=src.get('href'), label=src.get('label'))
    elif t == 'cosy-record':
        E(slide, 'record', id=ctx.mkid(None, f'{slide_id}-rec'), time=src.get('time'))
    elif t == 'cosy-input':
        for it in src:                         # 1 legacy case: <cosy-input-item>
            E(slide, 'instruction', (it.text or '').strip())
        E(slide, 'input', id=ctx.mkid(None, f'{slide_id}-in'), placeholder=src.get('placeholder'))
    elif t == 'cosy-essay':
        topic = src.find('cosy-essay-topic')
        e = E(slide, 'essay', id=ctx.mkid(None, f'{slide_id}-essay'))
        E(e, 'topic', (topic.text or '').strip())
    elif t == 'cosy-match':
        m = E(slide, 'matching', id=ctx.mkid(src.get('id'), f'{slide_id}-match'))
        for it in src: E(m, 'pair', image=it.get('src'), alt=it.get('alt'), right=it.get('answer'))
    elif t == 'cosy-pairs':
        m = E(slide, 'matching', id=ctx.mkid(src.get('id'), f'{slide_id}-pairs'))
        for it in src: E(m, 'pair', left=it.get('left'), right=it.get('right'))
    elif t == 'cosy-vocabulary':
        v = E(slide, 'vocab-list', id=ctx.mkid(None, f'{slide_id}-vocab'), title=src.get('title'), lang=src.get('language'))
        for it in src:
            E(v, 'item', word=it.get('word'), pos=it.get('pos'), definition=it.get('definition'),
              example=it.get('example'), synonyms=it.get('synonyms'), icon=it.get('icon'), ref=it.get('cosydata'))
    elif t == 'cosy-test':
        q = E(slide, 'quiz', id=ctx.mkid(None, f'{slide_id}-quiz'))
        for n, qq in enumerate(src, 1):
            qe = E(q, 'question', id=ctx.mkid(None, f'{q.get("id")}-q'))
            E(qe, 'prompt', (qq.find('cosy-test-question-text').text or '').strip())
            for it in qq.findall('cosy-test-item'):
                E(qe, 'option', (it.text or '').strip(), correct='true' if it.get('correct') == 'true' else None)
    elif t == 'cosy-order':
        w = E(slide, 'word-order', id=ctx.mkid(src.get('id'), f'{slide_id}-order'))
        for it in src:
            ans, words = it.get('answer'), it.get('words', '')
            if ' '.join(x.strip() for x in words.split('|')) != ans:
                raise ValueError('cosy-order-item @words is not redundant with @answer')
            E(w, 'sentence', ans)
    elif t == 'cosy-select':
        items = src.findall('cosy-select-item-title')
        q = E(slide, 'quiz', id=ctx.mkid(None, f'{slide_id}-select'))
        n_ok = sum(1 for i in items if i.get('correct') == 'true')
        qe = E(q, 'question', id=ctx.mkid(None, f'{q.get("id")}-q'), kind='multiple' if n_ok > 1 else 'single')
        for it in items:
            E(qe, 'option', (it.text or '').strip(), correct='true' if it.get('correct') == 'true' else None)
    elif t == 'cosy-sort':
        sid = ctx.mkid(src.get('id'), f'{slide_id}-sort')
        s = E(slide, 'sort', id=sid)
        boxes = []
        for i, b in enumerate(src.findall('cosy-sort-box')):
            bid = ctx.mkid(None, f'{sid}-box'); boxes.append(bid)
            E(s, 'box', id=bid, label=b.get('label'), emoji=b.get('emoji'))
        for it in src.findall('cosy-sort-item'):
            E(s, 'item', (it.text or '').strip(), box=boxes[int(it.get('box'))])
    elif t == 'cosy-table':
        tb = E(slide, 'table', id=ctx.mkid(src.get('id'), f'{slide_id}-table'), caption=src.get('caption'), hint=src.get('hint'))
        for part in src:
            if part.tag == 'cosy-table-head':
                h = E(tb, 'head')
                for c in part: E(h, 'cell', (c.text or ''))
            else:
                r = E(tb, 'row')
                for c in part:
                    cell = E(r, 'cell', c.text)
                    if c.get('gap') is not None:
                        E(cell, 'gap', id=ctx.mkid(None, f'{tb.get("id")}-g'), answer=c.get('gap'))
    elif t == 'cosy-reading':
        r = E(slide, 'reading', id=ctx.mkid(src.get('id'), f'{slide_id}-read'), title=src.get('title'), words=src.get('words'))
        for ln in src: E(r, 'line', (ln.text or '').strip())
    else:
        raise ValueError(f'unmapped legacy tag <{t}>')


def convert(path, track):
    root = etree.parse(path).getroot()
    ctx = Ctx()
    L = etree.Element('lesson')
    hw = root.get('homework-order')
    L.set('format', 'cosy-lesson/1'); L.set('id', root.get('id')); L.set('lang', root.get('language'))
    L.set('level', root.get('level')); L.set('track', track); L.set('title', root.get('title'))
    if hw: L.set('kind', 'homework'); L.set('order', hw)
    ctx.ids.add(L.get('id'))
    if root.get('unit'): E(L, 'meta', unit=root.get('unit'))
    for s in root.findall('cosy-slide'):
        sid = ctx.mkid(s.get('id'), 'slide')
        S = E(L, 'slide', id=sid, title=s.get('title'), stage=STAGE[s.get('stage')])
        if s.get('homework'): S.set('homework', s.get('homework'))
        if s.get('banner'): S.set('banner', s.get('banner'))
        for ch in s: block(ch, S, sid, ctx)
    return L


# ---------------------------------------------------------------- parity
STRUCT = {'id', 'stage', 'homework', 'level', 'banner', 'box', 'correct', 'kind', 'order', 'homework-order',
          'format', 'track', 'unit', 'language', 'lang', 'class', 'speaker'}

def norm(s): return re.sub(r'\s+', ' ', s or '').strip()

def payload(root, new):
    texts, attrs = [], collections.Counter()
    for el in root.iter():
        if not isinstance(el.tag, str): continue
        if new and el.tag == 'turn' and el.get('speaker'):
            texts.append(el.get('speaker') + ':')
        if el.text and norm(el.text): texts.append(norm(el.text))
        for k, v in el.attrib.items():
            if k in STRUCT: continue
            if v: attrs[norm(v)] += 1
        if el is not root and el.tail and norm(el.tail): texts.append(norm(el.tail))
    return ' '.join(texts), attrs

def payload_legacy(root):
    # same split rule as the converter so labels line up: "A: text" -> "A:" "text"
    texts, attrs = [], collections.Counter()
    for el in root.iter():
        if not isinstance(el.tag, str): continue
        if el.tag == 'cosy-blockquote':
            for line in (el.text or '').split('\n'):
                line = line.strip()
                if not line: continue
                m = SPEAKER.match(line)
                if m: texts += [m.group(1) + ':', norm(m.group(2))]
                else: texts.append(norm(line))
        elif el.text and norm(el.text): texts.append(norm(el.text))
        if el.tag == 'cosy-order-item': texts.append(norm(el.get('answer')))   # attr -> <sentence> text; @words is redundant
        for k, v in el.attrib.items():
            if k in STRUCT: continue
            if el.tag == 'cosy-order-item': continue
            if v: attrs[norm(v)] += 1
        if el.tail and norm(el.tail) and el is not root: texts.append(norm(el.tail))
    return ' '.join(texts), attrs


def main(src_root, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    ok = bad = 0; problems = []; blocks = collections.Counter()
    for dp, _, fs in os.walk(src_root):
        for f in sorted(fs):
            if not f.endswith('.xml'): continue
            p = os.path.join(dp, f)
            folder = os.path.basename(dp); track = folder.split('-')[0]
            try:
                L = convert(p, track)
                if not XSD.validate(L):
                    raise ValueError('XSD: ' + str(XSD.error_log.last_error))
                lt, la = payload_legacy(etree.parse(p).getroot()); nt, na = payload(L, True)
                if lt != nt:
                    i = next((k for k in range(min(len(lt), len(nt))) if lt[k] != nt[k]), min(len(lt), len(nt)))
                    raise ValueError(f'TEXT PARITY at char {i}: legacy…{lt[max(0,i-30):i+40]!r} new…{nt[max(0,i-30):i+40]!r}')
                if la != na:
                    d = (la - na) + (na - la)
                    raise ValueError(f'ATTR PARITY: {list(d.items())[:3]}')
                for el in L.iter(): blocks[el.tag] += 1
                data = etree.tostring(L, pretty_print=True, xml_declaration=True, encoding='UTF-8')
                with open(os.path.join(out_dir, f), 'wb') as fh: fh.write(data)
                ok += 1
            except Exception as e:
                bad += 1; problems.append((f, str(e)[:300]))
    print(f'converted + XSD-valid + parity-checked: {ok}   failed: {bad}')
    for f, e in problems[:15]: print('  FAIL', f, '->', e)
    print('element census of output:', dict(blocks.most_common(14)))
    return bad

if __name__ == '__main__':
    sys.exit(1 if main(sys.argv[1], sys.argv[2]) else 0)
