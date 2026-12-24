// ☁️ כניסה לענן: החלון, הכפתורים ומצב השמירה. משותף לסרגל של התוכנות (program-bar.js) ולדפי האתר.
// הסנכרון עצמו נמצא ב-anan.js. הקובץ הזה רק מציג אותו.
//   AnanChalon.open()                     - פתיחת החלון
//   AnanChalon.start(key, reload, wins)   - בתוך תוכנה: מתחיל סנכרון (key = המפתח של התוכנה שפתוחה עכשיו)
//   <button data-anan-knisa hidden>       - כפתור כניסה בכל דף של האתר: מתגלה ומתעדכן לבד
(function () {
  if (window.AnanChalon) return;
  const KOD = 'otzar_anan_kod';
  const hasKod = () => { try { return !!(localStorage.getItem(KOD) || '').trim(); } catch (e) { return false; } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const CSS = `
  .anc-shade{position:fixed;inset:0;z-index:2147483150;background:rgba(20,10,2,.6);display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl;font-family:Assistant,Arial,sans-serif}
  .anc-win{width:min(600px,100%);max-height:92vh;display:flex;flex-direction:column;background:#fffaf0;color:#2b1a0e;border:2px solid #b8892f;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.5);font-size:17px;line-height:1.5;overflow:hidden;text-align:right}
  .anc-win [hidden]{display:none!important}
  :where(.anc-win) button{all:unset;box-sizing:border-box;cursor:pointer;font-family:Assistant,Arial,sans-serif}
  .anc-win button:focus-visible,.anc-win summary:focus-visible{outline:3px solid #f0a92e;outline-offset:2px}
  .anc-h{display:flex;align-items:center;gap:10px;padding:12px 16px;background:linear-gradient(180deg,#5a3414,#341c08);color:#e6cc85;flex:none}
  .anc-h b{flex:1;font:700 22px "Frank Ruhl Libre",serif}
  .anc-x{font-size:24px;line-height:1;padding:4px 10px;color:#f5e8c4}
  .anc-in{padding:14px 18px 18px;display:grid;gap:12px;overflow:auto}
  .anc-in p{margin:0}
  .anc-now{border-radius:12px;padding:9px 14px;font-weight:700;border:2px solid #e3a35a;background:#fff3e6;color:#7a4a00}
  .anc-now.on{border-color:#7dbb8d;background:#eaf7ed;color:#1d6a34}
  .anc-now.bad{border-color:#d98b84;background:#fdeeec;color:#a8322a}
  .anc-now small{display:block;font-weight:400;font-size:15px}
  .anc-steps{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .anc-step{background:#fff;border:1px solid #e2d3b3;border-radius:12px;padding:10px 12px;font-size:16px}
  .anc-step b{display:block;color:#5a3414;font-size:17px;margin-bottom:2px}
  @media (max-width:560px){.anc-steps{grid-template-columns:1fr}}
  .anc-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .anc-k{flex:1;min-width:190px;box-sizing:border-box;padding:10px 14px;border:1px solid #d9c49a;border-radius:10px;font:18px Assistant,Arial,sans-serif;background:#fff;color:#2b1a0e;direction:ltr;text-align:center}
  .anc-go{background:#5a3414;color:#f5e8c4;padding:9px 20px;border-radius:10px;font-weight:700}
  .anc-go:hover{background:#341c08}
  .anc-gh{border:1px solid #b8892f;color:#5a3414;padding:8px 14px;border-radius:10px;font-weight:700}
  .anc-gh:hover{background:#f5e8c4}
  .anc-win button[disabled]{opacity:.5;pointer-events:none}
  .anc-sm{font-size:15px;color:#6b5641}
  .anc-err{color:#a8322a;font-weight:700}
  .anc-win details{border:1px solid #e2d3b3;border-radius:12px;padding:8px 12px;background:#fffdf7;font-size:16px}
  .anc-win summary{cursor:pointer;font-weight:700;color:#5a3414}
  .anc-win ul{margin:6px 0 0;padding-inline-start:20px}
  #anc-newer{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483160;background:#341c08;color:#f5e8c4;border:1px solid #b8892f;
    padding:8px 10px 8px 16px;border-radius:12px;font:600 17px Assistant,Arial,sans-serif;direction:rtl;display:flex;gap:10px;align-items:center;box-shadow:0 6px 20px rgba(0,0,0,.4)}
  #anc-newer button{all:unset;cursor:pointer;background:#b8892f;color:#fff;padding:6px 14px;border-radius:9px;font-weight:800}
  #anc-newer button.x{background:none;color:#f5e8c4;padding:4px 8px}
  #anc-msg{position:fixed;bottom:74px;left:50%;transform:translateX(-50%);z-index:2147483170;background:#341c08;color:#f5e8c4;border:1px solid #b8892f;padding:10px 18px;border-radius:10px;
    font:600 17px Assistant,Arial,sans-serif;direction:rtl;opacity:0;transition:opacity .25s;pointer-events:none;max-width:90vw;text-align:center}
  #anc-msg.on{opacity:1}`;
  function css() { if (document.getElementById('anc-css')) return; const s = document.createElement('style'); s.id = 'anc-css'; s.textContent = CSS; document.head.appendChild(s); }
  function msg(t, ms) {
    css();
    let el = document.getElementById('anc-msg');
    if (!el) { el = document.createElement('div'); el.id = 'anc-msg'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), ms || 4000);
  }

  let loading = null;
  function anan() {
    if (window.Anan) return Promise.resolve(window.Anan);
    return loading || (loading = new Promise((res, rej) => {
      const sc = document.createElement('script'); sc.src = '/assets/js/anan.js';
      sc.onload = () => res(window.Anan); sc.onerror = () => { loading = null; rej(new Error('לא הצלחתי לטעון. בדקו את החיבור לאינטרנט.')); };
      document.head.appendChild(sc);
    }));
  }

  /* ---------- מצב, וכפתורים ---------- */
  let state = 'off', err = '', shade = null, reloadFn = null, started = false, fresh = false;
  const TXT = { off: 'כניסה לענן', ok: 'נשמר בענן', busy: 'שומר בענן', bad: 'הענן: יש בעיה' };
  const TIP = {
    off: 'עכשיו הכל נשמר רק במחשב הזה. נכנסים לענן כדי שייפתח גם במחשב אחר',
    ok: 'מחובר לענן: מה שמכינים נשמר לבד. במחשב אחר נכנסים עם אותו קוד', busy: 'שומר עכשיו בענן'
  };
  function buttons() {
    document.querySelectorAll('#ob-bar .ob-cloud').forEach(b => {
      b.classList.remove('ok', 'busy', 'bad'); if (state !== 'off') b.classList.add(state);
      b.title = state === 'bad' ? 'הענן: ' + err : TIP[state];
      const t = b.querySelector('.ob-t'); if (t) t.textContent = TXT[state];
    });
    document.querySelectorAll('[data-anan-knisa]').forEach(b => {
      b.hidden = false; b.title = state === 'bad' ? err : TIP[state];
      b.textContent = state === 'off' ? '☁️ כניסה לענן' : state === 'bad' ? '⚠️ הענן: יש בעיה' : '☁️ מחובר לענן ✓';
    });
  }
  function setState(st, m) {
    if (st === 'newer') return newer();
    if (st === 'reload') return msg('☁️ נטען מה שהכנתם במחשב השני');
    state = st; err = m || ''; buttons();
    if (shade) draw();
  }
  function newer() {
    if (!reloadFn || document.getElementById('anc-newer')) return;
    css();
    const n = document.createElement('div'); n.id = 'anc-newer';
    n.innerHTML = '☁️ יש חומרים חדשים מהמחשב השני <button data-r>לרענן ולהציג</button><button class="x" data-x aria-label="סגירה">✕</button>';
    document.body.appendChild(n);
    n.addEventListener('click', e => {
      if (e.target.closest('[data-x]')) return n.remove();
      if (e.target.closest('[data-r]')) { n.remove(); window.Anan.pullNow().then(() => reloadFn && reloadFn()).catch(er => msg(er.message)); }
    });
  }

  /* ---------- החלון ---------- */
  const tm = t => new Date(t).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) + (new Date(t).toDateString() === new Date().toDateString() ? '' : ', ' + new Date(t).toLocaleDateString('he-IL'));
  const WHAT = `<details><summary>📋 מה בדיוק נשמר בענן?</summary><ul>
      <li>פרקים וסוגיות שהכנתם בהיכל המשנה ובהיכל הגמרא</li>
      <li>הרשימות מיוצר המשחקים, ומשחקי הארמית</li>
      <li>חדרי בריחה ששמרתם (בכפתור "💾 שמירה" שביוצר)</li>
      <li>"לוח דיגיטלי לכיתה", רשימות התלמידים, הנקודות, סידור הישיבה, הקבוצות והתורנים</li></ul>
      <p class="anc-sm" style="margin-top:6px">לא עוברים לענן: העדפות של המחשב, כמו צבעים, צלילים וסידור הכלים בסרגל.</p></details>`;
  function draw() {
    const A = window.Anan, on = !!A && !!A.kod(), box = shade.querySelector('.anc-in');
    const inp = box.querySelector('.anc-k');
    // בזמן הקלדה או כניסה: מעדכנים רק את שורת המצב, כדי שהקוד שהוקלד לא יימחק
    if (inp && (!on || state === 'busy' || state === 'bad')) {
      const e = box.querySelector('.anc-err'); e.textContent = state === 'bad' ? '⚠️ ' + err : state === 'busy' ? '⏳ נכנס לענן...' : '';
      return;
    }
    box.innerHTML = on ? `
      <div class="anc-now ${state === 'bad' ? 'bad' : 'on'}">${state === 'bad' ? '⚠️ ' + esc(err) + '<small>מה שהכנתם נשמר בינתיים במחשב הזה, ויעלה לענן כשהחיבור יחזור.</small>'
        : '✓ המחשב הזה מחובר לענן<small>כל מה שתכינו כאן נשמר בענן לבד, בלי ללחוץ על כלום.' + (state === 'busy' ? ' ⏳ שומר עכשיו...' : A.last() ? ' נשמר לאחרונה: ' + tm(A.last()) + '.' : '') + '</small>'}</div>
      ${fresh ? `<div class="anc-now">שימו לב: זה קוד חדש, והענן שלו היה ריק.<small>אם כבר נכנסתם פעם לענן במחשב אחר, כנראה הקלדתם שם קוד קצת שונה. לוחצים "ניתוק", ומקלידים את הקוד בדיוק כמו שם.</small></div>` : ''}
      <div class="anc-step"><b>💻 רוצים את זה גם במחשב אחר?</b>נכנסים שם לאתר, לוחצים "☁️ כניסה לענן" ומקלידים <b style="display:inline">את אותו הקוד</b>. רק אחרי הכניסה שם הכל יופיע גם שם, ומה שתכינו שם יישמר ויגיע לכאן.</div>
      <div class="anc-row"><button type="button" class="anc-go" data-c="now">🔄 לשמור ולעדכן עכשיו</button><button type="button" class="anc-gh" data-c="off">ניתוק מהמחשב הזה</button></div>
      <p class="anc-sm">במחשב שגם אחרים משתמשים בו, לוחצים "ניתוק" בסוף. הניתוק לא מוחק כלום: לא מהענן ולא מהמחשב.</p>${WHAT}`
      : `
      <div class="anc-now">עכשיו הכל נשמר רק במחשב הזה<small>מה שהכנתם כאן לא יופיע במחשב אחר, עד שתיכנסו לענן בשניהם.</small></div>
      <div class="anc-steps">
        <div class="anc-step"><b>1. כאן, במחשב הזה</b>ממציאים קוד אישי, מקלידים אותו למטה ולוחצים "כניסה". מאותו רגע הכל נשמר בענן לבד.</div>
        <div class="anc-step"><b>2. במחשב השני</b>נכנסים לאתר, לוחצים שם על אותו כפתור ומקלידים את אותו קוד. רק אחרי הכניסה הכל יופיע גם שם.</div></div>
      <div class="anc-row"><input class="anc-k" type="password" autocomplete="off" placeholder="קוד אישי (8 תווים לפחות)" aria-label="קוד אישי"><button type="button" class="anc-go" data-c="go">☁️ כניסה</button></div>
      <label class="anc-sm"><input type="checkbox" data-c="show"> להציג את הקוד</label>
      <p class="anc-err" role="status">${state === 'bad' ? '⚠️ ' + esc(err) : ''}</p>
      <p class="anc-sm">הקוד הוא רק שלכם: לא סיסמה של משהו אחר, ולא לגלות לתלמידים. כדאי לרשום אותו, כי אי אפשר לשחזר קוד שנשכח. מה שכבר הכנתם במחשב הזה לא נמחק, אלא נוסף לענן.</p>${WHAT}`;
  }
  function close() { if (!shade) return; shade.remove(); shade = null; fresh = false; document.removeEventListener('keydown', onKey, true); }
  function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
  async function enter() {
    const inp = shade.querySelector('.anc-k'), b = shade.querySelector('[data-c="go"]'); if (!inp || b.disabled) return;
    b.disabled = true; setState('busy');
    try {
      const A = await anan();
      const r = await A.connect(inp.value);
      fresh = r.fresh;
      if (shade) shade.querySelector('.anc-in').innerHTML = '';
      begin(A); setState('ok');
      msg(r.fresh ? '✓ נכנסתם לענן. מעכשיו הכל נשמר גם שם.' : '✓ נכנסתם לענן, ומה שהכנתם במחשב השני נמצא עכשיו גם כאן.', 5000);
      if (r.pulled.length && reloadFn) setTimeout(reloadFn, 1200);
    } catch (e) { b.disabled = false; setState('bad', e.message); }
  }
  async function open() {
    css();
    if (shade) return;
    try { await anan(); } catch (e) { return msg(e.message); }
    if (shade) return;
    shade = document.createElement('div'); shade.className = 'anc-shade';
    shade.innerHTML = '<div class="anc-win" role="dialog" aria-modal="true" aria-label="כניסה לענן"><div class="anc-h"><b>☁️ הענן שלי: אותם חומרים בכל מחשב</b><button type="button" class="anc-x" aria-label="סגירה">✕</button></div><div class="anc-in"></div></div>';
    document.body.appendChild(shade);
    if (!window.Anan.kod()) { state = 'off'; err = ''; }
    draw();
    document.addEventListener('keydown', onKey, true);
    shade.addEventListener('click', e => {
      if (e.target === shade || e.target.closest('.anc-x')) return close();
      const b = e.target.closest('[data-c]'); if (!b) return;
      const A = window.Anan, c = b.dataset.c;
      if (c === 'show') shade.querySelector('.anc-k').type = b.checked ? 'text' : 'password';
      if (c === 'off' && confirm('לנתק את המחשב הזה מהענן? שום דבר לא נמחק: לא מהמחשב ולא מהענן.')) { fresh = false; A.disconnect(); setState('off'); }
      if (c === 'now') A.sync().then(r => { if (r && r.pulled && r.pulled.length) setState('newer'); }).catch(() => {});
      if (c === 'go') enter();
    });
    shade.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('anc-k')) enter(); });
    const k = shade.querySelector('.anc-k'); if (k) k.focus();
  }

  /* ---------- התחלה ---------- */
  let opts = { open: '' };
  function begin(A) {
    if (started) return; started = true;
    A.init({ open: opts.open, reload: reloadFn, onState: setState });
  }
  function start(openKey, reload, watch) {
    opts = { open: openKey || '' }; reloadFn = reload || null;
    // מי שכבר התחיל לעבוד - לא מרעננים לו את הדף לבד
    (watch || []).forEach(w => { try { ['pointerdown', 'keydown'].forEach(ev => w.addEventListener(ev, () => window.Anan && window.Anan.touch(), { once: true, capture: true })); } catch (e) {} });
    anan().then(A => { begin(A); setState(A.kod() ? 'ok' : 'off'); }).catch(() => {});
  }
  // דפי האתר (למשל דף הבית): כפתור הכניסה, וסנכרון ברקע למי שכבר נכנס
  function page() {
    const L = document.querySelectorAll('[data-anan-knisa]'); if (!L.length) return;
    L.forEach(b => b.addEventListener('click', open));
    state = hasKod() ? 'ok' : 'off'; buttons();
    if (hasKod()) start('');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', page); else page();

  window.AnanChalon = { open, start, isOn: hasKod };
})();
