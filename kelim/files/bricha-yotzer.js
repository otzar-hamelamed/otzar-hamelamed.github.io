// יוצר חדרי בריחה: המורה מדביק חומר, ומקבל חדר בריחה (אחד או כמה חדרים) שאפשר לנסות, לשמור, לשתף ולשמור באתר.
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
  // פרשה ומועד (לא חובה): בדיוק כמו ברשימות של ניהול האתר, כדי שהחדר יופיע בדף הבית בזמן הנכון
  const PARASHOT = ['בראשית', 'נח', 'לך לך', 'וירא', 'חיי שרה', 'תולדות', 'ויצא', 'וישלח', 'וישב', 'מקץ', 'ויגש', 'ויחי', 'שמות', 'וארא', 'בא', 'בשלח', 'יתרו', 'משפטים', 'תרומה', 'תצוה', 'כי תשא', 'ויקהל', 'פקודי', 'ויקרא', 'צו', 'שמיני', 'תזריע', 'מצורע', 'אחרי מות', 'קדושים', 'אמור', 'בהר', 'בחוקותי', 'במדבר', 'נשא', 'בהעלותך', 'שלח', 'קורח', 'חוקת', 'בלק', 'פינחס', 'מטות', 'מסעי', 'דברים', 'ואתחנן', 'עקב', 'ראה', 'שופטים', 'כי תצא', 'כי תבוא', 'נצבים', 'וילך', 'האזינו', 'וזאת הברכה'];
  const MOADIM = ['ראש השנה', 'יום כיפור', 'סוכות', 'שמחת תורה', 'ראש חודש כסלו', "ט' כסלו", 'י"ט כסלו', 'חנוכה', "ה' טבת", 'עשרה בטבת', 'כ"ד טבת', "י' שבט", 'ט"ו בשבט', 'פורים', 'י"א ניסן', 'פסח', 'ל"ג בעומר', 'שבועות', "ג' תמוז", 'י"ב תמוז', 'בין המצרים ותשעה באב', 'חודש אלול'];
  const tagList = (v, all) => Array.isArray(v) ? all.filter(x => v.includes(x)) : [];
  // MAXP = חידות בכל משחק, MAXB = חידות במאגר של חדר (בכל משחק נבחרות חלק מהן באקראי)
  const LS = 'otzar_bricha_v1', DRAFT = 'otzar_bricha_draft', MAXP = 6, MAXB = 12, MAXR = 6;
  const W = Olamot.list;
  const ICON = { mc: '🔘', short: '✏️', match: '🔗', order: '🔢', scramble: '🔤', tf: '✔️', cloze: '✍️', cipher: '🔐' };
  const TYPE = { mc: 'בחירה', short: 'תשובה קצרה', match: 'התאמה', order: 'סידור', scramble: 'מילה מבולבלת', tf: 'נכון או לא', cloze: 'השלמה', cipher: 'צופן' };
  const isTF = p => p.t === 'mc' && p.ans.length === 2 && p.ans[0] === 'נכון' && p.ans[1] === 'לא נכון';
  const tOf = p => isTF(p) ? 'tf' : p.t === 'short' && /_{3,}|\.{4,}/.test(p.q) ? 'cloze' : p.t;
  // מנעולים לדלת
  const LOCKS = [['digits', '🔢 ספרות'], ['letters', '🔤 אותיות'], ['colors', '🎨 צבעים'], ['arrows', '🧭 חיצים']];
  const FINALS = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  const lettersOf = s => Array.from(String(s || '').replace(/[֑-ׇ]/g, '')).map(c => FINALS[c] || c).filter(c => /[א-ת]/.test(c));
  function lockOf(v) { v = String(v || ''); return /אות/.test(v) ? 'letters' : /צבע/.test(v) ? 'colors' : /חץ|חצים|חיצים|כיוון/.test(v) ? 'arrows' : 'digits'; }
  const yes = v => /^(כן|נכון|יש)/.test(String(v || '').replace(/["'*]/g, '').trim());

  const AI_PROMPT = `אני מורה ובונה חדר בריחה לתלמידים שלי. הפוך את החומר שלי לחידות, בפורמט הבא בדיוק, בלי שום טקסט נוסף לפני או אחרי.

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

צופן (התלמיד מפענח מילה בעזרת טבלה. "צופן:" = אתב"ש, "צופן גימטריה:" = כל אות היא מספר):
צופן: רמז קצר למילה
✓: המילה (מילה אחת או שתיים, רק אותיות)

כללים:
- השתמש רק במה שכתוב בחומר שלי. אל תוסיף מידע, מקורות או ציטוטים משלך.
- שאלות קצרות וברורות, שמתאימות לגיל התלמידים.
- גוון בין סוגי החידות.
- בלי שאלות פתוחות: לכל חידה צריכה להיות תשובה אחת שאפשר לבדוק.
- שורה ריקה בין חידה לחידה.

החומר שלי:
`;
  // 🔍 זיהוי חפצים בתמונה: ג'ימני מחזיר תיבות במספרים בין 0 ל-1000 (למעלה, ימין־שמאל, למטה)
  const SCAN_PROMPT = `בתמונה יש חדר או מקום. מצא בה עד 12 חפצים ברורים שאפשר ללחוץ עליהם ולהסתיר בהם חידה בחדר בריחה (למשל: ספר, כד, תיבה, חלון, שעון, מדף, ארון, מנורה). אל תסמן אנשים.
לכל חפץ כתוב שורה אחת בדיוק, בפורמט הזה:
שם החפץ בעברית | ymin xmin ymax xmax
המספרים הם התיבה של החפץ בתמונה, בין 0 ל-1000 (כמו בזיהוי עצמים). בלי שום טקסט נוסף לפני או אחרי.`;
  const EXAMPLE = document.querySelector('.help pre').textContent;
  const WORLD_NAMES = W.map(w => w.name).join(' / ');
  const kindNames = f => Olamot.KINDS.filter(k => f(Olamot.MOUNT[k] || '')).map(k => Olamot.KIND_NAMES[k]).join(' / ');
  // שלוש רשימות להנחיה: חפצים שעומדים, חפצים על הקיר (או חלק ממנו), וחפצים שתלויים מהתקרה
  const KIND_LIST = `אחד מהרשימות האלה, בשם המדויק:
  חפצים שעומדים בחדר: ${kindNames(m => !m)}
  חפצים שתלויים על הקיר, או שהם חלק מהקיר: ${kindNames(m => m && m !== 'ceil')}
  חפצים שתלויים מהתקרה: ${kindNames(m => m === 'ceil')}`;

  // איך כותבים לכל גיל: הסיפור והרמזים לחפצים
  const AGE = {
    1: {
      who: 'ילדים קטנים, בכיתות א-ב',
      story: 'סיפור חם ופשוט, במשפטים קצרים ובמילים קלות. הרפתקה מהעולם הקרוב של הילדים: הכיתה, הבית, החצר, שולחן השבת, טיול עם הכיתה. קצת סקרנות והפתעה, בלי פחד ובלי לחץ. לפעמים יש בסיפור דמות חמודה של חיה או חפץ שמבקשים מהם עזרה.',
      riddle: 'תיאור פשוט וברור של החפץ: הצבע, הצורה ומה עושים בו. למשל לנר: "חפשו את מה שמאיר כשחושך, והלהבה שלו קטנה".'
    },
    2: {
      who: 'ילדים בכיתות ג-ה',
      story: 'הרפתקה עם תעלומה וזמן שאוזל. משהו מפתיע קורה פתאום בעולם שלהם (בחדר, בטיול, בבית המדרש, בהפסקה), והם היחידים שיכולים לפתור אותו. יש מטרה ברורה ודחופה, וסיבה למה חייבים להספיק בזמן.',
      riddle: 'חידה קצרה בסגנון "מי אני?" שמתארת את החפץ בדרך מעניינת, בלי לכתוב את השם שלו. למשל לנר: "אני קטן מאוד, אבל כשאני דולק כל החדר רואה. מי אני?".'
    },
    3: {
      who: 'ילדים גדולים, בכיתות ו-ח',
      story: 'תעלומה בלשית חכמה עם תפנית: רמזים מסתוריים, מכתב ישן, סוד שצריך לגלות. התלמידים הם צוות של חוקרים חכמים, והאתגר מכבד את השכל שלהם. שפה עשירה, בלי ילדותיות.',
      riddle: 'חידה מחוכמת שצריך לחשוב עליה, אפשר עם משחק מילים, בלי לכתוב את השם של החפץ. למשל לנר: "אני נותן אור ולא חסר לי כלום, ואפשר להדליק ממני עוד אלף כמוני. מי אני?".'
    }
  };

  // הנחיה לחדר שלם: סיפור, חדרים, עולמות, חפצים, מוזיקה ומסך סיום
  // draw = הבינה המלאכותית גם מציירת (SVG) את החדר ואת החפצים החדשים
  function fullPrompt(draw) {
    const A = AGE[Olamot.levelOf(S)];
    const kita = S.kitot.length ? ` בכיתה ${S.kitot.map(k => k + "'").join(', ')}` : '';
    const nose = S.nose ? ` בנושא ${S.nose}` : '';
    return `אני מורה בתלמוד תורה. בנה לי חדר בריחה שלם, מקצועי ומושקע, לתלמידים שלי${kita}${nose}, מתוך החומר שמופיע בסוף.
כתוב את כל החדר בפורמט הבא בדיוק, בלי שום טקסט לפני או אחרי, ובלי סימני עיצוב (בלי כוכביות ובלי #).

שם החדר: שם קצר ומסקרן
סיפור: סיפור פתיחה מרתק של 4 עד 6 משפטים, בשורה אחת (ההוראות למטה, ב"סיפור הפתיחה")
מוזיקה: אחת מאלה: שקטה / מסתורית / שמחה / מתח
זמן: מספר הדקות לכל החדר (בין 10 ל-40)
תצוגה: ${S.view === '3d' ? 'תלת מימד' : 'דו מימד'}
קושי: ${S.mode === 'easy' ? 'קל' : 'חיפוש'}
רמה: ${S.level >= 1 && S.level <= 3 ? ['קל', 'בינוני', 'קשה'][S.level - 1] : 'אחת מאלה: קל / בינוני / קשה (לפי הגיל והחומר)'}
סיום: 2 עד 3 משפטים חגיגיים בשורה אחת, שסוגרים את הסיפור

חדר: שם החדר הראשון
${draw ? `עולם: המקום שבו נמצא החדר, בכמה מילים. כל מקום שמתאים לסיפור ולחומר (למשל: ספינה בים, גינה ליד הבית, מגדל שעון, מטבח של סבתא, יער בחורף, ארמון המלך, מערה ליד הים), ובכל חדר מקום אחר
ציור החדר: ציור SVG של החדר (ההוראות למטה, ב"ציורים")` : `עולם: אחד מאלה בדיוק: ${WORLD_NAMES}`}
כניסה: משפט אחד או שניים שממשיכים את הסיפור כשנכנסים לחדר, עם הפתעה קטנה או גילוי חדש
חפץ אחרי חפץ: כן או לא (כן = כל חידה שנפתרת מגלה את החפץ הבא)
מנעול: אחד מאלה: ספרות / אותיות / צבעים / חיצים
מילת קוד: (רק במנעול אותיות) מילה מהחומר, עם אות אחת לכל חידה בחדר. למשל בחדר עם 4 חידות: שלום
מפתח: כן או לא (כן = החפץ האחרון בחדר נעול, והתלמידים צריכים למצוא בשבילו מפתח)

${draw ? `חפץ: שם החפץ במילה או שתיים (חפץ חדש שמתאים לסיפור ולחדר, למשל: קנקן שמן, תיבת נגינה, שעון קיר)
ציור החפץ: ציור SVG של החפץ (ההוראות למטה, ב"ציורים")
דגם החפץ: אותו חפץ בתלת מימד, בנוי מצורות פשוטות, כל צורה בשורה משלה (ההוראות למטה, ב"דגם בתלת מימד")
תלייה: אחת מאלה: רצפה / קיר / תקרה (איפה החפץ נמצא: עומד על הרצפה, תלוי על הקיר, או תלוי מהתקרה)
מיקום: איפה החפץ נמצא בציור של החדר, בשני מספרים: x, y` : `חפץ: ${KIND_LIST}`}
רמז למקום: חידה שמובילה אל החפץ הזה, בלי לכתוב את השם שלו (ההוראות למטה, ב"רמזים לחפצים")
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

חפץ: ...
צופן: רמז קצר למילה (התלמיד מפענח אותה בצופן אתב"ש. לצופן מספרים כותבים "צופן גימטריה:")
✓: המילה (מילה אחת או שתיים, רק אותיות)

חדר: שם החדר השני
עולם: ...
(וכך הלאה)

סיפור הפתיחה (הכי חשוב! הוא מכניס את התלמידים לאווירה):
- התלמידים הם ${A.who}. ${A.story}
- פותחים ברגע מפתיע או מותח, באמצע העניין. לא "היה היה" ולא "ברוכים הבאים לחדר הבריחה".
- כותבים אל התלמידים בגוף שני: "אתם...". הם הגיבורים של הסיפור.
- מוסיפים פרטים שמרגישים: קול, ריח, אור וחושך, משהו שזז.
- בסוף הסיפור ברור מה המשימה, ולמה צריך להספיק בזמן.
- הסיפור קשור לנושא של החומר, אבל לא ממציאים עובדות, מקורות או ציטוטים.
- "כניסה:" של כל חדר ממשיכה את העלילה, ו"סיום:" סוגר אותה בשמחה.

רמזים לחפצים (במצב חיפוש התלמידים רואים בחדר הרבה חפצים, ורק הרמז מגלה להם על איזה ללחוץ):
- ${A.riddle}
- הרמז מתאים רק לחפץ אחד בחדר, כדי שלא יהיה ספק.
- גוון בין הרמזים, ואם אפשר קשור אותם לסיפור.

${draw ? `ציורים (כל ציור הוא קוד SVG שלם ותקין: מתחיל ב-<svg ונגמר ב-</svg>, בלי סימני \`\`\` מסביב):
- ציור החדר: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900">. רקע מלא של החדר, מתאים לסיפור ולגיל: קירות, רצפה, חלון או תאורה, וקישוטים. הרצפה מתחילה בערך בגובה 600 ונמשכת עד למטה, והיא נשארת פנויה, כי החפצים עומדים עליה. אפשר לצייר מדף או שולחן שהחפץ יעמוד עליו. לא מציירים דלת: היא מתווספת לבד באמצע (בערך x=800, y=560).
- ציור החדר עשיר וברור: לפחות 15 צורות (חלונות, קורות, אבנים, מדפים, צמחים, אור), בצבעים שרואים היטב. גם מקום חשוך (מרתף, מערה, לילה) מציירים באור חם של נרות או מנורות, ולא רקע כהה כמעט שחור. כל חדר מפורט כמו החדר הראשון.
- הכתובת ב-xmlns נכתבת בדיוק כמו כאן, כטקסט רגיל ולא כקישור.
- ציור החפץ: <svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200">. חפץ אחד גדול וברור, בלי רקע, בצבעים חיים ועם קו מתאר כהה. כל חפץ שונה מהאחרים בצורה ובצבע, כדי שיהיה אפשר להבחין ביניהם.
- מיקום: x בין 150 ל-1450. חפץ שעל הרצפה: y בין 600 ל-830 (או גובה המדף או השולחן שציירת). חפץ שתלוי על הקיר: y בין 250 ל-450, במקום שבו הקיר פנוי. חפץ שתלוי מהתקרה: y בין 150 ל-250 (החבל שלו מצויר לבד).
- בכל חדר חפץ אחד או שניים תלויים על הקיר או מהתקרה (למשל: תמונה, שעון קיר, מדף, מנורה תלויה, סל תלוי), והשאר על הרצפה. לא ליד הדלת (x בין 650 ל-950), ולפחות 250 בין חפץ לחפץ.
- רק צורות פשוטות: rect, circle, ellipse, path, polygon, line, ו-linearGradient. בלי תמונות מבחוץ, בלי סקריפטים ובלי טקסט באנגלית.
- בלי דמויות אדם, בלי פנים ובלי ידיים (כללי נטפרי). מותר לצייר חפצים, צמחים, בעלי חיים פשוטים ונוף.
- ציור קצר: עד 40 שורות לחדר ועד 20 שורות לחפץ, כדי שהתשובה לא תיחתך. אם בכל זאת נחתכה, אכתוב "המשך", ותמשיך בדיוק מהמקום שבו עצרת.

דגם בתלת מימד (כך החפץ נראה אמיתי כשמסתובבים בחדר):
- מתחת ל"דגם החפץ:" כותבים 3 עד 10 שורות. כל שורה היא צורה אחת, בפורמט הזה בדיוק, עם קו | בין החלקים:
  צורה | x y z | מידות | צבע | סיבוב
- הצורות והמידות שלהן (הכל במטרים):
  תיבה | x y z | רוחב גובה עומק | צבע
  גליל | x y z | רדיוס גובה | צבע   (או: רדיוס־למעלה רדיוס־למטה גובה, למשל לכד או לכוס)
  חרוט | x y z | רדיוס גובה | צבע
  כדור | x y z | רדיוס | צבע
  טבעת | x y z | רדיוס עובי | צבע
- x y z הם מרכז הצורה. y הוא הגובה מהרצפה (0 = הרצפה). x ימינה ושמאלה, z קדימה ואחורה. החפץ כולו ברוחב של עד מטר אחד ובגובה של עד מטר וחצי.
- צבע: אחד מאלה: אדום, כתום, צהוב, ירוק, ירוק כהה, כחול, כחול כהה, תכלת, סגול, ורוד, חום, חום בהיר, חום כהה, עץ, לבן, שחור, אפור, אבן, חול, זהב, כסף, נחושת, שמנת, קלף, זכוכית. או קוד צבע כמו #a0522d. זהב, כסף ונחושת יוצאים מבריקים.
- סיבוב (לא חובה): שלושה מספרים במעלות, סביב x, y ו-z. למשל גליל שוכב: 0 0 90. טבעת שוכבת על הרצפה: 90 0 0.
- הצורות נוגעות זו בזו, כך שהחפץ נראה שלם ולא מתפרק. דוגמה לכד עם ידית:
  גליל | 0 0.3 0 | 0.18 0.25 0.6 | נחושת
  גליל | 0 0.65 0 | 0.1 0.15 0.1 | נחושת
  טבעת | 0.24 0.4 0 | 0.1 0.025 | נחושת

` : ''}כללים:
- 2 עד 4 חדרים, לפי אורך החומר. בכל חדר 3 עד 6 חידות. כל חדר בעולם אחר שמתאים לסיפור.
- החידות רק מתוך החומר שלי. אל תוסיף מידע, מקורות או ציטוטים שלא כתובים בו.
- גוון בין סוגי החידות (בחירה, תשובה קצרה, התאמה, סידור, מילה מבולבלת, נכון או לא, השלמה, צופן). צופן אחד או שניים בכל החדר, למילה חשובה מהחומר. בהתאמה 3 עד 6 זוגות, ובסידור 3 עד 6 שורות בסדר הנכון.
- גוון גם בין המנעולים: בכל חדר מנעול אחר. במנעול אותיות, מילת הקוד קשורה לחומר, ומספר האותיות שלה שווה בדיוק למספר החידות בחדר.
- בחדר אחד או שניים כתוב "מפתח: כן".
- בחר לכל חידה חפץ שמתאים לה ולסיפור, ואל תחזור על אותו חפץ באותו חדר.
${draw ? '' : `- גוון בחפצים: יש כמעט 250, אז בחר בכל חדר חפצים אחרים, ולא תמיד את הראשונים ברשימה.
- בכל חדר בחר חפץ אחד או שניים מהקיר ואחד מהתקרה, והשאר חפצים שעומדים. בחר רק מה שמתאים לעולם: עוגן והגה בספינה, גומחה ואבן זזה בחדר אבן, צמת שום במטבח. ברמז לחפץ כזה אפשר לרמוז שצריך להסתכל על הקיר או למעלה.
`}- חפצים של חג (חנוכייה, סביבון, רעשן, קערת פסח, אתרוג, שופר) ומנורה רק כשהם קשורים לנושא.
- לכל חידה כתוב "חפץ:" ו"רמז למקום:" לפני השאלה.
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
    Object.assign(m, { 'ספר': 'sefer', 'לוחות': 'luach', 'לוח': 'luach', 'לוח אבן': 'luach', 'קופסה': 'kufsa', 'ארגז': 'teiva', 'תיבת אוצר': 'teiva', 'שעון': 'shaon', 'פך שמן': 'pach', 'כד שמן': 'kad', 'נר שמן': 'ner', 'מנורה': 'menora', 'מנורת זהב': 'menora', 'חנוכיה': 'chanukia', 'חנוכייה': 'chanukia', 'חנוכיית': 'chanukia', 'סלסלה': 'sal', 'מגילה': 'megila', 'מפה': 'mapa',
      'קרן': 'shofar', 'כוס': 'gavia', 'כוס קידוש': 'gavia', 'גביע קידוש': 'gavia', 'פמוט': 'pamotim', 'נרות שבת': 'pamotim', 'בשמים': 'besamim', 'הדס': 'besamim', 'הבדלה': 'havdala', 'נר קלוע': 'havdala',
      'ספל': 'netla', 'נטלה': 'netla', 'קופה': 'tzedaka', 'צדקה': 'tzedaka', 'פושקע': 'tzedaka', 'סביבון': 'sevivon', 'רעשן': 'raashan', 'אתרוג': 'etrog', 'רמון': 'rimon', 'דבש': 'dvash', 'צנצנת': 'dvash',
      'קערה': 'kaara', 'קערת הסדר': 'kaara', 'כנור': 'kinor', 'נבל': 'kinor', 'חצוצרה': 'chatzotzra', 'כד נחושת': 'kanan', 'מאזנים': 'moznayim', 'משקל': 'moznayim',
      'זכוכית': 'zchuchit', 'קסת': 'kolmus', 'דיו': 'kolmus', 'נוצה': 'kolmus', 'קולמוס': 'kolmus', 'כדור הארץ': 'globus', 'עששית': 'panas', 'פנס': 'panas', 'תיק': 'ilkut', 'ילקוט': 'ilkut',
      'תמונה': 'tmunatnof', 'שטיח': 'shtichkir', 'מגן': 'magen', 'קשת': 'keshetchetz', 'כובע': 'kova', 'מתלה': 'mitleh', 'מפתח': 'mafteachanak', 'מפתחות': 'luachmaftechot', 'מטאטא': 'matatee', 'מצקת': 'matzakot', 'מדף': 'madafsfarim', 'תבלינים': 'madaftavlinim', 'שום': 'shum',
      'הגה': 'hege', 'רשת': 'reshet', 'מגבת': 'magevet', 'טלפון': 'telefonyashan', 'עזרה ראשונה': 'ezrarishona', 'דגלון': 'nes', 'מנדולינה': 'mandolina', 'צלחת': 'tzalachatkir', 'נאד': 'nodmayim', 'צוהר': 'tzohar', 'ויטראז': 'vitrage', 'סורגים': 'chalonsoragim', 'תריס': 'tris', 'תריסים': 'tris', 'גומחה': 'gumcha', 'לבנה זזה': 'evenzaza',
      'אח': 'kamin', 'קמין': 'kamin', 'כספת': 'kaspet', 'מזרקה': 'mizraka', 'מתג': 'mateg', 'ידית': 'manof', 'מנוף': 'manof', 'כפתור': 'kaftor', 'כתובת': 'ketovet', 'גבישים': 'gvish', 'גביש': 'gvish', 'מעיין': 'maayan', 'קיסוס': 'kisos', 'קן': 'kentzipor', 'קן ציפור': 'kentzipor', 'צינור': 'tzinorot',
      'מנורה תלויה': 'menorattikra', 'נורה': 'nura', 'מאוורר': 'meavrer', 'עכביש': 'korim', 'עציץ על התקרה': 'atzitztaluy', 'סירים': 'sirimtluyim', 'כוכבים': 'kochavim', 'כוכבי לכת': 'kochaveilechet', 'נטיף': 'netif', 'עטלף': 'atalef', 'גלגלת': 'galgelet', 'שרשרת': 'sharsheretbarzel', 'כלוב': 'kluv', 'פעמון רוח': 'paamoneiruach', 'מטוס': 'matosdegem',
      'צמח': 'atzits', 'עציץ': 'atzits', 'סולם': 'sulam', 'דלי': 'dli', 'מגירה': 'shida', 'מגירות': 'shida', 'ארונית': 'shida' });
    return m;
  })();
  const KIND_KEYS = Object.keys(KIND_BY).sort((a, b) => b.length - a.length);
  function kindOfName(v) {
    v = clean(v); if (KIND_BY[v]) return KIND_BY[v];
    // שם קצר של חפץ קיר או תקרה (ברז, קן) נחשב רק כמילה שלמה, כדי שלא יימצא בתוך מילה אחרת (ברזל)
    const k = KIND_KEYS.find(n => Olamot.MOUNT[KIND_BY[n]] && n.length < 6 ? (' ' + v + ' ').includes(' ' + n + ' ') : v.includes(n)); return k ? KIND_BY[k] : '';
  }
  // מקום שהבינה המלאכותית המציאה (כשהיא מציירת את החדר בעצמה): העולם הקרוב ביותר, בשביל הצלילים והדלת
  const WORLD_BY = [['אוהל', 'ohel'], ['מדבר', 'ohel'], ['לשכ', 'lishka'], ['אבן', 'lishka'], ['ספרי', 'sifriya'], ['מער', 'meara'], ['תיב', 'teiva'], ['מדרש', 'beitmidrash'],
    ['ספינ', 'teiva'], ['אוני', 'teiva'], ['סירה', 'teiva'], ['הים', 'teiva'], ['נהר', 'teiva'], ['ארמון', 'lishka'], ['מקדש', 'lishka'], ['היכל', 'lishka'], ['מגדל', 'lishka'], ['טיר', 'lishka'], ['מבצר', 'lishka'],
    ['ארכיון', 'sifriya'], ['חנות', 'sifriya'], ['מעבד', 'sifriya'], ['מנהר', 'meara'], ['מחתר', 'meara'], ['מרתף', 'meara'], ['הרים', 'meara'],
    ['שדה', 'ohel'], ['יער', 'ohel'], ['גינ', 'ohel'], ['חצר', 'ohel'], ['כרם', 'ohel'], ['באר', 'ohel'], ['כיתה', 'beitmidrash'], ['ישיב', 'beitmidrash'], ['בית', 'beitmidrash'], ['מטבח', 'beitmidrash'], ['סוכ', 'ohel']];
  function worldOfName(v) { v = clean(v); const w = W.find(x => x.id === v || clean(x.name) === v); if (w) return w.id; const m = WORLD_BY.find(x => v.includes(x[0])); return m ? m[1] : ''; }
  // שורה של צורה בדגם: "גליל | ..."
  const SHAPE_LINE = /^\s*[-•*]?\s*(תיבה|קופסה|קוביה|גליל|עמוד|חרוט|פירמידה|כדור|טבעת)\s*\|/;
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
  // שורות שמתחילות חלק חדש: אם ציור SVG לא נסגר עד אליהן, הוא נחתך
  const NEXT = /^\s*\**\s*(חפץ|רמז למקום|ש|שאלה|חדר|שלב|ציור החפץ|ציור החדר|דגם החפץ|מיקום|תליי?ה|עולם)\s*[:：]/;
  function headers(text) {
    const H = {}, R = {}, out = [], marks = [], bad = [];
    let stage = '', pend = '', pendW = '', seenQ = false, pendImg = '', pendName = '', pendXY = null, cap = null, pendMount = '', pendModel = null, pendBad = '', inModel = false;
    const room = () => (R[stage] = R[stage] || {});
    const mark = extra => {
      // דגם בלי ציור (או ציור שנחתך): מציירים את החפץ מהדגם
      const model = Olamot.modelOk(pendModel);
      if (!pendImg && model) pendImg = Olamot.svgUrl(Olamot.modelSvg(model));
      else if (pendBad) bad.push(pendBad);
      marks.push(Object.assign({ kind: pend, where: pendW, oimg: pendImg, oname: pendName, xy: pendXY, omodel: pendImg ? model : null, omount: pendMount }, extra || {}));
      pend = pendW = pendImg = pendName = pendBad = pendMount = ''; pendXY = pendModel = null;
    };
    // ציור (SVG) של החדר או של החפץ: אוספים שורות עד </svg>
    function endCap(ok) {
      const u = ok ? Olamot.svgUrl(cap.buf.join('\n')) : '';
      if (cap.room) { if (u) room().bg = u; else bad.push('ציור החדר' + (stage ? ' (' + stage + ')' : '')); }
      else { pendImg = u; pendBad = u ? '' : 'ציור החפץ' + (pendName ? ' (' + pendName + ')' : ''); }
      cap = null;
    }
    // ציור שהגיע עם &lt; ו-&#34; במקום < ו-" (כשמעתיקים מדף אינטרנט): מחזירים לסימנים הרגילים
    const unent = t => /&lt;|&#34;|&quot;/.test(t) ? t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#34;|&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&') : t;
    String(text || '').replace(/\r/g, '').split('\n').map(unent).forEach(raw => {
      if (cap) {
        const t = raw.trim();
        if (!cap.open && t && !/^(<|```|<!--)/.test(t) || cap.open && NEXT.test(raw)) endCap(false);
        else { cap.buf.push(raw); if (/<svg[\s>]/i.test(raw)) cap.open = true; if (/<\/svg>/i.test(raw)) endCap(true); return; }
      }
      if (/^\s*```/.test(raw)) return;
      // שורות הדגם: כל צורה בשורה משלה, עד השורה הראשונה שאינה צורה
      if (inModel) {
        if (SHAPE_LINE.test(raw)) { const o = Olamot.modelLine(raw); if (o && pendModel.length < 16) pendModel.push(o); return; }
        if (!raw.trim() || /^\s*\(/.test(raw)) return;
        inModel = false;
      }
      const l = raw.replace(/\*\*/g, '').trim();
      const kv = /^([^:：✓✔✗✘]{1,16}?)\s*[:：]\s*(.*)$/.exec(l);
      if (kv) {
        const k = clean(kv[1]), v = kv[2].trim();
        if (/^(ציור החדר|ציור החפץ|ציור הרקע)$/.test(k)) {
          cap = { room: k !== 'ציור החפץ', buf: [v], open: /<svg[\s>]/i.test(v) };
          if (/<\/svg>/i.test(v)) endCap(true);
          return;
        }
        if (/^(דגם החפץ|דגם|דגם בתלת מימד|תלת מימד)$/.test(k)) { pendModel = []; inModel = true; const o = Olamot.modelLine(v); if (o) pendModel.push(o); return; }
        if (/^(תליי?ה|איך תלוי)$/.test(k)) { pendMount = /תקרה/.test(v) ? 'ceil' : /קיר/.test(v) ? 'wall' : ''; return; }
        if (/^(מיקום|מיקום החפץ)$/.test(k)) { const m = /(\d{2,4})\D+(\d{2,4})/.exec(v); if (m) pendXY = [Math.max(80, Math.min(1520, +m[1])), Math.max(180, Math.min(840, +m[2]))]; return; }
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
        if (k === 'חפץ') { inModel = false; pend = kindOfName(v); pendName = v.replace(/\(.*?\)/g, '').trim().slice(0, 30); return; }
        if (/^(מנעול|סוג המנעול|סוג מנעול)$/.test(k)) { room().lock = lockOf(v); return; }
        if (/^(מילת קוד|מילת הקוד|מילה סודית)$/.test(k)) { room().word = v; return; }
        if (/^(מפתח|חפץ נעול)$/.test(k)) { room().key = yes(v); return; }
        if (/^(חידות בכל משחק|מאגר)$/.test(k)) { const n = parseInt(v.replace(/[^\d]/g, ''), 10); room().pick = n >= 1 && n <= MAXP ? n : 0; return; }
        if (/^(סרטון|סרטון פתיחה)$/.test(k)) { H.video = v; return; }
        if (/^(רמה|רמת הקושי לתלמידים)$/.test(k)) { H.level = /קש/.test(v) ? 3 : /בינו/.test(v) ? 2 : /קל/.test(v) ? 1 : 0; return; }
        if (/^(צלילי רקע|צלילים)$/.test(k)) { H.ambient = !/^(לא|בלי|אין)/.test(clean(v)); return; }
        // סוגי חידות נוספים: מילה מבולבלת, נכון או לא, השלמה
        const CG = /^(צופן גימטריה|צופן מספרים|גימטריה)$/.test(k);
        const TQ = /^(אותיות|מילה מבולבלת|ערבוב אותיות)$/.test(k) ? 'scramble' : /^(נכון או לא|נכון או לא נכון)$/.test(k) ? 'tf' : /^(השלמה|השלם|השלימו|השלמת משפט)$/.test(k) ? 'cloze' : CG || /^(צופן|צופן אתבש|אתבש)$/.test(k) ? 'cipher' : '';
        if (TQ) {
          seenQ = true; mark({ t: TQ, c: CG ? 'gem' : '' });
          out.push(`ש: ⟦${marks.length - 1}⟧ ${v || (TQ === 'scramble' ? 'סדרו את האותיות למילה הנכונה' : TQ === 'cipher' ? 'פענחו את הצופן' : '')}`); return;
        }
      }
      if (QSTART.test(l)) {
        seenQ = true;
        if (pend || pendW || pendImg || pendXY || pendModel) { mark(); out.push(l.replace(QSTART, `$1 ⟦${marks.length - 1}⟧ `)); return; }
      }
      out.push(raw);
    });
    if (cap) endCap(cap.open && /<\/svg>/i.test(cap.buf.join('\n')));
    return { body: out.join('\n'), H, R, marks, bad };
  }
  // שורות הכותרת משנות את הטופס רק כשהן עצמן השתנו, כדי לא לדרוס מה שהמורה כתב בטופס
  function applyHeaders(H) {
    const old = S.hdr || {}; let ch = false;
    Object.keys(H).forEach(k => { if (H[k] !== old[k]) { S[k] = H[k]; ch = true; } });
    S.hdr = H;
    if (ch) fillFields();
  }
  function applyRooms(R) {
    S.rooms.forEach(r => { const x = R[r.name]; if (x) Object.assign(r, x); });
  }

  let S = blank(), P = [], skipped = [], badDraw = [];

  function blank() {
    return { id: 'r' + Date.now(), title: '', nose: '', kitot: [], story: '', minutes: 0, music: '', view: '2d', mode: 'hunt', end: '', ambient: true, video: '', endVideo: '', level: 0, wk: 1, parasha: [], moed: [], hdr: {}, rhdr: '{}', text: '', rooms: [{ name: '', world: W[0].id, text: '' }], assign: [], site: null };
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
  function retype(c, t, how) {
    const p = c.p;
    if (t === 'tf' && (p.t === 'short' || p.t === 'mc')) {
      const a = p.t === 'mc' ? p.ans[p.ok] : String(p.ans[0]).split('/')[0];
      c.p = { t: 'mc', q: p.q, ans: ['נכון', 'לא נכון'], ok: /^(לא|שקר|שגוי|false)/.test(clean(a)) ? 1 : 0 };
    } else if (t === 'scramble' && p.t === 'short') {
      const w = String(p.ans[0]).split('/')[0].replace(/[֑-ׇ]/g, '').trim(), n = lettersOf(w).length;
      if (n < 2 || n > 14 || !/^[א-ת ]+$/.test(w)) { c.p = null; c.why = 'במילה מבולבלת צריך מילה בעברית, של 2 עד 14 אותיות'; return; }
      c.p = { t: 'scramble', q: p.q, ans: [w] };
    } else if (t === 'cipher' && p.t === 'short') {
      // צופן: אתב"ש, או גימטריה (how = 'gem')
      const w = String(p.ans[0]).split('/')[0].replace(/[֑-ׇ]/g, '').replace(/["'״׳]/g, '').trim(), n = lettersOf(w).length;
      if (n < 2 || n > 16 || !/^[א-ת ]+$/.test(w)) { c.p = null; c.why = 'בצופן צריך מילה בעברית (או שתיים), של 2 עד 16 אותיות'; return; }
      c.p = { t: 'cipher', q: p.q, ans: [w] };
      if (how === 'gem') c.p.c = 'gem';
    }
  }

  // כשהחומר משתנה, הסימונים של כל חידה (מקום, חפץ, רמז, אזור בתמונה) נשמרים לפי נוסח השאלה
  let PS = null;
  function restoreMeta(prev) {
    const used = new Set();
    P.forEach((x, i) => {
      const key = x.p.q + '|' + x.stage, j = prev.findIndex((e, n) => !used.has(n) && e[0] === key && e[1]);
      if (j < 0) return; used.add(j);
      const m = Object.assign({}, prev[j][1]); delete m.o; Object.assign(S.meta[i], m);
    });
  }
  function reparse(auto) {
    const prev = PS === S && Array.isArray(S.meta) ? P.map((x, i) => [x.p.q + '|' + x.stage, S.meta[i]]) : [];
    PS = S;
    const h = headers(S.text);
    applyHeaders(h.H);
    P = []; skipped = []; badDraw = h.bad;
    parseQuestions(h.body).forEach(q => {
      const mk = h.marks[+((/⟦(\d+)⟧/.exec(q.q) || [])[1])] || {}, kind = mk.kind || '', c = conv(q);
      if (c.p && mk.t) retype(c, mk.t, mk.c);
      if (c.p) {
        const x = { p: c.p, stage: q.stage || '', kind: Olamot.KINDS.includes(kind) ? kind : '', where: mk.where || '' };
        // חפץ שהבינה המלאכותית ציירה
        if (Olamot.ownOk(mk.oimg)) Object.assign(x, { kind: 'own', oimg: mk.oimg, oname: mk.oname || '' }, mk.omodel ? { omodel: mk.omodel } : {}, mk.omount ? { omount: mk.omount } : {});
        if (mk.xy) x.xy = mk.xy;
        P.push(x);
      }
      else skipped.push({ q: String(q.q || '').replace(/⟦\w+⟧\s*/g, ''), why: c.why });
    });
    const rebuild = auto || S.assign.length !== P.length;
    if (rebuild) { autoRooms(); restoreMeta(prev); }
    const rj = JSON.stringify(h.R);
    if (rebuild || rj !== S.rhdr) applyRooms(h.R);
    S.rhdr = rj;
    if (!Array.isArray(S.meta) || S.meta.length !== P.length) { resetMeta(); restoreMeta(prev); }
  }
  // לכל חידה: o = הסדר בחדר, kind = איזה חפץ, x/y = מקום שהמורה גרר (אחרת המקום הרגיל)
  function resetMeta() { S.meta = P.map((x, i) => ({ o: i })); }
  const inRoom = k => P.map((x, i) => i).filter(i => S.assign[i] === k).sort((a, b) => S.meta[a].o - S.meta[b].o);

  function newRoom(k, name) { return { name: name || '', world: W[k % W.length].id, text: '' }; }

  // "שלב:" בחומר = חדר. בלי שלבים: מחלקים את החידות שווה בשווה
  function autoRooms() {
    const stages = [];
    P.forEach(x => { if (x.stage && !stages.includes(x.stage)) stages.push(x.stage); });
    if (stages.length) {
      const old = S.rooms;
      S.rooms = stages.slice(0, MAXR).map((st, k) => Object.assign(newRoom(k), old[k] || {}, { name: st }));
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

  // הנתונים שהנגן (bricha.html) מקבל.
  // all = לעריכה ביוצר: גם חדרים ריקים, מקומות שעוד לא סומנו, תמונה של חדר שחזר לעולם מצויר, והשם כמו שהוא
  function data(all) {
    return {
      v: 1, wk: S.wk ? 1 : undefined, title: all ? S.title : S.title.trim() || 'חדר בריחה', nose: S.nose, parasha: tagList(S.parasha, PARASHOT).length ? tagList(S.parasha, PARASHOT) : undefined, moed: tagList(S.moed, MOADIM).length ? tagList(S.moed, MOADIM) : undefined, level: S.level >= 1 && S.level <= 3 ? S.level : undefined,
      video: all ? S.video || undefined : ytOk(S.video) ? S.video.trim() : undefined, endVideo: all ? S.endVideo || undefined : ytOk(S.endVideo) ? S.endVideo.trim() : undefined,
      kitot: S.kitot, story: all ? S.story : S.story.trim(), minutes: Math.max(0, Math.min(120, +S.minutes || 0)), music: musicVal(S.music), view: S.view === '3d' ? '3d' : '2d', mode: S.mode === 'easy' ? 'easy' : 'hunt', end: all ? String(S.end || '') : String(S.end || '').trim(), ambient: S.ambient === false ? false : undefined, viewLock: S.viewLock ? true : undefined,
      rooms: S.rooms.map((r, k) => {
        const list = all ? inRoom(k) : inRoom(k).slice(0, MAXB), pick = pickOf(r, list.length), lock = LOCKS.some(x => x[0] === r.lock) && r.lock !== 'digits' ? r.lock : undefined;
        // ציור חופשי: רק מקומות שסומנו נכנסים. smap = המספר החדש של כל מקום (בשביל "צריך חפץ")
        const smap = {};
        const spots = all ? (r.spots || []).map((sp, j) => { smap[j] = j; return Object.assign({}, sp); })
          : r.free ? (r.spots || []).map((sp, j) => [sp, j]).filter(x => Olamot.AREA.ok(x[0].a) && SPOT[x[0].act]).map(([sp, j], n) => { smap[j] = n; return spotOut(sp); }) : [];
        const out = { name: all ? r.name : r.name.trim() || Olamot.byId(r.world).name, world: r.world, text: all ? r.text : r.text.trim(), seq: !!r.seq, door: r.door || undefined, lock, word: lock === 'letters' && String(r.word || '').trim() ? String(r.word).trim() : undefined, key: r.key && pick >= 2 ? true : undefined, pick: pick < list.length ? pick : undefined,
          bg: (all || !r.free) && Olamot.bgOk(r.bg) ? r.bg : undefined,
          free: r.free ? true : undefined, img: (all || r.free) && r.img ? r.img : undefined, doorArea: (all || r.free) && Olamot.AREA.ok(r.doorArea) ? r.doorArea : undefined, spots: spots.length ? spots : undefined,
          decoys: Array.isArray(r.decoys) && r.decoys.length ? r.decoys.slice(0, 12) : undefined,
          puzzles: list.map((i, j) => puzzleOut(i, r.free || all ? smap : null, j)) };
        if (all) { if (Array.isArray(r.objs)) out.objs = r.objs.slice(); if (Array.isArray(r.found) && r.found.length) out.found = r.found.map(x => Object.assign({}, x)); }
        return out;
      }).filter(r => all || r.puzzles.length)
    };
  }
  // כמה חידות בכל משחק: מה שהמורה בחר, ועד 6
  const pickOf = (r, n) => Math.min(n, MAXP, r.pick >= 1 ? r.pick : MAXP);

  // מוזיקה: '' = בלי. בחדרים ישנים היה true/false
  const musicVal = v => v === true ? 'shaket' : ['shaket', 'mistori', 'sameach', 'metach'].includes(v) ? v : '';
  const ytOk = u => /(?:youtu\.be\/|[?&]v=|embed\/|shorts\/)[\w-]{11}/.test(String(u || ''));
  function spotOut(sp) {
    const o = { a: sp.a, act: sp.act }, t = f => String(sp[f] || '').trim();
    if (sp.act === 'room') o.to = +sp.to || 1;
    else if (sp.act === 'item') { o.icon = t('icon') || '🎒'; o.name = t('name') || 'חפץ'; if (t('text')) o.text = t('text'); }
    else { if (t('title')) o.title = t('title'); if (t('text')) o.text = t('text'); if (sp.act === 'video' && ytOk(sp.url)) o.url = t('url'); }
    return o;
  }
  // החפץ שהתבנית קבעה למקום j בחדר (אם המורה לא בחר חפץ אחר)
  const objOf = (k, j) => { const o = ((S.rooms[k] || {}).objs || [])[j]; return Olamot.KINDS.includes(o) ? o : ''; };
  // התמונה והשם של "חפץ משלי": מה שהמורה העלה, או מה שהבינה המלאכותית ציירה
  const oimgOf = i => Olamot.ownOk(S.meta[i].oimg) ? S.meta[i].oimg : P[i].oimg || '';
  const onameOf = i => String(S.meta[i].oname || (Olamot.ownOk(S.meta[i].oimg) ? '' : P[i].oname) || '');
  // הדגם בתלת־מימד הולך עם התמונה שלו: תמונה אחרת שהמורה העלה = בלי דגם
  const omodelOf = i => Olamot.ownOk(S.meta[i].oimg) ? Olamot.modelOk(S.meta[i].omodel) : Olamot.modelOk(P[i].omodel);
  // איפה עומד "חפץ משלי": רצפה (ריק), קיר או תקרה
  const omountOf = i => { const m = S.meta[i].omount != null ? S.meta[i].omount : Olamot.ownOk(S.meta[i].oimg) ? '' : P[i].omount; return m === 'wall' || m === 'ceil' ? m : ''; };
  function puzzleOut(i, smap, j) {
    const m = S.meta[i], p = Object.assign({}, P[i].p);
    if (m.after > 0) p.after = m.after;
    if (smap && Olamot.AREA.ok(m.area)) p.area = m.area;
    if (smap && m.needs >= 0 && smap[m.needs] != null) p.needs = smap[m.needs];
    const own = m.kind === 'own' && Olamot.ownOk(m.oimg) || !m.kind && P[i].kind === 'own' && Olamot.ownOk(P[i].oimg);
    const kind = own ? 'own' : (m.kind !== 'own' && m.kind) || (P[i].kind !== 'own' && P[i].kind) || (j != null ? objOf(S.assign[i], j) : '');
    if (kind) p.kind = kind;
    if (own) { p.oimg = oimgOf(i); const on = onameOf(i).trim(); if (on) p.oname = on; const om = omodelOf(i); if (om) p.omodel = om; if (omountOf(i)) p.omount = omountOf(i); }
    const wh = String(m.where || P[i].where || '').trim(); if (wh) p.where = wh;
    ['m', 'pasuk'].forEach(f => { const t = String(m[f] || '').trim(); if (t) p[f] = t; });   // מראה מקום, והפסוק שמופיע אחרי הפתרון
    if (m.x != null) { p.x = Math.round(m.x); p.y = Math.round(m.y); }
    else if (P[i].xy) { p.x = P[i].xy[0]; p.y = P[i].xy[1]; }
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
        else if (p.t === 'cipher') out.push((p.c === 'gem' ? 'צופן גימטריה: ' : 'צופן: ') + (p.q || ''), '✓: ' + p.ans[0]);
        else if (p.t === 'short') out.push('ש: ' + p.q, '✓: ' + p.ans[0]);
        else if (p.t === 'match') out.push('התאמה: ' + (p.q || ''), ...p.pairs.map(x => x[0] + ' = ' + x[1]));
        else if (p.t === 'order') out.push('סדר: ' + (p.q || ''), ...p.items);
        out.push('');
      });
    });
    return out.join('\n').trim();
  }

  const okXY = a => Array.isArray(a) && typeof a[0] === 'number' && typeof a[1] === 'number' && isFinite(a[0]) && isFinite(a[1]);
  function loadData(d, extra, all) {
    if (!d || !Array.isArray(d.rooms)) throw new Error('זה לא קובץ של חדר בריחה');
    S = blank();
    S.wk = d.wk ? 1 : 0;   // חדר שנשמר לפני שהיו חפצים על הקיר: החפצים שנבחרים לבד נשארים כמו שהיו
    Object.assign(S, { title: String(d.title || ''), nose: NOSIM.includes(d.nose) ? d.nose : '', kitot: Array.isArray(d.kitot) ? d.kitot.filter(k => KITOT.includes(k)) : [], story: String(d.story || ''), minutes: +d.minutes || 0, music: musicVal(d.music), view: d.view === '3d' ? '3d' : '2d', mode: d.mode === 'hunt' ? 'hunt' : 'easy', end: String(d.end || ''), ambient: d.ambient !== false, video: String(d.video || ''), endVideo: String(d.endVideo || ''), level: +d.level || 0, viewLock: !!d.viewLock, parasha: tagList(d.parasha, PARASHOT), moed: tagList(d.moed, MOADIM) });
    const rooms = d.rooms.filter(r => r && Array.isArray(r.puzzles) && (all || r.puzzles.length)).slice(0, MAXR).map(r => Object.assign({}, r, { puzzles: all ? r.puzzles.slice() : r.puzzles.slice(0, MAXB) }));
    S.text = serialize({ rooms });
    S.rooms = rooms.length ? rooms.map((r, k) => Object.assign({ name: String(r.name || ''), world: Olamot.byId(r.world).id, text: String(r.text || ''), seq: !!r.seq, lock: lockOf(r.lock === 'letters' ? 'אות' : r.lock === 'colors' ? 'צבע' : r.lock === 'arrows' ? 'חץ' : ''), word: String(r.word || ''), key: !!r.key, pick: +r.pick || 0 }, okXY(r.door) ? { door: r.door.slice(0, 2) } : {}, Array.isArray(r.decoys) ? { decoys: r.decoys.filter(x => Olamot.KINDS.includes(x)).slice(0, 12) } : {}, Olamot.bgOk(r.bg) ? { bg: r.bg } : {},
      r.free || all ? { free: r.free ? true : undefined, img: /^data:image\//.test(r.img || '') ? r.img : undefined, doorArea: Olamot.AREA.ok(r.doorArea) ? r.doorArea : undefined, spots: (r.spots || []).filter(sp => sp && (all || Olamot.AREA.ok(sp.a)) && SPOT[sp.act]).slice(0, 12).map(sp => Object.assign({}, sp)) } : {},
      all && Array.isArray(r.objs) ? { objs: r.objs.slice() } : {}, all && Array.isArray(r.found) ? { found: r.found.filter(x => x && Olamot.AREA.ok(x.a)).slice(0, 12) } : {})) : [newRoom(0)];
    S.meta = [];
    rooms.forEach((r, k) => r.puzzles.forEach(p => { S.assign.push(k); S.meta.push(Object.assign({ o: S.meta.length }, Olamot.KINDS.includes(p.kind) ? { kind: p.kind } : p.kind === 'own' && Olamot.ownOk(p.oimg) ? Object.assign({ kind: 'own', oimg: p.oimg, oname: String(p.oname || '').slice(0, 30) }, Olamot.modelOk(p.omodel) ? { omodel: Olamot.modelOk(p.omodel) } : {}, p.omount ? { omount: p.omount } : {}) : {}, p.where ? { where: String(p.where) } : {}, p.m ? { m: String(p.m).slice(0, 60) } : {}, p.pasuk ? { pasuk: String(p.pasuk).slice(0, 400) } : {}, okXY([p.x, p.y]) ? { x: p.x, y: p.y } : {},
      p.after > 0 ? { after: +p.after } : {}, Olamot.AREA.ok(p.area) ? { area: p.area } : {}, p.needs >= 0 ? { needs: +p.needs } : {})); }));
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
    $('f-vlock').checked = !!S.viewLock;
    $('f-video').value = S.video || ''; $('f-video2').value = S.endVideo || '';
    $('f-level').querySelectorAll('[data-l]').forEach(b => b.classList.toggle('on', +b.dataset.l === (+S.level || 0)));
    kitot(); tags();
  }
  function fill() { fillFields(); $('material').value = S.text; }
  // פרשה ומועד: בוחרים מהרשימה, ומוחקים ב-✕
  function tags() {
    [['parasha', PARASHOT, '📖 הוספת פרשה'], ['moed', MOADIM, '🗓️ הוספת חג או מועד']].forEach(([f, all, lbl]) => {
      const cur = tagList(S[f], all);
      $('t-' + f).innerHTML = cur.map(x => `<button type="button" class="chip on" data-tag="${f}" data-v="${esc(x)}" aria-label="להסיר ${esc(x)}">${esc(x)} ✕</button>`).join('') +
        `<select data-add="${f}" aria-label="${lbl}"><option value="">${lbl}</option>${all.filter(x => !cur.includes(x)).map(x => `<option>${esc(x)}</option>`).join('')}</select>`;
    });
  }
  function kitot() {
    $('f-kitot').innerHTML = KITOT.map(k => `<button type="button" class="chip${S.kitot.includes(k) ? ' on' : ''}" data-k="${k}">${k}'</button>`).join('');
  }

  const thumbs = {};
  // רקע שהבינה המלאכותית ציירה (תמונה בלבד)
  const bgImg = u => `<image href="${u}" x="0" y="0" width="1600" height="900" preserveAspectRatio="xMidYMid slice"/>`;
  const hasBg = r => !r.free && Olamot.bgOk(r.bg);
  const thumb = w => thumbs[w.id] || (thumbs[w.id] = w.bg() + Olamot.door(w.door, w.doorAt[0], w.doorAt[1]));

  // היוצר העצמי: לשוניות החדרים, ההגדרות של החדר הנוכחי בסרגל, והחדר עצמו על המסך הגדול
  let cur = 0;
  function render() {
    cur = Math.max(0, Math.min(cur, S.rooms.length - 1));
    $('roomsN').textContent = S.rooms.length;
    $('roomsMinus').disabled = S.rooms.length <= 1; $('roomsPlus').disabled = S.rooms.length >= MAXR;
    const n = P.length;
    say('parseMsg', S.text.trim() ? (n ? `✓ נמצאו ${n} חידות` + (skipped.length ? `, ו-${skipped.length} שלא ייכנסו (פירוט למטה)` : '') : 'לא נמצאו חידות. בדקו את הפורמט בהסבר למעלה.') : '', n ? 'ok' : 'bad');
    renderWarn();
    $('roomTabs').innerHTML = S.rooms.map((r, k) => `<button type="button" data-room="${k}" class="${k === cur ? 'on' : ''}" title="${esc(r.name || Olamot.byId(r.world).name)}">${r.free ? '🖼️' : Olamot.byId(r.world).icon} ${esc(String(r.name || 'חדר ' + (k + 1)).slice(0, 22))} <small>(${inRoom(k).length})</small></button>`).join('') +
      (S.rooms.length < MAXR ? '<button type="button" class="add" data-room="add" title="חדר נוסף">➕ חדר</button>' : '');
    roomBox();
    RoomEd.open(cur);
  }
  // רשימת העולמות: המוכנים, ואחריהם החדשים (bricha-tosafot.js)
  const worldOpts = sel => {
    const opt = o => `<option value="${o.id}"${o.id === sel ? ' selected' : ''}>${o.icon} ${esc(o.name)}</option>`;
    const a = W.filter(w => !w.extra), b = W.filter(w => w.extra && !w.pic), c = W.filter(w => w.pic);
    return b.length ? `<optgroup label="עולמות">${a.map(opt).join('')}</optgroup><optgroup label="עוד עולמות">${b.map(opt).join('')}</optgroup>${c.length ? `<optgroup label="📖 מקומות מהפרשות">${c.map(opt).join('')}</optgroup>` : ''}` : W.map(opt).join('');
  };
  function roomBox() {
    const k = cur, r = S.rooms[k], w = Olamot.byId(r.world), mine = inRoom(k), len = Math.min(mine.length, MAXB), per = pickOf(r, len), bank = per < len;
    const pickOpts = `<option value="">${len > MAXP ? `${MAXP} מתוך ${len}, באקראי` : `כל ה-${len}`}</option>` + [2, 3, 4, 5, 6].filter(v => v < Math.min(len, MAXP + 1) && v !== (len > MAXP ? MAXP : len)).map(v => `<option value="${v}"${r.pick === v ? ' selected' : ''}>${v} מתוך ${len}, באקראי</option>`).join('');
    $('roomBox').innerHTML = `<div class="room rb" data-k="${k}">
      <label>שם החדר</label><input type="text" data-f="name" value="${esc(r.name)}" placeholder="${esc(w.name)}" maxlength="50">
      <label>🖼️ איך החדר בנוי</label><select data-f="free"><option value="">🎨 עולם מצויר עם חפצים</option><option value="1"${r.free ? ' selected' : ''}>🖼️ תמונה משלי: מעלים תמונה ומסמנים עליה מקומות</option></select>
      ${r.free ? '<small>חדר עם תמונה משלכם מוצג לתלמידים תמיד בדו־מימד.</small>' : `<label>🌍 העולם</label><select data-f="world">${worldOpts(r.world)}</select>`}
      ${hasBg(r) ? `<div class="red-row"><span class="tag">🎨 ציור מה-AI</span><button type="button" data-nobg="${k}">בלי הציור</button></div>` : ''}
      <label>משפט כשנכנסים לחדר <small>(לא חובה)</small></label><input type="text" data-f="text" value="${esc(r.text)}" placeholder="למשל: הדלת נסגרה מאחוריכם..." maxlength="200">
      <div class="room-opts" style="margin-top:8px">
        <label>🔐 מנעול בדלת: <select data-f="lock">${LOCKS.map(x => `<option value="${x[0]}"${(r.lock || 'digits') === x[0] ? ' selected' : ''}>${x[1]}</option>`).join('')}</select></label>
        ${r.lock === 'letters' ? `<input type="text" data-f="word" value="${esc(r.word || '')}" maxlength="14" placeholder="מילת קוד: ${per} אותיות (לא חובה)" aria-label="מילת קוד">` : ''}
        <label class="check"><input type="checkbox" data-f="key"${r.key ? ' checked' : ''}${per < 2 ? ' disabled' : ''}> 🗝️ חפץ נעול ומפתח</label>
        ${len > 2 ? `<label>🎲 חידות בכל משחק: <select data-f="pick">${pickOpts}</select></label>` : ''}
      </div>
      <div class="red-row" style="margin-top:8px">${bank ? '<span class="tag">🎲 מאגר</span>' : ''}${r.seq ? '<span class="tag">✨ חפץ אחרי חפץ</span>' : ''}
        ${S.rooms.length > 1 ? `<button type="button" data-rmove="-1"${k ? '' : ' disabled'} title="החדר יבוא קודם">→ להקדים</button><button type="button" data-rmove="1"${k < S.rooms.length - 1 ? '' : ' disabled'} title="החדר יבוא אחר כך">לאחר ←</button><button type="button" data-rdel="${k}">🗑️ מחיקת החדר</button>` : ''}</div>
    </div>`;
  }
  // כמה חידות כבר סומנו בתמונה
  function freeDone(k) { const L = inRoom(k).slice(0, MAXB), n = L.filter(i => Olamot.AREA.ok(S.meta[i].area)).length; return n === L.length ? '✓ כל החידות סומנו בתמונה' : `סומנו ${n} מתוך ${L.length} חידות`; }
  function renderWarn() {
    const n = P.length, warns = skipped.map(x => `<li>"${esc(String(x.q).slice(0, 60))}": ${esc(x.why)}</li>`)
      .concat(badDraw.map(b => `<li>🎨 ${esc(b)}: הציור לא נקרא (קוד SVG שלא נגמר או לא תקין). החידה נכנסה עם חפץ רגיל. אפשר לבקש מהבינה המלאכותית לצייר אותו שוב.</li>`));
    S.rooms.forEach((r, k) => {
      const c = S.assign.filter(a => a === k).length, per = pickOf(r, Math.min(c, MAXB));
      if (c > MAXB) warns.push(`<li>בחדר ${k + 1} יש ${c} חידות. במאגר של חדר נכנסות עד 12: העבירו חידות לחדר אחר או הוסיפו חדר.</li>`);
      if (!c && n) warns.push(`<li>חדר ${k + 1} ריק, ולכן לא יופיע.</li>`);
      const wl = lettersOf(r.word).length;
      if (c && r.free && inRoom(k).slice(0, MAXB).some(i => !Olamot.AREA.ok(S.meta[i].area))) warns.push(`<li>בחדר ${k + 1} (ציור חופשי) יש חידות שעוד לא סומנו בתמונה. הן יופיעו בריבוע במקום הרגיל.</li>`);
      if (c && r.lock === 'letters' && wl && wl !== per) warns.push(`<li>בחדר ${k + 1} מילת הקוד "${esc(r.word)}" צריכה להיות בת ${per} אותיות, כמו מספר החידות בכל משחק. אחרת האותיות בקוד יהיו אקראיות.</li>`);
    });
    $('warn').innerHTML = warns.length ? `<div class="warn"><b>⚠️ שימו לב:</b><ul>${warns.join('')}</ul></div>` : '';
  }
  function pzRow(i, k, j, n) {
    const p = P[i].p, t = tOf(p);
    const a = t === 'tf' ? '✓ ' + p.ans[p.ok] : p.t === 'mc' ? '✓ ' + p.ans[p.ok] + ' · ' + (p.ans.length - 1) + ' שגויות' : p.t === 'short' || p.t === 'scramble' || p.t === 'cipher' ? '✓ ' + p.ans[0] + (p.t === 'cipher' ? (p.c === 'gem' ? ' · גימטריה' : ' · אתב"ש') : '') : p.t === 'match' ? p.pairs.length + ' זוגות' : p.items.length + ' שורות';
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
      : '<div class="empty">עוד אין חדרים שמורים.</div>';
    $('mineTop').textContent = '🗂️ החדרים שלי' + (list.length ? ' (' + list.length + ')' : '');
    cloudLine();
  }
  /* ---------- ענן: האם מחוברים, וכניסה ---------- */
  const inCloud = () => { try { return !!(localStorage.getItem('otzar_anan_kod') || '').trim(); } catch (e) { return false; } };
  function bar() { try { return parent !== window && parent.OtzarBar ? parent.OtzarBar : window.OtzarBar; } catch (e) { return null; } }
  function cloudLine() {
    const on = inCloud(), b = bar();
    document.querySelectorAll('[data-cloudline]').forEach(x => {
      x.classList.toggle('on', on);
      x.innerHTML = on ? '<span>☁️ <b>אתם מחוברים לענן.</b> כל חדר ששומרים נשמר גם שם, ונפתח בכל מחשב שנכנסים בו עם אותו קוד.</span>'
        : '<span>💻 <b>החדרים נשמרים רק במחשב הזה.</b> כדי שיישמרו גם בענן וייפתחו בכל מחשב, נכנסים לענן.</span>' + (b && b.cloud ? '<button type="button" class="btn small" data-knisa>☁️ כניסה לענן</button>' : '');
    });
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-knisa]')) { const b = bar(); if (b && b.cloud) b.cloud(); } });
  // נכנסו לענן (או התנתקו), או הגיעו חדרים מהמחשב השני
  window.addEventListener('storage', e => { if (e.key === 'otzar_anan_kod') cloudLine(); if (e.key === LS) mine(); });

  /* ---------- החדר שבעבודה לא הולך לאיבוד ---------- */
  const hasWork = () => !!(S.text.trim() || S.story.trim() || S.rooms.some(r => r.img));
  function unsaved() { const x = lsGet(LS, []).find(x => x.S.id === S.id); return hasWork() && !(x && JSON.stringify(x.S) === JSON.stringify(S)); }
  // לפני שפותחים חדר אחר במקומו: שומרים את החדר שבעבודה ב"החדרים שלי". false = לא הצליח, ולכן לא ממשיכים
  function keepWork() {
    if (!unsaved() || saveLocal(true)) return true;
    toast('⚠️ אין מקום בדפדפן לשמור את החדר שבעבודה, ולכן לא פתחתי חדר אחר. שמרו אותו כקובץ ("שמירה ושיתוף"), או מחקו חדרים ישנים.', 9000);
    return false;
  }
  function saveLocal(silent) {
    const list = lsGet(LS, []).filter(x => x.S.id !== S.id);
    const now = new Date();
    list.unshift({ S, d: now.toLocaleDateString('he-IL') + ' ' + now.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) });
    const ok = lsSet(LS, list.slice(0, 60));
    mine();
    if (!silent) say('saveMsg', ok ? '✓ נשמר במחשב הזה. החדר מופיע בלשונית "📂 העלאה מהמחשב", ב"החדרים שלי".' : 'לא הצלחתי לשמור בדפדפן. אפשר להוריד את קובץ החדר.', ok ? 'ok' : 'bad');
    return ok;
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
    if (!d.rooms.length) { toast('עוד אין חידות. מוסיפים חידה בכפתור "➕ חידה חדשה".'); return null; }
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
    const tags = (d.parasha ? ['parasha: ' + JSON.stringify(d.parasha)] : []).concat(d.moed ? ['moed: ' + JSON.stringify(d.moed)] : []);
    return ['---', 'title: ' + JSON.stringify(noLiquid(d.title)), 'nose: ' + JSON.stringify(d.nose), 'kitot: ' + JSON.stringify(d.kitot), ...tags, 'icon: 🗝️', 'sug: חדר בריחה',
      `file: /kelim/files/bricha.html?room=/kelim/files/bricha/${slug}.json`, 'date: ' + date, '---', body, ''].join('\n');
  }
  async function siteSave() {
    if (window.Ai && !Ai.guard('bricha')) return;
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

  /* ---------- עריכת החדר: גרירת חפצים ודלת, סוג החפץ, סדר, "חפץ אחרי חפץ", וציור חופשי על תמונה ---------- */
  const SPOT = { info: 'ℹ️ מידע (טקסט)', video: '▶️ סרטון קצר (יוטיוב)', item: '🎒 חפץ שנכנס לתיק', room: '🚪 מעבר לחדר אחר' };
  const SPOT_IC = { info: 'ℹ️', video: '▶️', item: '🎒', room: '🚪' };
  const RoomEd = (function () {
    let k = -1, sel = -1, drag = null, tool = 'r', temp = null;
    const A = Olamot.AREA;
    const room = () => S.rooms[k], world = () => Olamot.byId(room().world);
    const free = () => !!room().free;
    const list = () => inRoom(k).slice(0, MAXB);
    // מאגר חידות: בכל משחק נבחרות חלק מהחידות, והחפצים עומדים במקומות הקבועים
    const per = () => pickOf(room(), list().length), isBank = () => per() < list().length;
    // חפץ שהמורה לא בחר: כמו בנגן, לפי נוסח השאלה (וחידה ישנה עם רמז למקום: החפץ הקבוע של העולם)
    const autoOf = j => Olamot.autoKinds(world().id, list().map(x => P[x].p.q || ''), !!S.wk)[j];
    const kindOf = (i, j) => (S.meta[i].kind === 'own' && !Olamot.ownOk(S.meta[i].oimg) ? '' : S.meta[i].kind) || (P[i].kind === 'own' && !Olamot.ownOk(P[i].oimg) ? '' : P[i].kind) || objOf(k, j) || (S.meta[i].where || P[i].where ? Olamot.kindsFor(world().id)[j % Olamot.kindsFor(world().id).length] : autoOf(j));
    // הרצפה, הקיר או התקרה, והמקום של כל החפצים בחדר (אותו חישוב כמו בנגן)
    const mountAt = (i, j) => Olamot.mountOf({ kind: kindOf(i, j), omount: omountOf(i) });
    const spotsAll = () => { const L = isBank() ? list().slice(0, per()) : list(), bank = isBank(); return Olamot.places(world(), L.map(mountAt), L.map(i => bank ? null : S.meta[i].x != null ? [S.meta[i].x, S.meta[i].y] : P[i].xy || null), room().door || world().doorAt); };
    const posOf = (i, j) => spotsAll()[j] || world().slots[j % world().slots.length];
    // חפצי הקיר והתקרה מצוירים קודם, ומה שעומד על הרצפה לפניהם
    const backFirst = L => L.map((i, j) => [i, j]).sort((a, b) => (mountAt(...a) ? 0 : 1) - (mountAt(...b) ? 0 : 1));
    const drawObj = (i, j, x, y, sc) => Olamot.object(kindOf(i, j), x, y, sc, '', oimgOf(i), mountAt(i, j), Olamot.bgOk(room().bg) ? {} : world());
    const clampXY = (x, y) => [Math.round(Math.max(80, Math.min(1520, x))), Math.round(Math.max(180, Math.min(840, y)))];
    const short = q => { q = String(q || ''); return q.length > 46 ? q.slice(0, 44) + '…' : q; };
    const spots = () => (room().spots = room().spots || []);
    const itemSpots = () => spots().map((sp, j) => [sp, j]).filter(x => x[0].act === 'item');

    // מציגים את החדר על המסך הגדול. כשחוזרים לאותו חדר, הבחירה נשארת
    let lastK = -1, lastFree = null;
    function open(n) {
      k = n;
      if (n !== lastK || free() !== lastFree) { sel = -1; temp = null; }
      lastK = n; lastFree = free();
      if (free() && (sel === -1 || sel == null || typeof sel === 'number')) sel = firstEmpty();
      if (!free() && typeof sel !== 'number') sel = -1;
      bg(); both();
    }
    function bg() { const r = room(); $('redBg').innerHTML = free() && r.img ? `<image href="${r.img}" x="0" y="0" width="1600" height="900" preserveAspectRatio="xMidYMid slice"/>` : !free() && Olamot.bgOk(r.bg) ? bgImg(r.bg) : world().bg(); }

    /* --- ציור חופשי --- */
    // מה מסמנים: 'p:<מספר חידה>' / 'd' (הדלת) / 's:<מספר מקום נוסף>'
    const areaOf = key => key === 'd' ? room().doorArea : key[0] === 'p' ? S.meta[+key.slice(2)].area : (spots()[+key.slice(2)] || {}).a;
    function setArea(key, a) {
      if (key === 'd') room().doorArea = a; else if (key[0] === 'p') S.meta[+key.slice(2)].area = a; else if (spots()[+key.slice(2)]) spots()[+key.slice(2)].a = a;
    }
    function firstEmpty() {
      const i = list().find(i => !A.ok(S.meta[i].area)); if (i != null) return 'p:' + i;
      if (!A.ok(room().doorArea)) return 'd';
      const j = spots().findIndex(sp => !A.ok(sp.a)); return j >= 0 ? 's:' + j : -1;
    }
    function areaG(key, a, label, col) {
      const b = A.box(a), x = (b[0] + b[2]) / 2, y = Math.max(34, b[1]);
      return `<g class="ed-area${sel === key ? ' sel' : ''}" data-key="${key}">${A.svg(a, 'ah')}<circle cx="${x}" cy="${y}" r="26" fill="${col}" stroke="#fff" stroke-width="4"/><text x="${x}" y="${y + 10}" text-anchor="middle" font-size="28" font-family="Assistant" font-weight="800" fill="#fff">${label}</text></g>`;
    }
    function drawFree() {
      let s = '';
      (room().found || []).forEach((f, j) => { if (A.ok(f.a)) { const b = A.box(f.a); s += `<g class="ed-found">${A.svg(f.a, 'ah')}<text x="${(b[0] + b[2]) / 2}" y="${Math.max(30, b[1] - 8)}" text-anchor="middle" font-size="26" font-family="Assistant" font-weight="800" fill="#3ddc84" stroke="#000" stroke-width="5" paint-order="stroke">🔍 ${esc(f.n)}</text></g>`; } });
      spots().forEach((sp, j) => { if (A.ok(sp.a)) s += areaG('s:' + j, sp.a, sp.act === 'item' ? esc(sp.icon || '🎒') : SPOT_IC[sp.act] || '•', '#7b5cd6'); });
      list().forEach((i, j) => { if (A.ok(S.meta[i].area)) s += areaG('p:' + i, S.meta[i].area, j + 1, '#b8892f'); });
      if (A.ok(room().doorArea)) s += areaG('d', room().doorArea, '🚪', '#5a3414');
      if (temp && temp.a) s += `<g class="ed-temp">${A.svg(temp.a, 'ah')}</g>`;
      else if (temp && temp.pts && temp.pts.length > 1) s += `<polyline class="ed-temp" points="${temp.pts.join(' ')}" fill="none"/>`;
      $('redObjs').innerHTML = s;
    }
    function sideFree() {
      const L = list(), r = room(), items = itemSpots(), has = key => A.ok(areaOf(key)) ? '<span class="ok">✓ מסומן</span>' : '<span class="no">⬚ עוד לא מסומן</span>';
      const clr = key => A.ok(areaOf(key)) ? `<button type="button" data-clear="${key}" title="למחוק את הסימון">🗑️</button>` : '';
      $('redSide').innerHTML = `
        <p class="tip" style="background:#f3ecff;border-color:#7b5cd6">✏️ <b>ציור חופשי:</b> בוחרים ברשימה למטה מה מסמנים, ואז מציירים על התמונה מקום שקוף. התלמיד לוחץ על המקום הזה.</p>
        <div class="fe-box"><b>🖼️ תמונת הרקע</b>
          <div class="red-row"><button type="button" id="feImg">📷 ${r.img ? 'החלפת תמונה' : 'העלאת תמונה'}</button>${r.img ? '<button type="button" id="feImgX">בלי תמונה</button>' : ''}</div>
          <small>${r.img ? 'התמונה שלכם.' : `בלי תמונה: הציור של "${esc(world().name)}".`} רק תמונה שעומדת בכללי נטפרי: בלי דמויות אדם.</small></div>
        <div class="fe-box"><b>הכלי לסימון:</b>
          <div class="fe-tools">${[['r', '▭ מלבן'], ['c', '◯ עיגול'], ['p', '✏️ ציור חופשי'], ['m', '✋ הזזה']].map(t => `<button type="button" class="chip${tool === t[0] ? ' on' : ''}" data-tool="${t[0]}">${t[1]}</button>`).join('')}</div>
          <small>${tool === 'p' ? 'מציירים קו מסביב למקום, בלי להרים את האצבע או העכבר.' : tool === 'm' ? 'גוררים מקום מסומן כדי להזיז אותו.' : tool === 'c' ? 'לוחצים במרכז וגוררים החוצה.' : 'לוחצים בפינה אחת וגוררים לפינה השנייה.'}</small></div>
        ${r.img ? `<div class="fe-box"><b>🔍 AI מזהה חפצים בתמונה</b><div class="red-row"><button type="button" id="feScan">🔍 לזהות חפצים בתמונה</button></div><small>ה-AI (ג'ימני פלאש) מסמן חפצים שרואים בתמונה. אחר כך מחברים כל חפץ לחידה. משתמש ביצירה אחת מהמכסה היומית.</small></div>` : ''}
        ${(r.found || []).length ? `<div class="red-list">${r.found.map((f, j) => `<div class="red-it found-it"><div class="head"><div>🔍 <b>${esc(f.n)}</b></div><span class="acts"><button type="button" data-fdel="${j}" title="להסיר">✕</button></span></div>
          <div class="red-row"><label>לחבר ל: <select data-fuse="${j}"><option value="">בחרו...</option>${L.map((i, m) => `<option value="p:${i}">חידה ${m + 1}</option>`).join('')}<option value="d">🚪 הדלת</option><option value="new">➕ חידה חדשה כאן</option><option value="info">ℹ️ מקום עם מידע</option></select></label></div></div>`).join('')}</div>` : ''}
        <div class="red-list">${L.map((i, j) => `<div class="red-it${sel === 'p:' + i ? ' sel' : ''}" data-pick="p:${i}">
          <div class="head"><div><b>${j + 1}.</b> ${ICON[tOf(P[i].p)] || ''} ${esc(short(P[i].p.q || TYPE[tOf(P[i].p)]))} ${has('p:' + i)}</div>${acts(i)}</div>
          <div class="red-row"><button type="button" data-up="${i}" aria-label="קודם"${j ? '' : ' disabled'}>▲</button><button type="button" data-down="${i}" aria-label="אחר כך"${j < L.length - 1 ? '' : ' disabled'}>▼</button>${clr('p:' + i)}
            ${j && S.mode === 'easy' && !isBank() ? `<label>🔒 נפתחת אחרי: <select data-after="${i}"><option value="0">—</option>${L.slice(0, j).map((x, m) => `<option value="${m + 1}"${S.meta[i].after === m + 1 ? ' selected' : ''}>חידה ${m + 1}</option>`).join('')}</select></label>` : ''}
            ${items.length && !isBank() ? `<label>🎒 צריך: <select data-needs="${i}"><option value="-1">—</option>${items.map(([sp, m]) => `<option value="${m}"${S.meta[i].needs === m ? ' selected' : ''}>${esc((sp.icon || '🎒') + ' ' + (sp.name || 'חפץ'))}</option>`).join('')}</select></label>` : ''}</div>
          ${S.mode === 'easy' ? '' : `<input type="text" class="red-where" data-where="${i}" maxlength="160" value="${esc(S.meta[i].where || P[i].where || '')}" placeholder="📜 רמז למקום בתמונה" aria-label="רמז למקום">`}</div>`).join('')}
          <div class="red-it door-it${sel === 'd' ? ' sel' : ''}" data-pick="d"><div><b>🚪 הדלת</b> ${has('d')} ${clr('d')}</div><small>לא חובה. בלי סימון יופיע כפתור "🚪 הדלת" למטה.</small></div>
          ${spots().map((sp, j) => `<div class="red-it spot-it${sel === 's:' + j ? ' sel' : ''}" data-pick="s:${j}">
            <div class="red-row"><b>מקום ${j + 1}</b> <select data-act="${j}">${Object.keys(SPOT).map(a => `<option value="${a}"${sp.act === a ? ' selected' : ''}>${SPOT[a]}</option>`).join('')}</select> ${has('s:' + j)} <button type="button" data-sdel="${j}" title="למחוק את המקום">✕</button></div>
            ${spotFields(sp, j)}</div>`).join('')}
        </div>
        <button type="button" class="btn gold small pz-add" data-pzadd="1">➕ חידה חדשה בחדר הזה</button>
        <button type="button" class="btn small" id="feAdd">➕ מקום נוסף ללחיצה: מידע, סרטון, חפץ או מעבר</button>
        <p class="tip">🎒 <b>חפץ לתיק</b> + "צריך" בחידה = חידה נעולה, שנפתחת רק אחרי שמוצאים את החפץ.<br>▶️ סרטון: רק סרטון קצר (עד 5 דקות), בלי פרסומות, שעבר את הסינון.</p>`;
    }
    function spotFields(sp, j) {
      const f = (name, ph, attrs) => `<input type="text" data-sf="${name}" data-j="${j}" value="${esc(sp[name] || '')}" placeholder="${ph}" ${attrs || ''}>`;
      if (sp.act === 'video') return f('url', 'קישור ליוטיוב', 'dir="ltr" maxlength="200"') + f('title', 'כותרת (לא חובה)', 'maxlength="60"') + f('text', 'משפט מתחת לסרטון (לא חובה)', 'maxlength="200"');
      if (sp.act === 'item') return `<div class="red-row">${f('icon', '🗝️', 'maxlength="4" style="width:64px;flex:none;text-align:center"')}${f('name', 'שם החפץ, למשל: מפתח זהב', 'maxlength="40"')}</div>` + f('text', 'משפט כשמוצאים אותו (לא חובה)', 'maxlength="200"');
      if (sp.act === 'room') return `<label>לאיזה חדר: <select data-sf="to" data-j="${j}">${S.rooms.map((r, m) => m === k ? '' : `<option value="${m + 1}"${+sp.to === m + 1 ? ' selected' : ''}>חדר ${m + 1}${r.name ? ': ' + esc(r.name) : ''}</option>`).join('')}</select></label><small>אפשר לעבור רק לחדר שכבר הגיעו אליו, או לחדר הבא אחרי שהדלת נפתחה.</small>`;
      return f('title', 'כותרת, למשל: כתובת על הקיר', 'maxlength="60"') + `<textarea data-sf="text" data-j="${j}" rows="2" maxlength="400" placeholder="המידע שהתלמיד רואה">${esc(sp.text || '')}</textarea>`;
    }

    /* --- עולם מצויר: חפצים --- */
    function draw() {
      if (free()) { drawFree(); return; }
      const w = world(), d = room().door || w.doorAt;
      let s = `<g class="ed-door" data-door="1">${Olamot.door(w.door, d[0], d[1])}</g>`;
      if (isBank()) {
        const at = spotsAll();
        backFirst(list().slice(0, per())).forEach(([i, j]) => {
          const [x, y] = at[j], sc = y < 520 ? .85 : 1;
          s += `<g class="ed-fix" opacity=".75">${drawObj(i, j, x, y, sc)}
            <circle cx="${x + 70 * sc}" cy="${y - 70 * sc}" r="26" fill="#7b5cd6" stroke="#fff" stroke-width="4"/>
            <text x="${x + 70 * sc}" y="${y - 60 * sc}" text-anchor="middle" font-size="30" font-family="Assistant" font-weight="800" fill="#fff">🎲</text></g>`;
        });
        $('redObjs').innerHTML = s; return;
      }
      const at = spotsAll();
      backFirst(list()).forEach(([i, j]) => {
        const [x, y] = at[j], sc = y < 520 ? .85 : 1;
        s += `<g class="ed-obj" data-i="${i}">${drawObj(i, j, x, y, sc)}
          <circle cx="${x + 70 * sc}" cy="${y - 70 * sc}" r="26" fill="#b8892f" stroke="#fff" stroke-width="4"/>
          <text x="${x + 70 * sc}" y="${y - 60 * sc}" text-anchor="middle" font-size="30" font-family="Assistant" font-weight="800" fill="#fff">${j + 1}</text>
          ${sel === i ? `<circle cx="${x}" cy="${y}" r="${105 * sc}" fill="none" stroke="#4fc3ff" stroke-width="6" stroke-dasharray="14 10"/>` : ''}</g>`;
      });
      $('redObjs').innerHTML = s;
    }
    function side() {
      if (free()) { sideFree(); return; }
      const L = list(), r = room();
      $('redSide').innerHTML = `
        <label class="check"><input type="checkbox" id="redSeq"${r.seq ? ' checked' : ''}> ✨ חפץ אחרי חפץ</label>
        <small>${S.mode === 'easy' ? 'בהתחלה התלמיד רואה רק את החפץ הראשון. כל חידה שפותרים מגלה את החפץ הבא, לפי הסדר כאן.' : 'במצב חיפוש זה לא צריך: ממילא כל חידה מובילה לחפץ הבא, לפי הסדר כאן.'}</small>
        ${S.mode === 'easy' ? '' : '<p class="tip" style="background:#f3ecff;border-color:#7b5cd6">🔎 מצב חיפוש: לכל חפץ כתבו "רמז למקום". אם לא תכתבו, יופיע רמז מוכן לפי הגיל. לחפץ משלכם כדאי תמיד לכתוב רמז.</p>'}
        ${isBank() ? `<p class="tip" style="background:#f3ecff;border-color:#7b5cd6">🎲 מאגר חידות: בכל משחק נבחרות ${per()} מתוך ${L.length} החידות באקראי, והחפצים עומדים במקומות הקבועים. אפשר לגרור את הדלת, ולבחור לכל חידה חפץ ורמז.</p>` : '<p class="tip">✋ גוררים חפץ או את הדלת למקום אחר בחדר.<br>🖼️ ברשימת החפצים יש גם חפצים לקיר ולתקרה. הם נשארים על הקיר או למעלה גם כשגוררים.<br>👆 לוחצים על חפץ כדי לבחור אותו.</p>'}
        <div class="red-list">${L.map((i, j) => `<div class="red-it${sel === i ? ' sel' : ''}" data-pick="${i}">
          <div class="head"><div><b>${j + 1}.</b> ${ICON[tOf(P[i].p)] || ''} ${esc(short(P[i].p.q || TYPE[tOf(P[i].p)]))}</div>${acts(i)}</div>
          <div class="red-row"><select data-kind="${i}" aria-label="איזה חפץ">${Olamot.CATS.map(c => `<optgroup label="${esc(c[0])}">${c[1].map(x => `<option value="${x}"${x === kindOf(i, j) ? ' selected' : ''}>${esc(Olamot.KIND_NAMES[x] || x)}</option>`).join('')}</optgroup>`).join('')}<option value="own"${kindOf(i, j) === 'own' ? ' selected' : ''}>🖼️ חפץ משלי (תמונה)</option></select>
          <button type="button" data-up="${i}" aria-label="קודם"${j ? '' : ' disabled'}>▲</button><button type="button" data-down="${i}" aria-label="אחר כך"${j < L.length - 1 ? '' : ' disabled'}>▼</button></div>
          ${kindOf(i, j) === 'own' ? `<div class="red-row own-row"><img src="${oimgOf(i)}" alt=""><input type="text" data-oname="${i}" maxlength="30" value="${esc(onameOf(i))}" placeholder="שם החפץ, למשל: שופר" aria-label="שם החפץ"><button type="button" data-oimg="${i}">🔄 תמונה אחרת</button><select data-omount="${i}" aria-label="איפה החפץ">${[['', 'על הרצפה'], ['wall', 'על הקיר'], ['ceil', 'תלוי מהתקרה']].map(x => `<option value="${x[0]}"${omountOf(i) === x[0] ? ' selected' : ''}>${x[1]}</option>`).join('')}</select></div>` : ''}
          ${j && S.mode === 'easy' && !isBank() ? `<div class="red-row"><label>🔒 נפתחת רק אחרי: <select data-after="${i}"><option value="0">—</option>${L.slice(0, j).map((x, m) => `<option value="${m + 1}"${S.meta[i].after === m + 1 ? ' selected' : ''}>חידה ${m + 1}</option>`).join('')}</select></label></div>` : ''}
          <input type="text" class="red-where" data-where="${i}" maxlength="160" value="${esc(S.meta[i].where || P[i].where || '')}" placeholder="📜 רמז למקום: ${esc(Olamot.riddleFor(kindOf(i, j), Olamot.levelOf(S)) || '')}" aria-label="רמז למקום"></div>`).join('')}</div>
        <button type="button" class="btn gold small pz-add" data-pzadd="1">➕ חידה חדשה בחדר הזה</button>
        ${L.length ? '<button type="button" class="btn small ghost" id="redReset">↺ להחזיר את החפצים והדלת למקום הרגיל</button>' : ''}`;
    }
    // ✏️ עריכה, 🗑️ מחיקה, ומעבר לחדר אחר
    function acts(i) {
      const mv = S.rooms.length > 1 ? `<select data-mv="${i}" aria-label="להעביר לחדר" title="להעביר לחדר אחר"><option value="">📦</option>${S.rooms.map((r, m) => m === k ? '' : `<option value="${m}">לחדר ${m + 1}</option>`).join('')}</select>` : '';
      return `<span class="acts"><button type="button" data-pzed="${i}" title="עריכת החידה">✏️</button><button type="button" data-pzdel="${i}" title="מחיקת החידה">🗑️</button>${mv}</span>`;
    }
    function hint() {
      const n = list().length;
      $('stageEmpty').hidden = !!n || free();
      $('stageHint').textContent = free() ? (room().img ? '✏️ בוחרים בסרגל מה מסמנים, ומציירים על התמונה מקום ללחיצה.' : '🖼️ מעלים תמונה בסרגל (בחלק "החידות והחפצים"), ואז מסמנים עליה מקומות.')
        : n ? '✋ גוררים חפץ או את הדלת. 👆 לחיצה בוחרת חפץ, ולחיצה כפולה פותחת את החידה לעריכה.' : '';
    }
    const both = () => { draw(); side(); hint(); };

    // תמונה מהמחשב: מקטינים ל-1280x720 ושומרים בתוך החדר
    function loadImg(file) {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const cv = document.createElement('canvas'), x = cv.getContext('2d');
        let W2 = 1280, H2 = 720, out = '';
        for (let t = 0; t < 3; t++) {
          cv.width = W2; cv.height = H2;
          const sc = Math.max(W2 / im.width, H2 / im.height), w = im.width * sc, h = im.height * sc;
          x.fillStyle = '#000'; x.fillRect(0, 0, W2, H2); x.drawImage(im, (W2 - w) / 2, (H2 - h) / 2, w, h);
          out = cv.toDataURL('image/jpeg', t ? .62 : .72);
          if (out.length < 420000) break;
          W2 = Math.round(W2 * .8); H2 = Math.round(H2 * .8);
        }
        URL.revokeObjectURL(url);
        room().img = out; bg(); both(); draft();
        toast('✓ התמונה נכנסה. זכרו: רק תמונות בלי דמויות אדם, לפי כללי נטפרי.', 4500);
      };
      im.onerror = () => { URL.revokeObjectURL(url); toast('לא הצלחתי לפתוח את התמונה'); };
      im.src = url;
    }
    const imgIn = document.createElement('input'); imgIn.type = 'file'; imgIn.accept = 'image/*';
    // חפץ משלי: תמונה קטנה (עד 360 פיקסלים). PNG שומר על רקע שקוף
    const kindOfNow = i => { const j = list().indexOf(i); return kindOf(i, j < 0 ? 0 : j); };
    let ownFor = -1;
    const ownIn = document.createElement('input'); ownIn.type = 'file'; ownIn.accept = 'image/*';
    function pickOwn(i) { ownFor = i; ownIn.click(); }
    ownIn.onchange = () => {
      const f = ownIn.files[0], i = ownFor; ownIn.value = ''; if (!f || i < 0) return;
      const url = URL.createObjectURL(f), im = new Image();
      im.onload = () => {
        const cv = document.createElement('canvas'), x = cv.getContext('2d');
        let side = 360, out = '';
        for (let t = 0; t < 4; t++) {
          const sc = Math.min(1, side / Math.max(im.width, im.height));
          cv.width = Math.max(1, Math.round(im.width * sc)); cv.height = Math.max(1, Math.round(im.height * sc));
          x.clearRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height);
          out = cv.toDataURL('image/png');
          if (out.length < 200000) break;
          side = Math.round(side * .75);
        }
        URL.revokeObjectURL(url);
        if (!Olamot.ownOk(out)) { toast('התמונה גדולה מדי. נסו תמונה אחרת.'); return; }
        const m = S.meta[i]; m.kind = 'own'; m.oimg = out; delete m.omodel;
        if (!m.oname) m.oname = f.name.replace(/\.[^.]+$/, '').replace(/[_\-]+/g, ' ').replace(/[^\u0590-\u05FF ]/g, '').trim().slice(0, 30);
        both(); draft();
        toast('✓ החפץ שלכם נכנס לחדר. כתבו לו שם ורמז. זכרו: רק תמונה של חפץ, בלי דמויות אדם (כללי נטפרי).', 5500);
      };
      im.onerror = () => { URL.revokeObjectURL(url); toast('לא הצלחתי לפתוח את התמונה'); };
      im.src = url;
    };
    imgIn.onchange = () => { const f = imgIn.files[0]; imgIn.value = ''; if (f) loadImg(f); };

    $('redSide').addEventListener('input', e => {
      const t = e.target;
      if (t.dataset.where != null) {
        // רמז שהמורה כתב שייך לחפץ שרואים עכשיו: שומרים את החפץ, כדי שלא יתחלף
        const i = +t.dataset.where; if (!S.meta[i].kind && !P[i].kind) S.meta[i].kind = kindOfNow(i);
        S.meta[i].where = t.value; draft();
      }
      else if (t.dataset.oname != null) { S.meta[+t.dataset.oname].oname = t.value; draft(); }
      else if (t.dataset.sf && t.tagName !== 'SELECT') { const sp = spots()[+t.dataset.j]; if (sp) { sp[t.dataset.sf] = t.value; if (t.dataset.sf === 'icon') drawFree(); draft(); } }
    });
    $('redSide').addEventListener('change', e => {
      const t = e.target;
      if (t.id === 'redSeq') room().seq = t.checked;
      else if (t.dataset.kind != null) {
        const i = +t.dataset.kind;
        // חפץ משלי: בוחרים תמונה. עד שיש תמונה, נשאר החפץ הקודם
        // חזרה לציור של הבינה המלאכותית
        if (t.value === 'own' && !Olamot.ownOk(S.meta[i].oimg) && Olamot.ownOk(P[i].oimg)) { S.meta[i].kind = ''; both(); draft(); return; }
        if (t.value === 'own' && !Olamot.ownOk(S.meta[i].oimg)) { t.value = kindOfNow(i); pickOwn(i); return; }
        S.meta[i].kind = t.value; both();
      }
      else if (t.dataset.omount != null) { S.meta[+t.dataset.omount].omount = t.value; both(); }
      else if (t.dataset.mv != null) { if (t.value !== '') { movePz(+t.dataset.mv, +t.value); } return; }
      else if (t.dataset.fuse != null) { useFound(+t.dataset.fuse, t.value); return; }
      else if (t.dataset.after != null) S.meta[+t.dataset.after].after = +t.value || 0;
      else if (t.dataset.needs != null) S.meta[+t.dataset.needs].needs = +t.value;
      else if (t.dataset.act != null) { spots()[+t.dataset.act].act = t.value; both(); }
      else if (t.dataset.sf === 'to') spots()[+t.dataset.j].to = +t.value;
      draft();
    });
    $('redSide').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b && b.dataset.pzed != null) { PZ.open(+b.dataset.pzed); return; }
      if (b && b.dataset.pzdel != null) { PZ.del(+b.dataset.pzdel); return; }
      if (b && b.dataset.pzadd != null) { PZ.open(-1); return; }
      if (b && b.id === 'feScan') { scanImg(); return; }
      if (b && b.dataset.fdel != null) { room().found.splice(+b.dataset.fdel, 1); both(); draft(); return; }
      if (b && b.dataset.up != null) { moveIn(+b.dataset.up, -1); both(); draft(); return; }
      if (b && b.dataset.down != null) { moveIn(+b.dataset.down, 1); both(); draft(); return; }
      if (b && b.id === 'redReset') { inRoom(k).forEach(i => { delete S.meta[i].x; delete S.meta[i].y; }); delete room().door; both(); draft(); return; }
      if (b && b.dataset.tool) { tool = b.dataset.tool; side(); return; }
      if (b && b.id === 'feImg') { imgIn.click(); return; }
      if (b && b.dataset.oimg != null) { pickOwn(+b.dataset.oimg); return; }
      if (b && b.id === 'feImgX') { delete room().img; bg(); both(); draft(); return; }
      if (b && b.dataset.clear) { setArea(b.dataset.clear, undefined); sel = b.dataset.clear; both(); draft(); return; }
      if (b && b.id === 'feAdd' && spots().length >= 12) { toast('אפשר עד 12 מקומות נוספים בחדר'); return; }
      if (b && b.id === 'feAdd') { spots().push({ act: 'info' }); sel = 's:' + (spots().length - 1); both(); draft(); $('redSide').scrollTop = 1e6; return; }
      if (b && b.dataset.sdel != null) {
        const j = +b.dataset.sdel; spots().splice(j, 1);
        // חידות שצריכות חפץ: מתקנים את המספור אחרי מחיקה
        inRoom(k).forEach(i => { const n = S.meta[i].needs; if (n === j) delete S.meta[i].needs; else if (n > j) S.meta[i].needs = n - 1; });
        sel = firstEmpty(); both(); draft(); return;
      }
      const it = e.target.closest('[data-pick]');
      if (it && !e.target.closest('select, input, textarea, button')) { const v = it.dataset.pick; sel = free() ? v : +v; both(); }
    });

    // גרירה וציור בעכבר, באצבע או בעט
    const svg = $('redSvg');
    const pt = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [Math.max(0, Math.min(1600, p.x)), Math.max(0, Math.min(900, p.y))]; };
    function shapeOf(t, a, b) {
      if (t === 'r') { const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]); return { s: 'r', x: Math.round(x), y: Math.round(y), w: Math.round(Math.abs(b[0] - a[0])), h: Math.round(Math.abs(b[1] - a[1])) }; }
      return { s: 'c', x: Math.round(a[0]), y: Math.round(a[1]), r: Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])) };
    }
    svg.addEventListener('pointerdown', e => {
      if (free()) {
        e.preventDefault(); svg.setPointerCapture(e.pointerId);
        const g = e.target.closest('.ed-area'), p = pt(e);
        if (tool === 'm') {
          if (!g) return;
          drag = { free: true, key: g.dataset.key, g, start: p, moved: false }; return;
        }
        if (sel === -1 || sel == null) { if (g) { sel = g.dataset.key; both(); } else toast('בחרו קודם ברשימה מה מסמנים'); return; }
        temp = tool === 'p' ? { pts: [Math.round(p[0]), Math.round(p[1])], start: p, hit: g } : { start: p, hit: g, a: null };
        return;
      }
      const g = e.target.closest('.ed-obj, .ed-door'); if (!g) return;
      e.preventDefault();
      const isDoor = !!g.dataset.door, i = isDoor ? -1 : +g.dataset.i;
      const from = isDoor ? (room().door || world().doorAt) : posOf(i, list().indexOf(i));
      drag = { g, isDoor, i, from, start: pt(e), moved: false };
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', e => {
      if (temp) {
        const p = pt(e);
        if (temp.pts) { const n = temp.pts.length; if (Math.hypot(p[0] - temp.pts[n - 2], p[1] - temp.pts[n - 1]) >= 12) temp.pts.push(Math.round(p[0]), Math.round(p[1])); }
        else temp.a = shapeOf(tool, temp.start, p);
        drawFree(); return;
      }
      if (!drag) return;
      const p = pt(e), dx = p[0] - drag.start[0], dy = p[1] - drag.start[1];
      if (Math.abs(dx) + Math.abs(dy) > 8) drag.moved = true;
      if (drag.moved) drag.g.setAttribute('transform', `translate(${dx} ${dy})`);
    });
    const end = e => {
      if (temp) {
        const t = temp; temp = null;
        let a = null;
        if (t.pts) {
          let pts = t.pts;
          if (pts.length > 160) { const st = Math.ceil(pts.length / 160); pts = pts.filter((v, i) => Math.floor(i / 2) % st === 0); if (pts.length % 2) pts.pop(); }
          a = { s: 'p', p: pts };
        } else a = t.a;
        if (a && A.ok(a)) { const b = A.box(a); if (b[2] - b[0] < 24 || b[3] - b[1] < 24) a = null; } else a = null;
        if (!a) { if (t.hit) sel = t.hit.dataset.key; both(); return; }   // לחיצה בלי לצייר: בוחרים את המקום שלחצו עליו
        setArea(sel, a); sel = firstEmpty() === -1 ? sel : firstEmpty(); both(); draft(); return;
      }
      if (!drag) return;
      const d = drag; drag = null;
      if (d.free) {
        if (!d.moved) { sel = d.key; both(); return; }
        const p = pt(e), a = areaOf(d.key); if (a) setArea(d.key, A.move(a, p[0] - d.start[0], p[1] - d.start[1]));
        sel = d.key; both(); draft(); return;
      }
      if (!d.moved) { if (!d.isDoor) { sel = d.i; both(); } return; }
      const p = pt(e), xy = clampXY(d.from[0] + p[0] - d.start[0], d.from[1] + p[1] - d.start[1]);
      if (d.isDoor) room().door = xy; else { S.meta[d.i].x = xy[0]; S.meta[d.i].y = xy[1]; sel = d.i; }
      both(); draft();
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', () => { drag = null; temp = null; draw(); });
    // לחיצה כפולה על חפץ או על מקום מסומן: עריכת החידה
    svg.addEventListener('dblclick', e => {
      const g = e.target.closest('.ed-obj, .ed-area'); if (!g) return;
      const i = g.dataset.i != null ? +g.dataset.i : /^p:/.test(g.dataset.key || '') ? +g.dataset.key.slice(2) : -1;
      if (i >= 0) PZ.open(i);
    });

    // העברת חידה לחדר אחר (היא נכנסת בסוף הרשימה שם)
    function movePz(i, to) {
      S.assign[i] = to;
      S.meta[i] = Object.assign({}, S.meta[i], { o: Math.max(-1, ...P.map((x, j) => S.assign[j] === to && j !== i ? S.meta[j].o : -1)) + 1 });
      delete S.meta[i].x; delete S.meta[i].y; delete S.meta[i].after; delete S.meta[i].area; delete S.meta[i].needs;
      render(); draft(); toast(`✓ החידה עברה לחדר ${to + 1}`);
    }
    // חפץ שה-AI מצא בתמונה: מחברים אותו לחידה, לדלת, למקום עם מידע, או לחידה חדשה
    function useFound(j, v) {
      const f = (room().found || [])[j]; if (!f || !v) return;
      if (v === 'new') { PZ.open(-1, { area: f.a, where: 'חפשו בתמונה: ' + f.n, found: j }); both(); return; }
      if (v === 'info') { spots().push({ act: 'info', a: f.a, title: f.n }); sel = 's:' + (spots().length - 1); }
      else { setArea(v, f.a); sel = v; if (v[0] === 'p') { const i = +v.slice(2); if (!String(S.meta[i].where || '').trim()) S.meta[i].where = 'חפשו בתמונה: ' + f.n; } }
      room().found.splice(j, 1); both(); draft();
    }

    // 🔍 ה-AI מזהה חפצים בתמונה (ג'ימני רואה תמונות). התמונה נשלחת לשרת של האתר כמו הקלטה
    async function scanImg() {
      const r = room(); if (!r.img) return;
      let kod = ''; try { kod = (localStorage.getItem('otzar_anan_kod') || '').trim(); } catch (e) {}
      if (!kod) { toast('כדי להשתמש ב-AI צריך קוד אישי. פתחו פעם אחת "✨ יצירה עם AI" והתחברו שם עם הקוד של השמירה בענן.', 7000); return; }
      if (!API) { toast('השרת של האתר לא מחובר כאן.'); return; }
      const btn = $('feScan'); if (btn) { btn.disabled = true; btn.textContent = '⏳ ה-AI מסתכל על התמונה...'; }
      const m = /^data:(image\/[\w+.-]+);base64,(.+)$/.exec(r.img);
      try {
        const res = await fetch(API, { method: 'POST', body: JSON.stringify({ action: 'ai', kod, prompt: SCAN_PROMPT, audio: { mime: m[1], data: m[2] } }) });
        const j = await res.json();
        if (!j.ok) throw new Error(j.error || 'שגיאה');
        const found = [];
        String(j.text || '').split('\n').forEach(line => {
          const x = /^\s*[-•*\d.)]*\s*([^|]{1,40}?)\s*\|\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)/.exec(line);
          if (!x) return;
          const [y0, x0, y1, x1] = [x[2], x[3], x[4], x[5]].map(Number);
          const a = { s: 'r', x: Math.round(Math.min(x0, x1) * 1.6), y: Math.round(Math.min(y0, y1) * .9), w: Math.round(Math.abs(x1 - x0) * 1.6), h: Math.round(Math.abs(y1 - y0) * .9) };
          if (A.ok(a) && a.w < 1500) found.push({ n: x[1].replace(/["*#]/g, '').trim().slice(0, 30), a });
        });
        if (!found.length) throw new Error('ה-AI לא מצא חפצים בתמונה. אפשר לנסות שוב, או לסמן לבד.');
        r.found = found.slice(0, 12); both(); draft();
        toast(`✓ ה-AI מצא ${r.found.length} חפצים (מסומנים בירוק). עכשיו מחברים כל חפץ לחידה. כדאי לבדוק שהסימון במקום.`, 7000);
      } catch (e) { toast('⚠️ ' + (e.message || e), 7000); }
      finally { const b2 = $('feScan'); if (b2) { b2.disabled = false; b2.textContent = '🔍 לזהות חפצים בתמונה'; } }
    }

    return { open, both, kindOf: i => { const L = inRoom(S.assign[i]), j = L.indexOf(i); return kindOf(i, j < 0 ? 0 : j); }, pickOwn, setArea: (key, a) => { setArea(key, a); }, room: () => room(), sel: v => { sel = v; } };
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
  $('f-vlock').onchange = e => { S.viewLock = e.target.checked; draft(); };
  $('f-video').oninput = e => { S.video = e.target.value; $('f-video-msg').textContent = !e.target.value.trim() || ytOk(e.target.value) ? '' : 'זה לא נראה כמו קישור ליוטיוב'; draft(); };
  $('f-video2').oninput = e => { S.endVideo = e.target.value; $('f-video2-msg').textContent = !e.target.value.trim() || ytOk(e.target.value) ? '' : 'זה לא נראה כמו קישור ליוטיוב'; draft(); };
  $('f-level').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; S.level = +b.dataset.l === +S.level ? 0 : +b.dataset.l; fillFields(); draft(); };
  $('f-mode').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; S.mode = b.dataset.m; fillFields(); draft(); };
  $('f-view').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; S.view = b.dataset.v; fillFields(); draft(); };
  $('aiFullBtn').onclick = async () => { toast(await copy(fullPrompt()) ? '✓ ההנחיה הועתקה. מדביקים אותה בצ\'אט, ומיד אחריה את החומר שלכם.' : 'ההעתקה לא הצליחה', 4500); };
  $('aiDrawBtn').onclick = async () => { toast(await copy(fullPrompt(true)) ? '✓ ההנחיה הועתקה. מדביקים אותה בצ\'אט, ומיד אחריה את החומר. התשובה ארוכה: אם היא נחתכת, כותבים "המשך" ומדביקים גם את ההמשך.' : 'ההעתקה לא הצליחה', 6500); };
  ['parasha', 'moed'].forEach(f => {
    $('t-' + f).addEventListener('change', e => { const v = e.target.value; if (!v) return; S[f] = (S[f] || []).concat(v); tags(); draft(); });
    $('t-' + f).addEventListener('click', e => { const b = e.target.closest('[data-tag]'); if (!b) return; S[f] = (S[f] || []).filter(x => x !== b.dataset.v); tags(); draft(); });
  });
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
  $('exBtn').onclick = () => { $('pasteIn').value = EXAMPLE; $('pasteIn').focus(); };
  if (window.Ai) Ai.remind('bricha');
  $('aiBtn').onclick = async () => { toast(await copy(AI_PROMPT) ? '✓ ההנחיה הועתקה. מדביקים אותה בצ\'אט, ומיד אחריה את החומר שלכם.' : 'ההעתקה לא הצליחה'); };

  $('roomsMinus').onclick = () => { spread(S.rooms.length - 1); render(); draft(); };
  $('roomsPlus').onclick = () => { spread(S.rooms.length + 1); render(); draft(); };
  $('roomBox').addEventListener('input', e => {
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
  $('roomBox').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.nobg != null) { delete S.rooms[+t.dataset.nobg].bg; render(); draft(); toast('הציור הוסר, והחדר חזר לעולם הרגיל.'); }
    else if (t.dataset.rdel != null) {
      const k = +t.dataset.rdel, n = inRoom(k).length;
      if (n && !confirm(`למחוק את חדר ${k + 1} ואת ${n} החידות שבו?`)) return;
      mutate(d => { d.rooms.splice(k, 1); d.rooms.forEach(r => (r.spots || []).forEach(sp => { if (sp.act === 'room') { if (+sp.to === k + 1) sp.to = 1; else if (+sp.to > k + 1) sp.to = +sp.to - 1; } })); });
      cur = Math.max(0, k - 1); render(); toast('החדר נמחק.');
    }
    else if (t.dataset.rmove != null) {
      const k = cur, m = k + +t.dataset.rmove; if (m < 0 || m >= S.rooms.length) return;
      mutate(d => { const x = d.rooms.splice(k, 1)[0]; d.rooms.splice(m, 0, x); });
      cur = m; render();
    }
  });
  $('roomTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-room]'); if (!b) return;
    if (b.dataset.room === 'add') {
      if (S.rooms.length >= MAXR) return;
      S.rooms.push(newRoom(S.rooms.length)); cur = S.rooms.length - 1; render(); draft();
      toast('✓ נוסף חדר. בוחרים לו עולם בסרגל, ומוסיפים חידות ב"➕ חידה חדשה".', 5000); return;
    }
    cur = +b.dataset.room; render();
  });
  $('stageAdd').onclick = () => PZ.open(-1);
  $('roomBox').addEventListener('change', e => {
    const t = e.target;
    const room = t.closest('.room') ? S.rooms[+t.closest('.room').dataset.k] : null;
    if (t.dataset.f === 'world') { room.world = t.value; delete room.decoys; render(); draft(); }
    else if (t.dataset.f === 'lock') { room.lock = t.value; render(); draft(); }
    else if (t.dataset.f === 'free') { room.free = !!t.value; render(); draft(); if (room.free) toast(room.img ? '✏️ בוחרים בסרגל מה מסמנים, ומציירים על התמונה.' : '🖼️ מעלים תמונה בסרגל: "📷 העלאת תמונה". רק תמונה בלי דמויות אדם (כללי נטפרי).', 6000); }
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
  $('saveBtn').onclick = () => {
    if (!saveLocal(true)) { toast('⚠️ אין מקום בדפדפן לשמור את החדר. אפשר לשמור אותו כקובץ, בחלק "שמירה ושיתוף".', 7000); return; }
    toast(inCloud() ? '✓ נשמר ב"🗂️ החדרים שלי", וגם בענן.' : '✓ נשמר ב"🗂️ החדרים שלי", במחשב הזה. כדי שייפתח גם במחשב אחר: "☁️ כניסה לענן" בסרגל שלמטה.', 6000);
  };
  $('saveFileBtn').onclick = () => {
    const d = data(true);   // עותק עבודה מלא: גם חדרים ריקים, סימונים ומקומות שה-AI מצא
    if (window.Shmira && Shmira.download) { Shmira.download(d, { sug: 'חדר בריחה', title: d.title }); }
    else download(JSON.stringify(d, null, 1), fileName(d) + '.json', 'application/json');
    say('saveMsg', '✓ הקובץ ירד. פותחים אותו אחר כך בלשונית "📂 העלאה מהמחשב".', 'ok');
  };
  $('cloudBtn').onclick = () => {
    saveLocal(true);
    const w = bar();
    if (w && w.cloud) { w.cloud(); return; }
    if (window.Shmira && Shmira.cloud) { Shmira.cloud(); return; }
    say('saveMsg', 'החדר נשמר במחשב הזה. כדי שייפתח בכל מחשב, לוחצים "☁️ כניסה לענן" בסרגל שבתחתית המסך ומתחברים עם קוד אישי.', 'ok');
  };
  $('shareBtn').onclick = async () => {
    if (window.Ai && !Ai.guard('bricha')) return;
    if (!ready()) return;
    const u = await shareLink();
    const ok = await copy(u);
    const long = u.length > 60000 ? '<br>⚠️ בחדר יש תמונה, ולכן הקישור ארוך מאוד ולא כל תוכנה תצליח לשלוח אותו. עדיף "ייצוא לקובץ אחד" או שמירה באתר.' : '';
    say('saveMsg', (ok ? '✓ הקישור הועתק. אפשר להדביק אותו לתלמידים, או במשימה. החדר כולו נמצא בתוך הקישור, אז הוא עובד גם בלי שמירה באתר.' : 'זה הקישור: ' + esc(u.slice(0, 300)) + (u.length > 300 ? '…' : '')) + long, ok ? 'ok' : '');
  };
  // משימה באזור התלמיד: החדר כולו בתוך הקישור של המשימה. חדר עם תמונה גדול מדי, ולכן הוא צריך להיות שמור באתר
  async function taskStep(d) {
    const z = await pack(d);
    if (z.length <= 30000) return '/kelim/yotzer-chadrei-bricha/?cheder=1&task=1&d=' + z;
    if (S.site && /^[\w\-]+$/.test(S.site.slug || '')) return `/kelim/bricha-${S.site.slug}/?task=1`;
    return '';
  }
  if (API) $('taskBtn').hidden = false;
  $('taskBtn').onclick = async () => {
    if (window.Ai && !Ai.guard('bricha')) return;
    const d = ready(); if (!d) return;
    const step = await taskStep(d);
    if (!step) { say('saveMsg', 'בחדר יש תמונה, ולכן הוא גדול מדי בשביל משימה. שמרו אותו קודם באתר (למטה, "🌐 שמירה באתר"), ואז לחצו שוב "משימה באזור התלמיד".', 'bad'); return; }
    if (/\/bricha-/.test(step)) toast('החדר הזה נלקח מהשמירה באתר. אם שיניתם בו משהו אחרי השמירה, שמרו שוב באתר.', 6000);
    const url = '/talmid/more/?step=' + encodeURIComponent(step) + '&shem=' + encodeURIComponent('חדר בריחה: ' + (d.title || 'חדר בריחה'));
    const w = window.open(url, '_blank');
    if (!w) { (window.top || window).location.href = url; return; }
    say('saveMsg', '✓ נפתח דף "כניסת מורה", והחדר כבר בתוך משימה חדשה. בוחרים כיתה ולוחצים "שמירה ושליחה לתלמידים".<br>💡 אפשר להוסיף שם גם שאלות ביקורת, שהתלמיד יענה עליהן אחרי שיצא מהחדר. האתר מזהה לבד כשהתלמיד יצא מהחדר.', 'ok');
  };
  function download(text, name, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const fileName = d => d.title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'חדר בריחה';
  // ייצוא: קובץ אחד שיש בו גם את החדר וגם את המשחק. נפתח בלחיצה כפולה בכל מחשב, גם בלי האתר
  async function exportFile() {
    if (window.Ai && !Ai.guard('bricha')) return;
    const d = ready(); if (!d) return;
    $('expBtn').disabled = true;
    try {
      const get = async f => { const r = await fetch(new URL(f, location.href).href, { cache: 'no-cache' }); if (!r.ok) throw new Error(f); return r.text(); };
      const [html, ol, ts, kr, pr, td] = await Promise.all([get('bricha.html'), get('bricha-olamot.js'), get('bricha-tosafot.js'), get('bricha-kirot.js'), get('bricha-parashot.js'), get('bricha-3d.js')]);
      const safe = t => t.replace(/<\/script/gi, '<\\/script');
      const json = JSON.stringify(d).replace(/</g, '\\u003c');
      const safa = (/<script src="\/assets\/js\/safa\.js"[^>]*><\/script>/.exec(html) || [''])[0];   // האתר באנגלית: גם הקובץ באנגלית
      const lang = window.SAFA && SAFA.en && safa ? await SAFA.embed(safa) : '';
      const out = html.replace(safa, () => lang).replace('<script src="bricha-olamot.js"></script>', () => `<script>${safe(ol)}</script>`).replace('<script src="bricha-tosafot.js"></script>', () => `<script>${safe(ts)}</script>`).replace('<script src="bricha-kirot.js"></script>', () => `<script>${safe(kr)}</script>`).replace('<script src="bricha-parashot.js"></script>', () => `<script>${safe(pr)}</script>`)
        .replace('<script src="bricha-3d.js"></script>', () => `<script>${safe(td)}</script>\n<script>window.BRICHA_DATA = ${json};</script>`);
      if (!out.includes('window.BRICHA_DATA')) throw new Error('bad player');
      download(out, fileName(d) + '.html', 'text/html');
      say('saveMsg', '✓ הקובץ ירד. זה חדר הבריחה כולו בקובץ אחד: פותחים אותו בלחיצה כפולה, ואפשר לשלוח אותו או לשים בדיסק און קי. (תלת־מימד וגופנים צריכים אינטרנט. בלי אינטרנט החדר עובד בדו־מימד.)', 'ok');
    } catch (e) { say('saveMsg', 'הייצוא לא הצליח. בדקו את החיבור לאינטרנט ונסו שוב.', 'bad'); }
    finally { $('expBtn').disabled = false; }
  }
  $('expBtn').onclick = exportFile;
  // 📤 שליחה למנהל: עם שם, פרטים ליצירת קשר והודעה (assets/js/shmira.js). בלי זה: דרך טופס הבקשות
  $('sendBtn').onclick = async () => {
    if (window.Ai && !Ai.guard('bricha')) return;
    const d = ready(); if (!d) return;
    let u = ''; try { u = await shareLink(); } catch (e) {}
    if (window.Shmira && Shmira.send) { try { await Shmira.send({ sug: 'חדר בריחה', title: d.title, data: d, link: u.length <= 40000 ? u : undefined }); } catch (e) { toast('⚠️ ' + (e.message || e)); } return; }
    const ok = u && await copy(u);
    $('sec-save').open = true;
    if (TOFES && ok) { say('saveMsg', '✓ הקישור לחדר הועתק. בטופס שנפתח, הדביקו אותו, כתבו "חדר בריחה" ואת השם ופרטי הקשר שלכם.', 'ok'); window.open(TOFES, '_blank', 'noopener'); }
    else say('saveMsg', 'העתיקו את הקישור הזה ושלחו לבעל האתר: ' + esc(u.slice(0, 300)));
  };
  $('siteBtn').onclick = siteSave;
  $('pw').onkeydown = e => { if (e.key === 'Enter') siteSave(); };

  /* ---------- ➕ חדר חדש ---------- */
  function newRoomSet() {
    $('newDlg').classList.remove('on');
    S = blank(); PS = null; cur = 0; reparse(true); fill(); render(); draft(); goTab('studio');
    toast('✓ חדר חדש. בוחרים עולם, ומוסיפים חידות ב"➕ חידה חדשה".', 5000);
  }
  function startNew() {
    if (!unsaved()) return newRoomSet();   // ריק, או כבר שמור כמו שהוא: אין מה לשאול
    $('newTxt').innerHTML = `יש עכשיו חדר בעבודה: <b>${esc(S.title || 'חדר בלי שם')}</b>, והשינויים האחרונים בו עוד לא נשמרו. מה לעשות איתו?`;
    cloudLine(); $('newDlg').classList.add('on'); $('newSave').focus();
  }
  $('newBtn').onclick = $('newTop').onclick = startNew;
  $('newSave').onclick = () => { if (keepWork()) newRoomSet(); };
  $('newDrop').onclick = newRoomSet;
  $('newNo').onclick = () => $('newDlg').classList.remove('on');
  $('newDlg').addEventListener('click', e => { if (e.target === $('newDlg')) $('newDlg').classList.remove('on'); });
  $('newDlg').addEventListener('keydown', e => { if (e.key === 'Escape') $('newDlg').classList.remove('on'); });
  $('mineTop').onclick = () => { goTab('upload'); $('mine-panel').scrollIntoView({ block: 'start' }); };

  /* ---------- עריכה דרך הנתונים: חידה חדשה, עריכה, מחיקה, ומחיקה או הזזה של חדר ---------- */
  // לוקחים את כל החדר כנתונים, משנים, וטוענים בחזרה. כך כל הסימונים (חפץ, מקום, רמז, אזור בתמונה) נשמרים
  function mutate(fn) {
    const keep = { id: S.id, site: S.site }, d = data(true);
    fn(d);
    if (!d.rooms.length) d.rooms.push({ name: '', world: W[0].id, text: '', puzzles: [] });
    loadData(d, keep, true);
  }
  // קוראים טקסט של חידה אחת או יותר, בדיוק כמו בתיבת החומר
  function parseBlock(text) {
    const h = headers(text), out = [], bad = [];
    parseQuestions(h.body).forEach(q => {
      const mk = h.marks[+((/⟦(\d+)⟧/.exec(q.q) || [])[1])] || {}, c = conv(q);
      if (c.p && mk.t) retype(c, mk.t, mk.c);
      if (c.p) out.push(c.p); else bad.push(c.why);
    });
    return { out, bad };
  }

  /* ---------- ➕ חידה חדשה / ✏️ עריכת חידה ---------- */
  const PZ = (function () {
    let editI = -1, type = 'mc', extra = null;
    const PT = [['mc', '🔘 בחירה'], ['short', '✏️ תשובה קצרה'], ['tf', '✔️ נכון או לא'], ['cloze', '✍️ השלמה'], ['match', '🔗 התאמה'], ['order', '🔢 סידור'], ['scramble', '🔤 מילה מבולבלת'], ['cipher', '🔐 צופן']];
    const v = id => ($(id) ? $(id).value : '').trim();
    function fields(p) {
      const q = p ? p.q || '' : '', a0 = p ? (p.t === 'mc' ? p.ans[p.ok] : (p.ans || [])[0] || '') : '';
      const inp = (id, lbl, val, ph, x) => `<label for="${id}">${lbl}</label><input type="text" id="${id}" value="${esc(val || '')}" placeholder="${esc(ph || '')}" ${x || ''}>`;
      const area = (id, lbl, val, ph) => `<label for="${id}">${lbl}</label><textarea id="${id}" rows="4" placeholder="${esc(ph)}">${esc(val || '')}</textarea>`;
      if (type === 'mc') {
        const wrong = p && p.t === 'mc' && !isTF(p) ? p.ans.filter((x, j) => j !== p.ok) : [];
        return inp('pz-q', 'השאלה', q, 'למשל: כמה ימים יש בשבוע?', 'maxlength="300"') + inp('pz-a', '✓ התשובה הנכונה', a0, 'שבעה', 'maxlength="120"') +
          `<label>✗ תשובות שגויות <small>(1 עד 3)</small></label>${[0, 1, 2].map(j => `<div class="ans-row"><span>✗</span><input type="text" id="pz-w${j}" value="${esc(wrong[j] || '')}" maxlength="120"></div>`).join('')}`;
      }
      if (type === 'tf') return inp('pz-q', 'המשפט', q, 'משפט מתוך החומר, נכון או ששינו בו פרט אחד', 'maxlength="300"') +
        `<label>מה התשובה?</label><div class="chips" id="pz-tf"><button type="button" class="chip${!p || !isTF(p) || p.ok === 0 ? ' on' : ''}" data-tf="0">✔️ נכון</button><button type="button" class="chip${p && isTF(p) && p.ok === 1 ? ' on' : ''}" data-tf="1">✖️ לא נכון</button></div>`;
      if (type === 'short') return inp('pz-q', 'השאלה', q, 'למשל: איזה יום בא אחרי ראשון?', 'maxlength="300"') + inp('pz-a', '✓ התשובה', a0, 'שני / יום שני', 'maxlength="120"') + '<small>כמה תשובות נכונות מפרידים בקו נטוי: שבעה / 7</small>';
      if (type === 'cloze') return inp('pz-q', 'המשפט, עם ___ במקום המילה החסרה', q || '', 'למשל: בשבוע יש ___ ימים', 'maxlength="300"') + inp('pz-a', '✓ המילה החסרה', a0, 'שבעה', 'maxlength="60"');
      if (type === 'scramble') return inp('pz-q', 'רמז קצר למילה', q, 'למשל: היום הקדוש בשבוע', 'maxlength="160"') + inp('pz-a', '✓ המילה (2 עד 14 אותיות)', a0, 'שבת', 'maxlength="20"');
      if (type === 'cipher') return inp('pz-q', 'רמז קצר למילה', q, 'למשל: מה עושים בחנוכה?', 'maxlength="160"') + inp('pz-a', '✓ המילה (אחת או שתיים, רק אותיות)', a0, 'מדליקים נרות', 'maxlength="24"') +
        `<label class="check"><input type="checkbox" id="pz-gem"${p && p.c === 'gem' ? ' checked' : ''}> צופן גימטריה (כל אות היא מספר). בלי סימון: צופן אתב"ש</label>`;
      if (type === 'match') return inp('pz-q', 'ההוראה', q, 'למשל: התאימו בין המילה לפירוש', 'maxlength="160"') + area('pz-lines', 'הזוגות: כל זוג בשורה, עם = באמצע (2 עד 8)', p && p.t === 'match' ? p.pairs.map(x => x[0] + ' = ' + x[1]).join('\n') : '', 'אחד = 1\nשתיים = 2\nשלוש = 3');
      return inp('pz-q', 'ההוראה', q, 'למשל: סדרו את ימי השבוע', 'maxlength="160"') + area('pz-lines', 'השורות בסדר הנכון (2 עד 10). אצל התלמיד הן יתערבבו', p && p.t === 'order' ? p.items.join('\n') : '', 'ראשון\nשני\nשלישי');
    }
    function kindOptions(selKind, isNew) {
      return (isNew ? '<option value="">🎲 לבד, לפי העולם</option>' : '') + Olamot.CATS.map(c => `<optgroup label="${esc(c[0])}">${c[1].map(x => `<option value="${x}"${x === selKind ? ' selected' : ''}>${esc(Olamot.KIND_NAMES[x] || x)}</option>`).join('')}</optgroup>`).join('') +
        `<option value="own"${selKind === 'own' ? ' selected' : ''}>🖼️ חפץ משלי (מעלים תמונה)</option>`;
    }
    function draw(p) {
      $('pzTypes').innerHTML = PT.map(x => `<button type="button" class="chip${x[0] === type ? ' on' : ''}" data-pt="${x[0]}">${x[1]}</button>`).join('');
      $('pzFields').innerHTML = fields(p);
    }
    function open(i, x) {
      editI = i; extra = x || null;
      const p = i >= 0 ? P[i].p : null, free = !!(S.rooms[cur] || {}).free;
      type = p ? tOf(p) : type || 'mc';
      $('pzT').textContent = i >= 0 ? '✏️ עריכת החידה' : `➕ חידה חדשה בחדר ${cur + 1}`;
      draw(p && tOf(p) === type ? p : null);
      $('pzKind').innerHTML = kindOptions(i >= 0 ? RoomEd.kindOf(i) : '', i < 0);
      $('pzKind').parentElement && ($('pzKind').previousElementSibling.hidden = $('pzKind').hidden = free);
      $('pzWhere').value = i >= 0 ? (S.meta[i].where || P[i].where || '') : (extra && extra.where) || '';
      $('pzMekor').value = i >= 0 ? S.meta[i].m || '' : ''; $('pzPasuk').value = i >= 0 ? S.meta[i].pasuk || '' : '';
      $('pzWhereBox').hidden = S.mode === 'easy';
      $('pzDel').hidden = i < 0; $('pzErr').textContent = '';
      $('pzDlg').classList.add('on');
      setTimeout(() => { const q = $('pz-q'); if (q) q.focus(); }, 30);
    }
    const close = () => $('pzDlg').classList.remove('on');
    // מהטופס לטקסט, באותו פורמט של תיבת החומר
    function text() {
      const q = v('pz-q').replace(/\n/g, ' '), a = v('pz-a').replace(/\n/g, ' ');
      if (!q && type !== 'match' && type !== 'order') return { err: 'כתבו את השאלה.' };
      const lines = () => v('pz-lines').split('\n').map(x => x.trim()).filter(Boolean);
      if (type === 'mc') {
        const w = [0, 1, 2].map(j => v('pz-w' + j)).filter(Boolean);
        if (!a) return { err: 'כתבו את התשובה הנכונה.' };
        if (!w.length) return { err: 'כתבו לפחות תשובה שגויה אחת. בלי תשובות שגויות, בחרו "✏️ תשובה קצרה".' };
        return { t: ['ש: ' + q, '✓: ' + a, ...w.map(x => '✗: ' + x)].join('\n') };
      }
      if (type === 'tf') { const ok = $('pz-tf').querySelector('.on'); return { t: 'נכון או לא: ' + q + '\n✓: ' + (ok && ok.dataset.tf === '1' ? 'לא נכון' : 'נכון') }; }
      if (!['match', 'order'].includes(type) && !a) return { err: 'כתבו את התשובה.' };
      if (type === 'short') return { t: 'ש: ' + q + '\n✓: ' + a };
      if (type === 'cloze') return /_{3,}|\.{4,}/.test(q) ? { t: 'השלמה: ' + q + '\n✓: ' + a } : { err: 'במשפט צריך ___ (שלושה קווים תחתונים) במקום המילה החסרה.' };
      if (type === 'scramble') return { t: 'אותיות: ' + q + '\n✓: ' + a };
      if (type === 'cipher') return { t: ($('pz-gem').checked ? 'צופן גימטריה: ' : 'צופן: ') + q + '\n✓: ' + a };
      const L = lines();
      if (type === 'match') { if (L.length < 2 || L.some(x => !/=/.test(x))) return { err: 'בהתאמה צריך לפחות 2 שורות, ובכל שורה = בין המילה לפירוש.' }; return { t: 'התאמה: ' + (q || 'התאימו') + '\n' + L.join('\n') }; }
      if (L.length < 2) return { err: 'בסידור צריך לפחות 2 שורות.' };
      return { t: 'סדר: ' + (q || 'סדרו לפי הסדר הנכון') + '\n' + L.join('\n') };
    }
    const CORE = ['t', 'q', 'ans', 'ok', 'pairs', 'items', 'c'];
    function save() {
      const r = text(); if (r.err) { $('pzErr').textContent = r.err; return; }
      const b = parseBlock(r.t);
      if (!b.out.length) { $('pzErr').textContent = b.bad[0] || 'לא הצלחתי לקרוא את החידה.'; return; }
      const np = b.out[0], kind = $('pzKind').hidden ? null : $('pzKind').value, where = $('pzWhere').value.trim();
      const k = editI >= 0 ? S.assign[editI] : cur, j = editI >= 0 ? inRoom(k).indexOf(editI) : inRoom(k).length;
      let wantOwn = false;
      mutate(d => {
        const L = d.rooms[k].puzzles, old = editI >= 0 ? L[j] : {}, tgt = Object.assign({}, old);
        CORE.forEach(f => delete tgt[f]); Object.assign(tgt, np);
        if (kind === 'own') { if (!Olamot.ownOk(tgt.oimg)) { wantOwn = true; delete tgt.kind; } else tgt.kind = 'own'; }
        else if (kind != null) { if (kind) tgt.kind = kind; else delete tgt.kind; delete tgt.oimg; delete tgt.oname; delete tgt.omodel; delete tgt.omount; }
        if (where && S.mode !== 'easy') tgt.where = where; else if (!where) delete tgt.where;
        [['m', 'pzMekor'], ['pasuk', 'pzPasuk']].forEach(([f, id]) => { const t = $(id).value.trim(); if (t) tgt[f] = t; else delete tgt[f]; });
        if (extra && extra.area) tgt.area = extra.area;
        if (editI >= 0) L[j] = tgt; else L.push(tgt);
        if (extra && extra.found != null && d.rooms[k].found) d.rooms[k].found.splice(extra.found, 1);
      });
      close(); cur = k; render();
      const ni = inRoom(k)[j];
      if (ni != null) { RoomEd.sel(S.rooms[k].free ? 'p:' + ni : ni); RoomEd.both(); }
      if (wantOwn && ni != null) RoomEd.pickOwn(ni);
      toast(editI >= 0 ? '✓ החידה עודכנה' : '✓ החידה נוספה לחדר' + (S.rooms[k].free && !(extra && extra.area) ? '. עכשיו מסמנים בתמונה איפה היא מסתתרת.' : ''), 4000);
    }
    function del(i) {
      if (!confirm('למחוק את החידה?\n' + String(P[i].p.q || '').slice(0, 80))) return;
      const k = S.assign[i], j = inRoom(k).indexOf(i);
      mutate(d => {
        const L = d.rooms[k].puzzles; L.splice(j, 1);
        L.forEach(p => { if (p.after === j + 1) delete p.after; else if (p.after > j + 1) p.after--; });
      });
      close(); cur = k; render(); toast('החידה נמחקה.');
    }
    $('pzTypes').onclick = e => { const b = e.target.closest('[data-pt]'); if (!b) return; type = b.dataset.pt; const p = editI >= 0 ? P[editI].p : null; draw(p && tOf(p) === type ? p : null); $('pzErr').textContent = ''; };
    $('pzFields').onclick = e => { const b = e.target.closest('[data-tf]'); if (!b) return; $('pz-tf').querySelectorAll('[data-tf]').forEach(x => x.classList.toggle('on', x === b)); };
    $('pzOk').onclick = save;
    $('pzCancel').onclick = close;
    $('pzDel').onclick = () => { if (editI >= 0) del(editI); };
    $('pzDlg').addEventListener('click', e => { if (e.target === $('pzDlg')) close(); });
    $('pzDlg').addEventListener('keydown', e => { if (e.key === 'Escape') close(); if (e.key === 'Enter' && e.target.tagName === 'INPUT') save(); });
    return { open, del };
  })();

  /* ---------- תבניות מוכנות (bricha-tavniot.js) ---------- */
  const TV = window.BrichaTavniot || [];
  const kitaRange = k => k.length > 1 ? `${k[0]}-${k[k.length - 1]}` : k[0] || '';
  let tsel = -1, tfilter = '';
  const AGES = [['', 'הכל'], ['אב', 'א-ב'], ['גדה', 'ג-ה'], ['וזח', 'ו-ח'], ['moed', '🗓️ חגים ומועדים'], ['parasha', '📖 פרשות השבוע']];
  let tchumash = '';
  function tmplCards() {
    $('tmplFilter').innerHTML = AGES.map(a => `<button type="button" class="chip${a[0] === tfilter ? ' on' : ''}" data-tf="${a[0]}">${a[1]}</button>`).join('') +
      (tfilter === 'parasha' ? '<br>' + [...new Set(TV.map(t => t.chumash).filter(Boolean))].map(c => `<button type="button" class="chip${c === tchumash ? ' on' : ''}" data-tc="${c}">${c}</button>`).join('') : '');
    // תבניות של פרשות מופיעות רק בסינון שלהן, כדי שהרשימה הכללית תישאר קצרה
    const show = t => tfilter === 'parasha' ? !!t.parasha && (!tchumash || t.chumash === tchumash) : t.parasha ? false : !tfilter || (tfilter === 'moed' ? !!t.moed : t.kitot.some(k => tfilter.includes(k)));
    $('tmplList').innerHTML = `<div class="tmpl-card${tsel < 0 ? ' on' : ''}"><span class="ic">🤖</span><b>ה-AI יבחר</b><small>ה-AI בוחר את התבנית שהכי מתאימה לחומר ולכיתה.</small><button class="btn small${tsel < 0 ? '' : ' ghost'}" type="button" data-t="-1">${tsel < 0 ? '✓ נבחר' : 'בוחרים'}</button></div>` +
      TV.map((t, n) => show(t) ? `<div class="tmpl-card${tsel === n ? ' on' : ''}"><span class="ic">${t.icon}</span><b>${esc(t.name)}</b>
      <span class="tg">כיתות ${esc(kitaRange(t.kitot))}${t.moed ? ' · ' + esc(t.moed) : ''}</span><small>${esc(t.tip)}</small>
      <small>${t.rooms.length} חדרים: ${t.rooms.map(r => esc(r.name)).join(' ← ')}</small>
      <button class="btn small${tsel === n ? '' : ' ghost'}" type="button" data-t="${n}">${tsel === n ? '✓ נבחרה' : t.file ? 'רק התבנית, בלי החידות' : 'בוחרים'}</button>${t.file ? `<button class="btn small gold" type="button" data-tr="${n}">📖 לפתוח עם כל החידות</button>` : ''}</div>` : '').join('');
  }
  $('tmplFilter').onclick = e => { const c = e.target.closest('[data-tc]'); if (c) { tchumash = c.dataset.tc === tchumash ? '' : c.dataset.tc; tmplCards(); return; } const b = e.target.closest('[data-tf]'); if (!b) return; tfilter = b.dataset.tf; tmplCards(); };
  // חדר מוכן של פרשה: נפתח כחדר חדש עם כל החידות, ואפשר לשנות בו הכל
  async function openReady(t) {
    if (!keepWork()) return;
    try {
      const r = await fetch(new URL(t.file, location.href).href); if (!r.ok) throw new Error(r.status);
      loadData(await r.json()); goTab('studio');
      toast(`✓ "${t.title}" נפתח עם כל החידות. אפשר לשנות, להוסיף ולמחוק, ואז לשמור.`, 7000);
    } catch (e) { toast('⚠️ החדר לא נטען. בדקו את החיבור לאינטרנט ונסו שוב.', 6000); }
  }
  $('tmplList').onclick = e => { const rd = e.target.closest('[data-tr]'); if (rd) { openReady(TV[+rd.dataset.tr]); return; } const b = e.target.closest('[data-t]'); if (!b) return; tsel = +b.dataset.t; tmplCards(); };
  // תבנית: השם, הסיפור והחדרים של התבנית. מה שהמורה בחר (כיתות, נושא, תצוגה, קושי, רמה, זמן, שם) נשאר
  function useTmpl(t, text, quiet) {
    if (!quiet && (S.title.trim() || S.story.trim() || P.length) && !confirm(`להשתמש בתבנית "${t.name}"?\nהשם, הסיפור והחדרים יוחלפו בשל התבנית. השאלות שכבר כתבתם יישארו.`)) return false;
    if (!quiet && !keepWork()) return false;
    if (text == null) text = S.text;
    const was = S;
    S = blank();
    Object.assign(S, { title: was.title.trim() || t.title, story: t.story, end: t.end, minutes: +was.minutes || t.minutes, music: t.music, view: was.view || t.view, mode: was.mode || 'hunt', level: was.level, nose: was.nose, kitot: was.kitot.length ? was.kitot.slice() : t.kitot.slice(), viewLock: was.viewLock, text });
    if (t.moed && MOADIM.includes(t.moed)) S.moed = [t.moed];
    if (t.parasha && PARASHOT.includes(t.parasha)) { S.parasha = [t.parasha]; if (!S.nose) S.nose = 'חומש'; }
    S.rooms = t.rooms.map(r => ({ name: r.name, world: r.world, text: r.text, lock: r.lock || '', key: !!r.key, objs: r.objs.slice() }));
    const h = headers(text); S.hdr = h.H; S.rhdr = JSON.stringify(h.R);   // שורות כותרת ישנות בחומר לא דורסות את התבנית
    PS = null; cur = 0; reparse(true); fill(); render(); draft();
    return true;
  }

  /* ---------- לשונית "יצירה עם AI" ---------- */
  const MODEL_NOTE = 'ה-AI שבאתר הוא Gemini Flash (ג\'ימני פלאש): מהיר וחינמי, אבל לא הכי חזק. אם התוצאה לא מספיק טובה, אפשר להעתיק את ההנחיה ("📋 בלי יצירות" למטה) לבינה מלאכותית חזקה יותר, ולהדביק את התשובה בלשונית "יצירה עם AI", באפשרות ד.';
  // הנחיה לתבנית: ה-AI כותב חידות לפי החדרים של התבנית (ואם לא בחרו תבנית, הוא בוחר)
  function tmplPrompt(n) {
    const t = TV[n], kita = S.kitot.length ? ` בכיתה ${S.kitot.map(k => k + "'").join(', ')}` : '', nose = S.nose ? ` בנושא ${S.nose}` : '';
    const rooms = x => x.rooms.map(r => `שלב: ${r.name} (${(r.objs || []).length || 4} חידות)`).join('\n');
    const head = t ? `אני מורה בתלמוד תורה ובונה חדר בריחה לתלמידים שלי${kita}${nose}, לפי התבנית "${t.name}".
בתבנית יש ${t.rooms.length} חדרים. כתוב חידות מתוך החומר שלי לכל חדר, בסדר הזה, ובראש כל חדר את השורה "שלב:" עם השם שלו בדיוק:
${rooms(t)}
`
      : `אני מורה בתלמוד תורה ובונה חדר בריחה לתלמידים שלי${kita}${nose}. יש לי תבניות מוכנות (סיפור, חדרים וחפצים).
קודם בחר את התבנית שהכי מתאימה לחומר ולגיל, וכתוב בשורה הראשונה: "תבנית:" ואת השם שלה בדיוק. אחר כך כתוב חידות מתוך החומר לכל חדר של התבנית, בסדר שלה, ובראש כל חדר את השורה "שלב:" עם השם שלו בדיוק.
התבניות:
${TV.filter(x => !x.parasha || S.parasha.includes(x.parasha)).map(x => `- ${x.name} (כיתות ${kitaRange(x.kitot)}${x.moed ? ', ל' + x.moed : ''}): ${x.tip}\n${rooms(x).split('\n').map(l => '  ' + l).join('\n')}`).join('\n')}
`;
    return head + '\n' + AI_PROMPT.replace(/^אני מורה ובונה חדר בריחה לתלמידים שלי\. הפוך את החומר שלי לחידות, בפורמט הבא בדיוק, בלי שום טקסט נוסף לפני או אחרי\.\n\nשלב: שם החדר\n\(.*?\)\n/s, 'החידות בפורמט הבא בדיוק, בלי שום טקסט נוסף לפני או אחרי' + (t ? '' : ' (חוץ מהשורה "תבנית:")') + '.\n\n');
  }
  // תשובה של AI: חדר שלם, חידות לתבנית, או חידות בלבד
  function applyAi(text, mode, n) {
    text = String(text || '').replace(/^\s*```[a-z]*\s*\n?/i, '').replace(/\n?```\s*$/i, '').trim();
    const tm = /^\s*\**\s*תבנית\s*[:：]\s*(.+)$/m.exec(text);
    if (mode === 'tmpl' || (tm && mode !== 'new' && mode !== 'draw')) {
      let t = n >= 0 ? TV[n] : null;
      if (!t && tm) { const c = clean(tm[1]); t = TV.find(x => clean(x.name) === c) || TV.find(x => c.includes(clean(x.name)) || clean(x.name).includes(c)); }
      if (!t) t = TV.find(x => x.kitot.some(k => S.kitot.includes(k))) || TV[0];
      const body = text.replace(/^\s*\**\s*תבנית\s*[:：].*$/m, '').trim();
      if (!parseBlock(body).out.length) return 'לא מצאתי חידות בתשובה של ה-AI.';
      if (!keepWork()) return 'לא הצלחתי לשמור את החדר שבעבודה, ולכן החדר החדש לא נפתח.';
      useTmpl(t, body, true);
      if (!P.length) return 'לא מצאתי חידות בתשובה של ה-AI.';
      goTab('studio');
      toast(`✓ החדר נבנה מהתבנית "${t.name}", עם ${P.length} חידות. עברו על כל החידות ותקנו.`, 7000);
      return true;
    }
    if (!/(^|\n)\s*(חדר|חפץ|ש|שלב|התאמה|סדר|אותיות|צופן|השלמה|נכון או לא)\s*:/.test(text)) return 'התשובה של ה-AI לא הייתה בצורה של חדר בריחה.';
    if (!keepWork()) return 'לא הצלחתי לשמור את החדר שבעבודה, ולכן החדר החדש לא נפתח.';
    if (S.text.trim()) Object.assign(S, { id: blank().id, site: null, title: '', story: '', end: '', hdr: null });   // חדר חדש, ולא גרסה של החדר הקודם
    $('material').value = text; S.text = text; PS = null; cur = 0; reparse(true); fill(); render(); draft();
    if (!P.length) return 'לא מצאתי חידות בתשובה של ה-AI.';
    goTab('studio');
    toast(`✓ החדר נבנה, עם ${P.length} חידות. עכשיו אפשר לשנות, להחליף ולהוסיף. עברו על כל החידות ותקנו.`, 7000);
    return true;
  }
  function aiOpen(mode) {
    if (!window.Ai) { toast('ה-AI לא נטען. נסו לרענן את הדף, או השתמשו ב"📋 העתקה למודל אחר".'); return; }
    const t = TV[tsel];
    Ai.open({
      id: 'bricha', title: mode === 'tmpl' ? (t ? 'חידות לתבנית "' + t.name + '"' : 'חדר מתבנית') : mode === 'draw' ? 'חדר חדש עם ציורים' : 'חדר חדש',
      ask: 'על מה החדר? כתבו או הדביקו את החומר' + (S.kitot.length ? '' : ' (ואת הכיתה)'),
      example: 'למשל: משנה סוכה פרק ג משנה א. לולב הגזול והיבש פסול...',
      note: (unsaved() ? 'החדר שבעבודה יישמר לבד ב"🗂️ החדרים שלי", והחדר החדש ייפתח במקומו. ' : '') + (mode === 'tmpl' ? '' : 'יצירה של חדר חדש לוקחת עד דקה וחצי' + (mode === 'draw' ? ', ועם ציורים יותר. ' : '. ')) + 'הנושא, הכיתות, התצוגה, סגנון החיפוש והקושי שבחרתם נכנסים לבקשה. ' + MODEL_NOTE,
      pasteTip: 'ואת כל התשובה מדביקים בלשונית "יצירה עם AI", באפשרות ד',
      prompt: m => (mode === 'tmpl' ? tmplPrompt(tsel) : fullPrompt(mode === 'draw')) + m,
      apply: text => applyAi(text, mode, tsel)
    });
  }
  function showWay(w) {
    document.querySelectorAll('#ways .way').forEach(x => x.classList.toggle('on', x.dataset.way === w));
    $('ai-tmpl').hidden = w !== 'tmpl'; $('ai-paste').hidden = w !== 'copy';
    const box = w === 'tmpl' ? $('ai-tmpl') : w === 'copy' ? $('ai-paste') : null;
    if (box) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  $('ways').onclick = e => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    const g = b.dataset.go;
    if (g === 'tmpl' || g === 'copy') { showWay(g); if (g === 'tmpl') tmplCards(); return; }
    showWay(g); aiOpen(g);
  };
  $('tmplAiBtn').onclick = () => aiOpen('tmpl');
  $('tmplOnlyBtn').onclick = () => {
    if (tsel < 0) { toast('בחרו קודם תבנית מהרשימה.'); return; }
    if (!useTmpl(TV[tsel], null, false)) return;
    goTab('studio');
    toast(P.length ? `✓ התבנית "${TV[tsel].name}" מוכנה, עם ${P.length} השאלות שלכם.` : `✓ התבנית "${TV[tsel].name}" מוכנה. עכשיו מוסיפים חידות בכל חדר ב"➕ חידה חדשה", או מדביקים רשימת שאלות ב"📋 הדבקת הרבה שאלות".`, 7000);
  };
  const copyTmpl = async () => { toast(await copy(tmplPrompt(tsel)) ? '✓ ההנחיה לתבנית הועתקה. מדביקים אותה בצ\'אט, ומיד אחריה את החומר. את התשובה מדביקים כאן, באפשרות ד.' : 'ההעתקה לא הצליחה', 6500); };
  $('tmplCopyBtn').onclick = copyTmpl;
  $('aiTmplCopy').onclick = () => { if (tsel < 0) toast('לא נבחרה תבנית, אז ה-AI יבחר לבד. (בוחרים תבנית באפשרות א.)', 4000); copyTmpl(); };
  $('pasteGo').onclick = () => {
    const t = $('pasteIn').value.trim();
    if (!t) { say('pasteMsg', 'הדביקו קודם את התשובה של הבינה המלאכותית.', 'bad'); return; }
    const r = applyAi(t, /^\s*\**\s*תבנית\s*[:：]/m.test(t) ? 'tmpl' : '', -1);
    if (r !== true) { say('pasteMsg', esc(r), 'bad'); return; }
    say('pasteMsg', '', ''); $('pasteIn').value = '';
    if (window.Ai) Ai.mark('bricha');
  };

  /* ---------- לשונית "העלאה מהמחשב" ---------- */
  // קובץ חדר (JSON), קובץ ששמרו דרך "שמירה כקובץ" (עטיפה עם data), או קובץ "ייצוא לקובץ אחד" (HTML)
  async function openFile(f) {
    const txt = await f.text();
    let d;
    if (/^\s*</.test(txt)) {
      const m = /window\.BRICHA_DATA\s*=\s*(\{[\s\S]*?\});\s*<\/script>/.exec(txt);
      if (!m) throw new Error('בקובץ הזה אין חדר בריחה');
      d = JSON.parse(m[1]);
    } else d = JSON.parse(txt);
    if (d && d.otzar && d.data) d = d.data;
    if (!keepWork()) return;
    loadData(d, null, true); cur = 0; render(); goTab('studio');
    toast('✓ החדר נפתח. אפשר לערוך אותו, ולשמור.', 4500);
  }
  $('uplDrop').onclick = () => $('fileIn').click();
  $('uplDrop').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('fileIn').click(); } };
  ['dragenter', 'dragover'].forEach(ev => $('uplDrop').addEventListener(ev, e => { e.preventDefault(); $('uplDrop').classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => $('uplDrop').addEventListener(ev, () => $('uplDrop').classList.remove('over')));
  $('uplDrop').addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) openFile(f).catch(x => toast('לא הצלחתי לפתוח את הקובץ: ' + x.message, 5000)); });
  $('fileIn').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { await openFile(f); } catch (x) { toast('לא הצלחתי לפתוח את הקובץ: ' + x.message, 5000); }
  };
  $('linkBtn').onclick = async () => { if (!keepWork()) return; try { await openLink($('linkIn').value); $('linkIn').value = ''; cur = 0; render(); goTab('studio'); toast('✓ החדר נפתח'); } catch (x) { toast(x.message, 5000); } };
  $('mine').onclick = e => {
    const o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]');
    const list = lsGet(LS, []);
    if (o) { const x = list.find(x => x.S.id === o.dataset.open); if (x && keepWork()) { S = Object.assign(blank(), x.S); PS = null; cur = 0; reparse(false); fill(); render(); draft(); goTab('studio'); toast('✓ החדר נפתח לעריכה'); } }
    if (d) { const x = list.find(x => x.S.id === d.dataset.del); if (x && confirm(`למחוק את "${x.S.title || 'חדר בלי שם'}"?` + (inCloud() ? '\nהוא יימחק גם מהענן.' : ''))) { lsSet(LS, list.filter(y => y !== x)); mine(); } }
  };

  /* ---------- לשוניות והדרכה ---------- */
  const TAB_K = 'otzar_bricha_tab';
  let tab = '';
  function goTab(t) {
    if (!['ai', 'studio', 'upload'].includes(t)) t = 'ai';
    const first = tab !== t && tab !== '';
    tab = t;
    ['ai', 'studio', 'upload'].forEach(x => { $('tab-' + x).hidden = x !== t; $('tab-' + x + '-btn').classList.toggle('on', x === t); $('tab-' + x + '-btn').setAttribute('aria-selected', x === t); });
    const slot = t === 'ai' ? $('slot-ai') : $('slot-studio');
    if ($('setBox').parentElement !== slot) slot.appendChild($('setBox'));
    try { localStorage.setItem(TAB_K, t); } catch (e) {}
    if (t === 'studio') render();
    if (t === 'ai' && !$('ai-tmpl').hidden) tmplCards();
    window.scrollTo(0, 0);
    if (first) tour('bricha-yotzer-' + t, true);   // בפעם הראשונה בכל לשונית: הדרכה קצרה עליה
  }
  document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) goTab(b.dataset.tab); });
  // ההדרכה עם הזרקור (assets/js/hadracha.js) רצה בדף של האתר שמסביב, ומאירה כפתורים כאן
  function tourWin() { try { if (parent !== window && parent.document) return parent; } catch (e) {} return window; }
  function tour(id, auto) {
    const w = tourWin();
    const go = () => { if (!w.Hadracha || !w.HADRACHOT) return; if (auto) w.Hadracha.auto(id, 600); else if (!w.Hadracha.run(id)) w.Hadracha.run('bricha-yotzer'); };
    if (w.Hadracha && w.HADRACHOT) return go();
    const need = [['Hadracha', '/assets/js/hadracha.js'], ['HADRACHOT', '/assets/js/hadracha-tochniot.js']].filter(x => !w[x[0]]);
    let n = need.length;
    need.forEach(x => { const sc = w.document.createElement('script'); sc.src = x[1]; sc.onload = () => { if (!--n) go(); }; w.document.head.appendChild(sc); });
  }
  $('tourBtn').onclick = () => tour('bricha-yotzer-' + tab);

  /* ---------- התחלה ---------- */
  mine();
  tmplCards();
  // נכנסו מקישור לחדר: החדר שהיה בעבודה נשמר קודם ב"החדרים שלי"
  if (location.hash.length > 3) { const dr = lsGet(DRAFT, null); if (dr && dr.rooms) { S = Object.assign(blank(), dr); keepWork(); S = blank(); } }
  const start = location.hash.length > 3 ? openLink(location.hash).then(() => 'studio') : Promise.reject();
  start.catch(() => {
    const dr = lsGet(DRAFT, null);
    if (dr && dr.rooms) S = Object.assign(blank(), dr);
    reparse(false); fill();
    let t = ''; try { t = localStorage.getItem(TAB_K) || ''; } catch (e) {}
    return t || (P.length ? 'studio' : 'ai');
  }).then(t => goTab(t));
})();
