"""Week 1 · Lesson 1 — hello, goodbye, coffee or tea.

Seven greeting words, six café words and the menu, with three rules: «What is it? — It is …»,
«but» and «or», and the gender of a noun where the language has one. The deck ends with the
café dialogue the learner has been rehearsing since the first slide.

The slide list is data, not code, because this deck was written by hand before the builder
existed and its order is its own: the menu picture comes before the word list, and the first
quiz comes before the rule it checks. `SLIDES` keeps that order; `LINKS` carries the COSYdata
record for every word the export files with the sense taught here.
"""
from .common import Deck, block_element, check_links, ins, pairs, test, vocab, table, with_table, TABLE_HINTS

TABLE = {'en': {'caption': 'What is it? — It is …', 'head': ['Question', 'Verb', 'Rest'], 'rows': [['What is it?', ('gap', 'It is'), 'coffee.'], ['Is it tea?', ('gap', 'It is not'), 'tea.'], ['Coffee or tea?', ('gap', 'It is'), 'coffee.']]}, 'fr': {'caption': 'Qu’est-ce que c’est ? — C’est …', 'head': ['Question', 'Verbe', 'Suite'], 'rows': [['Qu’est-ce que c’est ?', ('gap', 'C’est'), 'un café.'], ['C’est du thé ?', ('gap', 'Ce n’est pas'), 'du thé.'], ['Un café ou un thé ?', ('gap', 'C’est'), 'un café.']]}, 'it': {'caption': 'Che cos’è? — È …', 'head': ['Domanda', 'Verbo', 'Resto'], 'rows': [['Che cos’è?', ('gap', 'È'), 'un caffè.'], ['È tè?', ('gap', 'Non è'), 'tè.'], ['Caffè o tè?', ('gap', 'È'), 'un caffè.']]}, 'ru': {'caption': 'Что это? — Это …', 'head': ['Вопрос', 'Глагол', 'Дальше'], 'rows': [['Что это?', ('gap', 'Это'), 'кофе.'], ['Это чай?', ('gap', 'Это не'), 'чай.'], ['Кофе или чай?', ('gap', 'Это'), 'кофе.']]}, 'el': {'caption': 'Τι είναι; — Είναι …', 'head': ['Ερώτηση', 'Ρήμα', 'Συνέχεια'], 'rows': [['Τι είναι;', ('gap', 'Είναι'), 'ένας καφές.'], ['Είναι τσάι;', ('gap', 'Δεν είναι'), 'τσάι.'], ['Καφές ή τσάι;', ('gap', 'Είναι'), 'καφές.']]}}


SLUGS = {
    'en': 'hello-coffee-or-tea',
    'fr': 'bonjour-cafe-ou-the',
    'it': 'ciao-caffe-o-te',
    'ru': 'zdravstvuyte-kofe-ili-chay',
    'el': 'geia-sou-kafes-i-tsai',
}

TITLES = {
    'en': 'Week 1 · Lesson 1 — Hello! Coffee or tea?',
    'fr': 'Semaine 1 · Leçon 1 — Bonjour ! Un café ou un thé ?',
    'it': 'Settimana 1 · Lezione 1 — Ciao! Un caffè o un tè?',
    'ru': 'Неделя 1 · Урок 1 — Здравствуйте! Кофе или чай?',
    'el': 'Εβδομάδα 1 · Μάθημα 1 — Γεια σου! Καφές ή τσάι;',
}

UNITS = {
    'en': 'Week 1 — Hello! Coffee or tea?',
    'fr': 'Semaine 1 — Bonjour ! Un café ou un thé ?',
    'it': 'Settimana 1 — Ciao! Un caffè o un tè?',
    'ru': 'Неделя 1 — Здравствуйте! Кофе или чай?',
    'el': 'Εβδομάδα 1 — Γεια σου! Καφές ή τσάι;',
}

SLIDE_IDS = {
    'en': [
        'w1l1-s1', 'w1l1-s2', 'w1l1-s3', 'w1l1-s4', 'w1l1-s5', 'w1l1-s6', 'w1l1-s7', 'w1l1-s8', 'w1l1-s9',
    ],
    'fr': [
        'fr-w1l1-s1', 'fr-w1l1-s2', 'fr-w1l1-s3', 'fr-w1l1-s4', 'fr-w1l1-s5', 'fr-w1l1-s6', 'fr-w1l1-s7', 'fr-w1l1-s8',
        'fr-w1l1-s9', 'fr-w1l1-s10',
    ],
    'it': [
        'it-w1l1-s1', 'it-w1l1-s2', 'it-w1l1-s3', 'it-w1l1-s4', 'it-w1l1-s5', 'it-w1l1-s6', 'it-w1l1-s7', 'it-w1l1-s8',
        'it-w1l1-s9', 'it-w1l1-s10',
    ],
    'ru': [
        'ru-w1l1-s1', 'ru-w1l1-s2', 'ru-w1l1-s3', 'ru-w1l1-s4', 'ru-w1l1-s5', 'ru-w1l1-s6', 'ru-w1l1-s7', 'ru-w1l1-s8',
        'ru-w1l1-s9', 'ru-w1l1-s10',
    ],
    'el': [
        'el-w1l1-s1', 'el-w1l1-s2', 'el-w1l1-s3', 'el-w1l1-s4', 'el-w1l1-s5', 'el-w1l1-s6', 'el-w1l1-s7', 'el-w1l1-s8',
        'el-w1l1-s9', 'el-w1l1-s10',
    ],
}


