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
    {
        "id": "en-spoken-a2-baby-stuff",
        "title": "Baby Stuff",
        "duration": 50,
        "canDo": "I can discuss baby essentials.",
        "objectives": [
            "use have got to say what you already have",
            "use need + noun and need + infinitive",
            "use the chunks: We've got..., We need..., Do we have enough...?, Could you pick up...?"
        ],
        "materials": "Baby-item picture cards, a weekend checklist, a shared notes sheet and a voice recorder.",
        "assessment": "The learner plans baby essentials for a weekend and checks what is missing. Evidence: recorded conversation and teacher observation of have got and need.",
        "homework": "Record a two-minute baby-essentials conversation. Use five items, three need sentences and two questions.",
        "prior": "Recycles have got and shopping language from Lesson 12.",
        "next": "Lesson 17 moves to gardening tools and use for.",
        "vocab": ["baby", "nappy", "bottle", "pram", "cot", "toy", "feed", "change", "sleep", "care"],
        "grammar": [
            ("have-got", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/have-got.html"),
            ("verb-patterns-infinitive-ing", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/verb-patterns-infinitive-ing.html"),
        ],
        "phonetics": "Stress the item and the need: We've GOT a pram. The baby NEEDS a nappy. Do we have e-NOUGH bottles? Could you PICK UP some wipes?",
        "warmup": "What does a baby need every day? What do new parents always forget?",
        "warmup_placeholder": "A baby needs ... every day. New parents often forget ... .",
        "retrieval": [
            "What do you need for a baby at night?",
            "How often does a baby need feeding?",
            "What do you take when you go out with a baby?",
            "Have you got any friends with a baby?",
            "What is a good gift for new parents?"
        ],
        "chunks": [
            "We've got ...",
            "We need ...",
            "Do we have enough ...?",
            "Could you pick up ...?",
            "The baby needs ...",
            "It's for ..."
        ],
        "chunk_questions": [
            "What have we got for the baby?",
            "What do we need?",
            "Do we have enough nappies?",
            "Could you pick up some bottles?",
            "What is the pram for?"
        ],
        "chunk_test": ("Which sentence says something is missing?", ["We've got a cot.", "We need more nappies.", "The baby is sleeping."]),
        "chunk_input": "One baby item: ...",
        "pron_lines": ["We've GOT a pram.", "The baby NEEDS a nappy.", "Do we have e-NOUGH bottles?", "Could you PICK UP some wipes?"],
        "pron_test": ("Which word is strongest in 'The baby needs a nappy'?", ["baby", "needs", "nappy"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-have-got", "We've got a cot and a pram.\nHave we got enough bottles? Yes, we have. / No, we haven't."),
            ("en-a1-verb-patterns-infinitive-ing", "We need more nappies. (need + noun)\nWe need to change the baby. (need + infinitive)\nThe baby needs to sleep."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["We need buy nappies.", "We need to buy nappies.", "We need buying nappies."]),
        "grammar_input": "Write one need: We need ... and we need to ... .",
        "dialogue": "A: We're going away for the weekend. Have we got everything for the baby?\nB: We've got the pram and the cot, but we need more nappies.\nA: Do we have enough bottles?\nB: Only two. Could you pick up some milk and wipes?\nA: Sure. Does the baby need anything else?\nB: A warm blanket. It's for the evening.",
        "comp_tests": [
            ("What do they need more of?", ["Nappies", "Toys", "Clothes"]),
            ("What is the blanket for?", ["The evening", "The car", "The cot"]),
        ],
        "comp_input": "What do they already have? ...",
        "task_bullets": [
            "Plan baby essentials for a weekend away.",
            "Use five items, three need sentences and two questions.",
            "Decide what you have got and what you need to buy.",
            "Your partner asks two follow-up questions."
        ],
        "task_input": "We've got ... , but we need ... .",
        "errors": ["We need buy nappies.", "The baby have got a bottle.", "Do we have enough of nappies?", "We need a pram for sleeping."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one reason why each item is necessary.",
        "adapt": ["Easier: plan for one day.", "Harder: add a budget and a travel problem.", "Group: compare two baby checklists and find three differences."],
        "adapt_input": "One extra item I will add: ...",
        "review": "Review: which item was most important? Which need sentence was correct?",
        "homework_text": "Record a two-minute baby-essentials conversation. Use five items, three need sentences and two questions.",
        "closing": "Close: say one thing a baby needs and one thing it doesn't."
    },
    {
        "id": "en-spoken-a2-gardening-tools",
        "title": "Gardening Tools",
        "duration": 50,
        "canDo": "I can explain what gardening tools are for.",
        "objectives": [
            "use need to + verb",
            "use use for + -ing",
            "use the chunks: You use it for..., I need to..., What's this for?, This is a..."
        ],
        "materials": "Gardening-tool picture cards, seed packets, a shared notes sheet and a voice recorder.",
        "assessment": "The learner explains five gardening tools to a beginner and answers two questions. Evidence: recorded explanation and teacher observation of need to and use for.",
        "homework": "Record a two-minute explanation of five gardening tools. Use three use for sentences and three need to sentences.",
        "prior": "Recycles need + noun/infinitive from Lesson 16.",
        "next": "Lesson 18 moves to cleaning routines and used to.",
        "vocab": ["garden", "spade", "fork", "watering can", "hose", "seeds", "soil", "plant", "cut", "grow"],
        "grammar": [
            ("verb-patterns-infinitive-ing", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/verb-patterns-infinitive-ing.html"),
        ],
        "phonetics": "Stress the purpose: You USE it for CUT-ting. I NEED to water the plants. This is a SPADE. What's it FOR?",
        "warmup": "Do you have a garden or balcony? What do you grow, or what would you like to grow?",
        "warmup_placeholder": "I have ... . I grow / would like to grow ... .",
        "retrieval": [
            "What plants grow well in your country?",
            "How often do plants need water?",
            "What do you need to plant seeds?",
            "Do you prefer flowers or vegetables? Why?",
            "What is the hardest part of gardening?"
        ],
        "chunks": [
            "You use it for ...",
            "I need to ...",
            "What's this for?",
            "This is a ...",
            "Do you have ...?",
            "It's used to ..."
        ],
        "chunk_questions": [
            "What's this tool for?",
            "What do you use a spade for?",
            "What do you need to do in spring?",
            "Do you have a watering can?",
            "How do you use a hose?"
        ],
        "chunk_test": ("Which sentence explains a purpose?", ["I need a spade.", "You use it for digging.", "This is a garden."]),
        "chunk_input": "One tool and its purpose: ...",
        "pron_lines": ["You USE it for CUT-ting.", "I NEED to water the plants.", "This is a SPADE.", "What's it FOR?"],
        "pron_test": ("Which word is strongest in 'You use it for cutting'?", ["use", "it", "cutting"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-verb-patterns-infinitive-ing", "need to + verb: I need to water the plants.\nuse for + -ing: A spade is used for digging. You use it for digging.\nWhat's this for? It's for cutting branches."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["You use it for dig.", "You use it for digging.", "You use it to digging."]),
        "grammar_input": "Explain one tool: You use it for ... .",
        "dialogue": "A: I want to start a small garden. What do I need?\nB: First, you need a spade. You use it for digging.\nA: What's this long tool for?\nB: That's a hoe. You use it for removing weeds.\nA: And this?\nB: A watering can. You need to water the plants every morning.\nA: Do I need a hose?\nB: Only for a big garden.",
        "comp_tests": [
            ("What is the spade for?", ["Digging", "Watering", "Cutting"]),
            ("How often should you water the plants?", ["Every morning", "Once a month", "At night"]),
        ],
        "comp_input": "When do you need a hose? ...",
        "task_bullets": [
            "Explain five gardening tools to a beginner.",
            "Use three use for sentences and three need to sentences.",
            "Answer two questions from your partner.",
            "Put the tools in the order a beginner should use them."
        ],
        "task_input": "First, you need ... . You use it for ... .",
        "errors": ["You use it for dig.", "I need watering the plants.", "What's this for do?", "It's used to digging."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one warning about safety or weather.",
        "adapt": ["Easier: explain three tools.", "Harder: plan a garden for a small balcony with a budget.", "Group: design a garden and explain the tools."],
        "adapt_input": "One extra tool I will add: ...",
        "review": "Review: which tool was most useful? Which purpose sentence was clearest?",
        "homework_text": "Record a two-minute explanation of five gardening tools. Use three use for sentences and three need to sentences.",
        "closing": "Close: say one tool you need and what it is for."
    },
    {
        "id": "en-spoken-a2-cleaning-without-clean",
        "title": "Cleaning Without Clean",
        "duration": 50,
        "canDo": "I can talk about cleaning routines.",
        "objectives": [
            "use the present simple for routines",
            "use used to for past habits",
            "use cleaning verbs: dust, sweep, mop, vacuum, tidy"
        ],
        "materials": "Cleaning-task cards, a weekly rota, a shared notes sheet and a voice recorder.",
        "assessment": "The learner agrees a cleaning rota with a partner and explains two past habits. Evidence: recorded conversation and teacher observation of present simple and used to.",
        "homework": "Record a two-minute cleaning routine. Use five present simple verbs and two used to sentences.",
        "prior": "Recycles daily routines and present simple from Lesson 14.",
        "next": "Lesson 19 moves to laundry and separable phrasal verbs.",
        "vocab": ["clean", "dust", "sweep", "mop", "vacuum", "stain", "soap", "cloth", "tidy", "mess"],
        "grammar": [
            ("present-simple", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/present-simple.html"),
            ("used-to", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/used-to.html"),
        ],
        "phonetics": "Stress the action: I DUST the shelves. I MOP the floor. I VACuum the carpet. I USED to clean on Saturdays.",
        "warmup": "How often do you clean your home? Which job do you dislike most?",
        "warmup_placeholder": "I clean ... . I dislike ... most because ... .",
        "retrieval": [
            "What cleaning jobs do you do every week?",
            "Who cleans your home?",
            "What do you use to clean the floor?",
            "How do you remove a stain?",
            "Do you tidy before guests arrive?"
        ],
        "chunks": [
            "I usually ...",
            "I need to ...",
            "Could you ...?",
            "It's covered in ...",
            "I used to ...",
            "Let's tidy up."
        ],
        "chunk_questions": [
            "How often do you dust?",
            "Who vacuums the carpet?",
            "Could you sweep the floor?",
            "What do you use for stains?",
            "Did you use to clean more often?"
        ],
        "chunk_test": ("Which sentence describes a past habit?", ["I clean every Saturday.", "I used to clean every Saturday.", "I'm cleaning now."]),
        "chunk_input": "One cleaning habit: ...",
        "pron_lines": ["I DUST the shelves.", "I MOP the floor.", "I VACuum the carpet.", "I USED to clean on Saturdays."],
        "pron_test": ("Which word is strongest in 'I used to clean on Saturdays'?", ["used", "clean", "Saturdays"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-present-simple", "I dust the shelves every week.\nShe vacuums on Sundays.\nDo you mop the floor? Yes, I do."),
            ("en-a2-used-to", "I used to clean every day, but now I clean once a week.\nDid you use to share the cleaning? Yes, I did."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I used to cleaning every day.", "I used to clean every day.", "I use to cleaned every day."]),
        "grammar_input": "Write one past habit: I used to ... .",
        "dialogue": "A: We need to agree on a cleaning rota.\nB: I usually dust and tidy the living room. Could you vacuum?\nA: Sure. How often?\nB: Twice a week. I used to clean every day, but that was too much.\nA: I'll mop the kitchen on Saturdays.\nB: Great. Let's tidy up now and start on Monday.",
        "comp_tests": [
            ("What does B usually do?", ["Dust and tidy", "Vacuum", "Mop the kitchen"]),
            ("How often will A vacuum?", ["Every day", "Twice a week", "Once a month"]),
        ],
        "comp_input": "What will A do on Saturdays? ...",
        "task_bullets": [
            "Agree a cleaning rota with your partner.",
            "Use five cleaning verbs and two used to sentences.",
            "Explain who does which job and how often.",
            "Find one job you both dislike."
        ],
        "task_input": "Our rota: I ... on ... , and you ... on ... .",
        "errors": ["I am clean every Saturday.", "I used to cleaning every day.", "He don't dust the shelves.", "I need clean the floor."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one past habit and one reason it changed.",
        "adapt": ["Easier: agree on three jobs.", "Harder: add a messy flatmate and a complaint.", "Group: compare rotas and choose the fairest one."],
        "adapt_input": "One extra job I will add: ...",
        "review": "Review: which job is hardest? Which used to sentence was correct?",
        "homework_text": "Record a two-minute cleaning routine. Use five present simple verbs and two used to sentences.",
        "closing": "Close: say one job you do and one job you avoid."
    },
    {
        "id": "en-spoken-a2-laundry-day-kit",
        "title": "Laundry Day Kit",
        "duration": 50,
        "canDo": "I can explain how to do the laundry.",
        "objectives": [
            "use separable phrasal verbs: put in, turn on, take out, hang up, fold up",
            "order instructions with first, then, after that, finally",
            "use the chunks: Don't mix..., Check the..., Hang it up"
        ],
        "materials": "Laundry picture cards, a washing-machine prompt sheet, a shared notes sheet and a voice recorder.",
        "assessment": "The learner explains the laundry process and answers two questions. Evidence: recorded explanation and teacher observation of separable phrasal verbs.",
        "homework": "Record a two-minute laundry explanation. Use five phrasal verbs and four sequencing words.",
        "prior": "Recycles cleaning routines and present simple from Lesson 18.",
        "next": "Lesson 20 moves to booking a beauty treatment.",
        "vocab": ["laundry", "washing machine", "detergent", "softener", "iron", "basket", "dry", "fold", "stain", "spin"],
        "grammar": [
            ("review-of-verb-tenses", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/review-of-verb-tenses.html"),
        ],
        "phonetics": "Stress the particle: PUT it IN. TURN it ON. TAKE it OUT. HANG it UP. FOLD it UP.",
        "warmup": "How often do you do laundry? What do you always check before washing?",
        "warmup_placeholder": "I do laundry ... . I always check ... .",
        "retrieval": [
            "What do you need to do laundry?",
            "How do you remove a stain?",
            "Do you separate colours? Why?",
            "Do you iron your clothes?",
            "What do you do with clean clothes?"
        ],
        "chunks": [
            "First, ...",
            "Put ... in the machine.",
            "Turn on the machine.",
            "Take ... out.",
            "Hang ... up.",
            "Fold ... up.",
            "Don't mix ..."
        ],
        "chunk_questions": [
            "What do you do first?",
            "Where do you put the detergent?",
            "When do you take the clothes out?",
            "Do you hang or tumble dry?",
            "What shouldn't you mix?"
        ],
        "chunk_test": ("Which sentence uses a separable phrasal verb correctly?", ["Put in it the machine.", "Put it in the machine.", "Put it the machine in."]),
        "chunk_input": "One laundry step: ...",
        "pron_lines": ["PUT it IN.", "TURN it ON.", "TAKE it OUT.", "HANG it UP.", "FOLD it UP."],
        "pron_test": ("Which word is strongest in 'Turn it on'?", ["Turn", "it", "on"]),
        "pron_input": "Record yourself saying the five lines.",
        "grammar_focus": [
            ("en-a2-review-of-verb-tenses", "Separable phrasal verbs: put it in, turn it on, take it out, hang it up, fold it up.\nWith a pronoun, the object goes in the middle: put it in (not put in it)."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["Take out them.", "Take them out.", "Take them out the basket."]),
        "grammar_input": "Write one instruction: First, ... .",
        "dialogue": "A: Can you show me how to do the laundry?\nB: First, separate the colours. Then put the clothes in the machine.\nA: How much detergent?\nB: A small cap. Don't mix dark and light clothes.\nA: When do I take them out?\nB: After the spin. Hang them up or fold them up.",
        "comp_tests": [
            ("What do you do first?", ["Separate colours", "Turn on the machine", "Fold the clothes"]),
            ("What should you not mix?", ["Dark and light clothes", "Detergent and softener", "Socks and shirts"]),
        ],
        "comp_input": "What do you do after the spin? ...",
        "task_bullets": [
            "Explain the laundry process to a flatmate.",
            "Use five separable phrasal verbs.",
            "Use first, then, after that and finally.",
            "Your partner puts the picture cards in order."
        ],
        "task_input": "First, ... . Then, ... . After that, ... . Finally, ... .",
        "errors": ["Put in it the machine.", "Turn on it.", "Take out them.", "I have did the laundry."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one stain tip and one drying tip.",
        "adapt": ["Easier: explain four steps.", "Harder: add a delicate item and a stain problem.", "Group: write a laundry guide for the flat."],
        "adapt_input": "One extra step I will add: ...",
        "review": "Review: which step is easiest to forget? Which phrasal verb was new?",
        "homework_text": "Record a two-minute laundry explanation. Use five phrasal verbs and four sequencing words.",
        "closing": "Close: say one thing you always check before washing."
    },
    {
        "id": "en-spoken-a2-at-the-beauty-salon",
        "title": "At the Beauty Salon",
        "duration": 50,
        "canDo": "I can book and discuss a beauty treatment.",
        "objectives": [
            "use I'd like + noun and I'd like to + verb",
            "book, change and cancel an appointment",
            "ask about treatments, times and prices"
        ],
        "materials": "Salon service menu, appointment cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner books a treatment, changes the time and asks the price. Evidence: recorded salon role-play and teacher observation of I'd like and appointment language.",
        "homework": "Record a two-minute salon booking. Book one treatment, change the time and ask the price.",
        "prior": "Recycles requests and appointments from Lessons 13–19.",
        "next": "Lesson 21 moves to the hairdresser's and hair vocabulary.",
        "vocab": ["salon", "appointment", "haircut", "manicure", "massage", "treatment", "book", "cancel", "beautician", "price"],
        "grammar": [
            ("id-like", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/id-like.html"),
        ],
        "phonetics": "Stress the request: I'd LIKE to book. Do you have an apPOINT-ment? How MUCH is it? Could I CAN-cel?",
        "warmup": "Have you ever been to a beauty salon? What did you have done?",
        "warmup_placeholder": "I have / haven't been to ... . I had ... .",
        "retrieval": [
            "How often do you get a haircut?",
            "Do you prefer booking online or by phone?",
            "What treatments do salons offer in your town?",
            "Do you mind waiting for an appointment?",
            "What makes good service?"
        ],
        "chunks": [
            "I'd like to book ...",
            "Do you have an appointment ...?",
            "How much is ...?",
            "I'd like a ...",
            "Could I change ...?",
            "What time works ...?"
        ],
        "chunk_questions": [
            "Can I help you?",
            "What would you like?",
            "Do you have an appointment?",
            "How much is a haircut?",
            "Could I change the time?"
        ],
        "chunk_test": ("Which sentence books a treatment?", ["I'd like to book a manicure.", "I had a manicure.", "I'm manicuring."]),
        "chunk_input": "One treatment I would like: ...",
        "pron_lines": ["I'd LIKE to book.", "Do you have an apPOINT-ment?", "How MUCH is it?", "Could I CAN-cel?"],
        "pron_test": ("Which word is strongest in 'Do you have an appointment?'", ["Do", "have", "appointment"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-id-like", "I'd like a haircut.\nI'd like to book a manicure.\nWould you like to change the time?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I'd like book a haircut.", "I'd like to book a haircut.", "I like booking a haircut now."]),
        "grammar_input": "Write a request: I'd like ... .",
        "dialogue": "A: Good morning. I'd like to book a haircut and a manicure.\nB: Of course. Do you have an appointment?\nA: No. What time works this week?\nB: Thursday at three. A haircut is twenty pounds and a manicure is fifteen.\nA: That's fine. Could I change it to Friday if I need to?\nB: Yes, just call us the day before.",
        "comp_tests": [
            ("What treatments does A book?", ["Haircut and manicure", "Massage and facial", "Haircut and massage"]),
            ("When is the appointment?", ["Thursday at three", "Friday at three", "Thursday at two"]),
        ],
        "comp_input": "How much is the manicure? ...",
        "task_bullets": [
            "Book a treatment at the salon.",
            "Ask about the time and price.",
            "Change the appointment once.",
            "The beautician offers one alternative treatment."
        ],
        "task_input": "I'd like to book ... .",
        "errors": ["I want book a haircut.", "I'd like a appointment.", "How much cost?", "I'd like to cancelling."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one preference and one question about the treatment.",
        "adapt": ["Easier: book one treatment.", "Harder: change the time twice and compare two prices.", "Group: role-play a busy salon with three customers."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which request was most polite? Which appointment detail was clearest?",
        "homework_text": "Record a two-minute salon booking. Book one treatment, change the time and ask the price.",
        "closing": "Close: say one treatment you would like to try."
    },
    {
        "id": "en-spoken-a2-at-the-hairdressers",
        "title": "At the Hairdressers",
        "duration": 50,
        "canDo": "I can explain the haircut I want.",
        "objectives": [
            "use I'd like + noun",
            "use How would you like...? to ask about style",
            "use could for polite requests",
            "use the chunks: Just a trim, A bit shorter, Not too short, Same style"
        ],
        "materials": "Haircut picture cards, a style checklist, a shared notes sheet and a voice recorder.",
        "assessment": "The learner explains a haircut and answers three hairdresser questions. Evidence: recorded consultation and teacher observation of I'd like and could.",
        "homework": "Record a two-minute haircut consultation. Explain the style, length and one change.",
        "prior": "Recycles I'd like and appointment language from Lesson 20.",
        "next": "Lesson 22 moves to the pharmacy and symptoms.",
        "vocab": ["hairdresser", "haircut", "wash", "dry", "trim", "colour", "fringe", "short", "long", "style"],
        "grammar": [
            ("id-like", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/id-like.html"),
            ("could", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/could.html"),
        ],
        "phonetics": "Stress the length and style: I'd LIKE a TRIM. Just a BIT shorter. NOT too short. How would you LIKE it?",
        "warmup": "How often do you get a haircut? What style do you usually ask for?",
        "warmup_placeholder": "I get a haircut every ... . I usually ask for ... .",
        "retrieval": [
            "Who cuts your hair?",
            "Do you prefer short or long hair? Why?",
            "Have you ever had a bad haircut?",
            "Do you colour your hair?",
            "How long does a haircut take?"
        ],
        "chunks": [
            "I'd like ...",
            "Just a trim.",
            "A bit shorter.",
            "Not too short.",
            "Same style, please.",
            "How would you like ...?"
        ],
        "chunk_questions": [
            "What would you like today?",
            "How short would you like it?",
            "Would you like a wash and dry?",
            "Do you want the same style?",
            "How would you like the fringe?"
        ],
        "chunk_test": ("Which phrase asks about the customer's preference?", ["Just a trim.", "How would you like it?", "I'd like a haircut."]),
        "chunk_input": "One haircut request: ...",
        "pron_lines": ["I'd LIKE a TRIM.", "Just a BIT shorter.", "NOT too short.", "How would you LIKE it?"],
        "pron_test": ("Which word is strongest in 'Not too short'?", ["Not", "too", "short"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-id-like", "I'd like a haircut.\nI'd like a wash and dry.\nI'd like the same style, please."),
            ("en-a2-could", "Could you take a little off the top?\nCould I have a fringe trim?\nHow would you like the back?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I'd like cut my hair.", "I'd like a haircut.", "I'd like to haircut."]),
        "grammar_input": "Write your request: I'd like ... .",
        "dialogue": "A: Good afternoon. What would you like today?\nB: I'd like a trim, please. Just a bit shorter.\nA: How short would you like it?\nB: Not too short. Same style, but shorter at the back.\nA: Would you like a wash and dry?\nB: Yes, please. Could you leave the fringe long?",
        "comp_tests": [
            ("What does B want?", ["A trim", "A colour", "A fringe cut"]),
            ("How short does B want it?", ["Very short", "Not too short", "Longer"]),
        ],
        "comp_input": "What should the hairdresser leave long? ...",
        "task_bullets": [
            "Explain the haircut you want.",
            "Use I'd like, just a trim, a bit shorter and not too short.",
            "Answer three hairdresser questions.",
            "Agree on one change and one thing to keep."
        ],
        "task_input": "I'd like ... . Please don't ... .",
        "errors": ["I want cut my hair.", "I'd like a haircut short.", "How you like it?", "I'd like to trimming."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one style detail and one reason.",
        "adapt": ["Easier: ask for a simple trim.", "Harder: change the style and add a colour.", "Group: role-play a busy salon with three customers."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which request was clearest? Which length word was most useful?",
        "homework_text": "Record a two-minute haircut consultation. Explain the style, length and one change.",
        "closing": "Close: say one thing you would never do to your hair."
    },
    {
        "id": "en-spoken-a2-at-the-pharmacy",
        "title": "At the Pharmacy",
        "duration": 50,
        "canDo": "I can buy medicine at a pharmacy.",
        "objectives": [
            "use I've got and Have you got...?",
            "describe symptoms",
            "ask about medicine, dose and prescriptions"
        ],
        "materials": "Medicine picture cards, symptom cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner buys medicine, explains two symptoms and asks about the dose. Evidence: recorded pharmacy role-play and teacher observation of have got.",
        "homework": "Record a two-minute pharmacy visit. Explain two symptoms, buy one medicine and ask how often to take it.",
        "prior": "Recycles health vocabulary and requests from Lesson 21.",
        "next": "Lesson 23 moves to cold symptoms and advice.",
        "vocab": ["pharmacy", "medicine", "prescription", "painkiller", "cough", "cold", "allergy", "dose", "chemist", "advice"],
        "grammar": [
            ("have-got", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/have-got.html"),
        ],
        "phonetics": "Stress the symptom: I've GOT a cough. Have you GOT anything for...? How OFten should I take it? Is it SAFE for children?",
        "warmup": "When did you last go to a pharmacy? What did you buy?",
        "warmup_placeholder": "I last went to a pharmacy ... . I bought ... .",
        "retrieval": [
            "What do you take when you have a headache?",
            "Do you have a prescription?",
            "Are you allergic to anything?",
            "Where is the nearest pharmacy?",
            "Do you prefer tablets or syrup?"
        ],
        "chunks": [
            "I've got ...",
            "Have you got ...?",
            "I need something for ...",
            "How often ...?",
            "Is it safe for ...?",
            "Do I need a prescription?"
        ],
        "chunk_questions": [
            "Can I help you?",
            "What symptoms have you got?",
            "Have you got a prescription?",
            "How often should I take it?",
            "Is it safe for children?"
        ],
        "chunk_test": ("Which sentence describes a symptom?", ["I've got a sore throat.", "I need a prescription.", "How much is it?"]),
        "chunk_input": "One symptom: ...",
        "pron_lines": ["I've GOT a cough.", "Have you GOT anything for it?", "How OFten should I take it?", "Is it SAFE for children?"],
        "pron_test": ("Which word is strongest in 'I've got a cough'?", ["I've", "got", "cough"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-have-got", "I've got a cough and a sore throat.\nHave you got anything for a headache?\nShe's got an allergy to penicillin."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I've got cough.", "I've got a cough.", "I have got coughs."]),
        "grammar_input": "Describe two symptoms: I've got ... and ... .",
        "dialogue": "A: Good morning. Can I help you?\nB: I've got a cough and a sore throat. Have you got anything for it?\nA: Yes. This syrup is good for a cough. Are you allergic to anything?\nB: No. How often should I take it?\nA: Three times a day. Do you need a prescription?\nB: No, I don't think so.",
        "comp_tests": [
            ("What symptoms has B got?", ["A cough and sore throat", "A headache and fever", "An allergy"]),
            ("How often should B take the syrup?", ["Once a day", "Three times a day", "Every hour"]),
        ],
        "comp_input": "Does B need a prescription? ...",
        "task_bullets": [
            "Buy medicine at a pharmacy.",
            "Explain two symptoms with I've got.",
            "Ask about the dose and one safety question.",
            "The pharmacist offers one alternative."
        ],
        "task_input": "I've got ... . Have you got ...?",
        "errors": ["I've got cough.", "I have got a pain.", "How many times I take it?", "Have you got something for cough?"],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one allergy and one question about side effects.",
        "adapt": ["Easier: buy one medicine for one symptom.", "Harder: ask about a prescription and a child's dose.", "Group: role-play a busy pharmacy with three customers."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which symptom was clearest? Which dose question was correct?",
        "homework_text": "Record a two-minute pharmacy visit. Explain two symptoms, buy one medicine and ask how often to take it.",
        "closing": "Close: say one medicine you always keep at home."
    },
    {
        "id": "en-spoken-a2-if-youve-got-a-cold",
        "title": "If Youve Got a Cold",
        "duration": 50,
        "canDo": "I can talk about cold symptoms and give advice.",
        "objectives": [
            "use the first conditional for advice",
            "use should and shouldn't",
            "describe cold symptoms"
        ],
        "materials": "Symptom cards, advice cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner describes cold symptoms and gives three pieces of advice. Evidence: recorded conversation and teacher observation of first conditional and should.",
        "homework": "Record a two-minute cold-and-advice conversation. Use three first conditional sentences and three should sentences.",
        "prior": "Recycles symptoms and pharmacy language from Lesson 22.",
        "next": "Lesson 24 moves to the post office.",
        "vocab": ["cold", "cough", "sneeze", "fever", "sore throat", "rest", "water", "medicine", "symptom", "recover"],
        "grammar": [
            ("first-conditional", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/first-conditional.html"),
            ("have-to-must-mustnt", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/have-to-must-mustnt.html"),
        ],
        "phonetics": "Stress the symptom and advice: I've got a SORE throat. You SHOULD rest. If you rest, you'll reCOver. DON'T go to work.",
        "warmup": "What do you do when you have a cold? What helps you recover?",
        "warmup_placeholder": "When I have a cold, I ... . It helps because ... .",
        "retrieval": [
            "What are common cold symptoms?",
            "What do you take for a cough?",
            "How much water should you drink?",
            "When should you stay at home?",
            "How long does a cold usually last?"
        ],
        "chunks": [
            "I've got a ...",
            "You should ...",
            "You shouldn't ...",
            "If you ... , you'll ...",
            "Get some rest.",
            "Drink plenty of water."
        ],
        "chunk_questions": [
            "What symptoms have you got?",
            "What should I do?",
            "Should I go to work?",
            "How much water should I drink?",
            "What happens if I don't rest?"
        ],
        "chunk_test": ("Which sentence gives advice?", ["I've got a fever.", "You should get some rest.", "I had a cold last week."]),
        "chunk_input": "One piece of advice: ...",
        "pron_lines": ["I've got a SORE throat.", "You SHOULD rest.", "If you rest, you'll reCOver.", "DON'T go to work."],
        "pron_test": ("Which word is strongest in 'You should rest'?", ["You", "should", "rest"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-first-conditional", "If you rest, you'll recover faster.\nIf you go to work, you'll feel worse.\nIf you drink water, you'll feel better."),
            ("en-a2-have-to-must-mustnt", "You should stay at home.\nYou shouldn't go to work.\nYou must drink plenty of water."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["If you will rest, you recover.", "If you rest, you'll recover.", "If you rest, you recover will."]),
        "grammar_input": "Write one conditional: If you ... , you'll ... .",
        "dialogue": "A: You look terrible. What's wrong?\nB: I've got a cold. I'm sneezing and my throat is sore.\nA: You should go home and rest.\nB: But I have a meeting this afternoon.\nA: If you go to the meeting, you'll feel worse. Drink plenty of water.\nB: You're right. I'll cancel it.",
        "comp_tests": [
            ("What symptoms has B got?", ["A cold and sore throat", "A fever and cough", "An allergy"]),
            ("What does A advise?", ["Go home and rest", "Go to the meeting", "Take a long walk"]),
        ],
        "comp_input": "What will B cancel? ...",
        "task_bullets": [
            "Describe your cold symptoms.",
            "Give three pieces of advice with should and shouldn't.",
            "Use two first conditional sentences.",
            "Your partner asks two follow-up questions."
        ],
        "task_input": "I've got ... . You should ... .",
        "errors": ["You should to rest.", "If you will rest, you'll recover.", "I have got fever.", "You shouldn't go to work, no?"],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one warning and one home remedy.",
        "adapt": ["Easier: give two pieces of advice.", "Harder: add a child or an elderly person to the conversation.", "Group: compare home remedies."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which advice was most useful? Which conditional was correct?",
        "homework_text": "Record a two-minute cold-and-advice conversation. Use three first conditional sentences and three should sentences.",
        "closing": "Close: say one thing you do to recover from a cold."
    },
    {
        "id": "en-spoken-a2-post-office-talk",
        "title": "Post Office Talk",
        "duration": 50,
        "canDo": "I can send a letter or parcel.",
        "objectives": [
            "use I'd like to send...",
            "ask about price, weight and delivery",
            "ask about tracking and postcodes"
        ],
        "materials": "Post-office forms, parcel cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner sends a parcel, chooses a service and asks about tracking. Evidence: recorded post-office role-play and teacher observation of I'd like and how much.",
        "homework": "Record a two-minute post-office visit. Send one parcel and ask three questions.",
        "prior": "Recycles I'd like and quantities from Lessons 20–21.",
        "next": "Lesson 25 moves to food in the fridge.",
        "vocab": ["post office", "stamp", "envelope", "parcel", "letter", "send", "postcode", "delivery", "weight", "track"],
        "grammar": [
            ("id-like", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/id-like.html"),
            ("much-many-little-few", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/much-many-little-few.html"),
        ],
        "phonetics": "Stress the service: I'd LIKE to SEND this. How MUCH is it? FIRST class. Can I TRACK it?",
        "warmup": "When did you last send a letter or parcel? Where did you send it?",
        "warmup_placeholder": "I last sent ... to ... . It cost ... .",
        "retrieval": [
            "How much does a stamp cost?",
            "Do you send letters or emails more often?",
            "What do you need to send a parcel?",
            "Have you ever lost a parcel?",
            "How long does delivery take?"
        ],
        "chunks": [
            "I'd like to send ...",
            "How much is ...?",
            "By first class, please.",
            "Do I need ...?",
            "Can I track it?",
            "Here's the postcode."
        ],
        "chunk_questions": [
            "Can I help you?",
            "What would you like to send?",
            "How much is it?",
            "Do you want first or second class?",
            "Can I track it?"
        ],
        "chunk_test": ("Which question asks about tracking?", ["How much is it?", "Can I track it?", "Do I need a stamp?"]),
        "chunk_input": "One postal request: ...",
        "pron_lines": ["I'd LIKE to SEND this.", "How MUCH is it?", "FIRST class, please.", "Can I TRACK it?"],
        "pron_test": ("Which word is strongest in 'How much is it?'", ["How", "much", "is"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-id-like", "I'd like to send this parcel.\nI'd like two stamps, please.\nI'd like first class."),
            ("en-a2-much-many-little-few", "How much does it cost?\nHow many stamps do I need?\nThere is little time before the last collection."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I'd like send this parcel.", "I'd like to send this parcel.", "I'd like sending this parcel."]),
        "grammar_input": "Write your request: I'd like to send ... .",
        "dialogue": "A: Good morning. I'd like to send this parcel to Manchester.\nB: First or second class?\nA: First class, please. How much is it?\nB: It's six pounds. Do you need tracking?\nA: Yes. Can I track it online?\nB: Yes, here's your receipt and tracking number.",
        "comp_tests": [
            ("Where is the parcel going?", ["Manchester", "London", "Edinburgh"]),
            ("How much does it cost?", ["Six pounds", "Ten pounds", "Two pounds"]),
        ],
        "comp_input": "What does B give A? ...",
        "task_bullets": [
            "Send a parcel at the post office.",
            "Ask about price, class and tracking.",
            "Give a postcode and choose a service.",
            "The clerk offers one cheaper alternative."
        ],
        "task_input": "I'd like to send ... . How much ...?",
        "errors": ["I want send this.", "How much cost?", "I'd like sending it.", "I need a mail."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one delivery deadline and one tracking question.",
        "adapt": ["Easier: send a letter with one stamp.", "Harder: compare first and second class and choose.", "Group: post-office role-play with three customers."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which service was best value? Which request was most polite?",
        "homework_text": "Record a two-minute post-office visit. Send one parcel and ask three questions.",
        "closing": "Close: say one thing you would send by post, not email."
    },
    {
        "id": "en-spoken-a2-in-the-fridge",
        "title": "In the Fridge",
        "duration": 50,
        "canDo": "I can describe what is in my fridge.",
        "objectives": [
            "use some and any",
            "use countable and uncountable nouns",
            "use the chunks: There is/are..., We haven't got any..., It's gone off"
        ],
        "materials": "Fridge picture, food cards, a shopping list, a shared notes sheet and a voice recorder.",
        "assessment": "The learner describes fridge contents and makes a shopping list. Evidence: recorded description and teacher observation of some/any and countable/uncountable nouns.",
        "homework": "Record a two-minute fridge description. Use five food items and three some/any sentences.",
        "prior": "Recycles food quantities from Lesson 9 and shopping from Lesson 13.",
        "next": "Lesson 26 moves to parties and invitations.",
        "vocab": ["fridge", "milk", "cheese", "butter", "egg", "vegetable", "fruit", "leftovers", "fresh", "shopping list"],
        "grammar": [
            ("much-many-little-few", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/much-many-little-few.html"),
            ("countable-uncountable", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/countable-uncountable.html"),
        ],
        "phonetics": "Stress the quantity: There's some MILK. We haven't got ANY eggs. It's gone OFF. We need to BUY some.",
        "warmup": "What is in your fridge right now? What do you need to buy?",
        "warmup_placeholder": "In my fridge there is ... . I need to buy ... .",
        "retrieval": [
            "What food do you always keep in the fridge?",
            "How much milk do you buy?",
            "How many eggs are in your fridge?",
            "What do you do with leftovers?",
            "How often do you clean your fridge?"
        ],
        "chunks": [
            "There is / There are ...",
            "We've got some ...",
            "We haven't got any ...",
            "How much ...?",
            "It's gone off.",
            "We need to buy ..."
        ],
        "chunk_questions": [
            "What's in the fridge?",
            "Have we got any milk?",
            "How much cheese is there?",
            "Is the fruit fresh?",
            "What do we need to buy?"
        ],
        "chunk_test": ("Which sentence is correct?", ["There is some eggs.", "There are some eggs.", "There are some milk."]),
        "chunk_input": "One fridge item: ...",
        "pron_lines": ["There's some MILK.", "We haven't got ANY eggs.", "It's gone OFF.", "We need to BUY some."],
        "pron_test": ("Which word is strongest in 'We need to buy some'?", ["need", "buy", "some"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-much-many-little-few", "How much milk is there?\nHow many eggs are there?\nThere is little cheese and few vegetables."),
            ("en-a1-countable-uncountable", "Countable: eggs, vegetables, apples.\nUncountable: milk, cheese, butter.\nSome in positive sentences, any in negatives and questions."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["We haven't got some milk.", "We haven't got any milk.", "We haven't got any milks."]),
        "grammar_input": "Write your fridge list: There is ... and there are ... .",
        "dialogue": "A: What's in the fridge?\nB: There's some cheese and a little milk, but we haven't got any eggs.\nA: Is the fruit fresh?\nB: The apples are fresh, but the lettuce has gone off.\nA: Let's make a shopping list. We need eggs, milk and lettuce.\nB: And some butter. There isn't any.",
        "comp_tests": [
            ("What have they got?", ["Cheese and a little milk", "Eggs and butter", "Lettuce and fruit"]),
            ("What has gone off?", ["The lettuce", "The cheese", "The apples"]),
        ],
        "comp_input": "What do they need to buy? ...",
        "task_bullets": [
            "Describe what is in your fridge.",
            "Use five food items and three some/any sentences.",
            "Make a shopping list for what is missing.",
            "Your partner asks two questions about quantities."
        ],
        "task_input": "In my fridge there is ... . We need ... .",
        "errors": ["There is some eggs.", "We haven't got some milk.", "How many milk?", "It's off gone."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one expired item and one meal idea.",
        "adapt": ["Easier: describe five items.", "Harder: plan three meals from what is in the fridge.", "Group: compare fridges and find the healthiest."],
        "adapt_input": "One extra item I will add: ...",
        "review": "Review: which item was most surprising? Which some/any sentence was correct?",
        "homework_text": "Record a two-minute fridge description. Use five food items and three some/any sentences.",
        "closing": "Close: say one thing in your fridge you should use today."
    },
    {
        "id": "en-spoken-a2-planning-a-bbq",
        "title": "Planning a Bbq",
        "duration": 50,
        "canDo": "I can plan a barbecue with friends.",
        "objectives": [
            "use going to for plans",
            "invite people and assign what to bring",
            "use the chunks: Do you want to come?, Could you bring...?, I'll bring..."
        ],
        "materials": "Barbecue checklist, weather cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner plans a barbecue, invites a friend and assigns three items. Evidence: recorded planning conversation and teacher observation of going to and invitations.",
        "homework": "Record a two-minute barbecue plan. Invite two people, assign three items and add a weather plan.",
        "prior": "Recycles plans and comparatives from Lesson 1 and food from Lesson 25.",
        "next": "Lesson 27 moves to table manners.",
        "vocab": ["barbecue", "grill", "meat", "vegetables", "salad", "drinks", "invite", "weather", "park", "bring"],
        "grammar": [
            ("will-vs-going-to", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/will-vs-going-to.html"),
            ("could", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/could.html"),
        ],
        "phonetics": "Stress the plan and invitation: We're GOing to have a barbecue. Do you want to COME? Could you BRING salad? If it RAINS, we'll stay inside.",
        "warmup": "Have you ever been to a barbecue? What did you eat, and who did you go with?",
        "warmup_placeholder": "I went to a barbecue ... . We ate ... .",
        "retrieval": [
            "What food do you take to a barbecue?",
            "Where do people have barbecues in your town?",
            "What do you do if it rains?",
            "Who usually does the cooking?",
            "What drinks go well with barbecue food?"
        ],
        "chunks": [
            "We're going to ...",
            "Do you want to come?",
            "Could you bring ...?",
            "I'll bring ...",
            "What about ...?",
            "If it rains, we'll ..."
        ],
        "chunk_questions": [
            "What are you going to do this weekend?",
            "Do you want to come to a barbecue?",
            "Could you bring some salad?",
            "What should I bring?",
            "What will we do if it rains?"
        ],
        "chunk_test": ("Which sentence makes an invitation?", ["We're going to have a barbecue.", "Do you want to come?", "I'll bring the drinks."]),
        "chunk_input": "One invitation: ...",
        "pron_lines": ["We're GOing to have a barbecue.", "Do you want to COME?", "Could you BRING salad?", "If it RAINS, we'll stay inside."],
        "pron_test": ("Which word is strongest in 'Do you want to come?'", ["Do", "want", "come"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-will-vs-going-to", "Plan: We're going to have a barbecue on Saturday.\nPrediction: It's going to be sunny.\nOffer: I'll bring the drinks."),
            ("en-a2-could", "Could you bring some salad?\nCould we meet at the park?\nDo you want to come?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["We're going to have a barbecue.", "We go to have a barbecue.", "We're go to have a barbecue."]),
        "grammar_input": "Write your plan: We're going to ... .",
        "dialogue": "A: We're going to have a barbecue on Saturday. Do you want to come?\nB: I'd love to. What should I bring?\nA: Could you bring some salad and drinks?\nB: Sure. I'll bring a big salad. What about meat?\nA: I'll bring the meat and vegetables. If it rains, we'll eat inside.",
        "comp_tests": [
            ("When is the barbecue?", ["Saturday", "Sunday", "Friday"]),
            ("What will B bring?", ["Salad and drinks", "Meat and vegetables", "Plates and napkins"]),
        ],
        "comp_input": "What will they do if it rains? ...",
        "task_bullets": [
            "Plan a barbecue with your partner.",
            "Invite two people and assign three items.",
            "Use going to for plans and could for requests.",
            "Add a plan for bad weather."
        ],
        "task_input": "We're going to ... . Could you bring ...?",
        "errors": ["We go to have a barbecue.", "Do you want come?", "Could you to bring salad?", "If it will rain, we'll stay inside."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one dietary option and one weather backup.",
        "adapt": ["Easier: plan food and drinks only.", "Harder: plan for twelve people with a budget.", "Group: organise a class barbecue and divide the tasks."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which invitation was clearest? Which item was easiest to assign?",
        "homework_text": "Record a two-minute barbecue plan. Invite two people, assign three items and add a weather plan.",
        "closing": "Close: say one thing you always bring to a barbecue."
    },
    {
        "id": "en-spoken-a2-table-manners-utensils",
        "title": "Table Manners Utensils",
        "duration": 50,
        "canDo": "I can explain table manners.",
        "objectives": [
            "use imperatives to give instructions",
            "use should and shouldn't for polite behaviour",
            "describe cutlery and table items"
        ],
        "materials": "Table-setting picture, cutlery cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner explains five table manners and answers two questions. Evidence: recorded explanation and teacher observation of imperatives and should.",
        "homework": "Record a two-minute explanation of table manners. Use five imperatives and three should/shouldn't sentences.",
        "prior": "Recycles food and restaurant language from Lessons 3 and 25.",
        "next": "Lesson 28 moves to tea and coffee.",
        "vocab": ["knife", "fork", "spoon", "plate", "napkin", "glass", "elbow", "polite", "rude", "custom"],
        "grammar": [
            ("imperatives", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/imperatives.html"),
            ("have-to-must-mustnt", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/have-to-must-mustnt.html"),
        ],
        "phonetics": "Stress the instruction: Use the KNIFE and FORK. Don't put your ELBOWS on the table. It's POLITE to wait. It's RUDE to...",
        "warmup": "What table manners are important in your country? Which ones surprise visitors?",
        "warmup_placeholder": "In my country, it's polite to ... . It's rude to ... .",
        "retrieval": [
            "What do you use to eat soup?",
            "Where do you put the napkin?",
            "Is it polite to talk with food in your mouth?",
            "What do you say before a meal?",
            "How do you ask for something at the table?"
        ],
        "chunks": [
            "You should ...",
            "You shouldn't ...",
            "Use the ...",
            "Don't put ...",
            "It's polite to ...",
            "It's rude to ..."
        ],
        "chunk_questions": [
            "What should I do with my napkin?",
            "Which fork should I use?",
            "Is it rude to use my phone?",
            "What should I say before eating?",
            "How do I ask for the salt?"
        ],
        "chunk_test": ("Which sentence explains a rule?", ["I use a fork.", "You should wait for everyone.", "The fork is small."]),
        "chunk_input": "One table manner: ...",
        "pron_lines": ["Use the KNIFE and FORK.", "Don't put your ELBOWS on the table.", "It's POLITE to wait.", "It's RUDE to point."],
        "pron_test": ("Which word is strongest in 'It's rude to point'?", ["It's", "rude", "point"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-imperatives", "Use the knife and fork.\nPut your napkin on your lap.\nDon't put your elbows on the table."),
            ("en-a2-have-to-must-mustnt", "You should wait for everyone.\nYou shouldn't talk with food in your mouth.\nYou mustn't use your phone at the table."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["You should to use a fork.", "You should use a fork.", "You should using a fork."]),
        "grammar_input": "Write one rule: You should ... .",
        "dialogue": "A: I'm having dinner with my boss tonight. What should I do?\nB: Use the knife and fork, and put your napkin on your lap.\nA: Is it rude to use my phone?\nB: Yes. You shouldn't use your phone at the table.\nA: What about the bread?\nB: Don't cut it with a knife. Break it with your hands.",
        "comp_tests": [
            ("Where should the napkin go?", ["On your lap", "On the plate", "On the table"]),
            ("What shouldn't A do?", ["Use a phone", "Use a fork", "Break bread"]),
        ],
        "comp_input": "How should A eat the bread? ...",
        "task_bullets": [
            "Explain five table manners to a visitor.",
            "Use five imperatives and three should/shouldn't sentences.",
            "Compare one custom in your country with another country.",
            "Your partner asks two questions."
        ],
        "task_input": "In my country, you should ... . You shouldn't ... .",
        "errors": ["You should to use a fork.", "Don't putting your elbows on the table.", "It's polite wait.", "You must to use a napkin."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one custom that visitors often find strange.",
        "adapt": ["Easier: explain three rules.", "Harder: compare formal and informal meals.", "Group: create a guide for international visitors."],
        "adapt_input": "One extra rule I will add: ...",
        "review": "Review: which rule is most important? Which custom is most different?",
        "homework_text": "Record a two-minute explanation of table manners. Use five imperatives and three should/shouldn't sentences.",
        "closing": "Close: say one polite thing to do at the table."
    },
    {
        "id": "en-spoken-a2-tea-coffee-time",
        "title": "Tea Coffee Time",
        "duration": 50,
        "canDo": "I can offer and make tea or coffee.",
        "objectives": [
            "offer drinks with Would you like...?",
            "ask How do you take it?",
            "use could for polite requests"
        ],
        "materials": "Drink picture cards, a tea/coffee preference sheet, a shared notes sheet and a voice recorder.",
        "assessment": "The learner offers drinks to three people and checks their preferences. Evidence: recorded role-play and teacher observation of would like and could.",
        "homework": "Record a two-minute tea-and-coffee conversation. Offer three drinks and ask two preference questions.",
        "prior": "Recycles offers and polite requests from Lessons 20–27.",
        "next": "Lesson 29 moves to exam preparation.",
        "vocab": ["tea", "coffee", "milk", "sugar", "biscuit", "cup", "kettle", "strong", "weak", "offer"],
        "grammar": [
            ("could", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/could.html"),
        ],
        "phonetics": "Stress the offer and preference: Would you LIKE tea? HOW do you take it? MILK and sugar? I'll put the KETTLE on.",
        "warmup": "How do you like your tea or coffee? Do you drink it every day?",
        "warmup_placeholder": "I like ... with ... . I drink it ... .",
        "retrieval": [
            "How many cups of tea or coffee do you drink a day?",
            "Do you prefer tea or coffee? Why?",
            "Do you take milk or sugar?",
            "What do you offer guests in your country?",
            "Do you have a favourite cup?"
        ],
        "chunks": [
            "Would you like ...?",
            "How do you take it?",
            "Milk and sugar?",
            "I'll put the kettle on.",
            "Strong or weak?",
            "Here you are."
        ],
        "chunk_questions": [
            "Would you like tea or coffee?",
            "How do you take it?",
            "Do you take milk?",
            "Strong or weak?",
            "Would you like a biscuit?"
        ],
        "chunk_test": ("Which question asks about preference?", ["Here you are.", "How do you take it?", "I'll put the kettle on."]),
        "chunk_input": "One drink offer: ...",
        "pron_lines": ["Would you LIKE tea?", "HOW do you take it?", "MILK and sugar?", "I'll put the KETTLE on."],
        "pron_test": ("Which word is strongest in 'Would you like tea?'", ["Would", "like", "tea"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-could", "Would you like tea or coffee?\nCould I have a glass of water?\nCould you pass the sugar?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["Would you like drink tea?", "Would you like some tea?", "Would you like to tea?"]),
        "grammar_input": "Offer a drink: Would you like ...?",
        "dialogue": "A: Would you like tea or coffee?\nB: Tea, please.\nA: How do you take it?\nB: Milk, no sugar. Not too strong.\nA: Would you like a biscuit?\nB: Yes, please. Could I have another cup later?\nA: Of course. I'll put the kettle on.",
        "comp_tests": [
            ("What does B want?", ["Tea with milk, no sugar", "Coffee with sugar", "Tea with lemon"]),
            ("What does B ask for later?", ["Another cup", "A biscuit", "A glass of water"]),
        ],
        "comp_input": "How strong does B want the tea? ...",
        "task_bullets": [
            "Offer drinks to three people.",
            "Ask how each person takes their tea or coffee.",
            "Use would like and could.",
            "Remember all three orders and repeat them back."
        ],
        "task_input": "Would you like ...? How do you take it?",
        "errors": ["Would you like drink?", "How you take it?", "I like milk no sugar.", "Could I have a tea?"],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one offer of food and one follow-up question.",
        "adapt": ["Easier: offer two drinks.", "Harder: take orders for five people and check them.", "Group: role-play a café with a waiter and three customers."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which offer was most polite? Which preference question was clearest?",
        "homework_text": "Record a two-minute tea-and-coffee conversation. Offer three drinks and ask two preference questions.",
        "closing": "Close: say how you take your tea or coffee."
    },
    {
        "id": "en-spoken-a2-get-ready-for-exam",
        "title": "Get Ready for Exam",
        "duration": 50,
        "canDo": "I can plan exam preparation.",
        "objectives": [
            "use should and need to for study advice",
            "organise a study plan with first, then, after that",
            "talk about stress and breaks"
        ],
        "materials": "Study timetable, exam prompt cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner creates a two-week study plan and explains three priorities. Evidence: recorded plan and teacher observation of should and need to.",
        "homework": "Record a two-minute study plan. Use five need to sentences and three should sentences.",
        "prior": "Recycles advice language from Lesson 23.",
        "next": "Lesson 30 practises a full A2 speaking exam task.",
        "vocab": ["exam", "revise", "notes", "practice", "timetable", "focus", "break", "stress", "ready", "pass"],
        "grammar": [
            ("have-to-must-mustnt", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/have-to-must-mustnt.html"),
            ("verb-patterns-infinitive-ing", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/verb-patterns-infinitive-ing.html"),
        ],
        "phonetics": "Stress the study action: I NEED to revise. You SHOULD make notes. Take a BREAK. Don't leave it until the LAST minute.",
        "warmup": "How do you prepare for an exam? Do you study best in the morning or at night?",
        "warmup_placeholder": "I prepare by ... . I study best ... .",
        "retrieval": [
            "How many hours a day do you study?",
            "Do you make notes or read the book?",
            "What do you do when you feel stressed?",
            "Do you study alone or with friends?",
            "What is your biggest exam problem?"
        ],
        "chunks": [
            "I need to ...",
            "You should ...",
            "First, ...",
            "Then, ...",
            "Take a break.",
            "Don't leave it until ..."
        ],
        "chunk_questions": [
            "What do you need to revise?",
            "How should I organise my time?",
            "What should I do first?",
            "How often should I take a break?",
            "What shouldn't I do before the exam?"
        ],
        "chunk_test": ("Which sentence gives study advice?", ["I have an exam.", "You should make a timetable.", "I passed the exam."]),
        "chunk_input": "One study priority: ...",
        "pron_lines": ["I NEED to revise.", "You SHOULD make notes.", "Take a BREAK.", "Don't leave it until the LAST minute."],
        "pron_test": ("Which word is strongest in 'Take a break'?", ["Take", "a", "break"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-have-to-must-mustnt", "You should make a timetable.\nYou shouldn't study all night.\nI must focus on grammar this week."),
            ("en-a1-verb-patterns-infinitive-ing", "I need to revise.\nI need more practice.\nYou need to take breaks."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I need revise more.", "I need to revise more.", "I need revising more."]),
        "grammar_input": "Write one study plan: First, I need to ... .",
        "dialogue": "A: I have an exam in two weeks. I don't know where to start.\nB: You should make a timetable. First, revise the grammar.\nA: How often should I take a break?\nB: Every forty-five minutes. You need to rest your brain.\nA: What about practice papers?\nB: Do one every weekend. Don't leave them until the last day.",
        "comp_tests": [
            ("When is the exam?", ["In two weeks", "Tomorrow", "Next month"]),
            ("How often should A take a break?", ["Every forty-five minutes", "Every two hours", "Once a day"]),
        ],
        "comp_input": "When should A do practice papers? ...",
        "task_bullets": [
            "Create a two-week study plan.",
            "Use five need to sentences and three should sentences.",
            "Include grammar, vocabulary, practice and breaks.",
            "Explain your top three priorities."
        ],
        "task_input": "My plan: First, I need to ... . Then, ... .",
        "errors": ["I need revise more.", "You should to make notes.", "I must to study.", "Don't leave it until last minute."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one stress-management idea and one reward.",
        "adapt": ["Easier: plan one week.", "Harder: plan around work or school and add a mock exam.", "Group: compare plans and choose the most realistic."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which study habit is most useful? Which advice will you follow?",
        "homework_text": "Record a two-minute study plan. Use five need to sentences and three should sentences.",
        "closing": "Close: say one thing you need to do before your next exam."
    },
    {
        "id": "exam-opt",
        "title": "Exam Opt",
        "duration": 50,
        "canDo": "I can practise an A2 speaking exam task.",
        "objectives": [
            "describe a picture with detail",
            "compare two options and give an opinion",
            "ask and answer exam-style questions"
        ],
        "materials": "Two exam picture prompts, a task card, a shared notes sheet and a voice recorder.",
        "assessment": "The learner completes a three-part A2 speaking task: describe, compare and discuss. Evidence: recorded task and teacher observation of extended answers.",
        "homework": "Record a three-minute exam practice. Describe a picture, compare two options and give one opinion with an example.",
        "prior": "Recycles all Unit 1 language: plans, stories, descriptions, advice and questions.",
        "next": "Unit 2 moves to transactions, services and problem solving.",
        "vocab": ["exam", "task", "question", "answer", "describe", "compare", "opinion", "example", "detail", "check"],
        "grammar": [
            ("question-forms", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/question-forms.html"),
        ],
        "phonetics": "Stress the exam signposts: In the PIC-ture. I THINK. For ex-AM-ple. Com-PARED to...",
        "warmup": "What do you find difficult in speaking exams: starting, organising or finding words?",
        "warmup_placeholder": "I find ... difficult because ... .",
        "retrieval": [
            "How do you describe a picture?",
            "How do you compare two things?",
            "How do you give an opinion?",
            "How do you ask for clarification?",
            "What do you do if you don't know a word?"
        ],
        "chunks": [
            "In the picture, ...",
            "I think ...",
            "For example, ...",
            "Compared to ...",
            "Can you tell me ...?",
            "Let me check ..."
        ],
        "chunk_questions": [
            "What can you see in the picture?",
            "What are the people doing?",
            "Which option is better? Why?",
            "Can you give an example?",
            "Can you tell me more about that?"
        ],
        "chunk_test": ("Which phrase introduces an example?", ["In the picture...", "For example...", "Compared to..."]),
        "chunk_input": "One exam sentence: ...",
        "pron_lines": ["In the PIC-ture, ...", "I THINK ...", "For ex-AM-ple, ...", "Com-PARED to ..."],
        "pron_test": ("Which word is strongest in 'I think it is better'?", ["I", "think", "better"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-question-forms", "What can you see in the picture?\nWhich option do you prefer? Why?\nCan you tell me more about that?"),
        ],
        "grammar_test": ("Choose the best exam answer.", ["Yes.", "In the picture, I can see two families in a park.", "I don't know."]),
        "grammar_input": "Write one extended answer: In the picture, ... .",
        "dialogue": "Examiner: Here are two pictures. What can you see?\nCandidate: In the first picture, a family is having a picnic. In the second, people are eating in a restaurant.\nExaminer: Which do you prefer? Why?\nCandidate: I prefer the picnic because it's more relaxed. For example, children can play outside.\nExaminer: Can you tell me more about the food?\nCandidate: The picnic food is simpler, but the restaurant food looks better.",
        "comp_tests": [
            ("What is in the first picture?", ["A family picnic", "A restaurant", "A birthday party"]),
            ("Why does the candidate prefer the picnic?", ["It is more relaxed", "It is cheaper", "It is closer"]),
        ],
        "comp_input": "What does the candidate say about the food? ...",
        "task_bullets": [
            "Part 1: describe one picture for one minute.",
            "Part 2: compare the two pictures for two minutes.",
            "Part 3: answer three examiner questions with examples.",
            "Use at least four signpost phrases."
        ],
        "task_input": "In the picture, ... . Compared to ... .",
        "errors": ["Yes. (one-word answer)", "I think it is good. (no example)", "In picture... (missing the)", "I don't know word."],
        "error_input": "Improve one answer with a detail and an example.",
        "upgrade": "Add one opinion and one comparison to every answer.",
        "adapt": ["Easier: describe one picture with five details.", "Harder: do the full task under timed conditions.", "Group: practise as examiner and candidate."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which part was easiest? Which signpost phrase helped most?",
        "homework_text": "Record a three-minute exam practice. Describe a picture, compare two options and give one opinion with an example.",
        "closing": "Close: say one exam phrase you will use next time."
    },
]


def slide(slide_id, title, stage, elements):
    return {"id": slide_id, "title": title, "stage": stage, "duration": 60, "mode": "all", "elements": elements}


def build(lesson):
    base = lesson["id"]
    slides = [
        slide(f"{base}-slide-1", "1. Communication Goal & Warm-Up", "warm-up", [
            {"type": "instruction", "content": f"Communication goal: {lesson['canDo']}"},
            {"type": "blockquote", "content": f"Lesson overview:\n- Level: A2 Spoken English\n- Unit: {lesson.get('unit', UNIT)}\n- Time: {lesson['duration']} minutes"},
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
        "unit": lesson.get("unit", UNIT),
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
