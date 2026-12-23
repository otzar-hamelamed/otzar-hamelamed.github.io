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
