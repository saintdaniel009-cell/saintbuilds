/* The reel: a coverflow steered by an editing timeline. Drag the timeline to scrub through
   every video on the site; the playhead's position is what the big card shows. */
(function(){
const ROOT=new URL('../../',document.currentScript.src).href;
const V=window.VIDEOS.filter(v=>!v.off),N=V.length,F=16;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const url=p=>ROOT+p,loopOf=v=>url('videos/reel/'+v.id+'.mp4'),stripOf=v=>url('videos/reel/'+v.id+'.webp');
const tc=s=>{s=Math.max(0,Math.floor(s+.001));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
/* Show frame k of a 16-frame strip as a "cover" background in a w x h box. */
function frame(el,v,k,w,h){
  const ar=v.w/v.h,W=Math.max(w,h*ar),H=W/ar;
  el.style.backgroundSize=(W*F)+'px '+H+'px';
  el.style.backgroundPosition=(-(k*W)-(W-w)/2)+'px '+(-(H-h)*(ar<1?.3:.5))+'px';
}
const I={
 prev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
 next:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
 x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'};

/* ---------- Full-screen viewer, shared by every page ---------- */
const dlg=document.createElement('dialog');dlg.className='view';
dlg.innerHTML='<header><p></p><div class="ctl"><button class="rnd" data-s="-1" aria-label="Previous video">'+I.prev+'</button><button class="rnd" data-s="1" aria-label="Next video">'+I.next+'</button><button class="rnd" data-x aria-label="Close">'+I.x+'</button></div></header><div class="stage"><video controls playsinline controlsList="nodownload"></video></div>';
document.body.append(dlg);
const dv=dlg.querySelector('video'),dp=dlg.querySelector('header p');let di=0;const watchers=[];
function open(i,at){
  di=(i+N)%N;const v=V[di];dp.textContent=v.title;const s=document.createElement('span');s.textContent=v.kind;dp.append(s);
  dv.src=url(v.src);dv.setAttribute('aria-label',v.title);
  if(at>0)dv.addEventListener('loadedmetadata',()=>{dv.currentTime=at},{once:true});
  if(!dlg.open){dlg.showModal();document.documentElement.style.overflow='hidden'}
  watchers.forEach(f=>f(true));dv.play().catch(()=>{});
}
dlg.addEventListener('close',()=>{const t=dv.currentTime;dv.pause();dv.removeAttribute('src');dv.load();document.documentElement.style.overflow='';watchers.forEach(f=>f(false,di,t))});
dlg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;b.dataset.s?open(di+ +b.dataset.s):dlg.close()});
dv.addEventListener('ended',()=>open(di+1));
window.openVideo=(id,at)=>{const i=V.findIndex(v=>v.id===id);if(i>=0)open(i,at||0)};
document.addEventListener('click',e=>{const b=e.target.closest('[data-video]');if(b){e.preventDefault();openVideo(b.dataset.video)}});

/* ---------- The reel ---------- */
document.querySelectorAll('.reel').forEach(function(root){
  const groups=[...new Set(V.map(v=>v.group))];
  root.innerHTML='<div class="flow"></div><div class="wrap"><div class="now"><div><h3></h3><p><em style="font-style:normal"></em><span></span></p></div><div class="ctl"><button class="rnd" aria-label="Previous video">'+I.prev+'</button><button class="rnd" aria-label="Next video">'+I.next+'</button><button class="go">Play</button></div></div></div><div class="tl"><div class="strip" tabindex="0" role="slider" aria-label="Timeline of every video" aria-valuemin="0"><div class="clips"></div></div></div><div class="groups"></div>';
  const $=s=>root.querySelector(s),flow=$('.flow'),strip=$('.strip'),clips=$('.clips'),h3=$('h3'),kind=$('.now em'),time=$('.now span'),go=$('.go');
  const [bp,bn]=root.querySelectorAll('.rnd'),gbox=$('.groups');
  const vid=document.createElement('video');vid.muted=true;vid.loop=true;vid.playsInline=true;vid.setAttribute('playsinline','');vid.preload='auto';vid.setAttribute('aria-hidden','true');

  let PPS=6,start=[],width=[],vw=0,H=0,cur=0,want=0,sel=-1,local=0,mode='rest',seen=false,busy=false,idle=0,jumping=0,raf=0,loaded=false;
  const slabs=V.map((v,i)=>{const b=document.createElement('button');b.className='slab';b.setAttribute('aria-label',v.title);b.innerHTML='<span class="st"></span><span class="shade"></span>';flow.append(b);
    b.addEventListener('click',e=>{if(moved)return e.preventDefault();i===sel?open(i,mode==='scrub'?local:0):jump(i)});return{b,st:b.firstChild,sh:b.lastChild,k:v.still}});
  const segs=V.map(v=>{const d=document.createElement('div');d.className='clip';clips.append(d);return d});
  const gbs=groups.map(g=>{const b=document.createElement('button');b.textContent=g;b.addEventListener('click',()=>jump(V.findIndex(v=>v.group===g)));gbox.append(b);return b});

  function art(){if(loaded)return;loaded=true;V.forEach((v,i)=>{slabs[i].st.style.backgroundImage='url("'+stripOf(v)+'")';segs[i].querySelectorAll('i').forEach(t=>t.style.backgroundImage='url("'+stripOf(v)+'")')})}
  function layout(){
    vw=root.clientWidth;H=flow.clientHeight-24;PPS=vw<700?4.5:6;let x=0;const sh=segs[0].clientHeight;
    V.forEach((v,i)=>{const w=Math.round(Math.max(v.dur*PPS,sh*1.4)),n=Math.max(1,Math.round(w/(sh*Math.max(v.w/v.h,.62))));start[i]=x;width[i]=w;x+=w;
      segs[i].style.width=w+'px';if(segs[i].childElementCount!==n){segs[i].innerHTML='<i></i>'.repeat(n)}
      [...segs[i].children].forEach((t,j)=>{if(loaded)t.style.backgroundImage='url("'+stripOf(v)+'")';frame(t,v,Math.floor((j+.5)*F/n),w/n,sh)})});
    clips.style.padding='0 '+vw/2+'px';
    if(sel>=0)put(start[sel]+(mode==='scrub'?local/V[sel].dur*width[sel]:0));draw();
  }
  function put(x){strip.scrollLeft=x}
  const at=x=>{let i=N-1;while(i>0&&x<start[i]-.5)i--;return i};

  function pick(i){
    if(i===sel)return;if(sel>=0){segs[sel].classList.remove('on')}
    sel=i;const v=V[i];segs[i].classList.add('on');h3.textContent=v.title;kind.textContent=v.kind;root.style.setProperty('--glow',v.glow);
    gbs.forEach((b,k)=>{b.classList.toggle('on',groups[k]===v.group);b.setAttribute('aria-pressed',groups[k]===v.group)});
    strip.setAttribute('aria-valuemax',Math.round(v.dur));stopVid();
  }
  function label(){const v=V[sel];time.textContent=mode==='scrub'&&local>=1?tc(local)+' / '+tc(v.dur+.5):tc(v.dur);
    go.textContent=mode==='scrub'&&local>=1?'Play from '+tc(local):'Play';
    strip.setAttribute('aria-valuenow',Math.round(local));strip.setAttribute('aria-valuetext',v.title+', '+tc(local))}

  function stopVid(){vid.classList.remove('on');vid.pause()}
  function playVid(){
    if(busy||!seen||reduce||sel<0||document.hidden)return;const v=V[sel],full=mode==='scrub'&&local>=1,src=full?url(v.src):loopOf(v);
    slabs[sel].b.insertBefore(vid,slabs[sel].sh);vid.dataset.id=v.id;vid.loop=!full;
    if(vid.src!==src)vid.src=src;const t=full?local:0,id=v.id;
    const ready=()=>{if(vid.dataset.id===id&&V[sel].id===id&&!busy)vid.classList.add('on')};
    if(full){const seek=()=>{vid.currentTime=t;vid.addEventListener('seeked',ready,{once:true})};vid.readyState?seek():vid.addEventListener('loadedmetadata',seek,{once:true})}
    else vid.addEventListener('playing',ready,{once:true});
    vid.play().catch(()=>{});
  }
  function settle(){clearTimeout(idle);idle=setTimeout(playVid,reduce?0:420)}

  /* Go to a clip: the strip glides there and the coverflow takes the short way round. */
  function jump(i,t){
    i=(i+N)%N;art();mode=t?'scrub':'rest';local=t||0;const from=strip.scrollLeft,to=start[i]+(t?t/V[i].dur*width[i]:0),t0=performance.now(),me=++jumping,D=reduce?1:650;
    pick(i);slabs[i].k=t?Math.floor(clamp(t/V[i].dur,0,.999)*F):V[i].still;label();aim(i);
    (function step(n){if(me!==jumping)return;const p=clamp((n-t0)/D,0,1),e=1-Math.pow(1-p,4);put(from+(to-from)*e);p<1?requestAnimationFrame(step):(jumping=0,settle())})(t0);
  }
  function aim(i){let d=((i-want)%N+N)%N;if(d>N/2)d-=N;want+=d;kick()}

  strip.addEventListener('scroll',()=>{
    if(jumping||following)return;art();stopVid();const x=strip.scrollLeft,i=at(x);mode='scrub';local=clamp((x-start[i])/width[i],0,.999)*V[i].dur;
    if(i!==sel){pick(i);aim(i)}slabs[i].k=Math.floor(local/V[i].dur*F);label();kick();settle();
  },{passive:true});
  /* While the real film plays in the card, the strip rolls under the playhead. */
  let following=false,fT=0;
  vid.addEventListener('timeupdate',()=>{if(mode!=='scrub'||jumping||grab||vid.loop||!vid.classList.contains('on'))return;local=vid.currentTime;following=true;put(start[sel]+local/V[sel].dur*width[sel]);label();clearTimeout(fT);fT=setTimeout(()=>following=false,90)});
  vid.addEventListener('ended',()=>jump(sel+1));

  /* Mouse drag on the strip (touch and trackpads scroll it natively). */
  let grab=null;
  const halt=()=>{jumping=0;following=false;clearTimeout(fT)};
  strip.addEventListener('pointerdown',e=>{halt();stopVid();if(e.pointerType!=='mouse'||e.button)return;grab={x:e.clientX,s:strip.scrollLeft,m:0,v:0,t:e.timeStamp};strip.setPointerCapture(e.pointerId);strip.classList.add('drag')});
  strip.addEventListener('pointermove',e=>{if(!grab)return;const n=grab.s-(e.clientX-grab.x);grab.v=(n-strip.scrollLeft)/Math.max(1,e.timeStamp-grab.t);grab.t=e.timeStamp;grab.m=Math.max(grab.m,Math.abs(e.clientX-grab.x));put(n)});
  const drop=e=>{if(!grab)return;const g=grab;grab=null;strip.classList.remove('drag');
    if(g.m<4){const x=strip.scrollLeft+e.clientX-strip.getBoundingClientRect().left-vw/2,i=at(clamp(x,0,1e9));jump(i,i===sel?clamp((x-start[i])/width[i],0,.98)*V[i].dur:0);return}
    let v=e.timeStamp-g.t<60?g.v*16:0;(function glide(){if(grab||jumping||Math.abs(v)<.4)return;put(strip.scrollLeft+v);v*=.93;requestAnimationFrame(glide)})()};
  strip.addEventListener('pointerup',drop);strip.addEventListener('pointercancel',drop);
  strip.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){halt()}},{passive:true});
  root.addEventListener('keydown',e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();if(e.target===strip){const t=(mode==='scrub'?local:0)+d*3;t<0?jump(sel-1):t>V[sel].dur?jump(sel+1):jump(sel,Math.max(.01,t))}else jump(sel+d)}else if(e.key==='Enter'&&e.target===strip)go.click()});
  bp.addEventListener('click',()=>jump(sel-1));bn.addEventListener('click',()=>jump(sel+1));
  go.addEventListener('click',()=>open(sel,mode==='scrub'&&local>=1?local:0));

  /* Drag or flick the coverflow. */
  let pull=null,moved=false;
  flow.addEventListener('pointerdown',e=>{if(e.button)return;pull={x:e.clientX,w:want,t:e.timeStamp,id:e.pointerId};moved=false});
  addEventListener('pointermove',e=>{if(!pull)return;const dx=e.clientX-pull.x;if(!moved&&Math.abs(dx)>6){moved=true;art();flow.classList.add('drag');stopVid();try{flow.setPointerCapture(pull.id)}catch(_){}}if(moved){want=pull.w-dx/(vw<700?150:260);kick()}});
  const let_=e=>{if(!pull)return;const p=pull;pull=null;flow.classList.remove('drag');if(!moved)return;const dx=e.clientX-p.x,fast=Math.abs(dx)/Math.max(1,e.timeStamp-p.t)>.5;let n=Math.round(want);if(n===p.w&&fast)n-=Math.sign(dx);want=n;const i=((n%N)+N)%N;const w=want;jump(i);want=w;kick();setTimeout(()=>moved=false,0)};
  addEventListener('pointerup',let_);addEventListener('pointercancel',let_);

  function draw(){
    const maxW=Math.min(vw*.84,1080),slabH=H*.8,slabW=Math.min(slabH*.62,vw*.3);
    const box=v=>{const ar=vw<700?Math.min(v.w/v.h,1.3):v.w/v.h;let h=H,w=h*ar;if(w>maxW){w=maxW;h=w/ar}return[w,h]};
    /* width of whatever sits in the middle, blended while moving */
    const a=Math.floor(cur),f=cur-a,ia=((a%N)+N)%N,ib=(ia+1)%N,mid=(box(V[ia])[0]*(1-f)+box(V[ib])[0]*f)/2;
    V.forEach((v,i)=>{
      let d=((i-cur)%N+N)%N;if(d>N/2)d-=N;const s=slabs[i],ad=Math.abs(d),g=Math.sign(d);
      if(ad>4.4){s.b.style.visibility='hidden';s.b.tabIndex=-1;return}
      const c=clamp(1-ad,0,1),e=c*c*(3-2*c),[bw,bh]=box(v),w=slabW+(bw-slabW)*e,h=slabH+(bh-slabH)*e;
      const x=g*(Math.min(ad,1)*(mid+slabW*.42)+Math.max(0,ad-1)*slabW*.72),z=-Math.max(0,ad-1)*150-Math.min(ad,1)*40;
      s.b.style.visibility='visible';s.b.tabIndex=ad<2.5?0:-1;s.b.style.zIndex=100-Math.round(ad*10);s.b.style.width=w+'px';s.b.style.height=h+'px';
      s.b.style.transform='translate(-50%,-50%) translate3d('+x+'px,0,'+z+'px) rotateY('+(-g*Math.min(ad,1)*30)+'deg)';
      s.sh.style.opacity=clamp((ad-.2)*.2,0,.72);s.b.style.opacity=clamp(4.4-ad,0,1);
      frame(s.st,v,i===sel?s.k:v.still,w,h);
    });
  }
  function kick(){if(!raf)raf=requestAnimationFrame(tick)}
  let last=0;
  function tick(n){const dt=Math.min(40,n-last||16);last=n;const k=reduce?1:1-Math.exp(-dt/95);cur+=(want-cur)*k;if(Math.abs(want-cur)<.0008){cur=want;raf=0;last=0}else raf=requestAnimationFrame(tick);draw()}

  watchers.push((on,i,t)=>{busy=on;if(on)stopVid();else{i===sel&&t<1?settle():jump(i,t>1&&t<V[i].dur-1?t:0)}});
  new IntersectionObserver(es=>{seen=es[0].isIntersecting;if(seen){art();settle()}else stopVid()},{threshold:.25}).observe(flow);
  new IntersectionObserver((es,o)=>{if(es[0].isIntersecting){art();o.disconnect()}},{rootMargin:'800px'}).observe(root);
  document.addEventListener('visibilitychange',()=>document.hidden?stopVid():settle());
  const first=Math.max(0,V.findIndex(v=>v.id==='relic'));cur=want=first;pick(first);
  let init=false;new ResizeObserver(()=>{if(root.clientWidth!==vw||!init||flow.clientHeight-24!==H){layout();if(!init){init=true;jumping=1;put(start[first]);label();requestAnimationFrame(()=>requestAnimationFrame(()=>jumping=0))}}}).observe(root);
});

