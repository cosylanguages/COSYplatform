#!/usr/bin/env python3
"""
Measurement + migration prototype: JSON lesson (lessons/**/*.json) -> <lesson format="cosy-lesson/1" audience="student">.

  python3 scripts/xml-v1/convert_json_lesson.py lessons                # validate only, print a report
  python3 scripts/xml-v1/convert_json_lesson.py lessons --out /tmp/x   # also write the XML

Design rules
  * Strict: an unknown lesson key, slide key, element type or element field is reported as UNMAPPED and the
    lesson is NOT converted. Nothing is dropped silently.
  * Every output is validated against schemas/xml/cosy-lesson.xsd.
  * Every output is checked for PARITY: the multiset of words in the source JSON equals the multiset of words
    in the XML (markup, list markers and speaker labels excluded). Order of blocks is kept by construction.
  * audience="student": the public JSON carries no answer keys (they live in the git-ignored student-workbooks/
    and in Supabase lesson_protected). The converter therefore emits <option> without @correct.
  * Positional ids (<slide>-b<n>) are generated for blocks. Acceptable for a one-time migration only.
"""
import html, json, os, re, sys, collections
from multiprocessing import Pool
from lxml import etree

HERE = os.path.dirname(os.path.abspath(__file__))
XSD_PATH = os.path.join(HERE, '..', '..', 'schemas', 'xml', 'cosy-lesson.xsd')

TRACKS = {'general', 'spoken', 'exam', 'travelling', 'relocation', 'professional', 'grammar',
          'pronunciation', 'discussion', 'science'}
LANGS = {'en', 'fr', 'ru', 'it', 'el', 'de', 'es', 'pt'}
CANON_STAGES = set('''lead-in warm-up recycling input listening reading-listening ccq-check grammar grammar-practice
pronunciation controlled-practice freer-practice adaptation cool-down intro-greeting intro-icebreaker intro-goals
intro-learning-style intro-diagnostic-speaking intro-course-recommendation intro-summary aloha-intro homework
teacher-guide gabarit-core'''.split())
ID_OK = re.compile(r'^[A-Za-z0-9][A-Za-z0-9._-]*$')

# PROVISIONAL mapping of display-name / non-canonical stages to the canonical taxonomy. These are content judgments:
# each use is traced on the slide as @legacy-stage and counted in the report. 'assessment' is deliberately absent
# (the taxonomy has no equivalent) so lessons using it stay UNMAPPED until you decide.
STAGE_MAP = {
    'Warm-up & Context': 'warm-up', 'Warm-up': 'warm-up',
    'Vocabulary Discovery': 'input', 'Vocabulary Presentation': 'input', 'presentation': 'input',
    'Grammar & Patterns': 'grammar', 'Language Focus': 'grammar',
    'Reading & Discovery': 'reading-listening', 'Reading & Analysis': 'reading-listening',
    'Critical Analysis': 'controlled-practice', 'Controlled Practice': 'controlled-practice', 'practice': 'controlled-practice',
    'Interactive Discussion': 'freer-practice', 'Deep Discussion': 'freer-practice', 'Speaking & Production': 'freer-practice',
    'Fluency Practice': 'freer-practice', 'Role-Play & Debate': 'freer-practice',
    'Wrap-up & Feedback': 'cool-down', 'Wrap-up': 'cool-down', 'Teacher Feedback': 'cool-down',
}
NOTES = collections.Counter()   # per-process, reset for every lesson


class Unmapped(Exception):
    pass


# ------------------------------------------------------------------ helpers
def E(parent, tag, text=None, **attrs):
    el = etree.SubElement(parent, tag)
    for k, v in attrs.items():
        if v is not None and v != '':
            el.set(k.replace('_', '-'), str(v))
    if text is not None:
        el.text = text
    return el


TAG = re.compile(r'<(/?)([A-Za-z][A-Za-z0-9]*)\s*(/?)>')
INLINE = {'strong': 'strong', 'b': 'strong', 'em': 'em', 'i': 'em', 'small': 'small'}


