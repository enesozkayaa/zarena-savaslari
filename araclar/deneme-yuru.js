// Yürüyüşü kare kare görmek için (oyunun parçası değil):
//   deneme.html?js=sekil.js,insan-veri.js,model.js,esyalar.js,hareket.js,esya3b.js,silah3b.js,insan.js&d=deneme-yuru
// Konsoldan: film([{ yon: 0 }, { yon: 45 }], { hiz: 4.2, kusam: {...} })  → her satır bir yön, sütunlar bir adım döngüsü
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(+(Q.get('fov') || 20), 1, 0.05, 500);
Gorsel.kur(document.getElementById('sahne')); Doku.gurultuKur(); Gorsel.gunesKur(scene); Gok.kur(scene);
scene.environment = Gok.ayarla(Q.get('saat') || 'ikindi');
const yer = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), Doku.mat('kum', {})); { const u = yer.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 80, u.getY(i) * 80); } yer.rotation.x = -Math.PI / 2; yer.receiveShadow = true; scene.add(yer);
const kisiler = [], RD = Math.PI / 180;
function temizle() { kisiler.splice(0).forEach(h => { scene.remove(h); Insan.yokEt(h); }); }
// Tek kişi: verilen yönde sn saniye yürütülür, sonunda (x, z) noktasında durur
function kisi(o) {
  const h = Insan.yap(o.renk ?? 0, o.ten ?? 0), yaw = (o.bak || 0) * RD, v = o.hiz ?? 4.2, d = yaw + (o.yon || 0) * RD, vx = Math.sin(d) * v, vz = Math.cos(d) * v, dt = 1 / 60, N = Math.round((o.sn || 1.5) / dt);
  Insan.giydir(h, o.kusam || {}); scene.add(h); h.rotation.y = yaw;
  for (let i = 0; i <= N; i++) { const k = (N - i) * dt; h.position.set((o.x || 0) - vx * k, 0, (o.z || 0) - vz * k); if (o.saldir !== undefined && i === N - Math.round((o.vt ?? 0.12) / dt)) Insan.saldir(h, { no: o.saldir }); Insan.oynat(h, { dt, blk: !!o.blk, olu: false, kutla: false, rahat: !!o.rahat, egim: 0, bakYaw: 0 }); }
  h.updateMatrixWorld(true); kisiler.push(h); return h;
}
// satırlar: yönler (derece; 0 ileri, 90 sola, 180 geri), sütunlar: bir döngünün n anı
function film(satir, o = {}) {
  temizle(); const n = o.n || 8, hz = o.hiz ?? 4.2, T = o.devir || 0.72, ara = o.ara || 1.25, der = o.der || 2.6;
  satir.forEach((s, r) => { for (let i = 0; i < n; i++) kisi({ hiz: hz, ...o, ...s, x: (i - (n - 1) / 2) * ara, z: -r * der, sn: 1.4 + i * T / n, renk: r % 6 }); });
}
// Ölçüm: rastgele tuşlara basan bir oyuncu gibi yürütür; bacaklar birbirine giriyor mu, basan ayak kayıyor mu, eklem sıçrıyor mu?
function olc(o = {}) {
  const T = THREE, h = Insan.yap(0, 0), s = h.userData.hareket, KN = Insan.K, dt = 1 / (o.fps || 60), N = Math.round((o.sn || 60) / dt); let t = o.tohum || 7; const rs = () => { t = (t * 16807) % 2147483647; return t / 2147483647; };
  Insan.giydir(h, o.kusam || {}); let yaw = 0, yh = 0, x = 0, z = 0, vx = 0, vz = 0, kalan = 0, yon = null, blk = false, sv = 0; const V = () => new T.Vector3(), don = new T.Quaternion(), Y = new T.Vector3(0, 1, 0);
  const al = ad => ['L', 'R'].map(g => s.km[KN[ad + g]].position.clone().applyQuaternion(don).add(new T.Vector3(x, 0, z)));
  const dogru = (p1, q1, p2, q2) => { // iki dogru parçası arası uzaklık
    const d1 = q1.clone().sub(p1), d2 = q2.clone().sub(p2), r = p1.clone().sub(p2), a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r), c = d1.dot(r), b = d1.dot(d2), den = a * e - b * b; let u = den > 1e-9 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0, v = (b * u + f) / e; if (v < 0) { v = 0; u = Math.min(1, Math.max(0, -c / a)); } else if (v > 1) { v = 1; u = Math.min(1, Math.max(0, (b - c) / a)); } return p1.clone().addScaledVector(d1, u).distanceTo(p2.clone().addScaledVector(d2, v)); };
  const son = { on: null, diz: null, ay: null, pel: null }, S = { kare: 0, baldir: [], uyluk: [], ayak: [], ters: 0, kayma: [], ayHiz: [], dizHiz: [], pelY: [], enKotu: [], sinif: {} }; let oy = null, oyT = 0;
  const KAY = [];
  for (let i = 0; i < N; i++) {
    if ((kalan -= dt) <= 0) { kalan = (o.enAz ?? 0.18) + rs() * (o.enCok ?? 0.9); const r = Math.floor(rs() * (o.dur === 0 ? 8 : 9)); yon = o.yon !== undefined ? o.yon * RD : r === 8 ? null : r * Math.PI / 4; blk = !!o.blk || (o.blkRas && rs() < o.blkRas); if (o.donus !== 0 && rs() < 0.5) yh += (rs() - 0.5) * (o.donus ?? 2.4); if (o.saldir !== undefined && rs() < 0.6) Insan.saldir(h, { no: o.saldir }); }
    yaw += (yh - yaw) * Math.min(1, dt * 10); const hz = yon === null ? 0 : (o.hiz ?? 4.2) * (Math.cos(yon) < -0.5 ? 0.8 : 1) * (blk ? 0.5 : 1); vx = yon === null ? 0 : Math.sin(yaw + yon) * hz; vz = yon === null ? 0 : Math.cos(yaw + yon) * hz; x += vx * dt; z += vz * dt;
    h.position.set(x, 0, z); h.rotation.y = yaw; Insan.oynat(h, { dt, blk, olu: false, kutla: false, rahat: !!o.rahat, egim: 0, bakYaw: 0 }); don.setFromAxisAngle(Y, yaw);
    const U = al('uyluk'), B = al('baldir'), A = al('ayak'), P = al('parmak'); if (i < 20) continue; S.kare++;
    const b = dogru(B[0], A[0], B[1], A[1]), u = dogru(U[0].clone().lerp(B[0], 0.5), B[0], U[1].clone().lerp(B[1], 0.5), B[1]), a = Math.min(dogru(A[0], P[0], A[1], P[1]), dogru(A[0], P[0], B[1], A[1]), dogru(A[1], P[1], B[0], A[0])); S.baldir.push(b); S.uyluk.push(u); S.ayak.push(a);
    const pw = new T.Vector3(1, 0, 0).applyQuaternion(s.km[KN.kalca].quaternion).applyQuaternion(don), lt = A[0].clone().sub(A[1]).dot(pw); if (lt < -0.02) S.ters++;
    if (yon !== oy) { oy = yon; oyT = i; } if (Math.min(b, a) < 0.075) S.sinif[(s.yuruyor ? 'yuru' : 'dur') + ((i - oyT) * dt < 0.35 ? '-gecis' : '')] = (S.sinif[(s.yuruyor ? 'yuru' : 'dur') + ((i - oyT) * dt < 0.35 ? '-gecis' : '')] || 0) + 1;
    if (Math.min(b, a) < 0.075) S.enKotu.push([+(i * dt).toFixed(2), +b.toFixed(3), +a.toFixed(3), +lt.toFixed(3), +s.faz.toFixed(2), +s.pelYaw.toFixed(2), yon === null ? -1 : Math.round(yon / RD)]);
    if (son.ay) for (const k of [0, 1]) { const yerde = s.ayak[k].hal === 'bas' && son.hal[k] === 'bas'; if (yerde) S.kayma.push(P[k].clone().setY(0).distanceTo(son.p[k].clone().setY(0)) / dt); const bu = A[k].clone().sub(new T.Vector3(x, 0, z)), bo = son.ay[k]; S.ayHiz.push(bu.distanceTo(bo) / dt); const da = U[k].clone().sub(B[k]).angleTo(A[k].clone().sub(B[k])); if (son.diz) S.dizHiz.push(Math.abs(da - son.diz[k]) / dt / RD); }
    son.ay = A.map(v => v.clone().sub(new T.Vector3(x, 0, z))); son.p = P; son.hal = s.ayak.map(f => f.hal); son.diz = [0, 1].map(k => U[k].clone().sub(B[k]).angleTo(A[k].clone().sub(B[k])));
  }
  const yz = (L, q) => { const a = L.slice().sort((p, r) => p - r); return +(a[Math.min(a.length - 1, Math.floor(q * a.length))] ?? 0).toFixed(3); }; Insan.yokEt(h);
  return { kare: S.kare, sinif: S.sinif, baldirEnAz: yz(S.baldir, 0), baldir1: yz(S.baldir, 0.01), ayakEnAz: yz(S.ayak, 0), ayak1: yz(S.ayak, 0.01), uylukEnAz: yz(S.uyluk, 0), degen: +(S.baldir.filter((b, i) => Math.min(b, S.ayak[i]) < 0.075).length / S.kare * 100).toFixed(2), tersYuzde: +(S.ters / S.kare * 100).toFixed(2), kaymaOrta: yz(S.kayma, 0.5), kayma95: yz(S.kayma, 0.95), kaymaEnCok: yz(S.kayma, 1), ayHiz99: yz(S.ayHiz, 0.99), ayHizEnCok: yz(S.ayHiz, 1), dizHiz99: yz(S.dizHiz, 0.99), dizHizEnCok: yz(S.dizHiz, 1), enKotu: S.enKotu.slice(0, o.liste ?? 6) };
}
// Taşma: koşarken bacağın teni kıyafetin dışına çıkıyor mu? Kıyafetin örtmesi gereken ten mor boyanır, dışarıdan görünen mor noktalar sayılır.
// tasma('bacak.ninja') → { orta, enCok, kotu: [yön, faz, kamera] } ; resim: true ise en kötü an ekranda bırakılır
function tasma(id, o = {}) {
  const T = THREE, kus = typeof id === 'string' ? { [id.split('.')[0]]: id } : id, sc = new T.Scene(), c = new T.PerspectiveCamera(14, 1, 0.1, 50), G = o.piksel || 192, rt = new T.WebGLRenderTarget(G, G), px = new Uint8Array(G * G * 4), mor = new T.MeshBasicMaterial({ color: 0xff00ff, side: T.DoubleSide }), R = [], ren = Gorsel.ren; let enk = null;
  for (const yon of o.yonler || [0, 45, 90, 135, 180, 225, 270, 315]) {
    const h = Insan.yap(0, 0), yaw = 0, v = o.hiz ?? 4.2, d = yon * RD, dt = 1 / 60; Insan.giydir(h, kus); sc.add(h);
    const g = h.userData.beden.geometry, P = g.attributes.position, I = g.index.array, y = g.userData, L = [], [alt, ust] = o.aralik || [0.2, 0.95];
    for (let i = 0; i < y.yakin; i += 3) { let q = true; for (let k = 0; k < 3; k++) { const j = I[i + k]; if (P.getY(j) < alt || P.getY(j) > ust || Math.abs(P.getX(j)) > 0.26) q = false; } if (q) L.push(I[i], I[i + 1], I[i + 2]); }
    const g2 = new T.BufferGeometry(); for (const k in g.attributes) g2.setAttribute(k, g.attributes[k]); g2.setIndex(L); const b = h.userData.beden; b.onBeforeRender = () => { }; b.geometry = g2; b.material = mor; if (o.don) h.userData.ek.forEach(m => { if (m.geometry === Insan.parcaGeo('boxer')) m.material = mor; }); h.userData.halka.visible = false; let z = 0;
    for (let i = 0; i < 60; i++) { h.position.set(Math.sin(d) * v * z, 0, Math.cos(d) * v * z); z += dt; Insan.oynat(h, { dt, blk: !!o.blk, olu: false, kutla: false, egim: 0, bakYaw: 0 }); }
    for (let f = 0; f < (o.faz || 12); f++) {
      for (let i = 0; i < 4; i++) { h.position.set(Math.sin(d) * v * z, 0, Math.cos(d) * v * z); z += dt; Insan.oynat(h, { dt, blk: !!o.blk, olu: false, kutla: false, egim: 0, bakYaw: 0 }); } h.updateMatrixWorld(true);
      for (const [ky, kp] of o.kamera || [[180, 0.45], [150, 0.3], [90, 0.25], [0, 0.25], [270, 0.25]]) { const a = ky * RD; c.position.set(h.position.x + Math.sin(a) * Math.cos(kp) * 6.2, 0.6 + Math.sin(kp) * 6.2, h.position.z + Math.cos(a) * Math.cos(kp) * 6.2); c.lookAt(h.position.x, 0.6, h.position.z); c.updateMatrixWorld(); ren.setRenderTarget(rt); ren.setClearColor(0x000000, 1); ren.clear(); ren.render(sc, c); ren.readRenderTargetPixels(rt, 0, 0, G, G, px); let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 200 && px[i + 1] < 60 && px[i + 2] > 200) n++; R.push(n); if (!enk || n > enk[0]) enk = [n, yon, f, ky]; }
    }
    sc.remove(h); b.material = h.userData.ten; Insan.yokEt(h); g2.dispose();
  }
  ren.setRenderTarget(null); rt.dispose(); mor.dispose(); return { orta: +(R.reduce((a, b) => a + b, 0) / R.length).toFixed(1), enCok: enk[0], kotu: enk.slice(1), gorunen: +(R.filter(n => n > 6).length / R.length * 100).toFixed(0) + '%' };
}
const k = yorungeKamera(cam, document.getElementById('sahne'), { uz: 16, y: 0.9, x: 0, z: -2.6, pitch: 0.35, yaw: 0 });
const bak = o => Object.assign(k, o);
let son = performance.now(), canli = null;
// canlı: tek kişi bir çember ya da kare çizerek yürür (geçişleri görmek için)
function kareCiz(dt) { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); k.uygula(); const s = performance.now(), d = dt ?? Math.min(0.05, (s - son) / 1000); son = s; canli?.(d); Gorsel.ciz(scene, cam, d); }
(function dongu() { requestAnimationFrame(dongu); kareCiz(); })();
document.title = 'hazir';
