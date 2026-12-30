// Databáze jídel. Hodnoty jsou na 100 g (u nápojů na 100 ml) HOTOVÉHO jídla, tak jak se jí,
// jen kategorie Suroviny na vaření je v syrovém stavu.
// Jsou to běžné průměrné hodnoty; konkrétní výrobek nebo restaurace se může lišit.
//
// Sloupce: název | kcal | bílkoviny | sacharidy | cukry | volné cukry | tuky | nasycené | vláknina | sůl | porce | značky
// Volné cukry = přidaný cukr, med, džusy (ne cukr přirozeně v ovoci, zelenině a mléce).
// Porce: "název=gramy", oddělené středníkem; první je výchozí.
// Značky: s = vhodná svačina k doporučení, h = vhodné hlavní jídlo k doporučení, r = snídaně k doporučení

const TEXT = {
'Hlavní jídla': `
Svíčková na smetaně s knedlíkem|155|7.5|18|3.5|1|5.8|2.8|1.3|0.9|porce=500;malá porce=350
Svíčková na smetaně bez knedlíku|125|11|6|3.5|1|6.4|3.2|0.8|0.9|porce=300
Hovězí guláš s knedlíkem|148|8.8|17.5|1.7|0.2|4.4|1.7|1.4|1.1|porce=450;malá porce=320
Hovězí guláš bez přílohy|125|12.5|5|1.5|0.2|6|2.2|0.8|1.2|porce=250|h
Vepřo knedlo zelo|185|9|17|3|1.5|8.8|3.2|1.6|1|porce=500;malá porce=350
Rajská omáčka s masem a knedlíkem|145|7.5|20|5|2.5|3.8|1.3|1.3|0.9|porce=500
Koprová omáčka s masem a knedlíkem|150|7.5|18.5|3|1|5|2.4|1.1|0.9|porce=500
Smažený kuřecí řízek|250|20|14|0.8|0.3|12.5|2|0.8|1.1|kus=150;malý kus=100
Smažený vepřový řízek|275|18.5|14|0.8|0.3|16|3.6|0.8|1.1|kus=150;malý kus=100
Smažený řízek s bramborovým salátem|215|9.5|14.5|1.5|0.6|13|2.2|1.2|1|porce=400
Smažený řízek s bramborem|180|10.5|15|0.9|0.2|8.4|1.8|1.3|0.8|porce=400
Smažený sýr|330|17|16|1.2|0.4|22|10.5|0.8|1.7|kus=130
Smažený sýr s hranolkami a tatarkou|300|9|21|1.3|0.5|19.8|6|1.8|1.2|porce=400
Smažený květák|190|5.5|16|2.2|0.3|11.5|1.7|2.2|0.9|porce=250
Pečené kuřecí stehno s kůží|215|24|0.5|0.2|0|13|3.6|0|0.9|stehno=180;půlka=350
Kuřecí prsa přírodní|150|29|0.5|0.2|0|3.6|0.8|0|0.9|plátek=130;velký plátek=200|h
Grilované kuře s rýží a zeleninou|130|12|15|1.5|0|2.3|0.5|1|0.7|porce=400|h
Kuřecí na paprice s těstovinou|150|9.5|17|2|0.2|4.8|2.2|1|0.8|porce=450
Kuřecí na paprice s knedlíkem|160|9|20|2.2|0.2|4.7|2.1|1.2|0.9|porce=450
Kuře na kari s rýží|145|9|17.5|1.5|0.2|4.3|2|1|0.8|porce=450
Vepřové výpečky|290|21|1.5|0.5|0|22|8|0.2|1.2|porce=150
Vepřová panenka přírodní|155|26|0.5|0.2|0|5.3|1.8|0|0.8|porce=150|h
Vepřová krkovice grilovaná|265|22|0.5|0.2|0|19.5|7|0|1.2|plátek=150
Hovězí na česneku se špenátem a bramborem|125|9.5|10.5|0.8|0|4.8|1.7|1.8|0.8|porce=450|h
Hovězí steak|190|28|0|0|0|8.5|3.5|0|0.8|porce=200|h
Plněný paprikový lusk s rýží|130|6|16|4|1.8|4.5|1.6|1.4|0.8|porce=450
Sekaná pečená|250|14|9|1|0.2|17.5|6.5|0.6|1.7|plátek=100
Karbanátek smažený|260|15.5|12|1|0.2|16.8|5.5|0.7|1.4|kus=100
Holandský řízek|265|17|8.5|0.8|0.2|18|7.5|0.5|1.5|kus=130
Čevabčiči|245|16|3|0.8|0|18.7|7.5|0.4|1.8|porce=150
Segedínský guláš s knedlíkem|150|7.5|16|2.5|0.5|6.2|2.6|1.8|1|porce=500
Čočka na kyselo s vejcem|135|8.5|15|1.5|0.6|4.2|1|4.2|0.8|porce=400|h
Hrachová kaše s cibulkou|135|7.5|17|1.5|0|4|1.2|4.5|0.7|porce=350
Fazole na kyselo nebo s rajčaty|115|6|16|3.5|1.2|2.5|0.4|5|0.8|porce=350|h
Halušky s brynzou a slaninou|215|7.5|23|1|0|10|5|1.3|1.3|porce=400
Halušky se zelím|165|5|23|2.2|0.5|5.6|2|1.8|1.1|porce=400
Šunkofleky zapečené|180|10|17|1|0|8|3|1|1.3|porce=350
Bramborák|225|4.5|26|1.2|0|11.5|1.8|2.2|1.3|kus=100;velký kus=200
Francouzské brambory|150|6|13.5|1.2|0|8|3|1.4|1.1|porce=400
Zapečené těstoviny se sýrem a zeleninou|165|7.5|19|2|0|6.4|3|1.6|0.9|porce=350
Rizoto s kuřecím masem|150|8.5|20|1.2|0|3.8|1.4|0.9|0.9|porce=400
Rizoto zeleninové|130|4|21|1.8|0|3.3|1.4|1.4|0.8|porce=400
Špagety boloňské|140|7.5|17|2.8|0.4|4.5|1.6|1.5|0.7|porce=400
Špagety carbonara|225|9.5|23|1|0|10.3|4.4|1.2|1.1|porce=350
Těstoviny s rajčatovou omáčkou|125|4.3|21.5|3.2|0.6|2.2|0.5|1.8|0.6|porce=400
Těstoviny s kuřecím a smetanovou omáčkou|175|10|18|1.5|0|7|3.7|1|0.8|porce=400
Lasagne|155|8.5|13.5|2.6|0.3|7.4|3.6|1.2|0.9|porce=350
Kuřecí nudle čína s rýží|145|9|17.5|2|0.8|4.3|0.7|1|1.1|porce=450
Smažené nudle s kuřecím|165|8|20|2|0.7|5.8|1|1.3|1.3|porce=400
Smažená rýže s vejcem|170|5|25|1|0.3|5.5|1|1|1.2|porce=350
Pho bo (vietnamská polévka s hovězím)|60|4.8|7.5|0.6|0.2|1.2|0.5|0.3|0.8|porce=650|h
Bun bo nam bo|125|7.5|14.5|3|1.5|4.2|0.9|1.2|1|porce=450|h
Losos pečený|205|22.5|0|0|0|12.7|2.4|0|0.7|porce=150|h
Losos s bramborem a zeleninou|125|9.5|9.5|1.2|0|5.3|1.1|1.5|0.6|porce=400|h
Pstruh na másle|190|21|0.5|0|0|11.5|4.5|0|0.9|kus=200
Treska pečená|105|22|0|0|0|1.8|0.4|0|0.8|porce=150|h
Smažený kapr|235|17|11|0.5|0.1|13.7|2.6|0.6|1|porce=150
Smažené rybí filé|215|13|15.5|0.8|0.2|11.3|1.4|0.8|1|kus=120
Rybí prsty|210|13|18|1|0.4|9.5|1|1|0.9|kus=30;5 kusů=150
Tuňákový salát se zeleninou|95|10|3.5|2.3|0|4.6|0.7|1.2|0.8|porce=350|h
Salát Caesar s kuřecím|145|11|6|1.5|0.3|8.6|2.2|1|1|porce=350
Řecký salát|105|3.8|4|3.2|0|8.2|3.8|1.2|1|porce=350
Šopský salát|75|3|4|3.4|0.4|5|2.6|1.2|0.9|porce=300|h
Zeleninový salát s kuřecím|90|11|3.5|2.4|0|3.6|0.6|1.3|0.6|porce=350|h
Palačinky s marmeládou|230|6|37|15|11|6.3|1.8|1|0.4|kus=90;2 kusy=180
Ovocné knedlíky s tvarohem a máslem|220|8|34|10|5|5.6|3.2|1.6|0.3|kus=110;porce=350
Dukátové buchtičky s krémem|210|5.5|36|14|10|4.8|2.2|0.9|0.3|porce=350
Žemlovka s jablky|190|5.5|31|14|7|4.7|2.4|1.4|0.4|porce=350
Krupicová kaše s kakaem a máslem|145|4|21|9|5|5|3|0.6|0.1|porce=350
Rýžová kaše|130|3.6|23|8|4|2.7|1.6|0.4|0.1|porce=350`,

'Rychlé občerstvení': `
Pizza Margherita|245|10.5|32|3|0.5|8|3.8|2|1.3|celá=400;půlka=200;klín=100
Pizza šunková|240|12|29|2.8|0.5|8.3|3.8|1.8|1.5|celá=450;půlka=225;klín=110
Pizza salámová|270|11.5|29|2.8|0.5|11.8|5|1.8|1.7|celá=450;půlka=225;klín=110
Hamburger|255|13|30|6|4|9|3.4|1.6|1.2|kus=105
Cheeseburger|265|13.5|27|6|4|11.3|5|1.6|1.5|kus=119
Velký burger z restaurace|250|13|17|3.5|2|14.3|5.6|1.2|1.1|kus=350
Big Mac|230|12|19|4|2.8|11.7|4.3|1.6|1|kus=219
Kebab v chlebu|205|11|20|2.5|0.6|8.8|2.5|1.5|1.2|kus=380
Kebab v tortille (dürüm)|215|11|20.5|2.5|0.6|9.7|2.7|1.6|1.3|kus=400
Kuřecí nugetky|255|15|17|0.4|0.1|14|2|1.1|1.1|kus=17;6 kusů=100;9 kusů=153
Smažená kuřecí křídla|290|20|10|0.3|0|19|4.2|0.6|1.6|porce=200
Hranolky|300|3.5|38|0.5|0|14.5|1.7|3.6|0.7|střední=115;malá=80;porce v restauraci=200
Párek v rohlíku|270|9|25|4|2.5|14.6|5|1.4|1.8|kus=130
Langoš se sýrem a kečupem|300|8|33|4|2|15|4.5|1.3|1.3|kus=250
Kuřecí tortilla (wrap)|210|11|21|2.5|0.8|8.8|2.2|1.6|1.3|kus=220
Bageta se šunkou a sýrem|245|11|27|2.5|0.8|10|4|1.4|1.6|kus=200
Bageta s kuřecím|225|10.5|27|2.5|0.8|8|1.4|1.6|1.2|kus=200
Obložený chlebíček|230|7|19|1.8|0.6|13.8|3|1.2|1.4|kus=80
Toast se šunkou a sýrem|270|14|26|3|1|12|5.8|1.5|1.9|kus=120
Klobása v chlebu|290|12|19|1.2|0.3|18.5|6.8|1.2|2.1|porce=200
Sushi mix|150|5.5|27|4|3|2|0.4|0.7|1|kus=25;8 kusů=200;12 kusů=300`,

'Polévky': `
Vývar s nudlemi a masem|40|3|3.8|0.4|0|1.4|0.5|0.3|0.8|talíř=300;malá=220|h
Zeleninová polévka|35|1.2|5|1.6|0|1.1|0.3|1.2|0.7|talíř=300;malá=220|h
Bramboračka|55|1.5|8|0.8|0|1.8|0.6|1.1|0.8|talíř=300;malá=220
Gulášová polévka|70|4.2|6|0.9|0|3.2|1.1|0.8|0.9|talíř=300;malá=220
Čočková polévka|70|4.2|9|0.8|0|1.8|0.4|2.3|0.7|talíř=300;malá=220|h
Hrachová polévka|75|4.2|10|0.8|0|2|0.6|2.2|0.8|talíř=300;malá=220
Fazolová polévka|70|3.8|9|1|0|2|0.6|2.4|0.8|talíř=300;malá=220
Zelňačka s klobásou|65|2.8|4.5|1.2|0.2|4|1.6|0.9|1|talíř=300;malá=220
Kulajda|75|2.5|7|1.3|0.3|4|2.1|0.6|0.8|talíř=300;malá=220
Česnečka|50|1.2|6.5|0.4|0|2.1|0.7|0.6|0.9|talíř=300;malá=220
Dršťková polévka|60|4.5|3.5|0.5|0|3.1|1.2|0.4|1|talíř=300;malá=220
Rajská polévka|50|1.2|8.5|4.2|2|1.2|0.5|0.7|0.7|talíř=300;malá=220
Krémová dýňová polévka|60|1|6.5|2.8|0|3.3|1.8|1|0.7|talíř=300;malá=220
Krémová hrášková polévka|65|2.8|7.5|2.2|0|2.6|1.4|2|0.7|talíř=300;malá=220
Krémová brokolicová polévka|55|2|4.5|1.4|0|3.2|1.7|1.2|0.7|talíř=300;malá=220`,

'Přílohy': `
Houskový knedlík|225|7.5|46|1.8|0.4|1.2|0.3|2|1.1|plátek=30;4 plátky=120;6 plátků=180
Bramborový knedlík|165|4.5|34|0.6|0|0.9|0.3|2|0.9|plátek=30;5 plátků=150
Brambory vařené|80|2|17|0.9|0|0.1|0|1.9|0.2|porce=200;malá porce=150
Bramborová kaše|100|2.2|14.5|1.4|0|3.6|2.2|1.4|0.6|porce=250;malá porce=180
Brambory pečené|130|2.6|21|1.2|0|3.8|0.5|2.2|0.5|porce=200
Americké brambory|185|2.8|27|0.6|0|7.2|0.8|2.6|0.8|porce=200
Krokety|215|3.5|27|0.8|0|10|1.2|2|0.9|porce=150
Bramborový salát s majonézou|150|2.8|14|2|0.8|9|1.1|1.5|0.9|porce=250;malá porce=150
Bramborový salát lehký s jogurtem|90|3|14|2|0.5|2.1|0.8|1.6|0.8|porce=250
Rýže vařená|130|2.7|28.5|0.1|0|0.3|0.1|0.4|0.3|porce=180;malá porce=130
Rýže natural vařená|123|2.7|25.6|0.2|0|1|0.3|1.6|0.3|porce=180
Těstoviny vařené|145|5.2|28.5|0.6|0|0.8|0.2|1.8|0.3|porce=200;malá porce=140
Celozrnné těstoviny vařené|145|6|26.5|0.8|0|1.3|0.2|4|0.3|porce=200
Kuskus vařený|112|3.8|22|0.1|0|0.3|0|1.4|0.3|porce=180
Bulgur vařený|85|3.1|16|0.1|0|0.3|0|4.2|0.3|porce=180
Pohanka vařená|100|3.6|19|0.7|0|0.7|0.1|2.7|0.2|porce=180
Quinoa vařená|120|4.4|18.5|0.9|0|1.9|0.2|2.8|0.2|porce=180
Dušené zelí|75|1.4|9|5.5|3|3.3|1.3|2|0.8|porce=150
Dušený špenát|55|3|3.5|0.6|0|2.8|0.9|2.1|0.7|porce=150
Dušená zelenina|45|2|5.5|3|0|1.2|0.2|2.8|0.4|porce=200;malá porce=120
Tatarská omáčka|480|1.2|5|3.5|2.5|50|4.2|0.3|1.5|porce=50;lžíce=20`,

'Pečivo': `
Rohlík bílý|290|9|56|2.5|1|3|0.5|2.6|1.6|kus=43
Houska|285|9|56|2.5|1|2.5|0.4|2.6|1.6|kus=45
Kaiserka|280|9|55|2.3|0.8|2.3|0.4|2.6|1.5|kus=60
Chléb konzumní|240|7.5|48|1.5|0.2|1.2|0.2|4.3|1.4|krajíc=50;velký krajíc=70;půlka krajíce=25
Chléb celozrnný žitný|215|6.5|40|2.2|0.4|1.5|0.3|8|1.3|krajíc=50;velký krajíc=70|r
Toustový chléb|260|8|47|4|2.5|3.8|0.6|3|1.2|plátek=25;2 plátky=50
Toustový chléb celozrnný|245|9.5|40|4|2.5|3.8|0.6|6.5|1.1|plátek=25;2 plátky=50
Dalamánek|265|9|50|2|0.8|2.2|0.4|5|1.5|kus=60
Celozrnná kaiserka|265|10.5|45|2|0.8|3.8|0.5|7|1.4|kus=60|r
Bageta bílá|270|9|55|2.5|0.6|1.3|0.3|2.7|1.5|půlka=125;celá=250
Ciabatta|270|9|50|2|0.3|3.5|0.6|2.6|1.5|kus=100
Tortilla pšeničná|305|8|50|2.5|1|7.5|2.5|3|1.3|kus=62
Knäckebrot|350|10|64|2|0.3|2.2|0.4|16|1.2|plátek=12;3 plátky=36|s
Rýžový chlebíček|385|8|81|0.6|0|2.8|0.6|3.5|0.3|kus=8;3 kusy=24
Croissant|410|8|45|7|5|22|12.5|2.4|1|kus=60
Loupák|335|8|54|10|8.5|9.5|3|2.2|1|kus=60
Vánočka|330|8.5|52|13|10|9.7|3.5|2|0.7|plátek=50
Kobliha s marmeládou|355|6|46|15|13|16|5|1.7|0.8|kus=65
Koláč tvarohový|310|8|46|17|13|10.3|4.5|1.4|0.5|kus=80
Koláč s mákem|330|8|47|18|15|12|4|3.5|0.4|kus=80
Buchta s náplní|310|7|50|17|14|9|3|1.8|0.5|kus=70
Šáteček z listového těsta|370|5.5|41|13|10|20.3|9.5|1.5|0.7|kus=90
Jablečný závin|245|3|35|17|8|10|4|1.7|0.3|plátek=120`,

'Snídaně a kaše': `
Ovesné vločky (suché)|370|13|58|1|0|7|1.3|10|0|porce=50;lžíce=10|r
Ovesná kaše s mlékem|105|4.5|14|4|0|3|1.3|1.7|0.1|porce=300|r
Ovesná kaše s ovocem|100|3.8|15.5|6|0|2.4|1|2.1|0.1|porce=350|r
Müsli sypané s ovocem|360|9.5|61|17|6|6.5|1.6|9|0.1|porce=60
Müsli zapékané|440|8.5|63|22|18|16|4|7|0.4|porce=60
Cornflakes|375|7.5|84|8|7|0.9|0.2|3|1.3|porce=40
Čokoládové cereálie|385|7|78|28|27|4|1.6|5|0.6|porce=40
Míchaná vejce ze 3 vajec|185|12.5|1.2|1|0|14.5|4.8|0|0.8|porce=170|r
Hemenex|205|14|0.8|0.5|0|16.3|5|0|1.4|porce=180
Omeleta se zeleninou|135|9|2.8|1.8|0|9.7|3|0.8|0.7|porce=220|r
Pomazánka z tvarohu a pažitky|120|10|3.8|3.3|0|7.2|4.4|0.2|0.8|porce=50|r
Vajíčková pomazánka|220|9.5|2.5|1.8|0.3|19|5|0.1|1|porce=50
Tuňáková pomazánka|165|16|2|1.6|0|10.4|4|0.2|1|porce=50|r
Pomazánkové máslo|330|3.5|4|4|0|33|21|0|0.9|porce=20
Hummus|270|7.5|13|1|0|20|2.7|6|1|porce=50|s
Paštika|290|12|4.5|1.2|0.4|24.8|9|0.4|1.7|porce=50`,

'Maso a uzeniny': `
Šunka nejvyšší jakosti|110|19|1|0.8|0.5|3.3|1.2|0|2.1|plátek=20;3 plátky=60|sr
Šunka kuřecí|100|18.5|1|0.8|0.5|2.4|0.8|0|2|plátek=20;3 plátky=60|sr
Anglická slanina|330|15|0.8|0.6|0.4|29.8|11|0|2.6|plátek=15;3 plátky=45
Vysočina|460|20|1.2|0.6|0.4|42|16|0|3.6|kolečko=5;porce=50
Poličan / Herkules|490|22|1.2|0.6|0.4|44|17|0|3.8|kolečko=5;porce=50
Gothaj|280|11|4|0.8|0.4|24.5|9.5|0|2.1|plátek=20;porce=60
Párky vídeňské|260|12.5|2.5|0.8|0.4|22.3|8.5|0|2.1|nožka=50;pár=100
Párky kuřecí s vysokým podílem masa|210|14|2|0.8|0.4|16.3|5.2|0|2|nožka=50;pár=100
Špekáček|300|11.5|2.5|0.5|0.3|27|10.5|0|2.2|kus=75
Klobása grilovaná|315|14.5|1.5|0.5|0.3|28|10.5|0|2.3|kus=150
Tlačenka|210|16|1.5|0.3|0|15.5|5.5|0|2|plátek=60
Uzené maso vařené|185|22|0.8|0.5|0.3|10.4|3.8|0|2.6|porce=120
Kachna pečená|320|20|0|0|0|26.5|8.5|0|0.9|porce=200
Krůtí prsa pečená|140|29|0.3|0.2|0|2.5|0.7|0|0.8|porce=130|h
Králík pečený|195|27.5|0|0|0|9.4|3|0|0.8|porce=150|h
Mleté maso hovězí (dušené)|220|25|0|0|0|13.2|5.5|0|0.6|porce=120
Kuřecí stehenní řízek bez kůže pečený|180|24.5|0|0|0|9|2.4|0|0.8|porce=130
Játra vepřová dušená|160|23|4|0.5|0|5.6|1.8|0|0.8|porce=150
Hovězí sušené maso (jerky)|285|45|14|13|11|5|2.1|0.5|4.5|balíček=25|s`,

'Ryby a vejce': `
Vejce vařené|150|12.6|0.8|0.8|0|10.6|3.3|0|0.35|kus=52;2 kusy=104|sr
Volské oko|195|13.5|0.8|0.7|0|15|4.2|0|0.6|kus=50;2 kusy=100
Tuňák ve vlastní šťávě|110|25|0|0|0|1|0.3|0|1|konzerva=130;půl konzervy=65|sr
Tuňák v oleji (slitý)|190|26|0|0|0|9.5|1.5|0|1|konzerva=130
Sardinky v oleji (slité)|210|23|0|0|0|13|2.8|0|1|konzerva=90
Makrela uzená|300|20.5|0|0|0|24.2|5.8|0|2|půlka=120
Losos uzený|185|21.5|0.5|0.5|0.4|10.7|2|0|3|porce=50;balení=100|r
Zavináč|125|9|6|4|3|7|1.3|0.4|2|kus=80
Krevety vařené|95|21|0.3|0|0|1|0.3|0|1.5|porce=120|h
Surimi tyčinky|100|7.5|15|6|5.5|1|0.2|0.1|1.7|kus=17;5 kusů=85`,

'Mléčné výrobky a sýry': `
Mléko polotučné|47|3.4|4.8|4.8|0|1.5|1|0|0.1|sklenice=250;hrnek=200;do kávy=30
Mléko plnotučné|64|3.3|4.7|4.7|0|3.6|2.3|0|0.1|sklenice=250;do kávy=30
Mléko odtučněné|35|3.4|4.9|4.9|0|0.2|0.1|0|0.1|sklenice=250
Kefír|42|3.4|4|4|0|1.3|0.8|0|0.1|kelímek=500;sklenice=250|s
Acidofilní mléko|60|3.3|4.5|4.5|0|3.2|2|0|0.1|sklenice=250
Podmáslí|33|3.4|4|4|0|0.5|0.3|0|0.1|sklenice=250|s
Bílý jogurt 3 %|66|4.2|5.2|5.2|0|3.1|2|0|0.1|kelímek=150|sr
Řecký jogurt 0 %|57|10|4|4|0|0.1|0.1|0|0.1|kelímek=140;velký kelímek=400|sr
Řecký jogurt 5 %|95|8.5|4|4|0|5|3.3|0|0.1|kelímek=140
Skyr bílý|63|11|4|4|0|0.2|0.1|0|0.1|kelímek=140;velký kelímek=400|sr
Skyr ochucený|75|9.5|8.8|8.5|5|0.2|0.1|0.1|0.1|kelímek=140|s
Ovocný jogurt|95|3.5|14|13|8.5|2.6|1.7|0.2|0.1|kelímek=150
Smetanový jogurt ovocný|140|3|16|15|10.5|7|4.6|0.2|0.1|kelímek=150
Tvaroh odtučněný|68|12.5|3.8|3.8|0|0.3|0.2|0|0.1|vanička=250;půl vaničky=125|sr
Tvaroh polotučný|90|11|3.7|3.7|0|3.5|2.3|0|0.1|vanička=250;půl vaničky=125|sr
Tvaroh tučný|140|9.5|3.4|3.4|0|9.8|6.4|0|0.1|vanička=250;půl vaničky=125
Cottage|98|12|2.5|2.3|0|4.5|2.9|0|0.7|kelímek=150;velký=180|sr
Lučina / čerstvý sýr|255|8|3.5|3.3|0|23.5|15.5|0|0.9|porce=30
Eidam 30 %|265|28|1.4|0.5|0|16|10.5|0|2|plátek=20;3 plátky=60|s
Eidam 45 %|340|25|1.4|0.5|0|26|17|0|2|plátek=20;3 plátky=60
Gouda|360|24|1.5|0.4|0|28.6|18.5|0|1.9|plátek=20;3 plátky=60
Hermelín|300|18|1|0.5|0|25|16|0|1.7|kus=120;půlka=60
Nakládaný hermelín|400|14|1.5|0.8|0|37.5|14|0.3|1.6|kus=120
Mozzarella|245|18|1.8|1|0|18.3|12|0|0.6|kus=125;půlka=62
Mozzarella light|165|19|1.5|1|0|9|6|0|0.6|kus=125;půlka=62|s
Balkánský sýr / feta|265|16|1.5|1|0|21.5|14|0|2.8|porce=50
Niva|355|20.5|1|0.5|0|29.8|19|0|3.5|porce=40
Parmazán|400|33|2|0.2|0|29|19|0|1.7|lžíce=10;porce=20
Tavený sýr|230|10|6|5|0|18.5|12|0|2.4|trojúhelník=17;porce=35
Olomoucké tvarůžky|127|29|0.6|0.3|0|0.6|0.4|0|4.5|kus=25;porce=60|s
Zakysaná smetana 12 %|135|3|4|4|0|12|7.8|0|0.1|lžíce=20;kelímek=190
Smetana na vaření 12 %|135|2.9|4.2|4.2|0|12|7.8|0|0.1|porce=50
Smetana ke šlehání 33 %|320|2.2|3|3|0|33|21.5|0|0.1|porce=30`,

'Ovoce': `
Jablko|54|0.3|12.5|10.4|0|0.2|0|2.4|0|kus=170;malé=120|s
Hruška|58|0.4|13|10|0|0.1|0|3.1|0|kus=170|s
Banán|92|1.1|21|14|0|0.3|0.1|2.6|0|kus=120;malý=90|s
Pomeranč|48|0.9|10|9.2|0|0.1|0|2.4|0|kus=180|s
Mandarinka|50|0.8|11|10|0|0.2|0|1.8|0|kus=70;3 kusy=210|s
Grapefruit|38|0.7|7.8|7|0|0.1|0|1.6|0|půlka=130|s
Kiwi|60|1.1|11.7|9|0|0.5|0|3|0|kus=75|s
Jahody|33|0.7|6|5|0|0.3|0|2|0|hrst=100;miska=200|s
Borůvky|55|0.7|12|10|0|0.3|0|2.4|0|hrst=80;miska=150|s
Maliny|44|1.2|5.5|4.5|0|0.6|0|6.5|0|hrst=80;miska=150|s
Hrozny|70|0.7|16.5|16|0|0.2|0.1|0.9|0|hrst=120
Švestky|48|0.7|10.5|10|0|0.3|0|1.5|0|kus=30;5 kusů=150|s
Broskev|41|0.9|8.5|8|0|0.2|0|1.6|0|kus=150|s
Meruňky|47|1.2|9.5|9|0|0.3|0|2|0|kus=45;3 kusy=135|s
Třešně|61|1.1|13.5|12.8|0|0.2|0|1.8|0|hrst=120
Meloun vodní|32|0.6|7.2|6.3|0|0.2|0|0.4|0|kousek=250|s
Meloun žlutý|35|0.8|7.5|7.5|0|0.2|0.1|0.9|0|kousek=200|s
Ananas|53|0.5|12|10|0|0.1|0|1.4|0|kolečko=80;miska=160|s
Mango|63|0.8|13.8|13.4|0|0.4|0.1|1.6|0|půlka=140
Avokádo|170|2|2|0.6|0|16|2.5|6.7|0|půlka=80
Rozinky|300|3.1|69|64|0|0.5|0.1|4.5|0|hrst=30
Datle sušené|285|2.3|66|63|0|0.3|0|8|0|kus=8;5 kusů=40
Švestky sušené|245|2.2|57|38|0|0.4|0.1|7|0|kus=8;5 kusů=40`,

'Zelenina a houby': `
Rajče|19|0.9|3|2.6|0|0.2|0|1.2|0|kus=100;cherry 10 kusů=120|s
Okurka salátová|13|0.7|2|1.6|0|0.1|0|0.6|0|půlka=150;celá=300|s
Paprika|28|1|4.7|4.2|0|0.3|0|1.9|0|kus=150|s
Mrkev|38|0.9|7|5|0|0.2|0|2.9|0.1|kus=80;2 kusy=160|s
Kedlubna|28|1.7|4|3.5|0|0.1|0|2.5|0|kus=200|s
Ředkvičky|16|0.7|2.2|1.9|0|0.1|0|1.6|0.1|svazek=120|s
Ledový salát|14|1|2|1.8|0|0.1|0|1.2|0|miska=80
Hlávkový salát sladkokyselý|25|0.8|4.5|4|3|0.3|0|0.8|0.3|miska=150
Zelí bílé|27|1.3|4.2|3.4|0|0.1|0|2.5|0|porce=100
Kysané zelí|20|1.2|2|1.5|0|0.2|0|2.5|1.5|porce=100|s
Coleslaw|130|1.2|9|7.5|4|9.7|1|1.8|0.7|porce=130
Brokolice vařená|33|2.6|3|1.4|0|0.4|0.1|3|0.1|porce=150
Květák vařený|26|1.9|2.6|1.9|0|0.4|0.1|2.2|0.1|porce=150
Zelené fazolky|32|1.9|4|1.8|0|0.2|0|3.2|0.1|porce=150
Hrášek|78|5.4|10|5|0|0.5|0.1|5.2|0.1|porce=100
Kukuřice sterilovaná|85|2.9|15|5|1.5|1.2|0.2|2.4|0.6|porce=100
Cuketa grilovaná|45|1.3|2.7|2.3|0|3|0.4|1.1|0.3|porce=150
Žampiony dušené|35|3|1.5|0.8|0|1.8|0.4|1.6|0.4|porce=120
Cibule|38|1.1|7.5|4.5|0|0.1|0|1.8|0|kus=80
Okurky sterilované|30|0.6|5.8|5|4.5|0.1|0|1|1.5|kus=30;3 kusy=90
Červená řepa sterilovaná|45|1|9|8|3.5|0.1|0|2|0.8|porce=100
Olivy|150|1|1|0.2|0|15.3|2.1|3|3|10 kusů=40`,

'Luštěniny a rostlinné': `
Čočka vařená|115|9|16.5|1.5|0|0.4|0.1|7.5|0.2|porce=180|h
Cizrna vařená|140|8|19.5|2|0|2.4|0.3|7|0.3|porce=150
Fazole vařené|115|8|15.5|0.6|0|0.5|0.1|7|0.3|porce=180|h
Tofu natural|130|13.5|1.7|0.6|0|7.6|1.1|1.2|0.1|porce=100;balení=180|h
Tofu uzené|165|17|2|0.6|0|9.7|1.5|1.5|1.2|porce=100;balení=180|h
Robi / seitan|160|26|7|1|0|2.7|0.4|1.5|1.3|porce=120
Sójové maso vařené|110|16|7|2|0|0.6|0.1|5|0.4|porce=150
Sójový nápoj|38|3.2|2.3|2|1.5|1.8|0.3|0.5|0.1|sklenice=250
Ovesný nápoj|45|0.8|7.5|4|4|1.2|0.2|0.8|0.1|sklenice=250
Mandlový nápoj neslazený|15|0.5|0.2|0.1|0|1.2|0.1|0.3|0.1|sklenice=250`,

'Ořechy a semínka': `
Vlašské ořechy|680|15|7|2.6|0|65|6.1|6.7|0|hrst=25;kus=4|s
Lískové ořechy|645|15|7|4.3|0|60.8|4.5|9.7|0|hrst=25
Mandle|610|21|7|4.4|0|52|4|12|0|hrst=25|s
Kešu|580|18|27|6|0|44|8|3.3|0|hrst=25
Arašídy pražené solené|610|26|12|5|0|50|7.5|8|1|hrst=30
Arašídové máslo|615|26|13|6|1|49.5|8|7|0.6|lžíce=20
Pistácie|580|20.5|17.5|7.7|0|45.4|5.6|10|0.8|hrst=25
Slunečnicová semínka|600|21|13|2.6|0|51|4.5|8.6|0|lžíce=10;hrst=25
Dýňová semínka|575|30|7|1.4|0|47|8.7|6|0|lžíce=10;hrst=25
Chia semínka|445|17|5|0.5|0|31|3.3|34|0|lžíce=12
Lněná semínka|515|19|3|1.5|0|42|3.7|27|0.1|lžíce=10`,

'Sladkosti a slané': `
Mléčná čokoláda|540|7|57|56|50|31|18.5|2|0.2|čtvereček=5;řádek=20;tabulka=100
Hořká čokoláda 70 %|580|8.5|35|29|29|43|25|11|0|čtvereček=5;řádek=20;tabulka=100
Bonbon čokoládový|500|5|58|52|49|27.5|15|2|0.2|kus=12
Čokoládová tyčinka|480|6|61|50|47|23.3|9.5|1.7|0.5|kus=50
Horalka / oplatka|530|7|56|33|32|31|15|2.5|0.3|kus=50
Tatranka|525|6|58|33|32|29.5|14.5|2.2|0.3|kus=47
Sušenky máslové|465|7|70|22|21|16.8|10|2.3|0.8|kus=8;5 kusů=40
Sušenky BeBe / cereální|440|7.5|68|22|21|14.5|3.5|5|0.8|porce=50
Müsli tyčinka|410|6|67|32|25|12.4|5.5|4.5|0.3|kus=30
Proteinová tyčinka|365|33|32|4|3|12.5|6|8|0.6|kus=55|s
Lázeňské oplatky|490|5.5|70|40|37|20|10|2|0.2|kus=30
Perník|350|6|72|38|36|3.8|1|2|0.4|kus=40
Vánoční cukroví|480|6.5|55|28|26|26|11|2.2|0.2|kus=12;5 kusů=60
Bábovka|390|6|50|25|24|18|6|1.4|0.5|plátek=80
Dort smetanový|320|4.5|32|23|20|19.5|11|1|0.2|klín=120
Větrník|330|5|33|21|19|19.8|10|0.7|0.3|kus=110
Medovník|430|6|52|34|32|22|11|1.2|0.4|klín=100
Cheesecake|320|6|26|18|15|21.3|12|0.5|0.6|klín=120
Zmrzlina smetanová|205|3.5|24|21|17|10.5|6.7|0.5|0.2|kopeček=60;2 kopečky=120
Zmrzlina ovocná|125|0.5|30|27|24|0.3|0|0.6|0|kopeček=60;2 kopečky=120
Nanuk v čokoládě|320|3.8|30|26|22|20.5|13.5|1.2|0.1|kus=85
Puding vanilkový|110|2.9|18|12|8|2.9|1.8|0.1|0.2|kelímek=125;miska=200
Ovocná kapsička|60|0.5|13|11|8|0.2|0|1.6|0|kus=100
Gumoví medvídci|340|6.5|78|50|50|0.3|0.1|0.2|0.1|hrst=30;balíček=100
Tvrdé bonbony|390|0|97|65|65|0.2|0|0|0|kus=4
Marmeláda|245|0.4|60|55|50|0.1|0|1|0|lžička=10;lžíce=20
Med|325|0.4|81|80|80|0|0|0.1|0|lžička=10;lžíce=20
Nutella|540|6.3|57.5|56|54|31|10.6|3.5|0.1|lžička=15;lžíce=25
Cukr|400|0|100|100|100|0|0|0|0|lžička=4;kostka=4;lžíce=12
Brambůrky|535|6|51|0.8|0|33.5|3|4.5|1.4|hrst=25;malý sáček=60;velký sáček=140
Tyčinky slané|390|11|74|3|1.5|5|0.6|3.5|3.5|hrst=20;balíček=85
Křupky arašídové|500|13|49|2.5|1|27.5|3.5|4|2|hrst=20;sáček=60
Popcorn slaný|460|9|50|0.8|0|23|3|10|1.6|hrst=10;porce=50
Krekry|470|9|65|5|4|19|4|2.6|2.2|porce=30`,

'Tuky, omáčky, dochucovadla': `
Máslo|745|0.7|0.7|0.7|0|82|54|0|0|na krajíc=8;lžička=5;lžíce=15
Margarín / Rama|535|0.2|0.5|0.2|0|59|16|0|0.3|na krajíc=8;lžíce=15
Olivový olej|899|0|0|0|0|99.9|14.5|0|0|lžička=5;lžíce=12
Řepkový / slunečnicový olej|899|0|0|0|0|99.9|8|0|0|lžička=5;lžíce=12
Sádlo|895|0|0|0|0|99.5|40|0|0|na krajíc=10;lžíce=15
Škvarkové sádlo|760|10|0|0|0|80|32|0|1.2|na krajíc=15
Majonéza|680|1|2.5|2|1.5|74|6|0|1.2|lžíce=20
Majonéza light|280|0.6|9|5|4|26.5|2.5|0.3|1.6|lžíce=20
Kečup|105|1.3|24|21|17|0.1|0|1|2|lžíce=20
Hořčice|105|5.5|8|6|5|5|0.4|3|3|lžička=10
Sójová omáčka|60|8|6|1.5|1|0|0|0.5|14|lžíce=15
Sweet chilli omáčka|220|0.4|53|48|47|0.2|0|0.6|2.2|lžíce=20
Jogurtový dresink|130|2|7|6|3|10.5|1.8|0.1|1.3|porce=40
Dresink francouzský|330|0.8|11|9|8|31.3|3|0.2|1.6|porce=40
Proteinový prášek (syrovátkový)|390|76|8|6|2|6|3.5|1|0.5|odměrka=30|s`,

'Nápoje': `
Voda, minerálka|0|0|0|0|0|0|0|0|0|sklenice=250;půllitr=500
Čaj neslazený|1|0|0.2|0|0|0|0|0|0|hrnek=250
Čaj s cukrem (2 lžičky)|14|0|3.4|3.3|3.3|0|0|0|0|hrnek=250
Káva černá bez cukru|2|0.1|0.3|0|0|0|0|0|0|šálek=150;espresso=40
Káva s mlékem|12|0.8|1.2|1|0|0.4|0.3|0|0|hrnek=200
Cappuccino|35|2|3.3|3|0|1.5|1|0|0.1|šálek=180
Caffè latte|45|2.8|4|4|0|2|1.3|0|0.1|sklenice=300
Kakao s mlékem|80|3.5|10.5|9.8|5.5|2.4|1.5|0.5|0.1|hrnek=250
Coca-Cola, limonáda|42|0|10.6|10.6|10.6|0|0|0|0|sklenice=250;plechovka=330;půllitr=500
Kofola|32|0|8|8|8|0|0|0|0|sklenice=300;půllitr=500
Cola bez cukru|0.3|0|0|0|0|0|0|0|0|plechovka=330;půllitr=500
Ledový čaj|20|0|4.8|4.7|4.7|0|0|0|0|sklenice=250;půllitr=500
Energetický nápoj|45|0|11|11|11|0|0|0|0.1|plechovka=250;velká plechovka=500
Pomerančový džus|44|0.7|9.8|9|9|0.1|0|0.3|0|sklenice=250
Jablečný džus|46|0.1|11|10.5|10.5|0.1|0|0.1|0|sklenice=250
Sirup s vodou|30|0|7.4|7.3|7.3|0|0|0|0|sklenice=250;půllitr=500
Smoothie ovocné|55|0.6|12|11|9|0.2|0|1|0|lahvička=250`,

'Alkohol': `
Pivo 10°|36|0.4|2.9|0|0|0|0|0|0|půllitr=500;malé=300
Pivo 11° / 12°|43|0.5|3.6|0|0|0|0|0|0|půllitr=500;malé=300
Pivo nealkoholické|25|0.3|5.5|2.5|0|0|0|0|0|půllitr=500;malé=300
Radler nealkoholický|30|0.2|7|6|5|0|0|0|0|půllitr=500
Víno suché|78|0.1|1|0.5|0.5|0|0|0|0|dvojka=200;deci=100
Víno polosladké|90|0.1|4|3.5|3.5|0|0|0|0|dvojka=200;deci=100
Sekt|80|0.2|2|1.5|1.5|0|0|0|0|sklenka=100
Svařák|95|0.1|10|9.5|9.5|0|0|0|0|hrnek=200
Rum, vodka, slivovice|230|0|0.1|0|0|0|0|0|0|panák=40;velký panák=50
Becherovka, likér|255|0|15|15|15|0|0|0|0|panák=40`,

'Suroviny na vaření': `
Kuřecí prsa syrová|110|23|0|0|0|1.9|0.5|0|0.15|prso=180;porce=500
Kuřecí stehenní řízky syrové|125|19.5|0|0|0|5.2|1.4|0|0.2|kus=100;porce=500
Kuřecí stehno s kůží syrové|190|17|0|0|0|13.5|3.8|0|0.2|kus=250
Krůtí prsa syrová|108|24|0|0|0|1.3|0.4|0|0.15|porce=500
Mleté maso míchané syrové|240|17.5|0|0|0|19|7.7|0|0.15|balení=500
Mleté maso hovězí syrové|200|19|0|0|0|13.8|5.8|0|0.15|balení=500
Vepřová kýta syrová|140|21.5|0|0|0|6|2.1|0|0.15|porce=500
Vepřová plec syrová|190|18.5|0|0|0|12.9|4.5|0|0.15|porce=500
Vepřová krkovice syrová|215|17.5|0|0|0|16.2|5.8|0|0.15|porce=500
Vepřová panenka syrová|115|22|0|0|0|3|1|0|0.15|kus=400
Vepřový bok syrový|390|13.5|0|0|0|37.3|13.5|0|0.15|porce=500
Vepřová játra syrová|130|21|2.5|0|0|3.8|1.3|0|0.2|porce=500
Hovězí zadní syrové|125|21.5|0|0|0|4.3|1.7|0|0.15|porce=500
Hovězí přední nebo kližka syrová|150|20.5|0|0|0|7.6|3.1|0|0.15|porce=500
Losos syrový|200|20|0|0|0|13.4|2.8|0|0.15|filet=150
Treska syrová|78|17.8|0|0|0|0.7|0.1|0|0.2|filet=150
Vejce syrové|143|12.6|0.7|0.4|0|9.9|3.1|0|0.36|kus=52
Mouka pšeničná (hladká, polohrubá, hrubá)|350|10.5|73|0.7|0|1|0.2|3|0|lžíce=12;hrnek=150
Mouka celozrnná|335|12.5|61|1.3|0|2.2|0.4|11|0|lžíce=12;hrnek=150
Mouka žitná|330|8|67|1|0|1.3|0.2|9|0|lžíce=12;hrnek=150
Krupice|350|11|72|0.8|0|1.1|0.2|3|0|lžíce=12;porce=60
Strouhanka|355|11.5|71|3|0.5|2|0.5|4|1.3|lžíce=10;hrnek=120
Kukuřičný škrob|350|0.3|87|0|0|0.1|0|0.5|0|lžíce=10
Pudinkový prášek|350|0.5|86|0|0|0.2|0|0.5|0.3|sáček=40
Rýže suchá|350|7|78|0.2|0|0.7|0.2|1.3|0|porce=65;hrnek=200
Rýže natural suchá|352|7.5|72|0.8|0|2.7|0.6|3.4|0|porce=65
Těstoviny suché|355|12|71|3|0|1.6|0.3|3.2|0|porce=85;balení=500
Celozrnné těstoviny suché|345|13|63|3|0|2.5|0.5|9|0|porce=85;balení=500
Kuskus suchý|355|12.5|70|1.5|0|1.2|0.2|4.5|0|porce=70
Bulgur suchý|345|12|66|0.8|0|1.5|0.2|10|0|porce=65
Pohanka suchá|345|12.5|66|1|0|2.5|0.5|5|0|porce=70
Quinoa suchá|360|14|58|3|0|6|0.7|7|0|porce=65
Čočka suchá|340|24.5|50|2|0|1.3|0.2|13|0|porce=75;balení=500
Červená čočka suchá|343|24|52|2|0|1.7|0.3|10|0|porce=75
Fazole suché|322|21.5|46|2.5|0|1.4|0.2|18|0|porce=75
Hrách suchý|335|22|51|3.5|0|1.5|0.2|14|0|porce=75
Cizrna suchá|355|20|48|4|0|5.5|0.6|15|0|porce=70
Brambory syrové|78|2|16.5|0.8|0|0.1|0|2|0|kus=120;porce=1000
Batáty syrové|84|1.6|17|4.2|0|0.1|0|3|0.1|kus=250
Celer bulvový|35|1.5|5|2|0|0.3|0|3|0.2|kus=400;plátek=50
Petržel kořenová|51|2|8|3|0|0.5|0.1|4|0|kus=80
Pórek|35|1.8|5|3.5|0|0.3|0|2.5|0|kus=150
Česnek|137|6|27|1|0|0.5|0.1|2|0|stroužek=4
Brokolice syrová|34|2.8|3.8|1.7|0|0.4|0.1|2.6|0|kus=400
Květák syrový|26|1.9|3|1.9|0|0.3|0.1|2|0|kus=800;půlka=400
Cuketa syrová|18|1.2|2.2|1.9|0|0.3|0.1|1|0|kus=300
Lilek syrový|24|1|3|2.5|0|0.2|0|3|0|kus=300
Žampiony syrové|25|3|2|1.5|0|0.3|0.1|1|0|balení=250
Dýně hokkaidó|40|1.2|7.5|3|0|0.2|0|1.5|0|kus=1000
Špenát čerstvý nebo mražený|23|2.8|1|0.4|0|0.4|0.1|2.2|0.2|balení=450
Mražená zeleninová směs|44|2.3|6.5|3|0|0.3|0.1|3|0.1|balení=350
Citron|28|1|4|2.5|0|0.3|0|2|0|kus=100
Rajčata krájená z konzervy|25|1.2|4|3.5|0|0.2|0|1|0.1|konzerva=400
Rajčatová passata|33|1.5|5.5|4.5|0|0.2|0|1.4|0.2|lahev=700;půlka=350
Rajčatový protlak|86|4|15|12|0|0.4|0.1|3.5|0.3|lžíce=20;konzerva=140
Kokosové mléko|185|1.7|3|2.5|0|18.5|16|0.5|0.05|konzerva=400;půlka=200
Kakao holandské|385|20|14|0.7|0|21|13|30|0|lžíce=8
Kokos strouhaný|645|6|7|6|0|62|55|15|0|lžíce=6;hrnek=80
Mák mletý|545|18|14|3|0|42|5|20|0|lžíce=10;balení=200
Droždí čerstvé|106|12|9|0|0|1|0.1|7|0|kostka=42
Sůl|0|0|0|0|0|0|0|0|100|lžička=6;špetka=1`,
};

