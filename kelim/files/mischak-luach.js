// לוח חידון לקבוצות: לוח של משבצות לפי נושא ונקודות. קבוצה בוחרת משבצת, עונה, ומקבלת את הנקודות.
(function () {
  'use strict';
  const { esc, rng, shuffle, uniq, letters, plain, TEAMS, winnerText } = M;
  const SIZE = { 1: [3, 4], 2: [4, 4], 3: [4, 5] };      // [טורים, שורות]
  const CATS = [
    { id: 'q', name: 'שאלות', ico: '❓' },
    { id: 'm', name: 'אותיות מבולבלות', ico: '🔀' },
    { id: 'n', name: 'נכון או לא?', ico: '✅' },
    { id: 'h', name: 'מה חסר?', ico: '🧩' }
  ];

  function mix(w, r) {
    const a = plain(w).replace(/\s+/g, '').split('');
    for (let k = 0; k < 8; k++) { const s = shuffle(a, r); if (s.join('') !== a.join('')) return s.join(' '); }
    return a.reverse().join(' ');
  }
  function hole(w, r) {
    const a = plain(w).split(''), idx = a.map((ch, i) => /[א-ת]/.test(ch) ? i : -1).filter(i => i >= 0);
    const k = Math.max(1, Math.round(idx.length * 0.45));
    shuffle(idx, r).slice(0, k).forEach(i => { a[i] = '_'; });
    return a.join(' ');
  }

  function build(ctx) {
    const r = rng(ctx.seed), [cols, rows] = SIZE[ctx.lvl];
    const all = uniq(ctx.L.items).filter(x => x.c);
    const byLvl = arr => arr.slice().sort((a, b) => (a.v || 0) - (b.v || 0) || letters(a.w).length - letters(b.w).length);
    const board = CATS.slice(0, cols).map((cat, ci) => {
      // כל טור לוקח מילים אחרות אם אפשר; אם אין מספיק - חוזרים על מילים בסוג שאלה אחר
      const pool = shuffle(all, r);
      const start = (ci * rows) % Math.max(1, pool.length);
      let pick = pool.slice(start, start + rows); if (pick.length < rows) pick = pick.concat(pool.slice(0, rows - pick.length));
      if (cat.id === 'm' || cat.id === 'h') pick = pick.filter(x => letters(x.w).length >= 3).concat(pick.filter(x => letters(x.w).length < 3));
      return { cat, cells: byLvl(pick).map((x, ri) => Object.assign(cellOf(cat, x, ri), { m: x.m || '' })) };
    });
    // משבצת בלוח: שאלה לפי סוג הטור
    function cellOf(cat, x, ri) {
      const pts = (ri + 1) * 100;
      if (cat.id === 'q') return { pts, q: x.c, a: x.w };
      if (cat.id === 'm') return { pts, q: '<span class="lc-big">' + esc(mix(x.w, r)) + '</span><small>' + esc(x.c) + '</small>', html: true, a: x.w };
      if (cat.id === 'h') return { pts, q: '<span class="lc-big">' + esc(hole(x.w, r)) + '</span><small>' + esc(x.c) + '</small>', html: true, a: x.w };
      const t = r() < 0.5, other = shuffle(all.filter(y => letters(y.w) !== letters(x.w)), r)[0];
      return { pts, q: esc(x.c) + '<div class="nc-s">התשובה: <b>' + esc(t || !other ? x.w : other.w) + '</b></div><small>נכון או לא נכון?</small>', html: true, a: t || !other ? 'נכון' : 'לא נכון. התשובה: ' + x.w };
    }
    return { board, rows, cols };
  }

  function mount(stage, ctx, st) {
    const teams = Math.max(2, +sessionStorage.getItem('mk_lc_teams') || 2), score = [0, 0, 0, 0], used = {};
    let left = st.rows * st.cols;
    stage.innerHTML = `<div class="lc">
      <div class="lc-teams" id="lc-teams"></div>
      <div class="lc-board" id="lc-board" style="grid-template-columns:repeat(${st.cols},1fr)">
        ${st.board.map(c => `<div class="lc-cat"><span>${c.cat.ico}</span>${c.cat.name}</div>`).join('')}
        ${Array.from({ length: st.rows }, (_, ri) => st.board.map((c, ci) => `<button class="lc-cell" data-c="${ci}" data-r="${ri}">${c.cells[ri].pts}</button>`).join('')).join('')}
      </div></div>`;
    ctx.tools.innerHTML = `<span class="seg" id="lc-tn">${[2, 3, 4].map(k => `<button data-t="${k}" class="${teams === k ? 'on' : ''}">${k} קבוצות</button>`).join('')}</span>
      <button class="btn ghost sm" id="lc-again">🔄 לוח חדש</button>`;
    document.getElementById('lc-tn').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; sessionStorage.setItem('mk_lc_teams', b.dataset.t); ctx.again(); });
    document.getElementById('lc-again').onclick = ctx.again;
    const tEl = stage.querySelector('#lc-teams'), board = stage.querySelector('#lc-board');

    function bar() {
      tEl.innerHTML = TEAMS.slice(0, teams).map((t, i) => `<div class="lc-team" style="--tc:${t[1]}"><span>${t[0]}</span><b>${score[i]}</b>
        <span class="lc-adj"><button data-adj="${i}" data-d="-100" title="להוריד 100">−</button><button data-adj="${i}" data-d="100" title="להוסיף 100">+</button></span></div>`).join('');
    }
    tEl.addEventListener('click', e => { const b = e.target.closest('[data-adj]'); if (!b) return; score[+b.dataset.adj] += +b.dataset.d; bar(); });

    board.addEventListener('click', e => {
      const b = e.target.closest('.lc-cell'); if (!b || b.classList.contains('used')) return;
      const ci = +b.dataset.c, ri = +b.dataset.r, cat = st.board[ci].cat, cell = st.board[ci].cells[ri];
      K.snd.tick();
      const ov = document.createElement('div'); ov.className = 'lc-ov';
      ov.innerHTML = `<div class="qz-card lc-q" style="--cc:${['#2f80c9', '#8e5bb5', '#2f9e6e', '#e0901a'][ci]}">
        <div class="lc-qh"><span>${cat.ico} ${cat.name}</span><b>${cell.pts}</b></div>
        <div class="qz-q">${cell.html ? cell.q : esc(cell.q)}</div>${M.mm(cell.m)}
        <div class="qz-ans" hidden>${esc(cell.a)}</div>
        <div class="row qz-btns"><button class="btn gold" data-a="show">👁️ התשובה</button><button class="btn ghost" data-a="back">חזרה ללוח</button></div></div>`;
      stage.appendChild(ov);
      ov.addEventListener('click', ev => {
        const a = ev.target.closest('[data-a]'); if (!a) return;
        if (a.dataset.a === 'back') return ov.remove();
        if (a.dataset.a === 'show') {
          ov.querySelector('.qz-ans').hidden = false;
          ov.querySelector('.qz-btns').innerHTML = '<span class="muted">מי ענתה נכון?</span>' + TEAMS.slice(0, teams).map((t, i) => `<button class="btn" data-a="t" data-i="${i}" style="background:${t[1]};border-color:${t[1]};color:#fff">${t[0]}</button>`).join('') + '<button class="btn ghost" data-a="t" data-i="-1">אף אחת</button>';
          return;
        }
        const k = +a.dataset.i;
        if (k >= 0) { score[k] += cell.pts; K.snd.up(); b.style.setProperty('--tc', TEAMS[k][1]); b.classList.add('won'); } else K.snd.down();
        b.classList.add('used'); b.textContent = k >= 0 ? '✓' : '—';
        ov.remove(); bar();
        if (--left === 0) setTimeout(() => { M.win(stage, 'הלוח הסתיים!', winnerText(score, teams), ctx, { stars: 3 }); ctx.done(3); }, 500);
      });
    });
    bar();
    return { state: st };
  }

  function print(ctx, st) {
    return { title: 'לוח חידון - ' + ctx.L.t + ' (למורה)', noName: true,
      html: st.board.map(c => `<h3 class="pr-h3">${c.cat.ico} ${c.cat.name}</h3><table class="pr-tbl"><tr><th>נקודות</th><th>שאלה</th><th>תשובה</th></tr>
        ${c.cells.map(x => `<tr><td>${x.pts}</td><td>${x.html ? x.q.replace(/<div class="nc-s">/g, ' · ').replace(/<small>/g, ' · ') : esc(x.q)}${M.mm(x.m)}</td><td><b>${esc(x.a)}</b></td></tr>`).join('')}</table>`).join('') };
  }

  M.add({
    id: 'luach-chidon', name: 'לוח חידון לקבוצות', icon: '🏆', color: '#9b1b30', theme: 'rimon',
    line: 'לוח משבצות לפי סוג שאלה ונקודות. הקבוצות בוחרות משבצת, עונות וצוברות נקודות.',
    check(L) { return L.items.filter(x => x.c).length < 6 ? 'צריך לפחות 6 מילים עם הסבר' : ''; },
    task: false,
    printOpts: [['teacher', 'דף שאלות ותשובות למורה']],
    build, mount, print,
    help: () => `<ul class="mk-help">
      <li>בוחרים למעלה כמה קבוצות משחקות (2, 3 או 4).</li>
      <li>קבוצה בוחרת משבצת: סוג שאלה (שאלות, אותיות מבולבלות, נכון או לא, מה חסר) ומספר נקודות. ככל שיש יותר נקודות, השאלה קשה יותר.</li>
      <li>אחרי שעונים לוחצים "👁️ התשובה", ובוחרים איזו קבוצה ענתה נכון. היא מקבלת את הנקודות.</li>
      <li>אפשר לתקן ניקוד בכפתורים − ו-+ ליד כל קבוצה.</li>
    </ul>`
  });
})();
