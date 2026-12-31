// לוח דיגיטלי לכיתה - ניהול התלמידים מתוך הלוח:
//   נתינת נקודות (לילד, לכמה ילדים, לקבוצה), ביטול הפעולה האחרונה, תפריט "⋯" של כל רכיב,
//   חלוקה לקבוצות, תורנים, והכפתור "👦 ניהול".
// צריך לפניו: klei.js, ivri.js, mitztayen.js, toranut.js
window.NIHUL = (function () {
  'use strict';
  const { esc, store, lists, snd } = K, P = K.points;
  const to = s => (/^\d/.test(s) ? '־' : '') + s;   // ל־7 ילדים
  const kids = n => n === 1 ? 'ילד אחד' : n + ' ילדים';
  const faceOf = (n, list, kind) => { const u = MZ.img.of(n, kind === 'g' ? 'g' : 'p', list), s = MZ.symMap(kind || 's', list)[n]; return u ? `<img class="km-f" src="${u}" alt="">` : s ? `<i class="km-f">${esc(s)}</i>` : ''; };

  /* ---------- ביטול הפעולה האחרונה: כפתור אחד בראש הלוח, שמופיע רק כשיש מה לבטל ---------- */
  let last = null;
  const btn = () => K.$('undoBtn');
  function undo(text, fn) {
    last = { fn, list: lists.name };
    btn().hidden = false; btn().querySelector('span').textContent = text; btn().title = 'לבטל: ' + text; btn().setAttribute('aria-label', 'ביטול הפעולה האחרונה: ' + text);
  }
  function clearUndo() { last = null; if (btn()) btn().hidden = true; }
  function doUndo(ctx) {
    const l = last; clearUndo();
    if (!l || l.list !== ctx.list) return;
    l.fn(); snd.tick(); ctx.live(); K.toast('בוטל');
  }

  // הסמן נכנס לחלון, כדי שאפשר יהיה לעבוד גם מהמקלדת (Tab, רווח, Escape)
  function focus(d) { d.el.tabIndex = -1; setTimeout(() => { if (d.el.isConnected && !d.el.contains(document.activeElement)) (d.el.querySelector('.nh-row,.nh-t,button:not(:disabled)') || d.el).focus(); }, 30); }

  /* ---------- תפריט: שורות גדולות עם הסבר קצר. שורה: { ic, t, s: הסבר, sure: ללחוץ פעמיים, fn } ---------- */
  function menu(title, rows, onClose) {
    rows = rows.filter(Boolean);
    const d = K.dialog(`<h3>${esc(title)}</h3><div class="nh-menu">${rows.map((r, i) => `<button class="nh-row${r.sure ? ' warn' : ''}" data-r="${i}"><span class="nh-i">${r.ic}</span><span><b>${esc(r.t)}</b>${r.s ? `<small>${esc(r.s)}</small>` : ''}</span></button>`).join('')}</div>
      <div class="row" style="margin-top:12px"><button class="btn ghost" data-no>סגירה</button></div>`);
    d.el.setAttribute('aria-label', title);
    d.el.addEventListener('click', e => {
      if (e.target.closest('[data-no]')) return d.close();
      const b = e.target.closest('[data-r]'); if (!b) return;
      const r = rows[+b.dataset.r];
      if (r.sure && b.dataset.sure !== '1') { b.dataset.sure = '1'; b.querySelector('b').textContent = 'ללחוץ שוב כדי לאפס'; return; }
      d.close(); r.fn();
    });
    // נסגר בלי לבחור כלום (סגירה, Escape או לחיצה בחוץ)
    if (onClose) ['click', 'keydown'].forEach(t => d.el.parentNode.addEventListener(t, () => setTimeout(() => { if (!d.el.isConnected) onClose(); }, 0)));
    focus(d);
  }

  /* ---------- נקודה לילד אחד או לכמה ילדים ---------- */
  function cheer(who, o) {
    if (!MZ.opts().luach) return snd.up();
    MZ.big(Object.assign({ luach: true, who }, o));
  }
  const person = (n, list) => ({ name: n, img: MZ.img.of(n, 'p', list), ic: MZ.symMap('s', list)[n] || '' });
  // o.skill = מיומנות קבועה, o.title = איך לקרוא לכולם יחד, o.before = לפני שהלוח מתעדכן. מחזיר true אם ניתנה נקודה
  async function give(ctx, names, d, o) {
    o = o || {}; ctx.useList();
    const list = ctx.list, many = names.length > 1, title = o.title || (many ? kids(names.length) : names[0]);
    if (d < 0) names = names.filter(n => P.get(n, list) > 0);
    if (!names.length) { K.toast(many ? 'אין נקודות להוריד' : 'ל' + to(title) + ' אין נקודות להוריד'); return false; }
    const sk = d > 0 ? await MZ.forPoint(title, o.skill) : null;
    if (d > 0 && (!sk || ctx.list !== list)) return false;
    // כשמורידים בלי לומר על מה, הנקודה יורדת מהמיומנות האחרונה. זוכרים מאיזו, כדי שהביטול יחזיר אותה לשם
    if (d > 0) d = sk.n;
    const did = names.map(n => [n, d > 0 ? sk : { m: K.yoman.guess(n, list) }]);
    if (o.before) o.before(sk);
    P.batch(() => did.forEach(([n, s]) => P.add(n, d, s)));
    if (d > 0) cheer(names.length <= 3 ? names.map(n => person(n, list)) : [{ name: title }], { what: sk.label, ic: sk.ic, verb: names.length > 1 ? 'קיבלו נקודה' : '', n: d });
    else snd.down();
    undo((d > 0 ? (d > 1 ? MZ.nPts(d) : 'נקודה') + ' ל' : 'הורדה ל') + to(title), () => P.batch(() => did.forEach(([n, s]) => P.add(n, -d, s))));
    return true;
  }
  // בוחרים כמה ילדים ונותנים לכולם יחד
  function many(ctx) {
    ctx.useList();
    const N = lists.names, away = K.absentToday(), here = N.filter(n => !away.has(n)), on = new Set();
    if (!N.length) return ctx.settings('talmidim');
    const d = K.dialog(`<h3>⭐ נקודה לכמה ילדים</h3>
      <div class="row"><button class="btn sm" data-p="here">✅ כל מי שנמצא (${here.length})</button>${away.size ? `<button class="btn ghost sm" data-p="all">כל הכיתה (${N.length})</button>` : ''}<button class="btn ghost sm" data-p="none">לנקות</button></div>
      <div class="nh-names" role="group" aria-label="הילדים">${N.map(n => `<button class="nh-n" data-n="${esc(n)}" aria-pressed="false">${faceOf(n)}${esc(n)}${away.has(n) ? ' <small>חסר</small>' : ''}</button>`).join('')}</div>
      <div class="row nh-end"><button class="btn gold big" data-ok></button><button class="btn ghost" data-no>ביטול</button></div>`);
    d.el.classList.add('mz-wide');
    const ok = d.el.querySelector('[data-ok]');
    const draw = () => {
      d.el.querySelectorAll('[data-n]').forEach(b => b.setAttribute('aria-pressed', on.has(b.dataset.n)));
      ok.disabled = !on.size; ok.textContent = on.size ? '⭐ נקודה ל' + (on.size === N.length ? 'כל הכיתה' : to(kids(on.size))) : 'לוחצים על השמות';
    };
    d.el.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if ('no' in b.dataset) return d.close();
      if (b.dataset.n) on.has(b.dataset.n) ? on.delete(b.dataset.n) : on.add(b.dataset.n);
      if (b.dataset.p) { on.clear(); if (b.dataset.p !== 'none') (b.dataset.p === 'all' ? N : here).forEach(n => on.add(n)); }
      if ('ok' in b.dataset) { const L = N.filter(n => on.has(n)); if (await give(ctx, L, 1, { title: L.length === N.length ? 'כל הכיתה' : '' })) d.close(); return; }
      draw(); focus(d);
    });
    draw(); focus(d);
  }

  /* ---------- קבוצות ---------- */
  const GK = 'otzar_kvutzot_v1';
  const groups = list => ((store.get(GK, {}).last || {})[list]) || [];
  function saveGroups(list, G, hand) {
    const S = Object.assign({ by: 'g', n: 2, last: {} }, store.get(GK, {}));
    S.last = Object.assign({}, S.last); if (G.length) S.last[list] = G; else delete S.last[list];
    S.byHand = Object.assign({}, S.byHand); if (hand) S.byHand[list] = true; else delete S.byHand[list];
    store.set(GK, S);
  }
  // שומר, ומאפשר לחזור לקבוצות הקודמות
  function changeGroups(ctx, G, hand, text) {
    const list = ctx.list, S = store.get(GK, {}), was = JSON.stringify(groups(list)), wasHand = !!(S.byHand || {})[list];
    saveGroups(list, G, hand); undo(text, () => saveGroups(list, JSON.parse(was), wasHand)); ctx.live();
  }
  async function groupPoint(ctx, g, d, before) {
    ctx.useList();
    const list = ctx.list, o = d > 0 ? await MZ.forPoint(g.name) : null; if (d > 0 && (!o || ctx.list !== list)) return;
    if (o) d = o.n;
    if (before) before();
    const m = MZ.groupPoint(g, d, o); if (m === null) return;
    if (d > 0) cheer([{ name: g.name, img: MZ.img.of(g.name, 'g', list), ic: MZ.symMap('g', list)[g.name] || '' }], { group: true, what: o.label, ic: o.ic, n: d }); else snd.down();
    undo((d > 0 ? (d > 1 ? MZ.nPts(d) : 'נקודה') + ' ל' : 'הורדה ל') + g.name, () => MZ.groupPoint(g, -d, { m }));
  }
  function divide(ctx) {
    ctx.useList();
    const N = lists.names; if (!N.length) return ctx.settings('talmidim');
    let here = K.hagrala.here('kvutzot'); const old = groups(ctx.list), hand = (store.get(GK, {}).byHand || {})[ctx.list];
    let n = Math.max(1, Math.min(here.length, old.length || 4));
    const d = K.dialog(`<h3>🔀 חלוקה לקבוצות</h3><div class="nh-step"><button class="btn ico" data-s="-1" aria-label="פחות קבוצות">−</button><b aria-live="polite"></b><button class="btn ico" data-s="1" aria-label="יותר קבוצות">+</button></div>
      <p class="muted small" data-t></p><p><button class="btn ghost sm" data-hg></button></p>${hand && old.length ? '<p class="small">⚠️ את הקבוצות של עכשיו סידרתם ביד. ההגרלה תחליף אותן (אפשר לבטל).</p>' : ''}
      <div class="row nh-end"><button class="btn gold big" data-ok>🎲 להגריל</button><button class="btn ghost" data-no>ביטול</button></div>`);
    const draw = () => {
      n = Math.max(Math.min(2, here.length), Math.min(here.length, 30, n));
      d.el.querySelector('.nh-step b').textContent = n + ' קבוצות';
      const a = Math.floor(here.length / (n || 1)), r = here.length % (n || 1);
      d.el.querySelector('[data-t]').textContent = (r ? a + ' או ' + (a + 1) : a) + ' ילדים בכל קבוצה';
      const h = d.el.querySelector('[data-hg]'); h.textContent = K.hagrala.text('kvutzot'); h.classList.toggle('hg-some', here.length < N.length);
      d.el.querySelector('[data-ok]').disabled = !here.length;
    };
    d.el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if ('hg' in b.dataset) return K.hagrala.open('kvutzot', ctx.list, () => { here = K.hagrala.here('kvutzot', ctx.list); draw(); });
      if (b.dataset.s) { n += +b.dataset.s; return draw(); }
      if ('no' in b.dataset) return d.close();
      const G = Array.from({ length: n }, (_, i) => ({ name: old[i] && !/^קבוצה \d+$/.test(old[i].name) ? old[i].name : 'קבוצה ' + (i + 1), members: [] }));
      K.shuffle(here).forEach((x, i) => G[i % n].members.push(x));
      d.close(); changeGroups(ctx, G, false, 'חלוקה לקבוצות'); snd.win();
    });
    draw(); focus(d);
  }
  // לוחצים על ילד, ואז על הקבוצה שאליה הוא עובר
  function moveKids(ctx) {
    ctx.useList();
    let G = JSON.parse(JSON.stringify(groups(ctx.list))), sel = null, moved = 0;
    G.forEach(g => { g.members = g.members.filter(m => lists.names.includes(m)); });
    const d = K.dialog('<h3>↔️ להעביר ילדים בין הקבוצות</h3><p class="small" data-t aria-live="polite" style="margin:0 0 8px"></p><div class="nh-gs"></div><div class="row nh-end"><button class="btn gold" data-ok>שמירה</button><button class="btn ghost" data-no>ביטול</button></div>');
    d.el.classList.add('mz-wide');
    const draw = () => {
      const inG = new Set(G.flatMap(g => g.members)), rest = lists.names.filter(n => !inG.has(n));
      d.el.querySelector('[data-t]').textContent = sel ? 'לאן ' + sel + ' עובר? לוחצים על הקבוצה' : 'לוחצים על שם של ילד';
      const box = (g, i) => `<div class="nh-g"${i >= 0 ? ` style="--g:${ctx.gcol[i % ctx.gcol.length]}"` : ''}>${sel && !g.members.includes(sel) ? `<button class="nh-to" data-to="${i}">⤵ להעביר ל${esc(g.name)}</button>` : `<b>${esc(g.name)} <small>(${g.members.length})</small></b>`}
        <div class="nh-names">${g.members.map(n => `<button class="nh-n" data-n="${esc(n)}" aria-pressed="${n === sel}">${esc(n)}</button>`).join('')}</div></div>`;
      d.el.querySelector('.nh-gs').innerHTML = G.map(box).join('') + (rest.length || sel ? box({ name: 'בלי קבוצה', members: rest }, -1) : '');
      d.el.querySelector('[data-ok]').disabled = !moved;
    };
    d.el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if ('no' in b.dataset) return d.close();
      if (b.dataset.n) sel = sel === b.dataset.n ? null : b.dataset.n;
      if (b.dataset.to) { const n = sel, to = +b.dataset.to; G.forEach(g => { g.members = g.members.filter(m => m !== n); }); if (to >= 0) G[to].members.push(n); sel = null; moved++; snd.tick(); }
      if ('ok' in b.dataset) { d.close(); return changeGroups(ctx, G.filter(g => g.members.length), true, 'העברה בין קבוצות'); }
      draw(); focus(d);
    });
    draw(); focus(d);
  }
  const groupsMenu = ctx => menu('👥 קבוצות', [
    { ic: '🔀', t: 'לחלק מחדש', s: 'בוחרים כמה קבוצות, והלוח מגריל', fn: () => divide(ctx) },
    { ic: '↔️', t: 'להעביר ילד לקבוצה אחרת', s: 'לוחצים על ילד, ואז על הקבוצה', fn: () => moveKids(ctx) },
    { ic: '⚙️', t: 'כל האפשרויות', s: 'שמות לקבוצות, בחירה ביד ועוד', fn: () => ctx.tool('kvutzot') }]);

  /* ---------- תורנים ---------- */
  async function draw(ctx, done) {
    ctx.useList(); TORANUT.reload();
    if (TORANUT.again() && !await new Promise(res => menu('כבר יש תורנים לשבוע הזה', [{ ic: '🎲', t: 'להגריל מחדש', s: 'הקבועים נשארים. מי שכבר היה תורן השבוע נשאר בספירה', fn: () => res(true) }], () => res(false)))) return;
    const list = ctx.list, was = TORANUT.snap(list), r = TORANUT.draw();
    if (r.err) return K.toast(r.err);
    undo('הגרלת תורנים', () => TORANUT.restore(list, was));
    ctx.live(); done(r);
    const next = (TORANUT.view(list) || {}).next;
    if (next) K.toast('הוגרלו התורנים של השבוע הבא. הם יופיעו בלוח ביום ראשון');
    else if (r.away.length) K.toast('לא נכנסו להגרלה, כי הם חסרים היום: ' + r.away.join(', '));
  }
  function replace(ctx, id, cur) {
    ctx.useList(); const list = ctx.list, was = TORANUT.snap(list);
    TORANUT.replace(id, cur, n => { undo(n ? (cur ? 'החלפת ' + cur : 'בחירת ' + n) : 'הורדת ' + cur, () => TORANUT.restore(list, was)); snd.tick(); ctx.live(); });
  }
  function note(ctx) {
    ctx.useList();
    const d = K.dialog(`<h3>📝 מה היה השבוע בתורנות</h3><p class="muted small" style="margin:0 0 6px">מה שכותבים כאן מגיע לבד לדף הקשר.</p><textarea rows="4" style="width:100%" aria-label="מה היה השבוע" placeholder="למשל: הכיתה הייתה נקייה כל השבוע. כל הכבוד!"></textarea><div class="row nh-end"><button class="btn gold" data-ok>שמירה</button><button class="btn ghost" data-no>ביטול</button></div>`);
    const ta = d.el.querySelector('textarea'); ta.value = TORANUT.note(ctx.list); setTimeout(() => ta.focus(), 30);
    d.el.querySelector('[data-no]').onclick = d.close;
    d.el.querySelector('[data-ok]').onclick = () => { TORANUT.setNote(ta.value.trim()); d.close(); ctx.live(); K.toast('נשמר'); };
  }
  const toranimMenu = (ctx, swap) => menu('🧹 תורנים', [
    { ic: '🔄', t: 'להחליף תורן', s: 'לוחצים על תורן, ובוחרים מישהו אחר', fn: swap },
    { ic: '🙋', t: 'מי משתתף בהגרלה', s: 'לסמן ילדים שלא ייבחרו', fn: () => { ctx.useList(); K.hagrala.open('toranim', ctx.list); } },
    { ic: '📝', t: 'מה היה השבוע', s: 'כמה מילים, לדף הקשר', fn: () => note(ctx) },
    { ic: '⚙️', t: 'כל האפשרויות', s: 'תפקידים, קבועים, לוח מפואר להדפסה', fn: () => ctx.tool('toranim') }]);

  /* ---------- "👦 ניהול": כל כלי הניהול במקום אחד ---------- */
  function reset(ctx, x) {
    ctx.useList();
    const list = ctx.list, S = P.all(), was = (S[x] || {})[list] || {}, sk = MZ.gSkills(list);
    let back = null;   // האיפוס נרשם גם במבצעים, והביטול מחזיר
    const put = (v, k) => { const A = P.all(); A[x] = A[x] || {}; A[x][list] = v; P.save(A); if (back) { back(); back = null; } else back = MIV.zero(x, list); if (x === 'g') MZ.look.set('gsk:' + list, k); P.fire(); };
    put({}, {}); undo('איפוס נקודות', () => put(was, sk));
    K.toast(lists.cur.users && x === 's' ? 'הלוח אופס. הנקודות שכבר נשמרו באזור התלמיד נשארות שם.' : 'הנקודות אופסו');
  }
  const settings = ctx => { const big = MZ.opts().luach; ctx.useList(); menu('⚙️ הגדרות הנקודות', [
    { ic: '🎉', t: 'מסך גדול "כל הכבוד": ' + (big ? 'פועל' : 'כבוי'), s: big ? 'לחיצה מכבה אותו' : 'לחיצה מפעילה: כל נקודה מהלוח נפתחת על כל המסך', fn: () => { MZ.setOpt('luach', !big); K.toast(big ? 'המסך הגדול כבוי' : 'מעכשיו כל נקודה מהלוח נפתחת על כל המסך'); } },
    { ic: '🎯', t: 'המיומנויות, הקונפטי וזמן המסך', s: 'תפילה, לימוד, הקשבה ועוד', fn: () => MZ.settings(() => ctx.live()) },
    { ic: '↺', t: 'לאפס את נקודות הילדים', s: 'כולם חוזרים לאפס. הדו"ח לפי ימים נשאר', sure: true, fn: () => reset(ctx, 's') },
    groups(ctx.list).length ? { ic: '↺', t: 'לאפס את נקודות הקבוצות', sure: true, fn: () => reset(ctx, 'g') } : null]); };
  // המבצעים: על מה אפשר לנצל נקודות (mivtzaim.js)
  function mivtzaim(ctx) {
    ctx.useList();
    if (!MIV.active().length) return MIV.edit();
    menu('🎁 מבצעים וניצול נקודות', [
      { ic: '🎁', t: 'תלמיד מנצל נקודות', s: 'בוחרים שם, ואז על מה הוא מנצל', fn: () => MIV.open({}) },
      groups(ctx.list).length ? { ic: '👥', t: 'קבוצה מנצלת נקודות', fn: () => MIV.open({ kind: 'g' }) } : null,
      { ic: '📺', t: 'להציג לכיתה על מה אפשר לנצל', s: 'דף גדול וברור על כל המסך', fn: () => MIV.show() },
      { ic: '✏️', t: 'לשנות את המבצעים', s: 'שמות, כמה נקודות, ועל אילו מיומנויות', fn: () => MIV.edit() },
      { ic: '📋', t: 'מי ניצל', s: 'רשימה, אקסל ודף הקשר', fn: () => MIV.history() }]);
  }
  MIV.done = undo;
  function panel(ctx) {
    ctx.useList();
    const A = [
      ['⭐ נקודות', [['⭐', 'נקודה לכמה ילדים', () => many(ctx)], ['📋', 'דו"ח נקודות', () => MZ.report('tbl', 'd7')], ['🏆', 'מצטיינים', () => MZ.report()], ['🎁', 'מבצעים וניצול', () => mivtzaim(ctx)], ['⚙️', 'הגדרות ואיפוס', () => settings(ctx)]]],
      ['🏫 הכיתה', [['👦', 'הילדים והכרטיסים', () => ctx.settings('talmidim')], ['✅', 'נוכחות', () => ctx.settings('noch')], ['🧹', 'תורנים', () => ctx.tool('toranim')], ['👥', 'קבוצות', () => ctx.tool('kvutzot')], ['🪑', 'סידור ישיבה', () => ctx.tool('sidur-yeshiva')]]]];
    const d = K.dialog(`<h3>👦 ניהול: ${esc(ctx.kita.name)}</h3>${A.map((g, i) => `<h4 class="nh-h">${g[0]}</h4><div class="nh-tiles">${g[1].map((t, j) => `<button class="nh-t" data-t="${i},${j}"><span>${t[0]}</span><b>${esc(t[1])}</b></button>`).join('')}</div>`).join('')}
      <div class="row nh-end"><button class="btn ghost" data-no>סגירה</button></div>`);
    d.el.classList.add('mz-mid');
    d.el.addEventListener('click', e => {
      if (e.target.closest('[data-no]')) return d.close();
      const b = e.target.closest('[data-t]'); if (!b) return;
      const [i, j] = b.dataset.t.split(',').map(Number); d.close(); A[i][1][j][2]();
    });
    focus(d);
  }

  return { undo, clearUndo, doUndo, menu, faceOf, cheer, person, give, many, groupPoint, groupsMenu, divide, draw, replace, toranimMenu, panel, mivtzaim };
})();
