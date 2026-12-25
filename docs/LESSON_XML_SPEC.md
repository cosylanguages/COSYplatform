# COSY lesson XML — authoring format

This document specifies the **authoring XML** format rooted at `<lesson>`. It is the
Skyeng/Vimbox-inspired format for interactive lessons, parsed in the browser with the
native `DOMParser` and rendered by the React lesson viewer.

It is **not** the legacy classroom format. The existing A1 decks use
`<cosy-lesson>` / `<cosy-slide>` and keep working unchanged; see
`docs/XML_MIGRATION_DRY_RUN.md` and the renderers in `classroom.html`,
`student.html` and `teacher.html`. The two roots are deliberately different so a
file cannot be mistaken for the other format.

- Parser: `web/src/utils/parseLessonXml.js`
- Renderer: `web/src/components/LessonXmlView.jsx`
- Sample: `public/data/lessons/demo-en-b1.xml`
- Tests: `tests/lesson-xml-parser.test.mjs`
- Legacy format: `<cosy-lesson>` (unchanged)

## Why XML

Inline markup keeps the author's text readable: a gap sits inside the sentence it
belongs to, a dictionary trigger wraps the phrase it explains, and a teacher-only
key lives beside the task it answers. Browsers already parse XML, so the format
needs no parser dependency, no build step and no custom escaping layer.

## File naming and location

Lesson files are XML and end in `.xml`. The sample lives in
`public/data/lessons/`, which is deployed with the React app. Course decks built by
the Python generators continue to live in `lessons/<course>/`; the new format can be
used there as well, but the legacy classroom only understands `cosy-*` tags.

```text
public/data/lessons/demo-en-b1.xml
lessons/<course>/<lesson-slug>.xml          # optional, new authoring format
```

The lesson `id` should equal the file stem, as with the legacy decks.

## Root element

```xml
<lesson id="demo-en-b1" lang="en" level="B1" title="Getting things done at work">
  <slide id="s1" title="Warm-up" homework="false">...</slide>
</lesson>
```

| Attribute | Required | Rules |
| --- | --- | --- |
| `id` | yes | Non-empty. Recommended `[a-z0-9-]+`; should match the file stem. |
| `lang` | yes | Two-letter language code, e.g. `en`, `fr`, `it`, `ru`, `el`. |
| `level` | yes | `A1`, `A2`, `B1`, `B2`, `C1` or `C2` (case-insensitive, stored uppercase). |
| `title` | yes | Non-empty lesson title. |

The root may carry `<teacher-note>` children; they are lesson-level private notes.

## Slides

```xml
<slide id="s3" title="The gap-fill" homework="true">
  ...
</slide>
```

| Attribute | Required | Rules |
| --- | --- | --- |
| `id` | yes | Unique within the lesson. |
| `title` | yes | Non-empty. |
| `homework` | no | `true` or `false`; default `false`. |

A slide contains any number of blocks plus optional `<teacher-note>` children.
At least one block is required.

## Teacher-only notes

```xml
<teacher-note>
  Key: look forward to + -ing. Ask learners why "look forward to meet" is wrong.
</teacher-note>
```

`<teacher-note>` is allowed at lesson, slide and block level, and inside any block
content. The parser removes it from the student content and stores its text in a
`teacherNotes` array on the nearest lesson, slide or block. The React renderer only
shows those arrays when the page is in teacher mode (`?teacher=1`).

`toStudentLesson(lesson)` returns a deep copy with every `teacherNotes` key removed,
for code paths that must not receive private text at all.

## Blocks

### `<warmup>`

```xml
<warmup timer="180">
  <question>Which task do you keep <term lookup="phrasal verb">putting off</term>?</question>
  <teacher-note>Give learners 30 seconds to think, then nominate two.</teacher-note>
</warmup>
```

| Attribute | Required | Rules |
| --- | --- | --- |
| `timer` | no | Positive integer, seconds. |

Children: exactly one `<question>` (inline content), optional `<teacher-note>`.

### `<vocab-list>`

```xml
<vocab-list title="Phrasal verbs for work">
  <item word="look forward to" pos="phrasal verb" lookup="verb + preposition"
        definition="feel excited about something that is going to happen" />
</vocab-list>
```

