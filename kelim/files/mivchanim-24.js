// "24 חידות לכל נושא": 24 סוגים, 8 בכל רמה, מתוך המאגר (mischakim-maagar.js) ומקטעי הפסוקים (mischakim-pesukim.js).
// המורה בוחר רמה אחת, שתיים או את כולן יחד, ואילו סוגים. כל חידה היא חלק רגיל של הדף (mivchanim-sheelot.js), ואפשר לשנות אותה אחר כך.
// כאן גם ארבעה סוגי game חדשים: chaser אותיות חסרות, gimatria, rashei ראשי תיבות, nachash שביל אותיות.
// MV24.KINDS = [{ id, lv, ic, name }]   MV24.build(נושא, { kinds: [ids], wl: רמת המילים או 0, more: אתגר }) → { t, list: [חלקים], skip: [שמות שלא נכנסו] }
// צריך לפניו: klei.js, mivchanim-sheelot.js, mivchanim-mischak.js, mivchanim-chidot.js
window.MV24 = (function () {
  'use strict';
  const { esc } = K, S = MVS, X = MVX, { R, memo, fit, L } = X, st = S.strip;
  const gapHtml = t => esc(t).replace(/_{2,}/g, '<span class="gap"></span>'), oneW = w => !/\s/.test(w.trim());
  const need = (n, t) => q => q.pairs.filter(p => p[0].trim()).length < n ? t : '';

  /* ===================================================================
     🧩 אותיות חסרות: חלק מהאותיות של כל מילה נמחקו
     =================================================================== */
  const chaser = (q, v) => memo(q, v, () => {
    const r = R(q, v), part = [.34, .5, .62][(q.lv || 1) - 1];
    return q.pairs.filter(p => oneW(p[0]) && L(p[0]).length > 1).slice(0, 10).map(p => {
      const W = [...st(p[0])], at = W.map((c, i) => /[א-תA-Za-z]/.test(c) ? i : -1).filter(i => i >= 0), n = Math.max(1, Math.min(at.length - 1, Math.round(at.length * part)));
      return { W, c: p[1], hide: new Set(M.shuffle(at, r).slice(0, n)) };
    });
  });
  const hChaser = (q, v, sol) => fit(`<div class="sk cz"><div class="qs">${chaser(q, v).map((x, i) => `<div><b>${i + 1}.</b><span class="bx1">${x.W.map((c, j) => /[א-תA-Za-z]/.test(c) ? `<i class="${x.hide.has(j) ? sol ? 's' : 'h' : ''}">${x.hide.has(j) && !sol ? '' : esc(c)}</i>` : `<u>${esc(c)}</u>`).join('')}</span><span class="c">${gapHtml(x.c)}</span></div>`).join('')}</div></div>`, 28);

  /* ===================================================================
     🔢 גימטריה: מחשבים כל מילה, ומוצאים לאיזה מספר היא שייכת
     =================================================================== */
  const val = w => S.cipher(w).flat().reduce((s, x) => s + (typeof x === 'number' ? x : 0), 0), KEY = S.cipherKey('אבגדהוזחטיכלמנסעפצקרשת');
  const gWords = q => { const seen = {}; return q.pairs.filter(p => { const n = val(p[0]); return oneW(p[0]) && L(p[0]).length > 1 && L(p[0]).length < 8 && n > 9 && !seen[n] && (seen[n] = 1); }); };
  const gimatria = (q, v) => memo(q, v, () => { const r = R(q, v), P = M.shuffle(gWords(q), r).slice(0, q.mx || [6, 8, 10][(q.lv || 1) - 1]); return { words: M.shuffle(P.map(p => p[0]), r), rows: P.map(p => [val(p[0]), p[0]]).sort((a, b) => a[0] - b[0]) }; });
  function hGimatria(q, v, sol) {
    const s = gimatria(q, v);
    return fit(`<div class="gi"><div class="ck">${KEY.map(x => `<span>${x[0]} = <b>${x[1]}</b></span>`).join('')}</div><div class="wb">${s.words.map(w => `<span>${esc(w)}</span>`).join('')}</div><div class="gr">${s.rows.map(x => `<div><b>${x[0]}</b><span>=</span><u>${sol ? `<b class="s">${esc(x[1])}</b>` : ''}</u></div>`).join('')}</div></div>`, 28);
  }

  /* ===================================================================
     🔠 ראשי תיבות: נשארה רק האות הראשונה של כל מילה בפסוק
     =================================================================== */
  const split = t => t.replace(/\u05be/g, ' ').trim().split(/\s+/);
  const rList = q => q.pairs.filter(p => split(p[0]).length > 2 && split(p[0]).length < 13).slice(0, q.mx || [2, 3, 4][(q.lv || 1) - 1]);
  const hRashei = (q, v, sol) => fit(`<div class="rt">${rList(q).map((p, i) => `<div class="r"><b class="n">${i + 1}.</b><div class="rs">${split(p[0]).map(w => `<span style="--n:${Math.max(2.4, st(w).length * .72 + .9).toFixed(1)}em">${sol ? `<b class="s">${esc(w)}</b>` : `<b>${esc(/^ה'/.test(st(w)) ? "ה'" : st(w).slice(0, 1))}</b>`}</span>`).join('')}</div>${p[1] ? `<small>📖 ${esc(p[1])}</small>` : ''}</div>`).join('')}</div>`, 29);

  /* ===================================================================
     🐍 שביל אותיות: הפסוק מתפתל בתוך טבלת אותיות, מהכניסה ועד הסוף
     =================================================================== */
  // מסלול שעובר בכל המשבצות: מתחילים מנחש ישר, ומערבבים אותו מהקצוות (backbite)
  function trail(w, h, r) {
    let P = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) P.push([y % 2 ? w - 1 - x : x, y]);
    const n = w * h; for (let t = 0; t < n * 24; t++) {
      if (r() < .5) P.reverse(); const e = P[n - 1], D = [[0, 1], [1, 0], [0, -1], [-1, 0]][Math.floor(r() * 4)], x = e[0] + D[0], y = e[1] + D[1]; if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const i = P.findIndex(p => p[0] === x && p[1] === y); if (i < n - 2) P = P.slice(0, i + 1).concat(P.slice(i + 1).reverse());
    }
    return P;
  }
  const letOf = t => st(t).replace(/[^א-ת]/g, ''), nList = q => q.pairs.filter(p => { const n = letOf(p[0]).length; return n > 11 && n < 49; }).slice(0, q.mx || 2);
  const nachash = (q, v) => memo(q, v, () => { const r = R(q, v); return nList(q).map(p => {
    const A = [...letOf(p[0])], n = A.length; let b = null; for (let h = 3; h < 7; h++) for (let w = h; w < 10; w++) { const z = w * h - n; if (z >= 0 && (!b || z * 3 + (w - h) < b.s)) b = { w, h, s: z * 3 + (w - h) }; }
    const P = trail(b.w, b.h, r), g = Array.from({ length: b.h }, () => Array(b.w).fill('')); P.forEach((c, i) => { g[c[1]][c[0]] = i < n ? A[i] : M.ALEF[Math.floor(r() * 22)]; });
    return { p, n, P, g, w: b.w, h: b.h };
  }); });
  function hNachash(q, v, sol) {
    const c = 2.05;
    return nachash(q, v).map((s, i, all) => { const a = s.P[0], z = s.P[s.n - 1], at = p => `${((s.w - p[0] - .5) * c).toFixed(2)},${((p[1] + .5) * c).toFixed(2)}`;
      return `<div class="nh">${s.p[1] ? `<div class="jk">${all.length > 1 ? i + 1 + '. ' : ''}📖 ${esc(s.p[1])}</div>` : ''}` + fit(`<div class="nb"><table style="--c:${c}em">${s.g.map((row, y) => `<tr>${row.map((ch, x) => `<td class="${x === a[0] && y === a[1] ? 'a' : x === z[0] && y === z[1] ? 'z' : ''}">${ch}</td>`).join('')}</tr>`).join('')}</table>${sol ? `<svg viewBox="0 0 ${s.w * c} ${s.h * c}" direction="ltr"><polyline points="${s.P.slice(0, s.n).map(at).join(' ')}"/></svg>` : ''}</div>`, s.w * c + .4) + `<div class="anw">${sol ? `<b class="s">${esc(s.p[0])}</b>` : '<u></u>'}</div></div>`; }).join('');
  }

  X.plus('chaser', { name: 'אותיות חסרות', niq: 'אוֹתִיּוֹת חֲסֵרוֹת', ic: '🧩', more: 'אתגר: כתבו משפט עם אחת המילים שהשלמתם:', state: chaser, html: hChaser, lack: need(4, 'צריך לפחות 4 מילים'), answer: () => '',
    how: () => ['השלימו את האותיות החסרות. הרמז יעזור לכם.', 'הַשְׁלִימוּ אֶת הָאוֹתִיּוֹת הַחֲסֵרוֹת. הָרֶמֶז יַעֲזֹר לָכֶם.'] });
  X.plus('gimatria', { name: 'גימטריה', niq: 'גִּימַטְרִיָּה', ic: '🧮', more: 'אתגר: חשבו את הגימטריה של השם שלכם:', state: gimatria, html: hGimatria, lack: q => gWords(q).length < 4 ? 'צריך לפחות 4 מילים, כל אחת עם גימטריה אחרת' : '', answer: (q, v) => gimatria(q, v).rows.map(x => x.join(' = ')).join(', '),
    how: () => ['חשבו את הגימטריה של כל מילה שבמסגרת, וכתבו אותה ליד המספר שלה.', 'חַשְּׁבוּ אֶת הַגִּימַטְרִיָּה שֶׁל כָּל מִלָּה שֶׁבַּמִּסְגֶּרֶת, וְכִתְבוּ אוֹתָהּ לְיַד הַמִּסְפָּר שֶׁלָּהּ.'] });
  X.plus('rashei', { name: 'ראשי תיבות', niq: 'רָאשֵׁי תֵּבוֹת', ic: '🔠', more: 'אתגר: כתבו ראשי תיבות של פסוק אחר שאתם מכירים, ותנו לחבר לפענח:', psk: true, state: (q) => rList(q), html: hRashei, lack: q => rList(q).length < 1 ? 'צריך לפחות פסוק אחד, של 3 עד 12 מילים' : '', answer: q => rList(q).map(p => p[0]).join('; '),
    how: () => ['מכל מילה בפסוק נשארה רק האות הראשונה. כתבו את הפסוק המלא. אפשר להיעזר בחומש, לפי מראה המקום.', 'מִכָּל מִלָּה בַּפָּסוּק נִשְׁאֲרָה רַק הָאוֹת הָרִאשׁוֹנָה. כִּתְבוּ אֶת הַפָּסוּק הַמָּלֵא. אֶפְשָׁר לְהֵעָזֵר בַּחֻמָּשׁ, לְפִי מַרְאֵה הַמָּקוֹם.'] });
  X.plus('nachash', { name: 'שביל אותיות', niq: 'שְׁבִיל אוֹתִיּוֹת', ic: '🐾', more: 'אתגר: הכינו שביל אותיות משלכם לחבר, עם המילים:', psk: true, state: nachash, html: hNachash, lack: q => nList(q).length < 1 ? 'צריך לפחות פסוק אחד, של 12 עד 48 אותיות' : '', answer: q => nList(q).map(p => p[0]).join('; '),
    how: () => ['הפסוק מסתתר בתוך הטבלה. מתחילים באות שבעיגול, ועוברים בכל פעם למשבצת שנוגעת בה מהצד, עד המשבצת הכהה. כתבו את הפסוק.', 'הַפָּסוּק מִסְתַּתֵּר בְּתוֹךְ הַטַּבְלָה. מַתְחִילִים בָּאוֹת שֶׁבָּעִגּוּל, וְעוֹבְרִים בְּכָל פַּעַם לַמִּשְׁבֶּצֶת שֶׁנּוֹגַעַת בָּהּ מֵהַצַּד, עַד הַמִּשְׁבֶּצֶת הַכֵּהָה. כִּתְבוּ אֶת הַפָּסוּק.'] });

  /* ===================================================================
     24 הסוגים
     =================================================================== */
  const sd = () => 1 + Math.floor(K.rnd() * 99999), mm = m => m ? { m } : {}, first = m => (m || '').split(/\s*;\s*/)[0];
  // C = { items(n) = לפחות n מילים ברמה שנבחרה (או ברמה הבאה, אם אין מספיק), pes(n, תנאי), B } . clue = הרמז לפי הרמה
  const game = (g, f) => C => { const q = S.make('game', Object.assign({ g, lv: C.lv, sd: sd() }, f(C))); return S.lack(q) ? [] : [q]; };
  const words = (n, max, one) => C => ({ pairs: K.shuffle(C.items(n).filter(x => !one || oneW(x.w))).slice(0, max).map(x => [x.w, C.clue(x)]) });
  const bankQ = want => C => S.fromBank({ items: C.items(6).map(x => ({ w: x.w, c: C.clue(x), m: x.m })), z: C.z }, want);
  // מחליפים בקטע את המילה הראשונה ששווה ל-w
  const swap = (t, w, by) => { let done = false; return t.split(/(\s+|\u05be)/).map(x => !done && x.replace(/[^\u0591-\u05c7א-ת']/g, '') === w ? (done = true, by) : x).join(''); };
  // מילים אחרות מאותו נושא, באורך דומה. קודם אלה שאין להן קשר לרמז, כדי שלא תצא תשובה "לא נכונה" שבעצם נכונה
  const stems = t => st(t).split(/[^א-ת]+/).filter(w => w.length > 3).map(w => w.replace(/^[ובלכמשה](?=...)/, '').slice(0, 4)), near = (x, y) => { const A = new Set(stems(`${x.w} ${x.e} ${x.h}`)); return stems(`${y.w} ${y.e} ${y.h}`).filter(s => A.has(s)).length; };
  const others = (C, x, n) => { const len = a => Math.abs(L(a.w).length - L(x.w).length); return K.shuffle(C.all.filter(y => y.w !== x.w && !(x.e + x.h).includes(y.w))).map(y => [Math.min(3, near(x, y)) * 4 + len(y), y]).sort((a, b) => a[0] - b[0]).slice(0, n + 3).map(a => a[1].w); }, other = (C, x) => K.shuffle(others(C, x, 1))[0];
  // טענה שלמה: "מילה: הסבר". כשהרמז הוא פסוק עם מקום ריק, הפסוק נשאר כמו שהוא ולא נכתב בטעות
  const claim = (C, x, w) => { const c = noGap(C, x); return S.GAP.test(c) ? `המילה החסרה היא "${w}": ${c}` : /[?？]$/.test(c) ? `${c} התשובה: ${w}` : `${w}: ${c}`; };
  const noGap = (C, x) => [C.clue(x), x.e, x.h].find(c => c && !S.GAP.test(c)) || C.clue(x);
  const KINDS = [
    ['tifzoret', 1, 'תפזורת', game('tifzoret', words(8, 14, true))],
    ['mess', 1, 'מילים מבולבלות', game('mess', C => Object.assign({ c: 1 }, words(6, 8, true)(C)))],
    ['kavim', 1, 'קווים ואותיות', game('kavim', words(8, 16))],
    ['nistar', 1, 'ציור נסתר', game('nistar', words(8, 16))],
    ['chaser', 1, 'אותיות חסרות', game('chaser', words(6, 9, true))],
    ['choice', 1, 'בחירת תשובה', C => K.shuffle(C.items(6)).slice(0, 6).map(x => { const c = C.clue(x); return S.make('choice', Object.assign({ q: S.GAP.test(c) || /[?？]$/.test(c) ? c : 'מי או מה? ' + c, a: x.w, w: K.shuffle(others(C, x, 3)).slice(0, 3) }, mm(x.m))); })],
    ['tf', 1, 'נכון או לא נכון', C => K.shuffle(C.items(7)).slice(0, 7).map((x, i) => { const yes = i % 2 === 0, w = yes ? x.w : other(C, x); return S.make('tf', Object.assign({ q: claim(C, x, w), a: yes ? S.YES : S.NO }, mm(x.m))); })],
    ['match', 1, 'התאמה', C => bankQ({ match: C.items(6).length > 9 ? 2 : 1 })(C)],
    ['tashbetz', 2, 'תשבץ', game('tashbetz', words(10, 18, true))],
    ['sod', 2, 'מילה סודית', game('sod', C => { const j = X.joke(C.lv); return Object.assign(words(8, 16)(C), { j: j[0], s: j[1] }); })],
    ['mavoch', 2, 'מבוך תשובות', game('mavoch', words(10, 20))],
    ['fill', 2, 'השלמת פסוקים', C => { const P = C.pes(5, x => x.w && x.t.split(/\s+/).length > 2).slice(0, 6).map(x => ({ t: swap(x.t, x.w, '___'), w: x.w, m: x.m })).filter(x => S.GAP.test(x.t)); return P.length > 3 ? P.map(x => S.make('fill', Object.assign({ q: x.t, a: x.w }, mm(x.m)))) : P.map(x => S.make('fill', Object.assign({ q: x.t, a: x.w }, mm(x.m)))).concat(S.fromBank({ items: C.all.filter(x => S.GAP.test(x.e) && !P.some(p => st(p.w).includes(x.w))).map(x => ({ w: x.w, c: x.e, m: x.m })), z: [] }, { fill: 6 - P.length })); }],
    ['order', 2, 'סדר המאורעות', C => {
      if (C.z.length > 3) return S.fromBank({ items: [], z: C.z }, { order: 1 });
      const P = C.byTorah(5); return P.length > 3 ? [S.make('order', { q: 'סדרו את הפסוקים לפי הסדר שלהם בתורה', items: P.map(x => x.t) })] : []; }],
    ['odd', 2, 'מה לא שייך', C => { const Y = K.shuffle(C.P.yes), N = K.shuffle(C.P.no), n = Math.min(6, Math.floor(Y.length / 3), N.length); return Array.from({ length: n }, (_, i) => S.make('odd', { q: C.torah ? 'איזו מילה לא כתובה בפרשה?' : 'מה לא קשור לנושא?', a: N[i], w: Y.slice(i * 3, i * 3 + 3) })); }],
    ['miani', 2, 'מי או מה אני', C => K.shuffle(C.items(6, x => x.e && x.h)).sort((a, b) => S.GAP.test(a.e + a.h) - S.GAP.test(b.e + b.h)).slice(0, 6).map(x => S.make('short', Object.assign({ q: `רמז ראשון: ${x.h}. רמז שני: ${x.e}. מי או מה אני?`.replace(/([?？.])\. /g, '$1 '), a: x.w, n: 1 }, mm(x.m))))],
    ['pmess', 2, 'פסוק מבולבל', C => C.pes(4, x => { const n = x.t.split(/\s+/).length; return n > 3 && n < 9; }).slice(0, 5).map(x => S.make('mess', Object.assign({ q: 'סדרו את המילים, וכתבו את הפסוק:', a: x.t }, mm(x.m))))],
    ['taaluma', 3, 'תעלומה', game('taaluma', words(8, 16))],
    ['code', 3, 'כתב סתרים', C => C.pes(2, x => { const n = letOf(x.t).length; return n > 9 && n < 31; }).slice(0, 2).map(x => S.make('code', Object.assign({ q: 'פענחו את הפסוק. כל מספר הוא אות, לפי הגימטריה:', a: st(x.t).replace(/\u05be/g, ' ') }, mm(x.m))))],
    ['fix', 3, 'תיקון טעות', C => K.shuffle(C.items(6)).slice(0, 6).map(x => S.make('fix', Object.assign({ q: claim(C, x, other(C, x)), a: claim(C, x, x.w) }, mm(x.m))))],
    ['gimatria', 3, 'גימטריה', game('gimatria', words(10, 20, true))],
    ['rashei', 3, 'ראשי תיבות', game('rashei', C => ({ mx: 4, pairs: C.pes(3, x => { const n = split(x.t).length; return n > 3 && n < 9; }).slice(0, 4).map(x => [x.t, x.m]) }))],
    ['nachash', 3, 'שביל אותיות', game('nachash', C => ({ mx: 2, pairs: C.pes(2, x => { const n = letOf(x.t).length; return n > 15 && n < 37; }).slice(0, 2).map(x => [x.t, x.m]) }))],
    ['eifo', 3, 'איפה זה כתוב', C => { const seen = {}, P = C.pes(9).filter(x => { const m = first(x.m); return !seen[m] && (seen[m] = 1); }).slice(0, 6); return P.length > 3 ? [S.make('match', { q: C.torah ? 'התאימו לכל מראה מקום את הפסוק שכתוב בו' : 'התאימו לכל מקור את מה שכתוב בו', pairs: P.map(x => [first(x.m), x.t]) })] : []; }],
    ['table', 3, 'טבלה למילוי', C => { const I = K.shuffle(C.items(7, x => !/[|[\]]/.test(x.w + x.e + x.h))).sort((a, b) => S.GAP.test(noGap(C, a)) - S.GAP.test(noGap(C, b))).slice(0, 7); return I.length > 3 ? [S.make('table', { q: 'השלימו את הטבלה', a: 'המילה | הרמז | איפה זה כתוב\n' + I.map((x, i) => { const m = first(x.m); return i % 2 && m ? `${x.w} | ${noGap(C, x)} | [${m}]` : `[${x.w}] | ${noGap(C, x)} | ${m || '—'}`; }).join('\n') })] : []; }]
  ].map(x => ({ id: x[0], lv: x[1], name: x[2], ic: { choice: '🔘', tf: '⚖️', match: '🔗', fill: '✏️', order: '🔢', odd: '🚫', miani: '🎭', pmess: '🧵', code: '🔐', fix: '🛠️', eifo: '📖', table: '▦' }[x[0]] || X.ICON[x[0]], make: x[3] }));
  const RAMOT = { 1: 'קל', 2: 'בינוני', 3: 'קשה' };

  // כל המילים של הנושא: v = רמה, e = הרמז הקל, h = הרמז הקשה
  function items(id) {
    const r = ((window.MAAGAR || {}).reshimot || {})[id]; if (!r) return [];
    return r.s.split('\n').map(l => /^([123])\s+(\S+)\s*=\s*(.+?)(?:\s*\[([^\[\]]+)\])?$/.exec(l.trim())).filter(Boolean).map(m => { const H = m[3].split('|').map(s => s.trim()); return { v: +m[1], w: m[2], e: H[0], h: H[1] || '', m: (m[4] || '').trim() }; });
  }
  const GEM = s => S.cipher(s).flat().reduce((a, x) => a + (+x || 0), 0), SFR = ['בראשית', 'שמות', 'ויקרא', 'במדבר', 'דברים'];
  function build(id, o) {
    const B = window.MAAGAR.reshimot[id], all = items(id), P = S.pesukim(id), torah = !!B.m, z = ((window.MAAGAR.sdarim || {})[id] || '').split('\n').map(s => s.trim()).filter(Boolean), used = {}, list = [], skip = [];
    const at = x => { const m = /^(\S+) ([א-ת]+), ([א-ת]+)/.exec(x.m); return m ? SFR.indexOf(m[1]) * 1e6 + GEM(m[2]) * 1e3 + GEM(m[3]) : 0; };
    KINDS.filter(k => o.kinds.includes(k.id)).forEach(k => {
      const wl = o.wl || k.lv, C = { lv: k.lv, B, all, P, z, torah, clue: x => wl === 3 && x.h ? x.h : x.e,
        // מילים עד הרמה שנבחרה. כשאין מספיק, מוסיפים מהרמה הבאה
        items: (n, f) => { let A = [], v = wl; do A = all.filter(x => x.v <= v && (!f || f(x))); while (A.length < n && v++ < 3); return A; },
        // פסוקים: קודם אלה שעוד לא הופיעו בדף, כדי שלא יחזרו
        pes: (n, f) => { let A = [], v = wl; do A = P.L.filter(x => x.v <= v && (!f || f(x))); while (A.length < n && v++ < 3); return K.shuffle(A).sort((a, b) => (used[a.t] || 0) - (used[b.t] || 0)); },
        byTorah: n => { const A = P.L.filter(x => x.t.split(/\s+/).length < 9 && at(x)).map(x => [at(x), x]).sort((a, b) => a[0] - b[0]).filter((x, i, Z) => !i || x[0] !== Z[i - 1][0]); return A.length <= n ? A.map(x => x[1]) : Array.from({ length: n }, (_, i) => A[Math.round(i * (A.length - 1) / (n - 1))][1]); } };
      const Q = k.make(C); if (!Q.length) return skip.push(k.name);
      const txt = JSON.stringify(Q); P.L.forEach(x => { if (txt.includes(JSON.stringify(x.t).slice(1, -1))) used[x.t] = (used[x.t] || 0) + 1; });
      list.push(S.make('page', { q: k.name }), ...Q); if (o.more && Q[0].k === 'game' && X.MORE[Q[0].g]) list.push(S.make('line', { q: X.MORE[Q[0].g], n: 1 }));
    });
    return { t: B.t, list, skip };
  }
  return { KINDS, RAMOT, build, items, trail, val };
})();
