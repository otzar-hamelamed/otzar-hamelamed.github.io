// נכון או לא נכון: מופיע הסבר ותשובה. לפעמים התשובה נכונה ולפעמים לא - מחליטים.
(function () {
  'use strict';
  const { esc, rng, shuffle, uniq, letters, TEAMS, teamsSeg, teamsBind, winnerText, mm } = M;
  const COUNT = { 1: 8, 2: 10, 3: 12 };

  function build(ctx) {
    const r = rng(ctx.seed), all = uniq(ctx.L.items).filter(x => x.c);
    const pick = shuffle(all, r).slice(0, M.many(ctx, COUNT[ctx.lvl]));
    const truth = shuffle(pick.map((_, i) => i % 2 === 0), r);
    const qs = pick.map((x, i) => {
      if (truth[i]) return { c: x.c, m: x.m || '', s: x.w, w: x.w, t: true };
      const others = shuffle(all.filter(y => letters(y.w) !== letters(x.w)), r)
        .sort((a, b) => Math.abs(letters(a.w).length - letters(x.w).length) - Math.abs(letters(b.w).length - letters(x.w).length));
      return { c: x.c, m: x.m || '', s: others[0].w, w: x.w, t: false };
    });
    return { qs };
  }

  function mount(stage, ctx, st) {
    const n = st.qs.length, T = teamsSeg('mk_nc_teams', 1), teams = ctx.task ? 1 : T.n;
    const score = [0, 0, 0, 0], res = [];
    let i = 0, turn = 0, right = 0, answered = false;
    stage.innerHTML = `<div class="nc">
      <div class="qz-score" id="nc-score"></div>
      <div class="nc-dots" id="nc-dots">${st.qs.map(() => '<span></span>').join('')}</div>
      <div class="qz-card nc-card" id="nc-card"></div>
      <div class="nc-btns" id="nc-btns">
        <button class="nc-b yes" data-v="1"><span>✓</span>נכון</button>
        <button class="nc-b no" data-v="0"><span>✗</span>לא נכון</button>
      </div></div>`;
    ctx.tools.innerHTML = ctx.task ? '' : T.html + '<button class="btn ghost sm" id="nc-again">🔄 ערבוב</button>';
    teamsBind(ctx);
    const ag = document.getElementById('nc-again'); if (ag) ag.onclick = ctx.again;
    const card = stage.querySelector('#nc-card'), btns = stage.querySelector('#nc-btns'), sc = stage.querySelector('#nc-score'), dots = [...stage.querySelector('#nc-dots').children];

    function bar() {
      sc.innerHTML = teams === 1 ? `<span>שאלה <b>${Math.min(i + 1, n)}</b> מתוך ${n}</span><span>נכונות: <b>${right}</b></span>`
        : TEAMS.slice(0, teams).map((t, k) => `<span class="qz-team${k === turn ? ' on' : ''}" style="--tc:${t[1]}">${t[0]}: <b>${score[k]}</b></span>`).join('');
    }
    function show() {
      const x = st.qs[i]; answered = false;
      dots.forEach((d, k) => d.classList.toggle('cur', k === i));
      card.innerHTML = `${teams > 1 ? `<div class="qz-turn" style="--tc:${TEAMS[turn][1]}">התור של ${TEAMS[turn][0]}</div>` : ''}
        <div class="qz-num">${i + 1}</div><div class="qz-q">${esc(x.c)}</div>${mm(x.m)}
        <div class="nc-s">התשובה: <b>${esc(x.s)}</b></div><div class="nc-ask">נכון או לא נכון?</div>`;
      btns.querySelectorAll('button').forEach(b => { b.disabled = false; b.classList.remove('picked'); });
      bar();
    }
    function answer(v) {
      if (answered) return; answered = true;
      const x = st.qs[i], ok = (v === 1) === x.t;
      res[i] = ok; if (ok) { right++; score[turn]++; K.snd.up(); } else K.snd.down();
      dots[i].classList.add(ok ? 'ok' : 'bad');
      btns.querySelectorAll('button').forEach(b => { b.disabled = true; if (+b.dataset.v === v) b.classList.add('picked'); });
      card.querySelector('.nc-ask').outerHTML = `<div class="qz-fb ${ok ? 'ok' : 'bad'}">${ok ? '✓ צדקתם! ' : '✗ לא בדיוק. '}${x.t ? 'זה נכון.' : 'זה לא נכון. התשובה הנכונה: <b>' + esc(x.w) + '</b>'}</div>
        <div class="row" style="justify-content:center"><button class="btn gold" id="nc-next">${i + 1 < n ? 'הבא ←' : 'סיום'}</button></div>`;
      card.querySelector('#nc-next').onclick = next;
      bar();
    }
    function next() {
      if (teams > 1) turn = (turn + 1) % teams;
      if (++i >= n) {
        const stars = right >= n * 0.9 ? 3 : right >= n * 0.65 ? 2 : 1;
        bar();
        M.win(stage, 'סיימתם!', teams > 1 ? winnerText(score, teams) : `צדקתם ב-${right} מתוך ${n}`, ctx, { stars }); ctx.done(stars);
        return;
      }
      show();
    }
    btns.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) answer(+b.dataset.v); });
    document.onkeydown = e => {
      if (e.target.closest && e.target.closest('input,textarea')) return;
      if (!answered && (e.key === 'ArrowRight' || e.key === '1')) answer(1);
      else if (!answered && (e.key === 'ArrowLeft' || e.key === '2')) answer(0);
      else if (answered && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next(); }
    };
    show();
    return { state: st };
  }

  function print(ctx, st, kind) {
    const t = kind === 'teacher';
    return { title: 'נכון או לא נכון - ' + ctx.L.t + (t ? ' (פתרון)' : ''), noName: t,
      html: `${t ? '' : '<p class="pr-note">קוראים כל שורה ומסמנים: נכון או לא נכון. אם לא נכון, כותבים את התשובה הנכונה.</p>'}
      <table class="pr-tbl pr-nc"><tr><th>#</th><th>ההסבר</th><th>התשובה</th><th>נכון</th><th>לא נכון</th>${t ? '<th>התשובה הנכונה</th>' : '<th>התיקון</th>'}</tr>
      ${st.qs.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.c)}${mm(x.m)}</td><td><b>${esc(x.s)}</b></td><td class="bx">${t && x.t ? '✓' : '☐'}</td><td class="bx">${t && !x.t ? '✓' : '☐'}</td><td>${t && !x.t ? '<b>' + esc(x.w) + '</b>' : ''}</td></tr>`).join('')}</table>` };
  }

  M.add({
    id: 'nachon', name: 'נכון או לא נכון', icon: '✅', color: '#2f80c9', theme: 'yam',
    line: 'מופיע הסבר ותשובה. מחליטים: נכון או לא נכון? ואם לא, מה כן?',
    check(L) { return L.items.filter(x => x.c).length < 4 ? 'צריך לפחות 4 מילים עם הסבר' : ''; },
    build, mount, print,
    help: ctx => `<ul class="mk-help">
      <li>מופיע הסבר, ומתחתיו תשובה. לפעמים התשובה נכונה, ולפעמים היא שייכת להסבר אחר.</li>
      <li>לוחצים <b>✓ נכון</b> או <b>✗ לא נכון</b>. כשהתשובה לא נכונה, רואים מה התשובה הנכונה.</li>
      ${ctx.task ? '' : '<li>על הלוח אפשר לשחק בקבוצות: בוחרים למעלה "2 קבוצות" (או 3, 4), וכל שאלה עוברת לקבוצה הבאה.</li><li>במקלדת: חץ ימינה = נכון, חץ שמאלה = לא נכון, Enter = הבא.</li>'}
    </ul>`
  });
})();
