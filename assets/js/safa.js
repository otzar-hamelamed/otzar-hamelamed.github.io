// 🌐 האתר באנגלית. בעברית הקובץ הזה לא עושה כלום (חוץ מ-SAFA.set), ולכן אין לו השפעה על האתר הרגיל.
//
// איך זה עובד: הקוד של האתר נשאר בעברית. כשבוחרים English, המילון (assets/en/*.js) נטען לפני הדף,
// וכל טקסט שמופיע במסך (גם כזה שנכתב אחר כך מתוך קוד) מוחלף לפי המילון. מה שאין במילון נשאר בעברית,
// ולכן פסוקים, משניות, רשימות מילים ושמות תלמידים לא משתנים.
//
//   <script src="/assets/js/safa.js" data-d="atar"></script>       בראש הדף, לפני שאר הקוד
//     data-d   = שמות מילונים נוספים מתיקיית assets/en (klali.js נטען תמיד)
//     data-dir = "rtl" - להשאיר את סידור המסך מימין לשמאל (תוכנות שהתוכן שלהן בעברית)
//   data-heb על אלמנט = תוכן בעברית: לא לתרגם, ולהשאיר מימין לשמאל
//
// מילון: SAFA.add({ 'טקסט בעברית': 'English' }, { heb: ['#board'] })
//   #  = מספר ('נשארו # תלמידים': '# student{s} left'; {s} = s כשהמספר אינו 1; ‎#2 = המספר השני)
//   {0} {1} = טקסט שמשתנה ('הכיתה {0} נשמרה': 'Class {0} saved'), ו-{!0} באנגלית = להשאיר אותו בעברית. הערך יכול להיות גם פונקציה (this.raw = הטקסט המקורי).
(function () {
  if (window.SAFA) return;
  const me = document.currentScript, KEY = 'otzar_safa';
  let en = false;
  try {
    const m = /[?&]lang=(en|he)\b/.exec(location.search);
    if (m || /^\/en\//.test(location.pathname)) localStorage.setItem(KEY, m ? m[1] : 'en');   // הדף /en/ תמיד באנגלית
    en = localStorage.getItem(KEY) === 'en';
  } catch (e) {}
  // חלון שנפתח מתוך דף באנגלית (הדפסה, חלון צף) בדפדפן ששמירה חסומה בו
  const set = l => {
    try { localStorage.setItem(KEY, l); } catch (e) {}
    const u = new URL(location.href); u.searchParams.delete('lang');
    if (l === 'he' && /^\/en\//.test(u.pathname)) u.pathname = '/';
    if (u.href === location.href) location.reload(); else location.replace(u.href);
  };
  const OFF = window.SAFA_OFF;   // הורדה לדיסק (horada.js): המילונים כבר בתוך הקובץ
  if (OFF) en = true;
  const S = window.SAFA = { en, set, add() {}, t: s => s, lines: s => s, load() {} };
  if (!en) return;

  const HEB = /[\u05d0-\u05ea]/, ATTR = ['title', 'placeholder', 'aria-label', 'alt', 'label', 'data-tip'];
  const root = document.documentElement;
  const RTL = OFF ? OFF.dir === 'rtl' : !!(me && me.dataset.dir === 'rtl');
  root.lang = 'en'; root.classList.add('en'); if (!RTL) { root.dir = 'ltr'; root.classList.add('en-ltr'); }

  /* ---------- המילון ---------- */
  const D = new Map(), PRE = [], heb = ['[data-heb]', '.notranslate'];
  let PAT = [], dirty = false, cache = new Map();
  const norm = s => s.replace(/[\u200e\u200f\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
  const rx = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  S.add = (o, opt) => {
    for (const k in o) {
      const key = norm(k); if (!D.has(key)) D.set(key, o[k]);
      if (/\{\d\}/.test(key)) {
        const ord = [];
        const src = rx(key).replace(/\\\{(\d)\\\}|#/g, (m, d) => { ord.push(d === undefined ? '#' : +d); return d === undefined ? '(\\d+)' : '(.*?)'; });
        PAT.push({ re: new RegExp('^' + src + '$'), ord, v: o[k], n: key.replace(/\{\d\}/g, '').length });
      } else if (key.length > 60) PRE.push(key);
    }
    if (opt && opt.heb) heb.push(...opt.heb);
    dirty = true; cache = new Map();
  };
  function fill(v, nums, caps, raw) {
    if (typeof v === 'function') return v.call({ raw: raw || [], nums }, ...caps, ...nums);
    let i = 0;
    return v.replace(/#(\d)?|\{(!?)(\d|s)\}/g, (m, d, h, c) => c === 's' ? (nums[0] === '1' ? '' : 's') : c !== undefined ? ((h ? raw : caps)[+c] || '') : nums[d ? d - 1 : i++]);
  }
  const flip = s => s.replace(/[←→]/g, c => c === '←' ? '→' : '←');
  let depth = 0;
  function look(s) {
    if (D.has(s)) return fill(D.get(s), [], []);
    const nums = s.match(/\d+/g) || [];
    if (nums.length) { const k = s.replace(/\d+/g, '#'); if (D.has(k)) return fill(D.get(k), nums, []); }
    // סמל או פיסוק מסביב לטקסט שיש במילון
    const m = /^([^\u05d0-\u05ea"'(\d]*)([\s\S]*?)([\s:.,!?…←→✓✕▾▸)]*)$/.exec(s);
    if (m && (m[1] || m[3]) && m[2] && m[2] !== s) { const q = m[1] && look1(m[2] + m[3]); if (q) return flip(m[1]) + q; const r = look1(m[2]); if (r != null) return flip(m[1]) + r + flip(m[3]); if (m[1] && depth < 4) { depth++; const p = look(m[2] + m[3]); depth--; if (p != null) return flip(m[1]) + p; } }
    // תיאור שנחתך באמצע ("...")
    if (/(\.\.\.|…)$/.test(s) && s.length > 30) {
      const p = s.replace(/(\.\.\.|…)$/, ''), k = PRE.find(x => x.startsWith(p));
      if (k) { const w = fill(D.get(k), [], []).split(' '); return w.length > 26 ? w.slice(0, 26).join(' ').replace(/[,.;:]$/, '') + '...' : w.join(' '); }
    }
    // כמה משפטים ברצף: אם כל אחד מהם מתורגם עד הסוף
    if (depth < 4 && /[.!?] /.test(s)) { depth++; const w = s.split(/(?<=[.!?]) /), x = w.map(tr); depth--; if (x.every((y, i) => y !== w[i] && !HEB.test(y) || !HEB.test(w[i]))) return x.join(' '); }
    if (dirty) { PAT.sort((a, b) => b.n - a.n); dirty = false; }
    if (depth < 4) for (const p of PAT) {
      const r = p.re.exec(s); if (!r) continue;
      const ns = [], cs = [], raw = []; depth++;
      p.ord.forEach((o, i) => { if (o === '#') ns.push(r[i + 1]); else cs[o] = tr(raw[o] = r[i + 1]); });
      depth--; const out = fill(p.v, ns, cs, raw); if (out != null) return out;   // פונקציה שמחזירה null = לא מתאים
    }
    // כמה פרטים בשורה אחת: "💻 תוכנה · משנה"
    for (const sep of [' · ', ' | ']) if (s.includes(sep)) { const a = s.split(sep), b = a.map(tr); if (b.some((x, i) => x !== a[i])) return b.join(sep); }
    return null;
  }
  function look1(s) {
    if (D.has(s)) return fill(D.get(s), [], []);
    const nums = s.match(/\d+/g); if (nums) { const k = s.replace(/\d+/g, '#'); if (D.has(k)) return fill(D.get(k), nums, []); }
    return null;
  }
  const DONE = new Set();
  const YACHID = /(^|[(·+]\s*)1 (question|student|point|star|assignment|word|name|answer|file|class|level|award|day|message|letter)(?:e?s)\b/g;   // 1 questions → 1 question
  function tr(s) {
    if (typeof s !== 'string' || !HEB.test(s) || DONE.has(s)) return s;
    let r = cache.get(s); if (r !== undefined) return r;
    const k = norm(s); let v = look(k);
    if (typeof v === 'string') v = v.replace(YACHID, (m, a, w) => a + '1 ' + w);
    r = v == null ? s : /^\s*/.exec(s)[0] + v + /\s*$/.exec(s)[0];
    if (v == null && S.miss) S.miss.add(k);
    if (v != null && HEB.test(r)) { if (DONE.size > 6000) DONE.clear(); DONE.add(r); }   // תרגום שיש בו גם עברית: לא לתרגם אותו שוב
    if (cache.size > 6000) cache = new Map();
    cache.set(s, r); return r;
  }
  S.t = tr; S.heb = heb;
  // רשימה מוכנה שנכנסת לתיבת כתיבה, שורה שורה ("תפקיד = 2")
  S.lines = s => s.split('\n').map(l => l.split(' = ').map(tr).join(' = ')).join('\n');

  /* ---------- החלפת הטקסט במסך ---------- */
  const INL = { SPAN: 1, B: 1, STRONG: 1, I: 1, EM: 1, A: 1, BDI: 1, SMALL: 1 };
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1 };
  let sel = '', selN = 0;
  const inHeb = el => { if (selN !== heb.length) { selN = heb.length; sel = heb.join(','); } return el.closest(sel) || (el.isContentEditable && !el.matches('button')); };
  function text(n) {
    const v = n.nodeValue; if (!v || !HEB.test(v)) return;
    const p = n.parentElement; if (p && (SKIP[p.nodeName] || inHeb(p))) return;
    const r = tr(v); if (r === v) return;
    if (p && p.nodeName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', p.text);   // הערך נשאר בעברית, כדי שהקוד ימצא אותו
    n.nodeValue = r;
    // בתוכנות שנשארות מימין לשמאל: סימן שאלה או מספר בקצה של מילה באנגלית לא יקפוץ לצד השני
    if (RTL && p && INL[p.nodeName] && p.childNodes.length === 1 && !p.dir && !HEB.test(r)) p.dir = 'ltr';
  }
  function attrs(el) {
    if (SKIP[el.nodeName] && el.nodeName !== 'TEXTAREA') return;
    for (const a of ATTR) { const v = el.getAttribute(a); if (v && HEB.test(v)) { const r = tr(v); if (r !== v) el.setAttribute(a, r); } }
    if (el.nodeName === 'INPUT' && /^(button|submit|reset)$/i.test(el.type) && HEB.test(el.value)) el.value = tr(el.value);
  }
  function walk(n) {
    if (n.nodeType === 3) return text(n);
    if (n.nodeType !== 1 && n.nodeType !== 9 && n.nodeType !== 11) return;
    if (n.nodeType === 1) {
      if (SKIP[n.nodeName] && n.nodeName !== 'TEXTAREA') return;
      if (inHeb(n)) { if (!n.dir && n.matches(sel)) n.dir = 'rtl'; return; }
      attrs(n);
    }
    for (let c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  const OPT = { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR };
  function watch(d) {
    const W = d.defaultView && d.defaultView.MutationObserver || MutationObserver;
    new W(list => {
      for (const m of list) {
        if (m.type === 'childList') m.addedNodes.forEach(walk);
        else if (m.type === 'characterData') text(m.target);
        else if (!inHeb(m.target)) attrs(m.target);
      }
    }).observe(d, OPT);
    walk(d);
  }
  S.watch = watch;
  // לקובץ שיורד למחשב ועובד בלי האתר: הקוד והמילונים בתוך הקובץ עצמו (במקום תגית ה-script של safa.js)
  S.embed = async tag => {
    const at = k => (new RegExp('data-' + k + '="([^"]*)"').exec(tag) || [])[1] || '';
    const files = ['js/safa'].concat(at('d').split(/[\s,]+/).filter(Boolean).concat('klali').map(n => 'en/' + n));
    const code = await Promise.all(files.map(f => fetch('/assets/' + f + '.js').then(r => { if (!r.ok) throw new Error(f); return r.text(); })));
    return '<script>window.SAFA_OFF={dir:"' + at('dir') + '"}</script>' + code.map(c => '<script>' + c.replace(/<\/(script)/gi, '<\\/$1') + '</script>').join('');
  };
  ['alert', 'confirm', 'prompt'].forEach(f => { const o = window[f]; if (o) window[f] = (t, ...a) => o.call(window, String(t == null ? '' : t).split('\n').map(tr).join('\n'), ...a); });

  // כיוון הטקסט: כל שורה לפי השפה שלה (אנגלית משמאל, פסוק או שם בעברית מימין)
  const st = document.createElement('style');
  st.textContent = 'html.en :where(p,div,h1,h2,h3,h4,h5,li,td,th,dt,dd,button,label,legend,summary,option,input,textarea,figcaption,blockquote,small,text){unicode-bidi:plaintext}' +
    'html.en-ltr :where([data-heb]){direction:rtl}' +
    // אזור התלמיד: שם של תלמיד או של משימה בעברית נשאר בצד של השורה
    'html.en-ltr #ezor :where(td,th,li,h3,.small,.muted,.ez-remind div,.ez-chart-name,.ez-trow b,.ez-trow div,.nk-log b,.nk-log div,.ez-task-main p){unicode-bidi:isolate}' +
    // חלקים משותפים שהכיוון שלהם נקבע בקוד: הסרגל למטה, הכלים בצד, ההדרכה
    'html.en #ob-bar,html.en #ob-panel,html.en #ob-msg,html.en #ag-root,html.en .ag-win .ag-h,html.en .hd-card,html.en .dlg{direction:ltr;text-align:left}';
  document.head.appendChild(st);

  // המילונים נטענים לפני המשך הדף, כדי שלא יראו לרגע עברית
  // (המילון של התוכנה לפני הכללי: אם אותה מילה נמצאת בשניהם, של התוכנה קובע)
  const load = S.load = (n, done) => {   // מילון שנטען רק כשצריך אותו (למשל ההדרכות)
    const s = document.createElement('script'); s.src = '/assets/en/' + n + '.js'; s.async = false;
    s.onload = s.onerror = () => { walk(document); if (done) done(); }; document.head.appendChild(s);
  };
  const names = OFF ? [] : ((me && me.dataset.d) || '').split(/[\s,]+/).filter(Boolean).concat('klali');
  const live = document.readyState === 'loading' && me && !me.async && !me.defer;
  names.forEach(n => { if (live) document.write('<script src="/assets/en/' + n + '.js"><\/script>'); else load(n); });
  watch(document);
})();
