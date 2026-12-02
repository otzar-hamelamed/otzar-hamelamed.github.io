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

var HEADERS = {
  'תלמידים': ['שם משתמש', 'סיסמה', 'שם', 'כיתה'],
  'משימות': ['קוד', 'שם המשימה', 'הסבר לתלמיד', 'למי (כיתה / שמות משתמש / כולם)', 'פעילה'],
  'שאלות': ['קוד משימה', 'שאלה', 'תשובה נכונה', 'תשובה שגויה 1', 'תשובה שגויה 2', 'תשובה שגויה 3'],
  'תוצאות': ['מזהה', 'תאריך', 'שם משתמש', 'שם', 'כיתה', 'קוד משימה', 'שם המשימה', 'נכונות', 'מתוך', 'אחוז', 'זמן (שניות)'],
  'תשובות': ['מזהה', 'שם משתמש', 'קוד משימה', 'מספר שאלה', 'שאלה', 'תשובת התלמיד', 'התשובה הנכונה', 'נכון', 'זמן (שניות)'],
  'הגדרות': ['הגדרה', 'ערך', 'הסבר']
};

/* ---------- הכנת הגיליון ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('אוצר המלמד').addItem('הכנת הגיליון', 'hachana').addToUi();
}

function hachana() {
  var ss = SpreadsheetApp.getActive();
  Object.keys(HEADERS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, HEADERS[name].length).setValues([HEADERS[name]])
        .setFontWeight('bold').setBackground('#f5e8c4');
      sh.setFrozenRows(1);
    }
    try { sh.setRightToLeft(true); } catch (e) {}
  });
  // עמודות שנשמרות כטקסט (כדי שסיסמה 0123 לא תהפוך ל-123, ותאריך לא ישתנה)
  ss.getSheetByName('תלמידים').getRange('A:D').setNumberFormat('@');
  ss.getSheetByName('משימות').getRange('A:E').setNumberFormat('@');
  ss.getSheetByName('שאלות').getRange('A:F').setNumberFormat('@');
  ss.getSheetByName('תוצאות').getRange('A:G').setNumberFormat('@');
  ss.getSheetByName('תשובות').getRange('A:G').setNumberFormat('@');

  var t = ss.getSheetByName('תלמידים');
  if (t.getLastRow() === 1) t.appendRow(['talmid1', '1234', 'תלמיד לדוגמה', 'ג']);
  var m = ss.getSheetByName('משימות');
  if (m.getLastRow() === 1) m.appendRow(['dugma', 'משימה לדוגמה', 'משימה קצרה כדי לראות איך זה עובד', 'כולם', 'כן']);
  var s = ss.getSheetByName('שאלות');
  if (s.getLastRow() === 1) {
    s.appendRow(['dugma', 'כמה זה 3 + 4?', '7', '6', '8', '12']);
    s.appendRow(['dugma', 'כמה ימים יש בשבוע?', '7', '5', '6', '10']);
    s.appendRow(['dugma', 'כתבו במספרים: עשר', '10', '', '', '']);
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
  // כניסת תלמיד: מחזיר את המשימות שלו
  login: function (req) {
    var st = student(req);
    return { ok: true, name: st.name, kita: st.kita, tasks: tasksFor(st) };
  },

  // פתיחת משימה: השאלות בלי התשובות הנכונות
  task: function (req) {
    var st = student(req);
    var task = findTask(st, req.kod);
    var qs = questions(task.kod).map(function (q, i) {
      var opts = q.wrong.length ? shuffle([q.right[0]].concat(q.wrong)) : null;
      return { i: i, q: q.q, options: opts };
    });
    if (!qs.length) throw new Error('אין עדיין שאלות במשימה הזאת');
    return { ok: true, kod: task.kod, shem: task.shem, hesber: task.hesber, questions: qs };
  },

  // הגשת משימה: בדיקה, שמירה בגיליון והחזרת התוצאה
  submit: function (req) {
    var st = student(req);
    var task = findTask(st, req.kod);
    var qs = questions(task.kod);
    var ans = {};
    (req.answers || []).forEach(function (a) { ans[a.i] = a; });
    var details = [], correct = 0, total = 0;
    qs.forEach(function (q, i) {
      var a = ans[i] || { a: '', sec: 0 };
      var given = String(a.a == null ? '' : a.a).slice(0, 300);
      var ok = q.right.some(function (r) { return norm(r) === norm(given) && norm(given) !== ''; });
      if (ok) correct++;
      var sec = Math.max(0, Math.round(Number(a.sec) || 0));
      total += sec;
      details.push({ n: i + 1, q: q.q, a: given, right: q.right.join(' / '), ok: ok, sec: sec });
    });
    if (Number(req.total) > total) total = Math.round(Number(req.total));
    var id = Utilities.getUuid().slice(0, 8);
    var ss = SpreadsheetApp.getActive();
    var date = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm');
    var pct = qs.length ? Math.round(100 * correct / qs.length) : 0;
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      ss.getSheetByName('תוצאות').appendRow([id, date, st.u, st.name, st.kita, task.kod, task.shem, correct, qs.length, pct, total]);
      var sh = ss.getSheetByName('תשובות');
      var rowsOut = details.map(function (d) {
        return [id, st.u, task.kod, d.n, d.q, d.a, d.right, d.ok ? 'כן' : 'לא', d.sec];
      });
      if (rowsOut.length) sh.getRange(sh.getLastRow() + 1, 1, rowsOut.length, rowsOut[0].length).setValues(rowsOut);
    } finally {
      lock.releaseLock();
    }
    return { ok: true, correct: correct, of: qs.length, sec: total, details: details };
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
        kod: t.kod, shem: t.shem, lemi: t.lemi, active: t.active, count: counts[norm(t.kod)] || 0,
        assigned: studs.filter(function (s) { return isAssigned(t, s); }).map(function (s) { return s.u; })
      };
    });
    var results = rows('תוצאות').map(function (r) {
      return { id: r[0], date: r[1], u: r[2], kod: r[5], correct: Number(r[7]) || 0, of: Number(r[8]) || 0, sec: Number(r[10]) || 0 };
    });
    // באילו שאלות טעו: לפי הניסיון הראשון של כל תלמיד
    var firstIds = {}, seen = {};
    results.forEach(function (r) {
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
    return { ok: true, students: studs, tasks: tasks, results: results, qstats: qstats };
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

/* ---------- עזרים ---------- */

