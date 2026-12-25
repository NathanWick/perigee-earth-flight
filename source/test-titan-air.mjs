// The cloud around a Titan: soft sprites only, never in front of its eyes,
// none too close, and no jump from one frame or one light to the next.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const pen={createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),putImageData(){}}
const box={document:{createElement:()=>({getContext:()=>pen})},Math,Number,String,Float32Array,Uint8ClampedArray,Map}
box.globalThis=box;vm.runInNewContext(readFileSync(new URL('../public/matter.js',import.meta.url),'utf8'),box);vm.runInNewContext(readFileSync(new URL('../public/titan-air.js',import.meta.url),'utf8'),box)
const {layer,lights}=box.titanAir
const sum=v=>v.reduce((a,b)=>a+b,0)
for(let up=-.3;up<.6;up+=.01){
 const now=new Map(lights(up)),next=new Map(lights(up+.01))
 assert(Math.abs(sum([...now.values()])-1)<1e-9)
 for(const k of new Set([...now.keys(),...next.keys()]))assert(Math.abs((now.get(k)||0)-(next.get(k)||0))<.2,'light jumps at '+up)
}
const titan=d=>({id:7,x:0,y:d,z:0,k:1.3,hp:3,row:[0,0,0,0,0,0,0,0,0,0,0,0,1],face:[0,d-300,1250]})
const view=(d,tilt=.4)=>({h:2,fov:1.1,sun:[.4,.3,.8],basis:[[1,0,0],[0,-Math.sin(tilt),Math.cos(tilt)],[0,Math.cos(tilt),Math.sin(tilt)]]})
const eye={x:0,y:0,z:2},look=(d,t,more={},o=titan(d))=>layer(view(d),1600,900,[o],eye,t,{hidden:()=>0,...more})||[]
let most=0
for(const d of [700,1500,4000,9000])for(let t=0;t<240;t+=7){
 const puffs=look(d,t);most=Math.max(most,puffs.length)
 for(const q of puffs)assert(q.length===8&&q.slice(0,6).every(Number.isFinite)&&q[0]>0&&q[5]>0&&q[5]<=1,'a puff is whole')
 const total=sum(puffs.map(q=>q[5])),soon=sum(look(d,t+.05).map(q=>q[5]))
 assert(Math.abs(total-soon)<.25,'cover jumps at '+t+': '+total+' '+soon)
}
assert(most>20&&most<130,'banks '+most)
assert(look(1500,50,{light:true}).length<look(1500,50).length,'slow computers draw fewer')
assert.equal(look(1500,50,{hidden:()=>1}).length,0);assert.equal(look(1500,50,{},{...titan(1500),k:.04}).length,0,'a small one wears no weather')
// A blow throws dust that opens, thins and is gone, and a battered one smokes.
{
 const puff=(age,hit={},sore=0,o={})=>box.titanAir.dust({fov:1.2,h:0,basis:[[1,0,0],[0,0,1],[0,1,0]],sun:[.5,.3,.7]},900,600,hit?[{t:50,x:0,y:2000,z:700,a:0,r:44,k:1,air:true,...hit}]:[],[{...titan(1500),x:0,y:2000,hp:4,sore:()=>sore}],{x:0,y:0,z:600},50+age,o)||[]
 const total=l=>l.reduce((a,q)=>a+q[5],0),wide=l=>Math.max(...l.map(q=>q[3]))
 assert(puff(1).length>5);assert(wide(puff(2))>wide(puff(.2)),'it opens');assert(total(puff(7))<.6*total(puff(1.5)),'it thins')
 assert.equal(puff(9.5).length,0);assert(puff(2,{air:false}).length>5);assert(puff(2,{},0,{light:true}).length<puff(2).length)
 assert.equal(puff(2,null).length,0);assert(puff(2,null,1).length>5,'smoke off the shoulders')
}
const t0=performance.now();for(let i=0;i<400;i++)look(1500,i/60)
const ms=(performance.now()-t0)/400;assert(ms<2,'slow '+ms)
console.log('Titan air: up to',most,'banks,',ms.toFixed(2),'ms a frame')
