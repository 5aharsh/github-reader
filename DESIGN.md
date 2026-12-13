---
name: GitHub Reader
description: A quiet reading page for a repository's Markdown, with a clean sans apparatus around a serif column.
colors:
  page: "#f4ecdc"
  paper: "#fbf6ea"
  ink: "#1b1814"
  ink-strong: "#12100c"
  ink-muted: "#6d6353"
  rule-soft: "#e3d9c6"
  rule-strong: "#b9ab92"
  tint: "#ece1cd"
  code-bg: "#f7f0e2"
  oxblood: "#7d2c1f"
  oxblood-deep: "#5e1f15"
  oxblood-soft: "rgba(125, 44, 31, 0.09)"
  danger: "#99291c"
typography:
  display:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "clamp(2.6rem, 6.8vw, 4.1rem)"
    fontWeight: 650
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  ui:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "15.5px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  small:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0em"
  hint:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  lead:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.05rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  heading:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 650
    lineHeight: 1.2
    letterSpacing: "-0.02em"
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
  theme-control:
    backgroundColor: "transparent"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.none}"
    height: "32px"
    padding: "0 8px"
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
  file-row:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    padding: "3px 8px 3px 20px"
  toc-row:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    padding: "5px 8px"
---

# Design System: GitHub Reader

## Overview

**Creative North Star: "The Well-Set Paper"**

The reading column is the paper; everything around it is a clean apparatus. The document is set in a warm serif on rag stock, with numbered section rules and oxblood only as the second ink. The masthead, landing page, file list, outline, buttons, fields, and failure states are the system sans: quiet, legible, and clearly not part of the text. The serif is reserved for reading; it never labels a control.

The rails are deliberately plain. No dotted leaders, counts, ordinals, boxes, or nested guide rules: a single hairline under each rail label, indentation for nesting, and a restrained oxblood tint for the one current item carry all the structure they need. The article keeps its numbered section openers because they belong to the document; the chrome keeps no newspaper furniture at all.

Warm cream and oxblood are a deliberate, user-pinned palette. The weight of the ink, the strict two-ink discipline, and the lack of cards or shadows keep it from reading as decoration. Every number shown is real: section numbers come from the document's order, and nothing invents folios or counts. The theme control defaults to the system scheme, stores an explicit Light or Dark choice, and resolves before the first paint.

**Key Characteristics:**
- Serif reading column on warm rag stock; sans apparatus everywhere else.
- Warm black ink and one oxblood second ink.
- Plain ruled rails with no leaders, counts, ordinals, or boxes.
- Flat: no gradients, blur, radius, or elevation.
- System theme by default; Light and Dark remembered.
- Real data only.

## Colors

A two-ink print palette on warm stock, with the theme control using the same ink and line tokens.

