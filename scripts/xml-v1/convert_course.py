#!/usr/bin/env python3
"""
roadmaps/*.json + curriculums/**/*.json + public/data/course-manifest.json
        ->  course.xml (one per course)  +  product.xml (one per language)

  python3 scripts/xml-v1/convert_course.py <repo-root>                 # convert, validate, round-trip, report
  python3 scripts/xml-v1/convert_course.py <repo-root> --out /tmp/mat  # also write materials/<lang>/... files

A course = the PLAN (curriculum: units, and what each lesson should teach) + the SEQUENCE (roadmap: the ordered lesson
files). They agree by position in every comparable course but share no key, so the converter makes the link explicit
(slot/@plan). Link rules, first match wins:
  1. explicit  roadmap item has curriculumUnit + curriculumLesson (98 items)
  2. positional  equal counts and >= 90% of titles similar (>= 0.6)
  3. title     exact normalised title, each plan lesson used once
  4. none
The roadmap title is stored only when it differs from the linked plan title (the de-duplication).

Verification is a ROUND TRIP, not a heuristic: course_to_source() rebuilds the roadmap and curriculum JSON from the XML and
the result must equal the originals exactly (after the documented normalisations below). Plus: the XML is schema-valid,
every slot's lesson file exists, and the id inside that file equals the slot's lesson id.

Documented normalisations (the only differences tolerated):
  - roadmap slot key 'duration' is renamed 'duration_minutes' (both meant minutes)
  - empty values ('' [] {} null) are not carried
  - course track/level casing: track lowercase, level uppercase (manifest/curriculum used a mix)
"""
import collections, difflib, glob, json, os, re, sys
from lxml import etree

HERE = os.path.dirname(os.path.abspath(__file__))
SCHEMAS = os.path.join(HERE, '..', '..', 'schemas', 'xml')
LANGS = {'en', 'fr', 'ru', 'el', 'it', 'de', 'es', 'pt', 'br', 'ba', 'tt', 'ka', 'hy'}
LEVEL = re.compile(r'^[abc][12]$')
# Roadmap names that carry no language code / level. Explicit on purpose: a new odd name should fail loudly, not guess.
IDENTITY_OVERRIDES = {'introductory-english': ('en', 'introductory', None, '')}


class Unmapped(Exception):
    pass


def E(parent, tag, text=None, **attrs):
    el = etree.SubElement(parent, tag)
    for k, v in attrs.items():
        if v is None or v == '':
            continue
        if isinstance(v, bool):
            v = 'true' if v else 'false'
        el.set(k.replace('_', '-'), str(v))
    if text is not None:
        el.text = str(text)
    return el


def norm(s):
    return re.sub(r'[^\w]+', ' ', str(s).lower()).strip()


def ident(name):
    t = name.split('-')
    lang = next((x for x in t if x in LANGS), None)
    level = next((x for x in t if LEVEL.match(x)), None)
    variant = '-'.join(x for x in t[1:] if x != lang and x != level)
    return lang, t[0], level, variant


def empty(v):
    return v is None or v == '' or v == [] or v == {}


def clean(o):
    """Drop empty values recursively (documented normalisation)."""
    if isinstance(o, dict):
        return {k: clean(v) for k, v in o.items() if not empty(clean(v))}
    if isinstance(o, list):
        return [clean(v) for v in o]
    return o


# ===================================================================== forward
LIST_TAGS = {'vocabulary': ('vocabulary', 'term'), 'practice_types': ('practice-types', 'type'),
             'grammarIds': ('grammar-ids', 'ref'), 'vocabularyIds': ('vocabulary-ids', 'ref'),
             'themeIds': ('theme-ids', 'ref'), 'recycledIds': ('recycled-ids', 'ref'),
             'objectives': ('objectives', 'objective'), 'discourse': ('discourse', 'item')}
FOCUS = ('speaking', 'listening', 'reading', 'writing', 'task', 'cando', 'hw', 'recycled')
ALLOWED_LESSON = {'lesson', 'title', 'type', 'duration_minutes', 'speaking_percent', 'code', 'slug', 'num', 'grammar',
                  'growingTask', 'exampleTask', 'teacher_notes'} | set(LIST_TAGS) | set(FOCUS)
