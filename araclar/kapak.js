// Fotoğraf stüdyosunun makinesi (araclar/kapak.html içinde çalışır; oyunun parçası değil)
const T3 = THREE, RAD = Math.PI / 180, bekle = (ms = 0) => new Promise(r => setTimeout(r, ms)), bilgi = document.getElementById('bilgi');
const V = (x, y, z) => new T3.Vector3(x, y, z);

// ---- Kalite: oyundakinin çok üstü (hız önemli değil) ----
Object.assign(Gorsel.SEVIYE.ultra, { msaa: 0, golgeY: 4096, golgeU: 4096, uzakHer: 1, ao: 32, isin: 48, doku: +(Q.get('doku') || 1024), oran: 4, kisiUzak: 1e6, alan: 14, bulut: 2 });

const kam = new T3.PerspectiveCamera(30, BOY.w / BOY.h, 0.05, 500);
(async () => {
  Sahne.yuklemeDinle((o, y) => { bilgi.textContent = Math.round(o * 100) + '% ' + y; });
  Sahne.kur(document.getElementById('sahne')); await Sahne.hazirSozu; Gorsel.sabit = true; Gorsel.dinamik = 1; bilgi.textContent = 'hazır'; document.title = 'hazır';
})();

// ---- Biriktirme: iki tam duyarlıklı hedef arasında yürüyen ortalama ----
const ortM = Gorsel.gecis('varying vec2 vUv; uniform sampler2D tA, tB; uniform float w; void main() { vec3 b = min( texture2D( tB, vUv ).rgb, vec3( 60.0 ) ); if ( ! ( b.r + b.g + b.b < 1000.0 ) ) b = vec3( 0.0 ); gl_FragColor = vec4( mix( texture2D( tA, vUv ).rgb, b, w ), 1.0 ); }', { tA: { value: null }, tB: { value: null }, w: { value: 1 } });
const topM = Gorsel.gecis('varying vec2 vUv; uniform sampler2D tA, tB, tC, tD; uniform vec4 k; void main() { gl_FragColor = vec4( texture2D( tA, vUv ).rgb * k.x + texture2D( tB, vUv ).rgb * k.y + texture2D( tC, vUv ).rgb * k.z + texture2D( tD, vUv ).rgb * k.w, 1.0 ); }', { tA: { value: null }, tB: { value: null }, tC: { value: null }, tD: { value: null }, k: { value: new T3.Vector4(1, 1, 0, 0) } });
const HEDEF = {};
function hedefAl(ad, w, h) { const k = HEDEF[ad]; if (k && k.width === w && k.height === h) return k; k?.dispose(); return (HEDEF[ad] = Gorsel.hedef(w, h, { type: T3.FloatType, minFilter: T3.NearestFilter, magFilter: T3.NearestFilter })); }
function ortala(ad, i) { return P => { const w = P.renk.width, h = P.renk.height, a = hedefAl(ad + '0', w, h), b = hedefAl(ad + '1', w, h), u = ortM.uniforms, [oku, yaz] = i % 2 ? [a, b] : [b, a]; u.tA.value = oku.texture; u.tB.value = P.renk.texture; u.w.value = 1 / (i + 1); Gorsel.gec(ortM, yaz); HEDEF['son_' + ad] = yaz; return 'dur'; }; }

