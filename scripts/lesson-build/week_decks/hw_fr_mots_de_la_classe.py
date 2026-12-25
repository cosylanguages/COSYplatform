"""French A1 · Week 1 homework — the four verbs of the classroom.

The vocabulary page of lesson 1's homework, and the first page of the week: écouter, lire, écrire,
parler (the phonetics page follows it). They are the four instructions every later page is written in, so a learner who has
them can read the course instead of guessing from the picture. Written for a learner alone at home:
every instruction says what to do, the self-checks carry the answer, and the recording is the hand-in.

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-mots-de-la-classe --write
"""
from week_decks.common import Deck, essay, ins, bullets, match, pairs, para, quote, rec, table, test, vocab

LANG = 'fr'

TITLE = 'Semaine 1 · Devoir — Les quatre mots de la classe'
UNIT = 'Semaine 1 — Premier contact'

# word, part of speech, definition, example, what the body part is for, COSYdictionary id
WORDS = [
    ('écouter', 'verbe', 'entendre et faire attention aux sons', 'Écoutez la question.', 'les oreilles',
     'fr:ecouter:verb'),
    ('lire', 'verbe', 'regarder des mots écrits et les comprendre', 'Je lis le menu.', 'les yeux',
     'fr:lire:verb'),
    ('écrire', 'verbe', 'faire des lettres avec un crayon ou un clavier', 'J’écris mon nom.', 'la main',
     'fr:ecrire:verb'),
    ('parler', 'verbe', 'dire des mots avec la bouche', 'Je parle français.', 'la bouche',
     'fr:parler:verb'),
]

# The four pictures are one set: `listen.png`, `read.png`, `write.png`, `speak.png`.
PICTURES = {
    'écouter': ('skills/listen.png', '1'),
    'lire': ('skills/read.png', '2'),
    'écrire': ('skills/write.png', '3'),
    'parler': ('skills/speak.png', '4'),
}

# infinitive -> the imperative the course itself uses (vous), and what it is said about
IMPERATIVE = [
    ('écouter', 'Écoutez', 'la question'),
    ('lire', 'Lisez', 'le menu'),
    ('écrire', 'Écrivez', 'votre nom'),
    ('parler', 'Parlez', 'français'),
]

