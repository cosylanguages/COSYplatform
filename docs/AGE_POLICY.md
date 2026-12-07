# Age policy

COSY is a language-learning product for adults aged 18 and over.

## The rule

- No account is created for anyone under 18.
- No age data is collected. There is no date of birth, no age band and no guardian consent flow.
- If we learn that an account belongs to someone under 18, the account is paused and closed.
- A school or teacher who brings a group confirms that every learner in it is 18 or over.

## Why

Collecting an age band, a birth date or a guardian email creates a child-data obligation in every
market we serve, and it requires a consent flow, a guardian dashboard and a separate enforcement
layer. The product does not need any of that. Keeping the audience adults-only removes the obligation
at the door and keeps the database free of data we would otherwise have to protect, retain and delete.

## What this means for the schema

- `profiles` has no `age_band` column.
- There is no `guardian_consents` table and no verification token.
- There is no `can_join_community()` age gate. Community access depends on an active account and the
  moderation and blocking primitives, not on an age band.
- No learner-facing query selects a birth date, because none is stored.

## What this means for the product

- Sign-up asks for an email and a display name, not a date of birth.
- The terms of service state the 18+ rule.
- The teacher code of conduct asks the teacher to confirm that a group they bring is 18+.
- Reporting, blocking and moderation still apply, because adults need protection from harassment and
  unwanted contact too. See `docs/SAFEGUARDING.md`.

## Related documents

- `docs/SAFEGUARDING.md` - community safety for an adults-only product.
- `docs/COMMUNITY_GUIDELINES.md` - the learner-facing rules.
