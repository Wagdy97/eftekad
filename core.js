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

  g.Core = { KEYS: KEYS, FAM: FAM, PER: PER, store: store, sync: sync };
})(self);
