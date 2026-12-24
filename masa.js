// =============================================================
// Zarena Savaşları - EŞYA SEÇİM MASASI (sürüm 23)
// Oyuncular meşe ziyafet masasının arkasında durur. Zarlar gerçek fizikle atılır, seker, yuvarlanır.
// Eşyalar masaya düşer; seçilen eşya havada dönerek sahibine uçar.
// =============================================================

const Masa = (() => {
  const T = THREE, MASA_Y = 0.92, ZY = Alet.ZK / 2;
  let grup = null, n = 0, W = 4, D = 1.6, mumlar = [];
  const yerler = [], zarlar = new Map(), depo = new Map();       // zarlar: no → { m, Z, t, ... }
  let esyalar = [];                                              // [{ g, i, id, t0, alindi, ucus }]
  let yaziK = 1;                                                 // eşya adlarının boyu: küçük ekranda büyür
  // Büyüyen adlar yan yana sığsın diye bir aşağıda bir yukarıda durur
  function adYerlestir(e) { const cift = esyalar.length > 5 || e.adet > 5, k = cift ? 1 + (yaziK - 1) * 0.45 : yaziK, b = 0.165 * k; e.et.scale.set(b * e.oran, b, 1); e.et.position.y = MASA_Y + e.adY + (k - 1) * (0.10 + (cift ? 0 : (e.i % 2) * 0.34)); }
  function yaziBoy(k) { yaziK = k; esyalar.forEach(e => { if (e.et && !e.bitti) adYerlestir(e); }); }

  // ================= Masa =================
  function kur(oyuncuSayisi) {
    temizle(); n = oyuncuSayisi;
    const sut = n <= 5 ? n : Math.ceil(n / 2), sat = Math.ceil(n / sut); W = Math.max(3.4, sut * 1.3 + 1.0); D = sat === 1 ? 1.9 : 2.7;
    const k = W.toFixed(2) + '|' + D; if (!depo.has(k)) depo.set(k, Alet.masa(W, D, MASA_Y)); grup = depo.get(k); Sahne.scene.add(grup);
    mumlar = (grup.userData.mumlar || []).map(m => Efekt.atesYak({ x: m[0], y: m[1] - 0.004, z: m[2], en: 0.032, boy: 0.062, guc: 0.9 }));
    // Oyuncuların duruş yerleri: masanın arkasında yay şeklinde
    yerler.length = 0; const ara = 1.25; let r = D / 2 + 1.1, adim = ara / r; while (adim * (n - 1) > Math.PI * 1.15) { r += 0.3; adim = ara / r; }
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i - (n - 1) / 2) * adim; let x = Math.sin(a) * r * Math.max(1, W / 2 / r + 0.2), z = Math.cos(a) * r;
      if (Math.abs(x) < W / 2 + 0.4) z = Math.min(z, -D / 2 - 0.75); yerler.push({ x, z, yon: Math.atan2(-x, -z) });
    }
  }
  function temizle() {
    grup?.removeFromParent(); grup = null; mumlar.forEach(Efekt.atesSondur); mumlar = [];
    zarlar.forEach(z => { z.m.removeFromParent(); Sahne.at(z.et); }); zarlar.clear(); esyalar.forEach(esyaAt); esyalar = [];
  }
  function esyaAt(e) { Sahne.at(e.et); e.g.removeFromParent(); e.g.traverse(o => { if (o.isMesh && o.userData.gecici) o.geometry.dispose(); }); }
  const yer = no => yerler[no] || { x: 0, z: -2, yon: 0 }, masaKenar = () => ({ W, D, y: MASA_Y });

  // ================= Zarlar =================
  const kis = (x, a, b) => Math.max(a, Math.min(b, x));
  function zarAt(no, v, renk, hemen) {
    const eski = zarlar.get(no); if (eski) { eski.m.removeFromParent(); Sahne.at(eski.et); }
    const m = Alet.zar(renk), p = yer(no); Sahne.scene.add(m);
    // oyuncunun önündeki hedef; atış elinin olduğu yerden başlar
    const hx = kis(p.x * 0.85, -W / 2 + 0.55, W / 2 - 0.55), hz = kis(p.z + 1.95, -D / 2 + 0.5, D / 2 - 0.5), dx = hx - p.x, dz = hz - p.z, L = Math.hypot(dx, dz) || 1, yon = { x: dx / L, z: dz / L };
    const bas = new T.Vector3(p.x + yon.x * 0.46 - yon.z * 0.10, 1.24, p.z + yon.z * 0.46 + yon.x * 0.10), dolu = [...zarlar.entries()].filter(([k, z]) => k !== no && z.kalkis === undefined).map(([, z]) => z.son);
    const z = { m, v, t: hemen ? 99 : -0.27, et: null, ses: !hemen, c: 0 };
    if (!hemen) z.Z = Fizik.zarHesapla({ kenar: Alet.ZK, sayi: v, p: bas, yon, hiz: kis(L * 1.32, 1.6, 3.2), ortam: { y: 0, masa: { W, D, y: MASA_Y } }, uygun: (x, q) => Math.hypot(x - hx, q - hz) < 0.42 && dolu.every(s => Math.hypot(s.x - x, s.z - q) > Alet.ZK * 1.5) });
    if (z.Z) { z.son = z.Z.son.clone(); m.visible = false; }
    else { z.son = new T.Vector3(hx, MASA_Y + ZY + 0.004, hz); z.t = 99; m.position.copy(z.son); m.quaternion.setFromAxisAngle(new T.Vector3(0, 1, 0), Math.random() * 6.28).multiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(...Fizik.YUZ[v]), new T.Vector3(0, 1, 0))); }
    zarlar.set(no, z); return z;
  }
  function zarKaldir(nolar) { nolar.forEach(no => { const z = zarlar.get(no); if (z) z.kalkis = 0; }); }
  function zarlariTopla() { zarlar.forEach(z => { z.kalkis = z.kalkis ?? 0; }); }
  function siraGoster(sira) {
    sira.forEach((no, k) => { const z = zarlar.get(no); if (!z) return; Sahne.at(z.et); z.et = Sahne.metinSprite(`${k + 1}.`, k === 0 ? '#ffd98a' : '#f4ead8', 0.24); z.et.position.copy(z.son).add(new T.Vector3(0, 0.32, 0)); Sahne.scene.add(z.et); });
  }

  // ================= Eşyalar =================
  const diskG = () => Sahne.paylas('vurguDiskG', () => { const q = new T.PlaneGeometry(1.5, 1.5); q.rotateX(-Math.PI / 2); return q; });
  function esyalariCikar(idler, alinan, hemen, kor) {
    esyalar.forEach(esyaAt); esyalar = [];
    idler.forEach((id, i) => {
      if (alinan && alinan[i] !== undefined) { esyalar.push({ g: new T.Group(), i, id, alindi: true, bitti: true }); return; }
      const x = Esya.al(id), y = Motor.esyaYeri(i, idler.length), g = new T.Group(); g.position.set(y.x, MASA_Y + 0.003, y.z);
      g.add(Alet.kaide(kor ? 0 : x.p)); const model = kor ? Alet.gizli() : Insan.vitrin(id); model.position.y = 0.055; if (!kor) model.scale.multiplyScalar(1.35); g.add(model);
      // değerli eşyanın altında altın ışık; seçilince parlayan daire
      const efsane = x.p >= 8 && !kor, disk = new T.Mesh(diskG(), new T.MeshBasicMaterial({ map: Sahne.isikDisk(), color: 0x000000, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); disk.position.y = 0.062; disk.renderOrder = 2; g.add(disk);
      const ys = Math.max(1, Math.round(x.p / 2)), et = Sahne.metinSprite(kor ? '★'.repeat(ys) + '☆'.repeat(5 - ys) : x.ad, kor || efsane ? '#ffd98a' : '#f6eee0', 0.165); et.position.set(y.x, MASA_Y + (kor ? 0.78 : 0.92), y.z); et.visible = !!hemen; Sahne.scene.add(et);
      g.visible = !!hemen; g.userData = { model, i }; Sahne.scene.add(g); const e = { g, i, id, t0: hemen ? 9 : -i * 0.16, alindi: false, model, et, disk, efsane, y0: g.position.y, vur: 0, vk: 0, faz: i * 1.7, adet: idler.length, oran: et.scale.x / et.scale.y, adY: kor ? 0.78 : 0.92 }; esyalar.push(e); adYerlestir(e);
    });
  }
  function esyaUcur(i, no, bitince) {
    const e = esyalar.find(x => x.i === i); if (!e || e.alindi) { bitince && bitince(); return; }
    e.alindi = true; e.et.visible = false; e.disk.visible = false; const p = yer(no), s = new T.Vector3(p.x, 1.25, p.z), b = e.g.position.clone(), sure = 0.62; e.g.children[0].visible = false; e.g.visible = true;
    e.ucus = { t: 0, sure, bas: b, v: new T.Vector3((s.x - b.x) / sure, (s.y - b.y) / sure + 0.5 * 9.81 * sure, (s.z - b.z) / sure), son: s, bitince }; Efekt.toz(b.x, MASA_Y + 0.05, b.z, 4, { a: 0.10, guc: 0.5 });
  }
  function vurgula(i) { esyalar.forEach(e => { e.vurgu = e.i === i && !e.alindi; }); }
  // Ekrandaki noktada hangi eşya var?
  const ray = new T.Raycaster(), v2 = new T.Vector2(), kutu = new T.Box3(), v4 = new T.Vector3();
  function esyaBul(cx, cy) {
    v2.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(v2, Sahne.camera); let en = -1, enD = 1e9;
    esyalar.forEach(e => { if (e.alindi || !e.g.parent) return; if (!e.kutu) e.kutu = new T.Box3().setFromObject(e.model).translate(v4.copy(e.g.position).negate()).expandByScalar(0.08); kutu.copy(e.kutu).translate(e.g.position); kutu.min.y = Math.min(kutu.min.y, MASA_Y); const h = ray.ray.intersectBox(kutu, v4); if (h) { const d = h.distanceTo(ray.ray.origin); if (d < enD) { enD = d; en = e.i; } } });
    return en;
  }
  // Ekrandaki noktanın masa yüzeyindeki yeri (imleçler için)
  const duzlem = new T.Plane(new T.Vector3(0, 1, 0), -MASA_Y), v3 = new T.Vector3();
  function masadaNokta(cx, cy) { v2.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(v2, Sahne.camera); return ray.ray.intersectPlane(duzlem, v3) ? { x: v3.x, z: v3.z } : null; }
  function ekranda(x, z) { const v = new T.Vector3(x, MASA_Y + 0.05, z).project(Sahne.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, onde: v.z < 1 }; }

  // ================= Her kare =================
  const DUS = 0.55, DT = Math.sqrt(2 * DUS / 9.81), ZIP = 0.20 * 9.81 * DT;      // düşüş yüksekliği, süresi, ilk sekme hızı
  function guncelle(dt, sesler) {
    zarlar.forEach((z, no) => {
      if (z.kalkis !== undefined) { z.kalkis += dt; const k = Math.min(1, z.kalkis / 0.35), p = yer(no); if (z.et) z.et.visible = false; z.m.position.set(z.son.x + (p.x - z.son.x) * k, z.son.y + Math.sin(k * Math.PI) * 0.35, z.son.z + (p.z - z.son.z) * k); z.m.rotateX(dt * 9); if (k >= 1) { z.m.removeFromParent(); Sahne.at(z.et); zarlar.delete(no); } return; }
      if (z.t >= 98 || !z.Z) return; z.t += dt; if (z.t < 0) return; z.m.visible = true; Fizik.zarOku(z.Z, z.t, z.m.position, z.m.quaternion);
      while (z.c < z.Z.carp.length && z.Z.carp[z.c][0] <= z.t) { const h = z.Z.carp[z.c][1]; if (z.ses) { if (h > 1.1) sesler.zarDus(h, z.m.position); else sesler.zarTik(h, z.m.position); } if (h > 1.2) Efekt.toz(z.m.position.x, MASA_Y + 0.02, z.m.position.z, 1.5, { a: 0.07, guc: 0.3 }); z.c++; }
      if (z.t > z.Z.sure) z.t = 99;
    });
    const zaman = Sahne.zaman;
    for (const e of esyalar) {
      if (e.bitti) continue;
      if (e.ucus) {
        const u = e.ucus; u.t += dt; const t = Math.min(u.t, u.sure); e.g.position.set(u.bas.x + u.v.x * t, u.bas.y + u.v.y * t - 0.5 * 9.81 * t * t, u.bas.z + u.v.z * t); e.g.rotation.set(t * 7, t * 9, 0); e.g.scale.setScalar(1 - 0.35 * t / u.sure);
        if (u.t >= u.sure) { e.bitti = true; esyaAt(e); Efekt.toz(u.son.x, u.son.y, u.son.z, 5, { a: 0.10, guc: 0.7 }); u.bitince && u.bitince(); } continue;
      }
      e.t0 += dt; if (e.t0 < 0) continue; e.g.visible = true; let y = 0;
      if (e.t0 < DT) y = DUS - 0.5 * 9.81 * e.t0 * e.t0; else { const t = e.t0 - DT; if (!e.indi) { e.indi = true; if (e.t0 < 2) { sesler.cik(e.g.position); Efekt.toz(e.g.position.x, MASA_Y + 0.03, e.g.position.z, 7, { a: 0.13, guc: 0.6, hiz: 1.1, yuk: 0.4 }); if (e.efsane) Efekt.parilti(e.g.position.x, MASA_Y + 0.4, e.g.position.z, 0xffc040, 16, { yay: 0.4 }); } } y = Math.max(0, ZIP * t - 0.5 * 9.81 * t * t); if (t > 0.1 && !e.et.visible) e.et.visible = true; }
      e.vk += ((e.vurgu ? 1 : 0) - e.vk) * Math.min(1, dt * 10); e.g.position.y = e.y0 + y + 0.0; e.model.position.y = 0.055 + e.vk * (0.07 + 0.012 * Math.sin(zaman * 3)); e.model.rotation.y += ((e.vurgu ? 1.5 : 0) + 0.28 * Math.cos(zaman * 0.6 + e.faz)) * dt; e.g.scale.setScalar(1 + 0.05 * e.vk);
      const g = (e.efsane ? 0.30 + 0.08 * Math.sin(zaman * 2 + e.faz) : 0) + e.vk * 0.85; e.disk.visible = g > 0.01; e.disk.material.color.setRGB(1.0 * g, 0.62 * g, 0.20 * g); if (e.efsane && Math.random() < dt * 2.2) Efekt.parilti(e.g.position.x, MASA_Y + 0.35, e.g.position.z, 0xffc040, 1, { yay: 0.3, hiz: 0.08, yuk: 0.4 });
    }
  }

  return { kur, temizle, yaziBoy, yer, zarAt, zarKaldir, zarlariTopla, siraGoster, esyalariCikar, esyaUcur, vurgula, esyaBul, masadaNokta, ekranda, guncelle, masaKenar, get zarSay() { return zarlar.size; }, MASA_Y };
})();
