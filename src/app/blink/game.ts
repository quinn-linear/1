export const inks = ["Vermilion", "Lagoon", "Midnight"];
export const colors = ["#fa4732", "#0499bf", "#171932"];
export function edition(date: Date) {
  const day = date.toISOString().slice(0, 10);
  const seed = Math.floor(Date.parse(day) / 86400000);
  return {
    day,
    seed,
    title: [
      "Saltwater",
      "Afterglow",
      "High Tide",
      "Sun Chaser",
      "Low Light",
      "Blue Hour",
      "Daybreak",
    ][seed % 7],
  };
}
export type Edition = ReturnType<typeof edition>;
// Each pass begins at an extreme, with the same timing on every retry.
export function position(ms: number, pass: number, seed: number) {
  const crossing = [850, 660, 490][pass] + ((seed * (pass + 3)) % 11) * 6;
  return (
    Math.cos((ms * Math.PI) / (2 * crossing)) * ((seed + pass) % 2 ? 1 : -1)
  );
}
export function score(offset: number) {
  return Math.round(
    100 *
      Math.max(0, 1 - (Math.max(0, Math.abs(offset) - 0.035) / 0.965) ** 1.25),
  );
}
export function total(marks: number[]) {
  return Math.round(marks.reduce((sum, x) => sum + score(x), 0) / 3);
}

// Sites alternate between the two sides of the sky so each leap has a new aim.
export function fish(seed: number, index: number) {
  const side = (index + seed) % 2 === 0 ? 1 : -1;
  const row = Math.floor(index / 2);
  return {
    target: side * (0.23 + ((seed * 13 + index * 37) % 44) / 100),
    y: 75 + row * 39,
    radius: 0.27 - index * 0.02,
    period: 2950 - index * 170,
    side,
  };
}
export function caught(site: ReturnType<typeof fish>, offset: number) {
  return Math.abs(offset - site.target) <= site.radius;
}
export function bonus(n: number) {
  return 5 * n * (n + 1);
}
