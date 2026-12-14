/* ZÁVOJ — pixelart kreslený kódem.
   Nic se nenačítá, nic nestahuje: sprity jsou mřížky znaků, ikony se
   rasterizují primitivy. Funguje offline a bez licenčních rizik. */
(function (root) {
  'use strict';
  var Z = root.ZAVOJ = root.ZAVOJ || {};

  var PALETTE = {
    ' ': null, '.': null,
    'K': '#0d0a12', /* obrys */
    'S': '#f2c9a2', /* kůže */
    's': '#d69b72', /* stín kůže */
    'm': '#8a4132', /* rty */
    'H': '#2b1d16', /* vlasy */
    'h': '#6b4526',
    'W': '#efe9d8', /* bílá */
    'E': '#16121c', /* oko */
    'B': '#3a6390', /* modrá */
    'b': '#26425f',
    'G': '#4c7a3e', /* zelená */
    'g': '#8d8f9a', /* šedá */
    'd': '#35353f', /* tmavá šedá */
    'M': '#c9a227', /* zlato */
    'x': '#9a9cae', /* šedá (brýle, stíny) */
    'r': '#9c4034', /* červená */
    'N': '#1c1b26', /* tmavý oblek */
    'n': '#34324a', /* tmavý oblek, světlo */
    'P': '#7a6446', /* záplata */
    'p': '#a88a5e', /* nit na záplatě */
    'A': '#8fb3c9', /* zdravotní pomůcka */
    'Q': '#8f6f63'  /* stíny pod očima */
  };

  var SKIN = [
    { S: '#f6d3ac', s: '#dcae84' },
    { S: '#eec49a', s: '#cf9a70' },
    { S: '#d9a978', s: '#b98757' }
  ];
  var HAIR = [
    { H: '#241a14', h: '#4a3226' },
    { H: '#4a2c1a', h: '#7a4a2a' },
    { H: '#c99a3e', h: '#e8c46a' },
    { H: '#7e3320', h: '#a8502e' }
  ];

  /* ---------- kreslení mřížek ---------- */
  function spriteCanvas(sprite, scale, overrides) {
    var src = Array.isArray(sprite) ? sprite : (SPRITES[sprite] || []);
    var h = src.length, w = 0, y, x;
    for (y = 0; y < h; y++) w = Math.max(w, src[y].length);
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var g = c.getContext('2d');
    var pal = PALETTE;
    if (overrides) {
      pal = {};
      for (var k in PALETTE) pal[k] = PALETTE[k];
      for (var k2 in overrides) pal[k2] = overrides[k2];
    }
    for (y = 0; y < h; y++) {
      var row = src[y];
      for (x = 0; x < row.length; x++) {
        var col = pal[row.charAt(x)];
        if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
      }
    }
    if (scale && scale !== 1) {
      var big = document.createElement('canvas');
      big.width = w * scale; big.height = h * scale;
      var bg = big.getContext('2d');
      bg.imageSmoothingEnabled = false;
      bg.drawImage(c, 0, 0, w * scale, h * scale);
      return big;
    }
    return c;
  }

  /* ---------- ikony: rastrové primitivy ---------- */
  var IW = 12, IH = 12;

  function grid(w, h) {
    var g = [];
    for (var y = 0; y < h; y++) {
      var r = [];
      for (var x = 0; x < w; x++) r.push(' ');
      g.push(r);
    }
    return g;
  }
  function px(g, x, y, ch) {
    x = Math.round(x); y = Math.round(y);
    if (y >= 0 && y < g.length && x >= 0 && x < g[0].length) g[y][x] = ch;
  }
  function rect(g, x, y, w, h, ch) {
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) px(g, x + i, y + j, ch);
  }
  function line(g, x0, y0, x1, y1, ch) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    var sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
    for (;;) {
      px(g, x0, y0, ch);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }
  function disc(g, cx, cy, r, ch) {
    for (var y = 0; y < g.length; y++) {
      for (var x = 0; x < g[0].length; x++) {
        var dx = x - cx, dy = y - cy;
        if (Math.sqrt(dx * dx + dy * dy) <= r) px(g, x, y, ch);
      }
    }
  }
  function ring(g, cx, cy, r, ch) {
    for (var y = 0; y < g.length; y++) {
      for (var x = 0; x < g[0].length; x++) {
        var dx = x - cx, dy = y - cy;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d <= r && d >= r - 1.1) px(g, x, y, ch);
      }
    }
  }
  function poly(g, pts, ch) {
    var minY = 1e9, maxY = -1e9, i;
    for (i = 0; i < pts.length; i++) { minY = Math.min(minY, pts[i][1]); maxY = Math.max(maxY, pts[i][1]); }
    for (var y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      var xs = [];
      for (i = 0; i < pts.length; i++) {
        var a = pts[i], b = pts[(i + 1) % pts.length];
        var ay = a[1], by = b[1];
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          xs.push(a[0] + (y - ay) / (by - ay) * (b[0] - a[0]));
        }
      }
      xs.sort(function (p, q) { return p - q; });
      for (i = 0; i + 1 < xs.length; i += 2) {
        for (var x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x++) px(g, x, y, ch);
      }
    }
  }
  /* obrys: každá prázdná buňka vedle výplně dostane K */
  function outlinePass(g) {
    var w = g[0].length, h = g.length, out = [];
    for (var y = 0; y < h; y++) {
      out.push(g[y].slice());
    }
    for (var y2 = 0; y2 < h; y2++) {
      for (var x = 0; x < w; x++) {
        if (g[y2][x] !== ' ') continue;
        var n = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (var i = 0; i < n.length; i++) {
          var xx = x + n[i][0], yy = y2 + n[i][1];
          if (yy >= 0 && yy < h && xx >= 0 && xx < w && g[yy][xx] !== ' ' && g[yy][xx] !== 'K') {
            out[y2][x] = 'K';
            break;
          }
        }
      }
    }
    return out;
  }
  function toRows(g) {
    return g.map(function (r) { return r.join(''); });
  }

  var ICON_DRAW = {
    male: function (g) {
      ring(g, 4, 8, 3.4, 'X');
      disc(g, 4, 8, 1.4, ' ');
      line(g, 6.4, 5.6, 9.5, 2.4, 'X');
      line(g, 9, 2, 10, 2, 'X');
      line(g, 9, 2, 9, 3, 'X');
      line(g, 7.6, 2.2, 9.8, 2.2, 'X');
      line(g, 9.6, 2.2, 9.6, 4.2, 'X');
    },
    female: function (g) {
      ring(g, 6, 4.6, 3.2, 'X');
      disc(g, 6, 4.6, 1.3, ' ');
      line(g, 6, 8, 6, 11, 'X');
      line(g, 3.4, 9, 8.6, 9, 'X');
    },
    coin: function (g) {
      disc(g, 6, 6, 4.6, 'X');
      ring(g, 6, 6, 2.4, 'x');
      px(g, 6, 4, 'x'); px(g, 6, 5, 'x'); px(g, 6, 6, 'x'); px(g, 6, 7, 'x');
    },
    ladder: function (g) {
      line(g, 3, 1, 3, 10, 'X');
      line(g, 8, 1, 8, 10, 'X');
      line(g, 3, 3, 8, 3, 'X');
      line(g, 3, 6, 8, 6, 'X');
      line(g, 3, 9, 8, 9, 'X');
    },
    heart: function (g) {
      disc(g, 4, 4, 2.3, 'X');
      disc(g, 7.4, 4, 2.3, 'X');
      poly(g, [[1.8, 4.6], [9.6, 4.6], [5.7, 10.4]], 'X');
    },
    sparkle: function (g) {
      line(g, 6, 0.5, 6, 10.5, 'X');
      line(g, 1, 5.5, 11, 5.5, 'X');
      line(g, 3, 3, 9, 8, 'x');
      line(g, 9, 3, 3, 8, 'x');
    },
    house: function (g) {
      poly(g, [[0.5, 5], [6, 0.6], [11.5, 5]], 'X');
      rect(g, 2, 5, 8, 6, 'X');
      rect(g, 5, 7, 2.5, 4, 'x');
    },
    book: function (g) {
      poly(g, [[0.6, 2], [5.6, 3.2], [5.6, 10], [0.6, 9]], 'X');
      poly(g, [[11.4, 2], [6.4, 3.2], [6.4, 10], [11.4, 9]], 'x');
      rect(g, 0, 1, 12, 1, 'K');
    },
    family: function (g) {
      disc(g, 3, 3, 1.8, 'X');
      poly(g, [[1, 11], [1.2, 6], [4.8, 6], [5, 11]], 'X');
      disc(g, 8.6, 3.4, 1.8, 'X');
      poly(g, [[6.8, 11], [7, 6.4], [10.4, 6.4], [10.6, 11]], 'X');
      rect(g, 5, 8, 1.6, 3, 'x');
    },
    sib: function (g) {
      disc(g, 4, 4, 2, 'X');
      poly(g, [[2, 11], [2.2, 7], [5.8, 7], [6, 11]], 'X');
      disc(g, 9, 5.5, 1.6, 'x');
      poly(g, [[7.4, 11], [7.6, 8], [10.4, 8], [10.6, 11]], 'x');
    },
    passport: function (g) {
      rect(g, 1, 1, 10, 10, 'X');
      rect(g, 2, 2, 8, 8, ' ');
      ring(g, 6, 6, 2.6, 'X');
      line(g, 6, 3.4, 6, 8.6, 'x');
    },
    shield: function (g) {
      poly(g, [[0.6, 1], [11.4, 1], [11.4, 6.5], [6, 11.4], [0.6, 6.5]], 'X');
      poly(g, [[2.6, 3], [9.4, 3], [9.4, 6.2], [6, 9.2], [2.6, 6.2]], 'x');
    },
    scale: function (g) {
      line(g, 1, 2.4, 11, 2.4, 'X');
      line(g, 6, 1, 6, 11, 'X');
      line(g, 3, 10.4, 9, 10.4, 'X');
      line(g, 1, 2.6, 1, 4.4, 'x');
      line(g, 11, 2.6, 11, 4.4, 'x');
      rect(g, 0, 4.6, 3, 1.4, 'x');
      rect(g, 9, 4.6, 3, 1.4, 'x');
    },
    crown: function (g) {
      poly(g, [[0.6, 4], [2.6, 7.5], [4.4, 4], [6, 8], [7.6, 4], [9.4, 7.5], [11.4, 4], [11.4, 10], [0.6, 10]], 'X');
      rect(g, 0.6, 9, 10.8, 1.6, 'x');
    },
    die: function (g) {
      rect(g, 1, 1, 10, 10, 'X');
      rect(g, 2, 2, 8, 8, ' ');
      px(g, 4, 4, 'X'); px(g, 8, 4, 'X'); px(g, 6, 6, 'X'); px(g, 4, 8, 'X'); px(g, 8, 8, 'X');
    },
    hourglass: function (g) {
      poly(g, [[1, 0.6], [11, 0.6], [6, 6]], 'X');
      poly(g, [[1, 11.4], [11, 11.4], [6, 6]], 'x');
      rect(g, 0.6, 0, 10.8, 1, 'K');
      rect(g, 0.6, 11, 10.8, 1, 'K');
    },
    veil: function (g) {
      poly(g, [[0.6, 2], [11.4, 2], [11.4, 9], [9, 11], [3, 11], [0.6, 9]], 'X');
      rect(g, 3, 5, 2, 1.6, ' ');
      rect(g, 7, 5, 2, 1.6, ' ');
      rect(g, 5, 8, 2, 1, 'x');
    },
    star: function (g) {
      poly(g, [[6, 0.4], [7.4, 4], [11.4, 4], [8.2, 6.4], [9.4, 10.4], [6, 8], [2.6, 10.4], [3.8, 6.4], [0.6, 4], [4.6, 4]], 'X');
    },
    arrow: function (g) {
      line(g, 0.6, 6, 8, 6, 'X');
      poly(g, [[7, 2.6], [11.4, 6], [7, 9.4]], 'X');
    },
    check: function (g) {
      line(g, 0.6, 6, 4, 10, 'X');
      line(g, 4, 10, 11, 1.4, 'X');
    },
    cross: function (g) {
      line(g, 1, 1, 10.5, 10.5, 'X');
      line(g, 10.5, 1, 1, 10.5, 'X');
    },
    person: function (g) {
      disc(g, 6, 3.2, 2.4, 'X');
      poly(g, [[2, 11.4], [2.4, 6.4], [9.6, 6.4], [10, 11.4]], 'X');
    },
    globe: function (g) {
      ring(g, 6, 6, 4.8, 'X');
      line(g, 6, 1.4, 6, 10.6, 'x');
      line(g, 1.4, 6, 10.6, 6, 'x');
      ring(g, 6, 6, 2.2, 'x');
    },
    wallet: function (g) {
      rect(g, 0.6, 2, 10.8, 8.4, 'X');
      rect(g, 1.6, 3, 9.8, 3, 'x');
      rect(g, 7, 6, 4, 2.6, 'K');
      px(g, 8, 7, 'x');
    },
    flame: function (g) {
      poly(g, [[6, 0.4], [9, 5], [8, 11], [4, 11], [3, 5]], 'X');
      poly(g, [[6, 5], [7, 8], [6, 10.5], [5, 8]], 'x');
    }
  };

  var ICON_ROWS = {};

  function iconRows(name) {
    if (ICON_ROWS[name]) return ICON_ROWS[name];
    var draw = ICON_DRAW[name] || ICON_DRAW.star;
    var g = grid(IW, IH);
    draw(g);
    ICON_ROWS[name] = toRows(outlinePass(g));
    return ICON_ROWS[name];
  }

  /* vrací vždy nový canvas (cloneNode u canvasu zahodí rastr) */
  function icon(name, color, shade, scale) {
    var rows = iconRows(name);
    var c = spriteCanvas(rows, 1, {
      X: color || '#d9d2bd',
      x: shade || '#8f8a78',
      K: '#0d0a12'
    });
    if (scale && scale > 1) {
      var out = document.createElement('canvas');
      out.width = IW * scale; out.height = IH * scale;
      var ctx = out.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(c, 0, 0, IW * scale, IH * scale);
      return out;
    }
    return c;
  }

  /* ---------- portrét ---------- */
  /* 20×20 mřížka, vrstvy: vozík → oblečení → záplata/řetěz → hlava → vlasy
     → obličej → vousy → brýle → šperk → hůl. Stav a postavení mají být vidět
     na první pohled: oblek a zlato nahoře, záplata a mikina dole, hůl nebo
     vozík u zdravotního omezení. Etnicitu portrét záměrně neznázorňuje. */
  var SPR = {
    head: [
      '....................',
      '....................',
      '....................',
      '......KKKKKKKK......',
      '.....KSSSSSSSSK.....',
      '.....KSSSSSSSSK.....',
      '.....KSSSSSSSSK.....',
      '....sKSSSSSSSSKs....',
      '....sKSSSSSSSSKs....',
      '....sKSSSSSSSSKs....',
      '.....KSSSSSSSSK.....',
      '.....KSSSSSSSSK.....',
      '.....KSSSSSSSSK.....',
      '......KSSSSSSK......',
      '.......KSSSSK.......',
      '.......KKSSKK.......',
      '....................',
      '....................',
      '....................',
      '....................'
    ],
    face: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '.....K.E....E.K.....',
      '.....K...s....K.....',
      '....................',
      '.....K...ss...K.....',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................'
    ],
    glasses: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '......xxx..xxx......',
      '......x.x..x.x......',
      '......xxx..xxx......',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................'
    ]
  };

  /* 12 účesů. Dlouhé prameny drží jen kraje (x 4–5 a 14–15), aby nezakryly oči. */
  var HAIRS = [
    [ /* 0 krátké, mužské */
      '....................',
      '....................',
      '......HHHHHHHH......',
      '.....HHHHHHHHHH.....',
      '.....HHHHHHHHHH.....',
      '.....Hh......hH.....',
      '......h......h......',
      '....................'
    ],
    [ /* 1 dlouhé, ženské */
      '....................',
      '....................',
      '......HHHHHHHH......',
      '.....HHHHHHHHHH.....',
      '....HHHHHHHHHHHH....',
      '....Hh........hH....',
      '....Hh........hH....',
      '....Hh........hH....',
      '....Hh........hH....',
      '....Hh........hH....',
      '....Hh........hH....',
      '.....h........h.....'
    ],
    [ /* 2 bob */
      '....................',
      '........HHHH........',
      '......HHHHHHHH......',
      '.....HHHHHHHHHH.....',
      '.....HHHHHHHHHH.....',
      '.....Hh......hH.....',
      '.....Hh......hH.....',
      '......H......H......'
    ],
    [ /* 3 kudrnaté */
      '....................',
      '......H..HH..H......',
      '......HHHHHHHH......',
      '.....HHHHHHHHHH.....',
      '.....HHHHHHHHHH.....',
      '.....hH......Hh.....',
      '......H......H......'
    ],
    [ /* 4 ježek */
      '....................',
      '....................',
      '......HHHHHHHH......',
      '......H......H......',
      '.....h........h.....'
    ],
    [ /* 5 pleš */
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '.....h........h.....',
      '.....h........h.....'
    ],
    [ /* 6 ustupující vlasová linie */
      '....................',
      '....................',
      '....................',
      '......H......H......',
      '.....H........H.....',
      '.....H........H.....',
      '.....h........h.....'
    ],
    [ /* 7 culík */
      '....................',
      '....................',
      '......HHHHHHHH......',
      '.....HHHHHHHHHH.....',
      '.....HHHHHHHHHH.....',
      '.....Hh......hH.....',
      '......h......hHH....',
      '............H..H....',
      '............HHH.....'
    ],
    [ /* 8 drdol */
      '..........HH........',
      '.........HHHH.......',
      '........HHHHHH......',
      '......HHHHHHHH......',
      '.....HHHHHHHHHH.....',
      '.....Hh......hH.....',
      '......h......h......'
    ],
    [ /* 9 vlnité dlouhé */
      '....................',
      '....................',
      '......HHHHHHHH......',
      '.....HHHHHHHHHH.....',
      '....HHHHHHHHHHHH....',
      '....Hh........hH....',
      '...Hh..........hH...',
      '...Hh..........hH...',
      '....h..........h....',
      '...Hh..........hH...',
      '....h..........h....',
      '....h..........h....'
    ],
    [ /* 10 mikádo */
      '....................',
      '....................',
      '.......HHHHHH.......',
      '.....HHHHHHHHHH.....',
      '.....HHHHHHHHHH.....',
      '.....Hh......hH.....',
      '.....Hh......hH.....'
    ],
    [ /* 11 afro */
      '.......HHHHHH.......',
      '.....HHHHHHHHHH.....',
      '....HHHHHHHHHHHH....',
      '...HHHHHHHHHHHHHH...',
      '...Hh..........hH...',
      '....h..........h....',
      '....h..........h....'
    ]
  ];

  /* 8 oblečení podle třídy: 0–2 na okraji a v dělnické, 6–7 nahoře. */
  var CLOTHES = [
    [ /* 0 ošuntělá mikina */
      '.....KggdggdggK.....',
      '....KggggggggggK....',
      '...KgggggggggggK....',
      '..KgggggggggggggK...'
    ],
    [ /* 1 pracovní bunda */
      '.....KrrrdrrrrK.....',
      '....KrrrrdrrrrrK....',
      '...KrrrrrddrrrrrK...',
      '..KrrrrrddrrrrrrrK..'
    ],
    [ /* 2 tričko */
      '.....KBBBSSBBBK.....',
      '....KBBBBBBBBBBK....',
      '...KBBBBBBBBBBBBK...',
      '..KBBBBBBBBBBBBBBK..'
    ],
    [ /* 3 košile */
      '.....KWWWSSWWWK.....',
      '....KWWWWxWWWWWK....',
      '...KWWWWWxWWWWWWK...',
      '..KWWWWWWxWWWWWWWK..'
    ],
    [ /* 4 svetr */
      '.....KGGGWWGGGK.....',
      '....KGGGGWWGGGGK....',
      '...KGGGGGWWGGGGGK...',
      '..KGGGGGGWWGGGGGGK..'
    ],
    [ /* 5 sako, otevřený límec */
      '.....KdddWWdddK.....',
      '....KddddWWddddK....',
      '...KdddddWWdddddK...',
      '..KddddddWWddddddK..'
    ],
    [ /* 6 oblek s kravatou */
      '.....KdddSSdddK.....',
      '....KddddBBddddK....',
      '...KdddddBBdddddK...',
      '..KddddddBBddddddK..'
    ],
    [ /* 7 oblek elity se zlatou kravatou */
      '.....KNNNWWNNNK.....',
      '....KNNNNMMNNNNK....',
      '...KNNNNNMMNNNNNK...',
      '..KNNNNNNMMNNNNNNK..'
    ]
  ];

  function stampRows(g, rows, oy) {
    for (var y = 0; y < rows.length; y++) {
      var r = rows[y];
      for (var x = 0; x < r.length; x++) {
        var ch = r.charAt(x);
        if (ch === '.' || ch === ' ') continue;
        px(g, x, oy + y, ch);
      }
    }
  }

  function composePortrait(look, scale) {
    look = look || {};
    var g = grid(20, 20);


    /* 1. oblečení */
    var ci = Math.max(0, Math.min(CLOTHES.length - 1, look.cloth || 0));
    stampRows(g, CLOTHES[ci], 20 - CLOTHES[ci].length);

    /* 2. zlato a záplata */
    if (look.chain) {
      px(g, 8, 16, 'M'); px(g, 11, 16, 'M');
      px(g, 9, 17, 'M'); px(g, 10, 17, 'M');
    }
    if (look.patch) {
      px(g, 7, 18, 'P'); px(g, 8, 18, 'P'); px(g, 8, 19, 'P');
    }

    /* 3. hlava, náušnice, vlasy, obličej */
    stampRows(g, SPR.head, 0);
    var hi = (look.hair || 0) % HAIRS.length;
    var longHair = (hi === 1 || hi === 9);
    if (look.earring && !longHair) { px(g, 4, 10, 'M'); px(g, 15, 10, 'M'); }
    stampRows(g, HAIRS[hi], 0);
    stampRows(g, SPR.face, 0);

    /* oči a stíny pod nimi */
    var eyes = ['E', 'B', 'G'];
    var eye = eyes[(look.eye || 0) % eyes.length];
    px(g, 7, 8, eye); px(g, 12, 8, eye);
    if (look.bags) { px(g, 7, 9, 'Q'); px(g, 12, 9, 'Q'); }

    /* obočí: 0 rovné, 1 jemné, 2 zvednuté */
    if (look.brow === 1) {
      px(g, 8, 7, 'H'); px(g, 11, 7, 'H');
    } else if (look.brow === 2) {
      px(g, 7, 6, 'H'); px(g, 8, 6, 'H');
      px(g, 11, 6, 'H'); px(g, 12, 6, 'H');
    } else {
      px(g, 7, 7, 'H'); px(g, 8, 7, 'H');
      px(g, 11, 7, 'H'); px(g, 12, 7, 'H');
    }

    /* pusa: 0 neutrální, 1 úsměv, 2 široká, 3 zamračená. Kreslí se barvou rtů,
       ne stínem kůže — jinak působí jako knír. */
    if (look.mouth === 1) {
      px(g, 8, 11, 'm'); px(g, 11, 11, 'm');
      px(g, 9, 12, 'm'); px(g, 10, 12, 'm');
    } else if (look.mouth === 2) {
      for (var mo = 8; mo <= 11; mo++) px(g, mo, 11, 'm');
      px(g, 9, 12, 'm'); px(g, 10, 12, 'm');
    } else if (look.mouth === 3) {
      for (var m3 = 8; m3 <= 11; m3++) px(g, m3, 12, 'm');
    } else {
      px(g, 9, 11, 'm'); px(g, 10, 11, 'm');
    }

    /* vousy: 1 strniště, 2 plnovous, 3 knír */
    if (look.beard === 1) {
      for (var b1 = 7; b1 <= 12; b1++) px(g, b1, 13, 'h');
      for (var b2 = 8; b2 <= 11; b2++) px(g, b2, 14, 'h');
    } else if (look.beard === 2) {
      for (var by = 12; by <= 13; by++) {
        for (var b3 = 6; b3 <= 13; b3++) px(g, b3, by, 'H');
      }
      for (var b4 = 7; b4 <= 12; b4++) px(g, b4, 14, 'H');
    } else if (look.beard === 3) {
      px(g, 9, 10, 'H'); px(g, 10, 10, 'H');
    }

    /* brýle, náušnice u dlouhých vlasů, naslouchátko, hůl */
    if (look.glasses) stampRows(g, SPR.glasses, 0);
    if (look.earring && longHair) { px(g, 3, 11, 'M'); px(g, 16, 11, 'M'); }
    if (look.hearing) { px(g, 15, 9, 'A'); px(g, 15, 10, 'A'); }
    if (look.cane) {
      line(g, 1, 19, 4, 13, 'p');
      line(g, 2, 19, 5, 13, 'p');
      px(g, 4, 12, 'K'); px(g, 5, 12, 'K'); px(g, 5, 11, 'K');
    }
    if (look.plaster) {
      px(g, 6, 10, 'W'); px(g, 5, 10, 'W'); px(g, 7, 10, 'W');
      px(g, 6, 9, 'W'); px(g, 6, 11, 'W');
    }

    var skin = SKIN[(look.skin || 0) % SKIN.length];
    var hairCol = HAIR[(look.hairColor || 0) % HAIR.length];
    var over = {
      S: skin.S, s: skin.s, H: hairCol.H, h: hairCol.h,
      x: look.glassesGold ? '#d9b34a' : '#9a9cae'
    };

    var c = spriteCanvas(toRows(g), 1, over);
    if (scale && scale > 1) {
      var big = document.createElement('canvas');
      big.width = 20 * scale; big.height = 20 * scale;
      var ctx = big.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(c, 0, 0, 20 * scale, 20 * scale);
      /* jiskřičky pro nadprůměrnou krásu: drobné, těsně u hlavy */
      if (look.sparkle && scale >= 5) {
        var marks = [[4, 3], [15, 4], [3, 11]];
        ctx.fillStyle = '#ffe9a3';
        for (var i = 0; i < Math.min(marks.length, look.sparkle + 1); i++) {
          ctx.fillRect(marks[i][0] * scale, marks[i][1] * scale, scale, scale);
        }
      }
      return big;
    }
    return c;
  }

  /* ---------- úvodní scéna: závoj, siluety, kostky ---------- */
  function titleScene(canvas, t) {
    var ctx = canvas.getContext('2d');
    var w = canvas.width, h = canvas.height;
    var P = 4;
    var gw = Math.floor(w / P), gh = Math.floor(h / P);

    function px(x, y, c) {
      if (x < 0 || y < 0 || x >= gw || y >= gh) return;
      ctx.fillStyle = c;
      ctx.fillRect(x * P, y * P, P, P);
    }

    ctx.fillStyle = '#0a0812';
    ctx.fillRect(0, 0, w, h);

    /* nebe: dithering, hustší u země */
    for (var y = 0; y < gh; y++) {
      for (var x = 0; x < gw; x++) {
        var n = (x * 31 + y * 17 + (x * y) % 5) % 11;
        if (n < 1 + (y / gh) * 6) px(x, y, '#120e22');
      }
    }

    /* hvězdy */
    for (var i = 0; i < 90; i++) {
      var sx = (i * 71 + 7) % gw;
      var sy = (i * 43 + 3) % Math.max(2, Math.floor(gh * 0.62));
      var tw = (i * 5 + Math.floor(t / 400)) % 19;
      if (tw === 0) continue;
      px(sx, sy, tw < 4 ? '#fbf3d6' : '#7d7796');
    }

    /* zem */
    var floor = gh - 4;
    for (var fx = 0; fx < gw; fx++) {
      px(fx, floor, '#241d38');
      px(fx, floor + 1, '#191325');
      px(fx, floor + 2, '#120e1c');
      px(fx, floor + 3, '#0a0812');
    }

    /* protisvětlo: pás nad zemí, proti kterému siluety vystoupí */
    for (var gy = floor - 5; gy < floor; gy++) {
      var gl = (gy - (floor - 5)) / 5;
      var gcol = gl > 0.7 ? '#332a52' : gl > 0.4 ? '#251d3f' : '#1a142e';
      for (var gx = 4; gx < gw - 4; gx++) px(gx, gy, gcol);
    }

    /* siluety, které čekají před závojem */
    var people = 7;
    for (var p = 0; p < people; p++) {
      var cx = Math.round(gw * (p + 0.5) / people) + ((p * 3) % 3) - 1;
      var tall = 24 + ((p * 7) % 7);
      var top = floor - tall;
      var body = '#05040a';
      /* hlava a ramena */
      for (var hy2 = top; hy2 < top + 3; hy2++) {
        for (var hx = cx - 1; hx <= cx + 1; hx++) px(hx, hy2, body);
      }
      px(cx, top + 3, body);
      /* tělo: ramena, pás, plášť */
      function spreadAt(t01) {
        if (t01 < 0.22) return 3;
        if (t01 < 0.5) return 2;
        return 2 + Math.round((t01 - 0.5) * 8);
      }
      for (var yy = top + 4; yy < floor; yy++) {
        var t01b = (yy - top) / tall;
        var spread = spreadAt(t01b);
        for (var xx2 = cx - spread; xx2 <= cx + spread; xx2++) px(xx2, yy, body);
      }
      /* lem světla zleva */
      for (var ly = top + 4; ly < floor; ly++) {
        var t02 = (ly - top) / tall;
        px(cx - spreadAt(t02), ly, '#4b4074');
      }
      px(cx - 2, top + 1, '#4b4074');
      px(cx + 2, top + 2, '#1a1430');
    }

    /* opony po stranách */
    for (var side = 0; side < 2; side++) {
      var wid = 9;
      for (var r = 0; r < gh; r++) {
        for (var k = 0; k < wid; k++) {
          var fold = (k + Math.round(Math.sin(r * 0.45 + (side ? 1.4 : 0)) * 1.1) + 8) % 4;
          var col = fold === 0 ? '#2b2142' : fold === 1 ? '#231a37' : '#1a1428';
          if (k > wid - 3) col = '#120e1e';
          px(side ? gw - 1 - k : k, r, col);
        }
      }
    }

    /* padající kostky */
    for (var d = 0; d < 3; d++) {
      var yy2 = (t / 30 + d * 31) % (gh * 0.72);
      var xx3 = gw * 0.5 + Math.sin(t / 1100 + d * 2.1) * gw * 0.17;
      var s2 = 3;
      var bx = Math.round(xx3), by = Math.round(yy2);
      for (var a = 0; a < s2; a++) for (var b = 0; b < s2; b++) px(bx + a, by + b, '#efe9d8');
      px(bx + 1, by + 1, '#100c18');
      px(bx + s2 - 2, by + s2 - 2, '#100c18');
    }
  }

  /* ---------- pruh pro "páčky" společnosti ---------- */
  function meterCanvas(value, color) {
    var c = document.createElement('canvas');
    var segs = 10;
    c.width = segs * 6; c.height = 10;
    var ctx = c.getContext('2d');
    var on = Math.round(value / 100 * segs);
    for (var i = 0; i < segs; i++) {
      ctx.fillStyle = i < on ? color : '#241f33';
      ctx.fillRect(i * 6, 1, 4, 8);
    }
    return c;
  }

  Z.pixel = {
    palette: PALETTE,
    sprite: spriteCanvas,
    icon: icon,
    portrait: composePortrait,
    titleScene: titleScene,
    meter: meterCanvas,
    clothes: CLOTHES,
    hairs: HAIRS,
    _sprites: { head: SPR.head, face: SPR.face, glasses: SPR.glasses }
  };
})(typeof window !== 'undefined' ? window : globalThis);
