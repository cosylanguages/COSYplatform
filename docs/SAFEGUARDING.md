# Safeguarding and community safety

Status: policy proposal for review. This is not legal advice. A lawyer in each market we serve must
review the consent, retention and child-safety rules before a teen community feature ships.

## Why this exists

COSY is a language-learning community for adults and teenagers. The product is deliberately warm:
teachers are language lovers, mistakes are welcome, and the classroom is meant to feel like a small
club rather than a software product. That warmth creates a duty of care. A friendly space for adults is
not automatically a safe space for a 15-year-old, and a speaking club is not automatically safe because
it is about languages.

This policy covers three products:

- language learning and teaching;
- speaking clubs, for learning, maintenance and company;
- COSYmagazine, including its comments and contributor programme.

## The non-negotiables

1. **No under-13 accounts.** COSY is for teenagers and adults. If a user says they are younger, the
   account is paused and the guardian is contacted.
2. **Teens are not in adult one-to-one spaces.** A minor never has a private audio, video, chat or
   direct-message room with an adult who is not their named teacher, and even then the room follows the
   teacher boundary rules below.
3. **Two adults in every teen group room.** At least one host and one moderator, or two co-hosts, are
   present before a teen room opens. A room with one adult and no moderator does not start.
4. **Consent before recording.** No club session is recorded, transcribed or clipped without a clear
   in-room consent step from every participant, including a guardian for a teen.
5. **Report and block are always one click away.** Every profile, message, room and magazine comment
   has a report action. Every user can block any other user without asking a moderator.
6. **The audit trail is real.** Access changes, moderation actions and consent records are written to
   append-only tables and are readable by the safeguarding lead, not only by the founder.
7. **No pay-to-contact.** A learner cannot buy a direct line to a teacher or another learner. Lessons
   and clubs are booked through the platform, not through private social accounts.

## Age bands and onboarding

We ask for a date of birth once, at sign-up. We derive an age band and keep the band. We keep the date
only if a market requires it, and we delete it when it is no longer needed.

| band | age | onboarding | default community access |
|---|---|---|---|
| teen-young | 13-15 | guardian consent; guardian email verified; display name must be a pseudonym | moderated group clubs only; no direct messages; no public profile discovery |
| teen-old | 16-17 | guardian consent; guardian email verified | moderated group clubs; may join a public club listing; no adult one-to-one |
| adult | 18+ | standard terms | clubs and messages under the community rules |

Rules that apply to every band:

- Display name is a name the learner chooses. It must not contain a school, a home address, a phone
  number or a social handle.
- A profile photo is optional. Teens see a generated avatar by default and must opt in to a photo.
- A teen profile is not indexed, is not shown in a public member directory, and cannot be found by
  searching a full name.
- A guardian can request a copy of the teen's account data and can ask us to close the account.
- A teen can ask for a quiet, text-only or asynchronous alternative to any live club.

### Guardian consent

The consent screen states what the teen can do, what is stored, who can see it, how long it is kept,
and how to withdraw consent. Consent is recorded with:

- who consented (`guardian_name`, `guardian_email`);
- when (`consented_at`);
- what version of this policy they accepted (`policy_version`);
- how the guardian email was verified.

Withdrawal pauses the teen's community access immediately. It does not delete lesson progress unless
the guardian asks for deletion.

## Teacher and host standards

A teacher or club host is a trusted adult, not a friend, therapist or private tutor operating off the
platform.

Before a teacher or host can teach a teen or host a teen club:

- identity verification;
- two references;
- a background check where the market provides one;
- safeguarding training, renewed annually;
- a signed teacher code of conduct;
- agreement to the two-adult rule and to the reporting duty.

In a lesson or room:

- teach in a platform room with the camera and microphone controls the platform provides;
- do not ask a learner for a phone number, social handle, home address or private photo;
- do not move the relationship to WhatsApp, Telegram, Discord or a personal Zoom;
- do not give a learner a lift, meet them alone, or accept money outside the platform;
- keep feedback about the language, not about the learner's body, clothes, accent or background;
- end a conversation that turns personal and report it;
- if a learner discloses harm, listen, do not investigate, and escalate to the safeguarding lead.

