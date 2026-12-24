// Rain, wet ground, soaked-up floods and river rises are layers with dates.
// Watching them, skipping them and reopening the world must agree.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const read=n=>readFileSync('public/'+n+'.js','utf8'),day=86400
const code=['climate','layers','atmosphere'].map(read).join('\n')+'\nreturn globalThis.atmosphere'
function world({calm=false,saved,floods=m}={}){
 const files=new Map(saved?[['perigee.atmosphere.v1',JSON.stringify(saved)]]:[]),sky={utc:Date.UTC(2025,6,1),speed:1}
 const air=Function('globalThis','skyTime','skyRules',code)({localStorage:{getItem:k=>files.get(k),setItem:(k,v)=>files.set(k,v)}},sky,{calm})
 return {air,files,sky,step(dt){sky.utc+=dt*1000;air.step(dt,null,floods)}}
}
const layer=(w,k)=>w.air.state().layers[k]||[]
const near=(a,b,part,what)=>assert(Math.abs(a-b)<=part*Math.max(Math.abs(a),Math.abs(b),1e-9),what+': '+a+' and '+b)

// The same ten days, skipped at once and in steps of many sizes.
{
 const runs=[[10*day],Array(10).fill(day),Array(240).fill(3600),Array(2880).fill(300),Array(2000).fill(432)].map(steps=>{
  const w=world();w.step(1);w.air.emit('front',-3500,-3500,0,16500,4,null,1);for(const dt of steps)w.step(dt)
  const {totals,clouds,caps}=w.air.state()
  return {rain:totals.rain,snow:totals.snow,river:totals.river,clouds:clouds.length,damp:layer(w,'damp').length,caps:caps.length,wet:layer(w,'damp').reduce((n,o)=>n+o.wet,0)}
 })
 console.log('Ten days in one skip, days, hours, five minutes and 432 s',runs)
 for(const r of runs)for(const k of Object.keys(r))near(r[k],runs[0][k],.001,k)
 assert(runs[0].rain>0&&runs[0].damp>0)
}
// A year costs little, and one year or ten leave the same kind of sky.
{
 const w=world();w.step(1);const t=performance.now();w.step(365*day);const took=performance.now()-t
 console.log('A year skipped in',Math.round(took),'ms');assert(took<1500)
 assert(w.air.state().clouds.length>5&&w.air.valid(w.air.state()))
}
// Rain over a river passes downstream as a wave: later, longer and lower.
{
 const w=world({calm:true}),[x,y]=[-18037,13617];w.step(1)
 const at=w.air.state().time,[e,n]=w.air.wind(x,y,at)
 w.air.emit('tornado',x-e*264,y-n*264,0,860,5,null,at);w.step(300)
 const [o]=layer(w,'wave');assert(o,'the rain reached a river')
 // The storm moves on, so follow this one wave alone along the river.
 const spots=[],seen=new Map();for(let i=-80;i<=80;i++)for(let j=-80;j<=80;j++)spots.push([o.x+i*100,o.y+j*100])
 for(let age=0;age<1500;age+=15){
  new Float32Array(m.memory.buffer,m.wavePort(),5).set([o.x,o.y,o.r,o.amount,age]);m.publishWaves(1)
  spots.forEach((p,i)=>{const h=m.waveRise(...p),s=seen.get(i)||{d:Math.hypot(p[0]-o.x,p[1]-o.y),top:0,when:0};if(h>s.top){s.top=h;s.when=age;seen.set(i,s)}})
 }
 const list=[...seen.values()].sort((a,b)=>a.d-b.d),close=list[0],far=list.at(-1)
 console.log('One wave, at the inlet and far down',{places:list.length,close,far})
 assert(far.d>3000&&far.when>close.when+30&&far.top<close.top*.97&&far.top>0)
 w.step(3600);assert(!layer(w,'wave').length&&spots.every(p=>!m.waveRise(...p)),'then the river is itself again')
}
// Eighty storms leave eighty wet places.
{
 const w=world({calm:true});w.step(1);let n=0
 for(let i=0;i<400&&n<80;i++){
  const x=-60000+(i%20)*42000,y=-900000+Math.floor(i/20)*42000
  if(m.soilAt(x,y)<.3)continue
  const at=w.air.state().time,[e,v]=w.air.wind(x,y,at);w.air.emit('front',x-e*800,y-v*800,0,9000,4,null,at);n++;w.step(1750)
 }
 console.log('Wet places after',n,'storms:',layer(w,'damp').length);assert(layer(w,'damp').length>=70)
}
// Two floods far apart each get their own rain, on the same dates either way.
{
 const spots=[[0,0],[400000,-600000]],rain=long=>{
  let drunk=0,spot=0;const view=new Float64Array(m.memory.buffer,m.floodLeaving(),3).byteOffset
  const world2=Object.create(m)
  Object.defineProperty(world2,'floodAbsorbed',{value:()=>drunk});Object.defineProperty(world2,'floodLeaving',{value:()=>0})
  Object.defineProperty(world2,'floodSoaking',{value:()=>{new Float64Array(m.memory.buffer,view,4).set([1,0,...spots[spot]]);return view}})
  const w=world({floods:world2});w.step(1);const born=new Map()
  const go=dt=>{w.step(dt);for(const c of w.air.state().clouds)if(c.source==='soil')born.set(c.id,[c.x0,c.y0,c.start,c.mass])}
  drunk+=900;go(10);spot=1;drunk+=900;go(10);go(600)
  if(long)go(6*3600);else for(let i=0;i<2160;i++)go(10)
  return {born:[...born.values()],rain:w.air.state().totals.rain,left:layer(w,'spring').length}
 }
 const watched=rain(false),skipped=rain(true)
 console.log('Two floods',{clouds:watched.born.length,watched:watched.rain,skipped:skipped.rain})
 for(const p of spots)assert(watched.born.some(b=>Math.hypot(b[0]-p[0],b[1]-p[1])<10),'a cloud over each flood')
 near(watched.rain,skipped.rain,.001,'rain from the ground');assert(!watched.left&&!skipped.left)
}
// A world from before the layers opens with what it had.
{
 const w=world({calm:true});w.step(1);const old=w.air.state();delete old.layers;delete old.visible
 Object.assign(old,{flows:[{x:-18037,y:13617,r:30,amount:200,start:old.time}],showers:[{x:-3500,y:-3500,r:4000,wet:.8,at:old.time,lasts:129600}],soils:{1:{water:400,vapour:20,x:10,y:20}}})
 assert(w.air.valid(old));const next=world({calm:true,saved:old});next.step(1e-3)
 const l=next.air.state().layers;assert.deepEqual([l.damp.length,l.wave.length,l.spring.length],[1,1,1])
 assert(m.rootWetness(-3500,-3500,m.terrainLevel(-3500,-3500))>.5)
 next.air.save();const file=JSON.parse(next.files.get('perigee.atmosphere.v1'));assert(next.air.valid(file)&&!file.showers&&!file.soils)
 const again=world({calm:true,saved:file});again.step(1e-3);assert.deepEqual(again.air.state().layers,l)
 // Nonsense in a file is left out and does not harm the rest.
 file.layers={damp:[{x:0},null,...file.layers.damp],wave:'no',other:[1]}
 const odd=world({calm:true,saved:file});odd.step(1e-3);assert.deepEqual(Object.keys(odd.air.state().layers),['damp'])
}
console.log('Dated rain, soil and rivers passed')