SLIDES = {
    'en': [
        ('1. Hello! I am …', 'warm-up', [
          ('ins', '👀 Look. 🎧 Listen.'),
          ('img', 'week1/greeting-1-hello.png', 'Two people greet each other with a raised hand', 'Hello!'),
          ('quote', ['A: Hello!', 'B: Hello!', 'A: I am Anna. And you?', 'B: I am Nico.', 'A: Nice to meet you.', 'B: Nice to meet you too.']),
          ('ins', '🙋 Say hello. Say your name.'), ('inp', 'Hello, I am …'), ('ins', '🔁 Once more. Slowly.'), ('rec', 60),
        ]),
        ('2. First words', 'input', [
          ('ins', '🔗 Word → picture.'),
          ('match', 'w1l1-s2-match', [('week1/greeting-1-hello.png', '1', 'hello'), ('week1/greeting-2-goodbye.png', '2', 'goodbye'), ('week1/greeting-3-thank-you.png', '3', 'thank you'), ('week1/greeting-4-welcome.png', '4', "you're welcome"), ('week1/greeting-5-yes.png', '5', 'yes'), ('week1/greeting-6-no.png', '6', 'no'), ('week1/greeting-7-please.png', '7', 'please')]),
          ('ins', '📚 7 words. Read what they mean.'),
                    ('vocab', 'Words for today', [{
                                 'word': 'hello',
                                 'icon': 'week1/greeting-1-hello.png',
                                 'pos': 'phrase',
                                 'definition': 'a word you say when you meet someone',
                                 'example': 'Hello, Anna!',
                                 'synonyms': 'hi, hey'}, {
                                 'word': 'goodbye',
                                 'icon': 'week1/greeting-2-goodbye.png',
                                 'pos': 'phrase',
                                 'definition': 'a word you say when you leave',
                                 'example': 'Goodbye, Nico!',
                                 'synonyms': 'bye'}, {
                                 'word': 'thank you',
                                 'icon': 'week1/greeting-3-thank-you.png',
                                 'pos': 'phrase',
                                 'definition': 'a word you say when someone helps you',
                                 'example': 'Thank you, Anna.',
                                 'synonyms': 'thanks'}, {
                                 'word': "you're welcome",
                                 'icon': 'week1/greeting-4-welcome.png',
                                 'pos': 'phrase',
                                 'definition': 'a polite answer to “thank you”',
                                 'example': "You're welcome!"}, {
                                 'word': 'yes',
                                 'icon': 'week1/greeting-5-yes.png',
                                 'pos': 'phrase',
                                 'definition': 'a word to agree',
                                 'example': 'Yes, please.'}, {
                                 'word': 'no',
                                 'icon': 'week1/greeting-6-no.png',
                                 'pos': 'adverb',
                                 'definition': 'a word to disagree',
                                 'example': 'No, thank you.'}, {
                                 'word': 'please',
                                 'icon': 'week1/greeting-7-please.png',
                                 'pos': 'phrase',
                                 'definition': 'a polite word you use when you ask for something',
                                 'example': 'A coffee, please.'}]),
          ('ins', '↔️ Opposites. Join the pairs.'),
          ('pairs', 'en-a1-w1-l1-s2-pairs', [('hello', 'goodbye'), ('thank you', "you're welcome"), ('yes', 'no')]),
        ]),
        ('3. At the café: six new words', 'input', [
          ('ins', '☕ Café. 🔗 Picture → word.'),
          ('match', 'w1l1-s3-match', [('week1/cafe-1-cash.png', '1', 'cash'), ('week1/cafe-2-card.png', '2', 'card'), ('week1/cafe-3-coffee.png', '3', 'coffee'), ('week1/cafe-4-tea.png', '4', 'tea'), ('week1/greeting-9-ok.svg', '5', 'alright'), ('week1/greeting-8-sorry.svg', '6', 'sorry')]),
                    ('vocab', 'At the café', [{
                                 'word': 'cash',
                                 'icon': 'week1/cafe-1-cash.png',
                                 'pos': 'noun',
                                 'definition': 'money in coins and notes',
                                 'example': 'Cash or card?'}, {
                                 'word': 'card',
                                 'icon': 'week1/cafe-2-card.png',
                                 'pos': 'noun',
                                 'definition': 'a small plastic card you pay with',
                                 'example': 'Card, please.'}, {
                                 'word': 'coffee',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'noun',
                                 'definition': 'a hot brown drink made from beans',
                                 'example': 'One coffee, please.'}, {
                                 'word': 'tea',
                                 'icon': 'week1/cafe-4-tea.png',
                                 'pos': 'noun',
                                 'definition': 'a hot drink made from leaves',
                                 'example': 'Tea or coffee?'}, {
                                 'word': 'alright',
                                 'icon': 'week1/greeting-9-ok.svg',
                                 'pos': 'adverb',
                                 'definition': 'a word for “okay”, “fine”',
                                 'example': 'Alright! One coffee.',
                                 'synonyms': 'OK'}, {
                                 'word': 'sorry',
                                 'icon': 'week1/greeting-8-sorry.svg',
                                 'pos': 'phrase',
                                 'definition': 'a word for “excuse me” or “I feel bad about it”',
                                 'example': 'Sorry, a coffee?'}]),
          ('test', [('You pay with a …', ['card', 'coffee', 'tea'], 0), ('You drink …', ['coffee', 'cash', 'card'], 0)]),
        ]),
        ('4. The dialogue', 'reading-listening', [
          ('ins', '💬 Read. 🎧 Listen.'),
          ('quote', ['A: Hello!', 'B: Hello! Coffee or tea?', 'A: A coffee, please.', 'B: A tea?', 'A: No, a coffee, please.', 'B: Sorry, a coffee?', 'A: Yes, please.', 'B: Alright!', 'A: Thank you.', "B: You're welcome. Cash or card?", 'A: Card, please.', 'B: Sorry, card?', 'A: Yes, please.', 'B: Alright.', 'A: Thank you!', "B: You're welcome. Goodbye!", 'A: Goodbye!']),
          ('ins', '❓ Who says “thank you”? Who says “you’re welcome”?'),
        ]),
        ('5. Practice: the dialogue', 'practice', [
          ('ins', '✅ Do you understand?'),
          ('test', [('What does the customer order?', ['a coffee', 'a tea', 'a card'], 0), ('Cash or card?', ['card', 'cash', 'coffee'], 0), ("Who says “You're welcome”?", ['the waiter', 'the customer', 'both people'], 0)]),
          ('ins', '👉 Choose.'),
          ('select', [('A coffee, please.', True), ('Yes, please.', False), ('Thank you.', False)]),
          ('ins', '👥 Read in pairs: A + B. Then swap.'), ('rec', 120),
        ]),
        ('6. What is it? — It is …', 'grammar', [
          ('ins', '🔑 What is it? — It is …'), ('p', '<strong>What is it?</strong> — <em>It is a coffee.</em>'),
          ('p', '<strong>What is it?</strong> — <em>It is tea.</em>'),
          ('p', '<strong>It is not tea.</strong> <strong>It is not tea, but it is coffee.</strong>'),
          ('p', '<strong>Coffee or tea?</strong> — <em>Is it coffee or tea?</em>'),
          ('p', 'We use <strong>a</strong> with one cup: a coffee, a tea, a card. We do not use <strong>a</strong> with tea or coffee in general.'),
          ('ins', '✍️ Complete.'),
          ('test', [('… is it? — It is a coffee.', ['What', 'Who', 'Where'], 0), ('It is not tea, … it is coffee.', ['but', 'or', 'and'], 0), ('Is it coffee … tea?', ['or', 'but', 'no'], 0)]),
          ('inp', 'Ask about the picture: … is it?', 'What is it?'),
          ('link', 'question-words', 'Full rule: question words — What is it?'),
        ]),
        ('7. Sounds: the words of today', 'pronunciation', [
          ('ins', '🔊 One rule per word you already know.'),
          ('ul', ['<strong>hello</strong> [həˈləʊ] — the <strong>h</strong> is a real breath of air. Drop it and you say «’ello».',
                  '<strong>thank you</strong> [ˈθæŋk juː] — <strong>th</strong>: tongue tip between the teeth, no voice.',
                  '<strong>this</strong> · <strong>the</strong> [ð] — same tongue, voice on. Two th sounds, one mouth position.',
                  '<strong>coffee</strong> [ˈkɒfi] — <strong>o</strong> is short and round; <strong>ee</strong> is [iː].',
                  '<strong>tea</strong> [tiː] — <strong>ea</strong> is long [iː]. <strong>please</strong> ends in [z], not [s].',
                  '<strong>sorry</strong> [ˈsɒri] — <strong>rr</strong> is one [r]; final <strong>-y</strong> is [i].']),
          ('ins', '🎧 Listen. 🔁 Repeat. Every word is from today.'),
          ('quote', ['hello — [həˈləʊ]', 'thank you — [ˈθæŋk juː]', 'yes, please — [jes pliːz]', 'a coffee, a tea — [ə ˈkɒfi, ə tiː]', 'sorry — [ˈsɒri]']),
          ('test', [('Which word starts with /θ/?', ['thank you', 'hello', 'yes'], 0), ('The h in “hello” is …', ['a breath you can hear', 'silent, like French', 'a [k] sound'], 0), ('The end of “please” sounds like …', ['[z]', '[s]', '[e]'], 0)]),
          ('rec', 60),
        ]),
        ('8. At the café: the menu', 'freer-practice', [
          ('ins', '📋 The menu.'),
          ('img', 'week1/menu-en.svg', 'A café menu with black tea, green tea, espresso, cappuccino and latte', 'The menu'),
                    ('vocab', 'On the menu', [{
                                 'word': 'black tea',
                                 'icon': 'week1/cafe-4-tea.png',
                                 'pos': 'noun',
                                 'definition': 'tea without milk',
                                 'example': 'One black tea, please.'}, {
                                 'word': 'green tea',
                                 'icon': 'week1/cafe-4-tea.png',
                                 'pos': 'noun',
                                 'definition': 'tea from green leaves',
                                 'example': 'Green tea, please.'}, {
                                 'word': 'espresso',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'noun',
                                 'definition': 'a small, strong coffee',
                                 'example': 'An espresso, please.'}, {
                                 'word': 'cappuccino',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'noun',
                                 'definition': 'coffee with hot milk on top',
                                 'example': 'A cappuccino, please.'}, {
                                 'word': 'latte',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'noun',
                                 'definition': 'coffee with a lot of hot milk',
                                 'example': 'A latte, please.'}]),
          ('ins', '🗣️ You = customer. Order.'),
          ('quote', ['A: Hello!', 'B: Hello! Coffee or tea?', 'A: A cappuccino, please.', 'B: Cash or card?', 'A: Card, please.', 'B: Thank you. Alright!', 'A: Goodbye!', 'B: Goodbye!']),
          ('rec', 120),
        ]),
        ('9. The end', 'cool-down', [
          ('ins', '✅ Today you know:'),
          ('ul', ['say hello and goodbye;', "say thank you and you're welcome;", 'say yes, no, please, sorry;', 'ask “What is it?” and answer “It is …”;', 'order a coffee or a tea, with cash or card.']),
          ('ins', '✍️ 3 lines about you.'), ('essay', 'Hello, I am … . It is … . … or … ?'),
          ('ins', '🏠 Home: the dialogue. 2 times.'),
          ('raw', '<p class="lesson-credit"><small>Pictures: OpenMoji, CC BY-SA 4.0 (openmoji.org). Menu illustration: COSYplatform.</small></p>'),
        ]),
    ],
    'fr': [
        ("1. Bonjour ! Je m'appelle …", 'warm-up', [
          ('ins', '👀 Regarde. 🎧 Écoute.'),
          ('img', 'week1/greeting-1-hello.png', 'Deux personnes se saluent de la main', 'Bonjour !'),
          ('quote', ['A: Bonjour !', 'B: Bonjour !', "A: Je m'appelle Anna. Et vous ?", "B: Je m'appelle Nico.", 'A: Enchantée.', 'B: Enchanté.']),
          ('ins', '🙋 Salue. Dis ton nom.'), ('inp', "Bonjour, je m'appelle …"), ('ins', '🔁 Encore une fois. Doucement.'),
          ('rec', 60),
        ]),
        ('2. Les premiers mots', 'input', [
          ('ins', '🔗 Mot → image.'),
          ('match', 'fr-w1l1-s2-match', [('week1/greeting-1-hello.png', '1', 'bonjour'), ('week1/greeting-2-goodbye.png', '2', 'au revoir'), ('week1/greeting-3-thank-you.png', '3', 'merci'), ('week1/greeting-4-welcome.png', '4', 'de rien'), ('week1/greeting-5-yes.png', '5', 'oui'), ('week1/greeting-6-no.png', '6', 'non'), ('week1/greeting-7-please.png', '7', "s'il vous plaît")]),
          ('ins', '📚 7 mots. Lis leur sens.'),
                    ('vocab', 'Mots du jour', [{
                                 'word': 'bonjour',
                                 'icon': 'week1/greeting-1-hello.png',
                                 'pos': 'phrase',
                                 'definition': "un mot pour saluer quelqu'un",
                                 'example': 'Bonjour, Anna !',
                                 'synonyms': 'salut'}, {
                                 'word': 'au revoir',
                                 'icon': 'week1/greeting-2-goodbye.png',
                                 'pos': 'phrase',
                                 'definition': 'un mot quand on part',
                                 'example': 'Au revoir, Nico !',
                                 'synonyms': 'salut'}, {
                                 'word': 'merci',
                                 'icon': 'week1/greeting-3-thank-you.png',
                                 'pos': 'phrase',
                                 'definition': "un mot quand quelqu'un vous aide",
                                 'example': 'Merci, Anna.'}, {
                                 'word': 'de rien',
                                 'icon': 'week1/greeting-4-welcome.png',
                                 'pos': 'phrase',
                                 'definition': 'une réponse polie à « merci »',
                                 'example': 'De rien !'}, {
                                 'word': 'oui',
                                 'icon': 'week1/greeting-5-yes.png',
                                 'pos': 'adverbe',
                                 'definition': 'un mot pour dire oui',
                                 'example': "Oui, s'il vous plaît."}, {
                                 'word': 'non',
                                 'icon': 'week1/greeting-6-no.png',
                                 'pos': 'adverbe',
                                 'definition': 'un mot pour refuser',
                                 'example': 'Non, merci.'}, {
                                 'word': "s'il vous plaît",
                                 'icon': 'week1/greeting-7-please.png',
                                 'pos': 'phrase',
                                 'definition': 'un mot poli quand on demande quelque chose',
                                 'example': "Un café, s'il vous plaît."}]),
          ('ins', '↔️ Contraires. Relie les paires.'),
          ('pairs', 'fr-a1-w1-l1-s2-pairs', [('bonjour', 'au revoir'), ('merci', 'de rien'), ('oui', 'non')]),
        ]),
        ('3. Au café : six nouveaux mots', 'input', [
          ('ins', '☕ Le café. 🔗 Image → mot.'),
          ('match', 'fr-w1l1-s3-match', [('week1/cafe-1-cash.png', '1', 'des espèces'), ('week1/cafe-2-card.png', '2', 'une carte'), ('week1/cafe-3-coffee.png', '3', 'un café'), ('week1/cafe-4-tea.png', '4', 'un thé'), ('week1/greeting-9-ok.svg', '5', "d'accord"), ('week1/greeting-8-sorry.svg', '6', 'pardon')]),
                    ('vocab', 'Au café', [{
                                 'word': 'des espèces',
                                 'icon': 'week1/cafe-1-cash.png',
                                 'pos': 'nom (pl.)',
                                 'definition': "l'argent en pièces et en billets",
                                 'example': 'Espèces ou carte ?'}, {
                                 'word': 'une carte',
                                 'icon': 'week1/cafe-2-card.png',
                                 'pos': 'nom',
                                 'definition': 'un petit rectangle en plastique pour payer',
                                 'example': "Par carte, s'il vous plaît."}, {
                                 'word': 'un café',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'nom',
                                 'definition': 'une boisson chaude brune, faite avec des grains',
                                 'example': "Un café, s'il vous plaît."}, {
                                 'word': 'un thé',
                                 'icon': 'week1/cafe-4-tea.png',
                                 'pos': 'nom',
                                 'definition': 'une boisson chaude faite avec des feuilles',
                                 'example': 'Un thé ou un café ?'}, {
                                 'word': "d'accord",
                                 'icon': 'week1/greeting-9-ok.svg',
                                 'pos': 'phrase',
                                 'definition': "un mot pour dire « oui, c'est bien »",
                                 'example': "D'accord ! Un café.",
                                 'synonyms': 'OK'}, {
                                 'word': 'pardon',
                                 'icon': 'week1/greeting-8-sorry.svg',
                                 'pos': 'phrase',
                                 'definition': "un mot pour s'excuser ou pour demander de répéter",
                                 'example': 'Pardon, un café ?',
                                 'synonyms': 'excusez-moi'}]),
          ('test', [('On paie avec la …', ['carte', 'café', 'thé'], 0), ('On boit le …', ['café', 'espèces', 'carte'], 0)]),
        ]),
        ('4. Le dialogue', 'reading-listening', [
          ('ins', '💬 Lis. 🎧 Écoute.'),
          ('quote', ['A: Bonjour !', 'B: Bonjour ! Un café ou un thé ?', "A: Un café, s'il vous plaît.", 'B: Un thé ?', "A: Non, un café, s'il vous plaît.", 'B: Pardon, un café ?', "A: Oui, s'il vous plaît.", "B: D'accord !", 'A: Merci.', 'B: De rien. En espèces ou par carte ?', "A: Par carte, s'il vous plaît.", 'B: Pardon, par carte ?', "A: Oui, s'il vous plaît.", "B: D'accord.", 'A: Merci !', 'B: De rien. Au revoir !', 'A: Au revoir !']),
          ('ins', '❓ Qui dit « merci » ? Qui dit « de rien » ?'),
        ]),
        ('5. Pratique : le dialogue', 'practice', [
          ('ins', '✅ Tu comprends ?'),
          ('test', [("Qu'est-ce que le client commande ?", ['un café', 'un thé', 'une carte'], 0), ('Espèces ou carte ?', ['carte', 'espèces', 'café'], 0), ('Qui dit « de rien » ?', ['le serveur', 'le client', 'les deux personnes'], 0)]),
          ('ins', '👉 Choisis.'),
          ('select', [("Un café, s'il vous plaît.", True), ("Oui, s'il vous plaît.", False), ('Merci.', False)]),
          ('ins', '👥 Lisez : A + B. Puis changez.'), ('rec', 120),
        ]),
        ("6. Qu'est-ce que c'est ? — C'est …", 'grammar', [
          ('ins', '🔑 Qu’est-ce que c’est ? — C’est …'),
          ('p', "<strong>Qu'est-ce que c'est ?</strong> — <em>C'est un café.</em>"),
          ('p', "<strong>Qu'est-ce que c'est ?</strong> — <em>C'est du thé.</em>"),
          ('p', "<strong>Ce n'est pas du thé.</strong> <strong>Ce n'est pas du thé, mais c'est du café.</strong>"),
          ('p', "<strong>Un café ou un thé ?</strong> — <em>C'est un café ou un thé ?</em>"),
          ('p', 'On dit <strong>un café</strong> (une tasse) et <strong>du thé</strong> (la boisson en général).'),
          ('ins', '✍️ Complète.'),
          ('test', [("… que c'est ? — C'est un café.", ["Qu'est-ce", 'Qui est-ce', 'Où est-ce'], 0), ("Ce n'est pas du thé, … c'est du café.", ['mais', 'ou', 'et'], 0), ("C'est du café … du thé ?", ['ou', 'mais', 'non'], 0)]),
          ('inp', "Posez la question : … que c'est ?"),
        ]),
        ('7. Les articles : défini et indéfini', 'grammar', [
          ('ins', '🔵 masculin · 🟠 féminin · ⚪ pluriel'),
          ('ul', ['Nouveau, non précisé → <strong>un</strong> café, <strong>une</strong> carte, <strong>des</strong> espèces.', 'Connu, précis → <strong>le</strong> café, <strong>la</strong> carte, <strong>les</strong> espèces.', "Devant une voyelle → <strong>l'</strong>addition, <strong>l'</strong>eau."]),
          ('p', 'En français, un nom seul sonne incomplet : on apprend le nom avec son article — <em>un café</em>, <em>une carte</em>.'),
          ('ins', '✍️ Choisis l’article.'),
          ('test', [("… carte, s'il vous plaît.", ['Une', 'Un', 'La'], 0), ("… café, s'il vous plaît.", ['Un', 'Une', 'La'], 0), ('… thé est chaud.', ['Le', 'La', 'Une'], 0)]),
          ('link', 'articles', 'Règle complète : les articles définis et indéfinis'),
        ]),
        ('8. Les sons des mots d’aujourd’hui', 'pronunciation', [
          ('ins', '🔊 Une règle par mot que vous connaissez déjà.'),
          ('ul', ['<strong>bonjour</strong> [bɔ̃ʒuʁ] — <strong>on</strong> est nasal [ɔ̃] ; <strong>ou</strong> = [u] ; le <strong>r</strong> final s’entend.',
                  '<strong>au revoir</strong> [o ʁəvwaʁ] — <strong>au</strong> = [o] ; <strong>oi</strong> = [wa].',
                  '<strong>merci</strong> [mɛʁsi] — <strong>c</strong> devant <strong>i</strong> = [s], jamais [k].',
                  '<strong>oui</strong> [wi] — <strong>ou</strong> devant une voyelle = [w], pas [u].',
                  '<strong>s’il vous plaît</strong> [sil vu plɛ] — <strong>ai</strong> = [ɛ] ; le <strong>t</strong> final est muet.',
                  '<strong>un café</strong> [kafe] — <strong>é</strong> = [e], toujours prononcé, même à la fin. <strong>un thé</strong> [te] — <strong>th</strong> = [t] seulement.']),
          ('ins', '🎧 Écoute. 🔁 Répète. Tous les mots viennent de la leçon.'),
          ('quote', ['bonjour — [bɔ̃ʒuʁ]', 'au revoir — [o ʁəvwaʁ]', 'merci — [mɛʁsi]', 'oui, s’il vous plaît — [wi, sil vu plɛ]', 'un café, un thé — [kafe, te]']),
          ('test', [('Dans « bonjour », « ou » se lit …', ['[u]', '[wa]', '[o]'], 0), ('Dans « s’il vous plaît », le « t » final …', ['ne s’entend pas', 's’entend [t]', 's’entend [s]'], 0), ('Dans « un thé », « th » se lit …', ['[t]', '[θ]', '[s]'], 0)]),
          ('rec', 60),
        ]),
        ('9. Au café : la carte', 'freer-practice', [
          ('ins', '📋 Le menu.'),
          ('img', 'week1/menu-fr.svg', 'Une carte de café avec thé noir, thé vert, expresso, cappuccino et latte', 'La carte'),
                    ('vocab', 'Sur la carte', [{
                                 'word': 'un thé noir',
                                 'icon': 'week1/cafe-4-tea.png',
                                 'pos': 'nom',
                                 'definition': 'du thé sans lait',
                                 'example': "Un thé noir, s'il vous plaît."}, {
                                 'word': 'un thé vert',
                                 'icon': 'week1/cafe-4-tea.png',
                                 'pos': 'nom',
                                 'definition': 'du thé fait avec des feuilles vertes',
                                 'example': "Un thé vert, s'il vous plaît."}, {
                                 'word': 'un expresso',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'nom',
                                 'definition': 'un café petit et fort',
                                 'example': "Un expresso, s'il vous plaît."}, {
                                 'word': 'un cappuccino',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'nom',
                                 'definition': 'un café avec de la mousse de lait',
                                 'example': "Un cappuccino, s'il vous plaît."}, {
                                 'word': 'un latte',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'nom',
                                 'definition': 'un café avec beaucoup de lait',
                                 'example': "Un latte, s'il vous plaît."}]),
          ('ins', '🗣️ Toi = client. Commande.'),
          ('quote', ['A: Bonjour !', 'B: Bonjour ! Un café ou un thé ?', "A: Un cappuccino, s'il vous plaît.", 'B: En espèces ou par carte ?', "A: Par carte, s'il vous plaît.", "B: Merci. D'accord !", 'A: Au revoir !', 'B: Au revoir !']),
          ('rec', 120),
        ]),
        ('10. La fin', 'cool-down', [
          ('ins', '✅ Aujourd’hui tu sais :'),
          ('ul', ['dire bonjour et au revoir ;', 'dire merci et de rien ;', "dire oui, non, s'il vous plaît, pardon ;", "demander « Qu'est-ce que c'est ? » et répondre « C'est … » ;", 'commander un café ou un thé, en espèces ou par carte.']),
          ('ins', '✍️ 3 lignes sur toi.'), ('essay', "Bonjour, je m'appelle … . C'est … . … ou … ?"),
          ('ins', '🏠 À la maison : le dialogue. 2 fois.'),
          ('raw', '<p class="lesson-credit"><small>Images : OpenMoji, CC BY-SA 4.0 (openmoji.org). Illustration du menu : COSYplatform.</small></p>'),
        ]),
    ],
    'it': [
        ('1. Ciao! Mi chiamo …', 'warm-up', [
          ('ins', '👀 Guarda. 🎧 Ascolta.'),
          ('img', 'week1/greeting-1-hello.png', 'Due persone si salutano con la mano', 'Ciao!'),
          ('quote', ['A: Ciao!', 'B: Ciao!', 'A: Mi chiamo Anna. E tu?', 'B: Mi chiamo Nico.', 'A: Piacere!', 'B: Piacere!']),
          ('ins', '🙋 Saluta. Di’ il tuo nome.'), ('inp', 'Ciao, mi chiamo …'), ('ins', '🔁 Ancora una volta. Piano.'),
          ('rec', 60),
        ]),
        ('2. Le prime parole', 'input', [
          ('ins', '🔗 Parola → immagine.'),
          ('match', 'it-w1l1-s2-match', [('week1/greeting-1-hello.png', '1', 'ciao'), ('week1/greeting-2-goodbye.png', '2', 'arrivederci'), ('week1/greeting-3-thank-you.png', '3', 'grazie'), ('week1/greeting-4-welcome.png', '4', 'prego'), ('week1/greeting-5-yes.png', '5', 'sì'), ('week1/greeting-6-no.png', '6', 'no'), ('week1/greeting-7-please.png', '7', 'per favore')]),
          ('ins', '📚 8 parole. Leggi cosa significano.'),
                    ('vocab', 'Parole di oggi', [{
                                 'word': 'ciao',
                                 'icon': 'week1/greeting-1-hello.png',
                                 'pos': 'espressione',
                                 'definition': 'un saluto tra amici, quando arrivi o quando parti',
                                 'example': 'Ciao, Anna!',
                                 'synonyms': 'salve'}, {
                                 'word': 'buongiorno',
                                 'icon': 'week1/greeting-1-hello.png',
                                 'pos': 'espressione',
                                 'definition': 'un saluto educato, di mattina',
                                 'example': 'Buongiorno, signora.',
                                 'synonyms': 'salve'}, {
                                 'word': 'arrivederci',
                                 'icon': 'week1/greeting-2-goodbye.png',
                                 'pos': 'espressione',
                                 'definition': 'un saluto quando si parte',
                                 'example': 'Arrivederci, Nico!',
                                 'synonyms': 'ciao'}, {
                                 'word': 'grazie',
                                 'icon': 'week1/greeting-3-thank-you.png',
                                 'pos': 'espressione',
                                 'definition': 'una parola quando qualcuno ti aiuta',
                                 'example': 'Grazie, Anna.'}, {
                                 'word': 'prego',
                                 'icon': 'week1/greeting-4-welcome.png',
                                 'pos': 'espressione',
                                 'definition': 'la risposta educata a «grazie»',
                                 'example': 'Prego!'}, {
                                 'word': 'sì',
                                 'icon': 'week1/greeting-5-yes.png',
                                 'pos': 'avverbio',
                                 'definition': 'una parola per dire sì',
                                 'example': 'Sì, per favore.'}, {
                                 'word': 'no',
                                 'icon': 'week1/greeting-6-no.png',
                                 'pos': 'avverbio',
                                 'definition': 'una parola per rifiutare',
                                 'example': 'No, grazie.'}, {
                                 'word': 'per favore',
                                 'icon': 'week1/greeting-7-please.png',
                                 'pos': 'espressione',
                                 'definition': 'una parola educata quando chiedi qualcosa',
                                 'example': 'Un caffè, per favore.'}]),
          ('ins', '↔️ Contrari. Unisci le coppie.'),
          ('pairs', 'it-a1-w1-l1-s2-pairs', [('ciao', 'arrivederci'), ('grazie', 'prego'), ('sì', 'no')]),
        ]),
        ('3. Al bar: sei parole nuove', 'input', [
          ('ins', '☕ Il bar. 🔗 Immagine → parola.'),
          ('match', 'it-w1l1-s3-match', [('week1/cafe-1-cash.png', '1', 'dei contanti'), ('week1/cafe-2-card.png', '2', 'una carta'), ('week1/cafe-3-coffee.png', '3', 'un caffè'), ('week1/cafe-4-tea.png', '4', 'un tè'), ('week1/greeting-9-ok.svg', '5', 'va bene'), ('week1/greeting-8-sorry.svg', '6', 'scusi')]),
                    ('vocab', 'Al bar', [{
                                 'word': 'dei contanti',
                                 'icon': 'week1/cafe-1-cash.png',
                                 'pos': 'sostantivo (pl.)',
                                 'definition': 'i soldi in monete e banconote',
                                 'example': 'Contanti o carta?'}, {
                                 'word': 'una carta',
                                 'icon': 'week1/cafe-2-card.png',
                                 'pos': 'sostantivo',
                                 'definition': 'un piccolo rettangolo di plastica per pagare',
                                 'example': 'Con la carta, per favore.'}, {
                                 'word': 'un caffè',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'sostantivo',
                                 'definition': 'una bevanda calda scura, fatta con i chicchi',
                                 'example': 'Un caffè, per favore.'}, {
                                 'word': 'un tè',
                                 'icon': 'week1/cafe-4-tea.png',
                                 'pos': 'sostantivo',
                                 'definition': 'una bevanda calda fatta con le foglie',
                                 'example': 'Un tè o un caffè?'}, {
                                 'word': 'va bene',
                                 'icon': 'week1/greeting-9-ok.svg',
                                 'pos': 'espressione',
                                 'definition': 'una parola per dire «ok»',
                                 'example': 'Va bene! Un caffè.',
                                 'synonyms': 'OK'}, {
                                 'word': 'scusi',
                                 'icon': 'week1/greeting-8-sorry.svg',
                                 'pos': 'espressione',
                                 'definition': 'una parola per scusarsi o per chiedere di ripetere',
                                 'example': 'Scusi, un caffè?'}]),
          ('test', [('Paghi con la …', ['carta', 'caffè', 'tè'], 0), ('Bevi il …', ['caffè', 'contanti', 'carta'], 0)]),
        ]),
        ('4. Il dialogo', 'reading-listening', [
          ('ins', '💬 Leggi. 🎧 Ascolta.'),
          ('quote', ['A: Ciao!', 'B: Buongiorno! Un caffè o un tè?', 'A: Un caffè, per favore.', 'B: Un tè?', 'A: No, un caffè, per favore.', 'B: Scusi, un caffè?', 'A: Sì, per favore.', 'B: Va bene!', 'A: Grazie.', 'B: Prego. In contanti o con la carta?', 'A: Con la carta, per favore.', 'B: Scusi, con la carta?', 'A: Sì, per favore.', 'B: Va bene.', 'A: Grazie!', 'B: Prego. Arrivederci!', 'A: Arrivederci!']),
          ('ins', '❓ Chi dice «grazie»? Chi dice «prego»?'),
        ]),
        ('5. Pratica: il dialogo', 'practice', [
          ('ins', '✅ Capisci?'),
          ('test', [('Che cosa ordina il cliente?', ['un caffè', 'un tè', 'una carta'], 0), ('Contanti o carta?', ['carta', 'contanti', 'caffè'], 0), ('Chi dice «prego»?', ['il cameriere', 'il cliente', 'tutte e due le persone'], 0)]),
          ('ins', '👉 Scegli.'),
          ('select', [('Un caffè, per favore.', True), ('Sì, per favore.', False), ('Grazie.', False)]),
          ('ins', '👥 Leggete: A + B. Poi cambiate.'), ('rec', 120),
        ]),
        ("6. Che cos'è? — È …", 'grammar', [
          ('ins', '🔑 Che cos’è? — È …'), ('p', "<strong>Che cos'è?</strong> — <em>È un caffè.</em>"),
          ('p', "<strong>Che cos'è?</strong> — <em>È del tè.</em>"),
          ('p', '<strong>Non è tè.</strong> <strong>Non è tè, ma è caffè.</strong>'),
          ('p', '<strong>Caffè o tè?</strong> — <em>È caffè o tè?</em>'),
          ('p', 'Diciamo <strong>un caffè</strong> (una tazzina) e <strong>del tè</strong> (la bevanda in generale).'),
          ('ins', '✍️ Completa.'),
          ('test', [('… è? — È un caffè.', ["Che cos'", 'Chi', 'Dove'], 0), ('Non è tè, … è caffè.', ['ma', 'o', 'e'], 0), ('È caffè … tè?', ['o', 'ma', 'no'], 0)]),
          ('inp', 'Fai la domanda: … è?'),
        ]),
        ('7. Gli articoli indeterminativi', 'grammar', [
          ('ins', '🔵 maschile · 🟠 femminile · ⚪ plurale'),
          ('ul', ['<strong>un</strong> caffè, <strong>un</strong> amico — vocale o consonante semplice.', '<strong>uno</strong> studente, <strong>uno</strong> zaino — s + consonante, z, gn, ps.', "<strong>una</strong> carta, <strong>un'</strong>amica — femminile, con apostrofo davanti a vocale.", 'Al plurale: <strong>dei</strong> contanti, <strong>degli</strong> studenti, <strong>delle</strong> carte.']),
          ('p', "L'articolo indeterminativo presenta un nome nuovo, non ancora noto: <em>un caffè</em>, <em>una carta</em>. Non ha plurale: al plurale si usa <em>dei / degli / delle</em>."),
          ('ins', '✍️ Scegli l’articolo.'),
          ('test', [('… carta, per favore.', ['Una', 'Un', 'Uno'], 0), ('… studente, per favore.', ['Uno', 'Un', 'Una'], 0), ('… caffè, per favore.', ['Un', 'Uno', 'Una'], 0)]),
          ('link', 'articoli-indeterminativi', 'Regola completa: gli articoli indeterminativi'),
        ]),
        ('8. I suoni delle parole di oggi', 'pronunciation', [
          ('ins', '🔊 Una regola per ogni parola che già conosci.'),
          ('ul', ['<strong>ciao</strong> [tʃao] — <strong>ci</strong> = [tʃ].',
                  '<strong>buongiorno</strong> [bwonˈdʒorno] — <strong>gi</strong> = [dʒ], mai [g].',
                  '<strong>grazie</strong> [ˈɡrattsje] — <strong>z</strong> = [ts] ; la doppia si tiene.',
                  '<strong>caffè</strong> [kafˈfɛ] — <strong>è</strong> = [ɛ] aperta ; <strong>ff</strong> si sente.',
                  '<strong>sì</strong> [si] — l’accento dice dove batte il tono.',
                  '<strong>scusi</strong> [ˈskuːzi] — <strong>sc</strong> + u = [sk] ; <strong>s</strong> tra vocali = [z].']),
          ('ins', '🎧 Ascolta. 🔁 Ripeti. Tutte le parole sono della lezione.'),
          ('quote', ['ciao — [tʃao]', 'buongiorno — [bwonˈdʒorno]', 'grazie — [ˈɡrattsje]', 'un caffè, un tè — [kafˈfɛ, tɛ]', 'scusi — [ˈskuːzi]']),
          ('test', [('« ciao » comincia con …', ['[tʃ]', '[k]', '[s]'], 0), ('In « caffè » la « e » è …', ['aperta [ɛ]', 'chiusa [e]', 'muta'], 0), ('La « z » di « grazie » suona …', ['[ts]', '[dz]', '[s]'], 0)]),
          ('rec', 60),
        ]),
        ('9. Al bar: il menu', 'freer-practice', [
          ('ins', '📋 Il menù.'),
          ('img', 'week1/menu-it.svg', 'Un menu del bar con tè nero, tè verde, espresso, cappuccino e latte', 'Il menu'),
                    ('vocab', 'Nel menu', [{
                                 'word': 'un tè nero',
                                 'icon': 'week1/cafe-4-tea.png',
                                 'pos': 'sostantivo',
                                 'definition': 'tè senza latte',
                                 'example': 'Un tè nero, per favore.'}, {
                                 'word': 'un tè verde',
                                 'icon': 'week1/cafe-4-tea.png',
                                 'pos': 'sostantivo',
                                 'definition': 'tè fatto con foglie verdi',
                                 'example': 'Un tè verde, per favore.'}, {
                                 'word': 'un espresso',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'sostantivo',
                                 'definition': 'un caffè piccolo e forte',
                                 'example': 'Un espresso, per favore.'}, {
                                 'word': 'un cappuccino',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'sostantivo',
                                 'definition': 'caffè con latte caldo e schiuma',
                                 'example': 'Un cappuccino, per favore.'}, {
                                 'word': 'un latte',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'sostantivo',
                                 'definition': 'caffè con molto latte caldo',
                                 'example': 'Un latte, per favore.'}]),
          ('ins', '🗣️ Tu = cliente. Ordina.'),
          ('quote', ['A: Ciao!', 'B: Buongiorno! Un caffè o un tè?', 'A: Un cappuccino, per favore.', 'B: In contanti o con la carta?', 'A: Con la carta, per favore.', 'B: Grazie. Va bene!', 'A: Arrivederci!', 'B: Arrivederci!']),
          ('rec', 120),
        ]),
        ('10. La fine', 'cool-down', [
          ('ins', '✅ Oggi sai:'),
          ('ul', ['salutare e dire arrivederci;', 'dire grazie e prego;', 'dire sì, no, per favore, scusi;', "chiedere «Che cos'è?» e rispondere «È …»;", 'ordinare un caffè o un tè, in contanti o con la carta.']),
          ('ins', '✍️ 3 righe su di te.'), ('essay', 'Ciao, mi chiamo … . È … . … o … ?'),
          ('ins', '🏠 A casa: il dialogo. 2 volte.'),
          ('raw', '<p class="lesson-credit"><small>Immagini: OpenMoji, CC BY-SA 4.0 (openmoji.org). Illustrazione del menù: COSYplatform.</small></p>'),
        ]),
    ],
    'ru': [
        ('1. Здравствуйте! Меня зовут …', 'warm-up', [
          ('ins', '👀 Смотри. 🎧 Слушай.'),
          ('img', 'week1/greeting-1-hello.png', 'Два человека приветствуют друг друга', 'Здравствуйте!'),
          ('quote', ['A: Здравствуйте!', 'B: Здравствуйте!', 'A: Меня зовут Анна. А вас?', 'B: Меня зовут Нико.', 'A: Очень приятно.', 'B: Очень приятно.']),
          ('ins', '🙋 Поздоровайся. Скажи имя.'), ('inp', 'Здравствуйте, меня зовут …'), ('ins', '🔁 Ещё раз. Медленно.'),
          ('rec', 60),
        ]),
        ('2. Первые слова', 'input', [
          ('ins', '🔗 Слово → картинка.'),
          ('match', 'ru-w1l1-s2-match', [('week1/greeting-1-hello.png', '1', 'здравствуйте'), ('week1/greeting-2-goodbye.png', '2', 'до свидания'), ('week1/greeting-3-thank-you.png', '3', 'спасибо'), ('week1/greeting-4-welcome.png', '4', 'пожалуйста'), ('week1/greeting-5-yes.png', '5', 'да'), ('week1/greeting-6-no.png', '6', 'нет')]),
          ('ins', '📚 7 слов. Прочитай значение.'),
                    ('vocab', 'Слова урока', [{
                                 'word': 'здравствуйте',
                                 'icon': 'week1/greeting-1-hello.png',
                                 'pos': 'фраза',
                                 'definition': 'вежливое слово при встрече',
                                 'example': 'Здравствуйте, Анна!',
                                 'synonyms': 'привет'}, {
                                 'word': 'привет',
                                 'icon': 'week1/greeting-1-hello.png',
                                 'pos': 'фраза',
                                 'definition': 'слово при встрече с другом',
                                 'example': 'Привет, Нико!',
                                 'synonyms': 'здравствуйте'}, {
                                 'word': 'до свидания',
                                 'icon': 'week1/greeting-2-goodbye.png',
                                 'pos': 'фраза',
                                 'definition': 'слово, когда вы уходите',
                                 'example': 'До свидания, Анна!',
                                 'synonyms': 'пока'}, {
                                 'word': 'спасибо',
                                 'icon': 'week1/greeting-3-thank-you.png',
                                 'pos': 'фраза',
                                 'definition': 'слово, когда вам помогают',
                                 'example': 'Спасибо, Анна.'}, {
                                 'word': 'пожалуйста',
                                 'icon': 'week1/greeting-4-welcome.png',
                                 'pos': 'фраза',
                                 'definition': 'вежливый ответ на «спасибо» и вежливое слово в просьбе',
                                 'example': 'Пожалуйста! Кофе, пожалуйста.'}, {
                                 'word': 'да',
                                 'icon': 'week1/greeting-5-yes.png',
                                 'pos': 'частица',
                                 'definition': 'слово согласия',
                                 'example': 'Да, пожалуйста.'}, {
                                 'word': 'нет',
                                 'icon': 'week1/greeting-6-no.png',
                                 'pos': 'частица',
                                 'definition': 'слово отказа',
                                 'example': 'Нет, спасибо.'}]),
          ('ins', '↔️ Антонимы. Соедини пары.'),
          ('pairs', 'ru-a1-w1-l1-s2-pairs', [('здравствуйте', 'до свидания'), ('спасибо', 'пожалуйста'), ('да', 'нет')]),
        ]),
        ('3. В кафе: шесть новых слов', 'input', [
          ('ins', '☕ Кафе. 🔗 Картинка → слово.'),
          ('match', 'ru-w1l1-s3-match', [('week1/cafe-1-cash.png', '1', 'наличные'), ('week1/cafe-2-card.png', '2', 'карта'), ('week1/cafe-3-coffee.png', '3', 'кофе'), ('week1/cafe-4-tea.png', '4', 'чай'), ('week1/greeting-9-ok.svg', '5', 'хорошо'), ('week1/greeting-8-sorry.svg', '6', 'извините')]),
                    ('vocab', 'В кафе', [{
                                 'word': 'наличные',
                                 'icon': 'week1/cafe-1-cash.png',
                                 'pos': 'существительное (мн. ч.)',
                                 'definition': 'деньги монетами и купюрами',
                                 'example': 'Наличные или карта?'}, {
                                 'word': 'карта',
                                 'icon': 'week1/cafe-2-card.png',
                                 'pos': 'существительное (ж. р.)',
                                 'definition': 'маленькая пластиковая карточка для оплаты',
                                 'example': 'Картой, пожалуйста.'}, {
                                 'word': 'кофе',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'существительное (м. р.)',
                                 'definition': 'горячий тёмный напиток из зёрен',
                                 'example': 'Кофе, пожалуйста.'}, {
                                 'word': 'чай',
                                 'icon': 'week1/cafe-4-tea.png',
                                 'pos': 'существительное (м. р.)',
                                 'definition': 'горячий напиток из листьев',
                                 'example': 'Чай или кофе?'}, {
                                 'word': 'хорошо',
                                 'icon': 'week1/greeting-9-ok.svg',
                                 'pos': 'наречие',
                                 'definition': 'слово «ладно, нормально»',
                                 'example': 'Хорошо! Один кофе.',
                                 'synonyms': 'ладно'}, {
                                 'word': 'извините',
                                 'icon': 'week1/greeting-8-sorry.svg',
                                 'pos': 'фраза',
                                 'definition': 'слово, чтобы извиниться или переспросить',
                                 'example': 'Извините, кофе?',
                                 'synonyms': 'простите'}]),
          ('test', [('Вы платите …', ['картой', 'кофе', 'чаем'], 0), ('Вы пьёте …', ['кофе', 'наличные', 'карту'], 0)]),
        ]),
        ('4. Диалог', 'reading-listening', [
          ('ins', '💬 Читай. 🎧 Слушай.'),
          ('quote', ['A: Здравствуйте!', 'B: Здравствуйте! Кофе или чай?', 'A: Кофе, пожалуйста.', 'B: Чай?', 'A: Нет, кофе, пожалуйста.', 'B: Извините, кофе?', 'A: Да, пожалуйста.', 'B: Хорошо!', 'A: Спасибо.', 'B: Пожалуйста. Наличные или карта?', 'A: Карта, пожалуйста.', 'B: Извините, карта?', 'A: Да, пожалуйста.', 'B: Хорошо.', 'A: Спасибо!', 'B: Пожалуйста. До свидания!', 'A: До свидания!']),
          ('ins', '❓ Кто говорит «спасибо»? Кто «пожалуйста»?'),
        ]),
        ('5. Практика: диалог', 'practice', [
          ('ins', '✅ Ты понимаешь?'),
          ('test', [('Что заказывает клиент?', ['кофе', 'чай', 'карту'], 0), ('Наличные или карта?', ['карта', 'наличные', 'кофе'], 0), ('Кто говорит «пожалуйста»?', ['официант', 'клиент', 'оба человека'], 0)]),
          ('ins', '👉 Выбери.'),
          ('select', [('Кофе, пожалуйста.', True), ('Да, пожалуйста.', False), ('Спасибо.', False)]),
          ('ins', '👥 Читайте: А + Б. Потом поменяйтесь.'), ('rec', 120),
        ]),
        ('6. Что это? — Это …', 'grammar', [
          ('ins', '🔑 Что это? — Это …'), ('p', '<strong>Что это?</strong> — <em>Это кофе.</em>'),
          ('p', '<strong>Что это?</strong> — <em>Это чай.</em>'),
          ('p', '<strong>Это не чай.</strong> <strong>Это не чай, а кофе.</strong>'),
          ('p', '<strong>Кофе или чай?</strong> — <em>Это кофе или чай?</em>'),
          ('p', 'В русском нет слова «is»: <strong>Это кофе.</strong> — два слова. После «не» ставим <strong>а</strong>, а не «но».'),
          ('ins', '✍️ Заполни.'),
          ('test', [('… это? — Это кофе.', ['Что', 'Кто', 'Где'], 0), ('Это не чай, … кофе.', ['а', 'или', 'и'], 0), ('Это кофе … чай?', ['или', 'а', 'нет'], 0)]),
          ('inp', 'Задайте вопрос: … это?'),
        ]),
        ('7. Грамматический род', 'grammar', [
          ('ins', '🔵 мужской · 🟠 женский · ⚪ средний'),
          ('ul', ['Мужской (М.) — согласная на конце: стол, студент, чай.', 'Женский (Ж.) — <em>-а/-я</em> на конце: книга, Россия, карта.', 'Средний (Ср.) — <em>-о/-е</em> на конце: окно, море, меню.']),
          ('p', 'Род виден по последней букве слова, поэтому учим слово целиком: <em>карта</em> (ж. р.), <em>чай</em> (м. р.). Артиклей в русском нет — разницу «какая-то книга / та самая книга» передаёт контекст. «Кофе» — исключение: мужской род.'),
          ('ins', '✍️ Выбери слово.'),
          ('test', [('Какое слово женского рода?', ['карта', 'чай', 'молоко'], 0), ('Какое слово среднего рода?', ['меню', 'карта', 'кофе'], 0), ('«Кофе» — какой род?', ['мужской', 'женский', 'средний'], 0)]),
          ('link', 'grammaticheskiy-rod', 'Полное правило: грамматический род'),
        ]),
        ('8. Звуки сегодняшних слов', 'pronunciation', [
          ('ins', '🔊 Одно правило на каждое слово, которое вы уже знаете.'),
          ('ul', ['<strong>здравствуйте</strong> [ˈzdrastvʊjtʲe] — «в» в «-вств-» слышно; «те» мягкое.',
                  '<strong>спасибо</strong> [spɐˈsibə] — без ударения «о» звучит как [ə] или [ɐ].',
                  '<strong>пожалуйста</strong> [pɐˈʐalʊstə] — в беглой речи «й» исчезает.',
                  '<strong>привет</strong> [prʲɪˈvʲet] — «е» после мягкой согласной = [ʲe]; без ударения → [ɪ].',
                  '<strong>кофе</strong> [ˈkofʲɪ] — конечное «е» звучит как [ɪ].',
                  '<strong>чай</strong> [tɕaj] — «ч» всегда мягкое [tɕ].']),
          ('ins', '🎧 Слушай. 🔁 Повторяй. Все слова — из урока.'),
          ('quote', ['здравствуйте — [ˈzdrastvʊjtʲe]', 'спасибо — [spɐˈsibə]', 'пожалуйста — [pɐˈʐalʊstə]', 'привет — [prʲɪˈvʲet]', 'кофе, чай — [ˈkofʲɪ, tɕaj]']),
          ('test', [('В «спасибо» первая «о» звучит как …', ['[ɐ]', '[о]', '[у]'], 0), ('«ч» в «чай» — это …', ['мягкий [tɕ]', 'твёрдый [tʃ]', '[k]'], 0), ('Конечное «е» в «кофе» звучит как …', ['[ɪ]', '[e]', 'не звучит'], 0)]),
          ('rec', 60),
        ]),
        ('9. В кафе: меню', 'freer-practice', [
          ('ins', '📋 Меню.'),
          ('img', 'week1/menu-ru.svg', 'Меню кафе: чёрный чай, зелёный чай, эспрессо, капучино, латте', 'Меню'),
                    ('vocab', 'В меню', [{
                                 'word': 'чёрный чай',
                                 'icon': 'week1/cafe-4-tea.png',
                                 'pos': 'существительное (м. р.)',
                                 'definition': 'чай без молока',
                                 'example': 'Чёрный чай, пожалуйста.'}, {
                                 'word': 'зелёный чай',
                                 'icon': 'week1/cafe-4-tea.png',
                                 'pos': 'существительное (м. р.)',
                                 'definition': 'чай из зелёных листьев',
                                 'example': 'Зелёный чай, пожалуйста.'}, {
                                 'word': 'эспрессо',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'существительное (м. р.)',
                                 'definition': 'маленький крепкий кофе',
                                 'example': 'Эспрессо, пожалуйста.'}, {
                                 'word': 'капучино',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'существительное (ср. р.)',
                                 'definition': 'кофе с горячим молоком и пеной',
                                 'example': 'Капучино, пожалуйста.'}, {
                                 'word': 'латте',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'существительное (ср. р.)',
                                 'definition': 'кофе с большим количеством молока',
                                 'example': 'Латте, пожалуйста.'}]),
          ('ins', '🗣️ Ты = клиент. Закажи.'),
          ('quote', ['A: Здравствуйте!', 'B: Здравствуйте! Кофе или чай?', 'A: Капучино, пожалуйста.', 'B: Наличные или карта?', 'A: Карта, пожалуйста.', 'B: Спасибо. Хорошо!', 'A: До свидания!', 'B: До свидания!']),
          ('rec', 120),
        ]),
        ('10. Конец урока', 'cool-down', [
          ('ins', '✅ Сегодня ты знаешь:'),
          ('ul', ['здороваться и прощаться;', 'говорить «спасибо» и «пожалуйста»;', 'говорить «да», «нет», «извините»;', 'спрашивать «Что это?» и отвечать «Это …»;', 'заказать кофе или чай, платить наличными или картой.']),
          ('ins', '✍️ 3 строки о себе.'), ('essay', 'Здравствуйте, меня зовут … . Это … . … или … ?'),
          ('ins', '🏠 Дома: диалог. 2 раза.'),
          ('raw', '<p class="lesson-credit"><small>Иллюстрации: OpenMoji, CC BY-SA 4.0 (openmoji.org). Меню: COSYplatform.</small></p>'),
        ]),
    ],
    'el': [
        ('1. Γεια σου! Με λένε …', 'warm-up', [
          ('ins', '👀 Κοίτα. 🎧 Άκου.'),
          ('img', 'week1/greeting-1-hello.png', 'Δύο άνθρωποι χαιρετούν ο ένας τον άλλο', 'Γεια σου!'),
          ('quote', ['A: Γεια σου!', 'B: Γεια σου!', 'A: Με λένε Άννα. Εσύ;', 'B: Με λένε Νίκο.', 'A: Χάρηκα!', 'B: Χάρηκα!']),
          ('ins', '🙋 Χαιρέτα. Πες το όνομά σου.'), ('inp', 'Γεια σου, με λένε …'), ('ins', '🔁 Άλλη μια φορά. Αργά.'),
          ('rec', 60),
        ]),
        ('2. Οι πρώτες λέξεις', 'input', [
          ('ins', '🔗 Λέξη → εικόνα.'),
          ('match', 'el-w1l1-s2-match', [('week1/greeting-1-hello.png', '1', 'γεια σου'), ('week1/greeting-2-goodbye.png', '2', 'αντίο'), ('week1/greeting-3-thank-you.png', '3', 'ευχαριστώ'), ('week1/greeting-4-welcome.png', '4', 'παρακαλώ'), ('week1/greeting-5-yes.png', '5', 'ναι'), ('week1/greeting-6-no.png', '6', 'όχι')]),
          ('ins', '📚 7 λέξεις. Διάβασε τι σημαίνουν.'),
                    ('vocab', 'Λέξεις της ημέρας', [{
                                 'word': 'γεια σου',
                                 'icon': 'week1/greeting-1-hello.png',
                                 'pos': 'φράση',
                                 'definition': 'χαιρετισμός σε ένα πρόσωπο',
                                 'example': 'Γεια σου, Άννα!',
                                 'synonyms': 'γεια σας'}, {
                                 'word': 'γεια σας',
                                 'icon': 'week1/greeting-1-hello.png',
                                 'pos': 'φράση',
                                 'definition': 'χαιρετισμός σε πολλά πρόσωπα ή ευγενικά',
                                 'example': 'Γεια σας, κύριε.',
                                 'synonyms': 'γεια σου'}, {
                                 'word': 'αντίο',
                                 'icon': 'week1/greeting-2-goodbye.png',
                                 'pos': 'φράση',
                                 'definition': 'λέξη όταν φεύγεις',
                                 'example': 'Αντίο, Νίκο!',
                                 'synonyms': 'γεια σας'}, {
                                 'word': 'ευχαριστώ',
                                 'icon': 'week1/greeting-3-thank-you.png',
                                 'pos': 'φράση',
                                 'definition': 'λέξη όταν κάποιος σε βοηθάει',
                                 'example': 'Ευχαριστώ, Άννα.'}, {
                                 'word': 'παρακαλώ',
                                 'icon': 'week1/greeting-7-please.png',
                                 'pos': 'φράση',
                                 'definition': 'ευγενική απάντηση στο «ευχαριστώ» και ευγενική λέξη στην παράκληση',
                                 'example': 'Παρακαλώ! Έναν καφέ, παρακαλώ.'}, {
                                 'word': 'ναι',
                                 'icon': 'week1/greeting-5-yes.png',
                                 'pos': 'μόριο',
                                 'definition': 'λέξη συμφωνίας',
                                 'example': 'Ναι, παρακαλώ.'}, {
                                 'word': 'όχι',
                                 'icon': 'week1/greeting-6-no.png',
                                 'pos': 'μόριο',
                                 'definition': 'λέξη άρνησης',
                                 'example': 'Όχι, ευχαριστώ.'}]),
          ('ins', '↔️ Αντίθετα. Ένωσε τα ζεύγη.'),
          ('pairs', 'el-a1-w1-l1-s2-pairs', [('γεια σου', 'αντίο'), ('ευχαριστώ', 'παρακαλώ'), ('ναι', 'όχι')]),
        ]),
        ('3. Στο καφέ: έξι νέες λέξεις', 'input', [
          ('ins', '☕ Καφές. 🔗 Εικόνα → λέξη.'),
          ('match', 'el-w1l1-s3-match', [('week1/cafe-1-cash.png', '1', 'μετρητά'), ('week1/cafe-2-card.png', '2', 'μια κάρτα'), ('week1/cafe-3-coffee.png', '3', 'έναν καφέ'), ('week1/cafe-4-tea.png', '4', 'ένα τσάι'), ('week1/greeting-9-ok.svg', '5', 'εντάξει'), ('week1/greeting-8-sorry.svg', '6', 'συγνώμη')]),
                    ('vocab', 'Στο καφέ', [{
                                 'word': 'μετρητά',
                                 'icon': 'week1/cafe-1-cash.png',
                                 'pos': 'ουσιαστικό (πληθ.)',
                                 'definition': 'χρήματα σε κέρματα και χαρτονομίσματα',
                                 'example': 'Μετρητά ή κάρτα;'}, {
                                 'word': 'μια κάρτα',
                                 'icon': 'week1/cafe-2-card.png',
                                 'pos': 'ουσιαστικό',
                                 'definition': 'μικρή πλαστική κάρτα για πληρωμή',
                                 'example': 'Κάρτα, παρακαλώ.'}, {
                                 'word': 'έναν καφέ',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'ουσιαστικό',
                                 'definition': 'ζεστό σκούρο ρόφημα από κόκκους',
                                 'example': 'Έναν καφέ, παρακαλώ.'}, {
                                 'word': 'ένα τσάι',
                                 'icon': 'week1/cafe-4-tea.png',
                                 'pos': 'ουσιαστικό',
                                 'definition': 'ζεστό ρόφημα από φύλλα',
                                 'example': 'Τσάι ή καφές;'}, {
                                 'word': 'εντάξει',
                                 'icon': 'week1/greeting-9-ok.svg',
                                 'pos': 'επίρρημα',
                                 'definition': 'λέξη για «ok, καλά»',
                                 'example': 'Εντάξει! Έναν καφέ.',
                                 'synonyms': 'καλά'}, {
                                 'word': 'συγνώμη',
                                 'icon': 'week1/greeting-8-sorry.svg',
                                 'pos': 'φράση',
                                 'definition': 'λέξη για συγγνώμη ή για να ρωτήσεις ξανά',
                                 'example': 'Συγνώμη, έναν καφέ;'}]),
          ('test', [('Πληρώνεις με …', ['κάρτα', 'καφέ', 'τσάι'], 0), ('Πίνεις …', ['καφέ', 'μετρητά', 'κάρτα'], 0)]),
        ]),
        ('4. Ο διάλογος', 'reading-listening', [
          ('ins', '💬 Διάβασε. 🎧 Άκου.'),
          ('quote', ['A: Γεια σου!', 'B: Γεια σας, καφές ή τσάι;', 'A: Έναν καφέ, παρακαλώ.', 'B: Ένα τσάι;', 'A: Όχι, έναν καφέ, παρακαλώ.', 'B: Συγνώμη, έναν καφέ;', 'A: Ναι, παρακαλώ.', 'B: Εντάξει!', 'A: Ευχαριστώ.', 'B: Παρακαλώ. Μετρητά ή κάρτα;', 'A: Κάρτα, παρακαλώ.', 'B: Συγνώμη, κάρτα;', 'A: Ναι, παρακαλώ.', 'B: Εντάξει.', 'A: Ευχαριστώ!', 'B: Παρακαλώ. Αντίο!', 'A: Αντίο!']),
          ('ins', '❓ Ποιος λέει «ευχαριστώ»; Ποιος «παρακαλώ»;'),
        ]),
        ('5. Πρακτική: ο διάλογος', 'practice', [
          ('ins', '✅ Κατάλαβες;'),
          ('test', [('Τι παραγγέλνει ο πελάτης;', ['έναν καφέ', 'ένα τσάι', 'μια κάρτα'], 0), ('Μετρητά ή κάρτα;', ['κάρτα', 'μετρητά', 'καφές'], 0), ('Ποιος λέει «παρακαλώ»;', ['ο σερβιτόρος', 'ο πελάτης', 'και οι δύο άνθρωποι'], 0)]),
          ('ins', '👉 Διάλεξε.'),
          ('select', [('Έναν καφέ, παρακαλώ.', True), ('Ναι, παρακαλώ.', False), ('Ευχαριστώ.', False)]),
          ('ins', '👥 Διαβάστε: A + B. Μετά αλλάξτε.'), ('rec', 120),
        ]),
        ('6. Τι είναι; — Είναι …', 'grammar', [
          ('ins', '🔑 Τι είναι; — Είναι …'), ('p', '<strong>Τι είναι;</strong> — <em>Είναι καφές.</em>'),
          ('p', '<strong>Τι είναι;</strong> — <em>Είναι τσάι.</em>'),
          ('p', '<strong>Δεν είναι τσάι.</strong> <strong>Δεν είναι τσάι, αλλά είναι καφές.</strong>'),
          ('p', '<strong>Καφές ή τσάι;</strong> — <em>Είναι καφές ή τσάι;</em>'),
          ('p', 'Το <strong>δεν</strong> μπαίνει πριν από το ρήμα: δεν είναι. Το <strong>αλλά</strong> φέρνει την αντίθεση, το <strong>ή</strong> την επιλογή.'),
          ('ins', '✍️ Συμπλήρωσε.'),
          ('test', [('… είναι; — Είναι καφές.', ['Τι', 'Ποιος', 'Πού'], 0), ('Δεν είναι τσάι, … είναι καφές.', ['αλλά', 'ή', 'και'], 0), ('Είναι καφές … τσάι;', ['ή', 'αλλά', 'όχι'], 0)]),
          ('inp', 'Κάνε την ερώτηση: … είναι;'),
        ]),
        ('7. Το άρθρο: ο, η, το · ένας, μια, ένα', 'grammar', [
          ('ins', '🔵 αρσενικό · 🟠 θηλυκό · ⚪ ουδέτερο'),
          ('ul', ['Αόριστο, κάτι νέο: <strong>ένας</strong> καφές, <strong>μια</strong> κάρτα, <strong>ένα</strong> τσάι.', 'Οριστικό, κάτι γνωστό: <strong>ο</strong> καφές, <strong>η</strong> κάρτα, <strong>το</strong> τσάι.', 'Στην αιτιατική: <strong>τον</strong> καφέ, <strong>έναν</strong> καφέ — <em>έναν καφέ, παρακαλώ</em>.', 'Το αόριστο δεν έχει πληθυντικό: <strong>τα</strong> μετρητά.']),
          ('p', "Το άρθρο δείχνει γένος, αριθμό και πτώση, γι' αυτό μαθαίνουμε τη λέξη με το άρθρο της: <em>μια κάρτα</em>, <em>έναν καφέ</em>."),
          ('ins', '✍️ Διάλεξε το άρθρο.'),
          ('test', [('… κάρτα, παρακαλώ.', ['Μια', 'Έναν', 'Ένα'], 0), ('… καφέ, παρακαλώ.', ['Έναν', 'Μια', 'Ένα'], 0), ('… τσάι, παρακαλώ.', ['Ένα', 'Έναν', 'Μια'], 0)]),
          ('link', 'arthra-oristiko-kai-aoristo', 'Ολόκληρος ο κανόνας: το οριστικό και το αόριστο άρθρο'),
        ]),
        ('8. Οι ήχοι των σημερινών λέξεων', 'pronunciation', [
          ('ins', '🔊 Ένας κανόνας για κάθε λέξη που ξέρετε ήδη.'),
          ('ul', ['<strong>γεια σου</strong> [ˈʝa su] — το <strong>γ</strong> πριν από ε = [ʝ], όχι [g].',
                  '<strong>ευχαριστώ</strong> [efxariˈsto] — <strong>ευ</strong> = [ef] πριν από άηχο σύμφωνο.',
                  '<strong>παρακαλώ</strong> [parakaˈlo] — ο τόνος δείχνει πού δυναμώνει η φωνή.',
                  '<strong>ναι</strong> [ne] — <strong>αι</strong> = [e].',
                  '<strong>όχι</strong> [ˈoçi] — το <strong>χ</strong> πριν από ι = [ç], όχι [x].',
                  '<strong>τσάι</strong> [ˈtsai] — <strong>τσ</strong> = [ts] · <strong>καφές</strong> [kaˈfes] — τελικό <strong>ς</strong> = [s].']),
          ('ins', '🎧 Άκου. 🔁 Επανάλαβε. Όλες οι λέξεις είναι από το μάθημα.'),
          ('quote', ['γεια σου — [ˈʝa su]', 'ευχαριστώ — [efxariˈsto]', 'παρακαλώ — [parakaˈlo]', 'ναι, όχι — [ne, ˈoçi]', 'έναν καφέ, ένα τσάι — [ˈkaˈfe, ˈtsai]']),
          ('test', [('Το «γ» στο «γεια» ακούγεται σαν …', ['[ʝ]', '[g]', '[j] του «joue»'], 0), ('Το «χ» στο «όχι» είναι …', ['απαλό [ç]', 'σκληρό [x]', '[k]'], 0), ('Το «τσ» στο «τσάι» είναι …', ['[ts]', '[tʃ]', '[s]'], 0)]),
          ('rec', 60),
        ]),
        ('9. Στο καφέ: το μενού', 'freer-practice', [
          ('ins', '📋 Μενού. Διάβασε τα ροφήματα.'),
          ('img', 'week1/menu-el.svg', 'Μενού καφέ με μαύρο τσάι, πράσινο τσάι, εσπρέσο, καπουτσίνο και λάτε', 'Το μενού'),
                    ('vocab', 'Στο μενού', [{
                                 'word': 'ένα μαύρο τσάι',
                                 'icon': 'week1/cafe-4-tea.png',
                                 'pos': 'ουσιαστικό',
                                 'definition': 'τσάι χωρίς γάλα',
                                 'example': 'Ένα μαύρο τσάι, παρακαλώ.'}, {
                                 'word': 'ένα πράσινο τσάι',
                                 'icon': 'week1/cafe-4-tea.png',
                                 'pos': 'ουσιαστικό',
                                 'definition': 'τσάι από πράσινα φύλλα',
                                 'example': 'Ένα πράσινο τσάι, παρακαλώ.'}, {
                                 'word': 'έναν εσπρέσο',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'ουσιαστικό',
                                 'definition': 'μικρός, δυνατός καφές',
                                 'example': 'Έναν εσπρέσο, παρακαλώ.'}, {
                                 'word': 'έναν καπουτσίνο',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'ουσιαστικό',
                                 'definition': 'καφές με ζεστό γάλα και αφρό',
                                 'example': 'Έναν καπουτσίνο, παρακαλώ.'}, {
                                 'word': 'ένα λάτε',
                                 'icon': 'week1/cafe-3-coffee.png',
                                 'pos': 'ουσιαστικό',
                                 'definition': 'καφές με πολύ ζεστό γάλα',
                                 'example': 'Ένα λάτε, παρακαλώ.'}]),
          ('ins', '🗣️ Εσύ = πελάτης. Παραγγείλε.'),
          ('quote', ['A: Γεια σου!', 'B: Γεια σας! Καφές ή τσάι;', 'A: Έναν καπουτσίνο, παρακαλώ.', 'B: Μετρητά ή κάρτα;', 'A: Κάρτα, παρακαλώ.', 'B: Ευχαριστώ. Εντάξει!', 'A: Αντίο!', 'B: Αντίο!']),
          ('rec', 120),
        ]),
        ('10. Το τέλος', 'cool-down', [
          ('ins', '✅ Σήμερα ξέρεις:'),
          ('ul', ['να λες γεια σου και αντίο·', 'να λες ευχαριστώ και παρακαλώ·', 'να λες ναι, όχι, συγνώμη·', 'να ρωτάς «Τι είναι;» και να απαντάς «Είναι …»·', 'να παραγγέλνεις καφέ ή τσάι, με μετρητά ή κάρτα.']),
          ('ins', '✍️ 3 γραμμές για σένα.'), ('essay', 'Γεια σου, με λένε … . Είναι … . … ή … ;'),
          ('ins', '🏠 Σπίτι: ο διάλογος. 2 φορές.'),
          ('raw', '<p class="lesson-credit"><small>Εικόνες: OpenMoji, CC BY-SA 4.0 (openmoji.org). Το μενού: COSYplatform.</small></p>'),
        ]),
    ],
}

