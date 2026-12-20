"""French A1 · Week 4 homework 1 — l'heure : lire, écrire, dire quand.

Follows lesson 13 (week 4, « Quelle heure est-il ? »). The lesson teaches the clock; this deck makes the
learner read a time from a written number, say it in words, and then use it in the sentence they already
know from the routine — « je me lève à sept heures ».

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-heure --write
"""
from week_decks.common import Deck, essay, ins, bullets, para, quote, rec, sort, table, test

LANG = 'fr'

TITLE = 'Semaine 4 · Devoir 1 — l’heure : sept heures et demie'
UNIT = 'Semaine 4 — Le temps et les saisons'

READING = [
    ('7 h 00', 'sept heures', 'la forme simple'),
    ('7 h 15', 'sept heures et quart', 'un quart d’heure après'),
    ('7 h 30', 'sept heures et demie', 'une demi-heure après'),
    ('7 h 45', 'huit heures moins le quart', 'un quart avant l’heure suivante'),
    ('8 h 00', 'huit heures', 'l’heure suivante'),
    ('12 h 00', 'midi', 'pas « douze heures »'),
    ('00 h 00', 'minuit', 'pas « zéro heure »'),
]

SPOKEN = [
    ('je me réveille', 'sept heures', 'le réveil sonne'),
    ('je prends le petit-déjeuner', 'sept heures et demie', 'avant de partir'),
    ('je vais au travail', 'huit heures', 'le matin'),
    ('je déjeune', 'midi', 'à midi pile'),
    ('je rentre à la maison', 'six heures', 'du soir'),
    ('je me couche', 'onze heures', 'le soir'),
]

SLIDES = [
    ('Devoir 1 : lire l’heure', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 20 minutes.'),
        para('Tu connais déjà les nombres et les verbes de la routine. Ce devoir les relie : '
             '<strong>il est sept heures</strong>, et <strong>je me lève à sept heures</strong>.'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. Les trois formes : heures, et quart, et demie, moins le quart.',
                 '2. Un tri : avant ou après la demi-heure ?',
                 '3. Le tableau à trous : sept heures à lire.',
                 '4. L’heure dans ta journée.',
                 '5. Tu t’enregistres — c’est ce que tu envoies au professeur.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux répéter chaque étape autant de fois que tu veux. Rien n’est chronométré.'),
    ]),

    ('1. Trois formes, deux directions', 'grammar', [
        para('Jusqu’à la demi-heure, on <strong>ajoute</strong> : <em>sept heures et quart</em>, '
             '<em>sept heures et demie</em>.'),
        para('Après la demi-heure, on <strong>retire</strong> de l’heure suivante : '
             '<em>huit heures moins le quart</em>, <em>huit heures moins dix</em>.'),
        para('<strong>Midi</strong> et <strong>minuit</strong> ne prennent pas de nombre : '
             'on ne dit pas « douze heures » pour midi.'),
        test([('7 h 45 = …', ['huit heures moins le quart', 'sept heures moins le quart', 'huit heures et quart'], 0),
              ('12 h 00 = …', ['midi', 'douze heures', 'zéro heure'], 0),
              ('8 h 50 = …', ['neuf heures moins dix', 'huit heures moins dix', 'neuf heures et dix'], 0)]),
    ]),

    ('2. Un tri : avant ou après la demi-heure ?', 'practice', [
        ins('📦 Deux cases. Lis l’heure écrite, puis choisis.'),
        sort('fr-hw11-sort', [('avant la demie', '🔵'), ('après la demie', '🟠')],
             [('7 h 10', 0), ('7 h 20', 0), ('7 h 30', 0),
              ('7 h 40', 1), ('7 h 50', 1), ('8 h 55', 1)]),
        ins('👀 Maintenant le tableau : remets chaque heure en mots.'),
        table('fr-hw11-table', 'Sept heures à lire',
              ['Écrite', 'En mots', 'Pourquoi'],
              [[clock, ('gap', said), why] for clock, said, why in READING],
              hint='👆 Choisis les mots, puis pose-les dans le trou.'),
    ]),

    ('3. L’heure dans ta journée', 'practice', [
        ins('🗣️ Lis à voix haute. Chaque phrase réutilise un verbe de la routine.'),
        quote(['Je me réveille à sept heures.',
               'Je prends le petit-déjeuner à sept heures et demie.',
               'Je vais au travail à huit heures.',
               'Je déjeune à midi.',
               'Je rentre à la maison à six heures du soir.',
               'Je me couche à onze heures.']),
        table('fr-hw11-day', 'Ma journée, avec l’heure',
              ['Action', 'Heure', 'Quand'],
              [[action, ('gap', hour), when] for action, hour, when in SPOKEN],
              hint='👆 Choisis l’heure, puis pose-la dans le trou.'),
        para('Devant une heure, on dit <strong>à</strong> : <em>à sept heures</em>. '
             'Pour préciser : <em>du matin</em>, <em>de l’après-midi</em>, <em>du soir</em>.'),
        rec(75),
    ]),

    ('4. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis ta journée avec trois heures.'),
        test([('On dit …', ['Il est sept heures et demie.', 'Il est sept heures et demi.', 'Il est sept et demie heures.'], 0),
              ('« 12 h 00 » se dit …', ['midi', 'douze heures', 'midi heures'], 0),
              ('Je me lève … sept heures.', ['à', 'en', 'dans'], 0),
              ('« 9 h 45 » se dit …', ['dix heures moins le quart', 'neuf heures et quart', 'neuf heures moins le quart'], 0)]),
        essay('Écris trois phrases avec trois heures différentes : une le matin, une à midi, '
              'une le soir. Exemple : « Je me lève à sept heures. Je déjeune à midi. Je me couche à onze heures. »'),
    ]),

    ('5. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['lire l’heure : <em>sept heures</em>, <em>et quart</em>, <em>et demie</em>, '
                 '<em>moins le quart</em> ;',
                 'après la demie, on retire de l’heure suivante : <em>huit heures moins le quart</em> ;',
                 '<strong>midi</strong> et <strong>minuit</strong> n’ont pas de nombre ;',
                 'dire quand : <strong>à</strong> sept heures, <strong>du</strong> matin, '
                 '<strong>du</strong> soir.']),
        para('Prochaine étape : les jours de la semaine — et « je travaille le lundi ».'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w4-hw', 'heure-lire-et-dire', TITLE, UNIT, SLIDES)
    deck.homework = True
    deck.homework_order = 1
    return deck
