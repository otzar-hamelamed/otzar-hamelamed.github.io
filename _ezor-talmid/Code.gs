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
var STAGE_SIZE = 5;    // כשלא כתוב שלב: כל 5 שאלות הן שלב

var HEADERS = {
  'תלמידים': ['שם משתמש', 'סיסמה', 'שם', 'כיתה'],
  'משימות': ['קוד', 'שם המשימה', 'הסבר לתלמיד', 'למי (כיתה / שמות משתמש / כולם)', 'פעילה', 'תאריך הגשה', 'קישור לתוכנה באתר (לא חובה)', 'נושא (לא חובה)', 'מותר ללחוץ "סיימתי" (כן/לא)'],
  'שאלות': ['קוד משימה', 'שאלה', 'תשובה נכונה', 'תשובה שגויה 1', 'תשובה שגויה 2', 'תשובה שגויה 3', 'שלב (לא חובה)'],
  'תוצאות': ['מזהה', 'תאריך', 'שם משתמש', 'שם', 'כיתה', 'קוד משימה', 'שם המשימה', 'נכונות', 'מתוך', 'אחוז', 'זמן (שניות)', 'סוג', 'כוכבים', 'נקודות'],
  'תשובות': ['מזהה', 'שם משתמש', 'קוד משימה', 'מספר שאלה', 'שאלה', 'תשובת התלמיד', 'התשובה הנכונה', 'נכון', 'זמן (שניות)'],
  'הגדרות': ['הגדרה', 'ערך', 'הסבר']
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
  ss.getSheetByName('שאלות').getRange('A:G').setNumberFormat('@');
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
    return { ok: true, name: st.name, kita: st.kita, today: today(), tasks: tasksFor(st, res), progress: progressOf(st.u, res) };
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
      return { i: i, q: q.q, stage: only ? 0 : q.stage, options: q.wrong.length ? shuffle([q.right[0]].concat(q.wrong)) : null };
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
      return { i: a.i, ok: isRight(q, a.a), right: q.right.join(' / ') };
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
    var before = progressOf(st.u, rows('תוצאות').map(resultObj));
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
        var given = String(a.a == null ? '' : a.a).slice(0, 300);
        var ok = isRight(q, given);
        if (ok) correct++;
        of++;
        var sec = Math.max(0, Math.round(Number(a.sec) || 0));
        sum += sec;
        var sg = byStage[q.stage] = byStage[q.stage] || { right: 0, total: 0 };
        sg.total++; if (ok) sg.right++;
        details.push({ i: i, n: i + 1, q: q.q, a: given, right: q.right.join(' / '), ok: ok, sec: sec, stage: q.stage });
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
        var out = details.map(function (d) { return [id, st.u, task.kod, d.n, d.q, d.a, d.right, d.ok ? 'כן' : 'לא', d.sec]; });
        sh.getRange(sh.getLastRow() + 1, 1, out.length, out[0].length).setValues(out);
      }
    } finally {
      lock.releaseLock();
    }
    var after = progressOf(st.u, rows('תוצאות').map(resultObj));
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
    studs.forEach(function (s) { s.progress = progressOf(s.u, results); });
    // באילו שאלות טעו: לפי הניסיון הראשון (המלא) של כל תלמיד
    var firstIds = {}, seen = {};
    results.forEach(function (r) {
      if (r.type !== T_FULL) return;
      var k = norm(r.u) + '|' + norm(r.kod);
      if (!seen[k]) { seen[k] = 1; firstIds[r.id] = 1; }
    });
    var qstats = {};
    rows('תשובות').forEach(function (r) {
      if (!firstIds[r[0]]) return;
      var kod = r[2], n = Number(r[3]) || 0;
      var list = qstats[kod] = qstats[kod] || [];
      var item = list.filter(function (x) { return x.n === n && x.q === r[4]; })[0];
      if (!item) { item = { n: n, q: r[4], right: 0, total: 0, wrong: {} }; list.push(item); }
      item.total++;
      if (r[7] === 'כן') item.right++;
      else { var w = r[5] || '(ללא תשובה)'; item.wrong[w] = (item.wrong[w] || 0) + 1; }
    });
    Object.keys(qstats).forEach(function (k) { qstats[k].sort(function (a, b) { return a.n - b.n; }); });
    return { ok: true, today: today(), students: studs, tasks: tasks, results: results, qstats: qstats };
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
    var clean = qs.map(function (q) {
      return { q: cut(q.q), right: cut(q.right, 300), wrong: (q.wrong || []).slice(0, 3).map(function (w) { return cut(w, 300); }), stage: cut(q.stage, 60) };
    }).filter(function (q) { return q.q && q.right; });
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
        var out = clean.map(function (q) { return [kod, q.q, q.right, q.wrong[0] || '', q.wrong[1] || '', q.wrong[2] || '', q.stage]; });
        var sh = ss.getSheetByName('שאלות');
        sh.getRange(sh.getLastRow() + 1, 1, out.length, 7).setValues(out);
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
      return { n: Number(r[3]) || 0, q: r[4], a: r[5], right: r[6], ok: r[7] === 'כן', sec: Number(r[8]) || 0 };
    });
    return { ok: true, details: list };
  }
};

/* ---------- נקודות והתקדמות ---------- */

function starsFor(right, total) {
  if (!total) return 0;
  var p = right / total;
  return p === 1 ? 3 : p >= 0.7 ? 2 : p >= 0.4 ? 1 : 0;
}

// לכל משימה סופרים רק את הניסיון הטוב ביותר, כדי שלא יצברו נקודות מפתרון חוזר
function progressOf(u, results) {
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
  return { points: points, stars: stars, done: Object.keys(kods).length };
}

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
  return g !== '' && q.right.some(function (r) { return norm(r) === g; });
}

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
  if (String(req.pw == null ? '' : req.pw).trim() !== pw) { Utilities.sleep(1000); throw new Error('הסיסמה לא נכונה'); }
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
    return {
      q: r[1].trim(),
      right: r[2].split(';').map(function (x) { return x.trim(); }).filter(String),
      wrong: [r[3], r[4], r[5]].map(function (x) { return String(x || '').trim(); }).filter(String),
      stageName: String(r[6] || '').trim()
    };
  }).filter(function (q) { return q.right.length; });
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
  rows('שאלות').forEach(function (r) { if (r[1].trim() && r[2].trim()) { var k = norm(r[0]); c[k] = (c[k] || 0) + 1; } });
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
