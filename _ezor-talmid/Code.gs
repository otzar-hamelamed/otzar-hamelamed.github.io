/** @OnlyCurrentDoc */
/**
 * אוצר המלמד - אזור תלמיד
 * -----------------------
 * הקוד הזה מחובר לגיליון גוגל של המורה, ושומר בו את התלמידים, המשימות והתוצאות.
 * הנתונים נשארים רק בגיליון הזה. האתר רק שולח ומקבל דרך הקוד.
 *
 * הפעלה ראשונה: בוחרים למעלה את הפעולה hachana ולוחצים Run (הפעלה).
 */

var DEFAULT_PW = 'להחליף';

// נקודות
var P_RIGHT = 10;      // תשובה נכונה
var P_STAR = 5;        // כל כוכב
var P_FIX = 5;         // שאלה שתוקנה בתרגול הטעויות
var P_TOOL = 30;       // סיום משימה בתוכנה מהאתר (כשהאתר זיהה סיום, או משימת צפייה במצגת/סרטון)
var P_MANUAL = 10;     // התלמיד לחץ "סיימתי" בעצמו בתוכנה, בלי שהאתר זיהה סיום
var P_KITA = 10;       // כל נקודה ב"לוח הנקודות" שבכלים למלמד
var STAGE_SIZE = 5;    // כשלא כתוב שלב: כל 5 שאלות הן שלב
var P_YOM = 10;        // שאלת היום: תשובה נכונה בניסיון הראשון (בשני: חצי)
var P_CHAZARA = 5;     // אתגר חזרה: כל שאלה שעונים נכון
var P_OMER = 5;        // ספירת העומר: כל יום שהתלמיד סימן (המורה יכול לשנות בהגדרות)

// אבטחה
var ST_FAILS = 5;      // אחרי כמה סיסמאות שגויות הכניסה של אותו תלמיד ננעלת
var ST_LOCK = 900;     // לכמה זמן (שניות)
var MIN_VIEW = 20, MIN_MANUAL = 30;   // כמה שניות לפחות בכל שלב: צפייה במצגת, "סיימתי" בלי זיהוי. (משחק שהאתר זיהה: בהגדרות)

var HEADERS = {
  'תלמידים': ['שם משתמש', 'סיסמה', 'שם', 'כיתה', 'רמה (1 קל / 2 רגיל / 3 מתקדם)'],
  'משימות': ['קוד', 'שם המשימה', 'הסבר לתלמיד', 'למי (כיתה / שמות משתמש / כולם)', 'פעילה', 'תאריך הגשה', 'קישור לתוכנה באתר (לא חובה)', 'נושא (לא חובה)', 'מותר ללחוץ "סיימתי" (כן/לא)', 'כמה נקודות המשימה שווה (ריק = לבד)', 'כמה כוכבים לכל היותר (ריק = לבד)'],
  'שאלות': ['קוד משימה', 'שאלה', 'תשובה נכונה', 'תשובה שגויה 1', 'תשובה שגויה 2', 'תשובה שגויה 3', 'שלב (לא חובה)', 'סוג (לא חובה: פתוחה / התאמה / סדר)', 'רמה (לא חובה: 1 קל / 2 רגיל / 3 מתקדם)'],
  'תוצאות': ['מזהה', 'תאריך', 'שם משתמש', 'שם', 'כיתה', 'קוד משימה', 'שם המשימה', 'נכונות', 'מתוך', 'אחוז', 'זמן (שניות)', 'סוג', 'כוכבים', 'נקודות'],
  'תשובות': ['מזהה', 'שם משתמש', 'קוד משימה', 'מספר שאלה', 'שאלה', 'תשובת התלמיד', 'התשובה הנכונה', 'נכון', 'זמן (שניות)'],
  'הגדרות': ['הגדרה', 'ערך', 'הסבר'],
  'נקודות כיתה': ['תאריך', 'שם משתמש', 'שם', 'כיתה', 'נקודות', 'מאיפה'],
  'דרגות': ['מכמה נקודות', 'שם הדרגה', 'סמל'],
  'הצטיינויות': ['שם', 'סמל', 'על מה (נקודות / כוכבים / משימות / משימות בלי טעויות / נקודות כיתה)', 'כמה'],
  'קבצים פרטיים': ['מזהה בדרייב', 'שם', 'למי (כיתה / שמות משתמש / כולם)', 'גלוי (כן/לא)', 'תאריך', 'סוג', 'גודל'],
  'קבצים שנשלחו': ['מזהה', 'תאריך', 'שם השולח', 'טלפון', 'תלמיד', 'הסבר', 'שם הקובץ', 'קישור בדרייב', 'טופל']
};

var T_FULL = 'שאלות', T_FIX = 'תיקון טעויות', T_TOOL = 'תוכנה';

/* ---------- הכנת הגיליון ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('אוצר המלמד').addItem('הכנת הגיליון', 'hachana').addToUi();
}

function hachana() {
  var ss = gilayon();
  Object.keys(HEADERS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    // שורת הכותרות תמיד מעודכנת (גם בגיליון ישן)
    sh.getRange(1, 1, 1, HEADERS[name].length).setValues([HEADERS[name]])
      .setFontWeight('bold').setBackground('#f5e8c4');
    sh.setFrozenRows(1);
    try { sh.setRightToLeft(true); } catch (e) {}
  });
  // עמודות שנשמרות כטקסט (כדי שסיסמה 0123 לא תהפוך ל-123, ותאריך לא ישתנה)
  ss.getSheetByName('תלמידים').getRange('A:E').setNumberFormat('@');
  ss.getSheetByName('משימות').getRange('A:K').setNumberFormat('@');
  ss.getSheetByName('שאלות').getRange('A:I').setNumberFormat('@');
  ss.getSheetByName('תוצאות').getRange('A:G').setNumberFormat('@');
  ss.getSheetByName('תשובות').getRange('A:G').setNumberFormat('@');

  var t = ss.getSheetByName('תלמידים');
  if (t.getLastRow() === 1) t.appendRow(['talmid1', '1234', 'תלמיד לדוגמה', 'ג']);
  var m = ss.getSheetByName('משימות');
  if (m.getLastRow() === 1) {
    m.appendRow(['dugma', 'משימה לדוגמה', 'משימה קצרה כדי לראות איך זה עובד', 'כולם', 'כן', '', '', 'חשבון']);
    m.appendRow(['borcha', 'חדר בריחה לדוגמה', 'משימה מתוך תוכנה באתר', 'כולם', 'כן', '', 'https://otzar-hamelamed.github.io/kelim/escape-toldot/', 'פרשת שבוע']);
  }
  var s = ss.getSheetByName('שאלות');
  if (s.getLastRow() === 1) {
    s.appendRow(['dugma', 'כמה זה 3 + 4?', '7', '6', '8', '12', '1']);
    s.appendRow(['dugma', 'כמה ימים יש בשבוע?', '7', '5', '6', '10', '1']);
    s.appendRow(['dugma', 'כתבו במספרים: עשר', '10', '', '', '', '2']);
    s.appendRow(['dugma', 'כמה זה 2 + 2?', '4', '3', '5', '22', '2']);
  }
  var h = ss.getSheetByName('הגדרות');
  if (h.getLastRow() === 1) h.appendRow(['סיסמת מורה', DEFAULT_PW, 'הסיסמה לכניסת מורה באתר. חובה להחליף!']);
  var dr = ss.getSheetByName('דרגות');
  if (dr.getLastRow() === 1) dr.getRange(2, 1, DEF_LEVELS.length, 3).setValues(DEF_LEVELS);
  var hz = ss.getSheetByName('הצטיינויות');
  if (hz.getLastRow() === 1) hz.getRange(2, 1, DEF_BADGES.length, 4).setValues(DEF_BADGES);
  hachanaExtra(ss);

  ['Sheet1', 'גיליון1', 'גיליון 1'].forEach(function (n) {
    var d = ss.getSheetByName(n);
    if (d && d.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(d);
  });
}

/* ---------- חיבור לאתר ---------- */

function doGet() {
  return ContentService.createTextOutput('אוצר המלמד - אזור תלמיד מחובר ופועל ✓');
}

function doPost(e) {
  var out;
  EZ_CACHE = null;
  ezorSet_(0);
  try {
    var req = JSON.parse(e.postData.contents);
    var fn = ACTIONS.hasOwnProperty(req.action) ? ACTIONS[req.action] : null;
    // לאיזה אזור הבקשה שייכת: 0 = האזור הראשי, 1 עד 5 = אזור של מורה אחר (ראו למטה "אזורי מורים")
    if (fn) ezorSet_(ezorOf(req));
    if (EZOR || EZ_U_ACTIONS.concat('shlichaLamenahel').indexOf(req.action) >= 0) req = bliNuscha(req);
    out = fn ? fn(req) : { ok: false, error: 'פעולה לא מוכרת' };
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  } finally {
    ezorSet_(0);
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

var ACTIONS = {
  // כניסת תלמיד: המשימות שלו וההתקדמות שלו
  login: function (req) {
    var st = student(req);
    var res = rows('תוצאות').map(resultObj);
    var bonus = bonusMap();
    var set = settings();
    // אישור למכשיר הזה: מי שכבר בפנים לא נתקע אם מישהו אחר ינסה סיסמאות על השם שלו
    var tok = Utilities.getUuid();
    CacheService.getScriptCache().put('st_ok_' + tok, norm(st.u), 21600);
    return { ok: true, t: tok, ezor: !EZOR ? 0 : ezorPatuach() ? 2 : 1, name: st.name, kita: st.kita, today: today(), tasks: tasksFor(st, res), progress: progressOf(st.u, res, bonus), rank: levelsData(), files: filesFor(st),
      msgs: msgsFor(st), goals: goalsFor(st, res, bonus), top: topFor(st, res, bonus, set), mivtzaim: mivtzaimFor(st), sheelot: sheelotFor(st),
      yom: yomFor(st, set), chazara: chazaraCount(st, set), omer: omerFor(st, set), choker: chokerOf(st, bonus, set) };
  },

  // פתיחת משימה: השאלות (בלי התשובות הנכונות) לפי שלבים, או קישור לתוכנה
  task: function (req) {
    var st = student(req);
    var task = findTask(st, req.kod);
    var base = { ok: true, kod: task.kod, shem: task.shem, hesber: task.hesber };
    var all = questions(task.kod, st.lvl);
    // משימה בתוכנה: קודם התוכנה, ואחריה (אם יש) שאלות ביקורת
    if (task.tool && req.part !== 'questions') {
      base.tool = task.tool; base.manual = task.manual; base.checkQ = all.length;
      // רושמים מתי התחיל, כדי שסיום ייחשב רק אחרי זמן סביר
      CacheService.getScriptCache().put(startKey(st, task), String(Date.now()), 21600);
      base.minGame = minGame();
      return base;
    }
    var only = onlyList(req.only, Q_MAX_I);
    var qs = all.map(function (q) {
      var o = { i: q.i, q: q.q, stage: only ? 0 : q.stage, options: null };
      if (q.kind === K_OPEN) o.type = 'open';
      else if (q.kind === K_MATCH) { o.type = 'match'; o.left = q.pairs.map(function (p) { return p[0]; }); o.right = mixed(q.pairs.map(function (p) { return p[1]; })); }
      else if (q.kind === K_ORDER) { o.type = 'order'; o.items = mixed(q.items); }
      else if (q.wrong.length) o.options = shuffle([q.right[0]].concat(q.wrong));
      return o;
    }).filter(function (q) { return !only || only.indexOf(q.i) >= 0; });
    if (!qs.length) throw new Error('אין עדיין שאלות במשימה הזאת');
    base.questions = qs;
    base.stages = only ? ['תיקון טעויות'] : stageNames(all);
    base.fix = !!only;
    return base;
  },

  // בדיקת שלב באמצע משימה (לא נשמר). מחזיר רק נכון או לא נכון. התשובות הנכונות נשלחות רק אחרי ההגשה
  check: function (req) {
    var st = student(req);
    var task = findTask(st, req.kod);
    var all = byIndex(questions(task.kod, st.lvl));
    var out = (req.answers || []).map(function (a) {
      var q = all[a.i];
      if (!q) return null;
      if (q.kind === K_OPEN) return { i: a.i, ok: false, pending: true };
      return { i: a.i, ok: isRight(q, a.a) };
    }).filter(Boolean);
    return { ok: true, results: out };
  },

  // הגשת משימה: בדיקה, שמירה בגיליון והחזרת התוצאה
  submit: function (req) {
    var st = student(req);
    var task = findTask(st, req.kod);
    var ss = gilayon();
    var id = Utilities.getUuid().slice(0, 8);
    var date = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm');
    var before = progressOf(st.u, rows('תוצאות').map(resultObj), bonusMap());
    var totalSec = Math.max(0, Math.round(Number(req.total) || 0));
    var row, details = [], stars = 0, points = 0, correct = 0, of = 0, type;

    if (task.tool && req.part !== 'questions') {
      if (!req.auto && !task.manual && !questions(task.kod, st.lvl).length) throw new Error('במשימה הזאת צריך לסיים את התוכנה עד הסוף');
      checkTime(st, task, !!req.auto);
      type = T_TOOL;
      stars = clamp(Math.round(Number(req.stars) || 0), 0, 3);
      points = req.auto ? P_TOOL + P_STAR * stars : (steps(task).every(isViewStep) ? P_TOOL : P_MANUAL);
      correct = 1; of = 1;
      var done = (req.done || []).slice(0, 20).map(function (x) { return String(x).slice(0, 60); }).join(', ');
      var note = req.auto ? 'זוהה סיום' + (done ? ': ' + done : '') : (task.manual ? 'סימן שסיים' : 'עבר לשאלות');
      row = [id, date, st.u, st.name, st.kita, task.kod, task.shem, note, '', 100, totalSec, type, stars, points];
    } else {
      var all = questions(task.kod, st.lvl);
      var only = onlyList(req.only, Q_MAX_I);
      var ans = {};
      (req.answers || []).forEach(function (a) { ans[a.i] = a; });
      var sum = 0, byStage = {};
      all.forEach(function (q) {
        var i = q.i;
        if (only && only.indexOf(i) < 0) return;
        var a = ans[i] || { a: '', sec: 0 };
        var given = String(a.a == null ? '' : a.a).slice(0, q.kind === K_OPEN ? 3000 : 1000);
        var sec = Math.max(0, Math.round(Number(a.sec) || 0));
        sum += sec;
        // שאלה פתוחה: לא נבדקת עכשיו. המורה יסמן נכון/לא נכון בכניסת המורה
        if (q.kind === K_OPEN) {
          details.push({ i: i, n: i + 1, q: q.q, a: given, right: OPEN_MARK + (q.right[0] || ''), ok: false, pending: true, sec: sec, stage: q.stage });
          return;
        }
        var ok = isRight(q, given);
        if (ok) correct++;
        of++;
        var sg = byStage[q.stage] = byStage[q.stage] || { right: 0, total: 0 };
        sg.total++; if (ok) sg.right++;
        details.push({ i: i, n: i + 1, q: q.q, a: given, right: q.show, ok: ok, sec: sec, stage: q.stage });
      });
      if (totalSec < sum) totalSec = sum;
      var stageStars = [];
      if (only) {
        type = T_FIX;
        points = 0;   // תרגול בלבד
      } else {
        type = T_FULL;
        Object.keys(byStage).forEach(function (k) { stageStars[k] = starsFor(byStage[k].right, byStage[k].total); stars += stageStars[k]; });
        points = P_RIGHT * correct + P_STAR * stars;
      }
      var pct = of ? Math.round(100 * correct / of) : 0;
      row = [id, date, st.u, st.name, st.kita, task.kod, task.shem, correct, of, pct, totalSec, type, stars, points];
    }

    // המורה קבע כמה נקודות וכוכבים המשימה שווה, ומבצע שפועל עכשיו
    var sc = taskScale(task, st.lvl), part = type === T_TOOL ? 'tool' : 'q', mv = null;
    var raw = { points: points, stars: stars };
    if (type !== T_FIX) {
      stars = sc.stars(part, stars);
      points = sc.points(part, points);
      mv = mivtzaFor(st, task);
      if (mv) points = Math.round(points * mv.kefel);
      row[12] = stars; row[13] = points;
    }
    // החישוב כמו שהוא, כדי שהתלמיד יראה למה קיבל כמה שקיבל
    var calc = type === T_FIX ? null : { points: points, raw: raw.points, rawStars: raw.stars, scaled: sc.fp !== 1, prev: bestBefore(st.u, task.kod, part) };

    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      ss.getSheetByName('תוצאות').appendRow(row);
      if (details.length) {
        var sh = ss.getSheetByName('תשובות');
        var out = details.map(function (d) { return [id, st.u, task.kod, d.n, d.q, d.a, d.right, d.pending ? PENDING : d.ok ? 'כן' : 'לא', d.sec]; });
        makom(sh, out.length);
        sh.getRange(sh.getLastRow() + 1, 1, out.length, out[0].length).setValues(out);
      }
    } finally {
      lock.releaseLock();
    }
    // שאלות שטעה בהן נכנסות לאתגר החזרה
    if (type === T_FULL || type === T_FIX) try { chazaraAdd(st, task, details); } catch (e) {}
    var after = progressOf(st.u, rows('תוצאות').map(resultObj), bonusMap());
    // התשובה הנכונה נשלחת רק על שאלה שהתלמיד ענה עליה
    details.forEach(function (d) { if (d.pending || !norm(d.a)) d.right = ''; });
    return {
      ok: true, type: type, correct: correct, of: of, sec: totalSec, stars: stars, details: details,
      stageStars: stageStars || [], gained: after.points - before.points, before: before, progress: after,
      mivtza: mv ? { shem: mv.shem, kefel: mv.kefel } : null, calc: calc
    };
  },

  // כניסת מורה: כל הנתונים לטבלה
  teacher: function (req) {
    checkTeacher(req);
    var studs = rows('תלמידים').map(function (r) {
      return { u: r[0].trim(), name: r[2].trim() || r[0].trim(), kita: r[3].trim(), lvl: levelOf(r[4]) || 2 };
    });
    var counts = questionCounts();
    var tasks = rows('משימות').filter(function (r) { return r[0].trim(); }).map(function (r) {
      var t = taskObj(r);
      return {
        kod: t.kod, shem: t.shem, lemi: t.lemi, active: t.active, ad: t.ad, tool: t.tool, nose: t.nose, manual: t.manual, nekudot: t.nekudot, kochavim: t.kochavim,
        levels: questions(t.kod).some(function (q) { return q.lvl; }),
        count: t.tool ? 1 : (counts[norm(t.kod)] || 0), qcount: counts[norm(t.kod)] || 0,
        assigned: studs.filter(function (s) { return isAssigned(t, s); }).map(function (s) { return s.u; })
      };
    });
    var results = rows('תוצאות').map(resultObj);
    var bonus = bonusMap();
    studs.forEach(function (s) { s.progress = progressOf(s.u, results, bonus); });
    // באילו שאלות טעו: לפי הניסיון הראשון (המלא) של כל תלמיד
    var firstIds = {}, seen = {};
    results.forEach(function (r) {
      if (r.type !== T_FULL) return;
      var k = norm(r.u) + '|' + norm(r.kod);
      if (!seen[k]) { seen[k] = 1; firstIds[r.id] = 1; }
    });
    var qstats = {};
    var answers = rows('תשובות');
    answers.forEach(function (r) {
      if (!firstIds[r[0]] || r[7] === PENDING) return;
      var kod = r[2], n = Number(r[3]) || 0;
      var list = qstats[kod] = qstats[kod] || [];
      var item = list.filter(function (x) { return x.n === n && x.q === r[4]; })[0];
      if (!item) { item = { n: n, q: r[4], right: 0, total: 0, wrong: {} }; list.push(item); }
      item.total++;
      if (r[7] === 'כן') item.right++;
      else { var w = r[5] || '(ללא תשובה)'; item.wrong[w] = (item.wrong[w] || 0) + 1; }
    });
    Object.keys(qstats).forEach(function (k) { qstats[k].sort(function (a, b) { return a.n - b.n; }); });
    // תשובות לשאלות פתוחות שהמורה עוד לא בדק
    var pending = answers.filter(function (r) { return r[7] === PENDING; }).slice(-300).map(function (r) {
      return { id: r[0], u: r[1], kod: r[2], n: Number(r[3]) || 0, q: r[4], a: r[5], model: openModel(r[6]) };
    });
    return { ok: true, ezor: ezorInfo(), today: today(), students: studs, tasks: tasks, results: results, qstats: qstats, pending: pending, rank: levelsData(),
      sheelotNew: sheelotNewCount(), mitanyenim: sheetRows(MIT_SHEET).length };
  },

  // כניסת מורה: יצירת משימה חדשה עם השאלות שלה
  addTask: function (req) {
    checkTeacher(req);
    if (EZOR && !ezorPatuach()) ezorMesima(req, req.mekor);
    var c = cleanTask(req), clean = c.clean;
    var ss = gilayon();
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var used = {};
      rows('משימות').forEach(function (r) { used[norm(r[0])] = 1; });
      var kod = 'm' + Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyMMddHHmm'), k = kod, n = 2;
      while (used[norm(k)]) k = kod + '-' + (n++);
      kod = k;
      ss.getSheetByName('משימות').appendRow([kod].concat(taskCells(c, 'כן')));
      if (clean.length) {
        var out = questionRows(kod, clean);
        var sh = ss.getSheetByName('שאלות');
        makom(sh, out.length);
        sh.getRange(sh.getLastRow() + 1, 1, out.length, 9).setNumberFormat('@').setValues(out);
      }
    } finally {
      lock.releaseLock();
    }
    return { ok: true, kod: kod, count: clean.length };
  },

  // כניסת מורה: פירוט של הגשה אחת
  pirut: function (req) {
    checkTeacher(req);
    var list = rows('תשובות').filter(function (r) { return r[0] === String(req.id); }).map(function (r) {
      var open = isOpenRow(r[6]);
      return { n: Number(r[3]) || 0, q: r[4], a: r[5], right: open ? openModel(r[6]) : r[6], ok: r[7] === 'כן', sec: Number(r[8]) || 0, open: open, pending: r[7] === PENDING };
    });
    return { ok: true, details: list };
  },

  // כניסת מורה: סימון תשובה לשאלה פתוחה כנכונה או לא נכונה. מעדכן גם את הציון והנקודות של ההגשה
  mark: function (req) {
    checkTeacher(req);
    var ss = gilayon(), now = req.ok ? 'כן' : 'לא';
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var sh = ss.getSheetByName('תשובות'), v = sh.getDataRange().getDisplayValues(), row = -1;
      for (var i = 1; i < v.length; i++) {
        if (v[i][0] === String(req.id) && Number(v[i][3]) === Number(req.n)) { row = i; break; }
      }
      if (row < 0 || !isOpenRow(v[row][6])) throw new Error('התשובה לא נמצאה');
      var was = v[row][7];
      if (was === now) return { ok: true };
      sh.getRange(row + 1, 8).setValue(now);
      var dc = (now === 'כן' ? 1 : 0) - (was === 'כן' ? 1 : 0), dof = was === PENDING ? 1 : 0;
      var rs = ss.getSheetByName('תוצאות'), rv = rs.getDataRange().getValues();
      for (var j = 1; j < rv.length; j++) {
        if (String(rv[j][0]) !== String(req.id)) continue;
        var c = (Number(rv[j][7]) || 0) + dc, of = (Number(rv[j][8]) || 0) + dof;
        var per = rv[j][11] === T_FIX ? P_FIX : openPoints(rv[j]);
        rs.getRange(j + 1, 8, 1, 3).setValues([[c, of, of ? Math.round(100 * c / of) : 0]]);
        rs.getRange(j + 1, 14).setValue((Number(rv[j][13]) || 0) + per * dc);
        break;
      }
    } finally {
      lock.releaseLock();
    }
    return { ok: true };
  }
};

