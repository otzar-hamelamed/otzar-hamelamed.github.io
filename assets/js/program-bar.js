// סרגל האתר בתוך התוכנות: פרקים מוכנים, מסך מלא וחזרה לאתר.
// נטען בסוף דף התוכנה ואינו משנה את התוכנה עצמה.
(function () {
  const me = document.currentScript;
  // ארגז הכלים למלמד (גלגל, שעון, נקודות...) בחלון מעל התוכנה
  if (!window.Argaz) { const a = document.createElement('script'); a.src = '/assets/js/argaz.js'; document.head.appendChild(a); }
  // סטטיסטיקה פרטית בדפי התוכנות (בדף עטיפה של כלי - הדף עצמו כבר טוען אותה)
  if (!document.querySelector('script[src="/assets/js/stats.js"]')) { const s = document.createElement('script'); s.src = '/assets/js/stats.js'; s.async = true; document.head.appendChild(s); }
  const KIND = ['mishna', 'gemara', 'tool'].includes(me && me.dataset.kind) ? me.dataset.kind : 'mishna';
  // הדרכה עם זרקור לכל תוכנה (hadracha.js + hadracha-tochniot.js)
  const HD_BTN = `<button class="ob-b" data-a="hadracha" title="הדרכה: מה יש כאן ואיך משתמשים">🧭<span class="ob-t">הדרכה</span></button>`;
  let hdId = '';
  function loadTours(id, cb) {
    hdId = id;
    const need = [['Hadracha', '/assets/js/hadracha.js'], ['HADRACHOT', '/assets/js/hadracha-tochniot.js']].filter(x => !window[x[0]]);
    let left = need.length; if (!left) return cb && cb();
    need.forEach(x => { const sc = document.createElement('script'); sc.src = x[1]; sc.onload = () => { if (!--left && cb) cb(); }; document.head.appendChild(sc); });
  }
  function tour() {
    const go = () => { if (!window.Hadracha.run(hdId)) msg(window.Hadracha.has(hdId) ? 'ההדרכה נפתחת ממסך הפתיחה של התוכנה.' : 'אין עדיין הדרכה לתוכנה הזאת.'); };
    if (window.Hadracha && window.HADRACHOT) go(); else loadTours(hdId, go);
  }
  const IS_TOOL = KIND === 'tool';
  const BACK = (me && me.dataset.back) || '/';
  const NAME = KIND === 'gemara' ? 'היכל הגמרא' : 'היכל המשנה';
  const UNIT = KIND === 'gemara' ? 'סוגיות' : 'פרקים';
  const READY = KIND === 'gemara' ? 'מוכנות' : 'מוכנים';

  // ---------- עיצוב ----------
  const css = `
  #ob-bar{position:fixed;bottom:12px;left:12px;z-index:2147483000;display:flex;gap:6px;direction:rtl;font-family:Assistant,Arial,sans-serif}
  #ob-bar button,#ob-bar a,#ob-panel button,#ob-panel a{all:unset;box-sizing:border-box;cursor:pointer;font-family:Assistant,Arial,sans-serif}
  #ob-bar .ob-b{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:6px 14px;border-radius:12px;background:rgba(52,28,8,.88);color:#f5e8c4;
    border:1px solid #b8892f;font-size:16px;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,.35);opacity:.9}
  #ob-bar .ob-b:hover{opacity:1;background:#5a3414}
  #ob-bar .ob-b.ob-gold{background:#b8892f;color:#fff;border-color:#e6cc85}
  #ob-bar .ob-logo{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:4px 12px 4px 6px;border-radius:12px;background:rgba(52,28,8,.88);color:#e6cc85;
    border:1px solid #b8892f;box-shadow:0 4px 14px rgba(0,0,0,.35);font:900 18px "Frank Ruhl Libre",serif;opacity:.9}
  #ob-bar .ob-logo:hover{opacity:1;background:#5a3414}
  #ob-bar .ob-mark{width:34px;height:34px;border-radius:9px;display:grid;place-items:center;background:#f5e8c4;color:#5a3414;font-size:23px;box-shadow:inset 0 0 0 2px #b8892f}
  @media (max-width:640px){#ob-bar{left:8px;gap:4px;max-width:calc(100vw - 16px)}#ob-bar .ob-t{display:none}#ob-bar .ob-b,#ob-bar .ob-logo{flex:0 1 auto;width:46px;min-width:0;justify-content:center;padding:4px 0}#ob-bar .ob-mark{width:30px}#ob-bar .ob-fold{padding:4px 0}}
  #ob-shade{position:fixed;inset:0;z-index:2147483001;background:rgba(20,10,2,.6);display:none;align-items:center;justify-content:center;padding:16px}
  #ob-shade.on{display:flex}
  #ob-panel{direction:rtl;width:min(620px,100%);max-height:88vh;display:flex;flex-direction:column;background:#fffaf0;color:#2b1a0e;border-radius:16px;
    border:2px solid #b8892f;box-shadow:0 20px 60px rgba(0,0,0,.5);font-family:Assistant,Arial,sans-serif;font-size:17px;line-height:1.5;overflow:hidden}
  #ob-panel .ob-h{display:flex;align-items:center;gap:10px;padding:14px 18px;background:linear-gradient(180deg,#5a3414,#341c08);color:#e6cc85}
  #ob-panel .ob-h b{flex:1;font-size:22px;font-family:"Frank Ruhl Libre",serif}
  #ob-panel .ob-x{font-size:26px;line-height:1;padding:4px 10px;color:#f5e8c4}
  #ob-panel .ob-s{margin:12px 18px 4px;padding:10px 14px;border:1px solid #e2d3b3;border-radius:10px;font:inherit;background:#fff;color:#2b1a0e}
  #ob-panel .ob-list{overflow:auto;padding:4px 18px 18px}
  #ob-panel .ob-m{margin:14px 0 6px;font-weight:700;color:#5a3414;font-size:19px;border-bottom:1px solid #e2d3b3}
  #ob-panel .ob-r{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border:1px solid #e2d3b3;border-radius:10px;margin-top:6px;background:#fff}
  #ob-panel .ob-n{flex:1;min-width:140px;font-weight:700}
  #ob-panel .ob-load{background:#5a3414;color:#f5e8c4;padding:6px 16px;border-radius:9px;font-weight:700;min-height:40px;display:inline-flex;align-items:center}
  #ob-panel .ob-load:hover{background:#341c08}
  #ob-panel .ob-sm{padding:6px 10px;border-radius:9px;border:1px solid #b8892f;color:#5a3414;font-size:15px;min-height:40px;display:inline-flex;align-items:center}
  #ob-panel .ob-sm:hover{background:#f5e8c4}
  #ob-panel .ob-e{padding:26px;text-align:center;color:#6b5641}
  #ob-msg{position:fixed;bottom:70px;left:50%;transform:translateX(-50%);z-index:2147483002;background:#341c08;color:#f5e8c4;border:1px solid #b8892f;
    padding:10px 20px;border-radius:10px;font:600 17px Assistant,Arial,sans-serif;direction:rtl;opacity:0;transition:opacity .25s;pointer-events:none}
  #ob-msg.on{opacity:1}
  #ob-bar.kafuy>:not(.ob-fold){display:none!important}
  #ob-bar .ob-fold{padding:6px 12px}
  #ob-bar .ob-cloud{position:relative}
  #ob-bar .ob-cloud i{position:absolute;top:5px;left:5px;width:9px;height:9px;border-radius:50%;background:#9a8a70}
  #ob-bar .ob-cloud.ok i{background:#4ade80}#ob-bar .ob-cloud.busy i{background:#fbbf24}#ob-bar .ob-cloud.bad i{background:#f87171}
  :is(#ob-cl,#ob-hd) .ob-in{padding:14px 18px 18px;display:grid;gap:12px;overflow:auto}
  :is(#ob-cl,#ob-hd) p{margin:0}
  :is(#ob-cl,#ob-hd) .ob-k{padding:10px 14px;border:1px solid #e2d3b3;border-radius:10px;font:inherit;font-size:18px;background:#fff;color:#2b1a0e;direction:ltr;text-align:center}
  :is(#ob-cl,#ob-hd) .ob-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  :is(#ob-cl,#ob-hd) .ob-st{font-weight:700;min-height:1.2em}:is(#ob-cl,#ob-hd) .ob-st.bad{color:#a8322a}:is(#ob-cl,#ob-hd) .ob-st.ok{color:#1d7a3a}
  :is(#ob-cl,#ob-hd) .ob-small{font-size:15px;color:#6b5641}
  #ob-newer{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483002;background:#341c08;color:#f5e8c4;border:1px solid #b8892f;
    padding:8px 10px 8px 16px;border-radius:12px;font:600 17px Assistant,Arial,sans-serif;direction:rtl;display:flex;gap:10px;align-items:center;box-shadow:0 6px 20px rgba(0,0,0,.4)}
  #ob-newer button{all:unset;cursor:pointer;background:#b8892f;color:#fff;padding:6px 14px;border-radius:9px;font-weight:800}
  #ob-newer button.x{background:none;color:#f5e8c4;padding:4px 8px}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // ---------- כלים ----------
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const idOf = p => (p.file || '').split('/').pop().replace(/\.json$/i, '');
  // סמל האתר בפינת הסרגל, בכל תוכנה ומשחק
  const LOGO = `<a class="ob-logo" href="/" title="אוצר המלמד - לדף הבית"><span class="ob-mark">א</span><span class="ob-t">אוצר המלמד</span></a>`;
  // קיפול כל הכפתורים לכפתור אחד, כדי שלא יסתירו את המשחק (נזכר בכל התוכנות)
  const FOLD_KEY = 'otzar_bar_kafuy';
  function foldable(bar) {
    const b = document.createElement('button'); b.className = 'ob-b ob-fold'; b.dataset.a = 'fold';
    bar.appendChild(b);
    const set = k => {
      bar.classList.toggle('kafuy', k);
      b.innerHTML = k ? '☰<span class="ob-t">כפתורים</span>' : '⇲';
      b.title = k ? 'הצגת כל הכפתורים' : 'קיפול הכפתורים לכפתור אחד, כדי שלא יסתירו את המסך';
      b.setAttribute('aria-expanded', String(!k));
    };
    let k = false; try { k = localStorage.getItem(FOLD_KEY) === '1'; } catch (e) {}
    set(k);
    return () => { k = !bar.classList.contains('kafuy'); set(k); try { localStorage.setItem(FOLD_KEY, k ? '1' : '0'); } catch (e) {} };
  }
  const linkOf = id => location.origin + location.pathname + '?perek=' + encodeURIComponent(id);
  function msg(t) {
    let el = document.getElementById('ob-msg');
    if (!el) { el = document.createElement('div'); el.id = 'ob-msg'; document.body.appendChild(el); }
    el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 3000);
  }
  function copy(url) {
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(() => msg('הקישור הועתק'), () => prompt('העתיקו את הקישור:', url));
    else prompt('העתיקו את הקישור:', url);
  }

  // ---------- שמירה בענן: המשחקים של המלמד נפתחים בכל מחשב (קוד אישי) ----------
  const CLOUD_BTN = `<button class="ob-b ob-cloud" data-a="cloud" title="שמירה בענן: המשחקים שלכם בכל מחשב"><i></i>☁️<span class="ob-t">שמירה בענן</span></button>`;
  const Cloud = (function () {
    let shade = null, state = 'off', err = '';
    const btn = () => document.querySelector('#ob-bar .ob-cloud');
    const tm = t => t ? new Date(t).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) + (new Date(t).toDateString() === new Date().toDateString() ? '' : ', ' + new Date(t).toLocaleDateString('he-IL')) : '';
    function setState(st, m) {
      if (st === 'newer') return newer();
      if (st === 'reload') { msg('☁️ נטענו המשחקים שלכם מהמחשב השני'); return; }
      state = st; err = m || '';
      const b = btn(); if (b) { b.classList.remove('ok', 'busy', 'bad'); if (st !== 'off') b.classList.add(st); b.title = st === 'bad' ? 'שמירה בענן: ' + err : 'שמירה בענן: המשחקים שלכם בכל מחשב'; }
      if (shade && shade.classList.contains('on')) draw();
    }
    let reloadFn = null;
    function newer() {
      if (document.getElementById('ob-newer')) return;
      const n = document.createElement('div'); n.id = 'ob-newer';
      n.innerHTML = `☁️ יש משחקים חדשים מהמחשב השני <button data-r>לרענן ולהציג</button><button class="x" data-x aria-label="סגירה">✕</button>`;
      document.body.appendChild(n);
      n.addEventListener('click', e => {
        if (e.target.closest('[data-x]')) return n.remove();
        if (e.target.closest('[data-r]')) { n.remove(); window.Anan.pullNow().then(() => reloadFn && reloadFn()).catch(er => msg(er.message)); }
      });
    }
    function draw() {
      const A = window.Anan, on = A && A.kod();
      const box = shade.querySelector('.ob-in');
      box.innerHTML = on ? `
        <p>✓ <b>שמירה בענן פועלת במחשב הזה.</b> מה שתכינו נשמר לבד, ונפתח בכל מחשב שמקלידים בו את אותו קוד אישי.</p>
        <p class="ob-st ${state === 'bad' ? 'bad' : 'ok'}">${state === 'busy' ? '⏳ שומר...' : state === 'bad' ? '⚠️ ' + esc(err) : A.last() ? 'נשמר לאחרונה: ' + tm(A.last()) : ''}</p>
        <div class="ob-row"><button class="ob-load" data-c="now">🔄 לשמור ולעדכן עכשיו</button>
          <button class="ob-sm" data-c="off" title="במחשב שאחרים משתמשים בו (למשל מחשב של בית הספר), כדאי לנתק בסוף">ניתוק מהמחשב הזה</button></div>
        <p class="ob-small">נשמרים: היכל המשנה, היכל הגמרא, יוצר המשחקים, חדרי בריחה ומשחק הארמית. במחשב משותף כדאי ללחוץ "ניתוק" בסוף. המשחקים לא נמחקים מהענן.</p>`
        : `
        <p>המשחקים שאתם מכינים נשמרים רק בדפדפן של המחשב הזה. כדי שייפתחו גם במחשב אחר (למשל מה שהכנתם בבית ייפתח בכיתה), בוחרים <b>קוד אישי</b> ומקלידים אותו בכל מחשב.</p>
        <input class="ob-k" type="password" autocomplete="off" placeholder="קוד אישי (8 תווים לפחות)" aria-label="קוד אישי">
        <div class="ob-row"><button class="ob-load" data-c="go">☁️ חיבור</button><label class="ob-small"><input type="checkbox" data-c="show"> להציג את הקוד</label></div>
        <p class="ob-st ${state === 'bad' ? 'bad' : ''}">${state === 'bad' ? '⚠️ ' + esc(err) : ''}</p>
        <p class="ob-small">בפעם הראשונה ממציאים קוד חדש (לא סיסמה של משהו אחר, ולא לגלות לתלמידים). במחשב השני מקלידים את אותו קוד בדיוק. מה שכבר יש במחשב הזה לא נמחק: הוא נוסף לענן.</p>`;
    }
    function open() {
      if (!shade) {
        shade = document.createElement('div'); shade.id = 'ob-cl'; shade.className = 'ob-shade2';
        shade.style.cssText = 'position:fixed;inset:0;z-index:2147483001;background:rgba(20,10,2,.6);display:none;align-items:center;justify-content:center;padding:16px';
        shade.innerHTML = `<div id="ob-panel" role="dialog" aria-label="שמירה בענן" style="max-width:560px"><div class="ob-h"><b>☁️ שמירה בענן</b><button class="ob-x" aria-label="סגור">✕</button></div><div class="ob-in"></div></div>`;
        document.body.appendChild(shade);
        shade.addEventListener('click', async e => {
          if (e.target === shade || e.target.closest('.ob-x')) { shade.style.display = 'none'; shade.classList.remove('on'); return; }
          const b = e.target.closest('[data-c]'); if (!b) return;
          const A = window.Anan; if (!A) return;
          if (b.dataset.c === 'show') { shade.querySelector('.ob-k').type = b.checked ? 'text' : 'password'; return; }
          if (b.dataset.c === 'off') { if (confirm('לנתק את השמירה בענן מהמחשב הזה? המשחקים לא נמחקים: לא מהמחשב ולא מהענן.')) { A.disconnect(); draw(); } return; }
          if (b.dataset.c === 'now') { A.sync().then(r => { if (r && r.pulled && r.pulled.length) setState('newer'); }).catch(() => {}); return; }
          if (b.dataset.c === 'go') {
            const k = shade.querySelector('.ob-k').value;
            b.style.opacity = '.5'; setState('busy');
            try {
              const r = await A.connect(k);
              setState('ok');
              msg(r.fresh ? '✓ נוצר קוד חדש. מעכשיו מה שתכינו נשמר גם בענן.' : '✓ מחובר. המשחקים מהענן נטענו.');
              if (r.pulled.length && reloadFn) setTimeout(reloadFn, 900);
            } catch (er) { setState('bad', er.message); }
          }
        });
        shade.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('ob-k')) shade.querySelector('[data-c="go"]').click(); });
      }
      draw(); shade.style.display = 'flex'; shade.classList.add('on');
      const k = shade.querySelector('.ob-k'); if (k) k.focus();
    }
    function start(openKey, reload, watch) {
      reloadFn = reload;
      const go = () => {
        window.Anan.init({ open: openKey, reload, onState: setState });
        setState(window.Anan.kod() ? 'ok' : 'off');
      };
      // מי שכבר התחיל לעבוד - לא מרעננים לו את הדף לבד
      (watch || []).forEach(w => { try { ['pointerdown', 'keydown'].forEach(ev => w.addEventListener(ev, () => window.Anan && window.Anan.touch(), { once: true, capture: true })); } catch (e) {} });
      if (window.Anan) return go();
      const sc = document.createElement('script'); sc.src = '/assets/js/anan.js'; sc.onload = go; document.head.appendChild(sc);
    }
    return { open, start };
  })();

  // לשימוש מתוך התוכנות (shmira.js): פתיחת חלון השמירה בענן והודעה קצרה
  window.OtzarBar = { cloud: () => Cloud.open(), msg };

  // ---------- הורדה של כלי המלמד לעבודה בלי אינטרנט (assets/js/horada.js) ----------
  const HORADA = IS_TOOL && me && me.dataset.horada || '';
  let hdShade = null;
  function horadaPanel() {
    if (!hdShade) {
      hdShade = document.createElement('div'); hdShade.id = 'ob-hd';
      hdShade.style.cssText = 'position:fixed;inset:0;z-index:2147483001;background:rgba(20,10,2,.6);display:flex;align-items:center;justify-content:center;padding:16px';
      hdShade.innerHTML = `<div id="ob-panel" role="dialog" aria-label="הורדה לעבודה בלי אינטרנט" style="max-width:540px"><div class="ob-h"><b>⬇️ הורדה לעבודה בלי אינטרנט</b><button class="ob-x" aria-label="סגור">✕</button></div>
        <div class="ob-in"><p>קובץ אחד שפותחים מהמחשב או מדיסק און קי, גם בלי אינטרנט. רשימות התלמידים נשמרות על הדיסק ועוברות איתו לכל מחשב, ויש בו כפתור "עדכון מהאתר".</p>
        <div class="ob-row"><button class="ob-load" data-h="one">⬇️ להוריד את ${esc((me && me.dataset.title) || 'הכלי הזה')}</button><button class="ob-sm" data-h="all">⬇️ כל כלי המלמד בקובץ אחד</button></div>
        <label class="ob-small"><input type="checkbox" data-h="data" checked> לצרף את רשימות התלמידים והנתונים שכבר שמורים בדפדפן הזה</label>
        <p class="ob-st" aria-live="polite"></p>
        <p class="ob-small"><a href="/kelim/horada/" style="text-decoration:underline;color:#5a3414">❔ איך מעבירים לדיסק און קי</a></p></div></div>`;
      document.body.appendChild(hdShade);
      const stEl = hdShade.querySelector('.ob-st');
      let busy = false;
      hdShade.addEventListener('click', e => {
        if (e.target === hdShade || e.target.closest('.ob-x')) { hdShade.style.display = 'none'; return; }
        const b = e.target.closest('button[data-h]'); if (!b || busy) return;
        busy = true; stEl.className = 'ob-st'; stEl.textContent = 'מכין את הקובץ...';
        const go = () => window.Horada.download(b.dataset.h === 'all' ? 'all' : [HORADA], { title: me.dataset.title, withData: hdShade.querySelector('[data-h="data"]').checked, progress: t => { stEl.textContent = t; } })
          .then(r => { stEl.className = 'ob-st ok'; stEl.textContent = '✓ ירד הקובץ "' + r.name + '". מעבירים אותו לתיקייה בדיסק און קי ופותחים בלחיצה כפולה.'; })
          .catch(er => { stEl.className = 'ob-st bad'; stEl.textContent = '⚠️ ' + er.message; })
          .then(() => { busy = false; });
        if (window.Horada) go();
        else { const sc = document.createElement('script'); sc.src = '/assets/js/horada.js'; sc.onload = go; sc.onerror = () => { busy = false; stEl.className = 'ob-st bad'; stEl.textContent = '⚠️ לא הצלחתי לטעון. בדקו את האינטרנט.'; }; document.head.appendChild(sc); }
      });
    }
    hdShade.style.display = 'flex';
  }

  // ---------- כלי כללי (תוכנה בתוך מסגרת): רק מסך מלא, שיתוף וחזרה ----------
  if (IS_TOOL) {
    const bar = document.createElement('div'); bar.id = 'ob-bar';
    const frame = document.getElementById('tool');
    const fileKey = (frame && frame.getAttribute('src') || '').split('?')[0].split('/').pop();
    const CLOUD_FILES = ['aramit.html', 'mischakim.html', 'bricha-yotzer.html', 'kita-shelanu.html'];
    bar.innerHTML = `<button class="ob-b ob-gold" data-a="argaz" title="כלים למלמד: גלגל, שעון, נקודות ועוד">🧰<span class="ob-t">כלים</span></button>
      ${CLOUD_FILES.includes(fileKey) ? CLOUD_BTN : ''}
      ${HD_BTN}
      <button class="ob-b" data-a="fs" title="מסך מלא">⛶<span class="ob-t ob-fs">מסך מלא</span></button>
      ${HORADA ? '<button class="ob-b" data-a="horada" title="הורדה למחשב או לדיסק און קי, לעבודה בלי אינטרנט">⬇️<span class="ob-t">הורדה</span></button>' : ''}
      <button class="ob-b" data-a="wa" title="שיתוף בווטסאפ">💬<span class="ob-t">שיתוף</span></button>
      <a class="ob-b" href="${BACK}" title="חזרה לרשימת התוכנות">🏠<span class="ob-t">לכל התוכנות</span></a>
      ${LOGO}`;
    document.body.appendChild(bar);
    const fold = foldable(bar);
    bar.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'fold') return fold();
      if (b.dataset.a === 'argaz') { if (window.Argaz) window.Argaz.toggle(); return; }
      if (b.dataset.a === 'cloud') { Cloud.open(); return; }
      if (b.dataset.a === 'hadracha') { tour(); return; }
      if (b.dataset.a === 'horada') { horadaPanel(); return; }
      if (b.dataset.a === 'wa') window.open('https://wa.me/?text=' + encodeURIComponent(((me && me.dataset.title) || document.title) + '\n' + location.href), '_blank', 'noopener');
      else toggleFs();
    });
    const fsLabel = () => { const s = bar.querySelector('.ob-fs'); if (s) s.textContent = fsEl() ? 'יציאה ממסך מלא' : 'מסך מלא'; };
    document.addEventListener('fullscreenchange', fsLabel); document.addEventListener('webkitfullscreenchange', fsLabel);
    // הדרכה: פעם ראשונה בכל תוכנה נפתחת לבד (לא בתוך משימה של תלמיד)
    if (frame) {
      const id = { 'bricha.html': 'bricha', 'bricha-yotzer.html': 'bricha-yotzer', 'mischakim.html': 'mischakim' }[fileKey] || fileKey.replace(/\.html$/, '');
      const hdAuto = () => loadTours(id, () => window.Hadracha.auto(id, 1500));
      if (frame.contentDocument && frame.contentDocument.readyState === 'complete') hdAuto(); else frame.addEventListener('load', hdAuto, { once: true });
    }
    // שמירה בענן רק בתוכנות שבהן המלמד מכין משחקים משלו
    if (frame && CLOUD_FILES.includes(fileKey)) {
      const startCloud = () => {
        let w = null; try { w = frame.contentWindow; } catch (e) {}
        Cloud.start(window.Anan ? window.Anan.keyOfFile(fileKey) : { 'aramit.html': 'aramit_custom_games', 'mischakim.html': 'otzar_mischakim_v1', 'bricha-yotzer.html': 'otzar_bricha_v1', 'kita-shelanu.html': 'otzar_kita_shelanu_v2' }[fileKey],
          () => { try { frame.contentWindow.location.reload(); } catch (e) { location.reload(); } }, w ? [w] : []);
      };
      if (frame.contentDocument && frame.contentDocument.readyState === 'complete') startCloud(); else frame.addEventListener('load', startCloud, { once: true });
    }
    return;
  }

  // ---------- חיבור לתוכנה: הוספת פרק לספרייה של התוכנה ומעבר אליו ----------
  const app = {
    has(id) {
      return KIND === 'mishna' ? !!lib[id] : !!sugyaLibrary[id];
    },
    add(id, data, title) {
      const meta = { name: title, created: new Date().toISOString(), fromSite: true };
      if (KIND === 'mishna') {
        const d = makeSafe(data); d.meta = meta; lib[id] = d; saveLib(lib); switchTo(id);
      } else {
        try { persistActiveSugya(); } catch (e) {}
        const d = makeSafeSugya(data); d.meta = meta; sugyaLibrary[id] = d; saveLibraryRaw(sugyaLibrary); switchActiveSugya(id);
      }
    },
    open(id) {
      if (KIND === 'mishna') switchTo(id); else switchActiveSugya(id);
    }
  };

  let list = null;
  function getList() {
    if (list) return Promise.resolve(list);
    return fetch('/perakim/' + KIND + '.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); })
      .then(d => (list = Array.isArray(d) ? d : []));
  }
  function loadPerek(p, fresh) {
    const id = 'site_' + idOf(p);
    if (!fresh && app.has(id)) { app.open(id); setUrl(id); return Promise.resolve(); }
    return fetch(p.file, { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); })
      .then(data => { app.add(id, data, p.masechet ? p.masechet + ' ' + p.title : p.title); setUrl(id); })
      .catch(() => msg('לא הצלחתי לטעון את הפרק. בדקו את החיבור לאינטרנט.'));
  }
  function setUrl(id) { try { history.replaceState(null, '', '?perek=' + encodeURIComponent(id.replace(/^site_/, ''))); } catch (e) {} }

  // ---------- חלון "פרקים מוכנים" ----------
  const shade = document.createElement('div'); shade.id = 'ob-shade';
  shade.innerHTML = `<div id="ob-panel" role="dialog" aria-label="${UNIT} ${READY}">
    <div class="ob-h"><b>📚 ${UNIT} ${READY}</b><button class="ob-x" aria-label="סגור">✕</button></div>
    <input class="ob-s" type="search" placeholder="חיפוש מסכת או פרק...">
    <div class="ob-list"><div class="ob-e">טוען...</div></div></div>`;
  document.body.appendChild(shade);
  const box = shade.querySelector('.ob-list'), search = shade.querySelector('.ob-s');

  function render() {
    const q = search.value.trim();
    const items = (list || []).filter(p => !q || ((p.masechet || '') + ' ' + p.title).includes(q));
    if (!items.length) { box.innerHTML = `<div class="ob-e">${q ? 'לא נמצאו ' + UNIT + ' מתאימים.' : 'עדיין אין כאן ' + UNIT + '.'}</div>`; return; }
    const groups = {};
    items.forEach(p => { const m = p.masechet || 'כללי'; (groups[m] = groups[m] || []).push(p); });
    box.innerHTML = Object.keys(groups).map(m => `<div class="ob-m">מסכת ${esc(m)}</div>` + groups[m].map(p => {
      const i = list.indexOf(p);
      const inLib = app.has('site_' + idOf(p));
      return `<div class="ob-r"><span class="ob-n">${esc(p.title)}</span>
        <button class="ob-load" data-i="${i}">${inLib ? 'פתח' : 'טען'}</button>
        ${inLib ? `<button class="ob-sm" data-fresh="${i}" title="טוען שוב מהאתר. שינויים שעשיתם בפרק הזה יוחלפו">טען מחדש מהאתר</button>` : ''}
        <button class="ob-sm" data-copy="${i}">🔗 קישור</button>
        <button class="ob-sm" data-wa="${i}">ווטסאפ</button></div>`;
    }).join('')).join('');
  }
  function openPanel() {
    shade.classList.add('on'); search.value = '';
    getList().then(render).catch(() => { box.innerHTML = '<div class="ob-e">לא הצלחתי לטעון את הרשימה. בדקו את החיבור לאינטרנט.</div>'; });
  }
  const close = () => shade.classList.remove('on');
  shade.addEventListener('click', e => {
    if (e.target === shade || e.target.closest('.ob-x')) return close();
    const b = e.target.closest('button'); if (!b) return;
    const p = list && list[+(b.dataset.i ?? b.dataset.fresh ?? b.dataset.copy ?? b.dataset.wa)]; if (!p) return;
    const id = idOf(p);
    if (b.dataset.i != null) { close(); loadPerek(p, false); }
    else if (b.dataset.fresh != null) {
      if (confirm('לטעון את הפרק מחדש מהאתר? שינויים שעשיתם בו יוחלפו.')) { close(); loadPerek(p, true); }
    }
    else if (b.dataset.copy != null) copy(linkOf(id));
    else if (b.dataset.wa != null) window.open('https://wa.me/?text=' + encodeURIComponent(NAME + ' - מסכת ' + (p.masechet || '') + ' ' + p.title + '\n' + linkOf(id)), '_blank', 'noopener');
  });
  search.addEventListener('input', render);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  // ---------- מסך מלא ----------
  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function toggleFs() {
    const d = document.documentElement;
    if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else { const f = d.requestFullscreen || d.webkitRequestFullscreen; if (f) f.call(d); else msg('הדפדפן הזה לא תומך במסך מלא. נסו F11.'); }
  }

  // ---------- הסרגל ----------
  const bar = document.createElement('div'); bar.id = 'ob-bar';
  bar.innerHTML = `<button class="ob-b ob-gold" data-a="perakim" title="${UNIT} ${READY}">📚<span class="ob-t">${UNIT} ${READY}</span></button>
    <button class="ob-b" data-a="argaz" title="כלים למלמד: גלגל, שעון, נקודות ועוד">🧰<span class="ob-t">כלים</span></button>
    ${CLOUD_BTN}
    ${HD_BTN}
    <button class="ob-b" data-a="fs" title="מסך מלא">⛶<span class="ob-t ob-fs">מסך מלא</span></button>
    <a class="ob-b" href="/" title="חזרה לאתר">🏠<span class="ob-t">לאתר</span></a>
    ${LOGO}`;
  document.body.appendChild(bar);
  const fold = foldable(bar);
  bar.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'fold') return fold();
    if (b.dataset.a === 'argaz') { if (window.Argaz) window.Argaz.toggle(); return; }
    if (b.dataset.a === 'cloud') return Cloud.open();
    if (b.dataset.a === 'hadracha') return tour();
    if (b.dataset.a === 'perakim') openPanel(); else toggleFs();
  });
  Cloud.start(KIND === 'mishna' ? 'mishna_library' : 'sugya_library', () => location.reload(), [window]);
  loadTours(KIND, () => window.Hadracha.auto(KIND, 1500));
  const fsLabel = () => { const t = bar.querySelector('.ob-fs'); if (t) t.textContent = fsEl() ? 'יציאה ממסך מלא' : 'מסך מלא'; };
  document.addEventListener('fullscreenchange', fsLabel); document.addEventListener('webkitfullscreenchange', fsLabel);

  // ---------- מצב יחיד, משימה, מצב כיתה ושליחה למנהל (במסך הפתיחה של ההיכל) ----------
  const TASK = /[?&]task=1(&|$)/.test(location.search);
  const cur = () => {
    if (KIND === 'mishna') return { id: activeId, data: lib[activeId], title: (D && D.general && D.general.mainTitle) || (lib[activeId] && lib[activeId].meta && lib[activeId].meta.name) || 'פרק' };
    try { persistActiveSugya(); } catch (e) {}
    return { id: activeSugyaId, data: sugyaLibrary[activeSugyaId], title: (gameData && gameData.general && gameData.general.mainTitle) || 'סוגיא' };
  };
  // פרק משלי בתוך הקישור (דחוס), כדי שייפתח אצל התלמיד
  async function pack(d) {
    const bytes = new TextEncoder().encode(JSON.stringify(d));
    let out = bytes;
    if (window.CompressionStream) { try { out = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { out = bytes; } }
    let x = ''; for (let i = 0; i < out.length; i += 0x8000) x += String.fromCharCode.apply(null, out.subarray(i, i + 0x8000));
    return btoa(x).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  async function unpack(h) {
    const b = h.replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(b + '==='.slice((b.length + 3) % 4)), c => c.charCodeAt(0));
    if (bytes[0] === 123) return JSON.parse(new TextDecoder().decode(bytes));
    return JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
  }
  async function chapterLink(task) {
    const c = cur(); if (!c.data) return '';
    const base = '/' + KIND + '/';
    if (/^site_/.test(c.id)) return base + '?perek=' + encodeURIComponent(c.id.slice(5)) + (task ? '&task=1' : '');
    const d = Object.assign({}, c.data); delete d.meta;
    const z = await pack({ t: c.title, d });
    return z.length <= 7000 ? base + '?d=' + z + (task ? '&task=1' : '') : '';
  }
  async function sendTask() {
    const step = await chapterLink(true);
    if (!step) return msg('הפרק גדול מדי בשביל משימה. שלחו אותו למנהל, וכשיעלה לאתר אפשר יהיה לשלוח אותו כמשימה.');
    const url = '/talmid/more/?step=' + encodeURIComponent(step) + '&shem=' + encodeURIComponent(NAME + ': ' + cur().title);
    const w = window.open(url, '_blank');
    if (!w) location.href = url; else msg('נפתח דף "כניסת מורה" עם משימה חדשה. בוחרים כיתה ושולחים.');
  }
  function loadScript(name, src) {
    return window[name] ? Promise.resolve() : new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
  }
  async function sendAdmin() {
    try { await loadScript('Shmira', '/assets/js/shmira.js'); } catch (e) { return msg('לא הצלחתי לפתוח את השליחה. בדקו את החיבור לאינטרנט.'); }
    const c = cur(), l = await chapterLink(false);
    window.Shmira.send({ sug: KIND === 'gemara' ? 'סוגיא בהיכל הגמרא' : 'פרק בהיכל המשנה', title: c.title, data: c.data, link: l ? location.origin + l : '' });
  }
  const openMiOneh = () => { if (window.Argaz) window.Argaz.open('/kelim/files/mi-oneh.html', 'side'); };
  // מצב יחיד: קבוצה אחת. מצב כיתה: "מי עונה?" נפתח בסרגל הצד (פעם אחת בכל כניסה)
  if (typeof window.initGame === 'function') {
    const orig = window.initGame;
    window.initGame = function (n) {
      orig(n === 1 ? 2 : n);
      if (n === 1) {
        if (KIND === 'mishna') { G.teams = [{ name: 'הניקוד שלי', score: 0 }]; G.cur = 0; updateScoreboard(); }
        else { gameState.teams = [{ name: 'הניקוד שלי', score: 0 }]; gameState.currentTeamIndex = 0; updateScoreboard(); }
        return;
      }
      let done = false; try { done = !!sessionStorage.getItem('otzar_mi_oneh_auto'); } catch (e) {}
      if (!done && !TASK && innerWidth >= 1000) { try { sessionStorage.setItem('otzar_mi_oneh_auto', '1'); } catch (e) {} openMiOneh(); msg('🙋 "מי עונה?" נפתח בצד: בוחרים תלמיד ונותנים נקודה על תשובה נכונה'); }
    };
  }
  (function homeBox() {
    const home = document.getElementById('screen-home'); if (!home) return;
    const row = home.querySelector('.row-btns') || home.querySelector('.flex.flex-col.sm\\:flex-row');
    if (row) {
      const one = document.createElement('button');
      one.type = 'button'; one.className = row.querySelector('button').className; one.id = 'ob-yachid';
      one.innerHTML = '👤 לבד (תלמיד אחד)'; one.title = 'משחק של תלמיד אחד, בלי קבוצות. מתאים גם למשימה בבית';
      one.onclick = () => window.initGame(1);
      row.insertBefore(one, row.firstChild);
    }
    if (TASK) return;   // אצל תלמיד במשימה: רק המשחק
    const box = document.createElement('div'); box.id = 'ob-home';
    box.innerHTML = `<style>
      #ob-home{margin:18px auto 0;max-width:640px;display:grid;gap:10px;direction:rtl;font-family:Assistant,Arial,sans-serif}
      #ob-home .t{font-weight:700;opacity:.9;font-size:16px}
      #ob-home .r{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
      #ob-home button{all:unset;cursor:pointer;box-sizing:border-box;padding:8px 14px;border-radius:10px;border:1px solid rgba(230,204,133,.7);background:rgba(0,0,0,.25);color:inherit;font-weight:700;font-size:16px}
      #ob-home button:hover{background:rgba(230,204,133,.25)}
      #ob-home button:focus-visible{outline:3px solid #f0a92e}</style>
      <div class="t">במצב כיתה:</div>
      <div class="r"><button data-h="mi" title="בוחרים איזה תלמיד עונה, ונותנים לו נקודה על תשובה נכונה">🙋 מי עונה? (בסרגל הצד)</button></div>
      <div class="t">הפרק הזה:</div>
      <div class="r"><button data-h="task" title="התלמידים פותרים את הפרק בבית, באזור התלמיד">📝 משימה לתלמידים</button>
        <button data-h="send" title="הפרק מגיע למנהל האתר, ואם מתאים - עולה לאתר">📨 שליחה למנהל</button></div>`;
    (row ? row.parentNode : home.firstElementChild).appendChild(box);
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-h]'); if (!b) return;
      if (b.dataset.h === 'mi') openMiOneh();
      if (b.dataset.h === 'task') sendTask();
      if (b.dataset.h === 'send') sendAdmin();
    });
  })();

  // ---------- פרק בתוך הקישור: ?d=... (משימה או שליחה של פרק שהמלמד הכין) ----------
  const inLink = new URLSearchParams(location.search).get('d');
  if (inLink && /^[\w\-]+$/.test(inLink)) {
    unpack(inLink).then(o => {
      if (!o || !o.d) throw 0;
      let h = 0; for (let i = 0; i < inLink.length; i++) h = (h * 31 + inLink.charCodeAt(i)) >>> 0;
      const id = 'link_' + h.toString(36);
      if (app.has(id)) app.open(id); else app.add(id, o.d, o.t || 'פרק מקישור');
    }).catch(() => msg('לא הצלחתי לפתוח את הפרק שבקישור.'));
  }

  // ---------- קישור קבוע: ?perek=שם-הקובץ ----------
  const want = new URLSearchParams(location.search).get('perek');
  if (want) {
    getList().then(l => {
      const p = l.find(x => idOf(x) === want);
      if (!p) return msg('הפרק בקישור לא נמצא באתר.');
      const id = 'site_' + want;
      const active = KIND === 'mishna' ? activeId : activeSugyaId;
      if (active !== id) loadPerek(p, false);
    }).catch(() => msg('לא הצלחתי לטעון את הפרק מהקישור.'));
  }
})();
