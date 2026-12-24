// =============================================================
// Zarena Savaşları - SESLER (sürüm 24)
// Hiç ses dosyası yok: demirin çınlaması, tahtanın tok sesi, kumda ayak, seyircinin uğultusu
// titreşen cisimlerin hesabından üretilir. Ses geldiği yerden duyulur (sağ / sol, uzak / yakın),
// taş arenada yankılanır.
// =============================================================

// Sesler hesaplanırken oyun takılmasın diye üretim arka planda yapılır: aynı dosya bir Worker olarak da açılır (ISCI).
const Ses = (() => {
  const ISCI = typeof window === 'undefined';
  let ctx = null, ana = null, yanki = null, acik = true, SR = 44100;
  try { acik = localStorage.getItem('zs.ses') !== '0'; } catch (e) { }
  const rs = (a = 1, b = 0) => b + Math.random() * (a - b), PI2 = Math.PI * 2, YUK = 0.62;

  function baslat() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)(); SR = ctx.sampleRate; ana = ctx.createGain(); ana.gain.value = acik ? YUK : 0; const s = ctx.createDynamicsCompressor(); s.threshold.value = -16; s.ratio.value = 5; s.attack.value = 0.003; s.release.value = 0.18; 
        // en sonda yumuşak sınır: üst üste patlamalarda ses çatlamasın
        const ks = ctx.createGain(), ys = ctx.createWaveShaper(), eg = new Float32Array(2049); ks.gain.value = 0.6; for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) / 0.6, u = Math.abs(x); eg[i] = u < 0.7 ? x : Math.sign(x) * (0.7 + 0.28 * Math.tanh((u - 0.7) / 0.28)); } ys.curve = eg; ana.connect(s).connect(ks).connect(ys).connect(ctx.destination);
        yanki = ctx.createConvolver(); yanki.buffer = yankiYap(); const g = ctx.createGain(); g.gain.value = 0.55; yanki.connect(g).connect(ana); isciKur() || isit();
      } catch (e) { ctx = null; return; }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => { });
  }
  function degistir() { acik = !acik; if (ana) ana.gain.setTargetAtTime(acik ? YUK : 0, ctx.currentTime, 0.05); try { localStorage.setItem('zs.ses', acik ? '1' : '0'); } catch (e) { } return acik; }
  addEventListener('pointerdown', () => { if (!ctx) baslat(); else if (ctx.state === 'suspended') ctx.resume().catch(() => { }); }, { passive: true });

  // ================= Ses üretimi =================
  const uret = (sn, f, sr = SR, halka = false) => { const n = Math.max(1, sn * sr | 0), b = ISCI ? null : ctx.createBuffer(1, n, sr), d = ISCI ? new Float32Array(n) : b.getChannelData(0); f(d, n, sr); let e = 0; for (let i = 0; i < n; i++) e = Math.max(e, Math.abs(d[i])); if (e > 0) for (let i = 0; i < n; i++) d[i] *= 0.95 / e; const s = halka ? 0 : Math.min(n, sr * 0.004 | 0); for (let i = 0; i < s; i++) d[n - 1 - i] *= i / s; return b || { d, sr }; };
  // titreşen cisim: her kip kendi hızında söner
  function kip(d, sr, f0, L, bas = 0) { for (const [k, g, s] of L) { const w = PI2 * f0 * k / sr, r = Math.exp(-1 / (s * sr)), c = 2 * r * Math.cos(w), r2 = r * r; if (f0 * k > sr * 0.45) continue; let y1 = Math.sin(w) * g, y2 = 0; for (let i = bas; i < d.length; i++) { d[i] += y1; const y = c * y1 - r2 * y2; y2 = y1; y1 = y; } } }
  // süzülmüş gürültü: f ve genlik zamana bağlı olabilir
  function gur(d, sr, o) { let l = 0, b = 0; const n = d.length, F = typeof o.f === 'function' ? o.f : () => o.f, G = o.g, q = 1 / (o.q || 1); for (let i = 0; i < n; i++) { const t = i / sr, g = G(t); if (g <= 0 && !l && !b) continue; const w = 2 * Math.sin(Math.PI * Math.min(0.22, F(t) / sr)), x = Math.random() * 2 - 1; l += w * b; const h = x - l - q * b; b += w * h; d[i] += (o.tip === 'al' ? l : o.tip === 'yu' ? h : b) * g; } }
  const son = (a, s) => t => a * Math.exp(-t / s), can = (a, u) => t => (t < u ? a * Math.sin(Math.PI * t / u) ** 2 : 0);
  // yaylı tel
  function tel(d, sr, f, g, s, bas = 0) { const n = Math.round(sr / f), b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = Math.random() * 2 - 1; const r = Math.exp(-n / (s * sr)); let p = 0, o = 0; for (let i = bas; i < d.length; i++) { const x = b[p]; d[i] += x * g; b[p] = (x * 0.5 + o * 0.5) * r; o = x; p = (p + 1) % n; } }
  // ---------- İnsan sesi: gırtlak + ağız boşluğu. Kalabalık böyle yüzlerce sesten kurulur ----------
  // Harflerin tınısını ağız boşluğunun rezonansları (Hz) verir: ilk dördü harfe göre değişir, sonrakiler herkeste aynıdır. i burada "ı" sesidir
  const UNLU = { a: [760, 1180, 2500, 3500], e: [560, 1720, 2480, 3450], i: [400, 1340, 2380, 3300], o: [520, 910, 2430, 3300], u: [370, 880, 2300, 3200] }, BANT = [100, 125, 190, 270, 380, 480, 600], UST = [4500, 5500, 6500], SN = new Float32Array(512); for (let i = 0; i < 512; i++) SN[i] = Math.sin(PI2 * i / 512);
  const biri = L => L[Math.random() * L.length | 0], kisi = () => { const k = Math.random(); return k < 0.64 ? { f0: rs(160, 102), boy: rs(1.05, 0.94) } : k < 0.93 ? { f0: rs(260, 185), boy: rs(1.20, 1.10) } : { f0: rs(360, 285), boy: rs(1.36, 1.24) }; };      // erkek, kadın, çocuk
  // sesin tek bir devri. egim: 1.1 sakin konuşma, 0.5 bağırma (bağıran sesin tizleri güçlüdür)
  function devir(f0, R, boy, egim, Z) { const T = new Float32Array(512), H = Math.min(56, 5000 / f0 | 0); let e = 0; for (let h = 1; h <= H; h++) { const f = h * f0; let g = h ** -egim * f / Math.hypot(f, 190) * Math.hypot(1, f / 1600) ** (1 - egim); for (let k = 0; k < 7; k++) { const F = (k < 4 ? R[k] : UST[k - 4]) * boy; g *= F * F / Math.sqrt((F * F - f * f) ** 2 + (BANT[k] * boy * f) ** 2); } e += g * g; const z = Z[h]; for (let i = 0; i < 512; i++) T[i] += g * SN[(h * i + z) & 511]; } const k = 1 / Math.sqrt(e / 2 || 1); for (let i = 0; i < 512; i++) T[i] *= k; return T; }
  // P: heceler [süre, perde, harf, güç]. Perde, ağız ve nefes bir heceden ötekine kayar; titreme düzensizdir (düzenli titreyince kuzu gibi meler)
  function insan(d, sr, bas, P, o) {
    const N = d.length, Z = Array.from({ length: 60 }, () => Math.random() * 512 | 0), tb = {}, tab = u => tb[u] ??= devir(o.f, UNLU[u], o.boy, o.egim, Z), kp = 1 - Math.exp(-16 / ((o.kay || 0.04) * sr)), kg = 1 - Math.exp(-1 / (0.016 * sr)), pr = o.puruz || 0;
    let p = Math.random() * 512, f = P[0][1], gu = 0, h1 = 0, h2 = 0, h3 = 0, A = null, B = null, i = bas, dp = 0, kb = 1, x0 = 0;
    for (const [sn, f1, u, g1] of P) {
      const n = sn * sr | 0, kes = o.hece ? n * 0.66 | 0 : n, gec = 1 / (0.055 * sr), uns = o.hece && u && Math.random() < 0.4 ? 0.05 * sr | 0 : 0; if (u) { A = B || tab(u); B = tab(u); }
      for (let k = 0; k < n; k++, i++) {
        if (!(k & 15)) { h1 += (Math.random() - 0.5) * 0.012 - h1 * 0.10; h2 += (Math.random() - 0.5) * 0.0068 - h2 * 0.005; h3 += (Math.random() - 0.5) * 0.9 - h3 * 0.22; if (f1) f += (f1 - f) * kp; dp = f * (1 + h1 + h2) * 512 / sr; kb = Math.max(0.1, 1 + pr * h3); }
        const j = o.dola ? i % N : i; if (j >= N) return; gu += ((k < kes ? g1 : g1 * 0.22) - gu) * kg; p += dp; const q = p & 511, w = k * gec; let y = 0; if (A) { y = B[q]; if (w < 1) y = A[q] + (y - A[q]) * w; }
        if (k < uns) { const x = Math.random() * 2 - 1; y = y * 0.5 + (x - x0) * 0.35; x0 = x; } d[j] += y * gu * kb * o.g;
      }
    }
  }
  // konuşan biri: birkaç hecelik cümleler, vurgulu heceler, nefes araları
  function konus(d, sr, bas, sn, g, coskun = 0) {
    const k = kisi(), f = k.f0 * (1.05 + 0.45 * coskun), P = []; for (let t = 0; t < sn;) { const s = rs(0.25, 0.10), v = Math.random() < 0.28; P.push([s, f * (1.10 - 0.24 * t / sn) * (v ? rs(1.38, 1.14) : rs(1.07, 0.90)), biri('aaaeeiiooiu'), (v ? 1.25 : 1) * rs(1, 0.45)]); t += s; if (Math.random() < 0.13) { const b = rs(0.26, 0.07); P.push([b, 0, null, 0]); t += b; } } P.push([0.06, 0, null, 0]);
    insan(d, sr, bas, P, { f, boy: k.boy, egim: 0.66 - 0.32 * coskun, g, hece: true, dola: true });
  }
  // haykıran biri: "heeey!", "yaaa!", "ooo!": perde hızla çıkar, asılı kalır, sonra düşer
  function haykir(d, sr, bas, sn, g, L = ['ea', 'ea', 'aa', 'aa', 'oa', 'eo', 'oo', 'uu'], dola = false) {
    const k = kisi(), f = k.f0 * rs(2.15, 1.45), [a, b] = biri(L), t = rs(1.06, 0.92); insan(d, sr, bas, [[rs(0.09, 0.03), f * rs(0.80, 0.60), a, 0.7], [rs(0.24, 0.12), f * 1.05, a, 1], [sn * 0.30, f * t, b, rs(1, 0.8)], [sn * 0.25, f * t * rs(1.0, 0.86), b, 0.8], [sn * 0.22, f * rs(0.84, 0.66), b, 0.42], [sn * 0.14, f * rs(0.62, 0.45), b, 0.12], [0.10, 0, null, 0]], { f, boy: k.boy, egim: 0.22, g, kay: rs(0.17, 0.08), puruz: Math.random() < 0.5 ? rs(0.34, 0.12) : 0.05, dola });
  }
  function islik(d, sr, bas, g) { const L = biri([[[0.07, 2000], [0.10, 2900], [0.20, 3050], [0.12, 2050]], [[0.06, 1700], [0.09, 2500], [0.04, 2450], [0.10, 2100], [0.26, 3150], [0.10, 2300]]]), kay = rs(1.1, 0.88); let f = L[0][1] * kay, p = 0, a = 0, i = bas, h = 0; for (const [sn, f1] of [...L, [0.05, 0]]) for (let k = sn * sr | 0; k > 0; k--, i++) { if (i >= d.length) return; if (f1) f += (f1 * kay - f) * 0.0016; h += (Math.random() - 0.5) * 0.02 - h * 0.01; a += ((f1 ? 1 : 0) - a) * 0.004; p += PI2 * f * (1 + h * 0.02) / sr; d[i] += Math.sin(p) * a * g * (0.85 + h); } }
  // tek el çırpma: avuç boşluğunun kısa tınısı
  function cirp(d, sr, bas, g) { const w = PI2 * 680 * 2 ** rs(2.25) / sr, s = rs(0.0060, 0.0022), r = Math.exp(-1 / (s * sr)), c = 2 * r * Math.cos(w), r2 = r * r, m = Math.min(d.length, bas + s * sr * 6 | 0), ns = 0.0016 * sr; let y1 = 0, y2 = 0; for (let i = bas; i < m; i++) { const x = (Math.random() * 2 - 1) * Math.exp(-(i - bas) / ns), y = x + c * y1 - r2 * y2; y2 = y1; y1 = y; d[i] += (y * 0.42 + x * 0.45) * g; } }
  // alkışlayanlar: herkes kendi hızında çırpar
  function alkisla(d, sr, n, g, zarf) { for (let k = 0; k < n; k++) { const ar = rs(0.33, 0.20), u = rs(1, 0.12) ** 2; for (let t = rs(0.5); t < d.length / sr; t += ar * rs(1.12, 0.9)) { const z = zarf(t); if (z > 0.02 && Math.random() < 0.5 + z) cirp(d, sr, t * sr | 0, g * u * z * rs(1.1, 0.7)); } } }
  // yumuşak rastgele dalga (hz: saniyede kaç dalga); dolanınca başıyla sonu birleşir
  function dalga(n, sr, hz) { const m = Math.max(3, Math.round(n / sr * hz)), v = Float32Array.from({ length: m }, () => Math.random() + Math.random() + Math.random() - 1.5); return i => { const x = i / n * m, a = x | 0, t = x - a, s = t * t * (3 - 2 * t); return v[a % m] + (v[(a + 1) % m] - v[a % m]) * s; }; }
  // uzaktaki binlerce insan: yüksek sesle konuşan insanların ses tayfına göre biçilmiş, her bandı ayrı dalgalanan uğultu
  const TAYF = [[150, -14], [240, -5], [390, -0.5], [620, 0], [980, -2.5], [1500, -8.5], [2300, -16], [3500, -26], [5200, -40]];
  function ugulda(d, sr, g, { tiz = 0, kip = 0.5, hiz = 4, zarf = null, dola = false } = {}) {
    const n = d.length, x = new Float32Array(n), W = dola ? sr * 0.05 | 0 : 0; for (const [f, db] of TAYF) { for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const a = g * 10 ** ((db + tiz * Math.log2(f / 500)) / 20), m = dalga(n, sr, hiz * rs(1.3, 0.75)), w = PI2 * f / sr, al = Math.sin(w) / 2.1, b0 = al / (1 + al), a1 = 2 * Math.cos(w) / (1 + al), a2 = (1 - al) / (1 + al); let x1 = 0, x2 = 0, y1 = 0, y2 = 0, z = 1; for (let i = -W; i < n; i++) { const X = x[i < 0 ? i + n : i], y = b0 * (X - x2) + a1 * y1 - a2 * y2; x2 = x1; x1 = X; y2 = y1; y1 = y; if (i < 0) continue; if (!(i & 31)) z = a * Math.exp(kip * m(i)) * (zarf ? zarf(i / sr) : 1); d[i] += y * z; } }
  }
  // taş tribünün dağıttığı ses: yakın sesler uzaklaşır, birbirine karışır
  function dagit(d, sr, sn, oran, dola) {
    const n = d.length, y = new Float32Array(n), S = [0.0297, 0.0371, 0.0411, 0.0437, 0.0531].map(t => ({ b: new Float32Array(t * sr | 0), p: 0, g: 10 ** (-3 * t / sn), l: 0 })), G = [0.0053, 0.0017].map(t => ({ b: new Float32Array(t * sr | 0), p: 0 }));
    for (let t = dola ? 0 : 1; t < 2; t++) for (let i = 0; i < n; i++) { const x = d[i]; let o = 0; for (const c of S) { const v = c.b[c.p]; o += v; c.l += (v - c.l) * 0.72; c.b[c.p] = x + c.l * c.g; if (++c.p >= c.b.length) c.p = 0; } o *= 0.32; for (const c of G) { const v = c.b[c.p], w = o + v * 0.6; c.b[c.p] = w; o = v - w * 0.6; if (++c.p >= c.b.length) c.p = 0; } if (t) y[i] = o; }
    for (let i = 0; i < n; i++) d[i] = d[i] * (1 - oran) + y[i] * oran;
  }

  function yankiYap() { const n = SR * 1.25 | 0, b = ctx.createBuffer(2, n, SR); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / SR; l += (Math.random() * 2 - 1 - l) * (0.55 * Math.exp(-t * 2.2) + 0.08); d[i] = l * Math.exp(-t / 0.24) * 0.5; } for (const [t, g] of [[0.031, 0.5], [0.047, 0.38], [0.073, 0.3], [0.098, 0.22]]) { const i = (t + c * 0.004) * SR | 0; for (let k = 0; k < 60; k++) d[i + k] += (Math.random() * 2 - 1) * g * (1 - k / 60); } } return b; }

  const TARIF = {
    celik: () => uret(0.75, (d, n, sr) => { const f = rs(1250, 860); kip(d, sr, f, [[1, 0.5, 0.26], [1.47, 0.75, 0.21], [2.09, 0.9, 0.16], [2.56, 0.6, 0.13], [3.42, 0.6, 0.10], [4.31, 0.45, 0.07], [5.63, 0.35, 0.05]]); gur(d, sr, { f: 5200, q: 0.8, tip: 'yu', g: son(0.75, 0.006) }); gur(d, sr, { f: 3400, q: 3, g: t => 0.10 * Math.exp(-t / 0.06) }); }),
    demir: () => uret(0.9, (d, n, sr) => { const f = rs(430, 290); kip(d, sr, f, [[1, 0.9, 0.30], [1.58, 0.8, 0.26], [2.24, 0.75, 0.20], [2.92, 0.5, 0.15], [3.6, 0.45, 0.12], [4.9, 0.4, 0.08], [6.7, 0.3, 0.05]]); gur(d, sr, { f: 2800, tip: 'yu', g: son(0.6, 0.007) }); gur(d, sr, { f: 180, tip: 'al', g: son(1.3, 0.035) }); }),
    tava: () => uret(1.1, (d, n, sr) => { const f = rs(690, 600); kip(d, sr, f, [[1, 1, 0.42], [1.006, 0.6, 0.40], [2.31, 0.75, 0.24], [3.87, 0.45, 0.15], [5.7, 0.35, 0.09]]); gur(d, sr, { f: 2400, tip: 'yu', g: son(0.5, 0.005) }); }),
    tahta: () => uret(0.28, (d, n, sr) => { const f = rs(260, 170); kip(d, sr, f, [[1, 1, 0.045], [2.71, 0.6, 0.028], [5.2, 0.42, 0.016], [8.1, 0.25, 0.009]]); gur(d, sr, { f: 1500, q: 1, g: son(0.5, 0.010) }); }),
    et: () => uret(0.30, (d, n, sr) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / sr; p += PI2 * (62 + 95 * Math.exp(-t / 0.025)) / sr; d[i] += Math.sin(p) * Math.exp(-t / 0.055) * 0.95; } gur(d, sr, { f: 620, tip: 'al', g: son(0.9, 0.028) }); gur(d, sr, { f: rs(1900, 1300), q: 1.4, g: son(0.55, 0.009) }); }),
    yumusak: () => uret(0.34, (d, n, sr) => { gur(d, sr, { f: 330, tip: 'al', g: t => Math.min(1, t / 0.006) * Math.exp(-t / 0.06) }); gur(d, sr, { f: 2600, q: 0.8, g: t => 0.10 * Math.min(1, t / 0.02) * Math.exp(-t / 0.08) }); }),
    karton: () => uret(0.2, (d, n, sr) => { kip(d, sr, rs(330, 240), [[1, 0.7, 0.022], [2.3, 0.5, 0.014], [4.1, 0.3, 0.009]]); gur(d, sr, { f: 1100, q: 0.8, g: son(0.9, 0.018) }); }),
    cam: () => uret(0.7, (d, n, sr) => { const f = rs(2700, 2100); kip(d, sr, f, [[1, 0.8, 0.18], [1.62, 0.7, 0.13], [2.53, 0.6, 0.09], [3.4, 0.4, 0.06]]); for (let k = 0; k < 9; k++) kip(d, sr, rs(6200, 3000), [[1, rs(0.35, 0.1), rs(0.05, 0.015)]], rs(0.18) * sr | 0); gur(d, sr, { f: 6000, tip: 'yu', g: son(0.5, 0.01) }); }),
    gicirt: () => uret(0.26, (d, n, sr) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / n, f = 620 + 900 * Math.sin(Math.PI * Math.min(1, t * 1.35)) + 60 * Math.sin(t * 90); p += f / sr; const s = 2 * (p % 1) - 1; d[i] += (s * 0.5 + Math.sin(PI2 * p) * 0.6) * Math.sin(Math.PI * t) ** 0.6; } }),
    sulu: () => uret(0.36, (d, n, sr) => { for (let k = 0; k < 6; k++) { const b = rs(0.10) * sr | 0, f = rs(900, 380); for (let i = b; i < n; i++) { const t = (i - b) / sr; d[i] += Math.sin(PI2 * f * (1 + t * 5) * t) * Math.exp(-t / 0.022) * rs(0.42, 0.38); } } gur(d, sr, { f: t => 2600 * Math.exp(-t / 0.05) + 300, tip: 'al', g: son(1.1, 0.045) }); }),
    gitar: () => uret(1.5, (d, n, sr) => { [82, 110, 147, 196, 247].forEach((f, i) => tel(d, sr, f * rs(1.03, 0.97), 0.32, 0.7, i * 0.012 * sr | 0)); kip(d, sr, 180, [[1, 0.9, 0.05], [2.4, 0.5, 0.03]]); gur(d, sr, { f: 1400, g: son(0.4, 0.012) }); }),
    savur: () => uret(0.30, (d, n, sr) => { gur(d, sr, { f: t => 340 + 1050 * Math.exp(-(((t - 0.13) / 0.055) ** 2)), q: 2.2, g: can(1, 0.28) }); }),
    savurAgir: () => uret(0.40, (d, n, sr) => { gur(d, sr, { f: t => 170 + 520 * Math.exp(-(((t - 0.18) / 0.075) ** 2)), q: 2.2, g: can(1, 0.38) }); }),
    adim: () => uret(0.17, (d, n, sr) => { gur(d, sr, { f: rs(1500, 900), q: 0.8, g: t => (Math.exp(-(((t - 0.018) / 0.013) ** 2)) + 0.7 * Math.exp(-(((t - 0.075) / 0.028) ** 2))) * (Math.random() < 0.55 ? 1 : 0.25) }); gur(d, sr, { f: 150, tip: 'al', g: son(1.0, 0.022) }); }),
    govde: () => uret(0.7, (d, n, sr) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / sr; p += PI2 * (44 + 46 * Math.exp(-t / 0.04)) / sr; d[i] += Math.sin(p) * Math.exp(-t / 0.10); } gur(d, sr, { f: 380, tip: 'al', g: son(1.0, 0.05) }); gur(d, sr, { f: 1700, q: 0.7, g: t => 0.30 * Math.min(1, t / 0.03) * Math.exp(-t / 0.15) * (Math.random() < 0.6 ? 1 : 0.3) }); }),
    zar: () => uret(0.13, (d, n, sr) => { kip(d, sr, rs(2300, 1700), [[1, 0.8, 0.008], [1.63, 0.6, 0.006], [2.7, 0.35, 0.004]]); kip(d, sr, rs(330, 240), [[1, 0.65, 0.030], [2.6, 0.35, 0.016]]); gur(d, sr, { f: 3500, g: son(0.3, 0.003) }); }),
    gong: () => uret(4.2, (d, n, sr) => { kip(d, sr, 88, [[1, 1, 1.6], [1.51, 0.75, 1.4], [1.985, 0.7, 1.25], [2.44, 0.55, 1.0], [3.01, 0.5, 0.85], [3.63, 0.42, 0.7], [4.27, 0.36, 0.55], [5.41, 0.3, 0.42], [7.1, 0.22, 0.3], [9.3, 0.16, 0.22]]); for (let i = 0; i < n; i++) d[i] *= 0.5 + 0.5 * Math.min(1, i / sr / 0.05); gur(d, sr, { f: 420, tip: 'al', g: son(0.8, 0.03) }); }),
    boru: () => uret(2.1, (d, n, sr) => { let f = 0; const F = [[0, 98], [0.42, 98], [0.46, 147], [2.1, 147]]; let l = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / sr; let a = F[0][1]; for (let k = 0; k < F.length - 1; k++) if (t >= F[k][0]) a = F[k][1] + (F[k + 1][1] - F[k][1]) * Math.min(1, (t - F[k][0]) / (F[k + 1][0] - F[k][0])); f += a * (1 + 0.004 * Math.sin(t * 34)) / sr; const w = f % 1, s = (2 * w - 1) + 0.6 * (2 * ((f * 1.003) % 1) - 1) + 0.4 * (2 * ((f * 2.001) % 1) - 1), e = Math.min(1, t / 0.06) * Math.min(1, (2.1 - t) / 0.5) * (t > 0.40 && t < 0.46 ? 0.5 : 1), fc = 380 + 900 * e * Math.min(1, t / 0.2), q = 2 * Math.sin(Math.PI * fc / sr); l += q * b; const h = s - l - 0.7 * b; b += q * h; d[i] = l * e; } }),
    patlama: () => uret(2.0, (d, n, sr) => { gur(d, sr, { f: t => 60 + 900 * Math.exp(-t / 0.10), tip: 'al', g: t => 1.6 * Math.exp(-t / 0.38) }); let p = 0; for (let i = 0; i < n; i++) { const t = i / sr; p += PI2 * (30 + 60 * Math.exp(-t / 0.12)) / sr; d[i] += Math.sin(p) * Math.exp(-t / 0.36) * 0.9; } for (let k = 0; k < 26; k++) kip(d, sr, rs(2200, 500), [[1, rs(0.12, 0.03), 0.008]], rs(1.4, 0.25) * sr | 0); }),
    alevle: () => uret(1.5, (d, n, sr) => { gur(d, sr, { f: t => 160 + 620 * Math.exp(-(((t - 0.3) / 0.35) ** 2)), tip: 'al', g: t => Math.min(1, t / 0.07) * Math.exp(-Math.max(0, t - 0.75) / 0.25) * (0.8 + 0.2 * Math.random()) }); for (let k = 0; k < 30; k++) kip(d, sr, rs(3200, 900), [[1, rs(0.12, 0.02), 0.003]], rs(1.3) * sr | 0); }),
    yay: () => uret(0.5, (d, n, sr) => { tel(d, sr, rs(215, 180), 0.9, 0.09); gur(d, sr, { f: t => 2600 * Math.exp(-t / 0.10) + 500, q: 1.6, g: t => 0.35 * Math.exp(-t / 0.09) }); }),
    lastik: () => uret(0.3, (d, n, sr) => { tel(d, sr, rs(330, 270), 0.8, 0.05); gur(d, sr, { f: 1500, q: 1.4, g: can(0.5, 0.2) }); }),
    fisfis: () => uret(0.30, (d, n, sr) => { gur(d, sr, { f: 3600, q: 0.6, g: t => Math.min(1, t / 0.02) * Math.exp(-Math.max(0, t - 0.12) / 0.05) }); }),
    zincir: () => uret(1.5, (d, n, sr) => { for (let k = 0; k < 34; k++) kip(d, sr, rs(2600, 1100), [[1, rs(0.3, 0.08), 0.03], [1.7, 0.12, 0.02]], (k / 34 * 0.95 + rs(0.03)) * sr | 0); kip(d, sr, 92, [[1, 2.0, 0.16], [2.3, 1.2, 0.12], [3.9, 0.8, 0.10], [7.7, 0.5, 0.06]], sr | 0); }),
    can: () => uret(1.4, (d, n, sr) => kip(d, sr, 1046, [[1, 0.8, 0.42], [2.0, 0.5, 0.3], [2.76, 0.32, 0.2], [5.4, 0.16, 0.09]])),
    para: () => uret(0.7, (d, n, sr) => { for (let k = 0; k < 5; k++) kip(d, sr, rs(4600, 3300), [[1, 0.6, 0.09], [1.52, 0.4, 0.06], [2.4, 0.25, 0.04]], (k * 0.045 + rs(0.02)) * sr | 0); }),
    parilti: () => uret(1.2, (d, n, sr) => { [1, 1.25, 1.5, 2, 2.5].forEach((k, i) => kip(d, sr, 784 * k, [[1, 0.4, 0.30], [2.01, 0.16, 0.2]], i * 0.055 * sr | 0)); }),
    // seyirci: sürekli uğultu (döngü), coşku, "ooh!", alkış
    ugultu: () => uret(8, (d, n, sr) => { for (let k = 0; k < 80; k++) konus(d, sr, (k + rs(1)) / 80 * n | 0, rs(2.4, 0.7), rs(1, 0.3) ** 1.4, Math.random() ** 2); for (let k = 0; k < 10; k++) haykir(d, sr, (k + rs(1)) / 10 * n | 0, rs(0.9, 0.35), rs(0.7, 0.3), undefined, true); dagit(d, sr, 0.9, 0.62, true); const y = dalga(n, sr, 0.5); for (let i = 0; i < n; i++) d[i] *= 1 + 0.16 * y(i); ugulda(d, sr, 2.2, { kip: 0.42, hiz: 4, dola: true }); }, 22050, true),
    coskuS: () => uret(3.6, (d, n, sr) => { for (let k = 0; k < 74; k++) haykir(d, sr, (k < 54 ? 0.02 + 0.42 * Math.random() ** 1.7 : rs(1.5, 0.5)) * sr | 0, rs(2.0, 0.6), rs(1, 0.2) ** 1.5); for (let k = 0; k < 2; k++) islik(d, sr, rs(1.7, 0.25) * sr | 0, rs(1.0, 0.45)); alkisla(d, sr, 26, 0.9, t => Math.min(1, t / 0.6) * Math.exp(-Math.max(0, t - 1.7) / 0.6)); dagit(d, sr, 1.1, 0.55); for (let i = 0; i < n; i++) d[i] *= Math.exp(-Math.max(0, i / sr - 1.3) / 0.8); ugulda(d, sr, 5.6, { tiz: 2.4, kip: 0.35, hiz: 5, zarf: t => Math.min(1, t / 0.28) ** 1.5 * Math.exp(-Math.max(0, t - 1.0) / 0.9) }); for (let i = 0; i < n; i++) d[i] *= Math.min(1, (n - i) / sr / 0.9); }, 22050),
    ohS: () => uret(1.9, (d, n, sr) => { for (let k = 0; k < 58; k++) { const q = kisi(), f = q.f0 * rs(1.55, 1.15), sn = rs(1.15, 0.6), u = Math.random() < 0.8 ? 'o' : 'a'; insan(d, sr, rs(0.20) ** 1.3 * sr | 0, [[0.06, f * 0.94, u, 0.7], [sn * 0.26, f * rs(1.2, 1.06), u, 1], [sn * 0.34, f * rs(0.98, 0.88), u, 0.75], [sn * 0.40, f * rs(0.78, 0.62), 'u', 0.25], [0.12, 0, null, 0]], { f, boy: q.boy, egim: 0.45, g: rs(1, 0.2) ** 1.5, kay: 0.11, puruz: rs(0.2) }); } dagit(d, sr, 1.0, 0.55); for (let i = 0; i < n; i++) d[i] *= Math.exp(-Math.max(0, i / sr - 0.7) / 0.5); ugulda(d, sr, 4.4, { tiz: -1.5, kip: 0.3, hiz: 5, zarf: t => Math.min(1, t / 0.12) * Math.exp(-Math.max(0, t - 0.45) / 0.38) }); for (let i = 0; i < n; i++) d[i] *= Math.min(1, (n - i) / sr / 0.6); }, 22050),
    alkisS: () => uret(3.0, (d, n, sr) => { alkisla(d, sr, 95, 1, t => Math.min(1, t / 0.35) * Math.exp(-Math.max(0, t - 1.4) / 0.55)); dagit(d, sr, 0.8, 0.4); for (let i = 0; i < n; i++) d[i] *= Math.min(1, (n - i) / sr / 0.5); }, 22050),
    atesS: () => uret(3, (d, n, sr) => { gur(d, sr, { f: 260, tip: 'al', g: t => 0.5 * (0.8 + 0.2 * Math.sin(t * 21) * Math.sin(t * 4.2)) * Math.min(1, t * 8, (3 - t) * 8) }); for (let k = 0; k < 42; k++) kip(d, sr, rs(4200, 1200), [[1, rs(0.5, 0.06), rs(0.004, 0.001)]], rs(2.9) * sr | 0); }, 22050),
  };
  if (ISCI) { onmessage = e => { SR = e.data.sr; for (const ad of e.data.L) { const { d, sr } = TARIF[ad](); postMessage({ ad, d, sr }, [d.buffer]); } }; return null; }
  const depo = new Map(), KOPYA = { et: 4, adim: 6, zar: 5, celik: 4, demir: 4, tahta: 4, savur: 4, ugultu: 1, atesS: 1, gong: 1, boru: 1, zincir: 1, can: 1, parilti: 1, patlama: 2, para: 2, alkisS: 2, coskuS: 3, ohS: 4, gitar: 2, alevle: 2 }, AGIR = new Set(['ugultu', 'coskuS', 'ohS', 'atesS']);
  const ONCE = ['et', 'savur', 'adim', 'celik', 'zar', 'tahta', 'can', 'ugultu', 'demir', 'savurAgir', 'govde', 'coskuS', 'gong', 'boru', 'ohS', 'atesS', 'alkisS', 'zincir'];
  const koy = (ad, b) => { const L = depo.get(ad); if (L) L.push(b); else depo.set(ad, [b]); };
  // Aynı sesten birkaç değişik kopya: art arda duyunca yapay gelmesin (kopyaları arka plandaki işçi hazırlar)
  function al(ad, no) { const L = depo.get(ad); if (L) return L[(no ?? Math.floor(Math.random() * L.length)) % L.length]; if (isci && AGIR.has(ad)) return null; const b = TARIF[ad](); koy(ad, b); return b; }
  let isci = null;
  function isciKur() {
    try {
      isci = new Worker(document.querySelector('script[src*="ses.js"]')?.src || 'ses.js'); const L = [...ONCE, ...Object.keys(TARIF).filter(a => !ONCE.includes(a))], tam = L.slice(); for (let k = 2; k <= 6; k++) tam.push(...L.filter(a => (KOPYA[a] || 3) >= k)); let kalan = tam.length;
      isci.onmessage = ({ data: { ad, d, sr } }) => { const b = ctx.createBuffer(1, d.length, sr); b.copyToChannel(d, 0); koy(ad, b); if (!--kalan) { isci.terminate(); isci = null; } };
      isci.onerror = () => { isci = null; isit(); }; isci.postMessage({ sr: SR, L: tam }); return true;
    } catch (e) { isci = null; return false; }
  }
  // İşçi açılamazsa: en çok kullanılanlar aralıklarla burada hazırlanır
  function isit() { let i = 0; const f = () => { if (!ctx || i >= ONCE.length) return; const ad = ONCE[i++]; if (!depo.has(ad)) al(ad); setTimeout(f, 90); }; setTimeout(f, 200); }

  // ================= Çalma: nereden geliyor? =================
  const sg = () => (typeof Sahne !== 'undefined' ? Sahne.camera : null);
  function yer(p) { const c = sg(); if (!p || !c) return null; const e = c.matrixWorld.elements, dx = p.x - e[12], dy = (p.y || 0) - e[13], dz = p.z - e[14], u = Math.hypot(dx, dy, dz) || 0.01; return { u, pan: Math.max(-0.85, Math.min(0.85, (dx * e[0] + dy * e[1] + dz * e[2]) / Math.max(1.5, u))) }; }
  let calan = 0;
  function cal(ad, ses = 0.5, o = {}) {
    if (!ctx || !acik || ctx.state !== 'running' || calan > 42) return null; const y = yer(o.p), k = y ? 1 / (1 + (y.u / 7) ** 1.35) : 1, g = ses * k; if (g < 0.006) return null;
    const tampon = al(ad, o.no); if (!tampon) return null; const s = ctx.createBufferSource(), a = ctx.createGain(), t = ctx.currentTime + (o.gec || 0); s.buffer = tampon; s.playbackRate.value = (o.hiz || 1) * (o.sabit ? 1 : rs(1.06, 0.94)); a.gain.value = g; let u = s;
    if (y && y.u > 5) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(900, 19000 / (1 + (y.u / 9) ** 1.4)); u = u.connect(f); } u = u.connect(a); const pan = y ? y.pan : o.pan || 0; if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; u = u.connect(p); }
    u.connect(ana); if (yanki && o.yanki !== 0) { const w = ctx.createGain(); w.gain.value = (o.yanki ?? 0.35) * (y ? 0.6 + Math.min(1.4, y.u / 9) : 0.5); u.connect(w).connect(yanki); } calan++; s.onended = () => { calan--; }; s.start(t); return s;
  }
  // seyirci sesi dört bir yandan gelir: iki ayrı kopya, biri solda biri sağda
  function kal(ad, ses, o = {}) { const y = Math.random() < 0.5 ? 1 : -1, no = rs(12) | 0; cal(ad, ses * 0.74, { ...o, no, pan: 0.75 * y }); cal(ad, ses * 0.74, { ...o, no: no + 1, pan: -0.75 * y, gec: (o.gec || 0) + rs(0.11, 0.02) }); }
  const ses1 = f => (...a) => { try { return f(...a); } catch (e) { return null; } };

  // ---------- Sürekli sesler: seyirci uğultusu ve ateş ----------
  let ug = null, at = null, ugH = 0, ugK = 0, cosT = 0;
  function dongu(ad, genis) {
    const g = ctx.createGain(); g.gain.value = 0; g.connect(ana);      // geniş: aynı kayıt solda ve sağda ayrı yerden, ayrı hızda döner; tekrar ettiği duyulmaz
    (genis && ctx.createStereoPanner ? [[-0.8, 0.965, 0], [0.8, 1.045, 0.5]] : [[0, 1, 0]]).forEach(([pan, hiz, bas]) => { const s = ctx.createBufferSource(); s.buffer = al(ad); s.loop = true; s.playbackRate.value = hiz; let u = s; if (pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; u = s.connect(p); } u.connect(g); s.start(0, bas * s.buffer.duration); }); return { g };
  }
  function ortam(kalabalik) { ugH = kalabalik; }
  function kare(dt, atesYakin = 0) { if (!ctx || ctx.state !== 'running') return; if (!ug && depo.has('ugultu') && ugH > 0) ug = dongu('ugultu', true); if (!at && depo.has('atesS')) at = dongu('atesS'); ugK = Math.max(0, ugK - dt * 0.45); cosT -= dt; if (ug) ug.g.gain.setTargetAtTime(acik ? ugH * (0.16 + 0.22 * ugK) : 0, ctx.currentTime, 0.25); if (at) at.g.gain.setTargetAtTime(acik ? atesYakin * 0.20 : 0, ctx.currentTime, 0.15); }

  // ================= Oyunun kullandığı sesler =================
  const VUR = { celik: 'celik', demir: 'demir', agir: 'demir', tava: 'tava', tahta: 'tahta', saman: 'yumusak', kumas: 'yumusak', tuy: 'yumusak', balik: 'sulu', cam: 'cam', gicirt: 'gicirt', gitar: 'gitar', domates: 'sulu', terlik: 'karton', karton: 'karton', su: 'sulu', tas: 'tahta', ates: 'alevle', yay: 'tahta' };
  const API = {
    zar(p) { cal('zar', 0.25, { p, hiz: 1.2 }); cal('zar', 0.2, { p, gec: 0.07, hiz: 1.3 }); }, zarDus(h = 1, p) { cal('zar', Math.min(0.8, 0.22 + h * 0.13), { p }); }, zarTik(h = 0.3, p) { cal('zar', Math.min(0.32, 0.05 + h * 0.13), { p, hiz: 1.2 }); },
    cik(p) { cal('tahta', 0.42, { p }); cal('yumusak', 0.18, { p }); }, sec() { cal('para', 0.30); cal('can', 0.12, { hiz: 1.12, sabit: 1 }); }, kotuSec() { kal('ohS', 0.24); cal('tahta', 0.3, { hiz: 0.7 }); },
    sira() { cal('can', 0.22, { sabit: 1 }); cal('can', 0.18, { hiz: 1.335, gec: 0.13, sabit: 1 }); }, tik() { cal('tahta', 0.26, { hiz: 1.9 }); }, uyari() { cal('tahta', 0.4, { hiz: 0.8 }); },
    savur(agir, p, k = 1) { cal(agir ? 'savurAgir' : 'savur', (agir ? 0.42 : 0.30) * k, { p, yanki: 0.15 }); },
    atis(t, p) { if (t === 'ates') { cal('alevle', 0.42, { p, hiz: 1.5 }); } else if (t === 'ok') cal('yay', 0.42, { p }); else if (t === 'su') cal('fisfis', 0.26, { p }); else if (t === 'tas' || t === 'lastik') cal('lastik', 0.36, { p }); else cal('savur', 0.34, { p }); },
    vur(g = 1, m = 'yumruk', p) { cal('et', Math.min(0.95, 0.42 + g * 0.26), { p }); const a = VUR[m]; if (a) cal(a, (a === 'celik' ? 0.13 : a === 'demir' ? 0.2 : a === 'gitar' ? 0.5 : a === 'tava' ? 0.42 : a === 'gicirt' ? 0.34 : 0.32) * Math.min(1.3, 0.5 + g * 0.5), { p, hiz: a === 'celik' ? 0.8 : 1 }); },
    blok(m = 'celik', p, g = 1) { const a = m === 'kol' ? 'et' : VUR[m] || 'demir'; cal(a, (m === 'kol' ? 0.4 : 0.46) * Math.min(1.3, 0.5 + g * 0.5), { p }); if (a === 'demir' || a === 'celik') cal(a === 'demir' ? 'celik' : 'demir', 0.22 * g, { p }); cal('et', 0.16, { p, hiz: 0.8 }); },
    sicrat(p) { cal('sulu', 0.5, { p }); }, olum() { kal('ohS', 0.30); ugK = 1; }, patla(p) { cal('sulu', 0.34, { p, hiz: 1.8 }); cal('parilti', 0.12, { p }); }, patlama(p) { cal('patlama', 0.95, { p, yanki: 0.8 }); }, alevle(p) { cal('alevle', 0.62, { p }); },
    guc(t) { cal('parilti', 0.30, { hiz: { mana: 0.75, hiz: 1.25, can: 1, koruma: 0.88 }[t] || 1, sabit: 1 }); }, alan() { cal('boru', 0.42, { hiz: 0.66, sabit: 1 }); cal('alevle', 0.4, { hiz: 0.7 }); }, yanik() { cal('alevle', 0.18, { hiz: 2 }); },
    gong() { cal('gong', 0.62, { sabit: 1, yanki: 0.6 }); cal('boru', 0.30, { sabit: 1, gec: 0.02, yanki: 0.8 }); }, alkis() { kal('alkisS', 0.42); kal('coskuS', 0.42, { gec: 0.05 }); ugK = 1; }, kazandi() { cal('boru', 0.32, { hiz: 1.335, sabit: 1, yanki: 0.9 }); cal('boru', 0.26, { hiz: 1.682, sabit: 1, gec: 0.45, yanki: 0.9 }); kal('coskuS', 0.55, { gec: 0.1 }); kal('alkisS', 0.44, { gec: 0.4 }); ugK = 1; }, kaybetti() { cal('gong', 0.42, { hiz: 0.75, sabit: 1 }); kal('ohS', 0.36, { gec: 0.1 }); },
    adim(g, p, benim) { cal('adim', (benim ? 0.10 : 0.075) + g * 0.055, { p, yanki: 0.12 }); }, govde(g, p) { cal('govde', 0.62 * g, { p }); }, dustu(m, p, g = 1) { const a = m === 'sandik' ? 'tahta' : VUR[m] || 'tahta'; cal(a, (a === 'celik' || a === 'demir' ? 0.22 : 0.3) * g, { p }); if (m === 'sandik') { cal('govde', 0.7, { p }); cal('para', 0.4, { p }); } else cal('adim', 0.3 * g, { p, hiz: 0.7 }); },
    kapi(p) { cal('zincir', 0.42, { p, sabit: 1 }); }, kapiVur(p) { cal('demir', 0.8, { p, hiz: 0.5 }); cal('govde', 0.5, { p }); },
    // seyirci coşar (k: 1 biraz … 5 çok)
    cosku(k = 1) { ugK = Math.min(1, ugK + k * 0.28); if (!ug || cosT > 0) return; cosT = 0.9; kal(k >= 1.5 ? 'coskuS' : 'ohS', Math.min(0.5, 0.10 + k * 0.09)); if (k >= 3) kal('alkisS', 0.28, { gec: 0.3 }); },
  };
  for (const k of Object.keys(API)) API[k] = ses1(API[k]);
  return { baslat, degistir, get acik() { return acik; }, ...API, ortam, kare: ses1(kare), cal: ses1(cal), TARIF, depo };
})();
