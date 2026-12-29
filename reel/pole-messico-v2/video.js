import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { auto } from './auto.js';
import D from './dati.json';

const W = 1080, H = 1920, RED = '#ff2a20', TEAL = '#2be3cc', YEL = '#ffd21a', SOFT = '#c3c8d6', GRN = '#3dff8b';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = t => 1 - (1 - clamp(t)) ** 3, io = t => (t = clamp(t), t * t * (3 - 2 * t));
const back = t => { t = clamp(t); const c = 2.2; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const ms = v => Math.round(v * 1000), V3 = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- tempi ---------- */
const PAD = [.35, .3, .5, .35, .75, .75, .5, .3, 1.7], T = [0], VO = [], LEAD = .2;
D.vo.forEach((l, i) => { VO.push(T[i] + (i ? LEAD : .35)); T.push(VO[i] + l.dur + PAD[i]); });
const parola = (i, re) => VO[i] + D.vo[i].w.find(w => re.test(w[0]))[1];
const g1 = ms(D.rus.s1 - D.ham.s1), g2 = g1 + ms(D.rus.s2 - D.ham.s2), g3 = ms(D.rus.time - D.ham.time);
if (g2 + ms(D.rus.s3 - D.ham.s3) !== g3) throw Error('i settori non tornano');
const METRI = g3 / 1000 * D.ham.vfl / 3.6;
const COLPO = [parola(2, /^25/), parola(3, /^22/), parola(4, /^6/)]; // quando esce il distacco

/* ---------- telemetria ---------- */
const cerca = (a, x) => { let l = 0, h = a.length - 1; while (h - l > 1) { const m = l + h >> 1; a[m] <= x ? l = m : h = m; } return l; };
const val = (k, c, x, asse = 'time') => { const t = D.tel[k], i = cerca(t[asse], x), a = t[asse][i], b = t[asse][i + 1], f = b > a ? clamp((x - a) / (b - a)) : 0; return c === 'gear' ? t[c][f > .5 ? i + 1 : i] : lerp(t[c][i], t[c][i + 1], f); };
// posizione lisciata: la telemetria arriva a circa 4 Hz
const sH = t => { let a = 0, w = 0; for (let k = -4; k <= 4; k++) { const q = Math.exp(-k * k / 6); a += q * val('H', 's', t + k * .09); w += q; } return a / w; };

/* ---------- circuito reale ---------- */
const L = D.L, n = D.P.length, PT = D.P.map(([x, y]) => V3(x, 0, -y));
const wrap = i => ((i % n) + n) % n;
const pt = s => { const f = ((s / L * n) % n + n) % n, i = Math.floor(f); return PT[i].clone().lerp(PT[wrap(i + 1)], f - i); };
const dir = (s, d = 5) => pt(s + d).sub(pt(s - d)).normalize();
const lat = f => V3(-f.z, 0, f.x); // destra del senso di marcia
const TR = PT.map((_, i) => { const f = PT[wrap(i + 2)].clone().sub(PT[wrap(i - 2)]).normalize(); return { f, r: lat(f) }; });
const CURV = PT.map((_, i) => { const a = TR[wrap(i - 4)].f, b = TR[wrap(i + 4)].f; return (a.x * b.z - a.z * b.x) / (16 * L / n / 2); });
const libero = (p, i, d) => { for (let j = 0; j < n; j += 3) { const q = PT[j]; if ((q.x - p.x) ** 2 + (q.z - p.z) ** 2 < d * d) return false; } return true; };

const gl = document.createElement('canvas'), RD = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true });
RD.setSize(W * Q, H * Q, false); RD.toneMapping = THREE.NeutralToneMapping; RD.toneMappingExposure = 1.2; RD.shadowMap.enabled = true;
const NIGHT = 0x0b0c14, sc = new THREE.Scene(); sc.background = new THREE.Color(NIGHT); sc.fog = new THREE.Fog(NIGHT, 60, 330);
sc.environment = new THREE.PMREMGenerator(RD).fromScene(new RoomEnvironment(), .04).texture; sc.environmentIntensity = .55;
const cam = new THREE.PerspectiveCamera(40, W / H, .15, 900);
const key = new THREE.SpotLight(0xfff3e0, 620, 60, .6, .7, 2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0006; key.shadow.normalBias = .02;
const rim = new THREE.DirectionalLight(0x9db4ff, 1.3); rim.position.set(-6, 5, -7); const fill = new THREE.HemisphereLight(0xaebcff, 0x22232c, .9); sc.add(key, key.target, rim, rim.target, fill);

const tex = (w, h, f, rs = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rs) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
// nastro lungo la pista tra due scostamenti laterali
const nastro = (o1, h1, o2, h2, rip, mat, ok, sc2 = sc) => {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) { const k = wrap(i), p = PT[k], r = TR[k].r, u = i * L / n / rip; for (const [o, h, v] of [[o1, h1, 0], [o2, h2, 1]]) { pos.push(p.x + r.x * o, h, p.z + r.z * o); uv.push(u, v); } }
  for (let i = 0; i < n; i++) if (!ok || ok(i)) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; sc2.add(m); return m;
};
const DS = THREE.DoubleSide, asf = tex(512, 512, (g, w, h) => { g.fillStyle = '#4b4c55'; g.fillRect(0, 0, w, h); for (let i = 0; i < 30000; i++) { const v = 50 + Math.random() * 60; g.fillStyle = `rgba(${v},${v},${v + 6},.5)`; g.fillRect(Math.random() * w, Math.random() * h, 5, 1.4); }
  const q = g.createLinearGradient(0, h * .22, 0, h * .78); q.addColorStop(0, 'rgba(6,6,10,0)'); q.addColorStop(.5, 'rgba(6,6,10,.55)'); q.addColorStop(1, 'rgba(6,6,10,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
nastro(-6.6, .02, 6.6, .02, 14, new THREE.MeshStandardMaterial({ map: asf, roughness: .78, metalness: .05, side: DS }));
const bianco = new THREE.MeshBasicMaterial({ color: 0xd9dce6, side: DS }); nastro(-6.55, .03, -6.3, .03, 10, bianco); nastro(6.3, .03, 6.55, .03, 10, bianco);
const kt = tex(128, 8, g => { g.fillStyle = '#eceef4'; g.fillRect(0, 0, 128, 8); g.fillStyle = '#e10600'; g.fillRect(0, 0, 64, 8); }), km = new THREE.MeshStandardMaterial({ map: kt, roughness: .7, side: DS });
const inCurva = i => { for (let k = -8; k <= 8; k += 2) if (Math.abs(CURV[wrap(i + k)]) > .006) return true; return false; };
nastro(-8, .05, -6.55, .03, 3, km, inCurva); nastro(6.55, .03, 8, .05, 3, km, inCurva);
const terra = tex(256, 256, (g, w, h) => { g.fillStyle = '#20222b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 24 + Math.random() * 26; g.fillStyle = `rgb(${v},${v + 3},${v + 6})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }); terra.repeat.set(260, 260);
const suolo = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), new THREE.MeshStandardMaterial({ map: terra, roughness: 1 })); suolo.rotation.x = -Math.PI / 2; suolo.position.set(500, 0, 380); sc.add(suolo);
const ads = tex(4096, 128, (g, w) => { [['#e10600', '#fff', 'F1GRAPHIC'], ['#ffd21a', '#0c0c13', '9 MILLESIMI'], ['#f2f3f7', '#0c0c13', 'MESSICO 2026'], ['#1b1c26', '#fff', 'POLE POSITION'], ['#2be3cc', '#0c0c13', 'F1GRAPHIC'], ['#e10600', '#fff', 'GIRO VELOCE']].forEach(([b, f, t], i) => { const q = w / 6; g.fillStyle = b; g.fillRect(i * q, 0, q, 128); g.fillStyle = f; g.font = 'italic 900 84px "Titillium Web"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, i * q + q / 2, 70); }); });
const folla = tex(1024, 256, (g, w, h) => { g.fillStyle = '#10111b'; g.fillRect(0, 0, w, h); const c = ['#c2413d', '#cfae35', '#4a6bc9', '#9a9fb0', '#5a5d6b', '#33363f', '#2b8f83']; for (let y = 6; y < h; y += 13) for (let x = 0; x < w; x += 9) if (Math.random() < .82) { g.fillStyle = c[Math.random() * c.length | 0]; g.fillRect(x + Math.random() * 3, y + Math.random() * 3, 5, 6); } });
const pos = (i, o) => PT[wrap(i)].clone().addScaledVector(TR[wrap(i)].r, o);
for (const s of [-1, 1]) {
  const ow = 15 * s, os = 19 * s, w = PT.map((_, i) => libero(pos(i, ow), i, 13.8)), st = PT.map((_, i) => libero(pos(i, os), i, 17.5) && libero(pos(i, 30 * s), i, 24));
  const adsS = s < 0 ? ads : ads.clone(); if (s > 0) { adsS.repeat.x = -1; adsS.needsUpdate = true; }
  const wm = new THREE.MeshBasicMaterial({ map: adsS, color: 0xa8a8b0, side: DS }); nastro(ow, 0, ow, 1.25, 54, wm, i => w[i] && w[wrap(i + 1)]);
  nastro(os, 1.4, 30 * s, 9.5, 34, new THREE.MeshBasicMaterial({ map: folla, color: 0x9a9aa6, side: DS }), i => st[i] && st[wrap(i + 1)] && i % 90 < 78);
  nastro(30 * s, 13, 21 * s, 12, 10, new THREE.MeshBasicMaterial({ color: 0x1c1e2a, side: DS }), i => st[i] && st[wrap(i + 1)] && i % 90 < 78);
}
const lampi = []; for (let i = 0; i < n; i += 18) for (const s of [-1, 1]) { const p = pos(i, 17 * s); if (libero(p, i, 15.5)) lampi.push([p, TR[i].f]); }
const M = new THREE.Matrix4(), pali = new THREE.InstancedMesh(new THREE.CylinderGeometry(.08, .13, 11, 6), new THREE.MeshStandardMaterial({ color: 0x3a3c47 }), lampi.length), teste = new THREE.InstancedMesh(new THREE.BoxGeometry(2, .4, .4), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), lampi.length);
lampi.forEach(([p, f], i) => { M.makeTranslation(p.x, 5.5, p.z); pali.setMatrixAt(i, M); M.makeRotationY(Math.atan2(f.x, f.z)); M.setPosition(p.x, 11, p.z); teste.setMatrixAt(i, M); });
const alo = tex(128, 128, g => { const q = g.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, 'rgba(235,240,255,.95)'); q.addColorStop(.18, 'rgba(180,198,255,.35)'); q.addColorStop(1, 'rgba(120,150,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }, false);
const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(lampi.flatMap(([p]) => [p.x, 11, p.z]), 3)); const aloni = new THREE.Points(gg, new THREE.PointsMaterial({ map: alo, size: 11, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
pali.frustumCulled = teste.frustumCulled = aloni.frustumCulled = false; sc.add(pali, teste, aloni);
// traguardo a scacchi
const SF = 15.8, fl = new THREE.Mesh(new THREE.PlaneGeometry(13, .8), new THREE.MeshBasicMaterial({ map: tex(520, 48, (g) => { for (let x = 0; x < 22; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? '#fff' : '#111'; g.fillRect(x * 24, y * 24, 24, 24); } }, false) }));
const FD = dir(SF, 20), FR = lat(FD), FP = pt(SF); fl.rotation.set(-Math.PI / 2, 0, Math.atan2(FD.x, FD.z)); fl.rotation.order = 'YXZ'; fl.rotation.set(-Math.PI / 2, Math.atan2(FD.x, FD.z), 0); fl.position.copy(FP).addScaledVector(FD, .4).setY(.035); sc.add(fl);

/* ---------- auto ---------- */
const A = auto(sc, '#e10600', '#ffd21a', '44'), B = auto(sc, '#8f98a8', '#12c9b4', '63');
const metti = (o, s, lane, off, st, freno, piega = 0) => {
  const f = dir(s, 3), p = pt(s).addScaledVector(lat(dir(s, 8)), lane); o.car.position.set(p.x, .02, p.z); o.car.rotation.set(freno * .012, Math.atan2(f.x, f.z), piega * .02, 'YXZ');
  for (const w of o.wheels) w.rotation.x = off / .355; for (const q of o.flapF) q.rotation.x = q.userData.a * (1 - st * .82); for (const q of o.flapR) q.rotation.x = q.userData.a * (1 - st * .88);
  o.discM.emissive.set(0xff4a10); o.discM.emissiveIntensity = freno * 5; o.car.visible = true;
};
const inSM = s => { const i = wrap(Math.round(s / L * n)); return D.sm.some(([a, b]) => a <= b ? i >= a && i <= b : i >= a || i <= b); };
let calore = 0;

/* ---------- regia: ogni scena in pista e un pezzo di giro a velocita reale ---------- */
// [durata relativa, avanti, destra, alto,  verso: avanti, destra, alto,  fov]  da -> a
const RIP = {
  2: { t0: D.staccata - (VO[2] - T[2]) - D.vo[2].w[4][1], sh: [
    [1.5, [-11, 0, 2.6], [8, 0, .8], 50, [-8, .4, 1.5], [9, 0, .8], 58],
    [1.7, [8.6, -8, 1.1], [.2, 0, .5], 48, [7.4, -6.6, .7], [.4, 0, .5], 44],
    [1.5, [4, 10.5, 1.3], [0, 0, .5], 46, [10.5, 6.5, 1.5], [0, 0, .5], 44],
    [1.6, [-9, -2, 9], [3, 0, 0], 46, [-7, 2, 6.5], [4, 0, 0], 50],
    [9, [13, -2.5, 1.5], [0, 0, .4], 42, [11, 2.5, 1], [0, 0, .4], 42]] },
  3: { t0: null, s0: 2440, sh: [
    [1.6, [-13, 0, 10], [8, 0, 0], 48, [-10, 0, 6], [9, 0, 0], 54],
    [1.4, [4, 9.5, 1.1], [0, 0, .5], 48, [-5, 8.5, 1.1], [.6, 0, .5], 48],
    [1.4, [-7.5, 0, 1.6], [9, 0, .7], 60, [-6.5, 0, 1.3], [9, 0, .7], 62],
    [9, [14, 3, 2.2], [0, 0, .4], 40, [11.5, -3.5, 1.2], [0, 0, .4], 42]] },
  4: { t0: null, s0: 3775, sh: [
    [1.3, [11, -6, 1.4], [0, 0, .4], 44, [9.8, -4.5, .9], [0, 0, .4], 44],
    [9, [-10, 2, 5], [6, 0, 0], 50, [-8, -2, 1.8], [8, 0, .8], 58]] } };
const tDaS = s => { let a = 0, b = 76; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; sH(m) < s ? a = m : b = m; } return a; };
for (const k in RIP) if (RIP[k].s0) RIP[k].t0 = tDaS(RIP[k].s0);
const taglio = (s, u) => { let a = 0; for (const [i, q] of RIP[s].sh.entries()) { if (u < a + q[0] || i === RIP[s].sh.length - 1) return [q, clamp((u - a) / Math.min(q[0], T[s + 1] - T[s] - a)), i, u - a]; a += q[0]; } };
const rumore = (t, k) => Math.sin(t * 61 + k * 9) * .5 + Math.sin(t * 97 + k * 4) * .5;
const mira = (P, G, fov, sy = 230) => { cam.up.set(0, 1, 0); cam.fov = fov; cam.position.copy(P); cam.lookAt(G); cam.setViewOffset(W, H, 0, sy, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
const luce = (c, f) => { const r = lat(f); key.position.copy(c).addScaledVector(r, 7).addScaledVector(f, 5).setY(15); key.target.position.copy(c); key.target.updateMatrixWorld(); };
const distInt = lt => lt < D.ham.s1 ? lerp(0, g1, lt / D.ham.s1) : lt < D.ham.s1 + D.ham.s2 ? lerp(g1, g2, (lt - D.ham.s1) / D.ham.s2) : lerp(g2, g3, (lt - D.ham.s1 - D.ham.s2) / D.ham.s3);

const pista = (t, s) => {
  const u = t - T[s], lt = RIP[s].t0 + u, x = sH(lt), v = val('H', 'speed', lt) / 3.6, gap = distInt(lt) / 1000 * v, i = wrap(Math.round(x / L * n));
  const fr = val('H', 'brake', lt) > .5 ? 1 : 0, sm = inSM(x) && !fr && val('H', 'throttle', lt) > 60 ? 1 : 0, piega = clamp(CURV[i] * v * v / 25, -1, 1);
  metti(A, x, -1.45, x, sm, fr, piega); metti(B, x - gap, 1.45, x, sm, val('R', 'brake', x, 's') > .5 ? 1 : 0, piega);
  const [q, k] = taglio(s, u), e = io(k), f = dir(x, 16), r = lat(f), c = pt(x);
  const m = (a, b) => { const z = a.map((w, j) => lerp(w, b[j], e)); return c.clone().addScaledVector(f, z[0]).addScaledVector(r, z[1]).setY(Math.max(.25, z[2])); };
  const P = m(q[1], q[4]), G = m(q[2], q[5]), am = .012 * (v / 90) + fr * .02; P.y += rumore(t, 1) * am; P.addScaledVector(r, rumore(t, 2) * am); luce(c, f); mira(P, G, lerp(q[3], q[6], e), q[1][0] < -3 ? 220 : 10);
};
// traguardo: auto che arrivano, tempo che rallenta e si ferma
const arrivo = (t, s) => {
  const u = t - T[s], hook = s === 0, stop = hook ? .75 : 1.0, z = (hook ? -17 : -70) * Math.max(0, 1 - u / stop) ** 1.7, x = SF + z - 2.66;
  metti(A, x, -1.45, z, 1, 0); metti(B, x - METRI, 1.45, z, 1, 0); const c = FP.clone().addScaledVector(FD, -1.6); luce(c, FD);
  const at = (a, r, y) => FP.clone().addScaledVector(FD, a).addScaledVector(FR, r).setY(y);
  if (hook) { const k = ease((u - .25) / 2.6), an = lerp(-.45, .55, k), R = lerp(17, 14.5, k); mira(at(-1.5 + Math.cos(an) * R, Math.sin(an) * R, lerp(1, 3, k)), at(lerp(-6, -2.2, ease(u / .75)), 0, .5), 40, -330); }
  else { const k = io((u - .7) / 1.5); const P = at(lerp(6, -2.05, k), lerp(-7, 0, k), lerp(1.2, 21, k)); cam.up.copy(V3(0, 1, 0).lerp(FD, k).normalize()); cam.fov = lerp(42, 26, k); cam.position.copy(P); cam.lookAt(at(lerp(-1, -2.1, k), 0, lerp(.5, 0, k))); cam.setViewOffset(W, H, 0, lerp(0, -290, k), W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
};
const eroe = (t, s) => { // giro d'onore attorno all'auto, in movimento sul rettilineo
  const u = t - T[s], x = 260 + u * 62; metti(A, x, s === 7 ? 0 : -1.6, x, u > .9 ? 1 : 0, 0); metti(B, x - (s === 7 ? 0 : 3.5), 1.7, x, 1, 0); B.car.visible = s !== 7;
  const f = dir(x, 20), r = lat(f), c = pt(x), an = s === 7 ? lerp(-2.4, -.5, ease(u / 3.4)) : lerp(.5, .15, u / 4), R = s === 7 ? lerp(8, 9.5, ease(u / 3)) : 12; luce(c, f);
  mira(c.clone().addScaledVector(f, Math.cos(an) * R).addScaledVector(r, Math.sin(an) * R).setY(lerp(.7, 1.7, ease(u / 3)) + rumore(t, 1) * .012), c.clone().setY(.5), 42, -330);
};

/* ---------- mappa: muro della velocita ---------- */
const mp = new THREE.Scene(); mp.background = new THREE.Color(0x080910); const K = .01, BB = new THREE.Box3().setFromPoints(PT), CC = BB.getCenter(V3(0, 0, 0));
const mpt = (i, y = 0) => { const p = PT[wrap(i)]; return V3((p.x - CC.x) * K, y, (p.z - CC.z) * K); }, VEL = PT.map((_, i) => val('H', 'speed', i * L / n, 's'));
const scala = v => { const c = [[60, 0x2447ff], [130, 0x12c9d8], [210, 0x3dff8b], [285, 0xffd21a], [350, 0xff2a20]]; for (let i = 1; i < 5; i++) if (v <= c[i][0]) return new THREE.Color(c[i - 1][1]).lerp(new THREE.Color(c[i][1]), clamp((v - c[i - 1][0]) / (c[i][0] - c[i - 1][0]))); return new THREE.Color(c[4][1]); };
const HT = v => .12 + (v / 350) ** 1.5 * 3;
const muro = (f0, f1, op, add) => { const p = [], c = [], ix = []; for (let i = 0; i <= n; i++) { const v = VEL[wrap(i)], q = scala(v), h = HT(v); for (const f of [f0, f1]) { const a = mpt(i, f(h)); p.push(a.x, a.y, a.z); const d = f === f0 && add ? .12 : 1; c.push(q.r * d, q.g * d, q.b * d); } if (i < n) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: DS, transparent: true, opacity: op, depthWrite: !add, toneMapped: false })); mp.add(m); return m; };
const MU = [muro(() => 0, h => h, .62, true), muro(h => h - .045, h => h + .045, 1, false)];
const base = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(PT.filter((_, i) => i % 4 === 0).map((_, i) => mpt(i * 4)), true), 1400, .045, 6, true), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); mp.add(base);
const gr = new THREE.GridHelper(44, 44, 0x2b3150, 0x171b2e); gr.position.y = -.06; mp.add(gr);
const smM = D.sm.map(([a, b]) => { const p = [], len = wrap(b - a), ix = []; for (let j = 0; j <= len; j++) { const i = wrap(a + j), r = TR[i].r, q = mpt(i); for (const o of [.14, .34]) p.push(q.x + r.x * o, .01, q.z + r.z * o); if (j < len) { const k = j * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: GRN, side: DS, toneMapped: false })); mp.add(m); return m; });
const pal = [RED, TEAL].map(c => { const m = new THREE.Mesh(new THREE.SphereGeometry(.16, 20, 14), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); mp.add(m); return m; });
const mappa = t => {
  const u = t - T[1], k = io(u / 1.9), N = Math.floor(k * n); for (const m of MU) { m.geometry.setDrawRange(0, N * 6); m.scale.y = 1; } base.visible = true; base.geometry.setDrawRange(0, Math.floor(k * 1400) * 36);
  smM.forEach((m, i) => { m.visible = u > 2 + i * .15; });
  const dur = T[2] - T[1], lt = u < 1.9 ? null : (u - 1.9) / (dur - 1.9) * 40, x = lt === null ? k * L : sH(lt), i = x / L * n; pal.forEach((m, j) => { const a = mpt(Math.floor(i - j * 3)); m.position.set(a.x, .15, a.z); m.scale.setScalar(1.1 + .25 * Math.sin(t * 20)); });
  const an = lerp(-.95, .5, u / dur), R = lerp(25, 32, ease(u / 2.4)); cam.up.set(0, 1, 0); cam.fov = 42; cam.position.set(Math.sin(an) * R, lerp(12, 25, ease(u / 2.5)), Math.cos(an) * R); cam.lookAt(0, .4, 0); cam.setViewOffset(W, H, 0, -20, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
};
const proj = p => { const v = p.clone().project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };

/* ---------- tela, fuoco, scia ---------- */
const cv = document.getElementById('c'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
const pic = document.createElement('canvas'); pic.width = W / 6; pic.height = H / 6; const pc = pic.getContext('2d');
const scena3d = (t, s) => { if (s === 1) mappa(t); else if (RIP[s]) pista(t, s); else if (s === 0 || s === 6) arrivo(t, s); else eroe(t, s === 5 ? 8 : s); RD.render(s === 1 ? mp : sc, cam); };
const render3d = (t, s) => {
  if (s === 5) { sc.fog.near = 60; }
  const mossa = RIP[s] || s >= 7 || s === 5 || (s === 0 && t < .75) || (s === 6 && t - T[6] < 1), N = mossa ? SUB : 1;
  for (let k = 0; k < N; k++) { const q = Math.max(T[s], t - k / N / 48); scena3d(q, s); c.globalAlpha = 1 / (k + 1); c.drawImage(gl, 0, 0, W, H); } c.globalAlpha = 1; if (N > 1) scena3d(t, s);
  pc.filter = 'brightness(.75) contrast(2.1) blur(5px)'; pc.drawImage(cv, 0, 0, W / 6, H / 6); c.globalCompositeOperation = 'lighter'; c.globalAlpha = s === 1 ? .75 : .32; c.drawImage(pic, 0, 0, W, H); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
};

/* ---------- testo ---------- */
const F = (px, w = 900) => `${w} ${px}px "Titillium Web"`;
const tx = (s, x, y, px, { col = '#fff', al = 'left', sk = .19, w = 900, a = 1, st = 0 } = {}) => { c.save(); c.globalAlpha *= a; c.translate(x, y); c.transform(1, 0, -sk, 1, 0, 0); c.font = F(px, w); c.textAlign = al; if (st) { c.lineWidth = st; c.lineJoin = 'round'; c.strokeStyle = 'rgba(8,8,14,.95)'; c.strokeText(s, 0, 0); } c.fillStyle = col; c.fillText(s, 0, 0); const m = c.measureText(s).width; c.restore(); return m; };
const lab = (s, x, y, px, o = {}) => tx(s, x, y, px, { sk: 0, w: 700, col: SOFT, ...o });
const par = (x, y, w, h, col, a = 1) => { const d = h * .19; c.save(); c.globalAlpha *= a; c.fillStyle = col; c.beginPath(); c.moveTo(x + d, y); c.lineTo(x + w + d, y); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.fill(); c.restore(); };
const tag = (s, x, y, px, bg, fg) => { c.font = F(px); const w = c.measureText(s).width + px * .9; par(x, y, w, px * 1.36, bg); tx(s, x + px * .55, y + px * 1.05, px, { col: fg }); return w; };
const ent = (u, d, f) => { const k = ease((u - d) / .28); if (k <= 0) return; c.save(); c.globalAlpha = k; c.translate(-90 * (1 - k), 0); f(k); c.restore(); };
const slam = (u, d, x, y, f) => { const q = (u - d) / .22; if (q <= 0) return; const k = lerp(2.6, 1, ease(q)); c.save(); c.globalAlpha = clamp(q * 2); c.translate(x, y); c.scale(k, k); c.translate(-x, -y); f(); c.restore(); };
const pan = (x, y, w, h, a = .82) => { c.fillStyle = `rgba(10,11,18,${a})`; c.fillRect(x, y, w, h); };
const angoli = (x, y, w, h, col = '#ffffff88', l = 22) => { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); for (const [a, b, p, q] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { c.moveTo(a + p * l, b); c.lineTo(a, b); c.lineTo(a, b + q * l); } c.stroke(); };

/* ---------- cruscotto ---------- */
const X = 60, gio = { x: 60, y: 1250, w: 960, h: 390 };
const lato = (k, x, col, nome, lt, s) => {
  const g = c2 => k === 'H' ? val('H', c2, lt) : val('R', c2, s, 's'), v = g('speed'), rpm = g('rpm'), fr = g('brake') > .5, th = clamp(g('throttle') / 100), w = 440, y = gio.y;
  tag(nome, x, y + 18, 30, col, k === 'H' ? '#fff' : '#0c0c13');
  const led = Math.round(clamp((rpm - 7500) / 4600) * 14); for (let i = 0; i < 14; i++) { c.fillStyle = i < led ? (i < 5 ? GRN : i < 10 ? RED : '#7d7bff') : '#ffffff1f'; c.fillRect(x + 200 + i * 17, y + 26, 13, 26); }
  tx(Math.round(v), x + 242, y + 168, 124, { al: 'right' }); lab('km/h', x + 256, y + 166, 26);
  c.fillStyle = '#ffffff14'; c.fillRect(x + 338, y + 76, 100, 100); tx(g('gear'), x + 386, y + 160, 96, { al: 'center', sk: 0, col: YEL }); 
  [['GAS', th, GRN], ['FRENO', fr ? 1 : 0, RED]].forEach(([l, q, cc], i) => { const yy = y + 200 + i * 34; lab(l, x + 4, yy + 21, 23); c.fillStyle = '#ffffff1a'; c.fillRect(x + 90, yy, w - 92, 24); c.fillStyle = cc; c.fillRect(x + 90, yy, (w - 92) * q, 24); });
};
const cruscotto = (t, s) => {
  const u = t - T[s], lt = RIP[s].t0 + u, x = sH(lt), k = ease(u / .3); c.save(); c.translate(0, 90 * (1 - k)); c.globalAlpha = k;
  pan(gio.x, gio.y, gio.w, gio.h, .86); angoli(gio.x, gio.y, gio.w, gio.h); lato('H', gio.x + 22, RED, 'HAMILTON', lt, x); lato('R', gio.x + 498, TEAL, 'RUSSELL', lt, x);
  // oscilloscopio: velocita negli ultimi 260 m
  const x0 = gio.x + 22, w = gio.w - 44, y0 = gio.y + 284, h = 90, da = x - 260; c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.strokeStyle = '#ffffff12'; c.lineWidth = 2; for (let q = Math.ceil(da / 50) * 50; q < x + 40; q += 50) { const a = x0 + (q - da) / 300 * w; c.beginPath(); c.moveTo(a, y0); c.lineTo(a, y0 + h); c.stroke(); }
  for (const [kk, col] of [['R', TEAL], ['H', RED]]) { c.beginPath(); let yy, xx; for (let q = 0; q <= 70; q++) { const p = da + q / 70 * 260; xx = x0 + (p - da) / 300 * w; yy = y0 + h - 6 - (val(kk, 'speed', p, 's') - 60) / 295 * (h - 12); c.lineTo(xx, yy); } c.strokeStyle = col; c.lineWidth = 5; c.shadowColor = col; c.shadowBlur = 14; c.stroke(); c.beginPath(); c.arc(xx, yy, 8, 0, 7); c.fillStyle = '#fff'; c.fill(); c.shadowBlur = 0; }
  c.restore(); c.restore();
};
const mini = (t, s) => { // mappa piccola in alto a destra
  const x = sH(RIP[s].t0 + t - T[s]), B2 = BB.getSize(V3(0, 0, 0)), k = 250 / B2.x, P = i => { const p = PT[wrap(i)]; return [770 + (p.x - BB.min.x) * k, 190 + (p.z - BB.min.z) * k]; }, S1 = val('H', 's', D.ham.s1), S2 = val('H', 's', D.ham.s1 + D.ham.s2), est = [0, S1, S2, L];
  for (let q = 0; q < 3; q++) { c.beginPath(); for (let i = est[q] / L * n | 0; i <= est[q + 1] / L * n; i += 3) c.lineTo(...P(i)); c.strokeStyle = q === s - 2 ? '#fff' : '#ffffff44'; c.lineWidth = q === s - 2 ? 8 : 5; c.lineJoin = 'round'; c.stroke(); }
  const p = P(Math.round(x / L * n)), r = 11 + 14 * (t * 2 % 1); c.beginPath(); c.arc(...p, r, 0, 7); c.strokeStyle = RED; c.lineWidth = 3; c.globalAlpha = 1 - (t * 2 % 1); c.stroke(); c.globalAlpha = 1; c.beginPath(); c.arc(...p, 11, 0, 7); c.fillStyle = RED; c.fill();
};
const settori = (t, s) => { // tabellone dei tre settori: solo valori ufficiali
  [[g1, 'HAM', RED], [g1 - g2, 'RUS', TEAL], [g3 - g2, 'HAM', RED]].forEach(([v, k, col], i) => { const x = X + i * 206, on = t > COLPO[i]; pan(x, 372, 192, 70, .75); if (on) { const q = ease((t - COLPO[i]) / .25); c.fillStyle = col; c.fillRect(x, 372, 192 * q, 70); }
    if (on) tx(k + ' −' + v, x + 96, 422, 42, { al: 'center', col: col === TEAL ? '#0c0c13' : '#fff' }); else { lab('S' + (i + 1), x + 96, 420, 36, { al: 'center', col: i === s - 2 ? '#fff' : '#7a8094' }); if (i === s - 2) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(x + 2, 374, 188, 66); } } });
};
const TIT = { 2: ['SETTORE 1', 'curve 1, 2, 3'], 3: ['SETTORE 2', 'le esse, curve 7-11'], 4: ['SETTORE 3', 'lo stadio, curve 13-16'] };
const colpo = (t, s) => { // il numero grosso
  const t0 = COLPO[s - 2], v = [g1, g2, g3][s - 2]; if (t < t0) return; const t1 = s === 3 ? parola(3, /^3/) : t0; 
  if (s === 3 && t < t1) { slam(t, t0, 300, 640, () => { tx('−22', X, 700, 260, { col: TEAL, st: 22 }); }); return; }
  slam(t, t1 + (s === 4 ? .45 : 0), 300, 640, () => { tx('+' + v, X, 700, 260, { col: s === 4 ? YEL : '#fff', st: 22 }); tx(s === 4 ? 'MILLESIMI. POLE!' : 'MILLESIMI, HAMILTON', X, 768, 50, { col: YEL, st: 12 }); });
  if (s === 4 && t < t1 + .45) slam(t, t1, 300, 640, () => tx('−6', X, 700, 260, { col: RED, st: 22 }));
};

const scn = {
  0: (t, u) => { if (u < .72) tx('MESSICO 2026', X, 300, 120, { st: 14 }); if (u > .72) { slam(u, .72, 250, 420, () => tx(String(g3), X - 6, 560, 400, { col: RED, st: 20 })); slam(u, .95, 640, 420, () => tx('MILLESIMI', 318, 440, 142, { col: YEL, st: 16 })); ent(u, 1.25, () => { tx('PER LA POLE', 316, 556, 100, { st: 14 }); }); } },
  1: (t, u) => {
    ent(u, 0, () => { tx('IL GIRO DELLA POLE', X, 290, 96, { st: 14 }); lab('Messico 2026, Q3. Autódromo Hermanos Rodríguez', X, 346, 36, { col: '#fff' }); });
    ent(u, .4, () => { const w = tag('HAMILTON', X, 380, 46, RED, '#fff'); lab('vs', X + w + 26, 428, 38, { col: '#fff' }); tag('RUSSELL', X + w + 80, 380, 46, TEAL, '#0c0c13'); });
    D.curve.forEach(([N, i]) => { const a = i / n; if (io(u / 1.9) < a) return; if ([2, 5, 8, 9, 10, 14, 15].includes(N)) return; const p = proj(mpt(i, HT(VEL[i]) + .35)), q = back((u - 1.9 * a - .1) / .3); c.beginPath(); c.arc(p[0], p[1], 24 * Math.max(0, q), 0, 7); c.fillStyle = '#fff'; c.fill(); if (q > .6) lab(N, p[0], p[1] + 10, 28, { al: 'center', col: '#0c0c13', w: 900 }); });
    ent(u, 1.2, () => { const y = 1500; lab('60', X, y + 60, 32); const g = c.createLinearGradient(X + 50, 0, 560, 0);[0, 70 / 290, 150 / 290, 225 / 290, 1].forEach((a, i) => g.addColorStop(a, ['#2447ff', '#12c9d8', GRN, YEL, RED][i])); c.fillStyle = g; c.fillRect(X + 50, y + 34, 450, 28); lab('350 km/h', X + 516, y + 60, 32); });
    ent(u, 2.2, () => { c.fillStyle = GRN; c.fillRect(X, 1590, 40, 14); lab('Straight Mode: ali aperte', X + 56, 1609, 34, { col: GRN }); });
  },
  5: (t, u) => {
    ent(u, 0, () => { tx('PIÙ VELOCE?', X, 290, 112, { st: 14 }); }); slam(u, .55, 300, 370, () => tx('RUSSELL!', X, 392, 112, { col: TEAL, st: 14 }));
    [['SPEED TRAP', 'vst'], ['FINE SETTORE 1', 'vi1'], ['FINE SETTORE 2', 'vi2'], ['TRAGUARDO', 'vfl']].forEach(([nm, f], i) => ent(u, .2 + i * .22, () => { const y = 450 + i * 172, q = ease((u - .3 - i * .22) / .9); pan(X, y, 960, 158); lab(nm, X + 22, y + 40, 30, { col: '#fff' });
      [[D.rus[f], TEAL, '#0c0c13'], [D.ham[f], RED, '#fff']].forEach(([v, col], j) => { const yy = y + 54 + j * 48, w = ((v - 240) / 112) * 640 * q; c.fillStyle = '#ffffff14'; c.fillRect(X + 22, yy, 640, 40); c.fillStyle = col; c.fillRect(X + 22, yy, w, 40); tx(Math.round(v * q), X + 780, yy + 38, 50, { al: 'right', col: j ? '#fff' : TEAL }); });
      if (q > .85) slam(u, 1.05 + i * .22, X + 875, y + 100, () => tx('+' + (D.rus[f] - D.ham[f]), X + 875, y + 122, 74, { col: YEL, al: 'center' })); }));
    ent(u, .5, () => lab('km/h, barre da 240 a 352', X, 1172, 28));
  },
  6: (t, u) => {
    ent(u, 0, () => tx('9 MILLESIMI', X, 300, 128, { st: 16 }));
    const k = ease((u - 2.2) / .4); if (k > 0) { const P = d => proj(FP.clone().addScaledVector(FD, d).addScaledVector(FR, 1.45).setY(.1)), a = P(0), b = P(-METRI), h = (b[1] - a[1]) * k; c.save(); c.shadowColor = YEL; c.shadowBlur = 20; c.fillStyle = YEL; c.fillRect(a[0] - 5, a[1], 10, h); c.fillRect(a[0] - 60, a[1] - 5, 120, 10); c.fillRect(a[0] - 60, a[1] + h - 5, 120, 10); c.restore(); }
    slam(u, 2.5, 330, 440, () => { tx('≈ ' + Math.round(METRI * 100) + ' cm', X, 490, 180, { col: YEL, st: 20 }); }); ent(u, 2.75, () => lab(`9 ms × ${D.ham.vfl} km/h`, X, 552, 42, { col: '#fff', st: 8 }));
    if (u > 2) ent(u, 2, () => { const q = r => proj(FP.clone().addScaledVector(FD, -2.1).addScaledVector(FR, r).setY(.9)); let p = q(-1.45); tag('HAMILTON', p[0] - 128, p[1], 42, RED, '#fff'); p = q(1.45); tag('RUSSELL', p[0] - 112, p[1] + 50, 42, TEAL, '#0c0c13'); });
  },
  7: (t, u) => { slam(u, .05, 400, 260, () => tx('PRIMA POLE', X, 310, 150, { st: 16 })); slam(u, .4, 400, 400, () => tx('IN FERRARI', X, 452, 150, { col: RED, st: 16 })); ent(u, .8, () => { tag('HAMILTON  1:16,514', X, 500, 62, '#fff', '#0c0c13'); lab('in un Gran Premio', X, 648, 42, { col: '#fff', st: 8 }); }); },
  8: (t, u) => { slam(u, 0, 540, 340, () => c.drawImage(logo, X - 30, 250, 1000, 1000 * 464 / 2420)); ent(u, .3, () => { tx('Quale pole analizziamo', X, 590, 74, { st: 12 }); tx('la prossima volta?', X, 676, 74, { col: YEL, st: 12 }); lab('Scrivila nei commenti', X, 746, 44, { col: '#fff', st: 8 }); });
    ent(u, .6, () => { lab('Dati: F1 live timing via TracingInsights, circuito MultiViewer', X, 1580, 30, { st: 6 }); lab('Distacchi solo ai rilevamenti ufficiali. Canale non ufficiale', X, 1622, 30, { st: 6 }); }); } };

const logo = new Image();
const sotto = (t, s) => {
  let i = VO.findLastIndex(v => v <= t + .05); if (i < 1 || i === 8 || t > VO[i] + D.vo[i].dur + .15) return;
  const u = t - VO[i], gr = []; let g = []; for (const w of D.vo[i].w) { if (g.length && (g.length === 3 || g.map(x => x[0]).join(' ').length + w[0].length > 16 || /[.,:!]$/.test(g.at(-1)[0]))) { gr.push(g); g = []; } g.push(w); } gr.push(g);
  const k = Math.max(0, gr.findLastIndex(q => q[0][1] <= u + .04)), q = gr[k], tt = q.map(w => w[0].replace(/[.,:!]$/, '').toUpperCase()), pop = lerp(.8, 1, back((u - q[0][1] + .04) / .16));
  c.font = F(80); const sp = 22, ww = tt.map(z => c.measureText(z).width), tot = ww.reduce((a, b) => a + b, 0) + sp * (tt.length - 1), y = i === 6 ? 1600 : i === 1 ? 1420 : i === 5 ? 1300 : 1205; let x = (W - tot) / 2; c.save(); c.translate(W / 2, y); c.scale(pop, pop); c.translate(-W / 2, -y);
  const act = Math.max(0, q.findLastIndex(w => w[1] <= u + .04)); tt.forEach((z, m) => { tx(z, x, y, 80, { sk: 0, st: 20, col: m === act ? YEL : '#fff' }); x += ww[m] + sp; }); c.restore();
};
const linee = (t, f) => { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const a = i * 2.399 + Math.floor(t * 30) * 1.7, r0 = 640 + (i * 137 % 300), l = 220 + (i * 71 % 300), x = W / 2 + Math.cos(a) * r0, y = 800 + Math.sin(a) * r0 * 1.2; c.strokeStyle = `rgba(200,215,255,${.16 * f})`; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 1.2); c.stroke(); } c.restore(); };

const EV = [.72, ...COLPO, parola(3, /^3/), COLPO[2] + .45, T[5] + .55, T[6] + 1, T[6] + 2.5, T[7] + .05, T[7] + .4, T[8]], WIPE = [1, 2, 5, 6, 7, 8];
const TAGLI = Object.entries(RIP).flatMap(([s, r]) => { let a = T[s]; const o = []; for (const q of r.sh.slice(0, -1)) { a += q[0]; if (a < T[+s + 1] - .2) o.push(a); } return o; });
const wipe = t => { for (const s of WIPE) { const k = (t - T[s] + .2) / .4; if (k <= 0 || k >= 1) continue; const a = lerp(-1900, 1500, io(k)); for (const [d, col] of [[-90, YEL], [-45, '#fff'], [0, RED]]) { c.fillStyle = col; c.beginPath(); c.moveTo(a + 400 + d, 0); c.lineTo(a + 1900 - d, 0); c.lineTo(a + 1500 - d, H); c.lineTo(a + d, H); c.fill(); } } };

window.frame = t => {
  const s = clamp(T.findLastIndex(v => v <= t), 0, 8), u = t - T[s]; render3d(t, s);
  let q = c.createLinearGradient(0, 0, 0, 800); const a = { 1: .75, 5: .85, 8: .9 }[s] ?? .72; q.addColorStop(0, `rgba(8,9,15,${a})`); q.addColorStop(.5, `rgba(8,9,15,${a * .6})`); q.addColorStop(1, 'rgba(8,9,15,0)'); c.fillStyle = q; c.fillRect(0, 0, W, 800);
  q = c.createLinearGradient(0, 1500, 0, H); q.addColorStop(0, 'rgba(8,9,15,0)'); q.addColorStop(1, 'rgba(8,9,15,.8)'); c.fillStyle = q; c.fillRect(0, 1500, W, 420);
  if (RIP[s]) linee(t, clamp((val('H', 'speed', RIP[s].t0 + u) - 180) / 120));
  // urto: scossa e lampo sui colpi
  let sx = 0, fl2 = 0; for (const e of EV) { const d = t - e; if (d >= 0 && d < .35) { sx += (1 - d / .35) ** 2; fl2 = Math.max(fl2, 1 - d / .12); } } for (const e of TAGLI) { const d = t - e; if (d >= 0 && d < .1) fl2 = Math.max(fl2, .35 * (1 - d / .1)); }
  c.save(); c.translate(rumore(t, 3) * 16 * sx, rumore(t, 5) * 16 * sx);
  if (s !== 8) c.drawImage(logo, X - 14, 130, 300, 300 * 464 / 2420);
  if (RIP[s]) { ent(u, 0, () => { tx(TIT[s][0], X, 296, 104, { st: 14 }); lab(TIT[s][1], X + 4, 346, 38, { col: '#fff', st: 6 }); }); settori(t, s); mini(t, s); colpo(t, s); cruscotto(t, s);
    const lt = RIP[s].t0 + u, fr = lt - D.staccata; if (s === 2 && fr > 0 && fr < 2.6) { const v = Math.min(200, Math.max(0, 344 - val('H', 'speed', lt))); tx('−' + Math.round(v), X, 640, 200, { col: YEL, st: 20 }); tx('km/h in ' + Math.min(fr, 2.1).toFixed(1).replace('.', ',') + ' s', X, 710, 56, { st: 12 }); } }
  else scn[s](t, u);
  sotto(t, s); c.restore();
  if (fl2 > 0) { c.fillStyle = `rgba(255,255,255,${.5 * fl2})`; c.fillRect(0, 0, W, H); }
  wipe(t); return cv.toDataURL('image/jpeg', .94).slice(23);
};
window.pronto = (async () => { logo.src = LOGO; await logo.decode(); const fps = 30, N = Math.ceil(T[9] * fps); return { T, VO, fine: T[9], EV, TAGLI, WIPE, METRI, g: [g1, g2, g3], vo: D.vo.length, rip: Object.fromEntries(Object.entries(RIP).map(([k, r]) => [k, r.t0])) }; })();
