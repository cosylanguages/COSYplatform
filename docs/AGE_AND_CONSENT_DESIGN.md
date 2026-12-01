# Age bands and guardian consent: design

Status: design for legal review. Do not collect a date of birth or a guardian email until counsel has
approved the flow for the markets COSY serves. This document is deliberately more specific than the
safeguarding policy because the next schema decision depends on it.

## The decision this design supports

COSY is for teenagers and adults. The platform cannot open a teen club, a direct message or a public
teen profile until it can answer three questions at the database boundary:

1. Is this account a teenager or an adult?
2. If a teenager, has a guardian consented to this specific set of features?
3. Can the answer be withdrawn, and does withdrawal take effect immediately?

A checkbox in the browser is not an answer. The age band and the consent record have to be readable by
RLS policies, not only by the page that renders the form.

## Default deny

`unknown` is a real age band. An account with no declared age is treated as restricted:

- no teen club, no mixed event, no direct message, no public member directory;
- lessons, courses and the magazine remain readable;
- the learner sees a short "tell us your age band to join the community" prompt, not a dead end.

This matters because most existing accounts predate the age field. A default of `adult` would silently
put every existing minor into adult spaces.

## Data model

### `public.profiles`

Add one nullable column, then backfill `unknown`:

```sql
age_band TEXT NOT NULL DEFAULT 'unknown'
  CHECK (age_band IN ('unknown', 'teen_young', 'teen_old', 'adult'))
```

`teen_young` is 13-15, `teen_old` is 16-17, `adult` is 18+. No under-13 account is created. A user cannot
change their own `age_band` directly: the column is written only by a `SECURITY DEFINER` function, so the
browser cannot send `adult` for a 14-year-old without going through the same self-declaration step.

### `private.birth_dates` (only if counsel requires a date)

If a market requires us to keep the date of birth, it lives in a `private` schema table, not in
`public.profiles`:

```sql
student_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
birth_date DATE NOT NULL,
created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
```

Only the service role and a `safeguarding` role can read it. It is never selected by a learner-facing
page. If counsel says a band is enough, do not create this table: store the band and delete the date after
deriving it. Data we do not keep cannot leak.

### `public.guardian_consents`

One current row per student:

```sql
student_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
guardian_name TEXT NOT NULL,
guardian_email TEXT NOT NULL,
status TEXT NOT NULL DEFAULT 'pending'
  CHECK (status IN ('pending', 'verified', 'revoked', 'expired')),
policy_version TEXT NOT NULL,
requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
verified_at TIMESTAMPTZ,
revoked_at TIMESTAMPTZ,
expires_at TIMESTAMPTZ,
verification_token_hash TEXT
```

`verification_token_hash` is a hash, never the token. The token is sent by email and consumed by a
service-role edge function. A browser cannot mark a consent verified.

`policy_version` is the version of `docs/SAFEGUARDING.md` and `docs/COMMUNITY_GUIDELINES.md` the guardian
accepted. A policy change does not silently re-consent an existing family; it moves the row to `expired`
and asks again.

### `public.policy_acceptances` (optional, if counsel asks)

A generic record of which user accepted which document version and when. It can hold the learner's own
acceptance of the community guidelines separately from the guardian's consent. Do not overload
`guardian_consents` with the learner's acceptance.

## Onboarding flow

1. **Sign-up** asks for a date of birth or an age band. The copy says why: "We use this to decide which
   community spaces are safe for you. Lessons stay open either way."
2. The server derives the band. Under 13: the account is not created; the page explains that COSY is for
   13+ and offers the guardian contact address.
3. **Adult:** the band is stored, the community gate opens under the adult rules.
4. **Teen:** the band is stored, `guardian_consents` gets a `pending` row, and the teen can use lessons but
   not community features. The page shows "Ask your guardian" with a resend button.
5. **Guardian email:** a single-use link, expiring in 7 days, opens a page that states what the teen can
   do, what is stored, who can see it, how long it is kept and how to withdraw. The guardian accepts or
   declines.
6. **Verified:** the edge function writes `status='verified'`, `verified_at`, and the band gate opens.
7. **Withdrawal:** the guardian or the teen can revoke. `status='revoked'` takes effect on the next
   request; every community policy reads `can_join_community()` rather than a cached flag.

