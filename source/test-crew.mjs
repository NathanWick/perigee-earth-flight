import {DatabaseSync} from 'node:sqlite'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
const db=new DatabaseSync(':memory:')
db.exec(read('drizzle/0000_expeditions.sql','utf8'))
db.exec(read('drizzle/0001_terrain.sql','utf8'))
db.exec(read('drizzle/0002_terrain_time.sql','utf8'))
const env={DB:{
 prepare(q){return {bind(...params){let st=db.prepare(q);return {run(){return {results:st.all(...params)}}}}}},
 batch(list){return list.map(q=>q.run())}
}}
const index=await worker.fetch(new Request('https://test.local/'),env)
const html=await index.text()
// The page names packed files. Their maps say which scripts are in them.
const scripts=[...html.matchAll(/<script src="\.\/([^"]+)"/g)].map(m=>read('dist/client/'+m[1]+'.map','utf8')).join()
assert(scripts.includes('../coop.js')&&scripts.includes('../universe.js'))
for(let match of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g))assert(read('dist/client/'+match[1].split('?')[0]).length)
// A private preview may create a room on the public game. Check both
// browser preflight and reply, and keep unrelated cross-origin calls out.
const preview='https://'+'f'.repeat(32)+'--3000--preview.chatgpt.site'
const cross=(origin,method)=>worker.fetch(new Request('https://test.local/api/crew',{method,
 headers:{origin,'sec-fetch-site':'cross-site','content-type':'application/json'},
 body:method==='POST'?JSON.stringify({room:'6'.repeat(32),pilot:'7'.repeat(32),state:Array(17).fill(0)}):undefined}),env)
for(const method of ['OPTIONS','POST']){
 const ok=await cross(preview,method)
 assert(ok.ok)
 assert.equal(ok.headers.get('access-control-allow-origin'),preview)
 assert.equal(ok.headers.get('access-control-allow-credentials'),null)
 const denied=await cross(preview+'.example.org',method)
 assert(!denied.ok)
 assert.equal(denied.headers.get('access-control-allow-origin'),null)
}
const boot=read('public/flight.js','utf8').split('async function boot(){')[1].split('function prepareFlight')[0]
assert.match(boot,/await alpine\.init\(\)[\s\S]*joinCrewFromLink\(\)[\s\S]*worlds\?\.restore\(\)/)
assert(!read('public/coop.js','utf8').includes('perigeeready'))
const room='1'.repeat(32),alice='a'.repeat(32),bob='b'.repeat(32)
const go=async(pilot,latitude,seen,opts={})=>{
 const r=await worker.fetch(new Request('https://test.local/api/crew',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room,pilot,seen,state:[0,latitude,0,0,0,2,0,0,0,0,0,-1,0,0,0,0,0],...opts})}),env)
 assert.equal(r.status,200)
 return r.json()
}
assert.equal((await go(alice,.1,3)).peers.length,0)
let b=await go(bob,.2,4)
assert.equal(b.peers[0].state[1],.1)
assert.equal(b.seen,7)
await go(alice,.1,1<<25)
assert.equal((await go(bob,.2,1<<21)).seen,7|(1<<25)|(1<<21))
assert.equal((await go(alice,.3,0)).peers[0].state[1],.2)
assert.equal((await go(bob,.4,0)).peers[0].state[1],.3)
assert.equal((await go('c'.repeat(32),.6,0,{room:'2'.repeat(32)})).peers.length,0)
const cabinPets=[[722,73,1.56,'Snap',2,320.5,-69.5,0,.5,5],[716,97,.9,'Needle',1,1,3,.1,.65]]
await go(alice,.3,0,{pets:cabinPets})
assert.deepEqual((await go(bob,.4,0)).peers[0].state[17],cabinPets)
await go(bob,0,0,{leave:true})
assert.equal((await go(alice,.45,0)).peers.length,0)
console.log('Worker /, assets, online join, bidirectional movement, survey merge, room isolation and leave passed')

