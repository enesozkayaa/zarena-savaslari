// =============================================================
// Zarena Savaşları - oyuncunun tarafı: ekranlar, bekleme odası, zar ve eşya seçimi,
// fare imleçleri, arenada yürüme / nişan / vuruş / kalkan, HUD.
// Oyunun kuralları evde (motor.js). Kendi yerini oyuncu hesaplar ve eve yollar.
// =============================================================

const Oyun = (() => {
  const SURUM = 24;   // sw.js ONBELLEK numarasıyla aynı tut; oyuncular farklı sürümdeyse uyarı çıkar
  const $ = id => document.getElementById(id);
  const E = Esya;
  Sahne.kur($('sahne')); Dovus.kur();
  // Yükleme perdesi: arena, kıyafetler ve gökyüzü hazırlanırken ilerleme gösterir
  Sahne.yuklemeDinle((o, yazi) => { $('yukDolu').style.transform = `scaleX(${Math.max(0.02, o)})`; $('yukYazi').textContent = o < 0 ? '⚠️ ' + yazi : yazi + '…'; });
  const kuyruk = [];
  Sahne.hazirSozu.then(() => { $('yukleme').classList.add('bitti'); setTimeout(() => $('yukleme').remove(), 1200); kuyruk.splice(0).forEach(m => mesaj(m)); if (!oyun) Dovus.tanitim(true); });
  const dokun = matchMedia('(pointer: coarse)').matches;
  if (dokun) document.body.classList.add('dokun');
  $('surumYazi').textContent = 'Sürüm ' + SURUM;
  $('girisSurum').textContent = 'Sürüm ' + SURUM;

  const BOT_AD = ['Demir Bilek', 'Kel Hasan', 'Süpürgeci Sami', 'Tavacı Nuri', 'Dobra Dilek', 'Koca Yusuf', 'Fırtına Fatoş', 'Paspas Polat', 'Çılgın Cemile', 'Gürz Gürkan', 'Terlikli Tülay', 'Hızlı Hüsnü'];
  const kacis = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hex = n => '#' + n.toString(16).padStart(6, '0');
  const NOKTA = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  const zarYuz = v => Array.from({ length: 9 }, (_, i) => `<i${NOKTA[v].includes(i) ? ' class="n"' : ''}></i>`).join('');

  let mod = null, benimId = null;
  const gucVarsayilan = () => ({ mana: true, hiz: true, can: true, koruma: true });
  const OZ = [['tuzak', '🔪 Tuzaklı arena', 'dönen bıçaklar ya da ateş fışkıranlar'], ['ozel', '✨ Özel eşyalar', 'buz kılıcı, vampir hançeri, karpuz bombası…'], ['set', '🧩 Eşya setleri', 'aynı setten 2 parça giyen ek güç alır'],
    ['sandik', '🎁 Ödül sandığı', 'arenaya efsane silah / kalkan düşer'], ['seyirci', '👥 Seyirci oyu', 'ölenler oylayıp arenayı karıştırır'], ['takim', '🤝 Takım modu', '🔴 kırmızı - 🔵 mavi, takım arkadaşına vurulmaz'], ['joker', '🃏 Zar jokeri', 'ilk zarda 6 atan bir turda 2 eşya alır'],
    ['kor', '🎰 Kör seçim', 'masada sadece yıldızlar görünür, ne aldığın arenada çıkar'], ['takas', '🔄 Takas turu', 'seçimden sonra zar: herkes bir eşyasını bir alttakine verir'],
    ['duello', '⚔️ Düello turnuvası', 'arenada ikişer ikişer dövüşülür, diğerleri tribünden izler'], ['duelloKaris', '🍅 Düelloda seyirci karışabilir', 'tribündekiler düellocuların üstüne domates atar']];
  const ozVarsayilan = () => ({ tuzak: true, ozel: true, set: true, sandik: true, seyirci: true, takim: false, joker: true, kor: false, takas: true, duello: false, duelloKaris: true, gece: 1 });
  let lobi = { botlar: [], ayar: { hedef: 5, guc: gucVarsayilan(), secimSure: 10, zarSure: 10, kararSure: 10, turSay: 5, kapali: [], oz: ozVarsayilan() } };
  try { const o = JSON.parse(localStorage.getItem('zs.oz') || 'null'); if (o && typeof o === 'object') lobi.ayar.oz = { ...ozVarsayilan(), ...o }; } catch (e) { }
  const TAKIM = ['🔴', '🔵'], TAKIM_AD = ['Kırmızı', 'Mavi'];
  const takimli = () => !!oyun?.ayar?.oz?.takim;
  const takimOf = no => oyuncu(no)?.takim ?? (no % 2);
  const tAd = no => (takimli() ? TAKIM[takimOf(no)] + ' ' : '') + oyuncu(no).ad;
  let oyun = null;

  // ---------- Giriş ----------
  try { $('adim').value = localStorage.getItem('zs.ad') || ''; } catch (e) { }
  function adAl() {
    const ad = $('adim').value.trim().slice(0, 14);
    if (!ad) { $('girisDurum').textContent = 'Önce adını yaz.'; $('adim').focus(); return null; }
    try { localStorage.setItem('zs.ad', ad); } catch (e) { }
    Ses.baslat();
    return ad;
  }
  $('tekBtn').onclick = () => {
    const ad = adAl(); if (!ad) return;
    mod = 'tek'; benimId = 'ben';
    lobi = { botlar: [], ayar: lobi.ayar };
    for (let i = 0; i < 3; i++) botEkle(true);
    ekranGoster('lobi'); lobiCiz();
  };
  $('odaKurBtn').onclick = () => { const ad = adAl(); if (!ad) return; mod = 'ev'; lobi.botlar = []; $('girisDurum').textContent = 'Oda açılıyor…'; Ag.odaAc(ad); };
  $('katilBtn').onclick = () => {
    const ad = adAl(); if (!ad) return;
    const kod = $('odaKoduGir').value.trim().toUpperCase();
    if (kod.length < 5) { $('girisDurum').textContent = 'Oda kodunu yaz (5 harf).'; return; }
    mod = 'misafir'; $('girisDurum').textContent = 'Bağlanılıyor…'; Ag.katil(kod, ad);
  };
  $('odaKoduGir').addEventListener('keydown', e => { if (e.key === 'Enter') $('katilBtn').click(); });
  function ekranGoster(ad) {
    ['giris', 'lobi', 'turSonu', 'sonuc'].forEach(e => $(e).classList.toggle('gizli', e !== ad));
    $('draft').classList.toggle('gizli', ad !== 'draft');
    $('hud').classList.toggle('gizli', ad !== 'hud');
    document.body.dataset.ekran = ad;
    if (ad === 'giris' || ad === 'lobi') { Dovus.tanitim(!oyun); Ses.ortam(0.35); }
  }

  // ---------- Görüntü kalitesi ----------
  const grafikL = [...document.querySelectorAll('.grafikSec')], grafikYaz = () => grafikL.forEach(s => { s.value = Gorsel.otomatik ? 'oto' : Gorsel.kalite; });
  grafikL.forEach(s => s.addEventListener('change', () => { Gorsel.kaliteAyarla(s.value); grafikYaz(); })); grafikYaz();

  // ---------- Ağ olayları ----------
  Ag.kabulKurali(n => {
    if (oyun && !oyun.bitti) return 'Oyun başladı; bitince tekrar dene.';
    if (n >= 10) return 'Oda dolu (en fazla 10 kişi).';
    if (n + lobi.botlar.length >= 10) { lobi.botlar.pop(); }
    return true;
  });
  Ag.on('oda', ({ kod }) => { benimId = Ag.benimId; $('lobiKod').textContent = kod; ekranGoster('lobi'); lobiYay(); lobiCiz(); mikCiz(); });
  Ag.on('hata', m => { $('girisDurum').textContent = m; $('lobiDurum').textContent = m; });
  Ag.on('oyuncular', () => { if (mod === 'ev') lobiYay(); lobiCiz(); });
  Ag.on('mesaj', m => mesaj(m));
  Ag.on('evMesaj', (m, id) => { if (m?.tip === 'takimSec') { if (!oyun || oyun.bitti) takimSec(id, m.t); return; } if (oyun && !oyun.bitti) Motor.girdi(id, m); });
  Ag.on('koptu', o => { if (mod === 'ev' && oyun && !oyun.bitti) Motor.cikis(o.id); });
  Ag.on('evKoptu', () => menuyeDon('Oda sahibiyle bağlantı koptu.'));
  function eve(m) {
    if (mod === 'tek') Motor.girdi(benimId, m);
    else Ag.eveGonder(m);
  }

  // ---------- Bekleme odası ----------
  const yonetici = () => mod === 'tek' || mod === 'ev';
  const insanlar = () => (mod === 'tek' ? [{ id: 'ben', ad: $('adim').value.trim() || 'Ben', ses: false }] : Ag.oyuncular);
  const herkes = () => [...insanlar().map(p => ({ ...p, bot: false })), ...lobi.botlar.map(b => ({ ...b, bot: true }))];
  function botEkle(sessiz) {
    if (herkes().length >= 10) return;
    const kullanilan = new Set(lobi.botlar.map(b => b.ad));
    const ad = BOT_AD.find(a => !kullanilan.has(a)) || 'Bot ' + (lobi.botlar.length + 1);
    lobi.botlar.push({ id: 'bot' + Date.now().toString(36) + Math.floor(Math.random() * 1000), ad });
    if (!sessiz) lobiYay();
  }
  $('botEkleBtn').onclick = () => { if (yonetici()) { botEkle(); lobiCiz(); } };
  $('botCikarBtn').onclick = () => { if (yonetici() && lobi.botlar.length) { lobi.botlar.pop(); lobiYay(); lobiCiz(); } };
  function lobiYay() { if (mod === 'ev') Ag.yayinla({ tip: 'lobi', botlar: lobi.botlar, ayar: lobi.ayar, takim: lobi.takim, surum: SURUM }); }
  // Takım modu: herkes kendi takımını seçer; seçmeyen az kişili takıma girer
  lobi.takim = {};
  function takimDagit(L) {
    const t = L.map(p => (lobi.takim?.[p.id] === 0 || lobi.takim?.[p.id] === 1 ? lobi.takim[p.id] : null));
    const say = [0, 0]; t.forEach(x => { if (x !== null) say[x]++; });
    return t.map((x, i) => { if (x !== null) return x; const y = say[0] < say[1] ? 0 : say[1] < say[0] ? 1 : i % 2; say[y]++; return y; });
  }
  function takimSec(id, t) {
    if (!yonetici() || !(t === 0 || t === 1)) return;
    if (!herkes().some(p => p.id === id)) return;
    lobi.takim = { ...lobi.takim, [id]: t }; lobiYay(); lobiCiz();
  }
  $('kirmiziBtn').onclick = () => { if (yonetici()) takimSec(benimId, 0); else Ag.eveGonder({ tip: 'takimSec', t: 0 }); };
  $('maviBtn').onclick = () => { if (yonetici()) takimSec(benimId, 1); else Ag.eveGonder({ tip: 'takimSec', t: 1 }); };
  $('lobiListe').addEventListener('click', e => {
    const r = e.target.closest('.takimRozet'); if (!r || !yonetici() || !lobi.ayar.oz?.takim) return;
    const L = herkes(), i = +r.dataset.i, p = L[i]; if (!p || !(p.bot || p.id === benimId)) return;
    takimSec(p.id, 1 - takimDagit(L)[i]);
  });
  function lobiCiz() {
    const L = herkes();
    const tk = lobi.ayar.oz?.takim ? takimDagit(L) : null;
    $('lobiListe').innerHTML = L.map((p, i) => `<li class="${tk ? 't' + tk[i] : ''}" style="--r:${hex(Insan.RENKLER[i])}"><span>${tk ? `<b class="takimRozet${yonetici() && (p.bot || p.id === benimId) ? ' degistir' : ''}" data-i="${i}" title="${yonetici() && p.bot ? 'Tıkla: botun takımını değiştir' : ''}">${TAKIM[tk[i]]}</b> ` : ''}${p.bot ? '🤖 ' : ''}${p.id === benimId ? '⭐ ' : ''}${kacis(p.ad)}${p.ses ? ' 🎤' : ''}</span><small>${Insan.RENK_AD[i]}</small></li>`).join('');
    $('takimSatir').classList.toggle('gizli', !tk); $('takimIpucu').classList.toggle('gizli', !tk);
    if (tk) {
      const bi = L.findIndex(p => p.id === benimId), benimT = bi >= 0 ? tk[bi] : -1;
      $('kirmiziBtn').classList.toggle('secili', benimT === 0); $('maviBtn').classList.toggle('secili', benimT === 1);
      const sk = [tk.filter(x => x === 0).length, tk.filter(x => x === 1).length];
      $('takimIpucu').textContent = `🔴 Kırmızı: ${sk[0]} kişi · 🔵 Mavi: ${sk[1]} kişi${yonetici() ? ' · Botun takımını değiştirmek için yanındaki 🔴/🔵 işaretine tıkla' : ''}`;
    }
    $('ayHedef').value = String(lobi.ayar.hedef);
    $('ayHedef').disabled = !yonetici();
    [['ayTur', 'turSay'], ['aySecim', 'secimSure'], ['ayZar', 'zarSure'], ['ayKarar', 'kararSure']].forEach(([el, k]) => { $(el).value = String(lobi.ayar[k] || (k === 'turSay' ? 5 : 10)); $(el).disabled = !yonetici(); });
    document.querySelectorAll('#gucler input').forEach(c => { c.checked = !!lobi.ayar.guc[c.dataset.guc]; c.disabled = !yonetici(); });
    document.querySelectorAll('#ozListe input').forEach(c => { c.checked = !!lobi.ayar.oz?.[c.dataset.oz]; c.disabled = !yonetici(); });
    $('ozHepsiBtn').parentElement.classList.toggle('gizli', !yonetici());
    [['ayGece', 'gece']].forEach(([el, k]) => { $(el).value = String(lobi.ayar.oz?.[k] ?? ozVarsayilan()[k]); $(el).disabled = !yonetici(); });
    $('hepsiBtn').classList.toggle('gizli', !yonetici());
    $('botSatir').classList.toggle('gizli', !yonetici());
    $('botEkleBtn').disabled = L.length >= 10; $('botCikarBtn').disabled = !lobi.botlar.length;
    const acik = Object.values(lobi.ayar.guc).filter(Boolean).length;
    $('ayarOzet').textContent = `${L.length} oyuncu · ${lobi.ayar.hedef} puan · ${lobi.ayar.turSay || 5} eşya turu · seçim ${lobi.ayar.secimSure || 10} sn · ${acik ? acik + ' güçlendirme' : 'güçlendirme yok'} · ${OZ.filter(([k]) => lobi.ayar.oz?.[k]).length} ekstra`;
    $('baslaBtn').classList.toggle('gizli', !yonetici());
    { const acikE = E.LISTE.length - (lobi.ayar.kapali || []).filter(id => E.HARITA[id]).length;
      $('esyaAcBtn').innerHTML = `${yonetici() ? '🎒 Eşyaları gör / çıkar' : '🎒 Eşyalara bak'} <small id="esyaSayi">${acikE} / ${E.LISTE.length} eşya açık</small>`;
      if (!$('esyaPencere').classList.contains('gizli')) esyaListeCiz(); }
    $('lobiMikBtn').classList.toggle('gizli', mod === 'tek');
    document.querySelector('.kodKutu').classList.toggle('gizli', mod === 'tek');
    if (yonetici()) $('lobiDurum').textContent = L.length < 2 ? 'En az 2 oyuncu gerekli: bot ekle.' : mod === 'ev' ? 'Arkadaşların oda koduyla katılabilir. Boş yerlere bot ekleyebilirsin.' : '';
    else if (!/Sürümün/.test($('lobiDurum').textContent)) $('lobiDurum').textContent = 'Oda sahibi oyunu başlatacak…';
  }
  document.querySelectorAll('#gucler input').forEach(c => c.addEventListener('change', () => {
    if (!yonetici()) return;
    lobi.ayar.guc = { ...lobi.ayar.guc, [c.dataset.guc]: c.checked };
    lobiYay(); lobiCiz();
  }));
  $('ozListe').innerHTML = OZ.map(([k, ad, acik]) => `<label><input type="checkbox" data-oz="${k}"> <span>${ad} <small>${acik}</small></span></label>`).join('');
  const ozKaydet = () => { try { localStorage.setItem('zs.oz', JSON.stringify(lobi.ayar.oz)); } catch (e) { } };
  document.querySelectorAll('#ozListe input').forEach(c => c.addEventListener('change', () => {
    if (!yonetici()) return;
    lobi.ayar.oz = { ...lobi.ayar.oz, [c.dataset.oz]: c.checked }; ozKaydet(); lobiYay(); lobiCiz();
  }));
  [['ayGece', 'gece', true]].forEach(([el, k, sayiMi]) => $(el).addEventListener('change', () => {
    if (!yonetici()) return;
    lobi.ayar.oz = { ...lobi.ayar.oz, [k]: sayiMi ? +$(el).value : $(el).value }; ozKaydet(); lobiYay(); lobiCiz();
  }));
  $('ozHepsiBtn').onclick = () => { if (!yonetici()) return; lobi.ayar.oz = { ...lobi.ayar.oz, ...Object.fromEntries(OZ.map(([k]) => [k, k !== 'takim' || !!lobi.ayar.oz?.takim])) }; ozKaydet(); lobiYay(); lobiCiz(); };
  $('ozHicBtn').onclick = () => { if (!yonetici()) return; lobi.ayar.oz = { ...lobi.ayar.oz, ...Object.fromEntries(OZ.map(([k]) => [k, false])) }; ozKaydet(); lobiYay(); lobiCiz(); };
  $('hepsiBtn').onclick = () => { if (!yonetici()) return; lobi.ayar.guc = gucVarsayilan(); lobiYay(); lobiCiz(); };
  $('ayHedef').addEventListener('change', () => { if (!yonetici()) return; lobi.ayar.hedef = +$('ayHedef').value; lobiYay(); lobiCiz(); });
  [['ayTur', 'turSay'], ['aySecim', 'secimSure'], ['ayZar', 'zarSure'], ['ayKarar', 'kararSure']].forEach(([el, k]) => $(el).addEventListener('change', () => { if (!yonetici()) return; lobi.ayar[k] = +$(el).value; try { localStorage.setItem('zs.' + k, $(el).value); } catch (e) { } lobiYay(); lobiCiz(); }));
  try { ['turSay', 'secimSure', 'zarSure', 'kararSure'].forEach(k => { const v = +localStorage.getItem('zs.' + k); if (v) lobi.ayar[k] = v; }); } catch (e) { }
  // ---------- Eşya seçme penceresi ----------
  function esyaIpucu(x) {
    const ek = x.yuva === 'silah' && x.itme >= 10 ? ['🌀 Çok uzağa fırlatır'] : [];
    return `<b>${x.emoji} ${kacis(x.ad)}</b>\n${E.YUVA_AD[x.yuva]} · ${yildizHtml(x.p)} (${x.p}/10)\n` + [...ozellikYazi(x), ...ek].join('\n');
  }
  function kapaliKaydet() { try { localStorage.setItem('zs.kapali', JSON.stringify(lobi.ayar.kapali || [])); } catch (e) { } }
  function esyaListeCiz() {
    const kapali = new Set(lobi.ayar.kapali || []), yon = yonetici();
    $('esyaPencere').classList.toggle('izle', !yon);
    $('esyaPencereYazi').textContent = (yon ? 'İstemediğin eşyaya tıkla: üstü çizilir ve masaya hiç çıkmaz. Tekrar tıklarsan geri gelir. Fareyle üstüne gel: ne işe yaradığını gör.' : 'Hangi eşyaların açık olduğunu oda sahibi seçer. Fareyle üstüne gel: ne işe yaradığını gör.')
      + (oyun && !oyun.bitti ? ' ⏭️ Oyun sürerken: masadaki eşyalar değişmez, SONRAKİ turdan itibaren geçerli olur.' + uygulamaNotu : '');
    const acik = E.LISTE.filter(x => !kapali.has(x.id)).length, oyuncuS = Math.max(2, herkes().length);
    $('esyaPencereYazi').textContent += !acik ? ' ⚠️ Hiç eşya açık değil: oyunda HEPSİ kullanılır.' : acik < oyuncuS ? ` ⚠️ Çok az eşya açık (${acik}): aynı eşyalar tekrar tekrar çıkar.` : '';
    $('esyaListe').innerHTML = E.YUVALAR.map(y => {
      const L = E.LISTE.filter(x => x.yuva === y).sort((a, b) => a.p - b.p);
      const ac = L.filter(x => !kapali.has(x.id)).length;
      return `<div class="yuvaGrup"><h3><span>${E.YUVA_EMOJI[y]} ${E.YUVA_AD[y]} <small>(${ac}/${L.length})</small></span>${yon ? `<button class="kucuk" data-yuva="${y}">${ac === L.length ? '⬜ Hiçbiri' : '✅ Hepsi'}</button>` : ''}</h3><div class="esyaCipler">`
        + L.map(x => `<button class="esyaCip${kapali.has(x.id) ? ' kapali' : ''}${x.p <= 4 ? ' kotu' : ''}" data-id="${x.id}" data-ipucu="${kacis(esyaIpucu(x))}">${x.emoji} ${kacis(x.ad)}<small>★${x.p}</small></button>`).join('')
        + '</div></div>';
    }).join('');
  }
  $('esyaAcBtn').onclick = () => { $('esyaPencere').classList.remove('gizli'); esyaListeCiz(); };
  $('esyaKapatBtn').onclick = () => { $('esyaPencere').classList.add('gizli'); ipucuGizle(); };
  $('esyaListe').addEventListener('click', e => {
    if (!yonetici()) return;
    const kapali = new Set(lobi.ayar.kapali || []);
    const cip = e.target.closest('.esyaCip'), yb = e.target.closest('button[data-yuva]');
    if (cip) { const id = cip.dataset.id; kapali.has(id) ? kapali.delete(id) : kapali.add(id); }
    else if (yb) { const L = E.LISTE.filter(x => x.yuva === yb.dataset.yuva), hepsiAcik = L.every(x => !kapali.has(x.id)); L.forEach(x => hepsiAcik ? kapali.add(x.id) : kapali.delete(x.id)); }
    else return;
    lobi.ayar.kapali = [...kapali]; kapaliKaydet(); oyundaUygula(); lobiYay(); lobiCiz(); esyaListeCiz();
  });
  document.querySelectorAll('.esyaDugmeler button').forEach(b => b.onclick = () => {
    if (!yonetici()) return;
    const k = b.dataset.sec;
    lobi.ayar.kapali = E.LISTE.filter(x => k === 'hic' || (k === 'kotu' && x.p > 4) || (k === 'iyi' && x.p < 5)).map(x => x.id);
    kapaliKaydet(); oyundaUygula(); lobiYay(); lobiCiz(); esyaListeCiz();
  });
  // Oyun sürerken: oda sahibinin motoru bir sonraki eşya seçiminde bunu kullanır
  function oyundaUygula() {
    if (!(oyun && yonetici() && Motor.M)) return;
    const n = Motor.kapaliGuncelle((lobi.ayar.kapali || []).slice());
    uygulamaNotu = n ? ` ✅ Kalan ${n} turun eşyaları yeniden hazırlandı.` : ' ✅ Arenadan sonraki eşya seçiminde geçerli olacak.';
  }
  let uygulamaNotu = '';
  $('oyunEsyaBtn').onclick = () => { uygulamaNotu = ''; $('esyaPencere').classList.remove('gizli'); esyaListeCiz(); };
  try { const k = JSON.parse(localStorage.getItem('zs.kapali') || '[]'); if (Array.isArray(k)) lobi.ayar.kapali = k.filter(id => E.HARITA[id]); } catch (e) { }

  // ---------- Eşya açıklama kutusu (fareyle üstüne gelince) ----------
  const ipK = $('ipucuKutu');
  let ipHedef = null, ipZaman = 0;
  function ipucuGoster(el, x, y) {
    ipHedef = el; ipK.innerHTML = el.dataset.ipucu; ipK.classList.remove('gizli');
    const w = ipK.offsetWidth, h = ipK.offsetHeight;
    let l = x + 14, t = y - h - 12;
    if (l + w > innerWidth - 6) l = Math.max(6, x - w - 14);
    if (t < 6) t = Math.min(innerHeight - h - 6, y + 18);
    ipK.style.left = l + 'px'; ipK.style.top = t + 'px';
  }
  function ipucuGizle() { ipHedef = null; ipK.classList.add('gizli'); }
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const el = e.target.closest?.('[data-ipucu]');
    if (el) ipucuGoster(el, e.clientX, e.clientY); else if (ipHedef) ipucuGizle();
  }, { passive: true });
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    const el = e.target.closest?.('[data-ipucu]');
    if (el && !el.classList.contains('esyaCip')) { ipucuGoster(el, e.clientX, e.clientY); clearTimeout(ipZaman); ipZaman = setTimeout(ipucuGizle, 2600); }
    else if (ipHedef) ipucuGizle();
  }, { passive: true });

  $('kodKopyalaBtn').onclick = () => { navigator.clipboard?.writeText(Ag.kod).then(() => { $('lobiDurum').textContent = 'Kod kopyalandı.'; }).catch(() => {}); };
  $('lobiCikBtn').onclick = () => menuyeDon('');
  $('lobiMikBtn').onclick = mikDegistir;
  $('baslaBtn').onclick = baslat;
  function baslat() {
    if (!yonetici()) return;
    const L = herkes();
    if (L.length < 2) { if (oyun) { oyunTemizle(); ekranGoster('lobi'); lobiCiz(); } $('lobiDurum').textContent = 'En az 2 oyuncu gerekli: bot ekle.'; return; }
    const tk = lobi.ayar.oz?.takim ? takimDagit(L) : null;
    if (tk && (!tk.includes(0) || !tk.includes(1))) { $('lobiDurum').textContent = '🤝 Takım modunda iki takımda da en az 1 oyuncu olmalı.'; return; }
    const liste = L.map((p, i) => ({ id: p.id, ad: p.ad, bot: p.bot, renk: i, ten: (i * 3 + 1) % 5, takim: tk ? tk[i] : i % 2 }));
    const geri = mod === 'tek' ? { herkese: m => mesaj(m) } : { herkese: m => Ag.yayinla(m) };
    Motor.baslat(liste, lobi.ayar, geri);
  }
  function menuyeDon(neden) {
    Motor.durdur();
    if (mod !== 'tek') Ag.kapat();
    oyunTemizle();
    mod = null;
    ekranGoster('giris');
    $('girisDurum').textContent = neden || '';
    mikCiz();
  }
  $('lobiyeBtn').onclick = () => {
    if (mod === 'ev') { Motor.durdur(); Ag.yayinla({ tip: 'lobiyeDon' }); }
    else if (mod === 'tek') { Motor.durdur(); oyunTemizle(); ekranGoster('lobi'); lobiCiz(); }
    else { oyunTemizle(); ekranGoster('lobi'); lobiCiz(); }
  };
  $('tekrarBtn').onclick = () => { if (yonetici()) baslat(); };
  // ---------- Oyun içi menü ----------
  function menuAc() {
    if (!oyun) return;
    if (document.pointerLockElement) document.exitPointerLock();
    const ev = mod === 'ev' || mod === 'tek';
    $('menuLobiBtn').classList.toggle('gizli', !ev);
    $('menuYazi').textContent = mod === 'ev' ? 'Bekleme odasına götürürsen oyun herkes için biter, oda açık kalır. Ana sayfaya dönersen oda kapanır.'
      : mod === 'misafir' || mod === 'katil' ? 'Ana sayfaya dönersen oyundan çıkarsın, yerine bot oynar.' : 'Bekleme odasında ayarları değiştirip yeniden başlatabilirsin.';
    $('menuCikBtn').textContent = mod === 'ev' ? '🚪 Ana sayfaya dön (odayı kapat)' : '🚪 Ana sayfaya dön (oyundan çık)';
    $('oyunMenu').classList.remove('gizli');
  }
  const menuKapat = () => $('oyunMenu').classList.add('gizli');
  $('cikBtn').onclick = menuAc;
  $('draftMenuBtn').onclick = menuAc;
  $('menuDevamBtn').onclick = menuKapat;
  $('menuLobiBtn').onclick = () => { menuKapat(); $('lobiyeBtn').onclick(); };
  $('menuCikBtn').onclick = () => { menuKapat(); menuyeDon(''); };
  $('oyunMenu').addEventListener('click', e => { if (e.target.id === 'oyunMenu') menuKapat(); });
  addEventListener('keydown', e => { if (e.code === 'Escape' && oyun) { $('oyunMenu').classList.contains('gizli') ? menuAc() : menuKapat(); } });
  $('sesBtn').onclick = () => { const a = Ses.degistir(); $('sesBtn').textContent = a ? '🔊' : '🔇'; };
  $('sesBtn').textContent = Ses.acik ? '🔊' : '🔇';
  $('mikBtn').onclick = mikDegistir;
  async function mikDegistir() {
    if (mod === 'tek') return;
    if (Ag.sesAcik) Ag.sesKapat(); else if (!(await Ag.sesAc())) { akis('🎤 Mikrofona izin verilmedi.', 'kotu'); $('lobiDurum').textContent = 'Mikrofona izin verilmedi.'; }
    mikCiz();
  }
  function mikCiz() {
    const a = Ag.sesAcik;
    $('lobiMikBtn').textContent = a ? '🎤 Mikrofon açık' : '🎤 Mikrofon kapalı';
    $('mikBtn').classList.toggle('acik', a); $('mikBtn').classList.toggle('kapali', !a);
    $('mikBtn').classList.toggle('gizli', mod === 'tek');
  }

  // ---------- Oyun kurulumu ----------
  function oyunKur(m) {
    oyunTemizle(); Dovus.tanitim(false);
    oyun = { oyuncular: m.oyuncular, ayar: m.ayar, ben: m.oyuncular.find(p => p.id === benimId), k: new Map(), puan: m.oyuncular.map(() => 0), bitti: false, faz: 'basla', d: null, imlec: new Map() };
    E.setAc(!!m.ayar.oz?.set);
    m.oyuncular.forEach(p => {
      const h = Insan.yap(p.renk, p.ten);
      const et = Sahne.etiketYap((m.ayar.oz?.takim ? TAKIM[p.takim ?? p.no % 2] + ' ' : '') + p.ad, hex(Insan.RENKLER[p.renk]));
      h.add(et);
      Sahne.scene.add(h);
      oyun.k.set(p.no, { h, et, x: 0, z: 0, yon: 0, hx: 0, hz: 0, hyon: 0, can: 1, canMax: 1, bayrak: 0, kusam: {} });
    });
    $('akis').innerHTML = '';
    mikCiz(); Ag.sesGuncelle();
  }
  function oyunTemizle() {
    $('oyunMenu').classList.add('gizli');
    if (oyun) { Dovus.savasTemizle(); oyun.k.forEach((v, no) => { v.trib = true; Dovus.hava(v, no, 0); Insan.yokEt(v.h); }); $('oyPanel').classList.add('gizli'); Sahne.gucleriTemizle(); Sahne.mermileriCiz([]); Sahne.alanGuncelle(1e9); Sahne.sinema = null; Sahne.fov = 60; clearInterval(oyun.turSayac); }
    Masa.temizle();
    oyun = null; ben = null;
    $('imlecler').innerHTML = '';
    if (document.pointerLockElement) document.exitPointerLock();
  }
  const benimNo = () => (oyun?.ben ? oyun.ben.no : -1);
  const oyuncu = no => oyun.oyuncular[no];
  const renkCss = no => hex(Insan.RENKLER[oyuncu(no).renk]);

  // ---------- Mesajlar ----------
  function mesaj(m) {
    if (!Sahne.hazir && m.tip !== 'lobi') { kuyruk.push(m); return; }
    switch (m.tip) {
      case 'lobi':
        lobi = { botlar: m.botlar || [], ayar: { secimSure: 10, zarSure: 10, kararSure: 10, turSay: 5, kapali: [], ...m.ayar, guc: m.ayar.guc || gucVarsayilan(), oz: { ...ozVarsayilan(), ...(m.ayar.oz || {}) } } };
        lobi.takim = m.takim || {};
        if (!Ag.evMi && m.surum !== SURUM) $('lobiDurum').innerHTML = `⚠️ <b>Sürümün farklı!</b> Oda sahibi: ${m.surum ?? 'eski'}, sen: ${SURUM}. Daha eski olan sayfayı yenilesin (gerekirse kapatıp aç).`;
        if (!oyun || oyun.bitti) lobiCiz();
        break;
      case 'lobiyeDon': oyunTemizle(); ekranGoster('lobi'); lobiCiz(); break;
      case 'basla': oyunKur(m); break;
      case 'draft': if (oyun) draftGeldi(m); break;
      case 'im': if (oyun) imlecGeldi(m.l); break;
      case 'arena': if (oyun) arenaKur(m); break;
      case 'd': if (oyun) snapGeldi(m); break;
      case 'turSonu': if (oyun) turSonu(m); break;
      case 'bitti': if (oyun) oyunBitti(m); break;
      case 'cikti': if (oyun) { oyun.oyuncular[m.no].ad = m.ad; akis(`🚪 ${kacis(m.ad.replace(' 🤖', ''))} oyundan çıktı, yerine bot oynuyor`); const v = oyun.k.get(m.no); v.et.userData.ad = m.ad; v.et.userData.can = -1; } break;
    }
  }

  // ================= EŞYA SEÇİMİ (3D masa) =================
  // Kamera masanın etrafında fareyle döndürülebilir. Herkes zarını kendi atar, sonra eşyalar masaya çıkar.
  function draftKur() {
    const ilk = oyun.faz === 'basla';
    oyun.faz = 'draft';
    $('oyPanel').classList.add('gizli');
    Dovus.savasTemizle(); $('alYazi').classList.add('gizli'); $('alBtn').classList.add('gizli'); $('alYazi').dataset.y = '';
    Sahne.gucleriTemizle(); Sahne.mermileriCiz([]); Sahne.sinema = null; Sahne.fov = 60; Sahne.perde(true);
    oyun.k.forEach((v, no) => { v.trib = true; Dovus.hava(v, no, 0); });
    Sahne.takimRenkleri(oyun.oyuncular.map(p => Insan.RENKLER[p.renk])); Sahne.arenaKur(Motor.arenaR(oyun.oyuncular.length), []); if (ilk) Sahne.gece(false); else Sahne.saatIlerle(false);
    $('takasKutu').classList.add('gizli'); $('silahKutu').classList.add('gizli');
    Masa.kur(oyun.oyuncular.length);
    oyuncularMasaya();
    kameraMasa(true);
    ekranGoster('draft'); Ses.ortam(0.55);
    $('draftBanner').classList.remove('goster');
    if (document.pointerLockElement) document.exitPointerLock();
    setTimeout(() => Sahne.perde(false), 90);
  }
  function oyuncuAdlari() { const k = 1 + ((oyun.yaziK || 1) - 1) * (oyun.oyuncular.length > 6 ? 0.25 : 0.45); oyun.k.forEach(v => { v.et.scale.set(1.4 * k, 0.4375 * k, 1); v.et.position.y = 2.16 + (k - 1) * 0.12; }); }
  function oyuncularMasaya() {
    oyun.k.forEach((v, no) => {
      const y = Masa.yer(no);
      v.h.position.set(y.x, 0, y.z); v.h.rotation.y = y.yon; v.h.visible = true;
      v.x = v.hx = y.x; v.z = v.hz = y.z; v.yon = v.hyon = y.yon; v.olu = false; v.olGec = 0; v.trib = false; v.bayrak = 0; v.sapkaUctu = false;
      v.et.visible = true;
      Sahne.etiketCiz(v.et, 1, 1, true);
    });
    oyuncuAdlari();
  }
  // zar atılırken kamera masaya yaklaşıp yukarıdan bakar (zarın üstü görünsün), eşyalar çıkınca geri çekilir
  const zarZamani = () => !!oyun.d && !oyun.esyaCikti && ['zar', 'zarEsit', 'zarBitti', 'takasSec'].includes(oyun.d.faz);
  function zarKamerasi() { const z = zarZamani(); if (z === !!oyun.kamZar) return; oyun.kamZar = z; if (!oyun.kamElle) kameraMasa(false); }      // oyuncu kamerayı kendi çevirdiyse karışma
  // Masa (ve yatay ekranda oyuncular) soldaki liste ile sağ kenar arasında kalan boşluğa tam otursun; gerekirse kamera uzaklaşır, yana kayar
  function kadraj(hedef, pitch, mesafe) {
    const f = innerHeight / 1.1547, orta = innerWidth / 2, p = $('siraPanel').getBoundingClientRect(), yanda = p.width > 0 && innerWidth > innerHeight && p.right < innerWidth * 0.45 && p.top < innerHeight * 0.62;
    const sol = yanda ? p.right + 10 : 6, bos = innerWidth - 6 - sol, s = Math.sin(pitch), c = Math.cos(pitch), k = Masa.masaKenar(), nok = [[k.W / 2 + 0.1, k.y, k.D / 2]];
    if (innerWidth > innerHeight) oyun.oyuncular.forEach(o => { const y = Masa.yer(o.no); nok.push([Math.abs(y.x) + 0.3, 1.0, y.z]); });
    const on = nok.map(([, y, z]) => (y - hedef.y) * s + (z - hedef.z) * c); nok.forEach(([x], i) => { mesafe = Math.max(mesafe, 2 * f * x / bos + on[i]); });
    hedef.x = Math.min(0, ...nok.map(([x], i) => -x + (orta - sol) * (mesafe - on[i]) / f)); return mesafe;
  }
  function kameraMasa(hemen) {
    const k = Masa.masaKenar(), zar = zarZamani(), hedef = new THREE.Vector3(0, zar ? 1.05 : 1.15, zar ? -0.35 : -0.6), pitch = zar ? 0.74 : 0.5;
    const mesafe = kadraj(hedef, pitch, zar ? Math.max(4.7, k.W * 0.60 + 1.5) : Math.max(5.8, k.W * 0.72 + 2.0));
    Sahne.yorunge({ hedef, yaw: 0, pitch, mesafe }); oyun.kamElle = false;
    const metre = innerHeight / (1.1547 * mesafe);      // masadaki bir metre ekranda kaç piksel: azsa yazılar büyür
    oyun.yaziK = Math.min(1.9, Math.max(1, 122 / metre)); Masa.yaziBoy(oyun.yaziK); oyuncuAdlari();
    if (hemen) Sahne.kameraSifirla();
  }
  $('kameraSifirBtn').onclick = () => kameraMasa(false);
  // Üst panel uzayınca telefondaki düğmeler altında kalmasın
  if (typeof ResizeObserver !== 'undefined') [['draftUst', '--ustPay', 0], ['kusamim', '--altPay', 14]].forEach(([id, ad, ek]) => new ResizeObserver(() => { const h = $(id).offsetHeight; if (h) document.documentElement.style.setProperty(ad, (h + ek) + 'px'); }).observe($(id)));

  // Zar masada durmadan sonucu söylenmez: önce zarlar durur (ilk), sayılar okunsun diye beklenir, sonra zarlar toplanır (son)
  function zarIsi(nolar, ilk, son) { oyun.zarIsleri.push({ bek: Masa.zarTut(nolar), ilk, son, t: 0 }); }
  function zarKare(dt) {
    const L = oyun.zarIsleri || []; let ucan = 0; oyun.oyuncular.forEach(p => { if (Masa.ucuyor(p.no)) ucan |= 1 << p.no; });
    if (ucan !== (oyun.zarUcan || 0)) { oyun.zarUcan = ucan; if (oyun.d) { siraPanelCiz(); draftDurumCiz(); } }      // zar durunca sayısı listeye de yazılır
    for (const is of L.slice()) {
      is.t += dt; if (is.ilk && (is.t > 3 || !is.bek.some(Masa.havada))) { is.ilk(); is.ilk = null; is.t = 0; }
      if (!is.ilk && (!is.son || is.t > 1.3)) { L.splice(L.indexOf(is), 1); if (is.son && !oyun.esyaCikti) is.son(); }
    }
  }
  function draftGeldi(m) {
    if (oyun.faz !== 'draft') draftKur();
    const onceki = oyun.d;
    const anahtar = `${m.draftNo}.${m.tur}`;
    if (m.faz !== 'bekle' && m.faz !== 'kararBekle' && anahtar !== oyun.turAnahtar) {   // yeni tur: masa boşalır
      oyun.turAnahtar = anahtar;
      Masa.kur(oyun.oyuncular.length); oyuncularMasaya();
      oyun.zarGorulen = new Set(); oyun.zarIsleri = []; oyun.siraGizli = false; oyun.esyaCikti = false; oyun.ucanlar = new Set(); oyun.giyinecek = new Set(); oyun.secili = -1;
      $('esyaBilgi').classList.add('gizli');
      if (m.takas) banner('🔄 TAKAS TURU!', 'Zarını at: büyükten küçüğe sıralanıp herkes bir eşyasını bir alttakine verecek');
      else if (m.tur === 0) banner(`🎲 YENİ EŞYA SEÇİMİ`, m.bossGeliyor ? '🐉 Bu seçimden sonra EJDERHA geliyor!' : 'Herkes zarını atsın! Büyük atan ilk seçer');
      else banner(`🎲 TUR ${m.tur + 1} / ${m.turSay}`, 'Zarını at!');
    }
    oyun.d = m; m.alindi = performance.now();
    // Atılan zarlar (her aşamada her oyuncunun zarı bir kez yuvarlanır)
    const sonA = m.asamalar.length - 1;
    m.asamalar.forEach((a, k) => Object.keys(a).forEach(nos => {
      const no = +nos, key = `${k}.${no}`;
      if (oyun.zarGorulen.has(key)) return;
      oyun.zarGorulen.add(key);
      if (k < sonA && m.asamalar.slice(k + 1).some(b => b[no] !== undefined)) return;   // eski atış
      if (k < sonA && m.esit && m.esit.flat().includes(no) && m.faz !== 'zarBitti' && !(m.faz === 'zarEsit' && k === sonA - 1)) return;
      Masa.zarAt(no, a[no], Insan.RENKLER[oyuncu(no).renk]);
      Insan.zarAt(oyun.k.get(no).h);
      Ses.zar(oyun.k.get(no).h.position);
    }));
    // Eşitlik
    if (m.faz === 'zarEsit' && onceki?.faz !== 'zarEsit') {
      const say = m.esit.flat().length, adlar = say > 5 ? `${say} oyuncu` : m.esit.map(g => g.map(no => oyuncu(no).ad).join(' ve ')).join(', ');      // kalabalıkta uzun ad listesi zarların üstünü kapatmasın
      const kalkacak = Masa.zarTut(m.esit.flat());
      oyun.siraGizli = true; zarIsi(null, () => { oyun.siraGizli = false; banner('⚖️ EŞİT!', `${adlar} yeniden atacak`); Ses.kotuSec(); draftDurumCiz(); }, () => Masa.zarKaldir(kalkacak));
    }
    // Sıra belli oldu → eşyalar masaya çıkar
    if (m.faz === 'zarBitti' && onceki?.faz !== 'zarBitti') {
      oyun.siraGizli = true;
      zarIsi(null, () => { oyun.siraGizli = false; Masa.siraGoster(m.sira); banner(`🥇 ${oyuncu(m.sira[0]).ad} ilk seçiyor!`, 'Eşyalar masaya geliyor…'); Ses.sira(); siraPanelCiz(); draftDurumCiz(); },
        () => { Masa.zarlariTopla(); Masa.esyalariCikar(oyun.d.esyalar, oyun.d.alinan, false, korMu()); oyun.esyaCikti = true; zarKamerasi(); });
    }
    if ((m.faz === 'secim' || m.faz === 'bekle') && !oyun.esyaCikti) { oyun.siraGizli = false; Masa.zarlariTopla(); Masa.esyalariCikar(m.esyalar, m.alinan, true, korMu()); oyun.esyaCikti = true; }
    // Biri eşya aldı → eşya uçup ona gider, gelince giyer
    if (m.son && !oyun.ucanlar.has(m.son.i)) {
      oyun.ucanlar.add(m.son.i);
      const { no, i, oto } = m.son, x = E.al(m.esyalar[i]);
      oyun.giyinecek.add(no);
      Masa.esyaUcur(i, no, () => { if (!oyun) return; oyun.giyinecek.delete(no); const v = oyun.k.get(no); Insan.giydir(v.h, korMu() ? {} : oyun.d.kusam[no]); Insan.zarAt(v.h); kusamimCiz(); kararCiz(); siraPanelCiz(); });
      if (korMu()) banner(`${kacisYok(oyuncu(no).ad)} → 🎁 ${yildizYaz(x.p)}`, oto ? '⏱️ Süre bitti, en kötüsü verildi!' : 'Ne olduğu arenada belli olacak', renkCss(no));
      else banner(`${kacisYok(oyuncu(no).ad)} → ${x.emoji} ${x.ad}`, oto ? '⏱️ Süre bitti, en kötüsü verildi!' : `${E.YUVA_EMOJI[x.yuva]} ${E.YUVA_AD[x.yuva]}`, renkCss(no));
      (oto ? Ses.kotuSec : Ses.sec)();
      if (oyun.secili === i) { oyun.secili = -1; $('esyaBilgi').classList.add('gizli'); }
    }
    // 🔄 Takas
    if (m.faz === 'takasSec' && onceki?.faz !== 'takasSec') { oyun.siraGizli = true; zarIsi(null, () => { oyun.siraGizli = false; Masa.siraGoster(m.sira); banner('🔄 Sıra belli oldu', 'Bir eşyanı seç: bir alttakine gidecek'); Ses.sira(); siraPanelCiz(); }); }
    if (m.takasSonuc && onceki?.faz === 'takasSec') {
      const bn = benimNo(), ad = id => korMu() ? '🎁 ' + yildizYaz(E.al(id).p) : E.al(id).emoji + ' ' + E.al(id).ad;
      const ver = m.takasSonuc.find(t => t[0] === bn), al = m.takasSonuc.find(t => t[1] === bn);
      banner('🔄 TAKAS TAMAM', [ver ? `Verdin: ${ad(ver[2])} → ${oyuncu(ver[1]).ad}` : '', al ? `Aldın: ${ad(al[2])} ← ${oyuncu(al[0]).ad}` : ''].filter(Boolean).join(' · ') || 'Eşyalar el değiştirdi');
      Ses.sec();
    }
    if (m.faz === 'silahSec' && onceki?.faz !== 'silahSec') { banner('🐉 EJDERHA GELİYOR!', 'Ona karşı istediğin silahı seç'); Ses.alan(); }
    takasCiz(m); silahSecCiz(m);
    // 🃏 Joker
    if (m.sonZar && m.sonZar.v === 6 && m.sonZar.a === 0 && oyun.ayar.oz?.joker && oyun.jokerGoruldu !== `${anahtar}.${m.sonZar.no}`) {
      oyun.jokerGoruldu = `${anahtar}.${m.sonZar.no}`;
      zarIsi([m.sonZar.no], () => setTimeout(() => banner(`🃏 ${kacisYok(oyuncu(m.sonZar.no).ad)} 6 attı!`, 'Joker kazandı: bir turda 2 eşya alabilir'), m.faz === 'zar' ? 100 : 1100));      // sıra ya da eşitlik yazısının üstüne binmesin
    }
    if (m.ekstra != null && onceki?.ekstra !== m.ekstra) { banner('🃏 JOKER!', `${kacisYok(oyuncu(m.ekstra).ad)} bu tur 2 eşya alıyor`); Ses.sira(); }
    // Sıra bende mi?
    const siradaki = m.faz === 'secim' ? m.sira[m.siraIdx] : -1;
    if (siradaki === benimNo() && oyun.sonSiraSes !== `${anahtar}.${m.siraIdx}`) { oyun.sonSiraSes = `${anahtar}.${m.siraIdx}`; Ses.sira(); setTimeout(() => banner('👉 SIRA SENDE!', `Masadan bir eşyaya ${dokun ? 'dokun' : 'tıkla'}`), 900); }
    if (m.faz === 'bekle' && onceki?.faz !== 'bekle' && m.sonraki === 'arena') setTimeout(() => { if (oyun?.d?.faz === 'bekle') banner('⚔️ HERKES KUŞANDI!', 'Arenaya çıkılıyor…'); }, 900);
    if (m.faz === 'kararBekle' && onceki?.faz !== 'kararBekle') banner('🤔 KARARLAR BEKLENİYOR', `Arena ${m.sureTop} saniye bekliyor`);
    // Uçan eşyası olmayanlar hemen giyinir
    m.kusam.forEach((k, no) => { if (!oyun.giyinecek.has(no)) Insan.giydir(oyun.k.get(no).h, korMu() ? {} : k); });
    siraPanelCiz(); kusamimCiz(); draftDurumCiz(); bilgiCiz(); kararCiz(); zarKamerasi();
  }
  // 🔄 Takas kutusu: hangi eşyanı vereceksin?
  function takasCiz(d) {
    const kutu = $('takasKutu'), bn = benimNo();
    if (d.faz !== 'takasSec' || bn < 0 || !d.sira || (d.takasVer && d.takasVer[bn]) || oyun.takasVerdim === `${d.draftNo}`) { kutu.classList.add('gizli'); return; }
    if (!kutu.classList.contains('gizli')) return;
    const alici = d.sira[(d.sira.indexOf(bn) + 1) % d.sira.length], k = d.kusam[bn] || {}, kor = korMu();
    const ids = E.YUVALAR.map(y => k[y]).filter(Boolean);
    kutu.innerHTML = `<div class="tkBaslik">🔄 TAKAS</div><div class="tkAlt">Bir eşyanı seç → <b style="color:${renkCss(alici)}">${kacis(oyuncu(alici).ad)}</b> oyuncusuna gidecek. Seçmezsen rastgele biri gider.</div>
      <div class="tkListe">${ids.length ? ids.map(id => { const x = E.al(id); return `<button data-id="${id}"><b>${kor ? '🎁' : x.emoji}</b>${kor ? '' : kacis(x.ad)}<i>${yildizHtml(x.p)}</i></button>`; }).join('') : '<p>Verecek eşyan yok.</p>'}</div>`;
    kutu.querySelectorAll('button[data-id]').forEach(b => b.onclick = () => { oyun.takasVerdim = `${d.draftNo}`; eve({ tip: 'takasVer', id: b.dataset.id }); kutu.classList.add('gizli'); banner('🔄 Verildi', 'Diğerleri bekleniyor…'); });
    kutu.classList.remove('gizli');
  }
  // 🐉 Ejderha turundan önce silah seçimi
  function silahSecCiz(d) {
    const kutu = $('silahKutu'), bn = benimNo();
    if (d.faz !== 'silahSec' || bn < 0) { kutu.classList.add('gizli'); oyun.silahSecim = null; return; }
    if (!kutu.classList.contains('gizli')) return;
    const kapali = oyun.ayar.kapali || [];
    let l = E.LISTE.filter(x => x.yuva === 'silah' && (oyun.ayar.oz?.ozel || !x.ozel) && !kapali.includes(x.id));
    if (!l.length) l = E.LISTE.filter(x => x.yuva === 'silah');
    l.sort((a, b) => b.p - a.p);
    kutu.innerHTML = `<div class="tkBaslik">🐉 EJDERHAYA KARŞI SİLAHINI SEÇ</div><div class="tkAlt">Herkes birlikte ejderhaya saldıracak. En çok hasar veren +3 puan alır.</div>
      <div class="tkListe">${l.map(x => `<button data-id="${x.id}"><b>${x.emoji}</b>${kacis(x.ad)}<i>💥${x.hasar} · ${x.tur === 'atis' ? '🎯' : '📏'}${x.menzil}m · ⏱️${x.bekleme}</i></button>`).join('')}</div>`;
    kutu.querySelectorAll('button[data-id]').forEach(b => b.onclick = () => {
      oyun.silahSecim = b.dataset.id; eve({ tip: 'silahSec', id: b.dataset.id });
      kutu.querySelectorAll('button').forEach(x => x.classList.toggle('secili', x === b)); Ses.sec();
    });
    kutu.classList.remove('gizli');
  }
  // "Yenisini giy / Eskisini koru": aynı yuvaya ikinci eşya gelince
  function kararCiz() {
    const d = oyun?.d, bn = benimNo(), kutu = $('kararKutu');
    const liste = d && bn >= 0 ? (d.kararlar?.[bn] || []) : [];
    if (!liste.length || oyun.giyinecek?.has(bn)) { kutu.classList.add('gizli'); return; }
    const id = liste[0], x = E.al(id), eski = E.al((d.kusam[bn] || {})[x.yuva]);
    if (kutu.dataset.id === id && !kutu.classList.contains('gizli')) return;
    kutu.dataset.id = id;
    const kor = korMu();
    const kart = (e, baslik, sinif) => kor ? `<div class="kkKart ${sinif}"><div class="kkBaslik">${baslik}</div><div class="kkEmo">🎁</div><div class="kkYildiz">${yildizHtml(e.p)}</div><ul><li>Ne olduğu gizli</li></ul></div>` : `<div class="kkKart ${sinif} p${e.p}"><div class="kkBaslik">${baslik}</div><div class="kkEmo">${e.emoji}</div><div class="kkAd">${kacis(e.ad)}</div><div class="kkYildiz">${yildizHtml(e.p)}</div><ul>${ozellikYazi(e).map(t => `<li>${t}</li>`).join('')}</ul></div>`;
    const iyisi = x.p > (eski?.p ?? -1) ? 'yeni' : 'eski';
    kutu.innerHTML = `<div class="kkUst">${kor ? '🎰 Aynı yerden ikinci eşya geldi! Birinden vazgeç:' : E.YUVA_EMOJI[x.yuva] + ' Bu yuvada zaten eşyan var! Hangisi kalsın?'}</div>
      <div class="kkKartlar">${kart(x, '🆕 Yeni gelen', iyisi === 'yeni' ? 'iyi' : '')}<div class="kkVs">VS</div>${eski ? kart(eski, '🎒 Üstündeki', iyisi === 'eski' ? 'iyi' : '') : ''}</div>
      <div class="kkDugmeler"><button id="kkGiyBtn" class="ana">🔄 Yenisini giy</button><button id="kkKoruBtn">✋ Eskisini koru</button></div>
      <div class="kkNot">Arena başlamadan önce seçebilirsin (arena ${oyun.ayar.kararSure || 10} sn bekler). Seçmezsen ${kor ? 'yıldızı çok olan' : `iyi olan (${iyisi === 'yeni' ? x.emoji + ' ' + kacis(x.ad) : eski.emoji + ' ' + kacis(eski.ad)})`} kendiliğinden seçilir.${liste.length > 1 ? ` · ${liste.length - 1} karar daha bekliyor` : ''}</div>`;
    kutu.classList.remove('gizli');
    $('kkGiyBtn').onclick = () => kararVer(id, true);
    $('kkKoruBtn').onclick = () => kararVer(id, false);
    Ses.sira();
  }
  function kararVer(id, giy) {
    const kutu = $('kararKutu'); kutu.classList.add('gizli'); kutu.dataset.id = '';
    eve({ tip: 'karar', id, giy });
    oyun.sonKarar = { id, giy };
    banner(giy ? '🔄 YENİSİNİ GİYDİN' : '✋ ESKİSİNİ KORUDUN', korMu() ? 'Ne olduğu arenada belli olacak' : E.al(id).ad + (giy ? ' üstünde' : ' masaya bırakıldı'));
  }
  const kacisYok = s => String(s);
  let bannerZaman = null;
  function banner(ust, alt, renk) {
    const b = $('draftBanner');
    b.innerHTML = `<div style="${renk ? `color:${renk}` : ''}">${kacis(ust)}</div>${alt ? `<small>${kacis(alt)}</small>` : ''}`;
    b.classList.remove('goster'); void b.offsetWidth; b.classList.add('goster');
    clearTimeout(bannerZaman); bannerZaman = setTimeout(() => b.classList.remove('goster'), 2200);
  }
  function draftDurumCiz() {
    const d = oyun.d, bn = benimNo(), attim = !Masa.ucuyor(bn) && d.asamalar.map(a => a[bn]).filter(Boolean).pop();
    let t = '';
    if (d.faz === 'zar') {
      if (d.bekleyen.includes(bn)) t = `🎲 <b style="--r:#7aff5a">Zarını at!</b> ${dokun ? 'Altın düğmeye dokun' : 'Düğmeye ya da Boşluk tuşuna bas'}`;
      else t = `${attim ? `🎲 Sen <b style="--r:#7aff5a">${attim}</b> attın · ` : '🎲 '}Zar bekleniyor: ${d.bekleyen.map(no => `<b style="--r:${renkCss(no)}">${kacis(oyuncu(no).ad)}</b>`).join(', ')}`;
    } else if ((d.faz === 'zarEsit' || d.faz === 'zarBitti') && oyun.siraGizli) t = '🎲 Zarlar yuvarlanıyor…';
    else if (d.faz === 'zarEsit') t = '⚖️ Eşit atanlar kendi aralarında yeniden atacak';
    else if (d.faz === 'zarBitti') t = `📋 Sıra belli oldu!${bn >= 0 && d.sira?.includes(bn) ? ` <b style="--r:#7aff5a">${d.sira.indexOf(bn) + 1}. sen seçeceksin</b>` : ''} Eşyalar masaya geliyor…`;
    else if (d.faz === 'secim') { const s = d.sira[d.siraIdx]; t = s === bn ? '👉 <b style="--r:#7aff5a">Sıra sende!</b> Masadan bir eşyaya ' + (dokun ? 'dokun' : 'tıkla') : `⏳ Sıra <b style="--r:${renkCss(s)}">${kacis(oyuncu(s).ad)}</b> oyuncusunda`; }
    else if (d.faz === 'bekle') t = d.sonraki === 'arena' ? '⚔️ Herkes kuşandı! Arenaya çıkılıyor…' : 'Sonraki tur geliyor…';
    else if (d.faz === 'kararBekle') {
      const kim = oyun.oyuncular.filter(p => (d.kararlar?.[p.no] || []).length).map(p => p.no);
      t = kim.includes(bn) ? '🤔 <b style="--r:#ffd36a">Kararını ver!</b> Arena seni bekliyor' : `🤔 Karar bekleniyor: ${kim.map(no => `<b style="--r:${renkCss(no)}">${kacis(oyuncu(no).ad)}</b>`).join(', ')}`;
    }
    if (d.faz === 'takasSec') { const bekl = (d.takasVer || []).map((v, no) => (v ? -1 : no)).filter(no => no >= 0); t = bekl.includes(bn) ? '🔄 <b style="--r:#7aff5a">Vereceğin eşyayı seç!</b>' : `🔄 Takas bekleniyor: ${bekl.map(no => `<b style="--r:${renkCss(no)}">${kacis(oyuncu(no).ad)}</b>`).join(', ')}`; }
    if (d.faz === 'silahSec') { const bekl = (d.silahSec || []).map((v, no) => (v || oyuncu(no).bot ? -1 : no)).filter(no => no >= 0); t = bekl.includes(bn) ? '🐉 <b style="--r:#ffd36a">Ejderha için silahını seç!</b>' : `🐉 Silah seçimi bekleniyor: ${bekl.map(no => `<b style="--r:${renkCss(no)}">${kacis(oyuncu(no).ad)}</b>`).join(', ')}`; }
    $('draftDurum').innerHTML = t;
    $('draftBaslik').textContent = d.takas || d.faz === 'takasSec' ? '🔄 Takas turu' : d.faz === 'silahSec' ? '🐉 Ejderha için silah seçimi' : `🎲 Eşya seçimi · Tur ${Math.min(d.tur + 1, d.turSay)} / ${d.turSay}${d.bossGeliyor ? ' · 🐉 sonra ejderha' : ''}`;
    const zarBende = d.faz === 'zar' && d.bekleyen.includes(bn);
    $('zarAtBtn').classList.toggle('gizli', !zarBende);
    const kalanEsya = d.esyalar ? d.esyalar.filter((_, i) => d.alinan[i] === undefined).length : 0;
    $('jokerBtn').classList.toggle('gizli', !(d.faz === 'secim' && d.sira?.[d.siraIdx] === bn && (d.joker?.[bn] || 0) > 0 && d.ekstra == null && kalanEsya >= 2 && oyun.esyaCikti));
  }
  function zarAtIstek() {
    const d = oyun?.d;
    if (!d || d.faz !== 'zar' || !d.bekleyen.includes(benimNo())) return;
    $('zarAtBtn').classList.add('gizli');
    eve({ tip: 'zarAt' });
  }
  $('zarAtBtn').onclick = zarAtIstek;
  $('jokerBtn').onclick = () => { $('jokerBtn').classList.add('gizli'); eve({ tip: 'joker' }); };
  // Sol panel: kim kaç attı, sırası, bu tur ne aldı, üstünde neler var
  function siraPanelCiz() {
    const d = oyun.d, bn = benimNo();
    const sira = oyun.siraGizli ? null : d.sira, siraNo = sira ? Object.fromEntries(sira.map((no, k) => [no, k + 1])) : {};
    const aldigi = {}; Object.entries(d.alinan).forEach(([i, no]) => { aldigi[no] = d.esyalar[i]; });
    const liste = sira || oyun.oyuncular.map(p => p.no);
    const siradaki = d.faz === 'secim' ? d.sira[d.siraIdx] : -1;
    $('siraPanel').innerHTML = `<div class="spBaslik">${sira ? '📋 Seçim sırası' : '🎲 Zarlar'}</div>` + liste.map(no => {
      const zarlar = d.asamalar.map(a => a[no]).filter(v => v !== undefined);
      const bekliyor = d.faz === 'zar' && d.bekleyen.includes(no);
      const ucar = Masa.ucuyor(no); if (ucar) zarlar.pop();
      const zarHtml = zarlar.map((v, k) => `<span class="mzar${k < zarlar.length - 1 || ucar ? ' eski' : ''}">${zarYuz(v)}</span>`).join('') + (ucar ? '<span class="mzar bos don">🎲</span>' : '') || (bekliyor ? '<span class="mzar bos">…</span>' : '');
      const al = aldigi[no] ? E.al(aldigi[no]) : null, kor = korMu();
      const kusam = d.kusam[no] || {};
      const ust = kor ? (Object.keys(kusam).length ? `🎁×${Object.keys(kusam).length}` : '') : E.YUVALAR.map(y => kusam[y] ? `<span data-ipucu="${kacis(esyaIpucu(E.al(kusam[y])))}">${E.al(kusam[y]).emoji}</span>` : '').join('');
      const dusunuyor = (d.kararlar?.[no] || []).length && !oyun.giyinecek?.has(no);
      return `<div class="spSatir${no === siradaki ? ' siradaki' : ''}${no === bn ? ' ben' : ''}" style="--r:${renkCss(no)}">
        <span class="spNo">${siraNo[no] || ''}</span><div class="spOrta"><div class="spAd">${kacis(tAd(no))}${no === bn ? ' ⭐' : ''}${d.joker?.[no] ? ' ' + '🃏'.repeat(d.joker[no]) : ''}${bekliyor ? ' <i>atıyor…</i>' : ''}</div>
        <div class="spAlt">${al ? `<b>${kor ? '🎁 ' + yildizHtml(al.p) : al.emoji + ' ' + kacis(al.ad)}</b>${dusunuyor ? ' <i class="dus">🤔 giysin mi?</i>' : ''}` : no === siradaki ? '<b class="dusun">seçiyor…</b>' : `<span class="ust">${ust}</span>`}</div></div><div class="spZar">${zarHtml}</div></div>`;
    }).join('');
  }
  function kusamimCiz() {
    const no = benimNo(); if (no < 0 || !oyun?.d) { $('kusamim').innerHTML = ''; return; }
    const k = oyun.giyinecek?.has(no) ? (oyun.oncekiKusam || {}) : (oyun.d.kusam[no] || {});
    oyun.oncekiKusam = k;
    if (korMu()) {
      const ids = Object.values(k);
      $('kusamim').innerHTML = (ids.length ? ids.map(id => `<div class="yuvaKutu"><b>🎁</b>${yildizHtml(E.al(id).p)}</div>`).join('') : '<div class="yuvaKutu bos"><b>🎰</b>Henüz eşyan yok</div>') + '<div class="statYazi">🎰 Kör seçim: ne aldığın arenada belli olacak</div>';
      return;
    }
    const st = E.statlar(k);
    requestAnimationFrame(() => { const h = $('kusamim').offsetHeight; if (h) document.documentElement.style.setProperty('--altPay', (h + 14) + 'px'); });
    const setYazi = (st.setler || []).map(x => `${x.emoji} ${x.ad} seti: ${x.yazi}`).join('\n');
    $('kusamim').innerHTML = E.YUVALAR.map(y => { const x = E.al(k[y]); return `<div class="yuvaKutu${x ? '' : ' bos'}"${x ? ` data-ipucu="${kacis(esyaIpucu(x))}"` : ''}><b>${x ? x.emoji : E.YUVA_EMOJI[y]}</b>${x ? kacis(x.ad) : E.YUVA_AD[y] + ' boş'}</div>`; }).join('')
      + `<div class="statYazi" data-ipucu="${kacis(`<b>📊 Toplam gücün</b>\n❤️ ${st.canMax} can (donla ${Math.round(E.CAN_TEMEL * E.CAN_CARPAN)})\n🪨 %${Math.round(st.zirh * 100)} zırh: gelen hasarı azaltır\n💨 ${st.hiz >= 0 ? '+' : ''}${Math.round(st.hiz * 100)}% hız\n${st.silah.emoji} ${kacis(st.silah.ad)}: ${st.silah.hasar} hasar\n🛡️ Blok %${Math.round(st.blok * 100)}${st.kalkan ? '' : ' (kalkansız, kollarla)'}${setYazi ? '\n🧩 ' + setYazi : ''}`)}">${(st.setler || []).map(x => x.emoji).join('')}❤️ ${st.canMax} · 🪨 %${Math.round(st.zirh * 100)} · 💨 ${st.hiz >= 0 ? '+' : ''}${Math.round(st.hiz * 100)}% · ${st.silah.emoji} ${st.silah.hasar}</div>`;
  }
  function ozellikYazi(x) {
    const p = [];
    if (x.yuva === 'silah') { p.push(`💥 Hasar ${x.hasar}`); p.push(x.tur === 'atis' ? `🎯 Uzaktan ${x.menzil} m` : `📏 Yakın ${x.menzil} m`); p.push(`⏱️ ${x.bekleme} sn`); }
    if (x.yuva === 'kalkan') p.push(`🛡️ Blok %${Math.round(x.blok * 100)}${x.yansit ? ' · ↩️ mermiyi geri yollar' : ''}`);
    if (x.can) p.push(`❤️ +${Math.round(x.can * E.CAN_CARPAN)} can`);
    if (x.zirh) p.push(`🪨 %${Math.round(x.zirh * 100)} zırh`);
    if (x.hiz) p.push(`${x.hiz > 0 ? '💨 +' : '🐌 -'}${Math.round(Math.abs(x.hiz) * 100)}% hız`);
    if (x.geritep) p.push(`😵 %${Math.round(x.geritep * 100)} ihtimalle geri teper, kendine vurursun`);
    if (x.ozel) p.push('✨ ' + x.ozelYazi);
    if (setAcikMi()) E.setleriBul(x.id).forEach(st => p.push(`🧩 ${st.emoji} ${st.ad} seti: ${E.SET_PARCA} parça = ${st.yazi}`));
    return p;
  }
  const korMu = () => !!oyun?.ayar?.oz?.kor && oyun.faz === 'draft';
  const yildizYaz = p => { const n = Math.max(1, Math.round(p / 2)); return '★'.repeat(n) + '☆'.repeat(5 - n); };
  // Ekrandaki yıldızlar: boş olanlar soluk, bir bakışta sayılsın
  const yildizHtml = p => { const n = Math.max(1, Math.round(p / 2)); return `<span class="yildizlar">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`; };
  const setAcikMi = () => (oyun ? !!oyun.ayar?.oz?.set : !!lobi.ayar.oz?.set);
  // Seçilen / üstüne gelinen eşyanın bilgisi
  function bilgiCiz() {
    const d = oyun?.d, i = oyun?.secili ?? -1, b = $('esyaBilgi');
    if (!d || i < 0 || d.alinan[i] !== undefined || !oyun.esyaCikti) { b.classList.add('gizli'); return; }
    const x = E.al(d.esyalar[i]), kusam = d.kusam[benimNo()] || {}, eski = kusam[x.yuva] ? E.al(kusam[x.yuva]) : null;
    const benim = d.faz === 'secim' && d.sira[d.siraIdx] === benimNo();
    if (korMu()) {
      b.className = '';
      b.innerHTML = `<div class="ebUst"><span class="ebEmo">🎁</span><div><div class="ebAd">Gizli eşya</div><div class="ebYuva">${yildizHtml(x.p)}</div></div></div>
        <ul><li>🎰 Kör seçim: ne olduğu arenada belli olacak</li><li>Sadece yıldızı görünüyor</li></ul>${benim ? '<button id="ebAlBtn" class="ana">✅ Bunu al</button>' : ''}`;
      if (benim) $('ebAlBtn').onclick = () => esyaSec(i);
      return;
    }
    b.className = 'p' + x.p;
    b.innerHTML = `<div class="ebUst"><span class="ebEmo">${x.emoji}</span><div><div class="ebAd">${kacis(x.ad)}</div><div class="ebYuva">${E.YUVA_EMOJI[x.yuva]} ${E.YUVA_AD[x.yuva]} · ${yildizHtml(x.p)}</div></div></div>
      <ul>${ozellikYazi(x).map(s => `<li>${s}</li>`).join('')}</ul>
      ${eski ? `<div class="ebEski">Yerine gidecek: ${eski.emoji} ${kacis(eski.ad)}</div>` : ''}
      ${setAcikMi() ? E.setDurum({ ...kusam, [x.yuva]: x.id }).filter(d => E.setleriBul(x.id).includes(d.s)).map(d => `<div class="ebEski setYazi">🧩 Alırsan ${d.s.emoji} ${d.s.ad} seti: ${d.n}/${E.SET_PARCA}${d.n >= E.SET_PARCA ? ' ✅ ' + d.s.yazi : ''}</div>`).join('') : ''}
      ${benim ? '<button id="ebAlBtn" class="ana">✅ Bunu al</button>' : ''}`;
    if (benim) $('ebAlBtn').onclick = () => esyaSec(i);
  }
  function esyaSec(i) {
    const d = oyun?.d; if (!d) return;
    if (d.faz !== 'secim' || d.sira[d.siraIdx] !== benimNo() || d.alinan[i] !== undefined) return;
    eve({ tip: 'sec', i });
  }
  function sureCiz() {
    const d = oyun?.d; if (!d) return;
    const kalan = Math.max(0, d.sure - (performance.now() - d.alindi) / 1000);
    const top = d.sureTop || 0;
    $('draftSureDolu').style.width = top ? (kalan / top * 100) + '%' : '0%';
    const benimIs = (d.faz === 'secim' && d.sira[d.siraIdx] === benimNo()) || (d.faz === 'zar' && d.bekleyen.includes(benimNo())) || (d.faz === 'kararBekle' && (d.kararlar?.[benimNo()] || []).length);
    if (benimIs && kalan < 3.5 && Math.ceil(kalan) !== oyun.sonTik) { oyun.sonTik = Math.ceil(kalan); Ses.tik(); }
    $('draftSureYazi').textContent = top ? Math.ceil(kalan) + ' sn' : '';
  }

  // ---------- Masa kamerası (fareyle döndür) + imleçler + tıklama ----------
  const kanvas = $('sahne');
  const surukle = { basili: false, x: 0, y: 0, oynadi: false, id: null };
  let sonImlec = 0;
  kanvas.addEventListener('pointerdown', e => {
    if (!oyun || (oyun.faz !== 'draft' && oyun.faz !== 'bitti')) return;
    Object.assign(surukle, { basili: true, x: e.clientX, y: e.clientY, oynadi: false, id: e.pointerId });
  });
  kanvas.addEventListener('pointermove', e => {
    if (!oyun || (oyun.faz !== 'draft' && oyun.faz !== 'bitti')) return;
    if (surukle.basili && e.pointerId === surukle.id) {
      const dx = e.clientX - surukle.x, dy = e.clientY - surukle.y;
      if (!surukle.oynadi && Math.hypot(dx, dy) > 6) surukle.oynadi = true;
      if (surukle.oynadi) {
        const y = Sahne.yorungeAl();
        Sahne.yorunge({ yaw: y.yaw - dx * 0.007, pitch: Math.max(0.08, Math.min(1.35, y.pitch + dy * 0.005)) }); oyun.kamElle = true;
        surukle.x = e.clientX; surukle.y = e.clientY;
      }
      return;
    }
    if (oyun.faz !== 'draft' || e.pointerType === 'touch') return;
    const i = oyun.esyaCikti ? Masa.esyaBul(e.clientX, e.clientY) : -1;
    if (i !== oyun.uzerinde) { oyun.uzerinde = i; Masa.vurgula(i); if (i >= 0) { oyun.secili = i; bilgiCiz(); } kanvas.style.cursor = i >= 0 ? 'pointer' : 'grab'; }
    imlecYolla(e.clientX, e.clientY);
  });
  addEventListener('pointerup', e => {
    if (!surukle.basili || e.pointerId !== surukle.id) return;
    surukle.basili = false;
    if (surukle.oynadi || !oyun || oyun.faz !== 'draft') return;
    // tıklama (sürükleme değil)
    imlecYolla(e.clientX, e.clientY);
    const i = oyun.esyaCikti ? Masa.esyaBul(e.clientX, e.clientY) : -1;
    if (i < 0) return;
    oyun.secili = i; Masa.vurgula(i); bilgiCiz();
    const d = oyun.d;
    if (e.pointerType !== 'touch' && d.faz === 'secim' && d.sira[d.siraIdx] === benimNo()) esyaSec(i);   // telefonda önce bilgi, sonra "Bunu al"
  });
  kanvas.addEventListener('wheel', e => {
    if (!oyun || (oyun.faz !== 'draft' && oyun.faz !== 'bitti')) return;
    e.preventDefault();
    const y = Sahne.yorungeAl();
    Sahne.yorunge({ mesafe: Math.max(3.5, Math.min(22, y.mesafe * (e.deltaY > 0 ? 1.1 : 0.9))) }); oyun.kamElle = true;
  }, { passive: false });
  function imlecYolla(cx, cy) {
    const simdi = performance.now();
    if (simdi - sonImlec < 80) return;
    const n = Masa.masadaNokta(cx, cy); if (!n) return;
    sonImlec = simdi;
    eve({ tip: 'im', x: +n.x.toFixed(2), z: +n.z.toFixed(2) });
  }
  const IMLEC_SVG = r => `<svg viewBox="0 0 24 24"><path d="M3 2 L3 20 L8 15 L12 23 L15 21.5 L11 14 L18 14 Z" fill="${r}" stroke="#000" stroke-width="1.5"/></svg>`;
  function imlecGeldi(l) {
    if (oyun.faz !== 'draft') return;      // geç gelen imleç haberi arenada iz bırakmasın
    l.forEach(([no, x, z]) => {
      if (no === benimNo()) return;
      let c = oyun.imlec.get(no);
      if (!c) {
        const el = document.createElement('div'); el.className = 'imlec'; el.style.opacity = 0;
        el.innerHTML = IMLEC_SVG(renkCss(no)) + `<span style="--r:${renkCss(no)}">${kacis(oyuncu(no).ad)}</span>`;
        $('imlecler').appendChild(el); c = { el, x, z, hx: x, hz: z, t: 0 }; oyun.imlec.set(no, c);
      }
      c.hx = x; c.hz = z; c.t = performance.now();
    });
  }
  // Üstte: sıradaki oyuncu hangi eşyaya bakıyor
  function seciyorCiz(simdi) {
    const d = oyun.d, el = $('seciyorYazi');
    const s = d && d.faz === 'secim' && d.sira ? d.sira[d.siraIdx] : -1;
    let yazi = '';
    if (s >= 0 && oyun.esyaCikti) {
      const bn = benimNo(), ad = s === bn ? 'Sen' : kacis(oyuncu(s).ad);
      let i = -1;
      if (s === bn) i = oyun.uzerinde ?? -1;
      else {
        const c = oyun.imlec.get(s);
        if (c && simdi - c.t < 2500) {
          let en = 0.75;
          d.esyalar.forEach((id, j) => { if (d.alinan[j] !== undefined) return; const y = Motor.esyaYeri(j, d.esyalar.length), u = Math.hypot(y.x - c.x, y.z - c.z); if (u < en) { en = u; i = j; } });
        }
      }
      const x = i >= 0 && d.alinan[i] === undefined ? E.al(d.esyalar[i]) : null;
      yazi = `<span style="--r:${renkCss(s)}">🎯 <b>${ad}</b> ${s === bn ? 'seçiyorsun' : 'seçiyor'}` + (x ? ` · 👀 <span class="esyaAd">${korMu() ? '🎁 ' + yildizHtml(x.p) : x.emoji + ' ' + kacis(x.ad) + ' <small>★' + x.p + '</small>'}</span> ${s === bn ? 'eşyasına bakıyorsun' : 'eşyasına bakıyor'}` : ' <small>…düşünüyor</small>') + '</span>';
      el.style.setProperty('--r', renkCss(s));
    }
    if (el.dataset.y !== yazi) { el.dataset.y = yazi; el.innerHTML = yazi; el.classList.toggle('gizli', !yazi); }
  }
  function imlecleriCiz(dt, simdi) {
    oyun.imlec.forEach(c => {
      c.x += (c.hx - c.x) * Math.min(1, dt * 12); c.z += (c.hz - c.z) * Math.min(1, dt * 12);
      const p = Masa.ekranda(c.x, c.z);
      c.el.style.transform = `translate(${p.x - 3}px, ${p.y - 3}px)`;
      c.el.style.opacity = !p.onde ? 0 : simdi - c.t > 2500 ? 0.25 : 1;
    });
  }

  // ================= ARENA (karakterin arkasından 3D) =================
  let ben = null;
  const tuslar = new Set();
  let sol = false, sag = false, tekVur = false;
  const joy = { aktif: false, id: null, x: 0, y: 0 }, dokunVur = { basili: false }, dokunKalkan = { basili: false }, bakis = { id: null, x: 0, y: 0 };
  function arenaKur(m) {
    $('kararKutu').classList.add('gizli'); $('kararKutu').dataset.id = '';
    { const k = oyun.sonKarar, bk = m.oyuncular[benimNo()]?.kusam; if (k && bk && k.giy !== (bk[E.al(k.id).yuva] === k.id)) setTimeout(() => akis('⏱️ Karar süresi dolmuştu: iyi olan eşya giyildi'), 300); oyun.sonKarar = null; }
    // dokunmatik/fare durumları sıfırlansın (önceki turdan takılı kalmasın)
    Sahne.perde(true); Dovus.savasTemizle();
    Object.assign(joy, { aktif: false, id: null, x: 0, y: 0 }); topuz.style.transform = ''; bakis.id = null;
    dokunVur.basili = dokunKalkan.basili = false; $('vurBtn').classList.remove('basili'); $('kalkanBtn').classList.remove('basili');
    sol = sag = tekVur = false; fare.basili = false; tuslar.clear();
    oyun.faz = 'arena'; oyun.arena = { R: m.R, zr: m.R, f: 'geri', s: 3, sutunlar: m.sutunlar, sonSayi: -1, tuzak: m.tuzak || null, tz: 0, gece: !!m.gece, duello: !!m.duello, du: null, sonDuSayi: -1,
      boss: m.boss ? { x: 0, z: 0, yon: 0, hx: 0, hz: 0, hyon: 0, can: 1, canMax: 1, durum: 0, sure: 0, kacti: false } : null };
    oyun.sk = null;
    oyun.turBasi = oyun.puan.slice();
    $('oyPanel').classList.add('gizli');
    Masa.temizle();
    Sahne.arenaKur(m.R, m.sutunlar);
    oyun.imlec.forEach(c => c.el.remove()); oyun.imlec.clear();
    oyun.d = null; oyun.turAnahtar = null;
    m.oyuncular.forEach(p => {
      const v = oyun.k.get(p.no);
      Object.assign(v, { x: p.x, z: p.z, hx: p.x, hz: p.z, yon: p.yon, hyon: p.yon, can: p.can, canMax: p.canMax, bayrak: 0, kusam: p.kusam, olu: false, olGec: 0, trib: false, sapkaUctu: false, st: E.statlar(p.kusam) });
      Insan.giydir(v.h, p.kusam);
      v.h.position.set(p.x, 0, p.z); v.h.rotation.y = p.yon;
      Sahne.etiketCiz(v.et, p.can, p.canMax, false); v.et.scale.set(1.5, 0.469, 1); v.et.position.y = 2.2;
      v.et.visible = p.no !== benimNo();
    });
    const bn = benimNo();
    if (bn >= 0) { const p = m.oyuncular[bn]; ben = { x: p.x, z: p.z, yon: p.yon, vx: 0, vz: 0, st: E.statlar(p.kusam), cd: 0, olu: false, sonYolla: 0 }; oyun.yaw = p.yon; }
    else { ben = null; oyun.yaw = 0; }
    oyun.pitch = -0.08; oyun.izle = -1;
    kameraArena(0);
    ekranGoster('hud'); mikCiz();
    $('izleYazi').classList.add('gizli'); document.body.classList.remove('izliyor');
    $('akis').innerHTML = '';
    puanTabloCiz(); ipucuCiz();
    buyukYazi('HAZIR OL!', ben ? `${ben.st.silah.emoji} ${ben.st.silah.ad} · ❤️ ${ben.st.canMax}${(ben.st.setler || []).map(x => ' · ' + x.emoji + ' ' + x.ad + ' seti').join('')}` : '', 1200);
    Sahne.gece(!!m.gece);
    Dovus.arenaBasla(m.R, m.sutunlar, oyun.k.get(bn)?.h); oyun.k.forEach(v => Dovus.kisiHazirla(v.h));
    Dovus.ekstraKur(m.tuzak, m.R);
    if (ben) Dovus.girisKamera(ben); Ses.kapi(); Ses.ortam(0.8);
    setTimeout(() => Sahne.perde(false), 90);
    if (m.gece) setTimeout(() => { if (oyun?.faz === 'arena') akis('🌙 Gece arenası: meşalelerin ve fenerlerin ışığında dövüş!'); }, 900);
    if (m.duello) setTimeout(() => { if (oyun?.faz === 'arena') akis('⚔️ Düello turnuvası: ikişer ikişer dövüşülür, kazanan üst tura çıkar. Sıran gelmeyen tribünden izler.'); }, 900);
    if (m.tuzak) { const [b, a] = TUZAK_AD[m.tuzak.tur]; setTimeout(() => { if (oyun?.faz === 'arena') { buyukYazi(b, a, 1600); akis(`${b} ${a}`); } }, 1400); }
    if (takimli() && bn >= 0) akis(`🤝 Takımın: ${TAKIM[takimOf(bn)]} ${TAKIM_AD[takimOf(bn)]}. Takım arkadaşına vurulmaz.`);
    cosku(1.5);
  }
  const cosku = k => { Sahne.cosku(k); Ses.cosku(k); };
  // ---------- Düello: tribündeki yerler ve seyircinin serbest kamerası ----------
  function tribunYeri(no) {
    const R = oyun.arena?.R || 16, n = oyun.oyuncular.length, a = no / n * Math.PI * 2 + 0.35, r = R + 2.2;
    return { x: Math.sin(a) * r, y: 3.35, z: Math.cos(a) * r, yon: a + Math.PI };
  }
  function serbestKamera(dt) {
    const A = oyun.arena;
    if (!oyun.sk) { const t = tribunYeri(benimNo()); oyun.sk = { x: t.x * 0.85, y: 6, z: t.z * 0.85 }; oyun.yaw = Math.atan2(-t.x, -t.z); oyun.pitch = -0.35; }
    const sk = oyun.sk, yaw = oyun.yaw, pitch = oyun.pitch;
    let ileri = 0, yan = 0, dik = 0;
    if (tuslar.has('KeyW') || tuslar.has('ArrowUp')) ileri += 1;
    if (tuslar.has('KeyS') || tuslar.has('ArrowDown')) ileri -= 1;
    if (tuslar.has('KeyD') || tuslar.has('ArrowRight')) yan += 1;
    if (tuslar.has('KeyA') || tuslar.has('ArrowLeft')) yan -= 1;
    if (tuslar.has('Space')) dik += 1;
    if (tuslar.has('KeyC') || tuslar.has('ControlLeft')) dik -= 1;
    if (joy.aktif) { ileri = -joy.y; yan = joy.x; }
    const h = 11 * dt;
    sk.x += (Math.sin(yaw) * ileri - Math.cos(yaw) * yan) * h; sk.z += (Math.cos(yaw) * ileri + Math.sin(yaw) * yan) * h;
    sk.y = Math.max(1.2, Math.min(30, sk.y + dik * h));
    const r = Math.hypot(sk.x, sk.z), sinir = A.R + 14; if (r > sinir) { sk.x *= sinir / r; sk.z *= sinir / r; }
    const cp = Math.cos(pitch), d = { x: Math.sin(yaw) * cp, y: Math.sin(pitch), z: Math.cos(yaw) * cp };
    Sahne.elle(new THREE.Vector3(sk.x, sk.y, sk.z), new THREE.Vector3(sk.x + d.x * 10, sk.y + d.y * 10, sk.z + d.z * 10));
    // 🍅 Seyirci karışabilir: baktığın yere domates at
    const karis = !!oyun.ayar.oz?.duelloKaris && ben.trib;
    if (karis && (sol || tekVur || dokunVur.basili) && performance.now() > (oyun.domatesT || 0) && d.y < -0.02) {
      const t = -sk.y / d.y, x = sk.x + d.x * t, z = sk.z + d.z * t;
      if (Math.hypot(x, z) < A.R) { eve({ tip: 'domates', x: +x.toFixed(2), z: +z.toFixed(2), ax: +sk.x.toFixed(2), az: +sk.z.toFixed(2) }); oyun.domatesT = performance.now() + 2000; Ses.atis('domates'); }
    }
    tekVur = false;
    const bekle = Math.max(0, Math.ceil(((oyun.domatesT || 0) - performance.now()) / 1000));
    $('izleYazi').innerHTML = `👀 ${ben.trib ? 'Tribündesin' : 'Yere serildin'} · ${dokun ? 'Sol çubuk: uç · Kaydır: bak' : 'WASD + fare: serbest kamera · Boşluk: yukarı · C: aşağı'}${karis ? ` · 🍅 ${dokun ? '⚔️' : 'Sol tık'}: domates at${bekle ? ` (${bekle})` : ''}` : ''}`;
    $('izleYazi').classList.remove('gizli');
  }
  // ---------- Ekstra özellikler: tuzak, ödül sandığı, meteor, seyirci oyu ----------
  const TUZAK_AD = { bicak: ['🔪 DÖNEN BIÇAKLAR!', 'Ortadaki bıçaklara yakalanma'], ates: ['🔥 ATEŞ FIŞKIRANLAR!', 'Turuncu yanan yerlerden kaç'], buz: ['🧊 BUZLU ARENA!', 'Zemin kaygan, kayarak yürürsün'] };
  const OY_AD = { meteor: '☄️ Meteor yağmuru', iksir: '❤️ Can iksiri yağmuru', yavas: '🐌 Herkes yavaşlasın', mana: '🔮 Herkese güçlü vuruş' };
  function oyBasla(sec, sure) {
    oyun.oy = { sec, bitis: performance.now() + sure * 1000, verdim: -1 };
    const bn = benimNo(), oylayabilir = bn >= 0 && oyun.k.get(bn)?.olu;
    if (!oylayabilir) { akis('👥 Seyirciler (ölenler) oyluyor: ' + sec.map(k => OY_AD[k]).join(' · ')); return; }
    oyPanelAc();
  }
  function oyPanelAc() {
    const sec = oyun?.oy?.sec; if (!sec) return;
    $('oyDugmeler').innerHTML = sec.map((k, i) => `<button data-i="${i}">${OY_AD[k]}<i>0 oy</i></button>`).join('');
    $('oyDugmeler').querySelectorAll('button').forEach(b => b.onclick = () => {
      const i = +b.dataset.i; oyun.oy && (oyun.oy.verdim = i);
      $('oyDugmeler').querySelectorAll('button').forEach(x => x.classList.toggle('secili', x === b));
      eve({ tip: 'oy', i });
    });
    $('oyPanel').classList.remove('gizli');
    if (document.pointerLockElement) document.exitPointerLock();
    Ses.sira();
  }
  function oySay(say) { $('oyDugmeler').querySelectorAll('button').forEach((b, i) => { const x = b.querySelector('i'); if (x) x.textContent = `${say[i] || 0} oy`; }); }

  // ---------- Yerdeki silah / kalkanlar ----------
  function yerdeAnim(dt, simdi) {
    if (oyun.oy) { const k = Math.max(0, Math.ceil((oyun.oy.bitis - simdi) / 1000)); $('oySure').textContent = `⏱️ ${k} sn · Ölenler oylar, en çok oy alan olur`; }
    // Yakında alınabilecek eşya varsa yaz / düğme göster
    let yazi = '';
    if (ben && !ben.olu && oyun.arena?.f === 'savas') {
      let en = null, enD = Motor.TAKAS_MESAFE;
      Dovus.yerde.forEach(g => { const d = Math.hypot(g.x - ben.x, g.z - ben.z); if (d < enD) { enD = d; en = g; } });
      if (en) {
        const x = E.al(en.esya), eskiId = oyun.k.get(benimNo())?.kusam?.[x.yuva], eski = E.al(eskiId);
        const ok = x.p > (eski ? eski.p : 0) ? ' 👍' : x.p < (eski ? eski.p : 0) ? ' 👎' : '';
        yazi = `${dokun ? '' : '<kbd>E</kbd> '}${x.emoji} ${kacis(x.ad)} <i>★${x.p}</i> al${ok}` + (eski ? `<small>Elindeki ${eski.emoji} ${kacis(eski.ad)} ★${eski.p} yere düşer</small>` : '');
      }
    }
    const el = $('alYazi');
    if (el.dataset.y !== yazi) { el.dataset.y = yazi; el.innerHTML = yazi; el.classList.toggle('gizli', !yazi); $('alBtn').classList.toggle('gizli', !yazi || !dokun); }
  }
  function yerdenAlIstek() { if (oyun?.faz === 'arena' && ben && !ben.olu && $('alYazi').dataset.y) eve({ tip: 'al' }); }
  $('alBtn').addEventListener('touchstart', e => { e.preventDefault(); yerdenAlIstek(); }, { passive: false });
  $('alBtn').addEventListener('click', yerdenAlIstek);

  function snapGeldi(m) {
    const A = oyun.arena; if (!A) return;
    A.f = m.f; A.s = m.s; A.zr = m.zr;
    if (m.f === 'geri') { const n = Math.ceil(m.s); if (n !== A.sonSayi && n > 0 && n <= 3) { A.sonSayi = n; buyukYazi(String(n), '', 800); Ses.tik(); } }
    m.p.forEach(([no, x, z, yon, can, b]) => {
      const v = oyun.k.get(no); if (!v) return;
      v.hx = x; v.hz = z; v.hyon = yon; v.can = can; v.bayrak = b;
      v.trib = !!(b & 64);
      if (b & 16 && !v.trib) v.olu = true; else if (!(b & 16)) v.olu = false;
      if (no === benimNo() && ben) { ben.trib = v.trib; if (v.trib) ben.olu = true; }
    });
    Sahne.mermileriCiz(m.m);
    if (m.g) Sahne.gucleriCiz(m.g);
    if (m.y) Dovus.yerdeCiz(m.y, oyun.k);
    if (m.sd !== undefined) Dovus.sandikCiz(m.sd);
    if (m.du) A.du = m.du;
    if (m.mt) Dovus.meteorCiz(m.mt);
    A.tz = m.f === 'savas' ? m.s : 0;
    Sahne.alanGuncelle(m.zr);
    if (m.o) { olayL = m.o; m.o.forEach((o, i) => { olayI = i; olay(o); }); olayL = []; }
  }
  // Vuruşun nereden geldiğini aynı andaki olaylardan bulur: mermi mi, kimin silahı, hangi yön?
  let olayL = [], olayI = 0;
  function vurusBilgi(no, v) {
    const p = v.h.position, L = olayL, i = olayI; let sal = null, mermi = null, yon = null, itme = 2;
    for (let j = i + 1; j < Math.min(L.length, i + 4); j++) if (L[j][0] === 'mp' && Math.hypot(L[j][1] - p.x, L[j][2] - p.z) < 1.6) { mermi = L[j][3]; break; }
    if (L[i - 1]?.[0] === 'geritep' || L[i - 2]?.[0] === 'geritep') mermi = 'lastik';
    if (L[i - 1]?.[0] === 'it' && L[i - 1][1] === no) { const [, , x, z] = L[i - 1], u = Math.hypot(x, z); if (u > 0.01) { yon = { x: x / u, z: z / u }; itme = u; } }
    if (!mermi) for (let j = i - 1; j >= 0; j--) if (L[j][0] === 'sv' && L[j][1] !== no) { const q = oyun.k.get(L[j][1]), s = q?.st?.silah; if (s && s.tur !== 'atis' && Math.hypot(q.h.position.x - p.x, q.h.position.z - p.z) < s.menzil + 2.2) { sal = q; sal.no = L[j][1]; itme = Math.max(itme, s.itme || 2); break; } }
    if (!yon && sal) { const x = p.x - sal.h.position.x, z = p.z - sal.h.position.z, u = Math.hypot(x, z) || 1; yon = { x: x / u, z: z / u }; }
    if (!yon && mermi) { const m = L.slice(i + 1).find(o => o[0] === 'mp'), x = p.x - (m?.[1] ?? 0), z = p.z - (m?.[2] ?? 0), u = Math.hypot(x, z) || 1; yon = { x: x / u, z: z / u }; }
    if (!yon) { const u = Math.hypot(p.x, p.z) || 1; yon = { x: p.x / u, z: p.z / u }; }
    return { sal, mermi, yon, itme };
  }
  const yerY = p => ({ x: p.x, y: p.y + 1.2, z: p.z });
  function olay(o) {
    const bn = benimNo();
    switch (o[0]) {
      case 'basla': buyukYazi('SAVAŞ!', oyun.arena?.boss ? 'Hep birlikte ejderhaya saldırın!' : oyun.arena?.duello ? 'Düello kazananı +1, turnuva şampiyonu +2' : 'Son kalan +2, her yere seriş +1', 1300); Ses.gong(); cosku(2); break;
      case 'sv': {
        const v = oyun.k.get(o[1]); if (!v) break;
        if (o[1] !== bn) Insan.saldir(v.h);
        const s = v.st?.silah;
        if (s?.tur === 'atis') Dovus.atis(v, s.mermi, o[1] !== bn); else Ses.savur(s && s.hasar > 20, yerY(v.h.position));
        break;
      }
      case 'hit': {
        const [, no, dmg, blk, mana] = o, v = oyun.k.get(no); if (!v) break;
        const b = vurusBilgi(no, v); v.sonDarbe = { ...b, mana, t: performance.now() };
        Dovus.vurus({ v, dmg, blk, mana, ...b, gec: b.mermi ? 0 : b.sal ? 0.10 : 0, benMi: no === bn, benVurdum: b.sal?.no === bn, renk: blk ? '#c8d4e0' : mana ? '#d9a0ff' : no === bn ? '#ff6a50' : '#fff4e0' });
        if (no === bn) { $('hasarFlas').classList.remove('goster'); void $('hasarFlas').offsetWidth; $('hasarFlas').classList.add('goster'); }
        break;
      }
      case 'it': if (o[1] === bn && ben) { ben.vx += o[2]; ben.vz += o[3]; } break;
      case 'ol': {
        const [, no, katil] = o, v = oyun.k.get(no); if (!v) break;
        v.olu = true;
        { const s = v.sonDarbe, b = s && performance.now() - s.t < 400 ? s : vurusBilgi(no, v); Dovus.devrilme({ v, yon: b.yon, itme: b.itme, mana: b.mana, gec: 0.11 }); if (no === bn) Dovus.sonra(0.3, () => Dovus.yenilgiKamera(v.h)); }
        Ses.olum(); cosku(2.5);
        if (katil >= 0) { if (takimli()) oyun.puan.forEach((_, n) => { if (takimOf(n) === takimOf(katil)) oyun.puan[n]++; }); else oyun.puan[katil]++; akis(`⚔️ <b style="color:${renkCss(katil)}">${kacis(oyuncu(katil).ad)}</b> → <b style="color:${renkCss(no)}">${kacis(oyuncu(no).ad)}</b> yere serildi! (+1)`, katil === bn ? 'iyi' : no === bn ? 'kotu' : ''); }
        else akis(`💀 <b style="color:${renkCss(no)}">${kacis(oyuncu(no).ad)}</b> ${oyun.arena?.boss ? 'ejderhaya yenildi' : 'yandı'}`, no === bn ? 'kotu' : '');
        if (no === bn && oyun.oy) setTimeout(() => { if (oyun?.oy) oyPanelAc(); }, 1200);
        if (no === bn) { if (ben) ben.olu = true; buyukYazi('YERE SERİLDİN!', katil >= 0 ? `${oyuncu(katil).ad} seni devirdi` : oyun.arena?.boss ? 'Ejderha seni yaktı' : 'Yandın', 2000); document.body.classList.add('izliyor'); oyun.izle = katil >= 0 ? katil : -1; }
        if (katil === bn && katil >= 0) buyukYazi('+1 PUAN!', `${oyuncu(no).ad} yere serildi`, 1200);
        if (no === oyun.izle) setTimeout(() => sonrakiniIzle(), 1500);
        puanTabloCiz();
        break;
      }
      case 'al': {
        const [, no, tur] = o, v = oyun.k.get(no);
        const AD = { mana: '🔮 Mana', hiz: '🧪 Hız iksiri', can: '❤️ Can iksiri', koruma: '🫧 Koruma balonu' };
        if (v) { const p = v.h.position; Efekt.parilti(p.x, 0.9, p.z, Sahne.GUC_RENK[tur], 34, { yay: 0.6, hiz: 0.8, yuk: 1.8 }); Efekt.cakma(p.x, 1.2, p.z, Sahne.GUC_RENK[tur], 26, 0.5, 7); }
        if (no === bn) { Ses.guc(tur); buyukYazi(AD[tur] + '!', { mana: '8 saniye güçlü vuruş', hiz: '6 saniye hızlı koşu', can: '+60 can', koruma: '6 saniye yarım hasar' }[tur], 1100); }
        else akis(`${AD[tur]}: ${kacis(oyuncu(no).ad)} aldı`);
        if (tur === 'can' && v) Sahne.sayiGoster(v.h.position.x, 2.1, v.h.position.z, '+60', '#7aee5a', 0.6);
        break;
      }
      case 'dm': {
        const [, a, b, turNo, ax, az, bx, bz, geri] = o;
        [[a, ax, az, 0], [b, bx, bz, Math.PI]].forEach(([no, x, z, y]) => {
          const v = oyun.k.get(no); if (!v) return;
          Object.assign(v, { x, z, hx: x, hz: z, yon: y, hyon: y, olu: false, olGec: 0, trib: false }); Sahne.sinema = null;
          if (no === bn && ben) { Object.assign(ben, { x, z, yon: y, vx: 0, vz: 0, mvx: 0, mvz: 0, olu: false, trib: false, cd: 0, st: E.statlar(v.kusam) }); oyun.yaw = y; oyun.pitch = -0.08; oyun.sk = null; document.body.classList.remove('izliyor'); }
        });
        buyukYazi(`⚔️ ${tAd(a)} 🆚 ${tAd(b)}`, `${turNo}. tur${a === bn || b === bn ? ' · SIRA SENDE!' : ''}`, 1700);
        Ses.gong();
        break;
      }
      case 'dk': {
        const [, w, l] = o;
        if (w >= 0) { buyukYazi(`🏆 ${oyuncu(w).ad} kazandı!`, `${oyuncu(l).ad} elendi`, 1600); akis(`⚔️ <b style="color:${renkCss(w)}">${kacis(oyuncu(w).ad)}</b> düelloyu kazandı, <b style="color:${renkCss(l)}">${kacis(oyuncu(l).ad)}</b> elendi`, w === bn ? 'iyi' : l === bn ? 'kotu' : ''); }
        else akis('⚔️ İki düellocu da yere serildi!');
        (w === bn ? Ses.kazandi : Ses.alkis)();
        break;
      }
      case 'dbay': akis(`🎟️ <b style="color:${renkCss(o[1])}">${kacis(oyuncu(o[1]).ad)}</b> rakipsiz kaldı, üst tura geçti`); break;
      case 'sdom': if (o[1] !== bn) Ses.atis('domates'); break;
      case 'iyi': { const v = oyun.k.get(o[1]); if (v) Sahne.sayiGoster(v.h.position.x, 2.1, v.h.position.z, '+' + o[2], '#7aee5a', 0.5); break; }
      case 'ozel': {
        const [, no, tur] = o, v = oyun.k.get(no); if (!v) break;
        if (tur === 'dirilis') { const p = v.h.position; Efekt.anka(v.h); cosku(1.5); Ses.alevle(yerY(p)); Ses.guc('mana'); if (no === bn) buyukYazi('🔥 ANKA TÜYÜ!', 'Ölümden döndün!', 1500); else akis(`🔥 ${kacis(oyuncu(no).ad)} anka tüyüyle ölümden döndü!`); }
        if (tur === 'kacis') { const p = v.h.position; Efekt.duman(p.x, 0.8, p.z, 16, { yay: 0.5, hiz: 1.2, renk: [0.62, 0.68, 0.85], a: 0.4, b0: 0.4, b1: 1.6, yuk: 0.8 }); if (no === bn) buyukYazi('👻 KAÇ!', 'Hayalet pelerini seni hızlandırdı', 1100); else akis(`👻 ${kacis(oyuncu(no).ad)} kaçıyor!`); }
        break;
      }
      case 'pat': {   // karpuz bombası: patlama, kırmızı et ve yeşil kabuk parçaları
        Efekt.patlama(o[1], 0.5, o[2], 0.85, { renk: [0.10, 0.26, 0.06] }); Efekt.domates(o[1], 0.7, o[2]); Efekt.parca(o[1], 0.6, o[2], { sekil: 'et', sayi: 18, hiz: 4.2, boy: 0.04, renk: [0.62, 0.05, 0.05], omur: 8 }); Ses.patlama({ x: o[1], y: 0.5, z: o[2] }); Ses.sicrat({ x: o[1], y: 0.5, z: o[2] });
        Sahne.sars(0.42 / (1 + Math.hypot(Sahne.camera.position.x - o[1], Sahne.camera.position.z - o[2]) * 0.16)); break;
      }
      case 'met': {
        Efekt.patlama(o[1], 0.25, o[2], 1.25); Ses.patlama({ x: o[1], y: 0.3, z: o[2] });
        Sahne.sars(0.6 / (1 + Math.hypot(Sahne.camera.position.x - o[1], Sahne.camera.position.z - o[2]) * 0.16));
        break;
      }
      case 'sd': akis('🎁 Arenaya ödül sandığı düştü! İlk dokunan açar.'); Ses.sira(); break;
      case 'sa': {
        const x = E.al(o[2]); if (!x) break;
        if (o[1] === bn) buyukYazi('🎁 SANDIK!', `${x.emoji} ${x.ad} çıktı`, 1300); else akis(`🎁 ${kacis(oyuncu(o[1]).ad)} sandığı açtı: ${x.emoji} ${kacis(x.ad)}`);
        Ses.kazandi();
        break;
      }
      case 'oy': oyBasla(o[1], o[2]); break;
      case 'oyv': oySay(o[1]); break;
      case 'oyS': $('oyPanel').classList.add('gizli'); oyun.oy = null; buyukYazi(OY_AD[o[1]], '👥 Seyirciler seçti!', 1600); Ses.gong(); cosku(2); break;
      case 'ks': {
        const [, no, silah, kalkan, canMax] = o, v = oyun.k.get(no); if (!v) break;
        const k = { ...v.kusam }; if (silah) k.silah = silah; else delete k.silah; if (kalkan) k.kalkan = kalkan; else delete k.kalkan;
        v.kusam = k; v.st = E.statlar(k); v.canMax = canMax;
        // yere serilenin silahı elinden 0,1 sn sonra düşer; uçan başlık geri gelmez
        Dovus.sonra(v.olu ? 0.115 : 0, () => { if (!v.h.parent) return; const g = { ...v.kusam }; if (v.sapkaUctu) delete g.kafa; Insan.giydir(v.h, g); });
        if (no === bn && ben) ben.st = E.statlar(k);
        break;
      }
      case 'ya': {
        const [, no, esya, birakti] = o, v = oyun.k.get(no), x = E.al(esya), b = E.al(birakti);
        if (v) Efekt.parilti(v.h.position.x, 0.9, v.h.position.z, 0xffc860, 10, { yay: 0.3 });
        if (no === bn) { Ses.cik(); buyukYazi(`${x.emoji} ${x.ad}`, b ? `aldın! ${b.emoji} ${b.ad} yere düştü` : 'aldın!', 1100); }
        else akis(`🔄 ${kacis(oyuncu(no).ad)} yerden ${x.emoji} ${kacis(x.ad)} aldı`);
        break;
      }
      case 'alan': buyukYazi('ALAN DARALIYOR!', 'Kırmızının dışında kalma, ortaya gel!', 1800); Ses.alan(); break;
      case 'alanHit': { const v = oyun.k.get(o[1]); if (v) Sahne.sayiGoster(v.h.position.x, 2.1, v.h.position.z, '-' + o[2], '#ff9a3a', 0.5); if (v) Efekt.alev(v.h.position.x, 0.6, v.h.position.z, 3, { yay: 0.25, b0: 0.2, b1: 0.45, yuk: 1.6 }); if (o[1] === bn) Ses.yanik(); break; }
      case 'mp': Sahne.mermiPatla(o[1], o[2], o[3]); { const p = { x: o[1], y: 1, z: o[2] }; if (o[3] === 'domates') Ses.sicrat(p); else if (o[3] === 'ok' || o[3] === 'tas') Ses.dustu('tahta', p, 0.8); else if (o[3] === 'ates') Ses.alevle(p); } break;
      case 'geritep': { const v = oyun.k.get(o[1]); if (v) Efekt.damla(v.h.position.x, 1.62, v.h.position.z, 12, { boy: 0.012, hiz: 1.8 }); akis(`➰ ${kacis(oyuncu(o[1]).ad)} lastiği kendi suratına attı!`); break; }
      case 'yansi': { const v = oyun.k.get(o[1]); if (v) { const p = yerY(v.h.position); Efekt.kivilcim(p.x, p.y, p.z, 16, { hiz: 4, renk: [9, 11, 13] }); Efekt.cakma(p.x, p.y, p.z, 0xd8f0ff, 24, 0.25, 7); Ses.blok('cam', p, 1.2); } akis(`🪞 ${kacis(oyuncu(o[1]).ad)} mermiyi geri yolladı!`); break; }
    }
  }
  function puanTabloCiz() {
    if (!oyun) return;
    const sirali = oyun.oyuncular.slice().sort((a, b) => oyun.puan[b.no] - oyun.puan[a.no]);
    $('puanTablo').innerHTML = sirali.map(p => `<li class="${oyun.k.get(p.no)?.olu && oyun.faz === 'arena' ? 'olu' : ''}" style="--r:${renkCss(p.no)}"><span><i>●</i> ${kacis(tAd(p.no))}${p.no === benimNo() ? ' ⭐' : ''}</span><b>${oyun.puan[p.no]}</b></li>`).join('')
      + `<li style="opacity:.7"><span>🏆 Hedef</span><b>${oyun.ayar.hedef}</b></li>`;
  }
  // Ölünce başkasını izle
  function sonrakiniIzle() {
    if (!oyun?.arena) return;
    const canli = [...oyun.k.entries()].filter(([no, v]) => !v.olu && !v.trib).map(([no]) => no);
    if (!canli.length) return;
    const i = canli.indexOf(oyun.izle);
    oyun.izle = canli[(i + 1) % canli.length];
  }

  // ---------- Girdi ----------
  addEventListener('keydown', e => {
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName || '')) return;
    tuslar.add(e.code);
    if (e.repeat && (e.code === 'KeyK' || e.code === 'Space')) { if (e.code === 'Space') e.preventDefault(); return; }
    if (e.code === 'KeyK' && mod !== 'tek' && oyun) mikDegistir();
    if (e.code === 'KeyE' && !e.repeat) yerdenAlIstek();
    if (e.code === 'Space' && oyun) {
      e.preventDefault();
      if (oyun.faz === 'draft') zarAtIstek();
      else if (oyun.faz === 'arena' && ben?.olu && !oyun.arena?.duello) sonrakiniIzle();
    }
    if ((e.code === 'AltLeft' || e.code === 'AltRight') && document.pointerLockElement) { e.preventDefault(); document.exitPointerLock(); }
  });
  addEventListener('keyup', e => tuslar.delete(e.code));
  const girdiSifirla = () => { tuslar.clear(); sol = sag = false; fare.basili = false; dokunVur.basili = dokunKalkan.basili = false; joy.aktif = false; joy.x = joy.y = 0; bakis.id = null; };
  addEventListener('blur', () => girdiSifirla());
  document.addEventListener('visibilitychange', () => { if (document.hidden) girdiSifirla(); });
  // Fare: ekrana tıklayınca kilitlenir, fareyle etrafa bakılır. Kilitlenemezse basılı sürükleyerek bakılır.
  const arenaDa = () => oyun?.faz === 'arena';
  const fare = { basili: false, oynadi: false, x: 0, y: 0 };
  kanvas.addEventListener('mousedown', e => {
    if (!arenaDa() || dokun) return;
    const kilitli = document.pointerLockElement === kanvas;
    if (!kilitli) {
      const ilk = !fare.denendi; fare.denendi = true;
      try { const p = kanvas.requestPointerLock?.(); if (p?.catch) p.catch(() => {}); } catch (er) { /* kilitlenemiyor */ }
      Object.assign(fare, { basili: true, oynadi: false, x: e.clientX, y: e.clientY, ilk });
      if (e.button === 2) sag = true;
      return;
    }
    if (e.button === 0) sol = true;
    if (e.button === 2) sag = true;
  });
  addEventListener('mouseup', e => {
    if (e.button === 0) { sol = false; if (fare.basili && !fare.oynadi && !fare.ilk && arenaDa() && document.pointerLockElement !== kanvas) tekVur = true; fare.basili = false; }
    if (e.button === 2) { sag = false; fare.basili = false; }
  });
  document.addEventListener('mousemove', e => {
    if (!arenaDa()) return;
    if (document.pointerLockElement === kanvas) { bak(e.movementX * 0.0024, e.movementY * 0.0024); return; }
    if (fare.basili) {
      const dx = e.clientX - fare.x, dy = e.clientY - fare.y;
      if (Math.hypot(dx, dy) > 4) fare.oynadi = true;
      if (fare.oynadi) { bak(dx * 0.005, dy * 0.004); fare.x = e.clientX; fare.y = e.clientY; }
    }
  });
  function bak(dx, dy) { oyun.yaw -= dx; oyun.pitch = Math.max(-0.75, Math.min(0.9, oyun.pitch - dy)); }
  kanvas.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('pointerlockchange', ipucuCiz);
  function ipucuCiz() {
    const kilitli = document.pointerLockElement === kanvas;
    $('ipucu').textContent = dokun ? 'Sol: yürü · Sağda parmağını kaydır: etrafa bak · ⚔️ vur · 🛡️ kalkan'
      : kilitli ? 'WASD yürü · Fare bak · Sol tık vur · Sağ tık / Shift kalkan · E yerden al · Alt: fareyi bırak' : '🖱️ Ekrana tıkla: fareyle etrafa bak (olmazsa basılı tutup sürükle)';
    $('ipucu').classList.toggle('serbest', !kilitli && !dokun);
  }
  // Dokunmatik: sol çubuk + sağda kaydırarak bakış + düğmeler
  const joyEl = $('joystick'), topuz = $('joyTopuz');
  joyEl.addEventListener('touchstart', e => { e.preventDefault(); const t = e.changedTouches[0]; joy.aktif = true; joy.id = t.identifier; joyHareket(t); }, { passive: false });
  joyEl.addEventListener('touchmove', e => { e.preventDefault(); [...e.changedTouches].forEach(t => { if (t.identifier === joy.id) joyHareket(t); }); }, { passive: false });
  const joyBirak = e => { [...e.changedTouches].forEach(t => { if (t.identifier === joy.id) { joy.aktif = false; joy.x = joy.y = 0; topuz.style.transform = ''; } }); };
  joyEl.addEventListener('touchend', joyBirak); joyEl.addEventListener('touchcancel', joyBirak);
  function joyHareket(t) {
    const r = joyEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = (t.clientX - cx) / (r.width / 2), dy = (t.clientY - cy) / (r.height / 2);
    const L = Math.hypot(dx, dy); if (L > 1) { dx /= L; dy /= L; }
    joy.x = dx; joy.y = dy; topuz.style.transform = `translate(${dx * 38}px, ${dy * 38}px)`;
  }
  kanvas.addEventListener('touchstart', e => { if (!arenaDa()) return; const t = e.changedTouches[0]; if (bakis.id === null) Object.assign(bakis, { id: t.identifier, x: t.clientX, y: t.clientY }); if (ben?.olu) sonrakiniIzle(); }, { passive: true });
  kanvas.addEventListener('touchmove', e => { if (!arenaDa()) return; [...e.changedTouches].forEach(t => { if (t.identifier !== bakis.id) return; bak((t.clientX - bakis.x) * 0.006, (t.clientY - bakis.y) * 0.004); bakis.x = t.clientX; bakis.y = t.clientY; }); }, { passive: true });
  const bakisBitti = e => { [...e.changedTouches].forEach(t => { if (t.identifier === bakis.id) bakis.id = null; }); };
  kanvas.addEventListener('touchend', bakisBitti); kanvas.addEventListener('touchcancel', bakisBitti);
  [[$('vurBtn'), dokunVur], [$('kalkanBtn'), dokunKalkan]].forEach(([b, d]) => {
    b.addEventListener('touchstart', e => { e.preventDefault(); d.basili = true; b.classList.add('basili'); }, { passive: false });
    const bir = e => { e.preventDefault(); d.basili = false; b.classList.remove('basili'); };
    b.addEventListener('touchend', bir, { passive: false }); b.addEventListener('touchcancel', bir, { passive: false });
  });

  // Kendi karakterimi yürüt (baktığın yöne göre)
  function benAdim(dt) {
    const A = oyun.arena, v = oyun.k.get(benimNo());
    if (!ben || !v) return;
    ben.cd = Math.max(0, ben.cd - dt);
    if (ben.olu || A.f === 'turSonu') { tekVur = false; return; }
    const savas = A.f === 'savas';
    let ileri = 0, yan = 0;
    if (tuslar.has('KeyW') || tuslar.has('ArrowUp')) ileri += 1;
    if (tuslar.has('KeyS') || tuslar.has('ArrowDown')) ileri -= 1;
    if (tuslar.has('KeyD') || tuslar.has('ArrowRight')) yan += 1;
    if (tuslar.has('KeyA') || tuslar.has('ArrowLeft')) yan -= 1;
    if (joy.aktif) { ileri = -joy.y; yan = joy.x; }
    let L = Math.hypot(ileri, yan);
    if (L > 1) { ileri /= L; yan /= L; L = 1; }
    const s0 = Math.sin(oyun.yaw), c0 = Math.cos(oyun.yaw);
    const mx = s0 * ileri - c0 * yan, mz = c0 * ileri + s0 * yan;
    const blk = savas && (sag || tuslar.has('ShiftLeft') || tuslar.has('ShiftRight') || dokunKalkan.basili);
    const hiz = Motor.HIZ_TEMEL * (1 + ben.st.hiz) * (blk ? 0.5 : 1) * (v.bayrak & 4 ? 1.5 : 1) * (v.bayrak & 32 ? 0.5 : 1) * (ileri < -0.1 ? 0.8 : 1);
    if (savas) {
      let ix = mx * hiz, iz = mz * hiz;
      if (A.tuzak?.tur === 'buz') { const k = Math.min(1, dt * 1.8); ben.mvx = (ben.mvx || 0) + (ix - (ben.mvx || 0)) * k; ben.mvz = (ben.mvz || 0) + (iz - (ben.mvz || 0)) * k; ix = ben.mvx; iz = ben.mvz; }   // buzda kayarsın
      ben.x += ix * dt + ben.vx * dt; ben.z += iz * dt + ben.vz * dt;
      const sur = Math.exp(-6 * dt); ben.vx *= sur; ben.vz *= sur;
      A.sutunlar.forEach(c => { const dx = ben.x - c.x, dz = ben.z - c.z, d = Math.hypot(dx, dz) || 0.01, r = c.r + Motor.OYUNCU_R; if (d < r) { ben.x = c.x + dx / d * r; ben.z = c.z + dz / d * r; } });
      { const B = A.boss; if (B && B.durum !== 5 && !B.kacti && (B.y || 0) < 1.2) { const dx = ben.x - B.x, dz = ben.z - B.z, d = Math.hypot(dx, dz) || 0.01, r = Motor.BOSS_R + Motor.OYUNCU_R; if (d < r) { ben.x = B.x + dx / d * r; ben.z = B.z + dz / d * r; } } }
      oyun.k.forEach((o, no) => { if (no === benimNo() || o.olu || o.trib) return; const dx = ben.x - o.x, dz = ben.z - o.z, d = Math.hypot(dx, dz) || 0.01, r = Motor.OYUNCU_R * 2; if (d < r) { ben.x = o.x + dx / d * r; ben.z = o.z + dz / d * r; } });
      const r = Math.hypot(ben.x, ben.z), sinir = A.R - Motor.OYUNCU_R; if (r > sinir) { ben.x *= sinir / r; ben.z *= sinir / r; }
    }
    const s = ben.st.silah;
    const vurIstek = sol || tekVur || tuslar.has('KeyF') || dokunVur.basili;
    // Telefonda vururken yakındaki rakibe döner
    if (dokun && (dokunVur.basili || dokunKalkan.basili)) {
      let hedef = null, enA = 0.7, menzil = s.tur === 'atis' ? s.menzil : s.menzil + 2.5;
      oyun.k.forEach((o, no) => {
        if (no === benimNo() || o.olu || o.trib || A.boss || (takimli() && takimOf(no) === takimOf(benimNo()))) return;
        const d = Math.hypot(o.x - ben.x, o.z - ben.z); if (d > menzil) return;
        let fa = Math.atan2(o.x - ben.x, o.z - ben.z) - oyun.yaw; fa = Math.abs(Math.atan2(Math.sin(fa), Math.cos(fa)));
        if (fa < enA) { enA = fa; hedef = o; }
      });
      if (A.boss && A.boss.durum !== 5 && Math.hypot(A.boss.x - ben.x, A.boss.z - ben.z) < menzil + Motor.BOSS_R) hedef = A.boss;
      if (hedef) { let f = Math.atan2(hedef.x - ben.x, hedef.z - ben.z) - oyun.yaw; f = Math.atan2(Math.sin(f), Math.cos(f)); oyun.yaw += f * Math.min(1, dt * 8); }
    }
    // Gövde baktığın yöne döner
    let f = oyun.yaw - ben.yon; f = Math.atan2(Math.sin(f), Math.cos(f)); ben.yon += f * Math.min(1, dt * 14);
    if (savas && vurIstek && !blk && ben.cd <= 0) {
      ben.cd = s.bekleme; ben.yon = oyun.yaw;
      Insan.saldir(v.h);
      // Uzaktan silah: nişangâhın gösterdiği yere (yukarı / aşağı) atar. Kamera omuzdan 15 m ileriye bakar.
      let egim = 0;
      if (s.tur === 'atis') {
        const cp = Math.cos(oyun.pitch), hedefY = 1.45 + Math.sin(oyun.pitch) * 15;
        egim = Math.atan2(hedefY - 1.3, 15 * cp);
        if (egim < 0.06 && egim > -0.15) egim = 0;   // normal bakışta düz gider
        const B = A.boss;   // telefonda: havadaki ejderhaya kendiliğinden nişan alır
        if (dokun && B && B.durum !== 5 && (B.y || 0) > 1.2) { const d = Math.hypot(B.x - ben.x, B.z - ben.z); egim = Math.atan2((B.y || 0) + 1.7 - 1.3, Math.max(1, d - 1)); }
      }
      eve({ tip: 'vur', y: +oyun.yaw.toFixed(3), e: +egim.toFixed(3) });
    }
    tekVur = false;
    v.x = ben.x; v.z = ben.z; v.yon = ben.yon; v.blkYerel = blk; Sahne.fov = v.bayrak & 4 && L > 0.5 ? 67 : 60;
    v.hizYerel = savas ? L * (ileri < -0.1 ? -1 : 1) : 0;
    ben.sonYolla += dt;
    if (ben.sonYolla >= 0.05) { ben.sonYolla = 0; eve({ tip: 'k', x: +ben.x.toFixed(2), z: +ben.z.toFixed(2), y: +ben.yon.toFixed(3), b: blk ? 1 : 0 }); }
  }
  // Kamera: karakterin arkasından, omuzun üstünden
  function kameraArena(dt = 0.016) {
    const A = oyun.arena;
    if (A.duello && ben && ben.olu) { serbestKamera(dt); return; }
    let x, z, yaw = oyun.yaw, pitch = oyun.pitch, uzak = 4.4;
    if (ben && !ben.olu) { x = ben.x; z = ben.z; $('izleYazi').classList.add('gizli'); }
    else {
      if (oyun.izle < 0 || oyun.k.get(oyun.izle)?.olu) sonrakiniIzle();
      const v = oyun.k.get(oyun.izle);
      if (v && !v.olu) { x = v.x; z = v.z; yaw = v.yon; pitch = -0.15; uzak = 4.6; $('izleYazi').innerHTML = `💀 Yere serildin · 👁️ <b style="color:${renkCss(oyun.izle)}">${kacis(oyuncu(oyun.izle).ad)}</b> izleniyor <small>(Boşluk / dokun: sıradaki)</small>`; }
      else { x = 0; z = 0; uzak = 12; pitch = -0.5; }
      $('izleYazi').classList.toggle('gizli', !(ben && ben.olu));
    }
    const cp = Math.cos(pitch), d = { x: Math.sin(yaw) * cp, y: Math.sin(pitch), z: Math.cos(yaw) * cp };
    const sagX = -Math.cos(yaw), sagZ = Math.sin(yaw);
    const bx = x + sagX * 0.62, bz = z + sagZ * 0.62;
    let serbest = uzak;
    for (let t = 0.1; t <= uzak; t += 0.1) {
      const px = bx - d.x * t, pz = bz - d.z * t;
      if (A.sutunlar.some(c => Math.hypot(c.x - px, c.z - pz) < c.r + 0.35) || Math.hypot(px, pz) > A.R + 0.5) { serbest = Math.max(0.6, t - 0.1); break; }
    }
    const poz = new THREE.Vector3(bx - d.x * serbest, Math.max(0.5, 2.75 - d.y * serbest), bz - d.z * serbest);
    const bakNokta = new THREE.Vector3(x + d.x * 15, 1.45 + d.y * 15, z + d.z * 15);
    Sahne.elle(poz, bakNokta);
  }

  // ---------- HUD ----------
  let buyukZaman = null;
  // Altın degradeli başlıklarda emojiler kendi renginde kalsın
  const baslikYaz = (el, yazi) => { el.innerHTML = kacis(yazi).replace(/\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu, e => `<span class="ej">${e}</span>`); };
  function buyukYazi(ust, alt, sure) {
    const b = $('buyukYazi'); b.innerHTML = `${kacis(ust)}${alt ? `<small>${kacis(alt)}</small>` : ''}`;
    b.classList.add('goster'); clearTimeout(buyukZaman); buyukZaman = setTimeout(() => b.classList.remove('goster'), sure || 1500);
  }
  function akis(html, sinif = '') {
    const d = document.createElement('div'); d.className = sinif; d.innerHTML = html;
    $('akis').prepend(d);
    while ($('akis').children.length > 5) $('akis').lastChild.remove();
    setTimeout(() => d.remove(), 6000);
  }
  function hudCiz() {
    const A = oyun.arena, bn = benimNo(), v = oyun.k.get(bn);
    if (v) {
      const o = Math.max(0, v.can / Math.max(1, v.canMax));
      $('benimCanDolu').style.width = (o * 100) + '%'; $('benimCan').classList.toggle('az', o < 0.3); $('dusukCan').style.opacity = ben && !ben.olu && o < 0.35 ? (1 - o / 0.35) * 0.9 : 0;
      $('benimCanYazi').textContent = `❤️ ${Math.max(0, v.can)} / ${v.canMax}`;
      const b = v.bayrak, et = [];
      if (b & 2) et.push('🔮 Güçlü vuruş'); if (b & 4) et.push('🧪 Hız'); if (b & 8) et.push('🫧 Koruma'); if (b & 32) et.push('🐌 Yavaşladın');
      if (A.tuzak?.tur === 'buz') et.push('🧊 Buzlu zemin');
      if (ben && Math.hypot(ben.x, ben.z) > A.zr + 0.2 && !ben.olu) et.push('🔥 Alanın dışındasın!');
      $('etkiler').innerHTML = et.map(x => `<span>${x}</span>`).join('');
      $('silahYazi').textContent = ben ? `${ben.st.silah.emoji} ${ben.st.silah.ad}${ben.st.kalkan ? ' · ' + ben.st.kalkan.emoji : ''}` : '';
    } else $('benimCan').classList.add('gizli');
    const kalan = [...oyun.k.values()].filter(x => !x.olu && !x.trib).length;
    $('kalanYazi').textContent = A.boss ? `🐉 Ejderhayı birlikte yenin! · ${kalan} kişi ayakta` : A.duello ? (A.du && A.du[0] >= 0 ? `⚔️ ${tAd(A.du[0])} 🆚 ${tAd(A.du[1])} · ${A.du[3]}. tur` : `⚔️ Düello turnuvası · ${A.du ? A.du[3] : 1}. tur`) : `⚔️ ${kalan} kişi ayakta`;
    if (A.boss) { const B = A.boss; $('bossBarDolu').style.width = Math.max(0, B.can / Math.max(1, B.canMax) * 100) + '%'; $('bossBarYazi').textContent = B.durum === 5 ? 'YENİLDİ' : `${Math.max(0, B.can)} · ⏱️ ${B.sure} sn`; }
    if (A.duello && A.du && A.du[2] > 0) { const n = Math.ceil(A.du[2]); if (n !== A.sonDuSayi) { A.sonDuSayi = n; buyukYazi(String(n), 'Düello başlıyor', 800); Ses.tik(); } } else if (A.duello) A.sonDuSayi = -1;
    const a = $('alanYazi');
    if (A.f === 'savas' && A.boss) { a.textContent = '⏱️ Süre dolarsa ejderha uçup gider'; a.classList.remove('uyari'); }
    else if (A.f === 'savas' && A.duello) {
      const t = A.du ? A.du[5] : 0;
      if (!A.du || A.du[0] < 0) a.textContent = '';
      else if (t < Motor.DUELLO_ALAN_BAS) { a.textContent = `🔴 Alan ${Math.ceil(Motor.DUELLO_ALAN_BAS - t)} sn sonra daralacak`; a.classList.remove('uyari'); }
      else { a.textContent = '🔴 Alan daralıyor!'; a.classList.add('uyari'); }
    } else if (A.f === 'savas') {
      const t = A.s;
      if (t < Motor.ALAN_BAS) { a.textContent = `🔴 Alan ${Math.ceil(Motor.ALAN_BAS - t)} sn sonra daralacak`; a.classList.remove('uyari'); }
      else { a.textContent = '🔴 Alan daralıyor!'; a.classList.toggle('uyari', !!ben && !ben.olu && Math.hypot(ben.x, ben.z) > A.zr - 1); }
    } else a.textContent = '';
    $('nisan').classList.toggle('gizli', !ben || (ben.olu && !(A.duello && ben.trib && oyun.ayar.oz?.duelloKaris)));
  }

  // ---------- Tur sonu / oyun sonu ----------
  function turSonu(m) {
    oyun.puan = m.puanlar.slice();
    oyun.arena && (oyun.arena.f = 'turSonu');
    const bn = benimNo();
    const sagKalan = m.sag;
    if (document.pointerLockElement) document.exitPointerLock();
    setTimeout(() => {
      if (!oyun || oyun.faz !== 'arena') return;
      baslikYaz($('turSonuBaslik'), m.boss ? (m.boss.oldu ? '🐉 EJDERHA YENİLDİ!' : m.boss.kacti ? '🐉 EJDERHA UÇUP GİTTİ!' : '🐉 EJDERHA KAZANDI!') : m.duello ? (sagKalan >= 0 ? `🏆 ${oyuncu(sagKalan).ad.toLocaleUpperCase('tr')} TURNUVAYI KAZANDI!` : 'TURNUVA BİTTİ') : m.takim ? (m.takimSag >= 0 ? `${TAKIM[m.takimSag]} ${TAKIM_AD[m.takimSag].toLocaleUpperCase('tr')} TAKIM KAZANDI!` : 'KİMSE KALMADI!') : sagKalan >= 0 ? `${oyuncu(sagKalan).ad.toLocaleUpperCase('tr')} AYAKTA KALDI!` : 'KİMSE KALMADI!');
      const sirali = oyun.oyuncular.slice().sort((a, b) => m.puanlar[b.no] - m.puanlar[a.no]);
      $('turTablo').innerHTML = `<tr><th>Oyuncu</th><th>${m.boss ? '🐉 Hasar' : '⚔️'}</th><th>Bu tur</th><th>Puan</th><th></th></tr>` + sirali.map(p => {
        const arti = m.puanlar[p.no] - (oyun.turBasi?.[p.no] ?? 0);
        return `<tr class="${p.no === bn ? 'ben' : ''}"><td class="ad" style="--r:${renkCss(p.no)}">${p.no === sagKalan || (m.takim && m.takimSag === takimOf(p.no)) ? '👑 ' : ''}${kacis(tAd(p.no))}</td><td>${m.boss ? m.boss.hasar[p.no] : m.oldurme[p.no]}</td><td class="arti">${arti ? '+' + arti : ''}</td><td><b>${m.puanlar[p.no]}</b></td><td><div class="cubuk"><i style="width:${Math.min(100, m.puanlar[p.no] / m.hedef * 100)}%"></i></div></td></tr>`;
      }).join('');
      ekranGoster('turSonu');
      let kalan = Math.round(m.sure - 1.5);
      const yaz = () => { $('turSonuAlt').textContent = m.bitti ? `🏆 ${oyuncu(m.kazanan).ad} hedefe ulaştı!` : `${m.hedef} puana ilk ulaşan kazanır · Yeni eşya seçimi ${Math.max(0, kalan)} sn sonra`; };
      yaz(); clearInterval(oyun.turSayac); oyun.turSayac = setInterval(() => { kalan--; yaz(); }, 1000);
    }, 1500);
    if (m.takim && bn >= 0 && m.takimSag === takimOf(bn)) { buyukYazi('TAKIMIN KAZANDI! 👑', 'Takımdaki herkese +2 puan', 1500); Ses.kazandi(); cosku(4); }
    else if (sagKalan === bn && bn >= 0) { buyukYazi('AYAKTA KALDIN! 👑', '+2 puan', 1500); Ses.kazandi(); cosku(4); }
    else { Ses.alkis(); cosku(3); }
    { const w = sagKalan >= 0 ? sagKalan : m.takim && m.takimSag >= 0 ? [...oyun.k.entries()].find(([no, v]) => !v.olu && takimOf(no) === m.takimSag)?.[0] ?? -1 : -1, v = oyun.k.get(w); oyun.arenaKutla = w; if (v) Dovus.zaferKamera(v.h, w === bn ? 1.0 : 1.4); }
    puanTabloCiz();
  }
  function oyunBitti(m) {
    oyun.bitti = true;
    clearInterval(oyun.turSayac);
    const bn = benimNo(), kaz = m.sira[0].no;
    baslikYaz($('sonucBaslik'), m.takim ? (bn >= 0 && m.kazananTakim === takimOf(bn) ? 'TAKIMIN KAZANDI! 🏆' : `${TAKIM[m.kazananTakim]} ${TAKIM_AD[m.kazananTakim].toLocaleUpperCase('tr')} TAKIM KAZANDI!`) : kaz === bn ? 'KAZANDIN! 🏆' : `${oyuncu(kaz).ad.toLocaleUpperCase('tr')} KAZANDI!`);
    $('sonucSira').innerHTML = m.sira.map(s => `<li style="--r:${renkCss(s.no)}"><span>${kacis(tAd(s.no))}${s.no === bn ? ' ⭐' : ''}</span><b>${s.puan} puan</b></li>`).join('');
    $('tekrarBtn').classList.toggle('gizli', !yonetici());
    $('sonucBekle').classList.toggle('gizli', yonetici());
    // İlk üç kürsüye çıkar, diğerleri alkışlar
    $('alYazi').classList.add('gizli'); $('alBtn').classList.add('gizli'); $('alYazi').dataset.y = '';
    Sahne.perde(true); Dovus.savasTemizle(); Sahne.gucleriTemizle(); Sahne.mermileriCiz([]); Sahne.sinema = null; Sahne.fov = 60; oyun.k.forEach((v, no) => { v.trib = true; Dovus.hava(v, no, 0); });
    Sahne.arenaKur(Motor.arenaR(oyun.oyuncular.length), []); Sahne.gece(false);
    Masa.temizle(); Sahne.kameraSifirla(); Dovus.kursuKur(m.sira.map(s => oyun.k.get(s.no)).filter(Boolean)); oyun.k.forEach(v => { v.et.visible = true; v.et.scale.set(1.2, 0.375, 1); v.et.position.y = 2.24; Sahne.etiketCiz(v.et, 1, 1, true); }); setTimeout(() => Sahne.perde(false), 90); cosku(4);
    oyun.faz = 'bitti'; oyun.kutlayan = kaz; oyun.kutlayanTakim = m.takim ? m.kazananTakim : -1;
    ekranGoster('sonuc');
    if (document.pointerLockElement) document.exitPointerLock();
    ((m.takim ? bn >= 0 && m.kazananTakim === takimOf(bn) : kaz === bn) ? Ses.kazandi : Ses.kaybetti)();
    $('oyPanel').classList.add('gizli');
  }

  // ---------- Ana döngü ----------
  let sonT = performance.now();
  function dongu() {
    requestAnimationFrame(dongu);
    const simdi = performance.now(), dt = Math.min(0.05, (simdi - sonT) / 1000); sonT = simdi;
    kare(dt, simdi);
  }
  const masaSesleri = { zarDus: (h, p) => Ses.zarDus(h, p), zarTik: (h, p) => Ses.zarTik(h, p), cik: p => Ses.cik(p) };
  function kare(dt, simdi = performance.now()) {
    if (!Sahne.hazir) { Sahne.ciz(dt); return; }
    const gdt = dt * Dovus.zamanKat(dt);   // turun son vuruşu ağır çekim
    if (oyun) {
      if (oyun.faz === 'draft' || oyun.faz === 'bitti') {
        if (oyun.faz === 'draft') { sureCiz(); imlecleriCiz(dt, simdi); seciyorCiz(simdi); }
        if (oyun.faz === 'draft') { Masa.guncelle(dt, masaSesleri); zarKare(dt); } else Dovus.kursuKare(dt);
        const d = oyun.d, siradaki = d && d.faz === 'secim' ? d.sira[d.siraIdx] : -1, sy = oyun.k.get(siradaki)?.h.position;
        oyun.k.forEach((v, no) => {
          const bitti = oyun.faz === 'bitti', kutla = bitti && (no === oyun.kutlayan || (oyun.kutlayanTakim >= 0 && takimOf(no) === oyun.kutlayanTakim));
          // herkes sırası gelene / kazanana bakar
          const hd = bitti ? oyun.k.get(oyun.kutlayan)?.h.position : sy; let bakYaw, basEgim = 0.10;
          if (hd && hd !== v.h.position) { bakYaw = Math.atan2(hd.x - v.h.position.x, hd.z - v.h.position.z) - v.h.rotation.y; bakYaw = Math.max(-0.9, Math.min(0.9, Math.atan2(Math.sin(bakYaw), Math.cos(bakYaw)))) * 0.75; } else if (hd) { bakYaw = 0; basEgim = 0.30; }
          Insan.oynat(v.h, { dt, blk: false, olu: false, rahat: true, kutla, alkis: bitti && !kutla, bakYaw, basEgim: bitti ? 0 : basEgim });
        });
      } else if (oyun.faz === 'arena' && oyun.arena) {
        const A = oyun.arena, bn = benimNo();
        benAdim(dt);
        yerdeAnim(dt, simdi);
        if (A.f === 'savas') A.tz += dt;
        Dovus.ekstraKare(gdt, A);
        oyun.k.forEach((v, no) => {
          if (v.olGec > 0) v.olGec -= gdt;
          const kutla = A.f === 'turSonu' && no === oyun.arenaKutla;
          if (v.trib) { const t = tribunYeri(no); v.h.position.set(t.x, t.y, t.z); v.h.rotation.y = t.yon; Insan.oynat(v.h, { dt: gdt, olu: false, rahat: true, kutla: false }); Sahne.etiketCiz(v.et, v.can, v.canMax, false); v.et.visible = no !== bn; Dovus.hava(v, no, gdt); return; }
          if (no !== bn || !ben) {
            const k = 1 - Math.exp(-dt * 14); v.x += (v.hx - v.x) * k; v.z += (v.hz - v.z) * k;
            let fy = v.hyon - v.yon; fy = Math.atan2(Math.sin(fy), Math.cos(fy)); v.yon += fy * k;
            v.blkYerel = !!(v.bayrak & 1);
          }
          v.h.position.set(v.x, 0, v.z); v.h.rotation.y = v.yon;
          const olu = v.olu && !(v.olGec > 0);
          Insan.oynat(v.h, { dt: gdt, blk: v.blkYerel, olu, kutla, egim: no === bn && ben ? oyun.pitch : 0, rahat: kutla });
          Sahne.etiketCiz(v.et, v.can, v.canMax, v.olu);
          v.et.visible = !v.olu && no !== bn && A.f !== 'turSonu';
          { const du = Sahne.camera.position.distanceTo(v.h.position), s = du < 4.6 ? Math.max(0.3, du / 4.6) : 1 + Math.min(0.7, Math.max(0, du - 8) * 0.05); v.et.scale.set(1.5 * s, 0.469 * s, 1); }      // yakında ekranı kaplamasın, uzakta okunsun
          Dovus.hava(v, no, gdt);
        });
        hudCiz();
        kameraArena(dt);
      }
    } else Dovus.tanitimKare(dt);
    Dovus.kare(gdt);
    { const c = Sahne.camera.position, B = Sahne.bilgi; let y = 0; B?.mangallar.forEach(m => { y = Math.max(y, 1 / (1 + ((c.x - m.x) ** 2 + (c.y - m.y) ** 2 + (c.z - m.z) ** 2) / 14)); }); if (oyun?.arena && oyun.faz === 'arena' && oyun.arena.zr < oyun.arena.R - 0.1) y = Math.max(y, 1 / (1 + ((Math.hypot(c.x, c.z) - oyun.arena.zr) ** 2) / 16)); Ses.kare(dt, y); }
    Sahne.ciz(gdt);
  }
  window.addEventListener('resize', () => { if (oyun && oyun.faz === 'draft') kameraMasa(false); });
  requestAnimationFrame(dongu);

  // testler için: tuslar + kare ile oyuncuyu elle yürütmek mümkün
  return { get oyun() { return oyun; }, get ben() { return ben; }, mesaj, SURUM, kare, tuslar, vurAyarla(s) { sol = !!s; }, esyaSec, zarAtIstek, ekranGoster };
})();
