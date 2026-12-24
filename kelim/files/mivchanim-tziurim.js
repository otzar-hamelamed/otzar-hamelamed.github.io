// התמונות והציורים של דפי העבודה והחוברות.
// MVT.pic(מפתח) → ציור קווים לצביעה (מצויר כאן, בלי קבצים). השמות ב-MVS.PICS
// MVT.im: תמונות שהמורה הוסיף. נשמרות בדפדפן הזה (IndexedDB), ולא בענן. בקובץ שמורידים הן נמצאות בפנים.
// MVT.prompt(תיאור, סגנון) → הנחיה מוכנה למחולל תמונות
window.MVT = (function () {
  'use strict';
  /* ---------- ציורים לצביעה: 400 על 400, קו כהה ומילוי לבן ---------- */
  const star = (x, y, r, n) => { const P = []; for (let i = 0; i < (n || 5) * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / (n || 5), q = i % 2 ? r * .45 : r; P.push((x + q * Math.cos(a)).toFixed(1) + ',' + (y + q * Math.sin(a)).toFixed(1)); } return `<polygon points="${P.join(' ')}"/>`; };
  const heart = (x, y, s) => `<path d="M${x} ${y + s * .9}C${x - s * 1.5} ${y - s * .1} ${x - s * .9} ${y - s * 1.1} ${x} ${y - s * .35}C${x + s * .9} ${y - s * 1.1} ${x + s * 1.5} ${y - s * .1} ${x} ${y + s * .9}Z"/>`;
  const flame = (x, y, s) => `<path d="M${x} ${y - s * 1.6}C${x + s * .3} ${y - s * .9} ${x + s * .7} ${y - s * .5} ${x + s * .5} ${y + s * .1}C${x + s * .35} ${y + s * .5} ${x - s * .35} ${y + s * .5} ${x - s * .5} ${y + s * .1}C${x - s * .7} ${y - s * .5} ${x - s * .2} ${y - s * .8} ${x} ${y - s * 1.6}Z"/>`;
  const R = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r || 0}"/>`, C = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`, L = d => `<path fill="none" d="${d}"/>`, P = d => `<path d="${d}"/>`;
  const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  // קנים ישרים באלכסון, כל הנרות בגובה אחד
  const kanim = (n, base, top) => { const gap = 320 / (n - 1), mid = (n - 1) / 2; let h = ''; for (let i = 0; i < mid; i++) { const x = 40 + i * gap, d = 200 - x, y = top + d * .85; h += P(`M200 ${y + 9}L${x - 6} ${top}L${x + 7} ${top}L200 ${y - 8}L${400 - x - 7} ${top}L${400 - x + 6} ${top}Z`); } return h + R(192, top - (n === 9 ? 26 : 0), 16, base - top + (n === 9 ? 26 : 0)) + P(`M130 ${base + 34}L150 ${base}L250 ${base}L270 ${base + 34}Z`) + times(n, i => { const x = 40 + i * gap, y = top - (n === 9 && i === mid ? 26 : 0); return R(x - 13, y - 16, 26, 18, 4) + flame(x, y - 28, 13); }); };
  const ART = {
    magen: P('M200 28L350 72V190C350 285 285 345 200 378C115 345 50 285 50 190V72Z') + `<path fill="none" stroke-dasharray="13 10" stroke-width="4" d="M200 58L324 94V190C324 270 270 320 200 349C130 320 76 270 76 190V94Z"/>` + star(200, 112, 36) + heart(200, 232, 66),
    torah: P('M92 60H308V340H92Z') + times(9, i => L(`M124 ${96 + i * 27}H${i % 3 === 2 ? 236 : 276}`)) + R(58, 48, 36, 304, 10) + R(306, 48, 36, 304, 10) + [76, 324].map(x => R(x - 8, 14, 16, 34, 6) + R(x - 8, 352, 16, 34, 6) + C(x, 12, 9) + C(x, 388, 9)).join(''),
    luchot: [36, 206].map(x => R(x, 50, 158, 300, 6)).join('') + times(5, i => L(`M62 ${92 + i * 54}H168M232 ${92 + i * 54}H338`) + L(`M62 ${108 + i * 54}H136M232 ${108 + i * 54}H306`)),
    menora: kanim(7, 330, 110),
    chanukia: kanim(9, 330, 120),
    nerot: [110, 290].map(x => flame(x, 72, 26) + L(`M${x} 90V104`) + R(x - 17, 102, 34, 130, 5) + P(`M${x - 36} 232H${x + 36}L${x + 22} 262H${x - 22}Z`) + R(x - 9, 262, 18, 58) + P(`M${x - 48} 352C${x - 40} 322 ${x + 40} 322 ${x + 48} 352Z`)).join('') + L('M20 356H380'),
    kos: P('M108 60H292C292 170 268 224 214 232V292C246 298 270 312 276 340H124C130 312 154 298 186 292V232C132 224 108 170 108 60Z') + `<ellipse cx="200" cy="60" rx="92" ry="20"/>` + L('M118 122C160 138 240 138 282 122') + times(5, i => C(136 + i * 32, 160 + (i === 0 || i === 4 ? -6 : 4), 9)) + L('M40 356H360'),
    chala: P('M40 220C46 142 118 116 200 116C282 116 354 142 360 220C364 276 300 300 200 300C100 300 36 276 40 220Z') + L('M92 142C70 196 108 238 150 296M152 122C116 186 160 240 214 298M214 117C172 182 220 240 274 292M276 128C232 190 282 236 322 272') + times(12, i => C(84 + (i * 73) % 236, 170 + (i * 41) % 90, 3.5)) + P('M24 322H376L352 350H48Z'),
    shofar: P('M52 296C40 282 52 262 70 266C150 280 214 236 244 150C254 116 268 84 300 56C318 42 352 60 362 88C330 108 318 132 308 172C278 278 178 332 52 296Z') + `<ellipse cx="331" cy="72" rx="35" ry="18" transform="rotate(27 331 72)"/>` + L('M78 288C164 304 252 262 288 164M112 274C186 272 236 224 262 148') ,
    suka: R(60, 132, 280, 214) + P('M34 132L52 100H348L366 132Z') + times(9, i => P(`M${56 + i * 36} 104C${50 + i * 36} 82 ${62 + i * 36} 60 ${74 + i * 36} 50C${84 + i * 36} 68 ${80 + i * 36} 88 ${70 + i * 36} 104Z`)) + P('M150 346V196H250V346Z') + L('M200 196C196 260 172 280 150 290M200 196C204 260 228 280 250 290') + times(5, i => L(`M${84 + i * 58} 132V${152 + (i % 2) * 10}`) + C(84 + i * 58, 162 + (i % 2) * 10, 10)) + R(82, 210, 44, 44, 4) + R(274, 210, 44, 44, 4) + L('M104 210V254M82 232H126M296 210V254M274 232H318M20 348H380'),
    arba: P('M190 340C176 220 178 110 200 20C222 110 224 220 210 340Z') + L('M200 60V330') + times(3, i => P(`M214 ${330 - i * 6}C${250 + i * 10} 250 ${244 + i * 16} 180 ${236 + i * 24} ${120 + i * 26}C${262 + i * 20} 190 ${262 + i * 12} 270 214 ${330 - i * 6}Z`)) + times(5, i => `<ellipse cx="${166 - i * 9}" cy="${286 - i * 38}" rx="9" ry="21" transform="rotate(-24 ${166 - i * 9} ${286 - i * 38})"/>`) + L('M186 334C160 260 140 190 122 112') + R(172, 326, 56, 22, 8) + R(178, 348, 44, 32, 6) + P('M296 266C332 258 352 288 346 322C340 354 318 372 296 368C274 370 254 352 252 322C250 290 266 262 296 266Z') + P('M290 268C286 254 296 246 306 250L302 267Z') + times(6, i => C(274 + (i * 29) % 56, 296 + (i * 17) % 52, 3)),
    matza: `<circle cx="200" cy="200" r="168"/>` + L('M46 160C120 150 280 170 354 156M40 200C130 212 270 190 360 206M50 246C130 236 270 256 350 242M84 100C150 110 250 92 316 102M88 300C150 290 250 310 314 296') + times(34, i => { const x = 74 + (i * 67) % 254, y = 82 + (i * 47) % 240; return Math.hypot(x - 200, y - 200) < 150 ? C(x, y, 4.5) : ''; }),
    bayit: P('M44 186L200 58L356 186Z') + R(74, 186, 252, 164) + P('M286 128V70H318V154Z') + R(168, 236, 64, 114, 5) + C(218, 296, 5) + [96, 254].map(x => R(x, 214, 50, 50, 4) + L(`M${x + 25} 214V264M${x} 239H${x + 50}`)).join('') + heart(200, 146, 22) + R(236, 262, 8, 26, 2) + L('M14 350H386') + times(6, i => (i === 2 || i === 3 ? '' : C(34 + i * 66, 330, 9) + L(`M${34 + i * 66} 339V350`))),
    etz: P('M176 366C186 310 184 270 176 230H224C216 270 214 310 224 366Z') + P('M200 26C246 22 282 52 284 88C330 92 356 128 344 168C358 210 322 250 278 244C254 268 224 262 200 246C176 262 146 268 122 244C78 250 42 210 56 168C44 128 70 92 116 88C118 52 154 22 200 26Z') + [[126, 140], [200, 96], [270, 136], [160, 196], [240, 196], [200, 152]].map(p => C(p[0], p[1], 16) + L(`M${p[0]} ${p[1] - 16}q4 -10 12 -10`)).join('') + L('M20 366H380'),
    sefer: P('M200 96C150 62 86 62 34 82V322C86 304 150 304 200 336C250 304 314 304 366 322V82C314 62 250 62 200 96Z') + L('M200 96V336') + times(6, i => L(`M66 ${122 + i * 30}C104 ${112 + i * 30} 138 ${114 + i * 30} 172 ${128 + i * 30}M228 ${128 + i * 30}C262 ${114 + i * 30} 296 ${112 + i * 30} 334 ${122 + i * 30}`)),
    keter: P('M52 300L30 122L118 200L200 70L282 200L370 122L348 300Z') + R(50, 300, 300, 46, 10) + [[30, 112], [200, 58], [370, 112]].map(p => C(p[0], p[1], 15)).join('') + times(5, i => C(92 + i * 54, 323, 11)) + star(200, 216, 34),
    lev: heart(200, 200, 150) + star(200, 190, 58),
    perot: P('M60 232H340C336 306 284 344 200 344C116 344 64 306 60 232Z') + L('M72 268H328') + C(134, 178, 46) + P('M134 132C130 118 140 108 150 104C152 118 146 128 134 132Z') + P('M236 132C276 128 300 156 292 196C288 222 262 232 236 232C210 232 188 218 184 196C178 156 200 128 236 132Z') + P('M222 132L216 106L230 118L240 102L248 118L262 108L254 134Z') + times(7, i => C(306 + (i % 3) * 20 - (i > 2 ? 8 : 0) + (i > 4 ? 10 : 0), 172 + Math.floor(i / 3) * 20 + (i % 3), 12)) + L('M328 160C324 140 332 128 342 122'),
    tzedaka: P('M96 128H304V330C304 346 294 356 280 356H120C106 356 96 346 96 330Z') + P('M84 100H316V130H84Z') + R(166, 109, 68, 12, 6) + heart(200, 240, 52) + C(254, 54, 26) + C(254, 54, 16) + L('M206 80L196 92M300 84L312 92'),
    teiva: P('M36 226H364C356 304 312 336 200 336C88 336 44 304 36 226Z') + R(96, 146, 208, 80) + P('M78 146L200 84L322 146Z') + R(122, 170, 40, 34, 4) + R(238, 170, 40, 34, 4) + R(182, 164, 36, 62, 4) + L('M54 264H346M76 298H324') + L('M10 330C34 312 52 312 74 330C96 348 114 348 136 330M264 330C286 312 304 312 326 330C348 348 366 348 390 330') + P('M322 60C330 44 350 42 360 54C368 52 376 56 380 62L366 68C362 84 344 88 330 80C318 90 306 88 300 80C312 80 318 72 322 60Z')
  };
  const pic = (k, style) => `<svg viewBox="0 0 400 400" ${style ? `style="${style}" ` : ''}fill="#fff" stroke="#1f2a44" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ART[k] || ART.magen}</svg>`;

  /* ---------- תמונות של המורה ---------- */
  const mem = {};
  const db = fn => new Promise((ok, bad) => {
    const r = indexedDB.open('otzar_mivchanim', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('im'); r.onerror = () => bad(r.error);
    r.onsuccess = () => { const D = r.result, tx = D.transaction('im', 'readwrite'), q = fn(tx.objectStore('im')); tx.oncomplete = () => { D.close(); ok(q && q.result); }; tx.onerror = tx.onabort = () => { D.close(); bad(tx.error); }; };
  });
  const size = url => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('הקובץ הזה אינו תמונה שאפשר לפתוח.')); i.src = url; });
  // מקטינים לרוחב שמתאים להדפסה, על רקע לבן, ושומרים
  async function put(blob, key) {
    const u = URL.createObjectURL(blob);
    try {
      const i = await size(u), k = Math.min(1, 1500 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k));
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
      const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .86)), id = key || 'i' + Date.now().toString(36) + Math.floor(K.rnd() * 1e6).toString(36);
      await db(s => s.put({ b, w: c.width, h: c.height }, id)); mem[id] = { u: URL.createObjectURL(b), w: c.width, h: c.height }; return id;
    } finally { URL.revokeObjectURL(u); }
  }
  // טוען לזיכרון את התמונות של המסמך, כדי שהדף יוכל להימדד מיד. מה שלא נמצא כאן: null
  async function load(keys) {
    let n = 0; for (const k of new Set(keys)) if (k && !(k in mem)) { n++; const x = await db(s => s.get(k)).catch(() => null); mem[k] = x ? { u: URL.createObjectURL(x.b), w: x.w, h: x.h } : null; } return n;
  }
  const drop = keys => db(s => { keys.forEach(k => { s.delete(k); delete mem[k]; }); return null; }).catch(() => {});
  const b64 = blob => new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = bad; r.readAsDataURL(blob); });
  async function pack(keys) { const o = {}; for (const k of new Set(keys)) if (k) { const x = await db(s => s.get(k)).catch(() => null); if (x) o[k] = await b64(x.b); } return o; }
  function fromData(d) { const m = /^data:(image\/(?:png|jpeg|webp|gif));base64,([\w+/=\s]+)$/.exec(String(d)); if (!m) return null; const s = atob(m[2]); return new Blob([Uint8Array.from(s, c => c.charCodeAt(0))], { type: m[1] }); }

  /* ---------- הנחיה למחולל תמונות ---------- */
  const STYLES = { mayim: 'ציור צבעוני רך', iyur: 'איור נקי ופשוט', kav: 'שחור לבן, לצביעה' };
  const STY = { mayim: 'ציור רך בצבעי מים, צבעים חמים ושמחים, כמו בספר ילדים', iyur: 'איור נקי ופשוט, צורות ברורות, מעט צבעים, רקע לבן', kav: 'דף צביעה: קווי מתאר שחורים עבים על רקע לבן, בלי צבע, בלי הצללות, עם שטחים גדולים לצביעה' };
  const prompt = (t, st) => `צור תמונה אחת: ${String(t || '').trim() || '(כאן כותבים מה רואים בתמונה)'}.
הסגנון: ${STY[st] || STY.mayim}. תמונה לרוחב.
כללים חשובים:
- אם יש אנשים בתמונה: רק גברים ובנים, במראה חרדי, עם כיפה וציצית, חולצה לבנה ומכנסיים כהים, לבוש צנוע ומכובד.
- אסור שיופיעו בתמונה אישה, נשים, או בנות מעל גיל 6, וגם לא חלק מהן.
- בלי אותיות, בלי מספרים ובלי כתב בתוך התמונה.
- בלי סמלים של דתות אחרות. מנורה וחנוכייה עם קנים ישרים באלכסון, ולוחות הברית מרובעים.`;
  return { pic, ART, STYLES, prompt, im: { get: k => mem[k] || null, known: k => k in mem, put, load, drop, pack, fromData } };
})();
