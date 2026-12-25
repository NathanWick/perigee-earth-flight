// Two players in one private room, each in their own browser profile, against
// a running local game with the co-op tables in place (HANDOFF, Run locally):
// node source/test-coop-play.mjs [http://127.0.0.1:3000] [screenshot directory]
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const base=(process.argv[2]||'http://127.0.0.1:3000').replace(/\/$/,''),shots=process.argv[3]
assert(!/nomanscraft/.test(base),'never play a test on the live site')
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio',
 '--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
const errors=[],refused=[]
const enter=async name=>{
 const page=await (await browser.newContext({viewport:{width:640,height:400}})).newPage()
 page.on('pageerror',e=>errors.push(name+': '+e))
 page.on('response',r=>{if(r.url().includes('/api/crew')&&r.status()===400)refused.push(name)})
 await page.goto(base+'/',{waitUntil:'domcontentloaded',timeout:90000})
 await page.waitForFunction("typeof started!=='undefined'&&started",null,{timeout:120000})
 await page.evaluate(()=>{
  openPanel('');paused=false;hidden=true;fieldcraft.travel('')
  window.go=(x,y,yaw=0,tilt=.1)=>{
   setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0)
   Object.assign(s,{feet:alpine.hydro().terrainLevel(x,y),jump:0,yaw,tilt,third:false,falling:false})
  }
  window.friend=()=>[...peers.values()][0]?.a
  window.rigs=()=>{const m=alpine.hydro(),d=new Float32Array(m.memory.buffer,m.parkedRigs(),325);return Array.from({length:d[0]},(_,i)=>[d[2+27*i],d[3+27*i]])}
 })
 return page
}
const [a,b]=await Promise.all(['a','b'].map(enter)),both=f=>Promise.all([a.evaluate(f),b.evaluate(f)])
const until=(p,f,arg)=>p.waitForFunction(f,arg,{timeout:15000,polling:100})
const shot=async name=>{if(shots)await b.screenshot({path:shots+'/'+name+'.png'})}
const beside=async(name,back=3)=>{
 await b.evaluate(k=>{const [x,y]=alpine.local({lat:friend()[1],lon:friend()[2]});go(x-k,y,Math.PI/2)},back)
 if(shots){await b.waitForTimeout(700);await shot(name)}
}
try{
 const key=await a.evaluate(()=>{$('host').click();return room})
 await until(a,'joined')
 await b.evaluate(k=>startRoom(k,true),key);await until(b,'joined&&peers.size===1');await until(a,'peers.size===1')
 await a.evaluate(()=>{go(-40,-60);s.climate=1;roomSky.change('sky')});await b.evaluate(()=>go(-48,-60,Math.PI/2))

 // A parked vehicle stands in both worlds, and either player can take it.
 await a.evaluate(()=>{buggy.toggle('buggy');buggy.toggle()})
 await until(b,'rigs().length===1')
 await shot('parked')
 await b.evaluate(()=>go(-43,-60,Math.PI/2));await b.waitForTimeout(300)
 assert(await b.evaluate(()=>buggy.toggle()),'a friend boards it')
 await until(a,'rigs().length===0&&friend()[22]')
 assert.equal(await b.evaluate(()=>rigs().length),0,'no copy stays behind')
 await b.evaluate(()=>{keys.KeyW=1});await b.waitForTimeout(1200);await b.evaluate(()=>{keys={};buggy.toggle()})
 await until(b,'!buggy.standing().some(c=>c[2][14]>.05)');await a.waitForTimeout(900)
 const [p,q]=(await both(()=>rigs())).map(r=>r[0]);assert(p&&q&&Math.hypot(p[0]-q[0],p[1]-q[1])<.1,'it stands where it was left')
 // Both climb in at once: the room decides, and nobody drives a copy.
 await both(()=>{const [x,y]=rigs()[0];go(x-3,y,Math.PI/2)});await a.waitForTimeout(300)
 await both(()=>{buggy.toggle()});await a.waitForTimeout(2000)
 assert.equal((await both(()=>+!!s.rover)).reduce((n,v)=>n+v),1,'one driver')
 await both(()=>{if(s.rover)buggy.toggle('buggy')});await until(a,'!rigs().length');await until(b,'!rigs().length')

 // How a friend holds their body.
 await a.evaluate(()=>{go(-40,-66);crouch()});await until(b,'friend()[24]?.[0]===1&&friend()[24][1]===1');await beside('crouch')
 await a.evaluate(()=>{crouch();companions.ride({id:424242,type:7,name:'Horse',scale:1.4,color:0,visitor:true})})
 await until(b,'friend()[24]?.[0]===3');await beside('ride',5)
 const horse=()=>{const m=alpine.hydro(),d=new Float32Array(m.memory.buffer,m.petBuffer(),640);for(let i=0;i<40;i++)if(d[16*i]+65536*d[16*i+1]===424242)return [d[16*i+3],d[16*i+4]]}
 assert((await both(horse)).every(Boolean),'both see the horse')
 await a.evaluate(()=>companions.dismount());await until(b,'!friend()[24]');await a.waitForTimeout(600)
 const [m,n]=await both(horse);assert(m&&n&&Math.hypot(m[0]-n[0],m[1]-n[1])<2.5,'it stays where the rider got off')

 // What one marks the other sees, and it follows whatever it was put on.
 await b.evaluate(()=>{go(-40,-60);buggy.toggle('buggy');buggy.toggle();go(-47,-60,Math.PI/2,.12)});await a.evaluate(()=>go(-44,-66,.6));await b.waitForTimeout(700)
 const put=await b.evaluate(()=>waymarks.mark());assert.equal(put?.kind,'vehicle',JSON.stringify(put))
 await until(a,'waymarks.list().some(m=>m.by&&m.name==="Vehicle")')
 const mark=await a.evaluate(()=>waymarks.list()[0]);assert(Math.hypot(mark.x-put.x,mark.y-put.y)<.2,'on the same spot')
 assert(/marked a vehicle/.test(await a.evaluate(()=>$('note').textContent)),'and says so once');await a.evaluate(()=>{hidden=false});await a.waitForTimeout(500);if(shots)await a.screenshot({path:shots+'/marker.png'});await a.evaluate(()=>{hidden=true})
 await b.evaluate(()=>{go(-43,-60,Math.PI/2)});await b.waitForTimeout(300);await b.evaluate(()=>{buggy.toggle();keys.KeyW=1});await b.waitForTimeout(1500);await b.evaluate(()=>{keys={}})
 await a.waitForFunction(x=>Math.abs(waymarks.list()[0]?.x-x)>2||Math.abs(waymarks.list()[0]?.y+60)>2,put.x,{timeout:15000})
 await b.evaluate(()=>{waymarks.remove(waymarks.list().find(m=>m.mine).mine)});await until(a,'!waymarks.list().length')
 await b.evaluate(()=>{buggy.toggle('buggy')});await until(a,'!rigs().length')

 // A village door and a crop.
 const door=()=>{const m=alpine.hydro();return new Float32Array(m.memory.buffer,m.doorAt(0),8)[5]}
 await a.evaluate(()=>{const m=alpine.hydro(),d=new Float32Array(m.memory.buffer,m.doorAt(0),8);go(d[0]+.2,d[1]-1.7)});await b.evaluate(()=>go(0,-55));await a.waitForTimeout(400)
 assert.equal(await b.evaluate(door),0);assert((await a.evaluate(()=>villageDoors.press(0))).open)
 await b.waitForTimeout(1200);assert.equal(await b.evaluate(door),1,'the door opened for both')
 await both(()=>go(20,116,0,.6));await a.waitForTimeout(700)
 assert(await a.evaluate(()=>farmland.use()),'a crop within reach');await until(b,'farmland.gaps===1')

 // The two rides that used to end the connection.
 const site=await a.evaluate(()=>{const p=Object.values(ocean.sites)[0];return [p.x,p.y]})
 await a.evaluate(([x,y])=>go(x,y),site);await b.evaluate(([x,y])=>go(x-7,y-3,1.2),site);await a.waitForTimeout(1200)
 await both(()=>{submarine.diveTo()});await until(b,'friend()[22]?.[0]===5');await b.waitForTimeout(600);await shot('submarine')
 await both(()=>{submarine.leave()});await a.waitForTimeout(700)
 await a.evaluate(()=>{buggy.toggle('ski');s.rover.spin=400;keys.KeyW=1});await a.waitForTimeout(2500)
 assert.deepEqual(await a.evaluate(()=>[netState,s.rover.kind,Math.abs(s.rover.spin)<6.3]),['','ski',true])
 assert.deepEqual(refused,[],'the room refused nothing')

 // Time runs up to 4 times as fast for both, their creatures with it.
 {
  const read=()=>[skyTime.speed,liveWorld.now(),livingClock.away],lead=async()=>{const [p,q]=await both(read);return [p,q]}
  await a.evaluate(()=>skyTime.set(skyTime.utc,3600,false));await until(b,'skyTime.speed===4');await until(a,'skyTime.speed===4')
  const [p,q]=await lead();await a.waitForTimeout(3000);const [p1,q1]=await lead()
  assert(p1[1]-p[1]>10&&Math.abs(p1[1]-q1[1])<2,'four times as fast for both: '+[p1[1]-p[1],p1[1]-q1[1]]);assert(!p1[2]&&!q1[2],'nobody leaves the room')
  await b.evaluate(()=>skyTime.set(skyTime.utc,1,false));await until(a,'skyTime.speed===1');await until(b,'skyTime.speed===1');await a.waitForTimeout(700)
  const [p2,q2]=await lead();assert(p2[1]>=p1[1]&&Math.abs(p2[1]-q2[1])<.6,'and together after that: '+(p2[1]-q2[1]));console.log('Clock: 4 times as fast for both')
 }

 // A Titan walks over to one of them, bows, then strikes. The other sees it all.
 await both(()=>{keys={};if(s.rover)buggy.toggle('ski')})
 await a.evaluate(()=>go(5000,8000));await b.evaluate(()=>go(5030,8000));await a.waitForTimeout(800)
 await a.evaluate(()=>liveWorld.post([4,70000901,4550,8800,1.04,-1,0]))
 const titan=()=>{const o=giants.lodger(70000901);return o?.posture&&{t:o.poseTime,x:o.x,y:o.y,yaw:o.yaw,bend:o.posture.bend,errand:o.errand?.kind,start:o.errand?.at,who:o.errand?.who,palm:o.palm&&[o.palm.lower,o.palm.rose,...o.palm.tip],rest:o.palm?.lower+9<o.poseTime,moves:o.moves.map(q=>[q.kind,q.t,...q.to])}}
 const same=async(what)=>{const [p,q]=await both(titan);assert.deepEqual([p.errand,p.start,p.who,p.moves],[q.errand,q.start,q.who,q.moves],what);return [p,q]}
 for(const p of [a,b])await p.waitForFunction(`(${titan})()?.bend>.55`,null,{timeout:120000,polling:200})
 const [bowA,bowB]=await same('both see the same visit')
 assert(Math.hypot(bowA.x-bowB.x,bowA.y-bowB.y)<.01&&Math.abs(bowA.yaw-bowB.yaw)<1e-4,'it stands in the same place')
 await shot('titan-looks')
 // It lays its hand down. One walks on and is lifted, the other sees them go up.
 await a.evaluate(()=>{const [x,y]=alpine.local(s);liveWorld.post([14,70000901,8,x,y,9,0])})
 for(const p of [a,b])await p.waitForFunction(`(${titan})()?.rest`,null,{timeout:120000,polling:200})
 const [handA,handB]=await both(titan);assert.deepEqual(handA.palm,handB.palm,'both see the same hand')
 await a.evaluate(()=>{const o=giants.lodger(70000901),[x,y]=o.palm.tip;s.rover=null;go(x+9*Math.cos(o.yaw),y+9*Math.sin(o.yaw),-Math.PI/2-o.yaw);keys={KeyW:1,ShiftLeft:1}})
 await until(a,'s.climb?.a<150');await a.evaluate(()=>{keys={}})
 await until(b,`(${titan})()?.palm?.[1]!=null`);await b.waitForTimeout(1500);await shot('titan-lifts')
 await a.waitForTimeout(16000)
 const high=await a.evaluate(()=>s.feet-alpine.hydro().terrainLevel(...alpine.local(s))),seen=await b.evaluate(()=>friend()[3])
 assert(high>600,'lifted '+high);console.log('Hand: lifted to',Math.round(high),'friend row',seen)
 await a.evaluate(()=>{giants.leave();s.jump=0;s.falling=false;go(5000,8000)});await a.waitForTimeout(800)
 await a.evaluate(()=>{const o=giants.lodger(70000901),x=o.x+430*Math.cos(o.yaw),y=o.y+430*Math.sin(o.yaw);liveWorld.post([14,70000901,2,x,y,alpine.hydro().terrainLevel(x,y),0])})
 await until(b,`(${titan})()?.moves.length===1`);await same('and the same blow');await b.waitForTimeout(6200);await shot('titan-strikes')
 // One of them takes its place, walks it and strikes. The other sees the same.
 // It may be on its way home by now, a hundred metres a second, so stay by it.
 await until(a,()=>{if(mounts.target()?.kind==='titan')return true;const o=giants.lodger(70000901);go(o.x+150,o.y+120,Math.atan2(-150,-120),-.6)});await a.evaluate(()=>mounts.press())
 await until(a,"mounts.driving&&giants.lodger(70000901).errand?.kind==='ride'");await until(b,"giants.lodger(70000901).errand?.kind==='ride'")
 const from=await b.evaluate(()=>{const o=giants.lodger(70000901);return [o.x,o.y]})
 await a.evaluate(()=>{keys={KeyW:1}});await a.waitForTimeout(9000);for(let i=0;;i++)try{await same('and the same walk for its rider');break}catch(e){if(i>5)throw e;await a.waitForTimeout(300)};await shot('titan-ridden')
 assert(await b.evaluate(f=>{const o=giants.lodger(70000901);return Math.hypot(o.x-f[0],o.y-f[1])},from)>150,'it walks for both')
 await b.evaluate(()=>{const o=giants.lodger(70000901);go(o.x+150,o.y+120,Math.atan2(-150,-120),-.6)});await b.waitForTimeout(1500);await b.evaluate(()=>mounts.press());await b.waitForTimeout(1500)
 assert(!await b.evaluate(()=>mounts.driving),'one rider at a time');assert(!await b.evaluate(()=>s.climb),'the second one stays on the ground')
 await a.evaluate(()=>{keys={}});await a.waitForTimeout(5000);await a.evaluate(()=>mounts.strike('hammer'))
 await until(b,"giants.lodger(70000901).moves.at(-1)?.kind==='hammer'&&giants.lodger(70000901).errand.who!==pilotId")
 await a.evaluate(()=>{mounts.off();giants.leave();s.wings=false;s.jump=0;s.falling=false;go(5000,8000)});await until(b,'giants.lodger(70000901).errand?.free')
 // The city's dragon leaves its square for everybody while one of them rides it.
 await a.evaluate(()=>{const d=civic.dragon;go(d.x,d.y-24);s.feet=d.z});await b.evaluate(()=>{const d=civic.dragon;go(d.x-20,d.y-50,.4);s.feet=d.z})
 await a.waitForTimeout(2500);assert(await b.evaluate(()=>!!alpine.hydro().dragonHere()));await a.evaluate(()=>mounts.press())
 await until(a,"s.riding?.animal.type===139&&s.riding.scale===10");await until(b,'!alpine.hydro().dragonHere()&&friend()?.[24]?.[4]===10');await shot('dragon-ridden')
 await a.evaluate(()=>{keys={};companions.dismount(true);s.wings=false;s.jump=0;s.falling=false;go(5000,8000)})
 await until(b,'!!alpine.hydro().dragonHere()')
 assert.deepEqual(refused,[],'the room takes what a Titan does')

 // A friend's parked ship stands where it was left, and their body is the one
 // their own game would draw.
 await a.evaluate(()=>{keys={};s.rover=null;go(-40,-60);s.climate=1;const t={...s};displace(t,14,0);s.ship={lat:t.lat,lon:t.lon,yaw:.4,altitude:0,body:0}})
 await b.evaluate(()=>{go(-48,-60,Math.PI/2);s.ship={...s.ship,lat:s.lat+60/R}})
 const parked=()=>{const m=alpine.hydro(),c=new Float32Array(m.memory.buffer,m.config(),256),[x,y]=alpine.local(s);return Array.from({length:c[25]},(_,i)=>Array.from(c.subarray(26+6*i,32+6*i))).filter(r=>!r[5]).map(r=>[r[0]+x,r[1]+y,r[3]])}
 await until(b,`(${parked})().some(r=>Math.hypot(r[0]+26,r[1]+60)<1&&Math.abs(r[2]-.4)<.01)`)
 await until(b,'(()=>{const m=alpine.hydro();return new Float32Array(m.memory.buffer,m.crewBodies(),120)[4]>0})()');await shot('ship')

 // Even so, one bad action costs that action and no more.
 await a.evaluate(()=>{keys={};liveWorld.post([12,-9,0]);liveWorld.post([12,1,1])})
 await a.waitForTimeout(400);await until(a,'joined&&!liveWorld.queued()')
 // The other player hears of it at their next check-in.
 await until(b,'new Float32Array(alpine.hydro().memory.buffer,alpine.hydro().doorAt(1),8)[5]===1')
 assert.deepEqual(errors,[])
 console.log('Two players: parked vehicles, one driver at a time, stances, mounts, doors, crops, submarine, jet ski, a Titan, the dragon and recovery passed')
}finally{await browser.close()}
