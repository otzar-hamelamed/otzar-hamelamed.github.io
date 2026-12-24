// לוח דיגיטלי לכיתה - קבצים מהמחשב בתוך כפתורי הקישורים (בלי להעלות אותם לשום מקום).
//
// שתי דרכים, כי לדפדפן יש כלל אחר בכל מקום:
//   • באתר: הדפדפן לא מרשה לאתר לפתוח קובץ לפי נתיב. לכן המורה בוחר את הקובץ פעם אחת, והדפדפן זוכר
//     את המקום שלו (FileSystemFileHandle, ב-IndexedDB של המחשב הזה). בפתיחה הדפדפן עשוי לבקש אישור.
//   • מצגת פאוורפוינט מוצגת בעזרת matzeget.js, וצריך את תוכן הקובץ. בקובץ שירד למחשב הדפדפן לא מרשה לקרוא
//     קובץ לפי נתיב, ולכן נשמר שם עותק של המצגת בדפדפן (IndexedDB) אחרי שבוחרים אותה פעם אחת.
//   • בקובץ שירד למחשב (כלי המורה בלי אינטרנט): פותחים לפי הנתיב עצמו, או לפי שם אם הקובץ באותה תיקייה.
//
// קישור כזה נראה כך: { name, icon, how: 'board', url: נתיב או '', f: { k: מפתח, n: שם הקובץ } }
window.KVATZIM = (function () {
  'use strict';
  const K = window.K, esc = K.esc;
  const OFF = location.protocol === 'file:';
  const FS = !OFF && !!window.showOpenFilePicker;
  const MEM = new Map();   // קבצים שנבחרו בדפדפן שלא יודע לזכור (פיירפוקס, ספארי): עד שסוגרים את הדף

  /* ---------- סוג הקובץ ---------- */
  const EXT = { pptx: 'pptx ppsx pptm ppsm', pdf: 'pdf', img: 'png jpg jpeg gif webp svg bmp avif', video: 'mp4 webm m4v mov ogv', audio: 'mp3 wav ogg m4a aac flac', html: 'html htm', txt: 'txt', office: 'ppt pps doc docx xls xlsx odp odt ods' };
  const ICON = { pptx: '📊', pdf: '📄', img: '🖼️', video: '🎬', audio: '🎵', html: '🌐', txt: '📝', office: '📊', '': '📁' };
  const ext = n => (/\.([a-z0-9]+)$/i.exec(n || '') || ['', ''])[1].toLowerCase();
  const kind = n => Object.keys(EXT).find(k => EXT[k].split(' ').includes(ext(n))) || '';
  const icon = n => /^docx?$|^odt$/.test(ext(n)) ? '📝' : ICON[kind(n)];

  /* ---------- נתיבים ---------- */
  const clean = p => String(p || '').trim().replace(/^["'\u201c\u201d]+|["'\u201c\u201d]+$/g, '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim();
  const isPath = p => { p = clean(p); return /^[a-z]:[\\/]/i.test(p) || /^\\\\[^\\]/.test(p) || /^file:/i.test(p); };
  const isFile = l => !!(l && (l.f || isPath(l.url)));
  function base(p) { p = clean(p); if (/^file:/i.test(p)) try { p = decodeURIComponent(p); } catch (e) { /* נתיב עם % */ } return p.split(/[\\/]/).pop(); }
  const enc = s => s.split(/[\\/]+/).filter(Boolean).map((x, i) => i === 0 && /^[a-z]:$/i.test(x) ? x : encodeURIComponent(x)).join('/');
  // נתיב כמו שמעתיקים מווינדוס → כתובת. בלי אות של כונן = ליד הקובץ של הכלים (כך זה עובד גם כשהדיסק מקבל אות אחרת)
  function toUrl(p) {
    p = clean(p); if (!p) return '';
    if (/^file:/i.test(p)) return p;
    if (/^\\\\/.test(p)) return 'file://' + enc(p);
    if (/^[a-z]:[\\/]/i.test(p) || /^\//.test(p)) return 'file:///' + enc(p);
    return location.href.split(/[?#]/)[0].replace(/[^/]*$/, '') + enc(p.replace(/^\.[\\/]/, ''));
  }

  /* ---------- זיכרון של הדפדפן: איפה הקובץ ---------- */
  function db(fn) {
    return new Promise((res, rej) => {
      const r = indexedDB.open('otzar_kvatzim', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('h');
      r.onerror = () => rej(r.error);
      r.onsuccess = () => {
        const d = r.result, tx = d.transaction('h', 'readwrite'), q = fn(tx.objectStore('h'));
        tx.oncomplete = () => { d.close(); res(q.result); };
        tx.onerror = tx.onabort = () => { d.close(); rej(tx.error); };
      };
    });
  }
  const keep = async (k, file) => { MEM.set(k, file); try { await db(s => s.put(file, 'm:' + k)); } catch (e) { /* אין מקום: עד שסוגרים את הדף */ } };
  const uid = () => 'f' + Date.now().toString(36) + Math.floor(K.rnd() * 1e6).toString(36);
  const link = (n, url, k) => ({ name: n.replace(/\.[a-z0-9]+$/i, ''), icon: icon(n), url: url || '', how: 'board', f: { k: k || uid(), n } });

  /* ---------- בחירת קובץ. מחזיר רשימה של קישורים (ריקה אם ביטלו) ---------- */
  function input(multiple) {
    return new Promise(res => {
      const i = document.createElement('input'); i.type = 'file'; i.multiple = !!multiple; i.style.display = 'none';
      // ביטול של הבחירה: פשוט לא קורה כלום
      i.onchange = () => { res([...i.files]); i.remove(); };
      document.body.appendChild(i); i.click();
    });
  }
  async function pick(multiple) {
    if (OFF) return pathDlg(multiple);
    if (!FS) return (await input(multiple)).map(f => { const l = link(f.name); MEM.set(l.f.k, f); return l; });
    let hs;
    try { hs = await window.showOpenFilePicker({ id: 'otzar-homer', multiple: !!multiple }); }
    catch (e) { if (e.name !== 'AbortError') K.toast('הדפדפן לא נתן לבחור קובץ כאן'); return []; }
    const out = [];
    for (const h of hs) {
      const l = link(h.name);
      try { await db(s => s.put(h, l.f.k)); } catch (e) { MEM.set(l.f.k, await h.getFile()); }
      out.push(l);
    }
    return out;
  }
  // בקובץ שירד: בוחרים קובץ שנמצא ליד הכלים, או מדביקים נתיב
  function pathDlg(multiple, cur) {
    return new Promise(res => {
      const d = K.dialog(`<h3>📂 קובץ מהמחשב</h3>
        <div class="sec"><h4>הקובץ נמצא באותה תיקייה עם כלי המורה</h4><p class="muted small" style="margin-top:0">הכי טוב לדיסק און קי: הכפתור יעבוד בכל מחשב.</p><button class="btn gold" data-near style="margin-bottom:12px">📂 לבחור מהתיקייה</button></div>
        <div class="sec"><h4>הקובץ נמצא במקום אחר במחשב</h4><p class="muted small" style="margin-top:0">בתיקייה שבמחשב: לחיצה ימנית על הקובץ, "העתק כנתיב", ומדביקים כאן. הכפתור יעבוד רק במחשב הזה.</p>
          <input type="text" dir="ltr" data-path placeholder="C:\\Users\\...\\חנוכה.pdf" style="width:100%"><p class="note-warn" data-err hidden></p>
          <button class="btn" data-ok style="margin-top:6px">אישור הנתיב</button></div>
        <div class="acts"><button class="btn ghost" data-no>ביטול</button></div>`);
      d.el.classList.add('mid');
      const inp = d.el.querySelector('[data-path]'), err = d.el.querySelector('[data-err]');
      inp.value = cur || '';
      const done = v => { d.close(); res(v); };
      d.el.querySelector('[data-near]').onclick = async () => { const f = await input(multiple); if (!f.length) return; const L = f.map(x => link(x.name, x.name)); for (let i = 0; i < L.length; i++) if (kind(f[i].name) === 'pptx') await keep(L[i].f.k, f[i]); done(L); };
      const ok = () => {
        const p = clean(inp.value), n = base(p);
        if (!ext(n)) { err.hidden = false; err.textContent = p ? 'חסר כאן שם הקובץ עם הסוף שלו, למשל ‎.pdf. מעתיקים את הנתיב של הקובץ עצמו, לא של התיקייה.' : 'מדביקים קודם את הנתיב.'; return inp.focus(); }
        done([link(n, p)]);
      };
      d.el.querySelector('[data-ok]').onclick = ok;
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
      d.el.querySelector('[data-no]').onclick = () => done([]);
    });
  }
  // מחליף את הקובץ של קישור קיים (השם שעל הכפתור נשאר). מחזיר true אם נבחר קובץ
  async function replace(l) {
    const [n] = OFF ? await pathDlg(false, l.url) : await pick(false);
    if (!n) return false;
    if (!l.name) l.name = n.name;
    if (!l.icon || Object.values(ICON).includes(l.icon)) l.icon = n.icon;
    l.url = n.url; l.f = n.f; l.how = 'board';
    return true;
  }
  // כתובת שהוקלדה ונראית כמו נתיב: הופכת לקישור לקובץ
  function fromPath(l) { l.url = clean(l.url); const n = base(l.url); l.f = { k: uid(), n }; if (!l.name) l.name = n.replace(/\.[a-z0-9]+$/i, ''); if (!l.icon) l.icon = icon(n); l.how = 'board'; }

  /* ---------- הצגת הקובץ בתוך box ----------
   * o.onUrl(url): כתובת לפתיחה בלשונית (או '' אם אין). o.changed(): המורה בחר קובץ אחר, צריך לשמור. */
  let turn = 0, blobUrl = '', closeM = null;
  function clear(box) { turn++; if (closeM) { closeM(); closeM = null; } box.textContent = ''; if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = ''; } }
  async function mount(box, l, o) {
    o = o || {}; clear(box);
    const me = turn, n = (l.f && l.f.n) || base(l.url), kd = kind(n), tell = u => o.onUrl && o.onUrl(u);
    tell('');
    const panel = (title, text, btns) => {
      if (me !== turn) return;
      box.innerHTML = `<div class="kv-msg"><h2>${title}</h2><p><bdi>${esc(n)}</bdi></p><p>${text}</p><div class="row">${btns.map((b, i) => `<button class="btn${i ? ' ghost' : ' gold'}" data-b="${i}">${b[0]}</button>`).join('')}</div></div>`;
      box.querySelectorAll('[data-b]').forEach(b => { b.onclick = btns[+b.dataset.b][1]; });
    };
    const again = () => mount(box, l, o);
    const other = ['📂 לבחור את הקובץ', async () => { if (await replace(l)) { if (o.changed) o.changed(); again(); } }];
    let url = '', file = null;
    if (OFF) {
      if (!l.url) return panel('עוד לא כתוב איפה הקובץ', 'הכפתור הזה נעשה באתר. כאן, בכלים שבלי אינטרנט, מראים פעם אחת איפה הקובץ נמצא.', [other]);
      url = toUrl(l.url);
    } else {
      file = l.f && MEM.get(l.f.k);
      if (!file) {
        let h = null;
        try { h = l.f && await db(s => s.get(l.f.k)); } catch (e) { /* אין זיכרון בדפדפן */ }
        if (me !== turn) return;
        if (!h) return panel('הקובץ עוד לא נבחר במחשב הזה', FS ? 'בוחרים אותו פעם אחת, והדפדפן במחשב הזה זוכר איפה הוא.' : 'הדפדפן הזה לא זוכר קבצים, ולכן בוחרים אותו בכל פעם מחדש. בכרום או באדג\' בוחרים פעם אחת.', [other]);
        try {
          if (await h.queryPermission({ mode: 'read' }) !== 'granted' && await h.requestPermission({ mode: 'read' }) !== 'granted') throw Object.assign(new Error(), { name: 'NotAllowedError' });
          file = await h.getFile();
        } catch (e) {
          if (e.name === 'NotFoundError') return panel('הקובץ לא נמצא במקום שלו', 'אולי הוא הועבר, נמחק או שינה שם, או שהדיסק לא מחובר.', [other, ['↻ לנסות שוב', again]]);
          return panel('צריך לאשר לדפדפן לפתוח את הקובץ', 'לוחצים כאן, ובחלון של הדפדפן מאשרים. אם יש אפשרות "אישור בכל ביקור", כדאי לבחור בה, ואז לא ישאלו שוב.', [['✔ לאשר ולפתוח', again], other]);
        }
      }
      if (me !== turn) return;
      url = blobUrl = URL.createObjectURL(kd === 'pdf' && file.type !== 'application/pdf' ? new Blob([file], { type: 'application/pdf' }) : file);
    }
    const copy = () => { const a = document.createElement('a'); a.href = url; a.download = n; if (OFF) a.target = '_blank'; document.body.appendChild(a); a.click(); a.remove(); };
    if (kd === 'pptx') {
      if (OFF) {
        file = l.f && MEM.get(l.f.k);
        if (!file && l.f) try { file = await db(s => s.get('m:' + l.f.k)); } catch (e) { /* אין זיכרון בדפדפן */ }
        if (me !== turn) return;
        if (!file) return panel('עוד רגע המצגת על הלוח', 'כדי להציג מצגת פאוורפוינט על הלוח בוחרים אותה פעם אחת במחשב הזה, והדפדפן שומר עותק שלה. אחרי שמשנים את המצגת, בוחרים אותה שוב.', [
          ['📂 לבחור את המצגת', async () => { const [f] = await input(false); if (!f) return; if (kind(f.name) !== 'pptx') return K.toast('זה לא קובץ של מצגת פאוורפוינט'); if (!l.f) l.f = { k: uid(), n: f.name }; await keep(l.f.k, f); if (o.changed) o.changed(); again(); }],
          ['↗ לפתוח בפאוורפוינט', copy]]);
      }
      try { const c = await MATZEGET.show(box, file, { open: copy }); if (me !== turn) c(); else closeM = c; return; }
      catch (e) { if (me !== turn) return; return panel('המצגת הזאת לא נפתחת על הלוח', 'אפשר לפתוח אותה בפאוורפוינט, או לשמור אותה שם כ־PDF ולבחור את ה־PDF.', [['↗ לפתוח בפאוורפוינט', copy], other]); }
    }
    // פאוורפוינט ישן, וורד, וכל מה שהדפדפן לא יודע להציג: יורד עותק, ונפתח בתוכנה שלו
    if (!kd || kd === 'office') {
      copy();
      return panel('הקובץ נפתח בתוכנה שלו, לא בדפדפן', 'הדפדפן הוריד עותק של הקובץ. לוחצים עליו ברשימת ההורדות (למעלה), והוא נפתח. ' + (/^pps?$/.test(ext(n)) ? 'זו מצגת בפורמט ישן. אם שומרים אותה בפאוורפוינט בשם חדש, בסוג הרגיל (pptx), היא נפתחת ישר על הלוח.' : 'כדי שמסמך ייפתח ישר על הלוח, שומרים אותו כ־PDF, ובוחרים את ה־PDF.'), [['⬇️ עוד פעם', copy], other]);
    }
    const el = document.createElement(kd === 'img' ? 'img' : kd === 'video' ? 'video' : kd === 'audio' ? 'audio' : 'iframe');
    if (kd === 'img') el.alt = n; else el.title = n;
    if (kd === 'video' || kd === 'audio') el.controls = el.autoplay = true;
    // דף אינטרנט מהמחשב רץ בנפרד, בלי גישה לרשימות ולסיסמאות של האתר
    if (kd === 'html') { el.setAttribute('sandbox', 'allow-scripts allow-forms allow-popups allow-modals allow-downloads'); el.allow = 'fullscreen; autoplay'; }
    if (el.tagName !== 'IFRAME') el.onerror = () => { if (me === turn) panel('הקובץ לא נפתח', OFF ? 'אולי הוא הועבר, נמחק או שינה שם, או שהדיסק לא מחובר.' : 'הדפדפן לא יודע להציג את הקובץ הזה.', [other, ['↻ לנסות שוב', again]]); };
    el.src = url + (kd === 'pdf' ? '#navpanes=0&view=FitH' : '');
    box.appendChild(el);
    if (kd !== 'html' || OFF) tell(url);
  }

  return { OFF, FS, isFile, isPath, pick, replace, fromPath, mount, clear, icon };
})();
