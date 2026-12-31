// אזור תלמיד: כניסה, התקדמות ודרגות, רשימת משימות, פתרון בשלבים, תיקון טעויות ומשימות בתוכנות האתר.
(function () {
  const E = window.Ezor;
  const { root, API, esc, api, time, due, level, LEVELS, grade, starsHtml, store } = E;
  if (!root || !API) return;
  const KEY = 'otzar_talmid';
  const KELIM = window.EZ_KELIM || {};   // /kelim/x/ → /kelim/files/x.html
  let me = store.get(KEY);      // {u, p}
  let data = null;              // מה שחזר מהכניסה
  let run = null;               // משימה פתוחה
  // ?mesima=קוד: המורה פתח משימה אחת במחשבי הכיתה. נכנסים ישר אליה, ורק היא מופיעה
  const ONLY = (new URLSearchParams(location.search).get('mesima') || '').trim().toLowerCase();
  let onlyWent = false;
  root.classList.add('ez-kid');
  // הדמות המלווה (אם הקובץ נטען)
  const D = window.Dmut || { say() {}, mood() {}, hide() {}, show() {} };
  const K = window.Kol || { pop() {}, go() {}, stars() {}, win() {}, fanfare() {}, soft() {} };
  const T2 = window.EzT2 || null;   // חמשת הראשונים, מבצעים, שאלת היום, אתגר חזרה, ספירת העומר, שאלה לרב
  const N = window.EzNek || null;    // "הנקודות שלי": מאיפה באה כל נקודה, על מה מקבלים, ובירור
  const ctx = () => ({ data, me, list, view, reload: load, say: (t, m, ms) => D.say(t, m, ms), K });
  const taskOf = kod => (data && data.tasks || []).find(t => t.kod === kod) || {};
  // כמה שווה n נקודות במשימה הזאת (כשהמורה קבע ערך אחר, או בזמן מבצע)
  const worth = (n, kod) => Math.round(n * (taskOf(kod).fp || 1));
  document.body.classList.add('ez-kid-page');
  // רקע צבעוני עם צורות שמרחפות לאט
  (function sky() {
    const el = document.createElement('div');
    el.className = 'ez-sky';
    el.setAttribute('aria-hidden', 'true');
    const cols = ['#ffd36b', '#8cc8ff', '#ffb38a', '#a8e6b8', '#c9b5ff', '#ffe08a'], marks = ['✦', '★', '●', '◆', '✿'];
    let h = '';
    for (let k = 0; k < 22; k++) {
      const big = k < 6, c = cols[k % cols.length];
      h += big
        ? `<i class="ez-blob" style="left:${(k * 17 + 5) % 95}%;top:${(k * 29 + 8) % 90}%;width:${180 + k * 30}px;height:${180 + k * 30}px;background:${c};animation-duration:${14 + k * 2}s"></i>`
        : `<i class="ez-bit" style="left:${(k * 37 + 3) % 97}%;top:${(k * 53 + 11) % 94}%;color:${c};font-size:${14 + (k * 7) % 22}px;animation-duration:${8 + (k * 3) % 9}s;animation-delay:-${k % 7}s">${marks[k % marks.length]}</i>`;
    }
    el.innerHTML = h;
    document.body.prepend(el);
  })();
  const pick = a => a[Math.floor(Math.random() * a.length)];
  // ההדרכה של שלוימי (גם מהתפריט של ❓)
  window.EZ_TOUR = () => {
    if (!data) return D.say('קודם נכנסים עם שם המשתמש והסיסמה, ואז אראה לך הכל!', 'wave', 6000);
    if (run || !document.getElementById('ez-tour-btn')) list();
    setTimeout(tour, 300);
  };

  // מה אפשר לבקש משלוימי בתפריט ❓ (לא באמצע משימה, כדי שהיא לא תאבד)
  // data.ezor: 0 = האזור הראשי, 2 = אזור של מורה אחר, 1 = אזור כזה שהתלמיד לא כותב בו למורה (ולכן גם שלוימי לא מציע את זה)
  const SHLOMI = window.EZ_SHLOMI || [];
  const shlomiFor = () => { window.EZ_SHLOMI = data.ezor !== 1 ? SHLOMI : SHLOMI.map(x => Object.assign({}, x, { tshuva: String(x.tshuva || '').replace(/מבקשים מהרב לבדוק, וכותבים לו מה קרה\. התשובה תגיע לכאן\./, 'שואלים את הרב בכיתה.').replace(/מבקשים מהרב לבדוק/g, 'שואלים את הרב בכיתה') })); };
  window.EZ_SHLOMI_ACTIONS = () => !data || !me || (run && !run.sent) ? [] : [
    N && { nose: 'נקודות', text: '🪙 הנקודות שלי', fn: () => N.page(ctx()) },
    N && data.ezor !== 1 && { nose: 'נקודות', text: '✉️ לבקש מהרב לבדוק נקודות', fn: () => N.ask(ctx()) },
    T2 && data.ezor !== 1 && { ask: true, text: '✉️ לשאול את הרב', fn: () => { T2.bind(ctx()); T2.ask(); } }
  ].filter(Boolean);

  const view = html => { stopTool(); D.show(); root.innerHTML = html; window.scrollTo(0, 0); };
  const loading = t => view('<div class="panel empty ez-loading">' + esc(t || 'רגע...') + '</div>');
  const errBox = msg => '<p class="ez-err" role="alert">' + esc(msg) + '</p>';

  window.addEventListener('beforeunload', e => { if (run && !run.sent && run.started) { e.preventDefault(); e.returnValue = ''; } });

  // למי שאין לו שם משתמש: מצגת היכרות ובקשת הרשמה
  const NEWCOMER = `<aside class="ez-newcomer"><b>אין לכם שם משתמש, ורוצים לדעת מה זה?</b>
        <span class="ez-actions"><a class="btn" href="/talmid/hekerut/">🎬 מה יש באזור התלמיד?</a><a class="btn ghost" href="/talmid/hekerut/#harshama">✋ בקשת הרשמה</a></span></aside>`;

  /* ---------- ברוכים הבאים ---------- */
  function welcome() {
    view(`
      <div class="panel ez-welcome">
        <div class="ez-wel-stars" aria-hidden="true">✦ ★ ✦</div>
        <h2>ברוכים הבאים<br>לכיתה הווירטואלית שלנו!</h2>
        <div class="ez-wel-dm dm-wave" aria-hidden="true">${(window.Dmut && window.Dmut.svgCopy && window.Dmut.svgCopy()) || ''}</div>
        <p class="ez-wel-hi">שלום! אני <b>שלוימי</b>, ואני אהיה איתך כל הדרך.</p>
        <p>כאן פותרים משימות מהמורה, אוספים נקודות וכוכבים, ועולים מדרגה לדרגה.</p>
        <button class="btn gold ez-wel-go" id="ez-wel-go">נכנסים ←</button>
      </div>
      ${NEWCOMER}`);
    D.hide();
    document.getElementById('ez-wel-go').onclick = () => {
      try { sessionStorage.setItem('ezor_welcome', '1'); } catch (e) {}
      K.hello();
      loginForm();
    };
  }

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
      </form>
      ${NEWCOMER}`);
    const f = document.getElementById('ez-login');
    f.u.focus();
    D.say(msg ? 'לא נורא, בודקים ומנסים שוב' : 'שלום! כותבים שם משתמש וסיסמה, ומתחילים ללמוד', msg ? 'comfort' : 'wave', 6000);
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = f.querySelector('button');
      btn.disabled = true; btn.textContent = 'נכנס...';
      try {
        const cred = { u: f.u.value.trim(), p: f.p.value.trim() };
        data = await api('login', cred);
        E.setRank(data.rank);
        enter(cred);
        K.hello();
        list();
      } catch (err) { loginForm(err.message); }
    });
  }

  // t = האישור של המכשיר הזה (מגיע מהשרת בכל כניסה)
  function enter(c) {
    me = { u: c.u, p: c.p, t: data.t || c.t }; store.set(KEY, me); shlomiFor();
    if (ONLY) data.tasks = (data.tasks || []).filter(t => String(t.kod).toLowerCase() === ONLY);
  }

  function logout(msg) { me = null; data = null; store.del(KEY); loginForm(typeof msg === 'string' ? msg : ''); }

  async function load() {
    loading('טוען את המשימות...');
    try { data = await api('login', me); enter(me); E.setRank(data.rank); list(); }
    catch (err) { if (/סיסמה/.test(err.message)) logout(err.message); else showError(err.message, load); }
  }

  function showError(msg, retry) {
    view(`<div class="panel">${errBox(msg)}<p class="ez-actions"><button class="btn" id="ez-retry">לנסות שוב</button> <button class="btn ghost" id="ez-home">חזרה למשימות</button></p></div>`);
    document.getElementById('ez-retry').onclick = retry || load;
    document.getElementById('ez-home').onclick = load;
  }

  /* ---------- כרטיס התקדמות ---------- */
  function progressCard(pr) {
    const lv = level(pr.points), got = E.badgesOf(pr);
    return `
      <div class="panel ez-prog">
        <div class="ez-lv-icon">${lv.icon}</div>
        <div class="ez-prog-main">
          <div class="ez-prog-top"><b>${esc(data.name)}</b><span class="ez-lv-name">דרגה: ${esc(lv.name)}</span></div>
          <div class="ez-prog-nums">
            <span><b id="ez-points">${pr.points}</b> נקודות</span>
            <span><b>${pr.stars}</b> <span class="ez-star on">★</span></span>
            <span><b>${pr.done}</b> משימות הושלמו</span>
          </div>
          <div class="ez-progress big"><span id="ez-lvbar" style="width:${lv.pct}%"></span></div>
          <div class="small muted">${lv.next ? `עוד ${lv.next.min - pr.points} נקודות לדרגת ${esc(lv.next.name)} ${lv.next.icon}` : 'הגעת לדרגה הגבוהה ביותר!'}</div>
        </div>
        <span class="ez-prog-btns">${N ? '<button class="btn gold sm" id="ez-nek-btn">🪙 הנקודות שלי</button>' : ''}<button class="btn ghost sm" id="ez-ladder-btn">כל הדרגות${E.BADGES.length ? ' וההצטיינויות' : ''}</button>${lv.i > 0 ? '<button class="btn ghost sm" id="ez-cert-btn">🖨️ תעודת הצטיינות</button>' : ''}</span>
        ${got.length ? `<div class="ez-badges">${got.map(b => `<span class="ez-badge" title="${esc(b.name)}">${esc(b.icon)} ${esc(b.name)}</span>`).join('')}</div>` : ''}
        <div id="ez-ladder" class="ez-ladder" hidden>${LEVELS.map(([min, name, icon], k) =>
          `<div class="${k <= lv.i ? 'on' : ''}${k === lv.i ? ' cur' : ''}"><span>${k <= lv.i ? esc(icon) : '🔒'}</span><b>${esc(name)}</b><small>${min} נק'</small></div>`).join('')}
          ${E.BADGES.length ? `<h3 class="ez-ladder-h">הצטיינויות</h3>${E.BADGES.map(b => { const have = E.badgeHave(b, pr), on = have >= b.n;
            return `<div class="${on ? 'on' : ''}"><span>${on ? esc(b.icon) : '🔒'}</span><b>${esc(b.name)}</b><small>${esc(b.kind)}: ${Math.min(have, b.n)} מתוך ${b.n}</small></div>`; }).join('')}` : ''}</div>
      </div>`;
  }

  /* ---------- רשימת משימות ---------- */
  function list() {
    run = null;
    if (ONLY && !onlyWent) { onlyWent = true; if (data.tasks[0] && !data.tasks[0].attempts) return start(data.tasks[0].kod); }
    const tasks = data.tasks.slice().sort((a, b) => (a.ad || '9999') < (b.ad || '9999') ? -1 : (a.ad || '9999') > (b.ad || '9999') ? 1 : 0);
    const todo = tasks.filter(t => !t.attempts), done = tasks.filter(t => t.attempts);
    const urgent = todo.filter(t => t.ad && due(t.ad, data.today).left <= 1);
    const card = t => {
      const d = due(t.ad, data.today, !!t.attempts);
      return `
      <div class="ez-task${t.attempts ? ' done' : ''}${d && !t.attempts && d.left < 0 ? ' late' : ''}">
        <span class="ez-ticon" aria-hidden="true">${t.attempts ? '✅' : t.tool ? '🎮' : '📝'}</span>
        <div class="ez-task-main">
          <h3>${esc(t.shem)}${T2 ? T2.tag(t) : ''}</h3>
          ${t.hesber ? `<p>${esc(t.hesber)}</p>` : ''}
          <span class="muted small">${t.tool ? 'משימה בתוכנה מהאתר' + (t.count ? ` + ${t.count} שאלות ביקורת` : '') : t.count + ' שאלות'}</span>
          ${d ? ` <span class="ez-due ${d.cls}">${esc(d.text)}</span>` : ''}
          ${t.max ? `<div class="ez-pts">${!t.attempts ? `אפשר להרוויח עד <b>${t.max}</b> נקודות${t.maxStars ? ` ועד ${t.maxStars} ★` : ''}`
            : t.got >= t.max ? `<b>${t.got}</b> מתוך ${t.max} נקודות · קיבלת את כל הנקודות ✓`
            : `<b>${t.got}</b> מתוך ${t.max} נקודות · <span class="ez-more-pts">אפשר להרוויח עוד ${t.max - t.got}</span>${N ? ` <button class="nk-link" data-why="${esc(t.kod)}">למה לא קיבלתי הכל?</button>` : ''}`}</div>` : ''}
          ${t.last ? `<div class="ez-score">${t.stars ? `<span class="ez-stars">★</span>${t.stars} · ` : ''}${t.tool ? (t.toolDone ? '✓ התוכנה הושלמה' : '') + (t.lastQ ? ` · <span class="${grade(t.lastQ.correct, t.lastQ.of)}">ביקורת: ${t.lastQ.correct} מתוך ${t.lastQ.of}</span>` : t.count && t.toolDone ? ' · <b class="due-late">נשארו שאלות ביקורת</b>' : '') : (t.last.of ? `<span class="${grade(t.last.correct, t.last.of)}">${t.last.correct} מתוך ${t.last.of}</span>` : '✍️ נשלח למורה')} · ${time(t.last.sec)}${t.attempts > 1 ? ` · ${t.attempts} פעמים` : ''}</div>` : ''}
        </div>
        <span class="ez-task-btns">
          ${t.tool && t.count && t.toolDone && !t.lastQ ? `<button class="btn gold" data-kod="${esc(t.kod)}" data-part="questions">לשאלות הביקורת ←</button>` : ''}
          <button class="btn ${t.attempts && !(t.max && t.got < t.max) ? 'ghost' : 'gold'}" data-kod="${esc(t.kod)}">${!t.attempts ? 'התחלה ←' : t.max && t.got < t.max ? 'לנסות שוב מההתחלה ולשפר' : t.tool ? 'לשחק שוב' : 'לפתור שוב'}</button>
        </span>
      </div>`;
    };
    view(`
      <div class="ez-bar">
        <div>שלום, <b>${esc(data.name)}</b>${data.kita ? ` <span class="tag">כיתה ${esc(data.kita)}</span>` : ''}</div>
        <span class="ez-actions" style="margin:0"><button class="btn ghost sm" id="ez-tour-btn">🧭 הדרכה</button> <button class="btn ghost sm" id="ez-out">יציאה</button></span>
      </div>
      ${progressCard(data.progress)}
      ${msgsHtml()}
      ${T2 ? T2.top(data) : ''}
      ${goalsHtml()}
      ${T2 ? T2.mid(data) : ''}
      ${urgent.length ? `<div class="ez-remind" role="status">⏰ תזכורת: ${urgent.length === 1 ? 'יש משימה אחת' : `יש ${urgent.length} משימות`} שצריך להגיש ${urgent.some(t => due(t.ad, data.today).left < 0) ? '(חלק באיחור!)' : 'בקרוב'}: ${urgent.map(t => esc(t.shem)).join(', ')}</div>` : ''}
      <h2 class="section-title">משימות לביצוע</h2>
      ${todo.length ? todo.map(card).join('') : `<div class="panel empty">${ONLY && !tasks.length ? 'המשימה שהמורה פתח עכשיו לא מיועדת לשם המשתמש הזה. אפשר לקרוא למורה.' : 'אין משימות חדשות. כל הכבוד!'}</div>`}
      ${done.length ? '<h2 class="section-title">משימות שסיימתי</h2>' + done.map(card).join('') : ''}
      ${(data.files || []).length ? `<h2 class="section-title">📁 קבצים מהמורה</h2><div class="ez-files">${data.files.map(f =>
        `<button class="ez-file" data-file="${esc(f.id)}"><span class="ez-ficon">${fileIcon(f.mime, f.name)}</span><span>${esc(f.name)}</span></button>`).join('')}</div>` : ''}
      ${T2 ? T2.end(data) : ''}
      ${data.ezor === 1 ? '' : `<p class="ez-actions">${data.ezor ? '' : '<button class="btn ghost" id="ez-send-btn">📤 שליחת קובץ למורה</button>'}${T2 ? ' <button class="btn ghost" id="ez-ask-btn">✉️ שאלה פרטית לרב</button>' : ''}</p>`}`);
    const h = new Date().getHours(), first = String(data.name || '').split(' ')[0];
    const hello = (h < 12 ? 'בוקר טוב' : h < 17 ? 'צהריים טובים' : 'ערב טוב') + ', ' + first + '!';
    const fresh = newMsgs(), reached = newGoals(), replies = T2 ? T2.newReplies(data) : [];
    document.getElementById('ez-tour-btn').onclick = tour;
    // פעם ראשונה של התלמיד הזה: שלוימי מסביר הכל
    if (!tourSeen()) { setTimeout(tour, 900); return afterList(); }
    if (fresh.length) {
      setTimeout(() => K.ding(), 700);
      D.say(hello + ' יש ' + (fresh.length === 1 ? 'הודעה חדשה' : fresh.length + ' הודעות חדשות') + ' מהרב! 📜', 'cheer', 7000);
    } else if (replies.length) {
      setTimeout(() => K.ding(), 700);
      D.say(hello + ' הרב ענה על השאלה שלך! ✉️ (למטה בדף)', 'cheer', 7000);
    } else if (reached.length) {
      E.confetti(120); setTimeout(() => K.fanfare(), 500);
      D.say('הידד! הכיתה הגיעה ליעד! 🎉', 'cheer', 7000);
    } else D.say(hello + ' ' + (urgent.length ? 'יש משימה שצריך להגיש בקרוב. בוא נתחיל בה!'
      : todo.length ? (todo.length === 1 ? 'מחכה לך משימה חדשה.' : `מחכות לך ${todo.length} משימות חדשות.`) + ' בהצלחה!'
      : done.length ? 'סיימת את כל המשימות. אלוף!' : 'עוד אין משימות. בקרוב יגיעו.'), todo.length ? 'wave' : 'cheer', 6500);
    afterList();
  }
  function afterList() {
    const cb = document.getElementById('ez-cert-btn');
    if (cb) cb.onclick = () => E.cert(data.name, level(data.progress.points), data.kita);
    document.getElementById('ez-out').onclick = logout;
    document.getElementById('ez-ladder-btn').onclick = () => { const l = document.getElementById('ez-ladder'); l.hidden = !l.hidden; };
    const nb = document.getElementById('ez-nek-btn');
    if (nb) nb.onclick = () => N.page(ctx());
    root.querySelectorAll('[data-why]').forEach(b => b.onclick = () => N.page(ctx(), 'mine', b.dataset.why));
    root.querySelectorAll('[data-kod]').forEach(b => b.onclick = () => start(b.dataset.kod, undefined, b.dataset.part));
    root.querySelectorAll('[data-file]').forEach(b => b.onclick = () => openFile(data.files.find(f => f.id === b.dataset.file)));
    const sb = document.getElementById('ez-send-btn');
    if (sb) sb.onclick = () => window.EzSend && window.EzSend(root, me, list);
    if (T2) T2.bind(ctx());
  }

  /* ---------- הדרכה: שלוימי מסביר כל דבר בדף ---------- */
  const TOUR_KEY = () => 'ezor_tour_' + (me && me.u || '');
  function tourSeen() { try { return !!localStorage.getItem(TOUR_KEY()); } catch (e) { return true; } }
  function tour() {
    try { localStorage.setItem(TOUR_KEY(), '1'); } catch (e) {}
    const first = String(data.name || '').split(' ')[0];
    const steps = [
      [null, 'שלום ' + first + '!', 'אני שלוימי. בוא אראה לך איך עובדים באזור התלמיד. לוחצים "הבא" כדי להמשיך.'],
      ['.ez-prog', 'הכרטיס שלך', 'כאן רואים את הדרגה שלך, כמה נקודות וכוכבים אספת, וכמה משימות סיימת.'],
      ['#ez-lvbar', 'הפס של הדרגה', 'הפס מתמלא כשאוספים נקודות. כשהוא מתמלא עד הסוף, עולים לדרגה הבאה!'],
      ['.ez-prog-nums', 'איך צוברים נקודות?', 'על כל תשובה נכונה 10 נקודות, ועל כל כוכב עוד 5. על סיום משימה בתוכנה, כשהאתר מזהה לבד שהגעת עד מסך הסיום, 30 נקודות וגם כוכבים. לחיצה על "סיימתי" בעצמך נותנת 10 נקודות. לפעמים המורה קובע כמה נקודות וכוכבים יש במשימה, וזה כתוב בה. בכל משימה נספרת הפעם הכי טובה שלך, אז תמיד אפשר לנסות שוב ולשפר.'],
      ['#ez-nek-btn', 'הנקודות שלי', 'כאן רואים מאיפה באה כל נקודה, על מה מקבלים וכמה. נדמה לך שלא קיבלת מה שמגיע לך? לוחצים כאן, ואז "חסר לי משהו?".' + (data.ezor === 1 ? '' : ' אפשר גם לבקש מהרב לבדוק.')],
      ['#ez-ladder-btn', 'כל הדרגות', 'כאן רואים את כל הדרגות' + (E.BADGES.length ? ' וההצטיינויות' : '') + ', ומה צריך כדי להגיע לכל אחת.'],
      ['#ez-cert-btn', 'תעודת הצטיינות', 'כאן מדפיסים תעודת הצטיינות על הדרגה שלך.'],
      ['.ez-msgs', 'הודעה מהרב', 'כאן מופיעות הודעות מהרב. כשיש הודעה חדשה, אני מודיע לך.'],
      ['.ez-goal', 'היעד של הכיתה', 'כל הכיתה אוספת נקודות יחד. כל נקודה שלך מקרבת את כולם לפרס!'],
      ['.ez-miv', 'מבצע!', 'בזמן מבצע מקבלים יותר נקודות. משימה שיש בה מבצע מסומנת ב-🔥.'],
      ['.ez-top', 'חמשת הראשונים', 'כאן רואים את חמשת התלמידים עם הכי הרבה נקודות. אולי בפעם הבאה גם אתה כאן?'],
      ['.ez-yom', 'שאלת היום', 'בכל יום יש שאלה חדשה. מחפשים את התשובה בספרים, ויש שני ניסיונות. אחרי ניסיון אחד מופיע רמז איפה לחפש. מי שעונה נכון על הרבה שאלות נהיה "חוקר התורה"!'],
      ['.ez-omer', 'ספירת העומר', 'בימי ספירת העומר מסמנים כאן כל יום שספרת, ומקבלים נקודות.'],
      ['.ez-chaz', 'אתגר חזרה', 'שאלות שטעית בהן חוזרות אחרי יום, אחרי שבוע ואחרי חודש. זה רשות, וכל תשובה נכונה נותנת נקודות.'],
      ['.ez-task', 'משימה', 'זו משימה מהמורה. כתוב מה צריך לעשות, עד מתי להגיש, וכמה נקודות אפשר להרוויח.'],
      ['.ez-task .ez-task-btns', 'נכנסים למשימה', 'לוחצים כאן כדי להתחיל. משימה שסיימת עוברת למטה, ל"משימות שסיימתי", ואפשר לפתור אותה שוב.'],
      [null, 'איך עובדים בתוך משימה?', 'לוחצים "יוצאים לדרך". בכל שאלה בוחרים תשובה, או כותבים אותה, ולוחצים "המשך". בסוף כל שלב רואים מה נכון ומקבלים עד 3 כוכבים. בסוף המשימה אפשר ללחוץ "לתרגל את מה שטעיתי".'],
      [null, 'משימה עם 🎮', 'במשימה כזאת משחקים או לומדים בתוכנה מהאתר. כשמסיימים, האתר מזהה לבד, ולפעמים יש אחר כך כמה שאלות קצרות.'],
      ['.ez-files', 'קבצים מהמורה', 'כאן פותחים קבצים שהמורה שלח לך.'],
      ['#ez-send-btn', 'שליחת קובץ', 'כאן שולחים קובץ למורה, למשל עבודה שהכנת.'],
      ['#ez-ask-btn', 'שאלה פרטית לרב', 'כאן שואלים את הרב שאלה. רק הרב רואה אותה, והתשובה מופיעה כאן.'],
      ['#ez-out', 'יציאה', 'כשמסיימים, לוחצים "יציאה". ככה אף אחד אחר לא ייכנס בשמך.'],
      ['.dm-sound', 'הקולות', 'כאן מכבים או מדליקים את הקולות.'],
      ['.dm-ask', 'שאלות לשלוימי', 'כאן שואלים אותי שאלות. גם את ההדרכה הזאת אפשר לבקש שוב מכאן, או בכפתור "🧭 הדרכה" למעלה.'],
      [null, 'זהו, מתחילים!', 'בהצלחה! אני כאן איתך כל הזמן.']
    ].filter(x => !x[0] || document.querySelector(x[0]));
    let i = 0;
    D.hide();
    const block = document.createElement('div'); block.className = 'ez-tour-block';
    const hole = document.createElement('div'); hole.className = 'ez-tour-hole none';
    const card = document.createElement('div'); card.className = 'ez-tour-card bottom'; card.setAttribute('role', 'dialog');
    document.body.append(block, hole, card);
    const end = () => { block.remove(); hole.remove(); card.remove(); window.removeEventListener('resize', place); D.show(); D.say('אם תצטרך, אני כאן. לוחצים על ❓', 'wave', 5000); };
    function place() {
      const sel = steps[i][0], el = sel && document.querySelector(sel);
      if (!el) { hole.className = 'ez-tour-hole none'; card.className = 'ez-tour-card bottom'; return; }
      const r = el.getBoundingClientRect(), pad = 6;
      hole.className = 'ez-tour-hole';
      Object.assign(hole.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + 2 * pad + 'px', height: r.height + 2 * pad + 'px' });
      card.className = 'ez-tour-card ' + (r.top + r.height / 2 > innerHeight / 2 ? 'top' : 'bottom');
    }
    function show() {
      const [sel, h, t] = steps[i], el = sel && document.querySelector(sel);
      // הכפתורים של שלוימי למטה: מראים אותו בזמן שמסבירים עליהם
      if (sel && sel.indexOf('.dm-') === 0) D.show(); else D.hide();
      card.innerHTML = `${(window.Dmut && window.Dmut.svgCopy) ? window.Dmut.svgCopy() : ''}<h3>${esc(h)}</h3><p>${esc(t)}</p>
        <div class="ez-tour-nav">${i ? '<button class="btn ghost sm" data-t="-1">→ הקודם</button>' : ''}
          <button class="btn gold" data-t="1">${i === steps.length - 1 ? 'סיום ✓' : 'הבא ←'}</button>
          ${i < steps.length - 1 ? '<button class="btn ghost sm" data-t="0">דילוג על ההדרכה</button>' : ''}
          <span class="n">${i + 1} / ${steps.length}</span></div>`;
      card.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
        const d = +b.dataset.t;
        if (!d || i + d >= steps.length) return end();
        i += d; show();
      });
      K.chirp && K.chirp();
      if (el && el.scrollIntoView && sel.indexOf('.dm-') !== 0) el.scrollIntoView({ block: 'center', behavior: 'instant' });
      place();
      card.querySelector('.btn.gold').focus();
    }
    window.addEventListener('resize', place);
    show();
  }

  /* ---------- הודעה מהרב ויעד כיתתי ---------- */
  // מה שהתלמיד כבר ראה נשמר בדפדפן, כדי שרק דבר חדש ישמיע צליל
  const seenKey = k => 'ezor_seen_' + k + '_' + (me && me.u || '');
  const seen = k => { try { return JSON.parse(localStorage.getItem(seenKey(k)) || '[]'); } catch (e) { return []; } };
  const markSeen = (k, ids) => { try { localStorage.setItem(seenKey(k), JSON.stringify(ids.slice(-50))); } catch (e) {} };
  function newMsgs() {
    const ids = (data.msgs || []).map(m => m.id), old = seen('msgs'), fresh = ids.filter(id => !old.includes(id));
    if (fresh.length) markSeen('msgs', old.concat(fresh));
    return fresh;
  }
  function newGoals() {
    const done = (data.goals || []).filter(g => g.got >= g.need).map(g => g.id), old = seen('goals'), fresh = done.filter(id => !old.includes(id));
    if (fresh.length) markSeen('goals', old.concat(fresh));
    return fresh;
  }
  function msgsHtml() {
    const list = data.msgs || [];
    if (!list.length) return '';
    const old = seen('msgs');
    return `<div class="ez-msgs">${list.map(m => `
      <div class="ez-msg${old.includes(m.id) ? '' : ' new'}">
        <div class="ez-msg-h">📜 הודעה מהרב${old.includes(m.id) ? '' : ' <span class="ez-msg-new">חדש!</span>'}<small>${esc(E.date(m.date))}</small></div>
        <div class="ez-msg-text">${esc(m.text).replace(/\n/g, '<br>')}</div>
      </div>`).join('')}</div>`;
  }
  function goalsHtml() {
    return (data.goals || []).map(g => {
      const pct = Math.min(100, Math.round(100 * g.got / g.need)), done = g.got >= g.need;
      return `<div class="ez-goal${done ? ' done' : ''}">
        <div class="ez-goal-h"><span class="ez-goal-icon">${done ? '🎉' : '🎯'}</span>
          <div><b>${done ? 'הגענו ליעד!' : 'יעד ' + (g.lemi === 'כולם' ? 'כיתתי' : 'כיתה ' + esc(g.lemi))}</b>
          <div>הפרס: <b>${esc(g.prize)}</b></div></div></div>
        <div class="ez-progress big"><span style="width:${pct}%"></span></div>
        <div class="small">${done ? 'כל הכבוד לכולם! עכשיו מחכים לפרס מהמורה 🎁' : `הכיתה אספה <b>${g.got}</b> מתוך <b>${g.need}</b> נקודות. כל נקודה שלך מקרבת את כולם לפרס!`}</div>
      </div>`;
    }).join('');
  }

  /* ---------- קבצים מהמורה ---------- */
  function fileIcon(mime, name) {
    const n = String(name || '').toLowerCase(), m = String(mime || '');
    return /pdf/.test(m) || /\.pdf$/.test(n) ? '📕' : /presentation|powerpoint/.test(m) || /\.pptx?$/.test(n) ? '📊'
      : /^image\//.test(m) ? '🖼️' : /^audio\//.test(m) ? '🎧' : /^video\//.test(m) ? '🎬' : /word|document/.test(m) ? '📄' : '📁';
  }
  async function openFile(f) {
    if (!f) return;
    loading('פותח את הקובץ...');
    let r;
    try { r = await api('fileGet', Object.assign({ id: f.id }, me)); }
    catch (err) { return showError(err.message, () => openFile(f)); }
    const bin = atob(r.data), buf = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) buf[k] = bin.charCodeAt(k);
    const url = URL.createObjectURL(new Blob([buf], { type: r.mime }));
    const m = r.mime, show = /pdf/.test(m) ? `<iframe class="ez-fview" src="${url}" title="${esc(r.name)}"></iframe>`
      : /^image\//.test(m) ? `<img class="ez-fimg" src="${url}" alt="${esc(r.name)}">`
      : /^audio\//.test(m) ? `<audio controls src="${url}"></audio>`
      : /^video\//.test(m) ? `<video controls class="ez-fview" src="${url}"></video>`
      : '<p class="muted">את הקובץ הזה פותחים אחרי ההורדה.</p>';
    view(`
      <div class="ez-bar"><b>${fileIcon(m, r.name)} ${esc(r.name)}</b>
        <span class="ez-actions" style="margin:0"><a class="btn ghost sm" href="${url}" download="${esc(r.name)}">הורדה</a> <button class="btn ghost sm" id="ez-back">חזרה</button></span></div>
      <div class="panel ez-fpanel">${show}</div>`);
    D.hide();
    document.getElementById('ez-back').onclick = () => { URL.revokeObjectURL(url); list(); };
  }

  /* ---------- פתיחת משימה ---------- */
  async function start(kod, only, part) {
    loading('פותח את המשימה...');
    try {
      const t = await api('task', Object.assign({ kod, only, part }, me));
      if (t.tool) return toolTask(t);
      run = {
        kod: t.kod, shem: t.shem, qs: t.questions, stages: t.stages, fix: t.fix, only, part,
        i: 0, answers: [], stageStars: [], t0: Date.now(), sent: false, started: true
      };
      run.stage = -1;
      next();
    } catch (err) { showError(err.message, () => start(kod, only, part)); }
  }

  // השאלה הבאה, או פתיחת שלב חדש
  function next() {
    const q = run.qs[run.i];
    if (q.stage !== run.stage) {
      run.stage = q.stage;
      if (run.stages.length > 1) return stageIntro();
    }
    question();
  }

  function stageMap() {
    if (run.stages.length < 2) return '';
    return `<div class="ez-stages">${run.stages.map((s, k) => `
      <div class="ez-stage${k < run.stage ? ' done' : k === run.stage ? ' cur' : ''}">
        <span class="ez-stage-dot">${k < run.stage ? '✓' : k + 1}</span>
        <small>${esc(s)}</small>
        ${k < run.stage ? starsHtml(run.stageStars[k] || 0, 3) : ''}
      </div>`).join('<span class="ez-stage-line"></span>')}</div>`;
  }

  function stageIntro() {
    const n = run.qs.filter(q => q.stage === run.stage).length;
    view(`
      ${stageMap()}
      <div class="panel ez-stage-intro">
        <div class="ez-stage-num">${run.stage + 1}</div>
        <h2>${esc(run.stages[run.stage])}</h2>
        <p class="muted">${n} שאלות · אפשר להרוויח עד 3 כוכבים</p>
        <button class="btn gold" id="ez-go">יוצאים לדרך ←</button>
      </div>`);
    D.say(run.stage === 0 ? 'יוצאים לדרך! אני איתך' : pick(['עוד שלב, ואנחנו ממשיכים!', 'יופי של התקדמות! ממשיכים', 'שלב חדש, כוחות חדשים!']), 'happy', 3500);
    document.getElementById('ez-go').onclick = () => { K.go(); question(); };
    document.getElementById('ez-go').focus();
  }

  function question() {
    const q = run.qs[run.i], n = run.qs.length;
    const inStage = run.qs.filter(x => x.stage === q.stage), k = inStage.indexOf(q);
    run.qStart = Date.now();
    D.mood('think', 1800);
    view(`
      ${stageMap()}
      <div class="ez-bar">
        <b>${esc(run.shem)}${run.fix ? ' · תיקון טעויות' : ''}</b>
        <span class="muted">${run.stages.length > 1 ? `שאלה ${k + 1} מתוך ${inStage.length} בשלב` : `שאלה ${run.i + 1} מתוך ${n}`}</span>
      </div>
      <div class="ez-progress"><span style="width:${Math.round(100 * run.i / n)}%"></span></div>
      <div class="panel ez-q">
        <h2>${esc(q.q)}</h2>
        ${q.type === 'open'
          ? `<form id="ez-free" class="ez-free ez-open"><textarea name="a" rows="5" maxlength="3000" required placeholder="כתבו כאן את התשובה"></textarea>
              <p class="ez-hint">✍️ את התשובה הזאת המורה יקרא ויבדוק</p><button class="btn gold">שליחה ←</button></form>`
          : q.type === 'match'
          ? `<p class="ez-hint">לוחצים על משהו בטור אחד, ואז על מה שמתאים לו בטור השני. לחיצה נוספת מבטלת.</p>
            <div class="ez-match"><div class="ez-mcol">${q.left.map((t, j) => `<button class="ez-mi" data-l="${j}">${esc(t)}</button>`).join('')}</div>
              <div class="ez-mcol">${q.right.map((t, j) => `<button class="ez-mi" data-r="${j}">${esc(t)}</button>`).join('')}</div></div>
            <p class="ez-qsend"><button class="btn gold" id="ez-send" disabled>המשך ←</button></p>`
          : q.type === 'order'
          ? `<p class="ez-hint">לוחצים על השורות לפי הסדר הנכון: קודם על הראשונה, אחר כך על השנייה, וכן הלאה. לחיצה נוספת מבטלת.</p>
            <div class="ez-order">${q.items.map((t, j) => `<button class="ez-oi" data-o="${j}">${esc(t)}</button>`).join('')}</div>
            <p class="ez-qsend"><button class="btn ghost" id="ez-reset">מההתחלה</button> <button class="btn gold" id="ez-send" disabled>המשך ←</button></p>`
          : q.options
          ? `<div class="ez-opts">${q.options.map((o, j) => `<button class="ez-opt" data-k="${j}">${esc(o)}</button>`).join('')}</div>`
          : `<form id="ez-free" class="ez-free"><input name="a" autocomplete="off" required placeholder="כתבו כאן את התשובה"><button class="btn gold">המשך ←</button></form>`}
      </div>`);
    if (q.type === 'match') return matchQ(q);
    if (q.type === 'order') return orderQ(q);
    if (q.options) {
      root.querySelectorAll('.ez-opt').forEach(b => b.onclick = () => {
        root.querySelectorAll('.ez-opt').forEach(x => x.disabled = true);
        b.classList.add('on');
        K.pop();
        setTimeout(() => answer(q.options[+b.dataset.k]), 300);
      });
    } else {
      const f = document.getElementById('ez-free');
      f.a.focus();
      f.addEventListener('submit', e => { e.preventDefault(); K.pop(); answer(f.a.value.trim()); });
    }
  }

  // התאמה: כל זוג מקבל צבע ומספר משלו
  function matchQ(q) {
    const pair = {};   // מספר בטור הראשון → מספר בטור השני
    let sel = null;
    const send = document.getElementById('ez-send');
    const ownerOf = r => Object.keys(pair).find(l => pair[l] === r);
    const paint = () => {
      root.querySelectorAll('.ez-mi').forEach(b => {
        const isL = b.dataset.l != null, j = +(isL ? b.dataset.l : b.dataset.r);
        const l = isL ? (pair[j] != null ? j : null) : ownerOf(j);
        b.className = 'ez-mi' + (l != null ? ' paired ez-p' + (l % 6) : '') + (sel && sel.l === isL && sel.j === j ? ' sel' : '');
        if (l != null) b.dataset.p = +l + 1; else delete b.dataset.p;
        b.setAttribute('aria-pressed', l != null || (sel && sel.l === isL && sel.j === j) ? 'true' : 'false');
      });
      send.disabled = Object.keys(pair).length < q.left.length;
    };
    root.querySelectorAll('.ez-mi').forEach(b => b.onclick = () => {
      const isL = b.dataset.l != null, j = +(isL ? b.dataset.l : b.dataset.r);
      const has = isL ? pair[j] != null : ownerOf(j) != null;
      if (sel && sel.l !== isL) {
        const l = isL ? j : sel.j, r = isL ? sel.j : j;
        const old = ownerOf(r); if (old != null) delete pair[old];
        pair[l] = r; sel = null; K.pop();
      } else if (has && !sel) {
        if (isL) delete pair[j]; else delete pair[ownerOf(j)];
      } else sel = sel && sel.l === isL && sel.j === j ? null : { l: isL, j };
      paint();
    });
    send.onclick = () => { K.pop(); answer(q.left.map((t, l) => t + ' = ' + q.right[pair[l]]).join(' | ')); };
    paint();
  }

  // סידור: לוחצים לפי הסדר, וכל שורה מקבלת את המספר שלה
  function orderQ(q) {
    let seq = [];
    const send = document.getElementById('ez-send');
    const paint = () => {
      root.querySelectorAll('.ez-oi').forEach(b => {
        const k = seq.indexOf(+b.dataset.o);
        b.classList.toggle('on', k >= 0);
        if (k >= 0) b.dataset.p = k + 1; else delete b.dataset.p;
        b.setAttribute('aria-pressed', k >= 0 ? 'true' : 'false');
      });
      send.disabled = seq.length < q.items.length;
    };
    root.querySelectorAll('.ez-oi').forEach(b => b.onclick = () => {
      const j = +b.dataset.o, k = seq.indexOf(j);
      if (k >= 0) seq = seq.slice(0, k); else { seq.push(j); K.pop(); }
      paint();
    });
    document.getElementById('ez-reset').onclick = () => { seq = []; paint(); };
    send.onclick = () => { K.pop(); answer(seq.map(j => q.items[j]).join(' | ')); };
    paint();
  }

  function answer(a) {
    const q = run.qs[run.i];
    run.answers.push({ i: q.i, a, sec: (Date.now() - run.qStart) / 1000 });
    run.i++;
    const nq = run.qs[run.i];
    if (!nq) return submit();
    if (nq.stage !== q.stage) return stageDone(q.stage);
    next();
  }

  // סוף שלב (לא האחרון): בדיקה וכוכבים
  async function stageDone(stage) {
    loading('בודק את השלב...');
    const idx = run.qs.filter(q => q.stage === stage).map(q => q.i);
    const ans = run.answers.filter(a => idx.includes(a.i));
    let r;
    try { r = await api('check', Object.assign({ kod: run.kod, answers: ans.map(a => ({ i: a.i, a: a.a })) }, me)); }
    catch (err) { return showError(err.message, () => stageDone(stage)); }
    const graded = r.results.filter(x => !x.pending);
    if (!graded.length) { run.stageStars[stage] = 0; return next(); }   // רק שאלות פתוחות: המורה יבדוק
    const right = graded.filter(x => x.ok).length, total = graded.length;
    const p = total ? right / total : 0;
    const stars = p === 1 ? 3 : p >= 0.7 ? 2 : p >= 0.4 ? 1 : 0;
    run.stageStars[stage] = stars;
    view(`
      <div class="panel ez-stage-done">
        <p class="muted">${esc(run.stages[stage])} הושלם!</p>
        <div class="ez-bigstars" id="ez-bs"></div>
        <div class="ez-big ${grade(right, total)}">${right} <small>מתוך</small> ${total}</div>
        <div class="ez-plus">${worth(right * 10 + stars * 5, run.kod)} נקודות בשלב הזה</div>
        <p class="small muted">הנקודות נכנסות בסוף המשימה${taskOf(run.kod).got ? ', ונספרת הפעם הכי טובה שלך' : ''}.</p>
        <p>${stars === 3 ? 'מושלם! ✦' : stars === 2 ? 'יפה מאוד!' : stars === 1 ? 'טוב, ממשיכים להתאמץ!' : 'לא נורא, בשלב הבא יהיה יותר טוב!'}</p>
        <button class="btn gold" id="ez-next">לשלב הבא ←</button>
      </div>`);
    E.popStars(document.getElementById('ez-bs'), stars, 3);
    if (stars === 3) E.confetti(50);
    if (stars) K.stars(stars); else K.soft();
    if (stars === 3) setTimeout(K.win, 1300);
    D.say(stars === 3 ? 'מושלם! שלושה כוכבים!' : stars === 2 ? 'יפה מאוד! עוד קצת ושלושה כוכבים' : stars === 1 ? 'טוב! ממשיכים להתאמץ' : 'לא נורא. בשלב הבא יהיה יותר טוב, אני סומך עליך!',
      stars === 3 ? 'cheer' : stars ? 'happy' : 'comfort', 5000);
    document.getElementById('ez-next').onclick = next;
  }

  async function submit() {
    loading('בודק את התשובות...');
    const total = (Date.now() - run.t0) / 1000;
    try {
      const r = await api('submit', Object.assign({ kod: run.kod, answers: run.answers, total, only: run.only, part: run.part }, me));
      run.sent = true;
      result(r);
    } catch (err) {
      view(`<div class="panel">${errBox('התשובות עוד לא נשמרו: ' + err.message)}<button class="btn gold" id="ez-again">לשלוח שוב</button></div>`);
      document.getElementById('ez-again').onclick = submit;
    }
  }

  // מסך הסיום: נקודות, כוכבים, פס דרגה, ופירוט התשובות
  function result(r) {
    const kod = run.kod, wrong = r.details.filter(d => !d.ok && !d.pending).map(d => d.i);
    const waiting = r.details.filter(d => d.pending).length, perfect = r.of > 0 && r.correct === r.of;
    const before = level(r.before.points), after = level(r.progress.points);
    const multi = !run.fix && run.stages.length > 1;
    const tk = (data.tasks || []).find(t => t.kod === kod) || {};
    const maxSt = tk.maxStars != null && tk.maxStars !== '' ? tk.maxStars : run.stages.length * 3;
    view(`
      <div class="panel ez-result">
        <h2>${esc(run.shem)}${run.fix ? ' · תיקון טעויות' : ''}</h2>
        ${run.fix ? '' : '<div class="ez-bigstars" id="ez-bs"></div>'}
        ${r.of ? `<div class="ez-big ${grade(r.correct, r.of)}">${r.correct} <small>מתוך</small> ${r.of}</div>` : ''}
        ${waiting ? `<p class="ez-wait">✍️ ${waiting === 1 ? 'תשובה אחת נשלחה' : waiting + ' תשובות נשלחו'} למורה לבדיקה</p>` : ''}
        <p class="muted">זמן: ${time(r.sec)}${multi || maxSt !== run.stages.length * 3 ? ` · ${r.stars} כוכבים מתוך ${maxSt}` : ''}</p>
        ${perfect ? `<p class="ez-praise">${run.fix ? 'תיקנת הכל! כל הכבוד ✦' : 'כל הכבוד! הכל נכון ✦'}</p>` : ''}
        ${r.mivtza && r.gained > 0 ? `<div class="ez-miv-res">🔥 מבצע ${esc(r.mivtza.shem)}: הנקודות ×${r.mivtza.kefel}!</div>` : ''}
        <div class="ez-plus">${run.fix ? 'זה היה תרגול, בלי נקודות' : r.gained > 0 ? `+${r.gained} נקודות` : r.correct < r.of ? 'נספרת הפעם הכי טובה שלך. כדי להרוויח עוד, פותרים שוב מההתחלה' : ''}</div>
        ${N ? N.calc(r) : ''}
        <div class="ez-mini-lv">
          <span>${after.icon} ${esc(after.name)}</span>
          <div class="ez-progress big"><span id="ez-lvbar" style="width:${before.i === after.i ? before.pct : 0}%"></span></div>
          <small class="muted"><b id="ez-points">${r.before.points}</b> נקודות${after.next ? ` · עוד ${after.next.min - r.progress.points} לדרגת ${esc(after.next.name)}` : ''}</small>
        </div>
      </div>
      <p class="ez-actions">
        ${wrong.length ? `<button class="btn gold" id="ez-fix">לתרגל את מה שטעיתי (${wrong.length}, בלי נקודות)</button>` : ''}
        <button class="btn" id="ez-back">חזרה למשימות</button>
        <button class="btn ghost" id="ez-redo">לפתור הכל שוב</button>
      </p>
      <div class="ez-details">
        ${r.details.map((d, k) => `
          ${multi && (k === 0 || r.details[k - 1].stage !== d.stage) ? `<h3 class="ez-stage-h">${esc(run.stages[d.stage] || '')} ${starsHtml(r.stageStars[d.stage] || 0, 3)}</h3>` : ''}
          <div class="ez-d ${d.pending ? 'wait' : d.ok ? 'ok' : 'no'}">
            <span class="ez-mark">${d.pending ? '✍️' : d.ok ? '✓' : '✗'}</span>
            <div><b>${esc(d.q)}</b>
              <div class="ez-mine">התשובה שלי: ${esc(d.a || '(בלי תשובה)')}</div>
              ${d.pending ? '<div class="muted small">המורה יבדוק</div>' : d.ok || !d.right ? '' : `<div class="ez-right">התשובה הנכונה: ${esc(d.right)}</div>`}
            </div>
          </div>`).join('')}
      </div>`);
    const rs = Math.min(3, maxSt ? Math.round(3 * r.stars / maxSt) : 0);
    if (!run.fix) { E.popStars(document.getElementById('ez-bs'), rs, 3); if (rs) K.stars(rs); }
    if (perfect) setTimeout(K.win, run.fix ? 200 : 1300);
    else if (!r.of) setTimeout(K.go, 300);
    else if (r.correct / r.of < 0.5) setTimeout(K.soft, 400);
    celebrate(r, before, after, perfect);
    const pc = r.of ? r.correct / r.of : 0;
    D.say(!r.of ? 'יפה מאוד! שלחת את התשובות למורה' : perfect ? (run.fix ? 'תיקנת הכל! אלוף!' : pick(['יישר כח! הכל נכון!', 'וואו, הכל נכון! כל הכבוד!']))
      : pc >= 0.7 ? 'כל הכבוד! כמעט הכל נכון'
      : wrong.length ? 'כדאי לתרגל את מה שטעית. ביחד נצליח!' : 'ממשיכים ללמוד, ומשתפרים!',
      !r.of ? 'happy' : perfect ? 'cheer' : pc >= 0.7 ? 'happy' : 'comfort', 6000);
    document.getElementById('ez-back').onclick = load;
    const part = run.part;
    document.getElementById('ez-redo').onclick = () => start(kod, undefined, part);
    if (wrong.length) document.getElementById('ez-fix').onclick = () => start(kod, wrong, part);
  }

  function celebrate(r, before, after, perfect) {
    setTimeout(() => {
      E.countUp(document.getElementById('ez-points'), r.progress.points, r.before.points);
      const bar = document.getElementById('ez-lvbar');
      if (bar) bar.style.width = after.pct + '%';
    }, 400);
    const had = E.badgesOf(r.before).map(b => b.name), fresh = E.badgesOf(r.progress).filter(b => !had.includes(b.name));
    if (after.i > before.i) setTimeout(() => { E.levelUp(after, { name: data.name, kita: data.kita }); K.fanfare(); D.say('מזל טוב! עלית לדרגת ' + after.name + '!', 'cheer', 6000); }, 1300);
    else if (perfect || r.gained >= 30) E.confetti(perfect ? 80 : 40);
    // הצטיינות חדשה: אחרי חלון הדרגה (אם היה)
    fresh.forEach((b, k) => setTimeout(function show() {
      if (document.querySelector('.ez-modal')) return setTimeout(show, 700);
      E.badgeUp(b); K.fanfare(); D.say('הצטיינות חדשה: ' + b.name + '!', 'cheer', 5000);
    }, 2200 + k * 400));
  }

  /* ---------- משימה בתוכנה מהאתר ---------- */
  let poll = null;
  function stopTool() { if (poll) { clearInterval(poll); poll = null; } window.removeEventListener('message', onMsg); }
  function onMsg(e) {
    if (e.origin !== location.origin || !e.data || e.data.type !== 'otzar-done' || !run || run.sent || !run.steps) return;
    run.stars = Math.max(run.stars || 0, e.data.stars || 3); run.done.push(stepTitle(run.steps[run.step]));
    nextStep(true);
  }

  // זיהוי מסכי סיום בתוכנות האתר. final = סיום של כל המשחק; אחרת = סיום של שער אחד (בהיכלות)
  const shown = el => {
    if (!el || !el.isConnected) return false;
    // מסך עם display:contents (כמו ב"מסע האותיות") אין לו קופסה משלו: בודקים את הילדים שלו
    const boxed = e => e.getClientRects().length > 0 || (e.ownerDocument.defaultView.getComputedStyle(e).display === 'contents' && [...e.children].some(boxed));
    if (!boxed(el)) return false;
    for (let x = el; x && x.nodeType === 1; x = x.parentElement) {
      if (x.hidden || x.classList.contains('hidden') || x.classList.contains('screen-hidden') || x.classList.contains('opacity-0')) return false;
      const cs = x.ownerDocument.defaultView.getComputedStyle(x);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
    }
    return true;
  };
  const txt = el => (el && el.textContent || '').trim();
  const DETECT = [
    // חדרי בריחה ומשחק הארמית
    { key: 'win', final: true, test: d => { const w = d.getElementById('winScreen'); if (!shown(w)) return null; const s = txt(d.getElementById('stars')); return { stars: (s.match(/⭐/g) || []).length || 3 }; } },
    { key: 'cert', final: true, test: d => shown(d.getElementById('certificate-screen')) && { stars: 3 } },
    { key: 'board', final: true, test: d => { const lb = d.getElementById('final-leaderboard'); return lb && lb.children.length && shown(lb) && { stars: 3 }; } },
    { key: 'beer', final: true, test: d => d.body && /ברכת הדרך לבאר שבע/.test(d.body.innerText || '') && { stars: 3 } },
    // היכל המשנה
    { key: 'm-order', label: 'סדר המשנה', test: d => { const m = d.getElementById('order-msg'); return shown(m) && /מסודרת נכון/.test(txt(m)); } },
    { key: 'm-class', label: 'סיווג המשנה', test: d => { const s = d.getElementById('screen-class'); return shown(s) && /סיווגתם את כל/.test(txt(s)); } },
    { key: 'm-quiz', label: d => txt(d.getElementById('qz-title')) || 'שאלות', test: d => shown(d.getElementById('qz-summary')) },
    { key: 'm-match', label: 'ביאור מילים', test: d => { const m = d.getElementById('mt-done'); return shown(m) && /כל המילים במקום/.test(txt(m)); } },
    { key: 'm-ws', label: 'תפזורת', test: d => { const l = d.getElementById('ws-list'); if (!shown(l)) return false; const w = l.querySelectorAll('.ws-w'); return w.length > 0 && l.querySelectorAll('.ws-w.found').length === w.length; } },
    // היכל הגמרא
    { key: 'g-time', label: 'ציר הזמן', test: d => { const f = d.getElementById('phase1-feedback'); return shown(f) && /סידרתם נכון/.test(txt(f)); } },
    { key: 'g-stat', label: d => txt(d.getElementById('phase2-level-indicator')) || 'משפטים', test: d => shown(d.getElementById('phase2-controls')) && shown(d.getElementById('phase2-success-msg')) },
    { key: 'g-trivia', label: 'חידון', test: d => shown(d.getElementById('trivia-summary')) },
    { key: 'g-aram', label: 'חידון ארמית', test: d => shown(d.getElementById('aramaic-summary')) },
    { key: 'g-ws', label: 'תפזורת', test: d => { const a = d.getElementById('custom-alert'); return shown(a) && /מצאתם את כל המילים/.test(txt(a)); } },
    { key: 'g-cross', label: 'תשבץ', test: d => { const a = d.getElementById('custom-alert'); return shown(a) && /כל התשובות בתשבץ נכונות/.test(txt(a)); } },
    { key: 'g-final', label: 'כל השערים', test: d => shown(d.getElementById('screen-final-summary')) }
  ];

  // קישור של שלב → מה נטען במסגרת
  function stepSrc(path) {
    path = path.split('#')[0];
    const base = path.split('?')[0].replace(/\/?$/, '/');
    if (KELIM[base]) { const f = KELIM[base], q = path.includes('?') ? path.split('?')[1] : ''; return q ? f + (f.includes('?') ? '&' : '?') + q : f; }
    if (/^\/sifriya\//.test(base)) return base + '?embed=1';
    return path;
  }
  const stepTitle = p => /[?&]cheder=1(&|$)/.test(p) ? 'חדר בריחה' : (window.EZ_STEPS || {})[p.split('?')[0].replace(/\/?$/, '/')] || 'שלב';   // cheder=1: חדר מיוצר חדרי הבריחה
  const isView = p => /^\/sifriya\//.test(p);   // מצגת, סרטון או דף: אין מה לזהות, רק "צפיתי"

  function toolTask(t) {
    const steps = t.tool.split(/\s+/).filter(Boolean);
    run = { kod: t.kod, shem: t.shem, hesber: t.hesber, tool: true, manual: t.manual !== false, checkQ: t.checkQ || 0, minGame: t.minGame || 0, steps, step: 0, t0: Date.now(), sent: false, started: true, done: [], seen: {} };
    window.addEventListener('message', onMsg);
    stepView();
  }

  function stepView() {
    if (poll) { clearInterval(poll); poll = null; }
    D.hide();
    const p = run.steps[run.step], last = run.step === run.steps.length - 1, view1 = isView(p);
    const canManual = run.manual || run.checkQ || view1;
    const btnText = !last ? (view1 ? 'צפיתי, לשלב הבא ←' : 'סיימתי, לשלב הבא ←') : run.checkQ ? (view1 ? 'צפיתי, לשאלות ←' : 'סיימתי, לשאלות ←') : (view1 ? 'צפיתי ✓' : 'סיימתי ✓');
    const multi = run.steps.length > 1 || run.checkQ;
    root.innerHTML = `
      <div class="ez-bar ez-toolbar">
        <b>${view1 ? '📚' : '🎮'} ${esc(run.shem)}</b>
        <span class="muted" id="ez-clock">0:00</span>
        <span class="ez-actions" style="margin:0">
          <button class="btn gold sm" id="ez-done" disabled ${canManual ? '' : 'hidden'}>${btnText} (${view1 ? 20 : 30})</button>
          <button class="btn ghost sm" id="ez-full">מסך מלא</button>
          <button class="btn ghost sm" id="ez-exit">יציאה</button>
        </span>
      </div>
      ${multi ? `<div class="ez-stages">${run.steps.map((s, k) => `
        <div class="ez-stage${k < run.step ? ' done' : k === run.step ? ' cur' : ''}"><span class="ez-stage-dot">${k < run.step ? '✓' : k + 1}</span><small>${esc(stepTitle(s))}</small></div>`).join('<span class="ez-stage-line"></span>')}
        ${run.checkQ ? `<span class="ez-stage-line"></span><div class="ez-stage"><span class="ez-stage-dot">❓</span><small>שאלות ביקורת</small></div>` : ''}</div>` : ''}
      <div class="ez-gates" id="ez-gates" hidden></div>
      <p class="muted small" style="margin:0 0 8px">${run.hesber && run.step === 0 ? esc(run.hesber) + ' · ' : ''}${canManual ? (view1 ? 'כשתסיים לצפות, לחץ על הכפתור למעלה.' : 'כשתסיים, לחץ על הכפתור למעלה.') : 'האתר יזהה לבד כשתסיים.'}</p>
      ${view1 ? '' : `<p class="ez-tool-help">${canManual
        ? `💡 <b>מתי מקבלים כוכבים?</b> כשמגיעים עד מסך הסיום של התוכנה, האתר מזהה לבד: מקבלים ✓, ${worth(30, run.kod)} נקודות <b>וגם עד 3 כוכבים</b> (כל כוכב עוד ${worth(5, run.kod)}). כשלוחצים "סיימתי" בעצמך מקבלים ✓ ורק ${worth(10, run.kod)} נקודות, <b>בלי כוכבים</b>.`
        : `💡 כשתגיע עד מסך הסיום של התוכנה, האתר יזהה לבד ותקבל ✓, ${worth(30, run.kod)} נקודות וגם עד 3 כוכבים.`}</p>`}
      <div class="ez-frame-wrap" id="ez-wrap"><iframe id="ez-frame" src="${esc(stepSrc(p))}" title="${esc(stepTitle(p))}" allow="fullscreen; autoplay"></iframe></div>`;
    window.scrollTo(0, 0);
    const frame = document.getElementById('ez-frame'), btn = document.getElementById('ez-done');
    const t0 = Date.now(), wait = view1 ? 20 : 30;
    run.seen = {}; run.stepDone = [];
    poll = setInterval(() => {
      document.getElementById('ez-clock').textContent = time((Date.now() - run.t0) / 1000);
      const left = Math.ceil(wait - (Date.now() - t0) / 1000);
      if (run.stepDone.length || (canManual && left <= 0)) { if (btn.disabled) { btn.disabled = false; btn.hidden = false; btn.textContent = btnText; } }
      else if (canManual) btn.textContent = btnText + ' (' + left + ')';
      if (view1) return;
      let d; try { d = frame.contentDocument; } catch (e) { return; }
      if (!d || !d.body) return;
      for (const det of DETECT) {
        let r; try { r = det.test(d); } catch (e) { r = null; }
        if (!r) { run.seen[det.key] = false; continue; }
        if (run.seen[det.key]) continue;          // עדיין אותו מסך
        run.seen[det.key] = true;
        if (det.final) { run.done.push(stepTitle(p)); run.stars = Math.max(run.stars || 0, r.stars || 3); return nextStep(true); }
        const label = typeof det.label === 'function' ? det.label(d) : det.label;
        if (!run.stepDone.includes(label)) { run.stepDone.push(label); run.done.push(label); gateDone(label); }
      }
    }, 1000);
    btn.onclick = async () => {
      if (run.stepDone.length) return nextStep(true);
      const q = view1 ? 'צפית בכל החומר?' : (!last ? 'סיימת את השלב הזה?' : run.checkQ ? 'סיימת? עכשיו יש שאלות ביקורת.' : 'סיימת את המשימה?') + (view1 ? '' : ` כשלוחצים "סיימתי" בעצמך מקבלים ✓ ורק ${worth(10, run.kod)} נקודות, בלי כוכבים. כשמגיעים עד מסך הסיום של התוכנה, האתר מזהה לבד ונותן ${worth(30, run.kod)} נקודות וכוכבים.`);
      if (await E.confirmBox(q, view1 ? 'כן, צפיתי' : 'כן, סיימתי', 'עוד לא')) { if (view1) run.done.push(stepTitle(p) + ' (צפייה)'); else run.manualUsed = true; nextStep(false); }
    };
    document.getElementById('ez-full').onclick = () => { const w = document.getElementById('ez-wrap'); (w.requestFullscreen || w.webkitRequestFullscreen || (() => {})).call(w); };
    document.getElementById('ez-exit').onclick = async () => { if (await E.confirmBox('לצאת בלי לסיים? ההתקדמות במשימה לא תישמר.', 'לצאת', 'להישאר')) { run.sent = true; load(); } };
  }

  async function nextStep(auto) {
    if (run.step < run.steps.length - 1) {
      if (auto) { E.confetti(40); K.win(); siteToast('כל הכבוד! עוברים לשלב הבא'); await new Promise(r => setTimeout(r, 1800)); }
      run.step++;
      return stepView();
    }
    const allAuto = !run.manualUsed && run.done.length > 0;
    toolDone(allAuto, allAuto ? Math.min(3, run.stars || run.done.length) : 0);
  }

  // סיום של שער אחד בהיכל: חגיגה קטנה ורשימה בסרגל
  function gateDone(label) {
    E.confetti(35);
    K.win();
    const g = document.getElementById('ez-gates');
    g.hidden = false;
    g.innerHTML = '✓ סיימת: ' + run.stepDone.map(x => `<span class="ez-chart-tag best">${esc(x)}</span>`).join(' ') + ' <span class="muted small">אפשר להמשיך לעוד שער, או ללחוץ "סיימתי".</span>';
    siteToast('כל הכבוד! סיימת: ' + label);
  }

  // סיום נחשב רק אחרי זמן סביר (כמו בשרת). מי שסיים מהר מחכה רגע, והסיום נרשם לבד
  async function enoughTime(auto) {
    const my = run, need = my.steps.reduce((n, p) => n + (isView(p) ? 20 : auto ? my.minGame : Math.min(my.minGame, 30)), 0);
    const left = () => Math.ceil(need - (Date.now() - my.t0) / 1000);
    const g = document.getElementById('ez-gates'), btn = document.getElementById('ez-done');
    if (left() > 0) {
      if (btn) btn.hidden = true;
      if (g) { g.hidden = false; g.innerHTML = '🎉 סיימת מהר! הסיום יירשם לבד בעוד <b id="ez-left"></b>. בינתיים אפשר לחזור על מה שלמדת. לא יוצאים מהדף.'; g.scrollIntoView({ block: 'center' }); }
    }
    while (left() > 0) {
      const b = document.getElementById('ez-left');
      if (b) b.textContent = time(left());
      await new Promise(r => setTimeout(r, 500));
      if (run !== my || my.sent) return false;   // יצא באמצע
    }
    return true;
  }

  async function toolDone(auto, stars) {
    if (run.sent || run.sending) return;
    run.sending = true;
    stopTool();
    if (!await enoughTime(auto)) return;
    const total = (Date.now() - run.t0) / 1000;
    // נותנים לתלמיד לראות את מסך הסיום של התוכנה, ואז עוברים לתוצאה
    if (auto) { E.confetti(60); await new Promise(r => setTimeout(r, 2000)); }
    try {
      const r = await api('submit', Object.assign({ kod: run.kod, total, auto, stars: auto ? stars : 0, done: run.done, view: !run.manualUsed && run.steps.every(isView) }, me));
      run.sent = true;
      const before = level(r.before.points), after = level(r.progress.points);
      const kod = run.kod, checkQ = run.checkQ;
      view(`
        <div class="panel ez-result">
          <h2>🎮 ${esc(run.shem)}</h2>
          <div class="ez-bigstars" id="ez-bs"></div>
          <p class="ez-praise">${run.steps.length > 1 ? (auto ? 'סיימת את כל השלבים! כל הכבוד ✦' : 'כל השלבים סומנו כגמורים ✓') : auto ? 'סיימת את התוכנה! כל הכבוד ✦' : 'התוכנה סומנה כגמורה ✓'}</p>
          ${run.done.length ? `<p>${run.done.map(x => `<span class="ez-chart-tag best">${esc(x)}</span>`).join(' ')}</p>` : ''}
          <p class="muted">זמן: ${time(r.sec)}</p>
          <div class="ez-plus">${r.gained > 0 ? `+${r.gained} נקודות` : 'הנקודות נשמרות לפי הפעם הכי טובה'}</div>
          ${N ? N.calc(r, true) : ''}
          ${!auto && run.manualUsed ? `<p class="ez-tool-help">✓ המשימה נרשמה כגמורה. הפעם לחצת "סיימתי" בעצמך, ולכן זה שווה ${worth(10, kod)} נקודות בלי כוכבים. בפעם הבאה, אם תגיע עד מסך הסיום של התוכנה, האתר יזהה לבד ותקבל ${worth(30, kod)} נקודות וגם כוכבים.</p>` : ''}
          <div class="ez-mini-lv">
            <span>${after.icon} ${esc(after.name)}</span>
            <div class="ez-progress big"><span id="ez-lvbar" style="width:${before.i === after.i ? before.pct : 0}%"></span></div>
            <small class="muted"><b id="ez-points">${r.before.points}</b> נקודות</small>
          </div>
          <p class="ez-actions" style="justify-content:center">${checkQ
            ? `<button class="btn gold" id="ez-check">עכשיו ${checkQ} שאלות ביקורת ←</button>`
            : '<button class="btn" id="ez-back">חזרה למשימות</button>'}</p>
        </div>`);
      E.popStars(document.getElementById('ez-bs'), r.stars, 3);
      if (r.stars) K.stars(r.stars);
      celebrate(r, before, after, auto && r.stars === 3);
      D.say(checkQ ? 'כל הכבוד! עכשיו כמה שאלות קצרות, ונראה מה למדת' : 'סיימת! כל הכבוד!', 'cheer', 5500);
      if (checkQ) document.getElementById('ez-check').onclick = () => start(kod, undefined, 'questions');
      else document.getElementById('ez-back').onclick = load;
    } catch (err) {
      run.sending = false;
      view(`<div class="panel">${errBox('הסיום עוד לא נשמר: ' + err.message)}<button class="btn gold" id="ez-again">לשלוח שוב</button></div>`);
      document.getElementById('ez-again').onclick = () => toolDone(auto, stars);
    }
  }

  let welcomed = false;
  try { welcomed = !!sessionStorage.getItem('ezor_welcome'); } catch (e) {}
  if (me) load(); else if (welcomed || ONLY) loginForm(); else welcome();
})();
