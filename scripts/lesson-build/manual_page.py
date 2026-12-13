"""Read a COSYmanuals topic page into the pieces a lesson deck needs.

The C1/C2 pages are generated from a fixed frame, so the sections are stable: an outcome banner,
three context examples with comments, an observation paragraph, a two-question CCQ, a six-row
form table, a rule box, why/native/pronunciation notes, three extra examples, two traps, three
checklist items and a four-question exercise with its answer key.
"""
import html
import re

TAG = re.compile(r'<[^>]+>')
WS = re.compile(r'\s+')


def text(fragment):
    s = TAG.sub(' ', fragment)
    s = html.unescape(s)
    return WS.sub(' ', s).strip()


def _section(page, name):
    m = re.search(r'<section id="%s"[^>]*>(.*?)</section>' % name, page, re.S)
    if not m:
        m = re.search(r'<section[^>]*class="[^"]*\b%s\b[^"]*"[^>]*>(.*?)</section>' % name, page, re.S)
    return m.group(1) if m else ''


def _div_body(page, start):
    """The body of the div that opens at `start`, counting nested divs.

    The non-greedy `<div class="box ...">(.*?)</div>` stopped at the first inner close, so a box that
    holds a table wrapper (every German and Portuguese overview box does) yielded its heading and no
    paragraph at all.
    """
    depth = 0
    for m in re.finditer(r'<(/?)div\b[^>]*>', page[start:], re.S):
        depth += -1 if m.group(1) else 1
        if depth == 0:
            body_start = page.index('>', start) + 1
            return page[body_start:start + m.start()]
    return ''


def _box(page, css_class, heading):
    for m in re.finditer(r'<div class="box %s"[^>]*>' % css_class, page, re.S):
        block = _div_body(page, m.start())
        if heading in text(block):
            paras = [text(p) for p in re.findall(r'<p>(.*?)</p>', block, re.S)]
            paras = [p for p in paras if p]
            return paras[-1] if paras else ''
    return ''


def _examples(block):
    out = []
    for li in re.findall(r'<li>(.*?)</li>', block, re.S):
        label = re.search(r'<span class="key-subject[^"]*">(.*?)</span>', li, re.S)
        bold = re.search(r'<b>(.*?)</b>', li, re.S)
        body = text(bold.group(1)) if bold else text(li)
        rest = text(li)
        comment = rest.split(body, 1)[1].strip(' —–-:') if body and body in rest else ''
        lab = text(label.group(1)).rstrip(' :') if label else ''
        if lab and body.startswith(lab):
            body = body[len(lab):].lstrip(' :') or body
        out.append({'label': lab, 'text': body, 'comment': comment})
    return out


def _plain_lines(block):
    """Examples from a list whose items are plain sentences, as the Russian frame writes them."""
    out = []
    for li in re.findall(r'<li>(.*?)</li>', block, re.S):
        body = text(li)
        if body:
            out.append({'label': '', 'text': body, 'comment': ''})
    return out


def _gv_lines(block):
    """Examples from the guided-discovery opener used by the earlier English frame."""
    out = []
    for li in re.findall(r'<li>(.*?)</li>', block, re.S):
        before = re.search(r'<span class="gv-r1">(.*?)</span>', li, re.S)
        gap = re.search(r'<span class="gv-r2">(.*?)</span>', li, re.S)
        tail = li.split('</details>', 1)[1] if '</details>' in li else ''
        body = ' '.join(text(x.group(1)) if x else '' for x in (before, gap))
        out.append({'label': '', 'text': (body + ' ' + text(tail)).strip(), 'comment': ''})
    return [e for e in out if e['text']]


def _quiz_panels(page):
    starts = [(m.start(), m.group(1)) for m in
              re.finditer(r'<div class="(ccq-panel|quiz-panel)"[^>]*>', page)]
    out = []
    for i, (pos, cls) in enumerate(starts):
        end = starts[i + 1][0] if i + 1 < len(starts) else len(page)
        out.append((cls, page[pos:end]))
    return out


def _quizzes(block):
    out = []
    chunks = block.split('<div class="qitem">')[1:]
    for item in chunks:
        q = re.search(r'<div class="qtext">(.*?)</div>', item, re.S)
        opts = re.findall(r'<button[^>]*class="qopt"[^>]*>(.*?)</button>', item, re.S)
        explain = re.search(r'<div class="qexplain">(.*?)</div>', item, re.S)
        if not q or len(opts) < 2:
            continue
        out.append({'question': text(q.group(1)),
                    'options': [text(o) for o in opts],
                    'explain': text(explain.group(1)) if explain else ''})
    return out


