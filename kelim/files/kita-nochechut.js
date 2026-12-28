// נוכחות ב"לוח דיגיטלי לכיתה": נשמרת לפי יום ולפי השיעור שבמערכת השעות, ויורדת לאקסל.
//
// k.noch[תאריך][שיעור] = { n: שם השיעור, f: משעה, t: עד שעה, m: { שם ילד: 'x' / 'l' / 'j' } }
//   שיעור = שעת ההתחלה שלו ("08:30"), או 'd' = כל היום. x = חסר, l = איחר, j = חסר באישור. מי שלא כתוב ב-m היה נוכח.
//   שיעור שאין לו רישום = עוד לא רשמו בו נוכחות (זה לא אותו דבר כמו "כולם כאן").
// k.absent[תאריך] = מי חסר עכשיו. מתעדכן מכאן, ו"מי עונה?" והכלים האחרים קוראים אותו.
window.NOCHECHUT = (function () {
  'use strict';
  const I = IVRI, DAY = 'd', NAME = { x: 'חסר', l: 'איחר', j: 'חסר באישור' }, ICON = { x: '✗', l: '⏰', j: '✗' };
  const esc = K.esc;
  const mins = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const today = () => I.iso(I.today());
  const at = iso => new Date(iso + 'T12:00:00');
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o || {}, k);
  const miss = s => s === 'x' || s === 'j';
  const WD = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

  /* ---------- השיעורים ---------- */
  // בהפסקות לא רושמים נוכחות, אלא אם המורה סימן אחרת במערכת השעות
  const counts = r => r.noch != null ? !!r.noch : !/הפסק|ארוח|סעוד|צהרי|הסע/.test(r.name || '');
  const byLesson = k => k.nochBy !== 'd' && (k.sched || []).some(r => counts(r) && mins(r.from) != null && mins(r.to) != null);
  // הרישום של יום. מה שסומן לפני שהיה רישום לפי שיעור נחשב "כל היום"
  function dayRec(k, iso) {
    if (k.noch && k.noch[iso]) return k.noch[iso];
    const old = (k.absent || {})[iso];
    if (!Array.isArray(old) || !old.length) return {};
    const m = {}; old.forEach(n => { m[n] = 'x'; });
    return { [DAY]: { n: '', f: '', t: '', m } };
  }
  // השיעורים של יום: מה שנרשם, ועוד השיעורים שבמערכת השעות שעוד לא נרשמו
  function lessons(k, iso) {
    const rec = dayRec(k, iso), wd = at(iso).getDay();
    const L = Object.keys(rec).filter(x => x !== DAY && mins(x) != null).map(x => ({ key: x, n: rec[x].n, f: x, t: rec[x].t || x, own: true }));
    // היום: לפי הסדר של היום, גם אם המורה שינה אותו. מה שנוסף רק להיום, או המשך של שיעור שנחתך, הוא לא שיעור חדש
    if (byLesson(k)) (iso === today() ? SEDER.rows(k) : k.sched || []).forEach(r => {
      const a = mins(r.from), b = mins(r.to);
      if (a == null || b == null || !counts(r) || (r.days && r.days.length && !r.days.includes(wd))) return;
      const same = L.find(x => x.key === r.from);
      if (same) { if (iso === today() && r.name) same.n = r.name; return; }
      // המערכת השתנתה אחרי שכבר רשמו: לא מוסיפים שיעור על השעה של שיעור שכבר נרשם
      if (L.some(x => x.own && a < Math.max(mins(x.t), mins(x.f) + 1) && mins(x.f) < b)) return;
      L.push({ key: r.from, n: r.name || '', f: r.from, t: r.to, own: false });
    });
    L.sort((a, b) => mins(a.f) - mins(b.f));
    L.forEach((x, i) => { x.no = i + 1; x.n = x.n || 'שיעור ' + (i + 1); });
    return L;
  }
  // השיעור של עכשיו: מה שמתקיים, ובהפסקה - השיעור שהיה לפניה (ולפני השיעור הראשון - הראשון)
  function autoKey(k) {
    const L = lessons(k, today()); if (!byLesson(k) || !L.length) return DAY;
    const n = nowMin();
    const cur = L.find(x => mins(x.f) <= n && n < mins(x.t)) || L.filter(x => mins(x.f) <= n).pop() || L[0];
    return cur.key;
  }
  // המורה יכול לבחור שיעור אחר. הבחירה מתבטלת לבד כשמתחיל שיעור חדש
  let pick = null;
  function key(k) {
    const a = autoKey(k);
    if (pick && pick.k === k && pick.iso === today() && pick.auto === a && (pick.key === DAY || lessons(k, today()).some(x => x.key === pick.key))) return pick.key;
    pick = null; return a;
  }
  const choose = (k, v) => { pick = { k, iso: today(), auto: autoKey(k), key: v }; };

  /* ---------- מי חסר ---------- */
  // m = הסימונים, src: own = נרשם בשיעור הזה, day = נרשם "כל היום", carry = הועתק מהשיעור הקודם ועוד לא אושר, '' = לא נרשם
  function marks(k, iso, ky) {
    const rec = dayRec(k, iso);
    if (rec[ky]) return { m: rec[ky].m || {}, src: 'own' };
    if (ky === DAY) return { m: {}, src: '' };
    const prev = Object.keys(rec).filter(x => x !== DAY && mins(x) != null && mins(x) < mins(ky)).sort((a, b) => mins(a) - mins(b)).pop();
    if (prev) { const m = {}; Object.keys(rec[prev].m || {}).forEach(n => { if (miss(rec[prev].m[n])) m[n] = rec[prev].m[n]; }); return { m, src: 'carry' }; }
    if (rec[DAY]) return { m: rec[DAY].m || {}, src: 'day' };
    return { m: {}, src: '' };
  }
  const now = k => marks(k, today(), key(k));
  // פותח רישום לשיעור (מתוך מה שמוצג בו עכשיו) ומחזיר אותו
  function open(k, iso, ky) {
    const m = Object.assign({}, marks(k, iso, ky).m), l = lessons(k, iso).find(x => x.key === ky) || {};
    k.noch = k.noch || {};
    const d = k.noch[iso] = Object.assign({}, dayRec(k, iso));
    if (!d[ky]) d[ky] = { n: l.n || '', f: l.f || '', t: l.t || '', m };
    else if (l.n) d[ky].n = l.n;
    return d[ky];
  }
  function sync(k, iso) {
    k.absent = k.absent || {};
    const L = lessons(k, iso).filter(x => x.own);
    const ky = iso === today() ? autoKey(k) : L.length ? L[L.length - 1].key : DAY;
    const { m } = marks(k, iso, ky), a = Object.keys(m).filter(n => miss(m[n]));
    if (a.length) k.absent[iso] = a; else delete k.absent[iso];
  }
  // לחיצה על ילד: נמצא ← חסר ← איחר ← נמצא. בטבלה יש גם "חסר באישור"
  function toggle(k, iso, ky, name, full) {
    const r = open(k, iso, ky), late = k.nochLate !== false;
    const order = ['', 'x'].concat(late ? ['l'] : [], full ? ['j'] : []);
    const cur = has(r.m, name) ? r.m[name] : '', i = order.indexOf(cur), next = i < 0 ? '' : order[(i + 1) % order.length];
    if (next) r.m[name] = next; else delete r.m[name];
    sync(k, iso); return next;
  }
  const approve = (k, iso, ky) => { open(k, iso, ky); sync(k, iso); };
  function clear(k, iso, ky) {
    const d = Object.assign({}, dayRec(k, iso)); delete d[ky];
    k.noch = k.noch || {}; if (Object.keys(d).length) k.noch[iso] = d; else delete k.noch[iso];
    if (!k.noch[iso] && k.absent) delete k.absent[iso];
    sync(k, iso);
  }

  /* ---------- סיכום לטווח תאריכים ---------- */
  function dates(k, from, to) {
    return [...new Set([...Object.keys(k.noch || {}), ...Object.keys(k.absent || {})])].filter(d => /^\d{4}-\d\d-\d\d$/.test(d) && d >= from && d <= to && Object.keys(dayRec(k, d)).length).sort();
  }
  // units = כל השיעורים שנרשמה בהם נוכחות; open = שיעורים שכבר עברו ולא נרשמו
  function collect(k, from, to) {
    const units = []; let skipped = 0;
    const ds = dates(k, from, to);
    ds.forEach(iso => {
      const rec = dayRec(k, iso), L = lessons(k, iso);
      if (!L.length) { if (rec[DAY]) units.push({ iso, no: '', n: 'כל היום', f: '', t: '', m: rec[DAY].m || {} }); return; }
      L.forEach(l => {
        const r = rec[l.key] || rec[DAY];
        if (r) units.push({ iso, no: l.no, n: l.n, f: l.f, t: l.t, m: r.m || {} });
        else if (iso < today() || mins(l.t) <= nowMin()) skipped++;
      });
    });
    return { days: ds.length, units, skipped };
  }
  function stats(C, name) {
    const s = { x: 0, j: 0, l: 0, full: 0, n: C.units.length }, by = {};
    C.units.forEach(u => {
      const v = has(u.m, name) ? u.m[name] : '', d = by[u.iso] = by[u.iso] || [0, 0]; d[0]++;
      if (miss(v)) { s.x++; d[1]++; if (v === 'j') s.j++; } else if (v === 'l') s.l++;
    });
    Object.values(by).forEach(d => { if (d[0] === d[1]) s.full++; });
    return s;
  }
  // שמות הכיתה, ואחריהם מי שנרשם פעם וכבר לא ברשימה
  function allNames(names, C) { const out = names.slice(); C.units.forEach(u => Object.keys(u.m).forEach(n => { if (NAME[u.m[n]] && !out.includes(n)) out.push(n); })); return out; }

  /* ---------- אקסל ---------- */
  const heb = iso => I.text(at(iso)), num = iso => iso.split('-').reverse().join('/');
  function sheets(k, names, from, to) {
    const C = collect(k, from, to), N = allNames(names, C), H = s => ({ v: s, s: 'head' }), CC = v => ({ v, s: 'mid' }), S = { x: 'red', l: 'orange', j: 'gray' };
    const title = 'נוכחות - ' + k.name, span = from === to ? 'יום ' + WD[at(from).getDay()] + ', ' + heb(from) + ' (' + num(from) + ')' : heb(from) + ' - ' + heb(to) + ' (' + num(from) + ' - ' + num(to) + ')';
    const top = [[{ v: title, s: 'title' }], [{ v: span, s: 'note' }]];
    const sum = top.concat([[H('תלמיד'), H('ימים שחסר כל היום'), H('שיעורים שחסר'), H('מתוכם באישור'), H('איחורים'), H('שיעורים שנרשמו'), H('אחוז נוכחות')]],
      N.map(n => { const s = stats(C, n); return [n, CC(s.full), s.x ? { v: s.x, s: 'red' } : CC(0), CC(s.j), s.l ? { v: s.l, s: 'orange' } : CC(0), CC(s.n), CC(s.n ? Math.round((s.n - s.x) / s.n * 100) + '%' : '')]; }));
    if (C.skipped) sum.push([], [{ v: 'שיעורים שעברו ולא נרשמה בהם נוכחות: ' + C.skipped + ' (הם לא נכנסים לחשבון)', s: 'note' }]);
    // טבלה: ילד בכל שורה, שיעור בכל עמודה
    const r1 = [H('')], r2 = [H('תלמיד')], merges = [];
    let i = 0;
    while (i < C.units.length) {
      let j = i; while (j < C.units.length && C.units[j].iso === C.units[i].iso) j++;
      const iso = C.units[i].iso;
      for (let q = i; q < j; q++) { r1.push(H(q === i ? 'יום ' + WD[at(iso).getDay()] + ', ' + heb(iso) + ' (' + num(iso) + ')' : '')); r2.push(H(C.units[q].n + (C.units[q].f ? ' ' + C.units[q].f : ''))); }
      if (j - i > 1) merges.push(Excel.col(i + 1) + '1:' + Excel.col(j) + '1');
      i = j;
    }
    const grid = [r1, r2].concat(N.map(n => [n].concat(C.units.map(u => { const v = has(u.m, n) ? u.m[n] : ''; return NAME[v] ? { v: NAME[v], s: S[v] } : { v: '✓', s: 'green' }; }))));
    // רשימה להקלדה: רק חיסורים ואיחורים, לפי סדר התאריכים והשיעורים
    const list = [['תאריך', 'יום', 'תאריך עברי', 'מספר השיעור', 'השיעור', 'משעה', 'עד שעה', 'תלמיד', 'חיסור או איחור', 'מוצדק'].map(H)];
    C.units.forEach(u => N.forEach(n => {
      const v = has(u.m, n) ? u.m[n] : ''; if (!NAME[v]) return;
      list.push([at(u.iso), CC(WD[at(u.iso).getDay()]), CC(heb(u.iso)), CC(u.no), u.n, CC(u.f), CC(u.t), n, { v: v === 'l' ? 'איחור' : 'חיסור', s: S[v] }, CC(v === 'j' ? 'כן' : 'לא')]);
    }));
    if (list.length === 1) list.push(['לא נרשמו חיסורים או איחורים']);
    return [
      { name: 'סיכום', rows: sum, widths: [24, 18, 14, 14, 12, 15, 13], head: 3, side: 1, merges: ['A1:G1', 'A2:G2'] },
      { name: 'טבלה לפי שיעור', rows: grid, widths: [24].concat(C.units.map(() => 15)), head: 2, side: 1, merges },
      { name: 'רשימה להקלדה', rows: list, widths: [13, 10, 18, 13, 20, 10, 10, 24, 16, 10] }
    ];
  }
  function range(kind) {
    const t = I.today(), iso = I.iso, sun = I.addDays(t, -t.getDay());
    if (kind === 'week') return [iso(sun), iso(t)];
    if (kind === 'last') return [iso(I.addDays(sun, -7)), iso(I.addDays(sun, -1))];
    if (kind === 'month') { const p = I.parts(t); return p ? [iso(I.addDays(t, 1 - p.day)), iso(t)] : [iso(I.addDays(t, -29)), iso(t)]; }
    return [iso(t), iso(t)];
  }

  /* ---------- השורה שמתחת לשמות, על הלוח ---------- */
  function bar(k, total) {
    const ky = key(k), M = now(k), v = Object.values(M.m), x = v.filter(miss).length, l = v.filter(s => s === 'l').length;
    const L = lessons(k, today());
    const sel = byLesson(k) && L.length ? `<select class="kn-sel" data-les aria-label="באיזה שיעור לרשום" title="באיזה שיעור לרשום נוכחות">${L.map(o => `<option value="${esc(o.key)}"${o.key === ky ? ' selected' : ''}>${o.own ? '✔ ' : ''}${esc(o.n)}</option>`).join('')}<option value="${DAY}"${ky === DAY ? ' selected' : ''}>כל היום</option></select>` : '';
    const own = M.src === 'own';
    return sel + (own ? '' : `<button class="wbtn kn-ok" data-ok title="${M.src === 'carry' ? 'הסימונים הגיעו מהשיעור הקודם. לחיצה רושמת אותם גם בשיעור הזה' : 'לרשום את הנוכחות כמו שהיא עכשיו'}">✔ ${x ? 'לאישור' : 'כולם כאן'}</button>`) +
      `<span class="km-sum">${own || x || l ? (own ? '✔ נרשם · ' : '') + (x ? 'חסרים: ' + x : 'כולם כאן') + (l ? ' · איחרו: ' + l : '') + (x ? ' · נוכחים: ' + Math.max(0, total - x) : '') : 'עוד לא נרשם'}</span><button class="wbtn" data-tbl title="טבלת הנוכחות והורדה לאקסל">📊 טבלה</button>`;
  }
  function bindBar(el, ctx) {
    const k = ctx.kita, q = s => el.querySelector(s), stop = f => e => { e.stopPropagation(); f(e); };
    if (q('[data-les]')) q('[data-les]').onchange = e => { choose(k, e.target.value); ctx.live(); };
    if (q('[data-ok]')) q('[data-ok]').onclick = stop(() => { approve(k, today(), key(k)); K.snd.tick(); ctx.save(); ctx.live(); });
    if (q('[data-tbl]')) q('[data-tbl]').onclick = stop(() => ctx.settings('noch'));
  }

  /* ---------- הלשונית "נוכחות" בהגדרות ---------- */
  let kind = 'week';
  function pane(box, ctx) {
    const k = ctx.kita; let iso = today(), custom = range('month');
    box.innerHTML = '<div data-top></div><div class="sec" data-exp></div><div class="sec" data-opt></div>';
    const top = box.querySelector('[data-top]'), exp = box.querySelector('[data-exp]'), opt = box.querySelector('[data-opt]');
    const names = () => ctx.names();
    const done = () => { ctx.save(); drawTop(); drawSum(); };

    function drawTop() {
      const old = top.querySelector('.kn-wrap'), sx = old ? old.scrollLeft : 0, sy = old ? old.scrollTop : 0;
      const L = lessons(k, iso), rec = dayRec(k, iso);
      const cols = L.length ? L.slice() : [{ key: DAY, n: 'כל היום', f: '', own: !!rec[DAY] }];
      if (L.length && rec[DAY]) cols.unshift({ key: DAY, n: 'כל היום', f: '', own: true });
      const M = cols.map(c => marks(k, iso, c.key)), N = names().slice();
      Object.values(rec).forEach(r => Object.keys(r.m || {}).forEach(n => { if (!N.includes(n)) N.push(n); }));
      top.innerHTML = `<div class="kn-day"><button class="btn ghost sm" data-d="-1">→ הקודם</button><b>יום ${WD[at(iso).getDay()]}, ${esc(heb(iso))}</b><button class="btn ghost sm" data-d="1" ${iso >= today() ? 'disabled' : ''}>הבא ←</button>${iso !== today() ? '<button class="btn sm" data-d="0">להיום</button>' : ''}</div>` +
        (N.length ? `<p class="muted small kn-hint">לחיצה על משבצת מחליפה: ✓ נמצא, <span class="kn-x">✗ חסר</span>${k.nochLate !== false ? ', <span class="kn-l">⏰ איחר</span>' : ''}, <span class="kn-j">✗ באישור</span>. משבצת חיוורת = בשיעור הזה עוד לא נרשמה נוכחות.</p>
        <div class="kn-wrap"><table class="kn"><thead><tr><th>תלמיד</th>${cols.map((c, i) => `<th><span>${esc(c.n)}</span>${c.f ? `<small dir="ltr">${esc(c.f)}</small>` : ''}${M[i].src === 'own' ? `<button class="btn ghost sm" data-clr="${i}" title="למחוק את הרישום של השיעור הזה" aria-label="מחיקת הרישום: ${esc(c.n)}">🗑</button>` : `<button class="btn sm" data-ok="${i}" title="לרשום את השיעור הזה כמו שהוא מוצג">✔ ${Object.keys(M[i].m).length ? 'לאישור' : 'כולם כאן'}</button>`}</th>`).join('')}</tr></thead>
        <tbody>${N.map((n, j) => `<tr><th>${esc(n)}</th>${cols.map((c, i) => { const s = has(M[i].m, n) && NAME[M[i].m[n]] ? M[i].m[n] : ''; return `<td><button class="kn-c ${s ? 'kn-' + s : ''}${M[i].src === 'own' ? '' : ' pale'}" data-n="${j}" data-c="${i}" aria-label="${esc(n)}, ${esc(c.n)}: ${NAME[s] || 'נמצא'}${M[i].src === 'own' ? '' : ' (לא נרשם)'}">${ICON[s] || '✓'}${s === 'j' ? '<small>באישור</small>' : ''}</button></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="muted">קודם מקלידים את שמות התלמידים, בלשונית "👦 התלמידים".</p>');
      const w = top.querySelector('.kn-wrap'); if (w) { w.scrollLeft = sx; w.scrollTop = sy; }
      top.onclick = e => {
        const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
        if (d.d) { iso = d.d === '0' ? today() : I.iso(I.addDays(at(iso), +d.d)); if (iso > today()) iso = today(); return drawTop(); }
        if (d.ok) { approve(k, iso, cols[+d.ok].key); return done(); }
        if (d.clr) { if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'למחוק?'; return; } clear(k, iso, cols[+d.clr].key); return done(); }
        if (d.n) { const n = +d.n, c = +d.c; toggle(k, iso, cols[c].key, N[n], true); done(); const f = top.querySelector(`[data-n="${n}"][data-c="${c}"]`); if (f) f.focus({ preventScroll: true }); }
      };
    }
    const span = () => { const r = kind === 'custom' ? custom : range(kind); return r[0] <= r[1] ? r : [r[1], r[0]]; };
    function drawExp() {
      exp.innerHTML = `<h4>📊 הורדה לאקסל</h4><div class="seg" role="group" aria-label="לאיזה זמן">${[['day', 'היום'], ['week', 'השבוע'], ['last', 'השבוע שעבר'], ['month', 'החודש העברי'], ['custom', 'תאריכים אחרים']].map(x => `<button data-k="${x[0]}" class="${kind === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>
        ${kind === 'custom' ? `<div class="row" style="margin-top:8px">מתאריך <input type="date" data-r="0" value="${custom[0]}" max="${today()}" aria-label="מתאריך"> עד <input type="date" data-r="1" value="${custom[1]}" max="${today()}" aria-label="עד תאריך"></div>` : ''}
        <p class="small" data-sum style="margin:8px 0"></p><button class="btn gold" data-x>📊 הורדת קובץ אקסל</button>
        <details class="small" style="margin-top:10px"><summary>איך מעבירים את זה לסמארט סקול, לתיק־תק או למערכת אחרת?</summary><p style="margin:6px 0 0">בקובץ יש גיליון "רשימה להקלדה": כל חיסור ואיחור לפי תאריך ומספר השיעור, באותו סדר שבו ממלאים במערכת. פותחים אותו ליד המערכת ומסמנים לפי הסדר. המערכת של בית הספר היא ששולחת את הנתונים למשרד החינוך.</p></details>`;
      drawSum();
    }
    function drawSum() {
      const [a, b] = span(), C = collect(k, a, b), S = allNames(names(), C).map(n => stats(C, n)), t = f => S.reduce((x, s) => x + s[f], 0);
      exp.querySelector('[data-sum]').innerHTML = `<b>${esc(a === b ? heb(a) : heb(a) + ' - ' + heb(b))}</b>: ` + (C.units.length ? `${C.days === 1 ? 'יום אחד' : C.days + ' ימים'} עם נוכחות · חיסורים: ${t('x')} · איחורים: ${t('l')}` + (C.skipped ? `<br><span class="muted">שיעורים שעברו ולא נרשמו: ${C.skipped}</span>` : '') : 'עוד לא נרשמה נוכחות בזמן הזה.');
      exp.querySelector('[data-x]').disabled = !C.units.length;
    }
    exp.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.k) { kind = b.dataset.k; return drawExp(); }
      if ('x' in b.dataset) { const [f, t] = span(); Excel.download('נוכחות ' + k.name + ' ' + (f === t ? num(f) : num(f) + ' עד ' + num(t)).replace(/\//g, '.'), sheets(k, names(), f, t)); K.toast('הקובץ ירד לתיקיית ההורדות'); }
    };
    exp.onchange = e => { const r = e.target.dataset.r; if (r && /^\d{4}-\d\d-\d\d$/.test(e.target.value)) { custom[+r] = e.target.value; drawSum(); } };
    function drawOpt() {
      const sch = (k.sched || []).length;
      opt.innerHTML = `<h4>⚙️ איך רושמים</h4><label class="chk"><input type="checkbox" data-o="by" ${k.nochBy !== 'd' ? 'checked' : ''}> לרשום נוכחות בכל שיעור לפי מערכת השעות (בלי סימון: פעם אחת ביום)</label>
        ${sch ? '' : '<p class="small muted" style="margin:0">כדי לרשום לפי שיעור צריך למלא קודם את "🔔 מערכת שעות". עד אז נרשם לפי יום.</p>'}
        <label class="chk"><input type="checkbox" data-o="late" ${k.nochLate !== false ? 'checked' : ''}> לסמן גם איחורים (לחיצה שנייה על הילד)</label>`;
    }
    opt.onchange = e => {
      const o = e.target.dataset.o;
      if (o === 'by') { if (e.target.checked) delete k.nochBy; else k.nochBy = 'd'; }
      if (o === 'late') { if (e.target.checked) delete k.nochLate; else k.nochLate = false; }
      done();
    };
    drawTop(); drawExp(); drawOpt();
  }

  return { counts, key, now, marks, toggle, today, collect, stats, sheets, lessons, bar, bindBar, pane, miss, NAME, range };
})();
