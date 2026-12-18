# Lesson media credits

## Week 1 · Lesson 1 pictures

The thirteen concept pictures in `week1/` are **OpenMoji** (colour set), downloaded from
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
| `week1/greeting-1-hello.svg` | 🙋 | 1F64B | hello / hello, I am … |
| `week1/greeting-2-goodbye.svg` | 👋 | 1F44B | goodbye |
| `week1/greeting-3-thank-you.svg` | 🙏 | 1F64F | thank you |
| `week1/greeting-4-welcome.svg` | 🤝 | 1F91D | you're welcome |
| `week1/greeting-5-yes.svg` | ✅ | 2705 | yes |
| `week1/greeting-6-no.svg` | ❌ | 274C | no |
| `week1/greeting-7-please.svg` | 🥺 | 1F97A | please |
| `week1/greeting-8-sorry.svg` | 🙇 | 1F647 | sorry |
| `week1/greeting-9-ok.svg` | 👌 | 1F44C | alright / OK, and the wordlist icon for it |
| `week1/cafe-1-cash.svg` | 💶 | 1F4B6 | cash |
| `week1/cafe-2-card.svg` | 💳 | 1F4B3 | card |
| `week1/cafe-3-coffee.svg` | ☕ | 2615 | coffee |
| `week1/cafe-4-tea.svg` | 🍵 | 1F375 | tea |

The same files double as the **wordlist icons**: each `cosy-vocabulary-item` takes an `icon`
attribute pointing at one of them, so a beginner meets the same picture next to the word it stands
for. Two words may share a picture (`γεια σου` / `γεια σας`, the three teas), which is deliberate —
the picture marks the concept, not the exact label.

`week1/menu-*.svg` are COSYplatform originals (brand palette), written for these lessons and not
third-party artwork.

To refresh a picture, download the same codepoint from the versioned CDN URL above and keep the
semantic file name so the decks do not change.
