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

  /* Růstový počet obyvatel: hotová populace je deterministická,
     nezávislá na pořadí kreslení. */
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

  function build(seed, constCode, n) {
    var mods = Z.const.modifiers(constCode);
    var meters = Z.const.meters(constCode);
    var seats = [];
    for (var i = 0; i < n; i++) {
      seats.push({ seat: i + 1, attr: {}, opt: {}, rank: {} });
    }

    /* --- losování atributů --- */
    GEN_ORDER.forEach(function (key) {
      var attr = Z.attrByKey[key];
      if (!attr) return;

      var weights = attr.options.map(function (o) { return o.w; });

      /* Ústava mění složení populace jen u migrace. */
      if (key === 'migration') {
        weights = attr.options.map(function (o) {
          return o.id === 'cz' ? o.w : o.w * mods.migMul;
        });
      }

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

      attr._counts = counts;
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

      /* vzhled jen jako dekorace — etnicitu portrét neznázorňuje */
      var female = s.attr.sex === 'f';
      s.look = {
        skin: Math.floor(r4 * 3),
        hair: female ? (r5 < 0.55 ? 1 : 2) : (r5 < 0.5 ? 0 : 3),
        cloth: Math.min(5, Math.max(0, Math.round((s.opt.klass.rank || 0)))),
        glasses: (s.attr.health === 'omezeni') || (s.attr.health === 'drobne' && r6 < 0.45),
        hairColor: Math.floor(rnd() * 4),
        sparkle: (s.opt.beauty.rank || 0) >= 3 ? (s.opt.beauty.rank - 2) : 0
      };
    });

    var pop = {
      seed: seed,
      constCode: constCode,
      n: n,
      mods: mods,
      meters: meters,
      seats: seats,
      choices: Z.const.parse(constCode)
    };

    seats.forEach(function (s) { s.out = Z.outcomes.compute(s, mods); });
    pop.stats = stats(pop);
    pop.helpers = helpers;
    return pop;
  }

  function round2(v) {
    if (v <= 0) return 0;
    var mag = Math.pow(10, Math.floor(Math.log(v) / Math.LN10) - 1);
    return Math.max(mag, Math.round(v / mag) * mag);
  }

  /* ---------- co ti pomůže a co tě zdrží ---------- */
  function helpers(s) {
    var plus = [], minus = [];
    var wr = s.opt.wealth.rank, kr = s.opt.klass.rank;

    if (wr >= 5) plus.push('Rodiče mají peníze na doučování, kroužky i školy, které jinde nejsou.');
    else if (wr >= 4) plus.push('Na kroužky a doučování se nehledí na cenu.');
    if (wr <= 1) minus.push('Na doučování ani kroužky nejsou peníze. Musíš se učit sám/sama.');

    if (s.attr.edu === 'vs') plus.push('Rodiče vědí, jak vypadá cesta na vysokou. Úkoly i přihlášky řeší s tebou.');
    if (s.attr.edu === 'zs') minus.push('Doma ti s učením nikdo neporadí. Musíš najít dospělého, který to umí.');

    if (s.attr.family === 'uplna') plus.push('Doma jsou dva dospělí. Když jeden padne, druhý to udrží.');
    if (s.attr.family === 'rozpadla') minus.push('Rozvod, stěhování, dva domovy. Pozornost dospělých se dělí.');
    if (s.attr.family === 'jeden') minus.push('Jeden rodič, jeden příjem. Čas ani peníze nejsou nazbyt.');

    if (s.attr.place === 'praha' || s.attr.place === 'velke') plus.push('Ve městě je gymnázium, knihovna, kroužky i lékaři pěšky.');
    if (s.attr.place === 'vesnice') minus.push('Do školy i k lékaři se jezdí autobusem. Kroužky jsou daleko.');

    if (s.attr.health === 'zdravy') plus.push('Tělo ti slouží. Můžeš sportovat i makat.');
    if (s.attr.health === 'chronicka') minus.push('Léky, kontroly, denní režim. Nemoc bere čas i energii.');
    if (s.attr.health === 'omezeni' || s.attr.health === 'tezke') minus.push('Bariéry, které ostatní nevidí, a pomoc, bez které to nejde.');

    if ((s.opt.beauty.rank || 0) >= 3) plus.push('Vzhled ti u pohovorů trochu pomůže. Není to fér, ale je to tak.');
    if ((s.opt.beauty.rank || 0) <= 1) minus.push('Lidi si tě změří pohledem dřív, než se představíš.');

    if (s.attr.migration === 'imig') minus.push('Někdo se ptá na přízvuk, papíry a „odkud jsi doopravdy“.');
    if (s.attr.siblings === 'third') minus.push('Domov je plný. Soukromí je vzácné.');
    if (s.attr.siblings === 'alone') plus.push('Veškerá pozornost i peníze rodiny jdou na tebe.');

    if (!plus.length) plus.push('Zázemí je průměrné. Nic tě netlačí, nic tě nenese.');
    if (!minus.length) minus.push('Žádná velká překážka — zatím. Život je dlouhý.');

    return { plus: plus.slice(0, 4), minus: minus.slice(0, 4) };
  }

  /* ---------- souhrn populace ---------- */
  function stats(pop) {
    var s = pop.seats;
    var uni = s.map(function (x) { return x.out.uni; });
    var pov = s.map(function (x) { return x.out.pov; });
    var life = s.map(function (x) { return x.out.life; });
    function avg(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
    var expected = {};
    Z.attrs.forEach(function (a) {
      var counts = Z.rng.allocate(pop.n, a.options.map(function (o) { return o.w; }), Z.rng.stream(pop.seed, a.key + '|count'));
      expected[a.key] = counts;
    });
    return {
      uniAvg: avg(uni), uniMin: Math.min.apply(null, uni), uniMax: Math.max.apply(null, uni),
      povAvg: avg(pov), povHigh: s.filter(function (x) { return x.out.pov > 0.2; }).length,
      lifeAvg: avg(life), lifeMin: Math.min.apply(null, life), lifeMax: Math.max.apply(null, life),
      expected: expected,
      reality: (function () {
        var r = {};
        Z.attrs.forEach(function (a) {
          var counts = a.options.map(function () { return 0; });
          pop.seats.forEach(function (st) {
            var idx = -1;
            a.options.forEach(function (o, i) { if (o.id === st.attr[a.key]) idx = i; });
            if (idx >= 0) counts[idx]++;
          });
          r[a.key] = counts;
        });
        return r;
      })()
    };
  }

  Z.life = {
    build: build,
    genOrder: GEN_ORDER,
    helpers: helpers,
    label: function (s, key) {
      var o = s.opt[key];
      return o ? o.label : '—';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
