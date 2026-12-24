// Geliştirme yardımcıları (oyunda yüklenmez): oyunu dondurup kare kare ilerletir, hızlıca arenaya geçirir.
// Tarayıcı konsolunda:  await import('/araclar/oyun-test.js')
window.__h = window.__h || [];
addEventListener('error', e => __h.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno + ':' + e.colno));
addEventListener('unhandledrejection', e => __h.push('SOZ ' + (e.reason?.stack || e.reason)));
const eskiHata = console.error; console.error = (...a) => { __h.push('KONSOL ' + a.map(x => x?.stack || String(x)).join(' ').slice(0, 900)); eskiHata(...a); };
const raf = window.requestAnimationFrame.bind(window);
window.__f = [];
window.don = () => { window.requestAnimationFrame = f => { window.__f.push(f); return 0; }; };
window.coz = () => { window.requestAnimationFrame = raf; const L = window.__f; window.__f = []; new Set(L).forEach(f => raf(f)); };
// Pencere arka plandayken de geçerli ölçüm: n kare art arda çizilir, ekran kartı beklenir → kare başına ms
window.olcu = (n = 40, is = null) => { const g = Gorsel.ren.getContext(), px = new Uint8Array(4), bitir = () => g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); const ciz = is || (() => Oyun.kare(1 / 60, performance.now())); for (let i = 0; i < 6; i++) ciz(); bitir(); const t = performance.now(); let c = 0; for (let i = 0; i < n; i++) { const a = performance.now(); ciz(); c += performance.now() - a; } bitir(); const o = Gorsel.olcum; return { ms: +((performance.now() - t) / n).toFixed(1), islemci: +(c / n).toFixed(1), cagri: o.cagri, ucgen: o.ucgen, olcek: o.dinamik }; };
// Sırayla değiştirerek karşılaştır (başka programlar ekran kartını kullanırken de anlamlı): kiyas({ad:[aç, kapat]}, tur, kare)
window.kiyas = (V, tur = 7, n = 5) => { Gorsel.sabit = true; Gorsel.dinamik = 1; const g = Gorsel.ren.getContext(), px = new Uint8Array(4), bitir = () => g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px), S = {}, H = { temel: [], ...V }; for (const k in H) S[k] = []; for (let r = 0; r < tur; r++) for (const k in H) { H[k][0]?.(); Oyun.kare(1 / 60, performance.now()); bitir(); const t = performance.now(); for (let i = 0; i < n; i++) Oyun.kare(1 / 60, performance.now()); bitir(); S[k].push((performance.now() - t) / n); H[k][1]?.(); } Gorsel.sabit = false; return Object.fromEntries(Object.entries(S).map(([k, L]) => { L.sort((a, b) => a - b); return [k, [+L[0].toFixed(1), +L[L.length >> 1].toFixed(1)]]; })); };
// Her çizim geçişinin ekran kartında kaç ms sürdüğünü ölçer (gölge, ana sahne, AO, huzme, parlama…)
window.profil = async (n = 24, olcek = 1) => {
  Gorsel.sabit = true; Gorsel.dinamik = olcek; const r = Gorsel.ren, g = r.getContext(), X = g.getExtension('EXT_disjoint_timer_query_webgl2'); if (!X) return 'sayaç yok';
  const eskiB = g.beginQuery.bind(g), eskiE = g.endQuery.bind(g), Q = []; let ad = null, q = null, ic = 0, no = 0;
  const son = () => { if (q) { eskiE(X.TIME_ELAPSED_EXT); Q.push([ad, q]); q = null; } }, bas = a => { son(); ad = a; q = g.createQuery(); eskiB(X.TIME_ELAPSED_EXT, q); };
  g.beginQuery = () => { }; g.endQuery = () => { }; const cq = g.createQuery.bind(g);
  const R = r.render, SR = r.shadowMap.render; r.render = function (s, k) { const dis = !ic++; const h = r.getRenderTarget(); if (dis) { no++; bas(no + ' ' + (s.isScene && s.children.length > 1 ? (k.layers.mask === 1 ? 'SAHNE' : 'ust') : s.children[0]?.material?.name || 'gecis') + ' ' + (h ? h.width + 'x' + h.height : 'ekran')); } const x = R.call(r, s, k); if (dis) son(); ic--; return x; };
  r.shadowMap.render = function (...a) { const o = ad; if (this.enabled && a[0].length) { bas(o + ' golge'); } const x = SR.apply(r.shadowMap, a); if (this.enabled && a[0].length) bas(o); return x; };
  for (let i = 0; i < n; i++) { no = 0; Oyun.kare(1 / 60, performance.now()); }
  r.render = R; r.shadowMap.render = SR; delete g.beginQuery; delete g.endQuery; g.finish();
  const S = {}; await uyu(300); for (const [a, k] of Q) { for (let i = 0; i < 50 && !g.getQueryParameter(k, g.QUERY_RESULT_AVAILABLE); i++) await uyu(20); (S[a] ??= []).push(g.getQueryParameter(k, g.QUERY_RESULT) / 1e6); g.deleteQuery(k); }
  Gorsel.sabit = false; let top = 0; const o = Object.entries(S).map(([a, L]) => { const t = L.reduce((x, y) => x + y, 0) / n; top += t; return [t, a]; }).sort((x, y) => y[0] - x[0]).map(([t, a]) => a + ': ' + t.toFixed(2)); return ['TOPLAM ' + top.toFixed(1), ...o];
};
// Gerçek akışta hız ölç: await hiz(4) → [gpu ms, kare ms, çizim çağrısı, üçgen, ölçek]
window.hiz = async (sn = 4) => { coz(); const L = []; let t0 = performance.now(), son = t0; await new Promise(r => { const f = t => { L.push(t - son); son = t; if (t - t0 < sn * 1000) raf(f); else r(); }; raf(f); }); L.shift(); L.sort((a, b) => a - b); const o = Gorsel.olcum; don(); await uyu(60); return { fps: +(1000 / (L.reduce((a, b) => a + b, 0) / L.length)).toFixed(1), orta: +L[L.length >> 1].toFixed(1), kotu95: +L[Math.floor(L.length * 0.95)].toFixed(1), gpu: +o.gpuMs.toFixed(1), cagri: o.cagri, ucgen: o.ucgen, olcek: o.dinamik }; };
// Motor elle ilerler: kr(s) hem oyunun saatini hem çizimi ilerletir; kr(s, dt, false) yalnız çizimi
let birikim = 0; window.elle = false;
{ const b = Motor.baslat; Motor.baslat = (l, a, g, s = {}) => b(l, a, g, { ...s, elle: window.elle }); }
window.kr = (s, dt = 1 / 30, motor = true) => { for (let t = 0; t < s - 1e-6; t += dt) { if (motor && window.elle) { birikim += dt; while (birikim >= 0.05) { Motor.adim(0.05); birikim -= 0.05; } } Oyun.kare(dt, performance.now()); } };
window.uyu = ms => new Promise(r => setTimeout(r, ms));
// Botlarla oyun kurar (bot sayısı, ayarlar)
window.basla = async (bot = 3, ayar = {}) => {
  document.getElementById('adim').value = 'Deneme'; document.getElementById('tekBtn').click(); await uyu(200);
  let n = document.querySelectorAll('#lobiListe li').length; while (n < bot + 1) { document.getElementById('botEkleBtn').click(); n++; await uyu(30); } while (n > bot + 1) { document.getElementById('botCikarBtn').click(); n--; await uyu(30); }
  for (const [k, v] of Object.entries(ayar)) { const e = document.getElementById(k); if (!e) { __h.push('ayar yok ' + k); continue; } if (e.type === 'checkbox') { if (e.checked !== !!v) e.click(); } else { e.value = v; e.dispatchEvent(new Event('change')); } }
  document.getElementById(window.ozHic ? 'ozHicBtn' : 'ozHepsiBtn').click(); if (window.ozSec) { const L = Motor && window.ozSec; for (const [k, v] of Object.entries(L)) { const e = document.querySelector(`#ozListe [data-oz="${k}"], #oz_${k}`); if (e && e.checked !== !!v) e.click(); } }
  document.getElementById('baslaBtn').click(); await uyu(300);
};
// Eşya seçimini hızla geçer, arenaya gelir. kusam: {no: {kafa:'kafa.x', …}} verilirse zorla giydirir
window.hizli = (kusam) => {
  const M = Motor.M, ben = M.oyuncular[0]; let a = 0;
  while (M.faz !== 'savas' && M.faz !== 'geri' && a++ < 60000) {
    if (M.faz === 'zar') Motor.girdi('ben', { tip: 'zarAt' });
    if (M.faz === 'secim' && M.d.sira && M.d.sira[M.d.siraIdx] === 0) Motor.girdi('ben', { tip: 'sec', i: M.d.esyalar.findIndex((_, i) => M.d.alinan[i] === undefined) });
    (ben.kararlar || []).slice().forEach(k => Motor.girdi('ben', { tip: 'karar', id: k, giy: true }));
    if (kusam) for (const [no, k] of Object.entries(kusam)) if (M.oyuncular[no]) M.oyuncular[no].kusam = { ...k };
    Motor.adim(0.05);
  }
  return [M.faz, a];
};
// Botlar kıpırdamasın (sahne kurmak için): yer(no, x, z, yon) ile yerleştir, vur(no) ile vurdur
window.sakin = () => { Motor.M.oyuncular.forEach(p => { p.bot = false; }); };
window.yer = (no, x, z, yon) => { const p = Motor.M.oyuncular[no]; Object.assign(p, { x, z, yon, vx: 0, vz: 0 }); const v = Oyun.oyun.k.get(no); Object.assign(v, { x, z, hx: x, hz: z, yon, hyon: yon }); if (Oyun.ben && no === 0) { Object.assign(Oyun.ben, { x, z, yon }); Oyun.oyun.yaw = yon; } };
window.vur = (no, egim = 0) => { const p = Motor.M.oyuncular[no]; p.cd = 0; Motor.girdi(p.id, { tip: 'vur', y: p.yon, e: egim }); if (no === 0) Insan.saldir(Oyun.oyun.k.get(0).h); };
window.blokla = (no, b) => { const p = Motor.M.oyuncular[no]; Motor.girdi(p.id, { tip: 'k', x: p.x, z: p.z, y: p.yon, b: b ? 1 : 0 }); };
// Arenayı kur, botları durdur: await arena({0:{silah:'silah.kilic'},1:{…}}, bot sayısı)
window.arena = async (kusam, bot = 1, ayar = {}) => { window.elle = true; window.ozHic = !ayar.oz; delete ayar.oz; await basla(bot, { ayGece: '0', ...ayar }); don(); await uyu(2600); const r = hizli(kusam); sakin(); await uyu(2600); return r; };
window.karsi = (a = 1.0, z = 3, x = 0) => { yer(0, x - a, z, Math.PI / 2); yer(1, x + a, z, -Math.PI / 2); };
// Dört çifti yan yana koyar: 0-1, 2-3, 4-5, 6-7 (soldaki sağdakine bakar), aradaki uzaklık a
window.ciftler = (a = 3) => { for (let i = 0; i < 4; i++) { const x = i % 2 ? 3.4 : -3.4, z = i < 2 ? 2.6 : -1.6; if (Motor.M.oyuncular[i * 2 + 1]) { yer(i * 2, x - a / 2, z, Math.PI / 2); yer(i * 2 + 1, x + a / 2, z, -Math.PI / 2); } } bak(0, 3.4, 9.2, 0, 0.9, 0); };
window.canlar = (n = 999) => Motor.M.oyuncular.forEach(p => { p.can = n; });
// Silah / kalkan değiştir, tuzak kur, iksir / sandık / meteor / güç koy
window.kusan = (no, k) => { const p = Motor.M.oyuncular[no]; p.kusam = { ...p.kusam, ...k }; for (const y in k) if (!k[y]) delete p.kusam[y]; p.st = Esya.statlar(p.kusam); Motor.M.arena.olaylar.push(['ks', no, p.kusam.silah || 0, p.kusam.kalkan || 0, p.st.canMax]); };
window.tuzakKur = (tur, L = [[0, 2, 0], [3.4, 2.6, 2], [-3.4, 2.6, 4]]) => { const A = Motor.M.arena; A.tuzak = tur === 'bicak' ? { tur, hiz: 0.75, L: +(A.R * 0.42).toFixed(2) } : tur ? { tur, ventler: L.map(([x, z, faz]) => ({ x, z, faz })) } : null; Dovus.ekstraKur(A.tuzak, A.R); };
window.iksirKoy = L => { const A = Motor.M.arena; L.forEach(([x, z, tur]) => A.guclar.push({ id: ++A.gucNo, x, z, tur })); A.gucDegisti = true; };
window.sandikKoy = (x, z) => { const A = Motor.M.arena; A.sandikNo ??= 0; A.sandik = { id: ++A.sandikNo, x, z }; A.sandikDegisti = true; A.olaylar.push(['sd']); };
window.meteorKoy = L => { const A = Motor.M.arena; L.forEach(([x, z, t]) => A.meteorlar.push({ id: ++A.meteorNo, x, z, t })); A.meteorDegisti = true; };
window.gucVer = (no, o) => { const p = Motor.M.oyuncular[no]; if (o.mana) p.manaT = o.mana; if (o.hiz) p.hizT = o.hiz; if (o.koruma) p.korumaT = o.koruma; if (o.yavas) p.yavasT = o.yavas; };
window.bak = (px, py, pz, bx, by, bz) => { const p = new THREE.Vector3(px, py, pz), b = new THREE.Vector3(bx, by, bz); Sahne.sinema = () => ({ poz: p, bak: b }); };
window.birak = () => { Sahne.sinema = null; };
window.ozet = () => JSON.stringify({ faz: Motor.M?.faz, ekran: document.body.dataset.ekran, h: __h.slice(-6), ol: { gpu: +Gorsel.olcum.gpuMs?.toFixed(1), kare: +Gorsel.olcum.kareMs?.toFixed(1), cagri: Gorsel.olcum.cagri, ucgen: Gorsel.olcum.ucgen, d: Gorsel.olcum.dinamik } });
// Oyunu bitirir: puanlar verilir, 'no' dışındakiler yere serilir, oyun sonu ekranına kadar ilerletilir
window.bitir = (no = 0, puan = null) => { const M = Motor.M; M.oyuncular.forEach((p, i) => { p.puan = puan ? puan[i] : i === no ? 9 : 5 - i; if (i !== no) { p.olu = true; p.can = 0; } }); let c = 0; while (M.faz !== 'bitti' && c++ < 900) kr(1 / 15, 1 / 15); return [M.faz, c]; };
export default 1;
