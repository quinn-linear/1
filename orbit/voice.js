import { voiceGain } from "./distance.js";

// A single audio transceiver per nearby player. Muting doesn't need renegotiation.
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
  document.body.append(button, listen);
  function resumePlayback() {
    if (!ctx || ctx.state === "closed") return;
    if (ctx.state !== "running") ctx.resume().then(status, status);
    for (const l of links.values())
      if (l.audio?.paused) l.audio.play().catch(() => {});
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
      ctx.state === "running" ||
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
    track?.stop();
    track = null;
    for (const l of links.values())
      l.tx?.sender.replaceTrack(null).catch(() => drop(l));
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
      track = mic;
      mic.onended = mute;
      failed = false;
      for (const l of links.values())
        l.tx?.sender.replaceTrack(track).catch(() => drop(l));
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
    l.pc.close();
    l.source?.disconnect();
    l.gain.disconnect();
    l.audio?.pause();
  }
  function reset() {
    for (const l of links.values()) drop(l);
    outbox.clear();
    mute();
  }
  function stop() {
    reset();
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
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });
    const tx = answering
        ? null
        : pc.addTransceiver("audio", { direction: "sendrecv" }),
      gain = ctx.createGain(),
      meter = ctx.createAnalyser();
    meter.fftSize = 2048;
    gain.gain.value = 0;
    gain.connect(meter).connect(ctx.destination);
    const l = {
      id,
      nonce,
      pc,
      tx,
      gain,
      meter,
      bytes: new Uint8Array(meter.fftSize),
      lastSignal: -Infinity,
      created: performance.now(),
    };
    links.set(id, l);
    if (track && tx) tx.sender.replaceTrack(track).catch(() => drop(l));
    pc.ontrack = (e) => {
      if (links.get(id) !== l) return;
      const stream = new MediaStream([e.track]);
      l.audio = new Audio();
      l.audio.muted = true;
      l.audio.srcObject = stream;
      l.audio.play().catch(() => {});
      l.source = ctx.createMediaStreamSource(stream);
      l.source.connect(gain);
    };
    pc.onconnectionstatechange = () => {
      if (["failed", "closed"].includes(pc.connectionState)) drop(l);
    };
    return l;
  }
  async function describe(l, offer) {
    const { pc, id, nonce } = l;
    try {
      if (offer) {
        await pc.setRemoteDescription({ type: "offer", sdp: offer });
        // A remote offer creates its own transceiver. Reuse it for the return audio.
        l.tx = pc
          .getTransceivers()
          .find((t) => t.receiver.track.kind === "audio");
        l.tx.direction = "sendrecv";
        if (track) await l.tx.sender.replaceTrack(track);
      }
      await pc.setLocalDescription();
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
      if (links.get(id) === l)
        outbox.set(id, {
          to: id,
          type: pc.localDescription.type,
          sdp: pc.localDescription.sdp,
          nonce,
        });
    } catch {
      drop(l);
    }
  }
  function update(self, players, messages, pos) {
    if (!ctx) return;
    const near = new Map();
    for (const p of players) {
      const distance = Math.hypot(pos.x - p.x, pos.y - p.y, pos.z - p.z);
      if (p.voice && distance < 9) near.set(p.peer, distance);
    }
    for (const l of links.values())
      if (
        !near.has(l.id) ||
        (l.pc.connectionState !== "connected" &&
          performance.now() - l.created > 15000)
      )
        drop(l);
    for (const { from, type, sdp, nonce } of messages) {
      if (!near.has(from)) continue;
      const l = links.get(from);
      if (type === "offer" && from < self && l?.nonce !== nonce) {
        if (l) drop(l);
        describe(connect(from, nonce, true), sdp);
      } else if (
        type === "answer" &&
        from > self &&
        l?.nonce === nonce &&
        l.pc.signalingState === "have-local-offer"
      )
        l.pc.setRemoteDescription({ type, sdp }).catch(() => drop(l));
    }
    for (const [id, distance] of near) {
      let l = links.get(id);
      if (!l && self < id) {
        l = connect(id, crypto.randomUUID().replaceAll("-", "").slice(0, 16));
        describe(l);
      }
      if (l)
        l.gain.gain.setTargetAtTime(voiceGain(distance), ctx.currentTime, 0.06);
    }
  }
  return {
    start,
    requestPermission: requestMic,
    stop,
    reset,
    update,
    packet() {
      const signal = outbox.values().next().value;
      if (signal) outbox.delete(signal.to);
      return { voice: !!ctx, signal };
    },
    speaking(id) {
      const l = links.get(id);
      if (!l?.source || ctx?.state !== "running") return false;
      l.meter.getByteTimeDomainData(l.bytes);
      let energy = 0;
      for (const n of l.bytes) energy += (n - 128) ** 2;
      const now = performance.now();
      if (energy / l.bytes.length > 1.5) l.lastSignal = now;
      return now - l.lastSignal < 240;
    },
  };
}
