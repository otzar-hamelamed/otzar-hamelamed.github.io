---
# הקובץ עובר דרך Jekyll, כדי לקבל את כתובת השרת של אזור התלמיד מ-_data/hagdarot.yml
---
// שמירה בענן: מה שהמורה מכין (היכל המשנה, היכל הגמרא, ארמית, יוצר המשחקים, חדרי בריחה, לוח דיגיטלי לכיתה,
// ורשימות התלמידים, הנקודות, סידור הישיבה, הקבוצות והתורנים של הכלים לכיתה)
// נשמר גם בשרת של האתר, לפי "קוד אישי", ונפתח בכל מחשב שמקלידים בו את אותו הקוד.
// התוכנות עצמן לא משתנות: הן ממשיכות לשמור בדפדפן, והקובץ הזה מסנכרן את מה שהן שמרו.
// window.Anan.init({ open: 'mishna_library', reload() }) - open = המפתח של התוכנה שפתוחה עכשיו
(function () {
  if (window.Anan) return;
  const API = '{{ site.data.hagdarot.ezor_talmid | default: "" | strip }}';
  const K_KOD = 'otzar_anan_kod', K_META = 'otzar_anan_meta', K_LAST = 'otzar_anan_last';
  const DAY = 864e5;

  // מה מסנכרנים, ואיך כל תוכנה שומרת (אובייקט לפי מזהה / רשימה עם מזהה)
  const byId = f => ({
    toMap(raw) { const m = {}; (Array.isArray(raw) ? raw : []).forEach(x => { const id = f(x); if (id) m[id] = x; }); return m; },
    fromMap(m, raw) {
      const old = Array.isArray(raw) ? raw : [], seen = {};
      const kept = old.filter(x => { const id = f(x); if (id && m[id] && !seen[id]) { seen[id] = 1; return true; } return false; }).map(x => m[f(x)]);
      const fresh = Object.keys(m).filter(id => !seen[id]).map(id => m[id]);
      return fresh.concat(kept);
    }
  });
  const obj = {
    toMap: raw => (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}),
    fromMap(m, raw) { const out = {}; Object.keys(raw && typeof raw === 'object' ? raw : {}).forEach(id => { if (m[id]) out[id] = m[id]; }); Object.keys(m).forEach(id => { out[id] = m[id]; }); return out; }
  };
  const lists = byId(x => x && x.id);
  // שמירה שבנויה כ"לכל רשימת תלמידים - מה ששייך לה" (raw[k][שם הרשימה]); מה שמחוץ לזה נשאר כמו שהוא
  const perList = (k, name, fix) => ({
    name,
    toMap: raw => obj.toMap(raw && raw[k]),
    fromMap: (m, raw) => { const out = Object.assign({}, raw && typeof raw === 'object' ? raw : {}, { [k]: obj.fromMap(m, raw && raw[k]) }); return fix ? fix(out) : out; }
  });
  const STORES = {
    mishna_library: Object.assign({ name: 'היכל המשנה' }, obj),
    sugya_library: Object.assign({ name: 'היכל הגמרא' }, obj),
    aramit_custom_games: Object.assign({ name: 'ארמית' }, byId(x => x && x.id)),
    otzar_mischakim_v1: {
      name: 'יוצר המשחקים',
      toMap: raw => lists.toMap(raw && raw.lists),
      fromMap: (m, raw) => Object.assign({}, raw && typeof raw === 'object' ? raw : {}, { lists: lists.fromMap(m, raw && raw.lists) })
    },
    // המבוכים שהמורה בנה, כל אחד בנפרד
    otzar_mavoch_v1: {
      name: 'מבוכים',
      toMap: raw => lists.toMap(raw && raw.lists),
      fromMap: (m, raw) => Object.assign({}, raw && typeof raw === 'object' ? raw : {}, { lists: lists.fromMap(m, raw && raw.lists) })
    },
    otzar_bricha_v1: Object.assign({ name: 'חדרי בריחה' }, byId(x => x && x.S && x.S.id)),
    // לוח דיגיטלי לכיתה: כל כיתה (הלוח, הדפים, ימי ההולדת, מערכת השעות) נשמרת בנפרד
    otzar_kita_shelanu_v2: {
      name: 'לוח דיגיטלי לכיתה',
      toMap: raw => obj.toMap(raw && raw.kitot),
      fromMap: (m, raw) => {
        const out = Object.assign({}, raw && typeof raw === 'object' ? raw : {}, { kitot: obj.fromMap(m, raw && raw.kitot) });
        if (!out.kitot[out.cur]) out.cur = Object.keys(out.kitot)[0];
        return out;
      }
    },
    // הכלים לכיתה: רשימות התלמידים, סידור הישיבה, הקבוצות והתורנים (כל רשימה נשמרת בנפרד)
    otzar_reshimot_v1: perList('lists', 'רשימות התלמידים', out => { if (!out.lists[out.current]) out.current = Object.keys(out.lists)[0]; return out; }),
    otzar_sidur_yeshiva_v1: {
      name: 'סידור ישיבה',
      toMap(raw) {
        const m = {}; raw = raw && typeof raw === 'object' ? raw : {};
        Object.keys(raw.seats || {}).forEach(l => { (m[l] = m[l] || {}).s = raw.seats[l]; });
        Object.keys(raw.free || {}).forEach(l => { (m[l] = m[l] || {}).f = raw.free[l]; });
        return m;
      },
      fromMap(m, raw) {
        const out = Object.assign({}, raw && typeof raw === 'object' ? raw : {}), seats = {}, free = {};
        Object.keys(m).forEach(l => { if (m[l] && m[l].s) seats[l] = m[l].s; if (m[l] && m[l].f) free[l] = m[l].f; });
        out.seats = seats; out.free = free;
        return out;
      }
    },
    // הנקודות של "מי עונה?" ו"לוח נקודות", לכל רשימת תלמידים (s = לתלמידים, g = לקבוצות)
    otzar_nekudot_v1: {
      name: 'נקודות',
      toMap(raw) {
        const m = {}; raw = raw && typeof raw === 'object' ? raw : {};
        ['s', 'g'].forEach(x => Object.keys(raw[x] || {}).forEach(l => { if (Object.keys(raw[x][l] || {}).length) (m[l] = m[l] || {})[x] = raw[x][l]; }));
        return m;
      },
      fromMap(m, raw) {
        const out = Object.assign({}, raw && typeof raw === 'object' ? raw : {}, { s: {}, g: {} });
        Object.keys(m).forEach(l => ['s', 'g'].forEach(x => { if (m[l] && m[l][x]) out[x][l] = m[l][x]; }));
        return out;
      }
    },
    // על מה קיבלו נקודות בכל יום, המיומנויות והמראה של לוח הנקודות, והתמונות שהמורה העלה (כל תמונה בנפרד)
    otzar_yoman_nekudot_v1: Object.assign({ name: 'יומן הנקודות' }, obj),
    otzar_nekudot_look_v1: Object.assign({ name: 'מיומנויות וסמלים' }, obj),
    otzar_tmunot_v1: Object.assign({ name: 'תמונות התלמידים והרקע' }, obj),
    otzar_kvutzot_v1: perList('last', 'קבוצות'),
    otzar_toranim_v1: perList('byList', 'תורנים'),
    // דפי הקשר: הדף של כל שבוע, המראה הקבוע של כל כיתה, והתבניות של המורה - כל אחד בנפרד
    otzar_daf_kesher_v1: Object.assign({ name: 'דף קשר' }, obj),
    otzar_mivchanim_v1: Object.assign({ name: 'מבחנים וכרטיסיות' }, obj)   // כל מבחן או דף בנפרד
  };

  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const parse = s => { try { return JSON.parse(s); } catch (e) { return null; } };
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36) + s.length.toString(36); }
  const hOf = x => hash(JSON.stringify(x));

  const kod = () => (ls.get(K_KOD) || '').trim();
  async function api(action, body) {
    if (!/^https:\/\//.test(API)) throw new Error('השמירה בענן עוד לא מחוברת לאתר.');
    let res;
    try { res = await fetch(API, { method: 'POST', body: JSON.stringify(Object.assign({ action, kod: kod() }, body)) }); }
    catch (e) { throw new Error('אין חיבור לשרת. אולי אין אינטרנט, או שהרשת כאן חוסמת אותו.'); }
    let j; try { j = await res.json(); } catch (e) { throw new Error('התקבלה תשובה לא צפויה מהשרת.'); }
    if (!j.ok) throw new Error(/פעולה לא מוכרת/.test(j.error || '') ? 'השרת עוד לא עודכן לשמירה בענן (צריך להדביק את הקוד החדש בגוגל).' : j.error || 'שגיאה');
    return j;
  }

  /* ---------- מיזוג ---------- */
  // לכל משחק זוכרים מתי השתנה לאחרונה (ומתי נמחק). בכל מיזוג - הגרסה החדשה ביותר מנצחת
  function localState(key, meta) {
    const st = STORES[key], raw = parse(ls.get(key));
    const L = st.toMap(raw), first = !meta[key];
    const m = meta[key] || (meta[key] = { h: {}, t: {}, dead: {} });
    const now = Date.now();
    Object.keys(L).forEach(id => {
      const h = hOf(L[id]);
      // במחשב שעוד לא סונכרן: מה שיש בו נחשב ישן, כדי שלא ידרוס את מה שבענן
      if (m.h[id] !== h) { m.h[id] = h; m.t[id] = first ? 1 : now; delete m.dead[id]; }
    });
    Object.keys(m.h).forEach(id => { if (!L[id]) { m.dead[id] = now; delete m.h[id]; delete m.t[id]; } });
    return { raw, L, m };
  }
  function merge(L, m, C) {
    C = C || { items: {}, t: {}, dead: {} };
    const items = {}, t = {}, dead = {};
    const ids = new Set([...Object.keys(L), ...Object.keys(C.items || {}), ...Object.keys(m.dead), ...Object.keys(C.dead || {})]);
    const old = Date.now() - 180 * DAY;
    ids.forEach(id => {
      const lt = L[id] ? m.t[id] || 1 : -1, ct = C.items && C.items[id] ? (C.t && C.t[id]) || 1 : -1;
      const dt = Math.max(m.dead[id] || -1, (C.dead && C.dead[id]) || -1);
      const best = Math.max(lt, ct, dt);
      if (best === dt && dt > 0) { if (dt > old) dead[id] = dt; return; }
      if (lt >= ct) { items[id] = L[id]; t[id] = lt; } else { items[id] = C.items[id]; t[id] = ct; }
    });
    return { items, t, dead };
  }
  const sameItems = (a, b) => {
    const ka = Object.keys(a), kb = Object.keys(b || {});
    return ka.length === kb.length && ka.every(id => b[id] && hOf(a[id]) === hOf(b[id]));
  };
  const sameStore = (a, b) => !!b && sameItems(a.items, b.items) && JSON.stringify(a.dead) === JSON.stringify(b.dead || {}) &&
    Object.keys(a.t).every(id => a.t[id] === (b.t || {})[id]);

  let busy = null, openKey = '', reloadFn = null, touched = false, onState = () => {};
  // hold = מפתח של תוכנה פתוחה שלא כותבים אליה עכשיו (כדי לא לדרוס מה שיש לה בזיכרון)
  async function sync(hold) {
    if (!kod()) return { off: true };
    if (busy) return busy;
    busy = (async () => {
      onState('busy');
      const meta = parse(ls.get(K_META)) || {};
      const loc = {};
      Object.keys(STORES).forEach(k => { loc[k] = localState(k, meta); });
      ls.set(K_META, JSON.stringify(meta));
      let got = await api('ananGet', {}), M = null;
      for (let tries = 0; tries < 4; tries++) {
        const cloud = (got.data && got.data.keys) || {};
        M = Object.assign({}, cloud);   // מפתחות שהגרסה הזאת לא מכירה נשארים בענן כמו שהם
        Object.keys(STORES).forEach(k => { M[k] = merge(loc[k].L, loc[k].m, cloud[k]); });
        const changed = Object.keys(STORES).some(k => !sameStore(M[k], cloud[k]));
        if (!changed) break;
        const put = await api('ananPut', { v: got.v || 0, data: { keys: M } });
        if (!put.conflict) break;
        got = put;   // מכשיר אחר שמר באמצע: ממזגים שוב עם מה שהוא שמר
      }
      const pulled = [];
      Object.keys(STORES).forEach(k => {
        const st = STORES[k], { raw, L, m } = loc[k], R = M[k];
        if (sameItems(R.items, L)) { meta[k] = { h: m.h, t: R.t, dead: R.dead }; return; }
        if (k === hold) {   // לא נוגעים: בטעינה הבאה של התוכנה זה ייכנס
          meta[k] = { h: m.h, t: m.t, dead: R.dead };
          pulled.push(k); return;
        }
        if (!raw && !Object.keys(R.items).length) return;
        const out = st.fromMap(R.items, raw);
        if (!ls.set(k, JSON.stringify(out))) return;
        const h = {}; Object.keys(R.items).forEach(id => { h[id] = hOf(R.items[id]); });
        meta[k] = { h, t: R.t, dead: R.dead };
        pulled.push(k);
      });
      ls.set(K_META, JSON.stringify(meta));
      ls.set(K_LAST, String(Date.now()));
      snap();
      onState('ok');
      return { pulled };
    })();
    try { return await busy; }
    catch (e) { onState('bad', e.message); throw e; }
    finally { busy = null; }
  }

  /* ---------- מתי מסנכרנים ---------- */
  const seen = {};
  function snap() { Object.keys(STORES).forEach(k => { seen[k] = ls.get(k); }); }
  let timer = 0;
  function soon(ms) { clearTimeout(timer); timer = setTimeout(() => sync(openKey).then(r => r && r.pulled && r.pulled.includes(openKey) && onState('newer')).catch(() => {}), ms); }

  async function first() {
    try {
      const r = await sync(touched ? openKey : '');
      if (!r || !r.pulled || !openKey || !r.pulled.includes(openKey)) return;
      if (!touched && reloadFn) { onState('reload'); reloadFn(); } else onState('newer');
    } catch (e) { /* כבר הוצג */ }
  }

  function init(o) {
    o = o || {};
    openKey = o.open && STORES[o.open] ? o.open : '';
    reloadFn = o.reload || null;
    if (o.onState) onState = o.onState;
    snap();
    // שינוי בתוכנה: בודקים כל 4 שניות, ושולחים לענן 3 שניות אחרי השינוי האחרון
    setInterval(() => {
      if (!kod()) return;
      if (Object.keys(STORES).some(k => ls.get(k) !== seen[k])) { snap(); soon(3000); }
    }, 4000);
    setInterval(() => { if (kod() && !document.hidden) soon(10); }, 5 * 60000);
    document.addEventListener('visibilitychange', () => { if (document.hidden && kod() && Object.keys(STORES).some(k => ls.get(k) !== seen[k])) { snap(); soon(10); } });
    if (kod()) first();
  }
  // המשתמש כבר התחיל לעבוד בתוכנה (אז לא מרעננים לו לבד)
  function touch() { touched = true; }

  async function connect(k) {
    k = String(k || '').trim();
    if (k.length < 8) throw new Error('הקוד האישי צריך להיות באורך 8 תווים לפחות.');
    const prev = kod();
    ls.set(K_KOD, k);
    try {
      const j = await api('ananGet', {});
      // קוד אחר מהקודם: מתחילים את הסנכרון מחדש (מה שיש במחשב הזה נשמר ומתווסף)
      if (prev !== k) ls.del(K_META);
      const r = await sync('');
      return { fresh: !!j.fresh, pulled: r.pulled || [] };
    } catch (e) { if (prev) ls.set(K_KOD, prev); else ls.del(K_KOD); throw e; }
  }
  function disconnect() { ls.del(K_KOD); ls.del(K_META); ls.del(K_LAST); onState('off'); }
  const last = () => +ls.get(K_LAST) || 0;

  window.Anan = { init, touch, sync: () => sync(openKey), connect, disconnect, kod, last, STORES, pullNow: () => sync('') };
})();
