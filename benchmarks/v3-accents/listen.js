// Optional diagnostic embedded after the audio-free comparison.
(() => {
  const sources=/*SOURCES*/null;
  /*AUDIO_ALIGNMENT*/
  const rate=22050;
  const read=async bytes=>(await new OfflineAudioContext(1,1,rate).decodeAudioData(bytes)).getChannelData(0);
  const isGalaxy=()=>cuts[el('song').selectedIndex].start===200;
  const heads = score=>[...score.times.filter(t=>t!==null), ...score.others].sort((a,b)=>a-b);
  const current=()=>cuts[el('song').selectedIndex].measurements[el('kind').selectedIndex];
  let localSong, firstSong, player, ctx, operation=0, fileGeneration=0;
  let fileState='Cần chọn file Galaxy để nghe. Vẫn có thể xem các mốc.';
  function stop(){
    operation++;
    if(player){
      player.onended=null;
      player.stop();
      player.disconnect();
      player=null;
    }
    el('stop').disabled=true;
    el('listenstate').textContent=isGalaxy()?fileState:'Đã có nhạc Volatile Reaction.';
  }
  function refresh(){
    stop();
    el('galaxysource').hidden=!isGalaxy();
    el('listen').disabled=isGalaxy()&&!localSong;
    const cut=cuts[el('song').selectedIndex];
    const gaps=el('gaps');
    gaps.replaceChildren();
    const label={gap:'Trống',early:'Nốt gần nhất sớm',late:'Nốt gần nhất muộn'};
    for(const {t,kind} of cut.gaps){
      const b=document.createElement('button');
      b.textContent=fmt(cut.start+t/1000)+' · '+label[kind];
      b.onclick=()=>{from=Math.round(t)-1000;draw();};
      gaps.append(b);
    }
    if(!cut.gaps.length)gaps.textContent='Không có mốc nào thỏa cả hai điều kiện.';
    const {scores}=current();
    const past=new Set(heads(scores[1]));
    const changes=heads(scores[2]).filter(t=>!past.has(t));
    const box=el('changes');
    box.replaceChildren();
    for(const t of changes){
      const b=document.createElement('button');
      b.textContent=fmt(cuts[el('song').selectedIndex].start+t/1000);
      b.onclick=()=>{from=t-1000;draw();};
      box.append(b);
    }
    if(!changes.length)box.textContent='Không có thời điểm mới trong đoạn này.';
  }
  el('local').onchange=async e=>{
    const token=++fileGeneration;
    const file=e.target.files[0];
    localSong=null;
    fileState=file?'Đang kiểm tra file tại máy…':'Chọn lại file Galaxy.';
    refresh();
    if(!file)return;
    try{
      if(file.size!==sources.original.bytes && file.size>=2000000)throw Error();
      const bytes=await file.arrayBuffer();
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
      if(hash!==sources.original.sha256 && hash!==sources.hash)throw Error();
      const wav=hash===sources.hash ? bytes : await (await localExcerpt(bytes,sources.original)).arrayBuffer();
      const song=await read(wav);
      if(token!==fileGeneration)return;
      if(song.length!==sources.original.frames)throw Error();
      localSong=song;
      fileState='Đã căn đúng đoạn Galaxy.';
    }catch{
      if(token!==fileGeneration)return;
      fileState='File không khớp hoặc không giải mã được. Hãy chọn MP3 gốc hoặc galaxy.wav.';
    }
    refresh();
  };
  // Premix both layers into one PCM buffer. Play speed and looping affect
  // both clocks identically. Never schedule musical events with UI timers.
  function render(samples, start, beats){
    const buf=ctx.createBuffer(1,rate*2,rate);
    const data=buf.getChannelData(0);
    const offset=Math.round((start+(isGalaxy()?1200:(sources.leadMs??0)))*rate/1000);
    for(let i=0;i<data.length;i++)data[i]=.5*samples[i+offset]*Math.min(1,i/88,(data.length-i-1)/88);
    for(const t of beats){
      if(t<start || t>=start+2000)continue;
      const at=Math.round((t-start)*rate/1000);
      for(let k=0;k<650&&at+k<data.length;k++){
        data[at+k]+=.36*Math.exp(-k/125)*Math.sin(2*Math.PI*1280*k/rate);
      }
    }
    return buf;
  }
  async function play(){
    stop();
    const token=operation;
    try{
      ctx??=new AudioContext();
      el('stop').disabled=false;
      await ctx.resume();
      if(!isGalaxy())firstSong??=await read(Uint8Array.from(atob(sources.wav),x=>x.charCodeAt(0)).buffer);
      if(token!==operation)return;
      const choice=el('mix').value;
      const beats=choice==='none'?[]:choice==='ref'?current().ref:heads(current().scores[+choice]);
      const node=ctx.createBufferSource();
      node.buffer=render(isGalaxy()?localSong:firstSong,from,beats);
      node.loop=el('loop').checked;
      node.playbackRate.value=+el('speed').value;
      node.connect(ctx.destination);
      node.onended=()=>{if(player===node){node.disconnect();player=null;stop();}};
      player=node;
      node.start();
      el('listenstate').textContent='Đang nghe '+el('stamp').textContent+' · '+el('mix').selectedOptions[0].textContent;
    }catch{
      if(token!==operation)return;
      stop();
      el('listenstate').textContent='Không phát được. Kiểm tra quyền âm thanh và mở lại trang.';
    }
  }
  el('listen').onclick=play;
  el('stop').onclick=stop;
  for(const name of ['mix','speed','loop'])el(name).onchange=()=>{if(!el('stop').disabled)play();};
  document.addEventListener('timingchange',refresh);
  window.addEventListener('pagehide',()=>{stop();ctx?.close();ctx=null;});
  refresh();
})();
