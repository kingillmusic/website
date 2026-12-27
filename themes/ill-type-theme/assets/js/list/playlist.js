import { row, playTrackByIndex, trn } from "./music.js";

const PLAYLISTS_KEY = 'userPlaylists';

// ========== STATE ==========
let currentPlaylistIndices = [];
let currentPlaylistIndicesSorted = [];
let playlistShuffleOn = false;
let playlistRepeatOn = false;
let currentPlaylistPos = 0;

// ========== HELPERS ==========
function getPlaylists() {
  try {
    const raw = localStorage.getItem(PLAYLISTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function savePlaylists(playlists) {
  try {
    localStorage.setItem(PLAYLISTS_KEY, JSON.stringify(playlists));
  } catch (e) {
    console.error('Failed to save playlists', e);
    alert('Could not save playlist. Storage may be full.');
  }
}

function getCurrentTrackId() {
  if (typeof trn !== 'undefined' && row[trn]) {
    const trackEl = row[trn].querySelector('.Track');
    return trackEl?.dataset.trackId || null;
  }
  return null;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ========== SHUFFLE & REPEAT ==========
function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function updateButtonState(btnId, isActive, activeColor = '#eeeeee', inactiveColor = '#d7ffff') {
  const btn = document.getElementById(btnId);
  if (btn) btn.style.background = isActive ? activeColor : inactiveColor;
}

function togglePlaylistShuffle() {
  if (!document.body.classList.contains('playlist-view')) return;

  playlistShuffleOn = !playlistShuffleOn;
  const currentIdx = (typeof trn !== 'undefined') ? trn : -1;

  if (playlistShuffleOn) {
    const shuffled = shuffleArray([...currentPlaylistIndicesSorted]);
    if (currentIdx >= 0) {
      const pos = shuffled.indexOf(currentIdx);
      if (pos > -1) {
        shuffled.splice(pos, 1);
        shuffled.unshift(currentIdx);
      }
    }
    currentPlaylistIndices = shuffled;
    currentPlaylistPos = 0;
  } else {
    currentPlaylistIndices = [...currentPlaylistIndicesSorted];
    const pos = currentPlaylistIndices.indexOf(currentIdx);
    currentPlaylistPos = pos >= 0 ? pos : 0;
  }

  updateButtonState('Shuffle', playlistShuffleOn);
}

function togglePlaylistRepeat() {
  if (!document.body.classList.contains('playlist-view')) return;
  playlistRepeatOn = !playlistRepeatOn;
  updateButtonState('Repeat', playlistRepeatOn);
}

// ========== NAVIGATION ==========
function playCurrentPlaylistTrack() {
  const idx = currentPlaylistIndices[currentPlaylistPos];
  if (idx !== undefined) playTrackByIndex(idx);
}

export function playlistNext() {
  if (!currentPlaylistIndices.length) return;
  currentPlaylistPos = (currentPlaylistPos + 1) % currentPlaylistIndices.length;
  playCurrentPlaylistTrack();
}

export function playlistPrev() {
  if (!currentPlaylistIndices.length) return;
  currentPlaylistPos = (currentPlaylistPos - 1 + currentPlaylistIndices.length) % currentPlaylistIndices.length;
  playCurrentPlaylistTrack();
}

function setupPlaylistNavigation() {
  if (document.body.dataset.playlistNavBound) return;
  document.body.dataset.playlistNavBound = '1';

  const nextBtn = document.getElementById('Next');
  const prevBtn = document.getElementById('Previous');
  const shuffleBtn = document.getElementById('Shuffle');
  const repeatBtn = document.getElementById('Repeat');
  const audio = document.getElementById('PlayerAudio');

  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      if (!document.body.classList.contains('playlist-view')) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      playlistNext();
    }, { capture: true });
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', (e) => {
      if (!document.body.classList.contains('playlist-view')) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      playlistPrev();
    }, { capture: true });
  }

  if (shuffleBtn) {
    shuffleBtn.addEventListener('click', (e) => {
      if (!document.body.classList.contains('playlist-view')) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      togglePlaylistShuffle();
    }, { capture: true });
  }

  if (repeatBtn) {
    repeatBtn.addEventListener('click', (e) => {
      if (!document.body.classList.contains('playlist-view')) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      togglePlaylistRepeat();
    }, { capture: true });
  }

  if (audio) {
    audio.addEventListener('ended', (e) => {
      if (!document.body.classList.contains('playlist-view')) return;
      e.stopImmediatePropagation();
      e.preventDefault();

      if (playlistRepeatOn) {
        audio.currentTime = 0;
        audio.play();
        return;
      }
      playlistNext();
    }, { capture: true });
  }
}

