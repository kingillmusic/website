import { audio } from "./music.js";
import { allRows } from "./rows.js";

(function() {
    audio || console.error("Waveform: PlayerAudio not found");

    const BAR_WIDTH = 1;
    const BAR_SPACING = 3;
    const MAX_BAR_HEIGHT_FRAC = 0.6;
    const RESAMPLE_METHOD = 'mean';
    const CONTRAST_EXPONENT = 2;
    const MAX_CONCURRENT_WORKER_MESSAGES = 6; // Match browser connection limit

    const waveforms = [];
    const srcIndexMap = new Map();
    let resizeObserver = null;
    let waveformWorker = null;
    let intersectionObserver = null;
    let playing = null;

    // Request queue for worker messages
    const workerQueue = [];
    let activeWorkerMessages = 0;

    if (window.Worker) {
        try {
            const workerUrl = window.WAVEFORM_WORKER_URL;
            if (!workerUrl) {
                console.error('Waveform worker URL not set');
                return;
            }
            waveformWorker = new Worker(workerUrl, { type: "module" });
            waveformWorker.onmessage = handleWorkerMessage;
            waveformWorker.onerror = (err) => console.error('Waveform worker error:', err);
        } catch (e) {
            console.error('Failed to create waveform worker.', e);
        }
    } else {
        console.error('Web Workers not supported.');
    }

    function processWorkerQueue() {
        if (workerQueue.length === 0 || activeWorkerMessages >= MAX_CONCURRENT_WORKER_MESSAGES) {
            return;
        }

        const message = workerQueue.pop() // newest first;
        activeWorkerMessages++;
        waveformWorker.postMessage(message.data);
    }

    function queueWorkerMessage(data) {
        data.index = Number(data.index);
        const old = workerQueue.findIndex(m => m.data.index === data.index);
        if (old !== -1) workerQueue.splice(old, 1);
        workerQueue.push({ data });
        processWorkerQueue();
    }

    function handleWorkerMessage(e) {
        activeWorkerMessages--;
        processWorkerQueue();

        const { index, grayBitmap, progressBitmap } = e.data;
        const w = waveforms[index];
        if (!w || !grayBitmap) return; // load failed

        w.hasRendered = true;

        w.bgCtx.clearRect(0, 0, w.bgCanvas.width, w.bgCanvas.height);
        w.bgCtx.drawImage(grayBitmap, 0, 0);

        w.fgCtx.clearRect(0, 0, w.fgCanvas.width, w.fgCanvas.height);
        w.fgCtx.drawImage(progressBitmap, 0, 0);
        grayBitmap.close();
        progressBitmap.close();

        if (audio.src === w.src && audio.duration) {
            updateProgressForWaveform(w);
        }
    }

    function updateTimeDisplay() {
        if (!audio.duration || !isFinite(audio.duration)) return;
        if (window.eDuration && typeof formatTime === "function") {
            eDuration.textContent = formatTime(audio.duration);
        }
        if (window.sDuration && typeof formatTime === "function") {
            const remaining = audio.duration - audio.currentTime;
            sDuration.textContent = formatTime(remaining);
        }
    }

    function initWaveforms() {
        if (!waveformWorker) return;

        const rows = allRows;

        // Setup intersection observer for lazy loading
        if (window.IntersectionObserver) {
            intersectionObserver = new IntersectionObserver(handleIntersectionEntries, {
                rootMargin: '400px 0px', // Start loading 400px before visible
                threshold: 0
            });
        }

        // ResizeObserver on containers
        if (window.ResizeObserver) {
            resizeObserver = new ResizeObserver(handleResizeEntries);
        }

		for (let i = 0; i < rows.length; i++) {
    		const trackAudio = rows[i].querySelector('.TrackAudio');
    		const bgCanvas = rows[i].querySelector('.waveform-bg');
    		const fgCanvas = rows[i].querySelector('.waveform-progress');
    		if (!trackAudio || !bgCanvas || !fgCanvas) continue;

    		waveforms[i] = {
        		bgCanvas, fgCanvas, src: trackAudio.src,
        		hasRendered: false, isQueued: false
    		};
    		bgCanvas.dataset.waveformIndex = i;
    		srcIndexMap.set(trackAudio.src, i);
    		intersectionObserver.observe(rows[i]);
        } 

        // Timeupdate listener
        if (audio) {
            audio.addEventListener('timeupdate', () => {
                const w = waveforms[srcIndexMap.get(audio.src)];
                // Reset the progress bar of the previous track
                if (playing && playing !== w) playing.fgCanvas.style.clipPath = '';
                playing = w;
                if (w) updateProgressForWaveform(w);
                updateTimeDisplay();
            });
        } else {
            console.warn('audio not available yet');
        }
    }

    function handleIntersectionEntries(entries) {
        for (const entry of entries) {
            if (entry.isIntersecting) {
                const row = entry.target;
                const bgCanvas = row.querySelector('.waveform-bg');
                if (!bgCanvas) continue;

                const index = parseInt(bgCanvas.dataset.waveformIndex, 10);
                const w = waveforms[index];
                if (!w || w.hasRendered || w.isQueued) continue;

				const container = w.bgCanvas.parentElement;
				const width = container.clientWidth;
				const height = container.clientHeight;
				if (!width || !height) continue; // stays observed, can retry

				w.bgCanvas.width = w.fgCanvas.width = width;
				w.bgCanvas.height = w.fgCanvas.height = height;
				w.bgCtx = w.bgCanvas.getContext('2d');
				w.fgCtx = w.fgCanvas.getContext('2d');
				w.barCount = Math.max(1, Math.floor(width / (BAR_WIDTH + BAR_SPACING)));

				renderWaveform(index, width, height, w.barCount); resizeObserver?.observe(container);
				intersectionObserver.unobserve(row);
            }
        }
    }

    function renderWaveform(index, width, height, barCount) {
        const w = waveforms[index];
        if (!w) return;

        w.isQueued = true;

        queueWorkerMessage({
            audioSrc: w.src,
            dstLen: barCount,
            method: RESAMPLE_METHOD,
            width, height,
            barWidth: BAR_WIDTH,
            barSpacing: BAR_SPACING,
            contrastExp: CONTRAST_EXPONENT,
            maxBarHeightFrac: MAX_BAR_HEIGHT_FRAC,
            index: index,
            grayColor: '#777777',
            progressColor: '#87ffff'
        });
    }

    function handleResizeEntries(entries) {
        requestAnimationFrame(() => {
            for (const entry of entries) {
                const container = entry.target;
                const bgCanvas = container.querySelector('.waveform-bg');
                if (!bgCanvas) continue;
                const index = bgCanvas.dataset.waveformIndex;
                const w = waveforms[index];
                if (!w) continue;

				const width = container.clientWidth;
				const height = container.clientHeight;

                // Hidden (e.g. by search): keep what is already drawn
                if (width <= 0 || height <= 0) continue;

                if (w.bgCanvas.width !== width || w.bgCanvas.height !== height) {
                    w.bgCanvas.width = w.fgCanvas.width = width;
                    w.bgCanvas.height = w.fgCanvas.height = height;

                    w.barCount = Math.max(1, Math.floor(width / (BAR_WIDTH + BAR_SPACING)));

                    if (waveformWorker) {
                        // Reset state and re-queue
                        w.hasRendered = false;
                        w.isQueued = false;
                        renderWaveform(index, width, height, w.barCount);
                    }
                }
            }
        });
    }

    document.addEventListener('click', function(e) {
        const bgCanvas = e.target.closest('.waveform-bg');
        if (!bgCanvas) return;
        handleSeek(e, bgCanvas);
    });

    function handleSeek(e, bgCanvas) {
        if (!audio.duration) return;
        const index = bgCanvas.dataset.waveformIndex;
        if (index === undefined) return;
        const w = waveforms[index];
        if (!w || w.src !== audio.src) return;
        const rect = bgCanvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const seekPercent = Math.max(0, Math.min(1, clickX / rect.width));
        audio.currentTime = seekPercent * audio.duration;
        updateProgressForWaveform(w);
    }

    function updateProgressForWaveform(w) {
        if (!w.fgCanvas) return;
        const progress = audio.currentTime / audio.duration;
        const clipPercent = (1 - progress) * 100;
        w.fgCanvas.style.clipPath = `inset(0 ${clipPercent}% 0 0)`;
    }

    if (document.readyState === 'loading') {
        document.addEventListener("DOMContentLoaded", initWaveforms);
    } else {
        initWaveforms();
    }
})();
