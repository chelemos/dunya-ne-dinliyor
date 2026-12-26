import { ayikla } from "./adlar.js?v=0956f4c8";
import * as depo from "./depo.js?v=0956f4c8";
import { degisim, karma, listeEkle, oncekiListe, sonListe, yerleri } from "./listeler.js?v=0956f4c8";
import { ULKE, ULKELER, siteAdresi } from "./ulkeler.js?v=0956f4c8";
import { LISTE_SINIRI, adlariAl, listeAdresi, listeKur, listeyiAl, muzikAdresi, tvAdresi } from "./youtube.js?v=0956f4c8";

const SAAT = 60 * 60 * 1000;
const DENETIM_ARASI = 6 * SAAT; // açılışta ve pencereye dönünce, son denetim bundan eskiyse kendiliğinden bakılır

const bul = id => document.getElementById(id);
const alan = bul("alan"), kolonlar = bul("kolonlar"), durumYazisi = bul("durum");
const dugme = { gorunum: bul("gorunum"), ortak: bul("ortak"), sec: bul("sec"), guncelle: bul("guncelle") };
const dokunmatik = matchMedia("(pointer: coarse)").matches; // telefon, tablet
const tv = !dokunmatik && !navigator.maxTouchPoints && navigator.userAgent.includes("Android"); // Android TV: dokunmatik ekranı olmayan Android
const calAdresi = tv ? tvAdresi : muzikAdresi;
const uygulamada = tv ? "YouTube'da" : "YouTube Music'te"; // aç, açılır
const sekme = dokunmatik || tv ? null : "_blank"; // bağlantıyı uygulama açıyorsa aynı sekme: geride boş sekme kalmasın

let durum;                     // bkz. listeler.js
let mesgul = false;
let satirlar = new Map();      // kimlik → ekrandaki satırları
let sonBasilan = null;         // { kod, kimlik }
const alinamayan = new Set();  // son denemede listesi gelmeyen ülkeler

function h(etiket, ozellik = {}, ...icerik) {
  const e = document.createElement(etiket);
  for (const [ad, deger] of Object.entries(ozellik)) if (deger != null && deger !== false) e.setAttribute(ad, deger === true ? "" : deger);
  e.append(...icerik.filter(i => i != null && i !== false));
  return e;
}

const gunYaz = ms => new Date(ms).toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
const gunde = ms => `${gunYaz(ms)}'${["ta", "ta", "ta", "da", "ta", "da", "da", "ta", "de", "de", "da", "ta"][new Date(ms).getMonth()]}`; // 26 Aralık'ta
function zamanYaz(ms) {
  const saat = new Date(ms).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  const gun = t => new Date(t).toDateString();
  return gun(ms) === gun(Date.now()) ? `bugün ${saat}` : gun(ms) === gun(Date.now() - 24 * SAAT) ? `dün ${saat}` : `${gunYaz(ms)} ${saat}`;
}
const say = dizi => dizi.length < 2 ? dizi.join() : `${dizi.slice(0, -1).join(", ")} ve ${dizi.at(-1)}`;
const adlari = kodlar => say(kodlar.map(k => ULKE[k].ad));
const karmada = () => durum.gorunum === "karma";

// ---------------------------------------------------------------- ekran

const fazla = (sinif, kalan) => h("span", { class: `fazla ${sinif}`, title: kalan.map(([k, s]) => `${ULKE[k].ad} ${s}`).join(", ") }, `+${kalan.length}`);

