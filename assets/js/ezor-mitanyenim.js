// כניסת מורה: מי ביקש הרשמה לאזור התלמיד (מדף ההיכרות), כמה הם, ושליחת מייל כשמוכן.
window.EzMitanyenim = (function () {
  const { esc, api, date, confirmBox } = window.Ezor;
  const PLACE = '(כאן כותבים איך מצטרפים)';
  const SUBJECT = 'אזור התלמיד של אוצר למורה נפתח להרשמה';
  const BODY = `שלום {שם},

ביקשתם לדעת מתי אזור התלמיד באתר "אוצר למורה" ייפתח לעוד כיתות. הוא מוכן, ואפשר להצטרף.

${PLACE}

להיכרות עם אזור התלמיד:
https://otzar-hamelamed.github.io/talmid/hekerut/

זה המייל היחיד שנשלח לפי הבקשה שלכם.
אוצר למורה`;
  const DRAFT = 'ezor_mit_mail';
  let el, pw, onCount, list = [], off = {}, note = '';

  async function start(target, password, count) {
    el = target; pw = password; onCount = count; off = {}; note = '';
    load();
  }
  async function load() {
    el.innerHTML = '<div class="panel empty">טוען את הבקשות...</div>';
    try { list = (await api('mitanyenim', { pw })).list; }
    catch (e) {
      el.innerHTML = `<div class="panel"><p class="ez-err" role="alert">${esc(e.message)}</p><button class="btn" id="mt-retry">לנסות שוב</button></div>`;
      el.querySelector('#mt-retry').onclick = load;
      return;
    }
    render();
  }

  const draft = () => { try { return JSON.parse(localStorage.getItem(DRAFT) || 'null') || {}; } catch (e) { return {}; } };
  const waiting = () => list.filter(x => !x.sent);
  const chosen = () => waiting().filter(x => !off[x.id]);
  const weekAgo = () => { const d = new Date(Date.now() - 7 * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  function render() {
    onCount(list.length);
    const n = w => list.filter(x => x.who === w).length, week = list.filter(x => x.date.slice(0, 10) >= weekAgo()).length, sent = list.length - waiting().length;
    const tile = (k, v) => `<div class="panel st-tile"><small>${k}</small><b>${v}</b></div>`, d = draft();
    el.innerHTML = `
      <div class="st-head"><h2>✋ מתעניינים באזור התלמיד</h2>
        <button class="btn ghost sm" id="mt-fresh">רענון</button> <a class="btn ghost sm" href="/talmid/hekerut/" target="_blank" rel="noopener">לדף ההיכרות</a></div>
      <div class="st-tiles">${tile('ביקשו הרשמה', list.length)}${tile('מהם מורים', n('מורה'))}${tile('בשבוע האחרון', week)}${tile('כבר קיבלו מייל', sent)}</div>
      ${note ? `<p class="ez-ok" role="status">${esc(note)}</p>` : ''}
      ${!list.length ? '<div class="panel empty">עוד אין בקשות. כשמישהו יבקש הרשמה בדף ההיכרות, הוא יופיע כאן.</div>' : `
      <p class="muted small">${['מורה', 'מנהל', 'הורה', 'אחר'].filter(n).map(w => w + ': ' + n(w)).join(' · ')}. הרשימה שמורה גם בגיליון, בדף "מתעניינים".</p>
      <div class="ez-table-wrap"><table class="ez-table mt-table">
        <thead><tr><th>${waiting().length ? '<input type="checkbox" id="mt-all" aria-label="לבחור את כל מי שמחכה למייל">' : ''}</th><th>שם</th><th>מייל</th><th>מי</th><th>מוסד והערה</th><th>מתי ביקש</th><th>מייל</th><th></th></tr></thead>
        <tbody>${list.map(x => `<tr>
          <td>${x.sent ? '' : `<input type="checkbox" data-pick="${esc(x.id)}" ${off[x.id] ? '' : 'checked'} aria-label="לשלוח ל${esc(x.name)}">`}</td>
          <th class="ez-name">${esc(x.name)}</th><td><a href="mailto:${esc(x.mail)}" dir="ltr">${esc(x.mail)}</a></td><td>${esc(x.who)}</td>
          <td class="mt-note">${esc(x.mosad)}${x.mosad && x.note ? '<br>' : ''}${x.note ? `<small>${esc(x.note)}</small>` : ''}</td>
          <td>${esc(date(x.date))}</td><td>${x.sent ? '✓ ' + esc(date(x.sent)) : 'מחכה'}</td>
          <td><button class="btn ghost sm" data-del="${esc(x.id)}" aria-label="מחיקת ${esc(x.name)} מהרשימה">מחיקה</button></td></tr>`).join('')}</tbody></table></div>
      ${waiting().length ? `
      <form class="panel mt-mail" id="mt-mail">
        <h3>✉️ מייל למי שמחכה</h3>
        <p class="muted small">שולחים כשאזור התלמיד מוכן לעוד כיתות. כל אחד מקבל מייל נפרד, פעם אחת, ואף אחד לא רואה את הכתובות של האחרים. המייל יוצא מחשבון הגוגל שלך, ולכן הכתובת שלך מופיעה בו. גוגל מרשה בערך 100 מיילים ביום.</p>
        <label>נושא<input class="ez-in" name="subject" maxlength="150" value="${esc(d.subject || SUBJECT)}"></label>
        <label>תוכן ({שם} מתחלף בשם של כל אחד)<textarea class="ez-in" name="body" rows="12" maxlength="5000">${esc(d.body || BODY)}</textarea></label>
        <div id="mt-msg" role="status"></div>
        <div class="mt-test"><label>מייל ניסיון, רק אליך<input class="ez-in" name="test" type="email" dir="ltr" autocomplete="email"></label><button class="btn ghost" type="button" id="mt-test">שליחת ניסיון</button></div>
        <p class="ez-actions"><button class="btn gold" type="submit" id="mt-send"></button> <button class="btn ghost" type="button" id="mt-copy">העתקת הכתובות</button></p>
      </form>` : ''}`}`;
    note = '';
    el.querySelector('#mt-fresh').onclick = load;
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => del(b.dataset.del));
    const f = el.querySelector('#mt-mail');
    if (!f) return;
    const all = el.querySelector('#mt-all'), send = f.querySelector('#mt-send');
    const picks = () => {
      const c = chosen().length;
      all.checked = c === waiting().length; all.indeterminate = c > 0 && !all.checked;
      send.disabled = !c;
      send.textContent = !c ? 'לא נבחר אף אחד' : c === 1 ? 'שליחה לאדם אחד' : `שליחה ל־${c} אנשים`;
    };
    el.querySelectorAll('[data-pick]').forEach(b => b.onchange = () => { off[b.dataset.pick] = !b.checked; picks(); });
    all.onchange = () => { waiting().forEach(x => { off[x.id] = !all.checked; }); el.querySelectorAll('[data-pick]').forEach(b => { b.checked = all.checked; }); picks(); };
    picks();
    const keep = () => { try { localStorage.setItem(DRAFT, JSON.stringify({ subject: f.subject.value, body: f.body.value })); } catch (e) {} };
    f.subject.oninput = f.body.oninput = keep;
    const say = (t, ok) => { f.querySelector('#mt-msg').innerHTML = `<p class="${ok ? 'ez-ok' : 'ez-err'}">${esc(t)}</p>`; };
    const lock = on => { f.querySelectorAll('button').forEach(b => { b.disabled = on; }); if (!on) picks(); };
    f.querySelector('#mt-copy').onclick = async () => {
      const t = chosen().map(x => x.mail).join(', ');
      try { await navigator.clipboard.writeText(t); say('הכתובות הועתקו. אם שולחים מתיבה אחרת, מדביקים אותן בשדה "עותק מוסתר".', true); } catch (e) { say('ההעתקה לא הצליחה. אפשר להעתיק מהגיליון.'); }
    };
    f.querySelector('#mt-test').onclick = async () => {
      if (!f.test.value.trim()) { say('כתבו את המייל שלך, כדי לקבל אליו את הניסיון'); return f.test.focus(); }
      lock(true);
      try { await api('mitanyenShlach', { pw, subject: f.subject.value, body: f.body.value, test: f.test.value }); say('הניסיון נשלח. כדאי לבדוק איך הוא נראה לפני ששולחים לכולם.', true); }
      catch (e) { say(e.message); }
      lock(false);
    };
    f.onsubmit = async e => {
      e.preventDefault();
      if (f.body.value.includes(PLACE)) { say('עוד צריך לכתוב במייל איך מצטרפים, במקום המשפט שבסוגריים.'); return f.body.focus(); }
      const who = chosen();
      if (!who.length || !await confirmBox(`לשלוח עכשיו את המייל ל${who.length === 1 ? '־' + who[0].name : '־' + who.length + ' אנשים'}? אי אפשר לבטל אחרי השליחה.`, 'לשלוח', 'לא עכשיו')) return;
      lock(true); send.textContent = 'שולח...';
      try {
        const r = await api('mitanyenShlach', { pw, subject: f.subject.value, body: f.body.value, ids: who.map(x => x.id) });
        list = r.list;
        note = `נשלחו ${r.sent} מיילים.` + (r.failed.length ? ` לא הצליח אל: ${r.failed.join(', ')}.` : '') + (r.over ? ` נשארו ${r.over} שעוד לא נשלחו, כי נגמרה המכסה או הזמן. שולחים להם בלחיצה נוספת, ואם צריך מחר.` : '');
        const y = window.scrollY; render(); window.scrollTo(0, y);
        el.querySelector('.st-tiles').scrollIntoView({ block: 'center' });
      } catch (x) { lock(false); say(x.message); }
    };
  }

  async function del(id) {
    const x = list.find(y => y.id === id);
    if (!await confirmBox(`למחוק את ${x.name} מהרשימה? הפרטים יימחקו גם מהגיליון.`, 'למחוק', 'ביטול')) return;
    try { list = (await api('mitanyenMechak', { pw, id })).list; note = x.name + ' נמחק מהרשימה.'; render(); }
    catch (e) { confirmBox(e.message, 'אישור', 'סגירה'); }
  }
  return start;
})();
