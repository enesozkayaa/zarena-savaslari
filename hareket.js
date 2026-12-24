// =============================================================
// Zarena Savaşları - HAREKET (gerçekçi yürüyüş, dövüş, düşüş)
// Hazır animasyon dosyası yok: adımlar yere basan ayaktan, vuruşlar elin izlediği yaydan hesaplanır.
// Ayak yere bastığında kaymaz; gövde hızlanınca eğilir; ölen oyuncu fizik kurallarıyla yığılır.
// =============================================================

const Hareket = (() => {
  const T = THREE, PI = Math.PI, V3 = T.Vector3, Q4 = T.Quaternion;
  const kis = (x, a, b) => (x < a ? a : x > b ? b : x), yum = (a, b, x) => { const t = kis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, kar = (a, b, t) => a + (b - a) * t, sar = a => Math.atan2(Math.sin(a), Math.cos(a)), frac = x => x - Math.floor(x);
  let ISK = null, K = null, OF = null;
  // dışarıya haber: ayak bastı / gövde yere çarptı (toz, iz, ses için)
  const haber = { adim: null, carpma: null };

  // ---------- Geçici nesneler ----------
  const tv = Array.from({ length: 24 }, () => new V3()), tq = Array.from({ length: 14 }, () => new Q4()), tm = new T.Matrix4(), X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1), eu = new T.Euler();
  const _x = new V3(), _y = new V3(), _z = new V3();
  // y ekseni kesin, z yaklaşık: dönüş
  function eksen(q, y, z) { _y.copy(y).normalize(); _x.crossVectors(_y, z); if (_x.lengthSq() < 1e-8) _x.crossVectors(_y, Math.abs(_y.z) < 0.9 ? Z : X); _x.normalize(); _z.crossVectors(_x, _y); tm.makeBasis(_x, _y, _z); return q.setFromRotationMatrix(tm); }
  function eksenX(q, y, x) { _y.copy(y).normalize(); _x.copy(x).addScaledVector(_y, -x.dot(_y)).normalize(); _z.crossVectors(_x, _y); tm.makeBasis(_x, _y, _z); return q.setFromRotationMatrix(tm); }
  const ypr = (q, yaw, pitch, roll) => q.setFromEuler(eu.set(pitch, yaw, roll, 'YXZ'));

  // ================= Duruşlar =================
  // El hedefi: [sapın yeri (omuz ortasına göre, metre), D (silahın/başparmağın yönü), F (parmakların/keskin yüzün yönü)]
  // x: karakterin solu, y: yukarı, z: ileri
  const P = (g, d, f) => [...g, ...d, ...f];
  const RAHAT = { R: P([-0.275, -0.630, 0.050], [0.18, 0.10, 1], [0.05, -1, 0.12]), L: P([0.275, -0.630, 0.050], [-0.18, 0.10, 1], [-0.05, -1, 0.12]), gy: 0, gp: 0.02, gr: 0, ky: 0, cm: 0, ot: 0 };
  const SOL_BOS = P([0.225, -0.275, 0.275], [-0.35, 0.80, 0.35], [-0.35, -0.10, 0.95]), KALKAN = P([0.170, -0.245, 0.355], [-0.10, 0.98, 0.06], [0.22, -0.05, 0.97]), KALKAN_BLOK = P([0.045, -0.095, 0.420], [0.0, 1, 0.02], [0.02, 0.0, 1]);
  const S = (R, L, gy = 0, gp = 0, gr = 0, ky = 0, cm = 0, ot = 0) => ({ R, L, gy, gp, gr, ky, cm, ot });
  const AILE = (() => {
    // --- yumruk ---
    const yR = P([-0.105, -0.085, 0.290], [0.40, 0.85, 0.20], [0.10, -0.15, 1]), yL = P([0.115, -0.045, 0.375], [-0.40, 0.85, 0.20], [-0.05, -0.15, 1]);
    const yumruk = { dur: S(yR, yL, -0.42, 0.08, 0, -0.30, 0.055), v: [
      [[0.045, S(P([-0.17, -0.06, 0.15], [0.45, 0.85, 0.1], [0.1, -0.1, 1]), yL, -0.75, 0.08, 0, -0.45, 0.07)], [0.11, S(P([0.015, 0.035, 0.640], [0.95, 0.15, 0.05], [0.02, 0.0, 1]), P([0.15, -0.02, 0.23], [-0.4, 0.85, 0.2], [0, -0.1, 1]), 0.50, 0.14, 0.05, 0.25, 0.09, 0.10)], [0.17, S(P([0.035, 0.030, 0.590], [0.95, 0.15, 0.05], [0.02, 0.0, 1]), yL, 0.45, 0.14, 0.05, 0.2, 0.09, 0.08)], [0.36, null]],
      [[0.03, S(yR, P([0.14, -0.05, 0.28], [-0.4, 0.85, 0.2], [0, -0.1, 1]), -0.55, 0.06, 0, -0.35, 0.06)], [0.09, S(P([-0.10, -0.04, 0.24], [0.4, 0.85, 0.2], [0.1, -0.1, 1]), P([0.005, 0.030, 0.660], [-0.95, 0.15, 0.05], [0, 0, 1]), -0.80, 0.12, -0.04, -0.45, 0.07, 0.08)], [0.15, S(yR, P([0.02, 0.025, 0.600], [-0.95, 0.15, 0.05], [0, 0, 1]), -0.75, 0.11, -0.04, -0.4, 0.07, 0.06)], [0.32, null]],
      [[0.05, S(P([-0.20, -0.36, 0.20], [0.7, 0.2, 0.6], [0.1, 0.5, 0.8]), yL, -0.70, 0.18, 0.10, -0.4, 0.14)], [0.12, S(P([-0.005, 0.10, 0.46], [0.90, -0.10, -0.40], [0, 0.95, 0.30]), P([0.16, -0.10, 0.22], [-0.4, 0.85, 0.2], [0, -0.1, 1]), 0.35, -0.10, -0.05, 0.2, 0.0, 0.10)], [0.19, S(P([0.0, 0.16, 0.40], [0.90, -0.10, -0.40], [0, 0.95, 0.30]), yL, 0.40, -0.12, -0.05, 0.2, 0.0, 0.08)], [0.42, null]]] };
    // --- tek elle kesen/vuran (kılıç, sopa, tava…) ---
    const kR = P([-0.215, -0.275, 0.335], [-0.10, 0.84, 0.50], [0.10, -0.45, 0.88]);
    const capraz = [[0.050, S(P([-0.365, 0.115, 0.015], [-0.42, 0.62, -0.66], [0.15, -0.62, -0.76]), null, -0.78, -0.04, -0.06, -0.45, 0.05)], [0.095, S(P([-0.225, 0.085, 0.425], [-0.32, 0.72, 0.60], [0.55, -0.55, 0.62]), null, -0.20, 0.06, 0.02, -0.1, 0.07, 0.10)], [0.130, S(P([-0.010, -0.085, 0.560], [0.30, 0.22, 0.93], [0.72, -0.66, -0.10]), null, 0.18, 0.18, 0.05, 0.15, 0.10, 0.16)], [0.185, S(P([0.225, -0.330, 0.400], [0.84, -0.40, 0.36], [0.10, -0.72, -0.68]), null, 0.48, 0.24, 0.06, 0.3, 0.11, 0.14)], [0.260, S(P([0.230, -0.400, 0.300], [0.86, -0.40, 0.10], [0.0, -0.4, -0.9]), null, 0.45, 0.20, 0.04, 0.25, 0.09, 0.08)], [0.50, null]];
    const ters = [[0.050, S(P([0.250, -0.040, 0.260], [0.82, 0.45, -0.30], [-0.35, -0.10, 0.93]), null, 0.55, 0.02, 0.05, 0.3, 0.05)], [0.095, S(P([0.160, -0.060, 0.480], [0.76, 0.26, 0.60], [-0.62, 0.0, 0.78]), null, 0.30, 0.08, 0.02, 0.15, 0.07, 0.08)], [0.130, S(P([-0.080, -0.095, 0.575], [0.05, 0.14, 0.99], [-0.99, -0.1, 0.05]), null, -0.10, 0.10, 0, -0.1, 0.09, 0.13)], [0.190, S(P([-0.400, -0.130, 0.330], [-0.90, 0.06, 0.42], [-0.40, -0.10, -0.90]), null, -0.62, 0.06, -0.05, -0.4, 0.08, 0.10)], [0.270, S(P([-0.430, -0.180, 0.200], [-0.96, 0.10, 0.10], [-0.1, -0.1, -0.98]), null, -0.70, 0.04, -0.05, -0.42, 0.07, 0.05)], [0.50, null]];
    const tepe = [[0.055, S(P([-0.170, 0.335, 0.040], [-0.05, 0.50, -0.86], [0, -0.86, -0.50]), null, -0.40, -0.14, 0, -0.25, 0.02)], [0.100, S(P([-0.130, 0.260, 0.430], [-0.02, 0.86, 0.50], [0, -0.50, 0.86]), null, -0.10, 0.10, 0, -0.05, 0.06, 0.10)], [0.135, S(P([-0.070, -0.060, 0.590], [0.02, 0.16, 0.98], [0, -0.98, 0.16]), null, 0.12, 0.30, 0, 0.1, 0.12, 0.18)], [0.195, S(P([-0.020, -0.400, 0.440], [0.06, -0.62, 0.78], [0, -0.78, -0.62]), null, 0.20, 0.42, 0, 0.12, 0.15, 0.14)], [0.290, S(P([-0.040, -0.430, 0.400], [0.05, -0.50, 0.86], [0, -0.86, -0.50]), null, 0.12, 0.34, 0, 0.1, 0.12, 0.08)], [0.56, null]];
    const kes = { dur: S(kR, SOL_BOS, -0.34, 0.06, 0, -0.26, 0.05), v: [capraz, ters, tepe] };
    // --- iki elle tutulan ağır silahlar ---
    const iR = P([-0.080, -0.330, 0.330], [-0.34, 0.80, 0.48], [0.25, -0.42, 0.87]);
    const agir = v => v.map(([t, d], i) => (d ? [t, S(P([d.R[0] * 0.80 + (i === 0 ? -0.02 : 0), d.R[1] + (i === 0 ? 0.02 : 0), d.R[2] * 0.92 + 0.02], d.R.slice(3, 6), d.R.slice(6)), null, d.gy * 1.1, d.gp * 1.15, d.gr, d.ky * 1.15, d.cm + 0.03, d.ot * 1.1)] : [t + 0.12, null]));
    const iki = { iki: 1, dur: S(iR, null, -0.30, 0.07, 0, -0.28, 0.06), v: [agir(capraz), agir(tepe), agir(ters)] };
    // --- mızrak: iki elle dürtme ---
    const dR = P([-0.235, -0.320, 0.040], [0.16, 0.10, 0.98], [0.0, -0.98, 0.10]);
    const durt = [[0.045, S(P([-0.270, -0.250, -0.100], [0.16, 0.06, 0.98], [0, -0.98, 0.06]), null, -0.75, 0.02, 0, -0.5, 0.08)], [0.110, S(P([-0.080, -0.170, 0.500], [0.05, 0.02, 1.0], [0, -1, 0.02]), null, -0.02, 0.20, 0, 0.0, 0.14, 0.24)], [0.165, S(P([-0.090, -0.175, 0.470], [0.05, 0.02, 1.0], [0, -1, 0.02]), null, -0.05, 0.19, 0, 0.0, 0.14, 0.22)], [0.300, S(P([-0.230, -0.270, 0.050], [0.14, 0.08, 0.98], [0, -0.98, 0.08]), null, -0.50, 0.06, 0, -0.35, 0.08, 0.05)], [0.46, null]];
    const mizrak = { iki: 1, sapOfs: 0.52, dur: S(dR, null, -0.52, 0.08, 0, -0.36, 0.07), v: [durt] };
    // --- yay: solda yay, sağda kiriş ---
    const yayL = P([0.070, -0.015, 0.640], [-0.10, 0.99, 0.0], [0, 0, 1]), yayR = P([-0.075, 0.045, 0.070], [0.0, 0.90, -0.30], [0.12, 0.05, 1]);
    const yay = { nisan: 1, dur: S(yayR, yayL, -0.95, 0.02, 0, -0.55, 0.03), v: [[[0.035, S(P([-0.200, 0.040, -0.020], [0.0, 0.85, -0.4], [0.1, 0.1, 1]), P([0.075, -0.020, 0.655], [-0.12, 0.98, 0.10], [0, 0, 1]), -1.05, 0.0, 0, -0.55, 0.03)], [0.20, S(P([-0.225, 0.060, -0.060], [0.0, 0.9, -0.3], [0.1, 0.1, 1]), P([0.090, -0.060, 0.630], [-0.10, 0.99, 0.0], [0, 0, 1]), -0.98, 0.0, 0, -0.55, 0.03)], [0.36, S(P([-0.150, 0.140, -0.130], [-0.2, -0.75, -0.6], [0.2, 0.55, -0.8]), P([0.100, -0.100, 0.600], [-0.1, 0.99, 0], [0, 0, 1]), -0.90, 0.02, 0, -0.5, 0.03)], [0.56, S(P([0.030, -0.080, 0.500], [0.0, 0.95, 0.0], [0.05, 0.0, 1]), P([0.090, -0.060, 0.600], [-0.1, 0.99, 0], [0, 0, 1]), -0.70, 0.04, 0, -0.45, 0.04)], [0.82, null]]] };
    // --- tabanca tutuşu: arbalet, su tabancası ---
    const nR = P([-0.095, -0.115, 0.300], [0.06, 0.99, -0.10], [0.0, 0.06, 1]), nL = P([0.035, -0.105, 0.560], [-0.75, 0.40, 0.25], [0.25, 0.75, 0.6]);
    const nisan = { nisan: 1, dur: S(nR, nL, -0.50, 0.04, 0, -0.38, 0.045), v: [[[0.030, S(P([-0.100, -0.085, 0.235], [0.06, 0.98, -0.22], [0, 0.18, 1]), P([0.035, -0.065, 0.500], [-0.75, 0.4, 0.25], [0.25, 0.75, 0.6]), -0.56, -0.03, 0, -0.40, 0.045)], [0.13, S(P([-0.095, -0.110, 0.290], [0.06, 0.99, -0.10], [0, 0.08, 1]), nL, -0.50, 0.03, 0, -0.38, 0.045)], [0.24, null]]] };
    // --- sapan / el lastiği: solda çatal, sağda gerilen lastik ---
    const sapL = P([0.060, -0.015, 0.600], [0.0, 1, 0.02], [0, 0, 1]), sapR = P([-0.060, 0.010, 0.170], [0.25, 0.85, -0.1], [0.05, 0.0, 1]);
    const sapan = { nisan: 1, dur: S(sapR, sapL, -0.78, 0.03, 0, -0.48, 0.045), v: [[[0.030, S(P([-0.040, 0.020, 0.280], [0.25, 0.85, -0.1], [0, 0.05, 1]), P([0.062, -0.030, 0.570], [0, 0.99, 0.14], [0, -0.1, 1]), -0.80, 0.02, 0, -0.48, 0.045)], [0.16, S(P([-0.070, -0.010, 0.230], [0.25, 0.85, -0.1], [0, 0.05, 1]), sapL, -0.75, 0.03, 0, -0.45, 0.045)], [0.32, S(P([0.020, -0.050, 0.470], [0.25, 0.85, -0.1], [0, 0, 1]), sapL, -0.62, 0.05, 0, -0.4, 0.045)], [0.56, null]]] };
    // --- omuz üstünden atış: domates, bomba, terlik ---
    const aR = P([-0.300, 0.040, 0.050], [0.30, 0.60, -0.72], [0.05, 0.72, 0.66]);
    const at = { nisan: 1, dur: S(aR, SOL_BOS, -0.58, -0.02, 0, -0.42, 0.05), v: [[[0.030, S(P([-0.320, 0.150, -0.080], [0.30, 0.45, -0.82], [0.0, 0.85, 0.45]), P([0.17, -0.06, 0.42], [-0.3, 0.8, 0.3], [-0.2, 0.1, 1]), -0.85, -0.10, -0.05, -0.55, 0.05)], [0.085, S(P([-0.170, 0.260, 0.420], [0.35, 0.80, 0.30], [0.05, 0.10, 1]), P([0.22, -0.20, 0.20], [-0.3, 0.8, 0.3], [-0.2, 0.1, 1]), 0.05, 0.12, 0.05, 0.05, 0.08, 0.12)], [0.140, S(P([0.020, -0.050, 0.580], [0.60, 0.40, 0.65], [0.1, -0.85, 0.50]), P([0.25, -0.33, 0.06], [-0.3, 0.6, 0.6], [-0.1, -0.6, 0.8]), 0.38, 0.30, 0.06, 0.25, 0.11, 0.16)], [0.230, S(P([0.160, -0.400, 0.360], [0.7, 0.1, 0.7], [0.1, -0.95, 0.1]), SOL_BOS, 0.42, 0.30, 0.04, 0.25, 0.10, 0.10)], [0.52, null]]] };
    // --- asa ---
    const sR = P([-0.270, -0.250, 0.320], [0.04, 0.985, 0.16], [0.15, -0.16, 0.97]);
    const asa = { nisan: 1, dur: S(sR, SOL_BOS, -0.30, 0.03, 0, -0.24, 0.035), v: [[[0.035, S(P([-0.280, -0.120, 0.180], [0.05, 0.92, -0.38], [0.1, 0.38, 0.92]), P([0.24, -0.16, 0.34], [-0.4, 0.8, 0.3], [-0.3, 0.2, 0.95]), -0.62, -0.10, 0, -0.4, 0.04)], [0.090, S(P([-0.110, -0.060, 0.540], [0.10, 0.60, 0.80], [0.0, -0.80, 0.60]), P([0.24, -0.10, 0.42], [-0.4, 0.8, 0.3], [-0.2, 0.3, 0.95]), 0.10, 0.18, 0, 0.1, 0.09, 0.14)], [0.200, S(P([-0.120, -0.070, 0.520], [0.10, 0.62, 0.78], [0, -0.78, 0.62]), P([0.24, -0.12, 0.40], [-0.4, 0.8, 0.3], [-0.2, 0.3, 0.95]), 0.08, 0.16, 0, 0.1, 0.08, 0.12)], [0.50, null]]] };
    // --- kısa bıçak: hızlı saplama ve kesme ---
    const hR = P([-0.170, -0.240, 0.330], [0.12, 0.55, 0.83], [0.05, -0.83, 0.55]);
    const hancer = { dur: S(hR, P([0.150, -0.140, 0.330], [-0.4, 0.8, 0.3], [-0.2, 0.1, 1]), -0.30, 0.13, 0, -0.24, 0.095), v: [
      [[0.035, S(P([-0.240, -0.220, 0.120], [0.10, 0.20, 0.97], [0, -0.97, 0.20]), null, -0.62, 0.10, 0, -0.4, 0.11)], [0.090, S(P([-0.020, -0.090, 0.600], [0.02, 0.06, 1.0], [0, -1, 0.06]), null, 0.25, 0.22, 0, 0.15, 0.13, 0.18)], [0.140, S(P([-0.030, -0.100, 0.560], [0.02, 0.06, 1.0], [0, -1, 0.06]), null, 0.22, 0.20, 0, 0.12, 0.13, 0.14)], [0.32, null]],
      [[0.035, S(P([0.200, -0.060, 0.330], [0.72, 0.30, 0.60], [-0.7, 0.0, 0.7]), null, 0.35, 0.10, 0, 0.2, 0.09)], [0.085, S(P([-0.060, -0.080, 0.570], [0.05, 0.12, 0.99], [-0.99, 0, 0.05]), null, -0.10, 0.12, 0, -0.05, 0.10, 0.12)], [0.140, S(P([-0.340, -0.120, 0.330], [-0.86, 0.10, 0.50], [-0.5, -0.1, -0.86]), null, -0.55, 0.10, 0, -0.35, 0.10, 0.08)], [0.32, null]]] };
    return { yumruk, kes, iki, mizrak, yay, nisan, sapan, at, asa, hancer };
  })();
  const ZAR = [[0.12, S(P([-0.300, -0.330, -0.060], [0.2, 0.3, 0.95], [0.1, -0.95, -0.2]), null, -0.35, 0.05, 0, -0.1, 0.02)], [0.26, S(P([-0.110, -0.170, 0.520], [0.75, 0.55, 0.2], [0.05, 0.1, 1]), null, 0.18, 0.22, 0, 0.08, 0.03)], [0.36, S(P([-0.080, -0.120, 0.560], [0.85, 0.35, 0.2], [0.05, 0.0, 1]), null, 0.20, 0.24, 0, 0.08, 0.03)], [0.62, null]];
  // alkış: eller göğüs önünde açılıp kapanır (sağ, sol)
  const ALKIS = [[P([-0.145, -0.150, 0.335], [0.10, 0.42, -0.9], [0.22, 0.86, 0.45]), P([0.145, -0.165, 0.330], [-0.10, 0.42, -0.9], [-0.22, 0.86, 0.45])], [P([0.020, -0.105, 0.375], [0.05, 0.42, -0.9], [0.05, 0.88, 0.46]), P([-0.020, -0.120, 0.370], [-0.05, 0.42, -0.9], [-0.05, 0.88, 0.46])]];
  const KUTLA = [S(P([-0.300, 0.420, 0.080], [0.3, 0.2, -1], [0.05, 1, 0.1]), P([0.300, 0.400, 0.080], [-0.3, 0.2, -1], [-0.05, 1, 0.1]), 0, -0.12, 0, 0, 0.0), S(P([-0.260, 0.230, 0.200], [0.4, 0.5, -0.8], [0.05, 0.85, 0.5]), P([0.260, 0.210, 0.200], [-0.4, 0.5, -0.8], [-0.05, 0.85, 0.5]), 0, 0.02, 0, 0, 0.06)];

  // ================= Kurulum =================
  function kur(h, isk) {
    ISK = isk; K = isk.KNO; const J = Object.fromEntries(Object.entries(isk.J).map(([k, v]) => [k, new V3(...v)])), f = (a, b) => a.clone().sub(b), ay = v => new V3(-v.x, v.y, v.z);
    if (!OF) { OF = { bel: f(J.bel, J.kalca), gogus: f(J.gogus, J.bel), boyun: f(J.boyun, J.gogus), bas: f(J.bas, J.boyun), kopru: [f(J.kopru, J.gogus)], omuz: [f(J.omuz, J.kopru)], uyluk: [f(J.uyluk, J.kalca)], top: f(J.parmak, J.bilek), ayakY: J.bilek.y, kalcaY: J.kalca.y }; ['kopru', 'omuz', 'uyluk'].forEach(k => OF[k].push(ay(OF[k][0]))); OF.topR = ay(OF.top); }
    const s = {
      h, km: h.userData.kemik, ilk: true, v: new V3(), iv: new V3(), op: new V3(), oyon: 0, dyon: 0, faz: 0, geri: false, pelYaw: 0, har: 0, hop: 0,
      ayak: [0, 1].map(() => ({ x: 0, z: 0, yaw: 0, hal: 'bas', x0: 0, z0: 0, yaw0: 0, t0: 0, tz: 0, ay: 0, egim: 0, y0: 0 })),
      R: RAHAT.R.slice(), L: RAHAT.L.slice(), g: { gy: 0, gp: 0, gr: 0, ky: 0, cm: 0, ot: 0 }, yay: { p: 0, r: 0, y: 0, vp: 0, vr: 0, vy: 0, bp: 0, vbp: 0, d: 0, vd: 0 }, egimP: 0, egimR: 0,
      vurus: null, sira: 0, blk: 0, savas: 1, kutla: 0, zaman: Math.random() * 20, solDon: 0, sagDon: 0, bakYaw: 0, bakT: 0, bakH: 0, kirp: 0, kirpT: 2, aile: AILE.yumruk, kalkan: false, ayk: { yuk: 0, topuk: 0 }, tarz: {}, rag: null, canli: [], kalcaY: 0.93, puls: 0, goster: 1,
    };
    return s;
  }
  function kusandi(h, k) {
    const s = h.userData.hareket; if (!s) return; s.silahB = k.silah || null; s.aile = AILE[k.silah?.aile] || AILE.yumruk; s.kalkan = !!k.kalkan && !k.silah?.sol; s.kolKalkan = !!k.kalkan && !!k.silah?.sol; s.ayk = { yuk: k.ayak?.yuk || 0, topuk: k.ayak?.topuk || 0 }; s.tarz = { ...(k.ayak?.tarz || {}), ...(k.bacak?.tarz || {}), ...(k.govde?.tarz || {}) }; s.vurus = null; s.agirlik = k.silah?.agirlik ?? 1; s.kolAc = k.govde?.kolAc || 0; s.gizle = !!k.silah?.mermiGizle;
    s.canli = ['kafa', 'govde', 'bacak', 'ayak', 'silah', 'kalkan'].map(y => k[y]?.canli).filter(Boolean);
  }

  // ================= Kol çözümü (omuz-dirsek-bilek) =================
  // bilek hedefine uzan; bilek ve önkol insan sınırlarında kalsın
  function kolCoz(s, sag, hd, gogusP, gogusQ, kutup) {
    const i = sag ? 1 : 0, km = s.km, kK = km[sag ? K.kopruR : K.kopruL], kU = km[sag ? K.kolR : K.kolL], kO = km[sag ? K.onR : K.onL], kT = km[sag ? K.onTR : K.onTL], kE = km[sag ? K.elR : K.elL], isr = sag ? -1 : 1;
    const D = tv[0].set(hd[3], hd[4], hd[5]).normalize(), F = tv[1].set(hd[6], hd[7], hd[8]); F.addScaledVector(D, -F.dot(D)).normalize();
    const Qh = tq[0]; _z.copy(D); _y.copy(F).negate(); _x.crossVectors(_y, _z); tm.makeBasis(_x, _y, _z); Qh.setFromRotationMatrix(tm);
    const W = tv[2].copy(ISK.tutus[i]).applyQuaternion(Qh).negate(); W.x += hd[0]; W.y += hd[1]; W.z += hd[2]; W.add(s.omOrta);       // bilek
    // köprücük: kol kalkınca omuz da kalkar
    const kp = kK.position.copy(OF.kopru[i]).applyQuaternion(gogusQ).add(gogusP), om0 = tv[3].copy(OF.omuz[i]).applyQuaternion(gogusQ).add(kp), kal = yum(-0.05, 0.42, W.y - om0.y), ile = yum(0.22, 0.52, Math.hypot(W.x - om0.x, W.z - om0.z) * Math.sign(W.z - om0.z));
    ypr(tq[1], -isr * ile * 0.30, 0, isr * kal * 0.42); kK.quaternion.copy(gogusQ).multiply(tq[1]);
    const O = tv[4].copy(OF.omuz[i]).applyQuaternion(kK.quaternion).add(kp), L1 = ISK.L.kol, L2 = ISK.L.on, d = tv[5].copy(W).sub(O); let L = d.length(); const en = (L1 + L2) * 0.988, mn = 0.12; const dh = tv[6].copy(d).multiplyScalar(1 / (L || 1)); L = kis(L, mn, en); W.copy(O).addScaledVector(dh, L);
    const a = kis((L1 * L1 + L * L - L2 * L2) / (2 * L), -L1, L1), b = Math.sqrt(Math.max(1e-6, L1 * L1 - a * a)), p0 = tv[7].copy(kutup).addScaledVector(dh, -kutup.dot(dh)); if (p0.lengthSq() < 1e-4) p0.set(isr, -0.2, 0).addScaledVector(dh, -(dh.x * isr - 0.2 * dh.y)); p0.normalize();
    const E = tv[8], p = tv[9], ax = tv[10], Qf = tq[2], rel = tq[3], coz = don => { p.copy(p0).applyAxisAngle(dh, don); E.copy(O).addScaledVector(dh, a).addScaledVector(p, b); ax.crossVectors(dh, p); eksenX(Qf, tv[11].copy(E).sub(W), ax); rel.copy(Qf).invert().multiply(Qh); if (rel.w < 0) rel.set(-rel.x, -rel.y, -rel.z, -rel.w); return sar(2 * Math.atan2(rel.y, rel.w)); };
    // önkol fazla burulacaksa dirseği döndür
    const an = sag ? 'sagDon' : 'solDon'; let tw = coz(s[an]); const dene = 0.30; { const t1 = Math.abs(coz(s[an] + dene)), t2 = Math.abs(coz(s[an] - dene)), t0 = Math.abs(tw); let hed = s[an]; if (t0 > 0.95) hed += t1 < t2 ? dene : -dene; else hed *= 0.94; s[an] += (kis(hed, -1.15, 1.15) - s[an]) * Math.min(1, s.dt * 9); tw = coz(s[an]); }
    tw = kis(tw, -1.62, 1.62);
    kU.position.copy(O); eksenX(kU.quaternion, tv[11].copy(O).sub(E), ax); kO.position.copy(E); kO.quaternion.copy(Qf); kT.position.copy(E); tq[4].setFromAxisAngle(Y, tw); kT.quaternion.copy(Qf).multiply(tq[4]);
    // bilek açısı en çok ~65°
    kE.position.copy(W); const fk = tq[5].copy(kT.quaternion).invert().multiply(Qh); if (fk.w < 0) fk.set(-fk.x, -fk.y, -fk.z, -fk.w); const ac = 2 * Math.acos(kis(fk.w, -1, 1)); if (ac > 1.12) fk.slerp(tq[6].identity(), 1 - 1.12 / ac); kE.quaternion.copy(kT.quaternion).multiply(fk);
  }

  // ================= Bacak çözümü =================
  function bacakCoz(s, sag, kalP, kalQ, ayakP, ayakQ, parmak, dizYon) {
    const km = s.km, i = sag ? 1 : 0, kU = km[sag ? K.uylukR : K.uylukL], kB = km[sag ? K.baldirR : K.baldirL], kA = km[sag ? K.ayakR : K.ayakL], kP = km[sag ? K.parmakR : K.parmakL], L1 = ISK.L.uyluk, L2 = ISK.L.baldir;
    const H = kU.position.copy(OF.uyluk[i]).applyQuaternion(kalQ).add(kalP), d = tv[0].copy(ayakP).sub(H); let L = d.length(); const dh = tv[1].copy(d).multiplyScalar(1 / (L || 1)); L = kis(L, 0.30, (L1 + L2) * 0.994); const A = tv[2].copy(H).addScaledVector(dh, L);
    const a = kis((L1 * L1 + L * L - L2 * L2) / (2 * L), -L1, L1), b = Math.sqrt(Math.max(1e-6, L1 * L1 - a * a)), p = tv[3].copy(dizYon).addScaledVector(dh, -dizYon.dot(dh)).normalize(), D = tv[4].copy(H).addScaledVector(dh, a).addScaledVector(p, b), ax = tv[5].crossVectors(p, dh);       // diz öne bükülür
    eksenX(kU.quaternion, tv[6].copy(H).sub(D), ax); kB.position.copy(D); eksenX(kB.quaternion, tv[6].copy(D).sub(A), ax); kA.position.copy(A); kA.quaternion.copy(ayakQ); kP.position.copy(sag ? OF.topR : OF.top).applyQuaternion(ayakQ).add(A); kP.quaternion.copy(ayakQ).multiply(tq[5].setFromAxisAngle(X, -parmak));
  }

  // ================= Zaman çizgisi (Catmull-Rom) =================
  const KAN = ['gy', 'gp', 'gr', 'ky', 'cm', 'ot'];
  function cizgiYap(v, dur, s, hizK) { return v.map(([t, d]) => [t < 0.16 ? t : 0.16 + (t - 0.16) * hizK, d]); }
  function anDeger(L, t, al) { let i = 0; while (i < L.length - 1 && L[i + 1][0] <= t) i++; const n = L.length - 1; if (i >= n) return al(L[n]); const t1 = L[i][0], t2 = L[i + 1][0], u = (t - t1) / (t2 - t1), a = al(L[i]), b = al(L[i + 1]), p = i > 0 ? al(L[i - 1]) : a, q = i + 2 <= n ? al(L[i + 2]) : b, t0 = i > 0 ? L[i - 1][0] : t1 - (t2 - t1), t3 = i + 2 <= n ? L[i + 2][0] : t2 + (t2 - t1), u2 = u * u, u3 = u2 * u, h = t2 - t1; return a.map((v, k) => { const m1 = (b[k] - p[k]) / (t2 - t0) * h * 0.85, m2 = (q[k] - v) / (t3 - t1) * h * 0.85; return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * m2; }); }

  // ================= Ana adım =================
  function adim(h, a) {
    const s = h.userData.hareket, dt = Math.min(0.05, a.dt || 0.016); s.dt = dt; s.zaman += dt; const u = h.userData;
    u.halka.visible = !a.olu && s.goster > 0;
    if (a.olu) { if (!s.rag) s.rag = ragKur(s, h, s.devirBek || { x: -Math.sin(h.rotation.y) * 2.2, z: -Math.cos(h.rotation.y) * 2.2, y: 0.5 }); s.devirBek = null; ragAdim(s, h, dt); s.canli.forEach(f => f(h, dt, s)); return; }
    if (s.rag) { s.rag = null; s.ilk = true; }
    const px = h.position.x, pz = h.position.z, th = h.rotation.y, ct = Math.cos(th), st = Math.sin(th);
    if (s.ilk || Math.hypot(px - s.op.x, pz - s.op.z) > 2.5) { s.ilk = false; s.op.copy(h.position); s.oyon = th; s.v.set(0, 0, 0); s.iv.set(0, 0, 0); s.dyon = 0; s.ayak.forEach((f, k) => { const g = k ? -1 : 1; f.x = px + ct * 0.11 * g; f.z = pz - st * 0.11 * g; f.yaw = th + g * 0.12; f.hal = 'bas'; }); }
    // gerçek hız ve ivme
    const ivx = (px - s.op.x) / dt, ivz = (pz - s.op.z) / dt, kv = 1 - Math.exp(-dt * 16), ovx = s.v.x, ovz = s.v.z; s.v.x += (ivx - s.v.x) * kv; s.v.z += (ivz - s.v.z) * kv; const ka = 1 - Math.exp(-dt * 9); s.iv.x += ((s.v.x - ovx) / dt - s.iv.x) * ka; s.iv.z += ((s.v.z - ovz) / dt - s.iv.z) * ka; s.op.copy(h.position); s.dyon += (sar(th - s.oyon) / dt - s.dyon) * ka; s.oyon = th;
    const hz = Math.hypot(s.v.x, s.v.z), savasH = a.rahat ? 0 : 1; s.savas += (savasH - s.savas) * Math.min(1, dt * 5); s.blk += ((a.blk ? 1 : 0) - s.blk) * Math.min(1, dt * 16); s.kutla += ((a.kutla ? 1 : 0) - s.kutla) * Math.min(1, dt * 7);
    const har = s.har += (yum(0.25, 1.0, hz) - s.har) * Math.min(1, dt * 14), kos = yum(1.5, 3.4, hz), tr = s.tarz;
    let al = sar(Math.atan2(s.v.x, s.v.z) - th); if (hz > 0.35) { if (!s.geri && Math.abs(al) > 2.05) s.geri = true; else if (s.geri && Math.abs(al) < 1.70) s.geri = false; } const yn = s.geri ? sar(al + PI) : al;
    s.pelYaw += (kis(yn, -1.2, 1.2) * 0.78 * har - s.pelYaw) * (1 - Math.exp(-dt * 9)); const pw = th + s.pelYaw + s.g.ky * (1 - har * 0.7);
    // ----- adımlar -----
    const yan = s.geri || Math.abs(al) > 1 ? 0.74 : 1, boy = Math.max(0.55, (hz < 2 ? 0.82 + 0.55 * hz : 0.78 + 0.53 * hz) * yan * (tr.boy || 1)), D = kar(0.62, 0.315, kos) * (tr.basma || 1), fr = hz / boy, ux = hz > 0.05 ? s.v.x / hz : st, uz = hz > 0.05 ? s.v.z / hz : ct;
    const yuruyor = hz > 0.32; if (yuruyor && !s.yuruyor) { const g0 = s.ayak[0], g1 = s.ayak[1], ge = f => (f.x - px) * ux + (f.z - pz) * uz; s.faz = ge(g0) < ge(g1) ? D : frac(D + 0.5); s.ayak.forEach(f => { f.t0 = 0; }); } s.yuruyor = yuruyor;
    if (yuruyor) s.faz = frac(s.faz + fr * dt);
    const ay = OF.ayakY, yuk = s.ayk.yuk, tp = s.ayk.topuk, lat = kar(0.105, 0.058, kos) * (tr.genis || 1), sek = tr.kuyruk ? 1 : 0, cY = h.position.y;
    const ayakYer = [], bek = kar(0.10, 0.19, 1);
    for (let k = 0; k < 2; k++) {
      const f = s.ayak[k], g = k ? -1 : 1, p = frac(s.faz + (sek ? 0 : k * 0.5)); let egim = 0, x = f.x, z = f.z, kal = 0, yaw = f.yaw, par = 0;
      if (yuruyor) {
        const lx = Math.cos(pw) * lat * g * (sek ? 0.2 : 1), lz = -Math.sin(pw) * lat * g * (sek ? 0.2 : 1), Tsw = (1 - D) / fr, on = boy * D * 0.42;
        if (p < D) {
          if (f.hal === 'sal') { f.hal = 'bas'; f.x = px + ux * on * (1 - p / D * 0) + lx; f.z = pz + uz * on + lz; f.yaw = pw + g * 0.09; haber.adim?.(h, f.x, f.z, 0.35 + hz * 0.18, f.yaw, k); }
          const q = p / D, q2 = s.geri ? 1 - q : q; egim = yum(kar(0.55, 0.42, kos), 1, q2) * kar(0.55, 0.92, kos) - (1 - yum(0, 0.2, q2)) * kar(0.24, 0.05, kos); x = f.x; z = f.z; yaw = f.yaw; par = Math.max(0, egim); f.egim = egim;
        } else {
          let t = (p - D) / (1 - D); if (f.hal === 'bas') { f.hal = 'sal'; f.x0 = f.x; f.z0 = f.z; f.yaw0 = f.yaw; f.t0 = t; f.egim0 = f.egim || 0; } if (f.t0 > 0.02) t = kis((t - f.t0) / (1 - f.t0), 0, 1);
          const kln = (1 - t) * Tsw * (1 - f.t0), hx = px + s.v.x * kln + ux * on + lx, hz2 = pz + s.v.z * kln + uz * on + lz, e = t * t * (3 - 2 * t); x = kar(f.x0, hx, e); z = kar(f.z0, hz2, e); yaw = f.yaw0 + sar(pw + g * 0.09 - f.yaw0) * e;
          kal = (kar(0.055 + 0.03 * hz, 0.10 + 0.068 * hz, kos)) * Math.sin(PI * Math.pow(t, 0.82)) * (s.geri ? 0.6 : 1) * (tr.kaldir || 1); egim = s.geri ? kar(f.egim0, 0.35, t) : t < 0.35 ? kar(f.egim0, kar(0.45, 1.05, kos), t / 0.35) : kar(kar(0.45, 1.05, kos), kar(-0.24, -0.05, kos), yum(0.35, 1, t)); f.x = x; f.z = z; f.yaw = yaw; par = Math.max(0, f.egim0 * (1 - t * 3)) * 0.8;
        }
        f.tz = 0;
      } else {
        // duruyor: ayaklar duruş yerine küçük adımlarla döner
        const sv = s.savas * (1 - s.kutla), dx = sek ? 0.012 * g : kar(0.105, k ? 0.145 : 0.120, sv) * g, dz = sek ? 0 : (k ? -bek : bek * 0.9) * sv * (s.g.ky < -0.05 ? 1 : 0.5), ty = th + (k ? kar(-0.14, -0.62, sv) : kar(0.14, 0.10, sv)) * (sek ? 0 : 1), hx = px + ct * dx + st * dz, hz2 = pz - st * dx + ct * dz;
        if (f.hal === 'sal') { if (!f.tz) { f.x0 = f.x; f.z0 = f.z; f.yaw0 = f.yaw; f.egim0 = 0.2; f.lk = 0.05 + Math.min(0.09, Math.hypot(hx - f.x, hz2 - f.z) * 0.2); } f.tz = Math.min(1, f.tz + dt / 0.24); const t = f.tz, e = t * t * (3 - 2 * t); x = f.x = kar(f.x0, hx, e); z = f.z = kar(f.z0, hz2, e); yaw = f.yaw = f.yaw0 + sar(ty - f.yaw0) * e; kal = f.lk * Math.sin(PI * t); egim = 0.30 * Math.sin(PI * Math.min(1, t * 1.4)) * (1 - t); if (t >= 1) { f.hal = 'bas'; f.tz = 0; haber.adim?.(h, f.x, f.z, 0.22, f.yaw, k); } }
        else { const h2 = Math.hypot(hx - f.x, hz2 - f.z) + Math.abs(sar(ty - f.yaw)) * 0.16, di = s.ayak[1 - k]; if (h2 > 0.085 && (di.hal === 'bas' || sek)) { f.hal = 'sal'; f.tz = 0; } egim = 0; }
      }
      // kutlamada zıplama
      const ziplaY = s.hop; const tE = egim + tp * (egim > 0 ? Math.max(0, 1 - egim * 0.4) : 1); const wq = ypr(tq[7 + k], yaw - th, 0, 0), top = tv[12 + k].copy(k ? OF.topR : OF.top); const ayk = new V3(x - px, 0, z - pz); { const cx = ayk.x * ct - ayk.z * st, cz = ayk.x * st + ayk.z * ct; ayk.set(cx, 0, cz); }
      const egQ = tq[9].setFromAxisAngle(X, tE); if (tE > 0) { const b = tv[14].copy(top); const r = tv[15].copy(top).applyQuaternion(egQ); b.sub(r).applyQuaternion(wq); ayk.add(b); } else if (tE < 0) { const b = tv[14].set(0, -ay, -0.065); const r = tv[15].copy(b).applyQuaternion(egQ); b.sub(r).applyQuaternion(wq); ayk.add(b); }
      ayk.y += ay + yuk + kal + ziplaY; ayakYer.push({ p: ayk, q: new Q4().copy(wq).multiply(egQ), par: par + tp * (egim > -0.05 ? 1 : 0.6), bas: f.hal === 'bas', yaw: yaw - th });
    }
    // ----- vuruş / duruş -----
    const A = s.aile, dur = A.dur, rahat = 1 - s.savas, nefes = Math.sin(s.zaman * 1.9), hed = { R: null, L: null, g: {} };
    const solT = s.kalkan ? KALKAN : A.iki ? null : dur.L || SOL_BOS; const yarR = s.silahB || s.savas > 0.5 ? dur.R : RAHAT.R;
    const harmanla = (a1, b1, t) => a1.map((v, i) => v + (b1[i] - v) * t);
    let gR = harmanla(rahat > 0.02 ? (s.silahB ? harmanla(dur.R, RAHAT.R, 0.62) : RAHAT.R) : dur.R, dur.R, s.savas), gL = solT ? harmanla(s.kalkan ? harmanla(KALKAN, RAHAT.L, 0.6) : RAHAT.L, solT, s.savas) : null; const gG = {}; KAN.forEach(c => { gG[c] = kar(RAHAT[c], dur[c], s.savas); });
    if (s.kalkan && s.savas > 0.5) { gG.gy = Math.min(gG.gy, -0.40); }
    if (s.blk > 0.01) { if (s.kalkan) gL = harmanla(gL, KALKAN_BLOK, s.blk); else if (gL) gL = harmanla(gL, s.kolKalkan ? P([-0.080, -0.060, 0.330], [0, 0.97, 0.20], [-1, 0, 0.12]) : P([0.120, 0.010, 0.330], [-0.75, 0.60, 0.1], [0, 0.4, 0.9]), s.blk); gR = harmanla(gR, s.silahB && !A.nisan ? P([-0.150, -0.080, 0.330], [0.55, 0.80, 0.15], [0.1, -0.2, 1]) : gR, s.blk * 0.75); gG.gy = kar(gG.gy, s.kalkan ? -0.55 : -0.2, s.blk); gG.gp = kar(gG.gp, 0.20, s.blk); gG.cm = kar(gG.cm, 0.13, s.blk); }
    // koşarken eller salınır
    const sal = Math.cos(s.faz * 2 * PI) * har, sal2 = Math.cos(s.faz * 4 * PI) * har;
    if (har > 0.01) { const am = kar(0.05, 0.10, kos) * (A.nisan ? 0.3 : 1), sb = s.silahB ? 1 : 1.15; gR = gR.slice(); gR[2] -= -sal * am * sb; gR[1] += sal2 * 0.018 - 0.03 * kos * (A.nisan ? 0 : 1); if (gL) { gL = gL.slice(); gL[2] -= sal * am * (s.kalkan ? 0.45 : 1.15); gL[1] += sal2 * 0.018 - (s.kalkan ? 0 : 0.02) * kos; }
      if (!s.silahB && s.savas < 0.5 || (rahat > 0.5)) { const ac = sal * kar(0.35, 0.85, kos), dr = kar(0.12, 1.0, kos), f = g => P([g * kar(0.27, 0.225, kos), kar(-0.60, -0.36, kos) + Math.abs(ac) * 0.06, 0.05 - ac * g * -1 * 0.34], [-g * 0.2, 0.2 + dr * 0.6, 1], [0, -1 + dr * 0.8, 0.2 + dr]); gR = harmanla(gR, f(-1), har); if (gL) gL = harmanla(gL, f(1), har); } }
    gR = gR.slice(); gR[1] += nefes * 0.0045; if (gL) { gL = gL.slice(); gL[1] += nefes * 0.0045; }
    if (s.kolAc) { const c = s.kolAc; gR[0] -= 0.115 * c; gR[1] += 0.05 * c * (1 - s.savas); gR[2] += 0.05 * c * s.savas; if (gL) { gL[0] += 0.115 * c; gL[1] += 0.05 * c * (1 - s.savas); gL[2] += 0.05 * c * s.savas; } }        // fıçı, kutu, simit: kollar açık durur
    // kutlama
    if (s.kutla > 0.01) { s.puls += dt * 7.4; const t = 0.5 + 0.5 * Math.sin(s.puls), k = s.kutla; gR = harmanla(gR, harmanla(KUTLA[1].R, KUTLA[0].R, t), k); if (gL) gL = harmanla(gL, harmanla(KUTLA[1].L, KUTLA[0].L, t), k); KAN.forEach(c => { gG[c] = kar(gG[c], kar(KUTLA[1][c], KUTLA[0][c], t), k); }); s.hop = a.zipla === false ? 0 : Math.max(0, Math.sin(s.puls - 0.9)) * 0.085 * k; } else s.hop = 0;
    if (a.alkis || s.alkis > 0.01) { s.alkis = (s.alkis || 0) + ((a.alkis ? 1 : 0) - (s.alkis || 0)) * Math.min(1, dt * 5); s.alkP = (s.alkP ?? Math.random() * 6) + dt * (15 + 3 * Math.sin(s.zaman * 0.7)); const t = 0.5 + 0.62 * Math.sin(s.alkP), k = s.alkis; gR = harmanla(gR, harmanla(ALKIS[0][0], ALKIS[1][0], t), k); if (gL) gL = harmanla(gL, harmanla(ALKIS[0][1], ALKIS[1][1], t), k); }
    // vuruş çizgisi
    if (s.vurus) {
      const w = s.vurus; w.t += dt; const son = w.L[w.L.length - 1][0]; const c0 = w.bas; const alR = e => (e[1] === 0 ? c0.R : e[1] ? e[1].R : gR), alL = e => (e[1] === 0 ? c0.L : e[1] ? e[1].L || gL : gL), alG = e => { const q = e[1] === 0 ? c0.g : e[1] ? e[1] : gG; return KAN.map(c => q[c] ?? 0); };
      s.R = anDeger(w.L, w.t, alR); if (gL && !(s.kalkan && w.kalkanSabit)) { const l = anDeger(w.L, w.t, alL); s.L = s.kalkan ? harmanla(l, gL, 0.65) : l; } else if (gL) s.L = harmanla(s.L, gL, Math.min(1, dt * 12)); const g = anDeger(w.L, w.t, alG); KAN.forEach((c, i) => { s.g[c] = g[i]; }); if (w.t >= son) s.vurus = null;
    } else { const k = 1 - Math.exp(-dt * (s.blk > 0.2 ? 20 : 11)); s.R = harmanla(s.R, gR, k); if (gL) s.L = harmanla(s.L, gL, k); KAN.forEach(c => { s.g[c] += (gG[c] - s.g[c]) * k; }); }
    // ----- yaylar: darbe tepkisi, hızlanınca eğilme -----
    const y = s.yay; for (const [d, v, sr, so] of [['p', 'vp', 150, 15], ['r', 'vr', 150, 15], ['y', 'vy', 130, 14], ['bp', 'vbp', 210, 13], ['d', 'vd', 120, 13]]) { y[v] += (-y[d] * sr - y[v] * so) * dt; y[d] += y[v] * dt; }
    const fa = s.iv.x * st + s.iv.z * ct, la = s.iv.x * ct - s.iv.z * st, fv = s.v.x * st + s.v.z * ct, lv = s.v.x * ct - s.v.z * st, ke = 1 - Math.exp(-dt * 8); s.egimP += (kis(fa * 0.016 + fv * 0.024, -0.22, 0.34) - s.egimP) * ke; s.egimR += (kis(la * 0.016 + lv * 0.010, -0.24, 0.24) - s.egimR) * ke;
    // ----- kalça -----
    const G = s.g, km = s.km, bob = har * kar(0.016 * Math.cos(2 * PI * (2 * s.faz - D)), -0.034 * Math.cos(2 * PI * (2 * s.faz - D)) * (tr.zip || 1), kos), kalP = km[K.kalca].position, kalQ = km[K.kalca].quaternion;
    let ky = OF.kalcaY + yuk + (tp ? Math.sin(tp) * 0.10 : 0) - 0.012 - G.cm * (1 - har * 0.35) - har * kar(0.018, 0.040, kos) + bob + nefes * 0.0015 + s.hop - Math.abs(y.p) * 0.05;
    const kax = har * (1 - kos) * 0.018 * Math.cos(2 * PI * s.faz) * 0 + y.r * 0.10, kaz = G.ot * (1 - har * 0.6) - s.egimP * 0.05 - G.cm * 0.12 - y.p * -0.10; const ayO = (ayakYer[0].p.x + ayakYer[1].p.x) / 2, ayOz = (ayakYer[0].p.z + ayakYer[1].p.z) / 2, tk = 1 - har;
    let kx = kax + ayO * 0.55 * tk, kz = kaz + ayOz * 0.55 * tk;
    // basan bacak yetişsin diye kalça iner
    const enL = (ISK.L.uyluk + ISK.L.baldir) * 0.990; for (let k = 0; k < 2; k++) { const f = ayakYer[k]; if (!f.bas && !(!yuruyor)) continue; const hxo = kx + (k ? -1 : 1) * OF.uyluk[0].x, dh = Math.hypot(f.p.x - hxo, f.p.z - kz), mx = dh < enL ? f.p.y + Math.sqrt(enL * enL - dh * dh) - OF.uyluk[0].y : ky - 0.10; if (ky > mx) ky = Math.max(mx, ky - 0.13); }
    s.kalcaY += (ky - s.kalcaY) * Math.min(1, dt * (har > 0.3 ? 30 : 18)); kalP.set(kx, s.kalcaY, kz);
    const gy2 = -Math.cos(2 * PI * s.faz) * har * kar(0.07, 0.16, kos) * (sek ? 0 : 1), gr2 = Math.sin(2 * PI * s.faz) * har * 0.055 * (sek ? 0 : 1);
    ypr(kalQ, s.pelYaw + G.ky * (1 - har * 0.7) + gy2 + y.y * 0.4, s.egimP * 0.55 + G.gp * 0.35 + y.p * 0.35 + G.cm * 0.35, -s.egimR * 0.6 + gr2 + y.r * 0.35);
    // ----- omurga -----
    const bakP = a.egim || 0, gQ = km[K.gogus].quaternion; ypr(gQ, G.gy * (1 - har * 0.25) - gy2 * 0.9 + s.pelYaw * 0.18 + y.y, s.egimP * 0.95 + G.gp + y.p + G.cm * 0.55 + nefes * 0.006 - bakP * (A.nisan ? 0.35 : 0.15), -s.egimR * 0.95 + G.gr + y.r - gr2 * 0.5);
    const beQ = km[K.bel].quaternion.copy(kalQ).slerp(gQ, 0.46); km[K.bel].position.copy(OF.bel).applyQuaternion(kalQ).add(kalP); km[K.gogus].position.copy(OF.gogus).applyQuaternion(beQ).add(km[K.bel].position); const gP = km[K.gogus].position;
    // ----- baş: karşıya bakar, ara sıra çevreye -----
    s.bakT -= dt; if (s.bakT < 0) { s.bakT = 1.2 + Math.random() * 3.2; s.bakH = Math.random() < 0.45 ? (Math.random() - 0.5) * (s.savas > 0.5 ? 0.5 : 1.1) : 0; } const bh = a.bakYaw !== undefined ? kis(a.bakYaw, -1.15, 1.15) : s.bakH; s.bakYaw += (bh - s.bakYaw) * Math.min(1, dt * 5);
    const bQ = km[K.bas].quaternion; ypr(bQ, s.bakYaw * (hz > 1 ? 0.3 : 1) + y.y * 0.5, 0.03 - bakP * 0.75 + s.egimP * 0.25 + y.bp + (a.basEgim || 0) + s.blk * 0.10 - s.kutla * 0.25, -s.egimR * 0.35 + y.r * 0.6 + (dur === AILE.nisan.dur || dur === AILE.yay.dur ? -0.10 * s.savas : 0));
    const noQ = km[K.boyun].quaternion.copy(gQ).slerp(bQ, 0.45); km[K.boyun].position.copy(OF.boyun).applyQuaternion(gQ).add(gP); km[K.bas].position.copy(OF.bas).applyQuaternion(noQ).add(km[K.boyun].position);
    // ----- bacaklar -----
    for (let k = 0; k < 2; k++) { const f = ayakYer[k], yy = f.yaw * 0.6 + s.pelYaw * 0.4 + (k ? -1 : 1) * 0.04; bacakCoz(s, !!k, kalP, kalQ, f.p, f.q, f.par, tv[20].set(Math.sin(yy), 0.05, Math.cos(yy))); }
    // ----- kollar -----
    const om = s.omOrta ||= new V3(); om.set(0, 0.225, 0.012).applyQuaternion(gQ).add(gP);
    let R = s.R, L = s.L; if (A.nisan && Math.abs(bakP) > 0.01) { const c = Math.cos(bakP), si = Math.sin(bakP), d = v => { const r = v.slice(); for (const o of [0, 3, 6]) { const Yy = v[o + 1], Zz = v[o + 2]; r[o + 1] = Yy * c + Zz * si; r[o + 2] = -Yy * si + Zz * c; } return r; }; R = d(R); if (!s.kalkan) L = d(L); }
    kolCoz(s, true, R, gP, gQ, tv[21].set(-0.62, R[1] > 0.12 ? -0.25 : -0.78, -0.34));
    if (A.iki && !s.kalkan) { // sol el sapın altını tutar
      const eR = km[K.elR], D = tv[16].set(0, 0, 1).applyQuaternion(eR.quaternion), F = tv[17].set(0, -1, 0).applyQuaternion(eR.quaternion), g = tv[18].copy(ISK.tutus[1]).applyQuaternion(eR.quaternion).add(eR.position).sub(om), of = s.silahB?.sapOfs ?? A.sapOfs ?? -0.17; L = [g.x + D.x * of, g.y + D.y * of, g.z + D.z * of, D.x, D.y, D.z, F.x, F.y, F.z]; if (of > 0.3) { L[6] = 0.3; L[7] = 0.9; L[8] = 0; } if (rahat > 0.4 && !s.vurus) L = harmanla(L, RAHAT.L, yum(0.4, 0.8, rahat)); s.L = L; }
    kolCoz(s, false, L, gP, gQ, tv[21].set(0.62, L[1] > 0.12 ? -0.25 : -0.78, -0.34));
    if (s.gizle && u.silah) { const t = s.vurus ? s.vurus.t : 9; u.silah.visible = t < 0.105 || t > 0.40; }        // fırlatılan şey elden çıkar, sonra yenisi alınır
    // gözler ve kırpma
    const bk = u.ten.userData.u.zBakis.value; bk.x = kis((bh - s.bakYaw) * 0.5, -0.25, 0.25); bk.y = 0; s.kirpT -= dt; if (s.kirpT < -0.16) s.kirpT = 1.4 + Math.random() * 3.6; u.ten.userData.u.zKirp.value = s.kirpT < 0 ? Math.sin(-s.kirpT / 0.16 * PI) : s.blk > 0.5 ? 0.18 : 0;
    s.canli.forEach(f => f(h, dt, s));
  }

  // ================= Olaylar =================
  function saldir(h, o = {}) {
    const s = h.userData.hareket; if (!s || s.rag) return; const A = s.aile, no = o.no ?? s.sira++ % A.v.length, bek = s.silahB?.bekleme || 0.4, hizK = kis(bek / 0.5, 0.72, 1.9); s.sira = no + 1;
    s.vurus = { t: 0, L: [[0, 0], ...cizgiYap(A.v[no], A.dur, s, hizK)], bas: { R: s.R.slice(), L: s.L.slice(), g: { ...s.g } } }; h.userData.saldiriAn = s.zaman; s.silahB?.saldiri?.(h, s);
  }
  function zarAt(h) { const s = h.userData.hareket; if (s.rag) return; s.vurus = { t: 0, L: [[0, 0], ...ZAR], bas: { R: s.R.slice(), L: s.L.slice(), g: { ...s.g } }, kalkanSabit: true }; }
  // darbe: { x, z (dünya yönünde itiş), guc 0..2, blk }
  function darbe(h, o) { const s = h.userData.hareket; if (!s || s.rag) return; const th = h.rotation.y, cx = o.x * Math.cos(th) - o.z * Math.sin(th), cz = o.x * Math.sin(th) + o.z * Math.cos(th), g = (o.guc ?? 1) * (o.blk ? 0.45 : 1); s.yay.vp += cz * 4.2 * g; s.yay.vr += -cx * 4.2 * g; s.yay.vy += (cx * 2.0 + (Math.random() - 0.5) * 3) * g; s.yay.vbp += cz * 5.5 * g; }
  function devir(h, o) { const s = h.userData.hareket; if (s) s.devirBek = o; }

  // ================= Yığılma (verlet fizik) =================
  const RP = [['kalca', 0.115, 1.6], ['gogusU', 0.115, 1.6], ['kafa', 0.105, 0.9], ['omuzL', 0.075, 1], ['omuzR', 0.075, 1], ['dirL', 0.046, 0.55], ['dirR', 0.046, 0.55], ['elL', 0.040, 0.35], ['elR', 0.040, 0.35], ['kalL', 0.095, 1.4], ['kalR', 0.095, 1.4], ['dizL', 0.060, 0.9], ['dizR', 0.060, 0.9], ['bilL', 0.050, 0.5], ['bilR', 0.050, 0.5], ['on', 0.030, 0.8], ['topL', 0.030, 0.25], ['topR', 0.030, 0.25]];
  const RB = [[3, 4, 1], [9, 10, 1], [0, 9, 1], [0, 10, 1], [1, 3, 1], [1, 4, 1], [15, 3, 1], [15, 4, 1], [15, 1, 1], [3, 9, 0.35], [4, 10, 0.35], [3, 10, 0.35], [4, 9, 0.35], [15, 0, 0.3], [1, 0, 0.8], [2, 1, 1], [2, 3, 0.12], [2, 4, 0.12], [2, 15, 0.10], [3, 5, 1], [5, 7, 1], [4, 6, 1], [6, 8, 1], [9, 11, 1], [11, 13, 1], [10, 12, 1], [12, 14, 1], [13, 16, 1], [14, 17, 1], [11, 16, 0.25], [12, 17, 0.25]];
  const RMIN = [[3, 7, 0.20], [4, 8, 0.20], [9, 13, 0.34], [10, 14, 0.34], [11, 12, 0.15], [13, 14, 0.12], [7, 8, 0.10], [5, 0, 0.24], [6, 0, 0.24], [2, 7, 0.15], [2, 8, 0.15], [11, 15, 0.42], [12, 15, 0.42], [2, 0, 0.55], [7, 0, 0.17], [8, 0, 0.17]];
  function ragKur(s, h, itis) {
    const km = s.km, dn = v => v.clone().applyQuaternion(h.quaternion).add(h.position), al = (k, x = 0, yy = 0, z = 0) => dn(new V3(x, yy, z).applyQuaternion(km[K[k]].quaternion).add(km[K[k]].position)), N = [al('kalca'), al('gogus', 0, 0.20, 0), al('bas', 0, 0.115, 0.01), al('kolL'), al('kolR'), al('onL'), al('onR'), al('elL', 0, -0.05, 0), al('elR', 0, -0.05, 0), al('uylukL'), al('uylukR'), al('baldirL'), al('baldirR'), al('ayakL'), al('ayakR'), al('gogus', 0, 0.06, 0.12), al('parmakL', 0, 0, 0.03), al('parmakR', 0, 0, 0.03)];
    const p = N.map((q, i) => ({ x: q.x, y: q.y, z: q.z, ox: 0, oy: 0, oz: 0, r: RP[i][1], w: 1 / RP[i][2], yer: 0 })), hz = s.v, dt = 1 / 120; const g = Math.hypot(itis.x, itis.z), yon = new V3(itis.x, 0, itis.z).normalize();
    // vurulan yer: göğüs/baş; bacaklar geride kalır, gövde savrulur
    p.forEach((q, i) => { const ust = kis((q.y - h.position.y - 0.45) / 1.0, 0, 1.25), rs = (Math.random() - 0.5) * 0.6, vx = hz.x * 0.9 + itis.x * ust + rs, vy = (itis.y ?? 0.6) * (0.4 + ust * 0.6), vz = hz.z * 0.9 + itis.z * ust + rs; q.ox = q.x - vx * dt; q.oy = q.y - vy * dt; q.oz = q.z - vz * dt; });
    return { p, b: RB.map(([a, b, k]) => [a, b, k, Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y, p[a].z - p[b].z)]), t: 0, biri: 0, uyku: false, yer: h.position.y, ses: 0, yon, g, engel: s.engel, sinir: s.sinir };
  }
  function ragAdim(s, h, dt) {
    const r = s.rag; if (!r.uyku) {
      r.t += dt; r.biri += dt; const D = 1 / 120; let n = 0, enHiz = 0;
      while (r.biri >= D && n < 8) {
        r.biri -= D; n++; enHiz = 0; const P2 = r.p;
        for (const q of P2) { const vx = (q.x - q.ox) * 0.9992, vy = (q.y - q.oy) * 0.9992, vz = (q.z - q.oz) * 0.9992; q.ox = q.x; q.oy = q.y; q.oz = q.z; q.x += vx; q.y += vy - 9.81 * D * D; q.z += vz; const v = Math.hypot(vx, vy, vz) / D; if (v > enHiz) enHiz = v; }
        const kas = Math.max(0, 0.30 - r.t) / 0.30;       // ilk anda kaslar hâlâ biraz gergin
        for (let it = 0; it < 9; it++) {
          for (const [a, b, k, L] of r.b) { const A = P2[a], B = P2[b], dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, l = Math.hypot(dx, dy, dz) || 1e-6, f = (l - L) / l * k / (A.w + B.w); A.x += dx * f * A.w; A.y += dy * f * A.w; A.z += dz * f * A.w; B.x -= dx * f * B.w; B.y -= dy * f * B.w; B.z -= dz * f * B.w; }
          for (const [a, b, L] of RMIN) { const A = P2[a], B = P2[b], dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, l = Math.hypot(dx, dy, dz) || 1e-6; if (l >= L) continue; const f = (l - L) / l * 0.6 / (A.w + B.w); A.x += dx * f * A.w; A.y += dy * f * A.w; A.z += dz * f * A.w; B.x -= dx * f * B.w; B.y -= dy * f * B.w; B.z -= dz * f * B.w; }
          // diz ve dirsek ters yöne bükülmez
          const ox = P2[15].x - P2[1].x, oy = P2[15].y - P2[1].y, oz = P2[15].z - P2[1].z, ol = Math.hypot(ox, oy, oz) || 1, fx = ox / ol, fy = oy / ol, fz = oz / ol;
          for (const [a, b, c, g2] of [[9, 11, 13, 1], [10, 12, 14, 1], [3, 5, 7, -1], [4, 6, 8, -1]]) { const A = P2[a], B = P2[b], C = P2[c], mx = (A.x + C.x) / 2, my = (A.y + C.y) / 2, mz = (A.z + C.z) / 2, d = ((B.x - mx) * fx + (B.y - my) * fy + (B.z - mz) * fz) * g2; if (d < 0) { const k = -d * 0.35 * g2; B.x += fx * k; B.y += fy * k; B.z += fz * k; A.x -= fx * k * 0.3; A.y -= fy * k * 0.3; A.z -= fz * k * 0.3; C.x -= fx * k * 0.3; C.y -= fy * k * 0.3; C.z -= fz * k * 0.3; } }
          for (const q of P2) { const y0 = r.yer + q.r; if (q.y < y0) { const gir = y0 - q.y; q.y = y0; const vx = q.x - q.ox, vz = q.z - q.oz, sr = Math.min(1, (gir * 3 + 0.0006) / (Math.hypot(vx, vz) + 1e-6)); q.x -= vx * sr * 0.8; q.z -= vz * sr * 0.8; if (!q.yer) { q.yer = 1; const vh = (q.oy - q.y) / D; } } else if (q.y > y0 + 0.05) q.yer = 0; }
          if (r.engel) for (const e of r.engel) for (const q of P2) { const dx = q.x - e.x, dz = q.z - e.z, l = Math.hypot(dx, dz), m = e.r + q.r; if (l < m && l > 1e-4) { q.x = e.x + dx / l * m; q.z = e.z + dz / l * m; } }
          const Rr = r.sinir; if (Rr) for (const q of P2) { const l = Math.hypot(q.x, q.z), m = Rr - q.r; if (l > m) { q.x *= m / l; q.z *= m / l; } }
        }
        if (!r.ses1 && P2[0].y < r.yer + 0.24) { r.ses1 = 1; haber.carpma?.(h, P2[0].x, P2[0].z, 1); } if (!r.ses2 && P2[1].y < r.yer + 0.20) { r.ses2 = 1; haber.carpma?.(h, P2[1].x, P2[1].z, 0.8); }
      }
      if (n >= 8) r.biri = 0; if (r.t > 1.4 && enHiz < 0.05 || r.t > 6) r.uyku = true;
      ragGiy(s, h);
    }
  }
  const rv = Array.from({ length: 12 }, () => new V3());
  function ragGiy(s, h) {
    const P2 = s.rag.p, km = s.km, tQ = tq[10].copy(h.quaternion).invert(), y = (i, o) => o.set(P2[i].x, P2[i].y, P2[i].z).sub(h.position).applyQuaternion(tQ);
    const p0 = y(0, rv[0]), kl = y(9, rv[1]), kr = y(10, rv[2]), g1 = y(1, rv[3]), ol = y(3, rv[4]), or = y(4, rv[5]), up = rv[6].copy(g1).sub(p0).normalize(), on = y(15, rv[7]).sub(g1); 
    const xk = rv[8].copy(kl).sub(kr), kq = eksenX(km[K.kalca].quaternion, up, xk); km[K.kalca].position.copy(p0); const xg = rv[9].copy(ol).sub(or), gq = eksenX(km[K.gogus].quaternion, up, xg), bq = km[K.bel].quaternion.copy(kq).slerp(gq, 0.5);
    km[K.bel].position.copy(OF.bel).applyQuaternion(kq).add(p0); km[K.gogus].position.copy(OF.gogus).applyQuaternion(bq).add(km[K.bel].position); const gP = km[K.gogus].position;
    const bs = y(2, rv[10]), byn = km[K.boyun].position.copy(OF.boyun).applyQuaternion(gq).add(gP), bQ = eksenX(km[K.bas].quaternion, tv[0].copy(bs).sub(byn), xg); km[K.boyun].quaternion.copy(gq).slerp(bQ, 0.5); km[K.bas].position.copy(OF.bas).applyQuaternion(km[K.boyun].quaternion).add(byn);
    const zg = tv[1].set(0, 0, 1).applyQuaternion(gq).clone(), zk = tv[1].set(0, 0, 1).applyQuaternion(kq).clone();
    for (const i of [0, 1]) {
      const e = i ? 'R' : 'L', O = km[K['kopru' + e]]; O.position.copy(OF.kopru[i]).applyQuaternion(gq).add(gP); O.quaternion.copy(gq); const U = km[K['kol' + e]], F = km[K['on' + e]], Tw = km[K['onT' + e]], E = km[K['el' + e]]; U.position.copy(OF.omuz[i]).applyQuaternion(gq).add(O.position);
      const d1 = tv[2].copy(y(5 + i, rv[11])).sub(U.position).normalize().clone(), D = U.position.clone().addScaledVector(d1, ISK.L.kol), d2 = y(7 + i, rv[11]).sub(D).normalize().clone(), ax = tv[3].crossVectors(d2, d1).negate(); if (ax.lengthSq() < 0.002) ax.copy(xg); eksenX(U.quaternion, tv[4].copy(d1).negate(), ax); F.position.copy(D); eksenX(F.quaternion, tv[4].copy(d2).negate(), ax); Tw.position.copy(D); Tw.quaternion.copy(F.quaternion); E.position.copy(D).addScaledVector(d2, ISK.L.on); E.quaternion.copy(F.quaternion);
      const Uy = km[K['uyluk' + e]], Ba = km[K['baldir' + e]], Ay = km[K['ayak' + e]], Pa = km[K['parmak' + e]]; Uy.position.copy(OF.uyluk[i]).applyQuaternion(kq).add(p0); const c1 = y(11 + i, rv[11]).sub(Uy.position).normalize().clone(), Dz = Uy.position.clone().addScaledVector(c1, ISK.L.uyluk), c2 = y(13 + i, rv[11]).sub(Dz).normalize().clone(), bx = tv[5].crossVectors(c1, c2).negate(); if (bx.lengthSq() < 0.004) bx.copy(xk); if (bx.dot(xk) < 0) bx.negate(); eksenX(Uy.quaternion, tv[4].copy(c1).negate(), bx); Ba.position.copy(Dz); eksenX(Ba.quaternion, tv[4].copy(c2).negate(), bx); Ay.position.copy(Dz).addScaledVector(c2, ISK.L.baldir);
      const tp = y(16 + i, rv[11]).sub(Ay.position).normalize(); tv[6].copy(tp).applyAxisAngle(tv[7].copy(bx).normalize(), -0.42); _z.copy(tv[6]); _x.copy(bx).addScaledVector(_z, -bx.dot(_z)).normalize(); _y.crossVectors(_z, _x); tm.makeBasis(_x, _y, _z); Ay.quaternion.setFromRotationMatrix(tm); Pa.position.copy(i ? OF.topR : OF.top).applyQuaternion(Ay.quaternion).add(Ay.position); Pa.quaternion.copy(Ay.quaternion);
    }
  }
  // ölünün gövdesinin dünya yeri (kamera, etiket ve efektler için)
  function govdeYeri(h, o) { const s = h.userData.hareket; if (s.rag) return o.set(s.rag.p[1].x, s.rag.p[1].y, s.rag.p[1].z); return o.copy(s.km[K.gogus].position).applyQuaternion(h.quaternion).add(h.position); }
  // silahın ucunun ve sapının dünya yeri (savurma izi için)
  function silahUcu(h, uz, o) { const m = h.userData.silah; if (!m) { const e = h.userData.kemik[K.elR]; return e.localToWorld(o.set(0, -0.09, 0)); } return m.localToWorld(o.set(0, uz, 0)); }
  function yokEt(h) { h.userData.hareket = null; }

  return { kur, kusandi, adim, saldir, zarAt, darbe, devir, govdeYeri, silahUcu, yokEt, haber, AILE, get OF() { return OF; } };
})();
if (typeof module !== 'undefined') module.exports = Hareket;
