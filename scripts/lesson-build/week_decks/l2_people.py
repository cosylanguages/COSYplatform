"""Week 1 · Lesson 2 — how are you? who is it?

The deck opens on the question the learner answers every lesson: «How are you?» with its three
replies (good, I'm alright, I'm okay), in one exchange on the cover page. Page 2 then revises
lesson 1 on a café menu — the four words are found again on a real card, then used to order.
From page 3 the lesson teaches eight people, «he / she», the article before a job, and the
question that names a person or a thing. English needs no gender, so its deck swaps the two
gendered pairs for «student» and «teacher»; the other four carry both forms as separate pictures.

The slide list is data, not code, because this deck was written by hand before the builder
existed and its order is its own. `LINKS` carries the COSYdata record for every word the export
files with the sense taught here.
"""
from .common import (Deck, MEDIA, TABLE_HINTS, banner_path, block_element, check_links, ins, pairs, table,
                     vocab, with_table)

TABLE = {'en': {'caption': 'a / an / the', 'head': ['Word', 'Article', 'Example'], 'rows': [['a consonant', ('gap', 'a'), 'a café'], ['a vowel', ('gap', 'an'), 'an apple'], ['we both know it', ('gap', 'the'), 'the café']]}, 'fr': {'caption': 'Le genre : le, la, l’', 'head': ['Genre', 'Article', 'Exemple'], 'rows': [['masculin', ('gap', 'le'), 'le café'], ['féminin', ('gap', 'la'), 'la table'], ['devant une voyelle', ('gap', 'l’'), 'l’ami']]}, 'it': {'caption': 'Il genere: il, lo, la, l’', 'head': ['Genere', 'Articolo', 'Esempio'], 'rows': [['maschile', ('gap', 'il'), 'il caffè'], ['maschile + s', ('gap', 'lo'), 'lo studente'], ['femminile', ('gap', 'la'), 'la tavola'], ['vocale', ('gap', 'l’'), 'l’amico']]}, 'ru': {'caption': 'Род: он, она, оно', 'head': ['Род', 'Местоимение', 'Пример'], 'rows': [['мужской', ('gap', 'он'), 'брат'], ['женский', ('gap', 'она'), 'сестра'], ['средний', ('gap', 'оно'), 'окно']]}, 'el': {'caption': 'Το γένος: ο, η, το', 'head': ['Γένος', 'Άρθρο', 'Παράδειγμα'], 'rows': [['αρσενικό', ('gap', 'ο'), 'ο καφές'], ['θηλυκό', ('gap', 'η'), 'η δασκάλα'], ['ουδέτερο', ('gap', 'το'), 'το κρασί']]}}


SLUGS = {
    'en': 'who-is-it',
    'fr': 'qui-est-ce',
    'it': 'chi-e',
    'ru': 'kto-eto',
    'el': 'poios-einai',
}

TITLES = {
    'en': 'Week 1 · Lesson 2 — How are you? Who is it?',
    'fr': 'Semaine 1 · Leçon 2 — Comment vas-tu ? Qui est-ce ?',
    'it': 'Settimana 1 · Lezione 2 — Come stai? Chi è?',
    'ru': 'Неделя 1 · Урок 2 — Как дела? Кто это?',
    'el': 'Εβδομάδα 1 · Μάθημα 2 — Τι κάνεις; Ποιος είναι;',
}

UNITS = {
    'en': 'Week 1 — Who is it?',
    'fr': 'Semaine 1 — Qui est-ce ?',
    'it': 'Settimana 1 — Chi è?',
    'ru': 'Неделя 1 — Кто это?',
    'el': 'Εβδομάδα 1 — Ποιος είναι; Ποια είναι;',
}

SLIDE_IDS = {
    'en': [
        'en-w1l2-s1', 'en-w1l2-menu', 'en-w1l2-s2', 'en-w1l2-s3', 'en-w1l2-s4', 'en-w1l2-s5', 'en-w1l2-s6', 'en-w1l2-s7', 'en-w1l2-s8',
        'en-w1l2-s9', 'en-w1l2-s10', 'en-w1l2-s11',
    ],
    'fr': [
        'fr-w1l2-s1', 'fr-w1l2-menu', 'fr-w1l2-s2', 'fr-w1l2-s3', 'fr-w1l2-s4', 'fr-w1l2-s5', 'fr-w1l2-s6', 'fr-w1l2-s7', 'fr-w1l2-s8',
        'fr-w1l2-s9', 'fr-w1l2-s10', 'fr-w1l2-s11',
    ],
    'it': [
        'it-w1l2-s1', 'it-w1l2-menu', 'it-w1l2-s2', 'it-w1l2-s3', 'it-w1l2-s4', 'it-w1l2-s5', 'it-w1l2-s6', 'it-w1l2-s7', 'it-w1l2-s8',
        'it-w1l2-s9', 'it-w1l2-s10', 'it-w1l2-s11',
    ],
    'ru': [
        'ru-w1l2-s1', 'ru-w1l2-menu', 'ru-w1l2-s2', 'ru-w1l2-s3', 'ru-w1l2-s4', 'ru-w1l2-s5', 'ru-w1l2-s6', 'ru-w1l2-s7', 'ru-w1l2-s8',
        'ru-w1l2-s9', 'ru-w1l2-s10', 'ru-w1l2-s11',
    ],
    'el': [
        'el-w1l2-s1', 'el-w1l2-menu', 'el-w1l2-s2', 'el-w1l2-s3', 'el-w1l2-s4', 'el-w1l2-s5', 'el-w1l2-s6', 'el-w1l2-s7', 'el-w1l2-s8',
        'el-w1l2-s9', 'el-w1l2-s10', 'el-w1l2-s11',
    ],
}

