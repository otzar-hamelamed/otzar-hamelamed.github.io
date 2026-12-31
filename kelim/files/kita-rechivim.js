// לוח דיגיטלי לכיתה - כל הרכיבים שאפשר לשים על הלוח.
// כל רכיב: שם, סמל, תיאור, גודל התחלתי (במשבצות: 32 לרוחב, 18 לגובה), הגדרות, ומה מופיע בו.
// טקסט עם class="fit" מתאים את הגודל שלו לרכיב לבד. data-r = כמה גדול יחסית לשאר הטקסט ברכיב.
window.RECHIVIM = (function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const br = s => esc(s).replace(/\n/g, '<br>');
  const pad = n => String(n).padStart(2, '0');
  const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
  const mins = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const WD = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  const ALIYA = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שביעי'];
  const F = (txt, r, cls) => `<div class="fit ${cls || ''}" data-r="${r || 1}">${txt}</div>`;
  const EMPTY = t => F(t, .32, 't-sub muted-i');
  const daysTo = (iso, today) => Math.round((new Date(iso + 'T12:00:00') - today) / 864e5);
  const whenTxt = (n, I, iso) => n <= 0 ? 'היום!' : n === 1 ? 'מחר' : n === 2 ? 'מחרתיים' : 'בעוד ' + n + ' ימים' + (iso ? ' · ' + I.text(new Date(iso + 'T12:00:00')) : '');

  /* ---------- שבת הקרובה ופרשה ---------- */
  function shabbat(ctx) {
    const L = ctx.L; if (!L) return null;
    const t = ctx.I.iso(ctx.today());
    const sh = Object.keys(L.shabbatot).sort().find(d => d >= t);
    return sh ? { iso: sh, name: L.shabbatot[sh].join('-') } : null;
  }

  /* ---------- מערכת השעות ---------- */
  // השיעורים של היום (לפי היום בשבוע, עם השינויים שהמורה עשה רק להיום), מסודרים לפי שעה
  function todayRows(kita) {
    return SEDER.rows(kita);
  }
  function nowRow(kita) {
    const n = nowMin(), rows = todayRows(kita);
    const cur = rows.find(r => mins(r.from) <= n && n < mins(r.to)) || null;
    const next = rows.find(r => mins(r.from) > n) || null;
    return { cur, next, rows };
  }

  /* ---------- הודעה מתוזמנת: האם להראות עכשיו ---------- */
  function inTime(sch, I) {
    if (!sch || !sch.on) return true;
    const t = I.iso(new Date()), n = nowMin();
    if (sch.from && t < sch.from) return false;
    if (sch.to && t > sch.to) return false;
    if (sch.days && sch.days.length && !sch.days.includes(new Date().getDay())) return false;
    const a = mins(sch.t1), b = mins(sch.t2);
    if (a != null && n < a) return false;
    if (b != null && n >= b) return false;
    return true;
  }

  /* ---------- הגדרות משותפות לכל הרכיבים ---------- */
  const COLORS = [['#5a3414', 'חום'], ['#2f80c9', 'כחול'], ['#2f9e6e', 'ירוק'], ['#e0901a', 'כתום'], ['#b8892f', 'זהב'], ['#c0392b', 'אדום'], ['#7b4bb7', 'סגול'], ['#16808a', 'טורקיז'], ['#5b6470', 'אפור']];
  const STYLES = [['card', 'כרטיס לבן'], ['soft', 'רקע בהיר'], ['full', 'רקע צבעוני'], ['none', 'בלי רקע']];

  const T = {};

  /* ===== תאריך ושעה ===== */
  T.clock = {
    name: 'שעון', icon: '🕰️', cat: 'תאריך ושעה', desc: 'השעה עכשיו, בספרות או שעון מחוגים.', size: [8, 5], title: 'השעה',
    def: { kind: 'dig', sec: false, noTitle: true },
    fields: [{ k: 'kind', label: 'סוג השעון', type: 'select', opts: [['dig', 'ספרות (12:43)'], ['ana', 'שעון מחוגים']] }, { k: 'sec', label: 'להראות שניות', type: 'check' }],
    tick: 'sec',
    html(it) {
      const d = new Date();
      if (it.c.kind === 'ana') {
        const h = (d.getHours() % 12 + d.getMinutes() / 60) * 30, m = (d.getMinutes() + d.getSeconds() / 60) * 6, s = d.getSeconds() * 6;
        let ticks = ''; for (let i = 0; i < 12; i++) ticks += `<line x1="50" y1="6" x2="50" y2="${i % 3 ? 11 : 15}" stroke="currentColor" stroke-width="${i % 3 ? 1.5 : 3}" transform="rotate(${i * 30} 50 50)"/>`;
        return `<svg class="ana" viewBox="0 0 100 100" style="height:100%;max-width:100%;color:var(--c)"><circle cx="50" cy="50" r="47" fill="#fff" stroke="currentColor" stroke-width="3"/>${ticks}
          <line x1="50" y1="50" x2="50" y2="26" stroke="#341c08" stroke-width="5" stroke-linecap="round" transform="rotate(${h} 50 50)"/>
          <line x1="50" y1="50" x2="50" y2="14" stroke="#341c08" stroke-width="3" stroke-linecap="round" transform="rotate(${m} 50 50)"/>
          ${it.c.sec ? `<line x1="50" y1="56" x2="50" y2="12" stroke="#c0392b" stroke-width="1.2" transform="rotate(${s} 50 50)"/>` : ''}<circle cx="50" cy="50" r="3" fill="#341c08"/></svg>`;
      }
      return F('<span dir="ltr">' + hm(d) + (it.c.sec ? '<small style="font-size:.45em">:' + pad(d.getSeconds()) + '</small>' : '') + '</span>', 1, 'one sans ink');
    },
    raw: it => it.c.kind === 'ana'
  };

  T.taarich = {
    name: 'תאריך', icon: '📅', cat: 'תאריך ושעה', desc: 'התאריך העברי הגדול, היום בשבוע והתאריך הלועזי.', size: [20, 7], title: 'היום',
    def: { wd: true, greg: true, noTitle: true },
    fields: [{ k: 'wd', label: 'להראות את היום בשבוע', type: 'check' }, { k: 'greg', label: 'להראות את התאריך הלועזי', type: 'check' }],
    tick: 'min',
    html(it, ctx) {
      const I = ctx.I, d = ctx.today(), P = I.parts(d);
      return (it.c.wd && P ? F('יום ' + esc(P.wd.replace(/^יום /, '')), .38, 'one ink') : '') + F(esc(I.text(d)), 1, 'one ink') +
        (it.c.greg ? F(esc(new Date().toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' })), .25, 'one t-sub') : '');
    }
  };

  T.parasha = {
    name: 'פרשת השבוע', icon: '📖', cat: 'תאריך ושעה', desc: 'הפרשה של השבת הקרובה. מתעדכן לבד.', size: [10, 5], title: '📖 פרשת השבוע',
    def: { color: '#2f80c9', shab: true },
    fields: [{ k: 'shab', label: 'להראות את התאריך של השבת', type: 'check' }],
    html(it, ctx) {
      const s = shabbat(ctx); if (!s) return F('...', 1);
      return F(esc(s.name), 1, 'one') + (it.c.shab ? F('שבת ' + esc(ctx.I.text(new Date(s.iso + 'T12:00:00'))), .32, 'one t-sub') : '');
    }
  };

  T.moed = {
    name: 'המועד הקרוב', icon: '🗓️', cat: 'תאריך ושעה', desc: 'המועדים והימים המיוחדים שמתקרבים, ובעוד כמה ימים.', size: [10, 5], title: '🗓️ המועד הקרוב',
    def: { color: '#2f9e6e', n: 1 },
    fields: [{ k: 'n', label: 'כמה מועדים להראות', type: 'select', opts: [['1', 'רק את הקרוב'], ['2', 'שניים'], ['3', 'שלושה']] }],
    html(it, ctx) {
      const L = ctx.L; if (!L) return F('...', 1);
      const t = ctx.I.iso(ctx.today()), n = +it.c.n || 1;
      const list = L.moadim.filter(x => x.end >= t).slice(0, n);
      if (!list.length) return F('—', 1);
      return list.map((m, i) => { const k = daysTo(m.start, ctx.today()); return F(esc(m.name), n > 1 ? .62 : 1, 'one') + F(esc(k <= 0 ? 'היום!' : whenTxt(k, ctx.I, n > 1 ? '' : m.start)), n > 1 ? .26 : .3, 'one t-sub'); }).join('');
    }
  };

  T.sfira = {
    name: 'ספירה לאחור', icon: '⏳', cat: 'תאריך ושעה', desc: 'עוד כמה ימים לשבת, למועד, או לתאריך שבוחרים (למשל סוף מבצע).', size: [10, 5], title: '⏳ ספירה לאחור',
    def: { color: '#7b4bb7', to: 'shabbat', moed: '', date: '', time: '', label: '' },
    fields: [
      { k: 'to', label: 'עד מתי סופרים', type: 'select', opts: [['shabbat', 'השבת הקרובה'], ['moed', 'המועד הקרוב (או מועד שבוחרים)'], ['date', 'תאריך שאני בוחר']] },
      { k: 'moed', label: 'איזה מועד', type: 'moed', show: c => c.to === 'moed' },
      { k: 'date', label: 'התאריך', type: 'date', show: c => c.to === 'date' },
      { k: 'time', label: 'שעה (לא חובה)', type: 'time', show: c => c.to === 'date' },
      { k: 'label', label: 'מה כתוב מתחת למספר', type: 'text', ph: 'למשל: עד סוף מבצע משניות', show: c => c.to === 'date' }
    ],
    tick: 'min',
    html(it, ctx) {
      const c = it.c, today = ctx.today();
      if (c.to === 'shabbat') {
        const wd = new Date().getDay();
        if (wd === 6) return F('שבת שלום!', 1, 'one');
        if (wd === 5) return F('היום ערב שבת', 1, 'one') + F('לכבוד שבת קודש', .32, 'one t-sub');
        const n = 6 - wd;
        return F(n + ' ימים', 1, 'one') + F('עד שבת קודש', .32, 'one t-sub');
      }
      if (c.to === 'moed') {
        const L = ctx.L; if (!L) return F('...', 1);
        const t = ctx.I.iso(today);
        const m = L.moadim.find(x => x.end >= t && (!c.moed || x.name === c.moed));
        if (!m) return F('—', 1);
        const n = daysTo(m.start, today);
        if (n <= 0) return F(esc(m.name), 1, 'one') + F('היום!', .4, 'one t-sub');
        return F(n === 1 ? 'מחר' : n + ' ימים', 1, 'one') + F('עד ' + esc(m.name), .32, 'one t-sub');
      }
      if (!c.date) return EMPTY('בוחרים תאריך בהגדרות ⚙️');
      const target = new Date(c.date + 'T' + (c.time || '00:00') + ':00'), ms = target - new Date();
      const lab = c.label ? F(esc(c.label), .3, 't-sub') : '';
      if (ms <= 0) return F('הגיע הזמן!', 1, 'one') + lab;
      if (c.time && ms < 864e5) { const h = Math.floor(ms / 36e5), m = Math.ceil(ms % 36e5 / 6e4); return F(h ? h + ' שעות ו־' + m + ' דק׳' : m + ' דקות', 1, 'one') + lab; }
      const n = daysTo(c.date, today);
      return F(n === 1 ? 'מחר' : n + ' ימים', 1, 'one') + lab;
    }
  };

  T.timer = {
    name: 'טיימר', icon: '⏱️', cat: 'תאריך ושעה', desc: 'שעון עצר לכיתה עם כפתורי זמן מהירים, וצלצול בסוף.', size: [9, 6], title: '⏱️ טיימר',
    def: { color: '#c0392b', presets: '1, 3, 5, 10' },
    fields: [{ k: 'presets', label: 'כפתורי זמן מהירים (בדקות, עם פסיק ביניהם)', type: 'text' }],
    html(it, ctx) {
      const st = ctx.run(it), left = st.left != null ? st.left : 0;
      const p = String(it.c.presets || '').split(/[,\s]+/).map(Number).filter(x => x > 0).slice(0, 6);
      return F('<span dir="ltr" class="tm">' + pad(Math.floor(left / 60)) + ':' + pad(left % 60) + '</span>', 1, 'one sans' + (st.done ? ' pop' : '')) +
        `<div class="wrow">${p.map(m => `<button class="wbtn" data-min="${m}">${m}′</button>`).join('')}</div>
         <div class="wrow"><button class="wbtn on" data-go>${st.on ? '⏸ עצירה' : '▶ התחלה'}</button><button class="wbtn" data-reset title="איפוס">↺</button></div>`;
    },
    bind(el, it, ctx) {
      const st = ctx.run(it);
      const show = () => { const t = el.querySelector('.tm'); if (t) t.textContent = pad(Math.floor(st.left / 60)) + ':' + pad(st.left % 60); };
      const stop = () => { clearInterval(st.iv); st.iv = null; st.on = false; };
      const start = () => {
        if (!st.left) return; stop(); st.on = true; st.done = false; const end = Date.now() + st.left * 1000;
        st.iv = setInterval(() => { st.left = Math.max(0, Math.round((end - Date.now()) / 1000)); show(); if (!st.left) { stop(); st.done = true; ctx.K.snd.bell(); ctx.rerender(it); } }, 250);
      };
      el.querySelectorAll('[data-min]').forEach(b => b.onclick = () => { stop(); st.left = +b.dataset.min * 60; st.base = st.left; st.done = false; start(); ctx.rerender(it); });
      el.querySelector('[data-go]').onclick = () => { if (st.on) stop(); else start(); ctx.rerender(it); };
      el.querySelector('[data-reset]').onclick = () => { stop(); st.left = st.base || 0; st.done = false; ctx.rerender(it); };
    }
  };

  /* ===== לימוד ===== */
  T.chitat = {
    name: 'חת"ת ורמב"ם', icon: '📜', cat: 'לימוד', desc: 'איפה אוחזים היום: חומש, תהלים, תניא ורמב"ם היומי.', size: [14, 7], title: '📜 השיעורים של היום',
    def: { color: '#16808a', chumash: true, tehillim: true, tanya: true, r3: true, r1: false },
    fields: [{ k: 'chumash', label: 'חומש (הפרשה והיום בשבוע)', type: 'check' }, { k: 'tehillim', label: 'תהלים (לפי היום בחודש)', type: 'check' },
      { k: 'tanya', label: 'תניא (הפרק שבו מתחיל השיעור של היום)', type: 'check' }, { k: 'r3', label: 'רמב"ם - שלושה פרקים ליום', type: 'check' }, { k: 'r1', label: 'רמב"ם - פרק אחד ליום', type: 'check' }],
    html(it, ctx) {
      const c = it.c, x = ctx.limud(ctx.I.iso(ctx.today()));
      const rows = [];
      if (c.chumash) { const s = shabbat(ctx); if (s) rows.push(['חומש', 'פרשת ' + s.name + ', ' + ALIYA[new Date().getDay()]]); }
      if (x === undefined) return F('...', .6);
      if (x) {
        if (c.tehillim && x[3]) rows.push(['', x[3]]);
        if (c.tanya && x[2]) rows.push(['תניא', x[2]]);
        if (c.r3 && x[0]) rows.push(['רמב"ם', x[0]]);
        if (c.r1 && x[1]) rows.push(['פרק אחד', x[1]]);
      }
      if (!rows.length) return EMPTY('בוחרים מה להראות בהגדרות ⚙️');
      return rows.map(r => F((r[0] ? '<b style="color:var(--c)">' + esc(r[0]) + ':</b> ' : '') + esc(r[1]), .5, 'sans ink left')).join('');
    }
  };

  T.mishpat = {
    name: 'משפט היום', icon: '✨', cat: 'לימוד', desc: 'משפט, פסוק או פתגם שהמורה כותב. אפשר לכתוב רשימה, וכל יום יופיע משפט אחר.', size: [16, 4], title: '✨ משפט היום',
    def: { color: '#b8892f', lines: '', mode: 'seq' },
    fields: [{ k: 'lines', label: 'המשפטים', type: 'textarea', hint: 'משפט אחד בכל שורה.' },
      { k: 'mode', label: 'איזה משפט מופיע', type: 'select', opts: [['seq', 'כל יום המשפט הבא ברשימה'], ['rand', 'כל יום משפט אקראי'], ['fix', 'תמיד המשפט הראשון']] }],
    tick: 'min',
    html(it, ctx) {
      const L = String(it.c.lines || '').split('\n').map(s => s.trim()).filter(Boolean);
      if (!L.length) return EMPTY('כותבים משפטים בהגדרות ⚙️');
      const day = Math.floor((ctx.today() - new Date(2026, 0, 1)) / 864e5);
      const i = it.c.mode === 'fix' ? 0 : it.c.mode === 'rand' ? Math.abs(Math.sin(day * 9301 + 49297) * 233280 | 0) % L.length : ((day % L.length) + L.length) % L.length;
      return F(esc(L[i]), 1, 'ink');
    }
  };

  // היומן "מה למדנו היום": הרכיב, וגם ההודעה שמעבירים אליו
  const setLog = (kita, iso, v) => { kita.log = kita.log || {}; if (v.trim()) kita.log[iso] = v; else delete kita.log[iso]; };
  const addLine = (t, m) => (t.trim() ? t.trim().split('\n').concat(m.split('\n').filter(x => !t.includes(x))).join('\n') : m);   // שורה שכבר כתובה לא נכנסת פעמיים
  const hodaot = kita => [...new Set(kita.pages.flatMap(p => p.items).filter(x => x.t === 'hodaa' && (x.c.text || '').trim()).map(x => x.c.text.trim()))];
  T.lamadnu = {
    name: 'מה למדנו היום', icon: '📝', cat: 'לימוד', desc: 'בסוף היום כותבים שורה, או מעבירים לכאן את ההודעה לכיתה בלחיצה. הכל נשמר ביומן (בהגדרות ⚙️), ואפשר להעתיק משם לדף קשר להורים.', size: [16, 6], title: '📝 מה למדנו היום',
    def: { color: '#2f9e6e' },
    html(it, ctx) {
      const t = (ctx.kita.log || {})[ctx.I.iso(ctx.today())];
      return t ? F(br(t), 1, 'ink') : (ctx.mode === 'show' ? EMPTY('...') : EMPTY('לוחצים כאן וכותבים מה למדנו היום'));
    },
    bind(el, it, ctx) {
      el.querySelector('.wb').onclick = () => {
        if (ctx.mode !== 'free' || HAKLADA.is(it.id)) return;
        const kita = ctx.kita, iso = ctx.I.iso(ctx.today()), msgs = hodaot(kita);
        HAKLADA.start(ctx, it, el, {
          undo: 'מה למדנו היום', cls: 'ink', get: () => (kita.log || {})[iso] || '', set: v => setLog(kita, iso, v),
          extra: msgs.length ? { t: '📢 להביא מההודעה', title: 'מוסיף לכאן את מה שכתוב בהודעה לכיתה', fn: a => {
            const add = m => a.setText(addLine(a.text, m));
            if (msgs.length === 1) add(msgs[0]); else a.pop(msgs, add);
          } } : null
        });
      };
    }
  };

  /* ===== הכיתה ===== */
  T.yomuledet = {
    name: 'ימי הולדת', icon: '🎂', cat: 'הכיתה', desc: 'ימי הולדת עבריים של התלמידים. ביום ההולדת מופיעה ברכה גדולה.', size: [10, 5], title: '🎂 ימי הולדת',
    def: { color: '#e0901a', days: 7 },
    fields: [{ k: 'days', label: 'כמה ימים קדימה להראות', type: 'select', opts: [['7', 'שבוע'], ['14', 'שבועיים'], ['30', 'חודש']] }, { k: 'bd', label: 'רשימת ימי ההולדת', type: 'bdlist' }],
    html(it, ctx) {
      const I = ctx.I, now = ctx.today(), bd = ctx.kita.bd || [];
      const hits = (b, d) => { const p = I.parts(d); return p && p.day === b.day && I.sameMonth(b.month, p.month); };
      const todays = bd.filter(b => hits(b, now));
      if (todays.length) { ctx.confetti(it); return F('🎉 מזל טוב', .45, 'one') + F(todays.map(b => esc(b.name)).join(' ו'), 1) + F('ליום ההולדת!', .35, 'one t-sub'); }
      const week = [];
      for (let k = 1; k <= (+it.c.days || 7); k++) { const d = I.addDays(now, k); bd.filter(b => hits(b, d)).forEach(b => week.push(esc(b.name) + ' <span style="opacity:.6;font-size:.7em">(' + (k === 1 ? 'מחר' : k <= 6 ? 'יום ' + esc(I.parts(d).wd.replace(/^יום /, '')) : I.gim(b.day) + ' ' + esc(b.month)) + ')</span>')); }
      if (!bd.length) return EMPTY(ctx.mode === 'show' ? '—' : 'מוסיפים תלמידים בהגדרות ⚙️');
      return week.length ? week.map(w => F(w, .5, 'ink')).join('') : F('אין בקרוב', .4, 'one t-sub');
    }
  };

  // לבד = לפי הנקודות. בלוחות מלפני גרסה 1.50 זה היה רק ביד: מי שכבר כתב שמות - הם נשארים
  const mzHand = c => c.src ? c.src === 'hand' : String(c.lines || '').split('\n').some(l => (l.includes(':') ? l.slice(l.indexOf(':') + 1) : l).trim());
  T.metzuyanim = {
    name: 'מצטייני השבוע', icon: '🏆', cat: 'הכיתה', desc: 'מי קיבל הכי הרבה נקודות השבוע, ועל מה. מתמלא לבד, או כותבים ביד.', size: [12, 7], title: '🏆 מצטייני השבוע',
    def: { color: '#b8892f', src: 'auto', lines: 'תפילה: \nלימוד: \nאהבת ישראל: ' }, live: true,
    prep(c) { c.src = mzHand(c) ? 'hand' : 'auto'; },
    fields: [{ k: 'src', label: 'מאיפה באים השמות', type: 'select', opts: [['auto', 'לבד, לפי הנקודות של השבוע'], ['hand', 'אני כותב']] },
      { k: 'lines', label: 'המצטיינים', type: 'textarea', hint: 'שורה לכל תחום: התחום, נקודתיים, והשמות. למשל: תפילה: מנחם, שלום', show: c => c.src === 'hand' }],
    html(it, ctx) {
      const line = (a, b) => F((a ? '<b style="color:var(--c)">' + esc(a) + ':</b> ' : '') + (b ? esc(b) : '<span style="opacity:.4">...</span>'), .5, 'sans ink left');
      if (!mzHand(it.c)) {
        // בתחילת השבוע, כשעוד אין נקודות: השבוע שעבר
        let past = false, x = MZ.data(ctx.list, ...MZ.week(0));
        if (!x.cats.length) { x = MZ.data(ctx.list, ...MZ.week(1)); past = true; }
        if (!x.cats.length) return EMPTY('עוד אין נקודות השבוע');
        const who = P => { const n = P[0].names; return n.length > 6 ? n.length + ' ילדים יחד' : n.join(', '); };
        const top = x.top.filter(c => c.id !== '_' && c.places.length);
        return (x.all.length ? line('⭐ הכי הרבה נקודות', who(x.all)) : '') + top.map(c => line(c.ic + ' ' + c.name, who(c.places))).join('') + (past ? F('השבוע שעבר', .28, 'one t-sub') : '');
      }
      const L = String(it.c.lines || '').split('\n').map(s => s.trim()).filter(Boolean).map(s => { const i = s.indexOf(':'); return i < 0 ? ['', s] : [s.slice(0, i).trim(), s.slice(i + 1).trim()]; });
      if (!L.length) return EMPTY('כותבים את המצטיינים בהגדרות ⚙️');
      return L.map(([a, b]) => line(a, b)).join('');
    }
  };

  function meter(name, icon, desc, defs) {
    return {
      name, icon, cat: 'הכיתה', desc, size: [12, 6], title: icon + ' ' + name, def: defs,
      fields: [{ k: 'label', label: 'מה המטרה', type: 'text', ph: 'למשל: 200 משניות בעל פה' }, { k: 'target', label: 'היעד (מספר)', type: 'num' },
        { k: 'cur', label: 'כמה יש עכשיו', type: 'num' }, { k: 'unit', label: 'יחידה (לא חובה)', type: 'text', ph: 'משניות, נקודות, דפים...' },
        { k: 'step', label: 'בכמה עולה בכל לחיצה', type: 'num' }, { k: 'prize', label: 'הפרס (לא חובה)', type: 'text' }],
      html(it, ctx) {
        const c = it.c, t = Math.max(1, +c.target || 1), cur = Math.max(0, +c.cur || 0), p = Math.min(100, Math.round(cur / t * 100));
        if (cur >= t && !c._won) { c._won = 1; ctx.confetti(it); }
        return (c.label ? F(esc(c.label), .45, 'ink') : '') +
          `<div style="width:100%;height:14cqh;min-height:8px;background:#eee4cf;border-radius:999px;overflow:hidden;flex:none"><div style="height:100%;width:${p}%;background:var(--c);border-radius:999px;transition:width .6s"></div></div>` +
          F(cur + ' / ' + t + (c.unit ? ' ' + esc(c.unit) : '') + (cur >= t ? ' 🎉' : ''), .4, 'one sans') +
          (c.prize ? F('🎁 ' + esc(c.prize), .3, 'one t-sub') : '') +
          (ctx.mode === 'free' ? `<div class="wrow"><button class="wbtn on" data-add="1"><bdi dir="ltr">+${+c.step || 1}</bdi></button><button class="wbtn" data-add="-1">−</button></div>` : '');
      },
      bind(el, it, ctx) {
        el.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
          const c = it.c, d = (+c.step || 1) * +b.dataset.add; c.cur = Math.max(0, (+c.cur || 0) + d);
          if (c.cur < (+c.target || 1)) delete c._won;
          ctx.K.snd[d > 0 ? 'up' : 'down'](); if (c.cur >= (+c.target || 1) && !c._won) ctx.K.snd.win();
          ctx.save(); ctx.rerender(it);
        });
      }
    };
  }
  T.yaad = meter('יעד כיתתי', '🎯', 'יעד משותף לכל הכיתה עם מד התקדמות ופרס.', { color: '#2f80c9', label: '', target: 100, cur: 0, unit: '', step: 1, prize: '' });
  T.mivtza = meter('מבצע כיתתי', '🚀', 'מבצע (בעל פה, תפילה, מצוות) עם מד גדול שהמורה ממלא.', { color: '#e0901a', label: 'מבצע', target: 50, cur: 0, unit: '', step: 1, prize: '' });

  T.maarechet = {
    name: 'מערכת שעות', icon: '🔔', cat: 'הכיתה', desc: 'מה עכשיו, מה אחר כך, וכמה זמן נשאר. ממלאים בהגדרות ⚙️ ← מערכת שעות.', size: [12, 6], title: '🔔 מערכת שעות',
    def: { color: '#5a3414', full: false },
    fields: [{ k: 'full', label: 'להראות את כל היום (ולא רק עכשיו ואחר כך)', type: 'check' }],
    tick: 'min',
    html(it, ctx) {
      const { cur, next, rows } = nowRow(ctx.kita);
      if (!(ctx.kita.sched || []).length) return EMPTY('ממלאים את מערכת השעות בהגדרות ⚙️');
      if (it.c.full) {
        if (!rows.length) return F('אין שיעורים היום', .4, 't-sub');
        return rows.map(r => `<div class="fit sans left${r === cur ? '' : ' ink'}" data-r=".4"${r === cur ? ' style="background:var(--c2);border-radius:8px;padding:0 .3em"' : ''}><span dir="ltr" style="opacity:.6">${esc(r.from)}</span> ${esc(r.name)}</div>`).join('');
      }
      let h = '';
      if (cur) { const left = mins(cur.to) - nowMin(); h += F('עכשיו: ' + esc(cur.name), .75, 'ink') + F('עד ' + esc(cur.to) + ' · ' + (left <= 1 ? 'עוד דקה' : 'עוד ' + left + ' דקות'), .32, 'one t-sub'); }
      else h += F(next ? 'עוד מעט' : 'סיימנו להיום', .6, 'ink');
      if (next) h += F('אחר כך: ' + esc(next.name) + ' <span dir="ltr">(' + esc(next.from) + ')</span>', .38, 'sans ink');
      return h;
    }
  };

  // סדר היום: מה כבר היה, מה עכשיו ומה עוד יהיה. לחיצה = לשנות את הסדר של היום בלבד
  T.seder = {
    name: 'סדר היום', icon: '🗓️', cat: 'הכיתה', desc: 'כל היום לפי הסדר: מה כבר עברנו ✔, מה עכשיו ▶ וכמה זמן נשאר, ומה עוד יהיה. לוחצים עליו כדי לשנות משהו רק להיום (בלת"ם, יום הולדת, אורח).', size: [9, 12], title: '🗓️ סדר היום',
    def: { color: '#16808a', kiv: 'auto', time: true, past: 'show' }, tick: 'min',
    fields: [{ k: 'kiv', label: 'איך מסודר', type: 'select', opts: [['auto', 'לבד, לפי צורת הרכיב'], ['list', 'רשימה מלמעלה למטה'], ['strip', 'פס לרוחב הלוח']] },
      { k: 'past', label: 'מה שכבר עבר', type: 'select', opts: [['show', 'נשאר עם ✔'], ['hide', 'יורד מהלוח']] },
      { k: 'time', label: 'להראות את השעות', type: 'check' }],
    html(it, ctx) {
      const k = ctx.kita, n = nowMin(), all = SEDER.rows(k), c = it.c;
      if (!all.length) return EMPTY((k.sched || []).length || SEDER.changed(k) ? 'אין היום סדר יום' : ctx.mode === 'show' ? '—' : 'לוחצים כאן וכותבים את סדר היום הקבוע');
      const rows = all.filter(r => c.past !== 'hide' || mins(r.to) > n), strip = c.kiv === 'strip' || (c.kiv !== 'list' && it.w > it.h * 2.4);
      if (!rows.length) return F('סיימנו להיום! 👏', .6, 'ink');
      const h = rows.map(r => {
        const a = mins(r.from), b = mins(r.to), st = b <= n ? 'past' : a <= n ? 'now' : 'next', left = b - n;
        return `<div class="sd-r ${st}"${st === 'now' ? ` style="--p:${Math.round((n - a) / (b - a) * 100)}%"` : ''}>` +
          `<div class="fit sans${strip ? '' : ' left'} ink" data-r=".5"><span class="sd-m">${st === 'past' ? '✔' : st === 'now' ? '▶' : '○'}</span> ${c.time && !strip ? `<span class="sd-t" dir="ltr">${esc(r.from)}</span> ` : ''}${esc(r.name || 'שיעור')}${r.hem ? ' <small>(המשך)</small>' : ''}</div>` +
          (strip && c.time ? F('<span dir="ltr">' + esc(r.from) + '</span>', .3, 'one sans sd-t') : '') +
          (st === 'now' ? F(left <= 1 ? 'עוד דקה' : 'עוד ' + left + ' דקות', .3, 'sans sd-l' + (strip ? '' : ' left')) : '') + '</div>';
      }).join('');
      return `<div class="sd${strip ? ' strip' : ''}">${h}</div>`;
    },
    bind(el, it, ctx) {
      el.querySelector('.wb').onclick = () => {
        if (ctx.mode !== 'free') return;
        if (!(ctx.kita.sched || []).length && !SEDER.changed(ctx.kita)) return ctx.settings('sched');
        SEDER.open(ctx);
      };
    }
  };

  /* ===== הודעות ===== */
  T.hodaa = {
    name: 'הודעה', icon: '📢', cat: 'הודעות', desc: 'הודעה לכיתה, שכותבים ישר על הלוח והכיתה רואה כל אות. אפשר כמה הודעות, כל אחת במקום אחר, וגם הודעה שמופיעה רק בזמן שקובעים.', size: [32, 4], title: '📢 הודעה',
    def: { color: '#341c08', style: 'full', text: '', noTitle: true, ticker: false, sch: { on: false } },
    fields: [{ k: 'text', label: 'ההודעה', type: 'textarea' }, { k: 'ticker', label: 'טקסט שזז (רץ לאורך ההודעה)', type: 'check' }, { k: 'sch', label: 'מתי מופיעה', type: 'sch' }],
    tick: 'min',
    visible: (it, ctx) => inTime(it.c.sch, ctx.I),
    html(it, ctx) {
      if (!it.c.text) return EMPTY(ctx.mode === 'show' ? '' : '✏️ לוחצים כאן וכותבים הודעה לכיתה');
      if (it.c.ticker) return `<div class="tick" style="width:100%;overflow:hidden;white-space:nowrap"><div class="fit one" data-r="1" style="display:inline-block;width:auto;padding-inline-start:100%;animation:ks-run ${Math.max(10, it.c.text.length / 3)}s linear infinite">${esc(it.c.text.replace(/\n/g, ' · '))}</div></div>`;
      return F(br(it.c.text), 1);
    },
    bind(el, it, ctx) {
      el.querySelector('.wb').onclick = () => {
        if (ctx.mode !== 'free' || HAKLADA.is(it.id)) return;
        HAKLADA.start(ctx, it, el, {
          undo: 'ההודעה לכיתה', sign: true, get: () => it.c.text || '', set: v => { it.c.text = v; },
          extra: { t: '📝 ל"מה למדנו היום"', title: 'רושם את ההודעה ב"מה למדנו היום" (ובדף הקשר להורים)', fn: a => {
            const m = a.text.trim(); if (!m) return ctx.K.toast('ההודעה ריקה');
            const kita = ctx.kita, iso = ctx.I.iso(ctx.today()), was = (kita.log || {})[iso] || '', all = addLine(was, m);
            if (all === was) return ctx.K.toast('זה כבר רשום ב"מה למדנו היום"');
            HAKLADA.finish(); setLog(kita, iso, all); ctx.save(); ctx.redraw('lamadnu');
            NIHUL.undo('הרישום ב"מה למדנו"', () => { setLog(kita, iso, was); ctx.save(); ctx.redraw('lamadnu'); });
            ctx.K.toast('✓ נרשם ב"מה למדנו היום"');
          } }
        });
      };
    }
  };

  T.petek = {
    name: 'פתק למורה', icon: '📌', cat: 'הודעות', desc: 'תזכורת שרק המורה רואה. במצב הקרנה הפתק נעלם.', size: [8, 5], title: '📌 רק למורה',
    def: { color: '#e0b000', style: 'soft', text: '' }, teacher: true,
    fields: [{ k: 'text', label: 'מה לזכור', type: 'textarea' }],
    html(it) { return it.c.text ? F(br(it.c.text), .6, 'sans ink left') : EMPTY('לוחצים כאן וכותבים תזכורת'); },
    bind(el, it, ctx) {
      el.querySelector('.wb').onclick = () => {
        if (ctx.mode !== 'free' || HAKLADA.is(it.id)) return;
        HAKLADA.start(ctx, it, el, { undo: 'הפתק למורה', priv: true, cls: 'sans ink left', r: .6, get: () => it.c.text || '', set: v => { it.c.text = v; } });
      };
    }
  };

  /* ===== קישורים ===== */
  T.kishurim = {
    name: 'כפתורי קישורים', icon: '🔗', cat: 'קישורים', desc: 'כפתורים לכל מה שהמורה צריך: משחק, מצגת, היכל המשנה, קובץ מהמחשב או אתר אחר.', size: [14, 7], title: '🔗 קישורים',
    def: { color: '#2f80c9', items: [] },
    fields: [{ k: 'items', label: 'הכפתורים', type: 'links' }],
    html(it, ctx) {
      const L = it.c.items || [];
      if (!L.length) return EMPTY('מוסיפים כפתורים בהגדרות ⚙️');
      const n = L.length, cols = Math.max(1, Math.round(Math.sqrt(n * 2.2)));
      return `<div style="display:grid;grid-template-columns:repeat(${Math.min(cols, n)},1fr);gap:2cqmin;width:100%;height:100%;padding-bottom:1cqh">${L.map((l, i) =>
        `<button class="wbtn on" data-l="${i}" style="border-radius:min(.6em,18px);font-size:clamp(11px,min(${Math.max(7, 26 / Math.ceil(n / cols))}cqh,${Math.max(4, 14 / Math.min(cols, n))}cqw),42px);overflow:hidden;line-height:1.15;padding:.25em .4em">${l.icon ? esc(l.icon) + ' ' : ''}${esc(l.name || 'קישור')}</button>`).join('')}</div>`;
    },
    raw: () => true,
    bind(el, it, ctx) { el.querySelectorAll('[data-l]').forEach(b => b.onclick = () => ctx.open(it.c.items[+b.dataset.l])); }
  };

  T.shiur = {
    name: 'השיעור של היום', icon: '🎬', cat: 'קישורים', desc: 'מסדרים מראש מה ייפתח ובאיזה סדר (מצגת, משחק, משימה), ובכיתה לוחצים "הבא".', size: [12, 8], title: '🎬 השיעור של היום',
    def: { color: '#7b4bb7', items: [], cur: 0 },
    fields: [{ k: 'items', label: 'השלבים של השיעור, לפי הסדר', type: 'links', seq: true }],
    html(it, ctx) {
      const L = it.c.items || [], cur = Math.min(+it.c.cur || 0, Math.max(0, L.length - 1));
      if (!L.length) return EMPTY('מסדרים את שלבי השיעור בהגדרות ⚙️');
      return L.map((l, i) => `<div class="fit sans left${i === cur ? '' : ' ink'}" data-r=".42"${i === cur ? '' : ' style="opacity:' + (i < cur ? .45 : .8) + '"'}>${i < cur ? '✔' : i === cur ? '▶' : (i + 1) + '.'} ${l.icon ? esc(l.icon) + ' ' : ''}${esc(l.name || 'שלב')}</div>`).join('') +
        `<div class="wrow"><button class="wbtn on" data-open>▶ פתיחה</button>${L.length > 1 ? '<button class="wbtn" data-nx>הבא ←</button>' : ''}${cur ? '<button class="wbtn" data-rs title="מההתחלה">↺</button>' : ''}</div>`;
    },
    bind(el, it, ctx) {
      const L = it.c.items || []; if (!L.length) return;
      const set = i => { it.c.cur = Math.max(0, Math.min(L.length - 1, i)); ctx.save(); ctx.rerender(it); };
      const o = el.querySelector('[data-open]'); if (o) o.onclick = () => ctx.open(L[+it.c.cur || 0], L, +it.c.cur || 0, i => set(i));
      const n = el.querySelector('[data-nx]'); if (n) n.onclick = () => set((+it.c.cur || 0) + 1);
      const r = el.querySelector('[data-rs]'); if (r) r.onclick = () => set(0);
    }
  };

  T.atar = {
    name: 'חלון אתר', icon: '🌐', cat: 'קישורים', desc: 'דף מהאתר, מצגת מגוגל או אתר אחר, בתוך חלון על הלוח.', size: [16, 10], title: '🌐 חלון',
    def: { color: '#5b6470', items: [], noTitle: true },
    fields: [{ k: 'items', label: 'הדף שבחלון', type: 'links', one: true }],
    raw: () => true,
    html(it) {
      const l = (it.c.items || [])[0];
      if (!l || !l.url) return EMPTY('בוחרים דף בהגדרות ⚙️');
      return `<iframe data-ifr="${esc(l.url)}" title="${esc(l.name || 'דף')}" style="position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff" allow="fullscreen; autoplay"></iframe>
        <button class="wbtn on" data-big style="position:absolute;bottom:6px;left:6px;z-index:2;font-size:14px" title="להגדיל למסך מלא">⛶ הגדלה</button>`;
    },
    bind(el, it, ctx) { const b = el.querySelector('[data-big]'); if (b) b.onclick = () => ctx.open(Object.assign({}, it.c.items[0], { how: 'board' })); }
  };

  /* ===== ניהול הכיתה: מתוך הכלים של האתר =====
   * הרשימה (otzar_reshimot_v1), סידור הישיבה, הקבוצות, התורנים והנקודות נשמרים בכלים עצמם.
   * הלוח רק מראה אותם, לפי רשימת התלמידים של הכיתה (ctx.list). שינוי בכלי מופיע בלוח מיד.
   */
  const GCOL = ['#c0392b', '#2980b9', '#27ae60', '#8e44ad', '#d35400', '#16a085', '#b8892f', '#2c3e50', '#e84393', '#7f8c8d'];
  const namesOf = ctx => { const l = ctx.K.lists.of(ctx.list); return l ? l.names.slice() : []; };
  const noNames = ctx => EMPTY(ctx.mode === 'show' ? '—' : 'קודם מקלידים את שמות התלמידים: ⚙️ ← 👦 התלמידים');
  const toolBtn = (ctx, f, txt) => ctx.mode === 'free' ? `<div class="wrow"><button class="wbtn on" data-tool="${f}">${txt}</button></div>` : '';
  const bindTools = (el, ctx) => el.querySelectorAll('[data-tool]').forEach(b => b.onclick = e => { e.stopPropagation(); ctx.tool(b.dataset.tool); });

  // סידור הישיבה של הרשימה, כמו בכלי "סידור ישיבה": שמות שנמחקו יוצאים, שמות חדשים נכנסים למקום פנוי
  function seating(ctx) {
    const S = Object.assign({ cols: 3, per: 2, seats: {}, kind: 'grid', free: {} }, ctx.K.store.get('otzar_sidur_yeshiva_v1', {}));
    const N = namesOf(ctx), L = ctx.list;
    const f = S.free && S.free[L];
    if (S.kind === 'free' && f && (f.desks || []).length) {
      const total = f.desks.reduce((t, d) => t + (d.empty ? 0 : d.n), 0);
      const a = (f.seats || []).slice(0, total).map(n => n && N.includes(n) ? n : null);
      while (a.length < total) a.push(null);
      N.filter(n => !a.includes(n)).forEach(n => { const k = a.indexOf(null); if (k >= 0) a[k] = n; });
      return { kind: 'free', desks: f.desks, a, out: N.filter(n => !a.includes(n)) };
    }
    const per = Math.max(1, +S.per || 2);
    let a = ((S.seats || {})[L] || []).map(n => n && N.includes(n) ? n : null);
    N.filter(n => !a.includes(n)).forEach(n => { const k = a.indexOf(null); if (k >= 0) a[k] = n; else a.push(n); });
    const need = Math.max(N.length, 1), deskCount = Math.ceil(need / per);
    a = a.slice(0, Math.max(deskCount * per, a.filter(Boolean).length));
    while (a.length < deskCount * per) a.push(null);
    while (a.length > per && a.slice(-per).every(x => !x) && a.length - per >= need) a = a.slice(0, -per);
    return { kind: 'grid', per, cols: Math.max(1, +S.cols || 3), a, out: [] };
  }
  function seatOf(ctx, name) {
    const s = seating(ctx), i = s.a.indexOf(name); if (i < 0) return '';
    if (s.kind === 'grid') return 'שולחן ' + (Math.floor(i / s.per) + 1);
    let k = 0; for (let d = 0; d < s.desks.length; d++) { const n = s.desks[d].empty ? 0 : s.desks[d].n; if (i < k + n) return 'שולחן ' + (d + 1); k += n; }
    return '';
  }
  const groupsOf = ctx => ((ctx.K.store.get('otzar_kvutzot_v1', {}).last || {})[ctx.list]) || [];
  const groupOf = (ctx, name) => { const G = groupsOf(ctx), i = G.findIndex(g => (g.members || []).includes(name)); return i < 0 ? null : { name: G[i].name, color: GCOL[i % GCOL.length] }; };
  // התפקידים של ילד השבוע: [{ id, ic, name, pts }]
  const jobsOf = (ctx, name) => { const t = TORANUT.view(ctx.list); return t ? t.jobs.flatMap(j => j.who.filter(p => p.name === name).map(p => ({ id: j.id, ic: j.ic, name: j.name, pts: p.pts }))) : []; };
  // נקודה לתורן (או לכל התורנים בתפקיד), כמו בכלי "הגרלת תורנים"
  function toranPoint(ctx, id, who, d) {
    ctx.useList();
    if (!TORANUT.point(id, who, d)) return false;
    const j = (TORANUT.view(ctx.list) || { jobs: [] }).jobs.find(x => x.id === id) || {};
    if (d > 0) NIHUL.cheer(who.map(n => NIHUL.person(n, ctx.list)), { what: j.name, ic: j.ic }); else ctx.K.snd.down();
    NIHUL.undo((d > 0 ? 'נקודה ל' : 'הורדה ל') + who.join(' ול'), () => TORANUT.point(id, who, -d));
    ctx.live();
    return true;
  }

  // כפתור של ילד (במפה וברשימה). לחיצה: נקודה / נוכחות / כרטיס, לפי מה שבחרו
  // at = המקום במפה (בשביל החלפת מקומות)
  function seatBtn(n, ctx, it, ab, at) {
    const r = ctx.run(it), swap = r.swap && ctx.mode === 'free';
    if (swap) { const id = at == null ? 'o' + n : String(at); return `<button class="km-seat sw${n ? '' : ' empty'}${r.sel === id ? ' sel' : ''}" data-at="${esc(id)}" aria-pressed="${r.sel === id}" aria-label="${n ? esc(n) : 'מקום פנוי'}"><span>${n ? esc(n) : 'פנוי'}</span></button>`; }
    if (!n) return '<span class="km-seat empty"></span>';
    const st = Object.prototype.hasOwnProperty.call(ab, n) ? ab[n] : '', p = it.c.pts ? ctx.K.points.get(n, ctx.list) : 0;
    return `<button class="km-seat${st ? st === 'l' ? ' late' : ' ab' : ''}${r.flash === n ? r.neg ? ' pop down' : ' pop' : ''}"${r.flash === n && !r.neg && (r.fic || r.fn > 1) ? ` data-p="+${r.fn || 1} ${esc(r.fic)}"` : ''} data-n="${esc(n)}" title="${esc(n)}"><span>${NIHUL.faceOf(n, ctx.list)}${esc(n)}</span>${it.c.pts && p ? `<small>⭐${p}</small>` : ''}</button>`;
  }
  const ACTS = [['pts', '⭐ נקודה'], ['ab', '✅ נוכחות'], ['card', '👤 כרטיס']];
  // הורדת נקודה: רק כשלחצו "➖ להוריד", והילדים מקבלים אז מסגרת אדומה כדי שלא יתבלבלו
  const negOn = (ctx, it) => ctx.mode === 'free' && !!ctx.run(it).neg && (ctx.run(it).act || it.c.act || 'pts') === 'pts';
  // על מה הנקודה: המיומנויות של לוח הנקודות (MZ). מיומנות אחת לכולם נשארת רק עד סוף היום, כדי שמחר לא יירשם בטעות
  const fixedSkill = r => r.skill && r.skillDay === NOCHECHUT.today() ? r.skill : '';
  function skillBtn(m) {
    const s = m && MZ.skillOf(m), t = s ? s.ic + ' ' + s.name + (MZ.worth(m) > 1 ? ' (' + MZ.worth(m) + ')' : '') : MZ.opts().skills ? '❓ שואל על מה' : '🎯 על מה?';
    return `<button class="wbtn km-sk${m || MZ.opts().skills ? ' on' : ''}" data-skill title="על מה הנקודה: המיומנויות של לוח הנקודות">${esc(t)}</button>`;
  }
  const moreBtn = '<button class="wbtn km-more" data-more title="עוד אפשרויות" aria-label="עוד אפשרויות">⋯</button>';
  // מעט כפתורים על הלוח: מה לוחצים, על מה, ו"⋯" לכל השאר
  function actBar(ctx, it, n) {
    if (ctx.mode !== 'free') return '';
    const r = ctx.run(it), a = r.act || it.c.act || 'pts';
    if (r.swap) return `<div class="km-bar"><span class="km-sum" aria-live="polite">${r.sel == null ? 'לוחצים על ילד' : 'ועכשיו על המקום שאליו הוא עובר'}</span><span class="km-acts"><button class="wbtn" data-mix>🎲 סידור חדש</button><button class="wbtn on" data-swapend>✓ סיום</button></span></div>`;
    if (r.neg && a === 'pts') return `<div class="km-bar km-pm"><span class="km-sum">לחיצה על ילד מורידה לו נקודה</span><button class="wbtn neg on" data-neg="">✓ סיום</button></div>`;
    return `<div class="km-bar"><span class="km-acts">${ACTS.map(x => `<button class="wbtn${a === x[0] ? ' on' : ''}" data-act="${x[0]}" aria-pressed="${a === x[0]}">${x[1]}</button>`).join('')}</span>` +
      (a === 'ab' ? NOCHECHUT.bar(ctx.kita, n) : a === 'pts' ? skillBtn(fixedSkill(r)) : '') + moreBtn + '</div>';
  }
  function seatsMenu(it, ctx) {
    const r = ctx.run(it), map = it.t === 'mapa';
    NIHUL.menu(map ? '🪑 מפת הכיתה' : '👦 התלמידים', [
      { ic: '⭐', t: 'נקודה לכמה ילדים', s: 'לכל מי שנמצא, לכל הכיתה, או למי שבוחרים', fn: () => NIHUL.many(ctx) },
      { ic: '🎁', t: 'מבצעים וניצול נקודות', s: 'על מה אפשר לנצל, ומי מנצל עכשיו', fn: () => NIHUL.mivtzaim(ctx) },
      { ic: '➖', t: 'להוריד נקודות', s: 'לוחצים על ילד, ויורדת לו נקודה', fn: () => { r.act = 'pts'; r.neg = true; ctx.rerender(it); } },
      map ? { ic: '🪑', t: 'להחליף מקומות', s: 'בין שני ילדים, או סידור חדש לכולם', fn: () => { r.swap = true; r.sel = null; r.neg = false; ctx.rerender(it); } } : null,
      map ? { ic: '⚙️', t: 'כל האפשרויות של הסידור', s: 'שולחנות, טורים והדפסה', fn: () => ctx.tool('sidur-yeshiva') } : null]);
  }
  const SEATS = 'otzar_sidur_yeshiva_v1';
  function putSeats(ctx, a, text) {
    ctx.useList();
    const list = ctx.list, was = JSON.stringify(ctx.K.store.get(SEATS, null)), S = Object.assign({ cols: 3, per: 2, seats: {}, kind: 'grid', free: {} }, ctx.K.store.get(SEATS, {}));
    if (seating(ctx).kind === 'free') S.free[list].seats = a; else S.seats[list] = a;
    ctx.K.store.set(SEATS, S);
    NIHUL.undo(text, () => ctx.K.store.set(SEATS, JSON.parse(was) || {}));
    ctx.live();
  }
  function swapSeat(it, ctx, id) {
    const r = ctx.run(it), s = seating(ctx), a = s.a;
    if (r.sel == null) { const n = id[0] === 'o' ? id.slice(1) : a[+id]; if (!n) return; r.sel = id; ctx.K.snd.tick(); return ctx.rerender(it); }
    const x = r.sel; r.sel = null;
    if (x === id || (x[0] === 'o' && id[0] === 'o')) return ctx.rerender(it);
    // מי שעומד בלי מקום נכנס, ומי שישב שם יוצא
    const out = x[0] === 'o' ? x : id[0] === 'o' ? id : '';
    if (out) a[+(out === x ? id : x)] = out.slice(1); else [a[+x], a[+id]] = [a[+id], a[+x]];
    ctx.K.snd.up(); putSeats(ctx, a, 'החלפת מקומות');
  }
  function mixSeats(it, ctx) {
    const s = seating(ctx), N = ctx.K.shuffle(namesOf(ctx)), a = N.slice(0, s.a.length);
    // מקומות פנויים: בסידור חופשי מתפזרים, ובשורות נשארים בסוף
    while (a.length < s.a.length) s.kind === 'free' ? a.splice(Math.floor(ctx.K.rnd() * (a.length + 1)), 0, null) : a.push(null);
    ctx.run(it).sel = null; ctx.K.snd.roll(); putSeats(ctx, a, 'סידור חדש');
  }
  function bindSeats(el, it, ctx) {
    const on = (s, f) => el.querySelectorAll(s).forEach(b => b.onclick = e => { e.stopPropagation(); f(b); }), r = ctx.run(it);
    on('[data-act]', b => { r.act = b.dataset.act; r.neg = false; ctx.rerender(it); });
    on('[data-neg]', () => { r.neg = false; ctx.rerender(it); });
    on('[data-more]', () => seatsMenu(it, ctx));
    on('[data-swapend]', () => { r.swap = false; r.sel = null; ctx.rerender(it); });
    on('[data-mix]', () => mixSeats(it, ctx));
    on('[data-at]', b => swapSeat(it, ctx, b.dataset.at));
    on('[data-skill]', () => MZ.chooseMode(fixedSkill(r), m => { r.skill = m; r.skillDay = NOCHECHUT.today(); ctx.live(); }));
    NOCHECHUT.bindBar(el, ctx);
    on('.km-seat[data-n]', b => {
      if (ctx.mode !== 'free') return;
      const n = b.dataset.n, a = r.act || it.c.act || 'pts';
      if (a === 'card') return ctx.card(n);
      if (a === 'ab') { const k = ctx.kita; NOCHECHUT.toggle(k, NOCHECHUT.today(), NOCHECHUT.key(k), n); ctx.K.snd.tick(); ctx.save(); ctx.live(); return; }
      NIHUL.give(ctx, [n], r.neg ? -1 : 1, { skill: fixedSkill(r), before: o => { r.flash = n; r.fic = o ? o.ic : ''; r.fn = o ? o.n : 1; clearTimeout(r.ft); r.ft = setTimeout(() => { r.flash = ''; }, 900); } });
    });
  }
  // כמה עמודות כדאי, לפי הצורה של הרכיב (משבצות הלוח ריבועיות)
  function dims(n, it, chip) {
    const asp = it.w / Math.max(1, it.h - 1.2);
    let cols = Math.max(1, Math.min(n, Math.ceil(Math.sqrt(n * asp / chip)) || 1));
    const rows = Math.ceil(n / cols); cols = Math.ceil(n / rows);   // בלי שורה כמעט ריקה
    return { cols, rows };
  }

  T.mapa = {
    name: 'מפת הכיתה', icon: '🪑', cat: 'הכיתה', desc: 'סידור הישיבה מהכלי "סידור ישיבה". לחיצה על ילד נותנת נקודה, מסמנת נוכחות או פותחת את הכרטיס שלו.', size: [18, 11], title: '🪑 מפת הכיתה',
    def: { color: '#8a5a2b', act: 'pts', pts: true, front: true },
    fields: [{ k: 'act', label: 'מה קורה בלחיצה על ילד (אפשר להחליף גם על הלוח)', type: 'select', opts: [['pts', '⭐ נותנים לו נקודה'], ['ab', '✅ מסמנים אם הוא חסר או איחר'], ['card', '👤 פותחים את הכרטיס שלו']] },
      { k: 'pts', label: 'להראות את הנקודות של כל ילד', type: 'check' }, { k: 'front', label: 'להראות איפה הלוח (קדמת הכיתה)', type: 'check' }],
    raw: () => true, live: true,
    html(it, ctx) {
      const N = namesOf(ctx); if (!N.length) return `<div class="wi">${noNames(ctx)}</div>`;
      const s = seating(ctx), ab = NOCHECHUT.now(ctx.kita).m;
      let room;
      if (s.kind === 'free') {
        let k = 0;
        room = `<div class="km-room free">${s.desks.map(d => `<div class="km-desk${d.rot ? ' v' : ''}${d.shape && d.shape !== 'rect' ? ' ' + d.shape : ''}${d.empty ? ' none' : ''}" style="left:${+d.x}%;top:${+d.y}%">${d.empty ? '' : Array.from({ length: d.n }, () => { const i = k++; return seatBtn(s.a[i], ctx, it, ab, i); }).join('')}</div>`).join('')}</div>`;
      } else {
        const desks = []; for (let i = 0; i < s.a.length; i += s.per) desks.push(s.a.slice(i, i + s.per));
        const cols = Math.min(s.cols, desks.length), rows = Math.ceil(desks.length / cols);
        const sw = (96 - 2.4 * cols) / (cols * s.per) - .6, sh = 96 / rows - 6;
        room = `<div class="km-room" style="grid-template-columns:repeat(${cols},auto);--sw:${sw.toFixed(2)}cqw;--sh:${sh.toFixed(2)}cqh;--fs:min(${(sw * .21).toFixed(2)}cqw,${(sh * .3).toFixed(2)}cqh)">${desks.map((d, di) => `<div class="km-desk">${d.map((n, j) => seatBtn(n, ctx, it, ab, di * s.per + j)).join('')}</div>`).join('')}</div>`;
      }
      return `<div class="km${negOn(ctx, it) ? ' neg' : ''}">${it.c.front ? '<div class="km-front">הלוח</div>' : ''}${room}${s.out.length ? `<div class="km-out">בלי מקום: ${s.out.map(n => seatBtn(n, ctx, it, ab)).join('')}</div>` : ''}${actBar(ctx, it, N.length)}</div>`;
    },
    bind: bindSeats
  };

  T.talmidim = {
    name: 'התלמידים', icon: '👦', cat: 'הכיתה', desc: 'כל השמות של הכיתה. לחיצה על ילד נותנת נקודה, מסמנת נוכחות או פותחת את הכרטיס שלו (גם בלי סידור ישיבה).', size: [16, 9], title: '👦 התלמידים',
    def: { color: '#2f80c9', act: 'ab', pts: false },
    fields: [{ k: 'act', label: 'מה קורה בלחיצה על ילד (אפשר להחליף גם על הלוח)', type: 'select', opts: [['ab', '✅ מסמנים אם הוא חסר או איחר'], ['pts', '⭐ נותנים לו נקודה'], ['card', '👤 פותחים את הכרטיס שלו']] },
      { k: 'pts', label: 'להראות את הנקודות של כל ילד', type: 'check' }],
    raw: () => true, live: true,
    html(it, ctx) {
      const N = namesOf(ctx); if (!N.length) return `<div class="wi">${noNames(ctx)}</div>`;
      const ab = NOCHECHUT.now(ctx.kita).m, { cols, rows } = dims(N.length, it, 2.6);
      const sw = 98 / cols, sh = Math.min(96 / rows - 1.6, 40);
      return `<div class="km${negOn(ctx, it) ? ' neg' : ''}"><div class="km-room list" style="grid-template-columns:repeat(${cols},1fr);--sw:auto;--sh:${sh.toFixed(2)}cqh;--fs:min(${(sw * .12).toFixed(2)}cqw,${(sh * .38).toFixed(2)}cqh)">${N.map(n => seatBtn(n, ctx, it, ab)).join('')}</div>${actBar(ctx, it, N.length)}</div>`;
    },
    bind: bindSeats
  };

  T.kvutzot = {
    name: 'קבוצות', icon: '👥', cat: 'הכיתה', desc: 'הקבוצות מהכלי "חלוקה לקבוצות", כל קבוצה בצבע שלה, עם נקודות לכל קבוצה.', size: [16, 7], title: '👥 הקבוצות',
    def: { color: '#2f80c9', mem: true, pts: true },
    fields: [{ k: 'mem', label: 'להראות את השמות בכל קבוצה', type: 'check' }, { k: 'pts', label: 'נקודות לקבוצות', type: 'check' }],
    raw: () => true, live: true,
    html(it, ctx) {
      const G = groupsOf(ctx);
      if (!G.length) return `<div class="wi">${EMPTY('עוד אין קבוצות לרשימה הזאת')}${ctx.mode === 'free' ? '<div class="wrow"><button class="wbtn on" data-div>🎲 לחלק לקבוצות</button></div>' : ''}</div>`;
      const S = ctx.K.points.all(), sc = (S.g || {})[ctx.list] || {}, max = Math.max(0, ...G.map(g => sc[g.name] || 0));
      const { cols, rows } = dims(G.length, it, it.c.mem ? 1.3 : 2);
      const cw = 96 / cols, ch = 80 / rows;
      const sk = MZ.gSkills(ctx.list), on = MZ.opts().skills;
      return `<div class="kg-w"><div class="kg" style="grid-template-columns:repeat(${cols},1fr);--fs:min(${(cw * .13).toFixed(2)}cqw,${(ch * .22).toFixed(2)}cqh)">${G.map((g, i) => `<div class="kg-c${it.c.pts && max > 0 && (sc[g.name] || 0) === max ? ' lead' : ''}" style="--g:${GCOL[i % GCOL.length]}">
        <b>${NIHUL.faceOf(g.name, ctx.list, 'g')}${esc(g.name)}</b>${it.c.pts ? `<span class="kg-b">${ctx.mode === 'free' ? `<button data-g="${i}" data-d="1" aria-label="נקודה ל${esc(g.name)}"><bdi dir="ltr">+1</bdi></button>` : ''}<span class="kg-n">${sc[g.name] || 0}</span>${ctx.mode === 'free' ? `<button data-g="${i}" data-d="-1" aria-label="להוריד נקודה ל${esc(g.name)}">−</button>` : ''}</span>` : ''}${it.c.pts && on ? `<span class="kg-s">${MZ.skills().filter(x => (sk[g.name] || {})[x.id] > 0).map(x => `<i title="${esc(x.name)}">${esc(x.ic)}${sk[g.name][x.id]}</i>`).join(' ')}</span>` : ''}${it.c.mem ? `<small>${(g.members || []).map(esc).join(' · ')}</small>` : ''}</div>`).join('')}</div>${ctx.mode === 'free' ? '<div class="km-bar km-end">' + moreBtn + '</div>' : ''}</div>`;
    },
    bind(el, it, ctx) {
      const on = (q, f) => el.querySelectorAll(q).forEach(b => b.onclick = e => { e.stopPropagation(); f(b); });
      on('[data-div]', () => NIHUL.divide(ctx));
      on('[data-more]', () => NIHUL.groupsMenu(ctx));
      on('[data-g]', b => { const g = groupsOf(ctx)[+b.dataset.g]; if (g) NIHUL.groupPoint(ctx, g, +b.dataset.d); });
    }
  };

  // אחרי ההגרלה: השמות מתחלפים רגע אחד, ואז מופיעים התורנים
  function rollNames(it, ctx, pool) {
    const names = () => [...document.querySelectorAll(`.w[data-id="${it.id}"] .tn-n`)];
    if (!pool.length || matchMedia('(prefers-reduced-motion:reduce)').matches || (TORANUT.view(ctx.list) || {}).next) return ctx.K.snd.win();
    let k = 0; const t = setInterval(() => {
      if (++k > 14) { clearInterval(t); ctx.K.snd.win(); return ctx.rerender(it); }
      names().forEach(x => { x.textContent = pool[Math.floor(ctx.K.rnd() * pool.length)]; }); ctx.K.snd.tick();
    }, 90);
  }

  T.toranim = {
    name: 'התורנים של השבוע', icon: '🧹', cat: 'הכיתה', desc: 'מי תורן בכל תפקיד, מתוך הכלי "הגרלת תורנים". לחיצה על תורן נותנת לו נקודה על התורנות.', size: [12, 7], title: '🧹 התורנים של השבוע',
    def: { color: '#16808a', date: true },
    fields: [{ k: 'noPts', label: 'בלי נקודות (רק להראות מי התורנים)', type: 'check' }, { k: 'date', label: 'להראות את תאריך השבוע', type: 'check' }],
    live: true,
    html(it, ctx) {
      const r = ctx.run(it), t = TORANUT.view(ctx.list), act = ctx.mode === 'free', swap = act && r.swap, free = act && !it.c.noPts;
      if (!namesOf(ctx).length) return noNames(ctx);
      const bar = !act ? '' : swap ? '<div class="wrow"><button class="wbtn on" data-swapend>✓ סיום</button></div>' : '<div class="wrow"><button class="wbtn on" data-draw>🎲 הגרלה</button>' + moreBtn + '</div>';
      if (!t || !t.jobs.length) return EMPTY('עוד לא הגרילו תורנים') + bar;
      const fl = r.flash || {}, away = ctx.K.absentToday(ctx.list);
      const who = (j, p) => {
        const st = p.pts && !it.c.noPts ? ` <small>⭐${p.pts}</small>` : '', gone = away.has(p.name) ? ' <small class="tn-gone">חסר</small>' : '', nm = `<span class="tn-n">${esc(p.name)}</span>${gone}${st}`;
        if (swap) return `<span class="tn"><button class="tn-b" data-sw="${esc(j.id)}" data-n="${esc(p.name)}" title="להחליף את ${esc(p.name)}">${nm} <i>🔄</i></button></span>`;
        if (!free) return `<span class="tn">${nm}</span>`;
        const pop = fl.id === j.id && fl.who.includes(p.name) ? fl.d > 0 ? ' pop' : ' pop down' : '';
        return `<span class="tn"><button class="tn-b${pop}" data-tj="${esc(j.id)}" data-n="${esc(p.name)}" title="נקודה ל${esc(p.name)} על ${esc(j.name)}">${nm} <i>＋</i></button>${p.pts ? `<button class="tn-m" data-tj="${esc(j.id)}" data-n="${esc(p.name)}" data-d="-1" title="להוריד ל${esc(p.name)} נקודה" aria-label="להוריד ל${esc(p.name)} נקודה">−</button>` : ''}</span>`;
      };
      const add = j => swap ? Array.from({ length: j.n - j.who.length }, () => ` <button class="tn-b" data-sw="${esc(j.id)}" data-n="">＋ לבחור</button>`).join('') : '';
      const when = swap ? 'לוחצים על התורן שרוצים להחליף' : t.isNew ? 'התחיל שבוע חדש, ועוד לא הגרילו' : 'שבוע ' + MZ.span(t.week, ctx.I.iso(ctx.I.addDays(new Date(t.week + 'T12:00'), 5))) + (t.ahead ? ' (השבוע הבא)' : t.next ? ' · לשבוע הבא כבר הגרילו' : '');
      // "לשניהם" עומד לפני השמות, כדי שלא יזוז מתחת לאצבע כשנוספים כוכב ו"−"
      return t.jobs.map(j => F(`<b style="color:var(--c)">${esc(j.ic)} ${esc(j.name)}:</b> ${free && !swap && j.who.length > 1 ? `<button class="tn-b all" data-tj="${esc(j.id)}" data-all title="נקודה לכל התורנים בתפקיד הזה">⭐ ${j.who.length === 2 ? 'לשניהם' : 'לכולם'}</button> ` : ''}${j.who.map(p => who(j, p)).join(free || swap ? ' ' : ', ') || (swap ? '' : '<span class="muted-i">אין</span>')}${add(j)}`, .5, 'sans ink left tn-row')).join('') +
        (it.c.date || swap ? F(esc(when), .28, 't-sub') : '') + bar;
    },
    bind(el, it, ctx) {
      const r = ctx.run(it), on = (q, f) => el.querySelectorAll(q).forEach(b => b.onclick = e => { e.stopPropagation(); f(b); });
      on('[data-draw]', () => NIHUL.draw(ctx, x => rollNames(it, ctx, x.pool)));
      on('[data-more]', () => NIHUL.toranimMenu(ctx, () => { r.swap = true; ctx.rerender(it); }));
      on('[data-swapend]', () => { r.swap = false; ctx.rerender(it); });
      on('[data-sw]', b => NIHUL.replace(ctx, b.dataset.sw, b.dataset.n));
      on('[data-tj]', b => {
        const id = b.dataset.tj, d = +b.dataset.d || 1;
        const j = (TORANUT.view(ctx.list) || { jobs: [] }).jobs.find(x => x.id === id); if (!j) return;
        const who = 'all' in b.dataset ? j.who.map(p => p.name) : [b.dataset.n];
        r.flash = { id, who, d };
        if (!toranPoint(ctx, id, who, d)) r.flash = null;
        clearTimeout(r.ft); r.ft = setTimeout(() => { r.flash = null; }, 900);
      });
    }
  };

  T.nitzul = {
    name: 'ניצול נקודות', icon: '🎁', cat: 'הכיתה', desc: 'על מה אפשר לנצל נקודות, וכמה זה עולה. לוחצים על מבצע ובוחרים מי מנצל.', size: [16, 9], title: '🎁 על מה אפשר לנצל נקודות?',
    def: { color: '#b8892f' }, live: true, raw: () => true,
    html(it, ctx) {
      const A = MIV.active(ctx.list), free = ctx.mode === 'free';
      if (!A.length) return `<div class="wi">${EMPTY('עוד אין מבצעים')}${free ? '<div class="wrow"><button class="wbtn on" data-nzed>➕ לכתוב מבצעים</button></div>' : ''}</div>`;
      const { cols, rows } = dims(A.length, it, 2.2), cw = 96 / cols, ch = 78 / rows, tag = free ? 'button' : 'div';
      return `<div class="kg-w"><div class="kg" style="grid-template-columns:repeat(${cols},1fr);--fs:min(${(cw * .1).toFixed(2)}cqw,${(ch * .21).toFixed(2)}cqh)">${A.map(p => `<${tag} class="kg-c nz-c" style="--g:var(--c)" data-nz="${esc(p.id)}"><b>${esc(p.ic)} ${esc(p.name)}</b><span class="nz-n">${MZ.nPts(p.n)}</span>${MIV.scopeH(p) ? `<small>רק על: ${MIV.scopeH(p)}</small>` : ''}</${tag}>`).join('')}</div>${free ? `<div class="km-bar km-end">${moreBtn}</div>` : ''}</div>`;
    },
    bind(el, it, ctx) {
      const on = (q, f) => el.querySelectorAll(q).forEach(b => b.onclick = e => { e.stopPropagation(); ctx.useList(); f(b); });
      on('[data-nzed]', () => MIV.edit());
      on('[data-more]', () => NIHUL.mivtzaim(ctx));
      if (ctx.mode === 'free') on('[data-nz]', b => MIV.open({ mid: b.dataset.nz }));
    }
  };

  T.mekomot = {
    name: 'המקומות הראשונים', icon: '🥇', cat: 'הכיתה', desc: 'מי מוביל בנקודות: תלמידים או קבוצות, לפי "לוח נקודות" ו"מי עונה?".', size: [10, 8], title: '🥇 המובילים',
    def: { color: '#b8892f', n: '3', of: 's' },
    fields: [{ k: 'of', label: 'מי', type: 'select', opts: [['s', 'תלמידים'], ['g', 'קבוצות']] }, { k: 'n', label: 'כמה מקומות', type: 'select', opts: [['3', '3'], ['5', '5'], ['10', '10']] }],
    live: true,
    html(it, ctx) {
      const S = ctx.K.points.all(), sc = ((it.c.of === 'g' ? S.g : S.s) || {})[ctx.list] || {};
      const who = it.c.of === 'g' ? groupsOf(ctx).map(g => g.name) : namesOf(ctx);
      const us = MIV.used(it.c.of === 'g' ? 'g' : 's', ctx.list);   // מי שניצל נקודות לא יורד מהמקומות הראשונים
      const L = who.map(n => [n, (sc[n] || 0) + (us[n] || 0)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, +it.c.n || 3);
      if (!L.length) return EMPTY('עוד אין נקודות');
      const M = ['🥇', '🥈', '🥉'];
      let rank = 0, prev = null;
      return L.map(([n, p], i) => { if (p !== prev) { rank = i; prev = p; } return F(`${M[rank] || (rank + 1) + '.'} ${esc(n)} <span style="opacity:.6;font-size:.75em">${p}</span>`, rank ? .5 : .62, 'sans ink left one'); }).join('');
    }
  };

  /* ===== כלים קטנים בתוך הלוח ===== */
  const KLIM = [['mi-oneh', '🙋', 'מי עונה?'], ['galgal', '🎡', 'גלגל ההגרלות'], ['kubiya', '🎲', 'קוביה ומטבע'], ['zamzam', '🔔', 'זמזם לחידון'], ['shaon', '⏱️', 'שעון לכיתה'],
    ['tachanot', '🔄', 'טיימר תחנות'], ['mad-raash', '🔊', 'מד רעש'], ['luach-ktiva', '📝', 'לוח לכתיבה'], ['nekudot', '⭐', 'לוח נקודות'], ['kvutzot', '👥', 'חלוקה לקבוצות'],
    ['toranim', '🧹', 'הגרלת תורנים'], ['sidur-yeshiva', '🪑', 'סידור ישיבה'], ['omer', '🌾', 'ספירת העומר']];
  const kliOf = f => KLIM.find(x => x[0] === f) || KLIM[0];
  function frameTool(f) {
    const k = kliOf(f);
    return `<iframe data-ifr="/kelim/files/${k[0]}.html?argaz=1" title="${esc(k[2])}" style="position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff" allow="fullscreen *; autoplay *; microphone *"></iframe>
      <button class="wbtn on" data-big style="position:absolute;bottom:6px;left:6px;z-index:2;font-size:14px" title="לפתוח בגדול">⛶ הגדלה</button>`;
  }
  T.mioneh = {
    name: 'מי עונה?', icon: '🙋', cat: 'כלים קטנים', desc: 'מגריל ילד מהרשימה של הכיתה, ונותן לו נקודה כשענה. ישר מהלוח.', size: [10, 9], title: '🙋 מי עונה?',
    def: { color: '#7b4bb7', noTitle: true }, raw: () => true,
    html: () => frameTool('mi-oneh'),
    bind(el, it, ctx) { const b = el.querySelector('[data-big]'); if (b) b.onclick = () => ctx.tool('mi-oneh'); }
  };
  T.kli = {
    name: 'כלי קטן', icon: '🧰', cat: 'כלים קטנים', desc: 'גלגל ההגרלות, קוביה, זמזם, מד רעש, לוח לכתיבה ועוד, בתוך חלון קטן על הלוח.', size: [10, 9], title: '🧰 כלי',
    titleOf: it => kliOf(it.c.f).slice(1).join(' '),
    def: { color: '#5b6470', f: 'galgal' },
    fields: [{ k: 'f', label: 'איזה כלי', type: 'select', opts: KLIM.map(k => [k[0], k[1] + ' ' + k[2]]) }],
    raw: () => true,
    html: it => frameTool(it.c.f),
    bind(el, it, ctx) { const b = el.querySelector('[data-big]'); if (b) b.onclick = () => ctx.tool(kliOf(it.c.f)[0]); }
  };

  const CATS = ['תאריך ושעה', 'לימוד', 'הכיתה', 'כלים קטנים', 'הודעות', 'קישורים'];
  return { T, GCOL, CATS, KLIM, COLORS, STYLES, esc, inTime, nowRow, todayRows, mins, WD, seatOf, groupOf, jobsOf, toranPoint, namesOf };
})();
