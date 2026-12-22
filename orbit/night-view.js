import * as T from "three";
import cfg from "./lights-out.json";

// The station uses unlit screens and custom shaders, so darken the completed
// frame, not the scene lights. The lamp and eye share a ray: the depth buffer
// resolves its first visible hit, including furniture and moving cover.
export function nightView(scene, camera) {
  let target, material, plane;
  const screen = new T.Scene(), size = new T.Vector2();
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  function prepare() {
    target = new T.WebGLRenderTarget(size.x, size.y, {
      depthTexture: new T.DepthTexture(size.x, size.y),
      minFilter: T.NearestFilter, magFilter: T.NearestFilter,
    });
    material = new T.ShaderMaterial({
      depthWrite: false, depthTest: false,
      uniforms: {
        colorMap: { value: target.texture }, depthMap: { value: target.depthTexture },
        unproject: { value: camera.projectionMatrixInverse }, world: { value: camera.matrixWorld },
        lamp: { value: 0 }, edge: { value: Math.cos(T.MathUtils.degToRad(cfg.beamHalfAngle)) },
        reach: { value: cfg.beamRange }, radius: { value: cfg.dimRadius },
        base: { value: cfg.ambient }, starlight: { value: cfg.windowLight },
      },
      vertexShader: `varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: `varying vec2 vUv;
        uniform sampler2D colorMap, depthMap;
        uniform mat4 unproject, world;
        uniform float lamp, edge, reach, radius, base, starlight;
        void main() {
          float d = texture2D(depthMap, vUv).x;
          vec4 p = unproject * vec4(vUv * 2. - 1., d * 2. - 1., 1.);
          vec3 view = p.xyz / p.w;
          vec3 point = (world * vec4(view, 1.)).xyz;
          float dist = length(view);
          float nearLight = 1. - smoothstep(0., radius, dist);
          float window = smoothstep(17., 21., point.x) * step(7., point.z) * step(point.z, 21.);
          float cone = smoothstep(edge, mix(edge, 1., .28), -view.z / dist);
          float beam = lamp * cone * (1. - smoothstep(reach * .45, reach, dist));
          vec3 tint = vec3(.48, .69, 1.) * (base + .32 * nearLight + window * starlight);
          vec3 rgb = texture2D(colorMap, vUv).rgb;
          gl_FragColor = vec4(rgb * (tint + vec3(1., .94, .78) * beam), 1.);
          #include <colorspace_fragment>
        }`,
    });
    plane = new T.Mesh(new T.PlaneGeometry(2, 2), material);
    plane.frustumCulled = false;
    screen.add(plane);
  }
  function release() {
    if (!target) return;
    target.dispose();
    material?.dispose();
    plane?.geometry.dispose();
    screen.clear();
    target = material = plane = null;
  }
  function draw(renderer, on) {
    renderer.getDrawingBufferSize(size);
    if (!target) prepare();
    target.setSize(size.x, size.y);
    material.uniforms.lamp.value = on ? cfg.lampBrightness : 0;
    const previous = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
    } finally {
      renderer.setRenderTarget(previous);
    }
    renderer.render(screen, lens);
  }
  return { draw, release };
}
