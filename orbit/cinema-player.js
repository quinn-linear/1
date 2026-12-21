import films from "./films.json" with { type: "json" };
import { inTheatre, screenShare } from "./screen-share.js";

let api;
function youtube() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!api) api = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    script.onerror = () => {
      api = null;
      script.remove();
      reject(new Error("YouTube unavailable"));
    };
    document.head.append(script);
  });
  return api;
}

export function cinemaPlayer(screen, crew, pos) {
  let state = { revision: 0 }, skew = 0, showing, player, local;
  let muted = false, blocked = false, ready = false, problem = "", checkAt = 0;
  const inside = () => inTheatre(pos);
  const share = screenShare(crew, pos, screen);
  const now = () => performance.now() + skew;
  const seconds = () => Math.max(0, (state.offset + (state.start == null ? 0 : now() - state.start)) / 1000);

  function clear() {
    showing = undefined;
    ready = false;
    blocked = false;
    problem = "";
    player?.destroy();
    player = null;
    if (local) {
      local.pause();
      URL.revokeObjectURL(local.src);
      local = null;
    }
    screen.surface.replaceChildren();
    screen.display(false);
  }
  function reset() {
    share.stop();
    share.sync(null);
    clear();
    state = { revision: 0 };
    skew = 0;
  }
  function command(action, index) {
    if (crew.online) {
      crew.screen({ action, index, revision: state.revision });
      return;
    }
    if (action === "stop") return reset();
    if (action === "play") {
      clear();
      state = { index, start: now(), offset: 0 };
    } else if (action === "pause") {
      state.offset = seconds() * 1000;
      state.start = null;
    } else state.start = now();
    checkAt = 0;
  }
  function follow() {
    if (!ready || !player) return;
    const paused = state.start == null;
    const time = seconds();
    const status = player.getPlayerState();
    if (status === 3) return; // Don't restart a buffering stream on every pulse.
    if (Math.abs(player.getCurrentTime() - time) > 1.25)
      player.seekTo(time, true);
    if (paused && status !== 2) player.pauseVideo();
    if (!paused && status !== 1) player.playVideo();
  }
  async function stream(index) {
    const mount = document.createElement("div");
    screen.surface.replaceChildren(mount);
    showing = index;
    const [title, videoId] = films[index];
    try {
      const YT = await youtube();
      if (!mount.isConnected) return;
      player = new YT.Player(mount, {
        host: "https://www.youtube-nocookie.com",
        width: 1280, height: 720, videoId,
        playerVars: { playsinline: 1, controls: 0, disablekb: 1, origin: location.origin,
          start: Math.floor(seconds()) },
        events: {
          onReady({ target }) {
            if (player !== target) return;
            target.getIframe().title = title;
            if (muted) target.mute();
            else target.unMute();
            ready = true;
            follow();
            screen.display(true);
          },
          onStateChange({ target, data }) {
            if (target === player && data === 0 && state.start != null) command("stop");
          },
          onAutoplayBlocked({ target }) {
            if (target !== player) return;
            if (!muted && !blocked) {
              // Some browsers allow autoplay only without sound. Stay on the
              // room clock and offer a user-initiated unmute on this device.
              blocked = true;
              target.mute();
              if (state.start != null) target.playVideo();
            } else problem = "Press E to join playback";
          },
          onError({ target }) {
            if (target !== player) return;
            ready = false;
            screen.display(false);
            problem = "Film unavailable · Choose another";
          },
        },
      });
    } catch {
      if (mount.isConnected) problem = "YouTube unavailable · Retry";
    }
  }
  function filePicker(leave) {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "video/*";
    input.onchange = () => {
      const file = input.files[0];
      if (!file || !inside() || crew.online) return;
      reset();
      const video = document.createElement("video");
      local = video;
      video.playsInline = true;
      video.src = URL.createObjectURL(file);
      video.onended = () => { if (local === video) reset(); };
      video.onerror = () => {
        if (local === video) problem = "Cannot play this file";
      };
      screen.surface.append(video);
      screen.display(true);
      video.play().catch(() => {});
      leave();
    };
    input.click();
  }
  function menu(show, panel, leave, joinRoom) {
    const revision = state.revision;
    const actions = [];
    const shared = crew.online ? " for everyone" : "";
    const add = (label, fn) => actions.push([label, () => {
      // A different viewer may have changed the programme while this menu was open.
      if (revision !== state.revision) return menu(show, panel, leave, joinRoom);
      fn();
      leave();
    }]);
    if (state.owner || share.active) {
      if (share.failed) add("Retry screen playback", share.retry);
      if (share.active) {
        const viewers = share.invites;
        const media = share.hasTabAudio ? "screen and tab audio" : "screen";
        for (const viewer of viewers) {
          actions.push([`Share with ${viewer.name} · Seat ${viewer.slot}`, () => {
            if (revision !== state.revision || !share.allow(viewer, revision)) {
              menu(show, panel, leave, joinRoom);
              panel.querySelector("#hint").textContent = "The audience changed. Check the current viewers.";
              return;
            }
            leave();
          }]);
        }
        if (!crew.online && joinRoom) actions.push(["Join multiplayer…", joinRoom]);
        if (crew.online) actions.push(["Refresh viewers", () => menu(show, panel, leave, joinRoom)]);
        actions.push([share.privateTest ? "Stop preview" : "Stop sharing", () => { share.stop(); leave(); }]);
        const instructions = viewers.length
          ? `Choose who can see your ${media}. Verify the name and seat first. Names are self-chosen.`
          : crew.online
            ? "Have your teammate open Map → Cinema on the same multiplayer link, stand within 9 m, then refresh viewers."
            : joinRoom
              ? "Join multiplayer to invite someone without ending your preview."
              : "Use the same hosted multiplayer link on both devices to share.";
        show("Screen 01", share.privateTest ? "Private preview" : "Sharing your screen",
          (share.privateTest ? "Only you can see this preview. " : "") + instructions, actions);
      } else {
        if (share.audio) add(share.muted ? "Listen on this device" : "Mute on this device", share.toggleAudio);
        actions.push(["Return to cinema", leave]);
        show("Screen 01  /  Live", "Live screen share",
          share.visible ? "Use your mic to talk with the presenter." : "Stand within 9 m and ask the presenter to press E and choose your name.", actions);
      }
      return;
    }
    if (!local && !films[state.index])
      actions.push([crew.online ? "Share a tab or window…" : "Preview a tab or window…", () => {
        if (state.revision !== revision) return menu(show, panel, leave, joinRoom);
        share.confirm(show, panel, leave, revision);
      }]);
    if (local) {
      const video = local;
      add(video.paused ? "Resume" : "Pause", () => video.paused ? video.play().catch(() => {}) : video.pause());
      add(video.muted ? "Unmute" : "Mute", () => { video.muted = !video.muted; });
      add("Stop", reset);
    } else if (films[state.index]) {
      if (ready) add(muted || blocked ? "Listen on this device" : "Mute on this device", () => {
        if (!player || !ready) return;
        muted = !(muted || blocked);
        blocked = false;
        if (muted) player.mute();
        else player.unMute();
        problem = "";
        follow();
      });
      if (problem) add("Retry on this device", () => {
        if (ready) {
          problem = "";
          follow();
        } else clear();
      });
      const paused = state.start == null;
      add((paused ? "Resume" : "Pause") + shared, () => command(paused ? "resume" : "pause"));
      add("Stop" + shared, () => command("stop"));
    }
    if (location.protocol !== "file:") {
      films.forEach(([name], i) => add("▶  " + name, () => command("play", i)));
    }
    if (!crew.online) actions.push(["Play a local video…", () => filePicker(leave)]);
    show("Screen 01  /  Orbit Cinema", films[state.index]?.[0] ?? "Now showing",
      location.protocol === "file:" ? "Use a local video, or run python3 launch.py to stream YouTube films." :
      crew.online ? "Choose, pause or stop a film for everyone. Sound is personal." :
      "Streaming requires internet. Local videos stay on your device.", actions);
    panel.className = "films";
  }
  reset();
  return {
    menu, reset,
    get presenting() { return share.active && !share.privateTest; },
    updateShare: share.update,
    sync(film, ms, command) {
      share.sync(film?.owner, command);
      skew = ms - performance.now();
      if (!film || film.revision === state.revision) return;
      // An acknowledgement must not detach the presenter's playing video.
      if ((film.index !== state.index || film.owner !== state.owner) &&
          !(share.active && film.owner === crew.self)) {
        share.stop();
        clear();
      }
      state = film;
      if (ready) follow();
      checkAt = performance.now() + 1000;
    },
    get hint() {
      if (share.failed) return "Retry screen playback";
      if (share.active && share.invites.length) return "Add a viewer";
      if (share.privateTest) return "Private preview · X to stop";
      if (share.active) return "Sharing · X to stop";
      if (share.audio && share.muted) return "Listen · Screen share";
      if (state.owner) return share.visible ? "Live screen share" : "Waiting for presenter";
      if (problem) return problem;
      if (local) return "Film controls";
      if (!films[state.index]) return "Now showing";
      if (!ready) return "Loading film…";
      if (state.start == null) return "Film paused · Controls";
      return muted || blocked ? "Listen · Film controls" : "Film controls";
    },
    frame() {
      if (!inside()) {
        if (share.active || share.visible) share.stop();
        if (showing != null || local) {
          if (crew.online) clear();
          else reset();
        }
        return;
      }
      if (films[state.index] && showing !== state.index) stream(state.index);
      if (ready || local || share.visible) screen.project();
      if (ready && performance.now() >= checkAt) {
        checkAt = performance.now() + 1000;
        follow();
      }
    },
  };
}
