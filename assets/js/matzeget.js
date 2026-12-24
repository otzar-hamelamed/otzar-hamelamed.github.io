// מצגת פאוורפוינט (pptx, ppsx) בתוך הדף, בלי אינטרנט ובלי להעלות אותה לשום מקום.
// MATZEGET.show(box, file, { open }) → מציג שקופית אחת שממלאת את box, עם מעבר בחיצים, בלחיצה, בשלט או בכפתורים.
// מחזיר פונקציה שסוגרת. נכשל (Promise נדחה) אם זה לא קובץ שאפשר להציג.
// הספרייה הגדולה (assets/vendor/pptx) נטענת רק כשפותחים מצגת. בקובץ שירד לדיסק היא נמצאת בתוך הקובץ עצמו.
window.MATZEGET = (function () {
  'use strict';
  const LIB = '/assets/vendor/pptx/pptx.min.js';
  const can = n => /\.(pptx|ppsx|pptm|ppsm)$/i.test(n || '');
  let loading = null;
  function lib() {
    if (window.PptxRenderer) return Promise.resolve(window.PptxRenderer);
    return loading || (loading = new Promise((res, rej) => {
      const s = document.createElement('script'), off = window.OTZAR_OFF && window.OTZAR_OFF.A && window.OTZAR_OFF.A[LIB];
      if (off) { s.textContent = off; document.head.appendChild(s); return window.PptxRenderer ? res(window.PptxRenderer) : rej(new Error('lib')); }
      s.onload = () => res(window.PptxRenderer); s.onerror = () => { loading = null; rej(new Error('lib')); };
      s.src = LIB; document.head.appendChild(s);
    }));
  }
  const CSS = '.mzg{position:relative;width:100%;height:100%;display:flex;flex-direction:column;background:#1a0e04;outline:none;direction:rtl}' +
    '.mzg-s{flex:1;min-height:0;display:grid;place-items:center;overflow:hidden;cursor:pointer;direction:ltr}.mzg-p{background:#fff;overflow:hidden}' +
    '.mzg-b{flex:none;display:flex;gap:8px;align-items:center;justify-content:center;padding:6px 10px;background:#3f240d;color:#f6ecd4;font:700 17px Assistant,Arial,sans-serif}' +
    '.mzg-b button{min-width:44px;min-height:40px;border:1px solid #b8892f;border-radius:9px;background:#5a3414;color:#fff;font:inherit;cursor:pointer;padding:4px 14px}.mzg-b button:hover{background:#7a4c22}.mzg-b button:disabled{opacity:.35;cursor:default}.mzg-b span{min-width:90px;text-align:center}' +
    '.mzg-w{color:#f6ecd4;font:700 22px Assistant,Arial,sans-serif}.mzg:fullscreen .mzg-b{opacity:.12;transition:opacity .2s;position:absolute;bottom:0;inset-inline:0}.mzg:fullscreen .mzg-b:hover,.mzg:fullscreen .mzg-b:focus-within{opacity:1}';
  async function show(box, file, o) {
    o = o || {};
    if (!document.getElementById('mzg-css')) { const st = document.createElement('style'); st.id = 'mzg-css'; st.textContent = CSS; document.head.appendChild(st); }
    const el = document.createElement('div'); el.className = 'mzg'; el.tabIndex = 0;
    el.innerHTML = '<div class="mzg-s"><div class="mzg-w">פותח את המצגת...</div></div><div class="mzg-b" hidden><button data-d="-1" title="השקופית הקודמת">→ הקודמת</button><span aria-live="polite"></span><button data-d="1" title="השקופית הבאה">הבאה ←</button><button data-d="fs" title="מסך מלא">⛶ מסך מלא</button>' + (o.open ? '<button data-d="open" title="בפאוורפוינט רואים גם הנפשות. יורד עותק, ולוחצים עליו">↗ בפאוורפוינט</button>' : '') + '</div>';
    box.appendChild(el);
    const stage = el.firstChild, bar = el.lastChild, num = bar.querySelector('span');
    let V = null, cur = 0, handle = null, ro = null, dead = false;
    const close = () => { dead = true; if (ro) ro.disconnect(); document.removeEventListener('keydown', key); if (handle) handle.dispose(); if (V) V.destroy(); el.remove(); };
    function draw() {
      const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
      if (handle) handle.dispose();
      const w = Math.floor(Math.min(W, H * V.slideWidth / V.slideHeight)), p = document.createElement('div');
      p.className = 'mzg-p'; p.style.width = w + 'px'; p.style.height = Math.round(w * V.slideHeight / V.slideWidth) + 'px';
      stage.replaceChildren(p);
      handle = V.renderThumbnailToContainer(cur, p, { width: w });
      num.textContent = (cur + 1) + ' מתוך ' + V.slideCount;
      bar.querySelector('[data-d="-1"]').disabled = !cur; bar.querySelector('[data-d="1"]').disabled = cur >= V.slideCount - 1;
    }
    function go(d) { const n = Math.max(0, Math.min(V.slideCount - 1, cur + d)); if (n !== cur) { cur = n; draw(); } }
    // מצגת מימין לשמאל: חץ שמאלה = הבאה. שלט של מצגות שולח PageDown / PageUp
    function key(e) {
      if (!el.isConnected) return close();
      if (e.ctrlKey || e.altKey || e.metaKey || (e.target.closest && e.target.closest('input,textarea,select,.dlg:not(:has(.mzg))'))) return;
      const k = e.key, onBtn = e.target.tagName === 'BUTTON' && (k === ' ' || k === 'Enter');
      if (onBtn) return;
      if (['ArrowLeft', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) go(1); else if (['ArrowRight', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) go(-1);
      else if (k === 'Home') go(-1e6); else if (k === 'End') go(1e6); else return;
      e.preventDefault();
    }
    try {
      const L = await lib(), buf = await file.arrayBuffer();
      const pres = L.buildPresentation(await L.parseZipLazyMedia(buf, L.RECOMMENDED_ZIP_LIMITS), { lazySlides: true });
      if (dead) return close;
      // externalMedia: תמונות מאתרים אחרים שמקושרות במצגת לא נטענות
      V = new L.PptxViewer(document.createElement('div'), { externalMedia: 'block', pdfjs: false });
      V.load(pres);
      if (!V.slideCount) throw new Error('empty');
    } catch (e) { close(); throw e; }
    bar.hidden = false; draw(); el.focus({ preventScroll: true });
    let was = stage.clientWidth + 'x' + stage.clientHeight;
    ro = new ResizeObserver(() => { const now = stage.clientWidth + 'x' + stage.clientHeight; if (now !== was) { was = now; draw(); } }); ro.observe(stage);
    document.addEventListener('keydown', key);
    stage.onclick = e => { if (!e.target.closest('a,video,audio')) go(1); };
    bar.onclick = e => {
      const b = e.target.closest('[data-d]'); if (!b) return;
      if (b.dataset.d === 'open') return o.open();
      if (b.dataset.d === 'fs') { if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); } else go(+b.dataset.d);
    };
    return close;
  }
  return { can, show };
})();
