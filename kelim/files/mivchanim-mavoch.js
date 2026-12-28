// מבוך מצויר בתוך דף עבודה. המבוך נבחר ביוצר המבוכים (mavoch.js, "📄 לדף עבודה"), וכאן הוא נבנה שוב באותו קוד ומאותו מספר.
// המנוע והציורים (mavoch-manoa.js, mavoch-smalim.js) גדולים, ולכן הם נטענים רק כשיש מבוך בדף.
// MVZ.block(מה שהגיע מיוצר המבוכים) → החלק שנשמר בדף    MVZ.parts(q, c) → החתיכות להדפסה    MVZ.answer(q) → הפתרון במילים
window.MVZ = (function () {
  'use strict';
  const { esc } = K, FILES = ['mavoch-smalim.js', 'mavoch-manoa.js'];
  const known = () => !!(window.MV && window.SMALIM);
  let loading = null;
  const one = f => new Promise((ok, no) => {
    // בקובץ שירד לדיסק הקוד נמצא בתוך הקובץ עצמו
    const s = document.createElement('script'), off = window.OTZAR_OFF && OTZAR_OFF.A && OTZAR_OFF.A['/kelim/files/' + f];
    if (off) { s.textContent = off; document.head.appendChild(s); return ok(); }
    s.src = f; s.onload = ok; s.onerror = () => no(new Error(f)); document.head.appendChild(s);
  });
  // נטען פעם אחת. אם נכשל, אפשר לנסות שוב רק ברענון
  const load = () => loading || (loading = FILES.reduce((p, f) => p.then(() => one(f)), Promise.resolve()));

  const raw = q => { try { const z = JSON.parse(q.mz); return z && typeof z === 'object' ? z : {}; } catch (e) { return {}; } };
  const block = x => ({ k: 'maze', q: String(x.z.t || 'מבוך'), a: String(x.z.st || ''), m: String(x.z.m || ''), mz: JSON.stringify(Object.assign({}, x.z, { t: undefined, st: undefined, m: undefined })), lv: +x.v || 2, sd: +x.seed || 1, co: String(x.c || ''), la: x.L ? 1 : 0, dc: x.x ? 1 : 0, or: +x.v === 4 ? 't' : '' });

  function parts(q, c) {
    if (!q.mz) return [];
    const title = q.q.trim() && q.q.trim() !== c.ttl ? { h: `<div class="tt1">${esc(q.q)}</div>`, keep: true, cls: 'hb' } : null;
    if (!known()) return [title, { h: '<div class="im0" style="height:300px"><span>🌀 בונים את המבוך...</span></div>' }];
    const z = MV.clean(raw(q), {}), C = { c: MV.okColl(z, q.co) ? q.co : z.c, L: q.la }, word = z.w.replace(/[^א-ת ]/g, '').trim();
    const m = MV.build({ lvl: q.lv, seed: q.sd + (c.v || 0) * 7919, ladder: !!q.la, collect: C.c, word: MV.letters(z.w), objs: z.o, n: z.n, decoys: !!q.dc });
    const T = q.or === 't' && !c.w;   // בכרטיסייה אין מקום לאורך
    const d = MV.draw(m, { print: true, solution: c.sol, T, s: z.s, sl: z.sl, e: z.e, el: z.el }), r = d.vw / d.vh;
    // הרוחב לפי גודל האותיות, כדי שהמבוך יקטן יחד עם הדף כשמכניסים הכל לעמוד אחד
    const w = T ? `min(100%,${(44 * r).toFixed(1)}em,${Math.round(700 * r)}px)` : `min(100%,${c.sol ? 34 : 48}em)`;
    const objs = m.items.map(it => `<span><img src="${MV.symUrl(it.s)}" alt=""><i>${c.sol ? '✓' : ''}</i></span>`).join('');
    const foot = C.c === 'l' ? `<div class="mzf"><b>${esc(z.q || 'איזו מילה יוצאת מהאותיות?')}</b>${MVX.boxes(word, null, c.sol)}</div>` : C.c === 'o' ? `<div class="mzf"><b>מה אספתי? ${esc(z.ol)}</b><div class="mzo">${objs}</div></div>` : '';
    return [title,
      !c.sol && q.a.trim() ? { h: `<div class="mzs">${esc(q.a).replace(/\n/g, '<br>')}</div>`, keep: true, cls: 'hb' } : null,
      c.sol ? null : { h: `<div class="hw">${['מצאו את הדרך מההתחלה אל הסוף.'].concat(MV.todo(z, C, true)).join(' ')}</div>`, keep: true, cls: 'hb' },
      { h: `<div class="mzv" style="width:${w}">${d.svg}</div>`, keep: !!foot, cls: foot ? 'hb' : '' },
      foot ? { h: foot } : null,
      (c.sol || c.mm) && q.m ? { h: `<div class="cp">📖 ${esc(q.m)}</div>` } : null].filter(Boolean);
  }
  const answer = q => { const z = raw(q); return q.co === 'l' && z.w ? 'המילה: ' + z.w : 'הפתרון בדף התשובות שבאתר'; };

  function form(q) {
    const z = raw(q), opt = (L, v) => Object.keys(L).map(k => `<option value="${k}"${String(v) === k ? ' selected' : ''}>${L[k]}</option>`).join(''), sel = (k, l, L) => `<label>${l} <select data-s="${k}">${opt(L, q[k])}</select></label>`, chk = (k, l) => `<label class="chk"><input type="checkbox" data-c="${k}"${q[k] ? ' checked' : ''}> ${l}</label>`;
    const coll = Object.assign({}, z.w ? { l: 'אותיות, ויוצאת מהן תשובה' } : {}, (z.o || []).length ? { o: 'חפצים' } : {}, { n: 'כלום, רק להגיע לסוף' });
    return `<div class="opts" style="border:0;padding:0">${sel('lv', 'רמה:', { 1: 'קל (א-ב)', 2: 'בינוני (ג-ד)', 3: 'קשה (ה-ו)', 4: 'אלופים (ז-ח)' })}${sel('co', 'אוספים בדרך:', coll)}${sel('or', 'בדף:', { '': 'לרוחב', t: 'לאורך, כמעט כל העמוד' })}<button class="btn ghost sm" data-a="reseed">🔄 מבוך אחר</button></div>
      <div class="opts" style="border:0;padding:0">${chk('la', '🪜 סולם: רק דרכו מגיעים לסוף')}${q.co === 'l' ? chk('dc', 'אותיות מבלבלות בדרכים הסגורות') : ''}</div>`;
  }
  return { known, load, block, parts, answer, form };
})();
