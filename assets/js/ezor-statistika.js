// כניסת מורה: סטטיסטיקת הכניסות לאתר (מ-GoatCounter, דרך הסקריפט של גוגל).
// GoatCounter סופר כניסות באופן כללי ולא מזהה אנשים.
window.EzStats = (function () {
  const { esc, api, heb } = window.Ezor;
  let el = null, pw = null, range = 'week', nav = 0;
  const RANGES = [['today', 'היום'], ['week', 'שבוע'], ['month', 'חודש'], ['year', 'שנה']];
  const RANGE_TXT = { today: 'היום', week: 'בשבוע האחרון', month: 'בחודש האחרון', year: 'בשנה האחרונה' };
  const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  const num = n => Number(n || 0).toLocaleString('he-IL');

  // GoatCounter שולח לכל מכשיר רק קוד (phone, tablet...) ולפעמים בלי שם, ולכן מתרגמים לפי הקוד
  const SIZES = {
    phone: '📱 טלפון', largephone: '📱 טלפון גדול', tablet: '📲 טאבלט או מחשב נייד קטן', desktop: '💻 מחשב', desktophd: '🖥️ מסך מחשב גדול (או לוח חכם)', unknown: '❔ לא ידוע',
    'Phones': '📱 טלפון', 'Large phones, small tablets': '📱 טלפון גדול', 'Tablets and small laptops': '📲 טאבלט או מחשב נייד קטן',
    'Computer monitors': '💻 מחשב', 'Computer monitors larger than HD': '🖥️ מסך מחשב גדול (או לוח חכם)', '(unknown)': '❔ לא ידוע'
  };
  const sizeName = x => SIZES[String(x.id || '').toLowerCase()] || SIZES[x.name] || x.name || x.id || 'לא ידוע';
  let regions = null;
  try { regions = new Intl.DisplayNames(['he'], { type: 'region' }); } catch (e) {}
  function place(p) {
    const n = String(p.name || '');
    const code = /^[A-Z]{2}$/.test(n) ? n : /^[A-Z]{2}$/.test(String(p.id || '')) ? p.id : '';
    if (code && regions) { try { return regions.of(code); } catch (e) {} }
    if (!n || /unknown|no data/i.test(n)) return 'לא ידוע';
    if (n === 'Israel') return 'ישראל';
    return n;
  }
  const isDirect = n => !n || /^\((no data|unknown|direct)\)$/i.test(n);
  function page(p) {
    const t = String(p.title || '').replace(/\s*[|·–-]\s*אוצר (?:המלמד|למורה)\s*$/, '').trim();
    if (p.path === '/') return 'דף הבית';
    return t && t !== 'אוצר המלמד' && t !== 'אוצר למורה' ? t : decodeURIComponent(p.path || '');
  }

  async function start(target, password) {
    el = target; pw = password;
    if (!document.getElementById('nihul-css')) {
      const l = document.createElement('link');
      l.id = 'nihul-css'; l.rel = 'stylesheet'; l.href = '/assets/css/nihul.css';
      document.head.appendChild(l);
    }
    load(false);
  }

  async function load(fresh) {
    const my = ++nav;
    el.innerHTML = head() + '<div class="panel empty">טוען את הנתונים מ-GoatCounter...</div>';
    bindHead();
    let D;
    try { D = await api('statistika', { pw, range, fresh: !!fresh }); }
    catch (e) {
      if (my !== nav) return;
      el.innerHTML = head() + `<div class="panel"><p class="ez-err" role="alert">${esc(e.message)}</p>
        <p class="muted small">אם עוד לא עשית את ההכנה (המפתח מ-GoatCounter), זה המצב הרגיל. בינתיים אפשר לראות את הנתונים באתר של <a href="https://otzar-hamelamed.goatcounter.com" target="_blank" rel="noopener">GoatCounter</a>.</p></div>`;
      bindHead(); return;
    }
    if (my !== nav) return;
    render(D);
  }

  function head() {
    return `<div class="st-head"><h2>📈 כניסות לאתר</h2>
      <div class="chips st-range" role="group" aria-label="תקופה">${RANGES.map(([k, t]) => `<button data-r="${k}" class="${k === range ? 'on' : ''}">${t}</button>`).join('')}</div>
      <button class="btn ghost sm" id="st-fresh" title="למשוך נתונים חדשים">רענון</button></div>`;
  }
  function bindHead() {
    el.querySelectorAll('.st-range button').forEach(b => b.onclick = () => { range = b.dataset.r; load(false); });
    const f = el.querySelector('#st-fresh'); if (f) f.onclick = () => load(true);
  }

  // עמודות לפי יום (או לפי שעה ביום אחד, או לפי שבוע בשנה)
  function series(D) {
    if (D.range === 'today') {
      const h = (D.daily[D.daily.length - 1] || {}).hourly || [];
      const nowH = new Date().getHours();
      return h.slice(0, nowH + 1).map((n, i) => ({ n, label: String(i).padStart(2, '0') + ':00', tip: `שעה ${String(i).padStart(2, '0')}:00 עד ${String(i + 1).padStart(2, '0')}:00` }));
    }
    const days = D.daily.map(d => ({ n: d.n, day: d.day }));
    if (D.range !== 'year') return days.map((d, i) => {
      const w = DAYS[new Date(d.day + 'T12:00:00').getDay()], h = heb(d.day), dd = h.split(' ')[0];
      // שם החודש רק בעמודה הראשונה ובראש חודש
      return { n: d.n, label: i === 0 || dd === "א'" ? h : dd, tip: `יום ${w}, ${h}` };
    });
    const weeks = [];
    for (let i = 0; i < days.length; i += 7) {
      const part = days.slice(i, i + 7);
      weeks.push({ n: part.reduce((a, d) => a + d.n, 0), label: heb(part[0].day), tip: `השבוע שמתחיל ב-${heb(part[0].day)}` });
    }
    return weeks;
  }

  function bars(list) {
    const max = Math.max(1, ...list.map(x => x.n));
    const every = Math.ceil(list.length / 8);
    return `<div class="st-bars" role="img" aria-label="גרף כניסות">${list.map((x, i) => `
      <div class="st-col" tabindex="0" data-tip="${esc(x.tip)}: ${num(x.n)} מבקרים" aria-label="${esc(x.tip)}: ${num(x.n)} מבקרים">
        <span class="st-bar" style="height:${Math.round(100 * x.n / max)}%"></span>
        <small>${i % every === 0 || x.label.includes(' ') ? esc(x.label) : ''}</small>
      </div>`).join('')}</div>`;
  }

  function ranked(title, list, name, empty, link, note) {
    const max = Math.max(1, ...list.map(x => x.n));
    return `<div class="panel st-card"><h3>${title}</h3>${note ? `<p class="muted small st-note">${note}</p>` : ''}${list.length ? `<ol class="st-rank">${list.map(x => {
      const nm = esc(name(x));
      return `<li><span class="st-name">${link && link(x) ? `<a href="${esc(link(x))}" target="_blank" rel="noopener">${nm}</a>` : nm}</span><b>${num(x.n)}</b>
        <span class="st-track"><span style="width:${Math.max(2, Math.round(100 * x.n / max))}%"></span></span></li>`;
    }).join('')}</ol>` : `<p class="empty">${empty}</p>`}</div>`;
  }

  function render(D) {
    const s = series(D);
    const busy = s.reduce((a, x) => x.n > a.n ? x : a, { n: -1 });
    const pages = D.pages.filter(p => !p.event);
    const refs = D.refs.map(r => ({ n: r.n, name: isDirect(r.name) ? 'כניסה ישירה (קישור שמור, הקלדה, וואטסאפ)' : r.name.replace(/^https?:\/\//, '') }));
    el.innerHTML = head() + `
      <div class="st-tiles">
        <div class="panel st-tile"><small>מבקרים ${RANGE_TXT[D.range]}</small><b>${num(D.total)}</b></div>
        ${D.range !== 'today' ? `<div class="panel st-tile"><small>ממוצע ליום</small><b>${num(Math.round(D.total / Math.max(1, D.days)))}</b></div>` : ''}
        ${busy.n > 0 ? `<div class="panel st-tile"><small>${D.range === 'today' ? 'השעה העמוסה' : D.range === 'year' ? 'השבוע העמוס' : 'היום העמוס'}</small><b>${num(busy.n)}</b><small>${esc(busy.tip)}</small></div>` : ''}
      </div>
      <div class="panel st-card"><h3>${D.range === 'today' ? 'מבקרים לפי שעה' : D.range === 'year' ? 'מבקרים לפי שבוע' : 'מבקרים לפי יום'}</h3>
        ${s.some(x => x.n) ? bars(s) : '<p class="empty">אין עדיין כניסות בתקופה הזאת.</p>'}</div>
      <div class="st-grid">
        ${ranked('📄 הדפים הכי פופולריים', pages, page, 'אין עדיין נתונים.', p => p.path)}
        ${ranked('🔗 מאיפה הגיעו', refs, r => r.name, 'אין עדיין נתונים.')}
        ${ranked('🌍 מאיזה מקום', D.places, place, 'אין עדיין נתונים.')}
        ${ranked('📱 באיזה מכשיר', D.sizes.filter(x => x.n > 0), sizeName, 'אין עדיין נתונים.', null,
          'כמה מהמבקרים נכנסו מטלפון, מטאבלט או ממחשב. זה נקבע לפי רוחב המסך שלהם. לוח חכם נספר בדרך כלל כ"מחשב" או כ"מסך מחשב גדול".')}
        ${ranked('💻 מערכת הפעלה', D.systems, x => !x.name || /unknown/i.test(x.name) ? 'לא ידוע' : x.name, 'אין עדיין נתונים.')}
      </div>
      <p class="muted small">הנתונים מ-GoatCounter, ומתעדכנים כל 10 דקות (עודכן ב-${esc(D.at.slice(11))}). הוא סופר כניסות באופן כללי ולא מזהה אנשים. כניסות מגלשנים שחוסמים ספירה לא נספרות, ולכן המספר האמיתי יכול להיות קצת גבוה יותר.</p>`;
    bindHead();
  }

  return start;
})();