/* Loops elsewhere on the page play only while on screen (cards) or hovered (grid). */
if(!reduce){
  const io=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(e.isIntersecting){if(!v.src)v.src=v.dataset.loop;v.play().catch(()=>{})}else v.pause()}),{threshold:.2});
  document.querySelectorAll('.card video[data-loop]').forEach(v=>io.observe(v));
}
const grid=document.querySelectorAll('[data-set]');
function cell(v){const b=document.createElement('button'),ar=Math.max(v.w/v.h,.5625);b.className='cell';b.dataset.video=v.id;b.dataset.ar=ar;b.style.flex=ar+' '+ar+' 0';
  b.innerHTML='<span class="pic"><img loading="lazy" alt=""></span><b></b><em></em>';b.firstChild.style.aspectRatio=ar;b.querySelector('img').src=url('videos/reel/'+v.id+'.jpg');b.querySelector('b').textContent=v.title;b.querySelector('em').textContent=v.kind+', '+tc(v.dur+.5);
  const p=b.firstChild;let x;const play=()=>{if(reduce)return;if(!x){x=document.createElement('video');x.muted=x.loop=x.playsInline=true;x.src=loopOf(v);x.addEventListener('playing',()=>x.classList.add('on'));p.append(x)}x.play().catch(()=>{})},stop=()=>{if(x){x.pause();x.classList.remove('on')}};
  b.addEventListener('pointerenter',e=>e.pointerType==='mouse'&&play());b.addEventListener('pointerleave',stop);b.addEventListener('focus',()=>b.matches(':focus-visible')&&play());b.addEventListener('blur',stop);return b}
/* Rows of mixed shapes, all the same height: wide films first, then upright ones. */
const lead=V.findIndex(v=>v.id==='relic'),small=matchMedia('(max-width:700px)');
const sets=[...grid].map(el=>({el,cells:V.map((v,i)=>[v,(i-lead+N)%N]).filter(a=>a[0].group===el.dataset.set).sort((a,b)=>(a[0].w<a[0].h)-(b[0].w<b[0].h)||a[1]-b[1]).map(a=>cell(a[0]))}));
function rows(){sets.forEach(({el,cells})=>{el.textContent='';const min=small.matches?1:3,cap=small.matches?1.1:1.55;let r=null,sum=9;
  cells.forEach(c=>{const a=+c.dataset.ar;if(sum>=min||(r&&small.matches&&a>1)){r=document.createElement('div');el.append(r);sum=0}r.append(c);sum+=a;r.style.maxWidth=sum<cap?sum/cap*100+'%':''})})}
if(sets.length){rows();small.addEventListener('change',rows)}
const id=location.hash.slice(1);if(sets.length&&V.some(v=>v.id===id))requestAnimationFrame(()=>openVideo(id));
})();
