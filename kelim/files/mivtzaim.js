// מבצעים: על מה אפשר לנצל נקודות, כמה זה עולה, ומי כבר ניצל. משותף ללוח הנקודות, ללוח הדיגיטלי ולדף הקשר.
// צריך לפניו: klei.js, ivri.js, excel.js, mitztayen.js
//
// נשמר:
//   ב-MZ.look (המיומנויות והמראה, גם בענן): 'miv:'+רשימה = [{ id, ic, name, n: כמה נקודות, sk: [מיומנויות] (ריק = כל הנקודות), until: תאריך אחרון, lim: '' | 'w' פעם בשבוע | '1' פעם אחת, off }]
//                                            'mivs:'+רשימה = { title, self: גם תלמיד מנצל מהדף, area: להוריד גם באזור התלמיד, theme }
//   ב-otzar_mivtzaim_v1 (גם בענן, יחד עם הנקודות): { רשימה: { log: [{ id, at, d, who, g: 1 לקבוצה, mid, ic, name, n, m: { מיומנות: כמה }, area, ok: כבר קיבל }],
//                                            zero: { s: { at, d, base: { שם: { מיומנות: כמה } } }, g: { at } } } }   zero = האיפוס האחרון של הלוח
//
// ניצול מוריד מהנקודות שבלוח, אבל לא מהיומן (K.yoman): מי שניצל לא יורד מ"מצטייני השבוע".
window.MIV = (function () {
  'use strict';
  const { esc, store, lists } = K, I = window.IVRI, P = K.points, KEY = 'otzar_mivtzaim_v1', LK = 'otzar_nekudot_look_v1';
  const uid = () => Date.now().toString(36) + Math.floor(K.rnd() * 1e4).toString(36);
  const { nPts } = MZ, pos = v => Math.max(0, +v || 0), day = s => new Date(s + 'T12:00:00');
  const ICONS = ['🎁', '🪑', '🎵', '⏰', '📝', '📚', '🍭', '🥤', '🍎', '✏️', '🖍️', '🎈', '⚽', '🎲', '🧩', '🏆', '🎟️', '🚌', '🌳', '🔑', '💎', '🕯️', '📖', '⭐'];
  const READY = [['🪑', 'בחירת מקום ישיבה ליום', 10], ['🎵', 'בחירת ניגון לכיתה', 8], ['🔑', 'עוזר המורה ליום אחד', 15], ['⏰', 'חמש דקות הפסקה נוספות', 15], ['📝', 'פטור משיעורי בית ליום אחד', 20], ['🎁', 'הפתעה מהמורה', 25]];

  /* ---------- הנתונים ---------- */
  const all = list => MZ.look.get('miv:' + (list || lists.name), []);
  const put = (a, list) => { MZ.look.set('miv:' + (list || lists.name), a); fire(); };
  const set = list => Object.assign({ title: 'על מה אפשר לנצל נקודות?', self: true, area: false, theme: 'klaf' }, MZ.look.get('mivs:' + (list || lists.name), {}));
  const setSet = (p, list) => { MZ.look.set('mivs:' + (list || lists.name), Object.assign(set(list), p)); fire(); };
  const over = p => !!p.until && p.until < K.isoToday();
  const active = list => all(list).filter(p => !p.off && !over(p) && p.name.trim());
  const db = list => { const r = store.get(KEY, {})[list || lists.name] || {}; return { log: r.log || [], zero: r.zero || {} }; };
  const saveDb = (list, r) => { const D = store.get(KEY, {}); D[list] = r; store.set(KEY, D); };
  // מי ניצל בין שני תאריכים, מהישן לחדש
  const log = (list, from, to) => db(list).log.filter(e => (!from || e.d >= from) && (!to || e.d <= to));
  // הניצולים מאז האיפוס האחרון של הלוח
  function live(kind, list) { const r = db(list), z = (r.zero[kind] || {}).at || 0; return r.log.filter(e => !!e.g === (kind === 'g') && e.at > z); }
  function used(kind, list) { const U = {}; live(kind, list).forEach(e => { U[e.who] = (U[e.who] || 0) + e.n; }); return U; }

  // כמה נקודות יש עכשיו לכל אחד, ומאיזו מיומנות: { שם: { n, by: { מיומנות: כמה } } }
  function wallets(kind, list) {
    list = list || lists.name;
    const sc = (P.all()[kind] || {})[list] || {}, W = {};
    let by = {};
    if (kind === 'g') by = JSON.parse(JSON.stringify(MZ.gSkills(list)));   // נקודות הקבוצות נשמרות כבר אחרי הניצול
    else {
      const z = db(list).zero.s || {}; by = MZ.sums(list, z.d || '0000-00-00', '9999-99-99');
      const sub = (n, m) => { const t = by[n]; if (t) Object.keys(m || {}).forEach(k => { t[k] = (t[k] || 0) - m[k]; }); };
      Object.keys(z.base || {}).forEach(n => sub(n, z.base[n]));
      live('s', list).forEach(e => sub(e.who, e.m));
    }
    names(kind, list).forEach(n => {
      const s = pos(sc[n]), b = {}; let left = s;
      // מה שלא רשום על מיומנות (נקודות ישנות, או נקודה כללית) נחשב נקודה כללית
      Object.keys(by[n] || {}).filter(k => k !== '_' && by[n][k] > 0).forEach(k => { const v = Math.min(left, by[n][k]); if (v) { b[k] = v; left -= v; } });
      if (left) b._ = left;
      W[n] = { n: s, by: b };
    });
    return W;
  }
  const groups = list => ((store.get('otzar_kvutzot_v1', {}).last || {})[list || lists.name]) || [];
  const names = (kind, list) => kind === 'g' ? groups(list).map(g => g.name) : ((lists.of(list || lists.name) || {}).names || []);
  const can = (w, p) => p.sk && p.sk.length ? p.sk.reduce((a, k) => a + (w.by[k] || 0), 0) : w.n;
  // האם אפשר לנצל עכשיו: '' = כן, אחרת למה לא
  function why(w, p, kind, who, list) {
    if (p.lim) {
      const from = p.lim === 'w' ? MZ.week(0)[0] : '';
      if (log(list, from).some(e => e.mid === p.id && e.who === who && !!e.g === (kind === 'g'))) return p.lim === 'w' ? 'כבר ניצל השבוע' : 'כבר ניצל';
    }
    const a = w ? can(w, p) : 0;
    return a >= p.n ? '' : p.n - a === 1 ? 'חסרה נקודה אחת' : 'חסרות ' + (p.n - a) + ' נקודות';
  }
  // כל מיומנות בנפרד, כדי שהתרגום לאנגלית יכיר את השם
  const scopeH = p => (p.sk || []).map(k => MZ.skillOf(k)).map(s => `<span>${esc(s.ic + ' ' + s.name)}</span>`).join(', ');

  /* ---------- הניצול עצמו ---------- */
  function redeem(kind, who, p) {
    const list = lists.name, w = wallets(kind, list)[who]; if (!w || why(w, p, kind, who, list)) return false;
    // מאיפה יורד: קודם נקודות כלליות, ואחר כך מהמיומנות שיש בה הכי הרבה
    const m = {}; let left = p.n;
    Object.keys(w.by).filter(k => !(p.sk && p.sk.length) || p.sk.includes(k)).sort((a, b) => (b === '_') - (a === '_') || w.by[b] - w.by[a]).forEach(k => { const v = Math.min(left, w.by[k]); if (v > 0) { m[k] = v; left -= v; } });
    const e = { id: uid(), at: Date.now(), d: K.isoToday(), who, mid: p.id || '', ic: p.ic || '🎁', name: p.name, n: p.n, m };
    if (kind === 'g') e.g = 1;
    if (set(list).area) e.area = 1;
    const r = db(list), old = I.iso(I.addDays(I.today(), -400)); r.log = r.log.filter(x => x.d >= old).concat(e); saveDb(list, r);
    move(list, e, -1); area(list, e, -1);
    MZ.big({ who: [{ name: who, img: MZ.img.of(who, kind === 'g' ? 'g' : 'p', list), ic: MZ.symMap(kind, list)[who] || '' }], title: 'איזה יופי!', line: (e.g ? 'ניצלה ' : 'ניצל ') + nPts(p.n) + (e.g ? ' וקיבלה' : ' וקיבל'), what: p.name, ic: e.ic });
    P.fire(); fire();
    if (api.done) api.done('ניצול של ' + who, () => cancel(list, e.id));
    return true;
  }
  // d = -1 מוריד מהלוח, 1 מחזיר
  function move(list, e, d) {
    const S = P.all(), k = e.g ? 'g' : 's', sc = (S[k] = S[k] || {})[list] = S[k][list] || {};
    sc[e.who] = Math.max(0, (sc[e.who] || 0) + d * e.n); P.save(S);
    if (!e.g) return;
    const G = Object.assign({}, MZ.gSkills(list)), r = G[e.who] = Object.assign({}, G[e.who]);
    Object.keys(e.m).forEach(m => { if (m === '_') return; r[m] = (r[m] || 0) + d * e.m[m]; if (!(r[m] > 0)) delete r[m]; });
    MZ.look.set('gsk:' + list, G);
  }
  // רק אם המורה בחר: גם באזור התלמיד
  function area(list, e, d) {
    if (!e.area) return;
    const U = (lists.of(list) || {}).users || {}, who = e.g ? (groups(list).find(g => g.name === e.who) || { members: [] }).members || [] : [e.who];
    P.batch(() => who.forEach(n => { if (U[n]) P.queue(U[n], d * e.n, 'ניצול: ' + e.name.slice(0, 30)); }));
  }
  function cancel(list, id) {
    const r = db(list), e = r.log.find(x => x.id === id); if (!e) return;
    const k = e.g ? 'g' : 's', back = e.at > ((r.zero[k] || {}).at || 0);   // הלוח אופס מאז: רק מוחקים מהרשימה
    r.log = r.log.filter(x => x !== e); saveDb(list, r);
    if (back) { move(list, e, 1); area(list, e, 1); }
    P.fire(); fire();
  }
  // הלוח אופס: מהיום סופרים מחדש כמה יש על כל מיומנות. מחזיר פעולה שמבטלת
  function zero(kind, list) {
    list = list || lists.name;
    const r = db(list), was = r.zero[kind], t = K.isoToday();
    r.zero = Object.assign({}, r.zero, { [kind]: kind === 's' ? { at: Date.now(), d: t, base: MZ.sums(list, t, t) } : { at: Date.now() } }); saveDb(list, r);
    return () => { const x = db(list); x.zero = Object.assign({}, x.zero); if (was) x.zero[kind] = was; else delete x.zero[kind]; saveDb(list, x); };
  }

  /* ---------- חלונות ---------- */
  function dlg(html, cls) { const d = K.dialog(html); d.el.classList.add(cls || 'mz-mid', 'mv'); d.el.tabIndex = -1; setTimeout(() => { if (d.el.isConnected && !d.el.contains(document.activeElement)) d.el.focus({ preventScroll: true }); }, 30); return d; }
  const face = (n, kind) => { const u = MZ.img.of(n, kind === 'g' ? 'g' : 'p'), s = MZ.symMap(kind)[n]; return u ? `<img class="mz-pic" src="${u}" alt="">` : s ? esc(s) + ' ' : ''; };
  const cost = p => `<span class="mv-c">${nPts(p.n)}</span>`;

  // לנצל: בוחרים תלמיד ומבצע, ומאשרים. o = { kind: 's' | 'g', who, mid, self: תלמיד מהדף (בלי "משהו אחר") }
  function open(o) {
    o = o || {};
    const kind = o.kind || 's', A = active(); let who = o.who || '', mid = o.mid || '';
    if (!names(kind).length) return K.toast(kind === 'g' ? 'עוד אין קבוצות לרשימה הזאת' : 'קודם מקלידים את שמות התלמידים ברשימה');
    if (!A.length && !who) return o.self ? null : edit();
    const d = dlg('', 'mz-wide');
    const draw = () => {
      const W = wallets(kind), p = A.find(x => x.id === mid);
      if (!who) {
        d.el.innerHTML = `<h3>🎁 מי מנצל נקודות?</h3>${p ? `<p class="mv-on">${esc(p.ic)} <b>${esc(p.name)}</b> ${cost(p)}</p>` : ''}
          <div class="mv-ns">${names(kind).map(n => { const x = p ? why(W[n], p, kind, n) : W[n].n ? '' : 'אין נקודות'; return `<button data-n="${esc(n)}"${x ? ' disabled' : ''}><b>${face(n, kind)}${esc(n)}</b><small>${x || nPts(W[n].n)}</small></button>`; }).join('')}</div>
          <div class="row mz-act"><button class="btn ghost" data-a="no">ביטול</button></div>`;
        return;
      }
      const w = W[who] || { n: 0, by: {} }, sel = p && !why(w, p, kind, who) ? p : null, some = A.some(x => x.sk && x.sk.length);
      d.el.innerHTML = `<h3>${face(who, kind)}${esc(who)}</h3>
        <div class="mv-bal"><b>${w.n}</b> ${w.n === 1 ? 'נקודה לניצול' : 'נקודות לניצול'}${some ? `<span>${Object.keys(w.by).map(k => { const s = MZ.skillOf(k); return `<span class="mz-w">${esc(s.ic)} ${esc(s.name)} <b>${w.by[k]}</b></span>`; }).join('')}</span>` : ''}</div>
        <div class="mv-ps">${A.map(x => { const y = why(w, x, kind, who); return `<button data-p="${esc(x.id)}" aria-pressed="${sel === x}"${y ? ' disabled' : ''}><i>${esc(x.ic)}</i><b>${esc(x.name)}</b>${cost(x)}${x.sk && x.sk.length ? `<small>רק מהנקודות על: ${scopeH(x)}</small>` : ''}${y ? `<small class="mv-no">${y}</small>` : ''}</button>`; }).join('') || '<p class="muted">עוד אין מבצעים. אפשר לכתוב כאן למטה, או לבחור "המבצעים שלי".</p>'}</div>
        ${o.self ? '' : `<details class="mv-x"><summary>✏️ משהו אחר, רק הפעם</summary><div class="row"><input type="text" data-x="name" maxlength="60" placeholder="מה הוא מקבל" aria-label="מה הוא מקבל"><label class="mz-wn"><input type="number" data-x="n" min="1" max="${w.n}" value="${Math.min(10, w.n)}" aria-label="כמה נקודות"> נקודות</label><button class="btn" data-a="x">לנצל</button></div></details>`}
        <div class="row mz-act"><button class="btn gold big" data-a="ok"${sel ? '' : ' disabled'}>${sel ? '🎁 לנצל ' + nPts(sel.n) : 'בוחרים מבצע'}</button>${o.who ? '' : '<button class="btn ghost" data-a="back">→ תלמיד אחר</button>'}${o.self ? '' : '<button class="btn ghost" data-a="edit">✏️ המבצעים שלי</button>'}<button class="btn ghost" data-a="no">ביטול</button></div>`;
    };
    const go = p => { if (redeem(kind, who, p)) d.close(); else { K.toast('אין מספיק נקודות'); draw(); } };
    d.el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.n) { who = b.dataset.n; return draw(); }
      if (b.dataset.p) { mid = b.dataset.p; draw(); d.el.querySelector('[data-a=ok]').scrollIntoView({ block: 'nearest' }); return; }
      const a = b.dataset.a;
      if (a === 'no') d.close();
      if (a === 'back') { who = ''; draw(); }
      if (a === 'edit') { d.close(); edit(); }
      if (a === 'ok') go(A.find(x => x.id === mid));
      if (a === 'x') {
        const name = d.el.querySelector('[data-x=name]').value.trim(), n = Math.round(+d.el.querySelector('[data-x=n]').value);
        if (!name) return K.toast('כותבים מה הוא מקבל');
        if (!(n > 0)) return K.toast('כותבים כמה נקודות');
        go({ id: '', ic: '🎁', name, n, sk: [] });
      }
    });
    draw();
  }

  /* ---------- המבצעים שלי: שמות, מחירים, ועל אילו מיומנויות ---------- */
  function edit() {
    let op = '';
    const d = dlg('<h3>🎁 המבצעים שלי</h3><p class="muted small" style="margin:0 0 8px">כותבים על מה אפשר לנצל נקודות, וכמה זה עולה. הכל נשמר לבד, ואפשר לשנות מתי שרוצים.</p><div data-l></div><div class="row mz-act"><button class="btn gold" data-a="show">📺 להציג לכיתה</button><button class="btn" data-a="hist">📋 מי ניצל</button><button class="btn ghost" data-a="no">סיום</button></div>', 'mz-wide');
    const box = d.el.querySelector('[data-l]');
    const upd = (id, p) => put(all().map(x => x.id === id ? Object.assign({}, x, p) : x));
    const picks = () => MZ.skills().concat(MZ.FIXED._, MZ.FIXED['@oneh'], MZ.FIXED['@toranut']);
    const more = p => `<div class="mv-m"><b>אילו נקודות אפשר לנצל על זה?</b>
        <div class="row"><button class="mv-k" data-k="" aria-pressed="${!(p.sk || []).length}">⭐ כל הנקודות</button>${picks().map(s => `<button class="mv-k" data-k="${esc(s.id)}" aria-pressed="${(p.sk || []).includes(s.id)}">${esc(s.ic)} ${esc(s.name)}</button>`).join('')}</div>
        ${(p.sk || []).length && !MZ.opts().skills ? '<p class="mz-rule">עכשיו הלוח לא שואל על מה הנקודה, ולכן לא נאספות נקודות לפי מיומנות. <button class="btn sm" data-a="skon">להפעיל מיומנויות</button></p>' : ''}
        <div class="row mv-f"><label>כמה פעמים כל תלמיד: <select data-f="lim"><option value="">בלי הגבלה</option><option value="w">פעם אחת בשבוע</option><option value="1">פעם אחת בלבד</option></select></label>
        <label>עד תאריך (לא חובה): <input type="date" data-f="until" value="${esc(p.until || '')}"></label></div></div>`;
    const draw = () => {
      const A = all(), s = set();
      box.innerHTML = (A.length ? A.map(p => `<div class="mv-r${p.off || over(p) ? ' off' : ''}" data-id="${esc(p.id)}"><div class="mz-row"><input type="checkbox" data-f="on"${p.off ? '' : ' checked'} title="פעיל" aria-label="פעיל: ${esc(p.name)}"><button class="btn ghost ico" data-a="ic" title="סמל">${esc(p.ic)}</button><input type="text" data-f="name" maxlength="60" value="${esc(p.name)}" placeholder="מה מקבלים" aria-label="מה מקבלים"><label class="mz-wn"><input type="number" data-f="n" min="1" max="9999" value="${p.n}" aria-label="כמה נקודות"> נק'</label><button class="btn ghost sm ico" data-a="del" title="מחיקה">🗑</button></div>
          <button class="mv-s" data-a="more" aria-expanded="${op === p.id}">${(p.sk || []).length ? 'רק מהנקודות על: ' + scopeH(p) : 'מכל הנקודות'}${p.lim ? ' · ' + (p.lim === 'w' ? 'פעם אחת בשבוע' : 'פעם אחת בלבד') : ''}${p.until ? ' · ' + (over(p) ? 'הסתיים' : 'עד ' + esc(MZ.dayName(p.until))) : ''} <u>${op === p.id ? 'סגירה ▴' : 'שינוי ▾'}</u></button>${op === p.id ? more(p) : ''}</div>`).join('')
        : '<div class="empty" style="padding:18px 10px">עוד אין מבצעים. אפשר להתחיל מרעיונות מוכנים ולשנות אותם.</div>') +
        `<div class="row" style="margin-top:8px"><button class="btn" data-a="new">➕ מבצע</button><button class="btn ghost" data-a="ready">💡 רעיונות מוכנים</button></div>
        <div class="mv-o"><label class="chk"><input type="checkbox" data-o="self"${s.self ? ' checked' : ''}> גם תלמיד יכול לנצל לבד, בלחיצה על מבצע בדף שמוצג לכיתה</label>
        ${lists.cur.users ? `<label class="chk"><input type="checkbox" data-o="area"${s.area ? ' checked' : ''}> להוריד את הנקודות גם באזור התלמיד</label>` : ''}</div>`;
      box.querySelectorAll('[data-f=lim]').forEach(x => { x.value = all().find(p => p.id === op).lim || ''; });
    };
    box.addEventListener('change', e => {
      const t = e.target, r = t.closest('[data-id]'), id = r && r.dataset.id;
      if (t.dataset.o) return setSet({ [t.dataset.o]: t.checked });
      if (!id) return;
      const f = t.dataset.f, v = t.value.trim();
      if (f === 'name') return upd(id, { name: v });
      if (f === 'n') { const n = Math.max(1, Math.min(9999, Math.round(+v) || 1)); t.value = n; return upd(id, { n }); }
      upd(id, f === 'on' ? { off: !t.checked } : { [f]: v }); draw();
    });
    d.el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const r = b.closest('[data-id]'), id = r && r.dataset.id, a = b.dataset.a;
      if ('k' in b.dataset) { const p = all().find(x => x.id === id), k = b.dataset.k, sk = p.sk || []; upd(id, { sk: !k ? [] : sk.includes(k) ? sk.filter(x => x !== k) : sk.concat(k) }); return draw(); }
      if (a === 'no') d.close();
      if (a === 'show') { if (!active().length) return K.toast('קודם כותבים מבצע אחד לפחות'); d.close(); show(); }
      if (a === 'hist') history();
      if (a === 'more') { op = op === id ? '' : id; draw(); }
      if (a === 'skon') { MZ.setOpt('skills', true); draw(); K.toast('מעכשיו כל לחיצה בלוח שואלת על מה הנקודה'); }
      if (a === 'new') { put(all().concat({ id: uid(), ic: ICONS[all().length % ICONS.length], name: '', n: 10, sk: [] })); draw(); const x = [...box.querySelectorAll('[data-f=name]')].pop(); x.focus(); x.scrollIntoView({ block: 'nearest' }); }
      if (a === 'ready') { const has = all().map(p => p.name); put(all().concat(READY.filter(x => !has.includes(x[1])).map(x => ({ id: uid(), ic: x[0], name: x[1], n: x[2], sk: [] })))); draw(); }
      if (a === 'del') {
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'למחוק?'; setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = '🗑'; } }, 4000); return; }
        put(all().filter(x => x.id !== id)); draw();
      }
      if (a === 'ic') {
        const p = K.dialog(`<h3>סמל למבצע</h3><div class="syms">${ICONS.map(x => `<button class="btn ghost" data-e="${x}">${x}</button>`).join('')}</div>`);
        p.el.onclick = ev => { const x = ev.target.closest('[data-e]'); if (!x) return; p.close(); upd(id, { ic: x.dataset.e }); draw(); };
      }
    });
    draw();
  }

  /* ---------- הדף שמציגים לכיתה ---------- */
  const THEMES = { klaf: 'קלף וזהב', malchut: 'כחול מלכותי', yaar: 'ירוק וזהב', layla: 'שמי לילה' };
  let screen = null;
  function show(o) {
    o = o || {}; if (screen) screen();
    const el = document.createElement('div'); el.className = 'mvs'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'המבצעים');
    document.body.appendChild(el);
    const paint = () => {
      const s = set(), A = active(); el.dataset.t = THEMES[s.theme] ? s.theme : 'klaf';
      el.innerHTML = `<div class="mvs-b"><button data-a="no">✕ סגירה</button><button data-a="full">⛶ מסך מלא</button><button data-a="print">🖨️ הדפסה</button><select aria-label="צבעים">${Object.keys(THEMES).map(k => `<option value="${k}"${k === el.dataset.t ? ' selected' : ''}>${THEMES[k]}</option>`).join('')}</select><button data-a="title">✏️ כותרת</button><button data-a="edit">🎁 שינוי המבצעים</button></div>
        <h1>${esc(s.title)}</h1><div class="mvs-g">${A.map(p => `<${s.self ? 'button' : 'div'} class="mvs-c" data-p="${esc(p.id)}"><i>${esc(p.ic)}</i><b>${esc(p.name)}</b><span class="mvs-n">${nPts(p.n)}</span>${scopeH(p) ? `<small>רק מהנקודות על: ${scopeH(p)}</small>` : ''}${p.lim || p.until ? `<small>${[p.lim === 'w' ? 'פעם אחת בשבוע' : p.lim ? 'פעם אחת בלבד' : '', p.until ? 'עד ' + esc(MZ.dayName(p.until)) : ''].filter(Boolean).join(' · ')}</small>` : ''}</${s.self ? 'button' : 'div'}>`).join('') || '<p>עוד אין מבצעים.</p>'}</div>
        ${s.self && A.length ? '<p class="mvs-h">רוצים לנצל? לוחצים על מבצע ובוחרים שם</p>' : ''}`;
      fit();
    };
    // הכי גדול שנכנס במסך: מנסים כל מספר טורים
    const fit = () => {
      const g = el.querySelector('.mvs-g'), n = g.children.length; if (!n) return;
      const ok = f => { g.style.setProperty('--f', f + 'px'); return g.scrollHeight <= g.clientHeight + 1 && [...g.children].every(c => c.scrollWidth <= c.clientWidth + 1 && c.scrollHeight <= c.clientHeight + 2); };
      let best = [0, 1];
      for (let c = 1; c <= Math.min(5, n); c++) {
        g.style.setProperty('--c', c); let a = 9, b = 90; if (!ok(a)) continue;
        while (b - a > 1) { const m = (a + b) / 2; if (ok(m)) a = m; else b = m; }
        if (a > best[0]) best = [a, c];
      }
      if (!best[0]) { best = [16, innerWidth > 700 ? 2 : 1]; g.classList.add('long'); } else g.classList.remove('long');
      g.style.setProperty('--c', best[1]); g.style.setProperty('--f', best[0] + 'px');
    };
    const key = e => { if (e.key === 'Escape' && !document.querySelector('.shade.on') && !document.fullscreenElement) close(); };
    const close = () => { if (document.fullscreenElement === document.documentElement && el.dataset.fs) document.exitFullscreen(); el.remove(); window.removeEventListener('resize', fit); document.removeEventListener('keydown', key); subs.splice(subs.indexOf(paint), 1); screen = null; };
    screen = close; subs.push(paint); window.addEventListener('resize', fit); document.addEventListener('keydown', key);
    el.addEventListener('change', e => { if (e.target.matches('select')) setSet({ theme: e.target.value }); });
    el.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.p) return open({ mid: b.dataset.p, self: true, kind: o.kind });
      const a = b.dataset.a;
      if (a === 'no') close();
      if (a === 'full') { if (document.fullscreenElement) document.exitFullscreen(); else { el.dataset.fs = '1'; document.documentElement.requestFullscreen().catch(() => K.toast('הדפדפן לא מאפשר מסך מלא כאן')); } }
      if (a === 'title') { const v = await K.ask('הכותרת של הדף', set().title); if (v) setSet({ title: v }); }
      if (a === 'edit') { close(); edit(); }
      if (a === 'print') MZ.printIt(`<h1>${esc(set().title)}</h1><div class="mz-sub"></div><div class="mvp">${active().map(p => `<div><i>${esc(p.ic)}</i><b>${esc(p.name)}</b><span>${nPts(p.n)}</span>${scopeH(p) ? `<small>רק מהנקודות על: ${scopeH(p)}</small>` : ''}</div>`).join('')}</div>`);
    });
    paint(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (el.isConnected) fit(); });
  }

  /* ---------- מי ניצל, ומה כבר קיבל ---------- */
  function history() {
    let per = 'all'; const list = lists.name;
    const d = dlg(`<h3>📋 מי ניצל נקודות</h3><div class="row mz-top"><select data-per aria-label="תקופה">${Object.keys(MZ.PERIODS).map(k => `<option value="${k}">${MZ.PERIODS[k][0]}</option>`).join('')}</select></div><div class="mz-body" data-b></div>
      <div class="row mz-act"><button class="btn gold" data-a="xls">📊 לאקסל</button><a class="btn" href="/kelim/daf-kesher/" target="_blank" title="מי שניצל השבוע כבר נמצא שם">📰 לדף הקשר</a><button class="btn" data-a="copy">📋 העתקה כטקסט</button><button class="btn" data-a="print">🖨️ הדפסה</button><button class="btn ghost" data-a="no">סגירה</button></div>`, 'mz-wide');
    const q = s => d.el.querySelector(s), L = () => log(list, ...MZ.PERIODS[per][1]()).slice().reverse();
    q('[data-per]').value = per;
    const draw = () => {
      const A = L();
      q('[data-b]').innerHTML = A.length ? `<table class="mz-tbl"><tr><th>שם</th><th>מה קיבל</th><th>נקודות</th><th>מתי</th><th>כבר קיבל?</th><th></th></tr>${A.map(e => `<tr data-id="${e.id}"><td>${esc(e.who)}</td><td>${esc(e.ic)} ${esc(e.name)}</td><td><b>${e.n}</b></td><td>${esc(MZ.dayName(e.d))}</td><td><input type="checkbox" class="mv-ok"${e.ok ? ' checked' : ''} aria-label="כבר קיבל"></td><td><button class="btn ghost sm" data-a="back" title="מוחק את הניצול, והנקודות חוזרות">↩ להחזיר</button></td></tr>`).join('')}</table>` : '<div class="empty">בתקופה הזאת עוד אף אחד לא ניצל נקודות.</div>';
    };
    q('[data-per]').onchange = e => { per = e.target.value; draw(); };
    q('[data-b]').addEventListener('change', e => { const id = e.target.closest('[data-id]').dataset.id, r = db(list); r.log = r.log.map(x => x.id === id ? Object.assign({}, x, { ok: e.target.checked ? 1 : 0 }) : x); saveDb(list, r); });
    d.el.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'), a = b && b.dataset.a, A = a && L();
      if (a === 'no') d.close();
      if (a === 'back') {
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'ללחוץ שוב'; return; }
        cancel(list, b.closest('[data-id]').dataset.id); draw(); K.toast('הנקודות חזרו');
      }
      if (/xls|copy|print/.test(a) && !A.length) return K.toast('אין מה לייצא בתקופה הזאת');
      if (a === 'xls') Excel.download('ניצול נקודות - ' + list, [{ name: 'ניצול נקודות', rows: [['שם', 'מה קיבל', 'נקודות', 'תאריך', 'תאריך לועזי', 'כבר קיבל']].concat(A.map(e => [e.who, e.name, e.n, I.text(day(e.d)), e.d.split('-').reverse().join('/'), e.ok ? 'כן' : ''])) }]);
      if (a === 'copy') MZ.copy(['🎁 מי ניצל נקודות'].concat(A.map(e => e.who + ': ' + e.name + ' (' + nPts(e.n) + ')')).join('\n'));
      if (a === 'print') MZ.printIt(`<h1>🎁 מי ניצל נקודות</h1><div class="mz-sub">${esc(list)}</div><table class="mz-tbl"><tr><th>שם</th><th>מה קיבל</th><th>נקודות</th><th>מתי</th></tr>${A.map(e => `<tr><td>${esc(e.who)}</td><td>${esc(e.ic)} ${esc(e.name)}</td><td>${e.n}</td><td>${esc(MZ.dayName(e.d))}</td></tr>`).join('')}</table>`);
    });
    draw();
  }

  const subs = [];
  function fire() { subs.slice().forEach(f => { try { f(); } catch (e) {} }); }
  window.addEventListener('storage', e => { if (e.key === KEY || e.key === LK) fire(); });
  const api = { KEY, all, active, set, log, used, wallets, scopeH, open, edit, show, history, cancel, zero, done: null, on: f => subs.push(f) };
  return api;
})();
