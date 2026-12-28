// שלט לכיתה - מה שמשותף ל"שלט לכיתה" (shelet.html) ולהקלדה ישר על "לוח דיגיטלי לכיתה" (kita-haklada.js):
// השלטים המוכנים, השלטים האחרונים, הגדלת הטקסט עד שהוא ממלא את המסך, והקלדה ישר על הלוח.
window.SHELET = (function () {
  'use strict';
  const { store } = K, KEY = 'otzar_shelet_v1';
  const S = Object.assign({ theme: 0, recent: [], ktav: '' }, store.get(KEY, {}));
  const save = () => store.set(KEY, S);
  const READY = ['שקט בבקשה 🤫', 'פותחים את הספרים 📖', 'עובדים בשקט ✍️', 'עבודה בזוגות 👥', 'מסדרים את הכיתה 🧹', 'מתכוננים לתפילה', 'יפה מאוד! ⭐', 'עוד 5 דקות ⏳'].map(x => window.SAFA ? SAFA.t(x) : x);
  function remember(t) {
    t = String(t || '').trim();
    if (!t || READY.includes(t)) return;
    S.recent = [t].concat(S.recent.filter(x => x !== t)).slice(0, 8); save();
  }
  // מגדיל את הטקסט עד שהוא ממלא את המסך.
  // בהקלדה חיה יש גודל מרבי, כדי שהאות הראשונה לא תתפוס את כל הלוח
  function fit(el, box, live) {
    const W = box.clientWidth - 2 * parseFloat(getComputedStyle(box).paddingLeft) + 1, H = box.clientHeight * 0.85;
    let lo = 10, hi = live ? Math.min(600, box.clientHeight * 0.35) : 600;
    while (hi - lo > 2) { const m = (lo + hi) / 2; el.style.fontSize = m + 'px'; (el.scrollWidth <= W && el.scrollHeight <= H) ? lo = m : hi = m; }
    el.style.fontSize = lo + 'px';
  }
  function editable(el) { try { el.contentEditable = 'plaintext-only'; } catch (e) { el.contentEditable = 'true'; } }
  function caretToEnd(el) { el.focus({ preventScroll: true }); const g = getSelection(); g.selectAllChildren(el); g.collapseToEnd(); }
  return { S, save, READY, remember, fit, editable, caretToEnd };
})();