// ---- Kamera: mercek diskinde ve piksel içinde kaydırma ----
// yer, bak: konum ve bakılan nokta · yan: eğiklik · odak: net uzaklık (0: bakılan nokta) · mercek: açıklık yarıçapı (m) · kay: çerçeveyi kaydır
const KAM = { yer: V(0, 1.6, 6), bak: V(0, 1, 0), fov: 30, yan: 0, odak: 0, mercek: 0, kayX: 0, kayY: 0 };
const alt2 = (i, a) => (0.5 + a * (i + 1)) % 1;
const kareDisk = (u, v) => { const a = 2 * u - 1, b = 2 * v - 1; if (!a && !b) return [0, 0]; const [r, f] = Math.abs(a) > Math.abs(b) ? [a, Math.PI / 4 * (b / a)] : [b, Math.PI / 2 - Math.PI / 4 * (a / b)]; return [r * Math.cos(f), r * Math.sin(f)]; };
function kamKur(i = -1) {
  const W = BOY.w * BOY.k, H = BOY.h * BOY.k, F = H / 2 / Math.tan(KAM.fov * RAD / 2), f = KAM.odak || KAM.yer.distanceTo(KAM.bak);
  kam.fov = KAM.fov; kam.aspect = W / H; kam.position.copy(KAM.yer); kam.up.set(Math.sin(KAM.yan * RAD), Math.cos(KAM.yan * RAD), 0); kam.lookAt(KAM.bak); kam.updateMatrixWorld();
  let dx = 0, dy = 0, lx = 0, ly = 0;
  if (i >= 0) { dx = alt2(i, 0.7548776662466927) - 0.5; dy = alt2(i, 0.5698402909980532) - 0.5; if (KAM.mercek) { [lx, ly] = kareDisk(alt2(i, 0.8191725133961645), alt2(i, 0.6710436067037893)); lx *= KAM.mercek; ly *= KAM.mercek; } }
  const e = kam.matrixWorld.elements; kam.position.addScaledVector(V(e[0], e[1], e[2]), lx).addScaledVector(V(e[4], e[5], e[6]), ly);
  kam.setViewOffset(W, H, dx - lx * F / f + KAM.kayX * W, dy + ly * F / f + KAM.kayY * H, W, H); kam.updateProjectionMatrix(); kam.updateMatrixWorld();
}
const senkron = () => { const g = Gorsel.ren.getContext(), p = new Uint8Array(4); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); };
const goster = () => { const c = document.getElementById('goster'), e = Gorsel.ren.domElement; c.width = e.width; c.height = e.height; c.getContext('2d').drawImage(e, 0, 0); };

