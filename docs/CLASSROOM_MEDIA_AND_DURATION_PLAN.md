# Classroom media and lesson duration — design note

Status: **implemented and on by default**. The media check, session clock, breakout panel and live
page sync each keep a `?name=0` off switch. The breakout panel stays off on the demo
`meet.jit.si` provider unless `?breakoutPanel=1` forces it. The existing
classroom already has camera, microphone, device selection, layout presets and four video providers;
the gap is not a missing WebRTC stack. The gap is that the room had no before-class check, no
session-length model and no recovery path when a long call degrades.

## 1. What the room has today

| Area | Present | Missing |
| --- | --- | --- |
| Video providers | Embedded Jitsi, PeerJS direct WebRTC, Google Meet link, Yandex Telemost link | Provider choice is a dropdown; no recommendation by class size, duration or network |
| Devices | Camera and microphone selects, device switch during a call | No pre-join preview, no microphone level meter, no speaker test |
| Mute | Mic and camera toggles, keyboard `M` and `V` | No push-to-talk, no noise-suppression choice, no teacher "mute all" or "ask to unmute" |
| Layout | Side-by-side, 50/50, top strip, video over lesson, video only, stage focus | No automatic layout by lesson length or stage |
| Stage timer | Per-slide `duration`, reset on slide change | No whole-session clock, no remaining-time warning, no break plan |
| Connection | 12-second PeerJS timeout banner | No quality indicator, no reconnect flow, no audio-first fallback |
| Recording / captions | None | No consent flow, no transcript, no captions |

The deck data already carries a duration: 1 873 decks say 60 minutes, 1 129 say 50, 100 say 55, 73 say
65, 16 say 90, 8 say 45 and 2 say 75. That is a lesson default, not a booking length.

Duration alone is not enough. **60 minutes is both a general lesson and a speaking club**, and a
speaking club is not a lesson with the same chrome. The profile must be keyed by `sessionType` plus
`durationMinutes`, not by the clock alone.

## 2. Session types

| Session type | Typical length | Grouping | Default camera | Default layout | Main tools |
| --- | --- | --- | --- | --- | --- |
| Spoken course | 15-30 min | 1:1 or small group | optional, on for greeting | stage focus | speaking turns, pronunciation, chat, reactions |
| General course | 60-90 min | 1:1 or group | on | side-by-side | lesson stage, board, answers, chat, notes |
| Speaking club (`COSYevents`) | 60 min | group | optional, audio-first | gallery / top strip | hand raise, reactions, breakouts, host prompts |
| Exam course | 90-120 min | 1:1 or group | on for speaking, optional for reading/writing | stage focus + screen share | exam timer, mock sections, board, chat |
| Long event (`COSYevents`) | 120-180+ min | group | optional, audio-first | screen share / stream | host stage, reactions, breaks, moderation |

A speaking club and a long event are **event mode**, not lesson mode: there may be no ten-slide deck,
no stage path and no grammar focus. The room should render a host stage, a countdown, a participant
gallery and the event controls, and should not pretend the event is a lesson.

## 3. Profiles by session type and length

The profile sets pacing, break cadence, camera expectation, layout and which tools appear. It must not
rewrite the deck.

| Session type | Length | Shape | Break | Camera default | Layout default |
| --- | --- | --- | --- | --- | --- |
| Spoken course | 15 min | check-in, one speaking task, wrap-up | none | optional | stage focus |
| Spoken course | 30 min | warm-up, input, practice, production, wrap-up | none | on for greeting, optional later | stage focus |
| General course | 60 min | two halves | one 5-minute break at ~30 | on | side-by-side |
| General course | 90 min | two 40-minute blocks | one break, optional micro-break | on, off during independent work | stage focus during tasks |
| Speaking club | 60 min | host intro, warm-up, two rounds, share-back, close | optional 5-minute stretch | optional, audio-first | gallery / top strip |
| Exam course | 90 min | two timed sections + review | one 5-minute break | on for speaking | stage focus + screen share |
| Exam course | 120 min | three timed sections + review | two breaks | on for speaking, off for reading/writing | stage focus + screen share |
| Long event | 120 min | two halves with a 10-minute break | one break | optional, audio-first | screen share / stream |
| Long event | 180+ min | 3-4 blocks, break every 45-50 minutes | fixed breaks | audio-first after the first block | screen share / stream |

