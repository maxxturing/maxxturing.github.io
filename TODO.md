# TODO

Open work on the site. Each item says where it lives and what you need to know
to start, so none of it needs rediscovering. Not published — see `NOPUBLISH` in
`tools/build-site.py`.

Last brought up to date on **29 November 2026**, after the site review, the
timeline work that followed it, and the Fractional COO case studies. Items are renumbered every time something is
removed, so a stale "item N" reference anywhere is a bug.

Done and removed on 26–27 November: Font Awesome icons (every timeline entry
now has one, inlined as SVG — see item 1's note); the timeline category
colours; the group-photo pass (the DWYL photo was the one that mattered and is
fixed); the review PRs — self-hosted fonts, resized images and re-encoded
clips, canonical links, Person JSON-LD, a trimmed sitemap, a 404 page, skip
links, and the CV opening directly on phones; testimonials on the home page;
and the timeline's year markers, entry links (`/timeline/#slug`), maps that
load on click, sentence-case titles and the Startbook-era entries.

Done on 27–28 November: timeline titles in the past tense with job titles
capitalised; Percival Estate Community (Jan 2025) and the Tompion Community
Hall campaign (Nov 2026) entries; running (May 2026, with the pace chart) and
fitness (Aug 2025) entries; adventure entries dated; the category filter in
the address (`?category=`, renamed from `?cat=` on 29 November, which still works); jump-to-year links; the timeline's own sharing image;
`robots.txt` asking the Internet Archive not to crawl; and no em dashes in
page copy (separators are `·`). Four are kept on purpose: the home page's
meta description, the 404 eyebrow, the `/cv/` frame title and the gallery's
aria-labels.

Done on 28 November: Speaking became "Teaching & Hosting" (`#teaching`), with
corrected captions; dead NEF and Udacity links fixed or unlinked; the REN
Summit refugee entrepreneur showcase (Oct 2022) on the timeline and in the
hosted-events list; Julia Willemyns's reference, as a full-width quote on the
home page and on the timeline's CBP leaving entry (Aug 2026); the 1994 entry's
Aylestone Park chapter, from Maxx's mum; `hero.jpg` renamed
`sp-nef-mentoring.jpg` (it was never the hero); and 60 more photos re-encoded,
24.5 MB → 10.3 MB.

Done on 29 November: the timeline filter address is `?category=`; Escape
closes a gallery tile opened by hovering; icons on the Fractional COO cards;
three case studies (Centre for British Progress, Accompany Capital, Centre for
Entrepreneurs), each with rotating photos, the client's logo and a timeline
link; every photo stage holds still under the mouse or keyboard focus and for
reduced motion; the page title leads with "Fractional COO"; the COO section
ends with "Book an intro call"; the category review (item 2); and an
automated accessibility pass (item 3).

**Images.** Re-encode JPEGs with `ffmpeg -map_metadata -1 -q:v 5`, which drops
EXIF/GPS but keeps the ICC profile — several photos are Adobe RGB or Display
P3, and stripping the profile washes them out. The hero is the exception: it is
served as `hero-portrait.webp` (221 KB, made with `cwebp` after converting to
sRGB with `sips`, since `cwebp` does not carry the profile across) inside a
`<picture>`, with the untouched 720 KB JPEG as the fallback and in the JSON-LD.

---

## Do not delete these

Two files are referenced by nothing in this repo and both are load-bearing.
Every unreferenced-file scan will offer them up; keep both.

- **`avatar-256px.png`** (repo root) — the portrait in Maxx's old Gmail
  signature. The signature has been replaced, but **every email already sent
  still points at this exact URL** and those cannot be updated. It can never be
  renamed, nor tidied into `assets/`, however odd it looks at the root — the
  untidiness is why `assets/`-only scans kept missing it.
- **`assets/img/logo-maxxturing.svg`** — the only vector copy of the wordmark.
  Every favicon and app icon is a rasterised PNG/ICO, so this is the source
  they are regenerated from.

The media sweep that used to be item 1 here is done: 28 files and 48 MB became
one file, and that one is `avatar-256px.png` above. Twelve of the 28 turned out
to be missing references rather than dead weight. Published site: 150 MB → 104 MB.

The four `assets/img/sig-*.png` social icons briefly lived here too, for a
hand-built signature that lost out to a HubSpot-generated one. They have been
deleted. If a future signature wants self-hosted icons, they are in the
private backup of the old history, at `5a50833`.

---

## 1. How the timeline is built now (read before editing it)

Not a task — notes that used to be spread across older items, kept so nobody
re-derives them.

- **Icons.** Each `DATA` entry names an icon with `ic:'briefcase'` etc. The
  paths live in `ICONS` near the top of the script: Font Awesome Free 6.5.2
  solid, inlined so no icon font loads. To add one, take the SVG from
  `@fortawesome/fontawesome-free@6.5.2/svgs/solid/<name>.svg` and add its
  `[viewBox width, path]`. The carousel arrows, the `⟶` rebrand arrow and the
  `↓` hint are still Unicode, deliberately.
- **Entry addresses** are `slug(e.st)`, the short title. Renaming an entry's
  `st` changes its URL and breaks any link already shared to it.
- **Third parties.** Google Analytics loads on every page (statistics only,
  with a footer opt-out — see item 3). Google Maps and YouTube load only when
  someone clicks; fonts are self-hosted.

## 2. Timeline categories and filtering (reviewed 29 November)

Reviewed entry by entry on 29 November. Four changed: UCL teaching (Apr 2023)
now leads with Ventures, like Startbook for Schools; the hall campaign
(Nov 2026) gained Life, like the Percival Estate Community; the Airbnb entry
(May 2024) gained Life; Started NEF Fast Track (Sep 2019) gained Ventures.
Counts after: Ventures 29, Politics 8, Learning 17, Life 17, of 59. The notes
below stay for the next time an entry is added.

Both live near the top of `timeline/index.html`'s inline JS. (The colours
were re-picked on 27 November: closest pair now CIE76 dE 41, all at least 7:1
on the open card.)

