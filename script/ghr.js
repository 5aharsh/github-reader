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

// The bar measures how far the window has scrolled, so it follows both scrolling
// and anything that changes how much of a document the window can show.
window.addEventListener("scroll", updateProgress, { passive: true });
window.addEventListener("resize", updateProgress);
