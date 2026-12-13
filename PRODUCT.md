# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two confirmed audiences with one priority:

- **Primary: the deep reader.** Someone who opens a repository's documentation and reads for ten minutes or more — a library's README, a project's docs folder, a spec. They want the text, not the forge around it. Calm measure, an outline they can consult, and nothing competing for attention.
- **Secondary: the skimmer.** Someone moving between repositories and files to find the one paragraph they need. They need orientation — which repo, which file, which branch, where am I in the list — and quick movement, but the reading view remains the default experience.

## Product Purpose

Read a GitHub repository's Markdown on a quiet page. A visitor pastes `owner/repo` (or a whole GitHub URL) and the default README renders; the repository's file tree and the current document's headings sit beside it. Success is a reader who forgets they are on GitHub at all, and can leave a link that reopens exactly what they were reading.

## Positioning

The reader is the product, not a mode of GitHub. It keeps the parts of a repository that serve reading — the README, the other Markdown files, the branch being read, the heading outline — and discards the rest of the forge. State lives in the query string (`?q=`, `path=`, `ref=`), so any view is linkable and back/forward move between files; links between Markdown files stay inside the reader, and relative image and link paths are rewritten to resolve against the repository. Everything else is still one click from GitHub.

## Operating Context

- Opened from a link someone shared, from the repository's own README, or from the landing form.
- Long, variable-length documents: headings from `h1` to `h6`, tables, code blocks, images, HTML, YAML front matter, footnotes.
- Read on a laptop in daylight or at night, and on a phone in one hand. The theme control defaults to the system scheme and can be pinned to Light or Dark.
- Documents are sometimes printed or saved as PDF; the reader's own furniture must not print.
- The GitHub REST API is read anonymously: 60 requests per hour per IP, so the reader must report failures and rate limits honestly, with retry.
- Deployed as static files (GitHub Pages) with no build step.

## Capabilities and Constraints

Confirmed behaviour that future work must preserve:

- Search accepts `owner/repo` or a GitHub URL; invalid input reports a field-level error.
- Default README loads on search; the file tree lists the branch being read; Markdown files open in the reader, other files are listed, muted and unclickable.
- Markdown is rendered by markdown-it and sanitised by DOMPurify before it reaches the page; front matter renders as a metadata table.
- Heading index follows the scroll, nests by level, marks the current section; on narrow screens it folds into a panel.
- Repository, file, branch and a link to GitHub stay in a slim reading bar; read progress is shown.
- Loading, empty, error, rate-limited and retry states all exist and are announced (`role="status"`, `aria-live`).
- Print drops the bar, hero, tree, outline and progress.
- Single HTML page, `style/ghr.css`, two scripts; no framework, no bundler.
- Third-party CSS (`github-markdown-css`) supplies element coverage for the rendered document and is themed through its CSS custom properties.

## Brand Commitments

- Name: **GitHub Reader**. The mark of the product is a quiet reading page, not a GitHub derivative.
- Confirmed visual direction (2025-12-13): editorial print inside the reading column; system serif stacks only, no webfonts; warm paper and ink palette with an oxblood-red accent. Chrome outside the document is set in the system sans, not the reading serif.
- Confirmed theme behaviour: System by default, with explicit Light and Dark available and remembered.
- No accounts, no branding of GitHub beyond the repository's own identity; the "Open on GitHub" escape hatch stays.

## Evidence on Hand

`README.md` — the product's real feature list and notes. Live repository content is fetched at runtime; no fixture documents ship. There are no marketing claims, testimonials, benchmarks or screenshots in the repository. Working screenshots of the incumbent UI are kept under `.shots/` (not shipping material).

## Product Principles

1. **The text is the interface.** Every chrome decision is measured by how little it takes from the paragraph.
2. **Orientation without furniture.** Repo, file, branch, outline and position should be available at a glance, not permanently shouting.
3. **State is a URL.** Any view must survive a copy-paste and the back button.
4. **Honest failure.** Missing repositories, rate limits and empty trees are reported in words, with a way forward.
5. **Nothing between the reader and the page.** No sign-in, no interstitials, no loading theatre.

## Accessibility & Inclusion

- Keyboard reachable throughout, with visible `:focus-visible` rings; the document region is focusable after navigation.
- Live regions announce loading, loaded and failed states; the file tree summarises its constraints for screen readers.
- `prefers-reduced-motion` removes transitions, spinner rotation and entrance animation.
- The system scheme is resolved before paint; an explicit Light/Dark override is stored in the browser. `meta[name=color-scheme]` and a live `theme-color` are declared.
- Body text and links must hold contrast in both schemes; muted text is reserved for genuinely secondary information.
