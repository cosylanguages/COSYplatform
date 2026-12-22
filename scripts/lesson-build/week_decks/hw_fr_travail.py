"""French A1 · Week 2 homework 2 — où je travaille : à, dans, en ligne.

Follows lesson 9 (week 2, « J’enseigne à l’université »). The lesson teaches twelve workplaces and
three frames; this deck drills the frame the learner will actually say — « je travaille à
l’université », « elle travaille dans un hôpital », « je travaille en ligne » — and the two mistakes
that follow from it: « dans en ligne », and the missing <em>-e</em> of « je travaille ».

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-travail --write
"""
from week_decks.common import Deck, essay, ins, bullets, para, quote, rec, sort, table, test

LANG = 'fr'

TITLE = 'Semaine 2 · Devoir 2 — où je travaille : à, dans, en ligne'
UNIT = 'Semaine 2 — Le travail'

PLACES = [
    ('l’université', '[ynivɛʁsite]', 'on y étudie après le lycée'),
    ('l’hôpital', '[opital]', 'on y soigne les malades'),
    ('le bureau', '[byʁo]', 'on y travaille devant un ordinateur'),
    ('le café', '[kafe]', 'on y boit un café'),
    ('le magasin', '[maɡazɛ̃]', 'on y achète des choses'),
    ('la caserne', '[kazɛʁn]', 'les pompiers y gardent leurs camions'),
]

FRAMES = [
    ('Je travaille ___ l’université.', 'à', 'le lieu où l’on va'),
    ('Elle travaille ___ un hôpital.', 'dans', 'à l’intérieur du bâtiment'),
    ('Je travaille ___ ligne.', 'en', 'sans article : « en ligne »'),
    ('Il travaille ___ le bureau.', 'dans', 'à l’intérieur'),
    ('Nous travaillons ___ un café.', 'dans', 'à l’intérieur'),
    ('Elle travaille ___ la caserne.', 'à', 'le lieu où l’on va'),
]

