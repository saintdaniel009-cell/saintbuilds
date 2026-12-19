// Sound: built-in effects, the mix used by both preview and export, and speech finding.
const SR=48000;
const SFX={};
(()=>{
  const noise=(c,d)=>{const b=c.createBuffer(1,d*SR,SR),x=b.getChannelData(0);let s=7;for(let i=0;i<x.length;i++){s=(s*16807)%2147483647;x[i]=s/1073741823.5-1;}const n=c.createBufferSource();n.buffer=b;return n;};
  const env=(c,pts)=>{const g=c.createGain();g.gain.setValueAtTime(Math.max(pts[0][1],1e-4),pts[0][0]);for(const [t,v] of pts.slice(1))g.gain.exponentialRampToValueAtTime(Math.max(v,1e-4),t);return g;};
  const filt=(c,type,q,pts)=>{const f=c.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(pts[0][1],pts[0][0]);for(const [t,v] of pts.slice(1))f.frequency.exponentialRampToValueAtTime(v,t);return f;};
  const osc=(c,type,pts,t0,t1)=>{const o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(pts[0][1],pts[0][0]);for(const [t,v] of pts.slice(1))o.frequency.exponentialRampToValueAtTime(v,t);o.start(t0||0);o.stop(t1);return o;};
  const pan=(c,a,b,t)=>{const p=c.createStereoPanner();p.pan.setValueAtTime(a,0);p.pan.linearRampToValueAtTime(b,t);return p;};
  const go=(c,...n)=>{n.reduce((a,b)=>(a.connect(b),b)).connect(c.destination);};
  const whoosh=(d,lo,hi)=>c=>{const n=noise(c,d);n.start();go(c,n,filt(c,'bandpass',1.1,[[0,lo],[d*.5,hi],[d,lo*1.4]]),env(c,[[0,.001],[d*.48,1.5],[d,.001]]),pan(c,-.7,.7,d));
    const m=noise(c,d);m.start();go(c,m,filt(c,'lowpass',.7,[[0,180],[d*.5,700],[d,160]]),env(c,[[0,.001],[d*.5,.9],[d,.001]]));};
  const tick=(c,t,f,v)=>{const n=noise(c,.03);n.start(t);go(c,n,filt(c,'bandpass',3,[[0,f]]),env(c,[[0,v],[t,v],[t+.028,.001]]));};
  const bell=(c,t,f,v,d)=>[[1,1],[2.76,.45],[5.4,.2],[8.9,.08]].forEach(([r,a])=>go(c,osc(c,'sine',[[0,f*r]],t,t+d),env(c,[[0,v*a],[t,v*a],[t+d/Math.sqrt(r),.001]])));
  const D={
    Whoosh:[.55,whoosh(.55,350,2600)], Swipe:[.28,whoosh(.28,900,5200)],
    Pop:[.16,c=>{go(c,osc(c,'sine',[[0,260],[.05,920],[.12,700]],0,.15),env(c,[[0,.001],[.006,.8],[.13,.001]]));tick(c,0,3000,.25);}],
    Bubble:[.3,c=>{go(c,osc(c,'sine',[[0,300],[.1,1100]],0,.12),env(c,[[0,.001],[.01,.6],[.11,.001]]));go(c,osc(c,'sine',[[.13,480],[.25,1500]],.13,.28),env(c,[[0,.0001],[.13,.0001],[.14,.5],[.27,.001]]));}],
    Click:[.08,c=>{tick(c,0,2600,1.6);tick(c,.035,4200,.8);}],
    Thud:[.5,c=>{go(c,osc(c,'sine',[[0,150],[.16,46]],0,.48),env(c,[[0,1],[.45,.001]]));tick(c,0,900,.8);}],
    Impact:[1.8,c=>{go(c,osc(c,'sine',[[0,110],[.4,32]],0,1.7),env(c,[[0,1],[1.6,.001]]));const n=noise(c,1.6);n.start();go(c,n,filt(c,'lowpass',.6,[[0,3800],[.7,160]]),env(c,[[0,.9],[1.4,.001]]));}],
    Riser:[2,c=>{const n=noise(c,2);n.start();go(c,n,filt(c,'bandpass',2.2,[[0,240],[1.95,6800]]),env(c,[[0,.002],[1.9,1.1],[1.98,.001]]));go(c,osc(c,'sawtooth',[[0,90],[1.95,760]],0,1.98),filt(c,'lowpass',1,[[0,300],[1.9,3000]]),env(c,[[0,.001],[1.9,.16],[1.97,.001]]));}],
    Ding:[1.5,c=>bell(c,0,1318,.45,1.45)], Success:[1.5,c=>{bell(c,0,880,.35,.7);bell(c,.11,1109,.35,.8);bell(c,.22,1319,.4,1.2);}],
    Shutter:[.22,c=>{tick(c,0,5200,1.4);tick(c,.02,1800,1);tick(c,.1,3600,1.2);tick(c,.12,1500,.8);}],
    Glitch:[.4,c=>{for(let i=0;i<9;i++){const t=i*.042;go(c,osc(c,'square',[[0,[180,1400,320,2600,90,900,2000,240,1200][i]]],t,t+.03),env(c,[[0,.0001],[t,.22],[t+.028,.2],[t+.03,.0001]]),pan(c,i%2?.6:-.6,i%2?.6:-.6,.1));if(i%3===0)tick(c,t,3000,.7);}}],
    Typing:[1.1,c=>{[0,.12,.21,.36,.45,.6,.69,.83,.95].forEach((t,i)=>{tick(c,t,2000+i%3*700,1);tick(c,t+.012,900,.5);});}],
    Cash:[1.1,c=>{tick(c,0,2500,1);tick(c,.07,1500,1);bell(c,.14,1975,.4,.9);bell(c,.17,2637,.3,.9);}],
    Error:[.5,c=>{for(const t of [0,.2])go(c,osc(c,'sawtooth',[[0,150]],t,t+.16),filt(c,'lowpass',1,[[0,900]]),env(c,[[0,.0001],[t,.5],[t+.13,.4],[t+.16,.0001]]));}],
    Heartbeat:[1.1,c=>{for(const [t,v] of [[0,1],[.26,.7]])go(c,osc(c,'sine',[[0,88],[t+.16,42]],t,t+.24),env(c,[[0,.0001],[t,v],[t+.23,.001]]));}]
  };
  for(const n in D) SFX[n]={dur:D[n][0],make:D[n][1],buf:null};
})();
async function sfxBuffer(name){const s=SFX[name]; if(!s) return null; if(!s.buf){const c=new OfflineAudioContext(2,Math.ceil(s.dur*SR),SR); s.make(c); s.buf=await c.startRendering();
  let p=0; for(let k=0;k<2;k++) for(const v of s.buf.getChannelData(k)) p=Math.max(p,Math.abs(v)); for(let k=0;k<2;k++){const d=s.buf.getChannelData(k); for(let i=0;i<d.length;i++) d[i]*=.85/(p||1);} } return s.buf;}

