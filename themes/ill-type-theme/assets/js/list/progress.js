import { audio } from "./music.js";

const
    sDuration = document.getElementById("StartDuration"),
    eDuration = document.getElementById("EndDuration");

// Function to format seconds into mm:ss
function formatTime(seconds) {
    let mins = 0 | (seconds / 60);
    let secs = 0 | (seconds % 60);
    return mins + ':' + (secs < 10 ? '0' + secs : secs);
}

// When metadata is loaded, display the total duration in sd
if (audio.readyState >= 1) {
    sDuration.textContent = formatTime(audio.duration);
	} else {
		audio.addEventListener('loadedmetadata', () => {
		sDuration.textContent = formatTime(audio.duration);
	});
}

// Countdown during playback
audio.ontimeupdate = () => {
    let remaining = audio.duration - audio.currentTime;
    sDuration.textContent = formatTime(remaining);
};
