// כניסת מורה, לשונית "🏫 אזורי מורים": פתיחת אזור תלמיד נפרד למורה אחר (עד 5), סיסמה, סגירה ומחיקה.
// המורה שמקבל אזור לא מנהל את האתר. מה מותר לו ומה לא נקבע בשרת (Code.gs, "אזורי מורים").
window.EzAzorim = (function () {
  const E = window.Ezor;
  if (!E) return null;
  const { esc, api, date, heb, confirmBox } = E;
  const toast = t => (window.siteToast ? window.siteToast(t) : alert(t));
  const errP = m => `<p class="ez-err" role="alert">${esc(m)}</p>`;
  let el, pw, L = [], max = 5, show = {}, letter = 0;

  // ההודעה שיהודה שולח למורה
  const msgFor = z => `שלום ${z.name},

פתחתי לך אזור תלמיד משלך באתר "אוצר למורה", לתקופת ניסיון ובחינם.

הכניסה שלך:
${location.origin}/talmid/more/
הסיסמה: ${z.pw}

הכניסה של התלמידים:
${location.origin}/talmid/
(לכל תלמיד יש שם משתמש וסיסמה. את הפתקים מדפיסים מהלשונית "תלמידים")

איך מתחילים:
1. בלשונית "תלמידים" מוסיפים את התלמידים. מספיק שם פרטי.
2. בלשונית "משימות" ${z.open ? 'כותבים שאלות משלך או מדביקים דף עבודה מוורד, או בוחרים מצגת, משחק או תוכנה מהאתר' : 'בוחרים מצגת, משחק או תוכנה מהאתר'}, ושולחים לתלמידים.
3. בלשונית "הודעות ויעד" כותבים הודעה לתלמידים.
אותה סיסמה מחברת גם את לוח הנקודות ואת הלוח הדיגיטלי לכיתה לתלמידים שלך.

${z.open ? 'התלמידים יכולים לשאול אותך שאלות. הן מגיעות רק אליך, ללשונית "שאלות מתלמידים". תלמיד לא יכול לכתוב לתלמיד אחר.' : 'בתקופת הניסיון אי אפשר להעלות חומר משלך, והתלמידים לא יכולים לכתוב לך דרך האתר.'}
אשמח לשמוע מה טוב ומה חסר. הכפתור "הערות והצעות" נמצא למעלה, בכניסת המורה.`;

  async function start(target, password) { el = target; pw = password; show = {}; letter = 0; await go('ezorim', {}, 'טוען את האזורים...'); }

  async function go(action, data, wait) {
    if (wait) el.innerHTML = `<div class="panel empty">${esc(wait)}</div>`;
    try {
      const r = await api(action, Object.assign({ pw }, data));
      L = r.list; max = r.max; render();
      return true;
    } catch (e) {
      if (wait && action === 'ezorim') {
        el.innerHTML = `<div class="panel">${errP(e.message)}<button class="btn" id="az-retry">לנסות שוב</button></div>`;
        el.querySelector('#az-retry').onclick = () => start(el, pw);
      } else { render(); el.querySelector('#az-msg').innerHTML = errP(e.message); }
      return false;
    }
  }

  function copy(z) {
    const t = msgFor(z), done = () => toast('ההודעה הועתקה. אפשר להדביק אותה במייל');
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done, () => { letter = z.n; render(); });
    else { letter = z.n; render(); }
  }

  function render() {
    const free = max - L.length;
    el.innerHTML = `<section class="panel ez-tlist ez-azorim">
      <h2>🏫 אזורי מורים <small class="muted">(${L.length} מתוך ${max})</small></h2>
      <p class="muted small">לכל מורה אזור נפרד עם התלמידים, המשימות והנקודות שלו. הוא לא רואה את התלמידים שלך ולא של מורים אחרים, ואין לו גישה לניהול האתר. אתה, כבעל הגיליון, יכול לראות את הכל.</p>
      <p class="small">✓ מותר לו: תלמידים, משימות מהחומרים והתוכנות שבאתר, הודעות לתלמידים, יעדים, נקודות, דרגות ודוחות.<br>✍️ כש"שאלות וכתיבה" פתוח: המורה כותב גם משימות ושאלות משלו, והתלמידים שואלים אותו שאלות פרטיות. תלמיד לא יכול לכתוב לתלמיד אחר.<br>✗ סגור לכולם: העלאת קבצים, ושליחת קבצים מתלמיד למורה.</p>
      <div id="az-msg"></div>
      ${free > 0 ? `<form class="st-form" id="az-new"><label>שם המורה<input name="name" class="ez-in" required minlength="2" maxlength="60" placeholder="למשל: הרב ישראל"></label>
        <p class="ez-actions"><button class="btn gold">+ פתיחת אזור</button></p></form>` : '<p class="muted">כל האזורים תפוסים. כדי לפתוח אזור למורה אחר, סוגרים ומוחקים אזור שלא צריך.</p>'}
      ${L.map(z => `<div class="ez-trow az-row${z.on ? '' : ' off'}">
        <div class="ez-trow-main"><b>${esc(z.name)}</b>${z.on ? '' : ' <span class="tag">סגור</span>'}
          <div class="small muted">${z.studs === 1 ? 'תלמיד אחד' : z.studs + ' תלמידים'} · ${z.tasks === 1 ? 'משימה אחת' : z.tasks + ' משימות'} · ${z.results === 1 ? 'הגשה אחת' : z.results + ' הגשות'}${z.last ? ' · הגשה אחרונה: ' + esc(date(z.last)) : ''} · נפתח ב${esc(heb(z.date))}</div>
          <div class="small">סיסמת המורה: ${show[z.n] ? `<b dir="ltr">${esc(z.pw)}</b>` : `<button class="linkbtn" data-show="${z.n}">הצגה</button>`}</div></div>
        <span class="ez-trow-btns">
          ${z.on ? `<button class="btn sm" data-copy="${z.n}">📋 העתקת הודעה למורה</button>` : ''}
          <button class="btn ghost sm" data-ren="${z.n}">✏️ שם</button>
          <button class="btn ghost sm" data-npw="${z.n}">🔄 סיסמה חדשה</button>
          ${z.open == null ? '' : `<button class="btn ghost sm" data-ktiva="${z.n}" aria-pressed="${z.open}">✍️ שאלות וכתיבה: ${z.open ? 'פתוח' : 'סגור'}</button>`}
          <button class="btn ghost sm" data-on="${z.n}">${z.on ? '🔒 סגירה' : '🔓 פתיחה'}</button>
          ${z.on ? '' : `<button class="btn ghost sm" data-del="${z.n}">🗑️ מחיקה</button>`}
        </span></div>
        ${letter === z.n ? `<textarea class="ez-in az-letter" rows="12" readonly aria-label="הודעה למורה">${esc(msgFor(z))}</textarea>` : ''}`).join('')}
    </section>`;
    const of = n => L.find(z => z.n === +n), on = (s, fn) => el.querySelectorAll(`[data-${s}]`).forEach(b => b.onclick = () => fn(of(b.dataset[s]), b));
    const f = el.querySelector('#az-new');
    if (f) f.onsubmit = async e => {
      e.preventDefault();
      const name = f.name.value.trim(), had = L.map(z => z.n);
      if (!await go('ezorPtach', { name }, 'פותח את האזור. זה לוקח בערך חצי דקה...')) return;
      const z = L.find(x => !had.includes(x.n));
      if (z) { show[z.n] = 1; letter = z.n; render(); toast('האזור נפתח ✓'); }
    };
    on('show', z => { show[z.n] = 1; render(); });
    on('copy', copy);
    on('ren', async z => {
      const name = prompt('השם של המורה:', z.name);
      if (name && name.trim() && name.trim() !== z.name) go('ezorShina', { n: z.n, name: name.trim() }, 'שומר...');
    });
    on('npw', async z => {
      if (!await confirmBox(`לתת ל${z.name} סיסמה חדשה? הסיסמה הישנה תפסיק לעבוד.`, 'כן', 'ביטול')) return;
      show[z.n] = 1; go('ezorShina', { n: z.n, sisma: true }, 'שומר...');
    });
    on('ktiva', async z => {
      if (z.open && !await confirmBox(`לסגור אצל ${z.name} את השאלות והכתיבה? המורה ישלח רק חומר מהאתר, והתלמידים לא יוכלו לשאול אותו. משימות ושאלות שכבר נשלחו לא נמחקות.`, 'כן, לסגור', 'ביטול')) return;
      go('ezorShina', { n: z.n, open: !z.open }, 'שומר...');
    });
    on('on', async z => {
      if (z.on && !await confirmBox(`לסגור את האזור של ${z.name}? המורה והתלמידים שלו לא יוכלו להיכנס. שום דבר לא נמחק, ואפשר לפתוח שוב.`, 'כן, לסגור', 'ביטול')) return;
      letter = 0; go('ezorShina', { n: z.n, on: !z.on }, 'שומר...');
    });
    on('del', z => {
      const shem = prompt(`מחיקה של האזור מוחקת לתמיד את התלמידים, המשימות והתוצאות שלו.\nכדי למחוק, כותבים כאן את השם: ${z.name}`);
      if (shem && shem.trim()) { letter = 0; go('ezorMechak', { n: z.n, shem: shem.trim() }, 'מוחק...'); }
    });
    const ta = el.querySelector('.az-letter');
    if (ta) ta.onfocus = () => ta.select();
  }

  return start;
})();
