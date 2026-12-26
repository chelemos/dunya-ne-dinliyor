// Listelerle ilgili hesaplar (tarayıcısız denenebilir: testler/birim.test.mjs).
//
// durum = { surum: 1, secili: ["TR", …], gorunum: "yan" (ülkeler yan yana) | "karma" (tek liste),
//           listeler: { TR: [{ ilk, son, sarkilar: [kimlik, …] }, …eskiden yeniye] },   ilk/son: ms; listeyi ilk ve son görüş
//           adlar: { kimlik: [başlık, kanal, alındığı an] } }

export const GUN = 24 * 60 * 60 * 1000;
export const SAKLA = 30 * GUN; // YouTube API kuralı: veri 30 günden uzun saklanmaz, ya yenilenir ya silinir

export const bosDurum = () => ({ surum: 1, secili: ["TR", "DE", "US", "DUNYA"], gorunum: "yan", listeler: {}, adlar: {} });

export const sonListe = (durum, kod) => durum.listeler[kod]?.at(-1);
export const oncekiListe = (durum, kod) => durum.listeler[kod]?.at(-2);

// Yeni hafta mı, yoksa aynı haftanın küçük düzeltmesi mi (YouTube bir videoyu çıkarınca sonraki herkes bir sıra kayar)?
// Sırası bozulmadan kalan en uzun parçaya bakılır: düzeltmede şarkıların neredeyse hepsi, yeni haftada yaklaşık yarısı.
export function ayniHafta(eski, yeni) {
  const yer = new Map(eski.map((k, i) => [k, i]));
  const uclar = [];
  for (const k of yeni) {
    const i = yer.get(k);
    if (i === undefined) continue;
    let a = 0, b = uclar.length;
    while (a < b) { const o = (a + b) >> 1; if (uclar[o] < i) a = o + 1; else b = o; }
    uclar[a] = i;
  }
  return uclar.length >= 0.9 * Math.min(eski.length, yeni.length);
}

// Alınan listeyi duruma işler. true: yeni haftanın listesi geldi (ilk kez alınan ülke sayılmaz)
export function listeEkle(durum, kod, sarkilar, simdi) {
  const hepsi = (durum.listeler[kod] ??= []);
  const son = hepsi.at(-1);
  if (son && ayniHafta(son.sarkilar, sarkilar)) {
    son.sarkilar = sarkilar;
    son.son = simdi;
    return false;
  }
  hepsi.push({ ilk: simdi, son: simdi, sarkilar });
  return hepsi.length > 1;
}

// Sıra değişimi: { yeni: true } | { fark: +3 yükseldi / -2 düştü / 0 aynı, onceki: 7 } | null (karşılaştıracak liste yok)
export function degisim(onceki, kimlik, sira) {
  if (!onceki) return null;
  const i = onceki.sarkilar.indexOf(kimlik);
  return i < 0 ? { yeni: true } : { fark: i + 1 - sira, onceki: i + 1 };
}

// Şarkıların seçili listelerdeki yerleri: Map(kimlik → [[kod, sıra], …]). Birden çok yeri olan şarkı ortaktır.
export function yerleri(durum) {
  const yerler = new Map();
  for (const kod of durum.secili) {
    sonListe(durum, kod)?.sarkilar.forEach((k, i) => {
      if (!yerler.has(k)) yerler.set(k, []);
      yerler.get(k).push([kod, i + 1]);
    });
  }
  return yerler;
}

// Bir ülkede bu sıradaki şarkının haftalık dinlenme tahmini. olcek: 1., 10. ve 100. sıranın dinlenmesi (ulkeler.js)
export function dinlenme([bir, on, yuz], sira) {
  const x = Math.log10(sira);
  return x < 1 ? bir * (on / bir) ** x : on * (yuz / on) ** (x - 1);
}

// Karma sıra: seçili ülkelerin bütün şarkıları, birlikte en çok dinlenenden en aza. YouTube sırayı verir, sayıyı vermez;
// sayı her ülkenin ölçeğinden tahmin edilir, şarkının geçtiği ülkelerinki toplanır. YouTube'un sitesindeki gerçek sayılarla
// sınandı (11-17 Aralık 2026): TR+DE'de ilk 50'nin 50'si, TR+DE+US'de 46'sı aynı; ülkeler eşit sayılsaydı 34'ü olurdu.
// Dünya geneli toplama girmez: bütün ülkeler zaten onun içinde. al: sonListe ya da oncekiListe
export function karma(durum, ulkeler, al = sonListe) {
  const puan = new Map();
  for (const kod of durum.secili) {
    const olcek = ulkeler[kod].olcek;
    if (olcek) al(durum, kod)?.sarkilar.forEach((k, i) => puan.set(k, (puan.get(k) ?? 0) + dinlenme(olcek, i + 1)));
  }
  return [...puan].sort((a, b) => b[1] - a[1]).map(([k]) => k);
}

// 30 günü geçen listeleri ve artık hiçbir listede olmayan ya da süresi geçen adları siler
export function buda(durum, simdi) {
  for (const [kod, hepsi] of Object.entries(durum.listeler)) {
    const kalan = hepsi.filter(l => simdi - l.son < SAKLA);
    if (kalan.length) durum.listeler[kod] = kalan; else delete durum.listeler[kod];
  }
  const kullanilan = new Set(Object.values(durum.listeler).flat().flatMap(l => l.sarkilar));
  for (const [k, ad] of Object.entries(durum.adlar)) {
    if (!kullanilan.has(k) || simdi - ad[2] >= SAKLA) delete durum.adlar[k];
  }
  return durum;
}

// Dosyadan gelen durumu denetler: eksik ya da bozuk bir şey programı açılmaz hâle getirmesin
export function duzelt(ham, ulkeler) {
  const d = bosDurum();
  if (!ham || ham.surum !== 1) return d;
  if (Array.isArray(ham.secili)) d.secili = [...new Set(ham.secili)].filter(k => k in ulkeler);
  if (ham.gorunum === "karma") d.gorunum = "karma";
  for (const [kod, hepsi] of Object.entries(ham.listeler ?? {})) {
    if (!(kod in ulkeler) || !Array.isArray(hepsi)) continue;
    d.listeler[kod] = hepsi.filter(l => l && Number.isFinite(l.ilk) && Number.isFinite(l.son) && Array.isArray(l.sarkilar)
      && l.sarkilar.length && l.sarkilar.every(k => typeof k === "string"));
  }
  for (const [k, ad] of Object.entries(ham.adlar ?? {})) {
    if (Array.isArray(ad) && typeof ad[0] === "string" && typeof ad[1] === "string" && Number.isFinite(ad[2])) d.adlar[k] = ad;
  }
  return d;
}
