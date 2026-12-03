// הדמות שמלווה את התלמיד באזור התלמיד: ילד חסידי מצויר (SVG בקוד, בלי קובץ תמונה), בבגדי ספורט,
// עם כיפה, פאות וציצית. בועת דיבור, הנפשות קטנות, וקולות הצלחה (נוצרים בדפדפן, בלי קבצי שמע).
// Dmut.say(טקסט, מצב) - מצבים: wave (נפנוף), happy (קפיצה), cheer (שמחה גדולה), comfort (עידוד), think (חושב)
// Kol.pop() / Kol.go() / Kol.stars(n) / Kol.win() / Kol.fanfare() / Kol.soft()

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
  const N = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, E6: 1318.5, G6: 1568 };
  return {
    pop() { tone(420, 0, 0.09, 'sine', 0.16, 760); },
    go() { tone(N.C5, 0, 0.12); tone(N.G5, 0.09, 0.18); },
    stars(n) { for (let k = 0; k < n; k++) { tone([N.E6, N.G6, 2093][k], 0.25 + k * 0.35, 0.35, 'sine', 0.16); tone([N.E5, N.G5, N.C6][k], 0.25 + k * 0.35, 0.3, 'triangle', 0.08); } },
    win() { [N.C5, N.E5, N.G5, N.C6].forEach((f, k) => tone(f, k * 0.1, 0.32)); },
    fanfare() {
      [N.G5, N.G5, N.G5, N.C6].forEach((f, k) => tone(f, k * 0.13, k === 3 ? 0.7 : 0.12, 'square', 0.07));
      [N.C5, N.E5, N.G5].forEach(f => tone(f, 0.39, 0.8, 'triangle', 0.09));
    },
    soft() { tone(N.E5, 0, 0.25, 'sine', 0.12); tone(N.C5, 0.18, 0.4, 'sine', 0.1); },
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
    <linearGradient id="dmPants" x1="0" x2="1"><stop offset="0" stop-color="#323b5e"/><stop offset="1" stop-color="#171c33"/></linearGradient>
    <linearGradient id="dmKip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34343f"/><stop offset="1" stop-color="#0b0b10"/></linearGradient>
    <linearGradient id="dmHair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${HAIR_L}"/><stop offset="1" stop-color="${HAIR}"/></linearGradient>
  </defs>
  <ellipse cx="80" cy="253" rx="42" ry="7" fill="rgba(30,20,10,.2)"/>
  <g class="dm-body">
    <!-- מכנסי ספורט עם פס לבן -->
    <rect x="57" y="158" width="21" height="82" rx="9" fill="url(#dmPants)"/>
    <rect x="82" y="158" width="21" height="82" rx="9" fill="url(#dmPants)"/>
    <path d="M59.5 166 V234 M100.5 166 V234" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
    <!-- נעלי ספורט -->
    <g>
      <path d="M46 246 q0 -12 13 -12 h14 q8 0 8 9 v4 q0 4 -4 4 h-27 q-4 0 -4 -5z" fill="#fff" stroke="#c9ced8" stroke-width="1.6"/>
      <path d="M46 247 h35" stroke="#9aa3b5" stroke-width="3" stroke-linecap="round"/>
      <path d="M54 240 q8 -4 16 1" stroke="#f08a24" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M114 246 q0 -12 -13 -12 h-14 q-8 0 -8 9 v4 q0 4 4 4 h27 q4 0 4 -5z" fill="#fff" stroke="#c9ced8" stroke-width="1.6"/>
      <path d="M114 247 h-35" stroke="#9aa3b5" stroke-width="3" stroke-linecap="round"/>
      <path d="M106 240 q-8 -4 -16 1" stroke="#f08a24" stroke-width="3" fill="none" stroke-linecap="round"/>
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
      <path d="M57 60 Q55 33 80 29.5 Q105 33 103 60 Q101 47 93 43 Q80 39 67 43 Q59 47 57 60Z" fill="url(#dmHair)"/>
      <path d="M66 41 q6 -3 12 -2 M84 39 q6 0 11 3" stroke="${HAIR_L}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
      <!-- פאות מסולסלות -->
      <g fill="none" stroke-linecap="round">
        <path d="M58.5 56 c-6 4 -3 9 1 9 c4 0 4 6 -1 7.5 c-5 2 -4 8 1 8 c4 0 4 6 -1 7.5 c-4 2 -3 7 1 8" stroke="${HAIR}" stroke-width="4.6"/>
        <path d="M58.5 56 c-6 4 -3 9 1 9 c4 0 4 6 -1 7.5 c-5 2 -4 8 1 8 c4 0 4 6 -1 7.5" stroke="${HAIR_L}" stroke-width="1.4"/>
        <path d="M101.5 56 c6 4 3 9 -1 9 c-4 0 -4 6 1 7.5 c5 2 4 8 -1 8 c-4 0 -4 6 1 7.5 c4 2 3 7 -1 8" stroke="${HAIR}" stroke-width="4.6"/>
        <path d="M101.5 56 c6 4 3 9 -1 9 c-4 0 -4 6 1 7.5 c5 2 4 8 -1 8 c-4 0 -4 6 1 7.5" stroke="${HAIR_L}" stroke-width="1.4"/>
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

  let box = null, bubble = null, timer = null, moodTimer = null, hidden = false;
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
    box.innerHTML = `<div class="dm-bubble" role="status" aria-live="polite" hidden></div>
      <div class="dm-me"><button type="button" class="dm-sound"></button><button type="button" class="dm-btn" aria-label="החבר שלי">${svg}</button></div>`;
    document.body.appendChild(box);
    bubble = box.querySelector('.dm-bubble');
    bubble.onclick = () => { bubble.hidden = true; };
    box.querySelector('.dm-btn').onclick = () => { Kol.pop(); say(TIPS[Math.floor(Math.random() * TIPS.length)], 'wave'); };
    box.querySelector('.dm-sound').onclick = () => { Kol.set(!Kol.on()); soundBtn(); if (Kol.on()) Kol.win(); };
    soundBtn();
    // בטלפון: כשכותבים תשובה, הדמות זזה מהדרך
    document.addEventListener('focusin', e => { if (e.target.matches('input,textarea')) box.classList.add('dm-away'); });
    document.addEventListener('focusout', () => box.classList.remove('dm-away'));
    if (hidden) box.hidden = true;
    blinkLoop();
  }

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
    bubble.textContent = text;
    bubble.hidden = false;
    bubble.classList.remove('on'); void bubble.offsetWidth; bubble.classList.add('on');
    clearTimeout(timer);
    timer = setTimeout(() => { bubble.hidden = true; }, ms || 4200);
  }

  function hide() { hidden = true; if (box) box.hidden = true; }
  function show() { hidden = false; mount(); box.hidden = false; }

  return { say, mood, hide, show, mount };
})();
