// תשבץ: התשובות משתלבות זו בזו לאורך ולרוחב. מאותיות מסומנות יוצאת "מילת הפתרון".
(function () {
  'use strict';
  const { esc, plain, rng, shuffle, keyLetter, TOFIN, mm } = M, letters = w => M.letters(w).replace(/[^א-ת]/g, '');   // התשבץ רק בעברית
  const H = { n: 'h', dy: 0, dx: 1 }, V = { n: 'v', dy: 1, dx: 0 };
  const MAX = { 1: 8, 2: 12, 3: 16 };
  const STOP = ['פרשת', 'פרשה', 'כיתה', 'רשימה', 'חזרה', 'משחק', 'תשבץ', 'שאלות'];
  const key = (y, x) => y + ',' + x;

  function layout(words, r) {
    let best = null; const mW = words.length > 18 ? 21 : 17, mH = words.length > 18 ? 19 : 15;   // הרבה מילים: תשבץ גדול יותר
    for (let t = 0; t < 90; t++) {
      const order = t === 0 ? words.slice().sort((a, b) => b.a.length - a.a.length)
        : shuffle(words, r).sort((a, b) => (b.a.length - a.a.length) + (r() - 0.5) * 5);
      const cells = new Map(), placed = [];
      let minY = 0, maxY = 0, minX = 0, maxX = 0, cross = 0;
      const put = (w, y, x, d) => {
        for (let i = 0; i < w.a.length; i++) {
          const k = key(y + d.dy * i, x + d.dx * i), c = cells.get(k) || { ch: w.a[i], y: y + d.dy * i, x: x + d.dx * i };
          c[d.n] = true; cells.set(k, c);
        }
        minY = Math.min(minY, y); minX = Math.min(minX, x); maxY = Math.max(maxY, y + d.dy * (w.a.length - 1)); maxX = Math.max(maxX, x + d.dx * (w.a.length - 1));
        placed.push({ ...w, y, x, d: d.n });
      };
      const fits = (a, y, x, d) => {
        if (cells.has(key(y - d.dy, x - d.dx)) || cells.has(key(y + d.dy * a.length, x + d.dx * a.length))) return -1;
        let c = 0;
        for (let i = 0; i < a.length; i++) {
          const yy = y + d.dy * i, xx = x + d.dx * i, cell = cells.get(key(yy, xx));
          if (cell) { if (cell.ch !== a[i] || cell[d.n]) return -1; c++; }
          else if (d === H ? (cells.has(key(yy - 1, xx)) || cells.has(key(yy + 1, xx))) : (cells.has(key(yy, xx - 1)) || cells.has(key(yy, xx + 1)))) return -1;
        }
        return c;
      };
      put(order[0], 0, 0, r() < 0.5 ? H : V);
      let rest = order.slice(1);
      for (let pass = 0; pass < 3 && rest.length; pass++) {
        const skip = [];
        rest.forEach(w => {
          let bestC = null;
          cells.forEach(cell => {
            for (let i = 0; i < w.a.length; i++) {
              if (w.a[i] !== cell.ch) continue;
              [H, V].forEach(d => {
                if (cell[d.n]) return;
                const y = cell.y - d.dy * i, x = cell.x - d.dx * i, c = fits(w.a, y, x, d);
                if (c < 1) return;
                const w2 = Math.max(maxX, x + d.dx * (w.a.length - 1)) - Math.min(minX, x) + 1, h2 = Math.max(maxY, y + d.dy * (w.a.length - 1)) - Math.min(minY, y) + 1;
                if (w2 > mW || h2 > mH) return;
                const s = c * 12 - (w2 * h2) / 6 - Math.abs(w2 - h2 * 1.3) + r() * 3;
                if (!bestC || s > bestC.s) bestC = { s, y, x, d, c };
              });
            }
          });
          if (bestC) { put(w, bestC.y, bestC.x, bestC.d); cross += bestC.c; } else skip.push(w);
        });
        rest = skip;
      }
      const W = maxX - minX + 1, Hh = maxY - minY + 1;
      const score = placed.length * 1000 + cross * 15 - W * Hh;
      if (!best || score > best.score) best = { score, cells, placed, minY, minX, W, H: Hh, missed: rest };
      if (best.missed.length === 0 && t > 30) break;
    }
    return best;
  }

  function build(ctx) {
    const r = rng(ctx.seed), seen = {};
    let words = ctx.L.items.map(x => ({ w: x.w, c: x.c, m: x.m || '', a: letters(x.w) })).filter(x => x.c && x.a.length >= 2 && x.a.length <= 14 && !seen[x.a] && (seen[x.a] = 1));
    words = shuffle(words, r).slice(0, +(ctx.cfg || {}).mx || M.many(ctx, MAX[ctx.lvl]));
    // מילת הפתרון שהמורה בחר (או מהמאגר): מנסים כמה סידורים עד שהאותיות שלה נמצאות בתשבץ
    const teacherP = String(ctx.L.p || '').split(/[,،]/).map(s => s.trim()).filter(Boolean);
    const fits = (lay0, w) => { const cnt = {}; lay0.cells.forEach(c => { cnt[c.ch] = (cnt[c.ch] || 0) + 1; }); return letters(w).split('').every(ch => cnt[ch]-- > 0); };
    let lay = layout(words, r);
    for (let t = 0; t < 8 && teacherP.length && !teacherP.some(w => fits(lay, w)); t++) {
      const l2 = layout(words, r);
      if (l2.placed.length >= lay.placed.length) lay = l2;
    }
    const grid = {};
    lay.cells.forEach(c => { grid[key(c.y - lay.minY, c.x - lay.minX)] = c.ch; });
    const pl = lay.placed.map(p => ({ ...p, y: p.y - lay.minY, x: p.x - lay.minX }));
    // מספור לפי סדר הקריאה: שורה אחרי שורה, מימין לשמאל
    const starts = {};
    pl.forEach(p => { starts[key(p.y, p.x)] = 1; });
    let n = 0; const num = {};
    for (let y = 0; y < lay.H; y++) for (let x = 0; x < lay.W; x++) if (starts[key(y, x)]) num[key(y, x)] = ++n;
    pl.forEach(p => { p.n = num[key(p.y, p.x)]; p.cells = Array.from({ length: p.a.length }, (_, i) => key(p.y + (p.d === 'v' ? i : 0), p.x + (p.d === 'h' ? i : 0))); });
    pl.sort((a, b) => a.n - b.n);
    // מילת הפתרון
    const fromTitle = plain(ctx.L.t).split(/[\s\-–,.:()"״'׳]+/).filter(s => letters(s).length >= 3 && letters(s).length <= 7 && !STOP.includes(s));
    // אם אף מילה לא נכנסת: מילים אחרות מהרשימה, ובסוף אחת מהתשובות עצמן
    const own = !(ctx.L.src && (ctx.L.src.b || ctx.L.src.mix)) && teacherP.length;
    const spare = shuffle(ctx.L.items.map(x => x.w).filter(w => letters(w).length >= 3 && letters(w).length <= 6 && !pl.some(p => p.w === w)), r)
      .concat(shuffle(pl.map(p => p.w).filter(w => letters(w).length >= 3 && letters(w).length <= 6), r));
    const cand = teacherP.concat(teacherP.length ? [] : fromTitle, spare);
    let sol = null, solMiss = '';
    const byLetter = {};
    Object.keys(grid).forEach(k => { (byLetter[grid[k]] = byLetter[grid[k]] || []).push(k); });
    for (const c of cand) {
      const a = letters(c); if (a.length < 2) continue;
      const pool = {}; Object.keys(byLetter).forEach(ch => { pool[ch] = shuffle(byLetter[ch], r); });
      const cells = [];
      let miss = '';
      for (const ch of a) { const k = pool[ch] && pool[ch].pop(); if (!k) { miss = ch; break; } cells.push(k); }
      if (!miss) { sol = { word: plain(c), a, cells }; break; }
      if (own && c === teacherP[0] && !solMiss) solMiss = miss + '|' + plain(c);
    }
    return { W: lay.W, H: lay.H, grid, num, words: pl, missed: lay.missed, sol, solMiss };
  }

  const solIdx = st => { const m = {}; if (st.sol) st.sol.cells.forEach((k, i) => { m[k] = (m[k] || []).concat(i + 1); }); return m; };
  const clueLine = (p, ans) => `<li data-w="${p.n}${p.d}"><b>${p.n}.</b> ${esc(p.c)} <span class="cw-len">(${p.a.length})</span>${mm(p.m)}${ans ? ` <b class="cw-ans">${esc(p.w)}</b>` : ''}</li>`;

  function mount(stage, ctx, st) {
    const val = {}, si = solIdx(st), t0 = Date.now();
    let sel = null, hints = 0, finished = false;
    const kbOn = matchMedia('(pointer:coarse)').matches;
    stage.innerHTML = `
      <div class="cw">
        <div class="cw-main">
          <div class="cw-cur" id="cw-cur">בוחרים משבצת ומתחילים לכתוב</div>
          <div class="cw-board" id="cw-board"><div class="cw-grid" id="cw-grid" style="grid-template-columns:repeat(${st.W},var(--cs))">
            ${Array.from({ length: st.H }, (_, y) => Array.from({ length: st.W }, (_, x) => {
              const k = key(y, x);
              if (!st.grid[k]) return '<div class="cw-x"></div>';
              return `<div class="cw-c" data-k="${k}">${st.num[k] ? `<span class="cw-n">${st.num[k]}</span>` : ''}${si[k] ? `<span class="cw-s">${si[k][0]}</span>` : ''}<span class="cw-l"></span></div>`;
            }).join('')).join('')}
          </div></div>
          ${st.sol ? `<div class="cw-sol"><span>מילת הפתרון:</span>${st.sol.a.split('').map((_, i) => `<span class="cw-sb" data-i="${i}"><i>${i + 1}</i><b></b></span>`).join('')}</div>` : ''}
          <div class="cw-kb" id="cw-kb" ${kbOn ? '' : 'hidden'}>
            ${['קראטוןםפ', 'שדגכעיחלךף', 'זסבהנמצתץ'].map(r => `<div>${r.split('').map(ch => `<button data-ch="${ch}">${ch}</button>`).join('')}${r[0] === 'ז' ? '<button data-ch="⌫" class="wide">⌫</button>' : ''}</div>`).join('')}
          </div>
        </div>
        <aside class="cw-clues">
          <h3>מאוזן ←</h3><ol>${st.words.filter(p => p.d === 'h').map(p => clueLine(p)).join('')}</ol>
          <h3>מאונך ↓</h3><ol>${st.words.filter(p => p.d === 'v').map(p => clueLine(p)).join('')}</ol>
          ${st.missed.length ? `<p class="small muted">לא נכנסו לתשבץ: ${esc(st.missed.map(m => m.w).join(', '))}</p>` : ''}
          ${st.solMiss && !ctx.task ? `<p class="small muted">מילת הפתרון "${esc(st.solMiss.split('|')[1])}" לא נכנסה, כי אין בתשבץ את האות ${esc(st.solMiss.split('|')[0])}${st.sol ? '. במקומה נבחרה מילה אחרת' : ''}. אפשר ללחוץ "🔄 ערבוב".</p>` : ''}
        </aside>
      </div>`;
    ctx.tools.innerHTML = `<button class="btn ghost sm" id="cw-check">✔ בדיקה</button><button class="btn ghost sm" id="cw-hint">💡 אות</button>
      <button class="btn ghost sm ico" id="cw-kbt" title="מקלדת על המסך">⌨️</button>
      ${ctx.task ? '' : '<button class="btn ghost sm" id="cw-show">👁️ פתרון</button><button class="btn ghost sm" id="cw-again">🔄 ערבוב</button>'}`;
    const grid = stage.querySelector('#cw-grid'), board = stage.querySelector('#cw-board');
    const cellEl = k => grid.querySelector(`[data-k="${k}"]`);
    const wordsAt = k => st.words.filter(p => p.cells.includes(k));
    const same = (a, b) => a && b && letters(a) === letters(b);

    function size() {
      const main = stage.querySelector('.cw-main');
      const extra = (stage.querySelector('.cw-cur').offsetHeight || 0) + (stage.querySelector('.cw-sol') ? 70 : 0) + (stage.querySelector('#cw-kb').hidden ? 0 : stage.querySelector('#cw-kb').offsetHeight + 10) + 30;
      const cs0 = getComputedStyle(stage), pad = parseFloat(cs0.paddingTop) + parseFloat(cs0.paddingBottom);
      const avH = innerWidth > 820 ? stage.clientHeight - pad - extra : Math.max(300, innerHeight * 0.7 - extra);
      const cs = Math.max(22, Math.min(58, Math.floor(Math.min((main.clientWidth - 8) / st.W, avH / st.H))));
      grid.style.setProperty('--cs', cs + 'px');
    }
    function paint() {
      grid.querySelectorAll('.cw-c').forEach(el => {
        const k = el.dataset.k, v = val[k] || '';
        el.querySelector('.cw-l').textContent = v;
        el.classList.toggle('w', !!(sel && sel.p.cells.includes(k)));
        el.classList.toggle('cur', !!(sel && sel.k === k));
      });
      stage.querySelectorAll('.cw-clues li').forEach(li => li.classList.toggle('on', !!(sel && li.dataset.w === sel.p.n + sel.p.d)));
      stage.querySelector('#cw-cur').innerHTML = sel ? `<b>${sel.p.n} ${sel.p.d === 'h' ? 'מאוזן' : 'מאונך'}:</b> ${esc(sel.p.c)} <span class="cw-len">(${sel.p.a.length})</span>${mm(sel.p.m)}` : 'בוחרים משבצת ומתחילים לכתוב';
      if (st.sol) stage.querySelectorAll('.cw-sb').forEach(b => { b.querySelector('b').textContent = val[st.sol.cells[+b.dataset.i]] || ''; });
    }
    function choose(k, d) {
      const ws = wordsAt(k); if (!ws.length) return;
      let p = ws.find(w => w.d === d) || ws[0];
      sel = { k, p };
      paint();
    }
    function done() {
      const ks = Object.keys(st.grid);
      if (ks.some(k => !val[k])) return;
      if (ks.every(k => same(val[k], st.grid[k]))) {
        if (finished) return; finished = true;
        const sec = Math.round((Date.now() - t0) / 1000);
        M.win(stage, 'כל הכבוד! התשבץ פתור', (st.sol ? 'מילת הפתרון: <b>' + esc(st.sol.word) + '</b> · ' : '') + 'הזמן: ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'), ctx, { stars: hints === 0 ? 3 : hints <= 3 ? 2 : 1 });
        ctx.done(hints === 0 ? 3 : hints <= 3 ? 2 : 1);
      } else K.toast('התשבץ מלא, אבל יש טעויות. לחצו "✔ בדיקה" כדי לראות איפה.');
    }
    function type(ch) {
      if (!sel || finished) return;
      if (ch === '⌫') {
        if (val[sel.k]) { delete val[sel.k]; }
        else { const i = sel.p.cells.indexOf(sel.k); if (i > 0) { sel.k = sel.p.cells[i - 1]; delete val[sel.k]; } }
        cellEl(sel.k).classList.remove('bad'); paint(); return;
      }
      val[sel.k] = ch; cellEl(sel.k).classList.remove('bad');
      const i = sel.p.cells.indexOf(sel.k);
      if (i < sel.p.cells.length - 1) sel.k = sel.p.cells[i + 1];
      K.snd.tick(); paint(); done();
    }
    function move(dy, dx) {
      if (!sel) return;
      let [y, x] = sel.k.split(',').map(Number);
      for (let s = 0; s < 20; s++) { y += dy; x += dx; if (y < 0 || x < 0 || y >= st.H || x >= st.W) return; if (st.grid[key(y, x)]) return choose(key(y, x), dy ? 'v' : 'h'); }
    }
    grid.addEventListener('click', e => {
      const c = e.target.closest('.cw-c'); if (!c) return;
      const k = c.dataset.k;
      if (sel && sel.k === k) { const other = wordsAt(k).find(w => w !== sel.p); if (other) { sel.p = other; paint(); } return; }
      choose(k, sel ? sel.p.d : 'h');
    });
    stage.querySelector('.cw-clues').addEventListener('click', e => {
      const li = e.target.closest('[data-w]'); if (!li) return;
      const p = st.words.find(w => w.n + w.d === li.dataset.w); if (!p) return;
      sel = { k: p.cells.find(k => !val[k]) || p.cells[0], p }; paint();
    });
    stage.querySelector('#cw-kb').addEventListener('click', e => { const b = e.target.closest('[data-ch]'); if (b) type(b.dataset.ch); });
    document.onkeydown = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.shade')) return;
      if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); return type('⌫'); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); return move(0, 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); return move(0, -1); }
      if (e.key === 'ArrowDown') { e.preventDefault(); return move(1, 0); }
      if (e.key === 'ArrowUp') { e.preventDefault(); return move(-1, 0); }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault(); if (!sel) return;
        const i = st.words.indexOf(sel.p), p = st.words[(i + (e.shiftKey ? -1 : 1) + st.words.length) % st.words.length];
        sel = { k: p.cells.find(k => !val[k]) || p.cells[0], p }; return paint();
      }
      const ch = keyLetter(e.key); if (ch) { e.preventDefault(); type(ch); }
    };
    document.getElementById('cw-check').onclick = () => {
      let bad = 0, empty = 0;
      Object.keys(st.grid).forEach(k => { const el = cellEl(k); if (!val[k]) { empty++; return; } const wrong = !same(val[k], st.grid[k]); el.classList.toggle('bad', wrong); if (wrong) bad++; });
      if (bad) { K.snd.down(); K.toast(bad === 1 ? 'יש אות אחת לא נכונה (מסומנת באדום)' : 'יש ' + bad + ' אותיות לא נכונות (מסומנות באדום)'); }
      else { K.snd.up(); K.toast(empty ? 'הכל נכון עד עכשיו! נשארו ' + empty + ' משבצות' : 'הכל נכון!'); }
    };
    document.getElementById('cw-hint').onclick = () => {
      if (!sel) return K.toast('קודם בוחרים משבצת');
      const k = sel.p.cells.find(x => !same(val[x], st.grid[x])); if (!k) return K.toast('המילה הזאת כבר נכונה');
      hints++; val[k] = st.grid[k]; cellEl(k).classList.add('hint'); cellEl(k).classList.remove('bad'); paint(); done();
    };
    document.getElementById('cw-kbt').onclick = () => { const kb = stage.querySelector('#cw-kb'); kb.hidden = !kb.hidden; size(); };
    const sh = document.getElementById('cw-show');
    if (sh) sh.onclick = () => { Object.keys(st.grid).forEach(k => { val[k] = st.grid[k]; }); hints = 99; paint(); };
    const ag = document.getElementById('cw-again'); if (ag) ag.onclick = ctx.again;
    addEventListener('resize', size);
    size(); requestAnimationFrame(size);
    if (st.words.length) choose(st.words[0].cells[0], st.words[0].d);
    return { state: st, stop() { removeEventListener('resize', size); } };
  }

  function print(ctx, st, kind) {
    const teach = kind === 'teacher', si = solIdx(st);
    const two = st.words.length > 18, cs = Math.min(1.25, 17.5 / st.W, (two ? 19 : 11.5) / st.H).toFixed(2);   // הרבה מילים: התשבץ בעמוד אחד, וההגדרות בעמוד השני
    const fin = (k, ch) => { const [y, x] = k.split(',').map(Number); const ends = st.words.some(p => p.cells[p.cells.length - 1] === key(y, x)); return ends && TOFIN[ch] ? TOFIN[ch] : ch; };
    const html = `<table class="pr-cw" style="--pcs:${cs}cm;width:${(cs * st.W).toFixed(2)}cm;height:${(cs * st.H).toFixed(2)}cm">${Array.from({ length: st.H }, (_, y) => `<tr>${Array.from({ length: st.W }, (_, x) => {
      const k = key(y, x); if (!st.grid[k]) return '<td class="x"></td>';
      return `<td>${st.num[k] ? `<i>${st.num[k]}</i>` : ''}${si[k] ? `<u>${si[k][0]}</u>` : ''}${teach ? `<b>${fin(k, st.grid[k])}</b>` : ''}</td>`;
    }).join('')}</tr>`).join('')}</table>
      <div class="pr-cwclues${two ? ' p2' : ''}"><div><h3>מאוזן ←</h3><ol>${st.words.filter(p => p.d === 'h').map(p => clueLine(p, teach)).join('')}</ol></div>
      <div><h3>מאונך ↓</h3><ol>${st.words.filter(p => p.d === 'v').map(p => clueLine(p, teach)).join('')}</ol></div></div>
      ${st.sol ? `<div class="pr-sol"><span>מילת הפתרון:</span>${st.sol.a.split('').map((ch, i) => `<span class="pr-sb"><i>${i + 1}</i>${teach ? ch : ''}</span>`).join('')}</div>` : ''}`;
    return { title: 'תשבץ - ' + ctx.L.t + (teach ? ' (פתרון)' : ''), html, noName: teach };
  }

  M.add({
    id: 'tashbetz', name: 'תשבץ', icon: '✏️', color: '#5b2a86', theme: 'malchut',
    line: 'פותרים הגדרות. התשובות משתלבות, ומהאותיות המסומנות יוצאת מילת פתרון.',
    check(L) { return L.items.filter(x => x.c && letters(x.w).length >= 2).length < 4 ? 'בתשבץ צריך לפחות 4 מילים עם הסבר' : ''; },
    build, mount, print,
    help: ctx => `<ul class="mk-help">
      <li>נוגעים במשבצת וכותבים. אפשר במקלדת (גם אם היא באנגלית) או במקלדת שעל המסך ⌨️.</li>
      <li>נגיעה שנייה באותה משבצת מחליפה בין מאוזן למאונך. אפשר גם לגעת בהגדרה ברשימה.</li>
      <li>"מאוזן" נכתב מימין לשמאל, "מאונך" מלמעלה למטה. אותיות סופיות אפשר לכתוב כרגילות.</li>
      <li>האותיות עם המספר הקטן בפינה יוצרות את <b>מילת הפתרון</b> שמתחת לתשבץ.</li>
      <li>"✔ בדיקה" מסמנת טעויות באדום. "💡 אות" נותנת אות אחת במילה שנבחרה.</li>
      ${ctx.task ? '' : '<li>את מילת הפתרון בוחרים כשכותבים רשימה חדשה. אם האותיות שלה לא נמצאות בתשבץ, לוחצים "🔄 ערבוב".</li>'}
    </ul>`
  });
})();
