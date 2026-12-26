// "YouTube Music Global Charts" kanalının haftalık "En Popüler 100 Şarkı" çalma listeleri.
// Kaynak: https://www.youtube.com/channel/UCrKZcyOJVWnJ60zM1XWllNw/playlists (26 Aralık 2026'da kanal sayfasından alındı).
// Biçim: ülke kodu, Türkçe ad, çalma listesi, dinlenme ölçeği. YouTube yeni bir ülke eklerse buraya bir satır eklemek yeter.
// Ölçek: o ülkede 1., 10. ve 100. sıradaki şarkı haftada yaklaşık kaç bin kez dinleniyor (kworb.net, Kasım 2026;
// araclar/olcek.py yazar). Yalnız karma sırada ülkelerin büyüklüğünü hesaba katmak için, ekranda gösterilmez.
const SATIRLAR = `
DUNYA|Dünya geneli|PL4fGSI1pDJn6puJdseH2Rt9sMvt9E2M4i
DE|Almanya|PL4fGSI1pDJn6KpOXlp0MH8qA9tngXaUJ-|1200/450/150
US|Amerika Birleşik Devletleri|PL4fGSI1pDJn6O1LS0XSdF3RyO0Rq_LDeI|5000/2200/930
AR|Arjantin|PL4fGSI1pDJn4Kd7YEG9LbUqvt64PLs9Fo|4100/2100/710
AU|Avustralya|PL4fGSI1pDJn7xvYy-bP6UFeG5tITQgScd|520/210/68
AT|Avusturya|PL4fGSI1pDJn6fFTVP30alDfSDAkEtHaNr|130/56/24
BE|Belçika|PL4fGSI1pDJn64Up8Ds5BXizLBFZ922jHj|260/84/32
AE|Birleşik Arap Emirlikleri|PL4fGSI1pDJn71VxNxT-PpECxHCVv8T-oX|570/200/62
BO|Bolivya|PL4fGSI1pDJn5Vi4RJX33LnETbjMhmPc9V|820/470/170
BR|Brezilya|PL4fGSI1pDJn7rGBE8kEC0CqTa1nMh9AKB|18000/4400/1600
CZ|Çekya|PL4fGSI1pDJn5wV1AgglmIN_8okwTkz9WT|480/110/44
DK|Danimarka|PL4fGSI1pDJn51jFsgXEIR7WdKBychJiMU|75/29/11
DO|Dominik Cumhuriyeti|PL4fGSI1pDJn4C36SQoHh9fII-EXde2i3k|1900/900/160
EC|Ekvador|PL4fGSI1pDJn7K4bdLZJ5GppzLDAihF58q|1200/680/210
SV|El Salvador|PL4fGSI1pDJn6ALv-WRypOl0nGaLgtW6nC|350/210/75
ID|Endonezya|PL4fGSI1pDJn5ObxTlEPlkkornHXUiKX1z|12000/4100/1300
EE|Estonya|PL4fGSI1pDJn7uCBUO9GemJda1xfqmvV7_|57/23/6.1
PH|Filipinler|PL4fGSI1pDJn4TGgtEDLeFOonvba_jrsdc|5600/2700/870
FI|Finlandiya|PL4fGSI1pDJn4T5TECl_90hfJsPUu1yi2y|95/39/11
FR|Fransa|PL4fGSI1pDJn7bK3y1Hx-qpHBqfr6cesNs|2000/890/240
GT|Guatemala|PL4fGSI1pDJn7NCQ_U0nwlhidgZ8E3uBQw|800/510/190
ZA|Güney Afrika|PL4fGSI1pDJn7xvqMZR_9OgljLcMQpuKXN|3100/970/220
KR|Güney Kore|PL4fGSI1pDJn6jXS_Tv_N9B8Z0HTRVJE0m|9800/2200/410
IN|Hindistan|PL4fGSI1pDJn4pTWyM3t61lOyZ6_4jcNOw|32000/16000/3900
NL|Hollanda|PL4fGSI1pDJn7CXu1B1U0lYQ0qfPB9TVfa|280/110/34
HN|Honduras|PL4fGSI1pDJn5ZVtAKP9-OKnn09CJ-Znpt|500/320/120
HK|Hong Kong|PL4fGSI1pDJn4jXaIjA8PNyOkIBmMWjNF9|270/150/47
GB|İngiltere|PL4fGSI1pDJn6_f5P3MnzXg9l3GDfnSlXa|1700/460/140
IE|İrlanda|PL4fGSI1pDJn5S_UFt83P-RlBC4CR3JYuo|130/46/17
ES|İspanya|PL4fGSI1pDJn6sMPCoD7PdSlEgyUylgxuT|1500/650/160
IL|İsrail|PL4fGSI1pDJn4ECcNLNscMAPND-Degbd5N|2100/580/79
SE|İsveç|PL4fGSI1pDJn7S_JFSuBHol2RH9WphaqzS|120/43/15
CH|İsviçre|PL4fGSI1pDJn6Nhmcqn4xr769wwoMmS3DI|150/54/21
IT|İtalya|PL4fGSI1pDJn5JiDypHxveEplQrd7XQMlX|1300/680/160
IS|İzlanda|PL4fGSI1pDJn6pwJw_mb31TUqc9C_gpskG|3.8/2/0.86
JP|Japonya|PL4fGSI1pDJn4-UIb6RKHdxam-oAUULIGB|7200/2800/510
CA|Kanada|PL4fGSI1pDJn57Q7WbODbmXjyjgXi0BTyD|690/300/110
KE|Kenya|PL4fGSI1pDJn7z-3xqv1Ujjobcy2pjpZAA|1500/480/150
CO|Kolombiya|PL4fGSI1pDJn6CW97F1vSZOkoU7k7VsYk9|3400/1500/530
CR|Kosta Rika|PL4fGSI1pDJn6U9fUfBkfy3uyXE7Rtvo4b|310/190/65
LU|Lüksemburg|PL4fGSI1pDJn4ie_xg2ndQYSEeZrFYvkQf|16/4.8/2
HU|Macaristan|PL4fGSI1pDJn6K3QY1nHyhOGQqNCBGbMKi|1100/400/66
MY|Malezya|PL4fGSI1pDJn75jVGfyUmvCNB21v_Z4-b-|2100/660/210
MX|Meksika|PL4fGSI1pDJn6fko1AmNa_pdGPZr5ROFvd|8500/4600/1300
EG|Mısır|PL4fGSI1pDJn510j-1L8bMgKTyeRwPrXWY|3900/1000/320
NG|Nijerya|PL4fGSI1pDJn6Au0oeuQPsd1iFyiU8Br9I|650/290/66
NI|Nikaragua|PL4fGSI1pDJn7eCAxG3AuCuottnW_D5C5w|320/170/63
NO|Norveç|PL4fGSI1pDJn7ywehQhyuuPWo3ayrdSOHn|85/24/7.7
PA|Panama|PL4fGSI1pDJn4G4B-V4UTrxD7l5mE9cPS-|270/150/38
PY|Paraguay|PL4fGSI1pDJn5G0B8V2PSgs7O9EA4gF5m_|650/250/80
PE|Peru|PL4fGSI1pDJn4k5jOJjYpq8pluME-gNAnh|2600/1100/370
PL|Polonya|PL4fGSI1pDJn68fmsRw9f6g-NzU5UA45v1|2200/790/230
PT|Portekiz|PL4fGSI1pDJn7H0X0bZN4C-I6YeldOvPku|420/190/46
RO|Romanya|PL4fGSI1pDJn5G2T6hrqwSS7ajUA7y4S5l|2000/900/220
RU|Rusya|PL4fGSI1pDJn5C8dBiYt0BTREyCHbZ47qc|860/270/90
RS|Sırbistan|PL4fGSI1pDJn79dpGvfySMY9w43BluD4lI|620/300/58
SG|Singapur|PL4fGSI1pDJn4o2QztY4I1iUtmlVWVp8Ta|190/71/23
SA|Suudi Arabistan|PL4fGSI1pDJn7xNK-XdqvCsqa7I8Nx3IyW|3500/730/230
CL|Şili|PL4fGSI1pDJn777t00zYu_BKjXHUdhkXH9|1100/630/230
TZ|Tanzanya|PL4fGSI1pDJn4CI0qH2JZYs2qGXo1itpCG|680/270/49
TH|Tayland|PL4fGSI1pDJn5gHpWhR17s41BbppFJFf08|6400/2600/830
TW|Tayvan|PL4fGSI1pDJn68Qgd3kW_hKrqMhxAHz62W|1400/560/180
TR|Türkiye|PL4fGSI1pDJn5tdVDtIAZArERm_vv4uFCR|12000/5100/760
UG|Uganda|PL4fGSI1pDJn56127QXqxGADbedOpL5z5R|410/140/38
UA|Ukrayna|PL4fGSI1pDJn4E_HoW5HB-w5vFPkYfo3dB|1700/670/170
UY|Uruguay|PL4fGSI1pDJn5caN5mlO8NWCPSyuHkQANg|270/210/53
VN|Vietnam|PL4fGSI1pDJn4bRKr6tjRWaGlqRg_zY_is|3700/1800/580
NZ|Yeni Zelanda|PL4fGSI1pDJn6SZ8psSiS6j-QgUACJK4gC|120/41/15
ZW|Zimbabve|PL4fGSI1pDJn7PWidyUayXX6-josrejRMG|530/190/25
`;

export const ULKELER = SATIRLAR.trim().split("\n").map(s => {
  const [kod, ad, liste, olcek] = s.split("|");
  return { kod, ad, liste, olcek: olcek?.split("/").map(Number), kisa: kod === "DUNYA" ? "Dünya" : kod };
});

export const ULKE = Object.fromEntries(ULKELER.map(u => [u.kod, u]));

// Resmî sitedeki aynı liste: haftalık izlenme sayıları ve geçmiş haftalar orada
export const siteAdresi = kod =>
  `https://charts.youtube.com/charts/TopSongs/${kod === "DUNYA" ? "global" : kod.toLowerCase()}/weekly`;
