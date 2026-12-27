// Map footer button id → the modal it toggles.
// Any button NOT in this map just closes all modals.
const buttonModalMap = {
  add: 'playlist-modal',
  contact: 'CopiedMessage',
};

const allModalIds = ['playlist-modal', 'leasesModal', 'cartModal', 'checkoutModal', 'CopiedMessage'];

// 1. Record which modals are open BEFORE any click handling runs.
document.addEventListener('mousedown', (e) => {
  if (!e.target.closest('.footerButtons')) return;
  const state = {};
  allModalIds.forEach(id => {
    const el = document.getElementById(id);
    // getComputedStyle reflects CSS rules, not just inline styles
    state[id] = el && getComputedStyle(el).display !== 'none';
  });
  window._modalOpenBeforeClick = state;
}, true);

// 2. On click: close everything, then reopen the target modal only if it was
//    closed before the click. That is the toggle.
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.footerButtons');
  if (!btn) return;

  const targetId = buttonModalMap[btn.id] || '';
  const before   = window._modalOpenBeforeClick || {};
  const wasOpen  = targetId ? before[targetId] : false;

  // Close every modal unconditionally.
  allModalIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });

	const openDisplay = (el) =>
		el.classList.contains('modal-overlay') ? 'flex' : 'block';

  // Reopen target only if it was closed before → this is the "toggle".
  // If it was open, we just closed it and we don't reopen → toggle off.
  if (targetId && !wasOpen) {
    const el = document.getElementById(targetId);
    if (el) {
      el.style.display = openDisplay(el);
      if (targetId === 'playlist-modal') {
        window.onPlaylistModalOpen?.();
      }
    }
  }

  // Reset backgrounds for buttons not clicked.
  ['add', 'showLeasesBtn', 'contact'].forEach(id => {
    if (id === btn.id) return;
    const el = document.getElementById(id);
    if (el) el.style.backgroundColor = '#d7ffff';
  });

  // Set the clicked button's background from its modal's new state.
  if (targetId) {
    const el = document.getElementById(targetId);
    btn.style.backgroundColor = (el && el.style.display === 'block') ? '#bfb' : '#d7ffff';
  }
}, true);
