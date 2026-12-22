import settings from "../../orbit/lights-out.json" with { type: "json" };
import { illuminated } from "./orbit-beam.ts";
import type { Tower } from "./orbit-tower.ts";

export type Pilot = {
  peer: string; x: number; y: number; z: number; yaw: number; pitch: number;
  lamp: boolean; seen: number;
};
export type Round = {
  revision: number;
  phase: "idle" | "lobby" | "hide" | "seek" | "results";
  ends: number;
  members: string[];
  caught: string[];
  seeker?: string;
  previous?: string;
  replay?: string[];
  round?: number;
  lock?: { target: string; since: number; sampled: number };
  outcome?: string;
};
export type Command = "start" | "join" | "leave" | "again";
export function idle(previous?: string): Round {
  return { revision: 0, phase: "idle", ends: 0, members: [], caught: [], previous };
}

// Run only on the server. The caller supplies Redis time and the room's latest
// poses, never a client-reported hit, role, deadline or elapsed duration.
export function advance(
  current: Round, pilots: Pilot[], now: number, actor: string,
  command?: Command, tower?: Tower, random = Math.random,
): Round {
  if (current.phase === "idle" && !command) return current;
  const game = structuredClone(current);
  const live = new Map(pilots.filter((p) => now - p.seen <= settings.disconnectMs)
    .map((p) => [p.peer, p]));
  const player = live.get(actor);
  game.members = game.members.filter((id) => live.has(id) && !(id === actor && command === "leave"));
  game.caught = game.caught.filter((id) => game.members.includes(id));
  const joined = game.members.includes(actor);
  const distance = player ? Math.hypot(player.x - settings.switch.x, player.z - settings.switch.z) : Infinity;
  const atSwitch = player && player.z > settings.switch.z && player.x < 7 && distance <= settings.switchReach;
  function finish(outcome: string) {
    game.phase = "results";
    game.ends = now + settings.resultsMs;
    game.outcome = outcome;
    delete game.lock;
  }
  function begin(at: number) {
    const candidates = game.members.filter((id) => id !== game.previous);
    game.seeker = candidates[Math.floor(random() * candidates.length)];
    game.previous = game.seeker;
    game.round = at;
    game.phase = "hide";
    game.ends = at + settings.hideMs;
    game.caught = [];
    delete game.lock;
  }
  if (game.phase === "results" && now >= game.ends) {
    game.replay = game.members;
    Object.assign(game, idle(game.previous));
    delete game.outcome;
    delete game.round;
    delete game.seeker;
  }
  if (game.phase === "idle" && (command === "start" && atSwitch || command === "again" && (joined || game.replay?.includes(actor)) && player)) {
    delete game.replay;
    game.phase = "lobby";
    game.ends = now + settings.lobbyMs;
    game.members = [actor];
  } else if (game.phase === "lobby") {
    if (now >= game.ends) {
      if (game.members.length < settings.minPlayers) finish("Not enough players");
      else begin(game.ends);
    } else if (!joined && command === "join" && player && distance <= settings.joinRadius &&
        Math.abs(player.x) < 7 && Math.abs(player.z) < 7 && game.members.length < settings.maxPlayers) {
      game.members.push(actor);
    }
  }
  if (game.phase === "hide" || game.phase === "seek") {
    if (!game.members.includes(game.seeker!)) {
      if (game.members.length < 2) finish("Seeker disconnected");
      else begin(now);
    } else if (game.phase === "hide" && now >= game.ends) {
      game.phase = "seek";
      game.ends += settings.seekMs;
    }
  }
  if (game.phase === "seek") {
    const seeker = live.get(game.seeker!)!;
    const hiders = game.members.filter((id) => id !== game.seeker && !game.caught.includes(id));
    if (now >= game.ends) finish("Time’s up");
    else if (!hiders.length) delete game.lock;
    else if (actor === game.seeker || actor === game.lock?.target || game.lock && !hiders.includes(game.lock.target)) {
      const targets = hiders.map((id) => live.get(id)!).filter((p) =>
        now - p.seen <= settings.maxSampleGapMs && illuminated(seeker, p, tower));
      const target = targets.find((p) => p.peer === game.lock?.target) ?? targets[0];
      if (!target || now - seeker.seen > settings.maxSampleGapMs) delete game.lock;
      else if (actor === game.seeker) {
        const lock = game.lock;
        const since = lock && lock.target === target.peer && now - lock.sampled <= settings.maxSampleGapMs
          ? lock.since : now;
        game.lock = { target: target.peer, since, sampled: now };
        if (now - since >= settings.catchMs) {
          game.caught.push(target.peer);
          delete game.lock;
          if (hiders.length === 1) finish("Everyone caught");
        }
      } else if (game.lock?.target !== target.peer) delete game.lock;
    }
  }
  if (JSON.stringify(current) === JSON.stringify(game)) return current;
  game.revision = current.revision + 1;
  return game;
}
