/* The 3D head in the About section. The library and model load only when it is close to view. */
(function(){
const BASE=new URL('../../',document.currentScript.src).href,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const el=document.getElementById('headStage');if(!el)return;let onscreen=false;
new IntersectionObserver(e=>onscreen=e[0].isIntersecting).observe(el);
const add=s=>new Promise((y,n)=>{const t=document.createElement('script');t.src=BASE+'assets/vendor/'+s;t.onload=y;t.onerror=n;document.head.append(t)});
new IntersectionObserver((e,o)=>{if(!e[0].isIntersecting)return;o.disconnect();add('three.min.js').then(()=>add('GLTFLoader.js')).then(head).catch(()=>{})},{rootMargin:'900px'}).observe(el);
function head(){
/* ================= 3D HEAD ================= */
const stage=document.getElementById('headStage'),glow=document.getElementById('headGlow'),bubble=document.getElementById('headBubble'),hint=document.createElement('i');
let gl=true;try{const c=document.createElement('canvas');gl=!!(window.WebGLRenderingContext&&(c.getContext('webgl')||c.getContext('experimental-webgl')));}catch(e){gl=false;}
if(!gl||!window.THREE){return;}

const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio,1.5),2.5));stage.appendChild(renderer.domElement);
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(30,1,0.1,20);
const head=new THREE.Group();scene.add(head);
const MODEL=BASE+'assets/head/saint-head-v2.glb',NECK=-0.655,FADE=0.2;
let uniforms=null,lights=null,started=false;
function start(){if(started)return;started=true;stage.classList.add('live');resize();requestAnimationFrame(loop);}
/* --- true 3D cartoon head (GLB) --- */
function buildGLB(gltf){
  const m=gltf.scene;const box=new THREE.Box3().setFromObject(m);const size=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3());
  m.position.sub(c);const s=1.3/size.y;const wrap=new THREE.Group();wrap.add(m);wrap.scale.setScalar(s);wrap.position.y=-0.02;head.add(wrap);
  m.traverse(o=>{if(!o.isMesh||!o.material)return;const mt=o.material;if(mt.map){mt.map.encoding=THREE.sRGBEncoding;mt.map.anisotropy=renderer.capabilities.getMaxAnisotropy();mt.map.needsUpdate=true;}mt.transparent=true;
    mt.onBeforeCompile=sh=>{sh.uniforms.uNeck={value:NECK};
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vY;').replace('#include <begin_vertex>','#include <begin_vertex>\nvY=position.y;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vY;\nuniform float uNeck;').replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a*=smoothstep(uNeck,uNeck+'+FADE.toFixed(3)+',vY);');};});
  renderer.outputEncoding=THREE.sRGBEncoding;
  const hemi=new THREE.HemisphereLight(0xffffff,0x3a2a44,1.15);const key=new THREE.DirectionalLight(0xffffff,0.6);key.position.set(0.6,0.8,2);
  const rim=new THREE.DirectionalLight(0xb40ea8,0.6);rim.position.set(-1.5,0.6,-1.2);const rim2=new THREE.DirectionalLight(0x7b2cff,0.45);rim2.position.set(1.6,0.2,-1);
  scene.add(hemi,key,rim,rim2);lights={key,rim,rim2};scale=0.75;vs=0.02;start();}
/* --- fallback: 2.5D depth-map portrait --- */
function build25D(){
  const loader=new THREE.TextureLoader();
  uniforms={uMap:{value:null},uDepth:{value:null},uAmp:{value:0.3},uLight:{value:new THREE.Vector2(0.2,0.3)},uGlow:{value:0.25},uTexel:{value:new THREE.Vector2(1/432,1/540)},uFade:{value:0.14}};
  const mat=new THREE.ShaderMaterial({uniforms,transparent:true,
   vertexShader:`uniform sampler2D uDepth;uniform float uAmp;varying vec2 vUv;
    void main(){vUv=uv;float d=texture2D(uDepth,uv).r;vec3 p=position;p.z+=d*uAmp;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`,
   fragmentShader:`uniform sampler2D uMap;uniform sampler2D uDepth;uniform vec2 uLight;uniform float uGlow;uniform vec2 uTexel;uniform float uFade;varying vec2 vUv;
    void main(){vec4 c=texture2D(uMap,vUv);if(c.a<0.03)discard;
     float dl=texture2D(uDepth,vUv-vec2(uTexel.x*2.0,0.0)).r,dr=texture2D(uDepth,vUv+vec2(uTexel.x*2.0,0.0)).r;
     float dd=texture2D(uDepth,vUv-vec2(0.0,uTexel.y*2.0)).r,du=texture2D(uDepth,vUv+vec2(0.0,uTexel.y*2.0)).r;
     vec3 n=normalize(vec3((dl-dr)*6.0,(dd-du)*6.0,1.0));vec3 L=normalize(vec3(uLight,0.9));
     float diff=max(dot(n,L),0.0);vec3 col=c.rgb*(0.82+0.32*diff);
     float rim=pow(1.0-n.z,1.6);col+=vec3(0.71,0.05,0.66)*rim*uGlow;
     float a=c.a*smoothstep(0.0,uFade,vUv.y);gl_FragColor=vec4(col,a);}`});
  head.add(new THREE.Mesh(new THREE.PlaneGeometry(1,1.25,180,225),mat));
  let n=0;const ready=()=>{if(++n===2)start();};
  uniforms.uMap.value=loader.load(BASE+'assets/head/face.webp',t=>{t.minFilter=THREE.LinearFilter;ready();},undefined,()=>{});
  uniforms.uDepth.value=loader.load(BASE+'assets/head/depth.png',ready,undefined,()=>{});}
if(THREE.GLTFLoader){new THREE.GLTFLoader().load(MODEL,buildGLB,undefined,build25D);}else build25D();
const is3D=()=>!uniforms;

function resize(){const r=renderer.domElement.parentElement.getBoundingClientRect();const w=r.width*1.24,h=r.height*1.10;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  const fitH=1.25/0.86;camera.position.z=(fitH/2)/Math.tan(THREE.MathUtils.degToRad(15));
  camera.position.y=0;head.position.y=-((fitH-1.25)/2)+0.06;}
addEventListener('resize',resize);

/* interaction state */
let tx=0,ty=0,rx=0,ry=0,vx=0,vy=0,lastMove=performance.now(),hover=0,hoverT=0,scale=1,vs=0,nod=0,nodV=0,dragging=false;
function setTarget(cx,cy){const r=stage.getBoundingClientRect();const hx=r.left+r.width/2,hy=r.top+r.height*0.4;
  tx=Math.max(-1,Math.min(1,(cx-hx)/(innerWidth*0.5)));ty=Math.max(-1,Math.min(1,(cy-hy)/(innerHeight*0.5)));lastMove=performance.now();
  const inHead=Math.hypot((cx-hx)/(r.width*0.38),(cy-hy)/(r.height*0.45))<1;hoverT=inHead?1:0;stage.style.cursor=inHead?'pointer':'';}
addEventListener('mousemove',e=>setTarget(e.clientX,e.clientY),{passive:true});
stage.addEventListener('touchstart',e=>{dragging=true;const t=e.touches[0];setTarget(t.clientX,t.clientY);},{passive:true});
stage.addEventListener('touchmove',e=>{const t=e.touches[0];setTarget(t.clientX,t.clientY);},{passive:true});
stage.addEventListener('touchend',()=>{dragging=false;hoverT=0;});
document.addEventListener('mouseleave',()=>{hoverT=0;});

const lines=['Hi there!','Need a film?','Let’s build it.','I’m Saint.','Websites too!','Say hello.'];let li=0,bt;
stage.addEventListener('click',e=>{
  nodV+=reduce?0:-0.09; vs+=reduce?0:-0.06;
  const r=stage.getBoundingClientRect();const rp=document.createElement('span');const size=r.width*0.7;
  rp.className='ripple';rp.style.width=rp.style.height=size+'px';rp.style.left=(e.clientX-r.left)+'px';rp.style.top=(e.clientY-r.top)+'px';
  stage.appendChild(rp);setTimeout(()=>rp.remove(),700);
  bubble.textContent=lines[li++%lines.length];bubble.classList.add('show');clearTimeout(bt);bt=setTimeout(()=>bubble.classList.remove('show'),1600);
  hint.style.opacity=0;
});

const clock=new THREE.Clock();
function loop(){const t=clock.getElapsedTime();
  /* idle look-around */
  let gx=tx,gy=ty;const idle=performance.now()-lastMove>3500;
  if(idle&&!reduce){gx=Math.sin(t*0.45)*0.55;gy=Math.sin(t*0.31)*0.25-0.05;}
  /* spring toward target */
  const k=0.06,d=0.78;vx=(vx+(gx-ry)*k)*d;vy=(vy+(gy-rx)*k)*d;ry+=vx;rx+=vy;
  nodV=(nodV+(0-nod)*0.18)*0.72;nod+=nodV;
  hover+=(hoverT-hover)*0.1;vs=(vs+((1+hover*0.035)-scale)*0.2)*0.7;scale+=vs;
  if(!onscreen){requestAnimationFrame(loop);return}const scrollF=0;
  const yr=is3D()?0.75:0.48,xr=is3D()?0.32:0.28;head.rotation.y=ry*yr;head.rotation.x=rx*xr+nod*-1+scrollF*0.25;head.rotation.z=reduce?0:Math.sin(t*0.6)*0.015;
  head.position.y=(head.position.y*0.9)+(((reduce?0:Math.sin(t*1.1)*0.022)-((1.25/0.86-1.25)/2)+0.06)*0.1);
  head.scale.setScalar(scale);
  if(uniforms){uniforms.uLight.value.set(ry*0.9,-rx*0.6+0.25);uniforms.uGlow.value=0.22+hover*0.35;}
  if(lights){lights.key.position.set(0.6+ry*1.2,0.8-rx*0.8,2);lights.rim.intensity=0.6+hover*0.6;lights.rim2.intensity=0.45+hover*0.5;}
  glow.style.setProperty('--glow',(0.26+hover*0.22).toFixed(3));glow.style.setProperty('--gx',(ry*40)+'px');glow.style.setProperty('--gy',(rx*25)+'px');
  renderer.render(scene,camera);requestAnimationFrame(loop);}
}
})();