def fill(el, raw):
    """Mixed content from text that may contain <strong>/<em>/<small>/<br> and newlines."""
    n_span = len(re.findall(r'</?span\b[^>]*>', raw))
    if n_span:
        NOTES['span-flattened'] += n_span // 2 or 1
        raw = re.sub(r'</?span\b[^>]*>', '', raw)
    stack = [el]
    last = [None]  # last child appended to the current node

    def add_text(s):
        if not s:
            return
        parts = html.unescape(s).split('\n')
        for i, part in enumerate(parts):
            if i:
                br = etree.SubElement(stack[-1], 'br')
                last[0] = br
            if part:
                if last[0] is None:
                    stack[-1].text = (stack[-1].text or '') + part
                else:
                    last[0].tail = (last[0].tail or '') + part

    pos = 0
    for m in TAG.finditer(raw):
        add_text(raw[pos:m.start()])
        pos = m.end()
        closing, name, selfclose = m.group(1), m.group(2).lower(), m.group(3)
        if name == 'br':
            last[0] = etree.SubElement(stack[-1], 'br')
        elif name in INLINE:
            tag = INLINE[name]
            if closing:
                if len(stack) == 1 or stack[-1].tag != tag:
                    raise Unmapped(f'html:mismatched </{name}>')
                last[0] = stack.pop()
            else:
                n = etree.SubElement(stack[-1], tag)
                stack.append(n)
                last[0] = None
        else:
            raise Unmapped(f'html:<{name}>')
    add_text(raw[pos:])
    if len(stack) != 1:
        raise Unmapped('html:unclosed inline tag')


BULLET = re.compile(r'^\s*[-\u2022*]\s+(.*)$')
NUMBER = re.compile(r'^\s*\d+[.)]\s+(.*)$')
SPEAKER = re.compile(r'^\s*([A-Z][A-Za-z]{0,10}):\s+(.*)$')


def classify(content):
    """Split a JSON 'blockquote' into [('p',[text]) | ('ul',[..]) | ('ol',[..]) | ('dialogue',[(spk,text)..])]."""
    lines = [l for l in content.split('\n') if l.strip()]
    if not lines:
        return []
    sp = [SPEAKER.match(l) for l in lines]
    if all(sp) and len({m.group(1) for m in sp}) >= 2:
        return [('dialogue', [(m.group(1), m.group(2)) for m in sp])]
    out = []
    for l in lines:
        b, n = BULLET.match(l), NUMBER.match(l)
        kind, text = ('ul', b.group(1)) if b else (('ol', n.group(1)) if n else ('p', l.strip()))
        if out and out[-1][0] == kind and kind != 'p':
            out[-1][1].append(text)
        else:
            out.append((kind, [text]))
    return out


def track_of(folder):
    t = folder.split('-')
    if t[0] in TRACKS:
        return t[0]
    for k in ('pronunciation', 'discussion', 'science'):
        if k in t:
            return k
    return 'general'


def lang_of(d, folder):
    if d.get('language') in LANGS:
        return d['language'], False
    for tok in reversed(folder.split('-')):
        if tok in LANGS:
            return tok, True
    m = re.match(r'([a-z]{2})-', d.get('id', ''))
    if m and m.group(1) in LANGS:
        return m.group(1), True
    raise Unmapped('lang:cannot derive from ' + folder)


# ------------------------------------------------------------------ conversion
ALLOWED_TOP = {'id', 'title', 'level', 'language', 'unit', 'canDo', 'defaultDuration', 'defaultMode', 'objectives',
               'materials', 'assessment', 'homework', 'recycling', 'differentiation', 'links', 'slides',
               'templateType', 'durationMinutes'}
ALLOWED_SLIDE = {'id', 'title', 'stage', 'duration', 'mode', 'elements', 'teacher_notes'}
ALLOWED_EL = {
    'instruction': {'content'}, 'blockquote': {'content', 'usesChunk'}, 'input': {'placeholder'},
    'test': {'content', 'options'}, 'grammar-focus': {'grammarId', 'content'}, 'essay': {'placeholder'},
    'reading-insight': {'source', 'title', 'text', 'takeaway'}, 'lead-in': {'title', 'context', 'questions'},
    'discussion-prompts': {'prompts'}, 'grammar-spotlight': {'title', 'content'}, 'vocab-cards': {'items'},
    'error-correction': {'pairs'}, 'headline-builder': {'prompt', 'headline'}, 'image': {'resourceId'},
    'record': {'time', 'counts', 'fieldKey'}, 'iframe': {'src'}, 'video-embed': {'provider', 'id', 'caption'},
}


class Ctx:
    def __init__(self):
        self.ids, self.uses = set(), []

    def mk(self, base):
        i, n = base, 1
        while i in self.ids:
            n += 1
            i = f'{base}-{n}'
        self.ids.add(i)
        return i


