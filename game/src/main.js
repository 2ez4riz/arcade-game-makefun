'use strict';
/* Starfall Salvage — boot and the main loop.
   Loads the canvas, applies any ?shot= setup, then runs requestAnimationFrame:
   one-shot inputs first (start / restart / pause / mute), then the world
   step for the current state, then a full render. Frame time is clamped
   so a slow frame never teleports the skiff across the screen. */

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// A handle for play tests and debugging; the game never reads it.
window.__starfall = World;

applyShot();

function handleEdges() {
  const st = World.state;
  const startPressed = Input.wasPressed('Space') || Input.wasClicked();
  if (startPressed && st === 'title') {
    World.startGame();
    Sfx.start();
  } else if (startPressed && st === 'gameover') {
    World.startGame();
    Sfx.start();
  }
  if (Input.wasPressed('KeyR') && (st === 'gameover' || st === 'playing' || st === 'paused' || st === 'waveclear')) {
    World.startGame();
    Sfx.start();
  }
  if (Input.wasPressed('KeyP')) {
    if (st === 'playing') World.state = 'paused';
    else if (st === 'paused') World.state = 'playing';
  }
  if (Input.wasPressed('KeyM')) Sfx.toggleMute();
}

let last = performance.now();

function frame(now) {
  const dt = Math.min((now - last) / 1000, 1 / 30);
  last = now;

  handleEdges();
  if (World.state === 'playing') World.update(dt);
  else if (World.state === 'waveclear') World.updateBanner(dt);
  else if (World.state === 'title' || World.state === 'gameover' || World.state === 'paused') {
    // The backdrop still breathes: twinkle stars and drifting popups.
    World.time += dt;
    World.updateFx(dt);
  }
  renderGame(ctx);
  Input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
