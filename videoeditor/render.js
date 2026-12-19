// Picture: colour grading (WebGL2) and punch captions (2D canvas).
const GRADE0 = {exp:0,con:0,hi:0,sh:0,temp:0,tint:0,sat:0,vib:0,split:0,fade:0,sharp:0,vig:0,grain:0,lut:'',mix:100};
const SLIDERS = [['exp','Exposure',-100],['con','Contrast',-100],['hi','Highlights',-100],['sh','Shadows',-100],
  ['temp','Warmth',-100],['tint','Tint',-100],['sat','Saturation',-100],['vib','Vibrance',-100],
  ['split','Teal and orange',0],['fade','Fade',0],['sharp','Sharpen',0],['vig','Vignette',0],['grain','Grain',0]];
const LOOKS = {
  Natural:{}, Clean:{con:10,sh:14,vib:16,sharp:20}, Warm:{temp:22,con:12,vib:14,fade:8},
  Cinema:{split:55,con:18,hi:-18,sat:-6,vig:28,grain:10}, Film:{fade:34,con:8,temp:10,sat:-12,grain:30,hi:-14},
  Cool:{temp:-24,con:14,sh:8,sat:-6}, Punchy:{con:30,vib:34,sharp:28,vig:14}, Mono:{sat:-100,con:26,grain:22,vig:18}
};

