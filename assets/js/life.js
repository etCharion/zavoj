/* ZÁVOJ — stavba populace.
   Podíly z data.js se přepočtou na místa v semináři (kvóty), takže
   zastoupení odpovídá realitě. Kdo které místo dostane, rozhoduje seed.
   Vázané atributy drží pořadí: bohatství -> třída -> vzdělání/zdraví/město. */
(function (root) {
  'use strict';
  var Z = root.ZAVOJ = root.ZAVOJ || {};

  /* Pořadí losování (ne pořadí na kartě). Dřívější atributy mohou
     ovlivnit pozdější, nikdy naopak. */
  var GEN_ORDER = ['sex', 'wealth', 'migration', 'klass', 'edu', 'health', 'place', 'family', 'siblings', 'beauty'];

  /* ---------- drobné formátování ---------- */
  var fmt = {
    money: function (v) {
      if (v >= 1000000) {
        var m = v / 1000000;
        var s = m >= 100 ? String(Math.round(m)) : m.toFixed(1);
        return s.replace('.', ',') + ' mil. Kč';
      }
      if (v >= 10000) return Z.fmt.thousands(Math.round(v / 1000) * 1000) + ' Kč';
      return Z.fmt.thousands(Math.round(v / 100) * 100) + ' Kč';
    },
    thousands: function (v) {
      var s = String(Math.round(v));
      var out = '', c = 0;
      for (var i = s.length - 1; i >= 0; i--) {
        out = s.charAt(i) + out;
        c++;
        if (c % 3 === 0 && i > 0) out = '\u00A0' + out;
      }
      return out;
    },
    pct: function (p) { return Math.round(p * 100) + '\u00A0%'; },
    pp: function (x) {
      var r = Math.round(x);
      return (r > 0 ? '+' : r < 0 ? '\u2212' : '±') + Math.abs(r) + '\u00A0b.';
    },
    years: function (y) { return String(Math.round(y)) + ' let'; }
  };
  Z.fmt = fmt;

  function refValue(attr, ranks) {
    var w = typeof ranks.wealth === 'number' ? ranks.wealth : 0.5;
    var k = typeof ranks.klass === 'number' ? ranks.klass : 0.5;
    if (attr.ref === 'wealth') return w;
    if (attr.ref === 'class') return k;
    if (attr.ref === 'negativeWealth') return 1 - w;
    if (attr.ref === 'mix') return 0.6 * k + 0.4 * w;
    return 0;
  }

  function normRank(opt, options) {
    var max = 0;
    for (var i = 0; i < options.length; i++) max = Math.max(max, options[i].rank || 0);
    return max > 0 ? (opt.rank || 0) / max : 0.5;
  }

  function build(seed, n) {
    n = Math.max(3, Math.min(60, Math.round(n || 15)));
    var seats = [];
    for (var i = 0; i < n; i++) {
      seats.push({ seat: i + 1, attr: {}, opt: {}, rank: {} });
    }

    /* --- losování atributů --- */
    GEN_ORDER.forEach(function (key) {
      var attr = Z.attrByKey[key];
      if (!attr) return;

      var weights = attr.options.map(function (o) { return o.w; });
      var counts = Z.rng.allocate(n, weights, Z.rng.stream(seed, key + '|count'));

      /* pytel seřazený podle pořadí (od nejnižšího zvýhodnění) */
      var bag = [];
      attr.options.forEach(function (o, oi) {
        for (var k = 0; k < counts[oi]; k++) bag.push(oi);
      });
      bag.sort(function (a, b) {
        return (attr.options[a].rank || 0) - (attr.options[b].rank || 0);
      });

      /* každé místo dostane skóre: část zděděná z vázaného atributu, část náhoda */
      var rnd = Z.rng.stream(seed, key + '|seat');
      var scores = seats.map(function (s) {
        var ref = attr.alpha > 0 ? refValue(attr, s.rank) : 0;
        return attr.alpha * ref + (1 - attr.alpha) * rnd();
      });
      var order = seats.map(function (s, si) { return si; });
      order.sort(function (a, b) { return scores[a] - scores[b]; });

      order.forEach(function (si, pos) {
        var oi = bag[pos];
        var opt = attr.options[oi];
        seats[si].attr[key] = opt.id;
        seats[si].opt[key] = opt;
        if (attr.key === 'wealth') seats[si].rank.wealth = normRank(opt, attr.options);
        if (attr.key === 'klass') seats[si].rank.klass = normRank(opt, attr.options);
        if (attr.key === 'edu') seats[si].rank.edu = normRank(opt, attr.options);
        if (attr.key === 'health') seats[si].rank.health = normRank(opt, attr.options);
      });
    });

    /* --- doplnění konkrétností --- */
    seats.forEach(function (s) {
      var w = s.opt.wealth;
      var rnd = Z.rng.stream(seed, 'life|' + s.seat);
      var r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd(), r5 = rnd(), r6 = rnd();

      s.money = {
        net: Math.round(round2(w.net[0] + (w.net[1] - w.net[0]) * Math.pow(r1, 2))),
        inc: Math.round(round2(w.inc[0] + (w.inc[1] - w.inc[0]) * Math.pow(r2, 1.6)) / 500) * 500
      };

      s.origin = null;
      if (s.attr.migration !== 'cz') {
        s.origin = Z.rng.pickWeighted(Z.origins, Z.origins.map(function (o) { return o.w; }), r3);
      }

      /* Vzhled není dekorace: postava má vypadat jako svůj stav a postavení.
         Etnicitu portrét záměrně neznázorňuje. */
      var female = s.attr.sex === 'f';
      var health = s.attr.health;
      var wr = s.opt.wealth.rank || 0;
      var kr = s.opt.klass.rank || 0;
      var br = s.opt.beauty.rank || 0;
      var r7 = rnd(), r8 = rnd(), r9 = rnd(), r10 = rnd(), r11 = rnd(), r12 = rnd();

      /* vlasy: mužské a ženské sady (0–11 v pixel.js), mužské s váhou */
      var HAIR_M = [0, 0, 0, 3, 4, 4, 6, 11, 5];
      var HAIR_F = [1, 1, 2, 2, 2, 9, 9, 10, 11];
      /* oblečení podle třídy: dvě možnosti na každou vrstvu */
      var OUTFITS = [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [6, 7]];
      var outfit = OUTFITS[Math.max(0, Math.min(5, kr))];
      var cloth = outfit.length > 1 && r8 < 0.5 ? outfit[1] : outfit[0];
      var glassesChance = { zdravy: 0.15, drobne: 0.45, chronicka: 0.4, omezeni: 0.75, tezke: 0.85 }[health] || 0;

      s.look = {
        skin: Math.floor(r4 * 3),
        hair: (female ? HAIR_F : HAIR_M)[Math.floor(r5 * 9) % 9],
        hairColor: Math.floor(r7 * 4),
        cloth: cloth,
        glasses: r6 < glassesChance,
        glassesGold: wr >= 5 && r9 < 0.7,
        eye: Math.floor(r9 * 3),
        brow: Math.floor(r10 * 3),
        mouth: br >= 3 ? (r11 < 0.65 ? 1 : 0) : (br <= 1 ? (r11 < 0.4 ? 3 : 0) : 0),
        beard: !female && r12 < 0.32 ? (r12 < 0.14 ? 2 : (r12 < 0.24 ? 3 : 1)) : 0,
        earring: female && (br >= 2 || wr >= 5) && r12 < 0.75,
        chain: wr >= 5 && cloth < 5,
        patch: wr <= 1 && cloth <= 3,
        cane: health === 'omezeni' || health === 'tezke',
        plaster: health === 'drobne' && r10 < 0.35,
        hearing: health === 'tezke' ? r9 < 0.85 : (health === 'omezeni' && r9 < 0.4),
        bags: health === 'chronicka' || health === 'omezeni' || health === 'tezke',
        sparkle: br >= 3 ? br - 2 : 0
      };
    });

    var pop = { seed: seed, n: n, seats: seats };
    seats.forEach(function (s) { s.out = Z.outcomes.compute(s); });
    pop.stats = stats(pop);
    return pop;
  }

  function round2(v) {
    if (v <= 0) return 0;
    var mag = Math.pow(10, Math.floor(Math.log(v) / Math.LN10) - 1);
    return Math.max(mag, Math.round(v / mag) * mag);
  }

  /* ---------- souhrn populace ---------- */
  function stats(pop) {
    var s = pop.seats;
    var uni = s.map(function (x) { return x.out.uni; });
    var pov = s.map(function (x) { return x.out.pov; });
    var life = s.map(function (x) { return x.out.life; });
    function avg(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
    return {
      uniAvg: avg(uni), uniMin: Math.min.apply(null, uni), uniMax: Math.max.apply(null, uni),
      povAvg: avg(pov),
      lifeAvg: avg(life), lifeMin: Math.min.apply(null, life), lifeMax: Math.max.apply(null, life)
    };
  }

  Z.life = {
    build: build,
    genOrder: GEN_ORDER,
    label: function (s, key) {
      var o = s.opt[key];
      return o ? o.label : '—';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
