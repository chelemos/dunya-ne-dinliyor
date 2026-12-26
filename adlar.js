// YouTube video başlığından şarkı ve sanatçı adı: "BLOK3 - KIRGINIM (Official Music Video)" → KIRGINIM / BLOK3.
// Emin olunmayan başlık bölünmez: başlık şarkı adı, kanal sanatçı olarak görünür (yanlış ad yazmaktan iyidir).
// Başlığın aslı ekranda ipucu (title) olarak durur.

const duz = s => s.replace(/[\s\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]+/g, " ").trim();
const sade = s => s.toLocaleLowerCase("tr").normalize("NFKD").replace(/ı/g, "i").replace(/[^\p{L}\p{N}]+/gu, "");

// Şarkı adına ait olmayan sözler: "Official Video", "Resmi Müzik Videosu", "Clip Officiel", "MV", "公式"…
// "Song", "Music", "Şarkı", "Full" tek başına sayılmaz: "Your Song", "Son Şarkı" kırpılmasın.
const COP = "(?:(?:music(?:al)?|m[üu]zik|musik|full)\\s+)*(?:"
  + "offici[ae]l\\p{L}*|offizielle?[srn]?|ufficiale|oficial|resmi|oficjaln\\p{L}*|официальн\\p{L}*|公式|"
  + "video(?:su|clips?)?|musikvideo|klip|clipe?|teledysk|клипа?|видео|فيديو|كليب|audio|visuali[sz]er|lyrics?|letra|"
  + "full song|(?:şarkı )?sözleri|m\\/v|mv|4k|hd|hq|teaser|премьера|релиз)";
const TEK = `(?<![\\p{L}\\p{N}])${COP}(?![\\p{L}\\p{N}])`;
const COP_VAR = new RegExp(TEK, "iu"), COP_HEPSI = new RegExp(TEK, "giu");
const SON_COP = new RegExp(`(?:[\\s\\-–—:：/|]*${TEK}[\\s\\-–—:：]*)+$`, "iu");
const BAS_COP = new RegExp(`^(?:[\\s#✓]*${TEK}\\s*)+[:：]\\s*`, "iu");
const KORU = /remix|live|canl[ıi]|akustik|acoustic|vers[iy]|(?<!\p{L})ver\.|edit|(?<!\p{L})mix|feat|(?<!\p{L})ft|session|slowed|sped|cover|remaster|perform|choreo/iu;

