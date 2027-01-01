# Mhaephor

*The Silent Witness · The Unwritten*

> Perhaps I am all that I could have been.  
> Perhaps I am something yet unwritten.

The archive is a quiet place for cinema, literature and the questions that remain when a story ends. Images become reflections; a few words can hold an entire silence. Here, the visual and the written meet in an exploration of philosophy, mythology, imagination and the human condition.

[Enter the archive](https://mhaephor.github.io/) · [Watch the films](https://www.youtube.com/@mhaephor) · [Subscribe via RSS](https://mhaephor.github.io/feed.xml)

## The archive

- **Films:** cinematic works and short visual narratives from the verified public Mhaephor YouTube channel. The archive includes *They Are Already Watching*, *Something Yet Unwritten*, *There Is Still So Much to Discover*, *The Silent Witness · The Unwritten* and *2027 — A New Year. An Unwritten Eternity*.
- **Chronicles:** a dedicated written archive for verses, reflections and stories as they are released. This shelf remains unwritten until an approved work is available.

The cinematic presentation is built with an original Mhaephor emblem and a restrained obsidian, violet and ivory palette. The site uses a lightweight, static archive. Films are embedded through the privacy-enhanced YouTube player only after a visitor selects Play; no source video files are hosted here.

## Archive structure

| Path | Purpose |
| --- | --- |
| [`index.html`](index.html) | The public archive and navigation |
| [`assets/archive.css`](assets/archive.css) | Visual identity and responsive layout |
| [`assets/archive.js`](assets/archive.js) | Safe rendering, content validation and film playback |
| [`content/index.json`](content/index.json) | The ordered, numbered content-volume manifest |
| [`content/films-1.json`](content/films-1.json) | Published film records |
| [`content/chronicles-1.json`](content/chronicles-1.json) | Written archive records |
| [`feed.xml`](feed.xml) | Public RSS syndication |

## Editorial contributions

Every editorial PR should contain exactly one approved post or film entry and its corresponding RSS metadata. Begin with the current master, use strict JSON, respect the existing layout and separate content changes from core code changes.

1. Verify the title, approved preview or written content, public source, and actual release metadata. Never invent a date, lore, timestamp or source; never include private identity links.
2. Update the relevant numbered volume. The manifest lists each volume in order per category. Each supports at most 100 entries; create `films-2.json` or `chronicles-2.json` and update the manifest when rollover is necessary.
3. Preserve stable IDs and existing records. Each entry has a lowercase-hyphen ID, title, paragraphs array, and `public` and `sourceConfirmed` flags; when verified, add an ISO release date and preview. For films require an exact 11-character YouTube ID and format (`film` or `short`); only one film may be featured. Check the source is a confirmed, visible Mhaephor public release. Leave unknown metadata absent or null where supported; do not replace it with fabricated values.
4. Update RSS using the stable canonical fragment URL and GUID. Keep all previous data, links and design intact. Do not add unpublished drafts, private information or contact details.
5. Open a single-entry PR, verify the exact diff and allow the archive visual/privacy and RSS consistency checks to pass before merging. Review the live archive and feed following publication. Core schema, player, validation, styling and tests belong in separate developer PRs.

The frontend rejects malformed volumes and duplicate IDs. Editorial changes do not include layout code, workflow changes or uploaded source video.

## Verified publication metadata

Optional fields shared by the brand sites (examples below are placeholders for structure, not publication evidence):

```json
{
  "published_at": null,
  "website_published_at": null,
  "social_publications": []
}
```

- `published_at`: original actual public release timestamp, ISO 8601 `YYYY-MM-DDTHH:mm:ssZ` or explicit numeric timezone offset. Keep null/absent when exact time is unverified. Do not use the scheduled slot, Git commit time, website backfill time, guessed midnight, or date-only precision.
- `website_published_at`: independently verified first website publication timestamp; null/absent until the actual website release is confirmed. Never overwrite original release metadata on a backfill.
- `social_publications`: one object per confirmed platform post (up to 20; distinct posts on the same platform are allowed, duplicate permalinks including aliases are not), keys exactly `platform`, `url`, `published_at`. Use lowercase IDs (youtube, instagram, facebook, tiktok, threads, x, bluesky, pinterest, tumblr, telegram, reddit, linkedin, substack). URL must be the actual public post permalink without tracking tokens. Exact time may be null. Verify the original Mhaephor-branded release, account ownership and safe public URL manually; the format validator does not establish ownership. Never link personal identities, private posts, third-party or business accounts. Supported permalink shapes are defined in `assets/archive.js`; ask for developer review of additional formats instead of bypassing validation.
- Retain the existing optional legacy `date` field for date-only verified history. Do not add fabricated time to historical records. The UI normalizes exact timestamps to UTC while its machine-readable `datetime` retains the source offset. Publication links are unobtrusive and make no external requests until selected.
- For every new public record keep the corresponding RSS item with its stable canonical fragment link and GUID. When verified `published_at` exists include `<pubDate>` in RFC 822/1123 UTC format for that exact instant (JavaScript `new Date(published_at).toUTCString()`). Otherwise omit `pubDate` rather than inventing it. Do not change historic GUIDs or replace original time with website publication time. CI checks RSS consistency without writing feed files.

All changes to schema/player/tests require a separate developer PR. Editorial records and the RSS metadata remain reviewed content-only changes. Never merge an unverified public time.