// Mixes items into dest. item: {buf,at,in,out,vol,fi,fo,voice,duck}
function mix(ac,dest,items,from,t0,{polish=false,talk=[]}={}){
  const lim=ac.createDynamicsCompressor(); lim.threshold.value=-2; lim.knee.value=0; lim.ratio.value=20; lim.attack.value=.002; lim.release.value=.1; lim.connect(dest);
  const voice=ac.createGain(); let end=voice; const nodes=[];
  if(polish){const f=(type,fr,g,q)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=fr;if(g)b.gain.value=g;if(q)b.Q.value=q;end.connect(b);end=b;};
    f('highpass',85); f('peaking',260,-2.5,1); f('peaking',3400,3,.8); f('highshelf',9000,1.5);
    const c=ac.createDynamicsCompressor(); c.threshold.value=-24; c.ratio.value=3.2; c.attack.value=.005; c.release.value=.16; end.connect(c); const g=ac.createGain(); g.gain.value=1.1; c.connect(g); end=g;}
  end.connect(lim);
  for(const it of items){ const len=it.out-it.in; if(!it.buf||it.vol<=0||it.at+len<=from+.005) continue;
    const skip=Math.max(0,from-it.at),when=t0+Math.max(0,it.at-from),end=t0+it.at+len-from,g=ac.createGain(),s=ac.createBufferSource(); s.buffer=it.buf;
    const fi=Math.max(.004,it.fi||0),fo=Math.max(.006,it.fo||0),v=it.vol;
    g.gain.setValueAtTime(skip<fi?v*skip/fi:v,when); if(skip<fi) g.gain.linearRampToValueAtTime(v,when+fi-skip);
    if(end-fo>when+Math.max(0,fi-skip)) g.gain.setValueAtTime(v,end-fo); g.gain.linearRampToValueAtTime(0,end);
    s.connect(g); let out=g;
    if(it.duck&&talk.length){const d=ac.createGain(),T=x=>Math.max(t0,t0+x-from); d.gain.setValueAtTime(talk.some(([a,b])=>from>=a&&from<b)?.26:1,t0);
      for(const [a,b] of talk){ if(b<=from) continue; if(a>from){d.gain.setValueAtTime(1,T(a-.18));d.gain.linearRampToValueAtTime(.26,T(a)+.001);} d.gain.setValueAtTime(.26,T(b)+.002); d.gain.linearRampToValueAtTime(1,T(b+.35)); } g.connect(d); out=d;}
    out.connect(it.voice?voice:lim); s.start(when,it.in+skip,Math.max(.001,len-skip)); nodes.push(s); }
  return ()=>{for(const n of nodes){try{n.stop();}catch{}} lim.disconnect();};
}

