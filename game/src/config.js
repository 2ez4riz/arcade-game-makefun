'use strict';
/* Starfall Salvage — tuning constants.
   Every number the rest of the game reads lives here, so balancing the
   game never means hunting through the simulation or the renderer. */

const GAME = {
  width: 1280,
  height: 720,

  // The skiff cruises near the bottom; its scoop sits just above the hull.
  skiffY: 648,
  skiffSpeed: 640,        // px per second, keyboard steering
  skiffMouseSpeed: 980,   // px per second, chasing the mouse
  skiffHalfWidth: 48,
  scoopHalfWidth: 62,     // the catch zone is wider than the hull
  scoopTop: 34,           // how far above the skiff line a shard can be caught
  scoopBottom: 18,        // and how far below it

  lives: 3,
  comboCap: 5,            // multiplier tops out at x5
  shardBase: 10,          // points for a cyan shard at x1
  goldBase: 25,           // gold shards are rarer and worth more
  goldChance: 0.22,
  waveBonus: 50,          // wave-clear bonus, times the wave number

  waveQuotaBase: 10,      // shards to catch to clear wave 1
  waveQuotaStep: 4,       // extra shards per wave after that

  fallBase: 170,          // px/s at wave 1
  fallPerWave: 32,        // extra fall speed per wave
  fallJitter: 60,         // random extra speed per falling object

  spawnEvery: 0.62,       // seconds between shard spawns at wave 1
  spawnShrink: 0.045,     // spawn interval shrinks per wave (floor 0.30)
  junkChanceBase: 0.16,   // chance a spawn tick also drops junk
  junkChancePerWave: 0.035,
  junkChanceCap: 0.42,

  invulnSeconds: 1.4,     // grace period after a junk hit
  bannerSeconds: 2.1,     // how long WAVE CLEAR stays on screen
  shakeSeconds: 0.35,
};

/* The look: deep-space indigo, cyan shards, warm gold, hazard orange. */
const PALETTE = {
  skyTop: '#0b1030',
  skyMid: '#141b45',
  skyBottom: '#1d2350',
  belt: '#2c3568',
  skiffHull: '#c8d4e8',
  skiffTrim: '#37c8e8',
  skiffGlass: '#8ef1ff',
  flameCore: '#ffd76a',
  flameEdge: '#ff7a3c',
  shardCyan: '#4de8ff',
  shardGold: '#ffc93c',
  junkBody: '#333947',
  junkEdge: '#ff7a4d',
  hudText: '#eef3ff',
  hudDim: '#9aa7cc',
  danger: '#ff5d5d',
  bannerGold: '#ffd76a',
};
