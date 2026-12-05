#!/usr/bin/env python3
"""Build the final 10 spoken C1 lessons: city, survival, beauty, comedy and exam."""
import importlib.util
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "lessons" / "spoken-en-c1"
UNIT = "C1 Spoken English. Culture, Survival & Exam"
WRITE = "--write" in sys.argv

spec = importlib.util.spec_from_file_location(
    "a2_builder", ROOT / "scripts" / "lesson-build" / "build_spoken_a2_unit1_topics.py"
)
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


def L(**kw):
    base = {
        "materials": "Prompt cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner completes the task and answers three follow-up questions. Evidence: recorded task and teacher observation.",
        "homework_text": "Record a two-minute response using the lesson language.",
        "prior": "Recycles the previous lesson.",
        "next": "Moves to the next lesson.",
        "phonetics": "Stress the key words and keep a natural, clear intonation.",
        "warmup_placeholder": "My answer: ...",
        "chunk_input": "One sentence: ...",
        "pron_input": "Record yourself saying the four lines.",
        "grammar_input": "Write one sentence: ...",
        "comp_input": "One detail from the dialogue: ...",
        "task_input": "My answer: ...",
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one detail and one follow-up question.",
        "adapt": ["Easier: use fewer details.", "Harder: add a problem and a solution.", "Group: repeat with different roles."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which phrase was most useful?",
        "closing": "Close: say one sentence you can use today.",
    }
    base.update(kw)
    return base


LESSONS = [
    L(
        id="big-city-life",
        title="Big city life",
        duration=65,
        canDo="I can debate the advantages and costs of big-city life.",
        objectives=["discuss opportunity and cost", "use concessive clauses and modifiers", "give a balanced conclusion"],
        vocab=["city", "cost", "opportunity", "anonymity", "transport", "noise", "culture", "community", "stress", "lifestyle"],
        grammar=[("adverbial-modifier-placement", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/adverbial-modifier-placement.html"), ("adverbial-clauses-of-concession-and-proportion", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/adverbial-clauses-of-concession-and-proportion.html")],
        chunks=["The city offers ...", "Although ...", "The more ..., the more ...", "It comes at a cost.", "I'd argue ...", "On balance, ..."],
        chunk_questions=["What are the advantages?", "What are the costs?", "Would you live in a big city?", "How does it affect wellbeing?", "Is it worth it?"],
        chunk_test=("Which sentence weighs a cost?", ["Cities are big.", "Although cities offer opportunity, they come at a cost.", "I live in a city."]),
        pron_lines=["The CITY offers opportunity.", "AL-though...", "The MORE people, the more noise.", "It comes at a COST."],
        pron_test=("Which word is strongest in 'It comes at a cost'?", ["cost", "comes", "at"]),
        grammar_focus=[("en-c1-adverbial-modifier-placement", "Cities increasingly attract young professionals.\nPeople are working longer hours to afford rent.\nThe cost of living has risen sharply."), ("en-c1-adverbial-clauses-of-concession-and-proportion", "Although cities offer opportunity, they can isolate people.\nThe bigger the city, the more anonymous life becomes.\nTo the extent that transport is good, daily life improves.")],
        grammar_test=("Choose the correct sentence.", ["The bigger the city, the more anonymous life becomes.", "The bigger the city, more anonymous life becomes.", "The bigger city, the more anonymous becomes life."]),
        dialogue="A: Would you live in a big city?\nB: On balance, yes, but it comes at a cost.\nA: What are the advantages?\nB: Opportunity and culture. Although cities can be stressful, they offer more choice.\nA: What's the biggest cost?\nB: Rent and noise. The bigger the city, the more expensive it gets.",
        comp_tests=[("What are the advantages?", ["Opportunity and culture", "Quiet and space", "Low rent"]), ("What is the biggest cost?", ["Rent and noise", "Food", "Transport"])],
        task_bullets=["Debate big-city life.", "Give two advantages and two costs.", "Use two concessive clauses.", "State your preference."],
        errors=["The bigger the city, more expensive.", "Although cities offer opportunity, but...", "It come at a cost.", "On balance, I..."],
        retrieval=["Do you live in a city?", "What are the advantages?", "What are the costs?", "Would you move to the countryside?", "How does city life affect wellbeing?"],
        warmup="What is the best thing about big-city life?",
        task_input="Although ... , ... . On balance, ... .",
        closing="Close: say one thing you would change about your city."
    ),
    L(
        id="survive-in-wilderness",
        title="Survive in the wilderness",
        duration=65,
        canDo="I can discuss how to survive in the wilderness.",
        objectives=["prioritise shelter, water and fire", "use modals and inverted conditionals", "plan for rescue"],
        vocab=["wilderness", "survival", "shelter", "water", "fire", "navigation", "risk", "rescue", "resource", "instinct"],
        grammar=[("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html"), ("inverted-conditionals-with-should-were-had", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/inverted-conditionals-with-should-were-had.html")],
        chunks=["You must ...", "Were you to ...", "First, find ...", "You shouldn't ...", "It could ...", "The priority is ..."],
        chunk_questions=["What is the first priority?", "How do you find water?", "How do you make fire?", "What should you avoid?", "How do you signal for rescue?"],
        chunk_test=("Which sentence gives a survival priority?", ["I like the wilderness.", "The priority is shelter.", "I went camping."]),
        pron_lines=["The PRI-or-i-ty is shelter.", "You MUST find water.", "Were you to PAN-ic...", "You SHOULD-n't waste energy."],
        pron_test=("Which word is strongest in 'The priority is shelter'?", ["priority", "shelter", "is"]),
        grammar_focus=[("en-b2-permission-obligation-and-prohibition", "You must find shelter first.\nYou shouldn't drink untreated water.\nYou have to conserve energy."), ("en-c1-inverted-conditionals-with-should-were-had", "Were you to get lost, stay calm.\nShould you find water, boil it.\nHad they taken a map, they would have found the path.")],
        grammar_test=("Choose the correct sentence.", ["Were you to get lost, stay calm.", "If you were get lost, stay calm.", "Were you get lost, stay calm."]),
        dialogue="A: How do you survive in the wilderness?\nB: The priority is shelter. You must find water and make fire.\nA: What if you get lost?\nB: Were you to get lost, stay calm and signal for rescue.\nA: What shouldn't you do?\nB: You shouldn't waste energy or drink untreated water.",
        comp_tests=[("What is the first priority?", ["Shelter", "Food", "Navigation"]), ("What shouldn't you do?", ["Waste energy", "Find water", "Make fire"])],
        task_bullets=["Rank three survival priorities.", "Use two modal sentences.", "Give one rescue signal.", "Explain one risk."],
        errors=["Were you to got lost...", "The priority are shelter.", "You shouldn't to drink...", "You must finding water."],
        retrieval=["Could you survive in the wilderness?", "What would you take?", "How do you find water?", "How do you signal for help?", "What is the biggest risk?"],
        warmup="What would you do first if you were lost in the wilderness?",
        task_input="The priority is ... . Were you to ... , ... .",
        closing="Close: say one survival skill you would learn."
    ),
    L(
        id="appearances-deceptive",
        title="Are appearances deceptive?",
        duration=65,
        canDo="I can discuss why appearances can be deceptive.",
        objectives=["discuss impression and bias", "use modals of deduction and hedging", "challenge assumptions"],
        vocab=["appearance", "deception", "impression", "judge", "bias", "image", "reality", "assumption", "evidence", "perception"],
        grammar=[("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html"), ("formulaic-subjunctive-and-formal-hedging-structures", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/formulaic-subjunctive-and-formal-hedging-structures.html")],
        chunks=["It might seem ...", "You can't judge ...", "There's a tendency to ...", "It would be wrong to ...", "Appearances can ...", "What matters is ..."],
        chunk_questions=["Can you judge by appearance?", "Why are first impressions misleading?", "What biases do we have?", "What evidence matters?", "How do you challenge assumptions?"],
        chunk_test=("Which sentence hedges?", ["He is rich.", "He might be wealthier than he appears.", "He has a car."]),
        pron_lines=["It MIGHT seem...", "You can't JUDGE...", "There's a TEN-den-cy to...", "What MAT-ters is..."],
        pron_test=("Which word is strongest in 'You can't judge by appearance'?", ["judge", "appearance", "can't"]),
        grammar_focus=[("en-b2-permission-obligation-and-prohibition", "You shouldn't judge people by their clothes.\nWe must be aware of unconscious bias.\nYou're allowed to change your first impression."), ("en-c1-formulaic-subjunctive-and-formal-hedging-structures", "It would be wrong to assume that appearance reveals character.\nThere would appear to be a gap between image and reality.\nWere we to rely on first impressions, we would often be mistaken.")],
        grammar_test=("Choose the correct sentence.", ["Were we to rely on first impressions, we would often be mistaken.", "If we were rely on first impressions, we would be mistaken.", "Were we rely on first impressions, we will be mistaken."]),
        dialogue="A: Can you judge a person by appearance?\nB: You can't. It might seem reliable, but there's a tendency to project assumptions.\nA: Why are first impressions misleading?\nB: They're based on limited evidence. What matters is behaviour over time.\nA: So we should question our bias?\nB: Definitely.",
        comp_tests=[("Why are first impressions misleading?", ["Limited evidence", "They are always wrong", "People lie"]), ("What matters according to B?", ["Behaviour over time", "Clothes", "Confidence"])],
        task_bullets=["Discuss deceptive appearances.", "Use two hedging phrases.", "Give one example of bias.", "Suggest how to challenge it."],
        errors=["Were we to relied...", "You can't judge for appearance.", "There's a tendency to judging...", "What matter is..."],
        retrieval=["Do first impressions matter?", "Have you been wrong about someone?", "What biases do people have?", "Can image be controlled?", "How do you judge character?"],
        warmup="Have you ever been wrong about someone's appearance?",
        task_input="It might seem ... . However, ... .",
        closing="Close: say one thing appearance cannot tell you."
    ),
    L(
        id="beauty-across-cultures",
        title="Beauty across cultures",
        duration=65,
        canDo="I can compare beauty standards across cultures.",
        objectives=["compare aesthetic ideals", "use modifiers and hedging", "discuss media influence"],
        vocab=["beauty", "culture", "standard", "aesthetic", "body", "media", "diversity", "ideal", "perception", "change"],
        grammar=[("adverbial-modifier-placement", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/adverbial-modifier-placement.html"), ("formulaic-subjunctive-and-formal-hedging-structures", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/formulaic-subjunctive-and-formal-hedging-structures.html")],
        chunks=["Beauty standards vary ...", "In some cultures, ...", "It's arguably ...", "The media ...", "There's been a shift ...", "What strikes me is ..."],
        chunk_questions=["How do beauty standards differ?", "Has media changed them?", "Is beauty universal?", "How do standards affect people?", "Are they becoming more diverse?"],
        chunk_test=("Which sentence compares standards?", ["Beauty is important.", "Beauty standards vary considerably across cultures.", "I like beauty."]),
        pron_lines=["Beauty standards VAR-y.", "In SOME cultures...", "It's AR-gu-a-bly...", "What STRIKES me is..."],
        pron_test=("Which word is strongest in 'Beauty standards vary across cultures'?", ["vary", "cultures", "standards"]),
        grammar_focus=[("en-c1-adverbial-modifier-placement", "Beauty standards vary considerably across cultures.\nMedia images are increasingly globalised.\nIdeals are slowly becoming more diverse."), ("en-c1-formulaic-subjunctive-and-formal-hedging-structures", "It is arguably the case that beauty is culturally constructed.\nWere media to show more diversity, ideals might shift.\nThere would appear to be a link between beauty and status.")],
        grammar_test=("Choose the correct sentence.", ["Beauty standards vary considerably across cultures.", "Beauty standards vary considerable across cultures.", "Beauty standards varies considerably across cultures."]),
        dialogue="A: How do beauty standards differ across cultures?\nB: Considerably. In some cultures, fullness is valued; in others, thinness.\nA: Has media changed that?\nB: Yes. It's arguably made ideals more global, but there's been a shift towards diversity.\nA: What strikes you most?\nB: How quickly standards change.",
        comp_tests=[("How do standards differ?", ["Considerably", "Not at all", "Only by age"]), ("What shift has happened?", ["Towards diversity", "Towards one ideal", "Towards less media"])],
        task_bullets=["Compare two beauty standards.", "Use two hedging phrases.", "Discuss media influence.", "Give your own view."],
        errors=["Beauty standards varies...", "It's arguably that...", "There's been a shift for diversity.", "What strike me is..."],
        retrieval=["Is beauty universal?", "How does media affect beauty?", "Have standards changed?", "Is diversity increasing?", "Should beauty be regulated?"],
        warmup="How do beauty standards differ around the world?",
        task_input="Beauty standards vary ... . What strikes me is ... .",
        closing="Close: say one beauty standard you question."
    ),
    L(
        id="joking-around",
        title="Joking around",
        duration=65,
        canDo="I can explain and tell jokes.",
        objectives=["tell a joke with timing", "explain irony and punchlines", "discuss why humour can offend"],
        vocab=["joke", "irony", "sarcasm", "banter", "punchline", "context", "offend", "laugh", "humour", "timing"],
        grammar=[("inversion-after-negative-and-limiting-adverbials", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/inversion-after-negative-and-limiting-adverbials.html")],
        chunks=["What makes it funny is ...", "It was ... that ...", "Not only ... but ...", "The punchline ...", "It depends on ...", "I didn't find it funny because ..."],
        chunk_questions=["Can you tell a joke?", "Why is it funny?", "What is the punchline?", "Is it sarcastic?", "Could it offend someone?"],
        chunk_test=("Which phrase explains humour?", ["I tell jokes.", "What makes it funny is the surprise.", "Jokes are common."]),
        pron_lines=["What makes it FUN-ny is...", "It was the TIM-ing that...", "Not ON-ly... but...", "The PUNCH-line..."],
        pron_test=("Which word is strongest in 'What makes it funny is the timing'?", ["funny", "timing", "makes"]),
        grammar_focus=[("en-c1-inversion-after-negative-and-limiting-adverbials", "Not only is the joke clever, but it is also true.\nRarely have I laughed so much.\nLittle did I expect that punchline.")],
        grammar_test=("Choose the correct sentence.", ["Not only is the joke clever, but it is also true.", "Not only the joke is clever, but it is also true.", "Not only is the joke clever, but it also true."]),
        dialogue="A: Can you tell me a joke?\nB: Why did the scarecrow win an award? Because he was outstanding in his field.\nA: Why is it funny?\nB: What makes it funny is the double meaning.\nA: Could it offend anyone?\nB: Probably not, but humour depends on context.",
        comp_tests=[("What is the joke about?", ["A scarecrow", "A farmer", "A bird"]), ("Why is it funny?", ["The double meaning", "The length", "The speaker"])],
        task_bullets=["Tell a short joke.", "Explain the punchline.", "Use one inverted sentence.", "Discuss when it could offend."],
        errors=["Not only the joke is...", "What make it funny is...", "It was the timing who...", "It depends of context."],
        retrieval=["What makes you laugh?", "Do you tell jokes?", "Is sarcasm common in your culture?", "When can humour offend?", "What is good timing?"],
        warmup="What is the last joke that made you laugh?",
        task_input="What makes it funny is ... . Not only ... but ... .",
        closing="Close: say one thing that makes humour work."
    ),
    L(
        id="international-comedy",
        title="International comedy",
        duration=65,
        canDo="I can discuss how comedy travels across cultures.",
        objectives=["discuss translation and taboo", "use formal hedging", "compare audience expectations"],
        vocab=["comedy", "stand-up", "culture", "taboo", "translate", "irony", "audience", "offend", "stereotype", "humour"],
        grammar=[("formulaic-subjunctive-and-formal-hedging-structures", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/formulaic-subjunctive-and-formal-hedging-structures.html")],
        chunks=["It's often said ...", "Humour doesn't always ...", "What works here may ...", "It may be ...", "There's a risk ...", "I'd argue ..."],
        chunk_questions=["Does comedy translate?", "What topics are taboo?", "Why do audiences differ?", "Can comedy offend?", "What makes international comedy work?"],
        chunk_test=("Which phrase hedges a generalisation?", ["Comedy translates.", "Humour doesn't always translate directly.", "I like comedy."]),
        pron_lines=["It's OF-ten said...", "Humour doesn't AL-ways translate.", "What works HERE may...", "There's a RISK..."],
        pron_test=("Which word is strongest in 'Humour doesn't always translate'?", ["always", "translate", "humour"]),
        grammar_focus=[("en-c1-formulaic-subjunctive-and-formal-hedging-structures", "It is often said that comedy is culture-specific.\nWere a joke to rely on local context, it might fail abroad.\nThere would appear to be limits to translation.")],
        grammar_test=("Choose the correct sentence.", ["Were a joke to rely on local context, it might fail abroad.", "If a joke were rely on local context, it might fail.", "Were a joke rely on local context, it will fail."]),
        dialogue="A: Does comedy translate across cultures?\nB: It's often said that humour is culture-specific.\nA: What fails?\nB: Wordplay and taboo topics. What works here may offend elsewhere.\nA: Can comedians adapt?\nB: Yes, but there's a risk of losing the nuance.",
        comp_tests=[("What is difficult to translate?", ["Wordplay and taboo topics", "Physical comedy", "Music"]), ("What can comedians do?", ["Adapt", "Only perform at home", "Avoid all jokes"])],
        task_bullets=["Discuss comedy across cultures.", "Use two hedging phrases.", "Give one example of untranslatable humour.", "Explain one risk."],
        errors=["Were a joke to relied...", "Humour doesn't always translates.", "There's a risk to offend.", "It's often say that..."],
        retrieval=["Does comedy translate?", "What is taboo in comedy?", "Why do audiences differ?", "Can comedy build bridges?", "What is your favourite international comedy?"],
        warmup="Why is some comedy hard to translate?",
        task_input="It's often said ... . What works here may ... .",
        closing="Close: say one topic comedians should handle carefully."
    ),
    L(
        id="serving-a-noble-cause",
        title="Serving a noble cause",
        duration=65,
        canDo="I can discuss what it means to serve a noble cause.",
        objectives=["discuss philanthropy and sacrifice", "use passives and inverted conditionals", "evaluate impact and ethics"],
        vocab=["cause", "service", "philanthropy", "impact", "volunteer", "ethics", "sacrifice", "community", "legacy", "motivation"],
        grammar=[("distancing-passives-and-reporting-structures", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/distancing-passives-and-reporting-structures.html"), ("inverted-conditionals-with-should-were-had", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/inverted-conditionals-with-should-were-had.html")],
        chunks=["It is often said ...", "Were I to ...", "The impact can ...", "It's been ...", "What matters is ...", "I'd argue ..."],
        chunk_questions=["What is a noble cause?", "Is sacrifice necessary?", "How do you measure impact?", "Should philanthropy replace taxes?", "What motivates volunteers?"],
        chunk_test=("Which sentence is passive?", ["Philanthropists donate money.", "Money is often donated to visible causes.", "People donate."]),
        pron_lines=["It is OF-ten said...", "Were I to GIVE...", "The IM-pact can...", "What MAT-ters is..."],
        pron_test=("Which word is strongest in 'What matters is impact'?", ["matters", "impact", "what"]),
        grammar_focus=[("en-c1-distancing-passives-and-reporting-structures", "It is often said that philanthropy is a moral duty.\nDonations are frequently given to visible causes.\nImpact is increasingly measured by outcomes."), ("en-c1-inverted-conditionals-with-should-were-had", "Were I to dedicate my career to a cause, I'd choose education.\nShould donors demand evidence, charities would become more transparent.\nHad they measured impact earlier, they would have changed strategy.")],
        grammar_test=("Choose the correct sentence.", ["Were I to dedicate my career to a cause, I would choose education.", "If I were dedicate my career, I would choose education.", "Were I dedicate my career, I will choose education."]),
        dialogue="A: What does serving a noble cause mean?\nB: It's often said that it requires sacrifice, but I'd argue impact matters more.\nA: How do you measure impact?\nB: By outcomes, not visibility. Were donors to demand evidence, charities would improve.\nA: Should everyone serve a cause?\nB: Not necessarily, but everyone can contribute.",
        comp_tests=[("What matters more than sacrifice?", ["Impact", "Visibility", "Money"]), ("How should impact be measured?", ["By outcomes", "By publicity", "By donations"])],
        task_bullets=["Discuss serving a cause.", "Use two passive structures.", "Explain how impact is measured.", "Give one ethical concern."],
        errors=["Were I to dedicated...", "Impact are measured...", "What matter is...", "It is often say that..."],
        retrieval=["What cause matters to you?", "Is philanthropy effective?", "Should giving be public?", "How do you measure impact?", "Can service be selfish?"],
        warmup="What does serving a noble cause mean to you?",
        task_input="Were I to ... , I'd ... . What matters is ... .",
        closing="Close: say one cause you would support."
    ),
    L(
        id="sustainable-living-c1",
        title="Sustainable living",
        duration=65,
        canDo="I can debate how to make sustainable living mainstream.",
        objectives=["discuss consumption and policy", "use inverted conditionals and passives", "evaluate barriers"],
        vocab=["sustainability", "consumption", "carbon", "waste", "circular", "policy", "lifestyle", "energy", "footprint", "change"],
        grammar=[("inverted-conditionals-with-should-were-had", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/inverted-conditionals-with-should-were-had.html"), ("distancing-passives-and-reporting-structures", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/distancing-passives-and-reporting-structures.html")],
        chunks=["Were we to ...", "It is often claimed ...", "The biggest barrier is ...", "We should ...", "It can be ...", "On balance, ..."],
        chunk_questions=["What prevents sustainable living?", "Should policy lead?", "Is individual action enough?", "What is the biggest barrier?", "How can it become mainstream?"],
        chunk_test=("Which sentence uses an inverted conditional?", ["We should recycle.", "Were we to change consumption, emissions would fall.", "Recycling is important."]),
        pron_lines=["Were we to CHANGE...", "It is OF-ten claimed...", "The BIG-gest barrier is...", "On BAL-ance..."],
        pron_test=("Which word is strongest in 'The biggest barrier is cost'?", ["biggest", "barrier", "cost"]),
        grammar_focus=[("en-c1-inverted-conditionals-with-should-were-had", "Were we to consume less, emissions would fall.\nShould governments invest in public transport, car use would drop.\nHad we acted earlier, the costs would be lower."), ("en-c1-distancing-passives-and-reporting-structures", "Sustainable choices are often framed as individual responsibility.\nIt is reported that system change is necessary.\nConsumers are said to lack affordable options.")],
        grammar_test=("Choose the correct sentence.", ["Were we to consume less, emissions would fall.", "If we were consume less, emissions would fall.", "Were we consume less, emissions will fall."]),
        dialogue="A: How can sustainable living become mainstream?\nB: Were we to make green options affordable, more people would choose them.\nA: Is individual action enough?\nB: No. It is often claimed that system change matters more.\nA: What's the biggest barrier?\nB: Cost and convenience.",
        comp_tests=[("What is the biggest barrier?", ["Cost and convenience", "Lack of interest", "Technology"]), ("What is needed?", ["System change", "Individual action only", "Nothing"])],
        task_bullets=["Debate sustainable living.", "Use one inverted conditional.", "Explain one barrier.", "Propose one policy."],
        errors=["Were we to consumed...", "The biggest barrier are...", "It is often claim that...", "On balance, we..."],
        retrieval=["Do you live sustainably?", "What prevents change?", "Should governments act?", "Is individual action enough?", "What would make green living easier?"],
        warmup="What would make sustainable living easier for you?",
        task_input="Were we to ... , ... . The biggest barrier is ... .",
        closing="Close: say one sustainable change you have made."
    ),
    L(
        id="road-so-far-2",
        title="The road so far",
        duration=65,
        canDo="I can reflect on my progress and plan the next stage.",
        objectives=["review advanced communication skills", "identify remaining gaps", "set a post-course plan"],
        vocab=["journey", "milestone", "progress", "challenge", "achievement", "reflect", "goal", "change", "lesson", "future"],
        grammar=[("confusing-grammar-guide", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/confusing-grammar-guide.html")],
        chunks=["I've come a long way ...", "What I've learned ...", "The biggest shift ...", "Looking back, ...", "I still need ...", "Next, I'll ..."],
        chunk_questions=["What has changed?", "What are you proud of?", "What is still difficult?", "What will you practise?", "What is your next goal?"],
        chunk_test=("Which sentence reflects progress?", ["I study English.", "I've become much more confident in debates.", "I will study."]),
        pron_lines=["I've come a LONG way.", "What I've LEARNED...", "The BIG-gest shift...", "LOOK-ing back..."],
        pron_test=("Which word is strongest in 'The biggest shift was confidence'?", ["biggest", "shift", "confidence"]),
        grammar_focus=[("en-c1-confusing-grammar-guide", "I've become more confident in formal debates.\nWhat I've learned is to structure arguments.\nLooking back, the biggest shift was in register.")],
        grammar_test=("Choose the correct sentence.", ["What I've learned is to structure arguments.", "What I've learned are to structure arguments.", "What I learned is structure arguments."]),
        dialogue="A: How do you feel about your progress?\nB: I've come a long way. I've become more confident in debates.\nA: What was the biggest shift?\nB: Register. Looking back, I can now adapt my tone.\nA: What next?\nB: I'll keep practising and take the final exam.",
        comp_tests=[("What is B more confident about?", ["Debates", "Writing", "Reading"]), ("What was the biggest shift?", ["Register", "Vocabulary", "Grammar"])],
        task_bullets=["Reflect on three milestones.", "Name two strengths and two gaps.", "Set one post-course goal.", "Choose one practice habit."],
        errors=["What I've learned are...", "I've come a long way.", "The biggest shift were...", "Next, I'll..."],
        retrieval=["What has changed in your English?", "What are you proud of?", "What is still hard?", "How will you practise?", "What is your next goal?"],
        warmup="What has been your biggest breakthrough?",
        task_input="I've come a long way ... . What I've learned is ... .",
        closing="Close: say one goal beyond this course."
    ),
    L(
        id="spoken-final-exam-c1",
        title="Final exam",
        duration=65,
        canDo="I can practise a C1 final spoken exam.",
        objectives=["synthesise arguments under pressure", "evaluate and speculate with nuance", "conclude coherently"],
        vocab=["exam", "argue", "evaluate", "synthesise", "nuance", "example", "structure", "fluency", "accuracy", "conclude"],
        grammar=[("confusing-grammar-guide", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/confusing-grammar-guide.html")],
        chunks=["I'd like to argue ...", "The evidence suggests ...", "It could be argued ...", "For instance, ...", "To conclude, ...", "Could you clarify ...?"],
        chunk_questions=["What is your position?", "What evidence supports it?", "What is the counter-argument?", "Can you give an example?", "How do you conclude?"],
        chunk_test=("Which phrase introduces a counter-argument?", ["For instance...", "It could be argued that...", "To conclude..." ]),
        pron_lines=["I'd like to AR-gue...", "The EV-i-dence suggests...", "It could be AR-gued...", "To conCLUDE..."],
        pron_test=("Which word is strongest in 'The evidence suggests a shift'?", ["evidence", "suggests", "shift"]),
        grammar_focus=[("en-c1-confusing-grammar-guide", "I'd like to argue that regulation is necessary.\nThe evidence suggests that voluntary action is insufficient.\nIt could be argued that both approaches are needed.\nTo conclude, a mixed strategy is most realistic.")],
        grammar_test=("Choose the best exam answer.", ["Yes.", "The evidence suggests both approaches are needed; to conclude, a mixed strategy is best.", "I don't know."]),
        dialogue="Examiner: Should governments regulate technology companies?\nCandidate: I'd like to argue yes. The evidence suggests self-regulation is insufficient.\nExaminer: What is the counter-argument?\nCandidate: It could be argued that regulation slows innovation. For instance, small firms may struggle.\nExaminer: How do you conclude?\nCandidate: To conclude, a mixed strategy is best.",
        comp_tests=[("What is the candidate's position?", ["Regulation is needed", "No regulation", "Self-regulation is enough"]), ("What is the counter-argument?", ["It may slow innovation", "It is too cheap", "It is popular"])],
        task_bullets=["Complete a full mock exam.", "Synthesise two perspectives.", "Give two examples.", "Conclude with a clear position."],
        errors=["The evidence suggest...", "It could be argue that...", "To conclude, ...", "Could you clarify?"],
        retrieval=["How do you structure a C1 answer?", "How do you synthesise views?", "How do you hedge?", "How do you conclude?", "What makes a C1 answer strong?"],
        warmup="What topic would you choose for a C1 exam?",
        task_input="I'd like to argue ... . The evidence suggests ... .",
        closing="Close: say one phrase for a strong conclusion."
    ),
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for lesson in LESSONS:
        lesson["unit"] = UNIT
        data = builder.build(lesson)
        path = OUT / f"{lesson['id']}.json"
        if WRITE:
            path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            print(f"wrote {path.relative_to(ROOT)}")
        else:
            print(f"dry run: {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
