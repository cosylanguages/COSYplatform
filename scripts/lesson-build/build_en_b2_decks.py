"""Build the English B2 lesson decks from the curriculum plus the COSYmanuals topic pages.

Every lesson names its grammar points, and each page supplies the rule, the table, the examples, the
traps and the exercise, so the deck presents authored material. Only the scaffolding sentences are
templated.

    python3 scripts/lesson-build/build_en_b2_decks.py [--level b1] [--write]

Without --write it prints a summary and the first deck it would emit.

A course can be built beside the published one instead of over it, which is how a written syllabus
that never shipped becomes a reviewable deck set without touching the course learners are using:

    --course-id general-en-a2-curriculum --folder general-english-a2-curriculum --id-prefix en-a2c
"""
import argparse
import json
import os
import re
import sys
import unicodedata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import manual_page

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
MANUALS = os.environ.get('COSY_MANUALS', '/workspace/COSYmanuals')
VOCAB_LESSONS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data', 'en-a2-vocab-lessons.json')
AUTHORED_CONTEXT_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data', 'en-b2-authored-context.json')
MANUALS_URL = 'https://cosylanguages.github.io/COSYManuals/'

LEVEL = 'b2'
PREVIOUS_BY_LEVEL = {'a1': 'the general A0-A1 course', 'a2': 'the general A1 course',
                     'b1': 'the general A2 course', 'b2': 'the general B1 course',
                     'c1': 'the general B2 course', 'c2': 'the general C1 course'}
COURSE = f'general-en-{LEVEL}'
TRACK_TITLE = f'General English {LEVEL.upper()}'
FOLDER = f'general-english-{LEVEL}'
PREVIOUS = PREVIOUS_BY_LEVEL[LEVEL]

TRACKS = ('general', 'exam', 'professional', 'relocation', 'travelling', 'spoken', 'discussion')
TRACK_LABEL = {'general': 'General English', 'exam': 'Exam preparation', 'professional': 'Professional English',
               'relocation': 'English for relocation', 'travelling': 'Travelling English',
               'spoken': 'Spoken English', 'discussion': 'Discussion English'}


def cfg_for(track, level):
    general = track == 'general'
    return {
        'general': general,
        'course_id': f'general-en-{level}' if general else f'{track}-en-{level}',
        'folder': f'general-english-{level}' if general else f'{track}-english-{level}',
        'id_prefix': f'en-{level}' if general else f'en-{track}-{level}',
        'code_prefix': f'EN-{level.upper()}' if general else f'EN-{track[:3].upper()}-{level.upper()}',
        'title': (f'General English {level.upper()}' if general else f'{track.capitalize()} English {level.upper()}'),
        'label': TRACK_LABEL[track],
        'previous': PREVIOUS_BY_LEVEL[level],
    }


