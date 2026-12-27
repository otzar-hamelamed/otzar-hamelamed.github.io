// יוצר המשחקים: רשימה אחת (מילה = הסבר) → תפזורת, תשבץ, זיכרון, בינגו ועוד.
// הרשימות נשמרות בדפדפן. משחק אפשר להציג על הלוח, להדפיס, או לשלוח לתלמידים כמשימה.
window.M = (function () {
  'use strict';
  const K = window.K, { esc, store } = K;
  const $ = id => document.getElementById(id);
  const Q = new URLSearchParams(location.search);
  const ONLY = Q.get('game') || '';          // נכנסו למשחק אחד מרשימת התוכנות
  const TASK = Q.get('task') === '1';        // תלמיד שפתח את המשחק כמשימה
  const SITE = 'otzar-hamelamed.github.io';

  /* ---------- משחקים ---------- */
  const GAMES = [], G = {};
  function add(g) { GAMES.push(g); G[g.id] = g; }
  const URLS = { tifzoret: '/kelim/tifzoret/', tashbetz: '/kelim/tashbetz/', zikaron: '/kelim/zikaron/', bingo: '/kelim/bingo/',
    'galgal-sheelot': '/kelim/galgal-sheelot/', nachon: '/kelim/nachon/', 'luach-chidon': '/kelim/luach-chidon/', 'mi-ani': '/kelim/mi-ani/', 'tziur-zman': '/kelim/tziur-zman/' };

  /* ---------- אותיות ---------- */
  const NIQ = /[֑-ׇ]/g;
  const FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  const TOFIN = { 'כ': 'ך', 'מ': 'ם', 'נ': 'ן', 'פ': 'ף', 'צ': 'ץ' };
  const ALEF = 'אבגדהוזחטיכלמנסעפצקרשת';
  const letters = w => String(w || '').replace(NIQ, '').replace(/[ךםןףץ]/g, c => FIN[c]).replace(/[^א-ת]/g, '') || String(w || '').toUpperCase().replace(/[^A-Z]/g, '');   // מילה באנגלית: אותיות גדולות
  const plain = w => String(w || '').replace(NIQ, '').trim();
  // מקלדת באנגלית → האות העברית באותו מקום
  const ENG = { t: 'א', c: 'ב', d: 'ג', s: 'ד', v: 'ה', u: 'ו', z: 'ז', j: 'ח', y: 'ט', h: 'י', f: 'כ', l: 'ך', k: 'ל', n: 'מ', o: 'ם', b: 'נ', i: 'ן', x: 'ס', g: 'ע', p: 'פ', ';': 'ף', m: 'צ', '.': 'ץ', e: 'ק', r: 'ר', a: 'ש', ',': 'ת' };
  const keyLetter = k => { if (!k || k.length !== 1) return ''; if (/[א-ת]/.test(k)) return k; return ENG[k.toLowerCase()] || ''; };

  /* ---------- אקראי שאפשר לחזור עליו (אותו מספר = אותו משחק) ---------- */
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const newSeed = () => 1 + Math.floor(K.rnd() * 999999);
  function shuffle(a, r) { a = a.slice(); r = r || K.rnd; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }

  /* ---------- קריאת רשימה מטקסט ---------- */
  // מראה מקום בסוף שורה: [בראשית לז, ג] או (מקור: ...) או "מקור: ..."
  function cutSrc(l) {
    let m;
    if ((m = /^(.*?)\s*\[\s*([^\[\]]+?)\s*\]\s*$/.exec(l))) return [m[1], m[2]];
    if ((m = /^(.*?)\s*\(\s*(?:מקור|מראה\s*מקום|מ["״]מ)\s*[:：]?\s*([^()]+?)\s*\)\s*$/.exec(l))) return [m[1], m[2]];
    if ((m = /^(.+?)[\s,;.]+(?:מקור|מראה\s*מקום)\s*[:：]\s*(.+)$/.exec(l))) return [m[1], m[2]];
    return [l, ''];
  }
  const cleanSrc = s => String(s || '').replace(/[\[\]<>]/g, '').trim().slice(0, 80);
  function parse(text) {
    const out = { t: '', p: '', m: '', items: [] };
    String(text || '').split(/\r?\n/).forEach(raw => {
      let l = raw.replace(NIQ, '').replace(/\*\*/g, '').trim();
      if (!l) return;
      let m;
      if ((m = /^(?:כותרת|נושא)\s*[:：]\s*(.+)$/.exec(l))) { out.t = m[1].trim(); return; }
      if ((m = /^(?:מילת\s*ה?פתרון|פתרון)\s*[:：=]\s*(.+)$/.exec(l))) { out.p = m[1].trim(); return; }
      if ((m = /^(?:מקור|מראה\s*מקום)(?:\s*לכל\s*הרשימה)?\s*[:：]\s*(.+)$/.exec(l))) { out.m = cleanSrc(m[1]); return; }
      const cs = cutSrc(l); l = cs[0];
      l = l.replace(/^(?:[-•*·]\s*|\d+\s*[.)]\s*|[א-ת]['׳]?\s*[.)]\s+)/, '');
      let w = l, c = '';
      if ((m = /^(.+?)(?:\s*=\s*|\t+|\s+[-–—]\s+|\s*[:：]\s+)(.+)$/.exec(l))) { w = m[1].trim(); c = m[2].trim(); }
      if (/[?？]$/.test(w) && c && letters(c).length <= 14) { const x = w; w = c; c = x; }   // "שאלה? = תשובה"
      w = w.replace(/^["'״׳]+|["'״׳.,;]+$/g, '').trim();
      if (letters(w).length < 2 || out.items.length >= 40) return;
      const it = { w, c }; if (cleanSrc(cs[1])) it.m = cleanSrc(cs[1]);
      out.items.push(it);
    });
    return out;
  }
  const toText = L => L.items.map(x => (x.c ? x.w + ' = ' + x.c : x.w) + (x.m ? ' [' + x.m + ']' : '')).join('\n');
  // תגית "מראה מקום" ליד שאלה (נעלמת כשמסתירים מראי מקום)
  const mm = m => m ? `<span class="mk-mm" title="מראה מקום: כאן אפשר לחפש את התשובה">📖 ${esc(m)}</span>` : '';
  const hasMM = Lx => !!(Lx && (Lx.m || Lx.items.some(x => x.m)));

  /* ---------- המאגר ---------- */
  const B = window.MAAGAR || { ramot: [], kvutzot: [], reshimot: {} };
  // רמה 4 = כולן יחד: כל המילים, וכל מילה עם ההסבר של הרמה שלה
  const RAMOT = B.ramot.concat('כולן יחד · מכל הרמות'), rama = Lx => (RAMOT[(Lx.src && Lx.src.l || Lx.lvl) - 1] || '').split(' · ')[0];
  function bankList(id, lvl, clueLvl) {
    const r = B.reshimot[id]; if (!r) return null;
    lvl = Math.min(4, Math.max(1, +lvl || 1));
    const items = [];
    r.s.trim().split('\n').forEach(line => {
      const m = /^([123])\s+(\S+)\s*=\s*(.+?)(?:\s*\[([^\[\]]+)\])?$/.exec(line.trim()); if (!m || +m[1] > lvl) return;
      const parts = m[3].split('|').map(s => s.trim());
      const it = { w: m[2], c: (lvl === 4 && !clueLvl ? +m[1] : clueLvl || lvl) === 3 && parts[1] ? parts[1] : parts[0], v: +m[1], h: parts[1] || '', e: parts[0] };
      if (m[4]) it.m = m[4].trim();
      items.push(it);
    });
    const z = (B.sdarim || {})[id];
    return { t: r.t, items, p: r.p || '', m: r.m || '', lvl: lvl === 4 ? 2 : lvl, src: { b: id, l: lvl }, ev: z ? z.trim().split('\n').map(s => s.trim()).filter(Boolean) : null };
  }

  /* ---------- כמה מאגרים יחד, וכמה מילים מכל אחד ---------- */
  // rows = [{ b: נושא במאגר, או 'my:' + רשימה שלי, l: רמה, n: כמה מילים }]. seed = אילו מילים נבחרות.
  // הרשימה שיוצאת מסומנת all: המשחק לוקח את כל המילים שלה, ולא רק את המספר הרגיל של הרמה.
  const MIXMAX = 40;
  const mixSrc = (b, l) => {
    if (!/^my:/.test(b)) return bankList(b, l);
    const m = S.lists.find(x => 'my:' + x.id === b); return m ? { t: m.t || 'רשימה שלי', items: m.items, p: '', m: m.m || '', lvl: m.lvl || 2, own: true } : null;
  };
  const mixCount = (b, l) => { const x = mixSrc(b, l); return x ? uniq(x.items).length : 0; };
  function mixTitle(ts) {
    const par = ts.length > 1 && ts.every(t => /^פרשת /.test(t)), a = par ? ts.map(t => t.slice(5)) : ts;
    return (par ? 'פרשות ' : '') + a.slice(0, 3).join(' + ') + (a.length > 3 ? ' ועוד ' + (a.length - 3) : '');
  }
  function mixList(rows, seed) {
    const used = {}, items = [], got = [], R = rows.map(x => ({ x, s: mixSrc(x.b, x.l) })).filter(o => o.s);
    if (!R.length) return null;
    // קודם המאגרים שבהם ביקשו כמעט הכל, כדי שמילה שיש בשני מאגרים לא תחסר דווקא שם
    const spare = o => mixCount(o.x.b, o.x.l) - o.x.n;
    R.slice().sort((a, b) => spare(a) - spare(b)).forEach(o => {
      const all = uniq(o.s.items).filter(i => !used[letters(i.w)]);
      const on = new Set(all.map(i => [hash(seed + '|' + o.x.b + '|' + i.w), i]).sort((a, b) => a[0] - b[0]).slice(0, o.x.n).map(a => a[1]));
      o.on = all.filter(i => on.has(i)); o.on.forEach(i => { used[letters(i.w)] = 1; });
    });
    R.forEach(o => { got.push({ t: o.s.t, n: o.on.length }); items.push(...o.on); });
    const own = R.some(o => o.s.own), one = R.length === 1, lv = R.every(o => o.s.lvl === R[0].s.lvl) ? R[0].s.lvl : 2;
    // ציר זמן: נושא אחד, או כמה פרשות לפי הסדר שלהן בתורה
    const tora = B.kvutzot.filter(k => /^פרשות/.test(k.name)).flatMap(k => k.ids), par = R.every(o => tora.includes(o.x.b));
    const ev = one ? R[0].s.ev || null : par ? R.slice().sort((a, b) => tora.indexOf(a.x.b) - tora.indexOf(b.x.b)).flatMap(o => o.s.ev || []) : null;
    return { t: mixTitle(R.map(o => o.s.t)), items: items.slice(0, MIXMAX), got, all: true, p: own ? '' : R.map(o => o.s.p).filter(Boolean).join(','), m: one ? R[0].s.m : '', lvl: lv, ev: ev && ev.length ? ev : null,
      src: own ? { mix: 1 } : { mix: 1, x: R.map(o => [o.x.b, o.x.l, o.x.n].join('.')).join('_') + '&xs=' + seed } };
  }
  const mixRead = (x, xs) => ({ seed: +xs || 1, rows: String(x).split('_').slice(0, MIXMAX).map(s => { const [b, l, n] = s.split('.'); return { b, l: Math.min(4, Math.max(1, +l || 1)), n: Math.min(MIXMAX, Math.max(1, +n || 1)) }; }).filter(o => B.reshimot[o.b]).map(o => ({ ...o, n: Math.min(o.n, mixCount(o.b, o.l)) })) });

  /* ---------- שמירה ---------- */
  const SK = 'otzar_mischakim_v1';
  const S = Object.assign({ lists: [], sel: null, tab: 'bank', lvl: 1, seen: false, themes: {}, mixOn: false, mix: [], mixSeed: 1 }, store.get(SK, {}));
  const save = () => store.set(SK, S);
  let L = null;                              // הרשימה שנבחרה עכשיו
  function selectList(x) {
    L = x;
    S.sel = x ? (x.src && x.src.mix ? { x: 1 } : x.src && x.src.b ? { b: x.src.b, l: x.src.l } : { id: x.id }) : null;
    save();
  }
  function restore() {
    const s = S.sel; if (!s) return null;
    if (s.x) return mixList(S.mix, S.mixSeed);
    if (s.b) return bankList(s.b, s.l);
    const m = S.lists.find(x => x.id === s.id);
    return m ? mine(m) : null;
  }
  const mine = m => ({ id: m.id, t: m.t, items: m.items, p: m.p || '', m: m.m || '', lvl: m.lvl || 2, z: !!m.z, all: !!m.all, src: { id: m.id } });

  /* ---------- קישור עם הרשימה בתוכו ---------- */
  const b64 = bytes => { let s = ''; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); const bin = atob(s + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(bin, c => c.charCodeAt(0)); };
  async function pack(Lx) {
    const json = JSON.stringify({ t: Lx.t, i: Lx.items.map(x => x.m ? [x.w, x.c || '', x.m] : x.c ? [x.w, x.c] : [x.w]), p: Lx.p || '', ...(Lx.m ? { m: Lx.m } : {}), ...(Lx.z ? { z: 1 } : {}), ...(Lx.all ? { a: 1 } : {}) });
    const bytes = new TextEncoder().encode(json);
    if (window.CompressionStream) {
      try { return 'z' + b64(new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())); } catch (e) { /* בלי דחיסה */ }
    }
    return 'j' + b64(bytes);
  }
  async function unpack(d) {
    const bytes = unb64(d.slice(1));
    const txt = d[0] === 'z' ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(bytes);
    const o = JSON.parse(txt);
    return { t: String(o.t || ''), items: (o.i || []).slice(0, 40).map(a => { const x = { w: String(a[0] || ''), c: String(a[1] || '') }; if (a[2]) x.m = cleanSrc(a[2]); return x; }).filter(x => letters(x.w).length >= 2),
      p: String(o.p || ''), m: cleanSrc(o.m), lvl: 2, z: !!o.z, all: !!o.a, src: { d } };
  }
  async function listQuery(Lx) {
    if (Lx.src && Lx.src.b) return 'b=' + Lx.src.b + '&l=' + Lx.src.l;
    if (Lx.src && Lx.src.x) return 'x=' + Lx.src.x;
    return 'd=' + await pack(Lx);
  }
  // ההגדרות המדויקות של התפזורת, בתוך הקישור
  const cfgQ = (g, ctx) => { const c = g.cfg && ctx.cfg || {}; return (c.n ? '&tn=' + c.n : '') + (c.dr ? '&td=' + c.dr : '') + (c.mx ? '&tm=' + c.mx : ''); };
  async function playLink(g, ctx, task, extra) {
    const q = 'play=' + g.id + '&' + await listQuery(ctx.L) + '&v=' + ctx.lvl + '&s=' + ctx.seed + (task ? '&task=1' : '') + (extra || '');
    return URLS[g.id] + '?' + q + cfgQ(g, ctx);
  }

  /* ---------- ערכות צבעים ---------- */
  const THEMES = {
    zahav: ['זהב', '#f6efe0', '#fffaf0', '#2b1a0e', '#6b5641', '#5a3414', '#341c08', '#b8892f', '#e6cc85', '#f5e8c4', '#e2d3b3'],
    yam: ['ים', '#e4f0f6', '#f7fbfd', '#0f2a3a', '#4a6577', '#155e85', '#0b3a55', '#1597a0', '#9fdedf', '#d8f2f2', '#c3dbe6'],
    yaar: ['יער', '#eaf2e3', '#fafdf6', '#1d2e16', '#53664a', '#2f6b2f', '#1b431b', '#c28f1c', '#ecd38a', '#f6ecc8', '#cfe0c2'],
    malchut: ['מלכות', '#efe9f7', '#fcfaff', '#24163a', '#5d4f74', '#5b2a86', '#3a1659', '#c49a1e', '#ecd98f', '#f6efcf', '#dcd0ea'],
    shkia: ['שקיעה', '#fbece1', '#fffaf5', '#3a1a0c', '#7a5444', '#b5461f', '#7c2a0f', '#e0901a', '#f6cf87', '#fdecc8', '#efd2bf'],
    rimon: ['רימון', '#f8e9ec', '#fffafa', '#3a0d14', '#7a4a52', '#9b1b30', '#650f1e', '#cf9a12', '#efd27a', '#fbeec6', '#ecc9ce']
  };
  const VARS = ['--bg', '--paper', '--ink', '--muted', '--brown', '--brown-d', '--gold', '--gold-l', '--gold-xl', '--line'];
  function theme(id) {
    const t = THEMES[id] || THEMES.zahav;
    VARS.forEach((v, i) => document.documentElement.style.setProperty(v, t[i + 1]));
    document.documentElement.dataset.theme = id;
  }
  const themeOf = key => S.themes[key] || (G[key] && G[key].theme) || 'zahav';
  function themeButton(key, after) {
    const b = document.createElement('button');
    b.className = 'btn ghost sm'; b.type = 'button'; b.textContent = '🎨'; b.title = 'צבעים';
    b.onclick = () => {
      const d = K.dialog('<h3>🎨 בחירת צבעים</h3><div class="mk-swatches">' + Object.keys(THEMES).map(id => {
        const t = THEMES[id];
        return `<button class="mk-sw${themeOf(key) === id ? ' on' : ''}" data-t="${id}" style="--a:${t[5]};--b:${t[7]};--c:${t[2]}"><span></span>${t[0]}</button>`;
      }).join('') + '</div>');
      d.el.addEventListener('click', e => {
        const x = e.target.closest('[data-t]'); if (!x) return;
        S.themes[key] = x.dataset.t; save(); theme(x.dataset.t); d.close(); if (after) after();
      });
    };
    return b;
  }

  /* ---------- קישוטים: קונפטי ---------- */
  function confetti(n) {
    const cv = $('mk-confetti'); if (!cv) return;
    const cx = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
    const cols = ['#e6cc85', '#b8892f', '#2f9e6e', '#1597a0', '#9b1b30', '#5b2a86', '#e0901a'];
    const P = Array.from({ length: n || 90 }, () => ({ x: Math.random() * cv.width, y: -20 - Math.random() * cv.height * 0.5, r: 4 + Math.random() * 6, c: cols[Math.floor(Math.random() * cols.length)], v: 2 + Math.random() * 3.5, s: Math.random() * 6, w: Math.random() * 0.2 - 0.1 }));
    let f = 0;
    (function fr() {
      cx.clearRect(0, 0, cv.width, cv.height);
      P.forEach(p => { p.y += p.v; p.x += Math.sin((p.s += 0.05)) * 1.2; cx.fillStyle = p.c; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.s); cx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.6); cx.restore(); });
      if (++f < 200) requestAnimationFrame(fr); else cx.clearRect(0, 0, cv.width, cv.height);
    })();
  }

  /* ---------- הדפסה ---------- */
  function printPage(title, body, opts) {
    opts = opts || {};
    const head = opts.noName ? '' : `<div class="pr-name"><span>שם: ____________________</span><span>כיתה: ________</span></div>`;
    $('print').innerHTML = `<div class="pr-brand"><span class="pr-mark">א</span> אוצר למורה · ${SITE}</div>
      <div class="pr-bsd">בס"ד</div>
      ${title ? `<h1 class="pr-title">${esc(title)}</h1>` : ''}${head}${body}`;
    document.body.classList.toggle('pr-land', !!opts.land);
    setTimeout(() => window.print(), 60);
  }
  function printDialog(g, ctx, state) {
    const opts = g.printOpts || [['student', 'דף לתלמיד'], ['teacher', 'דף עם פתרון למורה']];
    const d = K.dialog(`<h3>🖨️ הדפסה - ${esc(g.name)}</h3>${g.printForm ? g.printForm(ctx) : ''}
      ${hasMM(ctx.L) && g.mm !== false ? '<label class="chk"><input type="checkbox" data-o="mm" checked> 📖 עם מראי מקום</label>' : ''}
      <div class="mk-plist">${opts.map(([k, l]) => `<button class="btn${k === opts[0][0] ? ' gold' : ''}" data-k="${k}">${l}</button>`).join('')}</div>
      <p class="small muted" style="margin:10px 0 0">בחלון ההדפסה אפשר גם לשמור כקובץ PDF.</p>`);
    d.el.addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const extra = {}; d.el.querySelectorAll('[data-o]').forEach(i => { extra[i.dataset.o] = i.type === 'checkbox' ? i.checked : i.value; });
      d.close();
      const st = state || g.build(ctx);
      const r = g.print(ctx, st, b.dataset.k, extra);
      $('print').classList.toggle('mm-off', extra.mm === false);
      if (r.html && ctx.L.m && extra.mm !== false && g.mm !== false) r.html = `<p class="pr-mm">📖 מראה מקום: ${esc(ctx.L.m)}</p>` + r.html;
      printPage(r.title != null ? r.title : g.name + ' - ' + ctx.L.t, r.html, r);
    });
  }

  /* ---------- העתקה ---------- */
  async function copy(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } ta.remove(); return ok;
    }
  }

  /* ---------- שליחה כמשימה ולינק ---------- */
  // לפני שליחה: משחק שיש לו אפשרויות למשימה (למשל תפזורת: רק מילים או רק הסברים) שואל קודם
  function sendTask(g, ctx) {
    if (window.Ai && !Ai.guard('mischakim')) return;
    const opts = g.taskOpts ? g.taskOpts(ctx) : null;
    if (!opts) return sendTaskNow(g, ctx, '');
    const d = K.dialog(`<h3>📤 ${esc(g.name)} כמשימה</h3><p>${opts.q}</p>
      <div class="mk-plist mk-topts">${opts.list.map(([v, l, sub], i) => `<button class="btn${i === 0 ? ' gold' : ' ghost'}" data-v="${v}"><b>${l}</b>${sub ? `<small>${sub}</small>` : ''}</button>`).join('')}</div>
      <p class="small muted" style="margin:10px 0 0">${opts.note || ''}</p>`);
    d.el.addEventListener('click', e => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      d.close(); sendTaskNow(g, ctx, b.dataset.v ? '&' + opts.key + '=' + b.dataset.v : '');
    });
  }
  async function sendTaskNow(g, ctx, extra) {
    const step = await playLink(g, ctx, true, extra);
    const url = '/talmid/more/?step=' + encodeURIComponent(step) + '&shem=' + encodeURIComponent(g.name + ': ' + ctx.L.t);
    const w = window.open(url, '_blank');
    if (!w) location.href = url;
    else K.toast('נפתח דף "כניסת מורה". בוחרים כיתה ולוחצים "שמירה ושליחה לתלמידים".');
  }
  async function shareLink(g, ctx) {
    if (window.Ai && !Ai.guard('mischakim')) return;
    const u = location.origin + await playLink(g, ctx, false);
    if (await copy(u)) return K.toast('✓ הקישור הועתק. מי שפותח אותו מקבל את המשחק הזה בדיוק.');
    const d = K.dialog(`<h3>🔗 הקישור למשחק</h3><p class="small muted">מסמנים ומעתיקים (Ctrl+C):</p><input type="text" readonly value="${esc(u)}" dir="ltr"><div class="row"><button class="btn gold" data-x>סגירה</button></div>`);
    const inp = d.el.querySelector('input'); setTimeout(() => { inp.focus(); inp.select(); }, 30);
    d.el.querySelector('[data-x]').onclick = d.close;
  }

  /* ---------- שמירה בחומרים שלי באתר: עם נושא, כיתות, פרשה ומועד ---------- */
  // המשחק נשמר כדף ב"תוכנות לכיתה" (‎_kelim), עם הרשימה בתוך הקישור. פרשה / מועד = יופיע גם בדף הבית
  const yq = v => JSON.stringify(String(v || '').replace(/[{}%]/g, ''));
  const pad2 = n => String(n).padStart(2, '0');
  function siteStamp(d) { d = d || new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`; }
  function guessTags(Lx) {
    const t = String(Lx.t || ''), T = window.Tagit;
    const tags = { nose: '', kitot: [], parasha: [], moed: [] };
    if (!T) return tags;
    T.PARASHOT.forEach(p => { if (new RegExp('(^|[\\s"״\'-])' + p + '($|[\\s"״\'-])').test(t)) tags.parasha.push(p); });
    T.MOADIM.forEach(m => { if (t.includes(m)) tags.moed.push(m); });
    if (tags.parasha.length) tags.nose = 'פרשת שבוע'; else if (tags.moed.length) tags.nose = 'חגים';
    const lv = Math.min(3, Math.max(1, +Lx.lvl || 2));
    tags.kitot = ({ 1: ['א', 'ב'], 2: ['ג', 'ד', 'ה'], 3: ['ו', 'ז', 'ח'] })[lv];
    return tags;
  }
  async function siteSave(g, ctx) {
    if (window.Ai && !Ai.guard('mischakim')) return;
    if (!window.Tagit) { K.toast('לא הצלחתי לטעון את חלון השמירה. רעננו את הדף.'); return; }
    const q = 'play=' + g.id + '&' + await listQuery(ctx.L) + '&v=' + ctx.lvl + cfgQ(g, ctx);
    Tagit.dialog({
      name: g.name + ': ' + (ctx.L.t || 'רשימה שלי'),
      tags: guessTags(ctx.L),
      save: async (tags, name, pw) => {
        const slug = 'mischak-' + siteStamp();
        const words = ctx.L.items.slice(0, 8).map(x => x.w).join(', ');
        const md = ['---', 'title: ' + yq(name)].concat(Tagit.frontMatter(tags), ['icon: ' + g.icon, 'sug: משחק',
          'file: ' + JSON.stringify('/kelim/files/mischakim.html?' + q), 'date: ' + siteStamp().slice(0, 10), '---',
          `${g.name} מתוך יוצר המשחקים, על "${String(ctx.L.t || '').replace(/[{}%]/g, '')}". מילים: ${words.replace(/[{}%]/g, '')}${ctx.L.items.length > 8 ? ' ועוד' : ''}.`, '']).join('\n');
        await Tagit.siteSave(pw, '_kelim/' + slug + '.md', md, 'משחק: ' + name);
        return '/kelim/' + slug + '/';
      }
    });
  }

  /* ---------- שמירה במחשב, פתיחה מהמחשב ו"שלח למנהל" (assets/js/shmira.js) ---------- */
  const SUG = 'יוצר המשחקים';
  const listData = (Lx, g, lvl) => ({ t: Lx.t || '', items: Lx.items.map(x => ({ w: x.w, c: x.c || '', ...(x.m ? { m: x.m } : {}) })), p: Lx.p || '', m: Lx.m || '', z: !!Lx.z, ...(Lx.all ? { all: true } : {}), ...(g ? { game: g.id, lvl } : {}) });
  function saveFile(Lx, g, lvl, cfg) {
    if (!window.Shmira) return K.toast('השמירה במחשב לא נטענה. רעננו את הדף.');
    if (window.Ai && !Ai.guard('mischakim')) return;
    Shmira.download(Object.assign(listData(Lx, g, lvl), cfg && (cfg.n || cfg.dr || cfg.mx) ? { cfg } : {}), { sug: SUG, title: (g ? g.name + ': ' : '') + (Lx.t || 'רשימה שלי') });
  }
  async function openFile() {
    if (!window.Shmira) return K.toast('הפתיחה מהמחשב לא נטענה. רעננו את הדף.');
    const d = await Shmira.upload({ sug: SUG });
    if (!d) return;
    const items = (Array.isArray(d.items) ? d.items : []).slice(0, 40).map(x => {
      const it = { w: String(x && x.w || ''), c: String(x && x.c || '') }; if (x && x.m) it.m = cleanSrc(x.m); return it;
    }).filter(x => letters(x.w).length >= 2);
    if (!items.length) return K.toast('לא מצאתי רשימת מילים בקובץ הזה.');
    const m = { id: 'r' + Date.now().toString(36), t: String(d.t || 'רשימה מקובץ').slice(0, 80), items, p: String(d.p || ''), m: cleanSrc(d.m), z: !!d.z, all: !!d.all, lvl: 2, d: Date.now() };
    S.lists.unshift(m); selectList(mine(m)); S.tab = 'mine'; save();
    if (d.game && G[d.game]) { const g = G[d.game], lvl = +d.lvl || 2; const cx = makeCtx(g, L, lvl, seedFor(g, L, lvl)); if (g.cfg && d.cfg) cx.cfg = { n: +d.cfg.n || 0, dr: String(d.cfg.dr || ''), mx: +d.cfg.mx || 0 }; return play(g, cx); }
    maker(); K.toast('✓ הרשימה נפתחה ונשמרה ברשימות שלי.');
  }
  async function sendAdmin(g, ctx) {
    if (!window.Shmira) return K.toast('"שלח למנהל" לא נטען. רעננו את הדף.');
    if (window.Ai && !Ai.guard('mischakim')) return;
    let link = '';
    try { link = location.origin + await playLink(g, ctx, false); } catch (e) { link = ''; }
    Shmira.send({ sug: SUG, title: g.name + ': ' + (ctx.L.t || 'רשימה שלי'), data: listData(ctx.L, g, ctx.lvl), link });
  }

  /* ---------- הוראה לבינה מלאכותית ---------- */
  function aiPrompt(topic) {
    return `אני מורה בתלמוד תורה, ומכין לתלמידים שלי משחקי לימוד: תפזורת, תשבץ, משחק זיכרון, בינגו, גלגל שאלות וחידון.
הנושא: ${topic || '(כתבו כאן את הנושא ואת הכיתה)'}

הכן לי רשימה של 12 עד 16 מילים על הנושא, ולכל מילה הסבר קצר או שאלה.

כללים:
- כל שורה בדיוק כך: מילה = הסבר
- המילה: מילה אחת בעברית, בלי ניקוד ובלי רווחים, בין 2 ל-9 אותיות. אם ביקשתי תפזורת באנגלית: המילה באנגלית, וההסבר בעברית.
- ההסבר: משפט קצר וברור שהתשובה עליו היא המילה. לא לכתוב את המילה עצמה בתוך ההסבר.
- שפה שמתאימה לגיל התלמידים.
- תוכן מדויק, לפי התורה והמסורת, בלשון של כבוד.
- בשורה הראשונה: כותרת: (שם קצר לרשימה)
- בשורה האחרונה: פתרון: (מילה אחת של 3 עד 6 אותיות שקשורה לנושא. ממנה תצא "מילת הפתרון" בתשבץ)
- מראה מקום: רק אם אתה בטוח לגמרי באיזה פסוק, משנה או דף זה כתוב, הוסף אותו בסוף השורה בסוגריים מרובעים, למשל: יוסף = לבש כתונת פסים [בראשית לז, ג]. אם אינך בטוח - אל תכתוב מראה מקום לשורה הזו. אסור להמציא מראה מקום.
- בלי שום טקסט נוסף לפני הרשימה או אחריה.`;
  }

  /* ===================================================================
     מסך היוצר
     =================================================================== */
  const app = $('app');
  function header(title, extra) {
    return `<header class="k-head mk-head"><h1>${title}</h1>${extra || ''}<button class="btn ghost sm" id="mk-help">❔ איך זה עובד</button><span id="mk-theme"></span></header>`;
  }
  const countTxt = n => n === 1 ? 'מילה אחת' : n + ' מילים';

  function maker() {
    stopPlay();
    theme(themeOf('maker'));
    const only = ONLY && G[ONLY];
    const games = only ? [only] : GAMES;
    app.className = 'mk-maker';   // גם מוריד את mm-off
    app.innerHTML = header(only ? only.icon + ' ' + esc(only.name) : '🎲 יוצר המשחקים') + `
      <main class="mk-main">
        <ol class="mk-steps">
          <li><b>1</b> בוחרים רשימה</li>
          <li><b>2</b> ${only ? 'מתחילים' : 'בוחרים משחק'}</li>
          <li><b>3</b> על הלוח, הדפסה, או משימה לתלמידים</li>
        </ol>
        <div class="mk-cols">
          <section class="mk-panel mk-src">
            <h2 class="k-h">1. הרשימה</h2>
            <div class="seg mk-tabs" role="tablist">
              <button data-tab="bank">📚 מאגר מוכן</button>
              <button data-tab="mine">⭐ הרשימות שלי${S.lists.length ? ' (' + S.lists.length + ')' : ''}</button>
              <button data-tab="new">✏️ רשימה חדשה</button>
            </div>
            <div id="mk-srcbox"></div>
          </section>
          <section class="mk-panel mk-gamesp">
            <h2 class="k-h">2. ${only ? 'מתחילים' : 'בוחרים משחק'}</h2>
            <div id="mk-cur"></div>
            <div class="mk-games${only ? ' one' : ''}" id="mk-games"></div>
          </section>
        </div>
      </main>`;
    $('mk-theme').appendChild(themeButton('maker'));
    $('mk-help').onclick = helpMaker;
    app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.tab = b.dataset.tab; save(); srcView(); });
    const gamesBox = $('mk-games');
    gamesBox.innerHTML = games.map(g => `
      <div class="mk-game" data-g="${g.id}" style="--gc:${g.color}">
        <button class="mk-gmain" data-a="play"><span class="mk-gico">${g.icon}</span><span class="mk-gname">${esc(g.name)}</span><span class="mk-gline">${esc(g.line)}</span></button>
        <div class="mk-gwarn" hidden></div>
        <div class="mk-gbtns">
          <button class="btn sm" data-a="play">▶ ${g.playLabel || 'על הלוח'}</button>
          <button class="btn ghost sm" data-a="print">🖨️ ${g.printLabel || 'הדפסה'}</button>
          ${g.task === false ? '' : '<button class="btn ghost sm" data-a="task">📤 משימה</button>'}
          ${window.OTZAR_OFF ? '' : '<button class="btn ghost sm" data-a="daf" title="להוסיף את המשחק לדף עבודה, למבחן או לחוברת">📄 לדף עבודה</button>'}
          ${g.cfg ? '<button class="btn ghost sm" data-a="cfg" title="כמה משבצות, כמה מילים, ואילו כיוונים">⚙️ בדיוק</button>' : ''}
          <button class="btn ghost sm" data-a="site" title="לשמור את המשחק הזה בחומרים שלי באתר, עם נושא, פרשה או מועד">⭐ לחומרים שלי</button>
        </div>
      </div>`).join('');
    gamesBox.addEventListener('click', e => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      const g = G[a.closest('[data-g]').dataset.g];
      if (!L || !L.items.length) { K.toast('קודם בוחרים רשימה (מצד ימין)'); return; }
      const bad = g.check(L); if (bad) { K.toast(bad); return; }
      const ctx = makeCtx(g, L, L.lvl || 2, seedFor(g, L, L.lvl || 2)); if (g.cfg) ctx.cfg = S.tfc || {};
      if (a.dataset.a === 'cfg') return cfgDialog(g, ctx, () => K.toast('✓ נשמר. התפזורת הבאה תיבנה כך'));
      if (a.dataset.a === 'play') play(g, ctx);
      else if (a.dataset.a === 'print') printDialog(g, ctx);
      else if (a.dataset.a === 'site') siteSave(g, ctx);
      else if (a.dataset.a === 'daf') toDaf(g, ctx);
      else sendTask(g, ctx);
    });
    srcView();
    // בתוך דף האתר יש הדרכה עם זרקור (כפתור "🧭 הדרכה" למטה), ולכן ההסבר נפתח לבד רק כשפותחים את הקובץ ישירות
    let framed = false; try { framed = window.top !== window; } catch (e) { framed = true; }
    if (!S.seen) { S.seen = true; save(); if (!framed) setTimeout(helpMaker, 400); }
  }

  function curView() {
    const box = $('mk-cur'); if (!box) return;
    if (!L || !L.items.length) box.innerHTML = `<div class="mk-cur empty">עדיין לא נבחרה רשימה. בחרו מהמאגר, מהרשימות שלכם, או כתבו רשימה חדשה.</div>`;
    else {
      const withC = L.items.filter(x => x.c).length;
      box.innerHTML = `<div class="mk-cur"><span>📋</span><b>${esc(L.t || 'רשימה בלי שם')}</b>${L.src && L.src.b ? `<span class="mk-pill">${esc(rama(L))}</span>` : ''}
        <span class="muted">${countTxt(L.items.length)}${withC && withC < L.items.length ? ' · ' + withC + ' עם הסבר' : ''}${hasMM(L) ? ' · 📖 עם מראה מקום' : ''}</span></div>`;
    }
    app.querySelectorAll('.mk-game').forEach(el => {
      const g = G[el.dataset.g], bad = L && L.items.length ? g.check(L) : '';
      el.classList.toggle('off', !L || !L.items.length || !!bad);
      const w = el.querySelector('.mk-gwarn'); w.hidden = !bad; w.textContent = bad || '';
    });
  }

  function srcView() {
    app.querySelectorAll('[data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === S.tab); b.setAttribute('aria-selected', b.dataset.tab === S.tab); });
    const box = $('mk-srcbox');
    box.onclick = null;
    if (S.tab === 'bank') bankView(box);
    else if (S.tab === 'mine') mineView(box);
    else editView(box);
    curView();
  }

  const mixSeg = () => `<div class="seg mk-mixseg"><button data-mix="" class="${S.mixOn ? '' : 'on'}">מאגר אחד</button><button data-mix="1" class="${S.mixOn ? 'on' : ''}" id="mk-mix">🔢 כמה מאגרים, וכמה מכל אחד</button></div>`;
  const mixBind = box => box.querySelectorAll('[data-mix]').forEach(b => b.onclick = () => {
    const on = !!b.dataset.mix; if (on === !!S.mixOn) return;
    S.mixOn = on;
    if (on) { if (L && L.src && L.src.b) mixAdd(L.src.b, true); mixSet(); }
    else { const f = S.mix.find(x => B.reshimot[x.b]); selectList(f ? bankList(f.b, S.lvl) : null); }
    save(); srcView();
  });
  const mixTotal = () => S.mix.reduce((s, x) => s + x.n, 0);
  function mixAdd(b, first) {
    if (first) S.mix = [];
    const left = MIXMAX - mixTotal(); if (left < 1) { K.toast('אפשר עד ' + MIXMAX + ' מילים יחד. מורידים קצת ממאגר אחר.'); return; }
    S.mix.push({ b, l: S.lvl, n: Math.min(8, left, mixCount(b, S.lvl)) });
  }
  function mixSet() {
    S.mix = S.mix.filter(x => mixCount(x.b, x.l));
    if (S.tfc && S.tfc.mx) S.tfc = { ...S.tfc, mx: 0 };   // מספר המילים נקבע עכשיו לפי המאגרים
    selectList(S.mix.length ? mixList(S.mix, S.mixSeed) : null); save();
  }
  function mixView(box) {
    S.mix = S.mix.filter(x => mixCount(x.b, x.l));
    if (S.mix.length && !(L && L.src && L.src.mix)) selectList(mixList(S.mix, S.mixSeed));   // חזרו ללשונית מרשימה אחרת
    const name = b => /^my:/.test(b) ? (S.lists.find(x => 'my:' + x.id === b) || {}).t || 'רשימה שלי' : B.reshimot[b].t, on = b => S.mix.some(x => x.b === b);
    const chip = (b, t) => `<button data-b="${esc(b)}" class="${on(b) ? 'on' : ''}" aria-pressed="${on(b)}">${on(b) ? '✓ ' : ''}${esc(t)}</button>`, mine = S.lists.filter(x => x.items && x.items.length);
    const same = S.mix.length ? (S.mix.every(x => x.l === S.mix[0].l) ? S.mix[0].l : 0) : S.lvl, less = S.mix.length && L ? mixTotal() - L.items.length : 0;
    box.innerHTML = mixSeg() + `
      <p class="small muted mk-mixtip">לוחצים על כל הנושאים שרוצים, וקובעים כמה מילים ייכנסו מכל אחד.</p>
      <div class="mk-lvls">${RAMOT.map((r, i) => `<button data-l="${i + 1}" class="${same === i + 1 ? 'on' : ''}"><b>${esc(r.split(' · ')[0])}</b><small>${esc(r.split(' · ')[1] || '')}</small></button>`).join('')}</div>
      <div class="mk-mix">${S.mix.length ? S.mix.map((x, i) => { const mx = mixCount(x.b, x.l); return `<div class="mk-mixrow" data-i="${i}"><b>${esc(name(x.b))}</b><button class="mk-mixx" data-del title="להוריד את הנושא" aria-label="להוריד">✕</button><i></i>
        ${/^my:/.test(x.b) ? '<span class="muted small">רשימה שלי</span>' : `<select data-ml aria-label="רמה">${RAMOT.map((r, k) => `<option value="${k + 1}"${x.l === k + 1 ? ' selected' : ''}>${esc(r.split(' · ')[0])}</option>`).join('')}</select>`}
        <span class="mk-num"><button data-d="-1" aria-label="פחות"${x.n < 2 ? ' disabled' : ''}>−</button><input type="number" data-n min="1" max="${mx}" value="${x.n}" aria-label="כמה מילים"><button data-d="1" aria-label="עוד"${x.n >= mx ? ' disabled' : ''}>+</button></span>
        <span class="muted small">מילים, מתוך ${mx}</span></div>`; }).join('') + `
        <div class="mk-mixsum"><b>סך הכל: ${countTxt(L ? L.items.length : 0)}</b><button class="btn ghost sm" id="mk-remix">🔀 מילים אחרות</button></div>
        ${L && L.items.length > 18 ? '<p class="small muted">כל המילים נכנסות למשחק, חוץ ממשחק הזיכרון (עד 18) ולוח החידון (לפי גודל הלוח).</p>' : ''}${less > 0 ? `<p class="small muted">${less === 1 ? 'מילה אחת חוזרת' : less + ' מילים חוזרות'} בכמה מאגרים, ולכן ${less === 1 ? 'נכנסה' : 'נכנסו'} פעם אחת.</p>` : ''}` : '<span class="muted">עדיין לא נבחר נושא.</span>'}</div>
      <div id="mk-bankprev"></div>
      ${B.kvutzot.map(k => `<h3 class="mk-kh">${esc(k.name)}</h3><div class="mk-chips">${k.ids.filter(id => B.reshimot[id]).map(id => chip(id, B.reshimot[id].t)).join('')}</div>`).join('')}
      ${mine.length ? `<h3 class="mk-kh">הרשימות שלי</h3><div class="mk-chips">${mine.map(x => chip('my:' + x.id, x.t || 'רשימה בלי שם')).join('')}</div>` : ''}`;
    mixBind(box);
    const go = () => { mixSet(); srcView(); };
    const setN = (x, n) => { const mx = Math.min(mixCount(x.b, x.l), MIXMAX - mixTotal() + x.n); if (n > mx && mx < mixCount(x.b, x.l)) K.toast('אפשר עד ' + MIXMAX + ' מילים יחד'); x.n = Math.max(1, Math.min(mx, Math.round(n) || 1)); };
    box.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { S.lvl = +b.dataset.l; S.mix.forEach(x => { x.l = S.lvl; setN(x, x.n); }); go(); });
    box.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const i = S.mix.findIndex(x => x.b === b.dataset.b); if (i >= 0) S.mix.splice(i, 1); else mixAdd(b.dataset.b); go(); });
    box.querySelectorAll('.mk-mixrow').forEach(row => {
      const x = S.mix[+row.dataset.i];
      row.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { setN(x, x.n + +b.dataset.d); go(); });
      row.querySelector('[data-n]').onchange = e => { setN(x, +e.target.value); go(); };
      row.querySelector('[data-del]').onclick = () => { S.mix.splice(+row.dataset.i, 1); go(); };
      const l = row.querySelector('[data-ml]'); if (l) l.onchange = () => { x.l = +l.value; setN(x, x.n); go(); };
    });
    if ($('mk-remix')) $('mk-remix').onclick = () => { S.mixSeed = newSeed(); go(); };
    if (L && L.got) {
      let k = 0;
      $('mk-bankprev').innerHTML = `<details class="mk-prev"${S.mixPrev ? ' open' : ''}><summary>אילו מילים נבחרו?</summary>${L.got.map(o => `<p class="mk-mixh"><b>${esc(o.t)}</b> <span class="muted">(${o.n})</span></p><ol>${L.items.slice(k, k += o.n).map(x => `<li><b>${esc(x.w)}</b> - ${esc(x.c)}${x.m ? ' <span class="muted">[' + esc(x.m) + ']</span>' : ''}</li>`).join('')}</ol>`).join('')}</details>
        <button class="btn ghost sm" id="mk-tomine">✏️ לשנות ולשמור כרשימה שלי</button>`;
      $('mk-bankprev').querySelector('details').ontoggle = e => { S.mixPrev = e.target.open; save(); };
      $('mk-tomine').onclick = () => toMine(L.t, '');
    }
  }
  function toMine(t, p) {
    const m = { id: 'r' + Date.now().toString(36), t, items: L.items.map(x => ({ ...x })), p, m: L.m || '', all: !!L.all, lvl: L.lvl, d: Date.now() };
    S.lists.unshift(m); selectList(mine(m)); S.tab = 'new'; save(); maker();
  }

  function bankView(box) {
    if (S.mixOn) return mixView(box);
    const curB = L && L.src && L.src.b;
    box.innerHTML = mixSeg() + `
      <div class="mk-lvls">${RAMOT.map((r, i) => `<button data-l="${i + 1}" class="${S.lvl === i + 1 ? 'on' : ''}"><b>${esc(r.split(' · ')[0])}</b><small>${esc(r.split(' · ')[1] || '')}</small></button>`).join('')}</div>
      ${B.kvutzot.map(k => `<h3 class="mk-kh">${esc(k.name)}</h3><div class="mk-chips">${k.ids.filter(id => B.reshimot[id]).map(id =>
        `<button data-b="${id}" class="${curB === id && L.src.l === S.lvl ? 'on' : ''}">${esc(B.reshimot[id].t)}</button>`).join('')}</div>`).join('')}
      <div id="mk-bankprev"></div>
      <p class="small muted mk-note">המאגר נבדק, אבל כדאי לעבור על הרשימה לפני שמשתמשים. אפשר לשנות כל רשימה ולשמור אותה כרשימה שלכם.</p>`;
    mixBind(box);
    box.querySelectorAll('[data-l]').forEach(b => b.onclick = () => {
      S.lvl = +b.dataset.l; save();
      if (curB) selectList(bankList(curB, S.lvl));
      srcView();
    });
    box.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { selectList(bankList(b.dataset.b, S.lvl)); srcView(); });
    if (curB) {
      $('mk-bankprev').innerHTML = `<details class="mk-prev"><summary>מה יש ברשימה? (${countTxt(L.items.length)})</summary>
        ${L.m ? `<p class="small mk-mmline">📖 מראה מקום לכל הרשימה: <b>${esc(L.m)}</b></p>` : ''}<ol>${L.items.map(x => `<li><b>${esc(x.w)}</b> - ${esc(x.c)}${x.m ? ' <span class="muted">[' + esc(x.m) + ']</span>' : ''}</li>`).join('')}</ol></details>
        <button class="btn ghost sm" id="mk-tomine">✏️ לשנות ולשמור כרשימה שלי</button>`;
      $('mk-tomine').onclick = () => toMine(L.t + ' (' + rama(L) + ')', L.p.split(',')[0] || '');
    }
  }

  function mineView(box) {
    if (!S.lists.length) {
      box.innerHTML = `<div class="mk-empty">עדיין אין רשימות שלכם.<br><button class="btn gold" id="mk-go-new">✏️ לכתוב רשימה חדשה</button> <button class="btn ghost" id="mk-open">📂 פתיחה מהמחשב</button></div>`;
      $('mk-go-new').onclick = () => { S.tab = 'new'; save(); srcView(); };
      $('mk-open').onclick = openFile;
      return;
    }
    const selId = L && L.src && L.src.id;
    box.innerHTML = `<div class="mk-mine">${S.lists.map(m => `
      <div class="mk-row${m.id === selId ? ' on' : ''}" data-id="${m.id}">
        <button class="mk-rowmain" data-a="sel"><b>${esc(m.t || 'רשימה בלי שם')}</b><small>${countTxt(m.items.length)} · ${new Date(m.d || Date.now()).toLocaleDateString('he-IL')}</small></button>
        <button class="btn ghost sm ico" data-a="edit" title="עריכה">✏️</button>
        <button class="btn ghost sm ico" data-a="file" title="שמירה כקובץ במחשב">💾</button>
        <button class="btn ghost sm ico" data-a="del" title="מחיקה">🗑️</button>
      </div>`).join('')}</div>
      <div class="row mk-filebtns"><button class="btn ghost sm" id="mk-open">📂 פתיחה מהמחשב</button></div>
      <p class="small muted mk-note">הרשימות נשמרות בדפדפן שבמחשב הזה. כדי להשתמש בהן במחשב אחר: ☁️ כניסה לענן (בסרגל למטה, בשני המחשבים, עם אותו קוד), 💾 שמירה כקובץ, או 🔗 קישור למשחק.</p>`;
    $('mk-open').onclick = openFile;
    box.onclick = e => {
      const a = e.target.closest('[data-a]'); if (!a || !a.closest('[data-id]')) return;
      const id = a.closest('[data-id]').dataset.id, m = S.lists.find(x => x.id === id); if (!m) return;
      if (a.dataset.a === 'sel') { selectList(mine(m)); srcView(); }
      else if (a.dataset.a === 'edit') { selectList(mine(m)); S.tab = 'new'; save(); srcView(); }
      else if (a.dataset.a === 'file') saveFile(mine(m));
      else {
        const d = K.dialog(`<h3>למחוק את הרשימה "${esc(m.t)}"?</h3><div class="row"><button class="btn gold" data-y>כן, למחוק</button><button class="btn ghost" data-n>ביטול</button></div>`);
        d.el.querySelector('[data-n]').onclick = d.close;
        d.el.querySelector('[data-y]').onclick = () => { S.lists = S.lists.filter(x => x.id !== id); if (L && L.src && L.src.id === id) selectList(null); save(); d.close(); maker(); };
      }
    };
  }

  function editView(box) {
    // עורכים את הרשימה שנבחרה אם היא שלי, אחרת מתחילים חדשה
    let m = L && L.src && L.src.id ? S.lists.find(x => x.id === L.src.id) : null;
    box.innerHTML = `
      <label class="mk-lbl">שם הרשימה<input type="text" id="mk-t" placeholder="למשל: פרשת וישב - כיתה ד" value="${esc(m ? m.t : '')}"></label>
      <label class="mk-lbl"><span>המילים: בכל שורה <b>מילה = הסבר</b> <span class="muted small">(או שאלה = תשובה)</span></span>
        <textarea id="mk-txt" rows="9" placeholder="יוסף = לבש כתונת פסים [בראשית לז, ג]&#10;בור = לתוכו זרקו האחים את יוסף&#10;חלום = יוסף סיפר אותו לאחיו">${esc(m ? toText(m) : '')}</textarea></label>
      <div id="mk-sum" class="mk-sum"></div>
      <label class="mk-chk"><input type="checkbox" id="mk-z"${m && m.z ? ' checked' : ''}> השורות כתובות לפי הסדר <span class="muted small">(בשביל "ציר זמן": כל שורה אירוע, מהראשון לאחרון)</span></label>
      <label class="mk-lbl"><span>מילת הפתרון לתשבץ <span class="muted small">(לא חובה)</span></span><input type="text" id="mk-p" placeholder="מילה קצרה שתצא מהאותיות המסומנות" value="${esc(m ? m.p || '' : '')}"></label>
      <label class="mk-lbl"><span>📖 מראה מקום לכל הרשימה <span class="muted small">(לא חובה. למשל: בראשית פרק לז)</span></span><input type="text" id="mk-m" maxlength="80" placeholder="איפה התלמיד יכול לחפש את כל התשובות" value="${esc(m ? m.m || '' : '')}"></label>
      <p class="small muted mk-mmtip">📖 <b>מראה מקום לכל שאלה:</b> כותבים בסוף השורה בסוגריים מרובעים, למשל: <span dir="rtl">יוסף = לבש כתונת פסים [בראשית לז, ג]</span>. התלמיד רואה אותו ליד השאלה, ויכול לחפש בעצמו את התשובה.</p>
      <div class="mk-ai">
        <b>🤖 לא רוצים להקליד? בינה מלאכותית תכין את הרשימה</b>
        <div class="row"><button class="btn gold" id="mk-ainow">✨ בנה לי עם AI</button>
          <small class="muted" style="flex:1;min-width:180px">כותבים או מקליטים את הנושא, והרשימה נכנסת לבד. לכל מורה יש מספר יצירות ביום. חובה לבדוק את התוצאה.</small></div>
        <div class="row"><input type="text" id="mk-topic" placeholder="על מה? למשל: פרשת וישב, כיתה ד" style="flex:1;min-width:160px">
          <button class="btn ghost sm" id="mk-ai">📋 העתקת הוראה</button></div>
        <small class="muted">בלי יצירות: מדביקים את ההוראה בצ'אט של קלוד או של כל בינה מלאכותית אחרת, מעתיקים את התשובה, ומדביקים אותה כאן בתיבת המילים.</small>
      </div>
      <div class="row mk-editbtns">${m ? '<span class="muted small">✓ נשמר אוטומטית ברשימות שלי</span>' : ''}<span style="flex:1"></span><button class="btn ghost sm" id="mk-newlist">+ עוד רשימה חדשה</button></div>`;
    const t = $('mk-t'), txt = $('mk-txt'), p = $('mk-p'), zz = $('mk-z'), mmIn = $('mk-m');
    let timer = null;
    const sum = () => {
      const r = parse(txt.value), n = r.items.length, withC = r.items.filter(x => x.c).length, withM = r.items.filter(x => x.m).length;
      const long = r.items.filter(x => letters(x.w).length > 12).map(x => x.w);
      $('mk-sum').innerHTML = !txt.value.trim() ? '' : n ? `<span class="due-ok">✓ ${countTxt(n)}</span>${withC < n ? ` · <span class="muted">${n - withC === 1 ? 'למילה אחת' : 'ל-' + (n - withC) + ' מילים'} אין הסבר (בתפזורת ובבינגו זה בסדר, בתשבץ ובזיכרון צריך)</span>` : ''}${withM ? ` · <span class="muted">📖 ${withM === n ? 'לכל השאלות' : withM === 1 ? 'לשאלה אחת' : 'ל-' + withM + ' שאלות'} יש מראה מקום</span>` : ''}${long.length ? `<br><span class="muted">ארוכות מדי לתפזורת: ${esc(long.join(', '))}</span>` : ''}` : '<span class="muted">לא מצאתי מילים. כותבים כל מילה בשורה משלה.</span>';
      return r;
    };
    const store1 = () => {
      const r = parse(txt.value);
      if (r.t && !t.value.trim()) t.value = r.t;
      if (r.p && !p.value.trim()) p.value = r.p;
      if (r.m && !mmIn.value.trim()) mmIn.value = r.m;
      if (/^\s*(כותרת|פתרון|מילת|מקור|מראה\s*מקום)/m.test(txt.value)) txt.value = toText(r);   // מנקים את השורות המיוחדות מהתיבה
      if (!r.items.length && !m) { curView(); return; }
      if (!m) { m = { id: 'r' + Date.now().toString(36), d: Date.now(), lvl: 2 }; S.lists.unshift(m); }
      Object.assign(m, { t: t.value.trim() || 'רשימה בלי שם', items: r.items, p: p.value.trim(), m: cleanSrc(mmIn.value), z: zz.checked, d: Date.now() });
      selectList(mine(m)); save();
      const tab = app.querySelector('[data-tab="mine"]'); if (tab) tab.textContent = '⭐ הרשימות שלי (' + S.lists.length + ')';
      const note = box.querySelector('.mk-editbtns'); if (note && !note.querySelector('.muted')) note.insertAdjacentHTML('afterbegin', '<span class="muted small">✓ נשמר אוטומטית ברשימות שלי</span>');
      curView();
    };
    const later = () => { sum(); clearTimeout(timer); timer = setTimeout(store1, 500); };
    [t, txt, p, mmIn].forEach(i => i.addEventListener('input', later));
    zz.addEventListener('change', () => { sum(); store1(); });
    txt.addEventListener('paste', () => setTimeout(() => { sum(); store1(); }, 0));
    $('mk-ai').onclick = async () => { K.toast(await copy(aiPrompt($('mk-topic').value.trim())) ? '✓ ההוראה הועתקה. מדביקים אותה בצ\'אט של הבינה המלאכותית.' : 'ההעתקה לא הצליחה'); };
    $('mk-ainow').onclick = () => {
      if (!window.Ai) { K.toast('ה-AI לא נטען. נסו לרענן את הדף.'); return; }
      Ai.open({
        id: 'mischakim', title: 'רשימת מילים למשחקים',
        ask: 'על מה הרשימה? כתבו נושא וכיתה, ואם יש, גם את החומר עצמו',
        example: 'למשל: פרשת וישב, כיתה ד. יוסף והאחים, החלומות, המכירה למצרים...',
        note: txt.value.trim() ? 'הרשימה החדשה תחליף את המילים שכתובות עכשיו בתיבה.' : '',
        pasteTip: 'ואת התשובה מדביקים כאן בתיבת המילים',
        prompt: mt => aiPrompt(mt),
        apply: text => {
          const r = parse(text);
          if (!r.items.length) return 'לא מצאתי מילים בתשובה של ה-AI.';
          if (!$('mk-t').value.trim() && r.t) $('mk-t').value = r.t;
          txt.value = text; sum(); store1();
          K.toast(r.items.some(x => x.m) ? '✓ הרשימה נבנתה. עברו על כל המילים, ההסברים ומראי המקום, ובדקו כל מראה מקום בספר לפני שמשחקים.' : '✓ הרשימה נבנתה. עברו על כל המילים וההסברים, ותקנו לפני שמשחקים.');
          return true;
        }
      });
    };
    $('mk-newlist').onclick = () => { selectList(null); m = null; editView(box); curView(); setTimeout(() => $('mk-t').focus(), 30); };
    sum();
  }

  function helpMaker() {
    const d = K.dialog(`<h3>❔ איך זה עובד</h3>
      <ol class="mk-help">
        <li><b>בוחרים רשימה.</b> מהמאגר המוכן (כל הפרשות, המועדים וימי חב"ד, בשלוש רמות או כולן יחד), מהרשימות שלכם, או רשימה חדשה.</li>
        <li><b>🔢 כמה מאגרים, וכמה מכל אחד:</b> לוחצים על כמה נושאים, וקובעים כמה מילים ייכנסו מכל אחד, למשל 5 מפרשת נח ו-7 מפרשת לך לך. כל המילים שבחרתם נכנסות למשחק.</li>
        <li><b>רשימה חדשה:</b> כותבים או מדביקים בכל שורה <b>מילה = הסבר</b>. לא רוצים להקליד? כפתור 🤖 מעתיק הוראה לבינה מלאכותית, ואת התשובה מדביקים בתיבה.</li>
        <li><b>📖 מראה מקום:</b> אפשר לכתוב בסוף כל שורה בסוגריים מרובעים איפה כתובה התשובה, למשל <span>[בראשית לז, ג]</span>, או מראה מקום אחד לכל הרשימה. כך תלמיד שלא למד את החומר יכול לחפש ולמצוא.</li>
        <li><b>בוחרים משחק</b> ולוחצים: ▶ על הלוח, 🖨️ הדפסה, או 📤 משימה לתלמידים (דרך אזור התלמיד).</li>
      </ol>
      <p class="muted small">אותה רשימה מתאימה לכל המשחקים, והיא נשמרת לפעם הבאה. בכל משחק יש כפתור 🎨 לבחירת צבעים וכפתור ❔ שמסביר איך משחקים.</p>
      <div class="row"><button class="btn gold" data-x>הבנתי, מתחילים</button></div>`);
    d.el.querySelector('[data-x]').onclick = d.close;
  }

  /* ===================================================================
     מסך המשחק
     =================================================================== */
  let inst = null;
  const MMOFF = () => sessionStorage.getItem('mk_mm_off') === '1';
  function stopPlay() { if (inst && inst.stop) inst.stop(); inst = null; document.onkeydown = null; }
  // אותה רשימה ואותו משחק = אותו סידור (כדי שדף התלמיד ודף הפתרון יתאימו), עד שלוחצים "ערבוב"
  const SEEDS = {};
  const seedKey = (g, Lx, lvl) => g.id + '|' + lvl + '|' + hash(JSON.stringify(Lx.items) + (Lx.p || ''));
  function seedFor(g, Lx, lvl) { const k = seedKey(g, Lx, lvl); return SEEDS[k] || (SEEDS[k] = hash(k) % 999999 + 1); }
  function makeCtx(g, Lx, lvl, seed) {
    return { g, L: Lx, lvl: Math.min(3, Math.max(1, +lvl || 2)), seed: seed || newSeed(), task: TASK, done: null, cfg: {} };
  }

  // ⚙️ בדיוק: הגדרות מדויקות (כרגע רק בתפזורת). נשמרות לפעם הבאה, עד שבוחרים רמה מוכנה
  function cfgDialog(g, ctx, ok) {
    const d = K.dialog(`<h3>⚙️ ${esc(g.name)}: בדיוק כמו שאני רוצה</h3><p class="small muted">מה שלא ממלאים נקבע לפי הרמה (${['קל', 'בינוני', 'קשה'][ctx.lvl - 1]}).</p>${g.form(ctx.cfg, ctx.lvl)}
      <p class="small muted">מילה שארוכה יותר מהטבלה לא נכנסת, ומופיעה ליד הטבלה ברשימת "לא נכנסו".</p><div class="row" style="margin-top:12px"><button class="btn gold" data-ok>✓ לבנות כך</button><button class="btn ghost" data-lv>לפי הרמה</button><button class="btn ghost" data-no>ביטול</button></div>`);
    const end = c => { ctx.cfg = c; S.tfc = c; save(); d.close(); ok(); }; d.el.querySelector('.tfx').oninput = () => g.read(d.el, ctx.lvl);
    d.el.querySelector('[data-ok]').onclick = () => end(g.read(d.el, ctx.lvl)); d.el.querySelector('[data-lv]').onclick = () => end({}); d.el.querySelector('[data-no]').onclick = d.close;
  }

  // לדף עבודה: הרשימה עוברת דרך הדפדפן ל"מבחנים, דפי עבודה וכרטיסיות" (mivchanim.js, fromMaker)
  function toDaf(g, ctx) {
    try { localStorage.setItem('otzar_mivchanim_add', JSON.stringify({ at: Date.now(), g: g.id, t: ctx.L.t, lv: ctx.lvl, sd: ctx.seed, cfg: { ...(ctx.cfg || {}), ...(ctx.L.all && !(ctx.cfg || {}).mx ? { mx: ctx.L.items.length } : {}) }, all: !!ctx.L.all, ev: ctx.L.ev || (ctx.L.z ? ctx.L.items.map(x => x.c || x.w) : []), items: ctx.L.items.map(x => [x.w, x.c || '']) })); } catch (e) { return K.toast('אין מקום בדפדפן'); }
    if (!window.open('/kelim/mivchanim/', '_blank')) window.top.location.href = '/kelim/mivchanim/';
  }
  function play(g, ctx) {
    stopPlay();
    theme(themeOf(g.id));
    app.className = 'mk-play' + (TASK ? ' task' : '');
    app.style.setProperty('--gc', g.color);
    app.innerHTML = `
      <header class="k-head mk-head mk-pbar">
        ${TASK ? '' : `<button class="btn ghost sm" id="mk-back" title="חזרה ליוצר המשחקים">→ ${ONLY ? 'לבחירת רשימה' : 'לכל המשחקים'}</button>`}
        <h1><span>${g.icon} ${esc(g.name)}</span><small${ctx.L.m && g.mm !== false ? ' class="has-mm"' : ''}>${esc(ctx.L.t || '')}${ctx.L.m && g.mm !== false ? `<span class="mk-mm mk-mmhead" title="מראה מקום לכל הרשימה: כאן אפשר לחפש את התשובות">📖 ${esc(ctx.L.m)}</span>` : ''}</small></h1>
        <span class="mk-tools" id="mk-tools"></span>
        ${!TASK && hasMM(ctx.L) && g.mm !== false ? `<button class="btn ghost sm${MMOFF() ? '' : ' on'}" id="mk-mmbtn" title="להראות או להסתיר את מראי המקום ליד השאלות">📖</button>` : ''}
        ${TASK || g.levels === false ? '' : `<span class="seg mk-lvl">${['קל', 'בינוני', 'קשה'].map((x, i) => `<button data-v="${i + 1}" class="${ctx.lvl === i + 1 ? 'on' : ''}">${x}</button>`).join('')}</span>`}
        ${!TASK && g.cfg ? `<button class="btn ghost sm${ctx.cfg.n || ctx.cfg.dr || ctx.cfg.mx ? ' on' : ''}" id="mk-cfg" title="כמה משבצות, כמה מילים, ואילו כיוונים">⚙️ בדיוק</button>` : ''}
        <span id="mk-theme"></span>
        <button class="btn ghost sm ico" id="mk-ghelp" title="איך משחקים">❔</button>
        ${TASK ? '' : `<button class="btn ghost sm ico" id="mk-print" title="הדפסה">🖨️</button>
        ${window.OTZAR_OFF ? '' : '<button class="btn ghost sm ico" id="mk-daf" title="להוסיף לדף עבודה, למבחן או לחוברת">📄</button>'}
        <button class="btn ghost sm ico" id="mk-link" title="קישור למשחק הזה">🔗</button>
        ${g.task === false ? '' : '<button class="btn ghost sm" id="mk-task" title="לשלוח לתלמידים כמשימה">📤 משימה</button>'}
        <button class="btn ghost sm ico" id="mk-site" title="לשמור בחומרים שלי באתר">⭐</button>
        <button class="btn ghost sm ico" id="mk-file" title="שמירה כקובץ במחשב">💾</button>
        <button class="btn ghost sm ico" id="mk-send" title="שלח למנהל האתר: אולי יעלה לאתר">📨</button>`}
      </header>
      <main class="mk-stage" id="mk-stage"></main>`;
    $('mk-theme').appendChild(themeButton(g.id, () => { if (inst && inst.redraw) inst.redraw(); }));
    app.classList.toggle('mm-off', !TASK && MMOFF());
    if ($('mk-mmbtn')) $('mk-mmbtn').onclick = () => {
      const off = !MMOFF(); sessionStorage.setItem('mk_mm_off', off ? '1' : ''); app.classList.toggle('mm-off', off); $('mk-mmbtn').classList.toggle('on', !off);
      if (inst && inst.redraw) inst.redraw();
    };
    $('mk-ghelp').onclick = () => { const d = K.dialog(`<h3>❔ ${esc(g.name)}: איך משחקים</h3>${g.help(ctx)}<div class="row"><button class="btn gold" data-x>הבנתי</button></div>`); d.el.querySelector('[data-x]').onclick = d.close; };
    if (!TASK) {
      $('mk-back').onclick = () => { history.replaceState(null, '', location.pathname + (ONLY ? '?game=' + ONLY : '')); maker(); };
      if ($('mk-cfg')) $('mk-cfg').onclick = () => cfgDialog(g, ctx, () => play(g, ctx));
      $('mk-print').onclick = () => printDialog(g, ctx, inst && inst.state);
      if ($('mk-daf')) $('mk-daf').onclick = () => toDaf(g, ctx);
      $('mk-link').onclick = () => shareLink(g, ctx);
      if ($('mk-task')) $('mk-task').onclick = () => sendTask(g, ctx);
      $('mk-site').onclick = () => siteSave(g, ctx);
      $('mk-file').onclick = () => saveFile(ctx.L, g, ctx.lvl, ctx.cfg);
      $('mk-send').onclick = () => sendAdmin(g, ctx);
      app.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { ctx.lvl = +b.dataset.v; if (g.cfg) { ctx.cfg = {}; S.tfc = {}; save(); } ctx.seed = seedFor(g, ctx.L, ctx.lvl); play(g, ctx); });
    }
    ctx.done = stars => {
      confetti(110); K.snd.win();
      if (TASK && window.parent !== window) { try { window.parent.postMessage({ type: 'otzar-done', stars: stars || 3 }, location.origin); } catch (e) { /* לא בתוך האתר */ } }
    };
    ctx.tools = $('mk-tools');
    ctx.again = () => { ctx.seed = newSeed(); SEEDS[seedKey(g, ctx.L, ctx.lvl)] = ctx.seed; play(g, ctx); };
    inst = g.mount($('mk-stage'), ctx, g.build(ctx)) || {};
  }

  // חלון ניצחון בתוך המשחק
  function win(stage, title, sub, ctx, more) {
    const el = document.createElement('div');
    el.className = 'mk-win';
    el.innerHTML = `<div class="mk-wincard"><div class="mk-winstar">${'⭐'.repeat(more && more.stars || 3)}</div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}
      <div class="row" style="justify-content:center">${ctx.task ? '' : '<button class="btn gold" data-a="again">🔄 עוד פעם (ערבוב חדש)</button>'}<button class="btn ghost" data-a="close">סגירה</button></div></div>`;
    stage.appendChild(el);
    el.addEventListener('click', e => {
      const a = e.target.closest('[data-a]'); if (!a && e.target !== el) return;
      if (a && a.dataset.a === 'again') ctx.again(); else el.remove();
    });
  }

  /* ---------- כניסה ---------- */
  async function start() {
    let x = null;
    try {
      if (Q.get('x')) {
        const o = mixRead(Q.get('x'), Q.get('xs')); x = mixList(o.rows, o.seed);
        if (x && !TASK) { S.mix = o.rows; S.mixSeed = o.seed; S.mixOn = true; S.tab = 'bank'; selectList(x); }
      } else if (Q.get('b')) x = bankList(Q.get('b'), Q.get('l'));
      else if (Q.get('d')) x = await unpack(Q.get('d'));
    } catch (e) { x = null; }
    const pg = G[Q.get('play') || ''];
    if (x && pg) {
      const ctx = makeCtx(pg, x, Q.get('v') || x.lvl, +Q.get('s') || newSeed());
      ctx.cfg = { n: +Q.get('tn') || 0, dr: Q.get('td') || '', mx: +Q.get('tm') || 0 };
      ctx.lock = Q.get('k') || '';            // סוג נעול שהמורה בחר למשימה (למשל בתפזורת: w = רק מילים, c = רק הסברים)
      if (!TASK) L = x;
      return play(pg, ctx);
    }
    if (TASK) { app.innerHTML = '<div class="mk-empty" style="margin:40px auto">לא הצלחתי לפתוח את המשחק. בקשו מהמורה לשלוח את המשימה שוב.</div>'; return; }
    L = x || restore();
    if (x && x.src && x.src.d && x.items.length) {   // קישור עם רשימה של מישהו אחר: שומרים אותה אצלי
      const m = { id: 'r' + Date.now().toString(36), t: x.t || 'רשימה מקישור', items: x.items, p: x.p, m: x.m || '', all: !!x.all, lvl: 2, d: Date.now() };
      S.lists.unshift(m); selectList(mine(m)); S.tab = 'mine';
    }
    if (L && L.src && L.src.b) S.lvl = L.src.l;
    maker();
  }

  /* ---------- עזרים למשחקי שאלות ---------- */
  // פריטים בלי כפילויות
  const uniq = items => { const seen = {}; return items.filter(x => !seen[letters(x.w)] && (seen[letters(x.w)] = 1)); };
  // אפשרויות בחירה: התשובה ועוד n-1 מילים אחרות מהרשימה (דומות באורך אם אפשר)
  function choices(x, all, r, n) {
    const others = shuffle(all.filter(y => letters(y.w) !== letters(x.w)), r)
      .sort((a, b) => Math.abs(letters(a.w).length - letters(x.w).length) - Math.abs(letters(b.w).length - letters(x.w).length));
    return shuffle([x.w, ...others.slice(0, (n || 4) - 1).map(y => y.w)], r);
  }
  // קבוצות על הלוח
  const TEAMS = [['קבוצה א', '#2f80c9'], ['קבוצה ב', '#d1495b'], ['קבוצה ג', '#2f9e6e'], ['קבוצה ד', '#e0901a']];
  function teamsSeg(key, def) {
    const n = +sessionStorage.getItem(key) || def || 1;
    return { n, html: `<span class="seg" data-teams="${key}">${['לבד', '2 קבוצות', '3', '4'].map((x, i) => `<button data-t="${i + 1}" class="${n === i + 1 ? 'on' : ''}">${x}</button>`).join('')}</span>` };
  }
  function teamsBind(ctx) {
    const s = ctx.tools.querySelector('[data-teams]'); if (!s) return;
    s.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; sessionStorage.setItem(s.dataset.teams, b.dataset.t); ctx.again(); });
  }
  function winnerText(score, n) {
    const mx = Math.max(...score.slice(0, n)), w = TEAMS.filter((_, i) => i < n && score[i] === mx).map(t => t[0]);
    return w.length > 1 ? 'תיקו! ' + w.join(' ו') + ', עם ' + mx + ' נקודות' : 'ניצחה ' + w[0] + ' עם ' + mx + ' נקודות';
  }
  // בוחרים k פריטים מתוך רשימה מסודרת, מפוזרים לאורכה, בלי לשנות את הסדר
  function spread(arr, k) {
    if (arr.length <= k) return arr.slice();
    const out = []; for (let i = 0; i < k; i++) out.push(arr[Math.round(i * (arr.length - 1) / (k - 1))]);
    return out;
  }

  // כמה מילים נכנסות למשחק: לפי הרמה, או כל מה שהמורה בחר ב"כמה מאגרים"
  const many = (ctx, n, max) => ctx.L.all ? Math.min(ctx.L.items.length, max || MIXMAX) : n;

  return { add, start, many, mixList, mixRead, G, bankList, cur: () => inst, rng, shuffle, hash, letters, plain, keyLetter, TOFIN, FIN, ALEF, esc, win, confetti, newSeed, URLS,
    uniq, choices, TEAMS, teamsSeg, teamsBind, winnerText, spread, mm, hasMM };
})();
