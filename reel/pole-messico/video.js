import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { auto, pista } from './mondo.js';
import D from './dati.json';

const W = 1080, H = 1920, RED = '#ff2a20', TEAL = '#2be3cc', YEL = '#ffd21a', SOFT = '#c3c8d6', GRN = '#3dff8b';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = t => 1 - (1 - clamp(t)) ** 3, io = t => (t = clamp(t), t * t * (3 - 2 * t));
const ms = v => Math.round(v * 1000);
const it = v => v.toFixed(3).replace('.', ',');

/* tempi: ogni scena dura quanto la sua frase */
const PAD = [.35, .45, .3, .3, .7, 1.1, 1, .7, 1.9], T = [0], VO = [];
D.vo.forEach((l, i) => { VO.push(T[i] + .25); T.push(T[i] + .25 + l.dur + PAD[i]); });
export const tempi = { T, VO, fine: T[9] };

/* numeri: tutti ricavati dai tempi ufficiali */
const g1 = ms(D.rus.s1 - D.ham.s1), g2 = g1 + ms(D.rus.s2 - D.ham.s2), g3 = ms(D.rus.time - D.ham.time);
if (g2 + ms(D.rus.s3 - D.ham.s3) !== g3) throw Error('i settori non tornano');
const VFL = D.ham.vfl / 3.6, METRI = g3 / 1000 * VFL;

const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const c = cv.getContext('2d');
const gl = document.createElement('canvas');
const R = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true });
R.setSize(W * Q, H * Q, false); R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.15; R.shadowMap.enabled = true;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0c0c13); scene.fog = new THREE.Fog(0x0c0c13, 18, 70);
scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .5;
const cam = new THREE.PerspectiveCamera(30, W / H, .1, 140);
const key = new THREE.SpotLight(0xfff3e0, 420, 40, .75, .7, 2); key.position.set(4.5, 10.5, 6); key.castShadow = true;
key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0006; key.shadow.normalBias = .02; scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0x9db4ff, 1); rim.position.set(-6, 4, -7); const fill = new THREE.DirectionalLight(0xffffff, .7); fill.position.set(-4, 5, 7); scene.add(rim, fill);
const A = auto(scene, '#e10600', '#ffd21a', '44'), B = auto(scene, '#c9ced8', '#12c9b4', '63');
const P = pista(scene, cam, new THREE.MeshStandardMaterial({ color: 0x14151b }));
const LINEA = 2.7; // z del traguardo nella vista dall'alto = punta dell'ala
const fin = new THREE.Mesh(new THREE.PlaneGeometry(12.8, .16), new THREE.MeshBasicMaterial({ color: 0xffffff })); fin.rotation.x = -Math.PI / 2; fin.position.set(0, .012, LINEA + .08); scene.add(fin);

/* inquadrature [posizione, bersaglio, fov, spostamento verticale] a inizio e fine scena */
const lato = [[-25, 14, -1.6], [0, .3, -.7], 27, 520], lato2 = [[-24, 13.4, .6], [0, .3, -.6], 27, 520], lato3 = [[-24, 13.4, -.4], [0, .3, -.3], 26, 520];
const CAM = [
  [[[.8, 1.5, 20], [0, .6, 0], 32, 420], [[-.5, 1.2, 16.5], [0, .6, 0], 32, 420]],
  [[[4.5, 2.4, 18], [0, .5, 0], 32, 440], [[1.5, 2, 17.5], [0, .5, 0], 32, 440]],
  [lato, lato2], [lato2, lato3], [lato3, [[-22.5, 12.6, .6], [0, .3, 0], 26, 520]],
  [[[-3, 3.2, -19], [0, .6, 0], 32, 560], [[1.5, 3, -18], [0, .6, 0], 32, 560]],
  [[[0, 27, .4], [0, 0, .4], 26, 210], [[0, 23.5, .7], [0, 0, .7], 26, 210]],
  [[[8, 1.8, 11.5], [0, .55, 0], 33, 380], [[6.4, 1.5, 12.5], [0, .55, 0], 33, 380]],
  [[[-4.5, 1.6, 13], [0, .6, 0], 32, 440], [[-3.6, 1.5, 12], [0, .6, 0], 32, 440]]];

