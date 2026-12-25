"""Shared pieces for the week 1-2 A1 decks.

Every deck in this programme has the same shape: eleven slides, a word slide with picture match +
dictionary list + pairs, the rule slides, a sounds slide, a dialogue, free practice and a close.
Only the language changes, so the scaffolding lives here and each lesson module supplies its own
sentences.

    python3 scripts/lesson-build/build_week_decks.py --lesson l3 [--lang el] [--write]
"""
import os
import re
import xml.sax.saxutils as sx

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
MANUAL = 'https://cosylanguages.github.io/COSYmanuals/manuals/{lang}/grammar/a1/topics/{slug}.html'

LANGUAGES = ('en', 'fr', 'it', 'ru', 'el')

FOLDERS = {
    'en': 'general-english-a1', 'fr': 'general-french-a1', 'it': 'general-italian-a1',
    'ru': 'general-russian-a1', 'el': 'general-greek-a1',
}

MEDIA = 'lessons/_media/'

# Scaffolding. A deck teaches in the language it is written in, so every instruction is translated.
S = {
    'en': dict(
        look='👀 Look. 🎧 Listen.', say='🙋 Say it.', again='🔁 Once more. Slowly.',
        match='🔗 Word → picture.', words='📚 {n} words. Read what they mean.',
        pairs='↔️ Join the pairs.', choose='✍️ Choose.', didyou='✅ Did you get it?', rule='🔑 Read the rule.',
        read='👀 Read. 🎧 Listen.', dialogue='🔁 Read the dialogue with the teacher.',
        write='✍️ Write.', speak='🗣️ Say it out loud.', sort='📦 Put each word in its box.',
        listen='🔊 Listen. Say it with me.', end='✅ Today you know:',
        homework='🏠 Home: {task}', readswap='👥 Read: A + B. Then swap.',
        preread='👀 Look at the title. Who is in the text?', readsilent='🤫 Read alone. No dictionary.',
        comprehension='✅ True or false?', find='🔎 Find it in the text.', readagain='🔊 Now read it out loud. Slowly.',
    ),
    'fr': dict(
        look='👀 Regarde. 🎧 Écoute.', say='🙋 Dis-le.', again='🔁 Encore une fois. Doucement.',
        match='🔗 Mot → image.', words='📚 {n} mots. Lis ce qu’ils veulent dire.',
        pairs='↔️ Relie les paires.', choose='✍️ Choisis.', didyou='✅ Tu as compris ?', rule='🔑 Lis la règle.',
        read='👀 Lis. 🎧 Écoute.', dialogue='🔁 Lis le dialogue avec le professeur.',
        write='✍️ Écris.', speak='🗣️ Dis-le à voix haute.', sort='📦 Mets chaque mot dans sa case.',
        listen='🔊 Écoute. Répète avec moi.', end='✅ Aujourd’hui, tu sais :',
        homework='🏠 À la maison : {task}', readswap='👥 Lis : A + B. Puis changez.',
        preread='👀 Regarde le titre. Qui est dans le texte ?', readsilent='🤫 Lis seul. Sans dictionnaire.',
        comprehension='✅ Vrai ou faux ?', find='🔎 Trouve dans le texte.', readagain='🔊 Maintenant, lis à voix haute. Doucement.',
    ),
    'it': dict(
        look='👀 Guarda. 🎧 Ascolta.', say='🙋 Dillo.', again='🔁 Ancora una volta. Piano.',
        match='🔗 Parola → immagine.', words='📚 {n} parole. Leggi cosa significano.',
        pairs='↔️ Unisci le coppie.', choose='✍️ Scegli.', didyou='✅ Hai capito?', rule='🔑 Leggi la regola.',
        read='👀 Leggi. 🎧 Ascolta.', dialogue='🔁 Leggi il dialogo con l’insegnante.',
        write='✍️ Scrivi.', speak='🗣️ Dillo ad alta voce.', sort='📦 Metti ogni parola nella sua casella.',
        listen='🔊 Ascolta. Ripeti con me.', end='✅ Oggi sai:',
        homework='🏠 A casa: {task}', readswap='👥 Leggi: A + B. Poi scambiatevi.',
        preread='👀 Guarda il titolo. Chi c’è nel testo?', readsilent='🤫 Leggi da solo. Senza dizionario.',
        comprehension='✅ Vero o falso?', find='🔎 Trovalo nel testo.', readagain='🔊 Ora leggi ad alta voce. Piano.',
    ),
    'ru': dict(
        look='👀 Смотри. 🎧 Слушай.', say='🙋 Скажи.', again='🔁 Ещё раз. Медленно.',
        match='🔗 Слово → картинка.', words='📚 {n} слов. Прочитай, что они значат.',
        pairs='↔️ Соедини пары.', choose='✍️ Выбери.', didyou='✅ Понятно?', rule='🔑 Прочитай правило.',
        read='👀 Читай. 🎧 Слушай.', dialogue='🔁 Читай диалог вместе с учителем.',
        write='✍️ Напиши.', speak='🗣️ Скажи вслух.', sort='📦 Положи каждое слово в свою коробку.',
        listen='🔊 Слушай. Повторяй за мной.', end='✅ Сегодня ты знаешь:',
        homework='🏠 Дома: {task}', readswap='👥 Читай: A + B. Потом поменяйтесь.',
        preread='👀 Посмотри на название. Кто в тексте?', readsilent='🤫 Читай один. Без словаря.',
        comprehension='✅ Верно или неверно?', find='🔎 Найди в тексте.', readagain='🔊 Теперь прочитай вслух. Медленно.',
    ),
    'el': dict(
        look='👀 Κοίτα. 🎧 Άκου.', say='🙋 Πες το.', again='🔁 Άλλη μία φορά. Αργά.',
        match='🔗 Λέξη → εικόνα.', words='📚 {n} λέξεις. Διάβασε τι σημαίνουν.',
        pairs='↔️ Ένωσε τα ζευγάρια.', choose='✍️ Διάλεξε.', didyou='✅ Το κατάλαβες;', rule='🔑 Διάβασε τον κανόνα.',
        read='👀 Διάβασε. 🎧 Άκου.', dialogue='🔁 Διάβασε τον διάλογο με τον δάσκαλο.',
        write='✍️ Γράψε.', speak='🗣️ Πες το δυνατά.', sort='📦 Βάλε κάθε λέξη στο κουτί της.',
        listen='🔊 Άκου. Επανάλαβε μαζί μου.', end='✅ Σήμερα ξέρεις:',
        homework='🏠 Στο σπίτι: {task}', readswap='👥 Διάβασε: A + B. Μετά αλλάξτε.',
        preread='👀 Κοίτα τον τίτλο. Ποιοι είναι στο κείμενο;', readsilent='🤫 Διάβασε μόνος. Χωρίς λεξικό.',
        comprehension='✅ Σωστό ή λάθος;', find='🔎 Βρες το στο κείμενο.', readagain='🔊 Τώρα διάβασέ το δυνατά. Αργά.',
    ),
}

