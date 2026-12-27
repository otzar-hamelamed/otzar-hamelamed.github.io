// גלגל שאלות: מסובבים את הגלגל, הוא נעצר על שאלה מהרשימה. על הלוח - בקבוצות. במשימה - התלמיד בוחר תשובה מארבע.
(function () {
  'use strict';
  const { esc, rng, shuffle, uniq, choices, TEAMS, teamsSeg, teamsBind, winnerText, mm } = M;
  const COUNT = { 1: 8, 2: 12, 3: 16 };
  const COLS = ['#e0901a', '#2f80c9', '#d1495b', '#2f9e6e', '#8e5bb5', '#1597a0', '#c2571a', '#b8892f'];

  function build(ctx) {
    const r = rng(ctx.seed), all = uniq(ctx.L.items).filter(x => x.c);
    const qs = shuffle(all, r).slice(0, M.many(ctx, COUNT[ctx.lvl])).map(x => ({ w: x.w, c: x.c, m: x.m || '', o: choices(x, all, r, 4) }));
    return { qs };
  }

  function mount(stage, ctx, st) {
    const n = st.qs.length, T = teamsSeg('mk_gl_teams', 1), teams = ctx.task ? 1 : T.n;
    const used = new Set(), score = [0, 0, 0, 0];
    let rot = 0, spinning = false, cur = -1, turn = 0, right = 0, raf = 0;
    stage.innerHTML = `
      <div class="gl">
        <div class="gl-wheelbox"><div class="gl-ptr"></div><canvas id="gl-cv"></canvas>
          <button class="gl-spin" id="gl-spin">סובבו!</button></div>
        <div class="gl-side">
          <div class="qz-score" id="gl-score"></div>
          <div class="qz-card" id="gl-q"><div class="qz-empty">לוחצים <b>"סובבו!"</b> והגלגל בוחר שאלה</div></div>
        </div>
      </div>`;
    ctx.tools.innerHTML = ctx.task ? '' : T.html + '<button class="btn ghost sm" id="gl-again">🔄 מתחילים מחדש</button>';
    teamsBind(ctx);
    const ag = document.getElementById('gl-again'); if (ag) ag.onclick = ctx.again;
    const cv = stage.querySelector('#gl-cv'), q = stage.querySelector('#gl-q'), sc = stage.querySelector('#gl-score'), spinBtn = stage.querySelector('#gl-spin');
    const a = Math.PI * 2 / n;

    function draw() {
      const box = cv.parentElement, S = Math.max(220, Math.min(box.clientWidth, box.clientHeight || box.clientWidth) - 8);
      const dpr = window.devicePixelRatio || 1;
      cv.style.width = cv.style.height = S + 'px'; cv.width = cv.height = Math.round(S * dpr);
      const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const R = S / 2, cx = R, cy = R;
      g.clearRect(0, 0, S, S);
      for (let i = 0; i < n; i++) {
        const s0 = -Math.PI / 2 + rot + i * a;
        g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R - 6, s0, s0 + a); g.closePath();
        g.fillStyle = used.has(i) ? '#d9d2c5' : COLS[i % COLS.length]; g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
        const mid = s0 + a / 2;
        g.save(); g.translate(cx + Math.cos(mid) * R * 0.72, cy + Math.sin(mid) * R * 0.72);   // מספרים ישרים, כדי ש-6 ו-9 לא יתבלבלו
        g.fillStyle = used.has(i) ? '#8a8172' : '#fff';
        g.font = `800 ${Math.max(12, Math.min(34, R * 0.16, R * 4.2 / n))}px Assistant, Arial, sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(used.has(i) ? '✓' : String(i + 1), 0, 0);
        g.restore();
      }
      g.beginPath(); g.arc(cx, cy, R - 4, 0, Math.PI * 2); g.lineWidth = 6; g.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--brown-d') || '#341c08'; g.stroke();
    }

    function bar() {
      if (teams === 1) sc.innerHTML = `<span>שאלות: <b>${used.size}</b> מתוך ${n}</span>${ctx.task || right ? `<span>תשובות נכונות: <b>${right}</b></span>` : ''}`;
      else sc.innerHTML = TEAMS.slice(0, teams).map((t, i) => `<span class="qz-team${i === turn ? ' on' : ''}" style="--tc:${t[1]}">${t[0]}: <b>${score[i]}</b></span>`).join('');
    }

    function spin() {
      if (spinning) return;
      if (cur >= 0) { K.toast(ctx.task ? 'קודם עונים על השאלה' : 'קודם מסמנים אם ענו נכון'); return; }
      const left = [...Array(n).keys()].filter(i => !used.has(i));
      if (!left.length) return finish();
      spinning = true; spinBtn.disabled = true;
      q.innerHTML = '<div class="qz-empty">הגלגל מסתובב...</div>';
      const t = left[Math.floor(K.rnd() * left.length)];
      const want = -(t + 0.5) * a + (K.rnd() - 0.5) * a * 0.6;
      const tau = Math.PI * 2, r0 = rot;
      const r1 = r0 + tau * 4 + (((want - r0) % tau) + tau) % tau;
      const t0 = performance.now(), dur = 3600;
      let lastSlice = Math.floor(r0 / a);
      (function step(now) {
        const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3.2);
        rot = r0 + (r1 - r0) * e;
        const sl = Math.floor(rot / a); if (sl !== lastSlice) { lastSlice = sl; K.snd.tick(); }
        draw();
        if (p < 1) raf = requestAnimationFrame(step);
        else { spinning = false; spinBtn.disabled = false; ask(t); }
      })(t0);
    }

    function ask(i) {
      cur = i; used.add(i); draw(); bar();
      const x = st.qs[i];
      const who = teams > 1 ? `<div class="qz-turn" style="--tc:${TEAMS[turn][1]}">התור של ${TEAMS[turn][0]}</div>` : '';
      q.innerHTML = `${who}<div class="qz-num">שאלה ${i + 1}</div><div class="qz-q">${esc(x.c)}</div>${mm(x.m)}` +
        (ctx.task ? `<div class="qz-opts">${x.o.map(o => `<button class="qz-opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`
          : `<div class="qz-ans" hidden>${esc(x.w)}</div><div class="row qz-btns"><button class="btn gold" data-a="show">👁️ התשובה</button></div>`);
    }

    q.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || cur < 0) return;
      const x = st.qs[cur];
      if (b.dataset.o != null) {               // משימה: בחירת תשובה
        const ok = b.dataset.o === x.w;
        q.querySelectorAll('.qz-opt').forEach(o => { o.disabled = true; if (o.dataset.o === x.w) o.classList.add('ok'); });
        if (!ok) b.classList.add('bad');
        if (ok) { right++; K.snd.up(); } else K.snd.down();
        q.insertAdjacentHTML('beforeend', `<div class="qz-fb ${ok ? 'ok' : 'bad'}">${ok ? '✓ נכון!' : 'התשובה: ' + esc(x.w)}</div>`);
        done1();
      } else if (b.dataset.a === 'show') {
        q.querySelector('.qz-ans').hidden = false;
        q.querySelector('.qz-btns').innerHTML = teams > 1
          ? `<span class="muted">ענו נכון?</span><button class="btn" data-a="yes">✓ כן</button><button class="btn ghost" data-a="no">✗ לא</button>`
          : `<button class="btn" data-a="yes">✓ ענו נכון</button><button class="btn ghost" data-a="no">✗ לא</button>`;
      } else if (b.dataset.a === 'yes' || b.dataset.a === 'no') {
        if (b.dataset.a === 'yes') { score[turn]++; right++; K.snd.up(); } else K.snd.down();
        q.querySelector('.qz-btns').innerHTML = '';
        if (teams > 1) turn = (turn + 1) % teams;
        done1();
      }
    });

    function done1() {
      cur = -1; bar();
      if (used.size === n) setTimeout(finish, 900);
      else q.insertAdjacentHTML('beforeend', '<div class="qz-next muted">מסובבים שוב לשאלה הבאה</div>');
    }
    function finish() {
      const stars = right >= n * 0.9 ? 3 : right >= n * 0.6 ? 2 : 1;
      const sub = teams > 1 ? winnerText(score, teams) : `ענו נכון על ${right} מתוך ${n} שאלות`;
      M.win(stage, 'כל השאלות נשאלו!', sub, ctx, { stars }); ctx.done(stars);
    }

    spinBtn.onclick = spin;
    cv.onclick = spin;
    bar(); draw(); requestAnimationFrame(draw);
    addEventListener('resize', draw);
    return { state: st, redraw: draw, stop() { cancelAnimationFrame(raf); removeEventListener('resize', draw); } };
  }

  function print(ctx, st, kind) {
    if (kind === 'cards') return { title: 'גלגל שאלות - ' + ctx.L.t, noName: true,
      html: `<p class="pr-note">גוזרים את הכרטיסים. מגרילים מספר (או מסובבים את הגלגל על הלוח) וקוראים את השאלה.</p>
        <div class="pr-qc">${st.qs.map((x, i) => `<div><b>${i + 1}</b><span>${esc(x.c)}${mm(x.m)}</span><small>תשובה: ${esc(x.w)}</small></div>`).join('')}</div>` };
    return { title: 'גלגל שאלות - ' + ctx.L.t + ' (למורה)', noName: true,
      html: `<table class="pr-tbl"><tr><th>#</th><th>שאלה</th><th>תשובה</th></tr>${st.qs.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.c)}${mm(x.m)}</td><td><b>${esc(x.w)}</b></td></tr>`).join('')}</table>` };
  }

  M.add({
    id: 'galgal-sheelot', name: 'גלגל שאלות', icon: '🎡', color: '#e0901a', theme: 'zahav',
    line: 'מסובבים את הגלגל והוא בוחר שאלה. על הלוח בקבוצות, או משימה עם ארבע תשובות.',
    check(L) { return L.items.filter(x => x.c).length < 4 ? 'צריך לפחות 4 מילים עם הסבר' : ''; },
    printOpts: [['cards', 'כרטיסי שאלות לגזירה'], ['teacher', 'רשימת שאלות ותשובות']],
    build, mount, print,
    help: ctx => `<ul class="mk-help">
      <li>לוחצים "סובבו!" (או על הגלגל). הגלגל נעצר על מספר, ומופיעה השאלה.</li>
      ${ctx.task ? '<li>בוחרים את התשובה הנכונה מתוך ארבע. כל שאלה נשאלת פעם אחת.</li>'
        : '<li>שואלים את הכיתה, ולוחצים "👁️ התשובה". אחר כך מסמנים אם ענו נכון.</li><li>בקבוצות: בוחרים למעלה "2 קבוצות" (או 3, 4). כל סיבוב התור עובר לקבוצה הבאה, ובסוף רואים מי ניצחה.</li>'}
      <li>שאלה שנשאלה מסומנת ✓ בגלגל, והגלגל לא ייעצר עליה שוב.</li>
    </ul>`
  });
})();
