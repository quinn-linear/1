import * as T from "three";
// Height field: fine aggregate, horizontal brush marks and beveled panel seams.
export function architecture(scene) {
  let data = new Uint8Array(512 * 512),
    seed = 22;
  function noise() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  for (let y = 0; y < 512; y++) {
    let streak = noise() * 17;
    for (let x = 0; x < 512; x++) {
      let seam = Math.min(x % 256, 255 - (x % 256), y % 128, 127 - (y % 128));
      data[y * 512 + x] = Math.min(
        255,
        Math.floor(
          110 +
            streak +
            noise() * 42 +
            Math.sin(x * 0.066 + y * 0.3) * 7 -
            Math.max(0, 4 - seam) * 23,
        ),
      );
    }
  }
  let relief = new T.DataTexture(data, 512, 512, T.RedFormat);
  relief.wrapS = relief.wrapT = T.RepeatWrapping;
  relief.magFilter = T.LinearFilter;
  relief.minFilter = T.LinearMipmapLinearFilter;
  relief.generateMipmaps = true;
  relief.needsUpdate = true;
  let material = new T.MeshStandardMaterial({
    color: 0x414453,
    bumpMap: relief,
    bumpScale: 0.095,
    roughness: 0.52,
    metalness: 0.29,
  });
  let keys = new T.DirectionalLight(0xdde6ff, 1.95);
  keys.position.set(-6, 9, 5);
  scene.add(keys, new T.HemisphereLight(0xe3eaff, 0x747dab, 1.28));
  let walls = [];
  function slab(x, z, side, len) {
    let w = side ? 0.48 : len,
      d = side ? len : 0.48;
    let geo = new T.BoxGeometry(w, 7.5, d),
      uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (uv.getX(i) * len) / 4, uv.getY(i) * 1.875);
    let mesh = new T.Mesh(geo, material);
    mesh.position.set(x, 3.75, z);
    scene.add(mesh);
    walls.push([
      x - w / 2 - 0.32,
      x + w / 2 + 0.32,
      z - d / 2 - 0.32,
      z + d / 2 + 0.32,
    ]);
  }
  // Concentric floating baffles and recessed luminous rings, instanced across the galleries.
  for (let [r, t, y, color] of [
    [5.8, 0.17, 7.38, 0x313546],
    [5.58, 0.035, 7.28, 0x919ac8],
    [4.56, 0.48, 7.23, 0x242735],
    [4, 0.08, 7.03, 0xc8ccff],
    [3.73, 0.028, 7.1, 0x969ad8],
    [2.63, 0.17, 7.38, 0x393c51],
    [2.39, 0.043, 7.35, 0xe3e5ff],
    [1.24, 0.025, 7.4, 0x888ebd],
  ]) {
    const geo = new T.TorusGeometry(r, t, 5, 64);
    const paint = new T.MeshBasicMaterial({ color });
    for (let x of [-14, 0, 14])
      for (let z of [-14, 0, 14]) {
        // Leave a gap toward the slide hatch (12, 12) in the deck's baffles.
        const interrupted = x === 14 && z === 14 && r + t > 1.3 && r - t < 4.5;
        const gap = 0.67;
        const arc = new T.Mesh(
          interrupted ? new T.TorusGeometry(r, t, 5, 64, 2 * Math.PI - 2 * gap) : geo,
          paint,
        );
        if (interrupted) arc.rotation.z = 1.25 * Math.PI + gap;
        arc.position.set(x, y, z);
        arc.rotation.x = Math.PI / 2;
        scene.add(arc);
      }
  }
  return { slab, walls };
}
export function glass(ground, atlas) {
  let mat = new T.ShaderMaterial({
    uniforms: { albedo: { value: atlas } },
    vertexShader: `varying vec3 point;varying vec2 st;void main(){st=uv;vec4 p=modelMatrix*vec4(position,1.);point=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 point;varying vec2 st;uniform sampler2D albedo;
float band(float d,float r,float width){return 1.-smoothstep(width,width+.08,abs(d-r));}
void main(){vec2 tile=fract(point.xz*.5);vec2 edge=min(tile,1.-tile);float joint=smoothstep(.002,.012,min(edge.x,edge.y));vec3 v=normalize(point-cameraPosition);vec3 n=normalize(vec3((tile.x-.5)*.009,1.,(tile.y-.5)*.009));vec3 ray=reflect(v,n);vec2 room=floor((point.xz+7.)/14.)*14.;vec3 p=point-vec3(room.x,0.,room.y);
// Trace the reflected viewing ray against the local room shell, orb and light bands.
vec3 farPlane=(vec3(sign(ray.x)*7.,7.08,sign(ray.z)*7.)-p)/(ray+vec3(.00001));float hit=min(farPlane.x,min(farPlane.y,farPlane.z));vec3 q=p+hit*ray;vec3 light=vec3(.012,.014,.025);if(hit==farPlane.y){float d=length(q.xz);light+=vec3(.56,.62,1.)*(band(d,4.,.09)+.51*band(d,5.58,.06)+.64*band(d,2.39,.055)+.22*band(d,4.,.45));}else{float side=hit==farPlane.x?q.z:q.x;light+=vec3(.24,.31,.64)*(.3*band(abs(side),3.,.16)+.68*band(q.y,.56,.044)+.36*band(q.y,6.75,.1));bool screen=abs(room.y)>1.?q.z*sign(room.y)>6.99:q.x*sign(room.x)>6.99;if(screen&&abs(side)<5.1&&q.y<6.1)light+=vec3(.055,.061,.09)+vec3(.35,.32,.75)*band(abs(side),5.,.04);}
vec3 delta=point-vec3(0.,3.52,0.);float b=dot(delta,ray);float dist=dot(delta,delta)-b*b;if(b<0.&&-b<hit+1.&&length(room)<1.)light+=vec3(.85,.88,1.)*(1.-smoothstep(1.6,3.8,dist));float fresnel=.105+.34*pow(1.-abs(v.y),3.);vec3 base=texture2D(albedo,st).rgb;gl_FragColor=vec4((base+light*fresnel)*mix(.28,1.,joint),1.);
#include <colorspace_fragment>
}`,
  });
  ground.material.dispose();
  ground.material = mat;
}
