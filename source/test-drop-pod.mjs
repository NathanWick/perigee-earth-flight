import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
// The ship stays parked where the pilot left it, while a pod takes them down
// to any world and back up.
const read=n=>readFileSync('public/'+n+'.js','utf8')
const store={}
Function('assert','sessionStorage',['bodies','physics','universe','drop-pod','ship-trips'].map(read).join('\n')+`
let s=home(),keys={},drag,joyX,joyY,said='',firstPerson=true,pad={using:false}
const flightDeck={launchClear:()=>true,advance(){},navigate(){}}
function notify(text){said=text}
function displays(){}
const idle={side:0,forward:0,turn:0,pitch:0,lift:0},pod=globalThis.dropPod
const orbit=(body,lat,lon,h)=>{s=home();board(s);s.body=body;s.landed=false;setGeo(s,lat,lon,1,h);s.hold=true;s.vel=[0,0,0]}
const until=(done,limit,input=idle)=>{
 let t=0
 while(!done()&&t<limit){fly(s,1/60,input);t+=1/60;assert(s.pos.every(Number.isFinite)&&Number.isFinite(s.v)&&s.h>=0)}
 assert(done(),'Took more than '+limit+' s, h '+s.h);return t
}
// Not on foot, not on the ground, not low down.
s=home();assert(!pod.release(s));orbit(0,.3,.3,9000);assert(!pod.release(s)&&pod.label(s)==='')
for(const [body,name,h] of [[1,'Moon',263631],[0,'Earth',400000],[0,'Earth, just high enough',20500],[2,'Mars',1250000],[4,'Venus',90000]]){
 orbit(body,.0446,.1481,h)
 const at=[s.lat,s.lon,s.h]
 assert.equal(pod.label(s),'Drop pod')
 assert(pod.release(s)&&pod.flying(s)&&!pod.release(s))
 assert(Math.abs(pod.range(s)-3.9)<.2,'It hangs under the ship')
 let last=pod.range(s)
 for(let i=0;i<150;i++){fly(s,1/60,idle);assert(pod.range(s)>=last-1e-3,'It fell back into the ship');last=pod.range(s)}
 const down=until(()=>s.landed,240)
 assert(s.contactSpeed<8,'Hit the ground at '+s.contactSpeed)
 assert.deepEqual([s.pod.lat,s.pod.lon,s.pod.h],at,'The ship moved')
 // Out of the hatch, about, and back in.
 exitShip(s,true);assert(s.walk&&!s.exitHop&&s.ship)
 for(let i=0;i<120;i++)fly(s,1/60,{...idle,forward:1,look:0,vertical:0})
 assert(!pod.back(s),'The pod left without the pilot')
 board(s);assert(!s.walk&&s.landed&&s.pod)
 assert(pod.back(s))
 // A jolt is a sudden change of the push, for the height it is at.
 let top=0,jolt=0,was=0,push=0
 const up=until(()=>{top=Math.max(top,s.h);const now=(s.v-was)*60;if(s.pod)jolt=Math.max(jolt,Math.abs(now-push)/(s.h+80));push=now;was=s.v;return !s.pod},60)
 console.log(name.padEnd(26),'down',down.toFixed(0)+' s','up',up.toFixed(0)+' s','touch',s.contactSpeed.toFixed(1),'jolt',jolt.toFixed(2))
 assert(Math.abs(s.lat-at[0])*R<1&&Math.abs(s.lon-at[1])*R<1&&Math.abs(s.h-at[2])<1&&s.hold&&s.v<6,'Not back at the ship')
 assert(up>8&&up<45&&jolt<.4&&said.startsWith('Docked'))
}
// From the far side of the world.
orbit(0,.6,.2,300000);pod.release(s);until(()=>s.landed,240);setGeo(s,-.6,.2+Math.PI*.98,0,0)
assert(pod.back(s));until(()=>!s.pod,60);assert(Math.abs(s.lat-.6)<1e-6)
// Steering takes over, on the way down and on the way up.
orbit(1,.1,.1,200000);pod.release(s);until(()=>s.auto,10)
s.auto=s.fast=false;s.hold=true;fly(s,.5,{...idle,forward:1});assert(s.pod&&!s.auto)
assert(pod.back(s));fly(s,.2,{...idle,lift:1});assert(s.pod.returning,'The button that sent it off stopped it')
fly(s,.1,idle);fly(s,.1,{...idle,lift:1});assert(s.pod&&!s.pod.returning)
s.hold=true;assert(pod.back(s));fly(s,1,idle);assert(pod.stop(s)&&!pod.stop(s))
// Flown up by hand it docks once it is close.
setGeo(s,s.pod.lat,s.pod.lon,0,s.pod.h-900);s.hold=true;fly(s,.1,idle);assert(s.pod&&!s.pod.returning)
setGeo(s,s.pod.lat,s.pod.lon,0,s.pod.h-240);s.hold=true;s.vel=[0,0,0];fly(s,.1,idle);assert(s.pod.returning);until(()=>!s.pod,40)
// The ship waits at the Moon while the pod lands on the Earth, and back.
orbit(1,.0446,.1481,263631);pod.release(s);until(()=>s.auto,10);s.auto=false
assert(depart(s,0));until(()=>!s.trip,40);assert(s.body===0&&s.pod.body===1)
s.auto=true;s.fast=true;until(()=>s.landed,300)
assert.equal(pod.label({...s,landed:false}),'Return to ship')
assert(pod.back(s)&&s.trip?.to===1);until(()=>!s.pod,90);assert(s.body===1&&Math.abs(s.h-263631)<1)
// Travelling on foot keeps the ship where it is, and the craft is the pod.
orbit(1,.2,.2,50000);pod.release(s);const next=home();next.body=1;keepShip(next,s);assert(next.pod===s.pod)
// A reload in the same tab finds it again. Another world or pilot does not.
globalThis.worlds={solo:true};globalThis.worldVault={current:{id:'a'}}
pod.remember(1e6)
const bare={...s,pod:undefined}
for(const [q,id,yes] of [[{...bare},'a',1],[{...bare},'b',0],[{...bare,time:s.time+900},'a',0],[{...bare,body:0},'a',0]]){pod.recall(q,id);assert.equal(!!q.pod,!!yes)}
s.pod=null;pod.remember(2e6);const later={...bare};pod.recall(later,'a');assert(!later.pod,'A docked pod came back')
// A save keeps where the ship waits, and nothing that could stop it opening.
orbit(1,.1,.2,90000);pod.release(s);until(()=>s.landed,240)
const kept=JSON.parse(JSON.stringify(pod.entry(s.pod)))
assert.deepEqual(kept,pod.entry(kept));assert.deepEqual([kept.body,kept.lat,kept.lon,kept.h],[s.pod.body,s.pod.lat,s.pod.lon,s.pod.h])
for(const bad of [{...kept,h:5},{...kept,h:'9'},{...kept,lat:null},{...kept,lon:99},{...kept,body:-1},{...kept,body:1.5},{},7])assert.equal(pod.entry(bad),null)
s.pod=kept;assert(pod.back(s));until(()=>!s.pod,60);assert(Math.abs(s.h-90000)<1)
// The model fits behind the ship's hull and stands on its legs.
const bytes=pod.model(),n=bytes.length/16;assert(n%3===0&&n+127848<=140000)
const v=new DataView(bytes.buffer);let low=9,high=-9,wide=0
for(let i=0;i<n;i++){const [x,y,z]=[0,2,4].map(k=>v.getInt16(i*16+k,true)/4000);low=Math.min(low,z);high=Math.max(high,z);wide=Math.max(wide,Math.hypot(x,y));assert(!v.getUint8(i*16+15))}
console.log('Model',n,'corners',low.toFixed(2),'to',high.toFixed(2),'m, radius',wide.toFixed(2))
assert(low>-1.3&&high<3&&wide<3.4)
`)(assert,{getItem:k=>store[k]??null,setItem(k,v){store[k]=v},removeItem(k){delete store[k]}})
console.log('Drop pod passed')
