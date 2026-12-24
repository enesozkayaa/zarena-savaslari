// =============================================================
// İnsan modellerini üretir → ../insan-veri.js   (çalıştır: node araclar/insan-pisir.js [parça parça...])
// =============================================================
const fs = require('fs'), path = require('path');
const Y = require('./yontu.js'), B = require('./beden.js'), { kis, yumusak, V } = Y;
const DEPO = path.join(__dirname, 'pisen'); if (!fs.existsSync(DEPO)) fs.mkdirSync(DEPO);

// ---------- Paketleme ----------
// köşe: konum (3×uint16), normal (3×int8), ek (uint8: karartma), kemik (4×uint8), ağırlık (4×uint8), renk/maske (4×uint8), uv (2×int16, isteğe bağlı)
// Köşeleri üçgen listesinde ilk göründükleri sıraya diz (hem ekran kartı önbelleği hem sıkıştırma için)
function sirala(m) {
  const n = m.P.length / 3, y = new Int32Array(n).fill(-1), ters = []; for (const i of m.I) if (y[i] < 0) { y[i] = ters.length; ters.push(i); }
  const sec = (a, k) => { if (!a) return undefined; const r = Array.isArray(a) ? new Array(ters.length * k) : new a.constructor(ters.length * k); ters.forEach((o, i) => { for (let e = 0; e < k; e++) r[i * k + e] = a[o * k + e]; }); return r; };
  return { P: sec(m.P, 3), N: sec(m.N, 3), A: sec(m.A, 1), U: sec(m.U, 2), K: sec(m.K, 1), M: sec(m.M, 1), I: Uint32Array.from(m.I, i => y[i]) };
}
function paketle(ad, m0, o = {}) {
  const m = sirala(m0), uz = Y.uzakListe(m, o.uzak ?? 0.3); m.u0 = m.I.length / 3; m.I = Uint32Array.from([...m.I, ...uz]);
  const n = m.P.length / 3, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) { const v = m.P[i * 3 + e]; if (v < lo[e]) lo[e] = v; if (v > hi[e]) hi[e] = v; }
  const pos = new Uint16Array(n * 3), nor = new Int8Array(n * 4), kem = new Uint8Array(n * 4), agr = new Uint8Array(n * 4), mas = new Uint8Array(n * 4), uv = m.U ? new Int16Array(n * 2) : null;
  for (let i = 0; i < n; i++) {
    const p = [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]]; for (let e = 0; e < 3; e++) { pos[i * 3 + e] = Math.round((p[e] - lo[e]) / (hi[e] - lo[e] || 1) * 65535); nor[i * 4 + e] = Math.round(kis(m.N[i * 3 + e], -1, 1) * 127); }
    const w = (o.agirlik || B.agirlik)(...p, o.aO || {}, i); let top = 0; w.forEach(([k, v], j) => { kem[i * 4 + j] = k; const q = Math.round(v * 255); agr[i * 4 + j] = q; top += q; }); agr[i * 4] += 255 - top;
    const mk = o.maske ? o.maske(p, i) : [255, 255, 255]; mas[i * 4] = Math.round(kis(m.A ? m.A[i] : 1, 0, 1) * 255); for (let e = 0; e < 3; e++) mas[i * 4 + 1 + e] = mk[e];
    if (uv) { uv[i * 2] = Math.round(kis(m.U[i * 2] * 8192, -32767, 32767)); uv[i * 2 + 1] = Math.round(kis(m.U[i * 2 + 1] * 8192, -32767, 32767)); }
  }
  const I = n > 65535 ? new Uint32Array(m.I) : new Uint16Array(m.I);
  const par = [pos, nor, kem, agr, mas, ...(uv ? [uv] : []), I], buf = []; let of = 0; const yer = []; par.forEach(a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); yer.push([of, a.length]); buf.push(b); of += b.length; const d = (4 - of % 4) % 4; if (d) { buf.push(Buffer.alloc(d)); of += d; } });
  const kayit = { ad, n, u: m.u0, u1: uz.length / 3, lo: lo.map(v => +v.toFixed(5)), hi: hi.map(v => +v.toFixed(5)), yer, uv: !!uv, b32: n > 65535 };
  fs.writeFileSync(path.join(DEPO, ad + '.json'), JSON.stringify(kayit)); fs.writeFileSync(path.join(DEPO, ad + '.bin'), Buffer.concat(buf));
  console.log(ad.padEnd(14), 'köşe', n, 'üçgen', m.u0, '+', uz.length / 3, (of / 1024).toFixed(0) + ' KB'); return kayit;
}
const sure = (ad, f) => { const t = Date.now(), r = f(); console.log('  ' + ad, Date.now() - t, 'ms'); return r; };