// Loudness every 20 ms, in dB.
function envelope(x,sr){const h=Math.round(sr*.02),n=Math.floor(x.length/h),e=new Float32Array(n); for(let i=0;i<n;i++){let s=0;for(let j=i*h;j<(i+1)*h;j++) s+=x[j]*x[j]; e[i]=10*Math.log10(s/h+1e-9);} return e;}
// Speech spans [[start,end]] in seconds, with gaps shorter than minGap closed.
function speech(env,minGap){
  if(!env.length) return []; const q=[...env].sort((a,b)=>a-b),at=p=>q[Math.floor((q.length-1)*p)],pk=at(.95),fl=Math.max(at(.06),-75);
  if(pk<-58) return []; if(pk-fl<9) return [[0,env.length*.02]];
  const th=Math.max(fl+(pk-fl)*.36,pk-36),r=[]; let a=-1;
  for(let i=0;i<=env.length;i++){const on=i<env.length&&env[i]>th; if(on&&a<0) a=i; if(!on&&a>=0){r.push([a*.02,i*.02]);a=-1;}}
  const m=[]; for(const s of r.filter(([a,b])=>b-a>=.05)){const l=m[m.length-1]; if(l&&s[0]-l[1]<minGap) l[1]=s[1]; else m.push(s);}
  return m.filter(([a,b])=>b-a>.14);
}
function mono(buf,a=0,b=buf.duration){const i=Math.floor(a*buf.sampleRate),n=Math.max(0,Math.min(buf.length,Math.ceil(b*buf.sampleRate))-i),o=new Float32Array(n),k=buf.numberOfChannels; for(let c=0;c<k;c++){const d=buf.getChannelData(c);for(let j=0;j<n;j++)o[j]+=d[i+j]/k;} return o;}

