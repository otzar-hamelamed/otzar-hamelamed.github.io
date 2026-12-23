// ארגז הכלים למורה: כפתור "🧰 כלים" שפותח סרגל בצד המסך. התוכנה או המצגת מצטמצמות ונשארות גלויות לידו.
// כל כלי אפשר להוציא לחלון צף (שגוררים ומגדילים) או לחלון נפרד של הדפדפן (למשל למסך שני).
// בסרגל: עד 6 "הכלים שלי" ועוד כלים בלחיצה. המורה בוחר אילו כלים ובאיזה סדר, ויכול להוסיף כלי משלו (קישור).
// Argaz.toggle() / Argaz.open(tool | file) / Argaz.dock(tool) / Argaz.float(tool) / Argaz.win(tool)
(function () {
  if (window.Argaz) return;
  const me = document.currentScript;
  const FLOAT = me && me.dataset.float === '1';   // כפתור צף משלו (בדף הבית ובדפי הספרייה)
  if (document.documentElement.classList.contains('embed')) return; // בתוך משימה של תלמיד
  if (/[?&]task=1(&|$)/.test(location.search)) return;

  const LS = 'otzar_argaz_v2', SS = 'otzar_argaz_open';
  const read = (st, k) => { try { return JSON.parse(st.getItem(k)) || null; } catch (e) { return null; } };
  const write = (st, k, v) => { try { st.setItem(k, JSON.stringify(v)); } catch (e) {} };
  // fav = הכלים שבמסך הראשון (עד 6), order = הסדר, mine = כלים משלי, mode = איך לפתוח כלי, w = רוחב הסרגל
  const P = Object.assign({ fav: null, order: [], mine: [], mode: 'side', w: 0 }, read(localStorage, LS) || {});
  const save = () => write(localStorage, LS, P);
  const MAXFAV = 6;

  const css = `
  #ag-root{direction:rtl;font-family:Assistant,Arial,sans-serif}
  #ag-root [hidden]{display:none!important}   /* גם בתוך תוכנות, שאין בהן site.css: "עוד כלים" מוסתר עד שלוחצים */
  :where(#ag-root) button{all:unset;box-sizing:border-box;cursor:pointer;font-family:Assistant,Arial,sans-serif}
  :where(#ag-root) button:focus-visible{outline:3px solid #f0a92e;outline-offset:1px}
  #ag-float{position:fixed;bottom:12px;left:12px;z-index:2147483000;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:6px 14px;border-radius:12px;
    background:#b8892f;color:#fff;border:1px solid #e6cc85;font-size:16px;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,.35)}
  #ag-float:hover{background:#9c7325}
  /* הסרגל שבצד */
  #ag-dock{position:fixed;top:0;bottom:0;left:0;width:var(--ag-dock,380px);z-index:2147483004;display:none;flex-direction:column;background:#fffaf0;color:#2b1a0e;
    border-right:3px solid #b8892f;box-shadow:6px 0 24px rgba(0,0,0,.28);font-size:16px}
  #ag-dock.on{display:flex}
  #ag-dock .ag-dh{display:flex;align-items:center;gap:4px;padding:6px 8px 6px 6px;background:linear-gradient(180deg,#5a3414,#341c08);color:#e6cc85;flex:none}
  #ag-dock .ag-dh b{flex:1;font:700 19px "Frank Ruhl Libre",serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #ag-dock .ag-dh button{min-width:36px;height:36px;display:inline-grid;place-items:center;border-radius:8px;color:#f5e8c4;font-size:18px}
  #ag-dock .ag-dh button:hover{background:rgba(230,204,133,.2)}
  #ag-dock .ag-tabs{display:flex;gap:4px;padding:6px 6px 0;overflow-x:auto;flex:none;border-bottom:1px solid #e2d3b3;background:#f5ecd6;scrollbar-width:thin}
  #ag-dock .ag-tab{display:inline-flex;align-items:center;gap:5px;padding:6px 10px;border-radius:10px 10px 0 0;border:1px solid #e2d3b3;border-bottom:0;background:#efe3c6;
    font-weight:700;font-size:15px;white-space:nowrap;max-width:170px;color:#5a3414}
  #ag-dock .ag-tab span{overflow:hidden;text-overflow:ellipsis}
  #ag-dock .ag-tab.on{background:#fffaf0;color:#2b1a0e;box-shadow:0 2px 0 #fffaf0}
  #ag-dock .ag-tab i{font-style:normal;padding:0 4px;border-radius:6px;color:#8a6a45}
  #ag-dock .ag-tab i:hover{background:#e2d3b3;color:#2b1a0e}
  #ag-dock .ag-body{flex:1;min-height:0;position:relative}
  #ag-dock .ag-home{position:absolute;inset:0;overflow:auto;padding:12px}
  #ag-dock .ag-pane{position:absolute;inset:0;display:flex;flex-direction:column}
  #ag-dock .ag-pane[hidden],#ag-dock .ag-home[hidden]{display:none}
  #ag-dock .ag-pt{display:flex;align-items:center;gap:4px;padding:4px 6px;border-bottom:1px solid #e2d3b3;flex:none;flex-wrap:wrap}
  #ag-dock .ag-pt b{flex:1;min-width:100px;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #ag-dock .ag-pt button,#ag-root .ag-sbtn{padding:5px 9px;border-radius:8px;border:1px solid #d9c49a;color:#5a3414;font-size:14px;font-weight:700;background:#fff}
  #ag-dock .ag-pt button:hover,#ag-root .ag-sbtn:hover{background:#f5e8c4}
  #ag-dock .ag-pane iframe{flex:1;width:100%;border:0;background:#fff;display:block}
  #ag-dock .ag-grip{position:absolute;top:0;bottom:0;right:-7px;width:12px;cursor:ew-resize;touch-action:none}
  #ag-dock .ag-grip::after{content:"";position:absolute;top:50%;right:3px;width:5px;height:46px;margin-top:-23px;border-radius:4px;background:#b8892f;opacity:.7}
  #ag-root.drag iframe{pointer-events:none}
  #ag-root .ag-sec{font:700 18px "Frank Ruhl Libre",serif;color:#341c08;margin:2px 2px 8px;display:flex;align-items:center;gap:8px}
  #ag-root .ag-sec small{font:400 14px Assistant,Arial,sans-serif;color:#6b5641}
  #ag-root .ag-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}
  #ag-root .ag-i{display:flex;align-items:center;gap:8px;padding:10px;border:1px solid #e2d3b3;border-radius:12px;background:#fff;color:#2b1a0e;font-weight:700;font-size:16px;line-height:1.2}
  #ag-root .ag-i:hover{border-color:#b8892f;background:#f5e8c4}
  #ag-root .ag-i span{font-size:24px;flex:none}
  #ag-root .ag-more{display:block;width:100%;text-align:center;margin:10px 0 8px;padding:9px;border-radius:10px;border:1px dashed #b8892f;color:#5a3414;font-weight:700}
  #ag-root .ag-more:hover{background:#f5e8c4}
  #ag-root .ag-foot{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid #e2d3b3}
  #ag-root .ag-mode{margin-top:12px;font-size:15px;color:#4a3520;display:grid;gap:4px}
  #ag-root .ag-mode label{display:flex;gap:6px;align-items:center;cursor:pointer}
  #ag-root .ag-e{color:#6b5641;padding:10px}
  #ag-root .ag-row{display:flex;align-items:center;gap:6px;padding:7px 8px;border:1px solid #e2d3b3;border-radius:10px;background:#fff;margin-bottom:6px}
  #ag-root .ag-row .ag-n{flex:1;font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #ag-root .ag-row button{min-width:32px;height:32px;display:inline-grid;place-items:center;border-radius:8px;border:1px solid #e2d3b3;font-size:16px}
  #ag-root .ag-row button:hover{background:#f5e8c4}
  #ag-root .ag-row button.on{background:#f0a92e;border-color:#b8892f}
  #ag-root .ag-row button:disabled{opacity:.3;cursor:default}
  #ag-root .ag-f{display:grid;gap:8px}
  #ag-root .ag-f input{all:unset;box-sizing:border-box;padding:9px 12px;border:1px solid #d9c49a;border-radius:10px;background:#fff;font:inherit;color:#2b1a0e;width:100%}
  #ag-root .ag-f input:focus{outline:2px solid #f0a92e}
  #ag-root .ag-gold{padding:9px 16px;border-radius:10px;background:#5a3414;color:#f5e8c4;font-weight:700;text-align:center}
  #ag-root .ag-gold:hover{background:#341c08}
  #ag-root .ag-note{font-size:14px;color:#6b5641;line-height:1.45}
  /* חלון צף */
  .ag-win{position:fixed;z-index:2147483003;direction:ltr;display:flex;flex-direction:column;background:#fffaf0;border:2px solid #b8892f;border-radius:14px;
    box-shadow:0 16px 44px rgba(0,0,0,.45);overflow:hidden;resize:both;min-width:260px;min-height:200px;max-width:100vw;max-height:100vh;padding-bottom:10px}
  .ag-win .ag-h{direction:rtl;display:flex;align-items:center;gap:4px;padding:4px 6px 4px 10px;background:linear-gradient(180deg,#5a3414,#341c08);color:#e6cc85;cursor:move;user-select:none;touch-action:none;flex:none}
  .ag-win .ag-h b{flex:1;font:700 17px Assistant,Arial,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ag-win .ag-h button{min-width:34px;height:34px;display:inline-grid;place-items:center;border-radius:8px;color:#f5e8c4;font-size:17px}
  .ag-win .ag-h button:hover{background:rgba(230,204,133,.2)}
  .ag-win iframe{flex:1;width:100%;border:0;background:#fff;display:block}
  /* כשהסרגל פתוח: התוכנה מצטמצמת לידו ולא מוסתרת */
  html.ag-docked body{margin-left:var(--ag-dock)!important}
  html.ag-docked #tool{left:var(--ag-dock)!important;width:calc(100% - var(--ag-dock))!important}
  html.ag-docked #ob-bar,html.ag-docked #ag-float{left:calc(var(--ag-dock) + 12px)!important}
  @media (max-width:759px){#ag-dock{width:100%!important;border-right:0}#ag-dock .ag-grip{display:none}}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const root = document.createElement('div'); root.id = 'ag-root';
  root.innerHTML = `<div id="ag-dock" role="complementary" aria-label="כלים למורה">
      <div class="ag-dh"><b>🧰 כלים למורה</b><button data-d="hd" title="הדרכה: איך משתמשים בכלים">🧭</button><button data-d="close" title="סגירת הסרגל (הכלים הפתוחים נסגרים)">✕</button></div>
      <div class="ag-tabs" role="tablist"></div>
      <div class="ag-body"><div class="ag-home"><div class="ag-e">טוען...</div></div></div>
      <div class="ag-grip" title="גוררים כדי להרחיב או לצמצם את הסרגל"></div></div>`;
  document.body.appendChild(root);
  const dock = root.querySelector('#ag-dock'), tabs = root.querySelector('.ag-tabs'), body = root.querySelector('.ag-body'), home = root.querySelector('.ag-home');
  function toast(t) {
    if (window.siteToast) return window.siteToast(t);
    let el = document.getElementById('ag-toast');
    if (!el) { el = document.createElement('div'); el.id = 'ag-toast'; el.style.cssText = 'position:fixed;bottom:74px;left:50%;transform:translateX(-50%);z-index:2147483010;background:#341c08;color:#f5e8c4;border:1px solid #b8892f;padding:10px 18px;border-radius:10px;font:600 16px Assistant,Arial,sans-serif;direction:rtl;transition:opacity .25s;pointer-events:none'; document.body.appendChild(el); }
    el.textContent = t; el.style.opacity = '1'; clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = '0'; }, 2800);
  }

  if (FLOAT) {
    const b = document.createElement('button'); b.id = 'ag-float'; b.innerHTML = '🧰 כלים'; b.title = 'כלים למורה';
    b.onclick = e => { e.stopPropagation(); toggle(); };
    root.appendChild(b);
  }

  /* ---------- רשימת הכלים ---------- */
  let site = null;
  function load() {
    if (site) return Promise.resolve(site);
    return fetch('/kelim/klei.json', { cache: 'no-cache' }).then(r => r.json()).then(j => (site = j.map(t => Object.assign({ key: t.file }, t))));
  }
  const mine = () => (P.mine || []).map(m => ({ key: m.key, title: m.title, icon: m.icon || '🔧', file: m.url, mine: true }));
  // כל הכלים לפי הסדר שהמורה בחר
  function all() {
    const list = (site || []).concat(mine()), by = {};
    list.forEach(t => { by[t.key] = t; });
    const out = [];
    (P.order || []).forEach(k => { if (by[k]) { out.push(by[k]); delete by[k]; } });
    list.forEach(t => { if (by[t.key]) out.push(t); });
    return out;
  }
  function favs() {
    const a = all();
    if (!Array.isArray(P.fav)) return a.slice(0, MAXFAV);
    return P.fav.map(k => a.find(t => t.key === k)).filter(Boolean).slice(0, MAXFAV);
  }
  const byKey = k => all().find(t => t.key === k);
  const src = t => t.mine ? t.file : t.file + (t.file.includes('?') ? '&' : '?') + 'argaz=1';

  /* ---------- המסך הראשי של הסרגל ---------- */
  let view = 'home', showRest = false;
  function drawHome() {
    if (!site) { home.innerHTML = '<div class="ag-e">טוען...</div>'; return; }
    if (view === 'sidur') return drawSidur();
    if (view === 'mine') return drawMine();
    const f = favs(), rest = all().filter(t => !f.includes(t));
    const btn = t => `<button class="ag-i" data-k="${esc(t.key)}" title="${esc(t.title)}"><span>${esc(t.icon)}</span>${esc(t.title)}</button>`;
    home.innerHTML = `<div class="ag-sec">⭐ הכלים שלי</div>
      <div class="ag-grid ag-fav">${f.map(btn).join('') || '<div class="ag-e">עוד לא בחרתם כלים. לוחצים "סידור הכלים".</div>'}</div>
      ${rest.length ? `<button class="ag-more" data-h="more">${showRest ? 'פחות ▴' : 'עוד כלים (' + rest.length + ') ▾'}</button>
      <div class="ag-grid ag-rest"${showRest ? '' : ' hidden'}>${rest.map(btn).join('')}</div>` : ''}
      <div class="ag-foot"><button class="ag-sbtn" data-h="sidur">⚙️ סידור הכלים</button><button class="ag-sbtn" data-h="mine">➕ כלי משלי</button></div>
      <div class="ag-mode" role="radiogroup" aria-label="איך לפתוח כלי"><b>איך לפתוח כלי:</b>
        ${[['side', 'בסרגל הצד (התוכנה מצטמצמת לידו)'], ['float', 'בחלון צף מעל התוכנה'], ['win', 'בחלון נפרד של הדפדפן (למשל למסך שני)']].map(([v, l]) =>
          `<label><input type="radio" name="ag-mode" value="${v}"${P.mode === v ? ' checked' : ''}> ${l}</label>`).join('')}</div>
      <p class="ag-note">💡 בכל כלי פתוח יש גם כפתורים להעביר אותו לחלון צף או לחלון נפרד.</p>`;
  }
  function drawSidur() {
    const a = all(), f = favs().map(t => t.key);
    home.innerHTML = `<div class="ag-sec">⚙️ סידור הכלים <small>⭐ = במסך הראשון (עד ${MAXFAV})</small></div>
      ${a.map((t, i) => `<div class="ag-row"><button class="${f.includes(t.key) ? 'on' : ''}" data-s="fav" data-k="${esc(t.key)}" title="${f.includes(t.key) ? 'להוריד מהמסך הראשון' : 'להוסיף למסך הראשון'}">⭐</button>
        <span>${esc(t.icon)}</span><span class="ag-n">${esc(t.title)}</span>
        <button data-s="up" data-k="${esc(t.key)}" title="למעלה"${i ? '' : ' disabled'}>▲</button><button data-s="down" data-k="${esc(t.key)}" title="למטה"${i < a.length - 1 ? '' : ' disabled'}>▼</button>
        ${t.mine ? `<button data-s="del" data-k="${esc(t.key)}" title="מחיקת הכלי שלי">🗑</button>` : ''}</div>`).join('')}
      <div class="ag-foot"><button class="ag-gold" data-h="home">סיום ✓</button><button class="ag-sbtn" data-h="reset">↺ חזרה לסדר הרגיל</button></div>`;
  }
  function drawMine() {
    home.innerHTML = `<div class="ag-sec">➕ כלי משלי</div>
      <p class="ag-note">תוכנה שאתם אוהבים לעבוד איתה בכיתה. היא תופיע ברשימת הכלים, רק במחשב הזה.</p>
      <div class="ag-f"><input data-m="title" maxlength="40" placeholder="שם הכלי, למשל: שעון עצר שלי" aria-label="שם הכלי">
        <input data-m="icon" maxlength="4" placeholder="סמל (לא חובה), למשל 🔧" aria-label="סמל">
        <input data-m="url" dir="ltr" placeholder="https://..." aria-label="קישור לכלי">
        <p class="ag-note">יש אתרים שלא מרשים להיפתח בתוך אתר אחר. אם הכלי לא מופיע בסרגל, לוחצים בו "↗ חלון נפרד".</p>
        <div class="ag-foot" style="margin-top:0;border:0;padding:0"><button class="ag-gold" data-h="addmine">הוספה</button><button class="ag-sbtn" data-h="home">ביטול</button></div></div>`;
    const i = home.querySelector('[data-m=title]'); if (i) setTimeout(() => i.focus(), 30);
  }
  home.addEventListener('click', e => {
    const k = e.target.closest('.ag-i[data-k]');
    if (k) return open(byKey(k.dataset.k));
    const h = e.target.closest('[data-h]');
    if (h) {
      const a = h.dataset.h;
      if (a === 'more') { showRest = !showRest; drawHome(); return; }
      if (a === 'sidur' || a === 'mine' || a === 'home') { view = a; drawHome(); return; }
      if (a === 'reset') { P.order = []; P.fav = null; save(); drawHome(); return; }
      if (a === 'addmine') {
        const g = n => (home.querySelector('[data-m=' + n + ']').value || '').trim();
        const title = g('title'), url = g('url'), icon = g('icon') || '🔧';
        if (!title) return toast('כתבו שם לכלי');
        if (!/^https:\/\/[^\s]+$/i.test(url) && !/^\/[^\s]*$/.test(url)) return toast('הקישור צריך להתחיל ב-https://');
        const key = 'mine:' + Date.now();
        P.mine = (P.mine || []).concat([{ key, title, icon, url }]);
        const f = favs().map(t => t.key); if (f.length < MAXFAV) P.fav = f.concat([key]);
        save(); view = 'home'; drawHome(); toast('הכלי נוסף: ' + title);
      }
      return;
    }
    const s = e.target.closest('[data-s]');
    if (s) {
      const key = s.dataset.k, a = all().map(t => t.key), i = a.indexOf(key);
      if (s.dataset.s === 'fav') {
        let f = favs().map(t => t.key);
        if (f.includes(key)) f = f.filter(x => x !== key);
        else if (f.length >= MAXFAV) return toast('במסך הראשון יש מקום ל-' + MAXFAV + ' כלים. קודם מורידים כוכב מכלי אחר.');
        else f.push(key);
        P.fav = a.filter(x => f.includes(x));
      }
      if (s.dataset.s === 'up' || s.dataset.s === 'down') {
        const j = i + (s.dataset.s === 'up' ? -1 : 1); if (j < 0 || j >= a.length) return;
        [a[i], a[j]] = [a[j], a[i]]; P.order = a;
        if (Array.isArray(P.fav)) P.fav = a.filter(x => P.fav.includes(x));
      }
      if (s.dataset.s === 'del') {
        if (s.dataset.sure !== '1') { s.dataset.sure = '1'; s.textContent = '?'; s.title = 'ללחוץ שוב למחיקה'; setTimeout(() => { s.dataset.sure = ''; s.textContent = '🗑'; }, 3500); return; }
        P.mine = (P.mine || []).filter(m => m.key !== key);
        if (Array.isArray(P.fav)) P.fav = P.fav.filter(x => x !== key);
        P.order = (P.order || []).filter(x => x !== key);
        closePane(key);
      }
      save(); drawSidur();
    }
  });
  home.addEventListener('change', e => { if (e.target.name === 'ag-mode') { P.mode = e.target.value; save(); } });
  home.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-m]')) { const b = home.querySelector('[data-h=addmine]'); if (b) b.click(); } });

  /* ---------- כלים פתוחים בסרגל (לשוניות) ---------- */
  const panes = {};   // key → { t, el }
  let active = '';    // '' = המסך הראשי
  function remember() { write(sessionStorage, SS, { on: dock.classList.contains('on'), open: Object.keys(panes), active }); }
  function drawTabs() {
    tabs.innerHTML = `<button class="ag-tab${active ? '' : ' on'}" data-t="" role="tab" title="כל הכלים">🏠 <span>כל הכלים</span></button>` +
      Object.keys(panes).map(k => { const t = panes[k].t; return `<button class="ag-tab${active === k ? ' on' : ''}" data-t="${esc(k)}" role="tab" title="${esc(t.title)}">${esc(t.icon)} <span>${esc(t.title)}</span><i data-x="${esc(k)}" title="סגירת הכלי" aria-label="סגירה">✕</i></button>`; }).join('');
  }
  function show(k) {
    active = panes[k] ? k : '';
    home.hidden = !!active;
    Object.keys(panes).forEach(x => { panes[x].el.hidden = x !== active; });
    if (!active) { view = 'home'; drawHome(); }
    drawTabs(); remember();
  }
  tabs.addEventListener('click', e => {
    const x = e.target.closest('[data-x]'); if (x) { e.stopPropagation(); closePane(x.dataset.x); return; }
    const b = e.target.closest('[data-t]'); if (b) show(b.dataset.t);
  });
  function dockTool(t) {
    if (!t) return;
    openDock();
    if (!panes[t.key]) {
      const el = document.createElement('div'); el.className = 'ag-pane'; el.hidden = true;
      el.innerHTML = `<div class="ag-pt"><b>${esc(t.icon)} ${esc(t.title)}</b>
          <button data-p="float" title="להוציא את הכלי לחלון צף מעל התוכנה">⧉ חלון צף</button>
          <button data-p="win" title="לפתוח את הכלי בחלון נפרד של הדפדפן (למשל במסך שני)">↗ חלון נפרד</button></div>
        <iframe src="${esc(src(t))}" title="${esc(t.title)}" allow="autoplay; microphone; fullscreen; clipboard-write"></iframe>`;
      el.querySelector('[data-p=float]').onclick = () => { closePane(t.key); floatTool(t); };
      el.querySelector('[data-p=win]').onclick = () => { if (winTool(t)) closePane(t.key); };
      body.appendChild(el);
      panes[t.key] = { t, el };
    }
    show(t.key);
  }
  function closePane(k) {
    const p = panes[k]; if (!p) return;
    p.el.remove(); delete panes[k];
    show(active === k ? '' : active);
  }

  /* ---------- פתיחה וסגירה של הסרגל ---------- */
  function layout() {
    const on = dock.classList.contains('on');
    const w = Math.round(Math.max(300, Math.min(P.w || Math.min(400, innerWidth * 0.34), innerWidth * 0.6)));
    document.documentElement.style.setProperty('--ag-dock', w + 'px');
    // במסך צר (טלפון) הסרגל מכסה את כל הרוחב ולא מצמצם את התוכנה
    document.documentElement.classList.toggle('ag-docked', on && innerWidth >= 760);
    dispatchEvent(new Event('ag-layout'));
  }
  function openDock() {
    if (!dock.classList.contains('on')) {
      dock.classList.add('on'); layout();
      load().then(() => { if (!active) drawHome(); }).catch(() => { home.innerHTML = '<div class="ag-e">לא הצלחתי לטעון את הכלים. בדקו את החיבור לאינטרנט.</div>'; });
      setTimeout(() => tour(false), 700);
    }
    remember();
  }
  function closeDock() {
    dock.classList.remove('on'); layout(); remember();
  }
  function toggle() {
    if (dock.classList.contains('on')) {
      if (active) return show('');     // מכלי פתוח: חוזרים לרשימת הכלים
      return closeDock();
    }
    openDock(); show(active);
  }
  root.querySelector('[data-d=close]').onclick = () => { Object.keys(panes).forEach(k => { panes[k].el.remove(); delete panes[k]; }); active = ''; closeDock(); };
  root.querySelector('[data-d=hd]').onclick = () => tour(true);
  addEventListener('resize', layout);

  // שינוי רוחב הסרגל בגרירה של הקצה
  const grip = root.querySelector('.ag-grip');
  grip.addEventListener('pointerdown', e => {
    e.preventDefault(); grip.setPointerCapture(e.pointerId); root.classList.add('drag');
    const mv = ev => { P.w = Math.max(300, Math.min(ev.clientX, innerWidth * 0.6)); layout(); };
    const up = () => { grip.removeEventListener('pointermove', mv); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up); root.classList.remove('drag'); save(); };
    grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  });

  /* ---------- חלון נפרד של הדפדפן ---------- */
  function winTool(t) {
    const w = Math.min(460, screen.availWidth || 460), h = Math.min(640, screen.availHeight || 640);
    const win = window.open(src(t), 'otzar_kli_' + String(t.key).replace(/\W+/g, '_'), `popup=yes,width=${w},height=${h}`);
    if (!win) { toast('הדפדפן חסם את החלון החדש. מאשרים חלונות קופצים לאתר, או בוחרים "חלון צף".'); return false; }
    try { win.focus(); } catch (e) {}
    return true;
  }

  /* ---------- חלונות צפים ---------- */
  const wins = {};
  let z = 2147483003, n = 0;
  const SIZES = [
    () => ({ w: Math.min(400, innerWidth - 20), h: Math.min(460, innerHeight - 20) }),
    () => ({ w: Math.round(innerWidth * 0.6), h: Math.round(innerHeight * 0.72) }),
    () => ({ w: Math.round(innerWidth * 0.94), h: Math.round(innerHeight * 0.9) })
  ];
  function place(w, size, center) {
    const s = SIZES[size]();
    w.style.width = s.w + 'px'; w.style.height = s.h + 'px';
    if (center || size === 2) { w.style.left = Math.round((innerWidth - s.w) / 2) + 'px'; w.style.top = Math.round((innerHeight - s.h) / 2) + 'px'; }
    keepIn(w);
  }
  function keepIn(w) {
    const r = w.getBoundingClientRect();
    w.style.left = Math.max(0, Math.min(r.left, innerWidth - Math.min(r.width, innerWidth))) + 'px';
    w.style.top = Math.max(0, Math.min(r.top, innerHeight - 44)) + 'px';
  }
  function floatTool(t) {
    if (!t) return;
    if (wins[t.key]) { wins[t.key].style.zIndex = ++z; return; }
    const w = document.createElement('div'); w.className = 'ag-win'; w.style.zIndex = ++z;
    w.innerHTML = `<div class="ag-h"><b>${esc(t.icon)} ${esc(t.title)}</b><button data-w="dock" title="להעביר לסרגל הצד">⇤</button><button data-w="win" title="לפתוח בחלון נפרד של הדפדפן">↗</button><button data-w="size" title="הגדלה / הקטנה">⤢</button><button data-w="close" title="סגירה">✕</button></div>
      <iframe src="${esc(src(t))}" title="${esc(t.title)}" allow="autoplay; microphone; fullscreen; clipboard-write"></iframe>`;
    root.appendChild(w);
    w._size = 0;
    const off = (n++ % 5) * 34;
    w.style.left = (16 + off) + 'px'; w.style.top = (16 + off) + 'px';
    place(w, 0);
    wins[t.key] = w;
    const close = () => { w.remove(); delete wins[t.key]; };
    w.addEventListener('pointerdown', () => { w.style.zIndex = ++z; }, true);
    w.querySelector('[data-w=close]').onclick = close;
    w.querySelector('[data-w=dock]').onclick = () => { close(); dockTool(t); };
    w.querySelector('[data-w=win]').onclick = () => { if (winTool(t)) close(); };
    w.querySelector('[data-w=size]').onclick = () => { w._size = (w._size + 1) % 3; place(w, w._size, w._size === 1); };
    // גרירה
    const h = w.querySelector('.ag-h');
    h.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      const r = w.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      h.setPointerCapture(e.pointerId); root.classList.add('drag');
      const mv = ev => { w.style.left = (ev.clientX - dx) + 'px'; w.style.top = (ev.clientY - dy) + 'px'; };
      const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); root.classList.remove('drag'); keepIn(w); };
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
    });
    // בזמן שינוי גודל מהפינה: שהמשחק שמתחת לא "יבלע" את העכבר
    w.addEventListener('pointerdown', e => { if (e.target === w) { root.classList.add('drag'); const up = () => { root.classList.remove('drag'); removeEventListener('pointerup', up); }; addEventListener('pointerup', up); } });
  }
  addEventListener('resize', () => Object.values(wins).forEach(keepIn));

  // פתיחת כלי לפי מה שהמורה בחר (סרגל / חלון צף / חלון נפרד). אפשר להעביר גם כתובת של כלי
  function open(t, how) {
    if (typeof t === 'string') {
      const f = t;
      return load().then(() => open(byKey(f) || { key: f, file: f, title: 'כלי', icon: '🧰' }, how));
    }
    if (!t) return;
    how = how || P.mode;
    if (how === 'float') return floatTool(t);
    if (how === 'win' && winTool(t)) return;
    dockTool(t);
  }

  // במסך מלא של אלמנט אחד (למשל מצגת בספרייה): הכלים עוברים לתוכו כדי שיראו אותם
  function fsMove() {
    const f = document.fullscreenElement || document.webkitFullscreenElement;
    const host = f && !/^(IFRAME|VIDEO|IMG)$/.test(f.tagName) && f !== document.documentElement ? f : document.body;
    if (root.parentNode !== host) host.appendChild(root);
  }
  document.addEventListener('fullscreenchange', fsMove); document.addEventListener('webkitfullscreenchange', fsMove);

  /* ---------- הדרכה ---------- */
  function tour(force) {
    const go = () => { if (force) window.Hadracha.run('argaz'); else window.Hadracha.auto('argaz', 10); };
    if (window.Hadracha && window.HADRACHOT) return go();
    const need = [['Hadracha', '/assets/js/hadracha.js'], ['HADRACHOT', '/assets/js/hadracha-tochniot.js']].filter(x => !window[x[0]]);
    let left = need.length;
    need.forEach(x => { const sc = document.createElement('script'); sc.src = x[1]; sc.onload = () => { if (!--left) go(); }; document.head.appendChild(sc); });
  }

  // מעבר בין דפים באתר: הכלים שהיו פתוחים בסרגל נפתחים שוב
  const was = read(sessionStorage, SS);
  if (was && was.on) load().then(() => {
    (was.open || []).forEach(k => { const t = byKey(k); if (t) dockTool(t); });
    openDock(); show(was.active && panes[was.active] ? was.active : '');
  }).catch(() => {});

  window.Argaz = { toggle, open, dock: dockTool, float: floatTool, win: winTool, close: closeDock, isOpen: () => dock.classList.contains('on') };
})();