### Primary
- **Oxblood** (#7d2c1f, light; #d98b7a, dark): links inside the document, section numbers, the progress fringe, current-state text and tint. Never a fill behind light text.
- **Oxblood Deep** (#5e1f15, light; #eaab9c, dark): link and action hover.

### Neutral
- **Rag Page** (#f4ecdc, light; #14110d, dark): page ground, sticky masthead, and the landing.
- **Paper** (#fbf6ea, light; #1b1711, dark): the input field; never a card.
- **Ink** (#1b1814, light; #e9dfcd, dark): running text, labels, rules.
- **Ink Strong** (#12100c, light; #f6eddc, dark): titles and strong emphasis.
- **Ink Muted** (#6d6353, light; #a99c86, dark): standfirst, metadata, secondary navigation, unclickable files.
- **Rule Soft** (#e3d9c6, light; #2c2519, dark) and **Rule Strong** (#b9ab92, light; #574b39, dark): row separators and rail headers.
- **Tint** (#ece1cd, light; #201b14, dark): hover fills.
- **Code** (#f7f0e2, light; #1f1a13, dark): inline code and extracts.

### Named Rules

**The Second Ink Rule.** Oxblood is a printing ink. It may underline, number, tint, and mark; it may not fill a button, a card, or a badge.

**The Achromatic Field Rule.** The page around the column stays paper and ink. Colour appears only at the frame's edge (the progress fringe) and at the reader's exact position (the current mark).

## Typography

**Display & UI:** the system sans, with the full weight range available. **Reading:** Iowan Old Style, with Palatino, Book Antiqua, and Georgia fallbacks. **Code:** the system mono. No webfont is loaded, by user decision.

The separation is absolute: the serif sets the title, standfirst, body, quotes, tables, and code captions only. The moment text is a label, a path, a heading of the app, a button, a rail row, or an error, it is the sans.

### Hierarchy
- **Display** (650 sans, `clamp(2.6rem, 6.8vw, 4.1rem)`, 1.02, -0.035em): the landing wordmark.
- **UI** (400 sans, 15.5px, 1.5): supporting copy and the failure message.
- **Lead** (400 sans, 1.05rem, 1.6): the landing lede.
- **Small** (400 sans, 13.5px, 1.45): masthead path and context, rail rows, examples.
- **Hint** (400 sans, 12.5px, 1.5): hints, field errors, rail notes, nested outline entries.
- **Title** (500 serif, `clamp(2.4rem, 5.2vw, 3.15rem)`, 0.99, -0.022em): the document's h1 when it is the title.
- **Standfirst** (italic serif, 1.1em, 1.5): the first paragraph after a title, closed by a hairline.
- **Section slug** (700 sans, 11.5px, 1.6, 0.17em, uppercase, 2px ink rule above, oxblood serif section number at 16px): the repeated shallowest heading level, h1 to h6.
- **Subhead** (600 serif, 1.18em, 1.32): h3 inside a slugged section.
- **Body** (400 serif, 17.5px, 1.66, 832px column; 752px text measure at 1440): the document.
- **Heading** (650 sans, 1.5rem, 1.2, -0.02em): the failure title.
- **Label** (700 sans, 11px, 0.16em, uppercase): wordmark, rail labels, theme control, buttons, metadata.
- **Mono** (12.5px pre; 0.82em inline): code, paths, tabular numbers.

### Named Rules

**The Column Rule.** The serif never appears outside `#ghr-content`. Chrome, rails, the landing, and failures are sans.

**The Ordinal Rule.** Section numbers are the document's own order and are set in oxblood with tabular figures. The outline shows no numbers, and no folios or counts are invented.

## Layout

A three-column shell at 1440px and wider: a 264px plain file list, an 832px document column, and a 224px plain outline, separated by 40px gutters, inside a 1400px shell. The document column keeps the original card's 40px inner margin (easing to zero on a phone), so the text measure is 752px at 1440 and 600px at 1024, instead of the column's full width. At 1024–1439px the outline folds into a panel above the column; below 1024px the file list also folds. Panels are separated by a single top and bottom hairline, with a hairline under the label; there are no boxes or side borders.

The masthead is a 62px sticky bar (76px on phones, two rows) carrying the wordmark, the repository, the file path, the branch chip, the theme control, and the GitHub action. On the landing the same theme control sits fixed at the top right. Vertical rhythm is 4/8/16/24/34/44px; section openers keep more space above than below (2.2em / 0.95em), and paragraphs sit 1.02em apart.

**Breakpoints:** 560px (masthead reflows to two rows), 640px (mobile scale, theme label hidden), 1023px (file list becomes a rail), 1439px (outline becomes a rail).

## Elevation & Depth

No shadows, blurs, gradients, or elevation. Depth is typographic: a 1px + 2px masthead rule pair with a 3px gap, a 2px section rule, 1px row separators, and a 1px rule under each rail label. The only looped motion is the loading sweep, which is a status cue.

**Shadow Vocabulary:** none.

## Shapes

Everything is a right angle; `border-radius` is 0 on fields, buttons, code, tables, images, and the theme control. Meaning is carried by rules, indentation, weight, and one restrained tint. The current file and current outline entry share the same treatment: oxblood text, 650 weight, and an oxblood-soft tint. No squares, leaders, counts, or ordinals are used in the rails.

## Components

**Masthead.** Sticky, page-coloured; a 1px ink rule on the inner bar and a 2px ink rule 3px below. The wordmark is 11px sans capitals; the repository is 15.5px sans 650; the file path is 13.5px sans muted; the branch chip is 11px sans capitals in a 1px square border; the theme control and GitHub action are 11px sans capitals.

**Theme control.** A button with a 14px line icon and a `System`, `Light`, or `Dark` label; 32px tall in the masthead, 34px square (label hidden) at 640px and below, and fixed at the landing's top right. Hover adds a 1px rule-coloured border and a tint; focus uses the global 2px oxblood ring. Each press moves through the available modes and updates the stored choice; leaving System always changes the visible scheme. System is the default and follows the device.

**File list.** A plain sans list at 13.5px. Folders are 600 with a 12px chevron; files are 400. Nesting is indentation only. The current file is oxblood 650 on an oxblood-soft tint. Unclickable files are muted; no counts, leaders, or squares. At phone widths the list is a panel with a 32px fold button and 34px rows.

**Outline.** A plain 13.5px sans list under an 11px caps label and a single hairline. Nested headings are indented and muted; the current entry is oxblood 650 on a tint. No ordinals, leaders, boxes, or row rules. It folds at 1440px, sticks while reading, and scrolls internally.

**Section slug.** A 2px ink rule, a 16px serif oxblood section number, and an 11.5px sans caps label, applied to the repeated shallowest heading level.

**Extract (code).** A 1px rule-strong border, 0 radius, code-bg fill, 12.5px mono, 14px/16px padding. Only a code block that actually scrolls sideways enters the tab order.

**Field and Go.** A rectangular 56px field, 1px ink-muted border, paper ground, 15.5px sans input with a muted placeholder, and a square ink-filled Go block. Focus is a 2px oxblood outline at 2px offset.

**Failure.** No card: a 2px ink rule, a 24px sans 650 title, muted 15.5px copy, then a hairline and two rectangular actions. It occupies the column the document would have used.

## Do's and Don'ts

### Do:
- **Do** keep the serif inside the reading column, and set every piece of chrome in the system sans.
- **Do** keep body at 17.5px/1.66 and the document column at 832px (752px text measure at 1440).
- **Do** separate rails with one hairline under the label and indentation alone.
- **Do** mark the current item with oxblood text, 650 weight, and a faint tint.
- **Do** default the theme to the system scheme, resolve it before paint, and remember an explicit choice.
- **Do** let rules carry structure: 1px rows, 2px section and failure openers, a 1px + 2px masthead pair.
- **Do** derive numbers from real order; no invented folios, counts, or statistics.

### Don't:
- **Don't** set chrome, rails, landing copy, or errors in the reading serif.
- **Don't** add dotted leaders, counts, ordinals, boxes, or nested guide rules to the rails.
- **Don't** add cards, shadows, blurs, gradients, or rounded corners.
- **Don't** fill a surface with oxblood or introduce a second accent hue.
- **Don't** put a kicker above a heading, a side stripe on a box, or an emoji icon.
- **Don't** use blue, GitHub's link colour, or GitHub's card chrome.
- **Don't** let a stored theme block the system default on a first visit.
