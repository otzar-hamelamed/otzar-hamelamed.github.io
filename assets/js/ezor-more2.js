// כניסת מורה, לשוניות נוספות: תלמידים וכיתות, דרגות והצטיינויות, קבצים פרטיים, דוח שבועי, וקבצים שנשלחו.
(function () {
  const E = window.Ezor;
  if (!E) return;
  const { esc, api, heb, level, LEVELS, confirmBox } = E;
  const toast = t => (window.siteToast ? window.siteToast(t) : alert(t));
  const errP = m => `<p class="ez-err" role="alert">${esc(m)}</p>`;
  const busy = (b, t) => { b.disabled = true; b.dataset.t = b.textContent; b.textContent = t || 'רגע...'; };
  const free = b => { b.disabled = false; if (b.dataset.t) b.textContent = b.dataset.t; };
  const sortHe = (a, b) => String(a).localeCompare(String(b), 'he');

  const printHtml = E.printHtml;
  // הברכה בפתק הכניסה: המורה יכול לשנות, ונשמרת בדפדפן שלו
  const BLESS_KEY = 'ezor_note_bless';
  const DEF_BLESS = 'ברוך הבא לכיתה הווירטואלית שלנו!\nשתזכה ללמוד בשמחה, להצליח ולעלות מדרגה לדרגה.\nשלוימי ואני מחכים לך. בהצלחה!'.split('\n').map(x => window.SAFA ? SAFA.t(x) : x).join('\n');
  function noteBless() { try { const v = localStorage.getItem(BLESS_KEY); return v == null ? DEF_BLESS : v; } catch (e) { return DEF_BLESS; } }

  /* ---------- 👥 תלמידים וכיתות ---------- */
  const LVL_OPTS = ['', '🟢 קל', '🟡 רגיל', '🔵 מתקדם'];
  window.EzStudents = function (el, pw, changed) {
    let L = null, open = '', edit = '', show = {}, kita = '';
    async function load() {
      el.innerHTML = '<div class="panel empty">טוען את רשימת התלמידים...</div>';
      try { L = (await api('students', { pw })).students; E.rememberStudents(L); render(); }
      catch (e) { el.innerHTML = `<div class="panel">${errP(e.message)}<button class="btn" id="st-retry">לנסות שוב</button></div>`; el.querySelector('#st-retry').onclick = load; }
    }
    const classes = () => [...new Set(L.map(s => s.kita).filter(Boolean))].sort(sortHe);
    function render() {
      const cls = classes(), groups = cls.concat(L.some(s => !s.kita) ? [''] : []);
      const dl = `<datalist id="st-kitot">${cls.map(k => `<option value="${esc(k)}">`).join('')}</datalist>`;
      el.innerHTML = `
        <section class="panel ez-studs">
          <div class="st-top"><h2>👥 תלמידים וכיתות <small class="muted">(${L.length})</small></h2>
            <span class="ez-actions" style="margin:0">
              <button class="btn gold sm" data-open="one">+ תלמיד</button>
              <button class="btn sm" data-open="many">+ כמה תלמידים</button>
              <button class="btn ghost sm" data-open="print">🖨️ פתקי כניסה</button>
            </span></div>
          ${dl}
          ${E.ezor ? '<p class="small muted">🔒 לשמירה על הפרטיות מספיק לכתוב שם פרטי, או שם פרטי ואות ראשונה של שם המשפחה.</p>' : ''}
          ${open === 'one' ? `<form class="st-form" id="st-one">
              <label>שם התלמיד<input name="name" required class="ez-in"></label>
              <label>כיתה<input name="kita" list="st-kitot" class="ez-in" value="${esc(kita)}" placeholder="למשל: ג"></label>
              <label${E.ezor ? ' style="display:none"' : ''}>שם משתמש<input name="u" class="ez-in" placeholder="ריק = מספר אוטומטי" dir="ltr" autocomplete="off"></label>
              <label>סיסמה<input name="p" class="ez-in" placeholder="ריק = 4 ספרות אוטומטיות" dir="ltr" autocomplete="off"></label>
              <p class="ez-actions"><button class="btn gold">הוספה</button><button type="button" class="btn ghost" data-open="">ביטול</button></p></form>` : ''}
          ${open === 'many' ? `<form class="st-form" id="st-many">
              <label>כיתה<input name="kita" list="st-kitot" class="ez-in" required value="${esc(kita)}" placeholder="למשל: ג"></label>
              <label class="st-wide">שמות התלמידים, כל שם בשורה (אפשר להדביק מאקסל או מוורד)<textarea name="names" rows="6" class="ez-in" required></textarea></label>
              <p class="small muted st-wide">כל תלמיד יקבל שם משתמש של מספר (${E.ezor ? `${E.ezor.n}101, ${E.ezor.n}102` : '101, 102'}...) וסיסמה של 4 ספרות. אפשר לשנות אחר כך.</p>
              <p class="ez-actions"><button class="btn gold">הוספת כולם</button><button type="button" class="btn ghost" data-open="">ביטול</button></p></form>` : ''}
          ${open === 'print' ? `<div class="st-form"><label>פתקים לכיתה<select id="st-pk" class="ez-in"><option value="">כל הכיתות</option>${cls.map(k => `<option>${esc(k)}</option>`).join('')}</select></label>
              <label class="st-wide">ברכה לתלמיד (אפשר לשנות)<textarea id="st-bless" rows="3" class="ez-in st-bless-in">${esc(noteBless())}</textarea></label>
              <p class="ez-actions"><button class="btn gold" id="st-print">🖨️ הדפסה</button><button type="button" class="btn ghost" data-open="">ביטול</button></p>
              <p class="small muted st-wide">בכל פתק: שם, כיתה, שם משתמש, סיסמה, הברכה, ציור של שלוימי, וכתובת אזור התלמיד. גוזרים ומחלקים.</p></div>` : ''}
          <div id="st-msg"></div>
          ${!L.length ? '<p class="muted">אין עדיין תלמידים.</p>' : groups.map(k => {
            const list = L.filter(s => s.kita === k).sort((a, b) => sortHe(a.name, b.name));
            return `<div class="st-group">
              <div class="st-gh"><h3>${k ? 'כיתה ' + esc(k) : 'בלי כיתה'} <small class="muted">(${list.length})</small></h3>
                <span>${list.length ? `<label class="small st-glvl">רמה לכל ${k ? 'הכיתה' : 'הקבוצה'}: <select class="ez-in" data-glvl="${esc(k)}"><option value="">בחירה...</option>${LVL_OPTS.map((n, i) => i ? `<option value="${i}">${n}</option>` : '').join('')}</select></label>` : ''}
                ${k ? `<button class="btn ghost sm" data-ren="${esc(k)}">שינוי שם הכיתה</button>` : ''}</span></div>
              <div class="ez-table-wrap"><table class="ez-table st-table"><thead><tr><th>שם</th><th>שם משתמש</th><th>סיסמה</th><th title="במשימות עם שלוש רמות, התלמיד מקבל את השאלות ברמה שלו">רמה</th><th></th></tr></thead><tbody>
              ${list.map(s => edit === s.u ? `<tr class="st-edit"><td><input class="ez-in" data-e="name" value="${esc(s.name)}"></td><td dir="ltr">${esc(s.u)}<br><input class="ez-in" data-e="kita" list="st-kitot" value="${esc(s.kita)}" placeholder="כיתה" dir="rtl"></td>
                  <td><input class="ez-in" data-e="p" value="${esc(s.p)}" dir="ltr"></td><td></td>
                  <td class="st-btns"><button class="btn gold sm" data-save="${esc(s.u)}">שמירה</button><button class="btn ghost sm" data-edit="">ביטול</button></td></tr>`
                : `<tr><th class="ez-name">${esc(s.name)}</th><td dir="ltr">${esc(s.u)}</td>
                  <td dir="ltr">${show[s.u] ? esc(s.p) : `<button class="linkbtn" data-show="${esc(s.u)}">הצגה</button>`}</td>
                  <td><select class="ez-in st-lvl lvl-${s.lvl || 2}" data-lvl="${esc(s.u)}" aria-label="הרמה של ${esc(s.name)}">${LVL_OPTS.map((n, i) => i ? `<option value="${i}"${(s.lvl || 2) === i ? ' selected' : ''}>${n}</option>` : '').join('')}</select></td>
                  <td class="st-btns"><button class="btn ghost sm" data-edit="${esc(s.u)}" title="עריכה">✏️ עריכה</button>
                    <button class="btn ghost sm" data-newpw="${esc(s.u)}" title="סיסמה חדשה">🔄 סיסמה חדשה</button>
                    <button class="btn ghost sm" data-del="${esc(s.u)}" title="מחיקה" aria-label="מחיקה">🗑️</button></td></tr>`).join('')}
              </tbody></table></div></div>`;
          }).join('')}
        </section>`;
      const msg = t => { el.querySelector('#st-msg').innerHTML = errP(t); };
      el.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { open = open === b.dataset.open ? '' : b.dataset.open; render(); });
      el.querySelectorAll('[data-show]').forEach(b => b.onclick = () => { show[b.dataset.show] = 1; render(); });
      el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { edit = b.dataset.edit; render(); });
      const one = el.querySelector('#st-one');
      if (one) {
        one.name.focus();
        one.onsubmit = async e => {
          e.preventDefault();
          const b = one.querySelector('button'); busy(b);
          try {
            kita = one.kita.value.trim();
            const r = await api('studentSave', { pw, student: { name: one.name.value, kita, u: one.u.value.trim(), p: one.p.value.trim() } });
            toast('נוסף: ' + one.name.value + ' (שם משתמש ' + r.u + ')'); changed(); await load(); open = 'one'; render();
          } catch (err) { free(b); msg(err.message); }
        };
      }
      const many = el.querySelector('#st-many');
      if (many) many.onsubmit = async e => {
        e.preventDefault();
        const names = many.names.value.split(/\n/).map(x => x.split('\t')[0].replace(/^\s*\d+\s*[.)]\s*/, '').trim()).filter(Boolean);
        if (!names.length) return msg('לא מצאתי שמות');
        const b = many.querySelector('button'); busy(b, 'מוסיף...');
        try {
          kita = many.kita.value.trim();
          const r = await api('studentsAdd', { pw, kita, names });
          toast('נוספו ' + r.count + ' תלמידים לכיתה ' + kita); open = ''; changed(); load();
        } catch (err) { free(b); msg(err.message); }
      };
      const pr = el.querySelector('#st-print');
      if (pr) pr.onclick = () => {
        const k = el.querySelector('#st-pk').value, list = L.filter(s => !k || s.kita === k).sort((a, b) => sortHe(a.kita, b.kita) || sortHe(a.name, b.name));
        const bless = el.querySelector('#st-bless').value.trim();
        try { localStorage.setItem(BLESS_KEY, bless); } catch (e) {}
        const dm = () => (window.Dmut && window.Dmut.svgCopy && window.Dmut.svgCopy()) || '';
        printHtml(`<div class="st-cards st-notes">${list.map(s => `<div class="st-note">
          <div class="st-note-main"><b class="nm">${esc(s.name)}</b>${s.kita ? `<small>כיתה ${esc(s.kita)}</small>` : ''}
            <div class="cred"><div>שם משתמש: <b dir="ltr">${esc(s.u)}</b></div><div>סיסמה: <b dir="ltr">${esc(s.p)}</b></div></div>
            ${bless ? `<div class="bless">${esc(bless).replace(/\n/g, '<br>')}</div>` : ''}
            <small>נכנסים ב: <span dir="ltr">otzar-hamelamed.github.io/talmid</span></small></div>
          <div class="dm-mini">${dm()}<small>שלוימי</small></div>
          <div class="warn">🔒 שמור טוב על הפתק, ואל תעביר אותו לאף אחד!</div></div>`).join('')}</div>`);
      };
      el.querySelectorAll('[data-save]').forEach(b => b.onclick = async () => {
        const tr = b.closest('tr'), g = n => tr.querySelector(`[data-e="${n}"]`).value;
        busy(b);
        try { await api('studentSave', { pw, orig: b.dataset.save, student: { name: g('name'), kita: g('kita'), p: g('p') } }); edit = ''; changed(); load(); }
        catch (err) { free(b); msg(err.message); }
      });
      el.querySelectorAll('[data-newpw]').forEach(b => b.onclick = async () => {
        const s = L.find(x => x.u === b.dataset.newpw), p = String(1000 + Math.floor(Math.random() * 9000));
        if (!await confirmBox(`לתת ל${s.name} סיסמה חדשה: ${p}?`, 'כן', 'ביטול')) return;
        busy(b);
        try { await api('studentSave', { pw, orig: s.u, student: { name: s.name, kita: s.kita, p } }); s.p = p; show[s.u] = 1; render(); toast('הסיסמה החדשה של ' + s.name + ': ' + p); }
        catch (err) { free(b); msg(err.message); }
      });
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
        const s = L.find(x => x.u === b.dataset.del);
        if (!await confirmBox(`למחוק את ${s.name} מרשימת התלמידים? התוצאות הישנות שלו נשארות בגיליון.`, 'כן, למחוק', 'ביטול')) return;
        busy(b);
        try { await api('studentDelete', { pw, u: s.u }); changed(); load(); }
        catch (err) { free(b); msg(err.message); }
      });
      // רמה לתלמיד אחד, או לכל הכיתה
      const setLvl = async (items, sel) => {
        sel.disabled = true;
        try {
          await api('ramot', { pw, items });
          items.forEach(x => { const s = L.find(y => y.u === x.u); if (s) s.lvl = +x.lvl; });
          toast(items.length === 1 ? 'הרמה נשמרה' : `הרמה נשמרה ל-${items.length} תלמידים`); changed(); render();
        } catch (err) { sel.disabled = false; msg(err.message); }
      };
      el.querySelectorAll('[data-lvl]').forEach(sel => sel.onchange = () => setLvl([{ u: sel.dataset.lvl, lvl: sel.value }], sel));
      el.querySelectorAll('[data-glvl]').forEach(sel => sel.onchange = () => {
        if (!sel.value) return;
        setLvl(L.filter(s => s.kita === sel.dataset.glvl).map(s => ({ u: s.u, lvl: sel.value })), sel);
      });
      el.querySelectorAll('[data-ren]').forEach(b => b.onclick = async () => {
        const from = b.dataset.ren, to = (prompt(`השם החדש של כיתה ${from} (למשל במעבר שנה):`, '') || '').trim();
        if (!to || to === from) return;
        busy(b);
        try { const r = await api('classRename', { pw, from, to }); toast(`כיתה ${from} נקראת עכשיו ${to} (${r.count} תלמידים). שימו לב: משימות שנשלחו ל"${from}" לא משתנות.`); changed(); load(); }
        catch (err) { free(b); msg(err.message); }
      });
    }
    load();
  };

  /* ---------- 🏅 דרגות והצטיינויות ---------- */
  const DEF_LEVELS = [[0, 'מתחיל', '🌱'], [50, 'מתמיד', '📖'], [150, 'שקדן', '✏️'], [300, 'חרוץ', '⭐'], [500, 'למדן', '📚'],
    [800, 'בקיא', '🏅'], [1200, 'מצטיין', '🎖️'], [1700, 'אלוף', '🏆'], [2500, 'כתר תורה', '👑']];
  const KINDS = ['נקודות', 'כוכבים', 'משימות', 'משימות בלי טעויות', 'נקודות כיתה', 'שאלות היום', 'שאלות חזרה', 'ימי ספירת העומר'];
  window.EzRank = function (el, pw, saved) {
    let lv = LEVELS.map(l => l.slice()), bd = E.BADGES.map(b => Object.assign({}, b)), dirty = false;
    function render() {
      el.innerHTML = `
        <section class="panel ez-rank">
          <h2>🏅 דרגות</h2>
          <p class="muted small">התלמיד עולה דרגה כשהוא מגיע למספר הנקודות שכתוב. הדרגה הראשונה תמיד מתחילה מ-0.</p>
          <div class="rk-rows">${lv.map((l, k) => `<div class="rk-row" data-l="${k}">
            <input class="ez-in rk-icon" data-f="2" value="${esc(l[2])}" aria-label="סמל" maxlength="8">
            <input class="ez-in" data-f="1" value="${esc(l[1])}" placeholder="שם הדרגה" aria-label="שם הדרגה">
            <label class="rk-n">מ-<input class="ez-in" data-f="0" type="number" min="0" step="10" value="${k ? l[0] : 0}" ${k ? '' : 'disabled'} aria-label="מכמה נקודות"> נקודות</label>
            <button class="ez-x" data-rml="${k}" ${lv.length > 1 ? '' : 'disabled'} aria-label="מחיקה">✕</button></div>`).join('')}</div>
          <p class="ez-actions" style="margin:6px 0 0"><button class="btn ghost sm" id="rk-addl">+ דרגה</button><button class="btn ghost sm" id="rk-def">↺ הדרגות הרגילות</button></p>

          <h2 style="margin-top:22px">🎖️ הצטיינויות</h2>
          <p class="muted small">הצטיינות מתקבלת כשמגיעים למספר מסוים: נקודות, כוכבים, משימות שהושלמו, משימות בלי אף טעות, או נקודות מלוח הנקודות בכיתה.</p>
          <div class="rk-rows">${bd.map((b, k) => `<div class="rk-row" data-b="${k}">
            <input class="ez-in rk-icon" data-g="icon" value="${esc(b.icon)}" aria-label="סמל" maxlength="8">
            <input class="ez-in" data-g="name" value="${esc(b.name)}" placeholder="שם ההצטיינות" aria-label="שם ההצטיינות">
            <label class="rk-n"><input class="ez-in" data-g="n" type="number" min="1" value="${b.n}" aria-label="כמה"></label>
            <select class="ez-in" data-g="kind" aria-label="על מה">${KINDS.map(x => `<option ${x === b.kind ? 'selected' : ''}>${x}</option>`).join('')}</select>
            <button class="ez-x" data-rmb="${k}" aria-label="מחיקה">✕</button></div>`).join('') || '<p class="muted">אין עדיין הצטיינויות.</p>'}</div>
          <p class="ez-actions" style="margin:6px 0 0"><button class="btn ghost sm" id="rk-addb">+ הצטיינות</button></p>

          <div class="ez-savebar"><span class="sum">${lv.length} דרגות · ${bd.length} הצטיינויות</span><span id="rk-msg"></span>
            <button class="btn gold" id="rk-save" ${dirty ? '' : 'disabled'}>שמירה ✓</button></div>
        </section>`;
      const sync = () => {
        el.querySelectorAll('[data-l]').forEach(r => { const l = lv[+r.dataset.l]; r.querySelectorAll('[data-f]').forEach(i => { l[+i.dataset.f] = i.dataset.f === '0' ? Math.max(0, +i.value || 0) : i.value.trim(); }); });
        el.querySelectorAll('[data-b]').forEach(r => { const b = bd[+r.dataset.b]; r.querySelectorAll('[data-g]').forEach(i => { b[i.dataset.g] = i.dataset.g === 'n' ? Math.max(1, +i.value || 1) : i.value.trim(); }); });
      };
      const act = fn => () => { sync(); fn(); dirty = true; render(); };
      el.querySelectorAll('input,select').forEach(i => i.addEventListener('input', () => { dirty = true; el.querySelector('#rk-save').disabled = false; }));
      el.querySelector('#rk-addl').onclick = act(() => { const last = lv[lv.length - 1]; lv.push([(last ? last[0] : 0) + 500, '', '⭐']); });
      el.querySelector('#rk-def').onclick = act(() => { lv = DEF_LEVELS.map(l => l.slice()); });
      el.querySelector('#rk-addb').onclick = act(() => { bd.push({ name: '', icon: '🏅', kind: 'כוכבים', n: 10 }); });
      el.querySelectorAll('[data-rml]').forEach(b => b.onclick = act(() => { lv.splice(+b.dataset.rml, 1); }));
      el.querySelectorAll('[data-rmb]').forEach(b => b.onclick = act(() => { bd.splice(+b.dataset.rmb, 1); }));
      el.querySelector('#rk-save').onclick = async () => {
        sync();
        const b = el.querySelector('#rk-save');
        if (lv.some(l => !l[1])) { el.querySelector('#rk-msg').innerHTML = errP('לכל דרגה צריך שם'); return; }
        busy(b, 'שומר...');
        try {
          const r = await api('saveRank', { pw, levels: lv, badges: bd.filter(x => x.name) });
          E.setRank(r.rank); saved(r.rank);
          lv = LEVELS.map(l => l.slice()); bd = E.BADGES.map(x => Object.assign({}, x)); dirty = false;
          render(); toast('הדרגות וההצטיינויות נשמרו');
        } catch (err) { free(b); el.querySelector('#rk-msg').innerHTML = errP(err.message); }
      };
    }
    render();
  };

  /* ---------- 🔒 קבצים פרטיים ---------- */
  const ficon = (m, n) => /pdf/.test(m) || /\.pdf$/i.test(n) ? '📕' : /presentation|powerpoint/.test(m) || /\.pptx?$/i.test(n) ? '📊'
    : /^image\//.test(m) ? '🖼️' : /^audio\//.test(m) ? '🎧' : /^video\//.test(m) ? '🎬' : /word|document/.test(m) ? '📄' : '📁';
  const size = n => n > 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB';
  const lemiList = s => String(s || '').split(/[,،;]+/).map(x => x.trim()).filter(Boolean);
  window.EzFiles = function (el, pw, kitot) {
    let F = null;
    async function load() {
      el.innerHTML = '<div class="panel empty">טוען את הקבצים...</div>';
      try { F = (await api('files', { pw })).files; render(); }
      catch (e) { el.innerHTML = `<div class="panel">${errP(e.message)}<button class="btn" id="fl-retry">לנסות שוב</button></div>`; el.querySelector('#fl-retry').onclick = load; }
    }
    function render() {
      el.innerHTML = `
        <section class="panel ez-files-t">
          <h2>🔒 קבצים פרטיים</h2>
          <p class="muted small">הקבצים נשמרים בגוגל דרייב שלך, בתיקייה "אוצר המלמד - קבצים פרטיים", ולא באתר. תלמיד רואה קובץ רק אם הוא <b>גלוי</b> וגם שייך לכיתה שלו או אליו.</p>
          <div class="fl-add">
            <label class="btn gold sm" tabindex="0">⬆️ העלאת קבצים מהמחשב<input type="file" id="fl-up" multiple hidden></label>
            <span class="muted small">או קובץ שכבר בדרייב:</span>
            <input id="fl-link" class="ez-in" placeholder="מדביקים כאן קישור לקובץ בדרייב" dir="ltr">
            <button class="btn sm" id="fl-addlink">הוספה</button>
          </div>
          <p class="small muted">עד 25MB לקובץ. קובץ גדול יותר: מעלים לדרייב בעצמכם ומדביקים קישור. קובץ חדש מתחיל <b>מוסתר</b>, עד שתבחרו למי ותלחצו "גלוי".</p>
          <div id="fl-msg"></div>
          ${F.length ? F.map((f, k) => {
            const l = lemiList(f.lemi), all = l.includes('כולם'), extra = l.filter(x => x !== 'כולם' && !kitot.includes(x));
            return `<div class="fl-card${f.visible ? ' on' : ''}" data-k="${k}">
              <div class="fl-top"><span class="fl-icon">${ficon(f.mime, f.name)}</span><b>${esc(f.name)}</b><small class="muted">${esc(heb(f.date) || f.date)}${f.size ? ' · ' + size(f.size) : ''}</small>
                <button class="btn sm ${f.visible ? 'fl-vis' : 'ghost'}" data-vis="${k}" aria-pressed="${f.visible}">${f.visible ? '👁️ גלוי לתלמידים' : '🙈 מוסתר'}</button></div>
              <div class="fl-who"><span class="small">למי:</span>
                <span class="chips">${kitot.map(c => `<button data-who="${esc(c)}" class="${l.includes(c) ? 'on' : ''}">כיתה ${esc(c)}</button>`).join('')}<button data-who="כולם" class="${all ? 'on' : ''}">כולם</button></span>
                <input class="ez-in fl-users" data-users value="${esc(extra.join(', '))}" placeholder="או שמות משתמש, עם פסיק ביניהם" dir="ltr"></div>
              ${!l.length ? '<small class="due-late">עוד לא בחרת למי. בינתיים אף תלמיד לא רואה אותו.</small>' : ''}
              <button class="linkbtn small" data-rm="${k}">הסרה מהרשימה</button>
            </div>`;
          }).join('') : '<p class="muted">אין עדיין קבצים.</p>'}
        </section>`;
      const msg = t => { el.querySelector('#fl-msg').innerHTML = t ? errP(t) : ''; };
      el.querySelector('#fl-up').onchange = async e => {
        const files = [...e.target.files];
        for (const [i, file] of files.entries()) {
          if (file.size > 25 * 1048576) { msg(file.name + ': גדול מדי (עד 25MB)'); continue; }
          el.querySelector('#fl-msg').innerHTML = `<p class="muted">מעלה ${i + 1} מתוך ${files.length}: ${esc(file.name)}...</p>`;
          try {
            const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(file); });
            F = (await api('fileAdd', { pw, name: file.name, mime: file.type, data, lemi: '', visible: false })).files;
          } catch (err) { return msg(file.name + ': ' + err.message); }
        }
        render(); toast('הקבצים הועלו. עכשיו בוחרים למי, ולוחצים "גלוי".');
      };
      el.querySelector('#fl-addlink').onclick = async () => {
        const v = el.querySelector('#fl-link').value.trim(), b = el.querySelector('#fl-addlink');
        if (!v) return;
        busy(b);
        try { F = (await api('fileAdd', { pw, link: v, lemi: '', visible: false })).files; render(); }
        catch (err) { free(b); msg(err.message); }
      };
      const set = async (k, patch, b) => {
        if (b) busy(b);
        try { F = (await api('fileSet', Object.assign({ pw, id: F[k].id }, patch))).files; render(); }
        catch (err) { if (b) free(b); msg(err.message); }
      };
      el.querySelectorAll('[data-vis]').forEach(b => b.onclick = () => {
        const f = F[+b.dataset.vis];
        if (!f.visible && !lemiList(f.lemi).length) return msg('קודם בוחרים למי הקובץ (כיתה, כולם או שמות משתמש)');
        set(+b.dataset.vis, { visible: !f.visible }, b);
      });
      el.querySelectorAll('.fl-card').forEach(c => {
        const k = +c.dataset.k, f = F[k];
        const save = () => {
          const on = [...c.querySelectorAll('[data-who].on')].map(b => b.dataset.who);
          const users = lemiList(c.querySelector('[data-users]').value);
          set(k, { lemi: (on.includes('כולם') ? ['כולם'] : on.concat(users)).join(', ') });
        };
        c.querySelectorAll('[data-who]').forEach(b => b.onclick = () => {
          if (b.dataset.who === 'כולם') c.querySelectorAll('[data-who]').forEach(x => { if (x !== b) x.classList.remove('on'); });
          else c.querySelector('[data-who="כולם"]').classList.remove('on');
          b.classList.toggle('on'); save();
        });
        c.querySelector('[data-users]').addEventListener('change', save);
        c.querySelector('[data-rm]').onclick = async () => {
          if (await confirmBox(`להסיר את "${f.name}" מהרשימה? התלמידים לא יראו אותו. הקובץ עצמו נשאר בדרייב שלך.`, 'כן, להסיר', 'ביטול')) set(k, { remove: true });
        };
      });
    }
    load();
  };

  /* ---------- 📎 קבצים שנשלחו אליך (בתוך לשונית הבקשות) ---------- */
  window.EzSentFiles = function (el, pw) {
    let L = null, code = null, showAll = false;
    async function load() {
      el.innerHTML = '<div class="panel empty">טוען את הקבצים שנשלחו...</div>';
      try { const [a, b] = await Promise.all([api('sentFiles', { pw }), api('sendCode', { pw })]); L = a.list; code = b.code; render(); }
      catch (e) { el.innerHTML = `<div class="panel">${errP(e.message)}</div>`; }
    }
    function render() {
      const fresh = L.filter(x => !x.done), list = showAll ? L : fresh;
      el.innerHTML = `
        <section class="panel sf-box">
          <div class="st-top"><h2>📎 קבצים שנשלחו אליך <small class="muted">(${fresh.length} חדשים)</small></h2>
            <span class="chips"><button data-sa="" class="${showAll ? '' : 'on'}">חדשים</button><button data-sa="1" class="${showAll ? 'on' : ''}">הכל</button></span></div>
          <details class="sf-code"${code ? '' : ' open'}><summary>🔑 קוד השליחה: <b dir="ltr">${code ? esc(code) : 'אין (רק תלמידים מחוברים יכולים לשלוח)'}</b></summary>
            <p class="small muted">מי שיודע את הקוד יכול לשלוח לך קבצים מהדף <a href="/shlicha/" target="_blank" rel="noopener">שליחת קובץ</a>. תן אותו רק למי שאתה מכיר. תלמידים שולחים מתוך אזור התלמיד, בלי קוד.</p>
            <p class="ez-actions" style="margin:0"><input id="sf-new" class="ez-in" placeholder="קוד חדש (4 תווים לפחות), או ריק כדי לסגור" dir="ltr" value="${esc(code || '')}"><button class="btn sm" id="sf-save">שמירת הקוד</button></p></details>
          ${list.length ? list.map(x => `<div class="sf-item${x.done ? ' done' : ''}">
              <div><b>${esc(x.fname)}</b> <small class="muted">· ${esc(x.date)}</small></div>
              <div class="small">${x.who ? 'תלמיד: ' + esc(x.who) : `${esc(x.sender)} · <span dir="ltr">${esc(x.phone)}</span>`}</div>
              ${x.note ? `<div class="small">${esc(x.note)}</div>` : ''}
              <p class="ez-actions" style="margin:4px 0 0">${x.link && x.link.indexOf(location.origin + '/') === 0 ? `<a class="btn sm" href="${esc(x.link)}" target="_blank" rel="noopener" title="פותח את היצירה באתר, בלי להוריד">▶️ פתיחה באתר</a>` : ''}<a class="btn sm" href="${esc(x.url)}" target="_blank" rel="noopener">פתיחה בדרייב</a>
                <button class="btn ${x.done ? 'ghost' : 'gold'} sm" data-done="${esc(x.id)}">${x.done ? '↩️ להחזיר לחדשים' : '✓ טופל'}</button></p></div>`).join('')
            : `<p class="muted">${showAll ? 'עוד לא נשלחו קבצים.' : 'אין קבצים חדשים.'}</p>`}
        </section>`;
      el.querySelectorAll('[data-sa]').forEach(b => b.onclick = () => { showAll = !!b.dataset.sa; render(); });
      el.querySelector('#sf-save').onclick = async () => {
        const b = el.querySelector('#sf-save'); busy(b);
        try { code = (await api('sendCode', { pw, set: el.querySelector('#sf-new').value })).code; render(); toast(code ? 'קוד השליחה נשמר' : 'השליחה בקוד נסגרה'); }
        catch (err) { free(b); toast(err.message); }
      };
      el.querySelectorAll('[data-done]').forEach(b => b.onclick = async () => {
        const x = L.find(y => y.id === b.dataset.done); busy(b);
        try { await api('sentFileDone', { pw, id: x.id, done: !x.done }); x.done = !x.done; render(); }
        catch (err) { free(b); toast(err.message); }
      });
    }
    load();
  };

  /* ---------- 📅 דוח שבועי ---------- */
  const P = { right: 10, star: 5, tool: 30 };
  const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const sundayOf = iso => { const d = new Date(iso + 'T12:00:00'); return addDays(iso, -d.getDay()); };
  // נקודות של תלמיד עד תאריך מסוים (כמו בשרת: הפעם הטובה ביותר בכל משימה, בלי תרגול טעויות)
  function pointsUntil(results, u, until) {
    const best = {};
    results.forEach(r => {
      if (r.u.toLowerCase() !== u.toLowerCase() || r.type === 'תיקון טעויות' || r.date.slice(0, 10) > until) return;
      const k = r.kod.toLowerCase() + (r.type === 'תוכנה' ? '|t' : '|q');
      best[k] = Math.max(best[k] || 0, r.points);
    });
    return Object.values(best).reduce((a, b) => a + b, 0);
  }
  window.EzReport = function (el, D, kitot, kitaNow) {
    let start = sundayOf(D.today), kita = kitaNow || '';
    function render() {
      const end = addDays(start, 6), prevEnd = addDays(start, -1);
      const inWeek = r => r.date.slice(0, 10) >= start && r.date.slice(0, 10) <= end;
      const studs = D.students.filter(s => !kita || s.kita === kita);
      const rows = studs.map(s => {
        const mine = D.results.filter(r => r.u.toLowerCase() === s.u.toLowerCase() && r.type !== 'תיקון טעויות');
        const week = mine.filter(inWeek), q = week.filter(r => r.type !== 'תוכנה' && r.of > 0);
        const gained = pointsUntil(D.results, s.u, end) - pointsUntil(D.results, s.u, prevEnd);
        const kods = [...new Set(week.map(r => r.kod.toLowerCase()))];
        const improved = kods.filter(k => {
          const before = mine.filter(r => r.kod.toLowerCase() === k && r.date.slice(0, 10) < start && r.type !== 'תוכנה' && r.of);
          const now = q.filter(r => r.kod.toLowerCase() === k);
          return before.length && now.length && Math.max(...now.map(r => r.correct / r.of)) > Math.max(...before.map(r => r.correct / r.of));
        }).length;
        const missing = D.tasks.filter(t => t.active && t.count && t.ad && t.ad <= end && t.assigned.includes(s.u) &&
          !mine.some(r => r.kod.toLowerCase() === t.kod.toLowerCase() && r.date.slice(0, 10) <= end));
        return { s, n: kods.length, avg: q.length ? Math.round(100 * q.reduce((a, r) => a + r.correct / r.of, 0) / q.length) : null, gained, improved, missing,
          stars: week.reduce((a, r) => a + (r.stars || 0), 0) };
      }).sort((a, b) => b.gained - a.gained || sortHe(a.s.name, b.s.name));
      const active = rows.filter(r => r.n).length, avgs = rows.filter(r => r.avg != null);
      const top = rows.filter(r => r.gained > 0).slice(0, 3), need = rows.filter(r => r.missing.length);
      const title = `דוח שבועי${kita ? ' · כיתה ' + kita : ''}`, range = `${heb(start)} עד ${heb(end)}`;
      const body = `
        <h2>📅 ${esc(title)}</h2><p class="muted">${esc(range)}</p>
        <div class="rp-tiles">
          <div><b>${active} / ${rows.length}</b><span>תלמידים שעבדו השבוע</span></div>
          <div><b>${rows.reduce((a, r) => a + r.n, 0)}</b><span>משימות שהוגשו</span></div>
          <div><b>${avgs.length ? Math.round(avgs.reduce((a, r) => a + r.avg, 0) / avgs.length) + '%' : '—'}</b><span>ממוצע תשובות נכונות</span></div>
          <div><b>${rows.reduce((a, r) => a + r.gained, 0)}</b><span>נקודות שהרוויחו</span></div>
        </div>
        ${top.length ? `<p>🌟 <b>בולטים השבוע:</b> ${top.map(r => `${esc(r.s.name)} (+${r.gained})`).join(' · ')}</p>` : ''}
        ${need.length ? `<p>⏰ <b>לא הגישו בזמן:</b> ${need.map(r => `${esc(r.s.name)} (${r.missing.map(t => esc(t.shem)).join(', ')})`).join(' · ')}</p>` : ''}
        <div class="ez-table-wrap"><table class="ez-table rp-table"><thead><tr><th>תלמיד</th><th>משימות השבוע</th><th>ממוצע</th><th>כוכבים</th><th>נקודות שהרוויח</th><th>שיפר</th><th>חסר</th><th>דרגה</th></tr></thead><tbody>
          ${rows.map(r => { const lv = level(r.s.progress ? r.s.progress.points : 0); return `<tr><th class="ez-name">${esc(r.s.name)}<small>${esc(r.s.kita)}</small></th>
            <td>${r.n || '—'}</td><td class="${r.avg == null ? '' : r.avg >= 80 ? 'g-good' : r.avg >= 50 ? 'g-mid' : 'g-low'}">${r.avg == null ? '—' : r.avg + '%'}</td>
            <td>${r.stars || '—'}</td><td>${r.gained ? '+' + r.gained : '—'}</td><td>${r.improved ? '↑ ' + r.improved : '—'}</td>
            <td class="${r.missing.length ? 'due-late' : ''}">${r.missing.length || '—'}</td><td>${esc(lv.icon)} ${esc(lv.name)}</td></tr>`; }).join('')}
        </tbody></table></div>`;
      el.innerHTML = `
        <section class="panel ez-report">
          <div class="rp-nav">
            <button class="btn ghost sm" id="rp-prev">→ שבוע קודם</button>
            <button class="btn ghost sm" id="rp-now" ${start === sundayOf(D.today) ? 'disabled' : ''}>השבוע</button>
            <button class="btn ghost sm" id="rp-next" ${start >= sundayOf(D.today) ? 'disabled' : ''}>שבוע הבא ←</button>
            ${kitot.length > 1 ? `<select id="rp-k" class="ez-in"><option value="">כל הכיתות</option>${kitot.map(k => `<option ${k === kita ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>` : ''}
            <button class="btn gold sm" id="rp-print">🖨️ הדפסה</button>
          </div>
          <div id="rp-body">${body}</div>
          <p class="small muted">"נקודות שהרוויח" = כמה הנקודות שלו עלו השבוע. "שיפר" = משימות שפתר שוב והצליח יותר מבפעמים הקודמות. "חסר" = משימות שזמן ההגשה שלהן עבר עד סוף השבוע, והוא עוד לא הגיש.</p>
        </section>`;
      el.querySelector('#rp-prev').onclick = () => { start = addDays(start, -7); render(); };
      el.querySelector('#rp-next').onclick = () => { start = addDays(start, 7); render(); };
      el.querySelector('#rp-now').onclick = () => { start = sundayOf(D.today); render(); };
      const ks = el.querySelector('#rp-k');
      if (ks) ks.onchange = () => { kita = ks.value; render(); };
      el.querySelector('#rp-print').onclick = () => printHtml(`<div class="rp-print">${body}</div>`);
    }
    render();
  };
})();
