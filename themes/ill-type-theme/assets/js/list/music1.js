import { allRows, showUpTo } from "./rows.js";

export { audio, go, row, trt, a, n, playTrackByIndex, trn };

const
	audio = document.getElementById("PlayerAudio"),
	go = document.getElementById("GotoTrack"),
	pr = document.getElementById("Previous"),
	pp = document.getElementById("PlayerPlay"),
	nx = document.getElementById("Next"),
	sb = document.getElementById("Shuffle"),
	rp = document.getElementById("Repeat"), 
    row = allRows, 
    trp = row.map(r => r.querySelector(".TrackPlay")),
    tro = row.map(r => r.querySelector(".TrackAudio")),
    trt = row.map(r => r.querySelector(".TrackTitle")); 

let sh = !1, rpb = !1, a = [], n = 0, trn;

load = () => {
    trn = a[n];
    audio.src = tro[trn].src;
    go.innerHTML = trt[trn].innerHTML;
};

// Turn shuffle on or off without changing the current track
function setShuffle(on) {
    sh = on;
    a = row.map((_, i) => i);
    if (on) // Fisher-Yates
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.random() * (i + 1) | 0;
            [a[i], a[j]] = [a[j], a[i]];
        }
    n = trn === undefined ? 0 : a.indexOf(trn);
    sb.style.background = on ? "#eeeeee" : "#d7ffff";
};

function toggleRepeat() {
    rpb = !rpb;
    audio.loop = rpb;
    rp.style.background = rpb ? "#eeeeee" : "#d7ffff";
};

setShuffle(false);
if (row.length) load(); 

window.onload = () => {
    const container = document.querySelector('main');

    container.addEventListener('click', e => {
        const track = e.target.closest('.Track');
        if (!track) return; // Ignore clicks outside .Track elements

        const t = track.querySelector('.TrackPlay');
        if (!t) return; // Safety check

        t.getAttribute('src') === '/svg/play.svg' ?
        (setShuffle(false), n = trp.indexOf(t), pause(), load(), play()) : pause();
    });
}; 

function pause() {
    for (let s = 0; s < row.length; s++)
        audio.pause(),
        pp.src = "/svg/play.svg",
		trp[s].src = "/svg/play.svg",
		row[s].style.boxShadow = "none"
};

function next() {
    pause();
    n = n < a.length - 1 ? n + 1 : 0;
    load();
    play();

    row[trn].scrollIntoView({ behavior: "smooth" });
};

function previous() {
    pause();
    n = n > 0 ? n - 1 : a.length - 1;
    load();
    play();

    row[trn].scrollIntoView({ behavior: "smooth" });
};

function play() {
    audio.play().catch(error => {
        if (error.name !== "AbortError") {
            console.error(error);
        }
    });

    pp.src = "/svg/pause.svg";
    trp[trn].src = "/svg/stop.svg";
    row[trn].style.boxShadow = "0px 4px 4px 0px #bab";
    row[trn].style.transition = "box-shadow 0.2s ease-in-out";
};

// Play a track by its row index (0‑based). Does NOT reshuffle or change the global `a` array.
function playTrackByIndex(idx) {
    if (!row[idx]) return;
    trn = idx;                // set current track
    audio.src = tro[idx].src;
    go.innerHTML = trt[idx].innerHTML;
    pause();                  // resets all play icons and stops audio
    play();                   // starts playback & updates UI for the new track
};

go.addEventListener("click", () => {
    showUpTo(trn);
    row[trn].scrollIntoView({ behavior: "smooth" });
});

pr.addEventListener("click", previous);

pp.addEventListener("click", () => {
    audio.paused ? play() : pause();
});

nx.addEventListener("click", next);
sb.addEventListener("click", () => setShuffle(!sh));
rp.addEventListener("click", toggleRepeat);
audio.addEventListener("ended", next);
