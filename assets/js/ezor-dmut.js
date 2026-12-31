// שלוימי - הילד שמלווה את התלמיד באזור התלמיד: ילד חסידי מצויר (SVG בקוד, בלי קובץ תמונה), בבגדי ספורט,
// עם כיפה, פאות וציצית. בועת דיבור, הנפשות קטנות, וקולות (נוצרים בדפדפן, בלי קבצי שמע).
// Dmut.say(טקסט, מצב) - מצבים: wave (נפנוף), happy (קפיצה), cheer (שמחה גדולה), comfort (עידוד), think (חושב)
// Dmut.ask() - רשימת השאלות שהמורה כתב (window.EZ_SHLOMI), ושלוימי עונה
// Kol.pop() / Kol.go() / Kol.stars(n) / Kol.win() / Kol.fanfare() / Kol.soft() / Kol.hello() / Kol.chirp() / Kol.ding()

/* ---------- קולות ---------- */
window.Kol = (function () {
  const KEY = 'ezor_kol';
  let ctx = null;
  const on = () => { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } };
  function ac() {
    if (!on()) return null;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (e) { return null; }
  }
  // צליל אחד: תדר, מתי להתחיל, כמה זמן, סוג גל, עוצמה
  function tone(f, at, dur, type, vol, slideTo) {
    const c = ac();
    if (!c) return;
    const t = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.05);
  }
  const N = { G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, D6: 1174.7, E6: 1318.5, G6: 1568 };
  // מנגינה: [תו, משך] אחד אחרי השני. בס = צליל נמוך מתחת
  function tune(notes, type, vol, bass) {
    let t = 0;
    notes.forEach(([f, d]) => { if (f) { tone(f, t, d * 1.1, type || 'triangle', vol || 0.17); if (bass) tone(f / 2, t, d * 1.1, 'sine', 0.07); } t += d; });
    return t;
  }
  return {
    pop() { tone(420, 0, 0.14, 'sine', 0.18, 880); tone(880, 0.12, 0.18, 'sine', 0.1, 1200); },
    go() { tune([[N.C5, 0.11], [N.E5, 0.11], [N.G5, 0.24]]); },
    stars(n) { for (let k = 0; k < n; k++) { tone([N.E6, N.G6, 2093][k], 0.25 + k * 0.4, 0.55, 'sine', 0.17); tone([N.E5, N.G5, N.C6][k], 0.25 + k * 0.4, 0.5, 'triangle', 0.09); } },
    win() { tune([[N.C5, 0.12], [N.E5, 0.12], [N.G5, 0.12], [N.C6, 0.24], [N.G5, 0.12], [N.C6, 0.5]], 'triangle', 0.18, true); },
    fanfare() {
      const t = tune([[N.G5, 0.14], [N.G5, 0.14], [N.G5, 0.14], [N.C6, 0.42], [N.A5, 0.14], [N.C6, 0.14], [N.E6, 0.8]], 'square', 0.07);
      [N.C5, N.E5, N.G5].forEach(f => tone(f, t - 0.8, 1.1, 'triangle', 0.09));
    },
    soft() { tune([[N.E5, 0.22], [N.D5, 0.22], [N.C5, 0.5]], 'sine', 0.13); },
    // שלוימי אומר שלום: מנגינה קצרה ושמחה
    hello() { tune([[N.G4, 0.13], [N.C5, 0.13], [N.E5, 0.13], [N.G5, 0.26], [N.E5, 0.13], [N.G5, 0.13], [N.C6, 0.55]], 'triangle', 0.17, true); },
    // שלוימי מדבר
    chirp() { tone(N.G5, 0, 0.08, 'sine', 0.12, N.C6); tone(N.E5, 0.09, 0.08, 'sine', 0.1, N.A5); tone(N.A5, 0.18, 0.14, 'sine', 0.12, N.D6); },
    // משהו חדש (הודעה מהרב)
    ding() { tone(N.E6, 0, 0.9, 'sine', 0.16); tone(N.C6, 0.35, 1.1, 'sine', 0.14); tone(N.G5, 0.7, 1.4, 'sine', 0.12); },
    on,
    set(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} }
  };
})();