const VS = `#version 300 es
in vec2 p; out vec2 o; void main(){o=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
const FS = `#version 300 es
precision highp float; precision highp sampler3D;
in vec2 o; out vec4 f;
uniform sampler2D img; uniform sampler3D lut; uniform vec2 A,B,px,R;
uniform float exposure,con,hi,sh,temp,tint,sat,vib,split,fade,sharp,vig,grain,lutMix,lutN,seed;
float L(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float rnd(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233))+seed)*43758.5453);}
void main(){
  vec2 u=o*A+B;
  if(u.x<0.||u.y<0.||u.x>1.||u.y>1.){f=vec4(0.);return;}
  vec3 c=texture(img,u).rgb;
  if(sharp>0.){vec3 b=(texture(img,u+vec2(px.x,0.)).rgb+texture(img,u-vec2(px.x,0.)).rgb+texture(img,u+vec2(0.,px.y)).rgb+texture(img,u-vec2(0.,px.y)).rgb)*.25;c=clamp(c+(c-b)*sharp*1.6,0.,1.);}
  c=pow(c,vec3(2.2))*exp2(exposure*2.);
  c*=vec3(1.+.32*temp,1.-.16*tint,1.-.32*temp)*vec3(1.+.05*tint,1.,1.+.05*tint);
  c=pow(max(c,0.),vec3(1./2.2));
  c=mix(c,1.-exp(-(c-.85)/.15)*.15,step(.85,c));           // roll off instead of clipping
  float l=L(c);
  c+=c*sh*.75*(1.-smoothstep(0.,.55,l))*(1.-l*.5)+sh*.05*(1.-smoothstep(0.,.4,l));
  c+=hi*.28*smoothstep(.45,1.,l)*(hi>0.?(1.-l*.6):1.);
  float k=con>0.?1.+con*.9:1.+con*.65; c=(c-.46)*k+.46;
  c=clamp(c,0.,1.); l=L(c);
  float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));
  c=mix(vec3(l),c,max(0.,1.+sat+vib*.9*(1.-(mx-mn))*(1.-.45*smoothstep(0.,.25,c.r-c.b))));
  c+=split*.16*mix(vec3(-.7,.12,.5),vec3(.6,.1,-.6),smoothstep(.15,.75,l))*(1.-abs(l-.5));
  c=clamp(c,0.,1.);
  if(lutMix>0.){vec3 q=c*(lutN-1.)/lutN+.5/lutN;c=mix(c,texture(lut,q).rgb,lutMix);}
  c=mix(c,c*.82+vec3(.095,.09,.1),fade);
  vec2 v=(o-.5)*vec2(min(R.x/R.y,1.)*.35+.65,1.); c*=1.-vig*.85*smoothstep(.28,.82,length(v));
  c+=(rnd(floor(o*R/max(1.,R.y/960.)))-.5)*grain*.2*(1.-l*.5);
  f=vec4(clamp(c,0.,1.),1.);
}`;

class Grader {
  constructor(){
    this.cv=document.createElement('canvas');
    const g=this.gl=this.cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});
    this.luts=new Map();
    if(!g) return;
    const pr=this.pr=g.createProgram();
    for(const [t,s] of [[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);
      if(!g.getShaderParameter(h,g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(h)); g.attachShader(pr,h);}
    g.linkProgram(pr); g.useProgram(pr);
    g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer()); g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
    const a=g.getAttribLocation(pr,'p'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
    this.u={}; for(const n of ['img','lut','A','B','px','R','exposure','con','hi','sh','temp','tint','sat','vib','split','fade','sharp','vig','grain','lutMix','lutN','seed']) this.u[n]=g.getUniformLocation(pr,n);
    this.tex=g.createTexture(); g.bindTexture(g.TEXTURE_2D,this.tex);
    for(const [k,v] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D,k,v);
    this.none=this.make3D(2,new Float32Array([0,0,0,1,0,0,0,1,0,1,1,0,0,0,1,1,0,1,0,1,1,1,1,1]));
    g.uniform1i(this.u.img,0); g.uniform1i(this.u.lut,1);
  }
  make3D(n,rgb){
    const g=this.gl,d=new Float32Array(n*n*n*4); for(let i=0;i<n*n*n;i++){d[i*4]=rgb[i*3];d[i*4+1]=rgb[i*3+1];d[i*4+2]=rgb[i*3+2];d[i*4+3]=1;}
    const t=g.createTexture(); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_3D,t);
    for(const [k,v] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_R,g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_3D,k,v);
    g.texImage3D(g.TEXTURE_3D,0,g.RGBA16F,n,n,n,0,g.RGBA,g.FLOAT,d); g.activeTexture(g.TEXTURE0); return {t,n};
  }
  addLut(id,n,rgb){ if(this.gl) this.luts.set(id,this.make3D(n,rgb)); }
  // Grades src into a W×H picture. geo: {fit, zoom, x, y}
  draw(src,sw,sh,W,H,gr,geo,seed=0){
    const g=this.gl,u=this.u; W=Math.max(2,Math.round(W)); H=Math.max(2,Math.round(H));
    if(this.cv.width!==W||this.cv.height!==H){this.cv.width=W;this.cv.height=H;}
    const s=(geo.fit?Math.min(W/sw,H/sh):Math.max(W/sw,H/sh))*(geo.zoom||1),dw=sw*s,dh=sh*s;
    g.viewport(0,0,W,H); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D,this.tex);
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,src);
    g.uniform2f(u.A,W/dw,H/dh); g.uniform2f(u.B,-((W-dw)/2+(geo.x||0)*W)/dw,-((H-dh)/2+(geo.y||0)*H)/dh);
    g.uniform2f(u.px,Math.max(1/sw,1/dw),Math.max(1/sh,1/dh)); g.uniform2f(u.R,W,H); g.uniform1f(u.seed,seed%10);
    g.uniform1f(u.exposure,gr.exp/100);
    for(const k of ['con','hi','sh','temp','tint','sat','vib','split','fade','sharp','vig','grain']) g.uniform1f(u[k],(gr[k]||0)/100);
    const l=this.luts.get(gr.lut); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_3D,(l||this.none).t);
    g.uniform1f(u.lutMix,l?(gr.mix??100)/100:0); g.uniform1f(u.lutN,(l||this.none).n);
    g.drawArrays(g.TRIANGLES,0,3); return this.cv;
  }
}
function parseCube(txt){
  let n=0; const v=[];
  for(const ln of txt.split(/\r?\n/)){const s=ln.trim(); if(!s||s[0]==='#') continue;
    if(/^LUT_3D_SIZE/.test(s)) n=+s.split(/\s+/)[1]; else if(/^[-\d.]/.test(s)) for(const x of s.split(/\s+/)) v.push(+x);}
  if(!n||n>65||v.length<n*n*n*3||v.some(Number.isNaN)) throw Error('Not a 3D .cube LUT');
  return {n,rgb:new Float32Array(v.slice(0,n*n*n*3))};
}

/* ---------- Captions ---------- */
const FACES = {
  Punch:{b:['Inter',800],h:['Inter',900],s:['Instrument Serif',400,1],c:['Anton',400]},
  Rigo:{b:['Wix Madefor Display',700],h:['Wix Madefor Display',800],s:['Playfair Display',600,1],c:['Bebas Neue',400]},
  Poster:{b:['Archivo',700],h:['Archivo Black',400],s:['DM Serif Display',400,1],c:['League Gothic',400]}
};
const CAPSTYLES=['Glow','Plain','Shadow','Lite','Word by word'];
const faceOf=(set,r)=>(FACES[set]||FACES.Punch)[r==='l'?'b':r];
const fontOf=(set,r,px)=>{const [n,w,i]=faceOf(set,r);return `${i?'italic ':''}${w} ${px}px "${n}", sans-serif`;};
async function loadFaces(set){ await Promise.allSettled(['b','h','s','c'].map(r=>document.fonts.load(fontOf(set,r==='b'?'l':r,60),'ABCabc'))); clearSprites(); layouts.clear(); }
const sprites=new Map(), layouts=new Map(), probe=document.createElement('canvas').getContext('2d');
function measure(set,r,size,text){
  probe.font=fontOf(set,r,size); probe.letterSpacing=(r==='l'||r==='h'?-.025*size:0)+'px';
  const m=probe.measureText(text); return {w:m.width,a:m.actualBoundingBoxAscent,d:m.actualBoundingBoxDescent};
}
// Places a caption's words. Returns {words:[{text,r,x,y,size,w,t}], box:[x,y,w,h]} in pixels.
function layoutCap(c,S,W,H){
  const key=JSON.stringify([c.words,c.x,c.y,c.al,c.size,S,W,H]); let L=layouts.get(key); if(L) return L;
  const B=Math.min(W,H),u=B/1080*(S.size||1)*(c.size||1),set=S.face,clean=S.style==='Word by word',lite=S.style==='Lite',tiers=[];
  const push=(r,ws,size)=>{const sp=measure(set,r,size,' ').w; let x=0; const t={r,size,words:[],a:0,d:0};
    for(const w of ws){const m=measure(set,r,size,w.w); t.words.push({text:w.w,r,size,x,w:m.w,t:w.t}); x+=m.w+sp; t.a=Math.max(t.a,m.a); t.d=Math.max(t.d,m.d);} t.w=x-sp; tiers.push(t);};
  const wrap=(r,ws,size,max)=>{let line=[],w=0; const sp=measure(set,r,size,' ').w;
    for(const q of ws){const m=measure(set,r,size,q.w).w; if(line.length&&w+m>max){push(r,line,size);line=[];w=0;} line.push(q); w+=m+sp;} if(line.length) push(r,line,size);};
  if(clean) wrap('l',c.words,74*u,.84*B);
  else { let i=0; while(i<c.words.length){const r=c.words[i].r; let j=i+1; while(j<c.words.length&&c.words[j].r===r) j++; const ws=c.words.slice(i,j),txt=ws.map(w=>w.w).join(' '); i=j;
      const fit=(lo,hi,want)=>{const w=measure(set,r,100,txt).w/100; return Math.min(Math.max(lo*u,Math.min(hi*u,want*B*(S.size||1)*(c.size||1)/w)),.88*Math.min(W,B*1.2)/w);};
      if(r==='l') wrap('l',ws,(lite?62:94)*u,.72*B); else if(r==='h') push('h',ws,lite?fit(90,150,.46):fit(150,320,.74));
      else if(r==='s') push('s',ws,lite?fit(80,110,.4):fit(130,210,.6)); else push('c',ws,lite?fit(96,140,.4):fit(170,290,.5)); } }
  const gap=(clean?20:lite?16:22)*u,tw=Math.max(...tiers.map(t=>t.w)),th=tiers.reduce((s,t)=>s+(clean?t.size*1.12:t.a+t.d+gap),0)-(clean?0:gap);
  const al=clean?'C':c.al||'L',m=.07*W; let x0=al==='L'?m:al==='R'?W-m-tw:(W-tw)/2; x0+=(c.x||0)*W;
  let y=(c.y??.3)*H-th/2; const hi=tiers.findIndex(t=>t.r==='h'),words=[],top=y;
  tiers.forEach((t,k)=>{ let x=al==='C'?x0+(tw-t.w)/2:al==='R'?x0+tw-t.w:x0;
    if(!clean&&t.r!=='h'&&hi>=0){const free=tw-t.w; if(al==='L'&&k>hi) x=x0+free*.85; else if(al==='R'&&k<hi) x=x0+free*.15; else if(al==='C') x+=free*(k<hi?-.22:.22); else if(t.r==='l') x+=(al==='L'?1:-1)*Math.min(free,10*u);}
    const base=clean?y+t.size*.82:y+t.a; for(const w of t.words) words.push({...w,x:x+w.x,y:base}); y+=clean?t.size*1.12:t.a+t.d+gap; });
  L={words,box:[x0,top,tw,th]}; if(layouts.size>400) layouts.clear(); layouts.set(key,L); return L;
}
// Caption pictures are kept for reuse, within a memory limit. Width 0 makes Safari free them at once.
let spriteArea=0; const SPRITE_ROOM=navigator.maxTouchPoints>1?12e6:40e6;
function clearSprites(){for(const s of sprites.values()) s.cv.width=0; sprites.clear(); spriteArea=0;}
function sprite(set,w,S,color,glow){
  const key=[set,w.r,w.size.toFixed(1),w.text,S.style,color,glow].join('|'); let s=sprites.get(key); if(s) return s;
  const m=measure(set,w.r,w.size,w.text),pad=Math.ceil(w.size*.4+10),cv=document.createElement('canvas');
  cv.width=Math.ceil(m.w+pad*2); cv.height=Math.ceil(m.a+m.d+pad*2); const c=cv.getContext('2d');
  c.font=fontOf(set,w.r,w.size); c.letterSpacing=(w.r==='l'||w.r==='h'?-.025*w.size:0)+'px'; c.fillStyle=color;
  const k=w.size/180,x=pad,y=pad+m.a;
  if(glow==='hot'||glow==='white'){const hot=glow==='hot',rgb=hot?hex(S.accent,-.28):[255,255,255];
    c.shadowColor=`rgba(${rgb},${hot?.75:.45})`; c.shadowBlur=Math.max(10,30*k); c.fillText(w.text,x,y); c.shadowColor=`rgba(${hot?hex(S.accent,0):rgb},${hot?.8:.55})`; c.shadowBlur=Math.max(4,9*k); c.fillText(w.text,x,y);}
  else if(glow==='dark'){c.shadowColor='rgba(0,0,0,.55)'; c.shadowBlur=Math.max(8,26*k); c.shadowOffsetY=4*k; c.fillText(w.text,x,y); c.shadowBlur=Math.max(3,6*k); c.fillText(w.text,x,y);}
  else c.fillText(w.text,x,y);
  s={cv,pad,a:m.a,d:m.d,w:m.w}; spriteArea+=cv.width*cv.height; if(spriteArea>SPRITE_ROOM||sprites.size>260){clearSprites();spriteArea=cv.width*cv.height;} sprites.set(key,s); return s;
}
function hex(h,d){const n=parseInt(h.slice(1),16),a=[n>>16,n>>8&255,n&255]; return d?[a[0],Math.round(a[1]*(1+d*1.3)),Math.round(a[2]*.2)]:a;}
const ease=x=>1-(1-Math.min(1,Math.max(0,x)))**3;
function drawCap(ctx,c,S,W,H,t){
  const L=layoutCap(c,S,W,H),dt=t-c.start,st=S.style,clean=st==='Word by word',lite=st==='Lite',u=Math.min(W,H)/1080;
  L.words.forEach((w,i)=>{
    const lead=w.r==='h'?.03:w.r==='l'?0:-.04,q=dt-(w.t-lead); if(q<0&&!clean) return;
    const now=clean&&q>=0&&(i===L.words.length-1||dt<L.words[i+1].t),acc=clean?now:w.r==='s'||w.r==='c';
    const glow=st==='Glow'?(acc?'hot':'white'):st==='Plain'?'':'dark',s=sprite(S.face,w,S,acc?S.accent:S.color,glow);
    let a=1,z=1,dy=0;
    if(clean) z=now?1+.06*(1-ease(q/.12)):1; else if(lite||w.r==='l'){a=ease(q/.14);dy=(1-a)*18*u;} else if(w.r==='h'){a=ease(q/.05);z=1.22-.22*ease(q/.12);} else {a=ease(q/.08);z=.85+.15*ease(q/.16);}
    const cx=w.x+w.w/2,cy=w.y-(s.a-s.d)/2+dy; ctx.globalAlpha=a; ctx.setTransform(z,0,0,z,cx,cy);
    ctx.drawImage(s.cv,-w.w/2-s.pad,-(s.a+s.d)/2-s.pad);
  });
  ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=1;
}