def _clean_rule(rule_text):
    for lbl in RULE_LABELS:
        rule_text = rule_text.replace(lbl, '')
    return rule_text.strip()


# The German, Spanish and Portuguese A1 pages carry no rule box at all: their house style puts the
# explanation in the mint box under headings such as "Hinweis" or "Atenção". build_decks already falls
# back to the observation when a page states no rule, so those pages are readable as long as the box is
# recognised - and the parse-coverage audit has to measure the same fallback the builder applies.
EXPLAIN_LABELS = ['Что вы замечаете', 'Обрати внимание',
                  'Hinweis', 'Hinweise', 'Wichtig', 'Eselsbrücke',
                  'Atenção', 'Observação', 'Aviso', 'Dica',
                  'Atención', 'Observación', 'Nota', 'Truco']
NATIVE_LABELS = ['Eselsbrücke', 'Merke', 'Dica mnemônica', 'Dica', 'Truco mnemotécnico', 'Regra mnemônica']


def _explanation(page):
    for label in EXPLAIN_LABELS:
        found = _box(page, 'mint', label) or _box(page, 'native', label)
        if found:
            return found
    return ''


def _native_box(page):
    for label in NATIVE_LABELS:
        found = _box(page, 'native', label)
        if found:
            return found
    return ''



def _rule(page):
    candidates = [_clean_rule(text(m.group(1))) for pat in RULE_PATTERNS
                  for m in re.finditer(pat, page, re.S)]
    candidates = [c for c in candidates if c]
    return max(candidates, key=len) if candidates else ''


def _first(page, patterns):
    for pat in patterns:
        m = re.search(pat, page, re.S)
        if m:
            return m
    return None


OUTCOME_LABELS = ['Objectif de communication :', 'What you can communicate after this page:',
                  'Коммуникативная цель:', 'Obiettivo comunicativo:']
OBSERVE_PATTERNS = [r"Qu'observez-vous \?.*?</h3>\s*<p>(.*?)</p>",
                    r"What do you observe\?.*?</h3>\s*<p>(.*?)</p>",
                    r"Cosa osservi\?.*?</h3>\s*<p>(.*?)</p>"]
RULE_LABELS = ['Formule / Règle :', 'Formula / rule:', 'Formula / regola:', 'Κανόνας:', 'Regola:']
# A page may carry a label line (`gv-formula`: keywords separated by dots) and the rule itself in a box.
# Both are candidates; the rule is the one that says something, so the longest wins.
RULE_PATTERNS = [r'<p class="gv-formula"[^>]*>(.*?)</p>',
                 r'<div class="box rule-box"[^>]*>\s*<p>(.*?)</p>',
                 r'<div class="gv gv-formula"[^>]*>(.*?)</div>',
                 r'<div class="box rule"[^>]*>\s*<p>(.*?)</p>',
                 # the Russian A2 pages built by the older generator name their rule box "Главная формула"
                 r'<div class="box[^"]*">\s*<h3>[^<]*Главная формула[^<]*</h3>\s*<p>(.*?)</p>']
BANK_PATTERNS = [r'<span class="label">Banque d.exemples.*?(<ul>.*?</ul>)',
                 r'<span class="label">Additional example bank.*?(<ul>.*?</ul>)',
                 r'<span class="label">Altri esempi.*?(<ul>.*?</ul>)']


