// הדרכה עם "זרקור": מחשיכים את כל המסך חוץ מהמקום שעליו מסבירים (כמו ההדרכה של התלמידים).
// Hadracha.run(id) - מריץ את ההדרכה של התוכנה id מתוך window.HADRACHOT (בקובץ hadracha-tochniot.js)
// Hadracha.auto(id) - מריץ פעם אחת בכל דפדפן (לא בתוך משימה של תלמיד)
// צעד = [בורר, כותרת, הסבר, הערה מודגשת (לא חובה)]. **מילים** בהסבר מוצגות מודגשות. בורר שמתחיל ב-^ מחפש בדף העליון (סרגל האתר), אחר כך בתוך התוכנה.
// צעד שהבורר שלו לא נמצא על המסך - מדלגים עליו. בורר null = הסבר באמצע המסך.
(function () {
  if (window.Hadracha) return;
  const CSS = `
  .hd-block{position:fixed;inset:0;z-index:2147483300}
  .hd-hole{position:fixed;z-index:2147483301;pointer-events:none;border-radius:14px;box-shadow:0 0 0 4px #f0a92e,0 0 0 9999px rgba(20,12,4,.62);transition:all .35s ease}
  .hd-hole.none{left:50%!important;top:40%!important;width:0!important;height:0!important;box-shadow:0 0 0 9999px rgba(20,12,4,.62)}
  .hd-card{position:fixed;z-index:2147483302;left:50%;transform:translateX(-50%);width:min(540px,calc(100vw - 24px));background:#fffaf0;color:#2b1a0e;border:3px solid #f0a92e;
    border-radius:18px;padding:14px 16px;box-shadow:0 10px 30px rgba(0,0,0,.35);font-family:Assistant,Arial,sans-serif;direction:rtl;text-align:right}
  .hd-card.top{top:14px}.hd-card.bottom{bottom:14px}.hd-card.mid{top:50%;transform:translate(-50%,-50%)}
  .hd-card h3{margin:0 0 4px;color:#b5531a;font-size:20px;font-family:"Frank Ruhl Libre",Assistant,serif;display:flex;gap:8px;align-items:center}
  .hd-card p{margin:0;font-size:18px;line-height:1.55}
  .hd-nav{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}
  .hd-nav button{all:unset;cursor:pointer;box-sizing:border-box;padding:7px 16px;border-radius:10px;font:700 16px Assistant,Arial,sans-serif;border:1px solid #b8892f;color:#5a3414;background:#fff}
  .hd-nav button.go{background:#5a3414;color:#f5e8c4;border-color:#5a3414;padding:8px 20px}
  .hd-nav button:focus-visible{outline:3px solid #f0a92e;outline-offset:2px}
  .hd-nav .n{margin-inline-start:auto;color:#6b5641;font-size:14px}
  .hd-card .hd-note{margin-top:8px;padding:8px 12px;border-radius:10px;background:#fff3c4;border:2px solid #f0a92e;font-size:17px;line-height:1.5}
  .hd-card b{color:#7a3a10}`;
  function css(doc) { if (doc.getElementById('hd-css')) return; const s = doc.createElement('style'); s.id = 'hd-css'; s.textContent = CSS; doc.head.appendChild(s); }
  const EN = !!(window.SAFA && SAFA.en), T = s => EN ? SAFA.t(s) : s;   // האתר באנגלית (safa.js)
  if (EN) SAFA.load('hadracha', () => live && live.show());
  const rich = s => esc(T(s)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // התוכנה שבתוך המסגרת (בדפי "תוכנות לכיתה"), או הדף עצמו
  function frame() { return document.getElementById('tool'); }
  function inner() { const f = frame(); try { return f && f.contentDocument || null; } catch (e) { return null; } }
  function visible(el) {
    if (!el) return false;
    const r = el.getBoundingClientRect(), cs = (el.ownerDocument.defaultView || window).getComputedStyle(el);
    return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0;
  }
  function find(sel) {
    if (!sel) return null;
    const top = sel[0] === '^', s = top ? sel.slice(1) : sel;
    const docs = top ? [document] : [inner() || document];
    for (const d of docs) {
      let list = []; try { list = d.querySelectorAll(s); } catch (e) { list = []; }
      for (const el of list) if (visible(el)) return el;
    }
    return null;
  }
  function rectOf(el) {
    const r = el.getBoundingClientRect();
    if (el.ownerDocument !== document) { const f = frame(); if (f) { const o = f.getBoundingClientRect(); return { left: r.left + o.left, top: r.top + o.top, width: r.width, height: r.height }; } }
    return r;
  }

  let live = null;
  function run(id, opt) {
    opt = opt || {};
    const all = opt.steps || (window.HADRACHOT || {})[id];   // opt.steps: צעדים ישירות, בלי רשומה בקובץ ההדרכות
    if (!all || live) return false;
    css(document);
    try { localStorage.setItem('otzar_hadracha_' + id, '1'); } catch (e) {}
    const steps = all.filter(s => !s[0] || find(s[0]));
    if (!steps.length) return false;
    let i = 0;
    const block = document.createElement('div'); block.className = 'hd-block';
    const hole = document.createElement('div'); hole.className = 'hd-hole none';
    const card = document.createElement('div'); card.className = 'hd-card mid'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'הדרכה');
    document.body.append(block, hole, card);
    const end = () => { block.remove(); hole.remove(); card.remove(); removeEventListener('resize', place); removeEventListener('keydown', key, true); live = null; if (opt.done) opt.done(); };
    function place() {
      const el = find(steps[i][0]);
      if (!el) { hole.className = 'hd-hole none'; card.className = 'hd-card mid'; return; }
      const r = rectOf(el), pad = 6, H = innerHeight;
      hole.className = 'hd-hole';
      Object.assign(hole.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + 2 * pad + 'px', height: r.height + 2 * pad + 'px' });
      // הכרטיס בצד שבו יש יותר מקום, כדי שלא יכסה את מה שמסבירים עליו
      card.className = 'hd-card ' + (r.top + r.height / 2 > H / 2 ? 'top' : 'bottom');
    }
    function show() {
      const [sel, h, t, note] = steps[i], el = find(sel);
      card.innerHTML = `<h3>🧭 ${esc(T(h))}</h3><p>${rich(t)}</p>${note ? `<div class="hd-note">${rich(note)}</div>` : ''}
        <div class="hd-nav">${i ? '<button data-t="-1">→ הקודם</button>' : ''}
          <button class="go" data-t="1">${i === steps.length - 1 ? 'סיום ✓' : 'הבא ←'}</button>
          ${i < steps.length - 1 ? '<button data-t="0">דילוג על ההדרכה</button>' : ''}
          <span class="n">${i + 1} / ${steps.length}</span></div>`;
      card.querySelectorAll('[data-t]').forEach(b => b.onclick = () => go(+b.dataset.t));
      if (el && el.scrollIntoView) { try { el.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (e) {} }
      place(); setTimeout(place, 60);
      card.querySelector('.go').focus();
    }
    function go(d) { if (!d || i + d >= steps.length) return end(); i = Math.max(0, i + d); show(); }
    function key(e) {
      if (e.key === 'Escape') { e.preventDefault(); end(); }
      else if (e.key === (EN ? 'ArrowRight' : 'ArrowLeft')) { e.preventDefault(); go(1); }
      else if (e.key === (EN ? 'ArrowLeft' : 'ArrowRight') && i) { e.preventDefault(); go(-1); }
    }
    block.addEventListener('click', () => go(1));
    addEventListener('resize', place); addEventListener('keydown', key, true);
    live = { end, show };
    show();
    return true;
  }
  const has = id => !!(window.HADRACHOT || {})[id];
  function seen(id) { try { return !!localStorage.getItem('otzar_hadracha_' + id); } catch (e) { return true; } }
  // פעם ראשונה בדפדפן הזה. לא בתוך משימה של תלמיד ולא כשהדף פתוח בתוך דף אחר
  function auto(id, delay) {
    let framed = false; try { framed = window.top !== window; } catch (e) { framed = true; }
    if (framed || /[?&]task=1(&|$)/.test(location.search + ((frame() && frame().getAttribute('src')) || '')) || !has(id) || seen(id)) return;
    setTimeout(() => run(id), delay || 1200);
  }
  window.Hadracha = { run, auto, has, seen };
})();