/* ---------- Words to punch captions ---------- */
const STOP=new Set('a an the and or but of to in on at for with is are was were be been am i you he she it we they me him her us them my your his its our their that this these those so if as by from do does did have has had will would can could should just then than there here what when who how why which not no up out about into over very really like get got go going im ive youre its thats dont'.split(' '));
const NEG=new Set("don't dont never not no nothing stop can't cannot won't isn't doesn't wrong but without nobody".split(' '));
const bare=w=>w.toLowerCase().replace(/[^a-z0-9'%$₦]/g,'');
const syl=w=>{const b=bare(w); if(/\d/.test(b)) return Math.max(2,b.length); return Math.max(1,(b.replace(/e$/,'').match(/[aeiouy]+/g)||[1]).length);};
// Spreads words over the voiced parts of [a,b] by syllable count.
function timeWords(text,a,b,spans){
  const ws=text.trim().split(/\s+/).filter(Boolean); if(!ws.length) return [];
  let sp=spans.map(([s,e])=>[Math.max(s,a),Math.min(e,b)]).filter(([s,e])=>e>s); if(!sp.length) sp=[[a,b]];
  const total=sp.reduce((s,[x,y])=>s+y-x,0),n=ws.reduce((s,w)=>s+syl(w)+.35,0),pos=f=>{let d=f*total; for(const [x,y] of sp){if(d<=y-x+1e-6) return x+d; d-=y-x;} return sp[sp.length-1][1];};
  let k=0; return ws.map(w=>{const t=pos(k/n+1e-6); k+=syl(w)+.35; return {w,t,e:pos(k/n)};});
}
function beats(words){
  const out=[]; let cur=[]; const flush=()=>{if(cur.length) out.push(cur); cur=[];};
  words.forEach((w,i)=>{cur.push(w); const n=words[i+1]; if(!n) return;
    const left=(()=>{let k=0;for(let j=i+1;j<words.length;j++){k++;if(/[.?!,;:]$/.test(words[j].w)) break;}return k;})();
    if(/[.?!]$/.test(w.w)||n.t-w.e>.3||(/[,;:]$/.test(w.w)&&cur.length>1)||cur.length>=5||n.e-cur[0].t>2.3||(cur.length===4&&left===2)) flush();}); flush(); return out;
}
function pick(beat,k){
  let hi=0,hs=-1; beat.forEach((w,i)=>{const b=bare(w.w); let s=STOP.has(b)?i*.5:20+Math.min(b.length,10)*2+i; if(NEG.has(b)) s=70; if(/\d/.test(b)) s=80; if(s>hs){hs=s;hi=i;}});
  let ac=-1; if(beat.length>=3&&k%2===0) beat.forEach((w,i)=>{const b=bare(w.w); if(i!==hi&&!STOP.has(b)&&b.length>3&&(ac<0||/(y|ful|ous|ive|est|er|al|ly|ing|less)$/.test(b))) ac=i;});
  return {hero:hi,accent:ac,style:k%4?'condensed':'serif'};
}
// Names the model can't know: "contract pay" becomes KontratPay when that is on the list.
const sound=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'').replace(/ph/g,'f').replace(/ck|c|q/g,'k').replace(/z/g,'s').replace(/y/g,'i').replace(/(.)\1+/g,'$1');
function edits(a,b){let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=q;}return p[b.length];}
function fixNames(words,list){
  const terms=(list||'').split(/[,\n]/).map(s=>s.trim()).filter(s=>sound(s).length>2).map(s=>({s,k:sound(s),n:s.split(/\s+/).length})); if(!terms.length) return words;
  const out=[]; for(let i=0;i<words.length;){let best=null; for(const t of terms) for(let n=1;n<=t.n+2&&i+n<=words.length;n++){const g=words.slice(i,i+n); if(g.slice(0,-1).some(w=>/[.?!,;:]$/.test(w.w))) break; if(n===1&&STOP.has(bare(g[0].w))) continue; const k=sound(g.map(w=>w.w.replace(/['’]s$/,'')).join('')),v=1-edits(k,t.k)/Math.max(k.length,t.k.length); if(k[0]===t.k[0]&&v>=(t.k.length<6?.75:.78)&&(!best||v>best.v)) best={v,n,t};}
    if(!best){out.push(words[i++]);continue;} const g=words.slice(i,i+best.n),z=g[g.length-1],tail=(z.w.match(/(['’]s)?[.,?!;:]*$/)||[''])[0],ps=best.t.s.split(/\s+/),a=g[0].t,d=(z.e-a)/ps.length; ps.forEach((p,j)=>out.push({w:p+(j===ps.length-1?tail:''),t:a+d*j,e:a+d*(j+1),name:true})); i+=best.n;}
  return out;}
// Marks names so captions keep their capitals, and groups words into sentences.
function tidy(words,list){const o=fixNames(words,list); o.forEach((w,i)=>{if(/[a-z][A-Z]/.test(w.w)||(i&&/^[A-Z]/.test(w.w)&&!/[.?!]$/.test(o[i-1].w))) w.name=true;}); return o;}
function sentences(words){const o=[]; let c=[]; words.forEach((w,i)=>{c.push(w); const n=words[i+1]; if(!n||/[.?!]$/.test(w.w)||n.t-w.e>.6){o.push({a:c[0].t,b:w.e,text:c.map(x=>x.w).join(' '),words:c});c=[];}}); return o;}
const uid=()=>Math.random().toString(36).slice(2,9);
function makeCap(beat,p,end,k,y){
  const s=beat[0].t,words=beat.map((w,i)=>{let x=w.w.replace(/^["'“(]+|["'”).,;:]+$/g,'')||w.w; const r=i===p.hero?'h':i===p.accent?(p.style==='condensed'?'c':'s'):'l',b=bare(x);
    x=r==='h'?(b==='this'||b==='here'?b:x.toUpperCase()):r==='c'?x.toUpperCase():w.name?x:/^i('|$)/i.test(x)?x[0].toUpperCase()+x.slice(1):x.toLowerCase(); return {w:x,r,t:+(w.t-s).toFixed(3)};});
  return {id:uid(),start:s,end:Math.max(s+.4,Math.min(end,beat[beat.length-1].e+.6,s+3.2)),words,al:['L','R','L'][Math.floor(k/2)%3],x:0,y,size:1};
}
function parseSRT(t){const T=s=>{const m=s.match(/(\d+):(\d+):(\d+)[,.](\d+)/);return m?+m[1]*3600+ +m[2]*60+ +m[3]+ +('0.'+m[4]):0;};
  return t.replace(/\r/g,'').split(/\n\n+/).map(b=>{const l=b.split('\n'),i=l.findIndex(x=>x.includes('-->')); if(i<0) return null; const [a,z]=l[i].split('-->'); return {a:T(a),b:T(z),text:l.slice(i+1).join(' ').replace(/<[^>]+>/g,'')};}).filter(c=>c&&c.b>c.a&&c.text.trim());}
