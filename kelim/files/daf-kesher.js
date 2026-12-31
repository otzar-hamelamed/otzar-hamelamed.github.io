// דף קשר שבועי להורים: המורה ממלא חלקים, הדף מסתדר לבד על A4, ומדפיסים או שולחים.
// צריך לפניו: klei.js, ivri.js, excel.js, mitztayen.js (המצטיינים והתורנים), mischakim-maagar.js (שאלות לפרשה), daf-kesher-word.js (קובצי וורד)
//
// מאיפה באים הדברים:
//   מצטיינים - לוח הנקודות (MZ.data), ניצלו נקודות - המבצעים (MIV.log), תורנים - לוח התורנים, "מה למדנו" - היומן של "לוח דיגיטלי לכיתה".
//   הם מתעדכנים לבד. מה שהמורה שינה ביד נשאר כמו שכתב, וכפתור "להביא שוב" מחזיר למה שבלוחות.
//
// נשמר ב-otzar_daf_kesher_v1 (ובענן, assets/js/anan.js):
//   'רשימה|תאריך של יום ראשון' = { חלק: {...} }     מה שכתוב בדף של אותו שבוע:
//       mz, tor, niz: { ov: { מפתח השורה: { ic, name, who } }, add: [{ id, ic, name, who }], hide: [מפתחות], note }
//       mz.pl = כמה מקומות היו בדף כשהדפיסו או שלחו אותו (כדי שהרשימה של כל השבועות לא תשתנה אחר כך)
//       lam, hod, sip, x...: { text },  qa: { list: [{ q, a }] }
//   'look:רשימה' = { order, off, wide, titles, form, kita, school, morah, bracha, theme, pages, places, pts, cnt, tor, ans }   נשאר משבוע לשבוע
//   'tav:מזהה' = { name, look }   תבניות שהמורה שמר
//
// קישור להורים: כל הדף נמצא בתוך הקישור עצמו (#d=...). מה שאחרי # לא נשלח לשרת, ולכן שמות התלמידים לא נשמרים באתר.
(function () {
  'use strict';
  const { $, esc, store, lists } = K, I = IVRI;
  const KEY = 'otzar_daf_kesher_v1', SITE = 'https://otzar-hamelamed.github.io', FILE = '/kelim/files/daf-kesher.html';
  const THEMES = { zahav: 'קלף וזהב', malchut: 'כחול מלכותי', yaar: 'ירוק וזהב', argaman: 'ארגמן', lavan: 'לבן (חוסך דיו)' };
  // הצורה של הדף
  const FORMS = { kart: 'כרטיסים בשני טורים', iton: 'עיתון', michtav: 'מכתב, טור אחד' };
  const SECS = {
    hod: '📢 הודעות מהרב', mz: '🏆 מצטייני השבוע', lam: '📚 מה למדנו השבוע', tor: '🧹 התורנים המצטיינים',
    qa: '🕯️ שאלות לשולחן שבת', sip: '📖 סיפור לשבת', niz: '🎁 ניצלו נקודות'
  };
  const ORDER = Object.keys(SECS);
  // תבניות מוכנות: מה יש בדף (לפי הסדר), מה לכל הרוחב, ובאיזו צורה. התוכן שנכתב לא נמחק כשמחליפים תבנית
  const TAV = [
    { id: 'male', name: 'דף מלא', desc: 'כל החלקים, בכרטיסים.', on: ['hod', 'mz', 'lam', 'tor', 'qa', 'sip'], wide: ['hod', 'mz', 'sip'], form: 'kart', theme: 'zahav', ans: 'under' },
    { id: 'katzar', name: 'דף קצר', desc: 'הודעות, מה למדנו ומצטיינים. עמוד אחד באותיות גדולות.', on: ['hod', 'lam', 'mz'], wide: ['hod', 'lam', 'mz'], form: 'kart', theme: 'yaar', ans: 'under' },
    { id: 'shabbat', name: 'שולחן שבת', desc: 'השאלות ככרטיסים לגזירה, עם התשובה הפוכה, וסיפור.', on: ['qa', 'sip', 'lam'], wide: ['qa', 'sip', 'lam'], form: 'kart', theme: 'malchut', ans: 'grid' },
    { id: 'iton', name: 'עיתון הכיתה', desc: 'כמו עיתון: טורים וכותרות, בלי מסגרות לכל חלק.', on: ['lam', 'hod', 'sip', 'mz', 'tor', 'qa'], wide: ['mz'], form: 'iton', theme: 'zahav', ans: 'end' },
    { id: 'michtav', name: 'מכתב להורים', desc: 'טור אחד, פשוט ונקי, וחוסך דיו.', on: ['hod', 'lam', 'qa'], wide: [], form: 'michtav', theme: 'lavan', ans: 'under' },
    { id: 'mitz', name: 'מצטייני השבוע', desc: 'מצטיינים ותורנים בגדול, ומילה מהרב.', on: ['mz', 'tor', 'hod'], wide: ['mz', 'tor', 'hod'], form: 'kart', theme: 'argaman', ans: 'under' }
  ];
  const WANT = [['📖', 'תפילה'], ['📚', 'לימוד'], ['❤️', 'אהבת ישראל']];   // תמיד יש להם שורה, גם כשאין נקודות
  const uid = () => 'x' + Date.now().toString(36) + Math.floor(K.rnd() * 1e4).toString(36);
  const day = s => new Date(s + 'T12:00:00'), plus = (s, n) => I.iso(I.addDays(day(s), n));
  const thisWeek = () => MZ.week(0)[0];

  /* ===================================================================
     הדף עצמו (גם למורה וגם להורים). d = { t, kita, sub, week, bracha, theme, secs: [{ k, t, w, ... }] }
     =================================================================== */
  const CORNER = c => `<svg xmlns="http://www.w3.org/2000/svg" class="cr ${c}" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M98 4C60 4 42 10 34 30 28 46 40 56 50 48 58 41 50 31 43 36"/><path d="M96 98C96 60 90 42 70 34 54 28 44 40 52 50 59 58 69 50 64 43"/><path d="M92 9C74 12 62 20 62 38M91 8C88 26 80 38 62 38"/><path d="M98 4 70 30" stroke-width="1.4"/><circle cx="62" cy="38" r="3.2" fill="currentColor"/></svg>`;
  const CROWN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60" fill="currentColor"><path d="M10 48 4 16l22 14L50 4l24 26 22-14-6 32z"/><rect x="10" y="51" width="80" height="6" rx="2"/><circle cx="4" cy="13" r="4"/><circle cx="50" cy="4" r="4"/><circle cx="96" cy="13" r="4"/></svg>';
  // שורות של טקסט. "חומש: ..." בתחילת שורה מודגש
  const paras = t => String(t).split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = /^([^:]{1,26}):\s+(.+)$/.exec(l); return `<p>${m ? `<b>${esc(m[1])}:</b> ${esc(m[2])}` : esc(l)}</p>`; }).join('');
  // "שאלה = תשובה" בכל שורה, או שאלה ומתחתיה "תשובה: ..."
  const qas = t => String(t).replace(/\n\s*(?:תשובה|ת)\s*[:'׳]\s*/g, ' = ').split('\n').map(l => l.replace(/^[\s*•-]*(\d+\s*[.)]\s*)?(?:(?:שאלה|ש)\s*[:'׳]\s*)?/, '').trim()).filter(Boolean).map(l => { const i = l.indexOf('='); return i < 0 ? { q: l, a: '' } : { q: l.slice(0, i).trim(), a: l.slice(i + 1).trim() }; }).filter(x => x.q);

  function body(s, web) {
    if (s.k === 'mz') return `<div class="md" style="--n:${s.w ? Math.min(s.rows.length, s.rows.length === 4 ? 4 : 3) : Math.min(2, s.rows.length)}">${s.rows.map(r => `<div><div class="i">${esc(r.ic)}</div><div class="k">${esc(r.name)}</div><div class="v">${esc(r.who)}</div></div>`).join('')}</div>`;
    if (s.k === 'tor' || s.k === 'niz') return s.rows.map(r => `<div class="tr"><div class="k">${esc(r.ic)} ${esc(r.name)}</div><div class="v">${esc(r.who)}</div></div>`).join('') + (s.note ? `<div class="nt">${paras(s.note)}</div>` : '');
    if (s.k === 'qa') {
      const Q = s.list, A = web ? (s.ans === 'none' ? 'none' : 'web') : s.ans || 'under';
      if (A === 'grid') return `<div class="gq">${Q.map(x => `<div><div class="gt">${esc(x.q)}</div>${x.a ? `<div class="ga">${esc(x.a)}</div>` : ''}</div>`).join('')}</div>`;
      return Q.map((x, i) => `<div class="q"><span class="n">${i + 1}.</span> ${esc(x.q)}${!x.a ? '' : A === 'under' ? `<br/><span class="a">תשובה: ${esc(x.a)}</span>` : A === 'web' ? `<details><summary>לתשובה</summary><div class="a">${esc(x.a)}</div></details>` : ''}</div>`).join('') +
        (A === 'end' && Q.some(x => x.a) ? `<div class="ud"><b>תשובות:</b> ${Q.map((x, i) => x.a ? `<b>${i + 1}.</b> ${esc(x.a)}` : '').filter(Boolean).join(' &#160; ')}</div>` : '');
    }
    return paras(s.text);
  }
  const card = s => `<div class="c${s.w ? ' w' : ''}${s.w && s.text && s.text.length > 260 ? ' cols' : ''}"><h2>${esc(s.t)}</h2><div class="b">${body(s)}</div></div>`;
  function pageHTML(d, secs, n, of) {
    const first = n === 1;
    return `<div class="dk${first ? '' : ' p2'}" data-t="${esc(d.theme)}" data-f="${esc(d.form)}"><div class="f1"></div><div class="f2"></div>${first ? CORNER('r') + CORNER('l') : ''}
      <div class="in">${first ? '<div class="bh">בס"ד</div>' : ''}<div class="hd">${CROWN}<h1>${esc(d.t)}${d.kita ? ' · ' + esc(d.kita) : ''}</h1>${d.sub ? `<div class="s1">${esc(d.sub)}</div>` : ''}${d.week ? `<div class="s2">${esc(d.week)}</div>` : ''}</div>
      <div class="bd"><div class="fl">${secs.map(card).join('')}</div></div>
      ${n === of && d.bracha ? `<div class="bl">${esc(d.bracha)}</div>` : ''}<div class="ft">${of > 1 ? `עמוד ${n} מתוך ${of} · ` : ''}א אוצר למורה · otzar-hamelamed.github.io</div></div></div>`;
  }

  /* ---------- סידור לבד על A4: האותיות הכי גדולות שנכנסות ---------- */
  const MAX = 25, MIN = 9.5, SMALL = 13;   // בפיקסלים של 96 לאינץ': 13 = בערך 10 נקודות
  const lab = document.createElement('div'); lab.style.cssText = 'position:absolute;top:0;right:-3000px;visibility:hidden;pointer-events:none'; lab.setAttribute('aria-hidden', 'true');
  function room(el) { const b = el.querySelector('.bd'), s = getComputedStyle(b); return (b.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom)) * .985; }   // קצת אוויר, כדי שגם במדפסת ובתמונה זה ייכנס
  function fits(el, f) { el.style.setProperty('--fs', f + 'px'); const c = el.querySelector('.fl'); return c.offsetHeight <= room(el) && c.scrollWidth <= c.clientWidth + 1; }
  function best(el, lo) {
    if (!fits(el, lo)) return 0;
    let a = lo, b = MAX; if (fits(el, b)) return b;
    while (b - a > .15) { const m = (a + b) / 2; if (fits(el, m)) a = m; else b = m; }
    return Math.floor(a * 10) / 10;
  }
  // מחזיר { html: [עמודים], cut: האם נחתך, small: אותיות קטנות }
  function layout(d, want) {
    document.body.appendChild(lab);
    const S = d.secs, make = (secs, n, of) => { lab.innerHTML = pageHTML(d, secs, n, of); return lab.firstElementChild; };
    const finish = (parts, f) => parts.map((p, i) => {
      const el = make(p, i + 1, parts.length); fits(el, f || MIN);
      if (!f) el.querySelector('.bd').style.justifyContent = 'flex-start';   // נחתך: לפחות ההתחלה נראית
      // נשאר מקום ריק: מרווחים בין החלקים
      if (f) for (let g = 12; g <= 26; g++) { el.style.setProperty('--gap', g + 'px'); if (el.querySelector('.fl').offsetHeight > room(el)) { el.style.setProperty('--gap', g - 1 + 'px'); break; } }
      return el.outerHTML;
    });
    let one = want === '2' && S.length > 1 ? 0 : best(make(S, 1, 1), MIN), out;
    if (want !== '1' && S.length > 1 && one < SMALL) {
      let top = 0, at = 0;
      for (let k = 1; k < S.length; k++) {
        const a = best(make(S.slice(0, k), 1, 2), Math.max(MIN, top)); if (!a) continue;
        const b = best(make(S.slice(k), 2, 2), Math.max(MIN, top)), m = Math.min(a, b);
        if (m > top) { top = m; at = k; }
      }
      if (top > one) out = { html: finish([S.slice(0, at), S.slice(at)], top), small: top < SMALL };
      else if (!one) { const k = Math.ceil(S.length / 2); out = { html: finish([S.slice(0, k), S.slice(k)], 0), cut: true }; }
    }
    if (!out) out = { html: finish([S], one), cut: !one, small: one < SMALL };
    lab.remove();
    return out;
  }

  /* ---------- קישור: הדף כולו דחוס בתוך הכתובת ---------- */
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const pipe = async (bytes, T) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(T)).arrayBuffer());
  const pack = async o => b64(await pipe(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('deflate-raw'))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unpack = async t => JSON.parse(new TextDecoder().decode(await pipe(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), new DecompressionStream('deflate-raw'))));

  /* ---------- הדפסה ---------- */
  function printPages(html) {
    const box = $('dk-print'); box.innerHTML = html.join('');
    document.body.classList.add('dk-p');
    // בלי שוליים, רק בהדפסה הזאת
    const pg = document.createElement('style'); pg.textContent = '@page{size:A4 portrait;margin:0}'; document.head.appendChild(pg);
    const done = () => { window.removeEventListener('afterprint', done); document.body.classList.remove('dk-p'); pg.remove(); box.innerHTML = ''; };
    window.addEventListener('afterprint', done);
    setTimeout(() => window.print(), 80);
  }
  const fontsReady = () => document.fonts && document.fonts.load ? Promise.race([Promise.all(['400 16px Assistant', '700 16px Assistant', '800 16px Assistant', '900 16px "Frank Ruhl Libre"', '700 16px "Frank Ruhl Libre"'].map(f => document.fonts.load(f, 'אבג'))).catch(() => {}), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();

  /* ===================================================================
     מה שההורים רואים
     =================================================================== */
  function view(d) {
    const str = x => typeof x === 'string' ? x : '';
    const row = r => ({ ic: str(r && r.ic), name: str(r && r.name), who: str(r && r.who) });
    d = { t: str(d.t), kita: str(d.kita), sub: str(d.sub), week: str(d.week), bracha: str(d.bracha), theme: THEMES[d.theme] ? d.theme : 'zahav', form: FORMS[d.form] ? d.form : 'kart', pages: str(d.pages),
      secs: (Array.isArray(d.secs) ? d.secs : []).map(s => ({ k: str(s.k), t: str(s.t), w: !!s.w, text: str(s.text), note: str(s.note), ans: str(s.ans), list: (Array.isArray(s.list) ? s.list : []).map(x => ({ q: str(x && x.q), a: str(x && x.a) })), rows: (Array.isArray(s.rows) ? s.rows : []).map(row) })) };
    document.title = d.t + (d.kita ? ' - ' + d.kita : '');
    $('main').innerHTML = `<div class="vw"><header><h1>${esc(d.t)}</h1><div>${[d.kita, d.sub].filter(Boolean).map(esc).join(' · ')}</div>${d.week ? `<div class="s2">${esc(d.week)}</div>` : ''}</header>
      ${d.secs.map(s => `<section class="c"><h2>${esc(s.t)}</h2><div class="b">${body(s, true)}</div></section>`).join('')}
      ${d.bracha ? `<div class="bl">${esc(d.bracha)}</div>` : ''}
      <div class="ac"><button class="btn" id="vprint">🖨️ להדפסה בדף מעוצב</button></div>
      <div class="ft">הדף נכתב על ידי המורה של הכיתה, בעזרת <a href="${SITE}/">אוצר למורה</a></div></div>`;
    $('vprint').onclick = async () => { await fontsReady(); printPages(layout(d, d.pages).html); };
  }
  const link = /^#d=([\w-]+)$/.exec(location.hash);
  if (link) {
    document.querySelector('.k-head').remove(); document.body.classList.add('view'); $('main').innerHTML = '';
    unpack(link[1]).then(view).catch(() => { $('main').innerHTML = '<div class="vw"><p style="text-align:center;margin-top:40px">לא הצלחתי לפתוח את דף הקשר. אולי הקישור הועתק רק בחלקו, או שהדפדפן ישן. אפשר לבקש מהמורה את הדף כקובץ PDF או כטקסט.</p></div>'; });
    window.addEventListener('hashchange', () => location.reload());
    return;
  }

  /* ===================================================================
     הנתונים של המורה
     =================================================================== */
  let DB = store.get(KEY, {}), week = thisWeek(), L = null, opened = 'hod', pages = null, timer = 0;
  const dk = () => lists.name + '|' + week;
  const daf = () => DB[dk()] || {};
  const partOf = (id, w) => (DB[lists.name + '|' + w] || {})[id] || {}, part = id => partOf(id, week);
  const LOOK = { order: ORDER, off: [], wide: ['hod', 'mz', 'sip'], titles: {}, kita: null, school: '', morah: '', bracha: null, theme: 'zahav', form: 'kart', pages: 'auto', places: 1, pts: false, cnt: false, tor: 'best', nizl: false, ans: 'under' };
  function look() {
    const own = DB['look:' + lists.name]; let base = {};
    // כיתה חדשה: בית הספר, המורה והעיצוב כמו בכיתה אחרת
    if (!own) { const o = Object.keys(DB).find(k => k.startsWith('look:')); if (o) ['school', 'morah', 'theme', 'pages'].forEach(k => { if (DB[o][k] != null) base[k] = DB[o][k]; }); }
    return Object.assign({}, LOOK, base, own);
  }
  // כל שינוי: קוראים מחדש, משנים רק את מה שצריך, ושומרים
  function write(k, v) {
    DB = store.get(KEY, {}); if (v && Object.keys(v).length) DB[k] = v; else delete DB[k];
    try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { K.toast('אין מקום בדפדפן, והשינוי לא נשמר'); }
  }
  const setLook = p => write('look:' + lists.name, Object.assign(look(), p));
  function setPart(id, p) {
    const d = Object.assign({}, daf()), v = Object.assign({}, part(id), p);
    Object.keys(v).forEach(k => { const x = v[k]; if (x == null || (typeof x === 'object' && !Object.keys(x).length)) delete v[k]; });
    if (Object.keys(v).length) d[id] = v; else delete d[id];
    write(dk(), d);
  }
  const order = () => { const o = look().order.filter(k => SECS[k] || /^x/.test(k)); return o.concat(ORDER.filter(k => !o.includes(k))); };
  const title = id => look().titles[id] || SECS[id] || '⭐ חלק נוסף';

  /* ---------- השבוע: פרשה ותאריך ---------- */
  function shabbat(w) {
    const s = plus(w, 6), P = L && L.shabbatot[s], m = L && L.moadim.find(x => x.start <= s && x.end >= s);
    return { iso: s, parasha: P && P.length ? P : null, name: P && P.length ? 'פרשת ' + P.join('-') : m ? m.name : '' };
  }
  const weekLine = () => { const s = shabbat(week); return (s.name ? s.name + ' · ' : 'שבת ') + I.text(day(s.iso)); };

  /* ---------- מה שבא לבד מהלוחות ---------- */
  // לכל שבוע, לא רק לזה שפתוח. P = השמות עצמם והנקודות, לפי מקומות
  const placesOf = w => partOf('mz', w).pl || look().places;
  function autoMz(w) {
    const o = look(), x = MZ.data(lists.name, w, plus(w, 6), placesOf(w));
    const who = P => P.map(p => p.names.join(', ') + (o.pts ? ' (' + p.n + ')' : '')).join(' | ');
    const rows = x.top.filter(c => !/^[@_]/.test(c.id)).map(c => ({ key: c.id, ic: c.ic, name: c.name, who: who(c.places), P: c.places }));
    if (!rows.length && x.all.length) rows.push({ key: 'all', ic: '🏆', name: 'הכי הרבה נקודות', who: who(x.all), P: x.all });
    const live = rows.length > 0;
    WANT.forEach(([ic, name]) => { if (!rows.some(r => r.name.includes(name))) rows.push({ key: 'w:' + name, ic, name, who: '' }); });
    return { live, rows };
  }
  function autoTor(wk) {
    const o = look(), w = MZ.data(lists.name, wk, plus(wk, 6)).toranim.filter(t => t.week === wk)[0];
    if (!w) return { live: false, rows: [], note: '' };
    const ics = {}; ((((store.get('otzar_toranim_v1', {}).byList || {})[lists.name]) || {}).jobs || []).forEach(j => { ics[j.name] = j.ic; });
    const bestOnly = o.tor === 'best' && w.jobs.some(j => j.who.some(p => p.pts > 0));
    const rows = w.jobs.map(j => ({ key: j.name, ic: ics[j.name] || '⭐', name: j.name, who: j.who.filter(p => !bestOnly || p.pts > 0).map(p => p.name + (o.pts && p.pts ? ' (' + p.pts + ')' : !bestOnly && p.pts > 0 ? ' ⭐' : '')).join(', '), P: j.who.filter(p => p.pts > 0).map(p => ({ place: 1, n: p.pts, names: [p.name] })) })).filter(r => r.who);
    return { live: rows.length > 0, rows, note: w.note, all: o.tor === 'best' && !bestOnly };
  }
  // מי ניצל נקודות השבוע: שורה לכל מבצע. ואם ביקשו - גם על מה אפשר לנצל
  function autoNiz(w) {
    const o = look(), R = [];
    MIV.log(lists.name, w, plus(w, 6)).forEach(e => { let r = R.find(x => x.name === e.name); if (!r) R.push(r = { key: 'n:' + e.name, ic: e.ic, name: e.name, W: {} }); r.W[e.who] = (r.W[e.who] || 0) + e.n; });
    const A = o.nizl ? MIV.active() : [];
    return { live: R.length > 0, rows: R.map(r => ({ key: r.key, ic: r.ic, name: r.name, who: Object.keys(r.W).map(n => n + (o.pts ? ' (' + r.W[n] + ')' : '')).join(', ') })), note: A.length ? 'על מה אפשר לנצל: ' + A.map(p => p.name + ' (' + MZ.nPts(p.n) + ')').join(', ') : '' };
  }
  // היומן "מה למדנו היום" שבלוח הדיגיטלי, של הכיתה שמחוברת לרשימה הזאת
  function autoLam() {
    const kitot = Object.values(store.get('otzar_kita_shelanu_v2', {}).kitot || {}), mine = kitot.filter(k => k && k.list === lists.name);
    const out = [];
    (mine.length ? mine : kitot.length === 1 && !kitot[0].list ? kitot : []).forEach(k => Object.keys(k.log || {}).filter(d => d >= week && d <= plus(week, 6)).sort().forEach(d => {
      const wd = (I.parts(day(d)) || {}).wd || ''; out.push((/^יום /.test(wd) ? wd : 'יום ' + wd) + ': ' + String(k.log[d]).replace(/\s*\n\s*/g, ', '));
    }));
    return out.join('\n');
  }
  const AUTO = { mz: autoMz, tor: autoTor, niz: autoNiz };
  function rowsOf(id, w) {
    const a = AUTO[id](w || week), p = partOf(id, w || week), ov = p.ov || {}, hide = p.hide || [];
    const keys = new Set(a.rows.map(r => r.key));
    // שורה שהמורה תיקן ובינתיים נעלמה מהלוח נשארת בדף
    return a.rows.concat(Object.keys(ov).filter(k => !keys.has(k)).map(k => ({ key: k, ic: '⭐', name: '', who: '' }))).filter(r => !hide.includes(r.key)).map(r => Object.assign({}, r, ov[r.key], ov[r.key] && ov[r.key].who != null ? { P: null } : {}))
      .concat((p.add || []).map(r => Object.assign({ mine: true, key: r.id }, r)));
  }
  const noteOf = () => { const n = part('tor').note; return n != null ? n : autoTor(week).note; };
  const qaOf = () => part('qa').list || [];
  const lamOf = () => { const t = part('lam').text; return t != null ? t : autoLam(); };

  /* ---------- המצטיינים של כל השבועות ----------
     לא נשמרים בנפרד: מחושבים מהדף של כל שבוע (לוח הנקודות, עם מה שהמורה תיקן ביד), ולכן גם שבועות קודמים נמצאים כאן. */
  const clean = t => String(t).replace(/[⭐"'׳״.]/g, '').replace(/\s+/g, ' ').trim();
  // שם שהוקלד → השם שברשימה. "משה" הוא משה כהן רק אם יש משה אחד
  const like = t => { const W = clean(t).split(' '); return lists.names.filter(n => { const w = clean(n).split(' '); return W.every(x => w.includes(x)); }); };
  function known(t) {
    const N = lists.names, c = clean(t); if (!c) return '';
    const same = N.find(n => n === t.trim()) || N.find(n => clean(n) === c); if (same) return same;
    const A = like(t); return A.length === 1 ? A[0] : '';
  }
  // טקסט של שם אחד (אולי "משה (5)", אולי "משה ודוד") → [{ name, n }]
  function person(t) {
    t = t.trim(); if (!clean(t)) return [];
    if (known(t)) return [{ name: known(t) }];
    const m = /^(.*\S)\s*\((\d+)\)$/.exec(t), b = m ? m[1] : t, n = m ? +m[2] : undefined;
    if (known(b)) return [{ name: known(b), n }];
    const two = b.split(/\s+ו(?=\S)/); if (two.length > 1 && two.every(known)) return two.map(x => ({ name: known(x), n }));
    return [{ name: b.replace(/⭐/g, '').trim(), n }];
  }
  const people = r => { const seen = {}; return (r.P ? r.P.flatMap(p => p.names.map(name => ({ name, n: p.n, place: p.place }))) : r.who.split('|').flatMap((x, i) => x.split(/[,;]/).flatMap(person).map(p => Object.assign({ place: i + 1 }, p)))).filter(p => !seen[p.name] && (seen[p.name] = 1)); };
  const winsOf = (id, w) => rowsOf(id, w).filter(r => r.who.trim()).flatMap(r => people(r).map(p => Object.assign({ w, ic: r.ic, cat: r.name.trim() || 'מצטיינים' }, p)));
  // שנת הלימודים: מאלול עד אב
  const YR = {}, yearOf = w => { if (!(w in YR)) { const p = I.parts(day(w)); YR[w] = p ? p.year + (p.month === 'אלול' ? 1 : 0) : 0; } return YR[w]; };
  function weeksWith() {
    const pre = lists.name + '|', W = new Set();
    Object.keys(K.yoman.all()).concat(Object.keys(DB)).forEach(k => { const d = k.slice(pre.length); if (k.startsWith(pre) && /^\d{4}-\d\d-\d\d$/.test(d)) W.add(I.iso(MZ.sunday(day(d)))); });
    return [...W].sort();
  }
  const sumUp = wins => { const T = {}; wins.forEach(x => { const t = T[x.name] = T[x.name] || { n: 0, W: [], cats: {}, last: '' }; t.n++; if (!t.W.includes(x.w)) t.W.push(x.w); t.cats[x.cat] = (t.cats[x.cat] || 0) + 1; if (x.w > t.last) t.last = x.w; }); return T; };
  // מה היה לפני השבוע שפתוח, באותה שנת לימודים. מחושב פעם אחת, ומתאפס כשמשהו משתנה
  let was = null;
  const before = () => was || (was = sumUp(weeksWith().filter(w => w < week && yearOf(w) === yearOf(week)).flatMap(w => winsOf('mz', w))));
  const NTH = ['', '', 'שנייה', 'שלישית', 'רביעית', 'חמישית', 'שישית', 'שביעית', 'שמינית', 'תשיעית', 'עשירית'];
  // השורות כמו שהן יוצאות בדף: אם ביקשו, ליד השם כתוב "(פעם שלישית)"
  function shown(id) {
    const R = rowsOf(id).filter(r => r.who.trim()); if (id !== 'mz' || !look().cnt) return R;
    const B = before(), add = t => { const p = person(t), b = p.length === 1 && B[p[0].name], n = b ? b.W.length + 1 : 0; return n ? t.trimEnd() + ` (פעם ${NTH[n] || n})` + /\s*$/.exec(t)[0] : t; };
    return R.map(r => Object.assign({}, r, { who: r.who.split(/([,;|]\s*)/).map((t, i) => i % 2 ? t : add(t)).join('') }));
  }

  // הדף המוכן: רק חלקים שמסומנים ויש בהם תוכן
  function build() {
    const o = look(), secs = [];
    order().forEach(id => {
      if (o.off.includes(id)) return;
      const s = { k: id, t: title(id), w: o.wide.includes(id) };
      if (AUTO[id]) {
        s.rows = shown(id).map(r => ({ ic: r.ic, name: r.name, who: r.who.trim() }));
        if (id === 'tor') { s.note = noteOf().trim(); if (!s.note) delete s.note; }
        if (id === 'niz') { s.note = autoNiz(week).note; if (!s.note) delete s.note; }
        if (!s.rows.length && !s.note) return;
      } else {
        if (id === 'qa') { s.list = qaOf().filter(x => x.q.trim()).map(x => ({ q: x.q.trim(), a: (x.a || '').trim() })); s.ans = o.ans; if (!s.list.length) return; }
        else { s.text = String((id === 'lam' ? lamOf() : part(id).text) || '').trim(); if (!s.text) return; }
        if (/^x/.test(id)) s.k = 'x';
      }
      secs.push(s);
    });
    return { t: 'דף קשר', kita: o.kita == null ? lists.name : o.kita, sub: [o.school, o.morah].filter(Boolean).join(' · '), week: weekLine(), bracha: o.bracha == null ? 'שבת שלום ומבורך!' : o.bracha, theme: THEMES[o.theme] ? o.theme : 'zahav', form: FORMS[o.form] ? o.form : 'kart', pages: o.pages, secs };
  }

  /* ===================================================================
     התצוגה
     =================================================================== */
  function draw() {
    const d = build(), box = $('pages'), warn = $('warn');
    const r = pages = layout(d, d.pages), w = Math.min(793, Math.max(260, $('stage').clientWidth - (innerWidth > 900 ? 32 : 16))), k = w / 793;
    box.innerHTML = r.html.map(h => `<div class="pw" style="width:${w}px;height:${1121 * k}px">${h}</div>`).join('');
    box.querySelectorAll('.dk').forEach(e => { e.style.transform = `scale(${k})`; });
    r.empty = !d.secs.length;
    const m = r.empty ? 'הדף עוד ריק. כותבים בחלקים שבצד, והוא מתמלא לבד.'
      : r.cut ? '⚠️ יש יותר מדי טקסט, וחלק ממנו לא נכנס לדף. ' + (d.pages === '1' ? 'בחרו "כמה עמודים: שני עמודים", או קצרו.' : 'קצרו אחד החלקים, או שלחו להורים כטקסט או כקישור.')
        : r.small ? 'האותיות יצאו קטנות, כי יש הרבה טקסט. ' + (d.pages === '1' ? 'אפשר לבחור שני עמודים.' : 'כדאי לקצר קצת.') : '';
    warn.hidden = !m; warn.textContent = m;
  }
  // כמה מקומות: אם הדף של השבוע כבר הודפס, גם אצלו זה משתנה
  const setPlaces = n => { if (part('mz').pl) setPart('mz', { pl: n }); setLook({ places: n }); };
  // הדף הודפס או נשלח: מה שהיה בו נשאר, גם אם בשבוע אחר יבחרו מספר מקומות אחר
  const sent = () => { if (!look().off.includes('mz') && autoMz(week).live && !part('mz').pl) setPart('mz', { pl: look().places }); };
  const later = () => { clearTimeout(timer); timer = setTimeout(draw, 250); };

  /* ===================================================================
     העריכה
     =================================================================== */
  function weekOpts() {
    const now = thisWeek(), W = new Set([plus(now, 7), now, plus(now, -7), week]);
    Object.keys(DB).forEach(k => { if (k.startsWith(lists.name + '|')) W.add(k.slice(-10)); });
    const nm = { [plus(now, 7)]: 'השבוע הבא', [now]: 'השבוע', [plus(now, -7)]: 'השבוע שעבר' };
    return [...W].sort().reverse().map(w => { const s = shabbat(w); return `<option value="${w}"${w === week ? ' selected' : ''}>${nm[w] ? nm[w] + ' · ' : ''}${esc(s.name || 'שבת ' + I.text(day(s.iso)))}${nm[w] ? '' : ' · ' + esc(I.text(day(s.iso)))}</option>`; }).join('');
  }
  const sel = (k, v, O) => `<select data-l="${k}">${Object.keys(O).map(x => `<option value="${x}"${String(v) === x ? ' selected' : ''}>${O[x]}</option>`).join('')}</select>`;

  /* ---------- מי כבר היה מצטיין: סימון ליד כל שם, ורשימה של מי שעוד לא היה. רק בעריכה ---------- */
  const parashaOf = w => { const s = shabbat(w); return s.name ? s.name.replace(/^פרשת /, '') : I.text(day(s.iso)); };
  const times = n => n === 1 ? 'פעם אחת' : n === 2 ? 'פעמיים' : n + ' פעמים';
  function chips(r) {
    const B = before(); if (!r.who.trim() || !Object.keys(B).length) return '';
    return people(r).map(p => { const b = B[p.name]; return b ? `<span class="was">🏅 ${esc(p.name)}: כבר היה ${times(b.W.length)}, ${b.last === plus(week, -7) ? '<b>גם בשבוע שעבר</b>' : 'לאחרונה ' + esc(parashaOf(b.last))}</span>` : !lists.names.includes(p.name) && like(p.name).length > 1 ? `<span>❓ ${esc(p.name)}: יש ${like(p.name).length} תלמידים בשם הזה. כתבו גם שם משפחה.</span>` : `<span class="new">🆕 ${esc(p.name)}: פעם ראשונה</span>`; }).join('');
  }
  function notYet() {
    const B = before(), now = winsOf('mz', week).map(x => x.name);
    if (!Object.keys(B).length) return now.length ? 'מהשבוע הבא יופיע כאן, ליד כל שם, אם הוא כבר היה מצטיין.' : '';
    const N = lists.names.filter(n => !B[n] && !now.includes(n));
    return !lists.names.length ? '' : N.length ? `<b>עוד לא היו מצטיינים השנה (${N.length}):</b> ${N.map(esc).join(', ')}` : '<b>✓ כל התלמידים כבר היו מצטיינים השנה.</b>';
  }
  const LBL = { mz: 'על מה', tor: 'התפקיד', niz: 'מה קיבלו' };
  function rowsEd(id) {
    return rowsOf(id).map(r => `<div class="rw" data-r="${esc(r.key)}"${r.mine ? ' data-mine="1"' : ''}><button class="btn ghost ico" data-a="ic" title="סמל">${esc(r.ic)}</button>
      <input type="text" data-f="name" value="${esc(r.name)}" maxlength="60" aria-label="${LBL[id]}" placeholder="${LBL[id]}">
      <input type="text" data-f="who" value="${esc(r.who)}" aria-label="שמות" placeholder="שמות, עם פסיק ביניהם">
      <button class="btn ghost ico" data-a="del" title="להוריד מהדף">🗑</button>${id === 'mz' ? `<div class="wz">${chips(r)}</div>` : ''}</div>`).join('') + `<div class="row"><button class="btn sm" data-a="add">➕ שורה</button></div>`;
  }
  const status = (id) => {
    const from = { mz: 'מלוח הנקודות', tor: 'מלוח התורנים', niz: 'מהמבצעים של לוח הנקודות', lam: 'מהיומן של הלוח הדיגיטלי' }[id], p = part(id);
    const hand = id === 'lam' ? p.text != null : p.ov || p.hide || p.note != null;
    const live = id === 'lam' ? !!autoLam() : AUTO[id](week).live;
    if (hand) return `<div class="src hand"><b>✏️ שיניתם ביד</b>${live ? `<button class="btn ghost sm" data-a="again">🔄 להביא שוב ${from}</button>` : ''}</div>`;
    if (live) return `<div class="src"><b>✓ הגיע ${from}</b> <span>ומתעדכן לבד. אפשר לתקן כאן.</span></div>`;
    return `<div class="src">${id === 'niz' ? '<span>השבוע עוד אף אחד לא ניצל נקודות. את המבצעים כותבים בלוח הנקודות, בכפתור "🎁 מבצעים".</span><a class="btn ghost sm" href="/kelim/nekudot/" target="_blank">⭐ ללוח הנקודות</a>' : id === 'mz' ? '<span>השבוע עוד אין נקודות בלוח הנקודות. כותבים כאן שמות, או נותנים נקודות לפי מיומנויות שם והם מגיעים לבד.</span><a class="btn ghost sm" href="/kelim/nekudot/" target="_blank">⭐ ללוח הנקודות</a>'
      : id === 'tor' ? '<span>אין תורנים לשבוע הזה בלוח התורנים. מוסיפים שורה כאן, או מגרילים שם.</span><a class="btn ghost sm" href="/kelim/toranim/" target="_blank">🧹 ללוח התורנים</a>'
        : '<span>מי שכותב כל יום "מה למדנו היום" בלוח הדיגיטלי, מקבל את זה כאן לבד. אפשר גם לכתוב כאן.</span>'}</div>`;
  };
  const area = (id, ph) => `<textarea data-t="${id}" placeholder="${esc(ph)}" aria-label="${esc(title(id))}">${esc(id === 'lam' ? lamOf() : part(id).text || '')}</textarea>`;
  function secBody(id) {
    const o = look();
    if (id === 'mz') return status(id) + rowsEd(id) + `<p class="hint" data-ny>${notYet()}</p><div class="row"><button class="btn sm" data-a="allmz">🏆 המצטיינים של כל השבועות</button><button class="btn sm" data-a="xlsmz">📊 כל השבועות לאקסל</button></div>
      <div class="opts"><label>כמה מקומות: ${sel('places', placesOf(week), { 1: 'רק מקום ראשון', 2: 'שני מקומות', 3: 'שלושה מקומות' })}</label><label class="chk"><input type="checkbox" data-l="pts"${o.pts ? ' checked' : ''}> לכתוב גם כמה נקודות</label><label class="chk"><input type="checkbox" data-l="cnt"${o.cnt ? ' checked' : ''}> לכתוב בדף, למי שכבר היה: "פעם שנייה", "פעם שלישית"</label></div>
      <p class="hint">הסימונים כאן נראים רק לכם. להורים יוצא רק מה שכתוב בדף.</p>`;
    if (id === 'tor') return status(id) + `<div class="opts"><label>מי מופיע: ${sel('tor', o.tor, { best: 'רק מי שקיבל נקודה על התורנות', all: 'כל התורנים (⭐ למי שקיבל נקודה)' })}</label></div>` +
      (autoTor(week).all ? '<p class="hint">השבוע אף תורן עוד לא קיבל נקודה, ולכן מופיעים כולם.</p>' : '') + rowsEd(id) + `<label class="f">מילה על התורנות (לא חובה)<input type="text" data-note value="${esc(noteOf())}" placeholder="למשל: הכיתה הייתה נקייה כל השבוע"></label>`;
    if (id === 'niz') return status(id) + rowsEd(id) + `<div class="opts"><label class="chk"><input type="checkbox" data-l="nizl"${o.nizl ? ' checked' : ''}> לכתוב גם על מה אפשר לנצל נקודות, וכמה זה עולה</label></div>`;
    if (id === 'lam') return status(id) + area(id, 'חומש: ...\nמשנה: ...\nגמרא: ...') + '<p class="hint">כל נושא בשורה. מה שלפני הנקודתיים יוצא מודגש.</p>';
    if (id === 'qa') return `<p class="hint">הילדים והאבא שואלים ועונים ליד השולחן. בונים את השאלות באחת הדרכים, ואפשר לערבב ביניהן:</p>
      <div class="row"><button class="btn sm" data-a="maagar">📚 מהמאגר לפרשה</button>${window.OTZAR_OFF ? '' : '<button class="btn sm" data-a="ai">✨ בנה לי עם AI</button>'}<button class="btn sm" data-a="paste">📋 הדבקת כמה שאלות</button></div>
      ${qaOf().map((x, i) => `<div class="qr" data-q="${i}"><b>${i + 1}</b><input type="text" data-f="q" value="${esc(x.q)}" placeholder="השאלה" aria-label="שאלה ${i + 1}"><input type="text" data-f="a" value="${esc(x.a)}" placeholder="התשובה" aria-label="תשובה ${i + 1}"><span><button class="btn ghost ico" data-a="qup" title="להזיז למעלה"${i ? '' : ' disabled'}>▲</button><button class="btn ghost ico" data-a="qdel" title="מחיקה">🗑</button></span></div>`).join('')}
      <div class="row"><button class="btn gold sm" data-a="qadd">➕ שאלה</button><span class="hint">או מתחילים מ:</span>${STARTS.map(x => `<button class="btn ghost sm" data-a="qadd" data-st="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <div class="opts"><label>הצורה בדף: ${sel('ans', o.ans, ANS)}</label></div>`;
    if (id === 'hod') return area(id, 'למשל: ביום שלישי מבחן על פרק ב.\nנא לשלוח חולצה לבנה ליום חמישי.');
    if (id === 'sip') return area(id, 'כותבים או מדביקים כאן את הסיפור') + '<p class="hint">הסיפור נכתב על ידכם. סיפור ארוך עובר לבד לעמוד שני.</p>';
    return area(id, 'מה שרוצים לכתוב');
  }
  const STARTS = ['מה למדנו על', 'מי אמר', 'כמה', 'למה', 'מה ההבדל בין'];
  const ANS = { under: 'התשובה מתחת לכל שאלה', end: 'התשובות בסוף, הפוכות', grid: 'כרטיסים לגזירה', none: 'בלי תשובות' };
  const hasIn = id => id === 'qa' ? qaOf().some(x => x.q.trim()) : AUTO[id] ? rowsOf(id).some(r => r.who.trim()) || (id === 'tor' && noteOf()) || (id === 'niz' && autoNiz(week).note) : ((id === 'lam' ? lamOf() : part(id).text) || '').trim();
  function secHTML(id, i, all) {
    const o = look(), on = !o.off.includes(id), op = opened === id;
    return `<div class="sec${on ? '' : ' off'}${op ? ' open' : ''}" data-id="${id}"><div class="sh"><input type="checkbox" data-on${on ? ' checked' : ''} title="להופיע בדף" aria-label="להופיע בדף: ${esc(title(id))}">
      <button class="nm" data-a="open" aria-expanded="${op}">${esc(title(id))} <small>${on && !hasIn(id) ? '(ריק)' : ''} ${op ? '▴' : '▾'}</small></button>
      <button class="btn ghost" data-a="up" title="להזיז למעלה"${i ? '' : ' disabled'}>▲</button><button class="btn ghost" data-a="down" title="להזיז למטה"${i < all.length - 1 ? '' : ' disabled'}>▼</button></div>
      ${op ? `<div class="sb">${secBody(id)}<div class="opts"><button class="btn ghost sm" data-a="ren">✏️ שינוי הכותרת</button><label class="chk"><input type="checkbox" data-wide${o.wide.includes(id) ? ' checked' : ''}> לכל רוחב הדף</label>${/^x/.test(id) ? '<button class="btn ghost sm" data-a="delsec">🗑 מחיקת החלק</button>' : ''}</div></div>` : ''}</div>`;
  }
  function edit() {
    const o = look(), ed = $('ed'), y = ed.scrollTop, dz = ed.querySelector('details.dz'), isOpen = dz && dz.open;
    ed.innerHTML = `<div class="top"><label>כיתה<select id="lst">${lists.all().map(n => `<option${n === lists.name ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <label>השבוע של<select id="wk">${weekOpts()}</select></label></div>
      <div class="row tv"><button class="btn gold" id="tav">🧩 בחירת תבנית</button><button class="btn ghost" id="savetav">⭐ לשמור כתבנית שלי</button></div>
      <details class="dz"${isOpen ? ' open' : ''}><summary>🎨 צורה, צבעים וכותרת</summary><div class="top">
        <label>צורת הדף${sel('form', o.form, FORMS)}</label><label>צבעים${sel('theme', o.theme, THEMES)}</label><label>כמה עמודים${sel('pages', o.pages, { auto: 'לבד, לפי הטקסט', 1: 'עמוד אחד', 2: 'שני עמודים' })}</label>
        <label>שם הכיתה בדף<input type="text" data-l="kita" maxlength="40" value="${esc(o.kita == null ? lists.name : o.kita)}"></label><label>בית הספר<input type="text" data-l="school" maxlength="60" value="${esc(o.school)}" placeholder="לא חובה"></label>
        <label>שם המורה<input type="text" data-l="morah" maxlength="40" value="${esc(o.morah)}" placeholder="למשל: הרב כהן"></label><label>ברכה בסוף הדף<input type="text" data-l="bracha" maxlength="60" value="${esc(o.bracha == null ? 'שבת שלום ומבורך!' : o.bracha)}"></label></div></details>
      <p class="lead">מסמנים מה יופיע בדף, ולוחצים על חלק כדי לכתוב בו. חלק ריק לא מודפס.</p>
      ${order().map(secHTML).join('')}
      <button class="btn sm" id="addsec">➕ חלק נוסף משלי</button>`;
    ed.scrollTop = y;
  }
  const all = () => { was = null; edit(); draw(); };
  // מרעננים את שורת המצב ואת "(ריק)" בלי לצייר מחדש את התיבה שכותבים בה
  function marks(id) {
    const s = document.querySelector(`.sec[data-id="${id}"]`); if (!s) return;
    const m = s.querySelector('.nm small'); if (m) m.textContent = (look().off.includes(id) || hasIn(id) ? '' : '(ריק) ') + (opened === id ? '▴' : '▾');
    const x = s.querySelector('.src'); if (x) x.outerHTML = status(id);
    if (id === 'mz') { const R = {}; rowsOf(id).forEach(r => { R[r.key] = r; }); s.querySelectorAll('.rw').forEach(e => { const r = R[e.dataset.r]; if (r) e.querySelector('.wz').innerHTML = chips(r); }); s.querySelector('[data-ny]').innerHTML = notYet(); }
  }

  const ed = $('ed'), idOf = e => { const s = e.target.closest('.sec'); return s && s.dataset.id; };
  ed.addEventListener('input', e => {
    const t = e.target, id = idOf(e);
    if (t.dataset.t) { setPart(id, { text: id === 'lam' ? t.value : t.value || null }); marks(id); return later(); }
    if ('note' in t.dataset) { setPart('tor', { note: t.value }); marks(id); return later(); }
    if (t.dataset.f && id === 'qa') { const i = +t.closest('.qr').dataset.q; setPart('qa', { list: qaOf().map((x, j) => j === i ? Object.assign({}, x, { [t.dataset.f]: t.value }) : x) }); marks(id); return later(); }
    if (t.dataset.f) {
      const r = t.closest('.rw'), k = r.dataset.r, p = part(id), v = { [t.dataset.f]: t.value };
      if (r.dataset.mine) setPart(id, { add: (p.add || []).map(x => x.id === k ? Object.assign({}, x, v) : x) });
      else setPart(id, { ov: Object.assign({}, p.ov, { [k]: Object.assign({}, (p.ov || {})[k], v) }) });
      marks(id); return later();
    }
    if (t.dataset.l && t.type === 'text') { setLook({ [t.dataset.l]: t.value }); later(); }
  });
  ed.addEventListener('change', e => {
    const t = e.target, id = idOf(e);
    if (t.id === 'lst') return lists.select(t.value);
    if (t.id === 'wk') { week = t.value; return all(); }
    if ('on' in t.dataset) { const f = look().off.filter(x => x !== id); setLook({ off: t.checked ? f : f.concat(id) }); return all(); }
    if ('wide' in t.dataset) { const w = look().wide.filter(x => x !== id); setLook({ wide: t.checked ? w.concat(id) : w }); return draw(); }
    if (t.dataset.l === 'places') { setPlaces(+t.value); return all(); }
    if (t.dataset.l && t.type !== 'text') { setLook({ [t.dataset.l]: t.type === 'checkbox' ? t.checked : t.value }); return all(); }
  });
  const ICONS = ['🏆', '📖', '📚', '❤️', '🤝', '🎯', '🧹', '⏰', '✏️', '📝', '💛', '🌟', '💎', '🕯️', '🎵', '🧠', '🗣️', '🚪', '👕', '🍎', '🌳', '🛡️', '🚀', '🔑'];
  ed.addEventListener('click', async e => {
    if (e.target.closest('#addsec')) {
      const v = await K.ask('כותרת החלק', ''); if (!v) return;
      const id = uid(), o = look(); setLook({ order: order().concat(id), titles: Object.assign({}, o.titles, { [id]: v }) }); opened = id; all();
      const s = ed.querySelector(`[data-id="${id}"]`); s.scrollIntoView({ block: 'nearest' }); s.querySelector('textarea').focus(); return;
    }
    if (e.target.closest('#tav')) return tavniot();
    if (e.target.closest('#savetav')) {
      const v = await K.ask('שם לתבנית שלי', ''); if (!v) return; const o = look(), L1 = {};
      ['order', 'off', 'wide', 'titles', 'form', 'theme', 'pages', 'places', 'pts', 'cnt', 'tor', 'nizl', 'ans'].forEach(k => { L1[k] = o[k]; }); L1.order = order();
      write('tav:' + uid(), { name: v, look: L1 }); return K.toast('✓ התבנית נשמרה. היא נמצאת ב"בחירת תבנית", לכל הכיתות');
    }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const id = idOf(e), a = b.dataset.a, r = b.closest('.rw'), p = part(id);
    if (a === 'open') { opened = opened === id ? '' : id; return edit(); }
    if (a === 'up' || a === 'down') { const A = order(), i = A.indexOf(id), j = i + (a === 'up' ? -1 : 1); if (j < 0 || j >= A.length) return; [A[i], A[j]] = [A[j], A[i]]; setLook({ order: A }); return all(); }
    if (a === 'ren') { const v = await K.ask('כותרת החלק', title(id)); if (v) { setLook({ titles: Object.assign({}, look().titles, { [id]: v }) }); all(); } return; }
    if (a === 'delsec') {
      if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'למחוק? לוחצים שוב'; setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = '🗑 מחיקת החלק'; } }, 4000); return; }
      const T = Object.assign({}, look().titles); delete T[id];
      setPart(id, { text: null }); setLook({ order: order().filter(x => x !== id), titles: T }); return all();
    }
    if (a === 'again') { setPart(id, id === 'lam' ? { text: null } : { ov: null, hide: null, note: null }); return all(); }
    if (a === 'add') { setPart(id, { add: (p.add || []).concat({ id: uid(), ic: '⭐', name: '', who: '' }) }); edit(); const n = [...ed.querySelectorAll('.sec.open [data-mine] input[data-f=name]')].pop(); if (n) n.focus(); return; }
    if (a === 'del') {
      const k = r.dataset.r;
      if (r.dataset.mine) setPart(id, { add: p.add.filter(x => x.id !== k) });
      else { const ov = Object.assign({}, p.ov); delete ov[k]; setPart(id, { ov, hide: (p.hide || []).concat(k) }); }
      return all();
    }
    if (a === 'ic') {
      const d = K.dialog(`<h3>סמל</h3><div class="syms">${ICONS.map(x => `<button class="btn ghost" data-e="${x}">${x}</button>`).join('')}</div>`);
      d.el.onclick = ev => {
        const x = ev.target.closest('[data-e]'); if (!x) return; d.close(); const k = r.dataset.r, v = { ic: x.dataset.e }, q = part(id);
        if (r.dataset.mine) setPart(id, { add: q.add.map(y => y.id === k ? Object.assign({}, y, v) : y) }); else setPart(id, { ov: Object.assign({}, q.ov, { [k]: Object.assign({}, (q.ov || {})[k], v) }) });
        all();
      };
      return;
    }
    if (a === 'qadd') { const st = b.dataset.st ? b.dataset.st + ' ' : ''; setPart('qa', { list: qaOf().concat({ q: st, a: '' }) }); edit(); const n = [...ed.querySelectorAll('.qr input[data-f=q]')].pop(); n.focus(); n.setSelectionRange(st.length, st.length); return; }
    if (a === 'qdel' || a === 'qup') { const i = +b.closest('.qr').dataset.q, Q = qaOf().slice(), x = Q.splice(i, 1)[0]; if (a === 'qup') Q.splice(i - 1, 0, x); setPart('qa', { list: Q }); return all(); }
    if (a === 'allmz') return allWeeks();
    if (a === 'xlsmz') return excelMz();
    if (a === 'paste') return paste();
    if (a === 'maagar') return maagar();
    if (a === 'ai') return ai();
  });
  const addQ = Q => { setPart('qa', { list: qaOf().filter(x => x.q.trim() || x.a.trim()).concat(Q) }); all(); };
  function paste() {
    const d = K.dialog(`<h3>📋 הדבקת כמה שאלות</h3><p class="hint">שאלה בכל שורה, ואחרי הסימן = התשובה. אפשר גם שורה של שאלה ומתחתיה שורה שמתחילה ב"תשובה:".</p>
      <textarea style="width:100%;min-height:200px;margin:8px 0" placeholder="שאלה = תשובה"></textarea><div class="row"><button class="btn gold" data-ok>להוסיף</button><button class="btn ghost" data-no>ביטול</button></div>`);
    d.el.classList.add('mz-mid'); const t = d.el.querySelector('textarea'); t.focus();
    d.el.querySelector('[data-no]').onclick = () => d.close();
    d.el.querySelector('[data-ok]').onclick = () => { const Q = qas(t.value); if (!Q.length) return K.toast('לא מצאתי שאלות'); d.close(); addQ(Q); };
  }

  /* ---------- המצטיינים של כל השבועות: מסך וקובץ אקסל אחד ---------- */
  function history(year) {   // year = 0: מתחילת הרישום
    const W = weeksWith().filter(w => !year || yearOf(w) === year), wins = W.flatMap(w => winsOf('mz', w)), T = sumUp(wins);
    return { wins, T, W: W.filter(w => wins.some(x => x.w === w)), all: W, names: lists.names.concat(Object.keys(T).filter(n => !lists.names.includes(n))), cats: [...new Set(wins.map(x => x.cat))] };
  }
  const years = () => [...new Set(weeksWith().map(yearOf))];
  const satText = w => I.text(day(plus(w, 6)));
  function allWeeks() {
    const cur = yearOf(week), Y = years(); let year = cur, view = 'who';
    const d = K.dialog(`<h3>🏆 המצטיינים של כל השבועות</h3><div class="row mz-top"><span class="seg"><button data-v="who">לפי תלמיד</button><button data-v="wk">לפי שבוע</button></span>
        ${Y.length > 1 ? '<select data-y aria-label="תקופה"><option value="1">שנת הלימודים הזאת</option><option value="0">מתחילת הרישום</option></select>' : ''}</div>
      <div class="mz-body" data-body></div>
      <div class="row mz-act"><button class="btn gold" data-x="xls">📊 לאקסל</button><button class="btn ghost" data-x="no">סגירה</button></div>`);
    d.el.classList.add('mz-wide');
    const paint = () => {
      const h = history(year), T = h.T, S = h.names.filter(n => T[n]).sort((a, b) => T[b].W.length - T[a].W.length || T[b].n - T[a].n), no = h.names.filter(n => !T[n]);
      d.el.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === view));
      d.el.querySelector('[data-body]').innerHTML = !h.wins.length ? '<div class="empty">עוד אין מצטיינים. הם נאספים לבד: מלוח הנקודות, או מהשמות שכותבים בדף הקשר.</div>'
        : view === 'who' ? `<table class="mz-tbl"><tr><th>שם</th><th>כמה שבועות</th><th>על מה</th><th>לאחרונה</th></tr>${S.map(n => `<tr><td>${esc(n)}</td><td><b>${T[n].W.length}</b></td><td>${Object.keys(T[n].cats).map(c => `<span class="mz-w">${esc(c)}${T[n].cats[c] > 1 ? ` <b>${T[n].cats[c]}</b>` : ''}</span>`).join(' ')}</td><td>${esc(parashaOf(T[n].last))}</td></tr>`).join('')}</table>${no.length ? `<p class="mz-rule"><b>עוד לא היו (${no.length}):</b> ${no.map(esc).join(', ')}</p>` : ''}`
          : h.W.slice().reverse().map(w => { const X = h.wins.filter(x => x.w === w); return `<h4 class="mz-h">${esc((shabbat(w).name ? shabbat(w).name + ' · ' : '') + satText(w))}</h4><table class="mz-tbl"><tr><th>על מה</th><th>מי</th></tr>${[...new Set(X.map(x => x.cat))].map(c => { const C = X.filter(x => x.cat === c), many = C.some(x => x.place > 1); return `<tr><td>${esc(C[0].ic)} ${esc(c)}</td><td>${C.map(x => (many ? ['', '🥇 ', '🥈 ', '🥉 '][x.place] || '' : '') + esc(x.name)).join(', ')}</td></tr>`; }).join('')}</table>`; }).join('');
    };
    d.el.addEventListener('change', e => { if ('y' in e.target.dataset) { year = +e.target.value ? cur : 0; paint(); } });
    d.el.addEventListener('click', e => {
      const v = e.target.closest('[data-v]'), x = e.target.closest('[data-x]');
      if (v) { view = v.dataset.v; paint(); }
      if (x && x.dataset.x === 'no') d.close();
      if (x && x.dataset.x === 'xls') excelMz(year);
    });
    paint();
  }
  function excelMz(year) {
    const h = history(year == null ? yearOf(week) : year), T = h.T, num = v => ({ v, s: v ? 'mid' : 'gray' }), greg = w => plus(w, 6).split('-').reverse().join('/');
    if (!h.wins.length) return K.toast('עוד אין מצטיינים לשמור');
    const wkName = w => shabbat(w).name || 'שבת ' + satText(w);
    const cell = (n, w) => h.wins.filter(x => x.w === w && x.name === n).map(x => x.cat + (x.place > 1 ? ' (מקום ' + x.place + ')' : '')).join(', ');
    const S = [
      { name: 'סיכום', side: 1, rows: [['שם', 'כמה שבועות היה מצטיין', 'כמה פעמים בסך הכל'].concat(h.cats, 'פעם אחרונה')].concat(h.names.map(n => { const t = T[n]; return [n, num(t ? t.W.length : 0), num(t ? t.n : 0)].concat(h.cats.map(c => num(t && t.cats[c] || 0)), t ? wkName(t.last) : { v: 'עוד לא היה', s: 'orange' }); })), widths: [24, 16, 16].concat(h.cats.map(c => Math.max(12, c.length + 4)), 22) },
      { name: 'שבוע אחרי שבוע', side: 1, head: 2, rows: [['שם'].concat(h.W.map(wkName)), [''].concat(h.W.map(satText))].concat(h.names.map(n => [n].concat(h.W.map(w => cell(n, w))))) },
      { name: 'רשימה מלאה', rows: [['שבוע', 'תאריך', 'תאריך לועזי', 'על מה', 'מקום', 'שם', 'נקודות']].concat(h.wins.map(x => [wkName(x.w), satText(x.w), greg(x.w), x.cat, x.place, x.name, x.n == null ? '' : x.n])) }];
    // תורנים מצטיינים: מי שקיבל נקודה על התורנות, או שנכתב ביד בדף
    const best = look().tor === 'best', tor = h.all.flatMap(w => rowsOf('tor', w).filter(r => r.P || best).flatMap(r => people(r).map(p => [wkName(w), satText(w), r.name, p.name, p.n == null ? '' : p.n])));
    if (tor.length) S.push({ name: 'תורנים מצטיינים', rows: [['שבוע', 'תאריך', 'תפקיד', 'שם', 'נקודות']].concat(tor) });
    Excel.download('מצטיינים - ' + lists.name + ' - עד ' + satText(h.W[h.W.length - 1]), S);
    K.toast('✓ הקובץ ירד לתיקיית ההורדות');
  }

  /* ---------- תבניות ---------- */
  // כשהדף עוד ריק: טקסט לדוגמה, רק בתמונות הקטנות של התבניות
  const DEMO = { hod: 'כאן כותבים הודעות חשובות להורים.', lam: 'חומש: כאן כותבים מה למדנו.\nמשנה: כאן כותבים מה למדנו.\nגמרא: כאן כותבים מה למדנו.', sip: ('כאן מופיע הסיפור לשבת. ').repeat(14), x: 'כאן מופיע החלק שלכם.' };
  function demo(o) {
    const d = build(), full = id => ({ k: /^x/.test(id) ? 'x' : id, t: (o.titles || look().titles)[id] || title(id), w: o.wide.includes(id) });
    d.form = o.form; d.theme = o.theme;
    d.secs = o.order.filter(id => !o.off.includes(id)).map(id => {
      const s = full(id);
      if (AUTO[id]) { const R = shown(id); s.rows = R.length ? R : id === 'niz' ? [{ ic: '🎁', name: 'מה קיבלו', who: 'שם התלמיד' }] : [['📖', 'תפילה'], ['📚', 'לימוד'], ['❤️', 'אהבת ישראל']].map(x => ({ ic: id === 'mz' ? x[0] : '🧹', name: id === 'mz' ? x[1] : 'תפקיד', who: 'שם התלמיד' })); }
      else if (id === 'qa') { const Q = qaOf().filter(x => x.q.trim()); s.list = Q.length ? Q : [1, 2, 3, 4].map(() => ({ q: 'כאן מופיעה שאלה לילדים?', a: 'כאן התשובה' })); s.ans = o.ans; }
      else s.text = String((id === 'lam' ? lamOf() : part(id).text) || '').trim() || DEMO[s.k];
      return s;
    });
    return d;
  }
  function tavniot() {
    const cur = look(), mineX = order().filter(k => /^x/.test(k));
    // תבנית מוכנה: חלקים שהמורה הוסיף בעצמו נשארים בסוף
    const ready1 = TAV.map(t => ({ t, look: { order: t.on.concat(ORDER.filter(k => !t.on.includes(k)), mineX), off: ORDER.filter(k => !t.on.includes(k)).concat(mineX.filter(k => cur.off.includes(k))), wide: t.wide.concat(mineX.filter(k => cur.wide.includes(k))), form: t.form, theme: t.theme, ans: t.ans } }));
    const own = Object.keys(DB).filter(k => k.startsWith('tav:')).map(k => ({ t: { id: k, name: DB[k].name, desc: 'תבנית ששמרתם' }, own: true, look: Object.assign({}, LOOK, DB[k].look) }));
    const A = own.concat(ready1);
    const d = K.dialog(`<h3>🧩 בחירת תבנית</h3><p class="hint">התבנית קובעת אילו חלקים יש בדף, ובאיזו צורה. מה שכבר כתבתם לא נמחק, ואחרי הבחירה אפשר לשנות הכל.</p>
      <div class="tvs">${A.map((x, i) => `<div class="tvc"><button data-i="${i}"><span class="th"></span><b>${esc(x.t.name)}</b><small>${esc(x.t.desc)}</small></button>${x.own ? `<button class="btn ghost sm" data-del="${i}">🗑 מחיקה</button>` : ''}</div>`).join('')}</div>
      <div class="row" style="margin-top:12px"><button class="btn ghost" data-no>סגירה</button></div>`);
    d.el.classList.add('mz-wide');
    const th = [...d.el.querySelectorAll('.th')]; let n = 0;
    const paint = () => { if (!d.el.isConnected || n >= A.length) return; const h = th[n]; h.innerHTML = layout(demo(A[n].look), '1').html[0]; h.firstElementChild.style.transform = `scale(${h.clientWidth / 793})`; n++; setTimeout(paint, 0); };
    setTimeout(paint, 30);
    d.el.addEventListener('click', e => {
      if (e.target.closest('[data-no]')) return d.close();
      const x = e.target.closest('[data-del]');
      if (x) { if (x.dataset.sure !== '1') { x.dataset.sure = '1'; x.textContent = 'למחוק? לוחצים שוב'; return; } write(A[+x.dataset.del].t.id, null); d.close(); return tavniot(); }
      const b = e.target.closest('[data-i]'); if (!b) return; const T = A[+b.dataset.i];
      const extra = T.own ? order().filter(k => !T.look.order.includes(k)) : [];   // חלקים שנוספו אחרי שמירת התבנית: נשארים, ולא מופיעים
      setLook(Object.assign({}, T.look, { titles: Object.assign({}, cur.titles, T.look.titles) }, T.own ? { order: T.look.order.concat(extra), off: T.look.off.concat(extra) } : {}));
      if (T.look.places) setPlaces(T.look.places);
      opened = order().filter(k => !look().off.includes(k))[0] || ''; d.close(); all(); K.toast('✓ ' + T.t.name);
    });
  }

  /* ---------- שאלות מהמאגר של יוצר המשחקים ---------- */
  function maagar() {
    const M = window.MAAGAR || { kvutzot: [], reshimot: {} }, P = shabbat(week), ids = Object.keys(M.reshimot);
    const now = ids.filter(i => (P.parasha || []).some(p => M.reshimot[i].t === 'פרשת ' + p) || (P.name && !P.parasha && (M.reshimot[i].t.includes(P.name) || P.name.startsWith(M.reshimot[i].t))));
    const d = K.dialog(`<h3>📚 שאלות מהמאגר</h3>${now.length || !P.name ? '' : `<p class="hint">ל${esc(P.name)} עוד אין שאלות במאגר. אפשר לבחור נושא אחר.</p>`}
      <div class="row"><select data-id aria-label="נושא">${M.kvutzot.map(g => `<optgroup label="${esc(g.name)}">${g.ids.map(i => `<option value="${i}"${i === now[0] ? ' selected' : ''}>${esc(M.reshimot[i].t)}</option>`).join('')}</optgroup>`).join('')}</select>
      <select data-lv aria-label="רמה"><option value="1">קל</option><option value="2">בינוני</option><option value="3">קשה</option><option value="4">כולן יחד</option></select></div>
      <div class="pks" data-p></div><div class="row" style="margin-top:10px"><button class="btn gold" data-ok>להוסיף לדף</button><button class="btn ghost" data-no>ביטול</button></div>`);
    d.el.classList.add('mz-mid');
    const $q = s => d.el.querySelector(s); let Q = [];
    const show = () => {
      const lv = +$q('[data-lv]').value;
      Q = M.reshimot[$q('[data-id]').value].s.split('\n').map(l => /^([123])\s+(.+?)\s*=\s*(.+)$/.exec(l.trim())).filter(m => m && +m[1] <= lv).map(m => {
        let t = m[3], mk = ''; const x = /\s*\[([^\]]+)\]\s*$/.exec(t); if (x) { mk = x[1]; t = t.slice(0, x.index); }
        const H = t.split('|').map(s => s.trim()); let q = (lv === 4 ? +m[1] : lv) === 3 && H[1] ? H[1] : H[0];
        q = /___|\.\.\.$/.test(q) ? 'השלימו: ' + q : /\?$/.test(q) ? q : 'מי או מה? ' + q;
        return { q, a: m[2] + (mk ? ' (' + mk + ')' : '') };
      });
      $q('[data-p]').innerHTML = Q.map((x, i) => `<label class="pk"><input type="checkbox" value="${i}"> ${esc(x.q)} <small>← ${esc(x.a)}</small></label>`).join('');
    };
    $q('[data-id]').onchange = show; $q('[data-lv]').onchange = show; show();
    $q('[data-no]').onclick = () => d.close();
    $q('[data-ok]').onclick = () => { const S = [...d.el.querySelectorAll('.pk input:checked')].map(i => Q[+i.value]); if (!S.length) return K.toast('מסמנים לפחות שאלה אחת'); d.close(); addQ(S); };
  }

  /* ---------- שאלות עם AI, רק מהחומר שהמורה כתב ---------- */
  const load = src => new Promise((ok, bad) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = bad; document.head.appendChild(s); });
  async function ai() {
    if (!window.Ai) { try { await load('/assets/js/ai.js'); } catch (e) { return K.toast('ה-AI לא נטען. בדקו את החיבור לאינטרנט.'); } }
    Ai.open({
      id: 'daf-kesher', title: 'שאלות לשולחן שבת', ask: 'מה למדתם השבוע? ה-AI ישאל רק על מה שכתוב כאן',
      example: 'כותבים או מדביקים את החומר שלמדתם, ואיזו כיתה', pasteTip: 'ואת התשובה מדביקים כאן, בכפתור "הדבקת כמה שאלות"',
      tips: ['5 שאלות קצרות', 'שאלות קלות, שגם אח קטן יוכל לענות'],
      prompt: m => `אני מורה בתלמוד תורה, ומכין דף קשר שבועי להורים. בדף יש שאלות ותשובות, שהאבא שואל את הבן בשולחן שבת.
החומר שלמדנו השבוע:
${m || '(כאן כותבים את החומר ואת הכיתה)'}

הכן מהחומר הזה שאלות ותשובות (5, אלא אם ביקשתי מספר אחר).
כללים:
- כל שורה בדיוק כך: שאלה = תשובה
- השאלות והתשובות רק לפי מה שכתוב בחומר שלמעלה. אם החומר קצר, כתוב פחות שאלות. אסור להוסיף פרטים, פירושים או מקורות שלא כתובים בו.
- שאלה קצרה וברורה בלשון שילד מבין, ותשובה של משפט אחד לכל היותר.
- לשון נקייה ומכובדת.
- בלי מספור, בלי כותרת, ובלי שום טקסט נוסף.`,
      apply: text => {
        const Q = qas(text).filter(x => x.a);
        if (!Q.length) return 'לא מצאתי שאלות בתשובה של ה-AI.';
        opened = 'qa'; addQ(Q); K.toast('✓ השאלות נכנסו לדף. עברו עליהן ותקנו לפני ששולחים.'); return true;
      }
    });
    const t = document.getElementById('ai-txt'); if (t && !t.value) t.value = lamOf();
  }
  // לפני הדפסה ושליחה: אם יש תוכן מ-AI שלא סומן "בדקתי"
  const guardAi = () => !(window.Ai && !Ai.guard('daf-kesher'));
  function ready() {
    clearTimeout(timer); draw();
    if (pages.empty) { K.toast('הדף עוד ריק'); return false; }
    return guardAi();
  }

  /* ===================================================================
     הדפסה ושליחה
     =================================================================== */
  $('print1').onclick = () => { if (ready()) { sent(); printPages(pages.html); } };

  function text(d) {
    const T = [`*${d.t}${d.kita ? ' · ' + d.kita : ''}*`, d.sub, d.week].filter(Boolean);
    d.secs.forEach(s => {
      T.push('', '*' + s.t + '*');
      if (s.rows) s.rows.forEach(r => T.push(`${r.ic} ${r.name ? r.name + ': ' : ''}${r.who}`));
      if (s.note) T.push(s.note);
      if (s.k === 'qa') s.list.forEach((x, i) => { T.push(`${i + 1}. ${x.q}`); if (x.a && s.ans !== 'none') T.push('   תשובה: ' + x.a); });
      else if (s.text) T.push(s.text);
    });
    if (d.bracha) T.push('', d.bracha);
    return T.join('\n');
  }
  async function copy(t, msg) {
    try { await navigator.clipboard.writeText(t); }
    catch (e) { const a = document.createElement('textarea'); a.value = t; (document.querySelector('.dlg') || document.body).appendChild(a); a.select(); document.execCommand('copy'); a.remove(); }
    K.toast(msg);
  }

  // תמונה: הדף נכנס לתוך SVG יחד עם העיצוב והגופנים, ומצויר על קנבס
  let fontCss = null;
  async function fonts() {
    if (fontCss != null) return fontCss;
    const off = [...document.querySelectorAll('style')].find(s => /@font-face/.test(s.textContent) && /base64/.test(s.textContent));   // בקובץ של הדיסק הגופנים כבר בפנים
    if (off) return (fontCss = off.textContent);
    const F = [['Assistant', 'assistant-hebrew', 'U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F'], ['Assistant', 'assistant-latin', 'U+0000-00FF'], ['Frank Ruhl Libre', 'frank-hebrew', 'U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F'], ['Frank Ruhl Libre', 'frank-latin', 'U+0000-00FF']];
    const one = async ([fam, f, u]) => { const r = await fetch('/assets/fonts/' + f + '.woff2'); if (!r.ok) throw 0; return `@font-face{font-family:'${fam}';font-weight:300 900;src:url(data:font/woff2;base64,${b64(new Uint8Array(await r.arrayBuffer()))}) format('woff2');unicode-range:${u}}`; };
    return (fontCss = (await Promise.all(F.map(one))).join(''));
  }
  async function image(html) {
    const W = 793, H = 1121, S = 2, css = await fonts() + $('dkCss').textContent;
    const c = document.createElement('canvas'); c.width = W * S; c.height = H * S * html.length;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < html.length; i++) {
      const box = document.createElement('div'); box.innerHTML = html[i];
      const node = new XMLSerializer().serializeToString(box.firstElementChild);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * S}" height="${H * S}" viewBox="0 0 ${W} ${H}"><foreignObject width="${W}" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml"><style>${css.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style>${node}</div></foreignObject></svg>`;
      const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await im.decode();
      await new Promise(r => setTimeout(r, 120));   // הגופנים שבתוך ה-SVG נטענים רגע אחרי התמונה
      x.drawImage(im, 0, i * H * S, W * S, H * S);
    }
    return new Promise((ok, bad) => c.toBlob(b => b ? ok(b) : bad(new Error('blob')), 'image/png'));
  }

  /* ---------- לתבנית של המורה: קובץ וורד עם מקומות מסומנים, או העתקה חלק אחרי חלק ---------- */
  const secText = s => (s.rows ? s.rows.map(r => (r.name ? r.name + ': ' : '') + r.who).join('\n') + (s.note ? '\n' + s.note : '')
    : s.list ? s.list.map((x, i) => `${i + 1}. ${x.q}` + (x.a && s.ans !== 'none' ? '\nתשובה: ' + x.a : '')).join('\n') : s.text);
  // כל המקומות שאפשר לסמן בתבנית, ומה נכנס במקומם. גם חלק שמוסתר בדף של האתר, כי התבנית של המורה קובעת מה יש בה
  function places() {
    const o = look(), d = build(), sh = shabbat(week), M = { 'כיתה': d.kita, 'פרשה': sh.name, 'תאריך': I.text(day(sh.iso)), 'מורה': o.morah, 'בית ספר': o.school, 'ברכה': d.bracha };
    const T = { hod: 'הודעות', mz: 'מצטיינים', tor: 'תורנים', lam: 'מה למדנו', qa: 'שאלות ותשובות', sip: 'סיפור', niz: 'ניצול נקודות' };
    const one = id => { const s = AUTO[id] ? { rows: shown(id), note: id === 'tor' ? noteOf().trim() : id === 'niz' ? autoNiz(week).note : '' } : id === 'qa' ? { list: qaOf().filter(x => x.q.trim()), ans: 'under' } : { text: String((id === 'lam' ? lamOf() : part(id).text) || '').trim() }; return secText(s); };
    order().forEach(id => { M[T[id] || title(id).replace(/[^\u05d0-\u05ea\w "'׳״-]/g, '').trim() || id] = one(id); });
    const Q = qaOf().filter(x => x.q.trim());
    M['שאלות'] = Q.map((x, i) => `${i + 1}. ${x.q}`).join('\n'); M['תשובות'] = Q.map((x, i) => x.a ? `${i + 1}. ${x.a}` : '').filter(Boolean).join('\n');
    // לכל מצטיין מקום משלו: {תפילה}, {לימוד}
    shown('mz').forEach(r => { if (r.name && !(r.name in M)) M[r.name] = r.who; });
    return M;
  }
  const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); };
  const fileName = () => { const d = build(); return ('דף קשר - ' + (d.kita || '') + ' - ' + d.week).replace(/"/g, '״').replace(/[\\/:*?<>|]/g, ' ').replace(/\s+/g, ' ').trim(); };
  async function mine() {
    if (!guardAi()) return;
    sent();
    let tpl = await DKWord.saved().catch(() => null);
    const d = build(), M = places();
    const w = K.dialog(`<h3>📄 לתבנית שלי</h3><div class="sd">
      <div><b>1. תבנית וורד משלכם</b><p>מכינים פעם אחת דף בוורד, עם הלוגו והעיצוב שלכם. במקום שבו צריך להיכנס טקסט כותבים את השם שלו בסוגריים מסולסלים, למשל <b>{מה למדנו}</b>. כל שבוע לוחצים כאן, ויורד קובץ וורד מוכן עם הטקסט של השבוע.</p>
        <div class="row" style="margin-top:8px"><button class="btn gold" data-s="fill"></button><button class="btn" data-s="pick">📂 בחירת התבנית שלי</button><button class="btn ghost" data-s="demo">⬇️ תבנית לדוגמה, לעצב בוורד</button></div>
        <p data-st></p><details class="dz"><summary>כל השמות שאפשר לכתוב בתבנית</summary><div class="kitot">${Object.keys(M).map(k => `<button class="btn ghost sm" data-c="${esc(k)}" title="העתקה">{${esc(k)}}</button>`).join('')}</div></details></div>
      <div><b>2. קובץ וורד רגיל</b><p>כל הדף כטקסט עם כותרות, להמשך עיצוב.</p><button class="btn" data-s="word">📝 הורדת וורד</button></div>
      <div><b>3. העתקה חלק אחרי חלק</b><p>להדבקה בכל תוכנה אחרת.</p>${d.secs.length ? `<div class="kitot">${d.secs.map((s, i) => `<button class="btn ghost sm" data-p="${i}">📋 ${esc(s.t)}</button>`).join('')}</div>` : '<p>הדף עוד ריק.</p>'}</div></div>
      <div class="row" style="margin-top:10px"><button class="btn ghost" data-s="no">סגירה</button></div>`);
    w.el.classList.add('mz-mid');
    const $q = s => w.el.querySelector(s), st = (t, bad) => { const e = $q('[data-st]'); e.innerHTML = t; e.style.color = bad ? '#a12a1a' : ''; };
    const show = () => { $q('[data-s=fill]').hidden = !tpl; $q('[data-s=fill]').textContent = '✨ למלא את התבנית ולהוריד'; $q('[data-s=pick]').textContent = tpl ? '📂 להחליף תבנית' : '📂 בחירת התבנית שלי'; if (tpl) st('התבנית שלכם: <b>' + esc(tpl.name) + '</b>. היא שמורה בדפדפן הזה בלבד.'); };
    show();
    w.el.addEventListener('click', async e => {
      const c = e.target.closest('[data-c]'); if (c) return copy('{' + c.dataset.c + '}', '✓ הועתק. מדביקים בתבנית בוורד');
      const p = e.target.closest('[data-p]'); if (p) return copy(secText(d.secs[+p.dataset.p]), '✓ הועתק: ' + d.secs[+p.dataset.p].t);
      const s = (e.target.closest('[data-s]') || { dataset: {} }).dataset.s; if (!s) return;
      try {
        if (s === 'no') return w.close();
        if (s === 'word') { if (!d.secs.length) return K.toast('הדף עוד ריק'); return save(DKWord.make([['t', d.t + (d.kita ? ' · ' + d.kita : '')], ['s', [d.sub, d.week].filter(Boolean).join(' · ')]].concat(d.secs.flatMap(x => [['h', x.t]].concat(secText(x).split('\n').filter(l => l.trim()).map(l => ['p', l]))), d.bracha ? [['s', d.bracha]] : [])), fileName() + '.docx'); }
        if (s === 'demo') return save(DKWord.make([['t', 'דף קשר · {כיתה}'], ['s', '{בית ספר} · {מורה}'], ['s', '{פרשה} · {תאריך}'], ['h', 'הודעות'], ['p', '{הודעות}'], ['h', 'מצטייני השבוע'], ['p', '{מצטיינים}'], ['h', 'מה למדנו'], ['p', '{מה למדנו}'], ['h', 'התורנים'], ['p', '{תורנים}'], ['h', 'שאלות לשולחן שבת'], ['p', '{שאלות}'], ['h', 'תשובות'], ['p', '{תשובות}'], ['h', 'סיפור'], ['p', '{סיפור}'], ['s', '{ברכה}']]), 'תבנית לדף קשר.docx');
        if (s === 'pick') {
          const i = document.createElement('input'); i.type = 'file'; i.accept = '.docx'; i.dataset.tpl = '1';
          i.onchange = async () => {
            const f = i.files[0]; if (!f) return;
            try {
              const buf = await f.arrayBuffer(), r = await DKWord.fill(buf, M);
              if (!r.used.length) return st('בקובץ הזה לא מצאתי אף מקום מסומן. כותבים בו למשל {מה למדנו}, שומרים, ובוחרים אותו שוב.', true);
              tpl = { name: f.name, buf }; await DKWord.keep(tpl).catch(() => {}); show();
              st('✓ <b>' + esc(f.name) + '</b> מוכנה. מצאתי בה: ' + r.used.map(k => '{' + esc(k) + '}').join(', ') + (r.unknown.length ? '<br>שמות שאני לא מכיר: ' + r.unknown.map(k => '{' + esc(k) + '}').join(', ') : ''));
            } catch (er) { st(esc(/^[\u0590-\u05ff]/.test(er.message) ? er.message : 'לא הצלחתי לפתוח את הקובץ. צריך קובץ וורד מסוג docx.'), true); }
          };
          return i.click();
        }
        if (s === 'fill') { const r = await DKWord.fill(tpl.buf, M); save(r.blob, fileName() + '.docx'); return st('✓ הקובץ ירד לתיקיית ההורדות. ' + (r.empty.length ? 'נשארו ריקים השבוע: ' + r.empty.map(esc).join(', ') : '')); }
      } catch (er) { K.toast('לא הצלחתי להכין את הקובץ'); }
    });
  }
  $('mine').onclick = mine;

  $('send').onclick = () => {
    if (!ready()) return;
    sent();
    const d = build(), P = pages, name = fileName();
    const w = K.dialog(`<h3>📤 שליחה להורים</h3><div class="sd">
      <div><button class="btn gold" data-s="link">🔗 העתקת קישור לדף</button><p>מדביקים בווטסאפ או במייל. ההורה לוחץ, והדף נפתח אצלו בטלפון באותיות גדולות. הדף נמצא בתוך הקישור עצמו ולא נשמר באתר: רואה אותו רק מי שקיבל את הקישור.</p></div>
      <div><button class="btn" data-s="txt">📋 העתקת הטקסט</button><p>כל הדף כהודעה רגילה, בלי עיצוב. נפתח בכל טלפון.</p></div>
      <div><button class="btn" data-s="pdf">📄 קובץ PDF</button><p>נפתח חלון ההדפסה. במקום מדפסת בוחרים "שמירה כ-PDF", ושולחים את הקובץ.</p></div>
      <div><button class="btn" data-s="img">🖼️ תמונה</button><p>הדף המעוצב כתמונה אחת. שימו לב: אצל הורים עם סינון (כמו נטפרי) תמונה לא תמיד נפתחת, ולהם עדיף קישור או טקסט.</p></div></div>
      <p class="hint" style="margin-top:10px">בדף יש שמות של תלמידים, ולכן שולחים אותו רק להורי הכיתה.</p>
      <div class="row" style="margin-top:10px"><button class="btn ghost" data-s="no">סגירה</button></div>`);
    w.el.classList.add('mz-mid');
    w.el.addEventListener('click', async e => {
      const b = e.target.closest('[data-s]'); if (!b || b.disabled) return; const s = b.dataset.s;
      if (s === 'no') return w.close();
      if (P.cut && (s === 'pdf' || s === 'img')) return K.toast('חלק מהטקסט לא נכנס לדף. מקצרים קודם, או שולחים קישור או טקסט.');
      if (s === 'txt') return copy(text(d), '✓ הטקסט הועתק. מדביקים אותו בהודעה להורים');
      if (s === 'pdf') { w.close(); return printPages(P.html); }
      if (s === 'link') {
        if (!window.CompressionStream) return K.toast('הדפדפן הזה ישן מדי לקישור. אפשר להעתיק טקסט או לשמור PDF.');
        const base = /^https?:/.test(location.protocol) && !window.OTZAR_OFF ? location.origin : SITE;
        const u = base + FILE + (window.SAFA && SAFA.en ? '?lang=en' : '') + '#d=' + await pack(d);
        return copy(u, u.length > 6000 ? '✓ הקישור הועתק. הוא ארוך מאוד, כדאי לשלוח קודם לעצמכם ולבדוק שהוא נפתח' : '✓ הקישור הועתק. מדביקים אותו בהודעה להורים');
      }
      if (s === 'img') {
        b.disabled = true; b.textContent = '⏳ מכין...';
        try {
          const f = new File([await image(P.html)], name + '.png', { type: 'image/png' });
          if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); b.disabled = false; b.textContent = '🖼️ תמונה'; return; } catch (er) { if (er.name === 'AbortError') { b.disabled = false; b.textContent = '🖼️ תמונה'; return; } } }
          save(f, f.name);
          K.toast('✓ התמונה ירדה לתיקיית ההורדות');
        } catch (er) { K.toast('לא הצלחתי להכין תמונה בדפדפן הזה. אפשר לשמור כ-PDF.'); }
        b.disabled = false; b.textContent = '🖼️ תמונה';
      }
    });
  };

  /* ---------- הפעלה ועדכונים ---------- */
  // הלוחות (או הענן, או חלון אחר) השתנו: מעדכנים את הדף. לא מציירים מחדש את העריכה באמצע הקלדה
  const refresh = () => { const a = document.activeElement; if (a && ed.contains(a) && /INPUT|TEXTAREA/.test(a.tagName)) later(); else all(); };
  window.addEventListener('storage', e => {
    if (e.key === KEY) DB = store.get(KEY, {});
    if ([KEY, 'otzar_toranim_v1', 'otzar_kita_shelanu_v2'].includes(e.key)) refresh();
  });
  MZ.on(refresh); lists.on(all);
  let rs = 0; window.addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(draw, 150); });
  // תוכן מ-AI שעוד לא נבדק, גם אחרי רענון של הדף
  try { if (sessionStorage.getItem('otzar_ai_bdika_daf-kesher') && !window.OTZAR_OFF) load('/assets/js/ai.js').then(() => Ai.remind('daf-kesher')).catch(() => {}); } catch (e) { /* אין גישה */ }
  all();
  fontsReady().then(draw);
  fetch('/assets/data/luach.json').then(r => r.json()).then(j => { L = j; refresh(); }).catch(() => {});
})();
