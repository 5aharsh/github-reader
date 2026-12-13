---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Surface brief — index.html (GitHub Reader: landing + reader)

- **Scope:** the whole single page: landing hero, reading bar, file index, reading column, inside index, loading / empty / error / rate-limit states, print.
- **Mode:** Read (the reader is the surface; the landing is its front page).
- **Audience and job:** the deep reader of one repository document, with the skimmer served by orientation rather than extra chrome.
- **Constraint:** no functional regressions. Same DOM hooks, IDs, query-string state, breakpoints (1023 / 1439), states, print. User-directed additions: a System/Light/Dark theme control (system by default, remembered) and the removal of newspaper furniture from the rails.
- **Proof:** real repository content through the GitHub API; no fabricated metadata, counts or folios.

## Direction contract

**THESIS:** The reader is a well-set paper: the repository is the standing head, the file list is the paper's index, and the document is the lead story. It refuses the card-on-canvas docs shell.

**OWN-WORLD:** Warm rag ground, ink and one oxblood second ink; hairlines and double rules instead of boxes and shadows; the serif is reserved for the reading column and every label, rail, landing line and control is the system sans; plain rails with no leaders, counts, ordinals or boxes; current state as oxblood text plus a faint tint; rectangular controls only.

**STORY:** A reader arrives from a shared link, sees which repository and file they are in, reads one calm column at a generous measure, consults the plain outline to move through the document, can pin the page to light or dark, and leaves for GitHub only when the Markdown runs out.

**FIRST VIEWPORT:** An oxblood progress fringe, one 62px masthead rule pair over the standing head (repo, file, branch chip, theme control, open-on-GitHub caps), then a 264px plain file list, an 832px document column with a 752px text measure (serif title and numbered section slugs), and a 224px plain outline rail. No cards, no boxes, no leaders.

**FORM:** Ranked grounded form 6 — broadsheet and literary-review typography; seed:dac2d82172330007.

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Open decisions

None. Palette, type family, and layout are confirmed; no image assets are needed.