CREDIT = ('<p class="lesson-credit"><small>Pictures: drawn for COSY; '
          'OpenMoji, CC BY-SA 4.0 (openmoji.org).</small></p>')


def e(text):
    return sx.escape(str(text), {'"': '&quot;'})


def ins(text):
    return f'<cosy-instruction>{e(text)}</cosy-instruction>'


def image(src, alt, caption=None):
    cap = f' caption="{e(caption)}"' if caption else ''
    return f'<cosy-image src="{MEDIA}{src}" alt="{e(alt)}"{cap}/>'


# Who speaks, in pictures. A1 does not need a label to decode: a face on the bubble says it.
CLIENT, WAITER = '🤵', '👨🏻‍💼'
JAMES, YOU = '🧑', '🙋'


# A run of underscores is a blank the learner fills in, and it ships as a box in the sentence
# (`<cosy-gap/>`) rather than as an underscore: at A1 the point of the opening exchange is that the
# learner says their own name, job or town in the line, not that they read a gap.
BLANK = re.compile(r'_{4,}')


def gap(answer=None, size=None):
    """An explicit blank, for the rare case where the answer is fixed."""
    attrs = ''
    if answer:
        attrs += f' answer="{e(answer)}"'
    if size:
        attrs += f' size="{int(size)}"'
    return f'<cosy-gap{attrs}/>'


def _with_gaps(line):
    """Escape a line, then put a box where each authored `______` was."""
    return BLANK.sub('<cosy-gap/>', e(line))


def quote(lines, speakers=None):
    """A dialogue is a blockquote of turns. `speakers` swaps the authored `A:`/`B:` labels for the
    two pictures that name the people, so the learner sees who is talking instead of reading a letter.
    Every `______` becomes a box the learner types into.
    """
    if speakers:
        lines = [_speaker_turn(line, speakers) for line in lines]
    return '<cosy-blockquote>' + '\n'.join(_with_gaps(line) for line in lines) + '</cosy-blockquote>'