def element(slide, sid, e, n, ctx):
    t = e.get('type')
    if t not in ALLOWED_EL:
        raise Unmapped(f'element-type:{t}')
    extra = set(e) - ALLOWED_EL[t] - {'type'}
    if extra:
        raise Unmapped(f'element-field:{t}.{sorted(extra)[0]}')
    bid = f'{sid}-b{n}'
    if t == 'instruction':
        fill(E(slide, 'instruction'), e['content'])
    elif t == 'blockquote':
        for ch in e.get('usesChunk') or []:
            ctx.uses.append(ch)
        for kind, items in classify(e['content']):
            if kind == 'p':
                fill(E(slide, 'p'), items[0])
            elif kind in ('ul', 'ol'):
                lst = E(slide, kind)
                for it in items:
                    fill(E(lst, 'li'), it)
            else:
                d = E(slide, 'dialogue')
                for spk, tx in items:
                    fill(E(d, 'turn', speaker=spk), tx)
    elif t == 'input':
        E(slide, 'input', id=ctx.mk(bid), placeholder=e.get('placeholder'))
    elif t == 'test':
        q = E(slide, 'quiz', id=ctx.mk(bid))
        qe = E(q, 'question', id=ctx.mk(bid + '-q'))
        fill(E(qe, 'prompt'), e['content'])
        for o in e['options']:
            fill(E(qe, 'option'), o)
    elif t == 'grammar-focus':
        g = E(slide, 'grammar', id=ctx.mk(bid), ref=e['grammarId'])
        for line in (e.get('content') or '').split('\n'):
            if line.strip():
                fill(E(g, 'example'), line.strip())
    elif t == 'essay':
        E(slide, 'essay', id=ctx.mk(bid), placeholder=e.get('placeholder'))
    elif t == 'reading-insight':
        r = E(slide, 'reading', id=ctx.mk(bid), title=e['title'], source=e['source'])
        for line in e['text'].split('\n'):
            if line.strip():
                fill(E(r, 'line'), line.strip())
        fill(E(r, 'takeaway'), e['takeaway'])
    elif t == 'lead-in':
        fill(E(slide, 'heading'), e['title'])
        fill(E(slide, 'p'), e['context'])
        d = E(slide, 'discussion', id=ctx.mk(bid))
        for q in e['questions']:
            fill(E(d, 'prompt'), q)
    elif t == 'discussion-prompts':
        d = E(slide, 'discussion', id=ctx.mk(bid))
        for q in e['prompts']:
            fill(E(d, 'prompt'), q)
    elif t == 'grammar-spotlight':
        g = E(slide, 'grammar', id=ctx.mk(bid), title=e['title'])
        for line in e['content'].split('\n'):
            if line.strip():
                fill(E(g, 'explanation'), line.strip())
    elif t == 'vocab-cards':
        v = E(slide, 'vocab-list', id=ctx.mk(bid))
        for it in e['items']:
            bad = set(it) - {'word', 'definition', 'example'}
            if bad:
                raise Unmapped(f'vocab-item-field:{sorted(bad)[0]}')
            E(v, 'item', word=it['word'], definition=it.get('definition'), example=it.get('example'))
    elif t == 'error-correction':
        c = E(slide, 'correction', id=ctx.mk(bid))
        for p in e['pairs']:
            bad = set(p) - {'incorrect', 'correct', 'note'}
            if bad:
                raise Unmapped(f'correction-field:{sorted(bad)[0]}')
            E(c, 'item', incorrect=p['incorrect'], correct=p.get('correct'), note=p.get('note'))
    elif t == 'headline-builder':
        fill(E(slide, 'instruction'), e['prompt'])
        fill(E(slide, 'p'), e['headline'])
    elif t == 'image':
        im = E(slide, 'image', src='resource:' + str(e['resourceId']))
        im.set('alt', '')   # the JSON carries no alt text; lint warns about it
        NOTES['image-without-alt'] += 1
    elif t == 'record':
        E(slide, 'record', id=ctx.mk(re.sub(r'[^A-Za-z0-9._-]', '-', e['fieldKey'])), time=e['time'], takes=e.get('counts'))
    elif t == 'iframe':
        E(slide, 'embed', src=e['src'])
    elif t == 'video-embed':
        E(slide, 'video', provider=e['provider'], ref=e['id'], title=e.get('caption'))


