// =============================================================
// Zarena Savaşları - 3D SAHNE (sürüm 23): arena, günün saati, kamera, isim etiketleri,
// iksirler, mermiler, daralan ateş çemberi. Çizimi gorsel.js, efektleri efekt.js yapar.
// =============================================================

// Eski tarayıcılarda yuvarlak köşeli kutu yok: düz kutu çizilsin
CanvasRenderingContext2D.prototype.roundRect ||= function (x, y, w, h) { this.rect(x, y, w, h); };

const Sahne = (() => {
  const T = THREE, PI = Math.PI;
  let scene, camera, B = null, arenaR = 16, anahtar = '', hazir = false, geceMi = false, zaman = 0;
  const ray = new T.Raycaster(), zemin = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const paylasilan = new Map();
  function paylas(k, f) { if (!paylasilan.has(k)) { const o = f(); o.userData = o.userData || {}; o.userData.paylasimli = true; paylasilan.set(k, o); } return paylasilan.get(k); }
  const kis = (x, a, b) => Math.max(a, Math.min(b, x)), yum = x => { x = kis(x, 0, 1); return x * x * (3 - 2 * x); };

  // ================= Kurulum ve yükleme =================
  let yukD = null, yukSon = null, hazirSoz = null; const hazirSozu = new Promise(r => { hazirSoz = r; });
  function kur(kanvas) {
    Gorsel.kur(kanvas); scene = new T.Scene(); camera = new T.PerspectiveCamera(60, 1, 0.1, 500); camera.position.set(0, 6, 14);
    addEventListener('resize', boyut); boyut();
    Gorsel.degisince((yeni, eski) => { if (hazir && B && yeni.kalabalik !== eski.kalabalik) seyirciKur(); });
    // ekran kartı bağlantısı koparsa: perde iner, geri gelince her şey yeniden boyanır
    kanvas.addEventListener('webglcontextlost', () => perde(true, 'Görüntü toparlanıyor'));
    const onar = () => { Doku.yenile(); Gok.unut(); gokIsi = gokSonra = null; Efekt.yerUnut(); saatKur(istenen); Efekt.yerTemizle(arenaR); setTimeout(() => perde(false), 120); };
    Gorsel.onarinca(() => { if (hazir) onar(); else hazirSozu.then(onar); });
    hazirla().catch(e => { console.error(e); yukD?.(-1, 'Görüntü başlatılamadı: ' + (e?.message || e)); });
  }
  function boyut() { camera.aspect = innerWidth / Math.max(1, innerHeight); camera.updateProjectionMatrix(); Gorsel.boyutla(false); }
  const nefes = (ms = 0) => new Promise(r => setTimeout(r, ms));
  function ilerle(o, yazi) { yukSon = [o, yazi]; yukD?.(o, yazi); }
  async function hazirla() {
    ilerle(0.02, 'Işıklar yakılıyor'); await nefes(30);
    if (document.fonts?.load) await Promise.race([Promise.all(['800 54px "Alegreya Sans"', '700 58px Cinzel', '900 100px Cinzel'].map(f => document.fonts.load(f, 'Şğıİ1'))).catch(() => { }), nefes(2500)]);
    Doku.gurultuKur(); Gorsel.gunesKur(scene); Gok.kur(scene); Efekt.kur(scene);
    ilerle(0.06, 'Savaşçılar hazırlanıyor'); await nefes();
    const ad = Model.adlar(); for (let i = 0; i < ad.length; i++) { Model.al(ad[i]); Insan.onHazir(ad[i]); if (i % 5 === 4) { ilerle(0.06 + 0.20 * i / ad.length, 'Savaşçılar hazırlanıyor'); await nefes(); } }
    ilerle(0.27, 'Taşlar yontuluyor'); await nefes();
    for (const [i, d] of ['tas', 'blok', 'duvar', 'mermer', 'tugla', 'ahsap', 'metal', 'dovme', 'kumas', 'kum', 'ten', 'deri'].entries()) { if (Doku.TARIF[d]) Doku.pisir(d); ilerle(0.27 + 0.13 * i / 12, 'Taşlar yontuluyor'); await nefes(); }
    ilerle(0.42, 'Arena kuruluyor'); await nefes(20); arenaYap(Motor.arenaR(3), []);
    ilerle(0.66, 'Gökyüzü boyanıyor'); await nefes();
    const is = Gok.hazirla('ikindi'); if (is) while (!is.adim(Gorsel.dokun ? 12 : 24)) { ilerle(0.66 + 0.18 * is.oran, 'Gökyüzü boyanıyor'); await nefes(4); }
    ilerle(0.86, 'Seyirciler yerini alıyor'); await nefes(); seyirciKur();
    ilerle(0.90, 'Meşaleler tutuşuyor'); await nefes(); saatKur('ikindi'); Efekt.yerTemizle(arenaR);
    await nefes(); hazir = true; ilerle(0.96, 'Kapılar açılıyor'); await nefes(); ciz(0.016); await nefes(30);
    ilerle(1, 'Hazır'); hazirSoz();
  }

  // Sahneden çıkarılan nesnelerin ekran kartı belleğini boşaltır (paylaşılan parçalar hariç)
  function at(obj, haric) {
    if (!obj) return;
    if (obj.userData?.insan) { Insan.yokEt(obj); return; }
    obj.parent && obj.parent.remove(obj);
    obj.traverse(o => {
      if (haric && haric(o)) return; if (o.userData?.paylasimli) return;
      if (o.geometry && !o.geometry.userData?.paylasimli) o.geometry.dispose();
      (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []).forEach(m => { if (m.userData?.paylasimli) return; if (m.map && !m.map.userData?.paylasimli) m.map.dispose(); m.dispose(); });
    });
  }

  // ================= Arena =================
  // Sütunların yeri motor.js ile aynı hesap (eşya seçiminde de aynı arena dursun diye)
  function sutunYeri(R) { const L = [0, 1, 2, 3].map(k => { const a = PI / 4 + k * PI / 2; return { x: Math.sin(a) * R * 0.5, z: Math.cos(a) * R * 0.5, r: 0.9 }; }); if (R >= 18) [0, 1, 2, 3].forEach(k => { const a = PI / 8 + k * PI / 2; L.push({ x: Math.sin(a) * R * 0.74, z: Math.cos(a) * R * 0.74, r: 0.9 }); }); return L; }
  let atesler = [], sutunlar = [];
  function arenaYap(R, st) {
    sutunlar = st && st.length ? st : sutunYeri(R); atesler.forEach(Efekt.atesSondur); atesler = []; if (B) at(B.grup);
    B = Arena.kur(R, sutunlar); arenaR = R; anahtar = R + '|' + sutunlar.length; scene.add(B.grup); B.grup.userData.kalici = true; Gorsel.ORTAK.zArenaR.value = R;
    B.mesaleler.forEach(p => atesler.push(Efekt.atesYak({ x: p.x, y: p.y - 0.04, z: p.z, en: 0.34, boy: 0.62, guc: 1, duman: 0.35, tur: 'mesale' })));
    B.mangallar.forEach((p, i) => atesler.push(Efekt.atesYak({ x: p.x, y: p.y - 0.10, z: p.z, en: 0.72, boy: 1.05, guc: 1, duman: 0.8, tur: 'mangal', no: i })));
  }
  let tribunEski = false; function seyirciKur() { tribunEski = false; if (typeof Seyirci !== 'undefined' && B) Seyirci.kur(scene, B); }
  function takimRenkleri(L) { if (typeof Seyirci !== 'undefined' && Seyirci.takimlar(L)) tribunEski = true; }
  let bekleyen = null;
  // Aynı arena zaten kuruluysa yeniden kurmaz, sadece kumu düzler
  function arenaKur(R, st) {
    alanGuncelle(1e9); oklar.forEach(o => at(o)); oklar.length = 0; if (!hazir) return;
    const st2 = st && st.length ? st : sutunYeri(R), k = R + '|' + st2.length;
    if (bekleyen) { bekleyen = [R, st2]; anahtar = k; arenaR = R; return; }
    if (anahtar !== k) {
      perde(true, 'Arena hazırlanıyor'); bekleyen = [R, st2]; anahtar = k; arenaR = R;
      setTimeout(() => { const [r, s] = bekleyen; bekleyen = null; arenaYap(r, s); seyirciKur(); saatKur(Gok.secili || 'ikindi'); Efekt.yerTemizle(arenaR); setTimeout(() => perde(false), 60); }, 40);
      return;
    }
    if (tribunEski) seyirciKur(); Efekt.yerTemizle(arenaR); if (B?.kapi) B.kapi.position.y = B.kapi.userData.taban ?? B.kapi.position.y;
  }
  let perdeEl = null; function perde(acik, yazi) { perdeEl ??= document.getElementById('perde'); if (!perdeEl) return; if (yazi) perdeEl.dataset.yazi = yazi; perdeEl.classList.toggle('acik', !!acik); }

  // ---------- Günün saati ----------
  const GUNDUZ = ['ikindi', 'aksam', 'ogle', 'kapali']; let gunNo = 0, istenen = 'ikindi';
  function saatKur(ad) {
    istenen = ad; scene.environment = Gok.ayarla(ad); geceMi = Gok.gece; const S = Gok.SAATLER[ad], N = B.mesaleler.length, O = Gorsel.ORTAK;
    Gorsel.gunesAyarla({ uzak: B.disR + 2 });
    O.zMesale.value.set(Math.hypot(B.mesaleler[0].x, B.mesaleler[0].z), B.mesaleler[0].y + 0.22, N, geceMi ? 7.5 : 0); O.zMesaleA.value = Math.atan2(B.mesaleler[0].x, B.mesaleler[0].z);
    Efekt.ortam({ gece: geceMi, cevre: new T.Color(...S.sisR).multiplyScalar(geceMi ? 5 : 1.0) });
    scene.environment = Gorsel.ortamYakala(scene, new T.Vector3(0, 2.2, 0), scene.children.filter(o => !o.userData.kalici && !o.isLight));
    if (typeof Seyirci !== 'undefined') Seyirci.isik?.(geceMi);
  }
  // Eşya seçiminde çağrılır: bir sonraki arenanın saati
  function gece(acik) { if (!hazir) return; const ad = acik ? 'gece' : istenen === 'gece' ? GUNDUZ[gunNo % GUNDUZ.length] : istenen; if (ad !== Gok.secili) saatIste(ad); }
  function saatIlerle(geceOlacak) { if (!hazir) return; gunNo++; saatIste(geceOlacak ? 'gece' : GUNDUZ[gunNo % GUNDUZ.length]); }
  let gokIsi = null, gokSonra = null;
  function saatIste(ad) { istenen = ad; if (Gok.varMi(ad)) { gokSonra = null; saatKur(ad); return; } gokSonra = ad; gokIsi = Gok.hazirla(ad); }
  function gokAdim() {
    if (gokIsi) { if (gokIsi.adim(gokSonra ? 24 : Gorsel.dokun ? 2 : 3)) { gokIsi = null; if (gokSonra && Gok.varMi(gokSonra)) { const a = gokSonra; gokSonra = null; saatKur(a); } } return; }
    // boş zamanda sıradaki gökyüzlerini hazırla
    if (Math.random() < 0.02) { const s = [GUNDUZ[(gunNo + 1) % GUNDUZ.length], 'gece'].find(a => !Gok.varMi(a)); if (s) gokIsi = Gok.hazirla(s); }
  }

  // ---------- Daralan alan: ilerleyen ateş çemberi ----------
  let alanHedef = 0, alanSimdi = 0, alanGuc = 0;
  function alanGuncelle(zr) { alanHedef = zr < arenaR - 0.05 ? zr : 0; if (!alanHedef) { alanSimdi = 0; } else if (!alanSimdi || Math.abs(alanSimdi - zr) > 3) alanSimdi = zr; }
  function alanKare(dt) { alanGuc += ((alanHedef ? 1 : 0) - alanGuc) * Math.min(1, dt * 1.6); if (alanHedef) alanSimdi += (alanHedef - alanSimdi) * Math.min(1, dt * 8); if (alanGuc < 0.01 && !alanHedef) alanSimdi = 0; Arena.alanU.value.set(alanSimdi, alanGuc * (geceMi ? 0.5 : 1)); Efekt.cember.r = alanSimdi; Efekt.cember.guc = alanGuc; }

  // ---------- Demir parmaklıklı kapı ----------
  let kapiT = -1, kapiY = 0; function kapiAc() { if (!B?.kapi) return; B.kapi.userData.taban ??= B.kapi.position.y; kapiT = 0; B.kapi.position.y = B.kapi.userData.taban + 2.7; }
  function kapiKare(dt) { if (kapiT < 0 || !B?.kapi) return; kapiT += dt; const t = Math.max(0, kapiT - 0.9), y = 2.7 - 4.2 * t * t; if (y <= 0) { B.kapi.position.y = B.kapi.userData.taban; kapiT = -1; const p = B.kapi.getWorldPosition(new T.Vector3()); for (let i = -2; i <= 2; i++) Efekt.dusme(p.x + i * 0.6, p.z + 0.5, 0.8); sars(0.10); if (typeof Ses !== 'undefined') Ses.kapiVur?.(p); } else B.kapi.position.y = B.kapi.userData.taban + y; }

  // ================= Kamera =================
  // 'yorunge': bir noktanın etrafında döner (eşya seçimi). 'elle': oyun.js her kare konum verir (arena, karakter arkası)
  const yor = { hedef: new T.Vector3(0, 0.9, -0.4), yaw: 0, pitch: 0.5, mesafe: 8 }, elPoz = new T.Vector3(), elBak = new T.Vector3(), kamHedef = new T.Vector3(), kamPoz = new T.Vector3(0, 6, 14);
  let kamMod = 'yorunge', sarsinti = 0, ucus = null, sinema = null, fov = 60, fovH = 60;
  function yorunge(o) { kamMod = 'yorunge'; Object.assign(yor, o); }
  function elle(poz, bak) { kamMod = 'elle'; elPoz.copy(poz); elBak.copy(bak); }
  function sars(k) { sarsinti = Math.max(sarsinti, k); }
  // Kısa film çekimi: f(k) → {poz, bak}; sonra yumuşakça asıl kameraya geçer
  function ucur(sure, f, gecis = 0.5) { ucus = { t: 0, sure, f, gecis }; }
  const gn = (x, t) => Math.sin(t * 1.0 + x) * 0.5 + Math.sin(t * 2.17 + x * 2.3) * 0.3 + Math.sin(t * 4.31 + x * 4.1) * 0.2;
  function kameraGuncelle(dt) {
    if (kamMod === 'yorunge') {
      const cp = Math.cos(yor.pitch), hp = new T.Vector3(Math.sin(yor.yaw) * cp, Math.sin(yor.pitch), Math.cos(yor.yaw) * cp).multiplyScalar(yor.mesafe).add(yor.hedef), k = 1 - Math.exp(-dt * 7);
      sutunlar.forEach(c => { const dx = hp.x - c.x, dz = hp.z - c.z, d = Math.hypot(dx, dz) || 0.01; if (d < 1.7 && hp.y < 5) { hp.x = c.x + dx / d * 1.7; hp.z = c.z + dz / d * 1.7; } });
      kamHedef.lerp(yor.hedef, k); kamPoz.lerp(hp, k);
    } else { kamHedef.copy(elBak); kamPoz.copy(elPoz); }
    const p = camera.position.copy(kamPoz), b = _b.copy(kamHedef);
    if (sinema) { const s = sinema(dt); if (s) { p.copy(s.poz); b.copy(s.bak); } }
    if (ucus) { ucus.t += dt; const k = ucus.t / ucus.sure; if (k >= 1) ucus = null; else { const s = ucus.f(k), w = 1 - yum((k - ucus.gecis) / (1 - ucus.gecis)); _d.copy(kamHedef).sub(kamPoz).normalize(); _e.copy(s.bak).sub(s.poz).normalize(); _d.lerp(_e, w).normalize(); p.lerp(s.poz, w); b.copy(p).add(_d.multiplyScalar(10)); } }
    camera.lookAt(b);
    if (sarsinti > 0.001) { const t = zaman * 34, k = sarsinti; camera.position.x += gn(1, t) * k * 0.55; camera.position.y += gn(5, t) * k * 0.55; camera.rotateZ(gn(9, t) * k * 0.10); camera.rotateX(gn(13, t) * k * 0.07); camera.rotateY(gn(17, t) * k * 0.05); sarsinti *= Math.exp(-dt * 6.5); }
    fov += (fovH - fov) * Math.min(1, dt * 5); if (Math.abs(camera.fov - fov) > 0.02) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
  }
  const _b = new T.Vector3(), _d = new T.Vector3(), _e = new T.Vector3();
  function kameraSifirla() { kameraGuncelle(10); }
  const yorungeAl = () => yor;

  // Ekrandaki noktanın zemindeki yeri
  const v2 = new T.Vector2(), v3 = new T.Vector3();
  function zemindeNokta(cx, cy) { v2.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(v2, camera); return ray.ray.intersectPlane(zemin, v3) ? { x: v3.x, z: v3.z } : null; }

  // ================= Yazılar (en üst katman: film efektlerinden etkilenmez) =================
  const YAZI = '"Alegreya Sans", "Segoe UI", sans-serif', BASLIK = 'Cinzel, Georgia, serif';
  function yaziSprite(c, sira, derinlik = false) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: derinlik, depthWrite: false, transparent: true, toneMapped: false })); s.renderOrder = sira; s.layers.set(1); s.userData.t = t; return s; }
  function etiketYap(ad, renk) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const s = yaziSprite(c, 5); s.scale.set(2.0, 0.62, 1); s.position.y = 2.45;
    Object.assign(s.userData, { c, ad, renk, can: -1, canMax: -1 }); etiketCiz(s, 1, 1); return s;
  }
  function etiketCiz(s, can, canMax, gizliCan) {
    const u = s.userData; if (u.can === can && u.canMax === canMax && u.gizli === gizliCan) return; u.can = can; u.canMax = canMax; u.gizli = gizliCan;
    const x = u.c.getContext('2d'); x.clearRect(0, 0, 512, 160); x.textAlign = 'center'; x.textBaseline = 'middle'; let b = 54; x.font = `800 ${b}px ${YAZI}`; while (b > 26 && x.measureText(u.ad).width > 480) { b -= 3; x.font = `800 ${b}px ${YAZI}`; }
    x.shadowColor = '#000d'; x.shadowBlur = 12; x.shadowOffsetY = 2; x.lineWidth = 7; x.lineJoin = 'round'; x.strokeStyle = '#120a06cc'; x.strokeText(u.ad, 256, 46); x.shadowBlur = 0; x.shadowOffsetY = 0; const g = x.createLinearGradient(0, 18, 0, 74); g.addColorStop(0, '#fffaf0'); g.addColorStop(0.45, '#fffaf0'); g.addColorStop(1, u.renk); x.fillStyle = g; x.fillText(u.ad, 256, 46);
    if (!gizliCan) {
      const o = kis(can / Math.max(1, canMax), 0, 1), X = 92, Y = 100, W = 328, H = 26; x.fillStyle = '#0a0604d0'; x.beginPath(); x.roundRect(X - 4, Y - 4, W + 8, H + 8, 7); x.fill(); x.strokeStyle = '#c9a35cb0'; x.lineWidth = 2.5; x.stroke();
      const r = o > 0.5 ? ['#a8d66a', '#4e8a24'] : o > 0.25 ? ['#f4c95a', '#b0701a'] : ['#f0705a', '#981c14'], q = x.createLinearGradient(0, Y, 0, Y + H); q.addColorStop(0, r[0]); q.addColorStop(1, r[1]); x.fillStyle = q; x.beginPath(); x.roundRect(X, Y, Math.max(3, W * o), H, 4); x.fill(); x.fillStyle = '#ffffff38'; x.fillRect(X + 2, Y + 2, Math.max(0, W * o - 4), 6);
      x.font = `800 25px ${YAZI}`; x.lineWidth = 5; x.strokeStyle = '#000b'; const y = String(Math.max(0, Math.ceil(can))); x.strokeText(y, 256, Y + 14); x.fillStyle = '#fff'; x.fillText(y, 256, Y + 14);
    } u.t.needsUpdate = true;
  }
  // Uçan sayı (hasar, +can)
  const sayilar = [];
  function sayiGoster(x, y, z, metin, renk = '#fff', boy = 1) {
    const c = document.createElement('canvas'); c.width = 384; c.height = 160; const g = c.getContext('2d'); g.font = `900 104px ${BASLIK}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.shadowColor = '#000e'; g.shadowBlur = 16; g.lineWidth = 12; g.strokeStyle = '#1a0c06e0'; g.strokeText(metin, 192, 84); g.shadowBlur = 0; g.fillStyle = renk; g.fillText(metin, 192, 84);
    const e = camera.matrixWorld.elements, yn = Math.random() < 0.5 ? -1 : 1, s = yaziSprite(c, 7); s.position.set(x + e[0] * yn * 0.38, y - 0.12, z + e[2] * yn * 0.38); Object.assign(s.userData, { t0: 0, vy: 2.3, vx: e[0] * yn * 0.55, vz: e[2] * yn * 0.55, b: boy });      // adın üstüne binmesin diye yana kayar
    s.scale.set(0.01, 0.01, 1); scene.add(s); sayilar.push(s);
  }
  function sayiKare(dt) { for (let i = sayilar.length - 1; i >= 0; i--) { const s = sayilar[i], u = s.userData; u.t0 += dt; u.vy -= 3.4 * dt; s.position.y += u.vy * dt; s.position.x += u.vx * dt; s.position.z += u.vz * dt; const k = u.t0 < 0.13 ? 1.35 * yum(u.t0 / 0.13) : 1 + 0.35 * Math.exp(-(u.t0 - 0.13) * 14); s.scale.set(1.9 * u.b * k, 0.8 * u.b * k, 1); s.material.opacity = 1 - yum((u.t0 - 0.65) / 0.45); if (u.t0 > 1.1) { scene.remove(s); s.material.map.dispose(); s.material.dispose(); sayilar.splice(i, 1); } } }
  const emojiMat = new Map();
  // altin: simge eski altın kabartma gibi tek renge çevrilir
  function emojiSprite(e, boy = 0.8, altin = false) {
    const an = e + (altin ? '#a' : ''); let m = emojiMat.get(an); if (!m) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '100px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#000b'; x.shadowBlur = 10; x.fillText(e, 64, 72);
      if (altin) { const D = x.getImageData(0, 0, 128, 128), a = D.data; for (let i = 0; i < a.length; i += 4) { const l = Math.pow((a[i] * 0.35 + a[i + 1] * 0.5 + a[i + 2] * 0.15) / 255, 0.7); a[i] = 70 + 185 * l; a[i + 1] = 42 + 186 * l; a[i + 2] = 16 + 142 * l; } x.putImageData(D, 0, 0); }
       const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.userData.paylasimli = true; m = new T.SpriteMaterial({ map: t, transparent: true, toneMapped: false, depthTest: false }); m.userData.paylasimli = true; emojiMat.set(an, m); }
    const s = new T.Sprite(m); s.scale.set(boy, boy, 1); s.layers.set(1); return s;
  }
  // Yazı levhası (masadaki eşya adları, sıra numaraları)
  function metinSprite(metin, renk = '#fff', boy = 0.5) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), f = `700 58px ${BASLIK}`; g.font = f; const w = Math.ceil(g.measureText(metin).width) + 72; c.width = w; c.height = 96; g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle';
    const a = g.createLinearGradient(0, 0, 0, 96); a.addColorStop(0, '#2a1a10e8'); a.addColorStop(1, '#120a06e8'); g.fillStyle = a; g.beginPath(); g.roundRect(4, 6, w - 8, 84, 10); g.fill(); g.strokeStyle = '#c9a35c'; g.lineWidth = 2.5; g.stroke(); g.strokeStyle = '#c9a35c50'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(11, 13, w - 22, 70, 6); g.stroke();
    g.shadowColor = '#000'; g.shadowBlur = 6; g.fillStyle = renk; g.fillText(metin, w / 2, 51); const s = yaziSprite(c, 6); s.scale.set(boy * w / 96, boy, 1); return s;
  }
  // Atılan zarın değeri: oyuncunun renginde levha, üstünde kocaman sayı
  function zarSprite(v, renk) {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 160; const r = new T.Color(renk), css = k => '#' + r.clone().multiplyScalar(k).getHexString(); g.shadowColor = '#000c'; g.shadowBlur = 12; g.shadowOffsetY = 4; g.fillStyle = '#fbf3e0'; g.beginPath(); g.roundRect(14, 12, 132, 132, 30); g.fill(); g.shadowColor = 'transparent';
    const a = g.createLinearGradient(0, 20, 0, 136); a.addColorStop(0, css(0.62)); a.addColorStop(1, css(0.30)); g.fillStyle = a; g.beginPath(); g.roundRect(23, 21, 114, 114, 22); g.fill(); g.font = `900 104px ${BASLIK}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const m = g.measureText(String(v)), y = 78 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = '#120a06'; g.strokeText(v, 80, y); g.fillStyle = '#fff'; g.fillText(v, 80, y); return yaziSprite(c, 6);
  }
  const partikul = (x, y, z, renk, sayi = 10, hiz = 3) => Efekt.parilti(x, y, z, renk, sayi, { hiz: hiz * 0.4, yuk: hiz * 0.4, yay: 0.35 });

  // ================= İksirler =================
  const GUC_EMOJI = { mana: '🔮', hiz: '🧪', can: '❤️', koruma: '🫧' }, GUC_RENK = { mana: 0xa04ae0, hiz: 0x2fc8ff, can: 0xff3a5a, koruma: 0x8af0ff };
  const guclerMap = new Map();
  const isikDisk = () => paylas('isikDisk', () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(0.3, '#8a8a8a'); r.addColorStop(0.7, '#1c1c1c'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; });
  const diskMat = (ad, renk, guc) => paylas('disk' + ad, () => new T.MeshBasicMaterial({ map: isikDisk(), color: new T.Color(renk).multiplyScalar(guc), transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
  function gucleriCiz(liste) {
    const var_ = new Set();
    liste.forEach(([id, x, z, tur]) => {
      var_.add(id); if (guclerMap.has(id)) return; const g = Alet.iksir(tur), d = new T.Mesh(paylas('diskG', () => { const q = new T.PlaneGeometry(2.6, 2.6); q.rotateX(-PI / 2); return q; }), diskMat('guc' + tur, GUC_RENK[tur], 1.1)); d.position.y = 0.035; d.renderOrder = 2; g.add(d);
      g.position.set(x, -0.75, z); g.rotation.y = Math.random() * 6; g.userData = { faz: Math.random() * 6, t: 0, tur, id }; scene.add(g); guclerMap.set(id, g); if (hazir) { Efekt.toz(x, 0.05, z, 12, { guc: 1.1, a: 0.24 }); Efekt.parilti(x, 0.6, z, GUC_RENK[tur], 14); }
    });
    guclerMap.forEach((g, id) => { if (!var_.has(id)) { Efekt.isik('guc' + id, 0, 0, 0, 0, 0); at(g, o => o.userData?.paylasimli); guclerMap.delete(id); } });
  }
  function gucleriTemizle() { gucleriCiz([]); }
  function gucKare(dt) { guclerMap.forEach((g, id) => { const u = g.userData; u.t += dt; const k = Math.min(1, u.t / 0.7); g.position.y = -0.75 * (1 - k) * (1 - k); const s = g.getObjectByName('sise'); if (s) { s.position.y = 0.315 + Math.sin(zaman * 1.7 + u.faz) * 0.012; s.rotation.y += dt * 0.5; } if (Math.random() < dt * 7) Efekt.parilti(g.position.x, 0.55, g.position.z, GUC_RENK[u.tur], 1, { yay: 0.28, hiz: 0.12, yuk: 0.7 }); Efekt.isik('guc' + id, g.position.x, 0.62, g.position.z, GUC_RENK[u.tur], geceMi ? 3.2 : 2.2, 4); }); }

  // ================= Mermiler =================
  const mermiMap = new Map(), oklar = [];
  function mermileriCiz(liste) {
    const var_ = new Set();
    liste.forEach(([id, x, z, tur, yon, y = 1.15, egim = 0]) => {
      var_.add(id); let g = mermiMap.get(id);
      if (!g) { g = new T.Group(); g.rotation.order = 'YXZ'; if (tur !== 'su' && tur !== 'ates') { const m = Silah3b.mermi(tur); m.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.add(m); g.userData.m = m; } g.position.set(x, y, z); scene.add(g); mermiMap.set(id, g); Object.assign(g.userData, { tur, id, t: 0, d: new T.Vector3(), hiz: 0 }); if (tur === 'ates') g.userData.top = Efekt.topYak(1); }
      const u = g.userData; u.hx = x; u.hz = z; u.hy = y; u.yon = yon; u.egim = egim; g.rotation.y = yon; if (tur === 'ok') g.rotation.x = -egim;
    });
    mermiMap.forEach((g, id) => { if (!var_.has(id)) { mermiMap.delete(id); if (g.userData.top) Efekt.topSondur(g.userData.top); Efekt.isik('mermi' + id, 0, 0, 0, 0, 0); if (g.userData.tur === 'ok' && okSapla(g)) return; at(g, o => o.userData?.paylasimli); } });
  }
  // Ok sütuna, duvara ya da kuma saplanıp titrer
  function okSapla(g) {
    const u = g.userData, yx = Math.sin(u.yon), yz = Math.cos(u.yon), p = g.position; let s = null;
    for (let t = 0; t < 1.6 && !s; t += 0.04) { const x = p.x + yx * t, z = p.z + yz * t; if (sutunlar.some(c => Math.hypot(c.x - x, c.z - z) < c.r * 0.86) || Math.hypot(x, z) > arenaR + 0.80) s = t; }
    const yer = Math.max(0.05, u.hy) < 0.35; if (s === null && !yer) return false; g.position.set(p.x + yx * (s ?? 0), yer ? 0.12 : u.hy, p.z + yz * (s ?? 0)); if (yer && s === null) g.rotation.x = 0.5; const o = { g, t: 0, x: g.rotation.x }; g.userData.sap = o; oklar.push(g); if (oklar.length > 14) at(oklar.shift(), q => q.userData?.paylasimli);
    if (s !== null) { Efekt.parca(g.position.x - yx * 0.1, u.hy, g.position.z - yz * 0.1, { sayi: 5, hiz: 1.4, boy: 0.014, renk: [0.5, 0.45, 0.38], vx: -yx, vz: -yz }); Efekt.toz(g.position.x - yx * 0.1, u.hy, g.position.z - yz * 0.1, 3, { a: 0.12, guc: 0.6 }); } return true;
  }
  function mermiKare(dt) {
    const k = 1 - Math.exp(-dt * 18), P = Gorsel.A.parcacik;
    mermiMap.forEach((g, id) => {
      const u = g.userData, ox = g.position.x, oy = g.position.y, oz = g.position.z; u.t += dt; g.position.x += (u.hx - ox) * k; g.position.y += (u.hy - oy) * k; g.position.z += (u.hz - oz) * k; const vx = (g.position.x - ox) / Math.max(dt, 0.004), vy = (g.position.y - oy) / Math.max(dt, 0.004), vz = (g.position.z - oz) / Math.max(dt, 0.004), p = g.position;
      if (u.tur === 'ates') {
        Efekt.topKare(u.top, p.x, p.y, p.z, vx, vy, vz, dt);
        for (let i = 0; i < 2 * P; i++) { const q = Math.random(); Efekt.alev(ox + (p.x - ox) * q - vx * 0.02, p.y, oz + (p.z - oz) * q - vz * 0.02, 1, { yay: 0.07, hiz: 0.5, yuk: 1.1, b0: 0.42, b1: 0.16, sure: 0.6, vx: vx * 0.35, vz: vz * 0.35 }); } if (Math.random() < 0.6) Efekt.duman(ox - vx * 0.05, p.y + 0.05, oz - vz * 0.05, 0.7, { a: 0.22, b0: 0.18, b1: 0.9, yuk: 0.5 }); if (Math.random() < 0.7) Efekt.kivilcim(ox, p.y, oz, 1, { hiz: 1.3, sure: 1.8 }); Efekt.isik('mermi' + id, p.x, p.y, p.z, 0xffa25a, 26, 9); }
      else if (u.tur === 'su') { for (let i = 0; i < 7 * P; i++) { const q = Math.random(); Efekt.damla(ox + (p.x - ox) * q, p.y + (Math.random() - 0.5) * 0.03, oz + (p.z - oz) * q, 1, { hiz: 0.22, boy: 0.052, a: 0.72, vx: vx * (0.78 + 0.2 * q), vy: vy * 0.6 + 0.4, vz: vz * (0.78 + 0.2 * q) }); } if (Math.random() < 0.7) Efekt.duman(p.x, p.y, p.z, 1, { renk: [0.62, 0.72, 0.80], a: 0.16, b0: 0.08, b1: 0.4, yuk: 0.1, hiz: 0.2, yay: 0.04, sure: 0.25 }); }
      else if (u.tur === 'ok') { const h = Math.hypot(vx, vy, vz); if (h > 6) Efekt.ekle(3, p.x - vx * 0.045, p.y - vy * 0.045, p.z - vz * 0.045, vx * 0.05, vy * 0.05, vz * 0.05, { renk: [1.5, 1.4, 1.2], a: 0.30, b0: 0.020, omur: 0.13, g: 0, dir: 0, uz: 1.1 }); }      // ince hava çizgisi: ok gözle takip edilebilsin
      else if (u.m) { const s = u.tur === 'lastik' ? 24 : u.tur === 'terlik' ? 15 : 11; if (u.tur === 'lastik') u.m.rotation.y += dt * s; else { u.m.rotation.x += dt * s; u.m.rotation.y += dt * 2.3; } if (u.tur === 'bomba') { if (Math.random() < 0.8) Efekt.kivilcim(p.x, p.y + 0.12, p.z, 2, { hiz: 1.2, sure: 0.8 }); Efekt.isik('mermi' + id, p.x, p.y + 0.15, p.z, 0xffb060, 3, 4); } }
    });
    oklar.forEach(g => { const s = g.userData.sap; s.t += dt; if (s.t < 0.7) g.rotation.x = s.x + Math.sin(s.t * 95) * 0.05 * Math.exp(-s.t * 7); });
  }
  function mermiPatla(x, z, tur) {
    if (tur === 'domates') Efekt.domates(x, 1.1, z); else if (tur === 'ates') { Efekt.alev(x, 0.9, z, 10, { yay: 0.2, hiz: 2, yuk: 2, b0: 0.35, b1: 0.9 }); Efekt.kivilcim(x, 1.1, z, 18, { hiz: 4 }); Efekt.duman(x, 1.2, z, 4, { a: 0.3 }); Efekt.cakma(x, 1.2, z, 0xffa25a, 30, 0.3, 8); Efekt.izBas(x, z, 0, 0.5, 0.5, 'yanik', 0.8); }
    else if (tur === 'su') Efekt.su(x, 1.1, z); else if (tur === 'bomba') return; else if (tur === 'ok') { if (!oklar.length) Efekt.parca(x, 1, z, { sekil: 'kiymik', sayi: 4, hiz: 1.6, boy: 0.014, renk: [0.4, 0.28, 0.16] }); } else { Efekt.toz(x, 1.05, z, 5, { a: 0.16, guc: 0.8 }); Efekt.parca(x, 1.05, z, { sayi: 4, hiz: 1.6, boy: 0.014, renk: [0.45, 0.42, 0.38] }); }
  }
  // Meşale ve mangal ışığı
  function atesKare() { let i = 0; atesler.forEach(a => { if (a.tur !== 'mangal') return; const t = zaman * 9 + a.no * 3.7; Efekt.isik('mangal' + a.no, a.x, a.y + 0.55, a.z, 0xffbb7c, (geceMi ? 34 : 9) * (0.86 + 0.09 * Math.sin(t) + 0.05 * Math.sin(t * 2.7)), 12); i++; }); }

  // ================= Her kare =================
  let sonT = performance.now(); const kaf = new T.Frustum(), kafM = new T.Matrix4(), kur1 = new T.Sphere(new T.Vector3(), 2.8), gizli = [];
  function ciz(dtDis) {
    const simdi = performance.now(), dt = dtDis !== undefined ? Math.min(0.05, dtDis) : Math.min(0.05, (simdi - sonT) / 1000); sonT = simdi; if (!hazir) return dt; zaman += dt;
    // rüzgâr yavaşça güçlenip hafifler
    Gorsel.ORTAK.zRuzgar.value.z = 0.75 + 0.45 * Math.sin(zaman * 0.23) + 0.25 * Math.sin(zaman * 0.61 + 1.3);
    kameraGuncelle(dt); gokAdim(); alanKare(dt); kapiKare(dt); atesKare(); gucKare(dt); mermiKare(dt); sayiKare(dt); Fizik.guncelle(dt);
    Insan.canlilar.forEach(h => { if (h.parent && h.visible && !h.userData.locada) Efekt.izle(h, dt); });
    Efekt.guncelle(dt, camera); if (typeof Seyirci !== 'undefined') Seyirci.guncelle(dt, camera, zaman);
    // görünmeyen kişileri çizme, uzaktakileri sade çiz
    kaf.setFromProjectionMatrix(kafM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); gizli.length = 0;
    Insan.canlilar.forEach(h => { if (!h.visible || !h.parent) return; kur1.center.copy(h.position); kur1.center.y += 1; if (!kaf.intersectsSphere(kur1)) { h.visible = false; gizli.push(h); return; } Insan.ayrinti(h, camera.position.distanceTo(h.position)); });
    Gorsel.ciz(scene, camera, dt); gizli.forEach(h => { h.visible = true; });
    return dt;
  }
  function cosku(k) { if (typeof Seyirci !== 'undefined') Seyirci.cosku(k); }

  return {
    kur, arenaKur, takimRenkleri, alanGuncelle, at, paylas, yorunge, yorungeAl, elle, kameraSifirla, metinSprite, zarSprite, sars, zemindeNokta, etiketYap, etiketCiz, partikul, sayiGoster, emojiSprite, ucur, kapiAc, perde, diskMat, isikDisk,
    gece, saatIlerle, saatIste, get geceMi() { return geceMi; }, gucleriCiz, gucleriTemizle, mermileriCiz, mermiPatla, ciz, cosku, GUC_EMOJI, GUC_RENK, hazirSozu,
    yuklemeDinle(f) { yukD = f; if (yukSon) f(...yukSon); }, set sinema(f) { sinema = f; }, get sinema() { return sinema; }, set fov(x) { fovH = x; }, get hazir() { return hazir; }, get bilgi() { return B; }, get R() { return arenaR; }, get zaman() { return zaman; }, get sutunlar() { return sutunlar; },
    get scene() { return scene; }, get camera() { return camera; }, get bellek() { return Gorsel.ren.info.memory; },
  };
})();
