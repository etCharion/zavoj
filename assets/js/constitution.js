/* ZÁVOJ — ústava: sedm rozhodnutí, která třída udělá PŘED losem.
   Každá volba má mechanický dopad na to, co se stane po narození.
   Kód ústavy = sedm číslic (0/1/2), např. "0000100". */
(function (root) {
  'use strict';
  var Z = root.ZAVOJ = root.ZAVOJ || {};

  var RULES = [
    {
      id: 'health', name: 'Zdravotnictví', icon: 'heart',
      q: 'Kdo platí lékaře a nemocnice?',
      options: [
        {
          id: 'public', label: 'Veřejné pro všechny',
          note: 'Každý má nárok na péči, platí se z daní a z pojištění.',
          meters: { ineq: -8, solid: 20, open: 0, mob: 8 },
          fx: { lifeAll: 1.2, lifeSick: 3.2, povSick: -0.30 }
        },
        {
          id: 'mixed', label: 'Základ zdarma, zbytek za peníze',
          note: 'Základní péče pro všechny, nadstandard a čekačky za peníze.',
          meters: { ineq: 2, solid: 6, open: 0, mob: 0 },
          fx: { lifeAll: 0.2, lifeSick: 0.6, povSick: 0 }
        },
        {
          id: 'private', label: 'Soukromé pojištění',
          note: 'Kdo si platí, je léčen. Ostatní čekají nebo nejsou.',
          meters: { ineq: 10, solid: -18, open: 0, mob: -6 },
          fx: { lifeAll: -0.5, lifeSick: -3.4, povSick: 0.55 }
        }
      ]
    },
    {
      id: 'education', name: 'Školství', icon: 'edu',
      q: 'Kolik stojí vzdělání?',
      options: [
        {
          id: 'free', label: 'Bezplatné včetně vysoké školy',
          note: 'Škola je zdarma od školky po titul.',
          meters: { ineq: -8, solid: 8, open: 2, mob: 20 },
          fx: { eduLow: 0.45, eduAll: 0.10 }
        },
        {
          id: 'tuition', label: 'Vysoká škola se školným',
          note: 'Do maturity zdarma, za titul se platí.',
          meters: { ineq: 6, solid: -4, open: 0, mob: -8 },
          fx: { eduLow: -0.55, eduAll: -0.10 }
        },
        {
          id: 'private', label: 'Převážně soukromé školy',
          note: 'Vzdělání je zboží, které si rodiče kupují.',
          meters: { ineq: 12, solid: -8, open: 2, mob: -18 },
          fx: { eduLow: -0.90, eduAll: -0.25 }
        }
      ]
    },
    {
      id: 'taxes', name: 'Daně', icon: 'coin',
      q: 'Jak se platí daně?',
      options: [
        {
          id: 'progressive', label: 'Progresivní',
          note: 'Kdo vydělává víc, platí vyšší procento.',
          meters: { ineq: -16, solid: 10, open: -2, mob: 6 },
          fx: { povAll: -0.35 }
        },
        {
          id: 'flat', label: 'Rovná daň',
          note: 'Všichni platí stejné procento.',
          meters: { ineq: 4, solid: -2, open: 0, mob: 0 },
          fx: {}
        },
        {
          id: 'minimal', label: 'Minimální daně',
          note: 'Stát bere co nejméně, ať si každý poradí sám.',
          meters: { ineq: 14, solid: -12, open: 4, mob: -4 },
          fx: { povAll: 0.42 }
        }
      ]
    },
    {
      id: 'welfare', name: 'Sociální síť', icon: 'shield',
      q: 'Co se stane, když někdo spadne?',
      options: [
        {
          id: 'strong', label: 'Silná síť',
          note: 'Podpora v nezaměstnanosti, dávky, dostupné bydlení.',
          meters: { ineq: -14, solid: 18, open: 2, mob: 8 },
          fx: { povAll: -0.55, lifeAll: 0.6 }
        },
        {
          id: 'basic', label: 'Základní',
          note: 'Jen to nejnutnější, aby lidé neskončili na ulici.',
          meters: { ineq: 0, solid: 4, open: 0, mob: 0 },
          fx: { povAll: -0.10 }
        },
        {
          id: 'minimal', label: 'Minimální',
          note: 'Každý si za svůj život odpovídá sám.',
          meters: { ineq: 12, solid: -16, open: 0, mob: -6 },
          fx: { povAll: 0.50, lifeAll: -0.6 }
        }
      ]
    },
    {
      id: 'migration', name: 'Migrace', icon: 'passport',
      q: 'Kdo se smí narodit mezi námi?',
      options: [
        {
          id: 'open', label: 'Otevřená',
          note: 'Kdo chce žít tady, může. Přibývají děti z celého světa.',
          meters: { ineq: 0, solid: 4, open: 22, mob: 4 },
          fx: { migMul: 1.6, openFx: 1 }
        },
        {
          id: 'regulated', label: 'Regulovaná',
          note: 'Vízový systém, kvóty, integrační programy.',
          meters: { ineq: 0, solid: 0, open: 0, mob: 0 },
          fx: { migMul: 1.0 }
        },
        {
          id: 'restrictive', label: 'Restriktivní',
          note: 'Hranice se uzavírají, cizinců ubývá.',
          meters: { ineq: 2, solid: -4, open: -18, mob: -2 },
          fx: { migMul: 0.45 }
        }
      ]
    },
    {
      id: 'anti', name: 'Antidiskriminace', icon: 'scale',
      q: 'Chrání zákon lidi, které společnost odsouvá?',
      options: [
        {
          id: 'strong', label: 'Ústavní ochrana',
          note: 'Zákon zakazuje diskriminaci a stát ji i vymáhá.',
          meters: { ineq: -6, solid: 6, open: 4, mob: 14 },
          fx: { disc: 0.55 }
        },
        {
          id: 'declaration', label: 'Jen prohlášení',
          note: 'Právo to říká, ale nikdo to nekontroluje.',
          meters: { ineq: 0, solid: 0, open: 0, mob: 0 },
          fx: { disc: 1.0 }
        },
        {
          id: 'none', label: 'Žádná ochrana',
          note: 'Společnost si sama rozhodne, koho bude brát vážně.',
          meters: { ineq: 8, solid: -6, open: -10, mob: -8 },
          fx: { disc: 1.35 }
        }
      ]
    },
    {
      id: 'inherit', name: 'Dědictví', icon: 'crown',
      q: 'Co se stane s majetkem po rodičích?',
      options: [
        {
          id: 'high', label: 'Vysoká dědická daň',
          note: 'Většina majetku se vrací společnosti.',
          meters: { ineq: -12, solid: 8, open: 0, mob: 6 },
          fx: { inherit: -0.45 }
        },
        {
          id: 'mild', label: 'Mírná',
          note: 'Malá daň, jinak majetek zůstává v rodině.',
          meters: { ineq: 0, solid: 0, open: 0, mob: 0 },
          fx: { inherit: -0.15 }
        },
        {
          id: 'none', label: 'Bez daně',
          note: 'Co si kdo vydělal, zůstane jeho dětem.',
          meters: { ineq: 12, solid: -6, open: 0, mob: -8 },
          fx: { inherit: 0.40 }
        }
      ]
    }
  ];

  var MOD_DEFAULT = { eduLow: 0, eduAll: 0, povAll: 0, povSick: 0, lifeAll: 0, lifeSick: 0, migMul: 1, disc: 1, inherit: 0, openFx: 0 };

  function byId(ruleId) {
    for (var i = 0; i < RULES.length; i++) if (RULES[i].id === ruleId) return RULES[i];
    return null;
  }

  /* Kód -> pole vybraných voleb. Neplatný kód spadne na prostřední volbu. */
  function parse(code) {
    var digits = String(code || '').replace(/[^0-9]/g, '');
    var out = [];
    for (var i = 0; i < RULES.length; i++) {
      var d = digits.length > i ? parseInt(digits.charAt(i), 10) : 1;
      if (!(d >= 0 && d < RULES[i].options.length)) d = 1;
      out.push(RULES[i].options[d]);
    }
    return out;
  }

  function codeOf(choices) {
    var s = '';
    for (var i = 0; i < RULES.length; i++) {
      var idx = RULES[i].options.indexOf(choices[i]);
      s += String(idx < 0 ? 1 : idx);
    }
    return s;
  }

  function modifiers(code) {
    var choices = parse(code);
    var m = {};
    for (var k in MOD_DEFAULT) m[k] = MOD_DEFAULT[k];
    choices.forEach(function (o) {
      for (var k2 in o.fx) {
        if (typeof o.fx[k2] !== 'number') continue;
        if (k2 === 'migMul') m.migMul = m.migMul * o.fx.migMul;
        else if (k2 === 'disc') m.disc = o.fx.disc;
        else m[k2] = (m[k2] || 0) + o.fx[k2];
      }
    });
    if (!isFinite(m.migMul) || m.migMul <= 0) m.migMul = 1;
    return m;
  }

  function meters(code) {
    var choices = parse(code);
    var out = { ineq: 50, solid: 50, open: 50, mob: 50 };
    choices.forEach(function (o) {
      for (var k in out) {
        var d = (o.meters && typeof o.meters[k] === 'number') ? o.meters[k] : 0;
        out[k] += d;
      }
    });
    for (var k2 in out) out[k2] = Math.max(8, Math.min(92, Math.round(50 + (out[k2] - 50) * 0.45)));
    return out;
  }

  Z.const = {
    length: RULES.length,
    rules: RULES,
    byId: byId,
    parse: parse,
    codeOf: codeOf,
    modifiers: modifiers,
    meters: meters,
    emptyCode: '1111111',
    presets: [
      { id: 'social', name: 'Sociální stát', code: '0000100', note: 'Veřejné zdravotnictví, bezplatná škola, vysoké daně, silné dávky.' },
      { id: 'liberal', name: 'Liberální', code: '1111012', note: 'Nízké daně, školné, základní síť, otevřené hranice, bez dědické daně.' },
      { id: 'conservative', name: 'Konzervativní', code: '1011212', note: 'Základní síť, rovná daň, uzavřené hranice, tradiční řád.' }
    ]
  };

  Z.meterDefs = [
    { id: 'ineq', name: 'Nerovnost', low: 'rovnost', high: 'propast' },
    { id: 'solid', name: 'Solidarita', low: 'každý sám', high: 'sdílení' },
    { id: 'open', name: 'Otevřenost', low: 'zavřeno', high: 'otevřeno' },
    { id: 'mob', name: 'Mobilita', low: 'dané osudem', high: 'jde to' }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
