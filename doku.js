// =============================================================
// Zarena Savaşları - MALZEMELER (kum, taş, mermer, ahşap, çelik, deri, kumaş…)
// Hiç resim dosyası yok: her yüzey açılışta ekran kartında hesaplanır.
// Her malzeme iki dokudan oluşur:
//   map       = renk (rgb) + pürüzlülük (alfa)
//   normalMap = yüzey eğimi (rg) + oyuk karartması (b) + ek maske (a: pas, boşluk…)
// Parça geometrilerinde uv metre cinsindendir; olcek dokunun kaç metrede bir tekrarlandığıdır.
// =============================================================

const Doku = (() => {
  const T = THREE;

  const KUTUPHANE = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tY; uniform vec2 zPx; uniform float zGuc, zAO;
#define PI 3.14159265
float h12( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
vec2 h22( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.xx + q.yz ) * q.zy ); }
float gur( vec2 p, vec2 n ) { vec2 i = floor( p ), f = fract( p ), u = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 );
	return mix( mix( h12( mod( i, n ) ), h12( mod( i + vec2( 1, 0 ), n ) ), u.x ), mix( h12( mod( i + vec2( 0, 1 ), n ) ), h12( mod( i + 1.0, n ) ), u.x ), u.y ); }
float gk( vec2 uv, vec2 f, float t ) { return gur( uv * f + t * 7.31, f ); }
float fbm( vec2 uv, vec2 f, int o, float t ) { float s = 0.0, a = 0.5, w = 0.0; for ( int i = 0; i < 9; i ++ ) { if ( i >= o ) break; s += a * gk( uv, f, t + float( i ) * 3.7 ); w += a; f *= 2.0; a *= 0.5; } return s / w; }
float sirt( vec2 uv, vec2 f, int o, float t ) { float s = 0.0, a = 0.5, w = 0.0; for ( int i = 0; i < 9; i ++ ) { if ( i >= o ) break; float n = 1.0 - abs( gk( uv, f, t + float( i ) * 5.1 ) * 2.0 - 1.0 ); s += a * n * n; w += a; f *= 2.0; a *= 0.5; } return s / w; }
vec4 vor( vec2 uv, vec2 f, float t ) { vec2 p = uv * f, i = floor( p ), r = fract( p ); float d1 = 9.0, d2 = 9.0, id = 0.0, ac = 0.0;
	for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) { vec2 g = vec2( x, y ), c = mod( i + g, f ) + t * 13.7, o = h22( c ), v = g + o - r; float d = length( v ); if ( d < d1 ) { d2 = d1; d1 = d; id = h12( c + 7.7 ); ac = atan( v.y, v.x ); } else if ( d < d2 ) d2 = d; }
	return vec4( d1, d2, id, ac ); }
