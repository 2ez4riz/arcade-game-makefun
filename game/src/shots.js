'use strict';
/* Starfall Salvage — deterministic screenshot setups.
   Loading the page with ?shot=start|play|wave|gameover puts the game into
   that state through its own state machine and simulation: the title
   screen, a mid-play moment, the wave-clear banner, or game over. No
   fake overlays, no DOM tricks — the canvas renders exactly what the
   game itself produced. A plain load (no ?shot) is the normal title. */

function applyShot() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) return;

  if (shot === 'start') {
    // The title screen is the default state: nothing to do.
    return;
  }

  if (shot === 'play') {
    World.startGame(7);
    autopilot(3.0); // steer at the falling shards, like a real player
    return;
  }

  if (shot === 'wave') {
    World.startGame(11);
    autopilot(1.2);
    World.forceWaveClear(); // quota met -> the WAVE CLEAR banner shows
    return;
  }

  if (shot === 'gameover') {
    World.startGame(23);
    // Play until the run has actually earned a score (at most 8s of
    // simulated play), so the game-over screen shows a real final score.
    autopilotUntil(50, 8.0);
    World.lives = 1;
    // A junk piece right on the skiff, through the real hit path.
    World.hitJunk({ x: World.skiffX, y: GAME.skiffY, size: 26 });
    return;
  }
}

/* Like autopilot, but keeps steering until the score reaches `minScore`
   (or `maxSeconds` of simulated play pass, whichever comes first). */
function autopilotUntil(minScore, maxSeconds) {
  const steps = Math.round(maxSeconds * 60);
  for (let i = 0; i < steps; i++) {
    if (World.score >= minScore) break;
    let lowest = null;
    for (const s of World.shards) {
      if (!lowest || s.y > lowest.y) lowest = s;
    }
    if (lowest) {
      Input.mouseX = lowest.x;
      Input.mouseActive = true;
    }
    World.update(1 / 60);
    if (World.state !== 'playing') break;
  }
}

/* Drive the skiff toward the lowest falling shard for `seconds` of
   simulated play, stepping the real update loop at 60 Hz. */
function autopilot(seconds) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) {
    let lowest = null;
    for (const s of World.shards) {
      if (!lowest || s.y > lowest.y) lowest = s;
    }
    if (lowest) {
      Input.mouseX = lowest.x;
      Input.mouseActive = true;
    }
    World.update(1 / 60);
    if (World.state !== 'playing') break;
  }
}
