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
  .anc-diff{border:1px solid #e2d3b3;border-radius:12px;background:#fff;padding:10px 12px}
  .anc-diff>b{display:block;color:#5a3414;font-size:18px}
  .anc-two{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px}
  .anc-side{display:block;border:2px solid #e2d3b3;border-radius:10px;padding:7px 10px;font-size:16px;line-height:1.4}
  .anc-side i{display:block;font-style:normal;font-weight:700;color:#5a3414}
  .anc-side small{display:block;color:#6b5641;font-size:14px}
  button.anc-side:hover{background:#fbf3dc}
  button.anc-side[aria-pressed="true"]{border-color:#2f8f4e;background:#eaf7ed}
  .anc-names{font-size:15px;color:#6b5641;margin-top:6px}
  .anc-names bdi{white-space:nowrap}
  .anc-big{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .anc-big button{background:#5a3414;color:#f5e8c4;border-radius:12px;padding:12px 10px;text-align:center;font-weight:700;font-size:18px;line-height:1.3}
  .anc-big button:hover{background:#341c08}
  .anc-big small{display:block;font-weight:400;font-size:14px}
  @media (max-width:560px){.anc-big{grid-template-columns:1fr}}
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
  let state = 'off', err = '', shade = null, reloadFn = null, started = false, fresh = false, view = 'main', touched = false, asked = false;
  const TXT = { off: 'כניסה לענן', ok: 'נשמר בענן', busy: 'שומר בענן', bad: 'הענן: יש בעיה', conf: 'הענן: צריך לבחור' };
  const TIP = {
    off: 'עכשיו הכל נשמר רק במחשב הזה. נכנסים לענן כדי שייפתח גם במחשב אחר',
    ok: 'מחובר לענן: מה שמכינים נשמר לבד. במחשב אחר נכנסים עם אותו קוד', busy: 'שומר עכשיו בענן',
    conf: 'מה שבענן ומה שבמחשב הזה שונים. לוחצים כדי לבחור מה להשאיר'
  };
  function buttons() {
    document.querySelectorAll('#ob-bar .ob-cloud').forEach(b => {
      b.classList.remove('ok', 'busy', 'bad'); if (state !== 'off') b.classList.add(state === 'conf' ? 'bad' : state);
      b.title = state === 'bad' ? 'הענן: ' + err : TIP[state];
      const t = b.querySelector('.ob-t'); if (t) t.textContent = TXT[state];
    });
    document.querySelectorAll('[data-anan-knisa]').forEach(b => {
      b.hidden = false; b.title = state === 'bad' ? err : TIP[state];
      b.textContent = state === 'off' ? '☁️ כניסה לענן' : state === 'bad' || state === 'conf' ? '⚠️ ' + TXT[state] : '☁️ מחובר לענן ✓';
    });
  }
  function setState(st, m) {
    if (st === 'newer') return newer();
    if (st === 'reload') return msg('☁️ נטען מה שהכנתם במחשב השני');
    // בזמן שהמורה בוחר: סנכרון ברקע לא מחליף לו את החלון
    if (st === 'ok' && conflicts().length) st = 'conf';
    const was = state;
    state = st; err = st === 'conf' ? '' : m || ''; buttons();
    if (st === 'conf') { if (was !== 'conf') askOnce(); if (shade && view === 'diff') return; }
    if (shade && view === 'main') draw();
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

  /* ---------- יש הבדל בין הענן למחשב: מה להשאיר? ---------- */
  const conflicts = () => (window.Anan && window.Anan.kod() && window.Anan.conflicts()) || [];
  // פעם אחת בכל דף: אם עוד לא התחילו לעבוד - החלון נפתח, ואם באמצע שיעור - רק שורה למעלה
  function askOnce() {
    if (asked || (shade && view === 'diff')) return;
    asked = true;
    if (!touched && !shade) return open('diff');
    if (shade) return;
    css();
    const old = document.getElementById('anc-newer'); if (old) old.remove();
    const n = document.createElement('div'); n.id = 'anc-newer';
    n.innerHTML = '⚠️ מה שבענן ומה שבמחשב הזה שונים <button data-r>לבחור מה להשאיר</button><button class="x" data-x aria-label="סגירה">✕</button>';
    document.body.appendChild(n);
    n.addEventListener('click', e => { if (e.target.closest('[data-r]')) { n.remove(); open('diff'); } else if (e.target.closest('[data-x]')) n.remove(); });
  }
  const sum = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0), cnt = o => Object.keys(o || {}).length;
  const many = (n, one, more) => n === 1 ? one : n + ' ' + more;
  // לכל סוג: כותרת, ומה כתוב בכל צד. names = שמות שיש להם מספר אחר בכל צד
  function about(c) {
    const A = window.Anan.STORES, m = c.all.find(x => x.k === 'otzar_nekudot_v1') || c.all[0], name = (A[m.k] || {}).name || '';
    const two = f => [f(m.c), f(m.l)];
    if (m.k === 'otzar_nekudot_v1') {
      const C = (m.c.s || {}), L = (m.l.s || {}), diff = [...new Set(Object.keys(C).concat(Object.keys(L)))].filter(n => (C[n] || 0) !== (L[n] || 0));
      return { t: '⭐ הנקודות של ' + m.id, s: two(x => many(sum(x.s), 'נקודה אחת', 'נקודות') + ' לתלמידים' + (cnt(x.g) ? ', ' + sum(x.g) + ' לקבוצות' : '')), names: diff.map(n => [n, C[n] || 0, L[n] || 0]) };
    }
    if (m.k === 'otzar_mivtzaim_v1') return { t: '🎁 מי ניצל נקודות: ' + m.id, s: two(x => many((x.log || []).length, 'ניצול אחד', 'ניצולים')) };
    if (m.k === 'otzar_yoman_nekudot_v1') return { t: '⭐ על מה קיבלו נקודות: ' + c.id, s: two(x => many(Object.values(x).reduce((a, r) => a + sum(r), 0), 'נקודה אחת', 'נקודות') + ' ביום ' + m.id.slice(-10).split('-').reverse().join('.')) };
    if (m.k === 'otzar_kita_shelanu_v2') {
      const w = x => (x.pages || []).reduce((a, p) => a + (p.items || []).length, 0);
      return { t: '🏫 הלוח שסידרתם: ' + (m.l.name || m.c.name || ''), s: two(x => many((x.pages || []).length, 'דף אחד', 'דפים') + ', ' + many(w(x), 'חלון אחד על הלוח', 'חלונות על הלוח')) };
    }
    if (m.k === 'otzar_reshimot_v1') return { t: '👦 רשימת התלמידים: ' + m.id, s: two(x => many((x.names || []).length, 'שם אחד', 'שמות')) };
    if (m.k === 'otzar_kvutzot_v1') return { t: '👥 הקבוצות של ' + m.id, s: two(x => many((x || []).length, 'קבוצה אחת', 'קבוצות')) };
    if (m.k === 'otzar_sidur_yeshiva_v1') return { t: '🪑 סידור הישיבה של ' + m.id, s: ['הסידור ששמור בענן', 'הסידור שבמחשב הזה'] };
    if (m.k === 'otzar_toranim_v1') return { t: '🧹 התורנים של ' + m.id, s: ['התורנים ששמורים בענן', 'התורנים שבמחשב הזה'] };
    const of = x => (x && (x.name || x.title || (x.meta && x.meta.name) || (x.S && x.S.title))) || '';
    return { t: '📄 ' + name + (of(m.l) || of(m.c) ? ': ' + (of(m.l) || of(m.c)) : ''), s: ['מה ששמור בענן', 'מה שבמחשב הזה'] };
  }
  const when = (c, f) => { const t = Math.max(...c.all.map(x => x[f])); return t > 1e6 ? 'השתנה לאחרונה: ' + tm(t) : ''; };
  let choose = {};
  function drawDiff() {
    const C = conflicts(), box = shade.querySelector('.anc-in');
    if (!C.length) { view = 'main'; box.innerHTML = ''; return draw(); }
    const D = C.map(c => Object.assign({ c }, about(c)));
    const names = d => d.names && d.names.length ? `<div class="anc-names">ההבדל (בענן ← במחשב הזה): ${d.names.slice(0, 8).map(x => `<bdi>${esc(x[0])} ${x[1]} ← ${x[2]}</bdi>`).join(' · ')}${d.names.length > 8 ? ' ועוד ' + (d.names.length - 8) : ''}</div>` : '';
    const side = (d, i, w) => { const tx = `<i>${i ? '💻 במחשב הזה' : '☁️ בענן'}</i>${esc(d.s[i])}<small>${esc(when(d.c, i ? 'lt' : 'ct'))}</small>`; return w ? `<button type="button" class="anc-side" data-side="${i ? 'local' : 'cloud'}" data-g="${esc(d.c.g)}" aria-pressed="${choose[d.c.g] === (i ? 'local' : 'cloud')}">${tx}</button>` : `<span class="anc-side">${tx}</span>`; };
    const each = view === 'diff' && choose.on;
    box.innerHTML = `<div class="anc-now">מה ששמור בענן שונה ממה שיש עכשיו במחשב הזה. מה אתם מעדיפים?<small>עד שתבחרו שום דבר לא נמחק, לא מהענן ולא מהמחשב.</small></div>
      ${each ? '<p>לוחצים בכל שורה על הצד שרוצים להשאיר:</p>' : `<div class="anc-big"><button type="button" data-all="cloud">☁️ להשאיר מה ששמור בענן<small>ומה שבמחשב הזה יתעדכן לפיו</small></button><button type="button" data-all="local">💻 להשאיר מה שיש עכשיו במחשב הזה<small>והענן יתעדכן לפיו</small></button></div>`}
      ${D.map(d => `<div class="anc-diff"><b>${esc(d.t)}</b><div class="anc-two">${side(d, 0, each)}${side(d, 1, each)}</div>${names(d)}</div>`).join('')}
      <p class="anc-err" role="status"></p>
      <div class="anc-row">${each ? `<button type="button" class="anc-go" data-ok ${C.every(c => choose[c.g]) ? '' : 'disabled'}>אישור</button>` : C.length > 1 ? '<button type="button" class="anc-gh" data-each>לבחור לכל דבר בנפרד</button>' : ''}<button type="button" class="anc-gh" data-later>לא עכשיו</button></div>
      <p class="anc-sm">מה שתחליפו נשאר בגיבוי במחשב הזה, ואפשר להחזיר אותו בכפתור "כניסה לענן".</p>`;
  }
  // אחרי בחירה או החזרה מהגיבוי: מה שהשתנה במחשב מוצג מיד
  async function run(job, text) {
    const e = shade && shade.querySelector('.anc-err'); if (e) e.textContent = '⏳ שומר...';
    if (shade) shade.querySelectorAll('.anc-in button').forEach(b => { b.disabled = true; });
    try {
      const r = await job(); choose = {}; view = 'main';
      if (conflicts().length) { view = 'diff'; if (shade) drawDiff(); return; }
      setState('ok'); close(); msg(text, 6000);
      if (r && r.pulled && r.pulled.includes(opts.open) && reloadFn) setTimeout(reloadFn, 900);
    } catch (er) {
      if (!shade) return msg(er.message);
      if (view === 'diff') drawDiff(); else { shade.querySelector('.anc-in').innerHTML = ''; draw(); }
      const x = shade.querySelector('.anc-err'); if (x) x.textContent = '⚠️ ' + er.message;
    }
  }
  const decide = pick => run(() => window.Anan.resolve(pick), '✓ נשמר. עכשיו הענן והמחשב הזה שווים.');

  /* ---------- החלון ---------- */
  const tm = t => new Date(t).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) + (new Date(t).toDateString() === new Date().toDateString() ? '' : ', ' + new Date(t).toLocaleDateString('he-IL'));
  const WHAT = `<details><summary>📋 מה בדיוק נשמר בענן?</summary><ul>
      <li>פרקים וסוגיות שהכנתם בהיכל המשנה ובהיכל הגמרא</li>
      <li>הרשימות מיוצר המשחקים, ומשחקי הארמית</li>
      <li>חדרי בריחה ששמרתם (בכפתור "💾 שמירה" שביוצר)</li>
      <li>"לוח דיגיטלי לכיתה": כל הדפים, ומה שסידרתם על הלוח</li>
      <li>הנקודות: כמה קיבל כל תלמיד, ועל מה בכל יום</li>
      <li>רשימות התלמידים, סידור הישיבה, הקבוצות והתורנים</li></ul>
      <p class="anc-sm" style="margin-top:6px">אם משהו השתנה גם בענן וגם במחשב הזה, האתר שואל מה להשאיר.</p>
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
      ${conflicts().length ? `<div class="anc-now">יש דברים ששונים בין הענן למחשב הזה.<small>הם מחכים לבחירה שלכם: מה להשאיר?</small></div><div class="anc-row"><button type="button" class="anc-go" data-c="diff">לבחור מה להשאיר</button></div>` : ''}
      <div class="anc-row"><button type="button" class="anc-go" data-c="now">🔄 לשמור ולעדכן עכשיו</button><button type="button" class="anc-gh" data-c="off">ניתוק מהמחשב הזה</button></div>
      <p class="anc-sm">במחשב שגם אחרים משתמשים בו, לוחצים "ניתוק" בסוף. הניתוק לא מוחק כלום: לא מהענן ולא מהמחשב.</p>
      ${A.backup() ? `<div class="anc-step"><b>↩️ גיבוי</b>ב־${tm(A.backup().at)} בחרתם מה להשאיר. מה שהוחלף אז עוד שמור במחשב הזה.<div class="anc-row" style="margin-top:6px"><button type="button" class="anc-gh" data-c="undo">להחזיר את מה שהוחלף</button></div></div>` : ''}<p class="anc-err" role="status"></p>${WHAT}`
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
  function close() { if (!shade) return; shade.remove(); shade = null; fresh = false; view = 'main'; choose = {}; document.removeEventListener('keydown', onKey, true); }
  function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
  async function enter() {
    const inp = shade.querySelector('.anc-k'), b = shade.querySelector('[data-c="go"]'); if (!inp || b.disabled) return;
    b.disabled = true; setState('busy');
    try {
      const A = await anan();
      const r = await A.connect(inp.value);
      fresh = r.fresh;
      if (shade) shade.querySelector('.anc-in').innerHTML = '';
      begin(A); asked = true; setState('ok');
      if (r.conf.length) { view = 'diff'; if (shade) drawDiff(); if (r.pulled.length && reloadFn) reloadFn(); return; }
      msg(r.fresh ? '✓ נכנסתם לענן. מעכשיו הכל נשמר גם שם.' : '✓ נכנסתם לענן, ומה שהכנתם במחשב השני נמצא עכשיו גם כאן.', 5000);
      if (r.pulled.length && reloadFn) setTimeout(reloadFn, 1200);
    } catch (e) { b.disabled = false; setState('bad', e.message); }
  }
  async function open(what) {
    css();
    if (shade) return;
    try { await anan(); } catch (e) { return msg(e.message); }
    if (shade) return;
    shade = document.createElement('div'); shade.className = 'anc-shade';
    shade.innerHTML = '<div class="anc-win" role="dialog" aria-modal="true" aria-label="כניסה לענן"><div class="anc-h"><b>☁️ הענן שלי: אותם חומרים בכל מחשב</b><button type="button" class="anc-x" aria-label="סגירה">✕</button></div><div class="anc-in"></div></div>';
    document.body.appendChild(shade);
    if (!window.Anan.kod()) { state = 'off'; err = ''; }
    if (what === 'diff' && conflicts().length) { view = 'diff'; drawDiff(); } else draw();
    document.addEventListener('keydown', onKey, true);
    shade.addEventListener('click', e => {
      if (e.target === shade || e.target.closest('.anc-x')) return close();
      if (view === 'diff') {
        const t = e.target.closest('button'), C = conflicts(); if (!t) return;
        if (t.dataset.all) { const pick = {}; C.forEach(c => { pick[c.g] = t.dataset.all; }); return decide(pick); }
        if (t.dataset.side) { choose[t.dataset.g] = t.dataset.side; return drawDiff(); }
        if ('each' in t.dataset) { choose.on = true; return drawDiff(); }
        if ('ok' in t.dataset) { const pick = {}; C.forEach(c => { pick[c.g] = choose[c.g]; }); return decide(pick); }
        if ('later' in t.dataset) { close(); return msg('שום דבר לא השתנה. כדי לבחור אחר כך לוחצים על כפתור הענן.', 5000); }
        return;
      }
      const b = e.target.closest('[data-c]'); if (!b) return;
      const A = window.Anan, c = b.dataset.c;
      if (c === 'show') shade.querySelector('.anc-k').type = b.checked ? 'text' : 'password';
      if (c === 'off' && confirm('לנתק את המחשב הזה מהענן? שום דבר לא נמחק: לא מהמחשב ולא מהענן.')) { fresh = false; A.disconnect(); setState('off'); }
      if (c === 'now') A.sync().then(r => { if (r && r.pulled && r.pulled.length) setState('newer'); }).catch(() => {});
      if (c === 'go') enter();
      if (c === 'diff') { view = 'diff'; drawDiff(); }
      if (c === 'undo') run(() => A.undo(), '✓ מה שהוחלף חזר, וגם הענן התעדכן.');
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
    (watch || []).forEach(w => { try { ['pointerdown', 'keydown'].forEach(ev => w.addEventListener(ev, () => { touched = true; if (window.Anan) window.Anan.touch(); }, { once: true, capture: true })); } catch (e) {} });
    anan().then(A => { begin(A); setState(A.kod() ? 'ok' : 'off'); }).catch(() => {});
  }
  // דפי האתר (למשל דף הבית): כפתור הכניסה, וסנכרון ברקע למי שכבר נכנס
  function page() {
    const L = document.querySelectorAll('[data-anan-knisa]'); if (!L.length) return;
    touched = true;   // בדף רגיל לא פותחים חלון לבד, רק מראים שורה למעלה
    L.forEach(b => b.addEventListener('click', () => open()));
    state = hasKod() ? 'ok' : 'off'; buttons();
    if (hasKod()) start('');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', page); else page();

  window.AnanChalon = { open, start, isOn: hasKod };
})();