def parse(page):
    h1 = re.search(r'<h1>(.*?)</h1>', page, re.S)
    subtitle = re.search(r'<p class="subtitle">(.*?)</p>', page, re.S)
    outcome = _first(page, [re.escape(lbl) + r'</strong>(.*?)</div>' for lbl in OUTCOME_LABELS])
    observe = _first(page, OBSERVE_PATTERNS)

    examples = _examples(_section(page, 'contexte'))
    if not examples:
        examples = _examples(_section(page, 'examples')) or _plain_lines(_section(page, 'examples'))
    if not examples:
        gv = re.search(r'<(?:ol|ul) class="gv-lines">(.*?)</(?:ol|ul)>', page, re.S)
        if gv:
            examples = _gv_lines(gv.group(1)) or _plain_lines(gv.group(1))
    if not examples:
        m = re.search(r'<ul class="ex-list">(.*?)</ul>', page, re.S)
        if m:
            examples = _examples(m.group(1))
    if not examples:
        # eighteen of the C1 pages wrap their examples in <div class="examples"> rather than a section
        m = re.search(r'<div class="examples">(.*?)</div>', page, re.S)
        if m:
            examples = _examples(m.group(1)) or _plain_lines(m.group(1))
    if not examples:
        # the Russian A2 pages built by the older generator state one example in a box of its own
        m = re.search(r'<div class="box[^"]*">\s*<h3>[^<]*Пример в предложении[^<]*</h3>\s*<p>(.*?)</p>', page, re.S)
        if m:
            examples = _plain_lines('<ul><li>%s</li></ul>' % m.group(1))

    table = []
    # a declension or conjugation grid has four to six columns and does not fit element / role / example;
    # it is carried whole so a consumer can render it instead of silently losing the page's main table
    grid = {'columns': [], 'rows': []}
    heads = [text(h) for h in re.findall(r'<th[^>]*>(.*?)</th>', page, re.S)]
    # the legacy de/es/pt frame marks its cells with a class (`<td class="content">`), so the tags carry
    # attributes; matching bare `<td>` silently found no table on every one of those pages
    for tr in re.findall(r'<tr[^>]*>(.*?)</tr>', page, re.S):
        cells = [text(c) for c in re.findall(r'<td[^>]*>(.*?)</td>', tr, re.S)]
        if len(cells) >= 4 and any(cells):
            grid['rows'].append(cells)
            continue
        if len(cells) == 3:
            table.append({'element': cells[0], 'role': cells[1], 'example': cells[2]})
        elif len(cells) == 2 and cells[0] and cells[1]:
            # the Russian reference pages put the example first and the note second
            table.append({'element': cells[0], 'role': '', 'example': cells[0], 'note': cells[1]})
    if grid['rows']:
        width = max(len(r) for r in grid['rows'])
        grid['columns'] = heads[:width] if len(heads) >= width else []

    bank = _first(page, BANK_PATTERNS)
    extra = _examples(bank.group(1)) if bank else []

    traps = []
    for pair in re.finditer(r'<div class="wrong-line">.*?<span class="wrong-text">(.*?)</span>.*?'
                            r'<div class="right-line">.*?<span(?: class="right-text")?>(.*?)</span>', page, re.S):
        wrong, right = text(pair.group(1)), text(pair.group(2))
        if wrong and right:
            traps.append({'wrong': wrong, 'right': right})
    for m in re.finditer(r'<span class="key-error[^"]*">(.*?)</span>(.*?)</p>.*?<span class="key-verb[^"]*">(.*?)</span>(.*?)</p>',
                         page, re.S):
        wrong = text(m.group(2)).lstrip('❌ ').strip()
        right = text(m.group(4)).lstrip('✅ ').strip()
        if wrong and right:
            traps.append({'wrong': wrong, 'right': right})

    connect_block = re.search(r'<div class="box connect".*?</div>', page, re.S)
    connect = [text(a) for a in re.findall(r'<a [^>]*>(.*?)</a>', connect_block.group(0), re.S)] if connect_block else []

    checklist = [text(s) for s in re.findall(r'<label class="check-item">.*?<span>(.*?)</span>', page, re.S)]

    return {
        'title': text(h1.group(1)) if h1 else '',
        'subtitle': text(subtitle.group(1)) if subtitle else '',
        'outcome': text(outcome.group(1)).lstrip('🎯 ').strip() if outcome else '',
        'examples': examples,
        'observe': (text(observe.group(1)) if observe else _explanation(page)),
        'table': table,
        'table_grid': grid,
        'rule': _rule(page),
        'why': (_box(page, 'why', 'Pourquoi') or _box(page, 'why', 'Why') or _box(page, 'why', 'Perché conta')
                or _box(page, 'mint', 'Почему это важно')),
        'native': (_box(page, 'native', 'Pensez') or _box(page, 'native', 'Think')
                   or _box(page, 'native', 'Pensa come un madrelingua')
                   or _native_box(page)),
        'pron': (text(re.search(r'<div class="pron-callout"[^>]*>.*?<p>(.*?)</p>', page, re.S).group(1))
                 if re.search(r'<div class="pron-callout"[^>]*>.*?<p>(.*?)</p>', page, re.S)
                 else _box(page, 'mint', 'Замечание о произношении')),
        'extra': extra,
        'traps': traps,
        'connect': connect,
        'checklist': checklist,
        'ccq': _quizzes(_section(page, 'ccq')) or next(
            (q for cls, block in _quiz_panels(page) if cls == 'ccq-panel' for q in [_quizzes(block)] if q), []),
        'practice': _quizzes(_section(page, 'pratique')) or next(
            (q for cls, block in reversed(_quiz_panels(page)) if cls == 'quiz-panel'
             for q in [_quizzes(block)] if q), []),
    }