def _speaker_turn(line, speakers):
    match = re.match(r'^\s*([AB])\s*:\s*', line)
    if not match:
        return line
    return speakers[0 if match.group(1) == 'A' else 1] + ' ' + line[match.end():]


def inp(placeholder, answer=None):
    body = f'<cosy-input-item>{e(answer)}</cosy-input-item>' if answer else ''
    return f'<cosy-input placeholder="{e(placeholder)}">{body}</cosy-input>'


def rec(seconds):
    return f'<cosy-record time="{seconds}"/>'


# ── External media ─────────────────────────────────────────────────────────────
# A lesson may play a video or a track, but only through the platform that publishes it. The deck
# stores a provider and an id, never a media file: the file stays on YouTube/Vimeo/Spotify/
# SoundCloud's servers, they keep the advertising and the analytics, and nothing is downloaded or
# re-hosted. `Deck.xml()` reads the embeds back and writes the Sources block on the last slide, so
# a citation cannot be forgotten.
EMBED_PROVIDERS = ('youtube', 'vimeo', 'spotify', 'soundcloud')
WATCH = {
    'youtube': 'https://www.youtube.com/watch?v={id}',
    'vimeo': 'https://vimeo.com/{id}',
    'spotify': 'https://open.spotify.com/{kind}/{id}',
    'soundcloud': '{url}',
}


def embed(provider, ident, title, by=None, minutes=None, start=None, kind=None, url=None):
    """A video or a track the learner plays inside the lesson.

    provider: youtube | vimeo | spotify | soundcloud.
    ident:    the platform's own id — the 11 characters after `watch?v=` for YouTube, the episode
              or track id for Spotify. SoundCloud has no ids, so pass its share URL as `url`.
    """
    assert provider in EMBED_PROVIDERS, f'unsupported provider: {provider}'
    attrs = [f'provider="{provider}"']
    if provider == 'soundcloud':
        assert url and url.startswith('https://soundcloud.com/'), 'soundcloud needs its share url'
        attrs.append(f'url="{e(url)}"')
    else:
        assert ident and re.fullmatch(r'[A-Za-z0-9_-]{6,64}', ident), f'bad {provider} id: {ident!r}'
        attrs.append(f'id="{ident}"')
    attrs.append(f'title="{e(title)}"')
    if by:
        attrs.append(f'by="{e(by)}"')
    if minutes:
        attrs.append(f'minutes="{int(minutes)}"')
    if start:
        attrs.append(f'start="{int(start)}"')
    if kind:
        assert kind in ('track', 'album', 'playlist', 'episode', 'show'), f'bad kind: {kind}'
        attrs.append(f'kind="{kind}"')
    return f'<cosy-embed {" ".join(attrs)}/>'


def _embeds_in(xml_fragment):
    """Every <cosy-embed> in one slide element, as a dict of its attributes."""
    found = []
    for raw in re.findall(r'<cosy-embed\b[^>]*/>', xml_fragment):
        attrs = dict(re.findall(r'([a-z]+)="([^"]*)"', raw))
        if attrs.get('provider') in EMBED_PROVIDERS:
            found.append(attrs)
    return found


def _sources_block(items):
    rows = []
    for it in items:
        kind = it.get('kind') or 'track'
        href = WATCH[it['provider']].format(id=it.get('id', ''), kind=kind, url=it.get('url', ''))
        attrs = [f'provider="{it["provider"]}"', f'title="{it["title"]}"', f'href="{e(href)}"']
        for key in ('by', 'minutes'):
            if it.get(key):
                attrs.append(f'{key}="{e(it[key])}"')
        rows.append(f'    <cosy-source {" ".join(attrs)}/>')
    return '<cosy-sources>\n' + '\n'.join(rows) + '\n  </cosy-sources>'


def reading(ident, title, lines, source=None):
    """A reading passage. Lines are paragraphs, not sentences: the renderer keeps them apart.

    Deliberately not a blockquote — a blockquote is guessed into bubbles, bullets or a wordlist by
    its shape, and a passage is none of those.
    """
    rows = '\n'.join(f'  <cosy-reading-line>{e(line)}</cosy-reading-line>' for line in lines)
    words = len(' '.join(lines).split())
    src = f' source="{e(source)}"' if source else ''
    return (f'<cosy-reading id="{ident}" title="{e(title)}" words="{words}"{src}>\n{rows}\n</cosy-reading>')


