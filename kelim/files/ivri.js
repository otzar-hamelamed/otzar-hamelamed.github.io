// תאריך עברי לכלים לכיתה: חלקי התאריך (יום, חודש, שנה, יום בשבוע) ומספרים באותיות.
window.IVRI = (function () {
  'use strict';
  const ONES = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
  const TENS = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
  const HUND = ['', 'ק', 'ר', 'ש', 'ת', 'תק', 'תר', 'תש', 'תת', 'תתק'];
  function gim(n) {
    let s = HUND[Math.floor(n / 100) % 10] + TENS[Math.floor(n / 10) % 10] + ONES[n % 10];
    s = s.replace('יה', 'טו').replace('יו', 'טז');
    return s.length === 1 ? s + "'" : s.slice(0, -1) + '"' + s.slice(-1);
  }
  const MONTHS = ['תשרי', 'חשוון', 'כסלו', 'טבת', 'שבט', 'אדר', 'אדר א׳', 'אדר ב׳', 'ניסן', 'אייר', 'סיוון', 'תמוז', 'אב', 'אלול'];
  let fmt = null;
  try { fmt = new Intl.DateTimeFormat('he-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long', timeZone: 'Asia/Jerusalem' }); } catch (e) { fmt = null; }
  function parts(d) {
    if (!fmt) return null;
    const p = {}; fmt.formatToParts(d).forEach(x => { p[x.type] = x.value; });
    return { day: parseInt(p.day, 10), month: p.month, year: parseInt(p.year, 10), wd: p.weekday };
  }
  // התאריך העברי כטקסט: ד' טבת תשפ"ז
  function text(d) { const p = parts(d); return p ? gim(p.day) + ' ' + p.month.replace(/׳/g, "'") + ' ' + gim(p.year % 1000) : ''; }
  // היום לפי שעון ירושלים, בצהריים (כדי שלא ייפול על חצות)
  function today() {
    const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' }));
    d.setHours(12, 0, 0, 0); return d;
  }
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  // אדר בשנה פשוטה = אדר ב' בשנה מעוברת לימי הולדת (ולהפך)
  const sameMonth = (a, b) => a === b || (/^אדר/.test(a) && /^אדר/.test(b) && (a === 'אדר' || b === 'אדר') && (a === 'אדר ב׳' || b === 'אדר ב׳' || a === b));
  return { gim, MONTHS, parts, text, today, iso, addDays, sameMonth };
})();