Rules:

- A break is part of the lesson, not an interruption. The timer pauses, the stage stays, the chat
  stays, and the room says "break until 14:35".
- A long lesson defaults to **audio-first during independent work**, because camera fatigue is real
  and bandwidth is shared.
- The teacher can override every default. The profile is a starting point, not a lock.
- The profile is visible to the student before joining: "60 minutes · one break at 18:30".

## 4. Media lifecycle

```
permission -> device check -> lobby -> live -> degraded -> reconnect -> wrap-up
```

### 4.1 Before class: media check

A small overlay before entering the room:

- local camera preview, mirrored;
- microphone level meter (not a recording);
- speaker test tone with "I heard it" / "I did not hear it";
- camera and microphone selectors;
- network check (download/upload estimate and round-trip time);
- "Join with camera off" and "Join audio only";
- a one-line privacy note: the preview stays in the browser and is not recorded.

The check is skippable. It must work on phone: rear/front camera switch, permission recovery, and a
clear "allow camera and microphone in browser settings" path.

### 4.2 During class: controls that match the job

Student controls:

- mic mute/unmute, with a visible "you are muted" state;
- camera on/off;
- push-to-talk as an option for noisy rooms;
- device switch without leaving the call;
- "my audio is not working" opens the same media check;
- connection quality dot: good, unstable, audio-only.

Teacher controls:

- mute all, ask to unmute, lock student cameras;
- spotlight one learner, pin the board, switch to audio-only for the room;
- see who is unmuted, who is idle, who dropped;
- start a break, which pauses the session clock and shows a countdown to everyone;
- "audio-first" mode that keeps microphones and the stage but drops video to save bandwidth.

### 4.3 When it degrades

- PeerJS: show "reconnecting" instead of a silent frozen tile; retry the media call; keep the data
  channel and the lesson stage alive.
- Jitsi: keep the embed, show a "switch to audio-only" prompt, and offer the external-link fallback.
- Google Meet / Yandex: the link provider is the fallback when the embedded provider cannot recover.
- Never lose the lesson because the video failed: chat, stage, answers and the board are separate from
  the media call.

## 5. Session clock and pacing

The existing stage timer is per slide. A session clock is separate:

- starts when the teacher starts the lesson, not when the page opens;
- shows elapsed and remaining time;
- warns at 10, 5 and 1 minute;
- pauses during a break;
- compares actual stage time with the deck's stage durations;
- at wrap-up, feeds the existing timeline and the recap note.

The session clock is not a countdown that ends the call. It is a pacing instrument. The teacher can
extend, shorten or ignore it.

## 6. Data model

No new table is needed for a live clock: the session type, duration, group size and profile can live
in the room state and the existing PeerJS packets. The descriptor should come from the booking or
event record, not from a free-text URL parameter that any participant can change. A URL parameter is
acceptable for a preview page only.

A persisted lesson record is a separate decision. If the platform wants attendance, break history,
connection quality and recap acknowledgement after the room closes, it needs a `lesson_sessions`
table or an extension of the existing progress model. That decision belongs with the persisted recap,
not with this note.

## 7. Safety and privacy

- No recording by default. Recording, transcript and captions need explicit consent and a separate
  policy for teen accounts.
- The media check preview is local and is not uploaded.
- The teacher can mute all, but cannot unmute a student's microphone without the student's action.
- A founder observer is read-only and announced according to the safeguarding policy.
- Connection quality and device data are operational, not learning analytics.

## 8. Free provider fit

Checked against the providers' public terms on 2026-12-02. Limits change; re-check before a paid launch.

