// =============================================================
// Zarena Savaşları - FİZİK (sürüm 23)
// Zarlar, düşen silah ve kalkanlar, uçan başlıklar: gerçek katı cisim hesabı.
// Yerçekimi 9,81 m/s² · çarpma, sürtünme ve dönme köşelerden hesaplanır.
// Sadece görüntü içindir; oyunun kuralları motor.js'tedir.
// =============================================================

const Fizik = (() => {
  const T = THREE, G = 9.81, H = 1 / 240;
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3(), n = new T.Vector3(), q0 = new T.Quaternion(), qi = new T.Quaternion();

  // ---------- Cisim ----------
  // boyut: yarım kenarlar · noktalar: cismin yere değebilecek uçları (ağırlık merkezine göre) · yar: köşe yuvarlaklığı
  function cisim(o) {
    const [x, y, z] = o.boyut, m = o.kutle || 1, k = o.dolu ?? 1;
    return {
      p: (o.p || new T.Vector3()).clone(), q: (o.q || new T.Quaternion()).clone(), v: (o.v || new T.Vector3()).clone(), w: (o.w || new T.Vector3()).clone(),
      m, ti: new T.Vector3(3 / (m * k * (y * y + z * z)), 3 / (m * k * (x * x + z * z)), 3 / (m * k * (x * x + y * y))),
      nok: o.noktalar || kose(x, y, z), yar: o.yar || 0, se: o.se ?? 0.25, sf: o.sf ?? 0.5, hava: o.hava ?? 0.05, uyku: false, dur: 0, t: 0, carp: 0,
    };
  }
  const kose = (x, y, z) => { const L = []; for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) L.push(new T.Vector3(i * x, j * y, k * z)); return L; };
  // dünya ekseninde ters eylemsizlik uygula
  function tersI(B, v, o) { qi.copy(B.q).conjugate(); o.copy(v).applyQuaternion(qi).multiply(B.ti).applyQuaternion(B.q); return o; }

  // Bir değme noktasında itme: çarpma + sürtünme. Dönüş: çarpma hızı
  function itme(B, r, nn, se, sf, derin, h) {
    a.crossVectors(B.w, r).add(B.v); const vn = a.dot(nn); let ses = 0;
    if (vn < 0 || derin > 0.0004) {
      b.crossVectors(r, nn); tersI(B, b, c); d.crossVectors(c, r); const K = 1 / B.m + d.dot(nn);
      const e = vn < -0.35 ? se : 0; let j = (-(1 + e) * vn + Math.min(0.8, Math.max(0, derin - 0.0004) * 0.12 / h)) / K; if (j <= 0) return 0; ses = -vn;
      B.v.addScaledVector(nn, j / B.m); B.w.addScaledVector(c, j);
      // sürtünme
      a.crossVectors(B.w, r).add(B.v); a.addScaledVector(nn, -a.dot(nn)); const vt = a.length(); if (vt > 1e-5) {
        a.multiplyScalar(1 / vt); b.crossVectors(r, a); tersI(B, b, c); d.crossVectors(c, r); const Kt = 1 / B.m + d.dot(a), jt = Math.min(vt / Kt, sf * j);
        B.v.addScaledVector(a, -jt / B.m); B.w.addScaledVector(c, -jt);
      }
    }
    return ses;
  }
  const r = new T.Vector3();
  // ortam: { y (zemin), engel: [{x,z,r}], sinir (arena yarıçapı), masa: {W, D, y} , hafif }
  function adim(B, h, E, olay) {
    if (B.uyku) return;
    B.t += h; B.v.y -= G * h * (B.cek ?? 1);
    const s = 1 - B.hava * h; B.v.multiplyScalar(s); B.w.multiplyScalar(1 - (B.hava * 1.5 + 0.05) * h);
    B.p.addScaledVector(B.v, h);
    const wl = B.w.length(); if (wl > 1e-6) { q0.setFromAxisAngle(a.copy(B.w).multiplyScalar(1 / wl), wl * h); B.q.premultiply(q0).normalize(); }
    let en = 0, deg = 0;
    for (let it = 0; it < 3; it++) for (const k of B.nok) {
      r.copy(k).applyQuaternion(B.q); const x = B.p.x + r.x, y = B.p.y + r.y, z = B.p.z + r.z;
      let y0 = E.y || 0; if (E.masa && Math.abs(x) < E.masa.W / 2 && Math.abs(z) < E.masa.D / 2 && y > E.masa.y - 0.12) y0 = E.masa.y;
      const gir = y0 + B.yar - y; if (gir > 0) { r.y -= B.yar; const v = itme(B, r, n.set(0, 1, 0), B.se, B.sf, gir, h); r.y += B.yar; if (!it) deg++; if (v > en) en = v; }
      if (E.engel) for (const g of E.engel) { const dx = x - g.x, dz = z - g.z, l = Math.hypot(dx, dz); if (l < g.r + B.yar && l > 1e-4 && y < 4.4) { const v = itme(B, r, n.set(dx / l, 0, dz / l), B.se, B.sf, g.r + B.yar - l, h); if (v > en) en = v; } }
      if (E.sinir) { const l = Math.hypot(x, z); if (l > E.sinir - B.yar) { const v = itme(B, r, n.set(-x / l, 0, -z / l), B.se, B.sf, l + B.yar - E.sinir, h); if (v > en) en = v; } }
    }
    B.deg = deg;
    if (en > 0.45 && B.t - B.carp > 0.05) { B.carp = B.t; olay && olay(B, en); }
    // yuvarlanma direnci ve uyku
    if (deg) { B.w.multiplyScalar(1 - (E.yumusak ? 7 : 1.6) * h); if (E.yumusak) { B.v.x *= 1 - 3 * h; B.v.z *= 1 - 3 * h; } }
    if (deg && B.v.lengthSq() < 0.004 && B.w.lengthSq() < 0.05) { B.dur += h; if (B.dur > 0.22) B.uyku = true; } else B.dur = 0;
  }

  // ---------- Bir modelin dış uçlarını bul (köşe köşe yere değsin diye) ----------
  const YON = (() => { const L = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (i || j || k) L.push(new T.Vector3(i, j, k).normalize()); return L; })();
  const ucDepo = new Map();
  function uclar(nesne, ad) {
    if (ad && ucDepo.has(ad)) return ucDepo.get(ad);
    nesne.updateMatrixWorld(true); const ters = nesne.matrixWorld.clone().invert(), m = new T.Matrix4(), v = new T.Vector3(), en = YON.map(() => -1e9), nok = YON.map(() => new T.Vector3()), kutu = new T.Box3();
    nesne.traverse(o => { if (!o.isMesh || !o.geometry?.attributes.position || o.isInstancedMesh || o.userData.dunya) return; const p = o.geometry.attributes.position; m.multiplyMatrices(ters, o.matrixWorld); const at = Math.max(1, p.count / 2600 | 0); for (let i = 0; i < p.count; i += at) { v.fromBufferAttribute(p, i).applyMatrix4(m); kutu.expandByPoint(v); for (let k = 0; k < 26; k++) { const e = v.dot(YON[k]); if (e > en[k]) { en[k] = e; nok[k].copy(v); } } } });
    if (kutu.isEmpty()) kutu.set(new T.Vector3(-0.1, -0.1, -0.1), new T.Vector3(0.1, 0.1, 0.1));
    const orta = kutu.getCenter(new T.Vector3()), boy = kutu.getSize(new T.Vector3()).multiplyScalar(0.5), tek = []; nok.forEach(q => { const w = q.clone().sub(orta); if (!tek.some(t => t.distanceTo(w) < 0.012)) tek.push(w); });
    const s = { orta, boyut: [Math.max(0.02, boy.x), Math.max(0.02, boy.y), Math.max(0.02, boy.z)], noktalar: tek }; if (ad) ucDepo.set(ad, s); return s;
  }

  // ---------- Sahnedeki serbest cisimler ----------
  const canli = [];
  // nesne: sahnedeki model · o: { p, q (modelin kökü), v, w, ad, kutle, se, sf, ortam, omur, bitince, olay }
  function birak(nesne, o) {
    const u = uclar(nesne, o.ad), B = cisim({ boyut: u.boyut, noktalar: u.noktalar, kutle: o.kutle || 1.4, se: o.se, sf: o.sf ?? 0.6, q: o.q, v: o.v, w: o.w, hava: o.hava });
    B.cek = o.cek ?? 1; B.p.copy(u.orta).applyQuaternion(B.q).add(o.p); const K = { nesne, B, orta: u.orta, o, bir: 0, t: 0 }; canli.push(K); yaz(K); return K;
  }
  function yaz(K) { K.nesne.quaternion.copy(K.B.q); K.nesne.position.copy(K.orta).negate().applyQuaternion(K.B.q).add(K.B.p); }
  function sil(K) { const i = canli.indexOf(K); if (i >= 0) canli.splice(i, 1); }
  function guncelle(dt) {
    for (let i = canli.length - 1; i >= 0; i--) {
      const K = canli[i]; K.t += dt;
      if (!K.B.uyku) { K.bir = Math.min(K.bir + dt, 0.05); while (K.bir >= H) { K.bir -= H; adim(K.B, H, K.o.ortam, K.o.olay && ((B, v) => K.o.olay(K, v))); } yaz(K); if (K.B.t > 7) K.B.uyku = true; if (K.B.uyku) K.o.durunca?.(K); }
      if (K.o.omur && K.t > K.o.omur) { canli.splice(i, 1); K.o.bitince?.(K); }
    }
  }
  function temizle() { canli.length = 0; }

  // ---------- Zar: önce hesapla, sonra göster ----------
  // Atış baştan sona hesaplanır, hangi yüzün üste geldiği görülür; zarın boyası o yüze göre döndürülür.
  // Yani zar gerçekten yuvarlanır ama üstte hep evin attığı sayı çıkar.
  const YUZ = { 1: [0, 1, 0], 6: [0, -1, 0], 2: [0, 0, 1], 5: [0, 0, -1], 3: [1, 0, 0], 4: [-1, 0, 0] };
  function zarHesapla(o) {
    const h = o.kenar / 2, yar = h * 0.16, ic = h - yar, R = o.rastgele || Math.random; let iyi = null, kt = Infinity;
    for (let de = 0; de < 40 && kt > 0; de++) {
      const gev = 1 + de * 0.02, v = new T.Vector3(o.yon.x, 0, o.yon.z).multiplyScalar(o.hiz * (0.82 + R() * 0.36) / gev), y = new T.Vector3(-o.yon.z, 0, o.yon.x);
      v.addScaledVector(y, (R() - 0.5) * 0.7); v.y = (o.vy || 0.5) + R() * 0.7;
      const B = cisim({ boyut: [h, h, h], noktalar: kose(ic, ic, ic), yar, kutle: 1, se: 0.34, sf: 0.42, p: o.p, v, q: new T.Quaternion(R() - 0.5, R() - 0.5, R() - 0.5, R() - 0.5).normalize(), w: y.clone().multiplyScalar(9 + R() * 9).add(new T.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(9)) });
      const iz = [], carp = []; let t = 0, disari = false;
      while (t < 3.2 && !B.uyku) { for (let i = 0; i < 2; i++) adim(B, H, o.ortam, (_, hz) => carp.push([t, hz])); t += H * 2; iz.push(B.p.x, B.p.y, B.p.z, B.q.x, B.q.y, B.q.z, B.q.w); if (B.p.y < o.ortam.masa.y) { disari = true; break; } }
      const M = o.ortam.masa; if (disari || !B.uyku && de < 30 || Math.abs(B.p.x) > M.W / 2 - o.kenar * 0.9 || Math.abs(B.p.z) > M.D / 2 - o.kenar * 0.9) continue;
      const kotu = o.uygun ? Math.max(0, o.uygun(B.p.x, B.p.z) - de * 0.012) : 0; if (kotu >= kt) continue;      // 0: tam yerinde; olmazsa denenenlerin en iyisi kalır
      // hangi yüz üstte?
      let en = -2, ust = null; for (const e of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { a.set(...e).applyQuaternion(B.q); if (a.y > en) { en = a.y; ust = e; } }
      if (en < 0.985 && de < 34) continue;
      const boya = new T.Quaternion().setFromUnitVectors(new T.Vector3(...YUZ[o.sayi]), new T.Vector3(...ust));
      iyi = { iz: new Float32Array(iz), carp, sure: t, boya, dt: H * 2, son: B.p.clone() }; kt = kotu;
    }
    return iyi;
  }
  const q1 = new T.Quaternion();
  function zarOku(Z, t, p, q) { const n2 = Z.iz.length / 7, f = Math.max(0, Math.min(n2 - 1.001, t / Z.dt)), i = f | 0, k = f - i, A = Z.iz, x = i * 7, y = x + 7; p.set(A[x] + (A[y] - A[x]) * k, A[x + 1] + (A[y + 1] - A[x + 1]) * k, A[x + 2] + (A[y + 2] - A[x + 2]) * k); q.set(A[x + 3], A[x + 4], A[x + 5], A[x + 6]).slerp(q1.set(A[y + 3], A[y + 4], A[y + 5], A[y + 6]), k).multiply(Z.boya); }

  return { G, cisim, adim, uclar, birak, sil, guncelle, temizle, zarHesapla, zarOku, YUZ, kose, get canli() { return canli; } };
})();
if (typeof module !== 'undefined') module.exports = Fizik;
