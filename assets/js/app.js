/* ZÁVOJ — aplikace.
   Tři obrazovky: TABULE (učitel, PC) → POROD (telefon) → V ČR (co z toho plyne).
   Všechno se počítá z kódu v adrese, žádný server. */
(function () {
  'use strict';
  var Z = window.ZAVOJ;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var KEY = 'zavoj.v2';
  var SCREENS = ['tabule', 'porod', 'vcr'];
  var ATTR_ORDER = ['sex', 'migration', 'wealth', 'klass', 'edu', 'health', 'place', 'family', 'siblings', 'beauty'];
  var GROUP_OF = {
    sex: 'body', health: 'body', beauty: 'body',
    migration: 'origin', place: 'origin', family: 'origin', siblings: 'origin',
    wealth: 'means', klass: 'means', edu: 'means'
  };
  var ICON = {
    sex: 'person', migration: 'passport', wealth: 'coin', klass: 'ladder', edu: 'book',
    health: 'heart', place: 'house', family: 'family', siblings: 'sib', beauty: 'sparkle'
  };
  var GROUP_ICON = { body: 'person', origin: 'globe', means: 'wallet' };

  var state = {
    view: 'tabule',
    viewLocked: false,
    screen: 'tabule',
    seed: '',
    n: 15,
    seat: 0,
    preview: 0,
    mode: 'all',
    revealed: [],
    sound: false,
    base: '',
    fresh: false
  };
  var popCache = null;
  var rollTimers = [];

  /* ---------- drobnosti ---------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function clampN(v) {
    v = parseInt(v, 10);
    if (!isFinite(v)) v = 15;
    return Math.max(3, Math.min(60, v));
  }
  function hydrate(root) {
    $$('[data-icon]', root || document).forEach(function (el) {
      if (el.dataset.done) return;
      el.dataset.done = '1';
      el.appendChild(Z.pixel.icon(el.dataset.icon, el.dataset.color || '#c9a227', '#6f5a12',
        el.dataset.scale ? +el.dataset.scale : 1));
    });
  }
  function attrLine(iconName, text) {
    return '<span class="attr-line"><span data-icon="' + iconName + '" data-scale="1"></span>' +
      '<span>' + text + '</span></span>';
  }
  function short(key, id) { return Z.shortLabel(key, id); }
  function classLabel(id) {
    var t = short('klass', id);
    return /třída|okraji/.test(t) ? t : t + ' třída';
  }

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
      g.gain.linearRampToValueAtTime(vol || 0.04, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.1));
      o.start(t); o.stop(t + (dur || 0.1) + 0.02);
    } catch (e) { /* ticho je taky zvuk */ }
  }

  /* ---------- populace ---------- */
  function population() {
    if (!popCache) popCache = Z.life.build(state.seed, state.n);
    return popCache;
  }
  function seatData(seat) {
    var p = population();
    return (seat >= 1 && seat <= p.seats.length) ? p.seats[seat - 1] : null;
  }
  function setGame(seed, n) {
    seed = String(seed || state.seed);
    n = clampN(n);
    if (seed === state.seed && n === state.n) return;
    state.seed = seed;
    state.n = n;
    state.revealed = [];
    popCache = null;
    if (state.seat > n) { state.seat = 0; state.preview = 0; }
    if (state.seat && !seatData(state.seat)) { state.seat = 0; state.preview = 0; }
  }
  function gameCode() { return Z.code.game(state.seed, state.n).toUpperCase(); }

  /* ---------- adresa pro QR ---------- */
  function normalizeBase(v) {
    var s = String(v || '').trim().replace(/\s+/g, '');
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    s = s.replace(/index\.html?$/i, '').replace(/student\.html?$/i, '');
    if (s.charAt(s.length - 1) !== '/') s += '/';
    return s;
  }
  function baseUrl() {
    if (state.base) return normalizeBase(state.base);
    if (!/^https?:$/.test(location.protocol)) return '';
    return normalizeBase(location.origin + location.pathname);
  }
  function seatUrl(seat) {
    var base = baseUrl();
    if (!base) return '';
    return base + '?z=' + encodeURIComponent(Z.code.make(state.seed, state.n)) +
      '&m=' + seat + '&v=narozeni';
  }

  /* ---------- uložení ---------- */
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        seed: state.seed, n: state.n, seat: state.seat, revealed: state.revealed,
        sound: state.sound, view: state.view, viewLocked: state.viewLocked,
        screen: state.screen, base: state.base
      }));
    } catch (e) { /* privátní režim */ }
  }
  function stored() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function syncUrl() {
    try {
      var p = new URLSearchParams();
      p.set('z', Z.code.make(state.seed, state.n));
      if (state.seat && state.screen !== 'tabule') p.set('m', String(state.seat));
      if (state.view === 'narozeni') p.set('v', 'narozeni');
      if (state.base) p.set('base', state.base);
      history.replaceState(null, '', location.pathname + '?' + p.toString());
    } catch (e) { /* file:// */ }
  }
  function readUrl() {
    var out = {};
    var q;
    try { q = new URLSearchParams(location.search); } catch (e) { return out; }
    var parsed = q.get('z') ? Z.code.parse(q.get('z')) : null;
    if (parsed) { out.seed = parsed.seed; out.n = parsed.n; if (parsed.seat) out.seat = parsed.seat; }
    var m = parseInt(q.get('m'), 10);
    if (m >= 1) out.seat = m;
    var v = q.get('v');
    if (v === 'tabule' || v === 'narozeni') out.view = v;
    var s = q.get('s');
    if (SCREENS.indexOf(s) >= 0) out.screen = s;
    if (q.get('base')) out.base = q.get('base');
    return out;
  }

  /* ---------- vzhled: tabule vs narození ---------- */
  function autoView() {
    try {
      if (window.matchMedia('(max-width: 860px)').matches) return 'narozeni';
    } catch (e) {}
    return 'tabule';
  }
  function applyView(v) {
    state.view = (v === 'narozeni') ? 'narozeni' : 'tabule';
    document.body.classList.toggle('view-narozeni', state.view === 'narozeni');
    document.body.classList.toggle('view-tabule', state.view === 'tabule');
  }
  function setView(v, lock) {
    if (lock) state.viewLocked = true;
    applyView(v);
    save();
  }

  /* ---------- obrazy ---------- */
  function go(screen) {
    if (SCREENS.indexOf(screen) < 0) screen = 'tabule';
    state.screen = screen;
    $$('.screen').forEach(function (el) {
      el.classList.toggle('is-active', el.id === 's-' + screen);
    });
    $$('.step').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.screen === screen);
    });
    if (screen !== 'porod') {
      rollTimers.forEach(clearTimeout);
      rollTimers = [];
      clearInterval(startRoll.timer);
    }
    if (screen === 'tabule') renderBoard();
    if (screen === 'porod') renderPorod();
    if (screen === 'vcr') renderVcr();
    window.scrollTo(0, 0);
    save();
    syncUrl();
  }

  /* ---------- QR ---------- */
  function qrCanvas(text, size, bg) {
    var q;
    try {
      q = window.qrcode(0, 'M');
      q.addData(text);
      q.make();
    } catch (e) { return null; }
    var count = q.getModuleCount();
    var quiet = 2;
    var total = count + quiet * 2;
    var c = document.createElement('canvas');
    c.width = total * size;
    c.height = total * size;
    c.setAttribute('data-qr', text);
    var ctx = c.getContext('2d');
    ctx.fillStyle = bg || '#f2ecdb';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#14111f';
    for (var r = 0; r < count; r++) {
      for (var col = 0; col < count; col++) {
        if (q.isDark(r, col)) ctx.fillRect((col + quiet) * size, (r + quiet) * size, size, size);
      }
    }
    return c;
  }

  /* ---------- TABULE ---------- */
  function isRevealed(seat) { return state.revealed.indexOf(seat) >= 0; }

  function boardCard(s) {
    var card = document.createElement('button');
    card.type = 'button';
    card.className = 'bcard';
    card.dataset.seat = s.seat;

    var head = document.createElement('span');
    head.className = 'bcard-head';
    head.textContent = 'MÍSTO ' + pad2(s.seat);
    card.appendChild(head);

    /* QR strana */
    var qr = document.createElement('span');
    qr.className = 'bcard-qr';
    var url = seatUrl(s.seat);
    var cv = url ? qrCanvas(url, 5) : null;
    if (cv) {
      qr.appendChild(cv);
    } else {
      qr.classList.add('is-empty');
      var no = document.createElement('span');
      no.className = 'bcard-noqr';
      no.innerHTML = 'QR<br>jen z webu';
      qr.appendChild(no);
    }
    var cap = document.createElement('span');
    cap.className = 'bcard-cap';
    cap.textContent = url ? 'naskenuj mě' : 'bez QR';
    qr.appendChild(cap);
    card.appendChild(qr);

    /* strana s postavou */
    var face = document.createElement('span');
    face.className = 'bcard-face';

    var frame = document.createElement('span');
    frame.className = 'bcard-portrait';
    frame.appendChild(Z.pixel.portrait(s.look, 6));
    face.appendChild(frame);

    var who = document.createElement('span');
    who.className = 'bcard-who';
    who.textContent = (s.attr.sex === 'm' ? 'MUŽ' : 'ŽENA') + ' · ' + classLabel(s.attr.klass).toUpperCase();
    face.appendChild(who);

    var sub = document.createElement('span');
    sub.className = 'bcard-sub';
    sub.textContent = 'bohatství: ' + short('wealth', s.attr.wealth);
    face.appendChild(sub);

    var attrs = document.createElement('span');
    attrs.className = 'bcard-attrs';
    attrs.innerHTML =
      attrLine('heart', short('health', s.attr.health)) +
      attrLine('sparkle', short('beauty', s.attr.beauty)) +
      attrLine('house', short('place', s.attr.place));
    face.appendChild(attrs);
    hydrate(face);

    card.appendChild(face);
    return card;
  }

  function renderBoard() {
    var p = population();
    var grid = $('#board-grid');
    grid.innerHTML = '';
    p.seats.forEach(function (s) { grid.appendChild(boardCard(s)); });

    var slider = $('#n-slider');
    slider.value = String(state.n);
    $('#n-out').textContent = String(state.n);

    var hint = $('#board-hint');
    var base = baseUrl();
    hint.innerHTML = base
      ? 'Kód hry <b class="gold">' + gameCode() + '</b> · studenti ho zadají na telefonu ' +
        's číslem místa, nebo naskenují QR.'
      : '<b class="gold">QR kódy fungují jen z webu.</b> Tahle stránka je otevřená z disku, ' +
        'telefon ji nepřečte. Nahraj web na internet a otevři ho odtud.';

    $('#brand-sub').textContent = gameCode() + ' · ' + state.n + ' míst';
    syncReveal();
  }

  function syncReveal() {
    var total = population().seats.length;
    $$('#board-grid .bcard').forEach(function (card) {
      var on = isRevealed(+card.dataset.seat);
      card.classList.toggle('is-revealed', on);
      card.setAttribute('aria-pressed', on ? 'true' : 'false');
      card.setAttribute('aria-label', 'Místo ' + pad2(+card.dataset.seat) +
        (on ? ' — odhaleno, klikni pro zvětšení' : ' — naskenuj QR, nebo klikni pro odhalení'));
    });
    $('#reveal-count').textContent = state.revealed.length + ' z ' + total + ' odhaleno';
    $('#reveal-one').disabled = state.revealed.length >= total;
    $('#reveal-all').disabled = state.revealed.length >= total;
  }

  function reveal(seat, quiet) {
    if (!seatData(seat) || isRevealed(seat)) return false;
    state.revealed.push(seat);
    state.revealed.sort(function (a, b) { return a - b; });
    var card = $('#board-grid .bcard[data-seat="' + seat + '"]');
    if (card) {
      card.classList.add('is-revealed');
      card.style.animationDelay = '0ms';
    }
    if (!quiet) beep(420 + seat * 20, .08);
    save();
    syncReveal();
    return true;
  }

  function revealNext() {
    var total = population().seats.length;
    for (var seat = 1; seat <= total; seat++) {
      if (!isRevealed(seat)) {
        reveal(seat);
        var card = $('#board-grid .bcard[data-seat="' + seat + '"]');
        if (card && card.scrollIntoView) card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        return;
      }
    }
  }

  function revealAll() {
    var total = population().seats.length;
    var i = 1;
    (function step() {
      if (i > total) { save(); return; }
      var seat = i++;
      if (!isRevealed(seat)) {
        state.revealed.push(seat);
        var card = $('#board-grid .bcard[data-seat="' + seat + '"]');
        if (card) card.classList.add('is-revealed');
        beep(380 + seat * 18, .05, .03);
        syncReveal();
      }
      if (i <= total) setTimeout(step, 70);
      else save();
    })();
  }

  function resetGame() {
    if (!window.confirm('Nová hra změní všechny postavy i QR kódy. Pokračovat?')) return;
    setGame(Z.rng.newSeed(), state.n);
    state.seat = 0;
    state.preview = 0;
    state.mode = 'all';
    renderBoard();
    save();
    syncUrl();
    beep(880, .16, .06);
  }

  /* ---------- zvětšení postavy ---------- */
  function zoomScale() {
    var h = window.innerHeight || 800;
    var w = window.innerWidth || 1200;
    var byHeight = Math.floor((h * 0.62) / 20);
    var byWidth = Math.floor((w * 0.72) / 20);
    return Math.max(6, Math.min(22, Math.min(byHeight, byWidth)));
  }

  function openZoom(seat) {
    var s = seatData(seat);
    var dlg = $('#zoom');
    if (!s || !dlg || !dlg.showModal) return;

    var body = $('#zoom-body');
    body.innerHTML = '';

    var inner = document.createElement('div');
    inner.className = 'zoom-inner';

    var frame = document.createElement('div');
    frame.className = 'zoom-portrait';
    frame.appendChild(Z.pixel.portrait(s.look, zoomScale()));
    inner.appendChild(frame);

    var info = document.createElement('div');
    info.className = 'zoom-info';

    var seatLine = document.createElement('span');
    seatLine.className = 'zoom-seat';
    seatLine.textContent = 'MÍSTO ' + pad2(s.seat);
    info.appendChild(seatLine);

    var name = document.createElement('h2');
    name.textContent = (s.attr.sex === 'm' ? 'MUŽ' : 'ŽENA') + ' · ' + classLabel(s.attr.klass).toUpperCase();
    info.appendChild(name);

    var list = document.createElement('dl');
    list.className = 'zoom-attrs';
    [
      ['Bohatství rodičů', short('wealth', s.attr.wealth)],
      ['Vzdělání rodičů', short('edu', s.attr.edu)],
      ['Zdraví', short('health', s.attr.health)],
      ['Krása', short('beauty', s.attr.beauty)],
      ['Místo narození', short('place', s.attr.place)],
      ['Občanství', short('migration', s.attr.migration)],
      ['Rodina', short('family', s.attr.family)],
      ['Sourozenci', short('siblings', s.attr.siblings)]
    ].forEach(function (row) {
      var dt = document.createElement('dt');
      dt.textContent = row[0];
      var dd = document.createElement('dd');
      dd.textContent = row[1];
      list.appendChild(dt);
      list.appendChild(dd);
    });
    info.appendChild(list);

    var hint = document.createElement('p');
    hint.className = 'zoom-hint';
    hint.textContent = 'Klikni kamkoli nebo stiskni Esc.';
    info.appendChild(hint);

    inner.appendChild(info);
    body.appendChild(inner);
    if (!dlg.open) dlg.showModal();
  }

  /* ---------- POROD ---------- */
  function showPorodPane(which) {
    $('#porod-welcome').hidden = which !== 'welcome';
    $('#porod-entry').hidden = which !== 'entry';
    $('#porod-roll').hidden = which !== 'roll';
    $('#porod-card').hidden = which !== 'card';
  }

  function renderPorod() {
    rollTimers.forEach(clearTimeout);
    rollTimers = [];
    if (state.seat && seatData(state.seat)) {
      if (state.fresh) {
        $('#welcome-seat').textContent = pad2(state.seat);
        showPorodPane('welcome');
      } else {
        renderLifeCard();
        showPorodPane('card');
      }
    } else {
      state.seat = 0;
      $('#game-input').value = gameCode();
      $('#seat-input').value = '';
      $('#porod-err').textContent = '';
      showPorodPane('entry');
    }
    $('#brand-sub').textContent = gameCode() + ' · ' + state.n + ' míst';
  }

  function submitSeat(e) {
    if (e) e.preventDefault();
    var err = $('#porod-err');
    err.textContent = '';

    var codeRaw = $('#game-input').value.trim();
    var seed = state.seed, n = state.n;
    /* nezměněný kód hry nech být — u starých adres nemusí mít čtyři znaky */
    if (codeRaw && codeRaw.toLowerCase() !== gameCode().toLowerCase()) {
      var g = Z.code.readGame(codeRaw);
      if (!g) {
        err.textContent = 'Kód hry má čtyři znaky a dvě číslice — třeba K7QM15.';
        return;
      }
      seed = g.seed;
      n = g.n;
    }
    var seat = parseInt($('#seat-input').value, 10);
    if (!(seat >= 1)) {
      err.textContent = 'Napiš číslo svého místa, třeba 7.';
      return;
    }
    if (seat > n) {
      err.textContent = 'Tahle hra má jen ' + n + ' míst. Zkontroluj číslo.';
      return;
    }

    setGame(seed, n);
    state.seat = seat;
    state.preview = seat;
    state.mode = 'person';
    state.fresh = false;
    beep(520, .12, .05);
    save();
    syncUrl();
    startRoll(false);
  }

  function buildSlotRows() {
    var slot = $('#slot');
    slot.innerHTML = '';
    var rows = ATTR_ORDER.map(function (key) {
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
    var life = seatData(state.seat);
    if (!life) return;
    showPorodPane('roll');
    rollTimers.forEach(clearTimeout);
    rollTimers = [];
    clearInterval(startRoll.timer);

    var rows = buildSlotRows();
    var total = rows.length;
    var locked = 0;
    $('#roll-count').textContent = '0 / ' + total;

    function lockRow(i) {
      var r = rows[i];
      var opt = life.opt[r.key];
      r.el.classList.remove('is-rolling');
      r.el.classList.add('is-locked');
      r.val.textContent = opt.label;
      r.st.textContent = '\u2713';
      locked = i + 1;
      $('#roll-count').textContent = locked + ' / ' + total;
      beep(360 + i * 45, .06, .03);
    }

    function finish() {
      clearInterval(startRoll.timer);
      renderLifeCard();
      rollTimers.push(setTimeout(function () {
        showPorodPane('card');
        beep(880, .18, .05);
      }, instant ? 0 : 420));
    }

    if (instant) {
      rows.forEach(function (r, i) { lockRow(i); });
      finish();
      return;
    }

    startRoll.timer = setInterval(function () {
      rows.forEach(function (r, i) {
        if (i < locked) return;
        var opts = Z.attrByKey[r.key].options;
        r.val.textContent = opts[Math.floor(Math.random() * opts.length)].label;
      });
    }, 70);

    var delay = 420;
    rows.forEach(function (r, i) {
      rollTimers.push(setTimeout(function () { lockRow(i); }, delay + i * 250));
    });
    rollTimers.push(setTimeout(finish, delay + total * 250 + 260));
  }

  function moneyLine(s) {
    return '<small>' + Z.fmt.money(s.money.net) + ' čisté jmění</small>' +
      '<small>' + Z.fmt.thousands(s.money.inc) + ' Kč / měsíc</small>';
  }

  function renderLifeCard() {
    var s = seatData(state.seat);
    if (!s) return;

    var top = $('#life-top');
    top.innerHTML = '';
    var scale = (window.innerWidth || 400) < 380 ? 5 : 6;
    var pv = Z.pixel.portrait(s.look, scale);
    pv.style.flex = 'none';
    top.appendChild(pv);

    var meta = document.createElement('div');
    meta.className = 'meta';
    meta.innerHTML =
      '<span class="seat-no">MÍSTO ' + pad2(s.seat) + '</span>' +
      '<h2>' + (s.attr.sex === 'm' ? 'MUŽ' : 'ŽENA') + '<br>' +
      classLabel(s.attr.klass).toUpperCase() + '</h2>' +
      '<div class="tag">' + short('wealth', s.attr.wealth) + '</div>';
    top.appendChild(meta);

    var host = $('#attr-groups');
    host.innerHTML = '';
    Z.groups.forEach(function (g) {
      var keys = ATTR_ORDER.filter(function (k) { return GROUP_OF[k] === g.id; });
      var block = document.createElement('div');
      block.className = 'attr-group';

      var h = document.createElement('h3');
      h.innerHTML = '<span data-icon="' + (GROUP_ICON[g.id] || 'person') + '"></span>' + g.name;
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
        row.appendChild(ic);

        var body = document.createElement('div');
        var extra = '';
        if (key === 'wealth') extra = moneyLine(s);
        if (key === 'migration' && s.origin) extra = '<small>' + s.origin.label + '</small>';
        body.innerHTML =
          '<span class="k">' + attr.name + '</span>' +
          '<span class="v">' + opt.label +
          (maxRank > 0 ? pips(level, maxRank + 1) : '') + '</span>' + extra;
        row.appendChild(body);

        block.appendChild(row);
      });
      host.appendChild(block);
    });
    hydrate(host);
  }

  function pips(level, max) {
    var out = '<span class="pips" aria-hidden="true">';
    for (var i = 0; i < max; i++) out += '<i class="' + (i < level ? 'on' : '') + '"></i>';
    return out + '</span>';
  }

  /* ---------- V ČR ---------- */
  function renderVcr() {
    var p = population();
    var personSeat = state.preview || state.seat;
    var person = personSeat ? seatData(personSeat) : null;
    if (!person) { state.mode = 'all'; }

    var isPerson = state.mode === 'person' && !!person;
    var personBtn = $('#vcr-switch button[data-mode="person"]');
    personBtn.disabled = !person;
    personBtn.textContent = state.seat ? 'MOJE POSTAVA' : 'JEDNA POSTAVA';
    personBtn.classList.toggle('is-on', isPerson);
    $('#vcr-switch button[data-mode="all"]').classList.toggle('is-on', !isPerson);

    $('#vcr-eyebrow').textContent = isPerson ? 'CO Z TOHO PLYNE' : 'JAK JE NA TOM TŘÍDA';
    $('#vcr-title').textContent = isPerson ? 'POSTAVA V ČR' : 'SITUACE V ČR';

    $('#vcr-person').hidden = !isPerson;
    $('#vcr-all').hidden = isPerson;

    if (isPerson) renderPerson(person);
    else renderAll();

    $('#brand-sub').textContent = gameCode() + ' · ' + state.n + ' míst';
  }

  function renderPerson(s) {
    var host = $('#vcr-person');
    host.innerHTML = '';

    var card = document.createElement('div');
    card.className = 'person-card';
    var frame = document.createElement('div');
    frame.className = 'person-portrait';
    frame.appendChild(Z.pixel.portrait(s.look, (window.innerWidth || 400) < 380 ? 5 : 6));
    card.appendChild(frame);

    var meta = document.createElement('div');
    meta.className = 'person-meta';
    meta.innerHTML =
      '<span class="seat-no">MÍSTO ' + pad2(s.seat) + '</span>' +
      '<h2>' + (s.attr.sex === 'm' ? 'MUŽ' : 'ŽENA') + ' · ' + classLabel(s.attr.klass).toUpperCase() + '</h2>' +
      '<p>' + short('wealth', s.attr.wealth) + ' · rodiče ' + short('edu', s.attr.edu) +
      ' · zdraví ' + short('health', s.attr.health) + '</p>';
    card.appendChild(meta);
    host.appendChild(card);

    var out = s.out;
    var oHost = document.createElement('div');
    oHost.className = 'outcomes';

    var cards = [
      {
        k: 'Šance na VŠ',
        v: Math.round(out.uni * 100) + '\u00A0%',
        cmp: 'všichni v ČR ' + Math.round(Z.outcomes.REF.uni * 100) + ' %',
        factors: out.uniFactors
      },
      {
        k: 'Riziko chudoby',
        v: Math.round(out.pov * 100) + '\u00A0%',
        cmp: 'děti v ČR ' + Math.round(Z.outcomes.REF.povKids * 100) + ' %',
        factors: out.povFactors
      },
      {
        k: 'Věk dožití',
        v: Math.round(out.life) + ' <small>let</small>',
        cmp: 'ČR ' + (s.attr.sex === 'm' ? '77,2' : '83,1') + ' let',
        factors: out.lifeFactors
      }
    ];

    cards.forEach(function (c) {
      var d = document.createElement('div');
      d.className = 'outcome';
      var fac = (c.factors || []).filter(function (f) {
        return Math.abs(f.dp || f.v || 0) >= 1;
      }).slice(0, 5);
      d.innerHTML =
        '<div class="head"><span class="k">' + c.k + '</span><span class="v">' + c.v + '</span></div>' +
        '<div class="cmp">' + c.cmp + '</div>' +
        (fac.length ? '<details><summary>proč</summary>' +
          fac.map(function (f) {
            var txt, klass;
            if (typeof f.dp === 'number') {
              txt = Z.fmt.pp(f.dp);
              klass = f.dp > 0 ? 'pos' : 'neg';
            } else {
              txt = (f.v > 0 ? '+' : '\u2212') + (Math.abs(f.v) < 1
                ? (Math.abs(f.v) * 1000).toFixed(0) + ' měsíců'
                : Math.abs(f.v).toFixed(1) + ' let');
              klass = f.v > 0 ? 'pos' : 'neg';
            }
            return '<div class="factor"><span>' + f.label + '</span>' +
              '<span class="' + klass + '">' + txt + '</span></div>';
          }).join('') + '</details>' : '');
      oHost.appendChild(d);
    });
    host.appendChild(oHost);

    var note = document.createElement('p');
    note.className = 'note';
    note.textContent = 'Jsou to šance, ne osud. Model vychází z českých statistik a je popsaný v datech aplikace.';
    host.appendChild(note);

    var link = document.createElement('button');
    link.type = 'button';
    link.className = 'btn btn--ghost btn--small';
    link.textContent = 'UKÁZAT VŠECHNY V ČR →';
    link.addEventListener('click', function () {
      state.mode = 'all';
      renderVcr();
      window.scrollTo(0, 0);
    });
    host.appendChild(link);
  }

  function renderAll() {
    var host = $('#vcr-all');
    host.innerHTML = '';
    var pop = population();
    var st = pop.stats;

    /* pravidla, která platí pro všechny */
    var facts = document.createElement('div');
    facts.className = 'cz-facts';
    var fh = document.createElement('div');
    fh.className = 'cz-head';
    fh.innerHTML = '<h2>' + Z.czech.headline + '</h2><p>' + Z.czech.lead + '</p>';
    facts.appendChild(fh);

    var fgrid = document.createElement('div');
    fgrid.className = 'cz-grid';
    Z.czech.facts.forEach(function (f) {
      var d = document.createElement('div');
      d.className = 'cz-fact';
      d.innerHTML =
        '<span class="cz-icon" data-icon="' + f.icon + '"></span>' +
        '<div><b>' + f.name + '</b><p>' + f.text + '</p><span class="cz-src">' + f.src + '</span></div>';
      fgrid.appendChild(d);
    });
    facts.appendChild(fgrid);
    host.appendChild(facts);
    hydrate(facts);

    /* statistiky populace */
    var stats = document.createElement('div');
    stats.className = 'stats-strip';
    [
      ['PRŮMĚR VŠ', Math.round(st.uniAvg * 100) + ' %', 'tato populace · ČR ' + Math.round(Z.outcomes.REF.uni * 100) + ' %'],
      ['ROZPĚTÍ VŠ', Math.round(st.uniMin * 100) + '–' + Math.round(st.uniMax * 100) + ' %', 'nejhorší a nejlepší start'],
      ['RIZIKO CHUDOBY', Math.round(st.povAvg * 100) + ' %', 'průměr · děti v ČR ' + Math.round(Z.outcomes.REF.povKids * 100) + ' %'],
      ['DOŽITÍ', Math.round(st.lifeAvg) + ' let', 'od ' + Math.round(st.lifeMin) + ' do ' + Math.round(st.lifeMax) + ' let']
    ].forEach(function (s) {
      var d = document.createElement('div');
      d.className = 'stat';
      d.innerHTML = '<span class="k">' + s[0] + '</span><div class="v">' + s[1] + '</div><div class="s">' + s[2] + '</div>';
      stats.appendChild(d);
    });
    host.appendChild(stats);

    /* tabulka pro projektor + seznam pro telefon */
    host.appendChild(livesTable(pop));
    host.appendChild(livesList(pop));

    var note = document.createElement('p');
    note.className = 'note';
    note.textContent = 'Klikni na řádek a uvidíš, co by z toho pro toho člověka plynulo.';
    host.appendChild(note);

    var sources = document.createElement('details');
    sources.className = 'sources-box';
    sources.innerHTML = '<summary>Odkud jsou čísla</summary><div class="sources">' +
      Z.sources.map(function (s) {
        return '<div><span><b>' + s.t + '</b> — ' + s.d + '</span><span>' + s.u + '</span></div>';
      }).join('') + '</div>';
    host.appendChild(sources);

    var actions = document.createElement('div');
    actions.className = 'board-actions';
    var csv = document.createElement('button');
    csv.type = 'button';
    csv.className = 'btn';
    csv.textContent = 'STÁHNOUT CSV';
    csv.addEventListener('click', exportCsv);
    actions.appendChild(csv);
    var ver = document.createElement('span');
    ver.className = 'faint small';
    ver.textContent = 'ZÁVOJ v' + Z.version + ' · hra ' + gameCode();
    actions.appendChild(ver);
    host.appendChild(actions);

    $$('#vcr-all [data-seat]').forEach(function (row) {
      row.addEventListener('click', function () {
        state.preview = +row.dataset.seat;
        state.mode = 'person';
        renderVcr();
        window.scrollTo(0, 0);
      });
    });
  }

  function rowCells(s) {
    return {
      por: s.look,
      vals: [
        short('sex', s.attr.sex),
        short('migration', s.attr.migration),
        short('wealth', s.attr.wealth),
        short('klass', s.attr.klass),
        short('edu', s.attr.edu),
        short('health', s.attr.health),
        short('place', s.attr.place),
        short('beauty', s.attr.beauty),
        Math.round(s.out.uni * 100) + ' %',
        Math.round(s.out.pov * 100) + ' %',
        Math.round(s.out.life)
      ]
    };
  }

  var COLS = ['POHLAVÍ', 'PŮVOD', 'BOHATSTVÍ', 'TŘÍDA', 'RODIČE', 'ZDRAVÍ', 'MÍSTO', 'KRÁSA', 'VŠ', 'CHUDOBA', 'DOŽITÍ'];

  function livesTable(pop) {
    var wrap = document.createElement('div');
    wrap.className = 'table-wrap vcr-table';
    var t = document.createElement('table');
    t.className = 'lives';
    var thead = document.createElement('thead');
    thead.innerHTML = '<tr><th>#</th><th></th>' +
      COLS.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr>';
    t.appendChild(thead);
    var tbody = document.createElement('tbody');
    pop.seats.forEach(function (s) {
      var cells = rowCells(s);
      var tr = document.createElement('tr');
      tr.dataset.seat = s.seat;
      tr.innerHTML = '<td class="num">' + pad2(s.seat) + '</td><td class="por"></td>' +
        cells.vals.map(function (v, i) {
          return '<td' + (i >= 8 ? ' class="num"' : '') + '>' + v + '</td>';
        }).join('');
      var por = $('.por', tr);
      por.appendChild(Z.pixel.portrait(s.look, 2));
      tbody.appendChild(tr);
    });
    t.appendChild(tbody);
    wrap.appendChild(t);
    return wrap;
  }

  function livesList(pop) {
    var list = document.createElement('div');
    list.className = 'lives-list vcr-list';
    pop.seats.forEach(function (s) {
      var row = document.createElement('button');
      row.type = 'button';
      row.className = 'live-row';
      row.dataset.seat = s.seat;
      row.innerHTML =
        '<span class="live-por"></span>' +
        '<span class="live-main"><b>Místo ' + pad2(s.seat) + '</b>' +
        '<span>' + short('sex', s.attr.sex) + ' · ' + short('klass', s.attr.klass) + '</span></span>' +
        '<span class="live-nums"><b>' + Math.round(s.out.uni * 100) + ' %</b><span>VŠ</span></span>' +
        '<span class="live-nums"><b>' + Math.round(s.out.pov * 100) + ' %</b><span>chudoba</span></span>' +
        '<span class="live-nums"><b>' + Math.round(s.out.life) + '</b><span>let</span></span>';
      $('.live-por', row).appendChild(Z.pixel.portrait(s.look, 3));
      list.appendChild(row);
    });
    return list;
  }

  function exportCsv() {
    var pop = population();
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
        return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      }).join(';');
    }).join('\r\n');
    var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'zavoj-' + gameCode().toLowerCase() + '.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* ---------- tisk QR ---------- */
  function buildPrintSheet() {
    var sheet = $('#print-sheet');
    sheet.innerHTML = '';

    var head = document.createElement('div');
    head.className = 'print-head';
    head.innerHTML = '<b>ZÁVOJ</b> · kód hry <b>' + gameCode() + '</b> · ' + state.n + ' míst · ' +
      'naskenuj QR, nebo napiš číslo místa na ' + (baseUrl() || 'adresu aplikace') + ' · ' +
      'vlevo nahoře přepni na NAROZENÍ';
    sheet.appendChild(head);

    population().seats.forEach(function (s) {
      var t = document.createElement('div');
      t.className = 'ticket';
      var h = document.createElement('div');
      h.className = 'ticket-head';
      h.textContent = 'MÍSTO ' + pad2(s.seat);
      t.appendChild(h);

      var url = seatUrl(s.seat);
      var cv = url ? qrCanvas(url, 8, '#ffffff') : null;
      if (cv) {
        t.appendChild(cv);
      } else {
        var e = document.createElement('div');
        e.className = 'ticket-err';
        e.textContent = 'QR jen z webu';
        t.appendChild(e);
      }

      var f = document.createElement('div');
      f.className = 'ticket-foot';
      f.textContent = 'naskenuj mě';
      t.appendChild(f);
      sheet.appendChild(t);
    });
  }

  /* ---------- start ---------- */
  function init() {
    var u = readUrl();
    var s = stored();

    /* bez kódu v adrese platí hra dne — nový den = nový los */
    state.seed = u.seed || Z.rng.daySeed();
    state.n = clampN(u.n || s.n || 15);
    var sameGame = !!s.seed && String(s.seed) === String(state.seed) &&
      clampN(s.n || state.n) === state.n;
    state.revealed = (sameGame && Array.isArray(s.revealed))
      ? s.revealed.filter(function (x) { return x >= 1 && x <= state.n; })
      : [];
    state.sound = !!s.sound;
    state.base = u.base ? normalizeBase(u.base) : (s.base || '');

    if (u.seat) state.seat = Math.min(u.seat, state.n);
    else if (sameGame && s.seat) state.seat = Math.min(s.seat, state.n);
    else state.seat = 0;
    state.fresh = !!u.seat && !/[?&]skip=1/.test(location.search);
    state.preview = state.seat;
    state.mode = state.seat ? 'person' : 'all';

    var view = u.view || (s.viewLocked ? s.view : autoView());
    state.viewLocked = !!s.viewLocked || !!u.view;
    applyView(view);
    if (state.view === 'tabule') state.mode = 'all';

    var screen = u.screen;
    if (!screen) {
      if (u.seat) screen = 'porod';
      else if (state.view === 'narozeni') screen = (state.seat && sameGame && s.screen === 'vcr') ? 'vcr' : 'porod';
      else screen = 'tabule';
    }

    /* ovládání: první dvě obrazovky zároveň přepínají zobrazení */
    $$('.step').forEach(function (b) {
      b.addEventListener('click', function () {
        var screen = b.dataset.screen;
        if (screen === 'tabule') { setView('tabule', true); state.mode = 'all'; }
        if (screen === 'porod') setView('narozeni', true);
        go(screen);
      });
    });

    $('#n-slider').addEventListener('input', function () {
      $('#n-out').textContent = this.value;
    });
    $('#n-slider').addEventListener('change', function () {
      var n = clampN(this.value);
      if (n === state.n) { this.value = String(n); return; }
      setGame(state.seed, n);
      state.revealed = [];
      state.preview = state.seat;
      renderBoard();
      save();
      syncUrl();
    });

    $('#new-game').addEventListener('click', resetGame);
    $('#reveal-one').addEventListener('click', revealNext);
    $('#reveal-all').addEventListener('click', revealAll);
    $('#print-qr').addEventListener('click', function () {
      buildPrintSheet();
      window.print();
    });
    window.addEventListener('beforeprint', buildPrintSheet);

    $('#board-grid').addEventListener('click', function (e) {
      var card = e.target.closest('.bcard');
      if (!card) return;
      var seat = +card.dataset.seat;
      if (isRevealed(seat)) openZoom(seat);
      else reveal(seat);
    });

    $('#zoom').addEventListener('click', function (e) {
      if (e.target === this) this.close();
    });
    $('#zoom-close').addEventListener('click', function () { $('#zoom').close(); });

    $('#porod-form').addEventListener('submit', submitSeat);
    $('#born-btn').addEventListener('click', function () {
      state.fresh = false;
      beep(520, .12, .05);
      startRoll(false);
    });
    $('#welcome-other').addEventListener('click', function () {
      state.seat = 0;
      state.fresh = false;
      state.preview = 0;
      renderPorod();
      save();
      syncUrl();
    });
    $('#skip-btn').addEventListener('click', function () { startRoll(true); });
    $('#to-vcr').addEventListener('click', function () { state.mode = 'person'; go('vcr'); });
    $('#reset-seat').addEventListener('click', function () {
      state.seat = 0;
      state.preview = 0;
      state.mode = 'all';
      renderPorod();
      save();
      syncUrl();
    });

    $('#vcr-switch').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || b.disabled) return;
      state.mode = b.dataset.mode;
      if (b.dataset.mode === 'person') state.preview = state.seat || state.preview;
      renderVcr();
    });

    $('#sound-btn').addEventListener('click', function () {
      state.sound = !state.sound;
      this.textContent = 'ZVUK: ' + (state.sound ? 'ZAP' : 'VYP');
      this.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
      beep(600, .1);
      save();
    });
    $('#sound-btn').textContent = 'ZVUK: ' + (state.sound ? 'ZAP' : 'VYP');
    $('#sound-btn').setAttribute('aria-pressed', state.sound ? 'true' : 'false');

    document.addEventListener('keydown', function (e) {
      if (e.target && e.target.matches && e.target.matches('input, textarea')) return;
      if ($('#zoom').open) return;
      if (e.key === 'ArrowRight' && state.screen === 'tabule') {
        e.preventDefault();
        revealNext();
      }
    });

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (!state.viewLocked) applyView(autoView());
        if (state.screen === 'porod' && state.seat) renderLifeCard();
      }, 200);
    });

    go(screen);
    syncUrl();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