def slug(text):
    s = unicodedata.normalize('NFD', text.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    s = s.replace('&', ' and ').replace("'", '-').replace('’', '-')
    s = re.sub(r'[^a-z0-9]+', '-', s)
    return s.strip('-')


def page_for(grammar_id):
    level, topic = grammar_id.split('-')[1], grammar_id.split('-', 2)[2]
    path = os.path.join(MANUALS, 'manuals', 'en', 'grammar', level, 'topics', topic + '.html')
    return level, topic, manual_page.parse(open(path, encoding='utf-8').read())


def teacher_note(notes, key):
    m = re.search(key + r':\s*\\?"(.*?)\\?"\s*(?:\\n|\n)', (notes or '') + '\n')
    return m.group(1).strip() if m else ''


def authored_context(lesson):
    """Reading text written for a lesson, keyed by its slug, when one exists.

    The generator otherwise fills slide 6 from the manual page's example bank, which makes a lesson
    *set in* a situation rather than *about* one. A lesson listed in data/en-b2-authored-context.json
    opens slide 6 with its own text and one comprehension question.
    """
    try:
        with open(AUTHORED_CONTEXT_PATH, encoding='utf-8') as handle:
            return json.load(handle).get(slug(lesson['title'])) or {}
    except (OSError, ValueError):
        return {}


def build_deck(lesson, unit, next_title, code, unit_vocab=None, cfg=None):
    ids = lesson['grammarIds']
    pages = [page_for(i) for i in ids]
    level0, topic0, page = pages[0]
    second = pages[1] if len(pages) > 1 else None
    vocab = lesson.get('vocabulary') or unit_vocab or [r['element'] for r in page['table'][:8]]
    cfg = cfg or cfg_for('general', LEVEL)
    notes = lesson.get('teacher_notes') or ''
    cando = teacher_note(notes, 'cando') or page['outcome'] or page['subtitle']
    homework_note = teacher_note(notes, 'hw')
    recycled = lesson.get('recycled') or f'Revision of {PREVIOUS}.'

    deck_id = f'{cfg["id_prefix"]}-{slug(lesson["title"])}'
    duration = lesson.get('duration_minutes', 60)

    ex = page['examples']
    def ex_line(e):
        head = '' if re.match(r'^(Example|Exemple) \d+$', e['label'] or '') else (e['label'] + ' — ' if e['label'] else '')
        return head + e['text'] + (f" ({e['comment']})" if e['comment'] else '')

    ex_lines = [ex_line(e) for e in ex]
    if not ex_lines:
        # an index page such as the confusing-grammar guide has no examples; its checklist stands in
        ex_lines = page['checklist'][:3]
    table_lines = [f"{r['element']} — {r['role']}: {r['example']}" for r in page['table'][:6]]
    if not table_lines:
        # two C1 pages carry their form table as prose; the examples then stand in for it
        table_lines = ex_lines[:4]
    trap_lines = [f"❌ {t['wrong']} → ✅ {t['right']}" for t in page['traps'][:2]]
    check = page['checklist'][:3]
    practice = page['practice'][:3]
    ccq = page['ccq'][:2]
    grammar_rule = page['rule'] or page['observe'] or page['subtitle']

    slides = []

    slides.append({
        'id': f'{deck_id}-slide-1',
        'title': '1. Objective and overview',
        'stage': 'warm-up',
        'duration': duration,
        'mode': 'all',
        'elements': [
            {'type': 'instruction', 'content': f'Can-do objective: {cando}'},
            {'type': 'blockquote', 'content':
                f"Course overview:\n- Level: {LEVEL.upper()} {cfg['label']}\n- Unit: {unit}\n"
                f"- Duration: {duration} minutes\n- Code: {code}"},
            {'type': 'instruction', 'content': (f'In pairs, three minutes: what does this sentence already tell you? '
                                                f'{ex[0]["text"]}') if ex else
                'In pairs, three minutes: say the objective again in your own words.'},
            {'type': 'input', 'placeholder': 'Your version of the objective…'},
        ],
    })

    slides.append({
        'id': f'{deck_id}-slide-2',
        'title': '2. Recycling and link to what you know',
        'stage': 'recycling',
        'duration': duration,
        'mode': 'all',
        'elements': [
            {'type': 'instruction', 'content': f'Already in place: {recycled}'},
            {'type': 'blockquote', 'content': 'Vocabulary to recycle: ' + ', '.join(vocab[:3])},
            {'type': 'instruction', 'content': 'From memory: what does this word mean, and where did you meet it?'},
            {'type': 'input', 'placeholder': f'{vocab[0]} — meaning and context' if vocab else 'Your answer…'},
        ],
    })

    slides.append({
        'id': f'{deck_id}-slide-3',
        'title': '3. Core vocabulary and expressions',
        'stage': 'input',
        'duration': duration,
        'mode': 'all',
        'elements': [
            {'type': 'instruction', 'content': f'Active vocabulary for this lesson ({len(vocab)} items):'},
            {'type': 'blockquote', 'content': '\n'.join(vocab)},
            {'type': 'instruction', 'content': 'Sort these words in two columns: actions and things, versus ideas and positions.'},
            {'type': 'input', 'placeholder': 'Actions and things: … / Ideas and positions: …'},
            {'type': 'instruction', 'content': f'Use three of them in a sentence that could appear in a text about {page["title"].lower()}.'},
        ],
    })

    slides.append({
        'id': f'{deck_id}-slide-4',
        'title': '4. Pronunciation and rhythm',
        'stage': 'pronunciation',
        'duration': duration,
        'mode': 'all',
        'elements': [
            {'type': 'instruction', 'content': 'Pronunciation note for this grammar point:'},
            {'type': 'blockquote', 'content': page['pron'] or (f'Say this clearly: {ex[0]["text"]}' if ex else 'Say this clearly.')},
            {'type': 'instruction', 'content': 'Read it aloud, then record yourself: the main stress falls on the content word, not on the hedge.'},
            {'type': 'input', 'placeholder': 'The sentence you read (transcription or IPA)…'},
        ],
    })

    practice_elements = [
        {'type': 'instruction', 'content': f'Grammar focus: {page["title"]}.'},
        {'type': 'blockquote', 'content': grammar_rule + ('\n\n' + '\n'.join(table_lines) if table_lines else '')},
    ]
    for i in ids:
        practice_elements.append({'type': 'grammar-focus', 'grammarId': i})
    practice_elements.append({'type': 'instruction', 'content': 'Guided practice: choose the correct option.'})
    for q in practice:
        practice_elements.append({'type': 'test', 'content': q['question'], 'options': q['options']})
    slides.append({
        'id': f'{deck_id}-slide-5',
        'title': '5. Grammar focus and guided practice',
        'stage': 'grammar',
        'duration': duration,
        'mode': 'all',
        'elements': practice_elements,
    })

    context = authored_context(lesson)
    reading_elements = []
    if context:
        reading_elements.append({'type': 'instruction', 'content': f"Read: {context['title']}."})
        reading_elements.append({'type': 'blockquote', 'content': context['text']})
        question = context.get('question') or {}
        if question.get('question'):
            reading_elements.append({'type': 'test', 'content': question['question'],
                                     'options': question['options']})
    reading_elements += [
        {'type': 'instruction', 'content': 'Read and listen: three examples in context.'},
        {'type': 'blockquote', 'content': '\n'.join(ex_lines)},
    ]
    if page['observe']:
        reading_elements.append({'type': 'instruction', 'content': 'What do you observe?'})
        reading_elements.append({'type': 'blockquote', 'content': page['observe']})
    for q in ccq:
        reading_elements.append({'type': 'test', 'content': q['question'], 'options': q['options']})
    reading_elements.append({'type': 'instruction', 'content': 'State the rule in one sentence, without looking at the table.'})
    reading_elements.append({'type': 'input', 'placeholder': 'The rule in one sentence…'})
    slides.append({
        'id': f'{deck_id}-slide-6',
        'title': '6. Reading, listening and comprehension',
        'stage': 'reading-listening',
        'duration': duration,
        'mode': 'all',
        'elements': reading_elements,
    })

    slides.append({
        'id': f'{deck_id}-slide-7',
        'title': '7. Freer practice',
        'stage': 'freer-practice',
        'duration': duration,
        'mode': 'all',
        'elements': [
            {'type': 'instruction', 'content': f'Freer production: {cando}'},
            {'type': 'blockquote', 'content': 'Success criteria:\n' + '\n'.join(f'- {c}' for c in check)},
            {'type': 'instruction', 'content': 'Role play: put your position in ninety seconds; your partner notes every use of the target structure.'},
            {'type': 'input', 'placeholder': 'Your production (ten lines)…'},
        ],
    })

    trap_elements = [
        {'type': 'instruction', 'content': 'Frequent errors and correction:'},
        {'type': 'blockquote', 'content': '\n'.join(trap_lines) or 'No recorded error for this point.'},
        {'type': 'instruction', 'content': 'Correct these sentences: say what is wrong, then give the right version.'},
        {'type': 'input', 'placeholder': 'Correction and explanation…'},
    ]
    if len(page['extra']) >= 2:
        trap_elements.append({'type': 'instruction', 'content': 'Acceptable variants:'})
        trap_elements.append({'type': 'blockquote', 'content':
            '\n'.join(f"{e['text']}" for e in page['extra'][:3])})
    slides.append({
        'id': f'{deck_id}-slide-8',
        'title': '8. Frequent errors and correction',
        'stage': 'adaptation',
        'duration': duration,
        'mode': 'all',
        'elements': trap_elements,
    })

    second_title = second[2]['title'] if second else page['title']
    second_rule = second[2]['rule'][:180] if second else page['rule'][:180]
    slides.append({
        'id': f'{deck_id}-slide-9',
        'title': '9. Adapting the task',
        'stage': 'adaptation',
        'duration': duration,
        'mode': 'all',
        'elements': [
            {'type': 'instruction', 'content': 'Adapt the same task to the group:'},
            {'type': 'blockquote', 'content':
                '- Individual: five sentences with the structure, on the topic of the lesson.\n'
                f'- Pair: a ten-line dialogue where {second_title.lower()} carries the argument.\n'
                '- Group: a six-minute debate, two sides, the structure required in every turn.\n'
                '- Professional audience: transpose the structure into a memo.\n'
                '- Academic audience: transpose it into a paragraph of analysis.'},
            {'type': 'instruction', 'content': f'Second grammar point of the lesson: {second_title}. {second_rule}'},
            {'type': 'input', 'placeholder': 'Your adaptation…'},
        ],
    })

    hw = homework_note or (f'Write ten lines using {page["title"].lower()}, with at least two sentences '
                           f'you have checked against the manual page.')
    slides.append({
        'id': f'{deck_id}-slide-10',
        'title': '10. Review and homework',
        'stage': 'cool-down',
        'duration': duration,
        'mode': 'all',
        'elements': [
            {'type': 'instruction', 'content': 'Can you already use this?'},
            {'type': 'blockquote', 'content': '\n'.join(f'- {c}' for c in check)},
            {'type': 'instruction', 'content': f'Homework: {hw}'},
            {'type': 'instruction', 'content': f'Next lesson: {next_title}.'},
        ],
    })

    return {
        'id': deck_id,
        'title': lesson['title'],
        'level': LEVEL.upper(),
        'language': 'en',
        'unit': unit,
        'canDo': cando,
        'defaultDuration': duration,
        'defaultMode': 'all',
        'objectives': [
            f'use the target structure: {page["title"].lower()}',
            f'use {len(vocab)} new words: ' + ', '.join(vocab),
        ],
        'materials': (f'COSYmanuals {LEVEL.upper()} grammar pages on {page["title"].lower()}'
                      + (f' and {second_title.lower()}' if second else '')
                      + '; vocabulary cards, audio extracts, reading handout.'),
        'assessment': f'Check accurate use of {page["title"].lower()} and clear delivery in the spoken task.',
        'homework': hw,
        'recycling': {'prior': recycled, 'next': f'Next lesson: {next_title}.'},
        'differentiation': {
            'individual': 'One handout: five sentences on the topic of the lesson.',
            'group': 'One pair or small-group task using the structure.',
            'children': 'One sentence to complete, then read aloud.',
            'teens': 'A short debate on the lesson topic.',
            'adults': 'Five sentences transposed to a professional context.',
            'seniors': 'A reuse sheet built from the examples on the manual page.',
        },
        'links': {
            'vocabulary': vocab,
            'grammar': [
                {'topic_id': topic, 'manual_url': f'{MANUALS_URL}manuals/en/grammar/{lvl}/topics/{topic}.html'}
                for lvl, topic, _ in pages
            ],
            'phonetics': page['pron'] or '',
        },
        'slides': slides,
    }


def load_vocab_lessons():
    if not os.path.exists(VOCAB_LESSONS):
        return {}
    data = json.load(open(VOCAB_LESSONS, encoding='utf-8'))
    return {k: v for k, v in data.items() if not k.startswith('_')}


def build_vocab_deck(lesson, unit, next_title, code, cfg, data, unit_vocab=None):
    """Ten-slide deck for a lesson that teaches vocabulary rather than a grammar point.

    The grammar builder cannot serve these lessons: there is no manual page to copy, so the material comes
    from the authored table in scripts/lesson-build/data/en-a2-vocab-lessons.json and keeps the same frame,
    stages and element types as the grammar decks.
    """
    items = data['items']
    vocab = lesson.get('vocabulary') or [i['form'] for i in items]
    deck_id = f'{cfg["id_prefix"]}-{slug(lesson["title"])}'
    duration = lesson.get('duration_minutes', 60)
    cando = data.get('cando') or teacher_note(lesson.get('teacher_notes') or '', 'cando') or f'I can use {lesson["title"].lower()}.'
    recycled = lesson.get('recycled') or f'Revision of {PREVIOUS}.'
    errors = data.get('errors') or []
    tests = data.get('tests') or []
    check = data.get('check') or []
    reading = data.get('reading') or []
    register = data.get('register_note') or ''
    pron = data.get('pron') or ''
    hw = data.get('hw') or (f'Write ten lines using {lesson["title"].lower()}.')
    speaking = data.get('speaking') or 'Pair task: use five of the expressions in a short dialogue.'

    def gloss(item):
        if item.get('standard'):
            return f"{item['form']} — {item['standard']} ({item['meaning']})"
        return f"{item['form']} — {item['meaning']}"

    slides = [
        {
            'id': f'{deck_id}-slide-1',
            'title': '1. Objective and overview',
            'stage': 'warm-up',
            'duration': duration,
            'mode': 'all',
            'elements': [
                {'type': 'instruction', 'content': f'Can-do objective: {cando}'},
                {'type': 'blockquote', 'content':
                    f"Course overview:\n- Level: {LEVEL.upper()} {cfg['label']}\n- Unit: {unit}\n"
                    f"- Duration: {duration} minutes\n- Code: {code}"},
                {'type': 'instruction', 'content':
                    f"In pairs, three minutes: what do you already understand in this line? {items[0]['example']}"},
                {'type': 'input', 'placeholder': 'Your version of the objective…'},
            ],
        },
        {
            'id': f'{deck_id}-slide-2',
            'title': '2. Recycling and link to what you know',
            'stage': 'recycling',
            'duration': duration,
            'mode': 'all',
            'elements': [
                {'type': 'instruction', 'content': f'Already in place: {recycled}'},
                {'type': 'blockquote', 'content': 'Expressions to recycle: ' + ', '.join(vocab[:3])},
                {'type': 'instruction', 'content': 'From memory: where would you meet these expressions, and who would use them?'},
                {'type': 'input', 'placeholder': f'{vocab[0]} — who uses it and where' if vocab else 'Your answer…'},
            ],
        },
        {
            'id': f'{deck_id}-slide-3',
            'title': '3. Core vocabulary and expressions',
            'stage': 'input',
            'duration': duration,
            'mode': 'all',
            'elements': [
                {'type': 'instruction', 'content': f'Active expressions for this lesson ({len(items)} items):'},
                {'type': 'blockquote', 'content': '\n'.join(gloss(i) for i in items)},
                {'type': 'instruction', 'content': 'Sort them into two columns: expressions you would use with a friend, and expressions you would use at work.'},
                {'type': 'input', 'placeholder': 'Friends: … / Work: …'},
                {'type': 'instruction', 'content': 'Use three of them in a short exchange of four lines.'},
            ],
        },
        {
            'id': f'{deck_id}-slide-4',
            'title': '4. Pronunciation and rhythm',
            'stage': 'pronunciation',
            'duration': duration,
            'mode': 'all',
            'elements': [
                {'type': 'instruction', 'content': 'Pronunciation note for these expressions:'},
                {'type': 'blockquote', 'content': pron or f'Say this clearly: {items[0]["example"]}'},
                {'type': 'instruction', 'content': 'Read the list aloud twice, then record yourself saying two expressions in a full sentence.'},
                {'type': 'input', 'placeholder': 'The sentence you read (transcription or IPA)…'},
            ],
        },
        {
            'id': f'{deck_id}-slide-5',
            'title': '5. Register and usage focus',
            'stage': 'grammar',
            'duration': duration,
            'mode': 'all',
            'elements': (
                [{'type': 'instruction', 'content': 'What you observe: the same meaning has a relaxed form and a neutral form.'},
                 {'type': 'blockquote', 'content': register}]
                + [{'type': 'blockquote', 'content': '\n'.join(
                    f"{i['form']} → {i['standard']}" for i in items if i.get('standard'))}]
                if any(i.get('standard') for i in items) else
                [{'type': 'instruction', 'content': 'What you observe: the words do not mean what they say.'},
                 {'type': 'blockquote', 'content': register}]
            ) + [
                {'type': 'instruction', 'content': 'Guided practice: choose the correct option.'},
            ] + [{'type': 'test', 'content': t['q'], 'options': t['options']} for t in tests],
        },
        {
            'id': f'{deck_id}-slide-6',
            'title': '6. Reading, listening and comprehension',
            'stage': 'reading-listening',
            'duration': duration,
            'mode': 'all',
            'elements': [
                {'type': 'instruction', 'content': 'Read and listen: the expressions in context.'},
                {'type': 'blockquote', 'content': '\n'.join(reading)},
                {'type': 'instruction', 'content': 'Underline every expression you recognise, then say what the writer wanted to communicate.'},
                {'type': 'input', 'placeholder': 'What the writer wanted to say…'},
                {'type': 'instruction', 'content': 'Say the rule in one sentence, without looking at the previous slide.'},
                {'type': 'input', 'placeholder': 'The rule in one sentence…'},
            ],
        },
        {
            'id': f'{deck_id}-slide-7',
            'title': '7. Freer practice',
            'stage': 'freer-practice',
            'duration': duration,
            'mode': 'all',
            'elements': [
                {'type': 'instruction', 'content': f'Freer production: {cando}'},
                {'type': 'blockquote', 'content': 'Success criteria:\n' + '\n'.join(f'- {c}' for c in check)},
                {'type': 'instruction', 'content': speaking},
                {'type': 'input', 'placeholder': 'Your production (ten lines)…'},
            ],
        },
        {
            'id': f'{deck_id}-slide-8',
            'title': '8. Frequent errors and correction',
            'stage': 'adaptation',
            'duration': duration,
            'mode': 'all',
            'elements': [
                {'type': 'instruction', 'content': 'Frequent errors and correction:'},
                {'type': 'blockquote', 'content': '\n'.join(f"❌ {e['wrong']} → ✅ {e['right']}" for e in errors)},
                {'type': 'instruction', 'content': 'Correct these, then say why the first version fails: '
                                                  + (errors[0]['why'] if errors else 'say what is wrong.')},
                {'type': 'input', 'placeholder': 'Correction and explanation…'},
            ],
        },
        {
            'id': f'{deck_id}-slide-9',
            'title': '9. Adapting the task',
            'stage': 'adaptation',
            'duration': duration,
            'mode': 'all',
            'elements': [
                {'type': 'instruction', 'content': 'Adapt the same task to the group:'},
                {'type': 'blockquote', 'content':
                    '- Individual: five sentences with five expressions, on the topic of the lesson.\n'
                    '- Pair: a ten-line dialogue in which three expressions carry the meaning.\n'
                    '- Group: a six-minute discussion, one expression required in every turn.\n'
                    '- Professional audience: transpose the expressions into a short email.\n'
                    '- Academic audience: transpose them into a paragraph of description.'},
                {'type': 'instruction', 'content': 'Which expressions would you never use in the professional version, and why?'},
                {'type': 'input', 'placeholder': 'Your adaptation…'},
            ],
        },
        {
            'id': f'{deck_id}-slide-10',
            'title': '10. Review and homework',
            'stage': 'cool-down',
            'duration': duration,
            'mode': 'all',
            'elements': [
                {'type': 'instruction', 'content': 'Can you already use this?'},
                {'type': 'blockquote', 'content': '\n'.join(f'- {c}' for c in check)},
                {'type': 'instruction', 'content': f'Homework: {hw}'},
                {'type': 'instruction', 'content': f'Next lesson: {next_title}.'},
            ],
        },
    ]

    return {
        'id': deck_id,
        'title': lesson['title'],
        'level': LEVEL.upper(),
        'language': 'en',
        'unit': unit,
        'canDo': cando,
        'defaultDuration': duration,
        'defaultMode': 'all',
        'objectives': [
            f'use {len(items)} expressions in the right register',
            'explain each expression in plain English',
        ],
        'materials': f'Authored expression list for {lesson["title"].lower()}; register cards; short message extracts.',
        'assessment': f'Check accurate use of the expressions and a register that fits the reader.',
        'homework': hw,
        'recycling': recycled,
        'differentiation': {
            'children': 'Six expressions only, with pictures.',
            'teens': 'A short chat exchange rewritten twice, once for a friend and once for a teacher.',
            'adults': 'The same exchange transposed to a workplace message.',
            'seniors': 'A printed card of expressions with plain-English equivalents to keep.',
        },
        'links': {
            'vocabulary': vocab,
            'grammar': [],
            'phonetics': pron,
        },
        'slides': slides,
    }


def lessons_of(track='general'):
    path = os.path.join(REPO, 'curriculums', 'en', track, LEVEL.upper() + '.json')
    data = json.load(open(path, encoding='utf-8'))
    flat = []
    for section, unit in enumerate(data['units'], 1):
        for lesson in unit['lessons']:
            flat.append((f"Unit {unit['unit']}. {unit['title']}", lesson, section))
    return flat


def main(write=False, track='general', overrides=None):
    cfg = cfg_for(track, LEVEL)
    cfg.update({k: v for k, v in (overrides or {}).items() if v})
    flat = lessons_of(track)
    vocab_lessons = load_vocab_lessons()
    without_ids = [l['title'] for _, l, _ in flat if not l.get('grammarIds')]
    unbuildable = [t for t in without_ids if t not in vocab_lessons]
    flat = [t for t in flat if t[1].get('grammarIds') or t[1]['title'] in vocab_lessons]
    if unbuildable:
        print(f"skipped {len(unbuildable)} lessons with no grammar ids and no authored content: "
              f"{'; '.join(unbuildable[:5])}")
    if len(without_ids) - len(unbuildable):
        print(f"vocabulary-led decks: {len(without_ids) - len(unbuildable)} "
              f"({'; '.join(t for t in without_ids if t in vocab_lessons)})")
    folder = os.path.join(REPO, 'lessons', cfg['folder'])
    os.makedirs(folder, exist_ok=True)
    unit_vocab = {}
    for u_title, u_lesson, _ in flat:
        if u_lesson.get('vocabulary') and u_title not in unit_vocab:
            unit_vocab[u_title] = u_lesson['vocabulary']
    sequence = []
    seen = {}
    for i, (unit, lesson, section) in enumerate(flat):
        code = f"{cfg['code_prefix']}-{i + 1:03d}"
        next_title = flat[i + 1][1]['title'] if i + 1 < len(flat) else 'the end-of-course review'
        if lesson.get('grammarIds'):
            deck = build_deck(lesson, unit, next_title, code, unit_vocab.get(unit), cfg)
        else:
            deck = build_vocab_deck(lesson, unit, next_title, code, cfg, vocab_lessons[lesson['title']])
        base = deck['id']
        if base in seen:
            seen[base] += 1
            deck = dict(deck, id=f'{base}-{seen[base]}')
            for s in deck['slides']:
                s['id'] = s['id'].replace(base, deck['id'])
        else:
            seen[base] = 1
        if write:
            with open(os.path.join(folder, deck['id'] + '.json'), 'w', encoding='utf-8') as fh:
                fh.write(json.dumps(deck, ensure_ascii=False, indent=2) + '\n')
        sequence.append({
            'lessonNumber': i + 1,
            'id': deck['id'],
            'title': deck['title'],
            'section': section,
            'unit': unit,
            'isOptional': False,
            'status': 'drafted',
            'lessonFile': f'lessons/{cfg["folder"]}/{deck["id"]}.json',
        })
    roadmap = {'curriculumId': cfg['course_id'], 'title': cfg['title'],
               'totalLessons': len(sequence), 'sequence': sequence}
    if write:
        with open(os.path.join(REPO, 'roadmaps', cfg['course_id'] + '.json'), 'w', encoding='utf-8') as fh:
            fh.write(json.dumps(roadmap, ensure_ascii=False, indent=2) + '\n')
    print(f"{cfg['course_id']}: {len(sequence)} decks")
    if write:
        print('wrote roadmaps/' + cfg['course_id'] + '.json')
    else:
        print(json.dumps(sequence[0], indent=1))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--level', default=LEVEL, choices=sorted(PREVIOUS_BY_LEVEL))
    ap.add_argument('--track', default='general', choices=TRACKS)
    ap.add_argument('--course-id', help='build beside the published course, e.g. general-en-a2-curriculum')
    ap.add_argument('--folder', help='deck folder under lessons/, e.g. general-english-a2-curriculum')
    ap.add_argument('--id-prefix', help='deck id prefix, e.g. en-a2c, to keep ids unique across folders')
    ap.add_argument('--code-prefix', help='lesson code prefix printed on slide 1')
    ap.add_argument('--title', help='course title')
    a = ap.parse_args()
    if a.level != LEVEL:
        LEVEL = a.level
        COURSE = f'general-en-{LEVEL}'
        TRACK_TITLE = f'General English {LEVEL.upper()}'
        FOLDER = f'general-english-{LEVEL}'
        PREVIOUS = PREVIOUS_BY_LEVEL[LEVEL]
    main(write=a.write, track=a.track, overrides={
        'course_id': a.course_id,
        'folder': a.folder,
        'id_prefix': a.id_prefix,
        'code_prefix': a.code_prefix,
        'title': a.title,
    })
