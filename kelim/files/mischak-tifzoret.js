// תפזורת: מוצאים מילים בטבלת אותיות. על הלוח מסמנים בגרירה (או נגיעה באות הראשונה ובאחרונה).
(function () {
  'use strict';
  const { esc, letters, rng, shuffle, ALEF, mm } = M;
  // [שורה, עמודה]. עמודה עולה = בכיוון הקריאה (בעברית מימין לשמאל, באנגלית משמאל לימין)
  const LV = {
    1: { n: 9, max: 8, dirs: [[0, 1], [1, 0]], txt: 'ישר ולמטה' },
    2: { n: 12, max: 12, dirs: [[0, 1], [1, 0], [1, 1], [0, -1]], txt: 'ישר, למטה, באלכסון והפוך' },
    3: { n: 14, max: 16, dirs: [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]], txt: 'כל הכיוונים' }
  };
  // הגדרות מדויקות של המורה: { n: כמה משבצות בצד (0 = לפי הרמה), dr: הכיוונים ('' = לפי הרמה), mx: כמה מילים (0 = לפי הרמה) }
  const DIRS = { r: ['ישר', [[0, 1]]], d: ['מלמעלה למטה', [[1, 0]]], l: ['הפוך, מהסוף להתחלה', [[0, -1]]], u: ['מלמטה למעלה', [[-1, 0]]], a: ['אלכסון יורד', [[1, 1], [1, -1]]], b: ['אלכסון הפוך, עולה', [[-1, 1], [-1, -1]]] };
  const dirsOf = c => [...String(c && c.dr || '')].flatMap(k => DIRS[k] ? DIRS[k][1] : []);
  const has = (lv, k) => DIRS[k][1].some(([y, x]) => LV[lv].dirs.some(d => d[0] === y && d[1] === x));
  const cfgOf = c => ({ n: c && +c.n >= 5 ? Math.min(20, Math.round(+c.n)) : 0, dr: [...String(c && c.dr || '')].filter(k => DIRS[k]).join(''), mx: c && +c.mx >= 3 ? Math.min(40, Math.round(+c.mx)) : 0 });
  // הטופס של ההגדרות המדויקות, גם ביוצר המשחקים וגם בדפי העבודה. data-tf = שם השדה
  function form(c, lvl) {
    c = cfgOf(c); const lv = LV[lvl] || LV[1], on = k => c.dr ? c.dr.includes(k) : has(lvl, k), n = c.n || lv.n;
    return `<div class="tfx"><label>כמה משבצות בכל צד <input type="number" data-tf="n" min="5" max="20" value="${c.n || ''}" placeholder="${lv.n}"></label> <span class="muted" data-tfn>${n} × ${n} = ${n * n} משבצות</span>
      <label>כמה מילים <input type="number" data-tf="mx" min="3" max="40" value="${c.mx || ''}" placeholder="עד ${lv.max}"></label>
      <div class="tfd"><b>איך המילים כתובות:</b> ${Object.keys(DIRS).map(k => `<label class="chk"><input type="checkbox" data-tf="dr" value="${k}"${on(k) ? ' checked' : ''}> ${DIRS[k][0]}</label>`).join(' ')}</div></div>`;
  }
  function read(el, lvl) {
    const v = k => +(el.querySelector(`[data-tf="${k}"]`) || {}).value || 0, D = [...el.querySelectorAll('[data-tf="dr"]')], dr = D.filter(i => i.checked).map(i => i.value).join(''), same = D.every(i => i.checked === has(lvl, i.value));
    const c = cfgOf({ n: v('n'), mx: v('mx'), dr: same ? '' : dr || 'r' }), n = c.n || LV[lvl].n, t = el.querySelector('[data-tfn]'); if (t) t.textContent = `${n} × ${n} = ${n * n} משבצות`; return c;
  }
  const COLS = ['#f2c14e', '#7ad3a8', '#83c5f7', '#f59fb0', '#c3a5f5', '#f7a35c', '#9be15d', '#5fd4d4', '#f78fd0', '#e6d25a', '#a0b4ff', '#ff9e7a', '#77e0b5', '#d4a5f5', '#ffc36b', '#8fd3ff'];

  function build(ctx) {
    const r = rng(ctx.seed), c = cfgOf(ctx.cfg), lv = LV[ctx.lvl], dirs = c.dr ? dirsOf(c) : lv.dirs, sec = ctx.sec || '';   // sec = אותיות של משפט סודי, שנכתבות במשבצות שנשארו
    const seen = {};
    let words = ctx.L.items.map(x => ({ w: x.w, q: x.c, m: x.m || '', a: letters(x.w) })).filter(x => x.a.length >= 2 && x.a.length <= 15 && !seen[x.a] && (seen[x.a] = 1));
    // תפזורת באנגלית: כשרוב המילים באנגלית, כל הטבלה באנגלית ונקראת משמאל לימין
    const isEn = x => /[A-Z]/.test(x.a), en = words.filter(isEn).length * 2 > words.length, other = words.filter(x => isEn(x) !== en); words = words.filter(x => isEn(x) === en);
    words = shuffle(words, r).slice(0, c.mx || M.many(ctx, lv.max)).sort((x, y) => y.a.length - x.a.length);
    const long = c.n ? words.filter(x => x.a.length > c.n) : []; words = words.filter(x => !long.includes(x));
    let n = c.n || Math.max(lv.n, words.length ? words[0].a.length : 0, ctx.L.all ? Math.ceil(Math.sqrt(words.reduce((s, x) => s + x.a.length, 0) * 1.8)) : 0), best = null;
    if (sec && !c.n) n = Math.max(words.length ? words[0].a.length : 0, 6, Math.min(n + 2, Math.ceil(Math.sqrt((words.reduce((s, x) => s + x.a.length, 0) + sec.length) * 1.12))));
    const free = g => g.reduce((s, row) => s + row.filter(ch => !ch).length, 0);
    for (let t = 0; t < (c.n ? 1 : 6); t++, n++) {
      for (let k = 0; k < (c.n ? 24 : 4); k++) {
        const g = Array.from({ length: n }, () => Array(n).fill(''));
        const placed = [], missed = [];
        words.forEach(w => {
          for (let i = 0; i < 400; i++) {
            const [dr, dc] = dirs[Math.floor(r() * dirs.length)];
            const row = Math.floor(r() * n), col = Math.floor(r() * n);
            let ok = true;
            for (let j = 0; j < w.a.length && ok; j++) {
              const y = row + dr * j, x = col + dc * j;
              if (y < 0 || y >= n || x < 0 || x >= n || (g[y][x] && g[y][x] !== w.a[j])) ok = false;
            }
            if (!ok) continue;
            for (let j = 0; j < w.a.length; j++) g[row + dr * j][col + dc * j] = w.a[j];
            placed.push({ ...w, r: row, c: col, dr, dc });
            return;
          }
          // לא נמצא מקום בהגרלה: עוברים על כל המקומות
          const all = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) dirs.forEach(([dy, dx]) => { for (let j = 0; j < w.a.length; j++) { const a = y + dy * j, b = x + dx * j; if (a < 0 || a >= n || b < 0 || b >= n || (g[a][b] && g[a][b] !== w.a[j])) return; } all.push([y, x, dy, dx]); });
          if (all.length) { const [y, x, dy, dx] = all[Math.floor(r() * all.length)]; for (let j = 0; j < w.a.length; j++) g[y + dy * j][x + dx * j] = w.a[j]; placed.push({ ...w, r: y, c: x, dr: dy, dc: dx }); return; }
          missed.push(w);
        });
        const bad = missed.length + (free(g) < sec.length ? 100 : 0);
        if (!best || bad < best.bad) best = { n, g, placed, missed, bad };
        if (!bad) break;
      }
      if (!best.bad) break;
    }
    // באנגלית פחות אותיות תנועה בין המילים, כדי שלא ייצאו מילים מיותרות
    const AB = en ? 'BCDFGHJKLMNPQRSTVWXYZBCDFGHKLMNPRSTAEIO' : ALEF; let si = 0; const okSec = free(best.g) >= sec.length;
    best.g.forEach(row => row.forEach((ch, i) => { if (!ch) row[i] = okSec && si < sec.length ? sec[si++] : AB[Math.floor(r() * AB.length)]; }));
    best.en = en; best.secOk = okSec; best.missed = best.missed.concat(long, other);
    best.placed.sort((x, y) => ctx.L.items.findIndex(i => i.w === x.w) - ctx.L.items.findIndex(i => i.w === y.w));
    return best;
  }

  function mount(stage, ctx, st) {
    const hasC = st.placed.every(p => p.q);
    // המורה יכול לנעול במשימה: רק מילים (w) או רק הסברים (c). אחרת ברמה קשה במשימה מתחילים בהסברים
    const lock = ctx.lock === 'c' && hasC ? 'c' : ctx.lock === 'w' ? 'w' : '';
    let mode = lock || (hasC && ctx.lvl === 3 && ctx.task ? 'c' : 'w'), showSol = false;
    const found = [], t0 = Date.now();
    stage.innerHTML = `
      <div class="tf">
        <div class="tf-board" id="tf-board"><div class="tf-grid" id="tf-grid" style="${st.en ? 'direction:ltr;' : ''}grid-template-columns:repeat(${st.n},var(--cs))">
          ${st.g.map((row, y) => row.map((ch, x) => `<div class="tf-c" data-r="${y}" data-c="${x}">${ch}</div>`).join('')).join('')}
        </div><div id="tf-caps"></div></div>
        <aside class="tf-side">
          <div class="tf-prog"><b id="tf-n">0</b> מתוך ${st.placed.length} <span class="muted" id="tf-time">0:00</span></div>
          <ol class="tf-list" id="tf-list"></ol>
          ${st.missed.length ? `<p class="small muted">לא נכנסו לטבלה: ${esc(st.missed.map(m => m.w).join(', '))}</p>` : ''}
        </aside>
      </div>`;
    const grid = stage.querySelector('#tf-grid'), board = stage.querySelector('#tf-board'), caps = stage.querySelector('#tf-caps');
    // כפתורים בסרגל
    ctx.tools.innerHTML = (hasC && !lock ? `<button class="btn ghost sm" id="tf-mode"></button>` : '') +
      (ctx.task ? '' : `<button class="btn ghost sm" id="tf-sol">👁️ פתרון</button><button class="btn ghost sm" id="tf-again">🔄 ערבוב</button>`);
    const modeBtn = stage.ownerDocument.getElementById('tf-mode');
    const setModeTxt = () => { if (modeBtn) modeBtn.textContent = mode === 'w' ? '💡 הסברים במקום מילים' : '🔤 להציג את המילים'; };
    if (modeBtn) modeBtn.onclick = () => { mode = mode === 'w' ? 'c' : 'w'; setModeTxt(); list(); };
    setModeTxt();
    const sol = document.getElementById('tf-sol');
    if (sol) sol.onclick = () => { showSol = !showSol; sol.classList.toggle('on', showSol); draw(); };
    const ag = document.getElementById('tf-again'); if (ag) ag.onclick = ctx.again;

    function list() {
      stage.querySelector('#tf-list').innerHTML = st.placed.map((p, i) => {
        const f = found.indexOf(i);
        const col = f >= 0 ? COLS[f % COLS.length] : '';
        return `<li class="${f >= 0 ? 'f' : ''}" style="${col ? '--fc:' + col : ''}">${mode === 'c' ? `<span class="tf-cl">${esc(p.q)}</span>${mm(p.m)}${f >= 0 ? ` <b>${esc(p.w)}</b>` : ''}` : `<b>${esc(p.w)}</b>`}</li>`;
      }).join('');
      stage.querySelector('#tf-list').classList.toggle('clues', mode === 'c');
    }
    function size() {
      const cs0 = getComputedStyle(stage), W = board.clientWidth, H = stage.clientHeight - parseFloat(cs0.paddingTop) - parseFloat(cs0.paddingBottom) - 6;
      const side = innerWidth > 820;
      const cs = Math.max(22, Math.min(64, Math.floor(Math.min(W / st.n, (side ? H : Math.min(H, innerHeight * 0.75)) / st.n))));
      grid.style.setProperty('--cs', cs + 'px');
    }
    const cell = (y, x) => grid.children[y * st.n + x];
    function cap(a, b, color, cls) {
      const br = board.getBoundingClientRect(), r1 = a.getBoundingClientRect(), r2 = b.getBoundingClientRect();
      const x1 = r1.left + r1.width / 2 - br.left, y1 = r1.top + r1.height / 2 - br.top, x2 = r2.left + r2.width / 2 - br.left, y2 = r2.top + r2.height / 2 - br.top;
      const len = Math.hypot(x2 - x1, y2 - y1), h = r1.height * 0.8;
      const el = document.createElement('div');
      el.className = 'tf-cap ' + (cls || '');
      el.style.cssText = `left:${(x1 + x2) / 2}px;top:${(y1 + y2) / 2}px;width:${len + h}px;height:${h}px;transform:translate(-50%,-50%) rotate(${Math.atan2(y2 - y1, x2 - x1)}rad);${color ? 'background:' + color : ''}`;
      caps.appendChild(el);
      return el;
    }
    const endOf = p => [p.r + p.dr * (p.a.length - 1), p.c + p.dc * (p.a.length - 1)];
    function draw() {
      caps.innerHTML = '';
      found.forEach((i, k) => { const p = st.placed[i], [y, x] = endOf(p); cap(cell(p.r, p.c), cell(y, x), COLS[k % COLS.length]); });
      if (showSol) st.placed.forEach((p, i) => { if (found.includes(i)) return; const [y, x] = endOf(p); cap(cell(p.r, p.c), cell(y, x), '', 'sol'); });
    }

    // בחירה בגרירה או בשתי נגיעות
    let start = null, temp = null, anchor = null, moved = false;
    const cellAt = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest && el.closest('.tf-c'); };
    const rc = el => [+el.dataset.r, +el.dataset.c];
    const line = (a, b) => { const [y1, x1] = rc(a), [y2, x2] = rc(b), dy = y2 - y1, dx = x2 - x1; return dy === 0 || dx === 0 || Math.abs(dy) === Math.abs(dx); };
    function tryPick(a, b) {
      const [y1, x1] = rc(a), [y2, x2] = rc(b);
      const i = st.placed.findIndex((p, k) => { if (found.includes(k)) return false; const [ey, ex] = endOf(p); return (p.r === y1 && p.c === x1 && ey === y2 && ex === x2) || (p.r === y2 && p.c === x2 && ey === y1 && ex === x1); });
      if (i < 0) { K.snd.down(); return false; }
      found.push(i); K.snd.up(); draw(); list();
      stage.querySelector('#tf-n').textContent = found.length;
      if (found.length === st.placed.length) {
        clearInterval(clock);
        const sec = Math.round((Date.now() - t0) / 1000);
        M.win(stage, 'כל הכבוד! מצאתם את כל המילים', 'הזמן: ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'), ctx);
        ctx.done(3);
      }
      return true;
    }
    grid.addEventListener('pointerdown', e => {
      const c = e.target.closest('.tf-c'); if (!c) return;
      e.preventDefault();
      start = c; moved = false;
      try { grid.setPointerCapture(e.pointerId); } catch (er) { /* */ }
      if (temp) temp.remove(); temp = cap(c, c, '', 'tmp');
    });
    grid.addEventListener('pointermove', e => {
      if (!start) return;
      const c = cellAt(e); if (!c || !line(start, c)) return;
      if (c !== start) moved = true;
      if (temp) temp.remove(); temp = cap(start, c, '', 'tmp');
    });
    const up = e => {
      if (!start) return;
      const c = cellAt(e) || start, s = start; start = null;
      if (temp) { temp.remove(); temp = null; }
      if (moved && c !== s && line(s, c)) { anchor = clearAnchor(); tryPick(s, c); return; }
      // נגיעה: אות ראשונה ואז אות אחרונה
      if (anchor && anchor !== s && line(anchor, s)) { const a = anchor; anchor = clearAnchor(); tryPick(a, s); }
      else { clearAnchor(); anchor = s; s.classList.add('anc'); }
    };
    function clearAnchor() { grid.querySelectorAll('.anc').forEach(x => x.classList.remove('anc')); return null; }
    grid.addEventListener('pointerup', up);
    grid.addEventListener('pointercancel', () => { start = null; if (temp) { temp.remove(); temp = null; } });

    const clock = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000); const el = stage.querySelector('#tf-time'); if (el) el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }, 1000);
    const onR = () => { size(); draw(); };
    addEventListener('resize', onR);
    list(); size(); requestAnimationFrame(() => { size(); draw(); });
    return { state: st, stop() { clearInterval(clock); removeEventListener('resize', onR); }, redraw: draw };
  }

  function print(ctx, st, kind, o) {
    const teach = kind === 'teacher', clues = o && o.clues && st.placed.every(p => p.q);
    const on = {};
    if (teach) st.placed.forEach(p => { for (let j = 0; j < p.a.length; j++) on[(p.r + p.dr * j) + ',' + (p.c + p.dc * j)] = 1; });
    const cs = Math.min(1.3, 17 / st.n).toFixed(2);
    const html = `<table class="pr-tf" style="${st.en ? 'direction:ltr;' : ''}--pcs:${cs}cm;width:${(cs * st.n).toFixed(2)}cm">${st.g.map((row, y) => `<tr>${row.map((ch, x) => `<td class="${on[y + ',' + x] ? 'on' : ''}">${ch}</td>`).join('')}</tr>`).join('')}</table>
      <h3 class="pr-h">${clues ? 'מצאו את התשובות:' : 'מחסן מילים:'}</h3>
      ${clues ? `<ol class="pr-clues">${st.placed.map(p => `<li>${esc(p.q)}${mm(p.m)} ${teach ? '<b>(' + esc(p.w) + ')</b>' : '<span class="pr-line"></span>'}</li>`).join('')}</ol>`
        : `<div class="pr-words">${st.placed.map(p => `<span>${esc(p.w)}</span>`).join('')}</div>`}`;
    return { title: 'תפזורת - ' + ctx.L.t + (teach ? ' (פתרון)' : ''), html, noName: teach };
  }

  M.add({
    id: 'tifzoret', name: 'תפזורת', icon: '🔠', color: '#1597a0', theme: 'yam',
    line: 'מחפשים את המילים בטבלת אותיות. על הלוח מסמנים בגרירה.',
    check(L) { return L.items.filter(x => letters(x.w).length >= 2 && letters(x.w).length <= 15).length < 3 ? 'צריך לפחות 3 מילים' : ''; },
    build, mount, print, form, read, cfg: true,
    // משימה: המורה נועל מה התלמיד רואה, כדי שלא יחליף לבד
    taskOpts: ctx => ctx.L.items.every(x => x.c) ? {
      q: 'מה התלמידים יראו ליד הטבלה?', key: 'k',
      list: [['w', '🔤 רק מילים', 'התלמיד רואה את המילים ומחפש אותן'], ['c', '💡 רק הסברים', 'התלמיד רואה הסברים ומגלה לבד איזו מילה לחפש'], ['', '🔀 התלמיד בוחר', 'כפתור שמחליף בין מילים להסברים']],
      note: 'כשבוחרים "רק מילים" או "רק הסברים", לתלמיד אין כפתור להחליף.'
    } : null,
    printForm: ctx => ctx.L.items.every(x => x.c) ? `<label class="chk"><input type="checkbox" data-o="clues"> הסברים במקום מילים (קשה יותר)</label>` : '',
    help: ctx => `<ul class="mk-help">
      <li>מוצאים מילה בטבלה וגוררים עליה מהאות הראשונה עד האחרונה. אפשר גם לגעת באות הראשונה ואחר כך באחרונה.</li>
      <li>המילים כתובות ${esc(ctx.cfg && ctx.cfg.dr ? [...ctx.cfg.dr].map(k => DIRS[k][0]).join(', ') : LV[ctx.lvl].txt)}. אותיות סופיות כתובות כרגילות (ם כמו מ).</li>
      ${ctx.task ? '' : '<li>"⚙️ בדיוק": בוחרים כמה משבצות, כמה מילים ואילו כיוונים. רשימה של מילים באנגלית נותנת תפזורת שכולה באנגלית.</li>'}
      ${ctx.lock ? `<li>${ctx.lock === 'c' ? 'רואים רק את ההסברים, וצריך לגלות לבד איזו מילה לחפש.' : 'רואים את המילים שצריך למצוא.'}</li>` : '<li>"💡 הסברים במקום מילים": רואים רק את ההסבר, וצריך לגלות לבד איזו מילה לחפש.</li>'}
      ${M.hasMM(ctx.L) ? '<li>📖 ליד הסבר יש מראה מקום: שם אפשר לחפש את התשובה.</li>' : ''}
      ${ctx.task ? '' : '<li>"👁️ פתרון" מראה איפה כל המילים. "🔄 ערבוב" יוצר טבלה חדשה מאותה רשימה.</li><li>המחולל הקודם, עם 10 רמות, עדיין כאן: <a href="tifzoret.html" target="_blank">למחולל הקודם</a>.</li>'}
    </ul>`
  });
})();
