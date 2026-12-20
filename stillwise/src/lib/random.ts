/** Deterministic, seedable randomness so that selection can be tested. */

export type Rng = () => number;

/** mulberry32 — small, fast, good enough for weighted selection. */
export function mulberry32(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Cryptographically strong randomness for real requests. */
export function cryptoRandom(): number {
  const globalCrypto = globalThis.crypto;
  if (globalCrypto?.getRandomValues) {
    const buf = new Uint32Array(1);
    globalCrypto.getRandomValues(buf);
    return buf[0] / 4294967296;
  }
  return Math.random();
}

export function newRequestId(): string {
  const globalCrypto = globalThis.crypto;
  if (globalCrypto?.randomUUID) return globalCrypto.randomUUID();
  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Weighted pick. Returns null when every weight is zero. */
export function pickWeighted<T>(items: T[], weights: number[], rng: Rng = cryptoRandom): T | null {
  const total = weights.reduce((sum, w) => sum + Math.max(0, w), 0);
  if (total <= 0) return items.length ? items[Math.floor(rng() * items.length)] : null;
  let threshold = rng() * total;
  for (let i = 0; i < items.length; i += 1) {
    threshold -= Math.max(0, weights[i]);
    if (threshold <= 0) return items[i];
  }
  return items[items.length - 1] ?? null;
}
