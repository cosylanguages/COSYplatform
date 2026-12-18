# Lesson media credits

## Week 1 · Lesson 1 pictures

**The greeting pictures are being replaced by commissioned illustrations** (from 2026-12-18). Each
word gets its own drawing in one style: black line art with the brand teal (`#0CA2B0`), white
background, drawn for COSY and owned by the project — not OpenMoji, so no CC BY-SA obligation and no
share-alike note applies to them. They keep the same semantic file names (`greeting-1-hello.png`),
so a deck does not change when its picture arrives; only the extension moves from `.svg` to `.png`.

| File | Word | Status |
| --- | --- | --- |
| `week1/greeting-1-hello.png` | hello / hello, I am … | new illustration (2026-12-18) |
| `week1/greeting-2-goodbye.png` | goodbye | new illustration (2026-12-18) |
| `week1/greeting-3-thank-you.png` | thank you | new illustration (2026-12-18) |
| `week1/greeting-4-welcome.png` | you're welcome | new illustration (2026-12-18) |
| `week1/greeting-5-yes.png` | yes | new illustration (2026-12-18) |
| `week1/greeting-6-no.png` | no | new illustration (2026-12-18) |
| `week1/greeting-7-please.png` | please | new illustration (2026-12-18) |
| `week1/cafe-1-cash.png` | cash | new illustration (2026-12-18) |
| `week1/cafe-2-card.png` | card | new illustration (2026-12-18) |
| `week1/cafe-3-coffee.png` | coffee | new illustration (2026-12-18) |
| `week1/cafe-4-tea.png` | tea | new illustration (2026-12-18) |
| `week1/greeting-8-sorry.svg`, `week1/greeting-9-ok.svg` | sorry, alright | still OpenMoji, waiting for their drawings |

The illustrations are palette PNGs up to 880 px on the long side (128 colours, white flood-filled to
transparent, cropped to the ink) so a lesson picture costs 17–50 KB instead of 260 KB. Run
`python3 scripts/prepare-word-image.py <raw.png> <week1/word.png>` on a new drawing: it does the
flood fill, the crop, the resize and the quantise in one step.

**Each drawing ships twice: the full figure, and a `-icon.png` crop.** The full figure is a whole
person and only reads at the 260 px match card. At the 40 px wordlist icon and the dictionary plate
it collapses into "a person in a teal shirt", so the same file is cropped to the gesture — the head
and hands, or just the hands for thank you, please, yes and no — squared to 200 px and quantised to
6–9 KB. `cosy-vocabulary-item` carries the crop in `icon`; `cosy-image` and `cosy-match-item` keep the
full figure. A new drawing needs both files before it replaces an OpenMoji icon in the list rows.
`hello` and `goodbye` are cropped to one person each (the man facing you, the woman turned away with
her backpack) because the two full scenes are nearly the same picture.

The two remaining concept pictures in `week1/` are **OpenMoji** (colour set), downloaded from
`https://cdn.jsdelivr.net/npm/openmoji@15.0.0/color/svg/<CODEPOINT>.svg`.

- Project: OpenMoji — the open-source emoji and icon project, <https://openmoji.org>
- Authors: Hochschule für Gestaltung Schwäbisch Gmünd and contributors
- Licence: **CC BY-SA 4.0** — <https://creativecommons.org/licenses/by-sa/4.0/>
- The files here are **unmodified**. They are fetched from the version-pinned `openmoji@15.0.0`
  package, not a moving tag.

Attribution is carried in two places: this file, and one line on the last slide of each deck
("Pictures: OpenMoji, CC BY-SA 4.0 (openmoji.org)", translated per language).

**Share-alike note.** CC BY-SA applies to the pictures, not to the lesson text around them; a deck
that displays unmodified icons is a collection, and the deck's own content stays ours. The moment
one of these files is edited — recoloured to brand teal, cropped, given a different stroke — the
edited file becomes an adaptation and must be published under CC BY-SA 4.0 with the change marked.
If branding ever requires recoloured icons, either keep the OpenMoji version alongside it or draw
replacement artwork.

| File | Emoji | Codepoint | Used for |
| --- | --- | --- | --- |
| `week1/greeting-8-sorry.svg` | 🙇 | 1F647 | sorry |
| `week1/greeting-9-ok.svg` | 👌 | 1F44C | alright / OK, and the wordlist icon for it |

