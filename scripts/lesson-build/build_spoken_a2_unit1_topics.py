#!/usr/bin/env python3
"""Build the next five A2 Unit 1 topic lessons from one content table."""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "lessons" / "spoken-en-a2"
UNIT = "Unit 1. Interactive Everyday Speech & Social Connections"
WRITE = "--write" in __import__("sys").argv

LESSONS = [
    {
        "id": "en-spoken-a2-planning-a-route",
        "title": "Planning a Route",
        "duration": 50,
        "canDo": "I can plan a route and explain it clearly.",
        "objectives": [
            "use imperatives to give clear directions",
            "use the first conditional to warn about traffic or time",
            "use the chunks: What's the best way to..., Go past..., Turn left at..., Take the second exit..., You can't miss it"
        ],
        "materials": "A simple town map, route prompt cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner explains a route from the station to a chosen place and answers two questions. Evidence: recorded route and teacher observation of imperatives and first conditional.",
        "homework": "Record a two-minute route from your home to a place you know. Use three imperatives and two first conditional sentences.",
        "prior": "Recycles place description and past narration from Lessons 3–5.",
        "next": "Lesson 7 recycles routes and adds a difficult-journey story.",
        "vocab": ["route", "map", "turn", "junction", "motorway", "exit", "avoid", "traffic", "short cut", "arrive"],
        "grammar": [
            ("first-conditional", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/first-conditional.html"),
            ("imperatives", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/imperatives.html"),
        ],
        "phonetics": "Stress the direction word: go PAST, turn LEFT, SECOND exit. Keep 'to' weak in 'the best way to get'.",
        "warmup": "Think of a journey you make often. What is the best way to get there, and why?",
        "warmup_placeholder": "The best way to ... is ... because ...",
        "retrieval": [
            "How do you usually travel to work or school?",
            "What is the nearest station or bus stop to your home?",
            "Do you prefer the bus or the train? Why?",
            "What do you do when there is a lot of traffic?",
            "What is one place in your town a visitor should see?"
        ],
        "chunks": [
            "What's the best way to get to ...?",
            "Go past the ...",
            "Turn left at the ...",
            "Take the second exit.",
            "Avoid the ... at rush hour.",
            "If you leave now, you'll ...",
            "You can't miss it."
        ],
        "chunk_questions": [
            "What's the best way to get to the station?",
            "How do I get to the museum from here?",
            "Should I take the bus or walk?",
            "Where do I turn for the market?",
            "What should I avoid at five o'clock?"
        ],
        "chunk_test": ("Which phrase gives a warning about time?", ["Go past the bank.", "If you leave now, you'll catch it.", "You can't miss it."]),
        "chunk_input": "One direction I will use: ...",
        "pron_lines": ["Go PAST the station.", "TURN left at the lights.", "Take the SECOND exit.", "You can't MISS it."],
        "pron_test": ("Which word carries the main stress in 'Turn left at the lights'?", ["Turn", "left", "lights"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-first-conditional", "If you leave now, you'll catch the train.\nIf you take the motorway, you'll avoid the traffic."),
            ("en-a1-imperatives", "Go straight on.\nTurn left at the lights.\nTake the second exit.\nDon't go through the centre."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["If you will leave now, you catch the train.", "If you leave now, you'll catch the train.", "If you leave now, you catch the train."]),
        "grammar_input": "Write one direction and one warning: ...",
        "dialogue": "A: What's the best way to get to the museum?\nB: Go past the station and turn left at the lights.\nA: Is it far?\nB: No, about ten minutes. Take the second exit at the roundabout.\nA: Should I take the bus?\nB: If you leave now, you'll get there before the crowds. You can't miss it.",
        "comp_tests": [
            ("Where does B say to turn left?", ["At the station", "At the lights", "At the museum"]),
            ("Why does B suggest leaving now?", ["To avoid the crowds", "To buy a ticket", "To meet a friend"]),
        ],
        "comp_input": "What is the final direction? ...",
        "task_bullets": [
            "Plan a route from the station to a place in town.",
            "Use three imperatives and two first conditional sentences.",
            "Explain the route to your partner; your partner draws it.",
            "Then compare drawings and fix one unclear direction."
        ],
        "task_input": "My route: First, ... . Then, ... .",
        "errors": ["Go straightly.", "Turn on left.", "If you will leave now, you miss it.", "Take second exit."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one shortcut and one warning about traffic.",
        "adapt": ["Easier: give a direct route with three steps.", "Harder: add a closed road and a time problem.", "Group: plan three different routes and choose the fastest."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which direction was clearest? Which warning was most useful?",
        "homework_text": "Record a two-minute route from your home to a place you know. Use three imperatives and two first conditional sentences.",
        "closing": "Close: give your partner one direction they can repeat."
    },
    {
        "id": "what-a-journey",
        "title": "What a Journey",
        "duration": 50,
        "canDo": "I can tell a story about a difficult journey.",
        "objectives": [
            "use the past simple for the main events",
            "use the past continuous for the background",
            "use the chunks: What a journey!, We set off..., We got stuck..., We missed..., In the end..."
        ],
        "materials": "Journey prompt cards, a short model story, a shared notes sheet and a voice recorder.",
        "assessment": "The learner tells a two-minute difficult-journey story and answers three follow-up questions. Evidence: recorded story and teacher observation of past narrative tenses.",
        "homework": "Record a two-minute story about a difficult journey. Use five past simple verbs and two past continuous sentences.",
        "prior": "Recycles route language from Lesson 6 and past narration from Lesson 2.",
        "next": "Lesson 8 recycles journey vocabulary and adds travel budgets.",
        "vocab": ["journey", "delay", "miss", "catch", "platform", "traffic", "arrive", "lost", "smooth", "nightmare"],
        "grammar": [
            ("review-of-verb-tenses", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/review-of-verb-tenses.html"),
        ],
        "phonetics": "Stress the reaction: What a JOUR-ney! We got STUCK. We MISSED the train. In the END.",
        "warmup": "What was the last journey you took? Was it smooth or difficult?",
        "warmup_placeholder": "My last journey was ... . It was ... because ...",
        "retrieval": [
            "Where did you go on your last trip?",
            "How did you travel?",
            "What time did you leave?",
            "Was the journey smooth? Why?",
            "What did you do when you arrived?"
        ],
        "chunks": [
            "What a journey!",
            "We set off at ...",
            "We got stuck in ...",
            "We missed the ...",
            "We had to ...",
            "In the end, ...",
            "It was a nightmare."
        ],
        "chunk_questions": [
            "How was your journey?",
            "What time did you set off?",
            "What went wrong?",
            "What did you have to do?",
            "How did it end?"
        ],
        "chunk_test": ("Which chunk shows the final result?", ["We set off at six.", "We got stuck in traffic.", "In the end, we arrived late."]),
        "chunk_input": "One sentence from my journey story: ...",
        "pron_lines": ["What a JOUR-ney!", "We got STUCK in traffic.", "We MISSED the train.", "In the END, we arrived."],
        "pron_test": ("Which word is strongest in 'What a journey!'?", ["What", "a", "journey"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-review-of-verb-tenses", "Past simple for main events: We missed the train.\nPast continuous for background: It was raining and people were waiting.\nPast perfect for an earlier event: The train had already left."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["We was waiting on the platform.", "We were waiting on the platform.", "We waiting on the platform."]),
        "grammar_input": "Set the scene: It was ... and people were ... .",
        "dialogue": "A: What a journey! We set off at six, but the traffic was terrible.\nB: Oh no. Did you miss the train?\nA: Yes. We got to the station late and the train had already left.\nB: What did you do?\nA: We had to wait two hours. In the end, we arrived at midnight.\nB: That sounds like a nightmare!",
        "comp_tests": [
            ("Why did they miss the train?", ["The traffic was terrible.", "They woke up late.", "The train was cancelled."]),
            ("What did they have to do?", ["Take a taxi", "Wait two hours", "Go home"]),
        ],
        "comp_input": "How did the journey end? ...",
        "task_bullets": [
            "Tell a two-minute story about a difficult journey.",
            "Use five past simple verbs and two past continuous sentences.",
            "Use at least four chunks from the lesson.",
            "The group asks three follow-up questions."
        ],
        "task_input": "My story starts: We set off at ... and ...",
        "errors": ["I miss the train yesterday.", "We was waiting for two hours.", "The train had delay.", "I have seen the announcement."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one background detail and one reaction.",
        "adapt": ["Easier: tell a one-minute story with three events.", "Harder: add a problem, a surprise and a lesson.", "Group: chain story — each person adds one sentence."],
        "adapt_input": "One detail I will add: ...",
        "review": "Review: which tense made the story clearest? Which reaction sounded most natural?",
        "homework_text": "Record a two-minute story about a difficult journey. Use five past simple verbs and two past continuous sentences.",
        "closing": "Close: say what you learned from the journey."
    },
    {
        "id": "en-spoken-a2-money-matters-travelling",
        "title": "Money Matters Travelling",
        "duration": 50,
        "canDo": "I can discuss a travel budget and make money choices.",
        "objectives": [
            "ask about prices with How much...?",
            "use much, many, little and few",
            "use should and have to for money advice",
            "use the chunks: I can't afford..., It's worth it, We should save on..., Let's budget..."
        ],
        "materials": "Budget cards, price cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner plans a weekend budget with a partner and agrees on two savings. Evidence: recorded budget conversation and teacher observation of quantity and advice language.",
        "homework": "Record a two-minute weekend budget plan. Use three quantity phrases and two pieces of advice.",
        "prior": "Recycles journey language from Lessons 6–7.",
        "next": "Lesson 9 recycles shopping and adds countable and uncountable food nouns.",
        "vocab": ["budget", "currency", "exchange", "cash", "card", "fee", "tip", "expensive", "afford", "save"],
        "grammar": [
            ("much-many-little-few", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/much-many-little-few.html"),
            ("have-to-must-mustnt", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/have-to-must-mustnt.html"),
        ],
        "phonetics": "Stress the money word: How MUCH does it COST? I can't afFORD it. It's WORTH it. CASH or CARD?",
        "warmup": "How much do you usually spend on a weekend trip? What do you spend it on?",
        "warmup_placeholder": "I usually spend ... on ... . I spend most on ... .",
        "retrieval": [
            "How much does a coffee cost in your town?",
            "Do you prefer cash or card? Why?",
            "What is the most expensive thing you bought last month?",
            "How do you save money when you travel?",
            "Is it better to book early or late? Why?"
        ],
        "chunks": [
            "How much does ... cost?",
            "I can't afford ...",
            "It's worth it.",
            "We should save on ...",
            "Let's budget ... for ...",
            "Cash or card?",
            "That's too expensive."
        ],
        "chunk_questions": [
            "How much does the hotel cost?",
            "Can we afford a taxi?",
            "Is the museum worth it?",
            "Where should we save money?",
            "How much should we budget for food?"
        ],
        "chunk_test": ("Which phrase gives advice?", ["How much does it cost?", "We should save on transport.", "Cash or card?"]),
        "chunk_input": "One money choice: ...",
        "pron_lines": ["How MUCH does it COST?", "I can't afFORD it.", "It's WORTH it.", "CASH or CARD?"],
        "pron_test": ("Which word is strongest in 'I can't afford it'?", ["I", "can't", "afford"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-much-many-little-few", "How much money do you need?\nHow many tickets did you buy?\nWe have little time and few options."),
            ("en-a2-have-to-must-mustnt", "We have to book early.\nYou should save on food.\nWe mustn't spend everything on the hotel."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["How much tickets did you buy?", "How many tickets did you buy?", "How many money do you need?"]),
        "grammar_input": "Write one budget sentence: We have ... and we need ... .",
        "dialogue": "A: How much does the train cost?\nB: Forty euros return. But we have little time, so we should take the fast train.\nA: Can we afford a hotel near the station?\nB: No, it's too expensive. Let's budget eighty euros for a hostel.\nA: Good. We can save on food and eat at the market.\nB: It's worth it. The market is the best part of the trip.",
        "comp_tests": [
            ("How much is the train?", ["Twenty euros", "Forty euros", "Eighty euros"]),
            ("Where will they save money?", ["On the train", "On food", "On the hostel"]),
        ],
        "comp_input": "What is their hotel budget? ...",
        "task_bullets": [
            "Plan a weekend budget with your partner.",
            "Include transport, accommodation, food and one activity.",
            "Use three quantity phrases and two pieces of advice.",
            "Agree on two things to save on."
        ],
        "task_input": "Our budget: transport ... , hotel ... , food ... .",
        "errors": ["How much money cost?", "I have few money.", "We should to save.", "It's too much expensive."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one reason why something is worth it.",
        "adapt": ["Easier: plan a one-day budget.", "Harder: add an unexpected cost and a currency exchange.", "Group: compare two budgets and choose the better value."],
        "adapt_input": "One extra cost I will add: ...",
        "review": "Review: which saving was most useful? Which quantity phrase was new?",
        "homework_text": "Record a two-minute weekend budget plan. Use three quantity phrases and two pieces of advice.",
        "closing": "Close: say one thing you can afford and one thing you can't."
    },
    {
        "id": "en-spoken-a2-cereals-you-forget",
        "title": "Cereals You Forget",
        "duration": 50,
        "canDo": "I can talk about breakfast shopping and quantities.",
        "objectives": [
            "use countable and uncountable nouns",
            "ask and answer with how much and how many",
            "use the chunks: We're out of..., Could you pick up...?, A packet of..., We don't have enough..."
        ],
        "materials": "Breakfast shopping list, food picture cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner completes a breakfast shopping role-play with quantities and checks the list. Evidence: recorded role-play and teacher observation of countable/uncountable nouns.",
        "homework": "Record a two-minute breakfast shopping list. Use five quantities and three 'We're out of...' sentences.",
        "prior": "Recycles money and budget language from Lesson 8.",
        "next": "Lesson 10 recycles shopping and adds gift buying.",
        "vocab": ["cereal", "oats", "muesli", "breakfast", "packet", "bowl", "sugar", "milk", "healthy", "forget"],
        "grammar": [
            ("countable-uncountable", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/countable-uncountable.html"),
        ],
        "phonetics": "Stress the quantity: a PACK-et of oats, a BOT-tle of juice, e-NOUGH. Link 'out of' in 'We're out of milk'.",
        "warmup": "What do you usually have for breakfast? What do you always forget to buy?",
        "warmup_placeholder": "I usually have ... . I always forget ... .",
        "retrieval": [
            "What is in your fridge now?",
            "How much milk do you drink in a week?",
            "How many eggs are in your fridge?",
            "Do you eat cereal for breakfast?",
            "What do you buy every week?"
        ],
        "chunks": [
            "We're out of ...",
            "Could you pick up ...?",
            "A packet of ...",
            "A bottle of ...",
            "A bowl of ...",
            "We don't have enough ...",
            "How much ... do we need?"
        ],
        "chunk_questions": [
            "What are we out of?",
            "Could you pick up some milk?",
            "How much cereal do we need?",
            "How many eggs do we have?",
            "Do we have enough sugar?"
        ],
        "chunk_test": ("Which phrase asks about an uncountable noun?", ["How many eggs?", "How much milk?", "How many packets?"]),
        "chunk_input": "One shopping item: ...",
        "pron_lines": ["We're OUT of milk.", "A PACK-et of oats.", "A BOT-tle of juice.", "We don't have e-NOUGH."],
        "pron_test": ("Which word is strongest in 'a packet of oats'?", ["a", "packet", "oats"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-countable-uncountable", "Countable: eggs, packets, bottles. How many?\nUncountable: milk, sugar, cereal. How much?\nUse a packet of, a bottle of, a bowl of to count uncountable nouns."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["How many milk do we need?", "How much milk do we need?", "How much eggs do we need?"]),
        "grammar_input": "Write your list: We need ... and ... .",
        "dialogue": "A: We're out of milk and cereal.\nB: Could you pick up a bottle of milk and a packet of oats?\nA: How much milk do we need?\nB: Two bottles. And we don't have enough sugar.\nA: How many eggs are left?\nB: Only two. Let's add a box of eggs.",
        "comp_tests": [
            ("What are they out of?", ["Milk and cereal", "Bread and eggs", "Sugar and tea"]),
            ("How much milk do they need?", ["One bottle", "Two bottles", "A packet"]),
        ],
        "comp_input": "What else do they need? ...",
        "task_bullets": [
            "Role-play a breakfast shopping conversation.",
            "Use five quantities: a packet of, a bottle of, a bowl of, a box of, a kilo of.",
            "Ask two how much and two how many questions.",
            "Check the list together at the end."
        ],
        "task_input": "Our list: ...",
        "errors": ["We need a cereal.", "How many milk?", "I need a bread.", "We don't have enough of eggs."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one healthy choice and one treat.",
        "adapt": ["Easier: shop for one breakfast.", "Harder: shop for a family of four with a budget.", "Group: compare lists and find three differences."],
        "adapt_input": "One extra item I will add: ...",
        "review": "Review: which quantity phrase was easiest? Which noun is uncountable?",
        "homework_text": "Record a two-minute breakfast shopping list. Use five quantities and three 'We're out of...' sentences.",
        "closing": "Close: say one thing you need and how much of it."
    },
    {
        "id": "en-spoken-a2-buying-small-gifts",
        "title": "Buying Small Gifts",
        "duration": 50,
        "canDo": "I can buy a small gift in a shop.",
        "objectives": [
            "ask for a product with I'm looking for...",
            "ask about price with How much is...?",
            "ask for wrapping and a receipt",
            "use the chunks: Do you have...?, I'll take it, Could you wrap it?"
        ],
        "materials": "Gift-shop picture cards, price cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner buys a gift under a budget and asks three questions. Evidence: recorded shop role-play and teacher observation of polite requests.",
        "homework": "Record a two-minute gift-shop dialogue. Ask three questions and buy one item under twenty pounds.",
        "prior": "Recycles quantities and shopping from Lesson 9.",
        "next": "Lesson 11 moves to public transport and services.",
        "vocab": ["gift", "present", "souvenir", "wrap", "receipt", "choose", "price", "useful", "special", "shop assistant"],
        "grammar": [
            ("much-many-little-few", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/much-many-little-few.html"),
        ],
        "phonetics": "Stress the request: I'm LOOK-ing for a GIFT. How MUCH is it? Could you WRAP it? I'll TAKE it.",
        "warmup": "When did you last buy a gift? Who was it for, and what did you choose?",
        "warmup_placeholder": "I last bought a gift for ... . I chose ... because ...",
        "retrieval": [
            "What do you usually buy for a birthday?",
            "Do you prefer giving experiences or objects? Why?",
            "How much do you usually spend on a gift?",
            "Where do you buy gifts in your town?",
            "Do you keep receipts? Why?"
        ],
        "chunks": [
            "I'm looking for ...",
            "Do you have ...?",
            "How much is ...?",
            "Could you wrap it?",
            "I'll take it.",
            "Can I have a receipt?"
        ],
        "chunk_questions": [
            "Can I help you?",
            "What are you looking for?",
            "Do you have this in blue?",
            "How much is this?",
            "Would you like it wrapped?"
        ],
        "chunk_test": ("Which phrase asks for a receipt?", ["I'll take it.", "Can I have a receipt?", "Could you wrap it?"]),
        "chunk_input": "One gift idea: ...",
        "pron_lines": ["I'm LOOK-ing for a GIFT.", "How MUCH is it?", "Could you WRAP it?", "I'll TAKE it."],
        "pron_test": ("Which word is strongest in 'How much is it?'", ["How", "much", "is"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-much-many-little-few", "How much is this gift?\nHow many gifts did you buy?\nI have little time and few ideas."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["How much cost this?", "How much is this?", "How many is this?"]),
        "grammar_input": "Ask about a gift: How much ...?",
        "dialogue": "A: I'm looking for a gift for a friend.\nB: Do you have a price in mind?\nA: Under twenty pounds. Do you have anything useful?\nB: How about this notebook? It's twelve pounds.\nA: How much is the blue one?\nB: Fifteen. Would you like it wrapped?\nA: Yes, please. Could you wrap it? And can I have a receipt?",
        "comp_tests": [
            ("What is the budget?", ["Under ten pounds", "Under twenty pounds", "Under fifty pounds"]),
            ("What does A buy?", ["A blue notebook", "A wrapped gift", "A receipt"]),
        ],
        "comp_input": "How much is the blue notebook? ...",
        "task_bullets": [
            "Buy a gift for a friend with a twenty-pound budget.",
            "Ask three questions: Do you have...? How much...? Could you wrap...?",
            "Ask for a receipt.",
            "The shop assistant offers one alternative."
        ],
        "task_input": "I'm looking for ... for ... .",
        "errors": ["I look for a gift.", "How much cost?", "I want buy this.", "I take it."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one reason why the gift is special.",
        "adapt": ["Easier: buy one item with a clear price.", "Harder: compare three gifts and negotiate a small discount.", "Group: buy gifts for three different people."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which question was most polite? Which gift was best value?",
        "homework_text": "Record a two-minute gift-shop dialogue. Ask three questions and buy one item under twenty pounds.",
        "closing": "Close: say what you bought and why."
    },
    {
        "id": "presents",
        "title": "Presents",
        "duration": 50,
        "canDo": "I can talk about presents I have given and received.",
        "objectives": [
            "use the present perfect for life experience",
            "contrast have given and gave",
            "use the chunks: Have you ever...?, I've just..., I've never..., It was a surprise"
        ],
        "materials": "Present picture cards, a short model gift story, a shared notes sheet and a voice recorder.",
        "assessment": "The learner talks about two presents they have given or received and answers three questions. Evidence: recorded talk and teacher observation of present perfect.",
        "homework": "Record a two-minute talk about the best present you have received. Use five present perfect sentences.",
        "prior": "Recycles gift-shop language from Lesson 10.",
        "next": "Lesson 12 moves to pet supplies and have got.",
        "vocab": ["present", "birthday", "anniversary", "surprise", "give", "receive", "wrap", "thoughtful", "expensive", "favourite"],
        "grammar": [
            ("present-perfect-form-use", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/present-perfect-form-use.html"),
        ],
        "phonetics": "Stress the experience word: Have you EVER received a surprise? I've JUST bought it. I've NEVER had one. It was so THOUGHT-ful.",
        "warmup": "What is the best present you have ever received? Who gave it to you?",
        "warmup_placeholder": "The best present I've ever received is ... .",
        "retrieval": [
            "What present did you buy last year?",
            "Who do you usually buy presents for?",
            "Do you prefer giving or receiving presents? Why?",
            "What was the last surprise you had?",
            "What is a good present for a friend?"
        ],
        "chunks": [
            "Have you ever received ...?",
            "I've just bought ...",
            "I've never had ...",
            "It was a surprise.",
            "It was really thoughtful.",
            "I gave ... a ... for ...",
            "It's my favourite ..."
        ],
        "chunk_questions": [
            "Have you ever received a surprise present?",
            "What's the best present you've ever had?",
            "Have you ever given a present you loved?",
            "What did you buy for the last birthday?",
            "Why was it thoughtful?"
        ],
        "chunk_test": ("Which sentence describes life experience?", ["I bought it yesterday.", "I've never received a surprise.", "I'm buying it now."]),
        "chunk_input": "One present story: ...",
        "pron_lines": ["Have you EVER received a surprise?", "I've JUST bought it.", "I've NEVER had one.", "It was so THOUGHT-ful."],
        "pron_test": ("Which word is strongest in 'It was so thoughtful'?", ["It", "was", "thoughtful"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-present-perfect-form-use", "Experience: I've received some strange presents.\nRecent news: I've just bought a gift.\nNever: I've never had a surprise party.\nPast time: I gave her a book last year. (not I have given her a book last year)"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I have received it yesterday.", "I received it yesterday.", "I have receive it yesterday."]),
        "grammar_input": "Write one present experience: I've ... .",
        "dialogue": "A: Have you ever received a surprise present?\nB: Yes, once. My friends gave me a trip for my birthday.\nA: That sounds amazing! Was it expensive?\nB: Not really, but it was really thoughtful.\nA: What's the best present you've ever given?\nB: I've just bought my sister a photo book. She loves it.",
        "comp_tests": [
            ("What surprise did B receive?", ["A trip", "A photo book", "A party"]),
            ("Why was it thoughtful?", ["It was expensive.", "It was personal.", "It was late."]),
        ],
        "comp_input": "What has B just bought? ...",
        "task_bullets": [
            "Talk about two presents: one you have received and one you have given.",
            "Use five present perfect sentences.",
            "Use at least four chunks from the lesson.",
            "Your partner asks three follow-up questions."
        ],
        "task_input": "The best present I've ever ... was ... .",
        "errors": ["I have received it yesterday.", "I ever received a surprise.", "I have gave her a book.", "I didn't never receive one."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one reason why the present was thoughtful.",
        "adapt": ["Easier: talk about one present for one minute.", "Harder: compare two presents and recommend one.", "Group: present circle — each person describes one gift."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which present story was clearest? Which present perfect sentence was new?",
        "homework_text": "Record a two-minute talk about the best present you have received. Use five present perfect sentences.",
        "closing": "Close: say one present you will never forget."
    },
    {
        "id": "en-spoken-a2-pet-shop-vocabulary",
        "title": "Pet Shop Vocabulary",
        "duration": 50,
        "canDo": "I can ask for pet supplies in a shop.",
        "objectives": [
            "use have got to describe a pet",
            "use need + noun and need + infinitive",
            "use the chunks: I've got a..., I need..., Do you have...?, Can I have...?"
        ],
        "materials": "Pet picture cards, supply price cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner buys supplies for a pet and asks three questions. Evidence: recorded shop role-play and teacher observation of have got and need.",
        "homework": "Record a two-minute pet-shop dialogue. Use have got, need and five supply words.",
        "prior": "Recycles shopping and quantities from Lessons 9–10.",
        "next": "Lesson 13 moves to office stationery and requests.",
        "vocab": ["pet", "food", "bowl", "lead", "cage", "toy", "vet", "breed", "feed", "adopt"],
        "grammar": [
            ("have-got", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/have-got.html"),
            ("verb-patterns-infinitive-ing", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/verb-patterns-infinitive-ing.html"),
        ],
        "phonetics": "Stress the pet and the need: I've GOT a cat. I NEED some food. Do you HAVE a lead? How MUCH is it?",
        "warmup": "Do you have a pet? What do you need to look after it?",
        "warmup_placeholder": "I've got ... . I need ... for ... .",
        "retrieval": [
            "What pets do people keep in your country?",
            "What does a cat need every day?",
            "Where do you buy pet food?",
            "Have you ever visited a vet?",
            "What is a good name for a dog?"
        ],
        "chunks": [
            "I've got a ...",
            "I need ...",
            "Do you have ...?",
            "How much is ...?",
            "Can I have ...?",
            "I'm looking for ..."
        ],
        "chunk_questions": [
            "What pet have you got?",
            "What do you need for it?",
            "Do you have a bowl?",
            "How much is this lead?",
            "Can I have a bag of food?"
        ],
        "chunk_test": ("Which sentence describes possession?", ["I need some food.", "I've got a cat.", "How much is it?"]),
        "chunk_input": "One pet supply: ...",
        "pron_lines": ["I've GOT a cat.", "I NEED some food.", "Do you HAVE a lead?", "How MUCH is it?"],
        "pron_test": ("Which word is strongest in 'I've got a cat'?", ["I've", "got", "cat"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-have-got", "I've got a dog. She's got two cats.\nHave you got a pet? Yes, I have. / No, I haven't."),
            ("en-a1-verb-patterns-infinitive-ing", "I need some food. (need + noun)\nI need to feed the cat. (need + infinitive)\nThe cat needs a new toy."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I've got a dog.", "I have got a dog food.", "I got have a dog."]),
        "grammar_input": "Describe your pet: I've got ... and I need ... .",
        "dialogue": "A: I'm looking for food for a small dog.\nB: Do you have a breed in mind?\nA: She's a terrier. I've got a lead, but I need a new bowl.\nB: How about this one? It's eight pounds.\nA: Can I have two bags of food and this bowl?\nB: Of course. That's twenty-two pounds.",
        "comp_tests": [
            ("What pet does A have?", ["A cat", "A small dog", "A rabbit"]),
            ("What does A need?", ["A lead", "A bowl", "A cage"]),
        ],
        "comp_input": "How much does A pay? ...",
        "task_bullets": [
            "Buy supplies for a pet in a pet shop.",
            "Use have got, need and five supply words.",
            "Ask three questions: Do you have...? How much...? Can I have...?",
            "The shop assistant recommends one alternative."
        ],
        "task_input": "I've got a ... and I need ... .",
        "errors": ["I have got a dog food.", "I need buy food.", "Do you have got a bowl?", "How much cost?"],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one reason why the pet needs the item.",
        "adapt": ["Easier: buy two items for one pet.", "Harder: compare two products and choose the better value.", "Group: buy supplies for three different pets."],
        "adapt_input": "One extra item I will add: ...",
        "review": "Review: which supply was most useful? Which have got sentence was correct?",
        "homework_text": "Record a two-minute pet-shop dialogue. Use have got, need and five supply words.",
        "closing": "Close: say what your pet needs most."
    },
    {
        "id": "en-spoken-a2-office-stationery-words",
        "title": "Office Stationery Words",
        "duration": 50,
        "canDo": "I can order office stationery.",
        "objectives": [
            "make polite requests with can and could",
            "use some, any, much and many",
            "use the chunks: Can I have...?, We need some..., Do we have any...?, We're out of..."
        ],
        "materials": "Stationery picture cards, an order form, a shared notes sheet and a voice recorder.",
        "assessment": "The learner orders stationery for a team and checks quantities. Evidence: recorded order and teacher observation of requests and quantifiers.",
        "homework": "Record a two-minute stationery order. Use five items, three requests and two quantity questions.",
        "prior": "Recycles shopping and quantities from Lessons 9–12.",
        "next": "Lesson 14 moves to daily routines and the present simple.",
        "vocab": ["pen", "pencil", "paper", "folder", "stapler", "envelope", "notebook", "printer", "order", "supply"],
        "grammar": [
            ("could", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/could.html"),
            ("much-many-little-few", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/much-many-little-few.html"),
        ],
        "phonetics": "Stress the request and quantity: Can I HAVE some paper? We need a FOLD-er. Do we have ANY pens? Could you OR-der more?",
        "warmup": "What stationery is on your desk right now? What do you use most?",
        "warmup_placeholder": "On my desk I have ... . I use ... most.",
        "retrieval": [
            "What do you write with?",
            "How much paper do you use in a week?",
            "Do you prefer a notebook or a computer? Why?",
            "Where do you keep your files?",
            "What office item do you always lose?"
        ],
        "chunks": [
            "Can I have ...?",
            "We need some ...",
            "Do we have any ...?",
            "How many ... do we need?",
            "Could you order ...?",
            "We're out of ..."
        ],
        "chunk_questions": [
            "Can I have some paper?",
            "Do we have any folders?",
            "How many pens do we need?",
            "Could you order more envelopes?",
            "What are we out of?"
        ],
        "chunk_test": ("Which question asks about a countable item?", ["How much paper?", "How many pens?", "How much stationery?"]),
        "chunk_input": "One item we need: ...",
        "pron_lines": ["Can I HAVE some paper?", "We need a FOLD-er.", "Do we have ANY pens?", "Could you OR-der more?"],
        "pron_test": ("Which word is strongest in 'We need a folder'?", ["We", "need", "folder"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-could", "Can I have some paper?\nCould you order more envelopes?\nCould we have a new printer?"),
            ("en-a2-much-many-little-few", "How much paper do we need?\nHow many pens do we need?\nWe have little paper and few folders."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["How many paper do we need?", "How much paper do we need?", "How much pens do we need?"]),
        "grammar_input": "Write one order: We need ... and ... .",
        "dialogue": "A: We're out of paper and folders.\nB: How much paper do we need?\nA: Two boxes. And could you order ten folders?\nB: Do we have any envelopes?\nA: Only a few. Can I have one more box?\nB: Of course. I'll send the order this afternoon.",
        "comp_tests": [
            ("What are they out of?", ["Paper and folders", "Pens and printers", "Envelopes and staplers"]),
            ("How many folders do they need?", ["Two", "Ten", "Twenty"]),
        ],
        "comp_input": "When will B send the order? ...",
        "task_bullets": [
            "Order stationery for a team of five.",
            "Use five items and three requests with can or could.",
            "Ask two how much and two how many questions.",
            "Check the order form together at the end."
        ],
        "task_input": "Our order: ...",
        "errors": ["How many paper?", "We need any pens.", "Could you to order more?", "We're out of the paper."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one reason for the order and one deadline.",
        "adapt": ["Easier: order three items.", "Harder: add a budget and a delivery problem.", "Group: compare two orders and choose the cheaper one."],
        "adapt_input": "One extra item I will add: ...",
        "review": "Review: which request was most polite? Which quantity question was correct?",
        "homework_text": "Record a two-minute stationery order. Use five items, three requests and two quantity questions.",
        "closing": "Close: say one item you need and how many."
    },
    {
        "id": "en-spoken-a2-shower-talk",
        "title": "Shower Talk",
        "duration": 50,
        "canDo": "I can talk about my daily routine.",
        "objectives": [
            "use the present simple for routines",
            "use frequency adverbs: always, usually, sometimes, never",
            "use the chunks: I usually..., After that..., Before I..., How often...?"
        ],
        "materials": "Routine picture cards, a daily schedule, a shared notes sheet and a voice recorder.",
        "assessment": "The learner describes a morning routine and compares it with a partner. Evidence: recorded routine and teacher observation of present simple and frequency adverbs.",
        "homework": "Record a two-minute description of your morning routine. Use six present simple verbs and four frequency adverbs.",
        "prior": "Recycles daily vocabulary and time phrases.",
        "next": "Lesson 15 moves to beds, sleep and too/enough.",
        "vocab": ["shower", "shampoo", "soap", "towel", "brush", "morning", "evening", "routine", "hot", "cold"],
        "grammar": [
            ("present-simple", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/present-simple.html"),
        ],
        "phonetics": "Stress the routine word: I USUally shower at seven. I ALways brush my teeth. I NEVER skip breakfast. How OFten do you...?",
        "warmup": "What is the first thing you do in the morning? What is the last thing you do at night?",
        "warmup_placeholder": "In the morning, I usually ... . At night, I ... .",
        "retrieval": [
            "What time do you get up?",
            "Do you shower in the morning or at night?",
            "What do you have for breakfast?",
            "How often do you exercise?",
            "What do you do before bed?"
        ],
        "chunks": [
            "I usually ...",
            "I always ...",
            "I sometimes ...",
            "I never ...",
            "After that, ...",
            "Before I ... , I ...",
            "How often ...?"
        ],
        "chunk_questions": [
            "What time do you usually get up?",
            "Do you always have breakfast?",
            "How often do you shower?",
            "What do you do after that?",
            "What do you never do in the morning?"
        ],
        "chunk_test": ("Which sentence describes a routine?", ["I'm showering now.", "I usually shower at seven.", "I showered yesterday."]),
        "chunk_input": "One routine sentence: ...",
        "pron_lines": ["I USUally shower at seven.", "I ALways brush my teeth.", "I NEVER skip breakfast.", "How OFten do you exercise?"],
        "pron_test": ("Which word is strongest in 'I never skip breakfast'?", ["I", "never", "breakfast"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-present-simple", "I get up at seven. She gets up at eight.\nI don't drink coffee. Do you drink tea?\nFrequency: always, usually, sometimes, never."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["She get up at seven.", "She gets up at seven.", "She is get up at seven."]),
        "grammar_input": "Write your routine: I usually ... , then I ... .",
        "dialogue": "A: What time do you usually get up?\nB: At seven. I always shower first, then I have breakfast.\nA: How often do you exercise?\nB: Three times a week, usually before work.\nA: I never exercise in the morning. I'm too tired.\nB: What do you do before bed?\nA: I read for twenty minutes.",
        "comp_tests": [
            ("What does B do first?", ["Have breakfast", "Shower", "Exercise"]),
            ("How often does B exercise?", ["Every day", "Three times a week", "Never"]),
        ],
        "comp_input": "What does A do before bed? ...",
        "task_bullets": [
            "Describe your morning routine for two minutes.",
            "Use six present simple verbs and four frequency adverbs.",
            "Use at least four chunks from the lesson.",
            "Compare routines with your partner and find three differences."
        ],
        "task_input": "My morning: I usually ... . After that, ... .",
        "errors": ["I am usually shower at seven.", "I go always to work by bus.", "How often you exercise?", "She get up early."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one healthy habit and one bad habit.",
        "adapt": ["Easier: describe three steps only.", "Harder: compare a weekday and a weekend routine.", "Group: find the most unusual routine in the group."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which routine was most similar to yours? Which frequency adverb did you use most?",
        "homework_text": "Record a two-minute description of your morning routine. Use six present simple verbs and four frequency adverbs.",
        "closing": "Close: say one thing you always do and one thing you never do."
    },
    {
        "id": "en-spoken-a2-bedsheets-pillows-sleep",
        "title": "Bedsheets Pillows Sleep",
        "duration": 50,
        "canDo": "I can describe my bed and sleep habits.",
        "objectives": [
            "use too + adjective and not + adjective + enough",
            "describe comfort with soft, hard, comfortable",
            "use the chunks: My bed is too..., It isn't ... enough, I can't sleep because..."
        ],
        "materials": "Bed and bedding picture cards, a comfort rating sheet, a shared notes sheet and a voice recorder.",
        "assessment": "The learner describes a bed problem and chooses a solution. Evidence: recorded description and teacher observation of too/enough.",
        "homework": "Record a two-minute description of your bed and sleep habits. Use three too/enough sentences.",
        "prior": "Recycles daily routine and present simple from Lesson 14.",
        "next": "Lesson 16 moves to laundry and household routines.",
        "vocab": ["bed", "sheet", "pillow", "blanket", "mattress", "comfortable", "soft", "hard", "sleep", "bedroom"],
        "grammar": [
            ("too-and-enough", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/too-and-enough.html"),
        ],
        "phonetics": "Stress the comfort word: My bed is TOO hard. It isn't SOFT enough. I sleep LIKE a log. I need a NEW pillow.",
        "warmup": "How many hours do you sleep? Is your bed comfortable?",
        "warmup_placeholder": "I sleep about ... hours. My bed is ... .",
        "retrieval": [
            "What time do you go to bed?",
            "Do you sleep well? Why?",
            "What is on your bed?",
            "Do you prefer a soft or hard mattress?",
            "What helps you sleep?"
        ],
        "chunks": [
            "My bed is too ...",
            "It isn't ... enough.",
            "I sleep ...",
            "I need a ...",
            "It's comfortable.",
            "I can't sleep because ..."
        ],
        "chunk_questions": [
            "Is your bed comfortable?",
            "Is your pillow soft enough?",
            "Why can't you sleep?",
            "What do you need for better sleep?",
            "How many hours do you sleep?"
        ],
        "chunk_test": ("Which sentence describes a problem?", ["My bed is very comfortable.", "My bed is too hard.", "I sleep eight hours."]),
        "chunk_input": "One sleep problem: ...",
        "pron_lines": ["My bed is TOO hard.", "It isn't SOFT enough.", "I sleep LIKE a log.", "I need a NEW pillow."],
        "pron_test": ("Which word is strongest in 'It isn't soft enough'?", ["isn't", "soft", "enough"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-too-and-enough", "Too + adjective: The mattress is too hard.\nNot + adjective + enough: The pillow isn't soft enough.\nEnough + noun: We don't have enough blankets."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["The pillow isn't enough soft.", "The pillow isn't soft enough.", "The pillow is too much soft."]),
        "grammar_input": "Describe your bed: My bed is ... and ... .",
        "dialogue": "A: How is your new bed?\nB: Not great. The mattress is too hard and the pillow isn't soft enough.\nA: Can you change it?\nB: I can exchange the pillow, but the mattress is too big for my room.\nA: Maybe a mattress topper will help.\nB: Good idea. I need something softer.",
        "comp_tests": [
            ("What is the problem with the mattress?", ["It is too soft.", "It is too hard.", "It is too small."]),
            ("What does B need?", ["A bigger room", "Something softer", "A new bed"]),
        ],
        "comp_input": "What can B exchange? ...",
        "task_bullets": [
            "Describe your bed and sleep habits for two minutes.",
            "Use three too/enough sentences.",
            "Explain one problem and choose one solution.",
            "Your partner asks three questions."
        ],
        "task_input": "My bed is ... . I can't sleep because ... .",
        "errors": ["My bed is too much hard.", "The pillow isn't enough soft.", "I sleep too much late.", "I need a pillow more soft."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one comparison between your bed and a hotel bed.",
        "adapt": ["Easier: describe one bed problem.", "Harder: compare three mattresses and choose one.", "Group: design the perfect bedroom and explain the choices."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which too/enough sentence was clearest? Which solution was best?",
        "homework_text": "Record a two-minute description of your bed and sleep habits. Use three too/enough sentences.",
        "closing": "Close: say one thing you need for better sleep."
    },
]


def slide(slide_id, title, stage, elements):
    return {"id": slide_id, "title": title, "stage": stage, "duration": 60, "mode": "all", "elements": elements}


def build(lesson):
    base = lesson["id"]
    slides = [
        slide(f"{base}-slide-1", "1. Communication Goal & Warm-Up", "warm-up", [
            {"type": "instruction", "content": f"Communication goal: {lesson['canDo']}"},
            {"type": "blockquote", "content": f"Lesson overview:\n- Level: A2 Spoken English\n- Unit: {UNIT}\n- Time: {lesson['duration']} minutes"},
            {"type": "instruction", "content": f"Warm-up: {lesson['warmup']}"},
            {"type": "input", "placeholder": lesson["warmup_placeholder"]},
        ]),
        slide(f"{base}-slide-2", "2. Retrieval: Five Quick Questions", "recycling", [
            {"type": "instruction", "content": "Answer the five questions out loud in full sentences."},
            {"type": "blockquote", "content": "\n".join(f"{i}. {q}" for i, q in enumerate(lesson["retrieval"], 1))},
            {"type": "instruction", "content": "Keep going for two minutes. The teacher will only prompt if you stop."},
        ]),
        slide(f"{base}-slide-3", "3. Core Chunks", "input", [
            {"type": "instruction", "content": "Use these chunks to keep the conversation moving."},
            {"type": "blockquote", "content": "\n".join(lesson["chunks"])},
            {"type": "instruction", "content": "Question-first practice: answer each question with one chunk."},
            {"type": "blockquote", "content": "\n".join(f"{i}. {q}" for i, q in enumerate(lesson["chunk_questions"], 1))},
            {"type": "test", "content": lesson["chunk_test"][0], "options": lesson["chunk_test"][1]},
            {"type": "input", "placeholder": lesson["chunk_input"]},
        ]),
        slide(f"{base}-slide-4", "4. Pronunciation: Stress the Key Word", "pronunciation", [
            {"type": "instruction", "content": "Listen and repeat. Stress the key word and keep the sentence musical."},
            {"type": "blockquote", "content": "\n".join(lesson["pron_lines"])},
            {"type": "instruction", "content": "Say each line with a different emotion: neutral, surprised, polite."},
            {"type": "test", "content": lesson["pron_test"][0], "options": lesson["pron_test"][1]},
            {"type": "input", "placeholder": lesson["pron_input"]},
        ]),
        slide(f"{base}-slide-5", "5. Grammar Frame", "grammar", [
            {"type": "instruction", "content": "Grammar frame: notice the form, then use it in the conversation."},
            *[{"type": "grammar-focus", "grammarId": gid, "content": content} for gid, content in lesson["grammar_focus"]],
            {"type": "test", "content": lesson["grammar_test"][0], "options": lesson["grammar_test"][1]},
            {"type": "input", "placeholder": lesson["grammar_input"]},
        ]),
        slide(f"{base}-slide-6", "6. Model Dialogue", "reading-listening", [
            {"type": "instruction", "content": "Listen to or read the model dialogue. Notice the target chunks and grammar."},
            {"type": "blockquote", "content": lesson["dialogue"]},
            {"type": "instruction", "content": "Answer the comprehension questions."},
            *[{"type": "test", "content": q, "options": opts} for q, opts in lesson["comp_tests"]],
            {"type": "input", "placeholder": lesson["comp_input"]},
        ]),
        slide(f"{base}-slide-7", "7. Conversation Task", "freer-practice", [
            {"type": "instruction", "content": "Conversation task: use the language in a realistic exchange."},
            {"type": "blockquote", "content": "\n".join(lesson["task_bullets"])},
            {"type": "instruction", "content": "The teacher will not interrupt. Corrections go in the shared notes."},
            {"type": "input", "placeholder": lesson["task_input"]},
        ]),
        slide(f"{base}-slide-8", "8. Frequent Errors & Upgrade", "adaptation", [
            {"type": "instruction", "content": "Frequent errors: fix the sentence, then say it correctly."},
            {"type": "blockquote", "content": "\n".join(lesson["errors"])},
            {"type": "input", "placeholder": lesson["error_input"]},
            {"type": "instruction", "content": f"Upgrade: {lesson['upgrade']}"},
        ]),
        slide(f"{base}-slide-9", "9. Adapt the Task", "adaptation", [
            {"type": "instruction", "content": "Choose one version and repeat the conversation."},
            {"type": "blockquote", "content": "\n".join(lesson["adapt"])},
            {"type": "input", "placeholder": lesson["adapt_input"]},
        ]),
        slide(f"{base}-slide-10", "10. Review & Recording Homework", "cool-down", [
            {"type": "instruction", "content": lesson["review"]},
            {"type": "blockquote", "content": f"Homework: {lesson['homework_text']}"},
            {"type": "input", "placeholder": "One sentence I want to say more naturally next time: ..."},
            {"type": "instruction", "content": f"Close: {lesson['closing']}"},
        ]),
    ]
    return {
        "id": base,
        "title": lesson["title"],
        "level": "A2",
        "language": "en",
        "unit": UNIT,
        "canDo": lesson["canDo"],
        "defaultDuration": lesson["duration"],
        "defaultMode": "all",
        "objectives": lesson["objectives"],
        "materials": lesson["materials"],
        "assessment": lesson["assessment"],
        "homework": lesson["homework_text"],
        "recycling": {"prior": lesson["prior"], "next": lesson["next"]},
        "differentiation": {
            "individual": "The teacher plays the other role and adds one unexpected detail.",
            "group": "Small groups repeat the task with different roles and compare outcomes.",
            "children": "Use picture cards and a shorter version of the task.",
            "teens": "Use a realistic situation from school, travel or free time.",
            "adults": "Use a realistic situation from work, travel or family life.",
            "seniors": "Use large-print prompts and a slower pace.",
        },
        "links": {
            "vocabulary": lesson["vocab"],
            "grammar": [{"topic_id": gid, "manual_url": url} for gid, url in lesson["grammar"]],
            "phonetics": lesson["phonetics"],
        },
        "slides": slides,
    }


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for lesson in LESSONS:
        data = build(lesson)
        path = OUT / f"{lesson['id']}.json"
        if WRITE:
            path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            print(f"wrote {path.relative_to(ROOT)}")
        else:
            print(f"dry run: {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