const yalnizCop = s => !/[\p{L}\p{N}]/u.test(s.replace(COP_HEPSI, ""));
function sonuTemizle(s) {
  const y = duz(s.replace(SON_COP, "")), atilan = s.slice(y.length).match(/[\p{L}\p{N}]+/gu) ?? [];
  const adKalmadi = / [-–—] /.test(s) && !/ [-–—] /.test(y) && atilan.length === 1; // "India.Arie - Video": şarkının adı bu
  return !y || adKalmadi ? duz(s) : y;
}
const tirnaksiz = s => s.match(/^["“”'‘’](.+)["“”'‘’]$/u)?.[1].trim() || s;
const kelimeler = s => " " + s.toLocaleLowerCase("tr").replace(/[^\p{L}\p{N}]+/gu, " ").trim() + " ";

export function kanalAdi(kanal) {
  let k = duz(kanal);
  if (/VEVO$/.test(k)) k = k.slice(0, -4).replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2");
  k = duz(k.replace(/\s+-\s+Topic$/i, "").replace(/[（(【\[]?(?:official|公式)(?: youtube)?(?: channel)?[)）】\]]?$/i, ""));
  return k || duz(kanal);
}

export function ayikla(baslik, kanal) {
  const sanatci = kanalAdi(kanal), kn = sade(sanatci), kk = kelimeler(sanatci);
  // Kanalın adı bu parçada geçiyor mu? Kısa adlar yalnız bütün kelime olarak aranır ("OM", "Divo Music" sayılmasın);
  // ayraç içi sayılmaz ("Sakla (Erhan Boraer Remix)", Erhan Boraer'in kanalında da şarkı adıdır)
  const kanalMi = s => {
    s = s.replace(/[(\[].*?[)\]]/g, " ");
    const a = sade(s), k = kelimeler(s);
    if (!a || !kn) return false;
    return a === kn || k.includes(kk) || kk.includes(k) || (kn.length > 3 && a.includes(kn)) || (a.length > 3 && kn.includes(a));
  };
  // "Zeynep Bastık & Emre Aydın" sanatçıdır, "Ashke Karan Aujla" (şarkı adı da içinde) değildir
  const kisiMi = s => kanalMi(s) && (sade(s).length <= kn.length || /[&+,×]|\s(?:x|ve|feat\.?|ft\.?)\s/iu.test(s));
  const asil = duz(baslik);
  if (/\s-\sTopic$/i.test(kanal)) return { sarki: asil, sanatci }; // YouTube'un kendi açtığı kanal: başlık yalnız şarkı adı

  // Ayraç içindeki reklam sözlerini at, "(feat. …)", "(Remix)" gibi anlamlıları bırak
  let b = asil.replace(/[(（\[【]([^()（）\[\]【】]*)[)）\]】]/g, (tam, ic) =>
    (COP_VAR.test(ic) && !KORU.test(ic)) || /^\s*prod\b/i.test(ic) ? " " : tam.replace(/[|｜]/g, "¦"));
  b = b.replace(/[「『｢]([^」』｣]*)[」』｣]/gu, (tam, ic) => yalnizCop(ic) ? " " : tam).replace(/\s[-–—](?:\s+[-–—])+\s/g, " - ");
  b = duz(b.replace(BAS_COP, "").replace(/^[^\p{L}\p{N}("“'‘「『\[#]+/u, "").replace(/\s[-–—]\s*$/, ""));

  // 「şarkı」 ya da 'şarkı' MV
  let m = b.match(/^(.*?)\s*[「『｢](.+?)[」』｣]/u);
  if (m) return { sarki: m[2], sanatci: duz(m[1].replace(/[\s/／\-–]+$/, "")) || sanatci };

  const parcalar = b.split(/\s*[|｜]\s*/).map(p => duz(p.replace(/¦/g, "|"))).filter(p => p && !yalnizCop(p)).map(sonuTemizle);
  const ilk = parcalar[0] ?? asil;

  // Sanatçı - Şarkı (tersi de olur: kanal adı hangi yandaysa sanatçı odur)
  m = ilk.match(/^(.+?)\s+[-–—]\s+(.+)$/u) ?? ilk.match(/^(.*?\p{L})[-–—]\s+(.+)$/u);
  if (m) {
    const [sol, sag] = [duz(m[1]), tirnaksiz(duz(m[2]))];
    if (yalnizCop(sol)) return { sarki: sag, sanatci }; // "#Video - …"
    return kanalMi(sag) && !kanalMi(sol) ? { sarki: tirnaksiz(sol), sanatci: sag } : { sarki: sag, sanatci: sol };
  }

  m = ilk.match(/^(.+?)\s["“'‘](.+?)["”'’](?=$|\s)(.*)$/u);
  if (m && yalnizCop(m[3])) return { sarki: m[2], sanatci: duz(m[1]) };

  // Şarkı / Sanatçı ya da Şarkı | Sanatçı: yalnız bir yanı kanal adıysa bölünür
  const yanlar = parcalar.length > 1 ? parcalar : ilk.split(/\s*／\s*|\s+\/\s+/);
  if (yanlar.length > 1) {
    const kim = yanlar.find(kisiMi), oteki = yanlar.find(p => p !== kim);
    if (kim && oteki && (parcalar.length > 1 || yanlar.length === 2)) return { sarki: tirnaksiz(oteki), sanatci: kim };
  }
  return { sarki: tirnaksiz(ilk), sanatci };
}
