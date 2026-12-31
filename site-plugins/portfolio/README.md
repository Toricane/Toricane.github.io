# Portfolio plugin

Site-specific Quartz components, transformers, RSS, and agent-readable Markdown.

## Editorial significance

Projects and awards use three editorial tiers: **spotlight** is central to
understanding Prajwal's work or achievements; **featured** merits a deliberate
second look; **standard** belongs in the complete record without a visible tier
label. These express editorial emphasis, rather than a numerical prestige score.
Consider personal ownership, technical decisions and iteration, supported results,
distinctiveness, and personal or historical meaning. Prizes, adoption, dollar
amounts, and recency provide context; none alone determines a tier. Related project
and award entries can have different tiers because they emphasize different facts.

The opening project selection currently uses the six most recent spotlight
projects. A spotlight designation does not guarantee an opening card. Authored
home chapters and milestone links are curated independently; their inclusion does
not require matching collection tiers. Changing how the opening six are selected
requires a deliberate update to the selection rule and maintenance documentation.

## Home page

For content edits, start with [HOME-MAINTENANCE.md](HOME-MAINTENANCE.md). It is the
agent runbook for deciding whether a new entry needs a curated home edit and for
keeping existing claims in sync. This section documents the implementation.

`Home`, `HomeProjects`, and `HomeChapter` in `src/components/Portfolio.tsx`
render a scrolling story that starts with an interactive Vancouver harbour.
Three server-rendered links lead to selected projects, About and Awards.
The intro, profile facts and chapter headings come from `content/index.md`.
The sticky story guide reads the rendered sections.

`src/components/Harbour.tsx` emits the bitmap lettering and accessible controls.
`src/harbourLight.ts` estimates solar elevation over False Creek from the current
UTC timestamp and Vancouver coordinates. The sky, snowline, foliage and city
lighting follow the time and season independently of the site theme.
Seasonal palettes blend across the sky, glass, mountains and water. Spring
petals, summer sailboats, autumn leaves and snow are artistic seasonal cues.
Reduced motion suppresses falling particles.
`src/harbourLandscape.ts` caches the skyline, mountains and trees between
lighting updates every ten seconds and rebuilds them on resize.
`src/harbour.ts` autoplays the scene at up to 18 fps. The ferry reverses
automatically and an orca surfaces periodically. Playback stops when paused,
offscreen or in hidden tabs. Reduced motion slows playback and limits it to
10 fps. The scene uses no external services or animation libraries.

The footer and no-script homepage use 720 × 155 pixel illustrations
in `content/assets/harbour-{day,night}.png`. Home layout and scene styles are
in `src/styles/_harbour.scss`. The biography, selected work, photo essays and
other chapters use `src/styles/_home.scss` with the base rules in `portfolio.scss`.

Selected projects come from published entries with `significance: spotlight`,
sorted by recency and capped at six. `homeContent.ts` projects each entry's first
published **Role and constraints** and **Result** paragraphs into file metadata at
build time. A compact six-card overview leads directly into the authored chapters.
Standalone project actions in those chapters identify which projects already
have a full story; inline mentions and archive links do not. The authored
`## More selected work` heading places the remaining selected projects after the
main photo essays. Each row aligns project, contribution and result on desktop
and stacks them on mobile.
These summaries show contribution, result, date and affiliation, falling back to
the description when a contribution is missing. Absent results and an empty
additional-work section are omitted. No exclusion list of project slugs is needed.
Modals and full-page entry URLs remain available.

The Browse by interest control changes the overview cards. Each interest
previews the first three published projects from its shared list in
`src/projectFocus.ts`. Explore all projects carries that interest to the archive
as `?focus=…`. The home selection can also be shared with the same parameter.
The chronological rail, authored chapters, and contribution/result summaries
keep their own data and editorial order.

The result projection keeps the first sentence of the first published Result
paragraph. Write that sentence so it is accurate on its own, including any
qualification essential to interpreting the outcome. Authoring placeholders are
never used as home copy. The body headings are the source of these summaries;
the optional `role` and `outcome` frontmatter fields do not populate them.

