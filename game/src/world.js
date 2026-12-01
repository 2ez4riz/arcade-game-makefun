'use strict';
/* Starfall Salvage — the world: state machine, rules and simulation.
   States: title -> playing -> waveclear -> playing ... -> gameover.
   The skiff steers along the bottom; shards fall and are caught in its
   scoop for points, junk falls and costs a life, a missed shard breaks
   the combo. Catching a wave's quota clears the wave and speeds the game. */

function loadBest() {
  try {
    const v = Number(window.localStorage.getItem('starfall-best'));
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  } catch {
    return 0; // storage blocked: best score is session-only
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem('starfall-best', String(value));
  } catch {
    /* best score simply does not persist */
  }
}

const World = {
  state: 'title', // title | playing | waveclear | gameover | paused
  time: 0,
  score: 0,
  best: loadBest(),
  newBest: false,
  combo: 1,
  lives: GAME.lives,
  wave: 1,
  caught: 0,
  quota: GAME.waveQuotaBase,
  skiffX: GAME.width / 2,
  shards: [],   // {x, y, vy, rot, spin, kind, size}
  junk: [],     // {x, y, vy, rot, spin, size, verts}
  parts: [],    // {x, y, vx, vy, life, maxLife, size, color}
  popups: [],   // {x, y, text, life, color}
  spawnT: 0.5,
  bannerT: 0,
  invulnT: 0,
  shakeT: 0,
  flashT: 0,
  rng: makeRng(20261201),
};

function quotaForWave(w) {
  return GAME.waveQuotaBase + (w - 1) * GAME.waveQuotaStep;
}

function fallSpeedFor(w, rng) {
  return GAME.fallBase + (w - 1) * GAME.fallPerWave + rng() * GAME.fallJitter;
}

function spawnIntervalFor(w) {
  return Math.max(0.3, GAME.spawnEvery + (w - 1) * GAME.spawnShrink);
}

function junkChanceFor(w) {
  return Math.min(GAME.junkChanceCap, GAME.junkChanceBase + (w - 1) * GAME.junkChancePerWave);
}

/* Start a fresh run. A seed makes the run deterministic (screenshots);
   without one the clock seeds it. */
World.startGame = function startGame(seed) {
  this.state = 'playing';
  this.time = 0;
  this.score = 0;
  this.newBest = false;
  this.combo = 1;
  this.lives = GAME.lives;
  this.wave = 1;
  this.caught = 0;
  this.quota = quotaForWave(1);
  this.skiffX = GAME.width / 2;
  this.shards = [];
  this.junk = [];
  this.parts = [];
  this.popups = [];
  this.spawnT = 0.45;
  this.bannerT = 0;
  this.invulnT = 0;
  this.shakeT = 0;
  this.flashT = 0;
  this.rng = makeRng(seed === undefined ? (Date.now() % 2147483647) : seed);
};

World.toTitle = function toTitle() {
  this.state = 'title';
  this.shards = [];
  this.junk = [];
  this.parts = [];
  this.popups = [];
};

World.spawnShard = function spawnShard() {
  const kind = this.rng() < GAME.goldChance ? 'gold' : 'cyan';
  this.shards.push({
    x: rngRange(this.rng, 44, GAME.width - 44),
    y: -24,
    vy: fallSpeedFor(this.wave, this.rng),
    rot: rngRange(this.rng, 0, Math.PI * 2),
    spin: rngRange(this.rng, -1.6, 1.6),
    kind,
    size: kind === 'gold' ? 17 : 15,
  });
};

World.spawnJunk = function spawnJunk() {
  const size = rngRange(this.rng, 18, 34);
  const points = rngInt(this.rng, 6, 8);
  const verts = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const r = size * rngRange(this.rng, 0.62, 1.05);
    verts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  this.junk.push({
    x: rngRange(this.rng, 44, GAME.width - 44),
    y: -30,
    vy: fallSpeedFor(this.wave, this.rng) * 0.9,
    rot: rngRange(this.rng, 0, Math.PI * 2),
    spin: rngRange(this.rng, -2.2, 2.2),
    size,
    verts,
  });
};

World.burst = function burst(x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = this.rng() * Math.PI * 2;
    const v = rngRange(this.rng, speed * 0.3, speed);
    this.parts.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 40,
      life: rngRange(this.rng, 0.35, 0.7),
      maxLife: 0.7,
      size: rngRange(this.rng, 2, 5),
      color,
    });
  }
};

World.addPopup = function addPopup(x, y, text, color) {
  this.popups.push({ x, y, text, life: 0.9, color });
};

/* A shard lands in the scoop: score it, grow the combo, sparkle. */
World.catchShard = function catchShard(shard) {
  const base = shard.kind === 'gold' ? GAME.goldBase : GAME.shardBase;
  const points = base * this.combo;
  this.score += points;
  const color = shard.kind === 'gold' ? PALETTE.shardGold : PALETTE.shardCyan;
  this.addPopup(shard.x, shard.y - 10, '+' + points, color);
  this.burst(shard.x, shard.y, color, shard.kind === 'gold' ? 16 : 10, 190);
  Sfx.catch(this.combo);
  this.combo = Math.min(this.combo + 1, GAME.comboCap);
  this.caught += 1;
  if (this.caught >= this.quota) this.clearWave();
};