// כמה נקודות שווה תשובה נכונה לשאלה פתוחה: לפי מה שהמורה קבע למשימה, ולפי המבצע שהיה ביום ההגשה
function openPoints(row) {
  var t = rows('משימות').map(taskObj).filter(function (x) { return norm(x.kod) === norm(row[5]); })[0];
  if (!t) return P_RIGHT;
  var r = rows('תלמידים').filter(function (x) { return norm(x[0]) === norm(row[2]); })[0];
  var st = { u: String(row[2]), kita: r ? r[3].trim() : String(row[4]), lvl: r ? levelOf(r[4]) || 2 : 2 };
  var mv = mivtzaFor(st, t, dateOf(row[1]));
  return Math.round(P_RIGHT * taskScale(t, st.lvl).fp * (mv ? mv.kefel : 1));
}

/* ---------- נקודות והתקדמות ---------- */

function starsFor(right, total) {
  if (!total) return 0;
  var p = right / total;
  return p === 1 ? 3 : p >= 0.7 ? 2 : p >= 0.4 ? 1 : 0;
}

// לכל משימה סופרים רק את הניסיון הטוב ביותר, כדי שלא יצברו נקודות מפתרון חוזר
function progressOf(u, results, bonus) {
  var per = {};
  results.forEach(function (r) {
    if (norm(r.u) !== norm(u)) return;
    var k = norm(r.kod) + (r.type === T_TOOL ? '|t' : '|q');
    var x = per[k] = per[k] || { best: null, fix: 0, stars: 0 };
    // תרגול "רק מה שטעיתי" הוא תרגול בלבד, בלי נקודות
    if (r.type === T_FIX) return;
    if (!x.best || r.points > x.best.points) x.best = r;
    // כוכבים: הכי הרבה שהיו לו אי פעם במשימה, כדי שניסיון חוזר לא יוריד כוכבים
    x.stars = Math.max(x.stars, r.stars);
  });
  // בכל משימה נספרת רק הפעם הטובה ביותר: מי שמשתפר מקבל רק את ההפרש
  var points = 0, stars = 0, kods = {}, perfect = 0;
  Object.keys(per).forEach(function (k) {
    var x = per[k];
    if (!x.best) return;
    kods[k.split('|')[0]] = 1;
    stars += x.stars;
    points += x.best.points;
    if (x.best.type === T_FULL && x.best.of > 0 && x.best.correct === x.best.of) perfect++;
  });
  // נקודות מהכיתה (לוח הנקודות). לא יורד מתחת לאפס
  var kita = Math.max(0, (bonus || {})[norm(u)] || 0);
  points += kita * P_KITA;
  // נקודות משאלת היום, מאתגר החזרה ומספירת העומר
  var x = ((bonus || {}).__x || {})[norm(u)] || {};
  points += x.points || 0;
  return { points: points, stars: stars, done: Object.keys(kods).length, kita: kita, perfect: perfect,
    yom: x.yom || 0, chazara: x.chazara || 0, omer: x.omer || 0 };
}

// סך הנקודות מהכיתה לכל תלמיד (before = רק מה שנוסף לפני התאריך הזה)
function bonusMap(before) {
  var sh = gilayon().getSheetByName('נקודות כיתה');
  var m = {};
  Object.defineProperty(m, '__x', { value: extraMap(before), enumerable: false });
  if (!sh || sh.getLastRow() < 2) return m;
  sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues().forEach(function (r) {
    var u = norm(r[1]), n = Number(r[4]) || 0;
    if (before && dateOf(r[0]) >= before) return;
    if (u && n) m[u] = (m[u] || 0) + n;
  });
  return m;
}
// התאריך (yyyy-MM-dd) מתוך תא בגיליון
function dateOf(v) {
  if (v instanceof Date) return Utilities.formatDate(v, gilayon().getSpreadsheetTimeZone(), 'yyyy-MM-dd');
  return String(v || '').slice(0, 10);
}

/* ---------- לוח הנקודות שבכלים למלמד ---------- */

// מוסיף (או מוריד) נקודות לתלמידים. רק עם סיסמת מורה.
ACTIONS.nekudot = function (req) {
  checkTeacher(req);
  var studs = {};
  rows('תלמידים').forEach(function (r) { if (r[0].trim()) studs[norm(r[0])] = { u: r[0].trim(), name: r[2].trim() || r[0].trim(), kita: r[3].trim() }; });
  var from = String(req.from || 'לוח נקודות').slice(0, 60);
  var now = Utilities.formatDate(new Date(), gilayon().getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm');
  var out = [];
  (req.items || []).slice(0, 300).forEach(function (x) {
    var st = studs[norm(x.u)], n = Math.round(Number(x.n) || 0);
    if (!st || !n) return;
    out.push([now, st.u, st.name, st.kita, clamp(n, -100, 100), from]);
  });
  if (out.length) {
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var ss = gilayon();
      var sh = ss.getSheetByName('נקודות כיתה');
      if (!sh) {
        sh = ss.insertSheet('נקודות כיתה');
        sh.getRange(1, 1, 1, 6).setValues([HEADERS['נקודות כיתה']]).setFontWeight('bold').setBackground('#f5e8c4');
        sh.setFrozenRows(1);
        try { sh.setRightToLeft(true); } catch (e) {}
      }
      makom(sh, out.length);
      var r0 = sh.getLastRow() + 1;
      sh.getRange(r0, 1, out.length, 4).setNumberFormat('@');
      sh.getRange(r0, 1, out.length, 6).setValues(out);
    } finally {
      lock.releaseLock();
    }
  }
  return { ok: true, saved: out.length };
};

/* ---------- עזרים ---------- */

// טקסט שמתחיל כמו נוסחה (=, +, -, @) נכתב לגיליון כטקסט, עם גרש לפניו. כך מי שאינו המורה הראשי
// לא יכול להכניס לגיליון נוסחה שקוראת דפים אחרים. שדות שרק מחפשים לפיהם נשארים כמו שהם
var BLI_NUSCHA_LO = ['action', 'u', 'p', 'pw', 't', 'id', 'kod', 'q', 'orig', 'mekor', 'mesima', 'n'];
function bliNuscha(x, inside) {
  if (typeof x === 'string') return /^\s*[=+\-@]\s*\S/.test(x) && isNaN(Number(x)) ? "'" + x.trim() : x;
  if (Array.isArray(x)) return x.map(function (y) { return bliNuscha(y, true); });
  if (!x || typeof x !== 'object') return x;
  var o = {};
  Object.keys(x).forEach(function (k) { o[k] = !inside && BLI_NUSCHA_LO.indexOf(k) >= 0 && typeof x[k] !== 'object' ? x[k] : bliNuscha(x[k], true); });
  return o;
}

// מוודא שיש בגיליון מספיק שורות ריקות לפני שכותבים n שורות (last = השורה האחרונה שתפוסה)
function makom(sh, n, last) {
  var need = (last == null ? sh.getLastRow() : last) + n, max = sh.getMaxRows();
  if (need > max) sh.insertRowsAfter(max, need - max + 200);
}

function rows(name) {
  var sh = gilayon().getSheetByName(name);
  if (!sh) throw new Error('חסר בגיליון הדף "' + name + '". צריך להריץ את הכנת הגיליון.');
  var v = sh.getDataRange().getDisplayValues();
  v.shift();
  return v.filter(function (r) { return r.join('').trim() !== ''; });
}

function resultObj(r) {
  return {
    id: r[0], date: r[1], u: r[2], kod: r[5], correct: Number(r[7]) || 0, of: Number(r[8]) || 0, sec: Number(r[10]) || 0,
    type: r[11] || T_FULL, stars: Number(r[12]) || 0, points: Number(r[13]) || 0, note: isNaN(Number(r[7])) ? r[7] : ''
  };
}

// השוואה סלחנית: בלי ניקוד, בלי רווחים כפולים, בלי גרשיים
function norm(s) {
  return String(s == null ? '' : s)
    .replace(/[֑-ׇ]/g, '')
    .replace(/["'״׳`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function isRight(q, given) {
  var g = norm(given);
  if (g === '') return false;
  if (q.kind === K_ORDER) {
    var mine = splitList(given).map(norm);
    return mine.length === q.items.length && q.items.every(function (x, i) { return norm(x) === mine[i]; });
  }
  if (q.kind === K_MATCH) {
    var got = {};
    pairsOf(given).forEach(function (p) { got[norm(p[0])] = norm(p[1]); });
    return q.pairs.every(function (p) { return got[norm(p[0])] === norm(p[1]); });
  }
  return q.right.some(function (r) { return norm(r) === g; });
}

/* ---------- סוגי שאלות: פתוחה, התאמה, סדר ---------- */
var K_OPEN = 'פתוחה', K_MATCH = 'התאמה', K_ORDER = 'סדר';
var PENDING = 'ממתין לבדיקה';
var OPEN_MARK = '✍️ ';   // בדף "תשובות": סימן לשאלה פתוחה (ואחריו התשובה לדוגמה, אם יש)

function kindOf(s) {
  s = norm(s);
  if (/^פתוח/.test(s) || s === 'open') return K_OPEN;
  if (/^התאמ/.test(s) || s === 'match') return K_MATCH;
  if (/^סדר/.test(s) || s === 'order') return K_ORDER;
  return '';
}
// רשימה בתא אחד: מופרדת ב- | או בשורות
function splitList(s) { return String(s || '').split(/\s*[|\n]\s*/).map(function (x) { return x.trim(); }).filter(String); }
// "מילה = פירוש | מילה = פירוש"
function pairsOf(s) {
  return splitList(s).map(function (x) {
    var k = x.indexOf('=');
    return k > 0 ? [x.slice(0, k).trim(), x.slice(k + 1).trim()] : null;
  }).filter(function (p) { return p && p[0] && p[1]; });
}
// ערבוב שלא משאיר את הסדר המקורי (כשאפשר)
function mixed(list) {
  var a = list.slice();
  if (a.length < 2) return a;
  for (var t = 0; t < 8; t++) {
    shuffle(a);
    if (a.some(function (x, i) { return x !== list[i]; })) break;
  }
  return a;
}
function isOpenRow(right) { return String(right || '').indexOf(OPEN_MARK.trim()) === 0; }
function openModel(right) { return String(right || '').replace(OPEN_MARK.trim(), '').trim(); }

function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

function shuffle(a) {
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function onlyList(only, n) {
  if (!only || !only.length) return null;
  var l = only.map(Number).filter(function (i) { return i >= 0 && i < n && Math.floor(i) === i; });
  return l.length ? l : null;
}

function today() {
  return Utilities.formatDate(new Date(), gilayon().getSpreadsheetTimeZone(), 'yyyy-MM-dd');
}

// "5/12/2026", "5.12.26", "2026-12-05" → "2026-12-05"
function isoDate(s) {
  s = String(s || '').trim();
  if (!s) return '';
  var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
  m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/.exec(s);
  if (m) { var y = m[3].length === 2 ? '20' + m[3] : m[3]; return y + '-' + pad(m[2]) + '-' + pad(m[1]); }
  return '';
}
function pad(x) { return String(x).length < 2 ? '0' + x : String(x); }

function student(req) {
  var u = norm(req.u), p = String(req.p == null ? '' : req.p).trim();
  if (!u || !p) throw new Error('שם המשתמש או הסיסמה לא נכונים');
  var mine = rows('תלמידים').filter(function (r) { return norm(r[0]) === u; });
  var r = mine.filter(function (r) { return String(r[1]).trim() === p; })[0];
  // נעילה: אחרי 5 סיסמאות שגויות השם הזה נעול ל-15 דקות. סיסמה חדשה מהמורה משחררת מיד
  var cache = CacheService.getScriptCache();
  var key = 'st_f_' + sha(u + '|' + mine.map(function (r) { return String(r[1]).trim(); }).join('|'));
  var fails = Number(cache.get(key) || 0);
  var inside = !!req.t && cache.get('st_ok_' + String(req.t).slice(0, 40)) === u;
  var locked = 'הוקשה סיסמה לא נכונה ' + ST_FAILS + ' פעמים, ולכן הכניסה נעולה ל-15 דקות. אפשר לחכות, או לבקש מהמורה סיסמה חדשה.';
  if (fails >= ST_FAILS && !inside) throw new Error(locked);
  if (!r) {
    cache.put(key, String(++fails), ST_LOCK);
    Utilities.sleep(800);
    var left = ST_FAILS - fails;
    throw new Error(left <= 0 ? locked : 'שם המשתמש או הסיסמה לא נכונים. ' + (left === 1 ? 'נשאר עוד ניסיון אחד.' : 'נשארו עוד ' + left + ' ניסיונות.'));
  }
  if (fails && !inside) cache.remove(key);
  return { u: r[0].trim(), name: r[2].trim() || r[0].trim(), kita: r[3].trim(), lvl: levelOf(r[4]) || 2 };
}

function sha(s) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8));
}

