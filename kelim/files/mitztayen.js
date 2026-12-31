// לוח הנקודות ולוח התורנים - החלקים המשותפים:
//   מיומנויות (על מה מקבלים נקודה), תמונות שהמורה מעלה (סמל לתלמיד, רקע לכיתה),
//   המסך הגדול כשתלמיד מקבל נקודה, ו"מצטייני השבוע" עם ייצוא לאקסל ולדף הקשר.
// צריך לפניו: klei.js, ivri.js, excel.js
//
// לדף הקשר (ולכל כלי אחר): MZ.data(שם הרשימה, מתאריך, עד תאריך) מחזיר את המצטיינים, הטבלה והתורנים.
window.MZ = (function () {
  'use strict';
  const { esc, store, lists } = K, I = window.IVRI;
  const LK = 'otzar_nekudot_look_v1', TK = 'otzar_tmunot_v1', DK = 'otzar_toranim_v1';

  /* ---------- הגדרות ומראה (נשמר בענן, כל דבר בנפרד) ---------- */
  const look = {
    get(k, d) { const v = store.get(LK, {})[k]; return v == null ? d : v; },
    set(k, v) { const L = store.get(LK, {}); L[k] = v; store.set(LK, L); }
  };
  const DEF = { skills: false, big: true, luach: false, confetti: true, sec: 4 };   // luach = המסך הגדול גם מהלוח הדיגיטלי
  const opts = () => Object.assign({}, DEF, look.get('opts', {}));
  const setOpt = (k, v) => {
    look.set('opts', Object.assign(opts(), { [k]: v }));
    if (k === 'skills' && v) look.set('skills', allSkills());   // כדי שגם "מי עונה?" ואזור התלמיד יכירו את השמות
  };

  /* ---------- מיומנויות ---------- */
  const SKILLS = [['tefila', '📖', 'תפילה'], ['limud', '📚', 'לימוד'], ['hakshava', '🎯', 'הקשבה'], ['ahava', '❤️', 'אהבת ישראל'], ['ezra', '🤝', 'עזרה לחבר'], ['seder', '🧹', 'סדר וניקיון'], ['zman', '⏰', 'הגעה בזמן']]
    .map(([id, ic, name]) => ({ id, ic, name }));
  const FIXED = { _: { id: '_', ic: '⭐', name: 'נקודה כללית' }, '@oneh': { id: '@oneh', ic: '🙋', name: 'תשובות בשיעור' }, '@toranut': { id: '@toranut', ic: '🧹', name: 'תורנות' } };
  const allSkills = () => look.get('skills', SKILLS);          // כולל כאלה שנמחקו (off), כדי שהשם יישאר בנתונים ישנים
  const skills = () => allSkills().filter(s => !s.off);
  const skillOf = m => FIXED[m] || allSkills().find(s => s.id === m) || { id: m, ic: '⭐', name: 'מיומנות שנמחקה' };

  // כמה נקודות שווה מיומנות (המורה קובע בהגדרות, s.pt). נקודה כללית, "מי עונה?" ותורנות = תמיד 1
  const worth = m => { const s = FIXED[m] || !m ? null : allSkills().find(x => x.id === m); return Math.max(1, Math.min(50, Math.round(+(s && s.pt)) || 1)); };
  const nPts = n => n === 1 ? 'נקודה אחת' : n + ' נקודות';

  /* ---------- תמונות ---------- */
  const img = {
    all() { return store.get(TK, {}); },
    of(name, kind, list) { return img.all()[(kind || 'p') + ':' + (list || lists.name) + ':' + name] || ''; },
    bg(list) { return img.all()['bg:' + (list || lists.name)] || ''; },
    put(id, url) {
      const T = img.all(); if (url) T[id] = url; else delete T[id];
      try { localStorage.setItem(TK, JSON.stringify(T)); return true; }
      catch (e) { K.toast('אין מספיק מקום בדפדפן לעוד תמונה. אפשר להסיר תמונות ישנות.'); return false; }
    }
  };
  const RULE = '<p class="mz-rule">⚠️ מעלים רק תמונה שעומדת בכללי נטפרי ומתאימה לכיתה: עדיף סמל, חפץ, נוף או בעל חיים, ולא צילום של אנשים. התמונה נשמרת רק אצלכם (בדפדפן, ובענן שלכם אם הוא מחובר), ולא מתפרסמת באתר.</p>';
  // בחירת קובץ מהמחשב → תמונה מוקטנת. sq = ריבוע (סמל לתלמיד), אחרת רקע
  function pickFile() {
    return new Promise(res => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
      i.onchange = () => res(i.files[0] || null); i.click();
    });
  }
  async function shrink(file, sq) {
    let b;
    try { b = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) { throw new Error('לא הצלחתי לפתוח את הקובץ. בוחרים תמונה מסוג JPG או PNG.'); }
    const c = document.createElement('canvas'), x = c.getContext('2d');
    let sx = 0, sy = 0, sw = b.width, sh = b.height;
    if (sq) { const s = Math.min(sw, sh); sx = (sw - s) / 2; sy = (sh - s) / 2; sw = sh = s; c.width = c.height = Math.min(200, s); }
    else { const k = Math.min(1, 1600 / Math.max(sw, sh)); c.width = Math.round(sw * k); c.height = Math.round(sh * k); }
    x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(b, sx, sy, sw, sh, 0, 0, c.width, c.height); b.close();
    let url = '';
    for (let q = .84; q > .3; q -= .12) {
      url = c.toDataURL('image/webp', q);
      if (!/^data:image\/webp/.test(url)) url = c.toDataURL('image/jpeg', q);   // דפדפן שלא כותב webp
      if (url.length < (sq ? 20000 : 380000)) break;
    }
    return url;
  }
  async function upload(id, sq) {
    const f = await pickFile(); if (!f) return false;
    try { return img.put(id, await shrink(f, sq)); } catch (e) { K.toast(e.message); return false; }
  }

  /* ---------- המסך הגדול ---------- */
  const BIG = `.mzb{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;direction:rtl;cursor:pointer;overflow:hidden;
      background:radial-gradient(circle at 50% 42%,#7a4a1c 0,#3d210b 48%,#1c0e03 100%);font-family:Assistant,Arial,sans-serif;animation:mzin .25s}
    .mzb::before{content:"";position:absolute;inset:-60%;background:repeating-conic-gradient(rgba(240,205,120,.13) 0 9deg,transparent 9deg 18deg);animation:mzspin 50s linear infinite}
    .mzb canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
    .mzb .bx{position:relative;text-align:center;padding:4vmin 6vmin;max-width:94vw;animation:mzpop .55s cubic-bezier(.2,1.5,.4,1)}
    .mzb .t{font:900 min(7vmin,64px)/1.1 "Frank Ruhl Libre",serif;color:#f0cd78;margin-bottom:2.5vmin}
    .mzb .ps{display:flex;gap:5vmin;justify-content:center;align-items:flex-start;flex-wrap:wrap}
    .mzb .ps.st{flex-direction:column;align-items:center;gap:1.5vmin}
    .mzb .pi{width:min(26vmin,240px);height:min(26vmin,240px);border-radius:50%;border:.9vmin solid #f0cd78;background:#fffaf0;margin:0 auto 1.6vmin;display:flex;align-items:center;justify-content:center;font-size:min(15vmin,140px);line-height:1;overflow:hidden;box-shadow:0 0 0 .8vmin rgba(240,205,120,.25),0 2vmin 5vmin rgba(0,0,0,.5)}
    .mzb .pi img{width:100%;height:100%;object-fit:cover}
    .mzb .n{font:900 calc(var(--fs)*var(--k,1))/1.1 "Frank Ruhl Libre",serif;color:#fff;text-shadow:0 .5vmin 2vmin rgba(0,0,0,.6);white-space:nowrap}
    .mzb .g{font-weight:800;font-size:min(6vmin,56px);color:#fbeecb;margin-top:2vmin}
    .mzb .mzw{display:inline-block;margin-top:2.4vmin;padding:1.2vmin 5vmin;border-radius:99px;background:linear-gradient(180deg,#f7e0a0,#d9ab48);color:#341c08;font-weight:800;font-size:min(7vmin,66px);line-height:1.25;box-shadow:0 1vmin 3vmin rgba(0,0,0,.4)}
    @keyframes mzin{from{opacity:0}}@keyframes mzpop{from{transform:scale(.5);opacity:0}}@keyframes mzspin{to{transform:rotate(360deg)}}
    @media (prefers-reduced-motion:reduce){.mzb,.mzb::before,.mzb .bx{animation:none}}`;
  // המסך נפתח על כל החלון, גם כשהכלי עצמו פתוח בחלון קטן בצד
  function topDoc() {
    let w = window;
    try { while (w.parent !== w && w.parent.document && w.parent.document.body) w = w.parent; } catch (e) { /* האתר שמסביב לא שלנו */ }
    const fs = w.document.fullscreenElement;
    if (fs && fs.tagName === 'IFRAME') return { doc: document, host: document.fullscreenElement || document.body };
    return { doc: w.document, host: fs || w.document.body };
  }
  let closeBig = null;
  // o.who = [{ name, img, ic }], o.group = קבוצה, o.what = על מה, o.ic = סמל של "על מה", o.verb = "קיבלו נקודה", o.n = כמה נקודות, o.luach = מהלוח הדיגיטלי
  // o.title ו-o.line = כותרת ושורה אחרות (mivtzaim.js: "ניצל 10 נקודות וקיבל")
  function big(o) {
    K.snd.praise();
    const op = opts(); if (!(o.luach ? op.luach : op.big)) return;
    if (closeBig) closeBig();
    const { doc, host } = topDoc(), el = doc.createElement('div'), many = o.who.length > 1, pics = o.who.some(p => p.img || p.ic);
    const longest = Math.max(...o.who.map(p => p.name.length));
    el.className = 'mzb'; el.setAttribute('role', 'status');
    el.style.setProperty('--fs', `min(${Math.min(17, (many && pics ? 90 / o.who.length : 130) / Math.max(4, longest) * 1.5).toFixed(1)}vw,${many ? (pics ? 12 : 46 / o.who.length) : 19}vmin)`);
    el.innerHTML = `<style>${BIG}</style><div class="bx"><div class="t">${esc(o.title || 'כל הכבוד!')}</div>
      <div class="ps${pics ? '' : ' st'}">${o.who.map(p => `<div>${p.img || p.ic ? `<div class="pi">${p.img ? `<img src="${esc(p.img)}" alt="">` : esc(p.ic)}</div>` : ''}<div class="n">${esc(p.name)}</div></div>`).join('')}</div>
      <div class="g">${esc(o.line || (o.verb || (o.group ? 'קיבלה נקודה' : many ? 'קיבלו נקודה' : 'קיבל נקודה')).replace('נקודה', o.n > 1 ? o.n + ' נקודות' : 'נקודה') + (o.what ? ' על' : '!'))}</div>
      ${o.what ? `<div class="mzw">${o.ic ? esc(o.ic) + ' ' : ''}${esc(o.what)}</div>` : ''}</div>`;
    host.appendChild(el);
    // שם ארוך או כמה שמות: מקטינים עד שהכל נכנס במסך
    const bx = el.querySelector('.bx'), ns = [...el.querySelectorAll('.n')];
    const wide = () => pics && el.clientWidth > 700 ? ns.reduce((a, n) => a + n.offsetWidth, 0) + (ns.length - 1) * 30 : Math.max(...ns.map(n => n.offsetWidth));
    for (let k = 1; k > .2 && (bx.offsetHeight > el.clientHeight * .96 || wide() > el.clientWidth * .86); k -= .05) el.style.setProperty('--k', k.toFixed(2));
    const key = e => { if (['Escape', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); close(); } };
    const docs = doc === document ? [doc] : [doc, document];
    const close = () => { clearTimeout(t); el.remove(); docs.forEach(d => d.removeEventListener('keydown', key, true)); closeBig = null; };
    const t = setTimeout(close, op.sec * 1000);
    el.onclick = close; closeBig = close;
    docs.forEach(d => d.addEventListener('keydown', key, true));
    if (op.confetti && !matchMedia('(prefers-reduced-motion:reduce)').matches) rain(el, doc);
  }
  function rain(el, doc) {
    const c = doc.createElement('canvas'), W = c.width = el.clientWidth, H = c.height = el.clientHeight, x = c.getContext('2d');
    el.appendChild(c);
    const COL = ['#f0cd78', '#e74c3c', '#3498db', '#2ecc71', '#9b59b6', '#ffffff', '#e67e22'], z = Math.max(8, Math.min(W, H) / 60);
    const P = Array.from({ length: 170 }, (_, i) => {   // חצי מכל צד, למעלה ולאמצע
      const s = i % 2 ? 1 : -1;
      return { x: s < 0 ? W + z : -z, y: H * (.55 + Math.random() * .3), vx: s * (W * (.25 + Math.random() * .75)), vy: -H * (.7 + Math.random() * .8), r: Math.random() * 6.3, vr: (Math.random() - .5) * 12, w: z * (.6 + Math.random() * .8), c: COL[i % COL.length], d: Math.random() * .35 };
    });
    const t0 = performance.now(); let prev = t0;
    const step = now => {
      if (!c.isConnected) return;
      const dt = Math.min(.05, (now - prev) / 1000); prev = now;
      x.clearRect(0, 0, W, H);
      P.forEach(p => {
        if ((now - t0) / 1000 < p.d) return;
        p.vy += H * 1.1 * dt; p.vx *= 1 - .9 * dt; p.vy = Math.min(p.vy, H * .45); p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.cos(p.r * 1.7)); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.w / 3, p.w, p.w * .66); x.restore();
      });
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- "על מה הנקודה?" ---------- */
  function chooseSkill(name, pic) {
    return new Promise(res => {
      const w = week(0), mine = sums(lists.name, w[0], w[1])[name] || {};
      const cell = s => `<button class="mz-sk" data-m="${esc(s.id)}"><span class="i">${esc(s.ic)}</span><b>${esc(s.name)}</b>${worth(s.id) > 1 ? `<em>${nPts(worth(s.id))}</em>` : ''}${mine[s.id] > 0 ? `<small>השבוע: ${mine[s.id]}</small>` : ''}</button>`;
      const d = K.dialog(`<h3>${pic || ''}${esc(name)} - על מה הנקודה?</h3><div class="mz-sks">${skills().map(cell).join('')}${cell(FIXED._)}</div>
        <div class="row" style="margin-top:12px"><button class="btn ghost" data-no>ביטול</button></div>`);
      d.el.classList.add('mz-mid');
      let done = false; const end = v => { if (done) return; done = true; d.close(); res(v); };
      d.el.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) end(b.dataset.m); else if (e.target.closest('[data-no]')) end(null); });
      setTimeout(() => { const b = d.el.querySelector('[data-m]'); if (b) b.focus(); }, 30);
    });
  }
  // לאיזו נקודה: שואלים רק אם המורה הפעיל מיומנויות. fixed = מיומנות שנבחרה מראש לכמה תלמידים ברצף.
  // מחזיר { m, label, ic, n } (n = כמה נקודות) בשביל K.points.add, או null אם ביטלו
  async function forPoint(name, fixed) {
    const pic = img.of(name), m = fixed || (opts().skills ? await chooseSkill(name, pic ? `<img class="mz-pic" src="${pic}" alt="">` : '') : '_');
    if (!m) return null;
    const s = skillOf(m); return m === '_' ? { m, label: '', ic: '', n: 1 } : { m, label: s.name, ic: s.ic, n: worth(m) };
  }
  // "על מה הנקודות?" בלוח הדיגיטלי: לשאול בכל לחיצה, או מיומנות אחת לכל מי שלוחצים עליו. done(מיומנות קבועה או '')
  function chooseMode(cur, done) {
    const ask = !cur && opts().skills, on = x => x ? ' on' : '';
    const d = K.dialog(`<h3>🎯 על מה הנקודות?</h3>
      <button class="mz-sk mz-ask${on(ask)}" data-ask><b>❓ לשאול בכל לחיצה</b><small>לוחצים על ילד, ובוחרים על מה הוא מקבל</small></button>
      <p class="small" style="margin:12px 0 6px">או בוחרים עכשיו, וכל ילד שלוחצים עליו מקבל נקודה על זה, עד שמחליפים:</p>
      <div class="mz-sks">${skills().concat(FIXED._).map(s => `<button class="mz-sk${on(cur ? cur === s.id : !ask && s.id === '_')}" data-m="${esc(s.id)}"><span class="i">${esc(s.ic)}</span><b>${esc(s.name)}</b>${worth(s.id) > 1 ? `<em>${nPts(worth(s.id))}</em>` : ''}</button>`).join('')}</div>
      <div class="row" style="margin-top:12px"><button class="btn" data-ed>✏️ לשנות את המיומנויות</button><button class="btn ghost" data-no>ביטול</button></div>`);
    d.el.classList.add('mz-mid');
    d.el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      d.close();
      if (b.dataset.m) { look.set('skills', allSkills()); done(b.dataset.m); }
      else if ('ask' in b.dataset) { setOpt('skills', true); done(''); K.toast('מעכשיו כל לחיצה שואלת על מה הנקודה, גם בלוח הנקודות'); }
      else if ('ed' in b.dataset) settings(() => done(cur === '_' || skills().some(s => s.id === cur) ? cur : ''), { big: false });
    });
  }
  const ICONS = ['📖', '📚', '🎯', '🤝', '🧹', '⏰', '✏️', '📝', '💛', '🌟', '🏆', '💎', '🕯️', '🎵', '🧠', '🗣️', '🚪', '👕', '🍎', '🌳', '🛡️', '🚀', '🔑', '📐'];
  // o.skills = false: רק המסך הגדול (בלוח התורנים אין בחירת מיומנות). o.big = false: רק המיומנויות (בלוח הדיגיטלי אין מסך גדול)
  function settings(after, o) {
    const sk = !(o && o.skills === false), bg = !(o && o.big === false);
    const d = K.dialog(`${sk ? `<h3>${bg ? '⚙️ הגדרות לוח הנקודות' : '🎯 המיומנויות'}</h3>
      <label class="chk"><input type="checkbox" data-o="skills"> <b>מיומנויות</b>: בלחיצה על תלמיד בוחרים על מה הנקודה</label>
      <div data-list></div>` : ''}
      ${bg ? `<h3${sk ? ' style="margin-top:16px"' : ''}>🎉 כשתלמיד מקבל נקודה</h3>
      <label class="chk"><input type="checkbox" data-o="big"> מסך גדול עם השם שלו, בלוח הנקודות ובלוח התורנים</label>
      <label class="chk"><input type="checkbox" data-o="luach"> מסך גדול גם כשנותנים נקודה מהלוח הדיגיטלי</label>
      <label class="chk"><input type="checkbox" data-o="confetti"> קונפטי</label>
      <label class="row small">כמה זמן המסך נשאר (לחיצה סוגרת אותו מיד): <select data-o="sec">${[2, 3, 4, 6, 8].map(n => `<option value="${n}">${n} שניות</option>`).join('')}</select></label>
      <p class="muted small">ההגדרות משותפות ללוח הנקודות, ללוח התורנים וללוח הדיגיטלי.</p>` : '<p class="muted small">המיומנויות משותפות ללוח הנקודות.</p>'}
      <div class="row" style="margin-top:12px"><button class="btn gold" data-no>סיום</button></div>`);
    d.el.classList.add('mz-mid');
    const box = d.el.querySelector('[data-list]') || document.createElement('div');
    const put = (id, p) => { look.set('skills', allSkills().map(s => s.id === id ? Object.assign({}, s, p) : s)); after(); };
    const draw = () => {
      box.hidden = !opts().skills;
      box.innerHTML = skills().map(s => `<div class="mz-row" data-id="${esc(s.id)}"><button class="btn ghost ico" data-a="ic" title="סמל">${esc(s.ic)}</button><input type="text" maxlength="24" value="${esc(s.name)}" aria-label="שם המיומנות"><label class="mz-wn" title="כמה נקודות מקבלים על המיומנות הזאת"><input type="number" min="1" max="50" value="${worth(s.id)}" aria-label="כמה נקודות מקבלים על ${esc(s.name)}"> נק'</label><button class="btn ghost sm ico" data-a="del" title="מחיקה">🗑</button></div>`).join('') +
        '<button class="btn sm" data-a="new">➕ מיומנות</button><p class="muted small" style="margin:6px 0 0">המספר ליד כל מיומנות: כמה נקודות מקבלים עליה בלחיצה אחת. נקודה כללית היא תמיד נקודה אחת.</p>';
    };
    d.el.querySelectorAll('[data-o]').forEach(i => {
      const k = i.dataset.o; if (i.type === 'checkbox') i.checked = opts()[k]; else i.value = String(opts()[k]);
      i.onchange = () => { setOpt(k, i.type === 'checkbox' ? i.checked : +i.value); draw(); after(); };
    });
    box.addEventListener('change', e => { const r = e.target.closest('[data-id]'), v = e.target.value.trim(); if (!r) return; if (e.target.type === 'number') { const n = Math.max(1, Math.min(50, Math.round(+v) || 1)); e.target.value = n; return put(r.dataset.id, { pt: n }); } if (v) put(r.dataset.id, { name: v }); else e.target.value = skillOf(r.dataset.id).name; });
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const r = b.closest('[data-id]'), id = r && r.dataset.id;
      if (b.dataset.a === 'new') {
        look.set('skills', allSkills().concat({ id: 's' + Date.now().toString(36), ic: ICONS[skills().length % ICONS.length], name: 'מיומנות חדשה' }));
        draw(); after(); const inp = [...box.querySelectorAll('input[type=text]')].pop(); inp.focus(); inp.select();
      }
      if (b.dataset.a === 'del') { put(id, { off: true }); draw(); }
      if (b.dataset.a === 'ic') {
        const p = K.dialog(`<h3>סמל למיומנות</h3><div class="syms">${ICONS.map(x => `<button class="btn ghost" data-e="${x}">${x}</button>`).join('')}</div>`);
        p.el.onclick = ev => { const x = ev.target.closest('[data-e]'); if (!x) return; p.close(); put(id, { ic: x.dataset.e }); draw(); };
      }
    });
    d.el.querySelector('[data-no]').onclick = () => d.close();
    draw();
  }

  /* ---------- סמל או תמונה לתלמיד ולקבוצה (לוח הנקודות והלוח הדיגיטלי) ---------- */
  // סמלים בלי דמויות (לפי כללי התמונות)
  const SYMS = ['⭐','🌟','👑','🏆','🎯','💎','🔥','🚀','⚓','🦁','🦅','🐎','🐬','🐝','🦋','🌳','🌸','🌻','🍎','🍇','📚','📖','✏️','🕯️','🎵','🥁','⚽','🏀','🎈','🎁','⛵','🚂','🌈','☀️','🌙','⚡','🛡️','🗝️','🧭','🔭'];
  // kind: s = תלמידים, g = קבוצות. מה שנבחר בגרסאות ישנות נשאר בתוך הנקודות (look.sym)
  const symMap = (kind, list) => { const k = (kind || 's') + ':' + (list || lists.name); return look.get('sym:' + k, ((K.points.all().look || {}).sym || {})[k] || {}); };
  // names = כל השמות, בשביל "סמל לכולם"
  function pickSym(name, o) {
    const kind = o.kind || 's', list = lists.name, ik = kind === 's' ? 'p' : 'g', id = ik + ':' + list + ':' + name, has = img.of(name, ik, list);
    const d = K.dialog(`<h3>סמל ל${esc(name)}</h3>
      ${RULE}<div class="row" style="margin-bottom:12px"><button class="btn gold" data-up="1">📷 להעלות תמונה מהמחשב</button>${has ? '<button class="btn ghost" data-rm="1">🗑 להסיר את התמונה</button>' : ''}</div>
      <div class="syms">${SYMS.map(e => `<button class="btn ghost" data-e="${e}">${e}</button>`).join('')}</div>
      <div class="row" style="margin-top:12px"><button class="btn ghost" data-e="">בלי סמל</button><button class="btn" data-all="1" title="לכולם סמל אחר, בלי לחזור">🎲 סמל לכולם</button></div>`);
    d.el.classList.add('mz-mid');
    d.el.addEventListener('click', async e => {
      const b = e.target.closest('[data-e],[data-all],[data-up],[data-rm]'); if (!b) return;
      if (b.dataset.up) { if (await upload(id, true)) { d.close(); o.after(); } return; }
      if (b.dataset.rm) { img.put(id, ''); d.close(); return o.after(); }
      const m = Object.assign({}, symMap(kind, list));
      if (b.dataset.all) { const sh = K.shuffle(SYMS); o.names.forEach((n, k) => { m[n] = sh[k % sh.length]; }); }
      else { if (b.dataset.e) m[name] = b.dataset.e; else delete m[name]; img.put(id, ''); }
      look.set('sym:' + kind + ':' + list, m); d.close(); o.after();
    });
  }

  /* ---------- נקודה לקבוצה ----------
   * otzar_nekudot_v1.g[רשימה][קבוצה] = נקודות. על מה: look 'gsk:'+רשימה = { קבוצה: { מיומנות: כמה } }
   * o = מה שחזר מ-forPoint (או null). מחזיר על מה הייתה הנקודה, או null אם אין מה להוריד
   */
  const gSkills = list => look.get('gsk:' + (list || lists.name), {});
  const gLast = {};
  function groupPoint(g, d, o) {
    const P = K.points, S = P.all(), list = lists.name, sc = (S.g = S.g || {})[list] = S.g[list] || {};
    if (d < 0 && !(sc[g.name] > 0)) return null;
    const G = Object.assign({}, gSkills(list)), r = G[g.name] = Object.assign({}, G[g.name]);
    const m = (o && o.m) || (d > 0 ? '_' : r[gLast[g.name]] > 0 ? gLast[g.name] : Object.keys(r).find(k => r[k] > 0) || '_');
    sc[g.name] = (sc[g.name] || 0) + d; P.save(S);
    if (m !== '_') { r[m] = (r[m] || 0) + d; if (!(r[m] > 0)) delete r[m]; look.set('gsk:' + list, G); }
    if (d > 0) gLast[g.name] = m;
    // לאזור התלמיד: לכל אחד מבני הקבוצה
    P.batch(() => (g.members || []).forEach(n => { const u = lists.user(n); if (u) P.queue(u, d, m === '_' ? '' : skillOf(m).name); }));
    return m;
  }

  /* ---------- הנתונים: מצטיינים, טבלה ותורנים ---------- */
  const iso = d => I.iso(d), day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const sunday = d => I.addDays(d, -d.getDay());
  function week(back) { const s = I.addDays(sunday(I.today()), -7 * back); return [iso(s), iso(I.addDays(s, 6))]; }
  function eachDay(list, from, to, fn) {
    const Y = K.yoman.all(), pre = list + '|';
    Object.keys(Y).filter(k => k.startsWith(pre) && k.length === pre.length + 10).sort().forEach(k => { const d = k.slice(pre.length); if (d >= from && d <= to) fn(d, Y[k]); });
  }
  function sums(list, from, to) {
    const T = {};
    eachDay(list, from, to, (d, R) => Object.keys(R).forEach(n => { const t = T[n] = T[n] || {}; Object.keys(R[n]).forEach(m => { t[m] = (t[m] || 0) + R[n][m]; }); }));
    return T;
  }
  // נקודות של תורן בתפקיד מסוים באותו שבוע
  const ptsOf = (w, job, name) => Object.values(w.d || {}).reduce((s, r) => s + (r[job + '|' + name] || 0), 0);
  function data(list, from, to, places) {
    const T = sums(list, from, to), L = (lists.of(list) || {}).names || [];
    const names = L.concat(Object.keys(T).filter(n => !L.includes(n)));
    const order = skills().map(s => s.id).concat('@oneh', '@toranut', '_');
    const has = new Set(); Object.values(T).forEach(t => Object.keys(t).forEach(m => { if (t[m] > 0) has.add(m); }));
    const cats = order.filter(m => has.has(m)).concat([...has].filter(m => !order.includes(m))).map(skillOf);
    const total = n => Object.values(T[n] || {}).reduce((a, b) => a + b, 0);
    // המקומות הראשונים. באותו מספר נקודות - כולם באותו מקום
    const top = f => { const A = names.map(n => [n, f(n)]).filter(x => x[1] > 0), v = [...new Set(A.map(x => x[1]))].sort((a, b) => b - a).slice(0, places || 1); return v.map((n, i) => ({ place: i + 1, n, names: A.filter(x => x[1] === n).map(x => x[0]) })); };
    const st = ((store.get(DK, {}).byList || {})[list]) || {};
    const weeks = (st.hist || []).concat(st.last ? [st.last] : []).filter(w => w.week && w.week <= to && iso(I.addDays(day(w.week), 6)) >= from).sort((a, b) => a.week < b.week ? -1 : 1);
    return {
      list, from, to, names, cats, total, get: (n, m) => (T[n] || {})[m] || 0,
      all: top(total), top: cats.map(c => Object.assign({ places: top(n => (T[n] || {})[c.id] || 0) }, c)),
      toranim: weeks.map(w => ({ week: w.week, note: w.note || '', jobs: w.jobs.map(j => ({ name: j.name, who: j.who.map(n => ({ name: n, pts: ptsOf(w, j.id, n) })) })) }))
    };
  }
  // א'-ו' טבת, או א' טבת - ה' שבט
  function span(from, to) {
    const a = I.parts(day(from)), b = I.parts(day(to)); if (!a || !b) return from + ' - ' + to;
    if (from === to) return I.text(day(from));
    const yr = ' ' + I.gim(b.year % 1000), mo = m => m.replace(/׳/g, "'");
    return a.month === b.month ? I.gim(a.day) + ' - ' + I.gim(b.day) + ' ' + mo(b.month) + yr : I.gim(a.day) + ' ' + mo(a.month) + ' - ' + I.gim(b.day) + ' ' + mo(b.month) + yr;
  }
  const PERIODS = {
    d7: ['7 הימים האחרונים', () => [iso(I.addDays(I.today(), -6)), iso(I.today())]],
    w0: ['השבוע', () => week(0)], w1: ['השבוע שעבר', () => week(1)], d0: ['היום', () => { const t = iso(I.today()); return [t, t]; }],
    m0: ['החודש', () => { const t = I.today(), p = I.parts(t); return [iso(I.addDays(t, 1 - (p ? p.day : t.getDate()))), iso(t)]; }],
    all: ['כל הזמן', () => ['0000-00-00', '9999-99-99']]
  };
  const spanOf = k => k === 'all' ? '' : span(...PERIODS[k][1]());

  /* ---------- דו"ח של תלמיד אחד: מה הוא קיבל, מתי ועל מה ---------- */
  const WD = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  function studentData(list, name, from, to) {
    const days = [], tot = {};
    eachDay(list, from, to, (d, R) => { const r = R[name]; if (!r) return; const w = Object.keys(r).filter(m => r[m]).map(m => { tot[m] = (tot[m] || 0) + r[m]; return Object.assign({ n: r[m] }, skillOf(m)); }); if (w.length) days.push({ d, w, n: w.reduce((a, x) => a + x.n, 0) }); });
    const cats = Object.keys(tot).filter(m => tot[m]).map(m => Object.assign({ n: tot[m] }, skillOf(m))).sort((a, b) => b.n - a.n);
    return { name, days: days.reverse(), cats, n: days.reduce((a, x) => a + x.n, 0) };
  }
  const recent = list => sums(list, ...PERIODS.d7[1]());   // 7 הימים האחרונים, לכל תלמיד
  const dayName = d => 'יום ' + WD[day(d).getDay()] + ', ' + I.text(day(d));
  // הניצולים (mivtzaim.js), אם הכלי הזה טוען אותם
  const nitzul = (list, from, to) => window.MIV ? MIV.log(list, from, to) : [];
  const usedText = (list, name) => { const n = window.MIV ? MIV.used('s', list)[name] || 0 : 0; return n ? ', אחרי שניצל ' + n : ''; };
  function student(name, per, over) {   // over = נפתח מעל הדו"ח של הכיתה
    per = PERIODS[per] ? per : 'd7';
    const list = lists.name, names = lists.names.includes(name) ? lists.names : [name].concat(lists.names);
    const d = K.dialog(`<h3>📋 דו"ח נקודות</h3><div class="row mz-top">
        <span class="row mz-nav"><button class="btn ghost sm ico" data-a="prev" title="התלמיד הקודם">▶</button><select data-n aria-label="תלמיד">${names.map(n => `<option>${esc(n)}</option>`).join('')}</select><button class="btn ghost sm ico" data-a="next" title="התלמיד הבא">◀</button></span>
        <select data-per aria-label="תקופה">${Object.keys(PERIODS).map(k => `<option value="${k}">${PERIODS[k][0]}</option>`).join('')}</select></div>
      <div class="mz-body" data-body></div>
      <div class="row mz-act"><button class="btn gold" data-a="xls">📊 לאקסל</button><button class="btn" data-a="copy">📋 העתקה כטקסט</button><button class="btn" data-a="print">🖨️ הדפסה</button><button class="btn ghost" data-a="all">כל התלמידים</button><button class="btn ghost" data-a="no">סגירה</button></div>`);
    d.el.classList.add('mz-mid');
    const $q = s => d.el.querySelector(s), body = $q('[data-body]');
    const D = () => studentData(list, name, ...PERIODS[per][1]());
    const title = () => PERIODS[per][0] + (spanOf(per) ? ' (' + spanOf(per) + ')' : '');
    const what = w => w.map(x => `<span class="mz-w">${esc(x.ic)} ${esc(x.name)}${x.n !== 1 ? ` <b><bdi dir="ltr">${x.n}</bdi></b>` : ''}</span>`).join(' ');
    const html = x => `<div class="mz-st"><div class="mz-stn">${img.of(name) ? `<img class="mz-pic" src="${img.of(name)}" alt="">` : ''}<b>${esc(name)}</b><small>${esc(title())}</small></div><div class="mz-sum"><b>${x.n}</b><small>${x.n === 1 ? 'נקודה' : 'נקודות'}</small></div></div>` +
      (x.days.length ? `<div class="mz-ws">${what(x.cats)}</div><table class="mz-tbl"><tr><th>מתי</th><th>על מה</th><th>נקודות</th></tr>${x.days.map(r => `<tr><td>${esc(dayName(r.d))}</td><td>${what(r.w)}</td><td><b>${r.n}</b></td></tr>`).join('')}</table>`
        : '<div class="empty">אין נקודות בתקופה הזאת.</div>') + nz();
    const nzL = () => nitzul(list, ...PERIODS[per][1]()).filter(e => !e.g && e.who === name);
    const nz = () => { const L = nzL(); return L.length ? `<h4 class="mz-h">🎁 ניצול נקודות</h4><table class="mz-tbl"><tr><th>מתי</th><th>מה קיבל</th><th>נקודות</th></tr>${L.map(e => `<tr><td>${esc(dayName(e.d))}</td><td>${esc(e.ic)} ${esc(e.name)}</td><td><b>${e.n}</b></td></tr>`).join('')}</table>` : ''; };
    const draw = () => {
      const x = D(), only = x.days.length && !opts().skills && x.cats.every(c => c.id === '_');
      $q('[data-n]').value = name; $q('[data-per]').value = per;
      body.innerHTML = html(x) + `<p class="muted small">בלוח יש ל${esc(name)} עכשיו ${esc(nPts(K.points.get(name, list)))} בסך הכל${usedText(list, name)}. הדו"ח סופר לפי ימים, גם אחרי איפוס הלוח.</p>` +
        (only ? '<div class="mz-rule">כאן כתוב "נקודה כללית", כי עוד לא בוחרים על מה הנקודה. אם מפעילים <b>מיומנויות</b>, כל לחיצה בלוח שואלת על מה הנקודה (תפילה, לימוד, הקשבה ועוד), והדו"ח מראה את זה. <button class="btn sm" data-a="skills">להפעיל מיומנויות</button></div>' : '');
    };
    $q('[data-n]').onchange = e => { name = e.target.value; draw(); };
    $q('[data-per]').onchange = e => { per = e.target.value; draw(); };
    d.el.addEventListener('click', e => {
      const a = (e.target.closest('[data-a]') || { dataset: {} }).dataset.a, x = a && D();
      const go = k => { const i = names.indexOf(name); name = names[(i + k + names.length) % names.length]; draw(); };
      if (a === 'prev') go(-1);
      if (a === 'next') go(1);
      if (a === 'no') d.close();
      if (a === 'all') { d.close(); if (!over) report('tbl', per); }
      if (a === 'skills') { setOpt('skills', true); subs.forEach(f => f()); draw(); K.toast('הופעל. מעכשיו כל לחיצה בלוח שואלת על מה הנקודה'); }
      if (a === 'xls') {
        if (!x.days.length) return K.toast('אין מה לייצא בתקופה הזאת');
        Excel.download('דו"ח נקודות - ' + name + ' - ' + title(), [
          { name: 'לפי ימים', rows: [['יום', 'תאריך', 'תאריך לועזי', 'על מה', 'נקודות']].concat(x.days.slice().reverse().flatMap(r => r.w.map(w => ['יום ' + WD[day(r.d).getDay()], I.text(day(r.d)), r.d.split('-').reverse().join('/'), w.name, w.n])), [['סה"כ', '', '', '', x.n]]) },
          { name: 'סיכום', rows: [['על מה', 'נקודות']].concat(x.cats.map(c => [c.name, c.n]), [['סה"כ', x.n]]) }].concat(nzL().length ? { name: 'ניצול נקודות', rows: [['תאריך', 'מה קיבל', 'נקודות']].concat(nzL().map(e => [I.text(day(e.d)), e.name, e.n])) } : []));
      }
      if (a === 'copy') copy(['📋 הנקודות של ' + name + ' - ' + title() + ': ' + x.n].concat(x.days.map(r => dayName(r.d) + ': ' + r.w.map(w => w.name + (w.n !== 1 ? ' ' + w.n : '')).join(', '))).join('\n'));
      if (a === 'print') printIt(`<h1>📋 דו"ח נקודות</h1><div class="mz-sub">${esc(list)}</div>` + html(x));
    });
    draw();
  }

  /* ---------- "מצטיינים וייצוא", והדו"ח של כל הכיתה ---------- */
  function report(tab, period) {
    let per = PERIODS[period] ? period : 'w0', places = look.get('places', 1), view = tab || 'top';
    const d = K.dialog(`<h3>${tab === 'tbl' ? '📋 דו"ח נקודות של הכיתה' : '🏆 מצטיינים וייצוא'}</h3><div class="row mz-top">
        <select data-per aria-label="תקופה">${Object.keys(PERIODS).map(k => `<option value="${k}">${PERIODS[k][0]}</option>`).join('')}</select>
        <span class="seg" data-view><button data-v="top">מצטיינים</button><button data-v="tbl">כל התלמידים</button><button data-v="tor">תורנים</button></span>
        <label class="small row">מקומות: <select data-pl>${[1, 2, 3].map(n => `<option>${n}</option>`).join('')}</select></label></div>
      <div class="mz-body" data-body></div>
      <div class="row mz-act"><button class="btn gold" data-a="xls">📊 לאקסל</button><a class="btn" href="/kelim/daf-kesher/" target="_blank" title="המצטיינים והתורנים כבר נמצאים שם">📰 לדף הקשר</a><button class="btn" data-a="copy">📋 העתקה כטקסט</button><button class="btn" data-a="print">🖨️ הדפסה</button><button class="btn ghost" data-a="no">סגירה</button></div>`);
    d.el.classList.add('mz-wide');
    const $q = s => d.el.querySelector(s), body = $q('[data-body]');
    const D = () => data(lists.name, ...PERIODS[per][1](), places);
    const title = () => PERIODS[per][0] + (spanOf(per) ? ' (' + spanOf(per) + ')' : '');
    const M = ['🥇', '🥈', '🥉'];
    const card = (ic, name, P) => `<div class="mz-card"><h4>${esc(ic)} ${esc(name)}</h4>${P.map(p => `<div>${M[p.place - 1]} <b>${p.names.map(esc).join(', ')}</b> <small>${nPts(p.n)}</small></div>`).join('')}</div>`;
    const HTML = {
      top: x => x.top.length ? `<div class="mz-cards">${(x.top.length > 1 ? card('🏆', 'הכי הרבה נקודות', x.all) : '') + x.top.map(c => card(c.ic, c.name, c.places)).join('')}</div>` : none(),
      tbl: x => x.cats.length ? `<table class="mz-tbl"><tr><th>שם</th>${x.cats.map(c => `<th>${esc(c.ic)} ${esc(c.name)}</th>`).join('')}<th>סה"כ</th></tr>${x.names.map(n => `<tr><td><button class="mz-n" data-st="${esc(n)}" title="הדו&quot;ח של ${esc(n)}: מתי ועל מה">${esc(n)}</button></td>${x.cats.map(c => `<td>${x.get(n, c.id) || ''}</td>`).join('')}<td><b>${x.total(n)}</b></td></tr>`).join('')}</table><p class="muted small mz-tip">לחיצה על שם פותחת את הדו"ח שלו: מה קיבל בכל יום, ועל מה.</p>` : none(),
      tor: x => x.toranim.length ? x.toranim.slice().reverse().map(w => `<h4 class="mz-h">שבוע ${esc(span(w.week, iso(I.addDays(day(w.week), 5))))}</h4><table class="mz-tbl"><tr><th>תפקיד</th><th>תורן</th><th>נקודות</th></tr>${w.jobs.map(j => j.who.map((p, i) => `<tr>${i ? '' : `<td rowspan="${j.who.length}">${esc(j.name)}</td>`}<td>${esc(p.name)}</td><td>${p.pts || ''}</td></tr>`).join('')).join('')}</table>${w.note ? `<p>📝 ${esc(w.note)}</p>` : ''}`).join('') : '<div class="empty">אין תורנים בתקופה הזאת.</div>'
    };
    const none = () => `<div class="empty">אין נקודות בתקופה הזאת.<br><span class="small">הרישום לפי ימים ומיומנויות התחיל בגרסה הזאת של הלוח, ולכן נקודות ישנות לא מופיעות כאן.</span></div>`;
    const draw = () => { d.el.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === view)); body.innerHTML = `<div class="muted small">${esc(lists.name)} · ${esc(title())}</div>` + HTML[view](D()); };
    $q('[data-pl]').value = String(places); $q('[data-per]').value = per;
    $q('[data-pl]').onchange = e => { places = +e.target.value; look.set('places', places); draw(); };
    $q('[data-per]').onchange = e => { per = e.target.value; draw(); };
    d.el.addEventListener('click', e => {
      const v = e.target.closest('[data-v]'); if (v) { view = v.dataset.v; return draw(); }
      const st = e.target.closest('[data-st]'); if (st) return student(st.dataset.st, per, true);
      const a = (e.target.closest('[data-a]') || { dataset: {} }).dataset.a, x = a && D();
      if (a === 'no') d.close();
      if (a === 'xls') {
        if (!x.cats.length && !x.toranim.length) return K.toast('אין מה לייצא בתקופה הזאת');
        excel(x, title(), view === 'tbl');
      }
      if (a === 'copy') copy(text(x, title()));
      if (a === 'print') printIt(`<h1>${view === 'tor' ? '🧹 התורנים' : view === 'tbl' ? '📋 דו"ח נקודות' : '🏆 המצטיינים שלנו'}</h1><div class="mz-sub">${esc(lists.name)} · ${esc(title())}</div>` + HTML[view](x));
    });
    draw();
  }
  function text(x, title) {
    const L = ['🏆 המצטיינים של ' + x.list + ' - ' + title];
    x.top.forEach(c => L.push(c.ic + ' ' + c.name + ': ' + c.places.map(p => p.names.join(', ')).join(' | ')));
    if (x.toranim.length) {
      L.push('', '🧹 התורנים');
      x.toranim.forEach(w => { if (x.toranim.length > 1) L.push('שבוע ' + span(w.week, iso(I.addDays(day(w.week), 5)))); w.jobs.forEach(j => { if (j.who.length) L.push(j.name + ': ' + j.who.map(p => p.name + (p.pts ? ' (' + nPts(p.pts) + ')' : '')).join(', ')); }); if (w.note) L.push(w.note); });
    }
    return L.join('\n');
  }
  async function copy(t) {
    try { await navigator.clipboard.writeText(t); }
    catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); }
    K.toast('הועתק. עכשיו מדביקים איפה שרוצים (Ctrl+V)');
  }
  // full = דו"ח של כל הכיתה: הטבלה של כל התלמידים ראשונה, אחריה פירוט לפי תלמיד וימים
  function excel(x, title, full) {
    const S = [];
    if (x.cats.length) {
      S.push({ name: 'מצטיינים', rows: [['על מה', 'מקום', 'שם', 'נקודות']].concat([{ name: 'הכי הרבה נקודות', places: x.all }].concat(x.top).flatMap(c => c.places.flatMap(p => p.names.map(n => [c.name, p.place, n, p.n])))) });
      S.push({ name: 'כל התלמידים', rows: [['שם'].concat(x.cats.map(c => c.name), 'סה"כ')].concat(x.names.map(n => [n].concat(x.cats.map(c => x.get(n, c.id)), x.total(n)))) });
      const R = [['תאריך', 'תאריך לועזי', 'שם', 'על מה', 'נקודות']];
      eachDay(x.list, x.from, x.to, (d, r) => Object.keys(r).forEach(n => Object.keys(r[n]).forEach(m => R.push([I.text(day(d)), d.split('-').reverse().join('/'), n, skillOf(m).name, r[n][m]]))));
      S.push({ name: 'לפי ימים', rows: R });
    }
    if (x.toranim.length) S.push({ name: 'תורנים', rows: [['שבוע', 'תפקיד', 'תורן', 'נקודות', 'מה היה']].concat(x.toranim.flatMap(w => w.jobs.flatMap(j => j.who.map(p => [span(w.week, iso(I.addDays(day(w.week), 5))), j.name, p.name, p.pts, w.note])))) });
    const N = nitzul(x.list, x.from, x.to);
    if (N.length) S.push({ name: 'ניצול נקודות', rows: [['תאריך', 'תאריך לועזי', 'שם', 'מה קיבל', 'נקודות']].concat(N.map(e => [I.text(day(e.d)), e.d.split('-').reverse().join('/'), e.who, e.name, e.n])) });
    if (full && S.length > 2) S.unshift(S.splice(1, 1)[0], S.splice(1, 1)[0]);
    Excel.download((full ? 'דו"ח נקודות - ' : 'מצטיינים - ') + x.list + ' - ' + title, S);
  }
  function printIt(html) {
    let p = document.getElementById('mz-print'); if (!p) { p = document.createElement('div'); p.id = 'mz-print'; document.body.appendChild(p); }
    p.innerHTML = html + '<div class="foot">א אוצר למורה · otzar-hamelamed.github.io</div>';
    document.body.classList.add('mz-p');
    const done = () => { document.body.classList.remove('mz-p'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(() => window.print(), 60);
  }

  // שינוי מחלון אחר או מהענן
  const subs = [];   // גם "להפעיל מיומנויות" מתוך הדו"ח
  window.addEventListener('storage', e => { if ([LK, TK, K.yoman.key].includes(e.key)) subs.forEach(f => f()); });

  return { look, opts, setOpt, skills, skillOf, FIXED, img, RULE, upload, big, chooseSkill, forPoint, chooseMode, worth, nPts, printIt, copy, dayName, symMap, pickSym, gSkills, groupPoint, PERIODS, settings, report, student, recent, data, week, sums, ptsOf, span, sunday, on: f => subs.push(f) };
})();
