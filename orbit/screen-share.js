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
  let privateTest = false, muted = false, blocked = false, failed = false;
  const approved = new Set();
  const stopButton = document.createElement("button");
  stopButton.id = "endShare";
  stopButton.hidden = true;
  document.body.append(stopButton);

  function play(video) {
    // Never feed a presenter's own capture back through their speakers.
    video.muted = !!capture || muted;
    blocked = false;
    failed = false;
    video.play().catch(() => {
      if (video !== preview) return;
      if (video.muted) {
        failed = true;
        return;
      }
      blocked = true;
      video.muted = true;
      video.play().catch(() => {
        if (video === preview) failed = true;
      });
    });
  }
  function show(tracks) {
    const current = preview?.srcObject?.getTracks();
    if (tracks && current?.length === tracks.length && tracks.every((t) => current.includes(t))) return;
    if (preview) {
      preview.pause();
      preview.srcObject = null;
      preview.remove();
      preview = null;
      blocked = failed = false;
      screen.display(false);
    }
    if (!tracks) return;
    preview = document.createElement("video");
    preview.playsInline = true;
    preview.muted = !!capture || muted;
    preview.srcObject = new MediaStream(tracks);
    screen.surface.replaceChildren(preview);
    screen.display(true, preview);
    play(preview);
  }
  function stop() {
    pending++;
    capture?.getTracks().forEach((t) => t.stop());
    capture = null;
    if (approved.size) crew.shareMedia(null, approved);
    approved.clear();
    privateTest = false;
    stopButton.hidden = true;
    show(null);
  }
  stopButton.onclick = stop;
  addEventListener("keydown", (event) => {
    if (capture && event.code === "KeyX" && !event.repeat) stop();
  });
  addEventListener("pagehide", stop);

  async function pick(viewers, revision, leave, hint, audio) {
    const attempt = ++pending;
    const test = viewers.length === 0;
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 12, max: 20 }, width: { ideal: 1600 } },
        audio: audio ? { suppressLocalAudioPlayback: false } : false,
        systemAudio: "exclude", windowAudio: "exclude",
        selfBrowserSurface: "exclude", surfaceSwitching: "exclude",
      });
      const current = audience(pos, crew.builders);
      const recipients = current.filter((p) => viewers.some((v) => v.peer === p.peer));
      if (attempt !== pending || !inTheatre(pos) || !hint.isConnected ||
          hint.closest("dialog")?.open === false || owner ||
          (!test && (!crew.online || !recipients.length))) {
        stream.getTracks().forEach((t) => t.stop());
        hint.textContent = "Sharing canceled. Check who is still in the cinema.";
        return;
      }
      capture = stream;
      const video = stream.getVideoTracks()[0];
      if (video?.readyState !== "live") return stop();
      video.contentHint = "detail";
      video.onended = () => { if (stream === capture) stop(); };
      privateTest = test;
      // The presenter can see their own selection immediately. Only publish
      // after the room confirms ownership and rechecks the audience below.
      show([video]);
      stopButton.hidden = false;
      if (test) {
        // No room command or peer tracks, even if other people arrive later.
        stopButton.textContent = "Private preview · Stop (X)";
      } else {
        for (const p of recipients) approved.add(p.peer);
        stopButton.textContent = "Starting share · Stop (X)";
        crew.screen({ action: "share", revision });
      }
      leave();
    } catch (error) {
      if (attempt === pending) {
        stop();
        hint.textContent = error.name === "NotAllowedError" ? "Nothing shared." : "Screen sharing unavailable.";
      }
    }
  }
  function confirm(showMenu, panel, leave, revision) {
    const viewers = crew.online ? audience(pos, crew.builders) : [];
    const actions = [];
    const supported = navigator.mediaDevices?.getDisplayMedia;
    const choose = (people, audio) => () => pick(people, revision, leave, panel.querySelector("#hint"), audio);
    if (supported && viewers.length) {
      actions.push(["Share with tab audio…", choose(viewers, true)],
        ["Share video only…", choose(viewers, false)]);
    }
    if (supported) actions.push(["Preview privately…", choose([], false)]);
    showMenu("Screen 01", viewers.length ? "Share your screen" : "Private preview",
      !supported ? "Use a supported desktop browser over HTTPS." :
      !viewers.length ? "Test a tab or window on this screen. Only you can see it, even if someone joins. Press X to stop." :
      "Verify the viewers below. Names are self-chosen. For sound, select a tab and enable tab audio in the browser picker. Hide private data and notifications. Private previews stay on this device. Press X to stop.", actions);
    if (viewers.length) {
      const list = document.createElement("p");
      list.textContent = viewers.map((p) => p.name + " (seat " + p.slot + ")").join(" · ");
      panel.querySelector("section").before(list);
    }
  }
  // Re-check the exact participant and capture when the presenter clicks.
  // A menu can stay open across several room snapshots or a stopped share.
  function invites() {
    if (!capture || !crew.online || (!privateTest && owner !== crew.self)) return [];
    return audience(pos, crew.builders)
      .filter((p) => !approved.has(p.peer))
      .map(({ peer, name, slot }) => ({ peer, name, slot, attempt: pending }));
  }
  function allow(viewer, revision) {
    if (!invites().some((p) => p.peer === viewer.peer && p.slot === viewer.slot &&
        p.name === viewer.name && p.attempt === viewer.attempt)) return false;
    approved.add(viewer.peer);
    if (privateTest) {
      // Keep the local video running. update() waits for ownership before
      // publishing the already-selected video to this viewer only.
      privateTest = false;
      stopButton.textContent = "Starting share · Stop (X)";
      crew.screen({ action: "share", revision });
    }
    return true;
  }
  return {
    confirm, stop, allow,
    get invites() { return invites(); },
    get hasTabAudio() { return !!capture?.getAudioTracks().some((t) => t.readyState === "live"); },
    get active() { return !!capture; },
    get privateTest() { return privateTest; },
    get visible() { return !!preview; },
    get failed() { return failed; },
    retry() { if (preview) play(preview); },
    get audio() { return !capture && !!preview?.srcObject?.getAudioTracks().length; },
    get muted() { return muted || blocked; },
    toggleAudio() {
      if (!preview || capture) return;
      muted = !(muted || blocked);
      play(preview);
    },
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
      if (privateTest || (capture && !owner)) return;
      if (capture && owner === crew.self) {
        const peers = audience(pos, crew.builders);
        for (const id of approved) if (!peers.some((p) => p.peer === id)) approved.delete(id);
        if (!approved.size) {
          crew.shareMedia(null, approved);
          return stop();
        }
        const connected = crew.shareMedia(capture, approved);
        const audio = capture.getAudioTracks().some((t) => t.readyState === "live");
        stopButton.textContent = connected
          ? `${audio ? "Tab audio" : "Video only"} · ${connected}/${approved.size} linked · Stop (X)`
          : "Connecting share · Stop (X)";
        show(capture.getVideoTracks());
      } else if (owner && owner !== crew.self) {
        show(crew.screenFrom(owner));
      } else show(null);
    },
  };
}
