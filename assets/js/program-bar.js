// סרגל האתר בתוך התוכנות: פרקים מוכנים, מסך מלא וחזרה לאתר.
// נטען בסוף דף התוכנה ואינו משנה את התוכנה עצמה.
(function () {
  const me = document.currentScript;
  // ארגז הכלים למלמד (גלגל, שעון, נקודות...) בחלון מעל התוכנה
  if (!window.Argaz) { const a = document.createElement('script'); a.src = '/assets/js/argaz.js'; document.head.appendChild(a); }
  // סטטיסטיקה פרטית בדפי התוכנות (בדף עטיפה של כלי - הדף עצמו כבר טוען אותה)
  if (!document.querySelector('script[src="/assets/js/stats.js"]')) { const s = document.createElement('script'); s.src = '/assets/js/stats.js'; s.async = true; document.head.appendChild(s); }
  const KIND = ['mishna', 'gemara', 'tool'].includes(me && me.dataset.kind) ? me.dataset.kind : 'mishna';
  const IS_TOOL = KIND === 'tool';
  const BACK = (me && me.dataset.back) || '/';
  const NAME = KIND === 'gemara' ? 'היכל הגמרא' : 'היכל המשנה';
  const UNIT = KIND === 'gemara' ? 'סוגיות' : 'פרקים';

  // ---------- עיצוב ----------
  const css = `
  #ob-bar{position:fixed;bottom:12px;left:12px;z-index:2147483000;display:flex;gap:6px;direction:rtl;font-family:Assistant,Arial,sans-serif}
  #ob-bar button,#ob-bar a,#ob-panel button,#ob-panel a{all:unset;box-sizing:border-box;cursor:pointer;font-family:Assistant,Arial,sans-serif}
  #ob-bar .ob-b{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:6px 14px;border-radius:12px;background:rgba(52,28,8,.88);color:#f5e8c4;
    border:1px solid #b8892f;font-size:16px;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,.35);opacity:.9}
  #ob-bar .ob-b:hover{opacity:1;background:#5a3414}
  #ob-bar .ob-b.ob-gold{background:#b8892f;color:#fff;border-color:#e6cc85}
  #ob-bar .ob-logo{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:4px 12px 4px 6px;border-radius:12px;background:rgba(52,28,8,.88);color:#e6cc85;
    border:1px solid #b8892f;box-shadow:0 4px 14px rgba(0,0,0,.35);font:900 18px "Frank Ruhl Libre",serif;opacity:.9}
  #ob-bar .ob-logo:hover{opacity:1;background:#5a3414}
  #ob-bar .ob-mark{width:34px;height:34px;border-radius:9px;display:grid;place-items:center;background:#f5e8c4;color:#5a3414;font-size:23px;box-shadow:inset 0 0 0 2px #b8892f}
  @media (max-width:640px){#ob-bar .ob-t{display:none}#ob-bar .ob-b{padding:6px 12px}#ob-bar .ob-logo{padding:4px}}
  #ob-shade{position:fixed;inset:0;z-index:2147483001;background:rgba(20,10,2,.6);display:none;align-items:center;justify-content:center;padding:16px}
  #ob-shade.on{display:flex}
  #ob-panel{direction:rtl;width:min(620px,100%);max-height:88vh;display:flex;flex-direction:column;background:#fffaf0;color:#2b1a0e;border-radius:16px;
    border:2px solid #b8892f;box-shadow:0 20px 60px rgba(0,0,0,.5);font-family:Assistant,Arial,sans-serif;font-size:17px;line-height:1.5;overflow:hidden}
  #ob-panel .ob-h{display:flex;align-items:center;gap:10px;padding:14px 18px;background:linear-gradient(180deg,#5a3414,#341c08);color:#e6cc85}
  #ob-panel .ob-h b{flex:1;font-size:22px;font-family:"Frank Ruhl Libre",serif}
  #ob-panel .ob-x{font-size:26px;line-height:1;padding:4px 10px;color:#f5e8c4}
  #ob-panel .ob-s{margin:12px 18px 4px;padding:10px 14px;border:1px solid #e2d3b3;border-radius:10px;font:inherit;background:#fff;color:#2b1a0e}
  #ob-panel .ob-list{overflow:auto;padding:4px 18px 18px}
  #ob-panel .ob-m{margin:14px 0 6px;font-weight:700;color:#5a3414;font-size:19px;border-bottom:1px solid #e2d3b3}
  #ob-panel .ob-r{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border:1px solid #e2d3b3;border-radius:10px;margin-top:6px;background:#fff}
  #ob-panel .ob-n{flex:1;min-width:140px;font-weight:700}
  #ob-panel .ob-load{background:#5a3414;color:#f5e8c4;padding:6px 16px;border-radius:9px;font-weight:700;min-height:40px;display:inline-flex;align-items:center}
  #ob-panel .ob-load:hover{background:#341c08}
  #ob-panel .ob-sm{padding:6px 10px;border-radius:9px;border:1px solid #b8892f;color:#5a3414;font-size:15px;min-height:40px;display:inline-flex;align-items:center}
  #ob-panel .ob-sm:hover{background:#f5e8c4}
  #ob-panel .ob-e{padding:26px;text-align:center;color:#6b5641}
  #ob-msg{position:fixed;bottom:70px;left:50%;transform:translateX(-50%);z-index:2147483002;background:#341c08;color:#f5e8c4;border:1px solid #b8892f;
    padding:10px 20px;border-radius:10px;font:600 17px Assistant,Arial,sans-serif;direction:rtl;opacity:0;transition:opacity .25s;pointer-events:none}
  #ob-msg.on{opacity:1}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // ---------- כלים ----------
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const idOf = p => (p.file || '').split('/').pop().replace(/\.json$/i, '');
  // סמל האתר בפינת הסרגל, בכל תוכנה ומשחק
  const LOGO = `<a class="ob-logo" href="/" title="אוצר המלמד - לדף הבית"><span class="ob-mark">א</span><span class="ob-t">אוצר המלמד</span></a>`;
  const linkOf = id => location.origin + location.pathname + '?perek=' + encodeURIComponent(id);
  function msg(t) {
    let el = document.getElementById('ob-msg');
    if (!el) { el = document.createElement('div'); el.id = 'ob-msg'; document.body.appendChild(el); }
    el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 3000);
  }
  function copy(url) {
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(() => msg('הקישור הועתק'), () => prompt('העתיקו את הקישור:', url));
    else prompt('העתיקו את הקישור:', url);
  }

  // ---------- כלי כללי (תוכנה בתוך מסגרת): רק מסך מלא, שיתוף וחזרה ----------
  if (IS_TOOL) {
    const bar = document.createElement('div'); bar.id = 'ob-bar';
    bar.innerHTML = `<button class="ob-b ob-gold" data-a="argaz" title="כלים למלמד: גלגל, שעון, נקודות ועוד">🧰<span class="ob-t">כלים</span></button>
      <button class="ob-b" data-a="fs" title="מסך מלא">⛶<span class="ob-t ob-fs">מסך מלא</span></button>
      <button class="ob-b" data-a="wa" title="שיתוף בווטסאפ">💬<span class="ob-t">שיתוף</span></button>
      <a class="ob-b" href="${BACK}" title="חזרה לרשימת התוכנות">🏠<span class="ob-t">לכל התוכנות</span></a>
      ${LOGO}`;
    document.body.appendChild(bar);
    bar.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'argaz') { if (window.Argaz) window.Argaz.toggle(); return; }
      if (b.dataset.a === 'wa') window.open('https://wa.me/?text=' + encodeURIComponent(((me && me.dataset.title) || document.title) + '\n' + location.href), '_blank', 'noopener');
      else toggleFs();
    });
    const fsLabel = () => { const s = bar.querySelector('.ob-fs'); if (s) s.textContent = fsEl() ? 'יציאה ממסך מלא' : 'מסך מלא'; };
    document.addEventListener('fullscreenchange', fsLabel); document.addEventListener('webkitfullscreenchange', fsLabel);
    return;
  }

  // ---------- חיבור לתוכנה: הוספת פרק לספרייה של התוכנה ומעבר אליו ----------
  const app = {
    has(id) {
      return KIND === 'mishna' ? !!lib[id] : !!sugyaLibrary[id];
    },
    add(id, data, title) {
      const meta = { name: title, created: new Date().toISOString(), fromSite: true };
      if (KIND === 'mishna') {
        const d = makeSafe(data); d.meta = meta; lib[id] = d; saveLib(lib); switchTo(id);
      } else {
        try { persistActiveSugya(); } catch (e) {}
        const d = makeSafeSugya(data); d.meta = meta; sugyaLibrary[id] = d; saveLibraryRaw(sugyaLibrary); switchActiveSugya(id);
      }
    },
    open(id) {
      if (KIND === 'mishna') switchTo(id); else switchActiveSugya(id);
    }
  };

  let list = null;
  function getList() {
    if (list) return Promise.resolve(list);
    return fetch('/perakim/' + KIND + '.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); })
      .then(d => (list = Array.isArray(d) ? d : []));
  }
  function loadPerek(p, fresh) {
    const id = 'site_' + idOf(p);
    if (!fresh && app.has(id)) { app.open(id); setUrl(id); return Promise.resolve(); }
    return fetch(p.file, { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); })
      .then(data => { app.add(id, data, p.masechet ? p.masechet + ' ' + p.title : p.title); setUrl(id); })
      .catch(() => msg('לא הצלחתי לטעון את הפרק. בדקו את החיבור לאינטרנט.'));
  }
  function setUrl(id) { try { history.replaceState(null, '', '?perek=' + encodeURIComponent(id.replace(/^site_/, ''))); } catch (e) {} }

  // ---------- חלון "פרקים מוכנים" ----------
  const shade = document.createElement('div'); shade.id = 'ob-shade';
  shade.innerHTML = `<div id="ob-panel" role="dialog" aria-label="${UNIT} מוכנים">
    <div class="ob-h"><b>📚 ${UNIT} מוכנים</b><button class="ob-x" aria-label="סגור">✕</button></div>
    <input class="ob-s" type="search" placeholder="חיפוש מסכת או פרק...">
    <div class="ob-list"><div class="ob-e">טוען...</div></div></div>`;
  document.body.appendChild(shade);
  const box = shade.querySelector('.ob-list'), search = shade.querySelector('.ob-s');

  function render() {
    const q = search.value.trim();
    const items = (list || []).filter(p => !q || ((p.masechet || '') + ' ' + p.title).includes(q));
    if (!items.length) { box.innerHTML = `<div class="ob-e">${q ? 'לא נמצאו ' + UNIT + ' מתאימים.' : 'עדיין אין כאן ' + UNIT + '.'}</div>`; return; }
    const groups = {};
    items.forEach(p => { const m = p.masechet || 'כללי'; (groups[m] = groups[m] || []).push(p); });
    box.innerHTML = Object.keys(groups).map(m => `<div class="ob-m">מסכת ${esc(m)}</div>` + groups[m].map(p => {
      const i = list.indexOf(p);
      const inLib = app.has('site_' + idOf(p));
      return `<div class="ob-r"><span class="ob-n">${esc(p.title)}</span>
        <button class="ob-load" data-i="${i}">${inLib ? 'פתח' : 'טען'}</button>
        ${inLib ? `<button class="ob-sm" data-fresh="${i}" title="טוען שוב מהאתר. שינויים שעשיתם בפרק הזה יוחלפו">טען מחדש מהאתר</button>` : ''}
        <button class="ob-sm" data-copy="${i}">🔗 קישור</button>
        <button class="ob-sm" data-wa="${i}">ווטסאפ</button></div>`;
    }).join('')).join('');
  }
  function openPanel() {
    shade.classList.add('on'); search.value = '';
    getList().then(render).catch(() => { box.innerHTML = '<div class="ob-e">לא הצלחתי לטעון את הרשימה. בדקו את החיבור לאינטרנט.</div>'; });
  }
  const close = () => shade.classList.remove('on');
  shade.addEventListener('click', e => {
    if (e.target === shade || e.target.closest('.ob-x')) return close();
    const b = e.target.closest('button'); if (!b) return;
    const p = list && list[+(b.dataset.i ?? b.dataset.fresh ?? b.dataset.copy ?? b.dataset.wa)]; if (!p) return;
    const id = idOf(p);
    if (b.dataset.i != null) { close(); loadPerek(p, false); }
    else if (b.dataset.fresh != null) {
      if (confirm('לטעון את הפרק מחדש מהאתר? שינויים שעשיתם בו יוחלפו.')) { close(); loadPerek(p, true); }
    }
    else if (b.dataset.copy != null) copy(linkOf(id));
    else if (b.dataset.wa != null) window.open('https://wa.me/?text=' + encodeURIComponent(NAME + ' - מסכת ' + (p.masechet || '') + ' ' + p.title + '\n' + linkOf(id)), '_blank', 'noopener');
  });
  search.addEventListener('input', render);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  // ---------- מסך מלא ----------
  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function toggleFs() {
    const d = document.documentElement;
    if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else { const f = d.requestFullscreen || d.webkitRequestFullscreen; if (f) f.call(d); else msg('הדפדפן הזה לא תומך במסך מלא. נסו F11.'); }
  }

  // ---------- הסרגל ----------
  const bar = document.createElement('div'); bar.id = 'ob-bar';
  bar.innerHTML = `<button class="ob-b ob-gold" data-a="perakim" title="${UNIT} מוכנים">📚<span class="ob-t">${UNIT} מוכנים</span></button>
    <button class="ob-b" data-a="argaz" title="כלים למלמד: גלגל, שעון, נקודות ועוד">🧰<span class="ob-t">כלים</span></button>
    <button class="ob-b" data-a="fs" title="מסך מלא">⛶<span class="ob-t ob-fs">מסך מלא</span></button>
    <a class="ob-b" href="/" title="חזרה לאתר">🏠<span class="ob-t">לאתר</span></a>
    ${LOGO}`;
  document.body.appendChild(bar);
  bar.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'argaz') { if (window.Argaz) window.Argaz.toggle(); return; }
    if (b.dataset.a === 'perakim') openPanel(); else toggleFs();
  });
  const fsLabel = () => { const t = bar.querySelector('.ob-fs'); if (t) t.textContent = fsEl() ? 'יציאה ממסך מלא' : 'מסך מלא'; };
  document.addEventListener('fullscreenchange', fsLabel); document.addEventListener('webkitfullscreenchange', fsLabel);

  // ---------- קישור קבוע: ?perek=שם-הקובץ ----------
  const want = new URLSearchParams(location.search).get('perek');
  if (want) {
    getList().then(l => {
      const p = l.find(x => idOf(x) === want);
      if (!p) return msg('הפרק בקישור לא נמצא באתר.');
      const id = 'site_' + want;
      const active = KIND === 'mishna' ? activeId : activeSugyaId;
      if (active !== id) loadPerek(p, false);
    }).catch(() => msg('לא הצלחתי לטעון את הפרק מהקישור.'));
  }
})();