// kod: hangi ülkenin kolonu; null: karma liste
function satirCiz(kod, kimlik, sira, onceki, yerler) {
  const ad = durum.adlar[kimlik];
  const { sarki, sanatci } = ad ? ayikla(ad[0], ad[1]) : { sarki: "Adı alınamadı", sanatci: "Yine de basıp dinleyebilirsin" };
  const d = degisim(onceki, kimlik, sira);
  const yer = yerler.get(kimlik), oteki = yer.filter(([k]) => k !== kod);
  // Karmada şarkı, en üstte olduğu ülkenin listesi içinde açılır
  const liste = kod ?? yer.filter(([k]) => ULKE[k].olcek).reduce((a, b) => b[1] < a[1] ? b : a)[0];
  const [genis, dar] = kod ? [3, 2] : [8, 4]; // yanda kaç ülke gösterilir: geniş ve dar kolonda (stil.css)
  const basilan = sonBasilan?.kimlik === kimlik && (!kod || sonBasilan.kod === kod);
  const ipucu = [ad?.[0] ?? sarki, d?.yeni ? "Listeye yeni girdi" : d && `Önceki listede ${d.onceki}. sıradaydı`, `${uygulamada} aç`].filter(Boolean).join("\n");

  const satir = h("li", { class: "satir" + (yer.length > 1 ? " ortak" : "") + (basilan ? " basilan" : ""), "data-kimlik": kimlik, "data-liste": liste },
    h("span", { class: "sira" }, h("b", {}, String(sira)),
      d?.yeni && h("small", { class: "yeni" }, "yeni"),
      d?.fark > 0 && h("small", { class: "artti" }, `▲ ${d.fark}`),
      d?.fark < 0 && h("small", { class: "azaldi" }, `▼ ${-d.fark}`)),
    h("img", { src: `https://i.ytimg.com/vi/${kimlik}/mqdefault.jpg`, alt: "", loading: "lazy", decoding: "async", width: 64, height: 36 }),
    // Dokunmatikte bağlantıyı YouTube Music uygulaması açar ve liste verilmez: uygulama, ülke listesi eklenmiş bağlantılarda basılanı
    // değil hep aynı şarkıyı açıyordu (kullanıcının telefonu, 26 Aralık 2026); tarayıcıda ve televizyonda sorun yok
    h("a", { class: "sarki", href: calAdresi(kimlik, dokunmatik ? null : ULKE[liste].liste), target: sekme, title: ipucu }, sarki),
    h("span", { class: "sanatci" }, sanatci),
    oteki.length > 0 && h("span", { class: "rozetler" },
      ...oteki.slice(0, genis).map(([k, s]) => h("button", { type: "button", class: "rozet", "data-git": k, title: `${ULKE[k].ad} listesinde ${s}. sırada, göster` }, `${ULKE[k].kisa} ${s}`)),
      oteki.length > genis && fazla("genis", oteki.slice(genis)),
      oteki.length > dar && fazla("dar", oteki.slice(dar))));
  if (!satirlar.has(kimlik)) satirlar.set(kimlik, []);
  satirlar.get(kimlik).push(satir);
  return satir;
}

// Listenin tamamını açan düğme, şarkıların üstünde. Yazısı bütün ülkelerde aynı: kolonlar yan yanayken şarkılar aynı hizada başlasın
const hepsiYazisi = adet => (adet > LISTE_SINIRI ? `İlk ${LISTE_SINIRI} şarkıyı` : "Listeyi") + ` ${uygulamada} aç`;

function kolonCiz(kod, yerler) {
  const u = ULKE[kod], l = sonListe(durum, kod), onceki = oncekiListe(durum, kod);
  const yeniSayisi = onceki ? l.sarkilar.filter(k => !onceki.sarkilar.includes(k)).length : 0;
  const bilgi = !l ? [] : !onceki ? [`${gunde(l.ilk)} alındı`] // dar kolonda span'ler gizlenir: "26 Aralık, 12 yeni"
    : [gunYaz(l.ilk), h("span", {}, `${gunde(l.ilk).slice(gunYaz(l.ilk).length)} alındı`), `, ${yeniSayisi} yeni`, h("span", {}, " şarkı")];

  const kolon = h("section", { class: "kolon", "data-kod": kod, "aria-label": `${u.ad} listesi` },
    h("header", {},
      h("h2", { title: u.ad }, u.ad),
      h("p", { title: onceki ? `Karşılaştırılan önceki liste ${gunde(onceki.ilk)} alınmıştı` : null }, ...bilgi),
      h("span", { class: "kolon-isler" },
        h("a", { href: siteAdresi(kod), target: "_blank", title: "İzlenme sayıları ve geçmiş haftalar: YouTube'un kendi sitesi" }, "İzlenmeler"),
        h("button", { type: "button", "data-kaldir": kod, title: `${u.ad} listesini kaldır`, "aria-label": `${u.ad} listesini kaldır` }, "×"))));

  if (!l) {
    kolon.append(h("p", { class: "bos" }, alinamayan.has(kod) ? "Bu liste alınamadı. İnternet bağlantını denetle, sonra Güncelle'ye bas." : "Liste alınıyor…"));
    return kolon;
  }
  // Dokunmatikte listenin sayfası açılır: orada Çal'a basılır, istenirse kitaplığa eklenir. Tarayıcıda ve televizyonda hemen çalmaya başlar
  kolon.append(
    h("div", { class: "hepsi" }, h("a", { href: dokunmatik ? listeAdresi(u.liste) : calAdresi(l.sarkilar[0], u.liste), target: sekme,
      "data-kimlik": l.sarkilar[0], "data-liste": u.liste, "data-ad": u.ad, title: `${u.ad} listesi baştan sona` }, hepsiYazisi(l.sarkilar.length))),
    h("ol", {}, ...l.sarkilar.map((k, i) => satirCiz(kod, k, i + 1, onceki, yerler))));
  if (l.sarkilar.length < 100) {
    kolon.append(h("p", { class: "eksik" }, `YouTube'un çalma listesinde bu hafta ${l.sarkilar.length} şarkı var. `
      + "Eksik olandan sonraki şarkılar resmî sıralamadakinden biraz üstte görünür."));
  }
  return kolon;
}

