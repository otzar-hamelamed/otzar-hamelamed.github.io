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
        let main, cls;
        if (t.tool) {
          const tr = a.filter(r => r.type === 'תוכנה'), qr = a.filter(r => r.type === 'שאלות');
          const auto = tr.some(r => /^זוהה סיום/.test(r.note || ''));
          const lq = qr[qr.length - 1];
          main = `<b>${tr.length ? (auto ? '✓' : '✋') : ''}${lq ? ` ${lq.correct}/${lq.of}` : t.qcount ? ' <span class="due-late">?</span>' : ''}</b>`;
          cls = lq ? grade(lq.correct, lq.of) : auto ? 'g-good' : 'g-mid';
        } else {
          main = `<b>${last.correct}/${last.of}</b>`;
          cls = grade(last.correct, last.of);
        }
        return `<td><button class="ez-cell ${cls}" data-u="${esc(s.u)}" data-kod="${esc(t.kod)}">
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
      <div class="tabs ez-tabs"><button data-tab="table" class="${tab === 'table' ? 'on' : ''}">טבלה</button><button data-tab="charts" class="${tab === 'charts' ? 'on' : ''}">📊 גרפים</button><button data-tab="new" class="${tab === 'new' ? 'on' : ''}">➕ משימה חדשה</button><button data-tab="nihul" class="${tab === 'nihul' ? 'on' : ''}">🛠️ ניהול האתר</button></div>
      ${tab === 'nihul' ? '<div id="ez-nihul"></div>' : tab === 'new' ? '<div id="ez-builder"></div>' : tab === 'charts' ? charts(studs, kitot) : `
      ${remind.length ? `<div class="ez-remind"><b>⏰ עוד לא הגישו:</b>${remind.map(x => `<div>${esc(x.t.shem)} <span class="ez-due ${x.d.cls}">${esc(x.d.left < 0 ? 'באיחור' : x.d.left === 0 ? 'להגשה היום' : x.d.left === 1 ? 'להגשה מחר' : 'עד ' + heb(x.t.ad))}</span>: ${x.missing.map(s => esc(s.name)).join(', ')}</div>`).join('')}</div>` : ''}
      ${!studs.length ? '<div class="panel empty">אין עדיין תלמידים בגיליון.</div>'
        : !tasks.length ? '<div class="panel empty">אין עדיין משימות לתלמידים האלה.</div>'
        : `<p class="muted small">🎮 במשימה בתוכנה: ✓ = האתר זיהה שסיים, ✋ = לחץ "סיימתי" בעצמו, ומספר = שאלות הביקורת (? = עוד לא ענה). בכל משבצת: כמה נכון מתוך כמה, וכמה זמן לקח (בפעם האחרונה). ×2 = פתר פעמיים. "תיקן" = תרגל את הטעויות. לחיצה על משבצת מראה את כל התשובות. לחיצה על שם משימה מראה באילו שאלות טעו.</p>
        <div class="ez-table-wrap"><table class="ez-table">
          <thead><tr><th>תלמיד</th><th>דרגה</th>${head}<th>סיים</th></tr></thead>
          <tbody>${body}</tbody>
        </table></div>`}`}
      <div id="ez-panel"></div>`);
    document.getElementById('ez-out').onclick = logout;
    document.getElementById('ez-refresh').onclick = () => load();
    document.getElementById('ez-tools-btn').onclick = toolsPanel;
    root.querySelectorAll('.ez-kitot button').forEach(b => b.onclick = () => { kita = b.dataset.k; table(); });
    root.querySelectorAll('.ez-tabs button').forEach(b => b.onclick = () => { tab = b.dataset.tab; table(); });
    if (tab === 'new') builder(kitot);
    if (tab === 'nihul' && window.EzNihul) window.EzNihul(document.getElementById('ez-nihul'), pw);
    root.querySelectorAll('[data-focus]').forEach(b => b.onclick = () => {
      focusU = b.dataset.focus; table();
      const el = document.getElementById('ez-focus'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    root.querySelectorAll('.ez-cell').forEach(b => b.onclick = () => student(b.dataset.u, b.dataset.kod));
    root.querySelectorAll('.ez-th').forEach(b => b.onclick = () => taskStats(b.dataset.task));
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
  const AI_PROMPT = `להלן דף עבודה. סדר אותו כשאלות ותשובות בפורמט הבא בדיוק, בלי שום טקסט נוסף לפני או אחרי:

שלב: שם השלב (לא חובה, רק אם יש כמה חלקים)
ש: השאלה
✓: התשובה הנכונה
✗: תשובה שגויה
✗: תשובה שגויה
✗: תשובה שגויה

כללים:
- השתמש רק בשאלות ובתשובות שמופיעות בדף. אל תוסיף תוכן משלך.
- עד 3 תשובות שגויות לכל שאלה. אם בדף אין תשובות לבחירה, כתוב רק ✓ (התלמיד יכתוב את התשובה בעצמו).
- שורה ריקה בין שאלה לשאלה.

הדף:
`;

  // הופך טקסט מודבק לרשימת שאלות. מבין: הפורמט שלמעלה, שאלות ממוספרות עם אפשרויות (הנכונה מסומנת ב-*), או טבלה מהגיליון/אקסל
  function parseQuestions(text) {
    const out = [];
    let stage = '', q = null;
    const push = () => { if (q && q.q) out.push(q); q = null; };
    const newQ = t => { push(); q = { q: t.trim(), right: '', wrong: [], stage }; };
    const opt = t => {
      if (!q) return;
      let v = t.trim(), ok = false;
      if (/^\*|\*$|\(נכון\)|✓|✔/.test(v)) { ok = true; v = v.replace(/^\*+|\*+$|\(נכון\)|[✓✔]/g, '').trim(); }
      if (!v) return;
      if (ok && !q.right) q.right = v; else if (q.wrong.length < 3) q.wrong.push(v);
    };
    const lines = String(text || '').replace(/\r/g, '').split('\n');
    if (lines.some(l => l.includes('\t'))) {
      lines.forEach(l => {
        const c = l.split('\t').map(x => x.trim());
        if (!c[0] || !c[1] || /^שאלה$/.test(c[0])) return;
        out.push({ q: c[0], right: c[1], wrong: c.slice(2, 5).filter(Boolean), stage: c[5] || '' });
      });
      return out;
    }
    lines.forEach(raw => {
      const l = raw.trim();
      if (!l) return;
      let m;
      if ((m = /^(?:שלב|חלק)\s*[:：-]\s*(.+)$/.exec(l)) || (m = /^#+\s*(.+)$/.exec(l))) { push(); stage = m[1].trim(); return; }
      if ((m = /^(?:ש|שאלה)\s*[:：]\s*(.+)$/.exec(l))) return newQ(m[1]);
      if ((m = /^(?:✓|✔|נכון|תשובה|תשובה נכונה)\s*[:：]\s*(.+)$/.exec(l))) { if (q) q.right = m[1].trim(); return; }
      if ((m = /^(?:✗|✘|x|X|לא נכון|שגוי|שגויה)\s*[:：]\s*(.+)$/.exec(l))) { if (q && q.wrong.length < 3) q.wrong.push(m[1].trim()); return; }
      if ((m = /^\d+\s*[.)]\s*(.+)$/.exec(l))) return newQ(m[1]);
      if ((m = /^(?:[א-ד]|[a-dA-D])\s*[.)]\s*(.+)$/.exec(l)) || (m = /^[-•*·]\s*(.+)$/.exec(l))) {
        if (/^\*/.test(l)) return opt('*' + m[1]);
        return opt(m[1]);
      }
      if (/[?？]$/.test(l)) return newQ(l);
      if (q && !q.right && !q.wrong.length) q.q += ' ' + l;   // המשך של השאלה
      else newQ(l);
    });
    push();
    // שאלה עם אפשרויות בלי סימון: הראשונה היא הנכונה? לא מנחשים - משאירים ריק כדי שהמורה יסמן
    return out;
  }

  function builder(kitot) {
    if (!B) B = { shem: '', hesber: '', lemi: [], lemiText: '', ad: '', nose: '', steps: [], manual: true, qs: [], paste: '' };
    const titleOf = u => (tools.find(t => t.url === u) || { title: u }).title;
    const topics = [...new Set(D.tasks.map(t => t.nose).filter(Boolean))];
    const tools = window.EZ_TOOLS || [];
    const box = document.getElementById('ez-builder');
    const qCard = (q, i) => `
      <div class="ez-bq${q.q && q.right ? '' : ' bad'}" data-i="${i}">
        <div class="ez-bq-top"><b>שאלה ${i + 1}</b>
          <label class="small">שלב <input data-f="stage" value="${esc(q.stage)}" placeholder="לא חובה" class="ez-in sm"></label>
          <button class="btn ghost sm" data-del="${i}" aria-label="מחיקת שאלה">✕</button></div>
        <input data-f="q" value="${esc(q.q)}" placeholder="השאלה" class="ez-in">
        <div class="ez-bq-ans">
          <input data-f="right" value="${esc(q.right)}" placeholder="✓ התשובה הנכונה" class="ez-in right">
          ${[0, 1, 2].map(k => `<input data-f="w${k}" value="${esc(q.wrong[k] || '')}" placeholder="✗ תשובה שגויה (לא חובה)" class="ez-in">`).join('')}
        </div>
        ${q.q && !q.right ? '<small class="due-late">חסרה תשובה נכונה</small>' : ''}
      </div>`;
    box.innerHTML = `
      <section class="panel ez-build">
        <h3>1. פרטי המשימה</h3>
        <div class="ez-form">
          <label>שם המשימה<input id="b-shem" class="ez-in" value="${esc(B.shem)}" placeholder="למשל: חזרה על פרק א'"></label>
          <label>הסבר לתלמיד (לא חובה)<input id="b-hesber" class="ez-in" value="${esc(B.hesber)}"></label>
          <div class="ez-lbl">למי?
            <div class="chips">${kitot.map(k => `<button type="button" data-kita="${esc(k)}" class="${B.lemi.includes(k) ? 'on' : ''}">כיתה ${esc(k)}</button>`).join('')}
              <button type="button" data-kita="כולם" class="${B.lemi.includes('כולם') || !B.lemi.length && !B.lemiText ? 'on' : ''}">כולם</button></div>
            <input id="b-lemitext" class="ez-in" value="${esc(B.lemiText)}" placeholder="או שמות משתמש של תלמידים, עם פסיק ביניהם">
          </div>
          <label>תאריך הגשה (לא חובה)<input id="b-ad" type="date" class="ez-in" value="${esc(B.ad)}"></label>
          <label>נושא (לא חובה)<input id="b-nose" class="ez-in" list="b-nosim" value="${esc(B.nose)}" placeholder="למשל: משנה"><datalist id="b-nosim">${topics.map(t => `<option value="${esc(t)}">`).join('')}</datalist></label>
          <div class="ez-lbl">שלבים לפני השאלות: מצגות, חומרים ותוכנות מהאתר (לא חובה)
            ${B.steps.length ? `<ol class="ez-steps">${B.steps.map((u, k) => `<li><span>${esc(titleOf(u))}</span>
              <button type="button" class="btn ghost sm" data-up="${k}" ${k ? '' : 'disabled'} aria-label="למעלה">↑</button>
              <button type="button" class="btn ghost sm" data-rm="${k}" aria-label="הסרה">✕</button></li>`).join('')}</ol>` : ''}
            <span class="ez-step-add"><select id="b-tool" class="ez-in"><option value="">בחרו מצגת, חומר או תוכנה...</option>
              <optgroup label="תוכנות">${tools.filter(t => !/^\/sifriya\//.test(t.url)).map(t => `<option value="${esc(t.url)}">${esc(t.title)}</option>`).join('')}</optgroup>
              <optgroup label="ספריית החומרים">${tools.filter(t => /^\/sifriya\//.test(t.url)).map(t => `<option value="${esc(t.url)}">${esc(t.title)}${t.sug ? ' (' + esc(t.sug) + ')' : ''}</option>`).join('')}</optgroup>
            </select><button type="button" class="btn ghost" id="b-step-add">+ הוספת שלב</button></span>
          </div>
          ${B.steps.length ? `<label class="ez-check"><input type="checkbox" id="b-manual" ${B.manual ? 'checked' : ''}> מותר לתלמיד ללחוץ "סיימתי" בתוכנות (בלי זה, רק סיום שהאתר זיהה. בצפייה במצגת תמיד לוחצים "צפיתי")</label>` : ''}
        </div>
      </section>
      <section class="panel ez-build">
        <h3>2. השאלות${B.steps.length ? ' (שאלות ביקורת אחרי השלבים, לא חובה)' : ''}</h3>
        <p class="muted small">מדביקים כאן דף עבודה או רשימת שאלות, ולוחצים "סידור השאלות". הסימן * ליד תשובה = התשובה הנכונה. אפשר גם להדביק טבלה מהגיליון: שאלה, תשובה נכונה, ושגויות.</p>
        <textarea id="b-paste" class="ez-in" rows="7" placeholder="1. כמה זה 3 + 4?&#10;א. 6&#10;ב. 7 *&#10;ג. 8">${esc(B.paste)}</textarea>
        <p class="ez-actions"><button class="btn gold" id="b-parse">סידור השאלות ←</button>
          <button class="btn ghost" id="b-ai">העתקת הנחיה לבינה מלאכותית</button></p>
        <details class="small muted"><summary>איך משתמשים בבינה מלאכותית?</summary>
          לוחצים "העתקת הנחיה", פותחים תוכנת בינה מלאכותית, מדביקים את ההנחיה ומתחתיה את דף העבודה. מעתיקים את מה שהיא כותבת, מדביקים בתיבה למעלה, ולוחצים "סידור השאלות". תמיד עוברים על השאלות לפני השמירה.</details>
        <div id="b-qs">${B.qs.map(qCard).join('')}</div>
        <p class="ez-actions"><button class="btn ghost sm" id="b-add">+ שאלה</button></p>
      </section>
      <section class="panel ez-build">
        <h3>3. שמירה</h3>
        <p>${B.steps.length ? (B.steps.length === 1 ? 'שלב אחד' : B.steps.length + ' שלבים') + ' + ' : ''}${B.qs.length === 1 ? 'שאלה אחת' : B.qs.length + ' שאלות'}. אחרי השמירה המשימה מופיעה מיד אצל התלמידים.</p>
        <div id="b-msg"></div>
        <p class="ez-actions"><button class="btn gold" id="b-save">שמירת המשימה ✓</button> <button class="btn ghost" id="b-clear">ניקוי</button></p>
      </section>`;
    const $b = id => document.getElementById(id);
    const sync = () => {
      B.shem = $b('b-shem').value; B.hesber = $b('b-hesber').value; B.lemiText = $b('b-lemitext').value;
      B.ad = $b('b-ad').value; B.nose = $b('b-nose').value; B.paste = $b('b-paste').value;
      if ($b('b-manual')) B.manual = $b('b-manual').checked;
      box.querySelectorAll('.ez-bq').forEach(el => {
        const q = B.qs[+el.dataset.i], f = n => el.querySelector(`[data-f="${n}"]`).value.trim();
        q.q = f('q'); q.right = f('right'); q.stage = f('stage'); q.wrong = [f('w0'), f('w1'), f('w2')].filter(Boolean);
      });
    };
    box.querySelectorAll('[data-kita]').forEach(b => b.onclick = () => {
      sync();
      const k = b.dataset.kita;
      if (k === 'כולם') B.lemi = ['כולם'];
      else { B.lemi = B.lemi.filter(x => x !== 'כולם'); B.lemi = B.lemi.includes(k) ? B.lemi.filter(x => x !== k) : B.lemi.concat(k); }
      builder(kitot);
    });
    $b('b-step-add').onclick = () => { sync(); const v = $b('b-tool').value; if (v) { B.steps.push(v); builder(kitot); } };
    box.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { sync(); const k = +b.dataset.up; [B.steps[k - 1], B.steps[k]] = [B.steps[k], B.steps[k - 1]]; builder(kitot); });
    box.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { sync(); B.steps.splice(+b.dataset.rm, 1); builder(kitot); });
    $b('b-parse').onclick = () => {
      sync();
      const got = parseQuestions(B.paste);
      if (!got.length) { $b('b-msg').innerHTML = ''; siteToast('לא מצאתי שאלות בטקסט'); return; }
      B.qs = B.qs.filter(q => q.q).concat(got); B.paste = '';
      builder(kitot);
      siteToast(`נוספו ${got.length} שאלות`);
    };
    $b('b-ai').onclick = () => copyText(AI_PROMPT);
    $b('b-add').onclick = () => { sync(); B.qs.push({ q: '', right: '', wrong: [], stage: '' }); builder(kitot); };
    box.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { sync(); B.qs.splice(+b.dataset.del, 1); builder(kitot); });
    $b('b-clear').onclick = async () => { if (await E.confirmBox('לנקות את כל המשימה?', 'כן, לנקות', 'ביטול')) { B = null; builder(kitot); } };
    $b('b-save').onclick = async () => {
      sync();
      const qs = B.qs.filter(q => q.q || q.right);
      const msg = t => { $b('b-msg').innerHTML = '<p class="ez-err">' + esc(t) + '</p>'; };
      if (!B.shem.trim()) return msg('חסר שם למשימה');
      if (!B.steps.length && !qs.length) return msg('אין שאלות או שלבים במשימה');
      if (qs.some(q => !q.q || !q.right)) return msg('יש שאלה בלי תשובה נכונה (מסומנת באדום)');
      const lemi = B.lemi.filter(x => x !== 'כולם').concat(B.lemiText.split(/[,،]/).map(x => x.trim()).filter(Boolean)).join(', ') || 'כולם';
      const btn = $b('b-save'); btn.disabled = true; btn.textContent = 'שומר...';
      try {
        const r = await api('addTask', { pw, task: { shem: B.shem, hesber: B.hesber, lemi, ad: B.ad, nose: B.nose, tool: B.steps, manual: B.manual }, questions: qs });
        B = null;
        E.confetti(50);
        siteToast('המשימה נשמרה! ' + (r.count ? r.count + ' שאלות' : ''));
        tab = 'table';
        load();
      } catch (err) { btn.disabled = false; btn.textContent = 'שמירת המשימה ✓'; msg(err.message); }
    };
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
        const auto = /^זוהה סיום/.test(r.note || '');
        const gates = auto && r.note.includes(':') ? r.note.split(':').slice(1).join(':').trim() : '';
        box.innerHTML = `<p>${auto ? '✓ האתר זיהה שהתלמיד סיים.' + (gates ? ' סיים: <b>' + esc(gates) + '</b>.' : '') : r.note === 'עבר לשאלות' ? 'התלמיד עבר לשאלות הביקורת.' : '✋ התלמיד לחץ "סיימתי" בעצמו (האתר לא זיהה סיום).'} זמן בתוכנה: ${time(r.sec)}.</p>`;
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
    if (t.tool && !t.qcount) {
      panel(`<h3>🎮 ${esc(t.shem)}</h3><p>משימה בתוכנה: <a href="${esc(t.tool)}" target="_blank" rel="noopener">${esc(t.tool)}</a></p>
        <p class="muted small">בחדרי הבריחה, במשחק הארמית, בהיכל המשנה ובהיכל הגמרא האתר מזהה לבד כשהתלמיד מסיים. ${t.manual ? 'אפשר גם ללחוץ "סיימתי".' : 'במשימה הזאת אי אפשר ללחוץ "סיימתי".'} כדי לבדוק שבאמת למד, אפשר להוסיף שאלות ביקורת עם אותו קוד משימה.</p>`);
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
