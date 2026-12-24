---
# הקובץ עובר דרך Jekyll, כדי לקבל את כתובת השרת של אזור התלמיד מ-_data/hagdarot.yml
---
// ✨ "בנה לי עם AI": חלון אחד לכל התוכנות (חדרי בריחה, היכל המשנה, היכל הגמרא, יוצר המשחקים).
// המורה כותב או מקליט את החומר, והשרת של האתר (קוד הגוגל) שולח לג'ימני, ואם צריך לגיבוי.
// המפתחות לא נמצאים באתר. כל מורה מזוהה לפי הקוד האישי של השמירה בענן, ויש לו מספר יצירות ביום.
//
// Ai.open({ id, title, ask, example, note, choices:[[ערך, תיאור]], prompt(material, choice) → טקסט ההנחיה, apply(text) → true או הודעת שגיאה, pasteTip })
// Ai.canImage() → האם אפשר ליצור תמונות באתר (תלוי בהגדרת השרת)    Ai.image(תיאור, סגנון) → התמונה, כ-data URL
// Ai.guard(id) → false אם יש תוכן מ-AI שהמורה עוד לא סימן שבדק (ואז מוצגת לו תזכורת)
(function () {
  if (window.Ai) return;
  const API_URL = '{{ site.data.hagdarot.ezor_talmid | default: "" | strip }}';
  const K_KOD = 'otzar_anan_kod';
  const MAX_SEC = 300;   // הקלטה עד 5 דקות

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } } };
  const ss = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  };
  const kod = () => (ls.get(K_KOD) || '').trim();

  function apiUrl() {
    const m = d => { const x = d && d.querySelector('meta[name="otzar-api"]'); return x && /^https:\/\//.test(x.content) ? x.content : ''; };
    let u = m(document); if (!u) { try { u = m(parent.document); } catch (e) {} }
    return u || (/^https:\/\//.test(API_URL) ? API_URL : '');
  }
  async function api(action, body) {
    const url = apiUrl();
    if (!url) throw new Error('השרת של האתר לא מחובר כאן.');
    let res;
    try { res = await fetch(url, { method: 'POST', body: JSON.stringify(Object.assign({ action, kod: kod() }, body)) }); }
    catch (e) { throw new Error('אין חיבור לשרת. בדקו את האינטרנט.'); }
    let j; try { j = await res.json(); } catch (e) { throw new Error('התקבלה תשובה לא צפויה מהשרת.'); }
    if (!j.ok && /פעולה לא מוכרת/.test(j.error || '')) { j.off = true; j.error = 'ה-AI עוד לא חובר לאתר.'; }
    return j;
  }

  // הקוד האישי: אותו קוד של השמירה בענן ☁️
  function anan() {
    if (window.Anan) return Promise.resolve(window.Anan);
    try { if (parent !== window && parent.Anan) return Promise.resolve(parent.Anan); } catch (e) {}
    return new Promise((ok, bad) => {
      const sc = document.createElement('script'); sc.src = '/assets/js/anan.js';
      sc.onload = () => window.Anan ? ok(window.Anan) : bad(new Error('לא נטען'));
      sc.onerror = () => bad(new Error('אין חיבור לאתר.'));
      document.head.appendChild(sc);
    });
  }

  /* ---------- עיצוב ---------- */
  const CSS = `
  #ai-shade{position:fixed;inset:0;z-index:2147483200;background:rgba(20,10,2,.62);display:flex;align-items:center;justify-content:center;padding:12px 12px 70px}
  #ai-win{width:min(680px,100%);max-height:calc(100vh - 90px);overflow:auto;background:#fffaf0;color:#2b1a0e;border:2px solid #b8892f;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.5);font-family:Assistant,Arial,sans-serif;font-size:17px;line-height:1.5;direction:rtl;text-align:right}
  #ai-win *{box-sizing:border-box}
  #ai-win .ai-h{display:flex;align-items:center;gap:10px;padding:12px 16px;background:linear-gradient(180deg,#5a3414,#341c08);color:#e6cc85;position:sticky;top:0;z-index:1}
  #ai-win .ai-h b{flex:1;font-size:21px;font-family:"Frank Ruhl Libre",serif}
  #ai-win button{font-family:inherit;cursor:pointer}
  #ai-win .ai-x{all:unset;cursor:pointer;font-size:24px;padding:2px 10px;color:#f5e8c4}
  #ai-win .ai-in{padding:14px 16px 18px;display:grid;gap:12px}
  #ai-win .ai-warn{background:#fff4c2;border:2px solid #e0b100;border-radius:12px;padding:10px 14px;color:#4a3500}
  #ai-win .ai-warn b{color:#7a4a00}
  #ai-win .ai-warn ul{margin:6px 0 0;padding-inline-start:20px}
  #ai-win .ai-cred{border-radius:12px;padding:10px 14px;background:#eef6ff;border:1px solid #9cc2ea;color:#123e66}
  #ai-win .ai-cred .n{font-size:22px;font-weight:900}
  #ai-win .ai-cred.zero{background:#ffeceb;border-color:#e5a29d;color:#7a1f18}
  #ai-win label.ai-l{display:block;font-weight:800;color:#5a3414;margin-bottom:4px}
  #ai-win textarea,#ai-win input[type=password],#ai-win input[type=text]{width:100%;padding:10px 12px;border:1px solid #d6c3a0;border-radius:10px;font:inherit;font-size:17px;background:#fff;color:#2b1a0e}
  #ai-win textarea{min-height:150px;resize:vertical}
  #ai-win .ai-tips{background:#eef6ff;border:1px solid #9cc2ea;border-radius:12px;padding:8px 12px;color:#123e66}
  #ai-win .ai-tips .ai-row{margin-top:6px}
  #ai-win .ai-tip{all:unset;box-sizing:border-box;cursor:pointer;background:#fff;border:1px solid #9cc2ea;border-radius:999px;padding:3px 12px;font:700 15px Assistant,Arial,sans-serif;color:#0b2c4d}
  #ai-win .ai-tip:hover{background:#dcecff}
  #ai-win .ai-tip:focus-visible{outline:3px solid #f0a92e}
  #ai-win .ai-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  #ai-win .ai-btn{border:0;border-radius:12px;padding:10px 18px;font-weight:800;font-size:17px;background:#5a3414;color:#f5e8c4}
  #ai-win .ai-btn.gold{background:linear-gradient(180deg,#d4a53c,#b8892f);color:#2b1a0e}
  #ai-win .ai-btn.big{font-size:19px;padding:12px 22px}
  #ai-win .ai-btn.ghost{background:#fff;color:#5a3414;border:1px solid #b8892f}
  #ai-win .ai-btn.rec{background:#a8322a;color:#fff}
  #ai-win .ai-btn[disabled]{opacity:.45;pointer-events:none}
  #ai-win .ai-sm{font-size:14.5px;color:#6b5641}
  #ai-win .ai-model{background:#eef5ff;border:1px solid #b9cfee;border-radius:10px;padding:8px 12px;color:#2b3a52}
  #ai-win .ai-hd{all:unset;cursor:pointer;font-weight:700;color:#5a3414;border:1px solid #b8892f;border-radius:8px;padding:1px 8px;margin-inline-start:4px;background:#fff}
  #ai-win .ai-msg{min-height:1.2em;font-weight:700}
  #ai-win .ai-msg.bad{color:#a8322a}#ai-win .ai-msg.ok{color:#1d7a3a}
  #ai-win .ai-recbox{border:1px dashed #b8892f;border-radius:12px;padding:10px 12px;background:#fffdf7}
  #ai-win .ai-dot{display:inline-block;width:12px;height:12px;border-radius:50%;background:#d22;margin-inline-end:6px;animation:aiBl 1s infinite}
  @keyframes aiBl{50%{opacity:.2}}
  #ai-win audio{width:100%;max-width:360px;height:40px}
  #ai-win .ai-ch{display:grid;gap:6px}
  #ai-win .ai-opt{display:flex;align-items:center;gap:8px;cursor:pointer;padding:6px 10px;border:1px solid #eadcc0;border-radius:10px;background:#fff}
  #ai-win .ai-opt input{width:18px;height:18px}
  #ai-win details{border:1px solid #eadcc0;border-radius:12px;padding:8px 12px;background:#fffdf7}
  #ai-win summary{cursor:pointer;font-weight:800;color:#5a3414}
  #ai-win .ai-busy{display:flex;align-items:center;gap:10px;padding:12px;border-radius:12px;background:#f5e8c4;font-weight:700}
  #ai-win .ai-spin{width:26px;height:26px;border-radius:50%;border:4px solid #e6cc85;border-top-color:#5a3414;animation:aiSp 1s linear infinite;flex:none}
  @keyframes aiSp{to{transform:rotate(360deg)}}
  #ai-check{position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483150;max-width:calc(100% - 16px);display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;
    background:#fff1a8;border:2px solid #d9a400;color:#3d2c00;border-radius:12px;padding:8px 14px;box-shadow:0 6px 20px rgba(0,0,0,.25);font:600 16px Assistant,Arial,sans-serif;direction:rtl}
  #ai-check label{display:inline-flex;align-items:center;gap:6px;cursor:pointer;background:#fff;border:1px solid #d9a400;border-radius:9px;padding:4px 10px;font-weight:800}
  #ai-check input{width:20px;height:20px}
  #ai-check .why{flex-basis:100%;color:#8a1f00;font-weight:800;display:none}
  #ai-check.shake{animation:aiSh .5s 2}
  #ai-check.shake .why{display:block}
  @keyframes aiSh{25%{transform:translateX(calc(-50% - 8px))}75%{transform:translateX(calc(-50% + 8px))}}`;
  function css() { if (document.getElementById('ai-css')) return; const s = document.createElement('style'); s.id = 'ai-css'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------- "בדקתי את התוכן" ---------- */
  const PK = id => 'otzar_ai_bdika_' + id;
  function banner(id) {
    css();
    let b = document.getElementById('ai-check');
    if (!b) {
      b = document.createElement('div'); b.id = 'ai-check'; b.setAttribute('role', 'status');
      b.innerHTML = `<span>🤖 התוכן נוצר על ידי AI, ועוד לא נבדק. עברו על הכל ותקנו טעויות.</span>
        <label><input type="checkbox"> בדקתי את התוכן</label>
        <span class="why">לפני ששומרים באתר או שולחים לתלמידים, צריך לעבור על התוכן ולסמן כאן "בדקתי את התוכן".</span>`;
      document.body.appendChild(b);
    }
    b.dataset.id = id;
    b.querySelector('input').checked = false;
    b.querySelector('input').onchange = e => { if (e.target.checked) { ss.del(PK(b.dataset.id)); b.remove(); } };
    return b;
  }
  function guard(id) {
    if (!ss.get(PK(id))) return true;
    const b = banner(id);
    b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
    setTimeout(() => b.classList.remove('shake'), 6000);
    return false;
  }
  function mark(id) { ss.set(PK(id), '1'); banner(id); }

  /* ---------- הקלטה (נשמרת כ-WAV קטן: 16kHz, ערוץ אחד) ---------- */
  function wav(buf) {
    const rate = 16000, len = Math.ceil(buf.duration * rate);
    const off = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, len, rate);
    const src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
    return off.startRendering().then(r => {
      const d = r.getChannelData(0), out = new DataView(new ArrayBuffer(44 + d.length * 2));
      const w = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
      w(0, 'RIFF'); out.setUint32(4, 36 + d.length * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
      out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
      out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true);
      w(36, 'data'); out.setUint32(40, d.length * 2, true);
      for (let i = 0; i < d.length; i++) { const v = Math.max(-1, Math.min(1, d[i])); out.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true); }
      return new Blob([out.buffer], { type: 'audio/wav' });
    });
  }
  const b64 = blob => new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = bad; r.readAsDataURL(blob); });
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
    try { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } catch (e) { return false; }
  }
  // תשובות AI מגיעות לפעמים עם גדרות קוד או סימני עיצוב
  function cleanText(t) {
    return String(t || '').replace(/^\s*```[a-z]*\s*\n?/i, '').replace(/\n?```\s*$/i, '').trim();
  }

  // הדרכה של החלון (פעם ראשונה בכל דפדפן): מנוע ההדרכה של האתר, בדף העליון
  function tour(force) {
    let T = window; try { if (window.top.Hadracha) T = window.top; } catch (e) {}
    const go = () => { if (!T.Hadracha || !T.HADRACHOT) return; if (force) T.Hadracha.run('ai'); else T.Hadracha.auto('ai', 10); };
    if (T.Hadracha && T.HADRACHOT) return go();
    let n = 0; [['Hadracha', '/assets/js/hadracha.js'], ['HADRACHOT', '/assets/js/hadracha-tochniot.js']].filter(x => !T[x[0]]).forEach((x, i, a) => {
      const sc = T.document.createElement('script'); sc.src = x[1]; sc.onload = () => { if (++n === a.length) go(); }; T.document.head.appendChild(sc);
    });
  }

  /* ---------- החלון ---------- */
  function open(o) {
    css();
    const old = document.getElementById('ai-shade'); if (old) old.remove();
    const sh = document.createElement('div'); sh.id = 'ai-shade';
    sh.innerHTML = `<div id="ai-win" role="dialog" aria-label="בנה לי עם AI">
      <div class="ai-h"><b>✨ בנה לי עם AI${o.title ? ': ' + esc(o.title) : ''}</b><button class="ai-x" aria-label="סגירה">✕</button></div>
      <div class="ai-in">
        <div class="ai-warn"><b>⚠️ חשוב לפני שמתחילים</b><ul>
          <li><b>ה-AI טועה לפעמים</b>: ממציא, משנה מילים, מתבלבל בדינים ובשמות. בגמרא ובמשנה זה קורה הרבה.</li>
          <li><b>חובה לעבור על כל מה שהוא כותב ולתקן</b>, לפני שנותנים לתלמידים.</li>
          <li>לא לכתוב ולא להקליט שמות של תלמידים או פרטים אישיים.</li></ul></div>
        <div class="ai-model ai-sm">🤖 ה-AI באתר הוא <b>ג'ימני פלאש</b> (Gemini Flash) של גוגל: מהיר וחינמי, אבל לא החזק ביותר. בנושא מורכב, או אם התוצאה לא מספיק טובה, אפשר להעתיק את ההנחיה (בתחתית החלון) ל-AI חזק יותר, כמו קלוד, ולהדביק כאן את התשובה. <button type="button" class="ai-hd" data-a="hd">🧭 הדרכה</button></div>
        <div class="ai-cred">⏳ בודק כמה יצירות נשארו לך היום...</div>
        <div class="ai-kod" hidden></div>
        <div><label class="ai-l" for="ai-txt">${esc(o.ask || 'מה החומר?')}</label>
          <textarea id="ai-txt" placeholder="${esc(o.example || '')}"></textarea>
          <div class="ai-sm">כמה שיותר פרטים, יותר טוב: הנושא, הכיתה, והחומר עצמו (אפשר להדביק דף, סיכום או נוסח).</div></div>
        ${(o.tips || []).length ? `<div class="ai-tips"><b>💡 אפשר גם לבקש כמה שאלות יהיו, ובמה להתמקד.</b> <span class="ai-sm">לוחצים על דוגמה, היא נכנסת לתיבה, ומשנים אותה איך שרוצים:</span>
          <div class="ai-row">${o.tips.map((t, i) => `<button type="button" class="ai-tip" data-tip="${i}">＋ ${esc(t)}</button>`).join('')}</div></div>` : ''}
        ${(o.choices || []).length ? `<div class="ai-ch">${o.choices.map((c, i) => `<label class="ai-opt"><input type="radio" name="ai-ch" value="${esc(c[0])}"${i ? '' : ' checked'}> ${esc(c[1])}</label>`).join('')}</div>` : ''}
        <div class="ai-recbox"><div class="ai-row">
          <button type="button" class="ai-btn ghost" data-a="rec">🎙️ הקלטה בקול</button>
          <span class="ai-rec-st ai-sm">אפשר גם להקליט את החומר כמו שאתם יודעים אותו (עד 5 דקות), במקום להקליד או בנוסף.</span></div>
          <div class="ai-rec-play" hidden></div></div>
        <div class="ai-go-box">
          <button type="button" class="ai-btn gold big" data-a="go">✨ צור (משתמש ביצירה אחת)</button>
          <div class="ai-sm" style="margin-top:4px">כל לחיצה על "צור" משתמשת ביצירה אחת מהמכסה היומית שלך, אז כדאי לחשוב טוב ולכתוב את כל החומר לפני שלוחצים. יצירה שלא הצליחה לא נספרת.</div>
        </div>
        ${o.note ? `<div class="ai-sm">💡 ${esc(o.note)}</div>` : ''}
        <div class="ai-msg" aria-live="polite"></div>
        <details class="ai-copy"><summary>📋 בלי יצירות: העתקת ההנחיה לקלוד, לצ'אט GPT או לכל AI אחר</summary>
          <p class="ai-sm" style="margin:8px 0">ההנחיה מועתקת יחד עם מה שכתבתם בתיבה למעלה. מדביקים אותה בצ'אט של ה-AI, ${esc(o.pasteTip || 'ואת התשובה מעתיקים ומדביקים בחזרה בתוכנה')}. זה לא משתמש ביצירות. ההקלטה לא עוברת בהעתקה, אז כותבים את החומר בתיבה.</p>
          <button type="button" class="ai-btn ghost" data-a="copy">📋 העתקת ההנחיה</button></details>
      </div></div>`;
    document.body.appendChild(sh);
    const $ = s => sh.querySelector(s);
    const msg = (t, k) => { const m = $('.ai-msg'); m.className = 'ai-msg ' + (k || ''); m.innerHTML = t; };
    let running = false, rec = null, audio = null, ready = true, left = null;

    const close = () => { if (rec) try { rec.stop(); } catch (e) {} sh.remove(); };
    sh.addEventListener('click', e => {
      if ((e.target === sh || e.target.closest('.ai-x')) && !running) return close();
      const tp = e.target.closest('[data-tip]');
      if (tp) {   // בקשה לדוגמה: נכנסת בסוף התיבה, בשורה משלה
        const x = $('#ai-txt'), line = 'בקשה: ' + o.tips[+tp.dataset.tip];
        if (!x.value.includes(line)) x.value = x.value.replace(/\s+$/, '') + (x.value.trim() ? '\n' : '') + line;
        x.focus(); x.setSelectionRange(x.value.length, x.value.length); x.scrollTop = x.scrollHeight; return;
      }
      const b = e.target.closest('[data-a]'); if (!b) return;
      ({ rec: toggleRec, go, copy, del: delRec, kod: connect, hd: () => tour(true) })[b.dataset.a]();
    });
    setTimeout(() => tour(false), 600);

    function cred(j) {
      const c = $('.ai-cred');
      if (j && j.off) { ready = false; c.className = 'ai-cred zero'; c.innerHTML = 'ה-AI עוד לא חובר לאתר. בינתיים אפשר להשתמש ב"העתקת ההנחיה" למטה.'; $('.ai-copy').open = true; return; }
      if (!j || j.left == null) return;
      left = j.left; ready = j.ready !== false;
      c.className = 'ai-cred' + (left ? '' : ' zero');
      c.innerHTML = !ready ? 'ה-AI עוד לא חובר לאתר. בינתיים אפשר להשתמש ב"העתקת ההנחיה" למטה.'
        : left ? `נשארו לך היום <span class="n">${left}</span> יצירות מתוך ${j.max}. <span class="ai-sm">המכסה מתחדשת כל יום. זה חינמי, ולכן מוגבל: כדאי לחשוב טוב לפני כל יצירה.</span>`
          : `נגמרו היצירות שלך להיום (${j.max} ביום). אפשר לנסות שוב מחר, או להשתמש ב"העתקת ההנחיה" למטה.`;
      if (!ready || !left) $('.ai-copy').open = true;
      $('[data-a="go"]').disabled = !ready || !left;
    }
    function needKod() {
      const k = $('.ai-kod'); k.hidden = false;
      $('.ai-cred').className = 'ai-cred'; $('.ai-cred').innerHTML = 'כדי להשתמש ב-AI צריך <b>קוד אישי</b>: אותו קוד של השמירה בענן ☁️. לכל מורה יש מספר יצירות ביום לפי הקוד שלו.';
      k.innerHTML = `<label class="ai-l" for="ai-kod">הקוד האישי שלך</label>
        <div class="ai-row"><input type="password" id="ai-kod" autocomplete="off" placeholder="8 תווים לפחות" style="flex:1;min-width:180px"><button type="button" class="ai-btn" data-a="kod">חיבור</button></div>
        <div class="ai-sm">אין לכם עדיין קוד? ממציאים עכשיו קוד חדש (לא סיסמה של משהו אחר). הוא שומר גם את מה שאתם מכינים, כך שייפתח בכל מחשב.</div>`;
      $('#ai-kod').onkeydown = e => { if (e.key === 'Enter') connect(); };
      $('[data-a="go"]').disabled = true;
    }
    async function connect() {
      const v = ($('#ai-kod') || {}).value || '';
      if (v.trim().length < 8) return msg('הקוד האישי צריך להיות באורך 8 תווים לפחות.', 'bad');
      msg('מתחבר...');
      try { const A = await anan(); await A.connect(v); $('.ai-kod').hidden = true; msg('✓ מחובר.', 'ok'); status(); }
      catch (e) { msg(esc(e.message || e), 'bad'); }
    }
    async function status() {
      if (!kod()) return needKod();
      try { const j = await api('aiMatzav', {}); if (!j.ok && !j.off) throw new Error(j.error); cred(j); }
      catch (e) { $('.ai-cred').innerHTML = esc(e.message || e); }
    }
    status();

    async function toggleRec() {
      const b = $('[data-a="rec"]'), st = $('.ai-rec-st');
      if (rec) { rec.stop(); return; }
      if (!navigator.mediaDevices || !window.MediaRecorder) return msg('הדפדפן הזה לא מאפשר הקלטה. אפשר לכתוב את החומר בתיבה.', 'bad');
      let stream;
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
      catch (e) { return msg('לא קיבלתי רשות למיקרופון. צריך לאשר בדפדפן את המיקרופון, ולנסות שוב.', 'bad'); }
      const chunks = [], t0 = Date.now();
      rec = new MediaRecorder(stream);
      rec.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
      const tick = setInterval(() => { const s = (Date.now() - t0) / 1000; st.innerHTML = `<span class="ai-dot"></span>מקליט... ${mmss(s)} מתוך 5:00. לוחצים "עצירה" בסוף.`; if (s >= MAX_SEC) rec.stop(); }, 250);
      rec.onstop = async () => {
        clearInterval(tick); stream.getTracks().forEach(t => t.stop()); rec = null;
        b.textContent = '🎙️ הקלטה חדשה'; b.classList.remove('rec'); b.classList.add('ghost');
        st.textContent = 'מכין את ההקלטה...';
        try {
          const raw = new Blob(chunks, { type: chunks[0] && chunks[0].type || 'audio/webm' });
          const Ctx = window.AudioContext || window.webkitAudioContext, ctx = new Ctx();
          const buf = await ctx.decodeAudioData(await raw.arrayBuffer()); ctx.close && ctx.close();
          const w = await wav(buf);
          audio = { blob: w, sec: buf.duration };
          st.textContent = `✓ יש הקלטה של ${mmss(buf.duration)}. היא תישלח יחד עם מה שכתבתם.`;
          const p = $('.ai-rec-play'); p.hidden = false;
          p.innerHTML = `<div class="ai-row" style="margin-top:8px"><audio controls src="${URL.createObjectURL(w)}"></audio><button type="button" class="ai-btn ghost" data-a="del">🗑️ מחיקת ההקלטה</button></div>`;
        } catch (e) { audio = null; st.textContent = 'ההקלטה לא הצליחה. אפשר לנסות שוב, או לכתוב בתיבה.'; }
      };
      rec.start(1000);
      b.textContent = '⏹️ עצירה'; b.classList.remove('ghost'); b.classList.add('rec');
    }
    function delRec() { audio = null; $('.ai-rec-play').hidden = true; $('.ai-rec-play').innerHTML = ''; $('.ai-rec-st').textContent = 'ההקלטה נמחקה.'; }

    function material(withAudio) {
      let t = $('#ai-txt').value.trim();
      if (withAudio) t += (t ? '\n\n' : '') + '(המורה גם הקליט את החומר בקול, וההקלטה מצורפת. הקשב לה היטב, וכתוב לפיה בדיוק. אם משהו בהקלטה לא ברור, אל תנחש.)';
      return t;
    }
    const choice = () => { const c = sh.querySelector('input[name="ai-ch"]:checked'); return c ? c.value : ''; };
    async function copy() {
      if (!$('#ai-txt').value.trim()) msg('שימו לב: התיבה ריקה. אחרי ההדבקה בצ\'אט, כתבו שם גם את החומר.', '');
      const ok = await copyText(o.prompt(material(false), choice()));
      msg(ok ? '✓ ההנחיה הועתקה. מדביקים אותה בצ\'אט של ה-AI.' : 'ההעתקה לא הצליחה.', ok ? 'ok' : 'bad');
    }
    async function go() {
      if (running) return;
      if (!$('#ai-txt').value.trim() && !audio) return msg('כתבו את החומר בתיבה, או הקליטו אותו.', 'bad');
      if (!kod()) return needKod();
      running = true;
      const g = $('[data-a="go"]'); g.disabled = true;
      const t0 = Date.now();
      const busy = () => msg(`<div class="ai-busy"><span class="ai-spin"></span><span>ה-AI כותב... ${mmss((Date.now() - t0) / 1000)}<br><span class="ai-sm">זה יכול לקחת עד דקה וחצי. לא לסגור את החלון.</span></span></div>`);
      busy(); const tick = setInterval(busy, 1000);
      try {
        const body = { prompt: o.prompt(material(!!audio), choice()) };
        if (audio) body.audio = { mime: 'audio/wav', data: await b64(audio.blob) };
        const j = await api('ai', body);
        clearInterval(tick);
        if (j.left != null) cred(j);
        if (!j.ok) {
          msg('⚠️ ' + esc(j.error || 'שגיאה'), 'bad');
          if (j.off || j.limit || j.busy) $('.ai-copy').open = true;
          return;
        }
        const r = o.apply(cleanText(j.text));
        if (r !== true) { msg('⚠️ ' + esc(r || 'התשובה של ה-AI לא הייתה בצורה הנכונה.') + ' אפשר לנסות שוב, או להשתמש ב"העתקת ההנחיה".', 'bad'); return; }
        mark(o.id || 'kelali');
        running = false; close();
      } catch (e) { clearInterval(tick); msg('⚠️ ' + esc(e.message || e), 'bad'); }
      finally { running = false; g.disabled = !ready || left === 0; }
    }
    setTimeout(() => { const t = $('#ai-txt'); if (t) t.focus(); }, 50);
    return { close };
  }

  // אם המורה רענן את הדף לפני שסימן שבדק: הפס הצהוב חוזר
  function remind(id) { if (ss.get(PK(id))) banner(id); }

  /* ---------- תמונות ---------- */
  async function canImage() { if (!kod()) return false; try { const j = await api('aiMatzav', {}); return !!(j.ok && j.tmunot && j.left > 0); } catch (e) { return false; } }
  async function image(text, style) {
    const j = await api('aiTmuna', { text, style }); if (!j.ok) throw new Error(j.error || 'התמונה לא נוצרה.');
    return 'data:' + (/^image\/(png|jpeg|webp)$/.test(j.mime) ? j.mime : 'image/jpeg') + ';base64,' + j.data;
  }

  window.Ai = { canImage, image, open, guard, mark, remind };
})();
