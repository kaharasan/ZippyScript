# ZippyScript

A ZIPscript replacement. Type a scripture reference (`jn 3:16-18`) and get KJV text formatted for where it's going, then copy it or download it. It's an installable web app (PWA) for Andy's PC and phone, and works offline.

Project files live in the Google Drive folder "ZS ZippyScript": ZS v1 Spec (the spec), ZS Project Record (milestones, open questions, log), ZS Roadmap (v2 ideas, timing, and Andy's notes from use), and the prototype page. This repo is the real build. `docs/spec.md` is a copy of ZS v1 Spec; if code and spec disagree, the spec wins (ask Andy before changing either).

## Layout

- `src/engine.js`: all logic. Parsing, text assembly, the six output formats, PowerPoint slide splitting. No DOM. **Keep it that way**, because a future Tauri desktop wrapper imports it unchanged.
- `src/app.js`: UI, clipboard, .pptx download (PptxGenJS), history and settings in localStorage.
- `index.html`, `src/styles.css`: one-column, phone-first page.
- `data/kjv.json`: the KJV text, one book per line: `{"n": "John", "c": [[v1, v2, ...], ...]}`. Built by merging `scrollmapper/bible_databases` (clean text) with LORD/GOD capitals from `thiagobodruk/bible`. Psalm superscriptions and Psalm 119 acrostic headings are removed. Don't hand-edit it.
- `vendor/pptxgen.bundle.js`: PptxGenJS 3.12.0 (MIT), stored locally for offline use.
- `sw.js`: cache-first offline cache. **Bump `VERSION` on every deploy.**
- `tests/engine.test.mjs`: run with `npm test` (Node 20+). Run it before every commit.

## Behavior rules (settled with Andy)

- Output: `“text” - Ref`. Verses joined as one paragraph, no verse numbers, curly quotes, hyphen for ranges, full book name, a single Psalm reads "Psalm".
- The dash and reference are joined with non-breaking spaces (` `), so they never split across a line. Rich modes also wrap the reference in a `white-space:nowrap` span.
- Reference position is a setting: End (default) or Top (`John 3:16 - “…”`).
- KJV tag is off by default; a setting turns it on.
- Modes: Universal (plain text), Print · Inline, Print · Block (indented, reference on its own line), Web (bare blockquote and cite for a website builder, plus Copy HTML code), Email (inline styles only), PowerPoint.
- PowerPoint: generic 16:9 slides, white background, Arial. Text starts at 32pt and shrinks to fit, never below 18pt. Splits prefer a verse break, then a sentence end, then `;`/`:`, then a comma, with slide lengths kept even. The opening quote mark goes on the first slide and the closing one on the last. The reference appears on every slide.
- Cross-chapter text inserts `(4:1)` where the new chapter starts. Gaps within a passage are joined with ` … `. `John 3:16; Rom 5:8` produces two separate quotes.
- Last 10 references are kept per device.
- Never output invisible/bidirectional Unicode characters (there's a test for this).

## Open items (ask Andy before changing)

1. PowerPoint font floor. Right now 1 Corinthians 13 fits on one dense slide at 18pt. `splitSlides(p, measure, {minPt: 24})` already supports a preferred floor; it just isn't turned on.
2. Confirm the `(4:1)` chapter marker, the ` … ` gap joiner, and the 32pt starting size.

## Deploy (static, no build step)

Live at https://kaharasan.github.io/ZippyScript/ (GitHub Pages from `main`, root folder; repo is public). Merging to `main` publishes.

1. Push to GitHub and enable Pages (deploy from the `main` branch, root folder).
2. For `verses.andrewkahara.com`: add a `CNAME` file containing that hostname, then add a DNS CNAME record `verses` → `<github-user>.github.io` at the domain's DNS host. Turn on "Enforce HTTPS" in Pages settings.
3. On the PC, open the site in Edge or Chrome and choose Install. On the phone, use Add to Home Screen.

## Later

- Tauri wrapper for a global hotkey, tray icon, and auto-paste. Reuse `engine.js` as-is.
- Optionally self-host the EB Garamond and Source Sans 3 fonts (OFL licensed). The page currently falls back to Georgia and system fonts so it works offline.
