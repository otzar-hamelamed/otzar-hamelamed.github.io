// אזור תלמיד - תוספות: חמשת הראשונים, מבצעים, שאלת היום וחוקר התורה, אתגר חזרה, ספירת העומר ושאלה פרטית לרב.
// ezor-talmid.js קורא ל-EzT2.html() כדי לבנות את הכרטיסים, ול-EzT2.bind() כדי לחבר את הכפתורים.
window.EzT2 = (function () {
  const E = window.Ezor;
  if (!E) return null;
  const { esc, api, heb } = E;
  const MEDALS = ['🥇', '🥈', '🥉', '4', '5'];
  let c = null;   // {data, me, list, view, say, K, refreshPoints}

  const seenKey = k => 'ezor_seen_' + k + '_' + (c.me && c.me.u || '');
  const seen = k => { try { return JSON.parse(localStorage.getItem(seenKey(k)) || '[]'); } catch (e) { return []; } };
  const markSeen = (k, ids) => { try { localStorage.setItem(seenKey(k), JSON.stringify(ids.slice(-80))); } catch (e) {} };

  /* ---------- מבצעים ---------- */
  const kefelTxt = k => k === 2 ? 'נקודות כפולות' : k === 3 ? 'נקודות משולשות' : 'פי ' + k + ' נקודות';
  function mivtzaHtml(d) {
    return (d.mivtzaim || []).map(m => `
      <div class="ez-miv" role="status"><span class="ez-miv-fire" aria-hidden="true">🔥</span>
        <div><b>מבצע ${esc(m.shem)}!</b> ${kefelTxt(m.kefel)} (×${m.kefel})${m.al ? ' במשימות המסומנות' : ' בכל המשימות'}${m.ad ? ` עד ${esc(heb(m.ad))}` : ''}.</div></div>`).join('');
  }

  /* ---------- חמשת הראשונים ---------- */
  function topHtml(d) {
    const t = d.top;
    if (!t || !t.list.length) return '';
    return `<div class="panel ez-top">
      <h3>🏆 חמשת הראשונים ${t.all ? 'בכל הכיתות' : 'בכיתה'}${t.week ? ' השבוע' : ''}</h3>
      <ol>${t.list.map((x, i) => `<li class="${x.me ? 'me' : ''}"><span class="ez-top-m">${MEDALS[i]}</span><b>${esc(x.name)}</b>${x.me ? ' <span class="tag">זה אתה!</span>' : ''}<span class="ez-top-p">${x.points} נק'</span></li>`).join('')}</ol>
      ${t.place > 5 && t.place <= 10 ? `<p class="small">אתה במקום ${t.place}. עוד קצת ואתה בפנים! 💪</p>` : ''}
    </div>`;
  }

  /* ---------- שאלת היום וחוקר התורה ---------- */
  function chokerHtml(ch) {
    if (!ch) return '';
    const pct = Math.min(100, Math.round(100 * ch.have / ch.goal)), done = ch.have >= ch.goal;
    return `<div class="ez-choker${done ? ' done' : ''}"><span aria-hidden="true">${done ? '🏅' : '🔎'}</span>
      <div><b>${done ? 'אתה חוקר התורה!' : 'חוקר התורה'}</b> <small>${Math.min(ch.have, ch.goal)} מתוך ${ch.goal} שאלות</small>
      <div class="ez-progress"><span style="width:${pct}%"></span></div></div></div>`;
  }
  function yomHtml(d) {
    const y = d.yom;
    if (!y) return '';
    const body = y.done ? `<p class="ez-yom-ok">✓ נכון! ${y.again ? 'על השאלה הזאת כבר קיבלת נקודות ביום אחר, אז הפעם זו חזרה בלי נקודות.' : y.tries > 1 ? `קיבלת ${Math.round(y.pts / 2)} נקודות.` : `קיבלת ${y.pts} נקודות.`} מחר יש שאלה חדשה.</p>`
      : y.over ? `<p class="ez-yom-no">התשובה: <b>${esc(y.right)}</b>. מחר יש שאלה חדשה, בהצלחה!</p>`
      : `${y.options ? `<div class="ez-yom-opts">${y.options.map(o => `<button class="ez-opt" data-yom="${esc(o)}">${esc(o)}</button>`).join('')}</div>`
        : `<form class="ez-yom-form" id="ez-yom-form"><input class="ez-in" name="a" placeholder="התשובה שלך" autocomplete="off"><button class="btn gold">בדיקה</button></form>`}
        ${y.hint ? `<p class="ez-yom-hint">💡 איפה לחפש: ${esc(y.hint)}</p>` : y.hasHint ? '<p class="small muted">צריך עזרה? אחרי ניסיון אחד יופיע רמז איפה לחפש.</p>' : ''}
        <p class="small muted">${y.tries ? 'נשאר עוד ניסיון אחד.' : y.again ? 'על השאלה הזאת כבר קיבלת נקודות ביום אחר. הפעם זו חזרה בלי נקודות.' : `תשובה נכונה = ${y.pts} נקודות, ובניסיון השני ${Math.round(y.pts / 2)}.`}</p>`;
    return `<div class="panel ez-yom" id="ez-yom">
      <div class="ez-yom-h"><span aria-hidden="true">❓</span><b>שאלת היום</b>${y.nose ? `<span class="tag">${esc(y.nose)}</span>` : ''}</div>
      <p class="ez-yom-q">${esc(y.q)}</p>
      ${body}
      ${chokerHtml(d.choker)}
    </div>`;
  }
  async function yomAnswer(a, box) {
    box.querySelectorAll('button,input').forEach(x => x.disabled = true);
    try {
      const r = await api('yomAnswer', Object.assign({ id: c.data.yom.id, a }, c.me));
      const before = c.data.choker ? c.data.choker.have : 0;
      c.data.yom = r.yom; if (r.choker) c.data.choker = r.choker;
      if (r.progress) c.data.progress = r.progress;
      if (r.correct) {
        c.K.win && c.K.win();
        if (r.choker && before < r.choker.goal && r.choker.have >= r.choker.goal) { E.confetti(160); c.say('וואו! עכשיו אתה חוקר התורה! 🏅', 'cheer', 7000); }
        else c.say(pickOk() + (r.gained ? ` +${r.gained} נקודות` : ''), 'cheer', 5000);
      } else if (!r.yom.over) c.say('לא נורא! תסתכל ברמז ותנסה שוב 💡', 'comfort', 5000);
      else c.say('לא נורא, מחר יש שאלה חדשה!', 'comfort', 5000);
      c.list();
      const el = document.getElementById('ez-yom'); if (el) el.scrollIntoView({ block: 'center' });
    } catch (err) { box.querySelectorAll('button,input').forEach(x => x.disabled = false); window.siteToast ? siteToast(err.message) : alert(err.message); }
  }
  const pickOk = () => ['נכון! איזה חוקר!', 'יפה מאוד! מצאת!', 'כל הכבוד!'][Math.floor(Math.random() * 3)];

  /* ---------- ספירת העומר ---------- */
  function omerHtml(d) {
    const o = d.omer;
    if (!o) return '';
    const night = new Date().getHours() >= 18 && o.day < 49;
    const btns = [];
    if (o.day >= 1 && !o.days.includes(o.day)) btns.push(`<button class="btn ${night ? 'ghost' : 'gold'}" data-omer="${o.day}">✓ ספרתי אמש: יום ${o.day}</button>`);
    if ((night || o.day === 0) && !o.days.includes(o.day + 1)) btns.push(`<button class="btn gold" data-omer="${o.day + 1}">✓ ספרתי הלילה: יום ${o.day + 1}</button>`);
    let dots = '';
    for (let w = 0; w < 7; w++) {
      dots += '<span class="ez-omer-w">';
      for (let k = 1; k <= 7; k++) { const n = w * 7 + k; dots += `<i class="${o.days.includes(n) ? 'on' : n <= o.day ? 'miss' : ''}" title="יום ${n}"></i>`; }
      dots += '</span>';
    }
    return `<div class="panel ez-omer">
      <div class="ez-yom-h"><span aria-hidden="true">🌾</span><b>ספירת העומר</b><span class="small muted">${o.days.length} ימים · ${o.pts} נקודות לכל יום</span></div>
      <div class="ez-omer-dots" aria-label="הימים שסימנת">${dots}</div>
      ${btns.length ? `<p class="ez-actions">${btns.join(' ')}</p>` : '<p class="ez-yom-ok">✓ סימנת. כל הכבוד!</p>'}
    </div>`;
  }

  /* ---------- אתגר חזרה ---------- */
  function chazaraHtml(d) {
    if (!d.chazara) return '';
    return `<div class="panel ez-chaz"><span class="ez-chaz-i" aria-hidden="true">🔁</span>
      <div><b>אתגר חזרה</b> <span class="tag">רשות</span>
      <div class="small">${d.chazara === 1 ? 'שאלה אחת' : d.chazara + ' שאלות'} שטעית בהן פעם מחכות לחזרה. כל תשובה נכונה = 5 נקודות.</div></div>
      <button class="btn gold" id="ez-chaz-go">לחזור עכשיו ←</button></div>`;
  }
  async function chazara() {
    c.view('<div class="panel empty ez-loading">מביא את השאלות...</div>');
    let L;
    try { L = (await api('chazara', c.me)).list; }
    catch (err) { return c.view(`<div class="panel"><p class="ez-err">${esc(err.message)}</p><button class="btn" id="ez-back">חזרה</button></div>`), document.getElementById('ez-back').onclick = c.reload; }
    if (!L.length) return c.reload();
    let i = 0, right = 0, pts = 0;
    const show = (fb) => {
      const q = L[i];
      c.view(`
        <div class="ez-bar"><b>🔁 אתגר חזרה</b><span class="small">שאלה ${i + 1} מתוך ${L.length}</span><button class="btn ghost sm" id="ez-back">יציאה</button></div>
        <div class="panel ez-q">
          ${q.shem ? `<div class="small muted">מתוך: ${esc(q.shem)}</div>` : ''}
          <h2 class="ez-qtext">${esc(q.q)}</h2>
          ${fb ? fb : q.options ? `<div class="ez-opts">${q.options.map(o => `<button class="ez-opt" data-a="${esc(o)}">${esc(o)}</button>`).join('')}</div>`
            : '<form id="ez-chaz-f" class="ez-yom-form"><input class="ez-in" name="a" placeholder="התשובה" autocomplete="off"><button class="btn gold">בדיקה</button></form>'}
        </div>`);
      document.getElementById('ez-back').onclick = c.reload;
      const go = async a => {
        document.querySelectorAll('.ez-opt,#ez-chaz-f button').forEach(x => x.disabled = true);
        try {
          const r = await api('chazaraAnswer', Object.assign({ kod: q.kod, q: q.q, a }, c.me));
          if (r.correct) { right++; pts += r.gained; c.K.pop && c.K.pop(); }
          const stageTxt = r.stage >= 4 ? 'סיימת את השאלה הזאת לגמרי! 🎉' : r.stage === 3 ? 'היא תחזור בעוד חודש.' : r.stage === 2 ? 'היא תחזור בעוד שבוע.' : 'היא תחזור מחר.';
          show(`<div class="ez-d ${r.correct ? 'ok' : 'no'}"><span class="ez-mark">${r.correct ? '✓' : '✗'}</span><div>
            <b>${r.correct ? 'נכון! +' + r.gained + ' נקודות' : 'לא נכון'}</b>${r.correct ? '' : `<div class="ez-right">התשובה: ${esc(r.right)}</div>`}
            <div class="small muted">${stageTxt}</div></div></div>
            <p class="ez-actions"><button class="btn gold" id="ez-chaz-next">${i + 1 < L.length ? 'לשאלה הבאה ←' : 'סיום'}</button></p>`);
          document.getElementById('ez-chaz-next').onclick = () => { i++; if (i < L.length) show(); else done(); };
        } catch (err) { window.siteToast ? siteToast(err.message) : alert(err.message); show(); }
      };
      document.querySelectorAll('.ez-opt').forEach(b => b.onclick = () => go(b.dataset.a));
      const f = document.getElementById('ez-chaz-f');
      if (f) { f.a.focus(); f.onsubmit = e => { e.preventDefault(); if (f.a.value.trim()) go(f.a.value.trim()); }; }
    };
    const done = () => {
      c.view(`<div class="panel ez-result"><h2>🔁 סיימת את החזרה!</h2>
        <p>ענית נכון על <b>${right}</b> מתוך ${L.length} שאלות${pts ? ` וקיבלת <b>${pts}</b> נקודות` : ''}.</p>
        <p class="ez-actions"><button class="btn gold" id="ez-back">חזרה למשימות</button></p></div>`);
      if (right) E.confetti(60);
      c.say(right === L.length ? 'מושלם! החזרה עובדת!' : 'יפה! מה שחוזרים עליו נזכרים בו.', 'cheer', 5000);
      document.getElementById('ez-back').onclick = c.reload;
    };
    show();
  }

  /* ---------- שאלה פרטית לרב ---------- */
  function sheelotHtml(d) {
    const L = d.sheelot || [];
    if (!L.length) return '';
    const old = seen('teshuvot');
    return `<h2 class="section-title">✉️ השאלות שלי לרב</h2><div class="ez-sheelot">${L.map(s => `
      <div class="ez-sheela${s.reply && !old.includes(s.id) ? ' new' : ''}">
        <div class="small muted">${esc(E.date(s.date))}</div><div>${esc(s.text).replace(/\n/g, '<br>')}</div>
        ${s.reply ? `<div class="ez-sheela-r"><b>📜 תשובת הרב${old.includes(s.id) ? '' : ' <span class="ez-msg-new">חדש!</span>'}</b><div>${esc(s.reply).replace(/\n/g, '<br>')}</div></div>` : '<div class="small muted">⏳ עוד לא נענתה</div>'}
      </div>`).join('')}</div>`;
  }
  function newReplies(d) {
    const ids = (d.sheelot || []).filter(s => s.reply).map(s => s.id), real = seen('teshuvot');
    const fresh = ids.filter(id => !real.includes(id));
    if (fresh.length) setTimeout(() => markSeen('teshuvot', real.concat(fresh)), 0);
    return fresh;
  }
  function askRav() {
    const box = document.createElement('div');
    box.className = 'ez-modal';
    box.innerHTML = `<div class="ez-modal-card panel" role="dialog" aria-label="שאלה פרטית לרב">
      <h3>✉️ שאלה פרטית לרב</h3>
      <p class="small muted">רק הרב רואה את השאלה. התשובה תופיע כאן, באזור התלמיד.</p>
      <textarea class="ez-in" rows="5" maxlength="1000" placeholder="מה רצית לשאול?"></textarea>
      <p class="ez-actions"><button class="btn gold" data-x="send">שליחה</button> <button class="btn ghost" data-x="close">ביטול</button></p></div>`;
    document.body.append(box);
    const ta = box.querySelector('textarea'); ta.focus();
    const close = () => box.remove();
    box.addEventListener('click', e => { if (e.target === box) close(); });
    box.querySelector('[data-x=close]').onclick = close;
    box.querySelector('[data-x=send]').onclick = async e => {
      const text = ta.value.trim();
      if (!text) return ta.focus();
      e.target.disabled = true; e.target.textContent = 'שולח...';
      try {
        const r = await api('sheelaShlach', Object.assign({ text }, c.me));
        c.data.sheelot = r.sheelot; close(); c.list();
        c.say('השאלה נשלחה לרב! כשתהיה תשובה, אגיד לך.', 'cheer', 6000);
      } catch (err) { e.target.disabled = false; e.target.textContent = 'שליחה'; window.siteToast ? siteToast(err.message) : alert(err.message); }
    };
  }

  /* ---------- חיבור לרשימת המשימות ---------- */
  return {
    top: d => mivtzaHtml(d),
    mid: d => topHtml(d) + yomHtml(d) + omerHtml(d) + chazaraHtml(d),
    end: d => sheelotHtml(d),
    newReplies,
    ask: askRav,
    bind(ctx) {
      c = ctx;
      const y = document.getElementById('ez-yom');
      if (y) {
        y.querySelectorAll('[data-yom]').forEach(b => b.onclick = () => yomAnswer(b.dataset.yom, y));
        const f = document.getElementById('ez-yom-form');
        if (f) f.onsubmit = e => { e.preventDefault(); if (f.a.value.trim()) yomAnswer(f.a.value.trim(), y); };
      }
      document.querySelectorAll('[data-omer]').forEach(b => b.onclick = async () => {
        b.disabled = true;
        try {
          const r = await api('omer', Object.assign({ day: +b.dataset.omer }, c.me));
          c.data.omer = r.omer; if (r.progress) c.data.progress = r.progress;
          c.K.pop && c.K.pop(); c.say(`כל הכבוד! +${r.gained} נקודות 🌾`, 'cheer', 5000); c.list();
        } catch (err) { b.disabled = false; window.siteToast ? siteToast(err.message) : alert(err.message); }
      });
      const ch = document.getElementById('ez-chaz-go'); if (ch) ch.onclick = chazara;
      const ask = document.getElementById('ez-ask-btn'); if (ask) ask.onclick = askRav;
    },
    // תגית מבצע על משימה
    tag: t => t.mivtza ? ` <span class="ez-miv-tag" title="מבצע">🔥 ×${t.mivtza}</span>` : ''
  };
})();
