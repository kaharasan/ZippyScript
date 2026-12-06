# ZS ZippyScript v1 Spec

Nov 26, 2026 · Andy

A ZIPscript replacement: type a scripture reference, get KJV text formatted for where it's going, then copy or download it. The code is built and lives in ZS ZippyScript v1 source.zip in this folder; this spec is the standard it is held to.

Working prototype (Claude artifact): [Scripture Formatter](https://claude.ai/artifact/VhwiAHANnqgut9LFUvpbny). Live spec in Claude: [Scripture Formatter v1 Spec](https://claude.ai/artifact/2D1xp827qn5Y3rnkwTfL8J).

## Platform

- Installable web app (PWA). Works offline. Runs on both PC and phone.  
- Hosted on a subdomain of andrewkahara.com (e.g. verses.andrewkahara.com), served from a free static host (GitHub Pages or Cloudflare Pages) through one DNS record.  
- The formatting engine is a standalone module with no UI dependencies, so a Tauri desktop wrapper (global hotkey, tray icon, auto-paste) can be added later without a rewrite. The wrapper is not part of v1.

## Text source

- KJV (public domain), bundled with the app as JSON. Built by merging two public-domain sources: scrollmapper/bible\_databases for clean text, with LORD/GOD capitals restored from thiagobodruk/bible. Psalm superscriptions and Psalm 119 acrostic headings are removed from verse text. Hyphenated names use plain hyphens (Beth-el).  
- Output never contains invisible or bidirectional Unicode characters (U+200B–200F, U+202A–202E, U+2066–2069).

## Input

- Tolerant parser: case-insensitive, with or without spaces, full names and common abbreviations. Examples: John 3:16, jn 3:16-18, 1 cor 13:4-7, 1co13:4-7, Ps 23\.  
- Accepts a whole chapter (Ps 23), cross-chapter ranges (John 3:36-4:2), and verse lists (John 3:16, 18 and John 3:16; Rom 5:8).  
- Invalid references (unknown book, or a verse past the end of the chapter) show a plain error.

## Text assembly

- Verses are joined into one paragraph with no verse numbers and single spaces, wrapped in curly quotes.  
- Reference position is a setting, End (default) or Top. End: “…” \- John 3:16-18. Top: John 3:16-18 \- “…”. The dash and reference are joined with non-breaking spaces, so they never split across a line.  
- Full book name, hyphen for ranges, no translation tag by default; a setting turns on the KJV tag. A single Psalm reads “Psalm 23”.  
- Cross-chapter: the chapter is reintroduced at the break, both in the text and in the reference (John 3:36-4:2). Assumed marker in the text: (4:1) where chapter 4 starts. Confirm.  
- Gaps within one chapter (John 3:16, 18): the verses are joined with an ellipsis (…). Assumed. Confirm.  
- Different passages (John 3:16; Rom 5:8): each gets its own quote and reference, separated by a blank line.

## Output modes

Every mode shows a live preview. Rich-text modes put both HTML and plain text on the clipboard, so pasting works everywhere.

1. Universal: plain text, the format above.  
2. Print – Inline: rich text with the same layout as Universal. No font is set, so it takes on the destination document's font.  
3. Print – Block: an indented block quote. Reference at the end: its own line, right-aligned, with a dash. Reference at the top: its own line above the quote, no dash.  
4. Web: plain semantic block quote and citation for a website builder, so the site's theme controls the look. Also offers Copy HTML code.  
5. Email: inline styles only, because email clients strip stylesheets. A block quote with a subtle left border, reference below it (or above, with Top).  
6. PowerPoint: downloads a .pptx generated in the browser (PptxGenJS). Generic 16:9 slide, white background, Arial. Body text starts at 32pt and shrinks to fit, never below 18pt; if it doesn't fit at 18pt it splits across slides at a verse break, then a sentence end, then a clause, then a comma, with slide lengths kept even. Opening quote on the first slide, closing quote on the last. The full reference appears on every slide (bottom right, or top left with Top).

## History and settings

- Keeps the last 10 references on the device. History does not sync between PC and phone.  
- Settings, remembered per device: last output mode, reference position (Top/End), KJV tag on/off.

## Out of scope for v1

- Other translations  
- Desktop wrapper (hotkey, tray, auto-paste)  
- Syncing history across devices  
- Verse-number display option

## Acceptance checks

- jn 3:16-18 in Universal returns exactly: “For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life. For God sent not his Son into the world to condemn the world; but that the world through him might be saved. He that believeth on him is not condemned: but he that believeth not is condemned already, because he hath not believed in the name of the only begotten Son of God.” \- John 3:16-18  
- The output contains no hidden Unicode characters.  
- Ps 119:1-24 in PowerPoint produces slides all at 18pt or larger, split at verse boundaries.  
- John 3:36-4:2 reintroduces chapter 4 in both the text and the reference.  
- Each rich-text mode pastes correctly into Word, Google Docs, Gmail, and the website builder (manual check).  
- Works offline after the first load on both PC and phone.

## Open items

1. Marker format for a chapter break inside the text (assumed (4:1)).  
2. Ellipsis for verse gaps (assumed …).  
3. PowerPoint: starting font size (assumed 32pt) and reference on every slide (assumed yes).  
4. Hosting: answered Dec 6. GitHub Pages, from the public repo kaharasan/ZippyScript, live at kaharasan.github.io/ZippyScript.  
5. PowerPoint font floor: text fits one slide at 18pt before splitting, so 1 Corinthians 13 lands on one dense slide. The code already supports a preferred floor (split before going under 24pt), switched off.