## Enforcement points

A single predicate, not a scatter of checks:

```sql
public.can_join_community(p_user_id UUID) RETURNS BOOLEAN
```

It returns true when:

- the profile is `adult`; or
- the profile is `teen_young` or `teen_old` and `guardian_consents.status='verified'` and
  `expires_at` is null or in the future.

It returns false for `unknown`, for a pending or revoked consent, and for an expired one.

Every community table uses it:

- `club_rooms` select/insert;
- `club_members` insert;
- `club_messages` insert/select;
- `user_blocks` does **not** need it (a learner may block without joining a community);
- `moderation_reports` does **not** need it (a learner must be able to report without joining a club).

The UI reads the same predicate through an RPC, so the navigation cannot disagree with RLS.

## Teen-specific restrictions

These are policies, not suggestions:

- a teen profile is not returned by a public member search;
- a teen cannot be a member of a room whose `room_type` is `open_adult`;
- a `teen_young` account cannot join a mixed community event at all;
- a `teen_old` account can join a mixed event only when the room has two adults and no breakout rooms;
- a teen cannot create a direct-message thread with an adult;
- a teacher can see a teen only through an active `teacher_students` link;
- a guardian can see the teen's community membership list, not the content of private messages, unless
  counsel requires otherwise.

## Guardian verification options

| option | cost | strength | notes |
|---|---|---|---|
| Email link to a guardian address | low | medium | A teen can enter their own second address. Acceptable only with rate limits and a visible "this is not a parent" report path. |
| Guardian creates an account and confirms the link | medium | high | More friction, but gives the guardian a real dashboard and a durable withdrawal path. |
| School or teacher vouches for the guardian | medium | high in a school context | Does not scale to self-serve adults; useful for the school product. |
| Payment-card check | high | medium | Excludes families without a card and is not a safeguarding measure. Do not use. |
| ID document check | high | high | Disproportionate for a language club; avoid unless a market requires it. |

The design assumes **guardian account + email confirmation** for the first release. A lighter email-only
flow can be a later experiment only if the report path and rate limits are in place.

## Retention and deletion

- Age band: for the life of the account; deleted with the account.
- Birth date, if stored: deleted when the band is derived, unless counsel requires retention; if retained,
  deleted with the account.
- Guardian consent: for the life of the account plus the legal minimum; a revoked row keeps the fact of
  revocation, not the guardian's email, after the retention period.
- Verification token: deleted on use or expiry.
- Consent audit: the same append-only pattern as `admin_audit_log`, readable by the safeguarding role.

## Acceptance tests before a teen feature ships

1. An account with `age_band='unknown'` cannot insert a `club_members` row.
2. A `teen_young` account with no consent cannot insert one.
3. A `teen_young` account with `verified` consent can join a teen club but cannot join an `open_adult`
   room.
4. A `teen_old` account with `verified` consent can join a mixed event only when the room has two adults.
5. Revoking consent removes the account from every future room request on the next statement.
6. A learner cannot read another learner's `guardian_consents` row.
7. A browser cannot set `status='verified'`; only the service-role verification function can.
8. No learner-facing query selects a birth date.
9. An under-13 sign-up creates no profile row.
10. A policy-version change expires the consent and closes the community gate.

## Open legal questions

- What is the age of digital consent in each market, and does it differ from the age of majority?
- Is a guardian account required, or is a verified guardian email enough?
- May we keep a date of birth, or only an age band?
- What must a guardian be able to see, and what must remain private to the teen?
- How long may a revoked consent record keep the guardian's name and email?
- Does a school customer change the consent model (school as controller, guardian as consenting party)?
- What is the escalation route when a learner discloses harm or an adult attempts contact?

## Delivery order

1. Legal review of this document and the consent copy.
2. Add `age_band` with `unknown` default and a `set_my_age_band()` RPC; no community feature yet.
3. Add `guardian_consents` and the verification edge function; still no community feature.
4. Add `can_join_community()` and use it in `club_rooms` before the first room exists.
5. Add the teen UI and the guardian dashboard.
6. Add the two-adult room enforcement and recording consent.
7. Only then open a teen club.

Do not reverse steps 4 and 5. A UI that hides a room is not a gate; the predicate is.