def convert(d, folder):
    extra = set(d) - ALLOWED_TOP
    if extra:
        raise Unmapped(f'lesson-field:{sorted(extra)[0]}')
    ctx = Ctx()
    lang, derived = lang_of(d, folder)
    L = etree.Element('lesson', {'format': 'cosy-lesson/1', 'audience': 'student', 'id': d['id'], 'lang': lang,
                                 'level': d['level'], 'track': track_of(folder), 'title': d['title']})
    ctx.ids.add(d['id'])
    dur = d.get('defaultDuration') or d.get('durationMinutes')
    if dur:
        L.set('duration', str(dur))
    if d.get('defaultMode'):
        L.set('mode', d['defaultMode'])
    if d.get('templateType'):
        L.set('template', d['templateType'])
    # meta
    meta = E(L, 'meta', unit=d.get('unit'))
    if d.get('canDo'): E(meta, 'can-do', d['canDo'])
    for o in d.get('objectives') or []: E(meta, 'objective', o)
    if d.get('materials'): E(meta, 'materials', d['materials'])
    if d.get('assessment'): E(meta, 'assessment', d['assessment'])
    if d.get('homework'): E(meta, 'homework-brief', d['homework'])
    rec = d.get('recycling')
    if rec is not None:
        r = E(meta, 'recycling')
        if isinstance(rec, str):
            E(r, 'prior', rec)
        else:
            bad = set(rec) - {'prior', 'next', 'priorBlocks'}
            if bad: raise Unmapped(f'recycling-field:{sorted(bad)[0]}')
            if rec.get('prior'): E(r, 'prior', rec['prior'])
            if rec.get('next'): E(r, 'next', rec['next'])
            for b in rec.get('priorBlocks') or []: E(r, 'prior-block', ref=b)
    df = d.get('differentiation')
    if df:
        bad = set(df) - {'individual', 'group', 'adults'}
        if bad: raise Unmapped(f'differentiation-field:{sorted(bad)[0]}')
        x = E(meta, 'differentiation')
        for k in ('individual', 'group', 'adults'):
            if df.get(k): E(x, k, df[k])
    lk = d.get('links')
    links = None
    if lk:
        bad = set(lk) - {'vocabulary', 'grammar', 'communication', 'phonetics'}
        if bad: raise Unmapped(f'links-field:{sorted(bad)[0]}')
        links = E(meta, 'links')
        for w in lk.get('vocabulary') or []: E(links, 'vocab-ref', word=w)
        for g in lk.get('grammar') or []: E(links, 'grammar-ref', id=g['topic_id'], manual_url=g.get('manual_url'))
        for c in lk.get('communication') or []: E(links, 'communication-ref', id=c['phrase_id'], manual_url=c.get('manual_url'))
    # slides
    uses_holder = []
    for s in d['slides']:
        bad = set(s) - ALLOWED_SLIDE
        if bad: raise Unmapped(f'slide-field:{sorted(bad)[0]}')
        stage, legacy = s['stage'], None
        if stage not in CANON_STAGES:
            if stage not in STAGE_MAP:
                raise Unmapped(f'stage:{stage}')
            legacy, stage = stage, STAGE_MAP[stage]
            NOTES['stage-mapped'] += 1
        sid = s['id'] if ID_OK.match(s['id'] or '') and s['id'] not in ctx.ids else ctx.mk('slide')
        ctx.ids.add(sid)
        S = E(L, 'slide', id=sid, title=s['title'], stage=stage, duration=s.get('duration'), mode=s.get('mode'), legacy_stage=legacy)
        for n, e in enumerate(s['elements'], 1):
            element(S, sid, e, n, ctx)
        for note in s.get('teacher_notes') or []:
            if set(note) != {'type', 'title', 'content'} or note['type'] not in ('instruction', 'speech', 'additional'):
                raise Unmapped('teacher-note-shape:' + str(note.get('type')))
            fill(E(S, 'teacher-note', title=note['title'], kind=note['type']), note['content'])
        if not len(S):
            raise Unmapped('empty-slide')
    if ctx.uses:
        if links is None: links = E(meta, 'links')
        phon = links.find('phonetics')
        for u in ctx.uses:
            node = etree.Element('uses', {'ref': u})
            links.append(node)
    if lk and lk.get('phonetics'):
        E(links, 'phonetics', lk['phonetics'])
    if len(meta) == 0 and not meta.attrib:
        L.remove(meta)
    return L, derived


# ------------------------------------------------------------------ parity
SKIP_KEYS = {'id', 'type', 'stage', 'mode', 'defaultMode', 'language', 'level', 'fieldKey', 'duration', 'defaultDuration',
             'durationMinutes', 'time', 'counts'}
STRUCT_ATTRS = {'id', 'kind', 'stage', 'legacy-stage', 'mode', 'audience', 'format', 'lang', 'level', 'track', 'duration', 'time', 'takes', 'speaker'}
CONTENT_ID_TAGS = {'grammar-ref', 'communication-ref'}


def words(s):
    s = html.unescape(re.sub(r'<[^>]+>', ' ', s))
    return re.findall(r'\S+', s)


