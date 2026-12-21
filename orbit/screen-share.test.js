import test from "node:test";
import { peerLevels, syncMic } from "./voice.js";
import { voiceGain } from "./distance.js";
import assert from "node:assert/strict";
import { audience, inTheatre, screenShare } from "./screen-share.js";

const seat = { x: -26, y: 3, z: -14, voice: true };
test("cinema membership includes distant seats but excludes adjacent rooms", () => {
  const viewers = [seat, { ...seat, x: -35 }, { ...seat, z: -6 },
    { ...seat, x: -20 }, { ...seat, voice: false }, { ...seat, x: -56 }];
  assert.deepEqual(audience(seat, viewers), [seat, viewers[1]]);
  assert.deepEqual(audience({ ...seat, x: -20 }, viewers), []);
  assert.equal(inTheatre({ x: -36, z: -11 }), true);
  assert.equal(inTheatre({ x: -56, z: -11 }), false);
});

// Exercise the same browser-picker callbacks without capturing a real window.
function fixture(t) {
  const video = { kind: "video", readyState: "live", stop() { this.readyState = "ended"; } };
  const audio = { ...video, kind: "audio" };
  const stream = {
    getTracks: () => [video, audio], getVideoTracks: () => [video], getAudioTracks: () => [audio],
  };
  let options, actions, display;
  const sent = [], commands = [];
  const crew = {
    online: true, self: "me", builders: [],
    screen: (cmd) => commands.push(cmd),
    shareMedia: (media, ids) => sent.push([media, [...ids]]),
  };
  const panel = { querySelector: () => ({ isConnected: true, closest: () => null, before() {} }) };
  const surface = { replaceChildren(el) { display = el; } };
  const globals = {
    addEventListener() {},
    document: { body: { append() {} }, createElement: () => ({ play: async () => {}, pause() {}, remove() {} }) },
    MediaStream: class { constructor(tracks) { this.getTracks = () => tracks; } },
  };
  for (const [key, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else delete globalThis[key];
    });
  }
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: {
    async getDisplayMedia(value) { options = value; return stream; },
  } });
  t.after(() => { delete navigator.mediaDevices; });
  const share = screenShare(crew, seat, { surface, display() {} });
  async function choose(label) {
    share.confirm((tag, title, body, choices) => { actions = choices; }, panel, () => {}, 1);
    await actions.find(([text]) => text.startsWith(label))[1]();
    return options;
  }
  return { share, choose, crew, sent, commands, video, audio, display: () => display };
}

for (const online of [true, false]) {
  test(`private preview never publishes, even after a late join (online=${online})`, async (t) => {
    const f = fixture(t);
    f.crew.online = online;
    assert.equal((await f.choose("Preview privately")).audio, false);
    f.crew.builders = [{ ...seat, peer: "late" }];
    f.share.sync(undefined);
    f.share.update();
    assert.ok(f.share.privateTest && f.share.visible && f.display().muted);
    assert.deepEqual(f.commands, []);
    assert.deepEqual(f.sent, []);
    f.share.stop();
    assert.equal(f.video.readyState, "ended");
    assert.equal(f.share.visible, false);
  });
}

test("tab audio follows live cinema membership and stops with video", async (t) => {
  const f = fixture(t);
  f.crew.builders = [{ ...seat, peer: "first" }];
  assert.ok((await f.choose("Share with tab audio")).audio);
  assert.equal(f.sent.length, 0);
  f.share.sync("me", f.commands[0]);
  f.crew.builders.push({ ...seat, peer: "late" });
  f.share.update();
  assert.deepEqual(f.sent[0][1], ["first", "late"]);
  assert.equal(f.sent[0][0].getAudioTracks()[0], f.audio);
  assert.ok(f.display().muted);
  f.video.onended();
  assert.equal(f.audio.readyState, "ended");
  assert.equal(f.sent.at(-1)[0], null);
});

