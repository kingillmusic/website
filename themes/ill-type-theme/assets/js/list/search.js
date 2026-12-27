import { row, trt } from "./music.js";

const searchBox = document.getElementById("SearchBox");
const scrollTop = document.getElementById("top");

const search = () => {
  if (!searchBox) return;
  const query = searchBox.value.toUpperCase();

  for (let s = 0; s < row.length; s++) {
    let searchable = trt[s].innerHTML.toUpperCase();
    const bpm = row[s].dataset.bpm;
    if (bpm !== undefined && bpm !== "") {
      searchable += " " + bpm;
    }
    row[s].style.display = searchable.indexOf(query) > -1 ? "" : "none";
  }
};

if (searchBox) {
  searchBox.addEventListener("keyup", search);
}

if (scrollTop && searchBox) {
  scrollTop.addEventListener("click", () => {
    searchBox.scrollIntoView({ behavior: "smooth" });
  });
}
