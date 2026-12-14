function decoderShift(samples,{probes,block}){
 const shifts=probes.map(({at,energy})=>{
   const radius=2205;
   const power=new Float64Array(2*radius+block*energy.length+1);
   for(let i=1;i<power.length;i++)power[i]=power[i-1]+samples[at-radius+i-1]**2;
   const mean=energy.reduce((a,b)=>a+b)/energy.length;
   const variance=energy.reduce((a,b)=>a+(b-mean)**2,0);
   let best=-1,lag;
   for(let i=0;i<=2*radius;i++){
     let sum=0,squares=0,cross=0;
     for(let j=0;j<energy.length;j++){
       const k=i+j*block;
       const rms=Math.sqrt((power[k+block]-power[k])/block);
       sum+=rms;squares+=rms*rms;cross+=rms*(energy[j]-mean);
     }
     const score=cross/Math.sqrt(variance*(squares-sum*sum/energy.length));
     if(score>best){best=score;lag=i-radius;}
   }
   if(best<.95)throw new Error('Weak alignment');
   return lag;
 }).sort((a,b)=>a-b);
 if(shifts[2]-shifts[0]>11)throw new Error('Inconsistent MP3 timing');
 return shifts[1];
}
async function localExcerpt(bytes,info){
 const rate=22050;
 const audio=await new OfflineAudioContext(1,1,rate).decodeAudioData(bytes);
 const left=audio.getChannelData(0);
 if(audio.numberOfChannels===2){
   const right=audio.getChannelData(1);
   for(let i=0;i<left.length;i++)left[i]=(left[i]+right[i])/2;
 }
 const start=info.start+decoderShift(left,info);
 if(start<0||start+info.frames>left.length)throw new Error('Short recording');
 const wav=new DataView(new ArrayBuffer(44+info.frames*2));
 const tag=(at,s)=>{for(let i=0;i<s.length;i++)wav.setUint8(at+i,s.charCodeAt(i));};
 tag(0,'RIFF');wav.setUint32(4,wav.byteLength-8,true);tag(8,'WAVEfmt ');
 wav.setUint32(16,16,true);wav.setUint16(20,1,true);wav.setUint16(22,1,true);
 wav.setUint32(24,rate,true);wav.setUint32(28,rate*2,true);
 wav.setUint16(32,2,true);wav.setUint16(34,16,true);tag(36,'data');
 wav.setUint32(40,info.frames*2,true);
 for(let i=0;i<info.frames;i++)
   wav.setInt16(44+i*2,Math.max(-32768,Math.min(32767,Math.round(left[start+i]*32768))),true);
 return new File([wav.buffer],'galaxy.wav',{type:'audio/wav'});
}
