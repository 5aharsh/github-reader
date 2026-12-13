const $ = document.querySelector.bind(document);

// GitHub usernames and repo names have fairly narrow alphabets. Rejecting
// anything else early keeps bad input out of the API URL.
const USER_RE = /^[A-Za-z0-9][A-Za-z0-9-]*$/;
const REPO_RE = /^[A-Za-z0-9._-]+$/;

// Links to these files stay in the reader; everything else is GitHub's job.
const MARKDOWN_RE = /\.(?:md|markdown)$/i;

// The file tree becomes a collapsible panel above the document on narrow screens.
const TREE_NARROW = "(max-width: 1023px)";

// The outline is a panel above the document until the shell is wide enough to
// stand a third column beside it.
const TOC_NARROW = "(max-width: 1439px)";

const INVALID_REPO = "Enter a repository as owner/repo, or paste a GitHub URL.";
const DEFAULT_TITLE = "GitHub Reader";
const API_HEADERS = { Accept: "application/vnd.github+json" };

// markdown-it knows nothing about YAML front matter, so a document that opens
// with `---` renders the opening fence as a rule and the closing fence as a
// setext heading over the metadata. GitHub shows the metadata as a table, so
// this rule claims the block before the horizontal-rule rule can.
const FRONT_MATTER_FENCE = /^---[ \t]*$/;

