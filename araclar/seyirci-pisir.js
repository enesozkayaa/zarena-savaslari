// Tribün seyircilerini pişirir:  node araclar/seyirci-pisir.js   → ../seyirci-veri.js
// Hazır beden + kıyafet modelleri giydirilir, dört duruşa sokulur (oturma, ayakta kollar havada, alkış açık / kapalı)
// ve az üçgenli hâle getirilir. Aynı köşeler hem yakın (~620 üçgen) hem uzak (~210 üçgen) modelde kullanılır.
const fs = require('fs'), path = require('path'), KOK = path.join(__dirname, '..');
global.InsanVeri = new Function(fs.readFileSync(path.join(KOK, 'insan-veri.js'), 'utf8') + ';return InsanVeri;')();
const Model = require('../model.js'), Y = require('./yontu.js'), IS = Model.iskelet, J = IS.J, KEM = IS.kemik;

// ---------- Küçük matematik ----------
const n3 = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, top = (a, b) => a.map((x, i) => x + b[i]), cik = (a, b) => a.map((x, i) => x - b[i]);
const qc = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qv = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
const yay = (a, b) => { a = n3(a); b = n3(b); const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], q = [...c, 1 + d], l = Math.hypot(...q); return q.map(x => x / l); };
const don = (e, a) => { const s = Math.sin(a / 2); return [e[0] * s, e[1] * s, e[2] * s, Math.cos(a / 2)]; }, X = a => don([1, 0, 0], a), YY = a => don([0, 1, 0], a);
const eklem = k => { const r = k.endsWith('R'), ad = /[LR]$/.test(k) ? k.slice(0, -1) : k, e = J[{ kol: 'omuz', on: 'dirsek', onT: 'dirsek', el: 'elBilek', baldir: 'diz', ayak: 'bilek' }[ad] || ad]; return r ? [-e[0], e[1], e[2]] : e.slice(); };
const EK = KEM.map(eklem), KNO = Object.fromEntries(KEM.map((k, i) => [k, i]));

// ---------- Duruşlar: kemik → dünyadaki yön ----------
// o: { kalca:[x,y,z] yeri, govde:[kalca, bel, göğüs, baş öne eğimi], uyluk, baldir, kol, on: sol tarafın yönü (sağ aynası) }
function durus(o) {
  const R = {}, P = {}; const g = o.govde; R.kalca = X(g[0]); R.bel = X(g[1]); R.gogus = X(g[2]); R.boyun = X((g[2] + g[3]) / 2); R.bas = X(g[3]);
  for (const y of ['L', 'R']) {
    const s = y === 'L' ? 1 : -1, ay = v => [v[0] * s, v[1], v[2]], kolY = ay(IS.kolY), onY = ay(IS.onY), uz = ay(cik(J.diz, J.uyluk)), bz = ay(cik(J.bilek, J.diz));
    R['kopru' + y] = R.gogus; R['kol' + y] = yay(kolY, ay(o.kol)); R['on' + y] = R['onT' + y] = yay(onY, ay(o.on)); R['el' + y] = R['on' + y];
    R['uyluk' + y] = yay(uz, ay(o.uyluk)); R['baldir' + y] = yay(bz, ay(o.baldir)); R['ayak' + y] = R['parmak' + y] = [0, 0, 0, 1];
  }
  KEM.forEach((k, i) => { const a = IS.ata[k]; }); const yap = k => { if (P[k]) return P[k]; const a = IS.ata[k]; if (!a) return (P[k] = o.kalca); const pa = yap(a); return (P[k] = top(pa, qv(R[a], cik(EK[KNO[k]], EK[KNO[a]])))); };
  return KEM.map(k => ({ R: R[k], P: yap(k) }));
}
// Oturma yeri: y=0 oturağın üstü, ayaklar 0,43 aşağıda; +z arenanın ortası
const DUR = [
  durus({ kalca: [0, 0.115, 0], govde: [-0.02, 0.10, 0.20, 0.16], uyluk: [0.20, -0.02, 1], baldir: [0.03, -1, -0.06], kol: [0.24, -0.88, 0.42], on: [-0.10, -0.40, 0.90] }),
  durus({ kalca: [0, -0.43 + 0.945, 0.30], govde: [0, -0.02, -0.04, -0.06], uyluk: [0.10, -1, 0.03], baldir: [0.06, -1, -0.05], kol: [0.50, 0.84, 0.18], on: [0.10, 0.98, 0.16] }),
  durus({ kalca: [0, 0.115, 0], govde: [0, 0.06, 0.10, 0.08], uyluk: [0.20, -0.02, 1], baldir: [0.03, -1, -0.06], kol: [0.30, -0.66, 0.70], on: [-0.18, 0.42, 0.89] }),
  durus({ kalca: [0, 0.115, 0], govde: [0, 0.06, 0.12, 0.10], uyluk: [0.20, -0.02, 1], baldir: [0.03, -1, -0.06], kol: [0.20, -0.66, 0.72], on: [-0.52, 0.40, 0.76] }),
];
const AYNA_K = KEM.map((k, i) => (k.endsWith('L') ? KNO[k.slice(0, -1) + 'R'] : k.endsWith('R') ? KNO[k.slice(0, -1) + 'L'] : i));

