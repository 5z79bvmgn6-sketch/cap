// Sons 100 % synthétiques et originaux : aucun enregistrement, donc aucun droit à demander.
import { writeFileSync } from 'node:fs';
const SR = 22050;
let seed = 1893; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const make = (s, f) => { const a = new Float32Array(SR * s | 0); for (let i = 0; i < a.length; i++) a[i] = f(i / SR, i); return a; };
const band = (fc, q) => { let l = 0, b = 0; const f = 2 * Math.sin(Math.PI * fc / SR); return (x) => { l += f * b; const h = x - l - q * b; b += f * h; return b; }; };
const env = (t, a, d, len) => Math.min(1, t / a) * Math.min(1, Math.max(0, (len - t) / d));
const mix = (len, ...l) => make(len, (_, i) => l.reduce((s, x) => s + (x[i] ?? 0), 0));
const at = (x, s) => { const o = new Float32Array(x.length + (s * SR | 0)); o.set(x, s * SR | 0); return o; };
const crowd = (len, rise, lvl = 1) => { const b = [320, 640, 1100, 1900].map((f) => band(f, .55)); const w = Array.from({ length: 14 }, () => [180 + Math.abs(rnd()) * 260, Math.abs(rnd()) * 6, 3 + Math.abs(rnd()) * 3]);
  return make(len, (t) => { const n = rnd(); let s = b.reduce((a, f, k) => a + f(n) * [.9, .8, .5, .25][k], 0) * .5; for (const [f, p, v] of w) s += Math.sin(2 * Math.PI * f * t * (1 + .01 * Math.sin(v * t + p)) + p) * .018; return s * env(t, rise, len * .55, len) * (1 + .18 * Math.sin(t * 9) * Math.sin(t * 2.3)) * lvl; }); };
const drum = (f = 78) => { const b = band(900, .9); return make(.55, (t) => Math.sin(2 * Math.PI * (f * t + 9 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 7.5) + b(rnd()) * Math.exp(-t * 55) * .6); };
const whistle = (len) => make(len, (t) => (Math.sin(2 * Math.PI * (2850 * t) + 5 * Math.sin(2 * Math.PI * 38 * t)) * .6 + Math.sin(2 * Math.PI * 3010 * t) * .25 + rnd() * .04) * env(t, .012, .03, len) * .6);
const roar = () => { const a = band(210, .35), b = band(520, .4), c = band(1300, .6); return make(2.6, (t) => { const f = 62 + 26 * Math.sin(Math.min(1, t / .7) * Math.PI / 2) - 20 * Math.max(0, t - 1.1), saw = ((t * f) % 1) * 2 - 1, x = saw * .7 + rnd() * .6 + ((t * f * 1.49) % 1 - .5) * .6; return Math.tanh((a(x) * 1.3 + b(x) * .8 + c(x) * .25) * 1.5) * env(t, .18, 1.3, 2.6) * (.8 + .2 * Math.sin(2 * Math.PI * 27 * t)); }); };
const horn = (f, len) => make(len, (t) => { let s = 0; for (let k = 1; k < 9; k++) s += Math.sin(2 * Math.PI * f * k * t) / k * Math.min(1, t * 12 / k); return s * .22 * env(t, .03, .12, len); });
const all = {
  crowd: mix(4.2, crowd(4.2, .22, 1.3), at(drum(70), .02)),
  dragon: roar(),
  drum: mix(2.5, drum(), at(drum(), .5), at(drum(90), .85), at(drum(90), 1.05), at(drum(66), 1.4)),
  whistle: mix(2.4, whistle(.35), at(whistle(.35), .5), at(whistle(1.1), 1)),
  title: mix(5.5, crowd(5.5, .8, .9), at(horn(294, .22), .2), at(horn(294, .22), .45), at(horn(392, .22), .7), at(horn(494, .55), .95), at(horn(392, .22), 1.55), at(horn(494, .3), 1.8), at(horn(587, 1.3), 2.1), at(drum(70), .2), at(drum(70), .95), at(drum(64), 2.1)),
};
for (const [n, a] of Object.entries(all)) {
  const peak = a.reduce((m, x) => Math.max(m, Math.abs(x)), 0), b = Buffer.alloc(44 + a.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + a.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(a.length * 2, 40);
  a.forEach((x, i) => b.writeInt16LE(x / peak * .89 * 32767 | 0, 44 + i * 2));
  writeFileSync(new URL(`../assets/sounds/${n}.wav`, import.meta.url), b); console.log(n, (a.length / SR).toFixed(1) + ' s');
}
