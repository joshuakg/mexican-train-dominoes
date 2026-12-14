# X.Y.0 — theme

<!-- Copy to docs/releases/X.Y.0.md and add a row to the Releases table in
ROADMAP.md. The theme is two or three words ("short game", "languages").
Guidance lives in comments like this one; delete each as its section fills. -->

**Status:** planned

<!-- planned → in progress → in review (submitted YYYY-MM-DD) → released.
Update the ROADMAP table whenever this changes. -->

[Roadmap and all releases](../../ROADMAP.md#releases) · [Store listing](../store-listing.md)

## What's in it

<!-- The plan. Lead with the headline: the change worth the What's New
headline. Then a bullet per change, naming the files involved.

Say whether this is a minor (store build) or a patch (OTA) and why. Only a
minor shows up as an update on the store; a patch must never change native
code — see "Versioning and OTA updates" in the README.

End with "Deliberately not in X.Y:" and what was considered and dropped, so it
doesn't get proposed again next time. -->

## Implementation notes

<!-- Written once the code is done: what a future reader needs that the code
doesn't say — gotchas, why it is built this way, what was tried and failed. -->

## What's New

<!-- Required in every language the listing has. The shape: a short headline
line, a blank line, then two to four bullets. Translations Claude writes are
drafts until a native speaker has read them — keep that on the checklist.

English (U.S.) only until the first language release (ROADMAP.md). When the
listing gains a language, add its heading here, in the template too. -->

### English (U.S.)

>

## Store listing changes

<!-- Changes to names, subtitles, keywords, descriptions, App Review notes or
the Play listing: make them in docs/store-listing.md, list them here. "None"
is a fine answer. Everything except promotional text only changes with a
version submission, so changes ride with this release. -->

None.

## Release checklist (outside the code)

- [ ] The previous release has cleared review and is live.
- [ ] What's New written in every language above; translations reviewed by a
      native speaker.
- [ ] Screenshots — check each slot's required sizes in App Store Connect
      first, then capture. Only if the UI visibly changed.
- [ ] App Store Connect: `npm run release:asc -- X.Y.0` to see what would
      change, then `--apply`. It creates the version and sets the listing
      text, What's New, App Review notes, screenshots and build from the
      docs and `screenshots/`. Run it again after the build has uploaded,
      to attach it.
- [ ] Metrics: `npm run metrics:pull && npm run metrics:ranks` before
      submitting, and again about two weeks after going live — note the
      before/after under Implementation notes.
- [ ] `npm run version:minor`, then `npm run build:submit`.
- [ ] Status updated here and in the ROADMAP table.
