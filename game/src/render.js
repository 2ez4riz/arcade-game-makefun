'use strict';
/* Starfall Salvage — everything the player sees, drawn procedurally on
   the canvas: the starfield, the skiff, the falling shards and junk, the
   HUD (score top centre, lives top left, wave + quota top right) and the
   title / wave-clear / game-over screens. No images, no fonts to fetch. */

/* A fixed starfield so the backdrop is the same every run. */
const STARFIELD = (() => {
  const rng = makeRng(4242);
  const stars = [];
  for (let i = 0; i < 150; i++) {
    stars.push({
      x: rng() * GAME.width,
      y: rng() * GAME.height,
      size: rngRange(rng, 0.6, 2.2),
      phase: rng() * Math.PI * 2,
      speed: rngRange(rng, 0.6, 2.4),
    });
  }
  return stars;
})();

function drawBackground(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, GAME.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME.width, GAME.height);

  // Two soft nebula glows, high up and out of the way of play.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#7a4dff';
  ctx.beginPath();
  ctx.ellipse(240, 130, 260, 90, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff5d8f';
  ctx.beginPath();
  ctx.ellipse(1060, 190, 220, 80, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Twinkling stars.
  for (const s of STARFIELD) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(World.time * s.speed + s.phase));
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#dfe8ff';
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;

  // The salvage belt the skiff patrols: a faint band near the bottom.
  ctx.strokeStyle = PALETTE.belt;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, GAME.skiffY + 34);
  ctx.lineTo(GAME.width, GAME.skiffY + 34);
  ctx.stroke();
  ctx.fillStyle = PALETTE.belt;
  ctx.fillRect(0, GAME.height - 8, GAME.width, 8);
}

/* The skiff: an angular hull, a glass cockpit, a cargo scoop above it,
   and a flickering thruster below. `ghost` draws it faded (invulnerable). */
