// לוח עברי: תאריך עברי לכל תאריך באתר, פרשת השבוע (מנהג ארץ ישראל) והמועדים הקרובים.
// הכל מחושב בדפדפן. טבלת הפרשיות והמועדים נמצאת ב-/assets/data/luach.json (שנים תשפ"ז-תשצ"ז).
(function () {
  const ONES = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
  const TENS = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
  const HUND = ['', 'ק', 'ר', 'ש', 'ת', 'תק', 'תר', 'תש', 'תת', 'תתק'];
  // מספר לאותיות, עם גרש/גרשיים: 15 → ט"ו, 787 → תשפ"ז
  function gim(n) {
    let s = HUND[Math.floor(n / 100) % 10] + TENS[Math.floor(n / 10) % 10] + ONES[n % 10];
    s = s.replace('יה', 'טו').replace('יו', 'טז');
    return s.length === 1 ? s + "'" : s.slice(0, -1) + '"' + s.slice(-1);
  }
  let fmt = null;
  try { fmt = new Intl.DateTimeFormat('he-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jerusalem' }); } catch (e) {}
  let fmtEn = null;   // באתר באנגלית (safa.js): 18 Tevet 5787
  if (window.SAFA && SAFA.en) try { fmtEn = new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jerusalem' }); } catch (e) {}
  function hebDate(d) {
    if (fmtEn) { try { const p = {}; fmtEn.formatToParts(d).forEach(x => { p[x.type] = x.value; }); return p.day + ' ' + p.month + ' ' + p.year; } catch (e) {} }
    if (!fmt) return null;
    try {
      const p = {}; fmt.formatToParts(d).forEach(x => { p[x.type] = x.value; });
      const day = parseInt(p.day, 10), year = parseInt(p.year, 10);
      if (!day || !year) return null;
      const month = (p.month || '').replace(/׳/g, "'");
      return gim(day) + ' ' + month + ' ' + gim(year % 1000);
    } catch (e) { return null; }
  }
  const isoToDate = s => new Date(s + 'T12:00:00');
  const todayIso = () => {
    const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' }));
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  const addDays = (iso, n) => { const d = isoToDate(iso); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  window.hebDate = hebDate;

  // 1. כל תאריך באתר (<time datetime="2026-12-01">) מוצג כתאריך עברי
  document.querySelectorAll('time[datetime]').forEach(t => {
    const iso = (t.getAttribute('datetime') || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
    const h = hebDate(isoToDate(iso));
    if (h) { t.title = t.textContent; t.textContent = h; }
  });

  // 2. דף הבית: תאריך היום, פרשת השבוע והמועד הקרוב
  const box = document.getElementById('luach');
  if (!box) return;
  const today = todayIso();
  const hd = hebDate(isoToDate(today));
  if (hd) document.getElementById('luach-date').textContent = hd;
  fetch('/assets/data/luach.json').then(r => r.json()).then(L => {
    // השבת הקרובה (או היום, אם היום שבת) שיש בה פרשה
    const sh = Object.keys(L.shabbatot).sort().find(d => d >= today);
    const parashot = sh ? L.shabbatot[sh] : [];
    if (parashot.length) {
      const name = parashot.join('-');
      const el = document.getElementById('luach-parasha');
      el.innerHTML = 'פרשת השבוע: <a href="/sifriya/?parasha=' + encodeURIComponent(parashot[0]) + '">' + name + '</a>';
      el.hidden = false;
      showMatches('parasha', parashot, name, '/sifriya/?parasha=' + encodeURIComponent(parashot[0]));
    }
    // כל המועדים שמתקיימים עכשיו או מתחילים ב-30 הימים הקרובים (למשל ה' טבת, עשרה בטבת וכ"ד טבת יחד)
    const soon = addDays(today, 30);
    const moadim = L.moadim.filter(m => m.end >= today && m.start <= soon).slice(0, 5);
    if (moadim.length) {
      const el = document.getElementById('luach-moed');
      const one = m => {
        const now = m.start <= today, d = !now && hebDate(isoToDate(m.start));
        const days = Math.round((isoToDate(m.start) - isoToDate(today)) / 864e5);
        const when = now ? 'היום' : days === 1 ? 'מחר' : d ? d : m.start;
        return '<a href="/sifriya/?moed=' + encodeURIComponent(m.name) + '">' + m.name + '</a>' +
          (now ? ' <span class="muted">(עכשיו)</span>' : when && when.indexOf(m.name) < 0 && !(window.SAFA && when.indexOf(SAFA.t(m.name)) === 0) ? ' <span class="muted">(' + when + ')</span>' : '');
      };
      el.innerHTML = (moadim.length > 1 ? 'מועדים קרובים: ' : moadim[0].start <= today ? 'הזמן: ' : 'מתקרב: ') + moadim.map(one).join(' · ');
      el.hidden = false;
      moadim.forEach(m => showMatches('moed', [m.name], m.name, '/sifriya/?moed=' + encodeURIComponent(m.name)));
    }
  }).catch(() => {});

  // מציג בדף הבית את החומרים שמתאימים לפרשה / למועד.
  // לכל מועד קרוב יש חלק משלו: מעתיקים את החלק הראשון של המועדים ומסננים בו את הכרטיסים
  function showMatches(kind, names, label, more) {
    const tpl = document.getElementById('upcoming-' + kind); if (!tpl) return;
    let sec = tpl;
    if (kind === 'moed' && tpl.dataset.used) {
      sec = tpl.cloneNode(true); sec.removeAttribute('id'); sec.hidden = true;
      const after = [...document.querySelectorAll('[data-up="moed"]')].pop() || tpl;
      after.after(sec);
    }
    let n = 0;
    sec.querySelectorAll('[data-' + kind + ']').forEach(c => {
      const vals = (c.dataset[kind] || '').split('|');
      const ok = names.some(x => vals.includes(x));
      c.hidden = !ok || n >= 6; if (ok) n++;
    });
    if (!n) { if (sec !== tpl) sec.remove(); return; }
    sec.dataset.up = kind;
    if (sec === tpl) tpl.dataset.used = '1';
    sec.querySelector('.up-title').textContent = (kind === 'parasha' ? '📖 לפרשת השבוע: ' : '✨ ל') + label;
    const a = sec.querySelector('.up-more'); if (a) a.href = more;
    const ch = sec.querySelector('.up-more-ch'); if (ch) ch.href = more.replace('/sifriya/', '/chiddushim/');
    sec.hidden = false;
  }
})();