/* ---------- זמן סביר בתוכנה ---------- */
function steps(task) { return String(task.tool || '').split(/\s+/).filter(String); }
function isViewStep(p) { return /^\/sifriya\//.test(p); }   // מצגת, סרטון או דף
function startKey(st, task) { return 'ts_' + sha(norm(st.u) + '|' + norm(task.kod)); }
function minGame() { var n = Number(settings()[SET_MIN]); return isNaN(n) ? 60 : clamp(Math.round(n), 0, 1800); }
function checkTime(st, task, auto) {
  var cache = CacheService.getScriptCache(), key = startKey(st, task), from = Number(cache.get(key) || 0), need = 0, game = minGame();
  steps(task).forEach(function (p) { need += isViewStep(p) ? MIN_VIEW : auto ? game : Math.min(game, MIN_MANUAL); });
  // אין רישום של ההתחלה (למשל עברו יותר מ-6 שעות): מתחילים לספור עכשיו
  if (!from) { from = Date.now(); cache.put(key, String(from), 21600); }
  var left = Math.ceil(need - (Date.now() - from) / 1000);
  if (left > 0) throw new Error('עבר מעט מדי זמן מאז שהמשימה נפתחה. מחכים עוד ' + left + ' שניות ושולחים שוב.');
}

function checkTeacher(req) {
  if (EZOR) return ezorTeacher(req);
  var pw = '';
  rows('הגדרות').forEach(function (r) { if (norm(r[0]) === norm('סיסמת מורה')) pw = String(r[1]).trim(); });
  if (!pw || pw === DEFAULT_PW) throw new Error('קודם צריך לקבוע סיסמת מורה בגיליון, בדף "הגדרות".');
  // נעילה: אחרי 5 ניסיונות שגויים - אין כניסת מורה ל-15 דקות
  var cache = CacheService.getScriptCache();
  var fails = Number(cache.get('more_fails') || 0);
  if (fails >= 5) throw new Error('הסיסמה הוקשה לא נכון כמה פעמים. מטעמי אבטחה כניסת המורה נעולה ל-15 דקות.');
  if (String(req.pw == null ? '' : req.pw).trim() !== pw) {
    cache.put('more_fails', String(fails + 1), 900);
    Utilities.sleep(1000);
    throw new Error('הסיסמה לא נכונה');
  }
  if (fails) cache.remove('more_fails');
  return pw;
}

// קישור לתוכנה: רק דפים של האתר עצמו
function toolPath(s) {
  s = String(s || '').trim();
  if (!s) return '';
  var m = /^https?:\/\/otzar-hamelamed\.github\.io(\/[^\s]*)$/i.exec(s);
  if (m) return m[1];
  if (/^\/[^\/\s][^\s]*$/.test(s) || s === '/') return s;
  return '';
}

// כמה קישורים (שלבים) עם רווח או פסיק ביניהם
function toolList(s) {
  return String(s || '').split(/[\s,،]+/).map(toolPath).filter(String).slice(0, 10);
}

function taskObj(r) {
  var act = norm(r[4]);
  return {
    kod: r[0].trim(), shem: r[1].trim() || r[0].trim(), hesber: r[2].trim(), lemi: r[3].trim(),
    active: ['לא', 'no', 'false', '0'].indexOf(act) < 0,
    ad: isoDate(r[5]), tool: toolList(r[6]).join(' '), nose: String(r[7] || '').trim(),
    manual: ['לא', 'no', 'false', '0'].indexOf(norm(r[8])) < 0,
    nekudot: numOrEmpty(r[9], 0, 10000), kochavim: numOrEmpty(r[10], 0, 100)
  };
}
// מספר שהמורה כתב, או '' כשהתא ריק
function numOrEmpty(s, a, b) {
  s = String(s == null ? '' : s).trim();
  if (s === '' || isNaN(Number(s))) return '';
  return clamp(Math.round(Number(s)), a, b);
}

function isAssigned(task, st) {
  var parts = task.lemi.split(/[,،;\n]+/).map(norm).filter(String);
  if (!parts.length) return true;
  return parts.some(function (p) { return p === 'כולם' || p === norm(st.kita) || p === norm(st.u); });
}

function findTask(st, kod) {
  var t = rows('משימות').map(taskObj).filter(function (t) { return norm(t.kod) === norm(kod); })[0];
  if (!t || !t.active || !isAssigned(t, st)) throw new Error('המשימה לא נמצאה');
  return t;
}

// כל השורות של דף "שאלות" (נקרא פעם אחת בכל בקשה)
var Q_CACHE = null, Q_MAX_I = 1000;
function questionRows_() { if (!Q_CACHE) Q_CACHE = rows('שאלות'); return Q_CACHE; }

// רמה: 1 קל, 2 רגיל, 3 מתקדם. 0 = לכל הרמות
function levelOf(s) {
  s = norm(s);
  if (!s) return 0;
  if (/^1|קל/.test(s)) return 1;
  if (/^3|מתקדם|קשה|גבוה/.test(s)) return 3;
  if (/^2|רגיל|בינוני/.test(s)) return 2;
  return 0;
}
var LEVEL_NAMES = ['', 'קל', 'רגיל', 'מתקדם'];

// השאלות שמתאימות לרמה של התלמיד: שאלות בלי רמה + שאלות ברמה שלו.
// אם אין במשימה שאלות ברמה שלו, לוקחים את הרמה הקרובה
function pickLevel(list, lvl) {
  if (!lvl || !list.some(function (q) { return q.lvl; })) return list;
  var order = lvl === 1 ? [1, 2, 3] : lvl === 3 ? [3, 2, 1] : [2, 1, 3];
  for (var k = 0; k < order.length; k++) {
    var L = order[k];
    if (list.some(function (q) { return q.lvl === L; })) return list.filter(function (q) { return !q.lvl || q.lvl === L; });
  }
  return list;
}
function byIndex(list) { var m = {}; list.forEach(function (q) { m[q.i] = q; }); return m; }

// השאלות של משימה, כל אחת עם מספר שלב (0, 1, 2...). i = המקום של השאלה במשימה (קבוע לכל הרמות)
function questions(kod, lvl) {
  var list = questionRows_().filter(function (r) { return norm(r[0]) === norm(kod) && r[1].trim(); }).map(function (r) {
    var q = {
      q: r[1].trim(),
      right: r[2].split(';').map(function (x) { return x.trim(); }).filter(String),
      wrong: [r[3], r[4], r[5]].map(function (x) { return String(x || '').trim(); }).filter(String),
      stageName: String(r[6] || '').trim(),
      kind: kindOf(r[7]),
      lvl: levelOf(r[8])
    };
    if (q.kind === K_MATCH) { q.pairs = pairsOf(r[2]); q.show = q.pairs.map(function (p) { return p[0] + ' = ' + p[1]; }).join(' | '); }
    else if (q.kind === K_ORDER) { q.items = splitList(r[2]); q.show = q.items.join(' | '); }
    else if (q.kind === K_OPEN) { q.right = [String(r[2] || '').trim()]; q.show = q.right[0]; }
    else q.show = q.right.join(' / ');
    return q;
  }).filter(function (q) {
    if (q.kind === K_OPEN) return !EZOR || ezorPatuach();   // באזור שהכתיבה בו סגורה התלמיד לא כותב למורה
    if (q.kind === K_MATCH) return q.pairs.length >= 2;
    if (q.kind === K_ORDER) return q.items.length >= 2;
    return q.right.length;
  });
  list.forEach(function (q, i) { q.i = i; });
  list = pickLevel(list, lvl);
  var named = list.some(function (q) { return q.stageName; });
  var names = [], cur = 0;
  list.forEach(function (q, i) {
    if (named) {
      if (q.stageName) { cur = names.indexOf(q.stageName); if (cur < 0) { names.push(q.stageName); cur = names.length - 1; } }
      else if (!names.length) { names.push('1'); cur = 0; }
      q.stage = cur;
    } else {
      q.stage = Math.floor(i / STAGE_SIZE);
    }
  });
  list.names = names;
  return list;
}

// שמות השלבים להצגה: מספר בלבד = "שלב 2"; אחרת השם שנכתב
function stageNames(all) {
  var n = 0;
  all.forEach(function (q) { n = Math.max(n, q.stage + 1); });
  var out = [];
  for (var i = 0; i < n; i++) {
    var nm = all.names && all.names[i];
    out.push(!nm || /^\d+$/.test(nm) ? 'שלב ' + (i + 1) : nm);
  }
  return out;
}

function questionCounts() {
  var c = {};
  rows('שאלות').forEach(function (r) { if (r[1].trim() && (r[2].trim() || kindOf(r[7]) === K_OPEN)) { var k = norm(r[0]); c[k] = (c[k] || 0) + 1; } });
  return c;
}

function tasksFor(st, results) {
  var counts = questionCounts();
  var mine = {};
  results.forEach(function (r) {
    if (norm(r.u) !== norm(st.u)) return;
    var k = norm(r.kod);
    var x = mine[k] = mine[k] || { attempts: 0, stars: 0, fixes: 0, best: {} };
    if (r.type === T_FIX) { x.fixes++; return; }
    x.attempts++;
    var part = r.type === T_TOOL ? 't' : 'q';
    x.best[part] = Math.max(x.best[part] || 0, r.points);
    if (!x.first) x.first = r.date;
    x.last = { correct: r.correct, of: r.of, sec: r.sec, date: r.date, stars: r.stars, type: r.type };
    if (r.type === T_TOOL) x.toolDone = true; else x.lastQ = x.last;
    x.stars = Math.max(x.stars, r.stars);
  });
  return rows('משימות').map(taskObj).filter(function (t) {
    return t.kod && t.active && isAssigned(t, st) && (t.tool || counts[norm(t.kod)]);
  }).map(function (t) {
    var x = mine[norm(t.kod)] || {}, b = x.best || {};
    var sc = taskScale(t, st.lvl), mv = mivtzaFor(st, t), kefel = mv ? mv.kefel : 1;
    return {
      max: Math.round(sc.max * kefel), got: (b.t || 0) + (b.q || 0), maxStars: sc.maxStars, mivtza: mv ? mv.kefel : 0,
      fp: Math.round(sc.fp * kefel * 1000) / 1000,   // פי כמה מהרגיל שווה כל דבר במשימה הזאת
      kod: t.kod, shem: t.shem, hesber: t.hesber, ad: t.ad, tool: !!t.tool,
      count: questions(t.kod, st.lvl).length, attempts: x.attempts || 0, stars: x.stars || 0,
      first: x.first || '', last: x.last || null, toolDone: !!x.toolDone, lastQ: x.lastQ || null
    };
  });
}


/* ---------- ניהול האתר מכניסת המורה ----------
 * הקוד כותב לאתר ב-GitHub בעזרת "מפתח" (token) ששמור רק כאן, בהגדרות הסקריפט:
 * Project Settings (הגדרות הפרויקט) > Script Properties (מאפייני סקריפט) > GITHUB_TOKEN
 * המפתח לא נשלח לאתר אף פעם. רק מי שיודע את סיסמת המורה יכול לשנות דרכו.
 */

var GH_REPO = 'otzar-hamelamed/otzar-hamelamed.github.io';
var GH_BRANCH = 'main';
var GH_AUTHOR = { name: 'otzar-hamelamed', email: '268564728+otzar-hamelamed@users.noreply.github.com' };
// רק התיקיות של התוכן מותרות לשינוי (לא העיצוב והקוד של האתר)
var GH_ALLOWED = ['_chomarim/', '_kelim/', '_mesimot/', '_chiddushim/', '_data/', 'odot/', 'media/', 'kelim/files/', 'perakim/', 'kelim/aramit/games/'];
var GH_MAX = 20 * 1024 * 1024;

function nihulAuth(req) {
  var pw = checkTeacher(req);
  if (pw.length < 8) throw new Error('כדי לנהל את האתר צריך סיסמת מורה של 8 תווים לפחות. אפשר להחליף אותה בגיליון, בדף "הגדרות".');
  if (!PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN')) {
    throw new Error('ניהול האתר עוד לא חובר: חסר המפתח GITHUB_TOKEN בהגדרות הסקריפט. ראו במדריך.');
  }
}

function ghPath(p, write) {
  p = String(p || '').replace(/^\/+/, '');
  if (!p || /(^|\/)\.\.?(\/|$)/.test(p) || /[\\\0]/.test(p)) throw new Error('נתיב לא תקין');
  if (!write && p === '.pages.yml') return p;
  if (!GH_ALLOWED.some(function (a) { return p.indexOf(a) === 0; })) throw new Error('אי אפשר לשנות את הקובץ הזה מכאן');
  return p;
}

function gh(method, path, body) {
  var url = 'https://api.github.com/repos/' + GH_REPO + '/contents/' + encodeURI(path) + (method === 'get' ? '?ref=' + GH_BRANCH : '');
  var opt = {
    method: method, muteHttpExceptions: true, contentType: 'application/json',
    headers: {
      Authorization: 'Bearer ' + PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN'),
      Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28'
    }
  };
  if (body) opt.payload = JSON.stringify(body);
  var res = UrlFetchApp.fetch(url, opt), code = res.getResponseCode();
  var j = null;
  try { j = JSON.parse(res.getContentText()); } catch (e) {}
  if (code === 404 && method === 'get') return null;
  if (code === 401) throw new Error('GitHub לא מכיר את המפתח (GITHUB_TOKEN). אולי פג תוקפו - צריך ליצור מפתח חדש. ראו במדריך.');
  if (code === 403) throw new Error('למפתח אין הרשאה לשנות את האתר. צריך לתת לו Contents: Read and write. ראו במדריך.');
  if (code === 409 || code === 422 && /sha/.test(res.getContentText())) throw new Error('הקובץ השתנה בינתיים (אולי מחלון אחר). חזרו אחורה ופתחו אותו שוב.');
  if (code >= 300) throw new Error('שגיאה מ-GitHub (' + code + '): ' + (j && j.message || ''));
  return j;
}

function ghText(j) {
  return Utilities.newBlob(Utilities.base64Decode(String(j.content || '').replace(/\s/g, ''))).getDataAsString('UTF-8');
}

function ghPut(path, b64, sha, msg) {
  var body = { message: msg, content: b64, branch: GH_BRANCH, author: GH_AUTHOR, committer: GH_AUTHOR };
  if (sha) body.sha = sha;
  return gh('put', path, body);
}

function ghMsg(req, def) {
  return 'מכניסת המורה: ' + String(req.title || def || '').replace(/[\r\n]+/g, ' ').slice(0, 80);
}

ACTIONS.nihulConfig = function (req) {
  nihulAuth(req);
  var j = gh('get', '.pages.yml');
  if (!j) throw new Error('לא נמצא הקובץ .pages.yml באתר');
  return { ok: true, config: ghText(j), repo: GH_REPO };
};

// רשימת הקבצים בתיקייה. withHead = גם החלק העליון (הכותרת והתאריך) של כל קובץ
ACTIONS.nihulList = function (req) {
  nihulAuth(req);
  var dir = ghPath(String(req.dir || '').replace(/\/?$/, '/')).replace(/\/$/, '');
  var list = gh('get', dir) || [];
  var files = list.filter(function (f) { return f.type === 'file'; }).map(function (f) { return { name: f.name, path: f.path, sha: f.sha, size: f.size }; });
  if (req.withHead) {
    var md = files.filter(function (f) { return /\.(md|markdown|html)$/i.test(f.name); }).slice(0, 400);
    var token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
    var reqs = md.map(function (f) {
      return {
        url: 'https://api.github.com/repos/' + GH_REPO + '/contents/' + encodeURI(f.path) + '?ref=' + GH_BRANCH,
        muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github.raw', 'X-GitHub-Api-Version': '2022-11-28' }
      };
    });
    var out = reqs.length ? UrlFetchApp.fetchAll(reqs) : [];
    md.forEach(function (f, i) {
      var t = out[i].getResponseCode() === 200 ? out[i].getContentText('UTF-8') : '';
      var m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(t);
      f.head = m ? m[1].slice(0, 4000) : '';
    });
  }
  return { ok: true, files: files };
};

ACTIONS.nihulGet = function (req) {
  nihulAuth(req);
  var path = ghPath(req.path);
  var j = gh('get', path);
  if (!j) return { ok: true, exists: false, path: path };
  return { ok: true, exists: true, path: path, sha: j.sha, text: ghText(j) };
};

ACTIONS.nihulSave = function (req) {
  nihulAuth(req);
  var path = ghPath(req.path, true);
  if (!/\.(md|markdown|ya?ml|json)$/i.test(path)) throw new Error('אפשר לשמור כאן רק קבצי תוכן');
  var text = String(req.text == null ? '' : req.text);
  if (text.length > 2 * 1024 * 1024) throw new Error('הטקסט ארוך מדי');
  var j = ghPut(path, Utilities.base64Encode(text, Utilities.Charset.UTF_8), req.sha || null, ghMsg(req, path));
  return { ok: true, path: path, sha: j.content.sha };
};

ACTIONS.nihulDelete = function (req) {
  nihulAuth(req);
  var path = ghPath(req.path, true);
  if (!req.sha) throw new Error('חסר מזהה הקובץ');
  gh('delete', path, { message: 'מחיקה ' + ghMsg(req, path), sha: req.sha, branch: GH_BRANCH, author: GH_AUTHOR, committer: GH_AUTHOR });
  return { ok: true };
};

// העלאת קובץ (תמונה, PDF, שמע, תוכנה...). אם יש כבר קובץ באותו שם - מוסיפים מספר
ACTIONS.nihulUpload = function (req) {
  nihulAuth(req);
  var dir = ghPath(String(req.dir || '').replace(/\/?$/, '/'), true);
  var b64 = String(req.data || '').replace(/^data:[^,]*,/, '');
  if (!b64) throw new Error('הקובץ ריק');
  if (b64.length * 3 / 4 > GH_MAX) throw new Error('הקובץ גדול מ-20MB. מעלים אותו ל-Google Drive ומדביקים קישור.');
  var name = String(req.name || 'file').toLowerCase();
  var ext = (/\.[a-z0-9]{1,6}$/.exec(name) || [''])[0];
  var base = name.slice(0, name.length - ext.length).replace(/[^a-z0-9_-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
    || 'file-' + Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'yyyyMMdd-HHmmss');
  var path = dir + base + ext;
  for (var n = 2; gh('get', path); n++) {
    if (n > 50) throw new Error('יש יותר מדי קבצים באותו שם');
    path = dir + base + '-' + n + ext;
  }
  ghPut(path, b64, null, 'העלאת קובץ ' + path.split('/').pop());
  return { ok: true, path: path };
};

// בדיקה ידנית מתוך עורך הסקריפט: בוחרים nihulBdika ולוחצים Run (הפעלה)
function nihulBdika() {
  var token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!token) { Logger.log('חסר GITHUB_TOKEN בהגדרות הסקריפט'); return; }
  var j = gh('get', '.pages.yml');
  Logger.log(j ? 'מחובר ל-GitHub ✓ אפשר לנהל את האתר מכניסת המורה' : 'מחובר, אבל לא נמצא .pages.yml');
}

/* ---------- סטטיסטיקת כניסות לאתר (GoatCounter) ----------
 * המפתח של GoatCounter שמור רק כאן: Project Settings > Script Properties > GOATCOUNTER_KEY
 * הנתונים נשמרים לעשר דקות, כדי לא להעמיס.
 */
var GC_SITE = 'otzar-hamelamed';

ACTIONS.statistika = function (req) {
  checkTeacher(req);
  var key = PropertiesService.getScriptProperties().getProperty('GOATCOUNTER_KEY');
  if (!key) throw new Error('הסטטיסטיקה עוד לא חוברה: חסר המפתח GOATCOUNTER_KEY בהגדרות הסקריפט. ראו במדריך.');
  var days = { today: 1, week: 7, month: 30, year: 365 }[req.range] || 7;
  var cache = CacheService.getScriptCache(), ck = 'gc_' + days;
  var hit = cache.get(ck);
  if (hit && !req.fresh) return JSON.parse(hit);

  var tz = 'Asia/Jerusalem';
  var now = new Date();
  var startDay = new Date(now.getTime() - (days - 1) * 864e5);
  var start = Utilities.formatDate(startDay, tz, 'yyyy-MM-dd');
  // מחצות (שעון ישראל) של היום הראשון ועד עכשיו, בפורמט RFC3339
  var startIso = new Date(Utilities.formatDate(startDay, tz, "yyyy-MM-dd'T'00:00:00XXX")).toISOString().replace(/\.\d+Z$/, 'Z');
  var endIso = now.toISOString().replace(/\.\d+Z$/, 'Z');
  var q = '?start=' + encodeURIComponent(startIso) + '&end=' + encodeURIComponent(endIso);
  var base = 'https://' + GC_SITE + '.goatcounter.com/api/v0/stats/';
  var parts = [
    ['total', 'total' + q],
    ['pages', 'hits' + q + '&limit=15'],
    ['refs', 'toprefs' + q + '&limit=15'],
    ['places', 'locations' + q + '&limit=15'],
    ['systems', 'systems' + q + '&limit=8'],
    ['sizes', 'sizes' + q + '&limit=6']
  ];
  var out = { ok: true, range: req.range || 'week', start: start, days: days, at: Utilities.formatDate(now, tz, 'yyyy-MM-dd HH:mm') };
  // GoatCounter מרשה עד 4 בקשות בשנייה
  for (var i = 0; i < parts.length; i += 3) {
    if (i) Utilities.sleep(1100);
    var res = UrlFetchApp.fetchAll(parts.slice(i, i + 3).map(function (p) {
      return { url: base + p[1], muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' } };
    }));
    res.forEach(function (r, k) {
      var code = r.getResponseCode();
      if (code === 401) throw new Error('GoatCounter לא מכיר את המפתח (GOATCOUNTER_KEY). צריך ליצור מפתח חדש. ראו במדריך.');
      if (code === 403) throw new Error('למפתח של GoatCounter אין הרשאה לקרוא סטטיסטיקה. צריך לסמן "Read statistics". ראו במדריך.');
      if (code >= 300) throw new Error('שגיאה מ-GoatCounter (' + code + ')');
      out[parts[i + k][0]] = JSON.parse(r.getContentText());
    });
  }
  var t = out.total || {};
  var res2 = {
    ok: true, range: out.range, start: out.start, days: days, at: out.at,
    total: t.total || 0,
    daily: (t.stats || []).map(function (s) { return { day: s.day, n: s.daily || 0, hourly: days === 1 ? s.hourly : undefined }; }),
    pages: ((out.pages || {}).hits || []).map(function (h) { return { path: h.path, title: h.title, n: h.count, event: !!h.event }; }),
    refs: ((out.refs || {}).stats || []).map(function (s) { return { name: s.name, n: s.count, scheme: s.ref_scheme }; }),
    places: ((out.places || {}).stats || []).map(function (s) { return { name: s.name, id: s.id, n: s.count }; }),
    systems: ((out.systems || {}).stats || []).map(function (s) { return { name: s.name, n: s.count }; }),
    sizes: ((out.sizes || {}).stats || []).map(function (s) { return { name: s.name, id: s.id, n: s.count }; })
  };
  try { cache.put(ck, JSON.stringify(res2), 600); } catch (e) {}
  return res2;
};

/* ---------- הודעות מתיבת הבקשות (Google Forms) ----------
 * מחברים את הטופס לגיליון הזה: בטופס > תשובות > קישור ל-Sheets > בחירת גיליון קיים.
 * נוצר דף "תגובות לטופס 1", והקוד קורא אותו משם. מה שסומן "טופל" נשמר בדף "בקשות שטופלו".
 */
function bakashotSheet() {
  return gilayon().getSheets().filter(function (sh) {
    return /^(form responses|תגובות לטופס|תשובות לטופס)/i.test(sh.getName().trim());
  })[0] || null;
}

// הבקשות שסומנו "טופל" נשמרות בדף נפרד בגיליון
function bakashotDoneSheet() {
  var ss = gilayon();
  var sh = ss.getSheetByName('בקשות שטופלו');
  if (!sh) {
    sh = ss.insertSheet('בקשות שטופלו');
    sh.getRange(1, 1, 1, 2).setValues([['מזהה הבקשה (זמן השליחה)', 'סומן ב']]).setFontWeight('bold');
    sh.getRange('A:A').setNumberFormat('@');
    try { sh.setRightToLeft(true); } catch (e) {}
  }
  return sh;
}

// המזהים של הבקשות שטופלו. גוגל לפעמים הופך את המזהה לתאריך, ואז התצוגה שלו משתנה
// והבקשה "חוזרת" לחדשות. לכן קוראים את הערך עצמו, ותאריך מחזירים לאותה צורה של המזהה.
function bakashotDoneKeys(sh) {
  if (!sh || sh.getLastRow() < 2) return [];
  var tz = gilayon().getSpreadsheetTimeZone();
  return sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (r) {
    var v = r[0];
    if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v)) return Utilities.formatDate(v, tz, "yyyy-MM-dd'T'HH:mm:ss");
    return String(v == null ? '' : v).trim();
  });
}

function bakashotDone() {
  var done = {};
  bakashotDoneKeys(gilayon().getSheetByName('בקשות שטופלו')).forEach(function (k) { if (k) done[k] = 1; });
  return done;
}

ACTIONS.bakashot = function (req) {
  checkTeacher(req);
  var sh = bakashotSheet();
  if (!sh) throw new Error('תיבת הבקשות עוד לא מחוברת לגיליון הזה. ראו במדריך איך מחברים את הטופס.');
  var tz = gilayon().getSpreadsheetTimeZone();
  var range = sh.getDataRange(), vals = range.getValues(), shown = range.getDisplayValues();
  var head = shown.shift() || [];
  vals.shift();
  var done = bakashotDone();
  var items = [];
  shown.forEach(function (r, i) {
    var t = vals[i][0], isD = Object.prototype.toString.call(t) === '[object Date]' && !isNaN(t);
    var key = isD ? Utilities.formatDate(t, tz, "yyyy-MM-dd'T'HH:mm:ss") : String(r[0]);
    var fields = [];
    for (var k = 1; k < head.length; k++) {
      var a = String(r[k] || '').trim();
      if (a) fields.push({ q: String(head[k] || '').trim(), a: a.slice(0, 5000) });
    }
    if (!fields.length) return;
    items.push({ key: key, time: isD ? Utilities.formatDate(t, tz, 'yyyy-MM-dd HH:mm') : String(r[0]), fields: fields, done: !!done[key] });
  });
  items.reverse();
  return { ok: true, items: items.slice(0, 500), total: items.length };
};

ACTIONS.bakashaTupal = function (req) {
  checkTeacher(req);
  var key = String(req.key || '').slice(0, 40);
  if (!key) throw new Error('חסר מזהה');
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = bakashotDoneSheet();
    var keys = bakashotDoneKeys(sh);
    if (req.done && keys.indexOf(key) < 0) {
      // שומרים כטקסט, כדי שגוגל לא יהפוך את המזהה לתאריך
      var row = sh.getLastRow() + 1;
      sh.getRange(row, 1, 1, 2).setNumberFormat('@').setValues([[key, today()]]);
    }
    if (!req.done) {
      // מוחקים מלמטה למעלה את כל השורות של הבקשה הזאת
      for (var i = keys.length - 1; i >= 0; i--) if (keys[i] === key) sh.deleteRow(i + 2);
    }
  } finally { lock.releaseLock(); }
  return { ok: true };
};


/* ---------- הנקודות המקסימליות לכל משימה ---------- */
// כל שאלה: P_RIGHT. כל שלב: עד 3 כוכבים
function questionMax() {
  var by = {};
  rows('שאלות').forEach(function (r) {
    if (!r[1].trim() || !(r[2].trim() || kindOf(r[7]) === K_OPEN)) return;
    var k = norm(r[0]);
    var x = by[k] = by[k] || { n: 0, names: {}, named: 0 };
    x.n++;
    var sn = String(r[6] || '').trim();
    if (sn) { x.names[sn] = 1; x.named = 1; }
  });
  var out = {};
  Object.keys(by).forEach(function (k) {
    var x = by[k], stages = x.named ? Math.max(1, Object.keys(x.names).length) : Math.ceil(x.n / STAGE_SIZE);
    out[k] = x.n * P_RIGHT + stages * 3 * P_STAR;
  });
  return out;
}

/* ---------- דרגות והצטיינויות: המורה קובע ---------- */
var DEF_LEVELS = [[0, 'מתחיל', '🌱'], [50, 'מתמיד', '📖'], [150, 'שקדן', '✏️'], [300, 'חרוץ', '⭐'], [500, 'למדן', '📚'],
  [800, 'בקיא', '🏅'], [1200, 'מצטיין', '🎖️'], [1700, 'אלוף', '🏆'], [2500, 'כתר תורה', '👑']];
var DEF_BADGES = [['כוכב עולה', '🌟', 'כוכבים', 10], ['בלי טעויות', '💎', 'משימות בלי טעויות', 5], ['מתמיד', '📚', 'משימות', 10], ['חבר טוב', '🤝', 'נקודות כיתה', 10]];
var BADGE_KINDS = ['נקודות', 'כוכבים', 'משימות', 'משימות בלי טעויות', 'נקודות כיתה', 'שאלות היום', 'שאלות חזרה', 'ימי ספירת העומר'];

function levelsData() {
  var ss = gilayon(), out = { levels: null, badges: [] };
  if (ss.getSheetByName('דרגות')) {
    var l = rows('דרגות').map(function (r) { return [Math.max(0, Math.round(Number(r[0]) || 0)), String(r[1]).trim(), String(r[2]).trim() || '⭐']; })
      .filter(function (r) { return r[1]; }).sort(function (a, b) { return a[0] - b[0]; });
    if (l.length) { l[0][0] = 0; out.levels = l; }
  }
  if (ss.getSheetByName('הצטיינויות')) {
    out.badges = rows('הצטיינויות').map(function (r) {
      return { name: String(r[0]).trim(), icon: String(r[1]).trim() || '🏅', kind: badgeKind(r[2]), n: Math.max(1, Math.round(Number(r[3]) || 0)) };
    }).filter(function (b) { return b.name && b.kind; });
  }
  return out;
}
function badgeKind(s) {
  s = norm(s);
  if (/טעו/.test(s)) return 'משימות בלי טעויות';
  if (/היום|חוקר/.test(s)) return 'שאלות היום';
  if (/חזר/.test(s)) return 'שאלות חזרה';
  if (/עומר/.test(s)) return 'ימי ספירת העומר';
  if (/כית/.test(s)) return 'נקודות כיתה';
  if (/כוכב/.test(s)) return 'כוכבים';
  if (/משימ/.test(s)) return 'משימות';
  if (/נקוד/.test(s)) return 'נקודות';
  return '';
}

// כניסת מורה: שמירת הדרגות וההצטיינויות
ACTIONS.saveRank = function (req) {
  checkTeacher(req);
  var cut = function (x, n) { return String(x == null ? '' : x).replace(/[\r\n\t]+/g, ' ').trim().slice(0, n); };
  var lv = (req.levels || []).slice(0, 50).map(function (l) { return [Math.max(0, Math.round(Number(l[0]) || 0)), cut(l[1], 40), cut(l[2], 8) || '⭐']; })
    .filter(function (l) { return l[1]; }).sort(function (a, b) { return a[0] - b[0]; });
  if (!lv.length) throw new Error('צריך לפחות דרגה אחת');
  lv[0][0] = 0;
  var bd = (req.badges || []).slice(0, 50).map(function (b) { return [cut(b.name, 40), cut(b.icon, 8) || '🏅', badgeKind(b.kind), Math.max(1, Math.round(Number(b.n) || 0))]; })
    .filter(function (b) { return b[0] && b[2]; });
  var ss = gilayon();
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    [['דרגות', lv, 3], ['הצטיינויות', bd, 4]].forEach(function (x) {
      var sh = ss.getSheetByName(x[0]) || ss.insertSheet(x[0]);
      sh.getRange(1, 1, 1, x[2]).setValues([HEADERS[x[0]]]).setFontWeight('bold').setBackground('#f5e8c4');
      if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, x[2]).clearContent();
      if (x[1].length) sh.getRange(2, 1, x[1].length, x[2]).setValues(x[1]);
    });
  } finally {
    lock.releaseLock();
  }
  return { ok: true, rank: levelsData() };
};


/* ---------- תלמידים וכיתות מכניסת המורה ---------- */
var U_RE = /^[a-z0-9א-ת._\-]{2,30}$/i;

// כל התלמידים עם הסיסמאות (רק למורה)
ACTIONS.students = function (req) {
  checkTeacher(req);
  return { ok: true, students: rows('תלמידים').filter(function (r) { return r[0].trim(); }).map(function (r) {
    return { u: r[0].trim(), p: String(r[1]).trim(), name: r[2].trim(), kita: r[3].trim(), lvl: levelOf(r[4]) || 2 };
  }) };
};

