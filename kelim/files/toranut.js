// התורנים - הנתונים והחשבון, משותף לכלי "הגרלת תורנים" וללוח הדיגיטלי לכיתה.
// צריך לפניו: klei.js, ivri.js, mitztayen.js
//
// נשמר ב-otzar_toranim_v1. byList[רשימה] = {
//   jobs: [{ id, ic, name, n, kav }]   kav = תפקיד קבוע: ההגרלה לא נוגעת בו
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

  const DEF = () => ({ jobs: 'ניקוי הלוח\nסדר בכיתה = 2\nחלוקת דפים\nהשקיית הצמחים\nאחראי חלונות ואור', byList: {} });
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
  const jobOf = (w, c) => w && w.jobs.find(j => j.id === c.id);
  function uncount(n) { const st = L(), c = st.last.cnt = st.last.cnt || [], i = c.indexOf(n); if (i < 0) return; c.splice(i, 1); if (st.count[n] > 0) st.count[n]--; }
  function countIn(n) { const st = L(); (st.last.cnt = st.last.cnt || []).push(n); st.count[n] = (st.count[n] || 0) + 1; }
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
      jobs: w.jobs.map(j => ({ id: j.id, name: j.name, ic: (st.jobs.find(c => c.id === j.id) || { ic: guess(j.name) }).ic, who: j.who.map(n => ({ name: n, pts: isNew ? 0 : MZ.ptsOf(w, j.id, n) })) }))
    };
  }
  // נקודה מתוך הלוח, לרשימה הפתוחה
  function point(id, who, d) {
    reload();
    let w = week(); if (!w) return false;
    if (w.week < sun(I.today())) { if (d < 0) return false; w = open(); }
    const j = w.jobs.find(x => x.id === id); if (!j) return false;
    return give(w, j, who.filter(n => j.who.includes(n)), d);
  }

  return { KEY, get S() { return S; }, reload, save, L, jobOf, open, uncount, countIn, give, guess, uid, today, sun, view, point };
})();
