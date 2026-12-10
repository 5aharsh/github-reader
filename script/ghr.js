window.addEventListener("DOMContentLoaded", loaded);
window.addEventListener("popstate", loaded);

$("#ghr-find").addEventListener("submit", searchAction);
$("#ghr-content").addEventListener("click", followLink);
