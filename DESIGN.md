---
name: GitHub Reader
description: A quiet reading page for a repository's Markdown, set like a well-made paper.
colors:
  page: "#f4ecdc"
  paper: "#fbf6ea"
  ink: "#1b1814"
  ink-strong: "#12100c"
  ink-muted: "#6d6353"
  rule: "#c9bda8"
  rule-soft: "#e3d9c6"
  rule-strong: "#b9ab92"
  leader: "#b0a289"
  tint: "#ece1cd"
  code-bg: "#f7f0e2"
  oxblood: "#7d2c1f"
  oxblood-deep: "#5e1f15"
  oxblood-soft: "rgba(125, 44, 31, 0.09)"
  danger: "#99291c"
typography:
  display:
    fontFamily: "Iowan Old Style, Palatino Linotype, Palatino, Book Antiqua, Georgia, serif"
    fontSize: "clamp(2.8rem, 7.2vw, 4.5rem)"
    fontWeight: 500
    lineHeight: 0.96
    letterSpacing: "-0.028em"
  title:
    fontFamily: "Iowan Old Style, Palatino Linotype, Palatino, Book Antiqua, Georgia, serif"
    fontSize: "clamp(2.4rem, 5.2vw, 3.15rem)"
    fontWeight: 500
    lineHeight: 0.99
    letterSpacing: "-0.022em"
  body:
    fontFamily: "Iowan Old Style, Palatino Linotype, Palatino, Book Antiqua, Georgia, serif"
    fontSize: "17.5px"
    fontWeight: 400
    lineHeight: 1.66
    letterSpacing: "0em"
  subhead:
    fontFamily: "Iowan Old Style, Palatino Linotype, Palatino, Book Antiqua, Georgia, serif"
    fontSize: "1.18em"
    fontWeight: 600
    lineHeight: 1.32
    letterSpacing: "-0.008em"
  section-slug:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "11.5px"
    fontWeight: 700
    lineHeight: 1.6
    letterSpacing: "0.17em"
  label:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "0.16em"
  mono:
    fontFamily: "ui-monospace, SF Mono, Menlo, Consolas, monospace"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.62
rounded:
  none: "0px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "34px"
  xxl: "44px"
components:
  masthead:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ink}"
    padding: "8px 20px"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.page}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "48px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "38px"
  field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "56px"
  code-extract:
    backgroundColor: "{colors.code-bg}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "14px 16px"
  tree-row:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    padding: "4px 10px 4px 22px"
---

# Design System: GitHub Reader

## Overview

**Creative North Star: "The Well-Set Paper"**

The reader is a well-set paper, not a documentation site with a coat of paint. The repository is the standing head, the file list is the paper's index, the outline is its "Inside" rail, and the document is the lead story. The ground is warm rag stock, the ink is warm black, and oxblood is the second ink used for the reader's own hand: section numbers, links, the progress fringe, the mark on the section you are in. Nothing else is allowed a colour.

The build refuses the category's card-on-canvas shell: no rounded panels, no shadows, no chips, no blue. Structure comes from printed rules — a 1px and a 2px line under the masthead, a 2px rule above each section slug, dotted leaders between an index label and its datum, square state marks. Type does the rest: a serif column for the text, letterspaced sans capitals for every label, and a serif ordinal in oxblood wherever the page counts something.

Warm cream is a deliberate, user-pinned choice, not a default: the warmth is answered by ink weight, a strict two-ink palette, and print furniture rather than by soft cards or decorative texture. Every number on the page is real — folder counts are computed from the tree, outline ordinals are the document's own heading order, and section numbers are the section order. No page folios or reading-time figures are invented.

**Key Characteristics:**
- Warm rag ground, warm black ink, one oxblood second ink.
- Rules, leaders, and square marks instead of cards and shadows.
- A 596px serif reading column at a 65–75 character measure.
- Letterspaced sans capitals for labels; serif for all reading and for ordinals.
- Flat to the page: no gradients, no blur, no radius, no elevation.
- Real, derived data only.

## Colors

A two-ink print palette on warm stock: paper, ink, and oxblood, with hairline rules doing the work colour usually does.

