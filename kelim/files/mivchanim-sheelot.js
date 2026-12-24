// השאלות של "מבחנים, דפי עבודה וכרטיסיות": סוגי השאלות, קריאה מטקסט שהודבק, שאלות מהמאגר, נקודות ונוסחים.
// בלי תצוגה (זה ב-mivchanim.js). צריך לפניו: klei.js, mischakim-maagar.js
//
// שאלה = { id, k, q, ... , m: מראה מקום, p: נקודות שהמורה קבע, b: שאלת בונוס }
//   choice אמריקאית { a: הנכונה, w: [לא נכונות] }      tf נכון או לא נכון { a: 'נכון' | 'לא נכון' }
//   fill   השלמה    { q עם ___, a }                      short תשובה קצרה { a, n: שורות }
//   match  התאמה    { pairs: [[מילה, פירוש]] }           order סידור { items: [לפי הסדר הנכון] }
//   open   פתוחה    { a: מה מצפים לשמוע, n: שורות }      text קטע לקריאה { q: כותרת, a: הקטע }   (לא שאלה: בלי מספר ובלי נקודות)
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
    text: { ic: '📖', name: 'קטע לקריאה', head: '' }
  };
  const SEDER = ['choice', 'tf', 'fill', 'match', 'order', 'short', 'open'];   // סדר החלקים כשמחלקים לפי סוג
  const YES = 'נכון', NO = 'לא נכון', GAP = /_{2,}/;
  const uid = () => 'q' + Date.now().toString(36) + Math.floor(K.rnd() * 1e6).toString(36);

  function make(k, o) {
    const base = { choice: { q: '', a: '', w: ['', ''] }, tf: { q: '', a: YES }, fill: { q: '', a: '' }, match: { q: TYPES.match.head, pairs: [] }, order: { q: TYPES.order.head, items: [] },
      short: { q: '', a: '', n: 1 }, open: { q: '', a: '', n: 4 }, text: { q: '', a: '' } }[k];
    return Object.assign({ id: uid(), k }, base, o);
  }
  const real = q => q.k !== 'text';
  // מה חסר בשאלה (בשביל המורה). '' = הכל בסדר
  function lack(q) {
    if (q.k === 'text') return q.a.trim() ? '' : 'הקטע ריק';
    if (q.k === 'match') return q.pairs.length < 2 ? 'צריך לפחות שני זוגות' : '';
    if (q.k === 'order') return q.items.length < 2 ? 'צריך לפחות שתי שורות' : '';
    if (!q.q.trim()) return 'חסרה השאלה';
    if (q.k === 'choice') return !q.a.trim() ? 'לא סומנה התשובה הנכונה' : !q.w.some(x => x.trim()) ? 'צריך עוד תשובה' : '';
    if (q.k === 'fill' && !q.a.trim()) return 'חסרה התשובה';
    return '';
  }
  const shown = q => q.k === 'text' ? q.a.trim() || q.q.trim() : q.k === 'match' ? q.pairs.length : q.k === 'order' ? q.items.length : q.q.trim();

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
   * מחזיר [{ h: כותרת חלק או '', k, list: [שאלות] }]. קטע לקריאה מתחיל קבוצה חדשה, והשאלות שאחריו נשארות איתו.
   * v = מספר הנוסח (0 = כמו שהמורה סידר). מנוסח ב ואילך השאלות מתערבבות בתוך כל חלק. */
  function arrange(Q, group, v, heads) {
    const seg = [[]]; Q.filter(shown).forEach(q => { if (q.k === 'text') seg.push([q]); else seg[seg.length - 1].push(q); });
    const out = [], turn = (L, s) => v ? mix(L, s + v) : L;
    seg.forEach((S, i) => {
      const t = S.filter(q => q.k === 'text'), rest = S.filter(real);
      if (t.length) out.push({ h: '', k: 'text', list: t });
      if (!rest.length) return;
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
    const left = Math.max(0, total - reg.reduce((s, q) => s + (q.p == null ? 0 : q.p), 0)), W = q => /match|order|open/.test(q.k) ? 2 : 1, all = free.reduce((s, q) => s + W(q), 0);
    let used = 0; free.forEach(q => { P[q.id] = Math.floor(left * W(q) / all); used += P[q.id]; });
    free.slice().sort((a, b) => W(b) - W(a)).slice(0, left - used).forEach(q => { P[q.id]++; });
    return { P, sum: reg.reduce((s, q) => s + P[q.id], 0), bonus: L.filter(q => q.b).reduce((s, q) => s + P[q.id], 0), zero: reg.some(q => !P[q.id]) };
  }

  /* ---------- טקסט → שאלות ----------
   * מבין: שאלות ממוספרות עם תשובות א-ד (הנכונה עם *, או "תשובה: ב"), ש:/✓:/✗:, "שאלה = תשובה",
   * "נכון או לא נכון: ... = נכון", "השלמה: ... ___ ... = ...", "התאמה:" ואחריה מילה = פירוש, "סדר:" ואחריו שורות, "שאלה פתוחה:", "קטע לקריאה:" */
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
        else { x.a = x.a || o[0] || ''; x.k = /^(לא )?נכון\.?$/.test(x.a) ? 'tf' : GAP.test(x.q) ? 'fill' : 'short'; }
      }
      if (x.k === 'tf') x.a = /לא|שגוי/.test(x.a) ? NO : YES;
      const v = { q: x.q.trim(), m: x.m || undefined };
      ['a', 'w', 'pairs', 'items'].forEach(f => { if (x[f] != null) v[f] = x[f]; });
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
    lines.forEach(raw => {
      const l = raw.trim(); let m;
      if (mode === 'text') { if (!l) { if (q.a) end(); } else q.a = (q.a ? q.a + '\n' : '') + l; return; }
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
  function bank(id, lvl) {
    const r = (window.MAAGAR || { reshimot: {} }).reshimot[id]; if (!r) return null;
    const items = r.s.split('\n').map(l => /^([123])\s+(\S+)\s*=\s*(.+?)(?:\s*\[([^\[\]]+)\])?$/.exec(l.trim())).filter(m => m && +m[1] <= lvl).map(m => {
      const H = m[3].split('|').map(s => s.trim()); return { w: m[2], c: lvl === 3 && H[1] ? H[1] : H[0], m: m[4] || '' };
    });
    const z = ((window.MAAGAR.sdarim || {})[id] || '').split('\n').map(s => s.trim()).filter(Boolean);
    return { t: r.t, items, z };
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
    out.tf = take(want.tf || 0, x => !gap(x)).map((x, i) => { const yes = (i + (all.length % 2)) % 2 === 0; return make('tf', Object.assign({ q: x.c.replace(/[?？]$/, '?') + ' התשובה: ' + (yes ? x.w : others(x, 1)[0]), a: yes ? YES : NO }, src(x))); });
    out.short = take(want.short || 0).map(x => make('short', Object.assign({ q: ask(x.c), a: x.w }, src(x))));
    out.order = []; if (want.order && B.z.length > 3) { const n = Math.min(6, B.z.length); out.order.push(make('order', { items: Array.from({ length: n }, (_, i) => B.z[Math.round(i * (B.z.length - 1) / (n - 1))]) })); }
    return SEDER.flatMap(k => out[k] || []);
  }

  /* ---------- התשובה, כטקסט ---------- */
  function answer(q, v) {
    if (q.k === 'choice') { const o = options(q, v), i = o.indexOf(q.a.trim()); return i < 0 ? '' : LET[i] + '. ' + o[i]; }
    if (q.k === 'match') { const L = lefts(q, v), used = new Set(); return q.pairs.map((p, i) => { const j = L.findIndex((x, n) => x === p[1] && !used.has(n)); used.add(j); return (i + 1) + '-' + letter(j); }).join(', '); }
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
      if (q.k === 'tf') return [Object.assign({ q: q.q, a: q.a, o: [YES, NO] }, m)];
      return [Object.assign({ q: q.q, a: q.a }, m)];
    });
  }

  // → הצורה של בונה המשימות באזור התלמיד (assets/js/ezor-more.js, sharedToQ)
  function toTask(Q) {
    return Q.filter(q => real(q) && !lack(q)).map(q => q.k === 'match' ? { t: 'match', q: q.q, pairs: q.pairs } : q.k === 'order' ? { t: 'order', q: q.q, items: q.items } : q.k === 'open' ? { t: 'open', q: q.q, a: q.a }
      : q.k === 'choice' ? { q: q.q, a: q.a.trim(), w: q.w.map(x => x.trim()).filter(Boolean).slice(0, 3) } : q.k === 'tf' ? { q: 'נכון או לא נכון? ' + q.q, a: q.a, w: [q.a === YES ? NO : YES] } : q.a.trim() ? { q: q.q, a: q.a.trim(), w: [] } : { t: 'open', q: q.q, a: '' });
  }

  return { TYPES, SEDER, YES, NO, GAP, LET, uid, make, real, lack, shown, options, lefts, mixed, arrange, points, parse, bank, fromBank, answer, letter, cards, toTask };
})();
