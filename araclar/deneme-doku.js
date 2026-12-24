// Malzeme küreleri + zemin: dokuları ve ışığı görmek için
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, 0.1, 500);
Gorsel.kur(document.getElementById('sahne'));
Doku.gurultuKur();
Gorsel.gunesKur(scene); Gok.kur(scene);
scene.environment = Gok.ayarla(Q.get('saat') || 'ikindi');
const adlar = (Q.get('m') || Object.keys(Doku.TARIF).join(',')).split(',');
const N = Math.ceil(Math.sqrt(adlar.length * 1.6));
const zem = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), Doku.mat('kum', {})); zem.rotation.x = -Math.PI / 2; zem.receiveShadow = true;
{ const u = zem.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 60, u.getY(i) * 60); }
scene.add(zem);
adlar.forEach((ad, i) => {
  const x = (i % N - (N - 1) / 2) * 1.25, z = (Math.floor(i / N)) * -1.25;
  const g = new THREE.SphereGeometry(0.5, 64, 40), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) * 3.14, u.getY(k) * 1.57);
  const metal = ['metal', 'dovme', 'zincir'].includes(ad);
  const m = new THREE.Mesh(g, Doku.mat(ad, { metal: metal ? 1 : 0, maske: ad === 'zincir', pas: ad === 'metal' ? 0.25 : undefined }));
  m.position.set(x, 0.5, z); m.castShadow = m.receiveShadow = true; scene.add(m);
});
const k = yorungeKamera(cam, document.getElementById('sahne'), { uz: +(Q.get('uz') || 7), y: +(Q.get('y') || 0.6), z: +(Q.get('z') || -1), x: +(Q.get('x') || 0), pitch: +(Q.get('pitch') || 0.35), yaw: +(Q.get('yaw') || 0.2) });
let son = performance.now();
function kareCiz() { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); k.uygula(); const s = performance.now(); Gorsel.ciz(scene, cam, Math.min(0.05, (s - son) / 1000)); son = s; }
(function dongu() { requestAnimationFrame(dongu); kareCiz(); if (Math.random() < 0.05) document.getElementById('bilgi').textContent = JSON.stringify(Gorsel.olcum); })();