// ---- Çekim ----
// gunes: güneş karesi sayısı, gok: gökyüzü karesi sayısı · yari: güneşin görünen yarıçapı (derece; büyüdükçe gölge kenarı yumuşar)
let durdur = false;
async function foto(o = {}) {
  const { gunes = 24, gok = 48, yari = 0.5, merkez = V(0, 0.9, 0), alan = 7, yakin = 9, gokGuc = 1, yer = 1, ao = 0.45, sis = 1, huzme = 1, pano = [] } = o;   // pano: [{ az, el, yari, guc, renk: [r, g, b], n }] en çok iki tane
  const S = Sahne.scene, G = Gorsel, O = G.ORT, zk = G.ORTAK.zKapak.value, asil = G.gunes.clone(), eskiO = { sis: O.sis, isinGuc: O.isinGuc, r: O.sisRenk.clone(), g: O.sisGunes.clone() }, t0 = performance.now(), gy = G.gunesIsik.shadow, eskiB = [gy.bias, gy.normalBias], eskiL = [G.gunesIsik.color.clone(), G.gunesIsik.intensity];
  G.boyutla(false); Insan.canlilar.forEach(h => Insan.ayrinti(h, 0)); Seyirci.guncelle(0, kam, 0); durdur = false;
  const K = window.KAPAK = { merkez, alan, uz: 60, ao }, u = V(0, 0, 0), v = V(0, 0, 0);
  u.crossVectors(Math.abs(asil.y) > 0.95 ? V(1, 0, 0) : V(0, 1, 0), asil).normalize(); v.crossVectors(asil, u);
  O.sis = eskiO.sis * sis; O.isinGuc = eskiO.isinGuc * huzme; gy.bias = -0.00008; gy.normalBias = 0.010;
  try {
    // 1) güneş kareleri: ışık güneş diskinin rastgele bir noktasından
    zk.set(1, 6.2832, 0.3, yer);
    for (let i = 0; i < gunes && !durdur; i++) {
      const [a, b] = kareDisk(alt2(i, 0.6180339887498949), alt2(i, 0.41421356237)); G.gunes.copy(asil).addScaledVector(u, a * yari * RAD).addScaledVector(v, b * yari * RAD).normalize();
      kamKur(i); oynatT(alt2(i, 0.5545497)); G.golgeYenile(); K.ara = ortala('gunes', i); G.ciz(S, kam, 0); if (i % 3 === 2) { senkron(); bilgi.textContent = 'güneş ' + (i + 1) + '/' + gunes; await bekle(); }
    }
    // 2) gökyüzü kareleri: ışık yarım kürenin sırayla her yerinden, rengi o yöndeki gökyüzünden
    if (gok || pano.length) {
      const gizli = []; S.traverse(m => { if (!m.visible) return; const L = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : []; if (m.isSprite || m.isPoints || (m.isMesh && L.length && !L.some(x => x.isMeshStandardMaterial))) { m.visible = false; gizli.push(m); } });
      const ek = G.ekSahne, arka = S.background; G.ekSahne = null; S.background = null;
      O.sisRenk.setRGB(0, 0, 0); O.sisGunes.setRGB(0, 0, 0); O.isinGuc = 0; zk.set(2, 6.2832 * gokGuc, 0.3, yer); K.gok = 1; K.uz = yakin; K.ao = ao * 0.6; gy.bias = -0.0005; gy.normalBias = 0.012;
      for (let i = 0; i < gok && !durdur; i++) {
        const c = 0.02 + 0.98 * ((i * 0.6180339887498949 + 0.5) % 1), f = 2 * Math.PI * (i + 0.5) / gok, s = Math.sqrt(1 - c * c); G.gunes.set(Math.cos(f) * s, c, Math.sin(f) * s);
        kamKur(i); oynatT(alt2(i, 0.5545497)); gy.needsUpdate = true; K.ara = ortala('gok', i); G.ciz(S, kam, 0); if (i % 3 === 2) { senkron(); bilgi.textContent = 'gökyüzü ' + (i + 1) + '/' + gok; await bekle(); }
      }
      // 3) panolar: istenen yönde, açılı bir disk biçiminde yumuşak ışık (parlak yüzeylerde de yansır)
      for (const [j, q] of pano.entries()) {
        const a0 = q.az * RAD, e0 = q.el * RAD, y0 = V(Math.sin(a0) * Math.cos(e0), Math.sin(e0), Math.cos(a0) * Math.cos(e0)), pu = V(0, 0, 0).crossVectors(V(0, 1, 0), y0).normalize(), pv = V(0, 0, 0).crossVectors(y0, pu), tn = Math.tan((q.yari ?? 25) * RAD), n = q.n ?? 24; zk.set(3, q.uz ?? 5.2, 0.3, yer); G.gunesIsik.color.setRGB(...(q.renk || [1, 0.93, 0.84])); G.gunesIsik.intensity = q.guc ?? 2;
        for (let i = 0; i < n && !durdur; i++) { const [a, b] = kareDisk(alt2(i, 0.6180339887498949), alt2(i, 0.41421356237)); G.gunes.copy(y0).addScaledVector(pu, a * tn).addScaledVector(pv, b * tn).normalize(); kamKur(i); oynatT(alt2(i, 0.5545497)); gy.needsUpdate = true; K.ara = ortala('pano' + j + '_', i); G.ciz(S, kam, 0); if (i % 3 === 2) { senkron(); bilgi.textContent = 'pano ' + (i + 1) + '/' + n; await bekle(); } }
      }
      gizli.forEach(m => { m.visible = true; }); G.ekSahne = ek; S.background = arka;
    }
  } finally { G.gunes.copy(asil); G.gunesIsik.color.copy(eskiL[0]); G.gunesIsik.intensity = eskiL[1]; O.sis = eskiO.sis; O.isinGuc = eskiO.isinGuc; O.sisRenk.copy(eskiO.r); O.sisGunes.copy(eskiO.g); [gy.bias, gy.normalBias] = eskiB; zk.x = 0; window.KAPAK = null; }
  // 4) topla, parlama + film eğrisi
  window.SONFOTO = Object.assign({ poz: 1, parlama: 1, kararti: 0.42, doy: 1.32, keskin: 0.3, son: null, golgeR: null, isikR: null, panoK: null }, o, { gok, pano: pano.length }); bas(); bilgi.textContent = '';
  return +((performance.now() - t0) / 1000).toFixed(1) + ' sn' + (HATA.length ? ' HATA ' + HATA.slice(0, 3).join(' | ') : '');
}
// Biriken ışığı yeniden banyo et (pozlama, renk… değiştirmek için yeniden çekmeye gerek yok)
function bas(o = {}) {
  const F = Object.assign(window.SONFOTO, o), G = Gorsel, O = G.ORT, zk = G.ORTAK.zKapak.value, p0 = O.parlama; zk.set(1, 6.2832, 0.3, 1); O.parlama = p0 * F.parlama;
  window.KAPAK = { merkez: V(0, 1, 0), alan: 7, uz: 60, ao: 0,
    ara() { const u = topM.uniforms; u.tA.value = HEDEF.son_gunes.texture; u.tB.value = (HEDEF.son_gok || HEDEF.son_gunes).texture; u.tC.value = (HEDEF.son_pano0_ || HEDEF.son_gunes).texture; u.tD.value = (HEDEF.son_pano1_ || HEDEF.son_gunes).texture; const pk = F.panoK || [1, 1]; u.k.value.set(F.gunesK ?? 1, F.gok ? F.gokK ?? 1 : 0, F.pano > 0 ? pk[0] : 0, F.pano > 1 ? pk[1] : 0); G.gec(topM, G.hedefler.renk); },
    son(su) { su.zPoz.value *= F.poz; su.zKararti.value = F.kararti; su.zDoy.value = F.doy; su.zKon.value = F.kontrast ?? 1.3; su.zKeskin.value = F.keskin; su.zZaman.value = 0.37; if (F.golgeR) su.zGolgeR.value.setRGB(...F.golgeR); if (F.isikR) su.zIsikR.value.setRGB(...F.isikR); F.son?.(su); } };
  kamKur(); G.ciz(Sahne.scene, kam, 0); goster(); O.parlama = p0; zk.x = 0; window.KAPAK = null; return 'tamam';
}
// Hızlı bakış: oyundaki gibi tek kare
function bak1(o = {}) { Gorsel.boyutla(false); Insan.canlilar.forEach(h => Insan.ayrinti(h, 0)); Seyirci.guncelle(0, kam, 0); window.KAPAK = o.alan ? { merkez: o.merkez || V(0, 0.9, 0), alan: o.alan } : null; kamKur(); Gorsel.golgeYenile(); Gorsel.ciz(Sahne.scene, kam, 0); goster(); window.KAPAK = null; return HATA.slice(0, 3).join(' | ') || 'tamam'; }
// Resmi bilgisayardaki küçük alıcıya gönder (yalnız bu bilgisayarda çalışır)
async function kaydet(ad, tur = 'image/png', kal = 0.95, c = document.getElementById('goster')) { const b = await new Promise(r => c.toBlob(r, tur, kal)), y = await fetch('http://127.0.0.1:8871/' + ad, { method: 'POST', body: b }); return ad + ' ' + Math.round(b.size / 1024) + ' KB ' + (await y.text()); }

