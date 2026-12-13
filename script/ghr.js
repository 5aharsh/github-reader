window.addEventListener("DOMContentLoaded", loaded);
window.addEventListener("popstate", loaded);

$("#ghr-find").addEventListener("submit", searchAction);
$("#ghr-examples").addEventListener("click", useExample);
$("#ghr-content").addEventListener("click", followLink);
$("#ghr-home").addEventListener("click", goHome);
$("#ghr-retry").addEventListener("click", retry);

// The file tree is a drawer above the document on narrow screens and a
// standing rail beside it on wide ones.
$("#ghr-tree").addEventListener("click", followLink);
$("#ghr-tree-retry").addEventListener("click", retryTree);
$("#ghr-tree-toggle").addEventListener("click", () => {
    setTreeOpen($("#ghr-tree").dataset.open !== "true");
});
$("#ghr-tree-head").addEventListener("click", (event) => {
    if (event.target.closest("#ghr-tree-toggle")) return;
    if (!window.matchMedia(TREE_NARROW).matches) return;
    setTreeOpen($("#ghr-tree").dataset.open !== "true");
});

let treeWidth = window.matchMedia(TREE_NARROW);
let syncTreeOpen = () => setTreeOpen(!treeWidth.matches);
syncTreeOpen();
treeWidth.addEventListener("change", syncTreeOpen);

// The outline is a panel above the document until the shell is wide enough for
// a rail of its own. Clicking an entry on a narrow screen folds it away so the
// heading it jumped to is not hidden behind it.
$("#ghr-toc").addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || !event.target.closest("a[href^='#']")) return;
    if (window.matchMedia(TOC_NARROW).matches) setTocOpen(false);
});
$("#ghr-toc-toggle").addEventListener("click", () => {
    setTocOpen($("#ghr-toc").dataset.open !== "true");
});
$("#ghr-toc-head").addEventListener("click", (event) => {
    if (event.target.closest("#ghr-toc-toggle")) return;
    if (!window.matchMedia(TOC_NARROW).matches) return;
    setTocOpen($("#ghr-toc").dataset.open !== "true");
});

let tocWidth = window.matchMedia(TOC_NARROW);
let syncTocOpen = () => setTocOpen(!tocWidth.matches);
syncTocOpen();
tocWidth.addEventListener("change", syncTocOpen);

// The bar measures how far the window has scrolled, so it follows both scrolling
// and anything that changes how much of a document the window can show.
window.addEventListener("scroll", updateProgress, { passive: true });
window.addEventListener("resize", updateProgress);
window.addEventListener("resize", () => markScrollableCode($("#ghr-content")));

// Theme: system by default, with an explicit light or dark override that
// survives a reload. The head script has already resolved the first paint.
const THEME_MODES = ["system", "light", "dark"];
const THEME_LABELS = { system: "System", light: "Light", dark: "Dark" };
const THEME_COLORS = { light: "#f4ecdc", dark: "#14110d" };

const themeMedia = window.matchMedia("(prefers-color-scheme: dark)");
const themeButtons = Array.from(document.querySelectorAll("[data-theme-toggle]"));
const themeStatus = $("#ghr-theme-status");
const themeMeta = document.querySelector('meta[name="theme-color"]');

let themeMode = document.documentElement.dataset.themeMode;
if (THEME_MODES.indexOf(themeMode) < 0) themeMode = "system";

let systemTheme = () => (themeMedia.matches ? "dark" : "light");

let resolvedTheme = () =>
    themeMode === "dark" || (themeMode === "system" && themeMedia.matches) ? "dark" : "light";

// Leaving system always changes the picture; from there the other explicit
// mode comes next, then back to system.
let nextThemeMode = () => {
    if (themeMode === "system") return systemTheme() === "dark" ? "light" : "dark";
    return themeMode === systemTheme() ? "system" : systemTheme();
};

let paintTheme = (announce) => {
    var theme = resolvedTheme();
    var next = nextThemeMode();

    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.themeMode = themeMode;
    if (themeMeta) themeMeta.content = THEME_COLORS[theme];

    themeButtons.forEach((button) => {
        var label = button.querySelector(".ghr-theme-label");
        if (label) label.textContent = THEME_LABELS[themeMode];
        button.setAttribute(
            "aria-label",
            "Theme: " + THEME_LABELS[themeMode] + ". Switch to " + THEME_LABELS[next].toLowerCase() + "."
        );
        button.title = "Theme: " + THEME_LABELS[themeMode];
    });

    if (announce && themeStatus) themeStatus.textContent = THEME_LABELS[themeMode] + " theme";
};

let setTheme = (mode, announce) => {
    themeMode = mode;
    try {
        if (mode === "system") localStorage.removeItem("ghr-theme");
        else localStorage.setItem("ghr-theme", mode);
    } catch (error) {
        // Storage is optional; the choice still applies to this page.
    }
    paintTheme(announce);
};

themeButtons.forEach((button) => {
    button.addEventListener("click", () => {
        setTheme(nextThemeMode(), true);
    });
});

themeMedia.addEventListener("change", () => {
    if (themeMode === "system") paintTheme(false);
});

paintTheme(false);
