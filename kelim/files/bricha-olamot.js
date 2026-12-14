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
  const KINDS = Object.keys(O);
  const KIND_NAMES = { teiva: 'תיבה', megila: 'מגילה', kad: 'כד', sefer: 'ספרים', ner: 'נר', luach: 'לוחות אבן', sal: 'סל', kufsa: 'קופסה נעולה', shaon: 'שעון חול', mapa: 'מפה', pach: 'פך', chanukia: 'חנוכייה', menora: 'מנורה' };
  // חנוכייה ומנורה מופיעות כחפצי קישוט רק בעולמות שהן שייכות אליהם
  const PLACE = { chanukia: ['beitmidrash', 'lishka'], menora: ['lishka'] };
  const decoyOk = (kind, world) => !PLACE[kind] || PLACE[kind].includes(world);
  const ORDER = { ohel: ['kad', 'sal', 'teiva', 'ner', 'megila', 'mapa'], lishka: ['pach', 'luach', 'teiva', 'kad', 'ner', 'megila'], sifriya: ['sefer', 'megila', 'shaon', 'mapa', 'kufsa', 'ner'], meara: ['teiva', 'kad', 'kufsa', 'luach', 'ner', 'mapa'], teiva: ['sal', 'teiva', 'kad', 'shaon', 'ner', 'kufsa'], beitmidrash: ['sefer', 'megila', 'ner', 'kufsa', 'shaon', 'pach'] };

  const byId = id => W.find(w => w.id === id) || W[0];

  // ציור של חפץ במקום שלו
  // חפץ משלי: תמונה קטנה שהמלמד העלה (בלי דמויות אדם, לפי כללי נטפרי)
  const ownOk = s => typeof s === 'string' && s.length < 400000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(s);
  function object(kind, x, y, scale, attrs, img) {
    const body = kind === 'own' && ownOk(img) ? `<image href="${img}" x="-100" y="-104" width="200" height="180" preserveAspectRatio="xMidYMid meet"/>` : (O[kind] || O.teiva)();
    return `<g transform="translate(${x} ${y}) scale(${scale || 1})" ${attrs || ''}><ellipse cx="0" cy="78" rx="96" ry="18" fill="rgba(0,0,0,.28)"/>${body}</g>`;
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
    menora: ['חפשו כלי זהב עם שבעה קנים ישרים, שבכל אחד מהם דולק אור.', 'יש לי שבעה קנים ישרים, וכולם מאירים יחד. מי אני?', 'אחד באמצע ושלושה מכל צד, כולם זהב וכולם מאירים. מי אני?']
  };
  const RIDDLES = {};
  Object.keys(RID).forEach(k => { RIDDLES[k] = RID[k][1]; });
  const riddleFor = (kind, lvl) => (RID[kind] || [])[Math.max(1, Math.min(3, lvl || 2)) - 1] || '';
  // רמת הרמזים: מה שהמלמד בחר, ואם לא בחר לפי הכיתות (א-ב קל, ו-ח קשה)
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

  return { list: W, byId, door: (type, x, y) => (DOORS[type] || DOORS.wood)(x, y), object, ownOk, KINDS, KIND_NAMES, RIDDLES, riddleFor, levelOf, decoyOk, EXTRA, AREA, kindsFor: id => ORDER[id] || KINDS };
})();
