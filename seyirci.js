// =============================================================
// Zarena Savaşları - SEYİRCİLER
// Tribünü dolduran bin küsur kişi: oturur, alkışlar, iyi vuruşta ayağa fırlayıp kollarını kaldırır, Meksika dalgası yapar.
// Duruşlar ekran kartında karıştırılır; yakındaki dilimler ayrıntılı, uzaktakiler sade çizilir.
// Locada imparator ve muhafızları (gerçek oyuncu modeli) maçı izler; oyuncu renklerinde bayraklar dalgalanır.
// =============================================================

const Seyirci = (() => {
  const T = THREE, PI = Math.PI, DILIM = 12, U = { zCosku: { value: 0.05 }, zDalga: { value: new T.Vector3(0, 0, 0.5) } };
  let sahne = null, grup = null, dilimler = [], loca = [], bayrak = null, B = null, mat = null, bezM = null, renkler = [0xb03a2a, 0x2f5fa8, 0x4a7a3a, 0xc79a30];

  // ================= Modeller =================
  let turler = null;
  function modeller() {
    if (turler) return turler; const s = atob(SeyirciVeri.b64), h = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) h[i] = s.charCodeAt(i); const o = SeyirciVeri.olcek; SeyirciVeri.b64 = null;
    turler = SeyirciVeri.tur.map(k => {
      const n = k.n, p = new Int16Array(h.buffer.slice(k.of, k.of + n * 24)), I = new Uint16Array(h.buffer.slice(k.of + n * 24, k.of + n * 24 + (k.u + k.u1) * 2)), q = k.of + n * 24 + (k.u + k.u1) * 2, N = new Int8Array(h.buffer.slice(q, q + n * 12)), rk = h.slice(q + n * 12, q + n * 14);
      const poz = (d, say = 3, f) => { const a = new Float32Array(n * say); for (let i = 0; i < n; i++) { for (let e = 0; e < 3; e++) a[i * say + e] = p[(d * n + i) * 3 + e] * o; if (say > 3) a[i * say + 3] = f(i); } return new T.BufferAttribute(a, say); }, nor = d => { const a = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) a[i * 4 + e] = N[(d * n + i) * 3 + e]; return new T.BufferAttribute(a, 4, true); };
      return { u: k.u, u1: k.u1, I: new T.BufferAttribute(I, 1), oz: { position: poz(0), normal: nor(0), zPA: poz(1, 4, i => rk[i]), zNA: nor(1), zPC: poz(2, 4, i => rk[n + i] / 255), zNC: nor(2), zPD: poz(3), zND: nor(3) } };
    });
    return turler;
  }
  const PARS = /* glsl */`
attribute vec4 zPA, zPC, zNA, zNC, zND, zYer, zKisi, zRenk; attribute vec3 zPD;
uniform float zCosku; uniform vec3 zDalga; varying vec3 vRenk; varying vec4 vKp; varying float vAy;
vec3 zAc( float p ) { vec3 c = vec3( floor( p / 65536.0 ), mod( floor( p / 256.0 ), 256.0 ), mod( p, 256.0 ) ) / 255.0; return c * c; }
vec3 zP, zN;
void zDurus() {
	float f = zKisi.y * 6.2832, ac = atan( zYer.x, zYer.z ) - zDalga.x, dal = zDalga.y * smoothstep( zDalga.z, 0.0, abs( atan( sin( ac ), cos( ac ) ) ) );
	float co = max( zCosku, dal ), es = zKisi.z, ay = smoothstep( es, es + 0.16, co ) , al = smoothstep( es * 0.5, es * 0.5 + 0.1, co ) * ( 1.0 - ay );
	float el = 0.5 + 0.5 * sin( zZaman * ( 15.0 + 7.0 * fract( zKisi.y * 7.31 ) ) + f );
	zP = mix( mix( position, mix( zPC.xyz, zPD, el ), al ), zPA.xyz, ay ); zN = mix( mix( normal.xyz, mix( zNC.xyz, zND.xyz, el ), al ), zNA.xyz, ay );
	float ust = smoothstep( 0.0, 1.3, zP.y + 0.43 ), w = zZaman * ( 4.2 + 2.6 * fract( zKisi.y * 3.77 ) ) + f;
	zP.y += ay * abs( sin( w ) ) * ( 0.03 + 0.09 * co ); zP.x += ay * ust * ust * sin( w * 0.8 + f ) * 0.10;
	// otururken nefes, kıpırdanma, sağa sola bakma
	float s = ( 1.0 - ay ) * smoothstep( 0.05, 0.9, zP.y ); zP.x += s * 0.035 * sin( zZaman * 0.43 + f * 5.0 ); zP.z += s * 0.030 * sin( zZaman * 0.61 + f * 3.0 );
	float bd = smoothstep( 0.62, 0.74, zP.y ) * ( 1.0 - ay ) * 0.55 * sin( zZaman * 0.31 + f * 9.0 ) * sin( zZaman * 0.17 + f ), bc = cos( bd ), bs = sin( bd ); zP.xz = vec2( bc * zP.x + bs * zP.z, - bs * zP.x + bc * zP.z );
	zP *= zKisi.x; float c = cos( zYer.w ), n = sin( zYer.w ); zP = vec3( c * zP.x + n * zP.z, zP.y, - n * zP.x + c * zP.z ) + zYer.xyz; zN = normalize( vec3( c * zN.x + n * zN.z, zN.y, - n * zN.x + c * zN.z ) );
	float r = zPA.w; vRenk = r < 0.5 ? zAc( zRenk.x ) : r < 1.5 ? zAc( zRenk.y ) : r < 2.5 ? zAc( zRenk.z ) : r < 3.5 ? zAc( zRenk.w ) : vec3( 0.050, 0.030, 0.018 );
	vRenk *= ( 0.45 + 0.55 * zPC.w ) * mix( 0.42, 1.0, smoothstep( -0.45, 0.25, position.y ) ); vKp = vec4( position, zKisi.y ); vAy = r < 0.5 ? 0.25 + max( ay, al * 0.5 ) : 0.0;
}
`;
  function malzeme() {
    if (mat) return mat; mat = new T.MeshStandardMaterial({ roughness: 0.92, metalness: 0 }); mat.userData.paylasimli = true;
    mat.onBeforeCompile = sh => {
      Gorsel.ortakEkle(sh); Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float zZaman;\n' + PARS).replace('#include <beginnormal_vertex>', 'zDurus(); vec3 objectNormal = zN;').replace('#include <begin_vertex>', 'vec3 transformed = zP;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRenk; varying vec4 vKp; varying float vAy;\n#ifndef ZGUR\n#define ZGUR\nuniform sampler2D zGurultu;\n#endif').replace('#include <color_fragment>', `#include <color_fragment>
	{ vec4 zg = texture2D( zGurultu, vKp.xy * 0.55 + vKp.z * 0.31 + vKp.w * 7.0 ); diffuseColor.rgb *= vRenk * ( 0.62 + 0.76 * zg.r );
		float zyk = 1.0 - smoothstep( 0.005, 0.014, fwidth( vKp.y ) ); if ( zyk > 0.0 && vAy > 0.2 && vKp.y > 0.6 && vKp.z > ZGOZ.z - 0.03 ) {      // yakındakilerin gözü, kaşı, ağzı
			vec2 zq = vec2( abs( vKp.x ) - ZGOZ.x, vKp.y - ZGOZ.y ); float za = 0.0042 + 0.016 * max( 0.0, vAy - 0.25 );
			float zy = max( smoothstep( 1.35, 0.75, length( zq / vec2( 0.0135, 0.0068 ) ) ), max( 0.75 * smoothstep( 1.3, 0.7, length( ( zq - vec2( 0.002, 0.019 ) ) / vec2( 0.019, 0.0042 ) ) ), 0.8 * smoothstep( 1.3, 0.7, length( vec2( vKp.x, vKp.y - ZAGIZ.y + za * 0.5 ) / vec2( 0.021, za ) ) ) ) );
			diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.035, 0.016, 0.012 ), zy * zyk ); } }`).replace('#include <common>', `#define ZGOZ vec3( ${SeyirciVeri.goz.map(x => x.toFixed(4))} )\n#define ZAGIZ vec3( ${SeyirciVeri.agiz.map(x => x.toFixed(4))} )\n#include <common>`);
    };
    mat.customProgramCacheKey = () => 'seyirci'; return mat;
  }

  // ================= Oturma düzeni =================
  const UST = [0xe6dcc6, 0xdaccae, 0xd2c6b2, 0xc4aa7c, 0xb0784a, 0x9a4e34, 0x7a342c, 0x8c8454, 0x62704e, 0x54707c, 0x40586a, 0x865e74, 0xc2a04e, 0xded6c8, 0x6e5a48, 0xa4603c, 0x9aa4a2, 0x3c4238, 0xe8e2d4, 0xb8a78c];
  const ALT = [0x6a5440, 0x8a6e4e, 0xa89270, 0x54463a, 0x74706a, 0x4a5058, 0xc0b090], SAC = [0x1a100a, 0x2a1a0e, 0x120e0c, 0x4a2e18, 0x6a4424, 0x8a8078, 0xb4aca2, 0x3a2412], TENI = [0xd0a07c, 0xba8862, 0x9c6e4a, 0x74503a, 0xdcb092, 0xc4926c];
  const _c = new T.Color(), paket = (hex, k = 1) => { _c.set(hex); const f = x => Math.max(0, Math.min(255, Math.round(Math.sqrt(Math.min(1, x * k)) * 255))); return f(_c.r) * 65536 + f(_c.g) * 256 + f(_c.b); };
  function rastgele(t) { let s = t >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
  function kaldir() { if (!grup) return; dilimler.forEach(d => d.m.geometry.dispose()); bayrak?.geometry.dispose(); loca.forEach(k => Insan.yokEt(k.h)); loca = []; dilimler = []; bayrak = null; grup.removeFromParent(); grup = null; }
  function kur(scene, bilgi) {
    if (typeof SeyirciVeri === 'undefined') return; kaldir(); sahne = scene; B = bilgi; const r = rastgele(7331 + Math.round(B.R * 10)), M = modeller(), doluluk = 0.92 * Gorsel.A.kalabalik, W = (B.loca?.W || 3) + 0.7, L = Array.from({ length: DILIM }, () => M.map(() => [])), by = []; grup = new T.Group(); grup.name = 'seyirci'; grup.userData.kalici = true;
    const faz = r() * 9, yog = (a, k) => 0.80 + 0.30 * Math.sin(a * 3 + faz) * Math.sin(a * 7.3 + k * 0.8 + faz * 2);        // yer yer sıkışık, yer yer seyrek
    for (let k = 1; k <= Arena.SIRA; k++) {
      const s = B.sira(k), rr = s.r + 0.17, n = Math.floor(PI * 2 * rr / 0.57);
      for (let i = 0; i < n; i++) {
        const a = (i + 0.5 + (r() - 0.5) * 0.22) / n * PI * 2, da = Math.atan2(Math.sin(a - PI), Math.cos(a - PI)); if (B.yoldaMi(a, s.r) || (k <= 5 && Math.abs(da) * rr < W) || r() > doluluk * yog(a, k)) continue;
        const d = Math.min(DILIM - 1, Math.floor(a / (PI * 2) * DILIM)), t = Math.floor(r() * M.length), e = r(), taraf = Math.floor((a / (PI * 2) * 8 + 0.4) % renkler.length), sever = r() < 0.16, ust = sever ? renkler[taraf] : UST[Math.floor(r() * UST.length)];
        L[d][t].push([Math.sin(a) * rr, s.y, Math.cos(a) * rr, a + PI + (r() - 0.5) * 0.44, 0.91 + r() * 0.15, r(), 0.16 + 0.78 * e, 0, paket(TENI[Math.floor(r() * TENI.length)], 0.85 + r() * 0.3), paket(ust, 0.72 + r() * 0.4), paket(ALT[Math.floor(r() * ALT.length)], 0.8 + r() * 0.4), paket(SAC[Math.floor(r() * SAC.length)])]);
        if (r() < 0.034) by.push([Math.sin(a) * rr, s.y, Math.cos(a) * rr, r(), taraf, 0.85 + r() * 0.4]);
      }
    }
    L.forEach((tl, d) => tl.forEach((kisi, t) => {
      if (!kisi.length) return; const g = new T.InstancedBufferGeometry(), m = M[t]; Object.entries(m.oz).forEach(([k, a]) => g.setAttribute(k, a)); g.setIndex(m.I); g.instanceCount = kisi.length;
      for (const [ad, b] of [['zYer', 0], ['zKisi', 4], ['zRenk', 8]]) { const v = new Float32Array(kisi.length * 4); kisi.forEach((q, i) => { for (let e = 0; e < 4; e++) v[i * 4 + e] = q[b + e]; }); g.setAttribute(ad, new T.InstancedBufferAttribute(v, 4)); }
      const a = (d + 0.5) / DILIM * PI * 2, rm = B.R + 1.6 + 4.6, c = new T.Vector3(Math.sin(a) * rm, 6.4, Math.cos(a) * rm); g.boundingSphere = new T.Sphere(c, Math.hypot(PI / DILIM * (B.R + 11), 5.2)); const ms = new T.Mesh(g, malzeme()); ms.receiveShadow = true; ms.matrixAutoUpdate = false; grup.add(ms); dilimler.push({ m: ms, c, u: m.u, u1: m.u1, a });
    }));
    bayraklar(by); scene.add(grup); locaKur(); return grup;
  }

  // ================= Taraftar bayrakları =================
  function bayraklar(L) {
    if (!L.length) return; const g = new T.InstancedBufferGeometry(), P = [], I = [], X = 9, Yk = 4; for (let y = 0; y <= Yk; y++) for (let x = 0; x <= X; x++) P.push(x / X, y / Yk, 0); for (let y = 0; y < Yk; y++) for (let x = 0; x < X; x++) { const a = y * (X + 1) + x; I.push(a, a + 1, a + X + 1, a + 1, a + X + 2, a + X + 1); }
    { const b = P.length / 3; for (const y of [0, 1]) for (let i = 0; i < 4; i++) P.push(i, y, 1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; I.push(b + i, b + j, b + 4 + i, b + j, b + 4 + j, b + 4 + i); } }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.instanceCount = L.length; const v = new Float32Array(L.length * 4), c = new Float32Array(L.length * 4); L.forEach((q, i) => { v.set([q[0], q[1], q[2], q[3]], i * 4); _c.set(renkler[q[4]]).multiplyScalar(0.8); c.set([_c.r, _c.g, _c.b, q[5]], i * 4); }); g.setAttribute('zYer', new T.InstancedBufferAttribute(v, 4)); g.setAttribute('zRenk', new T.InstancedBufferAttribute(c, 4)); g.boundingSphere = new T.Sphere(new T.Vector3(0, 6, 0), B.R + 14);
    if (!bezM) {
      bezM = new T.MeshStandardMaterial({ roughness: 0.85, side: T.DoubleSide }); bezM.userData.paylasimli = true; bezM.defines = { ZGECIR: 0.5 };
      bezM.onBeforeCompile = sh => {
        Gorsel.ortakEkle(sh); Object.assign(sh.uniforms, U);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float zZaman; uniform vec4 zRuzgar; uniform float zCosku; attribute vec4 zYer, zRenk; varying vec3 vRenk; varying vec2 vBu; vec3 zP, zN;\n' + /* glsl */`
void zBayrak() {
	vBu = vec2( -1.0 );
	float f = zYer.w * 6.2832, w = zZaman * ( 2.2 + 1.6 * fract( zYer.w * 5.3 ) + 2.4 * zCosku ) + f, eg = sin( w ) * ( 0.10 + 0.42 * zCosku ), eg2 = cos( w * 0.73 ) * 0.10, bo = 1.65 * zRenk.w; vec3 diz = normalize( vec3( eg, 1.0, eg2 ) ); vec3 dip = zYer.xyz + vec3( 0.0, 0.42 + 0.16 * zCosku, 0.0 );
	if ( position.z > 0.5 ) { float a = position.x * 1.5708; zP = dip + diz * position.y * bo + vec3( cos( a ), 0.0, sin( a ) ) * 0.014; zN = vec3( cos( a ), 0.0, sin( a ) ); vRenk = vec3( 0.16, 0.10, 0.05 ); return; }
	// kumaş rüzgârda dalgalanır: uca doğru büyüyen sinüsler
	vec3 rz = normalize( vec3( zRuzgar.x - cos( w ) * zCosku * 1.2, 0.0, zRuzgar.y + 0.001 ) ), yn = vec3( - rz.z, 0.0, rz.x ); float u = position.x, en = 0.92 * zRenk.w, yk = 0.56 * zRenk.w, k = u * 7.0 - zZaman * 7.5 - f, g = ( 0.25 + 0.75 * u ) * u * ( 0.115 + 0.05 * zRuzgar.z ); u *= 1.0 - 0.16 * step( 0.99, u ) * ( 1.0 - abs( position.y * 2.0 - 1.0 ) );
	zP = dip + diz * ( bo - yk + position.y * yk ) + rz * u * en * 0.96 + yn * ( sin( k + position.y * 1.1 ) * g + sin( k * 1.9 + 1.0 ) * g * 0.35 ) - vec3( 0.0, u * u * 0.10, 0.0 );
	float t = cos( k + position.y * 1.1 ) * g * 7.0 / en; zN = normalize( yn - rz * t ); vRenk = zRenk.rgb; vBu = vec2( position.x, position.y );
}`).replace('#include <beginnormal_vertex>', 'zBayrak(); vec3 objectNormal = zN;').replace('#include <begin_vertex>', 'vec3 transformed = zP;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRenk; varying vec2 vBu;').replace('#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb *= vRenk; if ( vBu.x > -0.5 ) { vec2 zb = vec2( ( vBu.x - 0.42 ) * 1.64, vBu.y - 0.5 ); float zk = max( abs( zb.x ) + abs( zb.y ) * 0.0, abs( zb.y ) ), zh = smoothstep( 0.27, 0.255, zk ) - smoothstep( 0.235, 0.22, zk ); zh = max( zh, smoothstep( 0.062, 0.05, min( length( zb ), length( abs( zb ) - 0.13 ) ) ) ); zh = max( zh, step( 0.93, abs( vBu.y * 2.0 - 1.0 ) ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.72, 0.56, 0.30 ), zh * 0.85 ); }');
      }; bezM.customProgramCacheKey = () => 'bayrak';
    }
    bayrak = new T.Mesh(g, bezM); bayrak.receiveShadow = true; bayrak.matrixAutoUpdate = false; grup.add(bayrak);
  }

  // ================= Loca: imparator ve muhafızlar =================
  function locaKur() {
    if (!B.loca || Gorsel.A.kalabalik < 0.6) return; const { m, W } = B.loca, d = new T.Vector3(0, 0, 1).transformDirection(m), yon = Math.atan2(d.x, d.z), koy = (x, z, kusam, renk, ten, tur) => { const h = Insan.yap(renk, ten), p = new T.Vector3(x, 0.10, z).applyMatrix4(m); Insan.giydir(h, Object.fromEntries(Object.entries(kusam).filter(([, id]) => Esya.al(id)))); h.position.copy(p); h.rotation.y = yon + (tur ? -Math.sign(x) * 0.18 : 0); h.userData.halka.material.opacity = 0; h.userData.halka.visible = false; h.userData.kalici = true; h.userData.locada = true; sahne.add(h); loca.push({ h, tur, t: 0, yon: h.rotation.y, p }); };
    koy(0.35, 0.12, { kafa: 'kafa.tac', govde: 'govde.bornoz', bacak: 'bacak.pijama', ayak: 'ayak.terlik' }, 4, 0, 0);
    if (Gorsel.A.kalabalik >= 1) { const z = { kafa: 'kafa.sovalye', govde: 'govde.plaka', bacak: 'bacak.plaka', ayak: 'ayak.demir', silah: 'silah.mizrak', kalkan: 'kalkan.demir' }; koy(-(W - 1.15), -0.05, z, 0, 1, 1); koy(W - 1.15, -0.05, z, 0, 2, 1); }
  }

  // ================= Her kare =================
  let hedef = 0.06, dal = -1, kare = 0, kutla = 0, sonDal = 0, sira = 0; const _v = new T.Vector3();
  function guncelle(dt, kamera, zaman) {
    if (!grup) return; hedef += (0.07 - hedef) * (1 - Math.exp(-dt * 0.55)); const s = U.zCosku; s.value += (hedef - s.value) * (1 - Math.exp(-dt * (hedef > s.value ? 7 : 1.6)));
    if (dal >= 0) { dal += dt * 1.15; const D = U.zDalga.value; D.x = dal; D.y = Math.min(1, dal * 2, (PI * 2.15 - dal) * 2) * 0.95; if (dal > PI * 2.15) { dal = -1; D.y = 0; } }
    const yakin = Gorsel.A.oran >= 1.25 ? 15 : 8; for (const d of dilimler) { const u = _v.copy(kamera.position).distanceTo(d.c) - 6, y = u < (d.y ? yakin + 1.5 : yakin); if (y !== d.y) { d.y = y; d.m.geometry.setDrawRange(y ? 0 : d.u, y ? d.u : d.u1); } }
    kare++; kutla = Math.max(0, kutla - dt); loca.forEach((k, i) => { k.t += dt; if ((kare + i) % 3) return; Insan.oynat(k.h, { dt: Math.min(0.1, k.t), rahat: true, blk: false, olu: false, kutla: !k.tur && kutla > 0, bakYaw: k.tur ? 0 : 0.45 * Math.sin(zaman * 0.37), basEgim: 0.22 }); k.t = 0; });
  }
  // k: 1 hoş bir hareket … 5 zafer
  function cosku(k) { hedef = Math.min(1, Math.max(hedef, 0.12) + k * 0.17); if (k >= 2) kutla = Math.max(kutla, 1.2 + k * 0.4); if (k >= 4) dalga(); }
  function dalga() { const t = performance.now(); if (dal >= 0 || t - sonDal < 9000) return; sonDal = t; dal = 0; }
  // Oyundaki renkler: taraftarların giysisi ve bayrakları
  function takimlar(L) { const y = (L || []).filter(x => x !== undefined); if (!y.length || y.join() === renkler.join()) return false; renkler = y; return true; }      // true: tribün yeniden kurulmalı
  return { kur, kaldir, guncelle, cosku, dalga, takimlar, get seviye() { return U.zCosku.value; }, get sayi() { return dilimler.reduce((t, d) => t + d.m.geometry.instanceCount, 0); }, get dilimler() { return dilimler; }, get loca() { return loca; } };
})();