LINKS = {
  'en': {
    'hello': 'en:hello:interjection',
    'goodbye': 'en:goodbye:interjection',
    'thank you': 'en:thank-you:phrase',
    "you're welcome": 'en:you-re-welcome:phrase',
    'yes': 'en:yes:interjection',
    'no': 'en:no:interjection',
    'please': 'en:please:interjection',
    'sorry': 'en:sorry:interjection',
    'cash': 'en:cash:noun',
    'card': 'en:card:noun',
    'coffee': 'en:coffee:noun',
    'tea': 'en:tea:noun',
    'black tea': 'en:black-tea:noun',
    'green tea': 'en:green-tea:noun',
    'espresso': 'en:espresso:noun',
  },
  'fr': {
    'bonjour': 'fr:bonjour:interjection',
    'au revoir': 'fr:au-revoir:phrase',
    'merci': 'fr:merci:interjection',
    'de rien': 'fr:de-rien:phrase',
    'oui': 'fr:oui:interjection',
    'non': 'fr:non:interjection',
    "s'il vous plaît": 'fr:s-il-vous-plait:phrase',
    "d'accord": 'fr:d-accord:phrase',
    'pardon': 'fr:pardon:interjection',
    'des espèces': 'fr:especes:noun',
    'un café': 'fr:cafe:noun',
    'un thé': 'fr:the:noun',
    'un thé vert': 'fr:the-vert:noun',
  },
  'it': {
    'ciao': 'it:ciao:interjection',
    'buongiorno': 'it:buongiorno:interjection',
    'arrivederci': 'it:arrivederci:interjection',
    'grazie': 'it:grazie:interjection',
    'prego': 'it:prego:interjection',
    'sì': 'it:si:interjection',
    'no': 'it:no:interjection',
    'per favore': 'it:per-favore:phrase',
    'scusi': 'it:scusi:interjection',
    'dei contanti': 'it:contanti:noun',
    'un caffè': 'it:caffe:noun',
    'un tè': 'it:te:noun',
    'un espresso': 'it:caffe-espresso:noun',
    'un cappuccino': 'it:cappuccino:noun',
  },
  'ru': {
    'здравствуйте': 'ru:zdravstvuite:interjection',
    'привет': 'ru:privet:interjection',
    'до свидания': 'ru:do-svidaniya:phrase',
    'спасибо': 'ru:spasibo:interjection',
    'пожалуйста': 'ru:pozhaluista:interjection',
    'да': 'ru:da:interjection',
    'нет': 'ru:net:particle',
    'извините': 'ru:izvinite:interjection',
    'наличные': 'ru:nalichnye:noun',
    'кофе': 'ru:kofe:noun',
    'чай': 'ru:chai:noun',
  },
  'el': {
    'γεια σου': 'el:geia-sou:phrase',
    'αντίο': 'el:antio:interjection',
    'ευχαριστώ': 'el:efcharisto:interjection',
    'παρακαλώ': 'el:parakalo-welcome:interjection',
    'ναι': 'el:nai:interjection',
    'όχι': 'el:ochi:interjection',
    'συγνώμη': 'el:syggnomi:interjection',
    'μετρητά': 'el:metrita:noun',
    'μια κάρτα': 'el:karta:noun',
    'έναν καφέ': 'el:kafes:noun',
    'ένα τσάι': 'el:tsai:noun',
  },
}

