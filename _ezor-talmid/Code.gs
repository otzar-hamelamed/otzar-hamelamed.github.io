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
var P_TOOL = 30;       // סיום משימה בתוכנה מהאתר
var P_KITA = 10;       // כל נקודה ב"לוח הנקודות" שבכלים למלמד
var STAGE_SIZE = 5;    // כשלא כתוב שלב: כל 5 שאלות הן שלב

var HEADERS = {
  'תלמידים': ['שם משתמש', 'סיסמה', 'שם', 'כיתה'],
  'משימות': ['קוד', 'שם המשימה', 'הסבר לתלמיד', 'למי (כיתה / שמות משתמש / כולם)', 'פעילה', 'תאריך הגשה', 'קישור לתוכנה באתר (לא חובה)', 'נושא (לא חובה)', 'מותר ללחוץ "סיימתי" (כן/לא)'],
  'שאלות': ['קוד משימה', 'שאלה', 'תשובה נכונה', 'תשובה שגויה 1', 'תשובה שגויה 2', 'תשובה שגויה 3', 'שלב (לא חובה)', 'סוג (לא חובה: פתוחה / התאמה / סדר)'],
  'תוצאות': ['מזהה', 'תאריך', 'שם משתמש', 'שם', 'כיתה', 'קוד משימה', 'שם המשימה', 'נכונות', 'מתוך', 'אחוז', 'זמן (שניות)', 'סוג', 'כוכבים', 'נקודות'],
  'תשובות': ['מזהה', 'שם משתמש', 'קוד משימה', 'מספר שאלה', 'שאלה', 'תשובת התלמיד', 'התשובה הנכונה', 'נכון', 'זמן (שניות)'],
  'הגדרות': ['הגדרה', 'ערך', 'הסבר'],
  'נקודות כיתה': ['תאריך', 'שם משתמש', 'שם', 'כיתה', 'נקודות', 'מאיפה']
};

var T_FULL = 'שאלות', T_FIX = 'תיקון טעויות', T_TOOL = 'תוכנה';