SLIDES = {
    'en': [
        ('1. How are you?', 'warm-up', [
          ('ins', '👀 Look. 🎧 Listen.'),
          ('p', '<strong>How are you?</strong>'),
          ('ul', ['Good.', "I'm alright.", "I'm okay."]),
          ('ins', '🔁 Now the dialogue.'),
          ('quote', ['A: Hello, Anna! How are you?', "B: I'm alright, thank you. And you?", 'A: Good, thank you!', 'B: Goodbye!', 'A: Goodbye!']),
          ('ins', '🙋 Answer. Then ask.'),
          ('test', [("Anna asks: “How are you?” You say:", ["I'm alright.", "I'm Anna.", 'Goodbye.'], 0),
                    ('You want to ask Anna. You say:', ['How are you?', "I'm okay.", 'Thank you.'], 0)]),
          ('inp', "Good. / I'm alright. / I'm okay."),
          ('ins', '🎧 Say it.'), ('rec', 30),
        ]),
        ('2. Revision: the menu', 'recycling', [
          ('ins', '👀 Look at the menu.'),
          ('img', 'menus/en-menu.png', 'A café menu'),
          ('ins', '🔁 Four words from lesson 1.'),
          ('pairs', 'en-w1l2-menu-pairs', [('coffee', 'a dark hot drink'), ('tea', 'a hot drink from leaves'),
                                           ('card', 'you pay with it'), ('cash', 'notes and coins')]),
          ('ins', '🎧 Listen. Order a coffee.'),
          ('quote', ['A: Hello! A coffee, please.', 'B: Here you are.', 'A: Thank you! By card.', 'B: Thank you. Goodbye!']),
          ('rec', 30),
        ]),
        ('3. People: eight new words', 'input', [
          ('ins', '🔗 Word → picture.'),
          ('match', 'en-w1l2-s2-match', [('people/girl.png', '1', 'girl'), ('people/boy.png', '2', 'boy'), ('people/woman.png', '3', 'woman'), ('people/man.png', '4', 'man'), ('people/student-m.png', '5', 'student'), ('people/teacher-f.png', '6', 'teacher')]),
          ('ins', '📚 8 words. Read what they mean.'),
                    ('vocab', 'People around us', [{
                                 'word': 'girl',
                                 'icon': 'people/girl.png',
                                 'pos': 'noun',
                                 'definition': 'a young female child',
                                 'example': 'The girl is a student.'}, {
                                 'word': 'boy',
                                 'icon': 'people/boy.png',
                                 'pos': 'noun',
                                 'definition': 'a young male child',
                                 'example': 'The boy is a student.'}, {
                                 'word': 'woman',
                                 'icon': 'people/woman.png',
                                 'pos': 'noun',
                                 'definition': 'an adult female person',
                                 'example': 'The woman is a teacher.'}, {
                                 'word': 'man',
                                 'icon': 'people/man.png',
                                 'pos': 'noun',
                                 'definition': 'an adult male person',
                                 'example': 'The man is a teacher.'}, {
                                 'word': 'student',
                                 'icon': 'people/student-m.png',
                                 'pos': 'noun',
                                 'definition': 'a person who learns at school',
                                 'example': 'The student reads.'}, {
                                 'word': 'teacher',
                                 'icon': 'people/teacher-f.png',
                                 'pos': 'noun',
                                 'definition': 'a person who teaches',
                                 'example': 'The teacher speaks.'}, {
                                 'word': 'he',
                                 'icon': 'people/man.png',
                                 'pos': 'pronoun',
                                 'definition': 'the word for a male person',
                                 'example': 'He is a teacher.'}, {
                                 'word': 'she',
                                 'icon': 'people/woman.png',
                                 'pos': 'pronoun',
                                 'definition': 'the word for a female person',
                                 'example': 'She is a teacher.'}]),
          ('ins', '↔️ Join the pairs.'),
          ('pairs', 'en-w1l2-s2-pairs', [('he', 'she'), ('boy', 'girl'), ('man', 'woman'), ('teacher', 'student')]),
        ]),
        ('4. a / an / the — and no gender', 'grammar', [
          ('ins', '🔵 one of many · 🟠 the one we know'),
          ('ul', ['<strong>a</strong> teacher, <strong>a</strong> student, <strong>a</strong> boy — one of many.', '<strong>an</strong> artist, <strong>an</strong> engineer — before a vowel sound.', '<strong>the</strong> teacher, <strong>the</strong> student — the one we already know.']),
          ('p', 'English nouns have <strong>no gender</strong>: the teacher can be a man or a woman, and the word does not change. Only the pronoun shows it: <em>he</em> for a man, <em>she</em> for a woman.'),
          ('ins', '✍️ Choose a, an or the.'),
          ('test', [('She is … teacher.', ['a', 'an', 'the'], 0), ('He is … student.', ['a', 'an', 'the'], 0), ('… teacher is Anna. We know her.', ['The', 'A', 'An'], 0)]),
          ('link', 'articles-a-an-the', 'The full rule: a, an, the'),
        ]),
        ('5. Practice: who, it, he, she', 'practice', [
          ('ins', '✅ Did you get it?'),
          ('test', [('You ask about a person: … is it?', ['Who', 'What', 'Where'], 0), ('— Who is it? — … Anna.', ["It's", "He's", "She's"], 0), ('Anna is a teacher. … is a teacher.', ['She', 'He', 'It'], 0)]),
          ('ins', '👉 Choose the right answer.'),
          ('select', [("She's a teacher.", True), ("He's a teacher.", False), ("She's teacher.", False)]),
          ('ins', '👥 Read: A + B. Then swap.'), ('rec', 90),
        ]),
        ("6. It's … · He's … · She's …", 'grammar', [
          ('ins', "🔑 It's … · He's … · She's …"), ('p', "<strong>It's</strong> Nico. <strong>He's</strong> a student."),
          ('p', "<strong>It's</strong> Anna. <strong>She's</strong> a teacher."),
          ('p', "<strong>He isn't</strong> a student, <strong>but</strong> he's a teacher."),
          ('p', "<strong>It's</strong> names the person: it's Nico, it's Anna. Then we say more: <strong>he's</strong> a student, <strong>she's</strong> a teacher."),
          ('ins', '✍️ Complete.'),
          ('test', [("It's Anna. … a teacher.", ["She's", "He's", "It's"], 0), ("It's Nico. … a student.", ["He's", "She's", "It's"], 0), ("He … a student, but he's a teacher.", ["isn't", 'is', "aren't"], 0)]),
          ('inp', "Write: It's … . He's …"),
        ]),
        ('7. Sounds: /ð/, the schwa', 'pronunciation', [
          ('ins', '🔊 Listen. Say it with me.'),
          ('quote', ['the teacher — «the» has a soft /ð/, not /d/', 'this, that, they — the same /ð/', 'teacher /ˈtiː.tʃə/ — the last part is a soft «uh»', 'student /ˈstjuː.dənt/ — the middle «u» is a soft «uh»']),
          ('ul', ['<strong>th</strong> in the, this, that is voiced: tongue between the teeth.', 'The <strong>schwa</strong> /ə/ is the soft «uh» in teacher and student.', 'Stress the first part: <strong>TEA</strong>cher, <strong>STU</strong>dent.']),
          ('test', [('Which word has /ð/ ?', ['the', 'teacher', 'student'], 0), ('Where is the stress in «teacher»?', ['TEA', 'cher', 'both'], 0)]),
          ('rec', 60),
        ]),
        ('8. Who or what? Person or thing', 'grammar', [
          ('ins', '🔑 Two questions, two jobs.'),
          ('ul', ['<strong>Who?</strong> → for people. «Who is it?» — «It is Nick.»', '<strong>What?</strong> → for things. «What is it?» — «It is coffee.»']),
          ('p', 'English nouns have no gender, so the question only says person or thing. <em>Coffee</em> is a thing: we ask «What is it?». <em>Nick</em> is a person: we ask «Who is it?».'),
          ('ins', '📚 4 words.'),
                    ('vocab', 'Questions and words', [{
                                 'word': 'who',
                                 'icon': 'week2/word-who.svg',
                                 'pos': 'question word',
                                 'definition': 'asks about a person',
                                 'example': 'Who is it? It is the teacher.'}, {
                                 'word': 'what',
                                 'icon': 'week2/word-what.svg',
                                 'pos': 'question word',
                                 'definition': 'asks about a thing',
                                 'example': 'What is it? It is tea.'}, {
                                 'word': 'thing',
                                 'icon': 'week2/word-thing.svg',
                                 'pos': 'noun',
                                 'definition': 'not a person',
                                 'example': 'Tea is a thing.'}, {
                                 'word': 'person',
                                 'icon': 'week2/word-person.svg',
                                 'pos': 'noun',
                                 'definition': 'a human being',
                                 'example': 'The teacher is a person.'}]),
          ('ins', '📦 Put each word in its box. Person → Who? Thing → What?'),
          ('sort', 'en-w1l2-s7-sort', [('Who?', '🧑'), ('What?', '📦')], [('boy', 0), ('girl', 0), ('man', 0), ('woman', 0), ('teacher', 0), ('student', 0), ('coffee', 1), ('tea', 1), ('card', 1), ('cash', 1)]),
        ]),
        ('9. The verb to be: I, you, he, she, it', 'grammar', [
          ('ins', '🔑 Three forms of «to be».'),
          ('ul', ['<strong>I am</strong> — I am Anna.', '<strong>you are</strong> — Are you Nick?', '<strong>he is · she is · it is</strong> — She is a teacher.']),
          ('p', 'English always says the pronoun: «I am Anna», not «Am Anna». For a thing we say <strong>it</strong>: «It is tea.» For a man we say <strong>he</strong>, for a woman <strong>she</strong>.'),
          ('ins', '✍️ Complete.'),
          ('test', [('I … Anna.', ['am', 'are', 'is'], 0), ('You … Nick?', ['are', 'am', 'is'], 0), ('It … tea.', ['is', 'am', 'are'], 0)]),
          ('inp', 'Write: I am … . He is … .'),
        ]),
        ('10. The dialogue: two drinks', 'input', [
          ('ins', '👀 Read. 🎧 Listen.'),
          ('quote', ['A: Hello!', 'B: Hello! I am Anna. Are you Nick?', 'A: Yes, I am Nick. Nice to meet you!', 'B: Nice to meet you! Coffee or tea?', 'A: Tea, please. For me.', 'B: No problem. Cash or card?', 'A: Card, please.', 'B: All right. Here is your drink.', 'A: Thank you! Goodbye!', 'B: Goodbye! See you!']),
          ('ins', '📚 4 new phrases.'),
                    ('vocab', 'New phrases', [{
                                 'word': 'Nice to meet you',
                                 'icon': 'week2/talk-meet.svg',
                                 'pos': 'phrase',
                                 'definition': 'you say it when you meet someone',
                                 'example': 'Nice to meet you! I am Nick.'}, {
                                 'word': 'No problem',
                                 'icon': 'week2/talk-noproblem.svg',
                                 'pos': 'phrase',
                                 'definition': 'it is all right',
                                 'example': '— Card? — No problem.'}, {
                                 'word': 'drink',
                                 'icon': 'week2/word-drink.svg',
                                 'pos': 'noun',
                                 'definition': 'something you drink',
                                 'example': 'Tea is a drink.'}, {
                                 'word': 'for me',
                                 'icon': 'week2/talk-forme.svg',
                                 'pos': 'phrase',
                                 'definition': 'for my person',
                                 'example': 'Tea for me, please.'}]),
          ('ins', '✅ Got it?'),
          ('test', [('— Coffee or tea? — Tea, please. … me.', ['For', 'With', 'To'], 0), ('— Card, please. — … problem.', ['No', 'Not', 'Any'], 0), ('Tea is a … .', ['drink', 'person', 'card'], 0)]),
          ('ins', '🔁 Read the dialogue with the teacher.'), ('rec', 90),
        ]),
        ('11. I introduce two people', 'freer-practice', [
          ('ins', '🗣️ Introduce two people.'),
          ('quote', ['A: Hi!', 'B: Hi! Who is it?', "A: It's Nico. He's a student.", 'B: And who is she?', "A: It's Anna. She's a teacher.", 'B: Nice to meet you!', 'A: Nice to meet you!']),
          ('ins', '✍️ Write two lines about two people.'), ('inp', "It's … . He's … . It's … . She's … ."), ('rec', 120),
        ]),
        ('12. The end', 'cool-down', [
          ('ins', '✅ Today you know:'),
          ('ul', ['to ask «How are you?» and answer «Good», «I\'m alright», «I\'m okay»;', 'eight words for people: boy, girl, man, woman, teacher, student, he, she;', 'a, an, the — and that English nouns have no gender;', "how to ask «Who is it?» and answer «It's …»;", "how to say «He's …» and «She's …».", '«Who?» for a person, «What?» for a thing;', 'to be: I am, you are, he is, she is, it is;', '«Nice to meet you», «No problem», «drink», «for me».']),
          ('ins', '✍️ 3 lines about you.'), ('essay', "It's … . He's … . It's … . She's … ."),
          ('ins', '🏠 Home: the eight words with a or the. Twice.'),
          ('raw', '<p class="lesson-credit"><small>Pictures: OpenMoji, CC BY-SA 4.0 (openmoji.org).</small></p>'),
        ]),
    ],
    'fr': [
        ('1. Comment vas-tu ?', 'warm-up', [
          ('ins', '👀 Regarde. 🎧 Écoute.'),
          ('p', '<strong>Comment vas-tu ?</strong>'),
          ('ul', ['Bien.', 'Je vais bien.', 'Ça va.']),
          ('ins', '🔁 Maintenant le dialogue.'),
          ('quote', ['A : Bonjour, Anna ! Comment vas-tu ?', 'B : Je vais bien, merci. Et toi ?', 'A : Bien, merci !', 'B : Au revoir !', 'A : Au revoir !']),
          ('ins', '🙋 Réponds. Puis demande.'),
          ('test', [("Anna demande : « Comment vas-tu ? » Tu réponds :", ['Je vais bien.', 'Je m’appelle Anna.', 'Au revoir.'], 0),
                    ('Tu veux demander à Anna. Tu dis :', ['Comment vas-tu ?', 'Ça va.', 'Merci.'], 0)]),
          ('inp', 'Bien. / Je vais bien. / Ça va.'),
          ('ins', '🎧 Dis-le.'), ('rec', 30),
        ]),
        ('2. Mise en route : la carte', 'recycling', [
          ('ins', '👀 Regarde la carte.'),
          ('img', 'menus/fr-menu.png', 'Une carte de café'),
          ('ins', '🔁 Quatre mots de la leçon 1.'),
          ('pairs', 'fr-w1l2-menu-pairs', [('un café', 'une boisson chaude'), ('un thé', 'une boisson chaude de feuilles'),
                                           ('une carte', 'on paie avec elle'), ('des espèces', 'des pièces et des billets')]),
          ('ins', '🎧 Écoute. Commande un café.'),
          ('quote', ['A : Bonjour ! Un café, s’il vous plaît.', 'B : Voilà.', 'A : Merci ! Par carte.', 'B : Merci, au revoir !']),
          ('rec', 30),
        ]),
        ('3. Les personnes : huit nouveaux mots', 'input', [
          ('ins', '🔗 Mot → image.'),
          ('match', 'fr-w1l2-s2-match', [('people/girl.png', '1', 'la fille'), ('people/boy.png', '2', 'le garçon'), ('people/woman.png', '3', 'la femme'), ('people/man.png', '4', "l'homme"), ('people/student-m.png', '5', "l'étudiant"), ('people/teacher-f.png', '6', 'la professeure'), ('people/student-f.png', '7', "l'étudiante"), ('people/teacher-m.png', '8', 'le professeur')]),
          ('ins', "📚 8 mots. Lis ce qu'ils veulent dire."),
                    ('vocab', 'Les personnes autour de nous', [{
                                 'word': 'la fille',
                                 'icon': 'people/girl.png',
                                 'pos': 'nom féminin',
                                 'definition': 'une jeune enfant féminine',
                                 'example': 'La fille est étudiante.'}, {
                                 'word': 'le garçon',
                                 'icon': 'people/boy.png',
                                 'pos': 'nom masculin',
                                 'definition': 'un jeune enfant masculin',
                                 'example': 'Le garçon est étudiant.'}, {
                                 'word': 'la femme',
                                 'icon': 'people/woman.png',
                                 'pos': 'nom féminin',
                                 'definition': 'une adulte féminine',
                                 'example': 'La femme est professeure.'}, {
                                 'word': "l'homme",
                                 'icon': 'people/man.png',
                                 'pos': 'nom masculin',
                                 'definition': 'un adulte masculin',
                                 'example': "L'homme est professeur."}, {
                                 'word': "l'étudiant",
                                 'icon': 'people/student-m.png',
                                 'pos': 'nom masculin',
                                 'definition': 'un homme qui apprend dans une école',
                                 'example': "L'étudiant lit."}, {
                                 'word': 'la professeure',
                                 'icon': 'people/teacher-f.png',
                                 'pos': 'nom féminin',
                                 'definition': 'une femme qui enseigne',
                                 'example': 'La professeure parle.'}, {
                                 'word': "l'étudiante",
                                 'icon': 'people/student-f.png',
                                 'pos': 'nom féminin',
                                 'definition': 'une femme qui apprend dans une école',
                                 'example': "L'étudiante écrit."}, {
                                 'word': 'le professeur',
                                 'icon': 'people/teacher-m.png',
                                 'pos': 'nom masculin',
                                 'definition': 'un homme qui enseigne',
                                 'example': 'Le professeur parle.'}]),
          ('ins', '↔️ Relie les paires : masculin ↔ féminin.'),
          ('pairs', 'fr-w1l2-s2-pairs', [('le professeur', 'la professeure'), ("l'étudiant", "l'étudiante"), ("l'homme", 'la femme'), ('le garçon', 'la fille')]),
        ]),
        ("4. Le genre : le, la, l' · un, une", 'grammar', [
          ('ins', '🔵 masculin · 🟠 féminin'),
          ('ul', ['Masculin : <strong>le</strong> garçon, <strong>le</strong> professeur, <strong>un</strong> étudiant.', 'Féminin : <strong>la</strong> fille, <strong>la</strong> professeure, <strong>une</strong> étudiante.', "Devant une voyelle ou un h muet, le et la deviennent <strong>l'</strong> : l'homme, l'étudiante."]),
          ('p', 'Le genre ne se devine pas toujours : <em>le professeur</em> est masculin, <em>la professeure</em> est féminin. On apprend le mot avec son article.'),
          ('ins', "✍️ Choisis l'article."),
          ('test', [('… étudiante lit.', ["L'", 'Le', 'La'], 0), ('… professeure parle.', ['La', 'Le', "L'"], 0), ("C'est … homme.", ['un', 'une', 'la'], 0)]),
          ('link', 'genre-des-noms-1', 'Toute la règle : le genre des noms'),
        ]),
        ("5. Pratique : qui, c'est, il est", 'practice', [
          ('ins', '✅ Tu as compris ?'),
          ('test', [('Tu demandes pour un homme : … est-ce ?', ['Qui', 'Quoi', 'Où'], 0), ('— Qui est-ce ? — … Anna.', ["C'est", 'Il est', 'Elle est'], 0), ('Anna est professeure. … est professeure.', ['Elle', 'Il', 'On'], 0)]),
          ('ins', '👉 Choisis la bonne réponse.'),
          ('select', [("C'est la professeure.", True), ("C'est le professeure.", False), ("C'est une professeur.", False)]),
          ('ins', '👥 Lisez : A + B. Puis changez.'), ('rec', 90),
        ]),
        ("6. C'est … · Il est … · Elle est …", 'grammar', [
          ('ins', "🔑 C'est … · Il est … · Elle est …"),
          ('p', "<strong>C'est</strong> Nico. <strong>Il est</strong> étudiant."),
          ('p', "<strong>C'est</strong> Anna. <strong>Elle est</strong> professeure."),
          ('p', "<strong>C'est un</strong> étudiant. <strong>C'est une</strong> étudiante."),
          ('p', "Devant un nom on dit <strong>c'est</strong> : c'est Nico, c'est une étudiante. Devant un adjectif ou un métier, sans article : <strong>il est</strong> étudiant, <strong>elle est</strong> professeure."),
          ('ins', '✍️ Complète.'),
          ('test', [('… Anna. Elle est professeure.', ["C'est", 'Elle est', 'Il est'], 0), ('Nico est étudiant. … étudiant.', ['Il est', 'Elle est', "C'est"], 0), ('… étudiante.', ["C'est une", "C'est un", 'Elle'], 0)]),
          ('inp', "Écris : C'est … . Il est …"),
        ]),
        ("7. L'élision et le -e muet", 'pronunciation', [
          ('ins', '🔊 Trois règles, les mots de la leçon.'),
          ('p', "<strong>Élision.</strong> <em>le</em> et <em>la</em> perdent leur voyelle devant une voyelle ou un <em>h</em> muet : "
                "<em>l'homme</em>, <em>l'étudiant</em>, <em>l'étudiante</em>. Jamais devant une consonne : <em>le garçon</em>, <em>la fille</em>."),
          ('p', "<strong>-e muet final.</strong> Il ne s'entend pas : <em>fille</em> [fij], <em>femme</em> [fam], "
                "<em>professeure</em> [pʁɔfɛsœʁ] — le féminin sonne comme le masculin <em>professeur</em>."),
          ('p', "<strong>Le piège.</strong> Dans <em>femme</em>, le <em>e</em> n'est pas muet : il se lit [a]. "
                "<em>la femme</em> [la fam], pas « la fèm »."),
          ('quote', ['le garçon — [lə ɡaʁsɔ̃]', 'la fille — [la fij]', "l'homme — [lɔm]", "l'étudiant — [letydjɑ̃]",
                     "l'étudiante — [letydjɑ̃t] : le t s'entend", 'la femme — [la fam] : le e = [a]']),
          ('ins', '🎧 Écoute. 🔁 Répète. Tous les mots viennent de la leçon.'),
          ('test', [("Quel mot commence par « l' » ?", ["l'étudiante", 'la fille', 'le garçon'], 0),
                    ('Dans « étudiante », on entend …', ['le t', 'le e', 'rien de plus'], 0),
                    ('Dans « femme », le e se lit …', ['[a]', 'muet', '[e]'], 0)]),
          ('rec', 60),
        ]),
        ('8. Qui ou quoi ? Personne ou chose', 'grammar', [
          ('ins', '🔑 Deux questions, deux emplois.'),
          ('ul', ["<strong>Qui ?</strong> → pour les personnes. « Qui est-ce ? » — « C'est Nicolas. »", "<strong>Quoi ?</strong> → pour les choses. « C'est quoi ? » — « C'est un café. »"]),
          ('p', "Le genre dit masculin ou féminin. La question dit personne ou chose. Ce n'est pas la même chose : <em>le café</em> est masculin, mais ce n'est pas une personne — on demande « C'est quoi ? »."),
          ('ins', '📚 4 mots.'),
                    ('vocab', 'Questions et mots', [{
                                 'word': 'qui',
                                 'icon': 'week2/word-who.svg',
                                 'pos': 'pronom interrogatif',
                                 'definition': 'question sur une personne',
                                 'example': "Qui est-ce ? C'est le professeur."}, {
                                 'word': 'quoi',
                                 'icon': 'week2/word-what.svg',
                                 'pos': 'pronom interrogatif',
                                 'definition': 'question sur une chose',
                                 'example': "C'est quoi ? C'est un thé."}, {
                                 'word': 'la chose',
                                 'icon': 'week2/word-thing.svg',
                                 'pos': 'nom (féminin)',
                                 'definition': "ce qui n'est pas une personne",
                                 'example': 'Le thé est une chose.'}, {
                                 'word': 'la personne',
                                 'icon': 'week2/word-person.svg',
                                 'pos': 'nom (féminin)',
                                 'definition': 'un être humain',
                                 'example': 'Le professeur est une personne.'}]),
          ('ins', '📦 Mets chaque mot dans sa boîte. Personne → Qui ? Chose → Quoi ?'),
          ('sort', 'fr-w1l2-s7-sort', [('Qui ?', '🧑'), ('Quoi ?', '📦')], [('le garçon', 0), ('la fille', 0), ("l'homme", 0), ('la femme', 0), ('le professeur', 0), ('la professeure', 0), ("l'étudiant", 0), ("l'étudiante", 0), ('le café', 1), ('le thé', 1), ('la carte', 1), ('les espèces', 1)]),
        ]),
        ('9. Le verbe être : je, tu, il, elle', 'grammar', [
          ('ins', '🔑 Le verbe « être » a trois formes ici.'),
          ('ul', ['<strong>je suis</strong> — Je suis Anna.', '<strong>tu es</strong> — Tu es Nicolas ?', '<strong>il est · elle est</strong> — Elle est professeure.']),
          ('p', "Le français n'a pas de mot pour <em>it</em> : une chose est <strong>il</strong> ou <strong>elle</strong>, comme son nom. « Le café » → il. « La carte » → elle. En français, on dit toujours le pronom : « Je suis Anna », pas « Suis Anna »."),
          ('ins', '✍️ Complète.'),
          ('test', [('Je … Anna.', ['suis', 'es', 'est'], 0), ('Tu … Nicolas ?', ['es', 'suis', 'est'], 0), ('Elle … professeure.', ['est', 'es', 'suis'], 0)]),
          ('inp', 'Écris : Je suis … . Tu es … .'),
        ]),
        ('10. Le dialogue : deux boissons', 'input', [
          ('ins', '👀 Lis. 🎧 Écoute.'),
          ('quote', ['A: Bonjour !', 'B: Bonjour ! Je suis Anna. Tu es Nicolas ?', 'A: Oui, je suis Nicolas. Enchanté !', 'B: Enchantée ! Un café ou un thé ?', "A: Un thé, s'il vous plaît. Pour moi.", 'B: Pas de problème. En espèces ou par carte ?', "A: Par carte, s'il vous plaît.", "B: D'accord. Voilà votre boisson.", 'A: Merci ! Au revoir !', 'B: Au revoir ! À bientôt !']),
          ('ins', '📚 4 nouvelles expressions.'),
                    ('vocab', 'Nouvelles expressions', [{
                                 'word': 'Enchanté / Enchantée',
                                 'icon': 'week2/talk-meet.svg',
                                 'pos': 'expression',
                                 'definition': "on le dit quand on rencontre quelqu'un",
                                 'example': 'Enchanté ! Je suis Nicolas.'}, {
                                 'word': 'Pas de problème',
                                 'icon': 'week2/talk-noproblem.svg',
                                 'pos': 'expression',
                                 'definition': "il n'y a pas de problème",
                                 'example': '— Par carte ? — Pas de problème.'}, {
                                 'word': 'la boisson',
                                 'icon': 'week2/word-drink.svg',
                                 'pos': 'nom (féminin)',
                                 'definition': "ce qu'on boit",
                                 'example': 'Le thé est une boisson.'}, {
                                 'word': 'pour moi',
                                 'icon': 'week2/talk-forme.svg',
                                 'pos': 'expression',
                                 'definition': 'pour ma personne',
                                 'example': "Un thé pour moi, s'il vous plaît."}]),
          ('ins', '✅ Compris ?'),
          ('test', [("— Un café ou un thé ? — Un thé, s'il vous plaît. … moi.", ['Pour', 'Par', 'Avec'], 0), ('— En espèces ou par carte ? — Par carte. — Pas de … .', ['problème', 'merci', 'carte'], 0), ('Le café est une … .', ['boisson', 'personne', 'carte'], 0)]),
          ('ins', '🔁 Lis le dialogue avec le professeur.'), ('rec', 90),
        ]),
        ('11. Je présente deux personnes', 'freer-practice', [
          ('ins', '🗣️ Présente deux personnes.'),
          ('quote', ['A: Bonjour !', 'B: Bonjour ! Qui est-ce ?', "A: C'est Nico. Il est étudiant.", 'B: Et elle, qui est-ce ?', "A: C'est Anna. Elle est professeure.", 'B: Enchanté !', 'A: Enchanté !']),
          ('ins', '✍️ Écris deux lignes sur deux personnes.'), ('inp', "C'est … . Il est … . C'est … . Elle est … ."),
          ('rec', 120),
        ]),
        ('12. La fin', 'cool-down', [
          ('ins', "✅ Aujourd'hui tu sais :"),
          ('ul', ['demander « Comment vas-tu ? » et répondre « Bien », « Je vais bien », « Ça va » ;', 'huit mots pour les personnes : garçon, fille, homme, femme, professeur, professeure, étudiant, étudiante ;', "le genre : le, la, l' · un, une ;", "demander « Qui est-ce ? » et répondre « C'est … » ;", 'dire « Il est … » et « Elle est … ».', '« Qui ? » pour une personne, « Quoi ? » pour une chose ;', 'le verbe être : je suis, tu es, il est, elle est ;', '« Enchanté », « Pas de problème », « la boisson », « pour moi ».']),
          ('ins', '✍️ 3 lignes pour toi.'), ('essay', "C'est … . Il est … . C'est … . Elle est … ."),
          ('ins', '🏠 À la maison : les huit mots avec leur article. 2 fois.'),
          ('raw', '<p class="lesson-credit"><small>Images : OpenMoji, CC BY-SA 4.0 (openmoji.org).</small></p>'),
        ]),
    ],
    'it': [
        ('1. Come stai?', 'warm-up', [
          ('ins', '👀 Guarda. 🎧 Ascolta.'),
          ('p', '<strong>Come stai?</strong>'),
          ('ul', ['Bene.', 'Sto bene.', 'Tutto bene.']),
          ('ins', '🔁 Ora il dialogo.'),
          ('quote', ['A: Ciao, Anna! Come stai?', 'B: Sto bene, grazie. E tu?', 'A: Bene, grazie!', 'B: Arrivederci!', 'A: Arrivederci!']),
          ('ins', '🙋 Rispondi. Poi chiedi.'),
          ('test', [('Anna chiede: «Come stai?» Tu rispondi:', ['Sto bene.', 'Mi chiamo Anna.', 'Arrivederci.'], 0),
                    ('Vuoi chiedere ad Anna. Tu dici:', ['Come stai?', 'Sto bene.', 'Grazie.'], 0)]),
          ('inp', 'Bene. / Sto bene. / Tutto bene.'),
          ('ins', '🎧 Dillo.'), ('rec', 30),
        ]),
        ('2. Ripasso: il menù', 'recycling', [
          ('ins', '👀 Guarda il menù.'),
          ('img', 'menus/it-menu.png', 'Il menù del bar'),
          ('ins', '🔁 Quattro parole della lezione 1.'),
          ('pairs', 'it-w1l2-menu-pairs', [('un caffè', 'una bevanda calda'), ('un tè', 'una bevanda calda di foglie'),
                                           ('una carta', 'si paga con lei'), ('dei contanti', 'monete e banconote')]),
          ('ins', '🎧 Ascolta. Ordina un caffè.'),
          ('quote', ['A: Buongiorno! Un caffè, per favore.', 'B: Ecco.', 'A: Grazie! Con la carta.', 'B: Grazie, arrivederci!']),
          ('rec', 30),
        ]),
        ('3. Le persone: otto parole nuove', 'input', [
          ('ins', '🔗 Parola → immagine.'),
          ('match', 'it-w1l2-s2-match', [('people/girl.png', '1', 'la ragazza'), ('people/boy.png', '2', 'il ragazzo'), ('people/woman.png', '3', 'la donna'), ('people/man.png', '4', "l'uomo"), ('people/student-m.png', '5', 'lo studente'), ('people/teacher-f.png', '6', 'la professoressa'), ('people/student-f.png', '7', 'la studentessa'), ('people/teacher-m.png', '8', 'il professore')]),
          ('ins', '📚 8 parole. Leggi che cosa significano.'),
                    ('vocab', 'Le persone intorno a noi', [{
                                 'word': 'la ragazza',
                                 'icon': 'people/girl.png',
                                 'pos': 'nome femminile',
                                 'definition': 'una giovane femmina',
                                 'example': 'La ragazza è studentessa.'}, {
                                 'word': 'il ragazzo',
                                 'icon': 'people/boy.png',
                                 'pos': 'nome maschile',
                                 'definition': 'un giovane maschio',
                                 'example': 'Il ragazzo è studente.'}, {
                                 'word': 'la donna',
                                 'icon': 'people/woman.png',
                                 'pos': 'nome femminile',
                                 'definition': "un'adulta femmina",
                                 'example': 'La donna è professoressa.'}, {
                                 'word': "l'uomo",
                                 'icon': 'people/man.png',
                                 'pos': 'nome maschile',
                                 'definition': 'un adulto maschio',
                                 'example': "L'uomo è professore."}, {
                                 'word': 'lo studente',
                                 'icon': 'people/student-m.png',
                                 'pos': 'nome maschile',
                                 'definition': 'un uomo che impara a scuola',
                                 'example': 'Lo studente legge.'}, {
                                 'word': 'la professoressa',
                                 'icon': 'people/teacher-f.png',
                                 'pos': 'nome femminile',
                                 'definition': 'una donna che insegna',
                                 'example': 'La professoressa parla.'}, {
                                 'word': 'la studentessa',
                                 'icon': 'people/student-f.png',
                                 'pos': 'nome femminile',
                                 'definition': 'una donna che impara a scuola',
                                 'example': 'La studentessa scrive.'}, {
                                 'word': 'il professore',
                                 'icon': 'people/teacher-m.png',
                                 'pos': 'nome maschile',
                                 'definition': 'un uomo che insegna',
                                 'example': 'Il professore parla.'}]),
          ('ins', '↔️ Unisci le coppie: maschile ↔ femminile.'),
          ('pairs', 'it-w1l2-s2-pairs', [('il professore', 'la professoressa'), ('lo studente', 'la studentessa'), ("l'uomo", 'la donna'), ('il ragazzo', 'la ragazza')]),
        ]),
        ("4. Il genere: il, lo, la, l' · un, uno, una", 'grammar', [
          ('ins', '🔵 maschile · 🟠 femminile'),
          ('ul', ['Maschile: <strong>il</strong> ragazzo, <strong>il</strong> professore.', 'Maschile davanti a s + consonante: <strong>lo</strong> studente.', 'Femminile: <strong>la</strong> ragazza, <strong>la</strong> professoressa.', "Davanti a vocale: <strong>l'</strong>uomo, <strong>l'</strong>amica.", 'Indeterminativo: <strong>un</strong> ragazzo, <strong>uno</strong> studente, <strong>una</strong> ragazza.']),
          ('p', "Il femminile spesso aggiunge <strong>-a</strong> o <strong>-essa</strong>: professore → professoressa, studente → studentessa. Il genere si impara con l'articolo."),
          ('ins', "✍️ Scegli l'articolo."),
          ('test', [('… studentessa scrive.', ['La', 'Lo', "L'"], 0), ('… studente legge.', ['Lo', 'Il', 'La'], 0), ('… uomo è professore.', ["L'", 'Il', 'Lo'], 0)]),
          ('link', 'articoli-determinativi', 'Tutta la regola: gli articoli determinativi'),
        ]),
        ('5. Pratica: chi, è, lui, lei', 'practice', [
          ('ins', '✅ Hai capito?'),
          ('test', [('Chiedi di una persona: … è?', ['Chi', 'Che', 'Dove'], 0), ('— Chi è? — … Anna.', ['È', 'Sono', 'Sei'], 0), ('Anna è professoressa. … è professoressa.', ['Lei', 'Lui', 'Loro'], 0)]),
          ('ins', '👉 Scegli la risposta giusta.'),
          ('select', [('È la professoressa.', True), ('È il professoressa.', False), ('È lo professoressa.', False)]),
          ('ins', '👥 Leggete: A + B. Poi cambiate.'), ('rec', 90),
        ]),
        ('6. È … · Lui è … · Lei è …', 'grammar', [
          ('ins', '🔑 È … · Lui è … · Lei è …'), ('p', '<strong>È</strong> Nico. <strong>Lui è</strong> studente.'),
          ('p', '<strong>È</strong> Anna. <strong>Lei è</strong> professoressa.'),
          ('p', '<strong>Non è</strong> uno studente, <strong>ma è</strong> un professore.'),
          ('p', 'Il verbo <strong>è</strong> va bene per tutti: è Nico, è Anna. <strong>Lui</strong> e <strong>lei</strong> servono per chiarire: lui è …, lei è ….'),
          ('ins', '✍️ Completa.'),
          ('test', [('Anna è professoressa. … è professoressa.', ['Lei', 'Lui', 'Io'], 0), ('Nico è studente. … è studente.', ['Lui', 'Lei', 'Noi'], 0), ('… è una studentessa, ma è una professoressa.', ['Non', 'Ma', 'Sì'], 0)]),
          ('inp', 'Scrivi: È … . Lui è …'),
        ]),
        ('7. Le doppie e gli articoli', 'pronunciation', [
          ('ins', '🔊 Le doppie si sentono. Leggi a voce alta.'),
          ('quote', ['ragazzo — doppia z: ragaz-zo', 'professoressa — doppia s: profes-so-res-sa', 'studentessa — doppia s: stu-den-tes-sa', 'uomo — «uo» in una sillaba: uo-mo']),
          ('ul', ['La doppia consonante allunga il suono: <strong>ragazzo</strong>, <strong>professoressa</strong>.', '<strong>lo</strong> davanti a s + consonante: lo studente.', "<strong>l'</strong> davanti a vocale: l'uomo."]),
          ('test', [('Quale parola ha una doppia?', ['studentessa', 'studente', 'donna'], 0), ('Come si dice: … uomo?', ["l'", 'lo', 'il'], 0)]),
          ('rec', 60),
        ]),
        ('8. Chi o che cosa? Persona o cosa', 'grammar', [
          ('ins', '🔑 Due domande, due usi.'),
          ('ul', ['<strong>Chi?</strong> → per le persone. « Chi è? » — « È Nicola. »', '<strong>Che cosa?</strong> → per le cose. « Che cosa è? » — « È un caffè. »']),
          ('p', 'Il genere dice maschile o femminile. La domanda dice persona o cosa. Non è la stessa cosa: <em>il caffè</em> è maschile, ma non è una persona — chiediamo « Che cosa è? ».'),
          ('ins', '📚 4 parole.'),
                    ('vocab', 'Domande e parole', [{
                                 'word': 'chi',
                                 'icon': 'week2/word-who.svg',
                                 'pos': 'pronome interrogativo',
                                 'definition': 'domanda su una persona',
                                 'example': 'Chi è? È il professore.'}, {
                                 'word': 'che cosa',
                                 'icon': 'week2/word-what.svg',
                                 'pos': 'pronome interrogativo',
                                 'definition': 'domanda su una cosa',
                                 'example': 'Che cosa è? È un tè.'}, {
                                 'word': 'la cosa',
                                 'icon': 'week2/word-thing.svg',
                                 'pos': 'nome (femminile)',
                                 'definition': 'ciò che non è una persona',
                                 'example': 'Il tè è una cosa.'}, {
                                 'word': 'la persona',
                                 'icon': 'week2/word-person.svg',
                                 'pos': 'nome (femminile)',
                                 'definition': 'un essere umano',
                                 'example': 'Il professore è una persona.'}]),
          ('ins', '📦 Metti ogni parola nella sua casella. Persona → Chi? Cosa → Che cosa?'),
          ('sort', 'it-w1l2-s7-sort', [('Chi?', '🧑'), ('Che cosa?', '📦')], [('il ragazzo', 0), ('la ragazza', 0), ("l'uomo", 0), ('la donna', 0), ('il professore', 0), ('la professoressa', 0), ('lo studente', 0), ('la studentessa', 0), ('il caffè', 1), ('il tè', 1), ('la carta', 1), ('i contanti', 1)]),
        ]),
        ('9. Il verbo essere: io, tu, lui, lei', 'grammar', [
          ('ins', '🔑 Il verbo « essere » ha tre forme qui.'),
          ('ul', ['<strong>io sono</strong> — Sono Anna.', '<strong>tu sei</strong> — Sei Nicola?', '<strong>lui è · lei è</strong> — Lei è professoressa.']),
          ('p', "L'italiano non ha una parola per <em>it</em> : una cosa è <strong>lui</strong> o <strong>lei</strong>, come il suo nome. « Il caffè » → lui. « La carta » → lei. In italiano il pronome si può omettere: « Sono Anna » va bene."),
          ('ins', '✍️ Completa.'),
          ('test', [('Io … Anna.', ['sono', 'sei', 'è'], 0), ('Tu … Nicola?', ['sei', 'sono', 'è'], 0), ('Lei … professoressa.', ['è', 'sei', 'sono'], 0)]),
          ('inp', 'Scrivi: Sono … . Sei … .'),
        ]),
        ('10. Il dialogo: due bevande', 'input', [
          ('ins', '👀 Leggi. 🎧 Ascolta.'),
          ('quote', ['A: Ciao!', 'B: Buongiorno! Sono Anna. Tu sei Nicola?', 'A: Sì, sono Nicola. Piacere!', 'B: Piacere! Un caffè o un tè?', 'A: Un tè, per favore. Per me.', 'B: Nessun problema. In contanti o con la carta?', 'A: Con la carta, per favore.', 'B: Va bene. Ecco la sua bevanda.', 'A: Grazie! Arrivederci!', 'B: Arrivederci! A presto!']),
          ('ins', '📚 4 nuove espressioni.'),
                    ('vocab', 'Nuove espressioni', [{
                                 'word': 'Piacere',
                                 'icon': 'week2/talk-meet.svg',
                                 'pos': 'espressione',
                                 'definition': 'si dice quando si conosce qualcuno',
                                 'example': 'Piacere! Sono Nicola.'}, {
                                 'word': 'Nessun problema',
                                 'icon': 'week2/talk-noproblem.svg',
                                 'pos': 'espressione',
                                 'definition': "non c'è problema",
                                 'example': '— Con la carta? — Nessun problema.'}, {
                                 'word': 'la bevanda',
                                 'icon': 'week2/word-drink.svg',
                                 'pos': 'nome (femminile)',
                                 'definition': 'ciò che si beve',
                                 'example': 'Il tè è una bevanda.'}, {
                                 'word': 'per me',
                                 'icon': 'week2/talk-forme.svg',
                                 'pos': 'espressione',
                                 'definition': 'per la mia persona',
                                 'example': 'Un tè per me, per favore.'}]),
          ('ins', '✅ Capito?'),
          ('test', [('— Un caffè o un tè? — Un tè, per favore. … me.', ['Per', 'Con', 'In'], 0), ('— In contanti o con la carta? — Con la carta. — Nessun … .', ['problema', 'grazie', 'carta'], 0), ('Il caffè è una … .', ['bevanda', 'persona', 'carta'], 0)]),
          ('ins', '🔁 Leggi il dialogo con il professore.'), ('rec', 90),
        ]),
        ('11. Presento due persone', 'freer-practice', [
          ('ins', '🗣️ Presenta due persone.'),
          ('quote', ['A: Ciao!', 'B: Ciao! Chi è?', 'A: È Nico. È studente.', 'B: E lei, chi è?', 'A: È Anna. È professoressa.', 'B: Piacere!', 'A: Piacere!']),
          ('ins', '✍️ Scrivi due righe su due persone.'), ('inp', 'È … . Lui è … . È … . Lei è … .'), ('rec', 120),
        ]),
        ('12. La fine', 'cool-down', [
          ('ins', '✅ Oggi sai:'),
          ('ul', ['chiedere « Come stai? » e rispondere « Bene », « Sto bene », « Tutto bene »;', 'otto parole per le persone: ragazzo, ragazza, uomo, donna, professore, professoressa, studente, studentessa;', "il genere: il, lo, la, l' · un, uno, una;", 'chiedere « Chi è? » e rispondere « È … »;', 'dire « Lui è … » e « Lei è … ».', '« Chi? » per una persona, « Che cosa? » per una cosa;', 'il verbo essere: io sono, tu sei, lui è, lei è;', '« Piacere », « Nessun problema », « la bevanda », « per me ».']),
          ('ins', '✍️ 3 righe per te.'), ('essay', 'È … . Lui è … . È … . Lei è … .'),
          ('ins', "🏠 A casa: le otto parole con l'articolo. 2 volte."),
          ('raw', '<p class="lesson-credit"><small>Immagini: OpenMoji, CC BY-SA 4.0 (openmoji.org).</small></p>'),
        ]),
    ],
    'ru': [
        ('1. Как дела?', 'warm-up', [
          ('ins', '👀 Смотри. 🎧 Слушай.'),
          ('p', '<strong>Как дела?</strong>'),
          ('ul', ['Хорошо.', 'Нормально.', 'Всё хорошо.']),
          ('ins', '🔁 Теперь диалог.'),
          ('quote', ['A: Здравствуйте, Анна! Как дела?', 'B: Нормально, спасибо. А у вас?', 'A: Хорошо, спасибо!', 'B: До свидания!', 'A: До свидания!']),
          ('ins', '🙋 Ответь. Потом спроси.'),
          ('test', [('Анна спрашивает: «Как дела?» Вы отвечаете:', ['Хорошо.', 'Меня зовут Анна.', 'До свидания.'], 0),
                    ('Вы хотите спросить Анну. Вы говорите:', ['Как дела?', 'Нормально.', 'Спасибо.'], 0)]),
          ('inp', 'Хорошо. / Нормально. / Всё хорошо.'),
          ('ins', '🎧 Скажи это.'), ('rec', 30),
        ]),
        ('2. Повторение: меню', 'recycling', [
          ('ins', '👀 Посмотри на меню.'),
          ('img', 'menus/ru-menu.png', 'Меню кафе'),
          ('ins', '🔁 Четыре слова из урока 1.'),
          ('pairs', 'ru-w1l2-menu-pairs', [('кофе', 'горячий напиток'), ('чай', 'горячий напиток из листьев'),
                                           ('карта', 'ею платят'), ('наличные', 'монеты и купюры')]),
          ('ins', '🎧 Слушай. Закажи кофе.'),
          ('quote', ['A: Здравствуйте! Кофе, пожалуйста.', 'B: Вот, пожалуйста.', 'A: Спасибо! Картой.', 'B: Спасибо, до свидания!']),
          ('rec', 30),
        ]),
        ('3. Люди: восемь новых слов', 'input', [
          ('ins', '🔗 Слово → картинка.'),
          ('match', 'ru-w1l2-s2-match', [('people/girl.png', '1', 'девочка'), ('people/boy.png', '2', 'мальчик'), ('people/woman.png', '3', 'женщина'), ('people/man.png', '4', 'мужчина'), ('people/student-m.png', '5', 'студент'), ('people/teacher-f.png', '6', 'учительница'), ('people/student-f.png', '7', 'студентка'), ('people/teacher-m.png', '8', 'учитель')]),
          ('ins', '📚 8 слов. Прочитай, что они значат.'),
                    ('vocab', 'Люди вокруг нас', [{
                                 'word': 'девочка',
                                 'icon': 'people/girl.png',
                                 'pos': 'существительное (ж. р.)',
                                 'definition': 'ребёнок женского пола',
                                 'example': 'Девочка учится.'}, {
                                 'word': 'мальчик',
                                 'icon': 'people/boy.png',
                                 'pos': 'существительное (м. р.)',
                                 'definition': 'ребёнок мужского пола',
                                 'example': 'Мальчик учится.'}, {
                                 'word': 'женщина',
                                 'icon': 'people/woman.png',
                                 'pos': 'существительное (ж. р.)',
                                 'definition': 'взрослый человек женского пола',
                                 'example': 'Женщина — учительница.'}, {
                                 'word': 'мужчина',
                                 'icon': 'people/man.png',
                                 'pos': 'существительное (м. р.)',
                                 'definition': 'взрослый человек мужского пола',
                                 'example': 'Мужчина — учитель.'}, {
                                 'word': 'студент',
                                 'icon': 'people/student-m.png',
                                 'pos': 'существительное (м. р.)',
                                 'definition': 'мужчина, который учится',
                                 'example': 'Студент читает.'}, {
                                 'word': 'учительница',
                                 'icon': 'people/teacher-f.png',
                                 'pos': 'существительное (ж. р.)',
                                 'definition': 'женщина, которая учит',
                                 'example': 'Учительница говорит.'}, {
                                 'word': 'студентка',
                                 'icon': 'people/student-f.png',
                                 'pos': 'существительное (ж. р.)',
                                 'definition': 'женщина, которая учится',
                                 'example': 'Студентка пишет.'}, {
                                 'word': 'учитель',
                                 'icon': 'people/teacher-m.png',
                                 'pos': 'существительное (м. р.)',
                                 'definition': 'мужчина, который учит',
                                 'example': 'Учитель говорит.'}]),
          ('ins', '↔️ Соедини пары: мужской ↔ женский.'),
          ('pairs', 'ru-w1l2-s2-pairs', [('учитель', 'учительница'), ('студент', 'студентка'), ('мужчина', 'женщина'), ('мальчик', 'девочка')]),
        ]),
        ('4. Род: он, она, оно', 'grammar', [
          ('ins', '🔵 мужской · 🟠 женский · ⚪ средний'),
          ('ul', ['Мужской род: <strong>он</strong> — учитель, студент, мальчик.', 'Женский род: <strong>она</strong> — учительница, студентка, девочка.', 'Средний род: <strong>оно</strong> — окно, имя.']),
          ('p', 'Слова на <strong>-а</strong> и <strong>-я</strong> обычно женского рода: студентка, девочка, женщина. Слова на согласную обычно мужского рода: студент, учитель, мальчик. Род слова и пол человека совпадают не всегда, поэтому учи слово с местоимением: <em>она — учительница</em>.'),
          ('ins', '✍️ Выбери местоимение.'),
          ('test', [('… — учительница.', ['Она', 'Он', 'Оно'], 0), ('… — студент.', ['Он', 'Она', 'Оно'], 0), ('… — девочка.', ['Она', 'Он', 'Оно'], 0)]),
          ('link', 'rod-sushchestvitelnykh', 'Полное правило: род существительных'),
        ]),
        ('5. Практика: кто, это, он, она', 'practice', [
          ('ins', '✅ Ты понял?'),
          ('test', [('Спрашиваешь о человеке: … это?', ['Кто', 'Что', 'Где'], 0), ('— Кто это? — … Анна.', ['Это', 'Он', 'Она'], 0), ('Анна — учительница. … учительница.', ['Она', 'Он', 'Оно'], 0)]),
          ('ins', '👉 Выбери правильный ответ.'),
          ('select', [('Это учительница.', True), ('Это учитель.', False), ('Это студентка.', False)]),
          ('ins', '👥 Читайте: A + B. Потом поменяйтесь.'), ('rec', 90),
        ]),
        ('6. Это … · Он … · Она …', 'grammar', [
          ('ins', '🔑 Это … · Он … · Она …'), ('p', '<strong>Это</strong> Нико. <strong>Он</strong> студент.'),
          ('p', '<strong>Это</strong> Анна. <strong>Она</strong> учительница.'),
          ('p', '<strong>Это не</strong> студент, <strong>а</strong> учитель.'),
          ('p', '<strong>Это</strong> называют человека: это Нико, это Анна. Потом говорят о нём: <strong>он</strong> студент, <strong>она</strong> учительница.'),
          ('ins', '✍️ Дополни.'),
          ('test', [('Это Анна. … учительница.', ['Она', 'Он', 'Это'], 0), ('Это Нико. … студент.', ['Он', 'Она', 'Оно'], 0), ('Это не студент, … учитель.', ['а', 'и', 'или'], 0)]),
          ('inp', 'Напиши: Это … . Он …'),
        ]),
        ('7. Ударение и суффиксы', 'pronunciation', [
          ('ins', '🔊 Ударение меняет слово. Читай вслух.'),
          ('quote', ['у-чи́-тель — ударение на «и»', 'у-чи́-тель-ни-ца — тот же корень, дальше -ница', 'сту-де́нт — ударение на «е»', 'сту-де́нт-ка — тот же корень, дальше -ка', 'же́н-щи-на — «ж» твёрдое, «щ» мягкое']),
          ('ul', ['Мужской род: <strong>-тель</strong>, <strong>-ент</strong> — учитель, студент.', 'Женский род: <strong>-ница</strong>, <strong>-ка</strong> — учительница, студентка.', "Без ударения «о» звучит как «а»: <em>студент</em> — [студ'энт], <em>хорошо</em> — [харашо]."]),
          ('test', [('Где ударение в слове «студентка»?', ['де', 'сту', 'ка'], 0), ('Какое слово женского рода?', ['учительница', 'учитель', 'студент'], 0)]),
          ('rec', 60),
        ]),
        ('8. Кто или что? Человек или предмет', 'grammar', [
          ('ins', '🔑 Два вопроса, две работы.'),
          ('ul', ['<strong>Кто?</strong> → о людях. «Кто это?» — «Это Ник.»', '<strong>Что?</strong> → о предметах. «Что это?» — «Это чай.»']),
          ('p', 'Род говорит он, она или оно. Вопрос говорит человек или предмет. Это не одно и то же: <em>кофе</em> — он, но это не человек. Спрашиваем «Что это?».'),
          ('ins', '📚 4 слова.'),
                    ('vocab', 'Вопросы и слова', [{
                                 'word': 'кто',
                                 'icon': 'week2/word-who.svg',
                                 'pos': 'вопросительное слово',
                                 'definition': 'вопрос о человеке',
                                 'example': 'Кто это? Это учитель.'}, {
                                 'word': 'что',
                                 'icon': 'week2/word-what.svg',
                                 'pos': 'вопросительное слово',
                                 'definition': 'вопрос о предмете',
                                 'example': 'Что это? Это чай.'}, {
                                 'word': 'предмет',
                                 'icon': 'week2/word-thing.svg',
                                 'pos': 'существительное (м.)',
                                 'definition': 'то, что не человек',
                                 'example': 'Чай — это предмет.'}, {
                                 'word': 'человек',
                                 'icon': 'week2/word-person.svg',
                                 'pos': 'существительное (м.)',
                                 'definition': 'люди',
                                 'example': 'Учитель — это человек.'}]),
          ('ins', '📦 Поставь каждое слово в свой блок. Человек → Кто? Предмет → Что?'),
          ('sort', 'ru-w1l2-s7-sort', [('Кто?', '🧑'), ('Что?', '📦')], [('мальчик', 0), ('девочка', 0), ('мужчина', 0), ('женщина', 0), ('учитель', 0), ('учительница', 0), ('студент', 0), ('студентка', 0), ('кофе', 1), ('чай', 1), ('карта', 1), ('наличные', 1)]),
        ]),
        ('9. Я, ты, он, она, оно', 'grammar', [
          ('ins', '🔑 В настоящем времени «быть» не говорят.'),
          ('ul', ['<strong>я</strong> — Я Анна.', '<strong>ты</strong> — Ты Ник?', '<strong>он · она · оно</strong> — Он студент. Она учительница.']),
          ('p', 'По-русски говорят «Я Анна», «Это Ник», «Он студент» — без глагола. Слово <em>есть</em> здесь не нужно. Местоимение <strong>он</strong> — для мужчины, <strong>она</strong> — для женщины, <strong>оно</strong> — для предмета среднего рода.'),
          ('ins', '✍️ Дополни.'),
          ('test', [('… Анна.', ['Я', 'Ты', 'Он'], 0), ('Ник студент. … студент.', ['Он', 'Она', 'Оно'], 0), ('Анна учительница. … учительница.', ['Она', 'Он', 'Оно'], 0)]),
          ('inp', 'Напиши: Я … . Он … .'),
        ]),
        ('10. Диалог: два напитка', 'input', [
          ('ins', '👀 Читай. 🎧 Слушай.'),
          ('quote', ['A: Здравствуйте!', 'B: Здравствуйте! Я Анна. Вы Ник?', 'A: Да, я Ник. Очень приятно!', 'B: Очень приятно! Кофе или чай?', 'A: Чай, пожалуйста. Для меня.', 'B: Без проблем. Наличные или карта?', 'A: Карта, пожалуйста.', 'B: Хорошо. Вот ваш напиток.', 'A: Спасибо! До свидания!', 'B: До свидания! До встречи!']),
          ('ins', '📚 4 новых выражения.'),
                    ('vocab', 'Новые выражения', [{
                                 'word': 'Очень приятно',
                                 'icon': 'week2/talk-meet.svg',
                                 'pos': 'выражение',
                                 'definition': 'говорят при знакомстве',
                                 'example': 'Очень приятно! Я Ник.'}, {
                                 'word': 'Без проблем',
                                 'icon': 'week2/talk-noproblem.svg',
                                 'pos': 'выражение',
                                 'definition': 'нет проблемы, хорошо',
                                 'example': '— Карта? — Без проблем.'}, {
                                 'word': 'напиток',
                                 'icon': 'week2/word-drink.svg',
                                 'pos': 'существительное (м.)',
                                 'definition': 'то, что пьют',
                                 'example': 'Чай — это напиток.'}, {
                                 'word': 'для меня',
                                 'icon': 'week2/talk-forme.svg',
                                 'pos': 'выражение',
                                 'definition': 'для себя',
                                 'example': 'Чай для меня, пожалуйста.'}]),
          ('ins', '✅ Понятно?'),
          ('test', [('— Кофе или чай? — Чай, пожалуйста. … меня.', ['Для', 'Без', 'С'], 0), ('— Карта, пожалуйста. — … проблем.', ['Без', 'Для', 'Очень'], 0), ('Чай — это … .', ['напиток', 'человек', 'карта'], 0)]),
          ('ins', '🔁 Прочитай диалог с учителем.'), ('rec', 90),
        ]),
        ('11. Представляю двух человек', 'freer-practice', [
          ('ins', '🗣️ Представь двух человек.'),
          ('quote', ['A: Привет!', 'B: Привет! Кто это?', 'A: Это Нико. Он студент.', 'B: А это кто?', 'A: Это Анна. Она учительница.', 'B: Очень приятно!', 'A: Очень приятно!']),
          ('ins', '✍️ Напиши две строки о двух людях.'), ('inp', 'Это … . Он … . Это … . Она … .'), ('rec', 120),
        ]),
        ('12. Конец урока', 'cool-down', [
          ('ins', '✅ Сегодня ты знаешь:'),
          ('ul', ['спрашивать «Как дела?» и отвечать «Хорошо», «Нормально», «Всё хорошо»;', 'восемь слов о людях: мальчик, девочка, мужчина, женщина, учитель, учительница, студент, студентка;', 'род: он, она, оно;', 'как спросить «Кто это?» и ответить «Это …»;', 'как сказать «Он …» и «Она …».', '«Кто?» о человеке, «Что?» о предмете;', 'я, ты, он, она, оно — без глагола «быть»;', '«Очень приятно», «Без проблем», «напиток», «для меня».']),
          ('ins', '✍️ 3 строки о себе.'), ('essay', 'Это … . Он … . Это … . Она … .'),
          ('ins', '🏠 Дома: восемь слов с местоимением. 2 раза.'),
          ('raw', '<p class="lesson-credit"><small>Картинки: OpenMoji, CC BY-SA 4.0 (openmoji.org).</small></p>'),
        ]),
    ],
    'el': [
        ('1. Τι κάνεις;', 'warm-up', [
          ('ins', '👀 Κοίτα. 🎧 Άκου.'),
          ('p', '<strong>Τι κάνεις;</strong>'),
          ('ul', ['Καλά.', 'Μια χαρά.', 'Εντάξει.']),
          ('ins', '🔁 Τώρα ο διάλογος.'),
          ('quote', ['A: Γεια σου, Άννα! Τι κάνεις;', 'B: Μια χαρά, ευχαριστώ. Εσύ;', 'A: Καλά, ευχαριστώ!', 'B: Γεια σου!', 'A: Γεια σου!']),
          ('ins', '🙋 Απάντησε. Μετά ρώτα.'),
          ('test', [('Η Άννα ρωτά: «Τι κάνεις;» Απαντάς:', ['Καλά.', 'Με λένε Άννα.', 'Γεια σου.'], 0),
                    ('Θέλεις να ρωτήσεις την Άννα. Λες:', ['Τι κάνεις;', 'Καλά.', 'Ευχαριστώ.'], 0)]),
          ('inp', 'Καλά. / Μια χαρά. / Εντάξει.'),
          ('ins', '🎧 Πες το.'), ('rec', 30),
        ]),
        ('2. Επανάληψη: το μενού', 'recycling', [
          ('ins', '👀 Κοίτα το μενού.'),
          ('img', 'menus/el-menu.png', 'Ο κατάλογος του καφενείου'),
          ('ins', '🔁 Τέσσερις λέξεις από το μάθημα 1.'),
          ('pairs', 'el-w1l2-menu-pairs', [('έναν καφέ', 'ζεστό ρόφημα'), ('ένα τσάι', 'ζεστό ρόφημα από φύλλα'),
                                           ('μια κάρτα', 'πληρώνεις μ’ αυτήν'), ('μετρητά', 'κέρματα και χαρτονομίσματα')]),
          ('ins', '🎧 Άκου. Παράγγειλε έναν καφέ.'),
          ('quote', ['A: Καλημέρα! Έναν καφέ, παρακαλώ.', 'B: Ορίστε.', 'A: Ευχαριστώ! Με κάρτα.', 'B: Ευχαριστώ, γεια σας!']),
          ('rec', 30),
        ]),
        ('3. Τα πρόσωπα: οκτώ νέες λέξεις', 'input', [
          ('ins', '🔗 Λέξη → εικόνα.'),
          ('match', 'el-w1l2-s2-match', [('people/girl.png', '1', 'το κορίτσι'), ('people/boy.png', '2', 'το αγόρι'), ('people/woman.png', '3', 'η γυναίκα'), ('people/man.png', '4', 'ο άντρας'), ('people/student-m.png', '5', 'ο μαθητής'), ('people/teacher-f.png', '6', 'η δασκάλα'), ('people/student-f.png', '7', 'η μαθήτρια'), ('people/teacher-m.png', '8', 'ο δάσκαλος')]),
          ('ins', '📚 8 λέξεις. Διάβασε τι σημαίνουν.'),
                    ('vocab', 'Πρόσωπα γύρω μας', [{
                                 'word': 'το κορίτσι',
                                 'icon': 'people/girl.png',
                                 'pos': 'ουσιαστικό (ουδέτερο)',
                                 'definition': 'νεαρό θηλυκό παιδί',
                                 'example': 'Το κορίτσι είναι μαθήτρια.'}, {
                                 'word': 'το αγόρι',
                                 'icon': 'people/boy.png',
                                 'pos': 'ουσιαστικό (ουδέτερο)',
                                 'definition': 'νεαρό αρσενικό παιδί',
                                 'example': 'Το αγόρι είναι μαθητής.'}, {
                                 'word': 'η γυναίκα',
                                 'icon': 'people/woman.png',
                                 'pos': 'ουσιαστικό (θηλυκό)',
                                 'definition': 'ενήλικο θηλυκό πρόσωπο',
                                 'example': 'Η γυναίκα είναι δασκάλα.'}, {
                                 'word': 'ο άντρας',
                                 'icon': 'people/man.png',
                                 'pos': 'ουσιαστικό (αρσενικό)',
                                 'definition': 'ενήλικο αρσενικό πρόσωπο',
                                 'example': 'Ο άντρας είναι δάσκαλος.'}, {
                                 'word': 'ο μαθητής',
                                 'icon': 'people/student-m.png',
                                 'pos': 'ουσιαστικό (αρσενικό)',
                                 'definition': 'αγόρι ή άντρας που μαθαίνει σε σχολείο',
                                 'example': 'Ο μαθητής διαβάζει.'}, {
                                 'word': 'η δασκάλα',
                                 'icon': 'people/teacher-f.png',
                                 'pos': 'ουσιαστικό (θηλυκό)',
                                 'definition': 'γυναίκα που διδάσκει σε σχολείο',
                                 'example': 'Η δασκάλα λέει «καλημέρα».'}, {
                                 'word': 'η μαθήτρια',
                                 'icon': 'people/student-f.png',
                                 'pos': 'ουσιαστικό (θηλυκό)',
                                 'definition': 'κορίτσι ή γυναίκα που μαθαίνει σε σχολείο',
                                 'example': 'Η μαθήτρια γράφει.'}, {
                                 'word': 'ο δάσκαλος',
                                 'icon': 'people/teacher-m.png',
                                 'pos': 'ουσιαστικό (αρσενικό)',
                                 'definition': 'άντρας που διδάσκει σε σχολείο',
                                 'example': 'Ο δάσκαλος λέει «γεια σου».'}]),
          ('ins', '↔️ Ένωσε τα ζεύγη: αρσενικό ↔ θηλυκό.'),
          ('pairs', 'el-w1l2-s2-pairs', [('ο δάσκαλος', 'η δασκάλα'), ('ο μαθητής', 'η μαθήτρια'), ('ο άντρας', 'η γυναίκα'), ('το αγόρι', 'το κορίτσι')]),
        ]),
        ('4. Το γένος: ο, η, το · ένας, μια, ένα', 'grammar', [
          ('ins', '🔵 αρσενικό · 🟠 θηλυκό · ⚪ ουδέτερο'),
          ('ul', ['Αρσενικό: <strong>ο</strong> δάσκαλος, <strong>ο</strong> μαθητής, <strong>ο</strong> άντρας.', 'Θηλυκό: <strong>η</strong> δασκάλα, <strong>η</strong> μαθήτρια, <strong>η</strong> γυναίκα.', 'Ουδέτερο: <strong>το</strong> αγόρι, <strong>το</strong> κορίτσι.', 'Αόριστο: <strong>ένας</strong> δάσκαλος, <strong>μια</strong> δασκάλα, <strong>ένα</strong> αγόρι.']),
          ('p', "Το γραμματικό γένος δεν είναι πάντα το φυσικό: το <em>κορίτσι</em> είναι θηλυκό πρόσωπο, αλλά ουδέτερη λέξη. Γι' αυτό μαθαίνουμε τη λέξη με το άρθρο της."),
          ('ins', '✍️ Διάλεξε το άρθρο.'),
          ('test', [('… δασκάλα λέει «καλημέρα».', ['Η', 'Ο', 'Το'], 0), ('… αγόρι είναι μαθητής.', ['Το', 'Ο', 'Η'], 0), ('… άντρας είναι δάσκαλος.', ['Ο', 'Η', 'Το'], 0)]),
          ('link', 'arthra-oristiko-kai-aoristo', 'Ολόκληρος ο κανόνας: το οριστικό και το αόριστο άρθρο'),
        ]),
        ('5. Πρακτική: ποιος, ποια, τι', 'practice', [
          ('ins', '✅ Κατάλαβες;'),
          ('test', [('Ρωτάς για έναν άντρα: … είναι;', ['Ποιος', 'Ποια', 'Τι'], 0), ('Ρωτάς για μια γυναίκα: … είναι;', ['Ποια', 'Ποιος', 'Πού'], 0), ('— Ποια είναι; — … η Άννα.', ['Είναι', 'Είμαι', 'Είσαι'], 0)]),
          ('ins', '👉 Διάλεξε τη σωστή απάντηση.'),
          ('select', [('Είναι η δασκάλα.', True), ('Είναι ο δασκάλα.', False), ('Είναι το δασκάλα.', False)]),
          ('ins', '👥 Διαβάστε: A + B. Μετά αλλάξτε.'), ('rec', 90),
        ]),
        ('6. Αυτός είναι … · Αυτή είναι …', 'grammar', [
          ('ins', '🔑 Αυτός είναι … · Αυτή είναι …'),
          ('p', '<strong>Αυτός είναι</strong> ο Νίκος. <em>Είναι μαθητής.</em>'),
          ('p', '<strong>Αυτή είναι</strong> η Άννα. <em>Είναι δασκάλα.</em>'),
          ('p', '<strong>Αυτό είναι</strong> το αγόρι. <em>Είναι μαθητής.</em>'),
          ('p', 'Το <strong>αυτός</strong> πάει με αρσενικό, το <strong>αυτή</strong> με θηλυκό, το <strong>αυτό</strong> με ουδέτερο. Το ρήμα <strong>είναι</strong> δεν αλλάζει: είναι ο Νίκος, είναι η Άννα, είναι το αγόρι.'),
          ('ins', '✍️ Συμπλήρωσε.'),
          ('test', [('… είναι η δασκάλα.', ['Αυτή', 'Αυτός', 'Αυτό'], 0), ('… είναι ο μαθητής.', ['Αυτός', 'Αυτή', 'Αυτό'], 0), ('… είναι το κορίτσι.', ['Αυτό', 'Αυτός', 'Αυτή'], 0)]),
          ('inp', 'Γράψε: Αυτός είναι …'),
        ]),
        ('7. Ο τόνος και οι καταλήξεις', 'pronunciation', [
          ('ins', '🔊 Ο τόνος αλλάζει τη λέξη. Διάβασε δυνατά.'),
          ('quote', ['δά-σκα-λος — ο τόνος στην πρώτη συλλαβή', 'δα-σκά-λα — ο τόνος στη δεύτερη, και θηλυκό', 'μα-θη-τής — ο τόνος στην τελευταία', 'μα-θή-τρια — ο τόνος στη δεύτερη']),
          ('ul', ['Αρσενικό σε <strong>-ος</strong>: ο δάσκαλος.', 'Θηλυκό σε <strong>-α</strong>: η δασκάλα.', 'Αρσενικό σε <strong>-ής</strong>: ο μαθητής.', 'Θηλυκό σε <strong>-τρια</strong>: η μαθήτρια.']),
          ('ins', '🎧 Άκου. 🔁 Επανάλαβε.'),
          ('test', [('Πού είναι ο τόνος στο «δάσκαλος»;', ['δά', 'σκα', 'λος'], 0), ('Πού είναι ο τόνος στο «μαθητής»;', ['τής', 'μα', 'θη'], 0)]),
          ('rec', 60),
        ]),
        ('8. Ποιος ή τι; Πρόσωπο ή πράγμα', 'grammar', [
          ('ins', '🔑 Δύο ερωτήσεις, δύο δουλειές.'),
          ('ul', ['<strong>Ποιος; Ποια; Ποιο;</strong> → για πρόσωπα. «Ποιος είναι;» — «Είναι ο Νίκος.»', '<strong>Τι;</strong> → για πράγματα. «Τι είναι;» — «Είναι καφές.»']),
          ('p', 'Το γένος λέει αρσενικό, θηλυκό ή ουδέτερο. Η ερώτηση λέει πρόσωπο ή πράγμα. Δεν είναι το ίδιο: ο <em>καφές</em> είναι αρσενικό, αλλά δεν είναι πρόσωπο — ρωτάμε «Τι είναι;».'),
          ('ins', '📚 4 λέξεις.'),
                    ('vocab', 'Ερωτήσεις και λέξεις', [{
                                 'word': 'ποιος / ποια / ποιο',
                                 'icon': 'week2/word-who.svg',
                                 'pos': 'ερωτηματική αντωνυμία',
                                 'definition': 'ερώτηση για πρόσωπο',
                                 'example': 'Ποιος είναι; Είναι ο δάσκαλος.'}, {
                                 'word': 'τι',
                                 'icon': 'week2/word-what.svg',
                                 'pos': 'ερωτηματική αντωνυμία',
                                 'definition': 'ερώτηση για πράγμα',
                                 'example': 'Τι είναι; Είναι τσάι.'}, {
                                 'word': 'το πράγμα',
                                 'icon': 'week2/word-thing.svg',
                                 'pos': 'ουσιαστικό (ουδέτερο)',
                                 'definition': 'κάτι που δεν είναι πρόσωπο',
                                 'example': 'Το τσάι είναι πράγμα.'}, {
                                 'word': 'το πρόσωπο',
                                 'icon': 'week2/word-person.svg',
                                 'pos': 'ουσιαστικό (ουδέτερο)',
                                 'definition': 'άνθρωπος',
                                 'example': 'Ο δάσκαλος είναι πρόσωπο.'}]),
          ('ins', '📦 Βάλε κάθε λέξη στο κουτί της. Πρόσωπο → ποιος, ποια, ποιο. Πράγμα → τι.'),
          ('sort', 'el-w1l2-s7-sort', [('Ποιος', '👨'), ('Ποια', '👩'), ('Ποιο', '🧒'), ('Τι', '📦')], [('ο άντρας', 0), ('ο δάσκαλος', 0), ('ο μαθητής', 0), ('η γυναίκα', 1), ('η δασκάλα', 1), ('η μαθήτρια', 1), ('το αγόρι', 2), ('το κορίτσι', 2), ('ο καφές', 3), ('το τσάι', 3), ('η κάρτα', 3), ('τα μετρητά', 3)]),
        ]),
        ('9. Είμαι, είσαι, είναι', 'grammar', [
          ('ins', '🔑 Το ρήμα «είμαι» έχει τρία πρόσωπα.'),
          ('ul', ['<strong>εγώ είμαι</strong> — Είμαι η Άννα.', '<strong>εσύ είσαι</strong> — Είσαι ο Νίκος;', '<strong>αυτός είναι · αυτή είναι · αυτό είναι</strong> — Είναι δασκάλα.']),
          ('p', 'Στα ελληνικά δεν λέμε πάντα την αντωνυμία: λέμε «Είμαι η Άννα», όχι «Εγώ είμαι η Άννα». Η κατάληξη δείχνει το πρόσωπο. Την αντωνυμία τη λέμε όταν θέλουμε έμφαση: «<em>Εγώ</em> είμαι η Άννα, <em>εσύ</em> είσαι ο Νίκος;»'),
          ('ins', '✍️ Συμπλήρωσε.'),
          ('test', [('Εγώ … η Άννα.', ['είμαι', 'είσαι', 'είναι'], 0), ('Εσύ … ο Νίκος;', ['είσαι', 'είμαι', 'είναι'], 0), ('Αυτή … δασκάλα.', ['είναι', 'είμαι', 'είσαι'], 0)]),
          ('inp', 'Γράψε: Είμαι … . Είσαι … .'),
        ]),
        ('10. Ο διάλογος: δύο ποτά', 'input', [
          ('ins', '👀 Διάβασε. 🎧 Άκου.'),
          ('quote', ['A: Γεια σου!', 'B: Γεια σας! Είμαι η Άννα. Είσαι ο Νίκος;', 'A: Ναι, είμαι ο Νίκος. Χαίρω πολύ!', 'B: Χαίρω πολύ! Καφές ή τσάι;', 'A: Ένα τσάι, παρακαλώ. Για μένα.', 'B: Κανένα πρόβλημα. Μετρητά ή κάρτα;', 'A: Κάρτα, παρακαλώ.', 'B: Εντάξει. Ορίστε το ποτό σας.', 'A: Ευχαριστώ! Αντίο!', 'B: Αντίο! Τα λέμε!']),
          ('ins', '📚 4 νέες φράσεις.'),
                    ('vocab', 'Νέες φράσεις', [{
                                 'word': 'Χαίρω πολύ',
                                 'icon': 'week2/talk-meet.svg',
                                 'pos': 'φράση',
                                 'definition': 'το λέμε όταν γνωρίζουμε κάποιον',
                                 'example': 'Χαίρω πολύ! Είμαι ο Νίκος.'}, {
                                 'word': 'Κανένα πρόβλημα',
                                 'icon': 'week2/talk-noproblem.svg',
                                 'pos': 'φράση',
                                 'definition': 'δεν υπάρχει πρόβλημα, εντάξει',
                                 'example': '— Κάρτα; — Κανένα πρόβλημα.'}, {
                                 'word': 'το ποτό',
                                 'icon': 'week2/word-drink.svg',
                                 'pos': 'ουσιαστικό (ουδέτερο)',
                                 'definition': 'κάτι που πίνουμε',
                                 'example': 'Το τσάι είναι ποτό.'}, {
                                 'word': 'για μένα',
                                 'icon': 'week2/talk-forme.svg',
                                 'pos': 'φράση',
                                 'definition': 'για το πρόσωπό μου',
                                 'example': 'Ένα τσάι για μένα, παρακαλώ.'}]),
          ('ins', '✅ Κατάλαβες;'),
          ('test', [('— Καφές ή τσάι; — Ένα τσάι, παρακαλώ. … μένα.', ['Για', 'Με', 'Σε'], 0), ('— Κάρτα, παρακαλώ. — … πρόβλημα.', ['Κανένα', 'Κάθε', 'Μια'], 0), ('Το τσάι είναι … .', ['ποτό', 'πρόσωπο', 'κάρτα'], 0)]),
          ('ins', '🔁 Διάβασε τον διάλογο με τον δάσκαλο.'), ('rec', 90),
        ]),
        ('11. Γνωρίζω δύο πρόσωπα', 'freer-practice', [
          ('ins', '🗣️ Παρουσίασε δύο πρόσωπα.'),
          ('quote', ['A: Γεια σου!', 'B: Γεια σου! Ποιος είναι;', 'A: Είναι ο Νίκος. Είναι μαθητής.', 'B: Και ποια είναι;', 'A: Είναι η Άννα. Είναι δασκάλα.', 'B: Χάρηκα!', 'A: Χάρηκα!']),
          ('ins', '✍️ Γράψε δύο γραμμές για δύο πρόσωπα.'), ('inp', 'Αυτός είναι … . Αυτή είναι … .'), ('rec', 120),
        ]),
        ('12. Το τέλος', 'cool-down', [
          ('ins', '✅ Σήμερα ξέρεις:'),
          ('ul', ['να ρωτάς «Τι κάνεις;» και να απαντάς «Καλά», «Μια χαρά», «Εντάξει»·', 'οκτώ λέξεις για πρόσωπα: αγόρι, κορίτσι, άντρας, γυναίκα, δάσκαλος, δασκάλα, μαθητής, μαθήτρια·', 'το γένος: ο, η, το · ένας, μια, ένα·', 'να ρωτάς «Ποιος είναι;» και «Ποια είναι;»·', 'να λες «Αυτός είναι …» και «Αυτή είναι …».', '«Ποιος; Ποια; Ποιο;» για πρόσωπα, «Τι;» για πράγματα·', '«Είμαι, είσαι, είναι»·', '«Χαίρω πολύ», «Κανένα πρόβλημα», «το ποτό», «για μένα».']),
          ('ins', '✍️ 3 γραμμές για σένα.'), ('essay', 'Αυτός είναι … . Είναι … . Αυτή είναι … . Είναι … .'),
          ('ins', '🏠 Σπίτι: οι οκτώ λέξεις με το άρθρο τους. 2 φορές.'),
          ('raw', '<p class="lesson-credit"><small>Εικόνες: OpenMoji, CC BY-SA 4.0 (openmoji.org).</small></p>'),
        ]),
    ],
}


