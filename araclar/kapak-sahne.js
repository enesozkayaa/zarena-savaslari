// Kapaktaki sahne (araclar/kapak.html içinde çalışır; oyunun parçası değil). sahneYukle() ile yeniden yüklenir.
window.SAHNE = (() => {
  const T = THREE, S = Sekil, { yer } = Sekil, { Kur, D, duz, celik, altin } = Esya3b, PI = Math.PI;
  const yum = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  // ================= Yazıdan üç boyutlu harf =================
  // Harf büyük bir tuvale çizilir, kenar çizgisi (yarı saydamlık eşiği) izlenir, sonra kalınlık verilir.
  const izDepo = new Map();
  function harfIz(h, font, B = 420) {
    const k = h + font + B; if (izDepo.has(k)) return izDepo.get(k);
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), f = `${font.split('|')[0]} ${B}px ${font.split('|')[1]}`; g.font = f; const m = g.measureText(h), W = Math.ceil(m.width + B * 0.8), H = Math.ceil(B * 1.9), ox = Math.round(B * 0.4), oy = Math.round(B * 1.25);
    c.width = W; c.height = H; g.font = f; g.fillStyle = '#fff'; g.fillText(h, ox, oy); const d = g.getImageData(0, 0, W, H).data, a = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : d[(y * W + x) * 4 + 3] / 255);
    // yürüyen kareler: her kare kenarda geçiş noktası
    const kom = new Map(), nk = new Map(), id = (x, y, dik) => (y * (W + 2) + x) * 2 + dik, nokta = (x, y, dik) => { const q = id(x, y, dik); if (!nk.has(q)) { const p = a(x, y), r = dik ? a(x, y + 1) : a(x + 1, y), t = (0.5 - p) / (r - p); nk.set(q, dik ? [x, y + t] : [x + t, y]); } return q; }, bag = (p, q) => { kom.set(p, q); };
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
      const s = (a(x, y) > 0.5 ? 1 : 0) | (a(x + 1, y) > 0.5 ? 2 : 0) | (a(x + 1, y + 1) > 0.5 ? 4 : 0) | (a(x, y + 1) > 0.5 ? 8 : 0); if (!s || s === 15) continue;
      const U = () => nokta(x, y, 0), A = () => nokta(x, y + 1, 0), L = () => nokta(x, y, 1), R = () => nokta(x + 1, y, 1);
      // dolu taraf hep sağda kalsın
      ({ 1: () => bag(L(), U()), 2: () => bag(U(), R()), 3: () => bag(L(), R()), 4: () => bag(R(), A()), 5: () => { bag(L(), U()); bag(R(), A()); }, 6: () => bag(U(), A()), 7: () => bag(L(), A()), 8: () => bag(A(), L()), 9: () => bag(A(), U()), 10: () => { bag(U(), R()); bag(A(), L()); }, 11: () => bag(A(), R()), 12: () => bag(R(), L()), 13: () => bag(R(), U()), 14: () => bag(U(), L()) })[s]();
    }
    const L = []; while (kom.size) { const b = kom.keys().next().value; let q = b; const l = []; while (kom.has(q)) { l.push(nk.get(q)); const n = kom.get(q); kom.delete(q); q = n; } if (l.length > 12) L.push(l); }
    // sadeleştir (Douglas-Peucker)
    const sade = (P, e) => { const n = P.length, tut = new Uint8Array(n); let u = 0, enU = -1; for (let i = 1; i < n; i++) { const q = Math.hypot(P[i][0] - P[0][0], P[i][1] - P[0][1]); if (q > enU) { enU = q; u = i; } } tut[0] = tut[u] = 1; const is = [[0, u], [u, n]]; while (is.length) { const [i, j] = is.pop(), A = P[i], C = P[j % n], dx = C[0] - A[0], dy = C[1] - A[1], l = Math.hypot(dx, dy) || 1e-9; let m = 0, k = -1; for (let t = i + 1; t < j; t++) { const q = Math.abs((P[t][0] - A[0]) * dy - (P[t][1] - A[1]) * dx) / l; if (q > m) { m = q; k = t; } } if (m > e) { tut[k] = 1; is.push([i, k], [k, j]); } } return P.filter((_, i) => tut[i]); };
    const yol = L.map(l => sade(l, 0.30).map(([x, y]) => [(x - ox) / B, (oy - y) / B])), alan = P => P.reduce((t, p, i) => { const q = P[(i + 1) % P.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) / 2, icinde = (p, P) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > p[1]) !== (P[j][1] > p[1]) && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
    const dis = yol.filter(p => yol.filter(q => q !== p && icinde(p[0], q)).length % 2 === 0), ic = yol.filter(p => !dis.includes(p)), sekil = dis.map(p => { const s = new T.Shape((alan(p) < 0 ? p.slice().reverse() : p).map(q => new T.Vector2(...q))); ic.filter(q => icinde(q[0], p)).forEach(q => s.holes.push(new T.Path((alan(q) > 0 ? q.slice().reverse() : q).map(r => new T.Vector2(...r))))); return s; });
    const o = { sekil, en: m.width / B, a, W, H, ox, oy, B, ham: L, ince: L.map(l => sade(l, 0.42)) }; izDepo.set(k, o); return o;
  }
  // Keskiyle oyulmuş altın harf: yüzeyi iki yandan ortadaki sırta yükselir. Her noktanın yüksekliği ve eğimi kenara uzaklığından hesaplanır.
  const oymaDepo = new Map();
  function harfOyma(h, font, { egim = 0.62, kalin = 0.30, yuv = 0.010, B: BB = 420 } = {}) {
    const an = [h, font, egim, kalin, yuv, BB].join(); if (oymaDepo.has(an)) return oymaDepo.get(an);
    const { a, W, H, ox, oy, B, ham, ince } = harfIz(h, font, BB), P = [], N = [], U = [], I = [];
    // kenar parçaları ve köşelerde yumuşatılmış yönleri (içeri bakan)
    const K = []; ince.forEach(l => { const n = l.length, y = l.map((p, i) => { const q = l[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1e-9; return [-dy / L, dx / L, L]; }), or = (i, j) => { const p = y[i], q = y[j]; if (p[0] * q[0] + p[1] * q[1] < 0.90) return null; const x = p[0] * q[2] + q[0] * p[2], z = p[1] * q[2] + q[1] * p[2], L = Math.hypot(x, z) || 1; return [x / L, z / L]; }; l.forEach((p, i) => { const q = l[(i + 1) % n], o = (i + n - 1) % n, s = (i + 1) % n; K.push([p[0], p[1], q[0] - p[0], q[1] - p[1], y[i][2], or(o, i) || y[i], or(i, s) || y[i]]); }); });
    const yakin = (x, y) => { let en = 1e9, k = null, t = 0; for (const s of K) { const px = x - s[0], py = y - s[1], u = Math.max(0, Math.min(1, (px * s[2] + py * s[3]) / (s[4] * s[4]))), ex = px - s[2] * u, ey = py - s[3] * u, q = ex * ex + ey * ey; if (q < en - 1e-6) { en = q; k = s; t = u; } } en = Math.sqrt(en); let nx, ny; if (t > 0.0005 && t < 0.9995 || en < 0.7) { nx = k[5][0] * (1 - t) + k[6][0] * t; ny = k[5][1] * (1 - t) + k[6][1] * t; } else { nx = (x - k[0] - k[2] * t) / en; ny = (y - k[1] - k[3] * t) / en; } const L = Math.hypot(nx, ny) || 1; return [en, nx / L, ny / L]; };
    const id = new Map(), kos = (x, y) => { const q = Math.round(x * 64) + ',' + Math.round(y * 64); let i = id.get(q); if (i !== undefined) return i; i = P.length / 3; id.set(q, i); let [e, nx, ny] = yakin(x, y); e /= B; const yy = Math.min(1, e / yuv), g = e < yuv ? egim + 2.2 * (1 - yy) : egim, z = e < yuv ? yuv * (egim * yy + 2.2 * (yy - yy * yy / 2)) : yuv * (egim + 1.1) + (e - yuv) * egim, L = Math.hypot(g, 1); P.push((x - ox) / B, (oy - y) / B, z + kalin); N.push(-nx * g / L, ny * g / L, 1 / L); U.push((x - ox) / B, (oy - y) / B); return i; };
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const k = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], v = k.map(p => a(...p)); if (v.every(q => q <= 0.5)) continue; const L = []; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if (v[i] > 0.5) L.push(kos(...k[i])); if ((v[i] > 0.5) !== (v[j] > 0.5)) { const t = (0.5 - v[i]) / (v[j] - v[i]); L.push(kos(k[i][0] + (k[j][0] - k[i][0]) * t, k[i][1] + (k[j][1] - k[i][1]) * t)); } } for (let i = 1; i < L.length - 1; i++) I.push(L[0], L[i + 1], L[i]); }
    // yan duvarlar
    ham.forEach(l => { const n = l.length, t = P.length / 3; for (let i = 0; i <= n; i++) { const p = l[i % n], [, nx, ny] = yakin(p[0], p[1]); for (const z of [kalin, 0]) { P.push((p[0] - ox) / B, (oy - p[1]) / B, z); N.push(-nx, ny, 0); U.push(i / B, z); } } for (let i = 0; i < n; i++) { const q = t + i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); oymaDepo.set(an, g); return g;
  }
  // Dönüş: { g: Group, W: toplam genişlik }; taban y=0, ortası x=0. boy: büyük harfin yüksekliği (m)
  function yazi(metin, { font = '900|Cinzel', boy = 0.4, kalin = 0.12, pah = 0.01, ara = 0, mat, pahSeg = 4, oyma = null } = {}) {
    const c = document.createElement('canvas').getContext('2d'), B = 420; c.font = `${font.split('|')[0]} ${B}px ${font.split('|')[1]}`; const cap = c.measureText('E').actualBoundingBoxAscent / B, k = boy / cap, L = [...metin], xs = L.map((_, i) => c.measureText(metin.slice(0, i)).width / B * k + i * ara), W = c.measureText(metin).width / B * k + (L.length - 1) * ara, g = new T.Group(), kutular = [];
    L.forEach((h, i) => { const iz = harfIz(h, font); if (oyma) { const ge = harfOyma(h, font, { ...oyma, kalin: kalin / k }).clone(); ge.scale(k, k, k); const m = new T.Mesh(ge, mat); m.position.set(xs[i] - W / 2, 0, -kalin / 2); g.add(m); } else iz.sekil.forEach(s => { const q = new T.Shape(s.getPoints().map(p => p.clone().multiplyScalar(k))); s.holes.forEach(d => q.holes.push(new T.Path(d.getPoints().map(p => p.clone().multiplyScalar(k))))); const geo = S.uzat(q, kalin, pah, { pahSeg, keskin: 34, seg: 1 }), m = new T.Mesh(geo, mat); m.position.set(xs[i] - W / 2, 0, 0); g.add(m); }); kutular.push([xs[i] - W / 2, xs[i] - W / 2 + iz.en * k]); });
    return { g, W, kutular };
  }

  // ================= Yontulmuş taş blok (yoğun ızgara: kenarı kırık, yüzü dalgalı) =================
  function blok(w, h, d, { adim = 0.012, r = 0.018, kirik = 0.022, tohum = 3, renk = null } = {}) {
    const P = [], U = [], I = [], C = [], H = [w / 2, h / 2, d / 2];
    for (let a = 0; a < 3; a++) for (const s of [1, -1]) {
      const b = (a + 1) % 3, c = (a + 2) % 3, nb = Math.max(2, Math.round(H[b] * 2 / adim)), nc = Math.max(2, Math.round(H[c] * 2 / adim)), t = P.length / 3;
      for (let j = 0; j <= nc; j++) for (let i = 0; i <= nb; i++) {
        const q = [0, 0, 0]; q[a] = s * H[a]; q[b] = (i / nb * 2 - 1) * H[b]; q[c] = (j / nc * 2 - 1) * H[c];
        const ker = [0, 1, 2].map(e => H[e] - Math.abs(q[e])).sort((x, y) => x - y)[1];                                             // en yakın kenara uzaklık
        const kr = Math.max(0, S.fbm(q[0] * 9 + tohum, q[1] * 9, q[2] * 9, 4) - 0.52) * 9, R = r + kirik * Math.min(1, kr) * 1.6, ic = q.map((v, e) => Math.max(-(H[e] - R), Math.min(H[e] - R, v))), v = q.map((x, e) => x - ic[e]), l = Math.hypot(...v) || 1, n = v.map(x => x / l);
        const z = (S.fbm(q[0] * 5 + 9, q[1] * 5 + tohum, q[2] * 5, 3) - 0.5) * 0.008 + (S.fbm(q[0] * 34, q[1] * 34 + 3, q[2] * 34, 3) - 0.5) * (0.002 + 0.006 * yum(0.05, 0.0, ker) * Math.min(1, kr));
        P.push(ic[0] + n[0] * (R + z), ic[1] + n[1] * (R + z), ic[2] + n[2] * (R + z)); if (renk) C.push(...renk(q, Math.min(1, kr) * yum(0.06, 0.0, ker), n)); if (a === 0) U.push(q[2] * -s, q[1]); else if (a === 1) U.push(q[0], q[2] * -s); else U.push(q[0] * s, q[1]);
      }
      for (let j = 0; j < nc; j++) for (let i = 0; i < nb; i++) { const p = t + j * (nb + 1) + i, q = p + 1, x = p + nb + 1, y = x + 1; if (s > 0) I.push(p, q, x, q, y, x); else I.push(p, x, q, q, x, y); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); if (renk) g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return S.yumusat(g, 60);
  }
  // Siyah mermerin rengi: kömür karası zemin, beyaz damarlar, kırık yerler mat gri, altta ve oyuklarda kum tozu
  function mermerRenk(q, kr, n) {
    const [x, y, z] = q, e = (S.fbm(x * 1.3 + 7, y * 1.3, z * 1.3 + 2, 4) - 0.5) * 1.5, damar = (k, o, ince, us) => Math.pow(Math.max(0, 1 - Math.abs(S.fbm(x * k + e + o, y * k * 1.25 - e * 0.7, z * k + o * 0.3, 4) - 0.5) * ince), us);
    const m = yum(0.42, 0.66, S.fbm(x * 0.9 + 21, y * 0.9, z * 0.9, 3)), kv = (S.fbm(x * 14 + 3, y * 14, z * 14, 4) - 0.5) * 0.05, dm = (k, o, ince, us) => Math.pow(Math.max(0, 1 - Math.abs(S.fbm(x * k + e + o, y * k * 1.25 - e * 0.7, z * k + o * 0.3, 5) - 0.5 + kv) * ince), us), v = Math.min(1, dm(1.05, 3, 78, 1.5) * (0.45 + 0.55 * m) + dm(2.2, 11, 84, 1.7) * 0.7 * m + dm(5.2, 29, 60, 2) * 0.32 * m + damar(1.05, 3, 20, 3) * 0.05), b = 0.012 + 0.020 * S.fbm(x * 4, y * 4 + 9, z * 4, 3), c = [b + v * 0.62, b + v * 0.60, b * 1.06 + v * 0.55];
    const g = kr * 0.10, t = Math.min(1, yum(-0.05, -0.17, y) * yum(0.38, 0.66, S.fbm(x * 9, y * 16, z * 9 + 5, 4)) * 0.75 + kr * 0.25), kum = [0.40, 0.29, 0.175]; return c.map((k, i) => (k + g) * (1 - t) + kum[i] * t);
  }

  // ================= Zar: eski fildişi, noktaları gerçekten oyuk =================
  const NOKTA = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  let zarG = null;
  function zar(K = 0.34, N = 200, o = {}) {
    const a = K / 2, R = K * 0.13, rp = K * 0.104, P = [], U = [], C = [], I = [], fil = [0.84, 0.73, 0.54], boya = o.boya || [0.40, 0.014, 0.010], yz = { 1: [0, 1, 1], 6: [0, 1, -1] };
    for (const [v, e] of Object.entries(Fizik.YUZ)) {
      const n = new T.Vector3(...e), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n), u = new T.Vector3(1, 0, 0).applyQuaternion(q), w = new T.Vector3(0, 0, 1).applyQuaternion(q), t = P.length / 3, buyuk = +v === 1 ? 1.45 : 1, p = new T.Vector3(), ic = new T.Vector3(), d = new T.Vector3();
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
        // ızgara köşelere doğru sıklaşsın
        const f = x => { const y = x * 2 - 1; return Math.sin(y * PI / 2 * 0.86) / Math.sin(PI / 2 * 0.86); }, x = f(i / N) * a, z = f(j / N) * a; p.copy(n).multiplyScalar(a).addScaledVector(u, x).addScaledVector(w, z);
        ic.set(Math.max(-(a - R), Math.min(a - R, p.x)), Math.max(-(a - R), Math.min(a - R, p.y)), Math.max(-(a - R), Math.min(a - R, p.z))); d.copy(p).sub(ic).normalize(); let r = R, oy = 0, ke = 0;
        for (const [nx, nz] of NOKTA[v]) { const m = Math.hypot(x - nx * K * 0.255, z - nz * K * 0.255) / (rp * buyuk); if (m < 1.25) { oy = Math.max(oy, m < 1 ? 0.40 * rp * buyuk * Math.sqrt(1 - m * m) * yum(1, 0.86, m) + 0 : 0); ke = Math.max(ke, m < 1 ? yum(1.0, 0.93, m) : 0); } }
        const X = p.x * 1, Y = p.y, Z = p.z, l = S.fbm(X * 7 + 4, Y * 7, Z * 7, 4), dam = S.fbm(X * 60, Y * 9, Z * 60, 3), cz = Math.pow(Math.max(0, 1 - Math.abs(S.fbm(X * 22 + 7, Y * 22, Z * 22, 4) - 0.5) * 34), 2) * yum(0.46, 0.60, S.fbm(X * 6 + 31, Y * 6, Z * 6 + 9, 3)), ken = yum(0.985, 0.80, Math.max(Math.abs(d.x), Math.abs(d.y), Math.abs(d.z)));      // çatlak, kenar aşınması
        r += (S.fbm(X * 16, Y * 16, Z * 16, 3) - 0.5) * K * 0.006 - cz * K * 0.0010 - Math.max(0, S.fbm(X * 30 + 3, Y * 30, Z * 30, 3) - 0.62) * K * 0.05 * ken; P.push(ic.x + d.x * r - n.x * oy, ic.y + d.y * r - n.y * oy, ic.z + d.z * r - n.z * oy); U.push(x, z);
        const k = (0.84 + 0.26 * l) * (0.93 + 0.14 * dam) * (1 - cz * 0.30) * (1 + ken * 0.10), kir = yum(0.50, 0.72, S.fbm(X * 11 + 20, Y * 11, Z * 11, 4)) * 0.45, asi = yum(0.56, 0.62, S.fbm(X * 48, Y * 48, Z * 48, 3)) * yum(0.70, 1.0, ke === 0 ? 0 : 1 - Math.min(1, oy / (rp * 0.4))) * 0.8;
        const c = fil.map((q2, e2) => q2 * k * (1 - kir * [0.30, 0.42, 0.58][e2])); const b = ke * (1 - asi); C.push(...c.map((q2, e2) => q2 * (1 - b) + boya[e2] * (0.7 + 0.6 * l) * b));
      }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const A = t + j * (N + 1) + i, B = A + 1, X = A + N + 1, Y = X + 1; I.push(A, X, B, B, X, Y); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    // yüzlerin birleştiği kenarda normaller ortak olsun
    { const p = g.attributes.position, n = g.attributes.normal, m = new Map(); for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 4e4) + ',' + Math.round(p.getY(i) * 4e4) + ',' + Math.round(p.getZ(i) * 4e4); (m.get(k) || m.set(k, []).get(k)).push(i); } m.forEach(L => { if (L.length < 2) return; let x = 0, y = 0, z = 0; L.forEach(i => { x += n.getX(i); y += n.getY(i); z += n.getZ(i); }); const l = Math.hypot(x, y, z) || 1; L.forEach(i => n.setXYZ(i, x / l, y / l, z / l)); }); }
    const mt = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.28, metalness: 0 }); mt.defines = { ...mt.defines, ZTEN: 1 }; return new T.Mesh(g, mt);
  }

  // ================= Dövüşenler =================
  // Şövalye ile tencereli savaşçı: kılıç ve süpürge havada çaprazlanıyor
  function dovusculer(o = {}) {
    const a = kisi({ x: -1.0, z: 0, bak: 75, renk: 0, ten: 0, hiz: 3.2, sn: 1.2, saldir: 0, vt: 0.12, kusam: { kafa: 'kafa.sovalye', govde: 'govde.plaka', bacak: 'bacak.plaka', ayak: 'ayak.demir', silah: 'silah.kilic', kalkan: 'kalkan.demir' }, ...o.a });
    const b = kisi({ x: 1.0, z: 0.1, bak: -80, renk: 1, ten: 2, hiz: 2.6, sn: 1.2, saldir: 0, vt: 0.1, kusam: { kafa: 'kafa.tencere', govde: 'govde.atlet', bacak: 'bacak.pijama', ayak: 'ayak.terlik', silah: 'silah.supurge', kalkan: 'kalkan.pizza' }, ...o.b });
    return [a, b];
  }

  // ================= Kapağın önü: taş kaide, altın harfler, zar =================
  function tabela(o = {}) {
    const { z = 1.2, W = 2.75, h = 0.23, d = 0.34, boy = 0.36, boy2 = 0.115, ak = 0, olc = 1 } = o, g = new T.Group(), A = D('dovme', { renk: o.renk ?? 0xffd27a, metal: 1, puruz: o.puruz ?? 0.52, normal: o.normal ?? 0.9 });
    const taş = o.tas || Doku.mat('mermer', { renk: o.tasRenk ?? 0x23252c, normal: o.tasNormal ?? 1.0, puruz: o.tasPuruz ?? 0.55, kir: 0.22, olcek: o.tasOlcek ?? 0.35 }); 
    if (o.mermer !== 0) { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: o.tasPuruz ?? 0.36 }); g.add(new T.Mesh(blok(W, h + 0.12, d, { adim: o.tasAdim ?? 0.008, renk: mermerRenk }), m)); }
    else g.add(new T.Mesh(blok(W, h + 0.12, d), taş));
    g.children[0].position.y = h / 2 - 0.06;
    const Z = yazi('ZARENA', { boy, kalin: 0.085, ara: 0.030, mat: A, oyma: { egim: o.egim ?? 0.7, B: o.B || 420 } }); Z.g.position.set(0, h - 0.004, 0); g.add(Z.g);
    const V2 = yazi('SAVAŞLARI', { boy: boy2, kalin: 0.018, ara: 0.040, mat: A, oyma: { egim: o.egim ?? 0.7, B: Math.round((o.B || 420) * 0.5) } }); V2.g.position.set(0, (h - boy2) / 2 + 0.004, d / 2 + 0.010); g.add(V2.g);
    const k = koy(g, 0, ak, z, 0, 0, 0, olc); k.userData = { Z, V2, h: h * olc, boy: boy * olc }; return k;
  }

  // ================= Havadaki kum taneleri ve saman çöpleri =================
  // Kaynak: { x, y, z, n, yon: [x, y, z] itiş, yay: dağılma, hiz, sure } — taneler atılmış taş gibi yol alır
  function kum(L, { perde = 1 / 500, renk = [0.62, 0.47, 0.29], b0 = 0.0011, b1 = 0.0042, bos = null } = {}) {   // bos(x, y, z): burada tane olmasın
    const n = L.reduce((t, k) => t + k.n, 0), g = new T.IcosahedronGeometry(1, 0), m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: 0.95 }), n), r = Math.random, D = [], M = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), c = new T.Color(); let i = 0;
    for (const k of L) for (let j = 0; j < k.n; j++) {
      const t = Math.pow(r(), k.us ?? 0.8) * (k.sure ?? 0.4), a = r() * 6.283, e = Math.sqrt(r()) * (k.yay ?? 1), h = (k.hiz ?? 1) * (0.35 + 0.9 * r()), v = [(k.yon[0] + Math.cos(a) * e) * h, (k.yon[1] + (r() - 0.35) * e) * h, (k.yon[2] + Math.sin(a) * e) * h], y = k.y + v[1] * t - 4.905 * t * t; if (y < 0.0) { j--; if (r() < 0.02) j++; continue; }
      const b = b0 + (b1 - b0) * Math.pow(r(), 3.2), px = k.x + v[0] * t + (r() - 0.5) * (k.en ?? 0.1), pz = k.z + v[2] * t + (r() - 0.5) * (k.en ?? 0.1); if (bos?.(px, y, pz)) continue; D.push({ p: [px, y, pz], v: [v[0], v[1] - 9.81 * t, v[2]], q: new T.Quaternion(r() - 0.5, r() - 0.5, r() - 0.5, r() - 0.5).normalize(), s: [b, b * (0.6 + 0.5 * r()), b] }); const w = 0.7 + 0.6 * r(); m.setColorAt(i, c.setRGB(renk[0] * w, renk[1] * w, renk[2] * w)); i++;
    }
    m.count = D.length; const yaz = t => { D.forEach((d, i) => m.setMatrixAt(i, M.compose(p.set(d.p[0] + d.v[0] * t * perde, d.p[1] + d.v[1] * t * perde, d.p[2] + d.v[2] * t * perde), d.q, s.set(...d.s)))); m.instanceMatrix.needsUpdate = true; }; yaz(0); HAREKETLI.push(yaz); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; Sahne.scene.add(m); EKLER.push(m); return D.length;
  }
  function saman(x, y, z, n, { yay = 0.35, perde = 1 / 500, yon = [0, 0, 0] } = {}) {
    const g = new T.CylinderGeometry(0.0011, 0.0008, 1, 5), m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: 0.8, color: 0xffffff }), n), r = Math.random, M = new T.Matrix4(), c = new T.Color(), D = []; for (let i = 0; i < n; i++) { const a = r() * 6.283, e = Math.pow(r(), 0.7) * yay, f = (r() - 0.5) * 2; D.push({ p: [x + Math.cos(a) * e + yon[0] * r(), y + f * yay * 0.8 + yon[1] * r(), z + Math.sin(a) * e * 0.6 + yon[2] * r()], v: [Math.cos(a) * 3 + yon[0] * 3, 1 + f * 2, Math.sin(a) * 2], q: new T.Quaternion(r() - 0.5, r() - 0.5, r() - 0.5, r() - 0.5).normalize(), w: new T.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), b: 0.025 + 0.075 * r() * r() }); const k = 0.7 + 0.5 * r(); m.setColorAt(i, c.setRGB(0.62 * k, 0.40 * k, 0.15 * k)); }
    const q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), yaz = t => { D.forEach((d, i) => { q.setFromAxisAngle(d.w, t * perde * 26).multiply(d.q); m.setMatrixAt(i, M.compose(p.set(d.p[0] + d.v[0] * t * perde, d.p[1] + d.v[1] * t * perde, d.p[2] + d.v[2] * t * perde), q, s.set(1.4, d.b, 1.4))); }); m.instanceMatrix.needsUpdate = true; }; yaz(0); HAREKETLI.push(yaz); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; Sahne.scene.add(m); EKLER.push(m); return m;
  }
  // Kaidenin üstünde birikmiş kum: harflerin dibinde kalın, kenarda ince
  function kumOrtu(W, d, h, y, z, zH = 0.05) {
    const nx = Math.round(W / 0.012), nz = Math.round(d / 0.010), P = [], U = [], I = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = (i / nx - 0.5) * W, w = (j / nz - 0.5) * d, k = S.fbm(x * 2.2 + 40, 0, w * 5 + 3, 4), e = Math.min(1, Math.min(W / 2 - Math.abs(x), d / 2 - Math.abs(w)) / 0.05), dip = Math.exp(-Math.pow((Math.abs(w) - zH) / 0.05, 2)); P.push(x, y + (Math.max(0, k - 0.44) * 2.6 * (0.35 + 0.9 * dip) * h - 0.004) * e - (1 - e) * 0.012 + (S.fbm(x * 40, 0, w * 40, 3) - 0.5) * 0.0025, z + w); U.push(x, w); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1; I.push(a, c, b, b, c, e); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, Doku.mat('kum', { renk: 0xffffff, olcek: 0.45, normal: 0.8 })); return koy(m);
  }
  // Tribünün üstüne gerilen güneşlik (Roma'da velarium): kendisi görünmez, yalnız gölgesi düşer. Gölge, yerdeki [x, z] köşelerinin içine gelir.
  function golgelik(kose, H = 13) {
    const d = Gorsel.gunes, k = H / d.y, s = new T.Shape(kose.map(([x, z]) => new T.Vector2(x + d.x * k, -(z + d.z * k)))), g = new T.ShapeGeometry(s); g.rotateX(-PI / 2); const m = new T.Mesh(g, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide })); m.material.shadowSide = T.DoubleSide; m.position.y = H; m.castShadow = true; m.frustumCulled = false; Sahne.scene.add(m); EKLER.push(m); return m;
  }
  // Metal parçaları cilala: çizikler derinleşir, yansıma keskinleşir
  function parlat(h, { puruz = 0.75, normal = 1.8, renk = 1 } = {}) { const m2 = new Map(); h.traverse(o => { const m = o.material; if (!o.isMesh || !m || Array.isArray(m) || !(m.metalness > 0.5)) return; if (!m2.has(m)) { const k = m.clone(); k.onBeforeCompile = m.onBeforeCompile; k.customProgramCacheKey = m.customProgramCacheKey; k.defines = { ...m.defines }; k.userData = { ...m.userData, paylasimli: false }; k.roughness *= puruz; k.normalScale?.multiplyScalar(normal); k.color.multiplyScalar(renk); m2.set(m, k); } o.material = m2.get(m); }); return m2.size; }

  // Bir giysinin rengini yalnız bu resim için değiştir: tarif(malzeme) → [r, g, b] çarpanı ya da boş
  function renkle(h, tarif) { const m2 = new Map(); let n = 0; h.traverse(o => { const m = o.material; if (!o.isMesh || !m || Array.isArray(m)) return; if (!m2.has(m)) { const c = tarif(m, o); if (!c) { m2.set(m, m); } else { const k = m.clone(); k.onBeforeCompile = m.onBeforeCompile; k.customProgramCacheKey = m.customProgramCacheKey; k.defines = { ...m.defines }; k.userData = { ...m.userData, paylasimli: false }; k.color.multiply(new T.Color(c[0], c[1], c[2])); m2.set(m, k); n++; } } o.material = m2.get(m); }); return n; }

  // ================= Bütün kapak =================
  function kapak(o = {}) {
    tohumla(o.tohum ?? 11); temizle(); const pr = o.perde ?? 1 / 700, pk = o.perdeK ?? 1 / 1800, zt = o.zt ?? 0.80, olc = o.olc ?? 1.12, k = {};
    const [a, b] = dovusculer({ a: { hiz: 5.4, sn: 1.25, saldir: 0, vt: 0.115, bak: 72, x: -0.95, perde: pk, ...o.a }, b: { hiz: 4.2, sn: 1.10, saldir: 0, vt: 0.098, bak: -78, x: 1.0, perde: pk, ...o.b } }); k.a = a; k.b = b; parlat(a, o.zirh); const atl = new T.Color(0xeceae4); k.atlet = renkle(b, m => Math.abs(m.color.r - atl.r) + Math.abs(m.color.g - atl.g) + Math.abs(m.color.b - atl.b) < 0.02 ? (o.atlet || [1.5, 1.5, 1.5]) : null);
    { const s = a.userData.silah, t = b.userData.silah; s.children[0].scale.set(1.25, 1.06, 1.25); if (o.kilicDon) s.children[0].rotation.y = o.kilicDon; t.children[0].scale.set(1.18, 1.0, 1.18); }
    k.tabela = tabela({ B: o.B || 200, z: zt, olc, ...o.tabela }); const T0 = k.tabela.userData; if (o.kum !== 0) kumOrtu(2.70 * olc, 0.32 * olc, 0.022, T0.h + 0.004, zt, 0.06 * olc);
    // zar: havada dönerken
    const zr = { x: 0.02, y: T0.h + T0.boy + 0.22, z: zt - 0.04, rx: 0.42, ry: 0.62, rz: 0.30, ...o.zar }, zm = zar(zr.boy || 0.36, o.zarN || 110); zm.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(0, -1, 0), V(0, 0, -1), V(1, 0, 0)));   // öne 6, sola 5, üste 4 gelsin
    const Z = koy(zm, zr.x, zr.y, zr.z, zr.rx, zr.ry, zr.rz), q0 = Z.quaternion.clone(), ek = V(0.75, 0.35, -0.55).normalize(), q1 = new T.Quaternion(); HAREKETLI.push(t => { q1.setFromAxisAngle(ek, (t - 0.5) * pr * 13); Z.quaternion.copy(q1).multiply(q0); Z.position.y = zr.y + (t - 0.5) * pr * 1.2; }); k.zar = Z;
    if (o.taneler !== 0) {
      const f = o.taneler || 1, L = [{ x: -0.55, y: 0.02, z: 0.16, n: 2600 * f | 0, yon: [0.55, 1.5, 0.5], yay: 0.75, hiz: 2.1, sure: 0.5, en: 0.16 }, { x: -1.55, y: 0.02, z: 0.0, n: 1800 * f | 0, yon: [-1.1, 1.3, 0.3], yay: 0.7, hiz: 2.2, sure: 0.5, en: 0.16 }, { x: 0.55, y: 0.02, z: 0.2, n: 2400 * f | 0, yon: [-0.4, 1.5, 0.5], yay: 0.75, hiz: 2.0, sure: 0.5, en: 0.16 }, { x: 1.65, y: 0.02, z: 0.1, n: 2000 * f | 0, yon: [1.0, 1.35, 0.2], yay: 0.7, hiz: 2.2, sure: 0.5, en: 0.16 }, { x: zr.x, y: zr.y, z: zr.z, n: 700 * f | 0, yon: [0.1, 0.1, 0], yay: 1.2, hiz: 1.4, sure: 0.22, us: 0.6, en: 0.34 }];
      k.tane = kum(L, { perde: pr, bos: (x, y, z) => z > zt - 0.25 && y < T0.h + 0.03 });
    }
    if (o.golge) golgelik(o.golge);
    if (o.saman !== 0) saman(0.02, 1.80, 0.05, 70, { yay: 0.42, perde: pr, yon: [0.25, -0.1, 0.1] });
    // toz bulutları: ayakların dibinde, harflerin arkasında
    if (o.toz !== 0) { const t = o.toz || 1; [[-0.5, 0.25, 1.1], [-1.5, 0.05, 1.3], [0.6, 0.3, 1.1], [1.65, 0.1, 1.4]].forEach(([x, z, g]) => { Efekt.toz(x, 0.05, z, 16 * t, { guc: 1.2 * g, a: 0.20 * t, hiz: 1.0, yuk: 1.3, sure: 1.6, vx: Math.sign(x) * 0.5 }); }); for (let i = 0; i < 26; i++) Efekt.guncelle(1 / 60, kam); }
    else Efekt.guncelle(1 / 60, kam);
    tohumla(); return k;
  }
  // ================= Kare simge: kuma saplanmış kılıç ve süpürge, önünde zar =================
  // Silahı uç noktasından kuma sapla: uc = kumun içindeki nokta, aci = dikeyden yatıklık (derece, + sağa), ters: kılıç gibi ucu aşağı
  function sapla(id, uc, aci, k, { y0 = 0, ters = false, don = 0, one = 0 } = {}) {
    const n = Silah3b.SILAH[id]().nesne; n.position.set(0, -y0, 0); const ic = new T.Group(); ic.add(n); ic.rotation.set(0, don, 0); const g = new T.Group(); g.add(ic); if (ters) { n.position.y = 0; n.rotation.x = PI; n.position.y = y0; }
    return koy(g, uc[0], uc[1], uc[2], one * RAD, 0, -aci * RAD, k, 'XYZ');
  }
  // Zarın dibinde kabarmış kum: ortası çukur, çevresi tümsek
  function kumTumsek(x, z, r, h, y0 = 0, tohum = 5) {
    const N = 90, M = 26, P = [], U = [], I = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = i / N * PI * 2, q = j / M, R = r * (0.25 + 1.35 * q), ca = Math.cos(a), sa = Math.sin(a), b = S.fbm(ca * 2.2 + tohum, sa * 2.2, 1, 3), y = h * (0.55 + 0.9 * b) * Math.exp(-Math.pow((R / r - 0.95) / 0.34, 2)) + (S.fbm(ca * R * 26, sa * R * 26, tohum, 3) - 0.5) * 0.012 * (1 - q); P.push(x + ca * R, y0 + y - 0.011 - 0.02 * q * q * q, z + sa * R); U.push(ca * R, sa * R); }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; I.push(a, b, c, b, d, c); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = Doku.mat('kum', { renk: 0xffffff, olcek: 0.45, normal: 0.8 }).clone(); m.side = T.DoubleSide; return koy(new T.Mesh(g, m));
  }
  function simge(o = {}) {
    tohumla(o.tohum ?? 5); temizle(); const y0 = Arena.yukseklik(0, 0, Sahne.R), k = {}, pr = 1 / 700;
    k.kilic = sapla('silah.kilic', o.kUc || [0.40, y0 - 0.12, -0.16], -(o.kAci ?? 42), o.kK ?? 1.38, { y0: 0.866, ters: true, don: o.kDon ?? 1.9, one: o.one ?? -4 }); parlat(k.kilic, { puruz: 0.7, normal: 1.6 });
    k.supurge = sapla('silah.supurge', o.sUc || [-0.44, y0 - 0.12, -0.28], o.sAci ?? 42, o.sK ?? 0.94, { y0: -0.42, don: 0.3, one: o.one ?? -4 });
    const zr = { x: 0, y: y0 + 0.205, z: 0.12, rx: 0.30, ry: 0.60, rz: 0.16, boy: 0.37, ...o.zar }, zm = zar(zr.boy, o.zarN || 120); zm.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(0, -1, 0), V(0, 0, -1), V(1, 0, 0))); k.zar = koy(zm, zr.x, zr.y, zr.z, zr.rx, zr.ry, zr.rz);
    if (o.tumsek !== 0) { kumTumsek(zr.x, zr.z, zr.boy * 0.55, 0.036, y0); }
    if (o.golge) golgelik(o.golge);
    if (o.taneler !== 0) k.tane = kum([{ x: -0.20, y: y0 + 0.02, z: 0.20, n: 1500, yon: [-0.9, 1.2, 0.3], yay: 0.6, hiz: 1.25, sure: 0.32, en: 0.14 }, { x: 0.20, y: y0 + 0.02, z: 0.20, n: 1500, yon: [0.9, 1.2, 0.3], yay: 0.6, hiz: 1.25, sure: 0.32, en: 0.14 }], { perde: pr, b0: 0.0008, b1: 0.0034 });
    if (o.toz !== 0) { Efekt.toz(-0.4, 0.04, -0.4, 14, { guc: 0.8, a: 0.16, hiz: 0.7, yuk: 0.9, sure: 1.5 }); Efekt.toz(0.4, 0.04, -0.4, 14, { guc: 0.8, a: 0.16, hiz: 0.7, yuk: 0.9, sure: 1.5 }); for (let i = 0; i < 22; i++) Efekt.guncelle(1 / 60, kam); } else Efekt.guncelle(1 / 60, kam);
    tohumla(); return k;
  }

  // ================= Çekim tarifleri (kapağı yeniden çizmek için) =================
  // Sayfa: araclar/kapak.html?w=1280&h=800&k=2&doku=2048&grafik=ultra · konsolda: await sahneYukle(); await SAHNE.cekKapak(); await kaydet('kapak.png')
  const arena = async R => { if (Math.abs(Sahne.R - R) < 0.01) return; Sahne.arenaKur(R, []); await bekle(200); while (Sahne.bilgi.R !== R) await bekle(100); await bekle(500); };
  async function cekKapak(kal = 1, o = {}) {
    await arena(27); await saat({ az: 238, el: 25, siddet: 18, renk: [1, 0.75, 0.47], bulanik: 0.9, bulut: 0.46, tohum: 36.8, ...o.saat });
    Object.assign(KAM, { yer: V(0, 0.8, 4.4), bak: V(0, 1.08, 0), fov: 34, yan: 0, odak: 3.95, mercek: 0.024, kayX: 0, kayY: 0, ...o.kam });
    const n = x => Math.max(3, Math.round(x * kal)); kapak({ a: { bak: 60 }, b: { bak: -72, ten: 1 }, kilicDon: -0.7, toz: 1.6, B: kal < 0.5 ? 200 : 420, zarN: kal < 0.5 ? 110 : 220, zar: { boy: 0.40 }, tabela: { tasAdim: kal < 0.5 ? 0.008 : 0.0036 }, golge: [[-16, -1.5], [16, -1.1], [16, -18], [-16, -18]], ...o.sahne });
    return foto({ gunes: n(144), gok: n(144), gokGuc: 0.6, pano: [{ az: 30, el: 22, yari: 28, guc: 2.8, renk: [1, 0.94, 0.86], n: n(48) }], alan: 5, merkez: V(0, 1, 0.4), huzme: 0.24, sis: 0.24, poz: 1.38, doy: 1.38, kontrast: 1.68, kararti: 0.52, parlama: 1.4, golgeR: [0.92, 1.0, 1.10], isikR: [1.04, 1.0, 0.94], ...o.foto });
  }
  // Sayfa: araclar/kapak.html?w=1024&h=1024&k=1&doku=2048&grafik=ultra · await SAHNE.cekSimge()
  async function cekSimge(kal = 1, o = {}) {
    await arena(27); await saat({ az: 238, el: 25, siddet: 18, renk: [1, 0.75, 0.47], bulanik: 0.9, bulut: 0.46, tohum: 36.8, ...o.saat });
    Object.assign(KAM, { yer: V(0, 0.36, 2.35), bak: V(0, 0.395, 0), fov: 28, yan: 0, odak: 2.2, mercek: 0.018, kayX: 0, kayY: 0, ...o.kam });
    const n = x => Math.max(3, Math.round(x * kal)); simge({ zarN: kal < 0.5 ? 120 : 260, golge: [[-16, -1.6], [16, -1.2], [16, -18], [-16, -18]], ...o.sahne });
    return foto({ gunes: n(144), gok: n(144), gokGuc: 0.6, pano: [{ az: 32, el: 24, yari: 30, guc: 2.8, renk: [1, 0.94, 0.86], n: n(48), uz: 3 }], alan: 2.6, merkez: V(0, 0.4, 0), huzme: 0.24, sis: 0.24, poz: 1.42, doy: 1.38, kontrast: 1.7, kararti: 0.62, parlama: 1.4, golgeR: [0.92, 1.0, 1.10], isikR: [1.04, 1.0, 0.94], ...o.foto });
  }
  return { cekKapak, cekSimge, simge, sapla, kumTumsek, arena, dovusculer, tabela, zar, yazi, blok, harfIz, kum, saman, kumOrtu, parlat, renkle, golgelik, kapak };
})();