// ---------- Parçaları topla ----------
// renk no: 0 ten, 1 üst giysi, 2 alt giysi, 3 saç, 4 ayakkabı/deri
function topla(L, ortuler) {
  const kose = [], I = [];
  for (const { ad, renk, ayna, kes } of L) {
    const m = Model.al(ad); if (!m) throw new Error('yok: ' + ad); const kim = new Map(), g = new Int32Array(m.n);
    for (let i = 0; i < m.n; i++) { const p = [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]], k = p.map(x => Math.round(x * 2e4)).join(); let q = kim.get(k); if (q === undefined) { q = kose.length; kim.set(k, q);
      const s = ayna ? -1 : 1; kose.push({ p: [p[0] * s, p[1], p[2]], n: n3([m.N[i * 4] * s, m.N[i * 4 + 1], m.N[i * 4 + 2]]), K: [0, 1, 2, 3].map(e => (ayna ? AYNA_K[m.K[i * 4 + e]] : m.K[i * 4 + e])), W: [0, 1, 2, 3].map(e => m.W[i * 4 + e] / 255), a: m.M[i * 4] / 255, r: typeof renk === 'function' ? renk(p) : renk, gizli: ad === 'govde' && ortuler.some(o => o[i >> 3] & (1 << (i & 7))) }); } g[i] = q; }
    for (let t = 0; t < m.u * 3; t += 3) { let [a, b, c] = [g[m.I[t]], g[m.I[t + 1]], g[m.I[t + 2]]]; if (a === b || b === c || a === c) continue; if (kose[a].gizli && kose[b].gizli && kose[c].gizli) continue; if (kes && kes(kose[a].p, kose[b].p, kose[c].p)) continue; if (ayna) [b, c] = [c, b]; I.push(a, b, c); }
  }
  return { kose, I };
}
// Kaba sadeleştirme: köşeyi komşusunun üstüne taşır (yeni köşe üretmez). Uzaktan bakılacağı için kopma / ters dönme denetimi gevşektir.
function kaba(P, I, hedef, W) {
  const n = P.length / 3, T = I.length / 3, tri = Int32Array.from(I), olu = new Uint8Array(T), kom = Array.from({ length: n }, () => new Set()), Q = Array.from({ length: n }, () => new Float64Array(10)), sur = new Int32Array(n), yok = new Uint8Array(n), al = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  const nr = (a, b, c) => { const A = al(a), u = cik(al(b), A), v = cik(al(c), A); return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
  const ekle = (i, [A, B, C], D, w) => { const q = Q[i]; q[0] += A * A * w; q[1] += A * B * w; q[2] += A * C * w; q[3] += A * D * w; q[4] += B * B * w; q[5] += B * C * w; q[6] += B * D * w; q[7] += C * C * w; q[8] += C * D * w; q[9] += D * D * w; };
  for (let t = 0; t < T; t++) { const v = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]], N = nr(...v), l = Math.hypot(...N) || 1e-12, u = N.map(x => x / l), p = al(v[0]), D = -(u[0] * p[0] + u[1] * p[1] + u[2] * p[2]); for (const i of v) { ekle(i, u, D, l * 0.5 * W(...al(i))); kom[i].add(t); } }
  const hata = (q, [x, y, z]) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
  const H = [], it = o => { let i = H.length; H.push(o); while (i > 0) { const p = (i - 1) >> 1; if (H[p][0] <= o[0]) break; H[i] = H[p]; i = p; } H[i] = o; }, cek = () => { const r = H[0], o = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= o[0]) break; H[i] = H[c]; i = c; } H[i] = o; } return r; };
  const q = new Float64Array(10), ad = (a, b) => { for (let i = 0; i < 10; i++) q[i] = Q[a][i] + Q[b][i]; const A = al(a), B = al(b), L = (A[0] - B[0]) ** 2 + (A[1] - B[1]) ** 2 + (A[2] - B[2]) ** 2, ea = hata(q, A), eb = hata(q, B), c = 1e-3 * L * L + 1e-12; it(ea < eb ? [Math.max(0, ea) + c, a, b, sur[a], sur[b]] : [Math.max(0, eb) + c, b, a, sur[b], sur[a]]); };
  const gor = new Set(); for (let t = 0; t < T; t++) for (let e = 0; e < 3; e++) { const a = tri[t * 3 + e], b = tri[t * 3 + (e + 1) % 3], k = Math.min(a, b) * n + Math.max(a, b); if (!gor.has(k)) { gor.add(k); ad(a, b); } }
  let kalan = T; while (kalan > hedef && H.length) {
    const [, a, b, s1, s2] = cek(); if (yok[a] || yok[b] || sur[a] !== s1 || sur[b] !== s2) continue;      // b, a'nın üstüne taşınır
    let ters = false; for (const t of kom[b]) { const v = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]]; if (v.includes(a)) continue; const o = nr(...v), y = nr(...v.map(x => (x === b ? a : x))); if (o[0] * y[0] + o[1] * y[1] + o[2] * y[2] < -0.05 * Math.hypot(...o) * Math.hypot(...y)) { ters = true; break; } } if (ters) continue;
    for (const t of kom[b]) { const o = t * 3; if (tri[o] === a || tri[o + 1] === a || tri[o + 2] === a) { olu[t] = 1; kalan--; for (let e = 0; e < 3; e++) if (tri[o + e] !== b) kom[tri[o + e]].delete(t); } else { for (let e = 0; e < 3; e++) if (tri[o + e] === b) tri[o + e] = a; kom[a].add(t); } }
    for (let i = 0; i < 10; i++) Q[a][i] += Q[b][i]; yok[b] = 1; sur[a]++; const k = new Set(); for (const t of kom[a]) for (let e = 0; e < 3; e++) if (tri[t * 3 + e] !== a) k.add(tri[t * 3 + e]); k.forEach(v => ad(a, v));
  }
  const C = []; for (let t = 0; t < T; t++) if (!olu[t]) C.push(tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]); return C;
}
function yap({ parca, hedef = 560, uzak = 190 }) {
  const ort = parca.map(p => Model.al(p.ad)?.ortu).filter(Boolean), M = topla([{ ad: 'govde', renk: p => (p[1] < 0.10 ? 4 : 0) }, ...parca, { ad: 'el_acik', renk: 0 }, { ad: 'el_acik', renk: 0, ayna: true }], ort);
  const mesh = (I) => { const kim = new Map(), sira = [], Q = I.map(v => { let q = kim.get(v); if (q === undefined) { q = sira.length; kim.set(v, q); sira.push(v); } return q; }); return { P: sira.flatMap(v => M.kose[v].p), I: Q, sira }; };
  // yüz ve eller biraz daha ayrıntılı kalsın
  const agir = (x, y, z) => (y > 1.52 ? 1.7 : Math.abs(x) > 0.55 ? 0.5 : 1);
  const a = mesh(M.I), I0 = kaba(a.P, a.I, hedef, agir).map(v => a.sira[v]), b = mesh(I0), r1 = { I: kaba(b.P, b.I, uzak, () => 1) }, n = b.sira.length, K = b.sira.map(v => M.kose[v]);
  const P = [], N = []; for (const D of DUR) {
    const p = K.map(k => { let o = [0, 0, 0]; k.K.forEach((q, e) => { if (k.W[e] > 0) { const v = top(D[q].P, qv(D[q].R, cik(k.p, EK[q]))); o = top(o, v.map(x => x * k.W[e])); } }); return o; });
    const s = K.map(k => { let o = [0, 0, 0]; k.K.forEach((q, e) => { if (k.W[e] > 0) o = top(o, qv(D[q].R, k.n).map(x => x * k.W[e])); }); return n3(o); }), g = K.map(() => [0, 0, 0]);
    for (let t = 0; t < b.I.length; t += 3) { const [i, j, l] = [b.I[t], b.I[t + 1], b.I[t + 2]], u = cik(p[j], p[i]), v = cik(p[l], p[i]), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [i, j, l]) g[q] = top(g[q], f); }
    P.push(p); N.push(s.map((v, i) => { const q = n3(g[i]); return v[0] * q[0] + v[1] * q[1] + v[2] * q[2] > 0 ? n3([v[0] + q[0] * 1.2, v[1] + q[1] * 1.2, v[2] + q[2] * 1.2]) : v; }));
  }
  return { n, P, N, renk: K.map(k => k.r), ao: K.map(k => k.a), I: [...b.I, ...r1.I], u: b.I.length, u1: r1.I.length };
}
const saclar = r => r, V = [
  { parca: [{ ad: 'bas_a', renk: 0 }, { ad: 'tisort', renk: 1 }, { ad: 'etek', renk: 2 }, { ad: 'sac_kisa', renk: 3 }, { ad: 'sakal_kisa', renk: 3 }] },
  { parca: [{ ad: 'bas_b', renk: 0 }, { ad: 'bornoz', renk: 1 }, { ad: 'sac_orta', renk: 3 }] },
  { parca: [{ ad: 'bas_c', renk: 0 }, { ad: 'kazak', renk: 1 }, { ad: 'pant_bol', renk: 2 }, { ad: 'sac_kivircik', renk: 3 }, { ad: 'sakal_uzun', renk: 3 }] },
  { parca: [{ ad: 'bas_a', renk: 0 }, { ad: 'atlet', renk: 1 }, { ad: 'etek', renk: 1 }, { ad: 'sac_uzun', renk: 3 }] },
];
const cikti = [], bilgi = []; let of = 0; const yaz = b => { cikti.push(b); const o = of; of += b.length; return o; };
for (const v of V) {
  const t = Date.now(), m = yap(v), k = { n: m.n, u: m.u, u1: m.u1, of }; let en = 0; m.P.forEach(p => p.forEach(q => q.forEach(x => { en = Math.max(en, Math.abs(x)); })));
  const p16 = new Int16Array(m.n * 12), n8 = new Int8Array(m.n * 12), rk = new Uint8Array(m.n * 2); m.P.forEach((L, d) => L.forEach((p, i) => p.forEach((x, e) => { p16[(d * m.n + i) * 3 + e] = Math.round(x * 16000); }))); m.N.forEach((L, d) => L.forEach((p, i) => p.forEach((x, e) => { n8[(d * m.n + i) * 3 + e] = Math.round(x * 127); }))); m.renk.forEach((r, i) => { rk[i] = r; rk[m.n + i] = Math.round(m.ao[i] * 255); });
  yaz(Buffer.from(p16.buffer)); yaz(Buffer.from(new Uint16Array(m.I).buffer)); yaz(Buffer.from(n8.buffer)); yaz(Buffer.from(rk.buffer)); if (of & 1) yaz(Buffer.alloc(1)); bilgi.push(k); console.log('köşe', m.n, 'üçgen', m.u / 3, m.u1 / 3, 'en uzak', en.toFixed(2), Date.now() - t, 'ms');
}
// yüz çizimi için göz ve ağzın oturma duruşundaki yeri
const bas = DUR[0][KNO.bas], yuz = p => top(bas.P, qv(bas.R, cik(p, EK[KNO.bas]))).map(x => +x.toFixed(4)), goz = yuz(IS.goz), agiz = yuz([0, 1.634, 0.088]); console.log('göz', goz, 'ağız', agiz);
const b64 = Buffer.concat(cikti).toString('base64');
fs.writeFileSync(path.join(KOK, 'seyirci-veri.js'), '// Tribün seyircileri (araclar/seyirci-pisir.js üretir; elle değiştirme)\nconst SeyirciVeri = ' + JSON.stringify({ tur: bilgi, olcek: 1 / 16000, goz, agiz, b64 }) + ';\n'); console.log('yazıldı', (b64.length / 1024).toFixed(0), 'KB');