# The ten-word matching on the café page: every word of the week against what it does, in the
# lesson's own language. A beginner who has just met « merci » can still read « quand on nous aide »,
# and the pairing rehearses the definition without putting a translation in front of them.
REVIEW = {
    'en': [('hello', 'when you arrive'), ('goodbye', 'when you leave'),
           ('thank you', 'when someone helps you'), ('please', 'when you ask for something'),
           ('yes', 'you agree'), ('no', 'you disagree'),
           ('cash', 'coins and notes'), ('card', 'you pay with it'),
           ('coffee', 'hot, brown, from beans'), ('tea', 'hot, from leaves')],
    'fr': [('bonjour', 'quand on arrive'), ('au revoir', 'quand on part'),
           ('merci', 'quand on nous aide'), ('s’il vous plaît', 'quand on demande'),
           ('oui', 'on est d’accord'), ('non', 'on refuse'),
           ('des espèces', 'pièces et billets'), ('une carte', 'on paie avec'),
           ('un café', 'chaud, brun, des grains'), ('un thé', 'chaud, des feuilles')],
    'it': [('ciao', 'quando arrivi'), ('arrivederci', 'quando parti'),
           ('grazie', 'quando ti aiutano'), ('per favore', 'quando chiedi'),
           ('sì', 'sei d’accordo'), ('no', 'rifiuti'),
           ('dei contanti', 'monete e banconote'), ('una carta', 'paghi con questa'),
           ('un caffè', 'caldo, scuro, dai chicchi'), ('un tè', 'caldo, dalle foglie')],
    'ru': [('здравствуйте', 'когда приходите'), ('до свидания', 'когда уходите'),
           ('спасибо', 'когда вам помогают'), ('пожалуйста', 'когда просите'),
           ('да', 'вы соглашаетесь'), ('нет', 'вы отказываетесь'),
           ('наличные', 'монеты и купюры'), ('карта', 'ею платят'),
           ('кофе', 'горячий, тёмный, из зёрен'), ('чай', 'горячий, из листьев')],
    'el': [('γεια σου', 'όταν έρχεσαι'), ('αντίο', 'όταν φεύγεις'),
           ('ευχαριστώ', 'όταν σε βοηθούν'), ('παρακαλώ', 'όταν ζητάς'),
           ('ναι', 'συμφωνείς'), ('όχι', 'αρνείσαι'),
           ('μετρητά', 'κέρματα και χαρτονομίσματα'), ('μια κάρτα', 'πληρώνεις μ’ αυτήν'),
           ('έναν καφέ', 'ζεστό, σκούρο, από κόκκους'), ('ένα τσάι', 'ζεστό, από φύλλα')],
}

