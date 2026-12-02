// אזור תלמיד: כלים משותפים לכניסת תלמיד ולכניסת מורה.
// הנתונים נשמרים בגיליון הגוגל של המורה (דרך Google Apps Script), לא באתר.
window.Ezor = (function () {
  const root = document.getElementById('ezor');
  const API = ((root && root.dataset.api) || '').trim();

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  async function api(action, data) {
    let res;
    try {
      res = await fetch(API, { method: 'POST', body: JSON.stringify(Object.assign({ action }, data || {})) });
    } catch (e) {
      throw new Error('אין חיבור לשרת. בדקו את החיבור לאינטרנט. אם יש סינון באינטרנט, ייתכן שצריך לבקש אישור לאתר script.google.com');
    }
    let j;
    try { j = await res.json(); } catch (e) {
      throw new Error('התקבלה תשובה לא צפויה מהשרת. אם יש סינון באינטרנט, ייתכן שצריך לבקש אישור לאתר script.google.com');
    }
    if (!j.ok) throw new Error(j.error || 'שגיאה');
    return j;
  }

  // 125 → 2:05
  function time(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    const m = Math.floor(sec / 60), s = sec % 60;
    if (m >= 60) return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    return m + ':' + String(s).padStart(2, '0');
  }

  // "2026-12-02 20:13" → "02.12 20:13"
  function date(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}:\d{2})/.exec(s || '');
    return m ? m[3] + '.' + m[2] + ' ' + m[4] : (s || '');
  }

  function grade(correct, of) {
    const p = of ? correct / of : 0;
    return p >= 0.8 ? 'g-good' : p >= 0.5 ? 'g-mid' : 'g-low';
  }

  const store = {
    get(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  };

  return { root, API, esc, api, time, date, grade, store };
})();