vec3 R( float r, float g, float b ) { return pow( vec3( r, g, b ) / 255.0, vec3( 2.2 ) ); }
float sat( float x ) { return clamp( x, 0.0, 1.0 ); }
float cek( vec2 uv, vec2 f, float t ) { vec2 p = uv * f, i = floor( p ), r = fract( p ); float s = 0.0; for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) { vec2 g = vec2( x, y ), v = g + h22( mod( i + g, f ) + t * 13.7 ) - r; s += exp( -7.0 * dot( v, v ) ); } return - log( s + 1e-4 ) / 7.0; }
`;

  // y(): yükseklik (metre) + 3 yardımcı maske.   b(): renk, pürüz, ek
  const TARIF = {
    // ----- Arena kumu: ezilmiş, tırmıklanmış, içinde çakıl -----
    kum: { olcek: 3.2, boy: 2, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 w = u + ( vec2( fbm( u, vec2( 5.0 ), 3, 1.0 ), fbm( u, vec2( 5.0 ), 3, 2.0 ) ) - 0.5 ) * 0.12;
	float h = fbm( u, vec2( 4.0 ), 4, 0.0 ) * 0.030;
	vec4 v = vor( w, vec2( 9.0, 12.0 ), 1.0 ); float cuk = smoothstep( 0.50, 0.12, v.x ) * step( 0.34, v.z );
	h -= cuk * 0.0085 * ( 0.4 + v.z ); h += smoothstep( 0.22, 0.40, v.x ) * smoothstep( 0.52, 0.42, v.x ) * step( 0.34, v.z ) * 0.0026;
	vec4 k = vor( w * 1.0 + 0.31, vec2( 21.0, 26.0 ), 2.0 ); h -= smoothstep( 0.46, 0.05, k.x ) * 0.0055 * step( 0.45, k.z );
	h += fbm( w, vec2( 17.0 ), 5, 3.0 ) * 0.016;
	h += sirt( w, vec2( 23.0, 9.0 ), 3, 6.0 ) * 0.0042 * smoothstep( 0.45, 0.65, gk( u, vec2( 4.0 ), 7.0 ) );
	h += fbm( u, vec2( 90.0 ), 4, 4.0 ) * 0.0042;
	vec4 c = vor( u, vec2( 58.0 ), 5.0 ); float cr = 0.10 + 0.26 * fract( c.z * 57.0 ); float cak = step( 0.905, c.z ) * smoothstep( cr, cr - 0.07, c.x );
	h += cak * sqrt( max( 0.0, 1.0 - pow( c.x / cr, 2.0 ) ) ) * cr * 0.030;
	return vec4( h, cak, cuk, fract( c.z * 131.0 ) ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 6.0 ), 5, 8.0 ), t = h12( floor( u / zPx ) ), t2 = gk( u, vec2( 420.0 ), 9.0 );
	c = mix( R( 176.0, 142.0, 98.0 ), R( 214.0, 184.0, 138.0 ), n );
	c *= 0.90 + 0.20 * t2; c *= mix( 1.0, 0.45 + 0.9 * t, 0.28 );
	c = mix( c, R( 120.0, 92.0, 62.0 ), smoothstep( 0.62, 0.95, gk( u, vec2( 300.0 ), 12.0 ) ) * 0.45 );
	c *= 1.0 - h.z * 0.10;
	vec3 tas = mix( R( 122.0, 112.0, 100.0 ), R( 196.0, 180.0, 158.0 ), h.w ); c = mix( c, tas * ( 0.8 + 0.4 * t2 ), h.y );
	p = mix( 0.97, 0.72, h.y ); e = h.y; }`, ao: 5 },

    // ----- Traverten / kireçtaşı: gözenekli, katmanlı -----
    tas: { olcek: 2.2, boy: 2, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 w = u + ( vec2( fbm( u, vec2( 4.0 ), 3, 1.0 ), fbm( u, vec2( 4.0 ), 3, 2.0 ) ) - 0.5 ) * 0.05;
	float h = fbm( u, vec2( 7.0 ), 6, 0.0 ) * 0.009 + fbm( u, vec2( 60.0 ), 4, 3.0 ) * 0.0022;
	float bant = smoothstep( 0.42, 0.66, fbm( w, vec2( 2.0, 14.0 ), 4, 4.0 ) );
	vec4 g = vor( w, vec2( 26.0, 74.0 ), 5.0 ); float del = smoothstep( 0.46, 0.14, g.x ) * step( 0.60, g.z ) * bant;
	vec4 g2 = vor( w, vec2( 60.0, 130.0 ), 6.0 ); del = max( del, smoothstep( 0.42, 0.12, g2.x ) * step( 0.72, g2.z ) * ( 0.35 + 0.65 * bant ) * 0.7 );
	h -= del * 0.0085;
	float ct = abs( fbm( u, vec2( 3.0 ), 6, 7.0 ) - 0.5 ); float cat = smoothstep( 0.012, 0.0, ct ) * smoothstep( 0.50, 0.62, gk( u, vec2( 4.0 ), 8.0 ) );
	h -= cat * 0.007;
	h += sirt( w, vec2( 5.0, 60.0 ), 2, 9.0 ) * 0.0012;
	return vec4( h, del, cat, bant ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 3.0 ), 6, 11.0 ), s = fbm( u + n * 0.05, vec2( 2.0, 22.0 ), 5, 12.0 ), k = fbm( u, vec2( 5.0 ), 6, 13.0 );
	c = mix( R( 168.0, 147.0, 116.0 ), R( 219.0, 204.0, 176.0 ), sat( n * 0.6 + s * 0.6 - 0.1 ) );
	c = mix( c, R( 190.0, 156.0, 112.0 ), smoothstep( 0.55, 0.75, s ) * 0.5 );
	c = mix( c, R( 112.0, 102.0, 88.0 ), smoothstep( 0.52, 0.76, k ) * 0.45 );
	c *= 0.88 + 0.24 * gk( u, vec2( 260.0 ), 14.0 );
	c *= 1.0 - 0.55 * h.y - 0.6 * h.z; p = mix( 0.86, 0.95, k ); e = h.y; }`, ao: 9 },

    // ----- Arena duvarının bir gözü (3.4 x 2.8 m): kemer taşları, kesme bloklar -----
    duvar: { olcek: 1, egim: 3.1, boy: 2, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 p = vec2( ( u.x - 0.5 ) * 3.4, u.y * 2.8 ), q = p - vec2( 0.0, 1.18 ); float r = length( q ), id, d; const float ri = 0.75, ro = 1.11;
	if ( p.y < 0.42 ) { float k = p.x / 1.1333 + 0.5; id = mod( floor( k ), 3.0 ) + 200.0; d = min( min( fract( k ), 1.0 - fract( k ) ) * 1.1333, min( p.y + 0.02, 0.42 - p.y ) ); }
	else if ( ( q.y > 0.0 && r < ro ) || ( q.y <= 0.0 && abs( p.x ) < ro ) ) {
		if ( q.y > 0.0 ) { float k = atan( q.y, q.x ) / PI * 11.0, f = fract( k ); id = floor( k ) + 40.0; d = min( min( f, 1.0 - f ) / 11.0 * PI * r, min( r - ri + 0.01, ro - r ) ); }
		else { float k = ( 1.18 - p.y ) / 0.38, f = fract( k ); id = floor( k ) + 60.0 + step( 0.0, p.x ) * 10.0; d = min( min( f, 1.0 - f ) * 0.38, min( abs( p.x ) - ri + 0.01, ro - abs( p.x ) ) ); }
	} else {
		float k = ( p.y - 0.42 ) / 0.397, s = floor( k ), f = fract( k ), kx = p.x / 0.85 + mod( s, 2.0 ) * 0.5 + 0.25 + 0.10 * sin( s * 2.3 ), fx = fract( kx ); id = mod( floor( kx ), 4.0 ) + s * 7.0 + 100.0;
		d = min( min( f, 1.0 - f ) * 0.397, min( fx, 1.0 - fx ) * 0.85 ); d = min( d, q.y > 0.0 ? r - ro : abs( p.x ) - ro );
	}
	float n = fbm( u, vec2( 26.0, 22.0 ), 6, 1.0 ), n2 = fbm( u, vec2( 9.0, 7.0 ), 5, 2.0 ); d += ( n - 0.52 ) * 0.036 * smoothstep( 0.35, 0.75, n2 + 0.12 );
	float t = smoothstep( 0.002, 0.012, d ), yv = smoothstep( 0.0, 0.055, d );
	vec4 g = vor( u, vec2( 38.0, 74.0 ), 5.0 ); float del = smoothstep( 0.44, 0.12, g.x ) * step( 0.70, g.z ) * smoothstep( 0.42, 0.62, fbm( u, vec2( 3.0, 11.0 ), 4, 6.0 ) );
	float h = t * 0.020 + yv * 0.010 + ( h12( vec2( id, 3.0 ) ) - 0.5 ) * 0.012 * t + n * 0.010 + fbm( u, vec2( 90.0 ), 4, 3.0 ) * 0.003 - del * 0.007 * t;
	return vec4( h, t, h12( vec2( id, 9.0 ) ), del ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 5.0 ), 6, 11.0 ), s = fbm( u + n * 0.03, vec2( 3.0, 26.0 ), 5, 12.0 ), k = fbm( u, vec2( 7.0, 5.0 ), 6, 13.0 );
	c = mix( R( 160.0, 138.0, 106.0 ), R( 216.0, 199.0, 168.0 ), sat( n * 0.45 + s * 0.5 + ( h.z - 0.5 ) * 0.75 ) );
	c = mix( c, R( 186.0, 148.0, 102.0 ), step( 0.78, h.z ) * 0.45 ); c = mix( c, R( 108.0, 98.0, 84.0 ), smoothstep( 0.52, 0.74, k ) * 0.5 );
	c *= 0.86 + 0.28 * gk( u, vec2( 300.0, 260.0 ), 14.0 ); c *= mix( 0.42, 1.0, h.y ) * ( 1.0 - 0.5 * h.w ); p = 0.92; e = 0.0; }`, ao: 6 },

    // ----- Kesme taş blok örgüsü (düz duvar, basamak) -----
    blok: { olcek: 2.8, boy: 2, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 p = u * 2.8; float k = p.y / 0.35, s = floor( k ), f = fract( k ), sm = mod( s, 8.0 ), kx = p.x / 0.9333 + h12( vec2( sm, 5.0 ) ), fx = fract( kx ), i = mod( floor( kx ), 3.0 ), id = i + sm * 3.0;
	float bol = 0.36 + 0.28 * h12( vec2( id, 8.0 ) ), iki = step( 0.55, h12( vec2( id, 4.0 ) ) ); float dx = min( fx, 1.0 - fx ); if ( iki > 0.5 ) { dx = min( dx, abs( fx - bol ) ); id += step( bol, fx ) * 50.0; }
	float d = min( min( f, 1.0 - f ) * 0.35, dx * 0.9333 ), n = fbm( u, vec2( 24.0 ), 6, 1.0 ), n2 = fbm( u, vec2( 8.0 ), 5, 2.0 ); d += ( n - 0.52 ) * 0.034 * smoothstep( 0.35, 0.75, n2 + 0.12 );
	float t = smoothstep( 0.002, 0.012, d ), yv = smoothstep( 0.0, 0.05, d ); vec4 g = vor( u, vec2( 32.0, 78.0 ), 5.0 ); float del = smoothstep( 0.44, 0.12, g.x ) * step( 0.68, g.z ) * smoothstep( 0.42, 0.62, fbm( u, vec2( 3.0, 12.0 ), 4, 6.0 ) );
	return vec4( t * 0.017 + yv * 0.009 + ( h12( vec2( id, 3.0 ) ) - 0.5 ) * 0.010 * t + n * 0.010 + fbm( u, vec2( 80.0 ), 4, 3.0 ) * 0.003 - del * 0.007 * t, t, h12( vec2( id, 9.0 ) ), del ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 4.0 ), 6, 11.0 ), s = fbm( u + n * 0.03, vec2( 2.0, 22.0 ), 5, 12.0 ), k = fbm( u, vec2( 5.0 ), 6, 13.0 );
	c = mix( R( 166.0, 145.0, 114.0 ), R( 220.0, 205.0, 176.0 ), sat( n * 0.45 + s * 0.5 + ( h.z - 0.5 ) * 0.65 ) ); c = mix( c, R( 188.0, 152.0, 108.0 ), step( 0.80, h.z ) * 0.4 );
	c = mix( c, R( 112.0, 102.0, 88.0 ), smoothstep( 0.52, 0.76, k ) * 0.45 ); c *= 0.86 + 0.28 * gk( u, vec2( 260.0 ), 14.0 ); c *= mix( 0.45, 1.0, h.y ) * ( 1.0 - 0.5 * h.w ); p = 0.92; e = 0.0; }`, ao: 6 },

    // ----- Mermer: damarlı, hafif aşınmış -----
    mermer: { olcek: 2.4, boy: 1, y: /* glsl */`