LINKS = {
  'en': {
    'girl': 'en:girl:noun',
    'boy': 'en:boy:noun',
    'woman': 'en:woman:noun',
    'man': 'en:man:noun',
    'student': 'en:student:noun',
    'teacher': 'en:teacher:noun',
    'he': 'en:he:pronoun',
    'she': 'en:she:pronoun',
    'who': 'en:who:pronoun',
    'what': 'en:what:pronoun',
    'thing': 'en:thing:noun',
    'person': 'en:person:noun',
    'Nice to meet you': 'en:nice-to-meet-you:phrase',
    'No problem': 'en:no-problem:phrase',
    'drink': 'en:drink:noun',
  },
  'fr': {
    'le garçon': 'fr:garcon:noun',
    'la femme': 'fr:femme:noun',
    "l'homme": 'fr:homme:noun',
    'le professeur': 'fr:professeur:noun',
    'qui': 'fr:qui:pronoun',
    'quoi': 'fr:quoi:pronoun',
    'la chose': 'fr:chose:noun',
    'la personne': 'fr:personne:noun',
    'Pas de problème': 'fr:pas-de-probleme:phrase',
    'la boisson': 'fr:boisson:noun',
  },
  'it': {
    'la ragazza': 'it:ragazza:noun',
    'il ragazzo': 'it:ragazzo:noun',
    'la donna': 'it:donna:noun',
    'lo studente': 'it:studente:noun',
    'il professore': 'it:professore:noun',
    'chi': 'it:chi:pronoun',
    'la persona': 'it:persona:noun',
    'Piacere': 'it:piacere:interjection',
    'Nessun problema': 'it:nessun-problema:phrase',
    'la bevanda': 'it:bevanda:noun',
  },
  'ru': {
    'девочка': 'ru:devochka:noun',
    'мальчик': 'ru:malchik:noun',
    'женщина': 'ru:zhenshchina:noun',
    'мужчина': 'ru:muzhchina:noun',
    'студент': 'ru:student:noun',
    'учитель': 'ru:uchitel:noun',
    'кто': 'ru:kto:pronoun',
    'что': 'ru:chto:pronoun',
    'человек': 'ru:chelovek:noun',
    'напиток': 'ru:napitok:noun',
  },
  'el': {
    'το κορίτσι': 'el:koritsi:noun',
    'το αγόρι': 'el:agori:noun',
    'η γυναίκα': 'el:gynaika:noun',
    'ο άντρας': 'el:andras:noun',
    'ο μαθητής': 'el:mathitis:noun',
    'η δασκάλα': 'el:daskala:noun',
    'ο δάσκαλος': 'el:daskalos:noun',
    'τι': 'el:ti:pronoun',
    'το πράγμα': 'el:pragma:noun',
  },
}

