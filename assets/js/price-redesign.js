(() => {
  const controls = document.querySelector('.rp-segments');
  if (!controls) return;
  const buttons = [...controls.querySelectorAll('[data-duration-button]')];
  const panels = [...document.querySelectorAll('[data-duration]')];
  function select(duration) {
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.durationButton === duration)));
    panels.forEach(panel => { panel.hidden = panel.dataset.duration !== duration; });
  }
  buttons.forEach(button => button.addEventListener('click', () => select(button.dataset.durationButton)));
  select('60');
  controls.hidden = false;
})();
