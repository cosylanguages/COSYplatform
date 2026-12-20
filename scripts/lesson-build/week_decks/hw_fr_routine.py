"""French A1 · Week 3 homework 1 — la routine : les verbes pronominaux et l'heure.

Follows lesson 9 (week 3, « À quelle heure tu te lèves ? »). The lesson teaches twelve actions; this
deck drills the two things that break them: the reflexive pronoun that must sit before the verb
(*je me lève*, not « je lève »), and the clock, where French says *à sept heures et demie* and never
« en sept heures ».

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-routine --write
"""
from week_decks.common import Deck, essay, ins, bullets, para, quote, rec, sort, table, test

LANG = 'fr'

TITLE = 'Semaine 3 · Devoir 1 — la routine : je me lève à sept heures'
UNIT = 'Semaine 3 — La maison et la journée'

CONJUGATION = [
    ('je', 'me lève', 'je me lève à sept heures'),
    ('tu', 'te lèves', 'tu te lèves à sept heures'),
    ('il / elle', 'se lève', 'il se lève à sept heures'),
    ('nous', 'nous levons', 'nous nous levons à sept heures'),
    ('vous', 'vous levez', 'vous vous levez à sept heures'),
    ('ils / elles', 'se lèvent', 'ils se lèvent à sept heures'),
]

TIMES = [
    ('7 h 00', 'sept heures', '[sɛt œʁ]'),
    ('7 h 30', 'sept heures et demie', '[sɛt œʁ e dəmi]'),
    ('8 h 15', 'huit heures et quart', '[ɥit œʁ e kaʁ]'),
    ('9 h 45', 'dix heures moins le quart', '[diz œʁ mwɛ̃ lə kaʁ]'),
]

SLIDES = [
    ('Devoir 1 : le pronom et l’heure', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 20 minutes.'),
        para('Deux choses font la routine en français : le <strong>pronom</strong> qui revient '
             '(<em>je <strong>me</strong> lève</em>) et l’<strong>heure</strong> '
             '(<em>à sept heures</em>).'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. Le pronom réfléchi : me, te, se, nous, vous, se.',
                 '2. Le tri : verbe pronominal ou pas ?',
                 '3. Le tableau à trous : « se lever » aux six personnes.',
                 '4. Lire l’heure : et demie, et quart, moins le quart.',
                 '5. Tu t’enregistres — c’est ce que tu envoies au professeur.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux répéter chaque étape autant de fois que tu veux. Rien n’est chronométré.'),
    ]),

    ('1. Le pronom réfléchi', 'grammar', [
        para('Un verbe <strong>pronominal</strong> garde un pronom qui renvoie au sujet : '
             '<em>je me lève</em>, <em>tu te lèves</em>, <em>il se lève</em>.'),
        para('Le pronom change avec la personne : <strong>me, te, se, nous, vous, se</strong>.'),
        para('Sans le pronom, le verbe change de sens : <em>je lève</em> (je soulève quelque chose) '
             'n’est pas <em>je me lève</em> (je sors du lit).'),
        test([('On dit …', ['Je me lève à sept heures.', 'Je lève à sept heures.', 'Je me lève sept heures.'], 0),
              ('« tu » + « se coucher » donne …', ['tu te couches', 'tu se couches', 'tu couches'], 0),
              ('« nous » + « se lever » donne …', ['nous nous levons', 'nous se levons', 'nous me levons'], 0)]),
    ]),

    ('2. Le tri : pronominal ou pas ?', 'practice', [
        ins('📦 Deux cases : les verbes qui prennent un pronom, et les autres.'),
        sort('fr-hw7-sort', [('pronominal', '🔵'), ('pas de pronom', '🟠')],
             [('se réveiller', 0), ('se lever', 0), ('se coucher', 0),
              ('travailler', 1), ('déjeuner', 1), ('dormir', 1)]),
        ins('👀 Maintenant le tableau : remets la forme du verbe dans chaque trou.'),
        table('fr-hw7-table', 'se lever, six personnes',
              ['Personne', 'Forme', 'Exemple'],
              [[who, ('gap', form), example] for who, form, example in CONJUGATION],
              hint='👆 Choisis la forme, puis pose-la dans le trou.'),
        para('Regarde « nous » et « vous » : le pronom apparaît <strong>deux fois</strong> — '
             '<em>nous <strong>nous</strong> levons</em>.'),
    ]),

    ('3. Lire l’heure', 'practice', [
        para('L’heure se dit avec <strong>à</strong> : <em>à sept heures</em>. Jamais « en sept heures ».'),
        para('<strong>et demie</strong> (30), <strong>et quart</strong> (15), '
             '<strong>moins le quart</strong> (45).'),
        table('fr-hw7-times', 'Quatre heures à lire',
              ['Heure', 'On dit', 'Prononciation'],
              [[clock, ('gap', said), ipa] for clock, said, ipa in TIMES],
              hint='👆 Choisis ce qu’on dit, puis pose-le dans le trou.'),
        quote(['Je me lève à sept heures.',
               'Je déjeune à midi et demie.',
               'Je rentre à la maison à six heures.',
               'Je me couche à onze heures.']),
        test([('« 7 h 30 » se dit …', ['sept heures et demie', 'sept heures et trente', 'sept et demie heures'], 0),
              ('On dit …', ['à huit heures', 'en huit heures', 'sur huit heures'], 0),
              ('« 9 h 45 » se dit …', ['dix heures moins le quart', 'neuf heures quarante-cinq', 'dix heures et quart'], 0)]),
    ]),

    ('4. À toi : lis et enregistre', 'practice', [
        ins('🗣️ Lis ta journée à voix haute. D’abord doucement, puis à vitesse normale.'),
        quote(['Je me réveille à sept heures.',
               'Je me lève à sept heures et demie.',
               'Je prends le petit-déjeuner, puis je vais au travail.',
               'Je rentre à la maison à six heures et je cuisine.',
               'Je me couche à onze heures.']),
        para('Chaque phrase a le pronom et l’heure : <em>je <strong>me</strong> lève</em>, '
             '<em>à sept heures et demie</em>.'),
        rec(75),
        ins('🔁 Réécoute-toi : est-ce que tu as dit « je lève » ? Il manque le pronom.'),
    ]),

    ('5. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis ta journée en trois phrases.'),
        test([('On dit …', ['Je me couche à onze heures.', 'Je couche à onze heures.', 'Je me couche onze heures.'], 0),
              ('« ils » + « se lever » donne …', ['ils se lèvent', 'ils se lève', 'ils nous lèvent'], 0),
              ('« 8 h 15 » se dit …', ['huit heures et quart', 'huit heures et quinze', 'huit et quart heures'], 0),
              ('« toujours » se place …', ['après le verbe', 'avant le sujet', 'à la fin de la phrase'], 0)]),
        essay('Écris trois phrases de ta journée avec le pronom et l’heure. '
              'Exemple : « Je me réveille à sept heures. Je me lève à sept heures et demie. »'),
    ]),

    ('6. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['le pronom réfléchi : <strong>me, te, se, nous, vous, se</strong> — <em>je me lève</em> ;',
                 '« se lever » : je me lève, tu te lèves, il se lève, nous nous levons ;',
                 'l’heure avec <strong>à</strong> : <em>à sept heures et demie</em> ;',
                 '<strong>et quart</strong> (15), <strong>moins le quart</strong> (45).']),
        para('Prochaine étape : le logement de la leçon 10 — <em>il y a</em>, les pièces, et les adjectifs.'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w3-hw', 'routine-pronominaux-heure', TITLE, UNIT, SLIDES)
    deck.homework = True
    deck.homework_order = 1
    return deck
