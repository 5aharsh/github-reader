window.addEventListener("DOMContentLoaded", loaded);
window.addEventListener("popstate", loaded);

$("#ghr-find").addEventListener("submit", searchAction);
$("#ghr-examples").addEventListener("click", useExample);
$("#ghr-content").addEventListener("click", followLink);
$("#ghr-home").addEventListener("click", goHome);
$("#ghr-retry").addEventListener("click", retry);

// The bar measures how far the window has scrolled, so it follows both scrolling
// and anything that changes how much of a document the window can show.
window.addEventListener("scroll", updateProgress, { passive: true });
window.addEventListener("resize", updateProgress);