const op=['4'.repeat(32),3,7,0,2],blast=['5'.repeat(32),4,9,0,8],undo=['6'.repeat(32),blast[0]]
const put=(author,edits=[],after=0,r=room)=>go(author,.4,0,{room:r,edits,author,after})
const first=await put(alice,[op])
assert.deepEqual(first.edits,[op])
assert.deepEqual((await put(alice,[op])).edits,[op])
assert.deepEqual((await put(bob,[blast],first.cursor)).edits,[blast])
assert.deepEqual((await put(alice,[undo])).reject,[undo[0]])
assert.deepEqual((await put(bob,[undo])).edits,[op,blast,undo])
assert.deepEqual((await put(alice,[],0,'b'.repeat(32))).edits,[])
console.log('Terrain replay, idempotence, room isolation, delta sync and undo passed')
const brushes=[9,10,11,12,13,14,20,23,27,31,40,41,42].map((k,i)=>[(i+16).toString(16).repeat(16),-1,2,k===31?51010:0,k])
brushes.push(['03'.repeat(16),21,10,-411555,33],['04'.repeat(16),21,12,-411555,34],['05'.repeat(16),21,10,-411505,35])
brushes.push(['a2'.repeat(16),-131052,64,-35,32],['b2'.repeat(16),-131052,64,50,32])
const sync=await put(alice,brushes)
assert.deepEqual(sync.edits.slice(-brushes.length),brushes)
assert.deepEqual((await put(bob)).edits.slice(-brushes.length),brushes)
console.log('Finishes, sculpting and high-altitude leveling replicated')
const pet=[1101,1,1.19,'Luna',3,-2,8,.25,.8]
await go(alice,0,1<<26,{pets:[pet]})
assert((await go(bob,0,0)).seen&(1<<26))
assert.deepEqual((await go(bob,0,0)).peers.find(p=>p.id===alice).state[17],[pet])
await go(alice,0,0,{pets:[]})
assert.equal((await go(bob,0,0)).peers.find(p=>p.id===alice).state.length,17)
console.log('Companion position, name, collar and release sync passed')
const pod=[27,31,55,80,88,103,136,137,139,143].map(type=>[type+12,type,.9,'Sky',1,7,8,0,.5])
await go(alice,0,0,{pets:pod,wild:[31,53,58,136,137,139,143]})
const latest=await go(bob,0,0)
assert.deepEqual(latest.peers.find(p=>p.id===alice).state[17],pod)
assert.deepEqual(latest.wild.sort((a,b)=>a-b),[31,53,58,136,137,139,143])
const swarm=[-1,...Array.from({length:500},(_,i)=>4294967295-i)]
await go(alice,0,0,{herd:swarm,pets:pod})
const packed=(await go(bob,0,0)).peers.find(p=>p.id===alice).state
assert.deepEqual(packed[18],swarm)
assert.deepEqual(packed[17],pod)
console.log('500 packed followers and personal pets synced together')
const treeOps=[['d'.repeat(32),-10,8,0,50],['e'.repeat(32),-10,4,0,51]]
const grove=await put(alice,treeOps)
assert.deepEqual((await put(bob)).edits.slice(-2),treeOps)
assert.equal((await put(alice,treeOps,grove.cursor)).edits.length,0)
const extinguish=['f'.repeat(32),-10,4,0,52]
await put(bob,[extinguish],grove.cursor)
assert.deepEqual((await put(alice,[],grove.cursor)).edits,[extinguish])
console.log('Felling, campfire and extinguish events replicated once')
const pieces=[['ca'.repeat(16),5,6,2,91],['cb'.repeat(16),5,6,3,95]]
await put(alice,pieces)
assert.deepEqual((await put(bob)).edits.slice(-2),pieces)
console.log('Complementary pieces replicated')
// Different browser clocks must converge on the original server epoch.
const key27='6'.repeat(32),envA={clock:[1780000000000,600,false],sky:[6,5,5.1,90,1]},envB={clock:[1666000000000,1,true],sky:[1,3,23,8,.2]}
const enter=(pilot,environment)=>go(pilot,.33,0,{room:key27,environment})
const hostState=(await enter(alice,envA)).environment
const guestState=(await enter(bob,envB)).environment
assert.deepEqual(hostState,guestState)
assert.deepEqual(guestState.sky.slice(0,5),envA.sky)
const dust=await enter(bob,{...envB,sky:[5,4,3,7,0],skyEdit:true})
assert.deepEqual(dust.environment.clock,hostState.clock)
const returned=await enter(alice,{...envA,clock:[1780000030000,0,false],clockEdit:true})
const late=await enter('c'.repeat(32),envB)
assert.equal(late.environment.clock[1],0)
assert.equal(late.environment.sky[0],5)
assert.deepEqual(returned.environment,late.environment)
assert.equal((await enter(bob,envB)).environment.clock[0],1780000030000)
console.log('Room forecast, late join, independent edits, accelerated and held sky passed')
// Together time goes up to 4 times as fast. The room keeps how far everybody's
// creatures are ahead, whoever changes the speed and however often.
{
 const fast='7'.repeat(32),ask=(pilot,speed,edit,lead)=>go(pilot,.33,0,{room:fast,environment:{...envA,lead,clock:[1780000000000,speed,false],clockEdit:edit}})
 let clock=(await ask(alice,600,false,12)).environment.clock
 assert.deepEqual([clock[1],clock[4]],[4,12],'a room that opens goes on from its first pilot, at 4 times at most')
 await new Promise(r=>setTimeout(r,300))
 const was=clock;clock=(await ask(bob,2,true,9e8)).environment.clock
 assert.equal(clock[1],2);assert(Math.abs(clock[4]-12-3*(clock[3]-was[3])/1000)<1e-6&&clock[4]>12.8,'the lead grew by the time that passed')
 assert.deepEqual((await ask(alice,1,false,0)).environment.clock,clock,'nobody else can move it')
}
// Interleave multiple clients and replay the final hit. One identical
// ordered stream must reach both original clients and a late arrival.
const motionRoom='1b'.repeat(16),rockShot=[0,1,2,12,8,1.72,.55]
const event=(pilot,events=[],eventCursor=0,extra={})=>go(pilot,0,0,{room:motionRoom,eventCursor,events,author:pilot,after:0,environment:{...envA,festive:true},...extra})
const tree=[1,6.18,11.8,7.42,24,0,1,1,6,10,0]
const events=Array.from({length:4},(_,i)=>[(90+i).toString().repeat(16),tree])
const kit=[5,3,0,-.5,1,72],poses=[[3266112943,12,22,1,3,0,1,0]]
const cut=await event(alice,events.slice(0,2),0,{kit,poses})
const cut2=await event(bob,events.slice(2),cut.eventCursor,{environment:{...envB,festive:false}})
assert.deepEqual(cut2.peers[0].state.slice(19),[kit,poses])
const motion=[12,6,-110,0,0]
await event(alice,[],0,{kit,poses:[],motion})
assert.deepEqual((await event(bob)).peers[0].state[21],motion)
const rover=Array(27).fill(0)
rover[0]=2;rover[4]=1;rover[22]=1;rover[25]=1.4
await event(alice,[],0,{kit,poses:[],rover})
assert.deepEqual((await event(bob)).peers[0].state.slice(21),[null,rover])
const coopCode=read('public/coop.js','utf8')
Function('assert',read('public/physics.js','utf8')+'\n'+read('public/universe.js','utf8')+'\n'+
 coopCode.slice(coopCode.indexOf('function flightMotion'),coopCode.indexOf('function crewUI'))+`
for(const coast of [true,false]){
 const a=initial(),b=initial()
 a.coast=coast
 if(!coast)a.vel=fromBasis(enu(unit(a.pos)),[12,6,-110])
 displace(b,2300,-860)
 matchFlight(b,flightMotion(a))
 fly(a,6,{});fly(b,6,{})
 assert.equal(b.coast,coast)
 assert(Math.abs(a.h-b.h)<.001&&Math.abs(a.v-b.v)<.001)
 if(!coast)assert(b.h<START-660)
}`)(assert)
assert(cut2.environment.festive)
assert.equal(cut2.events.length,2)
const shot=[['f9'.repeat(16),rockShot]]
const stump=[events[3][0],6,11,0,50]
const a28=await event(alice,shot,0,{edits:[stump],environment:{...envA,seasonEdit:true,festive:false}})
const b28=await event(bob,shot,0,{edits:[stump]})
assert.equal(a28.events.length,5)
assert.deepEqual(a28.events,b28.events)
assert.deepEqual(b28.edits,[stump])
assert.equal(b28.environment.festive,false)
assert.equal((await event(bob,[],b28.eventCursor)).events.length,0)
assert.deepEqual((await event('77'.repeat(16))).events,b28.events)
assert.equal((await event(alice,[],0,{room:'5a'.repeat(16)})).events.length,0)
console.log('Shared axe strikes, idempotent stump and shot, late-join combat, equipment, close wildlife, seasonal setting and room isolation passed')
const encounter=[
 [4,73333333,2160,800,1.02,Math.PI,0],
 ...[4,5,5,5,6].map(q=>[0,73333333,q,2100,800,1170,.2])
].map((a,i)=>[('a'+i).repeat(16),a])
const begin=await event(alice,encounter.slice(0,2),b28.eventCursor)
const end=await event(bob,encounter.slice(2),begin.eventCursor)
assert.deepEqual(end.events.map(x=>x[3]),encounter.slice(2).map(x=>x[1]))
const replay=await event('78'.repeat(16),[],b28.eventCursor)
assert.deepEqual(replay.events.map(x=>x[3]),encounter.map(x=>x[1]))
console.log('Crew ordered summon, cannon hit, three sword strikes and claim for a late joiner')
const tasks=Array.from({length:9},(_,goal)=>[('c'+goal).repeat(16),[3,goal,21,70]])
await event(alice,tasks,replay.eventCursor)
assert.deepEqual((await event(bob,[],replay.eventCursor)).events.map(e=>e[3]),tasks.map(e=>e[1]))
console.log('All nine objective IDs round-trip between crew members')
await enter(alice,{...envA,calm:true,dayLock:true,dayLockEdit:true,calmEdit:true})
const calm=(await enter(bob,{...envB,dayLock:false,calm:false})).environment
assert(calm.dayLock&&calm.calm)
await enter(bob,{...envB,sky:[8,5,0,0,0],skyEdit:true,calm:false,calmEdit:true})
const yellow=(await enter(alice,envA)).environment
assert.equal(yellow.calm,false)
assert.equal(yellow.dayLock,true)
assert.deepEqual(yellow.sky.slice(0,2),[8,5])
const additional=[['8b'.repeat(16),[5,73,2,3,0,.31,12345]],['8c'.repeat(16),[4,71000123,2000,60,1,0,2]],['8d'.repeat(16),[5,-1,0,0,0,0,12345]]]
await event(alice,additional)
assert.deepEqual((await event(bob)).events.slice(-3).map(x=>x[3]),additional.map(x=>x[1]))
console.log('Crew sky switches, Pee rain, animal spawn and adoption, Beacon passed')
const ride=[['ab3745ae'.repeat(4),[6,5,19,2]],['99838ad9'.repeat(4),[7,71000123]]]
await event(alice,ride)
assert.deepEqual((await event(bob)).events.slice(-2).map(x=>x[3]),ride.map(x=>x[1]))
console.log('Quake and giant hand events received by second pilot')

