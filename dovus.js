// =============================================================
// Zarena Savaşları - DÖVÜŞ GÖRÜNTÜSÜ (sürüm 23)
// Vuruş anı, devrilme, elden fırlayan silah ve başlık, tuzaklar, ödül sandığı, meteor,
// güçlendirme havası, ayak sesi / toz, giriş ve yenilgi kamerası, açılıştaki antrenman.
// Oyunun kurallarına dokunmaz; motorun söylediğini gerçekçi gösterir.
// =============================================================

const Dovus = (() => {
  const T = THREE, PI = Math.PI, kis = (x, a, b) => Math.max(a, Math.min(b, x)), yum = x => { x = kis(x, 0, 1); return x * x * (3 - 2 * x); }, rn = a => (Math.random() - 0.5) * 2 * a;
  const v1 = new T.Vector3(), v2 = new T.Vector3(), q1 = new T.Quaternion(), s1 = new T.Vector3();
  let R = 16, sutunlar = [];

  // ---------- Zamanlı işler (oyun duraksa bile doğru sırada) ----------
  const isler = []; function sonra(t, f) { if (t <= 0) f(); else isler.push({ t, f }); }
  function islerKare(dt) { const L = []; for (let i = isler.length - 1; i >= 0; i--) if ((isler[i].t -= dt) <= 0) L.unshift(isler.splice(i, 1)[0]); L.sort((a, b) => a.t - b.t).forEach(x => x.f()); }   // zamanı önce gelen önce çalışır

  // ================= Malzeme sesleri =================
  const METAL = new Set(['celik', 'demir', 'agir', 'tava']), TAHTA = new Set(['tahta', 'gitar', 'saman']);
  const tur = s => (METAL.has(s) ? 'metal' : TAHTA.has(s) ? 'tahta' : 'et');
  const silahSes = v => v?.h.userData.kilik?.silah?.ses || 'yumruk', kalkanSes = v => v?.h.userData.kilik?.kalkan?.ses || null;
  // Silahın kendine has vuruş izi
  const HAS = {
    'silah.tuy': (p, y) => Efekt.tuy(p.x, p.y, p.z, 7), 'silah.supurge': (p, y) => Efekt.parca(p.x, p.y, p.z, { sekil: 'kiymik', sayi: 9, hiz: 2.2, boy: 0.02, renk: [0.72, 0.56, 0.26], vx: y.x, vz: y.z }),
    'silah.oklava': p => Efekt.toz(p.x, p.y, p.z, 9, { renk: [0.92, 0.90, 0.86], a: 0.3, guc: 1.1, hiz: 1.1 }), 'silah.baget': p => { Efekt.parca(p.x, p.y, p.z, { sayi: 10, hiz: 2, boy: 0.012, renk: [0.72, 0.50, 0.24] }); Efekt.toz(p.x, p.y, p.z, 3, { renk: [0.85, 0.76, 0.6], a: 0.2 }); },
    'silah.balik': (p, y) => Efekt.damla(p.x, p.y, p.z, 16, { hiz: 2.4, vx: y.x * 2, vz: y.z * 2, boy: 0.018 }), 'silah.buzkilic': p => Efekt.buz(p.x, p.y, p.z, 9),
    'silah.vampir': p => Efekt.parilti(p.x, p.y, p.z, 0xff1028, 12, { yay: 0.2 }), 'silah.gitar': (p, y) => Efekt.parca(p.x, p.y, p.z, { sekil: 'kiymik', sayi: 8, hiz: 2.6, boy: 0.024, renk: [0.55, 0.28, 0.10], vx: y.x, vz: y.z }),
    'silah.asa': p => Efekt.alev(p.x, p.y, p.z, 5, { yay: 0.15, b0: 0.2, b1: 0.5 }),
  };

  // ================= Vuruş =================
  // o: { v (vurulan), yon {x,z}, dmg, blk, mana, itme, sal (saldıran) , mermi, gec (sn), benMi, benVurdum, renk }
  function vurus(o) {
    const guc = kis(0.35 + o.dmg / 30 + (o.itme || 2) * 0.05, 0.4, 1.7) * (o.mana ? 1.25 : 1);
    sonra(o.gec || 0, () => {
      const h = o.v.h, p = h.position; if (!h.parent) return; const y = o.yon, c = { x: p.x - y.x * (o.blk ? 0.42 : 0.24), y: p.y + 1.12 + Math.random() * 0.34, z: p.z - y.z * (o.blk ? 0.42 : 0.24) };
      Insan.darbe(h, { x: y.x, z: y.z, guc, blk: o.blk });
      Sahne.sayiGoster(p.x, p.y + 2.05, p.z, '-' + o.dmg, o.renk || '#fff', (o.mana ? 1.3 : 1) * 0.6);
      const ss = o.mermi ? { ok: 'celik', tas: 'tas', bomba: 'domates' }[o.mermi] || o.mermi : silahSes(o.sal), ks = o.blk ? kalkanSes(o.v) : null, sk = o.sal?.kusam?.silah;
      if (o.blk) {
        const kt = ks ? tur(ks) : 'et', st = tur(ss); Efekt.carpma(c.x, c.y, c.z, kt === 'metal' && st !== 'metal' ? 'tahta' : kt === 'metal' ? 'metal' : ks ? 'tahta' : 'et', guc * 0.8, y.x, y.z); if (ks === 'kumas') Efekt.tuy(c.x, c.y, c.z, 8); Ses.blok(ks || 'kol', c, guc);
        Efekt.toz(p.x, 0.05, p.z, 4, { vx: y.x * 1.4, vz: y.z * 1.4, a: 0.16 });
      } else {
        Efekt.carpma(c.x, c.y, c.z, 'et', guc, y.x * 1.6, y.z * 1.6); if (tur(ss) === 'metal' && o.v.st?.zirh > 0.2) { Efekt.kivilcim(c.x, c.y, c.z, 7, { hiz: 3.4, vx: y.x, vz: y.z }); Ses.blok('celik', c, 0.35); } Ses.vur(guc, ss, c);
      }
      if (o.mermi === 'su') Efekt.su(c.x, c.y, c.z, y.x * 2, y.z * 2); else if (!o.mermi) HAS[sk]?.(c, y);
      if (o.mana) { Efekt.parilti(c.x, c.y, c.z, 0xa040ff, 18, { yay: 0.25, hiz: 1.6, guc: 1.3 }); Efekt.cakma(c.x, c.y, c.z, 0xa050ff, 14, 0.22, 6); }
      if (o.benMi) Sahne.sars(o.blk ? 0.10 : 0.16 + guc * 0.10); else if (o.benVurdum) Sahne.sars(0.03 + guc * 0.045);
    });
  }
  // Yere serilme: vuruş yönüne savrulur, başlığı uçabilir
  function devrilme(o) {
    const v = o.v, h = v.h, g = kis(1.5 + (o.itme || 2) * 0.33 + (o.mana ? 0.9 : 0), 1.5, 4.8), y = o.yon; v.olGec = o.gec || 0;
    Insan.devir(h, { x: y.x * g + rn(0.3), z: y.z * g + rn(0.3), y: 0.55 + Math.random() * 0.6 + g * 0.14 });
    const kafa = v.kusam?.kafa; if (kafa && Math.random() < 0.8) { v.sapkaUctu = true; sonra(v.olGec + 0.03, () => { if (h.parent) baslikUcur(v, kafa, y, g); }); }
    sonra(v.olGec, () => { Efekt.toz(h.position.x, 0.05, h.position.z, 8, { vx: y.x * 1.8, vz: y.z * 1.8, a: 0.2, guc: 1.1 }); });
  }
  const ucanlar = [];
  const ortam = () => ({ y: 0, engel: sutunlar, sinir: R + 0.7, yumusak: 1 });
  const yereVur = (K, hz, s) => { if (hz < 0.8) return; const p = K.B.p; Efekt.toz(p.x, 0.04, p.z, Math.min(5, hz * 1.3), { a: 0.13, guc: 0.6 }); if (typeof Ses !== 'undefined') Ses.dustu(s, p, Math.min(1, hz / 4)); };
  function baslikUcur(v, id, y, g) {
    const b = v.h.userData.kemik[Insan.K.bas]; b.updateWorldMatrix(true, false); b.matrixWorld.decompose(v1, q1, s1); const n = Insan.kafaYap(id); Sahne.scene.add(n);
    v.kusamGor = { ...v.kusam }; delete v.kusamGor.kafa; Insan.giydir(v.h, v.kusamGor); const p = v1.clone(); p.y += 0.02;
    const K = Fizik.birak(n, { p, q: q1.clone(), v: new T.Vector3(y.x * g * 0.75 + rn(0.7), 1.6 + Math.random() * 1.2, y.z * g * 0.75 + rn(0.7)), w: new T.Vector3(rn(7), rn(5), rn(7)), ad: 'kafa' + id, kutle: 1.2, se: 0.25, sf: 0.6, ortam: ortam(), olay: (K, hz) => yereVur(K, hz, 'demir') }); ucanlar.push({ n, K });
    if (ucanlar.length > 10) { const u = ucanlar.shift(); Fizik.sil(u.K); Sahne.at(u.n); }
  }

  // ================= Yerdeki silah ve kalkanlar =================
  const yerde = new Map(), diskG = () => Sahne.paylas('yerDiskG', () => { const g = new T.PlaneGeometry(1.7, 1.7); g.rotateX(-PI / 2); return g; });
  function yerdeCiz(liste, kisiler) {
    const var_ = new Set();
    liste.forEach(([id, x, z, esya]) => {
      var_.add(id); if (yerde.has(id)) return; const e = Esya.al(esya); if (!e) return;
      const silah = e.yuva === 'silah', n = silah ? Insan.silahYap(e) : Insan.kalkanYap(e); n.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
      // kimin elinden düştü?
      let sahip = null, enD = 2.4; kisiler?.forEach(v => { if (v.kusam?.[e.yuva] !== esya || v.trib) return; const d = Math.hypot(v.h.position.x - x, v.h.position.z - z); if (d < enD) { enD = d; sahip = v; } });
      const y = { id, esya, x, z, n, silah, t: 0, K: null }; yerde.set(id, y);
      y.disk = new T.Mesh(diskG(), Sahne.diskMat('yer', 0xffb648, 0.42)); y.disk.position.set(x, 0.03, z); y.disk.renderOrder = 2; y.disk.visible = false; Sahne.scene.add(y.disk);
      y.sp = Sahne.emojiSprite(e.emoji, 0.34, true); y.sp.position.set(x, 0.85, z); y.sp.visible = false; Sahne.scene.add(y.sp);
      // ödül sandığından mı çıktı? kapak açılınca havaya fırlar, önüne düşer
      const sn = [ek?.sandik, ek?.giden].find(s => s && Math.hypot(s.g.position.x - x, s.g.position.z - z) < 0.3 && !(s.acildi > 0.6)); if (sn) { const a = sn.g.rotation.y; y.x = x + Math.sin(a) * 0.78; y.z = z + Math.cos(a) * 0.78; y.disk.position.set(y.x, 0.03, y.z); y.sp.position.set(y.x, 0.85, y.z); }
      sonra(sn ? 0.16 : sahip?.olu ? 0.11 : 0, () => {
        if (!yerde.has(id)) return; if (sn) { Sahne.scene.add(n); y.K = Fizik.birak(n, { p: new T.Vector3(x, 0.55, z), q: new T.Quaternion().setFromAxisAngle(v1.set(0, 1, 0), Math.random() * 6.28), v: new T.Vector3((y.x - x) * 1.18, 4.0, (y.z - z) * 1.18), w: new T.Vector3(rn(4), rn(5), rn(4)), ad: 'yer' + esya, kutle: silah ? 1.6 : 3, se: 0.2, sf: 0.7, ortam: ortam(), olay: (K, hz) => yereVur(K, hz, Silah3b.kilikSes?.(esya) || 'demir') }); return; }
        const p = new T.Vector3(x, 0.75, z), q = new T.Quaternion().setFromAxisAngle(v1.set(1, 0, 0), PI / 2 + rn(0.4)).premultiply(q1.setFromAxisAngle(v2.set(0, 1, 0), Math.random() * 6.28)); let vy = 0;
        const el = sahip && (silah ? sahip.h.userData.silah : sahip.h.userData.kalkan); if (el) { const m = el.children[0]?.isObject3D && !silah ? el.children[0] : el; m.updateWorldMatrix(true, false); m.matrixWorld.decompose(p, q, s1); vy = 1.0 + Math.random() * 0.9; }
        const y0 = Math.max(0.1, p.y - 0.05), t = (vy + Math.sqrt(vy * vy + 2 * 9.81 * y0)) / 9.81; Sahne.scene.add(n);
        y.K = Fizik.birak(n, { p, q, v: new T.Vector3(kis((x - p.x) / t, -3, 3), vy, kis((z - p.z) / t, -3, 3)), w: new T.Vector3(rn(5), rn(6), rn(5)), ad: 'yer' + esya, kutle: silah ? 1.6 : 3, se: 0.22, sf: 0.65, ortam: ortam(), olay: (K, hz) => yereVur(K, hz, Silah3b.kilikSes?.(esya) || 'demir') });
      });
    });
    yerde.forEach((y, id) => { if (var_.has(id)) return; yerde.delete(id); if (y.K) Fizik.sil(y.K); at2(y.disk); y.sp.removeFromParent(); alindi(y, kisiler); });
  }
  const at2 = o => o.removeFromParent(), giden = [];
  // Yerden alınan eşya alan kişinin eline doğru kalkar
  function alindi(y, kisiler) {
    let en = null, d0 = 2.2; kisiler?.forEach(v => { if (v.olu || v.trib) return; const d = Math.hypot(v.h.position.x - y.n.position.x, v.h.position.z - y.n.position.z); if (d < d0) { d0 = d; en = v; } });
    if (!en || !y.n.parent) { Sahne.at(y.n); return; } giden.push({ n: y.n, v: en, t: 0, p: y.n.position.clone(), q: y.n.quaternion.clone() }); Efekt.toz(y.n.position.x, 0.04, y.n.position.z, 4, { a: 0.14 });
  }
  function yerdeKare(dt, kam) {
    yerde.forEach(y => { y.t += dt; const u = Math.hypot(kam.position.x - y.x, kam.position.z - y.z), dr = !y.K || y.K.B.uyku || y.t > 1.6; y.disk.visible = dr; y.sp.visible = dr && u < 9; y.sp.position.y = 0.82 + Math.sin(Sahne.zaman * 2.2 + y.id) * 0.03; if (dr && Math.random() < dt * 1.6) Efekt.parilti(y.x, 0.12, y.z, 0xffc050, 1, { yay: 0.45, hiz: 0.06, yuk: 0.35 }); });
    for (let i = giden.length - 1; i >= 0; i--) { const g = giden[i]; g.t += dt; const k = yum(g.t / 0.16), e = g.v.h.userData.kemik[Insan.K.elR]; e.getWorldPosition(v1); g.n.position.lerpVectors(g.p, v1, k); if (g.t > 0.16) { Sahne.at(g.n); giden.splice(i, 1); } }
  }

  // ================= Tuzaklar, sandık, meteor =================
  let ek = null;
  function ekstraTemizle() { if (!ek) return; ek.ates.forEach(Efekt.atesSondur); ek.vent.forEach((o, i) => Efekt.isik('vent' + i, 0, 0, 0, 0, 0)); Efekt.isik('sandik', 0, 0, 0, 0, 0); ek.met.forEach((m, id) => { Efekt.topSondur(m.top); Efekt.isik('met' + id, 0, 0, 0, 0, 0); }); ek.g.children.slice().forEach(o => Sahne.at(o)); ek.g.removeFromParent(); ek = null; }
  function ekstraKur(tz, r) {
    ekstraTemizle(); const g = new T.Group(); Sahne.scene.add(g); ek = { g, tz, bicak: null, vent: [], sandik: null, met: new Map(), ates: [], bt: 0 }; if (!tz) return;
    if (tz.tur === 'bicak') { ek.bicak = Alet.bicak(tz.L); g.add(ek.bicak); }
    else if (tz.tur === 'ates') tz.ventler.forEach(v => { const n = Alet.vent(); n.position.set(v.x, 0, v.z); g.add(n); const d = new T.Mesh(diskG(), Sahne.diskMat('vent' + ek.vent.length, 0xff5a14, 0)); d.scale.setScalar(Motor.ATES_R * 2.5 / 1.7); d.position.set(v.x, 0.05, v.z); d.renderOrder = 2; g.add(d); const a = Efekt.atesYak({ x: v.x, y: 0.0, z: v.z, en: 1.9, boy: 0.01, guc: 0, gor: false, taban: 0.45 }); ek.ates.push(a); ek.vent.push({ v, d, a, k: 0, eski: 0 }); });
  }
  function sandikCiz(sd) {
    if (!ek) return; if (ek.sandik) { const s = ek.sandik; if (sd && sd[0] === s.id) return; s.acildi = 0; ek.sandik = null; ek.giden = s; const p = s.g.position; Efekt.parilti(p.x, 0.7, p.z, 0xffc040, 40, { yay: 0.4, hiz: 1.4, yuk: 2.4 }); Efekt.cakma(p.x, 0.9, p.z, 0xffc860, 34, 0.7, 9); Efekt.isik('sandik', 0, 0, 0, 0, 0); }
    if (!sd) return; const g = Alet.sandik(); g.position.set(sd[1], 9, sd[2]); g.rotation.y = Math.random() * 6; g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); ek.g.add(g); ek.sandik = { id: sd[0], g, vy: 0, indi: false };
  }
  function meteorCiz(liste) {
    if (!ek) return; const var_ = new Set();
    liste.forEach(([id, x, z, t]) => { var_.add(id); const m = ek.met.get(id); if (m) { m.t = t; return; } const g = Alet.meteor(), d = new T.Mesh(diskG(), new T.MeshBasicMaterial({ map: Sahne.isikDisk(), color: 0x000000, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); d.scale.setScalar(4.2 / 1.7); d.position.set(x, 0.05, z); d.renderOrder = 2; const a = Math.random() * 6.28; ek.g.add(g, d); ek.met.set(id, { g, d, top: Efekt.topYak(2.3), x, z, t, t0: Math.max(0.5, t), ax: Math.sin(a) * 5, az: Math.cos(a) * 5, w: new T.Vector3(rn(5), rn(5), rn(5)) }); });
    ek.met.forEach((m, id) => { if (!var_.has(id)) { Efekt.topSondur(m.top); Sahne.at(m.g); Sahne.at(m.d); ek.met.delete(id); Efekt.isik('met' + id, 0, 0, 0, 0, 0); } });
  }
  function ekstraKare(dt, A) {
    if (!ek || !A) return; const tz = ek.tz, P = Gorsel.A.parcacik, zt = Sahne.zaman;
    if (ek.bicak) { const k = ek.bicak.userData.kol, on = k.rotation.y, a = A.tz * tz.hiz; k.rotation.y = a; const hz = Math.abs(a - on) / Math.max(dt, 0.004); if (hz > 0.05 && hz < 30) for (const s of [0, PI]) { const r = tz.L * (0.55 + Math.random() * 0.45); if (Math.random() < dt * 16) Efekt.toz(Math.sin(a + s) * r, 0.04, Math.cos(a + s) * r, 1, { a: 0.10, guc: 0.8, vx: Math.cos(a + s) * hz * r * 0.10 * Math.sign(tz.hiz), vz: -Math.sin(a + s) * hz * r * 0.10 * Math.sign(tz.hiz) }); } ek.bt += Math.abs(a - on); if (ek.bt > PI) { ek.bt = 0; Ses.savur?.(true, { x: 0, y: 1, z: 0 }, 0.5); } }
    ek.vent.forEach((o, i) => {
      const d = A.f === 'savas' ? Motor.atesDurum(o.v, A.tz) : 0, h = d === 2 ? 1 : d === 1 ? 0.16 : 0; o.k += (h - o.k) * Math.min(1, dt * (h > o.k ? 9 : 5)); const g = o.k, a = o.a; a.gor = g > 0.02; a.guc = Math.min(1, 0.35 + g); a.boy = 3.7 * g + 0.12; a.en = 1.2 + 1.2 * g; a.duman = g > 0.5 ? 1.4 : 0;
      const t = 0.85 + 0.15 * Math.sin(zt * 23 + i * 2) * Math.sin(zt * 13); o.d.material.color.setRGB(1.0 * g * t * 1.2 + (d === 1 ? 0.35 : 0), 0.26 * g * t * 1.2 + (d === 1 ? 0.08 : 0), 0.03 * g); Efekt.isik('vent' + i, o.v.x, 1.2, o.v.z, 0xffb26c, g > 0.03 ? 64 * g * t : 0, 13);
      if (d === 2) Alev.sutun(o.v.x, o.v.z, Motor.ATES_R * 0.8, 2.6); else if (d === 1) { if (Math.random() < dt * 22) Alev.kor(o.v.x + rn(0.5), 0.1, o.v.z + rn(0.5)); if (Math.random() < dt * 8) Efekt.duman(o.v.x, 0.2, o.v.z, 1, { yay: 0.4, a: 0.22, b0: 0.25, b1: 1.2, yuk: 1.4 }); }
      if (d !== o.eski) { if (d === 2) Ses.alevle?.({ x: o.v.x, y: 1, z: o.v.z }); else if (d === 0 && o.eski === 2) Efekt.duman(o.v.x, 0.6, o.v.z, 7, { yay: 0.5, a: 0.4, b0: 0.6, b1: 2.6, yuk: 1.6 }); o.eski = d; }
    });
    const s = ek.sandik; if (s) { const p = s.g.position; if (!s.indi) { s.vy -= 9.81 * dt; p.y += s.vy * dt; if (p.y <= 0) { p.y = 0; if (s.vy < -2) { Efekt.dusme(p.x, p.z, 1.3); Efekt.izBas(p.x, p.z, s.g.rotation.y, 0.75, 0.6, 'govde', 0.9); Ses.dustu('sandik', p, 1); Sahne.sars(kis(1.2 / (1 + p.distanceTo(Sahne.camera.position) * 0.5), 0, 0.3)); } s.vy = Math.abs(s.vy) > 2 ? -s.vy * 0.16 : 0; if (!s.vy) s.indi = true; } } s.g.userData.kapak.rotation.x = s.indi ? -0.06 - 0.05 * Math.max(0, Math.sin(zt * 3)) : 0; if (s.indi) { Efekt.isik('sandik', p.x, 0.75, p.z, 0xffb840, 5 + Math.sin(zt * 3) * 1.4, 5); if (Math.random() < dt * 9) Efekt.parilti(p.x, 0.5, p.z, 0xffc040, 1, { yay: 0.5, hiz: 0.15, yuk: 0.8 }); } }
    const gd = ek.giden; if (gd) { gd.acildi += dt; gd.g.position.y = Math.min(gd.g.position.y, 0); const t = gd.acildi, gp = gd.g.position; if (!ek.sandik) Efekt.isik('sandik', gp.x, 0.95, gp.z, 0xffcf70, t < 2 ? 9 * (1 - t / 2) : 0, 5); gd.g.userData.kapak.rotation.x = -1.95 * Math.min(1, 1 - Math.cos(Math.min(1, t / 0.28) * PI / 2) + (t > 0.28 ? 0.10 * Math.sin((t - 0.28) * 22) * Math.exp(-(t - 0.28) * 6) : 0)); if (t > 1.8) gd.g.position.y = -(t - 1.8) * 0.9; if (t > 2.8) { Sahne.at(gd.g); ek.giden = null; } }
    ek.met.forEach((m, id) => { m.t -= dt; const t = Math.max(0, m.t), y = Math.max(0.3, t * 15 + 0.3), x = m.x + m.ax * t, z = m.z + m.az * t, g = m.g; g.position.set(x, y, z); g.rotation.x += m.w.x * dt; g.rotation.y += m.w.y * dt; g.visible = t < 2.6; const k = kis(1 - t / m.t0, 0, 1); m.d.material.color.setRGB(0.15 + 1.1 * k * k, 0.03 + 0.18 * k * k, 0.01); m.d.scale.setScalar((2.2 + 2.2 * k) / 1.7 * (1 + 0.05 * Math.sin(zt * 20)));
      if (t < 2.4) { Efekt.topKare(m.top, x, y, z, -m.ax, -15, -m.az, dt); for (let i = 0; i < 1.6 * P; i++) Efekt.alev(x + rn(0.2), y + 0.2 + rn(0.2), z + rn(0.2), 1, { yay: 0.2, hiz: 0.7, yuk: 0.6, b0: 0.9, b1: 0.3, sure: 1.1, vx: -m.ax * 0.3, vz: -m.az * 0.3 }); if (Math.random() < 0.6) Efekt.duman(x, y + 0.3, z, 1, { a: 0.4, b0: 0.4, b1: 1.9, yuk: 0.8 }); if (Math.random() < 0.6) Efekt.kivilcim(x, y, z, 1, { hiz: 1.6, sure: 2 }); Efekt.isik('met' + id, x, y, z, 0xffb26c, 52, 14); } });
  }

  // ================= Güçlendirme havası =================
  // bayrak: 2 mana, 4 hız, 8 balon, 32 yavaş
  function hava(v, no, dt) {
    const b = v.olu || v.trib ? 0 : v.bayrak, p = v.h.position;
    if (b & 8) { if (!v.balon) { v.balon = Alet.balon(); v.h.add(v.balon); Efekt.parilti(p.x, 1, p.z, 0x60e8ff, 16, { yay: 0.8 }); } v.balon.visible = true; const s = v.balonS = Math.min(1, (v.balonS || 0) + dt * 5); v.balon.scale.set(0.86 * s, 1.10 * s, 0.86 * s); }
    else if (v.balon?.visible) { v.balon.visible = false; v.balonS = 0; Efekt.damla(p.x, 1.1, p.z, 22, { hiz: 2.2, boy: 0.012, renk: [0.6, 0.9, 1] }); Ses.patla?.(p); }
    const gk = Sahne.geceMi ? 1 : 2.4;   // gündüz ışığında da seçilsin
    if (b & 2) { const t = Sahne.zaman * 5.4 + no, yy = (Sahne.zaman * 0.8 + no * 0.3) % 1; for (const k of [0, PI]) if (Math.random() < dt * 60) { const a = t + k, y = ((yy + k / 6.283) % 1) * 1.8, r = 0.50 - 0.12 * Math.abs(y - 0.9); Efekt.parilti(p.x + Math.sin(a) * r, p.y + 0.06 + y, p.z + Math.cos(a) * r, 0x9a30ff, 1, { yay: 0.012, hiz: 0.05, yuk: 0.15, boy: 1.7, sure: 0.75, guc: gk }); } const e = v.h.userData.silah; if (e && Math.random() < dt * 60) { Hareket.silahUcu(v.h, 0.10 + Math.random() * 0.75, v1); Efekt.parilti(v1.x, v1.y, v1.z, 0xb050ff, 1, { yay: 0.02, hiz: 0.08, yuk: 0.25, boy: 1.4, sure: 0.6, guc: gk }); } Efekt.isik('mana' + no, p.x, p.y + 1.2, p.z, 0x9a40ff, 7, 5); v.manaVar = 1; } else if (v.manaVar) { v.manaVar = 0; Efekt.isik('mana' + no, 0, 0, 0, 0, 0); }
    if (b & 4) { const s = v.h.userData.hareket?.v; const hz = s ? Math.hypot(s.x, s.z) : 0; if (hz > 1) { for (let i = dt * 70; i > 0; i--) if (Math.random() < i) Efekt.parilti(p.x - s.x * 0.05, p.y + 0.10 + Math.random() * 1.45, p.z - s.z * 0.05, 0x30b8ff, 1, { yay: 0.20, hiz: 0.05, yuk: 0.05, sure: 0.42, boy: 1.3, guc: gk }); if (Math.random() < dt * 30) Efekt.toz(p.x, 0.04, p.z, 1, { a: 0.14, vx: -s.x * 0.15, vz: -s.z * 0.15 }); } else if (Math.random() < dt * 26) { const a = Math.random() * 6.283; Efekt.parilti(p.x + Math.sin(a) * 0.30, p.y + 0.05, p.z + Math.cos(a) * 0.30, 0x30b8ff, 1, { yay: 0.03, hiz: 0.12, yuk: 0.9, sure: 0.6, boy: 1.2, guc: gk }); } }
    if (b & 32) { if (!v.buz) { v.buz = Alet.buzAyak(); v.buz.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); v.h.add(v.buz); } if (!v.buz.visible || !v.buzS) { v.buz.visible = true; v.buzS = 0.01; Efekt.buz(p.x, 0.2, p.z, 8); Ses.blok('cam', { x: p.x, y: 0.3, z: p.z }, 0.5); } v.buzS = Math.min(1, v.buzS + dt * 4.5); const bs = v.buzS * (2 - v.buzS); v.buz.scale.set(0.7 + 0.3 * bs, bs, 0.7 + 0.3 * bs); if (Math.random() < dt * 20) Efekt.duman(p.x, p.y + 0.22, p.z, 1, { renk: [0.78, 0.91, 1.0], a: 0.30, b0: 0.16, b1: 0.75, yuk: 0.22, yay: 0.32, sure: 0.5 }); if (Math.random() < dt * 5) Efekt.buz(p.x + rn(0.25), p.y + 0.25 + Math.random() * 0.6, p.z + rn(0.25), 1); if (Math.random() < dt * 16) Efekt.parilti(p.x, p.y + 0.5, p.z, 0xa8e4ff, 1, { yay: 0.45, hiz: 0.08, yuk: -0.35, sure: 0.6, boy: 1.0, guc: gk * 0.8 }); }
    else if (v.buz?.visible) { v.buz.visible = false; v.buzS = 0; Efekt.buz(p.x, 0.2, p.z, 14); Ses.blok('cam', { x: p.x, y: 0.3, z: p.z }, 0.6); }
    // silahın kendi ışığı (alevli asa, buz kılıcı, vampir hançeri)
    const k = v.h.userData.kilik?.silah; if (k?.isik && !v.olu && v.h.userData.silah) { Hareket.silahUcu(v.h, k.alev ? k.alev[1] : 0.45, v1); Efekt.isik('silah' + no, v1.x, v1.y, v1.z, k.isik, Sahne.geceMi ? 5 : 2.6, 4.5); v.silahIsik = 1; if (k.alev && Math.random() < dt * 24) Efekt.alev(v1.x, v1.y, v1.z, 1, { yay: 0.02, hiz: 0.12, yuk: 0.8, b0: 0.16, b1: 0.05, sure: 0.8 }); if (k.buz && Math.random() < dt * 9) Efekt.duman(v1.x, v1.y, v1.z, 1, { renk: [0.75, 0.88, 0.98], a: 0.12, b0: 0.06, b1: 0.35, yuk: -0.2, yay: 0.06, sure: 0.4 }); } else if (v.silahIsik) { v.silahIsik = 0; Efekt.isik('silah' + no, 0, 0, 0, 0, 0); }
    if (k?.fitil && !v.olu && v.h.userData.silah?.visible && Math.random() < dt * 26) { v.h.userData.silah.localToWorld(v1.set(...k.fitil)); Efekt.kivilcim(v1.x, v1.y, v1.z, 1, { hiz: 0.7, sure: 0.5 }); }
  }
  // Atış anı
  function atis(v, mermi, gec) { sonra(gec ? 0.02 : 0, () => { if (!v.h.parent) return; const y = v.h.rotation.y, p = v.h.position, x = p.x + Math.sin(y) * 0.75, z = p.z + Math.cos(y) * 0.75; Ses.atis(mermi, { x, y: 1.3, z }); if (mermi === 'ates') { Efekt.alev(x, 1.4, z, 6, { yay: 0.12, b0: 0.25, b1: 0.6 }); Efekt.cakma(x, 1.4, z, 0xffa25a, 18, 0.2, 6); } else if (mermi === 'su') Efekt.damla(x, 1.3, z, 10, { hiz: 0.9, vx: Math.sin(y) * 5, vz: Math.cos(y) * 5 }); }); }

  // ================= Ayak sesi, iz ve düşme =================
  function haberKur() {
    Hareket.haber.adim = (h, x, z, guc, yaw, k) => { if (h.position.y > 0.5) return; const s = h.userData.hareket.v, u = Sahne.camera.position; const d = Math.hypot(u.x - x, u.z - z); Efekt.ayakIzi(x, z, yaw, Math.min(1, 0.55 + guc * 0.35)); if (d < 26) Efekt.ayakTozu(x, z, guc, s.x, s.z); if (d < 16) Ses.adim(guc, { x, y: 0, z }, h === benH); };
    Hareket.haber.carpma = (h, x, z, guc) => { if (h.position.y > 0.5) return; Efekt.dusme(x, z, guc); Efekt.izBas(x, z, h.rotation.y, 0.34, 0.5, 'govde', 0.85 * guc); Ses.govde(guc, { x, y: 0, z }); const d = Math.hypot(Sahne.camera.position.x - x, Sahne.camera.position.z - z); if (d < 7) Sahne.sars(0.09 * (1 - d / 7) * guc); };
  }
  let benH = null;

  // ================= Kameralar =================
  // Arenaya giriş: tribünün üstünden süzülüp omzunun arkasına iner
  function girisKamera(p) {
    const a0 = Math.atan2(p.x, p.z), r1 = Math.hypot(p.x, p.z), yon = Math.random() < 0.5 ? 1 : -1; Sahne.kapiAc();
    Sahne.ucur(2.75, k => { const e = yum(k), a = a0 + yon * (1 - e) * 2.1, r = (R + 5) * (1 - e) + (r1 + 3.6) * e, y = 8.6 * (1 - e) * (1 - e) + 2.7; v1.set(Math.sin(a) * r, y, Math.cos(a) * r); v2.set(p.x * e * 0.3, 1.2 + (1 - e) * 0.6, p.z * e * 0.3); return { poz: v1, bak: v2 }; }, 0.42);
  }
  // Yere serildin: kamera başında döner
  function yenilgiKamera(h) {
    const a0 = Math.atan2(Sahne.camera.position.x - h.position.x, Sahne.camera.position.z - h.position.z); let t = 0; const poz = new T.Vector3(), bak = new T.Vector3();
    Sahne.sinema = dt => { t += dt; if (t > 1.9 || !h.parent) { Sahne.sinema = null; return null; } Hareket.govdeYeri(h, bak); const a = a0 + t * 0.35, r = 3.1 + t * 0.35; poz.set(bak.x + Math.sin(a) * r, 1.55 + t * 0.35, bak.z + Math.cos(a) * r); engelAs(poz); return { poz, bak }; };
  }
  const engelAs = p => { sutunlar.forEach(c => { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 0.01, m = c.r + 0.5; if (d < m) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } }); const r = Math.hypot(p.x, p.z); if (r > R + 0.4) { p.x *= (R + 0.4) / r; p.z *= (R + 0.4) / r; } return p; };
  // Kazanan: ağır çekim, sonra çevresinde dönen kamera ve gül yaprakları
  let yavasT = 0; function zamanKat(dt) { if (yavasT <= 0) return 1; yavasT -= dt; return 0.28 + 0.72 * yum(1 - yavasT / 0.55); }
  function zaferKamera(h, bekle = 1.2) {
    let t = 0, a0 = h.rotation.y + 0.6; const poz = new T.Vector3(), bak = new T.Vector3(); yavasT = 1.15;
    Sahne.sinema = dt => { t += dt; if (t < bekle) return null0; if (!h.parent) { Sahne.sinema = null; return null; } const k = t - bekle, a = a0 + k * 0.22, r = 3.3 + 0.5 * Math.sin(k * 0.3); bak.set(h.position.x, h.position.y + 1.25, h.position.z); poz.set(bak.x + Math.sin(a) * r, 1.15 + 0.5 * yum(k / 5), bak.z + Math.cos(a) * r); if (h.position.y < 1) engelAs(poz); if (Math.random() < dt * 26) Efekt.yaprak(h.position.x, h.position.y + 4.6, h.position.z, 2, { yay: 2.6 }); return { poz, bak }; };
  }
  const null0 = null;

  // ================= Oyun sonu: şampiyonlar kürsüsü =================
  let krs = null; const KZ = -0.8;
  function kursuSil() { if (!krs) return; krs.ates.forEach((a, i) => { Efekt.atesSondur(a); Efekt.isik('kursu' + i, 0, 0, 0, 0, 0); }); krs.g.removeFromParent(); krs.L.forEach(v => { const q = v.h.userData.hareket; if (q) q.goster = 1; }); krs = null; Sahne.sinema = null; }
  // L: puana göre sıralı kişiler; ilk üçü basamağa çıkar, diğerleri yanlarda alkışlar
  function kursuKur(L) {
    kursuSil(); const g = Alet.kursu(); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.position.set(0, 0, KZ); Sahne.scene.add(g); krs = { g, L, t: 0, tez: 3.5, ates: [] };
    for (const s of [-1, 1]) krs.ates.push(Efekt.atesYak({ x: s * 2.32, y: 0.98, z: KZ + 0.62, en: 0.36, boy: 0.72, guc: 1, taban: 0.10 }));
    L.forEach((v, i) => {
      let x, y = 0, z, yon; if (i < 3) { const q = Alet.KURSU[i]; x = q[0]; y = q[1]; z = KZ + q[2]; yon = i ? -Math.sign(x) * 0.16 : 0; } else { const s = i % 2 ? -1 : 1, n = (i - 3) >> 1; x = s * (3.05 + n * 0.84); z = KZ + 0.45 + n * 0.62; yon = -s * (0.62 + n * 0.08); }
      const h = v.h; h.position.set(x, y, z); h.rotation.y = yon; h.visible = true; Object.assign(v, { x, z, hx: x, hz: z, yon, hyon: yon, olu: false, olGec: 0, trib: false, bayrak: 0, sapkaUctu: false });
      if (i) { const k = { ...v.kusam }; delete k.silah; delete k.kalkan; Insan.giydir(h, k, true); } else { Insan.giydir(h, v.kusam); if (!v.kusam?.kafa) Insan.ekle(h, Alet.defne(), 'bas'); }
      if (h.userData.hareket) h.userData.hareket.goster = 0;      // renk halkası kürsüde görünmesin
    });
    const poz = new T.Vector3(), bak = new T.Vector3(); let t = 0;
    Sahne.sinema = dt => { t += dt; const e = yum(Math.min(1, t / 3.4)), or = innerWidth / innerHeight, dar = or < 1.1, a = (1 - e) * 1.5 + Math.sin(t * 0.17) * 0.40 * e, r = Math.max(5.3, 3.9 / or) + (1 - e) * 8, kay = dar ? 0 : 0.30 * r; poz.set(Math.sin(a) * r, 1.95 + (1 - e) * 6.5, KZ + Math.cos(a) * r); bak.set(Math.cos(a) * kay, dar ? 0.55 : 1.45, KZ - Math.sin(a) * kay); engelAs(poz); return { poz, bak }; };
  }
  function kursuKare(dt) {
    if (!krs) return; krs.t += dt; const zt = Sahne.zaman; for (const [i, s] of [[0, -1], [1, 1]]) { const t = 0.85 + 0.15 * Math.sin(zt * 17 + i * 2) * Math.sin(zt * 11 + i); Efekt.isik('kursu' + i, s * 2.32, 1.35, KZ + 0.62, 0xffb87a, (Sahne.geceMi ? 26 : 9) * t, 7); if (Math.random() < dt * 5) Efekt.parilti(s * 2.32, 1.15, KZ + 0.62, 0xff8a30, 1, { yay: 0.12, hiz: 0.25, yuk: 1.1, sure: 0.9, boy: 0.8 }); }
    if (Math.random() < dt * 30) Efekt.yaprak(rn(1.6), 5.2, KZ + rn(1.2), 2, { yay: 2.2 }); if (Math.random() < dt * 9) Efekt.parilti(rn(1.4), 2.6 + Math.random() * 1.6, KZ + rn(0.8), 0xffd070, 1, { yay: 0.6, hiz: 0.15, yuk: -0.5, sure: 1.3, boy: 1.0, guc: Sahne.geceMi ? 1 : 2 });
    krs.tez -= dt; if (krs.tez < 0) { krs.tez = 5 + Math.random() * 4; Sahne.cosku(1.6); }
  }

  // ================= Açılış ekranı: iki savaşçı antrenman yapar =================
  let tan = null; const RAST = L => L[Math.floor(Math.random() * L.length)];
  const TANIT = [
    [{ kafa: 'kafa.sovalye', govde: 'govde.plaka', bacak: 'bacak.plaka', ayak: 'ayak.demir', silah: 'silah.kilic', kalkan: 'kalkan.demir' }, { kafa: 'kafa.viking', govde: 'govde.zincir', bacak: 'bacak.zincir', ayak: 'ayak.bot', silah: 'silah.balta', kalkan: 'kalkan.tahta' }],
    [{ kafa: 'kafa.samuray', govde: 'govde.ejder', bacak: 'bacak.samuray', ayak: 'ayak.bot', silah: 'silah.katana' }, { kafa: 'kafa.tencere', govde: 'govde.bornoz', bacak: 'bacak.pijama', ayak: 'ayak.tavsan', silah: 'silah.supurge', kalkan: 'kalkan.tepsi' }],
    [{ kafa: 'kafa.tac', govde: 'govde.altin', bacak: 'bacak.plaka', ayak: 'ayak.demir', silah: 'silah.mizrak', kalkan: 'kalkan.altin' }, { kafa: 'kafa.kovboy', govde: 'govde.deri', bacak: 'bacak.kot', ayak: 'ayak.kovboy', silah: 'silah.tava', kalkan: 'kalkan.kapak' }],
    [{ kafa: 'kafa.ninja', govde: 'govde.deri', bacak: 'bacak.ninja', ayak: 'ayak.spor', silah: 'silah.hancer' }, { kafa: 'kafa.asci', govde: 'govde.fici', bacak: 'bacak.sort', ayak: 'ayak.terlik', silah: 'silah.oklava', kalkan: 'kalkan.kapak' }],
    [{ kafa: 'kafa.ejder', govde: 'govde.plaka', bacak: 'bacak.zincir', ayak: 'ayak.bot', silah: 'silah.cekic' }, { kafa: 'kafa.tavuk', govde: 'govde.hawaii', bacak: 'bacak.tutu', ayak: 'ayak.palet', silah: 'silah.balik', kalkan: 'kalkan.yastik' }]];
  function tanitim(acik) {
    if (!acik) { if (!tan) return; tan.k.forEach(k => Insan.yokEt(k.h)); tan = null; savasTemizle(); return; }
    if (tan || !Sahne.hazir) return; R = Sahne.R; sutunlar = Sahne.sutunlar; tan = { t: 0, no: Math.floor(Math.random() * TANIT.length), k: [], a: 0.6, faz: 0, mes: 3, hed: 2.7, bek: 1.2, olu: -1, kam: 1.2 }; tanitimYeni();
  }
  function tanitimYeni() {
    tan.k.forEach(k => Insan.yokEt(k.h)); isler.length = 0; ucanlar.splice(0).forEach(u => { Fizik.sil(u.K); Sahne.at(u.n); }); const c = TANIT[tan.no++ % TANIT.length]; tan.olu = -1; tan.bek = 1.6; tan.can = 7 + Math.floor(Math.random() * 4); tan.kam += 2.2; tan.mes = tan.hed = 2.9;
    tan.k = c.map((ks, i) => { const h = Insan.yap(i ? 1 + Math.floor(Math.random() * 8) : 0, Math.floor(Math.random() * 5)), kusam = Object.fromEntries(Object.entries(ks).filter(([, id]) => Esya.al(id))); Insan.giydir(h, kusam); h.userData.halka.material.opacity = 0; h.userData.hareket.engel = sutunlar; Sahne.scene.add(h); return { h, kusam, st: Esya.statlar(kusam), blk: 0, olu: false }; }); tanitimYer(0);
  }
  function tanitimYer() { const s = Math.sin(tan.a), c = Math.cos(tan.a), m = tan.mes / 2; tan.k.forEach((k, i) => { if (k.olu) return; const g = i ? -1 : 1; k.h.position.set(s * m * g, 0, c * m * g); k.h.rotation.y = tan.a + (i ? 0 : PI); }); }
  function tanitimKare(dt) {
    if (!tan) return; const t = tan; t.t += dt; t.a += dt * 0.16 * Math.sin(t.t * 0.31); t.bek -= dt; t.mes += (t.hed - t.mes) * Math.min(1, dt * 5.5);
    if (t.olu >= 0) { t.son -= dt; if (t.son < 0) tanitimYeni(); }
    else if (t.bek < 0) {
      if (t.hed > 2) { t.hed = 1.45; t.bek = 0.42; }
      else { const i = Math.random() < 0.5 ? 0 : 1, a = t.k[i], b = t.k[1 - i], g = i ? 1 : -1, y = { x: Math.sin(t.a) * g, z: Math.cos(t.a) * g }, bit = --t.can <= 0, blk = !bit && Math.random() < 0.62; Insan.saldir(a.h); Ses.savur(a.st.silah.hasar > 20, a.h.position); if (blk) { b.blk = 0.55; }
        sonra(blk ? 0.08 : 0, () => vurus({ v: b, sal: a, yon: y, dmg: Math.round(a.st.silah.hasar * 0.6), blk, itme: a.st.silah.itme, gec: 0.05, renk: blk ? '#bcd' : '#fff' }));
        if (bit) { devrilme({ v: b, yon: y, itme: 6, gec: 0.12 }); b.olu = true; t.olu = 1 - i; t.son = 4.2; Sahne.cosku(2); } t.bek = Math.random() < 0.5 ? 0.55 + Math.random() * 0.4 : 1.4 + Math.random(); t.hed = t.bek > 1.2 ? 2.7 : 1.5; }
    }
    tanitimYer(); t.k.forEach((k, i) => { k.blk = Math.max(0, k.blk - dt); if (k.olGec > 0) k.olGec -= dt; Insan.oynat(k.h, { dt, blk: k.blk > 0, olu: k.olu && !(k.olGec > 0), kutla: t.olu === 1 - i && t.son < 3.2, rahat: false }); });
    const dar = innerWidth < innerHeight * 1.1, ka = t.kam + t.t * 0.07, r = (dar ? 6.6 : 5.3) + Math.sin(t.t * 0.13) * 0.7, bx = 0, bz = 0; v1.set(bx + Math.sin(ka) * r, 1.75 + Math.sin(t.t * 0.17) * 0.45, bz + Math.cos(ka) * r); engelAs(v1); const kay = dar ? 0 : 1.35; v2.set(bx - Math.cos(ka) * kay, dar ? 0.5 : 1.15, bz + Math.sin(ka) * kay); Sahne.elle(v1, v2);
  }

  // ================= Kurulum / her kare =================
  let kuruldu = false;
  function kur() { if (kuruldu) return; kuruldu = true; haberKur(); }
  function arenaBasla(r, st, benim) { R = r; sutunlar = st && st.length ? st : Sahne.sutunlar; benH = benim || null; yavasT = 0; Sahne.sinema = null; }
  // Kişinin devrilirken çarpacağı sütunlar ve duvar
  function kisiHazirla(h) { const s = h.userData.hareket; if (s) { s.engel = sutunlar; s.sinir = R + 0.72; } }
  function savasTemizle() { kursuSil(); isler.length = 0; yerdeCiz([]); giden.splice(0).forEach(g => Sahne.at(g.n)); ucanlar.splice(0).forEach(u => { Fizik.sil(u.K); Sahne.at(u.n); }); ekstraTemizle(); Fizik.temizle(); Efekt.temizle(); yavasT = 0; }
  function kare(dt) { islerKare(dt); yerdeKare(dt, Sahne.camera); }

  return { kur, vurus, devrilme, yerdeCiz, yerde, ekstraKur, ekstraTemizle, sandikCiz, meteorCiz, ekstraKare, hava, atis, girisKamera, yenilgiKamera, zaferKamera, kursuKur, kursuKare, zamanKat, tanitim, tanitimKare, arenaBasla, kisiHazirla, savasTemizle, kare, sonra, get tanitimda() { return !!tan; }, set ben(h) { benH = h; } };
})();