const cislo = (t) => Number(t);

function nactiRadek(radek, kategorie) {
  const p = radek.split('|');
  const porce = p[10].split(';').map((x) => {
    const [nazev, g] = x.split('=');
    return { nazev, g: Number(g) };
  });
  return {
    id: 'db:' + p[0], nazev: p[0], kategorie,
    kcal: cislo(p[1]), b: cislo(p[2]), s: cislo(p[3]), c: cislo(p[4]), vc: cislo(p[5]),
    t: cislo(p[6]), n: cislo(p[7]), v: cislo(p[8]), sul: cislo(p[9]),
    porce, znacky: p[11] || '',
    ml: kategorie === 'Nápoje' || kategorie === 'Alkohol',
  };
}

export const KATEGORIE = Object.keys(TEXT);
export const JIDLA = KATEGORIE.flatMap((k) =>
  TEXT[k].trim().split('\n').map((r) => nactiRadek(r, k)));

export const bezDiakritiky = (t) =>
  t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Hledání: všechna slova dotazu musí být v názvu; začátek názvu a začátek slova mají přednost.
// Syrové suroviny jsou v běžném hledání níž, při skládání receptu (vareni) naopak výš.
export const SUROVINY = 'Suroviny na vaření';
export function hledej(dotaz, seznam, limit = 40, vareni = false) {
  const slova = bezDiakritiky(dotaz).split(/\s+/).filter(Boolean);
  if (!slova.length) return seznam.slice(0, limit);
  return seznam
    .map((j) => {
      const n = bezDiakritiky(j.nazev);
      if (!slova.every((s) => n.includes(s))) return null;
      let body = n.startsWith(slova[0]) ? 0 : 2;
      if (!slova.every((s) => (' ' + n).includes(' ' + s))) body += 3;
      if (j.kategorie === SUROVINY) body += vareni ? -3 : 1.5;
      return { j, body: body + n.length / 200 };
    })
    .filter(Boolean)
    .sort((a, b) => a.body - b.body)
    .slice(0, limit)
    .map((x) => x.j);
}
