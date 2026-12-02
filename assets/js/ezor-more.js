// כניסת מורה: טבלת תלמידים ומשימות, פירוט לכל הגשה, ובאילו שאלות טעו.
(function () {
  const { root, API, esc, api, time, date, grade, store } = window.Ezor;
  if (!root || !API) return;
  const KEY = 'otzar_more';
  let pw = store.get(KEY);
  let D = null;           // הנתונים מהגיליון
  let kita = '';          // סינון לפי כיתה

  const view = html => { root.innerHTML = html; };
  const errBox = msg => '<p class="ez-err" role="alert">' + esc(msg) + '</p>';

  function loginForm(msg) {
    view(`
      <form class="panel ez-login" id="ez-login">
        <h2>כניסת מורה</h2>
        <label>סיסמת מורה<input name="pw" type="password" autocomplete="current-password" required></label>
        ${msg ? errBox(msg) : ''}
        <button class="btn gold" type="submit">כניסה</button>
      </form>`);
    const f = document.getElementById('ez-login');
    f.pw.focus();
    f.addEventListener('submit', e => {
      e.preventDefault();
      pw = f.pw.value.trim();
      load(true);
    });
  }

  function logout() { pw = null; D = null; store.del(KEY); loginForm(); }

  async function load(fromLogin) {
    view('<div class="panel empty">טוען את הנתונים מהגיליון...</div>');
    try {
      D = await api('teacher', { pw });
      store.set(KEY, pw);
      table();
    } catch (err) {
      if (fromLogin || /סיסמ/.test(err.message)) { store.del(KEY); loginForm(err.message); }
      else view(`<div class="panel">${errBox(err.message)}<button class="btn" id="ez-retry">לנסות שוב</button></div>`),
        document.getElementById('ez-retry').onclick = () => load();
    }
  }

  // התוצאות של תלמיד במשימה, מהישנה לחדשה
  function attempts(u, kod) {
    return D.results.filter(r => r.u.toLowerCase() === u.toLowerCase() && r.kod.toLowerCase() === kod.toLowerCase());
  }

  function table() {
    const kitot = [...new Set(D.students.map(s => s.kita).filter(Boolean))].sort();
    if (kita && !kitot.includes(kita)) kita = '';
    const studs = D.students.filter(s => !kita || s.kita === kita);
    const tasks = D.tasks.filter(t => t.count && studs.some(s => t.assigned.includes(s.u)));

    const head = tasks.map(t => `<th><button class="ez-th" data-task="${esc(t.kod)}" title="באילו שאלות טעו?">${esc(t.shem)}${t.active ? '' : ' <small>(סגורה)</small>'}</button></th>`).join('');
    const body = studs.map(s => {
      let done = 0, mine = 0;
      const cells = tasks.map(t => {
        if (!t.assigned.includes(s.u)) return '<td class="ez-na"></td>';
        mine++;
        const a = attempts(s.u, t.kod);
        if (!a.length) return '<td class="ez-none">—</td>';
        done++;
        const last = a[a.length - 1];
        return `<td><button class="ez-cell ${grade(last.correct, last.of)}" data-u="${esc(s.u)}" data-kod="${esc(t.kod)}">
          <b>${last.correct}/${last.of}</b><small>${time(last.sec)}${a.length > 1 ? ` · ×${a.length}` : ''}</small></button></td>`;
      }).join('');
      return `<tr><th class="ez-name">${esc(s.name)}<small>${esc(s.kita)}</small></th>${cells}<td class="ez-sum">${done} / ${mine}</td></tr>`;
    }).join('');

    view(`
      <div class="ez-bar">
        <b>כניסת מורה</b>
        <span><button class="btn ghost sm" id="ez-refresh">רענון</button> <button class="btn ghost sm" id="ez-out">יציאה</button></span>
      </div>
      ${kitot.length > 1 ? `<div class="chips ez-kitot"><button data-k="" class="${kita ? '' : 'on'}">כל הכיתות</button>${kitot.map(k => `<button data-k="${esc(k)}" class="${k === kita ? 'on' : ''}">כיתה ${esc(k)}</button>`).join('')}</div>` : ''}
      ${!studs.length ? '<div class="panel empty">אין עדיין תלמידים בגיליון.</div>'
        : !tasks.length ? '<div class="panel empty">אין עדיין משימות עם שאלות לתלמידים האלה.</div>'
        : `<p class="muted small">בכל משבצת: כמה נכון מתוך כמה, וכמה זמן לקח (בפעם האחרונה). ×2 = פתר פעמיים. לחיצה על משבצת מראה את כל התשובות. לחיצה על שם משימה מראה באילו שאלות טעו.</p>
        <div class="ez-table-wrap"><table class="ez-table">
          <thead><tr><th>תלמיד</th>${head}<th>סיים</th></tr></thead>
          <tbody>${body}</tbody>
        </table></div>`}
      <div id="ez-panel"></div>`);
    document.getElementById('ez-out').onclick = logout;
    document.getElementById('ez-refresh').onclick = () => load();
    root.querySelectorAll('.ez-kitot button').forEach(b => b.onclick = () => { kita = b.dataset.k; table(); });
    root.querySelectorAll('.ez-cell').forEach(b => b.onclick = () => student(b.dataset.u, b.dataset.kod));
    root.querySelectorAll('.ez-th').forEach(b => b.onclick = () => taskStats(b.dataset.task));
  }

  function panel(html) {
    const p = document.getElementById('ez-panel');
    p.innerHTML = `<div class="panel ez-panel"><button class="btn ghost sm ez-close" aria-label="סגירה">✕ סגירה</button>${html}</div>`;
    p.querySelector('.ez-close').onclick = () => { p.innerHTML = ''; };
    p.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return p;
  }

  function student(u, kod) {
    const s = D.students.find(x => x.u === u), t = D.tasks.find(x => x.kod === kod);
    const a = attempts(u, kod);
    const p = panel(`
      <h3>${esc(s.name)} · ${esc(t.shem)}</h3>
      <div class="chips ez-att">${a.map((r, i) => `<button data-id="${esc(r.id)}" class="${i === a.length - 1 ? 'on' : ''}">פעם ${i + 1}: ${r.correct}/${r.of} · ${time(r.sec)} · ${esc(date(r.date))}</button>`).join('')}</div>
      <div id="ez-pirut" class="ez-details"></div>`);
    const show = async id => {
      p.querySelectorAll('.ez-att button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
      const box = document.getElementById('ez-pirut');
      box.innerHTML = '<p class="muted">טוען...</p>';
      try {
        const r = await api('pirut', { pw, id });
        box.innerHTML = r.details.map(d => `
          <div class="ez-d ${d.ok ? 'ok' : 'no'}">
            <span class="ez-mark">${d.ok ? '✓' : '✗'}</span>
            <div><b>${d.n}. ${esc(d.q)}</b>
              <div>ענה: ${esc(d.a || '(בלי תשובה)')} <span class="muted small">· ${time(d.sec)}</span></div>
              ${d.ok ? '' : `<div class="ez-right">נכון: ${esc(d.right)}</div>`}
            </div>
          </div>`).join('') || '<p class="muted">אין פירוט.</p>';
      } catch (err) { box.innerHTML = errBox(err.message); }
    };
    p.querySelectorAll('.ez-att button').forEach(b => b.onclick = () => show(b.dataset.id));
    if (a.length) show(a[a.length - 1].id);
  }

  function taskStats(kod) {
    const t = D.tasks.find(x => x.kod === kod);
    const key = Object.keys(D.qstats).find(k => k.toLowerCase() === kod.toLowerCase());
    const qs = key ? D.qstats[key] : [];
    panel(`
      <h3>${esc(t.shem)}: באילו שאלות טעו?</h3>
      <p class="muted small">לפי הפעם הראשונה שכל תלמיד פתר.</p>
      ${qs.length ? qs.map(q => {
        const pct = q.total ? Math.round(100 * q.right / q.total) : 0;
        const wrong = Object.entries(q.wrong).sort((a, b) => b[1] - a[1]);
        return `<div class="ez-qs">
          <div class="ez-qs-top"><b>${q.n}. ${esc(q.q)}</b><span class="${grade(q.right, q.total)}">${q.right} מתוך ${q.total} צדקו</span></div>
          <div class="ez-progress"><span style="width:${pct}%"></span></div>
          ${wrong.length ? `<div class="small muted">תשובות שגויות: ${wrong.map(([w, c]) => esc(w) + (c > 1 ? ` (${c})` : '')).join(' · ')}</div>` : ''}
        </div>`;
      }).join('') : '<p class="muted">עוד אין תשובות במשימה הזאת.</p>'}`);
  }

  if (pw) load(); else loginForm();
})();
