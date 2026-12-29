(function () {
  const checkbox = document.getElementById('introToggle');
  if (!checkbox) return;

  const close = () => { checkbox.checked = false; };

  // Any <audio> play anywhere on the page. Media events don't bubble,
  // so we listen on document in capture phase.
  document.addEventListener('play', close, { capture: true }); 
})();