ALLOWED_UNIT = {'unit', 'title', 'lessons', 'section', 'status', 'source', 'theme', 'secondaryThemes', 'macroFunction',
                'num', 'id', 'label', 'color', 'arc', 'lessons_count', 'vertical'}
ALLOWED_CTOP = {'language', 'course_type', 'level', 'units', 'totalLessons', 'assessments', 'optionalLessons',
                'ageRestriction', 'orientation', 'examFormat', '$schema'}
ALLOWED_RTOP = {'curriculumId', 'title', 'totalLessons', 'supportedDurations', 'sequence', 'teacherLed', 'level', 'levels'}
ALLOWED_SLOT = {'lessonNumber', 'id', 'title', 'module', 'lessonFile', 'section', 'unit', 'isOptional', 'status', 'teacherLed',
                'level', 'duration', 'duration_minutes', 'isMilestone', 'type', 'speaking_percent', 'curriculumUnit',
                'curriculumLesson', 'isExam', 'ageRestriction'}


def put_data(meta, name, value):
    """Curriculum extras with irregular shapes. kind lets the inverse rebuild the exact value."""
    if isinstance(value, bool) or value is None:
        raise Unmapped(f'data:{name}:unsupported')
    if isinstance(value, int):
        E(meta, 'data', name=name, kind='int').text = str(value)
    elif isinstance(value, dict):
        d = E(meta, 'data', name=name, kind='dict')
        for k, v in value.items():
            if isinstance(v, bool):
                E(d, 'entry', key=k, flag=v)
            elif isinstance(v, str):
                E(d, 'entry', v, key=k)
            else:
                raise Unmapped(f'data:{name}.{k}:type')
    elif isinstance(value, list):
        d = E(meta, 'data', name=name, kind='list')
        for item in value:
            if isinstance(item, str):
                E(d, 'entry', item)
            elif isinstance(item, dict):
                e = E(d, 'entry')
                for k, v in item.items():
                    if not isinstance(v, str):
                        raise Unmapped(f'data:{name}[].{k}:type')
                    E(e, 'field', v, key=k)
            else:
                raise Unmapped(f'data:{name}[]:type')
    else:
        raise Unmapped(f'data:{name}:type')


def plan_lesson(parent, l, pid):
    bad = set(l) - ALLOWED_LESSON
    if bad:
        raise Unmapped(f'plan-lesson-field:{sorted(bad)[0]}')
    p = E(parent, 'lesson', id=pid, number=l['lesson'], type=l.get('type'), duration=l.get('duration_minutes'),
          speaking_percent=l.get('speaking_percent'), code=l.get('code'), slug=l.get('slug'), num=l.get('num'))
    E(p, 'title', l['title'])
    g = l.get('grammar')
    if isinstance(g, str):
        if g:
            E(p, 'grammar', g, form='text')
    elif isinstance(g, list):
        for x in g:
            E(p, 'grammar', x)
    elif g is not None:
        raise Unmapped('plan-lesson-field:grammar(type)')
    for key, (box_tag, item_tag) in LIST_TAGS.items():
        vals = l.get(key)
        if vals:
            if any(not isinstance(v, str) for v in vals):
                raise Unmapped(f'plan-lesson-field:{key}(non-string)')
            box = E(p, box_tag)
            for v in vals:
                E(box, item_tag, v)
    for key in FOCUS:
        if l.get(key):
            E(p, 'focus', l[key], skill=key)
    for key in ('growingTask', 'exampleTask'):
        if l.get(key):
            d = E(p, 'data', name=key)
            for k, v in l[key].items():
                if isinstance(v, str):
                    E(d, 'entry', v, key=k)
                elif isinstance(v, list) and v and all(isinstance(x, str) for x in v):
                    e = E(d, 'entry', key=k, kind='list')
                    for x in v:
                        E(e, 'item', x)
                else:
                    raise Unmapped(f'plan-lesson-field:{key}.{k}(type)')
    if l.get('teacher_notes'):
        E(p, 'teacher-note', l['teacher_notes'])
    return p


