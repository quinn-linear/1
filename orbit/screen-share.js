export function inTheatre({ x, z }) {
  return x < -21 && x > -39 && z > -21 && z < -7;
}

// Screen and tab audio follow room membership, not microphone distance.
export function audience(pos, peers) {
  if (!inTheatre(pos)) return [];
  return peers.filter((p) => p.voice && inTheatre(p));
}

export function screenShare(crew, pos, screen) {
  let capture, preview, owner, pending = 0;
  let privateTest = false, muted = false, blocked = false, failed = false;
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
    if (!privateTest && owner === crew.self) crew.shareMedia(null, new Set());
    privateTest = false;
    stopButton.hidden = true;
    show(null);
  }
  stopButton.onclick = stop;
  addEventListener("keydown", (event) => {
    if (capture && event.code === "KeyX" && !event.repeat) stop();
  });
  addEventListener("pagehide", stop);

  async function pick(test, revision, leave, hint, audio) {
    const attempt = ++pending;
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 12, max: 20 }, width: { ideal: 1600 } },
        audio: audio ? { suppressLocalAudioPlayback: false } : false,
        systemAudio: "exclude", windowAudio: "exclude",
        selfBrowserSurface: "exclude", surfaceSwitching: "exclude",
      });
      if (attempt !== pending || !inTheatre(pos) || !hint.isConnected ||
          hint.closest("dialog")?.open === false || owner ||
          (!test && !crew.online)) {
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
        publish(revision);
      }
      leave();
    } catch (error) {
      if (attempt === pending) {
        stop();
        hint.textContent = error.name === "NotAllowedError" ? "Nothing shared." : "Screen sharing unavailable.";
      }
    }
  }
  function publish(revision) {
    if (!capture || !crew.online || !inTheatre(pos) || owner) return;
    privateTest = false;
    stopButton.textContent = "Starting cinema share · Stop (X)";
    crew.screen({ action: "share", revision });
  }
  function confirm(showMenu, panel, leave, revision) {
    const actions = [];
    const supported = navigator.mediaDevices?.getDisplayMedia;
    const choose = (test, audio) => () => pick(test, revision, leave, panel.querySelector("#hint"), audio);
    if (supported && crew.online) {
      actions.push(["Share with tab audio…", choose(false, true)],
        ["Share video only…", choose(false, false)]);
    }
    if (supported) actions.push(["Preview privately…", choose(true, false)]);
    showMenu("Screen 01", crew.online ? "Share with the cinema" : "Private preview",
      !supported ? "Use a supported desktop browser over HTTPS." :
      !crew.online ? "Only you can see this preview. Join multiplayer to share it with the cinema. Press X to stop." :
      "Everyone in the cinema, including anyone who enters later, can watch until you stop or leave. Hide private data and notifications. For sound, enable tab audio in the browser picker. Preview privately stays on this device.", actions);
  }
  return {
    confirm, stop, publish,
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
        const viewers = new Set(audience(pos, crew.builders).map((p) => p.peer));
        const connected = crew.shareMedia(capture, viewers);
        const audio = capture.getAudioTracks().some((t) => t.readyState === "live");
        const count = viewers.size ? `${connected}/${viewers.size} linked` : "Waiting for viewers";
        stopButton.textContent = `Live · ${audio ? "Tab audio" : "Video only"} · ${count} · Stop (X)`;
        show(capture.getVideoTracks());
      } else if (owner && owner !== crew.self) {
        const present = crew.builders.some((p) => p.peer === owner && inTheatre(p));
        show(present ? crew.screenFrom(owner) : null);
      } else show(null);
    },
  };
}
