"""French A1 · Week 2 homework 3 — la ville : il y a, où est.

Follows lesson 10 (week 2, « Où est la banque ? »). The lesson teaches twelve places and five
prepositions; this deck drills the sentence the learner will actually say — « il y a une banque à côté
de la gare » — and the one mistake that follows from it, « il y a » where the place is already known.

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-ville --write
"""
from week_decks.common import Deck, essay, ins, bullets, para, quote, rec, sort, table, test

LANG = 'fr'

TITLE = 'Semaine 2 · Devoir 3 — la ville : il y a, où est'
UNIT = 'Semaine 2 — Le travail et la ville'

PLACES = [
    ('la banque', '[bɑ̃k]', 'on y prend de l’argent'),
    ('la gare', '[ɡaʁ]', 'les trains partent d’ici'),
    ('la pharmacie', '[faʁmasi]', 'on y achète des médicaments'),
    ('la bibliothèque', '[biblijɔtɛk]', 'on y emprunte des livres'),
    ('le supermarché', '[sypɛʁmaʁʃe]', 'on y fait les courses'),
    ('le cinéma', '[sinema]', 'on y regarde des films'),
]

POSITIONS = [
    ('La banque est ___ la gare.', 'à côté de', 'les deux sont voisins'),
    ('Le café est ___ l’école.', 'en face de', 'de l’autre côté de la rue'),
    ('La pharmacie est ___ la bibliothèque.', 'près de', 'pas loin'),
    ('Le cinéma est ___ le centre-ville.', 'dans', 'à l’intérieur'),
    ('La gare n’est pas ___ .', 'loin', 'le contraire de « près »'),
]

SLIDES = [
    ('Devoir 3 : dire où c’est', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 20 minutes.'),
        para('Deux phrases suffisent pour se repérer en ville : <strong>il y a</strong> une banque '
             '(elle existe) et <strong>la banque est à côté de la gare</strong> (elle est là). '
             'Le français ne mélange pas les deux.'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. <strong>il y a</strong> ou <strong>est</strong> ?',
                 '2. Les cinq prépositions de lieu.',
                 '3. Un tri : existence ou position ?',
                 '4. Le tableau à trous : la préposition de chaque phrase.',
                 '5. Tu t’enregistres — c’est ce que tu envoies au professeur.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux répéter chaque étape autant de fois que tu veux. Rien n’est chronométré.'),
    ]),

    ('1. il y a ou est ?', 'grammar', [
        para('<strong>Il y a</strong> + un / une / des : la chose existe, on la présente. '
             '<em>Il y a une banque dans ma rue.</em>'),
        para('<strong>Le / la / les</strong> + <strong>est / sont</strong> : la chose est déjà connue, '
             'on dit où elle est. <em>La banque est à côté de la gare.</em>'),
        para('La question suit la même règle : <em>Qu’est-ce qu’il y a dans ta ville ?</em> mais '
             '<em>Où est la banque ?</em>'),
        test([('On dit …', ['Il y a une pharmacie.', 'La pharmacie il y a.', 'Il est une pharmacie.'], 0),
              ('On dit …', ['La banque est à côté de la gare.', 'Il y a la banque à côté de la gare.', 'La banque il y a à côté de la gare.'], 0),
              ('« Où est … ? » demande …', ['une position', 'une existence', 'un prix'], 0)]),
    ]),

    ('2. Les cinq prépositions', 'grammar', [
        bullets(['<strong>dans</strong> — à l’intérieur : <em>dans le centre-ville</em>.',
                 '<strong>à côté de</strong> — tout près : <em>à côté de la gare</em>.',
                 '<strong>en face de</strong> — de l’autre côté : <em>en face de l’école</em>.',
                 '<strong>près de</strong> — pas loin : <em>près de la bibliothèque</em>.',
                 '<strong>loin de</strong> — le contraire : <em>loin de la gare</em>.']),
        para('Devant <em>le</em>, <strong>de</strong> devient <strong>du</strong> : <em>à côté du cinéma</em>, '
             'pas « à côté de le cinéma ».'),
        test([('On dit …', ['à côté du cinéma', 'à côté de le cinéma', 'à côté de cinéma'], 0),
              ('« en face de » veut dire …', ['de l’autre côté', 'à l’intérieur', 'très loin'], 0),
              ('« près de » veut dire …', ['pas loin', 'très loin', 'dedans'], 0)]),
    ]),

    ('3. Un tri : existence ou position ?', 'practice', [
        ins('📦 Deux cases : une phrase qui <strong>présente</strong> un lieu, une phrase qui dit '
            '<strong>où</strong> il est.'),
        sort('fr-hw6-sort', [('il y a', '🔵'), ('est / sont', '🟠')],
             [('Il y a une banque.', 0), ('Il y a un parc.', 0), ('Il y a des cafés.', 0),
              ('La banque est à côté de la gare.', 1), ('Le cinéma est en face de l’école.', 1),
              ('Les magasins sont dans le centre-ville.', 1)]),
        ins('👀 Maintenant le tableau : remets la préposition de chaque phrase.'),
        table('fr-hw6-table', 'Cinq phrases, cinq prépositions',
              ['Phrase', 'Préposition', 'Pourquoi'],
              [[sentence.replace('___', '␣'), ('gap', prep), why] for sentence, prep, why in POSITIONS],
              hint='👆 Choisis la préposition, puis pose-la dans le trou.'),
    ]),

    ('4. Les six lieux de la leçon', 'practice', [
        ins('🏙️ Six lieux, six prononciations, six usages.'),
        table('fr-hw6-places', 'Six lieux à connaître',
              ['Lieu', 'Prononciation', 'Ce qu’on y fait'],
              [[place, ('gap', ipa), use] for place, ipa, use in PLACES],
              hint='👆 Choisis la prononciation, puis pose-la dans le trou.'),
        ins('🗣️ Lis à voix haute. D’abord doucement, puis à vitesse normale.'),
        quote(['Il y a une banque dans ma rue.',
               'La banque est à côté de la gare.',
               'La pharmacie est près de la bibliothèque.',
               'Le cinéma est en face de l’école.']),
        rec(60),
    ]),

    ('5. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis trois phrases à écrire.'),
        test([('On dit …', ['Il y a un parc.', 'Il est un parc.', 'Le parc il y a.'], 0),
              ('On dit …', ['Le café est en face de l’école.', 'Le café il y a en face de l’école.', 'Le café est en face de le école.'], 0),
              ('« près de » + « le cinéma » donne …', ['près du cinéma', 'près de le cinéma', 'près de cinéma'], 0),
              ('« Où est la gare ? » — …', ['Elle est dans le centre-ville.', 'Il y a dans le centre-ville.', 'Elle il y a dans le centre-ville.'], 0)]),
        essay('Écris trois phrases sur ta ville : un lieu qui existe, un lieu et sa position, '
              'et un lieu qui n’existe pas. Exemple : « Il y a une banque. La banque est à côté de la gare. '
              'Il n’y a pas de cinéma. »'),
    ]),

    ('6. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['<strong>il y a</strong> + un / une / des — le lieu existe ;',
                 '<strong>le / la / les</strong> + <strong>est / sont</strong> — le lieu est connu, on dit où ;',
                 'les cinq prépositions : dans, à côté de, en face de, près de, loin de ;',
                 '<strong>de + le = du</strong> — <em>à côté du cinéma</em>.']),
        para('Prochaine étape : la semaine 3 et la journée — « je me lève à sept heures ».'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w2-hw', 'ville-il-y-a', TITLE, UNIT, SLIDES)
    deck.homework = True
    deck.homework_order = 3
    return deck