def match(ident, items):
    rows = '\n'.join(
        f'  <cosy-match-item src="{MEDIA}{src}" alt="{e(alt)}" answer="{e(answer)}"/>'
        for src, alt, answer in items
    )
    return f'<cosy-match id="{ident}">\n{rows}\n  </cosy-match>'


TABLE_HINTS = {
    'en': '👆 Drag the word into the gap.',
    'fr': '👆 Fais glisser le mot dans le trou.',
    'it': '👆 Trascina la parola nello spazio.',
    'ru': '👆 Перетащите слово в пропуск.',
    'el': '👆 Σύρε τη λέξη στο κενό.',
}


def with_table(slides, xml, which=0):
    """Put a grammar table on the `which`-th grammar slide of a deck (0 = the first)."""
    seen = -1
    out = []
    for title, stage, elements in slides:
        if stage == 'grammar':
            seen += 1
            if seen == which and xml:
                elements = list(elements) + [xml]
        out.append((title, stage, elements))
    return out


def order(ident, items, hint=None):
    """A word-order task: tap the words of a sentence in order. `items` is [(answer, words)].

    `words` is the chip list, not the answer split on spaces: a French chip is «café ?» with its
    space and a Russian one can be a whole noun, so a split would put a lone «?» in the bank.
    """
    rows = ''.join(
        f'  <cosy-order-item answer="{e(answer)}" words="{e(" | ".join(words))}"/>\n'
        for answer, words in items)
    attrs = f'id="{ident}"'
    if hint:
        attrs += f' hint="{e(hint)}"'
    return f'<cosy-order {attrs}>\n{rows}</cosy-order>'


def table(ident, caption, head, rows, hint=None, bank=True):
    """A grammar table with holes (`('gap', answer)` cells) the learner fills from a chip bank.

    The table is the rule and the holes are the part a beginner has to produce. `bank=False` drops
    the chips so the same table can be used as a recall task on the next slide.
    """
    def cell(spec):
        if isinstance(spec, tuple) and spec and spec[0] == 'gap':
            return f'<cosy-table-cell gap="{e(spec[1])}"/>'
        if isinstance(spec, tuple) and spec and spec[0] == 'head':
            return f'<cosy-table-cell head="true">{e(spec[1])}</cosy-table-cell>'
        return f'<cosy-table-cell>{e(spec)}</cosy-table-cell>'

    head_xml = ''
    if head:
        head_xml = '  <cosy-table-head>\n' + ''.join(
            f'    <cosy-table-cell>{e(h)}</cosy-table-cell>\n' for h in head) + '  </cosy-table-head>\n'
    body = ''.join(
        '  <cosy-table-row>\n' + ''.join(f'    {cell(c)}\n' for c in row) + '  </cosy-table-row>\n'
        for row in rows)
    attrs = f'id="{ident}" caption="{e(caption)}"'
    if hint:
        attrs += f' hint="{e(hint)}"'
    if not bank:
        attrs += ' bank="none"'
    return f'<cosy-table {attrs}>\n{head_xml}{body}</cosy-table>'


def vocab(title, lang, items):
    rows = []
    for item in items:
        attrs = [f'word="{e(item["word"])}"']
        if item.get('icon'):
            attrs.append(f'icon="{MEDIA}{item["icon"]}"')
        attrs.append(f'pos="{e(item.get("pos", "noun"))}"')
        attrs.append(f'cosydictionary="{e(item.get("cosydictionary", ""))}"')
        attrs.append(f'definition="{e(item["definition"])}"')
        if item.get('example'):
            attrs.append(f'example="{e(item["example"])}"')
        if item.get('synonyms'):
            attrs.append(f'synonyms="{e(item["synonyms"])}"')
        rows.append('  <cosy-vocabulary-item ' + ' '.join(attrs) + '/>')
    return (f'<cosy-vocabulary title="{e(title)}" language="{lang}">\n'
            + '\n'.join(rows) + '\n  </cosy-vocabulary>')


def pairs(ident, items):
    rows = '\n'.join(f'  <cosy-pair left="{e(l)}" right="{e(r)}"/>' for l, r in items)
    return f'<cosy-pairs id="{ident}">\n{rows}\n  </cosy-pairs>'


def test(questions):
    out = ['<cosy-test>']
    for question, options, correct in questions:
        out.append('      <cosy-test-question>')
        out.append(f'        <cosy-test-question-text>{e(question)}</cosy-test-question-text>')
        for index, option in enumerate(options):
            flag = ' correct="true"' if index == correct else ''
            out.append(f'        <cosy-test-item{flag}>{e(option)}</cosy-test-item>')
        out.append('      </cosy-test-question>')
    out.append('    </cosy-test>')
    return '\n'.join(out)


