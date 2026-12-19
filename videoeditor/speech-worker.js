// Speech to text on the viewer's own machine, on ONNX Runtime: the viewer's own Orukeet or Parakeet files if loaded, else Moonshine tiny (English, MIT licence).
import * as ort from './lib/ort.wasm.min.mjs';
import tok from './lib/llama-tokenizer.js';
import {loadTDT} from './tdt.js';
let enc,dec,big;
ort.env.logLevel='error';
const SIZE=39426979; let got=0;
async function load(u){const r=await fetch(u); if(!r.ok) throw Error('Could not load '+u); const rd=r.body.getReader(),parts=[]; let n=0; for(;;){const {done,value}=await rd.read(); if(done) break; parts.push(value); n+=value.length; got+=value.length; postMessage({load:Math.min(1,got/SIZE)});} const o=new Uint8Array(n); let i=0; for(const p of parts){o.set(p,i);i+=p.length;} return o;}
async function runtime(){
  const base=new URL('./lib/',self.location.href).href;
  ort.env.wasm.numThreads=1; ort.env.wasm.wasmPaths={mjs:base+'ort-wasm-simd-threaded.mjs'};
  ort.env.wasm.wasmBinary=(await load('./lib/ort-wasm-simd-threaded.wasm')).buffer;
}
async function init(){
  await runtime();
  enc=await ort.InferenceSession.create(await load('./model/encoder_model.onnx'));
  dec=await ort.InferenceSession.create(await load('./model/decoder_model_merged.onnx'));
}
async function run(audio){
  const hs=(await enc.run({input_values:new ort.Tensor('float32',audio,[1,audio.length])})).last_hidden_state,past={};
  for(let i=0;i<6;i++) for(const a of ['decoder','encoder']) for(const b of ['key','value']) past[`past_key_values.${i}.${a}.${b}`]=new ort.Tensor('float32',new Float32Array(0),[0,8,1,36]);
  const out=[]; let last=1; const max=Math.ceil(audio.length/16000*6.5)+4;
  for(let i=0;i<max;i++){
    const r=await dec.run({input_ids:new ort.Tensor('int64',BigInt64Array.of(BigInt(last)),[1,1]),encoder_hidden_states:hs,use_cache_branch:new ort.Tensor('bool',[i>0]),...past});
    const l=r.logits.data; let m=0; for(let j=1;j<l.length;j++) if(l[j]>l[m]) m=j;
    if(m===2) break; out.push(m); last=m;
    const pr=Object.keys(r).filter(k=>k.includes('present')); Object.keys(past).forEach((k,j)=>{if(!i||k.includes('decoder')) past[k]=r[pr[j]];});
    if(out.length>24&&out.slice(-8).join()===out.slice(-16,-8).join()) break;
  }
  return out.length?tok.decode([1,...out]).trim():'';
}
onmessage=async({data})=>{try{ if(data.files){if(!big){postMessage({load:0});await runtime();const b={};for(const k in data.files) b[k]=new Uint8Array(await data.files[k].arrayBuffer());big=await loadTDT(ort,b,p=>postMessage({load:p}));}} else if(!dec) await init(); const res=[]; for(let i=0;i<data.segs.length;i++){res.push(data.files?await big.run(data.segs[i]):await run(data.segs[i])); postMessage({done:(i+1)/data.segs.length});} postMessage({res}); }catch(e){postMessage({err:String(e&&e.message||e)});}};