// הוספה או עריכה של תלמיד. orig = שם המשתמש הקיים (בעריכה). את שם המשתמש לא משנים אחרי שנוצר
ACTIONS.studentSave = function (req) {
  checkTeacher(req);
  var x = req.student || {}, cut = function (v, n) { return String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, n); };
  var name = cut(x.name, 60), kita = cut(x.kita, 20), pw = cut(x.p, 30);
  if (!name) throw new Error('חסר שם לתלמיד');
  var sh = gilayon().getSheetByName('תלמידים');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var v = sh.getDataRange().getDisplayValues(), row = -1, used = {};
    for (var i = 1; i < v.length; i++) { used[norm(v[i][0])] = 1; if (req.orig && norm(v[i][0]) === norm(req.orig)) row = i; }
    if (req.orig) {
      if (row < 0) throw new Error('התלמיד לא נמצא');
      sh.getRange(row + 1, 2, 1, 3).setValues([[pw || v[row][1], name, kita]]);
      return { ok: true, u: v[row][0] };
    }
    var u = EZOR ? ezorUser(used, 1)[0] : cut(x.u, 30) || nextUser(used);
    if (!EZOR && EZ_U.test(u)) throw new Error('המספרים 1000 עד 5999 שמורים לתלמידים של מורים אחרים. אפשר לבחור שם משתמש אחר, או להשאיר ריק');
    if (!U_RE.test(u)) throw new Error('שם משתמש: 2 עד 30 אותיות או ספרות, בלי רווחים');
    if (used[norm(u)]) throw new Error('שם המשתמש "' + u + '" כבר תפוס');
    sh.appendRow([u, pw || randomPw(), name, kita]);
    return { ok: true, u: u };
  } finally {
    lock.releaseLock();
  }
};

// הוספת הרבה תלמידים בבת אחת: רשימת שמות לכיתה אחת
ACTIONS.studentsAdd = function (req) {
  checkTeacher(req);
  var kita = String(req.kita || '').trim().slice(0, 20);
  var names = (req.names || []).map(function (n) { return String(n).replace(/[\r\n\t]+/g, ' ').trim().slice(0, 60); }).filter(String).slice(0, 80);
  if (!names.length) throw new Error('אין שמות');
  var sh = gilayon().getSheetByName('תלמידים');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var used = {};
    rows('תלמידים').forEach(function (r) { used[norm(r[0])] = 1; });
    var us = EZOR ? ezorUser(used, names.length) : null;
    var out = names.map(function (n, i) { var u = us ? us[i] : nextUser(used); used[u] = 1; return [u, randomPw(), n, kita]; });
    makom(sh, out.length);
    sh.getRange(sh.getLastRow() + 1, 1, out.length, 4).setValues(out);
    return { ok: true, count: out.length };
  } finally {
    lock.releaseLock();
  }
};

ACTIONS.studentDelete = function (req) {
  checkTeacher(req);
  var sh = gilayon().getSheetByName('תלמידים'), v = sh.getDataRange().getDisplayValues();
  for (var i = v.length - 1; i >= 1; i--) if (norm(v[i][0]) === norm(req.u)) { sh.deleteRow(i + 1); return { ok: true }; }
  throw new Error('התלמיד לא נמצא');
};

// שינוי שם של כיתה (למשל במעבר שנה): אצל כל התלמידים שלה
ACTIONS.classRename = function (req) {
  checkTeacher(req);
  var from = norm(req.from), to = String(req.to || '').trim().slice(0, 20);
  if (!from || !to) throw new Error('חסר שם כיתה');
  var sh = gilayon().getSheetByName('תלמידים'), v = sh.getDataRange().getDisplayValues(), n = 0;
  for (var i = 1; i < v.length; i++) if (norm(v[i][3]) === from) { sh.getRange(i + 1, 4).setValue(to); n++; }
  return { ok: true, count: n };
};

// שם משתמש פנוי: מספר מ-101 (קל לילדים להקליד)
function nextUser(used) {
  for (var n = 101; n < 100000; n++) if (!used[String(n)] && !EZ_U.test(String(n))) return String(n);
  return 't' + Date.now();
}
function randomPw() { return String(1000 + Math.floor(Math.random() * 9000)); }


/* ---------- קבצים פרטיים: בדרייב של המורה, נפתחים רק לתלמידים שהוא בוחר ---------- */
var MAX_FILE = 25 * 1024 * 1024;

function hachanaExtra(ss) {
  ss.getSheetByName('קבצים פרטיים').getRange('A:G').setNumberFormat('@');
  ss.getSheetByName('קבצים שנשלחו').getRange('A:I').setNumberFormat('@');
  var h = ss.getSheetByName('הגדרות'), has = false;
  rows('הגדרות').forEach(function (r) { if (norm(r[0]) === norm('קוד לשליחת קבצים')) has = true; });
  if (!has) h.appendRow(['קוד לשליחת קבצים', '', 'מי שיודע את הקוד יכול לשלוח לך קבצים מהאתר. ריק = רק תלמידים מחוברים']);
  privateFolder('FILES_FOLDER', 'אוצר המלמד - קבצים פרטיים');
  privateFolder('SENT_FOLDER', 'אוצר המלמד - קבצים שנשלחו');
}

// תיקייה פרטית בדרייב (נוצרת פעם אחת, ולא משותפת עם אף אחד)
function privateFolder(key, name) {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty(key);
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder(name);
  props.setProperty(key, f.getId());
  return f;
}

function fileRows() {
  var sh = gilayon().getSheetByName('קבצים פרטיים');
  if (!sh) return [];
  return rows('קבצים פרטיים').filter(function (r) { return r[0].trim(); }).map(function (r) {
    return { id: r[0].trim(), name: r[1], lemi: r[2], visible: norm(r[3]) === 'כן', date: r[4], mime: r[5], size: Number(r[6]) || 0 };
  });
}

function filesFor(st) {
  return fileRows().filter(function (f) { return f.visible && String(f.lemi).trim() && isAssigned({ lemi: f.lemi }, st); })
    .map(function (f) { return { id: f.id, name: f.name, mime: f.mime, size: f.size, date: f.date }; });
}

ACTIONS.files = function (req) {
  checkTeacher(req);
  return { ok: true, files: fileRows() };
};

// העלאה מהמחשב של המורה, או קובץ שכבר יש בדרייב (קישור)
ACTIONS.fileAdd = function (req) {
  checkTeacher(req);
  var file;
  if (req.link) {
    var m = /[-\w]{25,}/.exec(String(req.link));
    if (!m) throw new Error('זה לא נראה כמו קישור לקובץ בדרייב');
    try { file = DriveApp.getFileById(m[0]); } catch (e) { throw new Error('לא מצאתי את הקובץ בדרייב שלך'); }
  } else {
    var bytes = Utilities.base64Decode(String(req.data || ''));
    if (!bytes.length) throw new Error('הקובץ ריק');
    if (bytes.length > MAX_FILE) throw new Error('הקובץ גדול מדי (עד 25MB). קובץ גדול: מעלים לדרייב ומדביקים כאן קישור');
    file = privateFolder('FILES_FOLDER', 'אוצר המלמד - קבצים פרטיים').createFile(Utilities.newBlob(bytes, String(req.mime || 'application/octet-stream'), String(req.name || 'קובץ').slice(0, 120)));
  }
  var sh = gilayon().getSheetByName('קבצים פרטיים');
  var date = Utilities.formatDate(new Date(), gilayon().getSpreadsheetTimeZone(), 'yyyy-MM-dd');
  sh.appendRow([file.getId(), file.getName(), String(req.lemi || '').slice(0, 200), req.visible ? 'כן' : 'לא', date, file.getMimeType(), String(file.getSize())]);
  return { ok: true, files: fileRows() };
};

// שינוי: למי, גלוי/מוסתר, שם. remove = הסרה מהרשימה (הקובץ נשאר בדרייב)
ACTIONS.fileSet = function (req) {
  checkTeacher(req);
  var sh = gilayon().getSheetByName('קבצים פרטיים'), v = sh.getDataRange().getDisplayValues();
  for (var i = 1; i < v.length; i++) {
    if (v[i][0].trim() !== String(req.id)) continue;
    if (req.remove) sh.deleteRow(i + 1);
    else {
      if (req.lemi != null) sh.getRange(i + 1, 3).setValue(String(req.lemi).slice(0, 200));
      if (req.visible != null) sh.getRange(i + 1, 4).setValue(req.visible ? 'כן' : 'לא');
      if (req.name) sh.getRange(i + 1, 2).setValue(String(req.name).slice(0, 120));
    }
    return { ok: true, files: fileRows() };
  }
  throw new Error('הקובץ לא נמצא ברשימה');
};

// תלמיד פותח קובץ: רק אם הוא גלוי ושייך לו
ACTIONS.fileGet = function (req) {
  var st = student(req);
  var f = filesFor(st).filter(function (x) { return x.id === String(req.id); })[0];
  if (!f) throw new Error('הקובץ לא נמצא');
  var file = DriveApp.getFileById(f.id), mime = file.getMimeType(), blob;
  // מסמך או מצגת של גוגל: נפתח כ-PDF
  if (/^application\/vnd\.google-apps\./.test(mime)) { blob = file.getAs('application/pdf'); mime = 'application/pdf'; }
  else blob = file.getBlob();
  var bytes = blob.getBytes();
  if (bytes.length > MAX_FILE) throw new Error('הקובץ גדול מדי לפתיחה כאן');
  return { ok: true, name: f.name, mime: mime, data: Utilities.base64Encode(bytes) };
};


/* ---------- שליחת קבצים למורה (בקוד שליחה, או תלמיד מחובר) ---------- */
var SEND_EXT = /\.(pdf|pptx?|ppsx?|docx?|xlsx?|jpe?g|png|gif|mp3|m4a|wav|html?|txt)$/i;
var MAX_SEND = 15 * 1024 * 1024;

ACTIONS.sendFile = function (req) {
  var who = '', code = '';
  if (req.u) { var st = student(req); who = st.name + ' (' + st.u + (st.kita ? ', כיתה ' + st.kita : '') + ')'; }
  else {
    rows('הגדרות').forEach(function (r) { if (norm(r[0]) === norm('קוד לשליחת קבצים')) code = String(r[1]).trim(); });
    if (!code || norm(req.code) !== norm(code)) { Utilities.sleep(800); throw new Error('קוד השליחה לא נכון'); }
  }
  var name = String(req.sender || '').trim().slice(0, 60), phone = String(req.phone || '').trim().slice(0, 30);
  if (!who && (!name || !/\d{6,}/.test(phone.replace(/\D/g, '')))) throw new Error('צריך למלא שם וטלפון');
  var fname = String(req.fname || '').replace(/[\\\/:*?"<>|]+/g, '_').trim().slice(0, 120);
  if (!SEND_EXT.test(fname)) throw new Error('אפשר לשלוח רק מצגת, וורד, אקסל, PDF, תמונה, שמע או דף אינטרנט');
  // הגבלה: עד 30 קבצים בשעה, כדי שלא יציפו
  var cache = CacheService.getScriptCache(), cnt = Number(cache.get('send_count') || 0);
  if (cnt >= 30) throw new Error('נשלחו הרבה קבצים בשעה האחרונה. אפשר לנסות שוב מאוחר יותר');
  var bytes = Utilities.base64Decode(String(req.data || ''));
  if (!bytes.length) throw new Error('הקובץ ריק');
  if (bytes.length > MAX_SEND) throw new Error('הקובץ גדול מדי (עד 15MB)');
  cache.put('send_count', String(cnt + 1), 3600);
  var file = privateFolder('SENT_FOLDER', 'אוצר המלמד - קבצים שנשלחו').createFile(Utilities.newBlob(bytes, 'application/octet-stream', fname));
  var ss = gilayon(), sh = ss.getSheetByName('קבצים שנשלחו');
  var id = Utilities.getUuid().slice(0, 8);
  sh.appendRow([id, Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm'), name, phone, who,
    String(req.note || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 500), fname, file.getUrl(), '']);
  return { ok: true };
};

ACTIONS.sentFiles = function (req) {
  checkTeacher(req);
  var sh = gilayon().getSheetByName('קבצים שנשלחו');
  if (!sh) return { ok: true, list: [] };
  return { ok: true, list: rows('קבצים שנשלחו').map(function (r) {
    return { id: r[0], date: r[1], sender: r[2], phone: r[3], who: r[4], note: r[5], fname: r[6], url: r[7], done: norm(r[8]) === 'כן', link: r[9] || '' };
  }).reverse().slice(0, 200) };
};

ACTIONS.sentFileDone = function (req) {
  checkTeacher(req);
  var sh = gilayon().getSheetByName('קבצים שנשלחו'), v = sh.getDataRange().getDisplayValues();
  for (var i = 1; i < v.length; i++) if (v[i][0] === String(req.id)) { sh.getRange(i + 1, 9).setValue(req.done ? 'כן' : ''); return { ok: true }; }
  throw new Error('לא נמצא');
};

// קוד השליחה, כדי שהמורה יראה וישנה אותו מכניסת המורה
ACTIONS.sendCode = function (req) {
  checkTeacher(req);
  var sh = gilayon().getSheetByName('הגדרות'), v = sh.getDataRange().getDisplayValues(), row = -1;
  for (var i = 1; i < v.length; i++) if (norm(v[i][0]) === norm('קוד לשליחת קבצים')) row = i;
  if (req.set != null) {
    var c = String(req.set).trim().slice(0, 30);
    if (c && c.length < 4) throw new Error('קוד של 4 תווים לפחות, או ריק כדי לסגור');
    if (row < 0) sh.appendRow(['קוד לשליחת קבצים', c, 'מי שיודע את הקוד יכול לשלוח לך קבצים מהאתר. ריק = רק תלמידים מחוברים']);
    else sh.getRange(row + 1, 2).setValue(c);
    return { ok: true, code: c };
  }
  return { ok: true, code: row < 0 ? '' : v[row][1] };
};


/* ---------- "שלח למנהל": מלמד שולח יצירה (חדר בריחה, משחק, פרק...) מתוך היוצרים באתר ----------
 * בלי קוד שליחה, אבל עם שם ופרטי קשר. היצירה נשמרת כקובץ בתיקייה הפרטית של הקבצים שנשלחו,
 * ומופיעה בכניסת המורה בלשונית הבקשות, ב"קבצים שנשלחו אליך". שום דבר לא עולה לאתר לבד.
 */
var MAX_SHLICHA = 8 * 1024 * 1024;
ACTIONS.shlichaLamenahel = function (req) {
  var name = String(req.name || '').trim().slice(0, 60), kesher = String(req.kesher || '').trim().slice(0, 80);
  if (name.length < 2) throw new Error('צריך לכתוב שם');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(kesher) && kesher.replace(/\D/g, '').length < 9) throw new Error('צריך לכתוב טלפון או מייל');
  var data = String(req.data || '');
  if (!data) throw new Error('אין מה לשלוח');
  if (data.length > MAX_SHLICHA) throw new Error('היצירה גדולה מדי לשליחה');
  // הגבלה: עד 30 שליחות בשעה (יחד עם שליחת קבצים), כדי שלא יציפו
  var cache = CacheService.getScriptCache(), cnt = Number(cache.get('send_count') || 0);
  if (cnt >= 30) throw new Error('נשלחו הרבה יצירות בשעה האחרונה. אפשר לנסות שוב מאוחר יותר');
  cache.put('send_count', String(cnt + 1), 3600);
  var cut = function (x, n) { return String(x == null ? '' : x).replace(/[\r\n\t]+/g, ' ').trim().slice(0, n); };
  var sug = cut(req.sug, 40) || 'יצירה', title = cut(req.title, 120);
  var fname = (sug + (title ? ' - ' + title : '') + ' - ' + name).replace(/[\\\/:*?"<>|]+/g, '_').slice(0, 150) + '.json';
  var file = privateFolder('SENT_FOLDER', 'אוצר המלמד - קבצים שנשלחו').createFile(Utilities.newBlob(data, 'application/json', fname));
  var ss = gilayon(), sh = ss.getSheetByName('קבצים שנשלחו');
  if (!sh) {
    sh = ss.insertSheet('קבצים שנשלחו');
    sh.appendRow(['מזהה', 'תאריך', 'שם', 'טלפון', 'מי', 'הערה', 'קובץ', 'קישור', 'טופל', 'קישור פתיחה']);
    sh.getRange('A:J').setNumberFormat('@');
  }
  var link = String(req.link || '');
  if (!/^https:\/\/[^\s]+$/.test(link) || link.length > 40000) link = '';
  var id = Utilities.getUuid().slice(0, 8);
  sh.appendRow([id, Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm'), name, kesher, '',
    ('📨 ' + sug + (title ? ': ' + title : '') + (req.note ? ' · ' + cut(req.note, 500) : '')).slice(0, 700), fname, file.getUrl(), '', link]);
  return { ok: true };
};

/* ---------- עריכת משימה שכבר נשלחה ---------- */

// ניקוי המשימה והשאלות שהמורה שלח מהאתר (גם ביצירה וגם בעריכה)
function cleanTask(req) {
  var t = req.task || {}, qs = (req.questions || []).slice(0, 300);
  var cut = function (x, n) { return String(x == null ? '' : x).replace(/[\r\n\t]+/g, ' ').trim().slice(0, n || 500); };
  var shem = cut(t.shem, 120);
  if (!shem) throw new Error('חסר שם למשימה');
  var rawTools = [].concat(t.tool || []).join(' ').split(/[\s,]+/).filter(String);
  var tools = toolList(rawTools.join(' '));
  if (rawTools.length !== tools.length) throw new Error('הקישורים צריכים להיות מתוך האתר');
  var KINDS = { open: K_OPEN, match: K_MATCH, order: K_ORDER };
  var clean = qs.map(function (q) {
    var kind = KINDS[q.type] || '';
    var right = kind === K_MATCH || kind === K_ORDER ? splitList(cut(q.right, 1500)).join(' | ') : cut(q.right, 300);
    return { q: cut(q.q), right: right, kind: kind, wrong: kind ? [] : (q.wrong || []).slice(0, 3).map(function (w) { return cut(w, 300); }), stage: cut(q.stage, 60), lvl: levelOf(q.lvl) };
  }).filter(function (q) {
    if (!q.q) return false;
    if (q.kind === K_OPEN) return true;
    if (q.kind === K_MATCH) return pairsOf(q.right).length >= 2;
    if (q.kind === K_ORDER) return splitList(q.right).length >= 2;
    return !!q.right;
  });
  if (!tools.length && !clean.length) throw new Error('אין שאלות במשימה');
  return { t: t, shem: shem, hesber: cut(t.hesber), lemi: cut(t.lemi, 200) || 'כולם', ad: isoDate(t.ad), tools: tools, nose: cut(t.nose, 60), manual: t.manual !== false, clean: clean,
    nekudot: numOrEmpty(t.nekudot, 0, 10000), kochavim: numOrEmpty(t.kochavim, 0, 100) };
}

// עמודות ב עד K בדף "משימות" (בלי הקוד)
function taskCells(c, active) {
  return [c.shem, c.hesber, c.lemi, active, c.ad, c.tools.map(function (x) { return 'https://otzar-hamelamed.github.io' + x; }).join(' '), c.nose, c.manual ? 'כן' : 'לא',
    String(c.nekudot), String(c.kochavim)];
}

function questionRows(kod, clean) {
  return clean.map(function (q) { return [kod, q.q, q.right, q.wrong[0] || '', q.wrong[1] || '', q.wrong[2] || '', q.stage, q.kind, q.lvl ? String(q.lvl) : '']; });
}

function taskRow(sh, kod) {
  var v = sh.getDataRange().getDisplayValues();
  for (var i = 1; i < v.length; i++) if (norm(v[i][0]) === norm(kod)) return { row: i + 1, v: v[i] };
  throw new Error('המשימה לא נמצאה');
}

// כל הפרטים של משימה, כולל התשובות הנכונות (רק למורה)
ACTIONS.taskGet = function (req) {
  checkTeacher(req);
  var r = taskRow(gilayon().getSheetByName('משימות'), req.kod), t = taskObj(r.v);
  var qs = rows('שאלות').filter(function (q) { return norm(q[0]) === norm(t.kod) && q[1].trim(); }).map(function (q) {
    return { q: q[1].trim(), right: String(q[2] || '').trim(), wrong: [q[3], q[4], q[5]].map(function (x) { return String(x || '').trim(); }).filter(String), stage: String(q[6] || '').trim(), kind: kindOf(q[7]), lvl: levelOf(q[8]) };
  });
  return { ok: true, task: t, questions: qs };
};

// שמירת שינויים במשימה: הפרטים, והשאלות מחליפות את הישנות (באותו מקום בגיליון)
ACTIONS.taskSave = function (req) {
  checkTeacher(req);
  if (EZOR && !ezorPatuach()) ezorMesima(req, req.kod);
  var c = cleanTask(req), ss = gilayon();
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ms = ss.getSheetByName('משימות'), r = taskRow(ms, req.kod), kod = r.v[0].trim();
    ms.getRange(r.row, 2, 1, 10).setNumberFormat('@').setValues([taskCells(c, r.v[4] || 'כן')]);
    var sh = ss.getSheetByName('שאלות'), last = sh.getLastRow();
    var old = last > 1 ? sh.getRange(2, 1, last - 1, 9).getValues() : [];
    var out = [], at = -1;
    old.forEach(function (row) {
      if (norm(row[0]) === norm(kod)) { if (at < 0) at = out.length; return; }
      out.push(row);
    });
    var fresh = questionRows(kod, c.clean);
    if (at < 0) at = out.length;
    out = out.slice(0, at).concat(fresh, out.slice(at));
    if (last > 1) sh.getRange(2, 1, last - 1, 9).clearContent();
    if (out.length > old.length) makom(sh, out.length - old.length, old.length + 1);
    if (out.length) sh.getRange(2, 1, out.length, 9).setNumberFormat('@').setValues(out.map(function (row) { return row.map(function (x) { return x == null ? '' : String(x); }); }));
  } finally {
    lock.releaseLock();
  }
  return { ok: true, kod: kod, count: c.clean.length };
};

// פתיחה או סגירה של משימה, או מחיקה (התוצאות של התלמידים נשארות בגיליון)
ACTIONS.taskSet = function (req) {
  checkTeacher(req);
  var ss = gilayon();
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ms = ss.getSheetByName('משימות'), r = taskRow(ms, req.kod);
    if (!req.remove) { ms.getRange(r.row, 5).setValue(req.active ? 'כן' : 'לא'); return { ok: true }; }
    ms.deleteRow(r.row);
    var sh = ss.getSheetByName('שאלות'), v = sh.getDataRange().getDisplayValues();
    for (var i = v.length - 1; i >= 1; i--) if (norm(v[i][0]) === norm(r.v[0])) sh.deleteRow(i + 1);
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
};


/* ---------- הודעה מהרב לתלמידים, ויעד כיתתי ---------- */
var H_MSG = ['מזהה', 'תאריך', 'למי (כיתה / שמות משתמש / כולם)', 'ההודעה', 'פעילה (כן/לא)'];
var H_GOAL = ['מזהה', 'למי (כיתה / כולם)', 'כמה נקודות', 'הפרס', 'נקודות כשהיעד נקבע', 'תאריך', 'פעיל (כן/לא)'];

// הדף נוצר לבד בפעם הראשונה (לא צריך להריץ שוב את הכנת הגיליון)
function sheetOf(name, head) {
  var ss = gilayon(), sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#f5e8c4');
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), head.length).setNumberFormat('@');
    try { sh.setRightToLeft(true); } catch (e) {}
  }
  return sh;
}
function sheetRows(name) { return gilayon().getSheetByName(name) ? rows(name) : []; }
function yes(s) { return ['לא', 'no', 'false', '0'].indexOf(norm(s)) < 0; }
function nowText() { return Utilities.formatDate(new Date(), gilayon().getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm'); }
function findRow(sh, id) {
  var v = sh.getDataRange().getDisplayValues();
  for (var i = 1; i < v.length; i++) if (v[i][0] === String(id)) return { row: i + 1, v: v[i] };
  throw new Error('לא נמצא');
}

function msgList() {
  return sheetRows('הודעות').filter(function (r) { return r[0].trim() && r[3].trim(); }).map(function (r) {
    return { id: r[0], date: r[1], lemi: r[2].trim() || 'כולם', text: r[3], active: yes(r[4]) };
  }).reverse();
}
function msgsFor(st) {
  return msgList().filter(function (m) { return m.active && isAssigned({ lemi: m.lemi }, st); }).slice(0, 5)
    .map(function (m) { return { id: m.id, date: m.date, text: m.text }; });
}

ACTIONS.hodaot = function (req) { checkTeacher(req); return { ok: true, list: msgList() }; };

ACTIONS.hodaaSave = function (req) {
  checkTeacher(req);
  var text = String(req.text || '').replace(/\r/g, '').trim().slice(0, 1500);
  if (!text) throw new Error('ההודעה ריקה');
  sheetOf('הודעות', H_MSG).appendRow([Utilities.getUuid().slice(0, 8), nowText(), String(req.lemi || 'כולם').trim().slice(0, 200) || 'כולם', text, 'כן']);
  return { ok: true, list: msgList() };
};

ACTIONS.hodaaSet = function (req) {
  checkTeacher(req);
  var sh = sheetOf('הודעות', H_MSG), r = findRow(sh, req.id);
  if (req.remove) sh.deleteRow(r.row); else sh.getRange(r.row, 5).setValue(req.active ? 'כן' : 'לא');
  return { ok: true, list: msgList() };
};

// סך הנקודות של כל התלמידים בקבוצה (כיתה או כולם)
function groupPoints(lemi, res, bonus) {
  var sum = 0, n = 0;
  rows('תלמידים').forEach(function (r) {
    var s = { u: r[0].trim(), kita: r[3].trim() };
    if (!s.u || !isAssigned({ lemi: lemi }, s)) return;
    sum += progressOf(s.u, res, bonus).points; n++;
  });
  return { sum: sum, n: n };
}
function goalList(res, bonus) {
  res = res || rows('תוצאות').map(resultObj); bonus = bonus || bonusMap();
  var cache = {};
  return sheetRows('יעדים').filter(function (r) { return r[0].trim(); }).map(function (r) {
    var lemi = r[1].trim() || 'כולם', g = cache[lemi] = cache[lemi] || groupPoints(lemi, res, bonus);
    var need = Math.max(1, Math.round(Number(r[2]) || 0)), got = Math.max(0, g.sum - (Number(r[4]) || 0));
    return { id: r[0], lemi: lemi, need: need, prize: r[3], date: r[5], active: yes(r[6]), got: got, n: g.n };
  }).reverse();
}
function goalsFor(st, res, bonus) {
  if (!gilayon().getSheetByName('יעדים')) return [];
  return goalList(res, bonus).filter(function (g) { return g.active && isAssigned({ lemi: g.lemi }, st); }).slice(0, 3)
    .map(function (g) { return { id: g.id, lemi: g.lemi, need: g.need, got: g.got, prize: g.prize }; });
}

ACTIONS.yaadim = function (req) { checkTeacher(req); return { ok: true, list: goalList() }; };

ACTIONS.yaadSave = function (req) {
  checkTeacher(req);
  var lemi = String(req.lemi || 'כולם').trim().slice(0, 60) || 'כולם';
  var need = Math.round(Number(req.need) || 0), prize = String(req.prize || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 200);
  if (need < 1) throw new Error('כמה נקודות צריך לצבור? (מספר)');
  if (!prize) throw new Error('מה הפרס?');
  // סופרים רק נקודות מעכשיו: שומרים כמה נקודות יש לכיתה ברגע זה
  var start = req.fromZero ? 0 : groupPoints(lemi, rows('תוצאות').map(resultObj), bonusMap()).sum;
  sheetOf('יעדים', H_GOAL).appendRow([Utilities.getUuid().slice(0, 8), lemi, String(need), prize, String(start), nowText(), 'כן']);
  return { ok: true, list: goalList() };
};

ACTIONS.yaadSet = function (req) {
  checkTeacher(req);
  var sh = sheetOf('יעדים', H_GOAL), r = findRow(sh, req.id);
  if (req.remove) sh.deleteRow(r.row); else sh.getRange(r.row, 7).setValue(req.active ? 'כן' : 'לא');
  return { ok: true, list: goalList() };
};

/* ---------- שמירה בענן: המשחקים שהמלמד מכין (היכל המשנה, היכל הגמרא, יוצר המשחקים, חדרי בריחה...) ----------
 * כל מלמד בוחר "קוד אישי" (8 תווים לפחות). מה שהוא מכין נשמר כקובץ בתיקייה פרטית בדרייב שלך,
 * ובכל מחשב שמקלידים בו את אותו הקוד - המשחקים נפתחים. שם הקובץ מוצפן, כך שאי אפשר לדעת ממנו את הקוד.
 */
var ANAN_MAX = 20 * 1024 * 1024;   // עד 20MB לכל קוד
var ANAN_FILES = 400;              // עד 400 קודים (מלמדים) בסך הכל

function ananName(kod) {
  kod = String(kod == null ? '' : kod).trim();
  if (kod.length < 8 || kod.length > 64) throw new Error('הקוד האישי צריך להיות באורך 8 תווים לפחות.');
  var props = PropertiesService.getScriptProperties(), salt = props.getProperty('ANAN_SALT');
  if (!salt) { salt = Utilities.getUuid(); props.setProperty('ANAN_SALT', salt); }
  var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + kod, Utilities.Charset.UTF_8);
  return 'anan-' + d.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('') + '.json';
}

function ananFile(kod) {
  var name = ananName(kod), folder = privateFolder('ANAN_FOLDER', 'אוצר המלמד - שמירה בענן');
  var it = folder.getFilesByName(name);
  return { folder: folder, name: name, file: it.hasNext() ? it.next() : null };
}

function ananRead(f) {
  try { var o = JSON.parse(f.getBlob().getDataAsString('UTF-8')); return { v: Number(o.v) || 0, data: o.data || null }; }
  catch (e) { return { v: 0, data: null }; }
}

ACTIONS.ananGet = function (req) {
  var a = ananFile(req.kod);
  if (a.file) { var r = ananRead(a.file); return { ok: true, v: r.v, data: r.data }; }
  // קוד שלא קיים: סופרים, כדי שאי אפשר יהיה לנחש קודים בלי סוף
  var cache = CacheService.getScriptCache(), miss = Number(cache.get('anan_miss') || 0);
  if (miss >= 40) throw new Error('היו יותר מדי ניסיונות עם קודים חדשים. נסו שוב בעוד רבע שעה.');
  cache.put('anan_miss', String(miss + 1), 900);
  return { ok: true, v: 0, data: null, fresh: true };
};

ACTIONS.ananPut = function (req) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var a = ananFile(req.kod), cur = a.file ? ananRead(a.file) : { v: 0, data: null };
    // מכשיר אחר שמר בינתיים: מחזירים את מה שיש, והאתר ממזג ושולח שוב
    if ((Number(req.v) || 0) !== cur.v) return { ok: true, conflict: true, v: cur.v, data: cur.data };
    var text = JSON.stringify({ v: cur.v + 1, at: nowText(), data: req.data || {} });
    if (text.length > ANAN_MAX) throw new Error('יש יותר מדי חומר לשמירה בענן (מעל 20MB). אפשר למחוק משחקים ישנים.');
    if (a.file) a.file.setContent(text);
    else {
      var n = 0, it = a.folder.getFiles(); while (it.hasNext() && n <= ANAN_FILES) { it.next(); n++; }
      if (n >= ANAN_FILES) throw new Error('השמירה בענן מלאה. כתבו לנו בתיבת הבקשות.');
      a.folder.createFile(a.name, text, MimeType.PLAIN_TEXT);
    }
    return { ok: true, v: cur.v + 1 };
  } finally { lock.releaseLock(); }
};