/* ---------- הכנת הגיליון ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('אוצר המלמד').addItem('הכנת הגיליון', 'hachana').addToUi();
}

function hachana() {
  var ss = SpreadsheetApp.getActive();
  Object.keys(HEADERS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    // שורת הכותרות תמיד מעודכנת (גם בגיליון ישן)
    sh.getRange(1, 1, 1, HEADERS[name].length).setValues([HEADERS[name]])
      .setFontWeight('bold').setBackground('#f5e8c4');
    sh.setFrozenRows(1);
    try { sh.setRightToLeft(true); } catch (e) {}
  });
  // עמודות שנשמרות כטקסט (כדי שסיסמה 0123 לא תהפוך ל-123, ותאריך לא ישתנה)
  ss.getSheetByName('תלמידים').getRange('A:D').setNumberFormat('@');
  ss.getSheetByName('משימות').getRange('A:I').setNumberFormat('@');
  ss.getSheetByName('שאלות').getRange('A:H').setNumberFormat('@');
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
  try {
    var req = JSON.parse(e.postData.contents);
    var fn = ACTIONS[req.action];
    out = fn ? fn(req) : { ok: false, error: 'פעולה לא מוכרת' };
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

var ACTIONS = {
  // כניסת תלמיד: המשימות שלו וההתקדמות שלו
  login: function (req) {
    var st = student(req);
    var res = rows('תוצאות').map(resultObj);
    return { ok: true, name: st.name, kita: st.kita, today: today(), tasks: tasksFor(st, res), progress: progressOf(st.u, res, bonusMap()) };
  },

  // פתיחת משימה: השאלות (בלי התשובות הנכונות) לפי שלבים, או קישור לתוכנה
  task: function (req) {
    var st = student(req);
    var task = findTask(st, req.kod);
    var base = { ok: true, kod: task.kod, shem: task.shem, hesber: task.hesber };
    var all = questions(task.kod);
    // משימה בתוכנה: קודם התוכנה, ואחריה (אם יש) שאלות ביקורת
    if (task.tool && req.part !== 'questions') {
      base.tool = task.tool; base.manual = task.manual; base.checkQ = all.length;
      return base;
    }
    var only = onlyList(req.only, all.length);
    var qs = all.map(function (q, i) {
      var o = { i: i, q: q.q, stage: only ? 0 : q.stage, options: null };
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

  // בדיקת שלב באמצע משימה (לא נשמר)
  check: function (req) {
    var st = student(req);
    var task = findTask(st, req.kod);
    var all = questions(task.kod);
    var out = (req.answers || []).map(function (a) {
      var q = all[a.i];
      if (!q) return null;
      if (q.kind === K_OPEN) return { i: a.i, ok: false, pending: true, right: '' };
      return { i: a.i, ok: isRight(q, a.a), right: q.show };
    }).filter(Boolean);
    return { ok: true, results: out };
  },

  // הגשת משימה: בדיקה, שמירה בגיליון והחזרת התוצאה
  submit: function (req) {
    var st = student(req);
    var task = findTask(st, req.kod);
    var ss = SpreadsheetApp.getActive();
    var id = Utilities.getUuid().slice(0, 8);
    var date = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm');
    var before = progressOf(st.u, rows('תוצאות').map(resultObj), bonusMap());
    var totalSec = Math.max(0, Math.round(Number(req.total) || 0));
    var row, details = [], stars = 0, points = 0, correct = 0, of = 0, type;

    if (task.tool && req.part !== 'questions') {
      if (!req.auto && !task.manual && !questions(task.kod).length) throw new Error('במשימה הזאת צריך לסיים את התוכנה עד הסוף');
      type = T_TOOL;
      stars = clamp(Math.round(Number(req.stars) || 0), 0, 3);
      points = P_TOOL + P_STAR * stars;
      correct = 1; of = 1;
      var done = (req.done || []).slice(0, 20).map(function (x) { return String(x).slice(0, 60); }).join(', ');
      var note = req.auto ? 'זוהה סיום' + (done ? ': ' + done : '') : (task.manual ? 'סימן שסיים' : 'עבר לשאלות');
      row = [id, date, st.u, st.name, st.kita, task.kod, task.shem, note, '', 100, totalSec, type, stars, points];
    } else {
      var all = questions(task.kod);
      var only = onlyList(req.only, all.length);
      var ans = {};
      (req.answers || []).forEach(function (a) { ans[a.i] = a; });
      var sum = 0, byStage = {};
      all.forEach(function (q, i) {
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
        points = P_FIX * correct;
      } else {
        type = T_FULL;
        Object.keys(byStage).forEach(function (k) { stageStars[k] = starsFor(byStage[k].right, byStage[k].total); stars += stageStars[k]; });
        points = P_RIGHT * correct + P_STAR * stars;
      }
      var pct = of ? Math.round(100 * correct / of) : 0;
      row = [id, date, st.u, st.name, st.kita, task.kod, task.shem, correct, of, pct, totalSec, type, stars, points];
    }

    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      ss.getSheetByName('תוצאות').appendRow(row);
      if (details.length) {
        var sh = ss.getSheetByName('תשובות');
        var out = details.map(function (d) { return [id, st.u, task.kod, d.n, d.q, d.a, d.right, d.pending ? PENDING : d.ok ? 'כן' : 'לא', d.sec]; });
        sh.getRange(sh.getLastRow() + 1, 1, out.length, out[0].length).setValues(out);
      }
    } finally {
      lock.releaseLock();
    }
    var after = progressOf(st.u, rows('תוצאות').map(resultObj), bonusMap());
    details.forEach(function (d) { if (d.pending) d.right = ''; });
    return {
      ok: true, type: type, correct: correct, of: of, sec: totalSec, stars: stars, details: details,
      stageStars: stageStars || [], gained: after.points - before.points, before: before, progress: after
    };
  },

  // כניסת מורה: כל הנתונים לטבלה
  teacher: function (req) {
    checkTeacher(req);
    var studs = rows('תלמידים').map(function (r) {
      return { u: r[0].trim(), name: r[2].trim() || r[0].trim(), kita: r[3].trim() };
    });
    var counts = questionCounts();
    var tasks = rows('משימות').filter(function (r) { return r[0].trim(); }).map(function (r) {
      var t = taskObj(r);
      return {
        kod: t.kod, shem: t.shem, lemi: t.lemi, active: t.active, ad: t.ad, tool: t.tool, nose: t.nose, manual: t.manual,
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
    return { ok: true, today: today(), students: studs, tasks: tasks, results: results, qstats: qstats, pending: pending };
  },

  // כניסת מורה: יצירת משימה חדשה עם השאלות שלה
  addTask: function (req) {
    checkTeacher(req);
    var t = req.task || {}, qs = (req.questions || []).slice(0, 300);
    var cut = function (x, n) { return String(x == null ? '' : x).replace(/[\r\n\t]+/g, ' ').trim().slice(0, n || 500); };
    var shem = cut(t.shem, 120);
    if (!shem) throw new Error('חסר שם למשימה');
    var rawTools = [].concat(t.tool || []).join(' ').split(/[\s,]+/).filter(String);
    var tools = toolList(rawTools.join(' '));
    if (rawTools.length !== tools.length) throw new Error('הקישורים צריכים להיות מתוך האתר');
    var tool = tools.join(' ');
    var KINDS = { open: K_OPEN, match: K_MATCH, order: K_ORDER };
    var clean = qs.map(function (q) {
      var kind = KINDS[q.type] || '';
      var right = kind === K_MATCH || kind === K_ORDER ? splitList(cut(q.right, 1500)).join(' | ') : cut(q.right, 300);
      return { q: cut(q.q), right: right, kind: kind, wrong: kind ? [] : (q.wrong || []).slice(0, 3).map(function (w) { return cut(w, 300); }), stage: cut(q.stage, 60) };
    }).filter(function (q) {
      if (!q.q) return false;
      if (q.kind === K_OPEN) return true;
      if (q.kind === K_MATCH) return pairsOf(q.right).length >= 2;
      if (q.kind === K_ORDER) return splitList(q.right).length >= 2;
      return !!q.right;
    });
    if (!tool && !clean.length) throw new Error('אין שאלות במשימה');
    var ss = SpreadsheetApp.getActive();
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var used = {};
      rows('משימות').forEach(function (r) { used[norm(r[0])] = 1; });
      var kod = 'm' + Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyMMddHHmm'), k = kod, n = 2;
      while (used[norm(k)]) k = kod + '-' + (n++);
      kod = k;
      ss.getSheetByName('משימות').appendRow([kod, shem, cut(t.hesber), cut(t.lemi, 200) || 'כולם', 'כן', isoDate(t.ad), tools.map(function (x) { return 'https://otzar-hamelamed.github.io' + x; }).join(' '), cut(t.nose, 60), t.manual === false ? 'לא' : 'כן']);
      if (clean.length) {
        var out = clean.map(function (q) { return [kod, q.q, q.right, q.wrong[0] || '', q.wrong[1] || '', q.wrong[2] || '', q.stage, q.kind]; });
        var sh = ss.getSheetByName('שאלות');
        sh.getRange(sh.getLastRow() + 1, 1, out.length, 8).setValues(out);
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
    var ss = SpreadsheetApp.getActive(), now = req.ok ? 'כן' : 'לא';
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
        var per = rv[j][11] === T_FIX ? P_FIX : P_RIGHT;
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
    var x = per[k] = per[k] || { best: null, fix: 0 };
    if (r.type === T_FIX) { x.fix = Math.max(x.fix, r.points); return; }
    if (!x.best || r.points > x.best.points) x.best = r;
  });
  var points = 0, stars = 0, kods = {};
  Object.keys(per).forEach(function (k) {
    var x = per[k];
    if (!x.best) return;
    kods[k.split('|')[0]] = 1;
    stars += x.best.stars;
    // תיקון טעויות מוסיף נקודות רק על השאלות שהיו שגויות בניסיון הטוב ביותר
    var room = x.best.type === T_FULL ? P_FIX * Math.max(0, x.best.of - x.best.correct) : 0;
    points += x.best.points + Math.min(x.fix, room);
  });
  // נקודות מהכיתה (לוח הנקודות). לא יורד מתחת לאפס
  var kita = Math.max(0, (bonus || {})[norm(u)] || 0);
  points += kita * P_KITA;
  return { points: points, stars: stars, done: Object.keys(kods).length, kita: kita };
}

// סך הנקודות מהכיתה לכל תלמיד
function bonusMap() {
  var sh = SpreadsheetApp.getActive().getSheetByName('נקודות כיתה');
  var m = {};
  if (!sh || sh.getLastRow() < 2) return m;
  sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues().forEach(function (r) {
    var u = norm(r[1]), n = Number(r[4]) || 0;
    if (u && n) m[u] = (m[u] || 0) + n;
  });
  return m;
}

/* ---------- לוח הנקודות שבכלים למלמד ---------- */