// ---------- Parçalar ----------
const BOYUN_KES = 1.500, BILEK_KES = 0.262;                        // baş ve eller ayrı modeldir, aynı alandan kesilir
const bas_mi = (x, y) => y - BOYUN_KES - Math.max(0, Math.abs(x) - 0.058) * 1.3;       // >0: baş modeli, <0: gövde modeli
const elUz = (x, y, z) => V.d([Math.abs(x) - B.E[0], y - B.E[1], z - B.E[2]], B.onY);
const parca = {
  govde() {
    const f = B.beden(B.YUZLER[0]), m0 = sure('ağ', () => Y.orgu(f, [[-0.62, -0.01, -0.20], [0.62, 1.60, 0.21]], 0.0062));
    let m = Y.ayikla(m0, c => bas_mi(c[0], c[1]) < 0.012 && !(Math.abs(c[0]) > 0.3 && elUz(...c) > BILEK_KES - 0.250 + 0.246));
    m = sure('sade', () => Y.sadelestir(m, 7600, (x, y, z) => (y < 0.10 ? 3.0 : y > 1.42 ? 1.6 : z > 0.03 && y > 0.98 && Math.abs(x) < 0.16 ? 2.2 : 1)));
    Y.oturt(m, f, 2, 0.003); Y.normaller(m, f, 0.0028); Y.karartma(m, f);
    paketle('govde', m, { maske: p => tenMaske(p) });
  },
  ...Object.fromEntries(B.YUZLER.map(yz => ['bas_' + yz.ad, () => {
    const f = B.beden(yz), m0 = sure('ağ', () => Y.orgu(f, [[-0.115, 1.475, -0.13], [0.115, 1.84, 0.13]], 0.0021));
    let m = Y.ayikla(m0, c => bas_mi(c[0], c[1]) > -0.003);
    m = sure('sade', () => Y.sadelestir(m, 5200, (x, y, z) => (z > 0.045 && y > 1.60 && y < 1.725 ? 9 : Math.abs(x) > 0.066 && y > 1.64 && y < 1.73 ? 3 : 1)));
    Y.oturt(m, f, 2, 0.0015); Y.normaller(m, f, 0.0011); Y.karartma(m, f, [0.004, 0.010, 0.022, 0.045]);
    paketle('bas_' + yz.ad, m, { maske: p => tenMaske(p) });
  }])),
  ...Object.fromEntries(['yumruk', 'acik'].map(t => ['el_' + t, () => {
    const e = B.elP(t), k = B.kolP, f = (x, y, z) => Y.smin(e(x, y, z), k(x, y, z), 0.012), c = B.elD(0.06, 0, 0.015), r = 0.135;
    const m0 = Y.orgu(f, [[c[0] - r, c[1] - r, c[2] - r], [c[0] + r, c[1] + r, c[2] + r]], 0.0021); let m = Y.ayikla(m0, c2 => elUz(...c2) > BILEK_KES - 0.250 + 0.236);
    m = Y.sadelestir(m, 1500); Y.oturt(m, f, 2, 0.0015); Y.normaller(m, f, 0.0011); Y.karartma(m, f, [0.004, 0.010, 0.02, 0.04]);
    paketle('el_' + t, m, { maske: p => [170, 0, 250] });
  }])),
};
// ten maskesi: [kızarıklık, -, bölge]
function tenMaske([x0, y, z]) {
  const x = Math.abs(x0); let k = 0; const g = (cx, cy, cz, r) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / (r * r));
  k += 0.8 * g(B.J.dirsek[0], B.J.dirsek[1], -0.05, 0.05) + 0.7 * g(B.J.diz[0], B.J.diz[1], 0.05, 0.055) + 0.5 * g(0.14, 0.02, 0.16, 0.05) + 0.5 * g(0.127, 0.03, -0.08, 0.04) + 0.45 * g(0, 1.66, 0.105, 0.02) + 0.35 * g(0.045, 1.665, 0.07, 0.025) + 0.7 * g(0.08, 1.685, 0, 0.03) + 0.25 * g(0.0, 1.47, 0.05, 0.07);
  if (y <= 1.5) return [Math.round(kis(k, 0, 1) * 255), 0, 255];                                       // gövde
  const { cizgi, sakalAlan } = require('./sac.js'), kd = yumusak(-0.006, 0.010, y - cizgi(z)) * (z > 0.02 || Math.abs(x) < 0.0725 || y > 1.72 ? 1 : 0), sk = yumusak(0.004, -0.008, sakalAlan(x, y, z)) * yumusak(-0.004, 0.016, z - 0.004 + (y - 1.62) * 0.10) * yumusak(1.560, 1.590, y - 0.10 * Math.max(0, 0.055 - z));
  return [Math.round(kis(k, 0, 1) * 255), Math.round(kd * 255), Math.round(kis(sk, 0, 1) * 199)];       // baş: [kızarıklık, saçlı deri, sakal]
}