/* Junk clips the skiff: lose a life, break the combo, shake the screen. */
World.hitJunk = function hitJunk(piece) {
  const at = this.junk.indexOf(piece);
  if (at !== -1) this.junk.splice(at, 1);
  if (this.invulnT > 0) return;
  this.lives -= 1;
  this.combo = 1;
  this.invulnT = GAME.invulnSeconds;
  this.shakeT = GAME.shakeSeconds;
  this.flashT = 0.3;
  this.burst(this.skiffX, GAME.skiffY, PALETTE.junkEdge, 18, 260);
  this.burst(this.skiffX, GAME.skiffY, '#ffffff', 8, 160);
  Sfx.junk();
  if (this.lives <= 0) this.endGame();
};

/* Quota met: bonus, banner, and the next wave starts faster. */
World.clearWave = function clearWave() {
  const bonus = GAME.waveBonus * this.wave;
  this.score += bonus;
  // No floating popup here: the WAVE CLEAR banner already prints the bonus,
  // and a popup at the same spot would print over the banner's title.
  this.state = 'waveclear';
  this.bannerT = GAME.bannerSeconds;
  Sfx.waveClear();
};

World.endGame = function endGame() {
  this.state = 'gameover';
  this.newBest = this.score > this.best;
  if (this.newBest) {
    this.best = this.score;
    saveBest(this.score);
  }
  Sfx.gameOver();
};

/* Screenshot helper: jump straight to the wave-clear banner through the
   same transition a real quota completion takes. */
World.forceWaveClear = function forceWaveClear() {
  if (this.state !== 'playing') return;
  this.caught = this.quota;
  this.clearWave();
};

/* One simulation step while playing. */
World.update = function update(dt) {
  this.time += dt;

  // --- steering: mouse chases the pointer, keys drive directly ---
  if (Input.mouseActive) {
    const dx = Input.mouseX - this.skiffX;
    const step = GAME.skiffMouseSpeed * dt;
    this.skiffX += Math.abs(dx) <= step ? dx : Math.sign(dx) * step;
  }
  const dir = (Input.right ? 1 : 0) - (Input.left ? 1 : 0);
  if (dir !== 0) {
    this.skiffX += dir * GAME.skiffSpeed * dt;
    Input.mouseActive = false; // keys take over until the mouse moves again
  }
  this.skiffX = Math.max(GAME.skiffHalfWidth, Math.min(GAME.width - GAME.skiffHalfWidth, this.skiffX));

  // --- spawning ---
  this.spawnT -= dt;
  if (this.spawnT <= 0) {
    this.spawnShard();
    if (this.rng() < junkChanceFor(this.wave)) this.spawnJunk();
    this.spawnT = spawnIntervalFor(this.wave) * rngRange(this.rng, 0.75, 1.25);
  }

  // --- shards: fall, spin, catch or miss ---
  for (let i = this.shards.length - 1; i >= 0; i--) {
    const s = this.shards[i];
    s.y += s.vy * dt;
    s.rot += s.spin * dt;
    const inScoopBand = s.y > GAME.skiffY - GAME.scoopTop && s.y < GAME.skiffY + GAME.scoopBottom;
    if (inScoopBand && Math.abs(s.x - this.skiffX) < GAME.scoopHalfWidth) {
      this.shards.splice(i, 1);
      this.catchShard(s);
      continue;
    }
    if (s.y > GAME.height + 24) {
      this.shards.splice(i, 1);
      this.combo = 1; // a shard slipping past breaks the combo
    }
  }

  // --- junk: fall, spin, hit or drift past ---
  for (let i = this.junk.length - 1; i >= 0; i--) {
    const j = this.junk[i];
    j.y += j.vy * dt;
    j.rot += j.spin * dt;
    if (j.y > GAME.height + 40) {
      this.junk.splice(i, 1);
      continue;
    }
    const nearX = Math.abs(j.x - this.skiffX) < GAME.skiffHalfWidth * 0.85 + j.size * 0.55;
    const nearY = Math.abs(j.y - GAME.skiffY) < 36;
    if (nearX && nearY && this.invulnT <= 0) this.hitJunk(j);
  }

  this.updateFx(dt);
  if (this.invulnT > 0) this.invulnT -= dt;
  if (this.shakeT > 0) this.shakeT -= dt;
  if (this.flashT > 0) this.flashT -= dt;
};

/* The wave-clear banner ticks down, then the next wave begins. */
World.updateBanner = function updateBanner(dt) {
  this.time += dt;
  this.bannerT -= dt;
  this.updateFx(dt);
  if (this.bannerT <= 0) {
    this.wave += 1;
    this.quota = quotaForWave(this.wave);
    this.caught = 0;
    this.shards = [];
    this.junk = [];
    this.spawnT = 0.5;
    this.state = 'playing';
  }
};

/* Particles and floating score popups, shared by both updates. */
World.updateFx = function updateFx(dt) {
  for (let i = this.parts.length - 1; i >= 0; i--) {
    const p = this.parts[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
    p.life -= dt;
    if (p.life <= 0) this.parts.splice(i, 1);
  }
  for (let i = this.popups.length - 1; i >= 0; i--) {
    const p = this.popups[i];
    p.y -= 46 * dt;
    p.life -= dt;
    if (p.life <= 0) this.popups.splice(i, 1);
  }
};
