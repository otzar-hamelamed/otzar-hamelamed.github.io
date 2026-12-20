// תפזורת: מוצאים מילים בטבלת אותיות. על הלוח מסמנים בגרירה (או נגיעה באות הראשונה ובאחרונה).
(function () {
  'use strict';
  const { esc, letters, rng, shuffle, ALEF, mm } = M;
  // [שורה, עמודה]. עמודה עולה = משמאל לימין בעברית (מימין לשמאל על המסך)
  const LV = {
    1: { n: 9, max: 8, dirs: [[0, 1], [1, 0]], txt: 'ישר ולמטה' },
    2: { n: 12, max: 12, dirs: [[0, 1], [1, 0], [1, 1], [0, -1]], txt: 'ישר, למטה, באלכסון והפוך' },
    3: { n: 14, max: 16, dirs: [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]], txt: 'כל הכיוונים' }
  };
  const COLS = ['#f2c14e', '#7ad3a8', '#83c5f7', '#f59fb0', '#c3a5f5', '#f7a35c', '#9be15d', '#5fd4d4', '#f78fd0', '#e6d25a', '#a0b4ff', '#ff9e7a', '#77e0b5', '#d4a5f5', '#ffc36b', '#8fd3ff'];

  function build(ctx) {
    const r = rng(ctx.seed), lv = LV[ctx.lvl];
    const seen = {};
    let words = ctx.L.items.map(x => ({ w: x.w, q: x.c, m: x.m || '', a: letters(x.w) })).filter(x => x.a.length >= 2 && x.a.length <= 15 && !seen[x.a] && (seen[x.a] = 1));
    words = shuffle(words, r).slice(0, lv.max).sort((x, y) => y.a.length - x.a.length);
    let n = Math.max(lv.n, words.length ? words[0].a.length : 0), best = null;
    for (let t = 0; t < 6; t++, n++) {
      for (let k = 0; k < 4; k++) {
        const g = Array.from({ length: n }, () => Array(n).fill(''));
        const placed = [], missed = [];
        words.forEach(w => {
          for (let i = 0; i < 400; i++) {
            const [dr, dc] = lv.dirs[Math.floor(r() * lv.dirs.length)];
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
          missed.push(w);
        });
        if (!best || missed.length < best.missed.length) best = { n, g, placed, missed };
        if (!missed.length) break;
      }
      if (!best.missed.length) break;
    }
    best.g.forEach(row => row.forEach((ch, i) => { if (!ch) row[i] = ALEF[Math.floor(r() * ALEF.length)]; }));
    best.placed.sort((x, y) => ctx.L.items.findIndex(i => i.w === x.w) - ctx.L.items.findIndex(i => i.w === y.w));
    return best;
  }

  function mount(stage, ctx, st) {
    const hasC = st.placed.every(p => p.q);
    // המלמד יכול לנעול במשימה: רק מילים (w) או רק הסברים (c). אחרת ברמה קשה במשימה מתחילים בהסברים
    const lock = ctx.lock === 'c' && hasC ? 'c' : ctx.lock === 'w' ? 'w' : '';
    let mode = lock || (hasC && ctx.lvl === 3 && ctx.task ? 'c' : 'w'), showSol = false;
    const found = [], t0 = Date.now();
    stage.innerHTML = `
      <div class="tf">
        <div class="tf-board" id="tf-board"><div class="tf-grid" id="tf-grid" style="grid-template-columns:repeat(${st.n},var(--cs))">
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
    const html = `<table class="pr-tf" style="--pcs:${cs}cm;width:${(cs * st.n).toFixed(2)}cm">${st.g.map((row, y) => `<tr>${row.map((ch, x) => `<td class="${on[y + ',' + x] ? 'on' : ''}">${ch}</td>`).join('')}</tr>`).join('')}</table>
      <h3 class="pr-h">${clues ? 'מצאו את התשובות:' : 'מחסן מילים:'}</h3>
      ${clues ? `<ol class="pr-clues">${st.placed.map(p => `<li>${esc(p.q)}${mm(p.m)} ${teach ? '<b>(' + esc(p.w) + ')</b>' : '<span class="pr-line"></span>'}</li>`).join('')}</ol>`
        : `<div class="pr-words">${st.placed.map(p => `<span>${esc(p.w)}</span>`).join('')}</div>`}`;
    return { title: 'תפזורת - ' + ctx.L.t + (teach ? ' (פתרון)' : ''), html, noName: teach };
  }

  M.add({
    id: 'tifzoret', name: 'תפזורת', icon: '🔠', color: '#1597a0', theme: 'yam',
    line: 'מחפשים את המילים בטבלת אותיות. על הלוח מסמנים בגרירה.',
    check(L) { return L.items.filter(x => letters(x.w).length >= 2 && letters(x.w).length <= 15).length < 3 ? 'צריך לפחות 3 מילים' : ''; },
    build, mount, print,
    // משימה: המלמד נועל מה התלמיד רואה, כדי שלא יחליף לבד
    taskOpts: ctx => ctx.L.items.every(x => x.c) ? {
      q: 'מה התלמידים יראו ליד הטבלה?', key: 'k',
      list: [['w', '🔤 רק מילים', 'התלמיד רואה את המילים ומחפש אותן'], ['c', '💡 רק הסברים', 'התלמיד רואה הסברים ומגלה לבד איזו מילה לחפש'], ['', '🔀 התלמיד בוחר', 'כפתור שמחליף בין מילים להסברים']],
      note: 'כשבוחרים "רק מילים" או "רק הסברים", לתלמיד אין כפתור להחליף.'
    } : null,
    printForm: ctx => ctx.L.items.every(x => x.c) ? `<label class="chk"><input type="checkbox" data-o="clues"> הסברים במקום מילים (קשה יותר)</label>` : '',
    help: ctx => `<ul class="mk-help">
      <li>מוצאים מילה בטבלה וגוררים עליה מהאות הראשונה עד האחרונה. אפשר גם לגעת באות הראשונה ואחר כך באחרונה.</li>
      <li>המילים כתובות ${esc(LV[ctx.lvl].txt)}. אותיות סופיות כתובות כרגילות (ם כמו מ).</li>
      ${ctx.lock ? `<li>${ctx.lock === 'c' ? 'רואים רק את ההסברים, וצריך לגלות לבד איזו מילה לחפש.' : 'רואים את המילים שצריך למצוא.'}</li>` : '<li>"💡 הסברים במקום מילים": רואים רק את ההסבר, וצריך לגלות לבד איזו מילה לחפש.</li>'}
      ${M.hasMM(ctx.L) ? '<li>📖 ליד הסבר יש מראה מקום: שם אפשר לחפש את התשובה.</li>' : ''}
      ${ctx.task ? '' : '<li>"👁️ פתרון" מראה איפה כל המילים. "🔄 ערבוב" יוצר טבלה חדשה מאותה רשימה.</li><li>המחולל הקודם, עם 10 רמות, עדיין כאן: <a href="tifzoret.html" target="_blank">למחולל הקודם</a>.</li>'}
    </ul>`
  });
})();
