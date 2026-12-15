// Smoothstep keeps the boundaries free of abrupt changes in loudness.
export function fade(distance, near, far) {
  const t = Math.min(1, Math.max(0, (distance - near) / (far - near)));
  return 1 - t * t * (3 - 2 * t);
}
export function musicGain({ x, z }) {
  return 0.62 * fade(Math.hypot(x, z), 2, 16) ** 2;
}
export function voiceGain(distance) {
  return fade(distance, 2, 9);
}
