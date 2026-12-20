"""French A1 · Week 4 homework 3 — les saisons, les mois et une date.

Follows lesson 15. The lesson teaches «au printemps» against «en été»; this deck drills that one
irregularity, then the twelve months in order, then the date of a birthday — «le 3 mai», day before
month, which is where the numbers of lesson 4 come back.

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-saisons --write
"""
from week_decks.common import Deck, essay, ins, bullets, para, quote, rec, sort, table, test

LANG = 'fr'

TITLE = 'Semaine 4 · Devoir 3 — les saisons et les mois'
UNIT = 'Semaine 4 — Le temps et les saisons'

SEASONS = [
    ('mars, avril, mai', 'le printemps', 'au printemps'),
    ('juin, juillet, août', 'l’été', 'en été'),
    ('septembre, octobre, novembre', 'l’automne', 'en automne'),
    ('décembre, janvier, février', 'l’hiver', 'en hiver'),
]

MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin',
          'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

DATES = [
    ('le premier mois', 'janvier', '1'),
    ('le troisième mois', 'mars', '3'),
    ('le sixième mois', 'juin', '6'),
    ('le neuvième mois', 'septembre', '9'),
    ('le douzième mois', 'décembre', '12'),
]

SLIDES = [
    ('Devoir 3 : les saisons et les mois', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 25 minutes.'),
        para('Les nombres et les jours sont déjà là. Ce devoir ajoute les saisons, les mois et une '
             'date : <strong>mon anniversaire est le 3 mai</strong>.'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. Quatre saisons, quatre prépositions — dont une irrégulière.',
                 '2. Les douze mois, dans l’ordre.',
                 '3. Le tri : le mois ou la date ?',
                 '4. Le tableau : la date de ton anniversaire.',
                 '5. Tu t’enregistres — c’est ce que tu envoies au professeur.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux répéter chaque étape autant de fois que tu veux.'),
    ]),

    ('1. Au printemps, mais en été', 'grammar', [
        para('Trois saisons prennent <strong>en</strong> sans article. Une seule prend l’article : '
             '<strong>au printemps</strong>. C’est la seule irrégularité de la leçon.'),
        table('fr-hw13-seasons', 'Les quatre saisons',
              ['Les mois', 'La saison', 'Quand'],
              [[months, ('gap', season), when] for months, season, when in SEASONS],
              hint='👆 Choisis la saison, puis pose-la dans le trou.'),
        test([('… printemps, il y a des fleurs.', ['Au', 'En', 'À'], 0),
              ('… automne, il pleut.', ['En', 'Au', 'À'], 0),
              ('Mon anniversaire est … mai.', ['en', 'au', 'le'], 0)]),
    ]),

    ('2. Les douze mois', 'practice', [
        ins('🗣️ Lis les douze mois à voix haute, puis redis-les sans regarder.'),
        quote(['janvier, février, mars, avril, mai, juin,',
               'juillet, août, septembre, octobre, novembre, décembre']),
        ins('✍️ Maintenant, complète : les mois qui manquent.'),
        table('fr-hw13-months', 'Les mois, dans l’ordre',
              ['Le mois', 'En mots'],
              [('le premier mois', ('gap', 'janvier')),
               ('le troisième mois', ('gap', 'mars')),
               ('le sixième mois', ('gap', 'juin')),
               ('le neuvième mois', ('gap', 'septembre')),
               ('le douzième mois', ('gap', 'décembre'))],
              hint='👆 Choisis le mois, puis pose-le dans le trou.'),
        para('Les mois ne prennent <strong>pas</strong> de majuscule en français : janvier, juin.'),
    ]),

    ('3. Le mois ou la date ?', 'practice', [
        ins('📦 Deux cases. Lis la phrase, puis choisis : le mois entier ou un jour précis ?'),
        sort('fr-hw13-sort', [('le mois', '📅'), ('la date', '🔢')],
             [('mon anniversaire est en mai', 0), ('mon anniversaire est le 3 mai', 1),
              ('nous sommes en décembre', 0), ('nous sommes le 20 décembre', 1),
              ('les vacances sont en juillet', 0), ('le rendez-vous est le 12 juillet', 1)]),
        ins('👀 Puis le tableau : mets la date dans l’ordre français — le jour avant le mois.'),
        table('fr-hw13-dates', 'Une date, jour avant mois',
              ['En chiffres', 'En mots'],
              [('3/5', ('gap', 'le trois mai')),
               ('20/12', ('gap', 'le vingt décembre')),
               ('1/1', ('gap', 'le premier janvier'))],
              hint='👆 Choisis la date, puis pose-la dans le trou.'),
    ]),

    ('4. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis ton année en trois phrases.'),
        test([('… printemps, il fait doux.', ['Au', 'En', 'À'], 0),
              ('… été, je nage.', ['En', 'Au', 'À'], 0),
              ('Mon anniversaire est … 3 mai.', ['le', 'en', 'au'], 0),
              ('Le neuvième mois, c’est … .', ['septembre', 'octobre', 'août'], 0)]),
        essay('Écris trois phrases : ta saison préférée, ce que tu fais en été, et la date de ton '
              'anniversaire. Exemple : « Ma saison préférée, c’est l’automne. En été, je nage. '
              'Mon anniversaire est le 3 mai. »'),
    ]),

    ('5. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['<strong>au printemps</strong>, mais <strong>en été</strong>, <strong>en automne</strong>, '
                 '<strong>en hiver</strong> ;',
                 'les douze mois, et le mois en minuscule ;',
                 '<strong>en mai</strong> = le mois ; <strong>le 3 mai</strong> = la date, jour avant mois ;',
                 'les nombres ordinaux : le sixième mois, c’est juin.']),
        para('Prochaine étape : le temps qu’il fait — « il fait froid », « il pleut ».'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w4-hw', 'saisons-mois-et-date', TITLE, UNIT, SLIDES)
    deck.homework = True
    deck.homework_order = 3
    return deck
