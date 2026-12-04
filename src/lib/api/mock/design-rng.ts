/**
 * The seeded generator the design draft uses for its sample equity curve,
 * kept so the mock renders exactly like the mock-up.
 */
export function designRng(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
}