## Speaking clubs

### Room types

| room | who | rules |
|---|---|---|
| open club | adults | host, room rules, report and block, recording consent if recorded |
| teen club | 13-17 | two adults present, guardian consent, pseudonymous display names, no direct messages |
| mixed community event | adults and 16-17 with guardian consent | two adults present, visible group chat only, no breakout rooms, recording off by default |
| practice pair | two adults | scheduled by the platform, room rules visible, either person can leave and report |
| teacher lesson | teacher and learner | the lesson room; for a teen, guardian may observe; no private channel outside the platform |

A 13-15 year old is not placed in a mixed adult event. A 16-17 year old may join a mixed community event
only with guardian consent, two adults present, and no private breakout.

### Room lifecycle

1. **Before:** the host writes the topic, the language, the level and the room rules. The platform shows
   the age band and whether the room is recorded.
2. **Waiting room:** participants enter a waiting room. The host admits by display name. A blocked user
   cannot be admitted to the blocker's room.
3. **Live:** the host can mute, remove, lock the room and end it. Every participant sees Report and Leave.
4. **After:** the host records a one-line outcome (attended, no-show, incident). Incident notes go to the
   moderation queue, not into the public lesson record.

### Recording and transcripts

Recording is off by default. If the host turns it on:

- every participant sees a persistent recording banner;
- each participant must consent before their audio or video is captured;
- a teen needs guardian consent recorded before the room opens;
- a participant who declines can still attend, but the host must either not record or remove that
  participant from the recording;
- recordings are private to the host and the safeguarding lead, are not used for marketing, and are
  deleted after 30 days unless a specific incident requires preservation;
- clips for COSYmagazine require a separate written consent from every person in the clip, and a
  guardian's consent for a teen.

## COSYmagazine

The magazine is a publication, not a social network.

- Comments are moderated. There are no direct messages and no follower graph.
- A teen contributor needs guardian consent and editorial approval. We do not publish a school, a
  precise location or a contact detail.
- We do not publish a learner's image without written consent, and we do not publish a teen's image
  without guardian consent.
- Articles about sensitive topics carry a content note.
- Corrections are published, not quietly edited.
- Sponsored content is labelled. We do not accept advertising from gambling, alcohol, diet or
  cosmetic-surgery brands.

## Reporting and moderation

### Report categories

Harassment, hate speech, sexual content, adult-to-teen contact, self-harm or suicide risk, threats of
violence, doxxing, spam or scam, impersonation, and "something else".

### The flow

1. The reporter chooses a category and can add a note. The platform snapshots the message, room and
   profile context so the evidence survives a deletion.
2. The reporter sees a confirmation and a link to the community guidelines. The report is confidential.
3. Urgent categories (adult-to-teen contact, self-harm, threats) page the safeguarding lead immediately.
   Other reports enter the queue within 24 hours.
4. A moderator can warn, mute, remove a message, suspend a room, suspend an account or ban an account.
   Every action writes an audit row with the reason.
5. The reporter and the reported person are told the outcome, unless telling the reported person would
   identify the reporter.
6. An appeal goes to a second moderator, never the moderator who made the first decision.

### Target response times

| category | first response | resolution |
|---|---|---|
| adult-to-teen contact, threat to life, self-harm | immediately, within 1 hour | same day |
| sexual content, hate speech, doxxing | 4 hours | 24 hours |
| harassment, scam, impersonation | 24 hours | 72 hours |
| something else | 48 hours | 7 days |

### Blocking

Blocking is immediate and does not require a moderator. A block hides both profiles from each other,
prevents invitations and messages, removes the blocked person from the blocker's rooms, and prevents
the blocked person from joining a room the blocker hosts. A teen can block an adult without giving a
reason.

## Inclusion and the cosy classroom

Safeguarding is also about not being made small.

- We do not treat the native speaker as the ideal learner or the ideal teacher.
- We do not correct a learner's accent into a single "correct" accent.
- We do not use a learner's nationality, religion, disability, gender, sexuality or family as a
  grammar example without care.