// Son resmi istenen ölçüye küçült (yarı yarıya inerek: keskin ve pürüzsüz)
async function kucult(w, h, c = document.getElementById('goster')) { let b = c; while (b.width / 2 >= w) { const y = document.createElement('canvas'); y.width = Math.round(b.width / 2); y.height = Math.round(b.height / 2); const g = y.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, y.width, y.height); b = y; } if (b.width === w && b.height === h) return b; const y = document.createElement('canvas'); y.width = w; y.height = h; const g = y.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, w, h); return y; }

// ---- Sahne parçaları ----
const EKLER = [], HAREKETLI = [];                       // HAREKETLI: f(t) — perde açıkken (t: 0…1) yer değiştirenler
const oynatT = t => HAREKETLI.forEach(f => f(t));
// Aynı tohum hep aynı resmi verir
const _rast = Math.random; function tohumla(n) { Math.random = n === undefined ? _rast : Sekil.rastgele(n); }
function temizle() { HAREKETLI.length = 0; EKLER.splice(0).forEach(o => { if (o.userData?.insan) Insan.yokEt(o); else o.removeFromParent(); }); Efekt.temizle(); }
function koy(n, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, k = 1, sira = 'YXZ') { n.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); const g = new T3.Group(); g.add(n); g.rotation.order = sira; g.position.set(x, y, z); g.rotation.set(rx, ry, rz); g.scale.setScalar(k); Sahne.scene.add(g); EKLER.push(g); g.updateMatrixWorld(true); return g; }
// Kişi: verilen yönde yürütülür/koşturulur, sonunda (x, z) noktasında yakalanır. saldir: vuruş no, vt: vuruşun kaçıncı saniyesi
function kisi(o) {
  const h = Insan.yap(o.renk ?? 0, o.ten ?? 0), yaw = (o.bak || 0) * RAD, hz = o.hiz ?? 0, d = yaw + (o.yon || 0) * RAD, vx = Math.sin(d) * hz, vz = Math.cos(d) * hz, dt = 1 / 120, N = Math.round((o.sn || 1.5) / dt), y = o.y ?? Arena.yukseklik(o.x || 0, o.z || 0, Sahne.R);
  Insan.giydir(h, o.kusam || {}); Sahne.scene.add(h); h.rotation.y = yaw; h.userData.halka.visible = false; EKLER.push(h);
  for (let i = 0; i <= N; i++) { const k = (N - i) * dt; h.position.set((o.x || 0) - vx * k, y, (o.z || 0) - vz * k); if (o.saldir !== undefined && i === N - Math.round((o.vt ?? 0.15) / dt)) Insan.saldir(h, { no: o.saldir }); if (o.darbe && i === N - Math.round((o.dt ?? 0.1) / dt)) Insan.darbe(h, o.darbe); Insan.oynat(h, { dt, blk: !!o.blk, olu: false, kutla: !!o.kutla, rahat: !!o.rahat, egim: o.egim || 0, bakYaw: (o.bakYaw || 0) * RAD, basEgim: o.basEgim || 0 }); }
  if (o.perde) { // perde süresince kemiklerin yolu: hızlı uçlar fotoğraftaki gibi hafif bulanır
    const K = 10, d2 = o.perde / K, L = [], km = h.userData.kemik, al = () => { const a = new Float32Array(km.length * 7 + 3); km.forEach((b, i) => { b.position.toArray(a, i * 7); b.quaternion.toArray(a, i * 7 + 3); }); h.position.toArray(a, km.length * 7); return a; }; L.push(al());
    for (let i = 1; i <= K; i++) { h.position.x += vx * d2; h.position.z += vz * d2; Insan.oynat(h, { dt: d2, blk: !!o.blk, olu: false, kutla: !!o.kutla, rahat: !!o.rahat, egim: o.egim || 0, bakYaw: (o.bakYaw || 0) * RAD, basEgim: o.basEgim || 0 }); L.push(al()); }
    HAREKETLI.push(t => { const f = Math.min(K - 1e-4, t * K), i = f | 0, u = f - i, a = L[i], b = L[i + 1], q = new T3.Quaternion(); km.forEach((k, j) => { const o2 = j * 7; k.position.set(a[o2] + (b[o2] - a[o2]) * u, a[o2 + 1] + (b[o2 + 1] - a[o2 + 1]) * u, a[o2 + 2] + (b[o2 + 2] - a[o2 + 2]) * u); k.quaternion.fromArray(a, o2 + 3); q.fromArray(b, o2 + 3); k.quaternion.slerp(q, u); }); const o3 = km.length * 7; h.position.set(a[o3] + (b[o3] - a[o3]) * u, a[o3 + 1] + (b[o3 + 1] - a[o3 + 1]) * u, a[o3 + 2] + (b[o3 + 2] - a[o3 + 2]) * u); });
  }
  h.userData.halka.visible = false; o.son?.(h); h.updateMatrixWorld(true); return h;
}

