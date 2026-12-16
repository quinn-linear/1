// Smoothstep keeps the boundaries free of abrupt changes in loudness.
export function fade(distance, near, far) {
  const t = Math.min(1, Math.max(0, (distance - near) / (far - near)));
  return 1 - t * t * (3 - 2 * t);
}
export function musicGain({ x, z }) {
  if (inLibrary(x, z) || inCinema(x, z)) return 0;
  const proximity = fade(Math.hypot(x, z), 2, 16) ** 2;
  return 0.62 * (0.15 + 0.85 * proximity);
}
export function voiceGain(distance) {
  return fade(distance, 2, 9);
}

export const inLibrary = (x, z) => x > 21 && z < -7;
export const inCinema = (x, z) => x < -21 && z < -7;
