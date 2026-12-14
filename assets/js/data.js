/* ZÁVOJ — distribuce atributů podle reálných českých čísel.
   Každý podíl (%) se přepočítá na počet míst v populaci semináře.
   Zdroje jsou u každého atributu i v sekci Zdroje na obrazovce Rozprava. */
(function (root) {
  'use strict';
  var Z = root.ZAVOJ = root.ZAVOJ || {};

  Z.version = '1.0.0';

  /* Skupiny pro kartu života. */
  Z.groups = [
    { id: 'body', name: 'TĚLO', icon: 'body' },
    { id: 'origin', name: 'PŮVOD', icon: 'origin' },
    { id: 'means', name: 'MAJETEK', icon: 'means' }
  ];

  /* Atributy v pořadí, ve kterém se losují (dřívější = nezávislejší).
     alpha = jak silně se má atribut vázat na referenční pořadí (0 = čistá náhoda).
     ref   = na co se váže ('wealth', 'class', 'mix'). */
  Z.attrs = [
    {
      key: 'sex', name: 'Pohlaví', group: 'body', icon: 'sex', alpha: 0, ref: null,
      src: 'ČSÚ: podíl chlapců mezi živě narozenými 51,3 %.',
      options: [
        { id: 'm', label: 'muž', desc: 'Chlapec.', icon: 'male', w: 51.3, rank: 0 },
        { id: 'f', label: 'žena', desc: 'Dívka.', icon: 'female', w: 48.7, rank: 0 }
      ]
    },
    {
      key: 'migration', name: 'Občanství', group: 'origin', icon: 'passport', alpha: 0.15, ref: 'wealth',
      src: 'ČSÚ 2024: cizinci tvoří 10,0 % populace ČR.',
      options: [
        { id: 'cz', label: 'občan/ka ČR', desc: 'Ty i oba rodiče jste se narodili v Česku.', icon: 'cz', w: 82, rank: 2 },
        { id: 'gen2', label: 'druhá generace', desc: 'Narodil/a ses v Česku, rodiče přišli z ciziny.', icon: 'gen2', w: 8, rank: 1 },
        { id: 'imig', label: 'imigrant/ka', desc: 'Narodil/a ses v zahraničí a do Česka jsi přišel/a jako malé dítě.', icon: 'imig', w: 10, rank: 0 }
      ]
    },
    {
      key: 'wealth', name: 'Bohatství rodičů', group: 'means', icon: 'wealth', alpha: 0, ref: null,
      src: 'ČSÚ/HFCS: nejbohatších 10 % domácností drží ~68 % čistého jmění. Míra ohrožení chudobou 2024: domácnosti s dětmi 12 %, samoživitelé 36 %.',
      options: [
        {
          id: 'chudoba', label: 'pod hranicí chudoby', desc: 'Rodiče nemají žádnou rezervu, nájem spolkne většinu příjmu.',
          icon: 'wealth0', w: 10, rank: 0, net: [0, 80000], inc: [11000, 17000]
        },
        {
          id: 'nizke', label: 'nízké', desc: 'Vyjde to od výplaty k výplatě. Žádné úspory, žádné dovolené.',
          icon: 'wealth1', w: 18, rank: 1, net: [80000, 900000], inc: [17000, 26000]
        },
        {
          id: 'nizsi', label: 'nižší střední', desc: 'Starší auto, hypotéka na malý byt, rezerva na pár měsíců.',
          icon: 'wealth2', w: 26, rank: 2, net: [900000, 2500000], inc: [26000, 35000]
        },
        {
          id: 'stredni', label: 'střední', desc: 'Vlastní byt, druhé auto, dovolená u moře, něco málo našetřeno.',
          icon: 'wealth3', w: 22, rank: 3, net: [2500000, 5000000], inc: [35000, 47000]
        },
        {
          id: 'vyssi', label: 'vyšší střední', desc: 'Dva byty nebo dům, investice, doučování i kroužky bez počítání.',
          icon: 'wealth4', w: 15, rank: 4, net: [5000000, 10000000], inc: [47000, 70000]
        },
        {
          id: 'bohatsi', label: 'bohatá (top 5 %)', desc: 'Firma nebo nemovitosti, které vydělávají samy. Vlastní právník.',
          icon: 'wealth5', w: 8, rank: 5, net: [10000000, 40000000], inc: [70000, 140000]
        },
        {
          id: 'elita', label: 'elita (top 1 %)', desc: 'Majetek v desítkách milionů. Školu si nevybíráš podle ceny, ale podle prestiže.',
          icon: 'wealth6', w: 1, rank: 6, net: [40000000, 400000000], inc: [140000, 400000]
        }
      ]
    },
    {
      key: 'klass', name: 'Společenská třída', group: 'means', icon: 'klass', alpha: 0.5, ref: 'wealth',
      src: 'Rozvrstvení podle EGP/ISSP pro ČR (dělnická ~24 %, střední vrstvy ~56 %, vyšší ~14 %).',
      options: [
        { id: 'prekariat', label: 'na okraji', desc: 'Nejistá práce, exekuce, adresa se mění.', icon: 'klass0', w: 6, rank: 0 },
        { id: 'delnicka', label: 'dělnická', desc: 'Ruce a směny. Stabilní práce, ale bez vlivu.', icon: 'klass1', w: 24, rank: 1 },
        { id: 'nizsi_stredni', label: 'nižší střední', desc: 'Úředník, prodavačka, řidič. Nicoliv nic, ale vyjde to.', icon: 'klass2', w: 30, rank: 2 },
        { id: 'stredni', label: 'střední', desc: 'Učitel, zdravotní sestra, živnostník. Titul a respekt.', icon: 'klass3', w: 26, rank: 3 },
        { id: 'vyssi_stredni', label: 'vyšší střední', desc: 'Lékař, právník, manažer. Rozhoduješ o druhých.', icon: 'klass4', w: 11, rank: 4 },
        { id: 'vyssi', label: 'vyšší třída', desc: 'Majitelé, ředitelé, dědicové. Tvoje jméno otevírá dveře.', icon: 'klass5', w: 3, rank: 5 }
      ]
    },
    {
      key: 'edu', name: 'Vzdělání rodičů', group: 'means', icon: 'edu', alpha: 0.55, ref: 'mix',
      src: 'SLDB 2021: vysokoškolské vzdělání má 18,7 % obyvatel 15+, maturitu ~33 %, výuční list ~33 %, jen základní ~13 %.',
      options: [
        { id: 'zs', label: 'základní', desc: 'Ani jeden z rodičů nedokončil střední školu.', icon: 'edu0', w: 13, rank: 0 },
        { id: 'vyucen', label: 'vyučen/a', desc: 'Výuční list. Řemeslo, které uživí.', icon: 'edu1', w: 33, rank: 1 },
        { id: 'maturita', label: 'maturita', desc: 'Střední škola s maturitou.', icon: 'edu2', w: 35, rank: 2 },
        { id: 'vs', label: 'vysoká škola', desc: 'Alespoň jeden z rodičů má titul.', icon: 'edu3', w: 19, rank: 3 }
      ]
    },
    {
      key: 'health', name: 'Zdravotní stav', group: 'body', icon: 'health', alpha: 0.25, ref: 'wealth',
      src: 'ÚZIS/NZIP: vrozené vývojové vady má 3–5 % živě narozených dětí; zdravotní postižení v populaci ČR ~13 % (všechny věkové skupiny).',
      options: [
        {
          id: 'zdravy', label: 'zcela zdravý/á', desc: 'Nic tě neomezuje. Ani jsi nemusel/a k lékaři.',
          icon: 'health4', w: 72, rank: 4
        },
        {
          id: 'drobne', label: 'drobné potíže', desc: 'Alergie, astma, brýle, občas migréna. Řešitelné.',
          icon: 'health3', w: 17, rank: 3
        },
        {
          id: 'chronicka', label: 'chronická nemoc', desc: 'Diabetes 1. typu nebo epilepsie. Denní režim, léky, kontroly.',
          icon: 'health2', w: 5, rank: 2
        },
        {
          id: 'omezeni', label: 'výrazné omezení', desc: 'Vrozená vada, slabý sluch nebo zrak, berle. Bariéry všude.',
          icon: 'health1', w: 4.5, rank: 1
        },
        {
          id: 'tezke', label: 'těžké postižení', desc: 'Celoživotní péče. Bez pomoci druhých se neobejdeš.',
          icon: 'health0', w: 1.5, rank: 0
        }
      ]
    },
    {
      key: 'place', name: 'Místo narození', group: 'origin', icon: 'place', alpha: 0.35, ref: 'wealth',
      src: 'ČSÚ: v obcích do 2 000 obyvatel žije ~27 % populace, v Praze ~12 %.',
      options: [
        { id: 'praha', label: 'Praha', desc: 'Hlavní město. Všechno je blízko, všechno je drahé.', icon: 'place3', w: 12, rank: 3 },
        { id: 'velke', label: 'velké město', desc: 'Nad 50 tisíc obyvatel. Gympl, nemocnice, kino.', icon: 'place2', w: 20, rank: 2 },
        { id: 'mensi', label: 'menší město', desc: 'Do 50 tisíc. Jedna škola, jedna křižovatka.', icon: 'place1', w: 28, rank: 1 },
        { id: 'vesnice', label: 'vesnice', desc: 'Do dvou tisíc lidí. Do školy autobusem, k lékaři daleko.', icon: 'place0', w: 40, rank: 0 }
      ]
    },
    {
      key: 'family', name: 'Rodina', group: 'origin', icon: 'family', alpha: 0.35, ref: 'negativeWealth',
      src: 'ČSÚ: rozvodem projde ~45 % manželství; ~30 % dětí zažije rozpad rodiny. Samoživitelé mají míru ohrožení chudobou 36,3 %.',
      options: [
        { id: 'uplna', label: 'úplná rodina', desc: 'Oba rodiče spolu, dva příjmy, dva hlídací.', icon: 'family2', w: 68, rank: 2 },
        { id: 'rozpadla', label: 'rozpadlá rodina', desc: 'Rodiče se rozvedou. Stěhování, střídavá péče, dva domovy.', icon: 'family1', w: 27, rank: 1 },
        { id: 'jeden', label: 'jen jeden rodič', desc: 'Druhý rodič chybí. Jeden příjem, jedna únava.', icon: 'family0', w: 5, rank: 0 }
      ]
    },
    {
      key: 'siblings', name: 'Sourozenci', group: 'origin', icon: 'siblings', alpha: 0.1, ref: null,
      src: 'ČSÚ: úhrnná plodnost ~1,6 dítěte na ženu.',
      options: [
        { id: 'alone', label: 'jedináček', desc: 'Všechno pro tebe. Taky všechno očekávání pro tebe.', icon: 'sib0', w: 30, rank: 0 },
        { id: 'first', label: 'první z dětí', desc: 'Nejvíc pozornosti, nejvíc tlaku.', icon: 'sib1', w: 30, rank: 0 },
        { id: 'second', label: 'druhé v pořadí', desc: 'Vyrůstáš ve stínu i v zábavě staršího sourozence.', icon: 'sib2', w: 28, rank: 0 },
        { id: 'third', label: 'třetí a další', desc: 'Velký dům, málo soukromí, hodně hlásek.', icon: 'sib3', w: 12, rank: 0 }
      ]
    },
    {
      key: 'beauty', name: 'Krása', group: 'body', icon: 'beauty', alpha: 0, ref: null,
      src: 'Žádná objektivní stupnice neexistuje. Rozdělení odpovídá tomu, jak si lidé navzájem hodnotí vzhled (zvonová křivka).',
      options: [
        { id: 'b4', label: 'výrazně nadprůměrná', desc: 'Lidi se otáčejí. Otevírá to dveře, které jsi nezaklepal/a.', icon: 'beauty4', w: 5, rank: 4 },
        { id: 'b3', label: 'nadprůměrná', desc: 'Sympatický obličej. V rozhovorech to trochu pomáhá.', icon: 'beauty3', w: 20, rank: 3 },
        { id: 'b2', label: 'průměrná', desc: 'Nikdo se neotočí. Nikdo se neotáčí pryč.', icon: 'beauty2', w: 50, rank: 2 },
        { id: 'b1', label: 'podprůměrná', desc: 'Občas poznámka, které by ses radši nedočkal/a.', icon: 'beauty1', w: 20, rank: 1 },
        { id: 'b0', label: 'výrazně podprůměrná', desc: 'Lidi si tě nejdřív změří pohledem. A podle toho jednají.', icon: 'beauty0', w: 5, rank: 0 }
      ]
    }
  ];

  /* Podíl zemí původu u lidí s migračním původem (skladba cizinců v ČR). */
  Z.origins = [
    { id: 'ua', label: 'Ukrajina', w: 40, flag: 'ua' },
    { id: 'sk', label: 'Slovensko', w: 20, flag: 'sk' },
    { id: 'vn', label: 'Vietnam', w: 12, flag: 'vn' },
    { id: 'ru', label: 'Rusko', w: 6, flag: 'ru' },
    { id: 'pl', label: 'Polsko', w: 5, flag: 'pl' },
    { id: 'other', label: 'jiná země', w: 17, flag: 'un' }
  ];

  /* Citace pro sekci Zdroje. */
  Z.sources = [
    { t: 'Míra ohrožení příjmovou chudobou 2024', d: 'Domácnosti s dětmi 12,0 %, samoživitelé 36,3 %.', u: 'ČSÚ, 2025' },
    { t: 'Ohrožení chudobou u dětí', d: 'Přibližně 15 % dětí v ČR.', u: 'CETA / České noviny, 2025' },
    { t: 'Cizinci v České republice', d: '10,0 % populace (1 094 089 osob) k 31. 12. 2024.', u: 'ČSÚ, 2025' },
    { t: 'Naděje dožití při narození', d: 'Muži 77,2 roku, ženy 83,1 roku.', u: 'ČSÚ, 2024' },
    { t: 'Nejvyšší ukončené vzdělání', d: 'Vysokoškolské 18,7 % obyvatel 15+.', u: 'SLDB 2021' },
    { t: 'Rozdělení čistého jmění domácností', d: 'Nejbohatších 10 % drží ~68 % jmění.', u: 'ČSÚ / HFCS' },
    { t: 'Vrozené vývojové vady', d: '3–5 % živě narozených dětí.', u: 'ÚZIS / NZIP' },
    { t: 'Plodnost a rodina', d: '1,6 dítěte na ženu, rozvodem projde ~45 % manželství.', u: 'ČSÚ' },
    { t: 'Urbanizace', d: 'Obce do 2 000 obyvatel ~27 % populace, Praha ~12 %.', u: 'ČSÚ' }
  ];

  Z.attrByKey = {};
  Z.attrs.forEach(function (a) {
    Z.attrByKey[a.key] = a;
    a.options.forEach(function (o) { o.attr = a.key; });
  });

  /* Krátké popisky pro tabuli a karty (plné texty zůstávají v .label). */
  Z.short = {
    sex: { m: 'muž', f: 'žena' },
    migration: { cz: 'občan/ka ČR', gen2: '2. generace', imig: 'imigrant/ka' },
    wealth: {
      chudoba: 'pod hranicí chudoby', nizke: 'nízké', nizsi: 'nižší střední',
      stredni: 'střední', vyssi: 'vyšší střední', bohatsi: 'bohatá (top 5 %)', elita: 'elita (top 1 %)'
    },
    klass: {
      prekariat: 'na okraji', delnicka: 'dělnická', nizsi_stredni: 'nižší střední',
      stredni: 'střední', vyssi_stredni: 'vyšší střední', vyssi: 'vyšší třída'
    },
    edu: { zs: 'základní', vyucen: 'vyučen/a', maturita: 'maturita', vs: 'vysoká škola' },
    health: {
      zdravy: 'zcela zdravý/á', drobne: 'drobné potíže', chronicka: 'chronická nemoc',
      omezeni: 'výrazné omezení', tezke: 'těžké postižení'
    },
    place: { praha: 'Praha', velke: 'velké město', mensi: 'menší město', vesnice: 'vesnice' },
    family: { uplna: 'úplná rodina', rozpadla: 'rozpadlá rodina', jeden: 'jen jeden rodič' },
    siblings: { alone: 'jedináček', first: 'první z dětí', second: 'druhé v pořadí', third: 'třetí a další' },
    beauty: {
      b4: 'výrazně nadprůměrná', b3: 'nadprůměrná', b2: 'průměrná',
      b1: 'podprůměrná', b0: 'výrazně podprůměrná'
    }
  };

  Z.shortLabel = function (key, id) {
    var m = Z.short[key];
    return (m && m[id]) || (Z.option(key, id) || {}).label || id;
  };

  Z.option = function (key, id) {
    var a = Z.attrByKey[key];
    if (!a) return null;
    for (var i = 0; i < a.options.length; i++) if (a.options[i].id === id) return a.options[i];
    return null;
  };
})(typeof window !== 'undefined' ? window : globalThis);
