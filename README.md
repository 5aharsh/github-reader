# Github Reader

A simple GitHub reader which simplifies the UI for you to read Markdown files conveniently.

Live at <https://5aharsh.github.io/github-reader/>.

## Usage

Paste `owner/repo` (or a whole GitHub URL) and hit Go. The repository's default README is
rendered with [markdown-it](https://github.com/markdown-it/markdown-it) and sanitised with
[DOMPurify](https://github.com/cure53/DOMPurify) before it reaches the page.

The search lives in the `?q=` query string, so any view is linkable and the browser's
back/forward buttons move between READMEs.

## Features
- [x] Pull the default README to the reader
- [x] Rewrite relative image and link paths so they resolve against the repository
- [x] Sanitise README HTML before rendering it
- [x] Report missing repositories and rate limiting instead of spinning forever

## Notes

The GitHub REST API is read anonymously, which allows 60 requests per hour per IP.
Hitting that limit shows a message with the time until the window resets.
