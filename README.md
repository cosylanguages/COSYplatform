# COSYplatform

Web app for COSY Languages students, teachers and the founder: sign-in, profile, role workspaces, live classroom and lesson studio.

Part of the COSY Languages ecosystem: https://cosylanguages.github.io/COSYlanguages/

## Access model

- **Authentication:** Supabase Auth.
- **Authorisation:** `public.profiles.role` (`student`, `teacher`, `founder`) plus Supabase Row Level Security. Page-level role guards are UX only; they are not the security boundary.
- **Founder mode:** only the founder account can switch between student, teacher and founder workspaces.
- **Student data:** lesson answers, progress, vocabulary, submissions and grants live in Supabase and are filtered by RLS.

## Community and safeguarding

COSY is for adults. There are no accounts for anyone under 18, and no age data is collected
(`docs/AGE_POLICY.md`). Speaking clubs, magazine contributions and moderation follow
`docs/SAFEGUARDING.md` and the learner-facing `docs/COMMUNITY_GUIDELINES.md`.

## Content source files

`curriculums/`, `roadmaps/`, `lessons/`, `activities/` and `schemas/` are the source material. `lessons/` is published as part of the static build, so a lesson file is reachable by URL: `shared/js/lesson-resolver.js` prefers the `lesson_content` / `student_lesson_content` tables and falls back to `fetch(lessonPath)`. The database copy is what a signed-in workspace reads; it is not a secrecy boundary.

This repository is public, and so is everything in it. Do not add answer keys, unpublished workbook masters, service-role keys or any material that must not be readable by URL. See `docs/known-limitations.md`.

## Repository layout

- **Platform** — `index.html` (public catalogue), `student.html`, `teacher.html`, `founder.html`, `profile.html` and the live room `classroom.html`.
- **Materials** — one product per language, under `curriculums/`, `roadmaps/` and `lessons/`. A course is listed in `shared/js/auth-guard.js`; `status: "not_yet_available"` hides it from learners and keeps it out of the stats, while a founder can still open it.
- **Studio** — `lesson-studio.html` builds a lesson from blocks and publishes it; `studio-results.html` is the author's view of it.
- **`web/`** — a Vite + React app that `npm run build` publishes as `app.html`. The platform pages do not link to it yet: it is kept for the `<lesson>` authoring format (`docs/LESSON_XML_SPEC.md`), not as a live front door.

## Local checks

```bash
npm ci
npm run validate          # content integrity, languages, protected keys, stats, tests
npm run test:e2e         # Playwright browser flow (run npm run test:e2e:install once)
npm run check:legacy-tables
npm run stats:build       # regenerate data/platform-stats.json after content changes
```

Live deployment: https://cosylanguages.github.io/COSYplatform/

Copyright (c) 2026 COSY Languages. All rights reserved.