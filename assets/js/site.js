// כלים משותפים לאתר: העתקת קישור ושיתוף בווטסאפ
function siteToast(t){
  let el=document.getElementById('site-toast');
  if(!el){el=document.createElement('div');el.id='site-toast';document.body.appendChild(el);}
  el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('on'),2600);
}
function copyLink(url){
  const done=()=>siteToast('הקישור הועתק');
  if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(url).then(done,()=>prompt('העתיקו את הקישור:',url));}
  else prompt('העתיקו את הקישור:',url);
}
function shareWhatsApp(text,url){
  window.open('https://wa.me/?text='+encodeURIComponent(text+'\n'+url),'_blank','noopener');
}

// פס "מה חדש" בדף הבית: אם הוא ארוך מהמסך, הוא זז לאט כל הזמן כמו פס חדשות
(function(){
  const ul=document.querySelector('.news ul');
  if(!ul||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches))return;
  function go(){
    const win=ul.parentElement;
    if(ul.classList.contains('roll')||ul.scrollWidth<=win.clientWidth+4)return;
    // עותק שני של הרשימה, כדי שהפס ימשיך בלי הפסקה
    [...ul.children].forEach(li=>{const c=li.cloneNode(true);c.setAttribute('aria-hidden','true');c.querySelectorAll('a').forEach(a=>a.tabIndex=-1);ul.appendChild(c);});
    ul.classList.add('roll');win.classList.add('rolling');
    ul.style.animationDuration=Math.max(20,Math.round(ul.offsetWidth/2/40))+'s';
  }
  if(document.readyState==='complete')go();else window.addEventListener('load',go);
})();
