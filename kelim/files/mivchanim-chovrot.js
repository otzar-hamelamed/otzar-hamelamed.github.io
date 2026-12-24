// "מבחנים, דפי עבודה וכרטיסיות": איך נראים סוגי העבודות של החוברת, איך עורכים אותם, הצבעים של החוברת, חוברת מהמאגר וההנחיה ל-AI.
// צריך לפניו: klei.js, mivchanim-sheelot.js, mivchanim-tziurim.js, mivchanim-mischak.js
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
    page: q => [{ h: `<div class="ch2">${hl(q.q)}</div>`, keep: true, cls: 'hb' }],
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
    game: (q, c) => S.shown(q) ? [{ h: `<div class="tt1">${esc(S.GAMES[q.g])}${q.q.trim() ? ': ' + hl(q.q) : ''}</div>`, keep: true, cls: 'hb' }, { h: `<div class="gm">${safeGame(q, c.v || 0, c.sol)}</div>` }] : []
  };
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
      case 'game': { let m = []; try { m = S.lack(q) ? [] : MVG.missed(q); } catch (e) { /* עוד לא מוכן */ }
        return `<div class="opts" style="border:0;padding:0">${s('g', 'משחק:', S.GAMES)}${q.g === 'mess' ? '' : s('lv', 'רמה:', { 1: 'קל', 2: 'בינוני', 3: 'קשה' })}<button class="btn ghost sm" data-a="reseed">🔄 ערבוב חדש</button></div>` + i('q', 'כותרת (לא חובה)') + a('pairs', 'המילים, אחת בכל שורה: מילה = הסבר', 'מילה = הסבר\nמילה = הסבר', true, words(q)) + (q.g === 'tashbetz' ? '' : chk('c', q.g === 'mess' ? 'להראות את ההסבר ליד המילה' : 'להראות הסברים במקום המילים (קשה יותר)')) + (m.length ? hint('לא נכנסו: ' + esc(m.join(', ')) + '. אפשר לבחור רמה קשה יותר, או ערבוב חדש.') : hint('הפתרון נמצא בדף התשובות.')); }
    }
    return '';
  }
  const PICNAMES = { magen: 'מגן עם לב', torah: 'ספר תורה', luchot: 'לוחות הברית', menora: 'מנורה', chanukia: 'חנוכייה', nerot: 'נרות שבת', kos: 'כוס קידוש', chala: 'חלה', shofar: 'שופר', suka: 'סוכה', arba: 'ארבעת המינים', matza: 'מצה', bayit: 'בית', etz: 'עץ פרי', sefer: 'ספר פתוח', keter: 'כתר', lev: 'לב וכוכב', perot: 'סלסלת פירות', tzedaka: 'קופת צדקה', teiva: 'תיבת נח' };
  const EDIT = 'sort who fix mess code table page text box say rules img color draw copy line track sign game'.split(' ');

  /* ---------- חוברת שלמה מהמאגר ---------- */
  function book(B0) {
    const out = [], page = t => out.push(S.make('page', { q: t })), add = w => { const L = S.fromBank(B0, w); out.push(...L); return L.length; }, sd = () => 1 + Math.floor(K.rnd() * 9999);
    const W = B0.items.filter(x => x.c && !/\s/.test(x.w)), P = W.map(x => [x.w, x.c.replace(/_{2,}/g, '___')]), many = B0.items.length;
    page('מילים שלמדנו'); add({ match: many > 9 ? 2 : 1 });
    page('מה התשובה?'); add({ choice: 6 });
    page('נכון או לא נכון?'); add({ tf: 8 });
    page('משלימים ועונים'); if (!add({ fill: 4, short: 4 })) add({ short: 5 });
    if (B0.z.length > 3) { page('מסדרים לפי הסדר'); add({ order: 1 }); out.push(S.make('draw', { q: 'ציירו את אחד הדברים שסידרתם:', n: 8 })); }
    if (P.length > 5) {
      page('אותיות מבולבלות'); out.push(S.make('game', { g: 'mess', pairs: K.shuffle(P).slice(0, 6), c: 1, sd: sd() })); K.shuffle(W.filter(x => S.strip(x.w).length > 2)).slice(0, 2).forEach(w => out.push(S.make('code', { a: w.w })));
      page('תפזורת'); out.push(S.make('game', { g: 'tifzoret', q: B0.t, pairs: P.slice(0, 12), lv: 2, sd: sd() }));
      page('תשבץ'); out.push(S.make('game', { g: 'tashbetz', q: B0.t, pairs: P.slice(0, 12), lv: 2, sd: sd() }));
    }
    page('מציירים וצובעים'); out.push(S.make('draw', { q: 'ציירו משהו שלמדתם:', n: 10 }), S.make('color', { pic: 'sefer', h: 260 }));
    page('סיימנו!'); out.push(S.make('box', { q: 'כל הכבוד!', a: 'סיימתם את *כל החוברת*.' }), S.make('line', { q: 'הדבר שהכי שמחתי ללמוד:', n: 2 }), S.make('line', { q: 'שאלה שיש לי:', n: 2 }), S.make('sign'));
    return out;
  }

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

תפזורת: שם הנושא
מילה = הסבר קצר
(8 עד 12 מילים, כל אחת מילה אחת)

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

חתימת הורים`;
  return { COLORS, THEMES, color, hl, Q, parts, form, EDIT, PICNAMES, book, prompt, MORE, DOC, NIQ };
})();