The rest of the narrative lives in `content/index.md`. Each `##` heading becomes
a chapter and `###` subsections become responsive groups. The first paragraph
supplies the hero sentence. The other introductory paragraphs form the biography,
except for the contact line identified by its email link.

An image-only paragraph before the first `###` in a regular chapter creates a
photo essay. The first photo leads and an optional pair of supporting images
shares the row below it. On desktop, the photos sit beside the text. On mobile,
the photos follow the introduction. Images placed inside the `###` groups stay
with their headings in the illustrated columns. The Markdown export inserts
selected projects after the introduction and inserts the additional summaries at
the same authored heading, using the same coverage rule. Private LinkedIn exports and the resume source are
not read by the build. Home images use `small/` and `preview/` sources; the first
coverflow photo is eager/high-priority and other images are lazy with reserved
geometry. Text remains immediately available throughout the document; there is
no JavaScript reveal step or estimated-height chapter placeholder.

The homepage graph uses all dated project inputs, colors, branches, hiatuses,
and nodes from the full timeline, including projects outside the selected six.
The graph represents the whole history; its nodes are not selected-story row
connectors. It stays in a 28px rail on mobile, a 52px rail at intermediate widths,
and a 48px left margin at 1440px and wider.

The rail spans the overview heading, cards, and archive links at every width.
At wide desktop sizes, its insets follow the overview's content padding rather
than fixed offsets into the cards. Archive routes use quiet text links. Detailed
chapters and additional summaries use the full section width below the rail.

The home photo stack advances every six seconds while visible. The front print moves behind the other photos. Only the front print is interactive. Swipe or use the arrow keys to navigate. Hover and focus
within the photo strip, hidden tabs, and overlays suspend it. Pause stops it
until Play is chosen. The lead image uses a 3:2 area with a separate caption.
The portrait award photo fits inside that area without cropping.
Reduced motion uses instant transitions. Navigation
cleanup disconnects its observer and removes timers and listeners.
Previous, pause/play, and next controls sit below the photo. The arrows wrap at
either end of the home reel. The entry galleries retain their multi-image layout.
Linked photos show a View story cue and open the corresponding project or award.
Chapter image-only paragraphs become captioned figures with a keyboard-accessible
expand control. The original
image loads only on expansion; the small preview stays in the page. Scoped uses
a CSS-only crop to emphasize the interface at phone width. Spelling Garden shows
its full screenshot. Both originals remain available in the lightbox.

Hackathon experiments and smaller tools are curated in the source Markdown. The
milestones chapter resolves its authored award links to collection records, using
each award's first Gallery image automatically. Photographed awards share a row;
awards awaiting photos use compact text rows below, joining the photo row on the
next build when a Gallery image is added. The sticky guide links straight to each
chapter. The About introduction and profile facts sit beside the photo stack on
desktop. Heading anchor icons are removed only from the home
rendering. Contact uses a regular section heading beside a compact group of email,
Resume, GitHub, and LinkedIn buttons.

Home body copy uses `--portfolio-frost`, the same theme-aware colour as the intro.
The hero's social links use 16px text and 44px hit areas. At widths above 720px,
illustrated groups use CSS subgrid to share heading, image, and paragraph tracks;
headings align to the bottom of their track. Selected-project and photo-award
cards also share their text tracks within each row. Mobile restores natural
single-column narrative flow. Full-size image margins are reset in the home
layout so Quartz's default image margins do not offset the shared rows.
Standalone project/archive links at the end of the last illustrated group become
a section-wide action below the columns.

`?tap=true` adds a greeting and LinkedIn action after the hero heading. Once this
banner leaves the viewport, a dismissible sticky action appears; overlays hide
that bar. Both actions use the site's flat copper fill, body font, 8px radius,
and 44px minimum touch targets. They do not use a separate gradient, uppercase
monospace label, or pulse animation. Greeting/session behaviour lives in
`src/scripts/portfolio.inline.ts`; visual changes belong in the stylesheet.