def select(options):
    rows = '\n'.join(
        f'  <cosy-select-item-title{(" correct=\"true\"" if correct else "")}>{e(text)}</cosy-select-item-title>'
        for text, correct in options
    )
    return f'<cosy-select>\n{rows}\n  </cosy-select>'


def sort(ident, boxes, items):
    box_rows = '\n'.join(f'  <cosy-sort-box label="{e(l)}" emoji="{m}"/>' for l, m in boxes)
    item_rows = '\n'.join(f'  <cosy-sort-item box="{b}">{e(t)}</cosy-sort-item>' for t, b in items)
    return (f'<cosy-sort id="{ident}">\n{box_rows}\n{item_rows}\n  </cosy-sort>')


def link(slug, lang, label):
    return f'<cosy-link href="{MANUAL.format(lang=lang, slug=slug)}" label="{e(label)}"/>'


def essay(topic):
    return f'<cosy-essay>\n      <cosy-essay-topic>{e(topic)}</cosy-essay-topic>\n    </cosy-essay>'


def bullets(lines):
    return '<ul>\n' + '\n'.join(f'      <li>{line}</li>' for line in lines) + '\n    </ul>'


def para(*lines):
    return '\n'.join(f'<p>{line}</p>' for line in lines)


class Deck:
    """One lesson in one language. Slides are (title, stage, [elements]) triples."""

    def __init__(self, lang, number, slug, title, unit, slides, ids=None):
        self.lang = lang
        self.number = number
        self.slug = slug
        self.title = title
        self.unit = unit
        self.slides = slides
        # Lessons 1 and 2 shipped with short slide ids (`w1l1-s3`); homework assignments and saved
        # answers store those strings, so a rebuild must not renumber them.
        self.ids = ids
        # {slide index: media path} for the wide artwork a lesson shows above its first slide.
        self.banners = {}
        # A homework deck is assigned to the learner instead of being taught: every slide carries
        # `homework="true"`, which is what the classroom's "End lesson & assign homework" collects.
        self.homework = False
        # Homework decks sort by the lesson they follow, not by filename: `elision` would otherwise
        # come before `phonetique` and week 1 would hand out lesson 2's homework first.
        self.homework_order = None

    @property
    def ident(self):
        return f'{self.lang}-a1-{self.number}-{self.slug}'

    def _with_sources(self):
        """Append one Sources block to the last slide, built from every embed in the deck."""
        seen, items = set(), []
        for _, _, elements in self.slides:
            for element in elements:
                for attrs in _embeds_in(element):
                    key = (attrs['provider'], attrs.get('id') or attrs.get('url'))
                    if key in seen:
                        continue
                    seen.add(key)
                    items.append(attrs)
        if not items:
            return self.slides
        slides = list(self.slides)
        title, stage, elements = slides[-1]
        block = _sources_block(items)
        elements = list(elements)
        # The credit line is the last thing on the page; the sources go just above it.
        for i in range(len(elements) - 1, -1, -1):
            if 'lesson-credit' in elements[i]:
                elements.insert(i, block)
                break
        else:
            elements.append(block)
        slides[-1] = (title, stage, elements)
        return slides

    def xml(self):
        order = (f' homework-order="{self.homework_order}"'
                 if self.homework and self.homework_order else '')
        head = (f'<?xml version="1.0" encoding="UTF-8"?>\n'
                f'<cosy-lesson id="{self.ident}" level="A1" language="{self.lang}"{order}\n'
                f'             title="{e(self.title)}" unit="{e(self.unit)}">')
        body = []
        slides = self._with_sources()
        for index, (title, stage, elements) in enumerate(slides, start=1):
            ident = self.ids[index - 1] if self.ids else f'{self.ident}-s{index}'
            banner = self.banners.get(index - 1)
            banner_attr = f' banner="{e(banner)}"' if banner else ''
            homework_attr = ' homework="true"' if self.homework else ''
            body.append(f'  <cosy-slide id="{ident}" title="{e(title)}" stage="{stage}"'
                        f'{banner_attr}{homework_attr}>')
            for element in elements:
                body.append('    ' + element.replace('\n', '\n    '))
            body.append('  </cosy-slide>\n')
        return head + '\n' + '\n'.join(body) + '</cosy-lesson>\n'

    def path(self):
        return os.path.join(REPO, 'lessons', FOLDERS[self.lang], self.ident + '.xml')