### Primary
- **Oxblood** (#7d2c1f, light; #d98b7a, dark): links inside the document, section numbers, the progress fringe, current-state marks, hover states. Never used as a fill behind light text.
- **Oxblood Deep** (#5e1f15, light; #eaab9c, dark): link and action hover only.

### Neutral
- **Rag Page** (#f4ecdc, light; #14110d, dark): the page ground and the sticky masthead's field.
- **Paper** (#fbf6ea, light; #1b1711, dark): the input field and any surface that must read as stock, never as a card.
- **Ink** (#1b1814, light; #e9dfcd, dark): running text, labels, rules.
- **Ink Strong** (#12100c, light; #f6eddc, dark): titles and strong emphasis.
- **Ink Muted** (#6d6353, light; #a99c86, dark): standfirsts, metadata, secondary navigation.
- **Rule** (#c9bda8, light; #4a4030, dark), **Rule Soft** (#e3d9c6, light; #2c2519, dark), **Rule Strong** (#b9ab92, light; #574b39, dark): hairlines, row separators, and heavier rules in that order.
- **Leader** (#b0a289, light; #86765c, dark): the dotted leader only.
- **Tint** (#ece1cd, light; #201b14, dark): hover fills and the inactive half of a double rule.
- **Code** (#f7f0e2, light; #1f1a13, dark): inline code and extracts.

### Named Rules

**The Second Ink Rule.** Oxblood is a printing ink. It may underline, tick, number, and mark; it may not fill a button, a card, or a badge.

**The Achromatic Field Rule.** The page around the column stays paper and ink. Colour appears only at the frame's edge (the progress fringe) and at the reader's exact position (the current mark).

## Typography

**Display & Body:** Iowan Old Style, with Palatino, Book Antiqua, and Georgia as fallbacks; **Labels:** the system sans; **Code:** the system mono. No webfont is loaded, by user decision. The serif reads like a book page; the sans never sets reading text and exists only as small capitals with wide tracking.

### Hierarchy
- **Display** (500, `clamp(2.8rem, 7.2vw, 4.5rem)`, 0.96, -0.028em): the landing wordmark only.
- **Title** (500, `clamp(2.4rem, 5.2vw, 3.15rem)`, 0.99, -0.022em): the document's h1 when it is the title.
- **Standfirst** (italic, 1.1em, 1.5): the first paragraph after a title, closed by a hairline.
- **Section slug** (700 sans, 11.5px, 1.6, 0.17em, uppercase, 2px ink rule above, oxblood serif ordinal at 16px): the repeated shallowest heading level — h1, h2, h3, whichever the document repeats. A lone h1 stays a title.
- **Subhead** (600 serif, 1.18em, 1.32): h3 inside a slugged section.
- **Body** (400 serif, 17.5px, 1.66, 596px measure): everything that is read.
- **Label** (700 sans, 11px, 0.16em, uppercase): masthead wordmark, rail labels, buttons, actions, metadata.
- **Mono** (12.5px pre, 1.62; 0.82em inline): code, paths, and tabular numbers only.

### Named Rules

**The One Reading Face Rule.** No sans or mono sets a paragraph, heading, or standfirst. Sans is a label voice; mono is a code voice.

**The Ordinal Rule.** Numbers that appear in the serif are real order (section numbers, outline ordinals) and are set in oxblood with tabular figures. No invented folios.

## Layout

A three-column newspaper shell at 1440px and wider: a 200px ruled file index, a 596px reading column, and a 214px boxed "Inside this document" rail, separated by 38px gutters. The shell is capped at 1126px including padding, so the paper keeps real outer margins. At 1024–1439px the outline folds into a panel above the column; below 1024px the file index also folds into a panel above the document. The masthead is a 62px sticky bar (76px on phones, two rows) carrying the wordmark, repository standing head, italic file path, branch chip, and the GitHub action.

Vertical rhythm is 4/8/16/24/34/44px, with more space above a section slug than below it (2.2em above, 0.95em below). Paragraphs sit 1.02em apart; the document's last child loses its bottom margin. The reading measure is fixed by the 596px column, not by paragraph width.

**Breakpoints:** 560px (masthead reflows to two rows), 640px (mobile scale and padding), 1023px (file index becomes a rail), 1439px (outline becomes a rail).

## Elevation & Depth

There are no shadows, no blurs, no gradients, and no elevation on the page. Depth is entirely typographic: the 2px masthead rule sits under a 1px rule with a 3px gap; section rules are 2px; row separators are 1px; the rail box is a 1px border. The only moving gradient is the loading sweep, which is a status signal, not decoration.

**Shadow Vocabulary:** none.

## Shapes

Everything is a right angle. `border-radius` is 0 on the input, buttons, rail boxes, code extracts, tables, and images. Meaning is carried by square marks: a 4–5px oxblood square marks the current file and the current outline entry; the file index's folders carry dotted leaders and real counts; the outline carries dotted leaders and ordinals. Rules are 1px for rows, 2px for section and failure openers, and a 1px + 2px pair for the masthead.

## Components

**Masthead.** Sticky, page-coloured, a 1px ink rule on the inner bar and a 2px ink rule 3px below it. Wordmark is 11px sans capitals; the repository is 17px serif bold; the file is 15px serif italic muted; the branch chip is 11px sans capitals in a 1px square border; the GitHub action is 11px sans capitals with an oxblood 10px arrow, underlining on hover.

**File index.** A ruled list, no box at desktop width. Folder rows are serif 600 with a dotted leader to a real recursive file count in 11px muted tabular figures. File rows are serif 14px; a muted, unclickable file is set in a warm grey; the current file is oxblood, 650 weight, on an oxblood-soft tint with a 4px square. At phone widths the index becomes a 1px-bordered panel with a 32px fold button and 34px rows.

**Inside this document.** A 1px-bordered box at 1440px with a ruled 11px caps label, then a nested `<ol>` of links. Each row is label, dotted leader, and oxblood-capable ordinal, separated by hairlines. The current section is oxblood 650 on a tint with a 4px square. The rail is sticky, scrolls internally, and folds into a panel with a 32px chevron below 1440px.

**Section slug.** A 2px ink rule, then a 16px serif oxblood ordinal and an 11.5px sans caps label. Applied to the shallowest repeated heading level by the outline renderer; counters increment only for slugs.

**Extract (code).** A 1px rule-strong border, 0 radius, code-bg fill, 12.5px mono, 14px/16px padding. Tab focus is granted only when the block actually scrolls sideways; the focus ring is the global 2px oxblood ring.

**Field and Go.** A rectangular 56px field, 1px ink-muted border, paper ground, serif 17px input with an italic placeholder, and a square ink-filled Go block inset 4px; focus is a 2px oxblood outline at 2px offset; hover darkens the border to ink.

**Failure.** No card. A 2px ink rule at the column's top, a serif 1.85rem title, a muted message at 62ch, then a hairline and two rectangular actions (ink primary, 1px ghost). It occupies the column the document would have used.

## Do's and Don'ts

### Do:
- **Do** keep the reading column at 596px and body at 17.5px/1.66.
- **Do** let rules, dotted leaders, and square marks carry structure and state.
- **Do** set labels in 11px sans capitals with 0.16em tracking.
- **Do** use oxblood only as ink: links, ordinals, marks, the progress fringe.
- **Do** derive every number from real data (tree counts, heading order, section order).
- **Do** keep the 1px + 2px masthead pair and the 2px section rules.
- **Do** respect the system colour scheme and `prefers-reduced-motion`.

### Don't:
- **Don't** add cards, shadows, blurs, gradients, or rounded corners.
- **Don't** fill a surface with oxblood or introduce a second accent hue.
- **Don't** set body text, headings, or standfirsts in sans or mono.
- **Don't** invent folios, page counts, reading times, or repository statistics.
- **Don't** put a kicker above a heading, a side stripe on a box, or an emoji icon.
- **Don't** use blue, GitHub's link colour, or GitHub's card chrome.
- **Don't** bind the section slug to `h2` alone; bind it to the document's repeated shallowest level.
