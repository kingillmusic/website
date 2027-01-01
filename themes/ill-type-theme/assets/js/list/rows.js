const BATCH = 50;
const template = document.getElementById("MoreRows");

// Every row, including the ones not on the page yet
export const allRows = Array.from(document.getElementsByClassName("row"));
let shown = allRows.length;

if (template) {
    allRows.push(...document.importNode(template.content, true).querySelectorAll(".row"));
}

// Add rows to the page up to and including `index`
export function showUpTo(index) {
    const end = Math.min(index + 1, allRows.length);
    if (end <= shown) return;
    const batch = document.createDocumentFragment();
    while (shown < end) batch.append(allRows[shown++]);
    template.before(batch);
}

if (template) {
    const sentinel = document.createElement("div");
    sentinel.style.height = "1px";
    template.after(sentinel);

    const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        showUpTo(shown + BATCH - 1);
        // observe again, in case the sentinel is still in range
        observer.unobserve(sentinel);
        if (shown < allRows.length) observer.observe(sentinel);
    }, { rootMargin: "800px 0px" });

    observer.observe(sentinel);
}