// Karma: seçili ülkelerin bütün şarkıları tek listede (sıranın hesabı: listeler.js, karma)
function karmaCiz(yerler) {
  const ulkeler = durum.secili.filter(k => ULKE[k].olcek), gelmeyen = ulkeler.filter(k => !sonListe(durum, k));
  const dunya = durum.secili.length > ulkeler.length;
  const kolon = h("section", { class: "kolon karma" + (mesgul ? " araniyor" : ""), "aria-label": "Karma liste" },
    h("header", {}, h("h2", {}, "Karma liste"), h("p", {}, adlari(ulkeler))));
  if (ulkeler.length < 2) {
    kolon.append(h("p", { class: "bos" }, "Karma liste için Ülke seç'ten en az iki ülke seç." + (dunya ? " Dünya geneli sayılmaz, bütün ülkeler zaten onun içinde." : "")));
    return kolon;
  }
  if (gelmeyen.length === ulkeler.length) {
    kolon.append(h("p", { class: "bos" }, mesgul ? "Listeler alınıyor…" : "Listeler alınamadı. İnternet bağlantını denetle, sonra Güncelle'ye bas."));
    return kolon;
  }
  const onceki = ulkeler.every(k => oncekiListe(durum, k)) ? { sarkilar: karma(durum, ULKE, oncekiListe) } : null;
  kolon.append(
    h("div", { class: "hepsi" }, h("a", { id: "karma-hepsi", target: sekme, "data-ad": "Karma liste" }), // içi: hepsiniYenile
      h("p", {}, h("b", {}, "En çok dinlenenden en aza doğru."), " Bu sıra YouTube'un değil, programın tahmini."
        + (dunya ? " Dünya geneli toplama girmez, sırası yanda yazar." : "")
        + (gelmeyen.length && !mesgul ? ` ${adlari(gelmeyen)} listesi alınamadığı için karmada yok.` : "")
        + (tv ? "" : " Açılan liste geçicidir; saklamak istersen YouTube Music'te, sıradaki şarkıların üstündeki Kaydet'e bas."))),
    h("ol", {}, ...karma(durum, ULKE).map((k, i) => satirCiz(null, k, i + 1, onceki, yerler))));
  return kolon;
}

function ciz() {
  const yerler = yerleri(durum), ortakSayisi = [...yerler.values()].filter(y => y.length > 1).length;
  satirlar = new Map();
  kolonlar.style.setProperty("--adet", karmada() ? 1 : durum.secili.length || 1);
  kolonlar.replaceChildren(...(karmada() ? [karmaCiz(yerler)]
    : durum.secili.length ? durum.secili.map(kod => kolonCiz(kod, yerler))
    : [h("p", { class: "bos" }, "Karşılaştırmak için Ülke seç'e bas.")]));
  for (const d of dugme.gorunum.children) d.setAttribute("aria-pressed", d.dataset.gorunum === durum.gorunum);
  dugme.ortak.hidden = !ortakSayisi;
  dugme.ortak.querySelector("b").textContent = ortakSayisi;
  if (dugme.ortak.hidden) ortakGoster(false);
  dugme.guncelle.disabled = mesgul || !durum.secili.length;
  hepsiniYenile();
}