REVIEW_LABEL = {
    'en': '↔️ Ten words: join each word with what it does.',
    'fr': '↔️ Dix mots : relie chaque mot à ce qu’il fait.',
    'it': '↔️ Dieci parole: unisci ogni parola a ciò che fa.',
    'ru': '↔️ Десять слов: соедини слово с тем, что оно делает.',
    'el': '↔️ Δέκα λέξεις: ένωσε κάθε λέξη μ’ αυτό που κάνει.',
}

# Three checks on the menu page, then the dialogue read in pairs before the recording.
MENU = {
    'en': [('You want a small, strong coffee. You order …', ['an espresso', 'a latte', 'a green tea'], 0),
           ('A cappuccino is coffee with …', ['hot milk on top', 'cold water', 'sugar only'], 0),
           ('Which one is tea?', ['green tea', 'espresso', 'latte'], 0)],
    'fr': [('Tu veux un café petit et fort. Tu commandes …', ['un expresso', 'un latte', 'un thé vert'], 0),
           ('Un cappuccino, c’est un café avec …', ['de la mousse de lait', 'de l’eau froide', 'du sucre seulement'], 0),
           ('Lequel est un thé ?', ['le thé vert', 'l’expresso', 'le latte'], 0)],
    'it': [('Vuoi un caffè piccolo e forte. Ordini …', ['un espresso', 'un latte', 'un tè verde'], 0),
           ('Un cappuccino è un caffè con …', ['latte caldo sopra', 'acqua fredda', 'solo zucchero'], 0),
           ('Quale è un tè?', ['il tè verde', 'l’espresso', 'il latte'], 0)],
    'ru': [('Вы хотите маленький крепкий кофе. Вы заказываете …', ['эспрессо', 'латте', 'зелёный чай'], 0),
           ('Капучино — это кофе с …', ['горячим молоком', 'холодной водой', 'только сахаром'], 0),
           ('Что из этого — чай?', ['зелёный чай', 'эспрессо', 'латте'], 0)],
    'el': [('Θέλεις έναν μικρό, δυνατό καφέ. Παραγγέλνεις …', ['έναν εσπρέσο', 'ένα λάτε', 'ένα πράσινο τσάι'], 0),
           ('Ο καπουτσίνο είναι καφές με …', ['ζεστό γάλα από πάνω', 'κρύο νερό', 'μόνο ζάχαρη'], 0),
           ('Ποιο είναι τσάι;', ['το πράσινο τσάι', 'ο εσπρέσο', 'το λάτε'], 0)],
}

