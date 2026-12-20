"""French A1 · Week 4 homework 4 — le temps : « il fait » ou « il pleut » ?

Follows lesson 16. The lesson's trap is «il fait froid» against «il pleut»: an adjective takes
«il fait», a rain or snow verb takes nothing. This deck makes the learner choose, then adds the noun
form «il y a du vent», then puts the weather back into the seasons of lesson 15.

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-meteo --write
"""
from week_decks.common import Deck, essay, ins, bullets, para, quote, rec, sort, table, test

LANG = 'fr'

TITLE = 'Semaine 4 · Devoir 4 — le temps : il fait ou il pleut ?'
UNIT = 'Semaine 4 — Le temps et les saisons'

FORM = [
    ('froid', 'il fait froid', 'un adjectif'),
    ('chaud', 'il fait chaud', 'un adjectif'),
    ('beau', 'il fait beau', 'un adjectif'),
    ('mauvais', 'il fait mauvais', 'un adjectif'),
    ('la pluie', 'il pleut', 'un verbe'),
    ('la neige', 'il neige', 'un verbe'),
]

NOUNS = [
    ('le vent', 'il y a du vent'),
    ('le soleil', 'il y a du soleil'),
    ('le brouillard', 'il y a du brouillard'),
]

SEASON_WEATHER = [
    ('le printemps', 'il fait doux et il y a des fleurs'),
    ('l’été', 'il fait chaud et il y a du soleil'),
    ('l’automne', 'il pleut et il y a du vent'),
    ('l’hiver', 'il fait froid et il neige'),
]

SLIDES = [
    ('Devoir 4 : le temps qu’il fait', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 20 minutes.'),
        para('Tu connais déjà «il y a» (leçon 6), «il fait» (leçon 9) et les saisons (leçon 15). '
             'Ce devoir relie les trois : <strong>en hiver, il fait froid et il neige</strong>.'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. Un adjectif ou un verbe ?',
                 '2. Le tableau : « il fait » ou « il pleut » ?',
                 '3. « Il y a du » + nom.',
                 '4. Les saisons et le temps.',
                 '5. Tu t’enregistres — c’est ce que tu envoies au professeur.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux répéter chaque étape autant de fois que tu veux.'),
    ]),

    ('1. Un adjectif ou un verbe ?', 'grammar', [
        para('Deux familles. Avec un <strong>adjectif</strong>, on dit <strong>il fait</strong> : '
             'il fait froid. Avec <strong>la pluie</strong> et <strong>la neige</strong>, le verbe '
             'suffit : <strong>il pleut</strong>, <strong>il neige</strong>. On ne dit jamais '
             '« il fait pluie ».'),
        ins('📦 Deux cases. Lis le mot, puis choisis sa famille.'),
        sort('fr-hw14-sort', [('adjectif → il fait', '🌡️'), ('verbe → il pleut', '🌧️')],
             [('froid', 0), ('la pluie', 1), ('chaud', 0), ('la neige', 1), ('beau', 0),
              ('mauvais', 0)]),
        table('fr-hw14-form', 'Du mot à la phrase',
              ['Le mot', 'La phrase', 'La famille'],
              [[w, ('gap', phrase), kind] for w, phrase, kind in FORM],
              hint='👆 Choisis la phrase, puis pose-la dans le trou.'),
    ]),

    ('2. Il y a du vent', 'practice', [
        ins('👀 Pour un nom, on utilise « il y a du ». Mets la forme dans le trou.'),
        table('fr-hw14-nouns', 'Il y a + du + nom',
              ['Le nom', 'La phrase'],
              [[noun, ('gap', phrase)] for noun, phrase in NOUNS],
              hint='👆 Choisis la phrase, puis pose-la dans le trou.'),
        test([('Il y a … vent.', ['du', 'de la', 'des'], 0),
              ('Il y a … soleil.', ['du', 'de la', 'le'], 0),
              ('… neige.', ['Il', 'Elle', 'On'], 0),
              ('… froid.', ['Il fait', 'Il est', 'C’est'], 0)]),
    ]),

    ('3. Les saisons et le temps', 'practice', [
        ins('🗣️ Lis à voix haute : chaque phrase réutilise une saison et le temps.'),
        quote(['Au printemps, il fait doux et il y a des fleurs.',
               'En été, il fait chaud et il y a du soleil.',
               'En automne, il pleut et il y a du vent.',
               'En hiver, il fait froid et il neige.']),
        rec(75),
        ins('✍️ Puis complète le tableau.'),
        table('fr-hw14-seasons', 'Quel temps dans chaque saison ?',
              ['La saison', 'Le temps'],
              [[season, ('gap', weather)] for season, weather in SEASON_WEATHER],
              hint='👆 Choisis le temps, puis pose-le dans le trou.'),
    ]),

    ('4. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis le temps d’aujourd’hui en trois phrases.'),
        test([('… pleut.', ['Il', 'Elle', 'On'], 0),
              ('… mauvais.', ['Il fait', 'Il est', 'C’est'], 0),
              ('Il y a … brouillard.', ['du', 'de la', 'des'], 0),
              ('En hiver, il … et il neige.', ['fait froid', 'est froid', 'a froid'], 0)]),
        essay('Écris trois phrases : le temps d’aujourd’hui, le temps en été, et ce que tu fais '
              'quand il pleut. Exemple : « Aujourd’hui, il pleut et il y a du vent. En été, il fait '
              'chaud. Quand il pleut, je reste à la maison. »'),
    ]),

    ('5. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['<strong>il fait</strong> + adjectif : il fait froid, il fait beau ;',
                 '<strong>il pleut</strong> et <strong>il neige</strong> : le verbe seul, jamais '
                 '« il fait pluie » ;',
                 '<strong>il y a du</strong> + nom : il y a du vent, il y a du soleil ;',
                 'les saisons : en hiver, il fait froid et il neige.']),
        para('Prochaine étape : les vêtements — « je porte un manteau quand il fait froid ».'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w4-hw', 'meteo-il-fait-ou-il-pleut', TITLE, UNIT, SLIDES)
    deck.homework = True
    deck.homework_order = 4
    return deck
