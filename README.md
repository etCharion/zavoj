# ZÁVOJ

Rawlsův **závoj nevědomosti** jako webová hra do semináře. Třída se narodí do
náhodných pozic — pohlaví, bohatství rodičů, občanství, třída, zdraví, krása.
Podíly odpovídají reálným českým datům přepočteným na počet míst ve třídě.
Na kartě **V ČR** pak každý zjistí, jaké šance z jeho startu v Česku plynou.

Bez serveru, bez přihlášení, bez ukládání dat o studentech. Jeden statický web,
který běží na GitHub Pages.

**Živá verze: <https://etcharion.github.io/zavoj/>**

**→ `index.html`** je celá aplikace. Otevře se na **tabuli**; na telefonu se sama
přepne do zobrazení **NAROZENÍ**. **→ `student.html`** je jen přesměrování pro
QR kódy vytištěné ze starší verze.

![Tabule: místo postav QR kódy, tři už odhalené](docs/nahled-tabule.png)

![Karta života na telefonu](docs/nahled-karta.png)

![Karta V ČR: co z toho pro tuhle postavu plyne](docs/nahled-postava.png)

![Situace v ČR pro celou třídu](docs/nahled-situace.png)

---

## Tři obrazovky

| Obrazovka | Co dělá třída | Co dělá aplikace |
|---|---|---|
| **01 Tabule** | naskenuje QR kód, nebo řekne číslo místa | drží celou populaci: místo postavy je na kartě QR kód, po odhalení se promění v postavu; kliknutím se postava zvětší na celou obrazovku |
| **02 Narození** | na telefonu zadá číslo místa | vylosuje konkrétní život podle reálných českých šancí a ukáže kartu bez procent |
| **03 V ČR** | přepíná mezi svou postavou a celou třídou | u své postavy ukáže šanci na VŠ, riziko chudoby a dožití; u celé třídy tabulku všech, statistiky, česká pravidla a zdroje |

Jádro experimentu: **start si nikdo nevybírá.** Pravidla, která v Česku platí,
jsou pro všechny stejná — a přesto každý dopadne jinak. Procenta se proto
neukazují hned při narození, ale až na další kartě, kde je vidět, z čeho plynou.

**Přepínač zobrazení.** Nahoře jsou tři tlačítka: *Tabule*, *Narození*, *V ČR*.
První dvě zároveň mění vzhled — tabule je stavěná na projektor a monitor,
narození na telefon (jeden sloupec, větší písmo i ovládací prvky). Na úzké
obrazovce se aplikace přepne do režimu Narození sama.

---

## Nasazení na GitHub Pages (5 minut)

1. Vytvořte na GitHubu nový repozitář (např. `zavoj`).
2. Nahrajte všechny soubory z této složky do větve `main`:

```bash
git init
git add .
git commit -m "ZÁVOJ — simulace závoje nevědomosti"
git branch -M main
git remote add origin https://github.com/UZIVATEL/zavoj.git
git push -u origin main
```

3. V repozitáři: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
   Přiložený workflow `.github/workflows/pages.yml` web po každém pushi nasadí.
4. Web poběží na `https://UZIVATEL.github.io/zavoj/`.

Adresa pro QR kódy se bere z toho, odkud je web otevřený — nic se nevyplňuje.
Kódy musí vést na veřejnou adresu (`https://…github.io/zavoj/`), ne na soubor
na disku; aplikace to pozná a na tabuli upozorní.

### Lokální spuštění

```bash
python -m http.server 8000
# → http://localhost:8000
```

Otevřít `index.html` dvojklikem jde také (pro přípravu a zkoušení), ale QR kódy
budou odkazovat na soubor, který telefon nepřečte — potřebují veřejnou adresu.

### Po aktualizaci dejte Ctrl+F5

Prohlížeč si drží staré soubory. Po nahrání nové verze na GitHub udělejte
**tvrdé obnovení** (`Ctrl+F5`, na Macu `Cmd+Shift+R`). Jinak se může stát, že
projektor běží ještě na staré verzi skriptu — a QR kódy pak nesedí s telefonem.

---

## Jak to použít v hodině

Podrobný scénář na 45 i 90 minut je v **[PRUVODCE.md](PRUVODCE.md)**. Zkráceně:

1. Otevřete web na projektoru. Jste na **tabuli** — vidíte místa s QR kódy.
2. Posuvníkem *Počet postav* nastavte, kolik je ve třídě studentů (3–60).
3. Nechte kódy promítnout, nebo je vytiskněte tlačítkem **TISK QR**
   (A4, čtyři kódy na řádek, s číslem místa).