function ortakGoster(acik) {
  dugme.ortak.setAttribute("aria-pressed", acik);
  kolonlar.classList.toggle("yalniz-ortak", acik);
  hepsiniYenile();
}

const kaydirma = { yan: [0, 0], karma: [0, 0] }; // her görünüm kaldığı yerden sürsün
function gorunumSec(yeni) {
  if (yeni === durum.gorunum) return;
  kaydirma[durum.gorunum] = [alan.scrollLeft, alan.scrollTop];
  durum.gorunum = yeni;
  ciz();
  alan.scrollTo(...kaydirma[yeni]);
  depo.kaydet(durum);
}

// ---------------------------------------------------------------- karmanın hepsini açmak

// Karmanın YouTube'da hazır listesi yok: ekranda görünen sıradan geçici bir liste kurulur (youtube.js, listeKur), 1-2 saniye sürer.
// Telefon ve tablette uygulamayı en güvenli, hazır bir bağlantıya dokunmak açtığı için liste karma görünür görünmez kurulur. Bilgisayarda ve
// televizyonda beklemeden sonra da açılıyor: orada düğmeye basılınca kurulur.
const LISTE_OMRU = 2 * SAAT; // kurulan listeler en az 3 saat çaldı; daha eskisi yeniden kurulur
const kurulanlar = new Map(); // ekrandaki sıra → { liste, an }: kurulan geçici listeler
let kuruluyor = null;         // bir liste kurulurken onun sözü
let basilanAn = 0;            // bağlantı hazır olmadan düğmeye basıldıysa ne zaman

const gorunenSatirlar = () => [...kolonlar.querySelectorAll(kolonlar.matches(".yalniz-ortak") ? ".satir.ortak" : ".satir")];
const gorunenSira = () => gorunenSatirlar().slice(0, LISTE_SINIRI).map(s => s.dataset.kimlik);

// Düğmeyi ekrandaki sıraya uydurur
function hepsiniYenile() {
  const d = bul("karma-hepsi");
  if (!d) return;
  const sira = gorunenSira(), k = kurulanlar.get(sira.join()), hazir = k && Date.now() - k.an < LISTE_OMRU;
  d.textContent = hepsiYazisi(gorunenSatirlar().length);
  d.hidden = sira.length < 2; // süzgeçte tek şarkı kaldıysa liste gerekmez
  d.href = hazir ? calAdresi(sira[0], k.liste) : "#";
  d.dataset.kimlik = sira[0];
  d.dataset.liste = hazir ? k.liste : "";
  if (dokunmatik && !hazir && sira.length > 1) setTimeout(hepsiniKur); // hemen değil: açılışta önce güncelleme başlayabilir
}

async function hepsiniKur() {
  if (mesgul || kuruluyor || document.hidden || !bul("karma-hepsi")) return; // listeler yenileniyorsa bitince ekran yeniden çizilir
  const sira = gorunenSira();
  bul("alici-ulke").textContent = "Karma liste";
  bul("alici").hidden = false;
  kuruluyor = listeKur(sira, bul("alici-kutu")).catch(hata => console.warn("karma", hata));
  const liste = await kuruluyor;
  kuruluyor = null;
  bul("alici").hidden = true;
  if (liste) {
    kurulanlar.set(sira.join(), { liste, an: Date.now() });
    hepsiniYenile();
  }
  const d = bul("karma-hepsi");
  if (basilanAn && d) { // beklerken basılmıştı. Tarayıcı dokunuşu 5 saniye geçerli sayıyor, geçtiyse yeniden basılır
    if (!liste) yaz("Liste hazırlanamadı. İnternet bağlantını denetle, sonra düğmeye yeniden bas.");
    else if (d.dataset.liste && (tv || depo.sunucu || Date.now() - basilanAn < 5000)) hepsiniAc(d);
    else yaz("Liste hazır, düğmeye yeniden bas.");
  }
  basilanAn = 0;
}

