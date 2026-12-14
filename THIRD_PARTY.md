# Třetí strany

Projekt sám je MIT (viz `LICENSE`). Obsahuje ale dvě cizí věci:

## Press Start 2P (font)

- Soubory: `assets/fonts/pressstart2p-latin.woff2`, `assets/fonts/pressstart2p-latin-ext.woff2`
- Autor: CodeMan38
- Licence: **SIL Open Font License 1.1**
- Zdroj: https://fonts.google.com/specimen/Press+Start+2P

Font je vložený lokálně, aby aplikace fungovala offline a nespoléhala na CDN.
Používá se výhradně pro nadpisy a popisky; delší texty jsou v systémovém
bezpatkovém písmu, aby byly na telefonu čitelné.

## QR Code Generator for JavaScript

- Soubor: `assets/js/qr.js`
- Autor: Kazuhiko Arase
- Licence: **MIT**
- Zdroj: https://github.com/kazuhikoarase/qrcode-generator

Nepatrně upraveno pouze vkládání do stránky (bez modulového systému).
„QR Code“ je registrovaná ochranná známka DENSO WAVE INCORPORATED.

## Data

Statistické údaje pocházejí z veřejně dostupných zdrojů (ČSÚ, ÚZIS, NZIP,
Eurostat, SLDB 2021, analýzy CETA). Zdroje jsou vypsané přímo v aplikaci
na obrazovce *Rozprava* a v `assets/js/data.js` u jednotlivých atributů.
Nejde o oficiální zpracování těchto dat a čísla jsou zaokrouhlená pro výuku.

## Co v projektu není

Žádné fotografie, illustrace ani ikony z cizích zdrojů. **Veškerý pixelart je
nakreslený kódem** v `assets/js/pixel.js` — sprity jsou mřížky znaků, ikony se
rasterizují z primitiv (kružnice, polygony, úsečky). Proto tu nejsou žádná
licenční ani autorskoprávní rizika u grafiky.