const mondo = (t, s, k) => {
  const [a, b] = CAM[s], e = k, m = (p, q) => p.map((v, i) => lerp(v, q[i], e));
  const p = m(a[0], b[0]), g = m(a[1], b[1]), top = s === 6;
  cam.fov = lerp(a[2], b[2], e); cam.up.set(0, top ? 0 : 1, top ? 1 : 0);
  cam.position.set(...p); cam.lookAt(...g); cam.setViewOffset(W, H, 0, -lerp(a[3], b[3], e), W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  // distacco in metri alla velocita del traguardo: stessa scala in tutte le scene del grafico
  const u = t - T[s]; let gap = 0, ax = -1.35, bx = 1.35, az = 0;
  if (s >= 2 && s <= 4) gap = distacco(t) / 1000 * VFL;
  if (s === 5) gap = .3;
  if (s === 6) { ax = 1.3; bx = -1.3; gap = METRI; az = LINEA - 2.665 - 9 * (1 - ease(u / .9)); }
  A.car.position.set(ax, 0, az); B.car.position.set(bx, 0, az - gap);
  A.car.visible = true; B.car.visible = s !== 7; if (s === 7) A.car.position.x = 0;
  if (s === 8) { A.car.position.set(0, 0, 0); B.car.position.set(2.6, 0, -4.5); }
  const off = 40 * Math.min(t, T[6]) + 40 * Math.max(0, t - T[7]);
  P.avanza(off); for (const w of [...A.wheels, ...B.wheels]) w.rotation.x = off / .355 * .4;
  fin.visible = top; const rv = Math.floor(t * 6) % 2 === 0; A.rain.visible = B.rain.visible = rv;
  key.target.position.set(0, 0, top ? 1.5 : 0); scene.fog.near = 30; scene.fog.far = 85;
  R.render(scene, cam); c.drawImage(gl, 0, 0, W, H);
};
const proj = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };

/* curva del grafico: avanza tra i tre rilevamenti ufficiali */
const NODI = [[0, 0], [D.ham.s1 / D.ham.time, g1], [(D.ham.s1 + D.ham.s2) / D.ham.time, g2], [1, g3]];
const avanz = t => { for (const i of [2, 3, 4]) if (t < T[i + 1]) return i - 2 + io((t - T[i] - .3) / 1.7); return 3; };
const distacco = t => { const a = clamp(avanz(t), 0, 2.9999), i = Math.floor(a); return lerp(NODI[i][1], NODI[i + 1][1], a - i); };

/* testo */
const F = (px, w = 900) => `${w} ${px}px "Titillium Web"`;
const tx = (s, x, y, px, { col = '#fff', al = 'left', sk = .19, w = 900, a = 1, st = 0 } = {}) => {
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.transform(1, 0, -sk, 1, 0, 0); c.font = F(px, w); c.textAlign = al; c.textBaseline = 'alphabetic';
  if (st) { c.lineWidth = st; c.lineJoin = 'round'; c.strokeStyle = 'rgba(8,8,14,.95)'; c.strokeText(s, 0, 0); }
  c.fillStyle = col; c.fillText(s, 0, 0); const m = c.measureText(s).width; c.restore(); return m;
};
const lab = (s, x, y, px, o = {}) => tx(s, x, y, px, { sk: 0, w: 700, col: SOFT, ...o });
const par = (x, y, w, h, col, a = 1) => { const d = h * .19; c.save(); c.globalAlpha *= a; c.fillStyle = col; c.beginPath(); c.moveTo(x + d, y); c.lineTo(x + w + d, y); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.fill(); c.restore(); };
const tag = (s, x, y, px, bg, fg, k = 1) => { c.font = F(px); const w = (c.measureText(s).width + px * .9) * k; c.save(); par(x, y, w, px * 1.36, bg); c.beginPath(); c.rect(x, y - 5, w + px * .3, px * 1.5); c.clip(); tx(s, x + px * .55, y + px * 1.05, px, { col: fg }); c.restore(); return w; };
const ent = (u, d, f) => { const k = ease((u - d) / .35); if (k <= 0) return; c.save(); c.globalAlpha = k; c.translate(-60 * (1 - k), 0); f(k); c.restore(); };
const panel = (x, y, w, h) => { c.fillStyle = 'rgba(12,12,19,.86)'; c.fillRect(x, y, w, h); };

