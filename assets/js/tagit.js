---
# הקובץ עובר דרך Jekyll, כדי לקבל את כתובת השרת של אזור התלמיד מ-_data/hagdarot.yml
---
// תגיות לשמירה באתר: נושא, כיתות, פרשה ומועד - בדיוק כמו ברשימות של ניהול האתר (.pages.yml).
// משמש את כל היוצרים (משחקים, חדרי בריחה...) כשהמורה שומר משהו שהכין לתוך "החומרים שלי" באתר.
// window.Tagit.NOSIM / KITOT / PARASHOT / MOADIM - הרשימות
// Tagit.picker(el, tags, onChange) - מצייר בתוך el בחירה של נושא, כיתות, פרשה ומועד. tags = { nose, kitot:[], parasha:[], moed:[] }
// Tagit.frontMatter(tags) - שורות לראש קובץ ה-md (nose / kitot / parasha / moed)
// Tagit.dialog({ title, name, tags, note, save(tags, name, pw) }) - חלון "שמירה בחומרים שלי באתר" עם סיסמת מורה
(function () {
  if (window.Tagit) return;
  const NOSIM = ['אנגלית', 'בדיקת קריאה וכתיבה', 'גמרא', 'הלכה', 'חגים', 'חומש', 'חסידות', 'כישורי חיים', 'מבצעים', 'מדעים', 'מולדת', 'מחר', 'מלאכות שבת', 'משנה', 'סוף שנה', 'עברית', 'עיצוב כיתה אהבת ישראל', 'פרשת שבוע', 'פתיחת שנה', 'תפילה'];
  const KITOT = 'אבגדהוזח'.split('');
  const SFARIM = [
    ['בראשית', ['בראשית', 'נח', 'לך לך', 'וירא', 'חיי שרה', 'תולדות', 'ויצא', 'וישלח', 'וישב', 'מקץ', 'ויגש', 'ויחי']],
    ['שמות', ['שמות', 'וארא', 'בא', 'בשלח', 'יתרו', 'משפטים', 'תרומה', 'תצוה', 'כי תשא', 'ויקהל', 'פקודי']],
    ['ויקרא', ['ויקרא', 'צו', 'שמיני', 'תזריע', 'מצורע', 'אחרי מות', 'קדושים', 'אמור', 'בהר', 'בחוקותי']],
    ['במדבר', ['במדבר', 'נשא', 'בהעלותך', 'שלח', 'קורח', 'חוקת', 'בלק', 'פינחס', 'מטות', 'מסעי']],
    ['דברים', ['דברים', 'ואתחנן', 'עקב', 'ראה', 'שופטים', 'כי תצא', 'כי תבוא', 'נצבים', 'וילך', 'האזינו', 'וזאת הברכה']]
  ];
  const PARASHOT = SFARIM.reduce((a, s) => a.concat(s[1]), []);
  const MOADIM = ['ראש השנה', 'יום כיפור', 'סוכות', 'שמחת תורה', 'ראש חודש כסלו', "ט' כסלו", 'י"ט כסלו', 'חנוכה', "ה' טבת", 'עשרה בטבת', 'כ"ד טבת', "י' שבט", 'ט"ו בשבט', 'פורים', 'י"א ניסן', 'פסח', 'ל"ג בעומר', 'שבועות', "ג' תמוז", 'י"ב תמוז', 'בין המצרים ותשעה באב', 'חודש אלול'];

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clean = t => ({
    nose: NOSIM.includes(t && t.nose) ? t.nose : '',
    kitot: KITOT.filter(k => (t && t.kitot || []).includes(k)),
    parasha: PARASHOT.filter(k => (t && t.parasha || []).includes(k)),
    moed: MOADIM.filter(k => (t && t.moed || []).includes(k))
  });

  const CSS = `
  .tg-box{display:grid;gap:12px;font-family:Assistant,Arial,sans-serif;direction:rtl;text-align:right}
  .tg-box label.tg-l{display:block;font-weight:800;margin-bottom:4px;color:#5a3414}
  .tg-box select,.tg-box input[type=text],.tg-box input[type=password]{width:100%;box-sizing:border-box;padding:9px 12px;border:1px solid #d6c3a0;border-radius:10px;font:inherit;font-size:17px;background:#fff;color:#2b1a0e}
  .tg-chips{display:flex;flex-wrap:wrap;gap:6px}
  .tg-chip{all:unset;cursor:pointer;padding:5px 12px;border-radius:999px;border:1px solid #d6c3a0;background:#fff;font-size:15px;color:#2b1a0e;font-family:inherit}
  .tg-chip.on{background:#b8892f;border-color:#8a6420;color:#fff;font-weight:700}
  .tg-box details{border:1px solid #eadcc0;border-radius:10px;padding:6px 10px;background:#fffdf7}
  .tg-box summary{cursor:pointer;font-weight:700;color:#5a3414}
  .tg-box details .tg-chips{margin-top:8px}
  .tg-sum{font-size:14px;color:#6b5641}
  #tg-shade{position:fixed;inset:0;z-index:2147483100;background:rgba(20,10,2,.6);display:flex;align-items:center;justify-content:center;padding:14px 14px 76px}
  #tg-win label.tg-l{display:block;margin-bottom:4px}
  #tg-win{width:min(640px,100%);max-height:calc(100vh - 100px);overflow:auto;background:#fffaf0;color:#2b1a0e;border:2px solid #b8892f;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.5);font-family:Assistant,Arial,sans-serif;font-size:17px;direction:rtl}
  #tg-win .tg-h{display:flex;align-items:center;gap:10px;padding:12px 16px;background:linear-gradient(180deg,#5a3414,#341c08);color:#e6cc85;position:sticky;top:0}
  #tg-win .tg-h b{flex:1;font-size:21px;font-family:"Frank Ruhl Libre",serif}
  #tg-win .tg-x{all:unset;cursor:pointer;font-size:24px;padding:2px 10px;color:#f5e8c4}
  #tg-win .tg-in{padding:14px 16px 18px;display:grid;gap:12px}
  #tg-win .tg-note{margin:0;color:#6b5641;font-size:15px;line-height:1.5}
  #tg-win .tg-go{all:unset;cursor:pointer;text-align:center;padding:11px 20px;border-radius:12px;background:#5a3414;color:#f5e8c4;font-weight:800;font-size:18px}
  #tg-win .tg-go[disabled]{opacity:.5;pointer-events:none}
  #tg-win .tg-msg{min-height:1.2em;font-weight:700}
  #tg-win .tg-msg.bad{color:#a8322a}#tg-win .tg-msg.ok{color:#1d7a3a}
  #tg-win .tg-msg a{color:inherit}`;
  function css() { if (document.getElementById('tg-css')) return; const s = document.createElement('style'); s.id = 'tg-css'; s.textContent = CSS; document.head.appendChild(s); }

  function picker(el, tags, onChange) {
    css();
    const T = clean(tags);
    const chips = (list, sel, f) => `<div class="tg-chips">${list.map(x => `<button type="button" class="tg-chip${sel.includes(x) ? ' on' : ''}" data-f="${f}" data-v="${esc(x)}">${esc(f === 'kitot' ? x + "'" : x)}</button>`).join('')}</div>`;
    function draw() {
      const open = {}; el.querySelectorAll('details[data-s]').forEach(d => { open[d.dataset.s] = d.open; });
      el.innerHTML = `<div class="tg-box">
        <div><label class="tg-l">נושא</label><select data-f="nose"><option value="">בחרו נושא</option>${NOSIM.map(n => `<option${T.nose === n ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
        <div><label class="tg-l">כיתות</label>${chips(KITOT, T.kitot, 'kitot')}</div>
        <div><label class="tg-l">פרשה <span class="tg-sum">(לא חובה. יופיע בדף הבית בשבוע של הפרשה)</span></label>
          ${SFARIM.map(s => { const n = s[1].filter(p => T.parasha.includes(p)); return `<details data-s="${esc(s[0])}"${open[s[0]] || n.length ? ' open' : ''}><summary>ספר ${esc(s[0])}${n.length ? ' · ' + esc(n.join(', ')) : ''}</summary>${chips(s[1], T.parasha, 'parasha')}</details>`; }).join('')}</div>
        <div><label class="tg-l">חג או מועד <span class="tg-sum">(לא חובה. יופיע בדף הבית כשהמועד מתקרב)</span></label>${chips(MOADIM, T.moed, 'moed')}</div>
      </div>`;
    }
    el.addEventListener('click', e => {
      const b = e.target.closest('.tg-chip'); if (!b) return;
      const f = b.dataset.f, v = b.dataset.v, arr = T[f];
      T[f] = arr.includes(v) ? arr.filter(x => x !== v) : arr.concat(v);
      T[f] = ({ kitot: KITOT, parasha: PARASHOT, moed: MOADIM })[f].filter(x => T[f].includes(x));
      draw(); onChange && onChange(clean(T));
    });
    el.addEventListener('change', e => { if (e.target.dataset.f === 'nose') { T.nose = e.target.value; onChange && onChange(clean(T)); } });
    draw();
    return { get: () => clean(T) };
  }

  const q = v => JSON.stringify(v);
  function frontMatter(tags) {
    const T = clean(tags), out = ['nose: ' + q(T.nose), 'kitot: ' + q(T.kitot)];
    if (T.parasha.length) out.push('parasha: ' + q(T.parasha));
    if (T.moed.length) out.push('moed: ' + q(T.moed));
    return out;
  }

  // חלון שמירה. save מחזיר Promise עם קישור לדף שנוצר (או זורק שגיאה)
  function dialog(o) {
    css();
    const old = document.getElementById('tg-shade'); if (old) old.remove();
    const sh = document.createElement('div'); sh.id = 'tg-shade';
    let pw = ''; try { pw = JSON.parse(sessionStorage.getItem('otzar_more') || 'null') || ''; } catch (e) {}
    sh.innerHTML = `<div id="tg-win" role="dialog" aria-label="שמירה בחומרים שלי באתר">
      <div class="tg-h"><b>⭐ שמירה בחומרים שלי באתר</b><button class="tg-x" aria-label="סגירה">✕</button></div>
      <div class="tg-in">
        <p class="tg-note">${o.note || 'מה ששומרים כאן עולה לאתר, לספרייה ולתוכנות לכיתה. אם מסמנים פרשה או מועד, הוא יופיע גם בדף הבית, בשבוע של הפרשה או כשהמועד מתקרב.'}</p>
        <div><label class="tg-l" style="font-weight:800;color:#5a3414">שם</label><input type="text" class="tg-name" maxlength="80" value="${esc(o.name || '')}"></div>
        <div class="tg-pick"></div>
        <div class="tg-pw"${pw ? ' hidden' : ''}><label class="tg-l" style="font-weight:800;color:#5a3414">סיסמת מורה</label><input type="password" class="tg-pass" autocomplete="current-password"></div>
        <button type="button" class="tg-go">⭐ שמירה באתר</button>
        <div class="tg-msg" aria-live="polite"></div>
      </div></div>`;
    document.body.appendChild(sh);
    const $ = s => sh.querySelector(s);
    const P = picker($('.tg-pick'), o.tags || {});
    const msg = (t, k) => { const m = $('.tg-msg'); m.className = 'tg-msg ' + (k || ''); m.innerHTML = t; };
    const close = () => sh.remove();
    sh.addEventListener('click', e => { if (e.target === sh || e.target.closest('.tg-x')) close(); });
    $('.tg-go').onclick = async () => {
      const name = $('.tg-name').value.trim(), tags = P.get(), pass = ($('.tg-pass').value || '').trim() || pw;
      if (!name) return msg('כתבו שם.', 'bad');
      if (!tags.nose) return msg('בחרו נושא, כדי שיופיע במקום הנכון באתר.', 'bad');
      if (!pass) { $('.tg-pw').hidden = false; $('.tg-pass').focus(); return msg('כתבו את סיסמת המורה.', 'bad'); }
      $('.tg-go').disabled = true; msg('שומר באתר...');
      try {
        const link = await o.save(tags, name, pass);
        try { sessionStorage.setItem('otzar_more', JSON.stringify(pass)); } catch (e) {}
        msg(`✓ נשמר. בעוד דקה או שתיים הוא יופיע באתר: <a href="${esc(link)}" target="_blank" rel="noopener">${esc(link)}</a>`, 'ok');
      } catch (e) {
        $('.tg-pw').hidden = false;
        msg(esc(e && e.message || e), 'bad');
      } finally { $('.tg-go').disabled = false; }
    };
    return { close };
  }

  // שליחה לשרת של אזור התלמיד
  const API_URL = '{{ site.data.hagdarot.ezor_talmid | default: "" | strip }}';
  function apiUrl() {
    const m = d => { const x = d && d.querySelector('meta[name="otzar-api"]'); return x && x.content || ''; };
    let u = m(document); if (!u) { try { u = m(parent.document); } catch (e) {} }
    return u || (/^https:\/\//.test(API_URL) ? API_URL : '');
  }
  async function api(action, body) {
    const url = apiUrl();
    if (!url) throw new Error('אזור התלמיד לא מחובר לאתר, ולכן אי אפשר לשמור מכאן.');
    let res;
    try { res = await fetch(url, { method: 'POST', body: JSON.stringify(Object.assign({ action }, body)) }); }
    catch (e) { throw new Error('אין חיבור לשרת. בדקו את האינטרנט.'); }
    let j; try { j = await res.json(); } catch (e) { throw new Error('התקבלה תשובה לא צפויה מהשרת'); }
    if (!j.ok) throw new Error(j.error || 'שגיאה');
    return j;
  }
  // שמירת קובץ באתר (דרך ניהול האתר). קובץ קיים מתעדכן
  async function siteSave(pw, path, text, title) {
    const g = await api('nihulGet', { pw, path });
    return api('nihulSave', { pw, path, sha: g.sha || '', text, title });
  }

  window.Tagit = { NOSIM, KITOT, PARASHOT, MOADIM, SFARIM, clean, picker, frontMatter, dialog, api, apiUrl, siteSave };
})();
