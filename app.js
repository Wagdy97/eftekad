(function () {
  'use strict';
  var C = self.Core, S = C.store, app = document.getElementById('app');
  var COL = { '3': '#1F5FA8', '4': '#A8481F', '5': '#2F7A3F', '7': '#7A3B86' }, MORE = ['#8A5A00', '#0F6E74', '#8C2F4B', '#4A4F9C'];
  var st = { snap: null, q: [], me: '', boss: false, reqs: [], users: [], cfg: null, at: 0, bad: [], areas: [], fams: {}, vis: {}, err: '', busy: false };
  var stack = [{ v: 'home' }], dirty = false, install = null, fatherList = [];
  var LBL = { street: 'الشارع', parent: 'متفرع من', mark: 'علامة مميزة', house: 'المنزل', floor: 'الدور', apt: 'الشقة', status: 'الأسرة دلوقتي', wed: 'تاريخ الزواج', land: 'تليفون البيت', fnote: 'ملاحظات الأسرة', name: 'الاسم', role: 'الصفة', birth: 'تاريخ الميلاد', qual: 'المؤهل', job: 'الشغل', father: 'أب الاعتراف', phone: 'الموبايل', phone2: 'تليفون تاني', pnote: 'ملاحظات' };

  /* ---------- أدوات ---------- */
  function h(t, a) {
    var e = document.createElement(t); a = a || {};
    Object.keys(a).forEach(function (k) {
      var v = a[k]; if (v == null || v === false) return;
      if (k === 'on') Object.keys(v).forEach(function (n) { e.addEventListener(n, v[n]); });
      else if (k === 'cls') e.className = v; else if (k === 'val') e.value = v; else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(function (x) { add(e, x); }); else e.appendChild(c.nodeType ? c : document.createTextNode(ar(c))); }
  function btn(text, cls, fn) { return h('button', { type: 'button', cls: cls, on: { click: fn } }, text); }
  function norm(s) { return String(s || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[إأآ]/g, 'ا').replace(/[ىئ]/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/\s+/g, ' ').trim(); }
  function west(s) { return String(s).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); }
  function ar(s) { return String(s).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function arabize(i) { var v = ar(i.value); if (v !== i.value) { var a = i.selectionStart, b = i.selectionEnd; i.value = v; try { i.setSelectionRange(a, b); } catch (e) {} } }
  function rnd() { return Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 6); }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function dstr(d) { return two(d.getDate()) + '/' + two(d.getMonth() + 1) + '/' + d.getFullYear(); }
  function dkey(s) { var m = String(s || '').split('/'); return m.length === 3 ? m[2] + m[1] + m[0] : ''; }
  function ddate(s) { var m = String(s).split('/'); return new Date(+m[2], m[1] - 1, +m[0]); }
  function count(n, one, dual, few, many) { return n === 1 ? one : n === 2 ? dual : n <= 10 && n > 2 ? n + ' ' + few : n + ' ' + many; }
  function nFam(n) { return n === 0 ? 'مفيش أسر' : count(n, 'أسرة واحدة', 'أسرتين', 'أسر', 'أسرة'); }
  function nPer(n) { return count(n, 'فرد واحد', 'فردين', 'أفراد', 'فرد'); }
  function ago(s) {
    if (!dkey(s)) return s;
    var t = new Date(); t.setHours(0, 0, 0, 0);
    var d = Math.round((t - ddate(s)) / 864e5);
    if (d <= 0) return 'النهارده'; if (d === 1) return 'امبارح';
    if (d < 11) return 'من ' + count(d, '', 'يومين', 'أيام', 'يوم');
    if (d < 45) return 'من ' + count(Math.max(2, Math.round(d / 7)), 'أسبوع', 'أسبوعين', 'أسابيع', 'أسبوع');
    if (d < 360) return 'من ' + count(Math.max(2, Math.round(d / 30)), 'شهر', 'شهرين', 'شهور', 'شهر');
    return 'من ' + count(Math.round(d / 365) || 1, 'سنة', 'سنتين', 'سنين', 'سنة');
  }
  function age(b) {
    var m = String(b).match(/^(?:(?:(\d\d)\/)?(\d\d)\/)?(\d{4})$/); if (!m) return '';
    var n = new Date(), y = n.getFullYear() - m[3];
    if (m[2] && (n.getMonth() + 1 < +m[2] || (n.getMonth() + 1 === +m[2] && m[1] && n.getDate() < +m[1]))) y--;
    return y < 0 || y > 115 ? '' : y === 0 ? 'أقل من سنة' : count(y, 'سنة', 'سنتين', 'سنين', 'سنة');
  }
  function num(s) { var m = String(s).match(/\d+/); return m ? +m[0] : 99999; }
  function color(id) { var i = st.areas.map(function (a) { return a.id; }).filter(function (x) { return !COL[x]; }).indexOf(id); return COL[id] || MORE[Math.max(i, 0) % MORE.length]; }

  /* ---------- البيانات: نسخة الشيت + التعديلات اللي لسه مستنية ---------- */
  function build() {
    var K = C.KEYS, areas = [], fams = {}, pers = {}, vis = {};
    ((st.snap && st.snap.data.areas) || []).forEach(function (a) {
      var A = { id: a.id, name: a.name.replace(/^[^-]*-\s*/, ''), fams: [] }; areas.push(A);
      a.rows.forEach(function (r) {
        var o = {}; K.forEach(function (k, i) { o[k] = west(r[i] || ''); });
        var f = fams[o.fid];
        if (!f) { f = fams[o.fid] = { fid: o.fid, area: a.id, p: [], last: o.last, by: o.by }; C.FAM.forEach(function (k) { f[k] = o[k]; }); A.fams.push(f); }
        var p = { pid: o.pid, fid: o.fid }; C.PER.forEach(function (k) { p[k] = o[k]; }); f.p.push(p); pers[p.pid] = p;
      });
    });
    ((st.snap && st.snap.data.visits) || []).forEach(function (v) { (vis[v[1]] = vis[v[1]] || []).push({ id: v[0], date: v[2], by: v[3], note: v[4] }); });
    var D = (st.snap && st.snap.data) || {}, ids = {}, rev = {};
    st.me = D.me ? D.me.name : ''; st.boss = !!(D.me && D.me.boss); st.users = (D.users || []).slice();
    st.q.forEach(function (o) {
      if (o.t === 'review') rev[o.rid] = 1;
      if (o.t === 'user') { var u = st.users.filter(function (x) { return x.uid === o.uid; })[0], n = Object.assign({ uid: o.uid, code: '' }, u, o.v); if (o.v.fresh) n.code = ''; if (u) st.users[st.users.indexOf(u)] = n; else st.users.push(n); }
    });
    st.reqs = (D.reqs || []).filter(function (r) { return !rev[r.id]; });
    var over = st.boss ? [] : st.reqs.filter(function (r) { return r.st === 'مستني'; }).map(function (r) { ids[r.id] = 1; return r.op; });
    over.concat(st.q.filter(function (o) { return !ids[o.id]; })).forEach(function (o) {
      if (!st.boss && o.t !== 'visit') {
        var wf = fams[o.fid] || (pers[o.pid] && fams[pers[o.pid].fid]); if (wf) wf.wait = 1;
        if (o.t === 'del') { if (pers[o.pid]) { pers[o.pid].wait = 'مستني موافقة على حذفه'; } return; }
      }
      var f = fams[o.fid], p = pers[o.pid];
      if (o.t === 'per' && p) { Object.assign(p, o.ch); if (!st.boss) p.wait = 'التعديل مستني موافقة'; }
      else if (o.t === 'fam' && f) Object.assign(f, o.ch);
      else if (o.t === 'add' && f && !p) { p = Object.assign({ pid: o.pid, fid: o.fid }, o.v); if (!st.boss) p.wait = 'مستني موافقة على إضافته'; f.p.push(p); pers[o.pid] = p; }
      else if (o.t === 'newfam' && !f) {
        var A = areas.filter(function (a) { return a.id === o.area; })[0]; if (!A) return;
        f = fams[o.fid] = { fid: o.fid, area: o.area, p: [], last: '', by: '' }; C.FAM.forEach(function (k) { f[k] = o.v[k] || ''; }); f.status = f.status || 'ساكنين';
        p = { pid: o.pid, fid: o.fid }; C.PER.forEach(function (k) { p[k] = o.v[k] || ''; }); f.p.push(p); pers[o.pid] = p; A.fams.push(f); if (!st.boss) f.wait = f.fresh = 1;
      } else if (o.t === 'del' && p) { f = fams[p.fid]; f.p = f.p.filter(function (x) { return x.pid !== o.pid; }); delete pers[o.pid]; }
      else if (o.t === 'visit' && f) {
        var l = vis[o.fid] = vis[o.fid] || []; if (!l.some(function (x) { return x.id === o.vid; })) l.push({ id: o.vid, date: o.date, by: o.by, note: o.note });
        if (dkey(o.date) >= dkey(f.last)) { f.last = o.date; f.by = o.by; }
      }
    });
    var fl = {};
    Object.keys(pers).forEach(function (k) { var x = pers[k].father; if (x) fl[x] = (fl[x] || 0) + 1; });
    fatherList = Object.keys(fl).sort(function (a, b) { return fl[b] - fl[a]; });
    Object.keys(fams).forEach(function (k) {
      var f = fams[k]; if (!f.p.length) return;
      f.hay = norm([f.street, f.parent, f.mark, f.house && 'منزل ' + f.house, f.fnote, f.land].concat(f.p.map(function (p) { return [p.name, p.phone, p.phone2, p.father].join(' '); })).join(' '));
      f.tight = f.hay.replace(/ /g, '');
    });
    var Y = C.refDay();
    Object.keys(pers).forEach(function (k) { var p = pers[k], f = fams[p.fid], x = C.stage(p.role, p.birth, f && f.wed, Y); p.stage = x.s; p.miss = x.miss; p.sex = C.gender(p.role); });
    st.areas = areas; st.fams = fams; st.vis = vis;
  }
  function head(f) { return f.p.filter(function (p) { return p.name && p.name !== 'الاسم غير مكتوب'; })[0] || f.p[0] || { name: '' }; }
  function streets(A) {
    var m = {}, o = [];
    A.fams.forEach(function (f) { var k = f.street + '|' + f.parent; if (!m[k]) { m[k] = { k: k, street: f.street, parent: f.parent, fams: [] }; o.push(m[k]); } m[k].fams.push(f); });
    return o;
  }
  function sp(s) { return String(s).replace(/(\d)([\u0621-\u064a])/g, '$1 $2').replace(/([\u0621-\u064a])(\d)/g, '$1 $2'); }
  function flat(f) { return [f.floor && (/\d|^ار|^أر|^ال[أا]ر/.test(f.floor) ? 'الدور ' : '') + sp(f.floor), f.apt && (/^\d|^.{1,3}$/.test(f.apt) ? 'الشقة ' : '') + sp(f.apt)].filter(Boolean).join('، '); }
  function streetName(s) { return /^(حارة|شارع|مسجد|مدرسة|عطفة)/.test(s) ? s : 'شارع ' + s; }

  async function save(op, msg) {
    if (!st.boss && op.t !== 'visit') msg = 'اتحفظ، ومستني موافقة المسؤول';
    op.id = rnd() + rnd(); op.by = st.me; op.at = Date.now();
    try { await S.push(op); } catch (e) { alertBox('التعديل متحفظش. مساحة الموبايل ممكن تكون مليانة.'); return false; }
    st.q = await S.queue(); build(); toast(msg); sync();
    if (navigator.serviceWorker && 'SyncManager' in self) navigator.serviceWorker.ready.then(function (r) { return r.sync.register('eftekad'); }).catch(function () {});
    return true;
  }
  async function reload() { st.snap = await S.get('snap'); st.q = await S.queue(); st.at = (await S.get('at')) || 0; st.bad = (await S.get('bad')) || []; build(); }
  async function sync() {
    if (st.busy || !st.cfg) { st.again = st.busy; return; }
    st.busy = true; net();
    var r = await C.sync(); st.busy = false; st.err = r.ok ? '' : r.err;
    if (st.err === 'code' && st.snap) { await S.set('snap', null); stack = [{ v: 'home' }]; dirty = false; }
    await reload(); quiet();
    if (r.bad) alertBox('في تعديل متسجلش في الشيت. هتلاقيه في صفحة الإعدادات.');
    if (r.more || st.again) { st.again = false; sync(); }
  }

  /* ---------- هيكل الصفحة ---------- */
  function cur() { return stack[stack.length - 1]; }
  function go(s) { cur().y = scrollY; stack.push(s); history.pushState({ n: stack.length }, ''); draw(); scrollTo(0, 0); }
  function back() { history.back(); }
  addEventListener('popstate', function () {
    if (stack.length < 2) return;
    if (dirty) { history.pushState({ n: stack.length }, ''); if (!document.querySelector('.mask')) ask('تخرج من غير ما تحفظ؟', 'اللي كتبته هيضيع.', 'اخرج من غير حفظ', function () { dirty = false; history.back(); }, 'كمّل كتابة'); return; }
    stack.pop(); draw(); scrollTo(0, cur().y || 0);
  });
  /* سحبة من الشمال لليمين بترجع خطوة. جوه الخريطة من طرف الشاشة بس */
  var sw = null, popped = 0;
  addEventListener('popstate', function () { popped = Date.now(); });
  addEventListener('touchstart', function (e) {
    var t = e.touches[0], el = e.target; sw = null;
    if (e.touches.length > 1 || stack.length < 2 || document.querySelector('.mask') || !el.closest || el.closest('input,textarea,select')) return;
    if (el.closest('.mapbox') && t.clientX > 36) return;
    if (t.clientX < 20 && /iPhone|iPad/.test(navigator.userAgent)) return; /* الآيفون بيرجع لوحده من الطرف */
    sw = { x: t.clientX, y: t.clientY, t: Date.now() };
  }, { passive: true });
  addEventListener('touchmove', function (e) { if (sw && (e.touches.length > 1 || Math.abs(e.touches[0].clientY - sw.y) > 60)) sw = null; }, { passive: true });
  addEventListener('touchcancel', function () { sw = null; });
  addEventListener('touchend', function (e) {
    if (!sw) return; var t = e.changedTouches[0], dx = t.clientX - sw.x, dy = Math.abs(t.clientY - sw.y), ms = Date.now() - sw.t; sw = null;
    if (dx > 75 && dy < dx * 0.5 && ms < 700 && Date.now() - popped > 500) back();
  }, { passive: true });
  function quiet() { /* تحديث الشاشة من غير ما نقطع على حد بيكتب */
    var c = cur(), t = document.activeElement;
    if (c.busy) { net(); return; }
    if (!st.cfg || FORM[c.v] || c.v === 'set' || document.querySelector('.mask')) { net(); return; }
    if (t && t.id === 'q') { net(); if (t.value.trim()) results(t.value); else { var y = scrollY; draw(); scrollTo(0, y); var i = document.getElementById('q'); if (i) i.focus(); } return; }
    var yy = scrollY; draw(); scrollTo(0, yy);
  }
  var FORM = { per: 1, fam: 1, newfam: 1, visit: 1, user: 1, link: 1, fix: 1, rep: 1 };
  function draw() {
    dirty = false;
    var v = !st.cfg ? 'link' : cur().v;
    app.textContent = ''; document.documentElement.style.setProperty('--a', '#17324D');
    VIEW[v](cur());
  }
  function page(title, body, o) {
    o = o || {};
    if (o.area) document.documentElement.style.setProperty('--a', color(o.area));
    add(app, [h('header', { cls: 'top' }, h('div', {}, stack.length > 1 && btn('رجوع', 'back', back), h('h1', {}, title), o.gear && btn('الإعدادات', 'gear', function () { go({ v: 'set' }); }))),
      h('div', { id: 'net', 'aria-live': 'polite' }), h('main', { cls: 'wrap' }, body)]);
    net();
  }
  function net() {
    var e = document.getElementById('net'); if (!e) return; e.textContent = '';
    var n = self.DEMO ? 0 : st.q.length, w = count(n, 'تعديل واحد', 'تعديلين', 'تعديلات', 'تعديل'), off = !self.DEMO && !navigator.onLine || st.err === 'net', t, c = 'net';
    if (st.err === 'code') { t = 'الرابط ده اتوقف. اطلب رابط جديد من المسؤول.'; c += ' bad'; }
    else if (n && off) { t = 'مفيش نت. تعديلاتك (' + n + ') محفوظة على الموبايل، وهتتبعت لوحدها أول ما النت يرجع.'; c += ' wait'; }
    else if (n) { t = 'بيتبعت ' + w + '…'; c += ' wait'; }
    else if (off) { t = 'مفيش نت. تقدر تشتغل عادي.'; c += ' wait'; }
    else if (st.err) { t = 'هنحاول نبعت تاني بعد شوية.'; c += ' wait'; }
    else t = self.DEMO ? 'نسخة تجربة بأسماء وهمية' : 'كل حاجة محفوظة';
    add(e, h('div', { cls: c }, t));
  }
  var tt; function toast(m) { var o = document.querySelector('.toast'); if (o) o.remove(); var e = h('div', { cls: 'toast', role: 'status' }, m); document.body.appendChild(e); clearTimeout(tt); tt = setTimeout(function () { e.remove(); }, 2400); }
  function ask(t, sub, yes, fn, no, red) {
    var m = h('div', { cls: 'mask', role: 'dialog', 'aria-modal': 'true' }), x = function () { m.remove(); };
    add(m, h('div', { cls: 'dlg' }, h('p', {}, t), sub && h('div', { cls: 'sub' }, sub), yes && btn(yes, 'btn ' + (red ? 'red' : ''), function () { x(); fn(); }), btn(no, 'btn line', x)));
    document.body.appendChild(m); m.querySelector('.dlg button:last-child').focus();
  }
  function alertBox(t) { ask(t, '', '', null, 'تمام'); }
  function plate(t) { t = t || '؟'; return h('div', { cls: 'plate' }, h('span', { cls: t.length > 4 ? 's' : '' }, t)); }
  function visitTag(f) {
    if (f.wait) return h('span', { cls: 'tag' }, 'مستني موافقة المسؤول');
    if (f.status && f.status !== 'ساكنين') return h('span', { cls: 'tag off' }, f.status);
    return f.last ? h('span', { cls: 'tag ok' }, 'اتزاروا ' + ago(f.last)) : h('span', { cls: 'tag' }, 'لسه متزاروش');
  }
  function famRow(f, full, hit) {
    return h('button', { type: 'button', cls: 'row', on: { click: function () { go({ v: 'family', fid: f.fid }); } } }, full && plate(f.house),
      h('div', { cls: 't' }, h('b', {}, (hit && hit.name) || head(f).name), hit && hit !== head(f) && h('small', {}, 'أسرة ' + head(f).name),
        full && h('small', {}, streetName(f.street)), h('small', {}, [flat(f), nPer(f.p.length)].filter(Boolean).join('، ')), visitTag(f)));
  }

  /* ---------- الشاشات ---------- */
  var VIEW = {};
  VIEW.link = function () {
    var i = h('textarea', { cls: 'box', id: 'lk', rows: 3, dir: 'ltr' });
    add(app, h('main', { cls: 'wrap hi' }, h('h1', {}, 'الافتقاد العام'), h('p', {}, 'افتح البرنامج من الرابط اللي اتبعتلك على الواتساب. لو الرابط معاك، الزقه هنا.'),
      h('div', { cls: 'f' }, h('label', { for: 'lk' }, 'الرابط'), i),
      btn('ادخل', 'btn', async function () { if (await useLink(i.value)) { draw(); sync(); } else alertBox('الرابط ده مش مظبوط. انسخه كامل من الرسالة.'); })));
  };
  VIEW.home = function (c) {
    var q = h('input', { cls: 'box', id: 'q', type: 'search', val: ar(c.q || ''), autocomplete: 'off', placeholder: 'مثال: مينا، أو ٠١٢٢', on: { input: function () { arabize(q); c.q = q.value; results(q.value); } } });
    page('الافتقاد العام', [tabs(0), h('label', { cls: 'find', for: 'q' }, 'دوّر باسم أو تليفون أو شارع'), q, h('div', { id: 'res' })], { gear: true });
    results(c.q || '');
  };
  function results(t) {
    var e = document.getElementById('res'); if (!e) return; e.textContent = '';
    var w = norm(t).split(' ').filter(Boolean);
    if (!w.length) {
      if (!st.snap) { add(e, h('div', { cls: 'empty' }, st.err === 'code' ? 'الرابط ده مش شغال. اطلب رابط جديد من المسؤول.' : st.err === 'net' ? 'أول مرة بس محتاجة نت عشان الأسماء تنزل على الموبايل.' : 'الأسماء بتنزل على الموبايل. ثواني…')); return; }
      var todo = groups().length;
      if (st.boss && todo) add(e, btn(count(todo, 'تعديل واحد محتاج', 'تعديلين محتاجين', 'تعديلات محتاجة', 'تعديل محتاج') + ' موافقتك', 'btn sun', function () { go({ v: 'reqs' }); }));
      if (!st.boss && st.reqs.length) { var w0 = st.reqs.filter(function (r) { return r.st === 'مستني'; }).length, no = st.reqs.filter(function (r) { return r.st === 'اترفض'; }).length;
        add(e, h('button', { type: 'button', cls: 'row', style: 'margin-top:1rem', on: { click: function () { go({ v: 'mine' }); } } }, h('div', { cls: 't' }, h('b', {}, 'التعديلات اللي بعتها'), h('small', {}, [w0 ? w0 + ' مستني' : '', no ? no + ' اترفض' : ''].filter(Boolean).join('، ') || 'كلها اتوافق عليها')))); }
      if (!st.areas.length) { add(e, h('div', { cls: 'empty' }, 'لسه مفيش مجموعة متحددة ليك. كلّم المسؤول.')); return; }
      if (st.areas.length === 1) { document.documentElement.style.setProperty('--a', color(st.areas[0].id)); add(e, [h('h2', {}, st.areas[0].name), areaBody(st.areas[0])]); }
      else { add(e, h('h2', {}, 'اختار المنطقة'));
      st.areas.forEach(function (a) {
        var x = h('button', { type: 'button', cls: 'row area', style: '--a:' + color(a.id), on: { click: function () { go({ v: 'area', id: a.id }); } } }, plate(a.id), h('div', { cls: 't' }, h('b', {}, a.name), h('small', {}, nFam(a.fams.filter(function (f) { return f.p.length; }).length))));
        add(e, x);
      }); }
      add(e, h('div', { style: 'height:.7rem' })); add(e, btn('التقارير', 'btn', function () { go({ v: 'rep' }); }));
      var ms = everyone().filter(function (x) { return x.p.miss.length; }).length;
      if (ms) add(e, btn('محتاج استكمال (' + ms + ')', 'btn line', function () { go({ v: 'miss' }); }));
      if (st.boss) add(e, btn('الخدام والمجموعات', 'btn line', function () { go({ v: 'users' }); }));
      if (install) add(e, h('div', { cls: 'note', style: 'margin-top:1.4rem' }, 'حط البرنامج على شاشة الموبايل عشان تفتحه بضغطة.', btn('حطه على الشاشة', 'btn line', function () { install.prompt(); install = null; results(''); })));
      else if (/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone && !self.DEMO) add(e, h('div', { cls: 'note', style: 'margin-top:1.4rem' }, 'حط البرنامج على شاشة الآيفون: اضغط زرار المشاركة تحت، وبعدين «إضافة إلى الشاشة الرئيسية».'));
      return;
    }
    var out = [], tight = norm(t).replace(/ /g, '');
    st.areas.forEach(function (a) { a.fams.forEach(function (f) {
      if (!f.p.length) return;
      if (!(f.tight.indexOf(tight) >= 0 || w.every(function (x) { return f.hay.indexOf(x) >= 0; }))) return;
      var hit = f.p.filter(function (p) { var s = norm(p.name + ' ' + p.phone + ' ' + p.phone2); return s.replace(/ /g, '').indexOf(tight) >= 0 || w.every(function (x) { return s.indexOf(x) >= 0; }); })[0];
      out.push([hit && norm(hit.name).indexOf(w.join(' ')) === 0 ? 0 : hit ? 1 : 2, f, hit]);
    }); });
    out.sort(function (a, b) { return a[0] - b[0]; });
    add(e, h('h2', {}, out.length ? 'لقينا ' + nFam(out.length) : 'مفيش حد بالاسم ده'));
    if (!out.length) add(e, h('div', { cls: 'sub' }, 'جرب تكتب جزء من الاسم أو آخر أرقام التليفون.'));
    out.slice(0, 40).forEach(function (o) { var r = famRow(o[1], true, o[2]); r.style.setProperty('--a', color(o[1].area)); add(e, r); });
    if (out.length > 40) add(e, h('div', { cls: 'empty' }, 'دي أول 40 أسرة. اكتب اسم أطول عشان تلاقيه أسرع.'));
  }
  /* ---------- الخريطة ---------- */
  function tabs(on) {
    return h('div', { cls: 'tabs' }, h('button', { type: 'button', 'aria-pressed': String(!on), on: { click: function () { if (on) back(); } } }, 'الأسر'),
      h('button', { type: 'button', 'aria-pressed': String(!!on), on: { click: function () { if (!on) go({ v: 'map' }); } } }, 'الخريطة'));
  }
  function bare(s) { return norm(s).replace(/(\d)([^\d ])/g, '$1 $2').replace(/([^\d ])(\d)/g, '$1 $2').replace(/^(حاره|شارع|عطفه) ?/, ''); }
  function live(s) { return s.fams.filter(function (f) { return f.p.length; }); }
  function place(A) { /* كل شارع في الشيت مكانه فين على الخريطة */
    var on = [], off = [];
    streets(A).forEach(function (s) {
      if (!live(s).length) return;
      var n = bare(s.street), c = self.MAP.streets.filter(function (e) { return e.a === A.id && [e.n].concat(e.al || []).some(function (x) { return bare(x) === n; }); });
      if (c.length > 1) { var t = c.filter(function (e) { return e.p && bare(s.parent).indexOf(bare(e.p)) >= 0; }); c = t.length ? t : c; }
      if (!n || !c.length) { off.push(s); return; }
      var o = on.filter(function (x) { return x.e === c[0]; })[0]; if (!o) on.push(o = { e: c[0], s: [] }); o.s.push(s);
    });
    return { on: on, off: off };
  }
  function houses(s) {
    var m = {}, l = []; live(s).forEach(function (f) { if (!m[f.house]) { m[f.house] = 1; l.push(f.house); } });
    return l.sort(function (a, b) { return num(a) - num(b) || a.localeCompare(b); });
  }
  function svg(t, a) { var e = document.createElementNS('http://www.w3.org/2000/svg', t); Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); for (var i = 2; i < arguments.length; i++) if (arguments[i]) e.appendChild(arguments[i]); return e; }
  function short(n) { if (!n) return '؟'; if (n.length < 6) return n; var m = n.match(/\d+/); return m ? m[0] : '•'; }
  var pen = document.createElement('canvas').getContext('2d');
  function wide(t, b) { pen.font = (b || 700) + ' 100px Alex, Tahoma, Arial, sans-serif'; return pen.measureText(ar(t)).width / 100; }
  function strip(o) { /* الشارع بنفس لونه: اسمه وجنبه أرقام البيوت */
    var e = o.e, w = e.r[2], ht = e.r[3], red = e.c === '#FF0000', all = [], n = e.n, big = 0, take = [], x = 0, y = 0;
    o.s.forEach(function (s) { houses(s).forEach(function (q) { q = short(q); if (all.indexOf(q) < 0) all.push(q); }); });
    function cw(q, b) { return b ? Math.max(6, wide(q, 800) * 8 + 3.6) + 0.8 : Math.max(6, wide(q, 800) * 6 + 2.2) + 0.8; }
    var nl = wide(n), fs = Math.min(7.4, ((e.v ? ht * 0.6 : w * 0.56) - 5) / nl), nw = nl * fs + 5, W = e.v ? w - 1 : w - nw - 3, H = e.v ? ht - nw - 1 : ht - 1;
    function fit(b, l) { var rh = b ? 12.6 : 8.4; x = 0; y = rh; return l.every(function (q) { var c = cw(q, b); if (c > W) return false; if (x + c > W) { x = 0; y += rh; } x += c; return y <= H; }); }
    if (fit(1, all)) { big = 1; take = all; }
    else if (fit(0, all)) take = all;
    else { for (var i = all.length - 1; i > 0; i--) { take = all.slice(0, i).concat('+' + (all.length - i)); if (fit(0, take)) break; } if (i <= 0) take = []; }
    if (!take.length) { take = [String(all.length)]; }
    return h('button', { type: 'button', cls: 'st' + (e.v ? ' v' : '') + (big ? ' big' : '') + (red ? ' red' : ''), 'aria-label': ar(streetName(n) + '، ' + nFam(o.n)), style: 'left:' + e.r[0] + 'px;top:' + e.r[1] + 'px;width:' + w + 'px;height:' + ht + 'px;background:' + e.c },
      h('span', { cls: 'nm', style: (e.v ? 'height:' : 'width:') + nw + 'px;font-size:' + fs + 'px' }, n), h('span', { cls: 'ns' }, take.map(function (q) { return h('i', {}, q); })));
  }
  VIEW.map = function (c) {
    var M = self.MAP, A = c.id && st.areas.filter(function (a) { return a.id === c.id; })[0];
    if (A && M.zones[A.id]) return areaMap(c, A, M);
    var g = svg('svg', { viewBox: '0 0 ' + M.w + ' ' + M.h, 'class': 'zones' }), rows = [];
    Object.keys(M.zones).forEach(function (id) {
      var z = M.zones[id], a = st.areas.filter(function (x) { return x.id === id; })[0], col = a ? color(id) : '#5E6B77', open = function () { if (a) go({ v: 'map', id: id }); else toast(st.boss ? 'المجموعة دي لسه بياناتها ما اتضافتش' : 'المجموعة دي مش عندك'); };
      var t = svg('text', { x: z.f[0], y: z.f[1] + 24, 'text-anchor': 'middle', 'font-size': 68, 'font-weight': 800, fill: a ? '#fff' : '#5E6B77' }); t.textContent = ar(id);
      var e = svg('g', { 'class': a ? 'zn' : 'zn no' }, svg('polygon', { points: z.p.join(' '), fill: col, 'fill-opacity': a ? 0.2 : 0.42, stroke: col, 'stroke-width': 5, 'stroke-linejoin': 'round' }), svg('circle', { cx: z.f[0], cy: z.f[1], r: 52, fill: a ? col : '#fff', stroke: a ? '#fff' : col, 'stroke-width': 5 }), t);
      e.addEventListener('click', open); g.appendChild(e);
      if (a) rows.push(h('button', { type: 'button', cls: 'row area', style: '--a:' + col, on: { click: open } }, plate(id), h('div', { cls: 't' }, h('b', {}, a.name), h('small', {}, nFam(a.fams.filter(function (f) { return f.p.length; }).length)))));
    });
    var no = Object.keys(M.zones).filter(function (id) { return !st.areas.some(function (a) { return a.id === id; }); });
    page('خريطة دار السلام', [tabs(1), h('div', { cls: 'sub', style: 'margin-bottom:.6rem' }, 'اضغط على المنطقة عشان تكبر.'), h('div', { cls: 'whole' }, h('img', { src: 'map.png', alt: 'خريطة دار السلام', width: M.w, height: M.h }), g),
      h('div', { style: 'height:1rem' }), rows, st.boss && no.length ? h('div', { cls: 'note' }, 'لسه ما اتضافتش: مجموعة ' + no.join(' و') + '. أول ما الشيت بتاعها يتضاف هتفتح هنا لوحدها.') : null]);
  };
  function areaMap(c, A, M) {
    var z = M.zones[A.id], P = place(A), pts = z.p, d = 'M0 0H' + M.w + 'V' + M.h + 'H0Z M' + pts.slice(0, 2).join(' ');
    for (var i = 2; i < pts.length; i += 2) d += 'L' + pts[i] + ' ' + pts[i + 1];
    var sheet = h('div', {}), stage = h('div', { cls: 'stage', style: 'width:' + M.w + 'px;height:' + M.h + 'px' }, h('img', { src: 'map.png', alt: '', width: M.w, height: M.h, draggable: 'false' }), svg('svg', { viewBox: '0 0 ' + M.w + ' ' + M.h, 'class': 'dim' }, svg('path', { d: d + 'Z', 'fill-rule': 'evenodd', fill: '#EEF2F5', 'fill-opacity': 0.72 })));
    P.on.forEach(function (o) {
      o.n = o.s.reduce(function (t, s) { return t + live(s).length; }, 0);
      var b = strip(o); if (c.sel === o.e.r.join()) b.classList.add('on');
      b.addEventListener('click', function () { if (moved) return; show(o, b); }); add(stage, b); o.b = b;
    });
    var zb = h('div', { cls: 'zoom' }, h('button', { type: 'button', 'aria-label': 'كبّر', on: { click: function () { zoom(1.5); } } }, '+'), h('button', { type: 'button', 'aria-label': 'صغّر', on: { click: function () { zoom(1 / 1.5); } } }, '−'));
    var box = h('div', { cls: 'mapbox' }, stage);
    page(A.name, [h('div', { cls: 'mhint' }, h('div', { cls: 'sub' }, 'الأرقام دي أرقام البيوت. حرّك الخريطة بصباعك، واضغط على الشارع عشان تفتحه.'), zb), box,
      P.off.length ? [h('h2', {}, 'شوارع مكانها مش واضح على الخريطة'), P.off.map(function (s) { return h('button', { type: 'button', cls: 'row', on: { click: function () { go({ v: 'street', id: A.id, k: s.k }); } } }, h('div', { cls: 't' }, h('b', {}, s.street ? streetName(s.street) : 'الشارع مش مكتوب'), s.parent && h('small', {}, 'متفرع من ' + s.parent), h('small', {}, nFam(live(s).length)))); })] : null, sheet], { area: A.id });
    var BW = box.clientWidth, BH = box.clientHeight, b = z.b, lo = Math.min(BW / b[2], BH / b[3]) * 0.96, hi = 7, moved = false, pt = {}, was = null;
    function put() {
      c.z = Math.max(lo, Math.min(hi, c.z));
      function lim(p, B, o, s, more) { var a = B - (o + s) * c.z - 10, e = -o * c.z + 10; if (a > e) a = e = (a + e) / 2; return Math.max(a - more, Math.min(e, p)); }
      c.px = lim(c.px, BW, b[0], b[2], 0); c.py = lim(c.py, BH, b[1], b[3], c.sel ? innerHeight * 0.55 : 0);
      stage.style.transform = 'translate(' + c.px + 'px,' + c.py + 'px) scale(' + c.z + ')';
    }
    function zoom(k, x, y) { if (x == null) { x = BW / 2; y = BH / 2; } var n = Math.max(lo, Math.min(hi, c.z * k)); k = n / c.z; c.px = x - (x - c.px) * k; c.py = y - (y - c.py) * k; c.z = n; put(); }
    c.busy = false; if (!c.z) { /* بنبدأ من أول شارع فيه ناس، وبحجم يتقري */
      c.z = Math.max(BW / b[2] * 0.97, 1.55); var f = P.on.filter(function (o) { return !o.e.v; }).sort(function (p, q) { return p.e.r[1] - q.e.r[1] || q.e.r[0] - p.e.r[0]; })[0];
      c.py = -((f ? f.e.r[1] : b[1]) - 14) * c.z; c.px = f ? BW / 2 - (f.e.r[0] + f.e.r[2] / 2) * c.z : -b[0] * c.z;
    }
    put();
    var sel = P.on.filter(function (o) { return o.e.r.join() === c.sel; })[0]; if (sel) show(sel, sel.b, true);
    function ids() { return Object.keys(pt); }
    function mid() { var k = ids(), r = box.getBoundingClientRect(), p = pt[k[0]], q = pt[k[1]] || p; return { x: (p.x + q.x) / 2 - r.left, y: (p.y + q.y) / 2 - r.top, d: Math.hypot(p.x - q.x, p.y - q.y) }; }
    box.addEventListener('pointerdown', function (e) { if (!ids().length) { moved = false; box.sx = e.clientX; box.sy = e.clientY; } pt[e.pointerId] = { x: e.clientX, y: e.clientY }; was = mid(); c.busy = true; });
    function mv(e) {
      if (!pt[e.pointerId]) return;
      if (!box.isConnected) { up(e); return; }
      pt[e.pointerId] = { x: e.clientX, y: e.clientY }; var n = mid();
      if (!moved && ids().length < 2 && Math.hypot(e.clientX - box.sx, e.clientY - box.sy) < 8) return;
      moved = true; c.px += n.x - was.x; c.py += n.y - was.y; if (was.d > 10 && n.d > 10) zoom(n.d / was.d, n.x, n.y); else put(); was = n;
    }
    function up(e) { if (!pt[e.pointerId]) return; delete pt[e.pointerId]; if (ids().length) was = mid(); else c.busy = false; if (!box.isConnected) off(); }
    function off() { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }
    if (areaMap.off) areaMap.off(); areaMap.off = off;
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    box.addEventListener('wheel', function (e) { e.preventDefault(); var r = box.getBoundingClientRect(); zoom(Math.pow(1.0015, -e.deltaY), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    function show(o, el, still) {
      P.on.forEach(function (x) { x.b.classList.remove('on'); }); el.classList.add('on'); c.sel = o.e.r.join(); sheet.textContent = '';
      add(sheet, h('div', { cls: 'pull' }, h('div', { cls: 'ph' }, h('b', {}, streetName(o.s[0].street)), btn('اقفل', '', function () { c.sel = ''; el.classList.remove('on'); sheet.textContent = ''; put(); })),
        o.s.map(function (s) {
          return h('div', {}, h('div', { cls: 'sub' }, [s.parent && 'متفرع من ' + s.parent, nFam(live(s).length)].filter(Boolean).join('، ')),
            h('div', { cls: 'nums' }, houses(s).map(function (n) { return h('button', { type: 'button', 'aria-label': ar(n ? 'منزل ' + n : 'رقم المنزل مش مكتوب'), on: { click: function () { go({ v: 'street', id: A.id, k: s.k, house: n }); } } }, plate(n)); })),
            btn('افتح الشارع كله', 'btn', function () { go({ v: 'street', id: A.id, k: s.k }); }));
        })));
      if (!still) { /* الشارع يفضل ظاهر فوق الورقة */
        var r = el.getBoundingClientRect(), t = sheet.firstChild.getBoundingClientRect().top; if (r.bottom > t - 8) { c.py -= r.bottom - t + 40; put(); }
      }
    }
  }
  VIEW.area = function (c) {
    var A = st.areas.filter(function (a) { return a.id === c.id; })[0]; if (!A) return page('المنطقة', []);
    page(A.name, [self.MAP.zones[A.id] && btn('شوفها على الخريطة', 'btn line', function () { go({ v: 'map', id: A.id }); }), h('h2', {}, 'اختار الشارع'), areaBody(A)], { area: A.id });
  };
  function areaBody(A) {
    return [streets(A).map(function (s) {
      var fs = s.fams.filter(function (f) { return f.p.length; }), v = fs.filter(function (f) { return f.last; }).length; if (!fs.length) return null;
      return h('button', { type: 'button', cls: 'row', on: { click: function () { go({ v: 'street', id: A.id, k: s.k }); } } }, h('div', { cls: 't' }, h('b', {}, streetName(s.street)), s.parent && h('small', {}, 'متفرع من ' + s.parent), h('small', {}, nFam(fs.length) + (v ? '، اتزار منهم ' + v : ''))));
    }), btn('ضيف أسرة في شارع جديد', 'btn line', function () { go({ v: 'newfam', id: A.id }); })];
  }
  VIEW.street = function (c) {
    var A = st.areas.filter(function (a) { return a.id === c.id; })[0], s = A && streets(A).filter(function (x) { return x.k === c.k; })[0];
    if (!s) return page('الشارع', h('div', { cls: 'empty' }, 'مفيش أسر في الشارع ده.'), { area: c.id });
    var m = {}, hs = [];
    s.fams.filter(function (f) { return f.p.length; }).forEach(function (f) { if (!m[f.house]) { m[f.house] = []; hs.push(f.house); } m[f.house].push(f); });
    hs.sort(function (a, b) { return num(a) - num(b) || a.localeCompare(b); });
    page(streetName(s.street), [s.parent && h('div', { cls: 'sub' }, 'متفرع من ' + s.parent), hs.map(function (n) {
      var fs = m[n].sort(function (a, b) { return (num(a.floor) % 99999) - (num(b.floor) % 99999); }), mk = fs.map(function (f) { return f.mark; }).filter(Boolean)[0];
      return h('section', { cls: 'house', 'data-n': n }, h('div', { cls: 'hd' }, plate(n), h('div', {}, h('b', {}, n ? 'منزل ' + n : 'رقم المنزل مش مكتوب'), mk && h('div', { cls: 'sub' }, mk))), fs.map(function (f) { return famRow(f); }));
    }), btn('ضيف أسرة في الشارع ده', 'btn line', function () { go({ v: 'newfam', id: A.id, street: s.street, parent: s.parent }); })], { area: A.id });
    if (c.house != null) { var H = c.house, t = [].filter.call(document.querySelectorAll('.house'), function (x) { return x.getAttribute('data-n') === H; })[0]; c.house = null; if (t) setTimeout(function () { scrollTo(0, t.getBoundingClientRect().top + scrollY - document.querySelector('.top').offsetHeight - 12); }, 0); }
  };
  VIEW.family = function (c) {
    var f = st.fams[c.fid]; if (!f || !f.p.length) return page('الأسرة', h('div', { cls: 'empty' }, 'الأسرة دي مبقتش موجودة.'));
    var vs = (st.vis[f.fid] || []).slice().sort(function (a, b) { return dkey(b.date) < dkey(a.date) ? -1 : 1; });
    function d(l, v, ltr) { return v ? h('div', {}, h('dt', {}, l), h('dd', {}, ltr ? h('span', { cls: 'ltr' }, v) : v)) : null; }
    page('أسرة ' + head(f).name, [
      h('div', { cls: 'card' }, h('div', { cls: 'adr' }, plate(f.house), h('div', {}, h('h3', {}, streetName(f.street)), h('div', { cls: 'who' }, flat(f) || 'الدور مش مكتوب'), visitTag(f))),
        h('dl', {}, d('علامة مميزة', f.mark), d('متفرع من', f.parent), d('تليفون البيت', f.land, 1), d('تاريخ الزواج', f.wed, 1), d('ملاحظات', f.fnote)),
        h('div', { cls: 'acts' }, f.land && h('a', { cls: 'call', href: 'tel:' + f.land }, 'اتصل بالبيت'), btn('عدّل العنوان', '', function () { go({ v: 'fam', fid: f.fid }); }))),
      !f.fresh && btn('سجّل زيارة', 'btn sun', function () { go({ v: 'visit', fid: f.fid }); }),
      h('h2', {}, nPer(f.p.length)),
      f.p.map(function (p) {
        var ph = [p.phone].concat(String(p.phone2).split('/')).map(function (x) { return west(x).replace(/\D/g, ''); }).filter(function (x) { return x.length > 5; });
        var wa = ph.filter(function (x) { return /^01\d{9}$/.test(x); })[0], ag = age(p.birth);
        return h('div', { cls: 'card' }, h('h3', {}, p.name), h('div', { cls: 'who' }, [p.role, ag].filter(Boolean).join('، ')), p.stage ? h('span', { cls: 'tag stage' }, p.stage) : h('button', { type: 'button', cls: 'tag no', on: { click: function () { go({ v: 'fix', pid: p.pid, fid: f.fid }); } } }, 'محتاج استكمال: ' + p.miss.join('، ')), p.wait && h('span', { cls: 'tag' }, p.wait),
          h('dl', {}, ph.map(function (x) { return d('التليفون', x, 1); }), d('تاريخ الميلاد', p.birth, 1), d('الشغل', p.job), d('المؤهل', p.qual), d('أب الاعتراف', p.father), d('ملاحظات', p.pnote)),
          h('div', { cls: 'acts' }, ph[0] && h('a', { cls: 'call', href: 'tel:' + ph[0] }, 'اتصل'), wa && h('a', { href: 'https://wa.me/2' + wa, target: '_blank', rel: 'noopener' }, 'واتساب'), btn('عدّل', '', function () { go({ v: 'per', fid: f.fid, pid: p.pid }); })));
      }),
      btn('ضيف فرد للأسرة', 'btn line', function () { go({ v: 'per', fid: f.fid }); }),
      vs.length ? [h('h2', {}, 'الزيارات اللي فاتت'), vs.slice(0, 12).map(function (v) { return h('div', { cls: 'note' }, h('b', {}, h('span', { cls: 'ltr' }, v.date)), v.by && h('div', { cls: 'sub' }, 'مع ' + v.by), v.note && h('div', {}, v.note)); })] : null
    ], { area: f.area });
  };

  /* ---------- النماذج ---------- */
  var uid = 0;
  function field(o, k, label, x) {
    x = x || {}; var id = 'f' + (++uid), hint = h('div', { cls: 'hint' });
    var i = x.area ? h('textarea', { cls: 'box', id: id, rows: 3 }) : h('input', { cls: 'box', id: id, inputmode: x.mode, dir: x.mode === 'tel' ? 'ltr' : null, style: x.mode === 'tel' ? 'text-align:right' : null, list: x.list, autocomplete: 'off' });
    i.value = ar(o[k] || '');
    function chk() { hint.textContent = x.check ? ar(x.check(i.value)) : ''; }
    i.addEventListener('input', function () { arabize(i); o[k] = west(i.value); dirty = true; chk(); }); chk();
    return h('div', { cls: 'f' }, h('label', { for: id }, label), i, x.list && h('datalist', { id: x.list }, x.opts.map(function (v) { return h('option', { value: v }); })), hint);
  }
  function chips(o, k, label, list, free) {
    var w = h('div', { cls: 'chips', role: 'group', 'aria-label': label }), ex = h('div', { style: 'margin-top:.5rem' });
    function dr() {
      w.textContent = ''; ex.textContent = '';
      list.forEach(function (v) { add(w, h('button', { type: 'button', cls: 'chip', 'aria-pressed': String(o[k] === v), on: { click: function () { o[k] = v; dirty = true; dr(); } } }, v)); });
      if (free) {
        var oth = o['_' + k] || (o[k] && list.indexOf(o[k]) < 0);
        add(w, h('button', { type: 'button', cls: 'chip', 'aria-pressed': String(!!oth && list.indexOf(o[k]) < 0), on: { click: function () { o['_' + k] = 1; if (list.indexOf(o[k]) >= 0) o[k] = ''; dirty = true; dr(); ex.querySelector('input').focus(); } } }, 'غير كده'));
        if (oth && list.indexOf(o[k]) < 0) { var i = h('input', { cls: 'box', 'aria-label': label, placeholder: 'اكتبها هنا', val: o[k] }); i.value = o[k]; i.addEventListener('input', function () { o[k] = i.value; dirty = true; }); add(ex, i); }
      }
    }
    dr(); return h('div', { cls: 'f' }, h('div', { cls: 'lb' }, label), w, ex);
  }
  function datef(o, k, label) {
    var v = String(o[k] || ''), m = v.match(/^(?:(?:(\d\d)\/)?(\d\d)\/)?(\d{4})$/), Y = new Date().getFullYear();
    var ok = !v || (m && +m[3] >= 1915 && +m[3] <= Y);
    function sel(name, from, to, val, rev) {
      var s = h('select', { cls: 'box', 'aria-label': label + '، ' + name }, h('option', { value: '' }, name)); var a = [];
      for (var i = from; i <= to; i++) a.push(i); if (rev) a.reverse();
      a.forEach(function (n) { s.appendChild(h('option', { value: String(n) }, String(n))); }); s.value = val ? String(+val) : ''; s.addEventListener('change', upd); return s;
    }
    var hint = h('div', { cls: 'hint' }, ok ? '' : 'المكتوب دلوقتي «' + v + '» وفيه غلطة. اختار التاريخ الصح لو تعرفه.');
    function upd() {
      dirty = true; hint.textContent = '';
      if (!y.value) { o[k] = d.value || mo.value ? null : ''; if (o[k] === null) hint.textContent = 'اختار السنة كمان.'; return; }
      if (d.value && !mo.value) { o[k] = null; hint.textContent = 'اختار الشهر كمان.'; return; }
      if (d.value && new Date(+y.value, mo.value - 1, +d.value).getDate() !== +d.value) { o[k] = null; hint.textContent = ar('الشهر ده مفيهوش يوم ' + d.value + '.'); return; }
      o[k] = (d.value ? two(+d.value) + '/' : '') + (mo.value ? two(+mo.value) + '/' : '') + y.value;
    }
    var d = sel('اليوم', 1, 31, ok && m && m[1]), mo = sel('الشهر', 1, 12, ok && m && m[2]), y = sel('السنة', 1915, Y, ok && m && m[3], true);
    return h('div', { cls: 'f' }, h('div', { cls: 'lb' }, label), h('div', { cls: 'three' }, d, mo, y), hint);
  }
  function tel(v) {
    v = west(v).replace(/\D/g, ''); if (!v) return '';
    if (/^01[0125]\d{8}$/.test(v) || /^02\d{8}$/.test(v)) return '';
    if (/^01/.test(v)) return v.length < 11 ? 'الرقم ناقص ' + count(11 - v.length, 'رقم', 'رقمين', 'أرقام', 'رقم') : v.length > 11 ? 'الرقم زايد ' + count(v.length - 11, 'رقم', 'رقمين', 'أرقام', 'رقم') : 'راجع أول 3 أرقام';
    return 'الموبايل بيبدأ بـ 01، والأرضي بيبدأ بـ 02';
  }
  function bar(t, fn) { var b = btn(t, 'btn', async function () { if (b.disabled) return; b.disabled = true; try { await fn(); } finally { b.disabled = false; } }); add(app, h('div', { cls: 'save' }, b)); }
  function clean(o, keys) { var r = {}; keys.forEach(function (k) { var v = o[k]; if (v == null) return; v = String(v).replace(/\s+/g, ' ').trim(); v = west(v); if (k === 'phone' || k === 'land') v = v.replace(/[^\d]/g, '') || (v && v); r[k] = v; }); return r; }
  function diff(o, was, keys) { var c = clean(o, keys), r = {}; Object.keys(c).forEach(function (k) { if (c[k] !== (was[k] || '')) r[k] = c[k]; }); return r; }
  function halfDate(o) { return o.birth === null || o.wed === null; }
  function done() { dirty = false; back(); }

  function perFields(o) {
    return [field(o, 'name', 'الاسم'), chips(o, 'role', 'صفته في الأسرة', ['زوج', 'زوجة', 'ابن', 'ابنة', 'أرمل', 'أرملة'], true),
      field(o, 'phone', 'الموبايل', { mode: 'tel', check: tel }), datef(o, 'birth', 'تاريخ الميلاد'),
      field(o, 'father', 'أب الاعتراف', { list: 'dl', opts: fatherList }), field(o, 'job', 'الشغل'), field(o, 'qual', 'المؤهل أو المرحلة الدراسية'),
      field(o, 'phone2', 'تليفون تاني', { mode: 'tel' }), field(o, 'pnote', 'ملاحظات', { area: 1 })];
  }
  VIEW.per = function (c) {
    var f = st.fams[c.fid], was = c.pid && f && f.p.filter(function (p) { return p.pid === c.pid; })[0];
    if (!f || (c.pid && !was)) return page('الفرد', h('div', { cls: 'empty' }, 'الاسم ده مبقاش موجود.'));
    var o = was ? Object.assign({}, was) : {};
    page(was ? 'تعديل ' + was.name : 'فرد جديد', [perFields(o), was && btn('شيل الاسم ده من الأسرة', 'btn red', function () {
      if (f.p.length < 2) { alertBox('ده آخر اسم في الأسرة. لو الأسرة نقلت، افتح «عدّل العنوان» واختار «عزلوا».'); return; }
      ask('تشيل ' + was.name + '؟', st.boss ? 'الاسم هيتنقل لتاب المحذوفين في الشيت.' : 'الاسم هيتشال لما المسؤول يوافق.', 'أيوه، شيله', async function () { if (await save({ t: 'del', pid: was.pid, fid: f.fid }, 'الاسم اتشال')) done(); }, 'لأ، سيبه', true);
    })], { area: f.area });
    bar('احفظ', async function () {
      if (!String(o.name || '').trim()) { alertBox('اكتب الاسم الأول.'); return; }
      if (halfDate(o)) { alertBox('كمّل تاريخ الميلاد، أو سيب التلات خانات فاضيين.'); return; }
      if (was) { var ch = diff(o, was, C.PER); if (!Object.keys(ch).length || await save({ t: 'per', pid: was.pid, fid: f.fid, ch: ch }, 'اتحفظ')) done(); }
      else if (await save({ t: 'add', fid: f.fid, pid: f.fid + '-' + rnd(), v: clean(o, C.PER) }, 'الاسم اتضاف')) done();
    });
  };
  function adrFields(o, full) {
    return [full && [field(o, 'street', 'اسم الشارع'), field(o, 'parent', 'متفرع من')], field(o, 'house', 'رقم المنزل'), field(o, 'floor', 'الدور'), field(o, 'apt', 'الشقة'), field(o, 'mark', 'علامة مميزة (جنب إيه؟)'), field(o, 'land', 'تليفون البيت الأرضي', { mode: 'tel', check: tel })];
  }
  VIEW.fam = function (c) {
    var was = st.fams[c.fid], o = Object.assign({}, was);
    page('العنوان والملاحظات', [chips(o, 'status', 'الأسرة دلوقتي', ['ساكنين', 'عزلوا', 'مسافرين']), field(o, 'fnote', 'ملاحظات', { area: 1 }), adrFields(o, true), datef(o, 'wed', 'تاريخ الزواج')], { area: was.area });
    bar('احفظ', async function () {
      if (halfDate(o)) { alertBox('كمّل تاريخ الزواج، أو سيب التلات خانات فاضيين.'); return; }
      if (!String(o.street || '').trim()) { alertBox('اكتب اسم الشارع.'); return; }
      var ch = diff(o, was, C.FAM); if (!Object.keys(ch).length || await save({ t: 'fam', fid: was.fid, ch: ch }, 'اتحفظ')) done();
    });
  };
  VIEW.newfam = function (c) {
    var o = { street: c.street || '', parent: c.parent || '', status: 'ساكنين', role: 'زوج' };
    page('أسرة جديدة', [c.street && h('div', { cls: 'sub', style: 'margin-bottom:1rem' }, streetName(c.street)), adrFields(o, !c.street), h('h2', {}, 'أول فرد في الأسرة'),
      field(o, 'name', 'الاسم'), chips(o, 'role', 'صفته في الأسرة', ['زوج', 'زوجة', 'ابن', 'ابنة', 'أرمل', 'أرملة'], true), field(o, 'phone', 'الموبايل', { mode: 'tel', check: tel }), h('div', { cls: 'sub' }, 'باقي الأسرة تضيفهم بعد الحفظ.')], { area: c.id });
    bar('احفظ الأسرة', async function () {
      if (!String(o.street).trim()) { alertBox('اكتب اسم الشارع.'); return; }
      if (!String(o.name || '').trim()) { alertBox('اكتب اسم أول فرد في الأسرة.'); return; }
      var fid = c.id + '-' + rnd();
      if (await save({ t: 'newfam', area: c.id, fid: fid, pid: fid + '-01', v: clean(o, C.FAM.concat(C.PER)) }, 'الأسرة اتضافت')) { dirty = false; stack[stack.length - 1] = { v: 'family', fid: fid }; draw(); scrollTo(0, 0); }
    });
  };
  VIEW.visit = function (c) {
    var f = st.fams[c.fid], t = new Date(), y = new Date(t - 864e5), o = { d: 'النهارده', note: '' }, box = h('div', { cls: 'f' }), inp = h('input', { cls: 'box', type: 'date', 'aria-label': 'تاريخ الزيارة', max: t.getFullYear() + '-' + two(t.getMonth() + 1) + '-' + two(t.getDate()) });
    var ch = chips(o, 'd', 'الزيارة كانت امتى؟', ['النهارده', 'امبارح', 'يوم تاني']);
    ch.addEventListener('click', function () { box.textContent = ''; if (o.d === 'يوم تاني') add(box, inp); });
    page('زيارة أسرة ' + head(f).name, [ch, box, field(o, 'note', 'حابب تكتب حاجة عن الزيارة؟', { area: 1 }), h('div', { cls: 'sub' }, 'هتتسجل باسم ' + st.me)], { area: f.area });
    bar('سجّل الزيارة', async function () {
      var d = o.d === 'النهارده' ? dstr(t) : o.d === 'امبارح' ? dstr(y) : inp.value && inp.value.split('-').reverse().join('/');
      if (!d) { alertBox('اختار يوم الزيارة.'); return; }
      if (dkey(d) > dkey(dstr(t))) { alertBox('اليوم ده لسه مجاش. اختار يوم فات.'); return; }
      if (await save({ t: 'visit', fid: f.fid, vid: 'v' + rnd(), date: d, note: o.note.trim() }, 'الزيارة اتسجلت')) done();
    });
  };
  VIEW.set = function () {
    var k = localGet('k') || '1';
    var w = h('div', { cls: 'chips' });
    [['1', 'عادي'], ['1.18', 'كبير'], ['1.38', 'كبير جدًا']].forEach(function (z) { add(w, h('button', { type: 'button', cls: 'chip', 'aria-pressed': String(k === z[0]), on: { click: function () { localSet('k', z[0]); size(); draw(); } } }, z[1])); });
    page('الإعدادات', [h('div', { cls: 'f' }, h('div', { cls: 'lb' }, 'حجم الكلام'), w), h('div', { cls: 'note' }, h('b', {}, st.me || '؟'), h('div', { cls: 'sub' }, st.boss ? 'مسؤول' : 'خادم')),
      h('div', { cls: 'note' }, h('b', {}, 'آخر تحديث من الشيت'), h('div', {}, st.at ? new Date(st.at).toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' }) : 'لسه'), btn('حدّث دلوقتي', 'btn line', function () { sync().then(function () { toast(st.err ? 'مفيش نت دلوقتي' : 'اتحدّث'); }); })),
      st.bad.length ? [h('h2', {}, 'تعديلات متسجلتش'), st.bad.map(function (b) { var p = b.op || {}, v = p.ch || p.v || {}; return h('div', { cls: 'note' }, h('b', {}, b.msg), h('div', { cls: 'sub' }, [v.name, v.phone, p.date, p.note, v.fnote].filter(Boolean).join('، ') || 'كود ' + (p.pid || p.fid))); }), btn('شفتهم، امسحهم', 'btn line', function () { S.set('bad', []); st.bad = []; draw(); })] : null]);
  };

  /* ---------- التقارير والاستكمال ---------- */
  function everyone() { var o = []; st.areas.forEach(function (a) { a.fams.forEach(function (f) { f.p.forEach(function (p) { o.push({ p: p, f: f, a: a }); }); }); }); return o; }
  function multi(label, list, sel, cb) {
    var w = h('div', { cls: 'chips', role: 'group', 'aria-label': label });
    list.forEach(function (x) { add(w, h('button', { type: 'button', cls: 'chip', 'aria-pressed': String(sel.indexOf(x[0]) >= 0), on: { click: function (e) { var i = sel.indexOf(x[0]); if (i < 0) sel.push(x[0]); else sel.splice(i, 1); e.currentTarget.setAttribute('aria-pressed', String(i < 0)); cb(); } } }, x[1])); });
    return h('div', { cls: 'f' }, h('div', { cls: 'lb' }, label), w);
  }
  function pick(label, o, k, list, cb) {
    var id = 'f' + (++uid), i = h('select', { cls: 'box', id: id }, list.map(function (x) { return h('option', { value: x[0] }, x[1]); })); i.value = o[k]; i.addEventListener('change', function () { o[k] = i.value; cb(); });
    return h('div', { cls: 'f' }, h('label', { for: id }, label), i);
  }
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var R = null; function blank() { return { stages: [], sex: 'الكل', areas: [], street: '', father: '', month: '', from: '', to: '', live: 'الكل', cols: ['stage', 'age', 'birth', 'phone', 'addr'] }; }
  function ageN(b) { var m = String(b).match(/^(?:(?:(\d\d)\/)?(\d\d)\/)?(\d{4})$/); if (!m) return null; var n = new Date(), y = n.getFullYear() - m[3]; if (m[2] && (n.getMonth() + 1 < +m[2] || (n.getMonth() + 1 === +m[2] && m[1] && n.getDate() < +m[1]))) y--; return y < 0 || y > 115 ? null : y; }
  function match(x, skip) {
    var p = x.p, f = x.f, a;
    if (skip !== 'stages' && R.stages.length && R.stages.indexOf(p.stage) < 0) return false;
    if (R.sex !== 'الكل' && p.sex !== (R.sex === 'ذكور' ? 'ذكر' : 'أنثى')) return false;
    if (R.areas.length && R.areas.indexOf(x.a.id) < 0) return false;
    if (R.street && f.street + '|' + f.parent !== R.street) return false;
    if (R.father && p.father !== R.father) return false;
    if (R.month) { var m = String(p.birth).match(/(?:^|\/)(\d\d)\/\d{4}$/); if (!m || +m[1] !== +R.month) return false; }
    if (R.from !== '' || R.to !== '') { a = ageN(p.birth); if (a === null || (R.from !== '' && a < +R.from) || (R.to !== '' && a > +R.to)) return false; }
    if (R.live === 'الساكنين بس' && f.status && f.status !== 'ساكنين') return false;
    return true;
  }
  VIEW.rep = function () {
    R = R || blank(); var all = everyone(), box = h('div'), b, more = h('details', { cls: 'more' }, h('summary', {}, 'اختيارات تانية'));
    if (R.father || R.month || R.from || R.to || R.live !== 'الكل') more.open = true;
    function live() { dirty = false; var n = all.filter(function (x) { return match(x); }).length; if (b) b.textContent = ar(n ? 'اعرض ' + count(n, 'اسم واحد', 'اسمين', 'أسماء', 'اسم') : 'مفيش أسماء بالاختيارات دي'); }
    function part() {
      box.textContent = '';
      var only = R.areas.length === 1 ? R.areas[0] : st.areas.length === 1 ? st.areas[0].id : '', A = st.areas.filter(function (a) { return a.id === only; })[0];
      if (!A) R.street = ''; else { var ss = streets(A).filter(function (s) { return s.fams.some(function (f) { return f.p.length; }); }); if (!ss.some(function (s) { return s.k === R.street; })) R.street = ''; add(box, pick('الشارع', R, 'street', [['', 'كل الشوارع']].concat(ss.map(function (s) { return [s.k, streetName(s.street) + (s.parent ? ' (من ' + s.parent + ')' : '')]; })), live)); }
      live();
    }
    var cnt = {}; all.forEach(function (x) { if (match(x, 'stages')) cnt[x.p.stage] = (cnt[x.p.stage] || 0) + 1; });
    var sex = chips(R, 'sex', 'النوع', ['الكل', 'ذكور', 'إناث']), lv = chips(R, 'live', 'السكن', ['الكل', 'الساكنين بس']);
    sex.addEventListener('click', live); lv.addEventListener('click', live);
    add(more, [pick('شهر الميلاد', R, 'month', [['', 'كل الشهور']].concat(MONTHS.map(function (m, i) { return [String(i + 1), m]; })), live), pick('أب الاعتراف', R, 'father', [['', 'الكل']].concat(fatherList.map(function (x) { return [x, x]; })), live),
      h('div', { cls: 'two' }, field(R, 'from', 'السن من', { mode: 'numeric' }), field(R, 'to', 'لحد سن', { mode: 'numeric' })), lv]);
    more.addEventListener('input', live);
    function gs(t, a, z) { return multi(t, C.STAGES.slice(a, z).map(function (s) { return [s, s + ' (' + (cnt[s] || 0) + ')']; }), R.stages, live); }
    page('التقارير', [h('p', { cls: 'sub', style: 'margin-bottom:1rem' }, 'اختار اللي عاوزه. اللي تسيبه من غير اختيار بيجيب الكل.'), gs('حضانة وابتدائي', 0, 4), gs('إعدادي', 4, 7), gs('ثانوي', 7, 10), gs('شباب وخريجين', 10, 12), gs('الاجتماعات', 12, 15), gs('الأرامل', 15, 17), sex,
      st.areas.length > 1 && multi('المنطقة', st.areas.map(function (a) { return [a.id, a.name]; }), R.areas, part), box, more, btn('امسح الاختيارات', 'btn line', function () { R = blank(); draw(); scrollTo(0, 0); })]);
    bar('', function () { if (all.some(function (x) { return match(x); })) go({ v: 'list' }); }); b = document.querySelector('.save .btn'); part();
  };
  var COLS = { stage: ['المرحلة', 18, function (x) { return x.p.stage || 'محتاج استكمال'; }], role: ['الصفة', 12, function (x) { return x.p.role; }], age: ['السن', 8, function (x) { var a = ageN(x.p.birth); return a === null ? '' : String(a); }], birth: ['تاريخ الميلاد', 14, function (x) { return x.p.birth; }], phone: ['التليفون', 16, function (x) { return x.p.phone || x.f.land; }],
    addr: ['العنوان', 42, function (x) { return [streetName(x.f.street), x.f.house && 'منزل ' + x.f.house, flat(x.f)].filter(Boolean).join('، '); }], area: ['المنطقة', 20, function (x) { return x.a.name; }], father: ['أب الاعتراف', 20, function (x) { return x.p.father; }], job: ['الشغل', 20, function (x) { return x.p.job; }], qual: ['المؤهل', 20, function (x) { return x.p.qual; }], wed: ['تاريخ الزواج', 14, function (x) { return /^(زوج|زوجة)$/.test(x.p.role) ? x.f.wed : ''; }], last: ['آخر زيارة', 14, function (x) { return x.f.last; }] };
  function repTitle() {
    var t = R.stages.length ? (R.stages.length > 3 ? R.stages.length + ' مراحل' : C.STAGES.filter(function (s) { return R.stages.indexOf(s) >= 0; }).join('، ')) : 'كل المراحل', e = [];
    if (R.sex !== 'الكل') e.push(R.sex); if (R.areas.length && R.areas.length < st.areas.length) e.push(R.areas.map(areaName).join(' و')); if (R.street) e.push(streetName(R.street.split('|')[0]));
    if (R.father) e.push(R.father); if (R.month) e.push('مواليد ' + MONTHS[R.month - 1]); if (R.from !== '' || R.to !== '') e.push('السن' + (R.from !== '' ? ' من ' + R.from : '') + (R.to !== '' ? ' لحد ' + R.to : '')); if (R.live !== 'الكل') e.push(R.live);
    return [t].concat(e).join(' - ');
  }
  VIEW.list = function (c) {
    R = R || blank(); var l = everyone().filter(function (x) { return match(x); }).sort(function (a, b) { return norm(a.p.name).localeCompare(norm(b.p.name), 'ar'); }), t = repTitle();
    var m = l.filter(function (x) { return x.p.sex === 'ذكر'; }).length, w = l.filter(function (x) { return x.p.sex === 'أنثى'; }).length, u = l.length - m - w, top = c.top || 60;
    function ks() { return Object.keys(COLS).filter(function (k) { return R.cols.indexOf(k) >= 0; }); }
    function file() {
      var k = ks(), d = new Date(), nm = ('تقرير ' + t).replace(/[^\u0621-\u064a\w -]+/g, ' ').replace(/ +/g, ' ').slice(0, 70).trim() + ' ' + d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + '.xlsx';
      var blob = self.makeXlsx('الافتقاد العام - ' + t + ' (' + l.length + ')', ['م', 'الاسم'].concat(k.map(function (x) { return COLS[x][0]; })), l.map(function (x, i) { return [String(i + 1), x.p.name].concat(k.map(function (q) { return COLS[q][2](x); })); }), [6, 32].concat(k.map(function (x) { return COLS[x][1]; })));
      return new File([blob], nm, { type: blob.type });
    }
    function save1() { var f = file(), a = h('a', { href: URL.createObjectURL(f), download: f.name }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 6e4); toast('الملف بينزل على الموبايل'); }
    var can = false; try { can = !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })] })); } catch (e) {}
    function print1() {
      var k = ks(), o = document.getElementById('print'); if (o) o.remove();
      o = h('div', { id: 'print' }, h('h1', {}, 'الافتقاد العام'), h('p', {}, t + ' - العدد ' + l.length + ' - ' + dstr(new Date())), h('table', {}, h('thead', {}, h('tr', {}, ['م', 'الاسم'].concat(k.map(function (x) { return COLS[x][0]; })).map(function (x) { return h('th', {}, x); }))),
        h('tbody', {}, l.map(function (x, i) { return h('tr', {}, h('td', {}, String(i + 1)), h('td', {}, x.p.name), k.map(function (q) { return h('td', {}, /birth|phone|wed|last/.test(q) ? h('span', { cls: 'ltr' }, COLS[q][2](x)) : COLS[q][2](x)); })); }))));
      document.body.appendChild(o); self.print();
    }
    page('التقرير', [h('div', { cls: 'card' }, h('h3', {}, t), h('div', { cls: 'who' }, [count(l.length, 'اسم واحد', 'اسمين', 'أسماء', 'اسم'), m && 'ذكور ' + m, w && 'إناث ' + w, u && 'من غير صفة ' + u].filter(Boolean).join('، ')),
      h('div', { cls: 'acts' }, btn('نزّل Excel', 'call', save1), btn('PDF أو طباعة', '', print1), can && btn('ابعت الملف', '', function () { navigator.share({ files: [file()], title: t }).catch(function () {}); })),
      h('details', { cls: 'more' }, h('summary', {}, 'الخانات اللي تظهر في الملف'), multi('', Object.keys(COLS).map(function (k) { return [k, COLS[k][0]]; }), R.cols, function () {}))),
      l.slice(0, top).map(function (x) {
        var a = age(x.p.birth), r = h('button', { type: 'button', cls: 'row', on: { click: function () { go({ v: 'family', fid: x.f.fid }); } } }, h('div', { cls: 't' }, h('b', {}, x.p.name), h('small', {}, [x.p.stage || 'محتاج استكمال', a].filter(Boolean).join('، ')), x.p.phone && h('small', {}, h('span', { cls: 'ltr' }, x.p.phone)), h('small', {}, COLS.addr[2](x)))); return r;
      }), l.length > top && btn('اعرض كمان (' + (l.length - top) + ')', 'btn line', function () { c.top = top + 100; var y = scrollY; draw(); scrollTo(0, y); })]);
  };
  function missing(k, area) { return everyone().filter(function (x) { return (k ? x.p.miss.indexOf(k) >= 0 : x.p.miss.length) && (!area || x.a.id === area); }); }
  VIEW.miss = function (c) {
    var kinds = ['الصفة', 'تاريخ الزواج', 'تاريخ الميلاد']; c.k = c.k || kinds.filter(function (k) { return missing(k).length; })[0]; c.a = c.a || '';
    var l = missing(c.k, c.a), top = c.top || 60;
    function tabs(list, key) { return h('div', { cls: 'chips', style: 'margin-bottom:1rem' }, list.map(function (x) { return h('button', { type: 'button', cls: 'chip', 'aria-pressed': String(c[key] === x[0]), on: { click: function () { c[key] = x[0]; c.top = 0; draw(); } } }, x[1]); })); }
    page('محتاج استكمال', [h('div', { cls: 'lb' }, 'إيه اللي ناقص؟'), tabs(kinds.map(function (k) { return [k, k + ' (' + missing(k, c.a).length + ')']; }), 'k'), st.areas.length > 1 && tabs([['', 'كل المناطق']].concat(st.areas.map(function (a) { return [a.id, a.name]; })), 'a'),
      l.length ? l.slice(0, top).map(function (x) { return h('button', { type: 'button', cls: 'row', style: '--a:' + color(x.a.id), on: { click: function () { go({ v: 'fix', pid: x.p.pid, fid: x.f.fid, k: c.k, a: c.a }); } } }, plate(x.f.house), h('div', { cls: 't' }, h('b', {}, x.p.name), h('small', {}, [x.p.role, 'أسرة ' + head(x.f).name].filter(Boolean).join('، ')), h('small', {}, streetName(x.f.street)), h('span', { cls: 'tag' }, 'ناقص: ' + x.p.miss.join('، ')))); }) : h('div', { cls: 'empty' }, 'مفيش حاجة ناقصة هنا.'),
      l.length > top && btn('اعرض كمان (' + (l.length - top) + ')', 'btn line', function () { c.top = top + 100; var y = scrollY; draw(); scrollTo(0, y); })]);
  };
  VIEW.fix = function (c) {
    var f = st.fams[c.fid], p = f && f.p.filter(function (x) { return x.pid === c.pid; })[0]; if (!p) return page('استكمال', h('div', { cls: 'empty' }, 'الاسم ده مبقاش موجود.'));
    var o = Object.assign({}, p), w = { wed: f.wed }, wb = h('div'), couple, ss;
    function nxt(skip) { var l = missing(c.k, c.a), i = l.map(function (x) { return x.p.pid; }).indexOf(p.pid); return l.slice(i + 1).concat(l.slice(0, Math.max(i, 0))).filter(function (x) { return x.p.pid !== p.pid && !(c.seen || []).some(function (s) { return s === x.p.pid; }); })[0]; }
    function wed() { couple = /^(زوج|زوجة)$/.test(o.role); if (couple && !wb.firstChild) add(wb, datef(w, 'wed', 'تاريخ الزواج')); if (!couple) { wb.textContent = ''; w.wed = f.wed; } }
    ss = chips(o, 'role', 'صفته في الأسرة', ['زوج', 'زوجة', 'ابن', 'ابنة', 'أرمل', 'أرملة'], true); ss.addEventListener('click', wed); wed();
    function step() { dirty = false; var n = c.k && nxt(); if (n) { stack[stack.length - 1] = { v: 'fix', pid: n.p.pid, fid: n.f.fid, k: c.k, a: c.a, seen: (c.seen || []).concat(p.pid) }; draw(); scrollTo(0, 0); } else back(); }
    page(p.name, [h('div', { cls: 'note' }, h('b', {}, 'أسرة ' + head(f).name), h('div', { cls: 'sub' }, COLS.addr[2]({ f: f })), h('div', { cls: 'sub' }, 'معاه في الأسرة: ' + (f.p.filter(function (x) { return x !== p; }).map(function (x) { return x.name + (x.role ? ' (' + x.role + ')' : ''); }).join('، ') || 'لوحده')), p.phone && h('a', { cls: 'btn line', href: 'tel:' + p.phone }, 'اتصل واسأله')),
      ss, datef(o, 'birth', 'تاريخ الميلاد'), wb, /^زوجة ./.test(p.role) && p.miss.indexOf('تاريخ الزواج') >= 0 && h('div', { cls: 'hint' }, 'تاريخ الزواج هنا بتاع الأب والأم. ضيف الابن وزوجته كأسرة لوحدهم عشان يبقى ليهم تاريخ.'), c.k && btn('عدّيه، هات اللي بعده', 'btn line', step)], { area: f.area });
    bar(c.k ? 'احفظ وهات اللي بعده' : 'احفظ', async function () {
      if (o.birth === null || w.wed === null) { alertBox('كمّل التاريخ، أو سيب التلات خانات فاضيين.'); return; }
      var a = diff(o, p, ['role', 'birth']), z = couple ? diff(w, f, ['wed']) : {};
      if (Object.keys(a).length && !await save({ t: 'per', pid: p.pid, fid: f.fid, ch: a }, 'اتحفظ')) return;
      if (Object.keys(z).length && !await save({ t: 'fam', fid: f.fid, ch: z }, 'اتحفظ')) return;
      step();
    });
  };

  /* ---------- الموافقات والخدام ---------- */
  function groups() { /* تعديلات نفس الخادم على نفس الأسرة مع بعض */
    var m = {}, o = []; if (!st.boss) return o;
    st.reqs.forEach(function (r) { var k = r.by + '|' + r.fid; if (!m[k]) { m[k] = { by: r.by, fid: r.fid, fam: r.fam, area: r.area, l: [] }; o.push(m[k]); } m[k].l.push(r); });
    return o;
  }
  function areaName(id) { var a = st.areas.filter(function (x) { return x.id === id; })[0]; return a ? a.name : id; }
  function what(r) {
    var o = r.op, f = st.fams[o.fid], p = f && f.p.filter(function (x) { return x.pid === o.pid; })[0], v = o.ch || o.v || {}, old = o.t === 'per' ? p : o.t === 'fam' ? f : null;
    var t = { per: 'تعديل ' + (p ? p.name : 'فرد'), fam: 'تعديل بيانات الأسرة', add: 'إضافة فرد جديد', newfam: 'أسرة جديدة', del: 'حذف ' + (p ? p.name : 'فرد') }[o.t];
    return h('div', { style: 'margin-top:.7rem' }, h('b', {}, t), h('dl', {}, Object.keys(LBL).filter(function (k) { return k in v && (v[k] || (old && old[k])); }).map(function (k) {
      return h('div', {}, h('dt', {}, LBL[k]), h('dd', {}, old && old[k] && h('div', { cls: 'was' }, 'كان: ' + old[k]), old && old[k] ? 'بقى: ' + (v[k] || 'فاضي') : v[k])); })));
  }
  VIEW.reqs = function () {
    var g = groups();
    async function send(x, yes, why) { for (var i = 0; i < x.l.length; i++) await save({ t: 'review', rid: x.l[i].id, yes: yes, why: why || '' }, yes ? 'اتوافق عليه' : 'اترفض'); draw(); if (!groups().length) back(); }
    page('محتاجة موافقتك', g.length ? g.map(function (x) {
      return h('div', { cls: 'card' }, h('h3', {}, 'أسرة ' + (x.fam || '؟')), h('div', { cls: 'who' }, areaName(x.area) + '، من ' + x.by), h('div', { cls: 'sub' }, h('span', { cls: 'ltr' }, x.l[0].at)), x.l.map(what),
        h('div', { cls: 'acts' }, btn('موافق', 'call', function () { send(x, true); }), btn('أرفض', 'no', function () {
          var i = h('textarea', { cls: 'box', rows: 2, id: 'why' }), m = h('div', { cls: 'mask', role: 'dialog', 'aria-modal': 'true' });
          add(m, h('div', { cls: 'dlg' }, h('p', {}, 'ترفض التعديل؟'), h('label', { for: 'why', cls: 'sub' }, 'اكتب السبب لو حابب، وهيظهر لـ ' + x.by), i, btn('أيوه، ارفضه', 'btn red', function () { m.remove(); send(x, false, i.value.trim()); }), btn('رجوع', 'btn line', function () { m.remove(); })));
          document.body.appendChild(m);
        })));
    }) : h('div', { cls: 'empty' }, 'مفيش تعديلات مستنية.'));
  };
  VIEW.mine = function () {
    page('التعديلات اللي بعتها', st.reqs.slice().reverse().map(function (r) {
      return h('div', { cls: 'card' }, h('h3', {}, 'أسرة ' + (r.fam || '؟')), h('span', { cls: 'tag ' + (r.st === 'مستني' ? '' : r.st === 'اترفض' ? 'no' : 'ok') }, r.st === 'مستني' ? 'مستني الموافقة' : r.st), r.why && h('div', {}, 'السبب: ' + r.why),
        h('dl', {}, Object.keys(LBL).filter(function (k) { return (r.op.ch || r.op.v || {})[k]; }).map(function (k) { return h('div', {}, h('dt', {}, LBL[k]), h('dd', {}, (r.op.ch || r.op.v)[k])); }), r.op.t === 'del' && h('div', {}, h('dd', {}, 'طلب حذف فرد'))));
    }));
  };
  function userLink(u) { return location.href.replace(/[#?].*$/, '') + '#i=' + st.cfg.id + '.' + u.code; }
  VIEW.users = function () {
    page('الخدام والمجموعات', [btn('ضيف خادم', 'btn', function () { go({ v: 'user' }); }), h('div', { style: 'height:1rem' }), st.users.map(function (u) {
      return h('div', { cls: 'card' }, h('h3', {}, u.name), h('div', { cls: 'who' }, u.boss ? 'مسؤول، بيشوف كل المناطق' : u.areas.length ? 'بيشوف: ' + u.areas.map(areaName).join('، ') : 'مش متحددله مجموعة'), u.on === false && h('span', { cls: 'tag no' }, 'موقوف'),
        u.on !== false && (u.code ? h('div', { cls: 'acts' }, h('a', { cls: 'call', target: '_blank', rel: 'noopener', href: 'https://wa.me/?text=' + encodeURIComponent('سلام يا ' + u.name + '، ده رابط الافتقاد العام بتاعك. الرابط ليك لوحدك:\n' + userLink(u)) }, 'ابعت الرابط واتساب'), btn('انسخ الرابط', '', function () { navigator.clipboard.writeText(userLink(u)).then(function () { toast('الرابط اتنسخ'); }, function () { alertBox(userLink(u)); }); })) : h('div', { cls: 'hint' }, 'الرابط هيظهر أول ما النت يشتغل.')),
        h('div', { cls: 'acts' }, btn('عدّل', '', function () { go({ v: 'user', uid: u.uid }); })));
    })]);
  };
  VIEW.user = function (c) {
    var was = st.users.filter(function (u) { return u.uid === c.uid; })[0], o = was ? { name: was.name, r: was.boss ? 'مسؤول' : 'خادم', areas: was.areas.slice(), on: was.on === false ? 'موقوف' : 'شغال' } : { name: '', r: 'خادم', areas: [], on: 'شغال' };
    var box = h('div', { cls: 'f' }), ro = chips(o, 'r', 'صلاحيته', ['خادم', 'مسؤول']);
    function ars() {
      box.textContent = ''; if (o.r === 'مسؤول') { add(box, h('div', { cls: 'hint' }, 'المسؤول بيشوف كل المناطق، وبيوافق على التعديلات، وبيضيف خدام.')); return; }
      add(box, [h('div', { cls: 'lb' }, 'يشوف أنهي مجموعة؟'), h('div', { cls: 'chips' }, st.areas.map(function (a) { return h('button', { type: 'button', cls: 'chip', 'aria-pressed': String(o.areas.indexOf(a.id) >= 0), on: { click: function () { var i = o.areas.indexOf(a.id); if (i < 0) o.areas.push(a.id); else o.areas.splice(i, 1); dirty = true; ars(); } } }, a.id + ' - ' + a.name); }))]);
    }
    ro.addEventListener('click', ars); ars();
    function op(x) { return { t: 'user', uid: was ? was.uid : 'u' + rnd(), v: Object.assign({ name: String(o.name).trim(), boss: o.r === 'مسؤول', areas: o.r === 'مسؤول' ? [] : o.areas, on: o.on !== 'موقوف' }, x) }; }
    page(was ? 'تعديل ' + was.name : 'خادم جديد', [field(o, 'name', 'الاسم'), ro, box, was && chips(o, 'on', 'الرابط بتاعه', ['شغال', 'موقوف']),
      was && btn('اعمل له رابط جديد', 'btn line', function () { ask('تعمل رابط جديد؟', 'الرابط القديم هيقف على طول. استخدمها لو الموبايل ضاع أو الرابط وصل لحد تاني.', 'اعمل رابط جديد', async function () { if (await save(op({ fresh: true }), 'الرابط القديم وقف')) done(); }, 'لأ'); })]);
    bar('احفظ', async function () {
      if (!String(o.name).trim()) { alertBox('اكتب الاسم الأول.'); return; }
      if (o.r === 'خادم' && !o.areas.length) { alertBox('اختار مجموعة واحدة على الأقل.'); return; }
      if (await save(op({}), 'اتحفظ')) done();
    });
  };

  /* ---------- البداية ---------- */
  function localGet(k) { try { return localStorage.getItem('eftekad-' + k); } catch (e) { return null; } }
  function localSet(k, v) { try { localStorage.setItem('eftekad-' + k, v); } catch (e) { self['_l' + k] = v; } }
  function size() { document.documentElement.style.setProperty('--k', localGet('k') || self._lk || '1'); }
  async function useLink(t) {
    var m = String(t || '').match(/[#&]i=([\w-]+)\.(\w+)/); if (!m) return false;
    var api = (self.EFTEKAD_API || 'https://script.google.com/macros/s/{id}/exec').replace('{id}', m[1]);
    if (!st.cfg || st.cfg.api !== api) { await S.set('snap', null); st.snap = null; }
    if (st.cfg && st.cfg.code !== m[2]) { await S.set('snap', null); st.snap = null; }
    st.cfg = { api: api, code: m[2], id: m[1] }; await S.set('cfg', st.cfg); return true;
  }
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); install = e; if (st.cfg && cur().v === 'home' && !cur().q) quiet(); });
  addEventListener('online', function () { st.err = ''; sync(); }); addEventListener('offline', net);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) sync(); });
  setInterval(function () { if (!document.hidden && (st.q.length || Date.now() - st.at > 3e5)) sync(); }, 3e4);
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', function () { reload().then(quiet); });
  (async function () {
    size();
    try { st.cfg = await S.get('cfg'); }
    catch (e) { app.textContent = 'البرنامج مش قادر يحفظ على الموبايل ده. لو فاتح «تصفح خفي» اقفله وافتح الرابط تاني.'; return; }
    if (await useLink(location.hash) && !/iPhone|iPad/.test(navigator.userAgent)) history.replaceState(null, '', location.pathname + location.search);
    await reload(); draw(); sync();
    if (navigator.serviceWorker && !self.DEMO) navigator.serviceWorker.register('sw.js').catch(function () {});
  })();
})();
