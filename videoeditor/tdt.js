// Parakeet-family speech recognition (Orukeet, Parakeet v3) from the combined ONNX layout that AutoSubs uses.
// Returns words with their own start and end times, in seconds.
export const TDT_FILES={encoder:/^encoder-model(\.int8)?\.onnx$/,decoder:/^decoder_joint-model(\.int8)?\.onnx$/,mel:/^nemo\d*\.onnx$/,vocab:/^vocab\.txt$/};
export async function loadTDT(ort,bytes,step=()=>{}){
  const vocab=[]; for(const ln of new TextDecoder().decode(bytes.vocab).split(/\r?\n/)){const i=ln.lastIndexOf(' '); if(i>0) vocab[+ln.slice(i+1)]=ln.slice(0,i);}
  const blank=vocab.indexOf('<blk>'); if(blank<0) throw Error('The vocabulary file is not the right one');
  const open=async k=>{const s=await ort.InferenceSession.create(bytes[k],{graphOptimizationLevel:'all'}); bytes[k]=null; return s;};
  const mel=await open('mel'); step(.1); const dec=await open('decoder'); step(.2); const enc=await open('encoder'); step(1);
  const F=(d,s)=>new ort.Tensor('float32',d,s),I=n=>new ort.Tensor('int64',BigInt64Array.of(BigInt(n)),[1]);
  return {async run(pcm){
    const lead=4000,x=new Float32Array(pcm.length+lead+1600); x.set(pcm,lead);
    const m=await mel.run({waveforms:F(x,[1,x.length]),waveforms_lens:I(x.length)});
    const e=await enc.run({audio_signal:m.features,length:m.features_lens}),h=e.outputs,[,D,T]=h.dims,N=Math.min(T,Number(e.encoded_lengths.data[0])),H=h.data;
    let s1=F(new Float32Array(1280),[2,1,640]),s2=F(new Float32Array(1280),[2,1,640]),prev=blank,n=0; const out=[],one=new ort.Tensor('int32',Int32Array.of(1),[1]);
    for(let t=0;t<N;){
      const f=new Float32Array(D); for(let i=0;i<D;i++) f[i]=H[i*T+t];
      const r=await dec.run({encoder_outputs:F(f,[1,D,1]),targets:new ort.Tensor('int32',Int32Array.of(prev),[1,1]),target_length:one,input_states_1:s1,input_states_2:s2}),l=r.outputs.data;
      let k=0; for(let i=1;i<vocab.length;i++) if(l[i]>l[k]) k=i;
      let d=0; const nd=l.length-vocab.length; for(let i=1;i<nd;i++) if(l[vocab.length+i]>l[vocab.length+d]) d=i;
      if(k!==blank){out.push([vocab[k],t]); prev=k; s1=r.output_states_1; s2=r.output_states_2; n++;}
      if(k===blank){t+=Math.max(1,d);n=0;} else if(d>0){t+=d;n=0;} else if(n>=10){t++;n=0;}
    }
    const at=t=>Math.max(0,t*.08-lead/16000),words=[];
    for(const [p,t] of out){ if(/^<.*>$/.test(p)) continue; const w=words[words.length-1]; if(p.startsWith('\u2581')||!w) words.push({w:p.replace(/\u2581/g,''),t:at(t),e:at(t)+.16}); else {w.w+=p; if(!/^[.,?!;:]+$/.test(p)) w.e=at(t)+.16;} }
    const o=words.filter(w=>w.w.trim()); o.forEach((w,i)=>{const q=o[i+1]; if(q) w.e=Math.min(Math.max(w.e,Math.min(q.t,w.t+.45)),q.t);}); return o;
  }};
}