def build_plan(cur):
    plan = etree.Element('plan')
    flat = []
    for u in cur['units']:
        bad = set(u) - ALLOWED_UNIT
        if bad:
            raise Unmapped(f'plan-unit-field:{sorted(bad)[0]}')
        ue = E(plan, 'unit', number=u['unit'], section=u.get('section'), status=u.get('status'), source=u.get('source'),
               theme=u.get('theme'), vertical=u.get('vertical'), ref=u.get('id'), position=u.get('num'),
               color=u.get('color'), lessons_count=u.get('lessons_count'))
        E(ue, 'title', u['title'])
        if u.get('label'): E(ue, 'label', u['label'])
        if u.get('arc'): E(ue, 'arc', u['arc'])
        if u.get('macroFunction'): E(ue, 'macro-function', u['macroFunction'])
        for t in u.get('secondaryThemes') or []:
            E(ue, 'secondary-theme', ref=t)
        for l in u.get('lessons') or []:
            pid = f'p{len(flat) + 1}'
            plan_lesson(ue, l, pid)
            flat.append((pid, u['unit'], l))
    return plan, flat


def link(rm_seq, flat, unit_titles=None):
    unit_titles = unit_titles or {}
    by_no = {}
    for pid, unit, l in flat:
        by_no.setdefault((unit, l['lesson']), pid)
        by_no.setdefault((norm(unit_titles.get(pid, '')), l['lesson']), pid)
    def key_of(s):
        u = s['curriculumUnit']
        return (u if isinstance(u, int) else norm(u), s.get('curriculumLesson'))
    explicit = {i: by_no[key_of(s)] for i, s in enumerate(rm_seq) if 'curriculumUnit' in s and key_of(s) in by_no}
    if rm_seq and len(explicit) == len(rm_seq):
        return 'explicit', explicit
    if rm_seq and len(rm_seq) == len(flat):
        sims = [difflib.SequenceMatcher(None, norm(a['title']), norm(b[2]['title'])).ratio() for a, b in zip(rm_seq, flat)]
        if sum(1 for x in sims if x >= 0.6) / len(rm_seq) >= 0.9:
            return 'positional', {i: flat[i][0] for i in range(len(rm_seq))}
    titles = collections.defaultdict(list)
    for pid, _, l in flat:
        titles[norm(l['title'])].append(pid)
    used, m = set(explicit.values()), dict(explicit)
    for i, s in enumerate(rm_seq):
        if i in m:
            continue
        for pid in titles.get(norm(s['title']), []):
            if pid not in used:
                m[i] = pid
                used.add(pid)
                break
    return ('title' if m else 'none'), m


def build_sequence(rm, mapping, plan_titles):
    seq = etree.Element('sequence')
    for i, s in enumerate(rm['sequence']):
        bad = set(s) - ALLOWED_SLOT
        if bad:
            raise Unmapped(f'slot-field:{sorted(bad)[0]}')
        pid = mapping.get(i)
        same = pid is not None and norm(plan_titles[pid]) == norm(s['title']) and plan_titles[pid] == s['title']
        E(seq, 'slot', number=s['lessonNumber'], lesson=s['id'], file=s.get('lessonFile'), plan=pid,
          title=None if same else s['title'], status=s.get('status'), optional=s.get('isOptional'),
          teacher_led=s.get('teacherLed'), milestone=s.get('isMilestone'), exam=s.get('isExam'),
          age_restriction=s.get('ageRestriction'), module=s.get('module'), section=s.get('section'),
          unit_label=s.get('unit'), level=s.get('level'), duration=s.get('duration_minutes', s.get('duration')),
          type=s.get('type'), speaking_percent=s.get('speaking_percent'),
          curriculum_unit=s.get('curriculumUnit'), curriculum_lesson=s.get('curriculumLesson'))
    return seq


