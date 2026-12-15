import * as T from "three";
export function deck(scene, walls) {
  const desk = new T.Group();
  desk.position.z = -1.55;
  desk.name = "Orbit DJ";
  scene.add(desk);
  walls.push([-0.83, 0.83, -2.1, -1]);
  const metal = new T.MeshStandardMaterial({
      color: 0x242438,
      metalness: 0.36,
      roughness: 0.45,
    }),
    trim = new T.MeshBasicMaterial({ color: 0xa59aff }),
    ink = new T.MeshBasicMaterial({ color: 0x0c1025 });
  function add(g, m, x, y, z) {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    desk.add(o);
    return o;
  }
  const box = (w, h, d, m, x, y, z) =>
    add(new T.BoxGeometry(w, h, d), m, x, y, z);
  box(0.76, 0.09, 0.56, metal, 0, 0.055, 0);
  box(0.44, 0.94, 0.32, metal, 0, 0.51, 0);
  box(0.028, 0.84, 0.012, trim, 0, 0.53, -0.164);
  box(1.46, 0.44, 0.5, metal, 0, 1.05, 0);
  box(1.44, 0.022, 0.506, trim, 0, 0.87, 0);
  const screen = document.createElement("canvas");
  screen.width = 1024;
  screen.height = 256;
  const c = screen.getContext("2d"),
    map = new T.CanvasTexture(screen);
  map.colorSpace = T.SRGBColorSpace;
  const face = add(
    new T.PlaneGeometry(1.42, 0.355),
    new T.MeshBasicMaterial({ map }),
    0,
    1.07,
    -0.256,
  );
  face.rotation.y = Math.PI;
  for (const s of [-1, 1]) {
    add(new T.CylinderGeometry(0.198, 0.2, 0.028, 36), ink, s * 0.465, 1.28, 0);
    add(
      new T.TorusGeometry(0.166, 0.009, 6, 40),
      trim,
      s * 0.465,
      1.3,
      0,
    ).rotation.x = Math.PI / 2;
    add(new T.CylinderGeometry(0.05, 0.05, 0.032, 24), trim, s * 0.465, 1.3, 0);
  }
  const pad = add(
    new T.CylinderGeometry(0.17, 0.19, 0.07, 32),
    trim,
    0,
    1.31,
    0,
  );
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let last;
  const wash = new T.HemisphereLight(0x9977ff, 0x17bdeb, 0);
  scene.add(wash);
  const key = new T.DirectionalLight(0xff48ac, 0);
  scene.add(key);
  const fog = scene.fog.color.clone(),
    sky = scene.background.clone(),
    tint = new T.Color();
  return (time, pulse) => {
    const active = time >= 0;
    if (last !== active) {
      last = active;
      const col = active ? "#5dffd2" : "#b5a4ff";
      trim.color.set(col);
      c.fillStyle = "#090c1d";
      c.fillRect(0, 0, 1024, 256);
      c.fillStyle = col;
      c.font = "bold 44px monospace";
      c.fillText("ORBIT  /  DJ   •   124 BPM", 64, 78);
      c.font = "bold 82px sans-serif";
      c.fillText(active ? "STOP PARTY" : "START PARTY", 60, 189);
      c.beginPath();
      c.arc(876, 128, 91, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#101225";
      if (active) c.fillRect(838, 90, 76, 76);
      else {
        c.beginPath();
        c.moveTo(850, 78);
        c.lineTo(927, 128);
        c.lineTo(850, 178);
        c.fill();
      }
      map.needsUpdate = true;
      if (!active) {
        wash.intensity = key.intensity = 0;
        scene.fog.color.copy(fog);
        scene.background.copy(sky);
        pad.position.y = 1.31;
      }
    }
    if (!active) return;
    const t = reduced.matches ? 0 : time,
      h = (0.73 + (t * 124) / 60 / 32) % 1;
    wash.color.setHSL(h, 0.96, 0.56);
    wash.groundColor.setHSL((h + 0.25) % 1, 0.94, 0.47);
    wash.intensity = 1.65 + 0.75 * pulse;
    key.color.setHSL((h + 0.38) % 1, 0.96, 0.52);
    key.position.set(Math.cos(t * 0.6), 0.55, Math.sin(t * 0.6));
    key.intensity = 1.8 + 0.8 * pulse;
    tint.setHSL(h, 0.86, 0.48);
    scene.fog.color.copy(fog).lerp(tint, 0.37 + 0.09 * pulse);
    scene.background.copy(sky).lerp(tint, 0.045);
    pad.position.y = 1.31 + 0.024 * pulse;
  };
}
