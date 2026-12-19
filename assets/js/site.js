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

// פס "מה חדש" בדף הבית: אם הוא ארוך מהמסך, הוא זז לאט כל הזמן כמו פס חדשות.
// הוא נעצר כשהעכבר עליו או כשנוגעים בו, ואפשר גם לגלול אותו ביד או בחצים. אחרי כמה שניות הוא ממשיך לבד.
(function(){
  const ul=document.querySelector('.news ul');
  if(!ul)return;
  const win=ul.parentElement, news=ul.closest('.news');
  const calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function go(){
    if(ul.classList.contains('roll')||win.scrollWidth<=win.clientWidth+4)return;
    // עותק שני של הרשימה, כדי שהפס ימשיך בלי הפסקה
    [...ul.children].forEach(li=>{const c=li.cloneNode(true);c.setAttribute('aria-hidden','true');c.querySelectorAll('a').forEach(a=>a.tabIndex=-1);ul.appendChild(c);});
    ul.classList.add('roll');win.classList.add('rolling');
    // חצים לגלילה ביד
    const mk=(cls,txt,lbl,d)=>{const b=document.createElement('button');b.type='button';b.className='news-arr '+cls;b.textContent=txt;b.setAttribute('aria-label',lbl);
      b.onclick=()=>{hold(5000);pos=wrap(pos+d);win.scrollTo({left:-pos,behavior:'smooth'});};return b;};
    news.append(mk('next','‹','הבא',260),mk('prev','›','הקודם',-260));
    const half=()=>ul.scrollWidth/2, wrap=x=>{const h=half();return((x%h)+h)%h;};
    let pos=0,last=0,until=0,hover=false;
    const hold=ms=>{until=performance.now()+ms;};
    news.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover=true;});
    news.addEventListener('pointerleave',()=>{hover=false;});
    ['pointerdown','wheel','touchstart','focusin'].forEach(ev=>win.addEventListener(ev,()=>hold(4000),{passive:true}));
    // גלילה ביד: ממשיכים מהמקום שאליו הגיעו
    win.addEventListener('scroll',()=>{const s=-win.scrollLeft;if(Math.abs(s-pos)<2)return;pos=wrap(s);if(Math.abs(s-pos)>1)win.scrollLeft=-pos;});
    function frame(t){
      const dt=last?Math.min(80,t-last):0;last=t;
      if(!calm&&!hover&&t>until&&!document.hidden){pos=wrap(pos+dt*0.04);win.scrollLeft=-pos;}
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  if(document.readyState==='complete')go();else window.addEventListener('load',go);
})();
