import assert from 'node:assert/strict';
import {detect} from './detector.mjs';
const sr=22050;
function signal(extra){
 const x=new Float32Array(sr*3);
 for(let i=0;i<x.length;i++){
  const t=i/sr, env=Math.min(1,t*150)*Math.exp(-t*.28);
  x[i]=.28*env*Math.sin(2*Math.PI*220*t+1.8*Math.sin(2*Math.PI*5*t));
  if(extra&&t>=1.2){const u=t-1.2;x[i]+=.10*Math.min(1,u*350)*Math.exp(-u*9)*(Math.sin(2*Math.PI*731*u)+.5*Math.sin(2*Math.PI*1133*u));}
 }
 return x;
}
for(const extra of [false,true]){
 const peaks=detect(signal(extra),sr);
 assert.equal(peaks.some(p=>Math.abs(p.timeMs-1200)<30),extra);
 assert.equal(peaks.filter(p=>p.timeMs>100&&Math.abs(p.timeMs-1200)>=30).length,0);
 console.log(JSON.stringify({extra,count:peaks.length,nearAttack:peaks.filter(p=>Math.abs(p.timeMs-1200)<30),other:peaks.filter(p=>p.timeMs>100&&Math.abs(p.timeMs-1200)>=30).length}));
}