MENU_ASK = {
    'en': '👥 Read the dialogue again: A orders, B answers. Then swap.',
    'fr': '👥 Relis le dialogue : A commande, B répond. Puis changez.',
    'it': '👥 Rileggi il dialogo: A ordina, B risponde. Poi cambiate.',
    'ru': '👥 Прочитай диалог ещё раз: A заказывает, B отвечает. Потом поменяйтесь.',
    'el': '👥 Διάβασε ξανά τον διάλογο: ο A παραγγέλνει, ο B απαντά. Μετά αλλάξτε.',
}


def _with_cafe_review(slides, lang):
    title, stage, elements = slides[2]
    extra = [ins(REVIEW_LABEL[lang]), pairs(f'{lang}-w1l1-s3-pairs', REVIEW[lang])]
    return slides[:2] + [(title, stage, list(elements) + extra)] + slides[3:]


def _with_menu_practice(slides, lang):
    out = []
    for title, stage, elements in slides:
        if stage != 'freer-practice':
            out.append((title, stage, elements))
            continue
        before = []
        for element in elements:
            if element.startswith('<cosy-record'):
                before += [ins(MENU_ASK[lang]), test(MENU[lang])]
            before.append(element)
        out.append((title, stage, before))
    return out


def build(lang):
    links = LINKS[lang]
    check_links(lang, links)
    slides = []
    for title, stage, spec in SLIDES[lang]:
        elements = []
        for block in spec:
            if block[0] == 'vocab':
                _, name, rows = block
                rows = [dict(row, cosydata=links[row['word']]) if row['word'] in links else row
                        for row in rows]
                elements.append(vocab(name, lang, rows))
            else:
                elements.append(block_element(block, lang))
        slides.append((title, stage, elements))
    slides = with_table(slides, table(f'{lang}-w1l1-table', hint=TABLE_HINTS[lang], **TABLE[lang]), 0)
    slides = _with_cafe_review(slides, lang)
    slides = _with_menu_practice(slides, lang)
    return Deck(lang, 'w1-l1', SLUGS[lang], TITLES[lang], UNITS[lang], slides, SLIDE_IDS[lang])