| Provider | Free shape | Hard limit | Embeddable? | Fit |
| --- | --- | --- | --- | --- |
| `meet.jit.si` public | Free, no account for guests | 95-minute meeting limit since 2026-10-09; **embedded calls disconnect after 5 minutes** | No, only a 5-minute demo | Do not use for production lessons |
| Self-hosted Jitsi | Free software; server and bandwidth are yours | None set by software | Yes, IFrame API | Best long-term for groups and long events if you can run it |
| 8x8 JaaS | Free Developer tier, 25 monthly active users | Paid tiers from about $99/month | Yes, same IFrame API | Best migration path if self-hosting is not ready |
| Google Meet free | 1:1 up to 24 hours; group 3+ 60 minutes; 100 participants | 60 minutes for group calls | No, external link | Good for 1:1; risky for a 60-minute group and unusable for 90+ |
| Yandex Telemost free | 40 participants, no time limit (official page) | 40 participants | No, external link | Strong for 60-120 minute groups and long events up to 40, where region and data policy fit |
| PeerJS direct | Free signalling cloud; media is peer-to-peer | No hard limit, but a browser handles roughly 5-10 connections well | Yes, already integrated | Good for 1:1 and 2-4 people; not a group SFU |
| Daily.co | 10,000 participant-minutes/month free | Then about $0.004 per participant-minute | Yes | Good for a pilot or a custom UI, not free at class scale |
| LiveKit Cloud | 5,000 WebRTC minutes/month free, 100 concurrent | Then paid | Yes | Good for a custom SFU pilot, not free at class scale |
| Whereby free | 1 room, 4 participants, 30 minutes | 30 minutes | Yes, paid product | Too small for a real class |
| Zoom free | 100 participants, 40 minutes | 40 minutes | No, external link | Too short for 60+ |

### What this means by session type

- **Spoken 15-30, 1:1:** PeerJS direct is the cheapest and needs no account. Google Meet 1:1 is the free fallback because it allows up to 24 hours.
- **Spoken 15-30, small group:** Google Meet free (60 minutes) or Yandex Telemost (40 participants, no time limit). PeerJS mesh is only safe for 2-4 people.
- **General 60, 1:1:** PeerJS or Google Meet 1:1.
- **General 60, group:** Yandex Telemost or self-hosted Jitsi. Google Meet free ends exactly at 60 minutes, which is the lesson length, so it is the wrong default.
- **General 90, group:** Yandex Telemost or self-hosted Jitsi/JaaS. Google Meet free cannot host a 90-minute group.
- **Speaking club 60, group:** Yandex Telemost or self-hosted Jitsi/JaaS. This is event mode, so the provider needs a gallery, hand raise and host controls.
- **Exam 90-120, 1:1:** Google Meet 1:1 (24 hours) or PeerJS.
- **Exam 90-120, group:** Yandex Telemost or self-hosted Jitsi/JaaS.
- **Long event 120-180+, group:** self-hosted Jitsi, JaaS, or Yandex Telemost up to 40. Daily/LiveKit only if the participant-minute bill is acceptable.

### Immediate correction

The current classroom defaults to `currentJitsiDomain = 'meet.jit.si'` and embeds it with the IFrame API. That is a demo path, not a production path: embedded `meet.jit.si` calls disconnect after five minutes, and public meetings now have a 95-minute cap. The default should become one of:

1. a self-hosted Jitsi domain;
2. JaaS with a JWT;
3. an external-link provider (Google Meet or Yandex Telemost), opened in a new tab.

This is a configuration decision, not a redesign of the classroom. Until it changes, the provider selector should label `meet.jit.si` as **demo only** rather than offering it as the normal choice.

## 9. Open-source shortlist with breakout rooms

The requirement is individual lessons, group lessons and breakout rooms, with open-source software and no licence fee. The shortlist is narrower than the general market:

| Project | Licence | Breakout rooms | Meeting UI | Weight | Verdict |
| --- | --- | --- | --- | --- | --- |
| **Jitsi Meet** | Apache 2.0 | Native; moderator creates, auto-assigns, sends participants, closes rooms | Complete | Medium; multi-component but documented | **Best fit for COSY** |
| **BigBlueButton** | LGPL-3.0 | Best in class: timed rooms, lock settings, broadcast to rooms | Complete classroom | Heavy; 8 vCPU / 16 GB for a comfortable 50-person room | Best if classroom tools matter more than embedding |
| **LiveKit** | Apache 2.0 | Not a built-in meeting feature; build rooms and tokens yourself | SDK only | Medium-high; you build the app | Best only if we want a custom SFU product |
| **Nextcloud Talk** | AGPL-3.0 | Yes, but needs the High-performance Backend | Complete inside Nextcloud | High; another platform | Only if COSY standardises on Nextcloud |
| **OpenVidu** | Apache 2.0 Community | Not yet in OpenVidu Meet; Jitsi still has the edge | Complete Meet app | Medium | Promising, not first |
| **Galene** | MIT | No real breakout rooms; subgroups only | Minimal | Low | Lightweight, but misses the requirement |
| **Element Call** | AGPL-3.0 | No built-in breakout rooms | Complete Matrix client | High; Synapse ops | Not first |

