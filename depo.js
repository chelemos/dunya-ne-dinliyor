// Seçimlerin ve listelerin saklandığı yer: bilgisayardaki programda veri/durum.json (sunucu.py),
// sayfa internette yayımlanırsa (sunucu yok) o cihazın tarayıcısı.
import { buda, duzelt } from "./listeler.js?v=6a338c82";
import { ULKE } from "./ulkeler.js?v=6a338c82";

const AD = "dunya-ne-dinliyor";
export let sunucu = false;

export async function yukle() {
  let ham = null;
  if (location.hostname === "localhost") try { // yayımlanan sitede sunucu aranmaz: zayıf bağlantıda açılış beklemesin
    const c = await fetch("api/durum", { cache: "no-store" });
    sunucu = c.ok && c.headers.get("X-Program") === AD;
    if (sunucu) ham = (await c.json()).durum;
  } catch { /* sunucusuz */ }
  if (!sunucu) {
    try { ham = JSON.parse(localStorage.getItem(AD)); } catch { /* boş ya da kapalı depo */ }
    navigator.storage?.persist?.().catch(() => {}); // tarayıcı yer açarken önceki haftanın listesini silmesin
  }
  return buda(duzelt(ham, ULKE), Date.now());
}

let sira = Promise.resolve();
// Kayıtlar sırayla yapılır; false: kaydedilemedi
export function kaydet(durum) {
  const yazi = JSON.stringify(buda(durum, Date.now()));
  return sira = sira.then(async () => {
    try {
      if (!sunucu) { localStorage.setItem(AD, yazi); return true; }
      return (await fetch("api/durum", { method: "PUT", headers: { "Content-Type": "application/json" }, body: yazi })).ok;
    } catch { return false; }
  });
}

// Bilgisayarda: YouTube Music'i tek pencerede açar, önceki şarkının penceresini kapatır. false: olmadı, bağlantı açılsın.
// liste: ülkenin listesi ya da karmanın geçici listesi (youtube.js, listeKur).
// sira: karmada bu şarkıdan başlayarak çalınacaklar (en çok 50); verilmezse şarkı verilen listenin içinde açılır
export async function muzikPenceresi(video, liste, sira) {
  try {
    const c = await fetch("api/cal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ video, liste, sira }) });
    return c.ok;
  } catch { return false; }
}

// Program penceresi açık kaldıkça sunucu da açık kalır
export function canliTut() {
  if (sunucu) new EventSource("api/canli");
}
