// ציר זמן: מסדרים אירועים לפי הסדר. מקישים על אירוע והוא נכנס למקום הפנוי הבא בציר.
(function () {
  'use strict';
  const { esc, rng, shuffle, spread } = M;
  const COUNT = { 1: 5, 2: 7, 3: 14 };

  const events = L => L.ev && L.ev.length ? L.ev : L.z ? L.items.map(x => x.c ? x.w + ' - ' + x.c : x.w) : [];
  function build(ctx) {
    const ev = spread(events(ctx.L), COUNT[ctx.lvl]);
    const r = rng(ctx.seed);
    let mix = shuffle(ev.map((_, i) => i), r);
    if (mix.every((v, i) => v === i) && ev.length > 1) mix = mix.reverse();
    return { ev, mix };
  }

  function mount(stage, ctx, st) {
    const n = st.ev.length, slot = Array(n).fill(-1), fixed = Array(n).fill(false);
    let checks = 0;
    stage.innerHTML = `<div class="tz">
      <div class="tz-line"><div class="tz-h">הסדר הנכון <small class="muted">(מהראשון לאחרון)</small></div><ol class="tz-slots" id="tz-slots"></ol></div>
      <div class="tz-poolbox"><div class="tz-h">האירועים <small class="muted">מקישים על אירוע כדי להכניס אותו לציר</small></div><div class="tz-pool" id="tz-pool"></div>
        <div class="row tz-btns"><button class="btn big gold" id="tz-check" disabled>✓ בדיקה</button></div><div id="tz-msg" class="tz-msg"></div></div>
    </div>`;
    ctx.tools.innerHTML = ctx.task ? '' : '<button class="btn ghost sm" id="tz-sol">👁️ פתרון</button><button class="btn ghost sm" id="tz-again">🔄 ערבוב</button>';
    const slotsEl = stage.querySelector('#tz-slots'), pool = stage.querySelector('#tz-pool'), chk = stage.querySelector('#tz-check'), msg = stage.querySelector('#tz-msg');
    const inSlot = i => slot.indexOf(i) >= 0;

    function draw(marks) {
      slotsEl.innerHTML = slot.map((e, k) => `<li class="tz-slot${e < 0 ? ' empty' : ''}${fixed[k] ? ' ok' : ''}${marks && marks[k] === false ? ' bad' : ''}" data-k="${k}">
        <span class="tz-n">${k + 1}</span>${e < 0 ? '<span class="muted">...</span>' : `<button class="tz-ev" data-k="${k}">${esc(st.ev[e])}</button>`}</li>`).join('');
      pool.innerHTML = st.mix.filter(i => !inSlot(i)).map(i => `<button class="tz-ev" data-i="${i}">${esc(st.ev[i])}</button>`).join('') || '<span class="muted">כל האירועים בציר. לוחצים "בדיקה".</span>';
      chk.disabled = slot.some(e => e < 0);
    }
    pool.addEventListener('click', e => {
      const b = e.target.closest('[data-i]'); if (!b) return;
      const k = slot.indexOf(-1); if (k < 0) return;
      slot[k] = +b.dataset.i; K.snd.tick(); msg.textContent = ''; draw();
    });
    slotsEl.addEventListener('click', e => {
      const b = e.target.closest('.tz-ev[data-k]'); if (!b) return;
      const k = +b.dataset.k; if (fixed[k]) return;
      slot[k] = -1; K.snd.tick(); draw();
    });
    chk.onclick = () => {
      checks++;
      const marks = slot.map((e, k) => e === k);
      marks.forEach((ok, k) => { if (ok) fixed[k] = true; });
      const good = marks.filter(Boolean).length;
      draw(marks);
      if (good === n) {
        K.snd.up();
        const stars = checks === 1 ? 3 : checks === 2 ? 2 : 1;
        setTimeout(() => { M.win(stage, 'הסדר נכון!', checks === 1 ? 'סידרתם הכל נכון כבר בפעם הראשונה' : `הצלחתם אחרי ${checks} בדיקות`, ctx, { stars }); ctx.done(stars); }, 400);
        return;
      }
      K.snd.down();
      msg.innerHTML = `<b>${good}</b> מתוך ${n} במקום הנכון (בירוק). האחרים חוזרים לרשימה, נסו שוב.`;
      chk.disabled = true;
      setTimeout(() => { slot.forEach((e, k) => { if (!fixed[k]) slot[k] = -1; }); draw(); }, 1300);
    };
    const sol = document.getElementById('tz-sol');
    if (sol) sol.onclick = () => { st.ev.forEach((_, k) => { slot[k] = k; fixed[k] = true; }); draw(); msg.textContent = 'זה הסדר הנכון.'; };
    const ag = document.getElementById('tz-again'); if (ag) ag.onclick = ctx.again;
    draw();
    return { state: st };
  }

  function print(ctx, st, kind) {
    const t = kind === 'teacher';
    if (t) return { title: 'ציר זמן - ' + ctx.L.t + ' (פתרון)', noName: true,
      html: `<ol class="pr-tz">${st.ev.map(e => `<li>${esc(e)}</li>`).join('')}</ol>` };
    return { title: 'ציר זמן - ' + ctx.L.t,
      html: `<p class="pr-note">כתבו בתיבה את המספר של כל אירוע לפי הסדר: 1 לראשון, ${st.ev.length} לאחרון.</p>
        <div class="pr-tzs">${st.mix.map(i => `<div><span class="pr-box"></span>${esc(st.ev[i])}</div>`).join('')}</div>` };
  }

  M.add({
    id: 'tziur-zman', name: 'ציר זמן', icon: '⏳', color: '#b5461f', theme: 'shkia', mm: false,
    line: 'מסדרים אירועים לפי הסדר שבו קרו, מהראשון לאחרון.',
    check(L) {
      const n = events(L).length;
      if (L.src && L.src.b && !n) return 'לנושא הזה עדיין אין ציר זמן במאגר';
      if (L.src && L.src.mix && !n) return 'ציר זמן עובד עם נושא אחד, או עם כמה פרשות';
      if (!n) return 'צריך רשימה לפי הסדר: ב"רשימה חדשה" מסמנים "השורות כתובות לפי הסדר"';
      return n < 3 ? 'צריך לפחות 3 אירועים' : '';
    },
    build, mount, print,
    help: ctx => `<ul class="mk-help">
      <li>מקישים על אירוע, והוא נכנס למקום הפנוי הבא בציר. מקישים עליו שוב בציר, והוא חוזר לרשימה.</li>
      <li>כשכל האירועים בציר, לוחצים "✓ בדיקה". מה שנכון נצבע בירוק ונשאר, והשאר חוזרים לסידור מחדש.</li>
      ${ctx.task ? '' : '<li>במאגר המוכן יש ציר זמן לפרשות ולחגים. רשימה משלכם: ב"רשימה חדשה" כותבים כל אירוע בשורה, מהראשון לאחרון, ומסמנים "השורות כתובות לפי הסדר".</li>'}
    </ul>`
  });
})();