/* ---------- 🖥️ מחשבי הכיתה: המורה קובע מהאתר מה מופיע במחשבים של התלמידים ----------
 * במחשב של התלמיד פתוח הדף /tachana/, והוא שואל כאן כל כמה שניות מה להציג.
 * מה שהמורה קבע נשמר ב-Script Properties, ועותק מהיר בזיכרון הזמני. מי מחובר כרגע - רק בזיכרון הזמני.
 * all = לכל המחשבים, one = מה ששונה במחשב מסוים (גובר על all). בכל אחד:
 *   c = מה מוצג, d = מסך חשוך, x = משפט על המסך החשוך, r = מתי שוחרר, o = מתי הוציאו את התלמיד מהחשבון, n = שם המחשב
 */
var TCH_PROP = 'TACHANA', TCH_MAX = 60;
var TCH_MODES = ['wait', 'task', 'url', 'talmid', 'site'];

function tchCut(x, n) { return String(x == null ? '' : x).replace(/[\r\n\t]+/g, ' ').trim().slice(0, n); }

function tchLoad() {
  var cache = CacheService.getScriptCache(), t = cache.get('tch_state');
  if (!t) {
    t = PropertiesService.getScriptProperties().getProperty(TCH_PROP);
    if (t) cache.put('tch_state', t, 21600);
  }
  return t ? JSON.parse(t) : null;
}

function tchSave(s) {
  var t = JSON.stringify(s);
  if (Utilities.newBlob(t).getBytes().length > 8800)   // גוגל מרשה עד 9KB
     throw new Error('יש יותר מדי הוראות שונות למחשבים שונים. לחצו קודם על הוראה אחת לכל המחשבים.');
  PropertiesService.getScriptProperties().setProperty(TCH_PROP, t);
  CacheService.getScriptCache().put('tch_state', t, 21600);
}

// מה שתקף למחשב אחד
function tchFor(s, id) {
  var a = s.all || {}, b = (s.one || {})[id] || {}, pick = function (k, d) { return b[k] !== undefined ? b[k] : a[k] !== undefined ? a[k] : d; };
  return { c: pick('c', { m: 'wait' }), d: pick('d', 0), x: pick('x', ''), n: b.n || '', r: Math.max(a.r || 0, b.r || 0), o: Math.max(a.o || 0, b.o || 0) };
}

// המחשב של התלמיד שואל מה להציג, ומספר מי הוא ומה פתוח אצלו
ACTIONS.tachana = function (req) {
  var s = tchLoad(), id = String(req.id || '');
  if (!s || String(req.kod || '') !== s.kod) throw new Error('המחשב הזה לא מחובר לכיתה. צריך להוריד קובצי התקנה חדשים מכניסת המורה.');
  if (!/^[a-z0-9]{6,20}$/.test(id)) throw new Error('מחשב לא מוכר');
  var cache = CacheService.getScriptCache(), now = Date.now(), e = tchFor(s, id);
  var ids = JSON.parse(cache.get('tch_ids') || '[]');
  if (ids.indexOf(id) < 0) {
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      ids = JSON.parse(cache.get('tch_ids') || '[]');
      if (ids.indexOf(id) < 0) { ids.push(id); cache.put('tch_ids', JSON.stringify(ids.slice(-TCH_MAX)), 21600); }
    } finally { lock.releaseLock(); }
  }
  cache.put('tch_p_' + id, JSON.stringify({ id: id, n: e.n || tchCut(req.n, 30), u: tchCut(req.u, 40), p: tchCut(req.p, 80), at: now }), 90);
  // since = מתי המחשב נפתח (לפי השעון של גוגל). שחרור שהיה לפני שנפתח כבר לא נחשב
  var since = Number(req.since) || now, out = { ok: true, now: now, c: e.c, d: e.d, x: e.x, o: e.o > since ? e.o : 0 };
  if (e.n) out.n = e.n;
  if (e.r > since) out.out = '/tachana/sof/?t=' + s.tok;
  return out;
};

function tchView(s) {
  var cache = CacheService.getScriptCache(), ids = JSON.parse(cache.get('tch_ids') || '[]'), list = [];
  if (ids.length) {
    var got = cache.getAll(ids.map(function (i) { return 'tch_p_' + i; }));
    ids.forEach(function (i) {
      var t = got['tch_p_' + i];
      if (!t) return;
      var p = JSON.parse(t), e = tchFor(s, i);
      list.push({ id: i, n: e.n || p.n, u: p.u, p: p.p, at: p.at, c: e.c, d: e.d });
    });
  }
  return { ok: true, now: Date.now(), kod: s.kod, tok: s.tok, all: s.all || {}, list: list };
}

ACTIONS.tachanaGet = function (req) {
  checkTeacher(req);
  var s = tchLoad();
  if (!s) {
    var rnd = function () { return Utilities.getUuid().replace(/-/g, ''); };
    s = { kod: rnd().slice(0, 16), tok: rnd(), all: { c: { m: 'wait' }, d: 0 }, one: {} };
    tchSave(s);
  }
  return tchView(s);
};

// who = רשימת מחשבים, או ריק = כולם
ACTIONS.tachanaSet = function (req) {
  checkTeacher(req);
  var q = req.set || {}, set = {}, now = Date.now();
  if (q.c) {
    var c = { m: String(q.c.m || '') };
    if (TCH_MODES.indexOf(c.m) < 0) throw new Error('הוראה לא מוכרת');
    if (c.m === 'task') { c.k = tchCut(q.c.k, 60); if (!c.k) throw new Error('לא נבחרה משימה'); }
    if (c.m === 'url') { c.u = toolPath(q.c.u).slice(0, 300); if (!c.u || /^\/(tachana|talmid)(\/|$)/.test(c.u)) throw new Error('אפשר להציג רק דפים מהאתר'); }
    if (q.c.t) c.t = tchCut(q.c.t, 60);
    set.c = c;
  }
  if (q.d !== undefined) { set.d = q.d ? 1 : 0; set.x = q.d ? tchCut(q.x, 120) : ''; }
  if (q.r) set.r = now;
  if (q.o) set.o = now;
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var s = tchLoad();
    if (!s) throw new Error('פתחו מחדש את הלשונית "מחשבי הכיתה"');
    s.one = s.one || {}; s.all = s.all || {};
    var who = (req.who || []).map(String).filter(function (i) { return /^[a-z0-9]{6,20}$/.test(i); }).slice(0, TCH_MAX);
    if (who.length) {
      if (q.n !== undefined && who.length === 1) set.n = tchCut(q.n, 30);
      who.forEach(function (i) { var o = s.one[i] = s.one[i] || {}; Object.keys(set).forEach(function (k) { o[k] = set[k]; }); });
    } else {
      // הוראה לכולם מבטלת את מה שנקבע באותו עניין למחשב מסוים
      Object.keys(set).forEach(function (k) { s.all[k] = set[k]; });
      Object.keys(s.one).forEach(function (i) {
        Object.keys(set).forEach(function (k) { delete s.one[i][k]; });
        if (!Object.keys(s.one[i]).length) delete s.one[i];
      });
    }
    tchSave(s);
    return tchView(s);
  } finally { lock.releaseLock(); }
};

/* ---------- ✨ בינה מלאכותית (AI): "בנה לי עם AI" בחדרי הבריחה, בהיכלות וביוצר המשחקים ----------
 * המפתחות שמורים רק כאן: Project Settings > Script Properties > GEMINI_KEY ו-GROQ_KEY (הגיבוי, לא חובה).
 * קודם ג'ימני. כשהמכסה שלו נגמרת (או שהוא לא עונה) - Groq. כשגם הוא לא עונה, האתר מציע "העתקת הנחיה".
 * מגבלות ביום (אפשר לשנות בגיליון, בדף "הגדרות"): לכל האתר, ולכל מלמד לפי הקוד האישי שלו (הקוד של השמירה בענן).
 * לא חובה: GEMINI_MODEL / GROQ_MODEL בהגדרות הסקריפט, כדי לבחור דגם מסוים.
 * תמונות (לא חובה): CF_ACCOUNT ו-CF_TOKEN של Cloudflare Workers AI. בלעדיהם האתר מציע הנחיה להעתקה, ואין כפתור יצירה.
 */
var AI_SITE_DEF = 100, AI_MORE_DEF = 10;
var AI_SET_SITE = 'AI - יצירות ביום לכל האתר', AI_SET_MORE = 'AI - יצירות ביום לכל מלמד';
var AI_MAX_PROMPT = 60000;              // אורך ההנחיה (תווים)
var AI_MAX_AUDIO = 12 * 1024 * 1024;    // הקלטה (בבסיס 64): בערך 6 דקות

function aiSettings() {
  var site = null, more = null;
  try {
    rows('הגדרות').forEach(function (r) {
      if (norm(r[0]) === norm(AI_SET_SITE)) site = Number(r[1]);
      if (norm(r[0]) === norm(AI_SET_MORE)) more = Number(r[1]);
    });
    var h = gilayon().getSheetByName('הגדרות');
    if (h && site === null) h.appendRow([AI_SET_SITE, AI_SITE_DEF, 'כמה פעמים ביום כל המלמדים יחד יכולים ללחוץ "בנה לי עם AI"']);
    if (h && more === null) h.appendRow([AI_SET_MORE, AI_MORE_DEF, 'כמה פעמים ביום כל מלמד יכול ללחוץ "בנה לי עם AI"']);
  } catch (e) {}
  return { site: isNaN(site) || site === null ? AI_SITE_DEF : Math.max(0, site), more: isNaN(more) || more === null ? AI_MORE_DEF : Math.max(0, more) };
}

// מי המלמד: הקוד האישי (בלי לשמור אותו), ומונה של היום
function aiWho(kod) { return ananName(kod).slice(5, 21); }
function aiCount() {
  var p = PropertiesService.getScriptProperties(), c = {};
  try { c = JSON.parse(p.getProperty('AI_COUNT') || '{}'); } catch (e) {}
  if (c.d !== today()) c = { d: today(), site: 0, t: {} };
  return c;
}
function aiLeft(c, who, lim) {
  return { left: Math.max(0, Math.min(lim.more - (c.t[who] || 0), lim.site - c.site)), max: lim.more, siteLeft: Math.max(0, lim.site - c.site) };
}

ACTIONS.aiMatzav = function (req) {
  var who = aiWho(req.kod), lim = aiSettings(), p = PropertiesService.getScriptProperties();
  var r = aiLeft(aiCount(), who, lim);
  r.ok = true; r.ready = !!(p.getProperty('GEMINI_KEY') || p.getProperty('GROQ_KEY'));
  r.tmunot = !!(p.getProperty('CF_ACCOUNT') && p.getProperty('CF_TOKEN'));
  return r;
};

ACTIONS.ai = function (req) {
  var who = aiWho(req.kod), lim = aiSettings(), p = PropertiesService.getScriptProperties();
  if (!p.getProperty('GEMINI_KEY') && !p.getProperty('GROQ_KEY')) return { ok: false, off: true, error: 'ה-AI עוד לא חובר לאתר.' };
  var prompt = String(req.prompt || '');
  if (prompt.length < 20) throw new Error('חסרה ההנחיה.');
  if (prompt.length > AI_MAX_PROMPT) throw new Error('החומר ארוך מדי. אפשר לקצר, או לחלק לכמה פעמים.');
  var audio = req.audio && req.audio.data ? { mime: String(req.audio.mime || 'audio/wav').slice(0, 40), data: String(req.audio.data) } : null;
  if (audio && audio.data.length > AI_MAX_AUDIO) throw new Error('ההקלטה ארוכה מדי. אפשר להקליט עד 5 דקות.');
  var c = aiCount(), l = aiLeft(c, who, lim);
  if (lim.site - c.site <= 0) return { ok: false, limit: 'site', left: 0, max: lim.more, error: 'נגמרו היצירות של כל האתר להיום. אפשר להשתמש ב"העתקת ההנחיה", או לנסות מחר.' };
  if (l.left <= 0) return { ok: false, limit: 'more', left: 0, max: lim.more, error: 'נגמרו היצירות שלך להיום (' + lim.more + ' ביום). אפשר להשתמש ב"העתקת ההנחיה", או לנסות מחר.' };

  var res = null, errs = [];
  if (p.getProperty('GEMINI_KEY')) { try { res = aiGemini(prompt, audio); } catch (e) { errs.push('ג\'ימני: ' + (e.message || e)); } }
  if (!res && p.getProperty('GROQ_KEY')) { try { res = aiGroq(prompt, audio); } catch (e) { errs.push('Groq: ' + (e.message || e)); } }
  if (!res) return { ok: false, busy: true, left: l.left, max: lim.more, error: 'ה-AI לא ענה עכשיו (אולי עמוס, או שנגמרה המכסה החינמית שלו להיום). לא ירדה לך יצירה. אפשר לנסות שוב בעוד כמה דקות, או להשתמש ב"העתקת ההנחיה".', detail: errs.join(' | ').slice(0, 400) };

  l = aiLeft(aiUsed(who), who, lim);
  return { ok: true, text: res.text, by: res.by, left: l.left, max: lim.more };
};

// רק יצירה שהצליחה נספרת
function aiUsed(who) {
  var p = PropertiesService.getScriptProperties(), lock = LockService.getScriptLock(), c;
  lock.waitLock(10000);
  try {
    c = aiCount(); c.site++; c.t[who] = (c.t[who] || 0) + 1;
    p.setProperty('AI_COUNT', JSON.stringify(c));
  } finally { lock.releaseLock(); }
  return c;
}

/* תמונה לחוברת עבודה. המחולל מבין אנגלית טוב יותר, ולכן ג'ימני (או Groq) מתרגם קודם את התיאור.
 * הכללים (רק גברים ובנים, לבוש צנוע, בלי כתב) נוספים כאן, כך שאי אפשר לשלוח בלעדיהם. */