def src_tokens(d):
    c = collections.Counter()

    def walk(o, key=None, in_bq=False):
        if isinstance(o, dict):
            if o.get('type') == 'video-embed':       # here 'id' is content (the video reference), not a structural id
                for k in ('provider', 'id', 'caption'): c.update(words(str(o.get(k) or '')))
                return
            if o.get('type') == 'blockquote':
                for kind, items in classify(o['content']):
                    for it in items:
                        for w in words(it[1] if kind == 'dialogue' else it): c[w] += 1
                for k, v in o.items():
                    if k not in ('content', 'type'): walk(v, k)
                return
            for k, v in o.items():
                if k in SKIP_KEYS and not (k == 'id' and False):
                    continue
                if k == 'resourceId':
                    c[str(v)] += 1
                    continue
                walk(v, k)
        elif isinstance(o, list):
            for v in o: walk(v, key)
        elif isinstance(o, str):
            for w in words(o): c[w] += 1
    for k, v in d.items():
        if k in ('slides',) or k in SKIP_KEYS: continue
        walk(v, k)
    for s in d['slides']:
        c.update(words(s['title']))
        for n in s.get('teacher_notes') or []: walk(n)
        for e in s['elements']: walk(e)
    return c


def xml_tokens(L):
    c = collections.Counter()
    for el in L.iter():
        if not isinstance(el.tag, str): continue
        if el.text and el.text.strip(): c.update(words(el.text))
        if el is not L and el.tail and el.tail.strip(): c.update(words(el.tail))
        for k, v in el.attrib.items():
            if k == 'id' and el.tag in CONTENT_ID_TAGS: c.update(words(v)); continue
            if k in STRUCT_ATTRS or k == 'template' and False: continue
            c.update(words(v.replace('resource:', '', 1) if k == 'src' else v))
    return c


# ------------------------------------------------------------------ driver
_XSD = None


def work(job):
    global _XSD
    path, out = job
    if _XSD is None:
        _XSD = etree.XMLSchema(etree.parse(XSD_PATH))
    try:
        d = json.load(open(path, encoding='utf-8'))
    except Exception as e:
        return path, 'skip', 'not-json'
    if not isinstance(d, dict) or 'slides' not in d:
        return path, 'skip', 'not-a-lesson'
    folder = path.split(os.sep)[1] if os.sep in path else ''
    NOTES.clear()
    try:
        L, derived = convert(d, folder)
        if not _XSD.validate(L):
            e = _XSD.error_log.last_error
            msg = re.sub(r"'[^']*'", "'…'", e.message)[:110]
            return path, 'xsd', msg
        a, b = src_tokens(d), xml_tokens(L)
        if a != b:
            diff = ((a - b) + (b - a)).most_common(4)
            return path, 'parity', f'{sum(((a - b) + (b - a)).values())} tokens differ, e.g. {diff}'
        if out:
            dest = os.path.join(out, folder)
            os.makedirs(dest, exist_ok=True)
            with open(os.path.join(dest, os.path.basename(path)[:-5] + '.xml'), 'wb') as fh:
                fh.write(etree.tostring(L, pretty_print=True, xml_declaration=True, encoding='UTF-8'))
        return path, 'ok', ';'.join(f'{k}={v}' for k, v in sorted(NOTES.items())) + (';derived-lang' if derived else '')
    except Unmapped as e:
        return path, 'unmapped', str(e)
    except Exception as e:
        return path, 'error', f'{type(e).__name__}: {str(e)[:100]}'


def main(root, out=None):
    files = []
    for dp, _, fs in os.walk(root):
        for f in sorted(fs):
            if f.endswith('.json'):
                files.append(os.path.join(dp, f))
    with Pool(4) as p:
        res = p.map(work, [(f, out) for f in files], chunksize=40)
    cnt = collections.Counter(r[1] for r in res)
    print('files scanned:', len(res), dict(cnt))
    for status in ('unmapped', 'xsd', 'parity', 'error'):
        bucket = collections.Counter(r[2] for r in res if r[1] == status)
        if bucket:
            print(f'\n-- {status} ({sum(bucket.values())}) --')
            for k, v in bucket.most_common(14):
                ex = next(r[0] for r in res if r[1] == status and r[2] == k)
                print(f'  {v:5d}  {k}   e.g. {ex}')
    notes = collections.Counter()
    for r in res:
        if r[1] == 'ok':
            for part in r[2].split(';'):
                if '=' in part:
                    k, v = part.split('='); notes[k] += int(v)
                elif part: notes[part] += 1
    print('\nconversion notes (lossy-but-traced choices):', dict(notes))
    return 0 if cnt['ok'] == cnt['ok'] + cnt['unmapped'] + cnt['xsd'] + cnt['parity'] + cnt['error'] else 1


if __name__ == '__main__':
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
    sys.exit(main(sys.argv[1], out))
