"""French A1 · Week 3 homework 2 — le logement : il y a, et l'accord de l'adjectif.

Follows lesson 10 (week 3, « Il y a un jardin ? »). The lesson teaches twelve places at home and two
grammar points: « il y a » with its negative « il n'y a pas de », and the adjective that must agree with
the room it describes — « mon appartement est petit », « ma cuisine est petite ».

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-logement --write
"""
from week_decks.common import Deck, essay, ins, bullets, para, quote, rec, sort, table, test

LANG = 'fr'

TITLE = 'Semaine 3 · Devoir 2 — le logement : il y a un, une, des'
UNIT = 'Semaine 3 — La maison et la journée'

ARTICLES = [
    ('Il y a ___ jardin.', 'un', 'jardin est masculin'),
    ('Il y a ___ cuisine.', 'une', 'cuisine est féminin'),
    ('Il y a ___ fenêtres.', 'des', 'fenêtres est pluriel'),
    ('Il n’y a pas ___ balcon.', 'de', 'à la forme négative, un/une/des → de'),
    ('Il y a ___ chambre et ___ salon.', 'une … un', 'deux pièces, deux genres'),
]

AGREEMENT = [
    ('un appartement petit', 'une cuisine petite', 'petit → petite'),
    ('un salon grand', 'une chambre grande', 'grand → grande'),
    ('un jardin joli', 'une terrasse jolie', 'joli → jolie'),
]

SLIDES = [
    ('Devoir 2 : décrire son logement', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 20 minutes.'),
        para('Pour décrire un logement, deux choses suffisent : <strong>il y a</strong> + un / une / des, '
             'et un <strong>adjectif qui s’accorde</strong> — <em>mon appartement est petit</em>, '
             '<em>ma cuisine est petite</em>.'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. <strong>il y a</strong> un, une, des — et <strong>pas de</strong> au négatif.',
                 '2. L’accord de l’adjectif.',
                 '3. Un tri : masculin ou féminin ?',
                 '4. Le tableau à trous : l’article de chaque phrase.',
                 '5. Tu t’enregistres — c’est ce que tu envoies au professeur.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux répéter chaque étape autant de fois que tu veux. Rien n’est chronométré.'),
    ]),

    ('1. il y a un, une, des', 'grammar', [
        para('<strong>Il y a un</strong> jardin. · <strong>Il y a une</strong> cuisine. · '
             '<strong>Il y a des</strong> fenêtres.'),
        para('À la forme négative, un / une / des devient <strong>de</strong> : '
             '<em>Il n’y a pas <strong>de</strong> balcon.</em>'),
        para('La question : <em>Il y a un jardin ?</em> — <em>Oui, il y a un jardin.</em> / '
             '<em>Non, il n’y a pas de jardin.</em>'),
        test([('On dit …', ['Il y a une cuisine.', 'Il y a un cuisine.', 'Il y a des cuisine.'], 0),
              ('On dit …', ['Il n’y a pas de balcon.', 'Il n’y a pas un balcon.', 'Il n’y a pas des balcon.'], 0),
              ('« Il y a ___ fenêtres. »', ['des', 'un', 'une'], 0)]),
    ]),

    ('2. L’adjectif s’accorde', 'grammar', [
        para('L’adjectif prend le genre du nom : <em>un appartement <strong>petit</strong></em> mais '
             '<em>une cuisine <strong>petite</strong></em>.'),
        para('Le plus souvent, on ajoute un <strong>-e</strong> : grand → grande, joli → jolie. '
             'Si l’adjectif finit déjà par -e, il ne change pas : <em>calme</em>, <em>cosy</em>.'),
        para('Le nom est-il masculin ou féminin ? C’est le nom qui décide, pas la personne.'),
        test([('On dit …', ['une chambre grande', 'une chambre grand', 'un chambre grande'], 0),
              ('On dit …', ['un salon joli', 'un salon jolie', 'une salon joli'], 0),
              ('« cosy » est …', ['invariable', 'toujours féminin', 'toujours masculin'], 0)]),
    ]),

    ('3. Un tri : masculin ou féminin ?', 'practice', [
        ins('📦 Deux cases. Attention : c’est le nom qui décide.'),
        sort('fr-hw9-sort', [('masculin', '🔵'), ('féminin', '🟠')],
             [('un jardin', 0), ('un salon', 0), ('un balcon', 0),
              ('une cuisine', 1), ('une chambre', 1), ('une fenêtre', 1)]),
        ins('👀 Maintenant le tableau : remets l’article dans chaque trou.'),
        table('fr-hw9-table', 'Cinq phrases, cinq articles',
              ['Phrase', 'Article', 'Pourquoi'],
              [[sentence.replace('___', '␣'), ('gap', article), why] for sentence, article, why in ARTICLES],
              hint='👆 Choisis l’article, puis pose-le dans le trou.'),
        para('Regarde la dernière ligne : deux pièces, deux genres — <em>une chambre et un salon</em>.'),
    ]),

    ('4. À toi : lis et enregistre', 'practice', [
        ins('🗣️ Décris ton logement à voix haute. D’abord doucement, puis à vitesse normale.'),
        quote(['J’habite dans un appartement.',
               'Il y a une cuisine, une chambre et un salon.',
               'Mon appartement est petit mais cosy.',
               'Ma chambre est grande et claire.',
               'Il n’y a pas de jardin, mais il y a un balcon.']),
        para('Écoute l’accord : <em>petit</em> [pəti] contre <em>petite</em> [pətit] — '
             'le <strong>t</strong> du féminin s’entend.'),
        rec(75),
        ins('🔁 Réécoute-toi : as-tu dit « ma chambre est grand » ? Il faut « grande ».'),
    ]),

    ('5. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis ton logement en trois phrases.'),
        test([('On dit …', ['Il y a des fenêtres.', 'Il y a un fenêtres.', 'Il y a de fenêtres.'], 0),
              ('« ma cuisine est … »', ['petite', 'petit', 'petits'], 0),
              ('À la négative : …', ['Il n’y a pas de jardin.', 'Il n’y a pas un jardin.', 'Il n’y a pas le jardin.'], 0),
              ('« un salon … »', ['joli', 'jolie', 'jolis'], 0)]),
        essay('Décris ton logement en trois phrases : une pièce, un adjectif accordé, et une chose '
              'qui n’existe pas. Exemple : « Il y a une cuisine. Ma cuisine est petite. Il n’y a pas de jardin. »'),
    ]),

    ('6. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['<strong>il y a un / une / des</strong> — <em>il y a une cuisine</em> ;',
                 'au négatif, <strong>pas de</strong> — <em>il n’y a pas de balcon</em> ;',
                 'l’adjectif s’accorde : <em>petit → petite</em>, <em>grand → grande</em> ;',
                 'un adjectif déjà en -e ne change pas : <em>calme</em>, <em>cosy</em>.']),
        para('Prochaine étape : les meubles de la leçon 11 — sur, sous, à côté de.'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w3-hw', 'logement-il-y-a-accord', TITLE, UNIT, SLIDES)
    deck.homework = True
    deck.homework_order = 2
    return deck
