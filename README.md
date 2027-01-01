# Mhaephor

The Silent Witness · The Unwritten

A cinematic archive. Films are embedded from the approved public YouTube channel; no source video files are hosted here.

## Content
Use strict JSON. The manifest at `content/index.json` lists numbered volumes in order for each category. Each volume supports at most 100 entries; add `films-2.json` or `chronicles-2.json` when needed. Entry fields: stable lowercase-hyphen id, optional verified ISO release date, title, optional preview, paragraphs array, public and sourceConfirmed flags. Film entries also require an exact 11-character YouTube ID and format (film or short); one film can be marked featured. Verification of public channel ownership and visibility is required before adding a release; leave date and preview absent if not verified. The frontend rejects malformed volumes and duplicate IDs. Keep the existing design and only update content records and the corresponding RSS entries. Never include unpublished drafts, private information or contact details in content metadata.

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
