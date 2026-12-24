// Arenayı tek başına görmek için.  ?js=sekil.js,arena.js&d=deneme-arena&R=18&saat=ikindi&goz=x,y,z,yaw,pitch
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
Gorsel.kur(document.getElementById('sahne')); Doku.gurultuKur(); Gorsel.gunesKur(scene); Gok.kur(scene);
const R = +(Q.get('R') || 17.9), sut = [0, 1, 2, 3].map(k => { const a = Math.PI / 4 + k * Math.PI / 2; return { x: Math.sin(a) * R * 0.5, z: Math.cos(a) * R * 0.5, r: 0.9 }; });
if (R >= 18) [0, 1, 2, 3].forEach(k => { const a = Math.PI / 8 + k * Math.PI / 2; sut.push({ x: Math.sin(a) * R * 0.74, z: Math.cos(a) * R * 0.74, r: 0.9 }); });
const t0 = performance.now(), B = Arena.kur(R, sut); scene.add(B.grup); Gorsel.ORTAK.zArenaR.value = R;
const t1 = performance.now();
scene.environment = Gok.ayarla(Q.get('saat') || 'ikindi'); Gorsel.gunesAyarla({ uzak: B.disR + 2 });
if (Q.get('yakala') !== '0') scene.environment = Gorsel.ortamYakala(scene, new THREE.Vector3(0, 1.6, 0));
const t2 = performance.now();
const g = (Q.get('goz') || '0,1.7,0,0,0').split(',').map(Number);
const k = { x: g[0], y: g[1], z: g[2], yaw: g[3], pitch: g[4] };
const tus = new Set(); addEventListener('keydown', e => tus.add(e.code)); addEventListener('keyup', e => tus.delete(e.code));
let son = performance.now();
function kareCiz() {
  const s = performance.now(), dt = Math.min(0.05, (s - son) / 1000); son = s;
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  const cp = Math.cos(k.pitch); cam.position.set(k.x, k.y, k.z); cam.lookAt(k.x + Math.sin(k.yaw) * cp, k.y + Math.sin(k.pitch), k.z + Math.cos(k.yaw) * cp); cam.updateMatrixWorld();
  Gorsel.ciz(scene, cam, dt);
}
(function dongu() { requestAnimationFrame(dongu); kareCiz(); if (Math.random() < 0.08) document.getElementById('bilgi').textContent = JSON.stringify(Gorsel.olcum) + `\nkur ${(t1 - t0).toFixed(0)} ms, gök ${(t2 - t1).toFixed(0)} ms, N=${B.N}`; })();
