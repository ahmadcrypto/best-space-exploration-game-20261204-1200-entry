// A small seeded random number generator: the same seed gives the same star
// map and the same game, which is what makes the screenshot scenes repeatable
// and the playfield fair from one visit to the next.

export function createRandom(seed) {
  let state = seed | 0;
  function random() {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  }
  /** A whole number from 0 up to (not including) `below`, from the same stream. */
  random.int = (below) => Math.floor(random() * below);
  return random;
}