test("presenter sees the selected screen before approval without sending it", async (t) => {
  const f = fixture(t);
  f.crew.builders = [{ ...seat, peer: "viewer" }];
  await f.choose("Share video only");
  assert.ok(f.share.visible, "missing local preview while waiting for room");
  const initial = f.display();
  f.share.sync(undefined);
  f.share.update();
  assert.equal(f.display(), initial);
  assert.ok(f.share.visible);
  assert.deepEqual(f.sent, []);
  f.share.sync("me", f.commands[0]);
  f.share.update();
  assert.equal(f.display(), initial);
  assert.deepEqual(f.sent[0][1], ["viewer"]);
  f.share.stop();
});

test("losing a presenter race closes the local preview without publishing", async (t) => {
  const f = fixture(t);
  f.crew.builders = [{ ...seat, peer: "viewer" }];
  await f.choose("Share video only");
  f.share.sync("other", f.commands[0]);
  assert.equal(f.share.visible, false);
  assert.equal(f.video.readyState, "ended");
  assert.ok(f.sent.every(([source]) => !source));
});

const phone = { ...seat, peer: "phone", x: -38, z: -20 };

test("a live share starts empty and follows cinema entry, exit and return", async (t) => {
  const f = fixture(t);
  await f.choose("Share video only");
  assert.deepEqual(f.commands, [{ action: "share", revision: 1 }]);
  f.share.sync("me", f.commands[0]);
  for (const [peers, viewers] of [
    [[], []],
    [[phone], ["phone"]],
    [[{ ...phone, x: -20 }], []],
    [[phone, { ...seat, peer: "near" }], ["phone", "near"]],
    [[], []],
  ]) {
    f.crew.builders = peers;
    f.share.update();
    assert.deepEqual(f.sent.at(-1)[1], viewers);
    assert.ok(f.share.active);
    assert.equal(f.sent.at(-1)[0], f.sent[0][0]);
  }
  assert.equal(f.commands.length, 1);
  f.share.stop();
  assert.equal(f.video.readyState, "ended");
  assert.equal(f.sent.at(-1)[0], null);
});

test("private preview stays local until explicitly shared with the whole cinema", async (t) => {
  const f = fixture(t);
  await f.choose("Preview privately");
  const original = f.display();
  f.crew.builders = [phone, { ...seat, peer: "other" }];
  f.share.update();
  assert.deepEqual(f.sent, []);
  f.share.publish(12);
  assert.deepEqual(f.commands, [{ action: "share", revision: 12 }]);
  f.share.update();
  assert.deepEqual(f.sent, []);
  f.share.sync("me", f.commands[0]);
  f.share.update();
  assert.equal(f.display(), original);
  assert.deepEqual(f.sent[0][1], ["phone", "other"]);
});

test("only the current presenter can connect across the room beyond voice range", () => {
  const sender = { ...seat, peer: "host" };
  assert.equal(peerLevels("host", [phone], sender, "host").get("phone"), 0);
  assert.equal(peerLevels("phone", [sender], phone, "host").get("host"), 0);
  assert.equal(peerLevels("host", [phone], sender).size, 0);
  assert.equal(peerLevels("host", [phone], sender, "other").size, 0);
  assert.equal(peerLevels("host", [{ ...phone, z: -6 }], sender, "host").size, 0);
  assert.equal(peerLevels("host", [{ ...phone, x: -25, z: -14 }], sender).get("phone"), 1);
});

test("moving beyond 9 m detaches the mic even while the cinema connection stays up", async () => {
  const sent = [], mic = {};
  const link = { tx: { sender: { replaceTrack: async (t) => sent.push(t) } } };
  for (const distance of [13, 2, 5, 9, 12, 1]) {
    link.level = voiceGain(distance);
    await syncMic(link, mic, assert.fail);
  }
  await syncMic(link, null, assert.fail);
  assert.deepEqual(sent, [mic, null, mic, null]);
});
