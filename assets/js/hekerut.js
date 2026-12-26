// דף ההיכרות של אזור התלמיד: המצגת, ובקשת ההרשמה למי שאין לו שם משתמש.
(function () {
  const E = window.Ezor, box = document.getElementById('hk');
  if (!box || !E) return;
  const { esc, api } = E, K = window.Kol;
  const slides = [...box.querySelectorAll('.hk-s')], bar = box.querySelector('.hk-bar'), dots = bar.querySelector('.hk-dots'), num = bar.querySelector('.hk-num');
  const isFull = () => document.fullscreenElement === box;
  let cur = 0;

  box.querySelectorAll('[data-shlomi]').forEach(el => { el.innerHTML = window.Dmut ? window.Dmut.svgCopy() : ''; });

  /* ---------- המצגת ---------- */
  function show(n) {
    cur = Math.max(0, Math.min(slides.length - 1, n));
    slides.forEach((s, k) => { s.hidden = k !== cur; });
    dots.innerHTML = slides.map((s, k) => `<i class="${k === cur ? 'on' : k < cur ? 'was' : ''}"></i>`).join('');
    num.textContent = (cur + 1) + ' מתוך ' + slides.length;
    bar.querySelector('[data-d="-1"]').disabled = !cur;
    bar.querySelector('[data-d="1"]').disabled = cur === slides.length - 1;
  }
  async function toForm() {
    if (isFull()) { try { await document.exitFullscreen(); } catch (e) {} }
    document.getElementById('harshama').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const f = document.getElementById('hk-form');
    if (f) f.elements.name.focus({ preventScroll: true });
  }
  box.classList.add('js');
  bar.hidden = false;
  const full = bar.querySelector('.hk-full');
  if (!box.requestFullscreen) full.hidden = true;
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-d],[data-go],[data-form]');
    if (!b) return;
    if ('form' in b.dataset) return toForm();
    if (b.dataset.d === 'full') return isFull() ? document.exitFullscreen() : box.requestFullscreen().catch(() => {});
    show(cur + Number(b.dataset.d || b.dataset.go));
  });
  document.addEventListener('fullscreenchange', () => { full.textContent = isFull() ? '✕ יציאה ממסך מלא' : '⛶ מסך מלא'; });
  // מימין לשמאל: חץ שמאלה = הבא. שלט של מצגות שולח PageDown / PageUp, ולכן הם פעילים רק במסך מלא
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.target.closest('input,textarea,select')) return;
    const f = isFull(), k = e.key, onBtn = e.target.closest('button,a');
    if (k === 'ArrowLeft' || (f && (k === 'PageDown' || (k === ' ' && !onBtn)))) show(cur + 1);
    else if (k === 'ArrowRight' || (f && k === 'PageUp')) show(cur - 1);
    else return;
    e.preventDefault();
  });
  let x0 = null, y0 = 0;
  box.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
  box.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) show(cur + (dx > 0 ? 1 : -1));
  }, { passive: true });

  /* ---------- השאלה לדוגמה ---------- */
  const q = document.getElementById('hk-q'), res = q.querySelector('.hk-res');
  q.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    const ok = b.dataset.a === '1';
    b.classList.add(ok ? 'ok' : 'no');
    if (!ok) { b.disabled = true; res.innerHTML = '<p>לא נורא, מנסים שוב</p>'; K.soft(); return; }
    q.querySelectorAll('[data-a]').forEach(x => { x.disabled = true; });
    res.innerHTML = '<p><span class="hk-stars"></span> <b>10 נקודות!</b></p>';
    E.popStars(res.querySelector('.hk-stars'), 3);
    E.confetti(60);
    K.stars(3);
  });

  show(0);

  /* ---------- בקשת הרשמה ---------- */
  const form = document.getElementById('hk-form');
  if (!form) return;
  const msg = form.querySelector('.hk-msg'), btn = form.querySelector('[type=submit]');
  const err = (html, field) => { msg.innerHTML = '<p class="ez-err">' + html + '</p>'; if (field) form.elements[field].focus(); };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const v = n => form.elements[n].value.trim();
    msg.innerHTML = '';
    if (v('name').length < 2) return err('כתבו את השם שלכם', 'name');
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v('mail'))) return err('כתובת המייל לא נראית נכונה. כדאי לבדוק אותה שוב', 'mail');
    btn.disabled = true; btn.textContent = 'שולח...';
    try {
      await api('mitanyen', { name: v('name'), mail: v('mail'), who: v('who'), mosad: v('mosad'), note: v('note'), atar: v('atar') });
      form.outerHTML = `<div class="panel hk-done" tabindex="-1" role="status"><div class="hk-boy" aria-hidden="true">${window.Dmut ? window.Dmut.svgCopy() : ''}</div>
        <div><h3>הבקשה נרשמה, תודה!</h3><p>כשיהיה אפשר להצטרף נכתוב אל <b dir="ltr">${esc(v('mail'))}</b></p><p class="muted">טעיתם בכתובת? רעננו את הדף ושלחו שוב.</p></div></div>`;
      document.querySelector('.hk-done').focus();
    } catch (x) {
      btn.disabled = false; btn.textContent = 'שליחת הבקשה';
      // הקוד בגוגל עוד לא עודכן: לא מראים למבקרים הסבר טכני
      if (/הקוד החדש/.test(x.message)) err('ההרשמה כאן תיפתח בימים הקרובים. בינתיים אפשר לכתוב לנו <a href="/bakashot/">בתיבת הבקשות</a>');
      else err(esc(x.message));
    }
  });
})();
