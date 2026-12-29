/* Project stack: each card eases back as the next one slides over it. */
(function(){
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,P=[...document.querySelectorAll('.proj')];let q=false;
function run(){q=false;const T=P.map(p=>p.getBoundingClientRect());const n=P.length;
  P.forEach((p,i)=>{let s=0;for(let j=i+1;j<n;j++){const h=T[j].height;s+=Math.max(0,Math.min(1,1-(T[j].top-T[i].top)/h))}
    s=Math.min(s,3);const c=p.firstElementChild;c.style.transform=s?`translateY(${-s*13}px) scale(${1-s*.028})`:'';c.lastElementChild.style.opacity=Math.min(.6,s*.2)})}
if(P.length&&!reduce){const f=()=>{if(!q){q=true;requestAnimationFrame(run)}};addEventListener('scroll',f,{passive:true});addEventListener('resize',f);run()}
document.addEventListener('contextmenu',e=>{if(e.target.closest('img,video,canvas,.slab,.clip'))e.preventDefault()});
document.addEventListener('dragstart',e=>{if(e.target.closest('img,video'))e.preventDefault()});
/* US visitors see the US number. */
try{const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';
if(/^(America\/(New_York|Detroit|Kentucky\/.+|Indiana\/.+|Chicago|Menominee|North_Dakota\/.+|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak)|Pacific\/Honolulu|US\/.+)$/.test(tz)){const n=['+1','678','585','6909'],a=document.getElementById('usPhone');if(a){a.href='tel:'+n.join('');a.textContent=n[0]+' ('+n[1]+') '+n[2]+'-'+n[3];a.hidden=false}}}catch(e){}
})();