# Eight people, eight glosses: the matching rehearses the word list without a translation column.
# The pairs that differ only by gender (« un homme qui apprend » / « une femme qui apprend ») are the
# ones worth matching, because the learner has to read the article to tell them apart.
PEOPLE = {
    'en': [('girl', 'a young female'), ('boy', 'a young male'), ('woman', 'an adult female'),
           ('man', 'an adult male'), ('student', 'learns at school'), ('teacher', 'teaches at school'),
           ('he', 'a man or a boy'), ('she', 'a woman or a girl')],
    'fr': [('la fille', 'une enfant, féminin'), ('le garçon', 'un enfant, masculin'),
           ('la femme', 'une adulte, féminin'), ("l'homme", 'un adulte, masculin'),
           ("l'étudiant", 'un homme qui apprend'), ("l'étudiante", 'une femme qui apprend'),
           ('le professeur', 'un homme qui enseigne'), ('la professeure', 'une femme qui enseigne')],
    'it': [('la ragazza', 'una giovane, femminile'), ('il ragazzo', 'un giovane, maschile'),
           ('la donna', "un'adulta, femminile"), ("l'uomo", 'un adulto, maschile'),
           ('lo studente', 'un uomo che impara'), ('la studentessa', 'una donna che impara'),
           ('il professore', 'un uomo che insegna'), ('la professoressa', 'una donna che insegna')],
    'ru': [('девочка', 'ребёнок, женский род'), ('мальчик', 'ребёнок, мужской род'),
           ('женщина', 'взрослая, женский род'), ('мужчина', 'взрослый, мужской род'),
           ('студент', 'мужчина, который учится'), ('студентка', 'женщина, которая учится'),
           ('учитель', 'мужчина, который учит'), ('учительница', 'женщина, которая учит')],
    'el': [('το κορίτσι', 'νεαρό θηλυκό'), ('το αγόρι', 'νεαρό αρσενικό'),
           ('η γυναίκα', 'ενήλικη, θηλυκό'), ('ο άντρας', 'ενήλικος, αρσενικό'),
           ('ο μαθητής', 'αγόρι στο σχολείο'), ('η μαθήτρια', 'κορίτσι στο σχολείο'),
           ('ο δάσκαλος', 'άντρας που διδάσκει'), ('η δασκάλα', 'γυναίκα που διδάσκει')],
}

