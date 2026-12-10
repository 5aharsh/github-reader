const $ = document.querySelector.bind(document);

// GitHub usernames and repo names have fairly narrow alphabets. Rejecting
// anything else early keeps bad input out of the API URL.
const USER_RE = /^[A-Za-z0-9][A-Za-z0-9-]*$/;
const REPO_RE = /^[A-Za-z0-9._-]+$/;

const INVALID_REPO = "Enter a repository as owner/name";
const DEFAULT_TITLE = "Home - GitHub Read";

const md = markdownit({
    breaks: false,
    html: true,
    linkify: true,
    typographer: true,
});

// Tracks the in-flight README request so a fast second search cannot be
// overwritten by a slower first one.
let inFlight = null;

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

let showContent = (markdown, data) => {
    $("#ghr-loading").classList.add("hidden");

    // READMEs are untrusted input: sanitise before it touches the DOM.
    var content = $("#ghr-content");
    content.innerHTML = DOMPurify.sanitize(md.render(markdown));
    addHeadingAnchors(content);
    rewriteLinks(content, data);
    content.classList.remove("hidden");

    // A fragment in the address bar has no target until the README is in the
    // DOM, so the browser has already tried (and failed) to scroll to it.
    requestAnimationFrame(scrollToHash);
};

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

// Remembers which README is on screen. Anchor clicks change the fragment and
// fire popstate too, but they must not reload the README we are already reading.
let activeQuery = null;

let loaded = () => {
    var q = new URL(document.location).searchParams.get("q");
    if (activeQuery !== null && q === activeQuery) {
        scrollToHash();
        return;
    }

    activeQuery = q;
    applyRoute(q);
};

let applyRoute = (q) => {
    var target = parseRepo(q);
    if (target) {
        $("#github-url").value = target.slug;
        setViewer(target);
    } else {
        // Keep whatever the user typed so it can be corrected in place.
        $("#github-url").value = q || "";
        unsetViewer();
        if (q) sendToast(INVALID_REPO);
    }
};

let searchAction = (e) => {
    e.preventDefault();

    var target = parseRepo($("#github-url").value);
    if (!target) {
        sendToast(INVALID_REPO);
        return;
    }

    $("#github-url").value = target.slug;
    var currentUrl = new URL(window.location);
    currentUrl.searchParams.set("q", target.slug);
    currentUrl.hash = "";
    activeQuery = target.slug;
    history.pushState({ q: target.slug }, "", currentUrl);

    setViewer(target);
};

/* ------------------------------------------------------------------ *
 * Loading and rendering
 * ------------------------------------------------------------------ */

let setViewer = (target) => {
    setReading(true);
    document.title = target.slug + " - GitHub Read";
    showLoading();

    fetchReadme(target)
        .then((result) => {
            showContent(result.markdown, result.data);
        })
        .catch((error) => {
            if (error.name === "AbortError") return; // superseded by a newer search
            console.error(error);
            showError(error.message);
        });
};

let unsetViewer = () => {
    setReading(false);
    document.title = DEFAULT_TITLE;
    showLoading();
};

let fetchReadme = async (target) => {
    if (inFlight) inFlight.abort();
    var controller = new AbortController();
    inFlight = controller;

    var response = await fetch(
        "https://api.github.com/repos/" + target.user + "/" + target.repo + "/readme",
        {
            signal: controller.signal,
            headers: { Accept: "application/vnd.github+json" },
        }
    );

    if (!response.ok) throw apiError(response, target);

    var data = await response.json();
    var markdown;

    if (data.encoding === "base64" && data.content) {
        markdown = b64DecodeUnicode(data.content);
    } else if (data.download_url) {
        // READMEs over 1 MB come back with an empty body.
        var raw = await fetch(data.download_url, { signal: controller.signal });
        if (!raw.ok) throw new Error("Couldn't download the README for " + target.slug);
        markdown = await raw.text();
    } else {
        throw new Error("Couldn't read the README for " + target.slug);
    }

    return { markdown: markdown, data: data };
};

let apiError = (response, target) => {
    if (response.status === 404) {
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

    return new Error("GitHub returned an error (" + response.status + ") for " + target.slug + ".");
};

/**
 * Relative paths in a README are relative to the file on GitHub. Rewrite them
 * so images load from raw.githubusercontent.com and links open the blob view.
 */
let rewriteLinks = (root, data) => {
    if (!data || !data.path) return;

    var blobBase = data.html_url
        ? data.html_url.slice(0, data.html_url.length - data.path.length)
        : null;
    var rawBase = data.download_url
        ? data.download_url.slice(0, data.download_url.length - data.path.length)
        : null;

    root.querySelectorAll("a[href]").forEach((a) => {
        var href = a.getAttribute("href");
        if (!href || href.startsWith("#")) return;

        // `README.md#usage` points back into the document already on screen.
        var internalHash = sameDocumentHash(href, data.path);
        if (internalHash) {
            a.setAttribute("href", internalHash);
            return;
        }

        a.setAttribute("target", "_blank");
        a.setAttribute("rel", "noopener noreferrer");
        if (isAbsolute(href) || !blobBase) return;
        a.setAttribute("href", resolve(href, blobBase));
    });

    root.querySelectorAll("img[src]").forEach((img) => {
        var src = img.getAttribute("src");
        img.setAttribute("loading", "lazy");
        if (!src || isAbsolute(src) || !rawBase) return;
        img.setAttribute("src", resolve(src, rawBase));
    });
};

let sameDocumentHash = (href, path) => {
    var documentUrl = new URL(path.replace(/^\/+/, ""), "https://github.invalid/");
    var target;
    try {
        target = new URL(href, documentUrl);
    } catch (error) {
        return null;
    }

    if (target.origin !== documentUrl.origin || target.pathname !== documentUrl.pathname) {
        return null;
    }

    return target.hash || null;
};

let isAbsolute = (url) => /^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith("//");

let resolve = (url, base) => {
    // A leading slash means repo root on GitHub, not site root.
    return new URL(url.replace(/^\/+/, ""), base).href;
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