async function hepsiniAc(d) {
  yaz(`${uygulamada} açılıyor: ${d.dataset.ad}`);
  if (depo.sunucu && await depo.muzikPenceresi(d.dataset.kimlik, d.dataset.liste)) return;
  if (sekme) window.open(d.href, sekme); else location.href = d.href;
}

let yaziSuresi;
function yaz(yazi, gecici = true) {
  clearTimeout(yaziSuresi);
  durumYazisi.replaceChildren(...[yazi].flat());
  if (gecici) yaziSuresi = setTimeout(denetimYaz, 12000);
}
function denetimYaz() {
  const anlar = durum.secili.map(k => sonListe(durum, k)?.son).filter(Boolean);
  const tanim = "YouTube'da haftanın en popüler 100 şarkısı";
  yaz(anlar.length ? [h("span", { class: "tanim" }, tanim + ". "), `Son denetim: ${zamanYaz(Math.min(...anlar))}`] : tanim, false);
}

// ---------------------------------------------------------------- güncelleme

async function guncelle(kodlar) {
  if (mesgul || !kodlar.length) return;
  mesgul = true;
  dugme.guncelle.disabled = dugme.sec.disabled = true;
  dugme.guncelle.textContent = "Güncelleniyor…";
  const yenilenen = [], isler = [], ilkKez = kodlar.some(k => !sonListe(durum, k));
  let internetYok = false, ustUste = 0;
  await kuruluyor; // karmanın listesi de aynı kutuda kuruluyor
  bul("alici").hidden = false;
  kolonlar.querySelector(".karma")?.classList.add("araniyor");

  for (const [i, kod] of kodlar.entries()) {
    bul("alici-ulke").textContent = kodlar.length > 1 ? `${ULKE[kod].ad} (${i + 1}/${kodlar.length})` : ULKE[kod].ad;
    yaz(`${ULKE[kod].ad} listesine bakılıyor…`, false);
    const kolon = kolonlar.querySelector(`[data-kod="${kod}"]`);
    kolon?.classList.add("araniyor");
    try {
      const sarkilar = await listeyiAl(ULKE[kod].liste, bul("alici-kutu"));
      ustUste = 0;
      alinamayan.delete(kod);
      isler.push(adlariTamamla(sarkilar).then(() => {
        if (listeEkle(durum, kod, sarkilar, Date.now())) yenilenen.push(ULKE[kod].ad);
        ciz();
      }));
    } catch (hata) {
      console.warn(kod, hata);
      alinamayan.add(kod);
      internetYok = hata.message === "internet";
      if (internetYok || ++ustUste === 2) { // ötekileri de tek tek bekletme
        kodlar.slice(i).forEach(k => alinamayan.add(k));
        break;
      }
    } finally {
      kolon?.classList.remove("araniyor");
    }
  }
  bul("alici").hidden = true;
  await Promise.all(isler);

  mesgul = false;
  dugme.sec.disabled = false;
  dugme.guncelle.textContent = "Güncelle";
  ciz();
  const kaydoldu = await depo.kaydet(durum);
  const gelmeyen = kodlar.filter(k => alinamayan.has(k)).map(k => ULKE[k].ad);
  if (internetYok) yaz("YouTube'a bağlanılamadı. İnternet bağlantını denetle, sonra Güncelle'ye bas.");
  else if (gelmeyen.length) yaz(`${say(gelmeyen)} listesi alınamadı. Biraz sonra yeniden Güncelle'ye bas.`);
  else if (!kaydoldu) yaz("Listeler geldi ama kaydedilemedi; program kapanınca kaybolur.");
  else if (yenilenen.length) yaz(`Yeni hafta geldi: ${say(yenilenen)}`);
  else yaz(ilkKez ? "Listeler alındı. Bir şarkıya basınca " + uygulamada + " açılır." : "Listeler güncel, yeni hafta henüz yayımlanmamış.");
}

async function adlariTamamla(kimlikler) {
  const simdi = Date.now();
  const gelen = await adlariAl(kimlikler.filter(k => !durum.adlar[k]));
  for (const [k, ad] of Object.entries(gelen)) durum.adlar[k] = [...ad, simdi];
}

