/* الجزء المشترك بين الصفحة والـ service worker: التخزين على الموبايل والمزامنة */
(function (g) {
  'use strict';
  var KEYS = ['fid','street','parent','mark','house','floor','apt','status','name','role','birth','qual','job','wed','father','phone','phone2','land','fnote','pnote','last','by','pid'];
  var FAM = ['street','parent','mark','house','floor','apt','status','wed','land','fnote'];
  var PER = ['name','role','birth','qual','job','father','phone','phone2','pnote'];
  var dbp = null;

  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (ok, no) {
      var r = indexedDB.open('eftekad', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('kv'); r.result.createObjectStore('q', { keyPath: 'n', autoIncrement: true }); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { no(r.error); };
    });
    dbp.catch(function () { dbp = null; });
    return dbp;
  }
  function tx(store, mode, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, no) {
        var t = d.transaction(store, mode), out = fn(t.objectStore(store));
        t.oncomplete = function () { ok(out && out.result); };
        t.onerror = t.onabort = function () { no(t.error); };
      });
    });
  }
  var store = {
    get: function (k) { return tx('kv', 'readonly', function (s) { return s.get(k); }); },
    set: function (k, v) { return tx('kv', 'readwrite', function (s) { return s.put(v, k); }); },
    queue: function () { return tx('q', 'readonly', function (s) { return s.getAll(); }); },
    push: function (op) { return tx('q', 'readwrite', function (s) { return s.add(op); }); },
    drop: function (ns) { return tx('q', 'readwrite', function (s) { ns.forEach(function (n) { s.delete(n); }); }); }
  };

  /* مزامنة واحدة في نفس الوقت حتى لو الصفحة والـ service worker شغالين مع بعض */
  function locked(fn) {
    if (g.navigator && navigator.locks) return navigator.locks.request('eftekad-sync', fn);
    return fn();
  }
  function sync() {
    return locked(async function () {
      var cfg = await store.get('cfg');
      if (!cfg) return { ok: false, err: 'cfg' };
      var q = await store.queue(), snap = await store.get('snap'), some = q.slice(0, 80), res;
      try {
        var r = await fetch(cfg.api, { method: 'POST', body: JSON.stringify({ code: cfg.code, hash: snap && snap.hash || '', ops: some }), redirect: 'follow' });
        res = await r.json();
      } catch (e) { return { ok: false, err: 'net' }; }
      if (!res.ok) return { ok: false, err: res.err };
      if (!res.same) await store.set('snap', { hash: res.hash, data: res.data });
      await store.set('at', Date.now());
      var gone = {}; res.done.forEach(function (i) { gone[i] = 1; }); res.bad.forEach(function (b) { gone[b.id] = 1; });
      await store.drop(some.filter(function (o) { return gone[o.id]; }).map(function (o) { return o.n; }));
      if (res.bad.length) {
        var old = (await store.get('bad')) || [];
        await store.set('bad', old.concat(res.bad.map(function (b) { return { msg: b.msg, op: some.filter(function (o) { return o.id === b.id; })[0] }; })).slice(-30));
      }
      return { ok: true, more: q.length > some.length, bad: res.bad.length, changed: !res.same || some.length > 0 };
    });
  }

  /* المرحلة أو الاجتماع: السنة بتبدأ 11/9، والسن ومدة الزواج بيتحسبوا على آخر 11/9 فات */
  var STAGES = ['حضانة', 'ابتدائي 1 و2', 'ابتدائي 3 و4', 'ابتدائي 5 و6', 'أولى إعدادي', 'تانية إعدادي', 'تالتة إعدادي', 'أولى ثانوي', 'تانية ثانوي', 'تالتة ثانوي', 'شباب (جامعة)', 'خريجين', 'متزوجين حديثًا', 'اجتماع الرجالة', 'اجتماع السيدات', 'أرامل أقل من 50', 'أرامل 50 فأكبر'];
  var MALE = 'زوج ابن ارمل اعزب عازب اخ اخو اب ابو والد حفيد وحيد عم خال جد حما مطلق منفصل متزوج'.split(' ');
  var FEMALE = 'زوجه ابنه بنت ارمله عزباء عزبه انسه اخت ام والده حفيده وحيده عمه خاله جده حماه مطلقه منفصله متزوجه'.split(' ');
  function roleWord(r) { return String(r || '').trim().replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').split(/\s+/)[0].replace(/^ال/, ''); }
  function gender(r) { var w = roleWord(r); return MALE.indexOf(w) >= 0 ? 'ذكر' : FEMALE.indexOf(w) >= 0 ? 'أنثى' : ''; }
  function refDay(d) { d = d || new Date(); var y = d.getFullYear(); return (d.getMonth() > 8 || (d.getMonth() === 8 && d.getDate() >= 11)) ? y : y - 1; }
  /* سنين كاملة من التاريخ لحد 11/9 من سنة y، أو null لو التاريخ ناقص أو غلط */
  function yearsAt(s, y) {
    var m = String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).trim().match(/^(?:(?:(\d{1,2})\/)?(\d{1,2})\/)?(\d{4})$/);
    if (!m || +m[3] < 1910 || +m[3] > y + 1 || +(m[2] || 1) > 12 || +(m[2] || 1) < 1 || +(m[1] || 1) > 31 || +(m[1] || 1) < 1) return null;
    var mo = +(m[2] || 1), d = +(m[1] || 1);
    return y - m[3] - (mo > 9 || (mo === 9 && d > 11) ? 1 : 0);
  }
  /* بترجع { s: المرحلة أو '', miss: [اللي ناقص] } */
  function stage(role, birth, wed, y) {
    var w = roleWord(role), g = gender(role), a = yearsAt(birth, y), t = yearsAt(wed, y), miss = [], s = '';
    var couple = /^(زوج|زوجه)$/.test(String(role || '').trim().replace(/ة/g, 'ه')), married = /^(زوج|زوجه|متزوج|متزوجه)$/.test(w), meet = g === 'ذكر' ? 'اجتماع الرجالة' : g ? 'اجتماع السيدات' : '';
    if (!couple) t = null;
    if (!g) miss.push('الصفة');
    if (a === null) miss.push('تاريخ الميلاد');
    if (w === 'ارمل' || w === 'ارمله') s = a === null ? '' : a < 50 ? 'أرامل أقل من 50' : 'أرامل 50 فأكبر';
    else if (married) {
      if (t !== null) s = t < 10 ? 'متزوجين حديثًا' : meet;
      else if (a !== null && a >= 40) s = meet;
      else if (a !== null) miss.push('تاريخ الزواج');
    } else if (a !== null) {
      if (a >= 40) s = meet;
      else if (a >= 18 && !g) s = '';
      else s = a < 6 ? STAGES[0] : a < 12 ? STAGES[1 + Math.floor((a - 6) / 2)] : a < 18 ? STAGES[a - 8] : a < 22 ? STAGES[10] : STAGES[11];
    }
    return { s: s, miss: miss };
  }

  g.Core = { STAGES: STAGES, gender: gender, stage: stage, refDay: refDay, KEYS: KEYS, FAM: FAM, PER: PER, store: store, sync: sync };
})(self);
