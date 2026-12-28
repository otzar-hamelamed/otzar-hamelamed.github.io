// מבחנים, דפי עבודה וכרטיסיות: כותבים שאלות פעם אחת, ומקבלים מהן כל אחת מחמש הצורות.
// צריך לפניו: klei.js, mischakim-maagar.js, shmira.js, daf-kesher-word.js (קובצי וורד), mivchanim-sheelot.js (השאלות עצמן),
//   mivchanim-tziurim.js (תמונות וציורים), mivchanim-mischak.js (תפזורת ותשבץ), mivchanim-chidot.js (החידות והבדיחות), mivchanim-mavoch.js (מבוך מיוצר המבוכים), mivchanim-chovrot.js (החוברת וסוגי העבודות שלה)
//
// נשמר ב-otzar_mivchanim_v1 (ובענן, assets/js/anan.js): { מזהה: { id, t, d, form, q: [שאלות], o: {עיצוב והגדרות} } }
// קישור לתרגול: השאלות נמצאות בתוך הקישור עצמו (#d=...), ולא נשמרות באתר.
(function () {
  'use strict';
  const { $, esc, store } = K, S = MVS, { TYPES } = S, I = MVT.im;
  const KEY = 'otzar_mivchanim_v1', CUR = 'otzar_mivchanim_cur', SITE = 'https://otzar-hamelamed.github.io', FILE = '/kelim/files/mivchanim.html', SUG = 'מבחנים וכרטיסיות';
  const FORMS = {
    mivchan: { ic: '📝', name: 'מבחן', t: 'מבחן' }, daf: { ic: '📄', name: 'דף עבודה', t: 'דף עבודה' },
    avoda: { ic: '🗂️', name: 'כרטיסיות עבודה', t: 'כרטיסייה' }, sheela: { ic: '❓', name: 'כרטיסי שאלה ותשובה', t: 'כרטיסים' },
    chov: { ic: '📚', name: 'חוברת עבודה', t: 'חוברת עבודה' }
  };
  const THEMES = { lavan: 'שחור לבן (חוסך דיו)', zahav: 'קלף וזהב', kachol: 'כחול', yarok: 'ירוק', argaman: 'ארגמן' };
  const LOOKS = { misgeret: 'מסגרת', pas: 'כותרת צבעונית', naki: 'נקי, בלי מסגרת' };
  const SIZES = { 14: 'קטנות', 17: 'רגילות', 20: 'גדולות', 24: 'גדולות מאוד (א-ב)' };
  const OPT = { kita: '', date: '', school: '', morah: '', intro: '', end: 'בהצלחה!', theme: 'zahav', look: 'misgeret', size: 17, fit: 'auto', group: true, heads: {}, bank: false, mm: false, total: 100, pts: true, grade: true, vers: 1, per: 4, qper: 3, fper: 8, side: 'duplex', cth: 'tzivoni', cover: true, csub: '', deco: true };

  /* ---------- קישור ---------- */
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const pipe = async (bytes, T) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(T)).arrayBuffer());
  const pack = async o => b64(await pipe(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('deflate-raw'))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unpack = async t => JSON.parse(new TextDecoder().decode(await pipe(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), new DecompressionStream('deflate-raw'))));

  /* ===================================================================
     תרגול על המסך: על הלוח בכיתה, או תלמיד בבית דרך קישור
     =================================================================== */
  function practice(title, C, onClose) {
    let Q = C.slice(), i = 0, open = false, picked = '', again = [], known = 0;
    const el = document.createElement('div'); el.className = 'tr'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'תרגול'); el.tabIndex = -1;
    document.body.appendChild(el); el.focus();
    const start = L => { Q = L; i = 0; open = false; picked = ''; again = []; known = 0; draw(); };
    const size = t => t.length > 90 || /\n/.test(t) ? ' lg' : '';
    function draw() {
      const x = Q[i], end = !x;
      el.innerHTML = `<div class="tt"><b>${esc(title)}</b><span>${end ? '' : `${i + 1} מתוך ${Q.length}`}</span><button class="btn sm" data-a="mix" title="לערבב ולהתחיל מחדש">🔀 ערבוב</button>${onClose ? '<button class="btn sm" data-a="x">✕ סגירה</button>' : ''}</div>
        <div class="bar"><i style="width:${Math.round(100 * i / Q.length)}%"></i></div>
        <div class="cw">${end ? `<div class="kd back"><div class="big">${again.length ? 'סיימנו את הסיבוב!' : 'כל הכבוד! ידעתם הכל'}</div><div class="sq">${again.length ? `${known} כבר ידועים. ${again.length === 1 ? 'כרטיס אחד' : again.length + ' כרטיסים'} לחזרה.` : 'אפשר לערבב ולהתחיל שוב.'}</div></div>`
          : `<div class="kd${open ? ' back' : ''}" data-a="flip">${open ? `<div class="sq">${esc(x.q)}</div><div class="big${size(x.a)}${/\n/.test(x.a) ? ' ls' : ''}">${esc(x.a || 'עונים בעל פה')}</div>${x.m ? `<div class="sq">📖 ${esc(x.m)}</div>` : ''}`
            : `<div class="big${size(x.q)}${/\n/.test(x.q) ? ' ls' : ''}">${esc(x.q)}</div>`}${x.o ? `<div class="oo">${x.o.map(o => `<button data-o="${esc(o)}" class="${open ? o === x.a ? 'y' : o === picked ? 'x' : '' : ''}"${open ? ' disabled' : ''}>${esc(o)}</button>`).join('')}</div>` : ''}</div>`}</div>
        <div class="kk">${end ? (again.length ? `<button class="btn yes" data-a="rest">↻ לחזור על ${again.length === 1 ? 'הכרטיס הזה' : 'הכרטיסים האלה'}</button>` : '') + '<button class="btn gold" data-a="all">🔄 מההתחלה</button>'
          : open ? '<button class="btn yes" data-a="yes">✓ ידענו</button><button class="btn no" data-a="no">↻ לחזור על זה</button>' : '<button class="btn gold" data-a="flip">לתשובה</button>'}${!end && i ? '<button class="btn" data-a="back">→ הקודם</button>' : ''}</div>`;
    }
    const go = a => {
      const x = Q[i];
      if (a === 'x') { document.removeEventListener('keydown', key); el.remove(); return onClose && onClose(); }
      if (a === 'mix' || a === 'all') return start(a === 'mix' ? K.shuffle(C) : C.slice());
      if (a === 'rest') return start(K.shuffle(again));
      if (a === 'back') { i--; open = false; picked = ''; const p = Q[i]; if (again.includes(p)) again = again.filter(z => z !== p); else known--; return draw(); }
      if (!x) return;
      if (a === 'flip') { open = !open; if (open) K.snd.tick(); return draw(); }
      if (open && (a === 'yes' || a === 'no')) { if (a === 'yes') { known++; K.snd.up(); } else again.push(x); i++; open = false; picked = ''; if (i === Q.length && !again.length) K.snd.win(); draw(); }
    };
    el.addEventListener('click', e => {
      const o = e.target.closest('[data-o]');
      if (o) { if (o.disabled) return; picked = o.dataset.o; open = true; if (picked === Q[i].a) K.snd.up(); else K.snd.down(); return draw(); }
      const a = e.target.closest('[data-a]'); if (a) go(a.dataset.a);
    });
    const key = e => { if (e.key === ' ' || e.key === 'Enter') { if (e.target.closest && e.target.closest('button')) return; e.preventDefault(); go('flip'); } else if (e.key === 'ArrowLeft') go(open ? 'yes' : 'flip'); else if (e.key === 'Escape' && onClose) go('x'); };
    document.addEventListener('keydown', key);
    draw();
  }

  const link = /^#d=([\w-]+)$/.exec(location.hash);
  if (link) {
    document.querySelector('.k-head').remove(); document.body.classList.add('view'); $('main').innerHTML = '';
    const str = x => typeof x === 'string' ? x : '';
    unpack(link[1]).then(d => {
      const C = (Array.isArray(d.c) ? d.c : []).map(x => Object.assign({ q: str(x && x.q), a: str(x && x.a), m: str(x && x.m) }, x && Array.isArray(x.o) && x.o.length > 1 ? { o: x.o.map(str) } : {})).filter(x => x.q);
      if (!C.length) throw 0;
      document.title = str(d.t) || 'תרגול'; practice(str(d.t) || 'תרגול', C, null);
    }).catch(() => { $('main').innerHTML = '<p style="text-align:center;margin:40px auto;padding:0 16px">לא הצלחתי לפתוח את התרגול. אולי הקישור הועתק רק בחלקו, או שהדפדפן ישן. אפשר לבקש מהמורה את הקישור שוב.</p>'; });
    window.addEventListener('hashchange', () => location.reload());
    return;
  }

  /* ===================================================================
     הנתונים
     =================================================================== */
  let DB = store.get(KEY, {}), D = null, opened = '', view = 'page', timer = 0, last = null;
  const docs = () => Object.values(DB).filter(x => x && x.id && Array.isArray(x.q)).sort((a, b) => (b.d || 0) - (a.d || 0));
  const O = () => Object.assign({}, OPT, D.form === 'chov' && !(D.o && D.o.size) ? { size: 20 } : null, D.o);   // בחוברת האותיות גדולות יותר
  // התמונה של השער: אותם שדות כמו חלק של תמונה
  const cov = () => { if (!D.o) D.o = {}; return D.o.cov || (D.o.cov = S.make('img', { id: 'cov', h: 380 })); };
  const ims = x => (x.q || []).map(q => q.im).concat(x.o && x.o.cov ? x.o.cov.im : []).filter(Boolean);
  const live = () => D.t.trim() || D.q.length;
  function fresh(form) {
    const p = docs()[0], o = {};
    if (p) ['school', 'morah', 'kita', 'theme', 'look', 'size'].forEach(k => { if (p.o && p.o[k] != null) o[k] = p.o[k]; });
    return { id: 'm' + S.uid(), t: '', form: form || 'daf', q: [], o };
  }
  // קוראים מחדש לפני כל שמירה, כדי לא לדרוס מה שנשמר בחלון אחר או הגיע מהענן
  function save() {
    DB = store.get(KEY, {}); if (live()) { D.d = Date.now(); DB[D.id] = D; } else delete DB[D.id];
    try { localStorage.setItem(KEY, JSON.stringify(DB)); localStorage.setItem(CUR, JSON.stringify(D.id)); } catch (e) { K.toast('אין מקום בדפדפן, והשינוי לא נשמר'); }
  }
  const setO = p => { D.o = Object.assign({}, D.o, p); save(); };
  function load(id) { const x = DB[id]; D = x ? JSON.parse(JSON.stringify(x)) : fresh(); opened = ''; store.set(CUR, D.id); }
  load(store.get(CUR, '') || (docs()[0] || {}).id);
  const name = () => D.t.trim() || FORMS[D.form].t;

  /* ===================================================================
     הדפים
     =================================================================== */
  const txt = s => esc(s).replace(/_{2,}/g, '<span class="gap"></span>').replace(/\n/g, '<br>');
  const lines = n => '<div class="wl"></div>'.repeat(Math.max(1, Math.min(14, n || 1)));
  // שאלה אחת. c = { n: מספר, v: נוסח, o: הגדרות, P: נקודות או null, h: כותרת החלק }
  function qHTML(q, c) {
    const same = c.h && (q.q.trim() === c.h || q.q.trim() === TYPES[q.k].head);   // "התאימו בין שני הטורים" כבר כתוב בכותרת החלק
    const tail = (c.P ? `<span class="pt">(${q.b ? 'בונוס: ' : ''}${c.P[q.id]} נק')</span>` : q.b && c.P !== 0 ? '<span class="pt">⭐ רשות</span>' : '') + (c.o.mm && q.m ? `<span class="mm">📖 ${esc(q.m)}</span>` : '');
    let t = `<span class="qt">${same ? '' : txt(q.q)}</span>`, b = '';
    if (q.k === 'choice') {
      const o = S.options(q, c.v), mx = Math.max(0, ...o.map(x => S.strip(x).length)), w = c.w || 1;
      b = `<div class="op ${w > .9 && mx <= (D.form === 'chov' ? 7 : 11) && o.length === 4 ? 'c4' : mx <= 30 * w ? 'c2' : ''}">${o.map((x, i) => `<div><i></i><span>${S.LET[i]}. ${esc(x)}</span></div>`).join('')}</div>`;
    } else if (q.k === 'tf') t += '<span class="yn"><span>נכון</span><span>לא נכון</span></span>';
    else if (q.k === 'fill') { if (!S.GAP.test(q.q)) t += ' <span class="gap"></span>'; }
    else if (q.k === 'match') {
      const L = S.lefts(q, c.v);
      b = `<div class="mt">${q.pairs.map((p, i) => `<div><b>${i + 1}.</b>${esc(p[0])}<span class="bx"></span></div><span></span><div><b>${S.letter(i)}.</b>${esc(L[i])}</div>`).join('')}</div>`;
    } else if (q.k === 'order') b = `<div class="od">${S.mixed(q, c.v).map(x => `<div><span class="bx"></span>${esc(x)}</div>`).join('')}</div>`;
    else if (MVC.Q[q.k]) b = MVC.Q[q.k](q, c.v);
    else b = lines(q.n);
    if (q.k === 'who') t = `<span class="qt">״${txt(q.q.trim().replace(/^["״]|["״]$/g, ''))}״</span>`;
    return `<div class="q"><span class="n">${c.n}.</span><div class="x">${t}${tail}${b}</div></div>`;
  }
  // החתיכות של רשימת חלקים. keep = לא להשאיר לבד בתחתית העמוד. st = { n: מספר השאלה האחרונה, r: מספר הכלל האחרון }
  function pieces(Q, v, group, st, w) {
    const o = O(), B = [], P = D.form === 'mivchan' && o.pts ? S.points(D.q, o.total).P : D.form === 'mivchan' ? null : 0, niq = (JSON.stringify(D.q).match(/[\u05b0-\u05bc]/g) || []).length > 60;
    S.arrange(Q, group, v, o.heads).forEach(g => {
      if (g.box) return g.list.forEach(q => B.push(...MVC.parts(q, { st, v, paper: printing, w, niq, mm: o.mm, ttl: name() })));
      if (g.h && !o.heads[g.k]) {   // הוראה שהמורה כתב לתרגיל יחיד היא הכותרת, ובדף מנוקד גם הכותרת הקבועה מנוקדת
        const own = g.list.length === 1 && S.make(g.k).q && g.list[0].q.trim();
        g.h = own && own !== TYPES[g.k].head ? own : niq && MVC.NIQ[g.k] || g.h;
      }
      if (g.h) B.push({ h: `<h2>${esc(g.h)}</h2>`, keep: true, cls: 'hb' });
      if (g.k === 'fill' && (o.bank || D.form === 'chov') && g.list.length > 1) { const W = g.list.map(q => q.a.trim()).filter(Boolean); B.push({ h: `<div class="wb">${S.mixed({ id: 'wb' + D.id, items: W }, v).map(x => `<span>${esc(x)}</span>`).join('')}</div>`, keep: true, cls: 'hb' }); }
      if (g.k === 'tf' && D.form === 'chov' && g.list.length > 1) return g.list.forEach((q, i) => B.push({ h: `<table class="st tfr">${i ? '' : '<tr><th></th><th class="c">נכון</th><th class="c">לא נכון</th></tr>'}<tr><td><b>${++st.n}.</b> ${txt(q.q)}</td><td class="c v">✓</td><td class="c x">✗</td></tr></table>`, cls: i < g.list.length - 1 ? 'z' : '' }));
      g.list.forEach(q => B.push({ h: qHTML(q, { n: ++st.n, v, o, P, h: g.h }) }));
    });
    return B;
  }
  function blocks(v) {
    const o = O(), B = pieces(D.q, v, o.group, { n: 0, r: 0 });
    if (B.length && o.end.trim()) B.push({ h: `<div class="end">${esc(o.end)}</div>`, cls: 'z' });
    return B;
  }
  function ansBlocks(v) {
    const o = O(), P = D.form === 'mivchan' && o.pts ? S.points(D.q, o.total).P : null, B = [], st = {}; let n = 0;
    S.arrange(D.q, D.form === 'chov' ? 'runs' : o.group, v, o.heads).forEach(g => {
      if (g.box) return g.list.forEach(q => { if (/game|maze/.test(q.k)) B.push(...MVC.parts(q, { v, sol: true, st, ttl: name() })); if (q.k === 'page' && D.form === 'chov' && q.q.trim()) st.pg = q.q; if (q.k === 'page' && D.form === 'chov' && q.q.trim()) B.push({ h: `<div class="ch2">${MVC.hl(q.q)}</div>`, keep: true, cls: 'hb' }); });
      if (g.h) B.push({ h: `<h2>${esc(g.h)}</h2>`, keep: true, cls: 'hb' });
      g.list.forEach(q => { n++; const a = S.answer(q, v); B.push({ h: `<div class="an1"><span class="n">${n}.</span><span class="x"><b>${esc(a || (/open|table/.test(q.k) ? 'לשיקול המורה' : '—'))}</b>${q.m ? ` <small>📖 ${esc(q.m)}</small>` : ''}</span>${P ? `<span class="pt">${P[q.id]} נק'</span>` : ''}</div>`, cls: 'z' }); });
    });
    // כותרת פרק שאין אחריה תשובות לא נכנסת
    return B.filter((b, i) => !/^<div class="ch2">/.test(b.h) || B[i + 1] && !/^<div class="ch2">/.test(B[i + 1].h));
  }
  const brand = '<span>א אוצר למורה · otzar-hamelamed.github.io</span>';
  const nus = v => O().vers > 1 && paper() ? 'נוסח ' + S.LET[v] : '';
  const paper = () => D.form === 'mivchan' || D.form === 'daf';
  function sheet(inner, n, of, v, ans) {
    const o = O(), sub = [o.school, o.morah].filter(x => x.trim()).join(' · '), N = nus(v), f = FORMS[D.form].t, kick = D.t.trim() && !/מבחן|בוחן|דף עבודה/.test(D.t) ? f : '';   // "מבחן" מעל הכותרת, אם לא כתבו את זה בה
    const blank = (l, x, c) => `<span class="u${c ? ' ' + c : ''}${x ? ' has' : ''}">${l}: ${esc(x)}</span>`;
    const head = n > 1 ? `<div class="cont"><span>${ans ? 'תשובות: ' : ''}${esc(name())}${N ? ' · ' + N : ''}</span><span>המשך</span></div>`
      : `<div class="hd"><div class="bh">בס"ד</div>${N ? `<div class="nus">${N}</div>` : ''}${kick && !ans ? `<div class="kk1">${kick}</div>` : ''}<h1>${ans ? 'תשובות: ' : ''}${esc(name())}</h1>${ans ? '<div class="s1">למורה בלבד</div>' : sub ? `<div class="s1">${esc(sub)}</div>` : ''}</div>` +
        (ans ? '' : `<div class="ln">${blank('שם', '')}${blank('כיתה', o.kita.trim(), 'sm')}${blank('תאריך', o.date.trim(), 'sm')}${D.form === 'mivchan' && o.grade ? '<span class="gr">ציון:</span>' : ''}</div>${o.intro.trim() ? `<div class="hv">${esc(o.intro.trim())}</div>` : ''}`);
    return `<div class="pg" data-t="${esc(o.theme)}" data-l="${esc(o.look)}"><div class="in">${head}<div class="bd">${inner}</div><div class="ft">${brand}<span>${of > 1 ? `עמוד ${n} מתוך ${of}` : ''}</span></div></div></div>`;
  }
  const lab = document.createElement('div'); lab.style.cssText = 'position:absolute;top:0;right:-3000px;visibility:hidden;pointer-events:none'; lab.setAttribute('aria-hidden', 'true');
  const wrap = b => `<div class="bk ${b.cls || ''}"${b.cls === 'z' ? ' style="padding-bottom:0"' : ''}>${b.h}</div>`;
  // מחלק את החתיכות לעמודים באותיות בגודל fs → [[חתיכות]]. mk(תוכן, מספר העמוד) = הדף עצמו
  function split(B, fs, mk) {
    const room = n => { lab.innerHTML = mk('', n); lab.firstElementChild.style.setProperty('--fs', fs + 'px'); return lab.querySelector('.bd').clientHeight; };
    const H1 = room(1), Hn = room(2);
    lab.innerHTML = mk(B.map(wrap).join(''), 1); const pg = lab.firstElementChild; pg.style.setProperty('--fs', fs + 'px');
    const bd = pg.querySelector('.bd'); bd.style.cssText = 'overflow:visible;flex:none';
    const T = [...bd.children].map(e => e.getBoundingClientRect()), top = T.map(r => r.top); let big = false;
    const pages = [[]], spare = []; let from = top[0] || 0, end = from;
    B.forEach((b, i) => {
      const cap = pages.length === 1 ? H1 : Hn, pad = b.cls === 'z' ? 0 : parseFloat(getComputedStyle(bd.children[i]).paddingBottom) || 0;
      if (T[i].height - pad > Hn) big = true;
      if (T[i].bottom - pad - from > cap && pages[pages.length - 1].length) {
        let k = i; const p = pages[pages.length - 1]; while (p.length > 1 && B[k - 1].keep) { p.pop(); k--; }   // הכותרת עוברת יחד עם השאלה
        spare.push(cap - ((k > 0 ? T[k - 1].bottom : end) - from)); from = top[k]; pages.push(B.slice(k, i));
      }
      pages[pages.length - 1].push(b); end = T[i].bottom - pad;
    });
    spare.push((pages.length === 1 ? H1 : Hn) - (end - from));
    return { pages, big, spare };   // spare = כמה מקום נשאר ריק בכל עמוד
  }
  function paperPages(v, ans) {
    const o = O(), B = ans ? ansBlocks(v) : blocks(v), mk = (h, n) => sheet(h, n, 2, v, ans); if (!B.length) return { html: [] };
    let fs = ans ? 16 : +o.size, r = split(B, fs, mk), small = false;
    const want = ans ? 0 : +o.fit || 0;
    if (want && r.pages.length > want) {   // להכניס לעמוד אחד או לשניים: מקטינים את האותיות עד שנכנס
      let lo = 10.5, hi = fs; r = split(B, lo, mk);
      if (r.pages.length <= want) { while (hi - lo > .2) { const m = (lo + hi) / 2, x = split(B, m, mk); if (x.pages.length <= want) { lo = m; r = x; } else hi = m; } }
      fs = lo; small = fs < 13;
    }
    return { fs, small, big: r.big, over: want && r.pages.length > want, html: r.pages.map((p, i) => { const h = sheet(p.map(wrap).join(''), i + 1, r.pages.length, v, ans); return h.replace('<div class="pg"', `<div class="pg" style="--fs:${fs.toFixed(1)}px"`); }) };
  }

  /* ---------- כרטיסיות עבודה: כמה שאלות בכל כרטיסייה, 2 או 4 בדף ---------- */
  function workCards() {
    const o = O(), out = []; let cur = [];
    // כמה מקום תופס חלק שאינו שאלה, ביחס לשאלות. קטע לקריאה תמיד נשאר עם השאלות שאחריו, ומשחק מקבל כרטיסייה לבד
    const wt = q => S.real(q) ? 1 : q.k === 'text' ? 0 : /game|maze/.test(q.k) ? 99 : /color|draw/.test(q.k) ? 2 : q.k === 'rules' ? q.items.length / 2 : 1; let sum = 0;
    D.q.filter(q => S.shown(q) && !/^(page|sign|track)$/.test(q.k)).forEach(q => { const w = wt(q); if (cur.length && (sum + w > Math.max(o.qper, sum && S.real(q) && !cur.some(S.real) && sum < 4 ? sum + 1 : 0) || !S.real(q) && cur.some(S.real))) { out.push(cur); cur = []; sum = 0; } cur.push(q); sum += w; });
    if (cur.length) out.push(cur); return out;
  }
  // האותיות הכי גדולות שנכנסות: test(גודל) → האם נכנס
  const fitFs = (lo, hi, test) => { if (test(hi)) return hi; if (!test(lo)) return 0; while (hi - lo > .3) { const m = (lo + hi) / 2; if (test(m)) lo = m; else hi = m; } test(lo); return lo; };
  function avodaPages() {
    const o = O(), C = workCards(), per = o.per === 2 ? 2 : 4, bad = [], html = [], cols = per === 4 ? '1fr 1fr' : '1fr';
    const cell = (Q, i) => { let n = 0; const st = { r: 0 }; return `<div class="cl"><div class="cd"><div class="ch">${esc(name())}<span>כרטיסייה ${i + 1}</span></div><div class="cn">שם:</div><div class="cb">${Q.map(q => `<div class="bk">${!S.real(q) ? MVC.parts(q, { st, v: 0, paper: printing, w: per === 4 ? .45 : .95 }).map(b => b.h).join('') : qHTML(q, { n: ++n, v: 0, o, P: 0, w: per === 4 ? .45 : .95 })}</div>`).join('')}</div><div class="cf">א אוצר למורה</div></div></div>`; };
    for (let i = 0; i < C.length; i += per) {
      lab.innerHTML = `<div class="pg crd" data-t="${esc(o.theme)}"><div class="gd" style="grid-template:repeat(2,1fr)/${cols}">${C.slice(i, i + per).map((Q, j) => cell(Q, i + j)).join('')}</div></div>`;
      lab.querySelectorAll('.cl').forEach((e, j) => { const b = e.querySelector('.cb'), f = fitFs(10, +o.size, s => { e.style.fontSize = s + 'px'; return b.scrollHeight <= b.clientHeight + 1 && b.scrollWidth <= b.clientWidth + 1; }); if (!f) { e.style.fontSize = '10px'; bad.push(i + j + 1); } });
      html.push(lab.innerHTML);
    }
    return { html, bad, n: C.length };
  }
  function avodaAns() {
    const B = []; workCards().forEach((Q, i) => { B.push({ h: `<h2>כרטיסייה ${i + 1}</h2>`, keep: true, cls: 'hb' }); let n = 0; Q.forEach(q => { if (/game|maze/.test(q.k)) B.push(...MVC.parts(q, { v: 0, sol: true, st: {} })); if (!S.real(q)) return; n++; B.push({ h: `<div class="an1"><span class="n">${n}.</span><span class="x"><b>${esc(S.answer(q, 0) || '—')}</b>${q.m ? ` <small>📖 ${esc(q.m)}</small>` : ''}</span></div>`, cls: 'z' }); }); });
    if (!B.length) return { html: [] };
    const r = split(B, 16, (h, n) => sheet(h, n, 2, 0, true)); return { html: r.pages.map((p, i) => sheet(p.map(wrap).join(''), i + 1, r.pages.length, 0, true).replace('<div class="pg"', '<div class="pg" style="--fs:16px"')) };
  }

  /* ---------- כרטיסי שאלה ותשובה: דו־צדדי, קיפול, או רק צד השאלה ---------- */
  function sheelaPages() {
    const o = O(), C = S.cards(D.q), fold = o.side === 'fold', per = fold ? Math.min(8, o.fper) : o.fper, cols = fold ? 1 : per === 12 ? 3 : 2, rows = Math.ceil(per / cols), html = [], bad = [];
    const face = (x, i, a) => { const t = a ? x.a || 'עונים בעל פה' : x.q + (x.o && x.o.length > 2 ? '\n' + x.o.map((y, k) => S.LET[k] + '. ' + y).join('\n') : x.o ? '\nנכון או לא נכון?' : ''); return `<div class="fc${a ? ' a' : ''}"><span class="no">${i + 1}</span><span class="fx${/\n/.test(t) && !(x.o && x.o.length < 3) ? ' l' : ''}">${txt(t)}</span>${a && x.m ? `<span class="ms">📖 ${esc(x.m)}</span>` : ''}</div>`; };
    const page = (cells) => {
      lab.innerHTML = `<div class="pg crd" data-t="${esc(o.theme)}"><div class="gd" style="grid-template:repeat(${rows},1fr)/repeat(${cols},1fr)">${cells.join('')}</div></div>`;
      lab.querySelectorAll('.fc').forEach(e => { const x = e.querySelector('.fx'), s = getComputedStyle(e), W = e.clientWidth - parseFloat(s.paddingLeft) * 2 + 1, H = e.clientHeight - parseFloat(s.paddingTop) * 2 + 1; if (!fitFs(9.5, per <= 4 ? 44 : 32, f => { x.style.fontSize = f + 'px'; return x.offsetHeight <= H && x.scrollWidth <= W; })) { x.style.fontSize = '9.5px'; bad.push(+e.querySelector('.no').textContent); } });
      html.push(lab.innerHTML);
    };
    for (let i = 0; i < C.length; i += per) {
      const L = C.slice(i, i + per);
      if (fold) { page(L.map((x, j) => `<div class="cl fold">${face(x, i + j)}${face(x, i + j, true)}</div>`)); continue; }
      page(L.map((x, j) => `<div class="cl">${face(x, i + j)}</div>`));
      if (o.side !== 'duplex') continue;
      // הצד השני: בכל שורה הסדר הפוך, כדי שהתשובה תצא בדיוק מאחורי השאלה שלה
      const back = []; for (let r = 0; r < rows; r++) for (let c = cols - 1; c >= 0; c--) { const k = r * cols + c; back.push(L[k] ? `<div class="cl">${face(L[k], i + k, true)}</div>` : '<div class="cl"></div>'); }
      page(back);
    }
    return { html, bad: [...new Set(bad)], n: C.length };
  }
  /* ---------- חוברת: שער, ואחריו כל פרק בעמוד חדש ובצבע אחר ---------- */
  function chapters() { const C = [{ t: '', q: [] }]; D.q.forEach(q => { if (q.k === 'page') C.push({ t: q.q.trim(), q: [] }); else C[C.length - 1].q.push(q); }); return C.filter((c, i) => c.q.some(S.shown) || i && c.t); }
  function chovSheet(inner, n, c) {
    const o = O(), [g, sf] = MVC.color(o.cth, c.i), t = c.t || (c.i ? '' : name());
    return `<div class="pg cv" data-l="cv" style="--g:${g};--h:${g};--sub:${g};--sf:${sf};--fs:${c.fs || o.size}px;--x:${c.x || 0}px"><div class="in">${n > 1 ? `<div class="cont"><span>${MVC.hl(t)}</span><span>המשך</span></div>` : t ? `<div class="pill"><span${S.strip(t).length > 26 ? ' class="s"' : ''}>${MVC.hl(t)}</span></div>` : ''}<div class="bd">${inner}</div>${o.deco ? '<div class="dc"><i>★</i><b>♥</b><i>★</i></div>' : ''}</div>${c.no ? `<div class="pno">${c.no}</div>` : ''}</div>`;
  }
  function coverSheet() {
    const o = O(), x = cov(), [g, sf] = MVC.color(o.cth, 0), im = I.get(x.im), w = 640, z = im ? Math.min(430 / im.h, w / im.w, 3) : 0, L = (l, v) => `<div class="l"><b>${l}:</b>${v ? `<span>${esc(v)}</span>` : '<u></u>'}</div>`;
    return `<div class="pg cv c0" data-l="cv" style="--g:${g};--h:${g};--sub:${g};--sf:${sf}"><div class="in"><div class="bh">בס"ד</div>${o.school.trim() ? `<div class="pill"><span class="s">${esc(o.school)}</span></div>` : ''}<h1 class="${S.strip(name()).length > 34 ? 's' : ''}">${esc(name())}</h1>${o.csub.trim() ? `<div class="s1">${esc(o.csub)}</div>` : ''}
      <div class="cp0">${im ? `<img src="${im.u}" alt="" style="width:${Math.round(im.w * z)}px;height:${Math.round(im.h * z)}px">` : `<div class="art">${MVT.pic(o.cpic || 'sefer', 'width:375px;height:375px')}</div>`}</div>
      <div class="nm0">${L('שמי', '')}${L('כיתה', o.kita.trim())}</div>${o.morah.trim() ? `<div class="by">בעריכת ${esc(o.morah)}</div>` : ''}<div class="ft">${brand}</div></div></div>`;
  }
  function chovPages() {
    const o = O(), R = { html: [], ch: 0 }, st = { n: 0, r: 0 }, C = chapters(); if (!C.length) return R;
    if (o.cover) R.html.push(coverSheet()); R.ch = C.length;
    C.forEach((c, i) => {
      c.x = 0; c.i = o.cover ? i + 1 : i; st.pg = c.t; const B = pieces(c.q, 0, 'runs', st), at = f => { const fs = +f.toFixed(1); c.fs = fs; return split(B, fs, (h, n) => chovSheet(h, n, c)); };
      let fs = +o.size, r = at(fs);
      if (r.pages.length > 1) {   // גלש קצת: מקטינים מעט את האותיות של הפרק הזה, אם זה חוסך עמוד
        let lo = Math.max(12.5, fs * .78), x = at(lo); const want = x.pages.length;
        if (want < r.pages.length) { let hi = fs; r = x; while (hi - lo > .3) { const m = (lo + hi) / 2; x = at(m); if (x.pages.length <= want) { lo = m; r = x; } else hi = m; } fs = lo; }
      }
      else {   // נשאר מקום: מגדילים את האותיות, שהעמוד יהיה מלא
        let hi = Math.min(31, fs * 1.4), x = at(hi); const ok = y => y.pages.length === 1 && !y.big && y.spare[0] > 9;   // מעט מרווח, כי בהדפסה שורה יכולה להישבר אחרת
        if (ok(x)) { fs = hi; r = x; } else { let lo = fs; while (hi - lo > .4) { const m = (lo + hi) / 2; x = at(m); if (ok(x)) { lo = m; r = x; } else hi = m; } fs = lo; }
      }
      if (r.big) R.big = true; c.fs = fs.toFixed(1);
      r.pages.forEach((p, k) => { c.no = R.html.length + 1; c.x = Math.max(0, Math.min(34, (r.spare[k] - 4) / (.5 + p.reduce((s, b) => s + (b.cls === 'z' ? 0 : b.cls === 'hb' ? .5 : 1), 0)))).toFixed(1); R.html.push(chovSheet(p.map(wrap).join(''), k + 1, c)); });
    });
    return R;
  }
  let printing = false;   // בהדפסה: תמונה שעוד לא הוכנה לא תופסת מקום
  function render(ans, forPrint) {
    document.body.appendChild(lab); printing = !!forPrint;
    try {
      if (D.form === 'chov' && !ans) return chovPages();
      if (D.form === 'sheela') return sheelaPages();
      if (D.form === 'avoda') return ans ? avodaAns() : avodaPages();
      const R = { html: [] }; for (let v = 0; v < (paper() ? Math.max(1, O().vers) : 1); v++) { const x = paperPages(v, ans); R.html.push(...x.html); ['small', 'big', 'over'].forEach(k => { if (x[k]) R[k] = true; }); if (!v) R.one = x.html.length; }
      return R;
    } finally { lab.remove(); printing = false; }
  }

  /* ---------- התצוגה ---------- */
  function draw() {
    if (D.q.some(q => q.k === 'maze') && !MVZ.known()) MVZ.load().then(() => { draw(); if (opened) edit(); }).catch(() => K.toast('המבוך לא נטען. בודקים את החיבור לאינטרנט ומרעננים.'));
    const need = ims(D).filter(k => !I.known(k)); if (need.length) I.load(need).then(n => { if (n) { draw(); if (opened) edit(); } });
    const has = D.q.some(S.shown), ans = view === 'ans' && D.form !== 'sheela', r = last = render(ans), o = O();
    const w = Math.min(793, Math.max(260, $('stage').clientWidth - (innerWidth > 900 ? 32 : 16))), k = w / 793;
    if (!r.html.length) { document.body.appendChild(lab); r.html = [sheet('', 1, 1, 0, false)]; lab.remove(); r.empty = true; }
    $('pages').innerHTML = r.html.map(h => `<div class="pw" style="width:${w}px;height:${1121 * k}px">${h}</div>`).join('');
    $('pages').querySelectorAll('.pg').forEach(e => { e.style.transform = `scale(${k})`; });
    $('view').hidden = D.form === 'sheela'; $('view').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === view));
    const N = D.q.filter(q => S.real(q) && S.shown(q)).length, P = S.points(D.q, o.total), L = D.q.filter(q => q.k !== 'img' && S.shown(q) && S.lack(q)).length, noIm = D.form === 'sheela' ? 0 : D.q.filter(q => q.k === 'img' && S.shown(q) && !I.get(q.im)).length, pgs = n => n === 1 ? 'עמוד אחד' : n + ' עמודים';
    $('sum').innerHTML = !has ? '' : [N === 1 ? 'שאלה אחת' : N ? N + ' שאלות' : '', D.form === 'avoda' ? (workCards().length === 1 ? 'כרטיסייה אחת' : workCards().length + ' כרטיסיות') : D.form === 'sheela' ? S.cards(D.q).length + ' כרטיסים' : '', D.form === 'chov' && r.ch ? (r.ch === 1 ? 'פרק אחד' : r.ch + ' פרקים') : '', paper() && o.vers > 1 ? o.vers + ' נוסחים, ' + pgs(r.one) + ' בכל אחד' : pgs(r.html.length),
      D.form === 'mivchan' && o.pts ? `<span class="${P.sum === o.total ? 'ok' : 'bad'}">${P.sum} נקודות${P.sum === o.total ? ' ✓' : ' (ולא ' + o.total + ')'}${P.bonus ? ' + ' + P.bonus + ' בונוס' : ''}</span>` : ''].filter(Boolean).join(' · ');
    const m = !has ? 'כאן יופיע הדף. בוחרים בצד נושא, ולוחצים "להכין".' : L ? `ל${L === 1 ? 'שאלה אחת' : '־' + L + ' שאלות'} חסר משהו. הן מסומנות באדום ברשימה.`
      : r.bad && r.bad.length ? `יש יותר מדי טקסט ב${D.form === 'avoda' ? 'כרטיסייה' : 'כרטיס'} ${r.bad.join(', ')}. ${D.form === 'avoda' ? 'בחרו פחות שאלות בכרטיסייה, או 2 כרטיסיות בדף.' : 'בחרו פחות כרטיסים בדף, או קצרו.'}`
        : r.big ? '⚠️ יש שאלה, קטע או תמונה שגדולים יותר מעמוד שלם, וחלק מהם לא יודפס. קצרו, או בחרו אותיות קטנות יותר.'
      : noIm ? `${noIm === 1 ? 'תמונה אחת עוד לא הוכנה' : noIm + ' תמונות עוד לא הוכנו'}. לוחצים עליה ברשימה ובוחרים "✨ תמונה מ-AI" או "📂 מהמחשב". מה שלא הוכן לא יודפס.` : r.over ? 'זה לא נכנס במספר העמודים שבחרתם גם באותיות קטנות, ולכן יש יותר עמודים.' : r.small ? 'כדי להיכנס במספר העמודים שבחרתם, האותיות יצאו קטנות.'
          : D.form === 'mivchan' && o.pts && P.zero ? 'יש שאלות עם 0 נקודות. שנו את הנקודות שקבעתם ביד, או את הסך הכל.' : '';
    $('warn').hidden = !m; $('warn').textContent = m;
  }
  const later = () => { clearTimeout(timer); timer = setTimeout(draw, 250); };

  /* ===================================================================
     העריכה
     =================================================================== */
  const sel = (k, v, L) => `<select data-o="${k}">${Object.keys(L).map(x => `<option value="${x}"${String(v) === x ? ' selected' : ''}>${esc(L[x])}</option>`).join('')}</select>`;
  const inp = (k, l, ph, c) => `<label${c ? ` class="${c}"` : ''}>${l}<input type="text" data-o="${k}" maxlength="200" value="${esc(O()[k])}" placeholder="${esc(ph || '')}"></label>`;
  const chk = (k, l) => `<label class="chk"><input type="checkbox" data-o="${k}"${O()[k] ? ' checked' : ''}> ${l}</label>`;
  const brief = q => (/match|sort/.test(q.k) ? q.pairs.map(p => p[0]).join(', ') : q.k === 'order' ? q.items.join(', ') : q.k === 'game' ? S.GAMES[q.g] + (q.q ? ': ' + q.q : '') : q.k === 'odd' ? [q.a].concat(q.w).filter(Boolean).join(', ') : q.k === 'say' ? q.x || q.a : q.k === 'img' ? q.pr || q.q : /mess|code|copy/.test(q.k) ? q.a : /text|box|rules|table/.test(q.k) ? q.q || q.a || (q.items || []).join(', ') : q.q).replace(/_{2,}/g, '___').slice(0, 90) || TYPES[q.k].name;

  function qBody(q, P) {
    const f = (k, l, ph, tall) => `<label class="f">${l}<textarea data-f="${k}"${tall ? ' class="tall"' : ''} placeholder="${esc(ph || '')}">${esc(k === 'pairs' ? q.pairs.map(p => p.join(' = ')).join('\n') : k === 'items' ? q.items.join('\n') : q[k])}</textarea></label>`;
    let h = '';
    if (MVC.EDIT.includes(q.k)) { h = MVC.form(q); if (!S.real(q)) return h + '<div class="opts"><button class="btn ghost sm" data-a="dup">⧉ שכפול</button></div>'; }
    else if (q.k === 'choice' || q.k === 'odd') h = f('q', q.k === 'odd' ? 'ההוראה' : 'השאלה') + `<div class="an good"><b>✓</b><input type="text" data-f="a" value="${esc(q.a)}" placeholder="${q.k === 'odd' ? 'מה שלא שייך' : 'התשובה הנכונה'}" aria-label="${q.k === 'odd' ? 'מה שלא שייך' : 'התשובה הנכונה'}"><span></span></div>` +
      q.w.map((x, i) => `<div class="an"><button class="btn ghost" data-a="right" data-i="${i}" title="זו התשובה הנכונה">✓</button><input type="text" data-w="${i}" value="${esc(x)}" placeholder="${q.k === 'odd' ? 'שייך' : 'תשובה לא נכונה'}" aria-label="תשובה לא נכונה ${i + 1}"><button class="btn ghost" data-a="wdel" data-i="${i}" title="מחיקה">🗑</button></div>`).join('') +
      (q.w.length < 5 ? '<div><button class="btn ghost sm" data-a="wadd">➕ עוד תשובה</button></div>' : '') + '<p class="hint">בדף התשובות מתערבבות לבד.</p>';
    else if (q.k === 'tf') h = f('q', 'המשפט', 'למשל: משפט שהתלמיד מחליט אם הוא נכון') + `<div class="row"><b>המשפט הזה:</b><span class="seg">${[S.YES, S.NO].map(x => `<button data-a="tf" data-i="${x}" class="${q.a === x ? 'on' : ''}">${x}</button>`).join('')}</span></div>`;
    else if (q.k === 'fill') h = f('q', 'המשפט', 'במקום המילה החסרה כותבים ___') + `<div><button class="btn ghost sm" data-a="gap">➕ קו להשלמה ( ___ )</button></div><label class="f">מה חסר<input type="text" data-f="a" value="${esc(q.a)}"></label>`;
    else if (q.k === 'match') h = `<label class="f">ההוראה<input type="text" data-f="q" value="${esc(q.q)}"></label>` + f('pairs', 'הזוגות, זוג בכל שורה', 'מילה = פירוש', true) + '<p class="hint">בדף הטור השני מתערבב לבד. עד 12 זוגות.</p>';
    else if (q.k === 'order') h = `<label class="f">ההוראה<input type="text" data-f="q" value="${esc(q.q)}"></label>` + f('items', 'השורות, לפי הסדר הנכון', 'מה שהיה ראשון\nמה שהיה אחריו', true) + '<p class="hint">בדף השורות מתערבבות לבד. עד 12 שורות.</p>';
    else h = f('q', 'השאלה') + f('a', q.k === 'open' ? 'מה מצפים לשמוע (רק בדף התשובות, לא חובה)' : 'התשובה (רק בדף התשובות)');
    return h + `<div class="opts"><label>סוג: <select data-k>${Object.keys(TYPES).filter(k => !TYPES[k].box).map(k => `<option value="${k}"${k === q.k ? ' selected' : ''}>${TYPES[k].name}</option>`).join('')}</select></label>
      ${/short|open/.test(q.k) ? `<label>שורות לכתיבה: <input type="number" data-n min="1" max="14" value="${q.n || 1}"></label>` : ''}
      ${P ? `<label>נקודות: <input type="number" data-p min="0" max="100" value="${q.p == null ? '' : q.p}" placeholder="${P[q.id] == null ? '' : P[q.id]}" title="ריק = מתחלק לבד"></label>` : ''}
      ${paper() ? `<label class="chk"><input type="checkbox" data-b${q.b ? ' checked' : ''}> שאלת רשות (בונוס)</label>` : ''}
      <label>📖 מראה מקום: <input type="text" data-f="m" value="${esc(q.m || '')}" style="width:130px" placeholder="לא חובה"></label><button class="btn ghost sm" data-a="dup">⧉ שכפול</button></div>`;
  }
  function qCard(q, i, P) {
    const op = opened === q.id, l = S.shown(q) ? S.lack(q) : '';
    return `<div class="qc${op ? ' open' : ''}" data-id="${esc(q.id)}"><div class="qh"><button class="nm" data-a="open" aria-expanded="${op}" title="${esc(TYPES[q.k].name)}"><b>${i + 1} ${TYPES[q.k].ic}</b><span>${esc(brief(q))}</span><small>${esc(l)}</small></button>
      <button class="btn ghost" data-a="up" title="להזיז למעלה"${i ? '' : ' disabled'}>▲</button><button class="btn ghost" data-a="down" title="להזיז למטה"${i < D.q.length - 1 ? '' : ' disabled'}>▼</button><button class="btn ghost" data-a="del" title="מחיקה">🗑</button></div>${op ? `<div class="qb">${qBody(q, P)}</div>` : ''}</div>`;
  }
  const ptsNow = () => D.form === 'mivchan' && O().pts ? S.points(D.q, O().total).P : null;
  const ADD = [['❓ שאלה שאני כותב', 'choice tf fill match order short open'], ['✍️ עבודות אחרות', 'sort odd who fix mess code table'], ['🖼️ הסברים ותמונות', 'page text box say rules img', 1], ['🎨 יצירה וכתיבה', 'color draw copy line track sign', 1]];
  function edit() {
    const o = O(), ed = $('ed'), y = ed.scrollTop, was = [...ed.querySelectorAll('details.dz')].map(d => d.open), P = ptsNow(), op = i => was[i] ? ' open' : '', num = a => Object.fromEntries(a.map(x => [x, String(x)]));
    const used = S.SEDER.filter(k => D.q.some(q => q.k === k));
    const empty = !D.q.length; document.body.classList.toggle('mv0', empty);
    ed.innerHTML = `<div class="docs"><button class="btn sm" id="mydocs">📁 מה שהכנתי${docs().length ? ' (' + docs().length + ')' : ''}</button><button class="btn ghost sm" id="newdoc">➕ להתחיל דף חדש</button></div>
      <div class="h2">${empty ? '1. ' : ''}מה מכינים?</div><div class="forms" id="forms" role="group" aria-label="מה מכינים">${Object.keys(FORMS).map(k => `<button data-form="${k}" class="${D.form === k ? 'on' : ''}" aria-pressed="${D.form === k}"><span>${FORMS[k].ic}</span>${FORMS[k].name}</button>`).join('')}</div>
      ${empty ? `<div class="h2">2. על איזה נושא?</div><div class="bx" id="src"></div>
      <div class="mine"><b>רוצים מתוך חומר משלכם?</b><div>${window.OTZAR_OFF ? '' : '<button class="btn ghost sm" data-a="ai">✨ AI יכין לי מהחומר</button>'}<button class="btn ghost sm" data-a="paste">📋 להדביק שאלות</button><button class="btn ghost sm" data-a="hosafa" id="add">✏️ לכתוב לבד</button></div></div>` : `<div class="fd"><label class="w2">הכותרת<input type="text" id="ttl" maxlength="90" value="${esc(D.t)}" placeholder="למשל: מבחן בפרשת השבוע"></label></div>
      <details class="dz"${op(0)} id="dz1"><summary>🎨 עיצוב והגדרות</summary><div class="fd">${paper() ? inp('kita', 'כיתה', 'ריק = קו למילוי') + inp('date', 'תאריך', 'ריק = קו למילוי') : D.form === 'chov' ? inp('csub', 'שורה מתחת לכותרת', 'למשל: חוברת חזרה על הפרשה', 'w2') : ''}${D.form === 'chov' ? '' : `<label>צבעים${sel('theme', o.theme, THEMES)}</label>`}
        ${D.form === 'chov' ? `<label>צבעים${sel('cth', o.cth, MVC.THEMES)}</label><label>גודל האותיות${sel('size', o.size, SIZES)}</label>${inp('school', 'בית הספר', 'לא חובה')}${inp('morah', 'שם המורה', 'לא חובה')}${inp('kita', 'כיתה', 'ריק = קו למילוי')}</div>${chk('cover', 'עמוד שער')}${chk('deco', 'כוכבים ולב בתחתית העמוד')}
          ${o.cover ? `<div class="qc open cvr" data-id="cov"><div class="qb"><b>🖼️ הציור שעל השער</b><label class="f">ציור מוכן<select data-o="cpic">${Object.keys(MVC.PICNAMES).map(k => `<option value="${k}"${k === (o.cpic || 'sefer') ? ' selected' : ''}>${MVC.PICNAMES[k]}</option>`).join('')}</select></label><p class="hint">או תמונה, שבאה במקום הציור המוכן:</p>${MVC.form(cov())}</div></div>` : ''}<p class="hint">פרק שגולש קצת לעמוד נוסף מוקטן לבד, כדי שייכנס בעמוד אחד.</p>`
        : paper() ? `<label>צורת הדף${sel('look', o.look, LOOKS)}</label><label>גודל האותיות${sel('size', o.size, SIZES)}</label><label>כמה עמודים${sel('fit', o.fit, { auto: 'לפי הצורך', 1: 'להכניס לעמוד אחד', 2: 'להכניס לשני עמודים' })}</label>
          <label>כמה נוסחים (נגד העתקות)${sel('vers', o.vers, { 1: 'נוסח אחד', 2: 'שני נוסחים: א, ב', 3: 'שלושה: א, ב, ג', 4: 'ארבעה: א, ב, ג, ד' })}</label>${inp('end', 'מילה בסוף', 'למשל: בהצלחה!')}${inp('school', 'בית הספר', 'לא חובה')}${inp('morah', 'שם המורה', 'לא חובה')}
          <label class="w2">הוראות בראש הדף<input type="text" data-o="intro" maxlength="300" value="${esc(o.intro)}" placeholder="לא חובה"></label></div>
          ${chk('group', 'לחלק לפי סוג השאלה, עם כותרת לכל חלק')}${used.includes('fill') ? chk('bank', 'מחסן מילים לשאלות ההשלמה') : ''}${chk('mm', 'להראות מראה מקום ליד השאלה')}
          ${D.form === 'mivchan' ? `${chk('grade', 'מקום לציון')}${chk('pts', 'לכתוב נקודות ליד כל שאלה')}${o.pts ? `<div class="row"><label>סך הכל נקודות: <input type="number" data-o="total" min="1" max="1000" value="${o.total}" style="width:90px"></label>${D.q.some(q => q.p != null) ? '<button class="btn ghost sm" id="ptsauto">🔄 לחלק שוב לבד</button>' : ''}</div>` : ''}` : ''}
          ${o.group && used.length ? `<p class="hint" style="margin-top:8px"><b>הכותרות של החלקים:</b></p><div class="fd">${used.map(k => `<label>${TYPES[k].name}<input type="text" data-h="${k}" maxlength="90" value="${esc(o.heads[k] || '')}" placeholder="${esc(TYPES[k].head)}"></label>`).join('')}</div>` : ''}`
        : D.form === 'avoda' ? `<label>כמה בדף${sel('per', o.per, { 2: '2 כרטיסיות בדף', 4: '4 כרטיסיות בדף' })}</label><label>שאלות בכל כרטיסייה${sel('qper', o.qper, num([1, 2, 3, 4, 5, 6, 8, 10]))}</label><label>גודל האותיות${sel('size', o.size, SIZES)}</label></div>${chk('mm', 'להראות מראה מקום ליד השאלה')}<p class="hint">טקסט ארוך מקטין את האותיות רק בכרטיסייה שלו.</p>`
          : `<label>כמה בדף${sel('fper', o.side === 'fold' ? Math.min(8, o.fper) : o.fper, o.side === 'fold' ? num([4, 6, 8]) : num([4, 6, 8, 12]))}</label><label class="w2">איך מדפיסים${sel('side', o.side, { duplex: 'דו־צדדי: שאלה מלפנים, תשובה מאחור', fold: 'חד־צדדי: גוזרים ומקפלים', one: 'רק השאלות' })}</label></div>
            <p class="hint">${o.side === 'duplex' ? 'בחלון ההדפסה בוחרים "הדפסה דו־צדדית", והיפוך לפי הצד הארוך. כל תשובה יוצאת בדיוק מאחורי השאלה שלה.' : o.side === 'fold' ? 'גוזרים כל שורה, מקפלים באמצע ומדביקים.' : 'התשובות נמצאות בתרגול על הלוח.'} תרגיל התאמה הופך לכרטיס לכל זוג.</p>`}</details>
      <div class="h2">${{ chov: 'מה יש בחוברת', mivchan: 'מה יש במבחן', daf: 'מה יש בדף' }[D.form] || 'השאלות'} (${D.q.length})</div>
      <p class="hint">לוחצים על שורה כדי לשנות אותה.</p>
      ${D.q.map((q, i) => qCard(q, i, P)).join('')}
      <button class="btn gold addb" data-a="hosafa" id="add">➕ להוסיף עוד</button>`}`;
    if (empty) bankBox(ed.querySelector('.bx'), true);
    ed.scrollTop = y;
  }
  const all = () => { edit(); draw(); };
  // בזמן הקלדה: מעדכנים רק את השורה של השאלה ואת הנקודות, בלי לצייר מחדש את התיבה
  function mark(q) {
    const c = document.querySelector(`.qc[data-id="${q.id}"]`); if (!c) return;
    c.querySelector('.nm span').textContent = brief(q); c.querySelector('.nm small').textContent = S.shown(q) ? S.lack(q) : '';
    const P = ptsNow(), p = c.querySelector('[data-p]'); if (P && p) p.placeholder = P[q.id] == null ? '' : P[q.id];
  }
  const ed = $('ed'), qOf = e => { const c = e.target.closest('.qc'); return c && (c.dataset.id === 'cov' ? cov() : D.q.find(q => q.id === c.dataset.id)); };
  const pairs = t => t.split('\n').map(l => { const i = l.search(/[=\t]/); return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : null; }).filter(p => p && p[0] && p[1]).slice(0, 14);

  ed.addEventListener('input', e => {
    const t = e.target, q = qOf(e), d = t.dataset;
    if (t.closest('.bx')) return; if (t.id === 'ttl') { D.t = t.value; save(); return later(); }
    if (q) {
      if (d.f === 'pairs') q.pairs = q.k === 'game' ? t.value.split('\n').map(l => { const m = /^\s*(.+?)\s*[=\t]\s*(.+?)\s*$/.exec(l); return m ? [m[1], m[2]] : [l.trim(), '']; }).filter(p => p[0]).slice(0, 40) : pairs(t.value);
      else if (d.tf) { if (t.type === 'checkbox') return; Object.assign(q, M.G.tifzoret.read(t.closest('.tfx'), q.lv || 1)); }
      else if (d.z) q[d.z] = Math.max(0, Math.min(+t.max, Math.round(+t.value) || 0));
      else if (d.f === 'items') q.items = t.value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12);
      else if (d.f === 'm') { if (t.value.trim()) q.m = t.value.trim(); else delete q.m; }
      else if (d.f) q[d.f] = t.value;
      else if (d.w) q.w[+d.w] = t.value;
      else if ('n' in d) q.n = Math.min(q.k === 'draw' ? 20 : 14, Math.max(1, +t.value || 1));
      else if ('p' in d) { if (t.value === '') delete q.p; else q.p = Math.max(0, Math.round(+t.value) || 0); }
      else return;
      save(); mark(q); return later();
    }
    if (d.h) { const h = Object.assign({}, O().heads); if (t.value.trim()) h[d.h] = t.value.trim(); else delete h[d.h]; setO({ heads: h }); return later(); }
    if (d.o && t.type === 'text') { setO({ [d.o]: t.value }); return later(); }
    if (d.o === 'total') { setO({ total: Math.min(1000, Math.max(1, Math.round(+t.value) || 100)) }); later(); }
  });
  ed.addEventListener('change', e => {
    if (e.target.closest('.bx')) return;
    const t = e.target, q = qOf(e), d = t.dataset;
    if (q && d.tf) { Object.assign(q, M.G.tifzoret.read(t.closest('.tfx'), q.lv || 1)); save(); return all(); }
    if (q && d.op) { q.op = [...t.closest('.opts').querySelectorAll('[data-op]:checked')].map(i => i.dataset.op).join(''); save(); return all(); }
    if (q && d.z) { const v = Math.round(+t.value) || 0; q[d.z] = v ? Math.max(+t.min, Math.min(+t.max, v)) : 0; save(); return all(); }
    if (q && d.s === 'cl') { q.op = ''; q.up = 0; }
    if (q && d.s === 'g') { q.kd = ''; q.n = 0; q.mx = 0; if (t.value === 'cheshbon' && !q.cl) q.cl = 3; if (!MVX.MATH.includes(t.value)) q.cl = 0; }
    if (q && d.s === 'lv') { q.dr = ''; }
    if (q && d.s) { q[d.s] = typeof q[d.s] === 'number' ? +t.value : t.value; save(); return all(); }
    if (q && d.c) { q[d.c] = t.checked ? 1 : 0; save(); return all(); }
    if (q && 'b' in d) { if (t.checked) q.b = 1; else delete q.b; save(); return all(); }
    if (q && 'k' in d) { retype(q, t.value); save(); return all(); }
    if (d.o && t.type === 'checkbox') { setO({ [d.o]: t.checked }); return all(); }
    if (d.o && t.tagName === 'SELECT') { if (d.o === 'fit') setO({ fa: 0 }); setO({ [d.o]: /^(size|vers|per|qper|fper)$/.test(d.o) ? +t.value : t.value }); return all(); }
  });
  // החלפת סוג: שומרים מה שאפשר
  function retype(q, k) {
    const n = S.make(k), a = q.a || '', def = q.q === TYPES[q.k].head, P = q.pairs, w = q.w;
    ['a', 'w', 'pairs', 'items', 'n', 'to'].forEach(f => delete q[f]);
    q.k = k; if (def) q.q = ''; if (!q.q.trim()) q.q = n.q;
    if (k === 'tf') q.a = a === S.NO ? S.NO : S.YES; else if ('a' in n) q.a = a;
    ['w', 'pairs', 'items', 'n', 'to'].forEach(f => { if (f in n) q[f] = f === 'pairs' && P ? P : f === 'w' && w ? w : n[f]; });
  }
  function show(id, field) {
    opened = id; all(); const c = ed.querySelector(`.qc[data-id="${id}"]`); if (!c) return;
    c.scrollIntoView({ block: 'nearest' }); const i = c.querySelector(field || '.qb textarea, .qb input[type=text]'); if (i) i.focus();
  }
  ed.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.closest('.bx')) return; const d = b.dataset, q = qOf(e);
    if (b.id === 'mydocs') return myDocs();
    if (b.id === 'newdoc') { D = fresh(D.form); opened = ''; store.set(CUR, D.id); all(); ed.scrollTop = 0; return K.toast('דף חדש. הקודם שמור ב"מה שהכנתי"'); }
    if (b.id === 'ptsauto') { D.q.forEach(x => { if (!x.b) delete x.p; }); save(); return all(); }
    if (d.form) { D.form = d.form; view = 'page'; save(); return all(); }
    if (!d.a) return;
    if (!q) return ({ maagar, ai, paste, old, mischak, kef, bdicha, mavoch, hosafa })[d.a]();
    const i = D.q.indexOf(q);
    if (d.a === 'open') { opened = opened === q.id ? '' : q.id; return edit(); }
    if (d.a === 'del') { D.q.splice(i, 1); save(); all(); return undo(q, i); }
    if (d.a === 'up' || d.a === 'down') { D.q.splice(i, 1); D.q.splice(i + (d.a === 'up' ? -1 : 1), 0, q); }
    if (d.a === 'dup') { const n = JSON.parse(JSON.stringify(q)); n.id = S.uid(); D.q.splice(i + 1, 0, n); opened = n.id; }
    if (d.a === 'reseed') q.sd = 1 + Math.floor(K.rnd() * 99999);
    if (d.a === 'joke') { const j = MVX.joke(q.lv || 1, q.s); q.j = j[0]; q.s = j[1]; }
    if (d.a === 'imai') return imAi(q);
    if (d.a === 'imfile') return imFile(q);
    if (d.a === 'impaste') return imPaste(q);
    if (d.a === 'imdel') q.im = '';
    if (d.a === 'tf') q.a = d.i;
    if (d.a === 'wadd') q.w.push('');
    if (d.a === 'wdel') q.w.splice(+d.i, 1);
    if (d.a === 'right') { const x = q.w[+d.i]; if (q.a.trim()) q.w[+d.i] = q.a; else q.w.splice(+d.i, 1); q.a = x; }
    if (d.a === 'gap') { const t = b.closest('.qb').querySelector('textarea'), p = t.selectionStart; q.q = (t.value.slice(0, p).replace(/\s*$/, ' ') + '___ ' + t.value.slice(t.selectionEnd).replace(/^\s*/, '')).trimStart(); }
    save(); all();
  });
  function undo(q, i) {
    const t = document.createElement('div'); t.className = 'toast on'; t.style.pointerEvents = 'auto'; t.innerHTML = 'נמחק. <button class="btn gold sm">↩ ביטול</button>';
    document.querySelectorAll('.toast').forEach(x => x.remove()); document.body.appendChild(t);
    const id = D.id; t.querySelector('button').onclick = () => { t.remove(); if (D.id !== id) return; D.q.splice(i, 0, q); save(); all(); }; setTimeout(() => t.remove(), 6000);
  }
  $('view').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { view = b.dataset.v; draw(); $('stage').scrollTop = 0; } };

  /* ---------- מה שהכנתי ---------- */
  function myDocs() {
    const w = K.dialog('<h3>📁 מה שהכנתי</h3><div class="dl"></div><p class="hint" style="margin-top:8px">הכל נשמר לבד בדפדפן הזה. מי שנכנס לענן ☁️ (בסרגל שלמטה) רואה את זה בכל מחשב.</p><div class="row" style="margin-top:10px"><button class="btn sm" data-x="file">📂 פתיחת קובץ מהמחשב</button><button class="btn ghost sm" data-x="no">סגירה</button></div>'); w.el.classList.add('mid');
    const list = () => { w.el.querySelector('.dl').innerHTML = docs().map(x => `<div data-id="${esc(x.id)}" class="${x.id === D.id ? 'on' : ''}"><button class="nm" data-x="open">${(FORMS[x.form] || FORMS.daf).ic} ${esc(x.t.trim() || 'בלי כותרת')}<small>${(FORMS[x.form] || FORMS.daf).name} · ${x.q.length} שאלות${x.o && x.o.kita ? ' · ' + esc(x.o.kita) : ''}</small></button><button class="btn ghost sm" data-x="dup" title="עותק חדש, לשינויים">⧉ עותק</button><button class="btn ghost sm" data-x="del" title="מחיקה">🗑</button></div>`).join('') || '<p class="muted">עוד לא הכנתם כלום.</p>'; };
    list();
    w.el.addEventListener('click', async e => {
      const b = e.target.closest('[data-x]'); if (!b) return; const a = b.dataset.x, r = b.closest('[data-id]'), id = r && r.dataset.id;
      if (a === 'no') return w.close();
      if (a === 'file') { w.close(); return openFile(); }
      if (a === 'open') { load(id); w.close(); return all(); }
      if (a === 'dup') { const x = JSON.parse(JSON.stringify(DB[id])); x.id = 'm' + S.uid(); x.t = (x.t.trim() || 'בלי כותרת') + ' (עותק)'; x.q.forEach(q => { q.id = S.uid(); }); D = x; save(); w.close(); return all(); }
      if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'למחוק?'; return; }
      DB = store.get(KEY, {}); const delD = DB[id]; delete DB[id]; store.set(KEY, DB); { const used = new Set(Object.values(DB).flatMap(ims)), gone = delD ? ims(delD).filter(k => !used.has(k)) : []; if (gone.length) I.drop(gone); }
      if (id === D.id) { load((docs()[0] || {}).id); all(); } else edit(); list();
    });
  }

  /* ---------- הוספת שאלות: מאגר, הדבקה, קודמות ו-AI ---------- */
  // "דף אחד" או "שני דפים" ממסך הפתיחה: כשמוסיפים עוד, מספר העמודים שוב לפי הצורך
  const grow = () => { if (D.q.length && D.o && D.o.fa) setO({ fit: 'auto', fa: 0 }); };
  function addQ(L, msg) { grow(); D.q = D.q.filter(q => S.shown(q) || q.q.trim()).concat(L); opened = ''; save(); all(); K.toast(msg || (L.length === 1 ? L.every(S.real) ? '✓ נוספה שאלה אחת' : '✓ נוסף לדף' : `✓ נוספו ${L.length} ${L.every(S.real) ? 'שאלות' : 'חלקים'}`)); }
  /* ---------- 📚 מהמאגר: נושא, רמה וכמה. אותה תיבה במסך הפתיחה (first) ובחלון ההוספה ---------- */
  // בכל צורה כמה אפשרויות מוכנות: [מזהה, שם, הסבר, כמה שאלות מכל סוג, סוגי חידות לפי הרמה, fit = כמה עמודים]
  const KX = 'otzar_mivchanim_bx', PZ = { 1: ['tifzoret', 'mess'], 2: ['tifzoret', 'tashbetz'], 3: ['tifzoret', 'tashbetz'] };
  const SIZES_BX = {
    daf: [['a', 'דף אחד', 'כמה שאלות, וחידה אחת', { choice: 2, tf: 2, match: 1, short: 1 }, 1, '1'], ['b', 'שני דפים', 'שאלות מכל הסוגים, ושתי חידות', { choice: 3, tf: 3, fill: 2, match: 1, short: 2 }, 2, '2'], ['kol', 'חידות מכל הסוגים', '']],
    mivchan: [['a', 'מבחן קצר', 'עמוד אחד, 8 שאלות', { choice: 3, tf: 2, fill: 1, match: 1, short: 1 }, 0, '1'], ['b', 'מבחן רגיל', 'שני עמודים, עד 14 שאלות', { choice: 5, tf: 3, fill: 2, match: 1, short: 3 }, 0, '2']],
    avoda: [['a', '4 כרטיסיות', '3 שאלות בכל כרטיסייה', { choice: 4, tf: 4, short: 4 }, 0], ['b', 'כל מה שיש בנושא', 'כרטיסיות מכל המילים', { choice: 6, tf: 6, fill: 4, short: 14 }, 0]],
    sheela: [['a', '8 כרטיסים', 'שאלה מצד אחד ותשובה מצד שני', { short: 8 }, 0], ['b', 'כל מה שיש בנושא', 'כרטיס לכל מילה', { short: 40 }, 0]],
    chov: [['book', 'חוברת שלמה', 'שאלות, חידות, ציור ובדיחות. יותר מעשרה עמודים'], ['kol', 'חידות מכל הסוגים', '']]
  };
  const BXS = Object.assign({ id: '', lv: 2, sz: '', want: { choice: 3, tf: 2, fill: 1, match: 1, order: 0, short: 2 }, kinds: null }, store.get(KX, {}) || {}); let weekId = '';
  // סוגי החידות: מה שיש לו מספר בשאלות (בחירה, נכון או לא...) לא מופיע שוב
  const INQ = ['choice', 'tf', 'match', 'fill', 'order'], ofLv = lv => MV24.KINDS.filter(k => lv > 3 || k.lv === lv).map(k => k.id), listsOf = () => ((store.get('otzar_mischakim_v1', {}) || {}).lists || []).filter(x => x && (x.items || []).filter(i => i.c).length > 3);
  // בדיוק כמה שהובטח: כשנגמרו המילים בנושא, מילה יכולה לחזור בשאלה מסוג אחר. מה שאין לו תוכן מתאים נכנס כתשובה קצרה
  function fill(B, want) {
    let L = S.fromBank(B, want); const key = q => q.k + '|' + q.a, all = Object.values(want).reduce((a, b) => a + b, 0);
    for (let t = 0; t < 4 && L.length < all; t++) {
      const miss = {}; Object.keys(want).forEach(k => { const n = want[k] - L.filter(q => q.k === k).length; if (n > 0) { const to = t && k !== 'match' ? 'short' : k; miss[to] = (miss[to] || 0) + n; } });
      const has = new Set(L.map(key)); L = L.concat(S.fromBank(B, miss).filter(q => !has.has(key(q)))).slice(0, all);
    }
    return S.SEDER.flatMap(k => L.filter(q => q.k === k));
  }
  function bankBox(el, first, done) {
    const M0 = window.MAAGAR, mine = listsOf(), F = D.form, my = () => /^my:/.test(BXS.id) && mine.find(x => 'my:' + x.id === BXS.id), sizes = SIZES_BX[F].concat([['own', '✏️ לבחור לבד', 'אילו שאלות וחידות, וכמה']]);
    if (!my() && !M0.reshimot[BXS.id]) BXS.id = weekId || M0.kvutzot[0].ids[0]; if (!sizes.some(s => s[0] === BXS.sz)) BXS.sz = sizes[0][0];
    // רשימה של המורה: רק חידות שנבנות ממילים (לפסוקים צריך מאגר)
    const can = k => !my() || (S.GAMES[k.id] && !MVX.PSK.includes(k.id)), puz = () => F !== 'sheela', opt = i => `<option value="${i}"${i === BXS.id ? ' selected' : ''}>${esc(M0.reshimot[i].t)}</option>`;
    const kinds = () => Array.isArray(BXS.kinds) ? BXS.kinds : PZ[BXS.lv > 3 ? 2 : BXS.lv].slice(0, 1);
    el.innerHTML = `<select data-bx="id" aria-label="הנושא">${weekId ? `<optgroup label="השבוע">${opt(weekId)}</optgroup>` : ''}${mine.length ? `<optgroup label="הרשימות שלי">${mine.map(x => `<option value="my:${esc(x.id)}"${'my:' + x.id === BXS.id ? ' selected' : ''}>${esc(x.t || 'רשימה')}</option>`).join('')}</optgroup>` : ''}${M0.kvutzot.map(g => `<optgroup label="${esc(g.name)}">${g.ids.filter(i => M0.reshimot[i] && i !== weekId).map(opt).join('')}</optgroup>`).join('')}</select>
      <div class="bxr"${my() ? ' hidden' : ''}><b>הרמה</b><span class="seg">${[['1', 'קל', 'א-ב'], ['2', 'בינוני', 'ג-ה'], ['3', 'קשה', 'ו-ח'], ['4', 'הכל', 'כל הרמות']].map(x => `<button type="button" data-lv="${x[0]}" class="${+x[0] === BXS.lv ? 'on' : ''}" aria-pressed="${+x[0] === BXS.lv}">${x[1]} <small>${x[2]}</small></button>`).join('')}</span></div>
      <b class="bxh">${first ? '3. כמה?' : 'כמה להוסיף?'}</b>
      <div class="bxs">${sizes.map(s => `<label class="${s[0] === BXS.sz ? 'on' : ''}"><input type="radio" name="bxs" value="${s[0]}"${s[0] === BXS.sz ? ' checked' : ''}><span><b>${first || !/^[ab]$/.test(s[0]) ? s[1] : s[0] === 'a' ? 'מעט' : 'הרבה'}</b><small>${s[0] === 'kol' ? `${allKinds().length} חידות, כל אחת מסוג אחר` : s[2]}</small></span></label>`).join('')}</div>
      ${BXS.sz === 'own' ? `<div class="bxo"><b>כמה שאלות מכל סוג</b><div class="want">${Object.keys(BXS.want).map(k => `<label>${TYPES[k].ic} ${TYPES[k].name}<input type="number" min="0" max="${k === 'order' ? 1 : 15}" data-w="${k}" value="${BXS.want[k]}"></label>`).join('')}</div>
        ${puz() ? `<b>אילו חידות</b>${[1, 2, 3].map(l => `<div class="kbs"><i>${MV24.RAMOT[l]}:</i>${MV24.KINDS.filter(k => k.lv === l && !INQ.includes(k.id) && can(k)).map(k => `<label class="chk"><input type="checkbox" data-k="${k.id}"${kinds().includes(k.id) ? ' checked' : ''}> ${k.ic} ${k.name}</label>`).join('')}</div>`).join('')}` : ''}</div>` : ''}
      <div class="row"><button type="button" class="btn gold big" data-go>✓ ${first ? 'להכין ' + { daf: 'את הדף', mivchan: 'את המבחן', avoda: 'את הכרטיסיות', sheela: 'את הכרטיסים', chov: 'את החוברת' }[F] : 'להוסיף'}</button></div>`;
    function allKinds() { return my() ? MV24.KINDS.filter(k => can(k)).map(k => k.id) : ofLv(BXS.lv); }
    const again = () => { store.set(KX, BXS); bankBox(el, first, done); };
    el.onchange = e => {
      const t = e.target, d = t.dataset;
      if (d.bx) BXS.id = t.value; else if (t.name === 'bxs') BXS.sz = t.value;
      else if (d.w) { BXS.want[d.w] = Math.max(0, Math.min(+t.max, Math.round(+t.value) || 0)); t.value = BXS.want[d.w]; return store.set(KX, BXS); }
      else if (d.k) { BXS.kinds = [...el.querySelectorAll('[data-k]:checked')].map(i => i.dataset.k); return store.set(KX, BXS); }
      again();
    };
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.lv) { BXS.lv = +b.dataset.lv; return again(); }
      if (!('go' in b.dataset)) return;
      const m = my(), s = sizes.find(x => x[0] === BXS.sz), lv = m ? m.lvl || 2 : BXS.lv, B = m ? { t: m.t, p: [], z: m.z ? m.items.map(x => x.c || x.w) : [], items: m.items.filter(x => x.c).map(x => ({ w: x.w, c: x.c, m: x.m || '' })) } : S.bank(BXS.id, lv), glv = lv > 3 ? 2 : lv;
      const own = s[0] === 'own', want = own ? BXS.want : s[3], Kn = own ? (puz() ? kinds().filter(k => MV24.KINDS.some(x => x.id === k && can(x))) : []) : s[0] === 'kol' ? allKinds() : s[4] ? PZ[glv].filter(k => can({ id: k })).slice(0, s[4]) : [];
      let L = [], skip = [];
      if (s[0] === 'book') L = MVC.book(B, glv);
      else {
        if (want) L = own || s[3].short > 8 ? S.fromBank(B, want) : fill(B, want);
        if (Kn.length) {
          let P; if (m) P = MVX.fun(B, { lv: glv, kinds: Kn }); else { const x = MV24.build(BXS.id, { kinds: Kn, wl: lv > 3 ? 0 : lv }); P = x.list; skip = x.skip; }
          // פרק נפרד לכל חידה: בחוברת, או כשהכל חידות. בדף רגיל הן נכנסות ברצף
          L = L.concat(F === 'chov' || s[0] === 'kol' ? P : P.filter(q => q.k !== 'page'));
        }
      }
      if (!L.length) return K.toast(own ? 'בוחרים לפחות שאלה או חידה אחת' : 'לא נמצאו מספיק מילים בנושא הזה');
      store.set(KX, BXS); if (!D.t.trim()) D.t = B.t; if (first) { view = 'page'; if (paper()) setO({ fit: s[5] || 'auto', fa: s[5] ? 1 : 0 }); if (F === 'chov') setO({ cover: true }); }
      if (done) done(); addQ(L, `✓ מוכן. אפשר להדפיס, או לשנות כל דבר${skip.length ? '. לא היה מספיק תוכן ל: ' + skip.join(', ') : ''}`); $('stage').scrollTop = 0; ed.scrollTop = 0;
    };
  }
  K.hashavua().then(id => { if (!id || id === weekId) return; weekId = id; if (!store.get(KX, null)) BXS.id = id; if (!D.q.length) edit(); });
  function maagar() {
    const w = K.dialog('<h3>📚 להוסיף מהמאגר</h3><div class="bx"></div>'); w.el.classList.add('mid'); bankBox(w.el.querySelector('.bx'), false, w.close);
  }

  /* ---------- ➕ מה להוסיף? כל האפשרויות, מסודרות, בחלון אחד ---------- */
  function hosafa() {
    const one = (a, t) => `<button class="btn ghost" ${a}>${t}</button>`, sh = D.form === 'sheela', off = window.OTZAR_OFF;
    const w = K.dialog(`<h3>➕ מה להוסיף?</h3>
      <div class="hs"><b>📚 מוכן, בלי לכתוב</b><div>${one('data-a="maagar"', '📚 מהמאגר, לפי נושא')}${off ? '' : one('data-a="ai"', '✨ AI יכין מהחומר שלי')}${one('data-a="paste"', '📋 להדביק שאלות')}${one('data-a="old"', '♻️ ממה שכבר הכנתי')}</div></div>
      <div class="hs"><b>${ADD[0][0]}</b><div>${ADD[0][1].split(' ').map(k => one(`data-add="${k}"`, `${TYPES[k].ic} ${TYPES[k].name}`)).join('')}</div></div>
      ${sh ? '' : `<div class="hs"><b>🧩 חידה או משחק</b><div>${Object.keys(S.GAMES).map(k => one(`data-gm="${k}"`, `${MVX.ICON[k]} ${S.GAMES[k]}`)).join('')}${off ? '' : one('data-a="mavoch"', '🌀 מבוך מצויר')}${one('data-a="bdicha"', '😄 בדיחה')}${one('data-a="kef"', '🎉 כמה חידות עם בדיחות')}</div></div>`}
      ${ADD.slice(1).filter(g => !(sh && g[2])).map(g => `<details class="hs"><summary>${g[0]}</summary><div>${g[1].split(' ').filter(k => !(k === 'page' && D.form !== 'chov' && !paper())).map(k => one(`data-add="${k}"`, `${TYPES[k].ic} ${TYPES[k].name}`)).join('')}</div></details>`).join('')}
      <div class="row" style="margin-top:12px"><button class="btn ghost" data-no>סגירה</button></div>`);
    w.el.classList.add('mid');
    w.el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset; w.close();
      if (d.gm) return mischak(d.gm);
      if (d.add) { grow(); const n = S.make(d.add); D.q.push(n); save(); return show(n.id, /match|order|sort|table|rules|track|mess/.test(d.add) && d.add !== 'mess' ? '.qb textarea' : ''); }
      if (d.a) ({ maagar, ai, paste, old, mavoch, bdicha, kef })[d.a]();
    };
  }
  /* ---------- 🧩 משחק מיוצר המשחקים, בתוך הדף ---------- */
  const oneWord = w => { const n = S.strip(w).replace(/[^א-ת]/g, '').length; return n > 1 && n < 13 && w.trim().split(/\s+/).length < 3; };
  // מילים מתוך השאלות שכבר בדף: התשובה היא המילה, והשאלה היא ההסבר
  const pageWords = () => { const seen = {}; return D.q.flatMap(q => q.k === 'match' ? q.pairs : /^(choice|fill|short|mess)$/.test(q.k) ? [[q.a, q.q]] : []).map(p => [p[0].trim(), p[1].trim().replace(/^מי או מה\?\s*/, '')]).filter(p => oneWord(p[0]) && !seen[p[0]] && (seen[p[0]] = 1)); };
  // מאיפה המילים של החידה. here = המילים שבשאלות של הדף, math = גם תרגילי חשבון
  function sources(here, math, own) {
    const M0 = window.MAAGAR || { kvutzot: [], reshimot: {} }, mine = ((store.get('otzar_mischakim_v1', {}) || {}).lists || []).filter(x => x && (x.items || []).length > 3);
    return { mine, html: (here.length > 3 ? `<option value="here">מהשאלות שבדף הזה (${here.length} מילים)</option>` : '') + (own ? '<option value="">כותבים כאן לבד</option>' : '') + (math ? `<optgroup label="חשבון: האתר בונה את התרגילים">${Object.keys(MVX.KITOT).map(k => `<option value="cl:${k}">חשבון, כיתה ${MVX.KITOT[k]}</option>`).join('')}</optgroup>` : '')
      + (mine.length ? `<optgroup label="הרשימות שלי מיוצר המשחקים">${mine.map((x, i) => `<option value="my:${i}">${esc(x.t || 'רשימה')}</option>`).join('')}</optgroup>` : '') + M0.kvutzot.map(g => `<optgroup label="${esc(g.name)}">${g.ids.filter(i => M0.reshimot[i]).map(i => `<option value="${i}">${esc(M0.reshimot[i].t)}</option>`).join('')}</optgroup>`).join('') };
  }
  const fromSrc = (id, lv, src, here) => id === 'here' ? { t: '', L: here } : /^my:/.test(id) ? { t: src.mine[+id.slice(3)].t || '', L: src.mine[+id.slice(3)].items.map(x => [x.w, x.c || '']) } : (b => ({ t: b.t, L: b.items.map(x => [x.w, x.c]), p: b.p }))(S.bank(id, lv));
  const LVS = { 1: 'קל (א-ב)', 2: 'בינוני (ג-ה)', 3: 'קשה (ו-ח)' }, lvSel = v => `<select data-lv>${Object.keys(LVS).map(k => `<option value="${k}"${+k === v ? ' selected' : ''}>${LVS[k]}</option>`).join('')}</select>`;

  /* ---------- אילו סוגי חידות: ברירת מחדל לפי הכיתה, או מה שהמורה סימן בפעם הקודמת ---------- */
  const KK = 'otzar_mivchanim_chidot';
  const kindBox = lv => `<div class="kb"><b>אילו חידות להכניס</b> <span class="muted" data-kl></span><div class="kbs">${Object.keys(S.GAMES).map(k => `<label class="chk"><input type="checkbox" data-kk="${k}"> ${MVX.ICON[k]} ${S.GAMES[k]}</label>`).join('')}</div><button class="btn ghost sm" type="button" data-kd>↺ ברירת מחדל לכיתה</button></div>`;
  function kindSet(el, lv, def, only) {
    const sv = store.get(KK, {}) || {}, on = !def && Array.isArray(sv[lv]) && sv[lv].length ? sv[lv] : MVX.KINDS[lv], L = only ? on.filter(k => only.includes(k)).concat(only.filter(k => k === 'cheshbon')) : on;
    if (!el.querySelector('[data-kl]')) return; el.querySelector('[data-kl]').textContent = '(' + MVX.LV[lv] + ')';
    el.querySelectorAll('[data-kk]').forEach(i => { i.checked = L.includes(i.dataset.kk); i.closest('label').hidden = !!only && !only.includes(i.dataset.kk); });
  }
  function kinds(el, lv, math) {   // מה שסומן, לפי הסדר של ברירת המחדל (מהקל לקשה), ונשמר לפעם הבאה
    const L = [...el.querySelectorAll('[data-kk]:checked')].filter(i => !i.closest('label').hidden).map(i => i.dataset.kk), D0 = MVX.KINDS[lv], at = k => D0.includes(k) ? D0.indexOf(k) : 20;
    if (!math) store.set(KK, Object.assign({}, store.get(KK, {}), { [lv]: L })); return L.sort((a, b) => at(a) - at(b));
  }
  function kindWire(el, lv, only) { if (!el.querySelector('[data-kd]')) return; kindSet(el, lv(), false, only && only()); el.querySelector('[data-kd]').onclick = () => { const sv = store.get(KK, {}) || {}; delete sv[lv()]; store.set(KK, sv); kindSet(el, lv(), true, only && only()); }; }

  // 🎉 דף חווייתי: כמה חידות, כל אחת מסוג אחר, בלחיצה אחת
  function kef() {
    const here = pageWords(), src = sources(here, true), empty = !D.q.some(S.shown);
    const w = K.dialog(`<h3>🎉 כמה חידות עם בדיחות</h3><p class="hint">כל חידה מסוג אחר: מתחילים בקל, ובסוף אתגר קטן. הפתרונות נכנסים לדף התשובות. אחר כך אפשר לשנות הכל.</p>
      <div class="fd" style="margin-top:8px"><label>הנושא<select data-id>${src.html}</select></label><label>הכיתה${lvSel(2)}</label></div>
      <div class="kb" data-ops hidden><b>רק מה שכבר למדו:</b> ${Object.keys(MVX.OPS).map(k => `<label class="chk"><input type="checkbox" data-op1="${k}"> ${MVX.OPS[k]}</label>`).join('')}</div>${kindBox(2)}
      <div style="margin-top:8px"><label class="chk"><input type="checkbox" data-j checked> 😄 בדיחות שמתאימות לגיל, שיוצאות מתוך החידות</label><label class="chk"><input type="checkbox" data-m checked> אתגר קטן בסוף כל חידה</label><label class="chk"><input type="checkbox" data-pg${D.form === 'chov' ? ' checked' : ''}> כל חידה בעמוד צבעוני משלה (הופך את הדף לחוברת)</label></div>
      <div class="row" style="margin-top:12px"><button class="btn gold" data-ok>🎉 להכין</button><button class="btn ghost" data-no>ביטול</button></div>`);
    w.el.classList.add('mid'); const $q = s => w.el.querySelector(s), cl = () => +(/^cl:(\d)$/.exec($q('[data-id]').value) || [])[1] || 0, lv = () => +$q('[data-lv]').value, only = () => cl() ? MVX.MATH : null;
    const pick = () => { const c = cl(); $q('[data-lv]').disabled = !!c; if (c) { $q('[data-lv]').value = c < 3 ? 1 : c < 6 ? 2 : 3; w.el.querySelectorAll('[data-op1]').forEach(i => { i.checked = MVX.CLS[c].ops.includes(i.dataset.op1); }); } $q('[data-ops]').hidden = !c; kindSet(w.el, lv(), false, only()); };
    kindWire(w.el, lv, only); $q('[data-id]').onchange = pick; $q('[data-lv]').onchange = () => kindSet(w.el, lv(), false, only()); $q('[data-no]').onclick = w.close;
    if (here.length < 4) { const b = [...$q('[data-id]').options].find(x => !/^(cl|my):/.test(x.value)); if (b) $q('[data-id]').value = b.value; } pick();
    $q('[data-ok]').onclick = () => {
      const c = cl(), id = $q('[data-id]').value, Kn = kinds(w.el, lv(), c); if (!Kn.length) return K.toast('מסמנים לפחות סוג אחד של חידה');
      const x = c ? null : fromSrc(id, lv(), src, here), B = x && { items: x.L.map(p => ({ w: p[0], c: p[1] })), p: x.p }, L = MVX.fun(B, { lv: lv(), kinds: Kn, cl: c, op: [...w.el.querySelectorAll('[data-op1]:checked')].map(i => i.dataset.op1).join(''), joke: $q('[data-j]').checked, more: $q('[data-m]').checked });
      if (!L.length) return K.toast('ברשימה הזאת אין מספיק מילים עם הסבר לחידות שסימנתם'); const n = L.filter(q => q.k === 'game').length;
      if (!D.t.trim()) D.t = c ? 'חידות חשבון' : x.t ? 'חידות: ' + x.t : 'דף חידות'; if ($q('[data-pg]').checked) { D.form = 'chov'; view = 'page'; if (empty) D.o = Object.assign({}, D.o, { cover: false }); }
      w.close(); addQ(L, n < Kn.length ? `✓ נכנסו ${n} חידות. לסוגים האחרים אין מספיק מילים מתאימות בנושא` : `✓ נכנסו ${n} חידות. אפשר לשנות כל אחת`);
    };
  }

  // 😄 בדיחה: בוחרים אחת או כותבים, ובוחרים איך הסוף שלה מתגלה
  function bdicha() {
    const w = K.dialog(`<h3>😄 בדיחה בתוך הדף</h3><p class="hint">התלמיד רואה את תחילת הבדיחה, ואת הסוף הוא מגלה לבד כשהוא פותר.</p><div class="fd" style="margin-top:8px"><label>הכיתה${lvSel(2)}</label><label>איך הסוף מתגלה<select data-h><option value="code">כתב סתרים (לפי מספרי הגימטריא)</option><option value="tifzoret">תפזורת: האותיות שנשארות</option><option value="sod">מילה סודית: מתוך התשובות או התרגילים</option></select></label></div>
      <div class="pks" data-l></div><label class="f">תחילת הבדיחה<input type="text" data-jj maxlength="160"></label><label class="f">הסוף, שהתלמיד מגלה<input type="text" data-js maxlength="60"></label><p class="hint">אפשר לבחור מהרשימה, לשנות, או לכתוב בדיחה משלכם.</p>
      <div class="row" style="margin-top:10px"><button class="btn gold" data-ok>המשך</button><button class="btn ghost" data-no>ביטול</button></div>`);
    w.el.classList.add('mid'); const $q = s => w.el.querySelector(s), put = j => { $q('[data-jj]').value = j[0]; $q('[data-js]').value = j[1]; }, J = () => MVX.JOKES[+$q('[data-lv]').value];
    const list = () => { $q('[data-l]').innerHTML = J().map((j, i) => `<label class="pk"><input type="radio" name="jk" value="${i}"> ${esc(j[0])} <b>${esc(j[1])}</b></label>`).join(''); }; list();
    $q('[data-lv]').onchange = list; $q('[data-l]').onchange = e => put(J()[+e.target.value]); $q('[data-no]').onclick = w.close;
    $q('[data-ok]').onclick = () => {
      const j = $q('[data-jj]').value.trim(), s = $q('[data-js]').value.trim(), h = $q('[data-h]').value, lv = +$q('[data-lv]').value; if (!s) return K.toast('בוחרים בדיחה מהרשימה, או כותבים'); w.close();
      if (h !== 'code') return mischak(h, { j, s, lv }); addQ([S.make('code', j ? { q: j, a: s } : { a: s })], '✓ הבדיחה נוספה בסוף');
    };
  }

  // g = סוג שכבר נבחר, jk = { j, s, lv } בדיחה שכבר נבחרה
  function mischak(g0, jk) {
    const here = pageWords(), src = sources(here, true, true); jk = jk || null;
    const w = K.dialog(`<h3>🧩 חידה או משחק בתוך הדף</h3><p class="hint">נכנס לסוף הדף ומודפס יחד איתו. הפתרון נכנס לדף התשובות.</p>
      <div class="fd" style="margin-top:8px"><label>איזה סוג<select data-g>${Object.keys(S.GAMES).map(k => `<option value="${k}"${k === g0 ? ' selected' : ''}>${MVX.ICON[k]} ${S.GAMES[k]}</option>`).join('')}</select></label><label>רמה${lvSel(jk ? jk.lv : 2)}</label>
      <label class="w2">מאיפה התוכן<select data-id>${src.html}</select></label></div><p class="hint" data-w></p>
      <div data-words><textarea style="min-height:130px;margin:8px 0" placeholder="מילה = הסבר&#10;מילה = הסבר" aria-label="המילים"></textarea><p class="hint" data-hw></p></div>
      <div data-tfb></div><label class="chk" data-jl><input type="checkbox" data-j${jk ? ' checked' : ''}> 😄 ${jk ? 'הבדיחה שבחרתם תצא מהחידה' : 'שבסוף תצא בדיחה שמתאימה לכיתה'}</label>
      <div class="row" style="margin-top:10px"><button class="btn gold" data-ok>✓ להוסיף לדף</button><button class="btn ghost" data-no>ביטול</button></div>`);
    w.el.classList.add('mid'); const $q = s => w.el.querySelector(s), t = $q('textarea'), g = () => $q('[data-g]').value, lv = () => +$q('[data-lv]').value, cl = () => +(/^cl:(\d)$/.exec($q('[data-id]').value) || [])[1] || 0; let title = '';
    const WHAT = { tifzoret: 'מחפשים את המילים בטבלת אותיות. מילים באנגלית נותנות תפזורת שכולה באנגלית.', tashbetz: 'התשובות משתלבות זו בזו, ויוצאת מילת פתרון.', mess: 'האותיות של כל מילה מבולבלות.', mavoch: 'עוברים מהכניסה ליציאה רק דרך המשבצות הנכונות. יש דרך אחת בלבד.', sod: 'מאותיות ממוספרות שבתשובות יוצא משפט סודי.', nistar: 'כל תשובה נכונה מגלה צבע, ובסוף יוצא ציור. שם הצבע כתוב, וזה מתאים גם להדפסה בשחור לבן.', taaluma: 'כל רמז מוחק אפשרות אחת, עד שנשארת רק התשובה.', kavim: 'מותחים קו משאלה לתשובה. הקו עובר על אות, ומהאותיות יוצאת מילה.', cheshbon: 'תרגילים, סדרות, ריבוע קסם ופירמידה, לפי הכיתה.',
      chaser: 'חלק מהאותיות של כל מילה נמחקו, והתלמיד משלים אותן לפי הרמז.', gimatria: 'מחשבים את הגימטריה של כל מילה, ומוצאים את המספר שלה.', rashei: 'מכל מילה בפסוק נשארה רק האות הראשונה, והתלמיד כותב את הפסוק המלא.', nachash: 'הפסוק מתפתל בתוך טבלת אותיות, והתלמיד עוקב אחריו.' };
    // הנושא שכבר נבחר במסך הפתיחה. לחידות של פסוקים צריך נושא מהמאגר, ולא את המילים שבדף
    const topic = () => (window.MAAGAR.reshimot[BXS.id] ? BXS.id : weekId) || '';
    const psk = () => MVX.PSK.includes(g()); let was = psk();
    const look = () => {
      if (was !== psk()) { was = psk(); if (was && $q('[data-id]').value === 'here') $q('[data-id]').value = topic(); if (!cl()) pick(); }
      const k = g(), c = cl(), m = MVX.MATH.includes(k), sel = $q('[data-id]'); if (k === 'cheshbon' && !c) { sel.value = 'cl:' + [2, 4, 7][lv() - 1]; } else if (!m && c) { sel.value = here.length > 3 ? 'here' : ''; pick(); }
      $q('[data-w]').textContent = WHAT[k]; $q('[data-words]').hidden = !!cl(); $q('[data-jl]').hidden = !/^(tifzoret|sod)$/.test(k); $q('[data-lv]').closest('label').hidden = k === 'mess';
      $q('[data-hw]').textContent = k === 'taaluma' ? 'בכל שורה: אפשרות = רמז שמוחק אותה.' : psk() ? 'בכל שורה: פסוק = מראה מקום. המראה מקום לא חובה.' : /^(tifzoret|mess|chaser|gimatria)$/.test(k) ? 'מילה בכל שורה. ההסבר לא חובה.' : 'בכל שורה: מילה = הסבר.';
      if (k !== 'tifzoret') $q('[data-tfb]').innerHTML = ''; else if (!$q('.tfx')) tf();
    };
    const tf = () => { $q('[data-tfb]').innerHTML = `<details class="dz"${$q('[data-tfb] details[open]') ? ' open' : ''}><summary>⚙️ בדיוק כמו שאני רוצה: משבצות, מילים וכיוונים</summary>${M.G.tifzoret.form({}, lv())}</details>`; $q('.tfx').oninput = () => M.G.tifzoret.read(w.el, lv()); };
    const pick = () => { const id = $q('[data-id]').value; if (!id) { t.value = ''; title = ''; return t.focus(); } if (cl()) return; const x = fromSrc(id, lv(), src, here); title = x.t; t.value = (psk() ? x.p || [] : x.L).map(p => p[1] ? p.join(' = ').replace(/\n/g, ' ') : p[0]).join('\n'); };
    if (g0 === 'cheshbon') $q('[data-id]').value = 'cl:4'; else if (here.length < 4 || MVX.PSK.includes(g0)) $q('[data-id]').value = jk ? '' : topic();
    $q('[data-g]').onchange = look; $q('[data-id]').onchange = () => { pick(); look(); }; $q('[data-lv]').onchange = () => { const id = $q('[data-id]').value; if (id && !/^(here|my:|cl:)/.test(id)) pick(); if (g() === 'tifzoret') tf(); }; pick(); look();
    $q('[data-no]').onclick = w.close;
    $q('[data-ok]').onclick = () => {
      const k = g(), c = cl(), P = c ? [] : t.value.split('\n').map(l => { const m = /^\s*(.+?)\s*[=\t]\s*(.+?)\s*$/.exec(l); return m ? [m[1], m[2]] : [l.trim(), '']; }).filter(p => p[0]), cf = k === 'tifzoret' ? M.G.tifzoret.read(w.el, lv()) : {};
      const o = Object.assign({ g: k, q: c ? '' : title, pairs: K.shuffle(P).slice(0, k === 'mess' ? 8 : k === 'chaser' ? 10 : MVX.PSK.includes(k) ? 12 : Math.max(cf.mx || 0, k === 'mavoch' ? 24 : 16)), lv: lv(), sd: 1 + Math.floor(K.rnd() * 99999), cl: c }, cf), j = jk ? [jk.j, jk.s] : MVX.joke(lv()); if (/^(tifzoret|sod)$/.test(k) && $q('[data-j]').checked) { o.j = j[0]; o.s = j[1]; }
      const n = S.make('game', o), bad = S.lack(n); if (bad) return K.toast(bad);
      w.close(); addQ([n], '✓ נוסף בסוף. אפשר לשנות כאן כל פרט'); opened = n.id; edit(); const e = ed.querySelector(`.qc[data-id="${n.id}"]`); if (e) e.scrollIntoView({ block: 'nearest' });
    };
  }
  function mavoch() {
    const w = K.dialog(`<h3>🌀 מבוך מצויר</h3><p>יוצר המבוכים נפתח בלשונית חדשה. בוחרים בו מבוך לפי הפרשה, או בונים אחד משלכם, ולוחצים שם על <b>"📄 לדף עבודה"</b>. המבוך יתווסף לדף הזה.</p>
      <div class="row" style="margin-top:12px"><button class="btn gold" data-ok>לפתוח את יוצר המבוכים</button><button class="btn ghost" data-no>ביטול</button></div>`);
    w.el.querySelector('[data-no]').onclick = w.close; w.el.querySelector('[data-ok]').onclick = () => { w.close(); if (!window.open('/kelim/mavoch/', '_blank')) window.top.location.href = '/kelim/mavoch/'; };
  }
  // יוצר המשחקים שלח לכאן רשימה, או יוצר המבוכים שלח מבוך (הכפתור "📄 לדף עבודה")
  function fromMaker() {
    let x = null; try { x = JSON.parse(localStorage.getItem('otzar_mivchanim_add')); localStorage.removeItem('otzar_mivchanim_add'); } catch (e) { return; }
    const mz = x && x.g === 'maze' && x.maze && x.maze.z; if (!x || !(mz || Array.isArray(x.items)) || Date.now() - x.at > 600000) return;
    const P = (mz ? [] : x.items).filter(Array.isArray).map(p => [String(p[0] || ''), String(p[1] || '')]).filter(p => p[0]), t = String(x.t || ''), B = { t, z: (Array.isArray(x.ev) ? x.ev : []).map(String), items: P.filter(p => p[1]).map(p => ({ w: p[0], c: p[1], m: '' })) }, n = x.all ? B.items.length : Math.min(8, B.items.length);
    const L = mz ? [S.clean(MVZ.block(x.maze))] : /^(tifzoret|tashbetz|bingo)$/.test(x.g) ? [S.clean({ k: 'game', g: x.g === 'bingo' ? 'mess' : x.g, q: t, pairs: P.slice(0, x.g === 'bingo' ? 8 : 40), lv: x.lv || 2, sd: x.sd || 1, n: +(x.cfg || {}).n || 0, dr: String((x.cfg || {}).dr || ''), mx: +(x.cfg || {}).mx || 0 })] : S.fromBank(B, x.g === 'zikaron' ? { match: 2 } : x.g === 'nachon' ? { tf: n } : x.g === 'tziur-zman' ? { order: 1 } : { short: n });
    if (!L.length) return K.toast('אין ברשימה הזאת מספיק הסברים לדף עבודה');
    const put = neu => { if (neu) { D = fresh('daf'); D.t = t; } w.close(); addQ(L, '✓ נוסף לדף'); }, has = D.q.some(S.shown) && !(mz && D.form === 'sheela'), w = K.dialog(`<h3>📄 ${mz ? 'מיוצר המבוכים' : 'מיוצר המשחקים'} לדף עבודה</h3><p>"${esc(t)}" מוכן להוספה. לאן?</p><div class="sd">${has ? `<button class="btn gold" data-x="here">לסוף הדף הפתוח: ${esc(name())}</button>` : ''}<button class="btn${has ? '' : ' gold'}" data-x="new">לדף עבודה חדש</button><button class="btn ghost" data-x="no">ביטול</button></div>`);
    w.el.onclick = e => { const b = e.target.closest('[data-x]'); if (!b) return; if (b.dataset.x === 'no') return w.close(); put(b.dataset.x === 'new'); };
  }

  /* ---------- 🖼️ תמונות ---------- */
  async function setIm(q, blob) {
    if (!blob) return; const id = D.id;
    try { const k = await I.put(blob); if (D.id !== id) return; q.im = k; if (q.id !== 'cov' && !D.q.includes(q)) { const x = D.q.find(y => y.id === q.id); if (x) x.im = k; } save(); all(); K.toast('✓ התמונה נכנסה'); }
    catch (e) { K.toast(/^[\u0590-\u05ff]/.test(e.message) ? e.message : 'לא הצלחתי לשמור את התמונה בדפדפן הזה'); }
  }
  function imFile(q) { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => setIm(q, i.files[0]); i.click(); }
  async function imPaste(q) {
    try { for (const it of await navigator.clipboard.read()) { const t = it.types.find(x => /^image\//.test(x)); if (t) return setIm(q, await it.getType(t)); } K.toast('אין תמונה בהעתקה. לוחצים על התמונה בכפתור הימני, "העתקת תמונה", ואז שוב כאן.'); }
    catch (e) { K.toast('הדפדפן לא נתן לקרוא את ההעתקה. אפשר ללחוץ Ctrl ו־V יחד, כשהתמונה פתוחה בעריכה.'); }
  }
  document.addEventListener('paste', e => {
    const f = [...(e.clipboardData ? e.clipboardData.files : [])].find(x => /^image\//.test(x.type)); if (!f) return;
    const c = e.target.closest && e.target.closest('.qc'), open1 = imWin && imWin.el.isConnected, q = open1 ? imTo : (c && c.dataset.id === 'cov' ? cov() : D.q.find(x => x.id === opened)); if (!q || !/img|color/.test(q.k)) return;
    e.preventDefault(); if (open1) imWin.close(); setIm(q, f);
  });
  let imTo = null, imWin = null;
  function imAi(q) {
    const w = imWin = K.dialog(`<h3>✨ תמונה מ-AI</h3><label class="f"><b>מה רואים בתמונה</b><textarea data-t style="min-height:64px" placeholder="למשל: שני ילדים לומדים יחד בחדר בהיר עם ארון ספרים">${esc(q.pr)}</textarea></label>
      <div class="row" style="margin:8px 0"><label>סגנון: <select data-st>${Object.keys(MVT.STYLES).map(k => `<option value="${k}"${k === q.st ? ' selected' : ''}>${MVT.STYLES[k]}</option>`).join('')}</select></label></div>
      <div class="sd"><div data-site hidden><b>ליצור כאן, בתוך האתר</b><p data-msg>התמונה נכנסת לבד לדף. כל תמונה משתמשת ביצירה אחת מהמכסה היומית.</p><button class="btn gold" data-x="make">✨ ליצור עכשיו</button></div>
      <div><b>דרך ג'ימני, צ'אט GPT או כל AI שמצייר</b><p>1. מעתיקים את ההנחיה.<br>2. מדביקים אותה בצ'אט של הבינה המלאכותית.<br>3. מעתיקים או שומרים את התמונה שיצאה, ומכניסים אותה כאן.</p><div class="row"><button class="btn" data-x="copy">📋 העתקת ההנחיה</button><button class="btn ghost" data-x="paste">📋 הדבקת התמונה</button><button class="btn ghost" data-x="file">📂 תמונה מהמחשב</button></div></div></div>
      <p class="hint" style="margin-top:8px">⚠️ לפני שמדפיסים, מסתכלים היטב על התמונה: AI טועה לפעמים בפרטים, ולא תמיד שומר על כל הכללים שבהנחיה.</p><div class="row" style="margin-top:8px"><button class="btn ghost" data-x="no">סגירה</button></div>`);
    w.el.classList.add('mid'); imTo = q; const $q = s => w.el.querySelector(s), end = w.close, keep = () => { q.pr = $q('[data-t]').value; q.st = $q('[data-st]').value; save(); };
    $q('[data-t]').oninput = keep; $q('[data-st]').onchange = keep;
    if (!window.OTZAR_OFF) (async () => { try { if (!window.Ai) await script('/assets/js/ai.js'); if (await Ai.canImage()) $q('[data-site]').hidden = false; } catch (e) { /* נשאר עם ההעתקה */ } })();
    w.el.addEventListener('click', async e => {
      const b = e.target.closest('[data-x]'); if (!b) return; const a = b.dataset.x; keep();
      if (a === 'no') { end(); return all(); }
      if (a === 'file') { end(); return imFile(q); }
      if (a === 'paste') { end(); return imPaste(q); }
      if (!q.pr.trim()) return K.toast('קודם כותבים מה רואים בתמונה');
      if (a === 'copy') { const t = MVT.prompt(q.pr, q.st); try { await navigator.clipboard.writeText(t); } catch (er) { const x = document.createElement('textarea'); x.value = t; w.el.appendChild(x); x.select(); document.execCommand('copy'); x.remove(); } return K.toast('✓ ההנחיה הועתקה. מדביקים אותה בצ\'אט של ה-AI'); }
      b.disabled = true; const m = $q('[data-msg]'); m.textContent = 'ה-AI מצייר... זה לוקח עד חצי דקה.';
      try { const u = await Ai.image(q.pr, q.st); end(); await setIm(q, I.fromData(u)); } catch (er) { b.disabled = false; m.textContent = '⚠️ ' + (er.message || er); }
    });
  }

  const FMT = `1. שאלה עם תשובות לבחירה?
א. תשובה
ב. התשובה הנכונה *
ג. תשובה

שאלה קצרה? = התשובה

נכון או לא נכון: כאן כותבים משפט = נכון

השלמה: כאן כותבים ___ עם קו = משפט

התאמה:
מילה = פירוש
מילה = פירוש

סדר:
מה שהיה ראשון
מה שהיה אחריו

שאלה פתוחה: כאן כותבים שאלה

ועוד סוגים, לדף עבודה ולחוברת:

` + MVC.DOC;
  function paste() {
    const w = K.dialog(`<h3>📋 הדבקת שאלות</h3><p class="hint">מדביקים מבחן ישן מוורד, או כל רשימת שאלות. האתר מזהה לבד את סוג השאלה.</p>
      <textarea style="min-height:210px;margin:8px 0" placeholder="1. שאלה?&#10;א. תשובה&#10;ב. התשובה הנכונה *"></textarea><p class="hint" data-info></p>
      <details class="dz"><summary>איך כותבים כל סוג</summary><div class="fmt">${esc(FMT)}</div></details>
      <div class="row"><button class="btn gold" data-ok>✓ להוסיף</button><button class="btn ghost" data-no>ביטול</button></div>`);
    w.el.classList.add('mid'); const t = w.el.querySelector('textarea'); setTimeout(() => t.focus(), 30);
    const tell = () => { const L = S.parse(t.value).list, n = {}; L.forEach(q => { n[q.k] = (n[q.k] || 0) + 1; }); const miss = L.filter(S.lack).length; w.el.querySelector('[data-info]').innerHTML = !t.value.trim() ? '' : L.length ? '<b>זיהיתי:</b> ' + Object.keys(n).map(k => `${TYPES[k].ic} ${TYPES[k].name}: ${n[k]}`).join(' · ') + (miss ? `<br>ל־${miss} מהן חסר משהו, ואפשר להשלים אחרי ההוספה.` : '') : 'עוד לא זיהיתי שאלות.'; };
    t.oninput = tell; w.el.querySelector('[data-no]').onclick = w.close;
    w.el.querySelector('[data-ok]').onclick = () => { const r = S.parse(t.value); if (!r.list.length) return K.toast('לא מצאתי שאלות'); if (!D.t.trim() && r.title) D.t = r.title; w.close(); addQ(r.list); };
  }
  function old() {
    const L = docs().filter(x => x.id !== D.id && x.q.some(S.shown)); if (!L.length) return K.toast('עוד אין דפים קודמים. כל מה שתכינו יופיע כאן.');
    const w = K.dialog(`<h3>♻️ שאלות ממה שכבר הכנתי</h3><select data-d aria-label="מאיפה">${L.map((x, i) => `<option value="${i}">${esc(x.t.trim() || 'בלי כותרת')} (${x.q.length})</option>`).join('')}</select><div class="pks"></div>
      <div class="row"><button class="btn gold" data-ok>✓ להוסיף</button><button class="btn ghost" data-all>לסמן הכל</button><button class="btn ghost" data-no>ביטול</button></div>`);
    w.el.classList.add('mid'); const $q = s => w.el.querySelector(s), Q = () => L[+$q('[data-d]').value].q.filter(S.shown), list = () => { $q('.pks').innerHTML = Q().map((q, i) => `<label class="pk"><input type="checkbox" value="${i}"> ${TYPES[q.k].ic} ${esc(brief(q))}</label>`).join(''); };
    list(); $q('[data-d]').onchange = list; $q('[data-no]').onclick = w.close; $q('[data-all]').onclick = () => w.el.querySelectorAll('.pk input').forEach(i => { i.checked = true; });
    $q('[data-ok]').onclick = () => { const A = Q(), P = [...w.el.querySelectorAll('.pk input:checked')].map(i => { const q = JSON.parse(JSON.stringify(A[+i.value])); q.id = S.uid(); delete q.p; return q; }); if (!P.length) return K.toast('מסמנים לפחות שאלה אחת'); w.close(); addQ(P); };
  }
  const script = src => new Promise((ok, bad) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = bad; document.head.appendChild(s); });
  async function ai() {
    if (!window.Ai) { try { await script('/assets/js/ai.js'); } catch (e) { return K.toast('ה-AI לא נטען. בדקו את החיבור לאינטרנט.'); } }
    if (D.form === 'chov') return Ai.open({
      id: 'mivchanim', title: 'חוברת עבודה שלמה', ask: 'מה החומר? ה-AI יבנה את החוברת רק ממה שכתוב כאן', example: 'כותבים או מדביקים את כל החומר, איזו כיתה, ומה עוד לא למדתם ואסור שיופיע. ככל שהחומר מפורט יותר, החוברת טובה יותר',
      note: 'התמונות לא נוצרות יחד עם החוברת. ה-AI כותב מה לצייר בכל פרק, ואחר כך לוחצים על כל תמונה ומכינים אותה.',
      choices: [['', 'בלי ניקוד'], ['niq', 'עם ניקוד (כדאי לבדוק היטב, AI טועה בניקוד)']],
      pasteTip: 'ואת התשובה מדביקים כאן, בכפתור "הדבקת שאלות"', tips: ['חוברת של 10 עמודים, לכיתה א', 'יותר יצירה, ציור וצביעה', 'יותר שאלות ותרגילים, פחות הסברים', 'להוסיף טבלת מעשים טובים וחתימת הורים', 'סוגי החידות שאני רוצה: תפזורת, מבוך, תעלומה', 'סיפור קצר ומצחיק בפתיחת כל פרק', 'עוד לא למדנו: '],
      prompt: (m, c) => MVC.prompt(m, c === 'niq'),
      apply: t => { const r = S.parse(t); if (r.list.length < 3) return 'לא מצאתי חוברת בתשובה של ה-AI.'; if (!D.t.trim() && r.title) D.t = r.title; addQ(r.list, '✓ החוברת נכנסה. עברו על הכל ותקנו לפני שמדפיסים.'); return true; }
    });
    Ai.open({
      id: 'mivchanim', title: FORMS[D.form].name, ask: 'מה החומר? ה-AI ישאל רק על מה שכתוב כאן', example: 'כותבים או מדביקים את החומר שלמדתם, איזו כיתה, ומה עוד לא למדתם ואסור שיופיע',
      pasteTip: 'ואת התשובה מדביקים כאן, בכפתור "הדבקת שאלות"', tips: ['10 שאלות: 5 לבחירה, 3 נכון או לא נכון, 2 פתוחות', 'שאלות קלות, לכיתה א-ב', 'להוסיף טבלת מיון ותרגיל התאמה', 'להוסיף חידות: מבוך, מילה סודית ותעלומה', 'להוסיף תפזורת בסוף, עם בדיחה באותיות שנשארות', 'עוד לא למדנו: ', 'שאלות שדורשות להבין, ולא רק לזכור'],
      prompt: m => `אני מורה בתלמוד תורה, ומכין לתלמידים ${{ mivchan: 'מבחן', daf: 'דף עבודה', avoda: 'כרטיסיות עבודה', sheela: 'כרטיסי שאלה ותשובה' }[D.form]}.
החומר שלמדנו:
${m || '(כאן כותבים את החומר ואת הכיתה)'}

הכן מהחומר הזה שאלות (10, אלא אם ביקשתי מספר אחר), מכמה סוגים, בפורמט הזה בדיוק:

ש: שאלה עם תשובות לבחירה
✓: התשובה הנכונה
✗: תשובה לא נכונה
✗: תשובה לא נכונה
✗: תשובה לא נכונה

נכון או לא נכון: משפט = נכון

השלמה: משפט עם ___ במקום המילה החסרה = המילה החסרה

ש: שאלה קצרה
תשובה: התשובה

התאמה: התאימו בין שני הטורים
מילה = פירוש
מילה = פירוש

סדר: סדרו לפי הסדר הנכון
השורה הראשונה
השורה השנייה
השורה השלישית

שאלה פתוחה: השאלה
תשובה: מה מצפים שהתלמיד יכתוב

${MVC.MORE}
${/daf|avoda/.test(D.form) ? 'ואם ביקשתי חידות, או שזה מתאים לחומר, אפשר להוסיף בסוף אחת או שתיים מאלה (אחרי כל חידה שורה ריקה):\n\n' + MVC.CHIDOT : ''}
כללים:
- השאלות והתשובות רק לפי מה שכתוב בחומר שלמעלה. אסור להוסיף פרטים, פירושים או מקורות שלא כתובים בו. אם החומר קצר, כתוב פחות שאלות.
- בכל שאלה לבחירה יש בדיוק תשובה נכונה אחת, והתשובות האחרות לא נכונות בוודאות.
${/daf|avoda/.test(D.form) ? MVC.RULES : MVC.RULES.split('\n').filter(l => /קרובות|לא למדנו/.test(l)).join('\n')}
- בתרגיל סידור כתוב את השורות בסדר הנכון. השתמש בו רק אם יש בחומר סדר ברור. השתמש ב"מי אמר" רק אם יש בחומר דברים שמישהו אמר.
- לשון קצרה וברורה שמתאימה לגיל, נקייה ומכובדת.
- שורה ריקה בין שאלה לשאלה, בלי מספור, בלי כותרות ובלי שום טקסט נוסף.`,
      apply: t => { const r = S.parse(t); if (!r.list.length) return 'לא מצאתי שאלות בתשובה של ה-AI.'; if (!D.t.trim() && r.title) D.t = r.title; addQ(r.list, '✓ השאלות נכנסו. עברו עליהן ותקנו לפני שמדפיסים.'); return true; }
    });
  }

  /* ===================================================================
     הדפסה, משימה, קבצים
     =================================================================== */
  const guardAi = () => !(window.Ai && !Ai.guard('mivchanim'));
  function ready() { clearTimeout(timer); draw(); if (!D.q.some(S.shown)) { K.toast('קודם מוסיפים שאלות'); return false; } if (D.q.some(q => q.k === 'maze') && !MVZ.known()) { K.toast('המבוך עוד נטען. מנסים שוב בעוד רגע.'); return false; } return guardAi(); }
  function printPages(html, land) {
    const box = $('mv-print'); box.innerHTML = html.join(''); document.body.classList.add('mv-p');
    const pg = document.createElement('style'); pg.textContent = `@page{size:A4 ${land ? 'landscape' : 'portrait'};margin:0}`; document.head.appendChild(pg);
    const done = () => { window.removeEventListener('afterprint', done); document.body.classList.remove('mv-p'); pg.remove(); box.innerHTML = ''; };
    window.addEventListener('afterprint', done); setTimeout(() => window.print(), 80);
  }
  // חוברת מקופלת: שני עמודים על כל צד של דף, בסדר שמתאים לקיפול באמצע. השדרה מימין, כמו בספר עברי
  function booklet(P) {
    const L = P.slice(), out = []; while (L.length % 4) L.splice(L.length > 2 ? L.length - 1 : L.length, 0, '');   // עמודים ריקים נכנסים לפני העמוד האחרון, כדי שהוא יישאר בגב החוברת
    const half = h => `<div class="hf">${h}</div>`;
    for (let i = 0, n = L.length; i < n / 2; i += 2) out.push(`<div class="fl">${half(L[n - 1 - i])}${half(L[i])}</div>`, `<div class="fl">${half(L[i + 1])}${half(L[n - 2 - i])}</div>`);
    return out;
  }
  $('print1').onclick = () => {
    if (!ready()) return; if (D.form === 'sheela') return printPages(render().html);
    if (D.form === 'chov') {
      const w = K.dialog(`<h3>🖨️ הדפסת החוברת</h3><div class="sd"><button class="btn gold" data-p="page">📄 דפים רגילים (עמוד בכל דף)</button><div><button class="btn" data-p="fold">📖 חוברת מתקפלת</button><p style="margin-bottom:0">שני עמודים בכל צד. בחלון ההדפסה בוחרים "דו־צדדי", והיפוך לפי <b>הצד הקצר</b>. אחר כך מקפלים את כל הדפים יחד באמצע ומשדכים.</p></div><button class="btn" data-p="ans">🔑 תשובות למורה</button></div><p class="hint" style="margin-top:10px">כדי לשמור קובץ PDF, בוחרים בחלון ההדפסה "שמירה כ-PDF" במקום מדפסת.</p>`);
      w.el.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; w.close(); const p = b.dataset.p, h = render(p === 'ans', true).html; if (!h.length) return K.toast('אין בחוברת הזאת תשובות'); if (p === 'fold') printPages(booklet(h), true); else printPages(h); }; return;
    }
    const w = K.dialog(`<h3>🖨️ מה להדפיס?</h3><div class="sd"><button class="btn gold" data-p="page">${D.form === 'avoda' ? '🗂️ הכרטיסיות' : '📄 הדף לתלמיד' + (O().vers > 1 ? ' (כל הנוסחים)' : '')}</button><button class="btn" data-p="ans">🔑 תשובות למורה</button><button class="btn" data-p="both">שניהם יחד</button></div><p class="hint" style="margin-top:10px">כדי לשמור קובץ PDF, בוחרים בחלון ההדפסה "שמירה כ-PDF" במקום מדפסת.</p>`);
    w.el.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; w.close(); const p = b.dataset.p; printPages([].concat(p !== 'ans' ? render(false, true).html : [], p !== 'page' ? render(true, true).html : [])); };
  };
  $('play1').onclick = () => { if (!ready()) return; practice(name(), S.cards(D.q), () => {}); };

  // בונה המשימות באזור התלמיד: השאלות עוברות דרך הדפדפן (ezor-more.js, ez_import_task), ושם בוחרים כיתה ושולחים
  $('task1').onclick = () => {
    if (!ready()) return; if (window.OTZAR_OFF) return K.toast('שליחה לתלמידים עובדת רק מתוך האתר');
    const L = S.toTask(D.q), texts = D.q.some(q => q.k !== 'page' && (!S.real(q) || /table|code/.test(q.k)) && S.shown(q)); if (!L.length) return K.toast('אין עדיין שאלות שלמות');
    const w = K.dialog(`<h3>📤 משימה לתלמידים</h3><p>${L.length === 1 ? 'שאלה אחת עוברת' : L.length + ' שאלות עוברות'} לבונה המשימות שבכניסת המורה. שם בוחרים כיתה ולוחצים "שמירה ושליחה לתלמידים". התלמיד עונה במחשב, והתשובות נבדקות לבד. שאלות פתוחות מחכות לבדיקה שלכם.</p>
      ${texts ? '<p class="hint">⚠️ רק השאלות עוברות. קטע לקריאה, הסברים, תמונות, טבלה, כתב סתרים ומשחקים לא עוברים. תפזורת ותשבץ אפשר לשלוח כמשימה מיוצר המשחקים.</p>' : ''}<div class="row" style="margin-top:12px"><button class="btn gold" data-ok>המשך לבונה המשימות</button><button class="btn ghost" data-no>ביטול</button></div>`);
    w.el.querySelector('[data-no]').onclick = w.close;
    w.el.querySelector('[data-ok]').onclick = () => {
      try { localStorage.setItem('ez_import_task', JSON.stringify({ title: name().slice(0, 80), takzir: O().intro.trim(), nose: '', kli: [], shealot: L })); } catch (e) { return K.toast('אין מקום בדפדפן'); }
      w.close(); const u = '/talmid/more/?import=1'; if (!window.open(u, '_blank')) window.top.location.href = u;
    };
  };

  const dl = (blob, n) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = n; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); };
  const safe = s => s.replace(/"/g, '״').replace(/[\\/:*?<>|]/g, ' ').replace(/\s+/g, ' ').trim();
  // כל הדף כשורות לוורד
  function wordLines(v, ans) {
    const o = O(), P = D.form === 'mivchan' && o.pts ? S.points(D.q, o.total).P : null, W = [], cl = t => String(t).replace(/\*([^*\n]+)\*/g, '$1'), line = '_'.repeat(68), L = k => { for (let i = 0; i < k; i++) W.push(['p', line]); }, all = t => t.split('\n').forEach(l => W.push(['p', cl(l)])); let n = 0;
    S.arrange(D.q, D.form === 'chov' ? 'runs' : o.group, v, o.heads).forEach(g => {
      if (g.h) W.push(['h', g.h]);
      g.list.forEach(q => {
        if (!S.real(q)) {
          if (q.k === 'maze') return W.push(['p', ans ? `מבוך: ${q.q}. ${MVZ.answer(q)}` : `(מבוך: ${q.q}. מופיע רק בהדפסה מהאתר)`]);
          if (ans) { if (q.k === 'game') W.push(['p', S.GAMES[q.g] + ': ' + (MVX.answer(q, v) || (MVX.state[q.g] ? 'הפתרון בדף התשובות שבאתר' : q.pairs.map(p => p[0]).join(', '))) + (q.g === 'tifzoret' && q.s.trim() ? '. המשפט הסודי: ' + q.s : '')]); return; }
          if (q.k === 'say') { q.x.split('\n').filter(Boolean).forEach(l => W.push(['p', '✗ ' + l])); q.a.split('\n').filter(Boolean).forEach(l => W.push(['p', '✓ ' + l])); return; }
          if (q.k === 'game') { if (q.g !== 'mess') return W.push(['p', `(${S.GAMES[q.g]}: מופיע רק בהדפסה מהאתר)`]); W.push(['h', S.GAMES.mess]); return q.pairs.forEach((p, i) => W.push(['p', `${i + 1}. ${S.messy({ id: q.id + i, a: p[0] }, v).list.join(' ')}   ____________`])); }
          if (/img|color/.test(q.k)) return; if (q.q.trim()) W.push([q.k === 'line' ? 'p' : 'h', cl(q.q)]);
          if (/text|box|copy/.test(q.k)) all(q.a); if (/rules|track/.test(q.k)) q.items.forEach((x, i) => W.push(['p', `${i + 1}. ${cl(x)}`])); if (/copy|line/.test(q.k)) L(q.n); if (q.k === 'sign') W.push(['p', 'חתימת הורים: ______________   תאריך: __________']); return;
        }
        n++; const p = P ? ` (${P[q.id]} נק')` : ''; if (ans) return W.push(['p', `${n}. ${S.answer(q, v) || '—'}${p}`]);
        W.push(['p', `${n}. ${q.q.replace(/_{2,}/g, '____________')}${q.k === 'tf' ? '   נכון / לא נכון' : q.k === 'fill' && !S.GAP.test(q.q) ? ' ____________' : ''}${p}`]);
        if (q.k === 'choice') S.options(q, v).forEach((x, i) => W.push(['p', `     ${S.LET[i]}. ${x}`]));
        if (q.k === 'match') { const L = S.lefts(q, v); q.pairs.forEach((x, i) => W.push(['p', `     ${i + 1}. ${x[0]}  ( ___ )`])); L.forEach((x, i) => W.push(['p', `     ${S.letter(i)}. ${x}`])); }
        if (q.k === 'order') S.mixed(q, v).forEach(x => W.push(['p', `     ( ___ )  ${x}`]));
        if (q.k === 'odd') W.push(['p', '     ' + S.options(q, v).join('   |   ')]);
        if (q.k === 'sort') q.pairs.forEach(x => W.push(['p', `     ${x[0]}   ( ${S.cols(q).join(' / ')} )`]));
        if (q.k === 'who') W.push(['p', `     מי אמר? ______________${q.to.trim() ? '   למי? ______________' : ''}`]);
        if (q.k === 'mess') W.push(['p', `     ${S.messy(q, v).list.join(' / ')}`], ['p', line]);
        if (q.k === 'code') W.push(['p', '     ' + S.cipher(q.a).map(w => w.join(' ')).join('  |  ')], ['p', '     ' + S.cipherKey(q.a).map(x => x[1] + '=' + x[0]).join('  ')], ['p', line]);
        if (q.k === 'table') S.grid(q).forEach(r => W.push(['p', '     ' + r.map(c => c.h || !c.t ? '__________' : c.t).join('  |  ')]));
        if (q.k === 'fix') W.push(['p', line]);
        if (/short|open/.test(q.k)) for (let i = 0; i < (q.n || 1); i++) W.push(['p', '_'.repeat(68)]);
      });
    });
    return W;
  }
  const wordDoc = (v, ans) => { const o = O(), N = nus(v); return DKWord.make([['t', (ans ? 'תשובות: ' : '') + name() + (N ? ' · ' + N : '')], ['s', [o.school, o.morah].filter(Boolean).join(' · ')]].concat(ans ? [] : [['p', `שם: ____________________   כיתה: ${o.kita || '________'}   תאריך: ${o.date || '____________'}${D.form === 'mivchan' && o.grade ? '   ציון: ______' : ''}`], ['p', o.intro]], wordLines(v, ans), ans ? [] : [['s', o.end]])); };

  $('more1').onclick = async () => {
    const TK = 'mivchan'; let tpl = await DKWord.saved(TK).catch(() => null);
    const w = K.dialog(`<h3>⋯ וורד, קובץ וקישור</h3><div class="sd">
      <div><b>📝 וורד</b><p>כל השאלות בקובץ וורד רגיל, להמשך עיצוב.${paper() && O().vers > 1 ? ' קובץ לכל נוסח.' : ''}</p><div class="row"><button class="btn" data-x="word">הורדת הדף</button><button class="btn ghost" data-x="wordans">הורדת התשובות</button></div></div>
      <div><b>📄 לתבנית שלי</b><p>יש לכם דף מבחן מעוצב בוורד, עם סמל בית הספר? כותבים בו <b>{שאלות}</b> במקום השאלות, ואפשר גם {כותרת}, {כיתה}, {תאריך}, {תשובות}. האתר ממלא אותו.</p><div class="row"><button class="btn gold" data-x="fill">✨ למלא ולהוריד</button><button class="btn ghost" data-x="pick">📂 בחירת התבנית</button></div><p data-st style="margin-bottom:0"></p></div>
      <div><b>🔗 קישור לתרגול</b><p>התלמיד פותח בטלפון או במחשב, רואה כרטיס אחרי כרטיס ומתרגל לבד. הקישור כולל גם את התשובות, ולכן לא שולחים אותו לפני מבחן.</p><button class="btn" data-x="link">העתקת הקישור</button></div>
      <div><b>💾 קובץ של האתר</b><p>לשמור במחשב, לפתוח במחשב אחר, או לשלוח למורה אחר.</p><div class="row"><button class="btn" data-x="save">💾 שמירה במחשב</button><button class="btn ghost" data-x="open">📂 פתיחת קובץ</button>${window.OTZAR_OFF ? '' : '<button class="btn ghost" data-x="admin">📨 שלח למנהל האתר</button>'}</div></div></div>
      <div class="row" style="margin-top:10px"><button class="btn ghost" data-x="no">סגירה</button></div>`);
    w.el.classList.add('mid');
    const st = (t, bad) => { const e = w.el.querySelector('[data-st]'); e.innerHTML = t; e.style.color = bad ? '#a12a1a' : ''; }, shown = () => { w.el.querySelector('[data-x=fill]').hidden = !tpl; if (tpl) st('התבנית שלכם: <b>' + esc(tpl.name) + '</b>. היא שמורה בדפדפן הזה בלבד.'); }; shown();
    const V = () => Array.from({ length: paper() ? O().vers : 1 }, (_, v) => v), text = ans => v => wordLines(v, ans).map(x => x[1]).join('\n');
    const map = v => { const o = O(); return { 'כותרת': name() + (nus(v) ? ' · ' + nus(v) : ''), 'כיתה': o.kita, 'תאריך': o.date, 'מורה': o.morah, 'בית ספר': o.school, 'הוראות': o.intro, 'שאלות': text(false)(v), 'תשובות': text(true)(v) }; };
    w.el.addEventListener('click', async e => {
      const b = e.target.closest('[data-x]'); if (!b) return; const a = b.dataset.x;
      if (a === 'no') return w.close();
      if (a === 'open') { w.close(); return openFile(); }
      if (a === 'pick') {
        const i = document.createElement('input'); i.type = 'file'; i.accept = '.docx';
        i.onchange = async () => { const f = i.files[0]; if (!f) return; try { const buf = await f.arrayBuffer(), r = await DKWord.fill(buf, map(0)); if (!r.used.includes('שאלות')) return st('בקובץ הזה לא מצאתי את המקום של השאלות. כותבים בו {שאלות}, שומרים, ובוחרים אותו שוב.', true); tpl = { name: f.name, buf }; await DKWord.keep(tpl, TK).catch(() => {}); shown(); } catch (er) { st(esc(/^[\u0590-\u05ff]/.test(er.message) ? er.message : 'לא הצלחתי לפתוח את הקובץ. צריך קובץ וורד מסוג docx.'), true); } };
        return i.click();
      }
      if (!ready()) return; const nm = safe(name());
      try {
        if (a === 'word' || a === 'wordans') return V().forEach(v => dl(wordDoc(v, a === 'wordans'), (a === 'wordans' ? 'תשובות - ' : '') + nm + (nus(v) ? ' - ' + nus(v) : '') + '.docx'));
        if (a === 'fill') { for (const v of V()) dl((await DKWord.fill(tpl.buf, map(v))).blob, nm + (nus(v) ? ' - ' + nus(v) : '') + '.docx'); return st('✓ הקובץ ירד לתיקיית ההורדות.'); }
        if (a === 'link') {
          if (!window.CompressionStream) return K.toast('הדפדפן הזה ישן מדי לקישור.');
          const u = (/^https?:/.test(location.protocol) && !window.OTZAR_OFF ? location.origin : SITE) + FILE + (window.SAFA && SAFA.en ? '?lang=en' : '') + '#d=' + await pack({ t: name(), c: S.cards(D.q) });
          try { await navigator.clipboard.writeText(u); } catch (er) { const t = document.createElement('textarea'); t.value = u; w.el.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
          return K.toast(u.length > 6000 ? '✓ הקישור הועתק. הוא ארוך, כדאי לבדוק קודם שהוא נפתח' : '✓ הקישור הועתק');
        }
        const data = JSON.parse(JSON.stringify(D));
        if (a === 'save') { const im = await I.pack(ims(D)); if (Object.keys(im).length) data.im = im; return Shmira.download(data, { sug: SUG, title: name() }); }
        if (a === 'admin') { w.close(); return Shmira.send({ sug: SUG, title: name(), data }); }
      } catch (er) { K.toast('לא הצלחתי להכין את הקובץ'); }
    });
  };
  async function openFile() {
    const x = await Shmira.upload({ sug: SUG }); if (!x) return;
    const str = v => typeof v === 'string' ? v : '', L = (Array.isArray(x.q) ? x.q : []).map(S.clean).filter(Boolean), c = x.o && x.o.cov ? S.clean(Object.assign({}, x.o.cov, { k: 'img' })) : null;
    if (!L.length) return K.toast('לא מצאתי שאלות בקובץ הזה');
    D = { id: 'm' + S.uid(), t: str(x.t), form: FORMS[x.form] ? x.form : 'daf', q: L, o: opts(x.o) }; if (c) { c.id = 'cov'; D.o.cov = c; }
    // התמונות שבתוך הקובץ: נכנסות לדפדפן הזה, במפתחות חדשים
    for (const k of new Set(ims(D))) { const b = I.fromData((x.im || {})[k]), n = b ? await I.put(b).catch(() => '') : ''; L.concat(c || []).forEach(q => { if (q.im === k) q.im = n; }); }
    save(); opened = ''; all(); K.toast('✓ הקובץ נפתח ונשמר ב"מה שהכנתי"');
  }
  // הגדרות מקובץ: רק מה שמוכר, ובסוג הנכון
  function opts(o) { const r = {}; Object.keys(OPT).forEach(k => { if (o && k !== 'heads' && k !== 'fit' && typeof o[k] === typeof OPT[k]) r[k] = o[k]; }); if (o && /^[12]$/.test(o.fit)) r.fit = String(o.fit); if (!THEMES[r.theme]) delete r.theme; if (!LOOKS[r.look]) delete r.look; if (!MVC.THEMES[r.cth]) delete r.cth; if (o && MVC.PICNAMES[o.cpic]) r.cpic = o.cpic; if (r.vers > 4 || r.vers < 1) delete r.vers; if (![4, 6, 8, 12].includes(r.fper)) delete r.fper; if (!(r.qper > 0)) delete r.qper; r.heads = {}; if (o && o.heads) S.SEDER.forEach(k => { if (typeof o.heads[k] === 'string') r.heads[k] = o.heads[k]; }); return r; }

  /* ---------- הפעלה ---------- */
  // הענן או חלון אחר שינו את מה ששמור
  window.addEventListener('storage', e => {
    if (e.key !== KEY) return; DB = store.get(KEY, {}); const a = document.activeElement, x = DB[D.id];
    if (a && ed.contains(a) && /INPUT|TEXTAREA/.test(a.tagName)) return;
    if (x && (x.d || 0) > (D.d || 0)) D = JSON.parse(JSON.stringify(x)); all();
  });
  let rs = 0; window.addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(draw, 150); });
  try { if (sessionStorage.getItem('otzar_ai_bdika_mivchanim') && !window.OTZAR_OFF) script('/assets/js/ai.js').then(() => Ai.remind('mivchanim')).catch(() => {}); } catch (e) { /* אין גישה */ }
  if (window.OTZAR_OFF) $('task1').hidden = true;
  all(); fromMaker();
  if (document.fonts && document.fonts.load) Promise.all(['400 16px Assistant', '700 16px Assistant', '900 16px "Frank Ruhl Libre"'].map(f => document.fonts.load(f, 'אבג'))).then(draw).catch(() => {});
})();