`<item>` is normally self-closing. Attributes:

| Attribute | Required | Rules |
| --- | --- | --- |
| `word` | yes | The headword or phrase, exactly as the learner should meet it. |
| `pos` | no | Part of speech or label, e.g. `phrasal verb`, `noun`. |
| `lookup` | no | Lookup hint for the runtime resolver, e.g. `verb + preposition`. |
| `definition` | no | Short learner-facing definition. |

The parser does not call the network. It preserves `word` and `lookup`; the runtime
resolver (COSYdictionary dictionary, COSYtools verb + preposition engine) can resolve the
word when the lesson is rendered. A word without a dictionary entry stays a plain
word card.

### `<grammar>`

```xml
<grammar title="Verb + preposition">
  <explanation>The preposition belongs to the verb, so keep the pair together.</explanation>
  <example>I'm looking forward to the launch.</example>
  <example>She put off the meeting until Friday.</example>
</grammar>
```

| Attribute | Required | Rules |
| --- | --- | --- |
| `title` | yes | Non-empty. |

Children: one or more `<explanation>` and one or more `<example>`, each inline
content, plus optional `<teacher-note>`.

### `<gap-fill>`

```xml
<gap-fill title="A difficult week">
  <p>
    I'm really <gap id="g1" answer="looking forward to|looking forward" hint="look forward to" />
    the launch, but we had to <gap id="g2" answer="put off|postpone" hint="delay" /> the meeting.
  </p>
  <teacher-note>g1 also accepts "looking forward"; g2 accepts "postpone".</teacher-note>
</gap-fill>
```

| Attribute | Required | Rules |
| --- | --- | --- |
| `title` | no | Optional task title. |

Children: natural text, `<p>` paragraphs, `<gap>`, `<term>`, emphasis tags and
`<br>`. A gap is inline and must be inside a `<gap-fill>`.

`<gap>` attributes:

| Attribute | Required | Rules |
| --- | --- | --- |
| `id` | yes | Unique within the lesson. |
| `answer` | yes | One or more accepted answers separated by `|`. Each is trimmed and non-empty. |
| `hint` | no | Short hint shown in the input placeholder. |

The AST keeps `paragraphs` (arrays of inline nodes) and a flat `gaps` list.

### `<matching>`

```xml
<matching title="Match the phrasal verb">
  <pair left="look forward to" right="feel excited about" />
  <pair left="put off" right="delay" />
</matching>
```

| Attribute | Required | Rules |
| --- | --- | --- |
| `title` | no | Optional task title. |

Children: two or more `<pair>` elements, plus optional `<teacher-note>`.
`left` and `right` are required and must be unique within the task.

### `<speaking>`

```xml
<speaking timer="300">
  <prompt>Tell your partner about a task you keep putting off.</prompt>
  <FollowUp>What would make it easier to start?</FollowUp>
  <teacher-note>Model a 30-second answer first.</teacher-note>
</speaking>
```

| Attribute | Required | Rules |
| --- | --- | --- |
| `timer` | no | Positive integer, seconds. |

Children: exactly one `<prompt>`, zero or more `<FollowUp>` (also accepted as
`<follow-up>` or `<followup>`), optional `<teacher-note>`.

## Inline content

Inline content is text plus these elements:

| Tag | Meaning | Attributes |
| --- | --- | --- |
| `<term>` | Dictionary / grammar trigger. Highlights the phrase and exposes `lookup`. | `lookup` optional |
| `<gap>` | Answer slot inside a `<gap-fill>`. | `id`, `answer`, `hint` |
| `<strong>`, `<b>`, `<em>`, `<i>` | Emphasis. | none |
| `<br>` | Line break. | none |

`<term>` is allowed in questions, explanations, examples, prompts and gap-fill
text. It may wrap a word or a phrase:

```xml
I'm <term lookup="phrasal verb">looking forward to</term> the trip.
```

The renderer underlines terms and links them to the dictionary site. The `lookup`
value is a hint for a future COSYdictionary/COSYtools resolver, not a URL.

Unknown block or inline tags are validation errors, not silently dropped content.

## Parser API

