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

// Ülkenin bu haftaki listesi: video kimlikleri, 1. sıradan başlayarak. Oynatıcı kutunun içinde görünür (YouTube şartı:
// en az 200x200, üstü örtülmez) ve hiçbir şey çalmaz. Her ülke için sıfırdan kurulur: aynı oynatıcıya yeni liste
// verilince kısa süre önceki ülkenin listesini döndürüyor (26 Aralık 2026'da Almanya yerine Fransa geldi).
export async function listeyiAl(liste, kutu) {
  const YT = await oynaticiYukle();
  const yer = document.createElement("div");
  kutu.replaceChildren(yer);
  let oynatici;
  try {
    oynatici = new YT.Player(yer, { width: 320, height: 200, playerVars: { listType: "playlist", list: liste, hl: "tr", playsinline: 1 } });
    const son = Date.now() + 15000;
    let boy = 0, ayni = 0;
    while (Date.now() < son) {
      await bekle(150);
      const l = oynatici.getPlaylist?.(); // oynatıcı hazır olunca gelir
      if (!l?.length || oynatici.getPlaylistId?.() !== liste) continue;
      ayni = l.length === boy ? ayni + 1 : 0;
      boy = l.length;
      if (ayni >= 2) return [...l];
    }
    throw new Error(navigator.onLine ? "zaman" : "internet");
  } finally {
    try { oynatici?.destroy(); } catch { /* yarım kurulmuş oynatıcı */ }
    kutu.replaceChildren();
  }
}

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
