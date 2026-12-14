/* ZÁVOJ — model životních šancí.
   Záměrně jednoduchý a čitelný: logistický model s vypsanými vahami.
   Není to předpověď, je to ilustrace toho, jak moc záleží na startu. */
(function (root) {
  'use strict';
  var Z = root.ZAVOJ = root.ZAVOJ || {};

  function logit(p) { return Math.log(p / (1 - p)); }
  function sig(z) { return 1 / (1 + Math.exp(-z)); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  var UNI_BASE = logit(0.19);
  var POV_BASE = logit(0.095);
  var LIFE_BASE = { m: 77.2, f: 83.1 };

  /* Jak moc který stav ovlivní šanci na vysokou školu (v logitech). */
  var UNI_EDU = { zs: -1.10, vyucen: -0.45, maturita: 0.30, vs: 1.35 };
  var UNI_HEALTH = { zdravy: 0, drobne: -0.05, chronicka: -0.15, omezeni: -0.35, tezke: -0.60 };
  var UNI_PLACE = { vesnice: -0.22, mensi: 0, velke: 0.10, praha: 0.32 };
  var UNI_MIG = { cz: 0, gen2: -0.08, imig: -0.35 };

  /* Chudoba. */
  var POV_WEALTH = [1.05, 0.55, 0.15, -0.25, -0.65, -1.15, -1.60];
  var POV_KLASS = [0.55, 0.20, -0.05, -0.25, -0.50, -0.70];
  var POV_FAMILY = { uplna: 0, rozpadla: 0.35, jeden: 0.60 };
  var POV_HEALTH = { zdravy: 0, drobne: 0.10, chronicka: 0.25, omezeni: 0.45, tezke: 0.70 };
  var POV_MIG = { cz: 0, gen2: 0.10, imig: 0.30 };
  var POV_SIB = { alone: -0.05, first: 0, second: 0.05, third: 0.15 };

  /* Věk dožití. */
  var LIFE_HEALTH = { zdravy: 0, drobne: -0.6, chronicka: -3.0, omezeni: -8.0, tezke: -22.0 };
  var LIFE_SEVERITY = { zdravy: 0, drobne: 0.1, chronicka: 0.45, omezeni: 0.8, tezke: 1.0 };
  var LIFE_KLASS = [-2.0, -1.2, -0.5, 0, 0.8, 1.6];

  function rank0(v) { return typeof v === 'number' ? v : 0; }

  function compute(seat, mods) {
    var a = seat.attr;
    var wr = rank0(seat.opt.wealth.rank);
    var kr = rank0(seat.opt.klass.rank);
    var hr = rank0(seat.opt.health.rank);
    var lowWealth = wr <= 2;

    /* ---------- vysoká škola ---------- */
    var uniF = [
      { key: 'edu', label: 'vzdělání rodičů', v: UNI_EDU[a.edu] || 0 },
      { key: 'wealth', label: 'bohatství rodičů', v: ((wr - 3) / 3) * 0.55 },
      { key: 'klass', label: 'společenská třída', v: ((kr - 2.5) / 2.5) * 0.35 },
      { key: 'place', label: 'místo narození', v: UNI_PLACE[a.place] || 0 },
      { key: 'mig', label: 'migrační původ', v: (UNI_MIG[a.migration] || 0) * mods.disc },
      { key: 'health', label: 'zdraví', v: UNI_HEALTH[a.health] || 0 },
      { key: 'sex', label: 'pohlaví', v: a.sex === 'f' ? 0.25 : -0.22 },
      { key: 'policy', label: 'školská politika', v: (mods.eduAll || 0) + (mods.eduLow || 0) * (lowWealth ? 1 : 0.3) }
    ];
    var uniZ = UNI_BASE + sum(uniF);

    /* ---------- chudoba ---------- */
    var povF = [
      { key: 'wealth', label: 'bohatství rodičů', v: POV_WEALTH[wr] || 0 },
      { key: 'klass', label: 'společenská třída', v: POV_KLASS[kr] || 0 },
      { key: 'family', label: 'rodina', v: POV_FAMILY[a.family] || 0 },
      { key: 'health', label: 'zdraví', v: (POV_HEALTH[a.health] || 0) + (mods.povSick || 0) * (LIFE_SEVERITY[a.health] || 0) },
      { key: 'mig', label: 'migrační původ', v: (POV_MIG[a.migration] || 0) * mods.disc },
      { key: 'sib', label: 'sourozenci', v: POV_SIB[a.siblings] || 0 },
      { key: 'policy', label: 'sociální politika', v: (mods.povAll || 0) + (mods.inherit || 0) * (lowWealth ? 1 : -0.5) }
    ];
    /* krása: společnost ji oceňuje víc, když ji zákon nechrání */
    var beautyPenalty = ((seat.opt.beauty.rank || 0) <= 1 ? 0.22 : 0) * mods.disc;
    povF.push({ key: 'beauty', label: 'vzhled', v: beautyPenalty });
    var povZ = POV_BASE + sum(povF);

    /* ---------- věk dožití ---------- */
    var lifeF = [
      { key: 'health', label: 'zdraví', v: (LIFE_HEALTH[a.health] || 0) + (mods.lifeSick || 0) * (LIFE_SEVERITY[a.health] || 0) },
      { key: 'klass', label: 'společenská třída', v: LIFE_KLASS[kr] || 0 },
      { key: 'wealth', label: 'bohatství rodičů', v: (wr - 3) * 0.25 },
      { key: 'policy', label: 'zdravotní politika', v: (mods.lifeAll || 0) * 0.35 }
    ];
    var lifeBase = LIFE_BASE[a.sex] || 79;

    var uni = clamp(sig(uniZ), 0.02, 0.96);
    var pov = clamp(sig(povZ), 0.01, 0.85);
    var life = clamp(lifeBase + sum(lifeF), 42, 96);

    return {
      uni: uni,
      pov: pov,
      life: life,
      lifeBase: lifeBase,
      uniFactors: decompose(uniF, uniZ, sig, uni),
      povFactors: decompose(povF, povZ, sig, pov),
      lifeFactors: lifeF.filter(function (f) { return Math.abs(f.v) >= 0.4; })
        .sort(function (x, y) { return Math.abs(y.v) - Math.abs(x.v); })
    };
  }

  function sum(arr) {
    var s = 0;
    for (var i = 0; i < arr.length; i++) s += arr[i].v;
    return s;
  }

  /* Podíl jednoho faktoru: o kolik procentních bodů by se číslo změnilo,
     kdyby ten faktor neexistoval. */
  function decompose(factors, total, sigFn, p) {
    var out = factors.map(function (f) {
      var without = sigFn(total - f.v);
      return { key: f.key, label: f.label, dp: (p - without) * 100, v: f.v };
    });
    return out.sort(function (x, y) { return Math.abs(y.dp) - Math.abs(x.dp); });
  }

  Z.outcomes = {
    compute: compute,
    UNI_BASE: sig(UNI_BASE),
    POV_BASE: sig(POV_BASE),
    LIFE_BASE: LIFE_BASE
  };
})(typeof window !== 'undefined' ? window : globalThis);
