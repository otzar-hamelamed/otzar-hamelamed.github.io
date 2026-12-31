// אזור תלמיד - "הנקודות שלי": מאיפה באה כל נקודה, על מה מקבלים, כמה ולמה, ומה עושים כשנדמה שחסר.
// ezor-talmid.js קורא ל-EzNek.page() לפתיחת הדף, ול-EzNek.calc() לחישוב בסוף משימה.
// אם משנים את הנקודות ב-Code.gs (P_RIGHT, P_STAR...) - לעדכן גם כאן ב-P, ובשאלות של שלוימי (_data/shlomi.yml).
window.EzNek = (function () {
  const E = window.Ezor;
  if (!E) return null;
  const { esc, api } = E;
  const P = { right: 10, star: 5, tool: 30, manual: 10, kita: 10, yom: 10, yom2: 5, chazara: 5, omer: 5 };
  const ASK_HEAD = '🪙 בירור על נקודות';   // לפי הכותרת הזאת כניסת המורה מזהה בירור (ezor-more3.js)
  const SRC = {
    mesimot: ['📝', 'משימות'], kita: ['🏫', 'נקודות מהרב בכיתה'], yom: ['❓', 'שאלת היום'], chazara: ['🔁', 'אתגר חזרה'], omer: ['🌾', 'ספירת העומר']
  };
  const nk = n => n === 1 ? 'נקודה אחת' : n + ' נקודות';

  /* ---------- על מה מקבלים, כמה ולמה ---------- */
  function rulesHtml(info) {
    const on = (info && info.on) || { yom: true, chazara: true, omer: P.omer };
    const row = (icon, what, pts, why) => `<tr><td class="nk-i" aria-hidden="true">${icon}</td><td><b>${what}</b><div class="small muted">${why}</div></td><td class="nk-p">${pts}</td></tr>`;
    const head = t => `<tr><th colspan="3">${t}</th></tr>`;
    return `<div class="panel">
      <table class="nk-rules">
        ${head('📝 במשימה עם שאלות')}
        ${row('✓', 'כל תשובה נכונה', P.right, 'על תשובה לא נכונה לא מורידים כלום.')}
        ${row('★', 'כל כוכב', P.star, 'בכל שלב עד 3 כוכבים. הכל נכון: 3 כוכבים. לפחות 7 מתוך 10: 2 כוכבים. לפחות 4 מתוך 10: כוכב אחד.')}
        ${row('✍️', 'שאלה פתוחה (שכותבים בה תשובה ארוכה)', P.right, 'הנקודות נכנסות רק אחרי שהרב קורא את התשובה ומסמן שהיא נכונה.')}
        ${row('🔧', 'תרגול "מה שטעיתי"', 0, 'זה תרגול בלי נקודות. אחרי שתרגלת, פותרים את המשימה שוב מההתחלה ומרוויחים.')}
        ${head('🎮 במשימה בתוכנה מהאתר')}
        ${row('🏁', 'הגעת עד מסך הסיום', P.tool, `האתר מזהה את זה לבד. חוץ מזה יש עד 3 כוכבים, וכל כוכב שווה עוד ${P.star}. בהיכל המשנה ובהיכל הגמרא מקבלים כוכב על כל שער שסיימת.`)}
        ${row('👀', 'צפית במצגת, בסרטון או בדף עד הסוף', P.tool, `ועוד כוכב (${P.star} נקודות) על כל דבר שצפית בו, עד 3.`)}
        ${row('✋', 'לחצת "סיימתי" בעצמך', P.manual, 'בלי כוכבים, כי האתר לא ראה שהגעת לסוף.')}
        ${head('⭐ עוד דרכים')}
        ${row('🏫', 'נקודה שהרב נתן בכיתה', P.kita, 'כל נקודה בלוח של הכיתה שווה כאן 10. אם הרב הוריד נקודה בכיתה, גם כאן יורדות 10.')}
        ${on.yom ? row('❓', 'שאלת היום', `${P.yom} / ${P.yom2}`, `${P.yom} בניסיון הראשון, ${P.yom2} בניסיון השני.`) : ''}
        ${on.chazara ? row('🔁', 'אתגר חזרה', P.chazara, 'על כל תשובה נכונה.') : ''}
        ${on.omer ? row('🌾', 'ספירת העומר', on.omer, 'על כל יום שסימנת, בימי הספירה.') : ''}
      </table>
    </div>
    <div class="panel nk-big">
      <h3>שלושה דברים שחשוב לדעת</h3>
      <ol>
        <li><b>נספרת הפעם הכי טובה שלך.</b> קיבלת במשימה 60 נקודות, ואחר כך פתרת שוב וקיבלת 80? נוספות לך 20, ולא עוד 80. ואם בפעם השנייה יצא פחות, לא יורד כלום.</li>
        <li><b>הרב יכול לקבוע שמשימה שווה יותר או פחות.</b> אז כל תשובה וכל כוכב שווים יותר או פחות מהרגיל. ליד כל משימה כתוב כמה אפשר להרוויח בה, וזה מה שקובע.</li>
        <li><b>בזמן מבצע 🔥 משימות שוות יותר נקודות, למשל פי 2.</b> זה נכון רק למשימות שמסומנות ב-🔥, ורק עד שהמבצע נגמר.</li>
      </ol>
    </div>`;
  }

  /* ---------- חסר לי משהו? ---------- */
  function helpHtml(d) {
    const q = (h, t) => `<details class="nk-q"><summary>${h}</summary><p>${t}</p></details>`;
    return `<div class="panel">
      <h3>1. קודם בודקים: אולי זאת הסיבה</h3>
      ${q('פתרתי משימה שוב, ולא נוספו לי נקודות', 'נספרת הפעם הכי טובה שלך. נוספות נקודות רק אם הפעם יצא לך יותר מבפעם הקודמת, ואז מקבלים את ההפרש.')}
      ${q('תיקנתי את כל הטעויות, ולא קיבלתי כלום', '"לתרגל את מה שטעיתי" הוא תרגול בלי נקודות. עכשיו, כשאתה כבר יודע, פותרים את המשימה שוב מההתחלה ומקבלים את מה שהיה חסר.')}
      ${q('סיימתי תוכנה וקיבלתי מעט, בלי כוכבים', 'כשלוחצים "סיימתי" בעצמך, האתר לא יודע אם הגעת לסוף. פותחים את המשימה שוב, ומשחקים עד מסך הסיום. האתר יזהה לבד ויוסיף את ההפרש.')}
      ${q('כתבתי תשובה ארוכה, ולא קיבלתי עליה נקודות', 'את התשובה הזאת הרב קורא בעצמו. כשהוא יסמן שהיא נכונה, הנקודות ייכנסו לבד. עד אז כתוב לידה ✍️.')}
      ${q('יצאתי באמצע המשימה', 'הנקודות נכנסות רק כשמסיימים את המשימה ורואים את מסך התוצאה. אם יצאת באמצע, צריך להתחיל אותה מההתחלה.')}
      ${q('הרב נתן לי נקודה בכיתה, ואני לא רואה אותה', `יוצאים ונכנסים שוב. אם היא עדיין לא מופיעה ב"מה קיבלתי לאחרונה", אולי היא עוד לא עברה מהלוח של הכיתה לאתר. ${d.ezor === 1 ? 'שואלים את הרב בכיתה' : 'מבקשים בירור מהרב'}.`)}
      ${q('ירדו לי נקודות', 'על טעות באתר לא יורדות נקודות אף פעם. הן יורדות רק אם הרב הוריד נקודה בכיתה, או אם הוא תיקן סימון של תשובה ארוכה.')}
      ${q('חבר שלי קיבל יותר ממני על אותה משימה', 'אולי הוא ענה נכון על יותר שאלות, אולי פתר בזמן מבצע, ואולי השאלות שלו ברמה אחרת. הכי טוב להסתכל על מה שאתה יכול עוד להרוויח.')}
    </div>
    ${d.ezor === 1 ? '<div class="panel nk-ask"><h3>2. עדיין נדמה לך שחסר?</h3><p>שואלים את הרב בכיתה, והוא יבדוק.</p></div>' : `<div class="panel nk-ask">
      <h3>2. עדיין נדמה לך שחסר? מבקשים מהרב לבדוק</h3>
      <p>כותבים על מה מדובר ומה קרה. רק הרב רואה את זה. התשובה תופיע אצלך באזור התלמיד, ושלוימי יגיד לך כשהיא תגיע.</p>
      <p class="ez-actions"><button class="btn gold" id="nk-ask">✉️ לבקש מהרב לבדוק</button></p>
    </div>`}`;
  }

  // חלון הבירור: נשלח כשאלה פרטית לרב
  function ask(ctx, kod) {
    const d = ctx.data, tasks = (d.tasks || []).filter(t => t.attempts);
    const opts = tasks.map(t => [t.kod, 'משימה "' + t.shem + '"']).concat([['', 'נקודות מהכיתה'], ['', 'שאלת היום'], ['', 'אתגר חזרה'], ['', 'משהו אחר']]);
    const box = document.createElement('div');
    box.className = 'ez-modal';
    box.innerHTML = `<div class="ez-modal-card panel" role="dialog" aria-modal="true" aria-label="בירור על נקודות">
      <h3>${ASK_HEAD}</h3>
      <label class="nk-l">על מה?<select class="ez-in" name="what">${opts.map((o, i) => `<option value="${i}"${kod && o[0] === kod ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>
      <label class="nk-l">מה קרה, ומה לדעתך היית צריך לקבל?<textarea class="ez-in" rows="4" maxlength="700" placeholder="למשל: סיימתי את המשחק עד הסוף, וקיבלתי רק 10 נקודות"></textarea></label>
      <p class="ez-actions"><button class="btn gold" data-x="send">שליחה לרב</button> <button class="btn ghost" data-x="close">ביטול</button></p></div>`;
    document.body.append(box);
    if (window.Dmut && window.Dmut.quiet) window.Dmut.quiet();
    const ta = box.querySelector('textarea'), close = () => box.remove();
    ta.focus();
    box.addEventListener('click', e => { if (e.target === box) close(); });
    box.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    box.querySelector('[data-x=close]').onclick = close;
    box.querySelector('[data-x=send]').onclick = async e => {
      const text = ta.value.trim(), o = opts[+box.querySelector('select').value], t = o[0] && tasks.find(x => x.kod === o[0]);
      if (!text) return ta.focus();
      const b = e.target; b.disabled = true; b.textContent = 'שולח...';
      try {
        const r = await api('sheelaShlach', Object.assign({ text: `${ASK_HEAD}\nעל מה: ${o[1]}${t && t.max ? ` (כרגע: ${t.got} מתוך ${t.max})` : ''}\n${text}` }, ctx.me));
        d.sheelot = r.sheelot; close(); ctx.list();
        ctx.say('שלחתי לרב! כשתהיה תשובה, אגיד לך. היא תופיע למטה בדף.', 'cheer', 7000);
      } catch (err) { b.disabled = false; b.textContent = 'שליחה לרב'; window.siteToast ? siteToast(err.message) : alert(err.message); }
    };
  }

  /* ---------- מאיפה הנקודות שלי ---------- */
  // למה לא קיבל את כל הנקודות במשימה הזאת
  function whyNot(t, b) {
    if (!t.max || t.got >= t.max) return '';
    const out = [];
    let again = false;
    if (t.tool) {
      if (!t.toolDone) out.push('את התוכנה עוד לא סיימת.');
      else if (b && b.t && !b.t.auto) { out.push('לחצת "סיימתי" בעצמך, ולכן קיבלת פחות ובלי כוכבים. כדאי לפתוח שוב ולהגיע עד מסך הסיום.'); again = true; }
    }
    if (t.count) {
      const q = b && b.q;
      if (t.tool && !t.lastQ) out.push('נשארו שאלות הביקורת.');
      else if (q) {
        if (q.wait) out.push(`${q.wait === 1 ? 'תשובה אחת מחכה' : q.wait + ' תשובות מחכות'} לבדיקה של הרב.`);
        if (q.correct < q.of) { out.push(`ענית נכון על ${q.correct} מתוך ${q.of} שאלות.`); again = true; }
      }
    }
    if (!out.length && t.mivtza > 1) { out.push('עכשיו יש מבצע 🔥, ולכן המשימה שווה יותר.'); again = true; }
    if (!out.length && b) { out.push(t.stars < t.maxStars ? 'לא קיבלת את כל הכוכבים.' : 'היום המשימה שווה יותר ממה שהייתה שווה כשפתרת אותה.'); again = true; }
    if (again || !out.length) out.push(`אם תפתור שוב מההתחלה ותצליח בהכל, יתווספו לך ${nk(t.max - t.got)}.`);
    return out.join(' ');
  }
  function logRow(x) {
    let what = '', why = '', p = x.gained;
    if (x.src === 'mesima') {
      what = esc(x.shem);
      const res = x.part === 't' ? (x.auto ? 'סיימת את התוכנה' : 'סימנת שסיימת') : x.of ? `${x.correct} נכונות מתוך ${x.of}` : 'נשלח לרב';
      if (x.fix) why = 'תרגול טעויות, בלי נקודות';
      else if (x.gained && x.prev) why = `${res}. הפעם יצא ${x.points}, וקודם היה ${x.prev}, אז נוסף ההפרש`;
      else if (x.gained) why = res + (x.stars ? ` · ${x.stars} ★` : '');
      else if (x.prev) why = `${res}. הפעם יצא ${x.points}, וכבר היה לך ${x.prev}, אז לא נוסף`;
      else why = res;
      if (x.wait) why += ' · ✍️ מחכה לבדיקה של הרב';
    } else if (x.src === 'kita') {
      what = p < 0 ? 'הרב הוריד נקודות בכיתה' : /בירור/.test(x.from) ? 'הרב הוסיף אחרי בירור' : 'נקודות מהרב בכיתה';
      why = /בירור/.test(x.from) ? '' : `${Math.abs(x.n) === 1 ? 'נקודה אחת' : Math.abs(x.n) + ' נקודות'} בכיתה${x.from ? ' (' + esc(x.from) + ')' : ''}`;
    } else { what = SRC[x.src][1]; why = x.day ? 'יום ' + x.day : x.src === 'yom' && p === P.yom2 ? 'בניסיון השני' : ''; }
    return `<li><span class="nk-lp ${p > 0 ? 'up' : p < 0 ? 'down' : ''}" dir="ltr">${p > 0 ? '+' + p : p}</span><div><b>${what}</b>${why ? `<div class="small muted">${why}</div>` : ''}</div><small class="muted nk-ld">${esc(E.date(x.date))}</small></li>`;
  }
  function mineHtml(d, info, all) {
    const best = (info && info.best) || {}, tasks = (d.tasks || []).filter(t => t.attempts && t.max);
    const key = s => String(s).replace(/[\u0591-\u05c7"'״׳`]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();   // כמו norm ב-Code.gs
    const src = info && info.src, tot = src ? Math.max(1, Object.values(src).reduce((a, b) => a + b, 0)) : 1;
    const LOG = (info && info.log) || [], show = all ? LOG : LOG.slice(0, 10);
    return `<div class="panel nk-total"><div class="nk-sum"><b>${info ? info.points : d.progress.points}</b> נקודות</div>
        ${src ? `<div class="nk-src">${Object.keys(SRC).filter(k => src[k] || k === 'mesimot').map(k => `<div><span>${SRC[k][0]} ${SRC[k][1]}</span><i><em style="width:${Math.round(100 * src[k] / tot)}%"></em></i><b>${src[k]}</b></div>`).join('')}</div>` : ''}
      </div>
      ${LOG.length ? `<div class="panel"><h3>🕐 מה קיבלתי לאחרונה</h3><ul class="nk-log">${show.map(logRow).join('')}</ul>
        ${show.length < LOG.length ? '<p class="ez-actions"><button class="btn ghost sm" id="nk-all">להציג עוד</button></p>' : info.more ? '<p class="small muted">כאן רואים את 60 הפעמים האחרונות.</p>' : ''}</div>` : ''}
      <div class="panel"><h3>📝 המשימות שפתרתי</h3>
        ${tasks.length ? tasks.map(t => {
          const why = whyNot(t, best[key(t.kod)]);
          return `<div class="nk-task" data-nk="${esc(t.kod)}"><div class="nk-th"><b>${esc(t.shem)}</b><span>${t.got} מתוך ${t.max}</span></div>
            <div class="ez-progress"><span style="width:${Math.min(100, Math.round(100 * t.got / t.max))}%"></span></div>
            <div class="small">${why || '✓ קיבלת את כל הנקודות.'}</div>
            ${d.ezor === 1 ? '' : `<button class="nk-link" data-nkask="${esc(t.kod)}">לא נראה לי נכון, לבקש מהרב לבדוק</button>`}</div>`; }).join('') : '<p class="muted">עוד לא פתרת משימות.</p>'}
        ${src && src.mesimot > tasks.reduce((a, t) => a + t.got, 0) ? `<p class="small muted">ועוד ${nk(src.mesimot - tasks.reduce((a, t) => a + t.got, 0))} ממשימות שכבר לא מופיעות ברשימה. הנקודות שלהן נשארות שלך.</p>` : ''}
      </div>`;
  }

  /* ---------- הדף ---------- */
  // tab: mine / rules / help. kod: משימה להראות ראשונה
  async function page(ctx, tab, kod) {
    let info = null, all = false, open = true;
    tab = tab || 'mine';
    const TABS = [['mine', 'הנקודות שלי'], ['rules', 'על מה מקבלים?'], ['help', 'חסר לי משהו?']];
    const draw = wait => {
      ctx.view(`<div class="ez-bar"><b>🪙 נקודות</b><button class="btn ghost sm" id="nk-back">→ חזרה למשימות</button></div>
        <div class="tabs nk-tabs" role="tablist">${TABS.map(t => `<button role="tab" data-nktab="${t[0]}" aria-selected="${t[0] === tab}" class="${t[0] === tab ? 'on' : ''}">${t[1]}</button>`).join('')}</div>
        ${tab === 'rules' ? rulesHtml(info) : tab === 'help' ? helpHtml(ctx.data) : wait ? '<div class="panel empty ez-loading">מביא את הנקודות...</div>' : mineHtml(ctx.data, info, all)}`);
      document.getElementById('nk-back').onclick = () => { open = false; ctx.list(); };
      document.querySelectorAll('[data-nktab]').forEach(b => b.onclick = () => { tab = b.dataset.nktab; kod = ''; draw(loading); });
      document.querySelectorAll('[data-nkask]').forEach(b => b.onclick = () => ask(ctx, b.dataset.nkask));
      const a = document.getElementById('nk-ask'); if (a) a.onclick = () => ask(ctx, kod);
      const m = document.getElementById('nk-all'); if (m) m.onclick = () => { const y = scrollY; all = true; draw(); scrollTo(0, y); };
      if (kod && !wait && tab === 'mine') {
        const el = [...document.querySelectorAll('[data-nk]')].find(x => x.dataset.nk === kod);
        if (el) { el.classList.add('hot'); el.scrollIntoView({ block: 'center' }); }
      }
    };
    let loading = true;
    if (window.Dmut && window.Dmut.quiet) window.Dmut.quiet();   // שהבועה לא תסתיר את המספרים
    draw(true);
    // קוד גוגל ישן עוד לא מכיר את הפעולה: מראים את מה שידוע בלי הפירוט
    try { info = await api('nekudotSheli', ctx.me); } catch (e) {}
    loading = false;
    if (open && document.getElementById('nk-back')) draw();
  }

  /* ---------- החישוב בסוף משימה ---------- */
  function calc(r, tool) {
    const c = r.calc;
    if (!c) return '';
    const st = c.rawStars * P.star, base = c.raw - st, L = [];
    if (tool) L.push([base === P.manual ? 'לחצת "סיימתי" בעצמך' : 'סיימת עד הסוף', base]);
    else L.push([`${r.correct === 1 ? 'תשובה נכונה אחת' : r.correct + ' תשובות נכונות'} × ${P.right}`, base]);
    if (c.rawStars) L.push([`${c.rawStars === 1 ? 'כוכב אחד' : c.rawStars + ' כוכבים'} × ${P.star}`, st]);
    const spec = [c.scaled ? 'הרב קבע למשימה הזאת ערך מיוחד' : '', r.mivtza ? `מבצע 🔥 ×${r.mivtza.kefel}` : ''].filter(Boolean).join(', ו');
    const had = c.prev != null && c.prev > 0;
    return `<div class="nk-calc"><b>איך זה חושב?</b>
      ${L.map(x => `<div><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')}
      ${spec ? `<div><span>${esc(spec)}</span><b>${c.points}</b></div>` : L.length > 1 ? `<div class="sum"><span>ביחד</span><b>${c.points}</b></div>` : ''}
      ${had ? `<div><span>כבר היה לך במשימה הזאת</span><b>${c.prev}</b></div><div class="sum"><span>${r.gained > 0 ? 'לכן נוסף ההפרש' : 'הפעם לא יצא יותר, לכן לא נוסף'}</span><b dir="ltr">${r.gained > 0 ? '+' + r.gained : 0}</b></div>` : ''}
      ${(r.details || []).some(d => d.pending) ? '<p class="small">✍️ על התשובות שמחכות לרב תקבל נקודות אחרי שהוא יבדוק ויסמן שהן נכונות.</p>' : ''}
    </div>`;
  }

  return { page, ask, calc, P, ASK_HEAD };
})();
