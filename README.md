# Github Reader

A simple GitHub reader which simplifies the UI for you to read Markdown files conveniently.

Live at <https://5aharsh.github.io/github-reader/>.

## Usage

Paste `owner/repo` (or a whole GitHub URL) and hit Go. The repository's default README is
rendered with [markdown-it](https://github.com/markdown-it/markdown-it) and sanitised with
[DOMPurify](https://github.com/cure53/DOMPurify) before it reaches the page.

Links to other Markdown files in the same repository open in the reader too, whether they
are relative (`docs/setup.md`) or full GitHub blob URLs, so a README's documentation can be
read without leaving the page. Everything else still opens on GitHub in a new tab.

The file tree lists the repository at the branch being read. Markdown files open in the
reader; other files are listed, greyed out, and unclickable.

Headings are collected into an index on the right, nested by level and marked with the
section being read. On screens too narrow for a third column it folds into a panel above
the document.

The search and the open file live in the `?q=`, `path=` and `ref=` query string, so any view
is linkable and the browser's back/forward buttons move between files. The `ref` is the
branch, tag or commit the file was read from, and is left out for the default branch.

## Features
- [x] Pull the default README to the reader
- [x] Browse the repository's file tree and open any Markdown file from it
- [x] Move through a document from an index of its headings that follows the scroll
- [x] Follow links to other Markdown files without leaving the reader
- [x] Rewrite relative image and link paths so they resolve against the repository
- [x] Sanitise README HTML before rendering it
- [x] Show YAML front matter as a metadata table instead of stray Markdown
- [x] Keep the repository, file, branch and a link to GitHub in a slim reading bar
- [x] Read at a comfortable measure in light or dark, following the system theme or choosing one
- [x] Show how far through a document you have scrolled
- [x] Report missing repositories and rate limiting instead of spinning forever, with a retry
- [x] Print a document without the reader's own furniture

## Notes

The theme control in the masthead offers System, Light and Dark. System follows the device; a chosen Light or Dark is kept in the browser.

The GitHub REST API is read anonymously, which allows 60 requests per hour per IP.
Hitting that limit shows a message with the time until the window resets.