### Why Jitsi is the first choice

1. **It already fits the classroom.** The room already uses `JitsiMeetExternalAPI`; moving from `meet.jit.si` to our own domain keeps the integration and changes the host, not the architecture.
2. **Breakout rooms are native and scriptable.** The IFrame API exposes `addBreakoutRoom`, `autoAssignToBreakoutRooms`, `sendParticipantToRoom`, `joinBreakoutRoom`, `closeBreakoutRoom` and `removeBreakoutRoom`. We can build the COSY breakout panel on top of those commands instead of building a media product.
3. **Individual and group use the same room.** A 1:1 is a two-participant Jitsi room; a group is the same room with more participants and the breakout panel.
4. **It is fully open source.** Apache 2.0, no per-user or per-minute licence.
5. **It has the features a language lesson needs.** Screen share, chat, raise hand, mute moderation, recording through Jibri, optional E2EE, mobile apps.
6. **It scales by adding videobridges.** One server carries a modest room; more JVBs carry more rooms. That is a known, documented path.

Known limits to design around:

- The breakout room has no built-in countdown. COSY should own the timer and broadcast it in chat or in the room UI.
- Recording does not follow participants into breakout rooms. Record the main room, or start a separate recording per room if that becomes a requirement.
- Self-hosting is not zero-cost: server, bandwidth, TURN and updates. The software is free; the operation is not.
- The public `meet.jit.si` is not the deployment. Use our own domain with JWT authentication.

### Why not BigBlueButton first

BigBlueButton is the stronger classroom product: timed breakout rooms, lock settings, multi-user whiteboard, polls, shared notes and recording are built in. It is also heavier: a comfortable 50-person room wants roughly 8 vCPU and 16 GB, and the stack has more moving parts. Its UI is the classroom, which would compete with the COSY lesson workspace rather than sit inside it.

The honest split:

- **Jitsi** if COSY wants its own lesson UI, its own stage, its own board and a breakout panel it controls.
- **BigBlueButton** if COSY wants a ready-made virtual classroom and is willing to let that UI be the room.

For this platform, Jitsi wins because the lesson workspace already exists.

### Why not LiveKit first

LiveKit is excellent infrastructure, but it is not a meeting. It gives an SFU, SDKs and room primitives; breakout rooms, layout, chat, moderation and the join flow are application work. That is the right choice only if COSY decides to build its own media product. It is not the shortest path to individual lessons, group lessons and breakout rooms.

### The fully-free caveat

There is no production-grade, embeddable, open-source group video with breakout rooms that is free to operate at scale. The software can be free; the server, bandwidth, TURN relay and administrator time cannot. Self-hosted Jitsi is the closest to the requirement because the licence is free and the infrastructure can start small. JaaS is the managed escape hatch if operations become the bottleneck; its Developer tier is free to 25 monthly active users, then paid.

## 10. Embedded room and breakout control

The room is embedded in the classroom page. The student and teacher see and hear each other inside the
same page as the lesson stage, the board and the chat; there is no second tab and no external meeting
window. On desktop the lesson workspace sits beside the video column. On mobile the video becomes a
floating tile over the stage, using the existing `video-over-lesson` and `stage-focus` presets.

The maximum is **10 people**, so a single self-hosted Jitsi videobridge is enough. There are at most
**5 breakout rooms**, which for a full group is five pairs.

### What the COSY panel controls

The panel lives outside the Jitsi iframe, in the classroom page. It is the teacher's control surface:

