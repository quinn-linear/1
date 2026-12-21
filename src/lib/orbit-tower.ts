export const target = 6;
export const corner = (cell: number) => ({
  x: 26.5 + (cell % 4),
  z: -15.5 + Math.floor(cell / 4),
});
export type Pose = { x: number; y: number; z: number };
export type Block = { cell: number; level: number; holder: string };
export type Tower = { revision: number; snow: boolean; blocks: Block[] };
export type Move = {
  kind: "take" | "place" | "switch" | "return";
  index: number;
  revision: number;
};
export function startTower(): Tower {
  return {
    revision: 0,
    snow: false,
    blocks: [0, 1, 2, 3, 5, 7, 8, 9, 10, 15, 11, 12, 14].map((cell) => ({
      cell,
      level: 1,
      holder: "",
    })),
  };
}
export function heightAt(state: Tower, cell: number) {
  return state.blocks.reduce(
    (n, b) => (!b.holder && b.cell === cell ? Math.max(n, b.level) : n),
    0,
  );
}
export function onCell(p: Pose, cell: number, pad = 0) {
  const q = corner(cell);
  return Math.abs(p.x - q.x) < 0.5 + pad && Math.abs(p.z - q.z) < 0.5 + pad;
}
export function floorAt(state: Tower, p: Pose) {
  let top = 0;
  for (const b of state.blocks)
    if (!b.holder && onCell(p, b.cell, 0.07)) top = Math.max(top, b.level);
  return top;
}
// A jump from three cubes reaches eye height 5.86. Allow a little
// horizontal leeway for the player's head as they pass under the button.
export function atSwitch(p: Pose) {
  const button = corner(target);
  return (
    p.y >= 5.63 &&
    p.y < 6.8 &&
    Math.hypot(p.x - button.x, p.z - button.z) <= 0.85
  );
}
export function inZone(p: Pose) {
  return p.x > 24 && p.x < 32 && p.z > -17.3 && p.z < -10.7;
}
export function legalMove(m: Move) {
  return (
    m &&
    ["take", "place", "switch", "return"].includes(m.kind) &&
    Number.isInteger(m.index) &&
    m.index >= 0 &&
    m.index < 16 &&
    Number.isSafeInteger(m.revision)
  );
}
// Copy on success. A rejected or replayed operation leaves the previous snapshot intact.
export function moveTower(
  state: Tower,
  move: Move,
  peer: string,
  p: Pose,
  others: Pose[] = [],
): Tower | null {
  if (!legalMove(move) || state.revision !== move.revision || !peer)
    return null;
  const blocks = state.blocks.map((b) => ({ ...b })),
    next = { ...state, revision: state.revision + 1, blocks };
  const held = blocks.find((b) => b.holder === peer);
  if (move.kind === "return") {
    if (!held) return null;
    held.holder = "";
    return next;
  }
  if (!inZone(p)) return null;
  if (move.kind === "switch") {
    if (!atSwitch(p)) return null;
    next.snow = !state.snow;
    return next;
  }
  const take = move.kind === "take",
    block = take ? blocks[move.index] : held;
  if (!block) return null;
  const cell = take ? block.cell : move.index,
    top = heightAt(state, cell),
    q = corner(cell);
  if (Math.hypot(q.x - p.x, q.z - p.z, top - p.y) > 5.5) return null;
  if ([p, ...others].some((a) => onCell(a, cell, 0.07) && a.y < top + 3.4))
    return null;
  if (take) {
    if (
      held ||
      block.holder ||
      top !== block.level ||
      blocks.some((b) => b.holder && b.cell === cell)
    )
      return null;
    block.holder = peer;
  } else {
    // Reserve the space a carried cube came from, in case its owner disconnects.
    if (
      top >= 4 ||
      blocks.some((b) => b !== held && b.holder && b.cell === cell)
    )
      return null;
    block.cell = cell;
    block.level = top + 1;
    block.holder = "";
  }
  return next;
}
