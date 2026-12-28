// "מבחנים, דפי עבודה וכרטיסיות": איך נראים סוגי העבודות של החוברת, איך עורכים אותם, הצבעים של החוברת, חוברת מהמאגר וההנחיה ל-AI.
// צריך לפניו: klei.js, mivchanim-sheelot.js, mivchanim-tziurim.js, mivchanim-mischak.js, mivchanim-chidot.js
window.MVC = (function () {
  'use strict';
  const { esc } = K, S = MVS, { TYPES } = S;
  const COLORS = [['#2f5fc4', '#e9f0fc'], ['#d9593d', '#fdeae5'], ['#17897a', '#e0f4f1'], ['#7e4fc0', '#f1eafb'], ['#c17d0b', '#fdf1da'], ['#278a4b', '#e4f4e9'], ['#cb3f6d', '#fce6ed']];
  const THEMES = { tzivoni: 'צבעוני: צבע אחר לכל פרק', kachol: 'כחול', yarok: 'ירוק', argaman: 'ארגמן', lavan: 'שחור לבן (חוסך דיו)' };
  const color = (th, i) => ({ kachol: COLORS[0], yarok: COLORS[5], argaman: ['#94324a', '#fbeaee'], lavan: ['#3a3a3a', '#f3f3f3'] })[th] || COLORS[i % COLORS.length];
  // *מילה* = מודגשת בצבע של הפרק
  const hl = s => esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>').replace(/_{2,}/g, '<span class="gap"></span>').replace(/\n/g, '<br>');
  // כותרות התרגילים כשהדף מנוקד
  const NIQ = {
    choice: 'סַמְּנוּ אֶת הַתְּשׁוּבָה הַנְּכוֹנָה', tf: 'נָכוֹן אוֹ לֹא נָכוֹן? הַקִּיפוּ', fill: 'הַשְׁלִימוּ אֶת הֶחָסֵר', match: 'הַתְאִימוּ בֵּין שְׁנֵי הַטּוּרִים', order: 'סַדְּרוּ לְפִי הַסֵּדֶר הַנָּכוֹן', short: 'עֲנוּ בִּקְצָרָה', open: 'עֲנוּ בְּהַרְחָבָה',
    sort: 'סַמְּנוּ עִגּוּל אֶחָד בְּכָל שׁוּרָה', odd: 'הַקִּיפוּ אֶת מַה שֶּׁלֹּא שַׁיָּךְ', who: 'מִי אָמַר? וּלְמִי?', fix: 'יֵשׁ כָּאן טָעוּת. כִּתְבוּ נָכוֹן', mess: 'סַדְּרוּ אֶת הַמְּבֻלְבָּל', code: 'פַּעְנְחוּ אֶת כְּתַב הַסְּתָרִים', table: 'הַשְׁלִימוּ אֶת הַטַּבְלָה'
  };
  const lines = n => '<div class="wl"></div>'.repeat(Math.max(1, Math.min(20, n || 1)));

  /* ---------- שאלות ---------- מה שבא אחרי נוסח השאלה */
  const Q = {
    sort(q, v) { const c = S.cols(q); return `<table class="st"><tr><th></th>${c.map(x => `<th class="c">${hl(x)}</th>`).join('')}</tr>${(v ? S.mix(q.pairs, q.id + '|s' + v) : q.pairs).map(p => `<tr><td>${hl(p[0])}</td>${c.map(() => '<td class="c"><i></i></td>').join('')}</tr>`).join('')}</table>`; },
    odd: (q, v) => `<div class="pl">${S.options(q, v).map(x => `<span>${esc(x)}</span>`).join('')}</div>`,
    who: q => `<div class="wh"><span>מי אמר?</span><u></u>${q.to.trim() ? '<span>למי?</span><u></u>' : ''}</div>`,
    fix: () => lines(1),
    mess(q, v) { const x = S.messy(q, v); return `<div class="lt${x.words ? ' w' : ''}">${x.list.map(c => `<span>${esc(c)}</span>`).join('')}</div>${x.words ? lines(1) : '<div class="wh"><u></u></div>'}`; },
    code: q => `<div class="cd1">${S.cipher(q.a).map(w => `<span class="cw">${w.map(c => typeof c === 'number' ? `<span class="cc"><i></i><b>${c}</b></span>` : `<span class="cc p">${esc(c)}</span>`).join('')}</span>`).join('')}</div><div class="ck">${S.cipherKey(q.a).map(x => `<span><b>${x[1]}</b> = ${x[0]}</span>`).join('')}</div>`,
    table: q => `<table class="tb">${S.grid(q).map((r, i) => `<tr>${r.map(c => i ? `<td>${c.h ? '' : hl(c.t)}</td>` : `<th>${hl(c.t)}</th>`).join('')}</tr>`).join('')}</table>`
  };

  /* ---------- חלקים שאינם שאלות → [{ h, keep, cls }] ---------- c = { st: { r: מספר הכלל האחרון }, w: רוחב הדף ביחס לדף שלם, paper: הדפסה, v: נוסח } */
  const T = q => q.q.trim() ? { h: `<div class="tt1">${hl(q.q)}</div>`, keep: true, cls: 'hb' } : null;
  // התמונה שלמה, בלי חיתוך: הכי גדולה שנכנסת בגובה ובמקום שיש
  function image(im, h, w, alt) { const z = Math.min(h / im.h, w / im.w, 3); return `<img src="${im.u}" alt="${esc(alt || '')}" style="width:${Math.round(im.w * z)}px;height:${Math.round(im.h * z)}px">`; }
  const B = {
    page: (q, c) => { if (c.st) c.st.pg = q.q; return [{ h: `<div class="ch2">${hl(q.q)}</div>`, keep: true, cls: 'hb' }]; },
    text: q => { const L = q.a.split('\n').filter(x => x.trim()); return (q.q.trim() ? [{ h: `<div class="tx t0">${hl(q.q)}</div>`, keep: true, cls: 'z' }] : []).concat(L.map((x, i) => ({ h: `<div class="tx">${hl(x)}</div>`, cls: i < L.length - 1 ? 'z' : '' }))); },
    box: q => [{ h: `<div class="ex">${q.q.trim() ? `<b class="t">${hl(q.q)}</b>` : ''}${hl(q.a)}</div>` }],
    say: q => [].concat(...[['x', 'no', '✗'], ['a', 'ye', '✓']].map(([f, c, s]) => q[f].split('\n').filter(x => x.trim()).map(x => ({ h: `<div class="sy ${c}"><i>${s}</i>${hl(x)}</div>`, cls: 'hb' })))),
    rules(q, c) { if (!q.c) c.st.r = 0; return [T(q)].concat(q.items.map(x => { const m = /^(\p{Extended_Pictographic}\ufe0f?)\s*(.+)$/u.exec(x); return { h: `<div class="rl"><b>${++c.st.r}</b>${m ? `<i>${m[1]}</i>` : ''}<span>${hl(m ? m[2] : x)}</span></div>`, cls: 'hb' }; })); },
    img(q, c) {
      const im = MVT.im.get(q.im), w = 690 * (c.w || 1); if (!im && c.paper) return [];
      return [{ h: im ? `<div class="im">${image(im, q.h * (c.w < .6 ? .5 : 1), w, q.pr)}${q.q.trim() ? `<div class="cp">${hl(q.q)}</div>` : ''}</div>` : `<div class="im0" style="height:${Math.round(q.h * .7)}px"><span>🖼️ ${q.im ? 'התמונה שמורה במחשב אחר' : 'כאן תהיה תמונה'}<br><small>${esc(q.pr)}</small></span></div>` }];
    },
    color(q, c) { const im = q.im && MVT.im.get(q.im), h = q.h * (c.w < .6 ? .5 : 1), w = 690 * (c.w || 1), z = Math.min(h, w); return [T(q), { h: `<div class="im">${im ? image(im, h, w, q.q) : MVT.pic(q.pic, `width:${z}px;height:${z}px`)}</div>` }]; },
    draw: q => [T(q), { h: `<div class="dw" style="height:${(q.n * 1.95).toFixed(1)}em"></div>` }],
    copy: q => [T(q), { h: `<div class="cy"><div class="m">${hl(q.a)}</div>${lines(q.n)}</div>` }],
    line: q => [{ h: `<div class="ln1"><b>${hl(q.q)}</b>${lines(q.n)}</div>` }],
    track: q => [T(q), { h: `<table class="st tk"><tr><th>מעשה טוב</th>${['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'שבת'].map(d => `<th class="c">${d}</th>`).join('')}</tr>${q.items.map(x => `<tr><td>${hl(x)}</td>${'<td class="c"><i></i></td>'.repeat(7)}</tr>`).join('')}</table><div class="cp">בכל יום צובעים עיגול לכל מעשה טוב.</div>` }],
    sign: q => [{ h: `<div class="ex sg">${q.q.trim() ? `<b>${hl(q.q)}</b>` : ''}<div class="wh"><span>חתימת הורים:</span><u></u><span>תאריך:</span><u></u></div></div>` }],
    maze: (q, c) => MVZ.parts(q, c),
    // שם החידה לא נכתב שוב אם הוא כבר השם של הפרק
    game: (q, c) => S.shown(q) ? [c.st && !q.q.trim() && [S.GAMES[q.g], S.strip(MVX.NAMES[q.g])].includes(S.strip(c.st.pg)) ? null : { h: `<div class="tt1">${esc(c.niq && MVX.NAMES[q.g] || S.GAMES[q.g])}${q.q.trim() ? ': ' + hl(q.q) : ''}</div>`, keep: true, cls: 'hb' }, howTo(q, c), { h: `<div class="gm">${safeGame(q, c.v || 0, c.sol)}</div>` }] : []
  };
  const howTo = (q, c) => { let t = ''; if (!c.sol && !S.lack(q)) t = MVX.how(q, c.niq); return t ? { h: `<div class="hw">${esc(t)}</div>`, keep: true, cls: 'hb' } : null; };
  function safeGame(q, v, sol) { try { return S.lack(q) ? '' : MVG.html(q, v, sol); } catch (e) { return '<p>המשחק לא נבנה. נסו מילים אחרות.</p>'; } }
  const parts = (q, c) => B[q.k](q, c).filter(Boolean);

  /* ---------- עריכה ---------- */
  const opt = (L, v) => Object.keys(L).map(x => `<option value="${x}"${String(v) === x ? ' selected' : ''}>${esc(L[x])}</option>`).join('');
  const Hs = { 170: 'קטנה', 260: 'בינונית', 380: 'גדולה', 560: 'כמעט כל העמוד' };
  const words = q => q.pairs.map(p => p[1] ? p.join(' = ') : p[0]).join('\n');
  function form(q) {
    const a = (k, l, ph, tall, val) => `<label class="f">${l}<textarea data-f="${k}"${tall ? ' class="tall"' : ''} placeholder="${esc(ph || '')}">${esc(val == null ? q[k] : val)}</textarea></label>`, i = (k, l, ph) => `<label class="f">${l}<input type="text" data-f="${k}" value="${esc(q[k])}" placeholder="${esc(ph || '')}"></label>`;
    const s = (k, l, L) => `<label>${l} <select data-s="${k}">${opt(L, q[k])}</select></label>`, n = (k, l, mx) => `<label>${l} <input type="number" data-n min="1" max="${mx}" value="${q[k]}"></label>`, chk = (k, l) => `<label class="chk"><input type="checkbox" data-c="${k}"${q[k] ? ' checked' : ''}> ${l}</label>`, hint = t => `<p class="hint">${t}</p>`;
    const star = hint('כדי לצבוע מילה, שמים אותה בין שתי כוכביות: *מילה*');
    const imBtns = `<div class="imr">${q.im && MVT.im.get(q.im) ? `<img src="${MVT.im.get(q.im).u}" alt="">` : ''}<div><button class="btn gold sm" data-a="imai">✨ תמונה מ-AI</button> <button class="btn ghost sm" data-a="imfile">📂 מהמחשב</button> <button class="btn ghost sm" data-a="impaste">📋 הדבקה</button>${q.im ? ' <button class="btn ghost sm" data-a="imdel">🗑 הסרה</button>' : ''}</div></div>`;
    switch (q.k) {
      case 'sort': return i('q', 'ההוראה') + a('pairs', 'השורות: משפט = העמודה הנכונה', 'משפט ראשון = עמודה אחת\nמשפט שני = עמודה שנייה', true, q.pairs.map(p => p.join(' = ')).join('\n')) + hint('העמודות נוצרות לבד ממה שאחרי ה"=". עד 5 עמודות ו־14 שורות.');
      case 'who': return a('q', 'מה נאמר', 'כאן כותבים את הדברים שנאמרו') + `<div class="fd">${i('a', 'מי אמר')}${i('to', 'למי אמר (לא חובה)')}</div>`;
      case 'fix': return a('q', 'המשפט, עם הטעות') + a('a', 'המשפט הנכון (רק בדף התשובות)');
      case 'mess': return i('a', 'מילה או משפט', 'מילה: האותיות מתבלבלות. משפט: סדר המילים מתבלבל') + i('q', 'רמז לתלמיד (לא חובה)');
      case 'code': return i('q', 'ההוראה') + a('a', 'המשפט הסודי') + hint('כל אות נכתבת במספר הגימטריא שלה, ומפתח המספרים מודפס מתחת.');
      case 'table': return i('q', 'ההוראה') + a('a', 'הטבלה: בין תא לתא שמים |', 'שם | מה עשה\nתא שרואים | [תשובה שהתלמיד משלים]', true) + hint('השורה הראשונה היא הכותרות. מה שבתוך [סוגריים] יוצא ריק בדף, ומופיע בדף התשובות. אפשר גם להשאיר תא ריק.');
      case 'page': return i('q', 'שם הפרק') + hint('בחוברת כל פרק מתחיל בעמוד חדש, ובצבע אחר. בדף עבודה זו כותרת.');
      case 'text': return i('q', 'כותרת הקטע (לא חובה)') + a('a', 'הקטע', 'כותבים או מדביקים כאן את הקטע. השאלות שאחריו נשארות איתו.', true);
      case 'box': return i('q', 'כותרת (לא חובה)') + a('a', 'ההסבר', '', true) + star;
      case 'say': return a('x', '✗ לא אומרים (משפט בכל שורה)') + a('a', '✓ כן אומרים (משפט בכל שורה)');
      case 'rules': return i('q', 'כותרת (לא חובה)') + a('items', 'הכללים, אחד בכל שורה', '', true, q.items.join('\n')) + chk('c', 'להמשיך את המספרים מהכללים הקודמים') + hint('סמל בתחילת השורה (למשל 🎁) יופיע בתוך עיגול.');
      case 'img': return a('pr', 'מה רואים בתמונה', 'למשל: שני ילדים לומדים יחד בחדר בהיר עם ארון ספרים') + imBtns + (q.id === 'cov' ? '' : i('q', 'כיתוב מתחת לתמונה (לא חובה)') + `<div class="opts">${s('h', 'גודל:', Hs)}</div>`);
      case 'color': return i('q', 'ההוראה') + `<div class="opts" style="border:0;padding:0">${s('pic', 'ציור מוכן:', PICNAMES)}${s('h', 'גודל:', Hs)}</div>` + hint('או ציור אחר, שבא במקום הציור המוכן:') + a('pr', 'מה רואים בציור (בשביל AI)') + imBtns;
      case 'draw': return i('q', 'ההוראה') + `<div class="opts" style="border:0;padding:0">${n('n', 'גובה המסגרת (בשורות):', 20)}</div>`;
      case 'copy': return i('q', 'ההוראה') + a('a', 'מה התלמיד מעתיק') + `<div class="opts" style="border:0;padding:0">${n('n', 'שורות לכתיבה:', 14)}</div>`;
      case 'line': return i('q', 'תחילת המשפט', 'למשל: השבוע אני רוצה להשתפר ב') + `<div class="opts" style="border:0;padding:0">${n('n', 'שורות לכתיבה:', 14)}</div>`;
      case 'track': return i('q', 'כותרת') + a('items', 'המעשים, אחד בכל שורה', '', true, q.items.join('\n'));
      case 'sign': return i('q', 'מה כתוב מעל החתימה');
      case 'maze': return i('q', 'כותרת') + MVZ.form(q) + a('a', 'הסיפור (לא חובה)') + hint('הפתרון נמצא בדף התשובות. בכל נוסח של המבחן יש דרך אחרת.');
      case 'game': {
        const G = q.g, math = MVX.MATH.includes(G), cl = G === 'cheshbon' ? q.cl || 3 : q.cl, words1 = !(math && q.cl) && G !== 'cheshbon', z = (k, l, mn, mx, ph) => `<label>${l} <input type="number" data-z="${k}" min="${mn}" max="${mx}" value="${q[k] || ''}" placeholder="${esc(ph || 'לפי הרמה')}"></label>`;
        const kit = Object.assign(G === 'cheshbon' ? {} : { 0: 'מילים והסברים' }, ...Object.keys(MVX.KITOT).map(k => ({ [k]: 'תרגילי חשבון, כיתה ' + MVX.KITOT[k] }))), ops = [...(q.op || (MVX.CLS[cl] || MVX.CLS[3]).ops)];
        const how1 = { tashbetz: ['כמה מילים:', 3, 24], sod: q.cl ? null : ['כמה שאלות:', 3, 16], nistar: q.cl ? null : ['כמה שאלות:', 4, 16], taaluma: ['כמה אפשרויות:', 4, 10], cheshbon: ['כמה תרגילים:', 1, 40], kavim: q.s.trim() ? null : ['כמה קווים, עד:', 4, 9], gimatria: ['כמה מילים:', 4, 12], rashei: ['כמה פסוקים:', 1, 8], nachash: ['כמה פסוקים:', 1, 4] }[G], psk = MVX.PSK.includes(G);
        const top = `<div class="opts" style="border:0;padding:0">${s('g', 'סוג:', S.GAMES)}${G === 'mess' ? '' : s('lv', 'רמה:', { 1: 'קל (א-ב)', 2: 'בינוני (ג-ה)', 3: 'קשה (ו-ח)' })}<button class="btn ghost sm" data-a="reseed">🔄 ערבוב חדש</button></div>`
          + (math ? `<div class="opts" style="border:0;padding:0"><label>מה בחידה: <select data-s="cl">${opt(kit, cl)}</select></label>${G === 'cheshbon' ? s('kd', 'איזה סוג:', MVX.CK) : G === 'mavoch' && q.cl ? s('kd', 'במשבצות:', { '': 'תרגילים, נכונים ולא נכונים', kfl: 'כפולות של מספר' }) : ''}</div>` : '')
          + (math && cl && !(G === 'mavoch' && q.kd === 'kfl') ? `<div class="opts" style="border:0;padding:0"><b>רק מה שכבר למדו:</b> ${Object.keys(MVX.OPS).map(k => `<label class="chk"><input type="checkbox" data-op="${k}"${ops.includes(k) ? ' checked' : ''}> ${MVX.OPS[k]}</label>`).join('')}${z('up', 'עד איזה מספר:', 5, 9999, String((MVX.CLS[cl] || MVX.CLS[3]).up))}</div>` : '')
          + (G === 'tifzoret' ? M.G.tifzoret.form(q, q.lv || 1) : '') + `<div class="opts" style="border:0;padding:0">${how1 ? z('mx', ...how1) : ''}${G === 'mavoch' ? z('n', 'משבצות ברוחב המבוך:', 3, 7) : ''}${G === 'nistar' ? `<label>הציור: <select data-s="pic"><option value="">הפתעה</option>${opt(Object.assign({}, ...Object.keys(MVX.PIX).map(k => ({ [k]: MVX.PIX[k][0] }))), q.pic)}</select></label>` : ''}</div>`;
        const sec = /^(tifzoret|sod|kavim)$/.test(G) ? `<div class="sec"><b>${G === 'tifzoret' ? '🤫 משפט סודי מהאותיות שנשארות (לא חובה)' : '🤫 מה יוצא מהחידה'}</b>${G === 'kavim' ? '' : ' <button class="btn ghost sm" data-a="joke">😄 בדיחה אחרת לפי הרמה</button>'}${i('j', 'מה כתוב לפני המשפט, למשל תחילת הבדיחה (לא חובה)')}${i('s', G === 'kavim' ? 'המילה (4 עד 9 אותיות, אות לכל שאלה)' : 'המשפט שמתגלה, למשל סוף הבדיחה', G === 'tifzoret' ? 'ריק = תפזורת רגילה' : 'ריק = כל הכבוד')}</div>` : '';
        let m = [], no = '';  try { m = S.lack(q) ? [] : MVG.missed(q); no = G === 'tifzoret' && q.s.trim() && !S.lack(q) ? MVG.secret(q) : ''; } catch (e) { /* עוד לא מוכן */ }
        return top + i('q', 'כותרת (לא חובה)') + sec + (no ? hint('⚠️ ' + no) : '') + (words1 ? a('pairs', G === 'taaluma' ? 'אפשרות בכל שורה: אפשרות = הרמז שמוחק אותה (בלי רמז = הפתרון)' : psk ? 'הפסוקים, אחד בכל שורה: פסוק = מראה מקום' : 'המילים, אחת בכל שורה: מילה = הסבר', psk ? 'פסוק = מראה מקום' : 'מילה = הסבר\nמילה = הסבר', true, words(q)) : '')
          + (G === 'mavoch' && words1 ? a('x', 'מה לא שייך (לא חובה)', 'מילה בכל שורה. אם כותבים כאן, עוברים במבוך רק במילים שלמעלה, בלי ההסברים') : '') + (/^(tifzoret|mess|taaluma)$/.test(G) ? chk('c', { mess: 'להראות את ההסבר ליד המילה', tifzoret: 'להראות הסברים במקום המילים (קשה יותר)', taaluma: 'הרמזים שלי הם משפטים שלמים (לא להוסיף "לא זה:")' }[G]) : '') + (m.length ? hint('לא נכנסו: ' + esc(m.join(', ')) + '. אפשר להגדיל את מספר המשבצות או המילים, לבחור רמה קשה יותר, או ערבוב חדש.') : hint('הפתרון נמצא בדף התשובות.')); }
    }
    return '';
  }
  const PICNAMES = { magen: 'מגן עם לב', torah: 'ספר תורה', luchot: 'לוחות הברית', menora: 'מנורה', chanukia: 'חנוכייה', nerot: 'נרות שבת', kos: 'כוס קידוש', chala: 'חלה', shofar: 'שופר', suka: 'סוכה', arba: 'ארבעת המינים', matza: 'מצה', bayit: 'בית', etz: 'עץ פרי', sefer: 'ספר פתוח', keter: 'כתר', lev: 'לב וכוכב', perot: 'סלסלת פירות', tzedaka: 'קופת צדקה', teiva: 'תיבת נח' };
  const EDIT = 'sort who fix mess code table page text box say rules img color draw copy line track sign game maze'.split(' ');

  /* ---------- חוברת שלמה מהמאגר ---------- */
  // lv = רמה, kinds = סוגי החידות שהמורה בחר (או ברירת המחדל של הרמה)
  function book(B0, lv, kinds) {
    const out = [], page = t => out.push(S.make('page', { q: t })), add = w => { const L = S.fromBank(B0, w); out.push(...L); return L.length; };
    const many = B0.items.length;
    page('מילים שלמדנו'); add({ match: many > 9 ? 2 : 1 });
    page('מה התשובה?'); add({ choice: 6 });
    page('נכון או לא נכון?'); add({ tf: 8 });
    page('משלימים ועונים'); if (!add({ fill: 4, short: 4 })) add({ short: 5 });
    if (B0.z.length > 3) { page('מסדרים לפי הסדר'); add({ order: 1 }); out.push(S.make('draw', { q: 'ציירו את אחד הדברים שסידרתם:', n: 8 })); }
    out.push(...MVX.fun(B0, { lv: lv || 2, kinds: kinds && kinds.length ? kinds : MVX.KINDS[lv || 2], joke: true, more: false }));
    page('מציירים וצובעים'); out.push(S.make('draw', { q: 'ציירו משהו שלמדתם:', n: 10 }), S.make('color', { pic: 'sefer', h: 260 }));
    // בדיחה שעוד לא הופיעה בחוברת
    const used = out.map(q => q.s), J = Array.from({ length: 20 }, () => MVX.joke(lv || 2)).find(j => !used.includes(j[1])) || MVX.joke(lv || 2);
    page('סיימנו!'); out.push(S.make('box', { q: 'כל הכבוד!', a: 'סיימתם את *כל החוברת*.' }), S.make('code', { q: J[0], a: J[1] }), S.make('line', { q: 'הדבר שהכי שמחתי ללמוד:', n: 2 }), S.make('line', { q: 'שאלה שיש לי:', n: 2 }), S.make('sign'));
    return out;
  }

  // החידות: גם בהנחיה לחוברת וגם בהנחיה לדף
  const CHIDOT = `תפזורת: שם הנושא
מילה = הסבר קצר
(8 עד 12 שורות כאלה, כל אחת מילה אחת. הסבר נכון, קצר וברור)
סוד: תחילת בדיחה נקייה = סוף הבדיחה, עד 5 מילים

מבוך: שם הנושא
מילה = הסבר קצר
(לפחות 10 שורות. האתר מערבב לבד הסברים נכונים ולא נכונים)

מילה סודית: שם הנושא
מילה = שאלה קצרה שהמילה היא התשובה שלה
(8 עד 10 שורות)
סוד: מילה או משפט קצר שיתגלה בסוף

ציור נסתר: שם הנושא
מילה = שאלה קצרה שהמילה היא התשובה שלה
(8 עד 10 שורות)

קווים ואותיות: שם הנושא
מילה = שאלה קצרה שהמילה היא התשובה שלה
(7 עד 9 שורות)

תעלומה: שאלה, למשל: מה יש בתיק?
אפשרות = רמז קצר שמוחק רק אותה
אפשרות = רמז קצר שמוחק רק אותה
אפשרות = רמז קצר שמוחק רק אותה
הפתרון

חידות חשבון: כיתה ג, חיבור, חיסור
`;
  const RULES = `- תשובות לא נכונות יהיו קרובות לנכונה: טעות שתלמיד באמת עלול לטעות, ולא משהו שרואים מיד שהוא לא קשור.
- מתחילים בקל, שכל תלמיד יצליח בו, ומסיימים באתגר קטן. בכל עמוד או חלק חידה מסוג אחר.
- אפשר לפתוח חלק מהחידות בסיפור קצר של שורה או שתיים ("הסבר: ..."), על חיות, חפצים או כיתה. הומור עדין בלבד, ואף פעם לא על דברים שבקדושה, מצוות, רבנים או חכמים.
- אם כתבתי מה עוד לא למדנו, אסור שזה יופיע בשום מקום, גם לא בתשובות לא נכונות.
- אם ביקשתי סוגי חידות מסוימים, השתמש רק בהם. אם לא ביקשתי, בחר לפי הגיל: א-ב: מילים מבולבלות, קווים, ציור נסתר, תפזורת. ג-ה: תפזורת, מילה סודית, ציור נסתר, מבוך, תעלומה. ו-ח: תעלומה, מילה סודית, מבוך, תשבץ.`;

  /* ---------- ההנחיה ל-AI: חוברת שלמה ---------- */
  const prompt = (m, niq) => `אני מורה בתלמוד תורה, ומכין לתלמידים חוברת עבודה שלמה, צבעונית ומגוונת.
החומר שלמדנו:
${m || '(כאן כותבים את החומר, את הכיתה וכמה עמודים)'}

בנה מהחומר הזה חוברת של 8 עד 12 פרקים (אלא אם ביקשתי מספר אחר). כל פרק הוא עמוד אחד. בפרקים הראשונים מסבירים, ואחר כך עובדים, ובסוף עמוד סיום.
בכל פרק שים 2 עד 4 חלקים, וגוון ביניהם ככל האפשר. כתוב בפורמט הזה בדיוק. כל חלק מתחיל במילת הפתיחה שלו ובנקודתיים, ובין חלק לחלק יש שורה ריקה:

כותרת: שם החוברת

פרק: שם הפרק

תמונה: תיאור קצר של תמונה שמתאימה לפרק

הסבר: כותרת קצרה
משפט או שניים של הסבר. מילה *חשובה* שמים בין כוכביות.

לא אומרים: משפט לא טוב
כן אומרים: משפט טוב

כללים: כותרת
הכלל הראשון
הכלל השני

מיון: סמנו עיגול אחד בכל שורה
מקרה ראשון = שם העמודה המתאימה
מקרה שני = שם עמודה אחרת

ש: שאלה עם תשובות לבחירה
✓: התשובה הנכונה
✗: תשובה לא נכונה
✗: תשובה לא נכונה

נכון או לא נכון: משפט = נכון

השלמה: משפט עם ___ במקום המילה החסרה = המילה החסרה

התאמה: התאימו בין שני הטורים
מילה = פירוש
מילה = פירוש
מילה = פירוש

סדר: סדרו לפי הסדר הנכון
השורה הראשונה
השורה השנייה
השורה השלישית

מי אמר: הדברים שנאמרו = מי אמר | למי

מה לא שייך: א, ב, ג, ד = ג

תיקון: משפט עם טעות = המשפט הנכון

מבולבל: רמז = מילה

כתב סתרים: משפט קצר

טבלה: השלימו את הטבלה
כותרת | כותרת
דבר שרואים | [מה שהתלמיד משלים]

שאלה פתוחה: שאלה למחשבה
תשובה: מה מצפים שהתלמיד יכתוב

${CHIDOT}
ציירו: מה מציירים כאן

צביעה: אחד מאלה: ${Object.values(PICNAMES).join(', ')}

כתיבה אישית: תחילת משפט שהתלמיד משלים

טבלת מעשים: טבלת מעשים טובים
מעשה טוב
מעשה טוב

חתימת הורים: קראנו יחד את החוברת בבית.

כללים שלך:
- ההסברים, השאלות והתשובות רק לפי מה שכתוב בחומר שלמעלה. אסור להוסיף הלכות, פרטים, פירושים או מקורות שלא כתובים בו. אם החומר קצר, עשה פחות פרקים.
- אל תשתמש בכל הסוגים בכוח. "מי אמר" רק אם יש בחומר דברים שמישהו אמר, "סדר" רק אם יש סדר ברור.
- בכל שאלה לבחירה יש בדיוק תשובה נכונה אחת.
${RULES}
- בתיאורי התמונות: ילדים בנים וגברים במראה חרדי וצנוע, או נוף וחפצים בלבד.
- לשון קצרה, ברורה, נקייה ומכובדת, שמתאימה לגיל.
- ${niq ? 'כתוב את כל הטקסט בניקוד מלא ומדויק. רק מילות הפתיחה שלפני הנקודתיים (פרק, הסבר, מיון וכו\') בלי ניקוד.' : 'בלי ניקוד.'}
- בלי שום טקסט נוסף לפני החוברת או אחריה.`;
  // סוגי עבודות נוספים, גם למבחן ולדף עבודה (ai ב-mivchanim.js)
  const MORE = `מיון: סמנו עיגול אחד בכל שורה
מקרה = שם העמודה
מקרה = שם עמודה אחרת

מי אמר: הדברים שנאמרו = מי אמר | למי

מה לא שייך: א, ב, ג, ד = ג

תיקון: משפט עם טעות = המשפט הנכון

מבולבל: רמז = מילה
`;
  const DOC = `פרק: שם הפרק

הסבר: כותרת
שורות של הסבר

לא אומרים: משפט
כן אומרים: משפט

כללים: כותרת
כלל בכל שורה

תמונה: מה רואים בה

${MORE}
כתב סתרים: משפט

טבלה: השלימו את הטבלה
כותרת | כותרת
תא | [תשובה שהתלמיד משלים]

ציירו: מה מציירים

צביעה: ספר תורה

העתקה: משפט לכתיבה יפה

כתיבה אישית: תחילת משפט

טבלת מעשים: כותרת
מעשה בכל שורה

תפזורת: כותרת
מילה = הסבר

תשבץ: כותרת
מילה = הסבר

${CHIDOT}
בדיחה: תחילת הבדיחה = הסוף שלה (יוצא בכתב סתרים)

חתימת הורים`;
  return { CHIDOT, RULES, COLORS, THEMES, color, hl, Q, parts, form, EDIT, PICNAMES, book, prompt, MORE, DOC, NIQ };
})();
