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
    // קוד ישן בגוגל שעוד לא מכיר את האפשרות החדשה
    if (!j.ok && j.error === 'פעולה לא מוכרת') throw new Error('האפשרות הזאת תעבוד אחרי שמדביקים בגוגל את הקוד החדש של אזור התלמיד (Code.gs) ומפרסמים גרסה חדשה. ראו במדריך.');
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

  /* ---------- תאריכים ---------- */
  const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  const isoD = iso => new Date(iso + 'T12:00:00');
  // תאריך עברי קצר (בלי שנה), או 05.12 אם אין
  function heb(iso) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(iso || '')) return iso || '';
    const d = isoD(iso.slice(0, 10));
    const h = window.hebDate ? window.hebDate(d) : null;
    return h ? h.split(' ').slice(0, -1).join(' ') : iso.slice(8, 10) + '.' + iso.slice(5, 7);
  }
  // "2026-12-02 20:13" → "י"א כסלו 20:13"
  function date(s) {
    const m = /^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})/.exec(s || '');
    return m ? heb(m[1]) + ' ' + m[2] : (s || '');
  }
  const daysBetween = (a, b) => Math.round((isoD(b) - isoD(a)) / 864e5);
  // מצב ההגשה של משימה
  function due(ad, today, done) {
    if (!ad) return null;
    const left = daysBetween(today, ad);
    const day = (left === 0 ? 'היום' : left === 1 ? 'מחר' : 'יום ' + DAYS[isoD(ad).getDay()] + ', ' + heb(ad));
    if (done) return { cls: 'due-ok', text: 'היה להגשה עד ' + heb(ad), left };
    if (left < 0) return { cls: 'due-late', text: 'באיחור! היה להגשה עד ' + heb(ad), left };
    if (left <= 1) return { cls: 'due-soon', text: 'להגשה ' + day, left };
    return { cls: 'due-far', text: 'להגשה עד ' + day, left };
  }

  /* ---------- דרגות ---------- */
  const LEVELS = [
    [0, 'מתחיל', '🌱'], [50, 'מתמיד', '📖'], [150, 'שקדן', '✏️'], [300, 'חרוץ', '⭐'],
    [500, 'למדן', '📚'], [800, 'בקיא', '🏅'], [1200, 'מצטיין', '🎖️'], [1700, 'אלוף', '🏆'], [2500, 'כתר תורה', '👑']
  ];
  // הצטיינויות: המורה קובע (מהגיליון). כל אחת: שם, סמל, על מה, כמה
  const BADGES = [];
  const BADGE_VAL = { 'נקודות': 'points', 'כוכבים': 'stars', 'משימות': 'done', 'משימות בלי טעויות': 'perfect', 'נקודות כיתה': 'kita', 'שאלות היום': 'yom', 'שאלות חזרה': 'chazara', 'ימי ספירת העומר': 'omer' };
  // הדרגות וההצטיינויות שהמורה קבע (מחליף את ברירת המחדל במקום, כדי שכל הקבצים יראו אותן)
  function setRank(rank) {
    if (!rank) return;
    if (rank.levels && rank.levels.length) LEVELS.splice(0, LEVELS.length, ...rank.levels);
    BADGES.splice(0, BADGES.length, ...(rank.badges || []));
  }
  const badgeHave = (b, pr) => Number((pr || {})[BADGE_VAL[b.kind]] || 0);
  const badgesOf = pr => BADGES.filter(b => badgeHave(b, pr) >= b.n);
  function badgeUp(b) {
    confetti(90);
    const o = document.createElement('div');
    o.className = 'ez-modal';
    o.innerHTML = `<div class="ez-modal-box ez-levelup"><div class="ez-lv-icon">${esc(b.icon)}</div><h2>הצטיינות חדשה!</h2><p>קיבלת את ההצטיינות <b>${esc(b.name)}</b></p><button class="btn gold">יופי!</button></div>`;
    document.body.appendChild(o);
    o.querySelector('button').onclick = () => o.remove();
    o.querySelector('button').focus();
  }

  function level(points) {
    let i = 0;
    while (i + 1 < LEVELS.length && points >= LEVELS[i + 1][0]) i++;
    const [min, name, icon] = LEVELS[i], next = LEVELS[i + 1];
    return {
      i, name, icon, min, next: next ? { min: next[0], name: next[1], icon: next[2] } : null,
      pct: next ? Math.round(100 * (points - min) / (next[0] - min)) : 100
    };
  }

  function grade(correct, of) {
    const p = of ? correct / of : 0;
    return p >= 0.8 ? 'g-good' : p >= 0.5 ? 'g-mid' : 'g-low';
  }
  const starsHtml = (n, max) => '<span class="ez-stars" aria-label="' + n + ' כוכבים">' + '★'.repeat(n) + '<i>' + '★'.repeat(Math.max(0, (max || 3) - n)) + '</i></span>';

  /* ---------- אפקטים ---------- */
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function confetti(n) {
    if (calm()) return;
    const box = document.createElement('div');
    box.className = 'ez-confetti';
    const bits = ['✦', '★', '◆', '●', '▲'], cols = ['#b8892f', '#e6cc85', '#5a3414', '#3d7a3a', '#c0552a', '#2f5f8a'];
    for (let k = 0; k < (n || 70); k++) {
      const s = document.createElement('span');
      s.textContent = bits[k % bits.length];
      s.style.left = Math.random() * 100 + 'vw';
      s.style.color = cols[k % cols.length];
      s.style.fontSize = 12 + Math.random() * 18 + 'px';
      s.style.animationDelay = Math.random() * 0.6 + 's';
      s.style.animationDuration = 1.8 + Math.random() * 1.4 + 's';
      s.style.setProperty('--x', (Math.random() * 160 - 80) + 'px');
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 3800);
  }
  // מספר שעולה בהדרגה
  function countUp(el, to, from) {
    if (!el) return;
    from = from || 0;
    if (calm() || to === from) { el.textContent = to; return; }
    const t0 = performance.now(), dur = 900;
    const step = t => { if (!el.isConnected) return; const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(from + (to - from) * p); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  // כוכבים שנדלקים אחד אחרי השני
  function popStars(el, n, max) {
    el.innerHTML = Array.from({ length: max || 3 }, (_, k) => `<span class="ez-star${k < n ? ' on' : ''}" style="animation-delay:${0.25 + k * 0.35}s">★</span>`).join('');
  }
  // who = { name, kita }: אם יש, אפשר להדפיס תעודת הצטיינות
  function levelUp(lv, who) {
    confetti(110);
    const o = document.createElement('div');
    o.className = 'ez-modal';
    o.innerHTML = `<div class="ez-modal-box ez-levelup"><div class="ez-lv-icon">${lv.icon}</div><h2>עלית דרגה!</h2><p>מעכשיו אתה <b>${esc(lv.name)}</b></p>
      <p class="ez-actions" style="justify-content:center"><button class="btn gold" data-ok>יופי!</button>${who ? '<button class="btn" data-cert>🖨️ תעודת הצטיינות</button>' : ''}</p></div>`;
    document.body.appendChild(o);
    o.querySelector('[data-ok]').onclick = () => o.remove();
    const c = o.querySelector('[data-cert]');
    if (c) c.onclick = () => cert(who.name, lv, who.kita);
    o.querySelector('[data-ok]').focus();
  }

  /* ---------- הדפסה ---------- */
  // הדפסה של חלק אחד מהדף
  function printHtml(html) {
    let box = document.getElementById('ez-print');
    if (!box) { box = document.createElement('div'); box.id = 'ez-print'; document.body.appendChild(box); }
    box.innerHTML = html;
    document.body.classList.add('ez-printing');
    const done = () => { document.body.classList.remove('ez-printing'); box.innerHTML = ''; window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(() => { window.print(); setTimeout(done, 1500); }, 300);
  }
  const shlomi = () => (window.Dmut && window.Dmut.svgCopy && window.Dmut.svgCopy()) || '';
  function hebToday() {
    const d = new Date();
    return (window.hebDate && window.hebDate(d)) || d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear();
  }
  // תעודת הצטיינות על עלייה בדרגה. lv = {name, icon}. אפשר כמה תלמידים: list = [{name, kita, lv}]
  function certHtml(name, lv, kita) {
    return `<div class="ez-cert">
      <div class="ez-cert-in">
        <div class="ez-cert-bsd">בס"ד</div>
        <div class="ez-cert-brand"><span class="logo-mark">א</span> אוצר למורה</div>
        <div class="ez-cert-title">תעודת הצטיינות</div>
        <div class="ez-cert-to">מוענקת בזה לתלמיד היקר</div>
        <div class="ez-cert-name">${esc(name)}</div>
        ${kita ? `<div class="ez-cert-kita">כיתה ${esc(kita)}</div>` : ''}
        <div class="ez-cert-for">על ההתמדה והשקידה בלימוד,<br>ועל העלייה לדרגת</div>
        <div class="ez-cert-lv"><span>${esc(lv.icon)}</span> ${esc(lv.name)}</div>
        <div class="ez-cert-bless">יישר כח! שתזכה להמשיך לעלות במעלות התורה</div>
        <div class="ez-cert-foot"><span>${esc(hebToday())}</span><span class="ez-cert-sign">המורה</span></div>
        ${window.Dmut ? `<div class="ez-cert-dm">${shlomi()}</div>` : ''}
      </div></div>`;
  }
  function cert(name, lv, kita) { printHtml(certHtml(name, lv, kita)); }
  function certs(list) { printHtml(list.map(x => certHtml(x.name, x.lv, x.kita)).join('')); }
  function confirmBox(text, yes, no) {
    return new Promise(res => {
      const o = document.createElement('div');
      o.className = 'ez-modal';
      o.innerHTML = `<div class="ez-modal-box"><p>${esc(text)}</p><p class="ez-actions" style="justify-content:center"><button class="btn gold" data-v="1">${esc(yes)}</button><button class="btn ghost" data-v="">${esc(no)}</button></p></div>`;
      document.body.appendChild(o);
      o.querySelectorAll('button').forEach(b => b.onclick = () => { o.remove(); res(!!b.dataset.v); });
    });
  }

  const store = {
    get(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  };

  // הכלים למורה (גלגל, "מי עונה?", לוח דיגיטלי לכיתה...) מחזיקים רשימות תלמידים שהגיעו מכאן.
  // כשכניסת המורה טוענת את התלמידים, משאירים להם העתק (שמות, משתמשים וכיתות, בלי סיסמאות), והרשימות שלהם מתעדכנות לבד.
  // רק במחשב שכבר יש בו רשימה כזאת
  function rememberStudents(studs) {
    try {
      const R = JSON.parse(localStorage.getItem('otzar_reshimot_v1') || 'null');
      if (!R || !R.lists || !Object.keys(R.lists).some(k => R.lists[k] && R.lists[k].users)) return;
      const s = (studs || []).filter(x => x && String(x.u || '').trim()).map(x => ({ u: String(x.u).trim(), name: String(x.name || x.u).trim(), kita: String(x.kita || '').trim() }));
      localStorage.setItem('otzar_ezor_talmidim_v1', JSON.stringify({ at: Date.now(), studs: s }));
    } catch (e) {}
  }

  return { root, API, esc, api, rememberStudents, time, date, heb, due, LEVELS, BADGES, setRank, badgesOf, badgeHave, badgeUp, level, grade, starsHtml, confetti, countUp, popStars, levelUp, confirmBox, store, printHtml, cert, certs, hebToday };
})();
