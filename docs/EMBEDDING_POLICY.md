# Embedding external media

A lesson can play a video or a track from YouTube, Vimeo, Spotify or SoundCloud. This note records
what the code does, why that is the low-risk way to do it, and what is still the author's job.

Not legal advice. The rules below are the platform terms as they are commonly read; a lawyer
reviews the wording before it goes into a contract.

## What the code does

| Choice | Why |
| --- | --- |
| Only the platform's own player, through an id | The file is never downloaded, copied or re-hosted. The platform serves it, keeps the advertising and the analytics, and its terms allow the embed player. |
| `youtube-nocookie.com` | The same player, without the advertising cookie before playback. |
| A poster button, not a live iframe | Nothing is requested from the third party until the learner presses play, so opening a lesson sets no third-party cookie. A class that never plays the clip leaves no trace at the provider. |
| A fixed provider list, checked twice | `embed()` refuses an unknown provider at build time, and the click handler re-checks the URL before it becomes an iframe. A lesson file cannot smuggle in another site. |
| A Sources block built from the embeds | Every clip is cited at the end of the deck: title, author, platform, duration, and the page it plays from. The block is generated, so a citation cannot be forgotten or go stale. |

The element:

```xml
<cosy-embed provider="youtube" id="dQw4w9WgXcQ" title="Ordering coffee in Paris"
            by="Easy French" minutes="6" start="42"/>
```

In Python:

```python
from week_decks.common import embed
embed('youtube', 'dQw4w9WgXcQ', 'Ordering coffee in Paris', by='Easy French', minutes=6, start=42)
embed('spotify', '4uLU6hMCjMI75M1A2tKUQC', 'Café jazz', kind='playlist')
embed('soundcloud', None, 'Interview', url='https://soundcloud.com/channel/track')
```

`Deck.xml()` collects every embed in the deck and writes one `<cosy-sources>` block on the last
slide, above the picture credit. A deck with no media gets no block.

## What is fine, what is not

Fine:

- Embedding a public video or track with the platform's player and naming the author.
- Embedding your own uploads.
- Embedding openly licensed material (CC BY, CC BY-SA) with its attribution, which the Sources
  block carries.
- Playing a clip in a live online class through the same player.

Not fine, and not possible with this element:

- Downloading the media, converting it, or serving the file from our own domain.
- Embedding a page that wraps someone else's file, or a player that strips the advertising.
- Pointing an iframe at an arbitrary URL. The provider list exists to stop exactly this.
- Embedding content that itself infringes copyright, whatever the player.

## Privacy

Embedding is a transfer of personal data: the learner's IP address and device details reach the
provider. That is why the player waits for a click and why YouTube goes through the no-cookie host.
A German court (LG München I, 20 January 2022) held that embedding a YouTube player without consent
violated the GDPR, and the click-to-load pattern is the usual answer to it.

Two things still belong to the product, not to this code:

- The privacy notice should say that playing an embedded clip contacts YouTube, Vimeo, Spotify or
  SoundCloud, and that the provider may set its own cookies from that point.
- A teacher who assigns a clip should be able to see who published it and under what licence. The
  Sources block gives them the title, the author and the link.

## What the author still has to do

1. Use a clip you have the right to use, or one published under a licence that allows it.
2. Fill `title` and `by` honestly. They are the citation.
3. Check the clip plays with embedding enabled. A video whose owner disabled embedding shows an
   error in the frame; the deck cannot detect that.
4. Keep the clip short and the task specific: one listen for gist, one for detail, then the
   transcript. A six-minute video with no task is not a listening lesson.