def add_board(slides, index, board_id, label, board_pairs, words):
    """Append a matching board to the end of one slide, keeping its title and stage.

    ``words`` is the slide's own word list: a board that introduces a word the lesson did not teach
    is a vocabulary page the learner cannot do, so the build fails instead.
    """
    taught = {row['word'] for row in words}
    missing = [left for left, _ in board_pairs if left not in taught]
    assert not missing, f'{board_id}: not on the word list: {missing}'
    glosses = [right for _, right in board_pairs]
    assert len(set(glosses)) == len(glosses), f'{board_id}: two words share a gloss'
    title, stage, elements = slides[index]
    extra = [ins(label), pairs(board_id, board_pairs)]
    return slides[:index] + [(title, stage, list(elements) + extra)] + slides[index + 1:]


# --- COSYdictionary ---------------------------------------------------------------------------------

_COSYDICTIONARY = None

# A word can have one COSYdictionary record per part of speech, and the first one is not always the sense
# the deck teaches: «cold» is filed as the illness before the temperature. A module that depends on
# the sense names it here rather than guessing from the default `pos`.
_SENSE = {
    ('en', 'cold'): 'adjective',
    # lesson 6 teaches the things, and COSYdictionary files the verb after the noun: without these two the
    # deck reads «film — to record moving pictures with a camera» and «book — to reserve a seat».
    ('en', 'film'): 'noun',
    ('en', 'book'): 'noun',
}


# A dialogue is a blockquote with speaker turns in it (`A: Hello!`), which is how every language
# writes its script, or with a picture speaker (`🤵 Un café, s'il vous plaît.`), which is how lesson 1
# writes its two. A pronunciation blockquote has no turns, so it stays unmarked.
_SPEAKER_TURN = re.compile(r'^\s*[^\W\d_]\s*:', re.M)
_PICTURE_TURN = re.compile(r'^\s*[\U0001F000-\U0001FAFF]', re.M)
DIALOGUE_STAGES = ('input', 'reading-listening')
SPEAKING_STAGES = ('practice', 'freer-practice')
LANGUAGE_BANNERS = ('vocabulary', 'dialogue', 'grammar')
# One lesson can open on its own artwork instead of the generic banner for the kind. Keyed by the
# deck ident, because the same slide kind appears in every lesson.
LESSON_BANNERS = {
    'en-a1-w1-l1-hello-coffee-or-tea': {'warm-up': 'en-a1-w1-l1-hello.jpg'},
    'fr-a1-w1-l1-bonjour-cafe-ou-the': {'warm-up': 'fr-a1-w1-l1-hello.jpg'},
    'it-a1-w1-l1-ciao-caffe-o-te': {'warm-up': 'it-a1-w1-l1-hello.jpg'},
    'ru-a1-w1-l1-zdravstvuyte-kofe-ili-chay': {'warm-up': 'ru-a1-w1-l1-hello.jpg'},
    'el-a1-w1-l1-geia-sou-kafes-i-tsai': {'warm-up': 'el-a1-w1-l1-hello.jpg'},
}
# One slide of one lesson, by 0-based index, when its kind is shared with a neighbour: lesson 1 has two
# `input` word slides (greetings, then the café words) and only the second is about the café.
LESSON_SLIDE_BANNERS = {
    'en-a1-w1-l1-hello-coffee-or-tea': {2: 'en-a1-w1-l1-cafe.jpg'},
    'fr-a1-w1-l1-bonjour-cafe-ou-the': {2: 'fr-a1-w1-l1-cafe.jpg'},
    'it-a1-w1-l1-ciao-caffe-o-te': {2: 'it-a1-w1-l1-cafe.jpg'},
    'el-a1-w1-l1-geia-sou-kafes-i-tsai': {2: 'el-a1-w1-l1-cafe.jpg'},
}
# Stage -> banner kind, for the stages whose name is already the whole story.
STAGE_KINDS = {
    'grammar': 'grammar',
    'pronunciation': 'pronunciation',
    'practice': 'practice',
    'cool-down': 'outro',
    # The passage slide (lesson 3 onward) and a homework deck's last page were the only two stages
    # with no kind, so they were the only slides in the week decks with no banner, though
    # task-reading.jpg and task-outro.jpg were already in the tree.
    'reading': 'reading',
    'wrap-up': 'outro',
}