4. Studenti si je naskenují. Na telefonu se objeví **NARODÍ SE MÍSTO 07**,
   po klepnutí se losuje život — bez procent.
5. Na tabuli odhalujte po jednom (**ODHALIT DALŠÍ**) a hádejte, kdo je kdo.
   Odhalenou postavu klepněte a zvětší se na celou obrazovku.
6. Na telefonu klepněte na **CO TĚ ČEKÁ V ČR** — objeví se šance na VŠ, riziko
   chudoby a dožití s rozkliknutým „proč“. Přepínačem **VŠICHNI** se dostanete
   k celé třídě.
7. Na projektoru otevřete **V ČR** → *Všichni*. Tabulka všech životů, průměry,
   česká pravidla a zdroje; řádek se dá rozkliknout.

**Co se obvykle stane:** studenti hájí svoje místo a ptají se, proč jsou rozdíly
tak velké. Přesně to je ten okamžik, kvůli kterému to celé existuje.

### Když student nemá QR

Na obrazovce **Narození** stačí napsat číslo místa. Kód hry je předvyplněný
(např. `O87415`) a je napsaný i na tabuli. Když se hraje druhá hra téhož dne,
řekněte třídě nový kód — jinak by se počítala populace z první hry.

---

## Reálná data, ne odhad

Každý podíl se přepočítá na počet míst v semináři (metoda největších zbytků),
takže zastoupení odpovídá skutečnosti. Vzácné kategorie (1 %) se objeví jen
občas — jako ve skutečnosti.

| Atribut | Podíly | Zdroj |
|---|---|---|
| Pohlaví | muž 51,3 % · žena 48,7 % | ČSÚ (živě narození) |
| Občanství | občan/ka ČR 82 % · 2. generace 8 % · imigrant 10 % | ČSÚ 2024: cizinci = 10,0 % populace |
| Bohatství rodičů | 7 pásem: chudoba 10 % → elita 1 % | ČSÚ/HFCS: top 10 % drží ~68 % jmění |
| Společenská třída | na okraji 6 % → vyšší třída 3 % | EGP/ISSP pro ČR |
| Vzdělání rodičů | ZŠ 13 % · vyučen 33 % · maturita 35 % · VŠ 19 % | SLDB 2021 (VŠ 18,7 %) |
| Zdraví | zdravý 72 % → těžké postižení 1,5 % | ÚZIS/NZIP (vrozené vady 3–5 %) |
| Krása | 5 pásem, zvonovité 5/20/50/20/5 | sociální percepce, nikoli biologie |
| Místo narození | Praha 12 % · velké město 20 % · menší 28 % · vesnice 40 % | ČSÚ (urbanizace) |
| Rodina | úplná 68 % · rozpadlá 27 % · jeden rodič 5 % | ČSÚ (rozvodovost ~45 %) |
| Sourozenci | jedináček 30 % · první 30 % · druhý 28 % · třetí+ 12 % | ČSÚ (plodnost 1,6) |

**Korelace.** Atributy nejsou nezávislé, ale kvóty zůstávají přesné: každé místo
dostane latentní skóre `α · pořadí(vázaný atribut) + (1−α) · náhoda` a podle něj
se rozdělí kvóty. Výsledné pořadové korelace: třída↔bohatství 0,59, vzdělání
rodičů↔bohatství 0,52, zdraví↔bohatství 0,25, město↔bohatství 0,31.
**Krása a pohlaví se losují nezávisle** — to je didakticky nejcennější moment.

**Model životních šancí** (vysoká škola, chudoba, dožití) je jednoduchý logistický
model s váhami vypsanými v `assets/js/outcomes.js`. Není to predikce. U každého
čísla je rozkliknuté, co k němu přispělo a kolik. Srovnává se s Českem: šance na
VŠ s 19 % vysokoškoláků, riziko chudoby s ~15 % dětí, dožití se 77,2 / 83,1 let.

**Co v modelu záměrně není.** Dřív si třída psala vlastní ústavu a sedm pák
měnilo výsledná čísla. Tahle verze je nemá: počítá s tím, co v Česku platí
(zdravotní pojištění, školy zdarma, dávky, daň z příjmu, migrační pravidla) a co
je popsané na kartě **V ČR**. Rozdíly mezi postavami tak jdou za startem, ne za
politikou, kterou si třída zvolila. O tom, co by se dalo změnit, se vede rozprava.

