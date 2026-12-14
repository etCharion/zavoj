# ZÁVOJ — plán projektu

Simulace Rawlsova myšlenkového experimentu („závoj nevědomosti") pro seminář,
15 studentů, ve stylu počítačové hry kolem roku 2000 (pixelart, CRT).

## 1. Didaktická kostra

| Obrazovka | Co dělá třída | Co dělá aplikace |
|---|---|---|
| **Tabule** | skenuje QR nebo říká čísla míst | drží populaci; na místě postavy je QR kód, po odhalení se promění v postavu |
| **Narození** | na telefonu zadá číslo místa | vylosuje konkrétní život z reálných českých šancí, ukáže kartu bez procent |
| **V ČR** | přepíná svou postavu a celou třídu | šance na VŠ, riziko chudoby, dožití; u celé třídy tabulka, statistiky, česká pravidla, CSV |

Jádro experimentu: **start si nikdo nevybírá.** Pravidla platí pro všechny stejná,
a přesto každý dopadne jinak. Procenta se neukazují při narození, ale až na
kartě V ČR — aby bylo nejdřív vidět, kým kdo je, a teprve pak co z toho plyne.

## 2. Architektura: bez serveru

Statický web na GitHub Pages. Žádný backend, žádné API klíče, žádná databáze.

Trik: **vše je deterministické ze seedu**. Kód populace (`z=<seed>-<počet>`) je
v adrese. Učitelův projektor i telefon studenta dopočítají stejnou populaci ze
stejného seedu → není potřeba se synchronizovat přes síť.

```
projektor:  index.html?z=k7qm-15
telefon:    index.html?z=k7qm-15&m=07&v=narozeni
```

Výhody: funguje i když škola blokuje weby, nepotřebuje přihlášení, nesbírá osobní
data, učitel může projektor obnovit (F5) a nic se neztratí.

Omezení: aplikace neví, kdo si co naskenoval. Nevadí — odhalení dělá učitel na
tabuli a telefon si kartu spočítá sám.

**Kód hry.** Seed se zobrazuje jako čtyři znaky a dvojčíslí počtu míst (`K7QM15`).
Kdo otevře web bez kódu, dostane hru dne — proto jde na telefonu napsat jen číslo
místa. Druhá hra téhož dne má kód jiný a učitel ho nadiktuje.

## 3. Obrazovky

### Tabule (učitel / projektor)
1. Mřížka míst. Neodhalené místo je **QR kód** s číslem; odhalené je **postava**
   s portrétem a atributy. Kliknutí na neodhalenou kartu ji odhalí, kliknutí na
   odhalenou ji zvětší na celou obrazovku (náhled pro třídu).
2. **ODHALIT DALŠÍ** / **ODHALIT VŠECHNO**, posuvník počtu postav (3–60),
   **TISK QR** (A4, čtyři kódy na řádek) a **NOVÁ HRA**.
3. Kód hry a upozornění, když web běží z disku a QR kódy nemůžou fungovat.

### Narození (telefon)
1. Buď **NARODÍ SE MÍSTO 07** s tlačítkem (po naskenování QR), nebo formulář
   s kódem hry a číslem místa.
2. Automat na osud — deset řádků se postupně zastavuje.
3. Karta života: portrét, pohlaví, třída, TĚLO · PŮVOD · MAJETEK. Bez procent.
4. Tlačítko **CO TĚ ČEKÁ V ČR**.

### V ČR
1. **Moje postava** — tři čísla (VŠ, chudoba, dožití), srovnání s Českem
   a rozkliknuté „proč“.
2. **Všichni** — česká pravidla (zdravotnictví, školství, daně, sociální síť,
   migrace, antidiskriminace, dědictví), statistiky populace, tabulka všech míst
   (na projektoru) nebo seznam (na telefonu), zdroje a CSV.
3. Řádek tabulky se dá rozkliknout a ukáže šance daného člověka.

## 4. Data: reálné české šance

Distribuce nejsou od oka. Zdroje jsou v aplikaci i v README.

| Atribut | Kategorie a podíly | Zdroj |
|---|---|---|
| Pohlaví | muž 51,3 % · žena 48,7 % | ČSÚ, narození |
| Migrační původ | občan ČR 82 % · 2. generace 8 % · imigrant 10 % | ČSÚ 2024 (cizinci 10 %) |
| Bohatství rodičů | 7 pásem od chudoby (10 %) po elitu (1 %) | ČSÚ/HFCS (top 10 % = 68 % jmění), míra chudoby |
| Společenská třída | na okraji 6 % → vyšší třída 3 % | EGP/ISSP, ČR |
| Zdraví | zdravý 72 % → těžké postižení 1,5 % | ÚZIS (vrozené vady 3–5 %) |
| Krása | 5 pásem, zvonovité (5/20/50/20/5) | sociální percepce, nikoli biologie |
| Vzdělání rodičů | ZŠ 13 % · vyučen 33 % · maturita 35 % · VŠ 19 % | SLDB 2021 (VŠ 18,7 %) |
| Rodina | úplná 68 % · rozpadlá 27 % · jen jeden rodič 5 % | ČSÚ, rozvodovost |
| Místo | Praha 12 % · velké město 20 % · menší 28 % · vesnice 40 % | ČSÚ, urbanizace |
| Sourozenci | jedináček 30 % · první 30 % · druhý 28 % · třetí+ 12 % | ČSÚ, plodnost 1,6 |

**Přepočet na 15 studentů.** U každého atributu se podíly přepočtou na 15 míst
metodou největších zbytků (kvóty), takže 10 % chudoby = 1,5 místa → 2 místa,
a výsledné zastoupení odpovídá realitě. Kdo dostane které místo, rozhoduje seed.

**Korelace.** Atributy nejsou nezávislé, ale kvóty zůstávají přesné. Řešení: každý
student dostane latentní skóre `α·pořadí(vázaný atribut) + (1−α)·náhoda` a podle něj
se rozdělí kvóty. Krása a pohlaví se losují nezávisle — to je didakticky
nejcennější moment.

## 5. Výsledky života (transparentní model)

Logistický model s veřejně vypsanými vahami (ne černá skříňka):

- **P(vystuduješ VŠ)** — báze 19 %, váhy: vzdělání rodičů, bohatství, třída, město,
  migrace, zdraví, pohlaví.
- **P(život v příjmové chudobě)** — báze 9,5 %, váhy: bohatství, třída, neúplná
  rodina, zdraví, migrace, sourozenci, vzhled.
- **Odhadovaný věk dožití** — 77,2 / 83,1 let podle pohlaví, upraveno o zdraví
  a třídu.

U čísel je vždy napsáno „model, ne předpověď“ a je rozkliknuté, co k čemu přispělo.
**Politické páky v modelu nejsou** — počítá se s českými pravidly, která platí pro
všechny stejně, a rozdíly jdou za startem. Co by se dalo změnit, je otázka do rozpravy.

## 6. Vizuál

- **Pixelart kreslený kódem** — sprity jako textové mřížky, kreslené na `<canvas>`
  bez vyhlazování. Žádné stažené obrázky, žádná licenční rizika.
- **Portrét 20×20** z vrstev: hlava, 12 účesů, obličej (oči, obočí, pusa),
  vousy, brýle, 8 oblečení podle třídy, doplňky podle bohatství (zlaté brýle,
  řetěz, záplata) a podle zdraví (hůl, naslouchátko, stíny pod očima, náplast).
  Krása přidá úsměv, náušnice a jiskřičky. Stav a postavení mají být vidět
  na první pohled; etnicitu portrét neznázorňuje.
- **Dvě zobrazení:** *Tabule* (široká mřížka, velké QR kódy, tabulka) a *Narození*
  (jeden sloupec, větší písmo i ovládací prvky, seznam místo tabulky).
  Přepíná se samo podle šířky a dá se vynutit tlačítky nahoře.
- **Fluidní typografie** (`clamp`), žádné vodorovné přetékání, ovládací prvky
  nejméně 44 px, vstupy 16 px (kvůli zoomu na iPhonu), `env(safe-area-inset-*)`.
- **Font** Press Start 2P (OFL) jen pro nadpisy; delší text zůstává v system fontu.
- **CRT efekt** jen tam, kde nepřekáží: na tabuli bez skenovacích linek, aby QR
  kódy měly čistý kontrast.
- **Zvuk**: krátká čtvercová pípnutí, vypnutá defaultně.
- Respektuje `prefers-reduced-motion`.

## 7. Struktura repozitáře

```
index.html            celá aplikace
student.html          přesměrování starých QR kódů
dev.html              testovací list sprítů (není součástí hry)
assets/css/base.css   proměnné, typografie, CRT
assets/css/app.css    komponenty, obě zobrazení, tisk
assets/fonts/         Press Start 2P (woff2, OFL)
assets/js/rng.js      seedovaný generátor + kódy populace
assets/js/data.js     distribuce + české zdroje
assets/js/czech.js    česká pravidla pro kartu V ČR
assets/js/life.js     stavba populace (kvóty + korelace)
assets/js/outcomes.js model životních šancí
assets/js/pixel.js    sprite engine + veškerý pixelart
assets/js/qr.js       QR generátor (MIT, Kazuhiko Arase)
assets/js/app.js      logika obrazovek
README.md             nasazení, ovládání, data a zdroje
PRUVODCE.md           metodika pro hodinu (45 a 90 minut)
PLAN.md               tento dokument
```

## 8. Nasazení

GitHub Pages z větve `main` (workflow v `.github/workflows/pages.yml`).
Po nasazení učitel otevře `https://<user>.github.io/<repo>/` — adresa pro QR kódy
se doplní sama, nic se nevyplňuje.

## 9. Co záměrně nedělám

- žádné přihlašování, jména ani ukládání dat o studentech,
- žádný server ani databázi (GitHub Pages je statické),
- žádné realistické fotky — jen pixelart,
- žádné „správné“ odpovědi na konci: aplikace nemá studentům říct, jaká společnost
  je spravedlivá,
- žádnou ústavu, kterou si třída volí: pravidla jsou daná Českem a slouží jako
  pevný rám, o kterém se dá mluvit.

## 10. Zjednodušení po prvním použití

Aplikace je pomůcka do hodiny, ne samostatný výklad — učitel ji uvede sám. Proto:

- tři obrazovky místo pěti (porod a tabule se sloučily — na kartě je QR, po
  odhalení postava),
- žádná titulní obrazovka ani nastavování adresy pro QR,
- žádná ústava: nahradila ji karta V ČR s tím, co v Česku opravdu platí,
- procenta až na kartě V ČR, ne na kartě života,
- žádné opakované popisy u karet a pravidel.
