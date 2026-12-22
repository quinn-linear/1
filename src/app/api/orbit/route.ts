import {
  startTower,
  legalMove,
  moveTower,
  type Pose,
  type Tower,
} from "../../../lib/orbit-tower.ts";
import { createHash } from "node:crypto";
import films from "../../../../orbit/films.json";
import settings from "../../../../orbit/lights-out.json";
import { advance, idle, type Round, type Pilot, type Command } from "../../../lib/orbit-lights.ts";

// One atomic read/modify/write, even across concurrent Vercel instances.
// Only the hash of a tab's private random key is stored; neither leaves the server in snapshots.
const sync = `
local clock = redis.call('TIME')
local now = tonumber(clock[1])
local ms = now*1000 + math.floor(tonumber(clock[2])/1000)
local party = 0
local snapshot = cjson.decode(redis.call('GET',KEYS[1]) or '{}')
local room = snapshot.players or {}
local film = snapshot.film or {revision=0}
local tower = snapshot.tower or cjson.decode(ARGV[8])
local id = ARGV[1]
local used = {}
for key,p in pairs(room) do
  if p.expires <= now or (key == id and ARGV[2] == 'leave') then room[key] = nil
  else used[p.slot] = true; party = p.party or 0 end
end
if not next(room) then
  tower=cjson.decode(ARGV[8]); film={revision=0}; snapshot.lights=nil; snapshot.generation=tostring(ms)
end
snapshot.generation=snapshot.generation or tostring(ms)
local members={}
for _,user in pairs(room) do members[user.peer]=true end
if film.owner and not members[film.owner] then film={revision=ms} end
for _,b in ipairs(tower.blocks) do
  if b.holder~='' and not members[b.holder] then b.holder=''; tower.revision=tower.revision+1 end
end
local function inCinema(p)
  return p.x < -21 and p.x > -39 and p.z > -21 and p.z < -7
end
local slot = 0
if ARGV[2] ~= 'leave' then
  slot = room[id] and room[id].slot or 1
  if not room[id] then while used[slot] do slot = slot + 1 end end
  if slot > ${settings.maxPlayers} then return 'full' end
  local p = cjson.decode(ARGV[2])
  if room[id] and p.x^2 + (p.z+1.55)^2 <= 3.4^2 then
    if ARGV[5]=='start' and party==0 then party=ms end
    if ARGV[5]=='stop' then party=0 end
  end
  local prior=room[id]
  local seated=inCinema(p)
  if prior and film.owner==prior.peer and (not seated or not p.presenting) then
    film={revision=ms}
  end
  local presenting=p.presenting
  p.presenting=nil
  -- A command applies once, against the screening the viewer actually saw.
  if prior and ARGV[10]~='' and seated and not film.owner then
    local cmd=cjson.decode(ARGV[10])
    if cmd.revision==film.revision and ms>film.revision then
      if cmd.action=='share' and not film.index and p.voice and presenting then
        film={owner=prior.peer,revision=ms}
      elseif cmd.action=='play' then
        film={index=cmd.index,revision=ms,offset=0,start=ms}
      elseif film.index and cmd.action=='stop' then
        film={revision=ms}
      elseif film.index and cmd.action=='pause' and film.start then
        film.offset=film.offset+ms-film.start
        film.start=nil
        film.revision=ms
      elseif film.index and cmd.action=='resume' and not film.start then
        film.start=ms
        film.revision=ms
      end
    end
  end
  if prior and ARGV[9]~='' then
    local change=cjson.decode(ARGV[9])
    if change.revision==tower.revision+1 then tower=change end
  end
  if prior and (p.x<=24 or p.x>=32 or p.z>=-10.7 or p.z<=-17.3) then
    for _,b in ipairs(tower.blocks) do
      if b.holder==prior.peer then b.holder='';tower.revision=tower.revision+1 end
    end
  end
  p.points=prior and prior.points or 0
  p.voted=prior and prior.voted or -1
  local round=math.floor(ms/16000)
  local choice=tonumber(ARGV[7])
  if prior and math.abs(p.x)<7 and p.z < -25 and p.z > -39 and ms%16000<12000 and tonumber(ARGV[6])==round and p.voted~=round and choice and choice>=0 and choice<=2 then
    p.voted=round
    if choice==(round*7+math.floor(round/4))%3 then p.points=p.points+1 end
  end
  p.seen = ms
  p.slot = slot
  p.expires = now + 15
  p.peer = string.sub(id,1,24)
  if room[id] then p.mail = room[id].mail end
  if ARGV[3] ~= '' then
    local msg = cjson.decode(ARGV[3])
    for _,other in pairs(room) do
      local nearby=(other.x-p.x)^2+(other.y-p.y)^2+(other.z-p.z)^2 < 81
      local screening=film.owner and (film.owner==p.peer or film.owner==other.peer)
        and seated and inCinema(other)
      if other.peer == msg.to and other.voice and p.voice and (nearby or screening) then
        other.mail = other.mail or {}
        other.mail[p.peer] = msg
      end
    end
  end
  room[id] = p
end
-- Limit relay issuance per deployment, after admission, never on a full room.
local relay = false
if room[id] and room[id].voice and ARGV[4] == '1' then
  local quota = KEYS[1] .. ':turn:' .. math.floor(now/60)
  if redis.call('INCR',quota) <= 16 then relay = true end
  redis.call('EXPIRE',quota,65)
end
local messages = {}
if room[id] and room[id].mail then
  for _,other in pairs(room) do
    local m = room[id].mail[other.peer]
    if m then m.from = other.peer; table.insert(messages,m) end
  end
  room[id].mail = nil
end
for _,p in pairs(room) do p.party=party end
redis.call('SET',KEYS[1],cjson.encode({players=room,tower=tower,film=film,lights=snapshot.lights,generation=snapshot.generation}),'EX',16)
local players = {}
for key,p in pairs(room) do
  if key ~= id then p.expires = nil; p.mail = nil; table.insert(players,p) end
end
local me=room[id] or {}
return cjson.encode({lights=snapshot.lights,generation=snapshot.generation,tower=tower,film=film,me={points=me.points,voted=me.voted},party=party,ms=ms,slot=slot,players=players,messages=messages,relay=relay,peer=string.sub(id,1,24)})`;

