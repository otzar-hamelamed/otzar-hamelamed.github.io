// השאלות של "מבחנים, דפי עבודה וכרטיסיות": סוגי השאלות, קריאה מטקסט שהודבק, שאלות מהמאגר, נקודות ונוסחים.
// בלי תצוגה (זה ב-mivchanim.js). צריך לפניו: klei.js, mischakim-maagar.js
//
// שאלה = { id, k, q, ... , m: מראה מקום, p: נקודות שהמורה קבע, b: שאלת בונוס }
//   choice אמריקאית { a: הנכונה, w: [לא נכונות] }      tf נכון או לא נכון { a: 'נכון' | 'לא נכון' }
//   fill   השלמה    { q עם ___, a }                      short תשובה קצרה { a, n: שורות }
//   match  התאמה    { pairs: [[מילה, פירוש]] }           order סידור { items: [לפי הסדר הנכון] }
//   open   פתוחה    { a: מה מצפים לשמוע, n: שורות }      sort  טבלת מיון { pairs: [[משפט, עמודה]] }
//   who    מי אמר   { q: מה נאמר, a: מי, to: למי }         odd   יוצא דופן { a: מה שלא שייך, w: [השאר] }
//   fix    תיקון    { q: המשפט עם הטעות, a: המתוקן }       mess  מבולבל { q: רמז, a: מילה (אותיות מתערבבות) או משפט (מילים מתערבבות) }
//   code   כתב סתרים { a: המשפט, נכתב במספרי הגימטריא }    table טבלה למילוי { a: שורות, תאים עם |, ומה ש[בסוגריים] ריק לתלמיד }
// ויש חלקים שאינם שאלות (box: true): בלי מספר, בלי נקודות ובלי תשובה.
//   text קטע לקריאה { q: כותרת, a }   page פרק חדש { q }   box הסבר { q, a }   say כן ולא אומרים { a: כן, x: לא }   rules כללים { items, c: ממשיך מספור }
//   img תמונה { im: מפתח, pr: מה רואים בה, st: סגנון, h: גודל, q: כיתוב }   color דף צביעה { pic: ציור מוכן, im }   draw מקום לציור { n }   copy כתיבה { a, n }
//   line כתיבה אישית { n }   track טבלת מעשים { items }   sign חתימת הורים   game חידה או משחק { g: סוג (GAMES), pairs: [[מילה, הסבר]], lv, sd, c: הסברים במקום מילים,
//     s: משפט סודי שיוצא מהחידה, j: מה כתוב לפניו (למשל תחילת בדיחה), x: מה לא שייך (במבוך), n/dr/mx: משבצות, כיוונים וכמות, cl/op/up: תרגילי חשבון לפי כיתה, פעולות, ועד איזה מספר, kd: סוג, pic: הציור הנסתר }
//   maze מבוך מיוצר המבוכים { q: כותרת, a: הסיפור, mz: המבוך (JSON), lv: רמה 1-4, sd: מספר, co: מה אוספים l/o/n, la: סולם, dc: אותיות מבלבלות, or: 't' = לאורך }
window.MVS = (function () {
  'use strict';
  const TYPES = {
    choice: { ic: '🔘', name: 'בחירת תשובה', head: 'סמנו את התשובה הנכונה' },
    tf: { ic: '⚖️', name: 'נכון או לא נכון', head: 'נכון או לא נכון? הקיפו' },
    fill: { ic: '✏️', name: 'השלמה', head: 'השלימו את החסר' },
    match: { ic: '🔗', name: 'התאמה', head: 'התאימו בין שני הטורים' },
    order: { ic: '🔢', name: 'סידור לפי הסדר', head: 'סדרו לפי הסדר הנכון' },
    short: { ic: '💬', name: 'תשובה קצרה', head: 'ענו בקצרה' },
    open: { ic: '📝', name: 'שאלה פתוחה', head: 'ענו בהרחבה' },
    sort: { ic: '🗃️', name: 'טבלת מיון', head: 'סמנו עיגול אחד בכל שורה' },
    odd: { ic: '🚫', name: 'מה לא שייך', head: 'הקיפו את מה שלא שייך' },
    who: { ic: '🗣️', name: 'מי אמר למי', head: 'מי אמר? ולמי?' },
    fix: { ic: '🛠️', name: 'תיקון טעות', head: 'יש כאן טעות. כתבו נכון' },
    mess: { ic: '🔀', name: 'מילים מבולבלות', head: 'סדרו את המבולבל' },
    code: { ic: '🔐', name: 'כתב סתרים', head: 'פענחו את כתב הסתרים' },
    table: { ic: '▦', name: 'טבלה למילוי', head: 'השלימו את הטבלה' },
    text: { ic: '📖', name: 'קטע לקריאה', head: '', box: true },
    box: { ic: '💡', name: 'תיבת הסבר', head: '', box: true },
    say: { ic: '✅', name: 'כן ולא אומרים', head: '', box: true },
    rules: { ic: '🔟', name: 'כללים ממוספרים', head: '', box: true },
    img: { ic: '🖼️', name: 'תמונה', head: '', box: true },
    color: { ic: '🖍️', name: 'ציור לצביעה', head: '', box: true },
    draw: { ic: '🎨', name: 'מקום לציור', head: '', box: true },
    copy: { ic: '✍️', name: 'כתיבה יפה', head: '', box: true },
    line: { ic: '💭', name: 'כתיבה אישית', head: '', box: true },
    track: { ic: '⭐', name: 'טבלת מעשים', head: '', box: true },
    game: { ic: '🧩', name: 'חידה או משחק', head: '', box: true },
    maze: { ic: '🌀', name: 'מבוך מצויר', head: '', box: true },
    sign: { ic: '🖋️', name: 'חתימת הורים', head: '', box: true },
    page: { ic: '📑', name: 'פרק חדש', head: '', box: true }
  };
  const GAMES = { tifzoret: 'תפזורת', tashbetz: 'תשבץ', mess: 'מילים מבולבלות', mavoch: 'מבוך תשובות', sod: 'מילה סודית', nistar: 'ציור נסתר', taaluma: 'תעלומה', kavim: 'קווים ואותיות', cheshbon: 'חידות חשבון' };
  const SEDER = ['choice', 'tf', 'odd', 'fill', 'mess', 'code', 'match', 'sort', 'order', 'table', 'who', 'fix', 'short', 'open'];   // סדר החלקים כשמחלקים לפי סוג
  const YES = 'נכון', NO = 'לא נכון', GAP = /_{2,}/;
  const uid = () => 'q' + Date.now().toString(36) + Math.floor(K.rnd() * 1e6).toString(36);

  function make(k, o) {
    const base = { choice: { q: '', a: '', w: ['', ''] }, tf: { q: '', a: YES }, fill: { q: '', a: '' }, match: { q: TYPES.match.head, pairs: [] }, order: { q: TYPES.order.head, items: [] },
      short: { q: '', a: '', n: 1 }, open: { q: '', a: '', n: 4 }, text: { q: '', a: '' },
      sort: { q: TYPES.sort.head, pairs: [] }, odd: { q: TYPES.odd.head, a: '', w: ['', '', ''] }, who: { q: '', a: '', to: '' }, fix: { q: '', a: '' }, mess: { q: '', a: '' }, code: { q: TYPES.code.head, a: '' }, table: { q: TYPES.table.head, a: '' },
      page: { q: '' }, box: { q: '', a: '' }, say: { q: '', x: '', a: '' }, rules: { q: '', items: [], c: 0 }, img: { q: '', pr: '', im: '', st: 'mayim', h: 260 }, color: { q: 'צבעו את הציור:', pic: 'magen', im: '', pr: '', st: 'kav', h: 420 }, draw: { q: 'ציירו כאן:', n: 6 },
      copy: { q: 'כתבו בכתב יפה:', a: '', n: 3 }, line: { q: '', n: 2 }, track: { q: 'טבלת מעשים טובים', items: [] }, sign: { q: 'קראנו יחד בבית.' }, game: { q: '', g: 'tifzoret', pairs: [], lv: 1, sd: 1, c: 0, s: '', j: '', x: '', n: 0, dr: '', mx: 0, cl: 0, op: '', up: 0, kd: '', pic: '' }, maze: { q: '', a: '', mz: '', lv: 2, sd: 1, co: '', la: 0, dc: 1, or: '' } }[k];
    return Object.assign({ id: uid(), k }, base, o);
  }
  const real = q => !TYPES[q.k].box;
  // שאלה מקובץ או מהמשחקים: רק שדות מוכרים, ובסוג הנכון
  function clean(x) {
    if (!x || !TYPES[x.k]) return null; const n = make(x.k), s = v => typeof v === 'string' ? v : '';
    Object.keys(n).forEach(f => {
      if (f === 'id' || f === 'k' || x[f] == null) return;
      if (f === 'pairs') n.pairs = (Array.isArray(x.pairs) ? x.pairs : []).filter(Array.isArray).map(p => [s(p[0]), s(p[1])]).slice(0, x.k === 'game' ? 40 : 14);
      else if (Array.isArray(n[f])) n[f] = (Array.isArray(x[f]) ? x[f] : []).map(s).filter(v => f === 'w' || v).slice(0, f === 'w' ? 5 : 12);
      else if (typeof n[f] === 'number') { const v = Math.round(+x[f]); if (Number.isFinite(v)) n[f] = Math.max(0, Math.min(f === 'n' ? 20 : f === 'sd' ? 999999 : f === 'up' ? 9999 : f === 'cl' ? 8 : f === 'mx' ? 40 : f === 'lv' ? (x.k === 'maze' ? 4 : 3) : 900, v)); }
      else n[f] = s(x[f]);
    });
    if (n.k === 'tf' && n.a !== NO) n.a = YES; if (n.k === 'game' && !GAMES[n.g]) n.g = 'tifzoret';
    if (s(x.m)) n.m = x.m; if (Number.isFinite(x.p)) n.p = x.p; if (x.b) n.b = 1; return n;
  }
  // מה חסר בשאלה (בשביל המורה). '' = הכל בסדר
  function lack(q) {
    if (q.k === 'text') return q.a.trim() ? '' : 'הקטע ריק';
    if (q.k === 'img') return q.im ? '' : 'עוד אין תמונה';
    if (q.k === 'game') return window.MVX && MVX.state[q.g] ? MVX.lack(q) : q.pairs.length < 4 ? 'צריך לפחות 4 מילים' : q.g === 'tashbetz' && q.pairs.filter(p => p[1]).length < 4 ? 'בתשבץ צריך הסבר לכל מילה' : '';
    if (TYPES[q.k].box) return '';
    if (q.k === 'sort') return q.pairs.length < 2 ? 'צריך לפחות שתי שורות' : cols(q).length < 2 ? 'צריך לפחות שתי עמודות' : '';
    if (q.k === 'table') return q.a.includes('|') ? '' : 'צריך לפחות שתי עמודות, עם | ביניהן';
    if (/mess|code/.test(q.k)) return q.a.trim() ? '' : 'חסרה המילה או המשפט';
    if (q.k === 'match') return q.pairs.length < 2 ? 'צריך לפחות שני זוגות' : '';
    if (q.k === 'order') return q.items.length < 2 ? 'צריך לפחות שתי שורות' : '';
    if (!q.q.trim()) return 'חסרה השאלה';
    if (q.k === 'choice') return !q.a.trim() ? 'לא סומנה התשובה הנכונה' : !q.w.some(x => x.trim()) ? 'צריך עוד תשובה' : '';
    if (q.k === 'odd') return !q.a.trim() ? 'לא סומן מה לא שייך' : q.w.filter(x => x.trim()).length < 2 ? 'צריך לפחות שניים ששייכים' : '';
    if (/fill|who|fix/.test(q.k) && !q.a.trim()) return 'חסרה התשובה';
    return '';
  }
  const shown = q => /^(match|sort)$/.test(q.k) ? q.pairs.length : q.k === 'game' ? q.pairs.length > (window.MVX && MVX.PSK.includes(q.g) ? 0 : 3) || q.cl > 0 || q.g === 'cheshbon' : /^(order|rules|track)$/.test(q.k) ? q.items.length : /^(text|box)$/.test(q.k) ? q.a.trim() || q.q.trim()
    : q.k === 'say' ? q.a.trim() || q.x.trim() : /^(mess|code|table|copy)$/.test(q.k) ? q.a.trim() : q.k === 'odd' ? q.a.trim() || q.w.some(x => x.trim()) : q.k === 'img' ? q.im || q.pr.trim() : q.k === 'maze' ? q.mz : /^(draw|color|sign)$/.test(q.k) ? true : q.q.trim();
  const cols = q => [...new Set(q.pairs.map(p => p[1]))].slice(0, 5);
  // טבלה למילוי: [[{ t: טקסט, h: מוסתר מהתלמיד }]]. השורה הראשונה היא הכותרות
  const grid = q => { const R = q.a.split('\n').filter(l => l.trim()).map(l => l.split('|').map(c => { const t = c.trim(), m = /^\[(.*)\]$/.exec(t); return m ? { t: m[1].trim(), h: true } : { t: /^_+$/.test(t) ? '' : t }; })), w = Math.min(6, Math.max(1, ...R.map(r => r.length))); return R.map(r => Array.from({ length: w }, (_, i) => r[i] || { t: '' })); };
  // כתב סתרים: כל אות כתובה במספר הגימטריא שלה
  const NIQ = /[\u0591-\u05bd\u05bf-\u05c7]/g, GEM = { א: 1, ב: 2, ג: 3, ד: 4, ה: 5, ו: 6, ז: 7, ח: 8, ט: 9, י: 10, כ: 20, ך: 20, ל: 30, מ: 40, ם: 40, נ: 50, ן: 50, ס: 60, ע: 70, פ: 80, ף: 80, צ: 90, ץ: 90, ק: 100, ר: 200, ש: 300, ת: 400 };
  const strip = s => String(s || '').replace(NIQ, '');
  const cipher = t => strip(t).trim().split(/\s+/).map(w => [...w].map(c => GEM[c] || c));
  const cipherKey = t => { const u = new Set([...strip(t)].map(c => GEM[c]).filter(Boolean)); return 'אבגדהוזחטיכלמנסעפצקרשת'.split('').map(c => [c, GEM[c]]).filter(x => u.has(x[1])); };
  // מילה אחת: אותיות מבולבלות. כמה מילים: סדר המילים מתבלבל
  const messy = (q, v) => { const t = strip(q.a).trim(), W = q.a.trim().split(/\s+/); return W.length > 1 ? { words: true, list: mix(W, q.id + '|x' + (v || 0)) } : { list: mix([...t], q.id + '|x' + (v || 0)) }; };

  /* ---------- אקראי קבוע: אותה שאלה ואותו נוסח = אותו ערבוב, גם בדף התשובות ---------- */
  function rng(s) {
    let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    let a = h >>> 0 || 1;
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function mix(a, seed) {
    const o = a.slice(), r = rng(seed);
    for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
    if (o.length > 1 && o.every((x, i) => x === a[i])) o.push(o.shift());   // לא להשאיר בסדר המקורי (בהתאמה ובסידור זה מגלה את התשובה)
    return o;
  }
  // התשובות של שאלה אמריקאית, בסדר של הנוסח. כאן מותר שהנכונה תהיה ראשונה
  function options(q, v) {
    const o = [q.a].concat(q.w).map(x => x.trim()).filter(Boolean), r = rng(q.id + '|' + v);
    for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
    return o;
  }
  const lefts = (q, v) => mix(q.pairs.map(p => p[1]), q.id + '|m' + v);
  const mixed = (q, v) => mix(q.items, q.id + '|o' + v);

  /* ---------- סדר השאלות בדף ----------
   * מחזיר [{ h: כותרת חלק או '', k, list: [שאלות] }]. כל חלק שאינו שאלה (קטע לקריאה, הסבר, ציור, משחק) נשאר במקומו, ומתחיל קבוצה חדשה.
   * group: true = לחלק לפי סוג, 'runs' = כותרת לכל רצף מאותו סוג (בחוברת), false = בלי כותרות.
   * v = מספר הנוסח (0 = כמו שהמורה סידר). מנוסח ב ואילך השאלות מתערבבות בתוך כל חלק. */
  function arrange(Q, group, v, heads) {
    const seg = [[]]; Q.filter(shown).forEach(q => { if (!real(q)) seg.push([q]); else seg[seg.length - 1].push(q); });
    const out = [], turn = (L, s) => v ? mix(L, s + v) : L;
    seg.forEach((S, i) => {
      const t = S.filter(q => !real(q)), rest = S.filter(real);
      if (t.length) out.push({ h: '', k: t[0].k, box: true, list: t });
      if (!rest.length) return;
      if (group === 'runs') { let g = null; rest.forEach(q => { if (!g || g.k !== q.k) out.push(g = { h: (heads || {})[q.k] || TYPES[q.k].head, k: q.k, list: [] }); g.list.push(q); }); return; }
      if (!group) return out.push({ h: '', k: '', list: turn(rest, 's' + i) });
      SEDER.forEach(k => { const L = rest.filter(q => q.k === k); if (L.length) out.push({ h: (heads || {})[k] || TYPES[k].head, k, list: turn(L, k + i) }); });
    });
    return out;
  }

  /* ---------- נקודות: מה שהמורה לא קבע מתחלק לבד עד הסך הכל. התאמה, סידור ופתוחה שוות כפול ---------- */
  function points(Q, total) {
    const L = Q.filter(q => real(q) && shown(q)), P = {}, reg = L.filter(q => !q.b), free = reg.filter(q => q.p == null);
    L.filter(q => q.b).forEach(q => { P[q.id] = q.p == null ? 5 : q.p; });
    reg.filter(q => q.p != null).forEach(q => { P[q.id] = q.p; });
    const left = Math.max(0, total - reg.reduce((s, q) => s + (q.p == null ? 0 : q.p), 0)), W = q => /match|order|open|sort|table|code/.test(q.k) ? 2 : 1, all = free.reduce((s, q) => s + W(q), 0);
    let used = 0; free.forEach(q => { P[q.id] = Math.floor(left * W(q) / all); used += P[q.id]; });
    free.slice().sort((a, b) => W(b) - W(a)).slice(0, left - used).forEach(q => { P[q.id]++; });
    return { P, sum: reg.reduce((s, q) => s + P[q.id], 0), bonus: L.filter(q => q.b).reduce((s, q) => s + P[q.id], 0), zero: reg.some(q => !P[q.id]) };
  }

  /* ---------- טקסט → שאלות ----------
   * מבין: שאלות ממוספרות עם תשובות א-ד (הנכונה עם *, או "תשובה: ב"), ש:/✓:/✗:, "שאלה = תשובה",
   * "נכון או לא נכון: ... = נכון", "השלמה: ... ___ ... = ...", "התאמה:" ואחריה מילה = פירוש, "סדר:" ואחריו שורות, "שאלה פתוחה:", "קטע לקריאה:"
   * ולחוברת (WORDS): "פרק:", "הסבר:", "לא אומרים:", "כן אומרים:", "כללים:", "תמונה:", "מיון:", "מי אמר:", "מה לא שייך:", "תיקון:", "מבולבל:", "כתב סתרים:", "טבלה:", "ציירו:", "צביעה:", "העתקה:", "כתיבה אישית:", "טבלת מעשים:", "תפזורת:", "תשבץ:", "חתימת הורים" */
  const WORDS = [['page', /^(?:פרק|עמוד חדש)$/], ['box', /^(?:הסבר|תיבת הסבר)$/], ['no', /^לא אומרים$/], ['yes', /^כן אומרים$/], ['rules', /^כללים$/], ['img', /^תמונה$/], ['sort', /^מיון$/], ['who', /^מי אמר(?: למי)?$/], ['odd', /^(?:מה לא שייך|יוצא דופן)$/],
    ['fix', /^(?:תיקון|תיקון טעות|תקנו)$/], ['mess', /^(?:מבולבל|מילים מבולבלות|אותיות מבולבלות)$/], ['code', /^כתב סתרים$/], ['table', /^טבלה$/], ['draw', /^(?:ציירו|מקום לציור)$/], ['color', /^(?:צביעה|ציור לצביעה)$/], ['copy', /^(?:העתקה|כתיבה יפה)$/],
    ['line', /^כתיבה אישית$/], ['track', /^טבלת מעשים$/], ['tifzoret', /^תפזורת$/], ['tashbetz', /^תשבץ$/], ['mavoch', /^מבוך(?: תשובות)?$/], ['sod', /^(?:מילה סודית|משפט סודי)$/], ['nistar', /^ציור נסתר$/], ['taaluma', /^תעלומה$/], ['kavim', /^קווים(?: ואותיות)?$/], ['cheshbon', /^(?:חידות )?חשבון$/], ['joke', /^בדיחה$/], ['sign', /^חתימת הורים$/]];
  function special(l) {
    const t = strip(l), m = /^([א-ת ]{2,18}?)\s*(?::\s*(.*))?$/.exec(t); if (!m) return null;
    const w = WORDS.find(x => x[1].test(m[1].trim())); if (!w || (m[2] == null && !/^(page|sign|rules|track|color)$/.test(w[0]))) return null;
    const i = l.indexOf(':'); return [w[0], i < 0 ? '' : l.slice(i + 1).trim()];
  }
  const LET = 'אבגדהו';
  function parse(text) {
    const out = [], res = { title: '', list: out }; let q = null, weak = null, mode = '';
    const src = s => { const m = /^(.*\S)\s*\[\s*([^\[\]]{2,60})\s*\]\s*$/.exec(s); return m ? [m[1], m[2].trim()] : [s, '']; };
    const mark = s => { const on = /^\s*\*|\*\s*$|\(נכונה?\)|[✓✔]/.test(s); return [s.replace(/^\s*\*+|\*+\s*$|\(נכונה?\)|[✓✔]/g, '').trim(), on]; };
    function end() {
      const x = q; q = null; mode = ''; if (!x) return;
      if (!x.k) {
        const o = x.o, i = x.ok != null ? x.ok : -1;
        if (o.length > 1) { x.k = 'choice'; x.a = i >= 0 ? o[i] : ''; x.w = o.filter((_, j) => j !== i); }
        else { x.a = x.a || o[0] || ''; x.k = /^(לא )?נכון\.?$/.test(strip(x.a)) ? 'tf' : GAP.test(x.q) ? 'fill' : 'short'; }
      }
      if (x.k === 'tf') x.a = /לא|שגוי/.test(strip(x.a)) ? NO : YES;
      const v = { q: x.q.trim(), m: x.m || undefined };
      ['a', 'w', 'pairs', 'items', 'to', 'x', 'pr', 'pic', 'g', 'sd', 'cl', 'op', 's', 'j'].forEach(f => { if (x[f] != null) v[f] = x[f]; });
      if (!v.q && /^(sort|odd|code|table|draw|color|copy|track|sign)$/.test(x.k)) delete v.q;
      if (!v.m) delete v.m;
      const n = make(x.k, v); if (shown(n)) out.push(n);
    }
    const start = (t, k) => {
      end(); let a = ''; const [s0, m] = src(t); let s = s0;
      const e = /^(.*?\S)\s*=\s*(\S.*)$/.exec(s); if (e && k !== 'match' && k !== 'order' && k !== 'text') { s = e[1]; a = e[2].trim(); }
      if (!k && /\(\s*פתוחה\s*\)\s*$/.test(s)) { k = 'open'; s = s.replace(/\s*\(\s*פתוחה\s*\)\s*$/, ''); }
      q = { q: s, o: [], a, m };
      if (k) q.k = k; if (k === 'match') q.pairs = []; if (k === 'order') q.items = []; mode = k || '';
    };
    const PAIR = /^(?:[-•*·]\s*|\d+\s*[.)]\s*|[א-ת]\s*[.)]\s*)?(.+?)\s*(?:=|\t)\s*(.+)$/, NUM = /^(?:שאלה\s*)?\d+\s*[.):]\s*(.+)$/;
    // כמה תשובות באותה שורה: א. ... ב. ... ג. ...
    const lines = String(text || '').replace(/\r/g, '').replace(/\u00a0/g, ' ').split('\n').flatMap(l => {
      if (!/^\s*\*?\s*א\s*[.)]\s*\S/.test(l) || !/\sב\s*[.)]\s/.test(l)) return [l];
      const P = []; let rest = l; for (let i = 1; i < LET.length; i++) { const m = new RegExp('\\s(\\*?\\s*' + LET[i] + '\\s*[.)]\\s)').exec(rest); if (!m) break; P.push(rest.slice(0, m.index)); rest = rest.slice(m.index + 1); }
      return P.concat(rest);
    });
    // פותח חלק מהרשימה WORDS. את מה שאחריו ממלאות השורות הבאות, עד שורה ריקה
    const open = ([k, t]) => {
      const eq = /^(.*?\S)\s*=\s*(\S.*)$/.exec(t), cut = eq ? [eq[1], eq[2].trim()] : [t, ''], put = (kk, o) => { q = Object.assign({ k: kk, q: '', o: [] }, o); mode = ''; };
      if (k === 'yes' || k === 'no') { const f = k === 'yes' ? 'a' : 'x'; if (!q || q.k !== 'say') { end(); put('say', { a: '', x: '' }); } q[f] = (q[f] ? q[f] + '\n' : '') + t; return; }
      end();
      if (/^(page|draw|line|sign)$/.test(k)) { put(k, { q: t }); return end(); }
      if (k === 'img') { put(k, { pr: t }); return end(); }
      if (k === 'color') { put(k, { q: '', pic: t }); if (!PICS[t]) { const f = Object.keys(PICS).find(p => strip(t).includes(PICS[p])); q.pic = f || 'magen'; if (!f) q.q = t; } return end(); }
      if (k === 'copy' || k === 'code') { put(k, { a: t }); return end(); }
      if (k === 'who') { const w = cut[1].split('|').map(x => x.trim()); put(k, { q: cut[0], a: w[0] || '', to: w[1] || '' }); return end(); }
      if (k === 'fix') { put(k, { q: cut[0], a: cut[1] }); return end(); }
      if (k === 'mess') { put(k, cut[1] ? { q: cut[0], a: cut[1] } : { a: cut[0] }); return end(); }
      if (k === 'odd') { const L = cut[0].split(/\s*[,،]\s*/).filter(Boolean); put(k, { a: cut[1], w: L.filter(x => x !== cut[1]).slice(0, 5) }); return end(); }
      if (k === 'joke') { put('code', { q: cut[0], a: cut[1] || cut[0] }); if (!cut[1]) delete q.q; return end(); }   // בדיחה: השאלה = הסוף, והסוף כתוב בכתב סתרים
      if (k === 'cheshbon') { const c = /כית(?:ה|ות)\s*([א-ח])/.exec(strip(t)), op = [['a', /חיבור/], ['s', /חיסור/], ['m', /כפל/], ['d', /חילוק/]].filter(x => x[1].test(t)).map(x => x[0]).join(''); put('game', { g: k, cl: c ? 'אבגדהוזח'.indexOf(c[1]) + 1 : 3, op, sd: 1 + Math.floor(K.rnd() * 9999) }); return end(); }
      if (GAMES[k]) put('game', { q: t, g: k, pairs: [], sd: 1 + Math.floor(K.rnd() * 9999) });
      else put(k, { q: t, a: '', pairs: [], items: [] });
      mode = q.k;
    };
    lines.forEach(raw => {
      let l = raw.trim(), m; const sp = special(l);
      if (sp) return open(sp);
      if (q && q.k === 'say') end();
      if ((m = /^[^:]{1,40}:/.exec(l)) && /^(?:כותרת|שם ה|חלק|שלב|קטע|שאלה|פתוחה|נכון|נכונה|לא נכון|שגוי|הש?למה|השלי?מו?|התאמה|התאימו|התאם|סדר|סידור|ש:|ת:|תשובה)/.test(strip(m[0]))) l = strip(m[0]) + l.slice(m[0].length);   // המילה שלפני הנקודתיים, גם אם היא מנוקדת
      if (mode === 'text' || mode === 'box' || mode === 'table') { if (!l) { if (q.a || mode === 'box') end(); } else q.a = (q.a ? q.a + '\n' : '') + raw.trim(); return; }
      if (/^(rules|track)$/.test(mode)) { if (!l) { if (q.items.length) end(); } else if (q.items.length < 12) q.items.push(raw.trim().replace(/^(?:[-•*·]\s*|\d+\s*[.)]\s*)/, '')); return; }
      // בתוך חידה: "סוד: ..." = המשפט שיוצא ממנה (או תחילת בדיחה = הסוף שלה), "לא שייך: א, ב" = המשבצות הלא נכונות במבוך
      if (mode === 'game' && (m = /^(סוד|לא שייך)\s*:\s*(.+)$/.exec(strip(l)))) { const t = m[2].split(/\s*=\s*/); if (m[1] !== 'סוד') q.x = m[2]; else { q.s = t[t.length - 1]; q.j = t[1] ? t[0] : ''; } return; }
      if (/^(sort|game)$/.test(mode)) { if (!l) { if (q.pairs.length) end(); return; } if ((m = PAIR.exec(raw.trim()))) q.pairs.push([m[1].trim(), m[2].trim()]); else if (mode === 'game' && !/^\s*\(/.test(raw)) raw.split(',').map(x => x.trim()).filter(Boolean).forEach(x => q.pairs.push([x, ''])); return; }
      if (!l) { if (q && (q.pairs && q.pairs.length || q.items && q.items.length)) end(); return; }
      if ((m = /^(?:כותרת|שם המבחן|שם הדף)\s*:\s*(.+)$/.exec(l))) { end(); res.title = m[1].trim(); return; }
      if ((m = /^(?:חלק|שלב)\s*\S{0,3}\s*[:-]/.exec(l)) || /^#+\s/.test(l)) return end();
      if ((m = /^קטע(?:\s*לקריאה)?\s*:\s*(.*)$/.exec(l))) { start(m[1], 'text'); q.a = ''; return; }
      if ((m = /^(?:שאלה\s*)?פתוחה\s*:\s*(.+)$/.exec(l))) return start(m[1], 'open');
      if ((m = /^נכון\s*(?:או|\/)\s*לא\s*נכון\s*:\s*(.+)$/.exec(l))) return start(m[1], 'tf');
      if ((m = /^(?:השלמה|השלימו|השלם)\s*:\s*(.+)$/.exec(l))) return start(m[1], 'fill');
      if ((m = /^(?:התאמה|התאימו|התאם)\s*:\s*(.*)$/.exec(l))) return start(m[1] || TYPES.match.head, 'match');
      if ((m = /^(?:סדר|סידור|סדרו)\s*:\s*(.*)$/.exec(l))) return start(m[1] || TYPES.order.head, 'order');
      if (mode === 'match') { if ((m = PAIR.exec(l))) { if (q.pairs.length < 12) q.pairs.push([m[1].trim(), m[2].trim()]); return; } if (q.pairs.length) end(); }
      if (mode === 'order' && !/^(?:ש|שאלה)\s*:/.test(l)) { if (q.items.length < 12) q.items.push(l.replace(/^(?:[-•*·]\s*|\d+\s*[.)]\s*)/, '')); return; }
      if ((m = /^(?:ש|שאלה)\s*:\s*(.+)$/.exec(l))) return start(m[1]);
      if ((m = /^(?:✓|✔|תשובה נכונה|תשובה|ת|נכונה|נכון)\s*:\s*(.+)$/.exec(l)) && q) {
        const v = m[1].trim(), i = /^[א-ו]['׳.)]?$/.test(v) ? LET.indexOf(v[0]) : -1;
        if (q.k) q.a = v;
        else if (i >= 0 && q.o.length > i) q.ok = i;
        else if (q.o.includes(v)) q.ok = q.o.indexOf(v);
        else { q.ok = q.o.length; q.o.push(v); }
        return;
      }
      if ((m = /^(?:✗|✘|[xX]|לא נכונה?|שגויה?)\s*:\s*(.+)$/.exec(l)) && q && !q.k) { q.o.push(m[1].trim()); return; }
      if ((m = NUM.exec(l))) return start(m[1]);
      if ((m = /^(\*?)\s*[א-ו]\s*[.)]\s*(.+)$/.exec(l)) || (m = /^(\*?)[-•·]\s*(.+)$/.exec(l))) {
        if (q && !q.k) { const [t, on] = mark(m[1] + m[2]); if (on) q.ok = q.o.length; q.o.push(t); return; }
        return start(m[2]);
      }
      if (/[?？]\s*$/.test(l) || /\S\s*=\s*\S/.test(l) || GAP.test(l)) return start(l);
      if (q && !q.o.length && !q.a) { q.q += ' ' + l; return; }           // המשך של השאלה
      if (q && !q.k && !q.o.length) { q.a += ' ' + l; return; }           // המשך של התשובה
      if (q && !q.k && q.o.length) { const [t, on] = mark(l); if (on) q.ok = q.o.length; q.o.push(t); return; }
      if (!out.length && !res.title && !q) { res.title = l; weak = l; }       // השורה הראשונה: שם המבחן
    });
    end();
    if (weak && weak.length > 60) res.title = '';
    return res;
  }

  /* ---------- מהמאגר של יוצר המשחקים (מילה = הסבר) ---------- */
  const plain = w => w.replace(/[\u0591-\u05c7"'׳״\s-]/g, '');
  // lvl 4 = כולן יחד: כל המילים, וכל מילה עם ההסבר של הרמה שלה
  function bank(id, lvl) {
    const r = (window.MAAGAR || { reshimot: {} }).reshimot[id]; if (!r) return null;
    const items = r.s.split('\n').map(l => /^([123])\s+(\S+)\s*=\s*(.+?)(?:\s*\[([^\[\]]+)\])?$/.exec(l.trim())).filter(m => m && +m[1] <= lvl).map(m => {
      const H = m[3].split('|').map(s => s.trim()); return { w: m[2], c: (lvl === 4 ? +m[1] : lvl) === 3 && H[1] ? H[1] : H[0], m: m[4] || '' };
    });
    const z = ((window.MAAGAR.sdarim || {})[id] || '').split('\n').map(s => s.trim()).filter(Boolean);
    return { t: r.t, items, z, p: pesukim(id).L.filter(x => x.v <= lvl).map(x => [x.t, x.m]) };
  }
  // קטעי הפסוקים של הנושא (mischakim-pesukim.js): L = [{ v: רמה, w: המילה שבתוך הקטע, t: הקטע, m: מקור }], yes = מילים שכתובות בנושא, no = מילים שלא כתובות בו
  function pesukim(id) {
    const o = { L: [], yes: [], no: [] }; ((window.MAAGAR_PESUKIM || {})[id] || '').split('\n').forEach(l => {
      if (/^[+-] /.test(l)) { o[l[0] === '+' ? 'yes' : 'no'] = l.slice(2).trim().split(' ').filter(Boolean); return; }
      const p = l.split('|').map(x => x.trim()); if (p.length === 4) o.L.push({ v: +p[0], w: p[1], t: p[2], m: p[3] });
    });
    return o;
  }
  const ask = c => GAP.test(c) ? c : /[?？]$/.test(c) ? c : 'מי או מה? ' + c;
  // want = { choice: 4, tf: 3, ... } → שאלות. כל מילה משמשת פעם אחת, כל עוד יש מספיק
  function fromBank(B, want) {
    const seen = {}, all = B.items.filter(x => x.c && !seen[plain(x.w)] && (seen[plain(x.w)] = 1)); let pool = K.shuffle(all);
    const take = (n, f) => { const L = pool.filter(f || (() => true)).slice(0, n); pool = pool.filter(x => !L.includes(x)); return L; };
    // תשובות לא נכונות: מילים אחרות מאותה רשימה, באורך דומה
    const others = (x, n) => K.shuffle(all.filter(y => y !== x)).sort((a, b) => Math.abs(plain(a.w).length - plain(x.w).length) - Math.abs(plain(b.w).length - plain(x.w).length)).slice(0, n).map(y => y.w);
    const gap = x => GAP.test(x.c), src = x => x.m ? { m: x.m } : {}, out = {};
    out.fill = take(want.fill || 0, gap).map(x => make('fill', Object.assign({ q: x.c, a: x.w }, src(x))));
    out.match = [];
    for (let i = 0; i < (want.match || 0); i++) { const L = take(5); if (L.length > 2) out.match.push(make('match', { pairs: L.map(x => [x.w, x.c]) })); }
    out.choice = take(want.choice || 0).map(x => make('choice', Object.assign({ q: ask(x.c), a: x.w, w: others(x, 3) }, src(x))));
    out.tf = take(want.tf || 0, x => !gap(x)).map((x, i) => { const yes = (i + (all.length % 2)) % 2 === 0; return make('tf', Object.assign({ q: x.c.replace(/[?？]$/, '?') + ' (התשובה: ' + (yes ? x.w : others(x, 1)[0]) + ')', a: yes ? YES : NO }, src(x))); });
    out.short = take(want.short || 0).map(x => make('short', Object.assign({ q: ask(x.c), a: x.w }, src(x))));
    out.order = []; if (want.order && B.z.length > 3) { const n = Math.min(6, B.z.length); out.order.push(make('order', { items: Array.from({ length: n }, (_, i) => B.z[Math.round(i * (B.z.length - 1) / (n - 1))]) })); }
    return SEDER.flatMap(k => out[k] || []);
  }

  /* ---------- התשובה, כטקסט ---------- */
  function answer(q, v) {
    if (q.k === 'choice') { const o = options(q, v), i = o.indexOf(q.a.trim()); return i < 0 ? '' : LET[i] + '. ' + o[i]; }
    if (q.k === 'match') { const L = lefts(q, v), used = new Set(); return q.pairs.map((p, i) => { const j = L.findIndex((x, n) => x === p[1] && !used.has(n)); used.add(j); return (i + 1) + '-' + letter(j); }).join(', '); }
    if (q.k === 'sort') return cols(q).map(c => c + ': ' + q.pairs.filter(p => p[1] === c).map(p => p[0]).join(', ')).join('\n');
    if (q.k === 'who') return q.to.trim() ? `אמר: ${q.a.trim()}. למי: ${q.to.trim()}` : q.a.trim();
    if (q.k === 'table') return grid(q).map((r, i, G) => i ? r.map((c, j) => c.h ? (G[0][j].t || 'עמודה ' + (j + 1)) + ': ' + c.t : '').filter(Boolean).map(t => (r[0].h ? '' : r[0].t + ', ') + t).join('; ') : '').filter(Boolean).join('\n');
    if (q.k === 'order') return mixed(q, v).map(x => q.items.indexOf(x) + 1).join(', ') + ' (לפי הסדר שבדף)';
    return (q.a || '').trim();
  }
  const letter = i => 'אבגדהוזחטיכל'[i] || '';

  /* ---------- כרטיסים: שאלה מצד אחד ותשובה מצד שני. התאמה = כרטיס לכל זוג ---------- */
  function cards(Q) {
    return Q.filter(q => real(q) && shown(q)).flatMap(q => {
      const m = q.m ? { m: q.m } : {};
      if (q.k === 'match') return q.pairs.map(p => ({ q: p[0], a: p[1] }));
      if (q.k === 'order') return [{ q: q.q + ':\n' + mixed(q, 0).map(x => '• ' + x).join('\n'), a: q.items.map((x, i) => (i + 1) + '. ' + x).join('\n') }];
      if (q.k === 'choice') return [Object.assign({ q: q.q, a: q.a, o: options(q, 0) }, m)];
      if (q.k === 'odd') return [Object.assign({ q: q.q, a: q.a.trim(), o: options(q, 0) }, m)];
      if (q.k === 'sort') return q.pairs.map(p => ({ q: p[0], a: p[1], o: cols(q) }));
      if (q.k === 'who') return [Object.assign({ q: 'מי אמר? ' + q.q, a: answer(q) }, m)];
      if (q.k === 'fix') return [Object.assign({ q: 'מה הטעות? ' + q.q, a: q.a }, m)];
      if (q.k === 'mess') { const x = messy(q, 0); return [Object.assign({ q: (q.q ? q.q + '\n' : '') + x.list.join(x.words ? ' / ' : ' '), a: q.a }, m)]; }
      if (q.k === 'table' || q.k === 'code') return [];
      if (q.k === 'tf') return [Object.assign({ q: q.q, a: q.a, o: [YES, NO] }, m)];
      return [Object.assign({ q: q.q, a: q.a }, m)];
    });
  }

  // → הצורה של בונה המשימות באזור התלמיד (assets/js/ezor-more.js, sharedToQ)
  function toTask(Q) {
    return Q.filter(q => real(q) && !lack(q) && !/^(table|code)$/.test(q.k)).flatMap(q => q.k === 'sort' ? q.pairs.map(p => ({ q: p[0], a: p[1], w: cols(q).filter(c => c !== p[1]).slice(0, 3) }))
      : q.k === 'who' ? { q: 'מי אמר? ' + q.q, a: q.a.trim(), w: [] } : q.k === 'fix' ? { t: 'open', q: 'יש כאן טעות. כתבו נכון: ' + q.q, a: q.a } : q.k === 'mess' ? { q: cards([q])[0].q.replace('\n', ': '), a: q.a.trim(), w: [] } : q.k === 'match' ? { t: 'match', q: q.q, pairs: q.pairs } : q.k === 'order' ? { t: 'order', q: q.q, items: q.items } : q.k === 'open' ? { t: 'open', q: q.q, a: q.a }
      : /choice|odd/.test(q.k) ? { q: q.q, a: q.a.trim(), w: q.w.map(x => x.trim()).filter(Boolean).slice(0, 3) } : q.k === 'tf' ? { q: 'נכון או לא נכון? ' + q.q, a: q.a, w: [q.a === YES ? NO : YES] } : q.a.trim() ? { q: q.q, a: q.a.trim(), w: [] } : { t: 'open', q: q.q, a: '' });
  }

  // הציורים המוכנים לצביעה (הציורים עצמם ב-mivchanim-tziurim.js): מפתח → המילה שמחפשים כשכתוב "צביעה: ..."
  const PICS = { magen: 'מגן', torah: 'ספר תורה', luchot: 'לוחות', menora: 'מנורה', chanukia: 'חנוכי', nerot: 'נרות', kos: 'כוס', chala: 'חל', shofar: 'שופר', suka: 'סוכה', arba: 'לולב', matza: 'מצ', bayit: 'בית', etz: 'עץ', sefer: 'ספר', keter: 'כתר', lev: 'לב', perot: 'פירות', tzedaka: 'צדק', teiva: 'תיבה' };

  return { TYPES, GAMES, PICS, clean, cols, grid, strip, cipher, cipherKey, messy, rng, mix, SEDER, YES, NO, GAP, LET, uid, make, real, lack, shown, options, lefts, mixed, arrange, points, parse, bank, pesukim, fromBank, answer, letter, cards, toTask };
})();
