const $ = document.querySelector.bind(document);

// GitHub usernames and repo names have fairly narrow alphabets. Rejecting
// anything else early keeps bad input out of the API URL.
const USER_RE = /^[A-Za-z0-9][A-Za-z0-9-]*$/;
const REPO_RE = /^[A-Za-z0-9._-]+$/;

// Links to these files stay in the reader; everything else is GitHub's job.
const MARKDOWN_RE = /\.(?:md|markdown)$/i;

const INVALID_REPO = "Enter a repository as owner/name";
const DEFAULT_TITLE = "Home - GitHub Read";
const API_HEADERS = { Accept: "application/vnd.github+json" };

const md = markdownit({
    breaks: false,
    html: true,
    linkify: true,
    typographer: true,
});

// Tracks the in-flight request so a fast second navigation cannot be
// overwritten by a slower first one.
let inFlight = null;

// The file on screen, as { target, ref, path }. Relative links resolve against
// it, so it is kept apart from whatever the address bar happens to show.
let reading = null;

// Canonical key of the route on screen. Anchor clicks and back/forward land on
// the same route often enough that reloading it would be wasteful.
let activeKey = null;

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

let sendToast = (msg) => {
    var notif = document.createElement("div");
    notif.className = "fixed top-5 right-5 z-50 max-w-xs p-4 text-sm text-gray-100 bg-gray-800 rounded-lg shadow";
    notif.setAttribute("role", "alert");
    notif.textContent = msg;
    document.body.appendChild(notif);
    setTimeout(() => {
        notif.remove();
    }, 5000);
};

/* ------------------------------------------------------------------ *
 * View state
 * ------------------------------------------------------------------ */

let showLoading = () => {
    $("#ghr-loading").classList.remove("hidden");
    var content = $("#ghr-content");
    content.classList.add("hidden");
    content.innerHTML = "";
};

let showContent = (markdown, data, route) => {
    $("#ghr-loading").classList.add("hidden");

    // Markdown is untrusted input: sanitise before it touches the DOM.
    var content = $("#ghr-content");
    content.innerHTML = DOMPurify.sanitize(md.render(markdown));
    addHeadingAnchors(content);

    reading = {
        target: route.target,
        // A ref in the route may be a guess taken from a blob link, while the
        // response states the branch the file really came from.
        ref: documentRef(data) || route.ref,
        path: data.path || route.path,
    };
    rewriteLinks(content, reading);

    document.title = documentTitle(reading.target, route.path ? reading.path : null);
    content.classList.remove("hidden");
    syncAddressBar(route, reading);

    // A fragment in the address bar has no target until the document is in the
    // DOM, so the browser has already tried (and failed) to scroll to it.
    requestAnimationFrame(() => {
        if (window.location.hash) scrollToHash();
        else window.scrollTo(0, 0);
    });
};

let documentTitle = (target, path) =>
    (path ? path + " - " + target.slug : target.slug) + " - GitHub Read";

let showError = (message) => {
    $("#ghr-loading").classList.add("hidden");
    var content = $("#ghr-content");
    content.innerHTML = "";

    // Styled inline because .no-tw resets author styles on descendants.
    var p = document.createElement("p");
    p.style.cssText = "color:#b91c1c;font-weight:600;margin:0";
    p.textContent = message;
    content.appendChild(p);
    content.classList.remove("hidden");
};

let setReading = (on) => {
    $("#ghr-search").classList.toggle("lg:h-screen", !on);
    $("#ghr-view").classList.toggle("hidden", !on);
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

    if (!route.target) {
        // Keep whatever the user typed so it can be corrected in place.
        $("#github-url").value = route.q || "";
        unsetViewer();
        if (route.q) sendToast(INVALID_REPO);
        return;
    }

    $("#github-url").value = route.target.slug;
    setViewer(route);
};

let navigate = (route, url) => {
    history.pushState({ q: route.q, ref: route.ref, path: route.path }, "", url || routeUrl(route));
    applyRoute(route);
};

let searchAction = (e) => {
    e.preventDefault();

    var target = parseRepo($("#github-url").value);
    if (!target) {
        sendToast(INVALID_REPO);
        return;
    }

    $("#github-url").value = target.slug;
    navigate({ q: target.slug, target: target, ref: null, path: null });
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
    setReading(true);
    document.title = documentTitle(route.target, route.path);
    showLoading();

    fetchDocument(route)
        .then((result) => {
            showContent(result.markdown, result.data, route);
        })
        .catch((error) => {
            if (error.name === "AbortError") return; // superseded by a newer navigation
            console.error(error);
            showError(error.message);
        });
};

let unsetViewer = () => {
    setReading(false);
    document.title = DEFAULT_TITLE;
    reading = null;
    showLoading();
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

let apiError = (response, target, path) => {
    if (response.status === 404) {
        if (path) {
            return new Error("Couldn't find " + path + " in " + target.slug + ". Check the path and the branch.");
        }
        return new Error("Couldn't find " + target.slug + ". Check the owner and repository name.");
    }

    if (response.status === 403 || response.status === 429) {
        var reset = Number(response.headers.get("x-ratelimit-reset"));
        if (reset > 0) {
            var minutes = Math.max(1, Math.ceil((reset * 1000 - Date.now()) / 60000));
            return new Error(
                "GitHub's API rate limit was hit. Try again in about " +
                    minutes + (minutes === 1 ? " minute." : " minutes.")
            );
        }
        return new Error("GitHub's API rate limit was hit. Try again later.");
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
