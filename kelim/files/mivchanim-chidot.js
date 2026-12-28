// החידות החווייתיות של "מבחנים, דפי עבודה וכרטיסיות": מבוך תשובות, מילה סודית, ציור נסתר, תעלומה, קווים ואותיות וחידות חשבון. וגם הבדיחות.
// כולן חלק מסוג game (mivchanim-sheelot.js). תוכן החידה: q.pairs = [[מילה, הסבר]], או תרגילי חשבון לפי כיתה (q.cl = 1 עד 8).
// אותה שאלה ואותו נוסח = אותה חידה (אקראי קבוע לפי q.sd), ולכן דף התשובות תמיד מתאים לדף התלמיד.
// MVX.html[משחק](שאלה, נוסח, פתרון?)   MVX.lack(שאלה)   MVX.answer(שאלה, נוסח)   MVX.JOKES   MVX.KINDS   MVX.fun(מאגר, אפשרויות)
// צריך לפניו: klei.js, mivchanim-sheelot.js, mivchanim-mischak.js
window.MVX = (function () {
  'use strict';
  const { esc } = K, S = MVS, cache = new Map();
  const R = (q, v) => M.rng((q.sd || 1) + (v || 0) * 7919), int = (r, a, b) => a + Math.floor(r() * (b - a + 1)), one = (r, a) => a[Math.floor(r() * a.length)];
  // כשהמילים מנוקדות, גם המילים הקבועות של החידה מנוקדות
  const nq = (q, a, b) => /[\u05b0-\u05bc]{1}/.test(q.pairs.map(p => p[0] + p[1]).join('')) ? b : a;
  const L = w => M.letters(w), ltr = s => `<span class="lr" dir="ltr">${esc(s)}</span>`, gapRe = /_{2,}/;
  // המשחק אף פעם לא רחב מהדף: W = הרוחב שלו ב-em, והאותיות קטנות לפי המקום (‎.gm הוא container)
  const fit = (h, W) => `<div class="gw" style="font-size:min(1em,calc(100cqw / ${W.toFixed(1)}))">${h}</div>`;
  const memo = (q, v, f) => { const k = JSON.stringify([q.g, q.id, q.pairs, q.lv, q.sd, q.s, q.x, q.n, q.mx, q.cl, q.op, q.up, q.kd, q.pic, v]); if (cache.has(k)) return cache.get(k); if (cache.size > 60) cache.clear(); const x = f(); cache.set(k, x); return x; };

  /* ===================================================================
     חשבון: תרגילים לפי כיתה
     =================================================================== */
  // up = עד איזה מספר, f = [הגורם הראשון עד, הגורם השני עד], ops = הפעולות: a חיבור, s חיסור, m כפל, d חילוק, o סדר פעולות
  const CLS = { 1: { up: 20, f: [5, 5], ops: 'as' }, 2: { up: 100, f: [10, 5], ops: 'as' }, 3: { up: 100, f: [10, 10], ops: 'asmd' }, 4: { up: 500, f: [12, 12], ops: 'asmd' }, 5: { up: 1000, f: [25, 9], ops: 'asmd' }, 6: { up: 2000, f: [40, 12], ops: 'asmdo' }, 7: { up: 2000, f: [60, 15], ops: 'asmdo' }, 8: { up: 5000, f: [90, 20], ops: 'asmdo' } };
  const OPS = { a: 'חיבור', s: 'חיסור', m: 'כפל', d: 'חילוק', o: 'סדר פעולות' }, KITOT = { 1: 'א', 2: 'ב', 3: 'ג', 4: 'ד', 5: 'ה', 6: 'ו', 7: 'ז', 8: 'ח' };
  const cls = q => { const c = CLS[q.cl] || CLS[3]; return { up: q.up > 4 ? q.up : c.up, f: c.f, ops: [...(q.op || c.ops)].filter(k => OPS[k]).join('') || 'a', cl: q.cl || 3 }; };
  function ex(c, r) {
    const [A, B] = c.f;
    for (let t = 0; t < 60; t++) {
      const k = one(r, c.ops); let a, b, d, x;
      if (k === 'a') { a = int(r, 1, c.up - 1); b = int(r, 1, c.up - a); x = [`${a} + ${b}`, a + b]; }
      else if (k === 's') { a = int(r, 2, c.up); b = int(r, 1, a - 1); x = [`${a} - ${b}`, a - b]; }
      else if (k === 'm') { a = int(r, c.cl > 2 ? 2 : 1, A); b = int(r, c.cl > 2 ? 2 : 1, B); x = r() < .5 ? [`${a} × ${b}`, a * b] : [`${b} × ${a}`, a * b]; }
      else if (k === 'd') { a = int(r, c.cl > 3 ? 2 : 1, A); b = int(r, 2, B); x = [`${a * b} : ${b}`, a]; if (a * b > c.up) continue; }
      else { a = int(r, 2, 12); b = int(r, 2, 10); d = int(r, 2, 9); x = c.cl > 6 && r() < .35 ? [`${a}² + ${b}`, a * a + b] : r() < .5 ? [`(${a} + ${b}) × ${d}`, (a + b) * d] : [`${a} + ${b} × ${d}`, a + b * d]; }
      if (x[1] <= c.up && x[1] > 0) return x;
    }
    return ['1 + 1', 2];
  }
  // מאגר תרגילים, מקובץ לפי התוצאה: { תוצאה: [תרגילים] }
  function pool(c, r, n) { const P = {}; for (let i = 0; i < n; i++) { const [t, x] = ex(c, r); (P[x] = P[x] || []).includes(t) || P[x].push(t); } return P; }
  // תוצאה שקרובה לנכונה (טעות של אחד, של עשר, או היפוך ספרות), ולא מספר אקראי
  function near(x, r, up) { const s = String(x), F = M.shuffle([x + 1, x - 1, x + 10, x - 10, x + 2, x - 2, s.length === 2 && s[0] !== s[1] && s[1] !== '0' ? +(s[1] + s[0]) : x + 3], r).filter(y => y > 0 && y !== x && (y <= up + 10)); return F[0] || x + 1; }
  const uniqEx = (c, r, n) => { const T = new Set(), V = new Set(), out = []; for (let i = 0; i < 4000 && out.length < n; i++) { const e = ex(c, r); if (T.has(e[0]) || V.has(e[1])) continue; T.add(e[0]); V.add(e[1]); out.push(e); } return out; };

  /* ---------- מילים: זוג → משפט ---------- */
  const clue = c => c.trim(), sent = (w, c) => gapRe.test(c) ? c.replace(gapRe, w) : `${w}: ${c}`;
  const good = q => { const seen = {}; return q.pairs.filter(p => L(p[0]).length > 1 && p[1].trim() && !seen[L(p[0])] && (seen[L(p[0])] = 1)); };
  // המילים האחרות, מהקרובה ביותר באורך: מסיחים שנראים אפשריים
  const close = (p, P, r) => M.shuffle(P.filter(x => x !== p && x[1] !== p[1]), r).sort((a, b) => Math.abs(L(a[0]).length - L(p[0]).length) - Math.abs(L(b[0]).length - L(p[0]).length));
  const secret = (q, d) => q.s.trim() || d || 'כל הכבוד';

  /* ===================================================================
     🌀 מבוך תשובות: רק דרך המשפטים הנכונים אפשר להגיע ליציאה
     =================================================================== */
  // כל המסלולים מהכניסה ליציאה דרך המשבצות הנכונות. חייב לצאת בדיוק אחד
  function paths(on, w, h) { let n = 0; const seen = new Set(), go = (y, x) => { const k = y * w + x; if (y < 0 || x < 0 || y >= h || x >= w || !on.has(k) || seen.has(k) || n > 1) return; if (k === w * h - 1) { n++; return; } seen.add(k); [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(d => go(y + d[0], x + d[1])); seen.delete(k); }; go(0, 0); return n; }
  function route(w, h, max, r) {
    let best = null;
    for (let t = 0; t < 260; t++) {
      const P = [0], on = new Set([0]); let ok = false;
      while (P.length < max) {
        const k = P[P.length - 1], y = Math.floor(k / w), x = k % w, nb = (a, b) => [[0, 1], [1, 0], [0, -1], [-1, 0]].map(d => [a + d[0], b + d[1]]).filter(([c, d]) => c >= 0 && d >= 0 && c < h && d < w).map(([c, d]) => c * w + d);
        // המשבצת הבאה לא נוגעת באף משבצת קודמת, חוץ מזו שלפניה: כך אין קיצורי דרך
        const O = nb(y, x).filter(z => !on.has(z) && nb(Math.floor(z / w), z % w).filter(e => on.has(e)).length === 1); if (!O.length) break;
        const z = one(r, O); P.push(z); on.add(z); if (z === w * h - 1) { ok = true; break; }
      }
      if (ok && (!best || P.length > best.length)) best = P; if (best && best.length > Math.min(max, w + h + 3)) break;
    }
    return best || Array.from({ length: w }, (_, i) => i).concat(Array.from({ length: h - 1 }, (_, i) => (i + 2) * w - 1));
  }
  const wrongList = q => q.x.split(/[\n,]/).map(x => x.trim()).filter(Boolean);
  const mavoch = (q, v) => memo(q, v, () => {
    const r = R(q, v), X = wrongList(q), byX = !q.cl && X.length > 2, mult = q.cl && q.kd === 'kfl' ? int(r, 2, q.cl < 3 ? 5 : 9) : 0, c = q.cl && cls(q), T = byX ? M.shuffle([...new Set(q.pairs.map(p => p[0]))], r) : q.cl ? null : M.shuffle(good(q), r);
    let w = q.n > 2 ? Math.min(7, q.n) : q.cl ? [5, 6, 7][(q.lv || 1) - 1] : byX ? 5 : 4; while (T && w > 3 && w * 2 > T.length) w--; const h = w + 1, P = route(w, h, Math.min(T ? Math.max(T.length, 2 * w) : 99, Math.ceil(w * h * .62)), r), on = new Set(P), cells = [];
    let good1, bad1;
    if (mult) { const top = Math.max(12, Math.min(40, Math.floor(c.up / mult))), G = M.shuffle(Array.from({ length: top }, (_, i) => (i + 1) * mult), r); let i = 0; good1 = () => String(G[i++ % G.length]); bad1 = () => { let x; do { x = int(r, 2, top * mult); } while (x % mult === 0); return String(x); }; }
    else if (q.cl) { const E = uniqEx(c, r, w * h); let i = 0; const nx = () => E[i++ % E.length]; good1 = () => { const e = nx(); return `${e[0]} = ${e[1]}`; }; bad1 = () => { const e = nx(); return `${e[0]} = ${near(e[1], r, c.up)}`; }; }
    else if (byX) { const B = M.shuffle(X, r); let i = 0, j = 0; good1 = () => T[i++ % T.length]; bad1 = () => B[j++ % B.length]; }
    else { const used = new Set(); let i = 0, j = 0; good1 = () => { const p = T[i++ % T.length]; return sent(p[0], p[1]); }; bad1 = () => { for (let t = 0; t < T.length * 6; t++) { const p = T[j++ % T.length], o = close(p, T, r)[Math.min(T.length - 2, int(r, 0, 3))]; if (!o) continue; const s = sent(o[0], p[1]); if (!used.has(s)) { used.add(s); return s; } } const p = T[j++ % T.length]; return sent(close(p, T, r)[0][0], p[1]); }; }
    P.forEach(k => { cells[k] = good1(); }); for (let k = 0; k < w * h; k++) if (!on.has(k)) cells[k] = bad1();
    return { w, h, P, on, cells, mult, ok: paths(on, w, h) === 1, num: !!q.cl, short: Math.max(...cells.map(x => S.strip(x).length)) < 14 };
  });
  function hMavoch(q, v, sol) {
    const s = mavoch(q, v), W = s.num || s.short ? 5.6 : 7.7;
    return fit(`<div class="mz"><div class="io">▼ ${nq(q, 'כניסה', 'כְּנִיסָה')}</div><table style="--c:${W}em;--r:${s.num || s.short ? 2.5 : 5.1}em">${Array.from({ length: s.h }, (_, y) => `<tr>${Array.from({ length: s.w }, (_, x) => { const k = y * s.w + x; return `<td class="${sol && s.on.has(k) ? 'on' : ''}${s.num || s.short ? ' b' : ''}">${s.num ? ltr(s.cells[k]) : `<span>${esc(s.cells[k])}</span>`}</td>`; }).join('')}</tr>`).join('')}</table><div class="io e">${nq(q, 'יציאה', 'יְצִיאָה')} ▼</div></div>`, W * s.w + .6);
  }

  /* ===================================================================
     🔑 מילה סודית: האותיות הממוספרות שבתשובות הן מילה, משפט או סוף של בדיחה
     =================================================================== */
  const FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' }, base = ch => FIN[ch] || ch;
  // המשבצות של המשפט הסודי. num(אות) → המספר שמתחת, או '' אם האות כבר כתובה
  const boxes = (text, num, sol, top) => `<div class="sb">${S.strip(text).trim().split(/\s+/).map(w => `<span class="w">${[...w].map(ch => /[א-תA-Za-z]/.test(ch) ? (n => `<span class="l">${top ? `<small dir="ltr">${n === '' ? '' : esc(top(ch))}</small>` : ''}<i>${sol || n === '' ? esc(ch) : ''}</i>${top ? '' : `<b>${n}</b>`}</span>`)(num ? num(ch) : ' ') : `<span class="p">${esc(ch)}</span>`).join('')}</span>`).join('')}</div>`;
  const sod = (q, v) => memo(q, v, () => {
    const r = R(q, v), text = secret(q), need = [...new Set([...S.strip(text)].map(base).filter(c => /[א-ת]/.test(c)))];
    if (q.cl) {
      const c = cls(q), P = pool(c, r, 2600), V = M.shuffle(Object.keys(P), r).sort((a, b) => Math.min(5, P[b].length) - Math.min(5, P[a].length)), key = {}, use = {}; need.forEach((ch, i) => { key[ch] = V[i]; });
      const rest = M.shuffle([...M.ALEF].filter(ch => !need.includes(ch)), r).slice(0, Math.min(6, Math.max(0, V.length - need.length))); rest.forEach((ch, i) => { key[ch] = V[need.length + i]; });
      return { text, key, top: ch => { const b = base(ch), l = P[key[b]] || ['']; use[b] = (use[b] || 0) + 1; return l[(use[b] - 1) % l.length]; }, reset: () => { need.forEach(ch => { use[ch] = 0; }); } };
    }
    // בוחרים מילים שמכסות כמה שיותר מהאותיות של הסוד, ומוסיפים עד הכמות שהמורה ביקש
    const all = M.shuffle(good(q), r).filter(p => /[א-ת]/.test(p[0])), n = Math.max(3, Math.min(all.length, q.mx || [6, 8, 10][(q.lv || 1) - 1])), pick = []; let left = new Set(need);
    while (pick.length < n) { let b = null, s = -1; all.forEach(p => { if (pick.includes(p)) return; const k = new Set([...L(p[0])].filter(c => left.has(c))).size; if (k > s) { s = k; b = p; } }); if (!b) break; pick.push(b); [...L(b[0])].forEach(c => left.delete(c)); }
    const list = M.shuffle(pick, r), at = {}; let k = 0;
    // כל אות של הסוד מסומנת במשבצת אחת, והמספרים לפי סדר השאלות
    const spots = {}; list.forEach((p, i) => [...S.strip(p[0])].forEach((ch, j) => { const b = base(ch); if (need.includes(b)) (spots[b] = spots[b] || []).push([i, j]); }));
    Object.keys(spots).map(b => ({ b, s: one(r, spots[b]) })).sort((a, b) => a.s[0] - b.s[0] || a.s[1] - b.s[1]).forEach(x => { at[x.b] = { n: ++k, s: x.s.join() }; });
    const mark = {}; Object.values(at).forEach(x => { mark[x.s] = x.n; }); return { text, list, at, mark };
  });
  function hSod(q, v, sol) {
    const s = sod(q, v), j = q.j.trim() ? `<div class="jk">${esc(q.j)}</div>` : '';
    if (q.cl) { s.reset(); return fit(`<div class="sk m">${j}${boxes(s.text, () => '·', sol, s.top)}<div class="ck">${Object.keys(s.key).filter(ch => s.key[ch]).sort((a, b) => s.key[a] - s.key[b]).map(ch => `<span><b>${s.key[ch]}</b> = ${ch}</span>`).join('')}</div></div>`, 27); }
    return fit(`<div class="sk"><div class="qs">${s.list.map((p, i) => `<div><b>${i + 1}.</b><span class="c">${esc(clue(p[1])).replace(/_{2,}/g, '<span class="gap"></span>')}</span><span class="bx1">${[...S.strip(p[0])].map((ch, j) => /[א-ת]/.test(ch) ? `<i>${s.mark[i + ',' + j] ? `<b>${s.mark[i + ',' + j]}</b>` : ''}${sol ? esc(ch) : ''}</i>` : '<u></u>').join('')}</span></div>`).join('')}</div>${j}${boxes(s.text, ch => { const x = s.at[base(ch)]; return x ? x.n : ''; }, sol)}</div>`, 28);
  }

  /* ===================================================================
     🖍️ ציור נסתר: כל תשובה נכונה מגלה באיזה צבע צובעים
     =================================================================== */
  const COL = { r: ['אדום', '#e4574c'], y: ['צהוב', '#f7d548'], g: ['ירוק', '#58ab5a'], b: ['כחול', '#4b7fd1'], n: ['חום', '#a9744a'], o: ['כתום', '#f39a3d'], p: ['סגול', '#9a6cc4'], c: ['תכלת', '#a5dcf2'], '.': ['לבן', '#fff'] };
  const PIX = {
    bayit: ['בית', '.....rr..... ....rrrr.... ...rrrrrr... ..rrrrrrrr.. .rrrrrrrrrr. ..yyyyyyyy.. ..ybbyybby.. ..ybbyybby.. ..yyyyyyyy.. ..yyynnyyy.. ..yyynnyyy.. gggggnnggggg'],
    dag: ['דג', 'cccccccccccc cccccccccccc ccccoooocccc cccoooooocco ccooooooocoo coobooooyooo cooooooyyooo ccooooooocoo cccoooooocco ccccoooocccc cccccccccccc yyyyyyyyyyyy'],
    tapuach: ['תפוח', '......n..... ......n.gg.. .....n.ggg.. ..rrr.nrrr.. .rrrrrrrrrr. .rrrrrrrrrr. .rrrrrrrrrr. .rrrrrrrrrr. .rrrrrrrrrr. ..rrrrrrrr.. ...rrrrrr... ....rr.rr...'],
    sfina: ['סירה', '.....n...... .....nb..... .....nbb.... .....nbbb... .....nbbbb.. .....nbbbbb. .....n...... .rrrrrrrrrr. ..rrrrrrrr.. ...rrrrrr... bbbbbbbbbbbb bbbbbbbbbbbb'],
    perach: ['פרח', '....ppp..... .pppppppp... .pppyyppp... .ppyyyypp... .ppyyyypp... .pppyyppp... .pppppppp... ....pgpp.... .gg..g..gg.. ..ggggggg... ....ggg..... .....g......'],
    keter: ['כתר', '............ r....rr....r y....yy....y yy..yyyy..yy yyy.yyyy.yyy yyyyyyyyyyyy yyyyyyyyyyyy yybyyrryybyy yybyyrryybyy yyyyyyyyyyyy oooooooooooo ............'],
    lev: ['לב', '............ ..rrr..rrr.. .rrrrrrrrrr. rrryrrrrrrrr rryyrrrrrrrr rrrrrrrrrrrr .rrrrrrrrrr. ..rrrrrrrr.. ...rrrrrr... ....rrrr.... .....rr..... ............'],
    etz: ['עץ', '....gggg.... ..gggggggg.. .ggrggggggg. ggggggrggggg ggggggggggrg .grggggggrg. ..gggggggg.. .....nn..... .....nn..... .....nn..... ....nnnn.... yyyyyyyyyyyy'],
    parpar: ['פרפר', 'pp...n.n...p pppp..n..ppp pyyppnnnppyy pyyppnnnppyy ppppppnppppp .ppppnnnppp. ..oopnnnpoo. .oooonnnooo. .oyoo.n.oyoo .oooo.n.oooo ..oo.....oo. ............'],
    balon: ['בלון', '...rryyrr... ..rrryyrrr.. .rrrryyrrrr. .rrrryyrrrr. .rrrryyrrrr. ..rrryyrrr.. ...rryyrr... ....n..n.... ....n..n.... ....nnnn.... ....nnnn.... cccccccccccc'],
    zoharayim: ['שמש והר', '.........yyy ........yyyy ........yyyy ...n.....yyy ..nnn....... .nnnnn...n.. nnnnnnn.nnn. nnnnnnnnnnnn gggggggggggg gggggggggggg gbbbbbbbbbgg bbbbbbbbbbbb'],
    kos: ['כוס', '............ ..bbbbbbbb.. ..bccccccb.. ..bbbbbbbb.. ...bbbbbb... ...bbbbbb... ....bbbb.... .....bb..... .....bb..... .....bb..... ...bbbbbb... ............']
  };
  const nistar = (q, v) => memo(q, v, () => {
    const r = R(q, v), keys = Object.keys(PIX), id = PIX[q.pic] ? q.pic : one(r, keys), g = PIX[id][1].split(' ').map(x => [...x]), cs = [...new Set(g.flat())].sort((a, b) => (a === '.') - (b === '.')), n = cs.length;
    if (q.cl) {
      const c = cls(q), P = pool(c, r, 3000), V = M.shuffle(Object.keys(P), r).sort((a, b) => Math.min(8, P[b].length) - Math.min(8, P[a].length)), per = Math.max(1, Math.min(3, Math.floor(V.length / n))), map = {}; cs.forEach((k, i) => { map[k] = V.filter((_, j) => j < per * n && j % n === i); });
      return { id, g, cs, map, t: g.map(row => row.map(k => one(r, P[one(r, map[k])]))) };
    }
    const all = M.shuffle(good(q), r), per = Math.max(1, Math.min(3, Math.floor((q.mx || [6, 8, 10][(q.lv || 1) - 1]) / n))), Q = [];
    M.shuffle(all.slice(0, Math.min(all.length, per * n)), r).forEach((p, i) => { const k = cs[i % n], w = one(r, cs.filter(x => x !== k)), o = close(p, all, r)[0]; Q.push({ p, k, o: M.shuffle([[p[0], k, 1], [o[0], w, 0]], r) }); });
    const L1 = M.shuffle(Q, r), of = {}; L1.forEach((x, i) => { (of[x.k] = of[x.k] || []).push(i + 1); });
    return { id, g, cs, Q: L1, t: g.map(row => row.map(k => one(r, of[k]))) };
  });
  function hNistar(q, v, sol) {
    const s = nistar(q, v), m = !!q.cl, long = m && s.t.flat().some(t => t.length > 7), W = m ? long ? 3.6 : 2.9 : 1.75, w = s.g[0].length * W;
    const legend = m ? `<div class="lg">${s.cs.map(k => `<span><i style="background:${COL[k][1]}"></i><b>${COL[k][0]}${k === '.' ? ' (לא צובעים)' : ''}:</b> ${s.map[k].slice().sort((a, b) => a - b).join(', ')}</span>`).join('')}</div>`
      : `<div class="nq">${s.Q.map((x, i) => `<div><b>${i + 1}.</b> ${esc(clue(x.p[1])).replace(/_{2,}/g, '<span class="gap"></span>')}<div class="o">${x.o.map(o => `<span class="${sol && o[2] ? 'y' : ''}"><i></i>${esc(o[0])}: <em>${COL[o[1]][0]}</em></span>`).join('')}</div></div>`).join('')}</div>`;
    return fit(`<div class="ns">${m ? legend : ''}<table style="--c:${W}em;--r:${m ? 1.75 : W}em" class="${m ? 'm' : ''}${long ? ' s' : ''}">${s.g.map((row, y) => `<tr>${row.map((k, x) => `<td${sol ? ` style="background:${COL[k][1]}"` : ''}>${m ? ltr(s.t[y][x].replace(/ /g, '')) : s.t[y][x]}</td>`).join('')}</tr>`).join('')}</table>${m ? '' : legend}${sol ? `<div class="cp">הציור: ${PIX[s.id][0]}</div>` : ''}</div>`, Math.max(27, w + 1));
  }

  /* ===================================================================
     🕵️ תעלומה: כל רמז פוסל בדיוק אפשרות אחת
     =================================================================== */
  const taaluma = (q, v) => memo(q, v, () => {
    const r = R(q, v), n = Math.max(3, Math.min(10, q.mx || [5, 6, 8][(q.lv || 1) - 1]));
    if (q.cl) {
      const c = cls(q);
      for (let t = 0; t < 400; t++) {
        const E = uniqEx(c, r, n), N = E.map(e => e[1]); if (N.length < n) break; const ans = N[0], out = N.slice(1), F = [];
        const dig = x => [...String(x)].reduce((s, d) => s + +d, 0), srt = N.slice().sort((a, b) => a - b), add = (t1, f) => F.push([t1, f]);
        add('הוא זוגי', x => x % 2 === 0); add('הוא אי זוגי', x => x % 2 === 1); add(`הוא גדול מ־${srt[0]}`, x => x > srt[0]); add(`הוא קטן מ־${srt[n - 1]}`, x => x < srt[n - 1]);
        if (c.cl > 1) [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].forEach(d => add(`ספרת היחידות שלו היא לא ${d}`, x => x % 10 !== d)); if (c.cl > 2) { add('הוא מתחלק ב־5', x => x % 5 === 0); add('הוא לא מתחלק ב־5', x => x % 5 !== 0); add('הוא לא מתחלק ב־3', x => x % 3 !== 0); [8, 10, 12].forEach(k => add(`סכום הספרות שלו קטן מ־${k}`, x => dig(x) < k)); }
        // כל רמז: נכון על התשובה, ופוסל בדיוק מספר אחד
        const by = {}; M.shuffle(F, r).forEach(f => { const no = N.filter(x => !f[1](x)); if (no.length === 1 && no[0] !== ans && !by[no[0]]) by[no[0]] = f[0]; });
        if (Object.keys(by).length < Math.min(2, n - 2) && t < 300) continue;
        const C = M.shuffle(out.map((x, i) => [x, by[x] || `הוא לא התוצאה של ${E[i + 1][0]}`]), r); return { opts: M.shuffle(N, r).map(String), ans: String(ans), clues: C.map(x => [String(x[0]), x[1]]), num: true };
      }
    }
    // הזוג שאין לו רמז הוא הפתרון. אם לכולם יש רמז, אחד מהם נבחר
    const seen = {}, all = q.pairs.filter(p => p[0].trim() && !seen[p[0]] && (seen[p[0]] = 1)), no = all.find(p => !p[1].trim()), P = M.shuffle(all.filter(p => p[1].trim()), r), a = no || P.pop(), L1 = P.slice(0, n - 1);
    return { opts: M.shuffle(L1.concat([a]).map(p => p[0]), r), ans: a[0], clues: L1.map(p => [p[0], q.c ? p[1] : gapRe.test(p[1]) ? nq(q, 'לא המילה שחסרה כאן: ', 'לֹא הַמִּלָּה שֶׁחֲסֵרָה כָּאן: ') + p[1] : nq(q, 'לא זה: ', 'לֹא זֶה: ') + p[1]]) };
  });
  function hTaaluma(q, v, sol) {
    const s = taaluma(q, v);
    return fit(`<div class="ta"><div class="os">${s.opts.map(o => `<span class="${sol ? o === s.ans ? 'y' : 'x' : ''}">${s.num ? ltr(o) : esc(o)}</span>`).join('')}</div>${s.clues.map((c, i) => `<div class="c"><b>${i + 1}</b><span>${s.num ? esc(c[1]).replace(/(התוצאה של )(.+)$/, (_, a, b) => a + `<span class="lr" dir="ltr">${b}</span>`) : esc(c[1]).replace(/_{2,}/g, '<span class="gap"></span>')}${sol ? ` <b class="s">(${s.num ? ltr(c[0]) : esc(c[0])})</b>` : ''}</span></div>`).join('')}<div class="anw">${nq(q, 'נשאר רק:', 'נִשְׁאָר רַק:')} <u>${sol ? esc(s.ans) : ''}</u></div></div>`, 24);
  }

  /* ===================================================================
     📏 קווים ואותיות: הקו מהשאלה לתשובה עובר על אות אחת, ומהאותיות יוצאת מילה
     =================================================================== */
  const PRAISE = ['כל הכבוד', 'הצלחתי', 'מצוין', 'יופי'];
  const kPairs = (q, r) => q.cl ? uniqEx(cls(q), r, 9).map(e => [String(e[1]), e[0]]) : M.shuffle(good(q), r);
  const kWord = q => { const s = L(q.s).replace(/[^א-ת]/g, ''); if (s.length > 3 && s.length < 10) return q.s.trim(); const n = q.cl ? 9 : good(q).length; return PRAISE.find(w => L(w).length <= n && (!q.mx || L(w).length <= Math.max(4, q.mx))) || 'יופי'; };
  const kavim = (q, v) => memo(q, v, () => {
    const r = R(q, v), word = kWord(q), A = [...L(word)], n = A.length, P = kPairs(q, r).slice(0, n), H = 3, W = 13, D = (p, a, b) => Math.abs((b[1] - a[1]) * p[0] - (b[0] - a[0]) * p[1] + b[0] * a[1] - b[1] * a[0]) / Math.hypot(b[1] - a[1], b[0] - a[0]);
    let best = null;
    for (let t = 0; t < 240; t++) {
      const pm = M.shuffle(P.map((_, i) => i), r), Ln = pm.map((to, i) => [[W, (i + .5) * H], [0, (to + .5) * H]]), pts = []; let min = 9;
      for (let i = 0; i < Ln.length && min > .8; i++) {
        let b = null; for (let k = 14; k <= 86; k += 3) { const x = [Ln[i][0][0] + (Ln[i][1][0] - Ln[i][0][0]) * k / 100, Ln[i][0][1] + (Ln[i][1][1] - Ln[i][0][1]) * k / 100], d = Math.min(9, ...Ln.map((l, j) => j === i ? 9 : D(x, l[0], l[1])), ...pts.map(p => Math.hypot(p[0] - x[0], p[1] - x[1]) * .62)); if (!b || d > b.d) b = { d, x }; }
        pts.push(b.x); min = Math.min(min, b.d);
      }
      if (pts.length === n && (!best || min > best.min)) best = { min, pm, Ln, pts }; if (best && best.min > 1.12) break;
    }
    if (!best) { const pm = P.map((_, i) => (i + 1) % n), Ln = pm.map((to, i) => [[W, (i + .5) * H], [0, (to + .5) * H]]); best = { min: 0, pm, Ln, pts: Ln.map(l => [W * .8, l[0][1] + (l[1][1] - l[0][1]) * .2]) }; }
    // אותיות מיותרות, שאף קו נכון לא עובר עליהן: כדי שאי אפשר יהיה לנחש
    const extra = []; for (let t = 0; t < 900 && extra.length < Math.ceil(n * .8); t++) { const x = [1.3 + r() * (W - 2.6), .8 + r() * (n * H - 1.6)]; if (best.Ln.every(l => D(x, l[0], l[1]) > 1.02) && best.pts.concat(extra).every(p => Math.hypot(p[0] - x[0], p[1] - x[1]) > 1.75)) extra.push(x); }
    const E = extra.map(x => [x, one(r, M.ALEF)]), ans = []; best.pm.forEach((to, i) => { ans[to] = P[i][0]; });
    // בדיקה: כל קו נכון עובר על האות שלו בלבד
    const ok = best.Ln.every((l, i) => best.pts.every((p, j) => i === j ? D(p, l[0], l[1]) < .05 : D(p, l[0], l[1]) > .78) && E.every(e => D(e[0], l[0], l[1]) > .78));
    return { word, A, P, n, H, W, Ln: best.Ln, pts: best.pts, E, ans, ok };
  });
  function hKavim(q, v, sol) {
    const s = kavim(q, v), t = (p, ch, on) => `<g${on ? ' class="on"' : ''}><circle cx="${p[0].toFixed(2)}" cy="${p[1].toFixed(2)}" r=".74"/><text x="${p[0].toFixed(2)}" y="${(p[1] + .4).toFixed(2)}">${ch}</text></g>`, let1 = s.pts.map((p, i) => [p, s.A[i], 1]).concat(s.E.map(e => [e[0], e[1], 0])).sort((a, b) => a[0][0] - b[0][0]);
    return fit(`<div class="kv" style="grid-template-rows:repeat(${s.n},${s.H}em)">${s.P.map((p, i) => `<div class="a" style="grid-row:${i + 1}"><b>${i + 1}.</b><span>${q.cl ? ltr(p[1]) : esc(clue(p[1])).replace(/_{2,}/g, '<span class="gap"></span>')}</span></div><div class="b" style="grid-row:${i + 1}">${q.cl ? ltr(s.ans[i]) : esc(s.ans[i])}</div>`).join('')}
      <svg viewBox="0 0 ${s.W} ${s.n * s.H}" style="grid-row:1/${s.n + 1};width:${s.W}em;height:${s.n * s.H}em" direction="ltr">${sol ? s.Ln.map(l => `<line x1="${l[0][0]}" y1="${l[0][1]}" x2="${l[1][0]}" y2="${l[1][1]}"/>`).join('') : ''}${s.Ln.map((l, i) => `<circle class="d" cx="${s.W - .22}" cy="${(i + .5) * s.H}" r=".2"/><circle class="d" cx=".22" cy="${(i + .5) * s.H}" r=".2"/>`).join('')}${let1.map(x => t(x[0], x[1], sol && x[2])).join('')}</svg></div>
      <div class="anw">${q.j.trim() ? esc(q.j) + ' ' : nq(q, 'המילה שיצאה: ', 'הַמִּלָּה שֶׁיָּצְאָה: ')}</div>${(() => { let i = 0; return boxes(s.word, () => ++i, sol); })()}`, 31);
  }

  /* ===================================================================
     🔢 חידות חשבון: תרגילים, סדרות, ריבוע קסם ופירמידה
     =================================================================== */
  const CK = { '': 'מכל הסוגים', tar: 'תרגילים', sid: 'סדרות', kes: 'ריבועי קסם', pir: 'פירמידת מספרים' };
  const blank = '<u></u>';
  function series(c, r) {
    const big = c.up, st = c.cl < 2 ? one(r, [1, 2, 2, 5]) : c.cl < 3 ? one(r, [2, 3, 5, 10]) : c.cl < 5 ? int(r, 3, 12) : int(r, 6, 25), kind = c.cl < 2 ? one(r, [0, 0, 1]) : c.cl < 4 ? one(r, [0, 1, 3]) : one(r, [0, 1, 2, 3, 4]); let A = [];
    if (kind === 0) { const a = int(r, 1, Math.max(2, Math.min(60, big - st * 7))); A = Array.from({ length: 7 }, (_, i) => a + st * i); }
    else if (kind === 1) { const a = int(r, st * 6 + 1, Math.max(st * 6 + 2, Math.min(big, st * 6 + 60))); A = Array.from({ length: 7 }, (_, i) => a - st * i); }
    else if (kind === 2) { const a = int(r, 1, 5), m = c.cl > 5 ? int(r, 2, 3) : 2; A = Array.from({ length: 7 }, (_, i) => a * Math.pow(m, i)); }
    else if (kind === 3) { const a = int(r, 2, 20), p = int(r, 3, 9), s = int(r, 1, p - 1); A = [a]; for (let i = 1; i < 7; i++) A.push(A[i - 1] + (i % 2 ? p : -s)); }
    else { const a = int(r, 1, 10); A = [a]; for (let i = 1; i < 7; i++) A.push(A[i - 1] + i * (c.cl > 5 ? 2 : 1)); }
    if (Math.max(...A) > big * 1.5 || Math.min(...A) < 0) return series(c, r);
    return { A, hide: kind === 0 && r() < .5 ? [2, 4, 6] : [4, 5, 6] };
  }
  // ריבוע קסם: מסתירים משבצות כל עוד אפשר להשלים אותן אחת אחרי השנייה
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const solve = (hid, T) => { const h = new Set(hid); let go = true; while (h.size && go) { go = false; T.forEach(t => { const m = t.filter(i => h.has(i)); if (m.length === 1) { h.delete(m[0]); go = true; } }); } return !h.size; };
  function hideIn(n, T, want, r) { let hid = []; M.shuffle(Array.from({ length: n }, (_, i) => i), r).forEach(i => { if (hid.length < want && solve(hid.concat(i), T)) hid.push(i); }); return hid; }
  function magic(c, r) { const V = one(r, [[2, 7, 6, 9, 5, 1, 4, 3, 8], [6, 7, 2, 1, 5, 9, 8, 3, 4], [4, 9, 2, 3, 5, 7, 8, 1, 6], [8, 3, 4, 1, 5, 9, 6, 7, 2]]), k = c.cl < 3 ? 1 : c.cl < 5 ? int(r, 1, 3) : int(r, 2, 7), a = c.cl < 2 ? 0 : int(r, 0, c.cl < 4 ? 5 : 20), A = V.map(x => x * k + a); return { A, sum: A[0] + A[1] + A[2], hide: hideIn(9, LINES, c.cl < 3 ? 4 : c.cl < 5 ? 5 : 6, r) }; }
  function pyramid(c, r) { const mx = Math.max(3, Math.min(40, Math.floor(c.up / 10))), A = [[], [], [], Array.from({ length: 4 }, () => int(r, 1, mx))]; for (let y = 2; y >= 0; y--) A[y] = Array.from({ length: y + 1 }, (_, x) => A[y + 1][x] + A[y + 1][x + 1]); const id = (y, x) => y * (y + 1) / 2 + x, T = []; for (let y = 0; y < 3; y++) for (let x = 0; x <= y; x++) T.push([id(y, x), id(y + 1, x), id(y + 1, x + 1)]); return { A: A.flat(), hide: c.cl < 3 ? [0, 1, 2, 3, 4, 5] : hideIn(10, T, 6, r) }; }
  const cheshbon = (q, v) => memo(q, v, () => {
    const r = R(q, v), c = cls(Object.assign({}, q, { cl: q.cl || 3 })), all = !q.kd, n = q.mx || [8, 12, 16][(q.lv || 1) - 1], o = { c };
    if (all || q.kd === 'tar') o.tar = uniqEx(c, r, all ? Math.min(n, 8) : Math.min(40, n)); if (all || q.kd === 'sid') o.sid = Array.from({ length: all ? 3 : Math.min(12, q.mx || 6) }, () => series(c, r));
    if (all || q.kd === 'kes') o.kes = Array.from({ length: all ? 1 : Math.min(8, q.mx || 4) }, () => magic(c, r)); if (all || q.kd === 'pir') o.pir = Array.from({ length: all ? 1 : Math.min(8, q.mx || 4) }, () => pyramid(c, r)); return o;
  });
  function hCheshbon(q, v, sol) {
    const s = cheshbon(q, v), cell = (x, h) => h ? sol ? `<b class="s">${x}</b>` : '' : x;
    const sq = m => `<div class="k1"><table class="ks">${[0, 1, 2].map(y => `<tr>${[0, 1, 2].map(x => `<td class="${m.hide.includes(y * 3 + x) ? 'h' : ''}">${cell(m.A[y * 3 + x], m.hide.includes(y * 3 + x))}</td>`).join('')}</tr>`).join('')}</table><small>בכל שורה, טור ואלכסון: ${m.sum}</small></div>`;
    const pr = p => `<div class="k1"><div class="pi">${[0, 1, 2, 3].map(y => `<div>${Array.from({ length: y + 1 }, (_, x) => { const i = y * (y + 1) / 2 + x, h = p.hide.includes(i); return `<span class="${h ? 'h' : ''}">${cell(p.A[i], h)}</span>`; }).join('')}</div>`).join('')}</div><small>כל מספר הוא הסכום של שני המספרים שמתחתיו</small></div>`;
    return fit(`<div class="hs">${s.tar ? `<div class="tr1${s.tar.some(e => e[0].length > 9) ? ' w' : ''}">${s.tar.map(e => `<div dir="ltr">${esc(e[0])} = ${sol ? `<b class="s">${e[1]}</b>` : blank}</div>`).join('')}</div>` : ''}${s.sid ? `<div class="sd1">${s.sid.map(x => `<div dir="ltr">${x.A.map((a, i) => `<span class="${x.hide.includes(i) ? 'h' : ''}">${cell(a, x.hide.includes(i))}</span>`).join('')}</div>`).join('')}</div>` : ''}${s.kes || s.pir ? `<div class="kk2">${(s.kes || []).map(sq).join('')}${(s.pir || []).map(pr).join('')}</div>` : ''}</div>`, 28);
  }

  /* ===================================================================
     מה חסר, תשובות והוראות לתלמיד
     =================================================================== */
  const MATH = ['mavoch', 'sod', 'nistar', 'taaluma', 'kavim', 'cheshbon'];   // אפשר גם עם תרגילי חשבון במקום מילים
  const LACK = {}, ANS = {};
  function lack(q) {
    if (LACK[q.g]) return LACK[q.g](q);
    if (q.g === 'cheshbon' || (q.cl && MATH.includes(q.g))) return '';
    if (q.g === 'mavoch' && wrongList(q).length > 2) return q.pairs.length < 6 ? 'במבוך צריך לפחות 6 מילים ששייכות' : '';
    if (q.g === 'taaluma') return q.pairs.filter(p => p[1].trim()).length < 3 || q.pairs.length < 4 ? 'בתעלומה צריך לפחות 4 אפשרויות עם רמזים' : '';
    const n = good(q).length, need = { mavoch: 6, sod: 4, nistar: 4, kavim: Math.max(4, L(kWord(q)).length) }[q.g];
    return n < need ? `צריך לפחות ${need} מילים עם הסבר` : '';
  }
  function answer(q, v) {
    try { return lack(q) ? '' : ANS[q.g] ? ANS[q.g](q, v) : q.g === 'sod' ? secret(q) : q.g === 'taaluma' ? taaluma(q, v).ans : q.g === 'kavim' ? kavim(q, v).word : q.g === 'nistar' ? PIX[nistar(q, v).id][0] : ''; } catch (e) { return ''; }
  }
  // ההוראה לתלמיד: [רגיל, מנוקד]
  const HOW = {
    mavoch: q => q.cl && q.kd === 'kfl' ? [`מצאו את הדרך מהכניסה ליציאה. עוברים רק במספרים שהם כפולות של ${mavoch(q, 0).mult}.`, `מִצְאוּ אֶת הַדֶּרֶךְ מֵהַכְּנִיסָה לַיְּצִיאָה. עוֹבְרִים רַק בְּמִסְפָּרִים שֶׁהֵם כְּפוּלוֹת שֶׁל ${mavoch(q, 0).mult}.`]
      : q.cl ? ['מצאו את הדרך מהכניסה ליציאה. עוברים רק בתרגילים שהתשובה שלהם נכונה.', 'מִצְאוּ אֶת הַדֶּרֶךְ מֵהַכְּנִיסָה לַיְּצִיאָה. עוֹבְרִים רַק בְּתַרְגִּילִים שֶׁהַתְּשׁוּבָה שֶׁלָּהֶם נְכוֹנָה.']
        : wrongList(q).length > 2 ? ['מצאו את הדרך מהכניסה ליציאה. עוברים רק במה ששייך לנושא.', 'מִצְאוּ אֶת הַדֶּרֶךְ מֵהַכְּנִיסָה לַיְּצִיאָה. עוֹבְרִים רַק בְּמַה שֶּׁשַּׁיָּךְ לַנּוֹשֵׂא.'] : ['מצאו את הדרך מהכניסה ליציאה. עוברים רק במשבצות שכתוב בהן דבר נכון.', 'מִצְאוּ אֶת הַדֶּרֶךְ מֵהַכְּנִיסָה לַיְּצִיאָה. עוֹבְרִים רַק בַּמִּשְׁבָּצוֹת שֶׁכָּתוּב בָּהֶן דָּבָר נָכוֹן.'],
    sod: q => q.cl ? ['פתרו כל תרגיל, מצאו את האות של התוצאה, וכתבו אותה במשבצת.', 'פִּתְרוּ כָּל תַּרְגִּיל, מִצְאוּ אֶת הָאוֹת שֶׁל הַתּוֹצָאָה, וְכִתְבוּ אוֹתָהּ בַּמִּשְׁבֶּצֶת.'] : ['כתבו כל תשובה במשבצות. אחר כך העתיקו כל אות עם מספר למקום שלה למטה.', 'כִּתְבוּ כָּל תְּשׁוּבָה בַּמִּשְׁבָּצוֹת. אַחַר כָּךְ הַעְתִּיקוּ כָּל אוֹת עִם מִסְפָּר לַמָּקוֹם שֶׁלָּהּ לְמַטָּה.'],
    nistar: q => q.cl ? ['פתרו את התרגיל שבכל משבצת, וצבעו לפי התוצאה. איזה ציור יצא?', 'פִּתְרוּ אֶת הַתַּרְגִּיל שֶׁבְּכָל מִשְׁבֶּצֶת, וְצִבְעוּ לְפִי הַתּוֹצָאָה. אֵיזֶה צִיּוּר יָצָא?'] : ['ענו על השאלות. ליד התשובה הנכונה כתוב באיזה צבע צובעים את כל המשבצות עם מספר השאלה.', 'עֲנוּ עַל הַשְּׁאֵלוֹת. לְיַד הַתְּשׁוּבָה הַנְּכוֹנָה כָּתוּב בְּאֵיזֶה צֶבַע צוֹבְעִים אֶת כָּל הַמִּשְׁבָּצוֹת עִם מִסְפַּר הַשְּׁאֵלָה.'],
    taaluma: q => q.cl ? ['על איזה מספר חשבתי? כל רמז מוחק מספר אחד. בסוף נשאר רק אחד.', 'עַל אֵיזֶה מִסְפָּר חָשַׁבְתִּי? כָּל רֶמֶז מוֹחֵק מִסְפָּר אֶחָד. בַּסּוֹף נִשְׁאָר רַק אֶחָד.'] : ['כל רמז מוחק אפשרות אחת. מחקו אותה, ובסוף תישאר רק התשובה.', 'כָּל רֶמֶז מוֹחֵק אֶפְשָׁרוּת אַחַת. מִחְקוּ אוֹתָהּ, וּבַסּוֹף תִּשָּׁאֵר רַק הַתְּשׁוּבָה.'],
    kavim: () => ['מתחו קו ישר, בסרגל, מכל שאלה אל התשובה שלה. הקו עובר על אות. כתבו את האותיות לפי מספרי השאלות.', 'מִתְחוּ קַו יָשָׁר, בְּסַרְגֵּל, מִכָּל שְׁאֵלָה אֶל הַתְּשׁוּבָה שֶׁלָּהּ. הַקַּו עוֹבֵר עַל אוֹת. כִּתְבוּ אֶת הָאוֹתִיּוֹת לְפִי מִסְפְּרֵי הַשְּׁאֵלוֹת.'],
    cheshbon: () => ['השלימו את המספרים החסרים.', 'הַשְׁלִימוּ אֶת הַמִּסְפָּרִים הַחֲסֵרִים.'],
    tifzoret: q => q.s.trim() ? ['מצאו את כל המילים. האותיות שנשארו, לפי הסדר, הן משפט סודי.', 'מִצְאוּ אֶת כָּל הַמִּלִּים. הָאוֹתִיּוֹת שֶׁנִּשְׁאֲרוּ, לְפִי הַסֵּדֶר, הֵן מִשְׁפָּט סוֹדִי.'] : ['', '']
  };
  const NAMES = { tifzoret: 'תִּפְזֹרֶת', tashbetz: 'תַּשְׁבֵּץ', mess: 'מִלִּים מְבֻלְבָּלוֹת', mavoch: 'מָבוֹךְ תְּשׁוּבוֹת', sod: 'מִלָּה סוֹדִית', nistar: 'צִיּוּר נִסְתָּר', taaluma: 'תַּעֲלוּמָה', kavim: 'קַוִּים וְאוֹתִיּוֹת', cheshbon: 'חִידוֹת חֶשְׁבּוֹן' };
  const how = (q, niq) => (HOW[q.g] ? HOW[q.g](q) : ['', ''])[niq ? 1 : 0];

  /* ===================================================================
     😄 בדיחות נקיות, לפי גיל: [השאלה, התשובה]. הסוף יוצא מתוך החידה
     =================================================================== */
  const JOKES = {
    1: [['למה הצב אף פעם לא ממהר הביתה?', 'הוא כבר בבית'], ['מה אמר הקיר לקיר השני?', 'ניפגש בפינה'], ['מה יש לו שיניים, ואף פעם לא נושך?', 'מסרק'], ['מה קורה לפיל שנכנס למים?', 'הוא נרטב'], ['מה נעשה רטוב כשהוא מנגב?', 'מגבת'],
      ['למה הזברה תמיד מוכנה לשינה?', 'היא כבר בפיג\'מה'], ['איזה פיל אפשר לשים בכיס?', 'פיל מנייר'], ['מה עולה ועולה, ואף פעם לא יורד?', 'הגיל שלי'], ['מה הולך כל היום ולא יוצא מהבית?', 'השעון'], ['לאיזו כוס אי אפשר למזוג עוד מים?', 'לכוס מלאה'], ['מה נמצא בסוף הגן?', 'האות נון'], ['מתי הכי קל להיכנס לבית?', 'כשהדלת פתוחה']],
    2: [['למה התלמיד הביא סולם לכיתה?', 'הוא רצה לעלות כיתה'], ['למה ספר החשבון עצוב?', 'יש לו הרבה בעיות'], ['מה אמר האפס לשמונה?', 'איזו חגורה יפה'], ['מה אמר השעון לקיר?', 'אני תלוי בך'], ['ככל שלוקחים ממנו יותר, הוא נעשה גדול יותר. מה זה?', 'בור'], ['מה שייך לך, אבל כולם משתמשים בו יותר ממך?', 'השם שלך'],
      ['כמה תפוחים אפשר לאכול על קיבה ריקה?', 'רק אחד'], ['איך נכנסים ארבעה פילים למכונית קטנה?', 'שניים מלפנים ושניים מאחור'], ['למה הילד זרק את השעון מהחלון?', 'הוא רצה לראות איך הזמן טס'], ['מה אמר העיפרון למחק?', 'תודה שתיקנת אותי'], ['מה נשבר ברגע שאומרים את שמו?', 'השקט'], ['למה התלמיד כתב כל כך מהר?', 'הוא פחד שייגמר הדיו'], ['מלצר, יש זבוב במרק שלי!', 'אל תדאג הוא לא אוכל הרבה']],
    3: [['מה אמר קו מקביל אחד לשני?', 'חבל שלעולם לא ניפגש'], ['תלמיד: האם מענישים על דבר שלא עשיתי? המורה: ודאי שלא. התלמיד:', 'לא עשיתי שיעורי בית'], ['איפה יום חמישי בא תמיד לפני יום רביעי?', 'במילון'], ['מה אמר הענף לעלה שנשר?', 'אל תיפול ברוחך'], ['מה אמר המסמר לפטיש?', 'עכשיו זה נכנס לי לראש'], ['דוקטור, בכל פעם שאני שותה תה כואבת לי העין!', 'תוציא את הכפית מהכוס'],
      ['מה ההבדל בין שעון לעצלן?', 'השעון לפחות הולך'], ['באיזה חודש יש עשרים ושמונה ימים?', 'בכל החודשים'], ['איזו שאלה אי אפשר לענות עליה "כן"?', 'האם אתה ישן'], ['מה אמרה הסוללה למטען?', 'בלעדיך אני ריקה'], ['מה כבד יותר, קילו ברזל או קילו נוצות?', 'שניהם שווים'], ['למה המחשב התעטש?', 'נכנס לו וירוס'], ['איזו מילה כתובה במילון לא נכון?', 'המילה לא נכון']]
  };
  const joke = (lv, not) => { const A = JOKES[lv] || JOKES[2], B = A.filter(x => x[1] !== not); return B[Math.floor(K.rnd() * B.length)]; };

  /* ===================================================================
     אילו חידות מתאימות לכל כיתה, ודף חווייתי מוכן
     =================================================================== */
  const ICON = { tifzoret: '🔍', tashbetz: '✏️', mess: '🔀', mavoch: '🌀', sod: '🔑', nistar: '🖍️', taaluma: '🕵️', kavim: '📏', cheshbon: '🔢' };
  const LV = { 1: 'כיתות א-ב', 2: 'כיתות ג-ה', 3: 'כיתות ו-ח' };
  const KINDS = { 1: ['mess', 'kavim', 'nistar', 'tifzoret', 'mavoch'], 2: ['tifzoret', 'sod', 'nistar', 'mavoch', 'taaluma', 'kavim', 'tashbetz'], 3: ['tashbetz', 'taaluma', 'sod', 'mavoch', 'kavim', 'tifzoret'] };
  // אתגר קטן בסוף כל עמוד: לא נותן תוכן, אלא מזמין את התלמיד להוסיף משלו
  const MORE = {
    tifzoret: 'אתגר: כתבו משפט שיש בו שלוש מהמילים שמצאתם:', tashbetz: 'אתגר: בחרו מילה מהתשבץ, וכתבו לה הסבר חדש:', mess: 'אתגר: חברו מאותיות של אחת המילים מילה אחרת:', mavoch: 'אתגר: בחרו משבצת עם טעות, וכתבו אותה נכון:',
    sod: 'אתגר: כתבו שאלה שהתשובה שלה היא אחת המילים:', nistar: 'אתגר: תנו שם לציור שיצא:', taaluma: 'אתגר: המציאו רמז נוסף לתשובה שמצאתם:', kavim: 'אתגר: כתבו שאלה ותשובה נוספת, שאפשר להוסיף לדף:', cheshbon: 'אתגר: חברו תרגיל, ותנו לחבר לפתור:'
  };
  const sd = () => 1 + Math.floor(K.rnd() * 99999);
  // o = { lv, kinds, cl: כיתה בחשבון (0 = מילים), op, joke: לשים בדיחה, more: אתגר } → חלקים. חידה שאין לה מספיק מילים מדולגת
  function fun(B, o) {
    const out = [], pes = B && B.p || [], P = (B ? B.items : []).filter(x => x.w && x.c).map(x => [x.w, x.c.replace(/_{2,}/g, '___')]); let jokes = 0;
    o.kinds.forEach(g => {
      if (o.cl && !MATH.includes(g) || PSK.includes(g) && !pes.length) return; const q = S.make('game', { g, lv: o.lv, sd: sd(), pairs: o.cl || g === 'cheshbon' ? [] : PSK.includes(g) ? K.shuffle(pes).slice(0, 12) : K.shuffle(g === 'mess' || g === 'tifzoret' || g === 'tashbetz' ? P.filter(p => !/\s/.test(p[0].trim())) : P).slice(0, g === 'mess' ? 8 : g === 'mavoch' ? 20 : 16), cl: o.cl || (g === 'cheshbon' ? [2, 4, 7][o.lv - 1] : 0), op: o.cl ? o.op || '' : '', c: g === 'mess' ? 1 : 0 });
      if (o.joke && /^(sod|tifzoret)$/.test(g) && jokes < 2) { const used = out.map(x => x.s), j = Array.from({ length: 12 }, () => joke(o.lv)).find(x => !used.includes(x[1])); if (j) { q.j = j[0]; q.s = j[1]; jokes++; } }
      if (S.lack(q)) return; out.push(S.make('page', { q: S.GAMES[g] }), q); if (o.more) out.push(S.make('line', { q: o.cl && /sod|kavim/.test(g) ? MORE.cheshbon : MORE[g], n: 1 }));
    });
    return out;
  }

  // חידה שנמצאת בקובץ אחר (mivchanim-24.js): x = { name, niq: השם המנוקד, ic, more, how(q) → [רגיל, מנוקד], html(q, v, פתרון), state(q, v), lack(q), answer(q, v), psk: בנויה מפסוקים ולא ממילים }
  const HTML = { mavoch: hMavoch, sod: hSod, nistar: hNistar, taaluma: hTaaluma, kavim: hKavim, cheshbon: hCheshbon }, STATE = { mavoch, sod, nistar, taaluma, kavim, cheshbon }, PSK = [];
  function plus(id, x) { S.GAMES[id] = x.name; NAMES[id] = x.niq; ICON[id] = x.ic; MORE[id] = x.more; HOW[id] = x.how; HTML[id] = x.html; STATE[id] = x.state; LACK[id] = x.lack; ANS[id] = x.answer; if (x.psk) PSK.push(id); }

  return { html: HTML, state: STATE, plus, PSK, memo, R, good, fit, boxes, lack, answer, how, NAMES, MATH, OPS, KITOT, CLS, CK, PIX, JOKES, joke, KINDS, LV, ICON, MORE, fun, paths, solve, L };
})();
