// כניסת מורה: טבלת תלמידים ומשימות, תאריכי הגשה ותזכורות, נקודות ודרגות, פירוט לכל הגשה, ובאילו שאלות טעו.
(function () {
  const E = window.Ezor;
  const { root, API, esc, api, time, date, heb, due, level, grade, starsHtml, store } = E;
  if (!root || !API) return;
  const KEY = 'otzar_more';
  let pw = store.get(KEY);
  let D = null;           // הנתונים מהגיליון
  let kita = '';          // סינון לפי כיתה

  const view = html => { root.innerHTML = html; };
  const errBox = msg => '<p class="ez-err" role="alert">' + esc(msg) + '</p>';
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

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
    f.addEventListener('submit', e => { e.preventDefault(); pw = f.pw.value.trim(); load(true); });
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
      else {
        view(`<div class="panel">${errBox(err.message)}<button class="btn" id="ez-retry">לנסות שוב</button></div>`);
        document.getElementById('ez-retry').onclick = () => load();
      }
    }
  }

  // ההגשות של תלמיד במשימה, מהישנה לחדשה
  const attempts = (u, kod) => D.results.filter(r => same(r.u, u) && same(r.kod, kod));
  const full = a => a.filter(r => r.type !== 'תיקון טעויות');

  function table() {
    const kitot = [...new Set(D.students.map(s => s.kita).filter(Boolean))].sort();
    if (kita && !kitot.includes(kita)) kita = '';
    const studs = D.students.filter(s => !kita || s.kita === kita);
    const tasks = D.tasks.filter(t => t.count && studs.some(s => t.assigned.includes(s.u)))
      .sort((a, b) => (a.ad || '9999') < (b.ad || '9999') ? -1 : (a.ad || '9999') > (b.ad || '9999') ? 1 : 0);

    // מי עוד לא הגיש משימה שזמנה עבר או קרוב
    const remind = [];
    tasks.forEach(t => {
      if (!t.ad || !t.active) return;
      const d = due(t.ad, D.today);
      if (d.left > 2) return;
      const missing = studs.filter(s => t.assigned.includes(s.u) && !full(attempts(s.u, t.kod)).length);
      if (missing.length) remind.push({ t, d, missing });
    });

    const head = tasks.map(t => {
      const d = t.ad ? due(t.ad, D.today) : null;
      return `<th><button class="ez-th" data-task="${esc(t.kod)}" title="${t.tool ? 'משימה בתוכנה' : 'באילו שאלות טעו?'}">${t.tool ? '🎮 ' : ''}${esc(t.shem)}</button>
        ${t.ad ? `<small class="ez-th-due ${d.left < 0 ? 'due-late' : ''}">עד ${esc(heb(t.ad))}</small>` : ''}${t.active ? '' : '<small>(סגורה)</small>'}</th>`;
    }).join('');
    const body = studs.slice().sort((a, b) => b.progress.points - a.progress.points || a.name.localeCompare(b.name, 'he')).map(s => {
      let done = 0, mine = 0;
      const cells = tasks.map(t => {
        if (!t.assigned.includes(s.u)) return '<td class="ez-na"></td>';
        mine++;
        const all = attempts(s.u, t.kod), a = full(all), fixes = all.length - a.length;
        if (!a.length) {
          const late = t.ad && due(t.ad, D.today).left < 0;
          return `<td class="ez-none${late ? ' due-late' : ''}">${late ? 'לא הוגש' : '—'}</td>`;
        }
        done++;
        const last = a[a.length - 1];
        const lateSub = t.ad && a[0].date.slice(0, 10) > t.ad;
        const main = t.tool ? `<b>✓</b>` : `<b>${last.correct}/${last.of}</b>`;
        return `<td><button class="ez-cell ${t.tool ? 'g-good' : grade(last.correct, last.of)}" data-u="${esc(s.u)}" data-kod="${esc(t.kod)}">
          ${main}<small>${time(last.sec)}${a.length > 1 ? ` · ×${a.length}` : ''}${fixes ? ' · תיקן' : ''}${lateSub ? ' · <span class="due-late">באיחור</span>' : ''}</small></button></td>`;
      }).join('');
      const lv = level(s.progress.points);
      return `<tr><th class="ez-name">${esc(s.name)}<small>${esc(s.kita)}</small></th>
        <td class="ez-lvcell" title="${esc(lv.name)}">${lv.icon} ${esc(lv.name)}<small>${s.progress.points} נק' · ${s.progress.stars}★</small></td>
        ${cells}<td class="ez-sum">${done} מתוך ${mine}</td></tr>`;
    }).join('');

    view(`
      <div class="ez-bar">
        <b>כניסת מורה</b>
        <span><button class="btn ghost sm" id="ez-tools-btn">קישורים לתוכנות</button> <button class="btn ghost sm" id="ez-refresh">רענון</button> <button class="btn ghost sm" id="ez-out">יציאה</button></span>
      </div>
      ${kitot.length > 1 ? `<div class="chips ez-kitot"><button data-k="" class="${kita ? '' : 'on'}">כל הכיתות</button>${kitot.map(k => `<button data-k="${esc(k)}" class="${k === kita ? 'on' : ''}">כיתה ${esc(k)}</button>`).join('')}</div>` : ''}
      ${remind.length ? `<div class="ez-remind"><b>⏰ עוד לא הגישו:</b>${remind.map(x => `<div>${esc(x.t.shem)} <span class="ez-due ${x.d.cls}">${esc(x.d.left < 0 ? 'באיחור' : x.d.left === 0 ? 'להגשה היום' : x.d.left === 1 ? 'להגשה מחר' : 'עד ' + heb(x.t.ad))}</span>: ${x.missing.map(s => esc(s.name)).join(', ')}</div>`).join('')}</div>` : ''}
      ${!studs.length ? '<div class="panel empty">אין עדיין תלמידים בגיליון.</div>'
        : !tasks.length ? '<div class="panel empty">אין עדיין משימות לתלמידים האלה.</div>'
        : `<p class="muted small">בכל משבצת: כמה נכון מתוך כמה, וכמה זמן לקח (בפעם האחרונה). ×2 = פתר פעמיים. "תיקן" = תרגל את הטעויות. לחיצה על משבצת מראה את כל התשובות. לחיצה על שם משימה מראה באילו שאלות טעו.</p>
        <div class="ez-table-wrap"><table class="ez-table">
          <thead><tr><th>תלמיד</th><th>דרגה</th>${head}<th>סיים</th></tr></thead>
          <tbody>${body}</tbody>
        </table></div>`}
      <div id="ez-panel"></div>`);
    document.getElementById('ez-out').onclick = logout;
    document.getElementById('ez-refresh').onclick = () => load();
    document.getElementById('ez-tools-btn').onclick = toolsPanel;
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
    const label = (r, i) => r.type === 'תוכנה'
      ? `פעם ${i + 1}: ${esc(r.note || 'הושלם')} · ${time(r.sec)} · ${esc(date(r.date))}`
      : `${r.type === 'תיקון טעויות' ? 'תיקון' : 'פעם ' + (i + 1)}: ${r.correct}/${r.of} · ${time(r.sec)} · ${esc(date(r.date))}`;
    const p = panel(`
      <h3>${esc(s.name)} · ${esc(t.shem)}</h3>
      <div class="chips ez-att">${a.map((r, i) => `<button data-id="${esc(r.id)}" data-tool="${r.type === 'תוכנה' ? 1 : ''}" class="${i === a.length - 1 ? 'on' : ''}">${label(r, i)}${r.stars ? ' ' + '★'.repeat(Math.min(r.stars, 9)) : ''}</button>`).join('')}</div>
      <div id="ez-pirut" class="ez-details"></div>`);
    const show = async (id, tool) => {
      p.querySelectorAll('.ez-att button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
      const box = document.getElementById('ez-pirut');
      if (tool) {
        const r = a.find(x => x.id === id);
        box.innerHTML = `<p>${r.note === 'זוהה סיום' ? 'התוכנה זיהתה שהתלמיד סיים את המשימה.' : 'התלמיד לחץ "סיימתי" (התוכנה לא בדקה את זה).'} זמן: ${time(r.sec)}.</p>`;
        return;
      }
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
    p.querySelectorAll('.ez-att button').forEach(b => b.onclick = () => show(b.dataset.id, b.dataset.tool));
    if (a.length) show(a[a.length - 1].id, a[a.length - 1].type === 'תוכנה');
  }

  function taskStats(kod) {
    const t = D.tasks.find(x => x.kod === kod);
    if (t.tool) {
      panel(`<h3>🎮 ${esc(t.shem)}</h3><p>משימה בתוכנה: <a href="${esc(t.tool)}" target="_blank" rel="noopener">${esc(t.tool)}</a></p>
        <p class="muted small">בחדרי הבריחה ובמשחק הארמית האתר מזהה לבד שהתלמיד סיים. בשאר התוכנות התלמיד לוחץ "סיימתי".</p>`);
      return;
    }
    const key = Object.keys(D.qstats).find(k => same(k, kod));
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

  // קישורים להעתקה לעמודה "קישור לתוכנה" בגיליון
  function toolsPanel() {
    const list = window.EZ_TOOLS || [];
    const p = panel(`
      <h3>קישורים לתוכנות האתר</h3>
      <p class="muted small">מעתיקים את הקישור ומדביקים בגיליון, בדף "משימות", בעמודה "קישור לתוכנה". לפרק מסוים בהיכל המשנה או הגמרא: פותחים את הפרק באתר ומעתיקים את הכתובת מהדפדפן.</p>
      ${list.map(t => `<div class="ez-toolrow"><span>${esc(t.title)}</span><code>${esc(location.origin + t.url)}</code><button class="btn ghost sm" data-url="${esc(location.origin + t.url)}">העתקה</button></div>`).join('')}`);
    p.querySelectorAll('[data-url]').forEach(b => b.onclick = () => copyLink(b.dataset.url));
  }

  if (pw) load(); else loginForm();
})();
