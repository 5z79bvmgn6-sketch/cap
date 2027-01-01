// Génère les icônes à partir du dragon de src/ui/marks.ts (nécessite Playwright).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../src/ui/marks.ts'), 'utf8').replace(/export const/g, 'var');
const { SCALE, DRAGON } = new Function(src + ';return {SCALE,DRAGON}')();
const head = (c, e, k = 1, x = 0, y = 0) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="${DRAGON.body}" fill="${c}"/>${[DRAGON.eye, DRAGON.nostril, ...DRAGON.plates].map((p) => `<path d="${p}" fill="${e}"/>`).join('')}</g>`;
const scales = Array.from({ length: 70 }, (_, i) => { const r = Math.floor(i / 7), c = i % 7; return `<path transform="translate(${c * 20 - (r % 2) * 10} ${r * 13 - 8}) scale(.5)" d="${SCALE}" fill="#0B47C2" stroke="#1E5FE0" stroke-width="1.2"/>`; }).reverse().join('');
const svg = (b) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="100%" height="100%">${b}</svg>`;
const A = { 'icon.png': [1024, svg(`<rect width="120" height="120" fill="#0B47C2"/>${scales}${head('#fff', '#0B47C2', .8, 11, 24)}`)],
  'android-icon-foreground.png': [1024, svg(head('#fff', '#0B47C2', .5, 30, 30))], 'android-icon-monochrome.png': [1024, svg(head('#fff', 'transparent', .5, 30, 30))],
  'splash-icon.png': [600, svg(head('#fff', '#061231', .95, 3, 3))], 'notification-icon.png': [96, svg(head('#fff', 'transparent', .95, 3, 3))], 'favicon.png': [64, svg(`<rect width="120" height="120" rx="26" fill="#0B47C2"/>${head('#fff', '#0B47C2', .78, 12, 15)}`)] };
(async () => { const b = await chromium.launch(); for (const [n, [s, v]] of Object.entries(A)) { const p = await b.newPage({ viewport: { width: s, height: s } }); await p.setContent(`<body style="margin:0;background:transparent">${v}</body>`); await p.screenshot({ path: path.join(__dirname, '../assets', n), omitBackground: n !== 'icon.png' }); await p.close(); } await b.close(); })();
