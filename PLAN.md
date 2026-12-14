# ZÁVOJ — plán projektu

Simulace Rawlsova myšlenkového experimentu („závoj nevědomosti") pro seminář, 15 studentů,
ve stylu počítačové hry kolem roku 2000 (pixelart, CRT).

## 1. Didaktická kostra

| Fáze | Co dělá třída | Co dělá aplikace |
|---|---|---|
| **Před narozením** | vyjedná pravidla společnosti (7 rozhodnutí) | sestaví „ústavu", počítá profil společnosti |
| **Porod** | každý si naskenuje svůj QR kód telefonem | přidělí konkrétní život z reálných českých šancí |
| **Po narození** | studenti zjišťují, kdo jsou | animované odhalení karty života |
| **Tabule** | učitel promítá celou populaci | odhalí všech 15 osudů najednou |
| **Rozprava** | „Kdo by teď změnil pravidla?" | souhrnné statistiky, kontrasty, zdroje |

Jádro experimentu: ústava se schvaluje **před** losem, ale důsledky ústavy se projeví
**po** losu. Aplikace to musí ukázat nahlas — u každé karty je vidět, jak ústava
studentovi pomohla nebo uškodila.

## 2. Architektura: bez serveru

Statický web na GitHub Pages. Žádný backend, žádné API klíče, žádná databáze.

Trik: **vše je deterministické ze seedu**. Kód populace (`z=<seed>-<ústava>-<pořadí>`)
je v URL. Učitelův projektor i telefon studenta dopočítají stejnou populaci ze stejného
seedu → není potřeba se synchronizovat přes síť.

```
projektor:  index.html?z=3fk9mz1-A2B1C3D
telefon:    student.html?z=3fk9mz1-A2B1C3D-07
```

Výhody: funguje i když škola blokuje weby, nepotřebuje přihlášení, nesbírá osobní data,
učitel může projektor obnovit (F5) a nic se neztratí.

Omezení: aplikace neví, kdo si co naskenoval. Nevadí — odhalení dělá učitel na tabuli.

## 3. Obrazovky

### index.html (učitel / projektor)
1. **Titul** — pixelartový nápis, „PRESS START", nová hra / pokračovat.
2. **Ústava** — 7 rozhodnutí, každé 3 možnosti. Živě se hýbou 4 páčky
   (Nerovnost · Solidarita · Otevřenost · Mobilita), takže třída vidí, co si vybrala.
3. **Porod** — mřížka 15 QR kódů očíslovaných 1–15 + jeden „náhodný život" pro opozdilce.
   QR adresa se bere z aktuální URL, jde přepsat (pro nasazení na GitHub Pages).
4. **Tabule** — všech 15 portrétů se odhaluje postupně, s animací kostek.
5. **Rozprava** — tabulka všech životů, souhrnné ukazatele, 4 otázky, export CSV.

### student.html (telefon)
1. **Titul** — „TVŮJ ŽIVOT ZAČÍNÁ", tlačítko NARODIT SE (spustí i zvuk).
2. **Automat na osud** — 10 řádků atributů postupně „zastavuje", každý s ikonou.
3. **Portrét** — postava se skládá vrstva po vrstvě (vlasy, obličej, oblečení).
4. **Karta života** — tři sloupce: TĚLO · PŮVOD · MAJETEK.
5. **Co tě čeká** — tři odhady (VŠ, chudoba, věk dožití) s odchylkou od průměru ČR
   a vysvětlením „proč" (rozklikávací).
6. **Otázky k zamyšlení** — 2 otázky vázané na konkrétní život studenta.

## 4. Data: reálné české šance

Distribuce nejsou od oka. Zdroje jsou v aplikaci i v README.

| Atribut | Kategorie a podíly | Zdroj |
|---|---|---|
| Pohlaví | muž 51,3 % · žena 48,7 % | ČSÚ, narození |
| Migrační původ | bez migr. původu 82 % · 2. generace 8 % · imigrant 10 % | ČSÚ 2024 (cizinci 10 %) |
| Bohatství rodičů | 7 pásem od chudoby (10 %) po elitu (1 %) | ČSÚ/HFCS (top 10 % = 68 % jmění), míra chudoby |
| Společenská třída | prekariát 6 % → elita 3 % | EGP/ISSP, ČR |
| Zdraví | zdravý 72 % → těžké postižení 1,5 % | ÚZIS (vrozené vady 3–5 %) |
| Krása | 5 pásem, zvonovité (5/20/50/20/5) | sociální percepce, nikoli biologie |
| Vzdělání rodičů | ZŠ 13 % · vyučen 33 % · maturita 33 % · VŠ 19 % | SLDB 2021 (VŠ 18,7 %) |
| Rodina | úplná 68 % · rozpadlá 27 % · jen jeden rodič 5 % | ČSÚ, rozvodovost |
| Místo | Praha 12 % · velké město 20 % · menší 28 % · vesnice 40 % | ČSÚ, urbanizace |
| Sourozenci | jedináček 30 % · první 30 % · druhý 28 % · třetí+ 12 % | ČSÚ, plodnost 1,6 |

**Přepočet na 15 studentů.** U každého atributu se podíly přepočtou na 15 míst
metodou největších zbytků (kvóty), takže 10 % chudoby = 1,5 místa → 2 místa,
a výsledné zastoupení odpovídá realitě. Kdo dostane které místo, rozhoduje seed.

**Korelace.** Atributy nejsou nezávislé, ale kvóty zůstávají přesné. Řešení: každý
student dostane latentní skóre `α·pořadí(vázaný atribut) + (1−α)·náhoda` a podle něj
se rozdělí kvóty. Bohatství → třída (0,75), vzdělání rodičů (0,5), zdraví (0,3),
město (0,7). Krása a pohlaví los nezávisle — to je didakticky nejcennější moment.

## 5. Ústava: 7 rozhodnutí, která něco dělají

| Rozhodnutí | Volby |
|---|---|
| Zdravotnictví | veřejné / základní + připlácení / soukromé pojištění |
| Školství | bezplatné včetně VŠ / VŠ školné / převážně soukromé |
| Daně | progresivní / rovná daň / minimální |
| Sociální síť | silná / základní / minimální |
| Migrace | otevřená / regulovaná / restriktivní |
| Antidiskriminace | ústavní ochrana / jen deklarace / žádná |
| Dědictví | vysoká daň / mírná / bez daně |

Každá volba mění konkrétní čísla: šance na VŠ, riziko chudoby, věk dožití
a u migrace i složení populace. Změny jsou vidět a vysvětlené — studenti musí
vidět, že pravidla mají dopad, jinak je experiment jen generátor náhody.

## 6. Výsledky života (transparentní model)

Logistický model s veřejně vypsanými vahami (ne černá skříňka):

- **P(vystuduješ VŠ)** — báze 19 %, váhy: vzdělání rodičů, bohatství, třída, město,
  migrace, zdraví, školská politika.
- **P(život v příjmové chudobě)** — báze 9,5 %, váhy: bohatství, třída, neúplná rodina,
  zdraví, migrace, sociální síť.
- **Odhadovaný věk dožití** — 77,2 / 83,1 let podle pohlaví, upraveno o zdraví a třídu.

U čísel je vždy napsáno „model, ne předpověď" a je rozkliknuté, co k čemu přispělo.

## 7. Vizuál

- **Pixelart kreslený kódem** — sprity jako textové mřížky (paleta znaků), kreslené
  na `<canvas>` bez vyhlazování. Žádné stažené obrázky, žádná licenční rizika,
  vše funguje offline.
- **Portrét 24×24** složený z vrstev: vlasy (4) × oblečení podle třídy (4) × brýle/zdraví.
- **Ikony 12×12** pro každý atribut (muž/žena, mince, pas, žebřík, srdce, hvězda, dům, kniha, rodina).
- **Font** Press Start 2P (OFL), vložený lokálně, jen pro nadpisy — délka textu
  zůstává v čitelném system fontu (studenti to čtou na telefonu).
- **CRT efekt**: skenovací linky, vinětace, blikající kurzor, „boot" sekvence.
- **Zvuk**: krátké čtvercové pípnutí Web Audio, vypnuté defaultně (třída!), zapíná se tlačítkem.
- Respektuje `prefers-reduced-motion`.

## 8. Struktura repozitáře

```
index.html            obrazovka učitele / projektoru
student.html          obrazovka studenta (telefon)
dev.html              testovací list sprítů (není součástí hry)
assets/css/base.css   proměnné, typografie, CRT
assets/css/app.css    komponenty a obrazovky
assets/fonts/         Press Start 2P (woff2, OFL)
assets/js/rng.js      seedovaný generátor + kódování populace
assets/js/data.js     distribuce + české zdroje
assets/js/constitution.js  ústava a její dopady
assets/js/life.js     stavba populace (kvóty + korelace)
assets/js/outcomes.js model životních šancí
assets/js/pixel.js    sprite engine + veškerý pixelart
assets/js/qr.js       QR generátor (MIT, Kazuhiko Arase)
assets/js/screen.js   logika projektoru
assets/js/student.js  logika telefonu
README.md             nasazení, ovládání, údaje a zdroje
PRUVODCE.md           metodika pro hodinu (45 a 90 minut)
PLAN.md               tento dokument
```

## 9. Nasazení

GitHub Pages z větve `main` (workflow v `.github/workflows/pages.yml`).
Po nasazení učitel otevře `https://<user>.github.io/<repo>/`, v obrazovce Porod
přepíše základní adresu, pokud nesedí, a promítne QR kódy.

## 10. Co záměrně nedělám

- žádné přihlašování, jména ani ukládání dat o studentech,
- žádný server ani databázi (GitHub Pages je statické),
- žádné realistické fotky — jen pixelart,
- žádné „správné" odpovědi na konci: aplikace nemá studentům říct, jaká společnost je spravedlivá.

## 11. Zjednodušení po prvním použití

Aplikace je pomůcka do hodiny, ne samostatný výklad — učitel ji uvede sám. Proto z ní zmizelo:

- výklad Rawlse a metodické poznámky (patří do PRUVODCE),
- otázky k pravidlům i do rozpravy (vede je učitel),
- opakované popisy u karet, statistik a pravidel,
- sekce „celá populace" (totéž ukazuje tabule).

Zůstalo: 7 rozhodnutí, QR kódy, losování, karta života, tabule, souhrn a zdroje.
