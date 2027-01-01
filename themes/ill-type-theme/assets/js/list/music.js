import { allRows, showUpTo } from "./rows.js";

export { audio, go, row, trt, a, n, trn, playTrackByIndex };

const
  audio = document.getElementById("PlayerAudio"),
  go    = document.getElementById("GotoTrack"),
  pr    = document.getElementById("Previous"),
  pp    = document.getElementById("PlayerPlay"),
  nx    = document.getElementById("Next"),
  sb    = document.getElementById("Shuffle"),
  rp    = document.getElementById("Repeat"),
  row   = allRows,
  track = row.map(r => r.querySelector(".Track")),
  trp   = row.map(r => r.querySelector(".TrackPlay")),
  tro   = row.map(r => r.querySelector(".TrackAudio")),
  trt   = row.map(r => r.querySelector(".TrackTitle"));

// ---- single source of truth ----
let a   = row.map((_, i) => i);
let n   = 0;
let trn = a[0];
let sh  = false;
let rpb = false;
let lastActive = -1;
let loading = false;  // true from load() until the next "playing" event

row.forEach(r => { r.style.transition = "box-shadow 0.2s ease-in-out"; });

// ---- row highlight: which row is the current track ----
function setActiveRow(idx) {
  if (idx === lastActive) return;
  if (lastActive >= 0) {
    row[lastActive].style.boxShadow = "none";
    trp[lastActive].src = "/svg/play.svg";   // not current → play icon
  }
  if (idx >= 0) {
    row[idx].style.boxShadow = "0px 4px 4px 0px #bab";
  }
  lastActive = idx;
}

// ---- transport buttons + current-row icon ---- 
function render() {
  const playing = !audio.paused;
  pp.src = playing ? "/svg/pause.svg" : "/svg/play.svg";
  sb.classList.toggle("on", sh);
  rp.classList.toggle("on", rpb);
  if (lastActive >= 0) {
    trp[lastActive].src = playing ? "/svg/stop.svg" : "/svg/play.svg";
  }
}

// ---- transport ----
function load() {
  trn = a[n];
  setActiveRow(trn);                // paint new row immediately — no waiting on events
  loading = true;                   // suppress load's own transient pause event
  audio.src = tro[trn].src;
  go.innerHTML = trt[trn].innerHTML;
  trp[trn].src = "/svg/play.svg";   // optimistic: "loaded, not playing yet"
}

function play() {
  const p = audio.play();
  if (p) p.catch(err => {
    loading = false;
    render();                       // resync UI if play() was rejected
    if (err.name !== "AbortError") console.error("play failed:", err);
  });
}

function pause() { audio.pause(); }

function next() {
  n = n < a.length - 1 ? n + 1 : 0;
  load(); play();
  row[trn]?.scrollIntoView({ behavior: "smooth" });
}

function previous() {
  n = n > 0 ? n - 1 : a.length - 1;
  load(); play();
  row[trn]?.scrollIntoView({ behavior: "smooth" });
}

function setShuffle(on) {
  sh = on;
  a = row.map((_, i) => i);
  if (on)
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.random() * (i + 1) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
  n = a.indexOf(trn);
  if (n === -1) n = 0;
  render();
}

function toggleRepeat() {
  rpb = !rpb;
  audio.loop = rpb;
  render();
}

function playTrack(idx) {
  if (!row[idx]) return;
  const pos = a.indexOf(idx);
  if (pos === -1) return;
  n = pos;
  load();
  play();
}

function playTrackByIndex(idx) { playTrack(idx); }

// ---- events ----
audio.addEventListener("playing", () => { loading = false; render(); });
audio.addEventListener("pause",   () => { if (!loading) render(); });
audio.addEventListener("ended",   next);

go.addEventListener("click", () => {
  showUpTo(trn);
  row[trn].scrollIntoView({ behavior: "smooth" });
});

track.forEach((t, idx) => {
  t.addEventListener("click", () => {
    if (idx === trn && !audio.paused) pause();
    else playTrack(idx);
  });
});

pp.addEventListener("click", () => audio.paused ? play() : pause());
pr.addEventListener("click", previous);
nx.addEventListener("click", next);
sb.addEventListener("click", () => setShuffle(!sh));
rp.addEventListener("click", toggleRepeat);

// ---- init ----
setShuffle(false);
if (row.length) load();
