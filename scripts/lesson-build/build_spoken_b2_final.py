#!/usr/bin/env python3
"""Build the final 11 spoken B2 lessons: presentation, conflict, future and exams."""
import importlib.util
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "lessons" / "spoken-en-b2"
UNIT = "B2 Spoken English. Presentation, Society & Exam"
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
        id="business-presentation",
        title="Business presentation",
        duration=60,
        canDo="I can deliver a short business presentation.",
        objectives=["structure a presentation", "present data and conclusions", "handle audience questions"],
        vocab=["presentation", "slide", "audience", "structure", "message", "data", "conclusion", "question", "confidence", "deliver"],
        grammar=[("discourse-markers", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/discourse-markers.html")],
        chunks=["Today I'd like to ...", "First, ... then ...", "As you can see, ...", "This shows ...", "To conclude, ...", "Are there any questions?"],
        chunk_questions=["What is the main message?", "What does the data show?", "What is your conclusion?", "Why does this matter?", "Do you have questions?"],
        chunk_test=("Which phrase introduces a conclusion?", ["First...", "To conclude...", "As you can see..." ]),
        pron_lines=["Today I'd like to PRE-sent...", "As you can SEE...", "This SHOWS...", "To conCLUDE..."],
        pron_test=("Which word is strongest in 'This shows a clear trend'?", ["shows", "clear", "trend"]),
        grammar_focus=[("en-b2-discourse-markers", "First, I'll explain the problem.\nThen I'll show the data.\nAs you can see, sales have risen.\nTo conclude, we should invest.")],
        grammar_test=("Choose the correct sentence.", ["To conclude, we should invest.", "To conclude, we should to invest.", "To concluding, we should invest."]),
        dialogue="A: Today I'd like to present our sales results.\nB: What is the main message?\nA: First, sales have risen by twenty percent. As you can see, the trend is positive.\nB: What does this mean for next year?\nA: To conclude, we should invest in the new market.",
        comp_tests=[("By how much have sales risen?", ["Twenty percent", "Ten percent", "Fifty percent"]), ("What does the presenter recommend?", ["Invest in a new market", "Cut staff", "Raise prices"])],
        task_bullets=["Deliver a three-minute presentation.", "Use four discourse markers.", "Present one data point.", "Answer two audience questions."],
        errors=["To conclude, we should to invest.", "As you can see, sales have rose.", "First, I explain...", "This show a trend."],
        retrieval=["Do you give presentations?", "What makes a good presentation?", "How do you handle questions?", "Do you use slides?", "What is your biggest challenge?"],
        warmup="What makes a business presentation effective?",
        task_input="Today I'd like to ... . As you can see, ... .",
        closing="Close: say one phrase for ending a presentation."
    ),
    L(
        id="handling-a-conflict",
        title="Handling a conflict",
        duration=60,
        canDo="I can mediate a workplace conflict.",
        objectives=["listen and summarise both sides", "use reported speech and modals", "reach a compromise"],
        vocab=["conflict", "mediation", "listen", "escalate", "compromise", "boundary", "emotion", "resolve", "respect", "agreement"],
        grammar=[("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html"), ("reported-speech-statements", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/reported-speech-statements.html")],
        chunks=["I understand that ...", "She said that ...", "Let's focus on ...", "What would you suggest?", "We need to find a compromise.", "Can we agree that ...?"],
        chunk_questions=["What happened?", "How did each person feel?", "What do you need?", "What can you compromise on?", "Can we agree on a solution?"],
        chunk_test=("Which phrase reports one side?", ["I understand.", "She said that she felt ignored.", "Let's agree."]),
        pron_lines=["I underSTAND that...", "She SAID that...", "Let's FO-cus on...", "We need a COM-pro-mise."],
        pron_test=("Which word is strongest in 'Let's focus on the problem'?", ["focus", "problem", "let's"]),
        grammar_focus=[("en-b2-permission-obligation-and-prohibition", "You should listen without interrupting.\nYou mustn't take sides.\nWe have to respect confidentiality."), ("en-b1-reported-speech-statements", "She said that she felt ignored.\nHe told me that the deadline was unfair.\nThey said they wanted a clearer process.")],
        grammar_test=("Choose the correct sentence.", ["She said that she felt ignored.", "She said that she feels ignored yesterday.", "She say that she felt ignored."]),
        dialogue="A: There's a conflict between two colleagues.\nB: What happened?\nA: She said that she felt ignored, and he said that she missed deadlines.\nB: Let's focus on the process, not the people. What would you suggest?\nA: A weekly check-in and clearer priorities.",
        comp_tests=[("What is the conflict about?", ["Feeling ignored and missed deadlines", "Salary", "Holidays"]), ("What solution is suggested?", ["Weekly check-ins", "A new manager", "Separate teams"])],
        task_bullets=["Mediate a workplace conflict.", "Summarise both sides.", "Use two reported statements.", "Agree on one solution."],
        errors=["She said that she feels ignored yesterday.", "Let's focus in...", "We need find compromise.", "You mustn't to take sides."],
        retrieval=["How do you handle conflict?", "Should managers mediate?", "What makes a fair compromise?", "How do you listen well?", "When should you escalate?"],
        warmup="How do you handle a disagreement at work?",
        task_input="She said that ... . He said that ... .",
        closing="Close: say one rule for resolving conflict."
    ),
    L(
        id="weekend-in-usa",
        title="Weekend in the USA",
        duration=60,
        canDo="I can describe a weekend trip.",
        objectives=["narrate a short trip", "describe highlights and impressions", "recommend a place"],
        vocab=["weekend", "trip", "highlight", "activity", "local", "travel", "impression", "recommend", "spend", "enjoy"],
        grammar=[("narrative-tenses", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/narrative-tenses.html")],
        chunks=["We started in ...", "The highlight was ...", "We had been ...", "By the time ...", "I'd recommend ...", "It was worth ..."],
        chunk_questions=["Where did you go?", "What was the highlight?", "What had you planned?", "What surprised you?", "Would you recommend it?"],
        chunk_test=("Which phrase identifies a highlight?", ["We travelled by train.", "The highlight was the food market.", "We stayed two nights."]),
        pron_lines=["We STAR-ted in Chicago.", "The HIGH-light was...", "We had been PLAN-ning...", "I'd rec-o-MMEND..."],
        pron_test=("Which word is strongest in 'The highlight was the food market'?", ["highlight", "food", "market"]),
        grammar_focus=[("en-b2-narrative-tenses", "We had been planning the trip for months.\nWe started in Chicago and drove to Milwaukee.\nBy the time we arrived, it was dark.")],
        grammar_test=("Choose the correct sentence.", ["By the time we arrived, it was dark.", "By the time we arrived, it had dark.", "By the time we arrive, it was dark."]),
        dialogue="A: How was your weekend in the USA?\nB: Great. We started in Chicago and drove to Milwaukee.\nA: What was the highlight?\nB: The food market. We had been planning to visit it for weeks.\nA: Would you recommend it?\nB: Definitely. It was worth the trip.",
        comp_tests=[("Where did B start?", ["Chicago", "Milwaukee", "New York"]), ("What was the highlight?", ["The food market", "The hotel", "The museum"])],
        task_bullets=["Describe a weekend trip.", "Use three narrative tenses.", "Name one highlight.", "Recommend one place."],
        errors=["By the time we arrive, it was dark.", "We had plan to visit.", "The highlight were...", "It was worth to go."],
        retrieval=["Where did you last travel for a weekend?", "What makes a good weekend trip?", "Do you plan or improvise?", "What do you recommend in your city?", "What was your best travel highlight?"],
        warmup="What was your best weekend trip?",
        task_input="We started in ... . The highlight was ... .",
        closing="Close: say one place you would recommend for a weekend."
    ),
    L(
        id="stereotypes-we-believe",
        title="Stereotypes we believe?",
        duration=60,
        canDo="I can challenge a national stereotype.",
        objectives=["identify generalisations and bias", "use hedging language", "challenge a stereotype politely"],
        vocab=["stereotype", "generalisation", "bias", "culture", "assumption", "evidence", "fairness", "identity", "challenge", "nuance"],
        grammar=[("hedging-and-diplomatic-stance", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/hedging-and-diplomatic-stance.html"), ("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html")],
        chunks=["It's a common assumption that ...", "Not all ...", "I think it's fair to say ...", "There may be some truth, but ...", "It would be wrong to ...", "We should avoid ..."],
        chunk_questions=["Is this stereotype true?", "Where does it come from?", "What evidence is there?", "Why are generalisations harmful?", "How can we challenge them?"],
        chunk_test=("Which phrase hedges a claim?", ["All British people...", "It's often said that...", "British people are..." ]),
        pron_lines=["It's a common asSUMP-tion...", "NOT all...", "There may be some TRUTH...", "We should aVOID..."],
        pron_test=("Which word is strongest in 'Not all stereotypes are true'?", ["Not", "stereotypes", "true"]),
        grammar_focus=[("en-b2-hedging-and-diplomatic-stance", "It's often said that British people are reserved.\nThere may be some truth in it, but it's an oversimplification.\nI'd argue that regional differences matter more."), ("en-b2-permission-obligation-and-prohibition", "We shouldn't generalise from a few examples.\nWe must challenge harmful stereotypes.\nYou're allowed to disagree politely.")],
        grammar_test=("Choose the correct sentence.", ["It's often said that British people are reserved.", "It's often say that British people are reserved.", "It often said that British people are reserved."]),
        dialogue="A: Is it true that British people are cold?\nB: It's a common assumption, but not all British people are reserved.\nA: Where does the stereotype come from?\nB: Probably from cultural differences. There may be some truth, but it would be wrong to generalise.\nA: So we should avoid stereotypes?\nB: We should challenge them politely.",
        comp_tests=[("What stereotype is discussed?", ["British people are cold", "Americans are loud", "French people are rude"]), ("What does B say about it?", ["It's an oversimplification", "It's completely true", "It's never heard"])],
        task_bullets=["Discuss one national stereotype.", "Use three hedging phrases.", "Challenge it politely.", "Give a more nuanced view."],
        errors=["All British people are cold.", "It's often say that...", "There may be some truth, but...", "We should to avoid..."],
        retrieval=["What stereotypes exist about your country?", "Are stereotypes ever useful?", "Where do stereotypes come from?", "How do you challenge them?", "What is the difference between a stereotype and a generalisation?"],
        warmup="What is a common stereotype about your country?",
        task_input="It's often said that ... . However, ... .",
        closing="Close: say one way to avoid generalising."
    ),
    L(
        id="in-sickness-and-in-health",
        title="In sickness and in health",
        duration=60,
        canDo="I can discuss care and commitment in a relationship.",
        objectives=["discuss illness and care", "use conditionals and modals", "talk about commitment and support"],
        vocab=["marriage", "illness", "care", "support", "commitment", "vow", "recovery", "burden", "empathy", "relationship"],
        grammar=[("mixed-conditionals", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/mixed-conditionals.html"), ("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html")],
        chunks=["If my partner ..., I'd ...", "You should ...", "It can be ...", "I'd rather ...", "We have to ...", "In sickness and in health, ..."],
        chunk_questions=["What does commitment mean?", "How do couples support each other?", "What is difficult about caring for someone?", "Should care be shared?", "What vows matter?"],
        chunk_test=("Which phrase describes a commitment?", ["I like my partner.", "I'd stay and support them.", "We met last year."]),
        pron_lines=["In SICK-ness and in health...", "I'd STAY and support them.", "It can be HARD.", "We HAVE to share the care."],
        pron_test=("Which word is strongest in 'I'd stay and support them'?", ["stay", "support", "them"]),
        grammar_focus=[("en-b2-mixed-conditionals", "If my partner became ill, I'd care for them.\nIf I had been more supportive, things would be different now.\nIf we shared the burden, it would be easier."), ("en-b2-permission-obligation-and-prohibition", "You should ask for help.\nCarers mustn't ignore their own health.\nYou don't have to do everything alone.")],
        grammar_test=("Choose the correct sentence.", ["If my partner became ill, I would care for them.", "If my partner became ill, I will care for them.", "If my partner becomes ill, I would cared for them."]),
        dialogue="A: What does 'in sickness and in health' mean?\nB: It means commitment through difficult times.\nA: Would you care for a partner who became ill?\nB: Yes. If they needed me, I'd stay and support them.\nA: Is that easy?\nB: No, it can be hard. Carers need support too.",
        comp_tests=[("What does the vow mean?", ["Commitment through difficult times", "A wedding party", "A legal contract only"]), ("What do carers need?", ["Support", "Money only", "Nothing"])],
        task_bullets=["Discuss care and commitment.", "Use one mixed conditional.", "Explain one challenge for carers.", "Give one piece of advice."],
        errors=["If my partner became ill, I will care.", "Carers mustn't to ignore...", "It can be hardly.", "You don't have do it alone."],
        retrieval=["What does commitment mean?", "How do families support each other?", "Is care work shared fairly?", "What help do carers need?", "What vows matter to you?"],
        warmup="What does commitment in a relationship mean?",
        task_input="If my partner ... , I'd ... .",
        closing="Close: say one way to support a carer."
    ),
    L(
        id="the-future-is-today",
        title="The future is today",
        duration=60,
        canDo="I can predict how life will change in ten years.",
        objectives=["make predictions with future forms", "discuss technology and society", "evaluate ethical questions"],
        vocab=["future", "technology", "AI", "automation", "work", "society", "prediction", "change", "ethics", "adapt"],
        grammar=[("future-forms-expressing-future-time", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/future-forms-expressing-future-time.html")],
        chunks=["By 2035, ...", "AI will ...", "It's likely that ...", "We may ...", "I doubt ...", "We need to ..."],
        chunk_questions=["How will work change?", "Will AI replace jobs?", "What is likely to happen?", "What are the ethical risks?", "How should we adapt?"],
        chunk_test=("Which phrase makes a prediction?", ["AI is useful.", "AI will change many jobs.", "AI was invented recently."]),
        pron_lines=["By 2035, work will CHANGE.", "AI will au-to-MATE...", "It's LIKE-ly that...", "We NEED to adapt."],
        pron_test=("Which word is strongest in 'AI will change many jobs'?", ["change", "many", "jobs"]),
        grammar_focus=[("en-b2-future-forms-expressing-future-time", "By 2035, many tasks will be automated.\nAI is likely to change healthcare.\nWe may work fewer hours.\nBy the time we retire, the workplace will have changed completely.")],
        grammar_test=("Choose the correct sentence.", ["By 2035, many tasks will be automated.", "By 2035, many tasks are automated will.", "By 2035, many tasks will being automated."]),
        dialogue="A: How will life change in ten years?\nB: AI will automate many routine tasks.\nA: Will it replace jobs?\nB: Some jobs will change, but new ones will appear. It's likely that we'll need different skills.\nA: What should we do?\nB: We need to invest in education and ethical rules.",
        comp_tests=[("What will AI automate?", ["Routine tasks", "All jobs", "Nothing"]), ("What should we invest in?", ["Education and ethics", "Only technology", "Nothing"])],
        task_bullets=["Predict three changes by 2035.", "Use three future forms.", "Discuss one ethical risk.", "Suggest one adaptation."],
        errors=["By 2035, tasks will automated.", "AI will changes...", "It's likely we will...", "We need invest..."],
        retrieval=["How will technology change work?", "Should AI be regulated?", "What jobs are safe?", "How do you feel about automation?", "What future do you want?"],
        warmup="What will be different in ten years?",
        task_input="By 2035, ... . AI will ... .",
        closing="Close: say one change you welcome."
    ),
    L(
        id="lets-do-good",
        title="Let's do good",
        duration=60,
        canDo="I can plan a charity initiative.",
        objectives=["define a cause and impact", "use conditionals and modals", "plan a campaign and volunteers"],
        vocab=["charity", "volunteer", "donate", "impact", "community", "campaign", "cause", "support", "ethics", "change"],
        grammar=[("mixed-conditionals", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/mixed-conditionals.html"), ("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html")],
        chunks=["We could ...", "If we ..., we'll ...", "The impact would be ...", "We need volunteers.", "I'd suggest ...", "Let's launch ..."],
        chunk_questions=["What cause will you support?", "What is the goal?", "Who will benefit?", "How will you raise money?", "Who can volunteer?"],
        chunk_test=("Which phrase describes impact?", ["We need volunteers.", "The impact would be cleaner streets.", "Let's meet on Monday."]),
        pron_lines=["We COULD organise a campaign.", "If we START, we'll...", "The IM-pact would be...", "Let's LAUNCH it."],
        pron_test=("Which word is strongest in 'The impact would be cleaner streets'?", ["impact", "cleaner", "streets"]),
        grammar_focus=[("en-b2-mixed-conditionals", "If we had more volunteers, we'd clean the whole park.\nIf we start now, we'll finish by summer.\nIf we had started earlier, we'd have raised more money."), ("en-b2-permission-obligation-and-prohibition", "We need permission from the council.\nVolunteers must sign a form.\nWe're allowed to use the community hall.")],
        grammar_test=("Choose the correct sentence.", ["If we start now, we will finish by summer.", "If we started now, we will finish by summer.", "If we start now, we would finished by summer."]),
        dialogue="A: Let's plan a charity initiative. What cause should we support?\nB: Cleaning the local park. If we get twenty volunteers, we'll finish in a day.\nA: What impact would it have?\nB: Cleaner streets and a safer play area.\nA: I'll ask the council for permission.",
        comp_tests=[("What cause do they choose?", ["Cleaning the park", "Building a school", "Feeding pets"]), ("How many volunteers do they need?", ["Twenty", "Five", "Fifty"])],
        task_bullets=["Plan a charity initiative.", "Define the cause and impact.", "Use two conditionals.", "Assign volunteer roles."],
        errors=["If we start, we will finished.", "The impact would be clean streets.", "We need permission of council.", "Volunteers must to sign."],
        retrieval=["Do you volunteer?", "What cause matters to you?", "How can a community help?", "Should companies donate?", "What makes a campaign successful?"],
        warmup="What charity would you support?",
        task_input="If we ... , we'll ... . The impact would be ... .",
        closing="Close: say one cause you care about."
    ),
    L(
        id="come-back-home",
        title="Come back home",
        duration=60,
        canDo="I can discuss what it is like to return home.",
        objectives=["describe returning after time away", "use present perfect and narrative tenses", "discuss belonging and change"],
        vocab=["return", "home", "change", "nostalgia", "family", "settle", "memory", "expectation", "belonging", "adapt"],
        grammar=[("present-tenses-review", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/present-tenses-review.html"), ("narrative-tenses", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/narrative-tenses.html")],
        chunks=["I've been away ...", "When I returned, ...", "What surprised me ...", "I've changed ...", "It feels ...", "Home is ..."],
        chunk_questions=["How long were you away?", "What changed?", "How did you feel?", "Did you settle back in?", "What does home mean now?"],
        chunk_test=("Which sentence describes a change?", ["I returned home.", "I've become more independent.", "I live here."]),
        pron_lines=["I've been A-WAY for years.", "When I reTURNED...", "What surPRISED me...", "I've CHANGED..."],
        pron_test=("Which word is strongest in 'I've changed a lot'?", ["changed", "lot", "I've"]),
        grammar_focus=[("en-b2-present-tenses-review", "I've lived abroad for three years.\nI've changed a lot since then.\nI'm still adjusting to life here."), ("en-b2-narrative-tenses", "When I returned, everything had changed.\nI was expecting the same streets, but new buildings had appeared.")],
        grammar_test=("Choose the correct sentence.", ["When I returned, everything had changed.", "When I returned, everything has changed.", "When I return, everything had changed."]),
        dialogue="A: What was it like to come back home?\nB: Strange. I'd been away for three years.\nA: What surprised you?\nB: New buildings and new people. I had expected everything to be the same.\nA: Did you settle back in?\nB: Slowly. I've changed, and home has changed too.",
        comp_tests=[("How long was B away?", ["Three years", "One year", "Ten years"]), ("What surprised B?", ["New buildings and people", "The weather", "The food"])],
        task_bullets=["Describe returning home.", "Use two present perfect sentences.", "Explain one change.", "Say what home means now."],
        errors=["When I returned, everything has changed.", "I've been away since three years.", "I had expect everything...", "I've change a lot."],
        retrieval=["Have you lived away from home?", "What changes when you return?", "Do you feel nostalgic?", "Where do you belong?", "Can home change?"],
        warmup="What would surprise you if you returned home after years away?",
        task_input="I've been ... . When I returned, ... .",
        closing="Close: say one thing that still feels like home."
    ),
    L(
        id="big-game",
        title="Big game",
        duration=60,
        canDo="I can talk about a major sports event.",
        objectives=["describe a match and atmosphere", "use extreme adjectives and passives", "recommend a sports experience"],
        vocab=["sport", "final", "team", "fan", "stadium", "score", "athlete", "broadcast", "sponsor", "celebrate"],
        grammar=[("gradable-vs-extreme-adjectives", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/gradable-vs-extreme-adjectives.html"), ("passive-verbs-with-two-objects", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/passive-verbs-with-two-objects.html")],
        chunks=["It was absolutely ...", "The stadium was ...", "The match was won by ...", "It's more ... than ...", "The atmosphere was ...", "I'd recommend ..."],
        chunk_questions=["What was the score?", "Who won?", "What was the atmosphere like?", "Was it exciting?", "Would you recommend it?"],
        chunk_test=("Which sentence is passive?", ["The team won the final.", "The final was won by the home team.", "The team celebrated."]),
        pron_lines=["It was AB-so-lute-ly incredible.", "The STadium was packed.", "The match was WON by...", "The atMO-sphere was..."],
        pron_test=("Which word is strongest in 'The atmosphere was incredible'?", ["atmosphere", "incredible", "was"]),
        grammar_focus=[("en-b2-gradable-vs-extreme-adjectives", "The match was very exciting.\nThe atmosphere was absolutely incredible.\nThe stadium was completely full."), ("en-b2-passive-verbs-with-two-objects", "The final was won by the home team.\nFans were given free shirts.\nThe match was broadcast to millions.")],
        grammar_test=("Choose the correct sentence.", ["The final was won by the home team.", "The final was win by the home team.", "The final won by the home team."]),
        dialogue="A: Did you watch the big game?\nB: Yes, the final was won by the home team.\nA: What was the atmosphere like?\nB: Absolutely incredible. The stadium was completely full.\nA: Would you recommend going?\nB: Definitely. It's much better than watching on TV.",
        comp_tests=[("Who won?", ["The home team", "The away team", "Nobody"]), ("How was the atmosphere?", ["Absolutely incredible", "Quite boring", "Empty"])],
        task_bullets=["Describe a major sports event.", "Use two extreme adjectives.", "Use one passive sentence.", "Recommend the experience."],
        errors=["The final was win by...", "The atmosphere was absolutely good.", "It's more better than TV.", "Fans was given shirts."],
        retrieval=["Do you watch sports?", "What is the biggest sports event in your country?", "Have you been to a stadium?", "Is sport better live or on TV?", "Who is your favourite athlete?"],
        warmup="What is the biggest sports event you have watched?",
        task_input="It was absolutely ... . The match was won by ... .",
        closing="Close: say one sport you would watch live."
    ),
    L(
        id="final-exam-b2",
        title="Final exam",
        duration=60,
        canDo="I can practise a B2 final spoken exam.",
        objectives=["structure a long turn", "argue, evaluate and compare", "conclude and handle questions"],
        vocab=["exam", "argue", "evaluate", "compare", "example", "structure", "fluency", "accuracy", "conclude", "check"],
        grammar=[("master-review-and-examination", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/master-review-and-examination.html")],
        chunks=["I'd like to discuss ...", "The main argument is ...", "For example, ...", "On the other hand, ...", "To conclude, ...", "Could you clarify ...?"],
        chunk_questions=["What is your main argument?", "Can you give an example?", "What is the counter-argument?", "How do you evaluate it?", "Can you conclude?"],
        chunk_test=("Which phrase introduces a counter-argument?", ["For example...", "On the other hand...", "To conclude..." ]),
        pron_lines=["I'd like to disCUSS...", "The MAIN argument is...", "ON the other hand...", "To conCLUDE..."],
        pron_test=("Which word is strongest in 'The main argument is cost'?", ["main", "argument", "cost"]),
        grammar_focus=[("en-b2-master-review-and-examination", "I'd like to discuss remote work.\nThe main argument is flexibility.\nFor example, employees save time.\nOn the other hand, teamwork can suffer.\nTo conclude, a hybrid model works best.")],
        grammar_test=("Choose the best exam answer.", ["Yes.", "The main argument is flexibility, but teamwork can suffer. To conclude, hybrid work works best.", "I don't know."]),
        dialogue="Examiner: Discuss the advantages and disadvantages of remote work.\nCandidate: The main argument is flexibility. For example, employees save commuting time.\nExaminer: And the disadvantages?\nCandidate: On the other hand, teamwork can suffer. To conclude, a hybrid model works best.",
        comp_tests=[("What is the main advantage?", ["Flexibility", "Higher salary", "Longer hours"]), ("What is the conclusion?", ["Hybrid work works best", "Remote work is perfect", "Office work is best"])],
        task_bullets=["Complete a full mock exam.", "Present a balanced argument.", "Give two examples.", "Conclude clearly."],
        errors=["The main argument are...", "On other hand...", "To conclude, ...", "Could you clarify?"],
        retrieval=["How do you structure a long answer?", "How do you give examples?", "How do you present a counter-argument?", "How do you conclude?", "What makes a B2 answer strong?"],
        warmup="What topic would you choose for a B2 exam?",
        task_input="The main argument is ... . On the other hand, ... .",
        closing="Close: say one phrase for concluding an exam answer."
    ),
    L(
        id="alternative-exam-spoken-jsl",
        title="Alternative exam (Spoken + JSL)",
        duration=60,
        canDo="I can practise an alternative B2 spoken exam.",
        objectives=["compare and evaluate two options", "structure a balanced answer", "use exam repair phrases"],
        vocab=["exam", "discuss", "argue", "compare", "evaluate", "example", "structure", "fluency", "accuracy", "conclude"],
        grammar=[("master-review-and-examination", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/master-review-and-examination.html")],
        chunks=["I'd like to compare ...", "One advantage is ...", "However, ...", "In my view, ...", "To sum up, ...", "Thank you."],
        chunk_questions=["What are the two options?", "What is the main advantage?", "What is the drawback?", "Which do you prefer?", "Can you summarise?"],
        chunk_test=("Which phrase compares two options?", ["I'd like to compare...", "Thank you.", "I agree."]),
        pron_lines=["I'd like to comPARE...", "One adVAN-tage is...", "HowEV-er...", "To SUM up..."],
        pron_test=("Which word is strongest in 'One advantage is flexibility'?", ["advantage", "flexibility", "one"]),
        grammar_focus=[("en-b2-master-review-and-examination", "I'd like to compare living in a city and living in the countryside.\nOne advantage of the city is convenience.\nHowever, the countryside is quieter.\nIn my view, it depends on lifestyle.")],
        grammar_test=("Choose the best exam answer.", ["City good.", "One advantage of the city is convenience; however, the countryside is quieter.", "I don't know."]),
        dialogue="Examiner: Compare living in a city and living in the countryside.\nCandidate: One advantage of the city is convenience. However, the countryside is quieter and cheaper.\nExaminer: Which do you prefer?\nCandidate: In my view, the city suits young people, but families may prefer the countryside.\nExaminer: Thank you.",
        comp_tests=[("What is the city advantage?", ["Convenience", "Quiet", "Cheap"]), ("Who may prefer the countryside?", ["Families", "Young people", "Students"])],
        task_bullets=["Compare two options.", "Give one advantage and one drawback.", "State your view.", "Summarise clearly."],
        errors=["One advantage are...", "However, ...", "In my view...", "To sum up..."],
        retrieval=["How do you compare two options?", "How do you evaluate?", "How do you give a balanced view?", "How do you summarise?", "What if you don't understand?"],
        warmup="What two options would you compare in an exam?",
        task_input="One advantage is ... . However, ... .",
        closing="Close: say one phrase for summarising."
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
