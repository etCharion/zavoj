/* ZÁVOJ — deterministický generátor náhody a kódování populace.
   Bez knihoven, funguje i z file:// (žádné moduly, jen globální namespace). */
(function (root) {
  'use strict';
  var Z = root.ZAVOJ = root.ZAVOJ || {};

  /* mulberry32 — malý, rychlý, reprodukovatelný PRNG (32bit stav). */
  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* FNV-1a 32 bit — převod řetězce na seed. */
  function hash(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  /* Nezávislý proud náhody pro každý atribut zvlášť.
     Když později přidám atribut, ostatní se neposunou. */
  function stream(seedStr, label) {
    return mulberry32(hash(seedStr + '|' + label));
  }

  function pad(n, w) {
    var s = String(n);
    while (s.length < w) s = '0' + s;
    return s;
  }

  /* Čtyři znaky base36 — tolik stačí na to, aby se dvě hry ve stejný den
     netrefily, a přitom se to dá nadiktovat ve třídě. */
  function fourChars(n) {
    var s = (n >>> 0).toString(36);
    while (s.length < 4) s = '0' + s;
    return s.slice(-4);
  }

  function newSeed() {
    if (root.crypto && root.crypto.getRandomValues) {
      var arr = new Uint32Array(1);
      root.crypto.getRandomValues(arr);
      return fourChars(arr[0]);
    }
    return fourChars((Date.now() ^ (Math.random() * 0xFFFFFFFF)) >>> 0);
  }

  /* Výchozí hra dne: kdo otevře web bez kódu, dopočítá si stejnou populaci
     jako tabule — proto jde na telefonu zadat jen číslo místa. */
  function daySeed(d) {
    d = d || new Date();
    var ymd = d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2);
    return fourChars(hash('zavoj|den|' + ymd));
  }

  /* ---------- rozdělení kvót ---------- */

  /* Přepočet podílů na n míst. Deterministické jádro (floor) + náhodné
     dorovnání podle zbytků, aby součet dal přesně n a vzácné kategorie
     (1 %) se objevily jen občas — jako ve skutečnosti. */
  function allocate(n, weights, rnd) {
    var total = 0, i;
    for (i = 0; i < weights.length; i++) total += weights[i];
    var exp = [], counts = [], sum = 0;
    for (i = 0; i < weights.length; i++) {
      exp[i] = total > 0 ? (n * weights[i]) / total : 0;
      counts[i] = Math.floor(exp[i] + 1e-9);
      sum += counts[i];
    }
    var frac = exp.map(function (e) { return e - Math.floor(e + 1e-9); });
    var rest = n - sum;
    while (rest > 0) {
      var fr = 0;
      for (i = 0; i < frac.length; i++) fr += frac[i];
      if (fr <= 1e-9) {
        counts[Math.floor(rnd() * weights.length)]++;
        rest--;
        continue;
      }
      var r = rnd() * fr, k = 0;
      for (i = 0; i < frac.length; i++) {
        r -= frac[i];
        if (r <= 0) { k = i; break; }
      }
      counts[k]++;
      frac[k] = 0;
      rest--;
    }
    return counts;
  }

  /* Fisher–Yates se seedovaným generátorem. */
  function shuffle(arr, rnd) {
    var a = arr.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor(rnd() * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function pick(arr, rnd) { return arr[Math.floor(rnd() * arr.length)]; }

  function pickWeighted(items, weights, rnd) {
    var total = 0, i;
    for (i = 0; i < weights.length; i++) total += weights[i];
    var r = rnd * total;
    for (i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  function intBetween(rnd, lo, hi) { return lo + Math.floor(rnd() * (hi - lo + 1)); }

  /* ---------- kód populace ---------- */
  /* Adresa tabule:        index.html?z=<seed>-<n>
     Adresa postavy:       index.html?z=<seed>-<n>&m=<místo>
     Kód hry na tabuli:    <seed><nn>   např. K7QM15
     Starý formát (seed-ústava-n-místo) se pořád přečte. */

  function makeCode(seed, n, seat) {
    var code = seed + '-' + n;
    if (seat) code += '-' + seat;
    return code;
  }

  function gameCode(seed, n) {
    return String(seed).toLowerCase() + pad(n, 2);
  }

  function readGame(str) {
    var s = String(str == null ? '' : str).toLowerCase().replace(/[^a-z0-9]/g, '');
    var m = /^([a-z0-9]{4})([0-9]{1,2})$/.exec(s);
    if (!m) return null;
    var n = parseInt(m[2], 10);
    if (!(n >= 3 && n <= 60)) return null;
    return { seed: m[1], n: n };
  }

  function parseCode(code) {
    if (!code) return null;
    var raw = String(code).trim();
    var game = readGame(raw);
    if (game) return { seed: game.seed, n: game.n, seat: 0 };

    var p = raw.split('-').map(function (x) { return x.trim(); }).filter(Boolean);
    if (!p.length) return null;

    var seed, n, seat = 0;
    if (p.length >= 3 && /^[0-9]{7}$/.test(p[1])) {
      /* starý formát: <seed>-<ústava>-<n>[-<místo>] */
      seed = p[0]; n = parseInt(p[2], 10); seat = p.length > 3 ? parseInt(p[3], 10) : 0;
    } else if (p.length >= 2) {
      seed = p[0]; n = parseInt(p[1], 10); seat = p.length > 2 ? parseInt(p[2], 10) : 0;
    } else {
      return null;
    }

    seed = seed.replace(/[^a-z0-9]/gi, '').toLowerCase();
    if (!seed || !(n >= 3 && n <= 60)) return null;
    n = Math.round(n);
    if (seat && (seat < 1 || seat > n)) seat = 0;
    return { seed: seed, n: n, seat: seat || 0 };
  }

  Z.rng = {
    mulberry32: mulberry32,
    hash: hash,
    stream: stream,
    newSeed: newSeed,
    daySeed: daySeed,
    allocate: allocate,
    shuffle: shuffle,
    pick: pick,
    pickWeighted: pickWeighted,
    intBetween: intBetween
  };
  Z.code = {
    make: makeCode,
    parse: parseCode,
    game: gameCode,
    readGame: readGame
  };
})(typeof window !== 'undefined' ? window : globalThis);