function drawSkiffShape(ctx, x, y, scale, ghost) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (ghost) ctx.globalAlpha = 0.35 + 0.3 * Math.abs(Math.sin(World.time * 14));

  // Thruster flame, flickering with time.
  const flick = 10 + Math.sin(World.time * 31) * 3 + Math.sin(World.time * 57) * 2;
  ctx.fillStyle = PALETTE.flameEdge;
  ctx.beginPath();
  ctx.moveTo(-12, 18);
  ctx.lineTo(0, 18 + flick + 8);
  ctx.lineTo(12, 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.flameCore;
  ctx.beginPath();
  ctx.moveTo(-6, 18);
  ctx.lineTo(0, 18 + flick);
  ctx.lineTo(6, 18);
  ctx.closePath();
  ctx.fill();

  // Hull: a flat angular wedge.
  ctx.fillStyle = PALETTE.skiffHull;
  ctx.beginPath();
  ctx.moveTo(-48, 10);
  ctx.lineTo(-30, -14);
  ctx.lineTo(-12, -22);
  ctx.lineTo(12, -22);
  ctx.lineTo(30, -14);
  ctx.lineTo(48, 10);
  ctx.lineTo(30, 18);
  ctx.lineTo(-30, 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.skiffTrim;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Cockpit glass.
  ctx.fillStyle = PALETTE.skiffGlass;
  ctx.beginPath();
  ctx.ellipse(0, -10, 13, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cargo scoop: two open arms above the hull, glowing at the tips.
  ctx.strokeStyle = PALETTE.skiffTrim;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-30, -14);
  ctx.lineTo(-54, -36);
  ctx.moveTo(30, -14);
  ctx.lineTo(54, -36);
  ctx.stroke();
  ctx.fillStyle = PALETTE.skiffGlass;
  ctx.beginPath();
  ctx.arc(-54, -36, 3.5, 0, Math.PI * 2);
  ctx.arc(54, -36, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawShards(ctx) {
  for (const s of World.shards) {
    const color = s.kind === 'gold' ? PALETTE.shardGold : PALETTE.shardCyan;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -s.size);
    ctx.lineTo(s.size * 0.62, 0);
    ctx.lineTo(0, s.size);
    ctx.lineTo(-s.size * 0.62, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(0, -s.size * 0.45);
    ctx.lineTo(s.size * 0.28, 0);
    ctx.lineTo(0, s.size * 0.45);
    ctx.lineTo(-s.size * 0.28, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawJunk(ctx) {
  for (const j of World.junk) {
    ctx.save();
    ctx.translate(j.x, j.y);
    ctx.rotate(j.rot);
    ctx.fillStyle = PALETTE.junkBody;
    ctx.strokeStyle = PALETTE.junkEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    j.verts.forEach((v, i) => (i === 0 ? ctx.moveTo(v.x, v.y) : ctx.lineTo(v.x, v.y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // A rivet dot so junk reads as machinery, not a rock.
    ctx.fillStyle = PALETTE.junkEdge;
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawParts(ctx) {
  for (const p of World.parts) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px system-ui, sans-serif';
  for (const p of World.popups) {
    ctx.globalAlpha = Math.min(1, p.life / 0.5);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

function drawLives(ctx) {
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('LIVES', 24, 34);
  for (let i = 0; i < World.lives; i++) {
    drawSkiffShape(ctx, 108 + i * 44, 28, 0.42, false);
  }
  if (World.lives === 0) {
    ctx.fillStyle = PALETTE.danger;
    ctx.fillText('—', 108, 34);
  }
}

function drawHud(ctx) {
  // Score, top centre: the number the whole game is about.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('SCORE', GAME.width / 2, 30);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(String(World.score), GAME.width / 2, 68);

  // Combo badge, only while it pays.
  if (World.combo > 1 && World.state !== 'title') {
    const pulse = 1 + Math.sin(World.time * 8) * 0.06;
    ctx.save();
    ctx.translate(GAME.width / 2, 102);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = PALETTE.shardGold;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('COMBO x' + World.combo, 0, 0);
    ctx.restore();
  }

  drawLives(ctx);

  // Wave + quota, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('WAVE ' + World.wave, GAME.width - 24, 34);
  const barW = 190;
  const barX = GAME.width - 24 - barW;
  const barY = 46;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(barX, barY, barW, 10);
  ctx.fillStyle = PALETTE.shardCyan;
  ctx.fillRect(barX, barY, barW * Math.min(1, World.caught / World.quota), 10);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('SHARDS ' + World.caught + '/' + World.quota, GAME.width - 24, barY + 30);

  // Mute hint, bottom right, quiet.
  ctx.fillStyle = 'rgba(154,167,204,0.7)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(Sfx.muted ? 'M — SOUND OFF' : 'M — MUTE', GAME.width - 24, GAME.height - 16);
}

function dimScreen(ctx, alpha) {
  ctx.fillStyle = 'rgba(5,8,24,' + alpha + ')';
  ctx.fillRect(0, 0, GAME.width, GAME.height);
}

function drawTitle(ctx) {
  dimScreen(ctx, 0.55);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.shardCyan;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('STARFALL', GAME.width / 2, 250);
  ctx.fillStyle = PALETTE.bannerGold;
  ctx.fillText('SALVAGE', GAME.width / 2, 340);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Catch the falling star shards. Dodge the tumbling junk.', GAME.width / 2, 396);
  ctx.fillText('Chain catches into a combo — up to x5 — and clear each wave.', GAME.width / 2, 428);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Steer:  Left / Right  or  A / D  —  or move the mouse', GAME.width / 2, 490);
  ctx.fillText('P pause   ·   M mute   ·   R restart', GAME.width / 2, 522);
  const blink = 0.65 + 0.35 * Math.sin(World.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('PRESS SPACE OR CLICK TO START', GAME.width / 2, 592);
  ctx.globalAlpha = 1;
  if (World.best > 0) {
    ctx.fillStyle = PALETTE.bannerGold;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('BEST SCORE  ' + World.best, GAME.width / 2, 640);
  }
}

function drawWaveBanner(ctx) {
  dimScreen(ctx, 0.25);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.bannerGold;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('WAVE ' + World.wave + ' CLEAR!', GAME.width / 2, 320);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('BONUS +' + GAME.waveBonus * World.wave, GAME.width / 2, 372);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Wave ' + (World.wave + 1) + ' incoming — faster falls, more junk', GAME.width / 2, 420);
}

function drawGameOver(ctx) {
  dimScreen(ctx, 0.62);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('GAME OVER', GAME.width / 2, 260);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', GAME.width / 2, 322);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(String(World.score), GAME.width / 2, 392);
  ctx.font = 'bold 22px system-ui, sans-serif';
  if (World.newBest) {
    ctx.fillStyle = PALETTE.bannerGold;
    ctx.fillText('NEW BEST!', GAME.width / 2, 440);
  } else {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('BEST  ' + World.best + '   ·   REACHED WAVE ' + World.wave, GAME.width / 2, 440);
  }
  const blink = 0.65 + 0.35 * Math.sin(World.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO RESTART', GAME.width / 2, 520);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx) {
  dimScreen(ctx, 0.5);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('PAUSED', GAME.width / 2, 350);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Press P to keep salvaging', GAME.width / 2, 396);
}

/* One frame: world, then HUD, then whichever screen state overlays. */
function renderGame(ctx) {
  ctx.save();
  if (World.shakeT > 0) {
    const mag = 7 * (World.shakeT / GAME.shakeSeconds);
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
  }
  drawBackground(ctx);
  drawShards(ctx);
  drawJunk(ctx);
  if (World.state !== 'title') {
    drawSkiffShape(ctx, World.skiffX, GAME.skiffY, 1, World.invulnT > 0);
  }
  drawParts(ctx);
  drawPopups(ctx);
  ctx.restore();

  // Red flash on a junk hit, over the world but under the HUD.
  if (World.flashT > 0) {
    ctx.fillStyle = 'rgba(255,60,60,' + (World.flashT * 0.55).toFixed(3) + ')';
    ctx.fillRect(0, 0, GAME.width, GAME.height);
  }

  drawHud(ctx);
  if (World.state === 'title') drawTitle(ctx);
  else if (World.state === 'waveclear') drawWaveBanner(ctx);
  else if (World.state === 'gameover') drawGameOver(ctx);
  else if (World.state === 'paused') drawPaused(ctx);
}
