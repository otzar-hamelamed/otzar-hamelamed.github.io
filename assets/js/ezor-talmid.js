// אזור תלמיד: כניסה, רשימת משימות, פתרון משימה ותוצאה.
(function () {
  const { root, API, esc, api, time, date, grade, store } = window.Ezor;
  if (!root || !API) return;
  const KEY = 'otzar_talmid';
  let me = store.get(KEY);      // {u, p}
  let run = null;               // משימה פתוחה

  const view = html => { root.innerHTML = html; window.scrollTo(0, 0); };
  const loading = t => view('<div class="panel empty">' + esc(t || 'רגע...') + '</div>');
  const errBox = msg => '<p class="ez-err" role="alert">' + esc(msg) + '</p>';

  window.addEventListener('beforeunload', e => { if (run && !run.sent) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- כניסה ---------- */
  function loginForm(msg) {
    run = null;
    view(`
      <form class="panel ez-login" id="ez-login">
        <h2>כניסת תלמיד</h2>
        <label>שם משתמש<input name="u" autocomplete="username" required autocapitalize="off" spellcheck="false"></label>
        <label>סיסמה<input name="p" type="password" autocomplete="current-password" required></label>
        ${msg ? errBox(msg) : ''}
        <button class="btn gold" type="submit">כניסה</button>
      </form>`);
    const f = document.getElementById('ez-login');
    f.u.focus();
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = f.querySelector('button');
      btn.disabled = true; btn.textContent = 'נכנס...';
      try {
        const cred = { u: f.u.value.trim(), p: f.p.value.trim() };
        const data = await api('login', cred);
        me = cred; store.set(KEY, me);
        list(data);
      } catch (err) { loginForm(err.message); }
    });
  }

  function logout() { me = null; store.del(KEY); loginForm(); }

  /* ---------- רשימת משימות ---------- */
  async function load() {
    loading('טוען את המשימות...');
    try { list(await api('login', me)); }
    catch (err) { if (/סיסמה/.test(err.message)) logout(); else showError(err.message); }
  }

  function showError(msg) {
    view(`<div class="panel">${errBox(msg)}<p><button class="btn" id="ez-retry">לנסות שוב</button> <button class="btn ghost" id="ez-out">יציאה</button></p></div>`);
    document.getElementById('ez-retry').onclick = load;
    document.getElementById('ez-out').onclick = logout;
  }

  function list(data) {
    run = null;
    const todo = data.tasks.filter(t => !t.attempts), done = data.tasks.filter(t => t.attempts);
    const card = t => `
      <div class="ez-task${t.attempts ? ' done' : ''}">
        <div class="ez-task-main">
          <h3>${esc(t.shem)}</h3>
          ${t.hesber ? `<p>${esc(t.hesber)}</p>` : ''}
          <span class="muted small">${t.count} שאלות</span>
          ${t.last ? `<div class="ez-score ${grade(t.last.correct, t.last.of)}">✓ הושלם: ${t.last.correct} מתוך ${t.last.of} · ${time(t.last.sec)}${t.attempts > 1 ? ` · ${t.attempts} פעמים` : ''}</div>` : ''}
        </div>
        <button class="btn ${t.attempts ? 'ghost' : 'gold'}" data-kod="${esc(t.kod)}">${t.attempts ? 'לפתור שוב' : 'התחלה ←'}</button>
      </div>`;
    view(`
      <div class="ez-bar">
        <div><b>שלום, ${esc(data.name)}</b>${data.kita ? ` <span class="tag">כיתה ${esc(data.kita)}</span>` : ''}</div>
        <button class="btn ghost sm" id="ez-out">יציאה</button>
      </div>
      <h2 class="section-title">משימות לביצוע</h2>
      ${todo.length ? todo.map(card).join('') : '<div class="panel empty">אין משימות חדשות. כל הכבוד!</div>'}
      ${done.length ? '<h2 class="section-title">משימות שסיימתי</h2>' + done.map(card).join('') : ''}`);
    document.getElementById('ez-out').onclick = logout;
    root.querySelectorAll('[data-kod]').forEach(b => b.onclick = () => start(b.dataset.kod));
  }

  /* ---------- פתרון משימה ---------- */
  async function start(kod) {
    loading('פותח את המשימה...');
    try {
      const t = await api('task', Object.assign({ kod }, me));
      run = { kod: t.kod, shem: t.shem, qs: t.questions, i: 0, answers: [], t0: Date.now(), sent: false };
      question();
    } catch (err) { showError(err.message); }
  }

  function question() {
    const q = run.qs[run.i], n = run.qs.length;
    run.qStart = Date.now();
    view(`
      <div class="ez-bar">
        <b>${esc(run.shem)}</b>
        <span class="muted">שאלה ${run.i + 1} מתוך ${n}</span>
      </div>
      <div class="ez-progress"><span style="width:${Math.round(100 * run.i / n)}%"></span></div>
      <div class="panel ez-q">
        <h2>${esc(q.q)}</h2>
        ${q.options
          ? `<div class="ez-opts">${q.options.map((o, k) => `<button class="ez-opt" data-k="${k}">${esc(o)}</button>`).join('')}</div>`
          : `<form id="ez-free" class="ez-free"><input name="a" autocomplete="off" required placeholder="כתבו כאן את התשובה"><button class="btn gold">המשך ←</button></form>`}
      </div>`);
    if (q.options) {
      root.querySelectorAll('.ez-opt').forEach(b => b.onclick = () => {
        root.querySelectorAll('.ez-opt').forEach(x => x.disabled = true);
        b.classList.add('on');
        setTimeout(() => answer(q.options[+b.dataset.k]), 250);
      });
    } else {
      const f = document.getElementById('ez-free');
      f.a.focus();
      f.addEventListener('submit', e => { e.preventDefault(); answer(f.a.value.trim()); });
    }
  }

  function answer(a) {
    run.answers.push({ i: run.qs[run.i].i, a, sec: (Date.now() - run.qStart) / 1000 });
    run.i++;
    if (run.i < run.qs.length) question(); else submit();
  }

  async function submit() {
    loading('בודק את התשובות...');
    const total = (Date.now() - run.t0) / 1000;
    try {
      const r = await api('submit', Object.assign({ kod: run.kod, answers: run.answers, total }, me));
      run.sent = true;
      result(r);
    } catch (err) {
      view(`<div class="panel">${errBox('התשובות עוד לא נשמרו: ' + err.message)}<button class="btn gold" id="ez-again">לשלוח שוב</button></div>`);
      document.getElementById('ez-again').onclick = submit;
    }
  }

  function result(r) {
    const kod = run.kod;
    view(`
      <div class="panel ez-result">
        <h2>${esc(run.shem)}</h2>
        <div class="ez-big ${grade(r.correct, r.of)}">${r.correct} <small>מתוך</small> ${r.of}</div>
        <p class="muted">זמן: ${time(r.sec)}</p>
        ${r.correct === r.of ? '<p class="ez-praise">כל הכבוד! הכל נכון ✦</p>' : ''}
      </div>
      <div class="ez-details">
        ${r.details.map(d => `
          <div class="ez-d ${d.ok ? 'ok' : 'no'}">
            <span class="ez-mark">${d.ok ? '✓' : '✗'}</span>
            <div><b>${esc(d.q)}</b>
              <div>התשובה שלי: ${esc(d.a || '(בלי תשובה)')}</div>
              ${d.ok ? '' : `<div class="ez-right">התשובה הנכונה: ${esc(d.right)}</div>`}
            </div>
          </div>`).join('')}
      </div>
      <p class="ez-actions"><button class="btn" id="ez-back">חזרה למשימות</button> <button class="btn ghost" id="ez-redo">לפתור שוב</button></p>`);
    document.getElementById('ez-back').onclick = load;
    document.getElementById('ez-redo').onclick = () => start(kod);
  }

  if (me) load(); else loginForm();
})();
