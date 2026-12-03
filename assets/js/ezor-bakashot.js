// כניסת מורה: ההודעות שהגיעו מתיבת הבקשות (Google Forms), דרך הסקריפט של גוגל.
window.EzBakashot = (function () {
  const { esc, api, date, confirmBox } = window.Ezor;
  let el = null, pw = null, D = null, show = 'new', nav = 0;

  // קישורים ומיילים בתוך התשובה נהיים לחיצים
  function linkify(t) {
    return esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener" dir="ltr">$1</a>')
      .replace(/(^|[\s(])([\w.+-]+@[\w-]+\.[\w.-]+)/g, '$1<a href="mailto:$2" dir="ltr">$2</a>')
      .replace(/\n/g, '<br>');
  }

  async function start(target, password) {
    pw = password;
    // קודם הקבצים שנשלחו מהאתר, ואחריהם ההודעות מהטופס
    target.innerHTML = '<div id="bk-sent"></div><div id="bk-main"></div>';
    el = target.querySelector('#bk-main');
    if (window.EzSentFiles) window.EzSentFiles(target.querySelector('#bk-sent'), pw);
    if (!document.getElementById('nihul-css')) {
      const l = document.createElement('link');
      l.id = 'nihul-css'; l.rel = 'stylesheet'; l.href = '/assets/css/nihul.css';
      document.head.appendChild(l);
    }
    load();
  }

  async function load() {
    const my = ++nav;
    el.innerHTML = '<div class="panel empty">טוען את ההודעות...</div>';
    try { D = await api('bakashot', { pw }); }
    catch (e) {
      if (my !== nav) return;
      el.innerHTML = `<div class="panel"><p class="ez-err" role="alert">${esc(e.message)}</p>
        <p class="muted small">בינתיים אפשר לראות את ההודעות בטופס עצמו, בלשונית "תשובות".</p>
        <button class="btn" id="bk-retry">לנסות שוב</button></div>`;
      el.querySelector('#bk-retry').onclick = load;
      return;
    }
    if (my !== nav) return;
    render();
  }

  function render() {
    const fresh = D.items.filter(x => !x.done).length;
    const list = D.items.filter(x => show === 'all' || (show === 'new' ? !x.done : x.done));
    el.innerHTML = `
      <div class="st-head"><h2>📬 הודעות מתיבת הבקשות</h2>
        <div class="chips bk-show" role="group" aria-label="אילו הודעות להציג">
          <button data-s="new" class="${show === 'new' ? 'on' : ''}">חדשות (${fresh})</button>
          <button data-s="done" class="${show === 'done' ? 'on' : ''}">טופלו (${D.items.length - fresh})</button>
          <button data-s="all" class="${show === 'all' ? 'on' : ''}">הכל (${D.items.length})</button>
        </div>
        <button class="btn ghost sm" id="bk-fresh">רענון</button></div>
      ${list.length ? list.map(card).join('') : `<div class="panel empty">${show === 'new' ? 'אין הודעות חדשות. 👍' : 'אין כאן הודעות.'}</div>`}`;
    el.querySelectorAll('.bk-show button').forEach(b => b.onclick = () => { show = b.dataset.s; render(); });
    el.querySelector('#bk-fresh').onclick = load;
    el.querySelectorAll('[data-done]').forEach(b => b.onclick = () => mark(b.dataset.key, b.dataset.done === '1', b));
  }

  function card(x) {
    return `<article class="panel bk-card${x.done ? ' bk-done' : ''}">
      <header><span class="bk-time">${esc(date(x.time)) || esc(x.time)}</span>${x.done ? '<span class="bk-tag">✓ טופל</span>' : '<span class="bk-tag bk-new">חדש</span>'}</header>
      <dl>${x.fields.map(f => `<dt>${esc(f.q)}</dt><dd>${linkify(f.a)}</dd>`).join('')}</dl>
      <button class="btn ${x.done ? 'ghost' : 'gold'} sm" data-key="${esc(x.key)}" data-done="${x.done ? '' : '1'}">${x.done ? '↩️ להחזיר לחדשות' : '✓ סמן כטופל'}</button>
    </article>`;
  }

  async function mark(key, done, btn) {
    btn.disabled = true;
    try {
      await api('bakashaTupal', { pw, key, done });
      const it = D.items.find(x => x.key === key);
      if (it) it.done = done;
      render();
    } catch (e) {
      btn.disabled = false;
      confirmBox(e.message, 'אישור', 'סגירה');
    }
  }

  return start;
})();
