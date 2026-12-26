// חדרי בריחה - העולמות (רקעים מצוירים) והחפצים. הכל מצויר בקוד, בלי תמונות ובלי דמויות של אנשים.
// כל רקע בגודל 1600x900. בכל עולם 6 מקומות לחפצים ודלת אחת.
window.Olamot = (function () {
  'use strict';

  // עזרים קטנים לציור
  const rnd = seed => () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const rect = (x, y, w, h, f, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${extra || ''}/>`;

  function stones(x0, y0, w, h, bw, bh, c1, c2, seed) {
    const r = rnd(seed || 7); let s = '';
    for (let y = y0, row = 0; y < y0 + h; y += bh, row++) {
      for (let x = x0 - (row % 2 ? bw / 2 : 0); x < x0 + w; x += bw) {
        const k = r(); const f = k < .33 ? c1 : k < .66 ? c2 : mix(c1, c2);
        s += `<rect x="${Math.max(x, x0) + 3}" y="${y + 3}" width="${Math.min(bw, x0 + w - Math.max(x, x0)) - 6}" height="${bh - 6}" rx="6" fill="${f}"/>`;
      }
    }
    return s;
  }
  function mix(a, b) {
    const p = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
    const A = p(a), B = p(b);
    return '#' + A.map((v, i) => Math.round((v + B[i]) / 2).toString(16).padStart(2, '0')).join('');
  }
  function planks(x0, y0, w, h, ph, c1, c2, seed) {
    const r = rnd(seed || 3); let s = '';
    for (let y = y0; y < y0 + h; y += ph) {
      s += rect(x0, y, w, ph - 3, r() < .5 ? c1 : c2);
      for (let x = x0 + 80 + r() * 200; x < x0 + w; x += 260 + r() * 160) s += rect(x, y, 4, ph - 3, 'rgba(0,0,0,.18)');
    }
    return s;
  }
  function glow(x, y, r, c, id) {
    return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;
  }
  function torch(x, y, id) {
    return glow(x, y - 30, 190, '#ffb347', id) +
      `<rect x="${x - 7}" y="${y - 10}" width="14" height="70" rx="4" fill="#4a2b12"/>` +
      `<path d="M${x - 22} ${y - 10} h44 l-8 18 h-28z" fill="#6b4a2a"/>` +
      `<path class="flame" d="M${x} ${y - 70} C${x + 22} ${y - 40} ${x + 18} ${y - 14} ${x} ${y - 10} C${x - 18} ${y - 14} ${x - 22} ${y - 40} ${x} ${y - 70}z" fill="#ffb000"/>` +
      `<path class="flame" d="M${x} ${y - 50} C${x + 10} ${y - 34} ${x + 8} ${y - 18} ${x} ${y - 14} C${x - 8} ${y - 18} ${x - 10} ${y - 34} ${x} ${y - 50}z" fill="#fff1a8"/>`;
  }
  function stars(n, seed, w, h) {
    const r = rnd(seed); let s = '';
    for (let i = 0; i < n; i++) s += `<circle cx="${r() * w}" cy="${r() * h}" r="${1 + r() * 2.2}" fill="#fff8d6" opacity="${.5 + r() * .5}"/>`;
    return s;
  }

  // ---------- הדלתות ----------
  const DOORS = {
    wood: (x, y) => `<g transform="translate(${x} ${y})">
      <path d="M-120 230 V-120 Q0 -230 120 -120 V230z" fill="#2b170a"/>
      <path d="M-104 230 V-112 Q0 -206 104 -112 V230z" fill="#7a4a22"/>
      ${[-70, -23, 23, 70].map(dx => `<rect x="${dx - 21}" y="-150" width="42" height="380" fill="rgba(0,0,0,.12)"/>`).join('')}
      <rect x="-104" y="-40" width="208" height="16" fill="#3a3a3a"/><rect x="-104" y="130" width="208" height="16" fill="#3a3a3a"/>
      <circle cx="70" cy="50" r="13" fill="#d4af37"/></g>`,
    stone: (x, y) => `<g transform="translate(${x} ${y})">
      <path d="M-130 230 V-110 Q0 -230 130 -110 V230z" fill="#3b3128"/>
      <path d="M-112 230 V-100 Q0 -204 112 -100 V230z" fill="#8a7a66"/>
      <path d="M-112 60 H112 M0 -190 V230 M-112 -40 H0 M0 150 H112" stroke="#5e5144" stroke-width="6"/>
      <circle cx="60" cy="40" r="12" fill="#c9a24a"/></g>`,
    flap: (x, y) => `<g transform="translate(${x} ${y})">
      <path d="M-140 230 Q-120 0 0 -200 Q120 0 140 230z" fill="#1d1430"/>
      ${stars(26, 5, 200, 300).replace(/cx="([\d.]+)" cy="([\d.]+)"/g, (m, a, b) => `cx="${a - 100}" cy="${b - 60}"`)}
      <path d="M-140 230 Q-120 0 0 -200 Q-40 30 -20 230z" fill="#b5652f"/><path d="M140 230 Q120 0 0 -200 Q40 30 20 230z" fill="#a55a28"/>
      <path d="M-20 230 Q-40 30 0 -200" stroke="#7d3f18" stroke-width="5" fill="none"/></g>`,
    rock: (x, y) => `<g transform="translate(${x} ${y})">
      <ellipse cx="0" cy="40" rx="170" ry="210" fill="#120c08"/>
      <path d="M-140 230 Q-170 20 -90 -140 Q0 -210 100 -140 Q170 20 140 230z" fill="#6d6257"/>
      <path d="M-60 -60 q60 -50 120 0 M-80 40 q80 -40 160 0 M-60 140 q60 -40 120 0" stroke="#4d443b" stroke-width="7" fill="none"/>
      <circle cx="0" cy="40" r="26" fill="#c9a24a" stroke="#6b5420" stroke-width="5"/></g>`
  };

  // ---------- העולמות ----------
  const W = [
    {
      id: 'ohel', name: 'אוהל במדבר', icon: '⛺', door: 'flap',
      story: 'הלילה ירד על המדבר, ונכנסתם לאוהל גדול. פתאום רוח חזקה סגרה את פתח האוהל, והוא נקשר בקשר סודי! כדי לצאת צריך למצוא את הספרות של הקוד. כל חפץ באוהל מסתיר חידה.',
      slots: [[260, 640], [470, 760], [1130, 760], [1340, 640], [330, 430], [1270, 430]], doorAt: [800, 560],
      bg: () => `<defs><linearGradient id="oh-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f4a1f"/><stop offset="1" stop-color="#c77b3c"/></linearGradient>
        <linearGradient id="oh-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c99a5b"/><stop offset="1" stop-color="#8e6533"/></linearGradient></defs>
        ${rect(0, 0, 1600, 900, 'url(#oh-w)')}
        ${[...Array(9)].map((_, i) => `<path d="M${i * 200 - 40} 0 Q${i * 200 + 60} 300 ${i * 200 - 20} 620 L${i * 200 + 60} 620 Q${i * 200 + 140} 300 ${i * 200 + 60} 0z" fill="${i % 2 ? '#a3542a' : '#7a3d18'}" opacity=".55"/>`).join('')}
        <path d="M0 0 Q800 160 1600 0" stroke="#5a2a0e" stroke-width="22" fill="none"/>
        <rect x="380" y="0" width="20" height="640" fill="#4a2b12"/><rect x="1200" y="0" width="20" height="640" fill="#4a2b12"/>
        ${rect(0, 600, 1600, 300, 'url(#oh-f)')}
        <ellipse cx="800" cy="790" rx="560" ry="90" fill="#7d1f1f"/><ellipse cx="800" cy="790" rx="500" ry="70" fill="none" stroke="#e6b24a" stroke-width="8" stroke-dasharray="26 14"/>
        <ellipse cx="800" cy="790" rx="380" ry="46" fill="none" stroke="#1f4a7d" stroke-width="10"/>
        ${glow(800, 120, 320, '#ffcf6b', 'oh-g')}
        <path d="M800 40 v40" stroke="#3a2412" stroke-width="5"/><path d="M770 80 h60 l-12 34 h-36z" fill="#b8892f"/>
        <path class="flame" d="M800 50 c12 14 10 26 0 30 c-10 -4 -12 -16 0 -30z" fill="#ffd35a" transform="translate(0 64)"/>`
    },
    {
      id: 'lishka', name: 'לשכת אבן עתיקה', icon: '🏛️', door: 'stone',
      story: 'נכנסתם ללשכה עתיקה עשויה אבנים גדולות. הדלת הכבדה נטרקה מאחוריכם, ועליה מנעול עם קוד! החידות מסתתרות בחפצים שבלשכה. פתרו אותן ואספו את הספרות.',
      slots: [[260, 650], [480, 770], [1120, 770], [1340, 650], [300, 420], [1300, 420]], doorAt: [800, 560],
      bg: () => `<defs><linearGradient id="li-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c6a55"/><stop offset="1" stop-color="#4b3f33"/></linearGradient></defs>
        ${rect(0, 0, 1600, 900, '#5e5144')}
        ${stones(0, 0, 1600, 640, 160, 80, '#a8957c', '#8f7c65', 11)}
        ${rect(0, 620, 1600, 280, 'url(#li-f)')}
        ${[...Array(8)].map((_, i) => `<path d="M${i * 220 - 60} 900 L${i * 220 + 40} 640" stroke="#3b3128" stroke-width="3" opacity=".5"/>`).join('')}
        <rect x="140" y="80" width="70" height="560" fill="#c8b597"/><rect x="120" y="60" width="110" height="40" fill="#b3a084"/><rect x="120" y="620" width="110" height="30" fill="#b3a084"/>
        <rect x="1390" y="80" width="70" height="560" fill="#c8b597"/><rect x="1370" y="60" width="110" height="40" fill="#b3a084"/><rect x="1370" y="620" width="110" height="30" fill="#b3a084"/>
        ${torch(560, 300, 'li-t1')}${torch(1040, 300, 'li-t2')}`
    },
    {
      id: 'sifriya', name: 'ספרייה עתיקה', icon: '📚', door: 'wood',
      story: 'הגעתם לספרייה עתיקה ושקטה, מלאה ספרים מכל הדורות. הספרן השאיר לכם משימה: הדלת נפתחת רק למי שיפתור את כל החידות שבין המדפים.',
      slots: [[270, 690], [500, 790], [1100, 790], [1330, 690], [330, 330], [1270, 330]], doorAt: [800, 560],
      bg: () => {
        const r = rnd(21); const cols = ['#7d1f1f', '#1f4a7d', '#2f6b3a', '#6b4a2a', '#8a6a1f', '#4a2b5a'];
        const shelf = (x0) => { let s = rect(x0, 40, 520, 590, '#4a2b12'); for (let y = 70; y < 600; y += 130) { let x = x0 + 18; while (x < x0 + 500) { const w = 22 + r() * 22, h = 80 + r() * 30; s += `<rect x="${x}" y="${y + 110 - h}" width="${w}" height="${h}" rx="3" fill="${cols[Math.floor(r() * cols.length)]}"/><rect x="${x + 4}" y="${y + 120 - h}" width="${w - 8}" height="5" fill="#e6cc85" opacity=".7"/>`; x += w + 3; } s += rect(x0, y + 110, 520, 16, '#2b170a'); } return s; };
        return `${rect(0, 0, 1600, 900, '#3d2615')}${shelf(20)}${shelf(1060)}
        <rect x="560" y="40" width="480" height="590" fill="#5a3a20"/>
        <path d="M680 120 Q800 40 920 120 V330 H680z" fill="#1c2b4a"/>${stars(20, 9, 1600, 900).replace(/cx="([\d.]+)" cy="([\d.]+)"/g, (m, a, b) => `cx="${690 + a % 220}" cy="${130 + b % 190}"`)}<circle cx="860" cy="170" r="26" fill="#fff3c4"/>
        <path d="M680 120 Q800 40 920 120 V330 H680z M800 70 V330 M680 220 H920" stroke="#3a2412" stroke-width="10" fill="none"/>
        ${rect(0, 630, 1600, 270, '#6b4423')}${planks(0, 630, 1600, 270, 54, '#6b4423', '#5e3b1e', 4)}
        ${glow(800, 560, 420, '#ffc46b', 'si-g')}`;
      }
    },
    {
      id: 'meara', name: 'מערה נסתרת', icon: '🕯️', door: 'rock',
      story: 'מצאתם פתח למערה נסתרת. רק נכנסתם, ואבן ענקית התגלגלה וחסמה את היציאה! על האבן חרוט מנעול עם קוד. בכל פינה במערה מחכה חידה.',
      slots: [[270, 680], [500, 790], [1100, 790], [1330, 680], [330, 420], [1280, 400]], doorAt: [800, 560],
      bg: () => `${rect(0, 0, 1600, 900, '#1d1612')}
        <path d="M0 0 H1600 V120 Q1500 200 1400 130 Q1300 230 1180 140 Q1060 220 960 120 Q860 210 760 130 Q640 230 520 140 Q400 210 300 130 Q180 220 0 140z" fill="#3a2f27"/>
        ${[...Array(14)].map((_, i) => { const x = 60 + i * 115, h = 50 + (i * 37) % 90; return `<path d="M${x - 22} 120 L${x} ${120 + h} L${x + 22} 120z" fill="#4a3d33"/>`; }).join('')}
        <path d="M0 140 Q120 400 60 640 L0 640z" fill="#2b221c"/><path d="M1600 140 Q1480 400 1540 640 L1600 640z" fill="#2b221c"/>
        <path d="M0 620 Q400 560 800 600 Q1200 560 1600 620 V900 H0z" fill="#4b3f33"/>
        ${[...Array(6)].map((_, i) => `<ellipse cx="${150 + i * 260}" cy="${720 + (i % 2) * 60}" rx="${60 + i * 7}" ry="22" fill="#3b3128"/>`).join('')}
        ${torch(480, 330, 'me-t1')}${torch(1120, 330, 'me-t2')}`
    },
    {
      id: 'teiva', name: 'בתוך התיבה', icon: '🚢', door: 'wood',
      story: 'אתם בתוך תיבה גדולה מעץ, והגשם בחוץ לא מפסיק. הדלת לקומה הבאה נעולה במנעול עם קוד. חפשו בין הארגזים והסלים, ופתרו את כל החידות.',
      slots: [[260, 680], [490, 790], [1110, 790], [1340, 680], [330, 420], [1270, 420]], doorAt: [800, 560],
      bg: () => `${rect(0, 0, 1600, 900, '#5e3b1e')}${planks(0, 0, 1600, 640, 64, '#7a4a22', '#6b4423', 8)}
        ${[180, 560, 1040, 1420].map(x => rect(x - 18, 0, 36, 640, '#3d2615')).join('')}
        <rect x="0" y="60" width="1600" height="40" fill="#3d2615"/>
        <rect x="640" y="140" width="320" height="150" rx="10" fill="#22324a"/>
        ${[...Array(24)].map((_, i) => `<line x1="${660 + (i * 53) % 290}" y1="${150 + (i * 37) % 120}" x2="${650 + (i * 53) % 290}" y2="${172 + (i * 37) % 120}" stroke="#9ec3ff" stroke-width="3" opacity=".7"/>`).join('')}
        <rect x="640" y="140" width="320" height="150" rx="10" fill="none" stroke="#3d2615" stroke-width="16"/><line x1="800" y1="140" x2="800" y2="290" stroke="#3d2615" stroke-width="10"/>
        ${rect(0, 630, 1600, 270, '#4a2b12')}${planks(0, 630, 1600, 270, 45, '#5a3414', '#4a2b12', 2)}
        ${[...Array(30)].map((_, i) => `<path d="M${(i * 97) % 1600} ${880 - (i * 13) % 40} q12 -30 26 0" stroke="#d9b54a" stroke-width="4" fill="none"/>`).join('')}
        ${glow(800, 420, 380, '#ffcf80', 'te-g')}`
    },
    {
      id: 'beitmidrash', name: 'בית מדרש ישן', icon: '🕍', door: 'wood',
      story: 'נכנסתם לבית מדרש ישן, אחרי שכל הלומדים כבר הלכו. השמש סגר בטעות את הדלת! הוא השאיר פתקים בין הספרים והסטנדרים. מי שיפתור את כולם, ימצא את קוד הדלת.',
      slots: [[260, 690], [500, 790], [1100, 790], [1340, 690], [320, 380], [1280, 380]], doorAt: [800, 560],
      bg: () => `${rect(0, 0, 1600, 900, '#efe2c4')}
        ${rect(0, 0, 1600, 70, '#c9b48a')}${rect(0, 560, 1600, 80, '#a8865a')}
        ${[200, 1400].map(x => `<path d="M${x - 90} 360 V200 Q${x} 110 ${x + 90} 200 V360z" fill="#9ec3e6"/><path d="M${x - 90} 360 V200 Q${x} 110 ${x + 90} 200 V360z M${x} 140 V360 M${x - 90} 260 H${x + 90}" stroke="#6b4423" stroke-width="10" fill="none"/>`).join('')}
        <rect x="430" y="110" width="200" height="440" fill="#5a3414"/>${[150, 250, 350, 450].map(y => rect(440, y, 180, 12, '#3d2615')).join('')}
        ${[...Array(28)].map((_, i) => rect(446 + (i % 7) * 25, 104 + Math.floor(i / 7) * 100, 20, 46, ['#7d1f1f', '#1f4a7d', '#2f2f2f', '#6b4a2a'][i % 4])).join('')}
        <rect x="970" y="110" width="200" height="440" fill="#5a3414"/>${[150, 250, 350, 450].map(y => rect(980, y, 180, 12, '#3d2615')).join('')}
        ${[...Array(28)].map((_, i) => rect(986 + (i % 7) * 25, 104 + Math.floor(i / 7) * 100, 20, 46, ['#1f4a7d', '#2f2f2f', '#7d1f1f', '#6b4a2a'][i % 4])).join('')}
        ${rect(0, 630, 1600, 270, '#8a6a46')}${planks(0, 630, 1600, 270, 54, '#8a6a46', '#7d5f3d', 6)}
        <circle cx="800" cy="40" r="10" fill="#6b4423"/><path d="M800 40 V90" stroke="#6b4423" stroke-width="5"/>
        ${glow(800, 110, 300, '#ffe08a', 'bm-g')}<path d="M740 90 h120 l-20 30 h-80z" fill="#b8892f"/>`
    }
  ];

  // ---------- החפצים ----------
  const O = {
    teiva: () => `<rect x="-85" y="-40" width="170" height="100" rx="10" fill="#7a4a22" stroke="#3d2615" stroke-width="6"/>
      <path d="M-85 -40 Q0 -100 85 -40z" fill="#8f5a2a" stroke="#3d2615" stroke-width="6"/>
      <rect x="-85" y="-10" width="170" height="14" fill="#c9a24a"/><rect x="-16" y="-14" width="32" height="40" rx="5" fill="#e6cc85" stroke="#6b5420" stroke-width="4"/><circle cx="0" cy="4" r="5" fill="#3d2615"/>`,
    megila: () => `<rect x="-70" y="-50" width="140" height="100" fill="#f3e3bd" stroke="#a88b55" stroke-width="4"/>
      ${[-26, -8, 10, 28].map(y => `<line x1="-50" y1="${y}" x2="50" y2="${y}" stroke="#7d6a4a" stroke-width="4" stroke-dasharray="10 6"/>`).join('')}
      <rect x="-90" y="-62" width="24" height="124" rx="10" fill="#7a4a22"/><rect x="66" y="-62" width="24" height="124" rx="10" fill="#7a4a22"/>
      <circle cx="-78" cy="-70" r="9" fill="#c9a24a"/><circle cx="78" cy="-70" r="9" fill="#c9a24a"/><circle cx="-78" cy="70" r="9" fill="#c9a24a"/><circle cx="78" cy="70" r="9" fill="#c9a24a"/>`,
    kad: () => `<path d="M-30 -70 h60 v14 q40 20 40 70 q0 60 -70 66 q-70 -6 -70 -66 q0 -50 40 -70z" fill="#b5652f" stroke="#6b3a18" stroke-width="6"/>
      <path d="M-55 0 Q0 18 55 0" stroke="#e6cc85" stroke-width="7" fill="none"/><path d="M-50 30 Q0 46 50 30" stroke="#6b3a18" stroke-width="5" fill="none"/>
      <path d="M40 -40 q36 6 30 40" stroke="#6b3a18" stroke-width="10" fill="none"/>`,
    sefer: () => `<rect x="-80" y="10" width="160" height="40" rx="5" fill="#1f4a7d" stroke="#132e4f" stroke-width="4"/>
      <rect x="-70" y="-30" width="150" height="40" rx="5" fill="#7d1f1f" stroke="#4f1313" stroke-width="4"/>
      <rect x="-86" y="-70" width="150" height="40" rx="5" fill="#2f6b3a" stroke="#1d4424" stroke-width="4"/>
      <rect x="-86" y="-58" width="150" height="6" fill="#e6cc85"/><rect x="-70" y="-18" width="150" height="6" fill="#e6cc85"/><rect x="-80" y="22" width="160" height="6" fill="#e6cc85"/>`,
    ner: () => `<ellipse cx="0" cy="40" rx="80" ry="22" fill="#6b4423"/><path d="M-70 30 Q-70 -10 0 -10 Q60 -10 80 20 L110 10 L96 34 Q60 50 0 50 Q-70 50 -70 30z" fill="#b8892f" stroke="#6b5420" stroke-width="5"/>
      <circle cx="-10" cy="10" r="10" fill="#3d2615"/>
      <path class="flame" d="M104 -40 c20 20 16 40 0 48 c-16 -8 -20 -28 0 -48z" fill="#ffb000"/><path class="flame" d="M104 -20 c8 10 6 20 0 24 c-6 -4 -8 -14 0 -24z" fill="#fff1a8"/>`,
    // לוחות הברית מרובעים, בלי קשת למעלה (כשיטת חב"ד)
    luach: () => `<rect x="-74" y="-80" width="70" height="150" fill="#a8a29a" stroke="#5e5952" stroke-width="5"/>
      <rect x="4" y="-80" width="70" height="150" fill="#b8b2aa" stroke="#5e5952" stroke-width="5"/>
      ${[-56, -32, -8, 16, 40].map(y => `<line x1="-62" y1="${y}" x2="-16" y2="${y}" stroke="#5e5952" stroke-width="5"/><line x1="16" y1="${y}" x2="62" y2="${y}" stroke="#5e5952" stroke-width="5"/>`).join('')}`,
    sal: () => `<path d="M-90 -20 H90 L70 70 H-70z" fill="#c99a5b" stroke="#7d5a2a" stroke-width="6"/>
      ${[-60, -30, 0, 30, 60].map(x => `<line x1="${x}" y1="-20" x2="${x * .8}" y2="70" stroke="#7d5a2a" stroke-width="5"/>`).join('')}
      <path d="M-80 10 H80 M-75 40 H75" stroke="#7d5a2a" stroke-width="5"/><path d="M-70 -20 Q0 -110 70 -20" stroke="#7d5a2a" stroke-width="10" fill="none"/>`,
    kufsa: () => `<rect x="-70" y="-50" width="140" height="110" rx="12" fill="#3d4a5a" stroke="#1d2530" stroke-width="6"/>
      <path d="M-30 -50 V-80 Q0 -110 30 -80 V-50" stroke="#c9a24a" stroke-width="12" fill="none"/>
      <rect x="-36" y="-14" width="72" height="44" rx="8" fill="#e6cc85" stroke="#6b5420" stroke-width="5"/>
      <text x="0" y="20" text-anchor="middle" font-size="30" font-family="Assistant" font-weight="800" fill="#3d2615">???</text>`,
    shaon: () => `<rect x="-60" y="-86" width="120" height="16" rx="5" fill="#6b4423"/><rect x="-60" y="70" width="120" height="16" rx="5" fill="#6b4423"/>
      <path d="M-46 -70 Q-46 -10 0 0 Q-46 10 -46 70 H46 Q46 10 0 0 Q46 -10 46 -70z" fill="#d7ecff" fill-opacity=".6" stroke="#8aa8c4" stroke-width="5"/>
      <path d="M-30 -40 Q0 -20 30 -40 Q20 -10 0 0 Q-20 -10 -30 -40z" fill="#e6b24a"/><path d="M-38 70 Q0 20 38 70z" fill="#e6b24a"/>`,
    mapa: () => `<path d="M-90 -50 L-30 -70 L30 -50 L90 -70 V60 L30 80 L-30 60 L-90 80z" fill="#f3e3bd" stroke="#a88b55" stroke-width="5"/>
      <path d="M-30 -70 V60 M30 -50 V80" stroke="#a88b55" stroke-width="4"/>
      <path d="M-70 40 Q-40 0 -10 20 T50 -10" stroke="#7d1f1f" stroke-width="6" fill="none" stroke-dasharray="12 8"/>
      <path d="M50 -24 l14 14 M64 -24 l-14 14" stroke="#7d1f1f" stroke-width="7"/>`,
    pach: () => `<path d="M-22 -80 h44 v24 q34 16 34 60 v70 q0 16 -16 16 h-80 q-16 0 -16 -16 v-70 q0 -44 34 -60z" fill="#9ec3c4" fill-opacity=".85" stroke="#4a7375" stroke-width="6"/>
      <rect x="-28" y="-92" width="56" height="18" rx="5" fill="#6b4423"/><path d="M-50 20 H50 V76 H-50z" fill="#e6cc85" opacity=".9"/>
      <circle cx="0" cy="48" r="16" fill="none" stroke="#6b5420" stroke-width="5"/>`
  };
  // קנים ישרים באלכסון, וכל הנרות בשורה אחת ובאותו גובה (כשיטת חב"ד, לפי ציור הרמב"ם)
  function lamps(xs, top, cup, extra) {
    const g = '#d4a640', d = '#8a6a1e';
    const arms = xs.filter(x => x).map(x => `<line x1="0" y1="${top + Math.abs(x) * .9}" x2="${x}" y2="${top}" stroke="${g}" stroke-width="7" stroke-linecap="round"/>`).join('');
    const cups = xs.map(x => `<path d="M${x - cup} ${top - 10} h${cup * 2} l-4 12 h-${cup * 2 - 8}z" fill="${g}" stroke="${d}" stroke-width="3"/>
      <path class="flame" d="M${x} ${top - 34} c9 9 7 18 0 22 c-7 -4 -9 -13 0 -22z" fill="#ffb000"/>`).join('');
    return arms + cups + (extra || '');
  }
  O.chanukia = () => `<path d="M-42 78 L42 78 L26 60 L-26 60z" fill="#d4a640" stroke="#8a6a1e" stroke-width="4"/>
      <rect x="-6" y="-60" width="12" height="122" fill="#d4a640" stroke="#8a6a1e" stroke-width="3"/>
      ${lamps([-84, -60, -36, -12, 12, 36, 60, 84], -12, 9, `<path d="M-10 -70 h20 l-4 12 h-12z" fill="#d4a640" stroke="#8a6a1e" stroke-width="3"/><path class="flame" d="M0 -94 c9 9 7 18 0 22 c-7 -4 -9 -13 0 -22z" fill="#ffb000"/>`)}`;
  O.menora = () => `<path d="M-46 78 L46 78 L30 56 L-30 56z" fill="#d4a640" stroke="#8a6a1e" stroke-width="4"/>
      <rect x="-7" y="-58" width="14" height="118" fill="#d4a640" stroke="#8a6a1e" stroke-width="3"/>
      ${[-34, -6, 22].map(y => `<circle cx="0" cy="${y}" r="9" fill="#e6c25a" stroke="#8a6a1e" stroke-width="3"/>`).join('')}
      ${lamps([-81, -54, -27, 0, 27, 54, 81], -56, 9)}`;
  // ---------- עוד 30 חפצים (14.12), כדי שלא יהיו בכל חדר אותם חפצים ----------
  const SV = '#d9d9e0', SVD = '#7a7a85', GD = '#d4a640', GDD = '#8a6a1e', WD = '#8a5a2a', WDD = '#4f2e10';
  Object.assign(O, {
    shofar: () => `<path d="M-92 52 Q-60 74 -6 62 Q52 48 70 -8 Q78 -38 62 -72 L96 -66 Q110 -24 94 18 Q66 82 -6 80 Q-70 80 -96 60z" fill="#e2c597" stroke="#7d5a2a" stroke-width="5"/>
      ${[[-40, 66, -48, 80], [10, 58, 6, 78], [52, 28, 64, 46], [74, -22, 92, -14]].map(a => `<path d="M${a[0]} ${a[1]} L${a[2]} ${a[3]}" stroke="#b08a52" stroke-width="4"/>`).join('')}
      <ellipse cx="79" cy="-69" rx="18" ry="7" transform="rotate(12 79 -69)" fill="#4a3014"/><ellipse cx="-94" cy="56" rx="5" ry="5" fill="#4a3014"/>`,
    gavia: () => `<ellipse cx="0" cy="68" rx="44" ry="12" fill="${SV}" stroke="${SVD}" stroke-width="4"/>
      <path d="M-8 64 L-5 10 H5 L8 64z" fill="${SV}" stroke="${SVD}" stroke-width="4"/><circle cx="0" cy="30" r="9" fill="${SV}" stroke="${SVD}" stroke-width="3"/>
      <path d="M-54 -74 H54 Q54 4 0 12 Q-54 4 -54 -74z" fill="${SV}" stroke="${SVD}" stroke-width="5"/>
      <ellipse cx="0" cy="-74" rx="54" ry="11" fill="#7d1f3a" stroke="${SVD}" stroke-width="5"/>
      <path d="M-40 -42 H40 M-34 -24 H34" stroke="#a5a5b0" stroke-width="4"/><path d="M-36 -62 Q-40 -30 -20 -6" stroke="#fff" stroke-width="5" fill="none" opacity=".6"/>`,
    pamotim: () => [-44, 44].map(x => `<ellipse cx="${x}" cy="70" rx="30" ry="9" fill="${SV}" stroke="${SVD}" stroke-width="4"/>
      <path d="M${x - 9} 68 L${x - 5} -8 H${x + 5} L${x + 9} 68z" fill="${SV}" stroke="${SVD}" stroke-width="3"/><circle cx="${x}" cy="30" r="9" fill="${SV}" stroke="${SVD}" stroke-width="3"/>
      <ellipse cx="${x}" cy="-10" rx="20" ry="7" fill="${SV}" stroke="${SVD}" stroke-width="3"/>
      <rect x="${x - 8}" y="-62" width="16" height="50" rx="3" fill="#fffbe8" stroke="#c9b48a" stroke-width="2"/>
      <path class="flame" d="M${x} -94 c10 10 8 20 0 26 c-8 -6 -10 -16 0 -26z" fill="#ffb000"/><path class="flame" d="M${x} -80 c4 5 3 9 0 11 c-3 -2 -4 -6 0 -11z" fill="#fff1a8"/>`).join(''),
    besamim: () => `<path d="M-24 52 L-34 74 H34 L24 52z" fill="${SV}" stroke="${SVD}" stroke-width="4"/><rect x="-8" y="36" width="16" height="18" fill="${SV}" stroke="${SVD}" stroke-width="3"/>
      <rect x="-34" y="-24" width="68" height="62" fill="${SV}" stroke="${SVD}" stroke-width="4"/>
      ${[-8, 8, 24].map(y => [-20, -4, 12].map(x => `<rect x="${x}" y="${y - 8}" width="8" height="10" rx="2" fill="#5a5a66"/>`).join('')).join('')}
      <path d="M-42 -24 L0 -74 L42 -24z" fill="#c0c0c8" stroke="${SVD}" stroke-width="4"/><line x1="0" y1="-74" x2="0" y2="-100" stroke="${SVD}" stroke-width="4"/>
      <path d="M0 -100 l22 7 l-22 7z" fill="${GD}" stroke="${GDD}" stroke-width="2"/><circle cx="0" cy="-74" r="5" fill="${GD}"/>`,
    havdala: () => `<ellipse cx="0" cy="70" rx="46" ry="11" fill="${SV}" stroke="${SVD}" stroke-width="4"/><rect x="-26" y="52" width="52" height="18" rx="4" fill="${SV}" stroke="${SVD}" stroke-width="3"/>
      <rect x="-20" y="-56" width="40" height="110" rx="6" fill="#fbf6ea" stroke="#c9b48a" stroke-width="3"/>
      ${[0, 1, 2, 3, 4].map(i => `<path d="M-20 ${-44 + i * 22} L20 ${-60 + i * 22} V${-48 + i * 22} L-20 ${-32 + i * 22}z" fill="#3b6fb0"/>`).join('')}
      <path class="flame" d="M0 -110 c22 20 20 40 0 54 c-20 -14 -22 -34 0 -54z" fill="#ff9a00"/><path class="flame" d="M-9 -96 c8 8 7 16 0 22 c-7 -6 -8 -14 0 -22z M9 -96 c8 8 7 16 0 22 c-7 -6 -8 -14 0 -22z" fill="#fff1a8"/>`,
    netla: () => `<path d="M-48 -62 H48 L40 72 H-40z" fill="#c0c0c8" stroke="#6a6a75" stroke-width="5"/>
      ${[-1, 1].map(s => `<path d="M${s * 46} -44 q${s * 40} 0 ${s * 40} 30 q0 28 ${-s * 34} 28" stroke="#6a6a75" stroke-width="10" fill="none" stroke-linecap="round"/>`).join('')}
      <ellipse cx="0" cy="-62" rx="48" ry="10" fill="#9ec3e6" stroke="#6a6a75" stroke-width="5"/>
      <path d="M-42 0 H42 M-40 34 H40" stroke="#8a8a95" stroke-width="5"/><path d="M-30 -48 L-26 60" stroke="#fff" stroke-width="5" opacity=".5"/>`,
    tzedaka: () => `<rect x="-54" y="-56" width="108" height="128" rx="8" fill="#2f6b3a" stroke="#1d4424" stroke-width="5"/>
      <rect x="-54" y="-56" width="108" height="16" rx="6" fill="#3d8049" stroke="#1d4424" stroke-width="4"/><rect x="-26" y="-52" width="52" height="8" rx="3" fill="#121212"/>
      <rect x="-40" y="-14" width="80" height="44" rx="6" fill="#e6cc85" stroke="#6b5420" stroke-width="4"/>
      <text x="0" y="19" text-anchor="middle" font-size="30" font-family="Assistant, Arial" font-weight="800" fill="#2f4a1f">צדקה</text>
      <circle cx="0" cy="-70" r="13" fill="#e6c25a" stroke="${GDD}" stroke-width="3"/><path d="M-6 -70 h12" stroke="${GDD}" stroke-width="3"/>`,
    sevivon: () => `<rect x="-9" y="-100" width="18" height="34" rx="5" fill="#8a5a2a" stroke="${WDD}" stroke-width="3"/>
      <path d="M-46 -68 H46 V20 L0 74 L-46 20z" fill="#3b6fb0" stroke="#1f3d66" stroke-width="5"/>
      <path d="M46 -68 L62 -78 V12 L46 20z" fill="#2c5590" stroke="#1f3d66" stroke-width="4"/><path d="M-46 -68 L-30 -80 H62 L46 -68z" fill="#5b8fd0" stroke="#1f3d66" stroke-width="4"/>
      <text x="0" y="0" text-anchor="middle" font-size="64" font-family="Frank Ruhl Libre, serif" font-weight="900" fill="#ffd86b">נ</text>`,
    raashan: () => `<g transform="translate(-40 0)"><rect x="-7" y="-10" width="14" height="88" rx="6" fill="#7a4a22" stroke="${WDD}" stroke-width="3"/>
      ${[...Array(8)].map((_, i) => `<rect x="-4" y="-38" width="8" height="10" fill="#e6cc85" stroke="#6b5420" stroke-width="2" transform="rotate(${i * 45} 0 -14)"/>`).join('')}<circle cx="0" cy="-14" r="18" fill="#e6cc85" stroke="#6b5420" stroke-width="4"/>
      <rect x="-12" y="-76" width="112" height="40" rx="8" fill="#c0392b" stroke="#7d1f1f" stroke-width="5"/>
      ${[18, 48, 78].map(x => `<path d="M${x} -66 l4 8 l9 1 l-7 6 l2 9 l-8 -5 l-8 5 l2 -9 l-7 -6 l9 -1z" fill="#ffd86b"/>`).join('')}</g>`,
    etrog: () => `<path d="M-76 -2 h-14 v10 h14z" fill="#5a7a2a"/><path d="M-70 8 Q-70 -50 2 -52 Q72 -50 84 -2 Q84 52 2 58 Q-70 58 -70 8z" fill="#f2cf2a" stroke="#a88b12" stroke-width="5"/>
      ${[[-30, -20], [10, -34], [40, -8], [-10, 20], [30, 30], [-44, 30], [60, 20]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#c9a612"/>`).join('')}
      <path d="M84 -6 l20 -8 l-6 14z" fill="#6b4a2a"/><path d="M-40 -30 Q-10 -44 20 -40" stroke="#fff6b0" stroke-width="7" fill="none" opacity=".7"/>`,
    rimon: () => `<circle cx="0" cy="12" r="64" fill="#b3202a" stroke="#6e1218" stroke-width="5"/>
      <path d="M-22 -48 L-30 -76 L-12 -60 L0 -84 L12 -60 L30 -76 L22 -48z" fill="#8e1a22" stroke="#6e1218" stroke-width="4"/>
      <ellipse cx="-26" cy="-8" rx="13" ry="22" fill="#fff" opacity=".22"/><path d="M20 40 Q36 30 40 10" stroke="#6e1218" stroke-width="4" fill="none" opacity=".6"/>`,
    dvash: () => `<rect x="-52" y="-46" width="104" height="118" rx="20" fill="#f0a91e" stroke="#a8670e" stroke-width="5"/>
      <rect x="-58" y="-70" width="116" height="28" rx="6" fill="#c0392b" stroke="#7d1f1f" stroke-width="4"/>${[-40, -16, 8, 32].map(x => `<rect x="${x}" y="-70" width="12" height="28" fill="#f3efe4" opacity=".55"/>`).join('')}
      <rect x="-36" y="-4" width="72" height="40" rx="8" fill="#fff3c4" stroke="#a8670e" stroke-width="3"/>
      <text x="0" y="26" text-anchor="middle" font-size="28" font-family="Assistant, Arial" font-weight="800" fill="#8a4a0a">דבש</text>
      <path d="M-36 -30 Q-40 20 -30 58" stroke="#ffd98a" stroke-width="7" fill="none" opacity=".8"/>`,
    kaara: () => `<ellipse cx="0" cy="34" rx="100" ry="44" fill="${SV}" stroke="${SVD}" stroke-width="5"/>
      <ellipse cx="0" cy="30" rx="80" ry="32" fill="#eef0f4" stroke="#a5a5b0" stroke-width="3"/>
      ${[[-48, 14, '#6aa84f'], [0, 6, '#f3efe4'], [48, 14, '#e8e0c8'], [-48, 46, '#7a4a22'], [0, 54, '#6aa84f'], [48, 46, '#c9a06a']].map(p => `<ellipse cx="${p[0]}" cy="${p[1]}" rx="20" ry="10" fill="${p[2]}" stroke="#8a8a95" stroke-width="2"/>`).join('')}
      <ellipse cx="0" cy="4" rx="9" ry="12" fill="#fffdf6" stroke="#b5ae9a" stroke-width="2"/>`,
    kinor: () => `<path d="M-60 52 Q-96 -30 -70 -84 M60 52 Q96 -30 70 -84" stroke="#8a5a2a" stroke-width="13" fill="none" stroke-linecap="round"/>
      <line x1="-84" y1="-66" x2="84" y2="-66" stroke="#6b4423" stroke-width="11" stroke-linecap="round"/>
      ${[-42, -21, 0, 21, 42].map(x => `<line x1="${x}" y1="-66" x2="${x * .8}" y2="46" stroke="#e6cc85" stroke-width="3"/>`).join('')}
      <path d="M-66 40 Q0 26 66 40 L58 74 Q0 86 -58 74z" fill="#7a4a22" stroke="#3d2615" stroke-width="5"/><circle cx="0" cy="58" r="8" fill="#3d2615"/>`,
    chatzotzra: () => [-20, 22].map(y => `<g transform="translate(0 ${y}) rotate(-12)">
      <rect x="-92" y="-6" width="150" height="12" rx="4" fill="${SV}" stroke="${SVD}" stroke-width="3"/>
      <path d="M56 -6 L104 -28 V28 L56 6z" fill="${SV}" stroke="${SVD}" stroke-width="3"/><ellipse cx="104" cy="0" rx="6" ry="28" fill="#a5a5b0"/>
      <rect x="-100" y="-9" width="12" height="18" rx="3" fill="#c0c0c8" stroke="${SVD}" stroke-width="2"/>${[-50, 0].map(x => `<rect x="${x}" y="-8" width="8" height="16" fill="#a5a5b0"/>`).join('')}</g>`).join(''),
    kanan: () => `<path d="M-30 -60 L-38 -10 Q-62 30 -46 70 H46 Q62 30 38 -10 L30 -60z" fill="#c97a3a" stroke="#7a4012" stroke-width="5"/>
      <path d="M-30 -60 L-64 -82 L-30 -40z" fill="#c97a3a" stroke="#7a4012" stroke-width="5"/>
      <path d="M32 -48 Q84 -40 52 34" stroke="#7a4012" stroke-width="11" fill="none" stroke-linecap="round"/>
      <ellipse cx="0" cy="-60" rx="32" ry="8" fill="#a85f25" stroke="#7a4012" stroke-width="4"/><path d="M-50 22 Q0 32 50 22" stroke="#e6cc85" stroke-width="7" fill="none"/>
      <path d="M-26 -30 Q-40 20 -30 60" stroke="#f0b27a" stroke-width="6" fill="none" opacity=".6"/>`,
    chavit: () => `<path d="M-58 -70 Q-78 0 -58 70 H58 Q78 0 58 -70z" fill="#9a6230" stroke="${WDD}" stroke-width="5"/>
      ${[-34, -12, 12, 34].map(x => `<path d="M${x} -70 Q${x * 1.28} 0 ${x} 70" stroke="${WDD}" stroke-width="3" fill="none"/>`).join('')}
      <path d="M-66 -40 Q0 -32 66 -40 M-66 40 Q0 48 66 40" stroke="#4a4a4a" stroke-width="9" fill="none"/>
      <ellipse cx="0" cy="-70" rx="58" ry="11" fill="#b07a40" stroke="${WDD}" stroke-width="4"/><circle cx="20" cy="10" r="7" fill="${WDD}"/>`,
    paamon: () => `<rect x="-9" y="-100" width="18" height="46" rx="7" fill="#7a4a22" stroke="${WDD}" stroke-width="3"/><circle cx="0" cy="-102" r="13" fill="#7a4a22" stroke="${WDD}" stroke-width="3"/>
      <path d="M-62 48 Q-58 -52 0 -58 Q58 -52 62 48z" fill="#e0b23c" stroke="${GDD}" stroke-width="5"/>
      <rect x="-76" y="42" width="152" height="18" rx="9" fill="#c9962a" stroke="${GDD}" stroke-width="4"/><circle cx="0" cy="68" r="12" fill="${GDD}"/>
      <path d="M-36 30 Q-40 -20 -16 -42" stroke="#fff2b0" stroke-width="7" fill="none" opacity=".7"/>`,
    moznayim: () => `<path d="M-44 78 H44 L32 62 H-32z" fill="#c9962a" stroke="${GDD}" stroke-width="4"/><rect x="-6" y="-72" width="12" height="138" fill="#c9962a" stroke="${GDD}" stroke-width="3"/>
      <rect x="-86" y="-78" width="172" height="10" rx="5" fill="${GD}" stroke="${GDD}" stroke-width="3"/><circle cx="0" cy="-80" r="11" fill="#e6c25a" stroke="${GDD}" stroke-width="3"/>
      ${[-78, 78].map(x => `<path d="M${x} -70 L${x - 28} 2 M${x} -70 L${x + 28} 2" stroke="${GDD}" stroke-width="3"/><path d="M${x - 34} 2 H${x + 34} Q${x + 30} 22 ${x} 24 Q${x - 30} 22 ${x - 34} 2z" fill="#e6c25a" stroke="${GDD}" stroke-width="4"/>`).join('')}`,
    matzpen: () => `<circle cx="0" cy="-90" r="11" fill="none" stroke="#6b5420" stroke-width="5"/><circle cx="0" cy="0" r="76" fill="#c9962a" stroke="#6b5420" stroke-width="6"/>
      <circle cx="0" cy="0" r="60" fill="#f3efe4" stroke="#6b5420" stroke-width="3"/>
      ${[...Array(16)].map((_, i) => `<line x1="0" y1="-60" x2="0" y2="${i % 4 ? -52 : -46}" stroke="#6b5420" stroke-width="${i % 4 ? 2 : 4}" transform="rotate(${i * 22.5})"/>`).join('')}
      <path d="M0 -50 L12 0 L-12 0z" fill="#c0392b"/><path d="M0 50 L12 0 L-12 0z" fill="#34495e"/><circle r="7" fill="#6b5420"/>`,
    zchuchit: () => `<line x1="28" y1="30" x2="84" y2="76" stroke="#5a3414" stroke-width="22" stroke-linecap="round"/><line x1="30" y1="32" x2="44" y2="44" stroke="#2c3e50" stroke-width="24"/>
      <circle cx="-16" cy="-16" r="64" fill="#cfe8ff" fill-opacity=".55" stroke="#2c3e50" stroke-width="13"/>
      <path d="M-54 -34 Q-44 -60 -16 -66" stroke="#fff" stroke-width="8" fill="none" opacity=".85"/>`,
    kolmus: () => `<path d="M-6 -4 Q26 -60 84 -104 Q66 -40 12 -2z" fill="#f7f3ea" stroke="#a5a5b0" stroke-width="3"/>
      ${[0, 1, 2, 3, 4].map(i => `<path d="M${18 + i * 12} ${-26 - i * 16} l${10 - i} ${8 - i}" stroke="#c4c4cc" stroke-width="2"/>`).join('')}<line x1="0" y1="-2" x2="80" y2="-100" stroke="#a5a5b0" stroke-width="3"/>
      <path d="M-56 26 Q-66 74 -44 76 H44 Q66 74 56 26 Q44 4 0 4 Q-44 4 -56 26z" fill="#1d2530" stroke="#0d1218" stroke-width="5"/>
      <rect x="-22" y="-12" width="44" height="20" rx="5" fill="#2c3e50" stroke="#0d1218" stroke-width="3"/><path d="M-36 30 Q-44 56 -32 66" stroke="#5a7a9a" stroke-width="6" fill="none" opacity=".7"/>`,
    globus: () => `<path d="M-44 78 H44 L32 64 H-32z" fill="#6b4423" stroke="#3d2615" stroke-width="3"/><rect x="-6" y="40" width="12" height="26" fill="#6b4423"/>
      <circle cx="0" cy="-12" r="60" fill="#3b7dc4" stroke="#1f4a7d" stroke-width="5"/>
      <path d="M-40 -50 q20 -10 30 6 q-6 16 -22 12 q-14 6 -8 -18z M10 -40 q30 -4 34 20 q-10 22 -30 14 q-10 -16 -4 -34z M-34 10 q18 0 24 18 q-10 16 -24 8z" fill="#6aa84f"/>
      <path d="M-58 -58 A82 82 0 0 0 48 58" stroke="#c9962a" stroke-width="8" fill="none"/>`,
    panas: () => `<circle cx="0" cy="-96" r="11" fill="none" stroke="#2f2f2f" stroke-width="5"/><path d="M-48 -52 H48 L0 -86z" fill="#2f2f2f"/>
      <path d="M-38 -52 L-32 54 H32 L38 -52z" fill="#ffe9a8" fill-opacity=".75" stroke="#2f2f2f" stroke-width="6"/>
      <line x1="0" y1="-52" x2="0" y2="54" stroke="#2f2f2f" stroke-width="4"/><rect x="-44" y="54" width="88" height="20" rx="4" fill="#2f2f2f"/>
      <path class="flame" d="M-16 -20 c16 16 13 32 0 42 c-13 -10 -16 -26 0 -42z" fill="#ffb000"/>`,
    ilkut: () => `<rect x="-62" y="-56" width="124" height="130" rx="22" fill="#2a6bb0" stroke="#173f6b" stroke-width="5"/>
      <path d="M-26 -56 Q0 -90 26 -56" stroke="#173f6b" stroke-width="9" fill="none"/>
      <path d="M-62 -34 Q-62 -56 -40 -56 H40 Q62 -56 62 -34 V8 Q0 24 -62 8z" fill="#3b82cc" stroke="#173f6b" stroke-width="5"/>
      <rect x="-13" y="0" width="26" height="22" rx="4" fill="#e6cc85" stroke="#6b5420" stroke-width="3"/>
      <rect x="-42" y="32" width="84" height="32" rx="8" fill="#3b82cc" stroke="#173f6b" stroke-width="4"/>`,
    kadur: () => `<circle cx="0" cy="12" r="66" fill="#e74c3c" stroke="#8e2a20" stroke-width="5"/>
      <path d="M-66 12 Q0 44 66 12" stroke="#fff" stroke-width="13" fill="none"/><path d="M-6 -54 Q30 12 -6 78" stroke="#f1c40f" stroke-width="13" fill="none"/>
      <ellipse cx="-28" cy="-20" rx="14" ry="10" fill="#fff" opacity=".35"/>`,
    atzits: () => `${[[-30, -40, -30], [30, -44, 30], [0, -70, 0], [-50, -10, -60], [50, -14, 60]].map(l => `<ellipse cx="${l[0]}" cy="${l[1]}" rx="16" ry="38" fill="#3f8f3a" stroke="#255a22" stroke-width="3" transform="rotate(${l[2]} ${l[0]} ${l[1]})"/>`).join('')}
      <path d="M0 -10 V-40 M0 -10 L-30 -30 M0 -10 L30 -34" stroke="#255a22" stroke-width="4"/>
      <path d="M-50 4 H50 L38 76 H-38z" fill="#c0643a" stroke="#7a3818" stroke-width="5"/><rect x="-58" y="-10" width="116" height="20" rx="4" fill="#d07a4a" stroke="#7a3818" stroke-width="4"/>`,
    sulam: () => `<line x1="-46" y1="76" x2="-30" y2="-104" stroke="#8a5a2a" stroke-width="12" stroke-linecap="round"/><line x1="46" y1="76" x2="30" y2="-104" stroke="#8a5a2a" stroke-width="12" stroke-linecap="round"/>
      ${[0, 1, 2, 3, 4, 5].map(i => { const t = (i + .5) / 6, y = 76 - t * 180, x = 46 - t * 16; return `<line x1="${-x}" y1="${y}" x2="${x}" y2="${y}" stroke="#a06a35" stroke-width="9" stroke-linecap="round"/>`; }).join('')}`,
    dli: () => `<path d="M-56 -30 Q0 -116 56 -30" stroke="#4a5560" stroke-width="6" fill="none"/>
      <path d="M-56 -30 L-44 70 H44 L56 -30z" fill="#8c9aa5" stroke="#4a5560" stroke-width="5"/>
      <ellipse cx="0" cy="-30" rx="56" ry="12" fill="#5d8fc4" stroke="#4a5560" stroke-width="5"/><path d="M-52 4 H52 M-46 46 H46" stroke="#4a5560" stroke-width="5"/>
      <path d="M-36 -10 L-30 60" stroke="#fff" stroke-width="5" opacity=".4"/>`,
    shida: () => `<rect x="-84" y="-72" width="168" height="142" rx="6" fill="${WD}" stroke="${WDD}" stroke-width="6"/><rect x="-92" y="-80" width="184" height="14" rx="4" fill="#a06a35" stroke="${WDD}" stroke-width="4"/>
      ${[-60, -16, 28].map(y => `<rect x="-72" y="${y}" width="144" height="38" rx="4" fill="#a06a35" stroke="${WDD}" stroke-width="4"/><circle cx="-30" cy="${y + 19}" r="6" fill="#e6cc85" stroke="#6b5420" stroke-width="2"/><circle cx="30" cy="${y + 19}" r="6" fill="#e6cc85" stroke="#6b5420" stroke-width="2"/>`).join('')}
      <rect x="-80" y="68" width="16" height="12" fill="${WDD}"/><rect x="64" y="68" width="16" height="12" fill="${WDD}"/>`
  });
  const KINDS = Object.keys(O);
  const KIND_NAMES = { teiva: 'תיבה', megila: 'מגילה', kad: 'כד', sefer: 'ספרים', ner: 'נר', luach: 'לוחות אבן', sal: 'סל', kufsa: 'קופסה נעולה', shaon: 'שעון חול', mapa: 'מפה', pach: 'פך', chanukia: 'חנוכייה', menora: 'מנורה',
    shofar: 'שופר', gavia: 'גביע', pamotim: 'פמוטים', besamim: 'קופסת בשמים', havdala: 'נר הבדלה', netla: 'נטלה', tzedaka: 'קופת צדקה', sevivon: 'סביבון', raashan: 'רעשן', etrog: 'אתרוג',
    rimon: 'רימון', dvash: 'צנצנת דבש', kaara: 'קערת פסח', kinor: 'כינור', chatzotzra: 'חצוצרות', kanan: 'קנקן', chavit: 'חבית', paamon: 'פעמון', moznayim: 'מאזניים', matzpen: 'מצפן',
    zchuchit: 'זכוכית מגדלת', kolmus: 'קסת ונוצה', globus: 'גלובוס', panas: 'פנס', ilkut: 'ילקוט', kadur: 'כדור', atzits: 'עציץ', sulam: 'סולם', dli: 'דלי', shida: 'שידה' };
  // קבוצות לרשימת החפצים בעורך
  const CATS = [
    ['חפצים עתיקים', ['teiva', 'kad', 'sal', 'kufsa', 'megila', 'mapa', 'luach', 'pach', 'kanan', 'chavit', 'dli', 'moznayim']],
    ['שבת וחגים', ['ner', 'chanukia', 'menora', 'shofar', 'gavia', 'pamotim', 'besamim', 'havdala', 'netla', 'tzedaka', 'sevivon', 'raashan', 'etrog', 'rimon', 'dvash', 'kaara']],
    ['כלי נגינה וצלצול', ['kinor', 'chatzotzra', 'paamon']],
    ['לימוד ומסע', ['sefer', 'kolmus', 'shaon', 'matzpen', 'zchuchit', 'globus', 'panas', 'ilkut']],
    ['בבית ובחצר', ['shida', 'atzits', 'sulam', 'kadur']]
  ];
  // אילו חפצים מתאימים לכל עולם: מהם נבחרים חפצים לחידות (כשהמורה לא בחר) ולקישוט במצב חיפוש
  const POOL = {
    ohel: ['kad', 'sal', 'teiva', 'ner', 'megila', 'mapa', 'kanan', 'dli', 'shofar', 'chatzotzra', 'kinor', 'panas', 'moznayim', 'rimon', 'dvash', 'chavit'],
    lishka: ['pach', 'luach', 'teiva', 'kad', 'ner', 'megila', 'kinor', 'chatzotzra', 'kanan', 'moznayim', 'shofar', 'chavit', 'paamon', 'menora', 'netla'],
    sifriya: ['sefer', 'megila', 'shaon', 'mapa', 'kufsa', 'ner', 'kolmus', 'zchuchit', 'globus', 'matzpen', 'panas', 'sulam', 'shida', 'atzits', 'ilkut'],
    meara: ['teiva', 'kad', 'kufsa', 'luach', 'ner', 'mapa', 'panas', 'matzpen', 'chavit', 'dli', 'sulam', 'shofar', 'zchuchit', 'kanan'],
    teiva: ['sal', 'teiva', 'kad', 'shaon', 'ner', 'kufsa', 'chavit', 'dli', 'sulam', 'panas', 'rimon', 'dvash', 'atzits', 'kanan', 'paamon'],
    beitmidrash: ['sefer', 'megila', 'ner', 'kufsa', 'shaon', 'pach', 'netla', 'tzedaka', 'gavia', 'pamotim', 'besamim', 'havdala', 'kolmus', 'shida', 'ilkut', 'paamon', 'shofar', 'zchuchit']
  };
  // חנוכייה מופיעה כקישוט גם בבית המדרש
  const PLACE = { chanukia: ['beitmidrash', 'lishka'] };
  // חפצים של חג מופיעים כקישוט רק כשהחדר מדבר על החג
  const SEASON = { chanukia: /חנוכ/, sevivon: /חנוכ/, raashan: /פורים|מגילת אסתר|המן|מרדכי/, kaara: /פסח|ליל הסדר|הגדה|מצה|מצות|יציאת מצרים/, etrog: /סוכות|סוכה|ארבעת המינים|לולב|אתרוג/, rimon: /ראש השנה/, dvash: /ראש השנה/, shofar: /ראש השנה|אלול|שופר/, havdala: /שבת|הבדלה/, besamim: /שבת|הבדלה/, pamotim: /שבת/, gavia: /שבת|קידוש/, menora: /חנוכ|מקדש|משכן|כהן|כהנים/ };
  const decoyOk = (kind, world, txt) => (POOL[world] || []).includes(kind) || (PLACE[kind] || []).includes(world) || !!(SEASON[kind] && txt && SEASON[kind].test(txt));
  // חפצים לחידות שהמורה לא בחר להן חפץ: לכל חידה חפץ אחר מהעולם, לפי נוסח השאלה (כך שבכל חדר חפצים אחרים, ובכל פעם אותו חפץ לאותה שאלה)
  function hash(t) { let h = 7; t = String(t || ''); for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h; }
  // all = גם חפצים של הקיר והתקרה (עד 3 בחדר). חדר שנשמר לפני שהיו כאלה נשאר בדיוק כמו שהיה
  function autoKinds(world, texts, all) {
    const pool = (POOL[world] || POOL.lishka).filter(k => all || !MOUNT[k]), used = [];
    return (texts || []).map(t => {
      let j = hash(t) % pool.length, n = 0;
      const full = used.filter(k => MOUNT[k]).length >= 3;
      while ((used.includes(pool[j]) || full && MOUNT[pool[j]]) && n++ < pool.length) j = (j + 1) % pool.length;
      used.push(pool[j]); return pool[j];
    });
  }
  const ORDER = { ohel: ['kad', 'sal', 'teiva', 'ner', 'megila', 'mapa'], lishka: ['pach', 'luach', 'teiva', 'kad', 'ner', 'megila'], sifriya: ['sefer', 'megila', 'shaon', 'mapa', 'kufsa', 'ner'], meara: ['teiva', 'kad', 'kufsa', 'luach', 'ner', 'mapa'], teiva: ['sal', 'teiva', 'kad', 'shaon', 'ner', 'kufsa'], beitmidrash: ['sefer', 'megila', 'ner', 'kufsa', 'shaon', 'pach'] };

  /* ---------- חפצים של הקיר ושל התקרה (bricha-kirot.js) ----------
     MOUNT: wall = תלוי על הקיר, in = חלק מהקיר, low = חלק מהקיר שמגיע לרצפה, ceil = תלוי מהתקרה */
  const MOUNT = {}, BOX = {}, SPOTS = {};
  const mountOf = p => p.kind === 'own' ? (p.omount === 'wall' || p.omount === 'ceil' ? p.omount : '') : MOUNT[p.kind] || '';
  const openWall = w => !!(w && w.w3 && w.w3.walls === 'pano');
  const openSky = w => openWall(w) || !!(w && w.w3 && /^sky/.test(w.w3.top || ''));
  const spotsOf = w => SPOTS[w && w.id] || SPOTS['*'] || { wall: [[400, 400], [1200, 400]], ceil: [[330, 200], [1270, 200]] };
  const ceilTop = (w, x) => { const t = w && w.id ? spotsOf(w).top : 0; return typeof t === 'function' ? t(x) : t || 0; };
  // מקום שהמורה או ה-AI קבעו: חפץ קיר נשאר על הקיר, וחפץ תקרה למעלה
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const FIT = { wall: [150, 520], in: [150, 520], low: [500, 560], ceil: [110, 400] };
  const fit = (m, x, y) => { const f = FIT[m] || [180, 840]; return [clamp(x, 80, 1520), clamp(y, f[0], f[1])]; };
  // המקום של כל החפצים בחדר. fixed[i] = מקום שנקבע מראש (או ריק). חפץ רגיל: המקום הקבוע של העולם
  function places(w, mounts, fixed, door) {
    const out = mounts.map((m, i) => fixed && fixed[i] ? fit(m, fixed[i][0], fixed[i][1]) : m ? null : w.slots[i % w.slots.length]);
    mounts.forEach((m, i) => { if (!out[i]) out[i] = freeSpot(w, m, out.filter(Boolean), door) || spotList(w, m)[i % spotList(w, m).length]; });
    return out;
  }
  const spotList = (w, m) => m === 'low' ? [[420, 535], [1180, 535], [150, 535], [1450, 535], [570, 535], [1030, 535]] : m === 'ceil' ? spotsOf(w).ceil : spotsOf(w).wall;
  function freeSpot(w, m, taken, door) {
    const d = door || w.doorAt;
    return spotList(w, m).find(p => taken.every(t => Math.hypot(t[0] - p[0], t[1] - p[1]) > 145) && !(Math.abs(p[0] - d[0]) < 175 && p[1] > d[1] - 200 && p[1] < d[1] + 300));
  }

  const byId = id => W.find(w => w.id === id) || W[0];

  // ציור של חפץ במקום שלו
  // חפץ משלי: תמונה קטנה שהמורה העלה (בלי דמויות אדם, לפי כללי נטפרי)
  // ציור SVG (מהבינה המלאכותית) נכנס כתמונה בלבד, ולכן אין בו קוד שרץ
  const ownOk = s => typeof s === 'string' && s.length < 400000 && /^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+\/=]+$/.test(s);
  // רקע מצויר לחדר (ציור החדר מהבינה המלאכותית)
  const bgOk = s => typeof s === 'string' && s.length < 500000 && /^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+\/=]+$/.test(s);
  // מקוד SVG שהבינה המלאכותית כתבה לתמונה: בודקים שהוא תקין, מורידים סקריפטים וקישורים, ומוסיפים xmlns אם חסר
  function svgUrl(text) {
    try {
      let t = String(text || ''); const a = t.search(/<svg[\s>]/i), b = t.toLowerCase().lastIndexOf('</svg>');
      if (a < 0 || b < a) return '';
      // קישורים שהצ'אט הפך לקישור מעוצב: [http://...](http://...) חוזר להיות כתובת רגילה
      t = t.slice(a, b + 6).replace(/\[([^\]\s]*)\]\(([^)\s]*)\)/g, '$1')
        // כתובת ה-xmlns חייבת להיות בדיוק זו, אחרת הדפדפן לא מצייר כלום
        .replace(/(<svg\b[^>]*?\s)xmlns\s*=\s*("[^"]*"|'[^']*')/i, '$1xmlns="http://www.w3.org/2000/svg"')
        .replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, '').replace(/href\s*=\s*("[^"]*"|'[^']*')/gi, (m, v) => /^["']#/.test(v) ? m : 'href="#"');
      if (!/<svg[^>]*\sxmlns=/i.test(t)) t = t.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
      const doc = new DOMParser().parseFromString(t, 'image/svg+xml');
      if (doc.getElementsByTagName('parsererror').length || !doc.documentElement || doc.documentElement.nodeName.toLowerCase() !== 'svg' || doc.documentElement.namespaceURI !== 'http://www.w3.org/2000/svg') return '';
      const u = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(t)));
      return u.length < 400000 ? u : '';
    } catch (e) { return ''; }
  }
  /* ---------- דגם בתלת־מימד מצורות פשוטות (מהבינה המלאכותית) ----------
     כל צורה: s = סוג (b תיבה, c גליל, k חרוט, s כדור, t טבעת), p = מקום [x,y,z] במטרים,
     d = מידות, c = צבע, r = סיבוב במעלות, m = מבריק (מתכת). אין בזה קוד: רק מספרים וצבעים */
  const SHAPES = { 'תיבה': 'b', 'קופסה': 'b', 'קוביה': 'b', 'גליל': 'c', 'עמוד': 'c', 'חרוט': 'k', 'פירמידה': 'k', 'כדור': 's', 'טבעת': 't' };
  const COLORS = { 'אדום': '#c0392b', 'כתום': '#e67e22', 'צהוב': '#f1c40f', 'ירוק': '#27ae60', 'ירוק כהה': '#1e6b3a', 'כחול': '#2c62b0', 'כחול כהה': '#1d3a6e', 'תכלת': '#5dade2', 'סגול': '#8e44ad', 'ורוד': '#e88aa8', 'חום': '#7a4a22', 'חום בהיר': '#b07a45', 'חום כהה': '#4a2c12', 'עץ': '#9a6532', 'לבן': '#f2f0ea', 'שחור': '#222222', 'אפור': '#8a8a8a', 'אבן': '#9a8c78', 'חול': '#d8c08a', 'זהב': '#d4a640', 'כסף': '#c8ccd0', 'נחושת': '#b8733a', 'שמנת': '#efe3c2', 'קלף': '#e8d9b0', 'זכוכית': '#a8d8e8' };
  const METAL = /זהב|כסף|נחושת|מתכת|מבריק|ברזל|פליז/;
  const num = (v, a, b, d) => { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
  const hex = c => /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : /^#[0-9a-f]{3}$/i.test(c) ? ('#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]).toLowerCase() : '';
  // שורה אחת: "גליל | 0 0.3 0 | 0.2 0.6 | חום | 0 0 90"
  function modelLine(line) {
    const f = String(line || '').replace(/^\s*[-•*]\s*/, '').split('|').map(s => s.trim());
    const s = SHAPES[f[0]]; if (!s || f.length < 3) return null;
    const nums = t => (String(t || '').match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
    const p = nums(f[1]), d = nums(f[2]), col = (f[3] || '').trim(), r = nums(f[4]);
    if (p.length < 3 || !d.length) return null;
    const c = hex(col) || COLORS[col.replace(/[^א-ת ]/g, '').trim()] || COLORS[Object.keys(COLORS).find(k => col.includes(k))] || '#9a6532';
    const o = { s, p: p.slice(0, 3), d: d.slice(0, 3), c };
    if (r.length) o.r = [r[0] || 0, r[1] || 0, r[2] || 0];
    if (METAL.test(col + ' ' + (f[5] || ''))) o.m = 1;
    return o;
  }
  // בודקים דגם (גם כזה שהגיע מקובץ או מקישור), ומחזירים עותק נקי, או null
  function modelOk(m) {
    if (!Array.isArray(m) || !m.length) return null;
    const out = m.slice(0, 16).map(x => {
      if (!x || !['b', 'c', 'k', 's', 't', 'w', 'g'].includes(x.s) || !Array.isArray(x.p) || !Array.isArray(x.d) || !x.d.length) return null;
      const o = { s: x.s, p: [0, 1, 2].map(i => num(x.p[i], -2, 3, 0)), d: x.d.slice(0, 3).map(v => num(v, .005, 2, .1)), c: hex(x.c) || '#9a6532' };
      if (Array.isArray(x.r)) o.r = [0, 1, 2].map(i => num(x.r[i], -360, 360, 0));
      if (x.m) o.m = 1;
      if (x.e) o.e = 1;
      // צורה חופשית: רשימת קווי מתאר, וכל אחד הוא רשימת מספרים x,y,x,y (רק בחפצים של האתר)
      if (x.s === 'g') { o.q = (Array.isArray(x.q) ? x.q : []).slice(0, 60).map(l => (Array.isArray(l) ? l : []).slice(0, 400).map(v => num(v, -2, 2, 0))).filter(l => l.length >= 6 && l.length % 2 === 0); if (!o.q.length) return null; }
      // כיתוב: רק מילה קצרה באותיות עבריות או מספרים
      if (x.s === 'w') { o.t = String(x.t || '').replace(/[^א-ת0-9 '"׳״.-]/g, '').slice(0, 14); if (!o.t.trim()) return null; }
      return o;
    }).filter(Boolean);
    return out.length ? out : null;
  }
  // המידות של כל צורה, בשמות ברורים (גם לציור וגם לתלת־מימד)
  function dims(x) {
    const d = x.d, g = (i, v) => d.length > i ? d[i] : v;
    if (x.s === 'b') return { w: g(0, .3), h: g(1, g(0, .3)), dp: g(2, g(0, .3)) };
    if (x.s === 'c') return d.length >= 3 ? { rt: d[0], rb: d[1], h: d[2] } : { rt: d[0], rb: d[0], h: g(1, .3) };
    if (x.s === 'k') return { rt: 0, rb: d[0], h: g(1, .3) };
    if (x.s === 's') return { r: d[0] };
    if (x.s === 'g') {
      const xs = x.q.flatMap(l => l.filter((v, i) => i % 2 === 0)), ys = x.q.flatMap(l => l.filter((v, i) => i % 2));
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      return { w: x1 - x0, h: y1 - y0, dp: d[0], cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
    }
    if (x.s === 'w') return { w: d[0] * .62 * Math.max(1, String(x.t || '').length), h: d[0], dp: .005 };
    return { R: d[0], t: g(1, d[0] / 5) };
  }
  // ציור מלפנים של הדגם (בשביל התצוגה הרגילה, כשאין ציור של החפץ)
  // הגודל של הציור שיוצא (box), בשביל חבל שמתחבר לראש החפץ
  function modelSvg(m, box) {
    m = modelOk(m); if (!m) return '';
    const dark = c => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.substr(i, 2), 16) * .55).toString(16).padStart(2, '0')).join('');
    const near90 = v => Math.abs(Math.abs(v) - 90) < 30;
    const wordEl = (x, X, Y, k) => `<text x="${X}" y="${Y + x.d[0] * k * .3}" text-anchor="middle" font-size="${x.d[0] * k}" font-family="Frank Ruhl Libre, serif" font-weight="900" stroke="none">${x.t.replace(/"/g, '&quot;')}</text>`;
    const parts = m.map(x => {
      const D = dims(x), rx = x.r ? x.r[0] : 0, rz = x.r ? x.r[2] : 0;
      let w, h, el, ox = 0, oy = 0;
      // צורה מוטה (לא ישרה ולא שוכבת): מציירים אותה ישרה ומסובבים
      const tilt = Math.abs(rx) < 30 && rz && x.s !== 's' && x.s !== 't' && (x.s === 'k' || !near90(rz) && Math.abs(Math.abs(rz) - 180) > 4) ? rz : x.s === 'k' && Math.abs(Math.abs(rx) - 180) < 30 ? 180 : 0;
      if (x.s === 'g') {
        w = D.w; h = D.h; ox = D.cx; oy = D.cy;
        const n = v => Math.round(v * 10) / 10;
        el = (X, Y, k) => `<path stroke-width="1.6" d="${x.q.map(l => { let s = ''; for (let i = 0; i < l.length; i += 2) s += `${i ? 'L' : 'M'}${n(X + (l[i] - ox) * k)} ${n(Y - (l[i + 1] - oy) * k)}`; return s + 'Z'; }).join('')}"/>`;
      }
      else if (tilt) {
        const u = Math.abs(Math.sin(tilt * Math.PI / 180)), v = Math.abs(Math.cos(tilt * Math.PI / 180));
        const W0 = x.s === 'b' || x.s === 'w' ? D.w : Math.max(D.rt, D.rb) * 2, H0 = D.h;
        w = W0 * v + H0 * u; h = W0 * u + H0 * v;
        el = (X, Y, k) => `<g transform="rotate(${-tilt} ${X} ${Y})">${x.s === 'b' ? `<rect x="${X - W0 * k / 2}" y="${Y - H0 * k / 2}" width="${W0 * k}" height="${H0 * k}"/>` : x.s === 'w' ? wordEl(x, X, Y, k) : `<path d="M${X - D.rt * k} ${Y - H0 * k / 2} L${X + D.rt * k} ${Y - H0 * k / 2} L${X + D.rb * k} ${Y + H0 * k / 2} L${X - D.rb * k} ${Y + H0 * k / 2} Z"/>`}</g>`;
      }
      else if (x.s === 'w') { w = D.w; h = D.h; el = (X, Y, k) => wordEl(x, X, Y, k); }
      else if (x.s === 'b') { w = near90(rz) ? D.h : D.w; h = near90(rz) ? D.w : near90(rx) ? D.dp : D.h; el = (X, Y, k) => `<rect x="${X - w * k / 2}" y="${Y - h * k / 2}" width="${w * k}" height="${h * k}"/>`; }
      else if (x.s === 'c' || x.s === 'k') {
        const R = Math.max(D.rt, D.rb);
        if (near90(rz)) { w = D.h; h = R * 2; el = (X, Y, k) => `<rect x="${X - w * k / 2}" y="${Y - h * k / 2}" width="${w * k}" height="${h * k}" rx="${Math.min(w, h) * k / 4}"/>`; }
        else if (near90(rx)) { w = h = R * 2; el = (X, Y, k) => `<circle cx="${X}" cy="${Y}" r="${R * k}"/>`; }
        else { w = R * 2; h = D.h; el = (X, Y, k) => `<path d="M${X - D.rt * k} ${Y - h * k / 2} L${X + D.rt * k} ${Y - h * k / 2} L${X + D.rb * k} ${Y + h * k / 2} L${X - D.rb * k} ${Y + h * k / 2} Z"/>${D.rt ? `<ellipse cx="${X}" cy="${Y - h * k / 2}" rx="${D.rt * k}" ry="${D.rt * k * .3}"/>` : ''}`; }
      } else if (x.s === 's') { w = h = D.r * 2; el = (X, Y, k) => `<circle cx="${X}" cy="${Y}" r="${D.r * k}"/>`; }
      else {
        w = (D.R + D.t) * 2; const flat = near90(rx); h = flat ? w * .3 : w;
        // טבעת: קו מתאר כהה, ועליו הטבעת בצבע שלה
        const ring = (X, Y, k, col, sw) => flat ? `<ellipse cx="${X}" cy="${Y}" rx="${D.R * k}" ry="${D.R * k * .3}" stroke="${col}" stroke-width="${sw}"/>` : `<circle cx="${X}" cy="${Y}" r="${D.R * k}" stroke="${col}" stroke-width="${sw}"/>`;
        el = (X, Y, k) => ring(X, Y, k, dark(x.c), D.t * k * 2 + 6) + ring(X, Y, k, x.c, D.t * k * 2);
      }
      return { x: x.p[0] + ox, y: x.p[1] + oy, z: x.p[2], w, h, el, c: x.c, ring: x.s === 't' };
    });
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    parts.forEach(q => { x0 = Math.min(x0, q.x - q.w / 2); x1 = Math.max(x1, q.x + q.w / 2); y0 = Math.min(y0, q.y - q.h / 2); y1 = Math.max(y1, q.y + q.h / 2); });
    const k = 170 / Math.max(.05, x1 - x0, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    if (box) { box.top = -(y1 - y0) * k / 2; box.w = (x1 - x0) * k; box.h = (y1 - y0) * k; }
    const f = v => Math.round(v * 10) / 10;
    // מאחור קודם, ואז מה שקרוב יותר
    const body = parts.sort((a, b) => a.z - b.z).map(q => `<g fill="${q.ring ? 'none' : q.c}" stroke="${dark(q.c)}" stroke-width="3" stroke-linejoin="round">${q.el(f((q.x - cx) * k), f(-(q.y - cy) * k), k)}</g>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200">${body}</svg>`;
  }

  // m = איך החפץ תלוי (קיר / תקרה), w = העולם. בעולם פתוח אין קיר ואין תקרה: חפץ קיר עומד על לוח עץ, וחפץ תקרה תלוי מעמוד
  function object(kind, x, y, scale, attrs, img, m, w) {
    const body = kind === 'own' && ownOk(img) ? `<image href="${img}" x="-100" y="-104" width="200" height="180" preserveAspectRatio="xMidYMid meet"/>` : (O[kind] || O.teiva)();
    if (m) return hung(kind, x, y, scale || 1, attrs, body, m, w);
    // משטח שקוף: לוחצים בכל מקום בתוך החפץ, גם ברווח שבתוך שופר או סולם
    return `<g transform="translate(${x} ${y}) scale(${scale || 1})" ${attrs || ''}><rect x="-88" y="-96" width="176" height="176" fill="transparent"/><ellipse cx="0" cy="78" rx="96" ry="18" fill="rgba(0,0,0,.28)"/>${body}</g>`;
  }

  function hung(kind, x, y, sc, attrs, body, m, w) {
    const b = BOX[kind] || { top: -88, w: 170, h: 170 }, floorY = (640 - y) / sc, wood = 'fill="#7a4a22" stroke="#3e2410" stroke-width="4"';
    let back = '';
    if (m === 'ceil') {
      const pole = openSky(w), top = pole ? b.top - 34 : Math.min(b.top, (ceilTop(w, x) - y) / sc);
      if (pole) back = `<rect x="-116" y="${top - 26}" width="14" height="${Math.max(60, floorY - top + 26)}" ${wood}/><rect x="-124" y="${top - 12}" width="138" height="12" ${wood}/><path d="M-104 ${top + 34} L-66 ${top}" stroke="#3e2410" stroke-width="8"/>`;
      back += `<path d="M0 ${top} V${b.top + 4}" stroke="#2e2014" stroke-width="5"/><circle cx="0" cy="${top + 2}" r="6" fill="#4a4a4a"/>`;
    } else if (openWall(w)) {
      const W = Math.max(110, b.w + 24), h = Math.max(90, b.h + 24);
      back = m === 'low' ? `<rect x="${-W / 2}" y="${-h / 2}" width="${W}" height="${h}" rx="4" ${wood}/>` : `<rect x="-9" y="${-h / 2 - 12}" width="18" height="${Math.max(60, floorY + h / 2 + 12)}" ${wood}/><rect x="${-W / 2}" y="${-h / 2}" width="${W}" height="${h}" rx="6" fill="#a0703e" stroke="#4a2c12" stroke-width="5"/>`;
    }
    // חפץ שתלוי על הקיר מטיל צל קטן עליו
    const shade = m === 'wall' ? ' style="filter:drop-shadow(5px 7px 3px rgba(0,0,0,.4))"' : '';
    return `<g transform="translate(${x} ${y}) scale(${sc})" ${attrs || ''}><rect x="-92" y="-96" width="184" height="188" fill="transparent"/>${back}<g${shade}>${body}</g></g>`;
  }

  // רמזים מוכנים במצב חיפוש: חידה שמובילה אל החפץ בלי לכתוב את שמו. לכל חפץ שלוש רמות: קל (א-ב), בינוני (ג-ה), קשה (ו-ח)
  const RID = {
    kad: ['חפשו כלי חרס גדול, ששואבים בו מים מהבאר.', 'יש לי בטן גדולה ופה קטן, ואני שומר מים קרים למי שצמא. מי אני?', 'עשוי מאדמה ונשרף באש, ועכשיו אני שומר על מה שמכבה אותה. מי אני?'],
    sal: ['חפשו משהו קלוע, שנושאים בו פירות מהשדה.', 'יש בי הרבה חורים, ובכל זאת אני מחזיק פירות בלי לאבד אף אחד. מי אני?', 'נקלעתי מענפים דקים, ומה שבתוכי גדל פעם על עץ. מי אני?'],
    teiva: ['חפשו תיבה גדולה עם חגורות זהב, שאפשר להסתיר בה אוצר.', 'יש לי מכסה כבד וחגורות זהב, ומי שפותח אותי מוצא אוצר. מי אני?', 'יש לי מכסה ואין לי ראש, חגורות ואין לי מותניים. מי אני?'],
    ner: ['חפשו את מה שמאיר כשחושך, והלהבה שלו קטנה.', 'אני קטן מאוד, אבל כשאני דולק כל החדר רואה. מי אני?', 'אני נותן אור ולא חסר לי כלום, ואפשר להדליק ממני עוד אלף כמוני. מי אני?'],
    megila: ['חפשו קלף שמגולגל על מקלות.', 'קוראים בי בלי לדפדף, רק מגלגלים. מי אני?', 'אין לי דפים ואין לי כריכה, ובכל זאת כתוב בי סיפור שלם מההתחלה ועד הסוף. מי אני?'],
    mapa: ['חפשו את מה שמראה את הדרך, ויש עליו איקס אדום.', 'יש בי הרים ונהרות, ובכל זאת אני נכנסת לכיס. מי אני?', 'אני לא הולכת לשום מקום, אבל מי שמסתכל בי יודע לאן ללכת. מי אני?'],
    sefer: ['חפשו כמה ספרים שמונחים אחד על השני.', 'יש לנו גב ואין לנו רגליים, ומי שפותח אותנו מתחיל ללמוד. מי אנחנו?', 'מגדל צבעוני של חכמה: כל קומה בו היא עולם שלם. מה הוא?'],
    luach: ['חפשו שני לוחות כבדים, עשויים אבן.', 'אנחנו שניים, עשויים אבן, וחרוטות עלינו שורות. מי אנחנו?', 'כבדים כמו סלע, ישרים בכל הפינות, והכתב שעלינו לא יימחק לעולם. מי אנחנו?'],
    kufsa: ['חפשו קופסת ברזל, שתלוי עליה מנעול.', 'אני שומרת על מה שבתוכי, ורק מי שיודע את הקוד יכול להציץ. מי אני?', 'יש לי שלושה סימני שאלה על הפנים, ובטן מברזל. מי אני?'],
    shaon: ['חפשו את מה שמודד את הזמן בעזרת חול.', 'אני מודד זמן בלי מחוגים ובלי מספרים. כשהכל נופל למטה, הופכים אותי. מי אני?', 'המדבר הקטן שלי עובר מלמעלה למטה דרך פתח צר, ובסוף הופכים לי את העולם. מי אני?'],
    pach: ['חפשו כלי קטן, שיש עליו חותם עגול.', 'אני קטן ושקוף, יש עליי חותם עגול, ובתוכי שומרים שמן. מי אני?', 'קטן וסגור בחותם, ומה שבתוכי יכול להאיר. מי אני?'],
    chanukia: ['חפשו את מה שמדליקים בו נרות בחנוכה.', 'יש לי שמונה קנים בשורה אחת, ועוד אחד שעומד מעליהם. מי אני?', 'שמונה עומדים ישר בשורה, ואחד מעליהם עוזר לכולם. מי אני?'],
    menora: ['חפשו כלי זהב עם שבעה קנים ישרים, שבכל אחד מהם דולק אור.', 'יש לי שבעה קנים ישרים, וכולם מאירים יחד. מי אני?', 'אחד באמצע ושלושה מכל צד, כולם זהב וכולם מאירים. מי אני?'],
    shofar: ['חפשו קרן מעוקלת, שתוקעים בה בראש השנה.', 'אני קרן מעוקלת, ובראש השנה כולם מקשיבים לקול שלי. מי אני?', 'נולדתי על ראשו של איל, ועכשיו הקול שלי מעורר את הלבבות. מי אני?'],
    gavia: ['חפשו כוס כסף על רגל, שעושים בה קידוש.', 'יש לי רגל אחת ואני לא הולך, ובליל שבת ממלאים אותי יין. מי אני?', 'כל השבוע אני מחכה ריק, ובליל שבת אני מתמלא ופותח את הסעודה. מי אני?'],
    pamotim: ['חפשו שני נרות על רגליים גבוהות, של ערב שבת.', 'אנחנו זוג שעומד זה ליד זה, ובכל ערב שבת מדליקים עלינו נרות. מי אנחנו?', 'שני תאומים מכסף, שמאירים את הבית פעם בשבוע. מי אנחנו?'],
    besamim: ['חפשו קופסה קטנה עם ריח טוב, של מוצאי שבת.', 'יש לי חורים קטנים בכל הצדדים, ובמוצאי שבת מריחים בי. מי אני?', 'אני מגדל קטן מכסף, ושומרים בי לא זהב אלא ריח. מי אני?'],
    havdala: ['חפשו נר קלוע, שיש לו כמה פתילות.', 'אני נר קלוע עם כמה פתילות, ומדליקים אותי כשהשבת יוצאת. מי אני?', 'אני מאיר ברגע שבין קודש לחול, והלהבה שלי עשויה מכמה להבות יחד. מי אני?'],
    netla: ['חפשו כלי עם שתי ידיות, שנוטלים בו ידיים.', 'יש לי שתי אוזניים ואני לא שומע, ובכל בוקר שופכים ממני מים על הידיים. מי אני?', 'הדבר הראשון שעושים בבוקר מתחיל אצלי: פעם לימין ופעם לשמאל, שלוש פעמים. מי אני?'],
    tzedaka: ['חפשו קופה עם חריץ, ששמים בה מטבעות לעניים.', 'יש לי פה צר ואני אוכלת רק מטבעות, ומה שאני אוכלת הולך לעניים. מי אני?', 'כל מטבע שנכנס אליי לא הולך לאיבוד, הוא רק מתחיל את הדרך שלו לעזור. מי אני?'],
    sevivon: ['חפשו צעצוע של חנוכה, שמסתובב על חוד אחד.', 'יש לי ארבעה צדדים ועל כל צד אות, ואני רוקד על רגל אחת. מי אני?', 'נ, ג, ה, ש כתובות עליי, וכשאני מפסיק להסתובב אני מגלה מה יצא. מי אני?'],
    raashan: ['חפשו את מה שעושה רעש כשמזכירים את המן.', 'כשמסובבים אותי אני צועק בלי פה, ובפורים כולם רוצים אותי. מי אני?', 'כל השנה אני שותק, ורק בקריאת המגילה מותר לי להרעיש. מי אני?'],
    etrog: ['חפשו פרי צהוב עם פיטם, שמברכים עליו בסוכות.', 'אני פרי צהוב וריחני, ושומרים עליי בקופסה מיוחדת כדי שלא אישרט. מי אני?', 'אני הדור מכל הפירות, ובחג הסוכות מצטרפים אליי שלושה מינים נוספים. מי אני?'],
    rimon: ['חפשו פרי אדום עם כתר קטן למעלה.', 'יש לי כתר קטן, ובתוכי הרבה גרגרים אדומים. מי אני?', 'אני מלא גרגרים, ובראש השנה מבקשים להיות מלאים זכויות כמוני. מי אני?'],
    dvash: ['חפשו צנצנת עם משהו מתוק וזהוב.', 'אני מתוק וזהוב, ובראש השנה טובלים בי תפוח. מי אני?', 'מי שעוקץ הכין אותי, ובכל זאת אני הדבר הכי מתוק על השולחן. מי אני?'],
    kaara: ['חפשו צלחת גדולה, שמסדרים עליה דברים לליל הסדר.', 'פעם בשנה מסדרים עליי שישה דברים, וכל אחד במקום שלו. מי אני?', 'מרור וחרוסת, ביצה וזרוע: כל אחד מחכה אצלי במקומו ללילה אחד בשנה. מי אני?'],
    kinor: ['חפשו כלי נגינה עם מיתרים.', 'יש לי מיתרים, וכשנוגעים בהם אני שר. מי אני?', 'הייתי תלוי מעל מיטה, ובחצות הלילה הרוח ניגנה בי לבד. מי אני?'],
    chatzotzra: ['חפשו שני כלים ארוכים מכסף, שתוקעים בהם.', 'אנחנו שתיים ועשויות כסף, וכשתוקעים בנו כולם מתאספים. מי אנחנו?', 'משה רבנו עשה אותנו מכסף, ולפי הקול שלנו ידע המחנה מתי לנסוע. מי אנחנו?'],
    kanan: ['חפשו קנקן נחושת עם ידית ופיה.', 'יש לי ידית ופיה, ואני מוזג מים לכוס. מי אני?', 'אל תסתכל בי, אלא במה שיש בתוכי. מי אני?'],
    chavit: ['חפשו חבית עץ גדולה עם חישוקים.', 'אני עגולה ושמנה ועשויה עצים, וחגורות ברזל שומרות שלא אתפרק. מי אני?', 'לוחות עץ עומדים אצלי בשורה ומחובקים בברזל, ובבטן שלי שומרים יין. מי אני?'],
    paamon: ['חפשו פעמון זהב שמצלצל.', 'יש לי לשון ואני לא מדבר, אבל כשמזיזים אותי כולם שומעים. מי אני?', 'אני קורא לכולם לבוא, ואין לי פה ואין לי רגליים. מי אני?'],
    moznayim: ['חפשו מאזניים עם שתי כפות.', 'יש לי שתי כפות ואני לא אוכל, ואני יודע מה כבד יותר. מי אני?', 'בתורה כתוב שאני צריך להיות צדק, ואני תמיד מחפש איפה האמצע. מי אני?'],
    matzpen: ['חפשו כלי עגול עם מחט, שמראה איפה הצפון.', 'יש לי מחט ואני לא תופר, ואני תמיד מצביע לאותו כיוון. מי אני?', 'גם בלב הים וגם בלילה בלי כוכבים, אני יודע איפה הצפון. מי אני?'],
    zchuchit: ['חפשו זכוכית עגולה עם ידית, שמגדילה דברים קטנים.', 'כשמסתכלים דרכי, נמלה נראית כמו פיל. מי אני?', 'אני העין השנייה של מי שמחפש רמזים: כל אות קטנה נהיית אצלי גדולה. מי אני?'],
    kolmus: ['חפשו נוצה וצנצנת דיו, שכותבים בהן.', 'הנוצה שלי לא עפה אלא כותבת, ואני שומר לה את הדיו השחור. מי אני?', 'פעם כל ספר נכתב בעזרתנו: אחת טובלת, והשני מחכה בצנצנת. מי אנחנו?'],
    globus: ['חפשו כדור כחול על רגל, שיש עליו ארצות וימים.', 'כל העולם נמצא אצלי, ואני מסתובב בלי לזוז מהמקום. מי אני?', 'יש לי ימים בלי מים ויבשות בלי אדמה, ואני מסתובב סביב עצמי. מי אני?'],
    panas: ['חפשו פנס ישן עם ידית, שמאיר בדרך.', 'אני שומר אש בתוך בית קטן מזכוכית, ומאיר למי שהולך בחושך. מי אני?', 'האור שלי מוגן מהרוח, ומי שמחזיק אותי לא נופל בדרך. מי אני?'],
    ilkut: ['חפשו ילקוט שלוקחים איתו ספרים לחדר.', 'כל בוקר אני נוסע על הגב של תלמיד, מלא ספרים ומחברות. מי אני?', 'אני הולך לחדר כל יום ולא לומד אף פעם, אני רק סוחב את מה שלומדים. מי אני?'],
    kadur: ['חפשו כדור צבעוני שמשחקים בו בהפסקה.', 'אני עגול ואין לי פינות, וכשזורקים אותי אני קופץ. מי אני?', 'מכים אותי ובועטים בי, ואני רק קופץ בשמחה. מי אני?'],
    atzits: ['חפשו עציץ עם צמח ירוק.', 'יש לי בית קטן מאדמה, ואני שותה מים ומשתזף ליד החלון. מי אני?', 'השורשים שלי בבית קטן, והעלים שלי מחפשים את השמש. מי אני?'],
    sulam: ['חפשו סולם עם שלבים, שעולים בו למעלה.', 'יש לי הרבה שלבים, ומי שהולך עליי עולה למעלה. מי אני?', 'הרגליים שלי על הארץ והראש שלי למעלה, ובחלום אחד מלאכים עלו וירדו עליי. מי אני?'],
    dli: ['חפשו דלי עם ידית, שנושאים בו מים.', 'יש לי ידית אחת, ואני יורד ריק לבאר ועולה מלא. מי אני?', 'אני יורד ריק ועולה מלא, והמים של כל הבאר עוברים דרכי. מי אני?'],
    shida: ['חפשו שידה עם מגירות.', 'יש לי שלוש מגירות, ובכל אחת אפשר להסתיר משהו. מי אני?', 'יש לי ידיות ואין לי ידיים, ויש לי שלוש בטנים שנפתחות ונסגרות. מי אני?']
  };
  const RIDDLES = {};
  Object.keys(RID).forEach(k => { RIDDLES[k] = RID[k][1]; });
  const riddleFor = (kind, lvl) => (RID[kind] || [])[Math.max(1, Math.min(3, lvl || 2)) - 1] || '';
  // רמת הרמזים: מה שהמורה בחר, ואם לא בחר לפי הכיתות (א-ב קל, ו-ח קשה)
  function levelOf(d) {
    if (d && d.level >= 1 && d.level <= 3) return +d.level;
    const k = (d && d.kitot) || [];
    if (!k.length) return 2;
    if (k.every(x => 'אב'.includes(x))) return 1;
    if (k.every(x => 'וזח'.includes(x))) return 3;
    return k.some(x => 'אב'.includes(x)) ? 1 : 2;
  }
  // מקומות נוספים לחפצי קישוט במצב חיפוש (בדו־מימד)
  const EXTRA = [[140, 800], [640, 820], [960, 820], [1460, 800], [560, 420], [1040, 420], [150, 560], [1450, 560]];

  // ציור חופשי: אזורים שקופים על תמונה. r = מלבן, c = עיגול, p = צורה חופשית (רשימת נקודות x,y,x,y...)
  const isF = v => typeof v === 'number' && isFinite(v);
  const AREA = {
    ok: a => !!a && (a.s === 'r' && [a.x, a.y, a.w, a.h].every(isF) && a.w >= 10 && a.h >= 10 || a.s === 'c' && [a.x, a.y, a.r].every(isF) && a.r >= 8 || a.s === 'p' && Array.isArray(a.p) && a.p.length >= 6 && a.p.length % 2 === 0 && a.p.every(isF)),
    svg: (a, cls) => a.s === 'r' ? `<rect class="${cls}" x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" rx="14"/>` : a.s === 'c' ? `<circle class="${cls}" cx="${a.x}" cy="${a.y}" r="${a.r}"/>` : `<polygon class="${cls}" points="${a.p.join(' ')}"/>`,
    box: a => {
      if (a.s === 'r') return [a.x, a.y, a.x + a.w, a.y + a.h];
      if (a.s === 'c') return [a.x - a.r, a.y - a.r, a.x + a.r, a.y + a.r];
      const xs = a.p.filter((v, i) => i % 2 === 0), ys = a.p.filter((v, i) => i % 2);
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    },
    move: (a, dx, dy) => a.s === 'p' ? { s: 'p', p: a.p.map((v, i) => Math.round(v + (i % 2 ? dy : dx))) } : Object.assign({}, a, { x: Math.round(a.x + dx), y: Math.round(a.y + dy) }),
    // אזור רגיל לחידה שעוד לא סימנו לה מקום
    around: (x, y) => ({ s: 'r', x: x - 90, y: y - 90, w: 180, h: 180 })
  };

  /* ---------- עוד חפצים ועולמות (bricha-tosafot.js) ----------
     חפץ חדש בנוי מצורות פשוטות (דגם): מאותו דגם מציירים אותו בדו־מימד, ובונים אותו בתלת־מימד */
  const MODELS = {};
  const modelBody = m => modelSvg(m).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  function add(o) {
    Object.assign(SPOTS, o.spots || {});
    (o.kinds || []).forEach(x => {
      if (O[x.id]) return;
      const m = modelOk(x.model); if (!m) return;
      MODELS[x.id] = m; let body = '';
      O[x.id] = () => body || (body = x.art ? x.art() : modelBody(m));   // art = ציור מיוחד במקום הציור שנבנה מהדגם
      if (x.mount) { MOUNT[x.id] = x.mount; modelSvg(m, BOX[x.id] = {}); }
      KINDS.push(x.id); KIND_NAMES[x.id] = x.name;
      if (x.rid) { RID[x.id] = x.rid; RIDDLES[x.id] = x.rid[1]; }
      if (x.season) SEASON[x.id] = x.season;
      (x.worlds || []).forEach(w => { (POOL[w] = POOL[w] || []).push(x.id); });
      let c = CATS.find(c => c[0] === x.cat); if (!c) CATS.push(c = [x.cat, []]); c[1].push(x.id);
    });
    // ציור ודגם יפים יותר לחפץ שכבר קיים
    (o.redraw || []).forEach(x => { const m = modelOk(x.model); let body = ''; if (!O[x.id]) return; if (m) MODELS[x.id] = m; O[x.id] = () => body || (body = x.art()); });
    (o.worlds || []).forEach(w => {
      if (W.some(x => x.id === w.id)) return;
      w.extra = true; W.push(w);
      POOL[w.id] = [...new Set((w.pool || []).concat(POOL[w.id] || []))].filter(k => O[k]);
      ORDER[w.id] = (w.order || POOL[w.id]).filter(k => O[k]).slice(0, 6);
    });
  }
  const H = { rect, stones, planks, glow, torch, stars, mix, rnd };

  return { list: W, byId, door: (type, x, y) => (DOORS[type] || DOORS.wood)(x, y), object, ownOk, bgOk, svgUrl, modelLine, modelOk, modelSvg, dims, KINDS, KIND_NAMES, CATS, MOUNT, mountOf, openWall, openSky, fit, places, freeSpot, spotsOf, RIDDLES, riddleFor, levelOf, decoyOk, autoKinds, EXTRA, AREA, kindsFor: id => ORDER[id] || KINDS, add, MODELS, H };
})();