def build_course(name, rm, cur, explicit_identity=None):
    """rm may be None (plan-only course built from a curriculum alone)."""
    if rm is not None:
        bad = set(rm) - ALLOWED_RTOP
        if bad:
            raise Unmapped(f'roadmap-field:{sorted(bad)[0]}')
    if cur is not None:
        bad = set(cur) - ALLOWED_CTOP
        if bad:
            raise Unmapped(f'curriculum-field:{sorted(bad)[0]}')
    lang, track, level, variant = explicit_identity or IDENTITY_OVERRIDES.get(name) or ident(name)
    if not lang or (not level and name not in IDENTITY_OVERRIDES):
        raise Unmapped('identity:cannot derive lang/level from ' + name)
    title = rm['title'] if rm else f"{track.title()} {lang.upper()} {(level or '').upper()}".strip()
    C = etree.Element('course', {'format': 'cosy-course/1', 'audience': 'authoring', 'id': name, 'lang': lang,
                                 'track': track, 'title': title})
    if level:
        C.set('level', level.upper())
    if variant:
        C.set('variant', variant)
    if rm is None:
        C.set('origin', 'curriculum-only')
    meta = E(C, 'meta')
    if rm is not None:
        E_attrs = dict(legacy_curriculum_id=rm.get('curriculumId'), teacher_led=rm.get('teacherLed'),
                       total_lessons=rm.get('totalLessons'), roadmap_level=rm.get('level'))
        for k, v in E_attrs.items():
            if v is not None and v != '':
                meta.set(k.replace('_', '-'), ('true' if v else 'false') if isinstance(v, bool) else str(v))
        for d in rm.get('supportedDurations') or []:
            E(meta, 'duration', d, int=isinstance(d, int) or None)
        if rm.get('levels'):
            lv = E(meta, 'roadmap-levels')
            for x in rm['levels']:
                E(lv, 'level', x)
    flat, mapping = [], {}
    if cur is not None:
        if cur.get('ageRestriction'):
            meta.set('curriculum-age-restriction', cur['ageRestriction'])
        for k in ('totalLessons', 'assessments', 'optionalLessons', 'orientation', 'examFormat'):
            if not empty(cur.get(k)):
                put_data(meta, 'curriculum.' + k, cur[k])
        plan, flat = build_plan(cur)
        method = 'none'
        if rm is not None:
            method, mapping = link(rm['sequence'], flat, {pid: u['title'] for pid, un, l in flat for u in cur['units'] if u['unit'] == un})
            meta.set('alignment', method)
        C.append(plan)
    if rm is not None:
        titles = {pid: l['title'] for pid, _, l in flat}
        C.append(build_sequence(rm, mapping, titles))
    if not len(meta) and not meta.attrib:
        C.remove(meta)
    return C, {'has_plan': cur is not None, 'has_seq': rm is not None, 'method': method if cur is not None and rm is not None else None,
               'linked': len(mapping), 'slots': len(rm['sequence']) if rm else 0, 'plan_lessons': len(flat)}


# ===================================================================== inverse (the round-trip check)
def b(v):
    return v == 'true'


