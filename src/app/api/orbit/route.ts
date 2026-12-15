import { createHash } from "node:crypto";

// One atomic read/modify/write, even across concurrent Vercel instances.
// Only the hash of a tab's private random key is stored; neither leaves the server in snapshots.
const sync = `
local now = tonumber(redis.call('TIME')[1])
local room = cjson.decode(redis.call('GET',KEYS[1]) or '{}')
local id = ARGV[1]
local used = {}
for key,p in pairs(room) do
  if p.expires <= now or (key == id and ARGV[2] == 'leave') then room[key] = nil
  else used[p.slot] = true end
end
local slot = 0
if ARGV[2] ~= 'leave' then
  slot = room[id] and room[id].slot or 1
  if not room[id] then while used[slot] do slot = slot + 1 end end
  if slot > 8 then return 'full' end
  local p = cjson.decode(ARGV[2])
  p.slot = slot
  p.expires = now + 15
  room[id] = p
end
redis.call('SET',KEYS[1],cjson.encode(room),'EX',16)
local players = {}
for key,p in pairs(room) do
  if key ~= id then p.expires = nil; table.insert(players,p) end
end
return cjson.encode({slot=slot,players=players})`;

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
  if (Number(request.headers.get("content-length")) > 1024) return fail(413);
  const body = await request.json().catch(() => null);
  if (!body || typeof body.key !== "string" || !/^[a-f0-9]{32}$/.test(body.key))
    return fail(400);
  const { name, x, y, z, yaw, air } = body;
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
    "orbit:v1:" +
    (process.env.VERCEL_DEPLOYMENT_ID ||
      process.env.VERCEL_URL ||
      new URL(request.url).host);
  const id = createHash("sha256").update(body.key).digest("hex");
  const pose = body.leave
    ? "leave"
    : JSON.stringify({ name: name.trim(), x, y, z, yaw, air });
  try {
    const reply = await fetch(url, {
      method: "POST",
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(["EVAL", sync, 1, room, id, pose]),
      signal: AbortSignal.timeout(3500),
    });
    if (!reply.ok) return fail(502);
    const { result } = await reply.json();
    if (result === "full") return fail(409);
    const state = JSON.parse(result);
    if (!Array.isArray(state.players)) state.players = [];
    return Response.json(state, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail(502);
  }
}
