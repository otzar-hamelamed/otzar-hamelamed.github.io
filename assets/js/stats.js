---
layout: null
---
// סטטיסטיקה פרטית (GoatCounter): נטען רק אם הוגדר קוד בהגדרות האתר. לא נשמר מידע אישי ולא נעשה שימוש בעוגיות.
(function(){
  var code = {{ site.data.hagdarot.goatcounter | default: "" | strip | jsonify }};
  if (!code || /localhost|127\.0\.0\.1/.test(location.hostname)) return;
  var s = document.createElement('script');
  s.async = true; s.src = 'https://gc.zgo.at/count.js';
  s.setAttribute('data-goatcounter', 'https://' + code + '.goatcounter.com/count');
  document.head.appendChild(s);
})();