// ========== RENDERING ==========
function renderPlaylistList() {
  const playlists = getPlaylists();
  const container = document.getElementById('playlist-list');
  const label = document.getElementById('existing-label');
  if (!container || !label) return;

  container.innerHTML = '';
  const names = Object.keys(playlists);

  if (!names.length) {
    label.style.display = 'none';
    return;
  }
  label.style.display = 'block';

  names.forEach(name => {
    const safeName = escapeHtml(name);
    const div = document.createElement('div');
    div.className = 'playlist-item';
    div.innerHTML = `
      <span class="playlist-name" data-name="${safeName}">${safeName}</span>
      <div class="playlist-actions">
        <button class="add-to-existing-btn" title="Add current track">➕</button>
        <button class="share-playlist-btn" title="Share playlist">☍</button>
        <button class="delete-playlist-btn" title="Delete playlist">➖</button>
      </div>
    `;

    div.querySelector('.playlist-name').addEventListener('click', () => showPlaylist(name));
    div.querySelector('.share-playlist-btn').addEventListener('click', () => sharePlaylist(name));
    div.querySelector('.add-to-existing-btn').addEventListener('click', () => addToExistingPlaylist(name));
    div.querySelector('.delete-playlist-btn').addEventListener('click', () => deletePlaylist(name));

    container.appendChild(div);
  });
}

function addToExistingPlaylist(name) {
  const trackId = getCurrentTrackId();
  if (!trackId) return;
  const playlists = getPlaylists();
  if (!playlists[name]) playlists[name] = [];
  if (!playlists[name].includes(trackId)) {
    playlists[name].push(trackId);
    savePlaylists(playlists);
  }
  renderPlaylistList();
}

// ========== SHARE (compressed) ==========
function sharePlaylist(name) {
  const playlists = getPlaylists();
  const trackIds = playlists[name];
  if (!trackIds || !trackIds.length) return;

  const payload = name + '\t' + trackIds.join(',');

  let hash;
  if (typeof LZString !== 'undefined') {
    hash = 'p=' + LZString.compressToEncodedURIComponent(payload);
  } else {
    hash = 'importPlaylist=' + encodeURIComponent(JSON.stringify({ name, trackIds }));
  }

  const url = window.location.origin + window.location.pathname + window.location.search + '#' + hash;

  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(url)
      .then(() => alert('Link copied!'))
      .catch(() => prompt('Copy this link:', url));
  } else {
    prompt('Copy this link:', url);
  }
}

function deletePlaylist(name) {
  const playlists = getPlaylists();
  delete playlists[name];
  savePlaylists(playlists);

  if (document.body.classList.contains('playlist-view') &&
      document.body.dataset.activePlaylist === name) {
    showAllTracks();
  }
  renderPlaylistList();
}

// ========== SHOW / HIDE ==========
export function showPlaylist(name) {
  const playlists = getPlaylists();
  const trackIds = playlists[name] || [];
  if (!trackIds.length) {
    alert('This playlist is empty.');
    return;
  }

  const sorted = [];
  row.forEach((r, i) => {
    const trackEl = r.querySelector('.Track');
    const id = trackEl ? trackEl.dataset.trackId : '';
    if (trackIds.includes(id)) {
      sorted.push(i);
      r.classList.remove('hidden-row');
    } else {
      r.classList.add('hidden-row');
    }
  });
  sorted.sort((a, b) => a - b);

  currentPlaylistIndicesSorted = [...sorted];
  playlistShuffleOn = false;
  currentPlaylistIndices = [...sorted];

  const currentIdx = (typeof trn !== 'undefined') ? trn : -1;
  const pos = currentPlaylistIndices.indexOf(currentIdx);
  currentPlaylistPos = pos >= 0 ? pos : 0;

  playlistRepeatOn = false;

  updateButtonState('Shuffle', false);
  updateButtonState('Repeat', false);

  document.body.classList.add('playlist-view');
  document.body.dataset.activePlaylist = name;

  const showAllLink = document.getElementById('show-all-tracks-link');
  if (showAllLink) {
    showAllLink.style.display = 'inline';
    showAllLink.textContent = `Showing "${escapeHtml(name)}" — Show All`;
  }

  closeModal();
}

export function showAllTracks() {
  row.forEach(r => r.classList.remove('hidden-row'));
  document.body.classList.remove('playlist-view');
  delete document.body.dataset.activePlaylist;

  currentPlaylistIndices = [];
  currentPlaylistIndicesSorted = [];
  currentPlaylistPos = 0;
  playlistShuffleOn = false;
  playlistRepeatOn = false;

  updateButtonState('Shuffle', false);
  updateButtonState('Repeat', false);

  const showAllLink = document.getElementById('show-all-tracks-link');
  if (showAllLink) showAllLink.style.display = 'none';
}

