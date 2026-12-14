/* ZÁVOJ — obrazovka učitele / projektoru.
   Flow: titul -> ústava -> porod (QR) -> tabule -> rozprava. */
(function () {
  'use strict';
  var Z = window.ZAVOJ;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var KEY = 'zavoj.v1';
  var STAGES = ['title', 'ustava', 'porod', 'tabule', 'rozprava'];

  var state = {
    stage: 'title',
    choices: [null, null, null, null, null, null, null],
    constCode: '',
    seed: '',
    n: 15,
    baseUrl: '',
    revealed: 0,
    sound: false,
    pop: null
  };

  /* ---------- zvuk ---------- */
  var actx = null;
  function beep(freq, dur, vol) {
    if (!state.sound) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = 'square';
      o.frequency.value = freq;
      g.gain.value = 0;
      o.connect(g); g.connect(actx.destination);
      var t = actx.currentTime;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol || 0.05, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.12));
      o.start(t); o.stop(t + (dur || 0.12) + 0.02);
    } catch (e) { /* ticho je taky zvuk */ }
  }

  /* ---------- uložení stavu ---------- */
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        constCode: state.constCode,
        choices: state.choices,
        seed: state.seed,
        n: state.n,
        baseUrl: state.baseUrl,
        stage: state.stage,
        revealed: state.revealed,
        sound: state.sound
      }));
    } catch (e) { /* privátní režim */ }
  }

  function restore() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return false;
      var s = JSON.parse(raw);
      if (!s || !s.seed || !s.constCode) return false;
      state.constCode = s.constCode;
      state.choices = s.choices || state.choices;
      state.seed = s.seed;
      state.n = s.n || 15;
      state.baseUrl = normalizeBase(s.baseUrl || '');
      state.revealed = s.revealed || 0;
      state.sound = !!s.sound;
      state.stage = STAGES.indexOf(s.stage) > 0 ? s.stage : 'ustava';
      return true;
    } catch (e) { return false; }
  }

  function urlCode() {
    return state.seed ? state.seed + '-' + state.constCode + '-' + state.n : '';
  }

  function syncUrl() {
    if (!state.seed) return;
    try {
      var u = '?z=' + urlCode();
      history.replaceState(null, '', location.pathname + u);
    } catch (e) { /* file:// */ }
  }

  function readUrl() {
    var base = /[?&]base=([^&]+)/.exec(location.search);
    if (base) state.baseUrl = normalizeBase(decodeURIComponent(base[1]));
    var m = /[?&]z=([^&]+)/.exec(location.search);
    if (!m) return false;
    var p = Z.code.parse(decodeURIComponent(m[1]));
    if (!p) return false;
    state.seed = p.seed;
    state.constCode = p.constCode;
    state.n = p.n;
    state.choices = Z.const.parse(p.constCode).map(function (o, i) {
      return Z.const.rules[i].options.indexOf(o);
    });
    return true;
  }

  /* ---------- obrazy ---------- */
  function go(stage) {
    if (STAGES.indexOf(stage) < 0) stage = 'title';
    if (!state.seed && (stage === 'porod' || stage === 'tabule' || stage === 'rozprava')) stage = 'ustava';
    state.stage = stage;
    $$('.screen').forEach(function (el) { el.classList.toggle('is-active', el.dataset.stage === stage); });
    $$('.step').forEach(function (b) {
      var idx = STAGES.indexOf(b.dataset.go);
      var cur = STAGES.indexOf(stage);
      b.classList.toggle('is-active', b.dataset.go === stage);
      b.classList.toggle('is-done', idx < cur);
    });
    $('#brand-sub').textContent = stage === 'title' ? 'simulace společnosti' : urlCode();
    document.body.classList.toggle('no-scan', stage === 'porod');
    if (stage === 'porod') renderQr();
    if (stage === 'tabule') renderBoard();
    if (stage === 'rozprava') renderDebate();
    window.scrollTo(0, 0);
    save();
  }

  function hydrateIcons(root) {
    $$('[data-icon]', root || document).forEach(function (el) {
      if (el.dataset.done) return;
      el.dataset.done = '1';
      el.appendChild(Z.pixel.icon(el.dataset.icon, el.dataset.color || '#c9a227', '#7d6516', el.dataset.scale ? +el.dataset.scale : 2));
    });
  }

  /* ---------- titul ---------- */
  function initTitle() {
    var c = $('#banner');
    var start = performance.now();
    var running = true;
    function frame(t) {
      if (!running) return;
      Z.pixel.titleScene(c, t - start);
      setTimeout(function () { requestAnimationFrame(frame); }, 90);
    }
    requestAnimationFrame(frame);
    var veil = Z.pixel.icon('veil', '#6b4b8c', '#4a3363', 3);
    $('#veil-ico').replaceWith(veil);
    veil.id = 'veil-ico';

    $('#start-btn').addEventListener('click', function () {
      beep(660, .09);
      try { localStorage.removeItem(KEY); } catch (e) {}
      resetChoices();
      go('ustava');
    });
    $('#resume-btn').addEventListener('click', function () {
      state.pop = null;
      go(state.stage === 'title' ? 'ustava' : state.stage);
    });
  }

  /* ---------- ústava ---------- */
  function renderRules() {
    var host = $('#rules');
    host.innerHTML = Z.const.rules.map(function (r, i) {
      return '' +
        '<article class="rule" data-rule="' + r.id + '">' +
          '<div class="rule-head">' +
            '<span class="rule-no">0' + (i + 1) + '</span>' +
            '<span data-icon="' + r.icon + '"></span>' +
            '<h3>' + r.name + '</h3>' +
          '</div>' +
          '<p class="rule-q">' + r.q + '</p>' +
          '<div class="opts">' +
            r.options.map(function (o, j) {
              return '<button class="opt" data-rule="' + r.id + '" data-opt="' + j + '" type="button">' +
                '<span class="tick"></span>' +
                '<span><b>' + o.label + '</b><span>' + o.note + '</span></span>' +
              '</button>';
            }).join('') +
          '</div>' +
        '</article>';
    }).join('');
    hydrateIcons(host);
    syncRuleSelection();
  }

  /* zvýrazní, co je právě vybráno (i když volba přišla z adresy) */
  function syncRuleSelection() {
    var rules = $$('.rule', $('#rules'));
    rules.forEach(function (rule, i) {
      var pick = state.choices[i];
      var any = typeof pick === 'number';
      rule.classList.toggle('is-set', any);
      $$('.opt', rule).forEach(function (o, j) {
        o.classList.toggle('is-on', j === pick);
      });
    });
  }

  function resetChoices() {
    state.choices = [null, null, null, null, null, null, null];
    state.constCode = '';
    state.seed = '';
    state.pop = null;
    state.revealed = 0;
    renderRules();
    $$('#presets .opt').forEach(function (x) { x.classList.remove('is-on'); });
    updateConstSide();
  }

  function onPick(e) {
    var btn = e.target.closest ? e.target.closest('.opt') : null;
    if (!btn) return;
    var ri = Z.const.rules.map(function (r) { return r.id; }).indexOf(btn.dataset.rule);
    if (ri < 0) return;
    state.choices[ri] = parseInt(btn.dataset.opt, 10);
    var card = btn.closest('.rule');
    $$('.opt', card).forEach(function (b) { b.classList.toggle('is-on', b === btn); });
    card.classList.add('is-set');
    beep(520 + ri * 40, .06);
    updateConstSide();
  }

  function updateConstSide() {
    var filled = state.choices.filter(function (c) { return typeof c === 'number'; }).length;
    var full = filled === Z.const.rules.length;

    /* kód */
    var code = state.choices.map(function (c) { return typeof c === 'number' ? String(c) : '–'; }).join('');
    $('#const-code').textContent = code;

    /* páčky */
    var realCode = state.choices.map(function (c) { return typeof c === 'number' ? String(c) : '1'; }).join('');
    var meters = Z.const.meters(realCode);
    var colors = { ineq: ['#c05a48', '#8d3b2e'], solid: ['#4fa89b', '#2f6f66'], open: ['#8b7fc9', '#5b5190'], mob: ['#c9a227', '#8d7118'] };
    var host = $('#meters');
    host.innerHTML = '';
    Z.meterDefs.forEach(function (m) {
      var row = document.createElement('div');
      row.className = 'meter-row';
      var name = document.createElement('span');
      name.className = 'name';
      name.textContent = m.name;
      var cv = Z.pixel.meter(meters[m.id], colors[m.id][0]);
      cv.style.opacity = full ? '1' : '.55';
      var val = document.createElement('span');
      val.className = 'val';
      val.textContent = meters[m.id];
      row.appendChild(name); row.appendChild(cv); row.appendChild(val);
      host.appendChild(row);
    });

    $('#seal-btn').disabled = !full;
    $('#seal-hint').textContent = full
      ? 'Pravidla jsou uzavřená. Teď se rodí populace.'
      : 'Vyberte všech 7 pravidel (' + filled + '/7).';
    state.constCode = full ? state.choices.join('') : '';
  }

  function initConst() {
    var host = $('#presets');
    host.innerHTML = Z.const.presets.map(function (p) {
      return '<button class="opt" data-preset="' + p.code + '" type="button">' +
        '<span class="tick"></span>' +
        '<span><b>' + p.name + '</b><span>' + p.note + '</span></span></button>';
    }).join('');
    host.addEventListener('click', function (e) {
      var b = e.target.closest('.opt');
      if (!b) return;
      var code = b.dataset.preset;
      state.choices = code.split('').map(function (d) { return parseInt(d, 10); });
      $$('.rule').forEach(function (rule, i) {
        $$('.opt', rule).forEach(function (o, j) {
          o.classList.toggle('is-on', j === state.choices[i]);
        });
        rule.classList.add('is-set');
      });
      $$('#presets .opt').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      beep(740, .1);
      updateConstSide();
    });

    $('#seal-btn').addEventListener('click', function () {
      if (state.choices.indexOf(null) >= 0) return;
      state.constCode = state.choices.join('');
      state.seed = Z.rng.newSeed();
      state.n = Math.max(3, Math.min(60, parseInt($('#n-students').value, 10) || 15));
      state.revealed = 0;
      state.pop = null;
      beep(880, .16, .07);
      syncUrl();
      go('porod');
    });

    var nInput = $('#n-students');
    nInput.addEventListener('change', function () {
      state.n = Math.max(3, Math.min(60, parseInt(nInput.value, 10) || 15));
      nInput.value = state.n;
      save();
    });
  }

  /* ---------- QR ---------- */
  function normalizeBase(v) {
    var s = (v || '').trim();
    if (!s) return '';
    s = s.replace(/\s+/g, '');
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    s = s.replace(/index\.html?$/i, '').replace(/student\.html?$/i, '');
    if (s.charAt(s.length - 1) !== '/') s += '/';
    return s;
  }

  function qrCanvas(text, target) {
    var q;
    try {
      q = window.qrcode(0, 'M');
      q.addData(text);
      q.make();
    } catch (e) { return null; }
    var count = q.getModuleCount();
    var quiet = 2;
    var total = count + quiet * 2;
    var scale = Math.max(2, Math.floor(target / total));
    var c = document.createElement('canvas');
    c.width = total * scale;
    c.height = total * scale;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#efe9d8';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#14111f';
    for (var r = 0; r < count; r++) {
      for (var col = 0; col < count; col++) {
        if (q.isDark(r, col)) ctx.fillRect((col + quiet) * scale, (r + quiet) * scale, scale, scale);
      }
    }
    return c;
  }

  function studentUrl(seat) {
    var base = normalizeBase(state.baseUrl);
    return base + 'student.html?z=' + Z.code.make(state.seed, state.constCode, state.n, seat);
  }

  function renderQr() {
    if (!state.seed) return;
    if (state.baseUrl) state.baseUrl = normalizeBase(state.baseUrl);
    var input = $('#base-url');
    if (input.value !== state.baseUrl) input.value = state.baseUrl || '';
    var grid = $('#qr-grid');
    grid.innerHTML = '';
    if (!state.baseUrl) {
      var warn = document.createElement('div');
      warn.className = 'panel';
      warn.style.cssText = 'grid-column:1/-1;border-color:var(--gold)';
      warn.innerHTML =
        '<h3 style="color:var(--gold-2);margin-bottom:10px">Nejdřív adresa aplikace</h3>' +
        '<p style="color:var(--ink-dim);font-size:14px;margin-bottom:8px">' +
          'Kódy musí vést na web, který je nahraný na internetu — jinak je telefon nepřečte. ' +
          'Vložte adresu do pole výše, nebo klikněte na <b>POUŽÍT TUTO STRÁNKU</b>.' +
        '</p>' +
        '<p class="faint" style="font-size:13px">Příklad: <span class="mono">https://jmeno.github.io/zavoj/</span></p>';
      grid.appendChild(warn);
      $('#code-readout').textContent = 'čekám na adresu · kód populace: ' + urlCode();
      return;
    }
    for (var i = 1; i <= state.n; i++) {
      grid.appendChild(qrCard(i, studentUrl(i), 'MÍSTO ' + pad2(i)));
    }
    grid.appendChild(qrCard(0, studentUrl(0), 'NÁHODNÝ ŽIVOT', 'pro opozdilce — losuje znovu'));
    $('#code-readout').textContent = 'kód populace: ' + urlCode();
    hydrateIcons(grid);
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function qrCard(seat, url, title, cap) {
    var card = document.createElement('div');
    card.className = 'qr-card';
    var num = document.createElement('span');
    num.className = 'num';
    num.textContent = title;
    card.appendChild(num);
    var cv = qrCanvas(url, 240);
    if (cv) card.appendChild(cv);
    else {
      var p = document.createElement('p');
      p.textContent = 'QR se nepodařilo vytvořit';
      card.appendChild(p);
    }
    var c = document.createElement('div');
    c.className = 'cap';
    c.textContent = cap || 'naskenuj mě';
    card.appendChild(c);
    return card;
  }

  function initBirth() {
    $('#use-current').addEventListener('click', function () {
      if (location.protocol === 'file:') {
        state.baseUrl = '';
        $('#base-url').value = '';
        $('#base-url').placeholder = 'Soubor otevřený z disku nemá adresu pro telefon. Nahrajte web na GitHub Pages.';
        renderQr();
        return;
      }
      state.baseUrl = normalizeBase(location.origin + location.pathname);
      $('#base-url').value = state.baseUrl;
      beep(700, .08);
      renderQr();
      save();
    });
    $('#base-url').addEventListener('change', function () {
      state.baseUrl = normalizeBase(this.value);
      this.value = state.baseUrl;
      renderQr();
      save();
    });
    $('#to-board').addEventListener('click', function () { go('tabule'); });
    $('#print-qr').addEventListener('click', function () { window.print(); });
  }

  /* ---------- tabule ---------- */
  function boardCard(s) {
    var card = document.createElement('div');
    card.className = 'board-card is-hidden';
    card.dataset.seat = s.seat;

    var head = document.createElement('div');
    head.className = 'seat';
    head.innerHTML = '<span>MÍSTO ' + pad2(s.seat) + '</span><span class="chip chip--gold"></span>';
    card.appendChild(head);

    var frame = document.createElement('div');
    frame.className = 'portrait-frame';
    frame.appendChild(Z.pixel.portrait(s.look, 6));
    card.appendChild(frame);

    var who = document.createElement('div');
    who.className = 'who';
    who.textContent = '?';
    card.appendChild(who);

    var attrs = document.createElement('div');
    attrs.className = 'attrs';
    card.appendChild(attrs);

    var unknown = document.createElement('div');
    unknown.className = 'unknown';
    unknown.innerHTML = '<span class="q">?</span><small>NEVÍME,<br>KDO TO JE</small>';
    card.appendChild(unknown);

    card._fill = function () {
      if (card.dataset.filled) return;
      card.dataset.filled = '1';
      var chip = head.querySelector('.chip');
      if (chip) chip.textContent = 'VŠ ' + Math.round(s.out.uni * 100) + '%';
      who.innerHTML = Z.shortLabel('klass', s.attr.klass).toUpperCase() +
        '<br><span style="color:var(--ink-faint);font-size:7px">bohatství: ' + Z.shortLabel('wealth', s.attr.wealth) + '</span>';
      var lines = [
        ['sex', s.attr.sex === 'm' ? 'male' : 'female', Z.shortLabel('sex', s.attr.sex)],
        ['wealth', 'coin', Z.shortLabel('wealth', s.attr.wealth)],
        ['klass', 'ladder', Z.shortLabel('klass', s.attr.klass)],
        ['health', 'heart', Z.shortLabel('health', s.attr.health)],
        ['beauty', 'sparkle', Z.shortLabel('beauty', s.attr.beauty)]
      ];
      attrs.innerHTML = lines.map(function (l) {
        return '<span class="attr-line" title="' + l[2] + '">' +
          '<span data-icon="' + l[1] + '" data-scale="1" data-color="#8f8a9e"></span>' +
          '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + l[2] + '</span></span>';
      }).join('');
      hydrateIcons(attrs);
      unknown.remove();
    };
    card._reveal = function () {
      card._fill();
      card.classList.remove('is-hidden');
      card.classList.add('is-revealed');
    };
    return card;
  }

  function renderBoard() {
    ensurePop();
    var grid = $('#board-grid');
    grid.innerHTML = '';
    state.pop.seats.forEach(function (s) { grid.appendChild(boardCard(s)); });
    applyReveal(state.revealed || 0);
  }

  function applyReveal(count) {
    var cards = $$('#board-grid .board-card');
    cards.forEach(function (c, i) {
      if (i < count) {
        c._reveal();
        c.style.animationDelay = '0ms';
      } else {
        c.classList.add('is-hidden');
        c.classList.remove('is-revealed');
      }
    });
    state.revealed = count;
    $('#reveal-count').textContent = count + ' z ' + cards.length + ' odhaleno';
    save();
  }

  function initBoard() {
    $('#reveal-one').addEventListener('click', function () {
      var cards = $$('#board-grid .board-card');
      var next = cards[state.revealed || 0];
      if (!next) return;
      next._reveal();
      next.style.animationDelay = '0ms';
      state.revealed = (state.revealed || 0) + 1;
      $('#reveal-count').textContent = state.revealed + ' z ' + cards.length + ' odhaleno';
      beep(420 + state.revealed * 30, .08);
      save();
    });
    $('#reveal-all').addEventListener('click', function () {
      var cards = $$('#board-grid .board-card');
      cards.forEach(function (c, i) {
        setTimeout(function () {
          c._reveal();
          beep(380 + i * 35, .06, .04);
        }, i * 70);
      });
      state.revealed = cards.length;
      $('#reveal-count').textContent = cards.length + ' z ' + cards.length + ' odhaleno';
      save();
    });
    $('#to-debate').addEventListener('click', function () { go('rozprava'); });
  }

  /* ---------- rozprava ---------- */
  function ensurePop() {
    if (!state.pop) state.pop = Z.life.build(state.seed, state.constCode, state.n);
    return state.pop;
  }

  function renderDebate() {
    var pop = ensurePop();
    var st = pop.stats;

    /* statistiky */
    var stats = [
      ['PRŮMĚRNÁ ŠANCE NA VŠ', Math.round(st.uniAvg * 100) + ' %', 'v této populaci · v ČR dnes ' + Math.round(Z.outcomes.UNI_BASE * 100) + ' %'],
      ['NEJVYŠŠÍ ŠANCE NA VŠ', Math.round(st.uniMax * 100) + ' %', 'nejlepší start'],
      ['NEJNIŽŠÍ ŠANCE NA VŠ', Math.round(st.uniMin * 100) + ' %', 'nejhorší start'],
      ['NEJVYŠŠÍ RIZIKO CHUDOBY', Math.round(Math.max.apply(null, pop.seats.map(function (x) { return x.out.pov; })) * 100) + ' %', 'nejohroženější místo · průměr ' + Math.round(st.povAvg * 100) + ' %'],
      ['PRŮMĚRNÉ DOŽITÍ', Math.round(st.lifeAvg) + ' let', 'od ' + Math.round(st.lifeMin) + ' do ' + Math.round(st.lifeMax) + ' let']
    ];
    $('#stats').innerHTML = stats.map(function (s) {
      return '<div class="stat"><span class="k">' + s[0] + '</span><div class="v">' + s[1] + '</div><div class="s">' + s[2] + '</div></div>';
    }).join('');

    /* kontrast */
    var sorted = pop.seats.slice().sort(function (a, b) { return b.out.uni - a.out.uni; });
    var best = sorted[0], worst = sorted[sorted.length - 1];
    var dUni = Math.round((best.out.uni - worst.out.uni) * 100);
    var dLife = Math.round(best.out.life - worst.out.life);
    $('#contrast').innerHTML =
      '<div class="panel">' +
        '<h3>DVA LIDÉ, STEJNÁ ZEMĚ, STEJNÁ PRAVIDLA</h3>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px" id="contrast-cards"></div>' +
        '<p style="margin-top:14px;color:var(--ink-dim);font-size:14px">' +
          'Rozdíl v šanci vystudovat vysokou školu: <b class="gold">' + dUni + ' procentních bodů</b>. ' +
          'Rozdíl v očekávaném věku dožití: <b class="gold">' + dLife + ' let</b>. ' +
          'Ani jeden z nich si to nevybral.' +
        '</p>' +
      '</div>';
    var cc = $('#contrast-cards');
    [best, worst].forEach(function (s) {
      var d = document.createElement('div');
      d.style.cssText = 'border:2px solid var(--line);padding:12px;text-align:center;background:var(--panel-2)';
      d.appendChild(Z.pixel.portrait(s.look, 5));
      d.firstChild.style.margin = '0 auto 10px';
      var t = document.createElement('div');
      t.style.cssText = 'font-family:var(--px);font-size:8px;line-height:1.7;color:var(--gold-2)';
      t.textContent = 'MÍSTO ' + pad2(s.seat);
      d.appendChild(t);
      var a = document.createElement('div');
      a.style.cssText = 'font-size:13px;color:var(--ink-dim);margin-top:6px;line-height:1.5';
      a.innerHTML = Z.shortLabel('wealth', s.attr.wealth) + ' · ' + Z.shortLabel('klass', s.attr.klass) +
        '<br>VŠ <b style="color:var(--ink)">' + Math.round(s.out.uni * 100) + ' %</b> · dožití <b style="color:var(--ink)">' + Math.round(s.out.life) + '</b> let';
      d.appendChild(a);
      cc.appendChild(d);
    });

    /* tabulka */
    var cols = [
      ['#', function (s) { return pad2(s.seat); }, 'num'],
      ['', function (s) { return s.look; }, 'por'],
      ['POHLAVÍ', function (s) { return Z.shortLabel('sex', s.attr.sex); }],
      ['PŮVOD', function (s) { return Z.shortLabel('migration', s.attr.migration); }],
      ['BOHATSTVÍ', function (s) { return Z.shortLabel('wealth', s.attr.wealth); }],
      ['TŘÍDA', function (s) { return Z.shortLabel('klass', s.attr.klass); }],
      ['RODIČE', function (s) { return Z.shortLabel('edu', s.attr.edu); }],
      ['ZDRAVÍ', function (s) { return Z.shortLabel('health', s.attr.health); }],
      ['MÍSTO', function (s) { return Z.shortLabel('place', s.attr.place); }],
      ['KRÁSA', function (s) { return Z.shortLabel('beauty', s.attr.beauty); }],
      ['VŠ', function (s) { return Math.round(s.out.uni * 100) + ' %'; }, 'num'],
      ['CHUDOBA', function (s) { return Math.round(s.out.pov * 100) + ' %'; }, 'num'],
      ['DOŽITÍ', function (s) { return Math.round(s.out.life); }, 'num']
    ];
    var html = '<table class="lives"><thead><tr>' +
      cols.map(function (c) { return '<th>' + c[0] + '</th>'; }).join('') +
      '</tr></thead><tbody>' +
      pop.seats.map(function (s) {
        return '<tr>' + cols.map(function (c) {
          var v = c[1](s);
          if (c[2] === 'por') return '<td data-por="' + s.seat + '"></td>';
          return '<td' + (c[2] === 'num' ? ' class="num"' : '') + '>' + v + '</td>';
        }).join('') + '</tr>';
      }).join('') +
      '</tbody></table>';
    $('#table-wrap').innerHTML = html;
    $$('[data-por]').forEach(function (td) {
      var s = pop.seats[parseInt(td.dataset.por, 10) - 1];
      td.appendChild(Z.pixel.portrait(s.look, 2));
    });

    /* otázky */
    var worstChoice = pickExtreme(pop);
    $('#questions').innerHTML = [
      'Kdo z vás by teď chtěl změnit některé pravidlo? <b>Které</b> a co přesně vás k tomu vede?',
      'Vaše ústava zvolila: <b>' + (worstChoice ? worstChoice.label : '—') + '</b>. Kdo z patnácti z toho měl největší užitek a kdo nejmenší?',
      'Najděte na tabuli dva lidi s největším rozdílem. Co z toho rozdílu je náhoda a co jsou pravidla, která jste schválili?',
      'Rawlsův test: přijal by vaše pravidla i ten, kdo dopadl nejhůř? Co byste mu museli slíbit, abyste to mohli říct?',
      'Kde dnes v Česku vidíte největší nerovnost startu? Co z toho jde změnit pravidly a co ne?'
    ].map(function (q) { return '<li>' + q + '</li>'; }).join('');

    /* zdroje */
    $('#sources').innerHTML = Z.sources.map(function (s) {
      return '<div><span><b>' + s.t + '</b> — ' + s.d + '</span><span>' + s.u + '</span></div>';
    }).join('');
    $('#version').textContent = 'ZÁVOJ v' + Z.version + ' · populace ' + urlCode();
    hydrateIcons($('#s-rozprava'));

    $$('#s-rozprava .btn').forEach(function (b) { b.dataset.hydrated = '1'; });
    $('#export-csv').onclick = exportCsv;
    $('#new-game').onclick = function () { location.href = location.pathname; };
  }

  function pickExtreme(pop) {
    /* pravidlo, které nejvíc posunulo profil společnosti */
    var meters = Z.const.meters(pop.constCode);
    var biggest = null;
    Z.meterDefs.forEach(function (md) {
      var dev = Math.abs(meters[md.id] - 50);
      if (!biggest || dev > biggest.dev) biggest = { dev: dev, id: md.id };
    });
    if (!biggest || biggest.dev < 4) return null;
    var map = { ineq: 'taxes', solid: 'welfare', open: 'migration', mob: 'education' };
    var ridx = Z.const.rules.map(function (r) { return r.id; }).indexOf(map[biggest.id]);
    if (ridx < 0) return null;
    var choice = pop.choices && pop.choices[ridx];
    return choice ? { label: Z.const.rules[ridx].name + ' — ' + choice.label } : null;
  }

  function exportCsv() {
    var pop = ensurePop();
    var head = ['misto', 'pohlavi', 'obcanstvi', 'bohatstvi_rodicu', 'trida', 'vzdelani_rodicu',
      'zdravi', 'misto_narozeni', 'rodina', 'sourozenci', 'krasa', 'sance_vs_procent',
      'riziko_chudoby_procent', 'doziti_let'];
    var rows = pop.seats.map(function (s) {
      return [s.seat, s.attr.sex, s.attr.migration, s.attr.wealth, s.attr.klass, s.attr.edu,
        s.attr.health, s.attr.place, s.attr.family, s.attr.siblings, s.attr.beauty,
        Math.round(s.out.uni * 100), Math.round(s.out.pov * 100), Math.round(s.out.life)];
    });
    var csv = [head].concat(rows).map(function (r) {
      return r.map(function (v) {
        v = String(v);
        return /[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      }).join(';');
    }).join('\r\n');
    var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'zavoj-' + urlCode() + '.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* ---------- start ---------- */
  function init() {
    var fromUrl = readUrl();
    var restored = fromUrl || restore();
    if (restored) {
      if (fromUrl) {
        state.baseUrl = state.baseUrl || '';
      }
      state.pop = null;
    }
    /* adresa pro QR kódy: když web běží z internetu, doplní se sama */
    if (!state.baseUrl && /^https?:$/.test(location.protocol)) {
      state.baseUrl = normalizeBase(location.origin + location.pathname);
      save();
    }

    initTitle();
    renderRules();
    $('#rules').addEventListener('click', onPick);
    initConst();
    initBirth();
    initBoard();
    if (restored) {
      updateConstSide();
      $('#resume-btn').hidden = false;
      $('#resume-btn').textContent = 'POKRAČOVAT: ' + (state.stage || 'ustava').toUpperCase();
      if (fromUrl && state.stage === 'title') state.stage = 'porod';
      var forced = /[?&]go=([a-z]+)/.exec(location.search);
      var target = forced && STAGES.indexOf(forced[1]) > 0 ? forced[1] : state.stage;
      go(target && target !== 'title' ? target : 'porod');
    } else {
      go('title');
      updateConstSide();
    }

    $$('.step').forEach(function (b) {
      b.addEventListener('click', function () {
        var s = b.dataset.go;
        if (!state.seed && s !== 'ustava') {
          go('ustava');
          return;
        }
        go(s);
      });
    });

    $('#sound-btn').addEventListener('click', function () {
      state.sound = !state.sound;
      this.textContent = 'ZVUK: ' + (state.sound ? 'ZAP' : 'VYP');
      this.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
      beep(600, .1);
      save();
    });
    $('#sound-btn').textContent = 'ZVUK: ' + (state.sound ? 'ZAP' : 'VYP');

    if (location.protocol === 'file:') {
      $('#base-url').placeholder = 'Otevřeno z disku — vložte adresu z GitHub Pages.';
    }

    document.addEventListener('keydown', function (e) {
      if (e.target.matches('input, textarea')) return;
      if (e.key === 'ArrowRight' && state.stage === 'tabule') {
        e.preventDefault();
        $('#reveal-one').click();
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
