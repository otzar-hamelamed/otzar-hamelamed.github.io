// בינגו: מדפיסים כרטיסים לתלמידים, והמורה מגריל על הלוח הסבר (או מילה). אפשר לבדוק כרטיס לפי המספר שלו.
(function () {
  'use strict';
  const { esc, letters, rng, shuffle, hash, mm } = M;

  function words(L) { const seen = {}; return L.items.filter(x => !seen[letters(x.w)] && (seen[letters(x.w)] = 1)); }
  function build(ctx) {
    // ברשימה מהמאגר לוקחים את כל המילים של הנושא (ההסברים לפי הרמה), כדי שהכרטיסים יהיו שונים זה מזה
    const src = ctx.L.src && ctx.L.src.b ? M.bankList(ctx.L.src.b, 3, ctx.lvl) : ctx.L;
    const all = words(src);
    let n = ctx.lvl + 2;
    const need = k => k * k - (k === 5 ? 1 : 0);
    while (n > 3 && need(n) > all.length * 0.7) n--;
    const base = hash(all.map(x => x.w).join('|') + '#' + n);   // אותה רשימה = אותם כרטיסים, כדי שאפשר לבדוק אחר כך
    return { n, all, base, order: shuffle(all.map((_, i) => i), rng(ctx.seed)) };
  }
  // כרטיס מספר k: תמיד אותו כרטיס
  function card(st, k) {
    const r = rng(st.base + k * 7919);
    const pick = shuffle(st.all.map((_, i) => i), r).slice(0, st.n * st.n - (st.n === 5 ? 1 : 0));
    if (st.n === 5) pick.splice(12, 0, -1);
    return pick;
  }
  function lines(st, cells, drawn) {
    const n = st.n, on = cells.map(i => i === -1 || drawn.has(i)), out = [];
    for (let y = 0; y < n; y++) if (on.slice(y * n, y * n + n).every(Boolean)) out.push('שורה ' + (y + 1));
    for (let x = 0; x < n; x++) if (Array.from({ length: n }, (_, y) => on[y * n + x]).every(Boolean)) out.push('טור ' + (x + 1));
    if (Array.from({ length: n }, (_, i) => on[i * n + i]).every(Boolean)) out.push('אלכסון');
    if (Array.from({ length: n }, (_, i) => on[i * n + n - 1 - i]).every(Boolean)) out.push(out.includes('אלכסון') ? 'אלכסון שני' : 'אלכסון');
    return { out, full: on.every(Boolean) };
  }
  const cardHtml = (st, cells, drawn, cls) => `<div class="${cls}" style="grid-template-columns:repeat(${st.n},1fr)">${cells.map(i => i === -1 ? '<span class="free">⭐</span>'
    : `<span class="${drawn && drawn.has(i) ? 'hit' : ''}">${esc(st.all[i].w)}</span>`).join('')}</div>`;

  function mount(stage, ctx, st) {
    const hasC = st.all.every(x => x.c);
    let say = hasC ? (sessionStorage.getItem('mk_bg_say') || 'c') : 'w', pos = -1, shown = false;
    const drawn = new Set();
    stage.innerHTML = `
      <div class="bg">
        <div class="bg-main">
          <div class="bg-ball" id="bg-ball"><span class="muted">לוחצים "הבא" כדי להגריל</span></div>
          <div class="bg-ans" id="bg-ans" hidden></div>
          <div class="row bg-btns"><button class="btn big gold" id="bg-next">🎱 הבא</button><button class="btn ghost" id="bg-show" hidden>👁️ להראות את התשובה</button></div>
          <div class="bg-count" id="bg-count">כרטיסים של ${st.n}×${st.n} · ${st.all.length} מילים</div>
        </div>
        <aside class="bg-side">
          <div class="bg-drawnbox" id="bg-drawnbox"><h3>מה כבר יצא</h3><div class="bg-drawn" id="bg-drawn"><span class="muted small">עדיין כלום</span></div></div>
          <div class="bg-hidden muted small" id="bg-hidden" hidden>🙈 הרשימה של מה שכבר יצא מוסתרת, כדי שהתלמידים לא יראו את התשובות.</div>
          <h3>בדיקת כרטיס</h3>
          <div class="row"><input type="number" id="bg-k" min="1" max="999" placeholder="מספר כרטיס" style="width:130px"><button class="btn sm" id="bg-check">בדיקה</button></div>
          <div id="bg-res"></div>
        </aside>
      </div>`;
    ctx.tools.innerHTML = (hasC ? `<span class="seg" id="bg-say"><button data-s="c">קוראים הסבר</button><button data-s="w">קוראים מילה</button></span>` : '') +
      `<button class="btn ghost sm" id="bg-hide"></button><button class="btn ghost sm" id="bg-reset">🔄 מתחילים מחדש</button>`;
    // הסתרת "מה כבר יצא": כשהמורה קורא הסברים, הרשימה בצד מגלה לתלמידים את התשובות. נשמר לפעם הבאה
    let hide = localStorage.getItem('mk_bg_hide') === '1';
    const hideBtn = document.getElementById('bg-hide');
    const setHide = () => {
      hideBtn.textContent = hide ? '👁️ להראות מה שיצא' : '🙈 להסתיר מה שיצא';
      hideBtn.title = hide ? 'להראות שוב את הרשימה של מה שכבר יצא' : 'להסתיר את הרשימה של מה שכבר יצא, כדי שהתלמידים לא יראו את התשובות';
      hideBtn.classList.toggle('on', hide);
      stage.querySelector('#bg-drawnbox').hidden = hide; stage.querySelector('#bg-hidden').hidden = !hide;
    };
    hideBtn.onclick = () => { hide = !hide; try { localStorage.setItem('mk_bg_hide', hide ? '1' : ''); } catch (e) { /* */ } setHide(); };
    setHide();
    const sayEl = document.getElementById('bg-say');
    const setSay = () => { if (sayEl) sayEl.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.s === say)); };
    if (sayEl) sayEl.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; say = b.dataset.s; sessionStorage.setItem('mk_bg_say', say); setSay(); show(); });
    setSay();
    document.getElementById('bg-reset').onclick = ctx.again;
    const $s = id => stage.querySelector('#' + id);
    function show() {
      const ball = $s('bg-ball'), ans = $s('bg-ans');
      if (pos < 0) return;
      const x = st.all[st.order[pos]];
      ball.innerHTML = `<span class="bg-num">${pos + 1}</span><span class="bg-txt ${say === 'c' ? 'c' : 'w'}">${esc(say === 'c' ? x.c : x.w)}</span>${say === 'c' ? mm(x.m) : ''}`;
      ans.hidden = !(say === 'c' && shown); ans.textContent = x.w;
      $s('bg-show').hidden = say !== 'c' || shown;
      $s('bg-drawn').innerHTML = [...st.order.slice(0, pos + 1)].reverse().map((i, k) => `<span class="${k === 0 ? 'new' : ''}">${esc(st.all[i].w)}</span>`).join('');
      $s('bg-count').textContent = `הוגרלו ${pos + 1} מתוך ${st.all.length}`;
    }
    $s('bg-next').onclick = () => {
      if (pos >= st.order.length - 1) return K.toast('כל המילים כבר הוגרלו');
      pos++; drawn.add(st.order[pos]); shown = false; K.snd.roll();
      const ball = $s('bg-ball'); ball.classList.remove('pop'); void ball.offsetWidth; ball.classList.add('pop');
      show();
    };
    $s('bg-show').onclick = () => { shown = true; show(); };
    document.onkeydown = e => { if (e.key === ' ' && e.target === document.body) { e.preventDefault(); $s('bg-next').click(); } };
    $s('bg-check').onclick = () => {
      const k = Math.floor(+$s('bg-k').value);
      if (!k || k < 1) return K.toast('כותבים את המספר שעל הכרטיס');
      const cells = card(st, k), r = lines(st, cells, drawn);
      $s('bg-res').innerHTML = `<p class="bg-verdict ${r.out.length ? 'yes' : ''}">${r.full ? '🎉 כרטיס מלא!' : r.out.length ? '🎉 בינגו! ' + r.out.join(', ') : 'עדיין אין בינגו בכרטיס ' + k}</p>` + cardHtml(st, cells, drawn, 'bg-mini');
      if (r.out.length) { M.confetti(80); K.snd.win(); }
    };
    $s('bg-k').addEventListener('keydown', e => { if (e.key === 'Enter') $s('bg-check').click(); });
    return { state: st };
  }

  function print(ctx, st, kind, o) {
    if (kind === 'list') {
      const hasC = st.all.every(x => x.c);
      return { title: 'בינגו - ' + ctx.L.t + ' - רשימה למורה', noName: true,
        html: `<ol class="pr-clues">${st.all.map(x => `<li><b>${esc(x.w)}</b>${hasC ? ' - ' + esc(x.c) + mm(x.m) : ''} <span class="pr-box"></span></li>`).join('')}</ol>` };
    }
    const cnt = Math.max(1, Math.min(60, Math.floor(+(o && o.n) || 30)));
    let html = '';
    for (let k = 1; k <= cnt; k++) {
      html += `<div class="pr-bg"><div class="pr-bghead"><b>בינגו · ${esc(ctx.L.t)}</b><span>כרטיס מספר ${k}</span></div>${cardHtml(st, card(st, k), null, 'pr-bggrid')}<div class="pr-bgname">שם: ________________</div></div>`;
    }
    return { title: '', html: `<div class="pr-bgs">${html}</div>`, noName: true, bingo: true };
  }

  M.add({
    id: 'bingo', name: 'בינגו', icon: '🎱', color: '#b5461f', theme: 'shkia', task: false,
    playLabel: 'מגריל על הלוח', printLabel: 'כרטיסים',
    line: 'מדפיסים כרטיסים, ועל הלוח מגרילים הסבר. מי שמילא שורה - בינגו!',
    check(L) { return words(L).length < 9 ? 'בבינגו צריך לפחות 9 מילים' : ''; },
    printOpts: [['cards', 'כרטיסים לתלמידים'], ['list', 'רשימה למורה']],
    printForm: () => `<label class="mk-lbl">כמה כרטיסים? <input type="number" data-o="n" value="30" min="1" max="60" style="width:100px"></label>`,
    build, mount, print,
    help: () => `<ul class="mk-help">
      <li>מדפיסים כרטיסים (🖨️) ומחלקים לכל תלמיד כרטיס. בכל כרטיס מספר משלו, והמילים בסדר אחר.</li>
      <li>על הלוח לוחצים "🎱 הבא" (או רווח). מופיע הסבר, והתלמידים מסמנים בכרטיס את המילה שמתאימה לו.</li>
      <li>"קוראים מילה": מופיעה המילה עצמה, מתאים לקטנים.</li>
      <li>"🙈 להסתיר מה שיצא": כשקוראים הסברים, הרשימה בצד מגלה את התשובות. אפשר להסתיר אותה, והבדיקה של כרטיס עדיין עובדת.</li>
      <li>מי שמילא שורה, טור או אלכסון קורא "בינגו!". כותבים את מספר הכרטיס שלו ב"בדיקת כרטיס", ורואים אם הוא צודק.</li>
      <li>ברמה קלה הכרטיס 3×3, בבינונית 4×4, ובקשה 5×5 (אם יש מספיק מילים). כרטיסים של אותה רשימה ואותה רמה תמיד יוצאים אותו דבר, כך שאפשר להדפיס היום ולשחק מחר.</li>
    </ul>`
  });
})();