/* scene */
const X = 70, scn = [
  u => {
    ent(u + .3, 0, () => tx('UNA POLE PER', X, 300, 92));
    ent(u, .3, () => { tx(String(g3), X - 6, 640, 400, { col: RED }); tx('MILLESIMI', 330, 520, 138, { col: YEL }); tx('0,009 s', 326, 632, 84); });
  },
  u => {
    ent(u, 0, () => { tx('MESSICO 2026', X, 300, 124); lab('Qualifica, Q3. Il giro della pole.', X, 362, 40); });
    [['44', 'HAMILTON', D.ham.time, RED, '#fff', .5], ['63', 'RUSSELL', D.rus.time, TEAL, '#0c0c13', 1.3]].forEach(([n, nome, tt, col, fg, d], i) => ent(u, d, () => {
      const y = 430 + i * 215; panel(X, y, 940, 190); par(X, y, 150, 190, col); tx(n, X + 92, y + 132, 104, { col: fg, al: 'center' });
      lab(nome, X + 225, y + 60, 42, { col: '#fff', w: 900 });
      const k = clamp((u - d) / .7), v = Math.floor((tt * k + 1e-6) * 1000) / 1000, q = Math.floor(v / 60) + ':' + (v % 60).toFixed(3).padStart(6, '0').replace('.', ',');
      c.font = F(118); const p = q.slice(0, -2), w = c.measureText(p).width; tx(p, X + 215, y + 165, 118); tx(q.slice(-2), X + 215 + w, y + 165, 118, { col: YEL });
    }));
  },
  null, null, null,
  u => {
    ent(u, 0, () => { tx('PIÙ VELOCE?', X, 300, 124); tx('RUSSELL', X, 398, 96, { col: TEAL }); });
    ent(u, .15, () => {
      const x0 = 150, y0 = 480, w = 830, h = 270; panel(X, 440, 940, 720);
      const Y = v => y0 + h - (v - 50) / 310 * h;
      for (const v of [100, 200, 300]) { c.fillStyle = '#ffffff22'; c.fillRect(x0, Y(v), w, 2); lab(v, x0 - 12, Y(v) + 10, 28, { al: 'right' }); }
      const k = io((u - .2) / 2.2);
      for (const [tr, col] of [[D.trR, TEAL], [D.trH, RED]]) { c.beginPath(); let q; for (const [d, v] of tr) { if (d > k) break; q = [x0 + d * w, Y(v)]; c.lineTo(...q); } c.strokeStyle = col; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(); if (q) { c.beginPath(); c.arc(...q, 9, 0, 7); c.fillStyle = col; c.fill(); } }
      lab('velocità lungo il giro, km/h', x0, y0 + h + 40, 30);
      tag('RUSSELL', 545, 805, 32, TEAL, '#0c0c13'); tag('HAMILTON', 770, 805, 32, RED, '#fff');
      [['Speed trap', 'vst'], ['Fine settore 1', 'vi1'], ['Fine settore 2', 'vi2'], ['Traguardo', 'vfl']].forEach(([n, f], i) => ent(u, 1.1 + i * .4, () => {
        const y = 918 + i * 68; c.fillStyle = '#ffffff1c'; c.fillRect(X + 40, y - 50, 860, 2); lab(n, X + 40, y, 38, { col: '#fff' });
        tx(D.rus[f], 670, y + 3, 56, { col: TEAL, al: 'right' }); tx(D.ham[f], 910, y + 3, 56, { al: 'right' });
      }));
    });
  },
  u => {
    ent(u, 0, () => { tx('9 MILLESIMI', X, 300, 128, { st: 14 }); });
    const k = ease((u - 1.1) / .5); if (k <= 0) return;
    const a = proj(-1.3, .1, LINEA), b = proj(-1.3, .1, LINEA - METRI), h = (b[1] - a[1]) * k;
    c.save(); c.globalAlpha = k; c.fillStyle = YEL; c.fillRect(a[0] - 5, a[1], 10, h); c.fillRect(a[0] - 45, a[1] - 4, 90, 8); c.fillRect(a[0] - 45, a[1] + h - 4, 90, 8);
    tx('65 cm', a[0] + 62, a[1] + h / 2 + 20, 58, { col: YEL, st: 12 }); c.restore();
    ent(u, 1.5, () => { tx('≈ ' + Math.round(METRI * 100) + ' cm', X, 480, 170, { col: YEL, st: 16 }); lab(`a ${D.ham.vfl} km/h, la velocità sul traguardo`, X, 545, 40, { col: '#fff', st: 8 }); });
    ent(u, .9, () => { const q = proj(1.3, .8, .35), r = proj(-1.3, .8, .35 - METRI); tag('HAMILTON', q[0] - 128, q[1], 42, RED, '#fff'); tag('RUSSELL', r[0] - 112, r[1], 42, TEAL, '#0c0c13'); });
  },
  u => {
    ent(u, 0, () => tx('PRIMA POLE', X, 310, 148)); ent(u, .3, () => tx('IN FERRARI', X, 450, 148, { col: RED }));
    ent(u, .7, () => { tag('HAMILTON  1:16,514', X, 500, 62, '#fff', '#0c0c13'); lab('in un Gran Premio', X, 650, 42, { col: '#fff' }); });
  },
  u => {
    ent(u + .2, 0, () => c.drawImage(logo, X - 40, 250, 1000, 1000 * 464 / 2420));
    ent(u, .3, () => { tx('Quale pole analizziamo', X, 590, 72, { w: 900 }); tx('la prossima volta?', X, 672, 72, { col: YEL }); lab('Scrivila nei commenti', X, 745, 44, { col: '#fff' }); });
    ent(u, .6, () => { lab('Dati: cronometraggio F1 via TracingInsights', X, 840, 30); lab('Canale indipendente, non ufficiale', X, 882, 30); });
  }];

