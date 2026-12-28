// סינון כרטיסים לפי נושא, כיתה, סוג וחיפוש. המצב נשמר בכתובת כדי שאפשר לשתף קישור מסונן.
(function(){
  const f={nose:'',kita:'',sug:'',parasha:'',moed:''}, P=new URLSearchParams(location.search), q=document.getElementById('q');
  Object.keys(f).forEach(k=>{ if(P.get(k)) f[k]=P.get(k); });
  if(P.get('q')) q.value=P.get('q');
  const cards=[...document.querySelectorAll('.item')];
  function apply(){
    const s=q.value.trim(); let n=0;
    document.querySelectorAll('.chips').forEach(g=>g.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===f[g.dataset.f])));
    document.querySelectorAll('select.pick').forEach(x=>x.value=f[x.dataset.f]);
    cards.forEach(c=>{
      const k=c.dataset.kitot||'';
      const ok=(!f.nose||c.dataset.nose===f.nose)&&(!f.parasha||(c.dataset.parasha||'').includes('|'+f.parasha+'|'))&&(!f.moed||(c.dataset.moed||'').includes('|'+f.moed+'|'))&&(!f.sug||c.dataset.sug===f.sug)&&(!f.kita||k==='||'||k.includes('|'+f.kita+'|'))&&(!s||(c.dataset.text||c.textContent).includes(s)||(window.SAFA&&SAFA.en&&c.textContent.toLowerCase().includes(s.toLowerCase())));
      c.hidden=!ok; if(ok) n++;
    });
    document.getElementById('none').hidden=n>0;
    document.getElementById('count').innerHTML=n+' פריטים'+(f.parasha?' · פרשת '+f.parasha:'')+(f.moed?' · '+f.moed:'')+((f.parasha||f.moed)?' <a href="#" id="clr">(הצג הכל)</a>':'');
    const clr=document.getElementById('clr'); if(clr) clr.onclick=e=>{e.preventDefault();f.parasha='';f.moed='';apply();};
    const u=new URLSearchParams(); Object.keys(f).forEach(k=>f[k]&&u.set(k,f[k])); if(s) u.set('q',s);
    history.replaceState(null,'',u.toString()?'?'+u:location.pathname);
  }
  document.querySelectorAll('.chips').forEach(g=>g.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; f[g.dataset.f]=b.dataset.v; apply();}));
  document.querySelectorAll('select.pick').forEach(x=>x.addEventListener('change',()=>{f[x.dataset.f]=x.value;apply();}));
  q.addEventListener('input',apply);
  apply();
})();
