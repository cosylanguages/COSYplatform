#!/usr/bin/env python3
"""Build the final 10 spoken B1 lessons: society, security, revision and exam."""
import importlib.util
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "lessons" / "spoken-en-b1"
UNIT = "B1 Spoken English. Society, Security & Exam"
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
        id="why-get-married",
        title="Why get married",
        duration=55,
        canDo="I can debate why people get married.",
        objectives=["discuss marriage as choice and tradition", "use conditionals and present perfect", "respond to different views"],
        vocab=["marriage", "wedding", "commitment", "partner", "tradition", "choice", "legal", "celebrate", "divorce", "single"],
        grammar=[("second-conditional", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/second-conditional.html"), ("present-perfect-simple-vs-continuous", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/present-perfect-simple-vs-continuous.html")],
        chunks=["Some people ...", "If you ..., ...", "I think marriage is ...", "Have you ever ...?", "It's a personal choice.", "The most important thing is ..."],
        chunk_questions=["Why do people get married?", "Is marriage still important?", "Would you like to get married?", "Has the meaning of marriage changed?", "What makes a strong partnership?"],
        chunk_test=("Which phrase gives a personal view?", ["Marriage is legal.", "I think marriage is a personal choice.", "People get married."]),
        pron_lines=["Some people MARR-y for tradition.", "If you LOVE someone...", "It's a PER-sonal choice.", "The MOST important thing is..."],
        pron_test=("Which word is strongest in 'It's a personal choice'?", ["personal", "choice", "a"]),
        grammar_focus=[("en-b1-second-conditional", "If I got married, I'd want a small wedding.\nIf people didn't feel pressure, they might decide differently.\nIf marriage weren't legal, some couples would still celebrate."), ("en-b1-present-perfect-simple-vs-continuous", "Marriage has changed a lot.\nPeople have waited longer to marry.\nThe number of weddings has fallen.")],
        grammar_test=("Choose the correct sentence.", ["If I got married, I will want a small wedding.", "If I got married, I would want a small wedding.", "If I would get married, I wanted a small wedding."]),
        dialogue="A: Why do people get married?\nB: For love, commitment and sometimes tradition.\nA: Has marriage changed?\nB: Yes, people have waited longer, and fewer people marry young.\nA: Would you get married?\nB: Maybe. If I did, I'd want a small wedding.",
        comp_tests=[("Why do people marry according to B?", ["Love, commitment and tradition", "Money only", "Law only"]), ("What has changed?", ["People marry later", "Nobody marries", "Weddings are cheaper"])],
        task_bullets=["Debate why people marry.", "Give two reasons.", "Use one conditional.", "Respect a different view."],
        errors=["If I got married, I will...", "Marriage have changed.", "It's personal choice.", "People have waited longer for marry."],
        retrieval=["Is marriage important in your culture?", "Has marriage changed?", "Would you prefer a big or small wedding?", "Is marriage a choice or a tradition?", "What makes a good partner?"],
        warmup="Why do people get married today?",
        task_input="Some people ... . If ... , ... .",
        closing="Close: say one thing a strong partnership needs."
    ),
    L(
        id="survivors",
        title="Survivors",
        duration=55,
        canDo="I can tell a survival story.",
        objectives=["tell a survival narrative", "describe danger and rescue", "use narrative tenses"],
        vocab=["survivor", "disaster", "rescue", "courage", "resource", "survive", "rescue team", "injury", "hope", "recover"],
        grammar=[("narrative-tenses", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/narrative-tenses.html")],
        chunks=["It happened ...", "They had been ...", "Suddenly, ...", "They managed to ...", "In the end, ...", "It taught me ..."],
        chunk_questions=["What happened?", "How did they survive?", "Who rescued them?", "What was the hardest part?", "What did they learn?"],
        chunk_test=("Which phrase describes an earlier past action?", ["They were walking.", "They had been walking for hours.", "They walk."]),
        pron_lines=["It HAP-pened in the mountains.", "They had been WALK-ing for hours.", "SUDDEN-ly...", "They MAN-aged to survive."],
        pron_test=("Which word is strongest in 'They managed to survive'?", ["managed", "survive", "they"]),
        grammar_focus=[("en-b1-narrative-tenses", "They had been walking for hours when the storm started.\nThey found shelter and waited.\nA rescue team arrived the next morning.")],
        grammar_test=("Choose the correct sentence.", ["They had been walking for hours when the storm started.", "They were walking for hours when the storm had started.", "They had walking for hours when the storm started."]),
        dialogue="A: Tell me about a survival story.\nB: Two hikers had been walking for hours when a storm started.\nA: What did they do?\nB: They found shelter and waited. A rescue team arrived the next morning.\nA: What did they learn?\nB: They learned to check the weather.",
        comp_tests=[("Who was in danger?", ["Two hikers", "A rescue team", "A driver"]), ("When did the rescue team arrive?", ["The next morning", "That evening", "A week later"])],
        task_bullets=["Tell a two-minute survival story.", "Use three narrative tenses.", "Describe the rescue.", "End with a lesson."],
        errors=["They had walking for hours.", "Suddenly they find shelter.", "They manage to survive.", "It teach me a lesson."],
        retrieval=["Do you like survival stories?", "What would you do in a disaster?", "What skills help people survive?", "Have you ever been in danger?", "What did you learn from it?"],
        warmup="What makes a good survival story?",
        task_input="It happened ... . They had been ... .",
        closing="Close: say one quality a survivor needs."
    ),
    L(
        id="to-tip-or-not-to-tip",
        title="To tip or not to tip",
        duration=55,
        canDo="I can debate tipping customs in different countries.",
        objectives=["discuss tipping customs", "use should and conditionals", "compare cultures"],
        vocab=["tip", "service", "bill", "culture", "custom", "polite", "expected", "percentage", "staff", "appreciate"],
        grammar=[("have-to-must-should-had-better", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/have-to-must-should-had-better.html"), ("second-conditional", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/second-conditional.html")],
        chunks=["Should we tip ...?", "It's expected in ...", "If service is ..., I'd ...", "You don't have to ...", "I usually leave ...", "It depends on ..."],
        chunk_questions=["Do you tip in restaurants?", "How much should you tip?", "Is tipping expected in your country?", "Would you tip for bad service?", "Who benefits from tips?"],
        chunk_test=("Which phrase gives advice?", ["I tipped yesterday.", "You should leave ten percent.", "The bill is here."]),
        pron_lines=["Should we TIP the waiter?", "It's exPECT-ed in...", "If service is GOOD, I'd...", "It dePENDS on..."],
        pron_test=("Which word is strongest in 'It depends on the country'?", ["depends", "country", "on"]),
        grammar_focus=[("en-b1-have-to-must-should-had-better", "You should check the custom.\nYou don't have to tip if service is included.\nStaff had better know the policy."), ("en-b1-second-conditional", "If service were bad, I wouldn't tip.\nIf I were in the US, I'd leave twenty percent.\nIf tips were included, the bill would be clearer.")],
        grammar_test=("Choose the correct sentence.", ["If service were bad, I won't tip.", "If service were bad, I wouldn't tip.", "If service was bad, I wouldn't tipped."]),
        dialogue="A: Should we tip in this restaurant?\nB: It depends on the country. Here, ten percent is normal.\nA: Would you tip for bad service?\nB: Probably not. If service were bad, I'd speak to the manager instead.\nA: So tipping is cultural?\nB: Very. In some places it's expected, in others it isn't.",
        comp_tests=[("How much is normal here?", ["Ten percent", "Twenty percent", "Nothing"]), ("What would B do for bad service?", ["Speak to the manager", "Tip more", "Leave quietly"])],
        task_bullets=["Debate tipping customs.", "Compare two countries.", "Use one conditional.", "Give your own rule."],
        errors=["If service were bad, I won't tip.", "You should to tip.", "It depend of country.", "I usually leave ten percent tip."],
        retrieval=["Do you tip in your country?", "Is tipping fair?", "Should service be included?", "Have you ever not tipped?", "How much is normal?"],
        warmup="Do you usually tip?",
        task_input="In my country, ... . If ... , I'd ... .",
        closing="Close: say one tipping rule you follow."
    ),
    L(
        id="social-engineering-b1",
        title="Social engineering B1",
        duration=55,
        canDo="I can identify a social engineering attack and respond.",
        objectives=["recognise phishing and scams", "use modals and passives", "report a suspicious message"],
        vocab=["scam", "phishing", "password", "account", "verify", "suspicious", "protect", "report", "security", "trust"],
        grammar=[("have-to-must-should-had-better", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/have-to-must-should-had-better.html"), ("passive-simple-and-future-tenses", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/passive-simple-and-future-tenses.html")],
        chunks=["It might be a scam.", "You should never ...", "The account was ...", "Could you verify ...?", "It can be reported.", "Don't click ..."],
        chunk_questions=["What does the message ask?", "Is it suspicious?", "How can you verify it?", "What should you do?", "Where can it be reported?"],
        chunk_test=("Which sentence gives security advice?", ["I got an email.", "You should never share your password.", "The email is long."]),
        pron_lines=["It MIGHT be a scam.", "You should NEV-er share it.", "The account was BLOCKED.", "It can be rePORT-ed."],
        pron_test=("Which word is strongest in 'You should never share your password'?", ["never", "share", "password"]),
        grammar_focus=[("en-b1-have-to-must-should-had-better", "You should verify the sender.\nYou mustn't click suspicious links.\nYou'd better change your password."), ("en-b1-passive-simple-and-future-tenses", "The account was blocked.\nThe email will be reported.\nPasswords should be changed regularly.")],
        grammar_test=("Choose the correct sentence.", ["The email should be report.", "The email should be reported.", "The email should reported."]),
        dialogue="A: I got an email saying my account will be closed. It asks for my password.\nB: It might be a scam. You should never share your password.\nA: How can I verify it?\nB: Contact the company directly. The email can be reported as phishing.\nA: I'll change my password too.\nB: Good idea.",
        comp_tests=[("What does the email ask for?", ["A password", "A phone number", "An address"]), ("What should A do?", ["Verify and report it", "Reply with the password", "Ignore all email"])],
        task_bullets=["Identify three warning signs.", "Explain one safe action.", "Use two modal sentences.", "Report the message."],
        errors=["You should never to share.", "The email can be report.", "It might a scam.", "You mustn't clicking."],
        retrieval=["Have you received a scam message?", "How do you spot phishing?", "What makes a password strong?", "Should companies do more?", "Who is targeted most?"],
        warmup="How can you tell if an email is a scam?",
        task_input="It might be ... . You should ... .",
        closing="Close: say one rule for staying safe online."
    ),
    L(
        id="education-reflection",
        title="Reflection",
        duration=55,
        canDo="I can reflect on my learning and set a goal.",
        objectives=["review progress and strengths", "identify gaps", "set a learning goal"],
        vocab=["education", "progress", "strength", "weakness", "goal", "feedback", "strategy", "motivation", "reflect", "improve"],
        grammar=[("present-perfect-simple-vs-continuous", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/present-perfect-simple-vs-continuous.html"), ("have-to-must-should-had-better", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/have-to-must-should-had-better.html")],
        chunks=["I've improved ...", "I still need to ...", "I should ...", "My goal is ...", "I've been ...", "Next I'll ..."],
        chunk_questions=["What have you improved?", "What is still difficult?", "What should you practise?", "What is your goal?", "How will you get there?"],
        chunk_test=("Which sentence describes progress?", ["I study English.", "I've improved my speaking.", "I will study."]),
        pron_lines=["I've imPROVED my speaking.", "I STILL need to...", "My GOAL is...", "Next I'll PRAC-tise..."],
        pron_test=("Which word is strongest in 'I still need to practise listening'?", ["still", "practise", "listening"]),
        grammar_focus=[("en-b1-present-perfect-simple-vs-continuous", "I've improved my speaking.\nI've been studying for six months.\nI've learned a lot of vocabulary."), ("en-b1-have-to-must-should-had-better", "I should practise listening daily.\nI have to speak more in class.\nI'd better review my mistakes.")],
        grammar_test=("Choose the correct sentence.", ["I've improve my speaking.", "I've improved my speaking.", "I improve my speaking since six months."]),
        dialogue="A: Let's reflect on your learning. What have you improved?\nB: I've improved my speaking and I've learned more vocabulary.\nA: What do you still need to work on?\nB: Listening. I should practise every day.\nA: What's your goal?\nB: To speak confidently in a meeting.",
        comp_tests=[("What has B improved?", ["Speaking and vocabulary", "Writing", "Grammar only"]), ("What does B need to practise?", ["Listening", "Reading", "Writing"])],
        task_bullets=["Name two strengths and two gaps.", "Use two present perfect sentences.", "Set one measurable goal.", "Choose one strategy."],
        errors=["I've improve my speaking.", "I still need practise.", "My goal are...", "I should to listen."],
        retrieval=["What have you learned this year?", "What is your biggest challenge?", "How do you practise?", "What motivates you?", "What goal will you set?"],
        warmup="What have you improved most in English?",
        task_input="I've ... . I still need to ... .",
        closing="Close: say one goal for next month."
    ),
    L(
        id="exam-prep-opt",
        title="Exam Preparation",
        duration=55,
        canDo="I can plan my exam preparation.",
        objectives=["create a revision timetable", "choose strategies", "manage exam stress"],
        vocab=["exam", "revise", "timetable", "practice", "strategy", "stress", "focus", "resource", "progress", "confidence"],
        grammar=[("have-to-must-should-had-better", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/have-to-must-should-had-better.html"), ("future-forms-review", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/future-forms-review.html")],
        chunks=["I'm going to ...", "I should ...", "I need to ...", "I'll practise ...", "I mustn't ...", "My strategy is ..."],
        chunk_questions=["When is the exam?", "How will you revise?", "What should you focus on?", "How will you manage stress?", "What is your strategy?"],
        chunk_test=("Which sentence describes a plan?", ["I revised yesterday.", "I'm going to revise every evening.", "I like revising."]),
        pron_lines=["I'm GO-ing to revise daily.", "I SHOULD focus on listening.", "My STRAT-e-gy is...", "I MUST-n't panic."],
        pron_test=("Which word is strongest in 'I mustn't leave it until the last day'?", ["mustn't", "leave", "last"]),
        grammar_focus=[("en-b1-have-to-must-should-had-better", "I should revise a little every day.\nI have to practise speaking.\nI'd better not leave it until the last week."), ("en-b1-future-forms-review", "I'm going to make a timetable.\nI'll do a mock exam on Saturday.\nI'm meeting my teacher next week.")],
        grammar_test=("Choose the correct sentence.", ["I'm going to revise every day.", "I'm going revise every day.", "I go to revise every day."]),
        dialogue="A: How will you prepare for the exam?\nB: I'm going to make a timetable and revise every evening.\nA: What will you focus on?\nB: Speaking, because it's my weakest area. I'll practise with a partner.\nA: How will you manage stress?\nB: I'll take breaks and sleep well.",
        comp_tests=[("What will B make?", ["A timetable", "A video", "A new course"]), ("What is B's weakest area?", ["Speaking", "Reading", "Writing"])],
        task_bullets=["Create a one-week revision plan.", "Set two priorities.", "Choose two resources.", "Plan one break."],
        errors=["I'm going revise.", "I should to focus.", "I mustn't to panic.", "My strategy are..."],
        retrieval=["How do you prepare for exams?", "Do you make a timetable?", "What is your biggest challenge?", "How do you manage stress?", "What helps you focus?"],
        warmup="How do you usually prepare for an exam?",
        task_input="I'm going to ... . I should ... .",
        closing="Close: say one thing you will do before the exam."
    ),
    L(
        id="exam-opt-b1",
        title="Exam (Opt.)",
        duration=55,
        canDo="I can complete a B1 speaking exam task.",
        objectives=["answer extended questions", "compare and give opinions", "use exam phrases"],
        vocab=["exam", "compare", "describe", "opinion", "reason", "example", "question", "answer", "fluency", "check"],
        grammar=[("confusing-grammar-guide", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/confusing-grammar-guide.html")],
        chunks=["I'd like to ...", "Could you repeat ...?", "In my opinion, ...", "For example, ...", "I'm not sure, but ...", "To sum up, ..."],
        chunk_questions=["What can you see?", "What are the advantages?", "Which is better?", "Why do you think so?", "Can you give an example?"],
        chunk_test=("Which phrase gives an opinion?", ["In my opinion, it's better.", "It is a photo.", "There are two people."]),
        pron_lines=["In my oPIN-ion...", "FOR ex-ample...", "I'm not SURE, but...", "To SUM up..."],
        pron_test=("Which word is strongest in 'In my opinion, it's better'?", ["opinion", "better", "my"]),
        grammar_focus=[("en-b1-confusing-grammar-guide", "In my opinion, living in a city is better.\nIt's more convenient than the countryside.\nFor example, there are more jobs.")],
        grammar_test=("Choose the best exam answer.", ["Yes.", "In my opinion, it's better because it's more convenient.", "I don't know."]),
        dialogue="Examiner: What can you see in the photo?\nCandidate: I can see two people in a café. They're talking and laughing.\nExaminer: Which is better, meeting friends in person or online?\nCandidate: In my opinion, in person. For example, you can read body language.\nExaminer: Thank you.",
        comp_tests=[("Where are the people?", ["In a café", "In an office", "At home"]), ("What is the candidate's opinion?", ["Meeting in person is better", "Online is better", "Both are the same"])],
        task_bullets=["Answer five exam questions.", "Compare two options.", "Give two reasons and one example.", "Use three exam phrases."],
        errors=["In my opinion is better.", "For example, you can...", "I'm not sure, but...", "To sum up..."],
        retrieval=["What makes a good exam answer?", "How do you compare two things?", "How do you give an example?", "What do you do if you don't understand?", "How do you conclude?"],
        warmup="What part of a speaking exam is most difficult?",
        task_input="In my opinion, ... . For example, ... .",
        closing="Close: say one exam phrase you will use."
    ),
    L(
        id="revise-and-check-b1",
        title="Revise and Check",
        duration=55,
        canDo="I can complete a B1 speaking review with a partner.",
        objectives=["review B1 language", "identify and correct mistakes", "set a confidence goal"],
        vocab=["review", "grammar", "vocabulary", "fluency", "accuracy", "progress", "mistake", "practice", "confidence", "goal"],
        grammar=[("confusing-grammar-guide", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/confusing-grammar-guide.html")],
        chunks=["I can ...", "I need to review ...", "How do you ...?", "What does ... mean?", "Can you repeat ...?", "Let's check ..."],
        chunk_questions=["What can you do well?", "What do you need to review?", "How do you form the passive?", "What does this phrase mean?", "Can you correct this sentence?"],
        chunk_test=("Which phrase asks for review?", ["I can do it.", "I need to review the passive.", "I like English."]),
        pron_lines=["I CAN talk about the future.", "I need to reVIEW the passive.", "How do you FORM it?", "Let's CHECK this sentence."],
        pron_test=("Which word is strongest in 'I need to review the passive'?", ["review", "passive", "need"]),
        grammar_focus=[("en-b1-confusing-grammar-guide", "I can use the passive.\nI need to review conditionals.\nI should check my verb tenses.")],
        grammar_test=("Choose the correct sentence.", ["I need to review the conditionals.", "I need review the conditionals.", "I need reviewing the conditionals."]),
        dialogue="A: Let's review your B1 speaking. What can you do well?\nB: I can talk about the future and give opinions.\nA: What do you need to review?\nB: Conditionals. I sometimes use the wrong form.\nA: Let's check one. If I had more time, I'd travel.\nB: That's correct.",
        comp_tests=[("What can B do well?", ["Talk about the future and give opinions", "Write essays", "Translate"]), ("What does B need to review?", ["Conditionals", "Spelling", "Numbers"])],
        task_bullets=["Review three B1 areas.", "Correct three mistakes.", "Name two strengths.", "Set one confidence goal."],
        errors=["I need review conditionals.", "If I had time, I will travel.", "I can to give opinions.", "Let's check this sentence."],
        retrieval=["What are you confident about?", "What still confuses you?", "How do you check mistakes?", "What is your next goal?", "How do you practise speaking?"],
        warmup="What is one B1 skill you feel confident about?",
        task_input="I can ... . I need to review ... .",
        closing="Close: say one thing you will review this week."
    ),
    L(
        id="spoken-exam-b1",
        title="Exam",
        duration=55,
        canDo="I can practise a B1 spoken exam.",
        objectives=["sustain a conversation", "compare, speculate and justify", "use repair and conclusion phrases"],
        vocab=["exam", "compare", "describe", "opinion", "reason", "example", "question", "answer", "fluency", "check"],
        grammar=[("confusing-grammar-guide", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/confusing-grammar-guide.html")],
        chunks=["I'd like to talk about ...", "The main difference is ...", "I think ... because ...", "For instance, ...", "Could you clarify ...?", "To conclude, ..."],
        chunk_questions=["What would you like to talk about?", "What is the main difference?", "Why do you think that?", "Can you give an example?", "Could you clarify the question?"],
        chunk_test=("Which phrase asks for clarification?", ["To conclude...", "Could you clarify the question?", "For instance..." ]),
        pron_lines=["I'd like to TALK about...", "The MAIN difference is...", "I THINK... because...", "To conCLUDE..."],
        pron_test=("Which word is strongest in 'The main difference is cost'?", ["main", "difference", "cost"]),
        grammar_focus=[("en-b1-confusing-grammar-guide", "The main difference is cost.\nI think remote work is better because it saves time.\nTo conclude, both options have advantages.")],
        grammar_test=("Choose the best exam answer.", ["Yes.", "The main difference is cost, and I think the train is better because it's more flexible.", "I don't know."]),
        dialogue="Examiner: I'd like you to compare two ways of travelling.\nCandidate: The main difference is flexibility. The train is more flexible than the plane.\nExaminer: Why do you think so?\nCandidate: For instance, you can change your ticket more easily.\nExaminer: Thank you. That's the end.",
        comp_tests=[("What is the candidate comparing?", ["Train and plane", "Car and bike", "Bus and metro"]), ("What is the main difference?", ["Flexibility", "Price", "Speed"])],
        task_bullets=["Complete a full mock exam.", "Compare two options.", "Give two reasons and one example.", "Use one clarification phrase."],
        errors=["The main difference are...", "I think because...", "For instance...", "Could you clarify?"],
        retrieval=["How do you start a long answer?", "How do you compare?", "How do you give reasons?", "How do you ask for clarification?", "How do you conclude?"],
        warmup="What would make you feel confident in a B1 exam?",
        task_input="The main difference is ... . I think ... because ... .",
        closing="Close: say one phrase that helps you in exams."
    ),
    L(
        id="avito-women-in-business-translation",
        title="Avito: women in business — translation",
        duration=55,
        canDo="I can translate and explain a business message.",
        objectives=["translate meaning, not just words", "explain tone and context", "adapt a message for an audience"],
        vocab=["translation", "meaning", "term", "context", "nuance", "interpreter", "accuracy", "audience", "message", "adapt"],
        grammar=[("reported-speech-statements", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/reported-speech-statements.html")],
        chunks=["The original says ...", "It means ...", "A better translation is ...", "In this context, ...", "The tone is ...", "I'd adapt it as ..."],
        chunk_questions=["What does the original say?", "What does this term mean?", "Is the tone formal?", "Who is the audience?", "How would you adapt it?"],
        chunk_test=("Which phrase explains meaning?", ["The original says...", "It means...", "The text is long."]),
        pron_lines=["The oRIG-i-nal says...", "It MEANS...", "A BET-ter translation is...", "The TONE is..."],
        pron_test=("Which word is strongest in 'The tone is formal'?", ["tone", "formal", "is"]),
        grammar_focus=[("en-b1-reported-speech-statements", "She said that the company supported women.\nHe explained that the message was formal.\nThey said they wanted a clearer translation.")],
        grammar_test=("Choose the correct sentence.", ["She said that the message is formal.", "She said that the message was formal.", "She say that the message was formal."]),
        dialogue="A: How would you translate this sentence: 'We support women in business'?\nB: A direct translation works, but the tone is formal.\nA: What does 'support' mean here?\nB: It means providing help, funding and mentorship.\nA: How would you adapt it for a social media post?\nB: I'd make it shorter and more personal.",
        comp_tests=[("What does 'support' mean here?", ["Help, funding and mentorship", "Only money", "Only advertising"]), ("How would B adapt it?", ["Shorter and more personal", "Longer and formal", "Word for word"])],
        task_bullets=["Translate one business message.", "Explain two word choices.", "Describe the tone.", "Adapt it for a new audience."],
        errors=["She said that the message is formal.", "It mean support.", "A better translation are...", "The tone are formal."],
        retrieval=["Do you translate for others?", "Is translation about words or meaning?", "How do you keep tone?", "What is hard to translate?", "Who is the audience?"],
        warmup="What is more important in translation: accuracy or natural tone?",
        task_input="The original says ... . It means ... .",
        closing="Close: say one word that is hard to translate."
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
