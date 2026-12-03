// ארגז הכלים למלמד: כפתור "🧰 כלים" שפותח את הכלים (גלגל, שעון, נקודות...) בחלון קטן מעל התוכנה או המצגת,
// בלי לצאת מהמשחק. את החלון אפשר לגרור, להגדיל ולהקטין.
(function () {
  if (window.Argaz) return;
  const me = document.currentScript;
  const FLOAT = me && me.dataset.float === '1';   // כפתור צף משלו (בדפי הספרייה)
  if (document.documentElement.classList.contains('embed')) return; // בתוך משימה של תלמיד

  const css = `
  #ag-root{direction:rtl;font-family:Assistant,Arial,sans-serif}
  :where(#ag-root) button{all:unset;box-sizing:border-box;cursor:pointer;font-family:Assistant,Arial,sans-serif}
  #ag-float{position:fixed;bottom:12px;left:12px;z-index:2147483000;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:6px 14px;border-radius:12px;
    background:#b8892f;color:#fff;border:1px solid #e6cc85;font-size:16px;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,.35)}
  #ag-float:hover{background:#9c7325}
  #ag-menu{position:fixed;bottom:66px;left:12px;z-index:2147483006;width:min(340px,calc(100vw - 24px));background:#fffaf0;border:2px solid #b8892f;border-radius:16px;
    box-shadow:0 20px 50px rgba(0,0,0,.45);padding:12px;display:none}
  #ag-menu.on{display:block}
  #ag-menu .ag-t{font:700 19px "Frank Ruhl Libre",serif;color:#341c08;margin:0 4px 8px}
  #ag-menu .ag-list{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  #ag-menu .ag-i{display:flex;align-items:center;gap:8px;padding:10px;border:1px solid #e2d3b3;border-radius:12px;background:#fff;color:#2b1a0e;font-weight:700;font-size:16px;line-height:1.2}
  #ag-menu .ag-i:hover{border-color:#b8892f;background:#f5e8c4}
  #ag-menu .ag-i span{font-size:24px}
  #ag-menu .ag-e{color:#6b5641;padding:10px}
  .ag-win{position:fixed;z-index:2147483003;direction:ltr;display:flex;flex-direction:column;background:#fffaf0;border:2px solid #b8892f;border-radius:14px;
    box-shadow:0 16px 44px rgba(0,0,0,.45);overflow:hidden;resize:both;min-width:260px;min-height:200px;max-width:100vw;max-height:100vh;padding-bottom:10px}
  .ag-win .ag-h{direction:rtl;display:flex;align-items:center;gap:6px;padding:4px 6px 4px 10px;background:linear-gradient(180deg,#5a3414,#341c08);color:#e6cc85;cursor:move;user-select:none;touch-action:none;flex:none}
  .ag-win .ag-h b{flex:1;font:700 17px Assistant,Arial,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ag-win .ag-h button{min-width:34px;height:34px;display:inline-grid;place-items:center;border-radius:8px;color:#f5e8c4;font-size:18px}
  .ag-win .ag-h button:hover{background:rgba(230,204,133,.2)}
  .ag-win iframe{flex:1;width:100%;border:0;background:#fff;display:block}
  #ag-root.drag .ag-win iframe{pointer-events:none}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const root = document.createElement('div'); root.id = 'ag-root';
  root.innerHTML = '<div id="ag-menu" role="dialog" aria-label="כלים למלמד"><div class="ag-t">🧰 כלים למלמד</div><div class="ag-list"><div class="ag-e">טוען...</div></div></div>';
  document.body.appendChild(root);
  const menu = root.querySelector('#ag-menu'), list = root.querySelector('.ag-list');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  if (FLOAT) {
    const b = document.createElement('button'); b.id = 'ag-float'; b.innerHTML = '🧰 כלים'; b.title = 'כלים למלמד';
    b.onclick = e => { e.stopPropagation(); toggle(); };
    root.appendChild(b);
  }

  let tools = null;
  function load() {
    if (tools) return Promise.resolve(tools);
    return fetch('/kelim/klei.json', { cache: 'no-cache' }).then(r => r.json()).then(j => (tools = j));
  }
  function toggle() {
    if (menu.classList.toggle('on')) {
      load().then(t => {
        list.innerHTML = t.length ? t.map((x, i) => `<button class="ag-i" data-i="${i}"><span>${esc(x.icon)}</span>${esc(x.title)}</button>`).join('') : '<div class="ag-e">אין עדיין כלים.</div>';
      }).catch(() => { list.innerHTML = '<div class="ag-e">לא הצלחתי לטעון את הכלים. בדקו את החיבור לאינטרנט.</div>'; });
    }
  }
  list.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; menu.classList.remove('on'); open(tools[+b.dataset.i]); });
  document.addEventListener('click', e => { if (menu.classList.contains('on') && !e.target.closest('#ag-menu,[data-a="argaz"],#ag-float')) menu.classList.remove('on'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') menu.classList.remove('on'); });

  /* ---------- חלונות ---------- */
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
  function open(t) {
    if (!t) return;
    if (wins[t.file]) { wins[t.file].style.zIndex = ++z; return; }
    const w = document.createElement('div'); w.className = 'ag-win'; w.style.zIndex = ++z;
    w.innerHTML = `<div class="ag-h"><b>${esc(t.icon)} ${esc(t.title)}</b><button data-w="size" title="הגדלה / הקטנה">⤢</button><button data-w="close" title="סגירה">✕</button></div>
      <iframe src="${esc(t.file)}?argaz=1" title="${esc(t.title)}" allow="autoplay; microphone"></iframe>`;
    root.appendChild(w);
    w._size = 0;
    const off = (n++ % 5) * 34;
    w.style.left = (16 + off) + 'px'; w.style.top = (16 + off) + 'px';
    place(w, 0);
    wins[t.file] = w;
    w.addEventListener('pointerdown', () => { w.style.zIndex = ++z; }, true);
    w.querySelector('[data-w=close]').onclick = () => { w.remove(); delete wins[t.file]; };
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

  // במסך מלא של אלמנט אחד (למשל מצגת בספרייה): הכלים עוברים לתוכו כדי שיראו אותם
  function fsMove() {
    const f = document.fullscreenElement || document.webkitFullscreenElement;
    const host = f && !/^(IFRAME|VIDEO|IMG)$/.test(f.tagName) && f !== document.documentElement ? f : document.body;
    if (root.parentNode !== host) host.appendChild(root);
  }
  document.addEventListener('fullscreenchange', fsMove); document.addEventListener('webkitfullscreenchange', fsMove);

  window.Argaz = { toggle, open };
})();