// Commit only if another request hasn't advanced this game in the meantime.
// Re-read the room inside Redis so chat, cinema and movement updates survive.
const commitLights = `
local raw=redis.call('GET',KEYS[1])
if not raw then return '' end
local room=cjson.decode(raw)
local current=room.lights or {revision=0}
if (room.generation or '')~=ARGV[1] or current.revision~=tonumber(ARGV[2]) then
  return ''
end
room.lights=cjson.decode(ARGV[3])
redis.call('SET',KEYS[1],cjson.encode(room),'KEEPTTL')
return 'ok'`;

export async function POST(request: Request) {
  const fail = (status: number) => new Response(null, { status });
  if (
    request.headers.get("origin") !==
      (process.env.VERCEL ? "https:" : new URL(request.url).protocol) +
        "//" +
        request.headers.get("host") ||
    request.headers.get("content-type") !== "application/json"
  )
    return fail(403);
  if (Number(request.headers.get("content-length")) > 16384) return fail(413);
  const body = await request.json().catch(() => null);
  if (!body || typeof body.key !== "string" || !/^[a-f0-9]{32}$/.test(body.key))
    return fail(400);
  const film = body.film;
  if (film != null && (
    !Number.isSafeInteger(film.revision) || film.revision < 0 ||
    !["play", "pause", "resume", "stop", "share"].includes(film.action) ||
    (film.action === "play" && (!Number.isInteger(film.index) || film.index < 0 || film.index >= films.length))
  )) return fail(400);
  const { name, x, y, z, yaw, air, signal } = body;
  const pitch = Number.isFinite(body.pitch) ? Math.max(-Math.PI / 2, Math.min(Math.PI / 2, body.pitch)) : 0;
  const lamp = body.lamp === true;
  if (
    signal &&
    (typeof signal.to !== "string" ||
      !/^[a-f0-9]{24}$/.test(signal.to) ||
      !["offer", "answer", "restart"].includes(signal.type) ||
      typeof signal.sdp !== "string" ||
      signal.sdp.length > 12000 ||
      typeof signal.nonce !== "string" ||
      !/^[a-f0-9]{16}$/.test(signal.nonce))
  )
    return fail(400);
  if (
    !body.leave &&
    (typeof name !== "string" ||
      !name.trim() ||
      name.length > 20 ||
      ![x, y, z, yaw].every((v) => Number.isFinite(v) && Math.abs(v) < 500) ||
      typeof air !== "boolean")
  )
    return fail(400);
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token =
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return fail(503);
  const room =
    "orbit:v2:" +
    (process.env.VERCEL_DEPLOYMENT_ID ||
      process.env.VERCEL_URL ||
      new URL(request.url).host);
  const id = createHash("sha256").update(body.key).digest("hex");
  const keyId = process.env.TURN_KEY_ID;
  const secret = process.env.TURN_KEY_API_TOKEN;
  // Only opt in on protected previews. Never issue relay access on the public site.
  const relay =
    process.env.VERCEL_ENV === "preview" &&
    body.relay === true &&
    keyId &&
    secret;
  const pose = body.leave
    ? "leave"
    : JSON.stringify({
        name: name.trim(),
        x,
        y,
        z,
        yaw, pitch, lamp,
        air,
        voice: body.voice === true,
        presenting: body.presenting === true,
      });
  try {
    // Compute moves from trusted state only. The Lua commit checks the snapshot revision.
    let change: Tower | null = null;
    if (!body.leave && legalMove(body.build)) {
      const read = await fetch(url, {
        method: "POST",
        cache: "no-store",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(["GET", room]),
        signal: AbortSignal.timeout(1500),
      });
      if (!read.ok) return fail(502);
      const { result } = await read.json();
      if (result) {
        const saved: { tower: Tower; players: Record<string, Pose> } =
          JSON.parse(result);
        if (saved.players[id])
          change = moveTower(
            saved.tower,
            body.build,
            id.slice(0, 24),
            { x, y, z },
            Object.entries(saved.players)
              .filter(([k]) => k !== id)
              .map(([, p]) => p),
          );
      }
    }
    const reply = await fetch(url, {
      method: "POST",
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        "EVAL",
        sync,
        1,
        room,
        id,
        pose,
        signal
          ? JSON.stringify({
              to: signal.to,
              type: signal.type,
              sdp: signal.sdp,
              nonce: signal.nonce,
            })
          : "",
        relay ? "1" : "0",
        body.dj === "start" || body.dj === "stop" ? body.dj : "",
        Number.isSafeInteger(body.guess?.round) ? body.guess.round : -1,
        Number.isInteger(body.guess?.choice) ? body.guess.choice : -1,
        JSON.stringify(startTower()),
        change ? JSON.stringify(change) : "",
        film ? JSON.stringify({
          action: film.action,
          revision: film.revision,
          index: film.action === "play" ? film.index : undefined,
        }) : "",
      ]),
      signal: AbortSignal.timeout(3500),
    });
    if (!reply.ok) return fail(502);
    const { result } = await reply.json();
    if (result === "full") return fail(409);
    const state = JSON.parse(result);
    const current: Round = state.lights ?? idle();
    // Redis cjson represents empty arrays as objects after a round trip.
    if (!Array.isArray(current.members)) current.members = [];
    if (!Array.isArray(current.caught)) current.caught = [];
    if (current.replay && !Array.isArray(current.replay)) current.replay = [];
    const pilots: Pilot[] = [...(Array.isArray(state.players) ? state.players : [])];
    if (!body.leave) pilots.push({ peer: state.peer, x, y, z, yaw, pitch, lamp, seen: state.ms });
    const action: Command | undefined = !body.leave &&
      ["start", "join", "leave", "again"].includes(body.lights?.action) &&
      body.lights?.revision === current.revision ? body.lights.action : undefined;
    const next = advance(current, pilots, state.ms, state.peer, action, state.tower);
    state.lights = current;
    if (next !== current) {
      const commit = await fetch(url, {
        method: "POST", cache: "no-store",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(["EVAL", commitLights, 1, room, state.generation,
          current.revision, JSON.stringify(next)]),
        signal: AbortSignal.timeout(1500),
      });
      if (!commit.ok) return fail(502);
      const result = await commit.json();
      if (result.error) return fail(502);
      if (result.result === "ok") state.lights = next;
      else state.retryLights = !!action;
    }
    delete state.generation;
    if (state.relay && relay) {
      try {
        const response = await fetch(
          "https://rtc.live.cloudflare.com/v1/turn/keys/" +
            encodeURIComponent(keyId!) +
            "/credentials/generate-ice-servers",
          {
            method: "POST",
            cache: "no-store",
            headers: {
              Authorization: "Bearer " + secret,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ ttl: 3600 }),
            signal: AbortSignal.timeout(1600),
          },
        );
        if (response.ok) {
          const { iceServers } = await response.json();
          const list = Array.isArray(iceServers) ? iceServers : [iceServers];
          if (list.length && list.every((s) => s?.urls))
            state.iceServers = list;
        }
      } catch {
        /* Direct connections and room admission stay available. */
      }
    }
    delete state.relay;
    if (!Array.isArray(state.messages)) state.messages = [];
    if (!Array.isArray(state.players)) state.players = [];
    return Response.json(state, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail(502);
  }
}
