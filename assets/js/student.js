/* ZÁVOJ — obrazovka studenta. Losování života na telefonu. */
(function () {
  'use strict';
  var Z = window.ZAVOJ;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var ORDER = ['sex', 'migration', 'wealth', 'klass', 'edu', 'health', 'place', 'family', 'siblings', 'beauty'];
  var ICON = {
    sex: 'person', migration: 'passport', wealth: 'coin', klass: 'ladder', edu: 'book',
    health: 'heart', place: 'house', family: 'family', siblings: 'sib', beauty: 'sparkle'
  };
  var GROUP_OF = { sex: 'body', health: 'body', beauty: 'body', migration: 'origin', place: 'origin', family: 'origin', siblings: 'origin', wealth: 'means', klass: 'means', edu: 'means' };

  var state = { pop: null, life: null, seat: 0, sound: false, rollTimer: null, timers: [] };

  /* ---------- zvuk ---------- */
  var actx = null;
  function beep(freq, dur, vol) {
    if (!state.sound) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = 'square';
      o.frequency.value = freq;
      o.connect(g); g.connect(actx.destination);
      var t = actx.currentTime;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol || 0.035, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.1));
      o.start(t); o.stop(t + (dur || 0.1) + 0.02);
    } catch (e) { /* nic */ }
  }

  function show(id) {
    $$('.st-screen').forEach(function (s) { s.classList.toggle('is-active', s.id === id); });
    window.scrollTo(0, 0);
  }

  function hydrate(root) {
    $$('[data-icon]', root || document).forEach(function (el) {
      if (el.dataset.done) return;
      el.dataset.done = '1';
      el.appendChild(Z.pixel.icon(el.dataset.icon, el.dataset.color || '#c9a227', '#6f5a12', el.dataset.scale ? +el.dataset.scale : 1));
    });
  }

  function pips(level, max) {
    var out = '<span class="pips" aria-hidden="true">';
    for (var i = 0; i < max; i++) out += '<i class="' + (i < level ? 'on' : '') + '"></i>';
    return out + '</span>';
  }

  function readCode() {
    var m = /[?&]z=([^&]+)/.exec(location.search);
    if (!m) return null;
    return Z.code.parse(decodeURIComponent(m[1]));
  }

  function initSound() {
    var btn = $('#sound-btn');
    btn.addEventListener('click', function () {
      state.sound = !state.sound;
      btn.textContent = state.sound ? '\u266A ZAP' : '\u266A VYP';
      btn.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
      beep(600, 0.09);
    });
  }

  /* ---------- losování ---------- */
  function buildSlotRows() {
    var slot = $('#slot');
    slot.innerHTML = '';
    var rows = ORDER.map(function (key) {
      var attr = Z.attrByKey[key];
      var el = document.createElement('div');
      el.className = 'slot-row is-rolling';
      el.innerHTML =
        '<span data-icon="' + ICON[key] + '"></span>' +
        '<span class="lab">' + attr.name.toUpperCase() + '</span>' +
        '<span class="val">' + attr.options[0].label + '</span>' +
        '<span class="st">···</span>';
      slot.appendChild(el);
      return { key: key, el: el, val: $('.val', el), st: $('.st', el) };
    });
    hydrate(slot);
    return rows;
  }

  function startRoll(instant) {
    show('st-roll');
    state.timers.forEach(clearTimeout);
    state.timers = [];
    clearInterval(state.rollTimer);

    var rows = buildSlotRows();
    var life = state.life;
    var total = rows.length;
    var locked = 0;
    $('#roll-count').textContent = '0 / ' + total;

    function finish() {
      clearInterval(state.rollTimer);
      renderLife();
      state.timers.push(setTimeout(function () {
        show('st-life');
        beep(880, 0.18, 0.05);
      }, instant ? 0 : 420));
    }

    function lockRow(i) {
      var r = rows[i];
      var opt = life.opt[r.key];
      r.el.classList.remove('is-rolling');
      r.el.classList.add('is-locked');
      r.val.textContent = opt.label;
      r.st.textContent = '\u2713';
      locked = i + 1;
      $('#roll-count').textContent = locked + ' / ' + total;
      beep(360 + i * 45, 0.06, 0.03);
    }

    if (instant) {
      rows.forEach(function (r, i) { lockRow(i); });
      finish();
      return;
    }

    state.rollTimer = setInterval(function () {
      rows.forEach(function (r, i) {
        if (i < locked) return;
        var opts = Z.attrByKey[r.key].options;
        r.val.textContent = opts[Math.floor(Math.random() * opts.length)].label;
      });
    }, 70);

    var delay = 420;
    rows.forEach(function (r, i) {
      state.timers.push(setTimeout(function () { lockRow(i); }, delay + i * 250));
    });
    state.timers.push(setTimeout(finish, delay + total * 250 + 260));
  }

  /* ---------- karta života ---------- */
  function moneyLine(s) {
    return '<br>' + Z.fmt.money(s.money.net) + ' čisté jmění rodičů · ' +
      Z.fmt.thousands(s.money.inc) + ' Kč měsíčně';
  }

  function renderLife() {
    var s = state.life;
    var pop = state.pop;
    var cls = s.opt.klass;

    /* horní část karty */
    var top = $('#life-top');
    top.innerHTML = '';
    var scale = window.innerWidth < 400 ? 5 : 7;
    var pv = Z.pixel.portrait(s.look, scale);
    pv.style.flex = 'none';
    top.appendChild(pv);
    var meta = document.createElement('div');
    meta.className = 'meta';
    meta.innerHTML =
      '<span class="seat-no">' + (state.seat ? 'MÍSTO ' + (state.seat < 10 ? '0' : '') + state.seat : 'NÁHODNÝ ŽIVOT') + '</span>' +
      '<h2>' + (s.attr.sex === 'm' ? 'MUŽ' : 'ŽENA') + '<br>' + Z.shortLabel('klass', s.attr.klass).toUpperCase() + '</h2>' +
      '<div class="tag">' + Z.shortLabel('wealth', s.attr.wealth) + '</div>';
    top.appendChild(meta);

    /* atributy po skupinách */
    var host = $('#attr-groups');
    host.innerHTML = '';
    Z.groups.forEach(function (g) {
      var keys = ORDER.filter(function (k) { return GROUP_OF[k] === g.id; });
      var block = document.createElement('div');
      block.className = 'attr-group';
      var h = document.createElement('h3');
      h.innerHTML = '<span data-icon="' + (g.id === 'body' ? 'person' : g.id === 'origin' ? 'globe' : 'wallet') + '"></span>' + g.name;
      block.appendChild(h);
      keys.forEach(function (key) {
        var attr = Z.attrByKey[key];
        var opt = s.opt[key];
        var maxRank = 0;
        attr.options.forEach(function (o) { maxRank = Math.max(maxRank, o.rank || 0); });
        var level = opt.rank || 0;

        var row = document.createElement('div');
        row.className = 'attr';

        var ic = document.createElement('span');
        ic.dataset.icon = key === 'sex' ? (s.attr.sex === 'm' ? 'male' : 'female') : ICON[key];
        ic.dataset.color = '#c9a227';
        row.appendChild(ic);

        var body = document.createElement('div');
        var extra = '';
        if (key === 'wealth') extra = moneyLine(s);
        if (key === 'migration' && s.origin) extra = '<br>' + s.origin.label;
        body.innerHTML =
          '<span class="k">' + attr.name + '</span>' +
          '<span class="v">' + opt.label +
            (maxRank > 0 ? pips(level, maxRank + 1) : '') +
          '</span>' +
          '<small>' + opt.desc + extra + '</small>';
        row.appendChild(body);

        block.appendChild(row);
      });
      host.appendChild(block);
    });
    hydrate(host);

    /* co tě čeká */
    var out = s.out;
    var oHost = $('#outcomes');
    oHost.innerHTML = '';
    var cards = [
      {
        k: 'Šance, že vystuduješ vysokou školu',
        v: Math.round(out.uni * 100) + '&nbsp;%',
        cmp: 'průměr v této populaci ' + Math.round(pop.stats.uniAvg * 100) + ' % · v ČR dnes ' +
          Math.round(Z.outcomes.UNI_BASE * 100) + ' %',
        factors: out.uniFactors
      },
      {
        k: 'Riziko, že budeš žít v chudobě',
        v: Math.round(out.pov * 100) + '&nbsp;%',
        cmp: 'průměr v ČR ' + (Z.outcomes.POV_BASE * 100).toFixed(1).replace('.', ',') + ' % · čím nižší, tím líp',
        factors: out.povFactors
      },
      {
        k: 'Odhadovaný věk dožití',
        v: Math.round(out.life) + ' <small>let</small>',
        cmp: 'průměr v ČR ' + (s.attr.sex === 'm' ? '77,2' : '83,1') + ' let · model, ne předpověď',
        factors: out.lifeFactors
      }
    ];
    cards.forEach(function (c) {
      var d = document.createElement('div');
      d.className = 'outcome';
      var fac = (c.factors || []).filter(function (f) { return Math.abs(f.dp || f.v || 0) >= 1; }).slice(0, 5);
      d.innerHTML =
        '<div class="head"><span class="k">' + c.k + '</span><span class="v">' + c.v + '</span></div>' +
        '<div class="cmp">' + c.cmp + '</div>' +
        (fac.length ? '<details><summary>proč právě takhle</summary>' +
          fac.map(function (f) {
            var dp = f.dp;
            var txt, klass;
            if (typeof dp === 'number') {
              txt = Z.fmt.pp(dp);
              klass = dp > 0 ? 'pos' : 'neg';
            } else {
              txt = (f.v > 0 ? '+' : '−') + (Math.abs(f.v) < 1 ? (Math.abs(f.v) * 1000).toFixed(0) + ' měsíců' : Math.abs(f.v).toFixed(1) + ' let');
              klass = f.v > 0 ? 'pos' : 'neg';
            }
            return '<div class="factor"><span>' + f.label + '</span><span class="' + klass + '">' + txt + '</span></div>';
          }).join('') + '</details>' : '');
      oHost.appendChild(d);
    });

    /* co pomůže a co zdrží */
    var h = Z.life.helpers(s);
    var pm = $('#plusminus');
    pm.innerHTML = '';
    var p = document.createElement('div');
    p.className = 'pm plus';
    p.innerHTML = '<h4>CO TI BUDE POMÁHAT</h4><ul>' + h.plus.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>';
    var m = document.createElement('div');
    m.className = 'pm minus';
    m.innerHTML = '<h4>CO TĚ BUDE ZDRŽOVAT</h4><ul>' + h.minus.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>';
    pm.appendChild(p);
    pm.appendChild(m);

    /* otázky na míru */
    $('#q1').textContent = out.uni > 0.5
      ? 'Tvoje šance na vysokou školu je ' + Math.round(out.uni * 100) + ' %. Co z toho je tvoje zásluha a co je jen los?'
      : 'Tvoje šance na vysokou školu je ' + Math.round(out.uni * 100) + ' %. Co bys potřeboval/a, aby se vyrovnala ostatním?';
    $('#q2').textContent = s.opt.wealth.rank >= 4
      ? 'Narodil/a ses do zázemí, které ti drží záda. Co s tím uděláš, až budeš rozhodovat o druhých?'
      : 'Kdyby tvoje místo patřilo někomu jinému ve třídě — co bys mu musel/a slíbit, aby ti to nevadilo?';

    $('#st-version').textContent = 'ZÁVOJ v' + Z.version + ' · populace ' + pop.seed + '-' + pop.constCode;
  }

  /* ---------- start ---------- */
  function init() {
    initSound();
    $('#st-version').textContent = 'ZÁVOJ v' + Z.version;

    /* statická scéna v úvodu */
    var banner = $('#st-banner');
    if (banner) Z.pixel.titleScene(banner, 0);

    var code = readCode();
    if (!code) {
      show('st-error');
      return;
    }

    state.pop = Z.life.build(code.seed, code.constCode, code.n);
    state.seat = code.seat || (1 + Math.floor(Math.random() * code.n));
    state.life = state.pop.seats[state.seat - 1];

    $('#seat-label').textContent = code.seat ? 'MÍSTO ' + (state.seat < 10 ? '0' : '') + state.seat + ' · PŘED NAROZENÍM' : 'NÁHODNÝ ŽIVOT · PŘED NAROZENÍM';

    /* &skip=1 = rovnou na kartu (když student stránku obnoví uprostřed hodiny) */
    if (/[?&]skip=1/.test(location.search)) {
      startRoll(true);
    } else {
      show('st-intro');
    }

    $('#born-btn').addEventListener('click', function () {
      beep(520, 0.12, 0.05);
      startRoll(false);
    });
    $('#skip-btn').addEventListener('click', function () { startRoll(true); });
    $('#replay-btn').addEventListener('click', function () { startRoll(false); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();
