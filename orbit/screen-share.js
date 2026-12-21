export function inTheatre({ x, z }) {
  return x < -21 && x > -39 && z > -21 && z < -7;
}

// Names are for display only. A new player with the same name or seat never
// inherits permission, even when they arrive while the picker is open.
export function audience(pos, peers) {
  if (!inTheatre(pos)) return [];
  return peers.filter((p) => p.voice && inTheatre(p) &&
    Math.hypot(pos.x - p.x, pos.y - p.y, pos.z - p.z) < 9);
}

export function screenShare(crew, pos, screen) {
  let capture, preview, owner, pending = 0;
  const approved = new Set();
  const stopButton = document.createElement("button");
  stopButton.id = "endShare";
  stopButton.hidden = true;
  document.body.append(stopButton);

  function show(track) {
    if (preview?.srcObject?.getVideoTracks()[0] === track) return;
    if (preview) {
      preview.srcObject = null;
      preview.remove();
      preview = null;
      screen.display(false);
    }
    if (!track) return;
    preview = document.createElement("video");
    preview.playsInline = preview.muted = preview.autoplay = true;
    preview.srcObject = new MediaStream([track]);
    screen.surface.replaceChildren(preview);
    screen.display(true);
  }
  function stop() {
    pending++;
    capture?.stop();
    capture = null;
    approved.clear();
    crew.shareVideo(null, approved);
    stopButton.hidden = true;
    show(null);
  }
  stopButton.onclick = stop;
  addEventListener("keydown", (event) => {
    if (capture && event.code === "KeyX" && !event.repeat) stop();
  });
  addEventListener("pagehide", stop);

  async function pick(viewers, revision, leave, hint) {
    const attempt = ++pending;
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 12, max: 20 }, width: { ideal: 1600 } },
        audio: false, selfBrowserSurface: "exclude", surfaceSwitching: "exclude",
      });
      const current = audience(pos, crew.builders);
      const recipients = current.filter((p) => viewers.some((v) => v.peer === p.peer));
      if (attempt !== pending || !crew.online || !hint.isConnected ||
          hint.closest("dialog")?.open === false || !recipients.length || owner) {
        stream.getTracks().forEach((t) => t.stop());
        hint.textContent = "Sharing canceled. Check who is still in the cinema.";
        return;
      }
      capture = stream.getVideoTracks()[0];
      if (capture.readyState !== "live") return stop();
      capture.contentHint = "detail";
      capture.onended = stop;
      for (const p of recipients) approved.add(p.peer);
      stopButton.hidden = false;
      stopButton.textContent = "Starting share · Stop (X)";
      crew.screen({ action: "share", revision });
      leave();
    } catch (error) {
      if (attempt === pending) {
        stop();
        hint.textContent = error.name === "NotAllowedError" ? "Nothing shared." : "Screen sharing unavailable.";
      }
    }
  }
  function confirm(showMenu, panel, leave, revision) {
    const viewers = audience(pos, crew.builders);
    const actions = [];
    if (viewers.length && navigator.mediaDevices?.getDisplayMedia) {
      actions.push(["Choose a tab or window…", () => pick(viewers, revision, leave, panel.querySelector("#hint"))]);
    }
    showMenu("Screen 01  /  Live", "Share your screen",
      !navigator.mediaDevices?.getDisplayMedia ? "Use a supported desktop browser over HTTPS." :
      !viewers.length ? "Have your teammates join the cinema within 9 m first." :
      "Only the people listed below can watch. Names are self-chosen. Verify your audience, then choose just the tab you need. Hide private data and notifications. No system audio. Press X to stop.", actions);
    const list = document.createElement("p");
    list.textContent = viewers.map((p) => p.name + " (seat " + p.slot + ")").join(" · ");
    panel.querySelector("section").before(list);
  }
  return {
    confirm, stop,
    get active() { return !!capture; },
    get visible() { return !!preview; },
    sync(presenter, command) {
      if (owner === crew.self && presenter !== owner && capture) stop();
      owner = presenter;
      if (capture && (command?.action === "share" || owner) && owner !== crew.self) stop();
    },
    update() {
      if (!inTheatre(pos)) {
        if (capture || preview) stop();
        return;
      }
      if (capture && owner === crew.self) {
        const peers = audience(pos, crew.builders);
        for (const id of approved) if (!peers.some((p) => p.peer === id)) approved.delete(id);
        if (!approved.size) return stop();
        const connected = crew.shareVideo(capture, approved);
        stopButton.textContent = connected
          ? `Sharing · ${connected}/${approved.size} linked · Stop (X)`
          : "Connecting share · Stop (X)";
        show(capture);
      } else if (owner && owner !== crew.self) {
        show(crew.videoFrom(owner));
      } else show(null);
    },
  };
}