const grafico = (t, s) => {
  const u = t - T[2], gd = distacco(t), av = avanz(t);
  ent(u, 0, () => { tx('CHI È DAVANTI?', X, 300, 116); lab('distacco su Russell, in millesimi', X, 360, 40); });
  ent(u, .1, () => {
    const x0 = 160, y0 = 520, w = 800, h = 380, Y = v => y0 + h - v / 30 * h, XX = f => x0 + f * w; panel(X, 420, 940, 720);
    for (const v of [0, 10, 20, 30]) { c.fillStyle = v ? '#ffffff22' : '#ffffffaa'; c.fillRect(x0, Y(v), w, v ? 2 : 3); lab(v ? '+' + v : '0', x0 - 14, Y(v) + 11, 32, { al: 'right' }); }
    tx('DAVANTI HAMILTON', x0 + w, 488, 34, { col: RED, al: 'right' });
    ['VIA', 'SETTORE 1', 'SETTORE 2', 'ARRIVO'].forEach((n, i) => { const x = XX(NODI[i][0]); c.setLineDash([6, 9]); c.strokeStyle = '#ffffff55'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 + h); c.stroke(); c.setLineDash([]); lab(n, x, y0 + h + 48, 30, { al: i === 3 ? 'right' : i ? 'center' : 'left', col: av >= i ? '#fff' : '#8990a3' }); });
    const pts = []; for (let i = 0; i < 4 && i <= av + 1e-6; i++) pts.push([XX(NODI[i][0]), Y(NODI[i][1])]);
    const i = Math.min(2, Math.floor(av)), f = Math.min(1, av - i), q = [XX(lerp(NODI[i][0], NODI[i + 1][0], f)), Y(gd)]; pts.push(q);
    c.beginPath(); c.moveTo(pts[0][0], Y(0)); pts.forEach(p => c.lineTo(...p)); c.lineTo(q[0], Y(0)); c.fillStyle = RED + '44'; c.fill();
    c.beginPath(); pts.forEach(p => c.lineTo(...p)); c.strokeStyle = RED; c.lineWidth = 9; c.lineJoin = 'round'; c.stroke();
    pts.slice(1).forEach(p => { c.beginPath(); c.arc(...p, 13, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 6; c.strokeStyle = RED; c.stroke(); });
    [1, 2, 3].forEach(n => { if (av < n - .001 || Math.abs(av - n) > .001 && n === Math.ceil(av)) return; const p = [XX(NODI[n][0]), Y(NODI[n][1])]; tx('+' + NODI[n][1], p[0] - (n === 3 ? 8 : 0), p[1] - 34, 72, { al: n === 3 ? 'right' : 'center', col: n === 3 ? YEL : '#fff', st: 12 }); });
    [[D.ham.s1, D.rus.s1], [D.ham.s2, D.rus.s2], [D.ham.s3, D.rus.s3]].forEach(([a, b], n) => {
      if (av < n + .999) return; const h1 = a < b, x = X + 25 + n * 303;
      par(x, 990, 280, 124, h1 ? RED : TEAL); const col = h1 ? '#fff' : '#0c0c13';
      lab('settore ' + (n + 1), x + 34, 1030, 30, { col }); tx((h1 ? 'HAM' : 'RUS') + ' −' + Math.abs(ms(b - a)), x + 32, 1096, 60, { col });
    });
  });
};