- We make room for silence, for reloading, for text instead of speech, and for "I need a break".
- We call people by the name and pronoun they choose, and we make those fields optional.
- We do not tolerate "jokes" that target a group. The moderation categories do not have a humour
  exception.
- Lessons and clubs are accessible: captions, transcripts where consent allows, keyboard navigation,
  readable contrast, and no colour-only meaning.

## Data and retention

- Collect the minimum: age band, guardian consent, display name, language goals.
- Do not sell data. Do not use teen data for advertising. Do not build a public profile graph.
- Message and room chat retention: 30 days by default, longer only for an open incident.
- Recording retention: 30 days, longer only for an open incident.
- Moderation records: 12 months, then aggregated.
- Consent records: as long as the account is open, plus the legal minimum.
- Deletion: a learner or guardian can request account deletion. Lesson progress can be deleted with the
  account. Incident records can be retained only as long as the law requires.
- Access to moderation and consent data is role-based and audited. The founder role is not a substitute
  for a safeguarding role.

## What must be built

| area | minimum database | minimum UI |
|---|---|---|
| age band and consent | `profiles.age_band`, `guardian_consents`, `policy_version` | sign-up age step, guardian consent screen, withdrawal |
| blocking | `user_blocks` with blocker/blocked and reason (built) | block action on the teacher card and in the teacher's student table, with a block list in both workspaces (built); profile and room next |
| reporting | `moderation_reports` (built), `moderation_actions`, evidence snapshot | report form on the teacher card and the teacher's student table, plus the founder queue (built); other surfaces next |
| clubs | `club_rooms`, `club_members`, `club_messages`, room state | create room, waiting room, host controls, room rules |
| recording | `recording_consents`, retention job | recording banner, per-person consent, delete date |
| moderation | queue, assignment, SLA, appeal | moderator workspace, not founder-only |

Every table needs RLS, an audit trigger for staff actions, and a test that a learner cannot read another
learner's report or consent record.

## Phased delivery

### Phase 0 - now

- Publish this policy and the learner-facing guidelines.
- Add a named safeguarding lead and a reporting inbox.
- Add the teacher code of conduct to onboarding.
- Do not open teen community features before Phase 1.

### Phase 1 - age and consent

- Add `age_band`, guardian consent and policy version.
- Gate teen accounts from direct messages and public discovery.
- Add block and report buttons to profiles and lessons, even before clubs exist.
- Add a moderation queue and an audit trail.

### Phase 2 - clubs

- Room creation, waiting room, host and co-host, room rules, mute/remove/lock.
- Age-banded room types and the two-adult rule enforced in the database, not only in the UI.
- Chat retention and incident notes.

### Phase 3 - recording

- Consent capture, recording banner, retention job, guardian consent for teens.
- A written clip-consent flow for COSYmagazine.

### Phase 4 - assurance

- Moderator training and a second-review appeal.
- Quarterly safeguarding review with metrics.
- External review before opening mixed teen/adult events.

## Metrics we will publish internally

- percentage of teen accounts with verified guardian consent;
- percentage of teen club rooms with two adults present;
- median time to first moderation response, by category;
- repeat-incident rate by account;
- percentage of recorded sessions with complete consent;
- deletion and retention job success;
- number of reports that led to an appeal and the appeal outcome.

## Open questions for legal review

- The age of digital consent and the guardian-consent method in each market we serve.
- Whether a background check is available and lawful for a teacher or host in each market.
- Whether we may retain a date of birth, or only an age band.
- How a teen's privacy interacts with a guardian's request to read messages.
- Whether a recording can be kept longer than 30 days for a safeguarding investigation.
- Which regulator or authority receives a report when a learner is at risk.

## Related documents

- `docs/COMMUNITY_GUIDELINES.md` - the learner-facing version.
- `docs/AGE_AND_CONSENT_DESIGN.md` - the age-band, guardian-consent and enforcement design.
- `docs/DATABASE.md` - the access-control model.
- `AGENTS.md` - repository notes.
