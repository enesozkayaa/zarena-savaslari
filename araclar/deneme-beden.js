// Pişmiş beden/kıyafet parçalarını ham görmek için:  ?js=insan-veri.js&d=deneme-beden&p=govde,bas_a,tisort;govde,bas_b,pant_dar
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 0.05, 500);
Gorsel.kur(document.getElementById('sahne')); Doku.gurultuKur(); Gorsel.gunesKur(scene); Gok.kur(scene);
scene.environment = Gok.ayarla(Q.get('saat') || 'ikindi');
const yer = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x8a7a60, roughness: 1 })); yer.rotation.x = -Math.PI / 2; yer.receiveShadow = true; scene.add(yer);
const ham = Uint8Array.from(atob(InsanVeri.b64), c => c.charCodeAt(0));
function geo(ad, ters) {
  const k = InsanVeri.parca[ad]; if (!k) { console.error('yok', ad); return new THREE.BufferGeometry(); } const n = k.n, al = (i, T, b) => new T(ham.buffer.slice(k.of + k.yer[i][0], k.of + k.yer[i][0] + k.yer[i][1] * b)), pos = al(0, Uint16Array, 2), nor = al(1, Int8Array, 1), mas = al(4, Uint8Array, 1), ix = al(k.uv ? 6 : 5, k.b32 ? Uint32Array : Uint16Array, k.b32 ? 4 : 2);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { for (let e = 0; e < 3; e++) { P[i * 3 + e] = k.lo[e] + pos[i * 3 + e] / 65535 * (k.hi[e] - k.lo[e]); N[i * 3 + e] = nor[i * 4 + e] / 127; } if (ters) { P[i * 3] *= -1; N[i * 3] *= -1; } const a = mas[i * 4] / 255, kr = ad.startsWith('bas') || ad === 'govde' || ad.startsWith('el_') ? 0 : 1; C[i * 3] = (0.25 + 0.75 * a) * (kr && mas[i * 4 + 2] > 128 ? 0.3 : 1); C[i * 3 + 1] = (0.25 + 0.75 * a) * (kr && mas[i * 4 + 1] > 128 ? 0.4 : 1); C[i * 3 + 2] = (0.25 + 0.75 * a) * (kr && mas[i * 4 + 3] > 128 ? 0.3 : 1); }
  const I = Array.from(ix); if (ters) for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I); return g;
}
const tel = Q.get('tel') === '1', ten = new THREE.MeshStandardMaterial({ color: +(Q.get('renk') || 0xc08a66), roughness: 0.55, vertexColors: true, wireframe: tel }); ten.defines = { ...ten.defines, ZTEN: 1 };
const RENK = [0xd8d4cc, 0x3a6ab8, 0xb8483a, 0x4a8a4a, 0xd8b040, 0x6a5a8a, 0x9a9aa0], gosterim = (Q.get('p') || 'govde,bas_a,el_yumruk').split(';'); let kn = 0;
gosterim.forEach((grup, gi) => {
  const kisi = new THREE.Group(); kisi.position.x = (gi - (gosterim.length - 1) / 2) * +(Q.get('ara') || 1.25); scene.add(kisi);
  grup.split(',').forEach(a => { const insan = a.startsWith('el_') || a.startsWith('bas') || a === 'govde', sol = a.startsWith('el_') || InsanVeri.parca[a]?.sol; const mt = insan ? ten : new THREE.MeshStandardMaterial({ color: RENK[kn++ % RENK.length], roughness: +(Q.get('pz') || 0.8), metalness: +(Q.get('mt') || 0), vertexColors: true, side: THREE.DoubleSide, wireframe: tel }); [false, true].forEach((t, i) => { if (i && !sol) return; const m = new THREE.Mesh(geo(a, t), mt); m.castShadow = m.receiveShadow = true; kisi.add(m); }); });
  if (grup.includes('bas_')) [-1, 1].forEach(s => { const [x, y, z] = InsanVeri.iskelet.goz, m = new THREE.Mesh(new THREE.SphereGeometry(InsanVeri.iskelet.gozR, 20, 14), new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.15 })); m.position.set(x * s, y, z); kisi.add(m); const b = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 14, 10), new THREE.MeshStandardMaterial({ color: 0x2a1608, roughness: 0.1 })); b.position.set(x * s, y, z + 0.0078); kisi.add(b); });
});
const k = yorungeKamera(cam, document.getElementById('sahne'), { uz: +(Q.get('uz') || 3.6), y: +(Q.get('y') || 0.95), x: +(Q.get('x') || 0), z: 0, pitch: +(Q.get('pitch') || 0.08), yaw: +(Q.get('yaw') || 0.5) });
let son = performance.now();
function kareCiz() { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); k.uygula(); const s = performance.now(); Gorsel.ciz(scene, cam, Math.min(0.05, (s - son) / 1000)); son = s; }
(function dongu() { requestAnimationFrame(dongu); kareCiz(); })();