def section_kind(stage, elements):
    """One banner kind per slide, or '' for a slide that takes none.

    The stage says what the slide is for and the widgets say what it holds, so the rule reads both.
    Order matters, because a slide is only one thing on screen:

    warm-up     the first page of every lesson
    dialogue    the slide that introduces the script
    vocabulary  a word slide with the picture match
    grammar / pronunciation / practice / outro   taken from the stage
    reading     a reading-listening slide that is prose, not a script
    writing     a slide that carries the essay
    speaking    a free-practice slide with a recording task

    The final page is `outro` even though it also holds the essay and the homework note: it is the
    page where the lesson is wrapped up, and one slide can only show one banner.
    """
    body = ' '.join(elements)
    if stage == 'warm-up':
        return 'warm-up'
    if stage in DIALOGUE_STAGES:
        quotes = re.findall(r'<cosy-blockquote>(.*?)</cosy-blockquote>', body, re.S)
        if any(len(_SPEAKER_TURN.findall(q)) >= 2 or len(_PICTURE_TURN.findall(q)) >= 2 for q in quotes):
            return 'dialogue'
    if stage == 'input' and ('cosy-match' in body or 'cosy-pairs' in body):
        return 'vocabulary'
    if stage in STAGE_KINDS:
        return STAGE_KINDS[stage]
    if stage == 'reading-listening':
        return 'reading'
    if '<cosy-essay' in body:
        return 'writing'
    if stage in SPEAKING_STAGES and '<cosy-record' in body:
        return 'speaking'
    return ''


def apply_section_banners(deck):
    """Set a banner on every vocabulary, dialogue, grammar and task slide that has no banner yet.

    Only artwork that is actually in the tree is named: `week1-lesson-content.test.js` fails a deck
    that points at a missing file, so a banner goes live the moment its file is added and the decks
    are rebuilt.
    """
    for index, (_title, stage, elements) in enumerate(deck.slides):
        if index in deck.banners:
            continue
        slide_art = LESSON_SLIDE_BANNERS.get(deck.ident, {}).get(index)
        kind = section_kind(stage, elements)
        if not (slide_art or kind):
            continue
        path = f'{MEDIA}banners/{slide_art}' if slide_art else (lesson_banner_path(deck.ident, kind) or banner_path(deck.lang, kind))
        if os.path.exists(os.path.join(REPO, path)):
            deck.banners[index] = path
    return deck


def banner_path(lang, kind):
    """The language's own artwork when it exists, the English original otherwise.

    Every kind is lettered in the five languages by `localise_banners.py`, so the check is on the
    file rather than on a list: a language that has not been lettered yet keeps the English picture
    instead of pointing at a missing file.
    """
    localised = f'{MEDIA}banners/{lang}-{kind}.jpg'
    if os.path.exists(os.path.join(REPO, localised)):
        return localised
    return f'{MEDIA}banners/task-{kind}.jpg'


def lesson_banner_path(ident, kind):
    """Artwork that replaces a kind's default on one lesson, or '' to keep the default."""
    name = LESSON_BANNERS.get(ident, {}).get(kind)
    return f'{MEDIA}banners/{name}' if name else ''


def _load_cosydictionary():
    """{lang: {word: {id, definition, example}}} from the vocabulary export, loaded once."""
    global _COSYDICTIONARY
    if _COSYDICTIONARY is not None:
        return _COSYDICTIONARY
    _COSYDICTIONARY = {}
    path = os.environ.get('COSYDICTIONARY') or os.path.join(REPO, '..', 'COSYdictionary')
    export = os.path.join(path, 'exports', 'vocabulary.jsonl')
    if not os.path.exists(export):
        return _COSYDICTIONARY
    import ast
    import json
    with open(export, encoding='utf-8') as handle:
        for line in handle:
            try:
                row = json.loads(line)
            except ValueError:
                continue
            lang = row.get('language')
            word = row.get('word')
            if lang not in LANGUAGES or not word:
                continue
            views = row.get('cefr_views')
            if isinstance(views, str):
                try:
                    views = ast.literal_eval(views)
                except (ValueError, SyntaxError):
                    continue
            view = (views or {}).get('A1') or (views or {}).get('A2') or {}
            definitions = view.get('definitions') or []
            if not definitions:
                continue
            # a word can carry one record per part of speech (en:cold:adjective, en:cold:noun);
            # the last one wins, as it always has, unless _SENSE asks for a different one
            bucket = _COSYDICTIONARY.setdefault(lang, {}).setdefault(word, [])
            if not any(item['id'] == row.get('id', '') for item in bucket):
                bucket.append({
                    'id': row.get('id', ''),
                    'definition': definitions[0],
                    'example': (view.get('examples') or [''])[0],
                })
    return _COSYDICTIONARY