- **Create rooms**: 2 to 5 rooms, with COSY names ("Pair 1", "Pair 2", ...), using `addBreakoutRoom`.
- **Assign**: manual drag or a "Move to" menu; auto-assign is available as a starting point.
- **Move**: `sendParticipantToRoom(participantId, roomId)` moves a participant from any room to any
  other room, including from one breakout room to another.
- **Open and close**: `joinBreakoutRoom` for the host, `closeBreakoutRoom(roomId)` to return a room to
  the main session.
- **Timer**: COSY owns the countdown because Jitsi has no built-in breakout timer. The timer sits in the
  classroom page, so it is visible while the participant is inside a breakout room.
- **Return**: `closeBreakoutRoom` for each room, then everyone returns to the main room.

### Keep Jitsi's own controls out of the way

Jitsi lets participants move freely between breakout rooms by default. For a paid class that is the
wrong default. Set:

```js
breakoutRooms: {
  hideAddRoomButton: true,
  hideAutoAssignButton: true,
  hideJoinRoomButton: true
}
```

The COSY panel then creates, assigns and moves. The host remains the only person who can change rooms.

### Leaving and rejoining

- `breakoutRoomsUpdated` is the source of truth for rooms and occupants. It carries each room's `id`,
  `jid`, `name` and participants.
- `participantLeft` removes the participant from the live map. Keep the assignment and show the seat as
  empty; do not silently collapse the room.
- `participantJoined` marks the participant as back in the main room. The panel offers **Return to
  room** if the old room is still open, or **Move to** another room. The default rejoin policy is
  `main-room`, so a returning learner is never dropped into a room without the teacher seeing it.
- If the host moves a participant who has just left, the move is queued and applied on rejoin only if
  the participant is still connected; otherwise the panel says "waiting for participant".
- If a room drops below two people, the panel flags it. The host can merge it with another room or move
  one participant across.

### Host position

The host normally stays in the main room and controls the rooms from the COSY panel. That keeps the
main room visible and avoids the Jitsi limitation where some participant context menus depend on the
host being in the same room. If the host joins a breakout, the panel stays available, but the move
commands should be verified on the chosen stable Jitsi release before release.

### Embedding details

- Use the existing `jitsi-container` and `JitsiMeetExternalAPI`; change the domain from `meet.jit.si`
  to the self-hosted host.
- Pass the participant display name and a backend-issued JWT. Do not put the JWT secret in the page.
- Keep the iframe at `width: 100%`, `height: 100%` inside the video column.
- The lesson stage, board and chat remain outside the iframe, so the learner can work without switching
  tabs.
- The iframe must allow camera, microphone, fullscreen and display-capture permissions.

### Implemented surface

`shared/js/classroom-breakout-panel.js` is the teacher-only panel. `classroom.html` loads it by
default on a self-hosted Jitsi or JaaS domain, and `?breakoutPanel=1` forces it on the demo
`meet.jit.si` provider for review. `?breakoutPanel=0` is the off switch. It is created after the
Jitsi iframe. With the panel on, the Jitsi options hide the native add-room, auto-assign and
join-room buttons, so the COSY panel is the only control surface. The panel owns the 5-room and
10-person caps, calls the Jitsi commands in this section,
subscribes to `breakoutRoomsUpdated`, `participantLeft` and `participantJoined`, and keeps a held
seat when a learner drops. Rejoining puts the learner back in the main room first; the held seat then
offers **Return to room**, which is the `main-room` rejoin policy above. The panel carries the
breakout countdown: 5/10/15/20 minutes, start, pause, resume, +1 minute and stop. Each snapshot goes
over the existing PeerJS data channel as a `breakout-timer` packet, so it reaches a learner whose
Jitsi iframe is inside a breakout room. `shared/js/classroom-breakout-timer.js` is the student card:
it keeps its own deadline between packets, shows the five-minute and one-minute warnings, and hides
on **Bring everyone back** or after the time-up card. The visual review page is
`prototypes/breakout-panel-preview.html`.

### Live page and answer sync

`classroom.html` makes the teacher the only page driver by default; `?liveSync=0` restores the old
free navigation. The student's Previous and Next buttons are disabled inside a live room,
`navigateSlide` refuses to run for a student, and `goToSlide` broadcasts a `slide` packet only from
a teacher or host. A student previewing a deck outside a room keeps the normal controls, so the
lesson viewer still works without a class. The student receives the packet and follows, with a
small **Following teacher** badge. Switching live sync off is a deliberate classroom policy, not a
rendering change.

