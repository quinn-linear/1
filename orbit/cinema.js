import * as T from "three";
import { placard } from "./displays.js";
import { inCinema } from "./distance.js";
export { inCinema };
export function terrace(x, z) {
  if (!inCinema(x, z)) return 0;
  return (
    Math.max(
      0,
      Math.min(
        6,
        Math.floor((-x - 21) / 0.55) + 1,
        Math.floor((x + 35) / 1.72) + 1,
      ),
    ) * 0.23
  );
}
export function cinema(box, panel, walls, craft) {
  box(-30.5, 0, -14, 19, 0.04, 14, "#101018");
  box(-30.5, 9.7, -14, 19, 0.4, 14, "#090a13");
  box(-40, 4.8, -14, 0.4, 9.6, 14, "#16151e", true);
  box(-21, 7.45, -14, 0.35, 4.3, 14, "#1c1d29");
  for (let s of [-1, 1]) {
    box(-30.5, 4.8, -14 + 7 * s, 19, 9.6, 0.42, "#14141c", true);
    box(-21, 2.75, -14 + 4.75 * s, 0.4, 5.5, 4.5, "#171723", true);
    for (let n = 0; n < 12; n++) {
      let x = -22 - n * 1.48;
      box(x, 4.8, -14 + 6.6 * s, 1.27, 9, 0.22, "#282331");
      box(x, 4.8, -14 + 6.44 * s, 0.05, 7.4, 0.05, "#846399");
      box(x, 9.27, -14 + s * 4, 0.085, 0.055, 4, "#625276");
    }
  }
  panel(
    -20.74,
    5.8,
    -14,
    4.9,
    0.92,
    Math.PI / 2,
    placard("Cinema", "#d3bcff", "01    /    SCREENING ROOM"),
  );
  for (let j = 0; j < 6; j++) {
    let x = -21 - (j + 0.5) * 0.55,
      h = (j + 1) * 0.23;
    box(x, h / 2, -14, 0.55, h, 13.5, "#242031");
    box(x + 0.25, h, -14, 0.048, 0.025, 4.5, "#e9bf82");
  }
  for (let j = 0; j < 6; j++) {
    let x = -35 + (j + 0.5) * 1.72,
      h = (j + 1) * 0.23;
    box(x, h / 2, -14, 1.72, h, 13.45, "#211f2c");
    for (let s of [-1, 1]) {
      box(x - 0.84, h, -14 + s * 0.86, 0.04, 0.025, 1.55, "#ffd297");
      for (let n = 0; n < 4; n++) {
        let z = -14 + s * (2 + n * 1.12) + s * 0.14 * Math.sin(j);
        craft.chair(x, h, z, s);
        walls.push([x - 0.68, x + 0.68, z - 0.65, z + 0.65]);
      }
    }
  }
  const card = document.createElement("canvas");
  card.width = 1920;
  card.height = 1080;
  const c = card.getContext("2d");
  let g = c.createRadialGradient(960, 1180, 35, 960, 1180, 1300);
  g.addColorStop(0, "#f2e9ff");
  g.addColorStop(0.34, "#725ce5");
  g.addColorStop(0.65, "#272052");
  g.addColorStop(1, "#080912");
  c.fillStyle = g;
  c.fillRect(0, 0, 1920, 1080);
  c.strokeStyle = "#b7a9ff55";
  for (let j = 0; j < 40; j++) {
    c.beginPath();
    c.ellipse(960, 1120, 1380 - j * 8, 460 - j * 6, -0.1, 0, Math.PI * 2);
    c.stroke();
  }
  c.fillStyle = "white";
  c.textAlign = "center";
  c.font = "36px monospace";
  c.fillText("L I N E A R     /     S C R E E N   0 1", 960, 240);
  c.font = "550 158px system-ui";
  c.fillText("Orbit Cinema", 960, 465);
  c.font = "48px system-ui";
  c.fillText(
    "01   Intro to Linear       /       02   Karri’s keynote",
    960,
    610,
  );
  let map = new T.CanvasTexture(card);
  map.colorSpace = T.SRGBColorSpace;
  panel(-38.9, 4.82, -14, 12.95, 7.28, Math.PI / 2, map).name = "Screen 01";
  box(-39.1, 4.82, -14, 0.3, 7.55, 13.23, "#aea3dc");
  walls.push([-40, -38.6, -21, -7]);
}
// YouTube frames cannot be sampled as WebGL textures. Leave a depth-tested
// opening in the canvas so seats, players and the screen bezel stay in front.
export function projector(scene, camera, canvas) {
  const screen = scene.getObjectByName("Screen 01");
  const poster = screen.material;
  const aperture = new T.ShaderMaterial({
    blending: T.NoBlending,
    vertexShader: `void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `void main(){gl_FragColor=vec4(0.);}`,
  });
  const surface = document.createElement("div");
  surface.className = "projection";
  canvas.before(surface);
  const transform = new T.Matrix4();
  const { width, height } = screen.geometry.parameters;
  // A browser capture is a same-origin MediaStream. Paint its decoded frames
  // onto the screen itself instead of relying on a video behind the canvas.
  const backing = new T.MeshBasicMaterial({ color: 0x000000, fog: false });
  let source = null, image = null, frameWidth = 0, frameHeight = 0;
  function releaseImage() {
    if (!image) return;
    screen.remove(image);
    image.material.map.dispose();
    image.material.dispose();
    image = null;
  }
  function display(on, capture = null) {
    releaseImage();
    source = capture;
    // Keep the poster up until the first frame, never an empty aperture.
    screen.material = on && !source ? aperture : poster;
    surface.hidden = !on;
  }
  function updateCapture() {
    const { videoWidth: w, videoHeight: h, readyState } = source;
    if (readyState < 2 || !w || !h) return;
    if (image && w === frameWidth && h === frameHeight) return;
    // A shared window can change resolution or aspect ratio during a call.
    releaseImage();
    frameWidth = w;
    frameHeight = h;
    const map = new T.VideoTexture(source);
    map.colorSpace = T.SRGBColorSpace;
    map.needsUpdate = true;
    image = new T.Mesh(screen.geometry, new T.MeshBasicMaterial({
      map, fog: false, toneMapped: false,
    }));
    const fit = (w / h) / (width / height);
    image.scale.set(Math.min(1, fit), Math.min(1, 1 / fit), 1);
    image.position.z = 0.01;
    screen.material = backing;
    screen.add(image);
  }
  // Map CSS pixels to the screen's local coordinates, then through the same
  // camera and homogeneous perspective divide as the physical screen.
  const pixels = new T.Matrix4().makeScale(width / 1280, -height / 720, 1);
  pixels.setPosition(-width / 2, height / 2, 0);
  function project() {
    if (source) return updateCapture();
    const w = innerWidth / 2, h = innerHeight / 2;
    transform.set(w, 0, 0, w, 0, -h, 0, h, 0, 0, 0, 0, 0, 0, 0, 1);
    transform.multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse)
      .multiply(screen.matrixWorld).multiply(pixels);
    // CSS requires an invertible 4x4 transform even for a flat z=0 plane.
    transform.elements[10] = 1;
    surface.style.transform = `matrix3d(${transform.elements.join(",")})`;
  }
  return { surface, project, display };
}
