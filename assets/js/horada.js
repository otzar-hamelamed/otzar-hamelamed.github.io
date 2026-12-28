// ⬇️ הורדת כלי המורה למחשב או לדיסק און קי: קובץ HTML אחד שעובד בלי אינטרנט.
//
// Horada.build({ ids: 'all' | ['galgal', ...], base: '' או כתובת האתר, data: {מפתח: ערך} או null, at })
//   → טקסט של קובץ HTML אחד, עם כל הכלים, הקוד, הגופנים והנתונים בתוכו.
// Horada.download(ids, opts) → בונה ומוריד.  Horada.snapshot() → הנתונים של הכלים מהדפדפן הזה.
//
// הקובץ שיורד (ראו OFF_BOOT למטה):
//   • דף פתיחה עם כל הכלים. כל כלי נפתח באותו קובץ עם ?kli=שם (כך אין צורך בקבצים נוספים).
//   • הנתונים (רשימות תלמידים, נקודות, סידור ישיבה...) נשמרים בדפדפן, וגם בקובץ otzar-netunim.txt
//     ליד הקובץ בדיסק (אחרי "חיבור לתיקייה"). במחשב אחר הקובץ הזה נטען לבד, והנתונים עוברים איתו.
//   • "להציף מעל הכל" פותח חלון קטן שנשאר מעל כל התוכנות במחשב (Document Picture-in-Picture, כרום ואדג').
//   • "פתיחת קובץ מהמחשב" מציג מצגת פאוורפוינט (matzeget.js), תמונה, PDF, סרטון או הקלטה בתוך הדף. הקובץ לא נשמר בשום מקום.
//   • "סידור הכלים": המורה גורר את הכלים בדף הפתיחה לסדר שנוח לו (otzar_seder_kelim_v1, נשמר גם על הדיסק).
//   • "עדכון מהאתר" טוען את הקוד הזה מהאתר, בונה קובץ חדש וכותב אותו במקום הישן (הנתונים נשארים).
(function () {
  'use strict';
  if (window.Horada) return;
  const SITE = 'https://otzar-hamelamed.github.io';
  const FONTS = [['Assistant', 'assistant-hebrew', 'U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F'], ['Assistant', 'assistant-latin', 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'],
    ['Frank Ruhl Libre', 'frank-hebrew', 'U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F'], ['Frank Ruhl Libre', 'frank-latin', 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD']];

  /* ---------- הנתונים של הכלים (אותם מפתחות כמו באתר) ---------- */
  const syncKey = k => /^(otzar_|aramit_)/.test(k) && !/^otzar_(off_|argaz_open)/.test(k);
  function snapshot() {
    const d = {};
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (syncKey(k)) d[k] = localStorage.getItem(k); } } catch (e) { /* אין גישה לדפדפן */ }
    return d;
  }

  /* ---------- הבאת קבצים ---------- */
  async function getText(url) {
    let r;
    try { r = await fetch(url, { cache: 'no-cache' }); } catch (e) { throw new Error('אין חיבור לאתר. בדקו את האינטרנט ונסו שוב.'); }
    if (!r.ok) throw new Error('לא הצלחתי להביא קובץ מהאתר (' + url.split('/').pop() + ').');
    return r.text();
  }
  async function getB64(url) {
    const r = await fetch(url); if (!r.ok) throw new Error('לא הצלחתי להביא גופן מהאתר.');
    const b = new Uint8Array(await r.arrayBuffer()); let s = '';
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s);
  }
  // קוד שנכנס לתוך <script>: בלי "</script" ובלי "<!--" (בתוך מחרוזת או ביטוי רגולרי זה אותו דבר)
  const safeJs = s => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
  const safeCss = s => s.replace(/<\/(style)/gi, '<\\/$1');

  // גופנים שקובץ עיצוב מביא מהאתר (כתב עגול, כתב רש"י) נכנסים לתוכו, כדי שיעבדו בלי אינטרנט
  async function inFonts(css, base) {
    for (const u of new Set(css.match(/\/assets\/fonts\/[\w-]+\.woff2/g) || [])) css = css.split(u).join('data:font/woff2;base64,' + await getB64(base + u));
    return css;
  }

  // תוכנה של האתר → HTML עם סימונים [[OFF:css:נתיב]] / [[OFF:js:נתיב]] במקום קבצים חיצוניים (כל קובץ נשמר פעם אחת)
  async function packTool(base, file, A) {
    let html = await getText(base + file);
    const dir = file.replace(/[^/]*$/, '');
    const local = u => !/^([a-z]+:|\/\/|data:|#)/i.test(u) && !/\$\{/.test(u);
    const resolve = u => { u = u.split(/[?#]/)[0]; return u.charAt(0) === '/' ? u : dir + u.replace(/^\.\//, ''); };
    const need = [];
    html = html.replace(/<link\b[^>]*>\s*/gi, tag => {
      if (/fonts\.(googleapis|gstatic)\.com/i.test(tag)) return '';
      const href = (/\bhref\s*=\s*["']([^"']+)["']/i.exec(tag) || [])[1];
      if (!/\brel\s*=\s*["']?stylesheet/i.test(tag) || !href || !local(href)) return tag;
      const p = resolve(href); need.push(['css', p]); return '[[OFF:css:' + p + ']]\n';
    });
    html = html.replace(/<script\b([^>]*)\bsrc\s*=\s*["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (tag, a, src, rest) => {
      if (!local(src)) return tag;
      if (/\/safa\.js$/.test(src)) {   // האתר באנגלית: גם הקובץ שיורד באנגלית, והמילונים בתוכו. בעברית אין בזה צורך
        if (!(window.SAFA && SAFA.en)) return '';
        const t = a + rest, get = k => (new RegExp('data-' + k + '="([^"]*)"').exec(t) || [])[1] || '';
        const files = [src].concat(get('d').split(/[\s,]+/).filter(Boolean).concat('klali').map(n => '/assets/en/' + n + '.js'));
        files.forEach(f => need.push(['js', f]));
        return '<script>window.SAFA_OFF={dir:"' + get('dir') + '"}</script>' + files.map(f => '[[OFF:js:' + f + ']]').join('');
      }
      const p = resolve(src); need.push(['js', p]); return '[[OFF:js:' + p + ']]';
    });
    for (const [t, p] of need) if (A[p] == null) A[p] = t === 'js' ? safeJs(await getText(base + p)) : safeCss(await inFonts(await getText(base + p), base));
    return html;
  }

  function hebYear(d) {
    try { return parseInt(new Intl.DateTimeFormat('en-u-ca-hebrew', { year: 'numeric' }).format(d || new Date()), 10) || 0; } catch (e) { return 0; }
  }

  async function build(opts) {
    opts = opts || {};
    const base = opts.base == null ? '' : opts.base;
    const say = opts.progress || (() => {});
    say('מביא את רשימת הכלים...');
    const R = JSON.parse(await getText(base + '/kelim/horada/reshima.json'));
    const all = opts.ids === 'all' || !opts.ids;
    const tools = all ? R.tools : R.tools.filter(t => opts.ids.includes(t.id));
    if (!tools.length) throw new Error('לא מצאתי את הכלי באתר.');
    const A = {}, T = {}, D = {};
    for (let i = 0; i < tools.length; i++) {
      say('אורז את הכלים (' + (i + 1) + ' מתוך ' + tools.length + ')...');
      T[tools[i].id] = await packTool(base, tools[i].file, A);
    }
    // "לוח דיגיטלי לכיתה" לבד: הכלים הקטנים שנפתחים בתוך הלוח ("מי עונה?", גלגל...) נכנסים גם הם, כדי שיעבדו בלי אינטרנט
    if (T['kita-shelanu'] && !all) {
      for (const t of R.tools) if (!T[t.id]) T[t.id] = await packTool(base, t.file, A);
    }
    // הצגת פאוורפוינט: ב"לוח דיגיטלי לכיתה" ובדף הפתיחה (matzeget.js כבר הגיע עם הלוח)
    if (T['kita-shelanu']) { const p = '/assets/vendor/pptx/pptx.min.js'; A[p] = safeJs(await getText(base + p)); }
    if (T.mavoch) { const p = '/assets/vendor/three-r128.min.js'; A[p] = safeJs(await getText(base + p)); }   // המבוך בתלת־ממד
    if (T.mivchanim) for (const p of ['/kelim/files/mavoch-smalim.js', '/kelim/files/mavoch-manoa.js']) if (A[p] == null) A[p] = safeJs(await getText(base + p));   // מבוך בתוך דף עבודה
    say('מוסיף גופנים ונתונים...');
    const faces = [];
    for (const [fam, f, range] of FONTS) faces.push(`@font-face{font-family:'${fam}';font-style:normal;font-weight:300 900;font-display:swap;src:url(data:font/woff2;base64,${await getB64(base + '/assets/fonts/' + f + '.woff2')}) format('woff2');unicode-range:${range}}`);
    A['fonts.css'] = faces.join('\n');
    const data = ['/assets/data/ezor.json'];
    if ((T['daf-kesher'] || T.mavoch || T.mivchanim || T.mischakim) && !T['kita-shelanu']) data.push('/assets/data/luach.json');   // הפרשה של השבוע
    if (T['kita-shelanu']) {
      const y = hebYear();
      data.push('/assets/data/luach.json', '/kelim/pritim.json');
      if (y) data.push('/assets/data/limud/limud-' + y + '.json', '/assets/data/limud/limud-' + (y + 1) + '.json');
    }
    for (const p of data) { try { D[p] = await getText(base + p); } catch (e) { /* לא חובה: עם אינטרנט זה יגיע מהאתר */ } }
    // האתר באנגלית: גם דף הפתיחה של הקובץ באנגלית
    const lang = [];
    if (window.SAFA && SAFA.en) for (const p of ['/assets/js/safa.js', '/assets/en/horada.js', '/assets/en/atar.js', '/assets/en/klali.js']) lang.push(A[p] || safeJs(await getText(base + p)));
    const payload = {
      v: 1, girsa: R.girsa || '', built: Date.now(), kol: all,
      tools: tools.map(t => ({ id: t.id, title: t.title, icon: t.icon, desc: t.desc, url: t.url })),
      T, A, D,
      base: opts.data && Object.keys(opts.data).length ? { at: opts.at || Date.now(), d: opts.data } : null
    };
    say('מכין את הקובץ...');
    return page(payload, all ? 'כלי המורה - אוצר למורה' : tools[0].title + ' - אוצר למורה', lang);
  }

  function page(payload, title, lang) {
    const json = JSON.stringify(payload).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    const icon = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='18' fill='%235a3414'/><text x='50' y='70' font-size='60' text-anchor='middle' fill='%23e8cf8a' font-family='serif'>א</text></svg>";
    return '<!DOCTYPE html>\n<html lang="he" dir="rtl">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      '<!-- ' + title.replace(/--/g, '-') + ' · ' + SITE + ' · נבנה ' + new Date().toISOString().slice(0, 10) + ' -->\n' +
      '<link rel="icon" href="' + icon + '">\n' +
      // הנתונים שנשמרו על הדיסק (אם יש). כשאין קובץ כזה, הדפדפן פשוט ממשיך
      '<script src="otzar-netunim.txt"></script>\n' +
      '<script>window.OTZAR_OFF = ' + json + ';</script>\n' +
      (lang && lang.length ? '<script>window.SAFA_OFF={dir:""}</script>\n' + lang.map(c => '<script>' + c + '</script>\n').join('') : '') +
      '<script>(' + OFF_BOOT.toString() + ')();</script>\n' +
      '</head>\n<body></body>\n</html>\n';
  }

  function saveBlob(text, name) {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/html;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  async function download(ids, opts) {
    opts = opts || {};
    const data = opts.withData === false ? null : snapshot();
    const html = await build({ ids, base: opts.base || '', data, progress: opts.progress });
    const one = ids !== 'all' && ids.length === 1;
    const name = one ? (opts.title || ids[0]) + ' - אוצר למורה.html' : 'כלי המורה - אוצר למורה.html';
    saveBlob(html, (window.SAFA ? SAFA.t(name) : name).replace(/[\\/:*?"<>|]/g, ''));
    return { name, size: html.length };
  }

  window.Horada = { build, download, snapshot, page, SITE };

  /* =====================================================================================
   * הקוד שרץ בתוך הקובץ שירד. עובר לקובץ כטקסט (toString), ולכן לא משתמש בשום דבר מחוץ לפונקציה.
   * ===================================================================================== */
  function OFF_BOOT() {
    'use strict';
    var O = window.OTZAR_OFF; if (!O || O.booted) return; O.booted = true;
    var SITE = 'https://otzar-hamelamed.github.io', DATA_FILE = 'otzar-netunim.txt', VERSION_URL = SITE + '/kelim/horada/reshima.json';
    var FILE = ''; try { FILE = decodeURIComponent(location.pathname.split('/').pop() || ''); } catch (e) { FILE = location.pathname.split('/').pop(); }
    var Q = new URLSearchParams(location.search);
    var ONE = O.tools.length === 1;
    var KLI = Q.get('kli') || (ONE ? O.tools[0].id : '');
    if (!O.T[KLI]) KLI = '';
    var TOP = true; try { TOP = window.top === window; } catch (e) { TOP = false; }
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var ls = {
      get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
      set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* מלא */ } },
      del: function (k) { try { localStorage.removeItem(k); } catch (e) { /* */ } }
    };
    var syncKey = function (k) { return /^(otzar_|aramit_)/.test(k) && !/^otzar_(off_|argaz_open)/.test(k); };
    function snapshot() {
      var d = {}, keys = [];
      try { for (var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i)); } catch (e) { return d; }
      keys.filter(syncKey).sort().forEach(function (k) { d[k] = ls.get(k); });
      return d;
    }
    function hebDate(t) {
      try { return new Intl.DateTimeFormat('he-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(t)); } catch (e) { return new Date(t).toLocaleDateString('he-IL'); }
    }

    /* ---------- 1. הנתונים: הכי חדש מבין הדיסק, הקובץ עצמו והמחשב הזה ---------- */
    var disk = window.OTZAR_NETUNIM && window.OTZAR_NETUNIM.d ? window.OTZAR_NETUNIM : null;
    var diskAt = disk ? +disk.at || 0 : 0;
    var localAt = +ls.get('otzar_off_at') || 0;
    var best = null;
    [disk, O.base].forEach(function (c) { if (c && c.d && (+c.at || 0) > localAt && (!best || +c.at > +best.at)) best = c; });
    if (best) {
      var old = snapshot();
      if (Object.keys(old).length) ls.set('otzar_off_gibui', JSON.stringify({ at: localAt, d: old }));
      Object.keys(old).forEach(ls.del);
      Object.keys(best.d).forEach(function (k) { if (syncKey(k) && best.d[k] != null) ls.set(k, best.d[k]); });
      ls.set('otzar_off_at', String(+best.at));
    }

    // הסדר שהמורה בחר לכלים. כלי חדש שהגיע בעדכון נכנס בסוף
    var ORDER = 'otzar_seder_kelim_v1', REG = O.tools.map(function (t) { return t.id; });
    function sortTools() {
      var o = []; try { o = JSON.parse(ls.get(ORDER) || '[]'); } catch (e) { /* */ }
      if (!Array.isArray(o)) o = [];
      var at = function (t) { var i = o.indexOf(t.id); return i < 0 ? o.length + REG.indexOf(t.id) : i; };
      O.tools.sort(function (a, b) { return at(a) - at(b); });
      return o.length > 0;
    }
    sortTools();

    /* ---------- 2. כתובות של האתר: כלי שבקובץ נפתח מכאן, כל השאר מהאתר (כשיש אינטרנט) ---------- */
    function local(id, q, h) {
      var p = new URLSearchParams((q || '').replace(/^\?/, '')); p.delete('kli');
      var rest = p.toString();
      return '?kli=' + encodeURIComponent(id) + (rest ? '&' + rest : '') + (h || '');
    }
    function mapUrl(u) {
      if (typeof u !== 'string') return u;
      var s = u.trim(); if (!s || /^(#|javascript:|data:|blob:|about:|mailto:|tel:)/i.test(s)) return u;
      var m = /^(?:https?:\/\/otzar-hamelamed\.github\.io)?(?:\/kelim\/files\/|(?![a-z][a-z0-9+.-]*:|\/|\?))([\w-]+)\.html(\?[^#]*)?(#.*)?$/i.exec(s);
      if (m && O.T[m[1]]) return local(m[1], m[2], m[3]);
      var path = s.replace(/^https?:\/\/otzar-hamelamed\.github\.io/i, '');
      if (path.charAt(0) === '/' && path.charAt(1) !== '/') {
        var bare = path.split(/[?#]/)[0];
        for (var i = 0; i < O.tools.length; i++) if (O.tools[i].url === bare) return local(O.tools[i].id, (/\?[^#]*/.exec(path) || [''])[0], (/#.*/.exec(path) || [''])[0]);
        return SITE + path;
      }
      return u;
    }
    var oFetch = window.fetch && window.fetch.bind(window);
    if (oFetch) window.fetch = function (input, init) {
      if (typeof input === 'string' && /^\/(?!\/)/.test(input)) {
        var p = input.split(/[?#]/)[0];
        if (O.D && O.D[p] != null) return Promise.resolve(new Response(O.D[p], { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } }));
        input = SITE + input;
      }
      return oFetch(input, init);
    };
    [window.HTMLIFrameElement, window.HTMLScriptElement].forEach(function (C) {
      var d = C && Object.getOwnPropertyDescriptor(C.prototype, 'src'); if (!d || !d.set) return;
      Object.defineProperty(C.prototype, 'src', { configurable: true, enumerable: d.enumerable, get: d.get, set: function (v) { d.set.call(this, mapUrl(String(v))); } });
    });
    var oOpen = window.open;
    window.open = function (u) { var a = [].slice.call(arguments); if (typeof u === 'string') a[0] = mapUrl(u); return oOpen.apply(window, a); };
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest && e.target.closest('a[href]'); if (!a) return;
      var h = a.getAttribute('href'), m = mapUrl(h);
      if (m !== h) { a.setAttribute('href', m); if (/^https?:/i.test(m) && !a.target) a.target = '_blank'; }
    }, true);
    try {
      new MutationObserver(function (ms) {
        ms.forEach(function (mu) {
          [].forEach.call(mu.addedNodes, function (n) {
            if (n.nodeType !== 1) return;
            var fr = n.tagName === 'IFRAME' ? [n] : [].slice.call(n.querySelectorAll ? n.querySelectorAll('iframe[src]') : []);
            fr.forEach(function (f) { var s = f.getAttribute('src'), t = mapUrl(s); if (s && t !== s) f.setAttribute('src', t); });
          });
        });
      }).observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) { /* דפדפן ישן */ }

    /* ---------- 3. שמירה בתיקייה של הדיסק (כרום ואדג') ---------- */
    var FS = !!window.showDirectoryPicker;
    var dirH = null, perm = 'none', busy = false, subs = [];
    var fire = function () { subs.forEach(function (f) { try { f(); } catch (e) { /* */ } }); };
    function idb(fn) {
      return new Promise(function (res, rej) {
        var r; try { r = indexedDB.open('otzar_horada', 1); } catch (e) { return rej(e); }
        r.onupgradeneeded = function () { r.result.createObjectStore('h'); };
        r.onerror = function () { rej(r.error); };
        r.onsuccess = function () {
          var db = r.result, tx, q;
          try { tx = db.transaction('h', 'readwrite'); q = fn(tx.objectStore('h')); } catch (e) { db.close(); return rej(e); }
          tx.oncomplete = function () { db.close(); res(q && q.result); }; tx.onerror = tx.onabort = function () { db.close(); rej(tx.error); };
        };
      });
    }
    async function hasFile(h) { try { await h.getFileHandle(FILE); return true; } catch (e) { return false; } }
    async function loadHandle() {
      if (!FS) return;
      try { var h = await idb(function (s) { return s.get('dir'); }); if (h && await h.queryPermission({ mode: 'readwrite' }) === 'granted' && await hasFile(h)) { dirH = h; perm = 'granted'; } else if (h) { dirH = h; perm = 'prompt'; } } catch (e) { /* */ }
      fire();
    }
    var connected = function () { return !!dirH && perm === 'granted'; };
    var dirty = function () { return (+ls.get('otzar_off_at') || 0) > diskAt && Object.keys(snapshot()).length > 0; };
    async function writeFile(name, text) {
      var fh = await dirH.getFileHandle(name, { create: true }), w = await fh.createWritable();
      await w.write(text); await w.close();
    }
    async function save() {
      if (!connected()) return false;
      var at = +ls.get('otzar_off_at') || Date.now();
      try {
        await writeFile(DATA_FILE, '// הנתונים של כלי המורה (אוצר למורה). לא למחוק: כאן נשמרות רשימות התלמידים.\nwindow.OTZAR_NETUNIM = ' + JSON.stringify({ at: at, file: FILE, d: snapshot() }) + ';\n');
        diskAt = at; fire(); return true;
      } catch (e) { perm = 'none'; fire(); return false; }
    }
    // חיבור לתיקייה: רק אחרי לחיצה של המורה
    async function connect() {
      if (!FS) { downloadData(); return false; }
      try {
        if (dirH && perm !== 'granted') {
          if (await dirH.requestPermission({ mode: 'readwrite' }) === 'granted' && await hasFile(dirH)) { perm = 'granted'; await save(); fire(); return true; }
        }
        var h = await window.showDirectoryPicker({ id: 'otzar-kelim', mode: 'readwrite' });
        if (!(await hasFile(h))) { msg('בתיקייה שבחרתם אין את הקובץ "' + FILE + '". בוחרים את התיקייה שבה נמצא הקובץ הזה, בדיסק און קי.', 9000); return false; }
        dirH = h; perm = 'granted';
        try { await idb(function (s) { return s.put(h, 'dir'); }); } catch (e) { /* בפעם הבאה ישאלו שוב */ }
        var ok = await save(); fire();
        msg(ok ? '✓ מחובר. מעכשיו כל שינוי נשמר גם על הדיסק.' : 'לא הצלחתי לכתוב בתיקייה הזאת.');
        return ok;
      } catch (e) {
        if (e && e.name === 'AbortError') return false;
        msg('הדפדפן לא נתן לשמור בתיקייה הזאת. שמים את הקובץ בתוך תיקייה בדיסק (לא ישר בדיסק עצמו), ומנסים שוב.', 9000);
        return false;
      }
    }
    function downloadData() {
      var text = 'window.OTZAR_NETUNIM = ' + JSON.stringify({ at: +ls.get('otzar_off_at') || Date.now(), file: FILE, d: snapshot() }) + ';\n';
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = DATA_FILE;
      document.body.appendChild(a); a.click(); a.remove();
      msg('ירד קובץ בשם "' + DATA_FILE + '". מעבירים אותו לתיקייה של הכלים בדיסק, ליד הקובץ "' + FILE + '".', 12000);
    }
    // שינוי בנתונים → זמן חדש, ושמירה בדיסק אחרי רגע
    var lastSnap = JSON.stringify(snapshot()), saveT = 0;
    function watch() {
      setInterval(function () {
        var s = JSON.stringify(snapshot());
        if (s === lastSnap) return;
        lastSnap = s; ls.set('otzar_off_at', String(Date.now()));
        clearTimeout(saveT); saveT = setTimeout(save, 800); fire();
      }, 1500);
      window.addEventListener('pagehide', function () { var s = JSON.stringify(snapshot()); if (s !== lastSnap) { lastSnap = s; ls.set('otzar_off_at', String(Date.now())); save(); } });
    }

    /* ---------- 4. עדכון מהאתר ---------- */
    function loadScript(src) {
      return new Promise(function (res, rej) { var s = document.createElement('script'); s.onload = res; s.onerror = function () { rej(new Error('אין חיבור לאתר. בדקו את האינטרנט ונסו שוב.')); }; s.src = src; document.head.appendChild(s); });
    }
    async function update(say) {
      if (busy) return; busy = true; fire();
      say = say || function () {};
      try {
        var canWrite = false;
        if (FS) { say('בוחרים את התיקייה בדיסק...'); canWrite = (connected() && await hasFile(dirH)) || await connect(); }
        say('מתחבר לאתר...');
        await loadScript(SITE + '/assets/js/horada.js?t=' + Date.now());
        if (!window.Horada || !window.Horada.build) throw new Error('לא הצלחתי לטעון את העדכון מהאתר.');
        var html = await window.Horada.build({ ids: O.kol ? 'all' : O.tools.map(function (t) { return t.id; }), base: SITE, data: snapshot(), at: +ls.get('otzar_off_at') || Date.now(), progress: say });
        if (canWrite) {
          await save();
          await writeFile(FILE, html);
          say('✓ עודכן! טוען מחדש...');
          setTimeout(function () { location.reload(); }, 900);
        } else {
          var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' })); a.download = FILE;
          document.body.appendChild(a); a.click(); a.remove();
          say('✓ ירד קובץ חדש בשם "' + FILE + '". מחליפים בו את הקובץ הישן בדיסק.');
        }
      } catch (e) { say('⚠️ ' + (e && e.message || 'העדכון לא הצליח.')); }
      busy = false; fire();
    }
    var newer = null;
    function checkNew() {
      if (!oFetch) return;
      oFetch(VERSION_URL + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        var have = {}; O.tools.forEach(function (t) { have[t.id] = 1; });
        var add = O.kol ? (j.tools || []).filter(function (t) { return !have[t.id]; }) : [];
        if ((j.girsa && j.girsa !== O.girsa) || add.length) { newer = { girsa: j.girsa, add: add }; fire(); }
      }).catch(function () { /* אין אינטרנט: זה בסדר */ });
    }

    /* ---------- הודעה קצרה ---------- */
    var msgT = 0;
    function msg(t, ms) {
      var el = document.getElementById('off-toast');
      if (!el) { el = document.createElement('div'); el.id = 'off-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
      el.textContent = t; el.className = 'on';
      clearTimeout(msgT); msgT = setTimeout(function () { el.className = ''; }, ms || 4000);
    }

    var CSS_COMMON = '#off-toast{position:fixed;bottom:70px;left:50%;transform:translate(-50%,20px);background:#2b1a0b;color:#fff;padding:12px 20px;border-radius:12px;font:600 17px Assistant,Arial,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.3);opacity:0;pointer-events:none;transition:.25s;z-index:2147483647;max-width:min(92vw,560px);text-align:center;direction:rtl}' +
      '#off-toast.on{opacity:1;transform:translate(-50%,0)}';

    function expand(html) {
      return html.replace(/\[\[OFF:(css|js):([^\]]+)\]\]/g, function (m, t, p) {
        var c = O.A[p]; if (c == null) return '';
        return t === 'css' ? '<style>' + c + '</style>' : '<script>' + c + '<\/script>';
      });
    }

    /* ---------- חלון צף: הכלים מעל כל מה שפתוח במחשב (כרום ואדג'). כלי שנפתח בו ממשיך לרוץ גם כשעוברים לכלי אחר ---------- */
    var floatW = null;
    async function floatTools(id) {
      if (floatW && !floatW.closed) { if (id) floatW.otzarOpen(id); return true; }
      if (!window.documentPictureInPicture) { msg('הדפדפן הזה לא יודע להציף חלון מעל הכל. פותחים את הקובץ בכרום או באדג\' מעודכנים.', 8000); return false; }
      var w;
      try { w = await window.documentPictureInPicture.requestWindow({ width: 430, height: 560 }); }
      catch (e) { msg('החלון הצף לא נפתח. לוחצים שוב על הכפתור.', 6000); return false; }
      floatW = w;
      var d = w.document, base = location.href.split(/[?#]/)[0], frames = {}, small = false;
      d.documentElement.lang = 'he'; d.documentElement.dir = 'rtl'; d.title = 'כלי המורה';
      var st = d.createElement('style');
      st.textContent = O.A['fonts.css'] + '*{box-sizing:border-box}html,body{margin:0;height:100%}' +
        'body{display:flex;flex-direction:column;background:#faf5ea;color:#2b1a0b;font:16px Assistant,Arial,sans-serif;overflow:hidden}' +
        '[hidden]{display:none!important}button{font:inherit;cursor:pointer}button:focus-visible{outline:3px solid #2f80c9;outline-offset:-3px}' +
        '#bar{flex:none;display:flex;align-items:center;gap:4px;background:#5a3414;padding:4px 6px}' +
        '#bar button{flex:none;min-width:40px;height:40px;border:0;border-radius:9px;background:none;color:#fff;font-weight:700;padding:0 10px}' +
        '#bar button:hover{background:#7a4c22}#bar button[aria-pressed=true]{background:#e8cf8a;color:#3f240d}' +
        '#tabs{flex:1;min-width:0;display:flex;gap:4px;overflow-x:auto;scrollbar-width:none}#tabs button{font-size:22px;padding:0 6px}' +
        '@media(max-width:400px){.t{display:none}}' +
        '#main{flex:1;min-height:0;position:relative}' +
        '#main iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff;visibility:hidden}#main iframe.on{visibility:visible}' +
        // בחלון קטן מאוד מקטינים את הכלי כולו, כדי שיראו את השעון ולא רק את הכותרת
        '@media(max-width:380px){#main iframe{width:200%;height:200%;transform:scale(.5);transform-origin:100% 0;inset:0 0 auto auto}}' +
        '#list{position:absolute;inset:0;overflow:auto;z-index:2;background:#faf5ea;padding:10px;display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:8px;align-content:start}' +
        '#list button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:84px;padding:8px 4px;background:#fff;border:1px solid #e3d3ad;border-radius:12px;color:#2b1a0b;font-weight:600;font-size:15px;line-height:1.2}' +
        '#list button:hover{background:#f6ecd4;border-color:#b8892f}#list span{font-size:30px;line-height:1.2}';
      d.head.appendChild(st);
      d.body.innerHTML = '<div id="bar"><button id="all" aria-pressed="true" title="כל הכלים" aria-label="כל הכלים">🧰<span class="t"> כל הכלים</span></button><div id="tabs"></div><button id="size" title="להקטין או להגדיל את החלון" aria-label="להקטין או להגדיל את החלון">⤡<span class="t"> להקטין</span></button></div>' +
        '<div id="main"><div id="list">' + O.tools.map(function (t) { return '<button data-id="' + esc(t.id) + '"><span>' + esc(t.icon) + '</span>' + esc(t.title) + '</button>'; }).join('') + '</div></div>';
      var $ = function (x) { return d.getElementById(x); };
      function show(k) {
        var t = O.tools.filter(function (x) { return x.id === k; })[0];
        if (t && !frames[k]) {
          var f = d.createElement('iframe');
          // בקובץ מקומי, בלי הכוכביות הדפדפן חוסם את המיקרופון בתוך מסגרת
          f.title = t.title; f.allow = 'autoplay *; clipboard-write *; microphone *'; f.src = base + '?kli=' + encodeURIComponent(k);
          $('main').appendChild(f);
          var b = d.createElement('button'); b.textContent = t.icon; b.title = t.title; b.setAttribute('aria-label', t.title);
          b.onclick = function () { show(k); };
          $('tabs').appendChild(b); frames[k] = { f: f, b: b };
        }
        Object.keys(frames).forEach(function (x) { frames[x].f.className = x === k ? 'on' : ''; frames[x].b.setAttribute('aria-pressed', String(x === k)); });
        $('list').hidden = !!t; $('all').setAttribute('aria-pressed', String(!t));
        if (t) frames[k].b.scrollIntoView({ inline: 'nearest', block: 'nearest' });
      }
      $('all').onclick = function () { show(''); };
      $('list').onclick = function (e) { var b = e.target.closest('[data-id]'); if (b) show(b.dataset.id); };
      $('size').onclick = function () {
        small = !small; this.innerHTML = small ? '⤢<span class="t"> להגדיל</span>' : '⤡<span class="t"> להקטין</span>';
        try { w.resizeTo(small ? 320 : 460, small ? 300 : 640); } catch (e) { /* דפדפן ישן: מגדילים בגרירה */ }
      };
      w.otzarOpen = show;
      // יש דפדפנים שפותחים את החלון גדול מדי, ומרשים להקטין אותו רק אחרי לחיצה בתוכו
      // (אם המורה כבר שינה את הגודל בגרירה, לא נוגעים)
      var bigW = 0;
      setTimeout(function () { bigW = w.outerWidth; }, 1000);
      d.addEventListener('click', function () { if (!small && w.outerWidth > 700 && (!bigW || w.outerWidth === bigW)) try { w.resizeTo(460, 640); } catch (e) { /* */ } }, { once: true, capture: true });
      if (ONE) $('all').hidden = true;
      w.addEventListener('pagehide', function () { floatW = null; if (connected() && dirty()) save(); });
      show(id || (ONE ? O.tools[0].id : ''));
      return true;
    }

    /* ---------- 5א. כלי שנפתח לבד (?kli=): התוכנה עצמה ---------- */
    if (KLI) {
      var tool = O.tools.filter(function (t) { return t.id === KLI; })[0];
      document.write('<style>' + O.A['fonts.css'] + '\n' + CSS_COMMON +
        (KLI === 'mischakim' ? '#mk-link{display:none!important}' : '') + '</style>' + expand(O.T[KLI]));
      // בתוך דף הפתיחה (או בתוך "לוח דיגיטלי לכיתה") הדף שמסביב שומר ומציג את הכפתור
      if (!TOP) return;
      document.addEventListener('DOMContentLoaded', function () { var P = pill(false); P.set(tool); P.show(true); watch(); loadHandle(); });
      return;
    }

    /* ---------- כפתור "א" בפינה, מעל הכלי: חזרה, שמירה בדיסק, עדכון ---------- */
    function pill(home) {
      var st = document.createElement('style');
      st.textContent = '#off-pill{position:fixed;left:12px;bottom:12px;z-index:2147483600;display:flex;flex-direction:row-reverse;align-items:center;gap:6px;direction:ltr;font:600 15px Assistant,Arial,sans-serif}' +
        '#off-pill[hidden]{display:none}#off-pill>button{border:0;cursor:pointer;font:inherit}' +
        '#off-logo{width:44px;height:44px;border-radius:12px;background:#5a3414;color:#e8cf8a;font:900 25px "Frank Ruhl Libre",serif!important;box-shadow:0 3px 12px rgba(0,0,0,.3);position:relative;opacity:.88;border:1px solid #b8892f!important}' +
        '#off-logo:hover{opacity:1}#off-logo i{position:absolute;top:-4px;left:-4px;width:14px;height:14px;border-radius:50%;border:2px solid #fff;background:#2f9e6e}#off-logo i.w{background:#e0901a}#off-logo i.n{display:none}' +
        '#off-save{background:#e0901a;color:#fff;border-radius:10px;padding:9px 13px;box-shadow:0 3px 10px rgba(0,0,0,.25)}#off-save[hidden]{display:none}' +
        '#off-menu{position:fixed;left:12px;bottom:64px;z-index:2147483600;background:#fff;border:1px solid #e3d3ad;border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.28);padding:8px;min-width:260px;direction:' + (window.SAFA && SAFA.en ? 'ltr' : 'rtl') + ';font:16px Assistant,Arial,sans-serif;color:#2b1a0b}' +
        '#off-menu[hidden]{display:none}#off-menu b{display:block;padding:6px 10px 2px;font-size:16px;color:#5a3414}#off-menu small{display:block;padding:0 10px 8px;color:#6b5a45;font-size:13px}' +
        '#off-menu a,#off-menu button{display:block;width:100%;text-align:right;background:none;border:0;border-radius:9px;padding:9px 10px;font:600 16px Assistant,Arial,sans-serif;color:#2b1a0b;text-decoration:none;cursor:pointer}' +
        '#off-menu a:hover,#off-menu button:hover{background:#f6ecd4}#off-menu button:disabled{opacity:.5;cursor:default}#off-menu .nw{color:#2f80c9}';
      document.head.appendChild(st);
      var box = document.createElement('div'); box.id = 'off-pill'; box.hidden = true;
      box.innerHTML = '<button id="off-save" hidden></button><button id="off-logo" title="אוצר למורה: חזרה לכל הכלים, שמירה בדיסק ועדכון">א<i></i></button>';
      var menu = document.createElement('div'); menu.id = 'off-menu'; menu.hidden = true;
      document.body.appendChild(box); document.body.appendChild(menu);
      var logo = box.querySelector('#off-logo'), sv = box.querySelector('#off-save'), cur = null;
      function render() {
        var c = connected(), d = dirty();
        logo.querySelector('i').className = !FS && !d ? 'n' : d ? 'w' : '';
        sv.hidden = !d || c || busy;
        sv.textContent = perm === 'prompt' ? '💾 להמשיך לשמור בדיסק' : '💾 לשמור בדיסק';
        menu.innerHTML = '<b>' + esc(cur ? cur.icon + ' ' + cur.title : 'כלי המורה') + '</b><small>אוצר למורה · עובד גם בלי אינטרנט</small>' +
          (home ? '<button data-a="home">🏠 לכל הכלים</button>' : ONE ? '' : '<a href="?">🏠 לכל הכלים</a>') +
          '<button data-a="float">🪟 להציף מעל הכל</button>' +
          '<button data-a="fs">⛶ מסך מלא</button>' +
          '<button data-a="save">' + (c ? (d ? '💾 שומר בדיסק...' : '✓ הכל נשמר על הדיסק') : (FS ? '💾 חיבור לתיקייה בדיסק' : '💾 שמירת הנתונים לקובץ')) + '</button>' +
          '<button data-a="upd"' + (busy ? ' disabled' : '') + '>🔄 עדכון מהאתר' + (newer ? ' <span class="nw">(יש חדש!)</span>' : '') + '</button>' +
          '<a href="' + SITE + '/kelim/" target="_blank" rel="noopener">🌐 לאתר אוצר למורה</a>';
      }
      subs.push(render); render();
      logo.onclick = function () { menu.hidden = !menu.hidden; if (!menu.hidden) checkNew(); };
      sv.onclick = function () { connect(); };
      menu.addEventListener('click', function (e) {
        var b = e.target.closest('[data-a]'); if (!b) return;
        menu.hidden = true;
        if (b.dataset.a === 'home') location.hash = '';
        // הכלי עובר לחלון הצף, ולכן נסגר כאן (שלא יפעל פעמיים)
        if (b.dataset.a === 'float') floatTools(cur && cur.id).then(function (ok) { if (ok && home && cur && cur.id) location.hash = ''; });
        if (b.dataset.a === 'fs') { var el = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(function () {}); }
        if (b.dataset.a === 'save') { if (!connected()) connect(); else save().then(function (ok) { msg(ok ? '✓ נשמר על הדיסק' : 'לא הצלחתי לשמור. האם הדיסק עדיין מחובר?'); }); }
        if (b.dataset.a === 'upd') update(function (t) { msg(t, 6000); });
      });
      document.addEventListener('click', function (e) { if (!menu.hidden && !menu.contains(e.target) && !box.contains(e.target)) menu.hidden = true; });
      return { set: function (t) { cur = t; render(); }, show: function (on) { box.hidden = !on; if (!on) menu.hidden = true; } };
    }

    /* ---------- 5ב. דף הפתיחה: כל הכלים. כלי נפתח מעליו במסגרת (#שם), כך שהשמירה בדיסק נשארת מחוברת ---------- */
    var built = hebDate(O.built);
    var cardsHtml = function () { return O.tools.map(function (t) {
      return '<a class="card" data-id="' + esc(t.id) + '" href="#' + encodeURIComponent(t.id) + '"><span class="ico">' + esc(t.icon) + '</span><h3>' + esc(t.title) + '</h3><p>' + esc(t.desc) + '</p></a>';
    }).join(''); };
    document.write('<title>' + (ONE ? esc(O.tools[0].title) : 'כלי המורה') + ' - אוצר למורה</title><style>' + O.A['fonts.css'] + '\n' + CSS_COMMON +
      ':root{--brown:#5a3414;--brown-d:#3f240d;--gold:#b8892f;--gold-l:#e8cf8a;--gold-xl:#f6ecd4;--ink:#2b1a0b;--muted:#6b5a45;--line:#e3d3ad}' +
      '*{box-sizing:border-box}html,body{margin:0}body{background:#faf5ea;color:var(--ink);font:17px/1.6 Assistant,Arial,sans-serif;direction:rtl}html.en body{direction:ltr}' +
      '.bsd{position:absolute;top:6px;left:14px;font-size:14px;color:var(--gold-l);z-index:2}' +
      'header{background:linear-gradient(135deg,var(--brown-d),var(--brown));color:#fff;padding:26px 18px 34px;position:relative}' +
      '.wrap{max-width:1100px;margin:0 auto}.logo{display:flex;align-items:center;gap:14px}' +
      '.mark{width:58px;height:58px;border-radius:14px;background:var(--gold-l);color:var(--brown);display:grid;place-items:center;font:900 36px "Frank Ruhl Libre",serif;flex:none}' +
      'h1{margin:0;font:900 34px/1.15 "Frank Ruhl Libre",serif}header p{margin:4px 0 0;color:var(--gold-l);font-size:17px}' +
      '.state{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:-20px auto 0;padding:0 18px;position:relative}' +
      '.box{background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px 18px;box-shadow:0 6px 18px rgba(90,52,20,.08);display:flex;flex-direction:column;gap:8px}' +
      '.box h2{margin:0;font-size:19px;color:var(--brown)}.box p{margin:0;color:var(--muted);font-size:15.5px}.box .ok{color:#2f7d55;font-weight:700}.box .warn{color:#b5650f;font-weight:700}' +
      '.btn{align-self:flex-start;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:8px 18px;border-radius:10px;border:1px solid var(--brown);background:var(--brown);color:#fff;font:700 16px Assistant,Arial,sans-serif;cursor:pointer;margin-top:auto}' +
      '.btn:hover{background:var(--brown-d)}.btn.gold{background:var(--gold);border-color:var(--gold)}.btn.gold:hover{background:#9c7325}.btn:disabled{opacity:.5;cursor:default}' +
      '.nw{background:#e8f1fb;color:#1d5f9c;border-radius:8px;padding:4px 10px;font-weight:700;font-size:15px}.nw[hidden]{display:none}#st-upd-t:empty{display:none}#st-upd-t{font-weight:700;color:var(--brown)}' +
      'main{padding:22px 18px 40px}h2.t{font:700 24px "Frank Ruhl Libre",serif;color:var(--brown);margin:8px 0 14px}' +
      '.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}' +
      '.card{display:flex;flex-direction:column;gap:4px;background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px;text-decoration:none;color:inherit;transition:.15s;border-top:4px solid var(--gold)}' +
      '.card:hover,.card:focus-visible{transform:translateY(-2px);box-shadow:0 10px 24px rgba(90,52,20,.14);outline:none}.card .ico{font-size:36px;line-height:1.2}.card h3{margin:2px 0;font-size:20px;color:var(--brown)}.card p{margin:0;color:var(--muted);font-size:14.5px;line-height:1.45}' +
      '.t-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:8px 0 14px}.t-row h2.t{margin:0}.t-row .btn{margin:0;align-self:auto}.btn.lt{background:#fff;color:var(--brown)}.btn.lt:hover{background:var(--gold-xl)}.t-row p{flex-basis:100%;margin:0;color:var(--muted)}[hidden]{display:none!important}' +
      '.cards.ed .card{cursor:grab;border-style:dashed;border-color:var(--gold);user-select:none;-webkit-user-select:none}.cards.ed .card:hover{transform:none}.cards.ed .card.mv{opacity:.45;cursor:grabbing}.cards.ed .card p{display:none}' +
      '.mvs{display:flex;gap:6px;margin-top:auto;padding-top:8px}.mvs button,.mvs span{flex:1;min-height:40px;border:1px solid var(--line);border-radius:9px;background:var(--gold-xl);color:var(--brown);font:700 18px Assistant,Arial,sans-serif;cursor:pointer}.mvs button:disabled{opacity:.35;cursor:default}.mvs span{display:grid;place-items:center;touch-action:none;cursor:grab}' +
      'details{margin-top:26px;background:#fff;border:1px solid var(--line);border-radius:16px;padding:12px 18px}summary{cursor:pointer;font-weight:700;color:var(--brown);font-size:18px}details ol{margin:10px 0 4px;padding-inline-start:22px}details li{margin:6px 0}' +
      'footer{text-align:center;color:var(--muted);font-size:14px;padding:0 18px 26px}footer a{color:var(--brown)}' +
      '#off-tool{position:fixed;inset:0;z-index:2147483000;background:#fff}#off-tool[hidden]{display:none}#off-frame{width:100%;height:100%;border:0;display:block}' +
      '#off-files{position:fixed;inset:0;z-index:2147483000;background:#2b1a0b;display:flex;flex-direction:column}#off-files[hidden]{display:none}' +
      '#fl-bar{flex:none;display:flex;gap:6px;align-items:center;overflow-x:auto;background:var(--brown);padding:6px 10px}' +
      '#fl-bar button{flex:none;max-width:260px;min-height:40px;border:0;border-radius:9px;padding:6px 14px;background:#7a4c22;color:#fff;font:600 16px Assistant,Arial,sans-serif;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '#fl-bar button:hover{background:#8d5a2b}#fl-bar button.on{background:var(--gold-l);color:var(--brown-d)}#fl-bar .sp{flex:1}' +
      '#fl-view{flex:1;min-height:0;display:grid;place-items:center;overflow:auto}#fl-view>iframe{width:100%;height:100%;border:0;background:#fff}#fl-view>img,#fl-view>video{width:100%;height:100%;object-fit:contain;min-height:0}#fl-view>audio{width:min(90%,700px)}' +
      '#fl-view pre{align-self:stretch;justify-self:stretch;margin:0;background:#fff;color:var(--ink);padding:24px;overflow:auto;white-space:pre-wrap;font:22px/1.7 Assistant,Arial,sans-serif}' +
      '#fl-view .no{background:#fff;border-radius:16px;padding:24px 28px;margin:16px;max-width:620px;font-size:18px}#fl-view .no h2{margin:0 0 8px;color:var(--brown)}#fl-view .no .btn{margin:14px 0 0}' +
      '.state.two{margin-top:14px}body.drag::after{content:"לשחרר כאן, והקובץ ייפתח";position:fixed;inset:12px;z-index:2147483640;display:grid;place-items:center;border:4px dashed var(--gold);border-radius:20px;background:rgba(250,245,234,.94);color:var(--brown);font:700 34px Assistant,Arial,sans-serif;pointer-events:none}' +
      'body.in-tool{overflow:hidden}' +
      '@media(max-width:700px){.state{grid-template-columns:1fr}h1{font-size:28px}}' +
      '</style><div class="bsd">בס"ד</div>' +
      '<header><div class="wrap logo"><span class="mark">א</span><div><h1>כלי המורה</h1><p>אוצר למורה · ' + O.tools.length + ' כלים לכיתה · עובד גם בלי אינטרנט</p></div></div></header>' +
      '<div class="wrap state">' +
      '<section class="box"><h2>🪟 הכלים מעל כל מסך</h2><p>חלון קטן עם כל הכלים, שנשאר מעל כל מה שפתוח במחשב, גם מעל מצגת. אפשר לגרור אותו ולשנות את גודלו. את הדף הזה משאירים פתוח מאחור.</p><button class="btn gold" id="st-float">🪟 להציף מעל הכל</button></section>' +
      '<section class="box"><h2>📂 קובץ מהמחשב</h2><p>מצגת פאוורפוינט, PDF, תמונה, סרטון או הקלטה נפתחים כאן מיד, בלי להעתיק לדיסק. אפשר גם לגרור לכאן קובץ.</p><button class="btn gold" id="st-file">📂 פתיחת קובץ מהמחשב</button><input type="file" id="fl-in" multiple hidden></section>' +
      '</div><div class="wrap state two">' +
      '<section class="box"><h2>💾 רשימות התלמידים והנתונים</h2><p id="st-save-t"></p><button class="btn gold" id="st-save-b"></button></section>' +
      '<section class="box"><h2>🔄 עדכון מהאתר</h2><p>הקובץ הזה הורד ב־' + esc(built) + (O.girsa ? ' (גרסה ' + esc(O.girsa) + ' של האתר)' : '') + '. כשיש אינטרנט, אפשר להכניס את הכלים החדשים והשדרוגים. הרשימות שלכם נשארות.</p>' +
      '<span class="nw" id="st-new" hidden></span><p id="st-upd-t" aria-live="polite"></p><button class="btn" id="st-upd">🔄 עדכון מהאתר</button></section>' +
      '</div><main class="wrap"><div class="t-row"><h2 class="t">הכלים</h2>' + (ONE ? '' : '<button class="btn lt" id="od-b">↕️ סידור הכלים</button><button class="btn lt" id="od-r" hidden>↺ לסדר הרגיל</button><p id="od-t" hidden>גוררים כלי למקום שרוצים, או לוחצים על החיצים שלו. ⤒ מעביר אותו להתחלה. הסדר נשמר לבד, גם בחלון הצף.</p>') + '</div><div class="cards">' + cardsHtml() + '</div>' +
      '<details><summary>❔ איך זה עובד</summary><ol>' +
      '<li>שמים את הקובץ הזה <b>בתוך תיקייה</b> בדיסק און קי (למשל תיקייה בשם "אוצר למורה"), ופותחים אותו בלחיצה כפולה. הכי טוב בכרום או באדג\'.</li>' +
      '<li>בפעם הראשונה לוחצים "💾 חיבור לתיקייה בדיסק", בוחרים את התיקייה שבה נמצא הקובץ, ומאשרים (בחלון שנפתח: "בחירת תיקייה", ואחר כך "עריכת קבצים" או "שמירת השינויים").</li>' +
      '<li>מעכשיו רשימות התלמידים, הנקודות, סידור הישיבה, התורנים וכל השאר נשמרים גם בקובץ <bdi dir="ltr">' + DATA_FILE + '</bdi> שליד הקובץ הזה. לא למחוק אותו.</li>' +
      '<li>במחשב אחר פותחים את אותו קובץ מהדיסק, והכל כבר שם. כדי שגם השינויים במחשב החדש יישמרו בדיסק, לוחצים שם פעם אחת "💾 חיבור לתיקייה בדיסק".</li>' +
      '<li>בתוך כל כלי, הכפתור "א" שבפינה למטה מחזיר לכאן, מציף את הכלי מעל כל מסך, מראה אם הכל נשמר (נקודה ירוקה), ומעדכן מהאתר.</li>' +
      '<li>"🪟 להציף מעל הכל" עובד בכרום ובאדג\'. פותחים מצגת בפאוורפוינט כרגיל, והכלים נשארים מעליה. כלי שהתחיל לפעול (למשל השעון) ממשיך גם כשעוברים לכלי אחר בחלון. אם סוגרים את הדף הזה, גם החלון הצף נסגר.</li>' +
      '<li>"↕️ סידור הכלים" (מעל הכלים) מסדר אותם לפי מה שנוח לכם. הסדר נשמר גם על הדיסק.</li>' +
      '<li>מצגת פאוורפוינט נפתחת כאן בלי הנפשות: כל שקופית מופיעה שלמה. כדי לראות הנפשות פותחים אותה בפאוורפוינט ומציפים מעליה את הכלים. מסמך וורד לא נפתח בדפדפן: שומרים אותו כ־PDF.</li>' +
      '<li>מה שצריך אינטרנט (ייבוא כיתה מאזור התלמיד, שמירה בענן, בינה מלאכותית, שליחת משימה) עובד רק כשיש חיבור.</li></ol></details>' +
      '</main><footer>אוצר למורה · <a href="' + SITE + '/" target="_blank" rel="noopener">otzar-hamelamed.github.io</a></footer>' +
      '<div id="off-tool" hidden><iframe id="off-frame" title="כלי" allow="fullscreen *; autoplay *; clipboard-write *; microphone *"></iframe></div>' +
      '<div id="off-files" hidden><div id="fl-bar"></div><div id="fl-view"></div></div>');
    document.addEventListener('DOMContentLoaded', function () {
      var t = document.getElementById('st-save-t'), b = document.getElementById('st-save-b'), u = document.getElementById('st-upd'), ut = document.getElementById('st-upd-t'), nw = document.getElementById('st-new');
      var wrapT = document.getElementById('off-tool'), frame = document.getElementById('off-frame'), P = pill(!ONE), open = '';
      function render() {
        var c = connected(), d = dirty(), n = Object.keys(snapshot()).length;
        if (c) { t.innerHTML = '<span class="ok">✓ מחובר לתיקייה בדיסק.</span> כל שינוי בכלים נשמר גם על הדיסק, ועובר איתו לכל מחשב.' + (diskAt ? ' נשמר לאחרונה ב־' + esc(new Date(diskAt).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })) + '.' : ''); b.textContent = '💾 לשמור עכשיו'; }
        else if (!FS) { t.innerHTML = 'בדפדפן הזה אי אפשר לשמור ישר בדיסק. אפשר להוריד את הנתונים לקובץ ולהעביר אותו לתיקייה של הכלים בדיסק. (בכרום או באדג\' זה נשמר לבד.)'; b.textContent = '💾 שמירת הנתונים לקובץ'; }
        else if (perm === 'prompt') { t.innerHTML = (d ? '<span class="warn">יש שינויים שנשמרו רק במחשב הזה.</span> ' : '') + 'לוחצים כדי להמשיך לשמור בתיקייה בדיסק.'; b.textContent = '💾 להמשיך לשמור בדיסק'; }
        else { t.innerHTML = (d ? '<span class="warn">כרגע הנתונים נשמרים רק במחשב הזה.</span> ' : (disk ? '<span class="ok">✓ הנתונים נטענו מהדיסק.</span> ' : '')) + 'כדי שרשימות התלמידים יישמרו על הדיסק ויעברו לכל מחשב, מחברים פעם אחת את התיקייה שבה נמצא הקובץ.' + (n ? '' : ' (עדיין אין רשימות.)'); b.textContent = '💾 חיבור לתיקייה בדיסק'; }
        u.disabled = busy;
        if (newer) { nw.hidden = false; nw.textContent = '✨ יש באתר עדכון' + (newer.girsa && newer.girsa !== O.girsa ? ' (גרסה ' + newer.girsa + ')' : '') + (newer.add.length ? ': ' + newer.add.map(function (x) { return x.icon + ' ' + x.title; }).join(', ') : ''); }
      }
      // פתיחת כלי לפי #שם (גם אחרי רענון), וחזרה לרשימה בכפתור "חזור" של הדפדפן
      function route() {
        var id = decodeURIComponent(location.hash.slice(1));
        if (!O.T[id] && ONE) id = O.tools[0].id;
        if (!O.T[id] && !(id === 'kovetz' && files.length)) id = '';
        if (id === open) return;
        open = id;
        filesW.hidden = id !== 'kovetz'; if (id !== 'kovetz') clearView();
        if (id === 'kovetz') { frame.src = 'about:blank'; wrapT.hidden = true; document.body.classList.add('in-tool'); P.show(false); showFile(startAt); return; }
        var tl = O.tools.filter(function (x) { return x.id === id; })[0];
        if (id) { frame.src = '?kli=' + encodeURIComponent(id); wrapT.hidden = false; document.body.classList.add('in-tool'); document.title = tl.title + ' - אוצר למורה'; P.set(tl); P.show(true); setTimeout(function () { try { frame.focus(); } catch (e) { /* */ } }, 300); }
        else { frame.src = 'about:blank'; wrapT.hidden = true; document.body.classList.remove('in-tool'); document.title = 'כלי המורה - אוצר למורה'; P.show(false); }
      }
      /* סידור הכלים: גרירה, או חיצים לכל כלי */
      var od = document.getElementById('od-b'), grid = document.querySelector('.cards'), edit = false, mv = null;
      function drawCards() {
        grid.innerHTML = cardsHtml(); grid.classList.toggle('ed', edit);
        if (edit) [].forEach.call(grid.children, function (c, i, all) {
          c.draggable = false;
          var s = document.createElement('div'); s.className = 'mvs';
          s.innerHTML = '<button data-m="first" title="להתחלה" aria-label="להעביר להתחלה"' + (i ? '' : ' disabled') + '>⤒</button><button data-m="-1" title="מקום אחד קודם" aria-label="מקום אחד קודם"' + (i ? '' : ' disabled') + '>→</button><span title="לגרור מכאן" aria-hidden="true">⠿</span><button data-m="1" title="מקום אחד הלאה" aria-label="מקום אחד הלאה"' + (i < all.length - 1 ? '' : ' disabled') + '>←</button>';
          c.appendChild(s);
        });
      }
      function keepOrder(ids) { if (ids) ls.set(ORDER, JSON.stringify(ids)); else ls.del(ORDER); document.getElementById('od-r').hidden = !(sortTools() && edit); }
      var idsNow = function () { return [].map.call(grid.children, function (c) { return c.dataset.id; }); };
      if (od) {
        od.onclick = function () { edit = !edit; od.textContent = edit ? '✓ סיום הסידור' : '↕️ סידור הכלים'; od.classList.toggle('lt', !edit); document.getElementById('od-t').hidden = !edit; document.getElementById('od-r').hidden = !(edit && ls.get(ORDER)); drawCards(); };
        document.getElementById('od-r').onclick = function () { keepOrder(null); drawCards(); };
        grid.addEventListener('click', function (e) {
          if (!edit) return; e.preventDefault();
          var b = e.target.closest('[data-m]'); if (!b) return;
          var id = b.closest('.card').dataset.id, ids = idsNow(), i = ids.indexOf(id), m = b.dataset.m; ids.splice(i, 1);
          ids.splice(m === 'first' ? 0 : i + +m, 0, id); keepOrder(ids); drawCards();
          var c = [].filter.call(grid.children, function (x) { return x.dataset.id === id; })[0], nb = c.querySelector('[data-m="' + m + '"]:not(:disabled)') || c.querySelector('button:not(:disabled)');
          nb.focus();
        });
        grid.addEventListener('pointerdown', function (e) {
          if (!edit || e.button || e.target.closest('button') || (e.pointerType === 'touch' && !e.target.closest('.mvs span'))) return;
          mv = e.target.closest('.card'); if (!mv) return;
          e.preventDefault(); mv.classList.add('mv');
        });
        window.addEventListener('pointermove', function (e) {
          if (!mv) return;
          if (e.clientY < 60) window.scrollBy(0, -14); else if (e.clientY > innerHeight - 60) window.scrollBy(0, 14);
          var el = document.elementFromPoint(e.clientX, e.clientY), o = el && el.closest && el.closest('.card');
          if (!o || o === mv || o.parentNode !== grid) return;
          // עוברים לפני הכרטיס או אחריו רק כשהעכבר כבר בצד השני שלו, כדי שלא יקפצו הלוך ושוב
          var r = o.getBoundingClientRect(), after = [].indexOf.call(grid.children, o) > [].indexOf.call(grid.children, mv), half = r.left + r.width / 2;
          var sameRow = Math.abs(r.top - mv.getBoundingClientRect().top) < 5;
          if (sameRow && (after ? e.clientX > half : e.clientX < half)) return;
          grid.insertBefore(mv, after ? o.nextSibling : o);
        });
        var drop = function () { if (!mv) return; mv = null; keepOrder(idsNow()); drawCards(); };
        window.addEventListener('pointerup', drop); window.addEventListener('pointercancel', drop);
      }
      /* קבצים מהמחשב: נשארים בזיכרון של הדף עד שסוגרים אותו, ולא נשמרים בשום מקום */
      var files = [], cur = -1, blobUrl = '', filesW = document.getElementById('off-files'), bar = document.getElementById('fl-bar'), view = document.getElementById('fl-view'), pick = document.getElementById('fl-in');
      var closeM = null, turn = 0;
      function clearView() { turn++; if (closeM) { closeM(); closeM = null; } view.textContent = ''; if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = ''; } }
      function kind(f) {
        var x = (/\.([a-z0-9]+)$/i.exec(f.name) || ['', ''])[1].toLowerCase();
        if (f.type === 'application/pdf' || x === 'pdf') return 'pdf';
        if (/^(pptx|ppsx|pptm|ppsm)$/.test(x) && O.A['/assets/js/matzeget.js']) return 'pptx';
        if (/^(pptx?|ppsx?|docx?|xlsx?|odp|odt)$/.test(x)) return 'office';
        if (/^image\/(png|jpe?g|gif|webp|svg|bmp|avif)/.test(f.type)) return 'img';
        if (/^video\//.test(f.type)) return 'video';
        if (/^audio\//.test(f.type)) return 'audio';
        if (x === 'txt') return 'txt';
        return '';
      }
      function cant(f, k) {
        view.innerHTML = '<div class="no"><h2>' + (k ? 'קובץ כזה לא נפתח בתוך הדפדפן' : 'הדפדפן לא יודע להציג את הקובץ הזה') + '</h2><p><bdi>' + esc(f.name) + '</bdi></p>' +
          '<p>' + (k ? 'פותחים אותו במחשב כרגיל, ומציפים מעליו את הכלים. אפשר גם לשמור אותו שם כ־PDF ולפתוח כאן את ה־PDF.' + (/\.pps?$/i.test(f.name) ? ' מצגת בפורמט ישן (ppt) נפתחת כאן אחרי ששומרים אותה בפאוורפוינט בסוג הרגיל (pptx).' : '') : 'אפשר לפתוח אותו במחשב כרגיל, ולהציף מעליו את הכלים.') + '</p><button class="btn gold" data-f="float">🪟 להציף את הכלים מעל הכל</button></div>';
      }
      function showFile(i) {
        clearView(); cur = i; var f = files[i]; if (!f) return;
        document.title = f.name + ' - אוצר למורה';
        bar.innerHTML = '<button data-f="home">🏠 לכל הכלים</button><button data-f="float">🪟 להציף כלים</button><button data-f="add">📂 עוד קובץ</button>' +
          files.map(function (x, n) { return '<button data-n="' + n + '" class="' + (n === i ? 'on' : '') + '" title="' + esc(x.name) + '"><bdi>' + esc(x.name) + '</bdi></button>'; }).join('') + '<span class="sp"></span><button data-f="fs">⛶ מסך מלא</button>';
        var k = kind(f), el;
        if (!k || k === 'office') return cant(f, k);
        if (k === 'pptx') {
          var me = turn;
          if (!window.MATZEGET) { var sc = document.createElement('script'); sc.textContent = O.A['/assets/js/matzeget.js']; document.head.appendChild(sc); }
          window.MATZEGET.show(view, f).then(function (c) { if (me !== turn) c(); else closeM = c; }, function () { if (me === turn) cant(f, 'office'); });
          return;
        }
        if (k === 'txt') { el = document.createElement('pre'); el.dir = 'auto'; view.appendChild(el); f.text().then(function (t) { el.textContent = t; }); return; }
        blobUrl = URL.createObjectURL(k === 'pdf' && f.type !== 'application/pdf' ? new Blob([f], { type: 'application/pdf' }) : f);
        el = document.createElement({ pdf: 'iframe', img: 'img', video: 'video', audio: 'audio' }[k]);
        if (k === 'img') el.alt = f.name; else el.title = f.name;
        if (k === 'video' || k === 'audio') el.controls = true;
        if (k !== 'pdf') el.onerror = function () { if (cur === i) cant(f, ''); };
        el.src = blobUrl + (k === 'pdf' ? '#navpanes=0&view=FitH' : '');
        view.appendChild(el);
      }
      function addFiles(list) {
        var a = [].slice.call(list || []); if (!a.length) return;
        var first = files.length; files = files.concat(a);
        if (open === 'kovetz') showFile(first); else { startAt = first; location.hash = 'kovetz'; }
      }
      var startAt = 0;
      document.getElementById('st-float').onclick = function () { floatTools(''); };
      document.getElementById('st-file').onclick = function () { pick.click(); };
      pick.onchange = function () { addFiles(pick.files); pick.value = ''; };
      filesW.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.n) showFile(+b.dataset.n);
        if (b.dataset.f === 'home') location.hash = '';
        if (b.dataset.f === 'float') floatTools('');
        if (b.dataset.f === 'add') pick.click();
        if (b.dataset.f === 'fs') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () {}); }
      });
      var hasF = function (e) { return e.dataTransfer && [].indexOf.call(e.dataTransfer.types, 'Files') >= 0; };
      window.addEventListener('dragover', function (e) { if (hasF(e)) { e.preventDefault(); document.body.classList.add('drag'); } });
      window.addEventListener('dragleave', function (e) { if (!e.relatedTarget) document.body.classList.remove('drag'); });
      window.addEventListener('drop', function (e) { if (hasF(e)) { e.preventDefault(); document.body.classList.remove('drag'); addFiles(e.dataTransfer.files); } });
      window.addEventListener('hashchange', route); route();
      subs.push(render); render();
      b.onclick = function () { if (connected()) save().then(function (ok) { msg(ok ? '✓ נשמר על הדיסק' : 'לא הצלחתי לשמור. האם הדיסק עדיין מחובר?'); }); else connect(); };
      u.onclick = function () { update(function (x) { ut.textContent = x; }); };
      watch(); loadHandle(); checkNew();
    });
  }
})();
