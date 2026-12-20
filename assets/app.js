/* Pirlo للشحن — filters, reveal, live data refresh */
(function () {
  'use strict';
  var D = window.PIRLO || null;
  var ICONS = window.PIRLO_ICONS || {};
  var DIR = { game: 'games', app: 'apps', sub: 'subs' };

  function svgIcon(key) {
    var body = ICONS[key] || ICONS.spark || '';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function money(n) { return num(Math.round(n)) + ' ج.م'; }
  function ar(s) { return String(s).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function after(market) {
    var pct = (D && D.discount && D.discount.enabled) ? Number(D.discount.percent || 0) : 0;
    if (!market || !pct) return null;
    return Math.round(market * (100 - pct) / 100);
  }
  function tg(item, pack) {
    var c = (D.brand && D.brand.contact) || 'pirlo_vip1';
    var msg = 'السلام عليكم 👋\nعايز أشحن ' + item.name + ' — ' + pack.label + (pack.sub ? ' ' + pack.sub : '');
    var now = after(pack.market);
    if (now) msg += '\nالسعر على الموقع: ' + money(now);
    msg += '\n(من موقع ' + (D.brand.name || 'Pirlo') + ' ' + (D.brand.suffix || '') + ')';
    return 'https://t.me/' + c + '?text=' + encodeURIComponent(msg);
  }

  function packHTML(item, pack) {
    var now = after(pack.market);
    var pct = (D.discount && D.discount.enabled) ? Number(D.discount.percent || 0) : 0;
    var h = '<article class="pack' + (pack.hot ? ' pack-hot' : '') + '">';
    h += '<div><div class="pack-size">' + pack.label + '</div><div class="pack-unit">' + (pack.sub || '') + '</div></div>';
    h += '<div class="pack-prices">';
    if (now) {
      h += '<span class="pack-old">' + money(pack.market) + '</span><span class="pack-now">' + num(now) + ' <small>ج.م</small></span>';
    } else if (pack.market) {
      h += '<span class="pack-now">' + money(pack.market) + '</span>';
    } else {
      h += '<span class="pack-now" style="font-size:14px">السعر على تليجرام</span>';
    }
    h += '</div>';
    if (now && pct) h += '<span class="pack-off">خصم ' + pct + '%</span>';
    h += '<a class="btn btn-gold" href="' + tg(item, pack) + '" target="_blank" rel="noopener nofollow">اطلب على تليجرام</a>';
    return h + '</article>';
  }

  function itemCard(it) {
    var packs = it.packs || [];
    var now = packs.length ? after(packs[0].market) : null;
    var meta = '<span class="tag tag-gold">' + ar(packs.length) + ' باقة</span>';
    if (it.kind === 'sub' && now) meta += '<span class="tag">من ' + money(now) + '</span>';
    else if (packs.length) meta += '<span class="tag">من ' + packs[0].label + ' لـ ' + packs[packs.length - 1].label + '</span>';
    return '<a class="game-card reveal" href="' + DIR[it.kind] + '/' + it.slug + '/" style="--accent:' + (it.accent || '#e9c27e') + '">' +
      '<span class="emblem">' + svgIcon(it.icon) + '</span><span class="game-body">' +
      '<span class="game-name">' + it.name + '</span><span class="game-ar">' + it.name_ar + '</span>' +
      '<span class="game-meta">' + meta + '</span></span><span class="game-go">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 6l-6 6 6 6"/></svg></span></a>';
  }

  function find(slug) {
    return (D && D.items || []).filter(function (x) { return x.slug === slug; })[0];
  }

  var io = null;
  function initReveal() {
    var els = document.querySelectorAll('.reveal:not(.in)');
    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(els, function (e) { e.classList.add('in'); });
      return;
    }
    if (!io) {
      io = new IntersectionObserver(function (en) {
        en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    }
    Array.prototype.forEach.call(els, function (e, i) {
      e.style.transitionDelay = Math.min(i % 6, 5) * 60 + 'ms';
      io.observe(e);
    });
  }

  function initFilters() {
    var bar = document.querySelector('[data-filters]');
    if (!bar) return;
    bar.addEventListener('click', function (ev) {
      var b = ev.target.closest('.filter');
      if (!b) return;
      var cat = b.getAttribute('data-cat');
      Array.prototype.forEach.call(bar.querySelectorAll('.filter'), function (f) {
        f.setAttribute('aria-pressed', String(f === b));
      });
      var grid = document.querySelector('[data-games]');
      if (!grid) return;
      Array.prototype.forEach.call(grid.children, function (card) {
        var slug = (card.getAttribute('href') || '').split('/')[1];
        var it = find(slug);
        card.style.display = (cat === 'all' || (it && it.cat === cat)) ? '' : 'none';
      });
    });
  }

  function boot() {
    var body = document.body;
    var slug = body.getAttribute('data-game') || '';
    var liveV = (D && D.v) || '';
    if (D && liveV && liveV !== body.getAttribute('data-v')) {
      var it = slug ? find(slug) : null;
      if (it) {
        var host = document.querySelector('[data-packs]');
        if (host) host.innerHTML = (it.packs || []).map(function (p) { return packHTML(it, p); }).join('');
      }
    }
    initReveal();
    initFilters();
    setTimeout(function () {
      Array.prototype.forEach.call(document.querySelectorAll('.reveal:not(.in)'), function (e) { e.classList.add('in'); });
    }, 1400);
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
