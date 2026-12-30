# Hubnutí

Aplikace do telefonu: spočítá denní kalorie podle cíle, vede deník jídla a radí, co a kolik si ještě dát.
Běží v prohlížeči, dá se přidat na plochu a funguje i bez signálu. Nemá server ani registraci.

## Co umí

- Profil (váha, výška, věk, práce, sport), údaje z chytré váhy, cíl „kolik kg za jak dlouho“.
- Přes 360 předvolených jídel, vlastní a oblíbená jídla, zkopírování předchozího dne, čárový kód, jen kalorie.
- Verdikt u každého jídla, jestli se vejde a kolik nejvýš, a tipy na další jídlo.
- Pití, pohyb navíc, graf váhy s trendem, týdenní přehled skladby jídla.
- Po dvou týdnech umí zpřesnit výdej podle skutečného jídla a váhy.
- Rozpoznání jídla z fotky (nepovinné): přes soukromou stránku v Claude, která výsledek vrátí do aplikace. Bez klíče k API.

## Kde jsou data

Jen v telefonu (localStorage). Ven jde pouze fotka k rozpoznání a číslo čárového kódu (Open Food Facts), a to jen po klepnutí.

## Z čeho se počítá

| Co | Jak | Zdroj |
|---|---|---|
| Klidový výdej | Mifflin-St Jeor; se známým tukem průměr s Katch-McArdle | |
| Aktivita | násobek 1,4 až 1,95 podle práce, sport zvlášť podle hodin | [FAO](https://www.fao.org/4/Y5686e/y5686e07.htm) |
| Schodek | 7 700 kcal na kg; nejvýš 1 % váhy týdně, 30 % výdeje a 1 000 kcal | zvolená bezpečná mez |
| Minimum | 1 200 kcal ženy, 1 500 kcal muži | [doporučení k léčbě obezity](https://pmc.ncbi.nlm.nih.gov/articles/PMC5819889/table/T4) |
| Bílkoviny | 1,4 g/kg (nad 1,3 g/kg se svaly při hubnutí drží líp) | [metaanalýza 2024](https://pubmed.ncbi.nlm.nih.gov/39002131/) |
| Tuky, sacharidy, vláknina, voda | 30 % energie, zbytek, 25 g, 2,5 / 2 l včetně vody v jídle | [EFSA](https://www.efsa.europa.eu/en/press/news/nda100326) |
| Přidaný cukr, nasycené tuky, sůl | do 10 % energie, do 10 % energie, do 5 g | [WHO](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) |

Hodnoty jídel v `js/databaze.js` jsou běžné průměry na 100 g, ne opis jedné úřední tabulky. Zkouška hlídá, že kalorie
odpovídají živinám. Hotová jídla byla namátkou porovnaná s etiketami v [přehledu SZÚ](https://archiv.szu.cz/uploads/CZVP/Nutirscore_hotovky.pdf).

## Úpravy

- Jídlo se přidá jako řádek do `js/databaze.js`, popis sloupců je nahoře v souboru.
- `js/vypocty.js` výpočty, `js/app.js` obrazovky, `js/foto.js` fotka a čárový kód, `sw.js` běh bez signálu.
- `claude/fotka.html` je zdroj stránky „Jídlo z fotky“, která běží v Claude přes předplatné majitele. Adresa je v `js/foto.js`;
  výsledek vrací v adrese za `#jidlo=` a aplikace ho před zápisem ukáže k potvrzení.
- Zkoušky: `npm test`. Nic se nesestavuje, soubory se dávají na web tak, jak jsou.
