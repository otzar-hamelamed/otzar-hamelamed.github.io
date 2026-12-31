// כניסת מורה - תוספות: אתגרים ומבצעים (חמשת הראשונים, מבצעים, שאלת היום וחוקר התורה, אתגר חזרה, ספירת העומר)
// ושאלות פרטיות מהתלמידים.
(function () {
  const E = window.Ezor;
  if (!E) return;
  const { esc, api, heb } = E;
  const toast = t => (window.siteToast ? siteToast(t) : alert(t));
  const errP = m => '<p class="ez-err" role="alert">' + esc(m) + '</p>';
  const busy = (b, t) => { b.disabled = true; b.dataset.label = b.textContent; b.textContent = t || 'שומר...'; };
  const free = b => { b.disabled = false; if (b.dataset.label) b.textContent = b.dataset.label; };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  /* ---------- 🏆 אתגרים ומבצעים ---------- */
  window.EzEtgarim = function (el, pw, kitot, D) {
    let S = null, MIV = null, YOM = null, yEdit = null, mEdit = null;
    async function load() {
      el.innerHTML = '<div class="panel empty">טוען...</div>';
      try {
        const [a, b, c] = await Promise.all([api('hagdarotGet', { pw }), api('mivtzaim', { pw }), api('yomList', { pw })]);
        S = a.set; MIV = b.list; YOM = c.list;
        render();
      } catch (err) { el.innerHTML = `<div class="panel">${errP(err.message)}<button class="btn" id="eg-retry">לנסות שוב</button></div>`; el.querySelector('#eg-retry').onclick = load; }
    }
    const saveSet = async (set, b) => {
      if (b) busy(b);
      try { S = (await api('hagdarotSave', { pw, set })).set; toast('נשמר ✓'); render(); }
      catch (err) { if (b) free(b); toast(err.message); }
    };
    const nosim = () => [...new Set(D.tasks.map(t => t.nose).concat((YOM || []).map(y => y.nose)).filter(Boolean))].sort();
    const mivState = m => !m.active ? ['off', 'כבוי'] : m.ad && m.ad < today() ? ['past', 'הסתיים'] : m.me && m.me > today() ? ['soon', 'יתחיל ב' + heb(m.me)] : ['on', '🔥 פועל עכשיו'];
    const omerStuds = () => D.students.filter(s => s.progress && s.progress.omer).sort((a, b) => b.progress.omer - a.progress.omer);
    const chokers = () => D.students.filter(s => s.progress && s.progress.yom).sort((a, b) => b.progress.yom - a.progress.yom);
    const yesNo = v => String(v || '').trim() !== 'לא';

    function render() {
      const top = S['חמשת הראשונים'] || 'כיתה', by = S['חמשת הראשונים לפי'] || 'הכל';
      const yTopics = String(S['שאלת היום - נושאים'] || '').split(/[,،]/).map(x => x.trim()).filter(Boolean);
      const m = mEdit || { shem: '', lemi: [], me: today(), ad: '', kefel: 2, al: [] };
      const y = yEdit || { nose: '', q: '', right: '', wrong: ['', '', ''], hint: '', date: '', lemi: '' };
      el.innerHTML = `
      <div class="eg">
        <section class="panel">
          <h2>🏆 חמשת הראשונים</h2>
          <p class="small muted">טבלה באזור התלמיד עם חמשת התלמידים שצברו הכי הרבה נקודות.</p>
          <div class="chips" role="group" aria-label="למי מוצגת הטבלה">${[['כיתה', 'מהכיתה של התלמיד'], ['כולם', 'מכל הכיתות'], ['לא', 'לא להציג']].map(([v, l]) => `<button data-top="${v}" class="${top === v ? 'on' : ''}">${l}</button>`).join('')}</div>
          <div class="chips" role="group" aria-label="לפי אילו נקודות">${[['הכל', 'כל הנקודות'], ['שבוע', 'רק הנקודות של השבוע']].map(([v, l]) => `<button data-by="${v}" class="${by === v ? 'on' : ''}">${l}</button>`).join('')}</div>
        </section>

        <section class="panel">
          <h2>🔥 מבצעים לזמן מוגבל</h2>
          <p class="small muted">בזמן המבצע התלמידים מקבלים יותר נקודות על משימות. אצל התלמיד מופיע פס של המבצע, ומשימות במבצע מסומנות ב-🔥.</p>
          ${MIV.length ? `<div class="eg-list">${MIV.map(x => { const [c, t] = mivState(x); return `<div class="eg-row ${c}">
            <div><b>${esc(x.shem)}</b> <span class="tag eg-st-${c}">${t}</span>
              <div class="small muted">×${x.kefel} · ${esc(x.lemi)} · ${x.me ? esc(heb(x.me)) : ''} עד ${esc(heb(x.ad))}${x.al ? ' · רק: ' + esc(x.al) : ' · כל המשימות'}</div></div>
            <span class="eg-btns"><button class="btn ghost sm" data-medit="${esc(x.id)}">✏️</button><button class="btn ghost sm" data-mact="${esc(x.id)}">${x.active ? 'כיבוי' : 'הפעלה'}</button><button class="btn ghost sm" data-mdel="${esc(x.id)}" aria-label="מחיקה">🗑️</button></span></div>`; }).join('')}</div>` : ''}
          <details class="eg-form"${mEdit || !MIV.length ? ' open' : ''}><summary>${mEdit ? '✏️ עריכת מבצע' : '+ מבצע חדש'}</summary>
            <div class="ez-form">
              <label>שם המבצע<input id="m-shem" class="ez-in" value="${esc(m.shem)}" placeholder="למשל: שבוע החזרה"></label>
              <label>פי כמה נקודות<select id="m-kefel" class="ez-in">${[[1.5, '×1.5'], [2, '×2 (נקודות כפולות)'], [3, '×3 (משולשות)']].map(([v, l]) => `<option value="${v}"${+m.kefel === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
              <label>מתאריך<input id="m-me" type="date" class="ez-in" value="${esc(m.me)}"></label>
              <label>עד תאריך (כולל)<input id="m-ad" type="date" class="ez-in" value="${esc(m.ad)}"></label>
              <div class="ez-lbl">למי<div class="chips" id="m-lemi">${kitot.map(k => `<button type="button" data-k="${esc(k)}" class="${m.lemi.includes(k) ? 'on' : ''}">כיתה ${esc(k)}</button>`).join('')}<button type="button" data-k="כולם" class="${!m.lemi.length || m.lemi.includes('כולם') ? 'on' : ''}">כולם</button></div></div>
              <div class="ez-lbl">על אילו משימות <small class="muted">(בלי בחירה = כל המשימות)</small><div class="chips eg-al" id="m-al">
                ${nosim().map(n => `<button type="button" data-al="${esc(n)}" class="${m.al.includes(n) ? 'on' : ''}">נושא: ${esc(n)}</button>`).join('')}
                ${D.tasks.filter(t => t.active).slice(-15).map(t => `<button type="button" data-al="${esc(t.kod)}" class="${m.al.includes(t.kod) ? 'on' : ''}">📝 ${esc(t.shem)}</button>`).join('')}</div></div>
            </div>
            <p class="ez-actions"><button class="btn gold" id="m-save">${mEdit ? 'שמירה' : 'הפעלת המבצע 🔥'}</button>${mEdit ? ' <button class="btn ghost" id="m-cancel">ביטול</button>' : ''}</p>
          </details>
        </section>

        <section class="panel"${E.ezor && !E.ezor.open ? ' style="display:none"' : ''}>
          <h2>❓ שאלת היום וחוקר התורה</h2>
          <p class="small muted">בכל יום התלמיד רואה שאלה אחת בכניסה. הוא מחפש את התשובה בספרים, ויש לו שני ניסיונות. אחרי ניסיון אחד מופיע הרמז "איפה לחפש". תשובה נכונה בניסיון הראשון = 10 נקודות, בשני = 5. מי שמגיע ליעד נהיה "חוקר התורה" 🏅.</p>
          <div class="ez-form">
            <label class="ez-check"><input type="checkbox" id="y-on" ${yesNo(S['שאלת היום']) ? 'checked' : ''}> להציג את שאלת היום לתלמידים</label>
            <label>יעד "חוקר התורה" (כמה תשובות נכונות)<input id="y-goal" type="number" min="1" max="1000" class="ez-in" value="${esc(S['חוקר התורה - יעד'] || '20')}"></label>
            ${nosim().length ? `<div class="ez-lbl">מאילו נושאים <small class="muted">(בלי בחירה = מכולם)</small><div class="chips" id="y-topics">${nosim().map(n => `<button type="button" data-t="${esc(n)}" class="${yTopics.includes(n) ? 'on' : ''}">${esc(n)}</button>`).join('')}</div></div>` : ''}
          </div>
          <p class="ez-actions"><button class="btn sm" id="y-setsave">שמירת ההגדרות</button></p>
          <details class="eg-form"${yEdit || !YOM.length ? ' open' : ''}><summary>${yEdit ? '✏️ עריכת שאלה' : '+ שאלה חדשה'}</summary>
            <div class="ez-form">
              <label class="ez-wide">השאלה<input id="y-q" class="ez-in" value="${esc(y.q)}"></label>
              <label>התשובה הנכונה<input id="y-right" class="ez-in" value="${esc(y.right)}" placeholder="אפשר כמה, עם ; ביניהן"></label>
              <label>נושא<input id="y-nose" class="ez-in" list="y-nosim" value="${esc(y.nose)}"><datalist id="y-nosim">${nosim().map(n => `<option value="${esc(n)}">`).join('')}</datalist></label>
              <label>תשובה שגויה 1 <small class="muted">(בלי שגויות = התלמיד כותב)</small><input id="y-w0" class="ez-in" value="${esc(y.wrong[0] || '')}"></label>
              <label>תשובה שגויה 2<input id="y-w1" class="ez-in" value="${esc(y.wrong[1] || '')}"></label>
              <label>תשובה שגויה 3<input id="y-w2" class="ez-in" value="${esc(y.wrong[2] || '')}"></label>
              <label class="ez-wide">איפה לחפש (רמז)<input id="y-hint" class="ez-in" value="${esc(y.hint)}" placeholder="למשל: בפרשת השבוע, בפרק ..."></label>
              <label>ביום מסוים (לא חובה)<input id="y-date" type="date" class="ez-in" value="${esc(y.date)}"></label>
              <label>למי<input id="y-lemi" class="ez-in" list="y-kitot" value="${esc(y.lemi || 'כולם')}"><datalist id="y-kitot"><option value="כולם">${kitot.map(k => `<option value="${esc(k)}">`).join('')}</datalist></label>
            </div>
            <p class="small muted">בלי תאריך, השאלות מתחלפות לבד כל יום, לפי הסדר.</p>
            <p class="ez-actions"><button class="btn gold" id="y-save">${yEdit ? 'שמירה' : 'הוספת השאלה'}</button>${yEdit ? ' <button class="btn ghost" id="y-cancel">ביטול</button>' : ''}</p>
          </details>
          ${YOM.length ? `<div class="eg-list">${YOM.map(x => `<div class="eg-row${x.active ? '' : ' off'}">
            <div><b>${esc(x.q)}</b>${x.nose ? ` <span class="tag">${esc(x.nose)}</span>` : ''}${x.date ? ` <span class="tag">${esc(heb(x.date))}</span>` : ''}
              <div class="small muted">תשובה: ${esc(x.right.join(' / '))} · ${x.answered} ענו נכון${x.active ? '' : ' · כבויה'}</div></div>
            <span class="eg-btns"><button class="btn ghost sm" data-yedit="${esc(x.id)}">✏️</button><button class="btn ghost sm" data-yact="${esc(x.id)}">${x.active ? 'כיבוי' : 'הפעלה'}</button><button class="btn ghost sm" data-ydel="${esc(x.id)}" aria-label="מחיקה">🗑️</button></span></div>`).join('')}</div>` : '<p class="muted">עוד אין שאלות. כל שאלה שתוסיף תופיע לתלמידים ביום שלה.</p>'}
          ${chokers().length ? `<p class="small"><b>🔎 חוקרי התורה:</b> ${chokers().slice(0, 30).map(s => `${esc(s.name)} (${s.progress.yom})`).join(', ')}</p>` : ''}
        </section>

        <section class="panel">
          <h2>🔁 אתגר חזרה</h2>
          <p class="small muted">שאלות שהתלמיד טעה בהן (בחירה או כתיבה) חוזרות אליו אחרי יום, אחרי שבוע ואחרי חודש. זה רשות לתלמיד, וכל תשובה נכונה = 5 נקודות. תשובה לא נכונה מחזירה את השאלה למחר.</p>
          <label class="ez-check"><input type="checkbox" id="c-on" ${yesNo(S['אתגר חזרה']) ? 'checked' : ''}> להציג לתלמידים את אתגר החזרה</label>
        </section>

        <section class="panel">
          <h2>🌾 ספירת העומר</h2>
          <p class="small muted">בימי הספירה, באזור התלמיד מופיע כרטיס: התלמיד מסמן כל יום שספר, ומקבל נקודות. ביום אפשר לסמן את הספירה של אמש, ומהערב גם את הספירה של הלילה.</p>
          <div class="ez-form"><label>נקודות לכל יום <small class="muted">(0 = בלי)</small><input id="o-pts" type="number" min="0" max="100" class="ez-in" value="${esc(S['ספירת העומר - נקודות ליום'] || '5')}"></label></div>
          <p class="ez-actions"><button class="btn sm" id="o-save">שמירה</button></p>
          ${omerStuds().length ? `<p class="small"><b>מי סימן:</b> ${omerStuds().map(s => `${esc(s.name)} (${s.progress.omer})`).join(', ')}</p>` : ''}
        </section>

        <section class="panel">
          <h2>⏱️ זמן סביר במשחק</h2>
          <p class="small muted">במשימה בתוכנה, סיום של משחק נחשב רק אחרי הזמן הזה. תלמיד שסיים מהר יותר מחכה כמה שניות, והסיום נרשם לבד. במשימה עם כמה משחקים הזמן נספר לכל משחק.</p>
          <div class="ez-form"><label>שניות לכל משחק <small class="muted">(0 = בלי הגבלה)</small><input id="g-min" type="number" min="0" max="1800" class="ez-in" value="${esc(S['זמן מינימום למשחק (שניות)'] || '60')}"></label></div>
          <p class="ez-actions"><button class="btn sm" id="g-save">שמירה</button></p>
        </section>
      </div>`;

      el.querySelectorAll('[data-top]').forEach(b => b.onclick = () => saveSet({ 'חמשת הראשונים': b.dataset.top }));
      el.querySelectorAll('[data-by]').forEach(b => b.onclick = () => saveSet({ 'חמשת הראשונים לפי': b.dataset.by }));
      el.querySelectorAll('#m-lemi button').forEach(b => b.onclick = () => {
        const all = el.querySelectorAll('#m-lemi button');
        if (b.dataset.k === 'כולם') all.forEach(x => x.classList.toggle('on', x === b));
        else { b.classList.toggle('on'); el.querySelector('#m-lemi [data-k="כולם"]').classList.toggle('on', ![...all].some(x => x.dataset.k !== 'כולם' && x.classList.contains('on'))); }
      });
      el.querySelectorAll('#m-al button, #y-topics button').forEach(b => b.onclick = () => b.classList.toggle('on'));
      const v = id => (el.querySelector(id) || {}).value || '';
      el.querySelector('#m-save').onclick = async e => {
        const lemi = [...el.querySelectorAll('#m-lemi .on')].map(x => x.dataset.k).filter(k => k !== 'כולם');
        const al = [...el.querySelectorAll('#m-al .on')].map(x => x.dataset.al);
        busy(e.target);
        try {
          MIV = (await api('mivtzaSave', { pw, m: { id: mEdit && mEdit.id, shem: v('#m-shem'), kefel: v('#m-kefel'), me: v('#m-me'), ad: v('#m-ad'), lemi: lemi.join(', ') || 'כולם', al: al.join(', ') } })).list;
          mEdit = null; toast('המבצע נשמר 🔥'); render();
        } catch (err) { free(e.target); toast(err.message); }
      };
      const mc = el.querySelector('#m-cancel'); if (mc) mc.onclick = () => { mEdit = null; render(); };
      el.querySelectorAll('[data-medit]').forEach(b => b.onclick = () => {
        const x = MIV.find(z => z.id === b.dataset.medit);
        mEdit = { id: x.id, shem: x.shem, kefel: x.kefel, me: x.me, ad: x.ad, lemi: x.lemi === 'כולם' ? [] : x.lemi.split(/[,،]\s*/), al: x.al ? x.al.split(/[,،]\s*/) : [] };
        render(); el.querySelector('#m-shem').focus();
      });
      el.querySelectorAll('[data-mact]').forEach(b => b.onclick = async () => {
        const x = MIV.find(z => z.id === b.dataset.mact); busy(b);
        try { MIV = (await api('mivtzaSet', { pw, id: x.id, active: !x.active })).list; render(); } catch (err) { free(b); toast(err.message); }
      });
      el.querySelectorAll('[data-mdel]').forEach(b => b.onclick = async () => {
        if (!await E.confirmBox('למחוק את המבצע? הנקודות שהתלמידים כבר קיבלו נשארות.', 'כן, למחוק', 'ביטול')) return;
        busy(b);
        try { MIV = (await api('mivtzaSet', { pw, id: b.dataset.mdel, remove: true })).list; render(); } catch (err) { free(b); toast(err.message); }
      });
      el.querySelector('#y-setsave').onclick = e => saveSet({ 'שאלת היום': el.querySelector('#y-on').checked ? 'כן' : 'לא', 'חוקר התורה - יעד': v('#y-goal'),
        'שאלת היום - נושאים': [...el.querySelectorAll('#y-topics .on')].map(x => x.dataset.t).join(', ') }, e.target);
      el.querySelector('#y-save').onclick = async e => {
        busy(e.target);
        try {
          YOM = (await api('yomSave', { pw, y: { id: yEdit && yEdit.id, q: v('#y-q'), right: v('#y-right'), nose: v('#y-nose'), wrong: [v('#y-w0'), v('#y-w1'), v('#y-w2')].filter(Boolean), hint: v('#y-hint'), date: v('#y-date'), lemi: v('#y-lemi') } })).list;
          yEdit = null; toast('השאלה נשמרה ✓'); render();
        } catch (err) { free(e.target); toast(err.message); }
      };
      const yc = el.querySelector('#y-cancel'); if (yc) yc.onclick = () => { yEdit = null; render(); };
      el.querySelectorAll('[data-yedit]').forEach(b => b.onclick = () => {
        const x = YOM.find(z => z.id === b.dataset.yedit);
        yEdit = { id: x.id, q: x.q, right: x.right.join('; '), nose: x.nose, wrong: x.wrong.concat(['', '', '']).slice(0, 3), hint: x.hint, date: x.date, lemi: x.lemi };
        render(); el.querySelector('#y-q').focus();
      });
      el.querySelectorAll('[data-yact]').forEach(b => b.onclick = async () => {
        const x = YOM.find(z => z.id === b.dataset.yact); busy(b);
        try { YOM = (await api('yomSet', { pw, id: x.id, active: !x.active })).list; render(); } catch (err) { free(b); toast(err.message); }
      });
      el.querySelectorAll('[data-ydel]').forEach(b => b.onclick = async () => {
        if (!await E.confirmBox('למחוק את השאלה?', 'כן, למחוק', 'ביטול')) return;
        busy(b);
        try { YOM = (await api('yomSet', { pw, id: b.dataset.ydel, remove: true })).list; render(); } catch (err) { free(b); toast(err.message); }
      });
      el.querySelector('#c-on').onchange = e => saveSet({ 'אתגר חזרה': e.target.checked ? 'כן' : 'לא' });
      el.querySelector('#o-save').onclick = e => saveSet({ 'ספירת העומר - נקודות ליום': String(Math.max(0, Math.round(+v('#o-pts') || 0))) }, e.target);
      el.querySelector('#g-save').onclick = e => saveSet({ 'זמן מינימום למשחק (שניות)': String(Math.max(0, Math.round(+v('#g-min') || 0))) }, e.target);
    }
    load();
  };

  /* ---------- ✉️ שאלות פרטיות מהתלמידים ---------- */
  window.EzSheelot = function (el, pw, onCount) {
    let L = null;
    // בירור על נקודות (התלמיד שולח מ"הנקודות שלי", ezor-nekudot.js): אפשר להוסיף לו נקודות מכאן
    const NEK = '🪙 בירור על נקודות', isNek = x => String(x.text).indexOf(NEK) === 0, given = {};
    async function load() {
      el.innerHTML = '<div class="panel empty">טוען את השאלות...</div>';
      try { L = (await api('sheelot', { pw })).list; render(); }
      catch (err) { el.innerHTML = `<div class="panel">${errP(err.message)}<button class="btn" id="sq-retry">לנסות שוב</button></div>`; el.querySelector('#sq-retry').onclick = load; }
    }
    function render() {
      const open = L.filter(x => !x.reply);
      if (onCount) onCount(open.length);
      el.innerHTML = `<section class="panel ez-sq">
        <h2>✉️ שאלות פרטיות מהתלמידים <small class="muted">(${open.length} מחכות לתשובה)</small></h2>
        <p class="small muted">רק אתה רואה את השאלות. התשובה שתכתוב מופיעה אצל התלמיד באזור התלמיד, ושלוימי מודיע לו שיש תשובה.</p>
        ${L.length ? L.map(x => `<div class="ez-sq-item${x.reply ? ' done' : ''}">
          ${isNek(x) ? '<span class="tag">🪙 בירור על נקודות</span>' : ''}
          <div class="small muted">${esc(x.name)}${x.kita ? ' · כיתה ' + esc(x.kita) : ''} · ${esc(E.date(x.date))}</div>
          <div class="ez-sq-text">${esc(isNek(x) ? x.text.slice(NEK.length).trim() : x.text).replace(/\n/g, '<br>')}</div>
          ${x.reply ? `<div class="ez-sheela-r"><b>התשובה שלך</b> <small class="muted">${esc(E.date(x.rdate))}</small><div>${esc(x.reply).replace(/\n/g, '<br>')}</div></div>` : ''}
          ${isNek(x) ? `<div class="ez-sq-nek"><span>${given[x.id] ? `✓ נוספו ${given[x.id]} נקודות` : 'מגיע לו? מוסיפים כאן:'}</span>${given[x.id] ? '' : [10, 20, 30, 50].map(n => `<button class="btn ghost sm" data-give="${n}" data-gid="${esc(x.id)}">+${n}</button>`).join('')}</div>` : ''}
          <div class="ez-sq-ans"><textarea class="ez-in" rows="2" data-ta="${esc(x.id)}" placeholder="${x.reply ? 'לשנות את התשובה...' : 'התשובה לתלמיד...'}"></textarea>
            <span><button class="btn gold sm" data-send="${esc(x.id)}">${x.reply ? 'עדכון' : 'שליחת תשובה'}</button> <button class="btn ghost sm" data-del="${esc(x.id)}" aria-label="מחיקה">🗑️</button></span></div>
        </div>`).join('') : '<p class="muted">עוד אין שאלות.</p>'}
      </section>`;
      el.querySelectorAll('[data-give]').forEach(b => b.onclick = async () => {
        const x = L.find(z => z.id === b.dataset.gid), n = +b.dataset.give;
        if (!await E.confirmBox(`להוסיף ${n} נקודות לתלמיד ${x.name}?`, 'כן, להוסיף', 'ביטול')) return;
        const typed = el.querySelector(`[data-ta="${x.id}"]`).value;
        el.querySelectorAll('[data-give]').forEach(z => { z.disabled = true; });
        try {
          // כל נקודה בכיתה שווה 10 באזור התלמיד
          const r = await api('nekudot', { pw, items: [{ u: x.u, n: n / 10 }], from: 'בירור נקודות' });
          if (!r.saved) throw new Error('התלמיד לא נמצא ברשימה, ולכן לא נוספו נקודות');
          given[x.id] = n; toast(`נוספו ${n} נקודות ✓`); render();
          const ta = el.querySelector(`[data-ta="${x.id}"]`);
          ta.value = typed || `בדקתי, והוספתי לך ${n} נקודות.`; ta.focus();
        } catch (err) { el.querySelectorAll('[data-give]').forEach(z => { z.disabled = false; }); toast(err.message); }
      });
      el.querySelectorAll('[data-send]').forEach(b => b.onclick = async () => {
        const ta = el.querySelector(`[data-ta="${b.dataset.send}"]`);
        if (!ta.value.trim()) return ta.focus();
        busy(b, 'שולח...');
        try { L = (await api('sheelaTeshuva', { pw, id: b.dataset.send, text: ta.value })).list; toast('התשובה נשלחה ✓'); render(); }
        catch (err) { free(b); toast(err.message); }
      });
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
        if (!await E.confirmBox('למחוק את השאלה? היא תימחק גם אצל התלמיד.', 'כן, למחוק', 'ביטול')) return;
        busy(b);
        try { L = (await api('sheelaTeshuva', { pw, id: b.dataset.del, remove: true })).list; render(); }
        catch (err) { free(b); toast(err.message); }
      });
    }
    load();
  };
})();
