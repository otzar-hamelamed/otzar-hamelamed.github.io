// יוצר חדרי בריחה: המלמד מדביק חומר, ומקבל חדר בריחה (אחד או כמה חדרים) שאפשר לנסות, לשמור, לשתף ולשמור באתר.
// הנגן הוא bricha.html, והעולמות המצוירים ב-bricha-olamot.js
(function () {
  'use strict';
  const LET = 'אבגד';

  /* ---------- קריאת החומר (כמו בבונה המשימות באזור התלמיד: assets/js/ezor-more.js) ---------- */
  // מבין: שאלות ממוספרות עם תשובות א-ד (נכונה מסומנת ב-*), ש:/✓:/✗:, "תשובה:", וטבלה מהגיליון/אקסל
  function parseQuestions(text) {
    const out = [];
    let stage = '', q = null;
    const push = () => { if (q && q.q) { if (q.ans.length === 1) q.ok = 0; delete q.done; out.push(q); } q = null; };
    const newQ = (t, weak, type) => {
      push();
      q = { q: t.replace(/\s*\*+\s*$/, '').trim(), ans: [], ok: -1, stage };
      if (weak) q.weak = 1;
      if (!type && /\(\s*פתוחה\s*\)\s*$/.test(q.q)) { type = 'open'; q.q = q.q.replace(/\s*\(\s*פתוחה\s*\)\s*$/, ''); }
      if (type) setType(q, type);
    };
    const opt = (t, isOk) => {
      if (!q) return;
      let v = t.trim();
      if (/^\*|\*$|\(נכונה?\)|[✓✔]/.test(v)) { isOk = true; v = v.replace(/^\*+|\*+$|\(נכונה?\)|[✓✔]/g, '').trim(); }
      if (q.type === 'open') { if (v && !q.model) q.model = v; return; }
      if (q.type === 'order') { if (v && q.items.length < 12) q.items.push(v); return; }
      if (!v || q.ans.length >= 4) return;
      if (isOk && q.ok < 0) q.ok = q.ans.length;
      q.ans.push(v);
    };
    const lines = String(text || '').replace(/\r/g, '').replace(/ /g, ' ').split('\n')
      .map(l => l.replace(/^(\s*(?:\d+|[א-ד]|[a-dA-D])\s*[.)])\t+/, '$1 '));
    if (lines.filter(l => l.includes('\t')).length >= 1 && lines.filter(l => l.trim()).every(l => l.includes('\t'))) {
      lines.forEach(l => {
        const c = l.split('\t').map(x => x.trim());
        if (!c[0] || /^שאלה$/.test(c[0])) return;
        const type = typeOf(c[6]);
        if (!c[1] && type !== 'open') return;
        const x = { q: c[0], ans: type ? [] : c.slice(1, 5).filter(Boolean), ok: 0, stage: c[5] || '' };
        if (type) { setType(x, type); if (type === 'open') x.model = c[1] || ''; else if (type === 'match') x.pairs = pairsIn(c[1]); else x.items = c[1].split(/\s*\|\s*/).filter(Boolean); }
        out.push(x);
      });
      return out;
    }
    const PAIR = /^(?:[-•*·]\s*|\d+\s*[.)]\s*|[א-ת]\s*[.)]\s*)?(.+?)\s*=\s*(.+)$/;
    lines.forEach(raw => {
      const l = raw.replace(/\t/g, ' ').trim();
      if (!l) { if (q && (q.type === 'order' && q.items.length || q.type === 'match' && q.pairs.length)) q.done = 1; return; }
      let m;
      if ((m = /^(?:שלב|חלק)\s*[:：-]\s*(.+)$/.exec(l)) || (m = /^#+\s*(.+)$/.exec(l))) { push(); stage = m[1].trim(); return; }
      if ((m = /^(?:שאלה פתוחה|פתוחה)\s*[:：-]\s*(.+)$/.exec(l))) return newQ(m[1], false, 'open');
      if ((m = /^(?:התאמה|התאם|התאימו)\s*[:：-]\s*(.*)$/.exec(l))) return newQ(m[1] || 'התאימו בין שני הטורים', false, 'match');
      if ((m = /^(?:סדר|סידור|סדרו)\s*[:：-]\s*(.*)$/.exec(l))) return newQ(m[1] || 'סדרו לפי הסדר הנכון', false, 'order');
      // בתוך תרגיל התאמה או סידור (עד שורה ריקה)
      if (q && !q.done && q.type === 'match') {
        if ((m = PAIR.exec(l))) { if (q.pairs.length < 12) q.pairs.push([m[1].trim(), m[2].trim()]); return; }
        if (q.pairs.length) q.done = 1;
      }
      if (q && !q.done && q.type === 'order' && !/^(?:ש|שאלה)\s*[:：]/.test(l)) {
        const v = l.replace(/^(?:[-•*·]\s*|\d+\s*[.)]\s*|[א-ת]\s*[.)]\s*)/, '').trim();
        if (v && q.items.length < 12) q.items.push(v);
        return;
      }
      // שאלה בלי תשובות, ואחריה "מילה = פירוש": תרגיל התאמה
      if (q && !q.type && !q.ans.length && !/[?？]\s*$/.test(l) && (m = PAIR.exec(l)) && !/[?？]/.test(m[2])) {
        setType(q, 'match'); delete q.weak; q.pairs.push([m[1].trim(), m[2].trim()]); return;
      }
      if ((m = /^(?:ש|שאלה)\s*[:：]\s*(.+)$/.exec(l))) return newQ(m[1]);
      if ((m = /^(?:✓|✔|נכון|נכונה|תשובה|תשובה נכונה)\s*[:：]\s*(.+)$/.exec(l))) return opt(m[1], true);
      if ((m = /^(?:✗|✘|x|X|לא נכון|שגוי|שגויה)\s*[:：]\s*(.+)$/.exec(l))) return opt(m[1], false);
      if ((m = /^\d+\s*[.)]\s*(.+)$/.exec(l))) return newQ(m[1]);
      if ((m = /^\*?\s*(?:[א-ד]|[a-dA-D])\s*[.)]\s*(.+)$/.exec(l)) || (m = /^[-•*·]\s*(.+)$/.exec(l))) return opt((/^\*/.test(l) ? '*' : '') + m[1]);
      if (/[?？]\s*\*?$/.test(l)) return newQ(l);
      if (q && q.type === 'open') { if (!q.model) q.q += ' ' + l; else newQ(l, true); return; }
      if (q && q.type) return newQ(l, true);
      if (q && /[?？]$/.test(q.q)) return opt(l);          // אחרי שאלה שלמה: תשובה
      if (q && !q.weak && !q.ans.length) q.q += ' ' + l;    // המשך של השאלה
      else newQ(l, true);
    });
    push();
    // שורות כמו כותרת הדף או "ענו על השאלות" אינן שאלות. הראשונה משמשת כשם המשימה
    let res = out;
    if (out.some(x => !x.weak)) {
      res = out.filter(x => !x.weak || x.ans.length || x.type);
      const t = out.find(x => x.weak && !x.ans.length && !x.type);
      if (t && out.indexOf(t) === 0) res.title = t.q;
    }
    res.forEach(x => delete x.weak);
    return res;
  }

  // סוגי שאלות: '' = בחירה או כתיבה קצרה, open = פתוחה (המורה בודק), match = התאמה, order = סידור
  function typeOf(s) {
    s = String(s || '').trim();
    return /^פתוח|^open$/i.test(s) ? 'open' : /^התאמ|^match$/i.test(s) ? 'match' : /^סדר|^order$/i.test(s) ? 'order' : '';
  }
  function setType(q, type) {
    q.type = type;
    if (type === 'match' && !q.pairs) q.pairs = [];
    if (type === 'order' && !q.items) q.items = [];
    if (type === 'open' && q.model == null) q.model = '';
  }
  const pairsIn = s => String(s || '').split(/\s*\|\s*/).map(x => { const k = x.indexOf('='); return k > 0 ? [x.slice(0, k).trim(), x.slice(k + 1).trim()] : null; }).filter(Boolean);

  // תשובה שכולה מודגשת, מסומנת בצבע או בקו תחתון = התשובה הנכונה
  const OPT_RE = /^\*?\s*(?:[א-ד]|[a-dA-D])\s*[.)]/;
  function markedShare(nodes, isMark) {
    let all = 0, on = 0;
    nodes.forEach(([t, m]) => { const n = t.replace(/\s+/g, '').length; all += n; if (m) on += n; });
    return all && on / all >= 0.9;
  }

  // הדבקה מוורד או מגוגל דוקס: רשימות ממוספרות וטבלאות הופכות לשורות
  function htmlLines(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const isMark = e => {
      const tag = e.tagName, st = (e.getAttribute('style') || '').toLowerCase();
      if ((tag === 'B' || tag === 'STRONG') && !/font-weight:\s*(normal|[1-4]00)/.test(st)) return true;
      if (tag === 'U' || tag === 'MARK') return true;
      return /font-weight:\s*(bold|[6-9]00)/.test(st) || /text-decoration[^;]*underline/.test(st) ||
        /background(-color)?:\s*(?!transparent|#fff\b|#ffffff|white|rgb\(255,\s*255,\s*255\)|initial|inherit|none)[#a-z]/.test(st);
    };
    const textOf = (el, skip) => {
      const parts = [];
      const w = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) {
        let p = n.parentElement, inSkip = false, m = false;
        for (; p && p !== el.parentElement; p = p.parentElement) { if (skip && (p.tagName === 'OL' || p.tagName === 'UL') && p !== el) inSkip = true; if (isMark(p)) m = true; }
        if (!inSkip) parts.push([n.nodeValue, m]);
      }
      return { text: parts.map(x => x[0]).join('').replace(/\s+/g, ' ').trim(), marked: markedShare(parts) };
    };
    const lines = [];
    const add = (pre, el, skip, isOpt) => {
      const r = textOf(el, skip);
      if (!r.text) return;
      const line = pre + r.text;
      lines.push(line + ((isOpt || OPT_RE.test(line)) && r.marked ? ' *' : ''));
    };
    const walk = (el, depth) => {
      for (const c of el.children) {
        const tag = c.tagName;
        if (tag === 'OL' || tag === 'UL') {
          let n = 0;
          for (const li of c.children) {
            if (li.tagName !== 'LI') continue;
            n++;
            const pre = depth === 0 ? (tag === 'OL' ? n + '. ' : '') : (n <= 4 ? LET[n - 1] + '. ' : '- ');
            add(pre, li, true, depth > 0);
            walk({ children: [...li.querySelectorAll('ol,ul')].filter(x => x.parentElement.closest('li') === li) }, depth + 1);
          }
        } else if (tag === 'TR') {
          const cells = [...c.children].map(td => td.textContent.replace(/\s+/g, ' ').trim());
          if (cells.some(Boolean)) lines.push(cells.join('\t'));
        } else if (/^(P|H[1-6]|DIV|LI|BLOCKQUOTE)$/.test(tag) && !c.querySelector('p,div,ol,ul,h1,h2,h3,h4,table')) {
          add('', c, false, false);
        } else if (!/^(STYLE|SCRIPT|META|TITLE)$/.test(tag)) walk(c, depth);
      }
    };
    walk(doc.body, 0);
    return lines.join('\n');
  }

  /* ---------- כללי ---------- */
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const meta = n => { const m = document.querySelector(`meta[name="${n}"]`); const v = m ? m.content.trim() : ''; return /^https:\/\//.test(v) ? v : ''; };
  const API = meta('otzar-api'), TOFES = meta('otzar-tofes');
  const NOSIM = ['אנגלית', 'בדיקת קריאה וכתיבה', 'גמרא', 'הלכה', 'חגים', 'חומש', 'חסידות', 'כישורי חיים', 'מבצעים', 'מדעים', 'מולדת', 'מחר', 'מלאכות שבת', 'משנה', 'סוף שנה', 'עברית', 'עיצוב כיתה אהבת ישראל', 'פרשת שבוע', 'פתיחת שנה', 'תפילה'];
  const KITOT = 'אבגדהוזח'.split('');
  // MAXP = חידות בכל משחק, MAXB = חידות במאגר של חדר (בכל משחק נבחרות חלק מהן באקראי)
  const LS = 'otzar_bricha_v1', DRAFT = 'otzar_bricha_draft', MAXP = 6, MAXB = 12, MAXR = 6;
  const W = Olamot.list;
  const ICON = { mc: '🔘', short: '✏️', match: '🔗', order: '🔢', scramble: '🔤', tf: '✔️', cloze: '✍️' };
  const TYPE = { mc: 'בחירה', short: 'תשובה קצרה', match: 'התאמה', order: 'סידור', scramble: 'מילה מבולבלת', tf: 'נכון או לא', cloze: 'השלמה' };
  const isTF = p => p.t === 'mc' && p.ans.length === 2 && p.ans[0] === 'נכון' && p.ans[1] === 'לא נכון';
  const tOf = p => isTF(p) ? 'tf' : p.t === 'short' && /_{3,}|\.{4,}/.test(p.q) ? 'cloze' : p.t;
  // מנעולים לדלת
  const LOCKS = [['digits', '🔢 ספרות'], ['letters', '🔤 אותיות'], ['colors', '🎨 צבעים'], ['arrows', '🧭 חיצים']];
  const FINALS = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  const lettersOf = s => Array.from(String(s || '').replace(/[֑-ׇ]/g, '')).map(c => FINALS[c] || c).filter(c => /[א-ת]/.test(c));
  function lockOf(v) { v = String(v || ''); return /אות/.test(v) ? 'letters' : /צבע/.test(v) ? 'colors' : /חץ|חצים|חיצים|כיוון/.test(v) ? 'arrows' : 'digits'; }
  const yes = v => /^(כן|נכון|יש)/.test(String(v || '').replace(/["'*]/g, '').trim());

  const AI_PROMPT = `אני מלמד ובונה חדר בריחה לתלמידים שלי. הפוך את החומר שלי לחידות, בפורמט הבא בדיוק, בלי שום טקסט נוסף לפני או אחרי.

שלב: שם החדר
(כל "שלב" הוא חדר נפרד בחדר הבריחה. עד 6 חידות בכל חדר. אם החומר קצר, אפשר חדר אחד בלי "שלב".)

חידה עם תשובות לבחירה:
ש: השאלה
✓: התשובה הנכונה
✗: תשובה שגויה
✗: תשובה שגויה
✗: תשובה שגויה

חידה שהתלמיד כותב בה תשובה קצרה (מילה או שתיים):
ש: השאלה
✓: התשובה
(אם יש כמה ניסוחים נכונים, מפרידים בקו נטוי: ✓: שבעה / 7)

חידת התאמה:
התאמה: ההוראה
מילה = פירוש
מילה = פירוש
מילה = פירוש

חידת סידור:
סדר: ההוראה
השורה הראשונה
השורה השנייה
השורה השלישית
(כותבים בסדר הנכון. אצל התלמיד השורות יתערבבו.)

מילה מבולבלת (התלמיד מסדר את האותיות של המילה):
אותיות: רמז קצר למילה
✓: המילה

נכון או לא נכון:
נכון או לא: משפט
✓: נכון (או: ✓: לא נכון)

השלמה (קו תחתון ___ במקום המילה החסרה):
השלמה: משפט עם ___ במקום המילה
✓: המילה החסרה

כללים:
- השתמש רק במה שכתוב בחומר שלי. אל תוסיף מידע, מקורות או ציטוטים משלך.
- שאלות קצרות וברורות, שמתאימות לגיל התלמידים.
- גוון בין סוגי החידות.
- בלי שאלות פתוחות: לכל חידה צריכה להיות תשובה אחת שאפשר לבדוק.
- שורה ריקה בין חידה לחידה.

החומר שלי:
`;
  const EXAMPLE = document.querySelector('.help pre').textContent;
  const WORLD_NAMES = W.map(w => w.name).join(' / ');
  const KIND_LIST = Olamot.KINDS.map(k => Olamot.KIND_NAMES[k]).join(' / ');

  // הנחיה לחדר שלם: סיפור, חדרים, עולמות, חפצים, מוזיקה ומסך סיום
  function fullPrompt() {
    const kita = S.kitot.length ? ` בכיתה ${S.kitot.map(k => k + "'").join(', ')}` : '';
    const nose = S.nose ? ` בנושא ${S.nose}` : '';
    return `אני מלמד בתלמוד תורה. בנה לי חדר בריחה שלם, מקצועי ומושקע, לתלמידים שלי${kita}${nose}, מתוך החומר שמופיע בסוף.
כתוב את כל החדר בפורמט הבא בדיוק, בלי שום טקסט לפני או אחרי, ובלי סימני עיצוב (בלי כוכביות ובלי #).

שם החדר: שם קצר ומסקרן
סיפור: סיפור פתיחה מרתק של 3 עד 5 משפטים, בשורה אחת. התלמידים הם הגיבורים, ויש להם משימה ברורה ודחופה.
מוזיקה: אחת מאלה: שקטה / מסתורית / שמחה / מתח
זמן: מספר הדקות לכל החדר (בין 10 ל-40)
תצוגה: תלת מימד
קושי: חיפוש
סיום: 2 עד 3 משפטים חגיגיים בשורה אחת, שסוגרים את הסיפור

חדר: שם החדר הראשון
עולם: אחד מאלה בדיוק: ${WORLD_NAMES}
כניסה: משפט אחד שממשיך את הסיפור כשנכנסים לחדר
חפץ אחרי חפץ: כן או לא (כן = כל חידה שנפתרת מגלה את החפץ הבא)
מנעול: אחד מאלה: ספרות / אותיות / צבעים / חיצים
מילת קוד: (רק במנעול אותיות) מילה מהחומר, עם אות אחת לכל חידה בחדר. למשל בחדר עם 4 חידות: שלום
מפתח: כן או לא (כן = החפץ האחרון בחדר נעול, והתלמידים צריכים למצוא בשבילו מפתח)

חפץ: אחד מאלה בדיוק: ${KIND_LIST}
רמז למקום: חידה קצרה שמובילה אל החפץ הזה, בלי לכתוב את השם שלו (למשל לנר: "חפשו את מה שמאיר כשחושך")
ש: שאלה עם תשובות לבחירה
✓: התשובה הנכונה
✗: תשובה שגויה
✗: תשובה שגויה
✗: תשובה שגויה

חפץ: ...
ש: שאלה שעונים עליה במילה או שתיים
✓: התשובה (כמה ניסוחים נכונים מפרידים בקו נטוי, למשל: שבעה / 7)

חפץ: ...
התאמה: ההוראה
מילה = פירוש
מילה = פירוש
מילה = פירוש

חפץ: ...
סדר: ההוראה
השורה הראשונה
השורה השנייה
השורה השלישית

חפץ: ...
אותיות: רמז קצר למילה (התלמיד מסדר את האותיות שלה)
✓: המילה

חפץ: ...
נכון או לא: משפט מתוך החומר (נכון, או משפט ששינו בו פרט אחד)
✓: נכון (או: ✓: לא נכון)

חפץ: ...
השלמה: משפט מתוך החומר עם ___ במקום מילה חשובה
✓: המילה החסרה

חדר: שם החדר השני
עולם: ...
(וכך הלאה)

כללים:
- 2 עד 4 חדרים, לפי אורך החומר. בכל חדר 3 עד 6 חידות. כל חדר בעולם אחר שמתאים לסיפור.
- החידות רק מתוך החומר שלי. אל תוסיף מידע, מקורות או ציטוטים שלא כתובים בו.
- גוון בין סוגי החידות (בחירה, תשובה קצרה, התאמה, סידור, מילה מבולבלת, נכון או לא, השלמה). בהתאמה 3 עד 6 זוגות, ובסידור 3 עד 6 שורות בסדר הנכון.
- גוון גם בין המנעולים: בכל חדר מנעול אחר. במנעול אותיות, מילת הקוד קשורה לחומר, ומספר האותיות שלה שווה בדיוק למספר החידות בחדר.
- בחדר אחד או שניים כתוב "מפתח: כן".
- בחר לכל חידה חפץ שמתאים לה ולסיפור, ואל תחזור על אותו חפץ באותו חדר.
- לכל חידה כתוב "חפץ:" ו"רמז למקום:" לפני השאלה. הרמז מתאר את החפץ בדרך מעניינת שקשורה לסיפור, כדי שהתלמידים יצטרכו לחשוב על איזה חפץ ללחוץ.
- החדר הראשון קל, וכל חדר קצת יותר מאתגר מהקודם.
- שפה ברורה, נקייה ומכובדת, שמתאימה לגיל התלמידים.
- בלי שאלות פתוחות: לכל חידה תשובה אחת שאפשר לבדוק.
- שורה ריקה בין חידה לחידה.

החומר שלי:
`;
  }

  /* ---------- "חדר שלם": שורות כמו "שם החדר:", "סיפור:", "חדר:", "עולם:", "חפץ:" ---------- */
  const clean = s => String(s || '').replace(/[֑-ׇ]/g, '').replace(/["'״׳*#]/g, '').replace(/\s+/g, ' ').trim();
  const KIND_BY = (() => {
    const m = {};
    Object.keys(Olamot.KIND_NAMES).forEach(k => { m[clean(Olamot.KIND_NAMES[k])] = k; });
    Object.assign(m, { 'ספר': 'sefer', 'לוחות': 'luach', 'לוח': 'luach', 'לוח אבן': 'luach', 'קופסה': 'kufsa', 'ארגז': 'teiva', 'תיבת אוצר': 'teiva', 'שעון': 'shaon', 'פך שמן': 'pach', 'כד שמן': 'kad', 'נר שמן': 'ner', 'מנורה': 'ner', 'סלסלה': 'sal', 'מגילה': 'megila', 'מפה': 'mapa' });
    return m;
  })();
  const KIND_KEYS = Object.keys(KIND_BY).sort((a, b) => b.length - a.length);
  function kindOfName(v) {
    v = clean(v); if (KIND_BY[v]) return KIND_BY[v];
    const k = KIND_KEYS.find(n => v.includes(n)); return k ? KIND_BY[k] : '';
  }
  const WORLD_BY = [['אוהל', 'ohel'], ['מדבר', 'ohel'], ['לשכ', 'lishka'], ['אבן', 'lishka'], ['ספרי', 'sifriya'], ['מער', 'meara'], ['תיב', 'teiva'], ['מדרש', 'beitmidrash']];
  function worldOfName(v) { v = clean(v); const w = W.find(x => x.id === v || clean(x.name) === v); if (w) return w.id; const m = WORLD_BY.find(x => v.includes(x[0])); return m ? m[1] : ''; }
  function musicOf(v) {
    v = clean(v);
    if (/^(בלי|אין|ללא|לא)/.test(v)) return '';
    if (/שקט|רגוע/.test(v)) return 'shaket';
    if (/מסתור|מסתרי|סוד/.test(v)) return 'mistori';
    if (/שמח|עליז/.test(v)) return 'sameach';
    if (/מתח|דרמ/.test(v)) return 'metach';
    return 'shaket';
  }
  const QSTART = /^(\s*(?:(?:ש|שאלה|התאמה|התאם|התאימו|סדר|סידור|סדרו|שאלה פתוחה|פתוחה)\s*[:：-]|\d+\s*[.)]))\s*/;
  function headers(text) {
    const H = {}, R = {}, out = [], marks = [];
    let stage = '', pend = '', pendW = '', seenQ = false;
    String(text || '').replace(/\r/g, '').split('\n').forEach(raw => {
      const l = raw.replace(/\*\*/g, '').trim();
      const kv = /^([^:：✓✔✗✘]{1,16}?)\s*[:：]\s*(.*)$/.exec(l);
      if (kv) {
        const k = clean(kv[1]), v = kv[2].trim();
        const room = () => (R[stage] = R[stage] || {});
        if (k === 'שם החדר' && !stage || k === 'כותרת' || k === 'שם' && !stage && !seenQ) { H.title = v; return; }
        if (/^(סיפור|סיפור הפתיחה|פתיחה)$/.test(k)) { H.story = v; return; }
        if (/^(מוזיקה|מוסיקה|מנגינה)$/.test(k)) { H.music = musicOf(v); return; }
        if (/^(זמן|זמן בדקות|דקות)$/.test(k)) { const n = parseInt(v.replace(/[^\d]/g, ''), 10); if (n >= 0) H.minutes = Math.min(120, n); return; }
        if (/^(סיום|מסך סיום|מסך הסיום)$/.test(k)) { H.end = v; return; }
        if (k === 'תצוגה') { H.view = /תלת|3/.test(v) ? '3d' : '2d'; return; }
        if (/^(קושי|רמת קושי|מצב)$/.test(k)) { H.mode = /חיפוש|קשה|חפש/.test(v) ? 'hunt' : 'easy'; return; }
        if (/^(רמז למקום|רמז למקום החידה|איפה)$/.test(k)) { pendW = v; return; }
        if (/^(חדר|שלב|חלק)$/.test(k) && v) { stage = v; out.push('שלב: ' + v); return; }
        if (/^(עולם|מקום)$/.test(k)) { const w = worldOfName(v); if (w) room().world = w; return; }
        if (/^(כניסה|משפט כניסה)$/.test(k)) { room().text = v; return; }
        if (k === 'חפץ אחרי חפץ') { room().seq = /^(כן|נכון)/.test(clean(v)); return; }
        if (k === 'חפץ') { pend = kindOfName(v); return; }
        if (/^(מנעול|סוג המנעול|סוג מנעול)$/.test(k)) { room().lock = lockOf(v); return; }
        if (/^(מילת קוד|מילת הקוד|מילה סודית)$/.test(k)) { room().word = v; return; }
        if (/^(מפתח|חפץ נעול)$/.test(k)) { room().key = yes(v); return; }
        if (/^(חידות בכל משחק|מאגר)$/.test(k)) { const n = parseInt(v.replace(/[^\d]/g, ''), 10); room().pick = n >= 1 && n <= MAXP ? n : 0; return; }
        if (/^(צלילי רקע|צלילים)$/.test(k)) { H.ambient = !/^(לא|בלי|אין)/.test(clean(v)); return; }
        // סוגי חידות נוספים: מילה מבולבלת, נכון או לא, השלמה
        const TQ = /^(אותיות|מילה מבולבלת|ערבוב אותיות)$/.test(k) ? 'scramble' : /^(נכון או לא|נכון או לא נכון)$/.test(k) ? 'tf' : /^(השלמה|השלם|השלימו|השלמת משפט)$/.test(k) ? 'cloze' : '';
        if (TQ) {
          seenQ = true; marks.push({ kind: pend, where: pendW, t: TQ }); pend = pendW = '';
          out.push(`ש: ⟦${marks.length - 1}⟧ ${v || (TQ === 'scramble' ? 'סדרו את האותיות למילה הנכונה' : '')}`); return;
        }
      }
      if (QSTART.test(l)) {
        seenQ = true;
        if (pend || pendW) { marks.push({ kind: pend, where: pendW }); out.push(l.replace(QSTART, `$1 ⟦${marks.length - 1}⟧ `)); pend = pendW = ''; return; }
      }
      out.push(raw);
    });
    return { body: out.join('\n'), H, R, marks };
  }
  // שורות הכותרת משנות את הטופס רק כשהן עצמן השתנו, כדי לא לדרוס מה שהמלמד כתב בטופס
  function applyHeaders(H) {
    const old = S.hdr || {}; let ch = false;
    Object.keys(H).forEach(k => { if (H[k] !== old[k]) { S[k] = H[k]; ch = true; } });
    S.hdr = H;
    if (ch) fillFields();
  }
  function applyRooms(R) {
    S.rooms.forEach(r => { const x = R[r.name]; if (x) Object.assign(r, x); });
  }

  let S = blank(), P = [], skipped = [];

  function blank() {
    return { id: 'r' + Date.now(), title: '', nose: '', kitot: [], story: '', minutes: 0, music: '', view: '2d', mode: 'hunt', end: '', ambient: true, hdr: {}, rhdr: '{}', text: '', rooms: [{ name: '', world: W[0].id, text: '' }], assign: [], site: null };
  }

  function toast(t, ms) { const e = $('toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => e.style.display = 'none', ms || 3000); }
  function say(id, html, cls) { const e = $(id); e.className = 'msg' + (cls ? ' ' + cls : ''); e.innerHTML = html; }

  async function copy(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {
      const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (x) {} a.remove(); return ok;
    }
  }

  /* ---------- מהחומר לחידות ---------- */
  function conv(q) {
    const s = String(q.q || '').replace(/⟦\w+⟧\s*/g, '').trim();
    if (q.type === 'open') return { why: 'שאלה פתוחה: אין דרך לבדוק אותה בחדר' };
    if (q.type === 'match') { const pairs = (q.pairs || []).filter(x => x[0] && x[1]).slice(0, 8); return pairs.length >= 2 ? { p: { t: 'match', q: s, pairs } } : { why: 'בהתאמה צריך לפחות 2 זוגות' }; }
    if (q.type === 'order') { const items = (q.items || []).filter(Boolean).slice(0, 10); return items.length >= 2 ? { p: { t: 'order', q: s, items } } : { why: 'בסידור צריך לפחות 2 שורות' }; }
    const ans = (q.ans || []).map(a => String(a).trim());
    if (!s) return { why: 'אין שאלה' };
    if (!ans.length) return { why: 'אין תשובה. כתבו את התשובה בשורה "✓:"' };
    if (ans.length === 1) return { p: { t: 'short', q: s, ans } };
    if (q.ok < 0) return { why: 'לא סומנה התשובה הנכונה (כוכבית * או ✓:)' };
    return { p: { t: 'mc', q: s, ans, ok: q.ok } };
  }

  // "נכון או לא" = בחירה בין נכון ללא נכון. "אותיות" = מילה מבולבלת
  function retype(c, t) {
    const p = c.p;
    if (t === 'tf' && (p.t === 'short' || p.t === 'mc')) {
      const a = p.t === 'mc' ? p.ans[p.ok] : String(p.ans[0]).split('/')[0];
      c.p = { t: 'mc', q: p.q, ans: ['נכון', 'לא נכון'], ok: /^(לא|שקר|שגוי|false)/.test(clean(a)) ? 1 : 0 };
    } else if (t === 'scramble' && p.t === 'short') {
      const w = String(p.ans[0]).split('/')[0].replace(/[֑-ׇ]/g, '').trim(), n = lettersOf(w).length;
      if (n < 2 || n > 14 || !/^[א-ת ]+$/.test(w)) { c.p = null; c.why = 'במילה מבולבלת צריך מילה בעברית, של 2 עד 14 אותיות'; return; }
      c.p = { t: 'scramble', q: p.q, ans: [w] };
    }
  }

  function reparse(auto) {
    const h = headers(S.text);
    applyHeaders(h.H);
    P = []; skipped = [];
    parseQuestions(h.body).forEach(q => {
      const mk = h.marks[+((/⟦(\d+)⟧/.exec(q.q) || [])[1])] || {}, kind = mk.kind || '', c = conv(q);
      if (c.p && mk.t) retype(c, mk.t);
      if (c.p) P.push({ p: c.p, stage: q.stage || '', kind: Olamot.KINDS.includes(kind) ? kind : '', where: mk.where || '' });
      else skipped.push({ q: String(q.q || '').replace(/⟦\w+⟧\s*/g, ''), why: c.why });
    });
    const rebuild = auto || S.assign.length !== P.length;
    if (rebuild) autoRooms();
    const rj = JSON.stringify(h.R);
    if (rebuild || rj !== S.rhdr) applyRooms(h.R);
    S.rhdr = rj;
    if (!Array.isArray(S.meta) || S.meta.length !== P.length) resetMeta();
  }
  // לכל חידה: o = הסדר בחדר, kind = איזה חפץ, x/y = מקום שהמלמד גרר (אחרת המקום הרגיל)
  function resetMeta() { S.meta = P.map((x, i) => ({ o: i })); }
  const inRoom = k => P.map((x, i) => i).filter(i => S.assign[i] === k).sort((a, b) => S.meta[a].o - S.meta[b].o);

  function newRoom(k, name) { return { name: name || '', world: W[k % W.length].id, text: '' }; }

  // "שלב:" בחומר = חדר. בלי שלבים: מחלקים את החידות שווה בשווה
  function autoRooms() {
    const stages = [];
    P.forEach(x => { if (x.stage && !stages.includes(x.stage)) stages.push(x.stage); });
    if (stages.length) {
      const old = S.rooms;
      S.rooms = stages.slice(0, MAXR).map((st, k) => Object.assign(newRoom(k), old[k] ? { world: old[k].world, text: old[k].text } : {}, { name: st }));
      S.assign = P.map(x => Math.min(Math.max(0, stages.indexOf(x.stage)), S.rooms.length - 1));
      resetMeta();
    } else spread(Math.max(S.rooms.length, Math.ceil(P.length / MAXP)));
  }
  function spread(n) {
    n = Math.max(1, Math.min(MAXR, n));
    while (S.rooms.length < n) S.rooms.push(newRoom(S.rooms.length));
    S.rooms.length = n;
    const per = Math.ceil(P.length / n) || 1;
    S.assign = P.map((x, i) => Math.min(n - 1, Math.floor(i / per)));
    resetMeta();
    S.rooms.forEach(r => { delete r.door; });
  }

  // הנתונים שהנגן (bricha.html) מקבל
  function data() {
    return {
      v: 1, title: S.title.trim() || 'חדר בריחה', nose: S.nose, kitot: S.kitot, story: S.story.trim(), minutes: Math.max(0, Math.min(120, +S.minutes || 0)), music: musicVal(S.music), view: S.view === '3d' ? '3d' : '2d', mode: S.mode === 'easy' ? 'easy' : 'hunt', end: String(S.end || '').trim(), ambient: S.ambient === false ? false : undefined,
      rooms: S.rooms.map((r, k) => {
        const list = inRoom(k).slice(0, MAXB), pick = pickOf(r, list.length), lock = LOCKS.some(x => x[0] === r.lock) && r.lock !== 'digits' ? r.lock : undefined;
        return { name: r.name.trim() || Olamot.byId(r.world).name, world: r.world, text: r.text.trim(), seq: !!r.seq, door: r.door || undefined, lock, word: lock === 'letters' && String(r.word || '').trim() ? String(r.word).trim() : undefined, key: r.key && pick >= 2 ? true : undefined, pick: pick < list.length ? pick : undefined, puzzles: list.map(puzzleOut) };
      }).filter(r => r.puzzles.length)
    };
  }
  // כמה חידות בכל משחק: מה שהמלמד בחר, ועד 6
  const pickOf = (r, n) => Math.min(n, MAXP, r.pick >= 1 ? r.pick : MAXP);

  // מוזיקה: '' = בלי. בחדרים ישנים היה true/false
  const musicVal = v => v === true ? 'shaket' : ['shaket', 'mistori', 'sameach', 'metach'].includes(v) ? v : '';
  function puzzleOut(i) {
    const m = S.meta[i], p = Object.assign({}, P[i].p);
    if (m.kind || P[i].kind) p.kind = m.kind || P[i].kind;
    const wh = String(m.where || P[i].where || '').trim(); if (wh) p.where = wh;
    if (m.x != null) { p.x = Math.round(m.x); p.y = Math.round(m.y); }
    return p;
  }

  // מהנתונים חזרה לטקסט (כשפותחים קובץ או קישור)
  function serialize(d) {
    const multi = d.rooms.length > 1, out = [];
    d.rooms.forEach((r, k) => {
      if (multi) out.push('שלב: ' + (r.name || 'חדר ' + (k + 1)));
      (r.puzzles || []).forEach(p => {
        if (isTF(p)) out.push('נכון או לא: ' + p.q, '✓: ' + p.ans[p.ok]);
        else if (p.t === 'mc') out.push('ש: ' + p.q, ...p.ans.map((a, j) => (j === p.ok ? '✓: ' : '✗: ') + a));
        else if (p.t === 'scramble') out.push('אותיות: ' + (p.q || ''), '✓: ' + p.ans[0]);
        else if (p.t === 'short') out.push('ש: ' + p.q, '✓: ' + p.ans[0]);
        else if (p.t === 'match') out.push('התאמה: ' + (p.q || ''), ...p.pairs.map(x => x[0] + ' = ' + x[1]));
        else if (p.t === 'order') out.push('סדר: ' + (p.q || ''), ...p.items);
        out.push('');
      });
    });
    return out.join('\n').trim();
  }

  const okXY = a => Array.isArray(a) && typeof a[0] === 'number' && typeof a[1] === 'number' && isFinite(a[0]) && isFinite(a[1]);
  function loadData(d, extra) {
    if (!d || !Array.isArray(d.rooms)) throw new Error('זה לא קובץ של חדר בריחה');
    S = blank();
    Object.assign(S, { title: String(d.title || ''), nose: NOSIM.includes(d.nose) ? d.nose : '', kitot: Array.isArray(d.kitot) ? d.kitot.filter(k => KITOT.includes(k)) : [], story: String(d.story || ''), minutes: +d.minutes || 0, music: musicVal(d.music), view: d.view === '3d' ? '3d' : '2d', mode: d.mode === 'hunt' ? 'hunt' : 'easy', end: String(d.end || ''), ambient: d.ambient !== false });
    const rooms = d.rooms.filter(r => r && Array.isArray(r.puzzles) && r.puzzles.length).slice(0, MAXR).map(r => Object.assign({}, r, { puzzles: r.puzzles.slice(0, MAXB) }));
    S.text = serialize({ rooms });
    S.rooms = rooms.length ? rooms.map((r, k) => Object.assign({ name: String(r.name || ''), world: Olamot.byId(r.world).id, text: String(r.text || ''), seq: !!r.seq, lock: lockOf(r.lock === 'letters' ? 'אות' : r.lock === 'colors' ? 'צבע' : r.lock === 'arrows' ? 'חץ' : ''), word: String(r.word || ''), key: !!r.key, pick: +r.pick || 0 }, okXY(r.door) ? { door: r.door.slice(0, 2) } : {})) : [newRoom(0)];
    S.meta = [];
    rooms.forEach((r, k) => r.puzzles.forEach(p => { S.assign.push(k); S.meta.push(Object.assign({ o: S.meta.length }, Olamot.KINDS.includes(p.kind) ? { kind: p.kind } : {}, p.where ? { where: String(p.where) } : {}, okXY([p.x, p.y]) ? { x: p.x, y: p.y } : {})); }));
    Object.assign(S, extra || {});
    reparse(false);
    fill(); render(); draft();
  }

  /* ---------- טופס ---------- */
  function fillFields() {
    S.music = musicVal(S.music);
    $('f-title').value = S.title; $('f-nose').value = S.nose; $('f-story').value = S.story;
    $('f-min').value = S.minutes || 0; $('f-music').value = S.music; $('f-end').value = S.end || '';
    $('f-view').querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === (S.view === '3d' ? '3d' : '2d')));
    $('f-mode').querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === (S.mode === 'easy' ? 'easy' : 'hunt')));
    $('f-amb').checked = S.ambient !== false;
    kitot();
  }
  function fill() { fillFields(); $('material').value = S.text; }
  function kitot() {
    $('f-kitot').innerHTML = KITOT.map(k => `<button type="button" class="chip${S.kitot.includes(k) ? ' on' : ''}" data-k="${k}">${k}'</button>`).join('');
  }

  const thumbs = {};
  const thumb = w => thumbs[w.id] || (thumbs[w.id] = w.bg() + Olamot.door(w.door, w.doorAt[0], w.doorAt[1]));

  function render() {
    $('roomsN').textContent = S.rooms.length;
    $('roomsMinus').disabled = S.rooms.length <= 1; $('roomsPlus').disabled = S.rooms.length >= MAXR;
    const n = P.length;
    say('parseMsg', S.text.trim() ? (n ? `✓ נמצאו ${n} חידות` + (skipped.length ? `, ו-${skipped.length} שלא ייכנסו (פירוט למטה)` : '') : 'לא נמצאו חידות. בדקו את הפורמט בהסבר למעלה.') : '', n ? 'ok' : 'bad');
    renderWarn();
    $('rooms').innerHTML = S.rooms.map((r, k) => {
      const w = Olamot.byId(r.world), mine = inRoom(k), len = Math.min(mine.length, MAXB), per = pickOf(r, len), bank = per < len;
      const pickOpts = `<option value="">${len > MAXP ? `${MAXP} מתוך ${len}, באקראי` : `כל ה-${len}`}</option>` + [2, 3, 4, 5, 6].filter(v => v < Math.min(len, MAXP + 1) && v !== (len > MAXP ? MAXP : len)).map(v => `<option value="${v}"${r.pick === v ? ' selected' : ''}>${v} מתוך ${len}, באקראי</option>`).join('');
      return `<div class="room" data-k="${k}">
        <div class="room-top"><svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${thumb(w)}</svg>
          <div class="f"><h3>חדר ${k + 1} <span class="cnt${mine.length > MAXB ? ' full' : ''}">· ${mine.length} חידות${mine.length > MAXB ? ' (יותר מ-12)' : bank ? ` · 🎲 בכל משחק ${per}` : ''}</span></h3>
            <div><input type="text" data-f="name" value="${esc(r.name)}" placeholder="שם החדר (${esc(w.name)})" maxlength="50" aria-label="שם החדר">
            <select data-f="world" aria-label="איך החדר נראה">${W.map(o => `<option value="${o.id}"${o.id === r.world ? ' selected' : ''}>${o.icon} ${esc(o.name)}</option>`).join('')}</select></div>
            <input type="text" data-f="text" value="${esc(r.text)}" placeholder="משפט שמופיע כשנכנסים לחדר (לא חובה)" maxlength="200" aria-label="משפט כניסה">
            <div class="room-opts">
              <label>🔐 מנעול בדלת: <select data-f="lock">${LOCKS.map(x => `<option value="${x[0]}"${(r.lock || 'digits') === x[0] ? ' selected' : ''}>${x[1]}</option>`).join('')}</select></label>
              ${r.lock === 'letters' ? `<input type="text" data-f="word" value="${esc(r.word || '')}" maxlength="14" placeholder="מילת קוד: ${per} אותיות (לא חובה)" aria-label="מילת קוד">` : ''}
              <label class="check"><input type="checkbox" data-f="key"${r.key ? ' checked' : ''}${per < 2 ? ' disabled' : ''}> 🗝️ חפץ נעול ומפתח</label>
              ${len > 2 ? `<label>🎲 חידות בכל משחק: <select data-f="pick">${pickOpts}</select></label>` : ''}
            </div>
            <div class="room-act"><button type="button" class="btn small" data-ed="${k}"${mine.length ? '' : ' disabled'}>🎨 עריכת החדר: להזיז חפצים ולסדר</button>${r.seq ? '<span class="tag">✨ חפץ אחרי חפץ</span>' : ''}${r.key && per >= 2 ? '<span class="tag">🗝️ מפתח</span>' : ''}${bank ? '<span class="tag">🎲 מאגר</span>' : ''}</div>
          </div></div>
        ${mine.length ? mine.map((i, j) => pzRow(i, k, j, mine.length)).join('') : `<div class="empty">${n ? 'אין חידות בחדר הזה. אפשר להעביר לכאן חידה מחדר אחר.' : 'החידות יופיעו כאן אחרי שתדביקו חומר.'}</div>`}
      </div>`;
    }).join('');
  }
  function renderWarn() {
    const n = P.length, warns = skipped.map(x => `<li>"${esc(String(x.q).slice(0, 60))}": ${esc(x.why)}</li>`);
    S.rooms.forEach((r, k) => {
      const c = S.assign.filter(a => a === k).length, per = pickOf(r, Math.min(c, MAXB));
      if (c > MAXB) warns.push(`<li>בחדר ${k + 1} יש ${c} חידות. במאגר של חדר נכנסות עד 12: העבירו חידות לחדר אחר או הוסיפו חדר.</li>`);
      if (!c && n) warns.push(`<li>חדר ${k + 1} ריק, ולכן לא יופיע.</li>`);
      const wl = lettersOf(r.word).length;
      if (c && r.lock === 'letters' && wl && wl !== per) warns.push(`<li>בחדר ${k + 1} מילת הקוד "${esc(r.word)}" צריכה להיות בת ${per} אותיות, כמו מספר החידות בכל משחק. אחרת האותיות בקוד יהיו אקראיות.</li>`);
    });
    $('warn').innerHTML = warns.length ? `<div class="warn"><b>⚠️ שימו לב:</b><ul>${warns.join('')}</ul></div>` : '';
  }
  function pzRow(i, k, j, n) {
    const p = P[i].p, t = tOf(p);
    const a = t === 'tf' ? '✓ ' + p.ans[p.ok] : p.t === 'mc' ? '✓ ' + p.ans[p.ok] + ' · ' + (p.ans.length - 1) + ' שגויות' : p.t === 'short' || p.t === 'scramble' ? '✓ ' + p.ans[0] : p.t === 'match' ? p.pairs.length + ' זוגות' : p.items.length + ' שורות';
    const moveTo = S.rooms.length > 1 ? `<select data-i="${i}" aria-label="להעביר לחדר">${S.rooms.map((r, j) => `<option value="${j}"${j === k ? ' selected' : ''}>חדר ${j + 1}</option>`).join('')}</select>` : '';
    const up = `<span class="ud"><button type="button" data-up="${i}" aria-label="למעלה"${j ? '' : ' disabled'}>▲</button><button type="button" data-down="${i}" aria-label="למטה"${j < n - 1 ? '' : ' disabled'}>▼</button></span>`;
    return `<div class="pz">${up}<span class="ic" title="${TYPE[t]}">${ICON[t]}</span><div><div class="q">${j + 1}. ${esc(p.q || TYPE[t])}</div><div class="a">${TYPE[t]} · ${esc(a)}${j >= MAXB ? ' · <b style="color:#a8322a">לא תיכנס (יותר מ-12)</b>' : ''}</div></div>${moveTo}</div>`;
  }

  /* ---------- שמירה במחשב ---------- */
  const lsGet = (k, def) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || def; } catch (e) { return def; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  let draftT = 0;
  function draft() { clearTimeout(draftT); draftT = setTimeout(() => lsSet(DRAFT, S), 400); }
  function mine() {
    const list = lsGet(LS, []);
    $('mine').innerHTML = list.length ? list.map(x => `<div class="it"><b>🗝️ ${esc(x.S.title || 'חדר בלי שם')}</b><small>${esc(x.d || '')}${x.S.site ? ' · באתר' : ''}</small>
      <button class="btn small ghost" data-open="${esc(x.S.id)}">✏️ עריכה</button><button class="btn small ghost" data-del="${esc(x.S.id)}" aria-label="מחיקה">🗑️</button></div>`).join('')
      : '<div class="empty">עוד אין חדרים שמורים במחשב הזה.</div>';
  }
  function saveLocal(silent) {
    const list = lsGet(LS, []).filter(x => x.S.id !== S.id);
    const now = new Date();
    list.unshift({ S, d: now.toLocaleDateString('he-IL') + ' ' + now.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) });
    const ok = lsSet(LS, list.slice(0, 60));
    mine();
    if (!silent) say('saveMsg', ok ? '✓ נשמר במחשב הזה. החדר מופיע למעלה, ב"החדרים שלי".' : 'לא הצלחתי לשמור בדפדפן. אפשר להוריד את קובץ החדר.', ok ? 'ok' : 'bad');
  }

  /* ---------- קישור דחוס ---------- */
  async function pack(d) {
    const bytes = new TextEncoder().encode(JSON.stringify(d));
    let out = bytes;
    if (window.CompressionStream) {
      try { out = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { out = bytes; }
    }
    let s = '';
    for (let i = 0; i < out.length; i += 0x8000) s += String.fromCharCode.apply(null, out.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  async function unpack(h) {
    const b = h.replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(b + '==='.slice((b.length + 3) % 4)), c => c.charCodeAt(0));
    if (bytes[0] === 123) return JSON.parse(new TextDecoder().decode(bytes));
    const txt = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    return JSON.parse(txt);
  }
  const playerBase = () => new URL('bricha.html', location.href).href.replace(/[?#].*$/, '');
  async function shareLink() { return playerBase() + '#d=' + await pack(data()); }

  async function openLink(u) {
    u = String(u || '').trim();
    let m = /[#&]d=([A-Za-z0-9_\-]+)/.exec(u);
    if (m) { loadData(await unpack(m[1])); return; }
    m = /[?&]room=(\/[\w\-\/.]+\.json)/.exec(u);
    if (m) { const r = await fetch(m[1], { cache: 'no-cache' }); if (!r.ok) throw new Error('החדר לא נמצא'); const slug = (/\/bricha\/([\w\-]+)\.json$/.exec(m[1]) || [])[1]; loadData(await r.json(), slug ? { site: { slug } } : null); return; }
    throw new Error('זה לא קישור לחדר בריחה');
  }

  function ready() {
    const d = data();
    if (!d.rooms.length) { toast('עוד אין חידות. מדביקים חומר בשלב 2.'); return null; }
    return d;
  }

  /* ---------- שמירה באתר (בעל האתר, דרך "ניהול האתר" באזור התלמיד) ---------- */
  async function api(action, body) {
    let res;
    try { res = await fetch(API, { method: 'POST', body: JSON.stringify(Object.assign({ action }, body)) }); }
    catch (e) { throw new Error('אין חיבור לשרת של אזור התלמיד. אם יש סינון באינטרנט, ייתכן שצריך לבקש אישור לאתר script.google.com'); }
    let j; try { j = await res.json(); } catch (e) { throw new Error('התקבלה תשובה לא צפויה מהשרת'); }
    if (!j.ok) throw new Error(j.error || 'שגיאה');
    return j;
  }
  const pad = n => String(n).padStart(2, '0');
  const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const stamp = (d = new Date()) => `${today(d)}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  const noLiquid = s => String(s || '').replace(/[{}%]/g, '');
  function getPw() {
    const v = $('pw').value.trim(); if (v) return v;
    try { return JSON.parse(sessionStorage.getItem('otzar_more') || 'null') || ''; } catch (e) { return ''; }
  }
  function mdText(d, slug, old) {
    const date = (/^date:\s*(\d{4}-\d{2}-\d{2})/m.exec(old || '') || [])[1] || today();
    const body = noLiquid(d.story).replace(/\s+/g, ' ').trim() || 'חדר בריחה שנבנה ביוצר חדרי הבריחה.';
    return ['---', 'title: ' + JSON.stringify(noLiquid(d.title)), 'nose: ' + JSON.stringify(d.nose), 'kitot: ' + JSON.stringify(d.kitot), 'icon: 🗝️', 'sug: חדר בריחה',
      `file: /kelim/files/bricha.html?room=/kelim/files/bricha/${slug}.json`, 'date: ' + date, '---', body, ''].join('\n');
  }
  async function siteSave() {
    const d = ready(); if (!d) return;
    if (!d.nose) { say('siteMsg', 'בחרו נושא בשלב 1, כדי שהחדר יופיע במקום הנכון באתר.', 'bad'); return; }
    if (!API) { say('siteMsg', 'אזור התלמיד לא מחובר לאתר, ולכן אי אפשר לשמור מכאן.', 'bad'); return; }
    const pw = getPw();
    if (!pw) { $('pw-box').style.display = 'block'; $('pw').focus(); say('siteMsg', 'כתבו את סיסמת המורה ולחצו שוב "שמירה באתר".'); return; }
    const slug = (S.site && /^[\w\-]+$/.test(S.site.slug || '') && S.site.slug) || stamp();
    const jp = `kelim/files/bricha/${slug}.json`, mp = `_kelim/bricha-${slug}.md`;
    $('siteBtn').disabled = true; say('siteMsg', 'שומר באתר...');
    try {
      const [g1, g2] = [await api('nihulGet', { pw, path: jp }), await api('nihulGet', { pw, path: mp })];
      await api('nihulSave', { pw, path: jp, sha: g1.sha || '', text: JSON.stringify(d, null, 1), title: 'חדר בריחה: ' + d.title });
      await api('nihulSave', { pw, path: mp, sha: g2.sha || '', text: mdText(d, slug, g2.text), title: 'חדר בריחה: ' + d.title });
      S.site = { slug }; saveLocal(true); draft();
      try { sessionStorage.setItem('otzar_more', JSON.stringify(pw)); } catch (e) {}
      const link = `/kelim/bricha-${slug}/`;
      say('siteMsg', `✓ נשמר באתר. בעוד דקה או שתיים הוא יופיע ב"תוכנות לכיתה": <a href="${link}" target="_blank" rel="noopener">${link}</a><br>כדי לתת אותו כמשימה: כניסת מורה ← "➕ משימה חדשה" ← מדביקים את הקישור הזה.`, 'ok');
    } catch (e) {
      $('pw-box').style.display = 'block';
      say('siteMsg', esc(e.message), 'bad');
    } finally { $('siteBtn').disabled = false; }
  }

  /* ---------- עריכת החדר: גרירת חפצים ודלת, סוג החפץ, סדר, "חפץ אחרי חפץ" ---------- */
  const RoomEd = (function () {
    let k = -1, sel = -1, drag = null;
    const room = () => S.rooms[k], world = () => Olamot.byId(room().world);
    const list = () => inRoom(k).slice(0, MAXB);
    // מאגר חידות: בכל משחק נבחרות חלק מהחידות, והחפצים עומדים במקומות הקבועים
    const per = () => pickOf(room(), list().length), isBank = () => per() < list().length;
    const kindOf = (i, j) => S.meta[i].kind || P[i].kind || Olamot.kindsFor(world().id)[j % Olamot.kindsFor(world().id).length];
    const posOf = (i, j) => S.meta[i].x != null ? [S.meta[i].x, S.meta[i].y] : world().slots[j];
    const clampXY = (x, y) => [Math.round(Math.max(80, Math.min(1520, x))), Math.round(Math.max(180, Math.min(840, y)))];
    const short = q => { q = String(q || ''); return q.length > 46 ? q.slice(0, 44) + '…' : q; };

    function open(n) {
      k = n; sel = -1;
      $('redT').textContent = `🎨 חדר ${k + 1}: ${room().name || world().name}`;
      $('redBg').innerHTML = world().bg();
      $('red').classList.add('on'); document.body.style.overflow = 'hidden';
      draw(); side();
    }
    function close() { $('red').classList.remove('on'); document.body.style.overflow = ''; $('redBg').innerHTML = ''; render(); draft(); }

    function draw() {
      const w = world(), d = room().door || w.doorAt;
      let s = `<g class="ed-door" data-door="1">${Olamot.door(w.door, d[0], d[1])}</g>`;
      if (isBank()) {
        list().slice(0, per()).forEach((i, j) => {
          const [x, y] = world().slots[j], sc = y < 520 ? .85 : 1;
          s += `<g class="ed-fix" opacity=".75">${Olamot.object(kindOf(i, j), x, y, sc)}
            <circle cx="${x + 70 * sc}" cy="${y - 70 * sc}" r="26" fill="#7b5cd6" stroke="#fff" stroke-width="4"/>
            <text x="${x + 70 * sc}" y="${y - 60 * sc}" text-anchor="middle" font-size="30" font-family="Assistant" font-weight="800" fill="#fff">🎲</text></g>`;
        });
        $('redObjs').innerHTML = s; return;
      }
      list().forEach((i, j) => {
        const [x, y] = posOf(i, j), sc = y < 520 ? .85 : 1;
        s += `<g class="ed-obj" data-i="${i}">${Olamot.object(kindOf(i, j), x, y, sc)}
          <circle cx="${x + 70 * sc}" cy="${y - 70 * sc}" r="26" fill="#b8892f" stroke="#fff" stroke-width="4"/>
          <text x="${x + 70 * sc}" y="${y - 60 * sc}" text-anchor="middle" font-size="30" font-family="Assistant" font-weight="800" fill="#fff">${j + 1}</text>
          ${sel === i ? `<circle cx="${x}" cy="${y}" r="${105 * sc}" fill="none" stroke="#4fc3ff" stroke-width="6" stroke-dasharray="14 10"/>` : ''}</g>`;
      });
      $('redObjs').innerHTML = s;
    }
    function side() {
      const L = list(), r = room();
      $('redSide').innerHTML = `
        <label class="check"><input type="checkbox" id="redSeq"${r.seq ? ' checked' : ''}> ✨ חפץ אחרי חפץ</label>
        <small>${S.mode === 'easy' ? 'בהתחלה התלמיד רואה רק את החפץ הראשון. כל חידה שפותרים מגלה את החפץ הבא, לפי הסדר כאן.' : 'במצב חיפוש זה לא צריך: ממילא כל חידה מובילה לחפץ הבא, לפי הסדר כאן.'}</small>
        ${S.mode === 'easy' ? '' : '<p class="tip" style="background:#f3ecff;border-color:#7b5cd6">🔎 מצב חיפוש: לכל חפץ כתבו "רמז למקום". אם לא תכתבו, יופיע רמז מוכן שמתאר את החפץ.</p>'}
        ${isBank() ? `<p class="tip" style="background:#f3ecff;border-color:#7b5cd6">🎲 מאגר חידות: בכל משחק נבחרות ${per()} מתוך ${L.length} החידות באקראי, והחפצים עומדים במקומות הקבועים. אפשר לגרור את הדלת, ולבחור לכל חידה חפץ ורמז.</p>` : '<p class="tip">✋ גוררים חפץ או את הדלת למקום אחר בחדר.<br>👆 לוחצים על חפץ כדי לבחור אותו.</p>'}
        <div class="red-list">${L.map((i, j) => `<div class="red-it${sel === i ? ' sel' : ''}" data-pick="${i}">
          <div><b>${j + 1}.</b> ${esc(short(P[i].p.q || TYPE[P[i].p.t]))}</div>
          <div class="red-row"><select data-kind="${i}" aria-label="איזה חפץ">${Olamot.KINDS.map(x => `<option value="${x}"${x === kindOf(i, j) ? ' selected' : ''}>${esc(Olamot.KIND_NAMES[x] || x)}</option>`).join('')}</select>
          <button type="button" data-up="${i}" aria-label="קודם"${j ? '' : ' disabled'}>▲</button><button type="button" data-down="${i}" aria-label="אחר כך"${j < L.length - 1 ? '' : ' disabled'}>▼</button></div>
          <input type="text" class="red-where" data-where="${i}" maxlength="160" value="${esc(S.meta[i].where || P[i].where || '')}" placeholder="📜 רמז למקום: ${esc(Olamot.RIDDLES[kindOf(i, j)] || '')}" aria-label="רמז למקום"></div>`).join('')}</div>
        <button type="button" class="btn small ghost" id="redReset">↺ להחזיר את החפצים והדלת למקום הרגיל</button>`;
    }
    const both = () => { draw(); side(); };

    $('redDone').onclick = close;
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('red').classList.contains('on')) close(); });
    $('redSide').addEventListener('input', e => { const t = e.target; if (t.dataset.where != null) { S.meta[+t.dataset.where].where = t.value; draft(); } });
    $('redSide').addEventListener('change', e => {
      const t = e.target;
      if (t.id === 'redSeq') room().seq = t.checked;
      else if (t.dataset.kind != null) { S.meta[+t.dataset.kind].kind = t.value; draw(); side(); }
      draft();
    });
    $('redSide').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b && b.dataset.up != null) { moveIn(+b.dataset.up, -1); both(); draft(); return; }
      if (b && b.dataset.down != null) { moveIn(+b.dataset.down, 1); both(); draft(); return; }
      if (b && b.id === 'redReset') { inRoom(k).forEach(i => { delete S.meta[i].x; delete S.meta[i].y; }); delete room().door; both(); draft(); return; }
      const it = e.target.closest('[data-pick]');
      if (it && !e.target.closest('select, input')) { sel = +it.dataset.pick; both(); }
    });

    // גרירה בעכבר, באצבע או בעט
    const svg = $('redSvg');
    const pt = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
    svg.addEventListener('pointerdown', e => {
      const g = e.target.closest('.ed-obj, .ed-door'); if (!g) return;
      e.preventDefault();
      const isDoor = !!g.dataset.door, i = isDoor ? -1 : +g.dataset.i;
      const from = isDoor ? (room().door || world().doorAt) : posOf(i, list().indexOf(i));
      drag = { g, isDoor, i, from, start: pt(e), moved: false };
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', e => {
      if (!drag) return;
      const p = pt(e), dx = p[0] - drag.start[0], dy = p[1] - drag.start[1];
      if (Math.abs(dx) + Math.abs(dy) > 8) drag.moved = true;
      if (drag.moved) drag.g.setAttribute('transform', `translate(${dx} ${dy})`);
    });
    const end = e => {
      if (!drag) return;
      const d = drag; drag = null;
      if (!d.moved) { if (!d.isDoor) { sel = d.i; both(); } return; }
      const p = pt(e), xy = clampXY(d.from[0] + p[0] - d.start[0], d.from[1] + p[1] - d.start[1]);
      if (d.isDoor) room().door = xy; else { S.meta[d.i].x = xy[0]; S.meta[d.i].y = xy[1]; sel = d.i; }
      both(); draft();
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', () => { drag = null; draw(); });

    return { open };
  })();

  /* ---------- אירועים ---------- */
  $('f-nose').innerHTML = '<option value="">בחרו נושא</option>' + NOSIM.map(n => `<option>${esc(n)}</option>`).join('');
  $('f-title').oninput = e => { S.title = e.target.value; draft(); };
  $('f-nose').onchange = e => { S.nose = e.target.value; draft(); };
  $('f-story').oninput = e => { S.story = e.target.value; draft(); };
  $('f-min').oninput = e => { S.minutes = Math.max(0, Math.min(120, parseInt(e.target.value, 10) || 0)); draft(); };
  $('f-music').onchange = e => { S.music = e.target.value; draft(); };
  $('f-end').oninput = e => { S.end = e.target.value; draft(); };
  $('f-amb').onchange = e => { S.ambient = e.target.checked; draft(); };
  $('f-mode').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; S.mode = b.dataset.m; fillFields(); draft(); };
  $('f-view').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; S.view = b.dataset.v; fillFields(); draft(); };
  $('aiFullBtn').onclick = async () => { toast(await copy(fullPrompt()) ? '✓ ההנחיה הועתקה. מדביקים אותה בצ\'אט, ומיד אחריה את החומר שלכם.' : 'ההעתקה לא הצליחה', 4500); };
  $('f-kitot').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; S.kitot = S.kitot.includes(k) ? S.kitot.filter(x => x !== k) : KITOT.filter(x => x === k || S.kitot.includes(x)); kitot(); draft(); };

  let parseT = 0;
  $('material').addEventListener('input', () => { clearTimeout(parseT); parseT = setTimeout(() => { S.text = $('material').value; reparse(false); render(); draft(); }, 350); });
  // הדבקה מוורד או מגוגל דוקס: תשובה מודגשת = נכונה (מסומנת בכוכבית)
  $('material').addEventListener('paste', e => {
    const cd = e.clipboardData; if (!cd) return;
    const html = cd.getData('text/html'), text = cd.getData('text/plain');
    if (!html) return;
    let lines = '';
    try { lines = htmlLines(html); } catch (x) { return; }
    const a = parseQuestions(lines).filter(q => conv(q).p).length, b = parseQuestions(text).filter(q => conv(q).p).length;
    if (a > b) {
      e.preventDefault();
      const t = e.target, v = t.value;
      t.value = v.slice(0, t.selectionStart) + lines + v.slice(t.selectionEnd);
      t.dispatchEvent(new Event('input'));
    }
  });
  $('exBtn').onclick = () => { $('material').value = EXAMPLE; S.text = EXAMPLE; reparse(true); render(); draft(); };
  $('aiBtn').onclick = async () => { toast(await copy(AI_PROMPT) ? '✓ ההנחיה הועתקה. מדביקים אותה בצ\'אט, ומיד אחריה את החומר שלכם.' : 'ההעתקה לא הצליחה'); };

  $('roomsMinus').onclick = () => { spread(S.rooms.length - 1); render(); draft(); };
  $('roomsPlus').onclick = () => { spread(S.rooms.length + 1); render(); draft(); };
  $('rooms').addEventListener('input', e => {
    const f = e.target.dataset.f, k = +((e.target.closest('.room') || {}).dataset || {}).k;
    if (f === 'name' || f === 'text') { S.rooms[k][f] = e.target.value; draft(); }
    if (f === 'word') { S.rooms[k].word = e.target.value; renderWarn(); draft(); }
  });
  // שינוי הסדר בתוך החדר
  function moveIn(i, dir) {
    const list = inRoom(S.assign[i]), a = list.indexOf(i), b = a + dir;
    if (b < 0 || b >= list.length) return;
    list.splice(a, 1); list.splice(b, 0, i);
    list.forEach((x, j) => { S.meta[x].o = j; });
  }
  $('rooms').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.up != null) { moveIn(+t.dataset.up, -1); render(); draft(); }
    else if (t.dataset.down != null) { moveIn(+t.dataset.down, 1); render(); draft(); }
    else if (t.dataset.ed != null) RoomEd.open(+t.dataset.ed);
  });
  $('rooms').addEventListener('change', e => {
    const t = e.target;
    const room = t.closest('.room') ? S.rooms[+t.closest('.room').dataset.k] : null;
    if (t.dataset.f === 'world') { room.world = t.value; render(); draft(); }
    else if (t.dataset.f === 'lock') { room.lock = t.value; render(); draft(); }
    else if (t.dataset.f === 'key') { room.key = t.checked; render(); draft(); }
    else if (t.dataset.f === 'pick') { room.pick = +t.value || 0; render(); draft(); }
    else if (t.dataset.i != null) { const i = +t.dataset.i, k = +t.value; S.assign[i] = k; S.meta[i] = { o: Math.max(-1, ...P.map((x, j) => S.assign[j] === k && j !== i ? S.meta[j].o : -1)) + 1, kind: S.meta[i].kind }; render(); draft(); }
  });

  $('prevBtn').onclick = () => {
    const d = ready(); if (!d) return;
    if (!lsSet('otzar_bricha_preview', d)) { toast('לא הצלחתי לפתוח תצוגה'); return; }
    $('prevFrame').src = 'bricha.html?preview=1&t=' + Date.now();
    $('prev').classList.add('on');
  };
  $('prevClose').onclick = () => { $('prev').classList.remove('on'); $('prevFrame').src = 'about:blank'; };
  $('saveBtn').onclick = () => { if (ready()) saveLocal(); };
  $('shareBtn').onclick = async () => {
    if (!ready()) return;
    const u = await shareLink();
    const ok = await copy(u);
    say('saveMsg', ok ? '✓ הקישור הועתק. אפשר להדביק אותו לתלמידים, או במשימה. החדר כולו נמצא בתוך הקישור, אז הוא עובד גם בלי שמירה באתר.' : 'זה הקישור: ' + esc(u), ok ? 'ok' : '');
  };
  $('dlBtn').onclick = () => {
    const d = ready(); if (!d) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' }));
    a.download = (d.title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'חדר בריחה') + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    say('saveMsg', '✓ הקובץ ירד. אפשר לפתוח אותו כאן אחר כך ב"פתיחת קובץ חדר".', 'ok');
  };
  $('sendBtn').onclick = async () => {
    if (!ready()) return;
    const u = await shareLink();
    const ok = await copy(u);
    if (TOFES && ok) { say('saveMsg', '✓ הקישור לחדר הועתק. בטופס שנפתח, הדביקו אותו וכתבו "חדר בריחה לאישור".', 'ok'); window.open(TOFES, '_blank', 'noopener'); }
    else say('saveMsg', 'העתיקו את הקישור הזה ושלחו לבעל האתר: ' + esc(u));
  };
  $('siteBtn').onclick = siteSave;
  $('pw').onkeydown = e => { if (e.key === 'Enter') siteSave(); };

  $('newBtn').onclick = () => { if (S.text.trim() && !confirm('להתחיל חדר חדש? מה שלא נשמר ב"שמירה במחשב הזה" יימחק מהטופס.')) return; S = blank(); reparse(true); fill(); render(); draft(); window.scrollTo(0, $('f-title').offsetTop - 80); };
  $('fileBtn').onclick = () => $('fileIn').click();
  $('fileIn').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { loadData(JSON.parse(await f.text())); toast('✓ החדר נפתח'); } catch (x) { toast('לא הצלחתי לפתוח את הקובץ: ' + x.message, 5000); }
  };
  $('linkBtn').onclick = async () => { try { await openLink($('linkIn').value); $('linkIn').value = ''; toast('✓ החדר נפתח'); } catch (x) { toast(x.message, 5000); } };
  $('mine').onclick = e => {
    const o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]');
    const list = lsGet(LS, []);
    if (o) { const x = list.find(x => x.S.id === o.dataset.open); if (x) { S = Object.assign(blank(), x.S); reparse(false); fill(); render(); draft(); toast('✓ החדר נפתח לעריכה'); } }
    if (d) { const x = list.find(x => x.S.id === d.dataset.del); if (x && confirm(`למחוק את "${x.S.title || 'חדר בלי שם'}" מהמחשב הזה?`)) { lsSet(LS, list.filter(y => y !== x)); mine(); } }
  };

  /* ---------- התחלה ---------- */
  mine();
  const start = location.hash.length > 3 ? openLink(location.hash) : Promise.reject();
  start.catch(() => {
    const dr = lsGet(DRAFT, null);
    if (dr && dr.rooms) S = Object.assign(blank(), dr);
    reparse(false); fill(); render();
  });
})();
