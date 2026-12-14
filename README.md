# ZÁVOJ

Rawlsův **závoj nevědomosti** jako webová hra do semináře. Třída nejdřív schválí
pravidla společnosti. Pak se každý naskenuje přes QR kód a narodí se do náhodné
pozice — pohlaví, bohatství rodičů, občanství, třída, zdraví, krása. Podíly
odpovídají reálným českým datům přepočteným na patnáct míst.

Bez serveru, bez přihlášení, bez ukládání dat o studentech. Jeden statický web,
který běží na GitHub Pages.

**Živá verze: <https://etcharion.github.io/zavoj/>**

**→ `index.html`** je obrazovka pro učitele a projektor. **→ `student.html`**
otevírají studenti na telefonu přes QR kód.

![Titulní obrazovka](docs/nahled-titul.png)

![Tabule po narození](docs/nahled-tabule.png)

---

## Co se v aplikaci stane

| Fáze | Co dělá třída | Co dělá aplikace |
|---|---|---|
| **01 Ústava** | vyjedná 7 pravidel (zdravotnictví, školství, daně, sociální síť, migrace, antidiskriminace, dědictví) | ukazuje, jak se volby projeví na nerovnosti, solidaritě, otevřenosti a mobilitě |
| **02 Porod** | každý si naskenuje jeden z 15 QR kódů | přidělí konkrétní život podle reálných šancí |
| **03 Tabule** | hádá, kdo je kdo, učitel odhaluje | postupně odkrývá portréty a startovní pozice |
| **04 Rozprava** | „Změnili byste teď pravidla?“ | srovná nejlepší a nejhorší start, statistiky, zdroje, CSV |

Jádro experimentu: pravidla se schvalují **před** losem, ale jejich dopady se
ukážou **po** něm. Páčky profilu společnosti reagují na každou volbu hned;
na kartě studenta je u každého čísla rozkliknuté „proč“.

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

Adresa pro QR kódy se doplní sama podle toho, odkud web otevřete. V poli
„Adresa aplikace“ na obrazovce *Porod* ji zkontrolujte — musí to být adresa,
která je dostupná z telefonu (tedy `https://…github.io/zavoj/`, ne soubor na disku).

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

1. Otevřete `index.html` na projektoru. **NOVÁ HRA**.
2. Třída projde 7 pravidel. Nechte je hádat, co která volba udělá — páčky vpravo
   se hýbou hned.
3. **UZAVŘÍT ÚSTAVU** → vygeneruje se populace a 15 QR kódů.
4. Promítněte kódy. Studenti si je naskenují (je jedno, kdo který — pořadí je náhodné).
5. Studenti mají na telefonu animované narození a kartu života.

   <img src="docs/nahled-karta.png" alt="Karta života na telefonu" width="360">
6. **POKRAČOVAT NA TABULI** → odhalujte po jednom a nechte třídu hádat.
7. **NA ROZPRAVU** → dva nejrůznější lidé vedle sebe a statistiky.

**Co se obvykle stane:** dokud studenti nevědí, kým budou, volí silnou sociální
síť a bezplatné školství. Po losu začnou obhajovat svoje místo. Přesně to je
ten okamžik, kvůli kterému to celé existuje.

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
čísla je rozkliknuté, co k němu přispělo a kolik.

---

## Jak je to udělané

Statický web, žádný build, žádné závislosti ke stažení. Všechno je deterministické
ze seedu v adrese:

```
index.html?z=<seed>-<ústava>-<počet>-<místo>
student.html?z=3fk9mz-0000100-15-07
```

Projektor i telefon dopočítají **stejnou populaci** ze stejného kódu. Proto
nepotřebuje databázi ani synchronizaci — a proto funguje i tehdy, když školní
síť blokuje kdeco.

```
index.html            obrazovka učitele / projektoru
student.html          obrazovka studenta (telefon)
dev.html              testovací list sprítů (není součástí hry)
assets/css/base.css   font, barvy, CRT efekt
assets/css/app.css    komponenty a obrazovky
assets/fonts/         Press Start 2P (OFL), lokálně
assets/js/rng.js      seedovaný generátor, přepočet kvót, kód populace
assets/js/data.js     distribuce, popisky, české zdroje
assets/js/constitution.js  sedm pravidel a jejich dopady
assets/js/life.js     stavba populace (kvóty + korelace)
assets/js/outcomes.js model životních šancí
assets/js/pixel.js    sprite engine a veškerý pixelart
assets/js/qr.js       QR generátor (MIT, Kazuhiko Arase)
assets/js/screen.js   logika projektoru
assets/js/student.js  logika telefonu
```

**Veškerý pixelart je nakreslený kódem** — sprity jsou mřížky znaků, ikony se
rasterizují primitivy. Žádné stažené obrázky, žádná licenční rizika, funguje offline.

### Volitelné parametry v adrese

| Parametr | Význam |
|---|---|
| `z=<kód>` | konkrétní populace (zapisuje se sám) |
| `go=ustava\|porod\|tabule\|rozprava` | otevřít rovnou danou fázi |
| `base=<adresa>` | předvyplnit adresu aplikace pro QR kódy |
| `skip=1` (student) | přeskočit úvod a animaci, jít rovnou na kartu |

### Co jde snadno upravit

- **Podíly atributů** — `assets/js/data.js`, pole `w` u jednotlivých voleb.
- **Pravidla a jejich dopady** — `assets/js/constitution.js`, pole `fx` a `meters`.
- **Model šancí** — `assets/js/outcomes.js`, konstanty `UNI_*`, `POV_*`, `LIFE_*`.
- **Barvy a písmo** — `assets/css/base.css`, blok `:root`.
- **Počet studentů** — přímo v aplikaci na obrazovce Ústava (3–60).

Rozšíření o další atribut = přidat položku do `Z.attrs` v `data.js` a doplnit
popisek do `Z.short`. Zbytek (kvóty, korelace, karty, tabulka) se přizpůsobí sám.

---

## Soukromí

- žádné přihlašování, žádná jména, žádné účty,
- žádné odesílání dat na server — vše se počítá v prohlížeči,
- jediné ukládání je `localStorage` na učitelském počítači (rozdělaná ústava
  a seed, aby šla stránka obnovit),
- studentský telefon si nic neukládá.

## Licence

Kód: MIT (viz [LICENSE](LICENSE)). Font Press Start 2P: SIL Open Font License.
QR generátor: MIT. Podrobnosti v [THIRD_PARTY.md](THIRD_PARTY.md).

Data jsou převzatá z veřejných statistik (ČSÚ, ÚZIS, NZIP, Eurostat) a slouží
k výuce; nejde o přesnou simulaci ani o predikci konkrétního života.