function rows(name) {
  var sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) throw new Error('חסר בגיליון הדף "' + name + '". צריך להריץ את הכנת הגיליון.');
  var v = sh.getDataRange().getDisplayValues();
  v.shift();
  return v.filter(function (r) { return r.join('').trim() !== ''; });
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

function shuffle(a) {
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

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

function taskObj(r) {
  var act = norm(r[4]);
  return {
    kod: r[0].trim(), shem: r[1].trim() || r[0].trim(), hesber: r[2].trim(), lemi: r[3].trim(),
    active: ['לא', 'no', 'false', '0'].indexOf(act) < 0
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

function questions(kod) {
  return rows('שאלות').filter(function (r) { return norm(r[0]) === norm(kod) && r[1].trim(); }).map(function (r) {
    return {
      q: r[1].trim(),
      right: r[2].split(';').map(function (x) { return x.trim(); }).filter(String),
      wrong: [r[3], r[4], r[5]].map(function (x) { return String(x).trim(); }).filter(String)
    };
  }).filter(function (q) { return q.right.length; });
}

function questionCounts() {
  var c = {};
  rows('שאלות').forEach(function (r) { if (r[1].trim() && r[2].trim()) { var k = norm(r[0]); c[k] = (c[k] || 0) + 1; } });
  return c;
}

function tasksFor(st) {
  var counts = questionCounts();
  var mine = {};
  rows('תוצאות').forEach(function (r) {
    if (norm(r[2]) !== norm(st.u)) return;
    var k = norm(r[5]);
    var x = mine[k] = mine[k] || { attempts: 0, best: 0 };
    x.attempts++;
    x.last = { correct: Number(r[7]) || 0, of: Number(r[8]) || 0, sec: Number(r[10]) || 0, date: r[1] };
    x.best = Math.max(x.best, Number(r[7]) || 0);
  });
  return rows('משימות').map(taskObj).filter(function (t) {
    return t.kod && t.active && isAssigned(t, st) && counts[norm(t.kod)];
  }).map(function (t) {
    var x = mine[norm(t.kod)] || {};
    return { kod: t.kod, shem: t.shem, hesber: t.hesber, count: counts[norm(t.kod)], attempts: x.attempts || 0, best: x.best || 0, last: x.last || null };
  });
}
