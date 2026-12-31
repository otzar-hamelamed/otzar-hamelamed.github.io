// כלים למורה - קוד משותף: שמירה, צלילים, חלונות, ורשימות התלמידים (משותפות לכל הכלים).
window.K = (function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // בתוך חלון הכלים שמעל משחק או מצגת
  const mini = /[?&]argaz=1/.test(location.search);
  if (mini) document.documentElement.classList.add('mini');

  /* ---------- שמירה בדפדפן ---------- */
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const sess = {
    get(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  };

  /* ---------- אקראי ---------- */
  function rnd() { const u = new Uint32Array(1); crypto.getRandomValues(u); return u[0] / 4294967296; }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* ---------- צלילים ---------- */
  let ac = null;
  let soundOn = store.get('otzar_klei_sound', true);
  function audio() {
    if (!soundOn) return null;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; }
    return ac;
  }
  function tone(f, dur, type, vol, delay) {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (delay || 0);
    o.type = type || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  const snd = {
    tick() { tone(1100, 0.04, 'triangle', 0.12); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i === 3 ? 0.6 : 0.18, 'square', 0.08, i * 0.12)); },
    up() { tone(880, 0.12, 'sine', 0.15); tone(1320, 0.2, 'sine', 0.12, 0.08); },
    down() { tone(440, 0.15, 'sine', 0.12); tone(330, 0.2, 'sine', 0.1, 0.1); },
    // כשתלמיד מקבל נקודה במסך הגדול: פעמונים עולים, ואקורד בסוף
    praise() { [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, 0.9, 'sine', 0.13, i * 0.11); tone(f * 2, 0.5, 'sine', 0.035, i * 0.11); }); [784, 1047, 1319, 1568].forEach(f => tone(f, 1.8, 'sine', 0.07, 0.66)); },
    bell() { [0, 0.9, 1.8].forEach(d => { tone(1318, 1.4, 'sine', 0.18, d); tone(2637, 0.8, 'sine', 0.05, d); }); },
    buzz() { tone(220, 0.5, 'sawtooth', 0.12); tone(330, 0.5, 'square', 0.05); },
    roll() { for (let i = 0; i < 8; i++) tone(300 + rnd() * 500, 0.03, 'triangle', 0.08, i * 0.07); }
  };
  function soundButton(btn) {
    const show = () => { btn.textContent = soundOn ? '🔊' : '🔇'; btn.title = soundOn ? 'השתקה' : 'הפעלת צלילים'; };
    btn.onclick = () => { soundOn = !soundOn; store.set('otzar_klei_sound', soundOn); show(); };
    show();
  }

  /* ---------- הודעה קצרה ---------- */
  let toastT;
  function toast(text) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = text; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600);
  }

  /* ---------- חלון ---------- */
  function dialog(html) {
    const sh = document.createElement('div'); sh.className = 'shade on';
    sh.innerHTML = '<div class="dlg" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(sh);
    const close = () => sh.remove();
    sh.addEventListener('click', e => { if (e.target === sh) close(); });
    sh.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    return { el: sh.firstChild, close };
  }
  function ask(title, val) {
    return new Promise(res => {
      const d = dialog('<h3>' + esc(title) + '</h3><input type="text"><div class="row"><button class="btn gold" data-ok>אישור</button><button class="btn ghost" data-no>ביטול</button></div>');
      const inp = d.el.querySelector('input'); inp.value = val || ''; setTimeout(() => inp.focus(), 30);
      const ok = () => { const v = inp.value.trim(); if (!v) return; d.close(); res(v); };
      d.el.querySelector('[data-ok]').onclick = ok;
      d.el.querySelector('[data-no]').onclick = () => { d.close(); res(null); };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
    });
  }

  /* ---------- חיבור לאזור התלמיד (לא חובה) ---------- */
  const PW_KEY = 'otzar_more';  // אותה כניסת מורה כמו באזור התלמיד
  let apiUrl = null;
  async function ezorUrl() {
    if (apiUrl !== null) return apiUrl;
    try { const j = await (await fetch('/assets/data/ezor.json', { cache: 'no-cache' })).json(); apiUrl = (j.api || '').trim(); } catch (e) { apiUrl = ''; }
    return apiUrl;
  }
  async function ezor(action, data) {
    const url = await ezorUrl();
    if (!url) throw new Error('אזור התלמיד עוד לא מחובר לאתר.');
    let r;
    try { r = await fetch(url, { method: 'POST', body: JSON.stringify(Object.assign({ action }, data || {})) }); }
    catch (e) { throw new Error('אין חיבור לאזור התלמיד. בדקו את החיבור לאינטרנט.'); }
    let j; try { j = await r.json(); } catch (e) { throw new Error('התקבלה תשובה לא צפויה מאזור התלמיד.'); }
    if (!j.ok) { const er = new Error(j.error || 'שגיאה'); er.code = j.error; throw er; }
    return j;
  }
  const teacherPw = () => sess.get(PW_KEY);
  // מבקש סיסמת מורה (פעם אחת בכל חלון של הדפדפן)
  function askPw(why) {
    return new Promise(res => {
      const d = dialog('<h3>סיסמת מורה</h3><p class="muted small" style="margin-top:0">' + esc(why) + '</p><input type="password" autocomplete="current-password"><div class="err" hidden></div>' +
        '<div class="row"><button class="btn gold" data-ok>כניסה</button><button class="btn ghost" data-no>ביטול</button></div>');
      const inp = d.el.querySelector('input'), err = d.el.querySelector('.err'), okB = d.el.querySelector('[data-ok]');
      setTimeout(() => inp.focus(), 30);
      const ok = async () => {
        const pw = inp.value.trim(); if (!pw) return;
        okB.disabled = true; err.hidden = true;
        try { const j = await ezor('teacher', { pw }); sess.set(PW_KEY, pw); d.close(); res(j); }
        catch (e) { err.textContent = e.message; err.hidden = false; okB.disabled = false; }
      };
      okB.onclick = ok; inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
      d.el.querySelector('[data-no]').onclick = () => { d.close(); res(null); };
    });
  }
  // רשימת התלמידים מהגיליון
  async function ezorStudents(why) {
    const pw = teacherPw();
    if (pw) { try { return rememberStuds((await ezor('teacher', { pw })).students); } catch (e) { sess.del(PW_KEY); } }
    const j = await askPw(why || 'כדי להביא את רשימת התלמידים מאזור התלמיד');
    return j ? rememberStuds(j.students) : null;
  }
  // העתק אחרון של התלמידים מהגיליון (בלי סיסמאות). נכתב גם בכניסת המורה (ezor.js), וממנו הרשימות מתעדכנות לבד
  const SK = 'otzar_ezor_talmidim_v1';
  function rememberStuds(studs) {
    const s = (studs || []).filter(x => x && String(x.u || '').trim()).map(x => ({ u: String(x.u).trim(), name: String(x.name || x.u).trim(), kita: String(x.kita || '').trim() }));
    store.set(SK, { at: Date.now(), studs: s });
    return s;
  }

  /* ---------- רשימות התלמידים: משותפות לגלגל, לקבוצות וללוח הנקודות ---------- */
  const RK = 'otzar_reshimot_v1';
  const R = store.get(RK, null) || { current: 'הכיתה שלי', lists: { 'הכיתה שלי': { names: [] } } };
  if (!R.lists || !Object.keys(R.lists).length) { R.lists = { 'הכיתה שלי': { names: [] } }; }
  if (!R.lists[R.current]) R.current = Object.keys(R.lists)[0];
  const subs = [];
  const lists = {
    get name() { return R.current; },
    get cur() { return R.lists[R.current]; },
    get names() { return R.lists[R.current].names; },
    // שם המשתמש באזור התלמיד (רק ברשימה שהגיעה משם)
    user(name) { const c = R.lists[R.current]; return c.users ? c.users[name] || '' : ''; },
    all() { return Object.keys(R.lists); },
    save() { store.set(RK, R); },
    setNames(a) { R.lists[R.current].names = a; lists.save(); fire(); },
    on(fn) { subs.push(fn); },
    // מעבר לרשימה אחרת מתוך תוכנה (למשל "לוח דיגיטלי לכיתה": לכל כיתה הרשימה שלה)
    of(name) { return R.lists[name] || null; },
    add(name) { const k = uniqName(String(name || '').trim() || 'רשימה חדשה'); R.lists[k] = { names: [] }; R.current = k; lists.save(); fire(); return k; },
    select(name) { if (!R.lists[name] || R.current === name) return false; R.current = name; lists.save(); fire(); return true; }
  };
  function fire() { subs.forEach(f => f()); }
  function uniqName(n) { let k = n, i = 2; while (R.lists[k]) k = n + ' ' + i++; return k; }

  /* ---------- רשימה שהגיעה מאזור התלמיד: מתעדכנת לבד ---------- */
  // השמות והמשתמשים של כיתה (kita='' = כל התלמידים). שמות שהמורה הקליד בעצמו (לא מאזור התלמיד) נשארים בסוף
  function fromStuds(studs, kita, old) {
    const names = [], users = {};
    studs.filter(x => kita === '' || x.kita === kita).forEach(x => { let n = x.name; if (users[n]) n = n + ' (' + x.u + ')'; names.push(n); users[n] = x.u; });
    const ou = (old && old.users) || {};
    ((old && old.names) || []).forEach(n => { if (!ou[n] && !users[n] && !names.includes(n)) names.push(n); });
    return { names, users };
  }
  const hasKita = (studs, kita) => kita === '' || studs.some(x => x.kita === kita);
  // מעדכן את כל הרשימות שהגיעו מאזור התלמיד. כיתה שלא נמצאה (אולי שמה השתנה) - לא נוגעים בה
  function autoUpdate(studs) {
    if (!Array.isArray(studs) || !studs.length) return false;
    let changed = false;
    Object.keys(R.lists).forEach(k => {
      const L = R.lists[k];
      if (!L || !L.users || typeof L.kita !== 'string' || !hasKita(studs, L.kita)) return;
      const n = fromStuds(studs, L.kita, L);
      if (JSON.stringify(n.names) === JSON.stringify(L.names) && JSON.stringify(n.users) === JSON.stringify(L.users)) return;
      L.names = n.names; L.users = n.users; changed = true;
    });
    if (changed) { lists.save(); fire(); }
    return changed;
  }
  const linked = () => Object.keys(R.lists).some(k => R.lists[k] && R.lists[k].users);
  // בפתיחת הכלי: מה שכניסת המורה כבר הביאה, ואם המורה מחובר בחלון הזה - גם בדיקה שקטה מול הגיליון (פעם ב-10 דקות)
  function freshen() {
    if (!linked()) return;
    const snap = store.get(SK, null);
    if (snap && snap.studs) autoUpdate(snap.studs);
    const pw = teacherPw();
    if (!pw || (snap && Date.now() - (snap.at || 0) < 10 * 60000)) return;
    ezor('teacher', { pw }).then(j => autoUpdate(rememberStuds(j.students))).catch(() => {});
  }

  function mountLists(el, opts) {
    opts = opts || {};
    let hasUrl = false;
    el.innerHTML = `<div class="r-top"><select aria-label="בחירת רשימה"></select>
        <button class="btn sm" data-a="new" title="רשימה חדשה">➕</button>
        <button class="btn ghost sm ico" data-a="ren" title="שינוי שם">✏️</button>
        <button class="btn ghost sm ico" data-a="del" title="מחיקת הרשימה">🗑</button></div>
      <div class="r-src" hidden></div>
      <div class="r-count"></div>
      ${opts.noText ? '' : '<textarea class="r-names" placeholder="שם אחד בכל שורה" spellcheck="false"></textarea>'}`;
    const sel = el.querySelector('select'), ta = el.querySelector('textarea'), cnt = el.querySelector('.r-count'), src = el.querySelector('.r-src');
    // רק כשהתוכן השתנה (אחרת לחיצה שמוציאה את הסמן מתיבת השמות "מאבדת" את הכפתור)
    const setSrc = h => { if (src.dataset.h !== h) { src.dataset.h = h; src.innerHTML = h; } };
    function render() {
      sel.innerHTML = Object.keys(R.lists).map(k => '<option>' + esc(k) + '</option>').join('');
      sel.value = R.current;
      el.querySelector('[data-a=del]').disabled = Object.keys(R.lists).length < 2;
      // רשימה מאזור התלמיד: מתעדכנת לבד, ואפשר גם לעדכן עכשיו. רשימה אחרת: אפשר לחבר אותה לכיתה מאזור התלמיד
      if (lists.cur.users) {
        src.hidden = false;
        setSrc(`<span>📥 מאזור התלמיד${lists.cur.kita ? ', כיתה ' + esc(lists.cur.kita) : ''} (מתעדכן לבד)</span><button class="btn ghost sm" data-a="sync" title="להביא עכשיו את השמות מאזור התלמיד">🔄 עדכון עכשיו</button>`);
      } else {
        src.hidden = !hasUrl;
        setSrc('<button class="btn ghost sm" data-a="link" title="השמות ברשימה יבואו מאזור התלמיד ויתעדכנו לבד">📥 לחבר לכיתה מאזור התלמיד</button>');
      }
      const n = lists.names.length;
      cnt.textContent = n ? (n === 1 ? 'שם אחד ברשימה' : n + ' שמות ברשימה') : 'אין עדיין שמות';
      if (ta && document.activeElement !== ta) ta.value = lists.names.join('\n');
    }
    lists.on(render);
    sel.onchange = () => { R.current = sel.value; lists.save(); fire(); };
    if (ta) {
      ta.addEventListener('input', () => { R.lists[R.current].names = ta.value.split('\n').map(s => s.trim()).filter(Boolean); lists.save(); fire(); });
      ta.addEventListener('blur', render);
    }
    el.addEventListener('click', async e => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'new') newList();
      if (a.dataset.a === 'ren') {
        const v = await ask('שם חדש לרשימה', R.current); if (!v || v === R.current) return;
        const k = uniqName(v), L = {};
        Object.keys(R.lists).forEach(x => L[x === R.current ? k : x] = R.lists[x]);
        R.lists = L; R.current = k; lists.save(); fire();
      }
      if (a.dataset.a === 'del') {
        if (Object.keys(R.lists).length < 2) return;
        if (a.dataset.sure !== '1') { a.dataset.sure = '1'; a.textContent = 'למחוק?'; setTimeout(() => { a.dataset.sure = ''; a.textContent = '🗑'; }, 4000); return; }
        delete R.lists[R.current]; R.current = Object.keys(R.lists)[0]; lists.save(); fire();
      }
      if (a.dataset.a === 'sync') importKita(lists.cur.kita, R.current);
      if (a.dataset.a === 'link') importKita(undefined, R.current);
    });
    ezorUrl().then(u => { hasUrl = !!u; render(); });
    render();
  }

  async function newList() {
    const url = await ezorUrl();
    const d = dialog(`<h3>רשימה חדשה</h3><input type="text" placeholder="שם הרשימה, למשל: כיתה ד">
      <div class="row"><button class="btn gold" data-ok>יצירה</button><button class="btn ghost" data-no>ביטול</button></div>
      ${url ? '<div class="or">או</div><button class="btn" data-imp style="width:100%">📥 להביא כיתה מאזור התלמיד</button>' : ''}`);
    const inp = d.el.querySelector('input'); setTimeout(() => inp.focus(), 30);
    const ok = () => { const v = inp.value.trim(); if (!v) return; d.close(); const k = uniqName(v); R.lists[k] = { names: [] }; R.current = k; lists.save(); fire(); };
    d.el.querySelector('[data-ok]').onclick = ok;
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
    d.el.querySelector('[data-no]').onclick = d.close;
    const imp = d.el.querySelector('[data-imp]');
    if (imp) imp.onclick = () => { d.close(); importKita(); };
  }

  // ייבוא כיתה מאזור התלמיד. kita=undefined → בוחרים כיתה
  async function importKita(kita, into) {
    let studs;
    try { studs = await ezorStudents(); } catch (e) { toast(e.message); return; }
    if (!studs) return;
    studs = studs.filter(x => x && x.u);
    const make = (k) => {
      const key = into || uniqName(k ? 'כיתה ' + k : 'כל התלמידים');
      const old = R.lists[key] || {};
      // רשימה שכבר מחוברת: מי שנמחק באזור התלמיד יוצא, ושמות שהמורה הוסיף בה ביד נשארים.
      // רשימה שהוקלדה ביד ועכשיו מחברים אותה: השמות מאזור התלמיד באים במקומה
      const { names, users } = fromStuds(studs, k, old.users ? old : { names: [] });
      R.lists[key] = Object.assign(old, { names, users, kita: k });
      R.current = key; lists.save(); fire();
      toast(into ? 'הרשימה עודכנה מאזור התלמיד (' + names.length + ' שמות)' : 'הרשימה נוספה: ' + key);
    };
    // כיתה שכבר לא קיימת באזור התלמיד (אולי שמה השתנה): לא מוחקים את הרשימה, אלא בוחרים כיתה מחדש
    if (kita !== undefined && !hasKita(studs, kita)) toast('לא נמצאה באזור התלמיד "כיתה ' + kita + '". בחרו את הכיתה מחדש.');
    else if (kita !== undefined) return make(kita);
    const kitot = [...new Set(studs.map(x => x.kita).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'he'));
    const d = dialog('<h3>איזו כיתה להביא?</h3><div class="kitot">' +
      kitot.map(k => `<button class="btn" data-k="${esc(k)}">כיתה ${esc(k)} (${studs.filter(x => x.kita === k).length})</button>`).join('') +
      `<button class="btn ghost" data-k="">כל התלמידים (${studs.length})</button></div>`);
    d.el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; d.close(); make(b.dataset.k); });
  }

  /* ---------- כפתור הצגה/הסתרה של פאנל הצד ---------- */
  function sideToggle(btn, side, after) {
    const key = 'otzar_klei_side_' + location.pathname.split('/').pop();
    const what = /ההגדרות/.test(btn.textContent) ? 'ההגדרות' : 'הרשימה';   // לפי מה שכתוב על הכפתור בכלי
    const set = h => { side.classList.toggle('hidden', h); btn.textContent = (h ? 'הצגת ' : 'הסתרת ') + what; if (after) after(); };
    btn.onclick = () => { const h = !side.classList.contains('hidden'); store.set(key, h); set(h); };
    set(store.get(key, mini));
  }

  /* ---------- יומן הנקודות: על מה קיבלו, בכל יום (בשביל "מצטייני השבוע" ודף הקשר) ----------
   * נשמר ב-otzar_yoman_nekudot_v1: { 'שם הרשימה|2026-12-23': { שם: { מיומנות: כמה } } }
   * מיומנות = מזהה מרשימת המיומנויות של המורה (mitztayen.js), או: '_' נקודה כללית, '@oneh' מ"מי עונה?", '@toranut' תורנות
   */
  const YK = 'otzar_yoman_nekudot_v1';
  function isoToday() {
    const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' }));
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  const yoman = {
    key: YK, last: {},
    all() { return store.get(YK, {}) || {}; },
    // נקודה שיורדת בלי לומר על מה: קודם מהמיומנות האחרונה שהוא קיבל עליה היום
    guess(name, list) {
      const r = (yoman.all()[(list || lists.name) + '|' + isoToday()] || {})[name] || {}, l = yoman.last[name];
      return l && r[l] > 0 ? l : r._ > 0 ? '_' : Object.keys(r).find(k => r[k] > 0) || '_';
    },
    add(name, m, d, list) {
      const Y = yoman.all(), k = (list || lists.name) + '|' + isoToday();
      if (!Y[k]) { const old = new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10); Object.keys(Y).forEach(x => { if (x.slice(-10) < old) delete Y[x]; }); Y[k] = {}; }
      const r = Y[k][name] = Y[k][name] || {};
      r[m] = (r[m] || 0) + d; if (!r[m]) delete r[m];
      if (!Object.keys(r).length) delete Y[k][name];
      if (!Object.keys(Y[k]).length) delete Y[k];
      if (d > 0) yoman.last[name] = m;
      store.set(YK, Y);
    }
  };
  // שם המיומנות (לתלמיד, באזור התלמיד)
  const skillName = m => ((store.get('otzar_nekudot_look_v1', {}).skills || []).find(x => x.id === m) || {}).name || '';

  /* ---------- נקודות לתלמידים: משותף ללוח הנקודות, ל"מי עונה?" ולהיכלות ----------
   * נשמר ב-otzar_nekudot_v1 (S.s[רשימה][שם] = נקודות). ברשימה שהגיעה מאזור התלמיד, כל נקודה נשלחת גם לשם
   * (otzar_nekudot_pending עד שנשלח). כל הכלים הפתוחים מתעדכנים יחד (אירוע storage).
   */
  const NK = 'otzar_nekudot_v1', PK = 'otzar_nekudot_pending';
  const pts = {
    state: '', subs: [],
    all() { return Object.assign({ mode: 's', s: {}, g: {}, sync: true }, store.get(NK, {})); },
    save(S) { store.set(NK, S); },
    get(name, list) { const S = pts.all(); return ((S.s[list || lists.name] || {})[name]) || 0; },
    // נקודות לתלמיד ברשימה הפתוחה (d = כמה, או מינוס כמה). מחזיר false אם אין מה להוריד
    // o.m = על מה (מיומנות), o.label = איך לכתוב את זה באזור התלמיד
    add(name, d, o) {
      o = o || {};
      const S = pts.all(), L = lists.name, sc = S.s[L] = S.s[L] || {};
      if (d < 0 && !(sc[name] > 0)) return false;
      if (d < 0) d = Math.max(d, -sc[name]);
      sc[name] = (sc[name] || 0) + d; pts.save(S);
      const m = o.m || (d < 0 ? yoman.guess(name, L) : '_');
      yoman.add(name, m, d, L);
      const u = lists.user(name); if (u) pts.queue(u, d, o.label || skillName(m));
      pts.fire();
      return true;
    },
    // מה שמחכה לשליחה: לפי שם משתמש, ואם יש "על מה" - שם המשתמש + טאב + על מה
    queue(u, d, label) {
      if (!pts.all().sync) return;
      const pending = store.get(PK, {}), k = label ? u + '\t' + label : u;
      pending[k] = (pending[k] || 0) + d; if (!pending[k]) delete pending[k];
      store.set(PK, pending);
      clearTimeout(pts._t); pts._t = setTimeout(pts.flush, 2500);
      pts.setState('wait');
    },
    pending() { return new Set(Object.keys(store.get(PK, {})).map(k => k.split('\t')[0])).size; },
    async flush() {
      if (pts.busy) return;
      const pending = store.get(PK, {});
      const keys = Object.keys(pending);
      if (!keys.length) return pts.setState('ok');
      // כל שליחה היא על דבר אחד (השרת רושם "על מה" פעם אחת לכל שליחה). השאר נשלח מיד אחריה
      const label = keys[0].split('\t')[1] || '', items = keys.filter(k => (k.split('\t')[1] || '') === label).map(k => ({ k, u: k.split('\t')[0], n: Math.max(-100, Math.min(100, pending[k])) }));   // השרת מקבל עד 100 בכל שורה. מה שנשאר נשלח מיד אחר כך
      const pw = teacherPw();
      if (!pw) return pts.setState('pw');
      pts.busy = true; pts.setState('wait');
      try {
        await ezor('nekudot', { pw, items: items.map(x => ({ u: x.u, n: x.n })), from: (document.title.split(' - ')[0] || 'לוח נקודות') + (label ? ': ' + label : '') });
        const now = store.get(PK, {});
        items.forEach(x => { now[x.k] = (now[x.k] || 0) - x.n; if (!now[x.k]) delete now[x.k]; });
        store.set(PK, now); pts.busy = false; pts.setState('ok');
        if (Object.keys(now).length) pts.flush();
      } catch (e) {
        pts.busy = false;
        const st = /פעולה לא מוכרת/.test(e.message) ? 'old' : /סיסמה/.test(e.message) ? 'pw' : 'err';
        if (st === 'pw') sess.del(PW_KEY);
        pts.setState(st);
      }
    },
    setState(st) { pts.state = st; pts.fire(); },
    on(fn) { pts.subs.push(fn); },
    // כמה נקודות בבת אחת: הלוחות מתעדכנים פעם אחת בסוף
    batch(fn) { pts.quiet = true; try { fn(); } finally { pts.quiet = false; } pts.fire(); },
    fire() { if (pts.quiet) return; pts.subs.forEach(f => { try { f(); } catch (e) {} }); }
  };
  window.addEventListener('storage', e => {
    if (e.key === NK || e.key === PK) pts.fire();
    if (e.key === RK) { const v = store.get(RK, null); if (v && v.lists) { Object.assign(R, v); if (!R.lists[R.current]) R.current = Object.keys(R.lists)[0]; fire(); } }
    // כניסת המורה (או כלי אחר) הביאה עכשיו את התלמידים מהגיליון
    if (e.key === SK) { const v = store.get(SK, null); if (v) autoUpdate(v.studs); }
  });
  freshen();
  window.addEventListener('pagehide', () => { if (pts.pending()) pts.flush(); });

  /* ---------- מי חסר היום: לפי הנוכחות שסימנו ב"לוח דיגיטלי לכיתה" (בכיתה שמחוברת לרשימה הזאת) ---------- */
  function absentToday(list) {
    list = list || lists.name;
    const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' })), iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const B = store.get('otzar_kita_shelanu_v2', {}), out = new Set();
    Object.values((B && B.kitot) || {}).forEach(k => { if (k && k.list === list) (((k.absent || {})[iso]) || []).forEach(n => out.add(n)); });
    return out;
  }

  /* ---------- מי משתתף בהגרלות: משותף לגלגל, ל"מי עונה?", לקבוצות, לתורנים וללוח הדיגיטלי ----------
   * נשמר ב-otzar_hagrala_v1:
   *   today: { רשימה: { d: תאריך, off: [לא משתתפים היום], on: [משתתפים למרות שסומנו חסרים בנוכחות] } }   בכל הכלים, ומתאפס מחר
   *   tamid: { רשימה: { כלי: [לא משתתפים עד שמחזירים אותם] } }   רק באותו כלי
   * לא משתתף אינו "חסר": הוא ממשיך לקבל נקודות ונוכחות כמו כולם.
   */
  const HK = 'otzar_hagrala_v1';
  const hag = {
    key: HK, subs: [],
    // כלי ששומר לבד מי לא משתתף תמיד (toranut.js): { key, get(list), set(list, names), noAbsent(list) }
    own: {},
    TOOLS: { galgal: 'בגלגל ההגרלות', 'mi-oneh': 'ב"מי עונה?"', kvutzot: 'בחלוקה לקבוצות', toranim: 'בהגרלת התורנים' },
    all() { const S = store.get(HK, null) || {}; S.today = S.today || {}; S.tamid = S.tamid || {}; return S; },
    day(list, S) { const t = (S || hag.all()).today[list]; return t && t.d === isoToday() ? t : { d: isoToday(), off: [], on: [] }; },
    tamid(tool, list) { return (hag.own[tool] ? hag.own[tool].get(list) : (hag.all().tamid[list] || {})[tool]) || []; },
    // { שם: 'tamid' | 'today' | 'absent' } - מי לא משתתף, ולמה
    why(tool, list) {
      list = list || lists.name;
      const o = {}, t = hag.day(list), own = hag.own[tool];
      if (!(own && own.noAbsent && own.noAbsent(list))) absentToday(list).forEach(n => { if (!t.on.includes(n)) o[n] = 'absent'; });
      t.off.forEach(n => { o[n] = 'today'; });
      hag.tamid(tool, list).forEach(n => { o[n] = 'tamid'; });
      return o;
    },
    out(tool, list) { return new Set(Object.keys(hag.why(tool, list))); },
    here(tool, list) { const o = hag.out(tool, list), L = lists.of(list || lists.name); return ((L && L.names) || []).filter(n => !o.has(n)); },
    // how: '' = משתתף, 'today' = לא היום, 'tamid' = לא עד שמחזירים
    set(tool, list, names, how) {
      const S = hag.all(), t = hag.day(list, S), has = new Set(names), rest = a => a.filter(n => !has.has(n)), ab = absentToday(list);
      t.off = rest(t.off); t.on = rest(t.on);
      if (how === 'today') t.off.push(...names);
      if (!how) t.on.push(...names.filter(n => ab.has(n)));
      const today = isoToday(); Object.keys(S.today).forEach(l => { if (S.today[l].d !== today) delete S.today[l]; });
      S.today[list] = t;
      const was = hag.tamid(tool, list), now = rest(was).concat(how === 'tamid' ? names : []);
      if (hag.own[tool]) { if (was.length || now.length) hag.own[tool].set(list, now); }
      else { const T = S.tamid[list] = S.tamid[list] || {}; if (now.length) T[tool] = now; else delete T[tool]; if (!Object.keys(T).length) delete S.tamid[list]; }
      store.set(HK, S); hag.fire();
    },
    on(fn) { hag.subs.push(fn); },
    fire() { hag.subs.forEach(f => { try { f(); } catch (e) {} }); },
    text(tool, list) {
      list = list || lists.name;
      const L = lists.of(list), n = ((L && L.names) || []).length, h = hag.here(tool, list).length;
      return h === n ? '🙋 מי משתתף?' : '🙋 משתתפים ' + h + ' מתוך ' + n;
    },
    // החלון שבו מסמנים: לוחצים על שם, והוא יוצא. לחיצה נוספת מחזירה
    open(tool, list, done) {
      list = list || lists.name;
      // בתוך חלון קטן על הלוח הדיגיטלי: פותחים על כל הלוח, כדי שיהיה מקום לשמות
      if (mini && innerHeight < 460) { try { if (window.parent !== window && window.parent.K && window.parent.K.hagrala) return window.parent.K.hagrala.open(tool, list, done); } catch (e) {} }
      const names = [...new Set((lists.of(list) || { names: [] }).names)];
      if (!names.length) return toast('קודם מקלידים את שמות התלמידים ברשימה');
      let how = 'today';
      const d = dialog(`<h3>🙋 מי משתתף?</h3><p class="hg-p">לוחצים על מי שלא ישתתף. לחיצה נוספת מחזירה אותו.</p>
        <div class="hg-how"><div class="seg"><button data-h="today">רק היום</button><button data-h="tamid">תמיד</button></div><span class="muted small"></span></div>
        <div class="hg-names">${names.map((n, i) => `<button class="hg-n" data-i="${i}"><span data-heb>${esc(n)}</span><small></small></button>`).join('')}</div>
        <div class="row hg-end"><button class="btn gold" data-ok>✓ סיום</button><button class="btn ghost" data-all>↺ כולם משתתפים</button><b class="hg-c" aria-live="polite"></b></div>`);
      d.el.classList.add('hg-dlg');
      const q = s => d.el.querySelector(s), T = { today: 'היום', tamid: 'תמיד', absent: 'חסר' };
      const draw = () => {
        const o = hag.why(tool, list);
        d.el.querySelectorAll('.hg-n').forEach(b => { const y = o[names[b.dataset.i]]; b.classList.toggle('off', !!y); b.setAttribute('aria-pressed', !y); b.querySelector('small').textContent = y ? T[y] : ''; });
        d.el.querySelectorAll('[data-h]').forEach(b => { b.classList.toggle('on', b.dataset.h === how); b.setAttribute('aria-pressed', b.dataset.h === how); });
        q('.hg-how span').textContent = how === 'today' ? 'בכל ההגרלות של הכיתה. מחר הם חוזרים לבד.' : 'רק ' + hag.TOOLS[tool] + ', עד שתחזירו אותם.';
        const n = names.filter(x => o[x]).length;
        q('.hg-c').textContent = 'משתתפים ' + (names.length - n) + ' מתוך ' + names.length;
        q('[data-all]').disabled = !n;
      };
      d.el.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if ('ok' in b.dataset) return d.close();
        if (b.dataset.h) how = b.dataset.h;
        if (b.dataset.i) { const n = names[b.dataset.i]; hag.set(tool, list, [n], hag.why(tool, list)[n] ? '' : how); }
        if ('all' in b.dataset) hag.set(tool, list, Object.keys(hag.why(tool, list)), '');
        draw(); if (done) done();
      });
      draw(); setTimeout(() => q('[data-ok]').focus({ preventScroll: true }), 30);
    },
    // כפתור בכלי: פותח את החלון, ומראה כמה משתתפים. after = לעדכן את הכלי אחרי שינוי
    mount(btn, tool, after) {
      const draw = () => { btn.textContent = hag.text(tool); btn.classList.toggle('hg-some', hag.here(tool).length < lists.names.length); btn.hidden = !lists.names.length; };
      btn.dataset.hg = ''; btn.title = 'לסמן תלמידים שלא ישתתפו בהגרלה';
      btn.onclick = () => hag.open(tool);
      const all = () => { draw(); if (after) after(); };
      hag.on(all); lists.on(draw); window.addEventListener('focus', all); draw();
    }
  };
  // סימנו בחלון אחר, או שסימנו נוכחות בלוח
  window.addEventListener('storage', e => { if (e.key === HK || e.key === 'otzar_kita_shelanu_v2' || Object.values(hag.own).some(o => o.key === e.key)) hag.fire(); });

  /* ---------- סוג הכתב: דפוס, כתב עגול או כתב רש"י (הגופנים ב-klei.css) ---------- */
  const KTAV = 'otzar_ktav_v1';
  const ktav = {
    LIST: [['', 'דפוס'], ['agol', 'כתב עגול'], ['rashi', 'כתב רש"י']],
    fam: k => (k === 'agol' ? '"Ktav Agol",' : k === 'rashi' ? '"Ktav Rashi",' : '') + 'Assistant,Arial,sans-serif',
    // טוען את הגופן ומחכה לו (לפני מדידה או ציור)
    load: k => k && document.fonts ? document.fonts.load('600 40px ' + ktav.fam(k), 'אבג').catch(() => {}) : Promise.resolve(),
    // בחירה בראש הכלי. הכלי עצמו קובע ב-CSS אילו שמות משתנים: body[data-ktav] ...
    mount(tool) {
      const el = document.createElement('select'); el.className = 'k-ktav'; el.title = 'סוג הכתב של השמות על הלוח'; el.setAttribute('aria-label', 'סוג הכתב');
      el.innerHTML = ktav.LIST.map(x => `<option value="${x[0]}">✍️ ${esc(x[1])}</option>`).join('');
      const draw = () => { const v = store.get(KTAV, {})[tool] || ''; el.value = v; if (v) document.body.dataset.ktav = v; else delete document.body.dataset.ktav; ktav.load(v).then(() => window.dispatchEvent(new Event('resize'))); };
      el.onchange = () => { const all = store.get(KTAV, {}); if (el.value) all[tool] = el.value; else delete all[tool]; store.set(KTAV, all); draw(); };
      const h = document.querySelector('.k-head h1'); h.after(el);
      window.addEventListener('storage', e => { if (e.key === KTAV) draw(); });
      draw();
    }
  };

  /* ---------- הנושא של השבוע במאגר (פרשה, או מועד כשאין פרשה). '' = לא ידוע ---------- */
  async function hashavua() {
    try {
      const j = await (await fetch('/assets/data/luach.json')).json(), t = new Date(); t.setDate(t.getDate() + 6 - t.getDay());
      const s = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`, P = j.shabbatot[s] || [], m = j.moadim.find(x => x.start <= s && x.end >= s), R = window.MAAGAR.reshimot;
      return Object.keys(R).find(i => P.length ? P.some(p => R[i].t === 'פרשת ' + p) : m && (R[i].t.includes(m.name) || m.name.startsWith(R[i].t))) || '';
    } catch (e) { return ''; }
  }

  return { hashavua, $, esc, ktav, mini, store, sess, rnd, shuffle, snd, soundButton, toast, dialog, ask, lists, mountLists, ezor, ezorUrl, teacherPw, askPw, sideToggle, points: pts, yoman, isoToday, absentToday, hagrala: hag };
})();
