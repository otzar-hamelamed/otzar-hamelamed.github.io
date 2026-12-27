// מנוע המבוך: בניית המבוך, המקומות של האותיות והחפצים, והציור בדו־ממד (למסך ולהדפסה).
// אותו מספר (seed) + אותה רמה = אותו מבוך בדיוק, ולכן הדף לתלמיד, דף הפתרון והמשימה תמיד מתאימים.
// בכל מבוך יש דרך אחת בלבד מההתחלה לסוף.
window.MV = (function () {
  'use strict';
  const D = [[1, 0], [0, 1], [-1, 0], [0, -1]];   // ימינה, למטה, שמאלה, למעלה (על המסך)
  const ALEF = 'אבגדהוזחטיכלמנסעפצקרשת';
  const LEVELS = [null,
    { c: 10, r: 7, name: 'קל', sub: 'א-ב', decoy: 0 },
    { c: 15, r: 10, name: 'בינוני', sub: 'ג-ד', decoy: 3 },
    { c: 21, r: 13, name: 'קשה', sub: 'ה-ו', decoy: 5 },
    { c: 28, r: 17, name: 'אלופים', sub: 'ז-ח', decoy: 7 }];

  // רקעים: רצפה, קיר (צבע, אור, קו), שביל, שמים
  const THEMES = {
    midbar: { n: 'מדבר', i: '🏜️', floor: '#f3e1b6', dot: '#e3c88f', wall: '#b98a52', top: '#ddb67f', edge: '#75501f', trail: '#c0392b', sky: '#bfe3f5', dash: '17 2.4' },
    yam: { n: 'ים', i: '🌊', floor: '#f6e8c3', dot: '#e6d09a', wall: '#1f7fb5', top: '#63bde8', edge: '#0f4f78', trail: '#d35400', sky: '#cdeefb', dash: '9 5' },
    gan: { n: 'גן ושדה', i: '🌻', floor: '#edf5d3', dot: '#d3e3a6', wall: '#3f8f3a', top: '#74c25f', edge: '#22591f', trail: '#c2185b', sky: '#c9ebff', dash: '1 9' },
    yaar: { n: 'יער', i: '🌲', floor: '#e2d3ab', dot: '#cdb985', wall: '#2f6b34', top: '#529a53', edge: '#17401b', trail: '#b23a1e', sky: '#d3ebd9', dash: '1 8' },
    layla: { n: 'לילה', i: '🌙', floor: '#2c3a66', dot: '#3f5088', wall: '#8493cb', top: '#b9c4ee', edge: '#0e1634', trail: '#ffd84d', sky: '#111a3c', dash: '17 2.4', dark: true },
    har: { n: 'הרים', i: '⛰️', floor: '#ebe5da', dot: '#d5ccbb', wall: '#8d8272', top: '#b9ad98', edge: '#4f4639', trail: '#1f6fb2', sky: '#d5e6f0', dash: '21 2.6' },
    ir: { n: 'עיר', i: '🏘️', floor: '#f2eadb', dot: '#dccfb6', wall: '#b5573c', top: '#dc8a6b', edge: '#6e2c1a', trail: '#1c6e8c', sky: '#cfe8f7', dash: '11 2.4' },
    kodesh: { n: 'זהב וארגמן', i: '✨', floor: '#faf2e6', dot: '#ead8b8', wall: '#c2912c', top: '#f0cd6b', edge: '#744f0c', trail: '#8a2346', sky: '#f6e7cc', dash: '25 2.4' }
  };

  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* ---------- בניית המבוך ----------
     o: { lvl, seed, ladder, collect: 'l' | 'o' | 'n', word, objs: [סמלים], n, decoys } */
  function build(o) {
    const lv = LEVELS[o.lvl] || LEVELS[2], W = lv.c, H = lv.r, r = rng(o.seed), N = W * H;
    const id = (x, y) => y * W + x, X = i => i % W, Y = i => (i - i % W) / W;
    const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    // עם סולם: חומה מפותלת מחלקת את המבוך לשניים (מימין ההתחלה, משמאל הסוף), והסולם הוא המעבר היחיד
    const div = [];
    if (o.ladder) { let d = Math.round(W / 2) + (r() < .5 ? 0 : 1); for (let y = 0; y < H; y++) { div.push(d); const k = r(); d = Math.max(3, Math.min(W - 3, d + (k < .36 ? -1 : k > .64 ? 1 : 0))); } }
    const side = i => o.ladder ? (X(i) >= div[Y(i)] ? 1 : 0) : 1;
    const open = new Uint8Array(N), seen = new Uint8Array(N);
    const carve = from => {
      const st = [from]; seen[from] = 1;
      while (st.length) {
        // לרוב ממשיכים מהסוף (מסדרונות ארוכים), ולפעמים מהאמצע (יותר הסתעפויות)
        const k = r() < .86 ? st.length - 1 : Math.floor(r() * st.length), i = st[k];
        const op = [0, 1, 2, 3].filter(d => { const x = X(i) + D[d][0], y = Y(i) + D[d][1]; return inside(x, y) && !seen[id(x, y)] && side(id(x, y)) === side(i); });
        if (!op.length) { st.splice(k, 1); continue; }
        const d = op[Math.floor(r() * op.length)], j = id(X(i) + D[d][0], Y(i) + D[d][1]);
        open[i] |= 1 << d; open[j] |= 1 << (d + 2) % 4; seen[j] = 1; st.push(j);
      }
    };
    let ladder = null;
    carve(id(W - 1, Math.floor(r() * H)));
    if (o.ladder) {
      carve(id(0, Math.floor(r() * H)));
      const y = 1 + Math.floor(r() * (H - 2));
      ladder = { a: id(div[y], y), b: id(div[y] - 1, y), d: 2 };
    }
    const next = (i, d) => {
      if (open[i] & 1 << d) return id(X(i) + D[d][0], Y(i) + D[d][1]);
      if (ladder && i === ladder.a && d === 2) return ladder.b;
      if (ladder && i === ladder.b && d === 0) return ladder.a;
      return -1;
    };
    const dist = from => {
      const ds = new Int32Array(N).fill(-1), pr = new Int32Array(N).fill(-1), q = [from]; ds[from] = 0;
      for (let k = 0; k < q.length; k++) for (let d = 0; d < 4; d++) { const j = next(q[k], d); if (j >= 0 && ds[j] < 0) { ds[j] = ds[q[k]] + 1; pr[j] = q[k]; q.push(j); } }
      return { ds, pr };
    };
    const far = (ds, x) => { let b = -1; for (let y = 0; y < H; y++) if (b < 0 || ds[id(x, y)] > ds[b]) b = id(x, y); return b; };
    let start, end;
    if (ladder) { const q = dist(ladder.a).ds; start = far(q, W - 1); end = far(q, 0); }
    else { start = id(W - 1, Math.floor(r() * H)); end = far(dist(start).ds, 0); start = far(dist(end).ds, W - 1); }
    const fromEnd = dist(end), path = [start];
    while (path[path.length - 1] !== end) path.push(fromEnd.pr[path[path.length - 1]]);

    /* מה אוספים בדרך */
    const on = {}; path.forEach((c, k) => { on[c] = k; });
    const taken = {}; [start, end].concat(ladder ? [ladder.a, ladder.b] : []).forEach(c => { taken[c] = 1; });
    const deg = i => [0, 1, 2, 3].filter(d => next(i, d) >= 0).length;
    const ends = shuffle(Array.from({ length: N }, (_, i) => i).filter(i => deg(i) === 1 && on[i] == null && !taken[i]), r);
    const items = [];
    const onPath = n => {   // n מקומות בדרך הנכונה, במרחקים שווים
      const out = [], free = path.filter(c => !taken[c]);
      for (let k = 0; k < n && k < free.length; k++) out.push(free[Math.min(free.length - 1, Math.round((k + .7) * free.length / (n + .4)))]);
      for (let k = 1; k < out.length; k++) if (free.indexOf(out[k]) <= free.indexOf(out[k - 1])) out[k] = free[Math.min(free.length - 1, free.indexOf(out[k - 1]) + 1)];
      return out;
    };
    if (o.collect === 'l' && o.word) {
      // אותיות המילה נמצאות על הדרך הנכונה, לפי הסדר. אותיות מבלבלות: בקצוות של דרכים ללא מוצא
      const w = [...o.word];
      onPath(w.length).forEach((c, k) => { items.push({ c, ch: w[k], k, ok: true }); taken[c] = 1; });
      const other = shuffle([...ALEF].filter(ch => !w.map(base).includes(ch)), r);
      const nd = o.decoys === false ? 0 : o.decoys ? Math.max(3, lv.decoy) : lv.decoy;
      ends.slice(0, nd).forEach((c, k) => items.push({ c, ch: other[k % other.length], ok: false }));
    } else if (o.collect === 'o' && (o.objs || []).length) {
      const n = Math.max(1, Math.min(12, o.n || 3));
      let cells = ends.slice(0, Math.round(n * .6)); cells.forEach(c => { taken[c] = 1; });
      cells = cells.concat(onPath(n - cells.length));
      const rest = shuffle(Array.from({ length: N }, (_, i) => i).filter(i => !taken[i] && !cells.includes(i)), r);
      cells = [...new Set(cells)]; while (cells.length < n) cells.push(rest.pop());
      shuffle(cells, r).forEach((c, k) => items.push({ c, s: o.objs[k % o.objs.length], k, ok: true }));
    }
    return { W, H, N, X, Y, id, open, next, dist, side, start, end, path, ladder, items, lvl: o.lvl, seed: o.seed };
  }
  const FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  function base(ch) { return FIN[ch] || ch; }

  /* ---------- סמלים ---------- */
  const SM = () => (window.SMALIM || { s: {}, order: [] });
  const cache = {};
  const enc = s => 'data:image/svg+xml,' + encodeURIComponent(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // סמל: שם מהמאגר, או סימן שהמורה הקליד בעצמו ("*🚂")
  function symUrl(k) {
    if (cache[k]) return cache[k];
    const own = /^\*/.test(k || ''), x = SM().s[k];
    const body = own ? `<text x="0" y="8" font-size="${[...k.slice(1)].length > 2 ? 62 : 128}" text-anchor="middle" dominant-baseline="central" font-family="Assistant,Arial,sans-serif" font-weight="800" fill="#5a3414">${esc(k.slice(1))}</text>` : x ? x[2] : '<circle r="60" fill="#e6cc85" stroke="#5a3414" stroke-width="6"/>';
    return cache[k] = enc(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="-104 -108 208 208">${body}</svg>`);
  }
  const symName = k => /^\*/.test(k || '') ? k.slice(1) : (SM().s[k] || [''])[0];

  /* ---------- מבוך אחד: ניקוי הנתונים, מהמאגר, מקישור, מקובץ או מהמורה (גם בדפי העבודה, mivchanim-mavoch.js) ---------- */
  const isSym = k => /^\*/.test(k || '') ? [...k].length > 1 : !!SM().s[k];
  const str = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
  const letters = w => String(w || '').replace(/[֑-ׇ]/g, '').replace(/[^א-ת]/g, '').slice(0, 14);
  function clean(x, src) {
    const o = (Array.isArray(x.o) ? x.o : String(x.o || '').split(',')).map(k => String(k).trim()).filter(isSym).slice(0, 6);
    const z = { t: str(x.t, 70), s: isSym(x.s) ? x.s : 'bayit', sl: str(x.sl, 24), e: isSym(x.e) ? x.e : 'sefer', el: str(x.el, 24), st: str(x.st, 600), w: str(x.w, 30), q: str(x.q, 200), o, n: Math.max(1, Math.min(12, +x.n || 5)), ol: str(x.ol, 30),
      r: str(x.r, 400), m: str(x.m, 80), v: str(x.v, 400), th: THEMES[x.th] ? x.th : 'midbar', c: /^[lon]$/.test(x.c) ? x.c : '', L: x.L ? 1 : 0, src };
    if (!isSym(z.s)) z.s = SM().order.length ? Object.keys(SM().s)[0] : ''; if (!isSym(z.e)) z.e = Object.keys(SM().s)[1] || z.s;
    z.c = okColl(z, z.c) ? z.c : okColl(z, 'l') ? 'l' : okColl(z, 'o') ? 'o' : 'n';
    return z;
  }
  const okColl = (z, c) => c === 'l' ? letters(z.w).length > 1 : c === 'o' ? z.o.length > 0 : c === 'n';
  // מה עושים בדרך, במילים
  function todo(z, c, print) {
    const a = [];
    if (c.c === 'l') a.push(print ? 'כתבו למטה, לפי הסדר, את האותיות שבדרך הנכונה. מהן תצא התשובה.' : 'בדרך אוספים אותיות, ומהן יוצאת תשובה לשאלה.');
    if (c.c === 'o') a.push(`אוספים בדרך: ${esc(z.ol || 'חפצים')}${z.n > 1 ? ' (' + z.n + ')' : ''}. ` + (print ? 'עוברים דרך כולם, ומסמנים כל אחד למטה.' : 'רק אחרי שאוספים הכל אפשר לסיים.'));
    if (c.L) a.push('באמצע יש חומה, ורק דרך הסולם עוברים אותה.');
    return a;
  }

  /* ---------- הציור בדו־ממד ----------
     o: { th, T (לאורך: הדף או הטלפון), print, s, sl, e, el, solution, plain } → { svg, u, P(c) = מרכז התא, W, H } */
  const U = 40;
  function draw(m, o) {
    const t = o.print ? { floor: '#fff', dot: '#fff', wall: '#000', top: '#000', edge: '#000', trail: '#c0392b' } : THEMES[o.th] || THEMES.midbar;
    const T = !!o.T, cw = T ? m.H : m.W, ch = T ? m.W : m.H, big = o.plain ? 0 : Math.max(2.4, Math.min(5.2, cw / (T ? 4.2 : 5)));
    const mx = T ? .35 : big + .25, my = T ? big + .55 : .35;
    const vw = (cw + 2 * mx) * U, vh = (ch + 2 * my) * U;
    // תא → מקום על המסך. לאורך: ההתחלה למעלה והסוף למטה
    const map = (x, y) => T ? [y, m.W - x] : [x, y];
    const pt = (x, y) => { const [a, b] = map(x, y); return [(mx + a) * U, (my + b) * U]; };
    const P = c => pt(m.X(c) + .5, m.Y(c) + .5);
    const f = n => Math.round(n * 10) / 10, line = (x0, y0, x1, y1) => { const a = pt(x0, y0), b = pt(x1, y1); return `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`; };
    // קירות: קטעים ארוכים ככל האפשר. big = החומה שהסולם עובר מעליה
    let walls = '', fence = '';
    const wallH = (x, y) => {   // קיר מעל התא (x,y)
      if (y === 0 || y === m.H) return 1;
      const a = m.id(x, y - 1), b = m.id(x, y); return m.open[b] & 8 ? 0 : m.side(a) !== m.side(b) ? 2 : 1;
    };
    const wallV = (x, y) => {   // קיר משמאל לתא (x,y)
      if (x === 0) return m.id(0, y) === m.end ? 0 : 1;
      if (x === m.W) return m.id(m.W - 1, y) === m.start ? 0 : 1;
      const a = m.id(x - 1, y), b = m.id(x, y); return m.open[b] & 4 ? 0 : m.side(a) !== m.side(b) ? 2 : 1;
    };
    const runs = (n, k, get, put) => { for (let i = 0; i <= n; i++) { let s = 0, v = 0; for (let j = 0; j <= k; j++) { const w = j < k ? get(i, j) : 0; if (w !== v) { if (v) put(i, s, j, v); s = j; v = w; } } } };
    runs(m.H, m.W, (y, x) => wallH(x, y), (y, a, b, v) => { const d = line(a, y, b, y); if (v === 2) fence += d; else walls += d; });
    runs(m.W, m.H, (x, y) => wallV(x, y), (x, a, b, v) => { const d = line(x, a, x, b); if (v === 2) fence += d; else walls += d; });
    const p0 = pt(0, 0), p1 = pt(m.W, m.H), fx = Math.min(p0[0], p1[0]), fy = Math.min(p0[1], p1[1]), fw = cw * U, fh = ch * U;
    const uid = 'mv' + Math.random().toString(36).slice(2, 7);
    const st = (d, c, w, e) => d ? `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e || ''}/>` : '';
    let s = `<svg xmlns="http://www.w3.org/2000/svg" class="mv-svg" viewBox="0 0 ${f(vw)} ${f(vh)}" direction="ltr">`;
    if (!o.print) {
      s += `<defs><pattern id="${uid}" width="${U}" height="${U}" patternUnits="userSpaceOnUse"><rect width="${U}" height="${U}" fill="${t.floor}"/><circle cx="9" cy="12" r="2.4" fill="${t.dot}"/><circle cx="29" cy="27" r="3" fill="${t.dot}"/><circle cx="21" cy="6" r="1.5" fill="${t.dot}"/></pattern></defs>`;
      s += `<rect x="${f(fx)}" y="${f(fy)}" width="${fw}" height="${fh}" rx="6" fill="url(#${uid})"/>`;
    }
    // היציאה והכניסה: רצועת שביל החוצה, אל הציורים הגדולים
    const S = pt(m.W, m.Y(m.start) + .5), E = pt(0, m.Y(m.end) + .5);
    const lim = (v, len, h) => Math.max(h, Math.min(len - h, v)), bs = big * U * .92;
    const sp = T ? [lim(S[0], vw, bs / 2 + 4), S[1] - big * U / 2 - 4] : [S[0] + big * U / 2 + 5, lim(S[1], vh, bs / 2 + big * 6)];
    const ep = T ? [lim(E[0], vw, bs / 2 + 4), E[1] + big * U / 2 + 4] : [E[0] - big * U / 2 - 5, lim(E[1], vh, bs / 2 + big * 6)];
    s += '<g class="mv-trail"></g>';
    if (o.solution) s += st('M' + m.path.map(c => P(c).map(f).join(' ')).join('L'), o.print ? '#d33' : t.trail, o.print ? 7 : 9, `opacity="${o.print ? .55 : .75}" ${o.print ? '' : 'class="mv-sol"'}`);
    if (o.print) s += st(walls, '#000', 4.4) + st(fence, '#000', 10) + st(fence, '#bbb', 4.6);
    else {
      s += st(walls + fence, 'rgba(0,0,0,.2)', 11, 'transform="translate(3 4)"');
      s += st(walls, t.edge, 11.5) + st(walls, t.wall, 8.4) + st(walls, t.top, 5, `stroke-dasharray="${t.dash}"${/^1 /.test(t.dash) ? '' : ' style="stroke-linecap:butt"'}`);
      s += st(fence, '#3d3328', 17) + st(fence, '#8b7a63', 13) + st(fence, '#b9a88c', 9, 'stroke-dasharray="15 3" style="stroke-linecap:butt"');
    }
    if (m.ladder) {
      const a = P(m.ladder.a), b = P(m.ladder.b), vx = b[0] - a[0], vy = b[1] - a[1], q = .44, L = [a[0] + vx * (.5 - q), a[1] + vy * (.5 - q)], M = [a[0] + vx * (.5 + q), a[1] + vy * (.5 + q)];
      const nx = vy ? 9 : 0, ny = vx ? 9 : 0, rails = `M${f(L[0] - nx)} ${f(L[1] - ny)}L${f(M[0] - nx)} ${f(M[1] - ny)}M${f(L[0] + nx)} ${f(L[1] + ny)}L${f(M[0] + nx)} ${f(M[1] + ny)}`;
      let rungs = ''; for (let k = 0; k < 5; k++) { const z = .1 + k * .2, x = L[0] + (M[0] - L[0]) * z, y = L[1] + (M[1] - L[1]) * z; rungs += `M${f(x - nx)} ${f(y - ny)}L${f(x + nx)} ${f(y + ny)}`; }
      s += st(rails + rungs, o.print ? '#fff' : 'rgba(0,0,0,.35)', o.print ? 9 : 8) + st(rungs, o.print ? '#000' : '#c98d3f', 3.6) + st(rails, o.print ? '#000' : '#8a5520', 4.4);
    }
    if (!o.plain) {
      const lab = (p, txt, up) => { txt = esc(txt || ''); const n = [...(txt)].length, fs = Math.min(big * U * .19, big * U * 1.75 / Math.max(5, n)); return txt ? `<text x="${f(p[0])}" y="${f(p[1])}" text-anchor="middle" direction="rtl" font-family="Assistant,Arial,sans-serif" font-weight="800" font-size="${f(fs)}" fill="${o.print ? '#000' : '#3a2210'}">${txt}</text>` : ''; };
      const pic = (p, k, cls) => `<image class="${cls}" href="${symUrl(k)}" x="${f(p[0] - bs / 2)}" y="${f(p[1] - bs / 2)}" width="${f(bs)}" height="${f(bs)}"/>`;
      s += pic(sp, o.s, 'mv-big mv-bs') + pic(ep, o.e, 'mv-big mv-be');
      if (T) s += lab([sp[0] + (sp[0] > vw / 2 ? -1 : 1) * bs * .95, sp[1] + 5], o.sl) + lab([ep[0] + (ep[0] > vw / 2 ? -1 : 1) * bs * .95, ep[1] + 5], o.el);
      else s += lab([sp[0], sp[1] + bs / 2 + big * 4.4], o.sl) + lab([ep[0], ep[1] + bs / 2 + big * 4.4], o.el);
    }
    s += '<g class="mv-items">' + m.items.map((it, k) => {
      const [x, y] = P(it.c);
      return `<g class="mv-item" data-k="${k}">` + (it.ch ? `<circle cx="${f(x)}" cy="${f(y)}" r="14" fill="${o.print ? '#fff' : '#ffe9a6'}" stroke="${o.print ? '#000' : '#8f6410'}" stroke-width="${o.print ? 1.6 : 2.4}"/><text x="${f(x)}" y="${f(y + 7)}" text-anchor="middle" font-family="'Frank Ruhl Libre',serif" font-weight="900" font-size="21" fill="${o.print ? '#000' : '#4a2c08'}">${it.ch}</text>`
        : `${o.print ? '' : `<circle cx="${f(x)}" cy="${f(y)}" r="16.5" fill="rgba(255,255,255,.72)"/>`}<image href="${symUrl(it.s)}" x="${f(x - 15.5)}" y="${f(y - 15.5)}" width="31" height="31"/>`) + '</g>';
    }).join('') + '</g>';
    s += '<g class="mv-tok"></g></svg>';
    return { svg: s, U, P, map, vw, vh, T, toCell(px, py) {   // נקודה בציור → תא
      const a = px / U - mx, b = py / U - my, x = Math.floor(T ? m.W - b : a), y = Math.floor(T ? a : b); return x >= 0 && y >= 0 && x < m.W && y < m.H ? m.id(x, y) : -1;
    } };
  }
  // כיוון על המסך → כיוון במבוך (כשהציור לאורך, הכיוונים מתחלפים)
  const dirOf = (d, T) => { if (!T) return d; const [a, b] = D[d]; const x = -b, y = a; return D.findIndex(v => v[0] === x && v[1] === y); };

  return { D, LEVELS, THEMES, rng, shuffle, build, draw, dirOf, symUrl, symName, base, ALEF, esc, isSym, letters, clean, okColl, todo };
})();
