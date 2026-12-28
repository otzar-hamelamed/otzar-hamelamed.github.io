// משחק זיכרון: הופכים שני קלפים ומחפשים זוג - מילה וההסבר שלה. לבד או בקבוצות.
(function () {
  'use strict';
  const { esc, letters, rng, shuffle } = M;
  const PAIRS = { 1: 6, 2: 8, 3: 10 };
  const TEAMS = ['#2f80c9', '#d1495b', '#2f9e6e', '#e0901a'];
  const TNAME = ['קבוצה א', 'קבוצה ב', 'קבוצה ג', 'קבוצה ד'];

  function build(ctx) {
    const r = rng(ctx.seed), seen = {};
    const items = ctx.L.items.filter(x => !seen[letters(x.w)] && (seen[letters(x.w)] = 1));
    const withC = items.filter(x => x.c);
    const useC = withC.length >= 3;
    const pick = shuffle(useC ? withC : items, r).slice(0, M.many(ctx, PAIRS[ctx.lvl], 18));
    const cards = [];
    pick.forEach((x, i) => { cards.push({ p: i, k: 'w', t: x.w }); cards.push({ p: i, k: useC ? 'c' : 'w', t: useC ? x.c : x.w }); });
    return { pairs: pick.length, cards: shuffle(cards, r), useC };
  }

  function mount(stage, ctx, st) {
    let teams = ctx.task ? 1 : (+sessionStorage.getItem('mk_zk_teams') || 1), turn = 0, score = [0, 0, 0, 0], moves = 0, open = [], lock = false, matched = 0;
    stage.innerHTML = `<div class="zk"><div class="zk-top" id="zk-top"></div><div class="zk-grid" id="zk-grid"></div></div>`;
    const gridEl = stage.querySelector('#zk-grid'), top = stage.querySelector('#zk-top');
    ctx.tools.innerHTML = ctx.task ? '' : `<span class="seg" id="zk-teams">${['לבד', '2 קבוצות', '3', '4'].map((x, i) => `<button data-t="${i + 1}" class="${teams === i + 1 ? 'on' : ''}">${x}</button>`).join('')}</span>
      <button class="btn ghost sm" id="zk-again">🔄 ערבוב</button>`;
    const tb = document.getElementById('zk-teams');
    if (tb) tb.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; sessionStorage.setItem('mk_zk_teams', b.dataset.t); ctx.again(); });
    const ag = document.getElementById('zk-again'); if (ag) ag.onclick = ctx.again;

    gridEl.innerHTML = st.cards.map((c, i) => `
      <button class="zk-card ${c.k === 'w' ? 'kw' : 'kc'}" data-i="${i}" aria-label="קלף ${i + 1}">
        <span class="zk-in"><span class="zk-back"><b>${i + 1}</b></span><span class="zk-face"><span class="zk-t">${esc(c.t)}</span></span></span>
      </button>`).join('');
    const cardsEl = [...gridEl.children];
    cardsEl.forEach((el, i) => { const t = st.cards[i].t.length; el.querySelector('.zk-t').style.fontSize = st.cards[i].k === 'w' ? (t > 8 ? '.85em' : '1.15em') : (t > 60 ? '.58em' : t > 38 ? '.66em' : '.78em'); });

    function topBar() {
      top.innerHTML = teams === 1 ? `<span class="zk-score">זוגות: <b>${matched}</b> מתוך ${st.pairs}</span><span class="muted">תורות: ${moves}</span>`
        : TNAME.slice(0, teams).map((n, i) => `<span class="zk-team${i === turn ? ' on' : ''}" style="--tc:${TEAMS[i]}">${n}: <b>${score[i]}</b></span>`).join('') + `<span class="muted">${matched === st.pairs ? '' : 'תור של ' + TNAME[turn]}</span>`;
    }
    function size() {
      const cs0 = getComputedStyle(stage), n = st.cards.length, W = gridEl.clientWidth, Hh = stage.clientHeight - parseFloat(cs0.paddingTop) - parseFloat(cs0.paddingBottom) - top.offsetHeight - 14;
      let best = { s: 0, cols: 4 };
      for (let cols = 3; cols <= (n > 24 ? 10 : 8); cols++) {
        const rows = Math.ceil(n / cols), w = (W - (cols - 1) * 10) / cols, h = (Hh - (rows - 1) * 10) / rows;
        const cw = Math.min(w, h * 1.35);
        if (cw > best.s) best = { s: cw, cols };
      }
      gridEl.style.gridTemplateColumns = `repeat(${best.cols}, ${Math.floor(Math.min(best.s, 260))}px)`;
      gridEl.style.setProperty('--zf', Math.max(13, Math.min(34, best.s / 6)) + 'px');
    }
    gridEl.addEventListener('click', e => {
      const el = e.target.closest('.zk-card'); if (!el || lock) return;
      if (el.classList.contains('open') || el.classList.contains('m')) return;
      el.classList.add('open'); K.snd.tick();
      open.push(+el.dataset.i);
      if (open.length < 2) return;
      moves++;
      const [a, b] = open, A = st.cards[a], B = st.cards[b];
      if (A.p === B.p) {
        open = []; matched++;
        [a, b].forEach(i => { cardsEl[i].classList.add('m'); cardsEl[i].style.setProperty('--tc', TEAMS[teams === 1 ? 2 : turn]); });
        score[turn]++; K.snd.up(); topBar();
        if (matched === st.pairs) {
          const stars = moves <= st.pairs * 1.6 ? 3 : moves <= st.pairs * 2.4 ? 2 : 1;
          let sub = 'מצאתם את כל הזוגות ב-' + moves + ' תורות';
          if (teams > 1) { const mx = Math.max(...score.slice(0, teams)), w = TNAME.filter((_, i) => i < teams && score[i] === mx); sub = w.length > 1 ? 'תיקו! ' + w.join(' ו') : 'ניצחה ' + w[0] + ' עם ' + mx + ' זוגות'; }
          setTimeout(() => { M.win(stage, 'כל הכבוד!', sub, ctx, { stars }); ctx.done(stars); }, 500);
        }
      } else {
        lock = true;
        const back = () => { [a, b].forEach(i => cardsEl[i].classList.remove('open')); open = []; lock = false; if (teams > 1) { turn = (turn + 1) % teams; topBar(); } gridEl.removeEventListener('pointerdown', back, true); clearTimeout(tm); };
        const tm = setTimeout(back, 1400);
        setTimeout(() => gridEl.addEventListener('pointerdown', back, true), 250);
        topBar();
      }
    });
    topBar(); size(); requestAnimationFrame(size);
    addEventListener('resize', size);
    return { state: st, stop() { removeEventListener('resize', size); } };
  }

  function print(ctx, st) {
    const html = `<p class="pr-note">גוזרים את הקלפים, הופכים אותם ומחפשים זוגות: ${st.useC ? 'מילה וההסבר שלה' : 'שתי מילים זהות'}.</p>
      <div class="pr-zk">${st.cards.map(c => `<div class="${c.k === 'w' ? 'w' : 'c'}"><span>${esc(c.t)}</span></div>`).join('')}</div>`;
    return { title: 'משחק זיכרון - ' + ctx.L.t, html, noName: true };
  }

  M.add({
    id: 'zikaron', name: 'משחק זיכרון', icon: '🃏', color: '#2f9e6e', theme: 'yaar', mm: false,
    line: 'הופכים שני קלפים ומחפשים זוג: מילה וההסבר שלה. לבד או בקבוצות.',
    check(L) { return L.items.length < 3 ? 'צריך לפחות 3 מילים' : ''; },
    printOpts: [['cards', 'קלפים לגזירה']],
    build, mount, print,
    help: ctx => `<ul class="mk-help">
      <li>הופכים שני קלפים. אם זו מילה וההסבר שלה, הם נשארים פתוחים. אם לא, הם חוזרים להיות הפוכים.</li>
      <li>קלפי המילים בצבע אחד וקלפי ההסברים בצבע אחר.</li>
      ${ctx.task ? '<li>נסו למצוא את כל הזוגות בכמה שפחות תורות.</li>' : '<li>על הלוח: בוחרים "2 קבוצות" (או 3, 4). קבוצה שמצאה זוג ממשיכה, ואם לא, התור עובר. התלמידים יכולים לקרוא לקלפים לפי המספר.</li>'}
    </ul>`
  });
})();