var AI_STYLES = {
  mayim: 'Soft watercolor children\'s book illustration, warm cheerful colors',
  iyur: 'Clean simple flat illustration, clear shapes, few colors, white background',
  kav: 'Coloring book page, thick clean black outlines on pure white background, no color, no shading, large empty areas'
};
ACTIONS.aiTmuna = function (req) {
  var who = aiWho(req.kod), lim = aiSettings(), p = PropertiesService.getScriptProperties(), acc = p.getProperty('CF_ACCOUNT'), tok = p.getProperty('CF_TOKEN');
  if (!acc || !tok) return { ok: false, off: true, error: 'יצירת תמונות עוד לא חוברה לאתר.' };
  var text = String(req.text || '').trim().slice(0, 600);
  if (text.length < 3) throw new Error('חסר תיאור של התמונה.');
  if (aiLeft(aiCount(), who, lim).left <= 0) return { ok: false, limit: 'more', left: 0, max: lim.more, error: 'נגמרו היצירות להיום. אפשר להעתיק את ההנחיה, או לנסות מחר.' };
  var ask = 'Translate this picture description to one short English paragraph for an image generator. The picture is for a strictly Orthodox Jewish boys\' school. Describe only men and boys (with kippah, white shirt, dark trousers, tzitzit), scenery and objects. Never mention women or girls: replace them with a boy, a man or an object. If the description is not suitable for young children, answer only NO. Answer only with the paragraph.\n\nDescription: ' + text;
  var en = '';
  try { en = aiGemini(ask, null).text; } catch (e) { try { en = aiGroq(ask, null).text; } catch (e2) {} }
  en = String(en || '').trim();
  if (!en) return { ok: false, busy: true, error: 'ה-AI לא ענה עכשיו. לא ירדה לך יצירה. אפשר לנסות שוב, או להעתיק את ההנחיה.' };
  if (/^no\b/i.test(en)) return { ok: false, error: 'אי אפשר לצייר את התיאור הזה. נסו תיאור אחר.' };
  var prompt = (AI_STYLES[req.style] || AI_STYLES.mayim) + '. ' + en.slice(0, 1200) + ' If there are people, only Orthodox Jewish boys and men in modest clothing. The image must not show any woman, women, or girls over the age of 6, or any part of them. No text, no letters, no numbers, no religious symbols of other faiths. A menorah has straight diagonal branches, and the Tablets of the Law are square.';
  var img = '';
  try {
    var j = aiFetch('https://api.cloudflare.com/client/v4/accounts/' + encodeURIComponent(acc) + '/ai/run/@cf/black-forest-labs/flux-1-schnell', { method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + tok }, payload: JSON.stringify({ prompt: prompt.slice(0, 2040), steps: 6 }) });
    img = j && j.result && j.result.image || j && j.image || '';
  } catch (e) { return { ok: false, busy: true, error: 'מחולל התמונות לא ענה עכשיו (אולי נגמרה המכסה החינמית להיום). לא ירדה לך יצירה.', detail: String(e.message || e).slice(0, 200) }; }
  if (!img) return { ok: false, busy: true, error: 'לא התקבלה תמונה. לא ירדה לך יצירה. אפשר לנסות שוב.' };
  return { ok: true, mime: /^iVBOR/.test(img) ? 'image/png' : 'image/jpeg', data: img, left: aiLeft(aiUsed(who), who, lim).left, max: lim.more };
};

function aiFetch(url, opt) {
  opt.muteHttpExceptions = true;
  var r = UrlFetchApp.fetch(url, opt), code = r.getResponseCode(), body = r.getContentText();
  var j = null; try { j = JSON.parse(body); } catch (e) {}
  if (code >= 300) {
    var m = j && j.error && (j.error.message || j.error) || body.slice(0, 200);
    var err = new Error(code + ' ' + String(m).slice(0, 200)); err.code = code; throw err;
  }
  return j;
}

// הדגמים של ג'ימני משתנים מדי פעם: בוחרים לבד את ה-Flash החדש ביותר (ואחריו Flash-Lite, שיש לו מכסה נפרדת)
function aiGeminiModels(key) {
  var fixed = PropertiesService.getScriptProperties().getProperty('GEMINI_MODEL');
  if (fixed) return [fixed.replace(/^models\//, '')];
  var cache = CacheService.getScriptCache(), hit = cache.get('ai_gm');
  if (hit) return JSON.parse(hit);
  var list = [];
  try {
    var j = aiFetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key } });
    list = (j.models || []).filter(function (m) {
      return (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0 && /^models\/gemini-\d+(\.\d+)?-flash(-lite)?$/.test(m.name);
    }).map(function (m) { return m.name.replace(/^models\//, ''); });
  } catch (e) {}
  var ver = function (n) { return Number((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1]) || 0; };
  list.sort(function (a, b) { var la = /lite/.test(a), lb = /lite/.test(b); return la !== lb ? (la ? 1 : -1) : ver(b) - ver(a); });
  var flash = list.filter(function (n) { return !/lite/.test(n); }), lite = list.filter(function (n) { return /lite/.test(n); });
  var out = flash.slice(0, 1).concat(lite.slice(0, 1));
  if (!out.length) out = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'];
  cache.put('ai_gm', JSON.stringify(out), 6 * 3600);
  return out;
}

function aiGemini(prompt, audio) {
  var key = PropertiesService.getScriptProperties().getProperty('GEMINI_KEY');
  var parts = [{ text: prompt }];
  if (audio) parts.push({ inline_data: { mime_type: audio.mime, data: audio.data } });
  var models = aiGeminiModels(key), last = null;
  for (var i = 0; i < models.length; i++) {
    var model = models[i];
    // חשיבה קצרה, כדי שהתשובה תגיע מהר
    var think = /gemini-2\./.test(model) ? { thinkingBudget: /lite/.test(model) ? 0 : 1024 } : { thinkingLevel: 'low' };
    var body = { contents: [{ role: 'user', parts: parts }], generationConfig: { temperature: 0.7, maxOutputTokens: 32768, thinkingConfig: think } };
    for (var tryNo = 0; tryNo < 2; tryNo++) {
      try {
        var j = aiFetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
          method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: JSON.stringify(body)
        });
        var cand = j && j.candidates && j.candidates[0];
        var text = cand && cand.content && (cand.content.parts || []).filter(function (x) { return !x.thought; }).map(function (x) { return x.text || ''; }).join('');
        if (!text) throw new Error('תשובה ריקה' + (cand && cand.finishReason ? ' (' + cand.finishReason + ')' : ''));
        return { text: text, by: 'gemini' };
      } catch (e) {
        last = e;
        // דגם שלא מכיר את הגדרת החשיבה: מנסים שוב בלעדיה
        if (e.code === 400 && /think/i.test(e.message) && body.generationConfig.thinkingConfig) { delete body.generationConfig.thinkingConfig; continue; }
        if (e.code === 404) CacheService.getScriptCache().remove('ai_gm');
        break;
      }
    }
  }
  throw last || new Error('לא ענה');
}

function aiGroq(prompt, audio) {
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('GROQ_KEY');
  if (audio) {
    // ל-Groq אין שמיעה: קודם הופכים את ההקלטה לטקסט, ואז שולחים אותו
    var blob = Utilities.newBlob(Utilities.base64Decode(audio.data), audio.mime, 'hakalata.' + (/wav/.test(audio.mime) ? 'wav' : 'webm'));
    var t = aiFetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'post', headers: { Authorization: 'Bearer ' + key },
      payload: { file: blob, model: 'whisper-large-v3', language: 'he', response_format: 'json' }
    });
    prompt += '\n\nתמלול ההקלטה של המלמד (ייתכנו בו שגיאות שמיעה קטנות):\n' + (t && t.text || '');
  }
  var models = (p.getProperty('GROQ_MODEL') || 'openai/gpt-oss-120b,llama-3.3-70b-versatile').split(','), last = null;
  for (var i = 0; i < models.length; i++) {
    var m = models[i].trim(), body = { model: m, messages: [{ role: 'user', content: prompt }], temperature: 0.7, max_completion_tokens: 12000 };
    if (/gpt-oss/.test(m)) { body.reasoning_effort = 'low'; body.include_reasoning = false; }
    try {
      var j = aiFetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + key }, payload: JSON.stringify(body)
      });
      var text = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      if (text) return { text: text, by: 'groq' };
      last = new Error('תשובה ריקה');
    } catch (e) { last = e; }
  }
  throw last || new Error('לא ענה');
}

// בדיקה ידנית מתוך עורך הסקריפט: בוחרים aiBdika ולוחצים Run (הפעלה)
function aiBdika() {
  var p = PropertiesService.getScriptProperties();
  if (p.getProperty('GEMINI_KEY')) {
    CacheService.getScriptCache().remove('ai_gm');
    Logger.log('דגמי ג\'ימני: ' + aiGeminiModels(p.getProperty('GEMINI_KEY')).join(', '));
    try { Logger.log('ג\'ימני ✓ ' + aiGemini('כתוב רק את המילה: שלום', null).text); } catch (e) { Logger.log('ג\'ימני ✗ ' + e.message); }
  } else Logger.log('ג\'ימני: חסר GEMINI_KEY');
  if (p.getProperty('GROQ_KEY')) {
    try { Logger.log('Groq ✓ ' + aiGroq('כתוב רק את המילה: שלום', null).text); } catch (e) { Logger.log('Groq ✗ ' + e.message); }
  } else Logger.log('Groq: חסר GROQ_KEY (לא חובה)');
  Logger.log('מגבלות: ' + JSON.stringify(aiSettings()));
}


/* ==========================================================================
 * שדרוג אזור התלמיד (כ"ט כסלו תשפ"ז): נקודות וכוכבים לכל משימה, רמות, חמשת הראשונים,
 * מבצעים, שאלה פרטית לרב, שאלת היום וחוקר התורה, אתגר חזרה, ספירת העומר, בנק שאלות ושיתוף באתר
 * ========================================================================== */

/* ---------- נקודות וכוכבים לכל משימה ---------- */

// כמה המשימה שווה מעצמה (בלי מה שהמורה קבע), לפי השאלות שבאמת מופיעות לתלמיד ברמה שלו
function naturalMax(t, lvl) {
  var qs = questions(t.kod, lvl), qStages = {};
  qs.forEach(function (q) { if (q.kind !== K_OPEN) qStages[q.stage] = 1; });
  // משימת צפייה בלבד (מצגת, סרטון או דף): כוכב לכל דבר שצפו בו. בכל תוכנה אחרת אפשר להגיע ל-3
  var steps = String(t.tool || '').split(/\s+/).filter(String), view = steps.length && steps.every(function (p) { return /^\/sifriya\//.test(p); });
  var toolStars = !steps.length ? 0 : view ? Math.min(3, steps.length) : 3;
  return {
    tool: t.tool ? P_TOOL + toolStars * P_STAR : 0, toolStars: toolStars,
    // שלב שכולו שאלות פתוחות: בלי כוכבים, ולכן גם בלי הנקודות של הכוכבים
    q: qs.length * P_RIGHT + Object.keys(qStages).length * 3 * P_STAR, qStars: Object.keys(qStages).length * 3
  };
}

// המורה קבע (עמודות J ו-K): כמה נקודות המשימה שווה, וכמה כוכבים לכל היותר. הכל עובר יחסית
function taskScale(t, lvl) {
  var n = naturalMax(t, lvl), nat = n.tool + n.q, natStars = n.toolStars + n.qStars;
  var fp = t.nekudot === '' || t.nekudot == null || !nat ? 1 : t.nekudot / nat;
  var fs = t.kochavim === '' || t.kochavim == null || !natStars ? 1 : t.kochavim / natStars;
  return {
    fp: fp,
    max: fp === 1 && (t.nekudot === '' || t.nekudot == null) ? nat : Number(t.nekudot),
    maxStars: fs === 1 && (t.kochavim === '' || t.kochavim == null) ? natStars : Number(t.kochavim),
    points: function (part, p) { return Math.round(p * fp); },
    stars: function (part, st) { return Math.round(st * fs); }
  };
}

/* ---------- הגדרות שהמורה קובע מהאתר ---------- */
var SET_MIN = 'זמן מינימום למשחק (שניות)';
var SET_DEFS = [
  [SET_MIN, '60', 'סיום משחק במשימה נחשב רק אחרי הזמן הזה. 0 = בלי הגבלה'],
  ['חמשת הראשונים', 'כיתה', 'טבלת חמשת הראשונים באזור התלמיד: כיתה (רק מהכיתה שלו) / כולם / לא'],
  ['חמשת הראשונים לפי', 'הכל', 'הכל = כל הנקודות מתחילת השנה, שבוע = רק הנקודות של השבוע'],
  ['אתגר חזרה', 'כן', 'שאלות שהתלמיד טעה בהן חוזרות אחרי יום, שבוע וחודש (רשות לתלמיד). כן / לא'],
  ['שאלת היום', 'כן', 'שאלה אחת בכל יום בכניסה לאזור התלמיד. כן / לא'],
  ['שאלת היום - נושאים', '', 'מאילו נושאים (עם פסיק ביניהם). ריק = מכל הנושאים'],
  ['חוקר התורה - יעד', '20', 'כמה שאלות היום צריך לענות נכון כדי להיות "חוקר התורה"'],
  ['ספירת העומר - נקודות ליום', '5', 'כמה נקודות התלמיד מקבל על כל יום שסימן שספר. 0 = בלי משימת ספירת העומר']
];
var SET_CACHE = null;
function settings() {
  if (SET_CACHE) return SET_CACHE;
  var m = {};
  SET_DEFS.forEach(function (d) { m[d[0]] = d[1]; });
  rows('הגדרות').forEach(function (r) {
    var k = String(r[0]).trim();
    SET_DEFS.forEach(function (d) { if (norm(d[0]) === norm(k)) m[d[0]] = String(r[1]).trim(); });
  });
  return SET_CACHE = m;
}

ACTIONS.hagdarotGet = function (req) {
  checkTeacher(req);
  return { ok: true, set: settings(), defs: SET_DEFS };
};

ACTIONS.hagdarotSave = function (req) {
  checkTeacher(req);
  var sh = gilayon().getSheetByName('הגדרות'), set = req.set || {};
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var v = sh.getDataRange().getDisplayValues();
    SET_DEFS.forEach(function (d) {
      if (!(d[0] in set)) return;
      var val = String(set[d[0]] == null ? '' : set[d[0]]).replace(/[\r\n\t]+/g, ' ').trim().slice(0, 200);
      for (var i = 1; i < v.length; i++) if (norm(v[i][0]) === norm(d[0])) { sh.getRange(i + 1, 2).setNumberFormat('@').setValue(val); return; }
      sh.appendRow([d[0], val, d[2]]);
      v.push([d[0], val, d[2]]);
    });
  } finally {
    lock.releaseLock();
  }
  SET_CACHE = null;
  return { ok: true, set: settings() };
};

/* ---------- רמות: 1 קל, 2 רגיל, 3 מתקדם ---------- */

// המורה נותן רמה לתלמידים (אחד, כמה או כיתה שלמה)
ACTIONS.ramot = function (req) {
  checkTeacher(req);
  var want = {};
  (req.items || []).slice(0, 500).forEach(function (x) { var l = levelOf(x.lvl); if (l) want[norm(x.u)] = String(l); });
  var sh = gilayon().getSheetByName('תלמידים');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var n = 0;
  try {
    sh.getRange(1, 5).setValue(HEADERS['תלמידים'][4]).setFontWeight('bold').setBackground('#f5e8c4');
    var v = sh.getDataRange().getDisplayValues();
    for (var i = 1; i < v.length; i++) {
      var l = want[norm(v[i][0])];
      if (l) { sh.getRange(i + 1, 5).setNumberFormat('@').setValue(l); n++; }
    }
  } finally {
    lock.releaseLock();
  }
  return { ok: true, count: n };
};

/* ---------- חמשת הראשונים ---------- */

// יום ראשון של השבוע הזה
function weekStart() {
  var t = today(), d = new Date(t + 'T12:00:00Z');
  return addDays(t, -d.getUTCDay());
}
function addDays(iso, n) {
  var d = new Date(String(iso).slice(0, 10) + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function topFor(st, res, bonus, set) {
  var mode = norm(set['חמשת הראשונים'] || 'כיתה');
  if (mode === 'לא' || mode === 'no') return null;
  var all = /כול|הכל/.test(mode), week = /שבוע/.test(norm(set['חמשת הראשונים לפי']));
  var since = week ? weekStart() : '', resB = null, bonusB = null;
  if (since) { resB = res.filter(function (r) { return String(r.date).slice(0, 10) < since; }); bonusB = bonusMap(since); }
  var list = [];
  rows('תלמידים').forEach(function (r) {
    var u = r[0].trim();
    if (!u || (!all && norm(r[3]) !== norm(st.kita))) return;
    var pts = progressOf(u, res, bonus).points;
    if (since) pts -= progressOf(u, resB, bonusB).points;
    list.push({ name: r[2].trim() || u, points: pts, me: norm(u) === norm(st.u) });
  });
  list = list.filter(function (x) { return x.points > 0; }).sort(function (a, b) { return b.points - a.points || (a.name < b.name ? -1 : 1); });
  var mine = -1;
  list.forEach(function (x, i) { if (x.me) mine = i + 1; });
  return { week: week, all: all, list: list.slice(0, 5), place: mine };
}

/* ---------- מבצעים לזמן מוגבל ---------- */
var H_MIV = ['מזהה', 'שם המבצע', 'למי (כיתה / שמות משתמש / כולם)', 'מתאריך', 'עד תאריך (כולל)', 'פי כמה (2 = נקודות כפולות)', 'על אילו משימות (ריק = כולן; או קודי משימות / נושא, עם פסיק)', 'פעיל (כן/לא)'];
var MIV_CACHE = null;
function mivList() {
  if (MIV_CACHE) return MIV_CACHE;
  return MIV_CACHE = sheetRows('מבצעים').filter(function (r) { return r[0].trim() && r[1].trim(); }).map(function (r) {
    return { id: r[0], shem: r[1].trim(), lemi: r[2].trim() || 'כולם', me: isoDate(r[3]), ad: isoDate(r[4]),
      kefel: Math.max(1, Math.min(10, Number(String(r[5]).replace(/[^\d.]/g, '')) || 2)), al: r[6].trim(), active: yes(r[7]) };
  }).reverse();
}
function mivNow(m, day) {
  var t = day || today();
  return m.active && (!m.me || m.me <= t) && (!m.ad || t <= m.ad);
}
function mivMatch(m, task) {
  if (!m.al) return true;
  var parts = m.al.split(/[,،;\n]+/).map(norm).filter(String);
  return !parts.length || parts.some(function (p) { return p === norm(task.kod) || (task.nose && p === norm(task.nose)); });
}
// המבצע הכי טוב שפועל עכשיו לתלמיד במשימה הזאת
function mivtzaFor(st, task, day) {
  var best = null;
  mivList().forEach(function (m) {
    if (mivNow(m, day) && isAssigned({ lemi: m.lemi }, st) && mivMatch(m, task) && (!best || m.kefel > best.kefel)) best = m;
  });
  return best;
}
function mivtzaimFor(st) {
  return mivList().filter(function (m) { return mivNow(m) && isAssigned({ lemi: m.lemi }, st); }).slice(0, 3)
    .map(function (m) { return { shem: m.shem, kefel: m.kefel, ad: m.ad, al: m.al }; });
}

ACTIONS.mivtzaim = function (req) { checkTeacher(req); return { ok: true, list: mivList(), today: today() }; };

ACTIONS.mivtzaSave = function (req) {
  checkTeacher(req);
  var x = req.m || {}, cut = function (v, n) { return String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, n); };
  var shem = cut(x.shem, 80), me = isoDate(x.me) || today(), ad = isoDate(x.ad), kefel = Math.max(1.5, Math.min(10, Number(x.kefel) || 2));
  if (!shem) throw new Error('חסר שם למבצע');
  if (!ad) throw new Error('עד איזה תאריך המבצע?');
  if (ad < me) throw new Error('תאריך הסיום לפני תאריך ההתחלה');
  var row = [shem, cut(x.lemi, 200) || 'כולם', me, ad, String(kefel), cut(x.al, 300), 'כן'];
  var sh = sheetOf('מבצעים', H_MIV);
  if (x.id) { var r = findRow(sh, x.id); sh.getRange(r.row, 2, 1, 7).setValues([row]); }
  else sh.appendRow([Utilities.getUuid().slice(0, 8)].concat(row));
  MIV_CACHE = null;
  return { ok: true, list: mivList(), today: today() };
};

ACTIONS.mivtzaSet = function (req) {
  checkTeacher(req);
  var sh = sheetOf('מבצעים', H_MIV), r = findRow(sh, req.id);
  if (req.remove) sh.deleteRow(r.row); else sh.getRange(r.row, 8).setValue(req.active ? 'כן' : 'לא');
  MIV_CACHE = null;
  return { ok: true, list: mivList(), today: today() };
};

/* ---------- נקודות נוספות: שאלת היום, אתגר החזרה וספירת העומר ---------- */
var H_EXTRA = ['תאריך', 'שם משתמש', 'שם', 'כיתה', 'נקודות', 'מאיפה', 'פרט'];
var X_YOM = 'שאלת היום', X_CHAZ = 'אתגר חזרה', X_OMER = 'ספירת העומר';

function extraRows() { return sheetRows('נקודות נוספות'); }

function extraMap(before) {
  var m = {};
  extraRows().forEach(function (r) {
    if (before && dateOf(r[0]) >= before) return;
    var u = norm(r[1]), x = m[u] = m[u] || { points: 0, yom: 0, chazara: 0, omer: 0 };
    x.points += Number(r[4]) || 0;
    if (r[5] === X_YOM) x.yom++; else if (r[5] === X_CHAZ) x.chazara++; else if (r[5] === X_OMER) x.omer++;
  });
  return m;
}
function extraHas(st, src, prat) {
  return extraRows().some(function (r) { return norm(r[1]) === norm(st.u) && r[5] === src && r[6] === prat; });
}
function extraAdd(st, n, src, prat) {
  var sh = sheetOf('נקודות נוספות', H_EXTRA);
  sh.appendRow([nowText(), st.u, st.name, st.kita, String(n), src, prat]);
}

/* ---------- "הנקודות שלי": מאיפה באה כל נקודה ---------- */

// תאריך ושעה בצורה אחת (yyyy-MM-dd HH:mm), גם אם הגיליון הציג אותם אחרת. כך המיון נכון
function dateTime(v) {
  if (v instanceof Date) return Utilities.formatDate(v, gilayon().getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm');
  var p = String(v || '').trim().split(/[\sT]+/), t = /^(\d{1,2}):(\d{2})/.exec(p[1] || '');
  return (isoDate(p[0]) || p[0]) + (t ? ' ' + pad(t[1]) + ':' + t[2] : '');
}

// הפעם הכי טובה של התלמיד עד עכשיו בחלק הזה של המשימה (tool = התוכנה, q = השאלות). null = עוד לא היה
function bestBefore(u, kod, part) {
  var best = null;
  rows('תוצאות').map(resultObj).forEach(function (r) {
    if (norm(r.u) !== norm(u) || norm(r.kod) !== norm(kod) || r.type === T_FIX || (r.type === T_TOOL ? 'tool' : 'q') !== part) return;
    if (best === null || r.points > best) best = r.points;
  });
  return best;
}

ACTIONS.nekudotSheli = function (req) {
  var st = student(req), me = norm(st.u), log = [], best = {}, wait = {}, shemot = {}, src = { mesimot: 0, kita: 0, yom: 0, chazara: 0, omer: 0 };
  rows('משימות').forEach(function (r) { shemot[norm(r[0])] = r[1].trim() || r[0].trim(); });
  // תשובות פתוחות שהרב עוד לא בדק
  rows('תשובות').forEach(function (r) { if (r[7] === PENDING && norm(r[1]) === me) wait[r[0]] = (wait[r[0]] || 0) + 1; });
  rows('תוצאות').forEach(function (row) {
    var r = resultObj(row);
    if (norm(r.u) !== me) return;
    var part = r.type === T_TOOL ? 't' : 'q', k = norm(r.kod);
    var e = { date: dateTime(r.date), src: 'mesima', shem: shemot[k] || row[6] || r.kod, part: part, points: r.points, stars: r.stars, correct: r.correct, of: r.of,
      wait: wait[r.id] || 0, fix: r.type === T_FIX, auto: /^זוהה סיום/.test(r.note), gained: 0, prev: 0 };
    if (!e.fix) {
      var b = best[k] = best[k] || {}, was = b[part];
      e.prev = was ? was.points : 0;
      e.gained = Math.max(0, r.points - e.prev);
      if (!was || r.points > was.points) b[part] = { points: r.points, stars: r.stars, correct: r.correct, of: r.of, wait: e.wait, auto: e.auto };
      else if (e.wait) was.wait = Math.max(was.wait, e.wait);
      src.mesimot += e.gained;
    }
    log.push(e);
  });
  var sh = gilayon().getSheetByName('נקודות כיתה');
  if (sh && sh.getLastRow() >= 2) sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues().forEach(function (r) {
    var n = Number(r[4]) || 0;
    if (norm(r[1]) !== me || !n) return;
    src.kita += n * P_KITA;
    log.push({ date: dateTime(r[0]), src: 'kita', from: String(r[5] || ''), n: n, gained: n * P_KITA });
  });
  src.kita = Math.max(0, src.kita);
  extraRows().forEach(function (r) {
    if (norm(r[1]) !== me) return;
    var k = r[5] === X_YOM ? 'yom' : r[5] === X_CHAZ ? 'chazara' : r[5] === X_OMER ? 'omer' : '', n = Number(r[4]) || 0;
    if (!k) return;
    src[k] += n;
    log.push({ date: dateTime(r[0]), src: k, gained: n, day: k === 'omer' ? Number(String(r[6]).split(':')[2]) || 0 : 0 });
  });
  // החדש למעלה. באותה דקה: מה שנרשם אחרון קודם
  log = log.map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) { return a.x.date < b.x.date ? 1 : a.x.date > b.x.date ? -1 : b.i - a.i; }).map(function (o) { return o.x; });
  var set = settings();
  return { ok: true, src: src, best: best, on: { yom: yomOn(set) && yomList().length > 0, chazara: chazaraOn(set), omer: omerPts(set) }, log: log.slice(0, 60), more: Math.max(0, log.length - 60), points: progressOf(st.u, rows('תוצאות').map(resultObj), bonusMap()).points };
};

/* ---------- שאלה פרטית לרב ---------- */
var H_SHEELA = ['מזהה', 'תאריך', 'שם משתמש', 'שם', 'כיתה', 'השאלה', 'התשובה של הרב', 'תאריך התשובה'];

function sheelaList() {
  return sheetRows('שאלות לרב').filter(function (r) { return r[0].trim() && r[5].trim(); }).map(function (r) {
    return { id: r[0], date: r[1], u: r[2], name: r[3], kita: r[4], text: r[5], reply: r[6], rdate: r[7] };
  }).reverse();
}
function sheelotFor(st) {
  return sheelaList().filter(function (x) { return norm(x.u) === norm(st.u); }).slice(0, 10)
    .map(function (x) { return { id: x.id, date: x.date, text: x.text, reply: x.reply, rdate: x.rdate }; });
}
function sheelotNewCount() { return sheelaList().filter(function (x) { return !x.reply; }).length; }

// התלמיד שולח שאלה. רק הרב רואה אותה
ACTIONS.sheelaShlach = function (req) {
  var st = student(req);
  var text = String(req.text || '').replace(/\r/g, '').trim().slice(0, 1000);
  if (!text) throw new Error('השאלה ריקה');
  var t = today(), n = sheelaList().filter(function (x) { return norm(x.u) === norm(st.u) && String(x.date).slice(0, 10) === t; }).length;
  if (n >= 5) throw new Error('אפשר לשלוח עד 5 שאלות ביום. נסה שוב מחר.');
  sheetOf('שאלות לרב', H_SHEELA).appendRow([Utilities.getUuid().slice(0, 8), nowText(), st.u, st.name, st.kita, text, '', '']);
  return { ok: true, sheelot: sheelotFor(st) };
};

ACTIONS.sheelot = function (req) { checkTeacher(req); return { ok: true, list: sheelaList().slice(0, 300) }; };

ACTIONS.sheelaTeshuva = function (req) {
  checkTeacher(req);
  var sh = sheetOf('שאלות לרב', H_SHEELA), r = findRow(sh, req.id);
  if (req.remove) sh.deleteRow(r.row);
  else {
    var text = String(req.text || '').replace(/\r/g, '').trim().slice(0, 2000);
    if (!text) throw new Error('התשובה ריקה');
    sh.getRange(r.row, 7, 1, 2).setValues([[text, nowText()]]);
  }
  return { ok: true, list: sheelaList().slice(0, 300) };
};

/* ---------- שאלת היום וחוקר התורה ---------- */
var H_YOM = ['מזהה', 'נושא', 'שאלה', 'תשובה נכונה', 'תשובה שגויה 1', 'תשובה שגויה 2', 'תשובה שגויה 3', 'איפה לחפש (רמז)', 'תאריך (לא חובה)', 'למי (כיתה / שמות משתמש / כולם)', 'פעילה (כן/לא)'];
var H_YOM_ANS = ['תאריך', 'שם משתמש', 'מזהה שאלה', 'התשובה', 'נכון'];

function yomList() {
  return sheetRows('שאלת היום').filter(function (r) { return r[0].trim() && r[2].trim() && r[3].trim(); }).map(function (r) {
    return { id: r[0], nose: r[1].trim(), q: r[2].trim(), right: r[3].split(';').map(function (x) { return x.trim(); }).filter(String),
      wrong: [r[4], r[5], r[6]].map(function (x) { return String(x || '').trim(); }).filter(String), hint: r[7].trim(),
      date: isoDate(r[8]), lemi: r[9].trim() || 'כולם', active: yes(r[10]) };
  });
}
function yomOn(set) { return (!EZOR || ezorPatuach()) && norm(set['שאלת היום']) !== 'לא'; }
function yomCandidates(st, set) {
  var topics = String(set['שאלת היום - נושאים'] || '').split(/[,،;]+/).map(norm).filter(String);
  return yomList().filter(function (y) {
    return y.active && isAssigned({ lemi: y.lemi }, st) && (!topics.length || !y.nose || topics.indexOf(norm(y.nose)) >= 0);
  });
}
function yomTries(st, id, day) {
  return sheetRows('תשובות שאלת היום').filter(function (r) {
    return norm(r[1]) === norm(st.u) && (!id || r[2] === String(id)) && (!day || String(r[0]).slice(0, 10) === day);
  });
}
// השאלה של היום לתלמיד: קבועה לכל היום. קודם שאלה עם התאריך של היום, אחר כך לפי הסדר, ומדלגים על מה שכבר ענה נכון
function yomPick(st, set) {
  var list = yomCandidates(st, set), t = today();
  if (!list.length) return null;
  var answeredToday = yomTries(st, '', t);
  if (answeredToday.length) {
    var id = answeredToday[0][2], had = list.filter(function (y) { return y.id === id; })[0];
    if (had) return had;
  }
  var dated = list.filter(function (y) { return y.date === t; })[0];
  if (dated) return dated;
  var plain = list.filter(function (y) { return !y.date; });
  if (!plain.length) return null;
  var fresh = plain.filter(function (y) { return !extraHas(st, X_YOM, 'יום:' + y.id); });
  var pool = fresh.length ? fresh : plain;
  var day = Math.floor(new Date(t + 'T12:00:00Z').getTime() / 864e5);
  return pool[day % pool.length];
}
function yomState(st, y) {
  var tries = yomTries(st, y.id, today()), done = tries.some(function (r) { return r[4] === 'כן'; });
  var opts = y.wrong.length ? seeded([y.right[0]].concat(y.wrong), y.id + today()) : null;
  var over = done || tries.length >= 2;
  return { id: y.id, nose: y.nose, q: y.q, options: opts, hint: tries.length || done ? y.hint : '', hasHint: !!y.hint,
    tries: tries.length, done: done, over: over, right: over ? y.right[0] : '', pts: P_YOM,
    // כשנגמרו השאלות החדשות, חוזרת שאלה שכבר קיבל עליה נקודות ביום אחר
    again: extraRows().some(function (r) { return norm(r[1]) === norm(st.u) && r[5] === X_YOM && r[6] === 'יום:' + y.id && dateTime(r[0]).slice(0, 10) !== today(); }) };
}
// ערבוב קבוע (אותו סדר בכל כניסה באותו יום)
function seeded(a, key) {
  var h = 0, out = a.slice();
  for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  for (var j = out.length - 1; j > 0; j--) { h = (h * 1103515245 + 12345) >>> 0; var k = h % (j + 1); var t = out[j]; out[j] = out[k]; out[k] = t; }
  return out;
}
function yomFor(st, set) {
  if (!yomOn(set)) return null;
  var y = yomPick(st, set);
  return y ? yomState(st, y) : null;
}
function chokerOf(st, bonus, set) {
  if (!yomOn(set) || !yomList().length) return null;
  var x = ((bonus || {}).__x || {})[norm(st.u)] || {};
  return { have: x.yom || 0, goal: Math.max(1, Math.round(Number(set['חוקר התורה - יעד']) || 20)) };
}

ACTIONS.yomAnswer = function (req) {
  var st = student(req), set = settings();
  var y = yomCandidates(st, set).filter(function (x) { return x.id === String(req.id); })[0];
  if (!y) throw new Error('השאלה לא נמצאה');
  var s0 = yomState(st, y);
  if (s0.over) return { ok: true, yom: s0 };
  var a = String(req.a == null ? '' : req.a).slice(0, 300);
  if (!norm(a)) throw new Error('עוד לא כתבת תשובה');
  var ok = y.right.some(function (r) { return norm(r) === norm(a); });
  sheetOf('תשובות שאלת היום', H_YOM_ANS).appendRow([nowText(), st.u, y.id, a, ok ? 'כן' : 'לא']);
  var pts = 0;
  if (ok && !extraHas(st, X_YOM, 'יום:' + y.id)) {
    pts = s0.tries ? Math.round(P_YOM / 2) : P_YOM;
    extraAdd(st, pts, X_YOM, 'יום:' + y.id);
  }
  var bonus = bonusMap();
  return { ok: true, correct: ok, gained: pts, yom: yomState(st, y), choker: chokerOf(st, bonus, set),
    progress: progressOf(st.u, rows('תוצאות').map(resultObj), bonus) };
};

ACTIONS.yomList = function (req) {
  checkTeacher(req);
  var ans = sheetRows('תשובות שאלת היום'), stats = {};
  ans.forEach(function (r) { var x = stats[r[2]] = stats[r[2]] || { tries: 0, right: {} }; x.tries++; if (r[4] === 'כן') x.right[norm(r[1])] = 1; });
  return { ok: true, today: today(), list: yomList().map(function (y) {
    var x = stats[y.id] || { tries: 0, right: {} };
    y.answered = Object.keys(x.right).length; return y;
  }).reverse() };
};

ACTIONS.yomSave = function (req) {
  checkTeacher(req);
  var x = req.y || {}, cut = function (v, n) { return String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, n || 300); };
  var q = cut(x.q, 600), right = cut(x.right);
  if (!q) throw new Error('חסרה שאלה');
  if (!right) throw new Error('חסרה התשובה הנכונה');
  var wrong = (x.wrong || []).slice(0, 3).map(function (w) { return cut(w); });
  while (wrong.length < 3) wrong.push('');
  var row = [cut(x.nose, 60), q, right].concat(wrong, [cut(x.hint, 400), isoDate(x.date), cut(x.lemi, 200) || 'כולם', 'כן']);
  var sh = sheetOf('שאלת היום', H_YOM);
  if (x.id) { var r = findRow(sh, x.id); row[row.length - 1] = r.v[10] || 'כן'; sh.getRange(r.row, 2, 1, 10).setValues([row]); }
  else sh.appendRow([Utilities.getUuid().slice(0, 8)].concat(row));
  return ACTIONS.yomList(req);
};