- **The filter pills** are built from `CATS`, so adding or renaming a category
  flows through automatically, counts included. The filter is multi-select
  (an entry shows if it carries any chosen category; all four chosen folds
  back to `All`) and lives in the address as `?category=life,venture`, so links can
  arrive pre-filtered (the old `?cat=` is still read, then rewritten). `?category=` sits beside an entry's `#anchor`; if a link's
  filter would hide the entry it names, the entry wins and the filter drops.
- **Category order matters.** Each entry's `cat` array drives both `data-cats`
  (the filter) and the `.tl-cat` tag row, and the *first* entry in the array
  picks the accent via `CATS[cats[0]]`. Re-check which entries are
  multi-category and whether the leading one is the right accent.

## 3. Open questions from the 26–27 November review

- **Analytics.** GA runs on every page; visitors can switch it off in the
  footer's "Cookie settings" dialog. If this ever changes, the alternatives
  are GA behind a consent banner (Consent Mode, denied by default) or a
  cookieless tool such as Umami.
- **NEF Pitch Days.** Decided 29 November: no entry of their own. The Oct 2020
  entry covers them (seven events, June 2020 to 13 October 2023, every final
  hosted by Maxx from June 2021; he ran the May 2023 Alumni Demo Day but did
  not host it), and the Centre for Entrepreneurs case study on the home page
  links there. Maxx has the run-sheets and decks; ask rather than guess.
- **Tech for Good 2024 photos.** The timeline carousel shows the 2025 final;
  no 2024 photos were found in the Startbook Drive or on startbook.co.uk.
- **Timeline crops left alone:** `tl-ef`, `tl-nefcohort` and `tl-oxent` lose
  people at the edges, and `tl-kantan` crops the stand's logo. Maxx looked and
  is happy with them.
- **Keyboard, checked 28 November** in Chrome with real key presses: skip link,
  nav, filters, years, then one stop per entry; closed entries' links are
  skipped; Enter opens and closes with focus kept on the header; carousels page
  by Enter (Previous disabled at the start); an open entry's map loads at once,
  so Tab passes through Google Maps' own controls and then moves on.
