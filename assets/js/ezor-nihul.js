// כניסת מורה: ניהול האתר (כל מה שיש ב-Pages CMS) מתוך הלשונית "ניהול האתר".
// מבנה הטפסים נקרא מהקובץ .pages.yml של האתר, כך שכל שינוי שם מופיע גם כאן.
// השמירה עוברת דרך הסקריפט של גוגל, שהוא היחיד שמחזיק את המפתח ל-GitHub.
window.EzNihul = (function () {
  const E = window.Ezor;
  const { esc, api, heb, confirmBox } = E;

  let el = null, pw = null, CFG = null;
  let dirty = false;        // יש שינויים שלא נשמרו
  let nav = 0;              // מספר המסך הנוכחי (כדי שתשובה מאוחרת לא תדרוס מסך חדש)
  const lists = {};         // רשימות שכבר נטענו, לפי תיקייה

  const ICONS = { chomarim: '📚', kelim: '🎲', chiddushim: '📜', hodaot: '📢', odot: 'ℹ️', hagdarot: '⚙️', perakim_mishna: '📖', perakim_gemara: '📖', aramit: '🔤' };
  // כתובת הדף באתר לפי התיקייה (כמו ב-_config.yml)
  const PAGES = { _chomarim: '/sifriya/', _chiddushim: '/chiddushim/', _kelim: '/kelim/' };
  const MAX = 20 * 1024 * 1024;

  /* ---------- טעינת ספריות ---------- */
  const loaded = {};
  function script(src) {
    if (!loaded[src]) loaded[src] = new Promise((ok, bad) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = () => bad(new Error('לא הצלחתי לטעון את ' + src));
      document.head.appendChild(s);
    });
    return loaded[src];
  }
  function libs() {
    if (!document.getElementById('nihul-css')) {
      const l = document.createElement('link');
      l.id = 'nihul-css'; l.rel = 'stylesheet'; l.href = '/assets/css/nihul.css';
      document.head.appendChild(l);
    }
    return Promise.all(['js-yaml.min.js', 'marked.min.js', 'turndown.js'].map(f => script('/assets/js/vendor/' + f)));
  }

  /* ---------- YAML וקבצים ---------- */
  const YOPT = () => ({ schema: jsyaml.CORE_SCHEMA });
  const yload = t => jsyaml.load(t || '', YOPT());
  const ydump = o => jsyaml.dump(o, Object.assign(YOPT(), { lineWidth: -1, noRefs: true, quotingType: '"' }));
  // שורות ההערה (#) שבראש קובץ yml נשמרות כמו שהן
  const topComments = t => ((/^(?:\s*#.*\r?\n)+/.exec(t || '') || [''])[0]);

  function splitMd(text) {
    const m = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/.exec(text || '');
    if (!m) return { data: {}, body: text || '' };
    let data = {};
    try { data = yload(m[1]) || {}; } catch (e) { throw new Error('לא הצלחתי לקרוא את ראש הקובץ: ' + e.message); }
    return { data, body: m[2] };
  }
  function joinMd(data, body) {
    return '---\n' + ydump(data) + '---\n' + (body || '');
  }

  const pad = n => String(n).padStart(2, '0');
  function todayIso() { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fileName(tpl) {
    const d = new Date();
    const v = { year: d.getFullYear(), month: pad(d.getMonth() + 1), day: pad(d.getDate()), hour: pad(d.getHours()), minute: pad(d.getMinutes()), second: pad(d.getSeconds()) };
    return String(tpl || '{year}-{month}-{day}-{hour}{minute}{second}.md').replace(/\{(\w+)\}/g, (_, k) => v[k] != null ? v[k] : '');
  }
  const asDate = v => v instanceof Date ? v.toISOString().slice(0, 10) : String(v == null ? '' : v).slice(0, 10);

  // שדה מלא (כולל מה שבא מ-components)
  function full(f) {
    if (!f.component) return f;
    const c = (CFG.components || {})[f.component] || {};
    const out = Object.assign({}, c, f);
    delete out.component;
    out.options = Object.assign({}, c.options || {}, f.options || {});
    return out;
  }
  const fieldsOf = sec => (sec.fields || []).map(full);
  const mediaOf = name => (CFG.media || []).find(m => m.name === name) || (CFG.media || [])[0] || null;

  /* ---------- תצוגה ---------- */
  function show(html) { el.innerHTML = html; el.querySelectorAll('[data-go]').forEach(b => b.onclick = () => leave(() => go(b.dataset.go))); }
  const err = m => '<p class="ez-err" role="alert">' + esc(m) + '</p>';
  const crumbs = (...parts) => `<nav class="nh-crumbs">${parts.map((p, i) => i < parts.length - 1 ? `<button class="nh-link" data-go="${esc(p[1])}">${esc(p[0])}</button> ‹ ` : `<b>${esc(p[0])}</b>`).join('')}</nav>`;
  const secBy = name => (CFG.content || []).find(s => s.name === name);

  function leave(fn) {
    if (!dirty) return fn();
    confirmBox('יש שינויים שלא נשמרו. לצאת בלי לשמור?', 'לצאת בלי לשמור', 'להישאר').then(y => { if (y) { dirty = false; fn(); } });
  }
  function go(where) {
    if (!where || where === 'home') return home();
    const sec = secBy(where);
    if (!sec) return home();
    if (sec.type === 'collection') return collection(sec);
    return single(sec);
  }

  async function start(target, password) {
    el = target; pw = password; dirty = false;
    const my = ++nav;
    show('<div class="panel empty">טוען את ניהול האתר...</div>');
    try {
      await libs();
      if (!CFG) {
        const r = await api('nihulConfig', { pw });
        CFG = jsyaml.load(r.config) || {};
      }
      if (my === nav && el.isConnected) home();
    } catch (e) {
      show(`<div class="panel nh-setup">${err(e.message)}
        <p class="muted small">אם עוד לא עשית את ההכנה החד־פעמית (המפתח מ-GitHub), זה המצב הרגיל. בינתיים אפשר להמשיך לנהל דרך <a href="https://app.pagescms.org" target="_blank" rel="noopener">Pages CMS</a>.</p>
        <button class="btn" id="nh-retry">לנסות שוב</button></div>`);
      document.getElementById('nh-retry').onclick = () => start(el, pw);
    }
  }

  function home() {
    dirty = false; nav++;
    const secs = (CFG.content || []);
    show(`
      <div class="panel nh-home">
        <h2>🛠️ ניהול האתר</h2>
        <p class="muted small">כל שינוי שנשמר כאן מופיע באתר אחרי דקה או שתיים. כל גרסה נשמרת ב-GitHub, כך שאפשר תמיד להחזיר.</p>
        <div class="nh-grid">${secs.map(s => `<button class="nh-tile" data-go="${esc(s.name)}"><span>${ICONS[s.name] || '📄'}</span>${esc(s.label || s.name)}</button>`).join('')}</div>
      </div>`);
  }

  /* ---------- אוסף (ספרייה, תוכנות, חידושים) ---------- */
  async function collection(sec, fresh) {
    dirty = false;
    const my = ++nav;
    const view = sec.view || {};
    const primary = view.primary || 'title';
    const cols = (view.fields || [primary]).filter(f => f !== primary);
    const fl = Object.fromEntries(fieldsOf(sec).map(f => [f.name, f]));
    const top = crumbs(['ניהול האתר', 'home'], [sec.label || sec.name]);
    const addBtn = sec.create === false ? '' : `<button class="btn gold" id="nh-add">➕ ${esc((sec.create && sec.create.label) || 'הוספה')}</button>`;
    show(`${top}<div class="panel"><div class="nh-head"><h2>${ICONS[sec.name] || ''} ${esc(sec.label)}</h2>${addBtn}</div><div class="empty">טוען את הרשימה...</div></div>`);
    if (document.getElementById('nh-add')) document.getElementById('nh-add').onclick = () => item(sec, null);
    let files;
    try {
      if (fresh || !lists[sec.path]) {
        const r = await api('nihulList', { pw, dir: sec.path, withHead: true });
        lists[sec.path] = r.files.filter(f => /\.(md|markdown)$/i.test(f.name)).map(f => {
          let d = {};
          try { d = yload(f.head) || {}; } catch (e) {}
          return Object.assign(f, { data: d });
        });
      }
      files = lists[sec.path];
    } catch (e) { if (my === nav) show(top + '<div class="panel">' + err(e.message) + '</div>'); return; }
    if (my !== nav) return;

    const sortKey = (view.default && view.default.sort) || 'date';
    const desc = !view.default || view.default.order !== 'asc';
    const sorted = files.slice().sort((a, b) => {
      const x = String(a.data[sortKey] == null ? a.name : asDate(a.data[sortKey])), y = String(b.data[sortKey] == null ? b.name : asDate(b.data[sortKey]));
      return (x < y ? -1 : x > y ? 1 : 0) * (desc ? -1 : 1);
    });
    const searchIn = view.search || [primary];
    const cell = (f, name) => {
      const v = f.data[name], t = fl[name] && fl[name].type;
      if (v == null || v === '') return '';
      if (t === 'date') return heb(asDate(v));
      if (Array.isArray(v)) return v.join(', ');
      if (typeof v === 'boolean') return v ? '✓' : '';
      return String(v);
    };
    const rowsHtml = list => list.length ? list.map(f => `
      <button class="nh-row" data-path="${esc(f.path)}"><b>${esc(f.data[primary] || f.name)}</b>${cols.map(c => `<small>${esc(cell(f, c))}</small>`).join('')}</button>`).join('')
      : '<p class="empty">אין כאן עדיין כלום.</p>';

    el.querySelector('.panel').innerHTML = `
      <div class="nh-head"><h2>${ICONS[sec.name] || ''} ${esc(sec.label)} <small class="muted">(${files.length})</small></h2>${addBtn}</div>
      <input type="search" class="nh-search" placeholder="חיפוש..." aria-label="חיפוש">
      <div class="nh-list">${rowsHtml(sorted)}</div>`;
    const bind = () => el.querySelectorAll('.nh-row').forEach(b => b.onclick = () => item(sec, files.find(f => f.path === b.dataset.path)));
    if (document.getElementById('nh-add')) document.getElementById('nh-add').onclick = () => item(sec, null);
    el.querySelector('.nh-search').oninput = e => {
      const q = e.target.value.trim();
      const list = q ? sorted.filter(f => searchIn.some(k => [].concat(f.data[k] == null ? [] : f.data[k]).join(' ').includes(q))) : sorted;
      el.querySelector('.nh-list').innerHTML = rowsHtml(list);
      bind();
    };
    bind();
  }

  async function item(sec, file) {
    dirty = false;
    const my = ++nav;
    const fields = fieldsOf(sec);
    const top = crumbs(['ניהול האתר', 'home'], [sec.label, sec.name], [file ? (file.data.title || file.name) : ((sec.create && sec.create.label) || 'חדש')]);
    let data = {}, body = '', sha = null, path;
    if (file) {
      show(top + '<div class="panel empty">פותח...</div>');
      try {
        const r = await api('nihulGet', { pw, path: file.path });
        if (!r.exists) throw new Error('הקובץ כבר לא קיים. אולי נמחק.');
        if (my !== nav) return;
        ({ data, body } = splitMd(r.text)); sha = r.sha; path = r.path;
      } catch (e) { if (my === nav) show(top + '<div class="panel">' + err(e.message) + '</div>'); return; }
    } else {
      path = sec.path + '/' + fileName(sec.filename);
    }
    const page = PAGES[sec.path] && file ? PAGES[sec.path] + file.name.replace(/\.(md|markdown)$/i, '') + '/' : '';
    show(`${top}
      <form class="panel nh-form" novalidate>
        <div class="nh-fields">${fieldsHtml(fields, data, body, !file)}</div>
        <div class="nh-msg" aria-live="polite"></div>
        <div class="nh-actions">
          <button class="btn gold" type="submit">💾 שמירה</button>
          ${page ? `<a class="btn ghost" href="${esc(page)}" target="_blank" rel="noopener">לראות באתר</a>` : ''}
          ${file ? '<button class="btn ghost nh-del" type="button">🗑️ מחיקה</button>' : ''}
        </div>
      </form>`);
    const form = el.querySelector('.nh-form');
    const box = form.querySelector('.nh-fields');
    bindFields(box, fields, body);
    form.addEventListener('input', () => { dirty = true; });
    form.addEventListener('change', () => { dirty = true; });
    form.onsubmit = async e => {
      e.preventDefault();
      let out;
      try { out = readFields(box, fields, data); } catch (x) { msg(form, x.message, true); return; }
      const title = out.data.title || sec.label;
      msg(form, 'שומר...');
      lock(form, true);
      try {
        const r = await api('nihulSave', { pw, path, sha, text: joinMd(out.data, out.body), title });
        const was = !sha; sha = r.sha; dirty = false;
        delete lists[sec.path];
        const link = PAGES[sec.path] ? PAGES[sec.path] + path.split('/').pop().replace(/\.(md|markdown)$/i, '') + '/' : '';
        msg(form, `✓ נשמר. השינוי יופיע באתר בעוד דקה או שתיים.${link ? ` <a href="${esc(link)}" target="_blank" rel="noopener">לראות באתר</a>` : ''}`, false, true);
        if (was) {
          // מעכשיו זה קובץ קיים: אפשר להמשיך לערוך ולמחוק
          file = { path, name: path.split('/').pop(), data: out.data };
          const act = form.querySelector('.nh-actions');
          if (!act.querySelector('.nh-del')) { act.insertAdjacentHTML('beforeend', '<button class="btn ghost nh-del" type="button">🗑️ מחיקה</button>'); bindDel(); }
        }
        data = out.data;
      } catch (x) { msg(form, x.message, true); }
      lock(form, false);
    };
    function bindDel() {
      const d = form.querySelector('.nh-del');
      if (d) d.onclick = async () => {
        if (!await confirmBox('למחוק את "' + (data.title || file.name) + '" מהאתר?', 'כן, למחוק', 'ביטול')) return;
        msg(form, 'מוחק...'); lock(form, true);
        try {
          await api('nihulDelete', { pw, path, sha, title: data.title || file.name });
          dirty = false; delete lists[sec.path];
          collection(sec, true);
        } catch (x) { msg(form, x.message, true); lock(form, false); }
      };
    }
    bindDel();
  }

  /* ---------- קובץ אחד (הודעות, אודות, הגדרות, פרקים מוכנים) ---------- */
  async function single(sec) {
    dirty = false;
    const my = ++nav;
    const fields = fieldsOf(sec);
    const top = crumbs(['ניהול האתר', 'home'], [sec.label || sec.name]);
    const isMd = /\.(md|markdown)$/i.test(sec.path);
    show(top + '<div class="panel empty">פותח...</div>');
    let text = '', sha = null;
    try {
      const r = await api('nihulGet', { pw, path: sec.path });
      if (my !== nav) return;
      if (r.exists) { text = r.text; sha = r.sha; }
    } catch (e) { if (my === nav) show(top + '<div class="panel">' + err(e.message) + '</div>'); return; }
    let data, body = '';
    try {
      if (isMd) ({ data, body } = splitMd(text));
      else data = yload(text);
    } catch (e) { show(top + '<div class="panel">' + err('לא הצלחתי לקרוא את הקובץ: ' + e.message) + '</div>'); return; }
    const comments = isMd ? '' : topComments(text);

    if (sec.list) {
      let items = Array.isArray(data) ? data : [];
      const card = (d, i) => `<fieldset class="nh-item"><legend>${i + 1}. ${esc(d[(fields.find(f => f.type === 'string') || {}).name] || '')}</legend>
        <div class="nh-fields">${fieldsHtml(fields, d, '', false)}</div>
        <div class="nh-item-act"><button type="button" class="btn ghost sm" data-up>⬆️</button><button type="button" class="btn ghost sm" data-down>⬇️</button><button type="button" class="btn ghost sm" data-rm>🗑️ הסרה</button></div></fieldset>`;
      show(`${top}
        <form class="panel nh-form" novalidate>
          <div class="nh-head"><h2>${ICONS[sec.name] || ''} ${esc(sec.label)}</h2><button type="button" class="btn gold" id="nh-add">➕ הוספה</button></div>
          ${sec.name === 'hodaot' ? '<p class="muted small">ההודעה הראשונה ברשימה מופיעה ראשונה. אחרי התאריך "להציג עד" ההודעה נעלמת מעצמה.</p>' : ''}
          <div class="nh-items"></div>
          <div class="nh-msg" aria-live="polite"></div>
          <div class="nh-actions"><button class="btn gold" type="submit">💾 שמירה</button></div>
        </form>`);
      const form = el.querySelector('.nh-form'), wrap = form.querySelector('.nh-items');
      // קוראים את מה שכתוב עכשיו בטופס לפני כל שינוי סדר
      const sync = () => { items = [...wrap.querySelectorAll('.nh-item')].map((c, i) => readFields(c.querySelector('.nh-fields'), fields, items[i] || {}, true).data); };
      const draw = () => {
        wrap.innerHTML = items.length ? items.map(card).join('') : '<p class="empty">הרשימה ריקה.</p>';
        wrap.querySelectorAll('.nh-item').forEach((c, i) => {
          bindFields(c.querySelector('.nh-fields'), fields, '');
          c.querySelector('[data-up]').onclick = () => { sync(); if (i > 0) { [items[i - 1], items[i]] = [items[i], items[i - 1]]; dirty = true; draw(); } };
          c.querySelector('[data-down]').onclick = () => { sync(); if (i < items.length - 1) { [items[i + 1], items[i]] = [items[i], items[i + 1]]; dirty = true; draw(); } };
          c.querySelector('[data-rm]').onclick = async () => { if (!await confirmBox('להסיר את הפריט הזה מהרשימה?', 'כן, להסיר', 'ביטול')) return; sync(); items.splice(i, 1); dirty = true; draw(); };
        });
      };
      draw();
      document.getElementById('nh-add').onclick = () => {
        sync();
        const d = {};
        fields.forEach(f => { if (f.type === 'date' && f.required) d[f.name] = todayIso(); });
        // הודעה חדשה - בראש הרשימה. שאר הרשימות - בסוף
        if (sec.name === 'hodaot') items.unshift(d); else items.push(d);
        dirty = true; draw();
        const c = wrap.querySelectorAll('.nh-item')[sec.name === 'hodaot' ? 0 : items.length - 1];
        if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); const inp = c.querySelector('input,textarea'); if (inp) inp.focus(); }
      };
      form.addEventListener('input', () => { dirty = true; });
      form.addEventListener('change', () => { dirty = true; });
      form.onsubmit = async e => {
        e.preventDefault();
        let out;
        try { out = [...wrap.querySelectorAll('.nh-item')].map((c, i) => readFields(c.querySelector('.nh-fields'), fields, items[i] || {}).data); }
        catch (x) { msg(form, x.message, true); return; }
        await saveSingle(form, sec, comments + ydump(out), () => sha, s => { sha = s; items = out; });
      };
      return;
    }

    // קובץ עם טופס אחד
    data = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
    show(`${top}
      <form class="panel nh-form" novalidate>
        <h2>${ICONS[sec.name] || ''} ${esc(sec.label)}</h2>
        <div class="nh-fields">${fieldsHtml(fields, data, body, false)}</div>
        <div class="nh-msg" aria-live="polite"></div>
        <div class="nh-actions"><button class="btn gold" type="submit">💾 שמירה</button>${sec.path === 'odot/index.md' ? '<a class="btn ghost" href="/odot/" target="_blank" rel="noopener">לראות באתר</a>' : ''}</div>
      </form>`);
    const form = el.querySelector('.nh-form'), box = form.querySelector('.nh-fields');
    bindFields(box, fields, body);
    form.addEventListener('input', () => { dirty = true; });
    form.addEventListener('change', () => { dirty = true; });
    form.onsubmit = async e => {
      e.preventDefault();
      let out;
      try { out = readFields(box, fields, data); } catch (x) { msg(form, x.message, true); return; }
      const txt = isMd ? joinMd(out.data, out.body) : comments + ydump(out.data);
      await saveSingle(form, sec, txt, () => sha, s => { sha = s; data = out.data; });
    };
  }

  async function saveSingle(form, sec, text, getSha, done) {
    msg(form, 'שומר...'); lock(form, true);
    try {
      const r = await api('nihulSave', { pw, path: sec.path, sha: getSha(), text, title: sec.label });
      done(r.sha); dirty = false;
      msg(form, '✓ נשמר. השינוי יופיע באתר בעוד דקה או שתיים.', false, true);
    } catch (x) { msg(form, x.message, true); }
    lock(form, false);
  }

  function msg(form, text, bad, html) {
    const m = form.querySelector('.nh-msg');
    m.className = 'nh-msg' + (bad ? ' ez-err' : text.startsWith('✓') ? ' nh-ok' : '');
    m.innerHTML = html ? text : esc(text);
    if (bad || text.startsWith('✓')) m.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function lock(form, on) { form.querySelectorAll('button').forEach(b => { b.disabled = on; }); }

  /* ---------- שדות הטופס ---------- */
  let uid = 0;
  function fieldsHtml(fields, data, body, isNew) {
    return fields.map(f => {
      if (f.hidden) return '';
      const id = 'nh' + (++uid);
      let v = f.name === 'body' && f.type === 'rich-text' ? body : data[f.name];
      if (v == null && isNew && f.default != null) v = f.default;
      if (v == null && isNew && f.type === 'date' && f.required) v = todayIso();
      const lab = `<label for="${id}">${esc(f.label || f.name)}${f.required ? ' <span class="nh-req" title="חובה">*</span>' : ''}</label>`;
      const desc = f.description ? `<small class="muted nh-desc">${esc(f.description)}</small>` : '';
      const o = f.options || {};
      let input;
      switch (f.type) {
        case 'text':
          input = `<textarea id="${id}" rows="3">${esc(v)}</textarea>`; break;
        case 'boolean':
          return `<div class="nh-field nh-bool" data-f="${esc(f.name)}"><label><input type="checkbox" id="${id}" ${v === true ? 'checked' : ''}> ${esc(f.label || f.name)}</label>${desc}</div>`;
        case 'date': {
          const d = v ? asDate(v) : '';
          input = `<span class="nh-date"><input type="date" id="${id}" value="${esc(d)}"> <small class="muted" data-heb>${d ? esc(heb(d)) : ''}</small></span>`; break;
        }
        case 'select': {
          const vals = (o.values || []).map(x => typeof x === 'object' ? x : { value: x, label: x });
          if (o.multiple) {
            const cur = [].concat(v == null ? [] : v).map(String);
            cur.forEach(c => { if (c && !vals.some(x => String(x.value) === c)) vals.push({ value: c, label: c }); });
            input = `<div class="nh-chips" role="group" aria-label="${esc(f.label)}">${vals.map(x => `<label class="${cur.includes(String(x.value)) ? 'on' : ''}"><input type="checkbox" value="${esc(x.value)}" ${cur.includes(String(x.value)) ? 'checked' : ''}>${esc(x.label)}</label>`).join('')}</div>`;
          } else {
            const cur = String(Array.isArray(v) ? (v[0] || '') : (v == null ? '' : v));
            if (cur && !vals.some(x => String(x.value) === cur)) vals.push({ value: cur, label: cur });
            input = `<select id="${id}"><option value="">${f.required ? 'לבחור...' : '(בלי)'}</option>${vals.map(x => `<option value="${esc(x.value)}" ${String(x.value) === cur ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select>`;
          }
          break;
        }
        case 'file':
        case 'image': {
          const m = mediaOf(o.media);
          const acc = (o.extensions || (m && m.extensions) || []).map(x => '.' + x).join(',');
          input = `<div class="nh-file">
            <input type="text" id="${id}" value="${esc(v)}" dir="ltr" placeholder="(אין קובץ)">
            <span class="nh-file-act">
              <button type="button" class="btn sm" data-up>📤 העלאת קובץ</button>
              <button type="button" class="btn ghost sm" data-pick>📂 קבצים קיימים</button>
              <a class="btn ghost sm" data-see target="_blank" rel="noopener" ${v ? `href="${esc(v)}"` : 'hidden'}>👁️ פתיחה</a>
              <input type="file" hidden ${acc ? `accept="${esc(acc)}"` : ''}>
            </span>
            <small class="nh-prog muted"></small></div>`;
          break;
        }
        case 'rich-text':
          input = `<div class="nh-rich" data-mode="visual">
            <div class="nh-tools" role="toolbar">
              <button type="button" data-cmd="bold" title="מודגש"><b>B</b></button>
              <button type="button" data-cmd="italic" title="נטוי"><i>I</i></button>
              <button type="button" data-cmd="h2" title="כותרת">כותרת</button>
              <button type="button" data-cmd="h3" title="כותרת קטנה">כותרת קטנה</button>
              <button type="button" data-cmd="ul" title="רשימה">• רשימה</button>
              <button type="button" data-cmd="ol" title="רשימה ממוספרת">1. רשימה</button>
              <button type="button" data-cmd="link" title="קישור">🔗 קישור</button>
              <button type="button" data-cmd="mode" class="nh-mode" title="מעבר בין תצוגה רגילה לטקסט">עריכה כטקסט</button>
            </div>
            <div class="nh-visual" contenteditable="true" id="${id}" aria-label="${esc(f.label)}"></div>
            <textarea class="nh-raw" rows="14" hidden dir="auto"></textarea>
            <small class="muted nh-rich-note" hidden></small>
          </div>`;
          break;
        default:
          input = `<input type="text" id="${id}" value="${esc(v)}">`;
      }
      return `<div class="nh-field" data-f="${esc(f.name)}" data-t="${esc(f.type)}">${lab}${desc}${input}</div>`;
    }).join('');
  }

  function bindFields(box, fields, body) {
    fields.forEach(f => {
      const w = box.querySelector(`.nh-field[data-f="${CSS.escape(f.name)}"]`);
      if (!w) return;
      if (f.type === 'date') {
        const i = w.querySelector('input'), h = w.querySelector('[data-heb]');
        i.addEventListener('change', () => { h.textContent = i.value ? heb(i.value) : ''; });
      }
      if (f.type === 'select' && (f.options || {}).multiple) {
        w.querySelectorAll('.nh-chips input').forEach(c => c.addEventListener('change', () => c.parentNode.classList.toggle('on', c.checked)));
      }
      if (f.type === 'file' || f.type === 'image') bindFile(w, f);
      if (f.type === 'rich-text') bindRich(w, body);
    });
  }

  function readFields(box, fields, old, loose) {
    const data = Object.assign({}, old);
    let body;
    const missing = [];
    fields.forEach(f => {
      if (f.hidden) { if (data[f.name] == null && f.default != null) data[f.name] = f.default; return; }
      const w = box.querySelector(`.nh-field[data-f="${CSS.escape(f.name)}"]`);
      if (!w) return;
      let v;
      if (f.type === 'boolean') v = w.querySelector('input').checked;
      else if (f.type === 'select' && (f.options || {}).multiple) v = [...w.querySelectorAll('.nh-chips input:checked')].map(c => c.value);
      else if (f.type === 'select') v = w.querySelector('select').value;
      else if (f.type === 'rich-text') v = w._read();
      else if (f.type === 'text') v = w.querySelector('textarea').value.replace(/\s+$/, '');
      else v = w.querySelector('input').value.trim();
      const empty = v == null || v === '' || (Array.isArray(v) && !v.length);
      if (f.required && empty && f.type !== 'boolean') missing.push(f.label || f.name);
      if (f.name === 'body' && f.type === 'rich-text') { body = v; return; }
      if (empty) delete data[f.name];
      else data[f.name] = v;
    });
    if (missing.length && !loose) throw new Error('חסר: ' + missing.join(', '));
    // סדר השדות בקובץ כמו בטופס, ושדות אחרים שהיו בקובץ - בסוף
    const ordered = {};
    fields.forEach(f => { if (f.name in data) ordered[f.name] = data[f.name]; });
    Object.keys(data).forEach(k => { if (!(k in ordered)) ordered[k] = data[k]; });
    return { data: ordered, body: body == null ? '' : body };
  }

  /* ---------- קבצים ---------- */
  function bindFile(w, f) {
    const m = mediaOf((f.options || {}).media);
    const txt = w.querySelector('input[type=text]'), see = w.querySelector('[data-see]'), prog = w.querySelector('.nh-prog');
    const pick = w.querySelector('input[type=file]');
    const set = v => { txt.value = v; if (v) { see.href = v; see.hidden = false; } else see.hidden = true; txt.dispatchEvent(new Event('input', { bubbles: true })); };
    const toUrl = p => m ? '/' + String(m.output || m.input).replace(/^\/|\/$/g, '') + '/' + p.slice(String(m.input).replace(/^\/|\/$/g, '').length + 1) : '/' + p;
    txt.addEventListener('change', () => set(txt.value.trim()));
    w.querySelector('[data-up]').onclick = () => pick.click();
    pick.onchange = async () => {
      const file = pick.files[0];
      pick.value = '';
      if (!file) return;
      if (file.size > MAX) { prog.className = 'nh-prog ez-err'; prog.textContent = 'הקובץ גדול מ-20MB. מעלים אותו ל-Google Drive, משתפים "כל מי שיש לו את הקישור", ומדביקים את הקישור בשדה הקישור.'; return; }
      if (!m) { prog.textContent = 'לא מוגדרת תיקייה לקבצים'; return; }
      prog.className = 'nh-prog muted';
      prog.textContent = '⏳ מעלה את "' + file.name + '"... (קובץ גדול יכול לקחת כמה דקות)';
      w.querySelectorAll('button').forEach(b => { b.disabled = true; });
      try {
        const data = await new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => bad(new Error('לא הצלחתי לקרוא את הקובץ')); r.readAsDataURL(file); });
        const r = await api('nihulUpload', { pw, dir: String(m.input).replace(/^\/|\/$/g, ''), name: file.name, data });
        delete lists['media:' + m.name];
        set(toUrl(r.path));
        prog.textContent = '✓ הקובץ עלה. לא לשכוח ללחוץ "שמירה".';
      } catch (e) { prog.className = 'nh-prog ez-err'; prog.textContent = e.message; }
      w.querySelectorAll('button').forEach(b => { b.disabled = false; });
    };
    w.querySelector('[data-pick]').onclick = async () => {
      if (!m) return;
      const o = document.createElement('div');
      o.className = 'ez-modal';
      o.innerHTML = '<div class="ez-modal-box nh-picker"><h3>' + esc(m.label || 'קבצים') + '</h3><div class="nh-pick-list empty">טוען...</div><button class="btn ghost" data-x>סגירה</button></div>';
      document.body.appendChild(o);
      o.querySelector('[data-x]').onclick = () => o.remove();
      o.addEventListener('click', e => { if (e.target === o) o.remove(); });
      try {
        const key = 'media:' + m.name;
        if (!lists[key]) lists[key] = (await api('nihulList', { pw, dir: String(m.input).replace(/^\/|\/$/g, '') })).files;
        const exts = (f.options || {}).extensions || m.extensions;
        const files = lists[key].filter(x => !exts || exts.some(e => x.name.toLowerCase().endsWith('.' + e)));
        const box = o.querySelector('.nh-pick-list');
        box.className = 'nh-pick-list';
        box.innerHTML = files.length ? files.map(x => `<button class="nh-row" data-p="${esc(x.path)}" dir="ltr"><b>${esc(x.name)}</b><small>${Math.max(1, Math.round(x.size / 1024))} KB</small></button>`).join('') : '<p class="empty">אין עדיין קבצים.</p>';
        box.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { set(toUrl(b.dataset.p)); o.remove(); });
      } catch (e) { o.querySelector('.nh-pick-list').outerHTML = err(e.message); }
    };
  }

  /* ---------- עורך טקסט ---------- */
  function bindRich(w, md) {
    const vis = w.querySelector('.nh-visual'), raw = w.querySelector('.nh-raw'), note = w.querySelector('.nh-rich-note'), modeBtn = w.querySelector('.nh-mode');
    const original = md || '';
    let touched = false, mode = 'visual';
    const td = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-', emDelimiter: '*', strongDelimiter: '**', codeBlockStyle: 'fenced' });
    const toHtml = t => marked.parse(t || '', { gfm: true, breaks: false });
    // טקסט עם הערות שוליים או סימונים מיוחדים נפתח כטקסט, כדי שלא ישתנה בטעות
    const special = /\[\^[^\]]+\]|\{:|<table|<div|<span|^\s*\|.*\|\s*$/m.test(original);
    function setMode(m) {
      mode = m;
      vis.hidden = m !== 'visual'; raw.hidden = m === 'visual';
      w.querySelector('.nh-rich').dataset.mode = m;
      modeBtn.textContent = m === 'visual' ? 'עריכה כטקסט' : 'תצוגה רגילה';
    }
    vis.innerHTML = toHtml(original);
    raw.value = original;
    if (special) {
      setMode('raw');
      note.hidden = false;
      note.textContent = 'בטקסט הזה יש הערות שוליים או סימונים מיוחדים, ולכן הוא נפתח כטקסט: **מודגש**, ## כותרת, [^1] הערת שוליים.';
    } else setMode('visual');
    vis.addEventListener('input', () => { touched = true; });
    raw.addEventListener('input', () => { touched = true; });
    const current = () => mode === 'raw' ? raw.value : (touched ? td.turndown(vis.innerHTML) : original);
    w._read = () => (touched ? current() : original).replace(/\s+$/, '') + (touched || original.endsWith('\n') ? '\n' : '');

    function wrapRaw(before, after, line) {
      const s = raw.selectionStart, e = raw.selectionEnd, v = raw.value;
      if (line) {
        const ls = v.lastIndexOf('\n', s - 1) + 1;
        raw.value = v.slice(0, ls) + before + v.slice(ls);
        raw.selectionStart = raw.selectionEnd = e + before.length;
      } else {
        const sel = v.slice(s, e) || 'טקסט';
        raw.value = v.slice(0, s) + before + sel + after + v.slice(e);
        raw.selectionStart = s + before.length; raw.selectionEnd = s + before.length + sel.length;
      }
      raw.focus(); touched = true; raw.dispatchEvent(new Event('input', { bubbles: true }));
    }
    w.querySelectorAll('.nh-tools button').forEach(b => {
      b.addEventListener('mousedown', e => e.preventDefault());
      b.onclick = () => {
        const c = b.dataset.cmd;
        if (c === 'mode') {
          if (mode === 'visual') { raw.value = current(); setMode('raw'); }
          else { vis.innerHTML = toHtml(raw.value); setMode('visual'); }
          return;
        }
        if (mode === 'raw') {
          if (c === 'bold') wrapRaw('**', '**');
          else if (c === 'italic') wrapRaw('*', '*');
          else if (c === 'h2') wrapRaw('## ', '', true);
          else if (c === 'h3') wrapRaw('### ', '', true);
          else if (c === 'ul') wrapRaw('- ', '', true);
          else if (c === 'ol') wrapRaw('1. ', '', true);
          else if (c === 'link') { const u = window.prompt('כתובת הקישור (מתחילה ב-https://)'); if (u) wrapRaw('[', '](' + u + ')'); }
          return;
        }
        vis.focus();
        if (c === 'bold' || c === 'italic') document.execCommand(c);
        else if (c === 'h2' || c === 'h3') {
          const inH = (document.queryCommandValue('formatBlock') || '').toLowerCase() === c;
          document.execCommand('formatBlock', false, inH ? 'p' : c);
        }
        else if (c === 'ul') document.execCommand('insertUnorderedList');
        else if (c === 'ol') document.execCommand('insertOrderedList');
        else if (c === 'link') { const u = window.prompt('כתובת הקישור (מתחילה ב-https://)'); if (u) document.execCommand('createLink', false, u); }
        touched = true;
        vis.dispatchEvent(new Event('input', { bubbles: true }));
      };
    });
  }

  return start;
})();