def course_to_source(C):
    """XML -> (roadmap dict | None, curriculum dict | None) with the same value types as the original JSON."""
    meta = C.find('meta')
    plan = C.find('plan')
    seq = C.find('sequence')
    ptitle = {}
    cur = None
    if plan is not None:
        units = []
        for ue in plan.findall('unit'):
            u = {'unit': int(ue.get('number')), 'title': ue.findtext('title')}
            for xa, ja, cast in (('section', 'section', int), ('status', 'status', str), ('source', 'source', str),
                                 ('theme', 'theme', str), ('vertical', 'vertical', str), ('ref', 'id', str),
                                 ('position', 'num', int), ('color', 'color', str), ('lessons-count', 'lessons_count', int)):
                if ue.get(xa) is not None:
                    u[ja] = cast(ue.get(xa))
            for tag, key in (('label', 'label'), ('arc', 'arc'), ('macro-function', 'macroFunction')):
                if ue.findtext(tag) is not None:
                    u[key] = ue.findtext(tag)
            st = [x.get('ref') for x in ue.findall('secondary-theme')]
            if st:
                u['secondaryThemes'] = st
            u['lessons'] = []
            for pe in ue.findall('lesson'):
                l = {'lesson': int(pe.get('number')), 'title': pe.findtext('title')}
                ptitle[pe.get('id')] = l['title']
                for xa, ja, cast in (('type', 'type', str), ('duration', 'duration_minutes', int),
                                     ('speaking-percent', 'speaking_percent', int), ('code', 'code', str),
                                     ('slug', 'slug', str), ('num', 'num', int)):
                    if pe.get(xa) is not None:
                        l[ja] = cast(pe.get(xa))
                gs = pe.findall('grammar')
                if gs:
                    l['grammar'] = gs[0].text if gs[0].get('form') == 'text' else [g.text for g in gs]
                for key, (box_tag, item_tag) in LIST_TAGS.items():
                    box = pe.find(box_tag)
                    if box is not None:
                        l[key] = [x.text for x in box.findall(item_tag)]
                for f in pe.findall('focus'):
                    l[f.get('skill')] = f.text
                for d in pe.findall('data'):
                    l[d.get('name')] = {e.get('key'): ([i.text for i in e.findall('item')] if e.get('kind') == 'list' else e.text) for e in d.findall('entry')}
                if pe.find('teacher-note') is not None:
                    l['teacher_notes'] = pe.findtext('teacher-note')
                u['lessons'].append(l)
            units.append(u)
        cur = {'language': C.get('lang'), 'course_type': C.get('track'), 'level': C.get('level'), 'units': units}
        if meta is not None:
            if meta.get('curriculum-age-restriction'):
                cur['ageRestriction'] = meta.get('curriculum-age-restriction')
            for d in meta.findall('data'):
                key = d.get('name').split('.', 1)[1]
                kind = d.get('kind')
                if kind == 'int':
                    cur[key] = int(d.text)
                elif kind == 'dict':
                    cur[key] = {e.get('key'): (b(e.get('flag')) if e.get('flag') is not None else e.text) for e in d.findall('entry')}
                else:
                    items = []
                    for e in d.findall('entry'):
                        items.append({f.get('key'): f.text for f in e.findall('field')} if e.find('field') is not None else e.text)
                    cur[key] = items
    rm = None
    if seq is not None:
        rm = {'title': C.get('title'), 'sequence': []}
        if meta is not None:
            if meta.get('legacy-curriculum-id'): rm['curriculumId'] = meta.get('legacy-curriculum-id')
            if meta.get('total-lessons'): rm['totalLessons'] = int(meta.get('total-lessons'))
            if meta.get('teacher-led'): rm['teacherLed'] = b(meta.get('teacher-led'))
            if meta.get('roadmap-level'): rm['level'] = meta.get('roadmap-level')
            ds = [(int(d.text) if d.get('int') == 'true' else d.text) for d in meta.findall('duration')]
            if ds: rm['supportedDurations'] = ds
            rl = meta.find('roadmap-levels')
            if rl is not None: rm['levels'] = [x.text for x in rl.findall('level')]
        for se in seq.findall('slot'):
            s = {'lessonNumber': int(se.get('number')), 'id': se.get('lesson'),
                 'title': se.get('title') if se.get('title') is not None else ptitle[se.get('plan')]}
            for xa, ja, cast in (('file', 'lessonFile', str), ('status', 'status', str), ('module', 'module', str),
                                 ('section', 'section', int), ('unit-label', 'unit', str), ('level', 'level', str),
                                 ('duration', 'duration_minutes', int), ('type', 'type', str),
                                 ('speaking-percent', 'speaking_percent', int), ('age-restriction', 'ageRestriction', str),
                                 ('curriculum-unit', 'curriculumUnit', str), ('curriculum-lesson', 'curriculumLesson', int)):
                if se.get(xa) is not None:
                    s[ja] = cast(se.get(xa))
            for xa, ja in (('optional', 'isOptional'), ('teacher-led', 'teacherLed'), ('milestone', 'isMilestone'), ('exam', 'isExam')):
                if se.get(xa) is not None:
                    s[ja] = b(se.get(xa))
            rm['sequence'].append(s)
    return rm, cur


def norm_rm(rm):
    r = clean(rm)
    for s in r.get('sequence', []):
        if 'duration' in s:
            s['duration_minutes'] = s.pop('duration')
    return r


def norm_cur(c):
    c = clean(c)
    c.pop('$schema', None)
    c['level'] = c['level'].upper()
    return c


