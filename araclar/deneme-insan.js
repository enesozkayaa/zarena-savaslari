// Oyuncu modeli, hareket ve eşyaları görmek için:
//   deneme.html?js=sekil.js,insan-veri.js,model.js,esyalar.js,hareket.js,esya3b.js,silah3b.js,insan.js&d=deneme-insan
// Konsoldan: temizleKisiler(); serit(6, 0.05, { kusam: { silah: 'silah.kilic' }, saldir: 0 }); bak({ uz: 4, y: 1 });
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(+(Q.get('fov') || 35), 1, 0.05, 500);
Gorsel.kur(document.getElementById('sahne')); Doku.gurultuKur(); Gorsel.gunesKur(scene); Gok.kur(scene);
scene.environment = Gok.ayarla(Q.get('saat') || 'ikindi');
const yer = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), Doku.mat('kum', {})); { const u = yer.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 60, u.getY(i) * 60); } yer.rotation.x = -Math.PI / 2; yer.receiveShadow = true; scene.add(yer);
const kisiler = [], esyalar = [];
function temizleKisiler() { kisiler.splice(0).forEach(k => { scene.remove(k.h); Insan.yokEt(k.h); }); esyalar.splice(0).forEach(n => scene.remove(n)); }
// o: { renk, ten, kusam, x, z, yaw, hiz: m/s, yon: hareketin yönü (bakışa göre radyan), sure: önceden oynatılacak süre, saldir: vuruş no, t: vuruştan sonra geçen süre, blk, kutla, olu, itis, egim }
function kisi(o = {}) {
  const h = Insan.yap(o.renk ?? 0, o.ten ?? 0), yaw = o.yaw ?? 0, v = o.hiz || 0, d = yaw + (o.yon || 0), vx = Math.sin(d) * v, vz = Math.cos(d) * v, T1 = o.sure ?? (v ? 1.2 : 0.6), T2 = o.t || 0, T = T1 + T2, dt = 1 / 60;
  Insan.giydir(h, o.kusam || {}); scene.add(h); h.rotation.y = yaw; const N = Math.round(T / dt), N1 = Math.round(T1 / dt); let hizVar = v;
  for (let i = 0; i <= N; i++) { const kal = (N - i) * dt; h.position.set((o.x || 0) - vx * kal, 0, (o.z || 0) - vz * kal); if (i === N1) { if (o.saldir !== undefined) Insan.saldir(h, { no: o.saldir }); if (o.zar) Insan.zarAt(h); if (o.itis) Insan.devir(h, o.itis); if (o.darbe) Insan.darbe(h, o.darbe); } const olu = o.olu && i >= N1; h.updateMatrixWorld(true); Insan.oynat(h, { dt, hiz: v ? 1 : 0, blk: !!o.blk, olu, kutla: !!o.kutla, egim: o.egim || 0, bakYaw: o.bakYaw ?? 0, rahat: o.rahat }); }
  h.updateMatrixWorld(true); const k = { h, o }; kisiler.push(k); return h;
}
// aynı kişiyi art arda anlarda yan yana göster
function serit(n, adim, o, ara = 1.15) { for (let i = 0; i < n; i++) kisi({ ...o, x: (i - (n - 1) / 2) * ara, t: (o.t0 || 0) + i * adim, sure: (o.sure ?? 1.2) }); }
function esya(id, x = 0, y = 0, z = 0, boy) { const n = Silah3b.vitrin(id, boy); n.position.set(x, y, z); scene.add(n); esyalar.push(n); return n; }
const k = yorungeKamera(cam, document.getElementById('sahne'), { uz: 4.2, y: 0.95, x: 0, z: 0, pitch: 0.08, yaw: 0.3 });
const bak = o => Object.assign(k, o);
let son = performance.now(), oyna = Q.get('oyna') === '1';
function kareCiz(dt) { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); k.uygula(); const s = performance.now(), d = dt ?? Math.min(0.05, (s - son) / 1000); son = s; if (oyna) kisiler.forEach(q => { Insan.oynat(q.h, { dt: d, hiz: 0, blk: !!q.o.blk, olu: !!q.o.olu, kutla: !!q.o.kutla }); }); Gorsel.ciz(scene, cam, d); }
(function dongu() { requestAnimationFrame(dongu); kareCiz(); })();
document.title = 'hazir';
