import { row, trt } from "./music.js";

import { allRows, showUpTo } from "./rows.js";

const searchBox = document.getElementById("SearchBox");
const scrollTop = document.getElementById("top");

const search = () => {
  if (!searchBox) return;
  const query = searchBox.value.toUpperCase();
  if (query) showUpTo(allRows.length - 1);

  for (let s = 0; s < row.length; s++) {
    let searchable = trt[s].textContent.toUpperCase();
    const bpm = row[s].dataset.bpm;
    if (bpm !== undefined && bpm !== "") {
      searchable += " " + bpm;
    }
    row[s].style.display = searchable.indexOf(query) > -1 ? "" : "none";
  }
};

if (searchBox) {
  searchBox.addEventListener("input", search);
}

if (scrollTop && searchBox) {
  scrollTop.addEventListener("click", () => {
    searchBox.scrollIntoView({ behavior: "smooth" });
  });
}
