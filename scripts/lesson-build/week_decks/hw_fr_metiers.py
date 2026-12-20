"""French A1 · Week 2 homework 1 — les métiers et le féminin.

Follows lesson 5 (week 2, « Qu'est-ce que tu fais ? »). Two things trip an A1 learner in French jobs:
the trade takes no article after « être » (*je suis professeur*, not « je suis un professeur »), and
the feminine ending is not one rule but four (-euse, -ière, -rice, and the trades that do not move).

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-metiers --write
"""
from week_decks.common import Deck, essay, ins, bullets, para, quote, rec, sort, table, test

LANG = 'fr'

TITLE = 'Semaine 2 · Devoir 1 — les métiers : je suis, elle est'
UNIT = 'Semaine 2 — Le travail et la ville'

FEMININE = [
    ('chanteur', 'chanteuse', '[ʃɑ̃tøz]', '-eur → -euse'),
    ('vendeur', 'vendeuse', '[vɑ̃døz]', '-eur → -euse'),
    ('serveur', 'serveuse', '[sɛʁvøz]', '-eur → -euse'),
    ('cuisinier', 'cuisinière', '[kɥizinjɛʁ]', '-ier → -ière'),
    ('infirmier', 'infirmière', '[ɛ̃fiʁmjɛʁ]', '-ier → -ière'),
    ('acteur', 'actrice', '[aktʁis]', '-eur → -rice'),
    ('professeur', 'professeure', '[pʁɔfɛsœʁ]', 'le -e final ne s’entend pas'),
    ('médecin', 'médecin', '[medsɛ̃]', 'ne change pas'),
]

SLIDES = [
    ('Devoir 1 : un métier, deux règles', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 20 minutes.'),
        para('Pour dire son métier, le français fait deux choses que l’anglais ne fait pas : '
             'il <strong>enlève l’article</strong> (<em>je suis professeur</em>) et il '
             '<strong>change la fin</strong> du mot pour une femme (<em>chanteuse</em>, <em>actrice</em>).'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. La règle : pas d’article après « être ».',
                 '2. Les quatre fins du féminin.',
                 '3. Un tri : -euse, -ière ou -rice ?',
                 '4. Le tableau à trous : huit métiers au féminin.',
                 '5. Tu t’enregistres — c’est ce que tu envoies au professeur.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux répéter chaque étape autant de fois que tu veux. Rien n’est chronométré.'),
    ]),

    ('1. Je suis professeur — sans article', 'grammar', [
        para('Après <strong>être</strong>, un métier ne prend <strong>pas</strong> d’article : '
             '<em>je suis professeur</em>, <em>il est médecin</em>, <em>elle est actrice</em>.'),
        para('On dit « je suis <strong>un</strong> professeur » seulement si on ajoute un adjectif : '
             '<em>je suis un bon professeur</em>.'),
        para('La question est <em>Qu’est-ce que tu fais ?</em> ou <em>Tu fais quoi ?</em> — '
             'et la réponse commence par <em>je suis</em>.'),
        test([('On dit …', ['Je suis professeur.', 'Je suis un professeur.', 'Je suis le professeur.'], 0),
              ('On dit …', ['Elle est médecin.', 'Elle est une médecin.', 'Elle est la médecin.'], 0),
              ('Avec un adjectif, on dit …', ['Je suis un bon professeur.', 'Je suis bon professeur.', 'Je suis le bon professeur.'], 0)]),
    ]),

    ('2. Les quatre fins du féminin', 'grammar', [
        para('<strong>-eur → -euse</strong> : chanteur → chanteuse, vendeur → vendeuse, serveur → serveuse.'),
        para('<strong>-ier → -ière</strong> : cuisinier → cuisinière, infirmier → infirmière.'),
        para('<strong>-eur → -rice</strong> : acteur → actrice.'),
        para('Et certains métiers <strong>ne changent pas</strong> : <em>médecin</em>, <em>professeur</em> '
             '(professeure à l’écrit moderne).'),
        test([('Le féminin de « chanteur » est …', ['chanteuse', 'chanteure', 'chantrice'], 0),
              ('Le féminin de « cuisinier » est …', ['cuisinière', 'cuisineuse', 'cuisinrice'], 0),
              ('Le féminin de « acteur » est …', ['actrice', 'acteuse', 'acteure'], 0)]),
    ]),

    ('3. Un tri : -euse, -ière ou -rice ?', 'practice', [
        ins('📦 Trois cases, une par fin. Lis le métier au féminin, puis choisis.'),
        sort('fr-hw5-sort', [('-euse', '🔵'), ('-ière', '🟠'), ('-rice', '⚪')],
             [('chanteuse', 0), ('vendeuse', 0), ('serveuse', 0),
              ('cuisinière', 1), ('infirmière', 1), ('actrice', 2)]),
        ins('👀 Maintenant le tableau : remets le féminin et sa prononciation dans chaque trou.'),
        table('fr-hw5-table', 'Huit métiers, huit féminins',
              ['Masculin', 'Féminin', 'Prononciation', 'La fin'],
              [[masc, ('gap', fem), ipa, why] for masc, fem, ipa, why in FEMININE],
              hint='👆 Choisis le féminin, puis pose-le dans le trou.'),
        para('Écoute la fin : <em>chanteuse</em> [ʃɑ̃tøz] a un <strong>z</strong> sonore, '
             '<em>actrice</em> [aktʁis] a un <strong>s</strong> dur.'),
    ]),

    ('4. À toi : lis et enregistre', 'practice', [
        ins('🗣️ Lis à voix haute. D’abord doucement, puis à vitesse normale.'),
        quote(['— Qu’est-ce que tu fais ? — Je suis professeur.',
               '— Et elle ? — Elle est chanteuse.',
               'Mon frère est cuisinier, ma sœur est infirmière.',
               'Mon père est médecin. Ma mère est actrice.']),
        para('Chaque phrase dit un métier <strong>sans article</strong> : <em>je suis professeur</em>, '
             '<em>elle est chanteuse</em>.'),
        rec(60),
        ins('🔁 Réécoute-toi : est-ce que tu as dit « un professeur » ? Il ne faut pas.'),
    ]),

    ('5. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis trois phrases à écrire.'),
        test([('« Elle est … »', ['chanteuse', 'chanteur', 'chanteure'], 0),
              ('On dit …', ['Je suis cuisinier.', 'Je suis un cuisinier.', 'Je suis le cuisinier.'], 0),
              ('Le féminin de « infirmier » est …', ['infirmière', 'infirmier', 'infirmière de'], 0),
              ('Quel métier ne change pas au féminin ?', ['médecin', 'acteur', 'vendeur'], 0)]),
        essay('Écris trois phrases : ton métier, le métier d’une femme de ta famille, et le métier '
              'd’un homme de ta famille. Exemple : « Je suis étudiant. Ma mère est médecin. »'),
    ]),

    ('6. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['pas d’article après <strong>être</strong> — <em>je suis professeur</em> ;',
                 '<strong>-euse</strong> (chanteuse), <strong>-ière</strong> (cuisinière), <strong>-rice</strong> (actrice) ;',
                 '<em>médecin</em> ne change pas ; <em>professeure</em> s’écrit avec un -e ;',
                 'la question : <em>Qu’est-ce que tu fais ?</em>']),
        para('Prochaine étape : la ville de la leçon 6 — <em>il y a</em>, <em>où est</em>, et les prépositions.'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w2-hw', 'metiers-feminin', TITLE, UNIT, SLIDES)
    deck.homework = True
    deck.homework_order = 1
    return deck
