// The gravity beam takes what somebody built out of many pieces: joined or only
// leaning on each other, on driven posts too. It is one body in the air, keeps
// its shape, and is saved with the edits it always had.
import assert from 'node:assert/strict'
import {game,frame,stems,restore,wasm,data} from './timber-fixture.mjs'
const advance=seconds=>{for(let i=0;i<seconds*30;i++)frame(1/30)}
const journal=()=>JSON.parse(data.get('pg10:solo'))
const address=id=>[parseInt(id.slice(0,8),16)&0x7fffffff,parseInt(id.slice(8,16),16)|0]
const Y=-32.32
function log(x,y,z,angle=0,len=300){
 assert(game.forge.campEdit(0,0,[4,0,len,18,0x925638,Math.round(x*1000),Math.round(y*1000),Math.round(z*1000),angle,0,0],234))
 return address(journal().at(-1)[0])
}
const join=(a,b)=>assert(game.forge.campEdit(...a,[0,...b,0,0,0,0,0,0],234))
const poses=()=>[...game.kit.beams.values()].map(t=>t.pose.slice(0,6))
const line=()=>({x:0,y:Y-9,z:1.2,u:0,v:1,w:0})
const loose=()=>game.kit.looseWood(line(),26)
assert(game.kit.looseWood,'the fixture reaches it')
game.at(0,Y-9)
// Two walls of six logs, each joined, and one log across them that is not.
const walls=[]
for(const x of [0,3.4]){let last;for(let i=0;i<6;i++){const a=log(x,Y,.18+i*.36);if(last)join(last,a);last=a}walls.push(last)}
log(1.7,Y,.18+6*.36,0,640)
// Taken while its logs still settle, it is one thing already.
{
 frame(1/30);const row=loose()[0],still=poses(),b=row.hold();assert(row.kg>2000,'all of its weight '+row.kg)
 for(let i=0;i<20;i++){const v=b.velocity();b.push([-v[0],-v[1],2-v[2]+b.pull()/30]);frame(1/30)}
 assert(poses().every((p,i)=>p[2]-still[i][2]>.8),'all of it comes along')
}
advance(3)
const before=poses(),rows=loose();assert.equal(before.length,13)
assert(rows.length>=6);assert.equal(new Set(rows.map(r=>r.key)).size,1,'one thing');assert.equal(rows[0].name,'Timber build')
const edits=journal().length,body=rows[0].hold(),t0=performance.now()
for(let i=0;i<60;i++){const v=body.velocity();body.push([2-v[0],-v[1],4-v[2]+body.pull()/30]);frame(1/30)}
const cost=(performance.now()-t0)/60,up=poses()
assert(up.every((p,i)=>p[2]-before[i][2]>4),'all of it is up')
const shift=up[0].map((v,i)=>v-before[0][i])
assert(up.every((p,k)=>p.every((v,i)=>Math.abs(v-before[k][i]-shift[i])<.02)),'and keeps its shape')
game.kit.flush();const mid=new Map(data)
for(let i=0;i<20;i++){const v=body.velocity();body.push([-v[0],-v[1],-v[2]+body.pull()/30]);frame(1/30)}
advance(6)
const down=poses()
assert(down.every((p,i)=>Math.abs(p[2]-before[i][2])<.12),'set down upright')
assert(Math.abs(down[0][0]-before[0][0])>2,'somewhere else')
game.kit.flush();assert(journal().length-edits<=12,'few edits: '+(journal().length-edits))
const saved=new Map(data);wasm.resetWorld();restore(saved)
game.at(0,Y-9);frame(1/30)
const back=[...game.kit.beams.values()].map(t=>t.pose.slice(0,6))
assert(back.every((p,k)=>p.every((v,i)=>Math.abs(v-down[k][i])<.01)),'still there after a reload')
wasm.resetWorld();restore(mid);game.at(0,Y-9);advance(6)
assert([...game.kit.beams.values()].every(t=>t.pose[2]<3),'saved in the air, it comes down after a reload')
// A big house on driven posts: hundreds of pieces, still quick.
data.clear();wasm.resetWorld();restore(new Map());game.at(0,Y-9)
let n=0
for(const x of [-3,0,3,6])for(const y of [-3,0]){assert(game.forge.campEdit(0,0,[4,0,300,12,0x925638,x*1000,Math.round((Y+y)*1000),1200,0,1571,0],234));n++}
for(let k=0;k<8;k++)for(let x=-3;x<6;x+=3)for(const y of [-3,0]){log(x+1.5,Y+y+.3,.18+k*.36);log(x+1.5,Y+y-.3,.18+k*.36);n+=2}
for(let i=0;i<20;i++){log(-3+i*.45,Y-1.5,3.06,1571,400);n++}
advance(1);const all=loose(),keys=new Set(all.map(r=>r.key));assert.equal(keys.size,1,'one house '+keys.size)
const start=poses(),house=all[0].hold(),t1=performance.now();assert.equal(start.length,n)
for(let i=0;i<60;i++){const v=house.velocity();house.push([-v[0],-v[1],3-v[2]+house.pull()/30]);frame(1/30)}
const slow=(performance.now()-t1)/60;assert(poses().every((p,i)=>p[2]-start[i][2]>2.5),'posts and all')
assert(slow<25,'quick enough: '+slow);const t2=performance.now();loose();const look=performance.now()-t2
advance(5);const lies=poses();assert(lies.every((p,i)=>Math.abs(p[2]-start[i][2])<.5),'back on the ground')
console.log(n+' pieces: '+slow.toFixed(1)+' ms a frame in the air, '+look.toFixed(1)+' ms to look at')
// A raft on the river comes out of the water, falls back and floats on.
{
 wasm.resetWorld();restore(new Map());game.at(-3600,-2);game.s.feet=17;game.s.tilt=.73;game.kit.reward(3)
 game.$('makeplank').onclick();frame(.03);assert(game.kit.chop())
 const plank=()=>[...game.kit.beams.values()].at(-1),step=()=>{game.kit.rafts.step(game.s,1/30,{});frame(1/30)}
 for(let i=0;i<30;i++)step()
 const p=plank().pose,at=p[2],line={x:(p[0]+p[3])/2,y:(p[1]+p[4])/2-6,z:at,u:0,v:1,w:0},find=()=>game.kit.looseWood(line,26).filter(r=>r.name==='Raft')
 assert(find().length,'the beam finds it');const raft=find()[0].hold()
 for(let i=0;i<40;i++){const v=raft.velocity();raft.push([-v[0],-v[1],3-v[2]+raft.pull()/30]);step()}
 assert(plank().pose[2]>at+2.5,'out of the water');let t=0;for(;t<200&&plank().pose[2]>at+.3;t++)step()
 assert(t<90,'back in');for(let i=0;i<60;i++)step()
 assert(Math.abs(plank().pose[2]-at)<.4&&raft.alive(),'afloat again')
}
// The parked ship goes up and away, and lands by itself when let go.
{
 wasm.resetWorld();restore(new Map());game.at(0,Y-9);const {s}=game,R=6371000
 s.ship={lat:s.lat+20/R,lon:s.lon,yaw:.4};const from={...s.ship},step=()=>{for(let k=0;k<4;k++){s.time+=1/120;game.step({})}}
 const l={x:0,y:Y-9,z:2,u:0,v:1,w:0},row=game.shipLoose(l,26)[0];assert(row?.name==='Ship','in reach')
 const ship=row.hold();for(let i=0;i<90;i++){const v=ship.velocity();ship.push([4-v[0],-v[1],6-v[2]+ship.pull()/30]);step()}
 assert(s.ship.altitude>14&&s.ship.altitude<22,'up '+s.ship.altitude);assert(Math.abs(ship.at()[0]-12)<2,'and to the side '+ship.at())
 ship.push([14,0,0]);let t=0;for(;t<900&&s.ship.altitude>0;t++)step()
 assert(t<600&&s.ship.altitude===0,'landed');for(let i=0;i<10;i++)step();assert(ship.velocity().every(v=>!v));assert.equal(s.ship.yaw,from.yaw)
 assert(ship.at()[0]>18,'where it was sent '+ship.at())
}
console.log('Thirteen logs in three groups lift, land and stay as one, '+cost.toFixed(1)+' ms a frame')
