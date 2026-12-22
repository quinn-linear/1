import { voiceGain } from "./distance.js";
import { inTheatre } from "./screen-share.js";

// A screen-only connection has zero voice gain. An absent entry means no
// connection: distant viewers do not need links to each other.
export function peerLevels(self, players, pos, presenter, waiting = false) {
  const levels = new Map();
  for (const p of players) {
    if (!p.voice) continue;
    const distance = Math.hypot(pos.x - p.x, pos.y - p.y, pos.z - p.z);
    const screening = presenter && (presenter === self || presenter === p.peer) &&
      inTheatre(pos) && inTheatre(p);
    if (distance < 9 || screening) levels.set(p.peer, waiting ? 0 : voiceGain(distance));
  }
  return levels;
}

// Don't just silence the receiver: never send the mic over a screen-only link.
export function syncMic(link, track, onError) {
  const next = link.level > 0 ? track ?? null : null;
  if (!link.tx || (link.micSent ?? null) === next) return;
  link.micSent = next;
  return link.tx.sender.replaceTrack(next).catch(() => onError(link));
}


// Fixed order on both peers: mic, screen video, tab audio. The two audio
// senders have separate mute, volume and permission lifecycles.
export function voiceRoom() {
  const links = new Map(),
    outbox = new Map(),
    button = document.createElement("button");
  button.id = "voice";
  button.hidden = true;
  const listen = document.createElement("button");
  listen.id = "listen";
  listen.textContent = "Tap to hear";
  listen.hidden = true;
  const info = document.createElement("div");
  info.id = "voiceInfo";
  info.hidden = true;
  document.body.append(button, listen, info);
  let input,
    monitor,
    nearby = 0,
    waitingSince = 0;
  function sample(l) {
    if (!l?.source || ctx?.state !== "running") return false;
    l.meter.getFloatTimeDomainData(l.bytes);
    let energy = 0;
    for (const n of l.bytes) energy += n * n;
    const now = performance.now();
    if (energy / l.bytes.length > 0.00001) l.lastSignal = now;
    return now - l.lastSignal < 300;
  }
  // Measure decoded audio independently of the playback device and Web Audio graph.
  async function checkReception(l, now) {
    if (
      l.checking ||
      now < (l.nextCheck || 0) ||
      l.pc.connectionState !== "connected"
    )
      return;
    l.checking = true;
    l.nextCheck = now + 250;
    try {
      for (const s of (await l.pc.getStats()).values()) {
        if (s.type !== "inbound-rtp" || s.kind !== "audio") continue;
        if (s.bytesReceived > (l.bytesIn || 0)) l.lastPacket = now;
        l.bytesIn = s.bytesReceived;
        const duration = s.totalSamplesDuration - (l.duration || 0);
        if (
          duration > 0 &&
          (s.totalAudioEnergy - (l.energy || 0)) / duration > 0.00001
        )
          l.received = now;
        l.duration = s.totalSamplesDuration;
        l.energy = s.totalAudioEnergy;
      }
    } catch {
      /* Some browsers only expose the analyser. */
    } finally {
      l.checking = false;
    }
  }
  // Keep the last completed setup step visible across automatic retries.
  const progress = new Map();
  function stalled() {
    const steps = [...progress.values()];
    if (steps.includes("network"))
      return servers.length
        ? "Relay connection failed"
        : "Direct connection failed";
    if (steps.includes("invalid")) return "Voice setup rejected";
    if (steps.includes("answer")) return "Waiting for voice answer";
    return "Waiting for voice invite";
  }
  function refresh() {
    const now = performance.now();
    let incoming = false,
      packets = false;
    for (const l of links.values()) {
      if (!l.level) continue;
      checkReception(l, now);
      incoming ||= now - l.received < 500 || sample(l);
      packets ||= now - l.lastPacket < 1200;
    }
    const talking = sample(input);
    button.classList.toggle("speaking", talking);
    const connected = Array.from(links.values()).filter(
      (l) => l.level > 0 && l.pc.connectionState === "connected",
    ).length;
    const state = !nearby
      ? "No one in range"
      : connected
        ? connected +
          " linked · " +
          (incoming ? "Receiving voice" : packets ? "Quiet" : "No audio yet")
        : performance.now() - waitingSince > 10000
          ? stalled()
          : "Connecting voice…";
    const label =
      (track ? (talking ? "Mic picking up · " : "Mic quiet · ") : "") + state;
    if (info.textContent !== label) info.textContent = label;
  }
  function play(l) {
    l.audio.play().then(
      () => {
        l.blocked = false;
        status();
      },
      () => {
        l.blocked = true;
        status();
      },
    );
  }
  function resumePlayback() {
    if (!ctx || ctx.state === "closed") return;
    if (ctx.state !== "running") ctx.resume().then(status, status);
    for (const l of links.values()) if (l.audio?.paused || l.blocked) play(l);
  }
  listen.onclick = resumePlayback;
  window.addEventListener("pointerup", resumePlayback);
  window.addEventListener("keydown", resumePlayback);
  let ctx,
    track,
    pending = false,
    generation = 0,
    failed = false;
  const supported = !!(
    window.RTCPeerConnection &&
    window.AudioContext &&
    navigator.mediaDevices?.getUserMedia
  );
  function status() {
    listen.hidden =
      button.hidden ||
      !ctx ||
      (ctx.state === "running" &&
        !Array.from(links.values()).some((l) => l.blocked)) ||
      ctx.state === "closed";
    button.textContent = !supported
      ? "Voice unavailable"
      : pending
        ? "Cancel mic request"
        : track
          ? "● Mic on · V"
          : failed
            ? "Retry mic · V"
            : "Mic off · V";
    button.setAttribute("aria-pressed", String(!!track));
    button.title = "Nearby voice · full up to 2 m, silent beyond 9 m";
  }
  function mute() {
    generation++;
    pending = false;
    input?.source.disconnect();
    input = null;
    button.classList.remove("speaking");
    track?.stop();
    track = null;
    for (const l of links.values()) syncMic(l, null, drop);
    status();
  }
  async function toggle() {
    if (!ctx) return;
    if (track || pending) return mute();
    resumePlayback();
    return requestMic();
  }
  async function requestMic() {
    if (!ctx || pending || track) return;
    const attempt = ++generation;
    pending = true;
    status();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      const mic = stream.getAudioTracks()[0];
      if (attempt !== generation || document.hidden) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const meter = ctx.createAnalyser();
      meter.fftSize = 2048;
      const source = ctx.createMediaStreamSource(stream);
      // Measure input locally without routing the player's own mic to the speakers.
      source.connect(meter);
      input = {
        source,
        meter,
        bytes: new Float32Array(meter.fftSize),
        lastSignal: -Infinity,
      };
      track = mic;
      resumePlayback();
      mic.onended = mute;
      failed = false;
      for (const l of links.values()) syncMic(l, track, drop);
    } catch {
      if (attempt === generation) failed = true;
    } finally {
      if (attempt === generation) {
        pending = false;
        status();
      }
    }
  }
  button.onclick = toggle;
  window.addEventListener("keydown", (e) => {
    if (
      !button.hidden &&
      !e.repeat &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      e.key.toLowerCase() === "v" &&
      !e.target.matches("input,textarea,select,[contenteditable]")
    )
      toggle();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) mute();
  });
  function drop(l) {
    if (links.get(l.id) !== l) return;
    links.delete(l.id);
    outbox.delete(l.id);
    // Only the original caller makes offers. The answering peer can request
    // a fresh one, scoped to this call so a delayed restart can't kill a new link.
    if (l.answering)
      outbox.set(l.id, { to: l.id, type: "restart", sdp: "", nonce: l.nonce });
    l.pc.close();
    l.source?.disconnect();
    l.gain.disconnect();
    if (l.audio) {
      l.audio.pause();
      l.audio.srcObject = null;
      l.audio.remove();
    }
    status();
  }
  function reset() {
    progress.clear();
    nearby = 0;
    waitingSince = 0;
    for (const l of links.values()) drop(l);
    outbox.clear();
    mute();
  }
  let servers = [];
  function stop() {
    servers = [];
    reset();
    clearInterval(monitor);
    info.hidden = true;
    ctx?.close();
    ctx = null;
    button.hidden = true;
    listen.hidden = true;
    failed = false;
  }
  function start() {
    button.hidden = false;
    button.disabled = !supported;
    if (supported) {
      try {
        ctx = new AudioContext();
        info.hidden = false;
        refresh();
        monitor = setInterval(refresh, 80);
        ctx.onstatechange = status;
        ctx.resume().catch(status);
      } catch {
        button.disabled = true;
      }
    }
    status();
  }
  function connect(id, nonce, answering = false) {
    const pc = new RTCPeerConnection({
      iceServers: servers.length
        ? servers
        : [
            {
              urls: [
                "stun:stun.l.google.com:19302",
                "stun:stun.cloudflare.com:3478",
              ],
            },
          ],
    });
    const tx = answering
        ? null
        : pc.addTransceiver("audio", { direction: "sendrecv" }),
      video = answering ? null : pc.addTransceiver("video", { direction: "sendrecv" }),
      tab = answering ? null : pc.addTransceiver("audio", { direction: "sendrecv" }),
      gain = ctx.createGain(),
      meter = ctx.createAnalyser();
    meter.fftSize = 2048;
    gain.gain.value = 0;
    gain.connect(meter);
    const l = {
      id,
      nonce,
      answering,
      pc,
      tx,
      video,
      tab,
      gain,
      meter,
      bytes: new Float32Array(meter.fftSize),
      lastSignal: -Infinity,
      created: performance.now(),
    };
    links.set(id, l);
    pc.ontrack = (e) => {
      if (links.get(id) !== l) return;
      if (e.track.kind === "video") {
        l.incoming = e.track;
        return;
      }
      // On the answering side ontrack can fire before setRemoteDescription
      // resolves. Identify the mic from the negotiated transceiver order.
      const mic = pc.getTransceivers().find((t) => t.receiver.track.kind === "audio");
      if (e.transceiver !== mic) {
        l.tabAudio = e.track;
        return;
      }
      const stream = new MediaStream([e.track]);
      l.audio = new Audio();
      l.audio.autoplay = true;
      l.audio.playsInline = true;
      l.audio.hidden = true;
      // Prefer native WebRTC playout. Where volume is read-only, use Web Audio
      // instead so the distance curve still applies and we never play twice.
      try {
        l.audio.volume = 0.5;
        l.native = l.audio.volume === 0.5;
      } catch {
        l.native = false;
      }
      l.audio.muted = !l.native;
      if (l.native) l.audio.volume = l.level ?? 0;
      else meter.connect(ctx.destination);
      document.body.append(l.audio);
      l.audio.srcObject = stream;
      play(l);
      l.source = ctx.createMediaStreamSource(stream);
      l.source.connect(gain);
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "disconnected")
        l.disconnected = performance.now();
      if (pc.connectionState === "connected") {
        l.disconnected = 0;
        progress.delete(id);
      }
      if (["failed", "closed"].includes(pc.connectionState)) drop(l);
    };
    return l;
  }
  async function describe(l, offer) {
    const { pc, id, nonce } = l;
    try {
      if (offer) {
        await pc.setRemoteDescription({ type: "offer", sdp: offer });
        if (links.get(id) !== l) return;
        // A remote offer creates its own transceiver. Reuse it for the return audio.
        [l.tx, l.tab] = pc.getTransceivers().filter((t) => t.receiver.track.kind === "audio");
        if (l.tab) l.tab.direction = "sendrecv";
        l.tx.direction = "sendrecv";
        l.video = pc.getTransceivers().find((t) => t.receiver.track.kind === "video");
        if (l.video) l.video.direction = "sendrecv";
        await syncMic(l, track, drop);
      }
      await pc.setLocalDescription(
        offer ? await pc.createAnswer() : await pc.createOffer(),
      );
      // Send one complete description rather than polling Redis per ICE candidate.
      if (pc.iceGatheringState !== "complete")
        await new Promise((resolve) => {
          const timer = setTimeout(resolve, 1800);
          pc.onicegatheringstatechange = () => {
            if (pc.iceGatheringState === "complete") {
              clearTimeout(timer);
              resolve();
            }
          };
        });
      // Resend the complete description as late candidates arrive. Redis keeps
      // the newest message per pair, so a delayed poll still sees every address.
      const publish = () => {
        if (links.get(id) !== l || pc.connectionState === "connected") return;
        if (offer) progress.set(id, "network");
        else if (!progress.has(id)) progress.set(id, "answer");
        l.retryAt = performance.now() + 1800;
        outbox.set(id, {
          to: id,
          type: pc.localDescription.type,
          sdp: pc.localDescription.sdp,
          nonce,
        });
      };
      pc.onicecandidate = publish;
      publish();
    } catch {
      if (links.get(id) === l) progress.set(id, "invalid");
      drop(l);
    }
  }
  function update(self, players, messages, pos, presenter, deaf = false) {
    if (!ctx) return;
    // Keep nearby calls negotiated. Zero gain also detaches the local mic,
    // without changing the user's mute preference when the airlock opens.
    const levels = peerLevels(self, players, pos, presenter, deaf);
    const count = [...levels.values()].filter((level) => level > 0).length;
    if (!nearby && count) waitingSince = performance.now();
    nearby = count;
    for (const id of progress.keys()) if (!levels.has(id)) progress.delete(id);
    for (const id of outbox.keys()) if (!levels.has(id)) outbox.delete(id);
    for (const l of links.values())
      if (
        !levels.has(l.id) ||
        (l.pc.connectionState !== "connected" &&
          performance.now() - (l.disconnected || l.created) >
            (l.disconnected ? 3000 : 15000))
      )
        drop(l);
    for (const { from, type, sdp, nonce } of messages) {
      if (!levels.has(from)) continue;
      const l = links.get(from);
      if (type === "restart") {
        if (self < from && l?.nonce === nonce) drop(l);
        continue;
      }
      if (l?.nonce === nonce && l.pc.remoteDescription?.type === type) {
        // A later copy may contain server-reflexive candidates missing at first.
        for (const line of sdp.split(/\r?\n/)) {
          if (
            !line.startsWith("a=candidate:") ||
            l.pc.remoteDescription.sdp.includes(line)
          )
            continue;
          l.pc
            .addIceCandidate({ candidate: line.slice(2), sdpMLineIndex: 0 })
            .catch(() => {});
        }
        continue;
      }
      if (type === "offer" && from < self && l?.nonce !== nonce) {
        if (l) drop(l);
        outbox.delete(from);
        describe(connect(from, nonce, true), sdp);
      } else if (
        type === "answer" &&
        from > self &&
        l?.nonce === nonce &&
        l.pc.signalingState === "have-local-offer"
      )
        l.pc
          .setRemoteDescription({ type, sdp })
          .then(() => {
            if (links.get(from) === l && l.pc.connectionState !== "connected")
              progress.set(from, "network");
          })
          .catch(() => {
            if (links.get(from) === l) progress.set(from, "invalid");
            drop(l);
          });
    }
    for (const [id, level] of levels) {
      let l = links.get(id);
      if (!l && self < id) {
        l = connect(id, crypto.randomUUID().replaceAll("-", "").slice(0, 16));
        describe(l);
      }
      if (l) {
        // Lost polls can consume an offer or answer before the peer receives it.
        if (
          l.retryAt &&
          performance.now() >= l.retryAt &&
          l.pc.connectionState !== "connected" &&
          !outbox.has(id)
        ) {
          const local = l.pc.localDescription;
          if (local)
            outbox.set(id, {
              to: id,
              nonce: l.nonce,
              type: local.type,
              sdp: local.sdp,
            });
          l.retryAt = performance.now() + 2000;
        }
        l.level = level;
        syncMic(l, track, drop);
        if (deaf) l.gain.gain.setValueAtTime(0, ctx.currentTime);
        else l.gain.gain.setTargetAtTime(l.level, ctx.currentTime, 0.06);
        if (l.native) l.audio.volume = l.level;
      }
    }
  }
  return {
    start,
    configure(list) {
      servers = Array.isArray(list) ? list : [];
    },
    requestPermission: requestMic,
    stop,
    reset,
    update,
    packet() {
      const signal = outbox.values().next().value;
      if (signal) outbox.delete(signal.to);
      return { voice: !!ctx, signal };
    },
    shareMedia(source, viewers) {
      const video = source?.getVideoTracks()[0];
      const audio = source?.getAudioTracks().find((t) => t.readyState === "live");
      let connected = 0;
      for (const l of links.values()) {
        const allowed = video?.readyState === "live" && viewers.has(l.id);
        if (allowed && l.video?.sender.track === video && l.pc.connectionState === "connected") connected++;
        for (const [field, media] of [["video", video], ["tab", audio]]) {
          const sender = l[field]?.sender;
          const next = allowed && media ? media : null;
          const key = field + "Sent";
          if (!sender || (l[key] ?? null) === next) continue;
          l[key] = next;
          sender.replaceTrack(next).catch(() => drop(l));
        }
      }
      return connected;
    },
    screenFrom(id) {
      const link = links.get(id);
      const live = (t) => t?.readyState === "live" && !t.muted;
      if (!live(link?.incoming)) return null;
      return [link.incoming, ...(live(link.tabAudio) ? [link.tabAudio] : [])];
    },
    speaking(id) {
      const l = links.get(id);
      return (
        !!l &&
        (sample(l) || (l.level > 0.01 && performance.now() - l.received < 450))
      );
    },
  };
}