Home statistics are derived from content: total projects, projects tagged
`hackathon`, and award records tagged `Hackathon` (case-insensitive). The latter
is labeled **Hackathon awards**, including placements, side challenges, and
honourable mentions; counting only project `Winner` tags misses these records.
Do not count both a project and its corresponding award as two achievements.
The section's footer link exposes the total award count. `/projects/?view=timeline` opens
the full collection directly in timeline view.

The introduction's section-link row uses automatic equal-width grid columns.
Projects and Awards currently split the row evenly. A future section should
receive the same share automatically; do not reserve an empty third column or
add an Experience collection until it is actually implemented.

## Project entry order

Project pages and entry modals display `## Links` before the first body section
(normally `## Overview`), after the entry heading and description. This lets
visitors reach the demo, repository, or related resources before reading the
longer story. The render-only helper in `src/entryContent.ts` moves the whole
section, including any subsections, in the HTML tree; keyboard and visual order
agree. Awards keep their authored order. Source Markdown, templates, and generated
Markdown exports retain their original section order. Keep editing Links in its
existing position in each project note; no duplicate link list is needed.

## Appearance

The header's sun/moon switch toggles Light and Dark directly and saves the choice
in the browser's `theme` key. Before a choice is saved, the site follows
`prefers-color-scheme`; without a reported light preference, dark is the default.
Device changes are reflected while following the system, and changes in other
tabs are reflected immediately. Blocked storage still permits switching for the
current visit. The control supports keyboard activation and exposes Dark mode as
an accessible switch.

`src/themeTransition.ts` reveals the new theme in a 650ms circle expanding from
the switch, using the View Transition API. Reduced motion uses a 120ms fade;
browsers without the API switch immediately. Quick clicks coalesce to the latest
choice, with no overlapping theme transitions. Snapshot styles are scoped to
theme reveals so they do not affect navigation transitions.

`src/scripts/theme.inline.ts` initializes the theme in the head before paint and
sets Quartz's `saved-theme` attribute. Its controller survives SPA navigation;
the header controls are rebound with the rest of the portfolio UI. Theme changes
emit Quartz-compatible `themechange` events and suppress color transitions during
the swap. The small critical background style in `quartz/components/Head.tsx`
uses the configured theme backgrounds to prevent a mismatched first paint.

Gallery cards stack a single lead artifact above the copy (16:9 on projects and
tag collections, 3:2 on awards) to avoid cropping screenshots and certificates.
The grid steps from three columns on wide desktops to two below 1040px and one
below 660px. Search, highlights and topics apply to both views. Gallery offers
its own sort control.

The Projects, Awards and Tags illustrations are committed PNGs. Run
`node scripts/draw-rooms.mjs` from the repository root to regenerate them.
`src/styles/_rooms.scss` positions the animated details relative to the 320 × 104
drawings. The same script builds the transparent chapter sprite strip.
The room illustrations and `src/bitmap.ts` lettering are also used in
`ogImage.tsx` for build-time social cards. When an entry has a gallery, its first
image supplies the framed photo. Quartz's virtual tag pages use the emitted tag
preview URLs via the head override in `quartz.ts`.

The light palette uses warm ivory, navy ink, and a warm orange accent. Metallic
highlights, timeline labels, modal surfaces, and syntax highlighting have light
variants. Coverflow containers and caption fades share the same opaque surface
color in both themes, with theme-appropriate caption text; the image lightbox
retains light text against its dark backdrop.
Light-mode highlights use warm gold and neutral silver borders/surfaces, dark ink
titles, and filled Spotlight/Featured labels. Do not darken decorative metallic
colors into brown or blue just to use them as title text; keep text contrast and
decorative accents separate.
Light-mode orange fills use `#d28746`, a darker shade of dark mode's
`#ff9959`; hover returns to `#d58a4b`. Text has no outlines.
Coverflow photo tiles share the caption/container surface and have no drop shadow:
the horizontal scroller clips large shadows into a gray strip below the fade.
Orange fills (`--portfolio-copper`) and their dark foreground
(`--portfolio-on-accent`) are separate from the darker orange text token
(`--portfolio-copper-soft`). Hover fills use `--portfolio-copper-hover`. Quartz's
light `secondary` colour matches the readable text token, not the bright fill.
Contrast checks cover text on surfaces and foregrounds on both accent fills.