SLIDES = [
    ('Devoir 2 : dire où je travaille', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 20 minutes.'),
        para('Trois cadres suffisent pour dire où l’on travaille : <strong>à</strong> + le lieu où l’on '
             'va, <strong>dans</strong> + l’intérieur d’un bâtiment, et <strong>en ligne</strong> — sans '
             'article et sans préposition. Le français ne dit jamais « dans en ligne ».'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. <strong>à</strong>, <strong>dans</strong> ou <strong>en ligne</strong> ?',
                 '2. Le verbe <strong>travailler</strong> aux six personnes.',
                 '3. Un tri : les trois cadres.',
                 '4. Le tableau à trous : la préposition de chaque phrase.',
                 '5. Tu t’enregistres — c’est ce que tu envoies au professeur.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux répéter chaque étape autant de fois que tu veux. Rien n’est chronométré.'),
    ]),

    ('1. à, dans ou en ligne ?', 'grammar', [
        para('<strong>à</strong> + le lieu où l’on va : <em>je travaille à l’université</em>, '
             '<em>elle travaille au café</em>. Devant <em>le</em>, <strong>à</strong> devient '
             '<strong>au</strong>.'),
        para('<strong>dans</strong> + l’intérieur du bâtiment : <em>il travaille dans un hôpital</em>, '
             '<em>nous travaillons dans un bureau</em>.'),
        para('<strong>en ligne</strong> : ni article ni préposition. <em>Je travaille en ligne.</em> '
             'Jamais « dans en ligne », jamais « à en ligne ».'),
        test([('On dit …', ['Je travaille à l’université.', 'Je travaille dans l’université à.',
                            'Je travaille en université.'], 0),
              ('On dit …', ['Elle travaille dans un hôpital.', 'Elle travaille à un hôpital dans.',
                            'Elle travaille en hôpital.'], 0),
              ('On dit …', ['Je travaille en ligne.', 'Je travaille dans en ligne.',
                            'Je travaille à en ligne.'], 0)]),
    ]),

    ('2. Le verbe travailler', 'grammar', [
        bullets(['je <strong>travaille</strong> · tu <strong>travailles</strong> · '
                 'il/elle <strong>travaille</strong>',
                 'nous <strong>travaillons</strong> · vous <strong>travaillez</strong> · '
                 'ils/elles <strong>travaillent</strong>']),
        para('La question : <em>Tu travailles où ?</em> — <em>Je travaille dans un hôpital.</em> '
             'On peut aussi demander <em>Où est-ce que tu travailles ?</em>'),
        para('Attention : <strong>je travaille</strong> a un <em>-e</em> muet, mais '
             '<strong>nous travaillons</strong> garde deux <em>l</em> et un <em>-ons</em>.'),
        test([('Je … dans un bureau.', ['travaille', 'travailles', 'travailler'], 0),
              ('Nous … à l’université.', ['travaillons', 'travaille', 'travaillez'], 0),
              ('« Tu travailles où ? » — …', ['Je travaille dans un hôpital.',
                                              'Je travaille où dans un hôpital.',
                                              'Je suis travailler dans un hôpital.'], 0)]),
    ]),

    ('3. Un tri : les trois cadres', 'practice', [
        ins('📦 Trois cases : un lieu où l’on va (<strong>à</strong>), un bâtiment '
            '(<strong>dans</strong>), et <strong>en ligne</strong>.'),
        sort('fr-hw-travail-sort', [('à …', '📍'), ('dans un …', '🏢'), ('en ligne', '💻')],
             [('l’université', 0), ('le café', 0), ('la caserne', 0),
              ('l’hôpital', 1), ('le bureau', 1), ('le magasin', 1),
              ('en ligne', 2)]),
        ins('👀 Maintenant le tableau : remets la préposition de chaque phrase.'),
        table('fr-hw-travail-table', 'Six phrases, trois cadres',
              ['Phrase', 'Préposition', 'Pourquoi'],
              [[sentence.replace('___', '␣'), ('gap', prep), why] for sentence, prep, why in FRAMES],
              hint='👆 Choisis la préposition, puis pose-la dans le trou.'),
    ]),

    ('4. Les six lieux de la leçon', 'practice', [
        ins('🏙️ Six lieux, six prononciations, six usages.'),
        table('fr-hw-travail-places', 'Six lieux à connaître',
              ['Lieu', 'Prononciation', 'Ce qu’on y fait'],
              [[place, ('gap', ipa), use] for place, ipa, use in PLACES],
              hint='👆 Choisis la prononciation, puis pose-la dans le trou.'),
        ins('🗣️ Lis à voix haute. D’abord doucement, puis à vitesse normale.'),
        quote(['Je travaille à l’université et en ligne aussi.',
               'Ma mère travaille dans un hôpital.',
               'Mon père travaille au café.',
               'Tu travailles où ?']),
        rec(60),
    ]),

    ('5. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis trois phrases à écrire.'),
        test([('On dit …', ['Je travaille dans un magasin.', 'Je travaille à un magasin dans.',
                            'Je travaille en magasin.'], 0),
              ('On dit …', ['Il travaille en ligne.', 'Il travaille dans en ligne.',
                            'Il travaille à en ligne.'], 0),
              ('« à » + « le café » donne …', ['au café', 'à le café', 'à café'], 0),
              ('« Où est-ce que tu travailles ? » — …', ['Je travaille dans un bureau.',
                                                         'Je travaille où dans un bureau.',
                                                         'Je suis dans un bureau travailler.'], 0)]),
        essay('Écris trois phrases sur ta famille : où travaille ta mère, où travaille ton père, et '
              'si quelqu’un travaille en ligne. Exemple : « Ma mère travaille dans un hôpital. Mon père '
              'travaille au café. Moi, je travaille en ligne. »'),
    ]),

    ('6. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['<strong>à</strong> + le lieu où l’on va — <em>à l’université</em>, <em>au café</em> ;',
                 '<strong>dans</strong> + l’intérieur — <em>dans un hôpital</em>, '
                 '<em>dans un bureau</em> ;',
                 '<strong>en ligne</strong> — sans article, sans préposition ;',
                 'le verbe : je travaille, nous travaillons, ils travaillent.']),
        para('Prochaine étape : la journée de la semaine 3 — « je me lève à sept heures ».'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w2-hw', 'travail-a-dans-en-ligne', TITLE, UNIT, SLIDES)
    deck.homework = True
    deck.homework_order = 2
    return deck