// YAML is a big language; front matter in practice is a flat list of keys.
// Nested lines are folded into the key above them so nothing is silently lost.
let frontMatterRows = (source) => {
    var rows = [];
    var last = null;

    var lines = source.split(/\r?\n/);
    var filled = lines.filter((line) => line.trim());
    // YAML allows the whole block to be indented; measure against the shallowest
    // line so nested keys stay distinguishable from top-level ones.
    var indent = filled.length
        ? Math.min.apply(null, filled.map((line) => line.match(/^[ \t]*/)[0].length))
        : 0;

    lines.forEach((raw) => {
        var line = raw.slice(indent);
        if (!line.trim() || /^\s*#/.test(line)) return;

        var pair = line.match(/^([A-Za-z0-9_.-]+)\s*:\s*(.*)$/);
        if (pair) {
            last = [pair[1], pair[2].trim()];
            rows.push(last);
            return;
        }

        if (!last || !/^\s+\S/.test(line)) return;
        var extra = line.trim().replace(/^-[ \t]*/, "");
        last[1] = last[1] ? last[1] + ", " + extra : extra;
    });

    return rows.map(([key, value]) => [key, value.replace(/^(['"])(.*)\1$/, "$2")]);
};

let frontMatter = (markdown) => {
    markdown.block.ruler.before("hr", "ghr_front_matter", (state, startLine, endLine, silent) => {
        if (startLine !== 0 || state.blkIndent !== 0) return false;

        var fence = state.src.slice(state.bMarks[0] + state.tShift[0], state.eMarks[0]);
        if (!FRONT_MATTER_FENCE.test(fence)) return false;

        // A lone `---` is an ordinary rule, so the block needs a closing fence.
        var close = 0;
        for (var line = 1; line < endLine; line++) {
            var text = state.src.slice(state.bMarks[line] + state.tShift[line], state.eMarks[line]);
            if (!FRONT_MATTER_FENCE.test(text)) continue;
            close = line;
            break;
        }
        if (!close) return false;
        if (silent) return true;

        var token = state.push("ghr_front_matter", "", 0);
        token.content = state.src.slice(state.eMarks[0], state.bMarks[close]);
        token.map = [0, close + 1];
        state.line = close + 1;
        return true;
    }, { alt: ["paragraph", "reference", "blockquote", "list"] });

    markdown.renderer.rules.ghr_front_matter = (tokens, idx) => {
        var rows = frontMatterRows(tokens[idx].content);
        if (!rows.length) return "";

        return '<table class="ghr-frontmatter"><tbody>' + rows.map(([key, value]) =>
            '<tr><th scope="row">' + markdown.utils.escapeHtml(key) + "</th>" +
            "<td>" + markdown.utils.escapeHtml(value) + "</td></tr>"
        ).join("") + "</tbody></table>\n";
    };
};

const md = markdownit({
    breaks: false,
    html: true,
    linkify: true,
    typographer: true,
});

frontMatter(md);

// Tracks the in-flight request so a fast second navigation cannot be
// overwritten by a slower first one.
let inFlight = null;

// The file on screen, as { target, ref, path }. Relative links resolve against
// it, so it is kept apart from whatever the address bar happens to show.
let reading = null;

// Canonical key of the route on screen. Anchor clicks and back/forward land on
// the same route often enough that reloading it would be wasteful.
let activeKey = null;

// The route on screen, kept so the failure state can offer a retry.
let currentRoute = null;

/**
 * Accepts "owner/repo", "owner/repo/", "https://github.com/owner/repo" and
 * friends, and returns a normalised { user, repo, slug } or null.
 */
let parseRepo = (input) => {
    if (typeof input !== "string") return null;

    var raw = input.trim();
    var fromUrl = /^(?:https?:\/\/)?(?:www\.)?github\.com\//i.test(raw);

    var slug = raw
        .replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, "")
        .replace(/\/+$/, "");

    // Clone URLs end in .git; the repository name itself does not.
    if (fromUrl) slug = slug.replace(/\.git$/i, "");

    var parts = slug.split("/");
    if (parts.length !== 2) return null;

    var user = parts[0];
    var repo = parts[1];
    if (!USER_RE.test(user) || !REPO_RE.test(repo)) return null;
    if (/^\.+$/.test(repo)) return null;

    return { user: user, repo: repo, slug: user + "/" + repo };
};

let showFormError = (message) => {
    var error = $("#ghr-form-error");
    error.textContent = message || "";
    error.hidden = !message;
    $("#github-url").setAttribute("aria-invalid", message ? "true" : "false");
};

/* ------------------------------------------------------------------ *
 * View state
 * ------------------------------------------------------------------ */

// The two screens: the search hero and the reader. The bar belongs to the
// reader, so it comes and goes with it.
let setView = (on) => {
    $("#ghr-bar").hidden = !on;
    $("#ghr-view").hidden = !on;
    $("#ghr-search").hidden = on;
};

let showLoading = (target) => {
    setProgress(false);
    clearOutline();
    $("#ghr-view").setAttribute("aria-busy", "true");
    $("#ghr-loading").hidden = false;
    $("#ghr-loading-label").textContent = target ? "Loading " + target.slug + "\u2026" : "Loading\u2026";
    $("#ghr-content").hidden = true;
    $("#ghr-content").innerHTML = "";
    $("#ghr-error").hidden = true;
};

// A code block that scrolls sideways needs to be reachable by keyboard; one
// that fits should not add a tab stop to a code-heavy document.
let markScrollableCode = (root) => {
    root.querySelectorAll("pre").forEach((pre) => {
        if (pre.scrollWidth > pre.clientWidth + 1) pre.setAttribute("tabindex", "0");
        else pre.removeAttribute("tabindex");
    });
};

let showContent = (markdown, data, route) => {
    $("#ghr-loading").hidden = true;
    $("#ghr-error").hidden = true;
    $("#ghr-view").setAttribute("aria-busy", "false");

    // Markdown is untrusted input: sanitise before it touches the DOM.
    var content = $("#ghr-content");
    content.innerHTML = DOMPurify.sanitize(md.render(markdown));
    addHeadingAnchors(content);
    renderOutline(content);

    reading = {
        target: route.target,
        // A ref in the route may be a guess taken from a blob link, while the
        // response states the branch the file really came from.
        ref: documentRef(data) || route.ref,
        path: data.path || route.path,
    };
    rewriteLinks(content, reading);
    updateBar(reading, route);

    // A document requested without a ref came from the default branch, which
    // lets HEAD be recognized as the same tree when the address gains the ref.
    if (!route.ref && reading.ref) treeDefaults.set(reading.target.slug, reading.ref);

    // A blob link's ref can contain slashes, so the fetch sometimes corrects
    // the branch. The tree follows the branch the file really came from.
    if (route.ref && reading.ref !== route.ref) loadTree(reading.target, reading.ref);
    markTreeCurrent(reading.target, reading.path);

    document.title = documentTitle(reading.target, reading.path);
    $("#ghr-status").textContent =
        "Loaded " + (reading.path || "the README") + " for " + reading.target.slug;

    content.hidden = false;
    // The article node is reused between files, so restart the entrance.
    markScrollableCode(content);
    delete content.dataset.enter;
    void content.offsetWidth;
    content.dataset.enter = "true";
    syncAddressBar(route, reading);

    // Hand the document to keyboard and screen reader users at its start.
    content.focus({ preventScroll: true });

    // A fragment in the address bar has no target until the document is in the
    // DOM, so the browser has already tried (and failed) to scroll to it.
    requestAnimationFrame(() => {
        if (window.location.hash) scrollToHash();
        else window.scrollTo(0, 0);
        setProgress(true);
        updateOutlineActive();
    });
};

let documentTitle = (target, path) =>
    (path ? path + " \u00b7 " + target.slug : target.slug) + " \u2014 GitHub Reader";

/** Where the file on screen lives on github.com, for the bar and error states. */
let githubUrl = (target, ref, path) => {
    var base = "https://github.com/" + target.slug;
    if (!path) return base + "#readme";
    return base + "/blob/" + encodePath(ref || "HEAD") + "/" + encodePath(path);
};

let updateBar = (doc, route) => {
    $("#ghr-repo").textContent = doc.target.slug;

    var path = doc.path || "";
    $("#ghr-path").textContent = path;
    $("#ghr-path").title = path;
    $("#ghr-path").hidden = !path;
    $("#ghr-slash").hidden = !path;

    // The default README comes with a branch nobody asked for, so only a ref
    // that was actually in the address is worth showing.
    var ref = route && route.ref ? route.ref : "";
    $("#ghr-ref").textContent = ref;
    $("#ghr-ref").title = ref ? "Branch or tag: " + ref : "";
    $("#ghr-ref").hidden = !ref;

    $("#ghr-github").href = githubUrl(doc.target, doc.ref, doc.path);
};

let showError = (message, route) => {
    clearOutline();
    $("#ghr-loading").hidden = true;
    $("#ghr-content").hidden = true;
    $("#ghr-error").hidden = false;
    $("#ghr-view").setAttribute("aria-busy", "false");
    $("#ghr-error-msg").textContent = message;

    var github = $("#ghr-error-github");
    github.hidden = !(route && route.target);
    if (route && route.target) github.href = githubUrl(route.target, route.ref, route.path);

    // Nothing else on the screen explains the failure, so put the reader's
    // attention on it.
    $("#ghr-error").focus({ preventScroll: true });
};

/* ------------------------------------------------------------------ *
 * Reading progress
 * ------------------------------------------------------------------ */

// A frame is already queued to paint the bar.
let progressFrame = 0;

// Whether the bar should follow the document on screen. Scroll events keep
// arriving on the search screen and after a failure, where there is no
// document to be part-way through.
let progressOn = false;

// How far the viewport has moved through the document, from 0 to 1. A document
// short enough to need no scrolling is no distance through at all.
let scrollFraction = () => {
    var root = document.scrollingElement || document.documentElement;
    var span = root.scrollHeight - root.clientHeight;
    if (span <= 0) return 0;

    var fraction = root.scrollTop / span;
    return fraction < 0 ? 0 : fraction > 1 ? 1 : fraction;
};

// Scrolling fires far more often than the screen refreshes, so paint at most
// once a frame and let the browser choose when that frame is.
let updateProgress = () => {
    if (progressFrame) return;
    progressFrame = requestAnimationFrame(() => {
        progressFrame = 0;
        $("#ghr-progress").style.transform = "scaleX(" + (progressOn ? scrollFraction() : 0) + ")";
        updateOutlineActive();
    });
};

// Show the bar only while a document is on screen, and drop the last file's
// position so a new file does not start part-read.
let setProgress = (on) => {
    progressOn = on;
    $("#ghr-progress").dataset.active = on ? "true" : "false";
    updateProgress();
};

/* ------------------------------------------------------------------ *
 * Routing
 * ------------------------------------------------------------------ */

// A route is a repository plus the file in it: the path is relative to the
// repository root and the ref is the branch, tag or commit it was read at.
let routeFromParams = (params) => {
    var q = params.get("q");
    return {
        q: q,
        target: parseRepo(q),
        ref: params.get("ref") || null,
        path: params.get("path") || null,
    };
};

let routeKey = (route) =>
    [route.target ? route.target.slug : route.q || "", route.ref || "", route.path || ""].join("\u0000");

let routeUrl = (route) => {
    var params = new URLSearchParams();
    params.set("q", route.target.slug);
    if (route.path) {
        params.set("path", route.path);
        if (route.ref) params.set("ref", route.ref);
    }
    return "?" + params.toString();
};

let loaded = () => {
    var route = routeFromParams(new URL(document.location).searchParams);
    if (activeKey !== null && routeKey(route) === activeKey) {
        scrollToHash();
        return;
    }

    applyRoute(route);
};

let applyRoute = (route) => {
    activeKey = routeKey(route);
    currentRoute = route;

    if (!route.target) {
        // Keep whatever the user typed so it can be corrected in place.
        $("#github-url").value = route.q || "";
        unsetViewer();
        showFormError(route.q ? INVALID_REPO : "");
        return;
    }

    $("#github-url").value = route.target.slug;
    showFormError("");
    setViewer(route);
};

let navigate = (route, url) => {
    history.pushState({ q: route.q, ref: route.ref, path: route.path }, "", url || routeUrl(route));
    applyRoute(route);
};

let goHome = (event) => {
    // Leave modified clicks alone: they mean "open somewhere else".
    if (event && (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
    if (event) event.preventDefault();

    history.pushState({ q: "", ref: null, path: null }, "", document.location.pathname);
    applyRoute({ q: "", target: null, ref: null, path: null });
    $("#github-url").focus();
};

let searchAction = (e) => {
    e.preventDefault();

    var target = parseRepo($("#github-url").value);
    if (!target) {
        showFormError(INVALID_REPO);
        $("#github-url").focus();
        return;
    }

    showFormError("");
    $("#github-url").value = target.slug;
    navigate({ q: target.slug, target: target, ref: null, path: null });
};

// The examples on the search screen are just prefilled searches.
let useExample = (event) => {
    var example = event.target instanceof Element ? event.target.closest("[data-repo]") : null;
    if (!example) return;

    $("#github-url").value = example.dataset.repo;
    $("#ghr-find").requestSubmit();
};

/**
 * Reader links carry their route in the query string, so they keep working as
 * ordinary links (copy, open in a new tab). They are marked when rewritten so
 * in-file anchors and ordinary links are never mistaken for one.
 */
let followLink = (event) => {
    // Leave modified clicks alone: they mean "open somewhere else".
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    var target = event.target instanceof Element ? event.target.closest("a[data-ghr-reader]") : null;
    if (!target) return;

    var route = routeFromParams(new URL(target.href).searchParams);
    if (!route.target) return;

    event.preventDefault();

    // On phones the tree sits above the document, so collapse it on the way in.
    if (target.closest(".ghr-tree") && window.matchMedia(TREE_NARROW).matches) setTreeOpen(false);

    var url = new URL(routeUrl(route), document.location);
    url.hash = target.hash;
    navigate(route, url);
};

// Blob links do not separate the ref from the path, so a fetch can correct
// both. Show the corrected route without adding a history entry, and leave the
// short ?q= address of the default README alone.
let syncAddressBar = (route, doc) => {
    if (!route.path) return;
    if (route.path === doc.path && route.ref === doc.ref) return;

    var canonical = { q: doc.target.slug, target: doc.target, ref: doc.ref, path: doc.path };
    var url = new URL(window.location);
    url.search = routeUrl(canonical);
    history.replaceState(history.state, "", url);
    activeKey = routeKey(canonical);
};

/* ------------------------------------------------------------------ *
 * Loading and rendering
 * ------------------------------------------------------------------ */

let setViewer = (route) => {
    setView(true);
    updateBar({ target: route.target, ref: route.ref, path: route.path }, route);
    document.title = documentTitle(route.target, route.path);
    loadTree(route.target, route.ref);
    markTreeCurrent(route.target, route.path);
    showLoading(route.target);

    fetchDocument(route)
        .then((result) => {
            showContent(result.markdown, result.data, route);
        })
        .catch((error) => {
            if (error.name === "AbortError") return; // superseded by a newer navigation
            console.error(error);
            showError(error.message, route);
        });
};

let retry = () => {
    if (currentRoute && currentRoute.target) setViewer(currentRoute);
};

let unsetViewer = () => {
    setView(false);
    document.title = DEFAULT_TITLE;
    reading = null;
    clearOutline();
    $("#ghr-status").textContent = "";
    $("#ghr-view").removeAttribute("aria-busy");
    $("#ghr-loading").hidden = true;
    $("#ghr-error").hidden = true;
    $("#ghr-content").hidden = true;
    $("#ghr-content").innerHTML = "";
    setProgress(false);
};

let fetchDocument = async (route) => {
    if (inFlight) inFlight.abort();
    var controller = new AbortController();
    inFlight = controller;

    var data = route.path
        ? await fetchContents(route.target, route.ref, route.path, controller)
        : await fetchReadme(route.target, controller);

    return { markdown: await readMarkdown(data, route.target, controller), data: data };
};

let repoApi = (target) => "https://api.github.com/repos/" + target.user + "/" + target.repo;

let fetchReadme = async (target, controller) => {
    var response = await fetch(repoApi(target) + "/readme", {
        signal: controller.signal,
        headers: API_HEADERS,
    });

    if (!response.ok) throw apiError(response, target);
    return response.json();
};

/**
 * Reads one file by path. A 404 is not always fatal: a ref taken from a blob
 * link may contain slashes, so the caller can retry with a longer ref.
 */
let fetchContents = async (target, ref, path, controller) => {
    var requested = path;
    var attempts = 0;

    for (;;) {
        var data = await contentsAt(target, ref, path, controller);
        if (data) return data;

        var slash = path.indexOf("/");
        if (!ref || slash < 0 || attempts >= 2) {
            throw new Error(
                "Couldn't find " + requested + " in " + target.slug + ". Check the path and the branch."
            );
        }

        ref = ref + "/" + path.slice(0, slash);
        path = path.slice(slash + 1);
        attempts += 1;
    }
};

let contentsAt = async (target, ref, path, controller) => {
    var url = repoApi(target) + "/contents/" + encodePath(path);
    if (ref) url += "?ref=" + encodeURIComponent(ref);

    var response = await fetch(url, { signal: controller.signal, headers: API_HEADERS });
    if (response.status === 404) return null;
    if (!response.ok) throw apiError(response, target, path);

    var data = await response.json();
    if (Array.isArray(data)) {
        throw new Error(path + " is a folder, not a Markdown file.");
    }
    return data;
};

let readMarkdown = async (data, target, controller) => {
    if (data.encoding === "base64" && data.content) {
        return b64DecodeUnicode(data.content);
    }

    if (data.download_url) {
        // Files over 1 MB come back with an empty body.
        var raw = await fetch(data.download_url, { signal: controller.signal });
        if (!raw.ok) throw new Error("Couldn't download " + (data.path || "the README") + " for " + target.slug);
        return raw.text();
    }

    throw new Error("Couldn't read " + (data.path || "the README") + " for " + target.slug);
};

let rateLimitMessage = (response) => {
    var reset = Number(response.headers.get("x-ratelimit-reset"));
    if (reset > 0) {
        var minutes = Math.max(1, Math.ceil((reset * 1000 - Date.now()) / 60000));
        return (
            "GitHub's API rate limit was hit. Try again in about " +
            minutes + (minutes === 1 ? " minute." : " minutes.")
        );
    }
    return "GitHub's API rate limit was hit. Try again later.";
};

let apiError = (response, target, path) => {
    if (response.status === 404) {
        if (path) {
            return new Error("Couldn't find " + path + " in " + target.slug + ". Check the path and the branch.");
        }
        return new Error("Couldn't find " + target.slug + ". Check the owner and repository name.");
    }

    if (response.status === 403 || response.status === 429) {
        return new Error(rateLimitMessage(response));
    }

    var what = path ? path + " in " + target.slug : target.slug;
    return new Error("GitHub returned an error (" + response.status + ") for " + what + ".");
};

/**
 * The default README does not name the branch it came from, but both its API
 * url and its html_url do. Prefer the API url: it survives paths with spaces.
 */
let documentRef = (data) => {
    if (data.url) {
        try {
            var ref = new URL(data.url).searchParams.get("ref");
            if (ref) return ref;
        } catch (error) {
            // Fall through to html_url.
        }
    }

    if (!data.html_url || !data.path) return null;
    var blob = data.html_url.slice(0, data.html_url.length - data.path.length);
    var marker = blob.lastIndexOf("/blob/");
    if (marker < 0) return null;

    return safeDecode(blob.slice(marker + "/blob/".length).replace(/\/$/, ""));
};

/* ------------------------------------------------------------------ *
 * Link rewriting
 * ------------------------------------------------------------------ */

let repoPath = (doc) => doc.target.user + "/" + doc.target.repo + "/";

let blobBaseFor = (doc) =>
    doc.ref ? "https://github.com/" + repoPath(doc) + "blob/" + encodePath(doc.ref) + "/" : null;

let rawBaseFor = (doc) =>
    doc.ref ? "https://raw.githubusercontent.com/" + repoPath(doc) + encodePath(doc.ref) + "/" : null;

/**
 * Relative links in a Markdown file are relative to that file on GitHub, so
 * images have to load from raw.githubusercontent.com and other links have to
 * point at the blob view. Markdown files in the same repository stay here.
 */
let rewriteLinks = (root, doc) => {
    var blobBase = blobBaseFor(doc);
    var rawBase = rawBaseFor(doc);
    if (!blobBase) return;

    root.querySelectorAll("a[href]").forEach((a) => {
        var href = a.getAttribute("href");
        if (!href || href.startsWith("#")) return;

        // `README.md#usage` points back into the document already on screen.
        var internalHash = sameDocumentHash(href, doc.path);
        if (internalHash) {
            a.setAttribute("href", internalHash);
            return;
        }

        var reader = readerLink(href, doc);
        if (reader) {
            // A reader link stays in this tab, even if the author asked for one.
            a.removeAttribute("target");
            a.setAttribute("data-ghr-reader", "");
            a.setAttribute("href", reader);
            return;
        }

        a.setAttribute("target", "_blank");
        a.setAttribute("rel", "noopener noreferrer");
        if (isAbsolute(href)) return;

        var resolved = resolveInRepo(href, doc.path);
        if (!resolved) return;
        a.setAttribute("href", blobBase + encodePath(resolved.path) + resolved.search + resolved.hash);
    });

    root.querySelectorAll("img[src]").forEach((img) => {
        var src = img.getAttribute("src");
        img.setAttribute("loading", "lazy");
        if (!src || isAbsolute(src) || !rawBase) return;

        var resolved = resolveInRepo(src, doc.path);
        if (!resolved) return;
        img.setAttribute("src", rawBase + encodePath(resolved.path) + resolved.search);
    });
};

/**
 * Returns the reader url when `href` points at a Markdown file in the
 * repository on screen, or null when the link belongs to GitHub.
 */
let readerLink = (href, doc) => {
    var link = isAbsolute(href) ? repoBlobLink(href, doc) : resolveInRepo(href, doc.path);
    if (!link || !link.path || !MARKDOWN_RE.test(link.path)) return null;

    // Relative links keep the ref of the file they were found in.
    var ref = link.ref === undefined ? doc.ref : link.ref;
    return readerUrl(doc.target, ref, link.path, link.hash);
};

/**
 * Parses https://github.com/owner/repo/blob/<ref>/<path> when it belongs to the
 * repository on screen. Where the ref ends is a guess here: refs may contain
 * slashes, so the fetch retries with longer refs if the first one 404s.
 */
let repoBlobLink = (href, doc) => {
    var url;
    try {
        url = new URL(href);
    } catch (error) {
        return null;
    }

    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.hostname.toLowerCase().replace(/^www\./, "") !== "github.com") return null;

    var match = /^\/([^/]+)\/([^/]+)\/blob\/(.+)$/.exec(url.pathname);
    if (!match) return null;
    if (match[1].toLowerCase() !== doc.target.user.toLowerCase()) return null;
    if (match[2].toLowerCase() !== doc.target.repo.toLowerCase()) return null;

    var tail = safeDecode(match[3]);
    var ref = tail.split("/")[0];
    var path = tail.slice(ref.length + 1);

    // A link that names the branch already on screen leaves nothing to guess,
    // even when that branch name contains slashes.
    if (doc.ref && tail.startsWith(doc.ref + "/")) {
        ref = doc.ref;
        path = tail.slice(doc.ref.length + 1);
    }

    return { ref: ref, path: path, hash: url.hash || "" };
};

let readerUrl = (target, ref, path, hash) => {
    var params = new URLSearchParams();
    params.set("q", target.slug);
    params.set("path", path);
    if (ref) params.set("ref", ref);
    return "?" + params.toString() + (hash || "");
};

/**
 * Resolves a relative link against the directory of the file it appears in. A
 * leading slash is the repository root, and `..` cannot climb above it.
 */
let resolveInRepo = (href, docPath) => {
    var dir = docPath ? docPath.replace(/[^/]*$/, "") : "";

    var url;
    try {
        url = new URL(href, "https://repo.invalid/" + encodePath(dir));
    } catch (error) {
        return null;
    }

    if (url.protocol !== "https:" || url.host !== "repo.invalid") return null;

    return {
        path: safeDecode(url.pathname.replace(/^\/+/, "")),
        search: url.search,
        hash: url.hash,
    };
};

let sameDocumentHash = (href, path) => {
    var documentUrl = new URL(encodePath(path.replace(/^\/+/, "")), "https://github.invalid/");

    var target;
    try {
        target = new URL(href, documentUrl);
    } catch (error) {
        return null;
    }

    if (target.origin !== documentUrl.origin || target.pathname !== documentUrl.pathname) {
        return null;
    }

    // A link to the file already on screen is a link to the top of it.
    return target.hash || "#";
};

let encodePath = (path) => path.split("/").map(encodeURIComponent).join("/");

let isAbsolute = (url) => /^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith("//");

let safeDecode = (value) => {
    try {
        return decodeURIComponent(value);
    } catch (error) {
        return value;
    }
};

/* ------------------------------------------------------------------ *
 * Repository tree
 * ------------------------------------------------------------------ */

// The recursive tree endpoint returns the whole repository in one request,
// unlike the contents endpoint which needs one per directory. Results are
// kept for the life of the page so revisiting a branch spends nothing.
let treeCache = new Map();
let treeDefaults = new Map();
let treeRequest = null;
let treeView = null;
let treeWanted = null;
let treeFiles = new Map();
let treeDirs = new Map();
let treeOpenDirs = new Set();
let treeLast = null;

let treeKey = (target, ref) => target.slug + "\u0000" + (ref || "");

let loadTree = (target, ref) => {
    // The ref an address gains after load is often just the branch HEAD points
    // at. Treat the two as one tree so history does not refetch or collapse it.
    if (ref && treeDefaults.get(target.slug) === ref) ref = null;

    var key = treeKey(target, ref);
    treeLast = { target: target, ref: ref };

    if (treeView && treeView.key === key) {
        applyTreeCurrent();
        return;
    }

    var cached = treeCache.get(key);
    if (cached) {
        if (treeRequest) {
            treeRequest.controller.abort();
            treeRequest = null;
        }
        renderTree(target, ref, key, cached);
        return;
    }

    if (treeRequest && treeRequest.key === key) return;
    if (treeRequest) treeRequest.controller.abort();

    var controller = new AbortController();
    treeRequest = { key: key, controller: controller };

    showTreeLoading();

    fetchTree(target, ref, controller)
        .then((data) => {
            if (!treeRequest || treeRequest.controller !== controller) return;
            treeRequest = null;
            treeCache.set(key, data);
            renderTree(target, ref, key, data);
        })
        .catch((error) => {
            if (error.name === "AbortError") return;
            if (!treeRequest || treeRequest.controller !== controller) return;
            treeRequest = null;
            console.error(error);
            showTreeError(error);
        });
};

let fetchTree = async (target, ref, controller) => {
    var url = repoApi(target) + "/git/trees/" + encodeURIComponent(ref || "HEAD") + "?recursive=1";
    var response = await fetch(url, { signal: controller.signal, headers: API_HEADERS });
    if (!response.ok) throw treeApiError(response);

    var data = await response.json();
    var entries = (Array.isArray(data.tree) ? data.tree : [])
        .filter((entry) => entry && typeof entry.path === "string")
        .map((entry) => ({ path: entry.path, type: entry.type }));

    return { entries: entries, truncated: Boolean(data.truncated) };
};

let treeApiError = (response) => {
    if (response.status === 404) return new Error("Couldn't read the file list for this branch.");
    if (response.status === 403 || response.status === 429) return new Error(rateLimitMessage(response));
    return new Error("GitHub returned an error (" + response.status + ") for the file list.");
};

/**
 * Turns the flat entry list into folders and files. Directories are derived
 * from the file paths, since git does not store empty ones anyway.
 */
let treeFromEntries = (entries) => {
    var root = { name: "", path: "", dirs: new Map(), files: [] };

    entries.forEach((entry) => {
        if (!entry || typeof entry.path !== "string" || !entry.path) return;
        if (entry.type === "tree") return;

        var parts = entry.path.split("/").filter(Boolean);
        var name = parts.pop();
        if (!name) return;

        var dir = root;
        var walked = "";
        parts.forEach((part) => {
            walked = walked ? walked + "/" + part : part;
            var child = dir.dirs.get(part);
            if (!child) {
                child = { name: part, path: walked, dirs: new Map(), files: [] };
                dir.dirs.set(part, child);
            }
            dir = child;
        });

        dir.files.push({
            name: name,
            path: entry.path,
            markdown: MARKDOWN_RE.test(name),
        });
    });

    return root;
};

let treeNameOrder = (a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });

const TREE_CHEVRON =
    '<svg class="ghr-tree-chevron" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.7" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 2.5 3.5 3.5-3.5 3.5"></path></svg>';

let renderTree = (target, ref, key, data) => {
    var root = treeFromEntries(data.entries);
    var empty = !root.dirs.size && !root.files.length;

    treeView = { key: key, target: target, ref: ref };
    treeFiles = new Map();
    treeDirs = new Map();
    treeOpenDirs = new Set();

    var nav = $("#ghr-tree-nav");
    nav.textContent = "";
    nav.setAttribute("aria-label", "Files in " + target.slug);
    nav.hidden = empty;

    if (!empty) {
        var list = document.createElement("ul");
        list.className = "ghr-tree-list";
        list.appendChild(renderTreeChildren(root, target, ref));
        nav.appendChild(list);
    }

    $("#ghr-tree-loading").hidden = true;
    $("#ghr-tree-retry").hidden = true;

    var note = $("#ghr-tree-note");
    note.hidden = !empty && !data.truncated;
    if (empty) note.textContent = "No files in this repository.";
    else if (data.truncated) note.textContent = "This repository is too large to list in full.";

    $("#ghr-tree-status").textContent = empty
        ? "This repository has no files to list."
        : "File list loaded.";

    applyTreeCurrent();
};

let renderTreeChildren = (node, target, ref) => {
    var fragment = document.createDocumentFragment();

    Array.from(node.dirs.values()).sort(treeNameOrder).forEach((dir) => {
        fragment.appendChild(treeFolderNode(dir, target, ref));
    });

    node.files.slice().sort(treeNameOrder).forEach((file) => {
        fragment.appendChild(treeFileNode(file, target, ref));
    });

    return fragment;
};

// How many files a folder holds in total, so the index can print a datum
// beside it the way a printed index does.
let treeFileCount = (node) => {
    var count = node.files.length;
    node.dirs.forEach((dir) => {
        count += treeFileCount(dir);
    });
    return count;
};

let treeFolderNode = (node, target, ref) => {
    var item = document.createElement("li");
    item.className = "ghr-tree-item";

    var details = document.createElement("details");
    details.className = "ghr-tree-folder";
    details.open = treeOpenDirs.has(node.path);

    var summary = document.createElement("summary");
    summary.className = "ghr-tree-folder-head";
    summary.innerHTML = TREE_CHEVRON;

    var name = document.createElement("span");
    name.className = "ghr-tree-name";
    name.textContent = node.name;
    name.title = node.name;
    summary.appendChild(name);

    var leader = document.createElement("span");
    leader.className = "ghr-tree-leader";
    leader.setAttribute("aria-hidden", "true");
    summary.appendChild(leader);

    var total = treeFileCount(node);
    var count = document.createElement("span");
    count.className = "ghr-tree-count";
    count.textContent = String(total);
    summary.appendChild(count);

    var countLabel = document.createElement("span");
    countLabel.className = "ghr-sr-only";
    countLabel.textContent = total === 1 ? " file" : " files";
    summary.appendChild(countLabel);

    details.appendChild(summary);
    item.appendChild(details);

    treeDirs.set(node.path, { node: node, details: details, target: target, ref: ref, list: null });

    details.addEventListener("toggle", () => {
        if (details.open) treeOpenDirs.add(node.path);
        else treeOpenDirs.delete(node.path);
        if (details.open) ensureTreeChildren(node.path);
    });

    if (details.open) ensureTreeChildren(node.path);

    return item;
};

let ensureTreeChildren = (path) => {
    var dir = treeDirs.get(path);
    if (!dir || dir.list) return;

    dir.list = document.createElement("ul");
    dir.list.className = "ghr-tree-list";
    dir.list.appendChild(renderTreeChildren(dir.node, dir.target, dir.ref));
    dir.details.appendChild(dir.list);
};

let treeFileNode = (file, target, ref) => {
    var item = document.createElement("li");
    item.className = "ghr-tree-item";

    // Everything but Markdown stays visible for orientation but cannot be
    // opened here; GitHub remains one click away in the bar.
    if (!file.markdown) {
        var off = document.createElement("span");
        off.className = "ghr-tree-file ghr-tree-file-off";
        off.textContent = file.name;
        off.title = file.path + " \u2014 only Markdown files open in the reader";
        off.setAttribute("aria-disabled", "true");
        item.appendChild(off);
        return item;
    }

    var link = document.createElement("a");
    link.className = "ghr-tree-file";
    link.href = readerUrl(target, ref, file.path);
    link.dataset.ghrReader = "";
    link.dataset.treePath = file.path;
    link.textContent = file.name;
    link.title = file.path;

    treeFiles.set(file.path, link);
    item.appendChild(link);

    return item;
};

let markTreeCurrent = (target, path) => {
    treeWanted = { slug: target ? target.slug : null, path: path || null };
    applyTreeCurrent();
};

let applyTreeCurrent = () => {
    if (!treeView || !treeWanted || treeWanted.slug !== treeView.target.slug) return;

    treeFiles.forEach((link) => {
        link.classList.remove("is-current");
        link.removeAttribute("aria-current");
    });

    var path = treeWanted.path;
    if (!path) return;

    // Open every folder on the way first: children are rendered lazily, so the
    // file's link does not exist until its folders have been expanded.
    var parts = path.split("/");
    parts.pop();
    var walked = "";
    parts.forEach((part) => {
        walked = walked ? walked + "/" + part : part;
        var dir = treeDirs.get(walked);
        if (!dir) return;
        ensureTreeChildren(walked);
        dir.details.open = true;
        treeOpenDirs.add(walked);
    });

    var link = treeFiles.get(path);
    if (!link) return;

    link.classList.add("is-current");
    link.setAttribute("aria-current", "page");

    requestAnimationFrame(() => scrollTreeTo(link));
};

// Scroll the rail, not the page, until the current file sits in view.
let scrollTreeTo = (link) => {
    var body = $("#ghr-tree-body");
    if (!body || !link.isConnected) return;

    var box = body.getBoundingClientRect();
    var rect = link.getBoundingClientRect();
    if (!rect.height) return;

    var pad = 12;
    if (rect.top < box.top + pad) body.scrollTop += rect.top - box.top - pad;
    else if (rect.bottom > box.bottom - pad) body.scrollTop += rect.bottom - box.bottom + pad;
};

let showTreeLoading = () => {
    treeView = null;
    treeFiles = new Map();
    treeDirs = new Map();

    $("#ghr-tree-loading").hidden = false;
    $("#ghr-tree-nav").hidden = true;
    $("#ghr-tree-nav").textContent = "";
    $("#ghr-tree-note").hidden = true;
    $("#ghr-tree-retry").hidden = true;
    $("#ghr-tree-status").textContent = "Loading the file list\u2026";
};

let showTreeError = (error) => {
    treeView = null;
    treeFiles = new Map();
    treeDirs = new Map();

    var message = error && error.message ? error.message : "Couldn't load the file list.";
    if (/failed to fetch|networkerror|load failed/i.test(message)) {
        message = "Couldn't reach GitHub for the file list.";
    }

    $("#ghr-tree-loading").hidden = true;
    $("#ghr-tree-nav").hidden = true;
    $("#ghr-tree-nav").textContent = "";
    $("#ghr-tree-retry").hidden = false;

    var note = $("#ghr-tree-note");
    note.hidden = false;
    note.textContent = message;

    $("#ghr-tree-status").textContent = "Couldn't load the file list.";
};

let retryTree = () => {
    if (!treeLast) return;
    loadTree(treeLast.target, treeLast.ref);
};

let setTreeOpen = (open) => {
    $("#ghr-tree").dataset.open = open ? "true" : "false";
    $("#ghr-tree-toggle").setAttribute("aria-expanded", open ? "true" : "false");
    $("#ghr-tree-toggle-label").textContent = open ? "Hide files" : "Show files";

    if (open) applyTreeCurrent();
};

/* ------------------------------------------------------------------ *
 * Heading anchors
 * ------------------------------------------------------------------ */

// GitHub slugs headings by lowercasing the text, dropping punctuation and
// turning spaces into hyphens. README tables of contents are written against
// those slugs, so reproduce them here.
let slugifyHeading = (text) => {
    return text
        .trim()
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\p{M}_ -]/gu, "")
        .replace(/ /g, "-");
};

let addHeadingAnchors = (root) => {
    var occurrences = Object.create(null);

    root.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((heading) => {
        if (heading.id) {
            occurrences[heading.id] = 0;
            return;
        }

        var base = slugifyHeading(heading.textContent);
        if (!base) return;

        var slug = base;
        while (slug in occurrences) {
            occurrences[base] += 1;
            slug = base + "-" + occurrences[base];
        }

        occurrences[slug] = 0;
        heading.id = slug;
    });
};

let scrollToHash = () => {
    if (!window.location.hash) return;

    var id;
    try {
        id = decodeURIComponent(window.location.hash.slice(1));
    } catch (error) {
        id = window.location.hash.slice(1);
    }

    var target = document.getElementById(id);
    if (!target && id.startsWith("user-content-")) {
        target = document.getElementById(id.slice("user-content-".length));
    }

    if (target) target.scrollIntoView();
};

/* ------------------------------------------------------------------ *
 * Document outline
 * ------------------------------------------------------------------ */

// The outline is read back off the rendered DOM rather than the Markdown, so
// the ids the anchors rule settled on are the ones it links to. Three tiers
// keep a long document's map readable in a narrow rail; deeper headings stay
// reachable from the page itself.
const OUTLINE_DEPTH = 2;

let outlineEntries = [];
let outlineActive = null;

let outlineLevel = (heading) => Number(heading.tagName.charAt(1));

let outlineHeadings = (root) =>
    Array.from(root.querySelectorAll("h1, h2, h3, h4, h5, h6"))
        .filter((heading) => heading.id && heading.textContent.trim());

/**
 * Builds a nested list from the shallowest heading down. A heading that skips
 * a level hangs off the entry above it instead of leaving an empty list in
 * between, and joining a shallower heading abandons the tiers it left behind.
 */
let renderOutline = (root) => {
    var headings = outlineHeadings(root);

    outlineEntries = [];
    outlineActive = null;
    $("#ghr-toc-list").textContent = "";

    // A single heading is the document's title, not an index of it.
    if (headings.length < 2) {
        $("#ghr-toc").hidden = true;
        return;
    }

    var shallowest = headings.reduce((level, heading) => Math.min(level, outlineLevel(heading)), 6);

    // A document's own section level is the shallowest heading level that
    // repeats; a lone h1 is the title, not a section. The section level takes
    // the printed slug treatment, whichever level it is.
    var levelCounts = {};
    headings.forEach((heading) => {
        var level = outlineLevel(heading);
        levelCounts[level] = (levelCounts[level] || 0) + 1;
    });

    var slugLevel = 0;
    for (var level = shallowest; level <= 6; level++) {
        if ((levelCounts[level] || 0) > 1) {
            slugLevel = level;
            break;
        }
    }

    headings.forEach((heading) => {
        heading.classList.toggle("ghr-slug", slugLevel !== 0 && outlineLevel(heading) === slugLevel);
    });

    var lists = [$("#ghr-toc-list")];

    headings.forEach((heading) => {
        var depth = Math.min(outlineLevel(heading) - shallowest, OUTLINE_DEPTH);
        if (depth < 0) depth = 0;

        if (lists.length > depth + 1) lists.length = depth + 1;
        while (lists.length <= depth) {
            var parent = lists[lists.length - 1].lastElementChild;
            if (!parent) break;

            var nested = document.createElement("ol");
            nested.className = "ghr-toc-list";
            parent.appendChild(nested);
            lists.push(nested);
        }

        var text = heading.textContent.trim();

        var label = document.createElement("span");
        label.className = "ghr-toc-text";
        label.textContent = text;

        var leader = document.createElement("span");
        leader.className = "ghr-toc-leader";
        leader.setAttribute("aria-hidden", "true");

        var ordinal = document.createElement("span");
        ordinal.className = "ghr-toc-no";
        ordinal.setAttribute("aria-hidden", "true");
        ordinal.textContent = String(outlineEntries.length + 1);

        var link = document.createElement("a");
        link.className = "ghr-toc-link";
        link.href = "#" + heading.id;
        link.title = text;
        link.appendChild(label);
        link.appendChild(leader);
        link.appendChild(ordinal);

        var item = document.createElement("li");
        item.className = "ghr-toc-item";
        item.appendChild(link);

        (lists[depth] || lists[lists.length - 1]).appendChild(item);
        outlineEntries.push({ heading: heading, link: link });
    });

    $("#ghr-toc").hidden = false;
};

let clearOutline = () => {
    outlineEntries = [];
    outlineActive = null;
    $("#ghr-toc-list").textContent = "";
    $("#ghr-toc").hidden = true;
};

// The heading under the bar is the one being read, so the line sits just below
// the bar rather than at the very top of the window.
let outlineLine = () => ($("#ghr-bar").offsetHeight || 0) + 26;

let setOutlineActive = (active) => {
    if (active === outlineActive) return;
    outlineActive = active;

    outlineEntries.forEach((entry) => {
        var on = entry === active;
        entry.link.classList.toggle("is-current", on);
        if (on) entry.link.setAttribute("aria-current", "location");
        else entry.link.removeAttribute("aria-current");
    });

    scrollTocTo(active.link);
};

/**
 * The current heading is the last one whose top has passed under the bar.
 * At the foot of a long document the final heading may never reach that line,
 * so the end of the scroll stands in for its arrival.
 */
let updateOutlineActive = () => {
    if (!outlineEntries.length || $("#ghr-toc").hidden) return;

    var line = outlineLine();
    var active = null;
    outlineEntries.forEach((entry) => {
        if (entry.heading.getBoundingClientRect().top <= line) active = entry;
    });

    if (scrollFraction() > 0.999) active = outlineEntries[outlineEntries.length - 1];
    if (!active) active = outlineEntries[0];

    setOutlineActive(active);
};

// Follow the current entry inside the rail without moving the page. The whole
// body is the scroller on a wide screen; the card caps it on a narrow one.
let scrollTocTo = (link) => {
    var body = $("#ghr-toc-body");
    if (!link.isConnected) return;

    var box = body.getBoundingClientRect();
    var rect = link.getBoundingClientRect();
    if (!rect.height) return;

    var pad = 12;
    if (rect.top < box.top + pad) body.scrollTop += rect.top - box.top - pad;
    else if (rect.bottom > box.bottom - pad) body.scrollTop += rect.bottom - box.bottom + pad;
};

let setTocOpen = (open) => {
    $("#ghr-toc").dataset.open = open ? "true" : "false";
    $("#ghr-toc-toggle").setAttribute("aria-expanded", open ? "true" : "false");
    $("#ghr-toc-toggle-label").textContent = open ? "Hide contents" : "Show contents";

    // The panel sits above the document on narrow screens, so opening it moves
    // the very headings the current entry was measured against.
    if (!open) return;
    requestAnimationFrame(() => {
        updateOutlineActive();
        if (outlineActive) scrollTocTo(outlineActive.link);
    });
};

function b64DecodeUnicode(str) {
    // Going backwards: from bytestream, to percent-encoding, to original string.
    return decodeURIComponent(
        atob(str.replace(/\s/g, ""))
            .split("")
            .map(function (c) {
                return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
            })
            .join("")
    );
}