_ARTICLES = {
    'fr': ('la ', 'le ', 'les ', 'un ', 'une ', 'des ', 'du ', "l'"),
    'it': ('la ', 'il ', 'lo ', 'i ', 'gli ', 'le ', 'un ', 'uno ', 'una ', 'dei ', 'degli ', "l'"),
    'el': ('ο ', 'η ', 'το ', 'τον ', 'την ', 'ένα ', 'έναν ', 'μία ', 'μια ', 'τα ', 'οι '),
    'en': ('a ', 'an ', 'the '),
}


def _bare(lang, text):
    """The word without the article a deck shows in front of it («la Grèce» -> «Grèce»)."""
    low = text.lower()
    for article in sorted(_ARTICLES.get(lang, ()), key=len, reverse=True):
        if low.startswith(article) and len(low) > len(article):
            return text[len(article):].lstrip()
    return text


def word(lang, text, icon, fallback, example=None, pos='noun', key=None):
    """One vocabulary row. The definition and example come from COSYdictionary when it has the word.

    ``key`` looks up a different headword than the one displayed: COSYdictionary files «regarder la
    télévision» as a phrase, so a deck row «regarder la télé» passes the phrase as its key.
    """
    data = _load_cosydictionary().get(lang, {})
    records = data.get(key or text) or []
    if not records and not key:
        bare = _bare(lang, text)
        records = data.get(bare) or [] if bare != text else []
    wanted = _SENSE.get((lang, text))
    record = next((item for item in records if item['id'].rsplit(':', 1)[-1] == wanted),
                  records[-1] if records else None) if records else None
    if record:
        # the export tags French «chien» as a bare noun; the deck's «nom masculin» is the better
        # label for a learner, so a generic tag never overrides the authored one
        tagged = record['id'].rsplit(':', 1)[-1] if record['id'] else ''
        return {
            'word': text, 'icon': icon,
            'pos': tagged if tagged and tagged != 'noun' else pos,
            'definition': record['definition'],
            'example': record['example'] or example or '',
            'cosydictionary': record['id'],
        }
    return {'word': text, 'icon': icon, 'pos': pos, 'definition': fallback, 'example': example or ''}


# --- Declarative blocks ------------------------------------------------------------------------

def block_element(block, lang):
    """One slide element from a block tuple.

    Lessons 1 and 2 were hand-written XML before the modules existed, and their element order is
    not the order the other lessons use: a quiz can sit before its rule, the menu picture before
    the word list. A block list keeps that order verbatim, so the module states the slide exactly
    as the file did and the builder cannot silently reorder it.
    """
    kind = block[0]
    if kind == 'ins':
        return ins(block[1])
    if kind == 'img':
        return image(block[1], block[2], block[3] if len(block) > 3 else None)
    if kind == 'quote':
        return quote(block[1], block[2] if len(block) > 2 else None)
    if kind == 'inp':
        return inp(block[1], block[2] if len(block) > 2 else None)
    if kind == 'rec':
        return rec(block[1])
    if kind == 'match':
        return match(block[1], block[2])
    if kind == 'vocab':
        return vocab(block[1], lang, block[2])
    if kind == 'pairs':
        return pairs(block[1], block[2])
    if kind == 'test':
        return test(block[1])
    if kind == 'select':
        return select(block[1])
    if kind == 'p':
        return f'<p>{block[1]}</p>'
    if kind == 'ul':
        return bullets(block[1])
    if kind == 'link':
        return link(block[1], lang, block[2])
    if kind == 'essay':
        return essay(block[1])
    if kind == 'sort':
        return sort(block[1], block[2], block[3])
    if kind == 'raw':
        return block[1]
    raise ValueError(f'unknown block {kind!r}')


def check_links(lang, links):
    """Refuse to ship a cosydictionary id the export does not contain.

    Six ids in lesson 1 pointed at records that were never in the export (`en:hello:phrase` and
    five more), so the dictionary could not resolve the word at all. The check is silent when the
    export is absent, because CI builds without it.
    """
    data = _load_cosydictionary().get(lang) or {}
    known = {rec['id'] for bucket in data.values() for rec in bucket}
    if not known:
        return
    dead = {word: ident for word, ident in links.items() if ident and ident not in known}
    if dead:
        raise SystemExit(f'{lang}: cosydictionary id not in the export: {dead}')
