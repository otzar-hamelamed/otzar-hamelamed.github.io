// לוח דיגיטלי לכיתה: כמה כיתות, כמה דפים בכל כיתה, ורכיבים שהמורה מזיז ומגדיל.
// הלוח בנוי ממשבצות: 32 לרוחב ו-18 לגובה (מסך רחב), ומתאים את עצמו לכל מסך.
(function () {
  'use strict';
  const { $, esc, store } = K, I = IVRI, R = RECHIVIM, T = R.T;
  const KEY = 'otzar_kita_shelanu_v2', OLD = 'otzar_kita_shelanu_v1';
  const COLS = 32, ROWS = 18;
  const uid = () => Math.random().toString(36).slice(2, 9);
  const clone = o => JSON.parse(JSON.stringify(o));

  /* ---------- תבניות ---------- */
  const it = (t, x, y, w, h, c) => ({ id: uid(), t, x, y, w, h, c: Object.assign(clone(T[t].def), c || {}) });
  const TPL = {
    rashi: { name: 'הלוח הרגיל', desc: 'תאריך גדול, שעון, פרשה, מועד, ימי הולדת והודעה.', make: () => [it('taarich', 0, 0, 22, 8), it('clock', 22, 0, 10, 8), it('parasha', 0, 8, 11, 5), it('moed', 11, 8, 11, 5), it('yomuledet', 22, 8, 10, 5), it('hodaa', 0, 13, 32, 5)] },
    boker: { name: 'לוח בוקר', desc: 'תאריך, שעון, פרשה, מועד, ימי הולדת, חת"ת, משפט היום והודעה.', make: () => [it('taarich', 0, 0, 20, 6), it('clock', 20, 0, 12, 6), it('parasha', 0, 6, 10, 5), it('moed', 10, 6, 10, 5), it('yomuledet', 20, 6, 12, 5), it('chitat', 0, 11, 14, 7), it('mishpat', 14, 11, 18, 4), it('hodaa', 14, 15, 18, 3)] },
    shiur: { name: 'לוח שיעור', desc: 'מערכת שעות, טיימר, שעון, כפתורי קישורים והשיעור של היום.', make: () => [it('maarechet', 0, 0, 14, 6), it('timer', 14, 0, 10, 6), it('clock', 24, 0, 8, 6), it('kishurim', 0, 6, 20, 12), it('shiur', 20, 6, 12, 12)] },
    sof: { name: 'סוף היום', desc: 'מה למדנו היום, מצטייני השבוע, יעד כיתתי והודעה.', make: () => [it('lamadnu', 0, 0, 20, 9), it('metzuyanim', 20, 0, 12, 9), it('yaad', 0, 9, 16, 9), it('hodaa', 16, 9, 16, 9, { style: 'soft', color: '#2f80c9' })] },
    nihul: { name: 'ניהול הכיתה', desc: 'מפת הכיתה, הקבוצות, התורנים (עם נקודות), המובילים בנקודות ו"מי עונה?".', make: () => [it('mapa', 0, 0, 18, 12), it('mioneh', 18, 0, 14, 10), it('mekomot', 18, 10, 6, 8), it('toranim', 24, 10, 8, 8), it('kvutzot', 0, 12, 18, 6)] },
    yom: { name: 'סדר היום', desc: 'מה כבר עברנו, מה עכשיו ומה עוד יהיה, עם תאריך, שעון, הודעה ו"מה למדנו היום".', make: () => [it('seder', 0, 0, 11, 18), it('taarich', 11, 0, 14, 6), it('clock', 25, 0, 7, 6), it('hodaa', 11, 6, 21, 7), it('lamadnu', 11, 13, 21, 5)] },
    mini: { name: 'לוח מינימלי', desc: 'רק התאריך והשעה, גדולים.', make: () => [it('taarich', 0, 1, 32, 11), it('clock', 10, 12, 12, 5)] },
    reik: { name: 'דף ריק', desc: 'מתחילים מאפס ומוסיפים רק מה שרוצים.', make: () => [] }
  };

  /* ---------- הנתונים ---------- */
  function newKita(name, tpl) { const p = { id: uid(), name: 'הדף הראשי', items: TPL[tpl || 'rashi'].make() }; return { name, pages: [p], main: p.id, bd: [], sched: [], auto: false, bell: true, log: {} }; }
  function load() {
    const s = store.get(KEY, null);
    if (s && s.kitot && Object.keys(s.kitot).length) return s;
    const id = uid(), k = newKita('הכיתה שלי');
    const old = store.get(OLD, null);   // מעבר מהגרסה הקודמת: ימי הולדת והודעה
    if (old) { k.bd = old.bd || []; const m = k.pages[0].items.find(x => x.t === 'hodaa'); if (m && old.msg) m.c.text = old.msg; }
    // איך נראה הלוח הראשון לפני שהמורה נגע בו: כך השמירה בענן (anan.js) יודעת לא להעדיף אותו על לוח שכבר סודר במחשב אחר
    else k.start = JSON.stringify(k.pages[0].items.map(x => [x.t, x.x, x.y, x.w, x.h, x.c]));
    return { cur: id, kitot: { [id]: k } };
  }
  const S = load();
  if (!S.kitot[S.cur]) S.cur = Object.keys(S.kitot)[0];
  const save = () => store.set(KEY, S);
  save();
  const kita = () => S.kitot[S.cur];
  let pageId = kita().main;
  const page = () => kita().pages.find(p => p.id === pageId) || kita().pages[0];

  /* ---------- מצב: רגיל / עריכה / הקרנה ---------- */
  let mode = 'free';
  const board = $('board'), wrap = $('wrap');

  /* ---------- לוח השנה ולימוד יומי ---------- */
  let L = null; const limud = {}; const limudLoading = {};
  fetch('/assets/data/luach.json').then(r => r.json()).then(j => { L = j; renderBoard(); }).catch(() => {});
  function getLimud(iso) {
    const P = I.parts(new Date(iso + 'T12:00:00')); if (!P) return null;
    const y = P.year;
    if (limud[y]) return limud[y][iso] || null;
    if (!limudLoading[y]) {
      limudLoading[y] = fetch('/assets/data/limud/limud-' + y + '.json').then(r => r.json()).then(j => { limud[y] = j; renderBoard(); }).catch(() => { limud[y] = {}; renderBoard(); });
    }
    return undefined;
  }

  /* ---------- מצב ריצה של רכיבים (טיימר) - לא נשמר ---------- */
  const RUN = {};
  const ctx = {
    K, I, get L() { return L; }, get kita() { return kita(); }, get mode() { return mode; },
    today: () => I.today(), limud: getLimud, save,
    run: item => RUN[item.id] || (RUN[item.id] = { left: 0 }),
    rerender: item => drawItem(item),
    open: openLink, confetti, fit, look: (item, el) => look(el, item),
    redraw: t => page().items.forEach(x => { if (x.t === t) drawItem(x); }),   // כל הרכיבים מסוג אחד בדף
    dayChanged: () => dayChanged(),
    // רשימת התלמידים של הכיתה (משותפת לכל הכלים באתר)
    get list() { return listName(); },
    useList: () => K.lists.select(listName()),
    card: name => card(name),
    names: () => R.namesOf(ctx), live: () => liveAll(), settings: tab => kitaSettings(tab),
    tool: f => openTool(f), gcol: R.GCOL
  };

  /* ---------- רשימת התלמידים של הכיתה ---------- */
  // לכל כיתה בלוח יש רשימה משלה מהרשימות של הכלים. כשפותחים כיתה, הרשימה שלה נבחרת בכל הכלים
  function listName() { const k = kita(); return k.list && K.lists.of(k.list) ? k.list : K.lists.name; }
  function linkList() {
    const k = kita();
    if (k.list && K.lists.of(k.list)) K.lists.select(k.list);
    else if (k.list !== K.lists.name) { k.list = K.lists.name; save(); }
  }
  let linking = false;   // בזמן שהמורה מחליף רשימה בהגדרות: הכיתה עוברת לרשימה החדשה
  K.lists.on(() => { if (linking && kita().list !== K.lists.name) { kita().list = K.lists.name; save(); } liveAll(); });
  K.points.on(() => { liveAll(); renderSync(); });
  MIV.on(() => liveAll());
  MZ.on(() => liveAll());   // המיומנויות השתנו בלוח הנקודות או בענן

  /* ---------- סימן על הלוח: האם הנקודות נשמרות באזור התלמיד (רק בכיתה שהרשימה שלה הגיעה משם) ---------- */
  function renderSync() {
    const b = $('syncBtn'), c = K.lists.of(listName());
    b.hidden = !(c && c.users && K.points.all().sync);
    if (b.hidden) return;
    const n = K.points.pending(), st = K.points.state;
    const v = {
      wait: ['⏳ שומר באזור התלמיד...', 'הנקודות נשלחות עכשיו לאזור התלמיד'],
      pw: ['🔑 סיסמה לשמירת הנקודות', 'כדי שהנקודות יישמרו גם באזור התלמיד צריך להקליד סיסמת מורה (פעם אחת בחלון הזה)'],
      err: ['⚠️ לא נשמר, לנסות שוב', 'אין חיבור לאזור התלמיד כרגע. הנקודות שמורות כאן וישלחו אחר כך'],
      old: ['⚠️ הנקודות לא נשמרות', 'הקוד בגיליון של אזור התלמיד עוד לא עודכן. הנקודות שמורות כאן עד שיעודכן']
    }[st] || (n ? ['⏳ ממתין לשמירה', 'הנקודות יישלחו לאזור התלמיד בעוד רגע']
      : [st === 'ok' ? '✓ נשמר באזור התלמיד' : '⭐ מחובר לאזור התלמיד', 'כל נקודה בלוח נשמרת גם באזור התלמיד, ושווה שם 10 נקודות']);
    b.textContent = v[0]; b.title = v[1];
    b.classList.toggle('bad', st === 'pw' || st === 'err' || st === 'old');
  }
  $('syncBtn').onclick = async () => {
    const st = K.points.state;
    if (st === 'pw') { if (await K.askPw('כדי לשמור את הנקודות של הלוח גם באזור התלמיד')) K.points.flush(); }
    else if (st === 'err') K.points.flush();
    else K.toast($('syncBtn').title);
  };
  window.addEventListener('storage', e => { if (['otzar_sidur_yeshiva_v1', 'otzar_kvutzot_v1', 'otzar_toranim_v1'].includes(e.key)) liveAll(); });
  window.addEventListener('focus', () => { linkList(); liveAll(); });
  // רכיבים שמראים מידע מהכלים: מציירים מחדש כשמשהו משתנה (בלי לטעון מחדש חלונות של כלים)
  function liveAll() { if (mode === 'edit') return; page().items.forEach(x => { if (T[x.t] && T[x.t].live) drawItem(x); }); }

  /* ---------- ציור הלוח ---------- */
  function sizeBoard() {
    const r = wrap.getBoundingClientRect(), cs = getComputedStyle(wrap);
    const w = r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), h = r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const bw = Math.max(200, Math.min(w, h * 16 / 9));
    board.style.setProperty('--bw', bw + 'px'); board.style.setProperty('--bh', bw * 9 / 16 + 'px');
  }
  function place(el, item) {
    // רווח קטן בין הרכיבים
    el.style.right = `calc(${item.x / COLS * 100}% + .45cqh)`; el.style.top = `calc(${item.y / ROWS * 100}% + .45cqh)`;
    el.style.width = `calc(${item.w / COLS * 100}% - .9cqh)`; el.style.height = `calc(${item.h / ROWS * 100}% - .9cqh)`;
  }
  function drawItem(item, el) {
    const def = T[item.t]; if (!def) return;
    el = el || board.querySelector('.w[data-id="' + item.id + '"]'); if (!el) return;
    if (HAKLADA.is(item.id)) return;   // כותבים בו עכשיו: לא מוחקים מתחת לידיים
    const c = item.c, vis = !def.visible || def.visible(item, ctx);
    // מי שעובד מהמקלדת: הסמן נשאר על אותו כפתור גם אחרי שהרכיב מצויר מחדש
    const at = el.contains(document.activeElement) && document.activeElement.matches('button') ? JSON.stringify(document.activeElement.dataset) : '';
    el.className = 'w s-' + (c.style || 'card') + (def.teacher ? ' teacher' : '') + (vis ? '' : ' off-time') + (el.classList.contains('sel') ? ' sel' : '');
    el.hidden = !vis && mode === 'show';
    look(el, item);
    let body = '';
    try { body = def.html(item, ctx); } catch (e) { body = '<div class="fit t-sub" data-r=".3">שגיאה ברכיב</div>'; }
    const title = c.noTitle ? '' : `<div class="wt">${esc(c.title || (def.titleOf ? def.titleOf(item) : def.title))}</div>`;
    el.innerHTML = title + (def.raw && def.raw(item) ? `<div class="wb" style="position:relative;padding:${c.noTitle ? '1.5cqh' : '1cqh'} 2cqw 2cqh">${body}</div>` : `<div class="wb"><div class="wi">${body}</div></div>`) +
      `<div class="wtools"><button data-t="set" title="הגדרות">⚙️</button><button data-t="dup" title="שכפול">⧉</button><button data-t="top" title="להביא קדימה">⤒</button><button data-t="del" title="מחיקה">🗑</button></div><div class="rs" title="משיכה להגדלה"></div>` +
      (!vis ? '<span class="badge">⏰ מוסתר עכשיו</span>' : '');
    // כתובת המסגרת נקבעת כאן ולא בתוך הטקסט: בקובץ שירד לדיסק הכתובת מוחלפת בכלי שבקובץ, ורק כך היא נכונה מהרגע הראשון
    el.querySelectorAll('iframe[data-ifr]').forEach(f => { f.src = f.dataset.ifr; });
    if (def.bind) try { def.bind(el, item, ctx); } catch (e) {}
    fit(el);
    if (at) { const b = [...el.querySelectorAll('button')].find(x => JSON.stringify(x.dataset) === at); if (b) b.focus({ preventScroll: true }); }
  }
  // הצבע והכתב של הרכיב
  function look(el, item) {
    const c = item.c, kt = c.ktav || kita().ktav || '';   // הכתב של הרכיב, ואם לא נבחר: של כל הלוח
    el.style.setProperty('--c', c.color || '#5a3414'); el.style.setProperty('--c2', soft(c.color || '#5a3414'));
    if (kt && kt !== 'dfus') el.dataset.ktav = kt; else delete el.dataset.ktav;
  }
  function soft(hex) { const n = parseInt(hex.slice(1), 16); const m = v => Math.round(v + (255 - v) * .86); return `rgb(${m(n >> 16 & 255)},${m(n >> 8 & 255)},${m(n & 255)})`; }

  // מתאים את גודל הטקסט לגודל הרכיב
  function fit(el) {
    const wb = el.querySelector('.wb'), wi = el.querySelector('.wi'); if (!wb || !wi) return;
    const fs = [...wi.querySelectorAll('.fit')]; if (!fs.length) return;
    const cs = getComputedStyle(wb);
    const H = wb.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom), W = wb.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (H <= 0 || W <= 0) return;
    const setS = s => fs.forEach(f => { f.style.fontSize = Math.max(8, s * (+f.dataset.r || 1)) + 'px'; });
    const ok = () => wi.scrollHeight <= H * .95 && fs.every(f => f.scrollWidth <= f.clientWidth + 1);
    let lo = 4, hi = Math.min(H * (el.classList.contains('typing') ? .5 : .8), 520);   // בזמן הקלדה האות הראשונה לא תופסת את כל הרכיב
    for (let k = 0; k < 10; k++) { const m = (lo + hi) / 2; setS(m); if (ok()) lo = m; else hi = m; }
    setS(lo);
  }

  function renderBoard() {
    HAKLADA.finish();
    const p = page();
    board.innerHTML = '';
    p.items.forEach((item, i) => {
      if (!T[item.t]) return;
      const el = document.createElement('div'); el.dataset.id = item.id; el.style.zIndex = i + 1;
      place(el, item); board.appendChild(el); drawItem(item, el);
    });
    if (!p.items.length) {
      const e = document.createElement('div'); e.className = 'ks-empty';
      e.innerHTML = mode === 'edit' ? '<div style="font-size:3em">➕</div><div>הדף ריק. לוחצים על "➕ הוספת רכיב" למעלה, או בוחרים "📋 תבנית מוכנה".</div>'
        : '<div style="font-size:3em">🏫</div><div>הדף ריק.</div>' + (mode === 'free' ? '<button class="btn gold" id="emptyEdit">✏️ לסדר את הלוח</button>' : '');
      board.appendChild(e);
      const b = $('emptyEdit'); if (b) b.onclick = () => setMode('edit');
    }
  }
  function refitAll() { board.querySelectorAll('.w').forEach(fit); }

  /* ---------- הכותרת: כיתות, דפים ---------- */
  function renderHead() {
    const k = kita();
    $('kitaSel').innerHTML = Object.keys(S.kitot).map(id => `<option value="${id}">${esc(S.kitot[id].name)}</option>`).join('') + '<option value="+">➕ כיתה חדשה...</option>';
    $('kitaSel').value = S.cur;
    $('ktavSel').value = k.ktav || '';
    $('tabs').innerHTML = k.pages.map(p => `<button data-p="${p.id}" class="${p.id === page().id ? 'on' : ''}" title="${p.id === k.main ? 'הדף הראשי (נפתח ראשון)' : ''}">${p.id === k.main ? '⭐ ' : ''}${esc(p.name)}</button>`).join('') +
      (mode === 'edit' ? '<button data-p="+" title="דף חדש">➕ דף</button>' : '');
    const many = k.pages.length > 1;
    $('nextPg').hidden = $('prevPg').hidden = !many;
    renderSync();
    $('dots').innerHTML = many ? k.pages.map(p => `<i data-p="${p.id}" class="${p.id === page().id ? 'on' : ''}" title="${esc(p.name)}"></i>`).join('') : '';
  }
  function render() { renderHead(); renderBoard(); }
  function goPage(id) { if (!kita().pages.some(p => p.id === id)) return; pageId = id; lastAutoRow = autoKey(); render(); }
  function stepPage(d) { const P = kita().pages, i = P.findIndex(p => p.id === page().id); goPage(P[(i + d + P.length) % P.length].id); }

  $('ktavSel').innerHTML = K.ktav.LIST.map(x => `<option value="${x[0]}">${esc(x[1])}</option>`).join('');
  $('ktavSel').onchange = e => {
    const k = kita(); delete k.start;   // הלוח כבר לא "חדש שלא נגעו בו"
    if (e.target.value) k.ktav = e.target.value; else delete k.ktav;
    save(); renderBoard();
  };
  $('tabs').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; if (b.dataset.p === '+') return addPage(); goPage(b.dataset.p); };
  $('dots').onclick = e => { const b = e.target.closest('[data-p]'); if (b) goPage(b.dataset.p); };
  $('nextPg').onclick = () => stepPage(1);
  $('prevPg').onclick = () => stepPage(-1);
  $('kitaSel').onchange = async () => {
    const v = $('kitaSel').value;
    if (v === '+') { $('kitaSel').value = S.cur; return newKitaDlg(); }
    S.cur = v; save(); pageId = kita().main; linkList(); NIHUL.clearUndo(); render();
  };
  document.addEventListener('keydown', e => {
    if (e.target.closest('input,textarea,select,.dlg,[contenteditable]') || document.querySelector('.shade.on') || !$('ov').hidden) return;
    if (e.key === 'ArrowLeft') stepPage(1); else if (e.key === 'ArrowRight') stepPage(-1);
  });
  // החלקה בין הדפים (במגע)
  let sw = null;
  board.addEventListener('pointerdown', e => { if (mode !== 'edit' && !e.target.closest('button,iframe,input,select,[contenteditable]')) sw = { x: e.clientX, y: e.clientY }; });
  window.addEventListener('pointerup', e => {
    if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5 && kita().pages.length > 1) stepPage(dx < 0 ? 1 : -1);
  });

  /* ---------- מצבים ---------- */
  function setMode(m) {
    mode = m;
    document.documentElement.classList.toggle('show', m === 'show');
    board.classList.toggle('editing', m === 'edit'); board.classList.toggle('grid', m === 'edit');
    $('editBar').hidden = m !== 'edit';
    $('editBtn').hidden = $('nihulBtn').hidden = m === 'edit';
    NIHUL.clearUndo();
    $('unlock').hidden = m !== 'show';
    render(); setTimeout(() => { sizeBoard(); refitAll(); }, 30);
  }
  $('editBtn').onclick = () => setMode('edit');
  $('doneBtn').onclick = () => { setMode('free'); K.toast('הלוח נשמר'); };
  $('showBtn').onclick = () => {
    setMode('show');
    try { const d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen().catch(() => {}); } catch (e) {}
    K.toast('מצב הקרנה: כדי לצאת, לוחצים על המנעול 🔒 בפינה');
  };
  $('unlock').onclick = () => {
    const d = K.dialog('<h3>לצאת ממצב הקרנה?</h3><p class="muted" style="margin-top:0">אחרי היציאה אפשר שוב לשנות את הלוח.</p><div class="row"><button class="btn gold" data-ok>כן, לצאת</button><button class="btn ghost" data-no>להישאר</button></div>');
    d.el.querySelector('[data-ok]').onclick = () => { d.close(); setMode('free'); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} };
    d.el.querySelector('[data-no]').onclick = d.close;
  };

  /* ---------- גרירה והגדלה ---------- */
  let drag = null;
  board.addEventListener('pointerdown', e => {
    if (mode !== 'edit') return;
    const el = e.target.closest('.w'); if (!el || e.target.closest('.wtools')) return;
    const item = page().items.find(x => x.id === el.dataset.id); if (!item) return;
    board.querySelectorAll('.w.sel').forEach(x => x.classList.remove('sel')); el.classList.add('sel');
    e.preventDefault();
    drag = { el, item, rs: !!e.target.closest('.rs'), x: e.clientX, y: e.clientY, o: { x: item.x, y: item.y, w: item.w, h: item.h }, cw: board.clientWidth / COLS, ch: board.clientHeight / ROWS };
    el.classList.add('drag'); el.setPointerCapture && el.setPointerCapture(e.pointerId);
  });
  window.addEventListener('pointermove', e => {
    if (!drag) return;
    const d = drag, dx = Math.round((e.clientX - d.x) / d.cw), dy = Math.round((e.clientY - d.y) / d.ch), it2 = d.item;
    if (d.rs) { it2.w = Math.max(2, Math.min(COLS - d.o.x, d.o.w - dx)); it2.h = Math.max(2, Math.min(ROWS - d.o.y, d.o.h + dy)); }
    else { it2.x = Math.max(0, Math.min(COLS - it2.w, d.o.x - dx)); it2.y = Math.max(0, Math.min(ROWS - it2.h, d.o.y + dy)); }
    place(d.el, it2); if (d.rs) fit(d.el);
  });
  window.addEventListener('pointerup', () => {
    if (!drag) return; const d = drag; drag = null; d.el.classList.remove('drag');
    if (d.item.x !== d.o.x || d.item.y !== d.o.y || d.item.w !== d.o.w || d.item.h !== d.o.h) { save(); drawItem(d.item, d.el); }
  });
  board.addEventListener('dblclick', e => { if (mode !== 'edit') return; const el = e.target.closest('.w'); if (el) settings(page().items.find(x => x.id === el.dataset.id)); });
  board.addEventListener('click', e => {
    const b = e.target.closest('.wtools button'); if (!b || mode !== 'edit') return;
    const el = b.closest('.w'), items = page().items, i = items.findIndex(x => x.id === el.dataset.id); if (i < 0) return;
    const item = items[i];
    if (b.dataset.t === 'set') settings(item);
    if (b.dataset.t === 'dup') { const n = clone(item); n.id = uid(); n.x = Math.min(COLS - n.w, n.x + 1); n.y = Math.min(ROWS - n.h, n.y + 1); items.push(n); save(); renderBoard(); }
    if (b.dataset.t === 'top') { items.push(items.splice(i, 1)[0]); save(); renderBoard(); }
    if (b.dataset.t === 'del') {
      if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'למחוק?'; setTimeout(() => { b.classList.remove('sure'); b.textContent = '🗑'; }, 3500); return; }
      items.splice(i, 1); delete RUN[item.id]; save(); renderBoard();
    }
  });

  /* ---------- ארגז הרכיבים ---------- */
  function freeSpot(w, h) {
    const items = page().items, hit = (x, y) => items.some(o => x < o.x + o.w && o.x < x + w && y < o.y + o.h && o.y < y + h);
    for (let y = 0; y + h <= ROWS; y++) for (let x = 0; x + w <= COLS; x++) if (!hit(x, y)) return { x, y };
    return { x: Math.max(0, (COLS - w) >> 1), y: Math.max(0, (ROWS - h) >> 1) };
  }
  $('addBtn').onclick = () => {
    const d = K.dialog(`<h3>➕ הוספת רכיב ללוח</h3><p class="muted small" style="margin-top:0">בוחרים רכיב, והוא נכנס למקום פנוי בלוח. אחר כך גוררים אותו למקום שרוצים ומגדילים מהפינה.</p>` +
      R.CATS.map(cat => `<div class="box-cat">${esc(cat)}</div><div class="box-grid">` + Object.keys(T).filter(t => T[t].cat === cat).map(t =>
        `<button class="box-it" data-t="${t}"><span class="bi">${T[t].icon}</span><span><b>${esc(T[t].name)}</b><small>${esc(T[t].desc)}</small></span></button>`).join('') + '</div>').join('') +
      '<div class="acts"><button class="btn ghost" data-no>סגירה</button></div>');
    d.el.classList.add('wide');
    d.el.querySelector('[data-no]').onclick = d.close;
    d.el.addEventListener('click', e => {
      const b = e.target.closest('[data-t]'); if (!b) return; d.close();
      const t = b.dataset.t, [w, h] = T[t].size, sp = freeSpot(w, h), n = it(t, sp.x, sp.y, w, h);
      page().items.push(n); save(); renderBoard();
      const el = board.querySelector('.w[data-id="' + n.id + '"]'); if (el) { el.classList.add('sel'); el.scrollIntoView({ block: 'nearest' }); }
      if (['kishurim', 'shiur', 'atar', 'mishpat', 'metzuyanim', 'yaad', 'mivtza', 'sfira', 'kli'].includes(t)) settings(n);
    });
  };

  /* ---------- תבניות ---------- */
  function tplPreview(items) { return items.map(x => `<i style="right:${x.x / COLS * 100}%;top:${x.y / ROWS * 100}%;width:${x.w / COLS * 100}%;height:${x.h / ROWS * 100}%;--c:${x.c.color || '#5a3414'}">${T[x.t].icon}</i>`).join(''); }
  function tplDlg(onPick, title, sub) {
    const d = K.dialog(`<h3>${esc(title || '📋 תבנית מוכנה')}</h3><p class="muted small" style="margin-top:0">${esc(sub || 'בוחרים תבנית, ואחר כך אפשר לשנות בה הכל.')}</p><div class="tpl-grid">` +
      Object.keys(TPL).map(k => `<button class="tpl" data-k="${k}"><div class="mini">${tplPreview(TPL[k].make())}</div><b>${esc(TPL[k].name)}</b><small>${esc(TPL[k].desc)}</small></button>`).join('') +
      '</div><div class="acts"><button class="btn ghost" data-no>ביטול</button></div>');
    d.el.classList.add('wide');
    d.el.querySelector('[data-no]').onclick = d.close;
    d.el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { d.close(); onPick(b.dataset.k); } });
  }
  $('tplBtn').onclick = () => tplDlg(k => {
    const has = page().items.length;
    if (!has) { page().items = TPL[k].make(); save(); renderBoard(); return; }
    const d = K.dialog(`<h3>${esc(TPL[k].name)}</h3><p style="margin-top:0">יש כבר רכיבים בדף הזה. מה לעשות?</p><div class="frm"><button class="btn gold" data-a="new">➕ דף חדש מהתבנית (הדף הזה נשאר)</button><button class="btn" data-a="rep">להחליף את הדף הזה בתבנית</button><button class="btn ghost" data-a="no">ביטול</button></div>`);
    d.el.onclick = e => {
      const a = (e.target.closest('[data-a]') || {}).dataset; if (!a) return; d.close();
      if (a.a === 'new') { const p = { id: uid(), name: TPL[k].name, items: TPL[k].make() }; kita().pages.push(p); save(); goPage(p.id); }
      if (a.a === 'rep') { page().items = TPL[k].make(); save(); renderBoard(); }
    };
  });

  /* ---------- דפים ---------- */
  function addPage() { tplDlg(k => { const p = { id: uid(), name: k === 'reik' ? 'דף ' + (kita().pages.length + 1) : TPL[k].name, items: TPL[k].make() }; kita().pages.push(p); save(); goPage(p.id); }, '➕ דף חדש', 'מאיזו תבנית להתחיל? (אפשר "דף ריק")'); }
  $('pagesBtn').onclick = pagesDlg;
  function pagesDlg() {
    const k = kita();
    const d = K.dialog('<h3>🗂️ הדפים של הלוח</h3><p class="muted small" style="margin-top:0">כמו בטלפון: עוברים בין הדפים בחיצים, בנקודות שלמטה או בהחלקה. ⭐ = הדף הראשי, שנפתח ראשון. במערכת השעות (⚙️) אפשר לקבוע שהלוח יעבור לבד לדף מסוים בכל שיעור.</p><div class="lst" id="pgL"></div><div class="acts"><button class="btn gold" data-add>➕ דף חדש</button><button class="btn ghost" data-no>סגירה</button></div>');
    d.el.classList.add('mid');
    const draw = () => {
      d.el.querySelector('#pgL').innerHTML = k.pages.map((p, i) => `<div class="li" data-i="${i}">
        <button class="btn ghost sm ico" data-a="main" title="לקבוע כדף הראשי">${p.id === k.main ? '⭐' : '☆'}</button>
        <input type="text" class="grow" value="${esc(p.name)}" data-a="name" aria-label="שם הדף">
        <button class="btn ghost sm ico" data-a="up" title="להזיז ימינה" ${i ? '' : 'disabled'}>⬆</button>
        <button class="btn ghost sm ico" data-a="down" title="להזיז שמאלה" ${i < k.pages.length - 1 ? '' : 'disabled'}>⬇</button>
        <button class="btn ghost sm ico" data-a="dup" title="שכפול">⧉</button>
        <button class="btn ghost sm ico" data-a="del" title="מחיקה" ${k.pages.length > 1 ? '' : 'disabled'}>🗑</button></div>`).join('');
    };
    draw();
    d.el.addEventListener('input', e => { const r = e.target.closest('[data-i]'); if (r && e.target.dataset.a === 'name') { k.pages[+r.dataset.i].name = e.target.value.trim() || 'דף'; save(); renderHead(); } });
    d.el.addEventListener('click', e => {
      if (e.target.closest('[data-no]')) return d.close();
      if (e.target.closest('[data-add]')) { d.close(); return addPage(); }
      const b = e.target.closest('button[data-a]'), r = e.target.closest('[data-i]'); if (!b || !r) return;
      const i = +r.dataset.i, P = k.pages;
      if (b.dataset.a === 'main') k.main = P[i].id;
      if (b.dataset.a === 'up' && i) [P[i - 1], P[i]] = [P[i], P[i - 1]];
      if (b.dataset.a === 'down' && i < P.length - 1) [P[i + 1], P[i]] = [P[i], P[i + 1]];
      if (b.dataset.a === 'dup') { const n = clone(P[i]); n.id = uid(); n.name += ' (עותק)'; n.items.forEach(x => x.id = uid()); P.splice(i + 1, 0, n); }
      if (b.dataset.a === 'del') {
        if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'למחוק?'; return; }
        const gone = P.splice(i, 1)[0]; if (k.main === gone.id) k.main = P[0].id; if (pageId === gone.id) pageId = k.main;
        (k.sched || []).forEach(s => { if (s.page === gone.id) s.page = ''; });
      }
      save(); draw(); render();
    });
  }

  /* ---------- כיתות ---------- */
  function newKitaDlg() {
    const d = K.dialog(`<h3>➕ כיתה חדשה</h3><p class="muted small" style="margin-top:0">לכל כיתה יש לוח משלה: דפים, הודעות, ימי הולדת ומערכת שעות.</p><div class="frm"><input type="text" placeholder="שם הכיתה, למשל: כיתה ד"><label class="chk"><input type="checkbox" data-copy> להעתיק את הסידור של "${esc(kita().name)}"</label><label class="chk"><input type="checkbox" data-newlist checked> רשימת תלמידים חדשה לכיתה הזאת (בלי סימון: אותה רשימה של "${esc(listName())}")</label></div><div class="acts"><button class="btn gold" data-ok>יצירה</button><button class="btn ghost" data-no>ביטול</button></div>`);
    const inp = d.el.querySelector('input[type=text]'); setTimeout(() => inp.focus(), 30);
    const ok = () => {
      const v = inp.value.trim(); if (!v) return inp.focus();
      const id = uid(); let k;
      if (d.el.querySelector('[data-copy]').checked) { k = clone(kita()); k.name = v; delete k.start; k.bd = []; k.log = {}; k.absent = {}; k.noch = {}; k.notes = {}; delete k.list; delete k.shinui; k.pages.forEach(p => { const o = p.id; p.id = uid(); if (k.main === o) k.main = p.id; (k.sched || []).forEach(s => { if (s.page === o) s.page = p.id; }); p.items.forEach(x => x.id = uid()); }); }
      else k = newKita(v);
      k.list = d.el.querySelector('[data-newlist]').checked ? K.lists.add(v) : listName();
      S.kitot[id] = k; S.cur = id; save(); d.close(); pageId = k.main; linkList(); render(); K.toast('נוספה הכיתה: ' + v);
    };
    d.el.querySelector('[data-ok]').onclick = ok; inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
    d.el.querySelector('[data-no]').onclick = d.close;
  }

  /* ---------- כרטיס של ילד ---------- */
  function card(name) {
    const k = kita(), iso = NOCHECHUT.today();
    const d = K.dialog(`<h3 class="kc-h"><button class="btn ghost" data-sym title="סמל או תמונה" aria-label="סמל או תמונה ל${esc(name)}"></button> ${esc(name)}</h3><div class="kcard" data-c></div>
      <details class="sec"><summary><b>📝 הערה שלי</b> <span class="muted small">(רק למורה, לא מופיע על הלוח)</span></summary><textarea rows="3" data-note style="width:100%;margin-top:6px"></textarea></details>
      <div class="acts"><button class="btn gold" data-no>סגירה</button></div>`);
    d.el.classList.add('mid');
    const ta = d.el.querySelector('[data-note]'); ta.value = (k.notes || {})[name] || '';
    ta.oninput = () => { k.notes = k.notes || {}; const v = ta.value.trim(); if (v) k.notes[name] = v; else delete k.notes[name]; save(); };
    const box = d.el.querySelector('[data-c]');
    const sym = d.el.querySelector('[data-sym]');
    sym.onclick = () => { linkList(); MZ.pickSym(name, { names: K.lists.names, after: () => { draw(); liveAll(); } }); };
    const draw = () => {
      sym.innerHTML = NIHUL.faceOf(name, listName()) || '👤';
      const bd = (k.bd || []).find(b => b.name === name);
      const g = R.groupOf(ctx, name), seat = R.seatOf(ctx, name), jobs = R.jobsOf(ctx, name), p = K.points.get(name, listName());
      const ky = NOCHECHUT.key(k), st = NOCHECHUT.now(k).m[name] || '', les = NOCHECHUT.lessons(k, iso).find(x => x.key === ky);
      const s = NOCHECHUT.stats(NOCHECHUT.collect(k, I.iso(I.addDays(I.today(), -30)), iso), name);
      const past = [s.full ? 'ימים שלמים: ' + s.full : '', les || s.x !== s.full ? 'שיעורים: ' + s.x : '', s.l ? 'איחורים: ' + s.l : ''].filter(Boolean).join(' · ');
      const row = (ic, t, v) => `<div class="kc-r"><span class="kc-i">${ic}</span><span class="kc-t">${t}</span><b>${v}</b></div>`;
      box.innerHTML =
        row('🎂', 'יום הולדת', bd ? I.gim(bd.day) + ' ' + esc(bd.month) : '<span class="muted">לא נרשם <button class="btn ghost sm" data-a="bd">➕ להוסיף</button></span>') +
        row('🪑', 'מקום ישיבה', seat ? esc(seat) : '<span class="muted">עוד לא סודר</span>') +
        row('👥', 'קבוצה', g ? `<span style="color:${g.color}">●</span> ${esc(g.name)}` : '<span class="muted">אין</span>') +
        (jobs.length ? jobs.map(j => row(esc(j.ic), 'תורנות השבוע', `${esc(j.name)}${j.pts ? ' ⭐' + j.pts : ''} <button class="btn sm" data-a="tor" data-j="${esc(j.id)}" title="נקודה על התורנות"><bdi dir="ltr">+1</bdi></button>${j.pts ? ` <button class="btn ghost sm" data-a="tor" data-j="${esc(j.id)}" data-d="-1" title="להוריד נקודה"><bdi dir="ltr">−1</bdi></button>` : ''}`)).join('') : row('🧹', 'תורנות השבוע', '<span class="muted">אין</span>')) +
        row('⭐', 'נקודות', `${p} <button class="btn sm" data-a="up"><bdi dir="ltr">+1</bdi></button> <button class="btn ghost sm" data-a="down"><bdi dir="ltr">−1</bdi></button> <button class="btn ghost sm" data-a="rep" title="מה קיבל, מתי ועל מה">📋 דו"ח</button>${MIV.active(listName()).length ? ' <button class="btn ghost sm" data-a="nz" title="לבחור על מה הוא מנצל נקודות">🎁 לנצל</button>' : ''}`) +
        row('✅', les ? 'עכשיו: ' + esc(les.n) : 'היום', `${st ? `<span style="color:${st === 'l' ? '#9a5b00' : '#a12a1a'}">${NOCHECHUT.NAME[st]}</span>` : 'נמצא'} <button class="btn ghost sm" data-a="ab">${st === '' ? 'לסמן שחסר' : st === 'x' && k.nochLate !== false ? 'לסמן שאיחר' : 'לסמן שנמצא'}</button>`) +
        row('📅', 'חיסורים ב־30 הימים האחרונים', s.x || s.l ? past : 'אין');
    };
    box.onclick = async e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'up' || a === 'down') await NIHUL.give(ctx, [name], a === 'up' ? 1 : -1);
      if (a === 'rep') { linkList(); MZ.student(name); }
      if (a === 'nz') { d.close(); linkList(); return MIV.open({ who: name }); }
      if (a === 'tor') R.toranPoint(ctx, b.dataset.j, [name], +b.dataset.d || 1);
      if (a === 'ab') {
        NOCHECHUT.toggle(k, iso, NOCHECHUT.key(k), name); save(); liveAll();
      }
      if (a === 'bd') { d.close(); kitaSettings('bd'); return; }
      draw();
    };
    d.el.querySelector('[data-no]').onclick = d.close;
    draw();
  }

  /* ---------- קונפטי ---------- */
  function confetti(item) {
    setTimeout(() => {
      const el = board.querySelector('.w[data-id="' + item.id + '"]'); if (!el || el.querySelector('.conf')) return;
      const c = document.createElement('div'); c.className = 'conf';
      const col = ['#e0901a', '#2f80c9', '#2f9e6e', '#c0392b', '#b8892f', '#7b4bb7'];
      for (let i = 0; i < 40; i++) { const p = document.createElement('i'); p.style.cssText = `right:${K.rnd() * 100}%;background:${col[i % 6]};animation-delay:${K.rnd() * .8}s`; c.appendChild(p); }
      el.appendChild(c); setTimeout(() => c.remove(), 3000);
    }, 60);
  }

  /* ---------- קישורים: פתיחה על הלוח או בלשונית ---------- */
  let ovSeq = null;
  function fixUrl(u) {
    u = String(u || '').trim(); if (!u) return '';
    let m = /^https?:\/\/drive\.google\.com\/file\/d\/([\w-]+)/.exec(u); if (m) return 'https://drive.google.com/file/d/' + m[1] + '/preview';
    m = /^https?:\/\/docs\.google\.com\/(document|presentation|spreadsheets)\/d\/([\w-]+)/.exec(u); if (m) return 'https://docs.google.com/' + m[1] + '/d/' + m[2] + '/preview';
    if (/^(www\.|[\w-]+\.[a-z]{2,}\/?)/i.test(u) && !/^\//.test(u)) u = 'https://' + u;
    return u;
  }
  function openLink(l, seq, i, onMove) {
    if (!l || (!l.url && !l.f)) return K.toast('לקישור הזה עוד אין כתובת');
    if (l.how === 'tab' && !KVATZIM.isFile(l)) { window.open(l.url, '_blank', 'noopener'); if (seq) ovSeq = null; return; }
    ovSeq = seq ? { seq, i, onMove } : null;
    showOv(l);
  }
  function showOv(l) {
    $('ov').hidden = false; $('ovTitle').textContent = (l.icon ? l.icon + ' ' : '') + (l.name || '');
    const file = KVATZIM.isFile(l);
    $('ovLocal').hidden = !file; $('ovFrame').hidden = file; $('ovSwap').hidden = !file; $('ovTab').hidden = false;
    if (file) {
      const show = () => KVATZIM.mount($('ovLocal'), l, { onUrl: u => { $('ovTab').hidden = !u; $('ovTab').href = u || '#'; }, changed: save });
      $('ovFrame').src = 'about:blank'; show();
      $('ovSwap').onclick = async () => { if (await KVATZIM.replace(l)) { save(); renderBoard(); show(); } };
    } else { KVATZIM.clear($('ovLocal')); $('ovFrame').src = l.url; $('ovTab').href = l.url; }
    $('ovNav').hidden = !ovSeq;
    if (ovSeq) { $('ovCount').textContent = (ovSeq.i + 1) + ' / ' + ovSeq.seq.length; $('ovPrev').disabled = !ovSeq.i; $('ovNext').textContent = ovSeq.i < ovSeq.seq.length - 1 ? 'הבא ←' : 'סיום ✔'; }
  }
  function moveOv(d) {
    if (!ovSeq) return; const n = ovSeq.i + d;
    if (n >= ovSeq.seq.length) { closeOv(); return; }
    if (n < 0) return;
    ovSeq.i = n; if (ovSeq.onMove) ovSeq.onMove(n);
    const l = ovSeq.seq[n];
    if (l.how === 'tab' && !KVATZIM.isFile(l)) { window.open(l.url, '_blank', 'noopener'); showOv(Object.assign({}, l, { url: 'about:blank' })); return; }
    showOv(l);
  }
  function closeOv() { $('ov').hidden = true; $('ovFrame').src = 'about:blank'; KVATZIM.clear($('ovLocal')); ovSeq = null; liveAll(); }
  // כלי של האתר בגדול על הלוח (סידור ישיבה, קבוצות, תורנים...)
  function openTool(f) {
    const k = R.KLIM.find(x => x[0] === f);
    NIHUL.clearUndo();   // בכלי עצמו משנים את אותם נתונים, והביטול כבר לא מתאים
    linkList(); openLink({ name: k ? k[2] : '', icon: k ? k[1] : '', url: '/kelim/files/' + f + '.html', how: 'board' });
  }
  $('ovBack').onclick = closeOv; $('ovNext').onclick = () => moveOv(1); $('ovPrev').onclick = () => moveOv(-1);

  /* ---------- רשימת הדברים באתר (לבחירת קישור) ---------- */
  let SITE = null;
  function siteList() { if (!SITE) SITE = fetch('/kelim/pritim.json').then(r => r.json()).catch(() => []); return SITE; }

  /* ---------- הגדרות של רכיב ---------- */
  function settings(item) {
    if (!item) return;
    const def = T[item.t], c = item.c, work = clone(c);
    const d = K.dialog(`<h3>${def.icon} ${esc(def.name)}</h3><p class="muted small" style="margin-top:0">${esc(def.desc)}</p><div class="frm" id="sf"></div>
      <div class="acts"><button class="btn gold" data-ok>שמירה</button><button class="btn ghost" data-no>ביטול</button></div>`);
    d.el.classList.add('mid');
    if (def.prep) def.prep(work);
    const f = d.el.querySelector('#sf');
    const fields = (def.fields || []).concat([{ k: '_look', type: 'look' }]);
    function draw() {
      f.innerHTML = fields.filter(x => !x.show || x.show(work)).map(fieldHtml).join('');
      bindSpecial();
    }
    function fieldHtml(x) {
      const v = work[x.k];
      const lab = (t, inner, hint) => `<label class="f">${esc(t)}${hint ? `<small>${esc(hint)}</small>` : ''}${inner}</label>`;
      switch (x.type) {
        case 'text': return lab(x.label, `<input type="text" data-k="${x.k}" value="${esc(v || '')}" placeholder="${esc(x.ph || '')}">`, x.hint);
        case 'num': return lab(x.label, `<input type="number" data-k="${x.k}" value="${esc(v == null ? '' : v)}" min="0">`);
        case 'date': return lab(x.label, `<input type="date" data-k="${x.k}" value="${esc(v || '')}">`);
        case 'time': return lab(x.label, `<input type="time" data-k="${x.k}" value="${esc(v || '')}">`);
        case 'textarea': return lab(x.label, `<textarea data-k="${x.k}" rows="5">${esc(v || '')}</textarea>`, x.hint);
        case 'check': return `<label class="chk"><input type="checkbox" data-k="${x.k}" ${v ? 'checked' : ''}> ${esc(x.label)}</label>`;
        case 'select': return lab(x.label, `<select data-k="${x.k}">${x.opts.map(o => `<option value="${esc(o[0])}" ${String(v) === String(o[0]) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`);
        case 'moed': {
          const names = L ? [...new Set(L.moadim.filter(m => m.end >= I.iso(I.today())).map(m => m.name))] : [];
          return lab(x.label, `<select data-k="${x.k}"><option value="">המועד הקרוב, מה שיהיה</option>${names.map(n => `<option ${v === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`);
        }
        case 'sch': {
          const s = v || {}; const days = s.days || [];
          return `<div class="sec"><h4>⏰ מתי ההודעה מופיעה</h4><label class="chk"><input type="checkbox" data-sch="on" ${s.on ? 'checked' : ''}> רק בזמן שאני קובע (אחרת: תמיד)</label>
            <div ${s.on ? '' : 'hidden'} data-schbox><div class="two"><label class="f">מתאריך<input type="date" data-sch="from" value="${esc(s.from || '')}"></label><label class="f">עד תאריך<input type="date" data-sch="to" value="${esc(s.to || '')}"></label></div>
            <div class="two"><label class="f">משעה<input type="time" data-sch="t1" value="${esc(s.t1 || '')}"></label><label class="f">עד שעה<input type="time" data-sch="t2" value="${esc(s.t2 || '')}"></label></div>
            <div class="f" style="font-weight:700;font-size:15px">בימים (בלי סימון = כל יום)</div><div class="days">${R.WD.map((n, i) => `<label><input type="checkbox" data-schday="${i}" ${days.includes(i) ? 'checked' : ''}>${n}</label>`).join('')}</div>
            <p class="muted small">שדה ריק = בלי הגבלה. מחוץ לזמן, ההודעה לא מופיעה בלוח (בעריכה היא נראית חלשה).</p></div></div>`;
        }
        case 'bdlist': return '<div class="sec"><h4>🎂 ימי ההולדת של הכיתה</h4><p class="muted small" style="margin-top:0">הרשימה משותפת לכל הלוחות של הכיתה הזאת.</p><div data-bd></div></div>';
        case 'links': return `<div class="sec"><h4>${esc(x.label)}</h4><div data-links></div></div>`;
        case 'look': return `<div class="sec"><h4>🎨 מראה</h4>
          <label class="chk"><input type="checkbox" data-k="noTitle" ${work.noTitle ? 'checked' : ''}> בלי כותרת</label>
          ${work.noTitle ? '' : `<label class="f">הכותרת<input type="text" data-k="title" value="${esc(work.title || '')}" placeholder="${esc(def.title)}"></label>`}
          <div class="f" style="font-weight:700;font-size:15px">צבע</div><div class="colors">${R.COLORS.map(cc => `<button type="button" data-color="${cc[0]}" title="${cc[1]}" style="background:${cc[0]}" class="${(work.color || '#5a3414') === cc[0] ? 'on' : ''}"></button>`).join('')}</div>
          <label class="f">סגנון<select data-k="style">${R.STYLES.map(s => `<option value="${s[0]}" ${(work.style || 'card') === s[0] ? 'selected' : ''}>${s[1]}</option>`).join('')}</select></label>
          <label class="f">סוג הכתב<select data-k="ktav">${[['', 'כמו בכל הלוח'], ['dfus', 'דפוס']].concat(K.ktav.LIST.slice(1)).map(o => `<option value="${o[0]}" ${(work.ktav || '') === o[0] ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label></div>`;
      }
      return '';
    }
    function bindSpecial() {
      const bd = f.querySelector('[data-bd]'); if (bd) bdEditor(bd);
      const lk = f.querySelector('[data-links]'); if (lk) { const x = fields.find(y => y.type === 'links'); linksEditor(lk, work, x); }
    }
    f.addEventListener('input', e => {
      const t = e.target;
      if (t.dataset.k) { const x = fields.find(y => y.k === t.dataset.k) || {}; work[t.dataset.k] = t.type === 'checkbox' ? t.checked : x.type === 'num' ? (t.value === '' ? '' : +t.value) : t.value; if (t.type === 'checkbox' || t.tagName === 'SELECT') draw(); }
      if (t.dataset.sch) { work.sch = work.sch || {}; work.sch[t.dataset.sch] = t.type === 'checkbox' ? t.checked : t.value; if (t.dataset.sch === 'on') f.querySelector('[data-schbox]').hidden = !t.checked; }
      if (t.dataset.schday != null) { work.sch = work.sch || {}; const n = +t.dataset.schday, a = new Set(work.sch.days || []); t.checked ? a.add(n) : a.delete(n); work.sch.days = [...a].sort(); }
    });
    f.addEventListener('click', e => { const b = e.target.closest('[data-color]'); if (b) { work.color = b.dataset.color; draw(); } });
    draw();
    d.el.querySelector('[data-ok]').onclick = () => {
      Object.keys(c).forEach(k => delete c[k]); Object.assign(c, work);
      if (item.t === 'shiur') c.cur = Math.min(+c.cur || 0, Math.max(0, (c.items || []).length - 1));
      save(); d.close(); renderBoard();
    };
    d.el.querySelector('[data-no]').onclick = () => { d.close(); renderBoard(); };
  }

  /* ---------- עורך ימי הולדת ---------- */
  function bdEditor(box) {
    const k = kita(); k.bd = k.bd || [];
    const P = I.parts(I.today());
    box.innerHTML = `<div class="lst"><div class="li"><input type="text" class="grow" placeholder="שם התלמיד" data-n list="ks-names"><datalist id="ks-names">${(K.lists.of(listName()) || { names: [] }).names.map(n => `<option value="${esc(n)}">`).join('')}</datalist><select data-d>${Array.from({ length: 30 }, (_, i) => `<option value="${i + 1}">${I.gim(i + 1)}</option>`).join('')}</select><select data-m>${I.MONTHS.map(m => `<option>${m}</option>`).join('')}</select><button class="btn sm" type="button" data-add>➕</button></div></div><div class="lst" data-l style="margin-top:6px"></div>`;
    if (P) { box.querySelector('[data-d]').value = P.day; box.querySelector('[data-m]').value = P.month; }
    const draw = () => { box.querySelector('[data-l]').innerHTML = k.bd.length ? k.bd.map((b, i) => `<div class="li"><b class="grow">${esc(b.name)}</b><span class="muted">${I.gim(b.day)} ${esc(b.month)}</span><button type="button" class="btn ghost sm ico" data-del="${i}" title="מחיקה">🗑</button></div>`).join('') : '<p class="muted small">עדיין אין ימי הולדת ברשימה.</p>'; };
    const add = () => {
      const n = box.querySelector('[data-n]'), name = n.value.trim(); if (!name) return n.focus();
      k.bd.push({ name, day: +box.querySelector('[data-d]').value, month: box.querySelector('[data-m]').value });
      k.bd.sort((a, b) => I.MONTHS.indexOf(a.month) - I.MONTHS.indexOf(b.month) || a.day - b.day);
      save(); n.value = ''; n.focus(); draw();
    };
    box.querySelector('[data-add]').onclick = add;
    box.querySelector('[data-n]').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
    box.addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (!b) return; k.bd.splice(+b.dataset.del, 1); save(); draw(); });
    draw();
  }

  /* ---------- עורך קישורים ---------- */
  function linksEditor(box, work, x) {
    work.items = work.items || [];
    const L2 = work.items;
    if (x.one && !L2.length) L2.push({ name: '', url: '', how: 'board' });
    const draw = () => {
      box.innerHTML = `<div class="lst">${L2.map((l, i) => `<div class="li" data-i="${i}" style="flex-direction:column;align-items:stretch">
          <div class="row">${x.seq ? `<b>${i + 1}.</b>` : ''}<input type="text" style="width:54px;text-align:center" data-f="icon" value="${esc(l.icon || '')}" placeholder="🙂" title="סמל (לא חובה)" maxlength="4">
            <input type="text" class="grow" data-f="name" value="${esc(l.name || '')}" placeholder="השם על הכפתור">
            ${x.one ? '' : `<button type="button" class="btn ghost sm ico" data-a="up" title="למעלה" ${i ? '' : 'disabled'}>⬆</button><button type="button" class="btn ghost sm ico" data-a="down" title="למטה" ${i < L2.length - 1 ? '' : 'disabled'}>⬇</button><button type="button" class="btn ghost sm ico" data-a="del" title="מחיקה">🗑</button>`}</div>
          ${!x.one && KVATZIM.isFile(l) ? `<div class="row"><span class="grow kv-n">📂 <bdi${KVATZIM.isPath(l.url) ? ' dir="ltr"' : ''}>${esc(l.url || l.f.n)}</bdi></span>
            <button type="button" class="btn sm" data-a="file">להחליף קובץ</button><button type="button" class="btn ghost sm" data-a="test">👁️ בדיקה</button><button type="button" class="btn ghost sm" data-a="nofile" title="במקום הקובץ: כתובת או דף מהאתר">🔗 קישור במקום</button></div>`
            : `<div class="row"><input type="text" class="grow" dir="ltr" data-f="url" value="${esc(l.url || '')}" placeholder="כתובת, או בוחרים מהאתר ←">
            <button type="button" class="btn sm" data-a="pick">🔍 מהאתר</button>${x.one ? '' : '<button type="button" class="btn sm" data-a="file" title="מצגת, PDF, תמונה, סרטון או הקלטה ששמורים במחשב">📂 מהמחשב</button>'}<button type="button" class="btn ghost sm" data-a="test">👁️ בדיקה</button></div>`}
          ${x.one || KVATZIM.isFile(l) ? '' : `<div class="row"><span class="small">נפתח:</span><select data-f="how"><option value="board" ${l.how !== 'tab' ? 'selected' : ''}>על הלוח (עם כפתור חזרה)</option><option value="tab" ${l.how === 'tab' ? 'selected' : ''}>בלשונית חדשה</option></select></div>`}
          <div data-pk></div></div>`).join('')}</div>
        ${x.one ? '' : `<button type="button" class="btn sm" data-a="add" style="margin-top:6px">➕ ${x.seq ? 'עוד שלב' : 'עוד כפתור'}</button> <button type="button" class="btn sm" data-a="files" style="margin-top:6px">📂 כמה קבצים מהמחשב</button>
        <p class="note-ok" style="margin-top:8px">📂 <b>קובץ מהמחשב:</b> מצגת פאוורפוינט, PDF, תמונה, סרטון, הקלטה או דף אינטרנט נפתחים ישר על הלוח. במצגת אין הנפשות (כל שקופית מופיעה שלמה). מסמך וורד נפתח בתוכנה שלו, ואם שומרים אותו כ־PDF הוא נפתח על הלוח. ${KVATZIM.OFF ? '' : 'הקובץ נשאר במחשב שלכם ולא עולה לאתר. '}במחשב אחר בוחרים את הקובץ שם פעם אחת${KVATZIM.OFF ? ' (קובץ שנמצא בתיקייה של כלי המורה עובד בכל מחשב)' : ''}.</p>`}
        <p class="note-warn" style="margin-top:8px">💡 דפים מהאתר הזה, ומצגות וקבצים מגוגל דרייב, נפתחים טוב על הלוח. הרבה אתרים אחרים לא מרשים להכניס אותם לתוך דף אחר, ואז רואים חלון ריק. גם בנטפרי כל אתר נבדק בנפרד. לכן כדאי ללחוץ "👁️ בדיקה" על כל קישור חיצוני. אם החלון בבדיקה ריק או חסום, בוחרים "בלשונית חדשה".</p>`;
    };
    draw();
    box.addEventListener('input', e => {
      const r = e.target.closest('[data-i]'), fk = e.target.dataset.f; if (!r || !fk) return;
      const l = L2[+r.dataset.i]; l[fk] = fk === 'url' ? e.target.value.trim() : e.target.value;
    });
    box.addEventListener('change', e => { const r = e.target.closest('[data-i]'); if (r && e.target.dataset.f === 'url') { const l = L2[+r.dataset.i]; if (!x.one && KVATZIM.isPath(l.url)) { KVATZIM.fromPath(l); draw(); if (!KVATZIM.OFF) K.toast('הדפדפן לא מרשה לאתר לפתוח לפי נתיב. לוחצים "להחליף קובץ" ובוחרים את הקובץ פעם אחת'); return; } l.url = fixUrl(l.url); e.target.value = l.url; } });
    box.addEventListener('click', async e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'add') { L2.push({ name: '', url: '', how: 'board' }); draw(); const ins = box.querySelectorAll('[data-f=name]'); ins[ins.length - 1].focus(); return; }
      if (b.dataset.a === 'files') { const add = await KVATZIM.pick(true); if (add.length) { L2.push(...add); draw(); } return; }
      const r = b.closest('[data-i]'); if (!r) return; const i = +r.dataset.i, l = L2[i];
      if (b.dataset.a === 'del') { L2.splice(i, 1); draw(); }
      if (b.dataset.a === 'up' && i) { [L2[i - 1], L2[i]] = [L2[i], L2[i - 1]]; draw(); }
      if (b.dataset.a === 'down' && i < L2.length - 1) { [L2[i + 1], L2[i]] = [L2[i], L2[i + 1]]; draw(); }
      if (b.dataset.a === 'file' && await KVATZIM.replace(l)) draw();
      if (b.dataset.a === 'nofile') { delete l.f; l.url = ''; draw(); }
      if (b.dataset.a === 'test') testLink(l, draw);
      if (b.dataset.a === 'pick') {
        const pk = r.querySelector('[data-pk]');
        if (pk.innerHTML) { pk.innerHTML = ''; return; }
        pk.innerHTML = '<input type="text" placeholder="מחפשים לפי שם: משנה, תפזורת, חנוכה..." style="width:100%;margin-top:6px"><div class="picker"><p class="muted small" style="padding:6px">טוען...</p></div>';
        const list = await siteList(), inp = pk.querySelector('input'), box2 = pk.querySelector('.picker');
        const show = () => { const q = inp.value.trim(); const m = list.filter(p => !q || p.t.includes(q)).slice(0, 60); box2.innerHTML = m.length ? m.map((p, j) => `<button type="button" data-j="${list.indexOf(p)}">${esc(p.i || '')} ${esc(p.t)} <span class="muted small">· ${esc(p.k)}</span></button>`).join('') : '<p class="muted small" style="padding:6px">לא נמצא.</p>'; };
        inp.oninput = show; show(); inp.focus();
        box2.onclick = ev => {
          const pb = ev.target.closest('[data-j]'); if (!pb) return; const p = list[+pb.dataset.j];
          l.url = p.u; if (!l.name) l.name = p.t; if (!l.icon && p.i) l.icon = p.i; l.how = 'board'; draw();
        };
      }
    });
  }
  function testLink(l, changed) {
    if (KVATZIM.isFile(l)) {
      const d = K.dialog(`<h3>👁️ בדיקה: ${esc(l.name || '')}</h3><div class="ks-local test-frame"></div><div class="acts"><button class="btn ghost" data-no>סגירה</button></div>`), box = d.el.querySelector('.ks-local');
      d.el.classList.add('wide'); d.el.querySelector('[data-no]').onclick = () => { KVATZIM.clear(box); d.close(); };
      return KVATZIM.mount(box, l, { changed });
    }
    if (!l.url) return K.toast('כותבים קודם כתובת');
    const d = K.dialog(`<h3>👁️ בדיקה: ${esc(l.name || l.url)}</h3><iframe class="test-frame" src="${esc(l.url)}" title="בדיקה"></iframe>
      <p class="note-ok">רואים כאן את הדף? מעולה, אפשר לפתוח אותו על הלוח.</p><p class="note-warn">החלון ריק, כתוב שהדף חסום, או שיש הודעת שגיאה? האתר לא מרשה להציג אותו בתוך דף אחר, או שהוא חסום בסינון. אז בוחרים "בלשונית חדשה".</p>
      <div class="acts"><button class="btn ghost" data-no>סגירה</button></div>`);
    d.el.classList.add('wide'); d.el.querySelector('[data-no]').onclick = d.close;
  }

  /* ---------- הגדרות הכיתה ---------- */
  $('setBtn').onclick = () => kitaSettings();
  $('nihulBtn').onclick = () => NIHUL.panel(ctx);
  $('undoBtn').onclick = () => NIHUL.doUndo(ctx);
  function kitaSettings(tab) {
    const k = kita();
    const TABS = [['kita', '🏫 הכיתה'], ['talmidim', '👦 התלמידים'], ['sched', '🗓️ סדר יום קבוע'], ['noch', '✅ נוכחות'], ['bd', '🎂 ימי הולדת'], ['log', '📝 יומן'], ['share', '📤 שיתוף']];
    const d = K.dialog(`<h3>⚙️ הגדרות: ${esc(k.name)}</h3><div class="tabs2">${TABS.map(t => `<button data-tab="${t[0]}">${t[1]}</button>`).join('')}</div><div id="kt" class="frm"></div><div class="acts"><button class="btn gold" data-no>סגירה</button></div>`);
    d.el.classList.add('mid');
    const box = d.el.querySelector('#kt');
    const go = t => { tab = t; linking = t === 'talmidim'; d.el.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === t)); d.el.classList.toggle('wide', t === 'noch'); box.onclick = box.oninput = null; PANES[t](box, d); };
    d.el.querySelector('.tabs2').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); };
    d.el.querySelector('[data-no]').onclick = () => { linking = false; d.close(); render(); };
    go(tab || 'kita');
  }
  const PANES = {
    kita(box, d) {
      const k = kita(), n = Object.keys(S.kitot).length;
      box.innerHTML = `<label class="f">שם הכיתה<input type="text" data-name value="${esc(k.name)}"></label>
        <p class="muted small" style="margin:0">לכל כיתה יש לוח משלה. מחליפים כיתה בתיבה שלמעלה, ליד הכותרת.</p>
        <div class="row"><button class="btn sm" data-a="new">➕ כיתה חדשה</button><button class="btn ghost sm" data-a="pages">🗂️ הדפים של הלוח</button>${n > 1 ? '<button class="btn ghost sm" data-a="del">🗑 מחיקת הכיתה הזאת</button>' : ''}</div>`;
      box.querySelector('[data-name]').oninput = e => { k.name = e.target.value.trim() || 'הכיתה שלי'; save(); renderHead(); d.el.querySelector('h3').textContent = '⚙️ הגדרות: ' + k.name; };
      box.onclick = e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        if (b.dataset.a === 'new') { d.close(); newKitaDlg(); }
        if (b.dataset.a === 'pages') { d.close(); pagesDlg(); }
        if (b.dataset.a === 'del') {
          if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'בטוח? הלוח, ימי ההולדת, הנוכחות והיומן של הכיתה יימחקו. לחיצה נוספת = מחיקה'; return; }
          delete S.kitot[S.cur]; S.cur = Object.keys(S.kitot)[0]; pageId = kita().main; save(); d.close(); render();
        }
      };
    },
    talmidim(box, d) {
      box.innerHTML = `<p class="muted small" style="margin:0">רשימת התלמידים של "${esc(kita().name)}". אותה רשימה משמשת את כל הכלים באתר: "מי עונה?", גלגל ההגרלות, הקבוצות, סידור הישיבה, התורנים ולוח הנקודות.</p>
        <div class="klist" data-l></div>
        <div class="sec"><h4>👤 כרטיס לכל ילד</h4><p class="muted small" style="margin-top:0">יום הולדת, מקום ישיבה, קבוצה, תורנות, נקודות ונוכחות.</p><div class="chips" data-names></div></div>
        <div class="sec"><h4>🛠️ לסדר את הכיתה</h4><div class="row">${['sidur-yeshiva', 'kvutzot', 'toranim', 'nekudot'].map(f => { const k = R.KLIM.find(x => x[0] === f); return `<button class="btn sm" data-tool="${f}">${k[1]} ${esc(k[2])}</button>`; }).join('')}</div>
        <p class="muted small" style="margin:0">מה שמסדרים שם מופיע לבד ברכיבים "🪑 מפת הכיתה", "👥 קבוצות", "🧹 התורנים של השבוע" ו"🥇 המקומות הראשונים".</p></div>`;
      K.mountLists(box.querySelector('[data-l]'));
      const nb = box.querySelector('[data-names]');
      const drawNames = () => {
        if (!nb.isConnected) return;
        const N = K.lists.names;
        nb.innerHTML = N.length ? N.map(n => `<button class="btn ghost sm" data-card="${esc(n)}">👤 ${esc(n)}</button>`).join('') : '<span class="muted small">עדיין אין שמות ברשימה. מקלידים אותם למעלה, שם אחד בכל שורה.</span>';
      };
      K.lists.on(drawNames); drawNames();
      box.onclick = e => {
        const c = e.target.closest('[data-card]'); if (c) return card(c.dataset.card);
        const t = e.target.closest('[data-tool]'); if (t) { linking = false; d.close(); render(); openTool(t.dataset.tool); }
      };
    },
    noch(box) { NOCHECHUT.pane(box, ctx); },
    sched(box) {
      const k = kita(); k.sched = k.sched || [];
      const pages = k.pages;
      const draw = () => {
        box.innerHTML = `<p class="muted small" style="margin:0">סדר היום הקבוע: השיעורים, התפילה וההפסקות. הרכיב "🗓️ סדר היום" מראה את כל היום, ו"🔔 מערכת שעות" מראה רק מה עכשיו ומה אחר כך. שינוי שהוא רק להיום עושים בלחיצה על "סדר היום" שבלוח.</p>${SEDER.changed(k) ? '<p class="note-warn" style="margin:0">היום יש שינוי בסדר, ולכן מה שמשנים כאן יופיע בלוח ממחר. <button class="btn sm" data-a="back">↺ לבטל את השינוי של היום</button></p>' : ''}
          <div class="lst">${k.sched.map((r, i) => `<div class="li" data-i="${i}" style="flex-direction:column;align-items:stretch"><div class="row">
            <input type="time" data-f="from" value="${esc(r.from || '')}" title="מתחיל"> עד <input type="time" data-f="to" value="${esc(r.to || '')}" title="נגמר">
            <input type="text" class="grow" data-f="name" value="${esc(r.name || '')}" placeholder="שם: תפילה, חומש, הפסקה...">
            <button class="btn ghost sm ico" data-a="del" title="מחיקה">🗑</button></div>
            <div class="row"><span class="small">בימים:</span><div class="days">${R.WD.slice(0, 6).map((n, j) => `<label><input type="checkbox" data-day="${j}" ${!r.days || !r.days.length || r.days.includes(j) ? 'checked' : ''}>${n}</label>`).join('')}</div></div>
            <label class="chk small" style="margin:0"><input type="checkbox" data-noch ${NOCHECHUT.counts(r) ? 'checked' : ''}> ✅ רושמים נוכחות בשיעור הזה</label>
            <div class="row"><span class="small">להעביר את הלוח לדף:</span><select data-f="page"><option value="">לא להחליף דף</option>${pages.map(p => `<option value="${p.id}" ${r.page === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div></div>`).join('')}</div>
          <div class="row"><button class="btn sm" data-a="add">➕ עוד שיעור</button><button class="btn ghost sm" data-a="sort">⇅ לסדר לפי השעה</button></div>
          <div class="sec"><label class="chk"><input type="checkbox" data-o="bell" ${k.bell !== false ? 'checked' : ''}> 🔔 צלצול כשכל שיעור נגמר</label>
          <label class="chk"><input type="checkbox" data-o="auto" ${k.auto ? 'checked' : ''}> 🔄 להחליף דף לבד בתחילת כל שיעור (לפי מה שנבחר למעלה)</label>
          <p class="muted small" style="margin:0">כך עושים "מצבי מסך": למשל דף "בוקר" בתפילה, דף "שיעור" בזמן הלימוד ודף "סוף היום" בשיעור האחרון. בזמן עריכה הלוח לא מחליף דף לבד.</p></div>`;
      };
      draw();
      box.oninput = e => {
        const t = e.target;
        if (t.dataset.o) { k[t.dataset.o] = t.checked; save(); return; }
        const r = t.closest('[data-i]'); if (!r) return; const row = k.sched[+r.dataset.i];
        if (t.dataset.f) row[t.dataset.f] = t.value;
        if (t.dataset.noch != null) row.noch = t.checked;
        else if (row.noch == null) r.querySelector('[data-noch]').checked = NOCHECHUT.counts(row);
        if (t.dataset.day != null) { const all = [...r.querySelectorAll('[data-day]')]; const on = all.filter(x => x.checked).map(x => +x.dataset.day); row.days = on.length === all.length ? [] : on; }
        save();
      };
      box.onclick = e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        if (b.dataset.a === 'add') { const last = k.sched[k.sched.length - 1]; const from = last && last.to || '08:00'; const m = R.mins(from) + 45; k.sched.push({ from, to: String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), name: '', days: [], page: '' }); }
        if (b.dataset.a === 'back') delete k.shinui;
        if (b.dataset.a === 'sort') k.sched.sort((a, c) => (R.mins(a.from) || 0) - (R.mins(c.from) || 0));
        if (b.dataset.a === 'del') k.sched.splice(+b.closest('[data-i]').dataset.i, 1);
        save(); draw();
      };
    },
    bd(box) { box.innerHTML = '<p class="muted small" style="margin:0">ביום ההולדת מופיעה ברכה גדולה ברכיב "🎂 ימי הולדת".</p><div data-bd></div>'; bdEditor(box.querySelector('[data-bd]')); },
    log(box) {
      const k = kita(), keys = Object.keys(k.log || {}).sort().reverse();
      const txt = keys.map(x => I.text(new Date(x + 'T12:00:00')) + ': ' + k.log[x]).join('\n');
      box.innerHTML = `<p class="muted small" style="margin:0">כל מה שנכתב ברכיב "📝 מה למדנו היום". אפשר להעתיק, למשל לדף קשר להורים.</p>
        ${keys.length ? `<div class="row"><a class="btn sm" href="/kelim/daf-kesher/" target="_blank">📰 לדף הקשר להורים</a><button class="btn sm" data-copy>📋 העתקת הכל</button></div><div class="lst">${keys.map(x => `<div class="log-day"><b>${esc(I.text(new Date(x + 'T12:00:00')))}</b><div>${esc(k.log[x]).replace(/\n/g, '<br>')}</div></div>`).join('')}</div>` : '<p class="muted">היומן עדיין ריק.</p>'}`;
      const c = box.querySelector('[data-copy]'); if (c) c.onclick = () => { navigator.clipboard.writeText(txt).then(() => K.toast('הועתק'), () => K.toast('לא הצלחתי להעתיק')); };
    },
    share(box, d) {
      box.innerHTML = `<p style="margin:0">שומרים את הסידור של הלוח בקובץ, ושולחים אותו למורה אחר. הוא פותח את הקובץ כאן, והלוח נכנס אצלו ככיתה חדשה.</p>
        <label class="chk"><input type="checkbox" data-priv> לצרף גם את ימי ההולדת, היומן, הנוכחות, ההערות והפתקים למורה (בדרך כלל לא צריך, כשמשתפים מורה אחר)</label>
        <div class="row"><button class="btn gold" data-a="out">📤 שמירה בקובץ</button><button class="btn" data-a="in">📥 פתיחת קובץ של לוח</button></div><input type="file" accept=".json,application/json" hidden data-file>
        <p class="muted small" style="margin:0">הקובץ שומר גם גיבוי. כדי לפתוח את אותו לוח בבית ובכיתה: ☁️ כניסה לענן, בסרגל שלמטה, בשני המחשבים ועם אותו קוד.</p>`;
      box.onclick = e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        if (b.dataset.a === 'out') {
          const k = clone(kita());
          delete k.list; delete k.shinui;
          // קובץ מהמחשב: מורה אחר יבחר אותו אצלו. הנתיב (שיש בו לפעמים שם פרטי) לא יוצא
          k.pages.forEach(p => p.items.forEach(x => (x.c.items || []).forEach(l => { if (KVATZIM.isFile(l)) { if (!l.f) KVATZIM.fromPath(l); l.url = ''; } })));
          if (!box.querySelector('[data-priv]').checked) { k.bd = []; k.log = {}; k.absent = {}; k.noch = {}; k.notes = {}; k.pages.forEach(p => p.items.forEach(x => { if (x.t === 'petek') x.c.text = ''; })); }
          const blob = new Blob([JSON.stringify({ otzar: 'kita-shelanu', v: 2, kita: k }, null, 1)], { type: 'application/json' });
          const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'לוח - ' + k.name.replace(/[\\/:*?"<>|]/g, '') + '.json'; document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        }
        if (b.dataset.a === 'in') box.querySelector('[data-file]').click();
      };
      box.querySelector('[data-file]').onchange = async e => {
        const file = e.target.files[0]; if (!file) return;
        try {
          const j = JSON.parse(await file.text());
          if (!j || j.otzar !== 'kita-shelanu' || !j.kita || !Array.isArray(j.kita.pages)) throw 0;
          const k = j.kita; k.pages = k.pages.filter(p => p && Array.isArray(p.items)); if (!k.pages.length) throw 0;
          k.pages.forEach(p => { p.items = p.items.filter(x => x && T[x.t]); p.items.forEach(x => { x.c = Object.assign(clone(T[x.t].def), x.c || {}); }); });
          k.name = String(k.name || 'לוח מקובץ'); k.bd = k.bd || []; k.sched = k.sched || []; k.log = k.log || {}; k.absent = k.absent || {}; k.noch = k.noch || {}; k.notes = k.notes || {}; k.list = listName();
          if (!k.pages.some(p => p.id === k.main)) k.main = k.pages[0].id;
          let name = k.name, n = 2; while (Object.values(S.kitot).some(x => x.name === name)) name = k.name + ' ' + n++;
          k.name = name; const id = uid(); S.kitot[id] = k; S.cur = id; pageId = k.main; save(); d.close(); render(); K.toast('הלוח נפתח: ' + name);
        } catch (er) { K.toast('הקובץ הזה לא נשמר מ"לוח דיגיטלי לכיתה"'); }
      };
    }
  };

  /* ---------- שעון פנימי: רענון, צלצול, החלפת דף ---------- */
  let lastDay = I.iso(I.today()), lastNoch = NOCHECHUT.key(kita()), lastRow = rowKey(), lastAutoRow = autoKey();
  function rowKey() { const r = R.nowRow(kita()).cur; return r ? r.from + r.to + r.name : ''; }
  function autoKey() { const r = R.nowRow(kita()).cur; return r && r.page ? r.from + r.page : ''; }
  // הסדר השתנה ביד: בלי צלצול ובלי לקפוץ לדף אחר, רק מראים את החדש
  function dayChanged() { lastRow = rowKey(); lastAutoRow = autoKey(); lastNoch = NOCHECHUT.key(kita()); liveAll(); page().items.forEach(x => { if (T[x.t] && T[x.t].tick === 'min') drawItem(x); }); }
  setInterval(() => {
    const day = I.iso(I.today());
    if (day !== lastDay) { lastDay = day; renderBoard(); return; }
    const p = page();
    p.items.forEach(x => { if (T[x.t] && T[x.t].tick === 'sec') drawItem(x); });
  }, 1000);
  setInterval(() => {
    const k = kita(), now = R.nowRow(k), key = rowKey();
    if (key !== lastRow) {
      const prev = lastRow; lastRow = key;
      if (prev && k.bell !== false) { K.snd.bell(); K.toast('🔔 השיעור נגמר'); }
    }
    // התחיל שיעור חדש: הנוכחות עוברת אליו
    const nk = NOCHECHUT.key(k); if (nk !== lastNoch) { lastNoch = nk; liveAll(); }
    const ak = autoKey();
    if (k.auto && ak && ak !== lastAutoRow && mode !== 'edit' && $('ov').hidden) { lastAutoRow = ak; if (now.cur.page !== page().id) goPage(now.cur.page); }
    else if (!ak) lastAutoRow = '';
    page().items.forEach(x => { if (T[x.t] && T[x.t].tick === 'min') drawItem(x); });
  }, 20000);

  /* ---------- התחלה ---------- */
  K.soundButton($('sound'));
  new ResizeObserver(() => { sizeBoard(); refitAll(); }).observe(wrap);
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(refitAll); document.fonts.addEventListener('loadingdone', refitAll); }
  // בפתיחה: אם יש מערכת שעות עם החלפת דף, פותחים את הדף של השיעור הנוכחי
  (function () { const k = kita(), r = R.nowRow(k).cur; if (k.auto && r && r.page && k.pages.some(p => p.id === r.page)) pageId = r.page; })();
  linkList();
  sizeBoard(); setMode('free');
  // נקודות שחיכו מפעם קודמת: שולחים עכשיו (ואם חסרה סיסמה, הסימן בראש הלוח מבקש אותה)
  if (K.points.pending()) K.points.flush();
})();