The projects timeline, its card dots, and the homepage graph share
image-derived colours recalculated at build time by `src/thumbnailColor.ts`.
Extraction weights vivid pixels above dim backgrounds and requires a hue to cover
at least 1% of the sample, so small UI accents count without isolated artifacts
choosing the colour. No separate colour refresh script or cache reset is needed.
Missing image sizes can be filled with `npm run images` before building.
These surfaces share
`--pt-display-color`. Light mode caps lane lightness at 0.64 in OKLCH and boosts
chroma by 35% while preserving the project's hue; older browsers use a lightly
darkened sRGB fallback.
Do not mix lane colours toward navy: that makes unrelated projects look alike.
Solid segments remain opaque in light mode, and hiatus/branch paths retain enough
opacity to remain visible. Dark mode keeps the original thumbnail/palette colours.
Light timeline cards composite highlight gradients over an opaque panel so the
page grid does not show through. Home preview dates keep their muted text colour; metallic label
styling applies only when a separate significance label is actually rendered.
Keep the core palette in `quartz.config.yaml` aligned with the portfolio tokens
in `src/styles/portfolio.scss`. Run `node --import tsx --test
site-plugins/portfolio/src/theme.test.ts site-plugins/portfolio/src/themeTransition.test.ts`
from the root for preference, storage, pre-paint controller, text contrast, and
radial reveal/fallback regression checks.

## Markdown endpoints

`PortfolioMarkdown` emits UTF-8 static files alongside every published content,
folder, and tag page. Root `/` maps to `/index.md`; a trailing slash is removed before
appending `.md` (`/projects/` → `/projects.md`). Entry paths append `.md` directly.
Named `index.md` and `.html.md` forms are also available. Bare `.md` filenames (at root or inside folders) are not generated.
Legacy aliases contain the destination's Markdown rather than an HTML redirect.
The generated error page has `/404.md`; unknown paths still return an HTTP 404.

The export includes readable frontmatter facts and authored Markdown, with
authoring comments, placeholders, empty headings, and decorative shortcodes
removed. Code blocks and GFM tables are preserved. Internal page links use
root-relative canonical Markdown URLs; images use root-relative original asset URLs.
External URLs are preserved. Collection and tag listings include known dates,
highlight level (including standard), tags, and affiliation; coverflow metadata becomes images.
Drafts and ignored notes follow Quartz's normal publishing filters.

The home `/index.md` also exports Selected projects using the same six-spotlight
selection and recency ordering as the homepage cards, including descriptions,
dates, tags, affiliations, and current project/hackathon/award counts. These are
regenerated from published entries on every build and included in home search text.

`/llms.txt` stays concise: a brief description of Prajwal and the portfolio,
Markdown URL and local search instructions, and five links (About, Projects,
Awards, Resume, Search index). It does not duplicate individual entry or tag listings.
The About link describes the home's curated build stories; the Projects link
leads to the complete collection and individual entries. Edit this directory's
`src/markdown.tsx` to change the generated guidance, then rebuild the plugin and
Quartz; `public/llms.txt` is output, not an editable content source.
Normal HTML pages have
`alternate` Markdown and `describedby` llms.txt discovery links in their heads.
Assets, feeds, and client-side filter states are not separate Markdown pages.

Every generated Markdown page, including aliases and `/404.md`, ends with a
menu linking Home, Projects, Awards, and Resume. The resume link points to
`/resume/resume.md`, served by the separate resume project. This build never fetches
or generates resume content. The output check permits that separately managed
endpoint without requiring a local file.

## Agent search