const wholeStrike=[...tree,1.01,0,1]
await event(alice,[['6e67711f'.repeat(4),wholeStrike]])
assert.deepEqual((await event(bob)).events.at(-1)[3],wholeStrike)
const members=[[612*512+101,1180,24*2097152+742*1024,61],[6,11,1,62],[350,-450,160*16777216+450,63],[11982,-731,221,232],[11983,-732,0,232]]
// Authored post IDs use a sentinel outside the signed 32-bit range.
members.push([-2200000000,2389,155,232])
members.push([0,0,[4,6,300,24,7353386,1000,0,150,0,10,15],234],[12,31,[0,13,32,0,0,0,0,0,0],234],[12,31,[3,0,100,500,5,10,20],234])
members.push([11982,-731,[2,125,1],234],[12,31,[2,125,1,0,0,200],234])
members.push([0,12,[0],235],[41801,37001,[1],235],[3,5,[5,13],235],[3,5,[6,6000,-10000,150,1352,65,117],234])
members.push([12,31,[7,1000,3400,900,45000,200,0,7],234],[12,31,[2,151,2],234])
members.push([-10,-27,[7,1],235],[20100005,22,[8],235],[21100000,311,[2],235])
members.push([-10,-27,[8,0,1],234],[-5,-9,[8,1,0],234],[12,31,[6,13,32],235])
members.push([12,31,[9,7,3,-180,-33820],234])
members.push([12,31,[13,3],234],[12,31,[14,300,100,100],234])
members.push([12,31,[12,21,22,10,10,1500,0,0,-1500,0,0],234])
members.push([12,31,[11,32,10],234],[12,31,[10,42,0,7],234])
members.push([12,31,[27,92,0,24],234],[12,31,[15,150,1,42],234],[12,31,[16,2,1,300],234])
members.push([12,31,[17,1500,0,0,0,0,860],234])
members.push([12,31,[23,1,2,3,4,180,7,3],234],[12,31,[23,1,2,3,4,180,7,4],234],[0,0,[23,1,2,3,4,180,7,5,0x70432a],234])
members.push([12,31,[29,4,150,-3,300],234],[12,31,[29,2,80,30,300],234],[12,31,[30,21,22,3,1,1,0],234])
members.push([12,31,[31,0,10,0,12,31,12,32],234],[12,31,[31,1,-10,1,12,31,12,32],234])
const timberOps=members.map((row,i)=>[('55df92'+i.toString(16).padStart(2,'0')).repeat(4),...row])
for(let i=0;i<timberOps.length;i+=24)await put(alice,timberOps.slice(i,i+24))
assert.deepEqual((await put(bob)).edits.slice(-timberOps.length),timberOps)
console.log('Shared whole-tree strike, settled stem, trimming and building replicated')