// Günün saati: güneş istenen yöne alınır, gökyüzü ve yansımalar baştan pişirilir
async function saat(o) {
  Gok.SAATLER.kapak = { ...Gok.SAATLER.aksam, ad: 'Kapak', ...o }; Gok.unut(); const is = Gok.hazirla('kapak'); if (is) while (!is.adim(24)) { bilgi.textContent = 'gökyüzü ' + Math.round(is.oran * 100) + '%'; await bekle(2); }
  Sahne.saatIste('kapak'); bilgi.textContent = ''; return Gorsel.gunes.toArray().map(x => +x.toFixed(2)).join();
}
// Sahne dosyasını sayfayı yenilemeden yeniden yükle
const sahneYukle = () => ekle('araclar/kapak-sahne');

// Birkaç denemeyi tek ekranda yan yana göster: levha([{...}, {...}], async a => { ... foto(...) })
async function levha(L, f, sutun = 2) {
  const w = BOY.w / sutun, sat = Math.ceil(L.length / sutun), h = Math.round(w * BOY.h / BOY.w), c = document.createElement('canvas'), g = c.getContext('2d'), son = []; c.width = BOY.w; c.height = h * sat;
  for (let i = 0; i < L.length; i++) { son.push(await f(L[i], i)); g.imageSmoothingQuality = 'high'; g.drawImage(document.getElementById('goster'), (i % sutun) * w, (i / sutun | 0) * h, w, h); g.font = '14px system-ui'; g.fillStyle = '#000a'; g.fillRect((i % sutun) * w, (i / sutun | 0) * h, 300, 20); g.fillStyle = '#fff'; g.fillText(JSON.stringify(L[i]).slice(0, 60), (i % sutun) * w + 5, (i / sutun | 0) * h + 15); }
  const e = document.getElementById('goster'); e.width = c.width; e.height = c.height; e.getContext('2d').drawImage(c, 0, 0); return son.join(' · ');
}