The remaining files double as the **wordlist icons**: each `cosy-vocabulary-item` takes an `icon`
attribute pointing at one of them, so a beginner meets the same picture next to the word it stands
for. Two words may share a picture (`γεια σου` / `γεια σας`, the three teas), which is deliberate —
the picture marks the concept, not the exact label.

`week1/menu-*.svg` are COSYplatform originals (brand palette), written for these lessons and not
third-party artwork.

To refresh a picture, download the same codepoint from the versioned CDN URL above and keep the
semantic file name so the decks do not change.

## Week 1 · Lesson 2 pictures

The twenty pictures in `week2/` — twelve people, four question words, four phrases — are **OpenMoji** (colour set), fetched unmodified from
`https://cdn.jsdelivr.net/npm/openmoji@15.0.0/color/svg/<CODEPOINT>.svg`. Same project, authors
and licence as above (CC BY-SA 4.0, <https://openmoji.org>).

| File | Emoji | Codepoint | Used for |
| --- | --- | --- | --- |
| `week2/people-1-boy.svg` | 👦 | 1F466 | boy · αγόρι · garçon · ragazzo · мальчик |
| `week2/people-2-girl.svg` | 👧 | 1F467 | girl · κορίτσι · fille · ragazza · девочка |
| `week2/people-3-man.svg` | 🧔 | 1F9D4 | man · άντρας · homme · uomo · мужчина |
| `week2/people-4-woman.svg` | 👩‍🦰 | 1F469-200D-1F9B0 | woman · γυναίκα · femme · donna · женщина |
| `week2/people-5-teacher-m.svg` | 👨‍🏫 | 1F468-200D-1F3EB | male teacher · δάσκαλος · professeur · professore · учитель |
| `week2/people-6-teacher-f.svg` | 👩‍🏫 | 1F469-200D-1F3EB | female teacher · δασκάλα · professeure · professoressa · учительница |
| `week2/people-7-student-m.svg` | 👨‍🎓 | 1F468-200D-1F393 | male student · μαθητής · étudiant · studente · студент |
| `week2/people-8-student-f.svg` | 👩‍🎓 | 1F469-200D-1F393 | female student · μαθήτρια · étudiante · studentessa · студентка |
| `week2/people-9-teacher.svg` | 🧑‍🏫 | 1F9D1-200D-1F3EB | teacher (no gender) — English deck |
| `week2/people-10-student.svg` | 🧑‍🎓 | 1F9D1-200D-1F393 | student (no gender) — English deck |
| `week2/people-11-friend.svg` | 🧑‍🤝‍🧑 | 1F9D1-200D-1F91D-200D-1F9D1 | spare: friend |
| `week2/people-12-child.svg` | 🧒 | 1F9D2 | spare: child |
| `week2/word-who.svg` | 👤 | 1F464 | who · ποιος · qui · chi · кто |
| `week2/word-what.svg` | ❓ | 2753 | what · τι · quoi · che cosa · что |
| `week2/word-thing.svg` | 📦 | 1F4E6 | thing · πράγμα · chose · cosa · предмет |
| `week2/word-person.svg` | 🧑 | 1F9D1 | person · πρόσωπο · personne · persona · человек |
| `week2/word-drink.svg` | 🥤 | 1F964 | drink · ποτό · boisson · bevanda · напиток |
| `week2/talk-meet.svg` | 🤝 | 1F91D | nice to meet you · χαίρω πολύ · enchanté · piacere · очень приятно |
| `week2/talk-noproblem.svg` | 👌 | 1F44C | no problem · κανένα πρόβλημα · pas de problème · nessun problema · без проблем |
| `week2/talk-forme.svg` | 🙋 | 1F64B | for me · για μένα · pour moi · per me · для меня |

English uses the neutral teacher and student pictures because English nouns carry no gender;
the other four languages pair the male and female versions.

The plain 👨 and 👩 faces are nearly identical to 👦 and 👧 at lesson size, which made boy/man and
girl/woman a coin toss in the match task. The adult pictures therefore use the bearded person and
the red-haired woman, which stay distinguishable beside the blonde children.
