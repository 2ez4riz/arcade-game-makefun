'use strict';
/* Starfall Salvage — keyboard and mouse input.
   Holds the keys down, the mouse position (mapped into the 1280x720
   playfield whatever the canvas's on-screen size), and one-shot presses
   (Space, R, P, M, click) that the main loop consumes once per frame. */

const Input = {
  left: false,
  right: false,
  mouseX: GAME.width / 2,
  mouseActive: false,
  _pressed: new Set(),
  _clicked: false,

  /* True once for a key pressed since the last frame; consumes it. */
  wasPressed(code) {
    if (this._pressed.has(code)) {
      this._pressed.delete(code);
      return true;
    }
    return false;
  },

  /* True once for a mouse click since the last frame; consumes it. */
  wasClicked() {
    if (this._clicked) {
      this._clicked = false;
      return true;
    }
    return false;
  },

  /* Called at the end of every frame: stale one-shots never leak over. */
  endFrame() {
    this._pressed.clear();
    this._clicked = false;
  },
};

(function bindInput() {
  const canvas = document.getElementById('game');

  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'Space') {
      e.preventDefault(); // arrows/space must not scroll the page
    }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') Input.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') Input.right = true;
    if (!e.repeat) Input._pressed.add(e.code);
    Sfx.unlock();
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') Input.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') Input.right = false;
  });

  window.addEventListener('blur', () => {
    Input.left = false;
    Input.right = false;
  });

  function mouseToGame(clientX) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0) return GAME.width / 2;
    return ((clientX - rect.left) / rect.width) * GAME.width;
  }

  canvas.addEventListener('mousemove', (e) => {
    Input.mouseX = mouseToGame(e.clientX);
    Input.mouseActive = true;
  });

  canvas.addEventListener('mousedown', (e) => {
    Input.mouseX = mouseToGame(e.clientX);
    Input.mouseActive = true;
    Input._clicked = true;
    Sfx.unlock();
  });
})();
