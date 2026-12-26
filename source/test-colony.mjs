// The families that ship with the game, on the real land and water of the
// engine but without a browser: they build because they want to, the wall holds
// back the stream, a jump ends where small steps end, and a save changes nothing.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const root=new URL('../public/',import.meta.url),land=process.argv[2]
if(land===undefined){
 // Each kind of land needs an engine of its own.
 for(const kind of ['0','1']){const run=spawnSync(process.execPath,[new URL(import.meta.url).pathname,kind],{stdio:'inherit'});assert.equal(run.status,0)}
 process.exit(0)
}
globalThis.naturalLand=land==='1'
const {m}=await import('./earth-fixture.mjs')
let vault=null
globalThis.worldVault={getItem:()=>vault,setItem:(k,v)=>{vault=v}}
for(const f of ['effects','game-check','cast-body','cast-skills','cast-check','weighing','cast-mind','colony','scenes'])(0,eval)(readFileSync(new URL(f+'.js',root),'utf8'))
const DAY=86400,YEAR=365*DAY,copy=v=>JSON.parse(JSON.stringify(v))
let tried=0
for(const file of readdirSync(new URL('casts/',root))){
 const cast=JSON.parse(readFileSync(new URL('casts/'+file,root)))
 if(!cast.things.some(t=>t.kind==='place'))continue
 assert.deepEqual(castCheck.check(cast),[])
 const all=castCheck.complete(cast)
 for(const place of all.places){
  tried++
  m.resetWorld();m.worldStreams(1);m.liveFlow(1)
  const {route,wide,fall}=place.land.brook,mouth=route.at(-1),low=m.terrainLevel(...mouth)
  let length=0;for(let i=1;i<route.length;i++)length+=Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1])
  new Int32Array(m.memory.buffer,m.riverPen(),route.length*2).set(route.flat())
  assert.ok(m.drawRiver(route.length,wide/2,Math.round((low+fall*length)*100),Math.round(low*100)),'the brook has room')
  const F=new Float32Array(m.memory.buffer),found=new Map(),xs=route.map(p=>p[0]),ys=route.map(p=>p[1])
  for(let x=Math.min(...xs)-60;x<Math.max(...xs)+60;x+=6)for(let y=Math.min(...ys)-20;y<Math.max(...ys)+20;y+=6){
   const p=m.woodNear(x,y,m.terrainLevel(x,y))/4
   for(let q=0;q<F[p];q++){const v=p+1+q*16;if(!F[v])found.set(F[v+1]+','+F[v+2],Array.from(F.subarray(v+1,v+7)))}
  }
  const wood=[...found.values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  assert.ok(wood.length>200,'many trees near the brook')
  const env={level:(x,y)=>m.terrainLevel(x,y),depth:(x,y)=>m.waterDepth(x,y),trees:()=>wood,light:t=>Math.max(0,Math.sin((t/DAY*24+3)/24*2*Math.PI))}
  const open=(with_=all.things,saved)=>colony.open(place,with_,env,saved)

  // They weigh their needs: the same family without the wish builds nothing.
  const idle=new Map([...all.things].map(([k,t])=>[k,t.drives?.build?{...t,drives:{...t.drives,build:false}}:t])),still=open(idle)
  still.advance(3*DAY);assert.equal(still.report.dam,0,'without the wish to build there is no dam');assert.equal(still.report.felled,0)

  const c=open(),why=new Set(),seen=new Map()
  let done=0
  for(let h=1;h<=6*24;h++){
   c.advance(h*3600);for(const q of c.members)why.add(q.why)
   // A branch in the dam stays that branch, where it was put.
   for(const p of c.state.pieces)if(p.s===3){const was=seen.get(p.id),now=[p.t,p.n,p.x,p.y,p.z,p.l,p.r].join();if(was)assert.equal(now,was);seen.set(p.id,now)}
   if(!done&&c.report.dam>=.97)done=h
  }
  assert.ok(done>12&&done<4*24,'a dam after one to four days, here '+done+' hours')
  for(const k of ['build','food','rest'])assert.ok(why.has(k),'they also want '+k+': '+[...why])
  assert.ok(c.report.sticks>200&&c.report.lodge>.9&&c.report.felled>10)
  const jump=open();jump.advance(6*DAY);assert.deepEqual(copy(jump.state),copy(c.state),'one jump and small steps end the same')

  // The wall is ground, and the engine's own river fills up behind it.
  const [sx,sy]=c.site,at=d=>c.way.along(c.state.s+d),before=m.terrainLevel(...at(12))
  for(const [x,y,z] of c.core())m.pile(x,y,Math.round(z*100))
  for(let i=0;i<400;i++)m.flowStep(.25)
  const up=at(12),down=at(-14)
  assert.ok(m.waterDepth(...up)>.8,'a deep pool above the dam, here '+m.waterDepth(...up).toFixed(2))
  assert.ok(m.waterDepth(...down)>.05,'and the brook runs on below it')
  assert.ok(m.terrainLevel(...up)-before>.4,'the water has risen')
  assert.ok(m.terrainLevel(...up)-m.terrainLevel(...down)>.5)

  // Kept short in a save, within a centimetre, and carried on from there.
  scenes.live.push({place,colony:c,from:0,low});scenes.save()
  const kept=JSON.parse(vault);assert.ok(scenes.valid(kept)&&vault.length<120000,'a small save, here '+vault.length)
  for(const bad of [{[place.id]:{...kept[place.id],state:{...kept[place.id].state,t:'x'}}},{[place.id]:{from:0,low:0,state:{}}},[]])assert.ok(!scenes.valid(bad),'a broken save is refused')
  const again=open(all.things,scenes.unpack(kept[place.id].state))
  assert.equal(again.state.pieces.length,c.state.pieces.length)
  c.state.pieces.forEach((p,i)=>{const q=again.state.pieces[i];assert.equal(q.id,p.id);for(const k of ['x','y','z','X','Y','Z'])assert.ok(Math.abs(q[k]-p[k])<=.0051)})
  again.advance(20*DAY);assert.ok(again.report.dam>.95&&again.report.family>=2)

  // A hole in the wall is work for them.
  const mid=c.columns.length>>1;c.breach(mid,c.columns[mid].bed);const open_=c.report.dam;assert.ok(open_<.97)
  c.advance(9*DAY);assert.ok(c.report.dam>open_&&c.report.dam>.95,'they mend it')

  // Decades, and never more than a moment of work or a bigger save.
  const t0=performance.now();c.advance(10*YEAR);assert.ok(c.report.dam>.9&&c.report.family>0,'still there after ten years')
  c.advance(90*YEAR);assert.ok(performance.now()-t0<20000)
  assert.ok(c.state.pieces.length<2500&&c.state.trees.length<2000)
  assert.ok(c.report.family>0||c.report.dam<.2,'a dam that nobody keeps up goes back to the river')
  scenes.live.length=0;scenes.live.push({place,colony:c,from:0,low});scenes.save();assert.ok(scenes.valid(JSON.parse(vault)))
  scenes.live.length=0
  console.log(place.name+', '+(land==='1'?'new':'old')+' land: a dam in '+done+' hours, '+c.state.made+' pieces laid in a hundred years')
 }
}
assert.ok(tried,'a place ships with the game')