function gerekenleriGuncelle() {
  if (document.hidden) return; // oynatıcı görünmeden çalıştırılmaz; pencereye dönülünce bakılır
  guncelle(durum.secili.filter(k => !(Date.now() - sonListe(durum, k)?.son < DENETIM_ARASI)));
}

// ---------------------------------------------------------------- dokunuşlar

// Karmada basılan şarkıdan sonra çalınacaklar: ekranda görünen sıra (YouTube en çok 50 şarkı alıyor)
function karmaSirasi(satir) {
  const sira = gorunenSatirlar();
  return sira.slice(sira.indexOf(satir)).slice(0, 50).map(s => s.dataset.kimlik);
}

async function cal(baglanti) {
  const satir = baglanti.closest(".satir"), { kimlik, liste } = satir.dataset;
  kolonlar.querySelector(".basilan")?.classList.remove("basilan");
  satir.classList.add("basilan");
  sonBasilan = { kod: liste, kimlik };
  if (!depo.sunucu) return;
  yaz(`YouTube Music'te açılıyor: ${baglanti.textContent}`);
  if (!await depo.muzikPenceresi(kimlik, ULKE[liste].liste, karmada() ? karmaSirasi(satir) : undefined)) window.open(baglanti.href, "_blank");
}

kolonlar.addEventListener("click", e => {
  const baglanti = e.target.closest("a.sarki");
  if (baglanti) {
    // Bilgisayarda müzik penceresini sunucu açar. Ctrl ile tıklama ve telefon/tablet: olağan bağlantı (YouTube Music uygulaması)
    if (depo.sunucu && !e.ctrlKey && !e.metaKey && !e.shiftKey) e.preventDefault();
    else if (depo.sunucu) return;
    cal(baglanti);
    return;
  }
  const hepsi = e.target.closest(".hepsi a");
  if (hepsi) {
    if (hepsi.id === "karma-hepsi") hepsiniYenile(); // sayfa saatlerdir açıksa geçici listenin süresi geçmiştir
    if (!hepsi.dataset.liste) { // karma: liste daha kurulmadı
      e.preventDefault();
      basilanAn = Date.now();
      hepsiniKur();
      yaz(mesgul ? "Listeler yenileniyor, bitince yeniden bas." : "Hazırlanıyor, birazdan açılacak…");
    } else if (depo.sunucu && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      e.preventDefault();
      hepsiniAc(hepsi);
    }
    return;
  }
  const git = e.target.closest("[data-git]");
  if (git) {
    const { kimlik } = git.closest(".satir").dataset, atla = karmada() || matchMedia("(prefers-reduced-motion: reduce)").matches;
    gorunumSec("yan"); // karmadan basıldıysa ülkeler yan yana açılır, o ülkedeki yerine gidilir
    const hedef = kolonlar.querySelector(`[data-kod="${git.dataset.git}"] [data-kimlik="${kimlik}"]`);
    hedef?.scrollIntoView({ block: "center", inline: "nearest", behavior: atla ? "auto" : "smooth" });
    hedef?.querySelector("a").focus({ preventScroll: true });
    return;
  }
  const kaldir = e.target.closest("[data-kaldir]");
  if (kaldir && !mesgul) {
    durum.secili = durum.secili.filter(k => k !== kaldir.dataset.kaldir);
    ciz();
    denetimYaz();
    depo.kaydet(durum);
  }
});

// Üstüne gelinen (ya da odaklanılan) şarkı öteki ülkelerde de parlar
let parlayan = null;
function parlat(kimlik) {
  if (kimlik === parlayan) return;
  satirlar.get(parlayan)?.forEach(s => s.classList.remove("es"));
  parlayan = kimlik;
  const esler = satirlar.get(kimlik);
  if (esler?.length > 1) esler.forEach(s => s.classList.add("es"));
}
for (const olay of ["pointerover", "focusin"]) kolonlar.addEventListener(olay, e => parlat(e.target.closest(".satir")?.dataset.kimlik ?? null));
kolonlar.addEventListener("pointerleave", () => parlat(null));

