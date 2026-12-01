'use strict';
/* A small seeded RNG (mulberry32) so a play test can be deterministic:
   the same seed deals the same sky, the same falling shards, the same junk.
   The live game seeds from the clock; the screenshot helper seeds fixed. */

function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* A float in [min, max) from a rng. */
function rngRange(rng, min, max) {
  return min + rng() * (max - min);
}

/* An integer in [min, max] from a rng. */
function rngInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/* One element of an array, picked by a rng. */
function rngPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
