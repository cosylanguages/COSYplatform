"""French A1 · Week 1 homework 4 — les nombres : prix, âge, téléphone.

The fourth homework deck, and the one that follows lesson 4: the numbers 0–9 are in the lesson, and
this deck puts them to work on the three things an A1 learner uses them for — a price, an age, a
phone number. Every word comes from the lesson; the sums board is the same eight additions.

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-nombres --write
"""
from week_decks.common import Deck, essay, ins, bullets, para, quote, rec, sort, table, test

LANG = 'fr'

TITLE = 'Semaine 1 · Devoir 4 — les nombres : prix, âge, téléphone'
UNIT = 'Semaine 1 — Premier contact'

SUMS = [
    ('un + un', 'deux', '2'),
    ('un + deux', 'trois', '3'),
    ('deux + deux', 'quatre', '4'),
    ('deux + trois', 'cinq', '5'),
    ('trois + trois', 'six', '6'),
    ('trois + quatre', 'sept', '7'),
    ('quatre + quatre', 'huit', '8'),
    ('quatre + cinq', 'neuf', '9'),
]

PRON = [
    ('deux', '[dø]', 'un son rond, la bouche avancée'),
    ('trois', '[tʁwa]', 'le r est doux, pas roulé'),
    ('six', '[sis]', 'le x se prononce [s]'),
    ('huit', '[ɥit]', 'le h ne s’entend pas'),
]

SLIDES = [
    ('Devoir 4 : huit additions et trois usages', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 20 minutes.'),
        para('Les nombres de la leçon vont de <strong>zéro</strong> à <strong>neuf</strong>. '
             'Tu vas les lire, les additionner, puis les utiliser pour un <strong>prix</strong>, '
             'un <strong>âge</strong> et un <strong>numéro de téléphone</strong>.'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. Lire les nombres à voix haute.',
                 '2. Huit additions écrites en mots.',
                 '3. Le tableau à trous : la prononciation.',
                 '4. Un prix, un âge, un numéro.',
                 '5. Tu t’enregistres — c’est ce que tu envoies au professeur.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux répéter chaque étape autant de fois que tu veux. Rien n’est chronométré.'),
    ]),

    ('1. Les nombres de zéro à neuf', 'grammar', [
        quote(['zéro · un · deux · trois · quatre',
               'cinq · six · sept · huit · neuf']),
        para('On dit <strong>un café</strong>, <strong>deux cafés</strong> : le nom prend un '
             '<strong>-s</strong> au pluriel. <em>Un</em> devient <em>une</em> devant un nom féminin : '
             '<em>une tasse</em>.'),
        para('Devant un prix ou un âge, le nombre ne change pas : <em>trois euros</em>, <em>dix ans</em>.'),
        test([('On dit …', ['deux cafés', 'deux café', 'deux cafées'], 0),
              ('On dit …', ['une tasse', 'un tasse', 'unes tasse'], 0),
              ('« 7 » s’écrit …', ['sept', 'set', 'septte'], 0)]),
    ]),

    ('2. Huit additions', 'practice', [
        ins('➕ Lis chaque addition en mots, puis trouve le résultat.'),
        sort('fr-hw4-sort', [('petit (0–4)', '🔵'), ('grand (5–9)', '🟠')],
             [('zéro', 0), ('deux', 0), ('quatre', 0), ('cinq', 1), ('sept', 1), ('neuf', 1)]),
        table('fr-hw4-table', 'Huit additions, huit résultats',
              ['Addition', 'Résultat', 'Chiffre'],
              [[left, ('gap', right), digit] for left, right, digit in SUMS],
              hint='👆 Choisis le résultat, puis pose-le dans le trou.'),
        ins('👀 Maintenant la prononciation : quatre mots, quatre pièges.'),
        table('fr-hw4-pron', 'Quatre mots à écouter',
              ['Mot', 'Prononciation', 'Attention'],
              [[word, ('gap', ipa), why] for word, ipa, why in PRON],
              hint='👆 Choisis la prononciation, puis pose-la dans le trou.'),
    ]),

    ('3. Un prix, un âge, un numéro', 'practice', [
        ins('💶 Lis à voix haute : chaque phrase utilise un nombre de la leçon.'),
        quote(['— Combien ça coûte ? — Quatre euros, s’il vous plaît.',
               '— Quel âge as-tu ? — J’ai huit ans.',
               '— Ton numéro de téléphone ? — Zéro six, un deux, trois quatre, cinq six.',
               '— Deux cafés, s’il vous plaît. — Voilà.']),
        para('Au téléphone, on dit les chiffres <strong>un par un</strong>, et on les groupe deux par deux.'),
        test([('— Combien ça coûte ? — … euros.', ['Quatre', 'Quatrième', 'Quatre de'], 0),
              ('— Quel âge as-tu ? — J’ai … ans.', ['huit', 'huitième', 'huit de'], 0),
              ('Au téléphone, on dit les chiffres …', ['un par un', 'en un seul mot', 'en anglais'], 0)]),
        rec(60),
    ]),

    ('4. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis trois phrases à écrire.'),
        test([('« 5 » s’écrit …', ['cinq', 'sinq', 'cinc'], 0),
              ('« deux + trois » font …', ['cinq', 'six', 'quatre'], 0),
              ('Dans « six », le x se prononce …', ['[s]', '[ks]', 'rien'], 0),
              ('« 2 cafés » : on écrit …', ['deux cafés', 'deux café', 'deux cafées'], 0)]),
        essay('Écris trois phrases avec un nombre : un prix, un âge et un numéro de téléphone. '
              'Exemple : « Le café coûte deux euros. J’ai huit ans. »'),
    ]),

    ('5. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['les nombres <strong>zéro → neuf</strong> à l’écrit et à l’oral ;',
                 'lire une addition en mots : <em>trois + quatre = sept</em> ;',
                 'un prix (<em>quatre euros</em>), un âge (<em>huit ans</em>), un numéro dit chiffre par chiffre ;',
                 'la prononciation : <em>deux</em> [dø], <em>six</em> [sis], <em>huit</em> [ɥit].']),
        para('Prochaine étape : les adjectifs de la leçon 5 — grand, petit, beau, cher.'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w1-hw', 'nombres-prix-age', TITLE, UNIT, SLIDES)
    deck.homework = True
    deck.homework_order = 4
    return deck
