import * as T from "three";
export function exterior(scene) {
  const space = new T.Group();
  scene.add(space);
  let seed = 9341;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const stars = [],
    tints = [];
  for (let j = 0; j < 12000; j++) {
    let d = 75 + random() * 90;
    stars.push(
      21 + d,
      (random() - 0.5) * d * 2.4,
      14 + (random() - 0.5) * d * 3.6,
    );
    let k = 0.28 + 0.72 * random();
    tints.push(k * (0.55 + random() * 0.55), k * 0.81, k);
  }
  let points = new T.BufferGeometry();
  points.setAttribute("position", new T.Float32BufferAttribute(stars, 3));
  points.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  space.add(
    new T.Points(
      points,
      new T.PointsMaterial({ vertexColors: true, size: 0.38, fog: false }),
    ),
  );
  function planet(x, y, z, r, light, dark) {
    let mat = new T.ShaderMaterial({
      uniforms: {
        bright: { value: new T.Color(light) },
        shadow: { value: new T.Color(dark) },
        time: { value: 0 },
      },
      vertexShader:
        "varying vec3 N,V,P; void main(){vec4 world=modelMatrix*vec4(position,1.);N=normalize(mat3(modelMatrix)*normal);V=cameraPosition-world.xyz;P=normal;gl_Position=projectionMatrix*viewMatrix*world;}",
      fragmentShader: `varying vec3 N,V,P;uniform vec3 bright,shadow;uniform float time;
void main(){vec3 n=normalize(N);float sun=dot(n,normalize(vec3(-.25,.59,-.84)));float day=smoothstep(-.16,.58,sun);float lat=P.y+.015*sin(10.*P.x+time+3.*P.z)+.004*sin(40.*P.z+P.x*21.);float bands=.75+.11*sin(lat*42.)+.07*sin(lat*97.)+.12*sin(lat*18.)+.03*sin(lat*410.);float rim=pow(1.-max(0.,dot(n,normalize(V))),3.);vec3 surface=mix(shadow,bright*bands*(.28+.95*max(sun,0.)),day);gl_FragColor=vec4(surface+rim*(.1+day)*vec3(.44,.65,1.),1.);
#include <colorspace_fragment>
}`,
    });
    let o = new T.Mesh(new T.SphereGeometry(r, 80, 48), mat);
    space.add(o);
    o.position.set(x, y, z);
    o.rotation.x = -0.31;
    return o;
  }
  const giant = planet(53, 5, 16, 11.2, 0xd0a6ff, 0x100e24),
    moon = planet(32, 6, 3, 2.08, 0x70caff, 0x071020),
    pearl = planet(28, 1.35, 18.8, 0.84, 0xffd2a0, 0x211326);
  let rings = new T.Group();
  rings.rotation.z = 0.24;
  giant.add(rings);
  let ring = new T.Mesh(
    new T.RingGeometry(13, 20.3, 160),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec3 p;void main(){float r=length(p);float a=.43+.22*sin(r*22.)+.11*sin(r*76.);if((r>16.8&&r<17.45)||(r>19.3&&r<19.52))discard;gl_FragColor=vec4(.87,.79,1.,a);}",
    }),
  );
  ring.rotation.x = Math.PI / 2;
  rings.add(ring);
  let rocks = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 0),
      new T.MeshBasicMaterial({ fog: false, vertexColors: true }),
      120,
    ),
    tmp = new T.Object3D(),
    geo = rocks.geometry,
    shades = [];
  for (let k = 0; k < geo.attributes.normal.count; k++) {
    let l = 0.14 + 0.53 * random();
    shades.push(l * 0.55, l * 0.64, l);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
  for (let j = 0; j < rocks.count; j++) {
    let s = 0.025 + random() ** 4 * 0.23,
      z = random() * 29 - 14;
    tmp.position.set(23 + random() * 10, 0.8 + z * 0.14 + random() * 1.2, z);
    tmp.scale.set(s * 1.5, s, s * 0.8);
    tmp.rotation.set(random() * 6, random() * 6, random() * 6);
    tmp.updateMatrix();
    rocks.setMatrixAt(j, tmp.matrix);
  }
  rocks.position.z = 14;
  space.add(rocks);
  return (t, cam) => {
    space.visible = cam.x > -7 && cam.z > -5;
    rocks.position.z = 14 + Math.sin(t * 0.12) * 1.5;
    moon.position.y = 6 + 0.7 * Math.sin(t * 0.15);
    pearl.position.z = 18.8 + Math.sin(t * 0.21);
    giant.material.uniforms.time.value = t * 0.09;
  };
}
