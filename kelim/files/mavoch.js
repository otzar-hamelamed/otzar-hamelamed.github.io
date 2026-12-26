// מבוך לפי הפרשה: מאגר מוכן לכל פרשה ומועד, או מבוך שהמורה בונה בעצמו.
// משחקים בדו־ממד או בתלת־ממד, אוספים בדרך אותיות או חפצים, מדפיסים, או שולחים לתלמידים כמשימה.
// המבוך עצמו נבנה ב-mavoch-manoa.js, התלת־ממד ב-mavoch-3d.js, המאגר ב-mavoch-maagar.js והציורים ב-mavoch-smalim.js.
(function () {
  'use strict';
  const K = window.K, { esc, store } = K, MV = window.MV, B = window.MAVOCH_MAAGAR;
  const $ = id => document.getElementById(id), app = $('app');
  const Q = new URLSearchParams(location.search);
  const TASK = Q.get('task') === '1', OFF = !!window.OTZAR_OFF;
  const SITE = 'otzar-hamelamed.github.io', URL0 = '/kelim/mavoch/', SUG = 'מבוכים';
  const LV = MV.LEVELS;
  const VIEWS = [['2', '🗺️', 'דו־ממד', 'מבט מלמעלה, כמו על דף'], ['t', '🏰', 'תלת־ממד מלמעלה', 'קירות גבוהים, רואים את כל המבוך'], ['w', '🚶', 'הולכים בפנים', 'הולכים בתוך המבוך, עם מפה קטנה']];
  const COLL = [['l', '🔤 אותיות', 'מהאותיות יוצאת תשובה'], ['o', '🧺 חפצים', 'בלי כולם אי אפשר לסיים'], ['n', '🚪 בלי', 'רק להגיע לסוף']];

  /* ---------- שמירה ---------- */
  const SK = 'otzar_mavoch_v1';
  const S = Object.assign({ lists: [], tab: 'bank', open: '', sel: null, v: 2, w: '2' }, store.get(SK, {}));
  if (!Array.isArray(S.lists)) S.lists = [];
  const save = () => store.set(SK, S);
  const newSeed = () => 1 + Math.floor(K.rnd() * 999999);

  /* ---------- מבוך אחד: ניקוי הנתונים, מהמאגר, מהקישור, מקובץ או מהמורה ---------- */
  const isSym = k => /^\*/.test(k || '') ? [...k].length > 1 : !!SMALIM.s[k];
  const str = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
  const letters = w => String(w || '').replace(/[֑-ׇ]/g, '').replace(/[^א-ת]/g, '').slice(0, 14);
  function clean(x, src) {
    const o = (Array.isArray(x.o) ? x.o : String(x.o || '').split(',')).map(k => String(k).trim()).filter(isSym).slice(0, 6);
    const z = { t: str(x.t, 70), s: isSym(x.s) ? x.s : 'bayit', sl: str(x.sl, 24), e: isSym(x.e) ? x.e : 'sefer', el: str(x.el, 24), st: str(x.st, 600), w: str(x.w, 30), q: str(x.q, 200), o, n: Math.max(1, Math.min(12, +x.n || 5)), ol: str(x.ol, 30),
      r: str(x.r, 400), m: str(x.m, 80), v: str(x.v, 400), th: MV.THEMES[x.th] ? x.th : 'midbar', c: /^[lon]$/.test(x.c) ? x.c : '', L: x.L ? 1 : 0, src };
    if (!isSym(z.s)) z.s = SMALIM.order.length ? Object.keys(SMALIM.s)[0] : ''; if (!isSym(z.e)) z.e = Object.keys(SMALIM.s)[1] || z.s;
    z.c = okColl(z, z.c) ? z.c : okColl(z, 'l') ? 'l' : okColl(z, 'o') ? 'o' : 'n';
    return z;
  }
  const okColl = (z, c) => c === 'l' ? letters(z.w).length > 1 : c === 'o' ? z.o.length > 0 : c === 'n';
  const bank = b => { const [id, i] = String(b).split('.'), p = B.p[id], x = p && p.l[+i || 0]; return x ? clean(x, { b: id + '.' + (+i || 0) }) : null; };
  const mine = x => clean(x, { id: x.id });

  let Z = null, C = null;   // המבוך שנבחר, וההגדרות שלו: v רמה, seed, c איסוף, L סולם, x אותיות מבלבלות, w מבט
  function select(z, cfg) {
    Z = z; C = z ? Object.assign({ v: S.v, seed: newSeed(), c: z.c, L: z.L, x: true, w: S.w }, cfg) : null;
    if (z) S.sel = z.src.b ? { b: z.src.b } : z.src.id ? { id: z.src.id } : S.sel; save();
  }
  function maze(z, c) {
    return MV.build({ lvl: c.v, seed: c.seed, ladder: !!c.L, collect: c.c, word: letters(z.w), objs: z.o, n: z.n, decoys: c.x });
  }
  const drawOpts = (z, c, o) => Object.assign({ th: z.th, s: z.s, sl: z.sl, e: z.e, el: z.el }, o);

  /* ---------- קישור ---------- */
  const b64 = bytes => { let s = ''; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); return Uint8Array.from(atob(s + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0)); };
  const data = z => { const o = {}; Object.keys(z).forEach(k => { if (k !== 'src' && z[k] !== '' && z[k] !== 0 && !(Array.isArray(z[k]) && !z[k].length)) o[k] = z[k]; }); return o; };
  async function pack(o) {
    const bytes = new TextEncoder().encode(JSON.stringify(o));
    if (window.CompressionStream) { try { return 'z' + b64(new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())); } catch (e) { /* בלי דחיסה */ } }
    return 'j' + b64(bytes);
  }
  async function unpack(d) {
    const b = unb64(d.slice(1));
    return JSON.parse(d[0] === 'z' ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(b));
  }
  async function query(z, c, o) {
    o = o || {};
    return (z.src.b ? 'b=' + z.src.b.replace('.', '-') : 'd=' + await pack(data(z))) + `&v=${c.v}&c=${c.c}&L=${c.L ? 1 : 0}${c.x ? '' : '&x=0'}&w=${o.w || c.w}${o.free ? '' : '&s=' + c.seed}${o.lock ? '&k=1' : ''}${o.task ? '&task=1' : ''}`;
  }
  function cfgFromUrl() {
    const c = { v: Math.max(1, Math.min(4, +Q.get('v') || 2)), L: Q.get('L') === '1' ? 1 : 0, x: Q.get('x') !== '0', w: /^[2tw]$/.test(Q.get('w')) ? Q.get('w') : '2' };
    if (/^[lon]$/.test(Q.get('c'))) c.c = Q.get('c');
    if (+Q.get('s')) c.seed = +Q.get('s');
    return c;
  }

  /* ---------- קישוטים ---------- */
  function confetti() {
    const cv = $('mk-confetti'); if (!cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const g = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
    const cols = ['#e6cc85', '#b8892f', '#2f9e6e', '#1597a0', '#9b1b30', '#5b2a86', '#e0901a'];
    const P = Array.from({ length: 110 }, (_, i) => ({ x: Math.random() * cv.width, y: -20 - Math.random() * cv.height * .5, r: 4 + Math.random() * 6, c: cols[i % 7], v: 2 + Math.random() * 3.5, s: Math.random() * 6 }));
    let f = 0;
    (function fr() {
      g.clearRect(0, 0, cv.width, cv.height);
      P.forEach(p => { p.y += p.v; p.x += Math.sin((p.s += .05)) * 1.2; g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.s); g.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * .6); g.restore(); });
      if (++f < 200) requestAnimationFrame(fr); else g.clearRect(0, 0, cv.width, cv.height);
    })();
  }
  const pic = (k, cls) => `<img class="${cls || ''}" src="${MV.symUrl(k)}" alt="${esc(MV.symName(k))}">`;
  const guard = () => !window.Ai || Ai.guard('mavoch');
  // מה עושים בדרך, במילים
  function todo(z, c, print) {
    const a = [];
    if (c.c === 'l') a.push(print ? 'כתבו למטה, לפי הסדר, את האותיות שבדרך הנכונה. מהן תצא התשובה.' : 'בדרך אוספים אותיות, ומהן יוצאת תשובה לשאלה.');
    if (c.c === 'o') a.push(`אוספים בדרך: ${esc(z.ol || 'חפצים')}${z.n > 1 ? ' (' + z.n + ')' : ''}. ` + (print ? 'עוברים דרך כולם, ומסמנים כל אחד למטה.' : 'רק אחרי שאוספים הכל אפשר לסיים.'));
    if (c.L) a.push('באמצע יש חומה, ורק דרך הסולם עוברים אותה.');
    return a;
  }

  /* ===================================================================
     מסך הבחירה
     =================================================================== */
  let play = null;   // המשחק שפתוח עכשיו
  function maker() {
    if (play) { play.stop(); play = null; }
    document.documentElement.style.removeProperty('--sky');
    app.className = 'mk-maker mv-maker';
    app.innerHTML = `<header class="k-head mk-head"><h1>🌀 מבוכים לפי הפרשה</h1><button class="btn ghost sm" id="mv-help">❔ איך זה עובד</button></header>
      <main class="mk-main"><div class="mk-cols mv-cols">
        <section class="mk-panel" id="mv-src">
          <h2 class="k-h">1. בוחרים מבוך</h2>
          <div class="seg mk-tabs" role="tablist">
            <button data-tab="bank">📚 מאגר מוכן</button>
            <button data-tab="mine">⭐ המבוכים שלי${S.lists.length ? ' (' + S.lists.length + ')' : ''}</button>
            <button data-tab="new">✏️ מבוך חדש</button>
          </div>
          <div id="mv-box"></div>
        </section>
        <section class="mk-panel mv-prev" id="mv-prev"></section>
      </div></main>`;
    app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { if (b.dataset.tab === 'new') return edit(null); S.tab = b.dataset.tab; save(); src(); });
    $('mv-help').onclick = help;
    if (S.tab === 'new') S.tab = 'mine';
    src(); preview();
  }
  function tabs() { app.querySelectorAll('[data-tab]').forEach(b => { const on = b.dataset.tab === S.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); }
  function src() { tabs(); const box = $('mv-box'); box.onclick = null; if (S.tab === 'bank') bankView(box); else mineView(box); }

  let now = [];   // הפרשה של השבוע (לפי לוח השנה שבאתר)
  async function luach() {
    try {
      const j = await (await fetch('/assets/data/luach.json')).json(), t = new Date(), d = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
      const k = Object.keys(j.shabbatot).sort().find(x => x >= d);
      now = (k ? j.shabbatot[k] : []).map(n => Object.keys(B.p).find(id => B.p[id].t === n)).filter(Boolean);
    } catch (e) { now = []; }
  }
  function bankView(box) {
    if (!B.p[S.open]) S.open = now[0] || 'bereshit';
    const p = B.p[S.open];
    const card = (x, i) => { const b = S.open + '.' + i, z = bank(b); return `<button class="mv-card${Z && Z.src.b === b ? ' on' : ''}" data-b="${b}"><span class="mv-duo">${pic(z.s)}<i>⋯</i>${pic(z.e)}</span><b>${esc(z.t)}</b><small>${esc(z.st)}</small></button>`; };
    box.innerHTML = `<div class="mv-cards">${p.l.map(card).join('')}</div>` + B.kvutzot.map(g => `<h3 class="mk-kh">${esc(g.name)}</h3><div class="mk-chips">${g.ids.map(id => `<button data-p="${id}" class="${id === S.open ? 'on' : ''}${now.includes(id) ? ' now' : ''}"${now.includes(id) ? ' title="הפרשה של השבוע"' : ''}>${now.includes(id) ? '📅 ' : ''}${esc(B.p[id].t)}</button>`).join('')}</div>`).join('');
    box.onclick = e => {
      const c = e.target.closest('[data-p]'), m = e.target.closest('[data-b]');
      if (c) { S.open = c.dataset.p; select(bank(S.open + '.0'), keep()); bankView(box); preview(); $('mv-src').scrollIntoView({ block: 'nearest' }); }
      else if (m) { select(bank(m.dataset.b), keep()); bankView(box); preview(); if (innerWidth < 900) $('mv-prev').scrollIntoView({ behavior: 'smooth' }); }
    };
  }
  const keep = () => C ? { v: C.v, w: C.w } : {};
  function mineView(box) {
    box.innerHTML = `<div class="row" style="margin-bottom:10px"><button class="btn gold sm" data-new>➕ מבוך חדש</button><button class="btn ghost sm" data-open>📂 פתיחה מהמחשב</button></div>` + (S.lists.length ? `<div class="mk-mine">${S.lists.map(x => {
      const z = mine(x); return `<div class="mk-row${Z && Z.src.id === x.id ? ' on' : ''}" data-id="${x.id}"><button class="mk-rowmain mv-rowmain"><span class="mv-duo sm">${pic(z.s)}${pic(z.e)}</span><span><b>${esc(z.t || 'מבוך בלי שם')}</b></span></button><button class="btn ghost sm ico" data-e title="עריכה">✏️</button><button class="btn ghost sm ico" data-c title="שכפול">📑</button><button class="btn ghost sm ico" data-d title="מחיקה">🗑️</button></div>`; }).join('')}</div>` : `<div class="mk-empty">עוד אין כאן מבוכים.<br>אפשר לבנות מבוך חדש, או לבחור מבוך מהמאגר וללחוץ "✏️ לשנות אותו".</div>`);
    box.onclick = e => {
      if (e.target.closest('[data-new]')) return edit(null);
      if (e.target.closest('[data-open]')) return openFile();
      const r = e.target.closest('[data-id]'); if (!r) return; const x = S.lists.find(q => q.id === r.dataset.id); if (!x) return;
      if (e.target.closest('[data-e]')) return edit(x);
      if (e.target.closest('[data-c]')) { const y = Object.assign({}, x, { id: uid(), t: (x.t || 'מבוך') + ' (העתק)', d: Date.now() }); S.lists.unshift(y); select(mine(y), keep()); mineView(box); preview(); return; }
      if (e.target.closest('[data-d]')) {
        const d = K.dialog(`<h3>למחוק את המבוך?</h3><p>${esc(x.t || 'מבוך בלי שם')}</p><div class="row"><button class="btn" data-y>כן, למחוק</button><button class="btn ghost" data-n>ביטול</button></div>`);
        d.el.querySelector('[data-n]').onclick = d.close;
        d.el.querySelector('[data-y]').onclick = () => { S.lists = S.lists.filter(q => q.id !== x.id); if (Z && Z.src.id === x.id) select(bank((S.open || 'bereshit') + '.0'), keep()); save(); d.close(); mineView(box); preview(); };
        return;
      }
      select(mine(x), keep()); mineView(box); preview();
    };
  }
  const uid = () => 'm' + Date.now().toString(36) + Math.floor(K.rnd() * 1296).toString(36);

  /* ---------- הצד השני: תצוגה, הגדרות ופעולות ---------- */
  function preview() {
    const el = $('mv-prev'); if (!el) return;
    if (!Z) { el.innerHTML = '<div class="mk-empty">בוחרים מבוך מהרשימה.</div>'; return; }
    const own = !!Z.src.id;
    el.innerHTML = `<h2 class="k-h">2. ${esc(Z.t || 'מבוך בלי שם')}</h2>
      ${Z.st ? `<p class="mv-story">${esc(Z.st)}</p>` : ''}
      <div class="mv-map" id="mv-map"></div>
      <div class="mv-acts">
        <button class="btn gold big" data-a="play">▶ על הלוח</button>
        <button class="btn" data-a="print">🖨️ הדפסה</button>
        ${OFF ? '' : '<button class="btn" data-a="task">📤 משימה לתלמידים</button>'}
      </div>
      <div class="mv-set">
        <div><b>רמה</b><div class="seg" data-s="v">${LV.slice(1).map((l, i) => `<button data-v="${i + 1}" title="כיתות ${l.sub}">${l.name}<small>${l.sub}</small></button>`).join('')}</div></div>
        <div><b>איך רואים</b><div class="seg" data-s="w">${VIEWS.map(v => `<button data-v="${v[0]}" title="${v[3]}">${v[1]} ${v[2]}</button>`).join('')}</div></div>
        <div><b>מה אוספים בדרך</b><div class="seg" data-s="c">${COLL.map(c => `<button data-v="${c[0]}" title="${c[2]}"${okColl(Z, c[0]) ? '' : ' disabled'}>${c[1]}</button>`).join('')}</div></div>
        <div class="mv-chks"><label class="chk"><input type="checkbox" data-k="L"> 🪜 סולם: רק דרכו מגיעים לסוף</label><label class="chk" data-only="l"><input type="checkbox" data-k="x"> 🤔 אותיות מבלבלות בדרכים הסגורות</label></div>
      </div>
      <div class="mv-det" id="mv-det"></div>
      <div class="row mv-more">
        <button class="btn ghost sm" data-a="new">🔄 מבוך אחר</button>
        <button class="btn ghost sm" data-a="edit">✏️ ${own ? 'עריכה' : 'לשנות אותו'}</button>
        ${OFF ? '' : '<button class="btn ghost sm" data-a="link">🔗 קישור</button><button class="btn ghost sm" data-a="site" title="לשמור את המבוך בחומרים שלי באתר, עם נושא ופרשה">⭐ לחומרים שלי</button>'}
        <button class="btn ghost sm" data-a="file" title="שמירה כקובץ במחשב">💾 שמירה במחשב</button>
        ${OFF ? '' : '<button class="btn ghost sm" data-a="send">📨 שלח למנהל</button>'}
      </div>`;
    el.querySelectorAll('[data-s] button').forEach(b => b.onclick = () => {
      const k = b.parentNode.dataset.s; C[k] = k === 'v' ? +b.dataset.v : b.dataset.v;
      if (k === 'v') S.v = C.v; if (k === 'w') S.w = C.w; save(); mapView();
    });
    el.querySelectorAll('[data-k]').forEach(i => i.onchange = () => { C[i.dataset.k] = i.dataset.k === 'L' ? (i.checked ? 1 : 0) : i.checked; mapView(); });
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => ({
      play: () => start(Z, C), print: printDialog, task: taskDialog, link: shareLink, site: siteSave, file: saveFile, send: sendAdmin,
      new: () => { C.seed = newSeed(); mapView(); },
      edit: () => { if (own) { const y = S.lists.find(x => x.id === Z.src.id); if (y) edit(y); return; } const x = Object.assign(data(Z), { id: uid(), d: Date.now() }); S.lists.unshift(x); select(mine(x), keep()); K.toast('✓ נוצר עותק ב"המבוכים שלי". המבוך שבמאגר לא משתנה.'); edit(x); }
    })[b.dataset.a]());
    mapView();
  }
  function mapView() {
    const el = $('mv-prev'), box = $('mv-map'); if (!box) return;
    if (!okColl(Z, C.c)) C.c = Z.c;
    const m = maze(Z, C);
    box.style.background = MV.THEMES[Z.th].sky; box.innerHTML = MV.draw(m, drawOpts(Z, C)).svg;
    el.querySelectorAll('[data-s] button').forEach(b => b.classList.toggle('on', String(C[b.parentNode.dataset.s]) === b.dataset.v));
    el.querySelectorAll('[data-k]').forEach(i => { i.checked = !!C[i.dataset.k]; });
    el.querySelector('[data-only=l]').hidden = C.c !== 'l';
    $('mv-det').innerHTML = (C.c === 'l' ? `<p>🔤 <b>${esc(Z.q || 'איזו מילה יוצאת?')}</b> התשובה: <b>${esc(Z.w)}</b></p>` : C.c === 'o' ? `<p>🧺 אוספים ${esc(Z.ol || 'חפצים')}: ${Z.n}</p>` : '') +
      (Z.r ? `<p>🏁 ${esc(Z.r)}</p>` : '') + (Z.v || Z.m ? `<p class="mv-pasuk">${Z.v ? '"' + esc(Z.v) + '" ' : ''}${Z.m ? `<span class="mk-mm">📖 ${esc(Z.m)}</span>` : ''}</p>` : '');
  }

  function help() {
    const d = K.dialog(`<h3>❔ איך זה עובד</h3><ol class="mk-help">
      <li>בוחרים מבוך מהמאגר, לפי פרשה או מועד. הפרשה של השבוע מסומנת ב־📅.</li>
      <li>קובעים רמה, איך רואים את המבוך (דו־ממד, תלת־ממד מלמעלה, או הולכים בפנים), ומה אוספים בדרך.</li>
      <li>"▶ על הלוח" משחקים בכיתה. "🖨️ הדפסה" נותנת דף לתלמיד ודף פתרון. "📤 משימה לתלמידים" שולחת לאזור התלמיד.</li>
      <li>"✏️ מבוך חדש" בונה מבוך משלכם: סיפור, ציור להתחלה וציור לסוף, מילה שיוצאת מהאותיות או חפצים לאיסוף.</li></ol>
      <p class="small muted">במשחק זזים בחצים שבמקלדת, בגרירת הציור, או בכפתורי החצים שעל המסך.</p>
      <div class="row"><button class="btn gold" data-x>הבנתי</button></div>`);
    d.el.querySelector('[data-x]').onclick = d.close;
  }

  /* ===================================================================
     מבוך של המורה
     =================================================================== */
  function edit(x) {
    const fresh = !x;
    if (!x) x = { id: uid(), t: '', s: 'bayit', sl: '', e: 'sefer', el: '', st: '', w: '', q: '', o: [], n: 5, ol: '', r: '', m: '', v: '', th: 'gan', c: '', L: 0 };
    x = Object.assign({}, x, { o: clean(x, {}).o, s: clean(x, {}).s, e: clean(x, {}).e });
    let kept = !fresh;
    S.tab = 'new'; tabs();
    const box = $('mv-box'); box.onclick = null;
    const F = (k, l, ph, area) => `<label class="mk-lbl">${l}${area ? `<textarea data-f="${k}" rows="${area}" placeholder="${esc(ph)}"></textarea>` : `<input type="text" data-f="${k}" placeholder="${esc(ph)}">`}</label>`;
    box.innerHTML = `<div class="mv-ed">
      ${OFF ? '' : '<div class="mk-ai"><b>✨ בנו לי עם AI</b><small>כותבים נושא או מדביקים חומר, ומקבלים מבוך שלם שאפשר לתקן.</small><button class="btn gold sm" data-ai>✨ בנה לי עם AI</button></div>'}
      ${F('t', 'שם המבוך', 'למשל: עזרו ליוסף להגיע ליעקב')}
      <div class="mv-two">
        <div class="mv-end"><b>ההתחלה</b><button class="mv-sym" data-pick="s"></button>${F('sl', 'מה כתוב מתחת', 'למשל: יוסף')}</div>
        <div class="mv-end"><b>הסוף</b><button class="mv-sym" data-pick="e"></button>${F('el', 'מה כתוב מתחת', 'למשל: יעקב')}</div>
      </div>
      ${F('st', 'הסיפור: למה פותרים את המבוך?', 'שניים או שלושה משפטים שמספרים לתלמידים לאן צריך להגיע ולמה', 3)}
      <h3 class="mk-kh">🔤 אותיות שאוספים בדרך</h3>
      <div class="mv-two">${F('w', 'המילה שיוצאת', 'למשל: גושן')}${F('q', 'השאלה', 'למשל: באיזו ארץ נפגשו?')}</div>
      <h3 class="mk-kh">🧺 חפצים שאוספים בדרך</h3>
      <div class="mv-objs" data-objs></div>
      <div class="mv-two">${F('ol', 'איך קוראים להם', 'למשל: עגלות')}<label class="mk-lbl">כמה יש במבוך<input type="number" min="1" max="12" data-f="n"></label></div>
      ${F('r', 'מה קרה כשהגיעו לסוף', 'משפט שמופיע לתלמיד כשהוא מצליח', 2)}
      <div class="mv-two">${F('m', 'מראה מקום', 'למשל: בראשית מו, כט')}${F('v', 'פסוק או משפט שיופיע בסוף', '')}</div>
      <h3 class="mk-kh">🎨 הרקע</h3>
      <div class="mk-chips" data-ths>${Object.keys(MV.THEMES).map(k => `<button data-th="${k}">${MV.THEMES[k].i} ${MV.THEMES[k].n}</button>`).join('')}</div>
      <div class="row" style="margin-top:14px"><button class="btn gold" data-ok>✓ סיימתי</button><span class="small muted">נשמר לבד במחשב הזה, תוך כדי כתיבה.</span></div></div>`;
    const syms = () => {
      box.querySelectorAll('[data-pick]').forEach(b => { const k = x[b.dataset.pick]; b.innerHTML = pic(k) + '<span>🔁 להחליף</span>'; });
      box.querySelector('[data-objs]').innerHTML = x.o.map((k, i) => `<button data-rm="${i}" title="להסיר את ${esc(MV.symName(k))}">${pic(k)}<i>✕</i></button>`).join('') + (x.o.length < 6 ? '<button data-add title="להוסיף חפץ">➕</button>' : '');
      box.querySelectorAll('[data-th]').forEach(b => b.classList.toggle('on', b.dataset.th === x.th));
    };
    const fill = () => box.querySelectorAll('[data-f]').forEach(i => { i.value = x[i.dataset.f] == null ? '' : x[i.dataset.f]; });
    let tm = 0;
    const put = () => {
      x.d = Date.now();
      const y = Object.assign({}, x);
      const at = S.lists.findIndex(q => q.id === x.id); if (at >= 0) S.lists[at] = y; else { S.lists.unshift(y); kept = true; }
      const was = Z && Z.src.id === x.id ? C : null, z = mine(y);
      const cfg = was ? Object.assign({}, was) : keep();
      if (was && !(okColl(z, was.c) && was.c !== 'n')) delete cfg.c; else if (!was) delete cfg.c;
      if (was && was.c === 'n' && !was.touched) cfg.c = z.c; if (cfg.c === undefined) cfg.c = z.c;
      select(z, cfg); preview();
    };
    const later = () => { clearTimeout(tm); tm = setTimeout(put, 350); };
    fill(); syms();
    if (kept) { select(mine(x), Z && Z.src.id === x.id ? C : keep()); preview(); } else { Z = mine(x); C = Object.assign({ v: S.v, seed: newSeed(), c: 'n', L: 0, x: true, w: S.w }); preview(); }
    box.oninput = e => { const f = e.target.dataset.f; if (!f) return; x[f] = f === 'n' ? Math.max(1, Math.min(12, +e.target.value || 1)) : e.target.value; later(); };
    box.onclick = e => {
      const p = e.target.closest('[data-pick]'), rm = e.target.closest('[data-rm]'), th = e.target.closest('[data-th]');
      if (p) return pickSym(k => { x[p.dataset.pick] = k; syms(); put(); });
      if (rm) { x.o.splice(+rm.dataset.rm, 1); syms(); return put(); }
      if (e.target.closest('[data-add]')) return pickSym(k => { if (!x.o.includes(k)) x.o.push(k); syms(); put(); });
      if (th) { x.th = th.dataset.th; syms(); return put(); }
      if (e.target.closest('[data-ok]')) { clearTimeout(tm); if (!x.t.trim()) { K.toast('כתבו שם למבוך'); box.querySelector('[data-f=t]').focus(); return; } put(); box.oninput = null; S.tab = 'mine'; save(); src(); app.querySelector('[data-tab=mine]').textContent = `⭐ המבוכים שלי (${S.lists.length})`; K.toast('✓ המבוך נשמר ב"המבוכים שלי"'); if (innerWidth < 900) $('mv-prev').scrollIntoView({ behavior: 'smooth' }); return; }
      if (e.target.closest('[data-ai]')) return askAi(o => { Object.assign(x, o); fill(); syms(); put(); });
    };
    if (fresh) setTimeout(() => { const i = box.querySelector('[data-f=t]'); if (i && !box.contains(document.activeElement)) i.focus({ preventScroll: true }); }, 60);
  }

  /* ---------- בחירת ציור ---------- */
  let lastCat = '';
  function pickSym(then) {
    const cats = SMALIM.order, all = Object.keys(SMALIM.s);
    const d = K.dialog(`<h3>🖼️ בוחרים ציור</h3><input type="text" data-q placeholder="🔍 חיפוש: תיבה, כבש, ספר...">
      <div class="mk-chips mv-cats">${cats.map(c => `<button data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div><div class="mv-grid"></div>
      <div class="or">או סימן משלכם</div><div class="row"><input type="text" data-own maxlength="8" placeholder="סמל או מילה קצרה" style="flex:1;margin:0"><button class="btn" data-use>להשתמש בו</button></div>`);
    d.el.classList.add('mv-pick');
    const g = d.el.querySelector('.mv-grid'), q = d.el.querySelector('[data-q]');
    const show = () => {
      const f = q.value.trim(), l = f ? all.filter(k => (SMALIM.s[k][0] + ' ' + SMALIM.s[k][1]).includes(f)) : all.filter(k => SMALIM.s[k][1] === lastCat);
      g.innerHTML = l.map(k => `<button data-y="${k}">${pic(k)}<span>${esc(SMALIM.s[k][0])}</span></button>`).join('') || '<p class="muted">לא מצאתי ציור כזה. אפשר לכתוב סימן משלכם למטה.</p>';
      d.el.querySelectorAll('[data-cat]').forEach(b => b.classList.toggle('on', !f && b.dataset.cat === lastCat));
    };
    if (!cats.includes(lastCat)) lastCat = cats[0];
    q.oninput = show; show();
    d.el.addEventListener('click', e => {
      const c = e.target.closest('[data-cat]'), y = e.target.closest('[data-y]');
      if (c) { lastCat = c.dataset.cat; q.value = ''; show(); g.scrollTop = 0; }
      if (y) { d.close(); then(y.dataset.y); }
      if (e.target.closest('[data-use]')) { const v = d.el.querySelector('[data-own]').value.trim(); if (!v) return; d.close(); then('*' + v); }
    });
  }

  /* ---------- בנייה עם AI ---------- */
  function aiPrompt(mt) {
    return `אני מורה בתלמוד תורה, ומכין לתלמידים מבוך שקשור לחומר הלימוד. החומר:
${mt || '(כתבו כאן את הנושא ואת הכיתה)'}

הכן לי תוכן למבוך אחד. כתוב בדיוק את השורות האלה, כל אחת בשורה נפרדת, בלי שום טקסט נוסף:
שם: (למשל: עזרו ליוסף להגיע ליעקב)
סיפור: (שניים או שלושה משפטים קצרים לתלמידים: מי יוצא לדרך, לאן ולמה)
ציור התחלה: (שם אחד מתוך רשימת הציורים שלמטה)
כיתוב התחלה: (מילה או שתיים)
ציור סוף: (שם אחד מתוך רשימת הציורים)
כיתוב סוף: (מילה או שתיים)
מילה: (מילה אחת של 3 עד 8 אותיות, בלי ניקוד, שהיא התשובה לשאלה)
שאלה: (שאלה ברורה שהתשובה היחידה עליה היא המילה)
חפצים: (אחד עד שלושה שמות מתוך רשימת הציורים, עם פסיק ביניהם, שמתאימים לאסוף בדרך)
שם החפצים: (איך קוראים לכולם יחד, למשל: נרות)
כמה: (מספר בין 3 ל-8)
סיום: (משפט אחד: מה קרה כשהגיעו)
מראה מקום: (רק אם אתה בטוח לגמרי. אם לא, השאר ריק)
רקע: (אחד מאלה: ${Object.values(MV.THEMES).map(t => t.n).join(', ')})

כללים: תוכן מדויק לפי התורה והמסורת, בלשון של כבוד, ובשפה שמתאימה לגיל. לא להמציא מקורות.
רשימת הציורים: ${Object.values(SMALIM.s).map(x => x[0]).join(', ')}`;
  }
  function readAi(text) {
    const f = {}; String(text || '').replace(/\*\*/g, '').split(/\r?\n/).forEach(l => { const m = /^\s*(?:[-•*]\s*)?([א-ת ]+?)\s*[:：]\s*(.*)$/.exec(l); if (m) f[m[1].trim()] = m[2].trim(); });
    const names = Object.keys(SMALIM.s), sym = n => { n = String(n || '').replace(/[."]/g, '').trim(); return n && (names.find(k => SMALIM.s[k][0] === n) || names.find(k => SMALIM.s[k][0].includes(n) || n.includes(SMALIM.s[k][0]))) || ''; };
    const o = {}, set = (k, v) => { if (v) o[k] = v; };
    set('t', f['שם']); set('st', f['סיפור']); set('s', sym(f['ציור התחלה'])); set('sl', f['כיתוב התחלה']); set('e', sym(f['ציור סוף'])); set('el', f['כיתוב סוף']);
    set('w', (f['מילה'] || '').replace(/[֑-ׇ]/g, '')); set('q', f['שאלה']); set('ol', f['שם החפצים']); set('r', f['סיום']); set('m', f['מראה מקום']); set('n', +f['כמה'] || 0);
    const ob = [...new Set((f['חפצים'] || '').split(',').map(sym).filter(Boolean))]; if (ob.length) o.o = ob.slice(0, 6);
    const th = Object.keys(MV.THEMES).find(k => MV.THEMES[k].n === f['רקע']); set('th', th);
    return o;
  }
  function askAi(then) {
    if (!window.Ai) return K.toast('ה-AI לא נטען. רעננו את הדף.');
    Ai.open({
      id: 'mavoch', title: 'מבוך עם AI', ask: 'על מה המבוך? כתבו נושא וכיתה, ואם יש, גם את החומר עצמו',
      example: 'למשל: פרשת ויגש, כיתה ג. יוסף יוצא לקראת יעקב אביו...', note: 'המבוך החדש יחליף את מה שכתוב עכשיו בטופס.', pasteTip: 'ואת התשובה מדביקים כאן בחלון',
      prompt: aiPrompt,
      apply: text => { const o = readAi(text); if (!o.t && !o.st) return 'לא מצאתי מבוך בתשובה של ה-AI.'; then(o); K.toast('✓ המבוך נבנה. קראו את הסיפור, השאלה ומראה המקום, ובדקו שהכל מדויק.'); return true; }
    });
  }

  /* ===================================================================
     המשחק
     =================================================================== */
  function start(z, c) {
    if (play) play.stop();
    Z = z; C = c;
    if (c.w !== '2' && !MV3D.supported()) { c.w = '2'; K.toast('במחשב הזה אין תלת־ממד, ולכן המבוך נפתח בדו־ממד.'); }
    const m = maze(z, c), lock = Q.get('k') === '1' && TASK;
    const st = { pos: m.start, got: m.items.map(() => false), trail: [m.start], seen: [m.start], hints: 0, sol: false, over: false };
    const th = MV.THEMES[z.th], need = m.items.filter(i => i.ok).length;
    let g3 = null, dr = null, dead = false, T = false, walkQ = [], walkT = 0, tray = [];
    document.documentElement.style.setProperty('--sky', th.sky);
    app.className = 'mk-play mv-play' + (TASK ? ' task' : '') + (th.dark ? ' dark' : '');
    app.innerHTML = `<header class="k-head mk-head mk-pbar">${TASK ? '' : '<button class="btn ghost sm" id="mv-back" title="חזרה">→<span> חזרה</span></button>'}<h1>🌀 ${esc(z.t)}</h1>
      <div class="mk-tools">
        ${lock ? '' : `<div class="seg" id="mv-views">${VIEWS.map(v => `<button data-v="${v[0]}" title="${v[2]}: ${v[3]}" class="${v[0] === c.w ? 'on' : ''}">${v[1]}<span> ${v[2]}</span></button>`).join('')}</div>`}
        ${TASK ? '' : `<select id="mv-lvl" title="רמה">${LV.slice(1).map((l, i) => `<option value="${i + 1}"${i + 1 === c.v ? ' selected' : ''}>${l.name} (${l.sub})</option>`).join('')}</select>`}
        <button class="btn ghost sm" id="mv-hint" title="מראה את הצעדים הבאים">💡<span> רמז</span></button>
        ${TASK ? '' : '<button class="btn ghost sm" id="mv-sol" title="הדרך כולה">👁<span> פתרון</span></button><button class="btn ghost sm" id="mv-new" title="מבוך אחר לאותו סיפור">🔄<span> מבוך אחר</span></button>'}
        <button class="btn ghost sm ico" id="mv-snd"></button>
      </div></header>
      <div class="mv-tray" id="mv-tray"></div>
      <div class="mv-stage" id="mv-stage"><div class="mv-board" id="mv-board"></div>
        <canvas class="mv-mini" id="mv-mini" width="300" height="200" hidden title="המקומות שכבר עברתם בהם"></canvas>
        <div class="mv-pad" id="mv-pad"><button data-d="3" aria-label="קדימה">▲</button><button data-d="2" aria-label="שמאלה">◀</button><button data-d="1" aria-label="אחורה">▼</button><button data-d="0" aria-label="ימינה">▶</button></div>
      </div>`;
    const board = $('mv-board'), stage = $('mv-stage');
    K.soundButton($('mv-snd'));
    $('mv-hint').onclick = hint;
    if (!TASK) {
      $('mv-back').onclick = () => { history.replaceState(null, '', location.pathname); maker(); };
      $('mv-new').onclick = () => { c.seed = newSeed(); start(z, c); };
      $('mv-lvl').onchange = e => { c.v = S.v = +e.target.value; save(); c.seed = newSeed(); start(z, c); };
      $('mv-sol').onclick = () => { st.sol = !st.sol; $('mv-sol').classList.toggle('on', st.sol); if (g3) g3.solution(st.sol); else draw(); if (st.sol) st.used = true; };
    }
    if ($('mv-views')) $('mv-views').onclick = e => {
      const b = e.target.closest('[data-v]'); if (!b || b.dataset.v === c.w) return;
      if (b.dataset.v !== '2' && !MV3D.supported()) return K.toast('במחשב הזה אין תלת־ממד.');
      c.w = b.dataset.v; if (!TASK) { S.w = c.w; save(); } $('mv-views').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); view();
    };
    $('mv-pad').onclick = e => { const b = e.target.closest('[data-d]'); if (b) key(+b.dataset.d); };

    /* ---- התצוגה ---- */
    async function view() {
      stopWalk(); if (g3) { g3.stop(); g3 = null; } board.innerHTML = ''; dr = null;
      stage.dataset.w = c.w; $('mv-mini').hidden = c.w !== 'w';
      if (c.w === '2') return draw();
      board.innerHTML = '<div class="mv-load">בונים את המבוך...</div>';
      try {
        const want = c.w, o = { m, th: z.th, s: z.s, sl: z.sl, e: z.e, el: z.el, view: c.w, st: { get pos() { return st.pos; }, get got() { return st.got; }, get trail() { return st.seen; } }, move: step, turned: mini };
        const g = await MV3D.mount(board, o);
        if (dead || c.w !== want) return g.stop();
        g3 = g; const l = board.querySelector('.mv-load'); if (l) l.remove(); if (st.sol) g3.solution(true); mini();
      } catch (e) { if (dead) return; c.w = '2'; K.toast('התלת־ממד לא נטען, ולכן המבוך נפתח בדו־ממד.'); if ($('mv-views')) $('mv-views').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === '2')); view(); }
    }
    function draw() {
      T = board.clientHeight > board.clientWidth * 1.08;
      dr = MV.draw(m, drawOpts(z, c, { T, solution: st.sol })); board.innerHTML = dr.svg;
      m.items.forEach((_, i) => { if (st.got[i]) board.querySelector(`.mv-item[data-k="${i}"]`).classList.add('got'); });
      board.querySelector('.mv-tok').innerHTML = `<circle r="17" fill="#fff" stroke="${th.trail}" stroke-width="3"/><image href="${MV.symUrl(z.s)}" x="-16" y="-16" width="32" height="32"/>`;
      board.querySelector('.mv-bs').style.opacity = .55;
      token();
    }
    function token() {
      if (!dr) return; const p = dr.P(st.pos), k = board.querySelector('.mv-tok'); k.setAttribute('transform', `translate(${p[0]} ${p[1]})`); k.style.transform = `translate(${p[0]}px,${p[1]}px)`;
      const pts = st.trail.map(x => dr.P(x).join(' ')).join('L');
      board.querySelector('.mv-trail').innerHTML = `<path d="M${pts}" fill="none" stroke="${th.trail}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>`;
    }
    // המפה הקטנה בהליכה: רק מה שכבר ראו
    function mini() {
      const cv = $('mv-mini'); if (!cv || cv.hidden || !g3) return;
      const g = cv.getContext('2d'), k = Math.min(cv.width / (m.W + 1), cv.height / (m.H + 1)), ox = (cv.width - k * m.W) / 2, oy = (cv.height - k * m.H) / 2, X = i => ox + (m.X(i) + .5) * k, Y = i => oy + (m.Y(i) + .5) * k;
      g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = 'rgba(40,22,6,.82)'; g.fillRect(0, 0, cv.width, cv.height);
      g.strokeStyle = '#f5e8c4'; g.lineWidth = k * .62; g.lineCap = 'round';
      const sn = new Set(st.seen);
      st.seen.forEach(i => { g.beginPath(); g.moveTo(X(i), Y(i)); g.lineTo(X(i) + .01, Y(i)); g.stroke(); for (let d = 0; d < 4; d++) { const j = m.next(i, d); if (j >= 0) { g.beginPath(); g.moveTo(X(i), Y(i)); const h = sn.has(j) ? 1 : .5; g.lineTo(X(i) + (X(j) - X(i)) * h, Y(i) + (Y(j) - Y(i)) * h); g.stroke(); } } });
      g.fillStyle = '#ffd84d'; g.font = `${k * 1.5}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⭐', X(m.end), Y(m.end));
      g.save(); g.translate(X(st.pos), Y(st.pos)); g.rotate([Math.PI / 2, Math.PI, -Math.PI / 2, 0][g3.dir]); g.fillStyle = '#d1331f'; g.beginPath(); g.moveTo(0, -k * .62); g.lineTo(k * .46, k * .46); g.lineTo(-k * .46, k * .46); g.fill(); g.restore();
    }
    function trayView() {
      const el = $('mv-tray');
      if (c.c === 'l') {
        const w = letters(z.w).length;
        el.innerHTML = `<span class="mv-need">🔤 ${esc(z.q || 'איזו מילה יוצאת מהאותיות?')}</span><span class="mv-tiles">${tray.map(i => `<b>${m.items[i].ch}</b>`).join('')}${'<b class="e"></b>'.repeat(Math.max(0, w - tray.length))}</span>`;
      } else if (c.c === 'o') {
        el.innerHTML = `<span class="mv-need">🧺 ${esc(z.ol || 'חפצים')}: <b>${tray.length}</b> מתוך <b>${need}</b></span><span class="mv-tiles">${m.items.map((it, i) => `<b class="o${st.got[i] ? '' : ' e'}">${pic(it.s)}</b>`).join('')}</span>`;
      } else el.innerHTML = `<span class="mv-need">${pic(z.s)} ${esc(z.sl)} ⋯ ${pic(z.e)} ${esc(z.el)}</span>`;
    }

    /* ---- צעד ---- */
    function step(d) {
      if (st.over || dead) return false;
      const a = st.pos, b = m.next(a, d); if (b < 0) return false;
      const climb = m.ladder && (a === m.ladder.a && b === m.ladder.b || a === m.ladder.b && b === m.ladder.a);
      st.pos = b;
      const at = st.trail.indexOf(b); if (at >= 0) st.trail.length = at + 1; else st.trail.push(b);
      if (!st.seen.includes(b)) st.seen.push(b);
      if (climb) K.snd.roll();
      if (g3) { g3.moved(a, b, () => { if (g3) g3.sync(); }); mini(); setTimeout(() => arrive(b), climb ? 900 : 180); }
      else { if (climb) { const k = board.querySelector('.mv-tok image'); k.classList.remove('climb'); void k.getBoundingClientRect(); k.classList.add('climb'); } token(); arrive(b); }
      return true;
    }
    function arrive(b) {
      if (dead || st.over) return;
      const i = m.items.findIndex((it, k) => it.c === b && !st.got[k]);
      if (i >= 0) {
        st.got[i] = true; tray.push(i); K.snd.up(); trayView();
        if (g3) g3.sync(); else { const e = board.querySelector(`.mv-item[data-k="${i}"]`); if (e) e.classList.add('got'); }
      }
      if (b === m.end) {
        const left = c.c === 'o' ? need - tray.length : 0;
        if (left) { stopWalk(); K.snd.down(); return K.toast(left === 1 ? 'כמעט. חסר עוד אחד, ואז אפשר לסיים.' : `עוד לא. חסרים עוד ${left}, ואז אפשר לסיים.`); }
        st.over = true; stopWalk(); setTimeout(() => { if (!dead) finish(); }, g3 ? 260 : 350);
      }
    }
    function key(d) { stopWalk(); if (st.over) return; if (g3) g3.key(d); else if (dr) step(MV.dirOf(d, T)); }
    const onKey = e => {
      if (e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName) || document.querySelector('.shade.on')) return;
      const d = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].indexOf(e.key); if (d < 0) return;
      e.preventDefault(); if (stage.querySelector('.mk-win')) return; key(d);
    };
    addEventListener('keydown', onKey);

    /* ---- גרירה ונגיעה בדו־ממד ---- */
    const route = (a, b) => { const pr = m.dist(a).pr, out = [b]; while (out[0] !== a) out.unshift(pr[out[0]]); return out; };
    function stopWalk() { walkQ = []; clearTimeout(walkT); walkT = 0; }
    function walk() { walkT = 0; if (!walkQ.length || st.over || dead) return; const n = walkQ.shift(), d = [0, 1, 2, 3].find(q => m.next(st.pos, q) === n); if (d == null) return stopWalk(); step(d); walkT = setTimeout(walk, 62); }
    let down = false;
    const aim = e => {
      if (!dr || st.over) return;
      const svg = board.querySelector('svg'), r = svg.getBoundingClientRect(), k = Math.min(r.width / dr.vw, r.height / dr.vh);
      const b = dr.toCell((e.clientX - r.left - (r.width - dr.vw * k) / 2) / k, (e.clientY - r.top - (r.height - dr.vh * k) / 2) / k);
      if (b < 0 || b === (walkQ.length ? walkQ[walkQ.length - 1] : st.pos)) return;
      const p = route(st.pos, b); if (p.length > 8 && !st.trail.includes(b)) return;   // רחוק מדי: שלא ידלגו על החיפוש
      stopWalk(); walkQ = p.slice(1); walk();
    };
    board.addEventListener('pointerdown', e => { if (c.w !== '2') return; down = true; e.preventDefault(); aim(e); });
    board.addEventListener('pointermove', e => { if (down && c.w === '2') aim(e); });
    const up = () => { down = false; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);

    function hint() {
      if (st.over) return; st.hints++;
      let to = m.end;
      if (c.c === 'o') { const ds = m.dist(st.pos).ds; let best = -1; m.items.forEach((it, i) => { if (!st.got[i] && (best < 0 || ds[it.c] < ds[best])) best = it.c; }); if (best >= 0) to = best; }
      const p = route(st.pos, to).slice(0, 7);
      if (g3) { g3.hint(p.slice(0, 5)); mini(); setTimeout(() => { if (g3 && !dead) g3.solution(st.sol); }, 5000); return; }
      const old = board.querySelector('.mv-hint'); if (old) old.remove();
      const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('class', 'mv-hint'); e.setAttribute('d', 'M' + p.map(x => dr.P(x).join(' ')).join('L')); board.querySelector('svg').insertBefore(e, board.querySelector('.mv-tok')); setTimeout(() => e.remove(), 3500);
    }

    /* ---- הסיפור בהתחלה, והסוף ---- */
    const over = html => { const o = document.createElement('div'); o.className = 'mk-win mv-over'; o.innerHTML = `<div class="mk-wincard">${html}</div>`; stage.appendChild(o); return o; };
    function intro() {
      const o = over(`<div class="mv-duo big">${pic(z.s)}<i>⋯</i>${pic(z.e)}</div><h2>${esc(z.t)}</h2>${z.st ? `<p>${esc(z.st)}</p>` : ''}${todo(z, c).map(x => `<p class="mv-todo">${x}</p>`).join('')}<button class="btn gold big" data-go>▶ יוצאים לדרך</button><p class="small muted mv-how">זזים בחצים שבמקלדת, בגרירה, או בכפתורים שעל המסך</p>`);
      const b = o.querySelector('[data-go]'); b.onclick = () => { o.remove(); K.snd.tick(); }; setTimeout(() => b.focus({ preventScroll: true }), 50);
    }
    function finish() {
      if (c.c !== 'l') return end();
      // מסדרים את האותיות שנאספו לתשובה
      const w = [...letters(z.w)], gaps = z.w.replace(/[^א-ת ]/g, '').trim(), pool = MV.shuffle(tray.map(i => m.items[i].ch), MV.rng(c.seed + 5)), put = [];
      const cuts = []; { let n = 0; [...gaps].forEach(ch => { if (ch === ' ') cuts.push(n); else n++; }); }
      const o = over(`<h2>הגעתם!</h2><p>עכשיו מסדרים את האותיות, ועונים על השאלה:</p><p class="mv-q">${esc(z.q || 'איזו מילה יוצאת?')}</p><div class="mv-slots"></div><div class="mv-pool"></div><p class="mv-msg" aria-live="polite">&nbsp;</p><div class="row" style="justify-content:center"><button class="btn ghost sm" data-h>💡 אות ראשונה שחסרה</button>${z.m ? `<span class="mk-mm">📖 ${esc(z.m)}</span>` : ''}</div>`);
      const msg = o.querySelector('.mv-msg');
      const show = () => {
        o.querySelector('.mv-slots').innerHTML = w.map((_, i) => `<button data-i="${i}" class="${put[i] == null ? '' : 'f'}${cuts.includes(i) ? ' gap' : ''}">${put[i] == null ? '' : pool[put[i]]}</button>`).join('');
        o.querySelector('.mv-pool').innerHTML = pool.map((ch, i) => `<button data-p="${i}"${put.includes(i) ? ' disabled' : ''}>${ch}</button>`).join('');
      };
      const check = () => {
        if (w.some((_, i) => put[i] == null)) return;
        if (w.every((ch, i) => MV.base(pool[put[i]]) === MV.base(ch))) { K.snd.up(); o.classList.add('ok'); setTimeout(() => { if (!dead) { o.remove(); end(); } }, 700); }
        else { K.snd.down(); st.miss = (st.miss || 0) + 1; msg.textContent = 'עוד לא. נוגעים באות כדי להחזיר אותה, ומנסים שוב.'; }
      };
      const add = p => { const i = w.findIndex((_, k) => put[k] == null); if (i < 0) return; put[i] = p; K.snd.tick(); show(); check(); };
      o.onclick = e => {
        const p = e.target.closest('[data-p]'), i = e.target.closest('[data-i]');
        if (p) return add(+p.dataset.p);
        if (i) { put[+i.dataset.i] = null; msg.innerHTML = '&nbsp;'; return show(); }
        if (e.target.closest('[data-h]')) {
          st.hints++; const k = w.findIndex((ch, q) => put[q] == null || MV.base(pool[put[q]]) !== MV.base(ch)); if (k < 0) return;
          for (let q = k; q < w.length; q++) put[q] = null;
          const f = pool.findIndex((ch, q) => ch === w[k] && !put.includes(q)); if (f >= 0) put[k] = f; msg.innerHTML = '&nbsp;'; show(); check();
        }
      };
      show();
    }
    function end() {
      const stars = Math.max(1, 3 - (st.hints || st.miss > 1 ? 1 : 0) - (st.used ? 1 : 0));
      confetti(); K.snd.win();
      const o = over(`<div class="mk-winstar">${'⭐'.repeat(stars)}</div>${pic(z.e, 'mv-endpic')}<h2>כל הכבוד!</h2>${c.c === 'l' ? `<p class="mv-q">${esc(z.w)}</p>` : ''}${z.r ? `<p>${esc(z.r)}</p>` : ''}${z.v || z.m ? `<p class="mv-pasuk">${z.v ? `"${esc(z.v)}"` : ''}${z.m ? ` <span class="mk-mm">📖 ${esc(z.m)}</span>` : ''}</p>` : ''}<div class="row" style="justify-content:center">${TASK ? '' : '<button class="btn gold" data-n>🔄 מבוך אחר</button>'}<button class="btn ghost" data-x>סגירה</button></div>`);
      o.querySelector('[data-x]').onclick = () => o.remove();
      if (!TASK) o.querySelector('[data-n]').onclick = () => { c.seed = newSeed(); start(z, c); };
      if (TASK && window.parent !== window) { try { window.parent.postMessage({ type: 'otzar-done', stars }, location.origin); } catch (e) { /* לא בתוך האתר */ } }
    }

    let rz = 0; const onSize = () => { clearTimeout(rz); rz = setTimeout(() => { if (!dead && c.w === '2' && (board.clientHeight > board.clientWidth * 1.08) !== T) draw(); }, 150); };
    addEventListener('resize', onSize);
    play = { m, st, step, stop() { dead = true; stopWalk(); if (g3) g3.stop(); g3 = null; removeEventListener('keydown', onKey); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('resize', onSize); } };
    trayView(); view(); intro();
  }

  /* ===================================================================
     הדפסה
     =================================================================== */
  function sheet(z, c, seed, sol, ver) {
    const cc = Object.assign({}, c, { seed }), m = maze(z, cc);   // הדף לרוחב: כך המשבצות גדולות ככל האפשר
    const svg = MV.draw(m, drawOpts(z, cc, { print: true, solution: sol })).svg;
    const w = letters(z.w), words = z.w.replace(/[^א-ת ]/g, '').trim().split(' ');
    const boxes = words.map(x => `<span class="mvp-w">${[...x].map(ch => `<i>${sol ? ch : ''}</i>`).join('')}</span>`).join('');
    const foot = c.c === 'l' && w ? `<div class="mvp-q"><b>${esc(z.q || 'איזו מילה יוצאת מהאותיות?')}</b><div class="mvp-boxes">${boxes}</div></div>`
      : c.c === 'o' ? `<div class="mvp-q"><b>מה אספתי? ${esc(z.ol || '')}</b><div class="mvp-objs">${m.items.map(it => `<span>${pic(it.s)}<i>${sol ? '✓' : ''}</i></span>`).join('')}</div></div>` : '';
    return `<section class="mvp"><div class="pr-bsd">בס"ד</div><h1 class="pr-title">${esc(z.t)}${ver ? ` <small>(נוסח ${ver})</small>` : ''}${sol ? ' <small>פתרון למורה</small>' : ''}</h1>
      ${sol ? '' : `<div class="pr-name"><span>שם: ____________________</span><span>כיתה: ________</span></div>${z.st ? `<p class="mvp-st">${esc(z.st)}</p>` : ''}<p class="mvp-todo">${todo(z, cc, true).join(' ')}</p>`}
      <div class="mvp-m">${svg}</div>${foot}
      ${sol && z.r ? `<p class="mvp-st">${esc(z.r)}</p>` : ''}${z.m || z.v ? `<p class="mvp-src">${sol && z.v ? `"${esc(z.v)}" ` : ''}${z.m ? '📖 ' + esc(z.m) : ''}</p>` : ''}
      <div class="mvp-brand"><span class="pr-mark">א</span> אוצר למורה · ${SITE}</div></section>`;
  }
  function printDialog() {
    if (!guard()) return;
    const d = K.dialog(`<h3>🖨️ הדפסת המבוך</h3>
      <label class="chk"><input type="checkbox" data-o="st" checked> דף לתלמיד</label><label class="chk"><input type="checkbox" data-o="sol" checked> דף פתרון למורה</label>
      <label class="mk-lbl" style="margin-top:8px">כמה מבוכים שונים לאותו סיפור<select data-o="n">${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}">${n === 1 ? 'אחד לכולם' : n + ' נוסחים'}</option>`).join('')}</select></label>
      <p class="small muted">עם כמה נוסחים, מי שיושב ליד לא יכול להעתיק את הדרך. בחלון ההדפסה אפשר גם לשמור כקובץ.</p>
      <div class="row"><button class="btn gold" data-ok>🖨️ להדפסה</button><button class="btn ghost" data-no>ביטול</button></div>`);
    const v = k => d.el.querySelector(`[data-o=${k}]`);
    d.el.querySelector('[data-no]').onclick = d.close;
    d.el.querySelector('[data-ok]').onclick = () => {
      const a = v('st').checked, b = v('sol').checked, n = +v('n').value; if (!a && !b) return K.toast('סמנו מה להדפיס');
      d.close(); const seeds = Array.from({ length: n }, (_, i) => i ? C.seed + i * 7919 : C.seed), nm = i => n > 1 ? ['א', 'ב', 'ג', 'ד', 'ה', 'ו'][i] : '';
      $('print').innerHTML = (a ? seeds.map((s, i) => sheet(Z, C, s, false, nm(i))).join('') : '') + (b ? seeds.map((s, i) => sheet(Z, C, s, true, nm(i))).join('') : '');
      setTimeout(() => window.print(), 120);
    };
  }

  /* ===================================================================
     משימה, קישור, שמירה
     =================================================================== */
  function taskDialog() {
    if (!guard()) return;
    const d = K.dialog(`<h3>📤 מבוך כמשימה</h3><p>איך התלמידים יראו את המבוך?</p><div class="mk-plist mk-topts">
      ${VIEWS.map(v => `<button class="btn${v[0] === C.w ? ' gold' : ' ghost'}" data-v="${v[0]}"><b>${v[1]} ${v[2]}</b><small>${v[3]}</small></button>`).join('')}
      <button class="btn ghost" data-v="*"><b>🙂 כל תלמיד בוחר</b><small>מתחילים בדו־ממד, ואפשר להחליף</small></button></div>
      <p class="small muted" style="margin:10px 0 0">רמה: ${LV[C.v].name}. המשימה נחשבת כבוצעה כשהתלמיד מגיע לסוף${C.c === 'l' ? ' ועונה על השאלה' : ''}.</p>`);
    d.el.addEventListener('click', async e => {
      const b = e.target.closest('[data-v]'); if (!b) return; d.close();
      const free = b.dataset.v === '*', step = URL0 + '?' + await query(Z, C, { task: true, w: free ? '2' : b.dataset.v, lock: !free });
      const url = '/talmid/more/?step=' + encodeURIComponent(step) + '&shem=' + encodeURIComponent('מבוך: ' + Z.t);
      const w = window.open(url, '_blank'); if (!w) location.href = url; else K.toast('נפתח דף "כניסת מורה". בוחרים כיתה ולוחצים "שמירה ושליחה לתלמידים".');
    });
  }
  async function copy(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } ta.remove(); return ok;
    }
  }
  async function shareLink() {
    if (!guard()) return;
    const u = location.origin + URL0 + '?' + await query(Z, C);
    if (await copy(u)) return K.toast('✓ הקישור הועתק. מי שפותח אותו מקבל את המבוך הזה בדיוק.');
    const d = K.dialog(`<h3>🔗 הקישור למבוך</h3><p class="small muted">מסמנים ומעתיקים:</p><input type="text" readonly value="${esc(u)}" dir="ltr"><div class="row"><button class="btn gold" data-x>סגירה</button></div>`);
    d.el.querySelector('input').select(); d.el.querySelector('[data-x]').onclick = d.close;
  }
  async function siteSave() {
    if (!guard()) return;
    if (!window.Tagit) return K.toast('לא הצלחתי לטעון את חלון השמירה. רעננו את הדף.');
    const q = await query(Z, C, { free: true }), tags = { nose: '', kitot: [['א', 'ב'], ['ג', 'ד'], ['ה', 'ו'], ['ז', 'ח']][C.v - 1], parasha: [], moed: [] };
    const p = Z.src.b && B.p[Z.src.b.split('.')[0]].t, hit = (l, t) => (l || []).filter(x => x === p || new RegExp('(^|[\\s"״\'-])' + x + '($|[\\s"״\'-])').test(t));
    tags.parasha = hit(Tagit.PARASHOT, p || Z.t); tags.moed = hit(Tagit.MOADIM, p || Z.t); if (tags.parasha.length) tags.nose = 'פרשת שבוע'; else if (tags.moed.length) tags.nose = 'חגים';
    const yq = v => JSON.stringify(String(v || '').replace(/[{}%]/g, ''));
    Tagit.dialog({
      name: 'מבוך: ' + (Z.t || 'המבוך שלי'), tags,
      save: async (tg, name, pw) => {
        const n = new Date(), p2 = x => String(x).padStart(2, '0'), day = `${n.getFullYear()}-${p2(n.getMonth() + 1)}-${p2(n.getDate())}`, slug = `mavoch-${day}-${p2(n.getHours())}${p2(n.getMinutes())}${p2(n.getSeconds())}`;
        const md = ['---', 'title: ' + yq(name)].concat(Tagit.frontMatter(tg), ['icon: 🌀', 'sug: משחק', 'file: ' + JSON.stringify('/kelim/files/mavoch.html?' + q), 'date: ' + day, '---', String(Z.st || Z.t).replace(/[{}%]/g, ''), '']).join('\n');
        await Tagit.siteSave(pw, '_kelim/' + slug + '.md', md, 'מבוך: ' + name);
        return '/kelim/' + slug + '/';
      }
    });
  }
  const fileData = () => Object.assign(data(Z), { cfg: { v: C.v, c: C.c, L: C.L, x: C.x, w: C.w, seed: C.seed } });
  function saveFile() { if (!window.Shmira) return K.toast('השמירה במחשב לא נטענה. רעננו את הדף.'); if (guard()) Shmira.download(fileData(), { sug: SUG, title: Z.t || 'המבוך שלי' }); }
  async function openFile() {
    if (!window.Shmira) return K.toast('הפתיחה מהמחשב לא נטענה. רעננו את הדף.');
    const d = await Shmira.upload({ sug: SUG }); if (!d) return;
    if (!d.t && !d.st) return K.toast('לא מצאתי מבוך בקובץ הזה.');
    const x = Object.assign(data(clean(d, {})), { id: uid(), d: Date.now() }), g = d.cfg || {}; S.lists.unshift(x);
    select(mine(x), { v: Math.max(1, Math.min(4, +g.v || 2)), seed: +g.seed || newSeed(), L: g.L ? 1 : 0, x: g.x !== false, w: /^[2tw]$/.test(g.w) ? g.w : '2', ...(/^[lon]$/.test(g.c) ? { c: g.c } : {}) });
    S.tab = 'mine'; save(); maker(); K.toast('✓ המבוך נפתח ונשמר ב"המבוכים שלי".');
  }
  async function sendAdmin() {
    if (!window.Shmira) return K.toast('"שלח למנהל" לא נטען. רעננו את הדף.'); if (!guard()) return;
    Shmira.send({ sug: SUG, title: 'מבוך: ' + (Z.t || 'המבוך שלי'), data: fileData(), link: location.origin + URL0 + '?' + await query(Z, C) });
  }

  /* ---------- התחלה ---------- */
  (async function () {
    if (Q.get('b') || Q.get('d')) {
      let z = null; try { z = Q.get('b') ? bank(Q.get('b').replace(/-(\d+)$/, '.$1')) : clean(await unpack(Q.get('d')), { d: 1 }); } catch (e) { z = null; }
      if (z) { const cfg = cfgFromUrl(); Z = z; C = Object.assign({ v: 2, seed: newSeed(), c: z.c, L: z.L, x: true, w: '2' }, cfg); if (!okColl(z, C.c)) C.c = z.c; if (!TASK) luach(); return start(Z, C); }
      if (TASK) { app.innerHTML = '<div class="mk-empty" style="margin:40px">המבוך לא נפתח. בקשו מהמורה לשלוח את המשימה שוב.</div>'; return; }
      K.toast('הקישור לא תקין. אפשר לבחור מבוך מהמאגר.');
    }
    await luach();
    const own = S.sel && S.sel.id && S.lists.find(x => x.id === S.sel.id);
    if (now[0] && !own) S.open = now[0];
    select(own ? mine(own) : bank((S.open || now[0] || 'bereshit') + '.0') || bank('bereshit.0'));
    maker();
  })();
  window.MAVOCH = { get play() { return play; }, readAi, start, get Z() { return Z; }, get C() { return C; } };   // לבדיקות
})();
