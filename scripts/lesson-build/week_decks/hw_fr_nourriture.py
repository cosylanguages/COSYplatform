"""French A1 · Week 5 homework 2 — la nourriture : du, de la, de l', des.

Follows lesson 18. The lesson gives the partitive article; this deck makes the learner pick the
right form from the gender of the noun, then flip every one of them to «de» in the negative — the
half of the rule that is usually forgotten — and finish by ordering, which is lesson 1's café
dialogue turned into an action.

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-nourriture --write
"""
from week_decks.common import Deck, essay, ins, bullets, para, quote, rec, sort, table, test

LANG = 'fr'

TITLE = 'Semaine 5 · Devoir 2 — la nourriture : du, de la, de l’'
UNIT = 'Semaine 5 — Les vêtements et la nourriture'

PARTITIVE = [
    ('le pain', 'du pain', 'masculin'),
    ('la soupe', 'de la soupe', 'féminin'),
    ('l’eau', 'de l’eau', 'devant une voyelle'),
    ('les légumes', 'des légumes', 'pluriel'),
    ('le riz', 'du riz', 'masculin'),
    ('la salade', 'de la salade', 'féminin'),
]

NEGATIVE = [
    ('je bois du café', 'je ne bois pas de café'),
    ('je mange du pain', 'je ne mange pas de pain'),
    ('elle boit de l’eau', 'elle ne boit pas d’eau'),
    ('nous mangeons des légumes', 'nous ne mangeons pas de légumes'),
]

SLIDES = [
    ('Devoir 2 : la nourriture', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 20 minutes.'),
        para('La leçon 1 t’a donné « un café ou un thé ? ». Aujourd’hui, tu apprends à commander '
             'avec <strong>du, de la, de l’</strong> et <strong>des</strong>.'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. Choisir le partitif selon le genre.',
                 '2. Le tableau : du, de la, de l’, des.',
                 '3. La forme négative : tout devient « de ».',
                 '4. Commander au café.',
                 '5. Tu t’enregistres — c’est ce que tu envoies au professeur.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux répéter chaque étape autant de fois que tu veux.'),
    ]),

    ('1. Masculin, féminin, pluriel', 'grammar', [
        para('Quatre formes, et elles dépendent du nom : <strong>du</strong> (masculin), '
             '<strong>de la</strong> (féminin), <strong>de l’</strong> (voyelle), '
             '<strong>des</strong> (pluriel).'),
        table('fr-hw16-partitive', 'Quatre formes',
              ['Le nom', 'Le partitif', 'Pourquoi'],
              [[noun, ('gap', form), why] for noun, form, why in PARTITIVE],
              hint='👆 Choisis le partitif, puis pose-le dans le trou.'),
        test([('Je voudrais … pain.', ['du', 'de la', 'des'], 0),
              ('Je bois … eau.', ['de l’', 'du', 'des'], 0),
              ('Je mange … légumes.', ['des', 'du', 'de la'], 0)]),
    ]),

    ('2. À la forme négative', 'practice', [
        ins('👀 Règle : à la forme négative, du / de la / de l’ / des deviennent tous « de ».'),
        table('fr-hw16-negative', 'Du positif au négatif',
              ['La phrase', 'À la forme négative'],
              [[positive, ('gap', negative)] for positive, negative in NEGATIVE],
              hint='👆 Choisis la phrase négative, puis pose-la dans le trou.'),
        test([('Je ne bois pas … café.', ['de', 'du', 'le'], 0),
              ('Elle ne mange pas … soupe.', ['de', 'de la', 'la'], 0),
              ('Nous ne mangeons pas … légumes.', ['de', 'des', 'les'], 0)]),
    ]),

    ('3. Au café', 'practice', [
        ins('🗣️ Lis à voix haute : chaque phrase est une commande.'),
        quote(['Bonjour. Je voudrais un café, s’il vous plaît.',
               'Et un sandwich au fromage.',
               'Je voudrais de l’eau, s’il vous plaît.',
               'L’addition, s’il vous plaît.',
               'Par carte, s’il vous plaît.']),
        rec(75),
        ins('📦 Puis le tri : à manger ou à boire ?'),
        sort('fr-hw16-sort', [('à manger', '🍽️'), ('à boire', '🥛')],
             [('du pain', 0), ('de la soupe', 0), ('un sandwich', 0), ('du fromage', 0),
              ('de l’eau', 1), ('du café', 1), ('du thé', 1), ('du lait', 1)]),
    ]),

    ('4. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis tes repas en trois phrases.'),
        test([('Je voudrais … soupe.', ['de la', 'du', 'des'], 0),
              ('Je ne bois pas … thé.', ['de', 'du', 'le'], 0),
              ('Je voudrais … légumes.', ['des', 'du', 'de la'], 0),
              ('… l’addition, s’il vous plaît.', ['L’addition', 'Le addition', 'Les additions'], 0)]),
        essay('Écris trois phrases : ce que tu manges au petit déjeuner, ce que tu ne bois pas, et '
              'une commande au café. Exemple : « Au petit déjeuner, je mange du pain et du fromage. '
              'Je ne bois pas de thé. Je voudrais un café, s’il vous plaît. »'),
    ]),

    ('5. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['du (masculin), de la (féminin), de l’ (voyelle), des (pluriel) ;',
                 'à la forme négative, tout devient <strong>de</strong> : je ne bois pas de café ;',
                 '<strong>je voudrais</strong> + <strong>s’il vous plaît</strong> pour commander ;',
                 'et la boucle est fermée : « un café ou un thé ? » est maintenant une commande.']),
        para('Tu as fini les cinq leçons de la séquence. La suite : le passé — « hier, j’ai mangé '
             'au restaurant ».'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w5-hw', 'nourriture-partitifs-et-negation', TITLE, UNIT, SLIDES)
    deck.homework = True
    deck.homework_order = 2
    return deck