PEOPLE_LABEL = {
    'en': '↔️ Eight words: join each person with what they are.',
    'fr': '↔️ Huit mots : relie chaque personne à ce qu’elle est.',
    'it': '↔️ Otto parole: unisci ogni persona a ciò che è.',
    'ru': '↔️ Восемь слов: соедини человека с тем, кто он.',
    'el': '↔️ Οκτώ λέξεις: ένωσε κάθε πρόσωπο μ’ αυτό που είναι.',
}


def _with_people_review(slides, lang):
    """The word slide is the one that carries the picture match, wherever it sits in the deck."""
    for index, (title, stage, elements) in enumerate(slides):
        if any('cosy-match' in element for element in elements):
            extra = [ins(PEOPLE_LABEL[lang]), pairs(f'{lang}-w1l2-s2-definitions', PEOPLE[lang])]
            return slides[:index] + [(title, stage, list(elements) + extra)] + slides[index + 1:]
    raise ValueError(f'{lang}: no picture-match slide to add the people review to')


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
    slides = with_table(slides, table(f'{lang}-w1l2-table', hint=TABLE_HINTS[lang], **TABLE[lang]), 0)
    slides = _with_people_review(slides, lang)
    deck = Deck(lang, 'w1-l2', SLUGS[lang], TITLES[lang], UNITS[lang], slides, SLIDE_IDS[lang])
    # The cover names the question the page teaches, so it is artwork of its own, not the `warm-up`
    # kind's default; the revision page reuses the warm-up picture because that is what it is.
    deck.banners[0] = f'{MEDIA}banners/{lang}-a1-w1-l2-how-are-you.jpg'
    deck.banners[1] = banner_path(lang, 'warm-up')
    return deck
