// מחשב של תלמיד: מציג מה שהמורה קבע בלשונית "מחשבי הכיתה", ושואל כל כמה שניות אם יש הוראה חדשה.
// הדף הזה נשאר פתוח כל הזמן. כל השאר נפתח במסגרת בתוכו, ולכן שום קישור לא יכול להחליף אותו.
(function () {
  const $ = id => document.getElementById(id);
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const { api: API, kelim: KELIM } = window.TCH;
  const EVERY = 4000, SLOW = 9000;

  const kod = new URLSearchParams(location.search).get('k') || get('tch_kod') || '';
  if (kod) put('tch_kod', kod);
  let id = get('tch_id');
  if (!/^[a-z0-9]{12}$/.test(id || '')) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
    put('tch_id', id);
  }
  let name = get('tch_n') || '';
  let since = 0, outDone = 0;       // מתי נפתח הדף, ומתי התלמיד הוצא מהחשבון (לפי השעון של השרת)
  let cur = null, frame = null, home = '', fails = 0, dark = false;

  /* ---------- מה מוצג ---------- */
  const slash = p => p.replace(/\/?$/, '/');
  // הוראה → כתובת במסגרת
  function srcOf(c) {
    if (c.m === 'site') return '/';
    if (c.m === 'talmid') return '/talmid/?embed=1';
    if (c.m === 'task') return '/talmid/?embed=1&mesima=' + encodeURIComponent(c.k);
    if (c.m !== 'url') return '';
    const u = new URL(c.u, location.origin), file = KELIM[slash(u.pathname)];
    if (file) return file + (u.search ? (file.includes('?') ? '&' : '?') + u.search.slice(1) : '') + u.hash;
    if (/^\/(sifriya|chiddushim|mesimot)\//.test(u.pathname)) u.searchParams.set('embed', '1');
    return u.pathname + u.search + u.hash;
  }
  // לאן מותר לעבור במסגרת הראשית
  function allowed(path) {
    if (/^\/(tachana|talmid\/more)(\/|$)/.test(path)) return false;
    if (cur.m === 'site') return true;
    if (cur.m === 'url') return path === new URL(home, location.origin).pathname;
    return slash(path) === '/talmid/';
  }

  function show(c) {
    const key = JSON.stringify([c.m, c.k, c.u]);
    if (cur && cur.key === key) return;
    cur = Object.assign({ key }, c);
    // מסגרת חדשה ולא כתובת חדשה: כך משימה פתוחה לא עוצרת את המעבר בשאלה "לצאת מהדף?"
    $('tch-frame').textContent = ''; frame = null;
    home = srcOf(c);
    $('tch-wait').hidden = !!home;
    if (!home) return;
    frame = document.createElement('iframe');
    frame.src = home;
    frame.title = c.t || 'אוצר למורה';
    frame.allow = 'fullscreen; autoplay';
    $('tch-frame').append(frame);
    if (dark) frame.inert = true; else frame.addEventListener('load', () => { if (!dark && frame) frame.focus(); }, { once: true });
  }

  function setDark(on, text) {
    const el = $('tch-dark');
    el.textContent = on ? text || '' : '';
    if (on === dark) return;
    dark = on;
    el.hidden = !on;
    if (frame) frame.inert = on;
    if (on) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      eachWin(w => w.document.querySelectorAll('audio,video').forEach(m => m.pause()));
      el.focus();
    } else if (frame) frame.focus();
  }
  document.addEventListener('keydown', e => { if (dark) { e.preventDefault(); e.stopPropagation(); } }, true);

  let msgT = 0;
  function msg(t) { const el = $('tch-msg'); el.textContent = t; el.hidden = false; clearTimeout(msgT); msgT = setTimeout(() => { el.hidden = true; }, 3500); }

  /* ---------- שמירה על התלמיד בתוך האתר ---------- */
  // כל המסגרות של האתר עצמו (גם מסגרת בתוך מסגרת)
  function eachWin(fn) {
    const walk = w => {
      try { if (!w.document) return; } catch (e) { return; }   // מסגרת מאתר אחר (למשל מצגת בדרייב)
      try { fn(w); } catch (e) {}
      for (let i = 0; i < w.frames.length; i++) walk(w.frames[i]);
    };
    if (frame && frame.contentWindow) walk(frame.contentWindow);
  }
  function go(href, w) {
    let u; try { u = new URL(href, w.document.baseURI); } catch (e) { return; }
    if (u.origin !== location.origin) return msg('הקישור הזה יוצא מהאתר, ולכן הוא סגור עכשיו.');
    if (!allowed(u.pathname)) return msg('הדף הזה סגור עכשיו. ממשיכים במה שהמורה פתח.');
    frame.contentWindow.location.href = u.href;
  }
  function onClick(e) {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || !frame) return;
    const w = a.ownerDocument.defaultView, raw = a.getAttribute('href');
    if (raw[0] === '#' || /^javascript:/i.test(raw)) return;
    const stop = t => { e.preventDefault(); e.stopPropagation(); if (t) msg(t); };
    if (a.hasAttribute('download') || !/^https?:$/.test(a.protocol)) return stop('אי אפשר להוריד קבצים במחשב הזה.');
    const inMain = w === frame.contentWindow, out = /^_(blank|top|parent)$/i.test(a.target) || (a.target && a.target !== '_self');
    if (out || a.origin !== location.origin || (inMain && !allowed(a.pathname) && a.pathname !== w.location.pathname)) { stop(); go(a.href, w); }
  }
  function guard() {
    if (!frame) return;
    eachWin(w => {
      if (w.__tch) return;
      w.__tch = true;
      w.document.addEventListener('click', onClick, true);
      w.open = href => { if (href) go(String(href), w); return null; };
      if (dark) w.document.querySelectorAll('audio,video').forEach(m => m.pause());
    });
    // מעבר שלא דרך קישור: חוזרים למה שהמורה פתח
    let path = null;
    try { path = frame.contentWindow.location.pathname; } catch (e) {}
    if (path === 'blank') return;   // המסגרת עוד נטענת
    if (path === null || !allowed(path)) { const c = cur; cur = null; show(c); }
  }
  setInterval(guard, 500);

  /* ---------- מה לספר למורה ---------- */
  function student() { try { return (JSON.parse(sessionStorage.getItem('otzar_talmid') || 'null') || {}).u || ''; } catch (e) { return ''; } }
  function place() {
    if (!frame) return 'מסך המתנה';
    let t = ''; try { t = frame.contentDocument.title; } catch (e) {}
    return cur.m === 'site' ? 'סיור: ' + (t.split('|')[0].trim() || 'האתר') : cur.t || t.split('|')[0].trim();
  }

  function release(path) {
    $('tch-frame').textContent = ''; frame = null;   // קודם סוגרים את המשימה, כדי שלא תעצור את היציאה
    setDark(false);
    location.replace(path);
  }

  /* ---------- שאלה לשרת ---------- */
  async function ask() {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(API, { method: 'POST', signal: ctl.signal, body: JSON.stringify({ action: 'tachana', kod, id, n: name, u: student(), p: place(), since }) });
      return await r.json();
    } finally { clearTimeout(t); }
  }
  async function tick() {
    let wait = EVERY;
    try {
      const j = await ask();
      fails = 0; $('tch-net').hidden = true;
      if (!j.ok) {
        $('tch-text').textContent = j.error === 'פעולה לא מוכרת' ? 'צריך לעדכן את הקוד בגוגל. קוראים למורה.' : j.error || 'משהו השתבש. קוראים למורה.';
        wait = SLOW;
      } else {
        if (!since) since = j.now;
        if (j.out) return release(j.out);
        if (j.n && j.n !== name) { name = j.n; put('tch_n', name); }
        if (j.o && j.o > outDone) {
          outDone = j.o;
          try { sessionStorage.removeItem('otzar_talmid'); } catch (e) {}
          if (cur && /^(task|talmid)$/.test(cur.m)) cur = null;   // פותחים מחדש את מסך הכניסה
        }
        show(j.c || { m: 'wait' });
        setDark(!!j.d, j.x);
        $('tch-text').textContent = 'עוד רגע המורה יפתח לכם את השיעור.';
        nameUi();
      }
    } catch (e) {
      // אין חיבור: נשארים על מה שמוצג, וממשיכים לנסות
      if (++fails > 2) $('tch-net').hidden = false;
      wait = Math.min(SLOW, EVERY + fails * 1500);
    }
    setTimeout(tick, wait + Math.random() * 800);
  }

  function nameUi() {
    if (document.activeElement !== $('tch-n')) $('tch-num').hidden = !!name;
    $('tch-name').textContent = name;
  }
  $('tch-num').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('tch-n').value.trim();
    if (!v) return;
    name = v; put('tch_n', v); $('tch-n').blur(); nameUi();
  });

  if (!kod || !API) $('tch-text').textContent = 'המחשב הזה עוד לא מחובר לכיתה. קוראים למורה.';
  else tick();
})();