---

## Jak je to udělané

Statický web, žádný build, žádné závislosti ke stažení. Všechno je deterministické
ze seedu v adrese:

```
index.html?z=<seed>-<počet>            tabule
index.html?z=<seed>-<počet>&m=07&v=narozeni   telefon studenta
index.html?z=<seed>-<počet>&s=vcr      rovnou data
```

Projektor i telefon dopočítají **stejnou populaci** ze stejného kódu. Proto
nepotřebuje databázi ani synchronizaci — a proto funguje i tehdy, když školní
síť blokuje kdeco.

```
index.html            celá aplikace: tabule, narození, V ČR
student.html          přesměrování starých QR kódů do index.html
dev.html              testovací list sprítů (není součástí hry)
assets/css/base.css   font, barvy, CRT efekt, typografie
assets/css/app.css    komponenty, obě zobrazení, tisk
assets/fonts/         Press Start 2P (OFL), lokálně
assets/js/rng.js      seedovaný generátor, přepočet kvót, kódy her
assets/js/data.js     distribuce, popisky, české zdroje
assets/js/czech.js    co v Česku platí — podklad pro kartu V ČR
assets/js/life.js     stavba populace (kvóty + korelace)
assets/js/outcomes.js model životních šancí
assets/js/pixel.js    sprite engine a veškerý pixelart
assets/js/qr.js       QR generátor (MIT, Kazuhiko Arase)
assets/js/app.js      logika všech tří obrazovek
```

**Veškerý pixelart je nakreslený kódem** — sprity jsou mřížky znaků, ikony se
rasterizují primitivy. Žádné stažené obrázky, žádná licenční rizika, funguje offline.

**Portrét se skládá z vrstev a má ukazovat stav i postavení.** Na výběr je
12 účesů a 8 oblečení podle třídy — od mikiny se záplatou po oblek se zlatou
kravatou. Bohatství přidá zlaté brýle a řetěz, zdravotní stav hůl, naslouchátko,
stíny pod očima nebo náplast, krása úsměv, náušnice a jiskřičky. Vousy, barva
očí i obočí jsou losované zvlášť. Etnicitu portrét záměrně neznázorňuje.

### Volitelné parametry v adrese

| Parametr | Význam |
|---|---|
| `z=<seed>-<n>` | konkrétní populace (zapisuje se sám) |
| `m=<místo>` | otevřít narození daného místa |
| `v=tabule\|narozeni` | vynutit zobrazení |
| `s=tabule\|porod\|vcr` | otevřít rovnou danou obrazovku |
| `base=<adresa>` | základ pro QR kódy, když se web otevírá z disku |
| `skip=1` | přeskočit úvodní „NARODÍ SE“ a jít rovnou na kartu |

### Co jde snadno upravit

- **Podíly atributů** — `assets/js/data.js`, pole `w` u jednotlivých voleb.
- **Česká pravidla na kartě V ČR** — `assets/js/czech.js`, pole `facts`.
- **Model šancí** — `assets/js/outcomes.js`, konstanty `UNI_*`, `POV_*`, `LIFE_*`.
- **Barvy a písmo** — `assets/css/base.css`, blok `:root`.
- **Počet studentů** — posuvník přímo na tabuli (3–60).
- **Nová verze souborů** — když měníte JS nebo CSS, zvyšte `Z.version`
  v `data.js` a stejný řetězec napište do `?v=` u značek v `index.html`.
  Prohlížeč si pak nevezme starý skript z cache.

Rozšíření o další atribut = přidat položku do `Z.attrs` v `data.js` a doplnit
popisek do `Z.short`. Zbytek (kvóty, korelace, karty, tabulka) se přizpůsobí sám.

---

## Soukromí

- žádné přihlašování, žádná jména, žádné účty,
- žádné odesílání dat na server — vše se počítá v prohlížeči,
- jediné ukládání je `localStorage` na zařízení (kód hry, odhalené karty,
  zadané místo), aby šla stránka obnovit,
- studentský telefon si nic neposílá a nikam se nepřihlašuje.

## Licence

Kód: MIT (viz [LICENSE](LICENSE)). Font Press Start 2P: SIL Open Font License.
QR generátor: MIT. Podrobnosti v [THIRD_PARTY.md](THIRD_PARTY.md).

Data jsou převzatá z veřejných statistik (ČSÚ, ÚZIS, NZIP, Eurostat) a slouží
k výuce; nejde o přesnou simulaci ani o predikci konkrétního života.
