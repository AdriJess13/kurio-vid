/**
 * Seeded PRNG (mulberry32). Everything in this project that looks random comes
 * from here with a fixed seed, so every render is identical frame for frame.
 */
export const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** A fixed list of n random numbers for a given seed. */
export const seededList = (seed: number, n: number): number[] => {
  const r = mulberry32(seed);
  return Array.from({length: n}, () => r());
};

/** Deterministic hash noise in [0,1) for an integer pair. */
export const hash2 = (x: number, y: number, seed = 1): number => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
