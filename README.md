# Mhaephor

The Silent Witness · The Unwritten

A cinematic archive. Films are embedded from the approved public YouTube channel; no source video files are hosted here.

## Content
Use strict JSON. The manifest at `content/index.json` lists numbered volumes in order for each category. Each volume supports at most 100 entries; add `films-2.json` or `chronicles-2.json` when needed. Entry fields: stable lowercase-hyphen id, optional verified ISO release date, title, optional preview, paragraphs array, public and sourceConfirmed flags. Film entries also require an exact 11-character YouTube ID and format (film or short); one film can be marked featured. Verification of public channel ownership and visibility is required before adding a release; leave date and preview absent if not verified. The frontend rejects malformed volumes and duplicate IDs. Keep the existing design and only update content records and the corresponding RSS entries. Never include unpublished drafts, private information or contact details in content metadata.
