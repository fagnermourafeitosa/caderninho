// The bubble page (spec 020) only reports pointer phases; main tells a click from a drag and moves the window.
const button = document.getElementById('bubble');
button.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  button.setPointerCapture(event.pointerId);
  window.bubble.pointer('start');
});
button.addEventListener('pointermove', event => { if (button.hasPointerCapture(event.pointerId)) window.bubble.pointer('move'); });
button.addEventListener('pointerup', event => { if (!button.hasPointerCapture(event.pointerId)) return; button.releasePointerCapture(event.pointerId); window.bubble.pointer('end'); });
button.addEventListener('lostpointercapture', () => window.bubble.pointer('end'));
