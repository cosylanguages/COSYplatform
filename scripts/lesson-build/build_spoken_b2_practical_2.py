#!/usr/bin/env python3
"""Build B2 practical English lessons 12-22: money, civic life, negotiation and stories."""
import importlib.util
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "lessons" / "spoken-en-b2"
UNIT = "B2 Spoken English. Money, Civic Life & Stories"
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
        id="what-do-you-do-with-money",
        title="What do you do with your money?",
        duration=60,
        canDo="I can discuss personal finance choices.",
        objectives=["talk about income, saving and spending", "use mixed conditionals and passives", "explain financial priorities"],
        vocab=["income", "save", "invest", "spend", "budget", "debt", "priority", "risk", "wealth", "habit"],
        grammar=[("mixed-conditionals", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/mixed-conditionals.html"), ("passive-verbs-with-two-objects", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/passive-verbs-with-two-objects.html")],
        chunks=["I spend ... on ...", "I save ...", "If I ..., I'd ...", "I've been ...", "My priority is ...", "I'd rather ..."],
        chunk_questions=["What do you spend most on?", "How much do you save?", "Do you invest?", "What is your priority?", "Would you take a risk?"],
        chunk_test=("Which phrase describes a priority?", ["I earn money.", "My priority is paying off debt.", "I have a bank account."]),
        pron_lines=["I spend too much on EAT-ing out.", "I SAVE ten percent.", "My priOR-i-ty is...", "I'd RATH-er..."],
        pron_test=("Which word is strongest in 'My priority is paying off debt'?", ["priority", "debt", "paying"]),
        grammar_focus=[("en-b2-mixed-conditionals", "If I had saved earlier, I'd be debt-free now.\nIf I were better with money, I wouldn't have borrowed so much.\nIf I had invested, I'd have more savings."), ("en-b2-passive-verbs-with-two-objects", "I was offered a loan.\nI was given good advice.\nThe money was sent to me.")],
        grammar_test=("Choose the correct sentence.", ["If I had saved earlier, I would be debt-free now.", "If I saved earlier, I would have been debt-free now.", "If I had saved earlier, I will be debt-free now."]),
        dialogue="A: What do you do with your money?\nB: I spend a lot on rent, but I save ten percent every month.\nA: Do you invest?\nB: Not yet. If I had started earlier, I'd have more savings now.\nA: What's your priority?\nB: Paying off my credit card.",
        comp_tests=[("What does B save?", ["Ten percent", "Half", "Nothing"]), ("What is B's priority?", ["Paying off credit card", "Buying a car", "Investing"])],
        task_bullets=["Discuss income, spending and saving.", "Use one mixed conditional.", "Explain one financial priority.", "Give one money habit."],
        errors=["If I had saved, I will be debt-free.", "I spend too much in rent.", "My priority are...", "I was gave advice."],
        retrieval=["Do you follow a budget?", "Do you save or spend?", "Would you invest?", "Is debt a problem?", "What is a good money habit?"],
        warmup="What do you do with your money each month?",
        task_input="I spend ... on ... . If I ... , I'd ... .",
        closing="Close: say one money habit you want."
    ),
    L(
        id="we-the-people",
        title="We the people...",
        duration=60,
        canDo="I can discuss civic participation.",
        objectives=["discuss rights and duties", "use passives and modals", "debate participation"],
        vocab=["democracy", "vote", "citizen", "rights", "constitution", "election", "participation", "law", "responsibility", "debate"],
        grammar=[("passive-verbs-with-two-objects", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/passive-verbs-with-two-objects.html"), ("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html")],
        chunks=["Citizens are expected to ...", "You have the right to ...", "Voting is ...", "It is protected by ...", "People should ...", "The law requires ..."],
        chunk_questions=["What rights do citizens have?", "Should voting be compulsory?", "What duties matter?", "How can people participate?", "Is democracy under pressure?"],
        chunk_test=("Which sentence describes a right?", ["You must pay tax.", "You have the right to vote.", "You should vote."]),
        pron_lines=["Citizens are exPECT-ed to vote.", "You have the RIGHT to...", "It is proTECT-ed by law.", "The LAW requires..."],
        pron_test=("Which word is strongest in 'You have the right to vote'?", ["right", "vote", "have"]),
        grammar_focus=[("en-b2-passive-verbs-with-two-objects", "Citizens are given rights.\nVoters are sent information.\nThe law was explained to us."), ("en-b2-permission-obligation-and-prohibition", "You're allowed to protest peacefully.\nYou have to register to vote.\nYou mustn't discriminate.")],
        grammar_test=("Choose the correct sentence.", ["Citizens are give rights.", "Citizens are given rights.", "Citizens given are rights."]),
        dialogue="A: What rights do citizens have?\nB: They have the right to vote and to protest peacefully.\nA: Should voting be compulsory?\nB: I don't think so. People should be encouraged, not forced.\nA: What duties matter?\nB: Paying tax and respecting others' rights.",
        comp_tests=[("What right does B mention?", ["Voting and peaceful protest", "Free travel", "Free housing"]), ("What does B think about compulsory voting?", ["It shouldn't be compulsory", "It should be compulsory", "It is illegal"])],
        task_bullets=["Discuss three rights and duties.", "Use two passive sentences.", "Debate one civic issue.", "Give your own view."],
        errors=["Citizens are give rights.", "You have right to vote.", "Voting should to be compulsory.", "The law require..."],
        retrieval=["Do you vote?", "What rights are important?", "Should voting be compulsory?", "How can citizens participate?", "What duties do you have?"],
        warmup="What does good citizenship mean?",
        task_input="Citizens are ... . You have the right to ... .",
        closing="Close: say one right you value."
    ),
    L(
        id="professional-haggling",
        title="Professional haggling",
        duration=60,
        canDo="I can negotiate a professional deal.",
        objectives=["make and respond to offers", "use conditionals and modal negotiation language", "close a deal"],
        vocab=["negotiate", "price", "discount", "offer", "counter-offer", "value", "contract", "concession", "deal", "close"],
        grammar=[("mixed-conditionals", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/mixed-conditionals.html"), ("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html")],
        chunks=["I'd like to propose ...", "If you ..., we'll ...", "That's a bit high.", "Could you offer ...?", "Let's meet in the middle.", "We have a deal."],
        chunk_questions=["What is your offer?", "Can you lower the price?", "What is included?", "What concession can you make?", "Can we agree today?"],
        chunk_test=("Which phrase makes a counter-offer?", ["The price is high.", "Could you do it for less?", "I like the product."]),
        pron_lines=["I'd like to proPOSE...", "If you LOW-er the price...", "That's a bit HIGH.", "Let's meet in the MID-dle."],
        pron_test=("Which word is strongest in 'That's a bit high'?", ["high", "bit", "that's"]),
        grammar_focus=[("en-b2-mixed-conditionals", "If you reduced the price, we'd sign today.\nIf we had more budget, we'd order more.\nIf you had told me earlier, I could have offered a discount."), ("en-b2-permission-obligation-and-prohibition", "We can offer a five percent discount.\nYou must confirm by Friday.\nWe're not allowed to go below cost.")],
        grammar_test=("Choose the correct sentence.", ["If you reduced the price, we will sign.", "If you reduced the price, we would sign.", "If you would reduce the price, we signed."]),
        dialogue="A: I'd like to order fifty units. What price can you offer?\nB: Twenty pounds each.\nA: That's a bit high. If you reduced it to eighteen, we'd sign today.\nB: I can do nineteen if you pay within seven days.\nA: Agreed. We have a deal.",
        comp_tests=[("How many units?", ["Fifty", "Twenty", "Eighteen"]), ("What is the agreed price?", ["Nineteen pounds", "Twenty pounds", "Eighteen pounds"])],
        task_bullets=["Negotiate a professional deal.", "Make an offer and counter-offer.", "Use two conditionals.", "Close the deal."],
        errors=["If you reduce, we will signed.", "Could you to lower?", "That's bit high.", "We have deal."],
        retrieval=["Do you enjoy negotiating?", "How do you ask for a discount?", "What is a fair concession?", "When should you walk away?", "How do you close a deal?"],
        warmup="What is the best way to negotiate a price?",
        task_input="If you ... , we'd ... . Could you ...?",
        closing="Close: say one phrase for closing a deal."
    ),
    L(
        id="my-dinner-smells-off",
        title="My dinner smells off...",
        duration=60,
        canDo="I can decide whether food is safe to eat.",
        objectives=["describe smell, taste and expiry", "use modals of deduction", "give food-safety advice"],
        vocab=["smell", "off", "fresh", "spoil", "food safety", "expiry", "taste", "throw away", "poison", "caution"],
        grammar=[("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html")],
        chunks=["It smells off.", "It might be ...", "You should ...", "It can't be ...", "I'd throw it away.", "Better safe than sorry."],
        chunk_questions=["Does it smell off?", "What is the expiry date?", "How was it stored?", "Is it safe to eat?", "What should we do?"],
        chunk_test=("Which sentence makes a deduction?", ["It smells bad.", "It might be spoiled.", "I bought it yesterday."]),
        pron_lines=["It SMELLS off.", "It MIGHT be spoiled.", "You SHOULD throw it away.", "BET-ter safe than sorry."],
        pron_test=("Which word is strongest in 'It might be spoiled'?", ["might", "spoiled", "be"]),
        grammar_focus=[("en-b2-permission-obligation-and-prohibition", "You shouldn't eat it if it smells off.\nYou must keep it in the fridge.\nYou're allowed to freeze it before the expiry date.")],
        grammar_test=("Choose the correct sentence.", ["You shouldn't to eat it.", "You shouldn't eat it.", "You don't should eat it."]),
        dialogue="A: My dinner smells off. Should I eat it?\nB: No, you shouldn't. It might be spoiled.\nA: But the expiry date is tomorrow.\nB: It can't be fresh if it smells bad. I'd throw it away.\nA: You're right. Better safe than sorry.",
        comp_tests=[("What is wrong with the dinner?", ["It smells off", "It is cold", "It is too spicy"]), ("What does B advise?", ["Throw it away", "Eat it quickly", "Add sauce"])],
        task_bullets=["Describe a food-safety problem.", "Use two modals of deduction.", "Give three safety rules.", "Decide what to do."],
        errors=["It might spoiled.", "You should to throw it.", "It can't be spoil.", "Better safe than sorry."],
        retrieval=["Have you ever had food poisoning?", "How do you check food safety?", "Do you trust expiry dates?", "What do you do with leftovers?", "How do you store food?"],
        warmup="What do you do if food smells strange?",
        task_input="It smells ... . It might ... .",
        closing="Close: say one food-safety rule."
    ),
    L(
        id="biohacking-training",
        title="Biohacking training",
        duration=60,
        canDo="I can evaluate a biohacking routine.",
        objectives=["discuss sleep, recovery and supplements", "use conditionals and modals", "evaluate evidence and risk"],
        vocab=["biohacking", "training", "sleep", "recovery", "supplement", "data", "tracking", "risk", "optimize", "evidence"],
        grammar=[("mixed-conditionals", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/mixed-conditionals.html"), ("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html")],
        chunks=["I've been tracking ...", "It might ...", "If I ..., I'd ...", "The evidence is ...", "You should ...", "I'd rather ..."],
        chunk_questions=["What does the routine include?", "How is progress tracked?", "Is there evidence?", "What are the risks?", "Would you try it?"],
        chunk_test=("Which phrase evaluates evidence?", ["I sleep eight hours.", "The evidence is limited.", "I take supplements."]),
        pron_lines=["I've been TRACK-ing my sleep.", "It MIGHT help.", "The EV-i-dence is limited.", "I'd RATH-er..."],
        pron_test=("Which word is strongest in 'The evidence is limited'?", ["evidence", "limited", "is"]),
        grammar_focus=[("en-b2-mixed-conditionals", "If I had tracked my sleep earlier, I'd have more energy now.\nIf the evidence were stronger, I'd try it.\nIf I had known the risks, I wouldn't have started."), ("en-b2-permission-obligation-and-prohibition", "You should consult a doctor.\nYou mustn't rely on supplements alone.\nYou're allowed to try small changes.")],
        grammar_test=("Choose the correct sentence.", ["If I had tracked my sleep, I would have more energy now.", "If I tracked my sleep, I would have had more energy now.", "If I had tracked my sleep, I will have more energy now."]),
        dialogue="A: What's your biohacking routine?\nB: I track my sleep and take vitamin D. I've been doing it for six months.\nA: Is there good evidence?\nB: For vitamin D, yes, but some supplements have limited evidence.\nA: Would you try more extreme methods?\nB: No. If the risks were higher, I'd avoid them.",
        comp_tests=[("What does B track?", ["Sleep", "Heart rate", "Steps"]), ("What does B say about some supplements?", ["Limited evidence", "Very strong evidence", "No risk"])],
        task_bullets=["Evaluate a biohacking routine.", "Use two conditionals.", "Discuss evidence and risk.", "Give one safe recommendation."],
        errors=["If I had tracked, I will have energy.", "The evidence are limited.", "You should to consult.", "I'd rather to avoid."],
        retrieval=["Do you track your health?", "Would you try biohacking?", "How much sleep do you need?", "Are supplements useful?", "How do you judge health advice?"],
        warmup="Would you try a biohacking routine?",
        task_input="I've been ... . If ... , I'd ... .",
        closing="Close: say one healthy habit backed by evidence."
    ),
    L(
        id="business-networking",
        title="Business networking",
        duration=60,
        canDo="I can network at a business event.",
        objectives=["introduce yourself and your work", "ask about others", "follow up after an event"],
        vocab=["network", "contact", "introduction", "pitch", "follow up", "event", "LinkedIn", "relationship", "opportunity", "referral"],
        grammar=[("wh-questions-in-the-past", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/wh-questions-in-the-past.html"), ("present-tenses-review", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/present-tenses-review.html")],
        chunks=["I don't think we've met.", "What do you do?", "I've been working ...", "Let's connect ...", "I'll follow up ...", "Do you know ...?"],
        chunk_questions=["What do you do?", "How long have you worked there?", "What brought you here?", "Who should I meet?", "Can we stay in touch?"],
        chunk_test=("Which phrase starts a networking conversation?", ["I don't think we've met.", "The event is busy.", "I am leaving."]),
        pron_lines=["I don't think we've MET.", "What do YOU do?", "I've been WORK-ing in...", "Let's conNECT..."],
        pron_test=("Which word is strongest in 'What do you do?'", ["What", "you", "do"]),
        grammar_focus=[("en-b1-wh-questions-in-the-past", "What did you think of the talk?\nHow did you hear about the event?\nWho did you meet?"), ("en-b2-present-tenses-review", "I've been working in marketing for five years.\nI'm currently looking for partners.\nI've just launched a new service.")],
        grammar_test=("Choose the correct sentence.", ["I've been working here since five years.", "I've been working here for five years.", "I work here since five years."]),
        dialogue="A: I don't think we've met. I'm Ana.\nB: Nice to meet you. What do you do?\nA: I've been working in marketing for five years. And you?\nB: I run a small design studio. Let's connect on LinkedIn.\nA: Great. I'll follow up tomorrow.",
        comp_tests=[("What does A do?", ["Marketing", "Design", "Sales"]), ("How will they stay in touch?", ["LinkedIn", "By phone", "By letter"])],
        task_bullets=["Introduce yourself at an event.", "Ask three questions.", "Give a short pitch.", "Agree on a follow-up."],
        errors=["I've been working since five years.", "What you do?", "Let's connect in LinkedIn.", "I'll follow up in tomorrow."],
        retrieval=["Do you enjoy networking?", "How do you introduce yourself?", "What makes a good pitch?", "How do you follow up?", "Is LinkedIn useful?"],
        warmup="What do you say when you meet someone at a business event?",
        task_input="I've been ... . What do you ...?",
        closing="Close: say one way to follow up after networking."
    ),
    L(
        id="thats-sad-indeed",
        title="That's sad indeed",
        duration=60,
        canDo="I can respond to someone's bad news.",
        objectives=["express sympathy and empathy", "offer support", "respond without giving unwanted advice"],
        vocab=["sympathy", "empathy", "loss", "support", "listen", "comfort", "tragedy", "respond", "feelings", "reassure"],
        grammar=[("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html"), ("reported-speech-statements", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/reported-speech-statements.html")],
        chunks=["I'm so sorry to hear ...", "That must be ...", "She said that ...", "Is there anything I can do?", "I'm here if ...", "Take your time."],
        chunk_questions=["What happened?", "How are you feeling?", "Is there anything I can do?", "Do you want to talk?", "Who is supporting you?"],
        chunk_test=("Which phrase expresses sympathy?", ["I'm so sorry to hear that.", "You should get over it.", "That happened."]),
        pron_lines=["I'm so SOR-ry to hear that.", "That must be HARD.", "Is there AN-y-thing I can do?", "Take your TIME."],
        pron_test=("Which word is strongest in 'That must be hard'?", ["must", "hard", "be"]),
        grammar_focus=[("en-b2-permission-obligation-and-prohibition", "You don't have to talk about it.\nYou should take your time.\nYou mustn't feel pressured to answer."), ("en-b1-reported-speech-statements", "She said that she had lost her job.\nHe told me that he was struggling.\nThey said they needed support.")],
        grammar_test=("Choose the correct sentence.", ["She said that she lost her job.", "She said that she had lost her job.", "She say that she had lost her job."]),
        dialogue="A: I have some bad news. I lost my job.\nB: I'm so sorry to hear that. That must be hard.\nA: I don't know what to do.\nB: Is there anything I can do? I'm here if you want to talk.\nA: Thank you. I just need some time.",
        comp_tests=[("What is the bad news?", ["A lost job", "A missed flight", "An illness"]), ("What does B offer?", ["Support and listening", "Money", "A new job"])],
        task_bullets=["Respond to bad news.", "Use two sympathy phrases.", "Offer one practical support.", "Report one thing someone said."],
        errors=["I'm sorry to hear.", "She said that she lost her job.", "You should to move on.", "Is there anything I can do?"],
        retrieval=["How do you respond to bad news?", "What should you not say?", "How do you offer support?", "Is it OK to give advice?", "How do you listen well?"],
        warmup="What do you say when someone shares bad news?",
        task_input="I'm so sorry ... . Is there ...?",
        closing="Close: say one supportive phrase."
    ),
    L(
        id="bedtime-stories",
        title="Bedtime stories",
        duration=60,
        canDo="I can tell a bedtime story.",
        objectives=["create characters and plot", "use narrative tenses and voice", "end with a moral"],
        vocab=["story", "bedtime", "character", "plot", "moral", "imagination", "calm", "routine", "voice", "ending"],
        grammar=[("narrative-tenses", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/narrative-tenses.html")],
        chunks=["Once upon a time, ...", "The character ...", "Suddenly, ...", "In the end, ...", "The moral is ...", "Goodnight ..."],
        chunk_questions=["Who is the character?", "Where does the story happen?", "What problem do they face?", "How does it end?", "What is the moral?"],
        chunk_test=("Which phrase opens a story?", ["Once upon a time...", "In the end...", "The moral is..."]),
        pron_lines=["ONCE upon a time...", "The CHAR-ac-ter...", "SUDDEN-ly...", "The MOR-al is..."],
        pron_test=("Which word is strongest in 'The moral is kindness'?", ["moral", "kindness", "is"]),
        grammar_focus=[("en-b2-narrative-tenses", "Once upon a time, a fox was walking through the forest.\nHe had lost his way.\nA bird helped him find the path.")],
        grammar_test=("Choose the correct sentence.", ["A fox was walking when he saw a bird.", "A fox walked when he was seeing a bird.", "A fox were walking when he saw a bird."]),
        dialogue="A: Tell me a bedtime story.\nB: Once upon a time, a little fox was walking through the forest. He had lost his way.\nA: What happened?\nB: A bird saw him and showed him the path home.\nA: What's the moral?\nB: Kindness helps everyone.",
        comp_tests=[("Who is the character?", ["A little fox", "A bird", "A child"]), ("What is the moral?", ["Kindness helps everyone", "Foxes are clever", "Forests are dark"])],
        task_bullets=["Tell a two-minute bedtime story.", "Use three narrative tenses.", "Include a problem and solution.", "End with a moral."],
        errors=["Once upon a time a fox walk.", "He had lose his way.", "A bird show him.", "The moral are..."],
        retrieval=["Did you hear bedtime stories?", "What stories did you like?", "What makes a good story?", "What is your favourite character?", "What moral matters to you?"],
        warmup="What bedtime story did you love as a child?",
        task_input="Once upon a time, ... . In the end, ... .",
        closing="Close: say one moral from a story you know."
    ),
    L(
        id="a-year-in-america",
        title="A year in America",
        duration=60,
        canDo="I can describe a year living abroad.",
        objectives=["describe long-term adaptation", "use present perfect and narrative tenses", "reflect on change"],
        vocab=["culture", "adapt", "homesick", "routine", "friendship", "travel", "change", "impression", "return", "experience"],
        grammar=[("present-tenses-review", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/present-tenses-review.html"), ("narrative-tenses", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/narrative-tenses.html")],
        chunks=["I've been ...", "When I arrived, ...", "I got used to ...", "What changed was ...", "I've made ...", "Looking back, ..."],
        chunk_questions=["Where did you live?", "How did you adapt?", "Were you homesick?", "What changed?", "What did you learn?"],
        chunk_test=("Which sentence describes a lasting change?", ["I arrived in September.", "I've become more independent.", "I was tired."]),
        pron_lines=["I've been LIV-ing abroad.", "When I arRIVED...", "I got USED to...", "LOOK-ing back..."],
        pron_test=("Which word is strongest in 'I've become more independent'?", ["become", "independent", "more"]),
        grammar_focus=[("en-b2-present-tenses-review", "I've lived in Chicago for a year.\nI've made close friends.\nI'm still learning the local expressions."), ("en-b2-narrative-tenses", "When I arrived, I had never lived alone.\nI was struggling at first, but I got used to it.")],
        grammar_test=("Choose the correct sentence.", ["I've lived here since a year.", "I've lived here for a year.", "I live here since a year."]),
        dialogue="A: Tell me about your year in America.\nB: I've lived in Chicago for a year. When I arrived, I had never lived alone.\nA: Were you homesick?\nB: At first, yes. I got used to the routine after a few months.\nA: What changed?\nB: I've become more independent.",
        comp_tests=[("Where did B live?", ["Chicago", "Boston", "New York"]), ("What changed?", ["B became more independent", "B moved home", "B changed jobs"])],
        task_bullets=["Describe a year abroad.", "Use two present perfect sentences.", "Explain one challenge.", "Reflect on one change."],
        errors=["I've lived here since a year.", "When I arrived, I never lived alone.", "I got used to live alone.", "I've became independent."],
        retrieval=["Would you live abroad for a year?", "What would be difficult?", "How do you make friends?", "What do you miss from home?", "How does travel change people?"],
        warmup="Would you spend a year living abroad?",
        task_input="I've ... . When I arrived, ... .",
        closing="Close: say one thing living abroad teaches."
    ),
    L(
        id="true-detective",
        title="True detective",
        duration=60,
        canDo="I can solve a detective case from clues.",
        objectives=["describe evidence and suspects", "use modals of deduction", "present a theory"],
        vocab=["detective", "evidence", "suspect", "motive", "alibi", "clue", "witness", "investigation", "crime", "solve"],
        grammar=[("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html")],
        chunks=["The evidence suggests ...", "He might have ...", "It can't be ...", "The motive was ...", "The alibi is ...", "I think the suspect ..."],
        chunk_questions=["What is the evidence?", "Who has an alibi?", "What was the motive?", "Who is the suspect?", "How do you solve it?"],
        chunk_test=("Which sentence makes a deduction about the past?", ["He was at home.", "He might have taken the key.", "He is a suspect."]),
        pron_lines=["The EV-i-dence suggests...", "He MIGHT have...", "It CAN'T be...", "The MO-tive was..."],
        pron_test=("Which word is strongest in 'He might have taken the key'?", ["might", "taken", "key"]),
        grammar_focus=[("en-b2-permission-obligation-and-prohibition", "The suspect must have had a key.\nIt can't have been the neighbour.\nThe witness might have seen something.")],
        grammar_test=("Choose the correct sentence.", ["He might have take the key.", "He might have taken the key.", "He might took the key."]),
        dialogue="A: Let's solve the case. The window was open, but nothing was broken.\nB: So the thief might have had a key.\nA: The neighbour says she saw a man in a blue coat.\nB: It can't be the gardener. He was away.\nA: Then the suspect must be the cousin.",
        comp_tests=[("How did the thief get in?", ["With a key", "By breaking the window", "Through the roof"]), ("Who is the suspect?", ["The cousin", "The gardener", "The neighbour"])],
        task_bullets=["Present three clues.", "Use two modals of deduction.", "Name a suspect and motive.", "Explain your solution."],
        errors=["He might have take it.", "It can't been him.", "The evidence suggest...", "The suspect must had a key."],
        retrieval=["Do you like detective stories?", "How do detectives use evidence?", "What makes a good alibi?", "Can you solve puzzles?", "What is a motive?"],
        warmup="What makes a good detective?",
        task_input="The evidence suggests ... . He might have ... .",
        closing="Close: say one clue that would solve a case."
    ),
    L(
        id="jury-duty",
        title="Jury duty",
        duration=60,
        canDo="I can discuss the role of a jury.",
        objectives=["explain trial roles and evidence", "use passives and modals", "discuss a verdict"],
        vocab=["jury", "trial", "evidence", "verdict", "guilty", "innocent", "court", "duty", "law", "deliberation"],
        grammar=[("passive-verbs-with-two-objects", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/passive-verbs-with-two-objects.html"), ("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html")],
        chunks=["The jury is ...", "The evidence was ...", "The verdict is ...", "You must ...", "It is decided by ...", "In my opinion, ..."],
        chunk_questions=["What is the jury's role?", "What evidence was presented?", "Must the jury agree?", "What is the verdict?", "Is the system fair?"],
        chunk_test=("Which sentence is passive?", ["The jury decides the verdict.", "The verdict is decided by the jury.", "The jury is twelve people."]),
        pron_lines=["The JU-ry is...", "The EV-i-dence was...", "The VER-dict is...", "It is deCID-ed by..."],
        pron_test=("Which word is strongest in 'The verdict is guilty'?", ["verdict", "guilty", "is"]),
        grammar_focus=[("en-b2-passive-verbs-with-two-objects", "The jury was shown the evidence.\nThe witness was asked questions.\nThe verdict was announced to the court."), ("en-b2-permission-obligation-and-prohibition", "Jurors must listen carefully.\nThey mustn't discuss the case outside court.\nThey have to reach a unanimous verdict.")],
        grammar_test=("Choose the correct sentence.", ["The jury was shown the evidence.", "The jury was show the evidence.", "The jury shown was the evidence."]),
        dialogue="A: What is the jury's role?\nB: They listen to the evidence and decide the verdict.\nA: Must they all agree?\nB: In many cases, yes. The verdict has to be unanimous.\nA: What happens if they can't agree?\nB: The judge may declare a mistrial.",
        comp_tests=[("What does the jury decide?", ["The verdict", "The sentence", "The law"]), ("What must jurors do?", ["Listen to the evidence", "Write the law", "Defend the accused"])],
        task_bullets=["Explain the jury's role.", "Use two passive sentences.", "Discuss one trial issue.", "Give your view on the system."],
        errors=["The jury was show the evidence.", "Jurors must to listen.", "The verdict are...", "It is decide by..."],
        retrieval=["Have you served on a jury?", "Is trial by jury fair?", "How should evidence be presented?", "Should verdicts be unanimous?", "What makes a fair trial?"],
        warmup="Would you like to serve on a jury?",
        task_input="The jury is ... . The evidence was ... .",
        closing="Close: say one quality a juror needs."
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
