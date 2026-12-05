#!/usr/bin/env python3
"""Build C1 practical English lessons 12-22: learning, technology and society."""
import importlib.util
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "lessons" / "spoken-en-c1"
UNIT = "C1 Spoken English. Learning, Technology & Society"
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
        id="language-learning-attitudes",
        title="Language learning attitudes",
        duration=65,
        canDo="I can debate different attitudes to language learning.",
        objectives=["compare learning methods and motivations", "use formal hedging and reported speech", "challenge assumptions about fluency"],
        vocab=["attitude", "motivation", "fluency", "immersion", "method", "accent", "identity", "error", "practice", "confidence"],
        grammar=[("formulaic-subjunctive-and-formal-hedging-structures", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/formulaic-subjunctive-and-formal-hedging-structures.html"), ("reported-speech-statements", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/reported-speech-statements.html")],
        chunks=["It's often said that ...", "Some learners believe ...", "I'd argue ...", "What matters is ...", "Were I to ...", "In my experience, ..."],
        chunk_questions=["What is the best way to learn?", "Does immersion work?", "Is accent important?", "What motivates learners?", "Can anyone become fluent?"],
        chunk_test=("Which phrase challenges an assumption?", ["I learn English.", "It's often said that adults can't learn languages, but I'd question that.", "Adults learn languages."]),
        pron_lines=["It's OF-ten said that...", "I'd AR-gue...", "What MAT-ters is...", "In my exPE-ri-ence..."],
        pron_test=("Which word is strongest in 'What matters is practice'?", ["matters", "practice", "what"]),
        grammar_focus=[("en-c1-formulaic-subjunctive-and-formal-hedging-structures", "It is often claimed that immersion is essential.\nWere learners to practise daily, progress would be faster.\nThere would appear to be no single best method."), ("en-b1-reported-speech-statements", "She said that she had learned through immersion.\nHe told me that grammar study helped him.\nThey said they felt shy about speaking.")],
        grammar_test=("Choose the correct sentence.", ["Were learners to practise daily, progress would be faster.", "If learners were practise daily, progress would be faster.", "Were learners practise daily, progress will be faster."]),
        dialogue="A: What's the best way to learn a language?\nB: It's often said that immersion is essential, but I'd argue motivation matters more.\nA: What about grammar?\nB: It helps, but learners need confidence. Were they to speak more, they'd improve faster.\nA: So practice is key?\nB: Yes, but meaningful practice.",
        comp_tests=[("What matters more than method for B?", ["Motivation", "Grammar", "Accent"]), ("What do learners need?", ["Confidence", "Perfect grammar", "A native accent"])],
        task_bullets=["Debate two learning attitudes.", "Use two hedging phrases.", "Report one learner's view.", "Give your own method."],
        errors=["Were learners to practised...", "She said that she has learned...", "What matter is...", "In my experience, ..."],
        retrieval=["How did you learn English?", "Is immersion necessary?", "Does accent matter?", "What motivates you?", "Can adults become fluent?"],
        warmup="What is the best way to learn a language?",
        task_input="It's often said that ... . I'd argue ... .",
        closing="Close: say one belief about learning you question."
    ),
    L(
        id="fluent-or-advanced",
        title="Being fluent or advanced?",
        duration=65,
        canDo="I can discuss what it means to be fluent or advanced.",
        objectives=["distinguish fluency and accuracy", "use comparatives and hedging", "assess language goals"],
        vocab=["fluency", "accuracy", "advanced", "proficiency", "register", "vocabulary", "idiom", "nuance", "assess", "goal"],
        grammar=[("adverbial-modifier-placement", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/adverbial-modifier-placement.html"), ("formulaic-subjunctive-and-formal-hedging-structures", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/formulaic-subjunctive-and-formal-hedging-structures.html")],
        chunks=["Fluency is ...", "Accuracy matters ...", "It's more ... than ...", "I'd describe myself as ...", "The distinction is ...", "What counts as ...?"],
        chunk_questions=["What does fluency mean?", "Is accuracy more important?", "Are you fluent or advanced?", "What is the difference?", "What is your goal?"],
        chunk_test=("Which sentence makes a distinction?", ["I speak English.", "Fluency is about flow; accuracy is about correctness.", "I am advanced."]),
        pron_lines=["FLU-en-cy is about flow.", "AcCU-ra-cy matters...", "It's MORE than...", "The disTINC-tion is..."],
        pron_test=("Which word is strongest in 'Fluency is about flow'?", ["fluency", "flow", "about"]),
        grammar_focus=[("en-c1-adverbial-modifier-placement", "Fluent speakers communicate effectively.\nAdvanced learners use language more precisely.\nThey can adapt register appropriately."), ("en-c1-formulaic-subjunctive-and-formal-hedging-structures", "It would be fair to say that fluency and accuracy overlap.\nWere fluency the only goal, nuance might be lost.\nThere is arguably no single definition.")],
        grammar_test=("Choose the correct sentence.", ["Fluency is about communicating effectively.", "Fluency is about communicate effectively.", "Fluency about is communicating effectively."]),
        dialogue="A: What does fluency mean to you?\nB: Communicating without too much hesitation. Accuracy is different.\nA: So an advanced learner can be less fluent?\nB: Yes. Advanced learners may know more nuance but speak more slowly.\nA: What's your goal?\nB: Balanced fluency and accuracy.",
        comp_tests=[("What is fluency about?", ["Communicating effectively", "Perfect grammar", "A native accent"]), ("What can advanced learners struggle with?", ["Speaking quickly", "Vocabulary", "Reading"])],
        task_bullets=["Define fluency and accuracy.", "Compare the two.", "Assess your own level.", "Set one language goal."],
        errors=["Fluency is about communicate.", "It's more important that accuracy.", "I'd describe myself as...", "The distinction are..."],
        retrieval=["Are you fluent?", "What is more important: fluency or accuracy?", "How do you assess progress?", "What register can you use?", "What is your next goal?"],
        warmup="What does being fluent mean to you?",
        task_input="Fluency is ... . Accuracy is ... .",
        closing="Close: say one language goal you have."
    ),
    L(
        id="lifelong-learning",
        title="Lifelong learning",
        duration=65,
        canDo="I can debate the value of lifelong learning.",
        objectives=["discuss reskilling and curiosity", "use modals and inverted conditionals", "debate career and fulfilment"],
        vocab=["lifelong", "learning", "reskill", "curiosity", "motivation", "course", "skill", "adapt", "career", "fulfilment"],
        grammar=[("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html"), ("inverted-conditionals-with-should-were-had", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/inverted-conditionals-with-should-were-had.html")],
        chunks=["You have to ...", "Should people ...?", "Were I to ...", "It's never too late ...", "I'd argue ...", "The benefit is ..."],
        chunk_questions=["Should learning continue after school?", "How do you reskill?", "What motivates lifelong learners?", "Is it ever too late?", "What are the benefits?"],
        chunk_test=("Which phrase gives strong advice?", ["I learn.", "You have to keep adapting.", "Learning is good."]),
        pron_lines=["You HAVE to keep learning.", "Were I to reSKILL...", "It's NEV-er too late.", "The BEN-e-fit is..."],
        pron_test=("Which word is strongest in 'It's never too late to learn'?", ["never", "late", "learn"]),
        grammar_focus=[("en-b2-permission-obligation-and-prohibition", "You have to update your skills.\nYou're allowed to study part-time.\nYou shouldn't stop learning after university."), ("en-c1-inverted-conditionals-with-should-were-had", "Were I to change careers, I'd take a course.\nShould you want to reskill, start small.\nHad I learned coding earlier, I'd have more options.")],
        grammar_test=("Choose the correct sentence.", ["Were I to change careers, I would take a course.", "If I were change careers, I would take a course.", "Were I change careers, I will take a course."]),
        dialogue="A: Is lifelong learning necessary?\nB: I'd argue yes. You have to adapt as jobs change.\nA: Isn't it too late for older workers?\nB: It's never too late. Were they to start with short courses, they'd build confidence.\nA: What's the benefit?\nB: Better careers and fulfilment.",
        comp_tests=[("Why is lifelong learning necessary?", ["Jobs change", "School is free", "It is fashionable"]), ("How should older workers start?", ["With short courses", "With a degree", "By retiring"])],
        task_bullets=["Debate lifelong learning.", "Use one inverted conditional.", "Give two benefits.", "Name one way to reskill."],
        errors=["Were I to changed...", "You have to adapting.", "It's never too late for learn.", "The benefit are..."],
        retrieval=["Do you learn new things?", "Is reskilling important?", "What course would you take?", "Is age a barrier?", "What motivates you?"],
        warmup="What have you learned recently?",
        task_input="Were I to ... , I'd ... .",
        closing="Close: say one skill you want to learn."
    ),
    L(
        id="soft-skills-c1",
        title="Soft skills",
        duration=65,
        canDo="I can debate the value of soft skills.",
        objectives=["discuss leadership and empathy", "use formal hedging and modals", "rank skills for employability"],
        vocab=["soft skills", "leadership", "empathy", "adaptability", "communication", "negotiation", "resilience", "feedback", "culture", "employability"],
        grammar=[("formulaic-subjunctive-and-formal-hedging-structures", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/formulaic-subjunctive-and-formal-hedging-structures.html"), ("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html")],
        chunks=["It's arguably ...", "Employers value ...", "You should ...", "What matters most is ...", "I'd say ...", "It can't be ..."],
        chunk_questions=["Which soft skill matters most?", "Can soft skills be taught?", "What do employers value?", "How do you show empathy?", "What should schools teach?"],
        chunk_test=("Which phrase ranks a skill?", ["I have soft skills.", "What matters most is empathy.", "Soft skills are useful."]),
        pron_lines=["It's AR-gu-a-bly essential.", "Employers VAL-ue...", "What MAT-ters most is...", "I'd SAY..."],
        pron_test=("Which word is strongest in 'What matters most is empathy'?", ["most", "empathy", "matters"]),
        grammar_focus=[("en-c1-formulaic-subjunctive-and-formal-hedging-structures", "It is arguably the case that soft skills are undervalued.\nWere schools to teach empathy, workplaces would improve.\nThere would appear to be a gap between education and employment."), ("en-b2-permission-obligation-and-prohibition", "Employees should give constructive feedback.\nManagers mustn't ignore conflict.\nYou're allowed to disagree respectfully.")],
        grammar_test=("Choose the correct sentence.", ["Were schools to teach empathy, workplaces would improve.", "If schools were teach empathy, workplaces would improve.", "Were schools teach empathy, workplaces will improve."]),
        dialogue="A: Which soft skill matters most?\nB: I'd say empathy. It's arguably the foundation of leadership.\nA: Can it be taught?\nB: Were schools to teach it, workplaces would improve.\nA: What should employers do?\nB: Give feedback and model good behaviour.",
        comp_tests=[("Which skill does B rank first?", ["Empathy", "Negotiation", "Resilience"]), ("What should employers do?", ["Give feedback", "Ignore conflict", "Hire only experts"])],
        task_bullets=["Rank five soft skills.", "Justify your top choice.", "Use two hedging phrases.", "Suggest one way to teach them."],
        errors=["Were schools to taught...", "What matter most is...", "Employers values...", "It's arguably that..."],
        retrieval=["Which soft skill is most important?", "Can empathy be taught?", "What do employers want?", "How do you give feedback?", "What should schools change?"],
        warmup="Which soft skill is most valuable?",
        task_input="It's arguably ... . What matters most is ... .",
        closing="Close: say one soft skill you want to develop."
    ),
    L(
        id="road-so-far-1",
        title="The road so far",
        duration=65,
        canDo="I can reflect on my learning journey so far.",
        objectives=["narrate learning milestones", "use perfect aspect and narrative tenses", "set future goals"],
        vocab=["journey", "milestone", "progress", "challenge", "achievement", "reflect", "goal", "change", "lesson", "future"],
        grammar=[("narrative-tenses", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/narrative-tenses.html"), ("present-perfect-simple-vs-continuous", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/present-perfect-simple-vs-continuous.html")],
        chunks=["I started ...", "I've been ...", "The biggest challenge was ...", "What I've learned is ...", "Looking back, ...", "Next, I want to ..."],
        chunk_questions=["When did you start?", "What has changed?", "What was the biggest challenge?", "What have you learned?", "What is next?"],
        chunk_test=("Which sentence describes a learning journey?", ["I study English.", "I've been learning for two years, and I've reached C1.", "I will study."]),
        pron_lines=["I STAR-ted two years ago.", "I've been LEARN-ing...", "The biggest CHAL-lenge was...", "LOOK-ing back..."],
        pron_test=("Which word is strongest in 'The biggest challenge was speaking'?", ["biggest", "challenge", "speaking"]),
        grammar_focus=[("en-b2-narrative-tenses", "I started with short lessons.\nI was struggling with listening when I began.\nI had never spoken to a native speaker before."), ("en-b1-present-perfect-simple-vs-continuous", "I've been learning for two years.\nI've completed three courses.\nI've improved a lot.")],
        grammar_test=("Choose the correct sentence.", ["I've been learning English for two years.", "I've been learning English since two years.", "I learn English for two years."]),
        dialogue="A: Tell me about your learning journey.\nB: I started two years ago. I'd never spoken to a native speaker before.\nA: What was the biggest challenge?\nB: Listening. I've been practising with podcasts.\nA: What's next?\nB: I want to take the C1 exam.",
        comp_tests=[("How long has B been learning?", ["Two years", "One year", "Ten years"]), ("What is B's next goal?", ["The C1 exam", "A new job", "A holiday"])],
        task_bullets=["Describe your learning journey.", "Use three narrative or perfect forms.", "Name one challenge.", "Set one next goal."],
        errors=["I've been learning since two years.", "I had never spoke...", "The biggest challenge were...", "Next, I want take..."],
        retrieval=["When did you start learning?", "What has changed?", "What was hardest?", "What are you proud of?", "What is your next goal?"],
        warmup="What has your learning journey been like?",
        task_input="I started ... . I've been ... .",
        closing="Close: say one milestone you are proud of."
    ),
    L(
        id="technophobes-vs-technophiles",
        title="Technophobes vs technophiles",
        duration=65,
        canDo="I can debate technophobe and technophile attitudes.",
        objectives=["compare attitudes to technology", "use inverted conditionals and concession", "discuss dependence and privacy"],
        vocab=["technophobe", "technophile", "adoption", "risk", "convenience", "privacy", "dependence", "innovation", "anxiety", "balance"],
        grammar=[("inverted-conditionals-with-should-were-had", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/inverted-conditionals-with-should-were-had.html"), ("adverbial-clauses-of-concession-and-proportion", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/adverbial-clauses-of-concession-and-proportion.html")],
        chunks=["Were I to ...", "Although ...", "The more ..., the more ...", "I'd argue ...", "It depends on ...", "On balance, ..."],
        chunk_questions=["Are you a technophobe or technophile?", "What are the risks?", "Does technology make life better?", "How dependent are we?", "Where is the balance?"],
        chunk_test=("Which sentence uses concession?", ["Technology is useful.", "Although technology is useful, it can create dependence.", "I use technology."]),
        pron_lines=["Were I to TRUST it...", "AL-though...", "The MORE we use it, the more we depend...", "On BAL-ance..."],
        pron_test=("Which word is strongest in 'The more we use it, the more we depend on it'?", ["more", "depend", "use"]),
        grammar_focus=[("en-c1-inverted-conditionals-with-should-were-had", "Were I to give up my phone, I'd feel lost.\nShould companies collect more data, privacy would suffer.\nHad I learned to code earlier, I'd feel more confident."), ("en-c1-adverbial-clauses-of-concession-and-proportion", "Although technology brings convenience, it can create anxiety.\nThe more we automate, the more we depend on systems.\nTo the extent that it helps, it is worth adopting.")],
        grammar_test=("Choose the correct sentence.", ["Were I to give up my phone, I would feel lost.", "If I were give up my phone, I would feel lost.", "Were I give up my phone, I will feel lost."]),
        dialogue="A: Are you a technophobe or a technophile?\nB: Somewhere in between. Although I love the convenience, I worry about dependence.\nA: Would you give up your phone?\nB: Were I to give it up, I'd feel lost.\nA: So what's the balance?\nB: Use technology deliberately, not automatically.",
        comp_tests=[("What does B worry about?", ["Dependence", "Speed", "Cost"]), ("What does B recommend?", ["Deliberate use", "No technology", "More apps"])],
        task_bullets=["Debate two technology attitudes.", "Use one inverted conditional.", "Give one risk and one benefit.", "State your own balance."],
        errors=["Were I to gave up...", "Although technology is useful, but...", "The more we use, the more we depends...", "On balance, I..."],
        retrieval=["Do you depend on technology?", "What are the risks?", "Is privacy possible?", "What technology could you give up?", "How do you find balance?"],
        warmup="Are you more technophobe or technophile?",
        task_input="Were I to ... , I'd ... . Although ... , ... .",
        closing="Close: say one technology you could live without."
    ),
    L(
        id="mad-science",
        title="Mad science",
        duration=65,
        canDo="I can debate the ethical limits of science.",
        objectives=["discuss scientific risk and regulation", "use modals of speculation and obligation", "argue where to draw ethical lines"],
        vocab=["science", "experiment", "ethics", "funding", "risk", "breakthrough", "regulation", "evidence", "curiosity", "consequence"],
        grammar=[("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html")],
        chunks=["It might be ...", "Scientists should ...", "We mustn't ...", "The risk is ...", "It could lead to ...", "Where should we draw the line?"],
        chunk_questions=["Should science have limits?", "Who decides?", "What are the risks?", "Could it lead to harm?", "Where do we draw the line?"],
        chunk_test=("Which sentence speculates?", ["Science is regulated.", "It might lead to unforeseen consequences.", "Scientists work."]),
        pron_lines=["It MIGHT lead to...", "Scientists SHOULD...", "We MUST-n't ignore...", "Where do we DRAW the line?"],
        pron_test=("Which word is strongest in 'We mustn't ignore the risks'?", ["mustn't", "ignore", "risks"]),
        grammar_focus=[("en-b2-permission-obligation-and-prohibition", "Scientists must follow ethical guidelines.\nThey shouldn't conduct dangerous experiments without oversight.\nWe have to balance curiosity with responsibility.")],
        grammar_test=("Choose the correct sentence.", ["Scientists must follow ethical guidelines.", "Scientists must to follow ethical guidelines.", "Scientists must following ethical guidelines."]),
        dialogue="A: Should science have ethical limits?\nB: Yes. It might lead to unforeseen consequences.\nA: But limits can block breakthroughs.\nB: True. Scientists should be free to explore, but not without oversight.\nA: Where do we draw the line?\nB: Where the risk to people outweighs the benefit.",
        comp_tests=[("What is the concern?", ["Unforeseen consequences", "Funding", "Speed"]), ("What should scientists have?", ["Oversight", "No rules", "Unlimited funding"])],
        task_bullets=["Debate the limits of science.", "Use two modal sentences.", "Give one risk and one benefit.", "Propose one ethical rule."],
        errors=["Scientists must to follow...", "It might leads to...", "We mustn't to ignore...", "Where we draw the line?"],
        retrieval=["Should science be regulated?", "What experiments are unethical?", "Who should decide?", "Can curiosity be dangerous?", "What breakthrough would you support?"],
        warmup="Should there be limits on scientific research?",
        task_input="It might ... . Scientists should ... .",
        closing="Close: say one ethical rule for science."
    ),
    L(
        id="contradictions-of-tolerance",
        title="Contradictions of tolerance",
        duration=65,
        canDo="I can debate the paradox of tolerance.",
        objectives=["discuss tolerance and its limits", "use concessive clauses", "give a nuanced argument"],
        vocab=["tolerance", "paradox", "contradiction", "principle", "limit", "pluralism", "freedom", "coexist", "values", "debate"],
        grammar=[("adverbial-clauses-of-concession-and-proportion", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/adverbial-clauses-of-concession-and-proportion.html")],
        chunks=["Although tolerance ...", "The paradox is ...", "If we tolerate ..., ...", "It's important to ...", "There's a limit to ...", "I'd argue ..."],
        chunk_questions=["Should tolerance be unlimited?", "Can we tolerate intolerance?", "Where is the limit?", "What is the paradox?", "How do we protect pluralism?"],
        chunk_test=("Which sentence presents a paradox?", ["Tolerance is good.", "If tolerance is unlimited, it can destroy itself.", "We should be tolerant."]),
        pron_lines=["AL-though tolerance...", "The PAR-a-dox is...", "There's a LIM-it to...", "I'd AR-gue..."],
        pron_test=("Which word is strongest in 'There's a limit to tolerance'?", ["limit", "tolerance", "there's"]),
        grammar_focus=[("en-c1-adverbial-clauses-of-concession-and-proportion", "Although tolerance is essential, it cannot be unlimited.\nTo the extent that a group promotes harm, tolerance must stop.\nWhile free speech matters, it has boundaries.")],
        grammar_test=("Choose the correct sentence.", ["Although tolerance is essential, it cannot be unlimited.", "Although tolerance is essential, but it cannot be unlimited.", "Although tolerance is essential, it can't unlimited."]),
        dialogue="A: Should we tolerate intolerant views?\nB: Although tolerance is essential, it can't be unlimited.\nA: Isn't that a contradiction?\nB: It's a paradox. If we tolerate everything, intolerance can destroy tolerance.\nA: So where is the limit?\nB: Where a group promotes harm.",
        comp_tests=[("What is the paradox?", ["Unlimited tolerance can destroy tolerance", "Tolerance is easy", "Free speech is unlimited"]), ("Where does tolerance stop?", ["Where a group promotes harm", "At disagreement", "At criticism"])],
        task_bullets=["Debate the paradox of tolerance.", "Use two concessive clauses.", "Define one limit.", "Give a nuanced conclusion."],
        errors=["Although tolerance is essential, but...", "There's a limit of tolerance.", "If we tolerate everything, intolerance destroy...", "I'd argue that..."],
        retrieval=["Should tolerance have limits?", "Can you tolerate intolerance?", "What is free speech?", "How do we protect pluralism?", "Where do you draw the line?"],
        warmup="Should tolerance have limits?",
        task_input="Although ... , ... . There's a limit to ... .",
        closing="Close: say one principle you would not compromise."
    ),
    L(
        id="political-correctness",
        title="Political correctness",
        duration=65,
        canDo="I can debate political correctness and free speech.",
        objectives=["discuss language, offence and sensitivity", "use formal hedging and concession", "balance respect and free expression"],
        vocab=["political correctness", "language", "offence", "free speech", "sensitivity", "euphemism", "debate", "norm", "respect", "censorship"],
        grammar=[("formulaic-subjunctive-and-formal-hedging-structures", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/formulaic-subjunctive-and-formal-hedging-structures.html"), ("adverbial-clauses-of-concession-and-proportion", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/adverbial-clauses-of-concession-and-proportion.html")],
        chunks=["It's often claimed ...", "Although ...", "I'd say ...", "The intention is ...", "It can ...", "We need to balance ..."],
        chunk_questions=["Is political correctness necessary?", "Does it limit free speech?", "What is the intention?", "Can language cause harm?", "Where is the balance?"],
        chunk_test=("Which phrase hedges a claim?", ["Political correctness is bad.", "It's often claimed that political correctness limits debate.", "I dislike it."]),
        pron_lines=["It's OF-ten claimed...", "AL-though...", "The inTEN-tion is...", "We need to BAL-ance..."],
        pron_test=("Which word is strongest in 'The intention is to show respect'?", ["intention", "respect", "show"]),
        grammar_focus=[("en-c1-formulaic-subjunctive-and-formal-hedging-structures", "It is often claimed that political correctness stifles debate.\nWere language to be more inclusive, some would feel safer.\nThere would appear to be a tension between respect and free speech."), ("en-c1-adverbial-clauses-of-concession-and-proportion", "Although sensitivity matters, censorship can go too far.\nTo the extent that language causes harm, norms may need to change.\nWhile free speech is vital, it carries responsibilities.")],
        grammar_test=("Choose the correct sentence.", ["Although sensitivity matters, censorship can go too far.", "Although sensitivity matters, but censorship can go too far.", "Although sensitivity matters, censorship can goes too far."]),
        dialogue="A: Is political correctness necessary?\nB: It's often claimed that it limits free speech.\nA: What's the intention?\nB: To show respect. Although sensitivity matters, censorship can go too far.\nA: So where's the balance?\nB: We need to protect both respect and open debate.",
        comp_tests=[("What is the intention of political correctness?", ["To show respect", "To limit freedom", "To avoid all debate"]), ("What can go too far?", ["Censorship", "Respect", "Language"])],
        task_bullets=["Debate political correctness.", "Use two concessive clauses.", "Explain one intention and one risk.", "Give a balanced conclusion."],
        errors=["Although sensitivity matters, but...", "It's often claim that...", "We need balance respect and debate.", "Were language more inclusive, some feel safer."],
        retrieval=["Is political correctness a problem?", "Can language cause harm?", "Should speech be regulated?", "What is respectful language?", "Where is the line between respect and censorship?"],
        warmup="Is political correctness mostly positive or negative?",
        task_input="It's often claimed ... . Although ... , ... .",
        closing="Close: say one principle for respectful debate."
    ),
    L(
        id="what-is-a-family",
        title="What is a family?",
        duration=65,
        canDo="I can discuss what defines a family today.",
        objectives=["discuss family structures and choice", "use theme-rheme structuring", "compare cultural norms"],
        vocab=["family", "structure", "kinship", "adoption", "choice", "generation", "care", "identity", "norm", "diversity"],
        grammar=[("theme-rheme-and-information-packaging", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/theme-rheme-and-information-packaging.html")],
        chunks=["A family is ...", "What defines a family is ...", "It's not necessarily ...", "As for ...", "In many cultures, ...", "The key point is ..."],
        chunk_questions=["What defines a family?", "Is biology essential?", "Can friends be family?", "How are families changing?", "What does care mean?"],
        chunk_test=("Which sentence defines a family?", ["I have a family.", "What defines a family is care, not biology.", "Families are common."]),
        pron_lines=["A FAM-i-ly is...", "What deFINES a family is...", "It's NOT necessarily...", "The KEY point is..."],
        pron_test=("Which word is strongest in 'What defines a family is care'?", ["defines", "care", "family"]),
        grammar_focus=[("en-c1-theme-rheme-and-information-packaging", "A family, in many cultures, is defined by care.\nWhat matters most is not biology but commitment.\nAs for friends, they can become family.")],
        grammar_test=("Choose the correct sentence.", ["What defines a family is care.", "What defines a family are care.", "What define a family is care."]),
        dialogue="A: What defines a family?\nB: What defines a family is care, not just biology.\nA: Can friends be family?\nB: In many cultures, yes. As for adoption, it shows commitment.\nA: So family is a choice?\nB: Partly. The key point is mutual support.",
        comp_tests=[("What defines a family for B?", ["Care and commitment", "Biology only", "Living together"]), ("Can friends be family?", ["Yes, in many cultures", "No, never", "Only legally"])],
        task_bullets=["Define a family.", "Use two theme-rheme structures.", "Compare two family models.", "Give your own view."],
        errors=["What define a family is...", "A family are...", "It's not necessarily biology.", "The key point are..."],
        retrieval=["What is a family?", "Is biology important?", "Can friends be family?", "How are families changing?", "What does care mean to you?"],
        warmup="What does family mean to you?",
        task_input="What defines a family is ... . As for ... , ... .",
        closing="Close: say one thing that makes a family."
    ),
    L(
        id="community-and-loneliness",
        title="Community and loneliness",
        duration=65,
        canDo="I can discuss loneliness and the role of community.",
        objectives=["discuss isolation and belonging", "use distancing passives and discourse markers", "propose community solutions"],
        vocab=["community", "loneliness", "connection", "isolation", "support", "urban", "social", "wellbeing", "belonging", "policy"],
        grammar=[("distancing-passives-and-reporting-structures", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/distancing-passives-and-reporting-structures.html"), ("advanced-discourse-connectors-and-subordinators", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/advanced-discourse-connectors-and-subordinators.html")],
        chunks=["It is often reported ...", "Loneliness is ...", "Communities can ...", "What concerns me is ...", "We should ...", "It's been ..."],
        chunk_questions=["Is loneliness increasing?", "What causes isolation?", "How can communities help?", "What should cities do?", "What makes people belong?"],
        chunk_test=("Which sentence is passive?", ["Loneliness affects people.", "Loneliness is often reported among young people.", "People feel lonely."]),
        pron_lines=["It is OF-ten reported...", "LON-e-li-ness is...", "Communities CAN...", "What conCERNS me is..."],
        pron_test=("Which word is strongest in 'Loneliness is often reported among young people'?", ["loneliness", "young", "reported"]),
        grammar_focus=[("en-c1-distancing-passives-and-reporting-structures", "Loneliness is often reported among young people.\nIt is said that cities can increase isolation.\nCommunity spaces are believed to reduce loneliness."), ("en-c1-advanced-discourse-connectors-and-subordinators", "Whereas urban life offers freedom, it can weaken ties.\nWhat concerns me is the loss of shared spaces.\nProvided cities invest in community centres, belonging can grow.")],
        grammar_test=("Choose the correct sentence.", ["Loneliness is often reported among young people.", "Loneliness often reported among young people.", "Loneliness is often report among young people."]),
        dialogue="A: Is loneliness increasing?\nB: It is often reported among young people.\nA: What causes it?\nB: Whereas cities offer freedom, they can weaken ties. What concerns me is the loss of shared spaces.\nA: What should cities do?\nB: Invest in community centres.",
        comp_tests=[("Who is often reported to feel lonely?", ["Young people", "Older people only", "Children"]), ("What should cities do?", ["Invest in community centres", "Build more roads", "Reduce public space"])],
        task_bullets=["Discuss loneliness and community.", "Use two passive structures.", "Explain one cause.", "Propose one solution."],
        errors=["Loneliness often reported...", "What concern me is...", "Provided cities invests...", "Whereas cities offer freedom, they can weaken ties."],
        retrieval=["Is loneliness a public health issue?", "What causes isolation?", "How do communities help?", "What should governments do?", "Where do you feel belonging?"],
        warmup="Why is loneliness increasing in cities?",
        task_input="It is often reported ... . What concerns me is ... .",
        closing="Close: say one way to build community."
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
