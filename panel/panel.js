/* Pirlo للشحن — لوحة التحكم */
(function () {
  'use strict';
  var OWNER = 'pirlostore', REPO = 'pirlo-topup', BRANCH = 'main', FILE = 'assets/data.js';
  var $ = function (id) { return document.getElementById(id); };
  var D = window.PIRLO ? JSON.parse(JSON.stringify(window.PIRLO)) : null;
  var ICONS = window.PIRLO_ICONS || {};

  function msg(el, text, ok) { el.textContent = text; el.className = 'msg ' + (ok ? 'ok' : 'err'); }
  function clearMsg(el) { el.className = 'msg'; el.textContent = ''; }

  async function sha(text) {
    var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  /* ---------- gate ---------- */
  var PINKEY = 'pirlo_panel_pin';
  async function initGate() {
    var stored = localStorage.getItem(PINKEY);
    $('gateTitle').textContent = stored ? 'ادخل الـ PIN' : 'اختار PIN جديد';
    $('gateHint').textContent = stored
      ? 'الـ PIN اللي اخترته على الجهاز ده.'
      : 'أول مرة: اختار PIN من 4 لـ 8 أرقام. هيتخزن على الجهاز ده بس.';
    $('pinBtn').onclick = async function () {
      var v = $('pin').value.trim();
      if (!/^\d{4,8}$/.test(v)) { msg($('gateMsg'), 'الـ PIN لازم يكون من 4 لـ 8 أرقام.', false); return; }
      var h = await sha(v + '|pirlo-topup');
      if (!stored) {
        localStorage.setItem(PINKEY, h);
        openApp();
      } else if (h === stored) {
        openApp();
      } else {
        msg($('gateMsg'), 'الـ PIN غلط.', false);
      }
    };
    $('pin').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('pinBtn').click(); });
  }

  function openApp() {
    $('gate').classList.add('hide');
    $('app').classList.remove('hide');
    loadForm();
  }

  /* ---------- form ---------- */
  function loadForm() {
    if (!D) { alert('مش قادر أقرأ بيانات الموقع.'); return; }
    $('discPct').value = (D.discount && D.discount.percent) || 20;
    $('discOn').value = (D.discount && D.discount.enabled) ? '1' : '0';
    $('contact').value = (D.brand && D.brand.contact) || '';
    $('heroEyebrow').value = (D.brand && D.brand.hero_eyebrow) || '';
    $('heroTitle').value = (D.brand && D.brand.hero_title) || '';
    $('heroAccent').value = (D.brand && D.brand.hero_title_accent) || '';
    $('heroSub').value = (D.brand && D.brand.hero_sub) || '';
    $('priceNote').value = (D.brand && D.brand.price_note) || '';
    $('token').value = localStorage.getItem('pirlo_gh_token') || '';
    renderItems();
  }

  function kindLabel(k) { return k === 'game' ? 'لعبة' : (k === 'app' ? 'تطبيق' : 'اشتراك'); }

  function renderItems() {
    var host = $('items');
    host.innerHTML = '';
    (D.items || []).forEach(function (it, i) {
      var box = document.createElement('details');
      box.className = 'item-box';
      var packs = it.packs || [];
      var inner = '<div class="row2"><div><label>الاسم (لاتيني)</label><input type="text" data-f="name" value="' + esc(it.name) + '"></div>' +
        '<div><label>الاسم بالعربي</label><input type="text" data-f="name_ar" value="' + esc(it.name_ar) + '"></div></div>' +
        '<label>الوصف</label><input type="text" data-f="desc" value="' + esc(it.desc) + '">' +
        '<label>المطلوب من العميل</label><input type="text" data-f="need" value="' + esc(it.need) + '">' +
        '<div class="row2"><div><label>اللون (hex)</label><input type="text" data-f="accent" value="' + esc(it.accent) + '" dir="ltr"></div>' +
        '<div><label>الأيقونة</label><select data-f="icon">' + Object.keys(ICONS).map(function (k) {
          return '<option value="' + k + '"' + (k === it.icon ? ' selected' : '') + '>' + k + '</option>';
        }).join('') + '</select></div></div>' +
        '<label>الباقات (الاسم / الوحدة / سعر السوق بالجنيه)</label><div class="packs-edit"></div>' +
        '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-ghost btn-sm" data-add>+ باقة</button>' +
        '<button class="btn btn-sm danger" data-del>امسح الصنف</button></div>';

      box.innerHTML = '<summary><span>' + esc(it.name) + ' — ' + kindLabel(it.kind) + '</span><span class="mini">' +
        packs.length + ' باقة</span></summary>' + inner;

      var pe = box.querySelector('.packs-edit');
      packs.forEach(function (p, pi) {
        var row = document.createElement('div');
        row.className = 'pack-row';
        row.innerHTML = '<input type="text" data-p="label" value="' + esc(p.label) + '" placeholder="الفئة">' +
          '<input type="text" data-p="sub" value="' + esc(p.sub || '') + '" placeholder="الوحدة">' +
          '<input type="number" data-p="market" value="' + (p.market || '') + '" placeholder="السعر">' +
          '<label class="mini" style="margin:0;display:flex;gap:4px;align-items:center"><input type="checkbox" data-p="hot" style="width:auto"' + (p.hot ? ' checked' : '') + '>مميز</label>' +
          '<button class="btn btn-sm danger" data-delpack>×</button>';
        row.querySelectorAll('[data-p]').forEach(function (inp) {
          inp.addEventListener('input', function () {
            var f = inp.getAttribute('data-p');
            if (f === 'hot') p.hot = inp.checked;
            else if (f === 'market') p.market = Number(inp.value) || 0;
            else p[f] = inp.value;
          });
        });
        row.querySelector('[data-delpack]').onclick = function () { packs.splice(pi, 1); it.packs = packs; renderItems(); };
        pe.appendChild(row);
      });

      box.querySelectorAll('[data-f]').forEach(function (inp) {
        inp.addEventListener('input', function () { it[inp.getAttribute('data-f')] = inp.value; });
      });
      box.querySelector('[data-add]').onclick = function () {
        packs.push({ label: '0', sub: '', market: 0 });
        it.packs = packs; renderItems();
      };
      box.querySelector('[data-del]').onclick = function () {
        if (!confirm('متأكد إنك عايز تمسح ' + it.name + '؟')) return;
        D.items.splice(i, 1); renderItems();
      };
      host.appendChild(box);
    });
  }

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  window.addItem = function (kind) {
    var n = (D.items || []).length + 1;
    D.items.push({
      kind: kind, slug: 'item-' + Date.now().toString(36), name: 'NEW ITEM', name_ar: 'صنف جديد',
      icon: 'spark', accent: '#e9c27e', cat: kind, desc: '', need: '', packs: [{ label: '1', sub: '', market: 0 }]
    });
    renderItems();
  };

  /* ---------- publish ---------- */
  async function publish() {
    var m = $('saveMsg');
    clearMsg(m);
    var token = ($('token').value || '').trim() || localStorage.getItem('pirlo_gh_token');
    if (!token) { msg(m, 'محتاج توكن GitHub الأول (تحت).', false); return; }
    D.discount = { enabled: $('discOn').value === '1', percent: Number($('discPct').value) || 0 };
    D.brand.contact = ($('contact').value || '').replace(/^@/, '').trim();
    D.brand.hero_eyebrow = $('heroEyebrow').value;
    D.brand.hero_title = $('heroTitle').value;
    D.brand.hero_title_accent = $('heroAccent').value;
    D.brand.hero_sub = $('heroSub').value;
    D.brand.price_note = $('priceNote').value;
    D.v = new Date().toISOString();

    var body = 'window.PIRLO_ICONS=' + JSON.stringify(ICONS) + ';\nwindow.PIRLO=' + JSON.stringify(D) + ';\n';
    var api = 'https://api.github.com/repos/' + OWNER + '/' + REPO + '/contents/' + FILE;
    var headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' };
    $('publish').disabled = true;
    $('publish').textContent = 'جاري النشر…';
    try {
      var g = await fetch(api + '?ref=' + BRANCH + '&t=' + Date.now(), { headers: headers });
      if (!g.ok) throw new Error('قراءة الملف فشلت (' + g.status + ') — اتأكد من صلاحية التوكن');
      var gj = await g.json();
      var put = await fetch(api, {
        method: 'PUT', headers: headers,
        body: JSON.stringify({
          message: 'تحديث بيانات الموقع من لوحة التحكم',
          content: btoa(unescape(encodeURIComponent(body))),
          sha: gj.sha, branch: BRANCH
        })
      });
      if (!put.ok) { var e = await put.json(); throw new Error('النشر فشل: ' + (e.message || put.status)); }
      msg(m, 'اتنشر ✔ التعديلات هتظهر على الموقع خلال دقيقة.', true);
    } catch (err) {
      msg(m, String(err.message || err), false);
    }
    $('publish').disabled = false;
    $('publish').textContent = 'انشر التعديلات';
  }

  $('publish').onclick = publish;
  $('saveToken').onclick = function () {
    var t = ($('token').value || '').trim();
    if (!t) return;
    localStorage.setItem('pirlo_gh_token', t);
    msg($('saveMsg'), 'اتحفظ التوكن على الجهاز.', true);
  };

  initGate();
})();