// ---------- Çıktı ----------
// Sıkıştırma: köşeler bir öncekine göre fark olarak, bayt düzlemlerine ayrılıp deflate'lenir (model.js aynısını açar)
const zlib = require('zlib'), zig = v => (v << 1) ^ (v >> 31);
function sikistir(k, b) {
  const oku = (i, T, w) => new T(b.buffer.slice(b.byteOffset + k.yer[i][0], b.byteOffset + k.yer[i][0] + k.yer[i][1] * w)), n = k.n, pos = oku(0, Uint16Array, 2), nor = oku(1, Int8Array, 1), kem = oku(2, Uint8Array, 1), agr = oku(3, Uint8Array, 1), mas = oku(4, Uint8Array, 1), uv = k.uv ? oku(5, Int16Array, 2) : null, ix = oku(k.uv ? 6 : 5, k.b32 ? Uint32Array : Uint16Array, k.b32 ? 4 : 2), duz = [];
  const duzlem = d => { const a = Buffer.alloc(d.length), c = Buffer.alloc(d.length); d.forEach((v, i) => { a[i] = v & 255; c[i] = (v >> 8) & 255; }); duz.push(a, c); }, fark = f => { let o = 0; const r = new Array(n); for (let i = 0; i < n; i++) { const v = f(i); r[i] = zig(v - o); o = v; } duzlem(r); };
  const boy = Math.max(...[0, 1, 2].map(e => k.hi[e] - k.lo[e])), adim = boy > 0.8 ? 0.0002 : boy > 0.35 ? 0.00012 : 0.00006; for (let e = 0; e < 3; e++) fark(i => Math.round(pos[i * 3 + e] / 65535 * (k.hi[e] - k.lo[e]) / adim));
  const okt = i => { let [x, y, z] = [nor[i * 4], nor[i * 4 + 1], nor[i * 4 + 2]]; const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= s; y /= s; if (z < 0) { const a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1), c = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; y = c; } return [Math.round(x * 255), Math.round(y * 255)]; }; fark(i => okt(i)[0]); fark(i => okt(i)[1]);
  for (let e = 0; e < 4; e++) duz.push(Buffer.from(Uint8Array.from({ length: n }, (_, i) => (agr[i * 4 + e] ? kem[i * 4 + e] : 0))));
  const ag = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { let t = 0; for (let e = 1; e < 4; e++) { const v = Math.round(agr[i * 4 + e] / 255 * 50); ag[i * 4 + e] = v; t += v; } ag[i * 4] = 50 - t; } for (let e = 1; e < 4; e++) duz.push(Buffer.from(Uint8Array.from({ length: n }, (_, i) => ag[i * 4 + e])));
  duz.push(Buffer.from(Uint8Array.from({ length: n }, (_, i) => mas[i * 4] >> 2))); for (let e = 1; e < 4; e++) duz.push(Buffer.from(Uint8Array.from({ length: n }, (_, i) => mas[i * 4 + e])));
  if (uv) { fark(i => Math.round(uv[i * 2] / 8)); fark(i => Math.round(uv[i * 2 + 1] / 8)); }
  let ust = 0; const kod = Array.from(ix, v => { const c = ust - v; if (c === 0) ust++; else if (c < 0) throw new Error(k.ad + ' sıra bozuk'); return c; }); duzlem(kod);
  const hamB = Buffer.concat(duz); return { veri: zlib.deflateRawSync(hamB, { level: 9, memLevel: 9 }), ham: hamB.length, adim };
}
function topla() {
  const adlar = fs.readdirSync(DEPO).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort(), D = {}, buf = []; let of = 0;
  adlar.forEach(a => { const k = JSON.parse(fs.readFileSync(path.join(DEPO, a + '.json'))), s = sikistir(k, fs.readFileSync(path.join(DEPO, a + '.bin'))), y = { n: k.n, u: k.u, u1: k.u1, lo: k.lo, q: s.adim, of, boy: s.veri.length, ham: s.ham }; if (k.uv) y.uv = 1; ['ortu', 'sol', 'kemik'].forEach(q => { if (k[q]) y[q] = k[q]; }); D[a] = y; buf.push(s.veri); of += s.veri.length; });
  const J = Object.fromEntries(Object.entries(B.J).map(([k, v]) => [k, v.map(q => +q.toFixed(5))]));
  const isk = { J, kolY: B.kolY, onY: B.onY, elA: B.elA, elT: B.elT, elN: B.elN, tutac: B.TUTAC.yer, kemik: B.KEMIK, ata: B.ATA, goz: B.GOZ, gozR: B.GOZ_R };
  const js = '// Bu dosya elle yazılmaz: araclar/insan-pisir.js üretir (insan bedeni ve kıyafet modelleri). Açan: model.js\nconst InsanVeri = ' + JSON.stringify({ iskelet: isk, parca: D }) + ';\nInsanVeri.b64 = "' + Buffer.concat(buf).toString('base64') + '";\n';
  fs.writeFileSync(path.join(__dirname, '..', 'insan-veri.js'), js); console.log('insan-veri.js', (js.length / 1024 / 1024).toFixed(2) + ' MB, internetten', (zlib.gzipSync(js, { level: 9 }).length / 1024 / 1024).toFixed(2) + ' MB', adlar.length, 'parça');
}
const EK = ['./kiyafet.js', './sert.js', './ayakkabi.js', './baslik.js', './sac.js'];
function tumParca() { const h = { ...parca }; EK.forEach(f => { if (fs.existsSync(path.join(__dirname, f))) Object.assign(h, require(f).parca); }); return h; }
module.exports = { paketle, sure, tenMaske, topla, BOYUN_KES, BILEK_KES, elUz, hepsi: () => Object.keys(tumParca()) };
if (require.main === module) {
  const hepsi = tumParca(), ist = process.argv.slice(2).filter(a => a !== 'topla'); const T0 = Date.now();
  if (process.argv[2] !== 'topla') (ist.length ? ist : Object.keys(hepsi)).forEach(a => { if (!hepsi[a]) { console.log('yok:', a, '\nvar olanlar:', Object.keys(hepsi).join(' ')); return; } hepsi[a](); });
  if (!process.env.TOPLAMA) topla(); console.log('toplam', Date.now() - T0, 'ms');
}