# ===================================================================== product (catalogue)
def build_product(lang, entries):
    """entries: list of dicts {id, title, track, level, variant, status, listed, content, levels}"""
    P = etree.Element('product', {'format': 'cosy-product/1', 'lang': lang})
    for e in sorted(entries, key=lambda x: (x['track'], x['level'], x['variant'], x['id'])):
        c = E(P, 'course', id=e['id'], track=e['track'], level=e['level'].upper(), variant=e['variant'] or None,
              title=e['title'], status=e.get('status'), listed=e['listed'], content=e['content'])
        if e.get('levels'):
            lv = E(c, 'levels')
            for x in e['levels']:
                E(lv, 'level', x)
    return P


def product_to_manifest(P):
    out = []
    for c in P.findall('course'):
        if c.get('listed') != 'true':
            continue
        m = {'id': c.get('id'), 'title': c.get('title'), 'track': c.get('track'), 'lang': P.get('lang'), 'level': c.get('level')}
        if c.get('status'): m['status'] = c.get('status')
        lv = c.find('levels')
        if lv is not None: m['levels'] = [x.text for x in lv.findall('level')]
        out.append(m)
    return out


def norm_manifest(m):
    return {'id': m['id'], 'title': m['title'], 'track': m['track'].lower(), 'lang': m['lang'], 'level': m['level'].upper(),
            **({'status': m['status']} if m.get('status') else {}), **({'levels': [x.upper() for x in m['levels']]} if m.get('levels') else {})}


# ===================================================================== driver
def deep_diff(a, b, path=''):
    if type(a) != type(b):
        return f'{path}: type {type(a).__name__} vs {type(b).__name__} ({str(a)[:40]!r} vs {str(b)[:40]!r})'
    if isinstance(a, dict):
        for k in sorted(set(a) | set(b)):
            if k not in a: return f'{path}.{k}: missing in source'
            if k not in b: return f'{path}.{k}: lost'
            d = deep_diff(a[k], b[k], f'{path}.{k}')
            if d: return d
    elif isinstance(a, list):
        if len(a) != len(b): return f'{path}: length {len(a)} vs {len(b)}'
        for i, (x, y) in enumerate(zip(a, b)):
            d = deep_diff(x, y, f'{path}[{i}]')
            if d: return d
    elif a != b:
        return f'{path}: {str(a)[:50]!r} vs {str(b)[:50]!r}'
    return None


def load(repo):
    rm = {os.path.basename(f)[:-5]: json.load(open(f, encoding='utf-8')) for f in sorted(glob.glob(os.path.join(repo, 'roadmaps', '*.json')))}
    cur = {}
    for f in sorted(glob.glob(os.path.join(repo, 'curriculums', '**', '*.json'), recursive=True)):
        if '_archive' in f or '_schema' in f:
            continue
        d = json.load(open(f, encoding='utf-8'))
        if isinstance(d, dict) and 'units' in d:
            cur[(d['language'], d['course_type'], d['level'].lower())] = (os.path.relpath(f, repo), d)
    man = json.load(open(os.path.join(repo, 'public', 'data', 'course-manifest.json'), encoding='utf-8'))
    man = man if isinstance(man, list) else man['courses']
    return rm, cur, man


