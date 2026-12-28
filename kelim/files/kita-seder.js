// סדר היום ב"לוח דיגיטלי לכיתה": הסדר הקבוע (מערכת השעות), ושינויים שהם רק להיום.
//
// k.sched  = הסדר הקבוע: [{ from, to, name, days, page, noch }]
// k.shinui = { d: תאריך, rows: [...] } - הסדר של היום אחרי שהמורה תיקן אותו. ביום אחר לא משתמשים בו.
//   בשורה של שינוי: add = נוסף רק להיום, hem = המשך של שיעור שנחתך באמצע
// צריך לפניו: klei.js, ivri.js. את החלון פותחים מהרכיב "סדר היום".
window.SEDER = (function () {
  'use strict';
  const I = IVRI, esc = K.esc;
  const mins = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
  const hm = n => { n = Math.max(0, Math.min(1439, n)); return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); };
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const today = () => I.iso(I.today());
  const clone = o => JSON.parse(JSON.stringify(o));
  const good = r => mins(r.from) != null && mins(r.to) != null && mins(r.to) > mins(r.from);
  const byTime = (a, b) => mins(a.from) - mins(b.from);

  /* ---------- השורות של היום ---------- */
  const fixed = k => { const wd = new Date().getDay(); return (k.sched || []).filter(r => good(r) && (!r.days || !r.days.length || r.days.includes(wd))).sort(byTime); };
  const changed = k => !!(k.shinui && k.shinui.d === today() && Array.isArray(k.shinui.rows));
  const rows = k => changed(k) ? k.shinui.rows.filter(good).sort(byTime) : fixed(k);

  /* ---------- שינויים באמצע היום (R = השורות, מוחזרות שורות חדשות) ---------- */
  // שיעור שנחתך, ומה שהיה באמצע ירד: חוזר להיות שיעור אחד
  const join = R => R.reduce((o, r) => { const p = o[o.length - 1]; if (p && r.hem && p.name === r.name && p.to === r.from) p.to = r.to; else o.push(r); return o; }, []);
  // מי שמתחיל לפני שהקודם נגמר: push = כל ההמשך זז, אחרת = רק מתקצר (ומי שלא נשאר לו זמן יורד)
  function settle(R, push) {
    const out = [];
    R.forEach(r => {
      const p = out[out.length - 1], end = p ? mins(p.to) : -1;
      r = clone(r);
      if (mins(r.from) < end) {
        const len = mins(r.to) - mins(r.from);
        if (push) r.to = hm(end + len);
        r.from = hm(end);
      }
      if (good(r)) out.push(r);
    });
    return out;
  }
  // דבר חדש בשעה מסוימת. שיעור שנמצא באמצע נחתך: מה שהיה, ואחר כך ההמשך שלו
  function insert(R, name, at, len, push) {
    const add = { from: hm(at), to: hm(at + len), name, days: [], page: '', noch: false, add: 1 }, before = [], after = [];
    R.forEach(r => {
      const a = mins(r.from), b = mins(r.to);
      if (b <= at) before.push(r);
      else if (a >= at) after.push(r);
      else {
        before.push(Object.assign(clone(r), { to: hm(at) }));
        // בדחייה נשאר לשיעור כל הזמן שעוד היה לו. בקיצור הוא נגמר בשעה הרגילה
        after.push(Object.assign(clone(r), { from: hm(at), hem: 1, noch: false }));
      }
    });
    return settle(before.concat(add, after), push);
  }
  const curIdx = R => { const n = nowMin(); return R.findIndex(r => mins(r.from) <= n && n < mins(r.to)); };
  function extend(R, d, push) { const i = curIdx(R); if (i < 0) return null; R = clone(R); R[i].to = hm(mins(R[i].to) + d); return settle(R, push); }
  // סיימנו מוקדם: מה שעכשיו נגמר, והדבר הבא מתחיל מיד
  function skip(R) {
    const n = nowMin(), i = curIdx(R), j = R.findIndex(r => mins(r.from) > n); if (j < 0) return null;
    R = clone(R); R[j].from = hm(n);
    if (i >= 0) R[i].to = hm(n);
    return R.filter(good);
  }

  /* ---------- החלון "סדר היום של היום" ---------- */
  const READY = ['🎂 מסיבת יום הולדת', '🎤 אורח בכיתה', '📣 אסיפה', '🏃 יוצאים החוצה', '🧹 מסדרים את הכיתה', '⭐ זמן מיוחד'].map(x => window.SAFA ? SAFA.t(x) : x);
  let push = false;   // הבחירה "מה קורה עם ההמשך" נשארת עד שסוגרים את הלוח

  function open(ctx) {
    const k = ctx.kita, was = k.shinui ? clone(k.shinui) : null;
    let R = clone(rows(k)), adding = false, touched = false;
    const d = ctx.K.dialog('<h3>🗓️ סדר היום של היום</h3><p class="muted small" style="margin-top:0">כל מה שמשנים כאן הוא <b>רק להיום</b>. מחר הלוח חוזר לבד לסדר הקבוע.</p><div class="frm" data-b></div><div class="acts"><button class="btn gold" data-no>✔ סיום</button></div>');
    d.el.classList.add('mid');
    const box = d.el.querySelector('[data-b]');
    const put = N => { if (!N) return; R = join(clone(N)); touched = true; k.shinui = { d: today(), rows: clone(R) }; ctx.save(); ctx.dayChanged(); };

    const bdNames = () => { const p = I.parts(I.today()); return p ? (k.bd || []).filter(b => b.day === p.day && I.sameMonth(b.month, p.month)).map(b => b.name) : []; };
    const pushSel = () => `<label class="f">ומה קורה אחר כך?<select data-push><option value="" ${push ? '' : 'selected'}>מה שבא אחריו מתקצר, והיום נגמר בשעה הרגילה</option><option value="1" ${push ? 'selected' : ''}>הכל נדחה קדימה</option></select></label>`;
    function draw() {
      const n = nowMin(), c = curIdx(R), next = R.some(r => mins(r.from) > n), names = bdNames();
      box.innerHTML = (adding ? `<div class="sd-add"><b>➕ מה להכניס?</b>
          <input type="text" data-n placeholder="למשל: מסיבת יום הולדת, אורח, אסיפה..." aria-label="מה להכניס">
          <div class="chips">${names.map(x => '🎂 יום הולדת ל' + (/^[א-ת]/.test(x) ? '' : '־') + x).concat(READY).map(t => `<button type="button" class="btn ghost sm" data-r="${esc(t)}">${esc(t)}</button>`).join('')}</div>
          <div class="two"><label class="f">מתחיל בשעה<input type="time" data-at value="${hm(n)}"></label><label class="f">כמה זמן<select data-len>${[5, 10, 15, 20, 30, 45, 60, 90].map(m => `<option value="${m}" ${m === 15 ? 'selected' : ''}>${m === 60 ? 'שעה' : m === 90 ? 'שעה וחצי' : m + ' דקות'}</option>`).join('')}</select></label></div>
          ${pushSel()}
          <div class="row"><button type="button" class="btn gold" data-a="addok">להכניס לסדר היום</button><button type="button" class="btn ghost" data-a="addno">ביטול</button></div></div>`
        : `<div class="row"><button type="button" class="btn gold" data-a="add">➕ להכניס משהו (בלת"ם, יום הולדת...)</button>${next ? `<button type="button" class="btn" data-a="skip">⏭ ${c >= 0 ? 'סיימנו, ' : ''}עוברים לדבר הבא</button>` : ''}</div>
          ${c >= 0 ? `<div class="sd-ext"><b>⏰ להאריך את "${esc(R[c].name || 'שיעור')}"</b>${[5, 10, 15].map(m => `<button type="button" class="btn sm" data-ext="${m}">${m} דקות</button>`).join('')}${pushSel()}</div>` : ''}`) +
        `<div class="lst">${R.map((r, i) => `<div class="li sd-li${i === c ? ' now' : mins(r.to) <= n ? ' past' : ''}" data-i="${i}"><span class="sd-m">${i === c ? '▶' : mins(r.to) <= n ? '✔' : ''}</span>
          <input type="time" data-f="from" value="${esc(r.from)}" aria-label="מתחיל"> עד <input type="time" data-f="to" value="${esc(r.to)}" aria-label="נגמר">
          <input type="text" class="grow" data-f="name" value="${esc(r.name || '')}" placeholder="שם" aria-label="שם">
          <button type="button" class="btn ghost sm ico" data-a="del" title="היום זה לא יהיה" aria-label="להוריד מהיום">🗑</button></div>`).join('') || '<p class="muted">אין עדיין שום דבר בסדר של היום.</p>'}</div>
        <div class="row">${changed(k) ? '<button type="button" class="btn ghost sm" data-a="back">↺ לחזור לסדר הקבוע</button>' : ''}<button type="button" class="btn ghost sm" data-a="fixed">⚙️ לשנות את הסדר הקבוע</button></div>`;
    }
    draw();
    // שדות: שומרים כשיוצאים מהשדה, כדי שהסדר לא יקפוץ באמצע הקלדת השעה
    box.onchange = e => {
      const t = e.target;
      if (t.dataset.push != null) { push = !!t.value; return; }
      const li = t.closest('[data-i]'); if (!li || !t.dataset.f) return;
      const N = clone(R), r = N[+li.dataset.i]; r[t.dataset.f] = t.value;
      if (!good(r)) { ctx.K.toast('שעת הסיום צריכה להיות אחרי שעת ההתחלה'); t.value = R[+li.dataset.i][t.dataset.f]; return; }
      put(N.sort(byTime)); if (t.dataset.f !== 'name') draw();
    };
    box.onclick = e => {
      const rd = e.target.closest('[data-r]'); if (rd) { const n = box.querySelector('[data-n]'); n.value = rd.dataset.r; n.focus(); return; }
      const x = e.target.closest('[data-ext]'); if (x) { put(extend(R, +x.dataset.ext, push)); return draw(); }
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'add') { adding = true; draw(); box.querySelector('[data-n]').focus(); return; }
      if (a === 'addno') adding = false;
      if (a === 'addok') {
        const n = box.querySelector('[data-n]'), at = mins(box.querySelector('[data-at]').value);
        if (!n.value.trim()) return n.focus();
        if (at == null) return box.querySelector('[data-at]').focus();
        put(insert(R, n.value.trim(), at, +box.querySelector('[data-len]').value, push)); adding = false;
      }
      if (a === 'skip') put(skip(R));
      if (a === 'del') { const N = clone(R); N.splice(+b.closest('[data-i]').dataset.i, 1); put(N); }
      if (a === 'back') { delete k.shinui; touched = true; ctx.save(); R = clone(rows(k)); ctx.dayChanged(); }
      if (a === 'fixed') { done(); return ctx.settings('sched'); }
      draw();
    };
    box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.n != null) { e.preventDefault(); box.querySelector('[data-a=addok]').click(); } });
    function done() {
      d.close(); if (!touched) return;
      NIHUL.undo('השינוי בסדר היום', () => { if (was) k.shinui = was; else delete k.shinui; ctx.save(); ctx.dayChanged(); });
    }
    d.el.querySelector('[data-no]').onclick = done;
    ['click', 'keydown'].forEach(t => d.el.parentNode.addEventListener(t, () => setTimeout(() => { if (!d.el.isConnected && touched) { done(); touched = false; } }, 0)));
  }

  return { rows, fixed, changed, open, insert, extend, skip, settle, mins };
})();
