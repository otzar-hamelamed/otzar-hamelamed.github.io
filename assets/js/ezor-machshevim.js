// כניסת מורה: 🖥️ מחשבי הכיתה. מה מופיע במחשבים של התלמידים (הדף /tachana/), מסך חשוך, שחרור, וקובצי ההתקנה.
(function () {
  const E = window.Ezor;
  if (!E) return;
  const { esc, api } = E;
  const SITE = 'https://otzar-hamelamed.github.io';
  const toast = t => (window.siteToast ? siteToast(t) : alert(t));
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

  window.EzMachshevim = function (el, pw, D) {
    let S = null, sel = new Set(), timer = 0, busy = false, seq = 0;
    const tools = (window.EZ_TOOLS || []).slice().sort((a, b) => a.title.localeCompare(b.title, 'he'));
    const tasks = D.tasks.filter(t => t.active !== false && (t.count || t.tool));
    const nameOf = u => (D.students.find(s => same(s.u, u)) || {}).name || u;
    const $ = s => el.querySelector(s);
    const WHAT = { wait: '⏸️ מסך המתנה', talmid: '👤 אזור התלמיד', site: '🧭 סיור באתר' };
    const what = c => c.m === 'task' ? '📝 ' + (c.t || c.k) : c.m === 'url' ? '🎮 ' + (c.t || c.u) : WHAT[c.m] || '';

    el.innerHTML = `
      <div class="panel mc">
        <div class="mc-head"><h2>🖥️ מחשבי הכיתה</h2><span id="mc-count" class="muted" role="status">טוען...</span></div>
        <div id="mc-main" hidden>
          <p class="mc-who" id="mc-who" role="status"></p>
          <div class="mc-acts">
            <button class="btn" data-act="dark">⬛ להחשיך</button>
            <button class="btn gold" data-act="light">☀️ להדליק</button>
            <button class="btn ghost" data-act="wait">⏸️ מסך המתנה</button>
            <button class="btn ghost" data-act="talmid">👤 אזור התלמיד</button>
            <button class="btn ghost" data-act="site">🧭 סיור חופשי</button>
          </div>
          <label class="mc-line">מה יהיה כתוב על המסך החשוך (לא חובה)<input id="mc-text" maxlength="120" placeholder="למשל: מקשיבים למורה"></label>
          <div class="mc-line"><label for="mc-task">📝 עבודה או מבחן</label><span><select id="mc-task"><option value="">בוחרים משימה...</option>${tasks.map(t => `<option value="${esc(t.kod)}">${esc(t.shem)}</option>`).join('')}</select><button class="btn gold" data-act="task">להציג</button></span></div>
          <div class="mc-line"><label for="mc-tool">🎮 משחק, תוכנה או חומר מהאתר</label><span><input id="mc-tool" list="mc-tools" autocomplete="off" placeholder="מתחילים לכתוב את השם..."><button class="btn gold" data-act="url">להציג</button></span>
            <datalist id="mc-tools">${tools.map(t => `<option value="${esc(t.title)}"></option>`).join('')}</datalist></div>
          <div class="mc-list" id="mc-list"></div>
          <div class="mc-acts mc-end">
            <button class="btn ghost" data-act="swap">🔄 החלפת תלמידים</button>
            <button class="btn ghost" data-act="free">🔓 לשחרר את המחשבים</button>
          </div>
        </div>
      </div>
      <details class="panel mc" id="mc-inst">
        <summary>⚙️ התקנה במחשבים</summary>
        <p>הקבצים האלה מחברים את המחשב לכיתה שלך. הם כוללים את הסיסמה ליציאה, ולכן שומרים אותם רק אצלך.</p>
        <form id="mc-form">
          <label class="mc-line">סיסמה ליציאה מהנעילה, במחשב עצמו (לפחות 6 תווים)<input name="a" type="password" minlength="6" maxlength="40" required autocomplete="new-password"></label>
          <label class="mc-line">שוב אותה סיסמה<input name="b" type="password" minlength="6" maxlength="40" required autocomplete="new-password"></label>
          <p class="ez-actions"><button class="btn gold">⬇️ הורדת קובצי ההתקנה</button> <a class="btn ghost" id="mc-try" target="_blank" rel="noopener">לראות את מסך התלמיד כאן, בלי נעילה</a></p>
        </form>
        <p class="small muted">הסיסמה לא נשמרת באתר. אם שוכחים אותה, מורידים קבצים חדשים ומתקינים שוב.</p>
      </details>`;

    /* ---------- הרשימה ---------- */
    function draw() {
      const list = S.list.slice().sort((a, b) => (a.n || 'תת').localeCompare(b.n || 'תת', 'he', { numeric: true }));
      sel = new Set([...sel].filter(i => list.some(x => x.id === i)));
      $('#mc-main').hidden = false;
      $('#mc-count').textContent = list.length === 0 ? 'אין עכשיו מחשבים מחוברים' : list.length === 1 ? 'מחשב אחד מחובר' : list.length + ' מחשבים מחוברים';
      $('#mc-who').innerHTML = sel.size
        ? `ההוראה תגיע רק ל${sel.size === 1 ? 'מחשב שסימנת' : `־${sel.size} המחשבים שסימנת`}. <button class="nh-link" data-act="all">לחזור לכולם</button>`
        : `ההוראה תגיע לכל המחשבים. כדי לבחור רק חלק, מסמנים אותם ברשימה. <span class="muted">עכשיו לכולם: ${S.all.d ? '⬛ חשוך' : esc(what(S.all.c || { m: 'wait' }))}</span>`;
      const html = list.map(x => `
        <div class="mc-pc${sel.has(x.id) ? ' on' : ''}${x.d ? ' dark' : ''}">
          <label><input type="checkbox" data-pc="${esc(x.id)}"${sel.has(x.id) ? ' checked' : ''}><b>${esc(x.n || 'מחשב בלי שם')}</b></label>
          <span>${x.u ? esc(nameOf(x.u)) : '<i class="muted">תלמיד לא נכנס</i>'}</span>
          <small>${x.d ? '⬛ חשוך' : esc(x.p || what(x.c))}${S.now - x.at > 25000 ? ' · <span class="due-late">לא ענה לאחרונה</span>' : ''}</small>
          <button class="nh-link" data-name="${esc(x.id)}">שינוי שם</button>
        </div>`).join('') || '<p class="muted">כשמחשב של תלמיד נדלק, הוא מופיע כאן לבד.</p>';
      const box = $('#mc-list');
      if (box.dataset.h !== html) { const f = document.activeElement, k = f && f.dataset && f.dataset.pc; box.innerHTML = html; box.dataset.h = html; if (k) { const n = box.querySelector(`[data-pc="${k}"]`); if (n) n.focus(); } }
      $('#mc-try').href = '/tachana/?k=' + encodeURIComponent(S.kod);
    }

    async function load() {
      clearTimeout(timer);
      if (!el.isConnected || !$('#mc-list')) return;        // עברו ללשונית אחרת
      if (!document.hidden && !busy) {
        const my = ++seq;
        try { const j = await api('tachanaGet', { pw }); if (my === seq && !busy) { S = j; draw(); } }
        catch (err) { if ($('#mc-count')) $('#mc-count').textContent = err.message; if (!S) return; }
      }
      timer = setTimeout(load, 5000);
    }

    async function send(set, done, who) {
      if (busy) return;
      busy = true; seq++;
      el.querySelectorAll('[data-act]').forEach(b => b.disabled = true);
      try { S = await api('tachanaSet', { pw, set, who: who || [...sel] }); toast(done); }
      catch (err) { toast(err.message); }
      busy = false;
      if (!el.isConnected) return;
      el.querySelectorAll('[data-act]').forEach(b => b.disabled = false);
      if (S) draw();
    }
    // מעבר לדבר אחר סוגר משימה שבאמצע
    const target = () => S.list.filter(x => !sel.size || sel.has(x.id));
    async function content(c, done) {
      const mid = target().filter(x => /^(task|talmid)$/.test(x.c.m) && x.u && !(x.c.m === c.m && x.c.k === c.k));
      if (mid.length && !await E.confirmBox(`${mid.length === 1 ? 'תלמיד אחד נמצא' : mid.length + ' תלמידים נמצאים'} עכשיו באזור התלמיד. מי שבאמצע משימה ולא שלח אותה, יצטרך להתחיל אותה מחדש. לעבור?`, 'לעבור', 'עוד לא')) return;
      send({ c, d: 0 }, done);
    }

    const ACT = {
      all: () => { sel.clear(); draw(); },
      dark: () => send({ d: 1, x: $('#mc-text').value.trim() }, 'המסכים נחשכים. זה לוקח כמה שניות'),
      light: () => send({ d: 0 }, 'המסכים נדלקים'),
      wait: () => content({ m: 'wait' }, 'עובר למסך המתנה'),
      talmid: () => content({ m: 'talmid' }, 'נפתח אזור התלמיד'),
      site: () => content({ m: 'site' }, 'האתר פתוח לסיור'),
      task: () => { const t = tasks.find(x => x.kod === $('#mc-task').value); if (!t) return toast('קודם בוחרים משימה'); content({ m: 'task', k: t.kod, t: t.shem }, 'נפתחת המשימה: ' + t.shem); },
      url: () => { const v = $('#mc-tool').value.trim(), t = tools.find(x => x.title === v) || (v && tools.filter(x => x.title.includes(v)).length === 1 && tools.find(x => x.title.includes(v))); if (!t) return toast('בוחרים שם מתוך הרשימה שנפתחת'); content({ m: 'url', u: t.url, t: t.title }, 'נפתח: ' + t.title); },
      swap: async () => { if (await E.confirmBox('התלמידים שנכנסו יצאו מהחשבון שלהם, ומי שבא אחריהם יוכל להיכנס בשם שלו. מי שבאמצע משימה יצטרך להתחיל אותה מחדש.', 'להחליף', 'ביטול')) send({ o: 1 }, 'התלמידים יוצאים מהחשבון'); },
      free: async () => { const n = target().length; if (await E.confirmBox(`לשחרר ${sel.size ? (n === 1 ? 'את המחשב שסימנת' : `את ${n} המחשבים שסימנת`) : 'את כל המחשבים'}? הנעילה תיסגר, והתלמידים יוכלו להשתמש במחשב כרגיל עד שיכבו אותו.`, 'לשחרר', 'ביטול')) send({ r: 1, d: 0 }, 'המחשבים משתחררים'); }
    };
    el.onclick = e => {
      const b = e.target.closest('[data-act]'), n = e.target.closest('[data-name]');
      if (b && S) ACT[b.dataset.act]();
      if (n && S) {
        const x = S.list.find(y => y.id === n.dataset.name), v = prompt('איך לקרוא למחשב הזה?', x.n || '');
        if (v && v.trim()) send({ n: v.trim() }, 'השם נשמר', [x.id]);
      }
    };
    el.onchange = e => { const i = e.target.dataset.pc; if (!i) return; if (e.target.checked) sel.add(i); else sel.delete(i); draw(); };

    /* ---------- קובצי ההתקנה ---------- */
    $('#mc-form').onsubmit = async e => {
      e.preventDefault();
      const f = e.target, b = f.querySelector('button');
      if (f.a.value !== f.b.value) return toast('שתי הסיסמאות לא זהות');
      if (!S) return toast('מחכים לחיבור לגוגל, ומנסים שוב');
      b.disabled = true;
      try {
        const txt = async p => { const r = await fetch('/assets/tachana/' + p + '.txt'); if (!r.ok) throw new Error('קובץ ההתקנה לא נטען. מרעננים את הדף ומנסים שוב.'); return r.text(); };
        const names = ['hatkana.ps1', 'naul.ps1'];
        const [ins, lock] = await Promise.all(names.map(txt)), crlf = s => s.replace(/\r?\n/g, '\r\n'), bom = '\ufeff';
        const bat = flag => crlf(`@echo off
chcp 65001 >nul
set "OTZ=%~dp0kvatzim\\hatkana.ps1"
if not exist "%OTZ%" (
  powershell -NoProfile -Command "Add-Type -AssemblyName System.Windows.Forms; [void][Windows.Forms.MessageBox]::Show('קודם צריך לחלץ את כל הקבצים: לחיצה ימנית על התיקייה הדחוסה, ואז חילוץ הכל.','מחשבי הכיתה')"
  exit /b
)
powershell -NoProfile -Command "Start-Process powershell.exe -Verb RunAs -ArgumentList ('-NoProfile -ExecutionPolicy Bypass -File \\"' + $env:OTZ + '\\"${flag}')"
`);
        const seb = await sebFile({ kod: S.kod, tok: S.tok, hash: await sha256(f.a.value) });
        const zip = zipOf([
          ['machshevim/1-hatkana.bat', bat('')],
          ['machshevim/2-bitul.bat', bat(' -Bitul')],
          ['machshevim/kvatzim/hatkana.ps1', bom + crlf(ins)],
          ['machshevim/kvatzim/naul.ps1', bom + crlf(lock)],
          ['machshevim/kvatzim/SebClientSettings.seb', seb]
        ]);
        const a = document.createElement('a');
        a.href = URL.createObjectURL(zip); a.download = 'machshevim.zip';
        document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        f.reset(); toast('הקבצים ירדו. אפשר להעתיק אותם לדיסק און קי');
      } catch (err) { toast(err.message); }
      b.disabled = false;
    };

    load();
  };

  const sha256 = async s => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), b => b.toString(16).padStart(2, '0')).join('');
  const gzip = async data => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());

  // קובץ ההגדרות של תוכנת הנעילה: gzip( "plnd" + gzip(plist) ). המבנה: safeexambrowser.org/developer/seb-file-format.html
  async function sebFile({ kod, tok, hash }) {
    const allow = h => ({ action: 1, active: true, expression: h, regex: false });
    const conf = {
      sebConfigPurpose: 1,                       // הגדרת המחשב, ולא מבחן חד־פעמי
      startURL: SITE + '/tachana/?k=' + kod,
      quitURL: SITE + '/tachana/sof/?t=' + tok,  // כשהאתר עובר לכתובת הזאת, הנעילה נסגרת
      quitURLConfirm: false,
      allowQuit: true, ignoreExitKeys: true, hashedQuitPassword: hash, hashedAdminPassword: hash,
      // רק האתר, ומה שהוא צריך
      URLFilterEnable: true, URLFilterEnableContentFilter: false,
      URLFilterRules: ['otzar-hamelamed.github.io/*', 'script.google.com/*', 'script.googleusercontent.com/*', 'docs.google.com/*', 'drive.google.com/*', 'www.youtube-nocookie.com/*', 'view.officeapps.live.com/*'].map(allow),
      newBrowserWindowByLinkPolicy: 0, newBrowserWindowByScriptPolicy: 0,
      browserViewMode: 1, showTaskBar: true, showReloadButton: true, browserWindowAllowReload: true, allowBrowsingBackForward: false,
      showTime: true, showInputLanguage: true, audioControlEnabled: true, allowWlan: false,
      allowDownUploads: false, allowDownloads: false, allowUploads: false, allowDeveloperConsole: false, allowSpellCheck: false,
      // חוסם גם את המסך של Ctrl+Alt+Del
      sebServiceIgnore: false, sebServicePolicy: 1, createNewDesktop: true, killExplorerShell: false,
      // שם המחשב נשמר מיום ליום
      examSessionClearCookiesOnStart: false, examSessionClearCookiesOnEnd: false, removeBrowserProfile: false
    };
    const val = v => typeof v === 'boolean' ? `<${v}/>` : typeof v === 'number' ? `<integer>${v}</integer>` : Array.isArray(v) ? `<array>${v.map(val).join('')}</array>`
      : typeof v === 'object' ? `<dict>${Object.keys(v).map(k => `<key>${k}</key>${val(v[k])}`).join('')}</dict>` : `<string>${esc(v)}</string>`;
    const xml = '<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">' + val(conf) + '</plist>\n';
    const inner = await gzip(xml), all = new Uint8Array(4 + inner.length);
    all.set(new TextEncoder().encode('plnd')); all.set(inner, 4);
    return gzip(all);
  }

  // zip בלי דחיסה. files = [[שם, טקסט או Uint8Array]]
  function zipOf(files) {
    const T = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n; });
    const crc = b => { let c = -1; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
    const enc = new TextEncoder(), parts = [], dir = []; let at = 0, size = 0;
    const d = new Date(), time = d.getHours() << 11 | d.getMinutes() << 5, date = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
    for (const [name, data] of files) {
      const nm = enc.encode(name), b = typeof data === 'string' ? enc.encode(data) : data, c = crc(b);
      const meta = (v, o) => [[20, 2], [0x0800, 2], [0, 2], [time, 2], [date, 2], [c, 4], [b.length, 4], [b.length, 4], [nm.length, 2]].forEach(([x, n]) => { n === 2 ? v.setUint16(o, x, true) : v.setUint32(o, x, true); o += n; });
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); meta(h, 4);
      const g = new DataView(new ArrayBuffer(46)); g.setUint32(0, 0x02014b50, true); g.setUint16(4, 20, true); meta(g, 6); g.setUint32(42, at, true);
      parts.push(h, nm, b); at += 30 + nm.length + b.length;
      dir.push(g, nm); size += 46 + nm.length;
    }
    const z = new DataView(new ArrayBuffer(22));
    z.setUint32(0, 0x06054b50, true); z.setUint16(8, files.length, true); z.setUint16(10, files.length, true); z.setUint32(12, size, true); z.setUint32(16, at, true);
    return new Blob([...parts, ...dir, z], { type: 'application/zip' });
  }
})();
