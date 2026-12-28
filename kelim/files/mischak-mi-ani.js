// "מי אני?": רמז אחרי רמז, עד שמנחשים. ככל שמנחשים מוקדם יותר - מקבלים יותר נקודות.
(function () {
  'use strict';
  const { esc, rng, shuffle, uniq, plain, letters, choices, TEAMS, teamsSeg, teamsBind, winnerText, mm } = M;
  const COUNT = { 1: 6, 2: 8, 3: 10 };

  // הרמזים של מילה: הסברים (במאגר: הקשה ואחריו הקל; ברשימה: אפשר כמה, מופרדים ב-|), ואז רמזי אותיות
  function cluesOf(x) {
    let t = x.e != null ? [x.h, x.e] : String(x.c || '').split('|');
    t = t.map(s => String(s || '').trim()).filter(Boolean).filter((s, i, a) => a.indexOf(s) === i);
    const w = plain(x.w), L = w.replace(/[^א-ת]/g, '');
    const out = t.map(s => ({ k: 't', s }));
    out.push({ k: 'n', s: `יש בי ${L.length} אותיות` });
    out.push({ k: 'f', s: `האות הראשונה שלי: ${L[0]}` });
    if (L.length >= 3) out.push({ k: 'l', s: `האות האחרונה שלי: ${L[L.length - 1]}` });
    return out;
  }

  function build(ctx) {
    const r = rng(ctx.seed), all = uniq(ctx.L.items).filter(x => x.c);
    const qs = shuffle(all, r).slice(0, M.many(ctx, COUNT[ctx.lvl])).map(x => ({ w: x.w, m: x.m || '', cl: cluesOf(x), o: choices(x, all, r, 4) }));
    return { qs };
  }

  function mount(stage, ctx, st) {
    const n = st.qs.length, T = teamsSeg('mk_ma_teams', 1), teams = ctx.task ? 1 : T.n;
    const score = [0, 0, 0, 0];
    let i = 0, shown = 1, turn = 0, total = 0, max = 0, over = false;
    stage.innerHTML = `<div class="ma">
      <div class="qz-score" id="ma-score"></div>
      <div class="qz-card ma-card" id="ma-card"></div></div>`;
    ctx.tools.innerHTML = ctx.task ? '' : T.html + '<button class="btn ghost sm" id="ma-again">🔄 ערבוב</button>';
    teamsBind(ctx);
    const ag = document.getElementById('ma-again'); if (ag) ag.onclick = ctx.again;
    const card = stage.querySelector('#ma-card'), sc = stage.querySelector('#ma-score');
    const pts = () => Math.max(1, st.qs[i].cl.length + 1 - shown);

    function bar() {
      sc.innerHTML = (teams === 1 ? `<span>חידה <b>${Math.min(i + 1, n)}</b> מתוך ${n}</span><span>נקודות: <b>${total}</b></span>`
        : TEAMS.slice(0, teams).map((t, k) => `<span class="qz-team${k === turn ? ' on' : ''}" style="--tc:${t[1]}">${t[0]}: <b>${score[k]}</b></span>`).join(''));
    }
    function boxes(x, reveal) {
      const L = plain(x.w).replace(/[^א-ת]/g, ''), cl = x.cl.slice(0, shown).map(c => c.k);
      if (!reveal && !cl.includes('n')) return '';
      return `<div class="ma-boxes">${L.split('').map((ch, k) => `<span>${reveal || (k === 0 && cl.includes('f')) || (k === L.length - 1 && cl.includes('l')) ? ch : ''}</span>`).join('')}</div>`;
    }
    function draw() {
      const x = st.qs[i];
      card.innerHTML = `${teams > 1 && !over ? `<div class="qz-turn" style="--tc:${TEAMS[turn][1]}">התור של ${TEAMS[turn][0]}</div>` : ''}
        <div class="ma-top"><span class="ma-who">מי אני? מה אני?</span>${over ? '' : '<span class="ma-pts">⭐ ' + pts() + ' נקודות</span>'}</div>
        <ol class="ma-clues">${x.cl.slice(0, shown).map((c, k) => `<li class="${c.k === 't' ? '' : 'lt'}${k === shown - 1 && !over ? ' new' : ''}">${esc(c.s)}</li>`).join('')}</ol>
        ${mm(x.m)}
        ${boxes(x, over)}
        ${over ? `<div class="qz-ans">${esc(x.w)}</div>` : ''}
        ${ctx.task && !over ? `<div class="qz-opts">${x.o.map(o => `<button class="qz-opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>` : ''}
        <div class="row qz-btns" id="ma-btns"></div>`;
      const b = card.querySelector('#ma-btns');
      if (over) b.innerHTML = `<button class="btn gold" data-a="next">${i + 1 < n ? 'החידה הבאה ←' : 'סיום'}</button>`;
      else if (!ctx.task) b.innerHTML = (shown < x.cl.length ? '<button class="btn" data-a="more">💡 רמז נוסף</button>' : '') +
        (teams > 1 ? '<span class="muted">מי ניחשה?</span>' + TEAMS.slice(0, teams).map((t, k) => `<button class="btn" data-a="t" data-i="${k}" style="background:${t[1]};border-color:${t[1]};color:#fff">${t[0]}</button>`).join('') + '<button class="btn ghost" data-a="t" data-i="-1">אף אחת</button>'
          : '<button class="btn gold" data-a="got">✓ ניחשו!</button><button class="btn ghost" data-a="show">👁️ התשובה</button>');
      bar();
    }
    function end1(won, k) {
      const p = pts(); max += st.qs[i].cl.length;
      if (won) { total += p; if (k != null && k >= 0) score[k] += p; K.snd.up(); } else K.snd.down();
      over = true; draw();
    }
    card.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const x = st.qs[i];
      if (b.dataset.o != null) {
        if (b.dataset.o === x.w) return end1(true);
        b.disabled = true; b.classList.add('bad'); K.snd.down();
        if (shown < x.cl.length) { shown++; const keep = [...card.querySelectorAll('.qz-opt:disabled')].map(o => o.dataset.o); draw(); card.querySelectorAll('.qz-opt').forEach(o => { if (keep.includes(o.dataset.o)) { o.disabled = true; o.classList.add('bad'); } }); }
        else if (card.querySelectorAll('.qz-opt:not(:disabled)').length <= 1) end1(false);
        return;
      }
      const a = b.dataset.a;
      if (a === 'more') { shown++; K.snd.tick(); draw(); }
      else if (a === 'got') end1(true, 0);
      else if (a === 'show') end1(false);
      else if (a === 't') { const k = +b.dataset.i; end1(k >= 0, k); }
      else if (a === 'next') {
        if (teams > 1) turn = (turn + 1) % teams;
        if (++i >= n) {
          const ratio = total / Math.max(1, max), stars = ratio >= 0.6 ? 3 : ratio >= 0.35 ? 2 : 1;
          i = n - 1; bar();
          M.win(stage, 'פתרתם את כל החידות!', teams > 1 ? winnerText(score, teams) : `צברתם ${total} נקודות`, ctx, { stars }); ctx.done(stars);
          return;
        }
        shown = 1; over = false; draw();
      }
    });
    draw();
    return { state: st };
  }

  function print(ctx, st, kind) {
    const t = kind === 'teacher';
    return { title: 'מי אני? - ' + ctx.L.t + (t ? ' (פתרון)' : ''), noName: t,
      html: `${t ? '' : '<p class="pr-note">קוראים את הרמזים וכותבים בתיבות: מי אני? מה אני?</p>'}
      <div class="pr-ma">${st.qs.map((x, k) => {
        const L = plain(x.w).replace(/[^א-ת]/g, '');
        return `<div><b>${k + 1}.</b> ${x.cl.filter(c => c.k === 't').map(c => esc(c.s)).join(' · ')}${mm(x.m)}
          <div class="pr-boxes">${L.split('').map((ch, j) => `<span>${t ? ch : j === 0 ? ch : ''}</span>`).join('')}</div></div>`;
      }).join('')}</div>` };
  }

  M.add({
    id: 'mi-ani', name: 'מי אני?', icon: '🔍', color: '#5b2a86', theme: 'malchut',
    line: 'רמז אחרי רמז, עד שמנחשים. מי שמנחש מוקדם מקבל יותר נקודות.',
    check(L) { return L.items.filter(x => x.c).length < 4 ? 'צריך לפחות 4 מילים עם הסבר' : ''; },
    build, mount, print,
    help: ctx => `<ul class="mk-help">
      <li>מופיע רמז ראשון. אם לא מנחשים, מקבלים רמז נוסף: עוד הסבר, כמה אותיות, האות הראשונה והאות האחרונה.</li>
      <li>ככל שמנחשים עם פחות רמזים, מקבלים יותר נקודות ⭐.</li>
      ${ctx.task ? '<li>בוחרים את התשובה מתוך ארבע. תשובה לא נכונה פותחת רמז נוסף.</li>'
        : '<li>על הלוח: לוחצים "💡 רמז נוסף" עד שמישהו מנחש. בקבוצות (2, 3 או 4) לוחצים על הקבוצה שניחשה.</li><li>ברשימה שלכם אפשר לכתוב כמה רמזים למילה אחת, מופרדים בקו: <b>יוסף = רמז ראשון | רמז שני</b></li>'}
    </ul>`
  });
})();