```js
import { parseLessonXml, toStudentLesson, LessonXmlError } from '../utils/parseLessonXml.js';

const lesson = parseLessonXml(xmlText);          // browser: DOMParser is global
const lesson = parseLessonXml(xmlText, { DOMParser }); // Node tests: inject jsdom
```

`parseLessonXml` throws `LessonXmlError` when the XML is malformed, the root is not
`<lesson>`, a required attribute is missing, a tag is unknown, a timer is invalid,
or an id is duplicated. The error carries:

| Property | Meaning |
| --- | --- |
| `message` | Human-readable error, including the tag and line when known. |
| `line`, `column` | 1-based position when the parser or the source can supply it. |
| `tag` | The tag that caused the error, when there is one. |

Malformed syntax is reported from the browser parser's own message, for example:

```text
Malformed XML at line 4, column 12: unexpected close tag.
```

Structural errors name the tag and its context:

```text
Missing required attribute "title" on <slide id="s2"> (line 18, column 3)
Unknown block <quiz> in slide "s3" (line 26)
Duplicate gap id "g2" in slide "s3"
```

## AST

```js
{
  id: 'demo-en-b1',
  lang: 'en',
  level: 'B1',
  title: 'Getting things done at work',
  teacherNotes: [],
  slides: [
    {
      id: 's1',
      title: 'Warm-up',
      homework: false,
      teacherNotes: ['...'],
      blocks: [
        { type: 'warmup', timer: 180, question: [inline], teacherNotes: [] },
        { type: 'vocab-list', title: '', items: [{ word, pos, lookup, definition }] },
        { type: 'grammar', title, explanation: [inline[]], examples: [inline[]], teacherNotes: [] },
        { type: 'gap-fill', title, paragraphs: [inline[]], gaps: [{ id, answers, hint }] },
        { type: 'matching', title, pairs: [{ left, right }] },
        { type: 'speaking', timer: 300, prompt: [inline], followUps: [inline[]], teacherNotes: [] }
      ]
    }
  ]
}
```

Inline nodes:

```js
{ type: 'text', value: 'I am ' }
{ type: 'term', value: 'looking forward to', lookup: 'phrasal verb' }
{ type: 'gap', id: 'g1', answers: ['looking forward to', 'looking forward'], hint: 'look forward to' }
{ type: 'emphasis', tag: 'strong', children: [inline] }
{ type: 'break' }
```

Text is whitespace-normalised. Inline spacing around gaps is preserved so
`I <gap/> the trip` renders with the spaces the author wrote.

## Validation rules

- XML must be well formed; `parsererror` is a hard failure.
- Root must be `<lesson>` with `id`, `lang`, `level`, `title`.
- Slide `id` and `title` are required; slide ids are unique.
- `homework` is exactly `true` or `false`.
- `timer` is a positive integer.
- Every block tag is known; every inline tag is known.
- `<warmup>` has exactly one `<question>`; `<speaking>` has exactly one `<prompt>`.
- `<grammar>` has at least one `<explanation>` and one `<example>`.
- `<vocab-list>` has at least one `<item>` with a `word`.
- `<matching>` has at least two pairs with unique left and right values.
- `<gap>` appears only inside `<gap-fill>`, has `id` and `answer`, and its id is
  unique across the lesson.
- `<teacher-note>` is allowed at lesson, slide, block and inline level; its text is
  never part of student content.

## Rendering

`LessonXmlView` renders the AST with the COSY design tokens. Gap-fill and matching
tasks are checked in the browser; teacher notes and answer keys appear only in
teacher mode. The legacy classroom keeps its own `cosy-*` renderer; the two
renderers share no code so the existing decks cannot regress.

## Complete minimal example

```xml
<lesson id="demo-min" lang="en" level="A2" title="At the station">
  <slide id="s1" title="Warm-up">
    <warmup timer="120">
      <question>Where do you usually wait for a train?</question>
    </warmup>
  </slide>
  <slide id="s2" title="Complete">
    <gap-fill>
      <p>The train <gap id="g1" answer="leaves|departs" hint="departs" /> at nine.</p>
    </gap-fill>
  </slide>
</lesson>
```
