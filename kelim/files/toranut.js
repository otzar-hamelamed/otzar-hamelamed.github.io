// התורנים - הנתונים והחשבון, משותף לכלי "הגרלת תורנים" וללוח הדיגיטלי לכיתה.
// צריך לפניו: klei.js, ivri.js, mitztayen.js
//
// נשמר ב-otzar_toranim_v1. byList[רשימה] = {
//   jobs: [{ id, ic, name, n, kav }]   kav = תפקיד קבוע: ההגרלה לא נוגעת בו
//   רק התורנות קבועה, לא התלמיד: מי שיש לו תורנות קבועה משתתף בהגרלה של שאר התפקידים כמו כולם, והתורנות הקבועה לא נספרת לו
//   out: [שמות שלא משתתפים בהגרלה], count: { שם: כמה פעמים היה תורן }
//   base: { שם: תוספת לחשבון של ההגרלה }   למי שהצטרף באמצע, כדי שלא ייבחר שבוע אחרי שבוע עד שישיג את כולם
//   last: { date, iso, week, jobs: [{ id, name, who: [שמות], fix: [מי מהם קבוע] }], cnt: [מי נספר השבוע], d: { תאריך: { 'תפקיד|שם': נקודות } }, note,
//           was: [מי שהיה תורן בתחילת השבוע והוחלף בהגרלה], tried: { שם: כמה פעמים עלה בהגרלה שבוטלה } }
//   hist: [השבועות הקודמים, כמו last]
// }
window.TORANUT = (function () {
  'use strict';
  const { store, lists } = K, I = IVRI;
  const KEY = 'otzar_toranim_v1';
  const GUESS = [[/לוח/,'🧽'],[/סדר|ניקיון|טאטוא|רצפה/,'🧹'],[/דפים|חוברות/,'📄'],[/צמח|עציץ|השק/,'🪴'],[/אור|חשמל/,'💡'],[/חלון|דלת/,'🚪'],[/ספר|סידור|חומש/,'📚'],[/אוכל|ארוחה|פירות/,'🍎'],[/מים|נטיל/,'💧'],[/פח|אשפה/,'🗑️'],[/כיסא|שולחן|ספסל/,'🪑'],[/צלצול|פעמון/,'🔔'],[/מזגן/,'❄️'],[/ציוד/,'📦']];
  const guess = n => (GUESS.find(g => g[0].test(n)) || [0,'⭐'])[1];
  const uid = () => 'j' + Date.now().toString(36) + Math.floor(K.rnd() * 1e6).toString(36);
  const today = () => I.iso(I.today()), sun = (d, w) => I.iso(I.addDays(MZ.sunday(d), 7 * (w || 0)));

  const EN = window.SAFA ? SAFA.lines : s => s;   // האתר באנגלית: גם הרשימה המוכנה
  const DEF = () => ({ jobs: EN('ניקוי הלוח\nסדר בכיתה = 2\nחלוקת דפים\nהשקיית הצמחים\nאחראי חלונות ואור'), byList: {} });
  let S = Object.assign(DEF(), store.get(KEY, {}));
  // הלוח הדיגיטלי והכלי יכולים להיות פתוחים יחד: קוראים מחדש, כדי שאחד לא ימחק את מה שהשני שמר
  const reload = () => { S = Object.assign(DEF(), store.get(KEY, {})); };
  const save = () => store.set(KEY, S);
  const fromText = t => t.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = /^(.+?)\s*=\s*(\d+)$/.exec(l), name = m ? m[1] : l; return { id: uid(), ic: guess(name), name, n: m ? Math.max(1, Math.min(9, +m[2])) : 1 }; });
  function L(list) {
    list = list || lists.name;
    const st = S.byList[list] || (S.byList[list] = { count: {}, last: null });
    st.count = st.count || {};
    // מה שנשמר לפני גרסה 1.37: רשימת התפקידים הייתה טקסט אחד, ולהגרלה היה רק תאריך עברי
    if (!st.jobs) st.jobs = fromText(S.jobs);
    const w = st.last;
    if (w && !w.week) {
      let i = 0; while (i < 400 && I.text(I.addDays(I.today(), -i)) !== w.date) i++;
      const d = I.addDays(I.today(), i < 400 ? -i : -7);
      w.iso = I.iso(d); w.week = sun(d); w.d = {};
      w.cnt = w.counted ? w.jobs.flatMap(j => j.who) : []; delete w.counted;
      w.jobs.forEach(j => { const c = st.jobs.find(x => x.name === j.name); j.id = c ? c.id : uid(); j.fix = []; });
      save();   // המזהים החדשים של התפקידים נשארים אותו דבר גם בקריאה הבאה
    }
    return st;
  }
  // "מי משתתף" (K.hagrala): מי שלא משתתף קבוע נשמר כאן, ב-out. בהגרלה לשבוע הבא לא מסתכלים מי חסר היום
  K.hagrala.own.toranim = {
    key: KEY,
    get: list => { reload(); return L(list).out || []; },
    set: (list, names) => { reload(); L(list).out = names; save(); },
    noAbsent: list => { reload(); return target(list) !== sun(I.today()); }
  };
  const jobOf = (w, c) => w && w.jobs.find(j => j.id === c.id);
  // w = השבוע שבו סופרים (בלי w: השבוע הפתוח)
  function uncount(n, w) { const st = L(), c = (w || st.last).cnt = (w || st.last).cnt || [], i = c.indexOf(n); if (i < 0) return; c.splice(i, 1); if (st.count[n] > 0) st.count[n]--; }
  function countIn(n, w) { const st = L(); w = w || st.last; (w.cnt = w.cnt || []).push(n); st.count[n] = (st.count[n] || 0) + 1; }
  // המקום של n בתפקיד j קבוע (כל התפקיד, או רק הוא)
  const fixIn = (j, n) => !!(L().jobs.find(c => c.id === j.id) || {}).kav || (j.fix || []).includes(n);
  // n ירד מתפקיד: מורידים מהספירה רק אם זה היה תפקיד שנספר, ולא תורנות אחרת שנשארה לו
  function dropped(n, w) { if ((w.cnt || []).filter(x => x === n).length > w.jobs.filter(j => j.who.includes(n) && !fixIn(j, n)).length) uncount(n, w); }
  // השבוע הפתוח. עבר שבוע ולא הגרילו: השבוע הקודם נשמר בהיסטוריה, ואותם תורנים ממשיכים לשבוע חדש
  function open(week) {
    const st = L(), w = st.last, now = week || (w && w.week > sun(I.today()) ? w.week : sun(I.today()));
    if (w && w.week === now) return w;
    if (w) { st.hist = (st.hist || []).concat(w).slice(-60); }
    st.last = { date: I.text(I.today()), iso: today(), week: now, jobs: st.jobs.map(c => { const j = jobOf(w, c); return { id: c.id, name: c.name, who: j ? j.who.slice() : [], fix: j ? (j.fix || []).slice() : [] }; }), cnt: [], d: {}, note: '' };
    // מי שממשיך לשבוע נוסף - נספר לו גם השבוע הזה (קבועים לא נספרים)
    if (w) st.last.jobs.forEach(j => { const c = st.jobs.find(x => x.id === j.id); if (!c.kav) j.who.forEach(n => { if (!j.fix.includes(n)) countIn(n); }); });
    return st.last;
  }
  // אחרי שינוי ברשימת התפקידים: התורנים של השבוע מתיישרים לפיה
  function align() {
    const st = L(), w = st.last; if (!w) return;
    const had = w.jobs.flatMap(j => j.who);
    w.jobs = st.jobs.map(c => { const j = jobOf(w, c) || { id: c.id, who: [], fix: [] }; j.name = c.name; j.who = j.who.slice(0, c.n); j.fix = (j.fix || []).filter(n => j.who.includes(n)); return j; });
    // תלמיד יכול להיות בכמה תפקידים, ולכן בודקים כל מקום שירד בנפרד
    w.jobs.flatMap(j => j.who).forEach(n => { had.splice(had.indexOf(n), 1); }); had.forEach(n => dropped(n, w));
  }
  const isFix = (c, n) => !!c.kav || ((jobOf(L().last, c) || {}).fix || []).includes(n);
  // קבוע או בהגרלה: n = רק התורן הזה, בלי n = כל התפקיד. מה שנעשה קבוע יורד מהספירה של השבוע, ומה שחוזר להגרלה נספר
  function setFix(c, n) {
    const w = n ? open() : L().last, live = w && w.week >= sun(I.today());
    let j = jobOf(w, c); if (!j && n) return;
    const who = !j ? [] : n ? [n] : j.who.slice(), was = who.filter(x => fixIn(j, x));
    if (n) j.fix = (j.fix || []).includes(n) ? j.fix.filter(x => x !== n) : (j.fix || []).concat(n); else c.kav = !c.kav;
    if (live) who.forEach(x => { const f = fixIn(j, x); if (f && !was.includes(x)) dropped(x, w); else if (!f && was.includes(x)) countIn(x, w); });
    save();
  }

  /* ---------- הגרלה ---------- */
  // לאיזה שבוע מגרילים: השבוע. ביום חמישי והלאה, אם כבר יש תורנים לשבוע הזה - לשבוע הבא
  function target(list) {
    const w = L(list).last, now = sun(I.today()), next = sun(I.today(), 1), wd = I.today().getDay();
    if (w && w.week > now) return w.week;
    if (w && w.week === now && w.iso === today()) return now;
    // מי שמגריל כל יום (גם אתמול הגריל מחדש): גם ביום חמישי זו הגרלה להיום
    if (wd === 4 && w && w.week === now && (w.was || []).length && w.iso === I.iso(I.addDays(I.today(), -1))) return now;
    return wd >= 5 || (wd === 4 && w && w.week === now) ? next : now;
  }
  // כבר יש תורנים לשבוע הזה מיום אחר: קודם שואלים את המורה
  const again = () => { const w = L().last; return !!w && w.week === target() && w.iso !== today(); };
  // מחזיר { err } או { pool: מי השתתף, away: מי לא נכנס כי הוא חסר היום }
  function draw() {
    const why = K.hagrala.why('toranim');   // לפני L(): הוא קורא מחדש את מה שנשמר
    const st = L(), names = lists.names;
    if (!names.length) return { err: 'קודם מקלידים את שמות התלמידים ברשימה' };
    if (!st.jobs.length) return { err: 'קודם מוסיפים תפקיד' };
    if (st.jobs.every(c => c.kav)) return { err: 'כל התפקידים מסומנים "קבוע". כדי להגריל, מחזירים לפחות תפקיד אחד ל"בהגרלה".' };
    // גם מי שיש לו תורנות קבועה משתתף בהגרלה
    // מי שסומן שלא משתתף, או שחסר היום, לא נכנס להגרלה של השבוע הזה. הוא נשאר ראשון בתור לפעם הבאה
    const pool = names.filter(n => !why[n]), away = names.filter(n => why[n] === 'absent');
    if (!pool.length) return { err: 'אין אף תלמיד שמשתתף בהגרלה' };
    const wk = target(), again = st.last && st.last.week === wk;
    // הגרלה חוזרת באמצע השבוע: התורנים הקודמים כבר היו תורנים לפחות יום אחד, ולכן התורנות שלהם נשארת בספירה
    const served = again && today() > (st.last.iso > wk ? st.last.iso : wk);
    const w = open(wk);
    align();
    // המקומות שמתפנים להגרלה. מה שנספר עליהם = gone, והשאר (תורנות אחרת של אותו תלמיד) נשאר
    const stay = w.cnt.slice(), gone = [];
    w.jobs.forEach(j => { j.who.forEach(n => { const i = fixIn(j, n) ? -1 : stay.indexOf(n); if (i >= 0) gone.push(...stay.splice(i, 1)); }); });
    if (served) { w.was = (w.was || []).concat(gone); w.tried = {}; }
    else {
      // ההגרלה הקודמת מתבטלת: מורידים אותה מהספירה, וזוכרים מי עלה בה כדי שהפעם יעלו אחרים
      gone.forEach(n => uncount(n));
      if (again) { w.tried = w.tried || {}; gone.forEach(n => { w.tried[n] = (w.tried[n] || 0) + 1; }); }
    }
    w.date = I.text(I.today()); w.iso = today(); w.cnt = stay;
    st.jobs.forEach(c => { if (!c.kav) { const j = jobOf(w, c); j.who = j.who.filter(n => j.fix.includes(n)); } });
    // חלוקה שווה: תמיד בוחרים ממי שהיה תורן הכי מעט פעמים, וכך אף תלמיד לא מקבל יותר מתורנות אחת מעל האחרים.
    // בשוויון: קודם מי שלא עלה בהגרלה שבוטלה עכשיו, אחר כך מי שלא היה תורן בשבועות האחרונים, ואחר כך בגורל.
    const c = st.count, base = st.base = st.base || {}, eff = n => (c[n] || 0) + (base[n] || 0);
    // מי שרחוק מאחור (תלמיד חדש, מי שחזר להגרלה, שם שהשתנה) מתקרב לשאר, כדי שלא ייבחר כל שבוע מחדש
    const mid = pool.map(eff).sort((a, b) => a - b)[Math.floor(pool.length / 2)];
    pool.forEach(n => { if (eff(n) < mid - 1) base[n] = mid - 1 - (c[n] || 0); });
    const seats = st.jobs.reduce((t, j) => t + (j.kav ? 0 : j.n), 0), back = Math.max(1, Math.floor(pool.length / seats / 2));
    const late = new Set((st.hist || []).slice(-back).concat(w).flatMap(x => (x === w ? [] : x.jobs.flatMap(j => j.who.filter(n => !fixIn(j, n)))).concat(x.was || []))), tried = w.tried || {};
    const order = () => K.shuffle(pool).sort((a, b) => eff(a) - eff(b) || (tried[a] || 0) - (tried[b] || 0) || late.has(a) - late.has(b));
    st.jobs.forEach(cf => {
      if (cf.kav) return;
      const j = jobOf(w, cf);
      while (j.who.length < cf.n) {
        const used = new Set(w.jobs.flatMap(o => o.who.filter(x => !fixIn(o, x))));
        // קודם מי שעוד לא קיבל תפקיד בהגרלה השבוע (תורנות קבועה לא מונעת); רק כשיש יותר תפקידים מתלמידים - תלמיד מקבל עוד אחד
        const n = order().find(x => !used.has(x) && !j.who.includes(x)) || order().find(x => !j.who.includes(x));
        if (!n) break;
        j.who.push(n); countIn(n);
      }
    });
    save();
    return { pool, away };
  }

  /* ---------- בחירת תורן ביד, או החלפה ---------- */
  // shown = השבוע שרואים עכשיו, cur = התורן שמחליפים (או ריק), get = השבוע שבו רושמים
  function pick(shown, id, cur, get, after) {
    const esc = K.esc, c0 = L().jobs.find(x => x.id === id) || jobOf(shown, { id }); if (!c0) return;
    if (!lists.names.length) return K.toast('קודם מקלידים את שמות התלמידים ברשימה');
    const busy = {}, away = K.absentToday(); ((shown || {}).jobs || []).forEach(x => x.who.forEach(n => { busy[n] = (busy[n] ? busy[n] + ', ' : '') + x.name; }));
    const d = K.dialog(`<h3>${esc(c0.ic || guess(c0.name))} ${esc(c0.name)} - מי התורן?</h3><div class="kitot">${lists.names.map(n => `<button class="btn ${n === cur ? 'gold' : 'ghost'}" data-n="${esc(n)}"${busy[n] && n !== cur ? ` title="כבר תורן: ${esc(busy[n])}"` : ''}>${esc(n)}${busy[n] && n !== cur ? ' •' : ''}${away.has(n) ? ' <small class="muted">(חסר)</small>' : ''}</button>`).join('')}</div>
      <p class="muted small">• = כבר יש לו תפקיד השבוע. אפשר לתת לו עוד אחד</p><div class="row">${cur ? '<button class="btn ghost" data-n="">להשאיר ריק</button>' : ''}<button class="btn ghost" data-no>ביטול</button></div>`);
    d.el.classList.add('mz-mid');
    d.el.onclick = e => {
      if (e.target.closest('[data-no]')) return d.close();
      const b = e.target.closest('[data-n]'); if (!b) return;
      const n = b.dataset.n; if (n === (cur || '')) return d.close();
      reload();
      const w = get(), c = L().jobs.find(x => x.id === id) || {};
      let j = w.jobs.find(x => x.id === id); if (!j) { j = { id, name: c0.name, who: [], fix: [] }; w.jobs.push(j); }
      j.fix = j.fix || [];
      const at = cur ? j.who.indexOf(cur) : j.who.length;
      if (at < 0) return d.close();   // בינתיים הוחלף בחלון אחר
      if (n && j.who.includes(n)) return K.toast('הוא כבר תורן בתפקיד הזה');
      d.close();
      const wasFix = j.fix.includes(cur);
      if (cur) { j.who.splice(at, 1); j.fix = j.fix.filter(x => x !== cur); dropped(cur, w); }
      if (n) { j.who.splice(at, 0, n); if (wasFix) j.fix.push(n); else if (!c.kav) countIn(n, w); }
      save(); after(n);
    };
  }

  // נקודה לתורן: לשבוע w. d = 1 או -1. מחזיר false אם אין מה להוריד
  function give(w, c, who, d) {
    const t = today(), D = w.d = w.d || {};
    who = who.filter(n => d > 0 || MZ.ptsOf(w, c.id, n) > 0);
    if (!who.length) return false;
    who.forEach(n => {
      const k = c.id + '|' + n, day = d > 0 || (D[t] || {})[k] ? t : Object.keys(D).reverse().find(x => D[x][k]);
      D[day] = D[day] || {}; D[day][k] = (D[day][k] || 0) + d; if (!D[day][k]) delete D[day][k];
    });
    save();
    who.forEach(n => K.points.add(n, d, { m: '@toranut', label: c.name }));
    return true;
  }

  /* ---------- בשביל הלוח הדיגיטלי ---------- */
  // התורנים של השבוע הזה. ביום חמישי או שישי, אחרי שכבר הגרילו לשבוע הבא, השבוע הזה כבר נמצא בהיסטוריה
  function week(list) {
    const st = L(list), w = st.last, t = sun(I.today());
    if (!w || w.week <= t) return w;
    return (st.hist || []).find(x => x.week === t) || w;
  }
  // מה להראות: { week, isNew (עוד לא הגרילו השבוע), next (כבר הגרילו לשבוע הבא), jobs: [{ id, ic, name, who: [{ name, pts }] }] }
  function view(list) {
    reload();
    const st = L(list), w = week(list); if (!w) return null;
    const t = sun(I.today()), isNew = w.week < t;
    return {
      week: isNew ? t : w.week, isNew, next: st.last !== w, ahead: w.week > t,
      jobs: w.jobs.map(j => ({ c: st.jobs.find(x => x.id === j.id) || {}, j })).map(({ c, j }) => ({ id: j.id, name: j.name, ic: c.ic || guess(j.name), n: Math.max(c.n || 1, j.who.length), who: j.who.map(n => ({ name: n, pts: isNew ? 0 : MZ.ptsOf(w, j.id, n) })) }))
    };
  }
  // השבוע שבו רושמים מה שעושים בלוח: זה שמופיע בו. אם התחיל שבוע חדש - פותחים אותו
  const live = () => { const w = week(); return w && w.week >= sun(I.today()) ? w : open(); };
  // נקודה מתוך הלוח, לרשימה הפתוחה
  function point(id, who, d) {
    reload();
    let w = week(); if (!w) return false;
    if (w.week < sun(I.today())) { if (d < 0) return false; w = live(); }
    const j = w.jobs.find(x => x.id === id); if (!j) return false;
    return give(w, j, who.filter(n => j.who.includes(n)), d);
  }

  const replace = (id, cur, after) => { reload(); pick(week(), id, cur, live, after); };
  const note = list => { reload(); const w = week(list); return w && w.week >= sun(I.today()) ? w.note || '' : ''; };
  const setNote = v => { reload(); live().note = v; save(); };
  // העתק של כל מה שנשמר לרשימה, בשביל "ביטול"
  const snap = list => { reload(); return JSON.stringify(S.byList[list] || null); };
  const restore = (list, j) => { reload(); const v = JSON.parse(j); if (v) S.byList[list] = v; else delete S.byList[list]; save(); };

  return { KEY, get S() { return S; }, reload, save, L, jobOf, open, align, isFix, setFix, again, draw, pick, give, guess, uid, today, sun, view, point, replace, note, setNote, snap, restore };
})();