dugme.gorunum.addEventListener("click", e => { if (e.target.dataset.gorunum) gorunumSec(e.target.dataset.gorunum); });
dugme.ortak.addEventListener("click", () => {
  ortakGoster(dugme.ortak.getAttribute("aria-pressed") !== "true");
  alan.scrollTo({ top: 0 });
});
dugme.guncelle.addEventListener("click", () => guncelle([...durum.secili]));

// Ülke seçici: seçimler pencere kapanınca uygulanır
const secici = bul("secici"), ara = bul("ara");
let secim = [];
const sadeAd = s => s.toLocaleLowerCase("tr").normalize("NFKD").replace(/ı/g, "i").replace(/[^a-z]/g, "");
bul("ulkeler").append(...ULKELER.map(u => h("label", { "data-ara": sadeAd(u.ad) + " " + u.kod.toLowerCase() },
  h("input", { type: "checkbox", value: u.kod }), h("span", {}, u.ad))));

const adetYaz = () => { bul("secili-adet").textContent = secim.length ? `${secim.length} ülke seçili` : "Hiç ülke seçili değil"; };
dugme.sec.addEventListener("click", () => {
  secim = [...durum.secili];
  for (const k of bul("ulkeler").querySelectorAll("input")) k.checked = secim.includes(k.value);
  ara.value = "";
  suz();
  adetYaz();
  secici.returnValue = "";
  secici.showModal();
  if (!dokunmatik && !tv) ara.focus(); // ekran klavyesi kendiliğinden açılmasın
});
function suz() {
  const aranan = sadeAd(ara.value);
  for (const l of bul("ulkeler").children) l.hidden = !l.dataset.ara.includes(aranan);
}
ara.addEventListener("input", suz);
ara.addEventListener("keydown", e => {
  if (e.key !== "Enter") return;
  e.preventDefault(); // Enter pencereyi kapatmasın: tek ülke kaldıysa onu seçsin
  const kalan = [...bul("ulkeler").children].filter(l => !l.hidden);
  if (kalan.length === 1) { kalan[0].click(); ara.select(); }
});
bul("ulkeler").addEventListener("change", e => {
  secim = e.target.checked ? [...secim, e.target.value] : secim.filter(k => k !== e.target.value);
  adetYaz();
});
secici.addEventListener("click", e => { if (e.target === secici) secici.close(); }); // dışına basınca kapan
secici.addEventListener("close", () => {
  if (secim.join() === durum.secili.join()) return;
  durum.secili = secim;
  ciz();
  denetimYaz();
  depo.kaydet(durum);
  gerekenleriGuncelle();
});

// Televizyonda kumandanın imleci ekranın kenarına dayanınca tarayıcı (TV Bro) altındaki yeri fare tekerleğiyle kaydırıyor: sağ-sol ters
// geliyor, imleç başlığın ya da ülke penceresinin kenarındaysa hiçbir şey kaymıyor. Ekrandaki listeyi imlecin gittiği yöne biz kaydırıyoruz.
if (tv) {
  let x = NaN, gidis = 0, an = -Infinity;
  let cevir = -1; // imlecin gidişinden öğrenilir: tarayıcı bir gün yönü düzeltirse burası kendiliğinden uyar
  addEventListener("pointermove", e => {
    const fark = Math.sign(e.clientX - x); // ilk harekette NaN
    if (fark) [gidis, an] = [fark, e.timeStamp];
    x = e.clientX;
  });
  addEventListener("wheel", e => {
    e.preventDefault(); // yukarı-aşağıda da: tarayıcı kaydırmaya bir başlarsa hemen ardından gelen sağ-solu da kendisi, ters kaydırıyor
    if (e.deltaX && Math.abs(e.timeStamp - an) < 100) cevir = gidis * Math.sign(e.deltaX); // sayfa takılınca eski tekerlek yeni hareketten sonra gelebiliyor
    (secici.open ? bul("ulkeler") : alan).scrollBy(cevir * e.deltaX, e.deltaY);
  }, { passive: false });
}

document.addEventListener("visibilitychange", () => {
  if (!durum || document.hidden) return;
  hepsiniYenile(); // saatler sonra dönüldüyse geçici listenin süresi geçmiştir
  gerekenleriGuncelle();
});

// ---------------------------------------------------------------- açılış

durum = await depo.yukle();
depo.canliTut();
ciz();
denetimYaz();
gerekenleriGuncelle();
