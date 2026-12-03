// שליחת קובץ למלמד: תלמיד מחובר (בלי קוד), או כל אחד אחר עם קוד שליחה שהמלמד נתן לו.
// הקובץ נשמר בתיקייה פרטית בדרייב של המלמד. שום דבר לא עולה לאתר לבד.
window.EzSend = function (box, me, back) {
  const E = window.Ezor;
  const { esc, api } = E;
  const ACCEPT = '.pdf,.ppt,.pptx,.pps,.ppsx,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.mp3,.m4a,.wav,.html,.htm,.txt';
  const MAX = 15 * 1024 * 1024;
  box.innerHTML = `
    <form class="panel ez-send" id="ez-send">
      <h2>📤 שליחת קובץ למלמד</h2>
      <p class="muted">משחק, מצגת, דף עבודה או כל חומר אחר. הקובץ מגיע רק למלמד. הוא בודק אותו, ואם מתאים מעלה לאתר.</p>
      ${me ? '' : `
        <label>הקוד לשליחה (מקבלים מהמלמד)<input name="code" required autocomplete="off" spellcheck="false"></label>
        <label>שם מלא<input name="sender" required autocomplete="name"></label>
        <label>טלפון<input name="phone" required inputmode="tel" autocomplete="tel"></label>`}
      <label>מה בקובץ? (לא חובה)<textarea name="note" rows="3" maxlength="500" placeholder="למשל: חידון על פרשת השבוע לכיתה ד'"></textarea></label>
      <label class="ez-pickfile">הקובץ<input type="file" name="file" required accept="${ACCEPT}"></label>
      <p class="small muted">מצגת, וורד, אקסל, PDF, תמונה, שמע או דף אינטרנט. עד 15MB.</p>
      <div id="ez-send-msg" role="status"></div>
      <p class="ez-actions">${back ? '<button type="button" class="btn ghost" id="ez-send-back">חזרה</button>' : ''}<button class="btn gold" type="submit">שליחה ←</button></p>
    </form>`;
  const f = box.querySelector('#ez-send'), msg = box.querySelector('#ez-send-msg');
  if (back) box.querySelector('#ez-send-back').onclick = back;
  const say = (t, ok) => { msg.innerHTML = `<p class="${ok ? 'ez-ok' : 'ez-err'}">${esc(t)}</p>`; };
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const file = f.file.files[0];
    if (!file) return say('בחרו קובץ');
    if (file.size > MAX) return say('הקובץ גדול מדי (עד 15MB)');
    if (!new RegExp('(' + ACCEPT.replace(/\./g, '\\.').replace(/,/g, '|') + ')$', 'i').test(file.name)) return say('סוג הקובץ הזה לא מתקבל');
    const btn = f.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = 'שולח...';
    try {
      const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(file); });
      const body = { fname: file.name, data, note: f.note.value };
      if (me) Object.assign(body, me);
      else Object.assign(body, { code: f.code.value, sender: f.sender.value, phone: f.phone.value });
      await api('sendFile', body);
      f.reset();
      say('הקובץ נשלח למלמד. תודה רבה!', true);
      if (E.confetti) E.confetti(40);
    } catch (err) { say(err.message); }
    btn.disabled = false; btn.textContent = 'שליחה ←';
  });
};
