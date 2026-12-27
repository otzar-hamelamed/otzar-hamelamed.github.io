// משחקים בתוך דף עבודה (שאר החידות ב-mivchanim-chidot.js): תפזורת ותשבץ נבנים באותו קוד של יוצר המשחקים (mischak-tifzoret.js, mischak-tashbetz.js).
// הקובץ הזה נטען לפניהם, ונותן להם את מה שהם צריכים מ-mischakim.js בלי המסכים שלו.
// MVG.html(שאלה, מספר נוסח, פתרון?) → הדף    MVG.missed(שאלה) → מילים שלא נכנסו
window.M = window.M || (function () {
  'use strict';
  const FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' }, TOFIN = { 'כ': 'ך', 'מ': 'ם', 'נ': 'ן', 'פ': 'ף', 'צ': 'ץ' }, ALEF = 'אבגדהוזחטיכלמנסעפצקרשת', NIQ = /[֑-ׇ]/g;
  function rng(seed) { let a = (seed >>> 0) || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const G = {};
  return {
    many: (ctx, n) => n, G, add: g => { G[g.id] = g; }, esc: K.esc, rng, ALEF, TOFIN, mm: () => '', keyLetter: () => '', plain: w => String(w || '').replace(NIQ, '').trim(),
    letters: w => String(w || '').replace(NIQ, '').replace(/[ךםןףץ]/g, c => FIN[c]).replace(/[^א-ת]/g, '') || String(w || '').toUpperCase().replace(/[^A-Z]/g, ''),   // מילה באנגלית: אותיות גדולות
    shuffle(a, r) { a = a.slice(); r = r || K.rnd; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  };
})();
window.MVG = (function () {
  'use strict';
  const { esc } = K, cache = new Map(), isEn = w => /[A-Z]/.test(M.letters(w));
  // אותה רשימה ואותו מספר = אותו משחק, גם בדף התשובות
  function state(q, v) {
    const key = JSON.stringify([q.g, q.pairs, q.lv, q.sd, v, q.q, q.n, q.dr, q.mx, q.s]); if (cache.has(key)) return cache.get(key);
    const st = M.G[q.g].build({ L: { t: q.q, items: q.pairs.map(p => ({ w: p[0], c: p[1] })) }, lvl: q.lv || 1, seed: (q.sd || 1) + v * 7919, cfg: { n: q.n, dr: q.dr, mx: q.mx }, sec: q.g === 'tifzoret' && q.s.trim() && isEn(q.s) === (q.pairs.filter(p => isEn(p[0])).length * 2 > q.pairs.length) ? M.letters(q.s) : '' });
    if (cache.size > 40) cache.clear(); cache.set(key, st); return st;
  }
  // הגדלים ב-em, כדי שהמשחק יקטן יחד עם שאר הדף
  function tifzoret(q, v, sol) {
    const st = state(q, v), on = {}, hints = q.c && st.placed.every(p => p.q), cs = Math.min(2.1, 40 / st.n).toFixed(2), sec = q.s.trim() && st.secOk && isEn(q.s) === !!st.en;
    if (sol) st.placed.forEach(p => { for (let j = 0; j < p.a.length; j++) on[(p.r + p.dr * j) + ',' + (p.c + p.dc * j)] = 1; });
    return MVX.fit(`<table class="g-tf" style="${st.en ? 'direction:ltr;' : ''}--c:${cs}em">${st.g.map((row, y) => `<tr>${row.map((ch, x) => `<td${on[y + ',' + x] ? ' class="on"' : ''}>${ch}</td>`).join('')}</tr>`).join('')}</table>`, st.n * cs + .4) +
      (hints ? `<div class="g-cl">${st.placed.map((p, i) => `<div><b>${i + 1}.</b> ${esc(p.q)} ${sol ? `<b>(${esc(p.w)})</b>` : '<span class="gap"></span>'}</div>`).join('')}</div>` : `<div class="wb">${st.placed.map(p => `<span>${esc(p.w)}</span>`).join('')}</div>`) +
      (sec ? `<div class="sk">${q.j.trim() ? `<div class="jk">${esc(q.j)}</div>` : ''}${MVX.boxes(q.s, null, sol)}</div>` : '');
  }
  function tashbetz(q, v, sol) {
    const st = state(q, v), si = {}, cs = Math.min(2, 40 / st.W, 25 / st.H).toFixed(2); if (st.sol) st.sol.cells.forEach((k, i) => { si[k] = i + 1; });
    const last = (k, ch) => st.words.some(p => p.cells[p.cells.length - 1] === k) && M.TOFIN[ch] || ch;
    const list = d => st.words.filter(p => p.d === d).map(p => `<div><b>${p.n}.</b> ${esc(p.c)} <small>(${p.a.length})</small>${sol ? ` <b>${esc(p.w)}</b>` : ''}</div>`).join('');
    return MVX.fit(`<table class="g-cw" style="--c:${cs}em">${Array.from({ length: st.H }, (_, y) => `<tr>${Array.from({ length: st.W }, (_, x) => { const k = y + ',' + x; return !st.grid[k] ? '<td class="x"></td>' : `<td>${st.num[k] ? `<i>${st.num[k]}</i>` : ''}${si[k] ? `<u>${si[k]}</u>` : ''}${sol ? `<b>${last(k, st.grid[k])}</b>` : ''}</td>`; }).join('')}</tr>`).join('')}</table>`, st.W * cs + .4) + `
      <div class="g-cl two"><div><h4>מאוזן ←</h4>${list('h')}</div><div><h4>מאונך ↓</h4>${list('v')}</div></div>
      ${st.sol ? `<div class="g-sl"><span>מילת הפתרון:</span>${[...st.sol.a].map((ch, i) => `<span class="o"><i>${i + 1}</i>${sol ? ch : ''}</span>`).join('')}</div>` : ''}`;
  }
  function mess(q, v, sol) {
    return `<div class="g-ms">${q.pairs.map((p, i) => `<div><b>${i + 1}.</b><span class="lt">${MVS.messy({ id: q.id + i, a: p[0] }, v).list.map(x => `<span>${esc(x)}</span>`).join('')}</span><span class="gap">${sol ? esc(p[0]) : ''}</span>${q.c && p[1] ? `<small>${esc(p[1])}</small>` : ''}</div>`).join('')}</div>`;
  }
  const html = (q, v, sol) => (MVX.html[q.g] || { tifzoret, tashbetz, mess }[q.g])(q, v, sol);
  const missed = q => !M.G[q.g] ? [] : state(q, 0).missed.map(m => m.w).concat(!q.mx && q.pairs.length > (state(q, 0).words || state(q, 0).placed).length + state(q, 0).missed.length ? ['ועוד ' + (q.pairs.length - (state(q, 0).words || state(q, 0).placed).length - state(q, 0).missed.length)] : []);
  // המשפט הסודי של התפזורת: '' = נכנס, אחרת מה הבעיה
  const secret = q => { const n = M.letters(q.s).length, st = state(q, 0), en = /[A-Z]/.test(M.letters(q.s)); return en !== !!st.en ? 'המשפט הסודי צריך להיות באותה שפה כמו המילים' : st.secOk ? '' : `במשפט הסודי יש ${n} אותיות, ואין לו מספיק מקום פנוי. כדאי להגדיל את מספר המשבצות או להוריד מילים.`; };
  return { html, missed, secret };
})();
