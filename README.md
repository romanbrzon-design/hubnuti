# Hubnutí

Aplikace do telefonu: spočítá denní kalorie podle cíle, vede deník jídla a radí, co a kolik si ještě dát.
Běží v prohlížeči, dá se přidat na plochu a funguje i bez signálu. Nemá server ani registraci.

## Co umí

- Profil (váha, výška, věk, práce, sport), údaje z chytré váhy, cíl „kolik kg za jak dlouho“.
- Přes 360 předvolených jídel, vlastní a oblíbená jídla, zkopírování předchozího dne, čárový kód, jen kalorie.
- Verdikt u každého jídla, jestli se vejde a kolik nejvýš, a tipy na další jídlo.
- Hodnocení tempa u každého cíle (klidné, svižné, na hraně, nezdravé) s návrhem klidnějšího termínu.
- Procházka: čas běží i při zhasnutém displeji, rychlost z polohy jen při zapnutém (prohlížeč ji jinak nedá). Ukládá se jen poslední bod, trasa ne.
- Pití, pohyb navíc, graf váhy s trendem, týdenní přehled skladby jídla.
- Po dvou týdnech umí zpřesnit výdej podle skutečného jídla a váhy.
- Rozpoznání jídla z fotky (nepovinné): fotí se v aplikaci, fotka se sdílením pošle do Claude a odkaz v odpovědi (`#j=…`) přinese výsledek zpátky. Bez klíče k API.

## Kde jsou data

Jen v telefonu (localStorage). Ven jde pouze fotka k rozpoznání a číslo čárového kódu (Open Food Facts), a to jen po klepnutí.

## Z čeho se počítá

| Co | Jak | Zdroj |
|---|---|---|
| Klidový výdej | Mifflin-St Jeor; se známým tukem průměr s Katch-McArdle | |
| Aktivita | násobek 1,4 až 1,95 podle práce, sport zvlášť podle hodin | [FAO](https://www.fao.org/4/Y5686e/y5686e07.htm) |
| Schodek | 7 700 kcal na kg; nejvýš 1 % váhy týdně, 30 % výdeje a 1 000 kcal | zvolená bezpečná mez |
| Klidné tempo | nejvýš 0,5 % váhy a 0,5 kg týdně a 20 % výdeje, při BMI pod 25 o třetinu méně; svižné do 1,5násobku | vlastní dělení, opřené o 0,5 až 1 kg týdně jako strop ([NICE](https://nice.org.uk/guidance/cg189/ifp/chapter/How-much-weight-should-you-lose), [evropské doporučení česky](https://archiv.szu.cz/uploads/documents/czzp/Legislativa/doporuceni_lecba_obezity_dospelych.pdf)) a o to, že pomalejší hubnutí bere víc tuku ([metaanalýza](https://pubmed.ncbi.nlm.nih.gov/32576318/)) |
| Chůze | podle rychlosti, k jídlu se přičte polovina | [Compendium 2024](https://pacompendium.com/walking/) |
| Minimum | 1 200 kcal ženy, 1 500 kcal muži | [doporučení k léčbě obezity](https://pmc.ncbi.nlm.nih.gov/articles/PMC5819889/table/T4) |
| Bílkoviny | 1,4 g/kg (nad 1,3 g/kg se svaly při hubnutí drží líp) | [metaanalýza 2024](https://pubmed.ncbi.nlm.nih.gov/39002131/) |
| Tuky, sacharidy, vláknina, voda | 30 % energie (při malém příjmu od 25 %), zbytek (aspoň 45 %), 25 g, 2,5 / 2 l včetně vody v jídle | [EFSA](https://www.efsa.europa.eu/en/press/news/nda100326) |
| Přidaný cukr, nasycené tuky, sůl | do 10 % energie, do 10 % energie, do 5 g | [WHO](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) |

Hodnoty jídel v `js/databaze.js` jsou běžné průměry na 100 g, ne opis jedné úřední tabulky. Zkouška hlídá, že kalorie
odpovídají živinám. Hotová jídla byla namátkou porovnaná s etiketami v [přehledu SZÚ](https://archiv.szu.cz/uploads/CZVP/Nutirscore_hotovky.pdf).

## Úpravy

- Jídlo se přidá jako řádek do `js/databaze.js`, popis sloupců je nahoře v souboru.
- `js/vypocty.js` výpočty, `js/app.js` obrazovky, `js/foto.js` fotka a čárový kód, `sw.js` běh bez signálu.
- `claude/fotka.html` je zdroj stránky „Jídlo z fotky“, která běží v Claude přes předplatné majitele. Je to náhradní cesta, foťák v aplikaci Claude ze stránky nejde. Adresa je v `js/foto.js`;
  výsledek vrací v adrese za `#jidlo=` a aplikace ho před zápisem ukáže k potvrzení.
- Zkoušky: `npm test`. Nic se nesestavuje, soubory se dávají na web tak, jak jsou.
