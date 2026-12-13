// כניסת מורה, לשונית "📢 הודעות ויעד": הודעה מהרב לתלמידים, ויעד כיתתי עם פס התקדמות ופרס.
// הכל נשמר בגיליון (בדפים "הודעות" ו"יעדים", שנוצרים לבד בפעם הראשונה).
(function () {
  const E = window.Ezor;
  if (!E) return;
  const { esc, api, confirmBox } = E;
  const toast = t => (window.siteToast ? window.siteToast(t) : alert(t));
  const errP = m => `<p class="ez-err" role="alert">${esc(m)}</p>`;
  const busy = (b, t) => { b.disabled = true; b.dataset.t = b.textContent; b.textContent = t || 'רגע...'; };
  const free = b => { b.disabled = false; if (b.dataset.t) b.textContent = b.dataset.t; };

  window.EzKita = function (el, pw, kitot, D) {
    let M = null, G = null, err = '', lemi = ['כולם'];
    const studs = D.students || [];
    const countFor = l => l === 'כולם' ? studs.length : studs.filter(s => s.kita === l).length;

    async function load() {
      el.innerHTML = '<div class="panel empty">טוען...</div>';
      err = '';
      try {
        const [m, g] = await Promise.all([api('hodaot', { pw }), api('yaadim', { pw })]);
        M = m.list; G = g.list;
      } catch (e) { err = e.message; }
      render();
    }

    function render() {
      if (err && !M) {
        el.innerHTML = `<div class="panel">${errP(err)}<button class="btn" id="kt-retry">לנסות שוב</button></div>`;
        el.querySelector('#kt-retry').onclick = load;
        return;
      }
      const chips = (name, sel) => `<div class="chips">${['כולם'].concat(kitot).map(k =>
        `<button type="button" data-${name}="${esc(k)}" class="${sel.includes(k) ? 'on' : ''}">${k === 'כולם' ? 'כל התלמידים' : 'כיתה ' + esc(k)}</button>`).join('')}</div>`;
      el.innerHTML = `
        <section class="panel ez-kita-p">
          <h2>📜 הודעה מהרב לתלמידים</h2>
          <p class="muted small">התלמידים רואים את ההודעה בראש אזור התלמיד, ושלוימי מודיע עליה עם צליל. מופיעות 5 ההודעות האחרונות.</p>
          <form id="kt-msg" class="ez-form" style="grid-template-columns:1fr">
            <label>ההודעה<textarea name="text" rows="3" class="ez-in" required placeholder="למשל: יישר כח לכל התלמידים על ההשתדלות השבוע!"></textarea></label>
            <div class="ez-lbl">למי?${chips('ml', lemi)}</div>
            <p class="ez-actions" style="margin:0"><button class="btn gold">📤 שליחה לתלמידים</button></p>
          </form>
          <div id="kt-mmsg"></div>
          ${M.length ? `<h3>הודעות שנשלחו</h3>${M.map(m => `
            <div class="ez-kmsg${m.active ? '' : ' off'}">
              <div class="ez-kmsg-text">${esc(m.text).replace(/\n/g, '<br>')}</div>
              <div class="small muted">${esc(E.date(m.date))} · ${m.lemi === 'כולם' ? 'כל התלמידים' : esc(m.lemi)}${m.active ? '' : ' · <b>מוסתרת</b>'}</div>
              <span class="ez-trow-btns"><button class="btn ghost sm" data-mact="${esc(m.id)}" data-on="${m.active ? '' : '1'}">${m.active ? '🙈 הסתרה' : '👁️ הצגה'}</button>
                <button class="btn ghost sm" data-mdel="${esc(m.id)}" aria-label="מחיקה" title="מחיקה">🗑️</button></span>
            </div>`).join('')}` : ''}
        </section>

        <section class="panel ez-kita-p">
          <h2>🎯 יעד כיתתי</h2>
          <p class="muted small">כל התלמידים בכיתה אוספים נקודות יחד. כשמגיעים ליעד, כולם מקבלים את הפרס. התלמידים רואים פס התקדמות באזור התלמיד, ושלוימי חוגג איתם כשמגיעים.</p>
          <form id="kt-goal" class="ez-form">
            <label>לאיזו כיתה?<select name="lemi" class="ez-in"><option value="כולם">כל התלמידים (${studs.length})</option>${kitot.map(k => `<option value="${esc(k)}">כיתה ${esc(k)} (${countFor(k)})</option>`).join('')}</select></label>
            <label>כמה נקודות צריך לאסוף יחד?<input name="need" type="number" min="1" step="10" class="ez-in" required placeholder="למשל: 2000"></label>
            <label class="st-wide">מה הפרס?<input name="prize" class="ez-in" required placeholder="למשל: מסיבת כיתה, טיול, הפתעה..."></label>
            <label class="ez-check st-wide"><input type="checkbox" name="fromZero"> לספור גם את הנקודות שהתלמידים כבר אספו עד היום (בלי זה, סופרים רק מהיום)</label>
            <p class="ez-actions st-wide" style="margin:0"><button class="btn gold">🎯 קביעת היעד</button></p>
            <p class="small muted st-wide" id="kt-hint"></p>
          </form>
          <div id="kt-gmsg"></div>
          ${G.length ? G.map(g => {
            const pct = Math.min(100, Math.round(100 * g.got / g.need)), done = g.got >= g.need;
            return `<div class="ez-goal${done ? ' done' : ''}${g.active ? '' : ' off'}">
              <div class="ez-goal-h"><span class="ez-goal-icon">${done ? '🎉' : '🎯'}</span>
                <div><b>${g.lemi === 'כולם' ? 'כל התלמידים' : 'כיתה ' + esc(g.lemi)}</b> · הפרס: <b>${esc(g.prize)}</b>${g.active ? '' : ' · <b>מוסתר</b>'}
                <div class="small">${g.got} מתוך ${g.need} נקודות (${pct}%)${done ? ' · הגיעו ליעד! 🎉' : ''} · ${g.n} תלמידים</div></div></div>
              <div class="ez-progress big"><span style="width:${pct}%"></span></div>
              <span class="ez-trow-btns"><button class="btn ghost sm" data-gact="${esc(g.id)}" data-on="${g.active ? '' : '1'}">${g.active ? '🙈 הסתרה מהתלמידים' : '👁️ הצגה לתלמידים'}</button>
                <button class="btn ghost sm" data-gdel="${esc(g.id)}" aria-label="מחיקה" title="מחיקה">🗑️</button></span>
            </div>`;
          }).join('') : ''}
        </section>`;

      // הודעה
      el.querySelectorAll('[data-ml]').forEach(b => b.onclick = () => {
        const k = b.dataset.ml, f = el.querySelector('#kt-msg'), text = f.text.value;
        if (k === 'כולם') lemi = ['כולם'];
        else { lemi = lemi.filter(x => x !== 'כולם'); lemi = lemi.includes(k) ? lemi.filter(x => x !== k) : lemi.concat(k); if (!lemi.length) lemi = ['כולם']; }
        render(); el.querySelector('#kt-msg').text.value = text;
      });
      const mf = el.querySelector('#kt-msg');
      mf.onsubmit = async e => {
        e.preventDefault();
        const b = mf.querySelector('button.gold'); busy(b, 'שולח...');
        try {
          M = (await api('hodaaSave', { pw, text: mf.text.value, lemi: lemi.join(', ') })).list;
          toast('ההודעה נשלחה לתלמידים'); render();
        } catch (er) { free(b); el.querySelector('#kt-mmsg').innerHTML = errP(er.message); }
      };
      el.querySelectorAll('[data-mact]').forEach(b => b.onclick = async () => {
        busy(b);
        try { M = (await api('hodaaSet', { pw, id: b.dataset.mact, active: !!b.dataset.on })).list; render(); }
        catch (er) { free(b); el.querySelector('#kt-mmsg').innerHTML = errP(er.message); }
      });
      el.querySelectorAll('[data-mdel]').forEach(b => b.onclick = async () => {
        if (!await confirmBox('למחוק את ההודעה?', 'כן, למחוק', 'ביטול')) return;
        busy(b);
        try { M = (await api('hodaaSet', { pw, id: b.dataset.mdel, remove: true })).list; render(); }
        catch (er) { free(b); el.querySelector('#kt-mmsg').innerHTML = errP(er.message); }
      });

      // יעד
      const gf = el.querySelector('#kt-goal');
      const hint = () => {
        const n = countFor(gf.lemi.value);
        el.querySelector('#kt-hint').textContent = n ? `רעיון: משימה רגילה נותנת לתלמיד בערך 50 עד 100 נקודות. ל-${n} תלמידים, יעד של ${n * 100} נקודות הוא בערך משימה או שתיים לכל אחד.` : '';
      };
      gf.lemi.onchange = hint; hint();
      gf.onsubmit = async e => {
        e.preventDefault();
        const b = gf.querySelector('button.gold'); busy(b, 'שומר...');
        try {
          G = (await api('yaadSave', { pw, lemi: gf.lemi.value, need: gf.need.value, prize: gf.prize.value, fromZero: gf.fromZero.checked })).list;
          E.confetti(40); toast('היעד נקבע! התלמידים יראו אותו בכניסה הבאה'); render();
        } catch (er) { free(b); el.querySelector('#kt-gmsg').innerHTML = errP(er.message); }
      };
      el.querySelectorAll('[data-gact]').forEach(b => b.onclick = async () => {
        busy(b);
        try { G = (await api('yaadSet', { pw, id: b.dataset.gact, active: !!b.dataset.on })).list; render(); }
        catch (er) { free(b); el.querySelector('#kt-gmsg').innerHTML = errP(er.message); }
      });
      el.querySelectorAll('[data-gdel]').forEach(b => b.onclick = async () => {
        if (!await confirmBox('למחוק את היעד?', 'כן, למחוק', 'ביטול')) return;
        busy(b);
        try { G = (await api('yaadSet', { pw, id: b.dataset.gdel, remove: true })).list; render(); }
        catch (er) { free(b); el.querySelector('#kt-gmsg').innerHTML = errP(er.message); }
      });
    }

    load();
  };
})();
