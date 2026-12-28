// הקלדה ישר על "לוח דיגיטלי לכיתה": לוחצים על הודעה (או על "מה למדנו היום", או על פתק) וכותבים,
// והכיתה רואה כל אות תוך כדי הכתיבה, כמו ב"שלט לכיתה". אפשר גם על כל המסך.
// צריך לפניו: klei.js, shelet.js, kita-nihul.js
window.HAKLADA = (function () {
  'use strict';
  const { esc } = K;
  // מה שנכתב עכשיו: { ctx, it, o, el: הרכיב, ed: איפה כותבים, bar, full, was, col }
  let C = null, saveT;
  const is = id => !!C && C.it.id === id;

  // o: { get(), set(טקסט), undo: שם הפעולה לביטול, cls + r: איך הטקסט נראה ברכיב, sign: יש שלטים מוכנים, extra: כפתור נוסף { t, title, fn(api) } }
  function start(ctx, it, el, o) {
    finish();
    C = { ctx, it, o, el, was: o.get() || '', kt: it.c.ktav, col: it.c.color };
    el.classList.add('typing');
    el.querySelector('.wb').innerHTML = `<div class="wi"><div class="fit ks-ed ${o.cls || ''}" data-r="${o.r || 1}" spellcheck="false" role="textbox" aria-multiline="true" aria-label="${esc(o.undo)}"></div></div>`;
    const bar = C.bar = document.createElement('div'); bar.className = 'ks-type'; bar.setAttribute('role', 'toolbar');
    bar.innerHTML = `<button class="btn gold" data-a="ok">✔ סיום</button>
      ${o.priv ? '' : '<button class="btn" data-a="full"></button>'}
      ${o.extra ? `<button class="btn" data-a="extra" title="${esc(o.extra.title || '')}">${esc(o.extra.t)}</button>` : ''}
      ${o.sign ? '<button class="btn ghost" data-a="ready">📋 מוכנים</button>' : ''}
      <button class="btn ghost" data-a="col" title="צבע אחר">🎨 צבע</button><button class="btn ghost" data-a="ktav" title="דפוס, כתב עגול או כתב רש&quot;י">✍️ כתב</button>
      <button class="btn ghost" data-a="clear">🧽 לנקות</button><div class="ks-type-pop" hidden></div>`;
    // הלחיצה על כפתור לא מוציאה את הסמן מהטקסט
    bar.addEventListener('pointerdown', e => { if (!e.target.closest('.ks-type-pop')) e.preventDefault(); });
    bar.addEventListener('mousedown', e => e.preventDefault());
    bar.onclick = e => { const b = e.target.closest('[data-a],[data-v]'); if (!b || !C) return; if (b.dataset.v != null) { pop(); (C.pick || setText)(b.dataset.v); } else ACT[b.dataset.a](); };
    document.body.appendChild(bar);
    use(el.querySelector('.ks-ed'), C.was);
    fullBtn();
  }

  /* ---------- הטקסט ---------- */
  function use(ed, text) {
    C.ed = ed; ed.textContent = text; SHELET.editable(ed);
    ed.addEventListener('input', onType);
    paint(); onType(); SHELET.caretToEnd(ed); place();
  }
  const text = () => C.ed.innerText.replace(/\u00a0/g, ' ').replace(/\s+$/, '');
  function onType() {
    const t = text(); C.ed.classList.toggle('empty', !t.trim());
    refit();
    if (t === (C.o.get() || '')) return;
    C.o.set(t); clearTimeout(saveT); saveT = setTimeout(C.ctx.save, 500);
  }
  function setText(t) { C.ed.textContent = t; onType(); SHELET.caretToEnd(C.ed); }
  function refit() { if (C.full) SHELET.fit(C.ed, C.full, true); else C.ctx.fit(C.el); }
  function place() {
    const b = C.bar; b.classList.toggle('top', !!C.full);
    if (C.full) { b.style.cssText = ''; return; }
    const r = C.el.getBoundingClientRect(), h = b.offsetHeight, w = b.offsetWidth, vh = innerHeight;
    const y = r.bottom + 8 + h <= vh ? r.bottom + 8 : r.top - 8 - h >= 0 ? r.top - 8 - h : vh - h - 8;
    b.style.top = y + 'px'; b.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px';
  }

  /* ---------- צבע וכתב ---------- */
  function paint() {
    C.ctx.look(C.it, C.el);
    if (!C.full) return;
    const c = C.it.c.color || '#5a3414', inv = C.it.c.style === 'full', f = C.full;
    f.style.background = inv ? c : '#fffaf0'; f.style.color = inv ? '#fff' : c;
    if (C.el.dataset.ktav) f.dataset.ktav = C.el.dataset.ktav; else delete f.dataset.ktav;
  }

  /* ---------- הכפתורים ---------- */
  function pop(list, pick) {
    const p = C.bar.querySelector('.ks-type-pop'); C.pick = pick || null;
    p.hidden = !list || (!p.hidden && !pick);
    if (list) p.innerHTML = list.map(t => `<button class="btn ghost sm" data-v="${esc(t)}">${esc(t.length > 60 ? t.slice(0, 60) + '...' : t)}</button>`).join('');
  }
  const fullBtn = () => { const b = C.bar.querySelector('[data-a=full]'); if (b) b.textContent = C.full ? '🏫 חזרה ללוח' : '📺 על כל המסך'; };
  const ACT = {
    ok: () => finish(),
    clear() { if (C.o.sign) SHELET.remember(text()); pop(); setText(''); },
    ready() { pop(SHELET.READY.concat(SHELET.S.recent)); place(); },
    col() { const L = RECHIVIM.COLORS, i = L.findIndex(x => x[0] === (C.it.c.color || '#5a3414')); C.it.c.color = L[(i + 1) % L.length][0]; C.ctx.save(); paint(); SHELET.caretToEnd(C.ed); },
    ktav() {
      const L = ['dfus', 'agol', 'rashi'], now = C.el.dataset.ktav || 'dfus', v = L[(L.indexOf(now) + 1) % 3], me = C;
      C.it.c.ktav = v; C.ctx.save(); paint(); refit(); SHELET.caretToEnd(C.ed);
      K.ktav.load(v === 'dfus' ? '' : v).then(() => { if (C === me) refit(); });
    },
    extra() { C.o.extra.fn({ text: text(), setText, pop }); },
    full() {
      const t = text(); pop();
      if (C.full) { C.full.remove(); C.full = null; use(C.el.querySelector('.ks-ed'), t); }
      else {
        const f = C.full = document.createElement('div'); f.className = 'ks-full'; f.innerHTML = '<div class="ks-ed" spellcheck="false" role="textbox" aria-multiline="true"></div>';
        f.onclick = e => { if (e.target === f) SHELET.caretToEnd(C.ed); };
        document.body.appendChild(f); use(f.firstChild, t);
      }
      fullBtn();
    }
  };

  /* ---------- סיום ---------- */
  function finish() {
    if (!C) return; const c = C, t = text().trim();
    clearTimeout(saveT);
    if (c.o.get() !== t) c.o.set(t);
    if (c.o.sign && t !== c.was) SHELET.remember(t);
    C = null; c.ctx.save(); c.bar.remove(); if (c.full) c.full.remove(); c.el.classList.remove('typing');
    c.ctx.rerender(c.it);
    if (t !== c.was || c.it.c.color !== c.col || c.it.c.ktav !== c.kt) NIHUL.undo(c.o.undo, () => {
      c.o.set(c.was); c.it.c.color = c.col; if (c.kt) c.it.c.ktav = c.kt; else delete c.it.c.ktav;
      c.ctx.save(); c.ctx.rerender(c.it);
    });
  }
  // לחיצה במקום אחר = סיום
  document.addEventListener('pointerdown', e => { if (C && !C.full && !C.bar.contains(e.target) && !C.el.contains(e.target)) finish(); }, true);
  document.addEventListener('keydown', e => { if (C && e.key === 'Escape') { e.preventDefault(); C.full ? ACT.full() : finish(); } });
  window.addEventListener('resize', () => { if (C) { refit(); place(); } });
  window.addEventListener('pagehide', () => finish());

  return { start, finish, is };
})();
