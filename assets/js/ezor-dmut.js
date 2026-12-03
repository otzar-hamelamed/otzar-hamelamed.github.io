// הדמות שמלווה את התלמיד באזור התלמיד: ילד חסידי מצויר (SVG), עם בועת דיבור והנפשות קטנות.
// Dmut.say(טקסט, מצב) - מצבים: wave (נפנוף), happy (קפיצה קטנה), cheer (שמחה גדולה), comfort (עידוד), think (חושב)
window.Dmut = (function () {
  const SKIN = '#f7d5b8', HAIR = '#5a3418', INK = '#2b1a0e';
  const svg = `
<svg class="dm-svg" viewBox="0 0 140 192" aria-hidden="true">
  <ellipse class="dm-shadow" cx="70" cy="184" rx="34" ry="6" fill="rgba(43,26,14,.18)"/>
  <g class="dm-body">
    <!-- רגליים ונעליים -->
    <rect x="53" y="140" width="14" height="36" rx="6" fill="#1f1f27"/>
    <rect x="73" y="140" width="14" height="36" rx="6" fill="#1f1f27"/>
    <ellipse cx="58" cy="177" rx="12" ry="6" fill="#111"/>
    <ellipse cx="82" cy="177" rx="12" ry="6" fill="#111"/>
    <!-- ציציות -->
    <g stroke-linecap="round" fill="none">
      <path d="M45 138 q-2 12 1 26 M48 139 q-1 12 2 25 M51 139 q0 11 2 23" stroke="#c9ccd6" stroke-width="3.4"/>
      <path d="M45 138 q-2 12 1 26 M48 139 q-1 12 2 25 M51 139 q0 11 2 23" stroke="#fff" stroke-width="2"/>
      <path d="M95 138 q2 12 -1 26 M92 139 q1 12 -2 25 M89 139 q0 11 -2 23" stroke="#c9ccd6" stroke-width="3.4"/>
      <path d="M95 138 q2 12 -1 26 M92 139 q1 12 -2 25 M89 139 q0 11 -2 23" stroke="#fff" stroke-width="2"/>
    </g>
    <!-- חולצה לבנה -->
    <rect x="40" y="92" width="60" height="54" rx="18" fill="#fff" stroke="#d6d8e0" stroke-width="2"/>
    <path d="M62 92 L70 102 L78 92" fill="#eef0f5" stroke="#d6d8e0" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="70" cy="110" r="2.2" fill="#cfd3dc"/><circle cx="70" cy="121" r="2.2" fill="#cfd3dc"/>
    <!-- מכנסיים -->
    <rect x="42" y="134" width="56" height="12" rx="5" fill="#1f1f27"/>
    <!-- יד ימין שלו (בצד שמאל של המסך) -->
    <g class="dm-arm dm-arm-l">
      <rect x="29" y="96" width="15" height="40" rx="7.5" fill="#fff" stroke="#d6d8e0" stroke-width="2"/>
      <circle cx="36.5" cy="139" r="7.5" fill="${SKIN}"/>
    </g>
    <!-- היד שמנפנפת -->
    <g class="dm-arm dm-arm-r">
      <rect x="96" y="96" width="15" height="40" rx="7.5" fill="#fff" stroke="#d6d8e0" stroke-width="2"/>
      <circle cx="103.5" cy="139" r="7.5" fill="${SKIN}"/>
    </g>
    <!-- צוואר וראש -->
    <rect x="63" y="82" width="14" height="14" rx="4" fill="${SKIN}"/>
    <g class="dm-head">
      <circle cx="40" cy="63" r="6.5" fill="${SKIN}"/>
      <circle cx="100" cy="63" r="6.5" fill="${SKIN}"/>
      <circle cx="70" cy="60" r="30" fill="${SKIN}"/>
      <path d="M40.5 60 Q41 30 70 28.5 Q99 30 99.5 60 Q93 44 70 43 Q47 44 40.5 60Z" fill="${HAIR}"/>
      <!-- פאות מסולסלות -->
      <path d="M44 56 c-7 6 5 9 -1 15 c-6 6 5 9 -1 15 c-5 5 3 8 0 11" fill="none" stroke="${HAIR}" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M96 56 c7 6 -5 9 1 15 c6 6 -5 9 1 15 c5 5 -3 8 0 11" fill="none" stroke="${HAIR}" stroke-width="4.2" stroke-linecap="round"/>
      <!-- כיפה שחורה -->
      <path d="M45 41 Q47 19 70 18 Q93 19 95 41 Q70 33.5 45 41Z" fill="#15151b"/>
      <path d="M53 30 Q62 23 72 22.5" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="2.5" stroke-linecap="round"/>
      <!-- פנים -->
      <path d="M53 53 q5 -4 10 0 M77 53 q5 -4 10 0" fill="none" stroke="${HAIR}" stroke-width="2.4" stroke-linecap="round" class="dm-brows"/>
      <g class="dm-eyes">
        <ellipse cx="58" cy="62" rx="4.2" ry="5.2" fill="${INK}"/><ellipse cx="82" cy="62" rx="4.2" ry="5.2" fill="${INK}"/>
        <circle cx="59.6" cy="60.2" r="1.5" fill="#fff"/><circle cx="83.6" cy="60.2" r="1.5" fill="#fff"/>
      </g>
      <ellipse cx="51" cy="73" rx="5.5" ry="3.2" fill="#f29a9a" opacity=".55"/>
      <ellipse cx="89" cy="73" rx="5.5" ry="3.2" fill="#f29a9a" opacity=".55"/>
      <path d="M68 68 q2 2 4 0" fill="none" stroke="#d9a07d" stroke-width="2" stroke-linecap="round"/>
      <path class="dm-m dm-m-smile" d="M60 76 Q70 85 80 76" fill="none" stroke="#8a3b22" stroke-width="3" stroke-linecap="round"/>
      <path class="dm-m dm-m-open" d="M59 75 Q70 91 81 75 Z" fill="#8a3b22"/>
      <path class="dm-m dm-m-open" d="M64 81 Q70 86 76 81 Q70 88 64 81Z" fill="#e9837a"/>
      <ellipse class="dm-m dm-m-o" cx="70" cy="79" rx="3.6" ry="4.2" fill="#8a3b22"/>
    </g>
  </g>
</svg>`;

  let box = null, bubble = null, timer = null, moodTimer = null, hidden = false;
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TIPS = ['אתה יכול!', 'כל שאלה מקרבת אותך לדרגה הבאה', 'בהצלחה! אני איתך', 'עוד קצת, ומגיעים!', 'לאט לאט, וחושבים טוב', 'איזה כיף ללמוד ביחד!'];

  function mount() {
    if (box) return;
    box = document.createElement('div');
    box.className = 'dm';
    box.innerHTML = `<div class="dm-bubble" role="status" aria-live="polite" hidden></div><button type="button" class="dm-btn" aria-label="החבר שלי">${svg}</button>`;
    document.body.appendChild(box);
    bubble = box.querySelector('.dm-bubble');
    bubble.onclick = () => { bubble.hidden = true; };
    box.querySelector('.dm-btn').onclick = () => say(TIPS[Math.floor(Math.random() * TIPS.length)], 'wave');
    // בטלפון: כשכותבים תשובה, הדמות זזה מהדרך
    document.addEventListener('focusin', e => { if (e.target.matches('input,textarea')) box.classList.add('dm-away'); });
    document.addEventListener('focusout', () => box.classList.remove('dm-away'));
    if (hidden) box.hidden = true;
    blinkLoop();
  }

  function blinkLoop() {
    if (calm()) return;
    setTimeout(() => { if (box) { box.classList.add('dm-blink'); setTimeout(() => box.classList.remove('dm-blink'), 160); } blinkLoop(); }, 2500 + Math.random() * 3000);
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
