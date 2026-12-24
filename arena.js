// =============================================================
// Zarena Savaşları - ARENA MODELİ (Roma amfitiyatrosu)
// Taş taş örülmüş duvar, kemerli gözler, demir parmaklıklı kapı, tribün basamakları, üst galeri,
// yivli mermer sütunlar, güneşlik bezleri (velarium), sancaklar, mangallar. Hepsi kodla yontulur.
// Ölçüler oyunun kurallarıyla aynıdır: iç duvar R+0.9, ilk tribün basamağı y 3.35, sütun yarıçapı 0.9.
// =============================================================

const Arena = (() => {
  const T = THREE, S = Sekil, PI = Math.PI;
  const DUVAR = 2.8, SIRA = 7, BAS_Y = 3.35, EN = 1.2, YUK = 0.7;     // tribün: basamak eni ve yüksekliği
  const SEKTOR = 8;

  // ---------- Malzemeler (bir kez üretilir, bütün arenalarda kullanılır) ----------
  let M = null;
  const ZAR_DESEN = /* glsl */`
	{ vec2 zq = vMapUv / vec2( ZDU ); }
`;
  function malzemeler() {
    if (M) return M;
    const o = (ad, a) => Doku.ortak(ad, a);
    M = {
      duvar: o('duvar', { kir: 1, kose: true }),
      blok: o('blok', { kir: 1, kose: true }),
      tas: o('tas', { kir: 1, kose: true, normal: 1.1 }),
      mermer: o('mermer', { kir: 0.75, kose: true, puruz: 1.05 }),
      tugla: o('tugla', { kir: 0.9, kose: true }),
      ahsap: o('ahsap', { kir: 0.5, kose: true, puruz: 1.1 }),
      demir: o('dovme', { kir: 0.2, kose: true, metal: 0.92, pas: 0.42, renk: 0x6a645c, puruz: 1.25 }),
      bronz: o('dovme', { kir: 0.2, kose: true, metal: 1, pas: 0.12, renk: 0xb98a48, puruz: 0.95 }),
      halat: o('orgu', { kir: 0.2, kose: true, olcek: 0.35 }),
      canak: o('boya', { kir: 0.5, kose: true, puruz: 0.95 }),
      saman: o('ahsap', { kir: 0.2, kose: true, olcek: 0.3, puruz: 1.3 }),
      koru: new T.MeshStandardMaterial({ color: 0x0c0705, emissive: 0xff5a14, emissiveIntensity: 5, roughness: 1 }),
    };
    M.koru.userData.paylasimli = true;
    M.koru.onBeforeCompile = function (sh) { Gorsel.ortakEkle(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKp = position;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKp; uniform sampler2D zGurultu;').replace('#include <emissivemap_fragment>', 'float kn = texture2D( zGurultu, vKp.xz * 2.3 + vKp.y ).r, kn2 = texture2D( zGurultu, vKp.xz * 6.1 + vec2( zZaman * 0.02, 0.0 ) ).g; totalEmissiveRadiance *= smoothstep( 0.42, 0.72, kn * 0.6 + kn2 * 0.5 ) * ( 0.75 + 0.25 * sin( zZaman * 3.0 + kn * 20.0 ) );'); };
    return M;
  }
  // Bez malzemesi: rüzgârda dalgalanır, güneş arkasından geçer
  function bez(renk, o = {}) { return Doku.ortak('kumas', { renk, cift: true, kose: true, ruzgar: o.ruzgar ?? 0.09, gecir: o.gecir ?? 0.55, olcek: o.olcek ?? 6, normal: 1.4, ...(o.boya ? { boya: o.boya, anahtar: 'desen' + o.no } : {}) }); }

  // ---------- Çevreye yerleştirme: yerel +z merkeze bakar, +x teğet ----------
  const cevre = (a, r, y = 0, ry = 0) => S.yer(Math.sin(a) * r, y, Math.cos(a) * r, 0, a + PI + ry, 0);
  const carp = (a, b) => new T.Matrix4().multiplyMatrices(a, b);

  // Parçaları malzemeye ve arenanın 8 dilimine göre toplar (kameranın görmediği dilimler çizilmez)
  class Yigin {
    constructor() { this.k = new Map(); }
    ekle(mal, geo, m4, renk, o = {}) {
      const p = m4 ? m4.elements : null, dilim = o.dilim ?? (p ? Math.floor(((Math.atan2(p[12], p[14]) / (PI * 2) + 1) % 1) * SEKTOR) : 0);
      const k = mal + '|' + dilim + (o.golgesiz ? '|x' : ''); let y = this.k.get(k); if (!y) this.k.set(k, y = new S.Yapi({ agirlik: !!o.agirlik }));
      y.ekle(geo, m4, renk, o); return this;
    }
    bitir(g, mal) {
      this.k.forEach((y, k) => { const [ad, , x] = k.split('|'), m = y.mesh(mal[ad], { golge: !x }); m.name = k; m.matrixAutoUpdate = false; g.add(m); });
    }
  }

  // ---------- Parça geometrileri ----------
  const gri = k => [k, k, k];
  function kemerCizgi(ri, y0, h0, n = 14) {         // alttan başlayıp kemeri dolaşan çizgi (sol → sağ)
    const P = [[-ri, h0]]; if (y0 > h0) P.push([-ri, y0]);
    for (let i = 1; i < n; i++) { const a = PI - PI * i / n; P.push([Math.cos(a) * ri, y0 + Math.sin(a) * ri]); }
    P.push([ri, y0]); if (y0 > h0) P.push([ri, h0]); return P;
  }
  // Çizgiyi z yönünde uzatan şerit (kemerin iç yüzü). yon=1: içe bakar
  function serit(cizgi, z0, z1, yon = 1, renk0 = 1, renk1 = 1, bol = 3) {
    const P = [], N = [], U = [], C = [], I = []; let boy = 0;
    cizgi.forEach((p, i) => {
      if (i) boy += Math.hypot(p[0] - cizgi[i - 1][0], p[1] - cizgi[i - 1][1]);
      const a = cizgi[Math.max(0, i - 1)], b = cizgi[Math.min(cizgi.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = dy / L * yon, ny = -dx / L * yon;
      for (let j = 0; j <= bol; j++) { const t = j / bol, k = renk0 + (renk1 - renk0) * t; P.push(p[0], p[1], z0 + (z1 - z0) * t); N.push(nx, ny, 0); U.push(z0 + (z1 - z0) * t, boy); C.push(k, k, k); }
    });
    const m = bol + 1; for (let i = 0; i < cizgi.length - 1; i++) for (let j = 0; j < bol; j++) { const a = i * m + j, b = a + m, ters = (z1 < z0) === (yon > 0); if (ters) I.push(a, a + 1, b, b, a + 1, b + 1); else I.push(a, b, a + 1, b, b + 1, a + 1); }
    return S.geoYap(P, N, U, I, C);
  }
  function duzYuz(nokta, delik, z = 0) { const s = new T.Shape(nokta.map(p => new T.Vector2(...p))); (delik || []).forEach(d => s.holes.push(new T.Path(d.map(p => new T.Vector2(...p))))); const g = new T.ShapeGeometry(s); g.translate(0, 0, z); return g; }

  // Bir taş göz: kemerli niş, önde taşan kemer taşları, süpürgelik
  function gozEkle(Y, m, hw, r, o = {}) {
    const k = hw / 1.7, uvf = (x, y) => [x / (2 * hw) + 0.5, y / DUVAR], ri = 0.75, y0 = 1.18;
    const olc = P => P.map(p => [p[0] * k, p[1]]);
    const ic = olc(kemerCizgi(ri, y0, 0)), dis = olc(kemerCizgi(1.11, y0, 0));
    Y.ekle('duvar', duzYuz([[-hw, 0], ...ic, [hw, 0], [hw, DUVAR], [-hw, DUVAR]]), m, null, { uvf: (x, y) => uvf(x, y) });
    // öne taşan kemer taşları
    const bant = [...ic, ...dis.slice().reverse()];
    Y.ekle('duvar', duzYuz(bant, null, 0.055), m, gri(1.04), { uvf: (x, y) => uvf(x, y) });
    Y.ekle('duvar', serit(dis, 0.055, 0, -1, 1, 0.8, 1), m, null, { uvf: (x, y, z) => [(x * 0.97) / (2 * hw) + 0.5, y / DUVAR] });
    // iç yüz ve dip
    Y.ekle('tas', serit(ic, 0.055, -0.72, 1, 0.95, 0.42, 3), m);
    const arka = duzYuz([...ic], null, -0.72); Y.ekle('tugla', arka, m, gri(0.34));
    // süpürgelik
    [-1, 1].forEach(s => { const x0 = 0.80 * k, w = hw - x0; Y.ekle('duvar', S.kutu(w, 0.40, 0.12, 0.025), carp(m, S.yer(s * (x0 + w / 2), 0.20, 0.03)), gri(0.98), { uvf: (x, y) => uvf(x + s * (x0 + w / 2), y + 0.2) }); });
    return { k, ic };
  }
  // Yarım paye (gözlerin arasındaki taş ayak)
  function payeEkle(Y, a, Rw, r) {
    const b = (w, h, d, y, bz = 0.012) => { Y.ekle('tas', S.kutu(w, h, d, 0.022, bz, r() * 999), cevre(a + (r() - 0.5) * 0.0006, Rw - d / 2 + 0.05, y + h / 2), gri(0.93 + r() * 0.14), { uvx: r() * 5, uvy: r() * 5 }); };
    b(0.86, 0.26, 0.34, 0); b(0.76, 0.14, 0.28, 0.26);
    let y = 0.40; while (y < 2.30) { const h = Math.min(2.36 - y, 0.46 + r() * 0.12); b(0.60, h - 0.006, 0.20, y); y += h; }
    b(0.70, 0.12, 0.26, 2.36); b(0.80, 0.14, 0.32, 2.48); b(0.88, 0.18, 0.38, 2.62);
  }

  // ---------- Küçük eşyalar (nişlerde ve duvar dibinde) ----------
  const PROF = {
    amfora: [[0, 0], [0.035, 0.01], [0.05, 0.06], [0.13, 0.24], [0.175, 0.42], [0.165, 0.55], [0.10, 0.66], [0.055, 0.72], [0.05, 0.82], [0.075, 0.86], [0.08, 0.89], [0.058, 0.90], [0.045, 0.84]],
    fici: [[0, 0], [0.235, 0], [0.25, 0.02], [0.285, 0.22], [0.30, 0.42], [0.285, 0.62], [0.25, 0.82], [0.235, 0.84], [0.225, 0.80], [0, 0.80]],
    mangal: [[0, 0.02], [0.13, 0.03], [0.26, 0.10], [0.34, 0.20], [0.375, 0.30], [0.40, 0.31], [0.40, 0.345], [0.365, 0.35], [0.33, 0.24], [0.22, 0.15], [0, 0.12]],
  };
  const bol = {};
  const G = (ad, f) => (bol[ad] ??= f());
  function amfora(Y, m, r) {
    const c = [[0.62, 0.34, 0.20], [0.70, 0.45, 0.28], [0.55, 0.30, 0.19]][Math.floor(r() * 3)];
    Y.ekle('canak', G('amfora', () => S.torna(PROF.amfora, 20)), m, c);
    [1, -1].forEach(s => Y.ekle('canak', G('kulp' + s, () => S.boru([[0.05 * s, 0.80, 0], [0.125 * s, 0.80, 0], [0.145 * s, 0.70, 0], [0.12 * s, 0.60, 0]], 0.013, { adim: 9, seg: 6, yassi: [1, 1.4] })), m, c));
  }
  function fici(Y, m, r) {
    const g = G('fici', () => S.torna(PROF.fici, 26, { bicim: t => 1 + 0.007 * Math.cos(t * 13) })), k = 0.55 + r() * 0.2; Y.ekle('ahsap', g, m, gri(k), { uvx: r() * 4 });
    [[0.10, 0.268], [0.26, 0.291], [0.58, 0.291], [0.74, 0.268]].forEach(([y, R]) => Y.ekle('demir', G('cember' + y, () => S.torna([[R - 0.004, -0.022], [R + 0.006, -0.02], [R + 0.007, 0.02], [R - 0.004, 0.022]], 26)), carp(m, S.yer(0, y, 0)), gri(0.8)));
  }
  function sandik(Y, m, r, w = 0.6, h = 0.5, d = 0.5) {
    const k = 0.62 + r() * 0.25, n = 4; for (let i = 0; i < n; i++) [[0, 0, d / 2, 0], [0, 0, -d / 2, 0], [w / 2, 0, 0, PI / 2], [-w / 2, 0, 0, PI / 2]].forEach(([x, , z, ry]) => { const L = ry ? d : w; Y.ekle('ahsap', S.kutu(h / n - 0.006, L - 0.004, 0.025, 0.004), carp(m, S.yer(x, h * (i + 0.5) / n, z, 0, ry, PI / 2)), gri(k * (0.85 + r() * 0.3)), { uvx: r() * 3, uvy: r() * 3 }); });
    for (let i = 0; i < 4; i++) Y.ekle('ahsap', S.kutu(w / 4 - 0.006, d, 0.025, 0.004), carp(m, S.yer(-w / 2 + w * (i + 0.5) / 4, h, 0, PI / 2)), gri(k * (0.85 + r() * 0.3)), { uvx: r() * 3, uvy: r() * 3 });
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => Y.ekle('ahsap', S.kutu(0.06, h, 0.06, 0.006), carp(m, S.yer(a * (w / 2 - 0.01), h / 2, b * (d / 2 - 0.01))), gri(k * 0.8), { uvx: r() * 3 }));
  }
  function parmaklik(Y, m, k) {
    for (let i = 0; i < 7; i++) { const x = (-0.63 + i * 0.21) * k, h = 1.18 + Math.sqrt(Math.max(0, 0.75 * 0.75 - (x / k) ** 2)); Y.ekle('demir', S.torna([[0.02, 0], [0.02, h]], 7), carp(m, S.yer(x, 0, -0.32)), gri(0.75)); if (i % 2 === 1) Y.ekle('demir', G('boncuk', () => S.kure(0.036, 8, 6)), carp(m, S.yer(x, 0.95, -0.32)), gri(0.8)); }
    [0.35, 0.95, 1.5].forEach(y => { const w = 1.5 * k * (y > 1.18 ? Math.sqrt(1 - ((y - 1.18) / 0.75) ** 2) : 1); Y.ekle('demir', S.kutu(w, 0.055, 0.022, 0.005), carp(m, S.yer(0, y, -0.32)), gri(0.8)); });
  }
  function tahtaKapi(Y, m, k, r) {
    for (let i = 0; i < 6; i++) { const w = 1.5 * k / 6, x = -0.75 * k + w * (i + 0.5), u = Math.min(Math.abs(x - w / 2), Math.abs(x + w / 2)) / k, h = 1.18 + Math.sqrt(Math.max(0, 0.5625 - u * u)); Y.ekle('ahsap', S.kutu(w - 0.008, h, 0.07, 0.008), carp(m, S.yer(x, h / 2, -0.30)), gri(0.42 + r() * 0.16), { uvx: r() * 4, uvy: r() * 4 }); }
    [0.42, 1.12].forEach(y => { Y.ekle('demir', S.kutu(1.46 * k, 0.09, 0.018, 0.005), carp(m, S.yer(0, y, -0.256)), gri(0.8)); for (let i = 0; i < 6; i++) Y.ekle('demir', G('percin', () => S.kure([0.022, 0.022, 0.014], 8, 5)), carp(m, S.yer((-0.63 + i * 0.25) * k, y, -0.246)), gri(0.9)); });
    Y.ekle('demir', G('kapiHalka', () => S.halka(0.075, 0.011, 18, 6)), carp(m, S.yer(0.42 * k, 0.80, -0.235, PI / 2 - 0.12)), gri(0.9));
  }
  function mizrakRaf(Y, m, k, r) {
    for (let i = 0; i < 4; i++) { const x = (-0.4 + i * 0.26) * k, e = (r() - 0.5) * 0.08; const q = carp(m, S.yer(x, 0, -0.35, -0.20, 0, e)); Y.ekle('ahsap', S.torna([[0.017, 0], [0.016, 1.62]], 8), q, gri(0.6)); Y.ekle('demir', G('mizrakUc', () => S.torna([[0.019, 0], [0.022, 0.05], [0.016, 0.10], [0.034, 0.17], [0.022, 0.30], [0, 0.42]], 4, { keskin: 20 })), carp(q, S.yer(0, 1.60, 0, 0, 0.4, 0, [1, 1, 0.45])), gri(1.25)); }
    Y.ekle('ahsap', S.kutu(1.3 * k, 0.06, 0.07, 0.01), carp(m, S.yer(0, 0.95, -0.50)), gri(0.5));
    // yaslanmış yuvarlak kalkan
    const kq = carp(m, S.yer(0.25 * k, 0.40, -0.08, -0.32 + PI / 2, 0, 0)); Y.ekle('ahsap', G('rafKalkan', () => S.torna([[0, 0.04], [0.36, -0.02], [0.38, 0], [0.36, 0.01], [0.20, 0.055], [0, 0.075]], 28)), kq, [0.55, 0.13, 0.09]); Y.ekle('bronz', G('rafKenar', () => S.halka(0.375, 0.014, 28, 6)), kq); Y.ekle('bronz', G('rafGobek', () => S.torna([[0.12, 0.068], [0.11, 0.075], [0.08, 0.10], [0.05, 0.13], [0, 0.14]], 18)), kq);
  }
  function samanBalya(Y, m, r) { const g = S.boz(S.kutu(0.75, 0.42, 0.48, 0.06), 0.03, 6, { tohum: r() * 50 }); Y.ekle('saman', g, m, [1.35, 1.12, 0.55]); [-0.2, 0.2].forEach(x => Y.ekle('halat', S.boru([[x, 0.225, -0.25], [x, 0.225, 0.25], [x, -0.225, 0.25], [x, -0.225, -0.25]], 0.009, { kapali: true, adim: 16, seg: 5, tip: 'catmullrom' }), m, [0.5, 0.4, 0.25])); }

  // Duvardaki demir meşale (alev konumu döner)
  function mesale(Y, a, Rw, y) {
    const m = cevre(a, Rw - 0.17, y);
    Y.ekle('demir', S.boru([[0, -0.42, -0.02], [0, -0.40, 0.10], [0, -0.22, 0.20], [0, -0.06, 0.20]], 0.017, { adim: 10, seg: 6 }), m, gri(0.8));
    Y.ekle('demir', S.kutu(0.10, 0.34, 0.03, 0.008), carp(m, S.yer(0, -0.40, -0.01)), gri(0.8));
    Y.ekle('demir', G('mesaleCanak', () => S.torna([[0.02, -0.08], [0.07, -0.05], [0.115, 0.05], [0.125, 0.14], [0.112, 0.14], [0.10, 0.06], [0, 0.02]], 14)), carp(m, S.yer(0, 0, 0.20)), gri(0.85));
    Y.ekle('koru', G('mesaleKor', () => S.boz(S.kure([0.10, 0.045, 0.10], 12, 6), 0.02, 20)), carp(m, S.yer(0, 0.10, 0.20)), null, { golgesiz: true });
    const p = new T.Vector3(0, 0.13, 0.20).applyMatrix4(m); return p;
  }

  // ---------- Mermer sütun: yivli gövde, hafif karınlı, başlıklı; bazısı kırık ----------
  function yivliGovde(r0, r1, h, kirik, t) {
    const YIV = 20, seg = YIV * 4, boy = kirik ? 11 : 9, P = [], I = [], U = [];
    for (let i = 0; i <= boy; i++) {
      const v = i / boy; for (let j = 0; j <= seg; j++) {
        const a = j / seg * PI * 2, f = Math.abs(Math.sin(a * YIV / 2)), kar = r0 + (r1 - r0) * Math.pow(v, 1.35), y0 = v * h;
        let r = kar * (1 - 0.062 * Math.pow(f, 0.8)); if (v > 0.97 || v < 0.03) r = kar;
        let y = y0; if (kirik && i > boy - 3) { const n = S.fbm(Math.sin(a) * 1.7 + t, Math.cos(a) * 1.7, t * 3, 4) - 0.35; y = Math.min(y0, h - Math.max(0, n) * 1.5 - (i === boy ? 0 : 0.16 * (boy - i))); if (i === boy) r *= 0.93; }
        P.push(Math.sin(a) * r, y, Math.cos(a) * r); U.push(a * r0, y);
      }
    }
    for (let i = 0; i < boy; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const k0 = P.length / 3, son = boy * (seg + 1); let oy = 0; for (let j = 0; j < seg; j++) oy += P[(son + j) * 3 + 1] / seg; P.push(0, oy - (kirik ? 0.10 : 0), 0); U.push(0, 0);
    for (let j = 0; j < seg; j++) I.push(son + j, son + j + 1, k0);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    // birleşme yerindeki dikişi düzelt
    const n = g.attributes.normal; for (let i = 0; i <= boy; i++) { const a = i * (seg + 1), b = a + seg, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), L = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / L, y / L, z / L); n.setXYZ(b, x / L, y / L, z / L); }
    return S.yumusat(g, 48);
  }
  function sutun(Y, c, i, tohum) {
    const r = S.rastgele(tohum * 31 + i * 7 + 3), don = r() * 6, m = S.yer(c.x, 0, c.z, 0, don, 0), kirik = i % 4 === 1 || i % 4 === 2 && r() < 0.35, d = { dilim: 0 };
    // kaide: kare taş + iki kalın halka
    Y.ekle('mermer', S.kutu(1.62, 0.24, 1.62, 0.03, 0.02, i + 2), S.yer(c.x, 0.05, c.z, 0, don, 0), gri(0.86), d);
    Y.ekle('mermer', G('kaide', () => S.torna([[0.80, 0.14], [0.86, 0.16], [0.90, 0.225], [0.86, 0.29], [0.80, 0.31], [0.77, 0.33], [0.755, 0.37], [0.77, 0.41], [0.80, 0.42], [0.825, 0.46], [0.80, 0.50], [0.745, 0.52], [0.735, 0.55]], 44)), m, gri(0.95), d);
    const h = kirik ? 3.7 + r() * 0.5 : 3.15; Y.ekle('mermer', yivliGovde(0.73, 0.635, h, kirik, r() * 20), carp(m, S.yer(0, 0.54, 0)), gri(1), d);
    if (!kirik) {
      const y = 0.54 + h;
      Y.ekle('mermer', G('boyun', () => S.torna([[0.635, 0], [0.665, 0.02], [0.665, 0.05], [0.63, 0.07], [0.64, 0.12], [0.70, 0.20], [0.80, 0.27], [0.86, 0.30], [0.86, 0.33], [0, 0.33]], 44)), carp(m, S.yer(0, y, 0)), gri(0.97), d);
      // akantus yaprağı benzeri kabartmalar
      const yap = G('akant', () => S.egrit(S.uzat([[-0.10, 0], [-0.115, 0.08], [-0.085, 0.13], [-0.10, 0.18], [-0.06, 0.225], [0, 0.26], [0.06, 0.225], [0.10, 0.18], [0.085, 0.13], [0.115, 0.08], [0.10, 0]], 0.035, 0.010), (x, y2, z) => [x, y2, z + y2 * y2 * 1.9 - Math.abs(x) * 0.25], 45));
      for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; Y.ekle('mermer', yap, carp(m, S.yer(Math.sin(a) * 0.65, y + 0.06, Math.cos(a) * 0.65, 0, a, 0, 1)), gri(1.0), d); }
      Y.ekle('mermer', S.kutu(1.78, 0.20, 1.78, 0.03, 0.02, i + 9), S.yer(c.x, y + 0.42, c.z, 0, don, 0), gri(0.96), d);
      // üstünde bronz mangal
      const mb = carp(m, S.yer(0, y + 0.52, 0)); Y.ekle('bronz', G('mangalAyak', () => S.torna([[0.24, 0], [0.22, 0.04], [0.10, 0.10], [0.075, 0.18], [0.12, 0.25], [0.16, 0.28]], 24)), mb, null, d); Y.ekle('bronz', G('mangal', () => S.torna(PROF.mangal, 32).scale(1.45, 1.2, 1.45)), carp(mb, S.yer(0, 0.24, 0)), null, d);
      Y.ekle('koru', G('mangalKor', () => S.boz(S.kure([0.46, 0.13, 0.46], 20, 8), 0.05, 9)), carp(mb, S.yer(0, 0.50, 0)), null, { ...d, golgesiz: true });
      return { x: c.x, y: y + 1.15, z: c.z };
    }
    // kırık sütun: yere düşmüş parçalar (oyuncuyu engellemeyecek kadar küçük, dipte)
    for (let k = 0; k < 7; k++) { const a = r() * PI * 2, u = 0.93 + r() * 0.22, s = 0.05 + r() * 0.09; Y.ekle('mermer', S.boz(S.kutu(s * 2, s * 1.4, s * 1.7, s * 0.3), s * 0.35, 9, { tohum: k + i * 9 }), S.yer(c.x + Math.sin(a) * u, s * 0.5, c.z + Math.cos(a) * u, r(), r() * 6, r()), gri(0.9), d); }
    return null;
  }

  // ================= Arenayı kur =================
  function kur(R, sutunlar, o = {}) {
    malzemeler();
    const g = new T.Group(), Y = new Yigin(), r = S.rastgele(Math.round(R * 10)), Rw = R + 0.9;
    // göz sayısı: 4'e bölününce 2 kalmalı (kapı iki gözün yerine geçer, meşaleler eşit aralıklı kalır)
    let N = Math.round((PI * 2 * Rw / 3.4 - 2) / 4) * 4 + 2; const D = PI * 2 / N, hw = Rw * Math.tan(D / 2), kapiI = N / 2;
    const bilgi = { R, Rw, N, D, hw, mesaleler: [], mangallar: [], grup: g };

    // --- 1) Gözler, payeler, meşaleler ---
    for (let i = 0; i < N; i++) {
      if (i === kapiI || i === kapiI - 1) continue;
      const a = (i + 0.5) * D, m = cevre(a, Rw), { k } = gozEkle(Y, m, hw, r), t = Math.floor(r() * 100) % 7;
      if (t <= 1) parmaklik(Y, m, k);
      else if (t === 2) tahtaKapi(Y, m, k, r);
      else if (t === 3) { const n = 2 + (r() * 2 | 0); for (let j = 0; j < n; j++) amfora(Y, carp(m, S.yer((-0.42 + j * 0.42) * k, 0.02, -0.38 + r() * 0.12, 0.05 + r() * 0.05, r() * 6, (r() - 0.5) * 0.12, 0.92 + r() * 0.25)), r); }
      else if (t === 4) { fici(Y, carp(m, S.yer(-0.30 * k, 0, -0.36, 0, r() * 6)), r); if (r() < 0.7) fici(Y, carp(m, S.yer(0.32 * k, 0, -0.40, 0, r() * 6)), r); if (r() < 0.5) fici(Y, carp(m, S.yer(0.02, 0.84, -0.40, 0, r() * 6, 0, 0.9)), r); }
      else if (t === 5) mizrakRaf(Y, m, k, r);
      else { samanBalya(Y, carp(m, S.yer(-0.12 * k, 0.21, -0.40, 0, (r() - 0.5) * 0.3)), r); samanBalya(Y, carp(m, S.yer(0.1 * k, 0.62, -0.42, 0, (r() - 0.5) * 0.4)), r); sandik(Y, carp(m, S.yer(0.42 * k, 0, -0.18, 0, r())), r, 0.42, 0.36, 0.36); }
    }
    for (let i = 0; i < N; i++) {
      if (i === kapiI) continue;
      payeEkle(Y, i * D, Rw, r);
      if (i % 2 === 0) bilgi.mesaleler.push(mesale(Y, i * D, Rw, 1.92));
    }
    // --- 2) Korniş, korkuluk, ilk yürüyüş yolu ---
    const halka = (mal, prof, renk, seg = N * 3, uv) => { for (let s = 0; s < SEKTOR; s++) Y.ekle(mal, S.torna(prof, Math.ceil(seg / SEKTOR), { bas: s / SEKTOR * PI * 2, tur: PI * 2 / SEKTOR, uvR: Rw, keskin: 30 }), null, renk, { dilim: s, ...(uv || {}) }); };
    // iç yüzler merkeze baktığı için profil yukarıdan aşağı yürünür
    halka('tas', [[Rw + 0.42, 3.62], [Rw + 0.02, 3.62], [Rw, 3.60], [Rw, 3.10], [Rw - 0.02, 3.08], [Rw - 0.27, 3.08], [Rw - 0.29, 3.06], [Rw - 0.29, 2.98], [Rw - 0.26, 2.94], [Rw - 0.20, 2.92], [Rw - 0.17, 2.86], [Rw - 0.10, 2.83], [Rw - 0.09, 2.78], [Rw + 0.02, 2.76]], gri(1.02));
    // korkuluğun üstü tek tek taş
    { const n = Math.round(PI * 2 * Rw / 1.5); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * PI * 2; if (Math.abs(a - PI) < 3.4 / Rw) continue; Y.ekle('tas', S.kutu(PI * 2 * (Rw + 0.05) / n - 0.012, 0.13, 0.46, 0.022, 0.012, i), cevre(a, Rw + 0.19, 3.67), gri(0.96 + r() * 0.1), { uvx: r() * 4, uvy: r() * 4 }); } }
    halka('tas', [[Rw + 0.42, 3.62], [Rw + 0.42, BAS_Y], [R + 1.6 + EN, BAS_Y]].reverse(), gri(0.9));

    // --- 3) Oturma sıraları (gerçek taş bloklar) ve merdivenler ---
    const yol = Math.max(6, Math.round(N / 5)), yolA = i => (i + 0.5) / yol * PI * 2, yolYari = 0.62;
    const yoldaMi = (a, R1) => { const f = ((a / (PI * 2) * yol) % 1 + 1) % 1; return Math.abs(f - 0.5) / yol * PI * 2 * R1 < yolYari; };
    for (let k = 1; k <= SIRA; k++) {
      const r0 = R + 1.6 + k * EN, y = BAS_Y + k * YUK;
      halka('tas', [[r0 - 0.36, y - YUK - 0.04], [r0 - 0.36, y - YUK + 0.24], [r0 - 0.02, y - YUK + 0.24], [r0 - 0.02, y - 0.02], [r0 + EN + 0.05, y - 0.02]].reverse(), gri(0.72));
      const cev = PI * 2 * r0, n = Math.round(cev / 1.25);
      for (let i = 0; i < n; i++) {
        const a = (i + 0.5 + (k % 2) * 0.5) / n * PI * 2; if (yoldaMi(a, r0)) continue; const L = cev / n - 0.014, p = 0.90 + r() * 0.17;
        Y.ekle('tas', S.kutu(L, 0.42, 0.60, 0.028, 0.016, i * 13 + k), cevre(a, r0 + 0.27, y - 0.21 + (r() - 0.5) * 0.012, (r() - 0.5) * 0.006), gri(p), { uvx: r() * 6, uvy: r() * 6 });
        Y.ekle('tas', S.kutu(L, 0.27, 0.36, 0.026, 0.014, i * 7 + k * 3), cevre(a, r0 - 0.20, y - YUK + 0.135, 0), gri(p * 0.95), { uvx: r() * 6, uvy: r() * 6 });
      }
      for (let i = 0; i < yol; i++) for (let b = 0; b < 3; b++) { const h = YUK / 3 * (b + 1), rr = r0 - 0.36 + b * 0.24; Y.ekle('tas', S.kutu(yolYari * 2 - 0.02, h, 0.30 + (b === 2 ? EN - 0.72 : 0), 0.02, 0.012, i + b * 5 + k), cevre(yolA(i), rr + 0.12 + (b === 2 ? (EN - 0.72) / 2 : 0), y - YUK + h / 2), gri(0.98 + r() * 0.1), { uvx: r() * 6 }); }
    }
    bilgi.yoldaMi = yoldaMi; bilgi.sira = k => ({ r: R + 1.6 + k * EN, y: BAS_Y + k * YUK });

    // --- 4) Üst galeri: tuğla kemerli arka duvar, önde sütun dizisi, kiriş ---
    const Rg = R + 1.6 + (SIRA + 1) * EN, Yg = BAS_Y + SIRA * YUK, NG = N, DG = PI * 2 / NG, hG = 3.5;
    halka('blok', [[Rg, Yg - 0.1], [Rg, Yg + 0.95], [Rg + 0.02, Yg + 0.97], [Rg + 0.40, Yg + 0.97], [Rg + 0.42, Yg + 0.95], [Rg + 0.42, Yg + 0.35], [Rg + 3.0, Yg + 0.35]].reverse(), gri(1), N * 2);
    { // arka duvar: her gözde kemerli açıklık
      const Rb = Rg + 2.9, hb = Rb * Math.tan(DG / 2), acik = kemerCizgi(0.72, 1.55, 0.35, 10), yuz = duzYuz([[-hb, 0], ...acik.map(p => [p[0], Math.max(p[1], 0.35)]).slice(0, 1).concat([]), [-hb, 0]].slice(0, 1).concat([[hb, 0], [hb, hG + 0.2], [-hb, hG + 0.2]]), [acik.slice()]);
      for (let i = 0; i < NG; i++) { const m = cevre((i + 0.5) * DG, Rb, Yg + 0.35); Y.ekle('tugla', yuz, m, gri(0.85), { uvf: (x, y) => [x + i * 1.3, y] }); Y.ekle('tugla', serit([...acik, acik[0]], 0, -0.6, 1, 0.8, 0.5, 1), m); }
      const kol = S.torna([[0.24, 0], [0.24, 0.07], [0.215, 0.10], [0.225, 0.15], [0.19, 0.18], [0.178, 0.9], [0.160, 2.28], [0.185, 2.30], [0.185, 2.33], [0.165, 2.36], [0.25, 2.52], [0.25, 2.56]], 12), bas = S.kutu(0.62, 0.12, 0.62, 0.02);
      for (let i = 0; i < NG; i++) { const m = cevre(i * DG, Rg + 0.22, Yg + 0.97); Y.ekle('mermer', kol, m, gri(0.95 + r() * 0.08), { uvx: r() * 4 }); Y.ekle('mermer', bas, carp(m, S.yer(0, 2.62, 0)), gri(0.95)); }
      // kiriş + saçak + teras
      const y1 = Yg + 0.97 + 2.68;
      halka('blok', [[Rg + 0.46, y1], [Rg - 0.02, y1], [Rg - 0.03, y1 + 0.22], [Rg - 0.07, y1 + 0.24], [Rg - 0.07, y1 + 0.44], [Rg - 0.13, y1 + 0.48], [Rg - 0.24, y1 + 0.58], [Rg - 0.27, y1 + 0.60], [Rg - 0.27, y1 + 0.72], [Rg - 0.24, y1 + 0.74], [Rg + 3.5, y1 + 0.78]].reverse(), gri(1.02), N * 2);
      halka('blok', [[Rg + 0.46, y1 + 0.02], [Rg + 2.95, y1 + 0.02]], gri(0.35), N);
      bilgi.ustY = y1 + 0.76; bilgi.ustR = Rg; bilgi.disR = Rg + 3.5;
      // dış cephe
      halka('blok', [[Rg + 3.5, -0.6], [Rg + 3.5, 4.0], [Rg + 3.66, 4.05], [Rg + 3.66, 4.35], [Rg + 3.5, 4.4], [Rg + 3.5, 8.4], [Rg + 3.66, 8.45], [Rg + 3.66, 8.75], [Rg + 3.5, 8.8], [Rg + 3.5, y1 + 0.78]], gri(0.95), N * 2);
    }

    // --- 5) Kapı ve üstündeki loca ---
    kapiKur(Y, g, bilgi, r);

    // --- 6) Sütunlar ---
    sutunlar.forEach((c, i) => { const p = sutun(Y, c, i, Math.round(R * 10)); if (p) bilgi.mangallar.push(p); });
    // --- 7) Duvar dibi eşyaları ---
    for (let i = 0; i < N; i++) {
      if (i === kapiI || i === kapiI - 1 || i % 2 === 0) continue; const s = r(), a = i * D, m = cevre(a, Rw - 0.42);
      if (s < 0.22) { amfora(Y, carp(m, S.yer(-0.10, 0.0, 0, 0, r() * 6, 0, 0.8)), r); amfora(Y, carp(m, S.yer(0.18, 0.0, 0.04, 0.03, r() * 6, 0, 0.65)), r); }
      else if (s < 0.36) sandik(Y, carp(m, S.yer(0, 0, 0.02, 0, (r() - 0.5) * 0.3)), r, 0.46, 0.34, 0.34);
      else if (s < 0.46) fici(Y, carp(m, S.yer(0, 0, 0, 0, r() * 6, 0, 0.78)), r);
    }
    Y.bitir(g, M);

    // --- 8) Bezler: sancaklar ve güneşlikler ---
    bezler(g, bilgi, r, o.renkler);
    // --- 9) Zemin ---
    g.add(zemin(R)); g.add(disZemin(bilgi.disR));
    bilgi.kapi = g.userData.kapi; g.userData.bilgi = bilgi;
    return bilgi;
  }

  // ---------- Büyük kapı, tünel, ZARENA yazısı, imparator locası ----------
  const HARF = {
    Z: [[[0, 0.86], [0, 1], [0.70, 1], [0.70, 0.88], [0.20, 0.14], [0.72, 0.14], [0.72, 0], [0, 0], [0, 0.12], [0.50, 0.86]]],
    A: [[[0, 0], [0.30, 1], [0.48, 1], [0.78, 0], [0.61, 0], [0.545, 0.24], [0.235, 0.24], [0.17, 0]], [[0.275, 0.37], [0.505, 0.37], [0.39, 0.80]]],
    R: [[[0, 0], [0, 1], [0.42, 1], [0.58, 0.96], [0.68, 0.85], [0.70, 0.72], [0.66, 0.57], [0.55, 0.47], [0.74, 0], [0.56, 0], [0.39, 0.43], [0.16, 0.43], [0.16, 0]], [[0.16, 0.56], [0.39, 0.56], [0.50, 0.61], [0.535, 0.72], [0.50, 0.82], [0.39, 0.87], [0.16, 0.87]]],
    E: [[[0, 0], [0, 1], [0.62, 1], [0.62, 0.87], [0.16, 0.87], [0.16, 0.57], [0.55, 0.57], [0.55, 0.44], [0.16, 0.44], [0.16, 0.13], [0.64, 0.13], [0.64, 0]]],
    N: [[[0, 0], [0, 1], [0.19, 1], [0.60, 0.29], [0.60, 1], [0.76, 1], [0.76, 0], [0.58, 0], [0.16, 0.73], [0.16, 0]]],
  };
  function kapiKur(Y, g, B, r) {
    const { Rw, D } = B, m = cevre(PI, Rw), W = Rw * Math.tan(D) + 0.12, ri = 1.62, y0 = 1.45, H = 4.55;      // kapı bloğu duvardan biraz öne taşar
    const ic = kemerCizgi(ri, y0, 0, 20), z0 = 0.30;
    Y.ekle('blok', duzYuz([[-W, 0], ...ic, [W, 0], [W, H], [-W, H]], null, z0), m, gri(1.02), { uvf: (x, y) => [x, y] });
    [-1, 1].forEach(s => Y.ekle('blok', S.kutu(0.6, H, 1.2, 0.02), carp(m, S.yer(s * (W - 0.29), H / 2, z0 - 0.62)), gri(1)));
    // büyük kemer taşları (tek tek)
    const n = 15; for (let i = 0; i < n; i++) { const a = PI * (i + 0.5) / n, orta = i === (n - 1) / 2, L = orta ? 0.72 : 0.54; Y.ekle('tas', S.egrit(S.kutu(2 * (ri + L / 2) * Math.tan(PI / n / 2) - 0.012, L, 0.34, 0.02, 0.01, i), (x, y, z) => [x * (1 + y * 0.42), y, z], 20), carp(m, S.yer(Math.cos(a) * (ri + L / 2), y0 + Math.sin(a) * (ri + L / 2), z0 + (orta ? 0.10 : 0.03), 0, 0, a - PI / 2)), gri(0.95 + r() * 0.14), { uvx: r() * 5, uvy: r() * 5 }); }
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) Y.ekle('tas', S.kutu(0.52, 0.47, 0.34, 0.02, 0.012, j + 5), carp(m, S.yer(s * (ri + 0.26), 0.24 + j * 0.483, z0 + 0.03)), gri(0.95 + r() * 0.12), { uvx: r() * 5, uvy: r() * 5 });
    // tünel
    Y.ekle('blok', serit(ic, z0, -4.6, 1, 0.9, 0.05, 6), m); Y.ekle('blok', duzYuz(ic, null, -4.6), m, gri(0.02));
    // kapının iki yanında yarım sütunlar
    const kol = S.torna([[0.30, 0], [0.30, 0.10], [0.27, 0.14], [0.285, 0.20], [0.235, 0.25], [0.22, 1.6], [0.195, 3.28], [0.225, 3.31], [0.225, 3.36], [0.20, 3.40], [0.31, 3.62], [0.31, 3.68]], 26);
    [-1, 1].forEach(s => { Y.ekle('mermer', S.kutu(0.74, 0.42, 0.62, 0.03), carp(m, S.yer(s * 2.72, 0.21, z0 + 0.24)), gri(0.95)); Y.ekle('mermer', kol, carp(m, S.yer(s * 2.72, 0.42, z0 + 0.24)), gri(1)); });
    // saçak ve yazı
    Y.ekle('mermer', S.kutu(2 * W + 0.1, 0.42, 0.62, 0.02), carp(m, S.yer(0, 4.34, z0 + 0.16)), gri(0.98)); Y.ekle('mermer', S.kutu(2 * W + 0.4, 0.16, 0.86, 0.03), carp(m, S.yer(0, 4.62, z0 + 0.24)), gri(0.98)); Y.ekle('mermer', S.kutu(2 * W + 0.24, 0.08, 0.72, 0.02), carp(m, S.yer(0, 4.50, z0 + 0.2)), gri(0.9));
    { let x = 0; const parca = 'ZARENA'.split('').map(h => { const d = HARF[h], w = Math.max(...d[0].map(p => p[0])); const v = [h, x, w]; x += w + 0.24; return v; }), top = x - 0.24, o = 0.36;
      parca.forEach(([h, x0]) => Y.ekle('bronz', S.uzat(HARF[h][0].map(p => [p[0] * o, p[1] * o]), 0.05, 0.008, { delik: HARF[h][1] ? [HARF[h][1].map(p => [p[0] * o, p[1] * o])] : [], keskin: 20 }), carp(m, S.yer((x0 - top / 2) * o, 4.16, z0 + 0.49)), [1.15, 1.05, 0.9])); }
    // inip kalkan demirli ahşap parmaklık (yarışma başlarken yükselir)
    const ky = new Yigin(), d0 = { dilim: 0 };
    for (let i = 0; i < 9; i++) { const x = -1.44 + i * 0.36, h = y0 + Math.sqrt(Math.max(0, ri * ri - x * x)); ky.ekle('ahsap', S.kutu(0.13, h, 0.10, 0.012, 0.006, i), S.yer(x, h / 2 + 0.08, 0), gri(0.42 + r() * 0.12), { ...d0, uvx: r() * 4 }); ky.ekle('demir', S.torna([[0.075, 0.12], [0.06, 0], [0, -0.14]].reverse().map(p => [p[0], p[1] + 0.02]), 4, { bas: PI / 4 }), S.yer(x, 0.02, 0), gri(0.8), d0); }
    for (let j = 0; j < 6; j++) { const y = 0.45 + j * 0.45, w = y > y0 ? 2 * Math.sqrt(Math.max(0.05, ri * ri - (y - y0) ** 2)) : 2 * ri; ky.ekle('ahsap', S.kutu(w - 0.05, 0.11, 0.09, 0.012, 0.006, j), S.yer(0, y, 0.07), gri(0.44 + r() * 0.1), { ...d0, uvf: (x, y2) => [y2 + j, x] }); for (let i = 0; i < 9; i++) { const x = -1.44 + i * 0.36; if (Math.abs(x) < w / 2 - 0.06) ky.ekle('demir', G('percin2', () => S.kure([0.032, 0.032, 0.022], 8, 5)), S.yer(x, y, 0.118), gri(0.9), d0); } }
    const kg = new T.Group(); ky.bitir(kg, M); kg.children.forEach(x => { x.matrixAutoUpdate = true; }); const km = carp(m, S.yer(0, 0, -0.35)); km.decompose(kg.position, kg.quaternion, kg.scale); kg.name = 'kapi'; kg.userData.y0 = 0; g.add(kg); g.userData.kapi = kg;

    // İmparator locası
    const lz = -0.6, ly = 4.70, Lm = carp(m, S.yer(0, ly, lz));
    Y.ekle('mermer', S.kutu(2 * W + 0.1, 0.10, 3.4, 0.02), carp(Lm, S.yer(0, 0.05, -0.9)), gri(0.95));
    Y.ekle('blok', S.kutu(2 * W - 0.2, ly - BAS_Y + 0.2, 3.2, 0.02), carp(m, S.yer(0, (ly + BAS_Y) / 2 - 0.1, lz - 1.35)), gri(0.9));
    const bal = G('korkulukBabasi', () => S.torna([[0.07, 0], [0.07, 0.04], [0.045, 0.07], [0.055, 0.12], [0.075, 0.20], [0.055, 0.30], [0.035, 0.38], [0.05, 0.42], [0.065, 0.46], [0.065, 0.50]], 12));
    for (let i = 0; i <= 22; i++) { const x = -W + 0.25 + (2 * W - 0.5) * i / 22; if (i % 11 === 0) { Y.ekle('mermer', S.kutu(0.30, 0.66, 0.30, 0.02), carp(Lm, S.yer(x, 0.43, 0.62)), gri(1)); continue; } Y.ekle('mermer', bal, carp(Lm, S.yer(x, 0.10, 0.62)), gri(1)); }
    Y.ekle('mermer', S.kutu(2 * W - 0.2, 0.12, 0.28, 0.025), carp(Lm, S.yer(0, 0.66, 0.62)), gri(1));
    const lk = S.torna([[0.19, 0], [0.19, 0.07], [0.165, 0.10], [0.175, 0.14], [0.145, 0.17], [0.135, 1.2], [0.118, 2.36], [0.14, 2.38], [0.14, 2.42], [0.125, 2.45], [0.21, 2.60], [0.21, 2.64]], 18);
    [[-1, 0.45], [1, 0.45], [-1, -2.2], [1, -2.2]].forEach(([s, z]) => { Y.ekle('mermer', lk, carp(Lm, S.yer(s * (W - 0.42), 0.10, z)), [1.04, 1.0, 0.96]); Y.ekle('bronz', S.kutu(0.46, 0.10, 0.46, 0.02), carp(Lm, S.yer(s * (W - 0.42), 2.79, z))); });
    [0.45, -2.2].forEach(z => Y.ekle('ahsap', S.kutu(0.16, 2 * W - 0.3, 0.18, 0.02), carp(Lm, S.yer(0, 2.93, z, 0, 0, PI / 2)), [0.62, 0.42, 0.3]));
    // taht
    const tm = carp(Lm, S.yer(0, 0.10, -0.75)); Y.ekle('mermer', S.kutu(2.2, 0.16, 1.5, 0.03), carp(tm, S.yer(0, 0.08, 0)), gri(1)); Y.ekle('mermer', S.kutu(0.86, 0.42, 0.72, 0.03), carp(tm, S.yer(0, 0.37, -0.12)), gri(1));
    Y.ekle('mermer', S.uzat([[-0.46, 0], [-0.46, 1.05], [-0.38, 1.22], [-0.20, 1.30], [0, 1.42], [0.20, 1.30], [0.38, 1.22], [0.46, 1.05], [0.46, 0]], 0.14, 0.02), carp(tm, S.yer(0, 0.42, -0.50)), gri(1)); [-1, 1].forEach(s => { Y.ekle('mermer', S.kutu(0.14, 0.30, 0.66, 0.03), carp(tm, S.yer(s * 0.42, 0.72, -0.12)), gri(1)); Y.ekle('bronz', G('tahtTop', () => S.kure(0.085, 14, 10)), carp(tm, S.yer(s * 0.42, 0.93, 0.18))); });
    B.loca = { m: Lm, W, taht: tm }; B.kapiM = m;
  }

  // ---------- Bezler ----------
  function bezYuzey(nx, ny, f) {       // f(u,v) → [x,y,z, ağırlık]
    const P = [], U = [], W = [], C = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, p = f(u, v); P.push(p[0], p[1], p[2]); W.push(p[3] ?? 1); U.push(p[4] ?? u, p[5] ?? v); const k = p[6] ?? 1; C.push(k, k, k); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('zAgirlik', new T.Float32BufferAttribute(W, 1)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  // Sancak deseni: altın bordür + zar amblemi (uv metre: x -0.45..0.45, y 0..2)
  const SANCAK = /* glsl */`{ vec2 zq = vMapUv * ZB; float zc = 0.0; zc = max( zc, smoothstep( 0.012, 0.0, abs( abs( zq.x ) - 0.355 ) - 0.012 ) ); zc = max( zc, smoothstep( 0.012, 0.0, abs( zq.y - 1.90 ) - 0.014 ) * step( abs( zq.x ), 0.37 ) );
		vec2 zp = zq - vec2( 0.0, 1.18 ); float zcs = 0.7071; vec2 zr = mat2( zcs, - zcs, zcs, zcs ) * zp; float zk = max( abs( zr.x ), abs( zr.y ) ) - 0.17; zc = max( zc, smoothstep( 0.010, 0.0, abs( zk ) - 0.014 ) );
		float zn = min( length( zr ), min( length( abs( zr ) - vec2( 0.095 ) ), 9.0 ) ); zc = max( zc, smoothstep( 0.036, 0.028, zn ) ); zc = max( zc, smoothstep( 0.012, 0.0, abs( length( zp ) - 0.31 ) - 0.010 ) );
		diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.62, 0.40, 0.10 ) * ( 0.6 + 0.6 * zRenkT.g ), zc ); }`;
  function sancakMat(renk, no) { return Doku.ortak('kumas', { renk, cift: true, kose: true, ruzgar: 0.075, gecir: 0.5, olcek: 1, normal: 1.2, boya: SANCAK.replace(/ZB/g, '0.16').replace(/\n/g, ' '), anahtar: 'sancak' }); }
  function bezler(g, B, r) {
    const { Rw, N, D, hw } = B, kapiI = N / 2, renk = [0x8e1b16, 0x8e1b16, 0x1d3a6e, 0x8e1b16];
    // duvardaki sancaklar (meşalesiz payelerin bir kısmında)
    const sg = bezYuzey(8, 14, (u, v) => { const x = (u - 0.5) * 0.9, y = -v * 2.0, uc = v > 0.86 ? Math.abs(x) * 0 : 0, kiv = Math.sin(u * PI * 3 + v * 1.5) * 0.028 * (0.3 + v); return [x, y - (v === 1 ? 0.18 * (1 - Math.abs(x) / 0.45) : 0) + uc, kiv, v * v, x, 2 - v * 2, 0.92 + kiv * 3]; });
    const yer = []; for (let i = 1; i < N; i += 2) if (i !== kapiI && (((i - 1) / 2) % 2 === 0 || Math.abs(i - kapiI) === 2)) yer.push(i);
    const gr = new Map(); yer.forEach((i, k) => { const c = renk[k % renk.length], l = gr.get(c) || []; l.push(i); gr.set(c, l); });
    gr.forEach((l, c) => { const m = new T.InstancedMesh(sg, sancakMat(c), l.length); l.forEach((i, k) => m.setMatrixAt(k, cevre(i * D, Rw - 0.40, 2.62))); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = 'sancak'; g.add(m); });
    const cy = new Yigin(); yer.forEach(i => { const m = cevre(i * D, Rw - 0.40, 2.64); cy.ekle('ahsap', S.torna([[0.018, -0.52], [0.018, 0.52]], 8), carp(m, S.yer(0, 0, 0, 0, 0, PI / 2)), gri(0.5)); [-1, 1].forEach(s => cy.ekle('bronz', G('topuz', () => S.kure(0.034, 10, 8)), carp(m, S.yer(s * 0.53, 0, 0)))); [-0.3, 0.3].forEach(x => cy.ekle('demir', S.boru([[x, 0, 0], [x, 0.05, -0.10], [x, 0.05, -0.22]], 0.012, { adim: 5, seg: 5 }), m)); });

    // Güneşlikler: direkten iç halata gerilmiş, ortası sarkan bezler
    const { ustY, ustR } = B, ri = B.R + 5.2, yi = ustY - 2.5, ro = ustR + 1.4, yo = ustY + 2.3, bezR = [0xe6d9bd, 0xb0402a, 0xe6d9bd, 0xcf9a4a], dm = new Map();
    for (let i = 0; i < N; i += 2) {
      if (Math.abs(i - kapiI) <= 1) continue;
      const a0 = (i + 0.06) * D, a1 = (i + 0.94) * D, fz = r() * 6, c = bezR[(i / 2) % bezR.length];
      const geo = bezYuzey(9, 12, (u, v) => { const a = a0 + (a1 - a0) * u, rr = ro + (ri - ro) * v, sark = Math.sin(v * PI) * (0.55 + 0.75 * Math.sin(u * PI)) + Math.sin(u * PI) * 0.35 * v; const kiv = Math.sin(v * 16 + u * 5 + fz) * 0.045 * Math.sin(v * PI) + Math.sin(u * 14 + fz) * 0.03; return [Math.sin(a) * rr, yo + (yi - yo) * v - sark + kiv, Math.cos(a) * rr, Math.sin(v * PI) * 0.7 + Math.sin(u * PI) * v * 0.9, u * D * rr, v * (ro - ri), 1]; });
      const l = dm.get(c) || new S.Yapi({ agirlik: true }); l.ekle(geo, null, null, { agirlik: null }); // ağırlık kopyala
      const w = geo.attributes.zAgirlik; for (let k = 0; k < w.count; k++) l.W[l.W.length - w.count + k] = w.getX(k); dm.set(c, l);
      // direkler ve halatlar
      [a0, a1].forEach(a => { const e = [Math.sin(a) * ro, yo, Math.cos(a) * ro], b = [Math.sin(a) * ri, yi, Math.cos(a) * ri], or = (e[1] + b[1]) / 2 - 0.55; cy.ekle('ahsap', S.torna([[0.075, -2.4], [0.06, 0.25], [0.045, 0.32], [0, 0.34]], 9), S.yer(...e), gri(0.55)); cy.ekle('halat', S.boru([e, [(e[0] + b[0]) / 2, or, (e[2] + b[2]) / 2], b], 0.02, { adim: 10, seg: 5 }), S.yer(0, 0, 0), [0.62, 0.52, 0.36], { dilim: Math.floor(((a / (PI * 2)) % 1) * SEKTOR) }); });
      { const P = []; for (let k = 0; k <= 5; k++) { const a = a0 + (a1 - a0) * k / 5; P.push([Math.sin(a) * ri, yi - Math.sin(k / 5 * PI) * 0.36, Math.cos(a) * ri]); } cy.ekle('halat', S.boru(P, 0.024, { adim: 10, seg: 5 }), null, [0.62, 0.52, 0.36], { dilim: Math.floor(((a0 / (PI * 2)) % 1) * SEKTOR) }); }
    }
    dm.forEach((l, c) => { const m = l.mesh(bez(c, { ruzgar: 0.22, gecir: 0.62, olcek: 5 })); m.name = 'guneslik'; g.add(m); });
    // Loca örtüsü
    { const { m, W } = B.loca, w = W - 0.2, Lg = bezYuzey(16, 10, (u, v) => { const x = (u - 0.5) * 2 * w; return [x, 3.05 - Math.sin(v * PI) * 0.28 - Math.sin(u * PI * 4) * 0.02, 0.55 - v * 2.85, Math.sin(v * PI) * 0.8, x, v * 2.85]; }); Lg.applyMatrix4(m); const a = new T.Mesh(Lg, bez(0x5a1636, { ruzgar: 0.05, gecir: 0.4, olcek: 4 })); a.castShadow = a.receiveShadow = true; g.add(a);
      const Sg = bezYuzey(48, 5, (u, v) => { const x = (u - 0.5) * 2 * w, d = Math.abs(Math.sin(u * PI * 7)); return [x, 3.05 - v * (0.30 + 0.20 * d), 0.56 + Math.sin(u * 60) * 0.018 * v, v * 0.7, x, v * 0.5, 0.9 + 0.1 * d]; }); Sg.applyMatrix4(m); const b = new T.Mesh(Sg, bez(0x7a1d2e, { ruzgar: 0.03, gecir: 0.4, olcek: 4 })); b.castShadow = true; g.add(b);
      [-1, 1].forEach(s => { const Pg = bezYuzey(10, 10, (u, v) => { const k = 0.42 - 0.26 * Math.sin(Math.min(1, v * 1.5) * PI) * 0.8; return [s * (w - 0.10 - u * k), 2.95 - v * 2.7, 0.42 + Math.sin(u * 22) * 0.05, v * 0.5, u * 0.8, v * 2.7, 0.85 + 0.15 * Math.sin(u * 22)]; }); Pg.applyMatrix4(m); const p = new T.Mesh(Pg, bez(0x7a1d2e, { ruzgar: 0.03, gecir: 0.4, olcek: 4 })); p.castShadow = true; g.add(p); }); }
    cy.bitir(g, M);
  }

  // ---------- Kum zemin: hafif dalgalı, duvar dibinde birikmiş ----------
  const ZEMIN_KOD = /* glsl */`{
		vec2 zxz = zdp.xz; float zrr = length( zxz );
		vec4 zb1 = texture2D( zGurultu, zxz * 0.021 ), zb2 = texture2D( zGurultu, zxz * 0.11 + 0.3 );
		// aynı dokunun döndürülmüş ikinci kopyası: tekrar eden desen kaybolur
		vec2 zu2 = mat2( 0.31, 0.95, -0.95, 0.31 ) * vMapUv * 0.71 + 0.37; vec4 zk2 = texture2D( map, zu2 ), zn2 = texture2D( normalMap, zu2 ); float zkar = smoothstep( 0.38, 0.62, zb2.r + ( zRenkT.g - zk2.g ) * 0.8 );
		diffuseColor.rgb = mix( diffuseColor.rgb, diffuse * zk2.rgb, zkar ); zOyuk = mix( zOyuk, zn2.b, zkar );
		{ vec3 zmn; zmn.xy = zn2.xy * 2.0 - 1.0; zmn.xy = zmn.xy * mat2( 0.31, 0.95, -0.95, 0.31 ); zmn.z = 0.9; normal = normalize( mix( normal, normalize( tbn * zmn ), zkar ) ); }
		diffuseColor.rgb *= 0.80 + 0.42 * zb1.r; diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.80, 0.74, 0.68 ), smoothstep( 0.52, 0.72, zb1.g ) * 0.55 );
		diffuseColor.rgb *= 1.0 - 0.22 * smoothstep( zArenaR - 1.2, zArenaR + 0.9, zrr );
		// izler: ayak izi / çukur (r: yükseklik, g: yanık, b: ıslak)
		#ifdef ZIZ
		{ vec2 ziu = zxz / ( 2.0 * zArenaR + 4.0 ) + 0.5; vec4 zi = texture2D( zIz, ziu ); vec2 zpx = vec2( 1.0 / float( textureSize( zIz, 0 ).x ), 0.0 ); float zuz = 1.0 - smoothstep( 9.0, 24.0, length( vViewPosition ) ); float zhx = texture2D( zIz, ziu + zpx.xy ).r - texture2D( zIz, ziu - zpx.xy ).r, zhy = texture2D( zIz, ziu + zpx.yx ).r - texture2D( zIz, ziu - zpx.yx ).r;
		  vec3 zno = normalize( vec3( - zhx * 3.2 * zuz, 1.0, - zhy * 3.2 * zuz ) ); normal = normalize( normal + ( viewMatrix * vec4( zno - vec3( 0.0, 1.0, 0.0 ), 0.0 ) ).xyz );
		  float zcu = clamp( ( 0.5 - zi.r ) * 2.0, 0.0, 1.0 ); diffuseColor.rgb *= 1.0 - 0.30 * zcu; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.018, 0.014, 0.011 ), zi.g * 0.92 ); diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.44, 0.38, 0.33 ), zi.b ); roughnessFactor = mix( roughnessFactor, 0.45, zi.b * 0.8 ); }
		#endif
		// daralan alanın dışı: kavrulmuş, korlu kum
		if ( zAlan.x > 0.0 && zrr > zAlan.x - 0.6 ) { float zy = smoothstep( zAlan.x - 0.45, zAlan.x + 0.5, zrr + ( zb2.b - 0.5 ) * 0.9 ); float zcat = smoothstep( 0.60, 0.86, texture2D( zGurultu, zxz * 0.33 ).a );
		  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.022, 0.017, 0.014 ), zy * 0.94 ); zKorlu = vec3( 3.4, 0.62, 0.08 ) * zy * zcat * ( 0.55 + 0.45 * sin( zZaman * 2.1 + zb2.g * 22.0 ) ) * zAlan.y; }
	}`.replace(/\/\/[^\n]*/g, '');
  const alanU = { value: new T.Vector2(0, 1) };
  let kumMat = null;
  function kumMalzeme() {
    if (kumMat) return kumMat;
    kumMat = Doku.mat('kum', { kir: 0.001, anahtar: 'zemin', u: { zAlan: alanU }, normal: 1.0, ekDerle(sh) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 zAlan; uniform float zArenaR; uniform sampler2D zIz; vec3 zKorlu = vec3( 0.0 );')
        .replace('#include <lights_physical_fragment>', ZEMIN_KOD + '\n#include <lights_physical_fragment>')
        .replace('#include <opaque_fragment>', 'outgoingLight += zKorlu;\n#include <opaque_fragment>');
    } });
    kumMat.defines = { ...(kumMat.defines || {}), ZIZ: 1 }; kumMat.userData.paylasimli = true; return kumMat;
  }
  const yukseklik = (x, z, R) => { const d = Math.hypot(x, z), k = Math.max(0, Math.min(1, (d - (R - 0.3)) / 1.2)); return (S.fbm(x * 0.35 + 5, 0, z * 0.35, 3) - 0.5) * 0.05 * Math.min(1, Math.max(0, (R - d) / 2 + 0.3)) + k * k * (0.16 + 0.22 * (S.gurultu(x * 0.7, 3, z * 0.7) - 0.3)); };
  function zemin(R) {
    const RR = R + 1.75, hal = 46, seg = 128, P = [], U = [], I = [], N = [];
    for (let i = 0; i <= hal; i++) { const t = i / hal, d = RR * Math.pow(t, 0.9); for (let j = 0; j <= seg; j++) { const a = j / seg * PI * 2, x = Math.sin(a) * d, z = Math.cos(a) * d; P.push(x, yukseklik(x, z, R), z); U.push(x, -z); const e = 0.12, h = yukseklik(x, z, R), nx = (h - yukseklik(x + e, z, R)) / e, nz = (h - yukseklik(x, z + e, R)) / e, L = Math.hypot(nx, 1, nz); N.push(nx / L, 1 / L, nz / L); } }
    for (let i = 0; i < hal; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const m = new T.Mesh(S.geoYap(P, N, U, I), kumMalzeme()); m.receiveShadow = true; m.name = 'kum'; return m;
  }
  function disZemin(r) { const m = new T.Mesh(new T.RingGeometry(r - 1, 240, 64, 6), Doku.ortak('kum', { renk: 0xb9b48c, olcek: 3, kir: 1 })); m.rotation.x = -PI / 2; m.position.y = -0.55; m.receiveShadow = true; const p = m.geometry.attributes.position, u = m.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), p.getY(i)); m.name = 'disZemin'; return m; }

  return { kur, cevre, carp, malzemeler, bez, bezYuzey, alanU, kumMalzeme, Yigin, amfora, fici, sandik, G, yukseklik, BAS_Y, SIRA, EN, YUK, get M() { return malzemeler(); } };
})();
