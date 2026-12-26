// Listeler ve şarkı adları, ikisi de YouTube'un belgelenmiş ve anahtarsız yollarından:
//   sıra: gömülü resmî oynatıcı (IFrame Player API), ülkenin resmî çalma listesindeki video kimliklerini sırasıyla verir
//   ad:   oEmbed servisi, videonun başlığını ve kanalını verir
// charts.youtube.com'un kendi verisi robot denetimi (reCAPTCHA) arkasında ve robotlara kapalı; o yol bilerek kullanılmıyor.

const bekle = ms => new Promise(r => setTimeout(r, ms));

let hazir = null;
function oynaticiYukle() {
  return hazir ??= new Promise((tamam, hata) => {
    if (window.YT?.Player) return tamam(window.YT);
    const s = document.createElement("script");
    const vazgec = () => { hazir = null; s.remove(); hata(new Error("internet")); };
    const sure = setTimeout(vazgec, 15000);
    window.onYouTubeIframeAPIReady = () => { clearTimeout(sure); tamam(window.YT); };
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => { clearTimeout(sure); vazgec(); };
    document.head.append(s);
  });
}

// Kutuda bir oynatıcı kurar, sor(oynatici) bir değer verene kadar bekler ve o değeri döndürür. Oynatıcı görünür (YouTube şartı:
// en az 200x200, üstü örtülmez) ve hiçbir şey çalmaz. Her soruda sıfırdan kurulur: aynı oynatıcıya yeni liste
// verilince kısa süre önceki ülkenin listesini döndürüyor (26 Aralık 2026'da Almanya yerine Fransa geldi).
async function oynaticiyaSor(ayarlar, kutu, sor) {
  const YT = await oynaticiYukle();
  const yer = document.createElement("div");
  kutu.replaceChildren(yer);
  let oynatici;
  try {
    oynatici = new YT.Player(yer, { width: 320, height: 200, playerVars: { ...ayarlar, hl: "tr", playsinline: 1 } });
    for (let i = 0; i < 100; i++) { // 15 saniye. Saate bakılmaz: başka uygulamaya geçilince sayfa durur, dönülünce kaldığı yerden sürer
      await bekle(150);
      const cevap = sor(oynatici); // oynatıcının işlevleri hazır olunca gelir
      if (cevap) return cevap;
    }
    throw new Error(navigator.onLine ? "zaman" : "internet");
  } finally {
    try { oynatici?.destroy(); } catch { /* yarım kurulmuş oynatıcı */ }
    kutu.replaceChildren();
  }
}

// Ülkenin bu haftaki listesi: video kimlikleri, 1. sıradan başlayarak
export function listeyiAl(liste, kutu) {
  let boy = 0, ayni = 0;
  return oynaticiyaSor({ listType: "playlist", list: liste }, kutu, oynatici => {
    const l = oynatici.getPlaylist?.();
    if (!l?.length || oynatici.getPlaylistId?.() !== liste) return null;
    ayni = l.length === boy ? ayni + 1 : 0;
    boy = l.length;
    return ayni >= 2 && [...l];
  });
}

// Verilen şarkılardan, sırası bozulmadan, YouTube'un kurduğu geçici çalma listesinin kimliği (TLGG…). Oynatıcıya "playlist" ile
// verilen şarkılara YouTube böyle bir liste açıyor ve oynatıcının video adresine yazıyor; YouTube Music bu listeyi baştan
// sona çalıyor. 200'den çok şarkıya liste açmıyor (26 Aralık 2026'da denendi).
export const LISTE_SINIRI = 200;
export const listeKur = (kimlikler, kutu) => oynaticiyaSor({ playlist: kimlikler.join(",") }, kutu,
  oynatici => oynatici.getVideoUrl?.()?.match(/[?&]list=(TLGG[\w-]+)/)?.[1]);

async function adAl(kimlik) {
  const adres = "https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + kimlik);
  for (let deneme = 0; deneme < 3; deneme++) {
    try {
      const c = await fetch(adres);
      if (c.ok) { const j = await c.json(); return [String(j.title), String(j.author_name)]; }
      if (c.status < 500 && c.status !== 429) return null; // video gizlenmiş ya da silinmiş
    } catch { /* bağlantı koptu: yeniden dene */ }
    await bekle(700 * (deneme + 1));
  }
  return null;
}

// Verilen kimliklerin adları: { kimlik: [başlık, kanal] }; alınamayanlar sonuçta yer almaz
export async function adlariAl(kimlikler) {
  const sonuc = {}, sirada = [...new Set(kimlikler)];
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (sirada.length) {
      const k = sirada.pop(), ad = await adAl(k);
      if (ad) sonuc[k] = ad;
    }
  }));
  return sonuc;
}

// liste verilirse şarkı o listenin içinde açılır: bitince YouTube Music sıradaki şarkıya geçer. Verilmezse yalnız şarkı açılır
export const muzikAdresi = (kimlik, liste) => `https://music.youtube.com/watch?v=${kimlik}` + (liste ? `&list=${liste}` : "");

// Android TV'de aynısı, televizyonun kendi YouTube uygulamasında. Televizyonda YouTube Music uygulaması yok (YouTube'un içinde), web sitesi
// de hesapsız ve reklamlı açılıyor. "intent:" bağlantısını tarayıcı (TV Bro) sormadan uygulamaya veriyor; vermeyen tarayıcı fallback'i açar.
// Ülke listeleri de geçici listeler de orada basılan şarkıdan başlayıp sırayla çalıyor (evdeki televizyonda denendi, 26 Aralık 2026)
export const tvAdresi = (kimlik, liste) => `intent://www.youtube.com/watch?v=${kimlik}&list=${liste}#Intent;scheme=https;`
  + `package=com.google.android.youtube.tv;S.browser_fallback_url=${encodeURIComponent(muzikAdresi(kimlik, liste))};end`;

// Listenin YouTube Music'teki sayfası. Geçici listelerin (TLGG…) sayfası yok, onlar yalnız muzikAdresi ile çalıyor
export const listeAdresi = liste => `https://music.youtube.com/playlist?list=${liste}`;