ACTIONS.yomSet = function (req) {
  checkTeacher(req);
  var sh = sheetOf('שאלת היום', H_YOM), r = findRow(sh, req.id);
  if (req.remove) sh.deleteRow(r.row); else sh.getRange(r.row, 11).setValue(req.active ? 'כן' : 'לא');
  return ACTIONS.yomList(req);
};

/* ---------- אתגר חזרה: שאלות שטעו בהן חוזרות אחרי יום, שבוע וחודש ---------- */
var H_CHAZ = ['שם משתמש', 'קוד משימה', 'השאלה', 'שלב (1 = אחרי יום, 2 = אחרי שבוע, 3 = אחרי חודש, 4 = סיים)', 'תאריך החזרה הבא'];
var CHAZ_GAP = [1, 1, 7, 30];   // אחרי כמה ימים חוזרים, לפי השלב

function chazaraOn(set) { return norm((set || settings())['אתגר חזרה']) !== 'לא'; }

// אחרי הגשה: שאלות שטעה בהן (רק שאלות עם תשובה אחת: בחירה או כתיבה) נכנסות לחזרה
function chazaraAdd(st, task, details) {
  if (!chazaraOn()) return;
  var qs = byIndex(questions(task.kod)), wrong = details.filter(function (d) {
    var q = qs[d.i];
    return !d.ok && !d.pending && q && !q.kind;
  });
  if (!wrong.length) return;
  var sh = sheetOf('חזרה', H_CHAZ), v = sh.getDataRange().getDisplayValues(), next = addDays(today(), 1);
  wrong.forEach(function (d) {
    for (var i = 1; i < v.length; i++) {
      if (norm(v[i][0]) === norm(st.u) && norm(v[i][1]) === norm(task.kod) && v[i][2] === d.q) {
        sh.getRange(i + 1, 4, 1, 2).setValues([['1', next]]);
        return;
      }
    }
    sh.appendRow([st.u, task.kod, d.q, '1', next]);
    v.push([st.u, task.kod, d.q, '1', next]);
  });
}
function chazaraDue(st) {
  var t = today();
  return sheetRows('חזרה').map(function (r, i) { return { r: r, row: i + 2 }; }).filter(function (x) {
    return norm(x.r[0]) === norm(st.u) && (Number(x.r[3]) || 1) < 4 && x.r[4] && x.r[4] <= t;
  });
}
function chazaraCount(st, set) {
  if (!chazaraOn(set)) return 0;
  return chazaraDue(st).length;
}
function chazaraQ(kod, text) {
  return questions(kod).filter(function (q) { return q.q === text && !q.kind; })[0] || null;
}

ACTIONS.chazara = function (req) {
  var st = student(req);
  if (!chazaraOn()) throw new Error('אתגר החזרה כבוי');
  var shemot = {};
  rows('משימות').forEach(function (r) { shemot[norm(r[0])] = r[1].trim(); });
  var out = [];
  chazaraDue(st).forEach(function (x) {
    if (out.length >= 10) return;
    var q = chazaraQ(x.r[1], x.r[2]);
    if (!q) return;
    out.push({ kod: x.r[1], q: q.q, shem: shemot[norm(x.r[1])] || '', stage: Number(x.r[3]) || 1,
      options: q.wrong.length ? shuffle([q.right[0]].concat(q.wrong)) : null });
  });
  return { ok: true, list: out };
};

ACTIONS.chazaraAnswer = function (req) {
  var st = student(req);
  var sh = sheetOf('חזרה', H_CHAZ), v = sh.getDataRange().getDisplayValues(), row = -1;
  for (var i = 1; i < v.length; i++) if (norm(v[i][0]) === norm(st.u) && norm(v[i][1]) === norm(req.kod) && v[i][2] === String(req.q)) { row = i; break; }
  if (row < 0) throw new Error('השאלה לא נמצאה');
  var q = chazaraQ(v[row][1], v[row][2]);
  if (!q) throw new Error('השאלה כבר לא קיימת במשימה');
  if (!(v[row][4] && v[row][4] <= today()) || (Number(v[row][3]) || 1) >= 4) return { ok: true, skip: true };
  if (!norm(req.a)) throw new Error('עוד לא כתבת תשובה');
  var ok = isRight(q, String(req.a == null ? '' : req.a).slice(0, 300));
  var stage = ok ? (Number(v[row][3]) || 1) + 1 : 1;
  sh.getRange(row + 1, 4, 1, 2).setValues([[String(stage), stage >= 4 ? '' : addDays(today(), CHAZ_GAP[stage])]]);
  if (ok) extraAdd(st, P_CHAZARA, X_CHAZ, v[row][1] + ':' + stage);
  return { ok: true, correct: ok, right: q.show, stage: stage, gained: ok ? P_CHAZARA : 0 };
};

/* ---------- ספירת העומר: התלמיד מסמן כל יום שספר ---------- */
// ט"ז בניסן (היום הראשון לספירה) בכל שנה. נבדק עם לוח השנה העברי
var OMER_START = { 5787: '2027-04-23', 5788: '2028-04-12', 5789: '2029-04-01', 5790: '2030-04-19', 5791: '2031-04-09',
  5792: '2032-03-28', 5793: '2033-04-15', 5794: '2034-04-05', 5795: '2035-04-25', 5796: '2036-04-13', 5797: '2037-04-01' };

// היום בספירה לפי התאריך (ביום). 0 = ערב פסח שני (בלילה סופרים יום 1)
function omerNow() {
  var t = today();
  for (var y in OMER_START) {
    var s = OMER_START[y], d = Math.round((new Date(t + 'T12:00:00Z') - new Date(s + 'T12:00:00Z')) / 864e5) + 1;
    if (d >= 0 && d <= 49) return { year: y, day: d };
  }
  return null;
}
function omerPts(set) { var n = Number((set || settings())['ספירת העומר - נקודות ליום']); return isNaN(n) ? P_OMER : Math.max(0, Math.min(100, Math.round(n))); }
function omerFor(st, set) {
  var pts = omerPts(set), now = omerNow();
  if (!pts || !now) return null;
  var days = extraRows().filter(function (r) { return norm(r[1]) === norm(st.u) && r[5] === X_OMER && r[6].indexOf('עומר:' + now.year + ':') === 0; })
    .map(function (r) { return Number(r[6].split(':')[2]) || 0; });
  return { day: now.day, days: days, pts: pts };
}

ACTIONS.omer = function (req) {
  var st = student(req), set = settings(), pts = omerPts(set), now = omerNow();
  if (!pts || !now) throw new Error('עכשיו לא ימי ספירת העומר');
  var day = Math.round(Number(req.day) || 0);
  // ביום אפשר לסמן את היום של אמש, ובערב גם את היום שסופרים הלילה
  if (day < 1 || day > 49 || (day !== now.day && day !== now.day + 1)) throw new Error('אפשר לסמן רק את הספירה של הלילה הזה או של אמש');
  var had = extraHas(st, X_OMER, 'עומר:' + now.year + ':' + day);
  if (!had) extraAdd(st, pts, X_OMER, 'עומר:' + now.year + ':' + day);
  var bonus = bonusMap();
  return { ok: true, omer: omerFor(st, set), gained: had ? 0 : pts, progress: progressOf(st.u, rows('תוצאות').map(resultObj), bonus) };
};

/* ---------- בנק שאלות: כל השאלות מכל המשימות, לשימוש חוזר ---------- */
ACTIONS.bank = function (req) {
  checkTeacher(req);
  var by = {};
  questionRows_().forEach(function (r) {
    if (!r[0].trim() || !r[1].trim()) return;
    var k = norm(r[0]);
    (by[k] = by[k] || []).push({ q: r[1].trim(), right: String(r[2] || '').trim(), wrong: [r[3], r[4], r[5]].map(function (x) { return String(x || '').trim(); }).filter(String),
      stage: String(r[6] || '').trim(), kind: kindOf(r[7]), lvl: levelOf(r[8]) });
  });
  var out = [], n = 0;
  rows('משימות').map(taskObj).forEach(function (t) {
    var qs = by[norm(t.kod)];
    if (!qs || n > 3000) return;
    n += qs.length;
    out.push({ kod: t.kod, shem: t.shem, nose: t.nose, questions: qs });
  });
  return { ok: true, tasks: out.reverse() };
};

/* ---------- שיתוף משימה לכל האתר, כדף עבודה אינטראקטיבי ---------- */
var MESIMOT_DIR = '_mesimot/';

function yamlStr(s) { return JSON.stringify(String(s == null ? '' : s)); }

ACTIONS.shareTask = function (req) {
  nihulAuth(req);
  if (!req.ishur) throw new Error('צריך לאשר שבדקת שהתוכן מתאים לפרסום');
  var r = taskRow(gilayon().getSheetByName('משימות'), req.kod), t = taskObj(r.v);
  var meta = req.meta || {}, cut = function (v, n) { return String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, n); };
  var qs = questions(t.kod).map(function (q) {
    var o = { q: q.q };
    if (q.kind === K_OPEN) { o.t = 'open'; o.a = q.right[0] || ''; }
    else if (q.kind === K_MATCH) { o.t = 'match'; o.pairs = q.pairs; }
    else if (q.kind === K_ORDER) { o.t = 'order'; o.items = q.items; }
    else { o.a = q.right; if (q.wrong.length) o.w = q.wrong; }
    if (q.lvl) o.r = q.lvl;
    return o;
  });
  var tools = toolList(t.tool);
  if (!qs.length && !tools.length) throw new Error('אין במשימה שאלות');
  var list = function (a) { return '[' + (a || []).slice(0, 20).map(function (x) { return yamlStr(cut(x, 60)); }).filter(function (x) { return x !== '""'; }).join(', ') + ']'; };
  var name = String(t.kod).toLowerCase().replace(/[^a-z0-9\-]/g, '') || ('m' + Date.now());
  var path = MESIMOT_DIR + name + '.md';
  var text = '---\n' +
    'title: ' + yamlStr(cut(meta.title || t.shem, 120)) + '\n' +
    'nose: ' + yamlStr(cut(meta.nose || t.nose, 60)) + '\n' +
    'kitot: ' + list(meta.kitot) + '\n' +
    'parasha: ' + list(meta.parasha) + '\n' +
    'moed: ' + list(meta.moed) + '\n' +
    'sug: "דף עבודה"\n' +
    'takzir: ' + yamlStr(cut(meta.takzir || t.hesber, 300)) + '\n' +
    'kli: ' + JSON.stringify(tools) + '\n' +
    'date: ' + today() + '\n' +
    'shealot: ' + JSON.stringify(qs) + '\n' +
    '---\n';
  var old = gh('get', path);
  var j = ghPut(path, Utilities.base64Encode(text, Utilities.Charset.UTF_8), old ? old.sha : null, 'משימה משותפת באתר: ' + t.shem);
  return { ok: true, path: path, url: '/mesimot/' + name + '/', sha: j.content.sha };
};

ACTIONS.unshareTask = function (req) {
  nihulAuth(req);
  var name = String(req.kod || '').toLowerCase().replace(/[^a-z0-9\-]/g, '');
  var path = MESIMOT_DIR + name + '.md', old = gh('get', path);
  if (!old) return { ok: true };
  gh('delete', path, { message: 'הסרת משימה משותפת', sha: old.sha, branch: GH_BRANCH, author: GH_AUTHOR, committer: GH_AUTHOR });
  return { ok: true };
};

