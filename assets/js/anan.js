---
# הקובץ עובר דרך Jekyll, כדי לקבל את כתובת השרת של אזור התלמיד מ-_data/hagdarot.yml
---
// שמירה בענן: מה שהמורה מכין (היכל המשנה, היכל הגמרא, ארמית, יוצר המשחקים, חדרי בריחה, לוח דיגיטלי לכיתה,
// ורשימות התלמידים, הנקודות, סידור הישיבה, הקבוצות והתורנים של הכלים לכיתה)
// נשמר גם בשרת של האתר, לפי "קוד אישי", ונפתח בכל מחשב שמקלידים בו את אותו הקוד.
// התוכנות עצמן לא משתנות: הן ממשיכות לשמור בדפדפן, והקובץ הזה מסנכרן את מה שהן שמרו.
// כשאותו דבר השתנה גם במחשב הזה וגם בענן (או בכניסה ראשונה לענן ממחשב שכבר יש בו נתונים) - לא מחליפים לבד:
// שני הצדדים נשארים כמו שהם עד שהמורה בוחר (Anan.conflicts, Anan.resolve). מה שהוחלף נשמר בגיבוי (Anan.backup).
// window.Anan.init({ open: 'mishna_library', reload() }) - open = המפתח של התוכנה שפתוחה עכשיו
(function () {
  if (window.Anan) return;
  const API = '{{ site.data.hagdarot.ezor_talmid | default: "" | strip }}';
  const K_KOD = 'otzar_anan_kod', K_META = 'otzar_anan_meta', K_LAST = 'otzar_anan_last', K_GIBUI = 'otzar_anan_gibui';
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
    otzar_mivtzaim_v1: Object.assign({ name: 'ניצול נקודות' }, obj),   // מי ניצל נקודות, לכל רשימה (kelim/files/mivtzaim.js)
    otzar_nekudot_look_v1: Object.assign({ name: 'מיומנויות וסמלים' }, obj),
    otzar_tmunot_v1: Object.assign({ name: 'תמונות התלמידים והרקע' }, obj),
    otzar_kvutzot_v1: perList('last', 'קבוצות'),
    otzar_hagrala_v1: perList('tamid', 'מי משתתף בהגרלות'),
    otzar_toranim_v1: perList('byList', 'תורנים'),
    // דפי הקשר: הדף של כל שבוע, המראה הקבוע של כל כיתה, והתבניות של המורה - כל אחד בנפרד
    otzar_daf_kesher_v1: Object.assign({ name: 'דף קשר' }, obj),
    otzar_mivchanim_v1: Object.assign({ name: 'מבחנים וכרטיסיות' }, obj),   // כל מבחן או דף בנפרד
    otzar_ktav_v1: Object.assign({ name: 'סוג הכתב בלוחות' }, obj)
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

  /* ---------- מחשב חדש: הלוח והרשימה הריקים שנפתחים לבד לא נחשבים, ובוחרים את הכיתה שהמורה עבד בה ---------- */
  const KITA = 'otzar_kita_shelanu_v2', RESH = 'otzar_reshimot_v1', NEK = 'otzar_nekudot_v1', YOM = 'otzar_yoman_nekudot_v1', MIV = 'otzar_mivtzaim_v1';
  const BCHIRA = 'otzar_bchira';   // בענן בלבד: { kita, list } - הכיתה והרשימה האחרונות שהמורה עבד בהן
  const OLD_START = 'iykzimas';          // הלוח הראשון כמו שנפתח לפני שהתחילו לשמור את k.start
  const has = o => !!o && Object.keys(o).length > 0;
  function emptyKita(k) {
    if (!k || k.name !== 'הכיתה שלי' || !Array.isArray(k.pages) || k.pages.length !== 1) return false;
    if (has(k.bd) || has(k.sched) || has(k.log) || has(k.absent) || has(k.noch) || has(k.notes) || has(k.shinui)) return false;
    const now = JSON.stringify((k.pages[0].items || []).map(x => [x.t, x.x, x.y, x.w, x.h, x.c]));
    return k.start ? now === k.start : hash(now) === OLD_START;
  }
  const emptyList = l => !!l && !(l.names || []).length;
  // מוציא את הריקים כשיש משהו אמיתי במקומם. L = במחשב, C = בענן
  function dropEmpty(L, C) {
    const cl = (C[RESH] || {}).items || {}, ck = (C[KITA] || {}).items || {}, D = 'הכיתה שלי';
    const full = Object.keys(cl).some(n => !emptyList(cl[n]));
    if (full && emptyList(L[RESH][D]) && !cl[D]) delete L[RESH][D];
    const real = Object.keys(ck).filter(id => !emptyKita(ck[id]));
    Object.keys(L[KITA]).forEach(id => { if (emptyKita(L[KITA][id]) && !ck[id] && has(ck)) delete L[KITA][id]; });
    // לוח ריק שכבר הגיע פעם לענן ממחשב אחר: מוחקים אותו רק אם גם אין לו רשימה משלו
    if (real.length) Object.keys(ck).forEach(id => {
      const k = ck[id], l = k.list && cl[k.list];
      if (emptyKita(k) && (!L[KITA][id] || emptyKita(L[KITA][id])) && (emptyList(l) || !l || real.some(r => ck[r].list === k.list))) { delete L[KITA][id]; C[KITA].dead = Object.assign({}, C[KITA].dead, { [id]: Date.now() }); delete ck[id]; }
    });
  }

  /* ---------- מיזוג ---------- */
  // לכל דבר זוכרים: h = איך הוא נראה כאן, b = איך הוא נראה בפעם האחרונה שהמחשב והענן היו שווים,
  // t = מתי השתנה, dead = מתי נמחק. השתנה רק בצד אחד - הצד הזה נכנס. השתנה בשניהם - שואלים את המורה
  function localState(key, meta) {
    const st = STORES[key], raw = parse(ls.get(key));
    const L = st.toMap(raw), first = !meta[key];
    const m = meta[key] || (meta[key] = { h: {}, t: {}, dead: {}, b: {}, n: 1 });   // n = עוד לא סונכרן אף פעם
    const now = Date.now();
    Object.keys(L).forEach(id => {
      const h = hOf(L[id]);
      // במחשב שעוד לא סונכרן: מה שיש בו נחשב ישן, כדי שלא ידרוס את מה שבענן
      if (m.h[id] !== h) { m.h[id] = h; m.t[id] = first ? 1 : now; delete m.dead[id]; }
    });
    Object.keys(m.h).forEach(id => { if (!L[id]) { m.dead[id] = now; delete m.h[id]; delete m.t[id]; } });
    return { raw, L, m };
  }
  // דברים קטנים (צבעים, סמלים, תמונות) - לא שואלים עליהם, החדש נכנס
  const NO_ASK = { otzar_nekudot_look_v1: 1, otzar_tmunot_v1: 1, otzar_ktav_v1: 1, otzar_hagrala_v1: 1 };
  // נקודות של רשימה, היומן שלהן (על מה, בכל יום) ומי ניצל אותן הולכים יחד: בחירה אחת לכולם
  const groupOf = (k, id) => k === NEK || k === MIV ? 'nek:' + id : k === YOM ? 'nek:' + id.slice(0, -11) : k + ':' + id;
  // השתנה בשני הצדדים? (m.b חסר = מחשב שסונכרן לפני שהתחילו לזכור את b: פעם אחת לפי הזמן, כמו קודם)
  function clash(k, id, l, c, m) {
    if (!l || !c || NO_ASK[k] || !m.b) return false;
    const hl = hOf(l), hc = hOf(c), b = m.b[id];
    if (hl === hc || hl === b || hc === b) return false;
    return !(k === RESH && !b && (emptyList(l) || emptyList(c)));
  }
  // ask = קבוצות שמחכות לבחירה, pick = { קבוצה: 'cloud' / 'local' }. held = מה שנשאר בינתיים כמו שהוא בכל צד
  function merge(k, L, m, C, ask, pick) {
    C = C || { items: {}, t: {}, dead: {} };
    const items = {}, t = {}, dead = {}, held = {}, lost = [], now = Date.now();
    const ids = new Set([...Object.keys(L), ...Object.keys(C.items || {}), ...Object.keys(m.dead), ...Object.keys(C.dead || {})]);
    const old = now - 180 * DAY;
    ids.forEach(id => {
      const l = L[id], c = C.items && C.items[id], g = groupOf(k, id);
      const lt = l ? m.t[id] || 1 : -1, ct = c ? (C.t && C.t[id]) || 1 : -1;
      const dt = Math.max(m.dead[id] || -1, (C.dead && C.dead[id]) || -1);
      const differ = (l || c) && (!l || !c || hOf(l) !== hOf(c));
      if (differ && ask[g]) { held[id] = 1; if (c) { items[id] = c; t[id] = ct; } if (C.dead && C.dead[id]) dead[id] = C.dead[id]; return; }
      if (differ && pick[g]) {
        const mine = pick[g] === 'local', v = mine ? l : c, x = mine ? c : l;
        if (x) lost.push({ k, id, v: x });
        if (v) { items[id] = v; t[id] = mine ? Math.max(now, ct + 1, dt + 1) : Math.max(ct, dt + 1); } else dead[id] = now;
        return;
      }
      const best = Math.max(lt, ct, dt);
      if (best === dt && dt > 0) { if (dt > old) dead[id] = dt; return; }
      const b = l && c && m.b ? m.b[id] : null;
      // השתנה רק בצד אחד: הוא הנכון, גם אם השעון באחד המחשבים לא מכוון
      // רשימת תלמידים ריקה במחשב חדש לא דורסת רשימה מלאה
      const mine = b && differ && hOf(l) === b ? false : b && differ && hOf(c) === b ? true : l && c && k === RESH && !b && emptyList(l) !== emptyList(c) ? emptyList(c) : lt > ct;
      if (mine) { items[id] = l; t[id] = c && differ ? Math.max(lt, ct + 1) : !c && lt === 1 ? now : lt; } else { items[id] = c; t[id] = ct; }
    });
    return { store: { items, t, dead }, held, lost };
  }
  const sameItems = (a, b) => {
    const ka = Object.keys(a), kb = Object.keys(b || {});
    return ka.length === kb.length && ka.every(id => b[id] && hOf(a[id]) === hOf(b[id]));
  };
  const sameStore = (a, b) => !!b && sameItems(a.items, b.items) && JSON.stringify(a.dead) === JSON.stringify(b.dead || {}) &&
    Object.keys(a.t).every(id => a.t[id] === (b.t || {})[id]);

  let busy = null, openKey = '', reloadFn = null, touched = false, onState = () => {}, conf = [];
  // כניסה ראשונה במחשב שיש בו כבר לוח של אותה כיתה (אותו שם, מזהה אחר): זה אותו לוח, ולכן שואלים איזה מהם להשאיר
  function sameKita(raw, L, m, C) {
    const ck = (C && C.items) || {}, used = {};
    Object.keys(L).forEach(id => {
      if (ck[id] || emptyKita(L[id])) return;
      const to = Object.keys(ck).find(c => !L[c] && !used[c] && ck[c].name === L[id].name && !emptyKita(ck[c]));
      if (!to) return;
      used[to] = 1; L[to] = L[id]; delete L[id];
      if (raw.cur === id) raw.cur = to;
      ['h', 't', 'b'].forEach(x => { if (m[x] && m[x][id] != null) { m[x][to] = m[x][id]; delete m[x][id]; } });
    });
  }
  // הכיתה והרשימה שעובדים בהן: נשמרות בענן, ומחשב חדש נפתח עליהן
  function choice(loc, was) {
    const k = loc[KITA], l = loc[RESH], o = Object.assign({}, was);
    if (k.raw && k.L[k.raw.cur] && !emptyKita(k.L[k.raw.cur])) o.kita = k.raw.cur;
    if (l.raw && !emptyList(l.L[l.raw.current]) && l.L[l.raw.current]) o.list = l.raw.current;
    return o;
  }
  // hold = מפתח של תוכנה פתוחה שלא כותבים אליה עכשיו (כדי לא לדרוס מה שיש לה בזיכרון)
  // pick = מה שהמורה בחר: { קבוצה: 'cloud' / 'local' }
  async function sync(hold, pick) {
    if (!kod()) return { off: true };
    if (busy) { if (!pick) return busy; try { await busy; } catch (e) { /* ננסה שוב עכשיו */ } }
    pick = pick || {};
    busy = (async () => {
      onState('busy');
      const meta = parse(ls.get(K_META)) || {}, keys = Object.keys(STORES), fresh = {};
      const loc = {};
      keys.forEach(k => { fresh[k] = !meta[k] || !!meta[k].n; loc[k] = localState(k, meta); loc[k].was = loc[k].L; });
      ls.set(K_META, JSON.stringify(meta));
      let got = await api('ananGet', {}), M = null, R = null, ask = {};
      for (let tries = 0; tries < 4; tries++) {
        const cloud = JSON.parse(JSON.stringify((got.data && got.data.keys) || {})), was = (got.data && got.data.keys) || {};
        const L = {}; keys.forEach(k => { L[k] = Object.assign({}, loc[k].was); });
        dropEmpty(L, cloud);
        if (fresh[KITA] && hold !== KITA) sameKita(loc[KITA].raw || {}, L[KITA], loc[KITA].m, cloud[KITA]);
        keys.forEach(k => { loc[k].L = L[k]; });
        // מה השתנה גם כאן וגם בענן, ועוד לא נבחר
        ask = {}; conf = [];
        keys.forEach(k => Object.keys(L[k]).forEach(id => {
          const c = cloud[k] && cloud[k].items && cloud[k].items[id], g = groupOf(k, id);
          if (pick[g] || !clash(k, id, L[k][id], c, loc[k].m)) return;
          if (!ask[g]) { ask[g] = { g, k, id: k === YOM ? id.slice(0, -11) : id, all: [] }; conf.push(ask[g]); }
          ask[g].all.push({ k, id, l: L[k][id], c, lt: loc[k].m.t[id] || 1, ct: (cloud[k].t || {})[id] || 1 });
        }));
        M = Object.assign({}, cloud);   // מפתחות שהגרסה הזאת לא מכירה נשארים בענן כמו שהם
        R = {};
        keys.forEach(k => { R[k] = merge(k, L[k], loc[k].m, cloud[k], ask, pick); M[k] = R[k].store; });
        M[BCHIRA] = choice(loc, cloud[BCHIRA]);
        const changed = keys.some(k => !sameStore(M[k], was[k])) || !was[BCHIRA];
        if (!changed) break;
        const put = await api('ananPut', { v: got.v || 0, data: { keys: M } });
        if (!put.conflict) break;
        got = put;   // מכשיר אחר שמר באמצע: ממזגים שוב עם מה שהוא שמר
      }
      const lost = []; keys.forEach(k => lost.push(...R[k].lost));
      if (lost.length) ls.set(K_GIBUI, JSON.stringify({ at: Date.now(), items: lost }));
      const pulled = [];
      keys.forEach(k => {
        const st = STORES[k], { raw, was, L, m } = loc[k], S = R[k].store, held = R[k].held;
        // איך זה צריך להיראות במחשב: כמו בענן, חוץ ממה שמחכה לבחירה
        const F = Object.assign({}, S.items);
        Object.keys(held).forEach(id => { if (L[id]) F[id] = L[id]; else delete F[id]; });
        // b = מה ששווה עכשיו בשני הצדדים. מה שלא שווה נשאר עם ה-b הקודם
        const known = now => { const b = {}; Object.keys(now).forEach(id => { const h = hOf(now[id]); if (S.items[id] && hOf(S.items[id]) === h) b[id] = h; else if (m.b && m.b[id]) b[id] = m.b[id]; else if (!m.b) b[id] = h; }); return b; };
        const times = now => { const t = {}; Object.keys(now).forEach(id => { t[id] = held[id] || !S.t[id] ? m.t[id] || 1 : S.t[id]; }); return t; };
        const hs = now => { const h = {}; Object.keys(now).forEach(id => { h[id] = hOf(now[id]); }); return h; };
        // הכיתה או הרשימה הפתוחה לא קיימת, או שהיא רק הריקה שנפתחה לבד: עוברים לזו שהמורה עבד בה
        const bch = M[BCHIRA] || {}, newest = Object.keys(F).sort((a, b) => (S.t[b] || 0) - (S.t[a] || 0));
        let cur = '';
        if (k === KITA && !F[(raw || {}).cur]) cur = F[bch.kita] ? bch.kita : newest.find(id => !emptyKita(F[id])) || newest[0] || '';
        if (k === RESH) {
          const c = (raw || {}).current;
          if (!F[c] || (emptyList(F[c]) && (fresh[k] || c === 'הכיתה שלי'))) cur = F[bch.list] && !emptyList(F[bch.list]) ? bch.list : newest.find(id => !emptyList(F[id])) || '';
          if (cur === c) cur = '';
        }
        if (sameItems(F, was) && !(cur && raw && k !== hold)) { meta[k] = { h: hs(was), t: times(was), dead: S.dead, b: known(was) }; return; }
        if (k === hold) {   // לא נוגעים: בטעינה הבאה של התוכנה זה ייכנס
          meta[k] = { h: hs(was), t: Object.assign(times(was), m.t), dead: S.dead, b: known(was) };
          pulled.push(k); return;
        }
        if (!raw && !Object.keys(F).length) return;
        const out = st.fromMap(F, raw);
        if (cur) out[k === KITA ? 'cur' : 'current'] = cur;
        if (!ls.set(k, JSON.stringify(out))) return;
        meta[k] = { h: hs(F), t: times(F), dead: S.dead, b: known(F) };
        pulled.push(k);
      });
      ls.set(K_META, JSON.stringify(meta));
      ls.set(K_LAST, String(Date.now()));
      snap();
      onState('ok');
      if (conf.length) onState('conf', conf);
      return { pulled, conf };
    })();
    try { return await busy; }
    catch (e) { onState('bad', e.message); throw e; }
    finally { busy = null; }
  }
  // המורה בחר. אחרי הבחירה מה שהוחלף נשאר בגיבוי, ואפשר להחזיר אותו
  const resolve = pick => sync('', pick);
  const backup = () => parse(ls.get(K_GIBUI));
  async function undo() {
    const B = backup(); if (!B || !B.items || !B.items.length) return { pulled: [] };
    const keys = [...new Set(B.items.map(x => x.k))].filter(k => STORES[k]);
    keys.forEach(k => {
      const raw = parse(ls.get(k)), m = Object.assign({}, STORES[k].toMap(raw));
      B.items.forEach(x => { if (x.k === k) m[x.id] = x.v; });
      ls.set(k, JSON.stringify(STORES[k].fromMap(m, raw)));
    });
    ls.del(K_GIBUI);
    const r = await sync('');
    return { pulled: [...new Set(keys.concat(r.pulled || []))], conf: r.conf };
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
      return { fresh: !!j.fresh, pulled: r.pulled || [], conf: r.conf || [] };
    } catch (e) { if (prev) ls.set(K_KOD, prev); else ls.del(K_KOD); throw e; }
  }
  function disconnect() { ls.del(K_KOD); ls.del(K_META); ls.del(K_LAST); conf = []; onState('off'); }
  const last = () => +ls.get(K_LAST) || 0;

  window.Anan = { init, touch, sync: () => sync(openKey), connect, disconnect, kod, last, STORES, pullNow: () => sync(''), conflicts: () => conf, resolve, backup, undo };
})();
