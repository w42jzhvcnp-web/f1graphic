// Auto 3D di F1Graphic. Modello originale, costruito da codice.
// Per ricreare js/auto.js:  npm i three@0.188.0 esbuild
//   npx esbuild src/auto.js --bundle --minify --format=esm --outfile=js/auto.js
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const RAD = Math.PI / 180;

export function avvia({ canvas, stage, labels, still }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;

  const NIGHT = 0x0c0c13;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(NIGHT);
  scene.fog = new THREE.Fog(NIGHT, 14, 62);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

  /* ---------- luci ---------- */
  const key = new THREE.SpotLight(0xfff3e0, 260, 30, 0.6, 0.7, 2);
  key.position.set(4.5, 8.5, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 3; key.shadow.camera.far = 18;
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x9db4ff, 1.0); rim.position.set(-6, 4, -7); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffffff, 0.5); fill.position.set(-4, 3, 7); scene.add(fill);

  /* ---------- materiali ---------- */
  const tex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const paint = new THREE.MeshPhysicalMaterial({ color: 0xe10600, roughness: 0.32, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 });
  const livery = new THREE.MeshPhysicalMaterial({ roughness: 0.32, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 });
  const yellow = new THREE.MeshPhysicalMaterial({ color: 0xffd21a, roughness: 0.4, metalness: 0.1, clearcoat: 1 });
  const carbon = new THREE.MeshStandardMaterial({ color: 0x14151b, roughness: 0.62, metalness: 0.1 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.9 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xb9bfca, roughness: 0.3, metalness: 0.95 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.86 });
  const band = new THREE.MeshBasicMaterial({ color: 0xe10600 });
  const cell = new THREE.MeshStandardMaterial({ color: 0x3dff8b, emissive: 0x1ea858, emissiveIntensity: 0.7, roughness: 0.4 });
  const liveryCanvas = document.createElement('canvas'); liveryCanvas.width = 512; liveryCanvas.height = 64;
  livery.map = new THREE.CanvasTexture(liveryCanvas); livery.map.colorSpace = THREE.SRGBColorSpace;
  // u gira attorno alla scocca: 0.25 e il dorso, 0.75 il ventre
  const setColor = (hex, trim) => {
    const g = liveryCanvas.getContext('2d'), W = 512;
    g.fillStyle = hex; g.fillRect(0, 0, W, 64);
    g.fillStyle = trim; g.fillRect(W * 0.53, 0, W * 0.02, 64); g.fillRect(W * 0.95, 0, W * 0.02, 64);
    g.fillStyle = '#121319'; g.fillRect(W * 0.55, 0, W * 0.4, 64);
    g.fillStyle = trim; g.fillRect(W * 0.235, 0, W * 0.03, 64);
    livery.map.needsUpdate = true; paint.color.set(hex); yellow.color.set(trim);
    drawFin(hex);
  };

  /* ---------- geometrie ---------- */
  // Scocca: sezioni a superellisse unite lungo l'asse z
  const loft = (secs, n = 40, rings = 64) => {
    const keys = ['z', 'x', 'w', 'b', 't', 'e'];
    const c = secs.map(s => ({ x: 0, e: 2.6, ...s }));
    const at = u => {
      const f = u * (c.length - 1), i = Math.min(c.length - 2, Math.floor(f)), k = f - i, o = {};
      for (const q of keys) {
        const p1 = c[i][q], p2 = c[i + 1][q], p0 = c[i - 1] ? c[i - 1][q] : p1, p3 = c[i + 2] ? c[i + 2][q] : p2;
        const m1 = (p2 - p0) / 2, m2 = (p3 - p1) / 2, k2 = k * k, k3 = k2 * k;
        o[q] = (2 * k3 - 3 * k2 + 1) * p1 + (k3 - 2 * k2 + k) * m1 + (3 * k2 - 2 * k3) * p2 + (k3 - k2) * m2;
      }
      return o;
    };
    const pos = [], uv = [], idx = [];
    for (let r = 0; r <= rings; r++) {
      const s = at(r / rings), cy = (s.b + s.t) / 2, h = (s.t - s.b) / 2;
      for (let j = 0; j <= n; j++) {
        const a = j / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), p = 2 / s.e;
        pos.push(s.x + Math.sign(ca) * Math.abs(ca) ** p * s.w, cy + Math.sign(sa) * Math.abs(sa) ** p * h, s.z);
        uv.push(j / n, r / rings);
      }
    }
    for (let r = 0; r < rings; r++) for (let j = 0; j < n; j++) {
      const a = r * (n + 1) + j, b = a + n + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    for (const [r, flip] of [[0, 0], [rings, 1]]) {
      const s = at(r / rings), k = pos.length / 3, o = r * (n + 1);
      pos.push(s.x, (s.b + s.t) / 2, s.z); uv.push(0.4, r / rings);
      for (let j = 0; j < n; j++) flip ? idx.push(k, o + j + 1, o + j) : idx.push(k, o + j, o + j + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    // salda le normali sulla cucitura
    const N = g.attributes.normal;
    for (let r = 0; r <= rings; r++) {
      const a = r * (n + 1), b = a + n, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
      N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z);
    }
    return g;
  };
  // Profilo alare: bordo d'attacco nell'origine, corda verso -z
  const foil = (half, chord, th, sweep = 0, rise = 0, camber = 0.12) => {
    const prof = [], P = 14, S = 28;
    for (let i = 0; i <= P; i++) { const x = (i / P) ** 1.6; prof.push([x, th * 2.4 * Math.sqrt(x) * (1 - x) + camber * chord * x * x]); }
    for (let i = P - 1; i > 0; i--) { const x = (i / P) ** 1.6; prof.push([x, -th * Math.sqrt(x) * (1 - x) + camber * chord * x * x - 0.002]); }
    const m = prof.length, pos = [], idx = [];
    for (let s = 0; s <= S; s++) {
      const u = s / S * 2 - 1, k = Math.abs(u) ** 2;
      for (const [x, y] of prof) pos.push(u * half, y + rise * k, -x * chord * (1 - 0.18 * k) - sweep * k);
    }
    for (let s = 0; s < S; s++) for (let j = 0; j < m; j++) {
      const a = s * m + j, b = s * m + (j + 1) % m, c = a + m, d = b + m;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
  const box = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const rod = (a, b, r, m = carbon) => {
    const d = b.clone().sub(a), o = mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m);
    o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o;
  };
  // Piastra verticale disegnata nel piano z/y
  const plate = (pts, th, m, x) => {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(-p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-th / 2, 0, 0);
    return mesh(g, m, x);
  };

  /* ---------- auto ---------- */
  const car = new THREE.Group(); scene.add(car);
  const parts = [];
  const part = (ex, ey, ez) => { const g = new THREE.Group(); g.userData.ex = V(ex, ey, ez); parts.push(g); car.add(g); return g; };

  // Telaio e muso
  const tub = part(0, 0.32, 0.25);
  tub.add(mesh(loft([
    { z: 2.56, w: 0.055, b: 0.17, t: 0.25 }, { z: 2.42, w: 0.085, b: 0.16, t: 0.31 }, { z: 2.05, w: 0.125, b: 0.18, t: 0.42 },
    { z: 1.6, w: 0.17, b: 0.2, t: 0.54 }, { z: 1.1, w: 0.235, b: 0.17, t: 0.63 }, { z: 0.7, w: 0.3, b: 0.11, t: 0.67, e: 3 },
    { z: 0.2, w: 0.34, b: 0.09, t: 0.7, e: 3.2 }, { z: -0.25, w: 0.33, b: 0.09, t: 0.72, e: 3 }, { z: -0.5, w: 0.27, b: 0.1, t: 0.66, e: 3 }]), livery));
  const hole = mesh(new THREE.SphereGeometry(1, 32, 16), dark, 0, 0.665, 0.17); hole.scale.set(0.235, 0.058, 0.46); tub.add(hole);
  tub.add(rod(V(0, 0.68, 0.5), V(0, 0.75, 0.42), 0.018)); // volante
  tub.add(box(0.24, 0.1, 0.02, carbon, 0, 0.755, 0.41));
  for (const s of [1, -1]) {
    tub.add(rod(V(s * 0.28, 0.64, 0.62), V(s * 0.5, 0.74, 0.66), 0.01));
    const mir = mesh(new THREE.SphereGeometry(1, 20, 12), paint, s * 0.54, 0.75, 0.66); mir.scale.set(0.09, 0.045, 0.05); tub.add(mir);
  }
  // Pilota
  const driver = part(0, 0.62, 0.2);
  const helmet = mesh(new THREE.SphereGeometry(0.132, 32, 24), yellow, 0, 0.79, 0.06); helmet.scale.set(0.95, 1.05, 1.12); driver.add(helmet);
  const visor = mesh(new THREE.SphereGeometry(0.136, 32, 12, Math.PI * 0.14, Math.PI * 0.72, Math.PI * 0.38, Math.PI * 0.2), new THREE.MeshPhysicalMaterial({ color: 0x0a0a10, roughness: 0.05, metalness: 0.8, clearcoat: 1 }), 0, 0.79, 0.06);
  visor.scale.copy(helmet.scale); driver.add(visor);
  driver.add(box(0.3, 0.1, 0.2, carbon, 0, 0.66, -0.02));
  // Halo
  const halo = part(0, 1.05, 0.25);
  const hc = new THREE.CatmullRomCurve3([V(0.27, 0.7, -0.3), V(0.29, 0.84, -0.12), V(0.28, 0.935, 0.12), V(0.19, 0.955, 0.4), V(0, 0.95, 0.53), V(-0.19, 0.955, 0.4), V(-0.28, 0.935, 0.12), V(-0.29, 0.84, -0.12), V(-0.27, 0.7, -0.3)]);
  halo.add(mesh(new THREE.TubeGeometry(hc, 80, 0.027, 12), carbon));
  halo.add(mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, 0.945, 0.52), V(0, 0.86, 0.66), V(0, 0.64, 0.82)), 20, 0.02, 10), carbon));

  // Cofano motore con presa d'aria
  const cover = part(0, 0.95, -0.35);
  cover.add(mesh(loft([
    { z: -0.27, w: 0.105, b: 0.76, t: 0.98, e: 2.4 }, { z: -0.36, w: 0.17, b: 0.5, t: 1.0, e: 2.2 }, { z: -0.6, w: 0.31, b: 0.27, t: 0.96, e: 2 },
    { z: -1.1, w: 0.3, b: 0.25, t: 0.84, e: 2.1 }, { z: -1.6, w: 0.17, b: 0.27, t: 0.66 }, { z: -2.02, w: 0.08, b: 0.3, t: 0.48 }]), livery));
  const inlet = mesh(new THREE.CircleGeometry(1, 28), dark, 0, 0.875, -0.262); inlet.scale.set(0.08, 0.085, 1); cover.add(inlet);
  cover.add(box(0.2, 0.035, 0.07, yellow, 0, 1.035, -0.42), box(0.04, 0.05, 0.05, carbon, 0, 1.005, -0.42));
  const finC = document.createElement('canvas'); finC.width = 512; finC.height = 256;
  const finT = new THREE.CanvasTexture(finC); finT.colorSpace = THREE.SRGBColorSpace;
  function drawFin(hex) {
    const g = finC.getContext('2d'); g.fillStyle = hex; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#fff'; g.font = 'italic 900 210px "Titillium Web",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', 250, 140);
    finT.needsUpdate = true;
  }
  const finPts = [[-0.85, 0.84], [-1.02, 0.97], [-1.62, 0.9], [-1.72, 0.55], [-1.3, 0.7]];
  cover.add(plate(finPts, 0.012, paint, 0));
  for (const s of [1, -1]) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.15), new THREE.MeshBasicMaterial({ map: finT, toneMapped: false, color: 0xdddddd }));
    d.position.set(s * 0.009, 0.845, -1.42); d.rotation.y = s * Math.PI / 2; cover.add(d);
  }

  // Pance laterali
  for (const s of [1, -1]) {
    const p = part(s * 0.75, 0.12, -0.1);
    const S = [
      { z: 0.4, x: 0.5, w: 0.19, b: 0.3, t: 0.6, e: 3.4 }, { z: 0.25, x: 0.5, w: 0.225, b: 0.25, t: 0.63, e: 3.4 }, { z: -0.2, x: 0.47, w: 0.24, b: 0.17, t: 0.62, e: 3 },
      { z: -0.7, x: 0.39, w: 0.21, b: 0.13, t: 0.54 }, { z: -1.2, x: 0.27, w: 0.14, b: 0.13, t: 0.42 }, { z: -1.65, x: 0.17, w: 0.07, b: 0.16, t: 0.3 }].map(o => ({ ...o, x: o.x * s }));
    p.add(mesh(loft(S), livery));
    p.add(box(0.31, 0.15, 0.02, dark, s * 0.5, 0.47, 0.4));
  }

  // Motore, cambio, batteria: si vedono quando il cofano si alza
  const engine = part(0, 0.42, -0.75);
  engine.add(box(0.26, 0.2, 0.62, metal, 0, 0.36, -0.88));
  for (const s of [1, -1]) {
    const b = box(0.13, 0.15, 0.58, carbon, s * 0.12, 0.5, -0.88); b.rotation.z = -s * 0.7; engine.add(b);
    for (let i = 0; i < 3; i++) {
      const z = -0.69 - i * 0.19;
      engine.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.17, 0.46, z), V(s * 0.225, 0.42, z - 0.03), V(s * 0.2, 0.4, z - 0.16), V(s * 0.12, 0.47, -1.36)]), 20, 0.02, 8), metal));
      const cap = mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.05, 14), yellow, s * 0.17, 0.575, z); cap.rotation.z = -s * 0.7; engine.add(cap);
    }
  }
  const turbo = mesh(new THREE.TorusGeometry(0.075, 0.042, 12, 28), metal, 0, 0.56, -1.3); engine.add(turbo);
  engine.add(rod(V(0, 0.5, -1.35), V(0, 0.5, -2.12), 0.045, metal));
  engine.add(mesh(loft([{ z: -1.18, w: 0.15, b: 0.2, t: 0.44 }, { z: -1.6, w: 0.11, b: 0.2, t: 0.42 }, { z: -2.05, w: 0.07, b: 0.24, t: 0.4 }], 24, 20), carbon));
  const battery = part(0, -0.02, -0.02); battery.userData.battery = true;
  battery.add(box(0.44, 0.17, 0.4, carbon, 0, 0.21, -0.36));
  for (let i = 0; i < 4; i++) battery.add(box(0.4, 0.02, 0.055, cell, 0, 0.302, -0.22 - i * 0.092));

  // Fondo e diffusore
  const floor = part(0, -0.02, 0);
  const fs = new THREE.Shape([[0.3, 0.95], [0.62, 0.7], [0.72, 0.4], [0.74, -0.9], [0.52, -1.25], [0.5, -1.75], [-0.5, -1.75], [-0.52, -1.25], [-0.74, -0.9], [-0.72, 0.4], [-0.62, 0.7], [-0.3, 0.95]].map(p => new THREE.Vector2(...p)));
  const fg = new THREE.ExtrudeGeometry(fs, { depth: 0.022, bevelEnabled: false }); fg.rotateX(Math.PI / 2); fg.translate(0, 0.085, 0);
  // rotateX porta +y su +z: il fondo guarda in avanti
  floor.add(mesh(fg, carbon));
  const dif = box(0.98, 0.018, 0.52, carbon, 0, 0.145, -1.98); dif.rotation.x = 0.3; floor.add(dif);
  for (const x of [-0.49, -0.24, 0, 0.24, 0.49]) floor.add(plate([[-1.7, 0.06], [-1.7, 0.09], [-2.22, 0.24], [-2.22, 0.09]], 0.01, carbon, x));
  for (const s of [1, -1]) floor.add(box(0.012, 0.06, 1.2, yellow, s * 0.735, 0.1, -0.25));

  // Ala anteriore: i due flap ruotano
  const fw = part(0, 0.02, 0.85), flapF = [];
  fw.add(mesh(foil(0.88, 0.27, 0.02, 0.1, 0.035, 0.1), carbon, 0, 0.115, 2.66));
  [[0.23, 0.165, 2.47, 0.3, paint], [0.19, 0.225, 2.31, 0.5, yellow]].forEach(([c, y, z, a, m]) => {
    const f = mesh(foil(0.86, c, 0.014, 0.1, 0.03), m, 0, y, z); f.userData.a = a; flapF.push(f); fw.add(f);
  });
  for (const s of [1, -1]) {
    fw.add(plate([[2.64, 0.06], [2.52, 0.3], [2.02, 0.35], [1.98, 0.06]], 0.014, paint, s * 0.885));
    fw.add(box(0.07, 0.012, 0.5, carbon, s * 0.91, 0.066, 2.26));
    fw.add(rod(V(s * 0.05, 0.2, 2.45), V(s * 0.05, 0.12, 2.5), 0.012));
  }

  // Ala posteriore: flap mobile
  const rw = part(0, 0.32, -0.85), flapR = [];
  rw.add(mesh(foil(0.56, 0.24, 0.024, 0, -0.02, 0.14), carbon, 0, 0.8, -2.02));
  [[0.2, 0.845, -2.2, 0.62, paint], [0.15, 0.94, -2.33, 0.95, yellow]].forEach(([c, y, z, a, m]) => {
    const f = mesh(foil(0.555, c, 0.016), m, 0, y, z); f.userData.a = a; flapR.push(f); rw.add(f);
  });
  for (const s of [1, -1]) {
    rw.add(plate([[-1.98, 0.98], [-1.94, 0.72], [-2.06, 0.34], [-2.3, 0.34], [-2.44, 0.7], [-2.46, 1.04], [-2.2, 1.06]], 0.016, paint, s * 0.57));
    rw.add(plate([[-1.92, 0.36], [-2.08, 0.8], [-2.14, 0.8], [-2.04, 0.36]], 0.014, carbon, s * 0.07));
  }
  rw.add(mesh(foil(0.56, 0.13, 0.012), carbon, 0, 0.44, -2.08));
  const rain = box(0.07, 0.13, 0.03, new THREE.MeshBasicMaterial({ color: 0xff2015, toneMapped: false }), 0, 0.33, -2.2); rw.add(rain);

  // Ruote
  const wheels = [];
  const wheel = (s, z, w, ex) => {
    const g = part(s * ex, 0, z > 0 ? 0.3 : -0.25), spin = new THREE.Group(), R = 0.355, h = w / 2;
    spin.position.set(s * (0.95 - h), R, z); g.add(spin);
    const pr = [[0.232, -h * 0.86], [0.3, -h], [0.33, -h * 0.97], [0.35, -h * 0.84], [R, -h * 0.6], [R, h * 0.6], [0.35, h * 0.84], [0.33, h * 0.97], [0.3, h], [0.232, h * 0.86]].map(p => new THREE.Vector2(...p));
    const t = mesh(new THREE.LatheGeometry(pr, 56), rubber); t.rotation.z = Math.PI / 2; spin.add(t);
    const rm = mesh(new THREE.CylinderGeometry(0.235, 0.235, w * 0.8, 40, 1, true), carbon); rm.rotation.z = Math.PI / 2; spin.add(rm);
    const disc = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.035, 32), metal); disc.rotation.z = Math.PI / 2; spin.add(disc);
    const bk = mesh(new THREE.CylinderGeometry(0.232, 0.232, 0.02, 32), dark, -s * h * 0.5); bk.rotation.z = Math.PI / 2; spin.add(bk);
    const o = s * h * 0.7;
    for (let i = 0; i < 10; i++) { const b = box(0.02, 0.21, 0.026, metal, o, 0, 0), k = new THREE.Group(); b.position.y = 0.125; k.rotation.x = i / 10 * Math.PI * 2; k.add(b); spin.add(k); }
    const lip = mesh(new THREE.TorusGeometry(0.232, 0.007, 8, 48), yellow, s * h * 0.86); lip.rotation.y = Math.PI / 2; spin.add(lip);
    const nut = mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.06, 6), yellow, o); nut.rotation.z = -s * Math.PI / 2; spin.add(nut);
    for (let i = 0; i < 2; i++) {
      const a = new THREE.Mesh(new THREE.RingGeometry(0.278, 0.302, 48, 1, i * Math.PI + 0.35, Math.PI - 0.7), band);
      a.position.x = s * (h + 0.002); a.rotation.y = s * Math.PI / 2; spin.add(a);
    }
    wheels.push(spin);
    // sospensioni
    const X = s * (0.95 - w), I = s * (z > 0 ? 0.17 : 0.1), zz = z > 0 ? 1 : -1, A = part(s * ex * 0.45, 0.02, zz * 0.15);
    for (const [y, yi] of [[0.46, 0.44], [0.24, 0.25]]) for (const d of [0.2, -0.2]) A.add(rod(V(X, y, z), V(I, yi, z + d), 0.012));
    A.add(rod(V(X, 0.25, z), V(I, 0.45, z - 0.05), 0.012), rod(V(X, 0.34, z + zz * 0.1), V(I, 0.33, z + zz * 0.18), 0.01));
  };
  wheel(1, 1.7, 0.28, 0.62); wheel(-1, 1.7, 0.28, 0.62); wheel(1, -1.7, 0.375, 0.7); wheel(-1, -1.7, 0.375, 0.7);
  for (const p of parts) p.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial) o.castShadow = false; });

  // Quote: passo e larghezza
  const dims = new THREE.Group(), dm = new THREE.MeshBasicMaterial({ color: 0xffd21a, transparent: true, depthWrite: false }); scene.add(dims);
  const dl = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, d), dm); m.position.set(x, 0.012, z); dims.add(m); };
  dl(0.022, 3.4, 1.3, 0); dl(0.26, 0.022, 1.3, 1.7); dl(0.26, 0.022, 1.3, -1.7);
  dl(1.9, 0.022, 0, 2.95); dl(0.022, 0.26, 0.95, 2.95); dl(0.022, 0.26, -0.95, 2.95);

  setColor('#e10600', '#ffd21a');
  if (document.fonts && document.fonts.load) document.fonts.load('italic 700 40px "Titillium Web"').then(() => drawFin('#' + paint.color.getHexString())).catch(() => {});

  /* ---------- pista di notte ---------- */
  const roadT = tex(512, 512, (g, w, h) => {
    g.fillStyle = '#3a3b43'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) { const v = 40 + Math.random() * 50; g.fillStyle = `rgba(${v},${v},${v + 6},.5)`; g.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6); }
    for (const x of [0.32, 0.62]) { const q = g.createLinearGradient(w * (x - 0.1), 0, w * (x + 0.1), 0); q.addColorStop(0, 'rgba(8,8,12,0)'); q.addColorStop(0.5, 'rgba(8,8,12,.5)'); q.addColorStop(1, 'rgba(8,8,12,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
  });
  roadT.wrapS = roadT.wrapT = THREE.RepeatWrapping; roadT.repeat.set(4, 30);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(24, 180), new THREE.MeshStandardMaterial({ map: roadT, color: 0x8f8f98, roughness: 0.94, metalness: 0 }));
  road.rotation.x = -Math.PI / 2; road.receiveShadow = true; scene.add(road);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 6.2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex(128, 256, (g, w, h) => {
    g.filter = 'blur(12px)'; g.fillStyle = 'rgba(0,0,0,.95)'; g.fillRect(28, 26, w - 56, h - 52);
  }) }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.006; scene.add(blob);

  const kerbT = tex(64, 128, (g) => { g.fillStyle = '#d8d8de'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#e10600'; g.fillRect(0, 0, 64, 64); });
  kerbT.wrapT = THREE.RepeatWrapping; kerbT.repeat.set(1, 60);
  const wallT = tex(2048, 128, (g, w) => {
    const c = [['#e10600', '#fff', 'F1GRAPHIC'], ['#ffd21a', '#0c0c13', 'A O B?'], ['#f2f3f7', '#0c0c13', 'TU COSA FAI?'], ['#1b1c26', '#fff', 'BOX, BOX!']], q = w / 4;
    c.forEach(([b, f, t], i) => { g.fillStyle = b; g.fillRect(i * q, 0, q, 128); g.fillStyle = f; g.font = 'italic 900 72px "Titillium Web",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, i * q + q / 2, 68, q - 50); });
  });
  wallT.wrapS = THREE.RepeatWrapping; wallT.repeat.set(6, 1);
  const crowdT = tex(1024, 256, (g, w, h) => {
    g.fillStyle = '#0e0f17'; g.fillRect(0, 0, w, h);
    const c = ['#7d2a28', '#8a7a2f', '#39508f', '#6d707c', '#40424d', '#2b2d38'];
    for (let y = 8; y < h; y += 13) for (let x = 0; x < w; x += 9) if (Math.random() < 0.8) { g.fillStyle = c[Math.random() * c.length | 0]; g.fillRect(x + Math.random() * 3, y + Math.random() * 3, 5, 6); }
  });
  crowdT.wrapS = THREE.RepeatWrapping; crowdT.repeat.set(7, 1);
  const wallMs = [], crowdMs = [];
  for (const s of [1, -1]) {
    const k = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 180), new THREE.MeshStandardMaterial({ map: kerbT, color: 0xa0a0a0, roughness: 0.9 })); k.rotation.x = -Math.PI / 2; k.position.set(s * 6.4, 0.01, 0); scene.add(k);
    const wt = wallT.clone(), w = new THREE.Mesh(new THREE.PlaneGeometry(180, 1.1), new THREE.MeshBasicMaterial({ map: wt, color: 0x6a6a72 })); w.rotation.y = -s * Math.PI / 2; w.position.set(s * 9.5, 0.55, 0); scene.add(w); wallMs.push([wt, s]);
    const ct = crowdT.clone(), c = new THREE.Mesh(new THREE.PlaneGeometry(180, 7), new THREE.MeshBasicMaterial({ map: ct, color: 0xb0b0b8 })); c.rotation.set(0, -s * Math.PI / 2, 0); c.rotateX(-0.5); c.position.set(s * 14.5, 4.6, 0); scene.add(c); crowdMs.push([ct, s]);
  }
  const GAP = 14, NP = 12, lampPos = [];
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.1, 9, 8), carbon, NP * 2); poles.frustumCulled = false;
  const heads = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 0.34, 0.3), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), NP * 2); heads.frustumCulled = false;
  const glowT = tex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, 'rgba(225,232,255,.9)'); q.addColorStop(0.18, 'rgba(180,198,255,.34)'); q.addColorStop(1, 'rgba(120,150,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const glowG = new THREE.BufferGeometry(); glowG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 6), 3));
  const glow = new THREE.Points(glowG, new THREE.PointsMaterial({ map: glowT, size: 6.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); glow.frustumCulled = false;
  scene.add(poles, heads, glow);
  const M = new THREE.Matrix4();
  const placeLamps = off => {
    let i = 0; const cam = Math.abs(camera.position.x) > 6 ? Math.sign(camera.position.x) : 0;
    for (const s of [1, -1]) for (let k = 0; k < NP; k++) {
      const hide = s === cam ? -500 : 0, z = hide + ((k * GAP - off) % (GAP * NP) + GAP * NP) % (GAP * NP) - GAP * NP / 2, x = s * 11;
      poles.setMatrixAt(i, M.makeTranslation(x, 4.5, z)); heads.setMatrixAt(i, M.makeTranslation(x - s * 0.7, 9, z)); glowG.attributes.position.setXYZ(i, x - s * 0.7, 9, z); i++;
    }
    poles.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = glowG.attributes.position.needsUpdate = true;
  };

  /* ---------- inquadrature, una per capitolo ---------- */
  // az 0 = davanti; w = quanto mondo deve stare in larghezza su schermo stretto
  const SHOT = [
    { az: 38, el: 7, d: 9, t: [0, 0.42, 0.1], v: 1, e: 0, c: 0, q: 0, w: 4.2 },
    { az: 30, el: 15, d: 5.4, t: [0, 0.3, 1.9], v: 1, e: 0, c: 0, q: 0, w: 2.6 },
    { az: 52, el: 24, d: 5.6, t: [0, 0.62, 0.25], v: 0.6, e: 0, c: 0, q: 0, w: 2.2 },
    { az: 122, el: 30, d: 7, t: [0, 0.6, -0.75], v: 0, e: 0, c: 1, q: 0, w: 3.3 },
    { az: 72, el: 8, d: 5, t: [0.8, 0.4, 1.35], v: 0.35, e: 0, c: 0, q: 0, w: 2 },
    { az: 58, el: 40, d: 10.4, t: [0.15, 0.1, 0.25], v: 0, e: 0, c: 0, q: 1, w: 6 },
    { az: 150, el: 13, d: 6.2, t: [0, 0.62, -1.9], v: 1, e: 0, c: 0, q: 0, w: 2.4 },
    { az: 48, el: 21, d: 11.4, t: [0, 0.55, 0], v: 0, e: 1, c: 0, q: 0, w: 6.3 }];
  const S = { pos: 0, straight: 0, explode: 0.75, yaw: 0, yawV: 0 };
  const now = { az: 62, el: 2.5, d: 5.2, tx: 0, ty: 0.4, tz: 1, v: 1, e: 0, c: 0, q: 0, w: 5, m: 0 };
  if (still) { const s = SHOT[0]; Object.assign(now, { az: s.az, el: s.el, d: s.d, tz: s.t[2], ty: s.t[1] }); }
  let W = 1, H = 1, off = 0, last = 0, on = true, running = false, slow = 0, frames = 0;

  const size = () => {
    W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return;
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); camera.aspect = W / H; kick();
  };
  const L = labels.map(l => ({ el: l.el, at: V(...l.at), part: { fw, halo, tub, engine, battery, floor, rw, driver }[l.part] || (l.part === 'wheel' ? parts.find(p => p.children[0] === wheels[0]) : null), kind: l.kind }));
  const tmp = V(0, 0, 0);

  const frame = ms => {
    const dt = Math.min(0.05, (ms - last) / 1000 || 0.016); last = ms;
    if (dt > 0.034 && ++slow > 45 && dpr > 1) { dpr = Math.max(1, dpr - 0.4); slow = 0; size(); }
    const i = clamp(Math.floor(S.pos), 0, SHOT.length - 1), j = Math.min(i + 1, SHOT.length - 1);
    let k = clamp((S.pos - i - 0.25) / 0.5, 0, 1); k = k * k * (3 - 2 * k); if (still) k = k > 0.5 ? 1 : 0;
    const a = SHOT[i], b = SHOT[j], mix = still ? 1 : 1 - Math.exp(-dt * 5.5), slowMix = still ? 1 : 1 - Math.exp(-dt * 2.6);
    const m = frames < 2 && !still ? 0 : (ms < introEnd ? slowMix : mix);
    const to = (key, v) => { now[key] = lerp(now[key], v, m); };
    for (const q of ['az', 'el', 'd', 'c', 'q', 'w']) to(q, lerp(a[q], b[q], k));
    ['tx', 'ty', 'tz'].forEach((q, n) => to(q, lerp(a.t[n], b.t[n], k)));
    to('e', lerp(a.e, b.e, k) * S.explode); to('m', S.straight);
    now.v = lerp(now.v, still ? 0 : lerp(a.v, b.v, k), still ? 1 : 1 - Math.exp(-dt * 2.2));

    if (!drag) { S.yaw += S.yawV * dt; S.yawV *= Math.exp(-dt * 3.2); }
    const mob = W < 861, asp = mob ? W / (H * 0.56) : W * 0.6 / H;
    const need = now.w / (2 * Math.tan(15 * RAD) * W / H) * (mob ? 1.06 : 1.5);
    const dist = Math.max(now.d, need), az = (now.az + S.yaw) * RAD, el = now.el * RAD;
    camera.position.set(now.tx + Math.sin(az) * Math.cos(el) * dist, Math.max(0.14, now.ty + Math.sin(el) * dist), now.tz + Math.cos(az) * Math.cos(el) * dist);
    camera.lookAt(now.tx, now.ty, now.tz);
    camera.setViewOffset(W, H, mob ? 0 : -W * 0.215, mob ? H * 0.2 : 0, W, H);
    scene.fog.near = 14 + Math.max(0, dist - 9); scene.fog.far = 62 + Math.max(0, dist - 9);

    const move = now.v * 46 * dt; off += move;
    roadT.offset.y = -(off / 6) % 1; kerbT.offset.y = -(off / 3) % 1;
    for (const [t, s] of wallMs) t.offset.x = (s * off / 30) % 1;
    for (const [t, s] of crowdMs) t.offset.x = (s * off / 25.7) % 1;
    placeLamps(off);
    for (const w of wheels) w.rotation.x += move / 0.355 * 0.4;
    car.position.y = now.v > 0.05 ? Math.sin(ms * 0.031) * 0.0025 * now.v : 0;
    for (const p of parts) p.position.copy(p.userData.ex).multiplyScalar(now.e);
    cover.position.y += now.c * 0.62; cover.position.z -= now.c * 0.15; engine.position.y += now.c * 0.1;
    cell.emissiveIntensity = 0.5 + 0.9 * Math.max(now.c, now.e);
    for (const f of flapF) f.rotation.x = f.userData.a * (1 - now.m * 0.82);
    for (const f of flapR) f.rotation.x = f.userData.a * (1 - now.m * 0.88);
    dims.visible = now.q > 0.02; dm.opacity = now.q;
    rain.visible = now.v < 0.1 || Math.floor(ms / 160) % 2 === 0;
    renderer.render(scene, camera);

    for (const l of L) {
      const vis = l.kind === 'dim' ? now.q : l.kind === 'pu' ? now.c : clamp((now.e - 0.35) * 5, 0, 1) * (lerp(a.e, b.e, k) > 0.9 ? 1 : 0);
      if (vis < 0.4) { l.el.style.opacity = 0; continue; }
      tmp.copy(l.at); if (l.part) tmp.add(l.part.position); tmp.project(camera);
      l.el.style.opacity = vis; l.el.style.transform = `translate(${((tmp.x + 1) / 2 * W).toFixed(1)}px,${((1 - tmp.y) / 2 * H).toFixed(1)}px) translate(-50%,-50%)`;
    }
    frames++;
    if (still && !drag) stop();
  };
  let introEnd = Infinity;
  const stop = () => { running = false; renderer.setAnimationLoop(null); };
  const kick = () => { if (on && !document.hidden && !running) { running = true; last = performance.now(); if (introEnd === Infinity) introEnd = last + 2600; renderer.setAnimationLoop(frame); } };

  let drag = null;
  stage.parentNode.addEventListener('pointerdown', e => { if (e.button || e.target.closest('button,a,input,label')) return; drag = { x: e.clientX, t: e.timeStamp }; S.yawV = 0; });
  window.addEventListener('pointermove', e => { if (!drag) return; const d = (e.clientX - drag.x) * -0.35, t = Math.max(8, e.timeStamp - drag.t); S.yaw += d; S.yawV = clamp(d / t * 1000, -260, 260); drag = { x: e.clientX, t: e.timeStamp }; kick(); });
  const end = () => { drag = null; if (still) S.yawV = 0; };
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver(r => { on = r[r.length - 1].isIntersecting; on ? kick() : stop(); }).observe(stage);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : kick());
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); stage.classList.remove('ok'); });
  size();

  let chapter = 0;
  return {
    vai(p) { S.pos = p; const c = Math.round(p); if (c !== chapter) { chapter = c; S.yaw = ((S.yaw + 180) % 360 + 360) % 360 - 180; S.yawV = 0; const y0 = S.yaw, t0 = performance.now(); const ease = t => { if (drag) return; const k = clamp((t - t0) / 500, 0, 1); S.yaw = y0 * (1 - k); if (k < 1) requestAnimationFrame(ease); }; if (y0) still ? S.yaw = 0 : requestAnimationFrame(ease); } kick(); },
    rettilineo(v) { S.straight = v ? 1 : 0; kick(); },
    smonta(v) { S.explode = v; kick(); },
    gira(d) { S.yaw += d; kick(); },
    colore(h, t) { setColor(h, t); kick(); },
    gomma(h) { band.color.set(h); kick(); }
  };
}
