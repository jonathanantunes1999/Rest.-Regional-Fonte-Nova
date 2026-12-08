(function () {
  'use strict';
  var STORE = 'fonte-nova-lang';
  var META = {
    pt: {
      title: 'Restaurante Regional Fonte Nova | Cozinha duriense em Armamar',
      desc: 'Cozinha regional duriense na brasa, em Armamar, no coração do Douro. Carnes grelhadas, peixe e bacalhau à Fonte Nova. Reservas: +351 254 855 387.',
      ogDesc: 'Cozinha regional duriense na brasa, em Armamar, no coração do Douro. Reservas: +351 254 855 387.',
      locale: 'pt_PT', html: 'pt-PT'
    },
    en: {
      title: 'Restaurante Regional Fonte Nova | Douro cooking in Armamar',
      desc: 'Regional Douro cooking over charcoal, in Armamar, in the heart of the valley. Grilled meats, fish and bacalhau à Fonte Nova. Bookings: +351 254 855 387.',
      ogDesc: 'Regional Douro cooking over charcoal, in Armamar. Bookings: +351 254 855 387.',
      locale: 'en_GB', html: 'en'
    }
  };

  function read(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function write(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* sem storage: ignora */ }
  }
  function valid(l) { return l === 'pt' || l === 'en' ? l : null; }
  function fromQuery() {
    try { return valid(new URLSearchParams(window.location.search).get('lang')); }
    catch (e) { return null; }
  }
  function setMeta(id, value) {
    var el = document.getElementById(id);
    if (el) el.setAttribute('content', value);
  }

  function apply(lang) {
    var m = META[lang];
    document.documentElement.lang = m.html;
    document.title = m.title;
    setMeta('meta-desc', m.desc);
    setMeta('og-title', m.title);
    setMeta('og-desc', m.ogDesc);
    setMeta('og-locale', m.locale);

    var texts = document.querySelectorAll('[data-pt][data-en]');
    for (var i = 0; i < texts.length; i++) {
      texts[i].textContent = texts[i].getAttribute('data-' + lang);
    }
    var alts = document.querySelectorAll('[data-alt-pt]');
    for (var j = 0; j < alts.length; j++) {
      var a = alts[j], v = a.getAttribute('data-alt-' + lang);
      a.setAttribute(a.tagName === 'IMG' ? 'alt' : 'aria-label', v);
    }
    var arias = document.querySelectorAll('[data-aria-pt]');
    for (var k = 0; k < arias.length; k++) {
      arias[k].setAttribute('aria-label', arias[k].getAttribute('data-aria-' + lang));
    }
    var titles = document.querySelectorAll('[data-title-pt]');
    for (var t = 0; t < titles.length; t++) {
      titles[t].setAttribute('title', titles[t].getAttribute('data-title-' + lang));
    }
    var langs = document.querySelectorAll('[data-lang-pt]');
    for (var l = 0; l < langs.length; l++) {
      langs[l].setAttribute('lang', langs[l].getAttribute('data-lang-' + lang));
    }
    var btns = document.querySelectorAll('.lang__btn');
    for (var b = 0; b < btns.length; b++) {
      btns[b].setAttribute('aria-pressed', btns[b].getAttribute('data-lang') === lang ? 'true' : 'false');
    }
  }

  function markToday() {
    var map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    var day;
    try {
      day = map[new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'Europe/Lisbon' }).format(new Date())];
    } catch (e) { day = new Date().getDay(); }
    var row = document.querySelector('.hours__table tr[data-day="' + day + '"]');
    if (!row) return;
    row.classList.add('is-today');
    var badge = row.querySelector('.today');
    if (badge) badge.hidden = false;
  }

  function setupToTop() {
    var btn = document.querySelector('.totop');
    var hero = document.getElementById('inicio');
    if (!btn || !hero) return;
    function show(v) { btn.classList.toggle('is-visible', v); }
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        show(!entries[0].isIntersecting);
      }, { threshold: 0 }).observe(hero);
    } else {
      window.addEventListener('scroll', function () {
        show(window.pageYOffset > window.innerHeight);
      }, { passive: true });
    }
  }


  /* ---- Menu editável por uma folha do Google (opcional) ----
     Se #menu tiver data-menu-csv com o endereço da folha publicada (CSV),
     os pratos são lidos de lá. Se o endereço estiver vazio ou algo falhar,
     fica o menu escrito no HTML (cópia de segurança). O conteúdo da folha
     é sempre inserido como texto, nunca como HTML. */
  function parseCSV(text) {
    var rows = [], row = [], cur = '', q = false, i, c;
    text = text.replace(/^\uFEFF/, '');
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else { q = false; } }
        else { cur += c; }
      } else if (c === '"') { q = true; }
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cur); cur = '';
        if (row.length > 1 || row[0] !== '') rows.push(row);
        row = [];
      } else { cur += c; }
    }
    if (cur !== '' || row.length) { row.push(cur); if (row.length > 1 || row[0] !== '') rows.push(row); }
    return rows;
  }
  function norm(x) {
    return String(x || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function parsePrice(x) {
    var t = String(x || '').replace(/[^0-9,.]/g, '').replace(',', '.');
    if (t === '') return null;
    var n = Number(t);
    return isFinite(n) && n >= 0 ? n : null;
  }
  function priceText(n, lang) {
    var whole = Math.round(n) === n;
    if (lang === 'pt') return (whole ? String(n) : n.toFixed(2).replace('.', ',')) + ' €';
    return '€' + (whole ? String(n) : n.toFixed(2));
  }
  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function bi(e, pt, en) { e.setAttribute('data-pt', pt); e.setAttribute('data-en', en); e.textContent = pt; return e; }
  function buildDish(d) {
    var li = el('li', 'dish'), row = el('div', 'dish__row');
    row.appendChild(bi(el('span', 'dish__name'), d.pt, d.en));
    if (d.price !== null) {
      var dots = el('span', 'dish__dots'); dots.setAttribute('aria-hidden', 'true'); row.appendChild(dots);
      row.appendChild(bi(el('span', 'dish__price'), priceText(d.price, 'pt'), priceText(d.price, 'en')));
    }
    li.appendChild(row);
    if (d.dpt || d.den) {
      var sub = bi(el('p', 'dish__sub'), d.dpt, d.den || d.dpt);
      if (!d.dpt) sub.setAttribute('lang', 'en');
      li.appendChild(sub);
    }
    return li;
  }
  function buildSide(d) { return bi(document.createElement('li'), d.pt, d.en); }
  function loadMenu(done) {
    var sec = document.getElementById('menu');
    var url = sec && sec.getAttribute('data-menu-csv');
    if (!url || !window.fetch) return;
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 6000) : null;
    fetch(url, { cache: 'no-cache', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.text(); })
      .then(function (text) {
        var rows = parseCSV(text);
        if (rows.length < 2) throw new Error('vazio');
        var h = rows[0].map(norm), ix = function (n) { return h.indexOf(n); };
        var iC = ix('categoria'), iP = ix('nome_pt'), iE = ix('nome_en'), iV = ix('preco'),
            iDp = ix('descricao_pt'), iDe = ix('descricao_en'), iA = ix('ativo');
        if (iC < 0 || iP < 0) throw new Error('cabecalho');
        var groups = { carnes: [], peixe: [], acompanhamentos: [] };
        rows.slice(1).forEach(function (r) {
          var cat = norm(r[iC]), pt = String(r[iP] || '').trim();
          if (!groups[cat] || !pt) return;
          if (iA >= 0 && /^(nao|no|0|false|f)$/.test(norm(r[iA]))) return;
          var en = iE >= 0 ? String(r[iE] || '').trim() : '';
          groups[cat].push({
            pt: pt, en: en || pt,
            price: iV >= 0 ? parsePrice(r[iV]) : null,
            dpt: iDp >= 0 ? String(r[iDp] || '').trim() : '',
            den: iDe >= 0 ? String(r[iDe] || '').trim() : ''
          });
        });
        var total = groups.carnes.length + groups.peixe.length + groups.acompanhamentos.length;
        if (!total) throw new Error('sem pratos');
        [['menu-carnes', 'carnes', buildDish], ['menu-peixe', 'peixe', buildDish], ['menu-acomp', 'acompanhamentos', buildSide]]
          .forEach(function (g) {
            var ul = document.getElementById(g[0]);
            if (!ul || !groups[g[1]].length) return;
            while (ul.firstChild) ul.removeChild(ul.firstChild);
            groups[g[1]].forEach(function (d) { ul.appendChild(g[2](d)); });
          });
        done();
      })
      .catch(function () { /* mantém o menu do HTML */ })
      .then(function () { if (timer) clearTimeout(timer); });
  }

  var current = fromQuery() || valid(read(STORE)) || 'pt';
  apply(current);
  markToday();
  setupToTop();
  loadMenu(function () { apply(current); });

  document.querySelector('.lang').addEventListener('click', function (e) {
    var btn = e.target.closest('.lang__btn');
    if (!btn) return;
    current = btn.getAttribute('data-lang');
    write(STORE, current);
    apply(current);
  });
})();
