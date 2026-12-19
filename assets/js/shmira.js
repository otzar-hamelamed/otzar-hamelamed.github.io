// שמירה ושליחה, משותף לכל היוצרים באתר (חדרי בריחה, יוצר המשחקים, ההיכלות ועוד):
// Shmira.download(data, { sug, title })  - שמירת קובץ במחשב
// Shmira.upload({ sug })                  - פתיחת קובץ מהמחשב → Promise עם התוכן (או null)
// Shmira.cloud()                          - חלון השמירה בענן של סרגל האתר
// Shmira.send({ sug, title, data, link }) - "שלח למנהל": היצירה מגיעה למנהל האתר עם שם, פרטי קשר והודעה → Promise<true|false>
(function () {
  if (window.Shmira) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PRATIM = 'otzar_shlicha_pratim';
  const MAX = 8 * 1024 * 1024;   // גודל מקסימלי לשליחה

  const CSS = `
  .sh-shade{position:fixed;inset:0;z-index:2147483200;background:rgba(20,10,2,.6);display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl;font-family:Assistant,Arial,sans-serif}
  .sh-win{width:min(540px,100%);max-height:92vh;overflow:auto;background:#fffaf0;color:#2b1a0e;border:2px solid #b8892f;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.5);font-size:17px;line-height:1.5}
  .sh-h{display:flex;align-items:center;gap:10px;padding:12px 16px;background:linear-gradient(180deg,#5a3414,#341c08);color:#e6cc85;position:sticky;top:0}
  .sh-h b{flex:1;font:700 21px "Frank Ruhl Libre",serif}
  .sh-in{padding:14px 18px 18px;display:grid;gap:10px}
  .sh-in p{margin:0}
  :where(.sh-win) button{all:unset;box-sizing:border-box;cursor:pointer;font-family:Assistant,Arial,sans-serif}
  :where(.sh-win) button:focus-visible{outline:3px solid #f0a92e;outline-offset:2px}
  .sh-x{font-size:24px;line-height:1;padding:2px 10px;color:#f5e8c4}
  .sh-l{display:grid;gap:4px;font-weight:700;color:#4a3520}
  .sh-l input,.sh-l textarea{font:inherit;font-weight:400;padding:9px 12px;border:1px solid #d9c49a;border-radius:10px;background:#fff;color:#2b1a0e;width:100%;box-sizing:border-box}
  .sh-l textarea{min-height:80px;resize:vertical}
  .sh-chk{display:flex;gap:8px;align-items:flex-start;font-size:16px}
  .sh-chk input{margin-top:5px}
  .sh-what{background:#f5ecd6;border:1px solid #e2d3b3;border-radius:10px;padding:8px 12px}
  .sh-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .sh-gold{background:#5a3414;color:#f5e8c4;padding:9px 20px;border-radius:10px;font-weight:700}
  .sh-gold:hover{background:#341c08}
  .sh-gold[disabled]{opacity:.5;pointer-events:none}
  .sh-ghost{border:1px solid #b8892f;color:#5a3414;padding:8px 14px;border-radius:10px;font-weight:700}
  .sh-ghost:hover{background:#f5e8c4}
  .sh-msg{font-weight:700;min-height:1.2em}
  .sh-msg.bad{color:#a8322a}.sh-msg.ok{color:#1d7a3a}
  .sh-sm{font-size:15px;color:#6b5641}`;
  function css() { if (document.getElementById('sh-css')) return; const s = document.createElement('style'); s.id = 'sh-css'; s.textContent = CSS; document.head.appendChild(s); }
  function win(title, html) {
    css();
    const sh = document.createElement('div'); sh.className = 'sh-shade';
    sh.innerHTML = `<div class="sh-win" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sh-h"><b>${esc(title)}</b><button class="sh-x" aria-label="סגירה">✕</button></div><div class="sh-in">${html}</div></div>`;
    document.body.appendChild(sh);
    let onClose = null;
    const close = () => { sh.remove(); document.removeEventListener('keydown', key, true); if (onClose) onClose(); };
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    sh.addEventListener('click', e => { if (e.target === sh || e.target.closest('.sh-x')) close(); });
    document.addEventListener('keydown', key, true);
    return { el: sh.querySelector('.sh-in'), close, set onClose(f) { onClose = f; } };
  }
  function toast(t) {
    try { if (window.top.OtzarBar) return window.top.OtzarBar.msg(t); } catch (e) {}
    if (window.siteToast) return window.siteToast(t);
    alert(t);
  }

  /* ---------- שמירה במחשב ---------- */
  const safeName = s => String(s || 'יצירה').replace(/[\\\/:*?"<>|\r\n]+/g, ' ').trim().slice(0, 80) || 'יצירה';
  function wrap(data, o) { return { otzar: 1, sug: o.sug || '', title: o.title || '', at: new Date().toISOString(), data }; }
  function download(data, o) {
    o = o || {};
    const text = JSON.stringify(wrap(data, o), null, 1);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = safeName((o.sug ? o.sug + ' - ' : '') + (o.title || 'יצירה')) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('✓ הקובץ נשמר במחשב (בתיקיית ההורדות). פותחים אותו שוב ב"📂 פתיחה מהמחשב".');
    return true;
  }

  /* ---------- פתיחה מהמחשב ---------- */
  function upload(o) {
    o = o || {};
    return new Promise(res => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json,.txt';
      inp.style.display = 'none'; document.body.appendChild(inp);
      inp.onchange = () => {
        const f = inp.files[0]; inp.remove();
        if (!f) return res(null);
        const r = new FileReader();
        r.onload = () => {
          let j;
          try { j = JSON.parse(String(r.result).replace(/^\uFEFF/, '')); } catch (e) { toast('הקובץ הזה לא נפתח: הוא לא קובץ שנשמר באתר.'); return res(null); }
          if (j && j.otzar && 'data' in j) {
            if (o.sug && j.sug && j.sug !== o.sug && !confirm(`הקובץ הזה הוא "${j.sug}", ולא "${o.sug}". לנסות לפתוח בכל זאת?`)) return res(null);
            return res(j.data);
          }
          res(j);
        };
        r.onerror = () => { toast('לא הצלחתי לקרוא את הקובץ.'); res(null); };
        r.readAsText(f);
      };
      // ביטול בחירה: אין אירוע מסודר בכל הדפדפנים, אז פשוט לא מחזירים כלום
      inp.click();
    });
  }

  /* ---------- ענן ---------- */
  function cloud() {
    try { if (window.top.OtzarBar) return window.top.OtzarBar.cloud(); } catch (e) {}
    toast('השמירה בענן נמצאת בסרגל שבתחתית המסך (☁️).');
  }

  /* ---------- שלח למנהל ---------- */
  let apiUrl = null;
  async function api(body) {
    if (apiUrl === null) {
      try { apiUrl = ((await (await fetch('/assets/data/ezor.json', { cache: 'no-cache' })).json()).api || '').trim(); } catch (e) { apiUrl = ''; }
    }
    if (!apiUrl) throw new Error('השליחה עוד לא מחוברת באתר.');
    let r;
    try { r = await fetch(apiUrl, { method: 'POST', body: JSON.stringify(body) }); } catch (e) { throw new Error('אין חיבור לאינטרנט כרגע. נסו שוב בעוד רגע.'); }
    let j; try { j = await r.json(); } catch (e) { throw new Error('התקבלה תשובה לא צפויה. נסו שוב.'); }
    if (!j.ok) throw new Error(j.error || 'שגיאה');
    return j;
  }
  function send(o) {
    o = o || {};
    let pr = {}; try { pr = JSON.parse(localStorage.getItem(PRATIM)) || {}; } catch (e) {}
    return new Promise(resolve => {
      let sent = false;
      const w = win('📨 שליחה למנהל האתר', `
        <p>היצירה שלכם תגיע למנהל האתר. הוא יעבור עליה, ואם היא מתאימה יעלה אותה לאתר כדי שעוד מלמדים ייהנו ממנה.</p>
        <div class="sh-what">📦 <b>${esc(o.sug || 'יצירה')}</b>${o.title ? ': ' + esc(o.title) : ''}</div>
        <label class="sh-l">שם מלא<input data-f="name" maxlength="60" autocomplete="name" value="${esc(pr.name || '')}"></label>
        <label class="sh-l">טלפון או מייל ליצירת קשר<input data-f="kesher" maxlength="80" dir="ltr" autocomplete="tel" value="${esc(pr.kesher || '')}"></label>
        <label class="sh-l">הודעה למנהל (לא חובה)<textarea data-f="note" maxlength="500" placeholder="למשל: חדר בריחה על פרשת וישב לכיתה ד', בדקתי אותו עם התלמידים"></textarea></label>
        <label class="sh-chk"><input type="checkbox" data-f="ok"> אני מסכים/ה שהיצירה תעלה לאתר אם תתאים, וזו יצירה שלי (או שיש לי רשות לשתף אותה).</label>
        <div class="sh-msg" role="status"></div>
        <div class="sh-row"><button class="sh-gold" data-a="go">📨 שליחה</button><button class="sh-ghost" data-a="no">ביטול</button></div>
        <p class="sh-sm">הפרטים שלכם מגיעים רק למנהל האתר, ולא מתפרסמים. הם נשמרים במחשב הזה לפעם הבאה.</p>`);
      w.onClose = () => resolve(sent);
      const el = w.el, g = f => el.querySelector('[data-f=' + f + ']'), m = el.querySelector('.sh-msg');
      const say = (t, c) => { m.className = 'sh-msg ' + (c || ''); m.innerHTML = t; };
      setTimeout(() => (g('name').value ? g('note') : g('name')).focus(), 40);
      el.querySelector('[data-a=no]').onclick = w.close;
      el.querySelector('[data-a=go]').onclick = async e => {
        const b = e.currentTarget;
        const name = g('name').value.trim(), kesher = g('kesher').value.trim(), note = g('note').value.trim();
        if (name.length < 2) return say('כתבו את השם שלכם.', 'bad');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(kesher) && kesher.replace(/\D/g, '').length < 9) return say('כתבו טלפון (9 ספרות לפחות) או כתובת מייל.', 'bad');
        if (!g('ok').checked) return say('צריך לסמן את האישור שלמטה.', 'bad');
        let data;
        try { data = typeof o.data === 'string' ? o.data : JSON.stringify(wrap(o.data, o)); } catch (er) { return say('לא הצלחתי להכין את היצירה לשליחה.', 'bad'); }
        if (data.length > MAX) return say('היצירה גדולה מדי לשליחה (כנראה בגלל תמונות). שומרים אותה במחשב ושולחים בדרך אחרת.', 'bad');
        try { localStorage.setItem(PRATIM, JSON.stringify({ name, kesher })); } catch (er) {}
        b.setAttribute('disabled', ''); say('⏳ שולח...');
        try {
          await api({ action: 'shlichaLamenahel', name, kesher, note, sug: String(o.sug || '').slice(0, 40), title: String(o.title || '').slice(0, 120),
            link: o.link && String(o.link).length <= 40000 ? String(o.link) : '', data, from: location.pathname });
          sent = true;
          el.innerHTML = `<p style="font-size:20px">✓ <b>נשלח! תודה רבה.</b></p><p>מנהל האתר יעבור על היצירה, ואם יש לו שאלה הוא יפנה אליכם.</p>
            <div class="sh-row"><button class="sh-gold" data-a="ok">סגירה</button></div>`;
          el.querySelector('[data-a=ok]').onclick = w.close;
        } catch (er) {
          b.removeAttribute('disabled');
          if (/פעולה לא מוכרת|לא מחוברת/.test(er.message)) {
            say('השליחה למנהל עוד לא פעילה באתר. בינתיים אפשר לשמור את היצירה במחשב ולשלוח אותה בתיבת הבקשות של האתר.', 'bad');
            const r = el.querySelector('.sh-row');
            if (!r.querySelector('[data-a=dl]')) {
              r.insertAdjacentHTML('beforeend', '<button class="sh-ghost" data-a="dl">💾 שמירה במחשב</button>');
              r.querySelector('[data-a=dl]').onclick = () => download(o.data, o);
            }
          } else say('⚠️ ' + esc(er.message), 'bad');
        }
      };
    });
  }

  window.Shmira = { download, upload, cloud, send };
})();