// Validated water events are replayable and deduplicated, including
// a late join after a client has already processed the original drop.
{
 const room='ea'.repeat(16),tag='fb'.repeat(16),flow={tag:''}
 const poll=(id,opts={})=>go(id,0,0,{room,author:id,after:0,eventCursor:0,events:[],flow,...opts})
 const drops=Array.from({length:7},(_,i)=>[('d'+i).repeat(16),[9,i,12,19,i%2?0:-8.25,[1,2].includes(i)?600:0]])
 const first=await poll(alice,{events:drops})
 assert.equal(first.flow.owner,alice)
 assert.deepEqual(first.events.map(e=>e[3]),drops.map(e=>e[1]))
 const frame={tag,payload:'QQ==',events:first.eventCursor,after:0}
 await poll(alice,{eventCursor:first.eventCursor,flow:{tag:'',frame}})
 const late=await poll(bob)
 assert.deepEqual(late.flow.frame,frame)
 assert.equal((await poll(bob,{flow:{tag}})).flow.frame,undefined)
 assert.equal((await poll(alice,{events:drops,eventCursor:first.eventCursor})).events.length,0)
 await poll(bob,{eventCursor:first.eventCursor,flow:{tag,frame:{...frame,tag:'ff'.repeat(16)}}})
 assert.deepEqual((await poll(bob)).flow.frame,frame)
 console.log('Crew surface, cave and tin actions, retries, checkpoint ownership and late join passed')
}
{
 const locationRoom={room:'ad'.repeat(16)}
 const hits=[[2,0,32510,5,7,9,4,1],[0,73333333,3,2100,800,1170,.2,2]]
 const messages=hits.map((h,i)=>[('b'+i).repeat(16),h])
 const sent=await event(alice,messages,0,locationRoom)
 const heard=await event(bob,[],0,locationRoom)
 assert.deepEqual(heard.events.map(x=>x[3]),hits)
 assert.deepEqual(heard.events,sent.events)
 console.log('Wildlife and guardian hit locations survive crew replay')
}
// Everything a friend can do reaches the others, and what the room cannot
// read is refused whole, so the client knows to take it out and carry on.
{
 const shared={room:'be'.repeat(16)},kit=[1,0,0,0,0,100]
 const raw=(id,opts)=>worker.fetch(new Request('https://test.local/api/crew',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({...shared,pilot:id,author:id,after:0,seen:0,eventCursor:0,events:[],kit,poses:[],state:[0,.1,0,0,0,2,0,0,0,0,0,-1,0,0,0,0,0],...opts})}),env)
 const ok=async(id,opts)=>{const r=await raw(id,opts);assert.equal(r.status,200,JSON.stringify(opts));return r.json()}
 const seenBy=async()=>(await ok(bob)).peers.find(p=>p.id===alice).state
 const pose=(kind,seat,x=0,y=0,z=0)=>Object.assign(Array(27).fill(0),{0:kind,1:x,2:y,3:z,4:seat})
 // A submarine, and a jet ski whose turbine count was never reset.
 const sub=pose(5,1);sub[10]=1
 await ok(alice,{rover:sub});assert.deepEqual((await seenBy())[22],sub)
 const ski=pose(2,1);ski[9]=48123.5;ski[22]=4
 await ok(alice,{rover:ski});assert.deepEqual((await seenBy())[22],ski)
 const car=(id,flags=0,x=-40)=>[id,flags,pose(2,-1,x,-60,3)]
 await ok(alice,{cars:[car(7),car(4294967295,5,23635042)],stance:[3,.31,2.7,7,1.4,424242]})
 const at=await seenBy()
 assert.equal(at[21],null);assert.equal(at[22],null)
 assert.deepEqual(at[23],[car(7),car(4294967295,5,23635042)]);assert.deepEqual(at[24],[3,.31,2.7,7,1.4,424242])
 await ok(alice);assert.equal((await seenBy()).length,21)
 for(const bad of [{cars:Array(9).fill(car(1))},{cars:[car(0)]},{cars:[car(1,16)]},{cars:[[1,0,pose(5,-1)]]},{cars:[[1,0,pose(2,1)]]},
  {stance:[7,0,0,0,0,0]},{stance:[1,0,0,0,0]},{stance:[3,0,0,144,1,0]},{stance:[1,0,0,0,0,-1]},{rover:pose(3,1)}])assert.equal((await raw(alice,bad)).status,400,JSON.stringify(bad))
 const deeds=[[11,4294967295],[12,3,-1],[13,2147483653],[5,7,23635042,-10,0,.5,424242]]
 await ok(alice,{events:deeds.map((d,i)=>[('e'+i).repeat(16),d])})
 assert.deepEqual((await ok(bob)).events.map(e=>e[3]),deeds)
 for(const [i,d] of [[11,0],[11,1.5],[12,-1,0],[12,2,2],[13,-1],[14,1]].entries())assert.equal((await raw(alice,{events:[[('f'+i).repeat(16),d]]})).status,400,JSON.stringify(d))
 // The deep dive sites lie beyond 16,000 km on the chart.
 const far=[['7a'.repeat(16),23635042,-2439594,-3,40]]
 assert.deepEqual((await ok(alice,{edits:far})).edits,far)
 console.log('Submarines, long rides, standing vehicles, stances, doors, crops and distant digging reach friends')
}
