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

  function newSeed() {
    var arr;
    if (root.crypto && root.crypto.getRandomValues) {
      arr = new Uint32Array(1);
      root.crypto.getRandomValues(arr);
    } else {
      arr = [((Date.now() ^ (Math.random() * 0xFFFFFFFF)) >>> 0)];
    }
    var s = (arr[0] >>> 0).toString(36);
    while (s.length < 6) s = '0' + s;
    return s.slice(-6);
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
  /* Formát: <seed>-<ústava>-<n>-<pořadí>   např. 3fk9mz-1021102-15-07 */

  function makeCode(seed, constCode, n, seat) {
    return [seed, constCode, String(n), String(seat)].join('-');
  }

  function parseCode(code) {
    if (!code) return null;
    var p = String(code).trim().split('-');
    if (p.length < 3) return null;
    var seed = p[0].replace(/[^a-z0-9]/gi, '');
    var constCode = p[1].replace(/[^0-9]/g, '');
    var n = parseInt(p[2], 10);
    var seat = p.length > 3 ? parseInt(p[3], 10) : 0;
    if (!seed || constCode.length !== Z.const.length) return null;
    if (!(n >= 3 && n <= 60)) return null;
    n = Math.round(n);
    if (seat && (seat < 1 || seat > n)) seat = 0;
    return { seed: seed, constCode: constCode, n: n, seat: seat || 0 };
  }

  Z.rng = {
    mulberry32: mulberry32,
    hash: hash,
    stream: stream,
    newSeed: newSeed,
    allocate: allocate,
    shuffle: shuffle,
    pick: pick,
    pickWeighted: pickWeighted,
    intBetween: intBetween
  };
  Z.code = { make: makeCode, parse: parseCode };
})(typeof window !== 'undefined' ? window : globalThis);