- **Automated accessibility, checked 29 November** with axe-core 4.10.3 (WCAG
  2.2 A/AA and best practice) in WebKit, at desktop and phone width, with
  animations off (mid-fade elements otherwise fail contrast falsely): the home
  page, timeline and 404 pass. Fixed to get there: `--muted2` raised to
  `#928270`, the least that clears 4.5:1 on every panel shade; a `<main>` on the
  home page (it closes after the contact partial's end marker, not inside it);
  the four `.sp-topics-h` headings are h3s, with weight and line height pinned
  to what they had as h4s; the timeline's year markers are `role="heading"
  aria-level="2"`; the contact partial is a named region (`aria-labelledby`);
  the timeline's fixed Top button sits inside its footer. A manual
  screen-reader pass (VoiceOver on a phone) was dropped on 29 November: Maxx
  decided against it, so this automated pass is the accessibility baseline.
  It catches structure, names and contrast, not how the pages sound or flow.

## 4. Beyond work gallery: loose ends

The gallery was rebuilt on 25–26 November. It is now a fixed 3×3 of equal 4:3
tiles (`.gal` in `site.css`, rows sized from the gallery width via
`#beyond .wrap{container-type:inline-size}`), and hovering a tile grows it while
the others move — the script is "The gallery grows" in `index.html`'s inline JS.
A tile opens once the pointer rests on it for `HOVER` (500ms, shown by a hand
sweeping once round, `.gal-wait`, wiping the orange grade off the photo
behind it, `.gal-clear`; `--hover` on `.gal` in `site.css` must match; the tile then grows over
`MOVE`, 500ms, and a clip or a still's reveal starts once it has — `.rev-growing` marks a still's wait), grows in the same
move that folds the open one away, and stays open until
its X, Escape, another tile opening, or the pointer leaving the gallery; one
sound setting is shared by all the clips.
Shapes come from `data-grow` on the `<figure>`: none = 2×2, `tall` = 1×2 (the
portrait clips, St Anton and snowboarding), `letterbox` = 2×2 with the whole
16:9 frame shown, the bars filled by a blurred copy of the clip drawn on a
`.vid-amb` canvas (Signal Hill, Okavango). Read that
comment block before touching it: the grown tile is anchored on the cell under
the pointer (or, switching from an open tile or opening by keyboard, on its own
cell as it will be once the open one folds), and the tile that opens is pinned to its cell so its X folds it
back there (tiles reflow out of order around it until the pointer leaves the
gallery), or the grid thrashes.

Verified in Chrome on desktop and in a phone-width frame. Still open:

- **Safari and Firefox, checked 28 November** with Playwright's WebKit 27.2
  (Safari's engine) and Firefox 159 builds, not the shipped apps: the 3×3
  layout, opening after the 500ms rest, clips playing, the letterbox backdrop,
  tall tiles, the kangaroo prints, the lizard loupe, keyboard open and close,
  and no script errors all pass in both. **Escape** used to close a tile only
  when focus was inside it (the keyboard path), so a tile opened by hovering
  ignored it in every browser, Chrome included. Fixed on 29 November with a
  page-wide Escape listener (beside `intend()` in the page script) that closes
  whatever is open and cancels a sweep in progress; it leaves Escape to the
  cookie dialog and the mobile menu while either is open. Focus is deliberately
  not moved on hover: Space would then press the badge (turning a clip's sound
  on) instead of scrolling, and a clip closes when focus leaves it.
- A real phone was checked by
  hand on 26 November and works, including the three still tiles — kanga
  selfies (`.has-deal`), bush walk snaps (`.has-shot`) and scaly sidekick
  (`.has-macro`, whose loupe opens only within `NEAR` of the lizard when a
  mouse steers it, and straight away on a tap). The keyboard path was checked in Chrome on 26
  November with real key presses: Tab to a badge, Enter opens (a clip's second
  Enter toggles sound), Escape closes with focus left on the badge, and the X
  is one Shift+Tab back from the badge.
- **Built for exactly nine tiles.** A tenth needs a decision about where it
  sits; the `.gal` comment in `site.css` says the same.
- **Sync points.** The kangaroo prints land on shutter frames: `--d` on
  `.deal-print.p1`–`p4` in `site.css` must match `SHOT_AT` + n × `BURST` in the
  page script. The skydive clip carries `data-vol="0.35"` (wind roar) and
  `--hpos`/`--vzoom` to crop a title card's "VE" off its left edge — the
  lettering reaches 15.2% of the frame width.

