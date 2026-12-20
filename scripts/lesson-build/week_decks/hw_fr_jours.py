"""French A1 · Week 4 homework 2 — les jours : « le lundi » ou « lundi » ?

Follows lesson 14. The lesson gives the days and the article; this deck makes the learner choose the
article from the meaning — habit or one time — and then place the days in order, which is the ordinal
work of lesson 4 applied to the week.

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-jours --write
"""
from week_decks.common import Deck, essay, ins, bullets, para, quote, rec, sort, table, test

LANG = 'fr'

TITLE = 'Semaine 4 · Devoir 2 — les jours : le lundi ou lundi ?'
UNIT = 'Semaine 4 — Le temps et les saisons'

ORDER = [
    ('le premier jour', 'lundi', 'après le dimanche'),
    ('le deuxième jour', 'mardi', 'après lundi'),
    ('le troisième jour', 'mercredi', 'au milieu de la semaine'),
    ('le quatrième jour', 'jeudi', 'après mercredi'),
    ('le cinquième jour', 'vendredi', 'le dernier jour de travail'),
    ('le sixième jour', 'samedi', 'le week-end commence'),
    ('le septième jour', 'dimanche', 'avant lundi'),
]

HABIT = [
    ('je travaille', 'le lundi', 'chaque lundi'),
    ('je vois mes amis', 'le samedi', 'chaque samedi'),
    ('je dors tard', 'le dimanche', 'chaque dimanche'),
]

SLIDES = [
    ('Devoir 2 : les jours de la semaine', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 20 minutes.'),
        para('Tu connais déjà les nombres et l’heure. Ce devoir les relie aux jours : '
             '<strong>le troisième jour, c’est mercredi</strong>.'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. L’ordre de la semaine : premier, deuxième, troisième…',
                 '2. Le tri : habitude ou une seule fois ?',
                 '3. Le tableau : « le lundi » ou « lundi » ?',
                 '4. Ta semaine, avec l’heure de la leçon précédente.',
                 '5. Tu t’enregistres — c’est ce que tu envoies au professeur.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux répéter chaque étape autant de fois que tu veux.'),
    ]),

    ('1. L’ordre de la semaine', 'grammar', [
        para('La semaine commence le <strong>lundi</strong> et finit le <strong>dimanche</strong>. '
             'Le jour se dit avec un nombre : le <strong>troisième</strong> jour, c’est mercredi.'),
        table('fr-hw12-order', 'Sept jours, dans l’ordre',
              ['Le jour', 'En mots', 'Pourquoi'],
              [[num, ('gap', day), why] for num, day, why in ORDER],
              hint='👆 Choisis le jour, puis pose-le dans le trou.'),
        test([('Le troisième jour, c’est … .', ['mercredi', 'mardi', 'jeudi'], 0),
              ('Le septième jour, c’est … .', ['dimanche', 'samedi', 'lundi'], 0),
              ('Après vendredi, c’est … .', ['samedi', 'jeudi', 'dimanche'], 0)]),
    ]),

    ('2. Habitude ou une seule fois ?', 'practice', [
        ins('📦 Deux cases. Lis la phrase, puis choisis.'),
        sort('fr-hw12-sort', [('chaque semaine', '🔁'), ('une seule fois', '1️⃣')],
             [('le lundi, je travaille', 0), ('lundi, je travaille', 1),
              ('le samedi, je dors tard', 0), ('samedi, je dors tard', 1),
              ('tous les dimanches', 0), ('dimanche prochain', 1)]),
        ins('👀 Maintenant le tableau : mets l’article au bon endroit.'),
        table('fr-hw12-article', 'Le lundi ou lundi ?',
              ['Phrase', 'Article', 'Sens'],
              [[verb, ('gap', art), sense] for verb, art, sense in HABIT],
              hint='👆 Choisis l’article, puis pose-le dans le trou.'),
        para('Rappel : <strong>le</strong> + jour = chaque semaine ; jour sans article = la prochaine '
             'fois. On peut aussi dire <strong>tous les lundis</strong>.'),
    ]),

    ('3. Ma semaine, avec l’heure', 'practice', [
        ins('🗣️ Lis à voix haute. Chaque phrase réutilise l’heure et la routine.'),
        quote(['Le lundi, je me lève à sept heures.',
               'Le mercredi, je travaille de huit heures à midi.',
               'Le vendredi, je rentre à six heures du soir.',
               'Le samedi, je dors jusqu’à dix heures.',
               'Le dimanche, je vois mes amis à trois heures.']),
        rec(75),
    ]),

    ('4. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis ta semaine en trois phrases.'),
        test([('… lundi, je travaille. (chaque lundi)', ['Le', 'Un', '—'], 0),
              ('… lundi, je travaille. (ce lundi)', ['—', 'Le', 'Les'], 0),
              ('Nous … lundi.', ['sommes', 'êtes', 'sont'], 0),
              ('Le troisième jour, c’est … .', ['mercredi', 'mardi', 'vendredi'], 0)]),
        essay('Écris trois phrases sur ta semaine : une habitude avec « le », une fois sans article, '
              'et une avec l’heure. Exemple : « Le lundi, je travaille. Samedi, je dors tard. '
              'Le mercredi, je me lève à six heures et demie. »'),
    ]),

    ('5. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['l’ordre de la semaine : lundi, mardi, mercredi, jeudi, vendredi, samedi, dimanche ;',
                 '<strong>le lundi</strong> = chaque semaine ; <strong>lundi</strong> = une seule fois ;',
                 '<strong>tous les lundis</strong> = la même chose que « le lundi » ;',
                 '« Nous sommes lundi » et « Aujourd’hui, c’est lundi ».']),
        para('Prochaine étape : les saisons et les mois — et « mon anniversaire est en mai ».'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w4-hw', 'jours-le-lundi-ou-lundi', TITLE, UNIT, SLIDES)
    deck.homework = True
    deck.homework_order = 2
    return deck