/* ---------- הדמות ---------- */
window.Dmut = (function () {
  const HAIR = '#3a2312', HAIR_L = '#6b4428';
  const svg = `
<svg class="dm-svg" viewBox="0 0 160 262" aria-hidden="true">
  <defs>
    <radialGradient id="dmSkin" cx="45%" cy="38%" r="70%"><stop offset="0" stop-color="#fde4cf"/><stop offset=".7" stop-color="#f4c9a6"/><stop offset="1" stop-color="#e2ab85"/></radialGradient>
    <linearGradient id="dmHood" x1="0" x2="1"><stop offset="0" stop-color="#3f86ea"/><stop offset=".55" stop-color="#2a68c9"/><stop offset="1" stop-color="#1d4f9e"/></linearGradient>
    <linearGradient id="dmSleeve" x1="0" x2="1"><stop offset="0" stop-color="#3a7fe0"/><stop offset="1" stop-color="#1f55a8"/></linearGradient>
    <linearGradient id="dmPants" x1="0" x2="1"><stop offset="0" stop-color="#34343a"/><stop offset=".5" stop-color="#1c1c21"/><stop offset="1" stop-color="#0c0c0f"/></linearGradient>
    <linearGradient id="dmShoe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3a40"/><stop offset="1" stop-color="#0a0a0c"/></linearGradient>
    <linearGradient id="dmKip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34343f"/><stop offset="1" stop-color="#0b0b10"/></linearGradient>
    <linearGradient id="dmHair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${HAIR_L}"/><stop offset="1" stop-color="${HAIR}"/></linearGradient>
  </defs>
  <ellipse cx="80" cy="253" rx="42" ry="7" fill="rgba(30,20,10,.2)"/>
  <g class="dm-body">
    <!-- מכנסיים שחורים -->
    <rect x="57" y="158" width="21" height="82" rx="9" fill="url(#dmPants)"/>
    <rect x="82" y="158" width="21" height="82" rx="9" fill="url(#dmPants)"/>
    <path d="M77 166 V236 M83 166 V236" stroke="rgba(255,255,255,.07)" stroke-width="1.5"/>
    <!-- נעליים שחורות -->
    <g>
      <path d="M45 246 q0 -11 12 -12 h15 q9 0 9 9 v4 q0 5 -5 5 h-27 q-4 0 -4 -6z" fill="url(#dmShoe)"/>
      <path d="M45 248 q0 3 4 3 h27 q5 0 5 -4" fill="none" stroke="#000" stroke-width="2.6"/>
      <path d="M52 238 q5 -3 11 -2" stroke="rgba(255,255,255,.35)" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M115 246 q0 -11 -12 -12 h-15 q-9 0 -9 9 v4 q0 5 5 5 h27 q4 0 4 -6z" fill="url(#dmShoe)"/>
      <path d="M115 248 q0 3 -4 3 h-27 q-5 0 -5 -4" fill="none" stroke="#000" stroke-width="2.6"/>
      <path d="M108 238 q-5 -3 -11 -2" stroke="rgba(255,255,255,.35)" stroke-width="2" fill="none" stroke-linecap="round"/>
    </g>
    <!-- ציציות -->
    <g fill="none" stroke-linecap="round">
      <path d="M53 160 q-3 18 0 40 M57 161 q-2 18 1 38 M61 161 q0 17 2 36 M55 161 q-1 18 3 39" stroke="#b9bfcc" stroke-width="3.4"/>
      <path d="M53 160 q-3 18 0 40 M57 161 q-2 18 1 38 M61 161 q0 17 2 36 M55 161 q-1 18 3 39" stroke="#fff" stroke-width="1.9"/>
      <path d="M107 160 q3 18 0 40 M103 161 q2 18 -1 38 M99 161 q0 17 -2 36 M105 161 q1 18 -3 39" stroke="#b9bfcc" stroke-width="3.4"/>
      <path d="M107 160 q3 18 0 40 M103 161 q2 18 -1 38 M99 161 q0 17 -2 36 M105 161 q1 18 -3 39" stroke="#fff" stroke-width="1.9"/>
      <path d="M52 172 h11 M98 172 h11" stroke="#fff" stroke-width="3"/>
    </g>
    <!-- חולצה לבנה מתחת לקפוצ'ון -->
    <path d="M68 96 L92 96 L91 166 L69 166 Z" fill="#fbfbfd"/>
    <path d="M70 98 L80 108 L90 98" fill="none" stroke="#d6d9e2" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="80" cy="122" r="1.8" fill="#c9cdd8"/><circle cx="80" cy="138" r="1.8" fill="#c9cdd8"/><circle cx="80" cy="154" r="1.8" fill="#c9cdd8"/>
    <!-- קפוצ'ון פתוח -->
    <path d="M52 100 Q60 92 70 94 L72 166 Q60 168 49 164 Z" fill="url(#dmHood)"/>
    <path d="M108 100 Q100 92 90 94 L88 166 Q100 168 111 164 Z" fill="url(#dmHood)"/>
    <path d="M70 95 L72 166 M90 95 L88 166" stroke="#e8eef9" stroke-width="2.2"/>
    <path d="M49 157 Q60 161 72 160 L72 167 Q60 168 49 165Z M111 157 Q100 161 88 160 L88 167 Q100 168 111 165Z" fill="#f08a24"/>
    <path d="M56 136 q8 2 14 0 M104 136 q-8 2 -14 0" stroke="#1b4a93" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M59 96 Q80 116 101 96 Q96 86 80 88 Q64 86 59 96Z" fill="#1f4f9b"/>
    <path d="M64 96 Q80 110 96 96" fill="none" stroke="#163c78" stroke-width="2"/>
    <!-- יד שמאל (בצד שמאל של המסך) -->
    <g class="dm-arm dm-arm-l">
      <path d="M52 101 Q41 103 39 116 L36 152 Q36 158 43 158 H48 Q54 158 54 152 L57 110 Z" fill="url(#dmSleeve)"/>
      <rect x="35" y="150" width="19" height="9" rx="4" fill="#f08a24"/>
      <ellipse cx="44.5" cy="166" rx="8.2" ry="9" fill="url(#dmSkin)"/>
    </g>
    <!-- היד שמנפנפת -->
    <g class="dm-arm dm-arm-r">
      <path d="M108 101 Q119 103 121 116 L124 152 Q124 158 117 158 H112 Q106 158 106 152 L103 110 Z" fill="url(#dmSleeve)"/>
      <rect x="106" y="150" width="19" height="9" rx="4" fill="#f08a24"/>
      <ellipse cx="115.5" cy="166" rx="8.2" ry="9" fill="url(#dmSkin)"/>
    </g>
    <!-- צוואר -->
    <path d="M72 82 h16 v14 q-8 5 -16 0z" fill="#e8b892"/>
    <!-- ראש -->
    <g class="dm-head">
      <ellipse cx="55.5" cy="64" rx="5.2" ry="8" fill="#ecba95"/><path d="M56 60 q-3 4 0 8" stroke="#d49a74" stroke-width="1.6" fill="none"/>
      <ellipse cx="104.5" cy="64" rx="5.2" ry="8" fill="#ecba95"/><path d="M104 60 q3 4 0 8" stroke="#d49a74" stroke-width="1.6" fill="none"/>
      <path d="M56 58 Q55 88 80 92 Q105 88 104 58 Q104 32 80 31 Q56 32 56 58Z" fill="url(#dmSkin)"/>
      <path d="M56 58 Q54 31 80 28.5 Q106 31 104 58 Q102.5 48.5 95.5 45.5 Q80 42 64.5 45.5 Q57.5 48.5 56 58Z" fill="url(#dmHair)"/>
      <!-- פאות: יוצאות מהשער ומסתלסלות עד אמצע האוזן -->
      <g transform="matrix(1 0 0 .85 0 6.45)">
      <path d="M62.5 43 Q56 44.5 55 48 Q53.6 51 54.4 53 Q55.8 55 54.2 57.6 Q53 60 54.8 62.2 Q55.8 63.6 54.8 65.6 Q54.6 67.6 56.4 68.6 Q58.2 67.8 57.8 66 Q57.4 64 59.6 62.4 Q61 60.6 59 58.8 Q57.8 57.2 60.2 55.4 Q61.6 53.6 60 51.6 Q59.4 49.6 61.8 47.4 Z" fill="url(#dmHair)"/>
      <path d="M 97.5 43 Q 104 44.5 105 48 Q 106.4 51 105.6 53 Q 104.2 55 105.8 57.6 Q 107 60 105.2 62.2 Q 104.2 63.6 105.2 65.6 Q 105.4 67.6 103.6 68.6 Q 101.8 67.8 102.2 66 Q 102.6 64 100.4 62.4 Q 99 60.6 101 58.8 Q 102.2 57.2 99.8 55.4 Q 98.4 53.6 100 51.6 Q 100.6 49.6 98.2 47.4 Z" fill="url(#dmHair)"/>
      <g fill="none" stroke-linecap="round">
        <path d="M55.2 52.6 l4.6 -1.8 M54.6 57.6 l4.6 -1.8 M55 62.4 l4.2 -1.6 M55.4 66.2 l2.4 -0.9 M104.8 52.6 l-4.6 -1.8 M105.4 57.6 l-4.6 -1.8 M105 62.4 l-4.2 -1.6 M104.6 66.2 l-2.4 -0.9" stroke="${HAIR}" stroke-width="1.1"/>
        <path d="M56.6 49.6 q-1.2 2 -0.6 3.6 M56 54.8 q-1.4 1.6 -0.6 3.6 M56.2 59.8 q-1 1.6 -0.4 3.4 M103.4 49.6 q1.2 2 0.6 3.6 M104 54.8 q1.4 1.6 0.6 3.6 M103.8 59.8 q1 1.6 0.4 3.4" stroke="#8a5a36" stroke-width=".9"/>
      </g>
      </g>
      <!-- כיפה שחורה -->
      <path d="M60 40 Q61 20 80 18.5 Q99 20 100 40 Q80 33.5 60 40Z" fill="url(#dmKip)"/>
      <path d="M67 28 Q74 22.5 83 22" stroke="rgba(255,255,255,.25)" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <!-- פנים -->
      <path class="dm-brows" d="M64 54.5 q6 -4 12 -0.5 M84 54 q6 -3.5 12 0.5" fill="none" stroke="${HAIR}" stroke-width="2.6" stroke-linecap="round"/>
      <g class="dm-eyes">
        <ellipse cx="70" cy="63" rx="5.4" ry="4.2" fill="#fff"/><ellipse cx="90" cy="63" rx="5.4" ry="4.2" fill="#fff"/>
        <circle cx="70.6" cy="63.3" r="3" fill="#6b4223"/><circle cx="90.6" cy="63.3" r="3" fill="#6b4223"/>
        <circle cx="70.8" cy="63.5" r="1.5" fill="#1a0f07"/><circle cx="90.8" cy="63.5" r="1.5" fill="#1a0f07"/>
        <circle cx="71.9" cy="62.2" r="1" fill="#fff"/><circle cx="91.9" cy="62.2" r="1" fill="#fff"/>
        <path d="M64.5 61 q5.5 -4.5 11 0 M84.5 61 q5.5 -4.5 11 0" stroke="#5a3418" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      </g>
      <ellipse cx="65" cy="75" rx="6" ry="3.6" fill="#f3a091" opacity=".38"/>
      <ellipse cx="95" cy="75" rx="6" ry="3.6" fill="#f3a091" opacity=".38"/>
      <path d="M80 64 q-1.5 7 -3.5 10 q3 2.5 7 0.5" fill="none" stroke="#d2946e" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="dm-m dm-m-smile" d="M71.5 81 Q80 87.5 88.5 81" fill="none" stroke="#a3442d" stroke-width="2.4" stroke-linecap="round"/>
      <path class="dm-m dm-m-open" d="M70.5 80 Q80 93 89.5 80 Z" fill="#7a2a1b"/>
      <path class="dm-m dm-m-open" d="M72.5 80.6 Q80 83 87.5 80.6 L86.6 83 Q80 85 73.4 83Z" fill="#fff"/>
      <path class="dm-m dm-m-open" d="M75 87.5 Q80 85 85 87.5 Q80 90 75 87.5Z" fill="#e57b6c"/>
      <ellipse class="dm-m dm-m-o" cx="80" cy="83" rx="3.4" ry="4" fill="#7a2a1b"/>
    </g>
  </g>
</svg>`;

  let box = null, bubble = null, txt = null, timer = null, moodTimer = null, hidden = false;
  const NAME = 'שלוימי';
  const QS = () => (window.EZ_SHLOMI || []).filter(x => x && x.sheela && x.tshuva);
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TIPS = ['אתה יכול!', 'כל שאלה מקרבת אותך לדרגה הבאה', 'בהצלחה! אני איתך', 'עוד קצת, ומגיעים!', 'לאט לאט, וחושבים טוב', 'איזה כיף ללמוד ביחד!'];

  function soundBtn() {
    const b = box.querySelector('.dm-sound');
    const on = Kol.on();
    b.textContent = on ? '🔊' : '🔇';
    b.setAttribute('aria-label', on ? 'השתקת הקולות' : 'הפעלת הקולות');
    b.title = b.getAttribute('aria-label');
  }

  function mount() {
    if (box) return;
    box = document.createElement('div');
    box.className = 'dm';
    box.innerHTML = `<div class="dm-bubble" hidden><button type="button" class="dm-x" aria-label="סגירה" title="סגירה">✕</button><div class="dm-txt" role="status" aria-live="polite"></div></div>
      <div class="dm-me"><button type="button" class="dm-sound"></button>${QS().length || window.EZ_TOUR ? `<button type="button" class="dm-ask" aria-label="שאלה ל${NAME}" title="שאלה ל${NAME}">❓</button>` : ''}
        <button type="button" class="dm-btn" aria-label="${NAME}, החבר שלי">${svg}</button><span class="dm-name">${NAME}</span></div>`;
    document.body.appendChild(box);
    bubble = box.querySelector('.dm-bubble');
    txt = box.querySelector('.dm-txt');   // התוכן מתחלף, וכפתור הסגירה נשאר תמיד
    bubble.onclick = e => { if (!e.target.closest('button')) quiet(); };
    box.querySelector('.dm-x').onclick = quiet;
    box.querySelector('.dm-btn').onclick = () => { Kol.pop(); say(TIPS[Math.floor(Math.random() * TIPS.length)] + (QS().length ? ' (יש לך שאלה, או רוצה הדרכה? לוחצים על ❓)' : ''), 'wave'); };
    const ab = box.querySelector('.dm-ask');
    if (ab) ab.onclick = () => ask();
    box.querySelector('.dm-sound').onclick = () => { Kol.set(!Kol.on()); soundBtn(); if (Kol.on()) Kol.win(); };
    soundBtn();
    // בטלפון: כשכותבים תשובה, הדמות זזה מהדרך
    document.addEventListener('focusin', e => { if (e.target.matches('input,textarea')) box.classList.add('dm-away'); });
    document.addEventListener('focusout', () => box.classList.remove('dm-away'));
    if (hidden) box.hidden = true;
    blinkLoop();
  }

  // שאלות לשלוימי: התלמיד בוחר שאלה, ושלוימי עונה
  // שאלות עם נושא (nose) נמצאות בתוך כפתור של הנושא. EZ_SHLOMI_ACTIONS = דברים שאפשר לפתוח מכאן (הנקודות שלי, שאלה לרב)
  function ask(nose) {
    mount();
    nose = typeof nose === 'string' ? nose : '';
    const list = QS(), tour = !nose && window.EZ_TOUR;
    const acts = (window.EZ_SHLOMI_ACTIONS ? window.EZ_SHLOMI_ACTIONS() : []);
    const topics = nose ? [] : [...new Set(list.map(x => String(x.nose || '').trim()).filter(Boolean))];
    if (!list.length && !tour) return;
    Kol.pop();
    mood('think', 2600);
    clearTimeout(timer);
    txt.innerHTML = `<b class="dm-ask-h">${nose ? 'שאלות על ' + esc(nose) : 'מה תרצה לשאול אותי?'}</b><div class="dm-qs">${topics.map((t, k) => `<button type="button" class="dm-topic" data-nose="${k}">${t === 'נקודות' ? '🪙 ' : ''}שאלות על ${esc(t)} ←</button>`).join('')}${acts.map((a, k) => (a.nose || '') === nose ? `<button type="button" class="dm-act" data-act="${k}">${esc(a.text)}</button>` : '').join('')}${tour ? '<button type="button" class="dm-tour">🧭 הדרכה: איך הכל עובד?</button>' : ''}${list.map((x, k) => String(x.nose || '').trim() === nose ? `<button type="button" data-q="${k}">${esc(x.sheela)}</button>` : '').join('')}${nose ? '<button type="button" class="dm-topic" data-nose="-1">→ חזרה</button>' : ''}</div>`;
    bubble.querySelectorAll('[data-nose]').forEach(b => b.onclick = () => ask(topics[+b.dataset.nose] || ''));
    const bindActs = () => bubble.querySelectorAll('[data-act]').forEach(b => b.onclick = () => { bubble.hidden = true; acts[+b.dataset.act].fn(); });
    bindActs();
    const tb = bubble.querySelector('.dm-tour');
    if (tb) tb.onclick = () => { bubble.hidden = true; tour(); };
    bubble.hidden = false;
    bubble.classList.remove('on'); void bubble.offsetWidth; bubble.classList.add('on');
    bubble.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
      const x = list[+b.dataset.q];
      txt.innerHTML = `<div class="dm-q-asked">${esc(x.sheela)}</div><div class="dm-a">${esc(x.tshuva)}</div>
        ${acts.map((a, k) => a.ask || (nose && a.nose === nose) ? `<button type="button" class="dm-more" data-act="${k}">${a.ask ? 'לא עזר לי. ' : ''}${esc(a.text)}</button>` : '').join('')}
        <button type="button" class="dm-more dm-back">❓ עוד שאלה</button>`;
      bubble.querySelector('.dm-back').onclick = () => ask(nose);
      bindActs();
      Kol.chirp();
      mood('happy', 2600);
      clearTimeout(timer);
      timer = setTimeout(() => { bubble.hidden = true; }, 45000);   // תשובות ארוכות: שיהיה זמן לקרוא
    });
  }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  function blinkLoop() {
    if (calm()) return;
    setTimeout(() => { if (box) { box.classList.add('dm-blink'); setTimeout(() => box.classList.remove('dm-blink'), 150); } blinkLoop(); }, 2500 + Math.random() * 3000);
  }

  function mood(m, ms) {
    mount();
    box.classList.remove('dm-wave', 'dm-happy', 'dm-cheer', 'dm-comfort', 'dm-think');
    void box.offsetWidth;            // כדי שההנפשה תתחיל מחדש
    if (m) box.classList.add('dm-' + m);
    clearTimeout(moodTimer);
    if (m) moodTimer = setTimeout(() => box.classList.remove('dm-' + m), ms || 2600);
  }

  function say(text, m, ms) {
    mount();
    mood(m || 'happy', Math.min(ms || 4200, 3000));
    if (!text) return;
    if (!bubble.hidden && bubble.querySelector('.dm-qs,.dm-more')) return;   // באמצע שאלה: לא מפריעים
    txt.textContent = text;
    bubble.hidden = false;
    bubble.classList.remove('on'); void bubble.offsetWidth; bubble.classList.add('on');
    clearTimeout(timer);
    timer = setTimeout(() => { bubble.hidden = true; }, ms || 4200);
  }

  function hide() { hidden = true; if (box) box.hidden = true; }
  function quiet() { clearTimeout(timer); if (bubble) bubble.hidden = true; }
  function show() { hidden = false; mount(); box.hidden = false; }

  // עותק של הציור עם שמות פנימיים משלו (כדי שיופיע נכון גם בהדפסה, כשיש כמה ציורים בדף)
  let copies = 0;
  function svgCopy() { const k = 'dc' + (++copies) + '_'; return svg.replace(/id="dm/g, 'id="' + k + 'dm').replace(/url\(#dm/g, 'url(#' + k + 'dm'); }

  return { say, mood, quiet, hide, show, mount, ask, svg, svgCopy, NAME };
})();