`/search-index.json` is a versioned static index with one record per listed
canonical page (aliases are included in that record, not duplicated as results).
Each record contains `slug`, `url`, `markdownUrl`, `title`, `description`, `from`,
`tags`, `significance`, `when`, `date`, `modified`, `aliases`, and `content`.
Content is plain text extracted from the cleaned Markdown. Unknown or inapplicable
dates and highlight levels are null. `significance` is `spotlight`, `featured`,
or `standard` where applicable. All exported dates use `YYYY-MM`, matching
the website's month precision; source day dates remain unchanged. Month-only entries use `when`; ranges use
`date` and `modified`, with null `modified` for ongoing projects.

The JSON shape is `{ "version": 1, "pages": [...] }`. `url` and `markdownUrl`
are root-relative; resolve them against the website's origin. Agents fetch the
index, match query terms locally against text and metadata (prefer title,
description, and tag matches), and follow `markdownUrl` paths for details. Query
parameters do not trigger a server-side search. `llms.txt` documents
this workflow. No server-side query endpoint is needed. Incremental builds
refresh the index alongside listings and remove deleted entries.

Output collisions fail instead of silently replacing another page. Incremental
builds regenerate listings and remove obsolete Markdown files owned by the emitter.

## Image loading and collection performance

Quartz's `ComponentResources` emitter consolidates component CSS into one hashed
stylesheet and consecutive plugin resource styles into shared hashed files. The
current site loads three stylesheets (base, components, code helpers), preserving
their cascade order and cacheability. Keep resource style bundles in `static/` so
relative asset URLs retain their base. Startup scripts up to 4 KiB, including the
portfolio theme initializer, are embedded in the head to avoid a blocking network
request while applying the theme before paint. Larger startup scripts retain the
external file fallback. These delivery changes live in Quartz's resource emitter
and `pageResources`, since the portfolio component does not own the document head.

Projects, Awards, and tag galleries eagerly load only the lead image of the first
four cards (fewer when those cards have no images). Other card images and the
homepage's project previews are lazy-loaded. Collection cards use responsive
`preview/` (256px) and `small/` (800px) sources. Entry social images are
generated directly from the originals. Timeline thumbnails use `preview/`.
Homepage project previews retain responsive sources with breakpoint-based
fallbacks.

Collection gallery links use `content-visibility: auto` with reserved intrinsic
block sizes matching card geometry: 240px for text-only cards, 430px for
project/tag cards with media, 460px for 3:2 award cards with media, and 390px on
narrow phones (`<= 659px`). Offscreen descendants can skip layout and painting
without collapsing the gallery. Card tags use opaque surfaces without `backdrop-filter`:
one blur per tag creates more than 100 unnecessary effects on the projects page
and can make scrolling expensive even after image loading is optimized.

Entry heroes use `small/` images. The Gallery transformer also emits `small/`
sources directly into the initial HTML, with lazy loading and asynchronous
decoding, so originals do not start downloading before browser enhancement.
Original Gallery paths remain in file metadata and Markdown exports; lightbox
clicks resolve to full images. Relative tab-panel paths (`../assets/...` included)
are supported. Images outside Gallery and assets outside `tab-panels/` keep their
authored paths. Generate missing variants with `npm run images`; builds do not
generate them.

Project timeline rebuilding is deferred while Gallery is visible. Opening
Timeline applies the latest filters and responsive layout. Parsed inputs and the
original layout are cached per board, and unchanged matching projects/layouts
reuse the rendered graph. Text searches wait 100ms after typing; highlight
changes apply immediately. Hover/focus updates affect only the old and new active
projects, with the element index refreshed after graph rebuilding. Navigation
cleanup removes listeners and pending search timers.

The Projects archive combines interest, search, and filters in both Gallery and
Timeline. The Filters disclosure also offers project evidence choices: video,
live site, source code, report, and notebook. `src/projectDiscovery.ts` classifies
the published Links section and populated Engineering notebook sections at
build time. Label a new project link by what the visitor can open. Event pages
and presentation slides are references. Evidence indicates an artifact is
linked or published and does not check its availability at runtime.