Student exercise checks send an `answer-result` packet with the learner name, exercise id, value,
slide number and correctness. The host accepts that packet only when the flag is on and renders it in
`shared/js/classroom-live-answers.js`: the latest result per learner/exercise, a green or red badge,
the slide, a clear action and a collapse control. The feed is teacher-only and sits top-right; it is
not a grading record. Preview: `prototypes/live-sync-preview.html`.

The breakout panel now marks the room the teacher joined as **You are here** and offers **Back to
main room**, which calls `joinBreakoutRoom` with no argument. Closing or removing the room the teacher
is in returns to the main room first. That is the difference between "be in a room" and "be in none
of the rooms" without closing the room for learners.

## 11. First slices




1. **Session descriptor and profile resolver**: `sessionType` + `durationMinutes` + `groupSize` ->
   camera policy, layout, break plan and visible tools. The pure module now exists at
   `shared/js/classroom-session-profile.js` with `tests/classroom-session-profile.test.js`; no
   production page uses it yet. This is the object every later slice reads.
2. **Media check overlay**: local preview, mic meter, device selectors, join camera-off
   and join audio-only. No new table. This prevents the most common first-minute failure. Implemented
   in `shared/js/classroom-media-check.js`, wired by default with `classroom.html?mediaCheck=0` as the
   off switch, with the standalone preview `prototypes/media-check-preview.html` and tests
   `tests/classroom-media-check.test.js`.
3. **Session clock and break plan**: 15/30/60/90/120/180+, pause on break, warnings, and a shared
   countdown. Uses the profile, not the deck alone. Implemented in
   `shared/js/classroom-session-clock.js`, wired by default with `classroom.html?sessionClock=0` as
   the off switch; the host broadcasts a `session-clock` packet and students mirror it. Preview:
   `prototypes/session-clock-preview.html`; tests: `tests/classroom-session-clock.test.js`.
4. **Breakout panel**: create rooms, auto-assign, move a participant, open and close rooms, and run a
   COSY countdown, using the Jitsi IFrame breakout commands on the self-hosted domain. Implemented in
   `shared/js/classroom-breakout-panel.js`, on by default on a real Jitsi domain and forceable on
   `meet.jit.si` with `?breakoutPanel=1`; `?breakoutPanel=0` is the off switch. The student card is
   `shared/js/classroom-breakout-timer.js`. Preview: `prototypes/breakout-panel-preview.html`;
   tests: `tests/classroom-breakout-panel.test.js` and `tests/classroom-breakout-timer.test.js`.
5. **Event mode**: a host stage, participant gallery, countdown, reactions, hand raise and break
   controls for speaking clubs and long events, without the ten-slide lesson chrome.
6. **Connection quality and reconnect**: a quality dot, a reconnect state, and an audio-only fallback.
7. **Teacher media controls**: mute all, ask to unmute, lock cameras, audio-first room mode.
8. **Persisted session record**: attendance, breaks, quality and recap acknowledgement. Needs a table
   and a retention decision.

## 12. Open decisions

- Which provider is the default for 1:1, small group and large group? PeerJS is direct but has a soft
  limit; Jitsi is the safer group default.
- Does a 120-minute exam lesson count as one lesson or two blocks in progress and billing?
- Are breaks teacher-controlled, student-visible, or both?
- Do we need captions/transcript at launch, or only a recording-consent path?
- Is the session clock authoritative for attendance, or only a pacing aid?
- Which COSYevents event types map to `speaking-club` and which to `long-event`? Game and cinema
  evenings are long events; a 60-minute speaking club is not.
- Should event mode reuse the same room URL and role model, or a separate event page?

## 13. Acceptance for the first slice

- Works at 360 px and 1280 px.
- Camera preview never leaves the browser.
- Permission denied, no device and device-in-use each have a clear recovery message.
- Joining with camera off or audio only works without a second permission prompt.
- The overlay is behind a URL flag and does not change the default classroom.
- A reviewer can open a preview page and see the good, denied and audio-only states.
