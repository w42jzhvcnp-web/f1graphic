// uso: node render.cjs LAVORO still 1,5,9   |   node render.cjs LAVORO tutto PROCESSI
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [dir, modo, arg] = process.argv.slice(2), FPS = 30;
(async () => {
  const js = fs.readFileSync(path.join(dir, 'bundle.js'), 'utf8');
  const font = [[600, 1], [700, 2], [900, 3]].map(([w, n]) => `@font-face{font-family:"Titillium Web";font-weight:${w};src:url(data:font/ttf;base64,${fs.readFileSync(path.join(dir, 'f', `t${n}.ttf`)).toString('base64')})}`).join('');
  const logo = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(__dirname, '../../img/logo.svg')).toString('base64');
  const apri = async () => {
    const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 400, height: 400 } });
    p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()));
    await p.setContent(`<style>${font}</style><canvas id=c></canvas>`);
    await p.evaluate(() => Promise.all([600, 700, 900].map(w => document.fonts.load(w + ' 40px "Titillium Web"'))));
    await p.addScriptTag({ content: `let _s=7;Math.random=()=>(_s=(_s*16807)%2147483647)/2147483647;window.LOGO=${JSON.stringify(logo)};window.Q=${process.env.Q || 1};window.SUB=${process.env.SUB || 5};` });
    await p.addScriptTag({ content: js, type: 'module' }); await p.waitForFunction(() => window.pronto);
    return [b, p, await p.evaluate(() => window.pronto)];
  };
  const out = path.join(dir, 'fr'); fs.mkdirSync(out, { recursive: true });
  if (modo === 'still') {
    const [b, p, i] = await apri(); console.log(JSON.stringify(i)); fs.writeFileSync(path.join(dir, 'tempi.json'), JSON.stringify(i));
    for (const t of arg.split(',')) { const a = Date.now(); fs.writeFileSync(path.join(dir, `s${t}.jpg`), Buffer.from(await p.evaluate(t => window.frame(t), +t), 'base64')); console.log(t, Date.now() - a, 'ms'); } await b.close(); return;
  }
  const n = +arg; await Promise.all([...Array(n)].map(async (_, w) => { const [b, p, i] = await apri(), N = Math.ceil(i.fine * FPS);
    for (let f = w + n * Math.floor((+process.env.DA || 0) * FPS / n); f < Math.min(N, (+process.env.A || 999) * FPS); f += n) fs.writeFileSync(path.join(out, String(f).padStart(5, '0') + '.jpg'), Buffer.from(await p.evaluate(t => window.frame(t), f / FPS), 'base64')); await b.close(); }));
})();