def convert_all(repo):
    rms, curs, man = load(repo)
    xsd = None
    p = os.path.join(SCHEMAS, 'cosy-course.xsd')
    if os.path.exists(p):
        xsd = etree.XMLSchema(etree.parse(p))
    results, status, detail = collections.OrderedDict(), collections.Counter(), collections.defaultdict(list)
    consumed = set()
    jobs = []
    for name, r in rms.items():
        lang, track, level, variant = ident(name)
        key = (lang, track, level)
        c = None
        if not variant and key in curs:
            c = curs[key][1]; consumed.add(key)
        jobs.append((name, r, c, None))
    for key, (path, c) in curs.items():
        if key not in consumed:
            lang, track, level = key
            jobs.append((f'{track}-{lang}-{level}', None, c, (lang, track, level, '')))
    for name, r, c, eid in jobs:
        try:
            C, info = build_course(name, r, c, eid)
        except Unmapped as e:
            status['unmapped'] += 1; detail[('unmapped', str(e))].append(name); continue
        except Exception as e:
            status['error'] += 1; detail[('error', f'{type(e).__name__}: {str(e)[:80]}')].append(name); continue
        if xsd is not None and not xsd.validate(C):
            status['xsd'] += 1; detail[('xsd', re.sub(r"'[^']*'", "'..'", xsd.error_log.last_error.message)[:100])].append(name); continue
        rm2, cur2 = course_to_source(C)
        d = None
        if r is not None: d = deep_diff(norm_rm(r), norm_rm(rm2), 'roadmap')
        if not d and c is not None: d = deep_diff(norm_cur(c), norm_cur(cur2), 'curriculum')
        if d:
            status['round-trip'] += 1; detail[('round-trip', d[:130])].append(name); continue
        problems = []
        for s in C.iter('slot'):
            f = s.get('file')
            if not f:
                continue
            fp = os.path.join(repo, f)
            if not os.path.exists(fp):
                problems.append(('missing-file', f)); continue
            if f.endswith('.json'):
                try:
                    lid = json.load(open(fp, encoding='utf-8')).get('id')
                    if lid != s.get('lesson'): problems.append(('slot-id != file-id', f'{s.get("lesson")} vs {lid}'))
                except Exception:
                    problems.append(('unreadable', f))
        status['ok'] += 1
        results[name] = (C, info, problems)
    # catalogue
    by_lang = collections.defaultdict(list); seen = set()
    for m in man:
        lang, track, level, variant = ident(m['id'])
        content = 'sequence' if m['id'] in results and results[m['id']][1]['has_seq'] else ('plan' if m['id'] in results else 'none')
        by_lang[m['lang']].append({'id': m['id'], 'title': m['title'], 'track': m['track'].lower(), 'level': m['level'],
                                   'variant': variant, 'status': m.get('status'), 'listed': True, 'content': content,
                                   'levels': m.get('levels')})
        seen.add(m['id'])
    for name, (C, info, _) in results.items():
        if name not in seen:
            by_lang[C.get('lang')].append({'id': name, 'title': C.get('title'), 'track': C.get('track'), 'level': C.get('level'),
                                           'variant': C.get('variant') or '', 'status': None, 'listed': False,
                                           'content': 'sequence' if info['has_seq'] else 'plan', 'levels': None})
    products = {lang: build_product(lang, es) for lang, es in by_lang.items()}
    pxsd = etree.XMLSchema(etree.parse(os.path.join(SCHEMAS, 'cosy-product.xsd')))
    pbad = 0
    for lang, P in products.items():
        if not pxsd.validate(P):
            status['product-xsd'] += 1; detail[('product-xsd', f'{lang}: ' + pxsd.error_log.last_error.message[:90])].append(lang)
    for lang, P in products.items():
        back = {x['id']: x for x in map(norm_manifest, product_to_manifest(P))}
        for m in man:
            if m['lang'] == lang and norm_manifest(m) != back.get(m['id']):
                pbad += 1
    return results, products, man, status, detail, pbad


if __name__ == '__main__':
    repo = sys.argv[1]
    results, products, man, status, detail, pbad = convert_all(repo)
    print('courses built:', sum(status.values()), dict(status))
    for (k, msg), names in detail.items():
        print(f'  {k}: {msg}  x{len(names)}  e.g. {names[:3]}')
    am = collections.Counter(i['method'] for _, i, _ in results.values() if i['method'])
    print('link methods:', dict(am), '| plan-only courses:', sum(1 for _, i, _ in results.values() if not i['has_seq']),
          '| sequence-only courses (no curriculum):', sum(1 for _, i, _ in results.values() if not i['has_plan']))
    tot = sum(i['slots'] for _, i, _ in results.values()); lk = sum(i['linked'] for _, i, _ in results.values())
    print(f'slots: {tot}, linked to a plan lesson: {lk}')
    pr = collections.Counter(k for _, _, p in results.values() for k, _ in p)
    print('integrity problems:', dict(pr) or 'none')
    for name, (_, _, p) in results.items():
        for k, v in p[:1]:
            print('   ', name, '|', k, '|', v)
    print(f'products: {len(products)} languages, {sum(len(P) for P in products.values())} course entries; manifest round-trip mismatches: {pbad}')
