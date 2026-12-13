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
- **Constraint:** no functional change. Same DOM hooks, IDs, query-string state, breakpoints (1023 / 1439), states, print, light and dark following the system.
- **Proof:** real repository content through the GitHub API; no fabricated metadata, counts or folios.

## Direction contract

**THESIS:** The reader is a well-set paper: the repository is the standing head, the file list is the paper's index, and the document is the lead story. It refuses the card-on-canvas docs shell.

**OWN-WORLD:** Warm rag ground, ink and one oxblood second ink; hairlines and double rules instead of boxes and shadows; dotted leaders and square state marks; serif prose in system stacks, sans small caps for labels; rectangular controls only.

**STORY:** A reader arrives from a shared link, sees which repository and file they are in, reads one calm column held to 65–75 characters, consults the inside index to move through the document, and leaves for GitHub only when the Markdown runs out.

**FIRST VIEWPORT:** An oxblood progress fringe, one 64px masthead rule pair over the standing head (repo, italic file, branch chip, open-on-GitHub caps), then a 200px ruled file index, a 596px lead column with a 48px title and numbered section slugs, and a boxed "Inside this document" rail at 214px. No cards.

**FORM:** Ranked grounded form 6 — broadsheet and literary-review typography; seed:dac2d82172330007.

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Open decisions

None. Palette, type family, and layout are confirmed; no image assets are needed.
