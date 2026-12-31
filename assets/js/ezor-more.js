// כניסת מורה: טבלת תלמידים ומשימות, תאריכי הגשה ותזכורות, נקודות ודרגות, פירוט לכל הגשה, ובאילו שאלות טעו.
(function () {
  const E = window.Ezor;
  const { root, API, esc, api, time, date, heb, due, level, grade, starsHtml, store } = E;
  if (!root || !API) return;
  const KEY = 'otzar_more';
  let pw = store.get(KEY);
  let D = null;           // הנתונים מהגיליון
  let kita = '';          // סינון לפי כיתה
  let tab = 'table';      // טבלה או גרפים
  let focusU = '';        // התלמיד שנבחר בגרפים
  let dirty = false;      // שינו תלמידים: לטעון מחדש כשעוברים לשונית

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
      E.ezor = D.ezor || null;   // אזור של מורה אחר (בלי ניהול האתר), או null באזור הראשי
      E.rememberStudents(D.students);
      E.setRank(D.rank); dirty = false;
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

  // באזור של מורה אחר יש רק הלשוניות האלה (השרת חוסם את כל השאר)
  // siteOnly = אזור שהמתג "שאלות וכתיבה" שלו סגור: רק חומר מהאתר, ובלי שאלות מהתלמידים
  const siteOnly = () => !!D.ezor && !D.ezor.open;
  const EZ_TABS = ['table', 'charts', 'tasks', 'new', 'kita', 'studs', 'rank', 'report', 'etgarim', 'sheelot'];

  function table() {
    const EZ = D.ezor;
    if (EZ && (!EZ_TABS.includes(tab) || tab === 'sheelot' && siteOnly())) tab = 'table';
    if (PRE || IMP) { tab = 'new'; B = null; }
    const kitot = [...new Set(D.students.map(s => s.kita).filter(Boolean))].sort();
    if (kita && !kitot.includes(kita)) kita = '';
    const studs = D.students.filter(s => !kita || s.kita === kita);
    const tasks = D.tasks.filter(t => t.count && studs.some(s => t.assigned.includes(s.u)))
      .sort((a, b) => (a.ad || '9999') < (b.ad || '9999') ? -1 : (a.ad || '9999') > (b.ad || '9999') ? 1 : 0);

    // תשובות לשאלות פתוחות שמחכות לבדיקה
    const pend = (D.pending || []).filter(p => studs.some(s => same(s.u, p.u)));
    const pendIds = new Set((D.pending || []).map(p => p.id));
    const nameOf = u => (D.students.find(s => same(s.u, u)) || { name: u }).name;
    const taskOf = k => (D.tasks.find(t => same(t.kod, k)) || { shem: k }).shem;
    const shownP = pend.slice(0, 25);

    // תלמידים שמתקשים: הממוצע שלהם (בפעם הראשונה בכל משימה) נמוך בהרבה מהכיתה
    const weak = weakStudents(studs);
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
        let main, cls;
        if (t.tool) {
          const tr = a.filter(r => r.type === 'תוכנה'), qr = a.filter(r => r.type === 'שאלות');
          const auto = tr.some(r => /^זוהה סיום/.test(r.note || ''));
          const lq = qr[qr.length - 1];
          main = `<b>${tr.length ? (auto ? '✓' : '✋') : ''}${lq ? ` ${lq.correct}/${lq.of}` : t.qcount ? ' <span class="due-late">?</span>' : ''}</b>`;
          cls = lq ? grade(lq.correct, lq.of) : auto ? 'g-good' : 'g-mid';
        } else {
          main = last.of ? `<b>${last.correct}/${last.of}</b>` : '<b>✍️</b>';
          cls = last.of ? grade(last.correct, last.of) : 'g-mid';
        }
        if (pendIds.has(last.id) && last.of) main += ' ✍️';
        return `<td><button class="ez-cell ${cls}" data-u="${esc(s.u)}" data-kod="${esc(t.kod)}">
          ${main}<small>${time(last.sec)}${a.length > 1 ? ` · ×${a.length}` : ''}${fixes ? ' · תיקן' : ''}${lateSub ? ' · <span class="due-late">באיחור</span>' : ''}</small></button></td>`;
      }).join('');
      const lv = level(s.progress.points);
      return `<tr><th class="ez-name">${esc(s.name)}<small>${esc(s.kita)}</small></th>
        <td class="ez-lvcell" title="${esc(lv.name)}">${lv.icon} ${esc(lv.name)}${lv.i > 0 ? ` <button class="ez-certbtn" data-cert="${esc(s.u)}" title="הדפסת תעודת הצטיינות" aria-label="הדפסת תעודת הצטיינות ל${esc(s.name)}">🖨️</button>` : ''}<small>${s.progress.points} נק' · ${s.progress.stars}★</small></td>
        ${cells}<td class="ez-sum">${done} מתוך ${mine}</td></tr>`;
    }).join('');

    view(`
      <div class="ez-bar">
        <b>כניסת מורה${EZ ? ' · ' + esc(EZ.name) : ''}</b>
        <span>${EZ ? '<a class="btn ghost sm" href="/bakashot/" target="_blank" rel="noopener">💬 הערות והצעות</a> ' : ''}<button class="btn ghost sm" id="ez-tools-btn">קישורים לתוכנות</button> <button class="btn ghost sm" id="ez-refresh">רענון</button> <button class="btn ghost sm" id="ez-out">יציאה</button></span>
      </div>
      ${kitot.length > 1 ? `<div class="chips ez-kitot"><button data-k="" class="${kita ? '' : 'on'}">כל הכיתות</button>${kitot.map(k => `<button data-k="${esc(k)}" class="${k === kita ? 'on' : ''}">כיתה ${esc(k)}</button>`).join('')}</div>` : ''}
      <div class="tabs ez-tabs"><button data-tab="table" class="${tab === 'table' ? 'on' : ''}">טבלה</button><button data-tab="charts" class="${tab === 'charts' ? 'on' : ''}">📊 גרפים</button><button data-tab="tasks" class="${tab === 'tasks' || tab === 'new' ? 'on' : ''}">📝 משימות</button>${EZ ? '' : `<button data-tab="pcs" class="${tab === 'pcs' ? 'on' : ''}">🖥️ מחשבי הכיתה</button>`}<button data-tab="kita" class="${tab === 'kita' ? 'on' : ''}">📢 הודעות ויעד</button>${EZ ? '' : `<button data-tab="nihul" class="${tab === 'nihul' ? 'on' : ''}">🛠️ ניהול האתר</button><button data-tab="stats" class="${tab === 'stats' ? 'on' : ''}">📈 כניסות לאתר</button><button data-tab="bakashot" class="${tab === 'bakashot' ? 'on' : ''}">📬 בקשות</button><button data-tab="mitanyenim" class="${tab === 'mitanyenim' ? 'on' : ''}">✋ מתעניינים<span id="ez-mit-n">${D.mitanyenim ? ` (${D.mitanyenim})` : ''}</span></button><button data-tab="azorim" class="${tab === 'azorim' ? 'on' : ''}">🏫 אזורי מורים</button>`}<button data-tab="studs" class="${tab === 'studs' ? 'on' : ''}">👥 תלמידים</button><button data-tab="rank" class="${tab === 'rank' ? 'on' : ''}">🏅 דרגות</button>${EZ ? '' : `<button data-tab="files" class="${tab === 'files' ? 'on' : ''}">🔒 קבצים</button>`}<button data-tab="report" class="${tab === 'report' ? 'on' : ''}">📅 דוח שבועי</button><button data-tab="etgarim" class="${tab === 'etgarim' ? 'on' : ''}">🏆 אתגרים ומבצעים</button>${siteOnly() ? '' : `<button data-tab="sheelot" class="${tab === 'sheelot' ? 'on' : ''}">✉️ שאלות מתלמידים${D.sheelotNew ? ` <span class="ez-badge-n">${D.sheelotNew}</span>` : ''}</button>`}</div>
      ${EZ && !D.students.length && tab === 'table' ? `<div class="panel ez-start"><h2>ברוך הבא, ${esc(EZ.name)}!</h2>
        <p>זה אזור התלמיד של הכיתה שלך. רק אתה רואה את התלמידים שלך, ומנהל האתר שפתח לך אותו. מתחילים בשלושה צעדים:</p>
        <ol><li><button class="linkbtn" data-go="studs">👥 מוסיפים תלמידים</button>. מספיק שם פרטי. כל תלמיד מקבל שם משתמש וסיסמה, ואפשר להדפיס פתקי כניסה.</li>
        <li><button class="linkbtn" data-go="new">📝 שולחים משימה</button>${siteOnly() ? ': מצגת, משחק או תוכנה מהאתר.' : ': שאלות משלך, או מצגת, משחק ותוכנה מהאתר.'}</li>
        <li><button class="linkbtn" data-go="kita">📢 כותבים הודעה לתלמידים</button>, או קובעים יעד כיתתי עם פרס.</li></ol>
        ${siteOnly() ? '' : '<p class="small">✉️ התלמידים יכולים לשאול אותך שאלה פרטית. היא מגיעה רק אליך, ללשונית "שאלות מתלמידים". תלמיד לא יכול לכתוב לתלמיד אחר.</p>'}
        <p class="small muted">זו תקופת ניסיון. נשמח לשמוע מה טוב ומה חסר, בכפתור "💬 הערות והצעות" למעלה.</p></div>` : ''}
      ${tab === 'pcs' ? '<div id="ez-pcs"></div>' : tab === 'etgarim' ? '<div id="ez-etgarim"></div>' : tab === 'mitanyenim' ? '<div id="ez-mitanyenim"></div>' : tab === 'azorim' ? '<div id="ez-azorim"></div>' : tab === 'sheelot' ? '<div id="ez-sheelot"></div>' : /^(studs|rank|files|report)$/.test(tab) ? '<div id="ez-more2"></div>' : tab === 'bakashot' ? '<div id="ez-bakashot"></div>' : tab === 'stats' ? '<div id="ez-stats"></div>' : tab === 'nihul' ? '<div id="ez-nihul"></div>' : tab === 'new' ? '<div id="ez-builder"></div>' : tab === 'tasks' ? '<div id="ez-tasks"></div>' : tab === 'kita' ? '<div id="ez-kita"></div>' : tab === 'charts' ? charts(studs, kitot) : `
      ${shownP.length ? `<div class="ez-pend"><b>✍️ תשובות לבדיקה (${pend.length})</b>
        <p class="muted small">תשובות לשאלות פתוחות. מה שתסמן נכון מוסיף לתלמיד נקודות.</p>
        ${shownP.map((p, k) => `<div class="ez-pitem">
          <div class="small muted">${esc(nameOf(p.u))} · ${esc(taskOf(p.kod))} · שאלה ${p.n}</div>
          <b>${esc(p.q)}</b>
          <div class="ez-mine ez-pans">${esc(p.a || '(בלי תשובה)')}</div>
          ${p.model ? `<div class="muted small">התשובה לדוגמה שכתבת: ${esc(p.model)}</div>` : ''}
          <div class="ez-pbtns"><button class="btn sm ez-yes" data-mk="${k}" data-ok="1">✓ נכון</button><button class="btn ghost sm ez-no" data-mk="${k}" data-ok="">✗ לא נכון</button></div>
        </div>`).join('')}</div>` : ''}
      ${weak.length ? `<div class="ez-weak"><b>⚠️ ${weak.length === 1 ? 'תלמיד אחד מתקשה' : weak.length + ' תלמידים מתקשים'} יותר משאר הכיתה</b>
        <p class="small muted">לפי הפעם הראשונה שפתרו כל משימה. אפשר לתת להם משימות קלות יותר: במשימה בשלוש רמות הם יקבלו את השאלות הקלות.</p>
        ${weak.map(w => `<div class="ez-weak-row"><span><b>${esc(w.s.name)}</b>${w.s.kita ? ` <small class="muted">כיתה ${esc(w.s.kita)}</small>` : ''}: ${Math.round(w.me * 100)}% <small class="muted">(בכיתה: ${Math.round(w.kita * 100)}%, ${w.n} משימות)</small></span>
          ${w.s.lvl === 1 ? '<span class="tag">🟢 כבר ברמה קלה</span>' : `<button class="btn ghost sm" data-weak="${esc(w.s.u)}">🟢 לתת לו רמה קלה</button>`}</div>`).join('')}</div>` : ''}
      ${remind.length ? `<div class="ez-remind"><b>⏰ עוד לא הגישו:</b>${remind.map(x => `<div>${esc(x.t.shem)} <span class="ez-due ${x.d.cls}">${esc(x.d.left < 0 ? 'באיחור' : x.d.left === 0 ? 'להגשה היום' : x.d.left === 1 ? 'להגשה מחר' : 'עד ' + heb(x.t.ad))}</span>: ${x.missing.map(s => esc(s.name)).join(', ')}</div>`).join('')}</div>` : ''}
      ${!studs.length ? '<div class="panel empty">אין עדיין תלמידים בגיליון.</div>'
        : !tasks.length ? '<div class="panel empty">אין עדיין משימות לתלמידים האלה.</div>'
        : `<p class="muted small">🎮 במשימה בתוכנה: ✓ = האתר זיהה שסיים, ✋ = לחץ "סיימתי" בעצמו, ומספר = שאלות הביקורת (? = עוד לא ענה). בכל משבצת: כמה נכון מתוך כמה, וכמה זמן לקח (בפעם האחרונה). ×2 = פתר פעמיים. "תיקן" = תרגל את הטעויות. ✍️ = יש תשובה פתוחה שעוד לא בדקת. לחיצה על משבצת מראה את כל התשובות. לחיצה על שם משימה מראה באילו שאלות טעו.</p>
        <div class="ez-table-wrap"><table class="ez-table">
          <thead><tr><th>תלמיד</th><th>דרגה</th>${head}<th>סיים</th></tr></thead>
          <tbody>${body}</tbody>
        </table></div>`}`}
      <div id="ez-panel"></div>`);
    document.getElementById('ez-out').onclick = logout;
    document.getElementById('ez-refresh').onclick = () => load();
    document.getElementById('ez-tools-btn').onclick = toolsPanel;
    root.querySelectorAll('.ez-kitot button').forEach(b => b.onclick = () => { kita = b.dataset.k; table(); });
    root.querySelectorAll('.ez-tabs button').forEach(b => b.onclick = () => { tab = b.dataset.tab; if (dirty) load(); else table(); });
    root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { tab = b.dataset.go; table(); });
    if (tab === 'azorim' && window.EzAzorim) window.EzAzorim(document.getElementById('ez-azorim'), pw);
    const m2 = document.getElementById('ez-more2');
    if (m2 && tab === 'studs' && window.EzStudents) window.EzStudents(m2, pw, () => { dirty = true; });
    if (m2 && tab === 'rank' && window.EzRank) window.EzRank(m2, pw, rank => { D.rank = rank; });
    if (m2 && tab === 'files' && window.EzFiles) window.EzFiles(m2, pw, kitot);
    if (m2 && tab === 'report' && window.EzReport) window.EzReport(m2, D, kitot, kita);
    root.querySelectorAll('[data-mk]').forEach(b => b.onclick = async () => {
      const p = shownP[+b.dataset.mk], item = b.closest('.ez-pitem');
      item.querySelectorAll('button').forEach(x => x.disabled = true);
      try {
        await markAnswer(p.id, p.n, !!b.dataset.ok, 'pending');
        item.classList.add(b.dataset.ok ? 'done-ok' : 'done-no');
        item.querySelector('.ez-pbtns').innerHTML = b.dataset.ok ? '<b class="g-good">✓ סומן נכון</b>' : '<b class="g-low">✗ סומן לא נכון</b>';
        if (!shownP.some(x => D.pending.includes(x))) setTimeout(() => { const y = window.scrollY; table(); window.scrollTo(0, y); }, 900);
      } catch (err) { item.querySelectorAll('button').forEach(x => x.disabled = false); siteToast(err.message); }
    });
    if (tab === 'etgarim' && window.EzEtgarim) window.EzEtgarim(document.getElementById('ez-etgarim'), pw, kitot, D);
    if (tab === 'sheelot' && window.EzSheelot) window.EzSheelot(document.getElementById('ez-sheelot'), pw, n => { D.sheelotNew = n; });
    root.querySelectorAll('[data-weak]').forEach(b => b.onclick = async () => {
      const s = D.students.find(x => same(x.u, b.dataset.weak));
      b.disabled = true;
      try { await api('ramot', { pw, items: [{ u: s.u, lvl: 1 }] }); s.lvl = 1; siteToast(s.name + ' יקבל מעכשיו את השאלות ברמה הקלה (במשימות עם שלוש רמות)'); table(); }
      catch (err) { b.disabled = false; siteToast(err.message); }
    });
    if (tab === 'pcs' && window.EzMachshevim) window.EzMachshevim(document.getElementById('ez-pcs'), pw, D);
    if (tab === 'new') builder(kitot);
    if (tab === 'tasks') tasksList(kitot);
    if (tab === 'kita' && window.EzKita) window.EzKita(document.getElementById('ez-kita'), pw, kitot, D);
    root.querySelectorAll('[data-cert]').forEach(b => b.onclick = () => { const s = D.students.find(x => same(x.u, b.dataset.cert)); E.cert(s.name, level(s.progress.points), s.kita); });    if (tab === 'nihul' && window.EzNihul) window.EzNihul(document.getElementById('ez-nihul'), pw);
    if (tab === 'stats' && window.EzStats) window.EzStats(document.getElementById('ez-stats'), pw);
    if (tab === 'mitanyenim' && window.EzMitanyenim) window.EzMitanyenim(document.getElementById('ez-mitanyenim'), pw, n => { D.mitanyenim = n; const b = document.getElementById('ez-mit-n'); if (b) b.textContent = n ? ` (${n})` : ''; });
    if (tab === 'bakashot' && window.EzBakashot) window.EzBakashot(document.getElementById('ez-bakashot'), pw);
    root.querySelectorAll('[data-focus]').forEach(b => b.onclick = () => {
      focusU = b.dataset.focus; table();
      const el = document.getElementById('ez-focus'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    root.querySelectorAll('.ez-cell').forEach(b => b.onclick = () => student(b.dataset.u, b.dataset.kod));
    root.querySelectorAll('.ez-th').forEach(b => b.onclick = () => taskStats(b.dataset.task));
  }

  // ממוצע הפעם הראשונה של כל תלמיד, מול הממוצע של הכיתה שלו. מתקשה = לפחות 3 משימות, ו-20% פחות מהכיתה (או פחות מ-50%)
  function weakStudents(studs) {
    const tasks = D.tasks.filter(t => t.qcount);
    const avgOf = u => { const v = tasks.map(t => firstScore(u, t.kod)).filter(x => x != null); return { v: v.length ? v.reduce((a, b) => a + b, 0) / v.length : null, n: v.length }; };
    const all = D.students.map(s => Object.assign({ s }, avgOf(s.u)));
    const byKita = {};
    all.forEach(x => { if (x.v == null) return; const k = byKita[x.s.kita] = byKita[x.s.kita] || []; k.push(x.v); });
    return all.filter(x => studs.includes(x.s) && x.v != null && x.n >= 3).map(x => {
      const k = byKita[x.s.kita], kita = k.length > 1 ? (k.reduce((a, b) => a + b, 0) - x.v) / (k.length - 1) : null;
      return { s: x.s, me: x.v, n: x.n, kita };
    }).filter(x => x.kita != null && (x.me < x.kita - 0.2 || (x.me < 0.5 && x.kita >= 0.6))).sort((a, b) => a.me - b.me);
  }

  /* ---------- גרפים ---------- */
  const avg = list => list.length ? list.reduce((a, b) => a + b, 0) / list.length : null;
  const pctTxt = v => v == null ? '—' : Math.round(v * 100) + '%';

  // הציון של תלמיד במשימה: לפי הפעם הראשונה שפתר (כמו בבדיקה אמיתית)
  function firstScore(u, kod) {
    const r = attempts(u, kod).find(x => x.type === 'שאלות' || !x.type);
    return r && r.of ? r.correct / r.of : null;
  }

  // פס אופקי אחד: שם, פס, ערך
  function bar(label, v, opts) {
    opts = opts || {};
    const w = v == null ? 0 : Math.max(2, Math.round(v * 100));
    const tip = opts.tip ? ` title="${esc(opts.tip)}"` : '';
    const tag = opts.tag ? `<span class="ez-chart-tag ${opts.tagCls || ''}">${esc(opts.tag)}</span>` : '';
    const name = opts.focus != null
      ? `<button class="link" data-focus="${esc(opts.focus)}">${esc(label)}</button>`
      : esc(label);
    return `<div class="ez-chart-row${opts.on ? ' on' : ''}"${tip}><span class="ez-chart-name">${name}${tag}</span>
      <span class="ez-chart-track"><span class="ez-chart-fill" style="width:${w}%"></span></span>
      <span class="ez-chart-val">${opts.val != null ? esc(opts.val) : pctTxt(v)}</span></div>`;
  }

  function chartBox(title, sub, rows) {
    return `<section class="panel ez-chart"><h3>${title}</h3>${sub ? `<p class="muted small">${sub}</p>` : ''}
      ${rows.length ? rows.join('') : '<p class="muted">עוד אין מספיק נתונים.</p>'}</section>`;
  }

  // חזק וחלש: רק כשיש לפחות שני ערכים שונים
  function bestWorst(items) {
    const ok = items.filter(x => x.v != null);
    if (ok.length < 2) return {};
    const best = ok.reduce((a, b) => b.v > a.v ? b : a), worst = ok.reduce((a, b) => b.v < a.v ? b : a);
    return best.v === worst.v ? {} : { best: best.key, worst: worst.key };
  }

  function charts(studs, kitot) {
    const qTasks = D.tasks.filter(t => (t.tool ? t.qcount : t.count) && studs.some(s => t.assigned.includes(s.u)));
    const allTasks = D.tasks.filter(t => t.count && studs.some(s => t.assigned.includes(s.u)));
    const topicOf = t => t.nose || 'ללא נושא';
    const topics = [...new Set(qTasks.map(topicOf))];

    // ציון כל תלמיד בכל משימה
    const sc = {};
    studs.forEach(s => { sc[s.u] = {}; qTasks.forEach(t => { if (t.assigned.includes(s.u)) sc[s.u][t.kod] = firstScore(s.u, t.kod); }); });
    const scoresOf = (s, f) => qTasks.filter(t => (!f || f(t)) && sc[s.u][t.kod] != null).map(t => sc[s.u][t.kod]);
    const studentAvg = s => avg(scoresOf(s));
    let assignedN = 0, doneN = 0;
    studs.forEach(s => allTasks.forEach(t => { if (t.assigned.includes(s.u)) { assignedN++; if (full(attempts(s.u, t.kod)).length) doneN++; } }));
    const everyScore = studs.flatMap(s => scoresOf(s));

    const tiles = `<div class="ez-tiles">
      <div class="ez-tile"><b>${studs.length}</b><span>תלמידים</span></div>
      <div class="ez-tile"><b>${allTasks.length}</b><span>משימות</span></div>
      <div class="ez-tile"><b>${assignedN ? Math.round(100 * doneN / assignedN) + '%' : '—'}</b><span>מהמשימות הוגשו</span></div>
      <div class="ez-tile"><b>${pctTxt(avg(everyScore))}</b><span>הצלחה ממוצעת</span></div>
    </div>`;

    const out = [tiles];

    // לפי כיתה (רק כשמסתכלים על כל הכיתות)
    if (!kita && kitot.length > 1) {
      const rows = kitot.map(k => {
        const ss = studs.filter(s => s.kita === k);
        const v = avg(ss.flatMap(s => scoresOf(s)));
        return { key: k, v, n: ss.length };
      });
      const bw = bestWorst(rows);
      out.push(chartBox('הצלחה לפי כיתה', 'ממוצע התשובות הנכונות של כל כיתה.', rows.map(r =>
        bar('כיתה ' + r.key, r.v, { tip: r.n + ' תלמידים', tag: r.key === bw.best ? 'הכי חזקה' : r.key === bw.worst ? 'צריכה חיזוק' : '', tagCls: r.key === bw.best ? 'best' : 'weak' }))));
    }

    // לפי נושא
    const tRows = topics.map(n => ({ key: n, v: avg(studs.flatMap(s => scoresOf(s, t => topicOf(t) === n))) }));
    const tbw = bestWorst(tRows);
    out.push(chartBox('הצלחה לפי נושא' + (kita ? ' · כיתה ' + esc(kita) : ''), 'באיזה נושא הכיתה חזקה ובאיזה צריך לחזור. את הנושא כותבים בגיליון, בדף משימות.',
      tRows.sort((a, b) => (b.v || 0) - (a.v || 0)).map(r => bar(r.key, r.v, { tag: r.key === tbw.best ? 'הכי חזק' : r.key === tbw.worst ? 'צריך חיזוק' : '', tagCls: r.key === tbw.best ? 'best' : 'weak' }))));

    // דירוג תלמידים
    const sRows = studs.map(s => ({ s, v: studentAvg(s) })).sort((a, b) => (b.v == null) - (a.v == null) || (b.v || 0) - (a.v || 0));
    out.push(chartBox('הצלחה לפי תלמיד', 'לחיצה על שם תלמיד מראה איפה הוא הצטיין ואיפה צריך חיזוק.',
      sRows.map(r => bar(r.s.name + (kita ? '' : ' · ' + r.s.kita), r.v, { focus: r.s.u, on: r.s.u === focusU, tip: r.v == null ? 'עוד לא פתר משימות' : '' }))));

    // תלמיד אחד
    const f = studs.find(s => s.u === focusU);
    if (f) {
      const fT = topics.map(n => ({ key: n, v: avg(scoresOf(f, t => topicOf(t) === n)) })).filter(x => x.v != null);
      const fbw = bestWorst(fT);
      const mine = allTasks.filter(t => t.assigned.includes(f.u));
      const done = mine.filter(t => full(attempts(f.u, t.kod)).length).length;
      const lv = level(f.progress.points);
      const taskRows = qTasks.filter(t => t.assigned.includes(f.u)).map(t => ({ t, v: sc[f.u][t.kod] }));
      const kbw = bestWorst(taskRows.map(x => ({ key: x.t.kod, v: x.v })));
      out.push(`<section class="panel ez-chart ez-focus" id="ez-focus">
        <h3>${esc(f.name)}${f.kita ? ' · כיתה ' + esc(f.kita) : ''}</h3>
        <div class="ez-tiles">
          <div class="ez-tile"><b>${pctTxt(studentAvg(f))}</b><span>הצלחה ממוצעת</span></div>
          <div class="ez-tile"><b>${done} מתוך ${mine.length}</b><span>משימות הוגשו</span></div>
          <div class="ez-tile"><b>${lv.icon} ${esc(lv.name)}</b><span>${f.progress.points} נקודות</span></div>
        </div>
        ${fbw.best ? `<p><span class="ez-chart-tag best">הצטיין</span> ${esc(fbw.best)} &nbsp; <span class="ez-chart-tag weak">צריך חיזוק</span> ${esc(fbw.worst)}</p>` : ''}
        <h4>לפי נושא</h4>
        ${fT.length ? fT.sort((a, b) => b.v - a.v).map(r => bar(r.key, r.v)).join('') : '<p class="muted">עוד לא פתר משימות.</p>'}
        <h4>לפי משימה</h4>
        ${taskRows.length ? taskRows.map(x => bar(x.t.shem, x.v, { val: x.v == null ? 'לא הגיש' : null, tag: x.t.kod === kbw.best ? 'הכי טוב' : x.t.kod === kbw.worst ? 'הכי חלש' : '', tagCls: x.t.kod === kbw.best ? 'best' : 'weak' })).join('') : ''}
      </section>`);
    }

    // לפי משימה
    out.push(chartBox('הצלחה לפי משימה', 'ממוצע התשובות הנכונות בכל משימה, בפעם הראשונה שפתרו.',
      qTasks.map(t => {
        const vals = studs.map(s => sc[s.u][t.kod]).filter(v => v != null);
        return bar(t.shem, avg(vals), { tip: vals.length + ' הגישו' });
      })));

    return `<div class="ez-charts">${out.join('')}</div>`;
  }

  /* ---------- יוצר משימות ---------- */
  let B = null;   // המשימה שבבנייה
  // הגעה מכפתור "משימה לתלמידים" בדף של חומר בספרייה
  let PRE = new URLSearchParams(location.search).get('step') || '';
  if (!/^\/[\w\-\/%.?=&]*$/.test(PRE)) PRE = '';
  let PRE_SHEM = PRE ? (new URLSearchParams(location.search).get('shem') || '').slice(0, 80) : '';   // שם משימה מוצע (מיוצר המשחקים)
  // משימה משותפת מהאתר ("לשלוח כמשימה לתלמידים שלי")
  let IMP = null;
  if (new URLSearchParams(location.search).has('import')) { try { IMP = JSON.parse(localStorage.getItem('ez_import_task') || 'null'); } catch (e) { IMP = null; } }
  const LET = 'אבגד';
  const AI_PROMPT = `להלן דף עבודה. סדר אותו כשאלות ותשובות בפורמט הבא בדיוק, בלי שום טקסט נוסף לפני או אחרי:

שלב: שם השלב (לא חובה, רק אם יש כמה חלקים)
ש: השאלה
✓: התשובה הנכונה
✗: תשובה שגויה
✗: תשובה שגויה
✗: תשובה שגויה

שאלה שהתלמיד עונה עליה בכתיבה ארוכה (המורה בודק):
שאלה פתוחה: השאלה

תרגיל התאמה (למשל מילים ופירושן):
התאמה: ההוראה
מילה = פירוש
מילה = פירוש

תרגיל סידור לפי הסדר:
סדר: ההוראה
השורה הראשונה
השורה השנייה
השורה השלישית

כללים:
- השתמש רק בשאלות ובתשובות שמופיעות בדף. אל תוסיף תוכן משלך.
- עד 3 תשובות שגויות לכל שאלה. אם בדף אין תשובות לבחירה, כתוב רק ✓ (התלמיד יכתוב את התשובה בעצמו).
- בתרגיל סידור, כתוב את השורות בסדר הנכון.
- שורה ריקה בין שאלה לשאלה.

הדף:
`;

  // טקסט → שאלות. כל שאלה: { q, ans: [תשובות לפי הסדר], ok: מספר התשובה הנכונה (או -1), stage }
  // מבין: שאלות ממוספרות עם תשובות א-ד (נכונה מסומנת ב-*), ש:/✓:/✗:, "תשובה:", וטבלה מהגיליון/אקסל
  function parseQuestions(text) {
    const out = [];
    let stage = '', q = null;
    const push = () => { if (q && q.q) { if (q.ans.length === 1) q.ok = 0; delete q.done; out.push(q); } q = null; };
    const newQ = (t, weak, type) => {
      push();
      q = { q: t.replace(/\s*\*+\s*$/, '').trim(), ans: [], ok: -1, stage };
      if (weak) q.weak = 1;
      if (!type && /\(\s*פתוחה\s*\)\s*$/.test(q.q)) { type = 'open'; q.q = q.q.replace(/\s*\(\s*פתוחה\s*\)\s*$/, ''); }
      if (type) setType(q, type);
    };
    const opt = (t, isOk) => {
      if (!q) return;
      let v = t.trim();
      if (/^\*|\*$|\(נכונה?\)|[✓✔]/.test(v)) { isOk = true; v = v.replace(/^\*+|\*+$|\(נכונה?\)|[✓✔]/g, '').trim(); }
      if (q.type === 'open') { if (v && !q.model) q.model = v; return; }
      if (q.type === 'order') { if (v && q.items.length < 12) q.items.push(v); return; }
      if (!v || q.ans.length >= 4) return;
      if (isOk && q.ok < 0) q.ok = q.ans.length;
      q.ans.push(v);
    };
    const lines = String(text || '').replace(/\r/g, '').replace(/ /g, ' ').split('\n')
      .map(l => l.replace(/^(\s*(?:\d+|[א-ד]|[a-dA-D])\s*[.)])\t+/, '$1 '));
    if (lines.filter(l => l.includes('\t')).length >= 1 && lines.filter(l => l.trim()).every(l => l.includes('\t'))) {
      lines.forEach(l => {
        const c = l.split('\t').map(x => x.trim());
        if (!c[0] || /^שאלה$/.test(c[0])) return;
        const type = typeOf(c[6]);
        if (!c[1] && type !== 'open') return;
        const x = { q: c[0], ans: type ? [] : c.slice(1, 5).filter(Boolean), ok: 0, stage: c[5] || '' };
        if (type) { setType(x, type); if (type === 'open') x.model = c[1] || ''; else if (type === 'match') x.pairs = pairsIn(c[1]); else x.items = c[1].split(/\s*\|\s*/).filter(Boolean); }
        out.push(x);
      });
      return out;
    }
    const PAIR = /^(?:[-•*·]\s*|\d+\s*[.)]\s*|[א-ת]\s*[.)]\s*)?(.+?)\s*=\s*(.+)$/;
    lines.forEach(raw => {
      const l = raw.replace(/\t/g, ' ').trim();
      if (!l) { if (q && (q.type === 'order' && q.items.length || q.type === 'match' && q.pairs.length)) q.done = 1; return; }
      let m;
      if ((m = /^(?:שלב|חלק)\s*[:：-]\s*(.+)$/.exec(l)) || (m = /^#+\s*(.+)$/.exec(l))) { push(); stage = m[1].trim(); return; }
      if ((m = /^(?:שאלה פתוחה|פתוחה)\s*[:：-]\s*(.+)$/.exec(l))) return newQ(m[1], false, 'open');
      if ((m = /^(?:התאמה|התאם|התאימו)\s*[:：-]\s*(.*)$/.exec(l))) return newQ(m[1] || 'התאימו בין שני הטורים', false, 'match');
      if ((m = /^(?:סדר|סידור|סדרו)\s*[:：-]\s*(.*)$/.exec(l))) return newQ(m[1] || 'סדרו לפי הסדר הנכון', false, 'order');
      // בתוך תרגיל התאמה או סידור (עד שורה ריקה)
      if (q && !q.done && q.type === 'match') {
        if ((m = PAIR.exec(l))) { if (q.pairs.length < 12) q.pairs.push([m[1].trim(), m[2].trim()]); return; }
        if (q.pairs.length) q.done = 1;
      }
      if (q && !q.done && q.type === 'order' && !/^(?:ש|שאלה)\s*[:：]/.test(l)) {
        const v = l.replace(/^(?:[-•*·]\s*|\d+\s*[.)]\s*|[א-ת]\s*[.)]\s*)/, '').trim();
        if (v && q.items.length < 12) q.items.push(v);
        return;
      }
      // שאלה בלי תשובות, ואחריה "מילה = פירוש": תרגיל התאמה
      if (q && !q.type && !q.ans.length && !/[?？]\s*$/.test(l) && (m = PAIR.exec(l)) && !/[?？]/.test(m[2])) {
        setType(q, 'match'); delete q.weak; q.pairs.push([m[1].trim(), m[2].trim()]); return;
      }
      if ((m = /^(?:ש|שאלה)\s*[:：]\s*(.+)$/.exec(l))) return newQ(m[1]);
      if ((m = /^(?:✓|✔|נכון|נכונה|תשובה|תשובה נכונה)\s*[:：]\s*(.+)$/.exec(l))) return opt(m[1], true);
      if ((m = /^(?:✗|✘|x|X|לא נכון|שגוי|שגויה)\s*[:：]\s*(.+)$/.exec(l))) return opt(m[1], false);
      if ((m = /^\d+\s*[.)]\s*(.+)$/.exec(l))) return newQ(m[1]);
      if ((m = /^\*?\s*(?:[א-ד]|[a-dA-D])\s*[.)]\s*(.+)$/.exec(l)) || (m = /^[-•*·]\s*(.+)$/.exec(l))) return opt((/^\*/.test(l) ? '*' : '') + m[1]);
      if (/[?？]\s*\*?$/.test(l)) return newQ(l);
      if (q && q.type === 'open') { if (!q.model) q.q += ' ' + l; else newQ(l, true); return; }
      if (q && q.type) return newQ(l, true);
      if (q && /[?？]$/.test(q.q)) return opt(l);          // אחרי שאלה שלמה: תשובה
      if (q && !q.weak && !q.ans.length) q.q += ' ' + l;    // המשך של השאלה
      else newQ(l, true);
    });
    push();
    // שורות כמו כותרת הדף או "ענו על השאלות" אינן שאלות. הראשונה משמשת כשם המשימה
    let res = out;
    if (out.some(x => !x.weak)) {
      res = out.filter(x => !x.weak || x.ans.length || x.type);
      const t = out.find(x => x.weak && !x.ans.length && !x.type);
      if (t && out.indexOf(t) === 0) res.title = t.q;
    }
    res.forEach(x => delete x.weak);
    return res;
  }

  // סוגי שאלות: '' = בחירה או כתיבה קצרה, open = פתוחה (המורה בודק), match = התאמה, order = סידור
  function typeOf(s) {
    s = String(s || '').trim();
    return /^פתוח|^open$/i.test(s) ? 'open' : /^התאמ|^match$/i.test(s) ? 'match' : /^סדר|^order$/i.test(s) ? 'order' : '';
  }
  function setType(q, type) {
    q.type = type;
    if (type === 'match' && !q.pairs) q.pairs = [];
    if (type === 'order' && !q.items) q.items = [];
    if (type === 'open' && q.model == null) q.model = '';
  }
  const pairsIn = s => String(s || '').split(/\s*\|\s*/).map(x => { const k = x.indexOf('='); return k > 0 ? [x.slice(0, k).trim(), x.slice(k + 1).trim()] : null; }).filter(Boolean);

  // תשובה שכולה מודגשת, מסומנת בצבע או בקו תחתון = התשובה הנכונה
  const OPT_RE = /^\*?\s*(?:[א-ד]|[a-dA-D])\s*[.)]/;
  function markedShare(nodes, isMark) {
    let all = 0, on = 0;
    nodes.forEach(([t, m]) => { const n = t.replace(/\s+/g, '').length; all += n; if (m) on += n; });
    return all && on / all >= 0.9;
  }

  // הדבקה מוורד או מגוגל דוקס: רשימות ממוספרות וטבלאות הופכות לשורות
  function htmlLines(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const isMark = e => {
      const tag = e.tagName, st = (e.getAttribute('style') || '').toLowerCase();
      if ((tag === 'B' || tag === 'STRONG') && !/font-weight:\s*(normal|[1-4]00)/.test(st)) return true;
      if (tag === 'U' || tag === 'MARK') return true;
      return /font-weight:\s*(bold|[6-9]00)/.test(st) || /text-decoration[^;]*underline/.test(st) ||
        /background(-color)?:\s*(?!transparent|#fff\b|#ffffff|white|rgb\(255,\s*255,\s*255\)|initial|inherit|none)[#a-z]/.test(st);
    };
    const textOf = (el, skip) => {
      const parts = [];
      const w = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) {
        let p = n.parentElement, inSkip = false, m = false;
        for (; p && p !== el.parentElement; p = p.parentElement) { if (skip && (p.tagName === 'OL' || p.tagName === 'UL') && p !== el) inSkip = true; if (isMark(p)) m = true; }
        if (!inSkip) parts.push([n.nodeValue, m]);
      }
      return { text: parts.map(x => x[0]).join('').replace(/\s+/g, ' ').trim(), marked: markedShare(parts) };
    };
    const lines = [];
    const add = (pre, el, skip, isOpt) => {
      const r = textOf(el, skip);
      if (!r.text) return;
      const line = pre + r.text;
      lines.push(line + ((isOpt || OPT_RE.test(line)) && r.marked ? ' *' : ''));
    };
    const walk = (el, depth) => {
      for (const c of el.children) {
        const tag = c.tagName;
        if (tag === 'OL' || tag === 'UL') {
          let n = 0;
          for (const li of c.children) {
            if (li.tagName !== 'LI') continue;
            n++;
            const pre = depth === 0 ? (tag === 'OL' ? n + '. ' : '') : (n <= 4 ? LET[n - 1] + '. ' : '- ');
            add(pre, li, true, depth > 0);
            walk({ children: [...li.querySelectorAll('ol,ul')].filter(x => x.parentElement.closest('li') === li) }, depth + 1);
          }
        } else if (tag === 'TR') {
          const cells = [...c.children].map(td => td.textContent.replace(/\s+/g, ' ').trim());
          if (cells.some(Boolean)) lines.push(cells.join('\t'));
        } else if (/^(P|H[1-6]|DIV|LI|BLOCKQUOTE)$/.test(tag) && !c.querySelector('p,div,ol,ul,h1,h2,h3,h4,table')) {
          add('', c, false, false);
        } else if (!/^(STYLE|SCRIPT|META|TITLE)$/.test(tag)) walk(c, depth);
      }
    };
    walk(doc.body, 0);
    return lines.join('\n');
  }

  // קריאת קובץ Word ‏(docx) ישר בדפדפן, בלי שרת
  async function docxText(file) {
    const buf = new Uint8Array(await file.arrayBuffer()), dv = new DataView(buf.buffer);
    let e = buf.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('zip');
    const files = {};
    let p = dv.getUint32(e + 16, true);
    for (let i = dv.getUint16(e + 10, true); i > 0; i--) {
      const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
      files[new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nlen))] = { method: dv.getUint16(p + 10, true), size: dv.getUint32(p + 20, true), off: dv.getUint32(p + 42, true) };
      p += 46 + nlen + xlen + clen;
    }
    const read = async name => {
      const f = files[name];
      if (!f) return '';
      const s = f.off + 30 + dv.getUint16(f.off + 26, true) + dv.getUint16(f.off + 28, true);
      const data = buf.subarray(s, s + f.size);
      const raw = f.method === 0 ? data : new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      return new TextDecoder().decode(raw);
    };
    const xml = s => new DOMParser().parseFromString(s || '<x/>', 'application/xml');
    const W = (el, n) => [...el.getElementsByTagName('w:' + n)];
    const val = el => el && el.getAttribute('w:val');
    // סוג המספור של כל רשימה: ספרות, אותיות או תבליטים
    const num = xml(await read('word/numbering.xml')), fmts = {}, absOf = {};
    W(num, 'abstractNum').forEach(a => { fmts[a.getAttribute('w:abstractNumId')] = Object.fromEntries(W(a, 'lvl').map(l => [l.getAttribute('w:ilvl'), val(W(l, 'numFmt')[0]) || 'decimal'])); });
    W(num, 'num').forEach(n => { absOf[n.getAttribute('w:numId')] = val(W(n, 'abstractNumId')[0]); });
    // מספור שמגיע מסגנון הפסקה (למשל "רשימה ממוספרת")
    const styNum = {};
    W(xml(await read('word/styles.xml')), 'style').forEach(st => { const np = W(st, 'numPr')[0]; if (np) styNum[st.getAttribute('w:styleId')] = np; });
    const doc = xml(await read('word/document.xml'));
    const body = W(doc, 'body')[0];
    if (!body) throw new Error('docx');
    const count = {}, lines = [];
    const runMarked = r => {
      const pr = W(r, 'rPr')[0];
      if (!pr) return false;
      const b = W(pr, 'b')[0], u = W(pr, 'u')[0], h = W(pr, 'highlight')[0], sh = W(pr, 'shd')[0];
      return (b && !/^(0|false)$/.test(val(b) || '')) || (u && val(u) && val(u) !== 'none') || (h && val(h) !== 'none') ||
        (sh && sh.getAttribute('w:fill') && !/^(auto|FFFFFF)$/i.test(sh.getAttribute('w:fill')));
    };
    const para = pEl => {
      const parts = W(pEl, 'r').map(r => [W(r, 't').map(t => t.textContent).join('') + (W(r, 'tab').length ? ' ' : ''), runMarked(r)]);
      const text = parts.map(x => x[0]).join('').replace(/\s+/g, ' ').trim();
      if (!text) return '';
      let pre = '', isOpt = false;
      const np = W(pEl, 'numPr')[0], sp = styNum[val(W(pEl, 'pStyle')[0])];
      if (np || sp) {
        const pick = n => (np && W(np, n)[0]) || (sp && W(sp, n)[0]);
        const id = val(pick('numId')), lv = +(val(pick('ilvl')) || 0);
        if (id && id !== '0') {
          const c = count[id] = count[id] || [];
          c[lv] = (c[lv] || 0) + 1; c.length = lv + 1;
          const f = (fmts[absOf[id]] || {})[lv] || (lv ? 'hebrew1' : 'decimal');
          if (f === 'bullet') { pre = '- '; isOpt = true; }
          else if (/letter|hebrew|alpha/i.test(f)) { pre = (LET[c[lv] - 1] || '-') + '. '; isOpt = true; }
          else pre = c[lv] + '. ';
        }
      }
      const line = pre + text;
      return line + ((isOpt || OPT_RE.test(line)) && markedShare(parts) ? ' *' : '');
    };
    for (const el of body.children) {
      if (el.tagName === 'w:p') { const l = para(el); if (l) lines.push(l); }
      else if (el.tagName === 'w:tbl') W(el, 'tr').forEach(tr => {
        const cells = W(tr, 'tc').map(tc => W(tc, 'p').map(pp => para(pp)).filter(Boolean).join(' '));
        if (cells.some(Boolean)) lines.push(cells.join('\t'));
      });
    }
    return lines.join('\n');
  }

  function isoToday() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  function builder(kitot) {
    if (!B) {
      B = { shem: '', hesber: '', lemi: [], lemiText: '', ad: '', nose: '', steps: [], manual: true, qs: [], nekudot: '', kochavim: '' };
      if (PRE) { B.steps = [(() => { try { return decodeURIComponent(PRE); } catch (e) { return PRE; } })()]; B.shem = PRE_SHEM; PRE = ''; PRE_SHEM = ''; history.replaceState(null, '', location.pathname); }
      // משחק או חדר שהמורה הכין בעצמו שמור בתוך הקישור. באזור של מורה אחר שולחים רק מה שבאתר
      if (siteOnly() && B.steps.some(u => /[?#]/.test(u) && !/^\/(mishna|gemara)\/\?perek=[^&#]+$/.test(u))) {
        B.steps = []; B.shem = '';
        setTimeout(() => siteToast('בתקופת הניסיון אפשר לשלוח לתלמידים רק חומרים ותוכנות שכבר נמצאים באתר, ולא מה שמכינים לבד.'), 300);
      }
      if (IMP) {
        B = Object.assign(B, { shem: IMP.title || '', hesber: IMP.takzir || '', nose: IMP.nose || '', steps: (IMP.kli || []).slice(0, 10), qs: (IMP.shealot || []).map(sharedToQ), mesima: IMP.slug || '' });
        IMP = null; try { localStorage.removeItem('ez_import_task'); } catch (e) {}
        history.replaceState(null, '', location.pathname);
      }
    }
    const tools = window.EZ_TOOLS || [];
    const titleOf = u => /[?&]cheder=1(&|$)/.test(u) ? '🗝️ חדר בריחה (מיוצר חדרי הבריחה)' : (tools.find(t => t.url === u) || tools.find(t => t.url === u.split('?')[0]) || { title: u }).title;
    const topics = [...new Set(D.tasks.map(t => t.nose).filter(Boolean))];
    const box = document.getElementById('ez-builder');
    // רשימת החומרים והתוכנות, עם חיפוש לפי שם או נושא
    const toolOpts = q => {
      const w = String(q || '').trim().split(/\s+/).filter(Boolean);
      const hit = t => !w.length || w.every(x => (t.title + ' ' + (t.nose || '') + ' ' + (t.sug || '')).includes(x));
      const a = tools.filter(t => !/^\/sifriya\//.test(t.url) && hit(t)), b = tools.filter(t => /^\/sifriya\//.test(t.url) && hit(t));
      return `<option value="">${w.length ? (a.length + b.length ? `נמצאו ${a.length + b.length}. בחרו...` : 'לא נמצא. נסו מילה אחרת') : B.steps.length ? '+ עוד שלב...' : 'בחרו מצגת, חומר או תוכנה...'}</option>
        ${a.length ? `<optgroup label="תוכנות">${a.map(t => `<option value="${esc(t.url)}">${esc(t.title)}</option>`).join('')}</optgroup>` : ''}
        ${b.length ? `<optgroup label="ספריית החומרים">${b.map(t => `<option value="${esc(t.url)}">${esc(t.title)}${t.sug ? ' (' + esc(t.sug) + ')' : ''}</option>`).join('')}</optgroup>` : ''}`;
    };
    const warnOf = q => {
      const multi = q.ans.length > 1;
      if (q.type === 'open') return !q.q ? 'חסרה שאלה' : '';
      if (q.type === 'match') return !q.q ? 'חסרה הוראה' : q.pairs.filter(p => p[0] && p[1]).length < 2 ? 'צריך לפחות 2 זוגות מלאים' : '';
      if (q.type === 'order') return !q.q ? 'חסרה הוראה' : q.items.filter(Boolean).length < 2 ? 'צריך לפחות 2 שורות' : '';
      return !q.q ? 'חסרה שאלה' : multi && (q.ok < 0 || !q.ans[q.ok]) ? 'לחצו על העיגול ליד התשובה הנכונה' : !multi && !q.ans[0] ? 'כתבו את התשובה הנכונה' : '';
    };
    const TYPES = [['', 'בחירה / כתיבה'], ['open', '✍️ פתוחה'], ['match', '🔗 התאמה'], ['order', '🔢 סידור']];
    const LVLS = [[0, 'לכולם'], [1, '🟢 קל'], [2, '🟡 רגיל'], [3, '🔵 מתקדם']];
    if (B.ramot == null) B.ramot = B.qs.some(q => q.lvl);
    const lvCount = L => B.qs.filter(q => q.lvl === L).length;
    const autoPts = () => { const n = B.qs.length, st = B.qs.some(q => q.stage) ? new Set(B.qs.map(q => q.stage || '')).size : Math.ceil(n / 5); return (B.steps.length ? 45 : 0) + n * 10 + st * 15; };
    const qCard = (q, i) => {
      const multi = q.ans.length > 1, warn = warnOf(q), ty = q.type || '';
      const rows = ty === 'open'
        ? `<div class="ez-ans"><span class="ez-mark ez-mk-t">✍️</span><input data-model="1" class="ez-in" value="${esc(q.model || '')}" placeholder="תשובה לדוגמה, רק בשבילך (לא חובה)"></div>`
        : ty === 'match'
        ? q.pairs.map((p, k) => `<div class="ez-ans ez-pair"><input data-pl="${k}" class="ez-in" value="${esc(p[0])}" placeholder="בטור אחד"><span class="ez-eq">=</span><input data-pr="${k}" class="ez-in" value="${esc(p[1])}" placeholder="מה שמתאים לו">
            <button type="button" class="ez-x" data-rmp="${k}" aria-label="מחיקת הזוג">✕</button></div>`).join('')
        : ty === 'order'
        ? q.items.map((t, k) => `<div class="ez-ans ez-ordrow"><span class="ez-mark ez-mk-t">${k + 1}</span><input data-it="${k}" class="ez-in" value="${esc(t)}" placeholder="שורה ${k + 1}">
            <button type="button" class="ez-x" data-upi="${k}" ${k ? '' : 'disabled'} aria-label="למעלה">↑</button>
            <button type="button" class="ez-x" data-rmi="${k}" aria-label="מחיקת השורה">✕</button></div>`).join('')
        : multi
        ? q.ans.map((a, k) => `<div class="ez-ans${k === q.ok ? ' ok' : ''}">
            <button type="button" class="ez-mark" data-ok="${k}" aria-pressed="${k === q.ok}" aria-label="זו התשובה הנכונה" title="זו התשובה הנכונה">${k === q.ok ? '✓' : ''}</button>
            <input data-a="${k}" class="ez-in" value="${esc(a)}" placeholder="תשובה">
            <button type="button" class="ez-x" data-rma="${k}" aria-label="מחיקת התשובה">✕</button></div>`).join('')
        : `<div class="ez-ans ok"><span class="ez-mark">✓</span><input data-a="0" class="ez-in" value="${esc(q.ans[0] || '')}" placeholder="התשובה הנכונה"></div>`;
      return `
      <div class="ez-bq${warn ? ' bad' : ''}" data-i="${i}">
        <div class="ez-bq-top"><span class="ez-bq-n">${i + 1}</span><input data-f="q" class="ez-in" value="${esc(q.q)}" placeholder="השאלה">
          <button type="button" class="ez-x" data-del="${i}" aria-label="מחיקת השאלה">✕</button></div>
        <div class="ez-qtype" role="group" aria-label="סוג השאלה">${TYPES.map(([v, l]) => `<button type="button" data-type="${v}" class="${ty === v ? 'on' : ''}" aria-pressed="${ty === v}">${l}</button>`).join('')}</div>
        <div class="ez-anss">${rows}</div>
        ${B.ramot ? `<div class="ez-qlvl" role="group" aria-label="הרמה של השאלה">רמה: ${LVLS.map(([v, l]) => `<button type="button" data-lv="${v}" class="${(q.lvl || 0) === v ? 'on' : ''} lv${v}" aria-pressed="${(q.lvl || 0) === v}">${l}</button>`).join('')}</div>` : ''}
        <div class="ez-bq-foot">
          ${warn ? `<small class="due-late">${warn}</small>` : `<small class="muted">${ty === 'open' ? 'התלמיד כותב תשובה, ואתה קורא ומסמן נכון או לא נכון'
            : ty === 'match' ? 'התלמיד מחבר ' + q.pairs.filter(p => p[0] && p[1]).length + ' זוגות. הטור השני מופיע אצלו מעורבב'
            : ty === 'order' ? 'כתבו את השורות בסדר הנכון. אצל התלמיד הן מופיעות מעורבבות'
            : multi ? 'התלמיד בוחר מתוך ' + q.ans.length + ' תשובות' : 'התלמיד כותב את התשובה בעצמו'}${q.stage ? ' · שלב: ' + esc(q.stage) : ''}</small>`}
          ${ty === 'match' ? (q.pairs.length < 12 ? `<button type="button" class="btn ghost sm" data-addp="${i}">+ עוד זוג</button>` : '')
            : ty === 'order' ? (q.items.length < 12 ? `<button type="button" class="btn ghost sm" data-addi="${i}">+ עוד שורה</button>` : '')
            : ty === 'open' ? '' : q.ans.length < 4 ? `<button type="button" class="btn ghost sm" data-adda="${i}">+ ${multi ? 'עוד תשובה' : 'תשובות לבחירה'}</button>` : ''}
        </div>
      </div>`;
    };
    const nBad = B.qs.filter(warnOf).length;
    const moreOpen = B.hesber || B.ad || B.nose || B.lemiText;
    box.innerHTML = `
      <section class="panel ez-build ez-quick">
        ${B.edit ? `<div class="ez-editing">✏️ עורכים את המשימה <b>${esc(B.origShem)}</b>. <span class="muted small">אחרי השמירה התלמידים יראו את המשימה המעודכנת. ההגשות שכבר נשלחו נשארות כמו שהן.</span></div>` : ''}
        <div class="ez-form">
          <label>שם המשימה<input id="b-shem" class="ez-in" value="${esc(B.shem)}" placeholder="למשל: חזרה על פרק א'"></label>
          <div class="ez-lbl" style="grid-column:auto">למי?
            <div class="chips">${kitot.map(k => `<button type="button" data-kita="${esc(k)}" class="${B.lemi.includes(k) ? 'on' : ''}">כיתה ${esc(k)}</button>`).join('')}
              <button type="button" data-kita="כולם" class="${B.lemi.includes('כולם') || !B.lemi.length && !B.lemiText ? 'on' : ''}">כולם</button></div>
          </div>
        </div>

        ${siteOnly() ? `<p class="small muted ez-only-site">שולחים לתלמידים חומרים ותוכנות מהאתר.${B.qs.length ? ` במשימה הזאת יש גם ${B.qs.length === 1 ? 'שאלה אחת' : B.qs.length + ' שאלות'} מהאתר${B.qs.some(q => q.type === 'open') ? ' (שאלות פתוחות לא נשלחות)' : ''}.` : ''}</p>` : ''}
        <div class="ez-drop" id="b-drop"${siteOnly() ? ' style="display:none"' : ''}>
          <textarea id="b-paste" class="ez-in" rows="3" placeholder="📋 הדביקו כאן את דף העבודה (Ctrl+V), או גררו לכאן קובץ Word"></textarea>
          <div class="ez-drop-row">
            <label class="btn ghost sm" tabindex="0">📄 בחירת קובץ Word<input type="file" id="b-file" accept=".docx,.txt" hidden></label>
            <button class="btn gold sm" id="b-parse" hidden>סידור הטקסט ←</button>
            <details class="small muted"><summary>טיפים</summary>
              <ul class="ez-tips">
                <li>כל שאלה בשורה משלה, והתשובות לבחירה מתחתיה (א. ב. ג.).</li>
                <li>תשובה עם כוכבית * , או תשובה מודגשת או צבועה בוורד, נבחרת לבד כתשובה הנכונה. אחרת לוחצים על העיגול לידה.</li>
                <li>אפשר להדביק גם טבלה מהגיליון: שאלה, תשובה נכונה, ושגויות.</li>
                <li>שאלה פתוחה: כותבים לפניה "שאלה פתוחה:". התלמיד כותב תשובה, ואתה בודק.</li>
                <li>התאמה: שורה "התאמה:" עם ההוראה, ומתחתיה שורות כמו "מילה = פירוש".</li>
                <li>סידור: שורה "סדר:" עם ההוראה, ומתחתיה השורות בסדר הנכון. בסוף משאירים שורה ריקה.</li>
                <li>אפשר גם לשנות סוג של כל שאלה בכפתורים שמעליה.</li>
                <li>דף מבולגן? <button type="button" class="linkbtn" id="b-ai">העתקת הנחיה לבינה מלאכותית</button>: מדביקים אותה שם עם הדף, ואת התשובה מדביקים כאן.</li>
              </ul></details>
          </div>
        </div>

        <div${siteOnly() ? ' style="display:none"' : ''}>
        ${B.qs.length ? `<div class="ez-qhead"><b>${B.qs.length === 1 ? 'שאלה אחת' : B.qs.length + ' שאלות'}</b>${nBad ? `<span class="due-late">${nBad === 1 ? 'שאלה אחת צריכה' : nBad + ' שאלות צריכות'} תיקון</span>` : '<span class="due-ok">✓ הכל מוכן</span>'}</div>` : ''}
        <div id="b-qs">${B.qs.map(qCard).join('')}</div>
        <p class="ez-actions" style="margin:0"><button class="btn ghost sm" id="b-add">+ שאלה</button> <button class="btn ghost sm" id="b-bank">📚 מבנק השאלות</button>
          <label class="ez-check ez-ramot"><input type="checkbox" id="b-ramot" ${B.ramot ? 'checked' : ''}> 📶 משימה בשלוש רמות</label></p>
        ${B.ramot ? `<p class="small ez-ramot-help">לכל שאלה בוחרים רמה. כל תלמיד מקבל את השאלות "לכולם" ואת השאלות ברמה שלו (🟢 ${lvCount(1)} · 🟡 ${lvCount(2)} · 🔵 ${lvCount(3)}). את הרמה של כל תלמיד או כיתה קובעים בלשונית "👥 תלמידים". תלמיד בלי רמה מקבל "רגיל".</p>` : ''}
        <div id="b-bankbox"></div>
        </div>

        <div class="ez-lbl">${siteOnly() ? 'מצגת, חומר או תוכנה מהאתר. אפשר כמה, אחד אחרי השני' : 'לפני השאלות: מצגת או תוכנה מהאתר (לא חובה)'}
          ${B.steps.length ? `<ol class="ez-steps">${B.steps.map((u, k) => `<li><span>${esc(titleOf(u))}</span>
            <button type="button" class="btn ghost sm" data-up="${k}" ${k ? '' : 'disabled'} aria-label="למעלה">↑</button>
            <button type="button" class="btn ghost sm" data-rm="${k}" aria-label="הסרה">✕</button></li>`).join('')}</ol>` : ''}
          <input id="b-tool-q" class="ez-in ez-tool-q" type="search" placeholder="🔍 חיפוש לפי שם או נושא" autocomplete="off" aria-label="חיפוש חומר או תוכנה">
          <select id="b-tool" class="ez-in">${toolOpts('')}</select>
        </div>

        <details class="ez-more"${moreOpen || B.nekudot !== '' && B.nekudot != null || B.kochavim !== '' && B.kochavim != null ? ' open' : ''}><summary>עוד אפשרויות: הסבר לתלמיד, תאריך הגשה, נושא, נקודות וכוכבים</summary>
          <div class="ez-form">
            <label>הסבר לתלמיד<input id="b-hesber" class="ez-in" value="${esc(B.hesber)}"></label>
            <label>תאריך הגשה<input id="b-ad" type="date" class="ez-in" value="${esc(B.ad)}"></label>
            <label>נושא<input id="b-nose" class="ez-in" list="b-nosim" value="${esc(B.nose)}" placeholder="למשל: משנה"><datalist id="b-nosim">${topics.map(t => `<option value="${esc(t)}">`).join('')}</datalist></label>
            <label>תלמידים מסוימים<input id="b-lemitext" class="ez-in" value="${esc(B.lemiText)}" placeholder="שמות משתמש, עם פסיק ביניהם"></label>
            <label>כמה נקודות המשימה שווה<input id="b-nekudot" type="number" min="0" max="10000" class="ez-in" value="${esc(B.nekudot)}" placeholder="ריק = לבד (בערך ${autoPts()})"></label>
            <label>כמה כוכבים לכל היותר<input id="b-kochavim" type="number" min="0" max="100" class="ez-in" value="${esc(B.kochavim)}" placeholder="ריק = 3 בכל שלב"></label>
            <p class="small muted ez-wide">הנקודות מתחלקות לפי ההצלחה: מי שעונה על הכל נכון מקבל את כל הנקודות. 0 כוכבים = משימה בלי כוכבים.</p>
            ${B.steps.length ? `<label class="ez-check"><input type="checkbox" id="b-manual" ${B.manual ? 'checked' : ''}> מותר לתלמיד ללחוץ "סיימתי" בתוכנות (בלי זה, רק סיום שהאתר זיהה)</label>` : ''}
          </div>
        </details>

        <div class="ez-savebar">
          <span class="sum">${[B.steps.length ? (B.steps.length === 1 ? 'שלב אחד' : B.steps.length + ' שלבים') : '', B.qs.length ? (B.qs.length === 1 ? 'שאלה אחת' : B.qs.length + ' שאלות') : ''].filter(Boolean).join(' + ') || 'עדיין אין שאלות'}</span>
          <span id="b-msg"></span>
          <button class="btn ghost sm" id="b-clear">${B.edit ? 'ביטול העריכה' : 'ניקוי'}</button>
          <button class="btn gold" id="b-save">${B.edit ? 'שמירת השינויים ✓' : 'שמירה ושליחה לתלמידים ✓'}</button>
        </div>
      </section>`;
    const $b = id => document.getElementById(id);
    const sync = () => {
      B.shem = $b('b-shem').value; B.hesber = $b('b-hesber').value; B.lemiText = $b('b-lemitext').value;
      B.ad = $b('b-ad').value; B.nose = $b('b-nose').value; B.nekudot = $b('b-nekudot').value.trim(); B.kochavim = $b('b-kochavim').value.trim();
      if ($b('b-manual')) B.manual = $b('b-manual').checked;
      box.querySelectorAll('.ez-bq').forEach(el => {
        const q = B.qs[+el.dataset.i];
        q.q = el.querySelector('[data-f="q"]').value.trim();
        el.querySelectorAll('[data-a]').forEach(inp => { q.ans[+inp.dataset.a] = inp.value.trim(); });
        el.querySelectorAll('[data-model]').forEach(inp => { q.model = inp.value.trim(); });
        el.querySelectorAll('[data-pl]').forEach(inp => { q.pairs[+inp.dataset.pl][0] = inp.value.trim(); });
        el.querySelectorAll('[data-pr]').forEach(inp => { q.pairs[+inp.dataset.pr][1] = inp.value.trim(); });
        el.querySelectorAll('[data-it]').forEach(inp => { q.items[+inp.dataset.it] = inp.value.trim(); });
      });
    };
    const redraw = () => { const y = window.scrollY; builder(kitot); window.scrollTo(0, y); };
    const act = fn => () => { sync(); fn(); redraw(); };
    const addParsed = got => {
      sync();
      if (got.title && !B.shem.trim() && got.title.length <= 60) B.shem = got.title;
      B.qs = B.qs.filter(q => q.q || q.ans.some(Boolean));
      const first = B.qs.length;
      B.qs = B.qs.concat(got);
      const need = got.filter(warnOf).length;
      redraw();
      const c = box.querySelector(`.ez-bq[data-i="${first}"]`);
      if (c) c.scrollIntoView({ behavior: E.calm ? 'auto' : 'smooth', block: 'start' });
      siteToast(`נוספו ${got.length === 1 ? 'שאלה אחת' : got.length + ' שאלות'}` + (need ? `. ב-${need} צריך לסמן את התשובה הנכונה` : ''));
    };
    const score = qs => qs.length * 10 + qs.filter(q => q.ok >= 0).length;
    const fromText = (t, quiet) => {
      const got = parseQuestions(t);
      if (got.length) addParsed(got);
      else if (!quiet) siteToast('לא מצאתי שאלות. ודאו שכל שאלה ותשובה בשורה משלה.');
      return got.length;
    };

    box.querySelectorAll('[data-kita]').forEach(b => b.onclick = act(() => {
      const k = b.dataset.kita;
      if (k === 'כולם') B.lemi = ['כולם'];
      else { B.lemi = B.lemi.filter(x => x !== 'כולם'); B.lemi = B.lemi.includes(k) ? B.lemi.filter(x => x !== k) : B.lemi.concat(k); }
    }));

    // הדבקה, גרירה וקובץ
    const paste = $b('b-paste'), drop = $b('b-drop');
    paste.addEventListener('paste', e => {
      const cd = e.clipboardData;
      if (!cd) return;
      const html = cd.getData('text/html'), text = cd.getData('text/plain');
      let got = [];
      try { if (html) got = parseQuestions(htmlLines(html)); } catch (err) { got = []; }
      const got2 = parseQuestions(text);
      if (score(got2) > score(got)) got = got2;
      if (got.length) { e.preventDefault(); addParsed(got); }
      else setTimeout(() => { $b('b-parse').hidden = !paste.value.trim(); }, 0);
    });
    paste.addEventListener('input', () => { $b('b-parse').hidden = !paste.value.trim(); });
    $b('b-parse').onclick = () => fromText(paste.value);
    const readFile = async f => {
      if (!f) return;
      const name = f.name.replace(/\.[^.]+$/, '');
      try {
        let t;
        if (/\.docx$/i.test(f.name)) t = await docxText(f);
        else if (/\.txt$/i.test(f.name) || /^text\//.test(f.type)) t = await f.text();
        else return siteToast('אפשר קובץ Word ‏(docx). קובץ אחר: פותחים אותו, מסמנים הכל (Ctrl+A), מעתיקים ומדביקים כאן.');
        sync();
        if (!fromText(t)) redraw();
        if (!B.shem.trim()) { B.shem = name; $b('b-shem').value = name; }
      } catch (err) {
        siteToast('לא הצלחתי לקרוא את הקובץ. פתחו אותו, סמנו הכל (Ctrl+A), העתיקו והדביקו כאן.');
      }
    };
    $b('b-file').onchange = e => readFile(e.target.files[0]);
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); readFile(e.dataTransfer.files[0]); });
    $b('b-ai').onclick = () => copyText(AI_PROMPT);

    // עריכת שאלות
    box.querySelectorAll('.ez-bq').forEach(el => {
      const i = +el.dataset.i, q = B.qs[i];
      el.querySelectorAll('[data-ok]').forEach(b => b.onclick = act(() => { q.ok = +b.dataset.ok; }));
      el.querySelectorAll('[data-rma]').forEach(b => b.onclick = act(() => {
        const k = +b.dataset.rma;
        q.ans.splice(k, 1);
        q.ok = q.ans.length === 1 ? 0 : q.ok === k ? -1 : q.ok > k ? q.ok - 1 : q.ok;
      }));
      const add = el.querySelector('[data-adda]');
      if (add) add.onclick = () => {
        sync();
        if (q.ans.length <= 1) { q.ans = [q.ans[0] || '', '']; q.ok = 0; } else q.ans.push('');
        redraw();
        const inp = box.querySelector(`.ez-bq[data-i="${i}"] [data-a="${q.ans.length - 1}"]`);
        if (inp) inp.focus();
      };
      el.querySelector('[data-del]').onclick = act(() => { B.qs.splice(i, 1); });
      el.querySelectorAll('[data-type]').forEach(b => b.onclick = act(() => {
        const v = b.dataset.type;
        if (!v) { delete q.type; return; }
        setType(q, v);
        if (v === 'match' && !q.pairs.length) q.pairs = [['', ''], ['', ''], ['', '']];
        if (v === 'order' && !q.items.length) q.items = q.ans.filter(Boolean).length >= 2 ? q.ans.filter(Boolean) : ['', '', ''];
      }));
      const focusLast = sel => { const all = box.querySelectorAll(`.ez-bq[data-i="${i}"] ${sel}`); if (all.length) all[all.length - 1].focus(); };
      const ap = el.querySelector('[data-addp]');
      if (ap) ap.onclick = () => { sync(); q.pairs.push(['', '']); redraw(); focusLast('[data-pl]'); };
      const ai = el.querySelector('[data-addi]');
      if (ai) ai.onclick = () => { sync(); q.items.push(''); redraw(); focusLast('[data-it]'); };
      el.querySelectorAll('[data-rmp]').forEach(b => b.onclick = act(() => { q.pairs.splice(+b.dataset.rmp, 1); }));
      el.querySelectorAll('[data-rmi]').forEach(b => b.onclick = act(() => { q.items.splice(+b.dataset.rmi, 1); }));
      el.querySelectorAll('[data-upi]').forEach(b => b.onclick = act(() => { const k = +b.dataset.upi; [q.items[k - 1], q.items[k]] = [q.items[k], q.items[k - 1]]; }));
      el.querySelectorAll('input').forEach(inp => inp.addEventListener('change', () => { sync(); const bad = !!warnOf(q); el.classList.toggle('bad', bad); }));
    });
    box.querySelectorAll('.ez-bq').forEach(el => el.querySelectorAll('[data-lv]').forEach(b => b.onclick = act(() => { B.qs[+el.dataset.i].lvl = +b.dataset.lv; })));
    $b('b-ramot').onchange = act(() => { B.ramot = $b('b-ramot').checked; if (!B.ramot) B.qs.forEach(q => { q.lvl = 0; }); });
    $b('b-tool-q').oninput = () => { const q = $b('b-tool-q').value, sel = $b('b-tool'); sel.innerHTML = toolOpts(q); sel.size = q.trim() ? Math.min(8, Math.max(2, sel.options.length)) : 0; };
    $b('b-bank').onclick = () => bankPanel($b('b-bankbox'), got => { sync(); B.qs = B.qs.filter(q => q.q || q.ans.some(Boolean)).concat(got); if (got.some(q => q.lvl)) B.ramot = true; redraw(); siteToast(`נוספו ${got.length === 1 ? 'שאלה אחת' : got.length + ' שאלות'} מהבנק`); });
    $b('b-add').onclick = () => { sync(); B.qs.push({ q: '', ans: [], ok: -1, stage: '' }); redraw(); const l = box.querySelector('.ez-bq:last-child [data-f="q"]'); if (l) l.focus(); };

    // שלבים
    $b('b-tool').onchange = act(() => { const v = $b('b-tool').value; if (v) B.steps.push(v); });
    box.querySelectorAll('[data-up]').forEach(b => b.onclick = act(() => { const k = +b.dataset.up; [B.steps[k - 1], B.steps[k]] = [B.steps[k], B.steps[k - 1]]; }));
    box.querySelectorAll('[data-rm]').forEach(b => b.onclick = act(() => { B.steps.splice(+b.dataset.rm, 1); }));

    $b('b-clear').onclick = async () => {
      if (B.edit) { if (await E.confirmBox('לצאת בלי לשמור את השינויים?', 'כן, לצאת', 'להמשיך לערוך')) { B = null; tab = 'tasks'; table(); } return; }
      if (await E.confirmBox('לנקות את כל המשימה?', 'כן, לנקות', 'ביטול')) { B = null; builder(kitot); }
    };
    $b('b-save').onclick = async () => {
      sync();
      const msg = t => { $b('b-msg').innerHTML = '<span class="ez-err">' + esc(t) + '</span>'; };
      const list = B.qs.filter(q => q.q || q.ans.some(Boolean) || (q.type === 'match' && q.pairs.some(p => p[0] || p[1])) || (q.type === 'order' && q.items.some(Boolean)));
      if (!B.steps.length && !list.length) return msg(siteOnly() ? 'קודם בוחרים חומר או תוכנה מהאתר' : 'אין עדיין שאלות או שלבים');
      const bad = siteOnly() ? -1 : list.findIndex(warnOf);
      if (bad >= 0) {
        msg('שאלה ' + (B.qs.indexOf(list[bad]) + 1) + ': ' + warnOf(list[bad]));
        const c = box.querySelector(`.ez-bq[data-i="${B.qs.indexOf(list[bad])}"]`);
        if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const clean = (x, eq) => String(x || '').replace(/\|/g, '/').replace(eq ? /=/g : /$^/, '-').trim();
      const questions = list.map(q => {
        const lvl = B.ramot ? q.lvl || 0 : 0;
        if (q.type === 'open') return { q: q.q, type: 'open', right: q.model || '', wrong: [], stage: q.stage, lvl };
        if (q.type === 'match') return { q: q.q, type: 'match', right: q.pairs.filter(p => p[0] && p[1]).map(p => clean(p[0], 1) + ' = ' + clean(p[1])).join(' | '), wrong: [], stage: q.stage, lvl };
        if (q.type === 'order') return { q: q.q, type: 'order', right: q.items.filter(Boolean).map(x => clean(x)).join(' | '), wrong: [], stage: q.stage, lvl };
        const ans = q.ans.filter((a, k) => a || k === q.ok), ok = q.ans.length > 1 ? q.ans.slice(0, q.ok).filter(Boolean).length : 0;
        return { q: q.q, right: ans[ok], wrong: ans.filter((a, k) => k !== ok && a !== ans[ok]).slice(0, 3), stage: q.stage, lvl };
      });
      if (B.ramot && !siteOnly()) {
        const lv = new Set(list.map(q => q.lvl || 0));
        if (lv.size === 1 && lv.has(0)) return msg('סימנת "משימה בשלוש רמות", אבל לא בחרת רמה לאף שאלה');
      }
      const shem = B.shem.trim() || 'משימה ' + heb(isoToday());
      const lemi = B.lemi.filter(x => x !== 'כולם').concat(B.lemiText.split(/[,،]/).map(x => x.trim()).filter(Boolean)).join(', ') || 'כולם';
      const btn = $b('b-save'), label = btn.textContent, edit = B.edit; btn.disabled = true; btn.textContent = 'שומר...';
      try {
        const r = await api(edit ? 'taskSave' : 'addTask', { pw, kod: edit || undefined, mekor: B.mekor || undefined, mesima: B.mesima || undefined, task: { shem, hesber: B.hesber, lemi, ad: B.ad, nose: B.nose, tool: B.steps, manual: B.manual, nekudot: B.nekudot, kochavim: B.kochavim }, questions });
        B = null;
        E.confetti(50);
        siteToast(edit ? 'השינויים במשימה "' + shem + '" נשמרו' : 'המשימה "' + shem + '" נשלחה לתלמידים' + (r.count ? ' (' + r.count + ' שאלות)' : ''));
        tab = edit ? 'tasks' : 'table';
        load();
      } catch (err) { btn.disabled = false; btn.textContent = label; msg(err.message); }
    };
  }

  /* ---------- 📝 המשימות: עריכה, סגירה ומחיקה ---------- */
  function tasksList(kitot) {
    const box = document.getElementById('ez-tasks');
    const list = D.tasks.slice().reverse();
    const subs = kod => new Set(D.results.filter(r => same(r.kod, kod)).map(r => String(r.u).toLowerCase())).size;
    box.innerHTML = `
      <section class="panel ez-tlist">
        <div class="st-top"><h2>📝 המשימות שלי <small class="muted">(${list.length})</small></h2>
          <button class="btn gold" id="tl-new">➕ משימה חדשה</button></div>
        <p class="muted small">אפשר לשנות כל משימה: את השם, למי, ${siteOnly() ? 'ואת התאריך' : 'התאריך, ולהוסיף, למחוק או לתקן שאלות'}. משימה סגורה לא מופיעה אצל התלמידים, אבל התוצאות שלה נשמרות.</p>
        <div id="tl-msg"></div>
        ${list.length ? list.map(t => `
          <div class="ez-trow${t.active ? '' : ' off'}">
            <div class="ez-trow-main"><b>${t.tool ? '🎮 ' : ''}${esc(t.shem)}</b>${t.active ? '' : ' <span class="tag">סגורה</span>'}
              <div class="small muted">${esc(t.lemi || 'כולם')} · ${t.tool ? 'משימה בתוכנה' + (t.qcount ? ` + ${t.qcount} שאלות` : '') : t.qcount + ' שאלות'}${t.levels ? ' · 📶 שלוש רמות' : ''}${t.nekudot !== '' && t.nekudot != null ? ` · ${t.nekudot} נק'` : ''}${t.kochavim !== '' && t.kochavim != null ? ` · ${t.kochavim}★` : ''}${t.ad ? ' · עד ' + esc(heb(t.ad)) : ''} · ${subs(t.kod)} תלמידים הגישו${shared(t.kod) ? ` · <a href="${esc(shared(t.kod))}" target="_blank" rel="noopener">🌐 משותפת באתר</a>` : ''}</div>
              ${t.tool ? `<div class="small">${toolLinks(t.tool)}</div>` : ''}</div>
            <span class="ez-trow-btns">
              <button class="btn sm" data-tedit="${esc(t.kod)}">✏️ עריכה</button>
              <button class="btn ghost sm" data-tcopy="${esc(t.kod)}" title="משימה חדשה עם אותן שאלות, למשל לכיתה אחרת">📄 שכפול</button>
              ${siteOnly() && !t.qcount ? '' : `<button class="btn ghost sm" data-tprint="${esc(t.kod)}" title="הדפסה כדף עבודה">🖨️ הדפסה</button>`}
              ${D.ezor ? '' : `<button class="btn ghost sm" data-tshare="${esc(t.kod)}" title="שיתוף המשימה לכל האתר, כדף עבודה">🌐 ${shared(t.kod) ? 'עדכון באתר' : 'שיתוף באתר'}</button>`}
              <button class="btn ghost sm" data-tact="${esc(t.kod)}" data-on="${t.active ? '' : '1'}">${t.active ? '🔒 סגירה' : '🔓 פתיחה'}</button>
              <button class="btn ghost sm" data-tdel="${esc(t.kod)}" aria-label="מחיקה" title="מחיקה">🗑️</button>
            </span>
          </div>`).join('') : '<p class="muted">אין עדיין משימות.</p>'}
      </section>`;
    const msg = t => { box.querySelector('#tl-msg').innerHTML = errBox(t); };
    box.querySelector('#tl-new').onclick = () => { if (B && B.edit) B = null; tab = 'new'; table(); };
    box.querySelectorAll('[data-tedit]').forEach(b => b.onclick = async () => {
      b.disabled = true; b.textContent = 'פותח...';
      try {
        const r = await api('taskGet', { pw, kod: b.dataset.tedit });
        B = taskToB(r.task, r.questions, kitot);
        tab = 'new'; table(); window.scrollTo(0, 0);
      } catch (err) { b.disabled = false; b.textContent = '✏️ עריכה'; msg(err.message); }
    });
    const getTask = async (b, label) => {
      b.disabled = true; const old = b.textContent; b.textContent = label || 'פותח...';
      try { return await api('taskGet', { pw, kod: b.dataset.tcopy || b.dataset.tprint || b.dataset.tshare }); }
      catch (err) { msg(err.message); return null; }
      finally { b.disabled = false; b.textContent = old; }
    };
    box.querySelectorAll('[data-tcopy]').forEach(b => b.onclick = async () => {
      const r = await getTask(b); if (!r) return;
      B = taskToB(r.task, r.questions, kitot);
      delete B.edit; B.mekor = r.task.kod; B.shem = r.task.shem + ' (העתק)'; B.lemi = []; B.lemiText = ''; B.ad = '';
      tab = 'new'; table(); window.scrollTo(0, 0);
      siteToast('זה העתק של המשימה. בחרו למי לשלוח אותו, ולחצו "שמירה ושליחה"');
    });
    box.querySelectorAll('[data-tprint]').forEach(b => b.onclick = async () => {
      const r = await getTask(b); if (!r) return;
      printPanel(r.task, r.questions);
    });
    box.querySelectorAll('[data-tshare]').forEach(b => b.onclick = async () => {
      const r = await getTask(b); if (!r) return;
      sharePanel(r.task, r.questions, kitot);
    });
    box.querySelectorAll('[data-tact]').forEach(b => b.onclick = async () => {
      b.disabled = true;
      try { await api('taskSet', { pw, kod: b.dataset.tact, active: !!b.dataset.on }); const t = D.tasks.find(x => x.kod === b.dataset.tact); if (t) t.active = !!b.dataset.on; tasksList(kitot); siteToast(b.dataset.on ? 'המשימה פתוחה שוב לתלמידים' : 'המשימה נסגרה'); }
      catch (err) { b.disabled = false; msg(err.message); }
    });
    box.querySelectorAll('[data-tdel]').forEach(b => b.onclick = async () => {
      const t = D.tasks.find(x => x.kod === b.dataset.tdel);
      if (!await E.confirmBox(`למחוק את המשימה "${t.shem}" ואת השאלות שלה? התוצאות שהתלמידים כבר הגישו נשארות בגיליון. (אפשר גם רק לסגור אותה)`, 'כן, למחוק', 'ביטול')) return;
      b.disabled = true;
      try { await api('taskSet', { pw, kod: t.kod, remove: true }); siteToast('המשימה נמחקה'); tab = 'tasks'; load(); }
      catch (err) { b.disabled = false; msg(err.message); }
    });
  }

  // קישורים לשלבים של משימה בתוכנה (אפשר כמה, עם רווח ביניהם)
  function toolLinks(tool) {
    const tools = window.EZ_TOOLS || [];
    return String(tool || '').split(/\s+/).filter(Boolean).map(u => u.replace(/^https?:\/\/otzar-hamelamed\.github\.io/i, '')).map(u => {
      const t = tools.find(x => x.url === u) || tools.find(x => x.url === u.split('?')[0]);
      const name = /[?&]cheder=1(&|$)/.test(u) ? '🗝️ חדר בריחה' : t ? t.title : u.length > 50 ? u.slice(0, 50) + '…' : u;
      return `<a href="${esc(u)}" target="_blank" rel="noopener">🎮 ${esc(name)} ↗</a>`;
    }).join(' · ');
  }
  // משימות ששותפו באתר (נבנה מהאתר)
  const shared = kod => (window.EZ_MESIMOT || {})[String(kod).toLowerCase().replace(/[^a-z0-9\-]/g, '')] || '';

  /* ---------- 🖨️ הדפסת משימה כדף עבודה ---------- */
  function printPanel(t, qs) {
    const p = panel(`<h3>🖨️ הדפסת "${esc(t.shem)}"</h3>
      <div class="ez-form">
        <label class="ez-check"><input type="checkbox" id="pr-ans"> להוסיף בסוף דף תשובות (למורה)</label>
        ${qs.some(q => q.lvl) ? `<label>רמה<select id="pr-lvl" class="ez-in"><option value="0">כל השאלות</option><option value="1">🟢 קל</option><option value="2">🟡 רגיל</option><option value="3">🔵 מתקדם</option></select></label>` : ''}
      </div>
      <p class="ez-actions"><button class="btn gold" id="pr-go">🖨️ הדפסה</button></p>`);
    p.querySelector('#pr-go').onclick = () => {
      const L = +((p.querySelector('#pr-lvl') || {}).value || 0);
      E.printHtml(worksheetHtml(t, qs.filter(q => !L || !q.lvl || q.lvl === L), p.querySelector('#pr-ans').checked));
    };
  }
  function worksheetHtml(t, qs, withAns) {
    const LET = 'אבגדהוזחטי';
    const mix = (a, seed) => { const o = a.slice(); let h = seed.length * 7; for (let k = o.length - 1; k > 0; k--) { h = (h * 31 + seed.charCodeAt(k % seed.length)) % 9973; const j = h % (k + 1); [o[k], o[j]] = [o[j], o[k]]; } return o; };
    const body = qs.map((q, i) => {
      let a = '';
      if (q.kind === 'פתוחה') a = '<div class="ws-lines"><i></i><i></i><i></i></div>';
      else if (q.kind === 'התאמה') {
        const pr = pairsIn(q.right), right = mix(pr.map(x => x[1]), q.q);
        a = `<table class="ws-match"><tr><td>${pr.map((x, k) => `<div>${k + 1}. ${esc(x[0])}</div>`).join('')}</td><td>${right.map((x, k) => `<div>___ ${LET[k]}. ${esc(x)}</div>`).join('')}</td></tr></table>`;
      } else if (q.kind === 'סדר') {
        a = `<div class="ws-order">${mix(q.right.split(/\s*\|\s*/).filter(Boolean), q.q).map(x => `<div><span class="ws-box"></span> ${esc(x)}</div>`).join('')}</div>`;
      } else if ((q.wrong || []).length) {
        a = `<div class="ws-opts">${mix([q.right].concat(q.wrong), q.q).map((x, k) => `<span>${LET[k]}. ${esc(x)}</span>`).join('')}</div>`;
      } else a = '<div class="ws-lines"><i></i></div>';
      return `<li><b>${esc(q.q)}</b>${a}</li>`;
    }).join('');
    const ans = withAns ? `<div class="ws-page"><h2>תשובות: ${esc(t.shem)}</h2><ol>${qs.map(q => `<li>${esc(q.q)}: <b>${esc(q.kind === 'התאמה' || q.kind === 'סדר' ? q.right.replace(/\s*\|\s*/g, ' · ') : q.right || '(שאלה פתוחה)')}</b></li>`).join('')}</ol></div>` : '';
    return `<div class="ez-ws"><div class="ws-head"><span class="ws-brand"><span class="logo-mark">א</span> אוצר למורה</span><span>שם: ____________ &nbsp; כיתה: ______ &nbsp; תאריך: ________</span></div>
      <h1>${esc(t.shem)}</h1>${t.hesber ? `<p>${esc(t.hesber)}</p>` : ''}<ol class="ws-qs">${body}</ol></div>${ans}`;
  }

  /* ---------- 🌐 שיתוף משימה לכל האתר ---------- */
  function sharePanel(t, qs, kitot) {
    const p = panel(`<h3>🌐 שיתוף "${esc(t.shem)}" באתר</h3>
      <p class="small">המשימה תופיע באתר כדף עבודה אינטראקטיבי: כל אחד יוכל לפתור אותה ולבדוק את עצמו, ומורים אחרים יוכלו לשלוח אותה לתלמידים שלהם. היא תופיע גם בספריית החומרים${t.tool ? ', וליד החומר שבמשימה' : ''}.</p>
      <p class="small due-late">שימו לב: באתר אפשר לראות את התשובות (זה דף תרגול). הנקודות ושמות התלמידים לא מתפרסמים.</p>
      <div class="ez-form">
        <label>שם באתר<input id="sh-title" class="ez-in" value="${esc(t.shem)}"></label>
        <label>נושא<input id="sh-nose" class="ez-in" list="sh-nosim" value="${esc(t.nose || '')}"><datalist id="sh-nosim">${(window.EZ_NOSIM || []).map(x => `<option value="${esc(x)}">`).join('')}</datalist></label>
        <label>הסבר קצר<input id="sh-takzir" class="ez-in" value="${esc(t.hesber || '')}"></label>
        <label>פרשה (לא חובה)<input id="sh-parasha" class="ez-in" placeholder="למשל: ויגש"></label>
        <label>מועד (לא חובה)<input id="sh-moed" class="ez-in" placeholder="למשל: חנוכה"></label>
        <div class="ez-lbl">לאילו כיתות<div class="chips" id="sh-kitot">${['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח'].map(k => `<button type="button" data-k="${k}" class="${kitot.includes(k) && String(t.lemi).includes(k) ? 'on' : ''}">${k}</button>`).join('')}</div></div>
      </div>
      <label class="ez-check"><input type="checkbox" id="sh-ok"> בדקתי שהשאלות והתשובות נכונות ומתאימות לכל הציבור</label>
      <p class="ez-actions"><button class="btn gold" id="sh-go">🌐 שיתוף באתר</button>${shared(t.kod) ? ' <button class="btn ghost" id="sh-rm">הסרה מהאתר</button>' : ''}</p>
      <div id="sh-msg"></div>`);
    p.querySelectorAll('#sh-kitot button').forEach(b => b.onclick = () => b.classList.toggle('on'));
    const m = (h) => { p.querySelector('#sh-msg').innerHTML = h; };
    p.querySelector('#sh-go').onclick = async e => {
      if (!p.querySelector('#sh-ok').checked) return m(errBox('צריך לסמן שבדקת את התוכן'));
      const b = e.target; b.disabled = true; b.textContent = 'משתף...';
      const v = id => p.querySelector(id).value.trim(), many = s => s.split(/[,،]/).map(x => x.trim()).filter(Boolean);
      try {
        const r = await api('shareTask', { pw, kod: t.kod, ishur: true, meta: { title: v('#sh-title'), nose: v('#sh-nose'), takzir: v('#sh-takzir'), parasha: many(v('#sh-parasha')), moed: many(v('#sh-moed')),
          kitot: [...p.querySelectorAll('#sh-kitot .on')].map(x => x.dataset.k) } });
        b.textContent = '✓ שותף';
        m(`<p class="due-ok">✓ המשימה נשלחה לאתר. בעוד דקה או שתיים היא תופיע ב: <a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(location.origin + r.url)}</a></p>`);
        E.confetti(40);
      } catch (err) { b.disabled = false; b.textContent = '🌐 שיתוף באתר'; m(errBox(err.message)); }
    };
    const rm = p.querySelector('#sh-rm');
    if (rm) rm.onclick = async () => {
      if (!await E.confirmBox('להסיר את המשימה מהאתר? אצל התלמידים שלך היא נשארת.', 'כן, להסיר', 'ביטול')) return;
      rm.disabled = true;
      try { await api('unshareTask', { pw, kod: t.kod }); m('<p class="due-ok">✓ הוסרה. בעוד דקה או שתיים היא תיעלם מהאתר.</p>'); }
      catch (err) { rm.disabled = false; m(errBox(err.message)); }
    };
  }

  // משימה מהגיליון → מה שהעורך צריך
  function taskToB(t, qs, kitot) {
    const parts = String(t.lemi || '').split(/[,،;\n]+/).map(x => x.trim()).filter(Boolean);
    const lemi = parts.filter(p => p === 'כולם' || kitot.includes(p)), other = parts.filter(p => !lemi.includes(p));
    return {
      edit: t.kod, origShem: t.shem, shem: t.shem, hesber: t.hesber || '', lemi, lemiText: other.join(', '), ad: t.ad || '', nose: t.nose || '',
      steps: String(t.tool || '').split(/\s+/).filter(Boolean), manual: t.manual !== false,
      nekudot: t.nekudot == null ? '' : String(t.nekudot), kochavim: t.kochavim == null ? '' : String(t.kochavim),
      qs: qs.map(sheetToQ)
    };
  }
  // שאלה מהגיליון → שאלה בעורך
  function sheetToQ(q) {
    const x = { q: q.q, ans: [], ok: -1, stage: q.stage || '', lvl: q.lvl || 0 };
    if (q.kind === 'פתוחה') { setType(x, 'open'); x.model = q.right; }
    else if (q.kind === 'התאמה') { setType(x, 'match'); x.pairs = pairsIn(q.right); }
    else if (q.kind === 'סדר') { setType(x, 'order'); x.items = q.right.split(/\s*\|\s*/).filter(Boolean); }
    else { x.ans = [q.right].concat(q.wrong || []); x.ok = 0; }
    return x;
  }
  // שאלה מדף משימה משותף באתר → שאלה בעורך
  function sharedToQ(o) {
    const x = { q: o.q || '', ans: [], ok: -1, stage: '', lvl: o.r || 0 };
    if (o.t === 'open') { setType(x, 'open'); x.model = o.a || ''; }
    else if (o.t === 'match') { setType(x, 'match'); x.pairs = (o.pairs || []).map(p => [p[0], p[1]]); }
    else if (o.t === 'order') { setType(x, 'order'); x.items = (o.items || []).slice(); }
    else { const a = [].concat(o.a || []); x.ans = [a[0] || ''].concat(o.w || []); x.ok = 0; }
    return x;
  }

  /* ---------- 📚 בנק השאלות: שאלות מכל המשימות ---------- */
  let BANK = null;
  async function bankPanel(el, add) {
    if (el.innerHTML) { el.innerHTML = ''; return; }
    el.innerHTML = '<div class="panel empty">טוען את בנק השאלות...</div>';
    try { if (!BANK) BANK = (await api('bank', { pw })).tasks; }
    catch (err) { el.innerHTML = errBox(err.message); return; }
    let nose = '', q = '', pick = new Set();
    const noses = [...new Set(BANK.map(t => t.nose).filter(Boolean))].sort();
    const draw = () => {
      const w = q.trim().split(/\s+/).filter(Boolean);
      const list = BANK.filter(t => !nose || t.nose === nose).map(t => ({ t, qs: t.questions.map((x, k) => ({ x, k })).filter(({ x }) => !w.length || w.every(y => (x.q + ' ' + x.right + ' ' + t.shem).includes(y))) })).filter(g => g.qs.length);
      const n = list.reduce((a, g) => a + g.qs.length, 0);
      el.querySelector('.bk-list').innerHTML = list.length ? list.slice(0, 40).map(g => `<details class="bk-task"${w.length || list.length < 4 ? ' open' : ''}><summary><b>${esc(g.t.shem)}</b>${g.t.nose ? ` <span class="tag">${esc(g.t.nose)}</span>` : ''} <small class="muted">(${g.qs.length})</small></summary>
        ${g.qs.map(({ x, k }) => { const id = g.t.kod + '#' + k; return `<label class="bk-q"><input type="checkbox" data-bk="${esc(id)}" ${pick.has(id) ? 'checked' : ''}><span>${esc(x.q)}${x.kind ? ` <small class="muted">(${esc(x.kind)})</small>` : ''}${x.lvl ? ` <small>${['', '🟢', '🟡', '🔵'][x.lvl]}</small>` : ''}<small class="muted"> · ${esc(String(x.right).slice(0, 60))}</small></span></label>`; }).join('')}</details>`).join('')
        + (list.length > 40 ? '<p class="small muted">יש עוד. כדאי לחפש מילה או לבחור נושא.</p>' : '') : '<p class="muted">לא נמצאו שאלות.</p>';
      el.querySelector('.bk-n').textContent = n + ' שאלות';
      el.querySelectorAll('[data-bk]').forEach(c => c.onchange = () => { if (c.checked) pick.add(c.dataset.bk); else pick.delete(c.dataset.bk); el.querySelector('.bk-add').textContent = `הוספת ${pick.size} השאלות שסימנתי`; el.querySelector('.bk-add').disabled = !pick.size; });
    };
    el.innerHTML = `<section class="ez-bank"><h3>📚 בנק השאלות <small class="muted bk-n"></small></h3>
      <p class="small muted">כל השאלות מכל המשימות שלך. מסמנים ומוסיפים למשימה הזאת.</p>
      <div class="ez-form"><label>נושא<select class="ez-in bk-nose"><option value="">כל הנושאים</option>${noses.map(x => `<option>${esc(x)}</option>`).join('')}</select></label>
        <label>חיפוש<input class="ez-in bk-q" type="search" placeholder="מילה מהשאלה"></label></div>
      <div class="bk-list"></div>
      <p class="ez-actions"><button class="btn gold bk-add" disabled>הוספת 0 השאלות שסימנתי</button> <button class="btn ghost bk-close">סגירה</button></p></section>`;
    el.querySelector('.bk-nose').onchange = e => { nose = e.target.value; draw(); };
    el.querySelector('.bk-q').oninput = e => { q = e.target.value; draw(); };
    el.querySelector('.bk-close').onclick = () => { el.innerHTML = ''; };
    el.querySelector('.bk-add').onclick = () => {
      const got = [];
      BANK.forEach(t => t.questions.forEach((x, k) => { if (pick.has(t.kod + '#' + k)) got.push(sheetToQ(x)); }));
      el.innerHTML = '';
      if (got.length) add(got);
    };
    draw();
  }

  function copyText(t) {
    const done = () => siteToast('ההנחיה הועתקה. הדביקו אותה בבינה המלאכותית, ומתחתיה את דף העבודה.');
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done, () => prompt('העתיקו:', t));
    else prompt('העתיקו:', t);
  }

  function panel(html) {
    const p = document.getElementById('ez-panel');
    p.innerHTML = `<div class="panel ez-panel"><button class="btn ghost sm ez-close" aria-label="סגירה">✕ סגירה</button>${html}</div>`;
    p.querySelector('.ez-close').onclick = () => { p.innerHTML = ''; };
    p.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return p;
  }

  // סימון תשובה פתוחה. prev: 'pending', true או false (מה היה קודם)
  async function markAnswer(id, n, ok, prev) {
    await api('mark', { pw, id, n, ok });
    D.pending = (D.pending || []).filter(p => !(p.id === id && p.n === n));
    const r = D.results.find(x => x.id === id);
    if (r) {
      if (prev === 'pending') r.of++;
      r.correct += (ok ? 1 : 0) - (prev === true ? 1 : 0);
    }
  }

  function student(u, kod) {
    const s = D.students.find(x => x.u === u), t = D.tasks.find(x => x.kod === kod);
    const a = attempts(u, kod);
    const label = (r, i) => r.type === 'תוכנה'
      ? `פעם ${i + 1}: ${esc(r.note || 'הושלם')} · ${time(r.sec)} · ${esc(date(r.date))}`
      : `${r.type === 'תיקון טעויות' ? 'תיקון' : 'פעם ' + (i + 1)}: ${r.correct}/${r.of} · ${time(r.sec)} · ${esc(date(r.date))}`;
    const p = panel(`
      <h3>${esc(s.name)} · ${esc(t.shem)}</h3>
      ${t.tool ? `<p class="small">${toolLinks(t.tool)}</p>` : ''}
      <div class="chips ez-att">${a.map((r, i) => `<button data-id="${esc(r.id)}" data-tool="${r.type === 'תוכנה' ? 1 : ''}" class="${i === a.length - 1 ? 'on' : ''}">${label(r, i)}${r.stars ? ' ' + '★'.repeat(Math.min(r.stars, 9)) : ''}</button>`).join('')}</div>
      <div id="ez-pirut" class="ez-details"></div>`);
    const show = async (id, tool) => {
      p.querySelectorAll('.ez-att button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
      const box = document.getElementById('ez-pirut');
      if (tool) {
        const r = a.find(x => x.id === id);
        const auto = /^זוהה סיום/.test(r.note || '');
        const gates = auto && r.note.includes(':') ? r.note.split(':').slice(1).join(':').trim() : '';
        box.innerHTML = `<p>${auto ? '✓ האתר זיהה שהתלמיד סיים.' + (gates ? ' סיים: <b>' + esc(gates) + '</b>.' : '') : r.note === 'עבר לשאלות' ? 'התלמיד עבר לשאלות הביקורת.' : '✋ התלמיד לחץ "סיימתי" בעצמו (האתר לא זיהה סיום).'} זמן בתוכנה: ${time(r.sec)}.</p>`;
        return;
      }
      box.innerHTML = '<p class="muted">טוען...</p>';
      try {
        const r = await api('pirut', { pw, id });
        box.innerHTML = r.details.map((d, k) => `
          <div class="ez-d ${d.pending ? 'wait' : d.ok ? 'ok' : 'no'}">
            <span class="ez-mark">${d.pending ? '✍️' : d.ok ? '✓' : '✗'}</span>
            <div><b>${d.n}. ${esc(d.q)}</b>
              <div class="ez-mine">ענה: ${esc(d.a || '(בלי תשובה)')} <span class="muted small">· ${time(d.sec)}</span></div>
              ${d.open ? `${d.right ? `<div class="muted small">התשובה לדוגמה: ${esc(d.right)}</div>` : ''}
                <div class="ez-pbtns">${d.pending ? '<small class="muted">שאלה פתוחה, עוד לא בדקת:</small>' : ''}
                  <button class="btn sm ${d.ok && !d.pending ? 'ez-yes' : 'ghost'}" data-pk="${k}" data-ok="1">✓ נכון</button>
                  <button class="btn sm ${!d.ok && !d.pending ? 'ez-no-on' : 'ghost'}" data-pk="${k}" data-ok="">✗ לא נכון</button></div>`
                : d.ok ? '' : `<div class="ez-right">נכון: ${esc(d.right)}</div>`}
            </div>
          </div>`).join('') || '<p class="muted">אין פירוט.</p>';
        box.querySelectorAll('[data-pk]').forEach(b => b.onclick = async () => {
          const d = r.details[+b.dataset.pk], ok = !!b.dataset.ok;
          if (!d.pending && d.ok === ok) return;
          box.querySelectorAll('[data-pk]').forEach(x => x.disabled = true);
          try { await markAnswer(id, d.n, ok, d.pending ? 'pending' : d.ok); show(id); }
          catch (err) { box.querySelectorAll('[data-pk]').forEach(x => x.disabled = false); siteToast(err.message); }
        });
      } catch (err) { box.innerHTML = errBox(err.message); }
    };
    p.querySelectorAll('.ez-att button').forEach(b => b.onclick = () => show(b.dataset.id, b.dataset.tool));
    if (a.length) show(a[a.length - 1].id, a[a.length - 1].type === 'תוכנה');
  }

  function taskStats(kod) {
    const t = D.tasks.find(x => x.kod === kod);
    if (t.tool && !t.qcount) {
      // במשימה של כמה שלבים הקישורים שמורים עם רווח ביניהם: כל שלב מקבל קישור משלו
      const tl = window.EZ_TOOLS || [];
      const nameOf = u => /[?&]cheder=1(&|$)/.test(u) ? '🗝️ חדר בריחה מהיוצר' : (tl.find(x => x.url === u) || tl.find(x => x.url === u.split('?')[0]) || {}).title || (u.length > 70 ? u.slice(0, 70) + '…' : u);
      const urls = String(t.tool).split(/\s+/).filter(Boolean).map(u => u.replace(/^https?:\/\/otzar-hamelamed\.github\.io/i, ''));
      const go = u => `<a class="btn sm" href="${esc(u)}" target="_blank" rel="noopener" title="פותח את התוכנה בחלון חדש, כמו שהתלמיד רואה אותה">▶️ ${esc(nameOf(u))}</a>`;
      panel(`<h3>🎮 ${esc(t.shem)}</h3><p>${urls.length > 1 ? 'משימה בתוכנה, ' + urls.length + ' שלבים:' : 'משימה בתוכנה:'}</p>
        <${urls.length > 1 ? 'ol' : 'div'} class="ez-steps-open">${urls.map(u => urls.length > 1 ? `<li>${go(u)}</li>` : go(u)).join('')}</${urls.length > 1 ? 'ol' : 'div'}>
        <p class="muted small">בחדרי הבריחה, במשחק הארמית, בהיכל המשנה ובהיכל הגמרא האתר מזהה לבד כשהתלמיד מסיים. ${t.manual ? 'אפשר גם ללחוץ "סיימתי": זה נותן רק 10 נקודות ובלי כוכבים, וסיום שהאתר זיהה נותן 30 נקודות וכוכבים.' : 'במשימה הזאת אי אפשר ללחוץ "סיימתי".'} כדי לבדוק שבאמת למד, אפשר להוסיף שאלות ביקורת עם אותו קוד משימה.</p>`);
      return;
    }
    const key = Object.keys(D.qstats).find(k => same(k, kod));
    const qs = key ? D.qstats[key] : [];
    panel(`
      <h3>${esc(t.shem)}: באילו שאלות טעו?</h3>
      ${t.tool ? `<p class="small">לפני השאלות: ${toolLinks(t.tool)}</p>` : ''}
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