float damar( vec2 u, float t ) { vec2 w = u + ( vec2( fbm( u, vec2( 3.0 ), 5, t ), fbm( u, vec2( 3.0 ), 5, t + 1.0 ) ) - 0.5 ) * 0.36; return abs( fbm( w, vec2( 3.0 ), 5, t + 2.0 ) - 0.5 ) * 2.0; }
vec4 y( vec2 u ) {
	float d1 = smoothstep( 0.10, 0.0, damar( u, 1.0 ) ), d2 = smoothstep( 0.05, 0.0, damar( u, 9.0 ) );
	float asin = fbm( u, vec2( 9.0 ), 6, 20.0 ); vec4 g = vor( u, vec2( 70.0 ), 21.0 ); float ci = smoothstep( 0.30, 0.06, g.x ) * step( 0.93, g.z );
	return vec4( asin * 0.0035 - ci * 0.003 - d2 * 0.0006 + fbm( u, vec2( 120.0 ), 3, 22.0 ) * 0.0007, max( d1 * 0.7, d2 ), ci, asin ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 4.0 ), 6, 30.0 );
	c = mix( R( 205.0, 196.0, 182.0 ), R( 236.0, 230.0, 220.0 ), n ); c = mix( c, R( 128.0, 122.0, 118.0 ), h.y * 0.62 * ( 0.4 + n ) );
	c = mix( c, R( 184.0, 158.0, 120.0 ), smoothstep( 0.58, 0.80, fbm( u, vec2( 5.0 ), 5, 31.0 ) ) * 0.45 ); c *= 1.0 - 0.5 * h.z;
	p = 0.38 + 0.42 * h.w; e = h.z; }`, ao: 4 },

    // ----- Tuğla: ince Roma tuğlası, kalın harç -----
    tugla: { olcek: 1.92, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 q = u * vec2( 6.0, 32.0 ); float sr = floor( q.y ); q.x += mod( sr, 2.0 ) * 0.5 + h12( vec2( sr, 3.0 ) ) * 0.3; vec2 i = vec2( mod( floor( q.x ), 6.0 ), sr ), f = fract( q );
	float bz = ( fbm( u, vec2( 24.0 ), 4, 1.0 ) - 0.5 ) * 0.10;
	float kx = smoothstep( 0.02, 0.06, min( f.x, 1.0 - f.x ) + bz * 0.3 ), ky = smoothstep( 0.10, 0.26, min( f.y, 1.0 - f.y ) + bz ); float t = kx * ky, id = h12( i + 5.0 );
	float kir = step( 0.90, h12( i + 9.0 ) ) * smoothstep( 0.45, 0.6, fbm( u, vec2( 14.0 ), 4, 2.0 ) ); t *= 1.0 - kir * 0.7;
	return vec4( t * ( 0.010 + 0.004 * id ) + fbm( u, vec2( 40.0 ), 5, 3.0 ) * 0.0045, t, id, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 30.0 ), 5, 6.0 ), k = fbm( u, vec2( 3.0 ), 5, 7.0 );
	vec3 t = mix( R( 146.0, 84.0, 56.0 ), R( 196.0, 134.0, 92.0 ), h.z ); t = mix( t, R( 206.0, 172.0, 126.0 ), step( 0.82, fract( h.z * 7.0 ) ) * 0.6 ); t = mix( t, R( 104.0, 58.0, 44.0 ), step( 0.88, fract( h.z * 13.0 ) ) * 0.6 );
	c = mix( R( 178.0, 164.0, 140.0 ), t, h.y ) * ( 0.72 + 0.56 * n ); c = mix( c, R( 120.0, 106.0, 88.0 ), smoothstep( 0.5, 0.78, k ) * 0.4 ); p = 0.93; e = 0.0; }`, ao: 7 },

    // ----- Ahşap: damar v (y) yönünde -----
    ahsap: { olcek: 1.0, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	vec4 bk = vor( u, vec2( 3.0, 2.0 ), 1.0 ); float bud = exp( - bk.x * bk.x * 26.0 ) * step( 0.72, bk.z );
	float s = ( fbm( u, vec2( 3.0, 1.0 ), 4, 2.0 ) - 0.5 ) * 0.22 + bud * 0.10;
	float hal = 0.5 + 0.5 * sin( ( u.x + s ) * 2.0 * PI * 13.0 ); hal = pow( hal, 1.6 );
	float lif = fbm( vec2( u.x + s * 0.4, u.y ), vec2( 110.0, 4.0 ), 4, 3.0 ), ince = fbm( u, vec2( 220.0, 9.0 ), 3, 4.0 );
	float cat = smoothstep( 0.020, 0.0, abs( gk( vec2( u.x + s * 0.5, u.y ), vec2( 17.0, 2.0 ), 5.0 ) - 0.5 ) ) * smoothstep( 0.52, 0.70, gk( u, vec2( 6.0, 3.0 ), 6.0 ) );
	return vec4( hal * 0.0012 + lif * 0.0022 + ince * 0.0010 - cat * 0.0055, hal, max( cat, bud * 0.7 ), lif ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 4.0, 2.0 ), 5, 9.0 );
	c = mix( R( 126.0, 86.0, 52.0 ), R( 188.0, 142.0, 94.0 ), sat( h.y * 0.5 + h.w * 0.75 - 0.15 ) );
	c *= 0.78 + 0.44 * n; c *= 0.86 + 0.28 * gk( u, vec2( 260.0, 14.0 ), 10.0 ); c *= 1.0 - 0.72 * h.z; p = 0.62 + 0.22 * h.w; e = h.z; }`, ao: 4 },

    // ----- Çelik: çizikli, lekeli; ek = pas maskesi -----
    metal: { olcek: 0.55, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	float cz = 0.0;
	for ( int i = 0; i < 5; i ++ ) { float t = float( i ); vec2 q = i < 3 ? u : u.yx; float a = gk( q + vec2( 0.0, sin( u.x * 2.0 * PI ) * 0.02 * t ), vec2( 5.0 + t, 130.0 + 40.0 * t ), 40.0 + t ); cz += pow( a, 14.0 ) * gk( u, vec2( 7.0 ), 50.0 + t ); }
	vec4 d = vor( u, vec2( 13.0 ), 1.0 ); float ez = smoothstep( 0.42, 0.0, d.x ) * step( 0.80, d.z );
	float ps = fbm( u, vec2( 6.0 ), 7, 2.0 ), pd = fbm( u, vec2( 40.0 ), 4, 3.0 );
	float pas = sat( ps * 1.5 - 0.42 + ( pd - 0.5 ) * 0.7 );
	return vec4( - cz * 0.00035 - ez * 0.0007 + fbm( u, vec2( 60.0 ), 3, 4.0 ) * 0.00012, sat( cz ), pas, ps ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) {
	float n = fbm( u, vec2( 5.0 ), 6, 7.0 ), l = fbm( u, vec2( 3.0 ), 4, 8.0 );
	c = vec3( 0.80 + 0.20 * n ); c *= 1.0 - 0.22 * h.y;
	p = 0.30 + 0.34 * n + 0.22 * smoothstep( 0.45, 0.70, l ) - 0.10 * h.y + 0.05 * gk( u, vec2( 9.0, 300.0 ), 9.0 ); e = h.z; }`, ao: 0 },

    // ----- Dövme metal: çekiç izli (zırh, kap kacak) -----
    dovme: { olcek: 0.5, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	vec4 d = vor( u, vec2( 15.0 ), 1.0 ); float ps = sat( fbm( u, vec2( 5.0 ), 7, 2.0 ) * 1.5 - 0.42 + ( fbm( u, vec2( 40.0 ), 4, 3.0 ) - 0.5 ) * 0.7 );
	float cz = pow( gk( u, vec2( 6.0, 150.0 ), 5.0 ), 14.0 ) + pow( gk( u.yx, vec2( 8.0, 170.0 ), 6.0 ), 14.0 );
	return vec4( cek( u, vec2( 15.0 ), 1.0 ) * 0.0011 + cek( u + 0.37, vec2( 9.0 ), 3.0 ) * 0.0009 - cz * 0.0003, sat( cz ), ps, d.z ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 5.0 ), 6, 7.0 ); c = vec3( 0.78 + 0.22 * n ) * ( 0.94 + 0.10 * h.w ); p = 0.34 + 0.30 * n - 0.08 * h.y; e = h.z; }`, ao: 0 },

    // ----- Deri: ince damarlı, kırışık -----
    deri: { olcek: 0.34, boy: 1, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 w = u + ( vec2( fbm( u, vec2( 8.0 ), 3, 1.0 ), fbm( u, vec2( 8.0 ), 3, 2.0 ) ) - 0.5 ) * 0.04;
	vec4 v = vor( w, vec2( 58.0 ), 1.0 ); float hu = smoothstep( 0.0, 0.34, v.y - v.x ); vec4 v2 = vor( w, vec2( 21.0 ), 4.0 ); float kr = smoothstep( 0.0, 0.12, v2.y - v2.x );
	float by = sirt( w, vec2( 4.0, 3.0 ), 4, 5.0 );
	return vec4( hu * 0.00065 + kr * 0.0006 - smoothstep( 0.72, 1.0, by ) * 0.0016 + fbm( u, vec2( 6.0 ), 4, 6.0 ) * 0.002, hu * kr, by, v.z ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 5.0 ), 6, 7.0 ), a = smoothstep( 0.55, 0.80, fbm( u, vec2( 7.0 ), 5, 8.0 ) );
	c = vec3( 0.62 + 0.42 * n ) * ( 0.72 + 0.28 * h.y ); c = mix( c, vec3( 1.0, 0.94, 0.86 ), a * 0.28 ); c *= 1.0 - 0.35 * smoothstep( 0.7, 1.0, h.z ); p = 0.50 + 0.26 * n + 0.10 * a; e = a; }`, ao: 3 },

    // ----- Dokuma kumaş (keten / pamuk) -----
    kumas: { olcek: 0.16, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) {
	vec2 w = u + ( vec2( gk( u, vec2( 9.0 ), 1.0 ), gk( u, vec2( 9.0 ), 2.0 ) ) - 0.5 ) * 0.008, p = w * 48.0, i = floor( p ), f = fract( p ) - 0.5;
	float a = sqrt( max( 0.0, 1.0 - 3.6 * f.x * f.x ) ) * ( 0.55 + 0.45 * cos( PI * ( p.y + i.x ) ) ), b = sqrt( max( 0.0, 1.0 - 3.6 * f.y * f.y ) ) * ( 0.55 + 0.45 * cos( PI * ( p.x + i.y + 1.0 ) ) );
	float kal = 0.75 + 0.5 * h12( vec2( mod( i.x, 48.0 ), 7.0 ) );
	return vec4( max( a * kal, b ) * 0.0009 + fbm( u, vec2( 5.0 ), 4, 3.0 ) * 0.0012, max( a, b ), step( b, a ), 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 6.0 ), 5, 5.0 ); c = vec3( 0.80 + 0.22 * n ) * ( 0.70 + 0.32 * h.y ) * ( 0.96 + 0.06 * h.z ); p = 0.93; e = 0.0; }`, ao: 3 },

    // ----- Kot: çapraz dokuma -----
    kot: { olcek: 0.12, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { vec2 p = u * 40.0; float d = fract( ( p.x + p.y ) * 0.5 ), h = sqrt( max( 0.0, 1.0 - pow( d * 2.0 - 1.0, 2.0 ) ) ); float ip = 0.5 + 0.5 * cos( p.x * 2.0 * PI ); return vec4( h * 0.0008 + ip * 0.0002 + fbm( u, vec2( 7.0 ), 4, 1.0 ) * 0.0010, h, ip, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 9.0 ), 5, 5.0 ); c = mix( vec3( 1.5, 1.42, 1.3 ), vec3( 0.72 ), smoothstep( 0.15, 0.75, h.y ) ) * ( 0.72 + 0.5 * n ); p = 0.92; e = 0.0; }`, ao: 3 },

    // ----- Örgü (yün) -----
    orgu: { olcek: 0.20, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { vec2 p = u * vec2( 14.0, 18.0 ), f = fract( p ); float x = f.x - 0.5, ax = abs( x ) * 2.0; float yy = fract( f.y + ax * 0.72 - 0.1 );
	float d = length( vec2( ( ax - 0.48 ) * 1.15, ( yy - 0.5 ) * 1.25 ) ); float h = sqrt( max( 0.0, 1.0 - d * d * 3.0 ) ); float lif = gk( vec2( u.x, u.y ), vec2( 180.0, 60.0 ), 2.0 );
	return vec4( h * 0.0034 + lif * 0.0007, h, lif, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { c = vec3( 0.42 + 0.62 * h.y ) * ( 0.82 + 0.30 * h.z ); p = 0.96; e = 0.0; }`, ao: 5 },

    // ----- Zincir zırh: iç içe halkalar; ek = halka maskesi -----
    zincir: { olcek: 0.105, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { vec2 p = u * vec2( 8.0, 8.0 ); float en = 0.0, ma = 0.0;
	for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ) for ( int k = 0; k < 2; k ++ ) {
		vec2 c = floor( p ) + vec2( i, j ) + ( k == 0 ? vec2( 0.5 ) : vec2( 1.0, 1.0 ) ); vec2 v = p - c; float r = length( v * vec2( 1.0, 1.08 ) ), d = abs( r - 0.50 );
		if ( d < 0.115 ) { float h = sqrt( 1.0 - pow( d / 0.115, 2.0 ) ) + ( k == 0 ? v.y : - v.y ) * 0.9 + 0.5; if ( h > en ) { en = h; ma = 1.0; } } }
	return vec4( en * 0.0011, ma, en, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 6.0 ), 4, 3.0 ); c = mix( vec3( 0.05 ), vec3( 0.62 + 0.3 * n ), h.y ); p = mix( 0.95, 0.34 + 0.2 * n, h.y ); e = h.y; }`, ao: 6 },

    // ----- Pul (ejder, balık, deniz kızı) -----
    pul: { olcek: 0.24, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { vec2 p = u * vec2( 6.0, 8.0 ); float en = -9.0, id = 0.0, ka = 0.0;
	for ( int j = 0; j <= 2; j ++ ) { float s = floor( p.y ) + float( j ) - 0.0; float ox = mod( s, 2.0 ) * 0.5; float cx = floor( p.x - ox + 0.5 ) + ox; for ( int i = -1; i <= 1; i ++ ) { vec2 c = vec2( cx + float( i ), s ), v = p - c; v.y = - v.y; float r = length( vec2( v.x * 1.55, max( v.y - 0.2, 0.0 ) * 0.92 + min( v.y - 0.2, 0.0 ) * 0.5 ) );
		if ( r < 0.98 && v.y > -0.6 ) { float h = 1.2 - float( j ) * 0.0 + v.y * 0.62 - r * r * 0.35 - abs( v.x ) * 0.25; if ( h > en ) { en = h; id = h12( mod( c, vec2( 6.0, 8.0 ) ) + 3.0 ); ka = smoothstep( 0.98, 0.80, r ); } } } }
	return vec4( en * 0.0042 + gk( u, vec2( 90.0, 20.0 ), 1.0 ) * 0.0005, ka, id, sat( en * 0.6 ) ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 20.0 ), 4, 5.0 ); c = vec3( 0.55 + 0.45 * h.z ) * ( 0.55 + 0.5 * h.y ) * ( 0.75 + 0.5 * n ); p = 0.34 + 0.25 * n + 0.2 * ( 1.0 - h.y ); e = h.y; }`, ao: 6 },

    // ----- Havlu / post -----
    havlu: { olcek: 0.12, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { vec4 v = vor( u, vec2( 44.0 ), 1.0 ); float h = sqrt( max( 0.0, 1.0 - v.x * v.x * 2.2 ) ); return vec4( h * 0.0026 + fbm( u, vec2( 8.0 ), 4, 2.0 ) * 0.002, h, v.z, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { c = vec3( 0.62 + 0.40 * h.y ) * ( 0.88 + 0.16 * h.z ); p = 0.97; e = 0.0; }`, ao: 5 },

    // ----- Saç: v yönünde uzanan ince teller; ek = telin öne çıkışı (seyrek kenar için) -----
    sac: { olcek: 0.085, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { vec2 w = u; w.x += ( gk( u, vec2( 5.0, 2.0 ), 1.0 ) - 0.5 ) * 0.09 + ( gk( u, vec2( 13.0, 4.0 ), 2.0 ) - 0.5 ) * 0.035;
	float a = gk( w, vec2( 120.0, 4.0 ), 3.0 ), b2 = gk( w, vec2( 210.0, 6.0 ), 4.0 ), t = gk( w, vec2( 26.0, 2.0 ), 5.0 ), t2 = gk( w, vec2( 11.0, 2.0 ), 6.0 ); float h = a * 0.55 + b2 * 0.45;
	return vec4( h * 0.00042 + t * 0.0011 + t2 * 0.0016, h, t * 0.6 + t2 * 0.4, a ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { c = vec3( 0.30 + 0.95 * h.y ) * ( 0.55 + 0.75 * h.z ); p = 0.62 - 0.18 * h.y; e = sat( ( h.y * 0.75 + h.z * 0.35 - 0.28 ) * 1.75 ); }`, ao: 3 },

    // ----- Karton: oluklu, lekeli -----
    karton: { olcek: 0.6, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { float o = 0.5 + 0.5 * sin( u.x * 2.0 * PI * 90.0 ); float k = sirt( u, vec2( 3.0 ), 4, 1.0 ); return vec4( o * 0.00025 + smoothstep( 0.80, 1.0, k ) * 0.0016 + fbm( u, vec2( 5.0 ), 5, 2.0 ) * 0.003, o, k, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 4.0 ), 6, 5.0 ), l = gk( u, vec2( 180.0 ), 6.0 ); c = vec3( 0.80 + 0.22 * n ) * ( 0.94 + 0.08 * h.y ) * ( 0.92 + 0.14 * l ); c *= 1.0 - 0.30 * smoothstep( 0.62, 0.80, fbm( u, vec2( 3.0 ), 5, 7.0 ) ); p = 0.88; e = 0.0; }`, ao: 2 },

    // ----- Ten: gözenek ve ince çizgiler (renk ayrı hesaplanır) -----
    ten: { olcek: 0.11, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { vec4 v = vor( u, vec2( 46.0 ), 1.0 ), v2 = vor( u + 0.2, vec2( 88.0 ), 2.0 ); float c = smoothstep( 0.0, 0.18, v.y - v.x ), g = smoothstep( 0.26, 0.05, v2.x ); return vec4( c * 0.00016 - g * 0.00012 + fbm( u, vec2( 9.0 ), 5, 3.0 ) * 0.0007, c, g, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 5.0 ), 5, 5.0 ); c = vec3( 0.93 + 0.10 * n ) * ( 0.96 + 0.04 * h.y ); p = 0.88 + 0.16 * n; e = h.z; }`, ao: 0 },

    // ----- Düz plastik / boya: hafif lekeli -----
    boya: { olcek: 0.8, boy: 0.5, y: /* glsl */`
vec4 y( vec2 u ) { float cz = pow( gk( u, vec2( 5.0, 160.0 ), 5.0 ), 16.0 ) + pow( gk( u.yx, vec2( 7.0, 180.0 ), 6.0 ), 16.0 ); return vec4( fbm( u, vec2( 30.0 ), 4, 1.0 ) * 0.0003 - cz * 0.0002, cz, 0.0, 0.0 ); }`, b: /* glsl */`
void b( vec2 u, vec4 h, out vec3 c, out float p, out float e ) { float n = fbm( u, vec2( 4.0 ), 6, 5.0 ); c = vec3( 0.90 + 0.12 * n ) * ( 1.0 - 0.12 * h.y ); p = 0.82 + 0.34 * n; e = 0.0; }`, ao: 0 },
  };

  const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
  const depo = new Map();
  let taban = null, aniso = 1;
  function boyutBul(t) { taban ??= Gorsel.A.doku; return Math.max(128, Math.round(taban * t.boy)); }
  function gecisMat(frag, u) { return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending }); }

  // Bir malzemenin dokularını üret
  function pisir(ad) {
    if (depo.has(ad)) return depo.get(ad);
    const t = TARIF[ad]; if (!t) throw new Error('Doku yok: ' + ad);
    const n = boyutBul(t), ren = Gorsel.ren;
    aniso = Math.min(Gorsel.dokun ? 2 : 8, ren.capabilities.getMaxAnisotropy());
    const ayar = { depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping };
    const mipli = { ...ayar, type: T.UnsignedByteType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, anisotropy: aniso };
    const rRenk = new T.WebGLRenderTarget(n, n, { ...mipli, colorSpace: T.SRGBColorSpace }), rNor = new T.WebGLRenderTarget(n, n, mipli);
    [rRenk, rNor].forEach(r => { r.texture.userData = { paylasimli: true }; r.texture.wrapS = r.texture.wrapT = T.RepeatWrapping; r.texture.name = ad; });
    const s = { map: rRenk.texture, normalMap: rNor.texture, olcek: t.olcek, rRenk, rNor };
    boya(ad, s); depo.set(ad, s); return s;
  }
  // Tarifi hedef dokulara çizer (ekran kartı bağlantısı koparsa aynı dokular yeniden boyanır)
  function boya(ad, { rRenk, rNor }) {
    const t = TARIF[ad], n = rRenk.width, px = new T.Vector2(1 / n, 1 / n), ren = Gorsel.ren;
    const yuk = new T.WebGLRenderTarget(n, n, { depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false });
    const eskiH = ren.getRenderTarget(), U = { tY: { value: null }, zPx: { value: px }, zGuc: { value: 1 }, zAO: { value: t.ao } };
    const m1 = gecisMat(KUTUPHANE + t.y + '\nvoid main() { gl_FragColor = y( vUv ); }', U);
    Gorsel.gec(m1, yuk);
    U.tY.value = yuk.texture; U.zGuc.value = n / (t.egim || t.olcek);     // yükseklik (m) → eğim
    const m2 = gecisMat(KUTUPHANE + `
float Y( vec2 o ) { return texture2D( tY, vUv + o * zPx ).r; }
void main() {
	float dx = ( Y( vec2( 1, 0 ) ) - Y( vec2( -1, 0 ) ) ) * 0.5 + ( Y( vec2( 1, 1 ) ) - Y( vec2( -1, 1 ) ) + Y( vec2( 1, -1 ) ) - Y( vec2( -1, -1 ) ) ) * 0.0;
	float dy = ( Y( vec2( 0, 1 ) ) - Y( vec2( 0, -1 ) ) ) * 0.5;
	vec3 nn = normalize( vec3( - dx * zGuc, - dy * zGuc, 1.0 ) );
	float o = Y( vec2( 0.0 ) ), k = 0.0;
	for ( int i = 0; i < 12; i ++ ) { float a = float( i ) * 2.39996, r = 1.5 + float( i ) * 1.15; k += max( 0.0, Y( vec2( cos( a ), sin( a ) ) * r ) - o ) / ( r * 0.6 + 1.0 ); }
	float ao = clamp( 1.0 - k / 12.0 * zGuc * zAO * 0.75, 0.12, 1.0 );
	vec3 c; float p, e; vec4 h = texture2D( tY, vUv ); BOYA
	gl_FragColor = vec4( nn.xy * 0.5 + 0.5, ao, clamp( e, 0.0, 1.0 ) );
}`.replace('BOYA', 'b( vUv, h, c, p, e );').replace('void main()', t.b + '\nvoid main()'), U);
    Gorsel.gec(m2, rNor);
    const m3 = gecisMat(KUTUPHANE + t.b + '\nvoid main() { vec3 c; float p, e; b( vUv, texture2D( tY, vUv ), c, p, e ); gl_FragColor = vec4( clamp( c, 0.0, 1.0 ), clamp( p, 0.04, 1.0 ) ); }', U);
    Gorsel.gec(m3, rRenk);
    ren.setRenderTarget(eskiH);
    [m1, m2, m3].forEach(m => m.dispose()); yuk.dispose();
  }
  function yenile() { depo.forEach((s, ad) => boya(ad, s)); gurultuKur(); }
  // Büyük leke gürültüsü (bütün duvarlar ve zemin kullanır)
  function gurultuKur() {
    const n = 256, r = new T.WebGLRenderTarget(n, n, { depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true });
    const m = gecisMat(KUTUPHANE + 'void main() { gl_FragColor = vec4( fbm( vUv, vec2( 4.0 ), 6, 1.0 ), fbm( vUv, vec2( 6.0 ), 5, 20.0 ), fbm( vUv, vec2( 12.0 ), 4, 40.0 ), sirt( vUv, vec2( 5.0 ), 5, 60.0 ) ); }', { tY: { value: null }, zPx: { value: new T.Vector2(1 / n, 1 / n) }, zGuc: { value: 1 }, zAO: { value: 0 } });
    Gorsel.gec(m, r); Gorsel.ren.setRenderTarget(null); m.dispose();
    Gorsel.ORTAK.zGurultu.value = r.texture;
  }

  // ================= Malzeme =================
  // o: { renk, metal, puruz, normal, olcek (dokuyu büyüt), kir (duvar kiri), pas, gecir (ışık geçirgenliği), ruzgar, cift, toz }
  const GLSL_ORTAK = /* glsl */`
uniform sampler2D zGurultu; uniform float zPas, zKir, zTozMik; uniform vec3 zToz;
`;
  const GLSL_YUZEY = /* glsl */`
#if defined( ZKIR ) || defined( ZTOZLU )
	vec3 zdp = cameraPosition + ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz;
	vec3 zdn = inverseTransformDirection( normal, viewMatrix );
#endif
#ifdef ZPAS
	{ float zp = smoothstep( 1.0 - zPas, 1.25 - zPas, zEk + 0.12 );
	  vec3 zpr = mix( vec3( 0.20, 0.075, 0.028 ), vec3( 0.42, 0.18, 0.06 ), zPuruz );
	  diffuseColor.rgb = mix( diffuseColor.rgb, zpr, zp ); roughnessFactor = mix( roughnessFactor, 0.93, zp ); metalnessFactor *= 1.0 - zp * 0.92; }
#endif
#ifdef ZMASKE
	metalnessFactor *= zEk;
#endif
#ifdef ZKIR
	{ vec4 zg1 = texture2D( zGurultu, zdp.xz * 0.043 + zdp.y * vec2( 0.031, 0.017 ) ), zg2 = texture2D( zGurultu, zdp.xz * 0.23 + zdp.y * vec2( 0.13, 0.19 ) );
	  diffuseColor.rgb *= mix( 1.0, 0.66 + 0.66 * mix( zg1.r, zg2.g, 0.4 ), zKir );
	  float zdik = 1.0 - abs( zdn.y ), zac = atan( zdp.x, zdp.z );
	  float zak = texture2D( zGurultu, vec2( zac * 7.0, zdp.y * 0.045 ) ).b;
	  diffuseColor.rgb *= 1.0 - zKir * zdik * 0.42 * smoothstep( 0.50, 0.74, zak );
	  float zal = smoothstep( 1.15, 0.0, zdp.y + ( zg2.r - 0.5 ) * 1.1 );
	  diffuseColor.rgb = mix( diffuseColor.rgb, zToz * ( 0.75 + 0.5 * zg2.b ), zKir * zal * 0.62 );
	  float zus = smoothstep( 0.55, 0.95, zdn.y ) * smoothstep( 0.42, 0.62, zg2.g );
	  diffuseColor.rgb = mix( diffuseColor.rgb, zToz * 1.1, zKir * zus * 0.40 ); }
#endif
#ifdef ZTOZLU
	{ float ztg = texture2D( zGurultu, zdp.xz * 0.9 + zdp.y * vec2( 0.7, 0.4 ) ).g; float zt = zTozMik * smoothstep( 0.85, 0.0, zdp.y + ( ztg - 0.5 ) * 0.8 );
	  zt = max( zt, zTozMik * 0.55 * smoothstep( 0.52, 0.72, ztg ) ); diffuseColor.rgb = mix( diffuseColor.rgb, zToz, zt * 0.75 ); roughnessFactor = mix( roughnessFactor, 0.95, zt ); metalnessFactor *= 1.0 - zt * 0.75; }
#endif
#ifdef ZEKBOYA
	ZEKBOYA
#endif
`;
  const GLSL_RUZGAR = /* glsl */`
#ifdef ZRUZGAR
	{ vec3 zwp = ( modelMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz; float zf = dot( zwp.xz, vec2( 0.7, 1.3 ) ) + transformed.x * 1.6 + transformed.y * 1.1;
	  float zs = ZRUZGAR * zAgirlik * zRuzgar.z;
	  float zd = sin( zZaman * 2.3 + zf ) * 0.6 + sin( zZaman * 4.1 + zf * 2.1 ) * 0.28 + sin( zZaman * 7.7 + zf * 3.7 + transformed.y * 3.0 ) * 0.12 + 0.35;
	  transformed += normal * zd * zs; }
#endif
`;
  function derle(sh) {
    Gorsel.ortakEkle(sh);
    Object.assign(sh.uniforms, this.userData.u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float zUvO;\n#ifdef ZRUZGAR\nattribute float zAgirlik; uniform float zZaman; uniform vec4 zRuzgar;\n#endif')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n\tvMapUv *= zUvO;\n#endif\n#ifdef USE_NORMALMAP\n\tvNormalMapUv *= zUvO;\n#endif')
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + GLSL_RUZGAR);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + GLSL_ORTAK).replace('#include <lights_physical_fragment>', GLSL_YUZEY + '\n#include <lights_physical_fragment>');
    this.userData.ekDerle?.(sh);
  }
  function mat(ad, o = {}) {
    const d = pisir(ad), M = o.fizik ? T.MeshPhysicalMaterial : T.MeshStandardMaterial;
    const m = new M({ map: d.map, normalMap: d.normalMap, color: o.renk ?? 0xffffff, metalness: o.metal ?? 0, roughness: o.puruz ?? 1, vertexColors: !!o.kose, side: o.cift ? T.DoubleSide : T.FrontSide, ...(o.ek || {}) });
    m.normalScale.setScalar(o.normal ?? 1);
    m.defines = { ...m.defines, ZPAKET: 1 };
    if (o.kir) m.defines.ZKIR = 1;
    if (o.pas !== undefined) m.defines.ZPAS = 1;
    if (o.maske) m.defines.ZMASKE = 1;
    if (o.toz) m.defines.ZTOZLU = 1;
    if (o.gecir) m.defines.ZGECIR = Number(o.gecir).toFixed(2);
    if (o.ruzgar) m.defines.ZRUZGAR = Number(o.ruzgar).toFixed(3);
    if (o.boya) m.defines.ZEKBOYA = o.boya;                       // ek renk kodu (desen, çizgi…)
    m.userData.u = { zUvO: { value: 1 / (d.olcek * (o.olcek ?? 1)) }, zPas: { value: o.pas ?? 0 }, zKir: { value: o.kir ?? 0 }, zTozMik: { value: o.toz ?? 0 }, ...(o.u || {}) };
    if (o.ekDerle) m.userData.ekDerle = o.ekDerle;
    m.onBeforeCompile = derle;
    if (o.anahtar) m.customProgramCacheKey = () => 'zpaket' + o.anahtar;
    else m.customProgramCacheKey = () => 'zpaket';
    return m;
  }
  // Aynı ayarlı malzemeyi bir kez üret (bütün oyuncular paylaşır)
  const matDepo = new Map();
  function ortakMat(ad, o = {}) {
    const k = ad + JSON.stringify(o, (kk, v) => (typeof v === 'function' ? String(v) : v));
    let m = matDepo.get(k); if (!m) { m = mat(ad, o); m.userData.paylasimli = true; matDepo.set(k, m); }
    return m;
  }

  return { TARIF, pisir, yenile, gurultuKur, mat, ortak: ortakMat, get depo() { return depo; }, get matlar() { return matDepo; }, KUTUPHANE };
})();