SLIDES = [
    ('Devoir : les quatre verbes du cours', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 10 minutes.'),
        para('Sur chaque page du cours, quatre consignes reviennent : <strong>écoute</strong>, '
             '<strong>lis</strong>, <strong>écris</strong>, <strong>parle</strong>. '
             'Si tu comprends ces quatre verbes, tu sais toujours ce que le professeur attend de toi.'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. Quatre images, quatre verbes.',
                 '2. Le verbe et la partie du corps.',
                 '3. Les quatre consignes du cours, à l’impératif.',
                 '4. Tu écoutes, tu répètes, tu t’enregistres.',
                 '5. Tu écris quatre phrases.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux recommencer chaque étape autant de fois que tu veux. Rien n’est chronométré.'),
    ]),

    ('1. Quatre images, quatre verbes', 'input', [
        ins('🔗 Image → mot. Clique un mot, puis l’image.'),
        match('fr-hw1-classe-match', [
            (PICTURES[word][0], PICTURES[word][1], word) for word, *_ in WORDS
        ]),
        ins('📖 Quatre verbes, quatre gestes.'),
        vocab('Les quatre verbes de la classe', LANG, [
            {'word': word, 'pos': pos, 'definition': definition, 'example': example, 'cosydictionary': ident}
            for word, pos, definition, example, _, ident in WORDS
        ]),
        ins('↔️ Le verbe et ce qu’on utilise.'),
        pairs('fr-hw1-classe-pairs', [(word, body) for word, _, _, _, body, _ in WORDS]),
    ]),

    ('2. Les quatre consignes du cours', 'practice', [
        para('En classe, le professeur ne dit pas « écouter » : il dit <strong>« Écoutez »</strong>. '
             'C’est l’impératif, et c’est la forme que tu lis sur les pages du cours.'),
        ins('👀 Remets l’impératif dans chaque trou.'),
        table('fr-hw1-classe-table', 'De l’infinitif à la consigne',
              ['Le verbe', 'À l’impératif (vous)', 'Avec…'],
              [[word, ('gap', form), rest] for word, form, rest in IMPERATIVE],
              hint='👆 Choisis la forme, puis pose-la dans le trou.'),
        ins('✅ Trois questions.'),
        test([('Le professeur dit « Lisez le menu ». Tu …',
               ['regardes des mots écrits', 'parles', 'écoutes'], 0),
              ('« Parlez français » veut dire …',
               ['tu utilises la bouche', 'tu utilises les yeux', 'tu utilises les oreilles'], 0),
              ('Pour écrire, tu utilises …', ['la main', 'les oreilles', 'les yeux'], 0)]),
    ]),

    ('3. Écoute, répète, enregistre', 'pronunciation', [
        ins('🎧 Dis chaque verbe trois fois, lentement, puis à vitesse normale.'),
        quote(['écouter [ekute]', 'lire [liʁ]', 'écrire [ekʁiʁ]', 'parler [paʁle]']),
        # All four verbs end in -er or -re, and the final e is silent in each: [ekute], not « écoutez-r ».
        para('Les quatre verbes finissent par <strong>-er</strong> ou <strong>-re</strong> : le '
             '<strong>e</strong> final ne s’entend pas. <em>écouter</em> [ekute], pas « écoutez-r ».'),
        rec(30),
        ins('🔁 Réécoute-toi : entends-tu les quatre verbes séparément ?'),
    ]),

    ('4. À toi : lis les consignes à voix haute', 'practice', [
        ins('🗣️ Lis les quatre consignes du cours. Ce sont celles que tu verras toute l’année.'),
        quote(['Écoutez la question.', 'Lisez le menu.', 'Écrivez votre nom.', 'Parlez français.']),
        para('Quatre phrases, quatre verbes : <strong>écoutez</strong>, <strong>lisez</strong>, '
             '<strong>écrivez</strong>, <strong>parlez</strong>.'),
        rec(45),
        ins('📤 C’est cet enregistrement que tu envoies au professeur.'),
    ]),

    ('5. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis quatre phrases à écrire.'),
        test([('Tu entends des mots : tu …', ['écoutes', 'lis', 'écris'], 0),
              ('Tu regardes des mots écrits : tu …', ['lis', 'parles', 'écoutes'], 0),
              ('Tu fais des lettres avec un crayon : tu …', ['écris', 'parles', 'écoutes'], 0),
              ('« Écrivez votre nom » : tu prends …', ['la main', 'les oreilles', 'la bouche'], 0)]),
        # The topic is plain text: `essay()` escapes it, so markup here would print as tags.
        essay('Écris quatre phrases : une avec « écouter », une avec « lire », '
              'une avec « écrire », une avec « parler ». '
              'Exemple : « J’écoute le professeur. Je lis le menu. J’écris mon nom. Je parle français. »'),
    ]),

    ('6. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['<strong>écouter</strong> — les oreilles : <em>Écoutez la question.</em>',
                 '<strong>lire</strong> — les yeux : <em>Lisez le menu.</em>',
                 '<strong>écrire</strong> — la main : <em>Écrivez votre nom.</em>',
                 '<strong>parler</strong> — la bouche : <em>Parlez français.</em>']),
        para('Ces quatre mots sont la consigne de toutes les pages du cours : si tu les reconnais, '
             'tu sais toujours quoi faire.'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w1-hw', 'mots-de-la-classe', TITLE, UNIT, SLIDES)
    deck.homework = True
    # Lesson 1's homework has two pages; both follow lesson 1, and the roadmap tie-breaks on the id,
    # so `mots-de-la-classe` comes before `phonetique-ou-u` (m before p).
    deck.homework_order = 1
    return deck