Project search uses one compact, build-time record per project on the archive
page. It weights titles, tags and affiliation, summaries, and published body
text in that order. It accepts word prefixes and abbreviated titles. Verified
phrases in `src/collectionSearch.ts` help visitors find projects whose notes
describe the idea in different terms. Gallery shows Best match during a search,
with Newest first still available. Timeline keeps chronological positions.

Both archives suggest title and topic words from the first matching letter.
Project interests and verified search phrases can also surface relevant results
while the visitor types. Right Arrow accepts the visible suggestion at the end
of the field, and Escape dismisses it. The shared URL reflects the text in the field.

Spotlight and Featured can show either highlight level. Multiple topics and
evidence selections require every selected value. Active chips remove individual
filters, and Clear filters resets search and interest as well. Collection URLs
support `q`, repeatable `tag`, `highlights=1` (both), `highlights=spotlight`,
`highlights=featured`, `sort=date`, and `view=timeline`. Projects also support
`focus=software|embedded|ai|data|accessibility|leadership` and repeatable
`evidence=video|live|source|report|notebook`. Unknown older topic parameters
become editable search terms. Default values are omitted. Discrete changes
create history entries, while continued typing updates the current search
entry. Reload and browser Back/Forward restore the controls and matching cards.

Entry modals browse the visible source group's order with Previous/Next buttons
or Left/Right arrows, stopping at either end. Sibling navigation replaces the
current modal URL; related-entry links retain their own Back control. Arrow
shortcuts ignore text fields, selections, photo reels, and expanded images.
The toolbar sits inside the dialog, Tab stays within it, and closing restores
focus to the original card.

Project entry summaries (including modals) display `role` and `outcome` when set.
From `## Links`, they promote up to three distinct actions. The project site comes
first, followed by demos, reports, source repositories, and project submissions.
Other links remain in the body.
This rendering uses a per-page HTML clone and preserves the authored Markdown export.

## Verification

From this directory, run `npm run typecheck` and `npm run build`. From the repository root:

```sh
npx tsx --test site-plugins/portfolio/src/markdown.test.ts
node --import tsx --test site-plugins/portfolio/src/galleryExtractor.test.ts
node quartz/bootstrap-cli.mjs build -o .quartz-cache/markdown-check
node scripts/check-markdown-output.mjs .quartz-cache/markdown-check
```

The output check verifies page/alias coverage, HTML discovery links, internal
Markdown links, named home endpoint and absence of bare `.md` filenames, authoring cleanup, and search-index
version, uniqueness, and result paths. The Pages workflow runs it after building.
No additional server,
deployment service, or source Markdown copies in `content/` are needed.

## Home newsletter

`quartz.ts` registers the transformer and emitter returned by
`createNewsletterPlugins()`. They share one build-side Substack RSS request:
the transformer attaches the latest valid post to the homepage before rendering,
and the emitter publishes the same resolved feed as `/newsletter.xml`.
The loader has a 10-second deadline, a last-good cache at
`.quartz-cache/newsletter.xml`, and the verified `src/newsletterFallback.ts`
snapshot for fresh offline builds. An invalid feed never replaces a good cache.

The home preview appears only if the newest verified publication is within four
calendar months of build time (with month-end clamping). A stale post and its
remote thumbnail are absent from the home HTML. A fresh cached post survives a
failed refresh. The footer/contact area always links to Substack. New posts are
picked up by the next build, including the scheduled monthly Pages rebuild.

Run `node --import tsx --test site-plugins/portfolio/src/newsletter.test.ts`
from the root to check freshness boundaries, feed parsing, shared requests,
cache preservation, malformed responses, and offline builds.

## GoatCounter analytics

For the local monthly analytics report, API key setup, and optional Windows
schedule, see [Portfolio pulse](../../scripts/PORTFOLIO-PULSE.md). Reports stay
outside the published site, and public visit counts are not rendered in the
portfolio UI or fetched during site builds.