/* ---------- מתעניינים: בקשות הרשמה לאזור התלמיד, ממי שאין לו עדיין שם משתמש ----------
 * נשמר רק מה שהמבקש כתב: שם, מייל, תפקיד, מוסד והערה. הרשימה נמצאת רק בגיליון ובכניסת המורה.
 * כשאזור התלמיד מוכן לעוד כיתות, המורה שולח מכניסת המורה מייל אחד לכל מי שביקש.
 * המייל יוצא מחשבון הגוגל של בעל הגיליון. חשבון רגיל יכול לשלוח בערך ל-100 נמענים ביום.
 *
 * חשוב: אחרי שמדביקים את הקוד, מריצים פעם אחת את bdikatMail ומאשרים את ההרשאה לשלוח מיילים,
 * ורק אחר כך מפרסמים גרסה חדשה.
 */
var MIT_SHEET = 'מתעניינים', MIT_MAX = 5000, MIT_HOUR = 60;
var H_MIT = ['מזהה', 'תאריך', 'שם', 'מייל', 'מי (מורה / מנהל / הורה / אחר)', 'מוסד ועיר', 'הערה', 'נשלח מייל'];
var MIT_WHO = ['מורה', 'מנהל', 'הורה', 'אחר'];

function bdikatMail() {
  Logger.log('ההרשאה לשלוח מיילים פעילה. היום אפשר לשלוח עוד ' + MailApp.getRemainingDailyQuota() + ' מיילים.');
}

// שורה אחת, בלי תווים שגוגל יפרש כנוסחה
function mitText(x, n) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().replace(/^[=+@\-]+\s*/, '').slice(0, n); }
function mitMail(x) {
  x = String(x == null ? '' : x).trim().toLowerCase();
  return x.length <= 100 && /^[a-z0-9._%+\-]+@[a-z0-9\-]+(\.[a-z0-9\-]+)*\.[a-z]{2,}$/.test(x) && !/^[+\-]/.test(x) ? x : '';
}

// פתוח לכולם: שליחת בקשה מדף ההיכרות
ACTIONS.mitanyen = function (req) {
  if (String(req.atar || '')) return { ok: true };   // שדה נסתר שרק תוכנות ספאם ממלאות
  var name = mitText(req.name, 60), mail = mitMail(req.mail), who = MIT_WHO.indexOf(req.who) < 0 ? 'אחר' : req.who;
  if (name.length < 2) throw new Error('צריך לכתוב שם');
  if (!mail) throw new Error('כתובת המייל לא נראית נכונה. כדאי לבדוק אותה שוב');
  var cache = CacheService.getScriptCache(), cnt = Number(cache.get('mit_count') || 0);
  if (cnt >= MIT_HOUR) throw new Error('נשלחו הרבה בקשות בשעה האחרונה. אפשר לנסות שוב מאוחר יותר');
  cache.put('mit_count', String(cnt + 1), 3600);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = sheetOf(MIT_SHEET, H_MIT), v = sh.getDataRange().getDisplayValues(), mosad = mitText(req.mosad, 100), note = mitText(req.note, 400);
    // מי שכבר ביקש: הפרטים מתעדכנים, ולא נספרים פעמיים
    for (var i = 1; i < v.length; i++) if (String(v[i][3]).trim().toLowerCase() === mail) {
      sh.getRange(i + 1, 3, 1, 5).setValues([[name, mail, who, mosad || v[i][5], note || v[i][6]]]);
      return { ok: true };
    }
    if (v.length > MIT_MAX) throw new Error('הרשימה מלאה כרגע. אפשר לכתוב לנו בתיבת הבקשות');
    sh.appendRow([Utilities.getUuid().slice(0, 8), nowText(), name, mail, who, mosad, note, '']);
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
};

function mitList() {
  return sheetRows(MIT_SHEET).map(function (r) {
    return { id: r[0], date: r[1], name: r[2], mail: r[3], who: r[4], mosad: r[5], note: r[6], sent: r[7] };
  }).reverse();
}

ACTIONS.mitanyenim = function (req) { checkTeacher(req); return { ok: true, list: mitList() }; };

ACTIONS.mitanyenMechak = function (req) {
  checkTeacher(req);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = sheetOf(MIT_SHEET, H_MIT);
    sh.deleteRow(findRow(sh, req.id).row);
  } finally { lock.releaseLock(); }
  return { ok: true, list: mitList() };
};

function mitSend(mail, name, subject, body) {
  var text = body.split('{שם}').join(name);
  var html = '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;text-align:right">' +
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
      .replace(/(https:\/\/[^\s<]+)/g, '<a href="$1">$1</a>').replace(/\n/g, '<br>') + '</div>';
  MailApp.sendEmail({ to: mail, subject: subject.split('{שם}').join(name), body: text, htmlBody: html, name: 'אוצר למורה' });
}

// test = כתובת אחת לניסיון. בלי test: שולחים לאלה שנבחרו (ids), ורק למי שעוד לא קיבל
ACTIONS.mitanyenShlach = function (req) {
  checkTeacher(req);
  var subject = mitText(req.subject, 150), body = String(req.body || '').replace(/\r/g, '').trim().slice(0, 5000);
  if (!subject || !body) throw new Error('צריך לכתוב נושא ותוכן למייל');
  var left;
  try { left = MailApp.getRemainingDailyQuota(); }
  catch (e) { throw new Error('אין עדיין הרשאה לשלוח מיילים. בעורך הקוד של גוגל בוחרים למעלה את bdikatMail, לוחצים הפעלה ומאשרים.'); }
  if (left < 1) throw new Error('נגמרה המכסה של גוגל למיילים היום. אפשר להמשיך מחר.');
  if (req.test) {
    var to = mitMail(req.test);
    if (!to) throw new Error('כתובת המייל לניסיון לא נראית נכונה');
    mitSend(to, 'ישראל', subject, body);
    return { ok: true, test: true };
  }
  var want = {}, sent = 0, failed = [], over = 0, start = Date.now();
  (req.ids || []).forEach(function (id) { want[String(id)] = 1; });
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('השליחה כבר פועלת. מחכים רגע ומרעננים.');
  try {
    var sh = sheetOf(MIT_SHEET, H_MIT), v = sh.getDataRange().getDisplayValues();
    for (var i = 1; i < v.length; i++) {
      if (!want[v[i][0]] || v[i][7]) continue;
      // עוצרים לפני שנגמרת המכסה, או הזמן שגוגל נותן להפעלה אחת. את השאר שולחים בלחיצה נוספת
      if (sent + failed.length >= left || Date.now() - start > 240000) { over++; continue; }
      var to2 = mitMail(v[i][3]);
      try {
        if (!to2) throw new Error('כתובת לא תקינה');
        mitSend(to2, v[i][2], subject, body);
        sent++;
        sh.getRange(i + 1, 8).setValue(nowText());
        SpreadsheetApp.flush();
      } catch (e) { failed.push(v[i][3]); }
    }
  } finally { lock.releaseLock(); }
  return { ok: true, sent: sent, failed: failed, over: over, list: mitList() };
};

/* ==========================================================================
 * 🏫 אזורי מורים: עד 5 מורים נוספים, ולכל אחד אזור נפרד עם התלמידים שלו
 * --------------------------------------------------------------------------
 * הנתונים של כל אזור נמצאים בדפים נפרדים (ומוסתרים) באותו גיליון: "מורה 1 - תלמידים", "מורה 1 - משימות"...
 * הקוד של אזור התלמיד הוא אותו קוד. gilayon() מחזיר לו רק את הדפים של האזור שהבקשה שייכת אליו.
 *
 * איך יודעים לאיזה אזור הבקשה שייכת:
 *   תלמיד - לפי שם המשתמש. באזור 1 השמות הם 1101 עד 1999, באזור 2 הם 2101 עד 2999, וכן הלאה.
 *   מורה  - לפי הסיסמה. סיסמה של אזור נראית כך: 1-48205713 (מספר האזור, מקף, ו-8 ספרות).
 *
 * מורה באזור כזה לא מנהל את האתר. מותר לו רק מה שכתוב ברשימות EZ_TALMID ו-EZ_MORE. כל השאר חסום כאן, בשרת.
 *
 * לכל אזור יש גם מתג, בעמודה "שאלות וכתיבה" (ריק = כן):
 *   כן - המורה כותב משימות ושאלות משלו, והתלמיד שואל את המורה (EZ_P_TALMID, EZ_P_MORE). השאלה מגיעה רק למורה שלו.
 *   לא - רק חומרים, תוכנות ומשימות מהאתר, והתלמיד לא כותב למורה.
 * תלמיד לא יכול לכתוב לתלמיד אחר בשום מצב: אין פעולה כזאת. קבצים (העלאה ושליחה) סגורים בכל האזורים.
 * ========================================================================== */

var EZ_MAX = 5, EZ_STUDS = 120;
var EZ_SHEET = 'אזורי מורים', H_EZ = ['מספר', 'שם המורה', 'סיסמה', 'פתוח (כן/לא)', 'נפתח בתאריך', 'שאלות וכתיבה (כן/לא)'];
var EZ_U = /^[1-5]\d{3}$/, EZ_PW = /^([1-5])-\d{8}$/;
// קישור לחומר מהאתר, בלי תוספות (משחק שמורה יצר בעצמו שמור בתוך הקישור, ולכן הוא לא עובר כאן)
var EZ_LINK = /^\/(?:(?:mishna|gemara)\/(?:\?perek=[^\s&#]{1,80})?|(?:kelim|sifriya)\/[^\/\s?#.]+\/)$/;

// הפעולות של תלמיד (לכולן יש שם משתמש), והפעולות שמותרות באזור של מורה אחר
var EZ_U_ACTIONS = ['login', 'task', 'check', 'submit', 'nekudotSheli', 'chazara', 'chazaraAnswer', 'omer', 'yomAnswer', 'sheelaShlach', 'fileGet', 'sendFile'];
var EZ_TALMID = ['login', 'task', 'check', 'submit', 'nekudotSheli', 'chazara', 'chazaraAnswer', 'omer'];
var EZ_MORE = ['teacher', 'addTask', 'taskGet', 'taskSave', 'taskSet', 'pirut', 'nekudot', 'saveRank',
  'students', 'studentSave', 'studentsAdd', 'studentDelete', 'classRename', 'ramot',
  'hodaot', 'hodaaSave', 'hodaaSet', 'yaadim', 'yaadSave', 'yaadSet',
  'hagdarotGet', 'hagdarotSave', 'mivtzaim', 'mivtzaSave', 'mivtzaSet', 'yomList'];
// נוסף על אלה, באזור שהמתג שלו "כן"
var EZ_P_TALMID = ['sheelaShlach', 'yomAnswer'];
var EZ_P_MORE = ['mark', 'bank', 'yomSave', 'yomSet', 'sheelot', 'sheelaTeshuva'];

var EZOR = 0;          // האזור של הבקשה הזאת. 0 = האזור הראשי
var EZ_CACHE = null;

function ezorSet_(n) { EZOR = n; Q_CACHE = null; SET_CACHE = null; MIV_CACHE = null; }
// מריץ פעולה בתוך אזור אחר, וחוזר
function ezorIn(n, fn) {
  var was = EZOR;
  ezorSet_(n);
  try { return fn(); } finally { ezorSet_(was); }
}
function ezorPre(n) { return 'מורה ' + n + ' - '; }

// הגיליון, כמו שהאזור הנוכחי רואה אותו
function gilayon() {
  var ss = SpreadsheetApp.getActive();
  if (!EZOR) return ss;
  var pre = ezorPre(EZOR);
  return {
    getSheetByName: function (name) { return ss.getSheetByName(pre + name); },
    insertSheet: function (name) { var sh = ss.insertSheet(pre + name); try { sh.hideSheet(); } catch (e) {} return sh; },
    getSpreadsheetTimeZone: function () { return ss.getSpreadsheetTimeZone(); }
  };
}

function ezorList() {
  if (EZ_CACHE) return EZ_CACHE;
  return EZ_CACHE = ezorIn(0, function () {
    return sheetRows(EZ_SHEET).map(function (r) { return { n: Number(r[0]) || 0, name: r[1].trim(), pw: r[2].trim(), on: norm(r[3]) === 'כן', date: r[4], open: yes(r[5]) }; })
      .filter(function (z) { return z.n >= 1 && z.n <= EZ_MAX; });
  });
}
function ezorGet(n) { return ezorList().filter(function (z) { return z.n === Number(n); })[0] || null; }
function ezorPatuach() { var z = ezorGet(EZOR); return !!z && z.open; }
function ezorInfo() { return EZOR ? { n: EZOR, name: ezorGet(EZOR).name, open: ezorPatuach() } : null; }

function ezorOf(req) {
  var z = null, act = String(req.action), pw = String(req.pw == null ? '' : req.pw).trim();
  if (EZ_U_ACTIONS.indexOf(act) >= 0) {
    var u = norm(req.u);
    if (!EZ_U.test(u)) return 0;
    z = ezorGet(u.charAt(0));
    // שם כזה שכבר קיים באזור הראשי (מלפני שהיו אזורים) נשאר שם
    if (!z || ezorRashi()[u]) return 0;
  } else {
    var m = EZ_PW.exec(pw);
    if (!m) return 0;
    z = ezorGet(m[1]);
    if (!z) return 0;
  }
  if (!z.on) throw new Error('האזור הזה סגור כרגע. אפשר לפנות למנהל האתר.');
  if (EZ_TALMID.concat(EZ_MORE, z.open ? EZ_P_TALMID.concat(EZ_P_MORE) : []).indexOf(act) < 0) throw new Error('האפשרות הזאת לא פתוחה באזור הזה.');
  return z.n;
}

// שמות המשתמש של האזור הראשי
function ezorRashi() {
  return ezorIn(0, function () {
    var m = {};
    rows('תלמידים').forEach(function (r) { m[norm(r[0])] = 1; });
    return m;
  });
}

// סיסמת המורה של האזור. הנעילה נפרדת לכל אזור
function ezorTeacher(req) {
  var z = ezorGet(EZOR), cache = CacheService.getScriptCache(), key = 'more_fails_' + EZOR, fails = Number(cache.get(key) || 0);
  if (fails >= 5) throw new Error('הסיסמה הוקשה לא נכון כמה פעמים. מטעמי אבטחה כניסת המורה נעולה ל-15 דקות.');
  if (!z || !z.pw || String(req.pw == null ? '' : req.pw).trim() !== z.pw) {
    cache.put(key, String(fails + 1), 900);
    Utilities.sleep(1000);
    throw new Error('הסיסמה לא נכונה');
  }
  if (fails) cache.remove(key);
  return z.pw;
}

// שמות משתמש פנויים לתלמידים חדשים באזור (count שמות)
function ezorUser(used, count) {
  var rashi = ezorRashi(), out = [];
  if (Object.keys(used).filter(function (u) { return EZ_U.test(u); }).length + count > EZ_STUDS) throw new Error('בתקופת הניסיון אפשר עד ' + EZ_STUDS + ' תלמידים לכל מורה.');
  for (var n = EZOR * 1000 + 101; n < EZOR * 1000 + 1000 && out.length < count; n++) if (!used[String(n)] && !rashi[String(n)]) out.push(String(n));
  if (out.length < count) throw new Error('נגמרו שמות המשתמש באזור הזה.');
  return out;
}

/* משימה באזור שהמתג שלו "לא": רק מהאתר. השאלות לא נלקחות ממה שנשלח, אלא רק מאחד משני מקומות:
 *   req.mesima - משימה ששותפה באתר (הקובץ נקרא מהאתר עצמו)
 *   kod        - משימה שכבר קיימת באזור (בעריכה, או בשכפול) */
function ezorMesima(req, kod) {
  var t = req.task = req.task || {}, qs = [], had = {};
  if (req.mesima) {
    var name = String(req.mesima).toLowerCase().replace(/[^a-z0-9\-]/g, ''), j = name ? gh('get', MESIMOT_DIR + name + '.md') : null;
    if (!j) throw new Error('המשימה לא נמצאה באתר');
    var text = ghText(j), line = function (k) { var m = new RegExp('^' + k + ': (.*)$', 'm').exec(text); try { return m ? JSON.parse(m[1]) || [] : []; } catch (e) { throw new Error('לא הצלחתי לקרוא את המשימה מהאתר'); } };
    toolList(line('kli').join(' ')).forEach(function (p) { had[p] = 1; });
    qs = line('shealot').filter(function (o) { return o && o.t !== 'open'; }).map(function (o) {
      var right = o.t === 'match' ? (o.pairs || []).map(function (p) { return p[0] + ' = ' + p[1]; }).join(' | ') : o.t === 'order' ? (o.items || []).join(' | ') : [].concat(o.a || []).join('; ');
      return { q: o.q, type: o.t || '', right: right, wrong: o.w || [], stage: '', lvl: o.r || 0 };
    });
  } else if (kod) {
    var old = taskObj(taskRow(gilayon().getSheetByName('משימות'), kod).v), K = {};
    K[K_MATCH] = 'match'; K[K_ORDER] = 'order';
    steps(old).forEach(function (p) { had[p] = 1; });
    qs = rows('שאלות').filter(function (r) { return norm(r[0]) === norm(old.kod) && r[1].trim() && kindOf(r[7]) !== K_OPEN; }).map(function (r) {
      return { q: r[1], type: K[kindOf(r[7])] || '', right: r[2], wrong: [r[3], r[4], r[5]].filter(String), stage: r[6], lvl: r[8] };
    });
  }
  [].concat(t.tool || []).join(' ').split(/[\s,]+/).filter(String).forEach(function (x) {
    var p = toolPath(x);
    if (!p || !(EZ_LINK.test(p) || had[p])) throw new Error('באזור הזה אפשר לשלוח לתלמידים רק חומרים ותוכנות מהאתר, כמו שהם. משחק או חדר בריחה שהכנת בעצמך עוד לא נפתח לתלמידים.');
  });
  req.questions = qs;
}

/* ---------- ניהול האזורים (רק מכניסת המורה הראשית) ---------- */

function ezorHachana(n) {
  ezorIn(n, function () {
    var ss = gilayon();
    ['תלמידים', 'משימות', 'שאלות', 'תוצאות', 'תשובות', 'הגדרות', 'נקודות כיתה', 'דרגות', 'הצטיינויות'].forEach(function (name) {
      if (ss.getSheetByName(name)) return;
      var sh = sheetOf(name, HEADERS[name]), def = name === 'דרגות' ? DEF_LEVELS : name === 'הצטיינויות' ? DEF_BADGES : null;
      // נקודות הן מספרים, ולא טקסט
      if (name === 'תוצאות') sh.getRange('H:N').setNumberFormat('0');
      if (name === 'נקודות כיתה') sh.getRange('E:E').setNumberFormat('0');
      if (def) sh.getRange(2, 1, def.length, def[0].length).setValues(def);
    });
  });
}

function ezorPwNew(n) { return n + '-' + ('0000000' + parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 12), 16) % 1e8).slice(-8); }

function ezorView() {
  EZ_CACHE = null;
  return { ok: true, max: EZ_MAX, list: ezorList().map(function (z) {
    return ezorIn(z.n, function () {
      var res = sheetRows('תוצאות');
      return { n: z.n, name: z.name, pw: z.pw, on: z.on, open: z.open, date: z.date, studs: sheetRows('תלמידים').length, tasks: sheetRows('משימות').length, results: res.length, last: res.length ? res[res.length - 1][1] : '' };
    });
  }).sort(function (a, b) { return a.n - b.n; }) };
}

ACTIONS.ezorim = function (req) { checkTeacher(req); return ezorView(); };

// פתיחת אזור חדש, במקום הפנוי הראשון
ACTIONS.ezorPtach = function (req) {
  if (EZ_PW.test(checkTeacher(req))) throw new Error('הסיסמה הראשית דומה לסיסמה של אזור מורה. צריך להחליף אותה קודם, בגיליון, בדף "הגדרות".');
  var name = mitText(req.name, 60), n = 0;
  if (name.length < 2) throw new Error('צריך לכתוב את שם המורה');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    EZ_CACHE = null;
    for (var k = 1; k <= EZ_MAX && !n; k++) if (!ezorGet(k)) n = k;
    if (!n) throw new Error('כל ' + EZ_MAX + ' האזורים כבר תפוסים. אפשר למחוק אזור שלא צריך.');
    var sh = sheetOf(EZ_SHEET, H_EZ);
    makom(sh, 1);
    // עד שהדפים מוכנים האזור רשום כסגור
    sh.getRange(sh.getLastRow() + 1, 1, 1, 6).setNumberFormat('@').setValues([[String(n), name, ezorPwNew(n), 'לא', today(), 'כן']]);
    sh.getRange(1, 6).setValue(H_EZ[5]);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  ezorHachana(n);
  var s2 = sheetOf(EZ_SHEET, H_EZ);
  s2.getRange(findRow(s2, n).row, 4).setValue('כן');
  return ezorView();
};

// סגירה או פתיחה, שינוי שם, סיסמה חדשה, והמתג של שאלות וכתיבה
ACTIONS.ezorShina = function (req) {
  checkTeacher(req);
  var sh = sheetOf(EZ_SHEET, H_EZ), r = findRow(sh, req.n), n = Number(r.v[0]);
  if (req.name != null) {
    var name = mitText(req.name, 60);
    if (name.length < 2) throw new Error('צריך לכתוב את שם המורה');
    sh.getRange(r.row, 2).setValue(name);
  }
  if (req.sisma) { sh.getRange(r.row, 3).setNumberFormat('@').setValue(ezorPwNew(n)); CacheService.getScriptCache().remove('more_fails_' + n); }
  if (req.open != null) {
    sh.getRange(1, 6).setValue(H_EZ[5]);   // גיליון שנוצר לפני שהייתה העמודה הזאת
    sh.getRange(r.row, 6).setNumberFormat('@').setValue(req.open ? 'כן' : 'לא');
  }
  if (req.on != null) { if (req.on) ezorHachana(n); sh.getRange(r.row, 4).setValue(req.on ? 'כן' : 'לא'); }
  return ezorView();
};

// מחיקה של אזור עם כל התלמידים, המשימות והתוצאות שלו. רק אזור סגור, ורק אם נכתב השם שלו
ACTIONS.ezorMechak = function (req) {
  checkTeacher(req);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = sheetOf(EZ_SHEET, H_EZ), r = findRow(sh, req.n), n = Number(r.v[0]);
    if (!(n >= 1 && n <= EZ_MAX)) throw new Error('לא נמצא');
    if (norm(r.v[3]) === 'כן') throw new Error('קודם סוגרים את האזור, ורק אחר כך מוחקים');
    if (norm(req.shem) !== norm(r.v[1])) throw new Error('השם שנכתב לא זהה לשם של האזור');
    var ss = SpreadsheetApp.getActive(), pre = ezorPre(n);
    ss.getSheets().forEach(function (x) { if (x.getName().indexOf(pre) === 0) ss.deleteSheet(x); });
    sh.deleteRow(r.row);
  } finally { lock.releaseLock(); }
  return ezorView();
};