// מוסיף (או מוריד) נקודות לתלמידים. רק עם סיסמת מורה.
ACTIONS.nekudot = function (req) {
  checkTeacher(req);
  var studs = {};
  rows('תלמידים').forEach(function (r) { if (r[0].trim()) studs[norm(r[0])] = { u: r[0].trim(), name: r[2].trim() || r[0].trim(), kita: r[3].trim() }; });
  var from = String(req.from || 'לוח נקודות').slice(0, 60);
  var now = Utilities.formatDate(new Date(), SpreadsheetApp.getActive().getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm');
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
      var ss = SpreadsheetApp.getActive();
      var sh = ss.getSheetByName('נקודות כיתה');
      if (!sh) {
        sh = ss.insertSheet('נקודות כיתה');
        sh.getRange(1, 1, 1, 6).setValues([HEADERS['נקודות כיתה']]).setFontWeight('bold').setBackground('#f5e8c4');
        sh.setFrozenRows(1);
        try { sh.setRightToLeft(true); } catch (e) {}
      }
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

function rows(name) {
  var sh = SpreadsheetApp.getActive().getSheetByName(name);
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
  return Utilities.formatDate(new Date(), SpreadsheetApp.getActive().getSpreadsheetTimeZone(), 'yyyy-MM-dd');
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
  var r = u && p ? rows('תלמידים').filter(function (r) {
    return norm(r[0]) === u && String(r[1]).trim() === p;
  })[0] : null;
  if (!r) { Utilities.sleep(800); throw new Error('שם המשתמש או הסיסמה לא נכונים'); }
  return { u: r[0].trim(), name: r[2].trim() || r[0].trim(), kita: r[3].trim() };
}

function checkTeacher(req) {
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
    manual: ['לא', 'no', 'false', '0'].indexOf(norm(r[8])) < 0
  };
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

// השאלות של משימה, כל אחת עם מספר שלב (0, 1, 2...)
function questions(kod) {
  var list = rows('שאלות').filter(function (r) { return norm(r[0]) === norm(kod) && r[1].trim(); }).map(function (r) {
    var q = {
      q: r[1].trim(),
      right: r[2].split(';').map(function (x) { return x.trim(); }).filter(String),
      wrong: [r[3], r[4], r[5]].map(function (x) { return String(x || '').trim(); }).filter(String),
      stageName: String(r[6] || '').trim(),
      kind: kindOf(r[7])
    };
    if (q.kind === K_MATCH) { q.pairs = pairsOf(r[2]); q.show = q.pairs.map(function (p) { return p[0] + ' = ' + p[1]; }).join(' | '); }
    else if (q.kind === K_ORDER) { q.items = splitList(r[2]); q.show = q.items.join(' | '); }
    else if (q.kind === K_OPEN) { q.right = [String(r[2] || '').trim()]; q.show = q.right[0]; }
    else q.show = q.right.join(' / ');
    return q;
  }).filter(function (q) {
    if (q.kind === K_OPEN) return true;
    if (q.kind === K_MATCH) return q.pairs.length >= 2;
    if (q.kind === K_ORDER) return q.items.length >= 2;
    return q.right.length;
  });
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
    var x = mine[k] = mine[k] || { attempts: 0, stars: 0, fixes: 0 };
    if (r.type === T_FIX) { x.fixes++; return; }
    x.attempts++;
    if (!x.first) x.first = r.date;
    x.last = { correct: r.correct, of: r.of, sec: r.sec, date: r.date, stars: r.stars, type: r.type };
    if (r.type === T_TOOL) x.toolDone = true; else x.lastQ = x.last;
    x.stars = Math.max(x.stars, r.stars);
  });
  return rows('משימות').map(taskObj).filter(function (t) {
    return t.kod && t.active && isAssigned(t, st) && (t.tool || counts[norm(t.kod)]);
  }).map(function (t) {
    var x = mine[norm(t.kod)] || {};
    return {
      kod: t.kod, shem: t.shem, hesber: t.hesber, ad: t.ad, tool: !!t.tool,
      count: counts[norm(t.kod)] || 0, attempts: x.attempts || 0, stars: x.stars || 0,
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
var GH_ALLOWED = ['_chomarim/', '_kelim/', '_chiddushim/', '_data/', 'odot/', 'media/', 'kelim/files/', 'perakim/', 'kelim/aramit/games/'];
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
 * נוצר דף "תגובות לטופס 1", והקוד קורא אותו משם. מה שסומן "טופל" נשמר בהגדרות הסקריפט.
 */
function bakashotSheet() {
  return SpreadsheetApp.getActive().getSheets().filter(function (sh) {
    return /^(form responses|תגובות לטופס|תשובות לטופס)/i.test(sh.getName().trim());
  })[0] || null;
}

// הבקשות שסומנו "טופל" נשמרות בדף נפרד בגיליון
function bakashotDoneSheet() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName('בקשות שטופלו');
  if (!sh) {
    sh = ss.insertSheet('בקשות שטופלו');
    sh.getRange(1, 1, 1, 2).setValues([['מזהה הבקשה (זמן השליחה)', 'סומן ב']]).setFontWeight('bold');
    sh.getRange('A:A').setNumberFormat('@');
    try { sh.setRightToLeft(true); } catch (e) {}
  }
  return sh;
}

function bakashotDone() {
  var sh = SpreadsheetApp.getActive().getSheetByName('בקשות שטופלו');
  var done = {};
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues().forEach(function (r) { if (r[0]) done[r[0]] = 1; });
  return done;
}

ACTIONS.bakashot = function (req) {
  checkTeacher(req);
  var sh = bakashotSheet();
  if (!sh) throw new Error('תיבת הבקשות עוד לא מחוברת לגיליון הזה. ראו במדריך איך מחברים את הטופס.');
  var tz = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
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
    var keys = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues().map(function (r) { return r[0]; }) : [];
    var at = keys.indexOf(key);
    if (req.done && at < 0) sh.appendRow([key, today()]);
    if (!req.done && at >= 0) sh.deleteRow(at + 2);
  } finally { lock.releaseLock(); }
  return { ok: true };
};