The portfolio client owns analytics; `configuration.analytics` stays `null` to
avoid Quartz installing a second tracker. The endpoint is configured in
`src/analytics.ts`. Tracking runs only on `https://prajwal.is-a.dev`; localhost,
loopback, LAN, file, and preview copies never load the tracker or send hits.
It loads GoatCounter once and counts initial and SPA pageviews,
plus successfully rendered entry modals under their canonical entry paths. Modal
back/forward views are counted too; duplicate notifications for the current path
are suppressed. Closing a modal returns tracking to the underlying page.

`/?tap=true` and `/?t=1` both enable the existing tap greeting without redirecting.
Both are reported as `/?tap=true`, separately from ordinary `/` visits. Other query
parameters stay out of page/event names; GoatCounter still receives its normal
campaign query data. The greeting uses an optional meeting place and a single welcome on repeat taps.

Incoming `utm_*` parameters are removed from the address bar with
`history.replaceState` after GoatCounter has built the queued tracking requests.
This preserves history state, anchors, tap controls, and all non-UTM query
parameters, without reloading or adding a Back-button step. Excluded browsers and
local copies clean the URL without tracking; a failed tracker download also
cleans the URL. Cleanup does not wait for server acknowledgement or retry blocked
analytics requests.

Delegated click tracking works for dynamically inserted modal and tap links and
middle clicks. Events use `click-{kind}:{placement}:{page}` (for example,
`click-github:modal:/projects/cell-safe`). Kinds are `resume`, `email`, `github`,
`linkedin`, and `outbound`; placements are `home`, `menu`, `footer`, `entry`,
`modal`, `tap-banner`, and `tap-bar`. Email clicks indicate intent, not sent mail;
resume clicks do not prove that someone read the resume. Destination query strings,
email addresses, and link text are not included in event names.

For shared links, `utm_source` alone identifies the surface, e.g.
`/?utm_source=linkedin`, `/?utm_source=github`, or `/?utm_source=resume`. The initial
pageview captures this as a GoatCounter referrer before URL cleanup, so it works
without a campaign name. Native campaign grouping remains optional: add
`utm_campaign` for a specific initiative. Tap links can use
`/?t=1` alone: initial tap arrivals and clicks on the tap page report `nfc` as
their referrer, without spending NFC storage on campaign tags. Longer campaign
tags remain optional. GoatCounter creates campaigns when
traffic arrives; no token or site change is needed for each new link. Keep tags on
incoming links rather than internal navigation links. These identify acquisition
sources, not individual visitors or a guaranteed visitor-level conversion funnel.

To exclude your own traffic, open `https://prajwal.is-a.dev/#disable-goatcounter`.
The site shows an on-page DISABLED confirmation even if a blocker prevents the
remote tracker from loading. Reopening this link leaves tracking disabled.
`#enable-goatcounter` explicitly enables it again; the legacy `#toggle-goatcounter`
also works, including within an already loaded page. Commands are removed from
the address bar after handling so reloads cannot accidentally reverse the choice.
This uses GoatCounter's `skipgc` browser preference and also stops custom events
and loading the tracker. Repeat in each browser/device you use. If storage is
blocked, the confirmation explains that the exclusion applies only to this visit.

Run `node --import tsx --test site-plugins/portfolio/src/analytics.test.ts` from the
repo root for query aliases, click categories, startup buffering, deduplication,
SPA views, and dynamically rendered link events.

### Project notes and demonstrations

Use an optional `status` in frontmatter for time-sensitive context such as “Archived timetable” or “Prototype”. The entry and Markdown export show it beside the dates.

Use `## Engineering notebook` with descriptive level-three headings for measurements, dated sketches or build notes. The entry gets a Notebook shortcut and a section index when there are multiple subsections. Keep original photos next to the relevant notes.

Under Links, use `[Demo video](https://www.youtube.com/watch?v=VIDEO_ID)` with the published video ID. A promoted YouTube demo or valedictorian speech replaces the entry cover with a lazy-loaded privacy-enhanced player. The photo stays in the Gallery. Without JavaScript or a cover, the direct link remains available.
