// =============================================================
// Zarena Savaşları - EFEKTLER (sürüm 23)
// Toz, duman, alev, kıvılcım, su, tüy, gül yaprağı; yere düşen taş ve tahta parçaları;
// meşale ve ateş çemberi; silah savurma izi; kumdaki ayak izleri ve yanıklar.
// Hepsi gerçek ışık alır: toz güneşte parlar, gölgede söner, meşalenin yanında turuncu olur.
// =============================================================

const Efekt = (() => {
  const T = THREE, PI = Math.PI, rs = (a = 1, b = 0) => b + Math.random() * (a - b), rn = a => (Math.random() - 0.5) * 2 * a;
  let ek = null, ana = null, hazir = false, gece = false;
  const O = () => Gorsel.ORTAK;

  // ================= 1) Uçuşan tanecikler =================
  const EN = 2400; let say = 0;
  const X = new Float32Array(EN * 3), V = new Float32Array(EN * 3), C = new Float32Array(EN * 4), B = new Float32Array(EN * 4), Y = new Float32Array(EN * 4), F = new Float32Array(EN * 4);
  // B: boy ilk, son · dönüş, dönüş hızı   Y: yaş, ömür, tür, tohum   F: hava direnci, yerçekimi, uzama, rüzgâr
  const TUR = { toz: 0, duman: 1, alev: 2, kivilcim: 3, damla: 4, parilti: 5, yaprak: 6, tuy: 7 };
  let dP, dR, dT, dV, geo, mat, ag;
  const ISIK4 = { value: Array.from({ length: 4 }, () => new T.Vector4(0, -99, 0, 1)) }, ISIKR = { value: Array.from({ length: 4 }, () => new T.Vector3()) };
  const U = { zGunesD: { value: new T.Vector3() }, zGunesR: { value: new T.Color() }, zCevreR: { value: new T.Color() }, tGolge: { value: null }, zGolgeM: { value: new T.Matrix4() }, zGolgeVar: { value: 0 }, zAlevG: { value: 1 }, zIsikP: ISIK4, zIsikR: ISIKR };

  const ISIKKOD = /* glsl */`
uniform vec3 zGunesD, zGunesR, zCevreR; uniform sampler2D tGolge; uniform mat4 zGolgeM; uniform float zGolgeVar; uniform vec4 zIsikP[ 4 ]; uniform vec3 zIsikR[ 4 ];
uniform vec4 zMesale; uniform float zMesaleA, zZaman; uniform vec3 zMesaleRenk;
#include <packing>
float gunesVar( vec3 w ) { if ( zGolgeVar < 0.5 ) return 1.0; vec3 s = ( zGolgeM * vec4( w, 1.0 ) ).xyz; if ( s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0 ) return 1.0; return step( s.z - 0.003, unpackRGBAToDepth( texture2D( tGolge, s.xy ) ) ); }
vec3 yakinIsik( vec3 w ) {
	vec3 t = vec3( 0.0 );
	for ( int i = 0; i < 4; i ++ ) { vec3 d = zIsikP[ i ].xyz - w; float m = max( zIsikP[ i ].w, 0.1 ), k = clamp( 1.0 - dot( d, d ) / ( m * m ), 0.0, 1.0 ); t += zIsikR[ i ] * k * k / ( dot( d, d ) + 0.4 ); }
	if ( zMesale.w > 0.0 ) { float zb = zMesale.z / 6.2831853, k = floor( ( atan( w.x, w.z ) - zMesaleA ) * zb + 0.5 ), a = k / zb + zMesaleA; vec3 d = vec3( sin( a ) * zMesale.x, zMesale.y, cos( a ) * zMesale.x ) - w; t += zMesaleRenk * zMesale.w / ( dot( d, d ) + 0.5 ); }
	return t * 0.32;
}`;
  const YUMUSAK = /* glsl */`
uniform sampler2D tDerin; uniform mat4 zTersProj; uniform vec2 zEkran; uniform float zYumusak;
float yumusat( float derin, float kalin ) { if ( zYumusak < 0.5 ) return 1.0; vec2 u = gl_FragCoord.xy / zEkran; vec4 p = zTersProj * vec4( u * 2.0 - 1.0, texture2D( tDerin, u ).r * 2.0 - 1.0, 1.0 ); return clamp( ( - p.z / p.w - derin ) / kalin, 0.0, 1.0 ); }
vec3 alevRenk( float t ) { return vec3( 1.0, 0.30 + 0.42 * t, 0.035 + 0.42 * t * t * t ) * ( 0.35 + 7.5 * t * t ); }`;
  const SON = '\n\t#include <tonemapping_fragment>\n\t#include <colorspace_fragment>\n';
  const derinU = () => ({ tDerin: Gorsel.KARE.derin, zTersProj: Gorsel.KARE.tersProj, zEkran: Gorsel.KARE.ekran, zYumusak: Gorsel.KARE.yumusak });
  const ortakU = () => { const o = O(); return { zGurultu: o.zGurultu, zZaman: o.zZaman, zMesale: o.zMesale, zMesaleA: o.zMesaleA, zMesaleRenk: o.zMesaleRenk, zRuzgar: o.zRuzgar }; };
  const KARISIM = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, side: T.DoubleSide };

  function tanecikKur() {
    geo = new T.InstancedBufferGeometry(); const q = new T.PlaneGeometry(1, 1); geo.index = q.index; geo.setAttribute('position', q.attributes.position);
    const yeni = n => { const a = new T.InstancedBufferAttribute(new Float32Array(EN * n), n); a.setUsage(T.DynamicDrawUsage); return a; };
    geo.setAttribute('iP', dP = yeni(4)); geo.setAttribute('iR', dR = yeni(4)); geo.setAttribute('iT', dT = yeni(4)); geo.setAttribute('iV', dV = yeni(4)); geo.instanceCount = 0;
    mat = new T.ShaderMaterial({ ...KARISIM, uniforms: { ...ortakU(), ...derinU(), ...U },
      vertexShader: ISIKKOD + /* glsl */`
attribute vec4 iP, iR, iT, iV; varying vec2 vK; varying vec4 vRenk; varying vec4 vT; varying float vDerin, vBoy; varying vec3 vG, vA, vGY;
void main() {
	vec3 w = iP.xyz; vec4 mv = viewMatrix * vec4( w, 1.0 ); vec2 k = position.xy; vK = k * 2.0; vT = iT; vRenk = iR; vBoy = iP.w;
	if ( iV.w > 0.0 ) {      // hızına doğru uzayan (kıvılcım, damla)
		vec3 vv = ( viewMatrix * vec4( iV.xyz, 0.0 ) ).xyz; float L = length( vv.xy ); vec2 d = L > 1e-4 ? vv.xy / L : vec2( 0.0, 1.0 );
		mv.xy += d * k.y * ( iP.w + L * iV.w ) + vec2( d.y, - d.x ) * k.x * iP.w;
	} else { float s = sin( iT.x ), c = cos( iT.x ); vec2 kk = k; if ( iT.y > 5.5 ) kk.x *= cos( iT.x * 2.3 + iT.w * 40.0 ) * 0.85 + 0.15 * sign( cos( iT.x * 2.3 + iT.w * 40.0 ) ); mv.xy += vec2( c * kk.x - s * kk.y, s * kk.x + c * kk.y ) * iP.w; }
	vDerin = - mv.z; gl_Position = projectionMatrix * mv;
	vec3 bak = normalize( w - cameraPosition ); float on = max( dot( bak, zGunesD ), 0.0 );
	vG = zGunesR * gunesVar( w ) * 0.32; vGY = ( viewMatrix * vec4( zGunesD, 0.0 ) ).xyz; vG *= 1.0 + 2.4 * on * on * on * on; vA = zCevreR + yakinIsik( w );
}`,
      fragmentShader: YUMUSAK + /* glsl */`
uniform sampler2D zGurultu; uniform float zAlevG; varying vec2 vK; varying vec4 vRenk; varying vec4 vT; varying float vDerin, vBoy; varying vec3 vG, vA, vGY;
void main() {
	float r = length( vK ), tur = vT.y, yas = vT.z; vec4 c = vec4( 0.0 );
	if ( tur < 2.5 ) {
		if ( r > 1.0 ) discard;
		vec2 nu = vK * 0.15 + vec2( vT.w, fract( vT.w * 7.31 ) );
		vec4 a = texture2D( zGurultu, nu + vec2( 0.0, yas * 0.05 ) ), b = texture2D( zGurultu, nu * 2.7 - vec2( yas * 0.08, 0.3 ) );
		float n = a.r * 0.62 + b.g * 0.38, ken = 1.0 - smoothstep( 0.15, 1.0, r );
		if ( tur < 1.5 ) {
			float d = smoothstep( 0.05, tur < 0.5 ? 0.95 : 0.70, ken * ( 0.35 + n * 1.35 ) - yas * 0.16 );
			vec3 nn = normalize( vec3( vK * 0.85 + ( vec2( a.g, b.r ) - 0.5 ) * 2.2, sqrt( max( 0.0, 1.0 - r * r ) ) + 0.2 ) );
			float g = clamp( ( dot( nn, vGY ) + 0.55 ) / 1.55, 0.0, 1.0 );
			float al = d * vRenk.a * yumusat( vDerin, max( 0.05, vBoy * 0.45 ) ) * smoothstep( 0.25, 0.9, vDerin );
			c = vec4( vRenk.rgb * ( vG * g + vA * ( 0.80 + 0.35 * nn.y ) ) * al, al );
		} else {
			vec4 y1 = texture2D( zGurultu, nu * 1.9 + vec2( vT.w * 3.1, - yas * 0.10 ) ), y2 = texture2D( zGurultu, nu * 4.6 - vec2( 0.17, yas * 0.16 ) );
			float rr = r + ( y1.r - 0.5 ) * 1.15 + ( y2.g - 0.5 ) * 0.55; float d = ( 1.0 - smoothstep( 0.05, 0.92, rr ) ) * smoothstep( 1.0, 0.80, r );
			d = clamp( d * ( 0.55 + 0.9 * y2.b ) * ( 1.18 - yas * 0.75 ) - yas * 0.30, 0.0, 1.0 ); float al = smoothstep( 0.02, 0.42, d ) * yumusat( vDerin, max( 0.05, vBoy * 0.35 ) );
			vec3 e = alevRenk( clamp( d * ( 0.98 - yas * 0.50 ), 0.0, 0.92 ) ) * vRenk.rgb * zAlevG * vRenk.a * ( 1.0 - yas * yas );
			c = vec4( e * al, al * ( 0.22 + 0.35 * yas ) );
		}
	} else if ( tur < 3.5 ) {
		float x = 1.0 - abs( vK.x ), y = 1.0 - abs( vK.y ); float s = x * x * smoothstep( 0.0, 0.7, y ) * yumusat( vDerin, 0.02 );
		c = vec4( vRenk.rgb * vRenk.a * s * ( 1.0 - yas * yas ) * zAlevG, 0.0 );
	} else if ( tur < 4.5 ) {
		float d = 1.0 - smoothstep( 0.70, 1.0, r ); if ( d <= 0.0 ) discard; vec3 nn = vec3( vK, sqrt( max( 0.0, 1.0 - r * r ) ) );
		float al = d * vRenk.a * yumusat( vDerin, 0.015 ), par = pow( max( dot( normalize( vGY + vec3( 0.0, 0.0, 1.0 ) ), nn ), 0.0 ), 60.0 );
		c = vec4( vRenk.rgb * ( vG * ( 0.35 + 0.65 * max( dot( nn, vGY ), 0.0 ) ) + vA * ( 0.7 + 0.5 * nn.y ) ) * al + ( vG * 9.0 * par + vA * 0.55 * pow( r, 4.0 ) ) * al, al );
	} else if ( tur < 5.5 ) {
		float s = exp( - r * r * 5.0 ) - 0.0067; c = vec4( vRenk.rgb * vRenk.a * max( s, 0.0 ) * sin( PI2 * clamp( yas, 0.0, 1.0 ) ) * yumusat( vDerin, max( 0.05, vBoy * 0.5 ) ), 0.0 );
	} else {
		vec2 q = vK; float d;
		if ( tur < 6.5 ) { q.y += 0.22 * q.x * q.x; d = 1.0 - smoothstep( 0.80, 0.90, length( vec2( q.x * ( 1.10 + 0.45 * q.y ), q.y * 1.02 ) ) ); }
		else { float w = 0.30 * sqrt( max( 0.0, 1.0 - q.y * q.y ) ) * ( 1.0 - 0.35 * q.y ); q.x += 0.16 * q.y * q.y; float kil = 0.82 + 0.18 * sin( ( q.y * 1.4 + abs( q.x ) * 1.5 ) * 34.0 ); d = ( 1.0 - smoothstep( w * 0.8, w, abs( q.x ) ) ) * kil; d = max( d, ( 1.0 - smoothstep( 0.012, 0.03, abs( q.x ) ) ) * step( abs( q.y ), 0.98 ) ); }
		if ( d <= 0.02 ) discard; float al = d * vRenk.a * yumusat( vDerin, 0.02 ); vec3 g = vRenk.rgb * ( 0.80 + 0.28 * q.y );
		c = vec4( g * ( vG * ( 0.55 + 0.45 * abs( vGY.z ) ) + vA ) * al, al );
	}
	gl_FragColor = c;`.replace('PI2', '3.14159265') + SON + '}' });
    const m = new T.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 10; ek.add(m); ag = m;
  }

  // Bir tanecik ekle
  function ekle(tur, x, y, z, vx, vy, vz, o) {
    let i = say; if (say >= EN) i = Math.random() * EN | 0; else say++;
    const a = i * 3, b = i * 4, r = o.renk; X[a] = x; X[a + 1] = y; X[a + 2] = z; V[a] = vx; V[a + 1] = vy; V[a + 2] = vz;
    C[b] = r[0]; C[b + 1] = r[1]; C[b + 2] = r[2]; C[b + 3] = o.a ?? 1; B[b] = o.b0; B[b + 1] = o.b1 ?? o.b0; B[b + 2] = o.don ?? rs(6.28); B[b + 3] = o.dh ?? rn(0.7);
    Y[b] = 0; Y[b + 1] = o.omur; Y[b + 2] = tur; Y[b + 3] = Math.random(); F[b] = o.dir ?? 1.5; F[b + 1] = o.g ?? 0; F[b + 2] = o.uz ?? 0; F[b + 3] = o.ruz ?? 0;
  }
  function tasi(a, b) { if (a === b) return; X.copyWithin(a * 3, b * 3, b * 3 + 3); V.copyWithin(a * 3, b * 3, b * 3 + 3); for (const L of [C, B, Y, F]) L.copyWithin(a * 4, b * 4, b * 4 + 4); }
  const kova = new Uint16Array(130), sirala = new Uint16Array(EN), anahtar = new Uint8Array(EN);
  function tanecikGuncelle(dt, kam) {
    const rz = O().zRuzgar.value, zz = O().zZaman.value;
    for (let i = 0; i < say; i++) {
      const b = i * 4, a = i * 3; Y[b] += dt; if (Y[b] >= Y[b + 1]) { say--; tasi(i, say); i--; continue; }
      const tur = Y[b + 2], k = Math.exp(-F[b] * dt), g = F[b + 1], w = F[b + 3];
      V[a] *= k; V[a + 1] = V[a + 1] * k - 9.81 * g * dt; V[a + 2] *= k;
      if (w) { const t = 1 - k; V[a] += rz.x * rz.z * w * t * 1.2; V[a + 2] += rz.y * rz.z * w * t * 1.2; }
      if (tur >= 6) { V[a] += Math.sin(zz * 3 + i) * dt * 1.6; V[a + 2] += Math.cos(zz * 2.6 + i * 1.7) * dt * 1.6; }
      X[a] += V[a] * dt; X[a + 1] += V[a + 1] * dt; X[a + 2] += V[a + 2] * dt; B[b + 2] += B[b + 3] * dt;
      if (X[a + 1] < 0.02) {
        if (tur === 3) { X[a + 1] = 0.02; if (V[a + 1] < -0.6) { V[a + 1] *= -0.42; V[a] *= 0.7; V[a + 2] *= 0.7; } else V[a + 1] = 0; }
        else if (tur === 4) { if (V[a + 1] < -1.5 && Math.random() < 0.3) izBas(X[a], X[a + 2], 0, 0.05 + B[b] * 1.6, 0.05 + B[b] * 1.6, 'islak', 0.8); say--; tasi(i, say); i--; continue; }
        else if (tur >= 6) { X[a + 1] = 0.02 + 0.004 * (i % 3); V[a] = V[a + 1] = V[a + 2] = 0; B[b + 3] = 0; F[b + 1] = 0; F[b + 3] = 0; }
      }
    }
    // uzaktan yakına sırala
    const m = kam.matrixWorldInverse.elements; kova.fill(0);
    for (let i = 0; i < say; i++) { const a = i * 3, z = -(m[2] * X[a] + m[6] * X[a + 1] + m[10] * X[a + 2] + m[14]), k = z <= 0 ? 127 : Math.max(0, 127 - Math.min(127, Math.log2(1 + z) * 21) | 0); anahtar[i] = k; kova[k + 1]++; }
    for (let k = 1; k < 130; k++) kova[k] += kova[k - 1]; for (let i = 0; i < say; i++) sirala[kova[anahtar[i]]++] = i;
    const P1 = dP.array, R1 = dR.array, T1 = dT.array, V1 = dV.array;
    for (let j = 0; j < say; j++) {
      const i = sirala[j], a = i * 3, b = i * 4, q = j * 4, t = Y[b] / Y[b + 1], tur = Y[b + 2];
      P1[q] = X[a]; P1[q + 1] = X[a + 1]; P1[q + 2] = X[a + 2]; P1[q + 3] = B[b] + (B[b + 1] - B[b]) * (tur < 2 ? Math.sqrt(t) : t);
      const s = tur < 2 ? Math.min(1, t * 9) * (1 - t) * (1 - t * 0.35) : tur === 2 ? Math.min(1, t * 8) : tur >= 6 ? Math.min(1, (1 - t) * 6) : tur === 4 ? Math.min(1, (1 - t) * 4) : 1;
      R1[q] = C[b]; R1[q + 1] = C[b + 1]; R1[q + 2] = C[b + 2]; R1[q + 3] = C[b + 3] * s; T1[q] = B[b + 2]; T1[q + 1] = tur; T1[q + 2] = t; T1[q + 3] = Y[b + 3];
      V1[q] = V[a]; V1[q + 1] = V[a + 1]; V1[q + 2] = V[a + 2]; V1[q + 3] = F[b + 2];
    }
    geo.instanceCount = say; for (const d of [dP, dR, dT, dV]) { d.clearUpdateRanges(); d.addUpdateRange(0, say * 4); d.needsUpdate = true; } ag.visible = say > 0;
  }

  // ================= 2) Yere düşen parçalar (taş, tahta, demir, domates…) =================
  const KN = 260; let kMesh = null, kSon = 0; const K = Array.from({ length: KN }, () => null), _m = new T.Matrix4(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(), _e = new T.Euler(), _c = new T.Color();
  function parcaKur() {
    const g = new T.IcosahedronGeometry(1, 0), p = g.attributes.position, h = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); if (!h.has(k)) h.set(k, 0.62 + Math.random() * 0.55); const f = h.get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.8, p.getZ(i) * f); } g.computeVertexNormals();
    kMesh = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: 0.85 }), KN); kMesh.castShadow = true; kMesh.receiveShadow = true; kMesh.frustumCulled = false; kMesh.instanceMatrix.setUsage(T.DynamicDrawUsage); kMesh.setColorAt(0, _c.setRGB(1, 1, 1)); _m.makeScale(0, 0, 0); for (let i = 0; i < KN; i++) kMesh.setMatrixAt(i, _m); kMesh.userData.kalici = true; ana.add(kMesh);
  }
  const KSEKIL = { tas: () => [rs(1.2, 0.7), rs(1, 0.6), rs(1.2, 0.7)], kiymik: () => [0.16, 0.12, rs(2.6, 1.2)], sac: () => [rs(1.3, 0.6), 0.10, rs(1.3, 0.6)], et: () => [rs(1.1, 0.7), rs(0.8, 0.5), rs(1.1, 0.7)], buz: () => [rs(0.7, 0.4), rs(1.6, 0.8), rs(0.7, 0.4)] };
  function parca(x, y, z, o = {}) {
    const n = Math.round((o.sayi || 6) * Gorsel.A.parcacik), h = o.hiz || 3; for (let j = 0; j < n; j++) {
      const a = rs(6.283), u = Math.sqrt(Math.random()) * h, r = o.renk || [0.45, 0.38, 0.30], t = rs(1.15, 0.75);
      K[kSon] = { x, y, z, vx: Math.cos(a) * u + (o.vx || 0), vy: rs(1, 0.35) * h * (o.yuk ?? 1), vz: Math.sin(a) * u + (o.vz || 0), q: new T.Quaternion().setFromEuler(_e.set(rs(6), rs(6), rs(6))), w: new T.Vector3(rn(14), rn(14), rn(14)), s: KSEKIL[o.sekil || 'tas']().map(k => k * (o.boy || 0.03) * rs(1.3, 0.6)), t: 0, omur: (o.omur || 7) * rs(1.2, 0.8), yer: false }; kMesh.setColorAt(kSon, _c.setRGB(r[0] * t, r[1] * t, r[2] * t)); kSon = (kSon + 1) % KN;
    } kMesh.instanceColor.needsUpdate = true;
  }
  function parcaGuncelle(dt) {
    let var_ = false; for (let i = 0; i < KN; i++) {
      const k = K[i]; if (!k) continue; var_ = true; k.t += dt; if (k.t > k.omur) { K[i] = null; kMesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; }
      if (!k.yer) {
        k.vy -= 9.81 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt; const wl = k.w.length(); if (wl > 0.01) k.q.premultiply(_q.setFromAxisAngle(_p.copy(k.w).multiplyScalar(1 / wl), wl * dt)); const y0 = Math.min(k.s[0], k.s[1], k.s[2]) * 0.8;
        if (k.y < y0) { k.y = y0; if (k.vy < -0.7) { k.vy *= -0.34; k.vx *= 0.55; k.vz *= 0.55; k.w.multiplyScalar(0.5); } else { k.yer = Math.hypot(k.vx, k.vz) < 0.15; k.vy = 0; k.vx *= 0.7; k.vz *= 0.7; k.w.multiplyScalar(0.6); } }
      }
      const f = Math.min(1, (k.omur - k.t) * 1.5); kMesh.setMatrixAt(i, _m.compose(_p.set(k.x, k.y - (1 - f) * 0.03, k.z), k.q, _s.set(k.s[0] * f, k.s[1] * f, k.s[2] * f)));
    } kMesh.visible = var_; if (var_) kMesh.instanceMatrix.needsUpdate = true;
  }

  // ================= 3) Ateşler: meşale, mangal, mum, ateş çemberi =================
  const AN = 420, ates = new Set(); let aGeo, aA, aB, aC, aMesh; const cember = { r: 0, guc: 0 };
  function atesKur() {
    aGeo = new T.InstancedBufferGeometry(); const q = new T.PlaneGeometry(1, 1, 1, 1); q.translate(0, 0.5, 0); aGeo.index = q.index; aGeo.setAttribute('position', q.attributes.position); aGeo.setAttribute('uv', q.attributes.uv);
    aGeo.setAttribute('iA', aA = new T.InstancedBufferAttribute(new Float32Array(AN * 4), 4)); aGeo.setAttribute('iB', aB = new T.InstancedBufferAttribute(new Float32Array(AN * 4), 4)); aGeo.setAttribute('iC', aC = new T.InstancedBufferAttribute(new Float32Array(AN * 4), 4)); for (const q of [aA, aB, aC]) q.setUsage(T.DynamicDrawUsage); aGeo.instanceCount = 0;
    const m = new T.ShaderMaterial({ ...KARISIM, uniforms: { ...ortakU(), ...derinU(), zAlevG: U.zAlevG }, vertexShader: /* glsl */`
attribute vec4 iA, iB, iC; varying vec2 vU; varying float vDerin, vToh, vGuc, vEn, vAk, vBk, vTb; uniform vec4 zRuzgar; uniform float zZaman;
void main() { vU = vec2( uv.x * 2.0 - 1.0, uv.y ); vToh = iB.z; vGuc = iB.y; vTb = iB.w; vEn = iB.x / iA.w;
	vec3 w = iA.xyz, bak = cameraPosition - w; float yat = length( bak.xz ); vec3 sag = normalize( vec3( bak.z, 0.0, - bak.x ) + vec3( 1e-5, 0.0, 0.0 ) );
	vec3 yuk = normalize( vec3( - bak.x * bak.y / max( yat, 0.3 ), yat, - bak.z * bak.y / max( yat, 0.3 ) ) ); yuk = normalize( mix( vec3( 0.0, 1.0, 0.0 ), yuk, 0.45 ) );
	float h = position.y; vAk = 1.0; vBk = pow( max( iA.w / 0.62, 1.0 ), 0.34 );
	if ( iC.w > 0.5 ) { vec3 yn = cross( iC.xyz, bak ); w += normalize( yn + vec3( 1e-5 ) ) * position.x * iB.x + iC.xyz * h * iA.w; vAk = iC.w; }      // bir yöne savrulan alev
	else w += sag * position.x * iB.x + yuk * h * iA.w + vec3( zRuzgar.x, 0.0, zRuzgar.y ) * zRuzgar.z * h * h * iA.w * 0.16;
	vec4 mv = viewMatrix * vec4( w, 1.0 ); vDerin = - mv.z; gl_Position = projectionMatrix * mv; }`, fragmentShader: YUMUSAK + /* glsl */`
uniform sampler2D zGurultu; uniform float zZaman, zAlevG; varying vec2 vU; varying float vDerin, vToh, vGuc, vEn, vAk, vBk, vTb;
void main() {
	float y = vU.y, t = zZaman * vAk * sqrt( vBk ) * 1.05, e = max( vEn, 0.25 ) * sqrt( vBk ), yb = y * vBk;      // büyük alevde girdaplar da sıklaşır
	float n1 = texture2D( zGurultu, vec2( vU.x * 0.11 * e + vToh, yb * 0.17 - t * 0.34 ) ).r - 0.5, n2 = texture2D( zGurultu, vec2( vU.x * 0.23 * e - vToh * 1.7, yb * 0.36 - t * 0.72 ) ).g - 0.5, n3 = texture2D( zGurultu, vec2( vU.x * 0.5 * e + vToh * 2.3, yb * 0.8 - t * 1.45 ) ).b - 0.5;
	float x = vU.x + ( n1 * 2.3 + n2 * 1.1 ) * smoothstep( 0.02, 0.7, y );
	float w = mix( ( 0.62 * pow( 1.0 - y, 0.75 ) + 0.10 ) * smoothstep( -0.10, 0.16, y ), 0.94 * pow( 1.0 - y, 0.8 ) + 0.05, vTb );      // vTb: tabanı geniş alev (ateş duvarı)
	float g = 1.0 - smoothstep( w * 0.15, w, abs( x ) );
	float ham = g * ( 1.0 - smoothstep( 0.42, 1.0, y - ( n1 + n2 ) * 1.1 ) ) + ( n2 * 0.9 + n3 * 0.8 ) * g * ( 0.35 + y ) * ( 0.85 + 0.25 * vBk );
	float d = smoothstep( 0.06, 0.78, ham ) * smoothstep( 0.0, 0.05, y ) * smoothstep( 1.0, 0.93, abs( vU.x ) );
	float al = yumusat( vDerin, 0.14 ); float si = clamp( ( ham * 0.80 + n3 * 0.75 + n2 * 0.35 ) * ( 1.12 - y * 0.62 ), 0.0, 1.0 );      // iç sıcaklık: ortası sarı, kenarı koyu turuncu
	vec3 c = alevRenk( si * mix( 1.0, 0.86, clamp( vBk - 1.0, 0.0, 1.0 ) ) ) * d; c += vec3( 0.10, 0.22, 0.9 ) * g * smoothstep( 0.16, 0.02, y ) * 0.35;
	gl_FragColor = vec4( c * al * vGuc * zAlevG, d * al * mix( 0.42, 0.80, vTb ) );` + SON + '}' });
    aMesh = new T.Mesh(aGeo, m); aMesh.frustumCulled = false; aMesh.renderOrder = 12; ek.add(aMesh);
  }
  // Sürekli yanan ateş: {x,y,z,en,boy,guc, isik (0..), duman (0..1)}
  function atesYak(o) { const a = { en: 0.3, boy: 0.5, guc: 1, isik: 0, duman: 0, t: Math.random() * 9, tohum: Math.random() * 5, ...o }; ates.add(a); return a; }
  function atesSondur(a) { ates.delete(a); }
  function atesGuncelle(dt, kam) {
    let n = 0; const A1 = aA.array, B1 = aB.array, C1 = aC.array, yaz = (x, y, z, boy, en, guc, th, yn, tb = 0) => { if (n >= AN) return; const q = n++ * 4; A1[q] = x; A1[q + 1] = y; A1[q + 2] = z; A1[q + 3] = boy; B1[q] = en; B1[q + 1] = guc; B1[q + 2] = th; B1[q + 3] = tb; if (yn) { C1[q] = yn.x; C1[q + 1] = yn.y; C1[q + 2] = yn.z; C1[q + 3] = 2.4; } else C1[q + 3] = 0; };
    ates.forEach(a => { a.t += dt; if (a.gor === false) return; const p = a.bagli ? a.bagli() : a; if (!p) return; yaz(p.x, p.y, p.z, a.boy, a.en, a.guc, a.tohum, a.yon, a.taban);
      if (a.duman && Math.random() < dt * 5 * a.duman * Gorsel.A.parcacik) ekle(1, p.x + rn(a.en * 0.2), p.y + a.boy * 0.8, p.z + rn(a.en * 0.2), rn(0.1), rs(0.9, 0.6), rn(0.1), { renk: [0.10, 0.09, 0.085], a: 0.16 * a.duman, b0: a.en * 0.5, b1: a.en * 2.6, omur: rs(3, 1.8), dir: 0.5, g: -0.02, ruz: 0.8 });
      if (a.duman && Math.random() < dt * 1.6) ekle(3, p.x + rn(a.en * 0.3), p.y + a.boy * 0.5, p.z + rn(a.en * 0.3), rn(0.5), rs(1.8, 0.8), rn(0.5), { renk: [9, 3.2, 0.6], a: 1, b0: 0.010, omur: rs(1.6, 0.6), dir: 0.8, g: -0.05, uz: 0.012, ruz: 0.8 }); });
    if (cember.r > 0 && cember.guc > 0.01) { const cv = 2 * PI * cember.r, m = Math.min(AN - n - 24, Math.max(24, Math.round(cv / 0.42 * Math.min(1, 0.5 + 0.5 * Gorsel.A.parcacik)))), en = cv / m * 2.5, zz = O().zZaman.value;
      // iki sıra: arkada yüksek diller, önde alçak alevler; her dil kendi hızıyla yükselip alçalır
      for (let i = 0; i < m; i++) { const a = (i + 0.4 * Math.sin(i * 12.9)) / m * PI * 2, on = i & 1, r = cember.r + (on ? -0.16 : 0.16) + 0.10 * Math.sin(i * 7.3), k = (on ? 0.55 : 0.95) + 0.30 * Math.sin(i * 5.1 + zz * 1.7) + 0.16 * Math.sin(i * 2.3 - zz * 3.1); yaz(Math.sin(a) * r, -0.13, Math.cos(a) * r, 1.6 * k * cember.guc, en * (on ? 0.9 : 1.15), (on ? 0.62 : 0.54) * cember.guc, i * 0.377 % 5, null, 0.85); }
      if (Math.random() < dt * 26 * Gorsel.A.parcacik) { const a = rs(6.283), x = Math.sin(a) * cember.r, z = Math.cos(a) * cember.r; ekle(1, x, 0.8, z, 0, 1.2, 0, { renk: [0.07, 0.06, 0.055], a: 0.22, b0: 0.5, b1: 2.4, omur: 3, dir: 0.4, ruz: 0.9 }); ekle(3, x, 0.4, z, rn(0.8), rs(3, 1.4), rn(0.8), { renk: [10, 3.4, 0.6], b0: 0.012, omur: rs(1.8, 0.8), dir: 0.8, uz: 0.012, ruz: 0.9 }); } }
    aGeo.instanceCount = n; aMesh.visible = n > 0; aA.needsUpdate = aB.needsUpdate = aC.needsUpdate = true;
  }

  // Havada uçan ateş topu: hızının tersine savrulan üç alev dili. topKare(top, x,y,z, vx,vy,vz) her kare çağrılır
  function topYak(boy = 1) { return { boy, t: 0, L: [0, 1, 2].map(i => atesYak({ en: (0.62 - i * 0.12) * boy, boy: (1.25 - i * 0.30) * boy, guc: (boy > 1.5 ? 0.85 : 0.5) - i * 0.07, yon: new T.Vector3(0, 1, 0) })) }; }
  function topKare(o, x, y, z, vx, vy, vz, dt) {
    o.t += dt; const h = Math.hypot(vx, vy, vz) || 1, b = o.boy; o.L.forEach((a, i) => { const s = Math.sin(o.t * (17 + i * 5) + i * 2) * 0.10; a.yon.set(-vx / h + s * vz / h, -vy / h + 0.10 + 0.06 * i, -vz / h - s * vx / h).normalize(); const k = 0.20 * b; a.x = x - a.yon.x * k; a.y = y - a.yon.y * k; a.z = z - a.yon.z * k; a.gor = true; a.boy = (1.25 - i * 0.30) * b * Math.min(1, 0.25 + o.t * 5); });
    ekle(5, x, y, z, 0, 0, 0, { renk: [9, 3.4, 0.9], a: 1, b0: 0.62 * b, omur: Math.max(0.03, dt * 1.7) }); ekle(5, x, y, z, 0, 0, 0, { renk: [14, 8.5, 3.6], a: 1, b0: 0.30 * b, omur: Math.max(0.03, dt * 1.7) });
  }
  function topSondur(o) { o.L.forEach(atesSondur); }

  // Anka tüyü: ölümden dönenin sırtından ateş kanatlar açılır, çevresinde alev halkası döner
  const ankalar = [], KANAT = [[80, 1.10], [62, 1.55], [44, 1.95], [25, 1.90], [6, 1.50], [-14, 1.05]];
  function anka(h) {
    const a = { h, t: 0, K: [], C: [] }, p = h.position;
    for (const s of [-1, 1]) KANAT.forEach(([d, b], i) => a.K.push({ s, d: d * PI / 180, b, i, f: atesYak({ en: 0.6, boy: 0.01, guc: 0, gor: false, taban: 0.45, yon: new T.Vector3(0, 1, 0), tohum: i * 0.7 + s * 0.3 + 1 }) }));
    for (let i = 0; i < 9; i++) a.C.push({ a: i / 9 * PI * 2, f: atesYak({ en: 0.6, boy: 0.01, guc: 0, taban: 0.6, gor: false, tohum: i * 0.41 }) });
    ankalar.push(a); cakma(p.x, p.y + 1.2, p.z, 0xffa050, 110, 0.6, 14); ekle(5, p.x, p.y + 1.1, p.z, 0, 0, 0, { renk: [20, 11, 4], a: 1, b0: 1.6, b1: 3.4, omur: 0.18 });
    kivilcim(p.x, p.y + 0.8, p.z, 60, { hiz: 5.5, vy: 3, sure: 2.6 }); tuy(p.x, p.y + 1.7, p.z, 16, [1.5, 0.42, 0.06]); dusme(p.x, p.z, 1.1); izBas(p.x, p.z, rs(6.28), 0.95, 0.95, 'yanik', 0.85);
  }
  function ankaGuncelle(dt) {
    for (let i = ankalar.length - 1; i >= 0; i--) {
      const a = ankalar[i], p = a.h.position, y = a.h.rotation.y, c = Math.cos(y), s = Math.sin(y), t = a.t += dt, ac = Math.min(1, t / 0.24), k = ac * (2 - ac) * Math.min(1, Math.max(0, (2.0 - t) / 0.6)), cirp = Math.sin(t * 7.5) * 0.28;
      if (t > 2 || !a.h.parent) { a.K.forEach(q => atesSondur(q.f)); a.C.forEach(q => atesSondur(q.f)); isik('anka' + a.h.id, 0, 0, 0, 0, 0); ankalar.splice(i, 1); continue; }
      a.K.forEach(q => { const f = q.f, g = q.d * (0.2 + 0.8 * ac) + cirp * (0.5 + q.i * 0.12), x = q.s * Math.cos(g), z = -0.26, rx = q.s * 0.12, rz = -0.15; f.yon.set(x * c + z * s, Math.sin(g), -x * s + z * c).normalize(); f.x = p.x + rx * c + rz * s; f.z = p.z - rx * s + rz * c; f.y = p.y + 1.32 - q.i * 0.035; f.boy = q.b * k; f.en = 0.30 + 0.34 * k; f.guc = 0.66 * k; f.gor = k > 0.02; });
      const hk = Math.max(0, 1 - t / 1.3); a.C.forEach((q, j) => { const f = q.f, r = 0.42 + t * 0.45, w = q.a + t * 2.4; f.x = p.x + Math.sin(w) * r; f.z = p.z + Math.cos(w) * r; f.y = p.y - 0.08; f.boy = (1.15 + 0.45 * Math.sin(j * 5 + t * 9)) * Math.min(1, t * 7) * hk + 0.01; f.guc = 0.6 * Math.min(1, hk * 2); f.gor = hk > 0.03; });
      isik('anka' + a.h.id, p.x, p.y + 1.6, p.z, 0xffa04a, 55 * k, 12); if (Math.random() < dt * 40 * k) { const w = rs(6.283), r = rs(1.5, 0.3); ekle(3, p.x + Math.cos(w) * r, p.y + rs(2.2, 0.6), p.z + Math.sin(w) * r, rn(0.5), rs(2.2, 0.6), rn(0.5), { renk: [12, 4.6, 0.9], a: 1, b0: 0.013, omur: rs(1.6, 0.7), g: -0.06, dir: 0.9, uz: 0.012, ruz: 0.8 }); }
    }
  }

  // ================= 4) Işık havuzu: ateş ve patlamalar çevreyi aydınlatır =================
  let lamba = []; const surekli = new Map(), cakan = [];
  function isikKur() { lamba = Array.from({ length: 4 }, () => { const l = new T.PointLight(0xffffff, 0, 10, 2); l.position.set(0, -50, 0); l.userData.kalici = true; ana.add(l); return l; }); }
  function isik(ad, x, y, z, renk, guc, menzil = 9) { if (guc <= 0) { surekli.delete(ad); return; } let l = surekli.get(ad); if (!l) surekli.set(ad, l = { p: new T.Vector3(), r: new T.Color() }); l.p.set(x, y, z); l.r.set(renk); l.g = guc; l.m = menzil; }
  function cakma(x, y, z, renk, guc, sure = 0.2, menzil = 9) { cakan.push({ p: new T.Vector3(x, y, z), r: new T.Color(renk), g0: guc, sure, t: 0, m: menzil }); }
  function isikGuncelle(dt, kam) {
    for (let i = cakan.length - 1; i >= 0; i--) { const c = cakan[i]; c.t += dt; if (c.t > c.sure) { cakan.splice(i, 1); continue; } const k = 1 - c.t / c.sure; c.g = c.g0 * k * k; }
    const L = [...surekli.values(), ...cakan]; L.forEach(l => { l.o = l.g / (4 + l.p.distanceToSquared(kam.position)); }); L.sort((a, b) => b.o - a.o);
    lamba.forEach((l, i) => { const s = L[i], q = ISIK4.value[i], r = ISIKR.value[i]; if (!s) { l.intensity = 0; l.position.y = -50; r.set(0, 0, 0); return; } l.position.copy(s.p); l.color.copy(s.r); l.intensity = s.g; l.distance = s.m; q.set(s.p.x, s.p.y, s.p.z, s.m); r.set(s.r.r * s.g, s.r.g * s.g, s.r.b * s.g); });
  }

  // ================= 5) Silah savurma izi (hızdan bulanıklaşan silah gibi) =================
  const IZN = 16, IZK = 12; let iGeo, iP, iC, iMesh; const izler = new Map();
  function izKur() {
    const n = IZN * IZK * 2; iGeo = new T.BufferGeometry(); iGeo.setAttribute('position', iP = new T.BufferAttribute(new Float32Array(n * 3), 3)); iGeo.setAttribute('renk', iC = new T.BufferAttribute(new Float32Array(n * 4), 4)); iP.setUsage(T.DynamicDrawUsage); iC.setUsage(T.DynamicDrawUsage);
    const I = []; for (let k = 0; k < IZK; k++) for (let i = 0; i < IZN - 1; i++) { const a = (k * IZN + i) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } iGeo.setIndex(I);
    iMesh = new T.Mesh(iGeo, new T.ShaderMaterial({ ...KARISIM, uniforms: { ...derinU() }, vertexShader: 'attribute vec4 renk; varying vec4 vR; varying float vDerin; void main() { vR = renk; vec4 mv = viewMatrix * vec4( position, 1.0 ); vDerin = - mv.z; gl_Position = projectionMatrix * mv; }', fragmentShader: YUMUSAK + 'varying vec4 vR; varying float vDerin; void main() { float a = yumusat( vDerin, 0.05 ); gl_FragColor = vec4( vR.rgb * a, vR.a * a );' + SON + '}' })); iMesh.frustumCulled = false; iMesh.renderOrder = 11; ek.add(iMesh);
  }
  // her kare: karakterin silahı savruluyorsa uç ve sap noktalarını kaydet
  const u0 = new T.Vector3(), u1 = new T.Vector3();
  function izle(h, dt) {
    const s = h.userData.hareket, w = s?.silahB, y = w?.iz; let k = izler.get(h); const vur = !!(s?.vurus && s.vurus.t > 0.03 && s.vurus.t < 0.26 && y && h.visible && h.userData.silah);
    if (!vur && !k) return; if (!k) { if (izler.size >= IZK) return; izler.set(h, k = { L: [], bos: 0 }); }
    k.L.forEach(q => { q.t += dt; }); while (k.L.length && k.L[k.L.length - 1].t > 0.13) k.L.pop();
    if (vur) { const m = h.userData.silah; m.updateWorldMatrix(true, false); m.localToWorld(u0.set(0, y[0], 0)); m.localToWorld(u1.set(0, y[1], 0)); const o = k.L[0]; if (!o || o.b.distanceToSquared(u1) > 0.0004) k.L.unshift({ a: u0.clone(), b: u1.clone(), t: 0, h: o ? o.b.distanceTo(u1) / Math.max(dt, 0.004) : 0 }); k.bos = 0; } else k.bos += dt;
    k.renk = w?.buz ? [0.55, 0.95, 1.3] : w?.isik ? [((w.isik >> 16) & 255) / 90, ((w.isik >> 8) & 255) / 150, (w.isik & 255) / 150] : null; if (!k.L.length && k.bos > 0.1) izler.delete(h);
  }
  function izGuncelle() {
    let q = 0; const P1 = iP.array, C1 = iC.array, isi = U.zCevreR.value, gu = U.zGunesR.value, tb = [(isi.r + gu.r * 0.10) * 0.5, (isi.g + gu.g * 0.10) * 0.5, (isi.b + gu.b * 0.10) * 0.5];
    izler.forEach((k, h) => { if (q >= IZK || !k.L.length) return; const s = k.L; for (let i = 0; i < IZN; i++) {
      // noktalar arasını eğriyle doldur
      const f = Math.min(s.length - 1, i / (IZN - 1) * (s.length - 1)), a = f | 0, e = f - a, A = s[a], D = s[Math.min(s.length - 1, a + 1)], Z = s[Math.max(0, a - 1)], W = s[Math.min(s.length - 1, a + 2)], v = (q * IZN + i) * 2, cr = (p, x, y, z) => 0.5 * (2 * x + (y - p) * e + (2 * p - 5 * x + 4 * y - z) * e * e + (3 * x - p - 3 * y + z) * e * e * e);
      for (const [n, c] of [['a', 0], ['b', 1]]) { const o = (v + c) * 3; for (const [j, x] of [[0, 'x'], [1, 'y'], [2, 'z']]) P1[o + j] = cr(Z[n][x], A[n][x], D[n][x], W[n][x]); }
      const t = A.t + (D.t - A.t) * e, g = Math.max(0, 1 - t / 0.13) * Math.min(1, A.h / 9) * (i ? 1 : 0.6), R = k.renk || tb, al = (k.renk ? 0.10 : 0.20) * g; for (const c of [0, 1]) { const o = (v + c) * 4, w = c ? 1 : 0.12, b = (k.renk ? 0.55 : 0.30) * g * w; C1[o] = R[0] * b; C1[o + 1] = R[1] * b; C1[o + 2] = R[2] * b; C1[o + 3] = al * w; }
    } q++; });
    iGeo.setDrawRange(0, q * (IZN - 1) * 6); iMesh.visible = q > 0; if (q) { iP.needsUpdate = iC.needsUpdate = true; }
  }

  // ================= 6) Kumdaki izler: ayak izi, çukur, yanık, ıslaklık =================
  const YN = 128; let yRT = null, yGeo, yA, yB, ySahne, yKam, yBekle = [], yR = 0; const YTUR = { ayak: 0, yanik: 1, islak: 2, govde: 3, cukur: 4, surtme: 5 };
  function yerIzKur() {
    yGeo = new T.InstancedBufferGeometry(); const q = new T.PlaneGeometry(2, 2); yGeo.index = q.index; yGeo.setAttribute('position', q.attributes.position); yGeo.setAttribute('iA', yA = new T.InstancedBufferAttribute(new Float32Array(YN * 4), 4)); yGeo.setAttribute('iB', yB = new T.InstancedBufferAttribute(new Float32Array(YN * 4), 4));
    const m = new T.ShaderMaterial({ uniforms: { zGurultu: O().zGurultu }, transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
      vertexShader: 'attribute vec4 iA, iB; varying vec2 vK; varying vec3 vB; void main() { vK = position.xy; vB = vec3( iB.z, iB.w, fract( iA.x * 1.7 + iA.y * 2.3 ) ); float s = sin( iB.y ), c = cos( iB.y ); vec2 p = position.xy * vec2( iA.z, iB.x ); p = vec2( c * p.x + s * p.y, - s * p.x + c * p.y ); gl_Position = vec4( iA.xy + p, 0.0, 1.0 ); }',
      fragmentShader: /* glsl */`uniform sampler2D zGurultu; varying vec2 vK; varying vec3 vB;
float el( vec2 p, vec2 m, vec2 r ) { return length( ( p - m ) / r ); }
void main() { float r = length( vK ), tur = vB.x, g = vB.y; vec4 n = texture2D( zGurultu, vK * 0.13 + vB.z ); vec4 c = vec4( 0.5, 0.0, 0.0, 0.0 );
	if ( tur < 0.5 ) { float d = min( el( vK, vec2( 0.0, 0.36 ), vec2( 0.62, 0.46 ) ), min( el( vK, vec2( -0.02, -0.52 ), vec2( 0.46, 0.34 ) ), el( vK, vec2( 0.06, -0.08 ), vec2( 0.36, 0.42 ) ) ) ); float ic = 1.0 - smoothstep( 0.72, 1.02, d ), ken = smoothstep( 0.86, 1.08, d ) * ( 1.0 - smoothstep( 1.08, 1.5, d ) ); c = vec4( 0.5 - 0.36 * ic + 0.17 * ken, 0.0, 0.0, max( ic, ken ) * g ); }
	else if ( tur < 1.5 ) { float d = 1.0 - smoothstep( 0.25, 0.95, r + ( n.r - 0.5 ) * 0.9 ); c = vec4( 0.5, 1.0, 0.0, d * g ); }
	else if ( tur < 2.5 ) { float d = 1.0 - smoothstep( 0.55, 0.85, r + ( n.g - 0.5 ) * 0.7 ); c = vec4( 0.46, 0.0, 1.0, d * g ); }
	else if ( tur < 3.5 ) { float d = 1.0 - smoothstep( 0.45, 1.0, r + ( n.r - 0.5 ) * 0.6 ), ken = smoothstep( 0.62, 0.86, r ) * ( 1.0 - smoothstep( 0.86, 1.0, r ) ); c = vec4( 0.5 - 0.26 * d + 0.20 * ken + ( n.b - 0.5 ) * 0.22 * d, 0.0, 0.0, max( d, ken ) * g ); }
	else if ( tur < 4.5 ) { float q = r + ( n.r - 0.5 ) * 0.35, ic = 1.0 - smoothstep( 0.20, 0.55, q ), ken = smoothstep( 0.38, 0.58, q ) * ( 1.0 - smoothstep( 0.58, 0.88, q ) ); c = vec4( 0.5 - 0.5 * ic + 0.40 * ken, ( 1.0 - smoothstep( 0.35, 0.95, q ) ) * 0.95, 0.0, ( 1.0 - smoothstep( 0.75, 1.0, q ) ) * g ); }
	else { float x = abs( vK.x + ( n.g - 0.5 ) * 0.5 ), d = ( 1.0 - smoothstep( 0.35, 0.8, x ) ) * ( 1.0 - smoothstep( 0.7, 1.0, abs( vK.y ) ) ), ken = smoothstep( 0.55, 0.78, x ) * ( 1.0 - smoothstep( 0.78, 1.0, x ) ) * ( 1.0 - smoothstep( 0.7, 1.0, abs( vK.y ) ) ); c = vec4( 0.5 - 0.24 * d + 0.18 * ken, 0.0, 0.0, max( d, ken ) * g ); }
	gl_FragColor = c; }` });
    const me = new T.Mesh(yGeo, m); me.frustumCulled = false; ySahne = new T.Scene(); ySahne.add(me); yKam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  // Arena başında kum düzlenir; birkaç eski iz kalır
  function yerUnut() { yRT = null; }
  function yerTemizle(R) {
    yR = R; const n = Gorsel.A.doku > 512 ? 2048 : 1024, ren = Gorsel.ren; if (!yRT || yRT.width !== n) { yRT?.dispose(); yRT = new T.WebGLRenderTarget(n, n, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); }
    const e = new T.Color(); ren.getClearColor(e); const a = ren.getClearAlpha(); ren.setRenderTarget(yRT); ren.setClearColor(new T.Color().setRGB(0.5, 0, 0, T.LinearSRGBColorSpace), 1); ren.clear(true, false, false); ren.setClearColor(e, a); ren.setRenderTarget(null); O().zIz.value = yRT.texture; yBekle = [];
    for (let i = 0; i < 26; i++) { const t = rs(6.283), r = Math.sqrt(Math.random()) * R * 0.95; izBas(Math.sin(t) * r, Math.cos(t) * r, rs(6.3), rs(0.22, 0.1), rs(1.6, 0.5), 'surtme', rs(0.5, 0.2)); }
    for (let i = 0; i < 9; i++) { let x = rn(R * 0.7), z = rn(R * 0.7), y = rs(6.28); for (let k = 0; k < 22; k++) { y += rn(0.16); x += Math.sin(y) * 0.62; z += Math.cos(y) * 0.62; if (Math.hypot(x, z) > R - 0.4) break; const s = k % 2 ? 0.1 : -0.1; ayakIzi(x + Math.cos(y) * s, z - Math.sin(y) * s, y, rs(0.6, 0.3)); } }
  }
  function izBas(x, z, yaw, en, boy, tur, guc = 1) { if (!yRT || Math.hypot(x, z) > yR + 1) return; yBekle.push(x, z, yaw, en, boy, YTUR[tur], guc); if (yBekle.length > 7 * 1200) yBekle.splice(0, 7 * 200); }
  const ayakIzi = (x, z, yaw, guc = 1, k = 1) => izBas(x, z, yaw, 0.078 * k, 0.165 * k, 'ayak', guc);
  function yerGuncelle() {
    if (!yBekle.length || !yRT) return; const n = Math.min(YN, yBekle.length / 7), S = 2 / (2 * yR + 4), L = yBekle.splice(0, n * 7); for (let i = 0; i < n; i++) { const o = i * 7, q = i * 4; yA.array[q] = L[o] * S; yA.array[q + 1] = L[o + 1] * S; yA.array[q + 2] = L[o + 3] * S; yA.array[q + 3] = 0; yB.array[q] = L[o + 4] * S; yB.array[q + 1] = L[o + 2]; yB.array[q + 2] = L[o + 5]; yB.array[q + 3] = L[o + 6]; }
    yGeo.instanceCount = n; yA.needsUpdate = yB.needsUpdate = true; const ren = Gorsel.ren, ac = ren.autoClear, sh = ren.shadowMap.autoUpdate; ren.autoClear = false; ren.shadowMap.autoUpdate = false; ren.setRenderTarget(yRT); ren.render(ySahne, yKam); ren.setRenderTarget(null); ren.autoClear = ac; ren.shadowMap.autoUpdate = sh;
  }

  // ================= 7) Hazır efektler =================
  const KUM = [0.62, 0.50, 0.34], Q = () => Gorsel.A.parcacik, sys = n => { const k = n * Q(); return Math.floor(k) + (Math.random() < k % 1 ? 1 : 0); };
  function toz(x, y, z, n, o = {}) { const g = o.guc || 1; for (let i = sys(n); i > 0; i--) { const a = rs(6.283), h = rs(1, 0.2) * (o.hiz ?? 0.9) * g; ekle(0, x + rn(0.08 * g), y + rs(0.06), z + rn(0.08 * g), Math.cos(a) * h + (o.vx || 0), rs(0.7, 0.15) * (o.yuk ?? 1) * g, Math.sin(a) * h + (o.vz || 0), { renk: o.renk || KUM, a: (o.a ?? 0.22) * rs(1.2, 0.7), b0: 0.12 * g, b1: rs(1.0, 0.6) * g * (o.boy || 1), omur: rs(1.5, 0.7) * (o.sure || 1), dir: 2.4, g: 0.015, ruz: 0.7 }); } }
  // ayağın kumdan kaldırdığı toz
  function ayakTozu(x, z, guc, vx = 0, vz = 0) { toz(x, 0.03, z, 1.2 + guc * 1.8, { guc: 0.5 + guc * 0.35, a: 0.05 + guc * 0.10, vx: -vx * 0.10, vz: -vz * 0.10, hiz: 0.5, yuk: 0.8 }); if (guc > 0.7 && Math.random() < 0.6) for (let i = sys(3); i > 0; i--) ekle(4, x, 0.04, z, -vx * 0.2 + rn(0.6), rs(1.6, 0.6), -vz * 0.2 + rn(0.6), { renk: [0.55, 0.42, 0.27], a: 1, b0: rs(0.012, 0.006), omur: 0.7, g: 1, dir: 0.2, uz: 0.004 }); }
  // gövde ya da ağır bir şey yere düştü
  function dusme(x, z, guc = 1) { const n = sys(16 * guc); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rn(0.2), h = rs(2.6, 1.2) * guc; ekle(0, x + Math.cos(a) * 0.25, 0.06, z + Math.sin(a) * 0.25, Math.cos(a) * h, rs(0.9, 0.2) * guc, Math.sin(a) * h, { renk: KUM, a: 0.30, b0: 0.18, b1: rs(1.5, 0.9) * guc, omur: rs(2.2, 1.1), dir: 3.2, g: 0.01, ruz: 0.7 }); } parca(x, 0.06, z, { sayi: 7 * guc, hiz: 1.8 * guc, boy: 0.016, renk: [0.50, 0.40, 0.27] }); }
  function kivilcim(x, y, z, n, o = {}) { const h = o.hiz || 5; for (let i = sys(n); i > 0; i--) { const a = rs(6.283), u = rs(1, 0.15) * h, yk = rn(1); ekle(3, x, y, z, Math.cos(a) * u + (o.vx || 0), yk * u * 0.8 + (o.vy || 1), Math.sin(a) * u + (o.vz || 0), { renk: o.renk || [16, 7.5, 2.0], a: rs(1, 0.4), b0: rs(0.020, 0.009), omur: rs(0.65, 0.18) * (o.sure || 1), g: 0.8, dir: 1.3, uz: 0.020 }); } }
  function damla(x, y, z, n, o = {}) { const h = o.hiz || 2.6; for (let i = sys(n); i > 0; i--) { const a = rs(6.283), u = rs(1, 0.1) * h; ekle(4, x, y, z, Math.cos(a) * u + (o.vx || 0), rs(1, -0.1) * h * 0.8 + (o.vy || 0), Math.sin(a) * u + (o.vz || 0), { renk: o.renk || [0.75, 0.82, 0.88], a: o.a ?? 0.75, b0: rs(1, 0.4) * (o.boy || 0.02), omur: 1.6, g: 1, dir: 0.35, uz: 0.012 }); } }
  function tuy(x, y, z, n, renk) { for (let i = sys(n); i > 0; i--) ekle(7, x + rn(0.15), y + rn(0.15), z + rn(0.15), rn(1.6), rs(2.2, 0.2), rn(1.6), { renk: renk || [0.86, 0.84, 0.80], a: 1, b0: rs(0.15, 0.08), omur: rs(4.5, 2.5), g: 0.06, dir: 2.6, dh: rn(2.2), ruz: 0.5 }); }
  function yaprak(x, y, z, n, o = {}) { for (let i = sys(n); i > 0; i--) { const k = Math.random(); ekle(6, x + rn(o.yay || 1), y + rn((o.yay || 1) * 0.4), z + rn(o.yay || 1), rn(0.8) + (o.vx || 0), rs(0.6, -0.2) + (o.vy || 0), rn(0.8) + (o.vz || 0), { renk: o.renk || (k < 0.7 ? [0.52, 0.02, 0.05] : k < 0.85 ? [0.75, 0.30, 0.36] : [0.80, 0.74, 0.68]), a: 1, b0: rs(0.055, 0.032), omur: rs(9, 6), g: 0.075, dir: 1.5, dh: rn(3), ruz: 0.35 }); } }
  function parilti(x, y, z, renk, n, o = {}) { const c = _c.set(renk), g = o.guc || 1, r = [c.r * 5 * g, c.g * 5 * g, c.b * 5 * g]; for (let i = sys(n); i > 0; i--) { const a = rs(6.283), q = rs(o.yay ?? 0.5); ekle(5, x + Math.cos(a) * q, y + rn((o.yay ?? 0.5) * 0.8), z + Math.sin(a) * q, rn(o.hiz ?? 0.3), rs(o.yuk ?? 0.9, 0.2), rn(o.hiz ?? 0.3), { renk: r, a: rs(1, 0.5), b0: rs(0.06, 0.025) * (o.boy || 1), omur: rs(1.5, 0.6) * (o.sure || 1), dir: 0.8, g: -0.01 }); } }
  function duman(x, y, z, n, o = {}) { for (let i = sys(n); i > 0; i--) ekle(1, x + rn(o.yay || 0.2), y + rn(o.yay || 0.2) * 0.5, z + rn(o.yay || 0.2), rn(o.hiz || 0.4), rs(o.yuk || 1.2, 0.3), rn(o.hiz || 0.4), { renk: o.renk || [0.13, 0.12, 0.11], a: (o.a ?? 0.4) * rs(1, 0.6), b0: o.b0 || 0.3, b1: o.b1 || 1.8, omur: rs(3.2, 1.6) * (o.sure || 1), dir: 0.9, g: -0.012, ruz: 0.8 }); }
  function alev(x, y, z, n, o = {}) { for (let i = sys(n); i > 0; i--) ekle(2, x + rn(o.yay || 0.15), y + rn(0.1), z + rn(o.yay || 0.15), rn(o.hiz || 0.6) + (o.vx || 0), rs(o.yuk || 2.4, 0.8), rn(o.hiz || 0.6) + (o.vz || 0), { renk: o.renk || [1, 1, 1], a: o.a ?? 1, b0: (o.b0 || 0.35) * rs(1.2, 0.7), b1: (o.b1 || 0.9) * rs(1.2, 0.7), omur: rs(0.8, 0.4) * (o.sure || 1), dir: 1.4, g: -0.10 }); }
  function patlama(x, y, z, guc = 1, o = {}) {
    cakma(x, y + 0.5, z, 0xffa050, 90 * guc, 0.4, 14); alev(x, y + 0.2, z, 18 * guc, { yay: 0.4 * guc, hiz: 3.6 * guc, yuk: 4.2 * guc, b0: 0.6 * guc, b1: 1.9 * guc }); alev(x, y + 0.35, z, 9 * guc, { yay: 0.3 * guc, hiz: 1.4, yuk: 2.2, b0: 1.0 * guc, b1: 2.3 * guc, sure: 0.8 }); ekle(5, x, y + 0.5, z, 0, 0, 0, { renk: [30, 17, 7], a: 1, b0: 3.4 * guc, b1: 4.6 * guc, omur: 0.13 }); duman(x, y + 0.4, z, 14 * guc, { yay: 0.5, hiz: 1.8, yuk: 2.6, a: 0.55, b0: 0.6 * guc, b1: 2.8 * guc }); kivilcim(x, y + 0.2, z, 46 * guc, { hiz: 9, vy: 3, sure: 2 });
    const n = sys(24 * guc); for (let i = 0; i < n; i++) { const a = i / n * 6.283, h = rs(6, 4) * guc; ekle(0, x + Math.cos(a) * 0.4, 0.1, z + Math.sin(a) * 0.4, Math.cos(a) * h, rs(0.8, 0.2), Math.sin(a) * h, { renk: KUM, a: 0.42, b0: 0.35, b1: rs(2.2, 1.4) * guc, omur: rs(2.6, 1.4), dir: 3.0, g: 0.01, ruz: 0.7 }); }
    parca(x, y + 0.1, z, { sayi: 22 * guc, hiz: 5 * guc, boy: 0.035, renk: o.renk || [0.20, 0.16, 0.13] }); if (!o.izsiz) izBas(x, z, rs(6.28), 1.35 * guc, 1.35 * guc, 'cukur', 0.95);
  }
  // Vuruş anı: malzemeye göre (demir kıvılcım, tahta kıymık, bez/et toz ve ter damlası, buz kristal…)
  function carpma(x, y, z, tur, guc = 1, vx = 0, vz = 0) {
    if (tur === 'metal') { kivilcim(x, y, z, 22 + 26 * guc, { hiz: 3.8 + 2.8 * guc, vx: vx * 1.6, vz: vz * 1.6 }); kivilcim(x, y, z, 8, { hiz: 1.2, sure: 1.8, vx: vx * 0.6, vz: vz * 0.6 }); ekle(5, x, y, z, 0, 0, 0, { renk: [16, 11, 6], a: 1, b0: 0.42 * guc, b1: 0.55 * guc, omur: 0.09 }); cakma(x, y, z, 0xffd9a0, 14 * guc, 0.11, 5); }
    else if (tur === 'tahta') { parca(x, y, z, { sekil: 'kiymik', sayi: 5 + 6 * guc, hiz: 2.4, boy: 0.022, renk: [0.42, 0.27, 0.14], vx, vz }); toz(x, y, z, 4, { a: 0.14, renk: [0.6, 0.48, 0.34], guc: 0.8, vx: vx * 0.4, vz: vz * 0.4 }); }
    else { toz(x, y, z, 5 + 4 * guc, { a: 0.17, guc: 0.75 + guc * 0.25, hiz: 1.2, yuk: 0.7, vx: vx * 0.5, vz: vz * 0.5, renk: [0.66, 0.56, 0.42] }); damla(x, y + 0.15, z, 5 + 8 * guc, { hiz: 1.8 + guc, vx: vx * 1.1, vz: vz * 1.1, vy: 0.6, boy: 0.013, a: 0.55 }); }
  }
  const buz = (x, y, z, n = 8) => { parca(x, y, z, { sekil: 'buz', sayi: n, hiz: 2.4, boy: 0.02, renk: [0.62, 0.80, 0.92], omur: 3 }); duman(x, y, z, n * 0.7, { renk: [0.75, 0.86, 0.95], a: 0.30, b0: 0.15, b1: 0.8, yuk: 0.3, sure: 0.5 }); };
  function domates(x, y, z, vx = 0, vz = 0) { damla(x, y, z, 26, { renk: [0.62, 0.03, 0.02], a: 0.95, boy: 0.034, hiz: 2.8, vx: vx * 0.6, vz: vz * 0.6 }); parca(x, y, z, { sekil: 'et', sayi: 8, hiz: 2.2, boy: 0.028, renk: [0.55, 0.03, 0.02], vx: vx * 0.4, vz: vz * 0.4, omur: 9 }); izBas(x, z, rs(6.28), rs(0.35, 0.2), rs(0.35, 0.2), 'islak', 0.9); }
  function su(x, y, z, vx = 0, vz = 0) { damla(x, y, z, 30, { renk: [0.70, 0.80, 0.86], a: 0.7, boy: 0.034, hiz: 2.3, vx: vx * 0.3, vz: vz * 0.3 }); duman(x, y, z, 5, { renk: [0.66, 0.75, 0.82], a: 0.26, b0: 0.15, b1: 0.75, yuk: 0.2, hiz: 0.7, sure: 0.35 }); izBas(x + rn(0.2), z + rn(0.2), rs(6.28), rs(0.3, 0.15), rs(0.3, 0.15), 'islak', 0.8); }

  // ================= Kurulum ve her kare =================
  function kur(sahne) { ana = sahne; ek = new T.Scene(); ek.matrixAutoUpdate = false; Gorsel.ekSahne = ek; tanecikKur(); parcaKur(); atesKur(); isikKur(); izKur(); yerIzKur(); hazir = true; }
  function ortam(o) { gece = !!o.gece; U.zAlevG.value = gece ? 0.42 : 1; U.zCevreR.value.copy(o.cevre); }
  function guncelle(dt, kam) {
    if (!hazir) return; const g = Gorsel.golgeUzak, l = Gorsel.gunesIsik; U.zGunesD.value.copy(Gorsel.gunes); if (l) U.zGunesR.value.copy(l.color).multiplyScalar(l.intensity); U.zGolgeVar.value = g ? 1 : 0; if (g) { U.tGolge.value = g.harita; U.zGolgeM.value.copy(g.matris); }
    ankaGuncelle(dt); isikGuncelle(dt, kam); atesGuncelle(dt, kam); tanecikGuncelle(dt, kam); parcaGuncelle(dt); izGuncelle(); yerGuncelle();
  }
  function temizle() { ankalar.splice(0).forEach(a => { a.K.forEach(q => atesSondur(q.f)); a.C.forEach(q => atesSondur(q.f)); isik('anka' + a.h.id, 0, 0, 0, 0, 0); }); say = 0; cakan.length = 0; izler.clear(); cember.r = 0; for (let i = 0; i < KN; i++) if (K[i]) { K[i] = null; kMesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); } if (kMesh) kMesh.instanceMatrix.needsUpdate = true; }

  return { kur, ortam, guncelle, temizle, ekle, TUR, toz, ayakTozu, dusme, kivilcim, damla, tuy, yaprak, parilti, duman, alev, patlama, carpma, buz, domates, su, parca, atesYak, atesSondur, cember, isik, cakma, izle, izBas, ayakIzi, yerTemizle, yerUnut, topYak, topKare, topSondur, anka,
    get sayi() { return say; }, get atesler() { return ates; } };
})();

// Eski adıyla da kullanılıyor: yerden fışkıran ateş sütunu ve korlar
const Alev = {
  sutun(x, z, r, adet) { Efekt.alev(x, 0.15, z, adet * 0.9, { yay: r * 0.45, hiz: 0.9, yuk: 6.2, b0: r * 0.55, b1: r * 1.35, sure: 0.9 }); if (Math.random() < 0.5) Efekt.duman(x, 1.8, z, 0.7, { yay: 0.3, a: 0.32, b0: 0.5, b1: 2.2, yuk: 2.4 }); if (Math.random() < 0.6) Efekt.kivilcim(x, 0.6, z, 1.5, { hiz: 2.2, vy: 4, sure: 2 }); },
  kor(x, y, z) { Efekt.kivilcim(x, y, z, 1, { hiz: 0.5, vy: 1.4, sure: 2, renk: [9, 3, 0.5] }); },
  guncelle() { }, temizle() { }, nefes() { },
};
