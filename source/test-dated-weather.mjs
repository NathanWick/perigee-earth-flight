// Rain, wet ground, soaked-up floods, river rises, snow and ash are layers with dates.
// Watching them, skipping them and reopening the world must agree.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const read=n=>readFileSync('public/'+n+'.js','utf8'),day=86400
const code=['climate','matter','layers','atmosphere'].map(read).join('\n')+'\nreturn globalThis.atmosphere'
function world({calm=false,saved,floods=m,utc=Date.UTC(2025,6,1)}={}){
 const files=new Map(saved?[['perigee.atmosphere.v1',JSON.stringify(saved)]]:[]),sky={utc,speed:1}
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
// Snow and ash. A storm that empties itself over a place at the date it is there.
const winter=Date.UTC(2025,1,20)
function shed(w,x,y){
 const at=w.air.state().time,[e,n]=w.air.wind(x,y,at)
 w.air.emit('tornado',x-e*264,y-n*264,0,860,5,null,at)
}
const water=w=>w.air.state().caps.reduce((n,c)=>n+c.amount,0)
// The same thaw, watched or skipped, and few redraws of the ground.
{
 const runs=[[56*day],Array(56).fill(day),Array(1344).fill(3600),Array(16128).fill(300)].map(steps=>{
  const w=world({calm:true,utc:winter});w.step(1);for(const [i,j] of [[0,0],[1,0],[0,1],[2,2]])shed(w,-3500+i*9000,1200000+j*9000);w.step(1500)
  const fell=water(w),from=m.snowVersion(),half=[];let t=0
  for(const dt of steps){w.step(dt);t+=dt;if(t===45*day)half.push(water(w),m.snowDepth(-3500,1200000))}
  const {totals}=w.air.state();return {fell,half,left:water(w),melt:totals.melt,redraws:m.snowVersion()-from}
 })
 console.log('Eight weeks of thaw in one skip, days, hours and five minutes',runs)
 for(const r of runs){near(r.fell,runs[0].fell,1e-9,'snow');near(r.left,runs[0].left,1e-6,'snow left');near(r.melt,runs[0].melt,1e-6,'melt');assert(r.redraws<60)
  if(r.half.length)for(const k of [0,1])near(r.half[k],runs[1].half[k],1e-6,'snow after 45 days')}
 assert(runs[0].fell>100&&runs[0].melt>100&&runs[1].half[0]<runs[0].fell)
}
// A year's skip leaves no flood from snow that melted months before, snow ends
// even where it always freezes, and a calendar set to summer thaws from then on.
{
 const w=world({calm:true,utc:winter});w.step(1);shed(w,-3500,1200000);w.step(1500);assert(water(w)>0)
 w.step(365*day);assert(!water(w)&&!layer(w,'wave').length)
 const cold=world({calm:true,utc:winter});cold.step(1)
 const north=[...Array(200).keys()].map(i=>-900000+i*9000).find(x=>[-3000,0,3000].every(d=>m.soilAt(x+d,-12600000)>.3));shed(cold,north,-12600000);cold.step(1500);const fell=water(cold);assert(fell>0)
 const until=layer(cold,'snow').map(o=>(o.ends-o.at)/day);console.log('Snow in lasting cold stays',until.map(Math.round),'days');assert(until.every(d=>d>200&&d<=3650))
 cold.step(30*day);assert(water(cold)>.7*fell)
 const set=world({calm:true,utc:winter});set.step(1);shed(set,-3500,1800000);set.step(1500);const lay=water(set);set.step(5*day);near(water(set),lay,.1,'snow in February')
 const before=water(set);set.sky.utc=Date.UTC(2025,6,1);set.step(1);near(water(set),before,.01,'snow on the day the calendar moved');set.step(20*day);assert(!water(set))
}
// Many snowfalls and eruptions all stay, through a save too.
{
 const w=world({calm:true,utc:winter});w.step(1)
 for(let i=0;i<100;i++){shed(w,-400000+(i%10)*42000,4200000+Math.floor(i/10)*42000);w.step(1250)}
 for(let i=0;i<9;i++){w.air.emit('ash',-3500+i*60000,-3500,0,350,5);w.step(2000)}
 const {caps,deposits}=w.air.state();console.log('Patches of snow',caps.length,'and of ash',deposits.length)
 assert(caps.length>64&&deposits.length===108)
 const t=performance.now();for(let i=0;i<200;i++)w.step(.1);const cost=(performance.now()-t)/200;console.log('A step with all of them',cost.toFixed(2),'ms');assert(cost<5)
 w.air.save();const file=JSON.parse(w.files.get('perigee.atmosphere.v1'))
 assert(w.air.valid(file)&&file.caps.length===64&&file.deposits.length===64)
 const again=world({calm:true,saved:file,utc:w.sky.utc}).air.state()
 assert.deepEqual([again.caps.length,again.deposits.length],[caps.length,deposits.length]);near(again.caps.reduce((n,c)=>n+c.amount,0),water(w),1e-9,'snow in the save')
}
// Ash thins out for a week, and rain washes it off sooner.
{
 const w=world({calm:true});w.step(1);w.air.emit('ash',-3500,-3500,0,350,5);w.step(1.5*3600)
 const [p]=w.air.state().deposits,cover=[m.ashCover(p.x,p.y)]
 for(let i=0;i<8;i++){w.step(day);cover.push(m.ashCover(p.x,p.y))}
 console.log('Ash by the day',cover.map(v=>+v.toFixed(2)));cover.forEach((v,i)=>assert(!i||v<=cover[i-1]));assert(cover[0]>0&&cover[6]>0&&cover[6]<.5*cover[0]&&cover[8]===0)
 const wet=world({calm:true});wet.step(1);wet.air.emit('ash',-3500,-3500,0,350,5);wet.step(1.5*3600)
 const [q]=wet.air.state().deposits,dry=q.opacity;shed(wet,q.x,q.y);wet.step(1300);assert(wet.air.state().deposits[0].opacity<.7*dry)
}
// Snow and ash from an older save lie where they lay.
{
 const old=world({calm:true}).air.state();delete old.layers;delete old.visible;old.time=5000
 Object.assign(old,{flows:[],caps:[{x:-3500,y:1200000,z:900,r:80,amount:90,at:3600,buried:{abc:40}}],deposits:[{x:-3500,y:-3500,r:900,at:4000,opacity:.6}]})
 const next=world({calm:true,saved:old,utc:winter});assert(next.air.valid(old));next.step(1e-3)
 const {caps,deposits}=next.air.state();near(caps[0].amount,90,.01,'snow');assert(caps[0].buried.abc===40&&deposits[0].opacity===.6&&m.snowDepth(-3500,1200000)>0&&m.ashCover(-3500,-3500)>.5)
}
console.log('Dated rain, soil, rivers, snow and ash passed')