// ========== CREATE / MODAL ==========
function createAndAddPlaylist() {
  const input = document.getElementById('new-playlist-name');
  const name = input?.value.trim();
  if (!name) {
    input.placeholder = 'Please enter a name';
    input.classList.add('invalid');
    return;
  }
  const playlists = getPlaylists();
  if (playlists[name]) {
    alert('A playlist with that name already exists.');
    return;
  }
  const trackId = getCurrentTrackId();
  playlists[name] = trackId ? [trackId] : [];
  savePlaylists(playlists);
  input.value = '';
  input.classList.remove('invalid');
  renderPlaylistList();
}

function closeModal() {
  const modal = document.getElementById('playlist-modal');
  if (modal) modal.style.display = 'none';
  const addBtn = document.getElementById('add');
  if (addBtn) addBtn.style.background = '#d7ffff';
}

function bindModalEvents() {
  if (document.body.dataset.playlistModalBound) return;
  document.body.dataset.playlistModalBound = '1';

  const createBtn = document.getElementById('create-playlist-btn');
  const nameInput = document.getElementById('new-playlist-name');
  const showAllLink = document.getElementById('show-all-tracks-link');
  const modal = document.getElementById('playlist-modal');

  if (createBtn) {
    createBtn.addEventListener('click', createAndAddPlaylist);
  }
  if (nameInput) {
    nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') createAndAddPlaylist();
    });
  }
  if (showAllLink) {
    showAllLink.addEventListener('click', (e) => {
      e.preventDefault();
      showAllTracks();
    });
  }
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal?.style.display === 'flex') {
      closeModal();
    }
  });
}

export function togglePlaylistModal() {
  const modal = document.getElementById('playlist-modal');
  if (!modal) return;
  const isOpen = modal.style.display === 'flex';
  modal.style.display = isOpen ? 'none' : 'flex';
  const addBtn = document.getElementById('add');
  if (addBtn) addBtn.style.background = isOpen ? '#d7ffff' : '#bfb';
  if (!isOpen) {
    document.getElementById('new-playlist-name')?.focus();
    renderPlaylistList();
    bindModalEvents();
  }
}

window.add = togglePlaylistModal;

window.onPlaylistModalOpen = () => {
  renderPlaylistList();
  document.getElementById('new-playlist-name')?.focus();
};

// ========== IMPORT (compressed + legacy) ==========
function checkForImportHash() {
  const hash = window.location.hash;
  if (!hash) return;

  let name, trackIds;

  if (hash.startsWith('#p=')) {
    if (typeof LZString === 'undefined') {
      alert('Cannot import: LZ-String library not loaded.');
      return;
    }
    try {
      const decoded = LZString.decompressFromEncodedURIComponent(hash.slice(3));
      if (!decoded) throw new Error('Decompression failed');
      const tabIdx = decoded.indexOf('\t');
      if (tabIdx === -1) throw new Error('Invalid format');
      name = decoded.slice(0, tabIdx);
      trackIds = decoded.slice(tabIdx + 1).split(',').filter(Boolean);
    } catch (e) {
      console.error('Invalid compressed playlist hash', e);
      return;
    }
  } else if (hash.startsWith('#importPlaylist=')) {
    try {
      const json = decodeURIComponent(hash.slice('#importPlaylist='.length));
      const obj = JSON.parse(json);
      name = obj.name;
      trackIds = obj.trackIds;
    } catch (e) {
      console.error('Invalid playlist import hash', e);
      return;
    }
  } else {
    return;
  }

  if (!name || !Array.isArray(trackIds)) {
    console.error('Malformed playlist data');
    return;
  }

  const playlists = getPlaylists();
  let targetName = name;

  if (playlists[name]) {
    if (!confirm(`A playlist named "${name}" already exists. Overwrite it?`)) {
      let copyNum = 1;
      targetName = `${name} (imported)`;
      while (playlists[targetName]) {
        copyNum++;
        targetName = `${name} (imported ${copyNum})`;
      }
    }
  }

  playlists[targetName] = trackIds;
  savePlaylists(playlists);
  history.replaceState(null, '', window.location.pathname + window.location.search);

  showPlaylist(targetName);
}

// ========== INIT ==========
function init() {
  setupPlaylistNavigation();
  bindModalEvents();
  checkForImportHash();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