const logo = new Image();
const sotto = t => {
  let i = VO.findLastIndex(v => v <= t + .05); if (i < 0 || i === 8 || t > VO[i] + D.vo[i].dur + .3) return;
  const u = t - VO[i], gr = []; let g = [];
  for (const w of D.vo[i].w) { if (g.length && (g.length === 3 || g.map(x => x[0]).join(' ').length + w[0].length > 17 || /[.,:]$/.test(g.at(-1)[0]))) { gr.push(g); g = []; } g.push(w); } gr.push(g);
  const k = Math.max(0, gr.findLastIndex(q => q[0][1] <= u + .04)), q = gr[k], tt = q.map(w => w[0].replace(/[.,:]$/, '').toUpperCase());
  c.font = F(76); const sp = 22, ww = tt.map(s => c.measureText(s).width), tot = ww.reduce((a, b) => a + b, 0) + sp * (tt.length - 1); let x = (W - tot) / 2;
  const act = Math.max(0, q.findLastIndex(w => w[1] <= u + .04)), y = i === 6 ? 1590 : 1270;
  tt.forEach((s, n) => { tx(s, x, y, 76, { sk: 0, st: 18, col: n === act ? YEL : '#fff' }); x += ww[n] + sp; });
};

export const WIPE = [2, 5, 6, 7, 8];
const wipe = t => { for (const s of WIPE) { const k = (t - T[s] + .28) / .56; if (k <= 0 || k >= 1) continue;
  const a = lerp(-1900, 1500, io(k)); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(a + 400 - 40, 0); c.lineTo(a + 1900 + 40, 0); c.lineTo(a + 1500 + 40, H); c.lineTo(a - 40, H); c.fill();
  c.fillStyle = RED; c.beginPath(); c.moveTo(a + 400, 0); c.lineTo(a + 1900, 0); c.lineTo(a + 1500, H); c.lineTo(a, H); c.fill(); } };

window.frame = t => {
  let s = T.findLastIndex(v => v <= t); s = clamp(s, 0, 8); const k = (t - T[s]) / (T[s + 1] - T[s]);
  mondo(t, s, k);
  let q = c.createLinearGradient(0, 0, 0, 1000); q.addColorStop(0, 'rgba(12,12,19,.92)'); q.addColorStop(s === 8 ? .92 : .6, `rgba(12,12,19,${s === 8 ? .92 : s === 7 ? .8 : .6})`); q.addColorStop(1, 'rgba(12,12,19,0)'); c.fillStyle = q; if (s === 6) c.globalAlpha = .75; c.fillRect(0, 0, W, 1000); c.globalAlpha = 1;
  if (s !== 8) c.drawImage(logo, X - 14, 130, 330, 330 * 464 / 2420);
  if (s >= 2 && s <= 4) grafico(t, s); else scn[s](t - T[s]);
  sotto(t); wipe(t);
  return cv.toDataURL('image/jpeg', .95).slice(23);
};
window.pronto = (async () => { logo.src = LOGO; await logo.decode(); return { ...tempi, WIPE, g: [g1, g2, g3], METRI }; })();
