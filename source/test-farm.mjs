// Run the production vehicle, sculpt brush and garden over the real survey.
// The fixture supplies a straight local chart and captures the save journal.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const source=name=>readFileSync('public/'+name+'.js','utf8')
const {gardenModel,checkGarden}=Function(source('crops')+source('garden').split('globalThis.garden=')[0]+';return {gardenModel,checkGarden}')()
const brush=source('forge')
const tractor=Function('m',source('buggy')+brush.slice(brush.indexOf('function till('),brush.indexOf('// Explicit site preparation'))+`
 const s={body:0,walk:true,x:700,y:0,yaw:0,tilt:0,ship:{},jump:0},
 fieldcraft={},alpine={local:q=>[q.x,q.y],height:q=>m.elevation(q.x,q.y),hydro:()=>m,deflect:(q,x,y)=>[x,y]},
 chartMove=(q,x,y)=>{q.x+=x;q.y+=y},smooth=(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a))),
 surfaceDelta=()=>[0,0,999],notify=()=>{},rendered=[],uuid=()=>String(rendered.length),submit=()=>{},forge={till}
 buggy.toggle('tractor')
 return {s,buggy,rendered,run:(n,forward)=>{for(let i=0;i<n;i++)buggy.drive(s,1/120,{forward})}}
`)
m.worldStreams(1);m.liveFlow(1)
const {s,buggy,rendered,run}=tractor(m)
run(100,0);buggy.plow();run(100,0)
assert.equal(rendered.length,0,'stationary')
run(600,1)
const edits=rendered.length,grade=s.rover.grade/100
assert(edits>10)
buggy.plow();run(150,1)
assert.equal(rendered.length,edits,'raised')
function field(){
 for(let j=0;j<15;j++){
  for(let i=697;i<=703;i++){
   assert(m.tilled(i,j),'missing row '+[i,j])
   assert(Math.abs(m.terrainLevel(i,j)-grade)<.007,'grade drift')
  }
  assert(!m.tilled(704,j),'overflow outside blade')
 }
}
field()
const repeat=tractor(m)
repeat.buggy.plow();repeat.run(600,1);field()
for(const [,x,y,z,kind] of rendered)assert.equal(m.edit(x,y,z,kind),0,'repeated pass recut soil')
// A stroke over finished soil must leave the surveyed land elsewhere alone.
// Losing that survey made every plow stroke redraw all the ground in view.
{
 const land=()=>{let z=0;for(let j=0;j<90;j++)for(let i=0;i<90;i++)z+=m.terrainLevel(1480+i,-2800+j);return z}
 const [,x,y,z,kind]=rendered[0],timed=before=>Math.min(...Array.from({length:7},()=>{before();const t=performance.now();land();return performance.now()-t}))
 // A hoed square starts from a settled survey.
 assert(m.edit(990,390,-51200001,19))
 const level=land(),known=timed(()=>{}),stroke=timed(()=>assert.equal(m.edit(x,y,z,kind),0))
 assert.equal(land(),level)
 assert(stroke<known*2.5,`empty stroke resurveyed the land: ${stroke.toFixed(2)} ms against ${known.toFixed(2)} ms`)
}
// A hand stroke prepares exactly one cell with no tractor grading.
const hoeTest=Function('m',brush.slice(brush.indexOf('function till('),brush.indexOf('// Explicit site preparation'))+`
 const fieldcraft={},rendered=[],uuid=()=>String(rendered.length),submit=()=>{}
 return {till,rendered}
`)(m)
const before=m.terrainLevel(723,47)
assert(hoeTest.till(723.97,47.1))
assert(!hoeTest.till(723.08,47.5))
assert(m.tilled(723,47)&&!m.tilled(724,47))
assert.equal(m.terrainLevel(723,47),before)
const farm=gardenModel(m)
assert(farm.plant(700,7,0),'tilled ground must accept seeds')
const legacy={days:0,plots:[],basket:[4,5,6]}
checkGarden(legacy)
const more=gardenModel(m,legacy)
assert.equal(more.basket.length,30)
assert.deepEqual(more.basket.slice(0,3),legacy.basket)
for(let i=0;i<24;i++)assert(more.plant(700+i*.25,7,i))
const all=more.snapshot();checkGarden(all)
assert.deepEqual(gardenModel(m,all).snapshot(),all)
assert.throws(()=>checkGarden({...all,basket:legacy.basket}))
// Previously the entire world stopped accepting seeds after 256 beds.
const filled=(n,picked=false)=>({...all,plots:Array.from({length:n},(_,i)=>({...all.plots[0],x:i%64,y:-30-Math.floor(i/64),picked}))})
const loaded=gardenModel(m,filled(256))
assert(loaded.plant(700,7,1))
checkGarden(loaded.snapshot())
assert.equal(loaded.plots.length,257)
assert.equal(m.cropCapacity(),4096)
const packed=gardenModel(m,filled(m.cropCapacity()))
assert(!packed.plant(700,7,1))
packed.plots[100].picked=true
assert(packed.plant(700,7,1))
assert.equal(packed.plots.length,m.cropCapacity())
assert(!packed.find(36,-31))
checkGarden(packed.snapshot())
assert.deepEqual(gardenModel(m,packed.snapshot()).snapshot(),packed.snapshot())
assert.throws(()=>checkGarden(filled(m.cropCapacity()+1)))
const wild=new Float32Array(m.memory.buffer,m.rootSites(0,10,1),1+768*8)
assert(Array.from({length:wild[0]},(_,i)=>wild[1+i*8]).includes(0))
const wet=farm.plant(-3581,0,0)
assert(wet&&wet.wet>.7)
assert(m.rootWetness(-3577,0,m.terrainLevel(-3577,0))>.4)
assert(m.rootWetness(-3573,0,m.terrainLevel(-3573,0))<.1)
// Compare identical layouts in uniform soil so the only variable is density.
{
 const soil={terrainLevel:()=>0,waterDepth:()=>0,soilAt:()=>1,modified:()=>0,shaftAt:()=>0,rootWetness:()=>.58}
 function row(type,d=.22,n=2,neighbor=type){
  const g=gardenModel(soil)
  for(const [x,y] of [[-d,0],[d,0],[0,-d],[0,d]].slice(0,n))assert(g.plant(x,y,neighbor))
  const preview=g.rootSpace(0,0,null,type)
  const center=g.plant(0,0,type)
  assert.deepEqual(g.rootSpace(0,0,center),preview,'seed preview agrees with planted bed')
  return {g,center,...preview}
 }
 const single=row(0,.22,0),loose=row(0),tight=row(0,.22,4),closer=row(0,.15,4)
 assert.equal(loose.count,2)
 assert.equal(loose.share,1,'overlapping radish rows tolerate two neighbors')
 assert(tight.share<1&&closer.share<tight.share,'number and proximity both matter')
 assert.equal(row(0,2*loose.radius).count,0,'touching the boundary is harmless')
 assert(row(15).share<tight.share,'pumpkins need more room at the same spacing')
 assert(row(0,.22,1,1).share<row(0,.22,1,7).share,'tomatoes draw more than onions')
 assert(row(15,1.15,4).share<1,'wide roots extend beyond the old fixed spacing')
 for(let type=0;type<30;type++){
  const pair=row(type,.12,4)
  assert(pair.radius>0&&pair.share>0&&pair.share<1,pair.g.crops[type][0])
 }
 for(const {g} of [single,loose,tight])g.advance(10)
 assert.equal(single.center.wet,loose.center.wet)
 assert.equal(single.center.g,loose.center.g)
 assert(tight.center.wet<loose.center.wet&&tight.center.g<loose.center.g)
 // One plot is grazed while another returns from an undo. Count is unchanged.
 const swap=row(0,.22,1,1),other=swap.g.plant(4,0,1)
 const far=swap.g.plant(12,0,15),before=swap.g.rootSpace(12,0,far)
 other.picked=true
 assert(swap.g.competition(0,0,swap.center)>0)
 other.picked=false;swap.g.plots[0].picked=true
 assert.equal(swap.g.competition(0,0,swap.center),0)
 assert.equal(swap.g.rootSpace(12,0,far),before,'unchanged cells keep cached measurements')
 const added=swap.g.plant(11.7,0,15)
 assert(swap.g.competition(12,0,far)>0,'planting updates the adjacent cell')
 added.g=1;assert(swap.g.harvest(added))
 assert.equal(swap.g.competition(12,0,far),0)
}
// Plant all three crops inside one metre on the real irrigated bank.
const bed=gardenModel(m)
const trio=[0,-.22,-.44].map((y,i)=>bed.plant(-3581,y,i))
assert(trio.every(Boolean),'close planting must not snap to the first seed')
assert.equal(bed.find(-3581,-.21),trio[1])
assert.equal(bed.plant(-3581,0,0),false,'direct hits inspect the existing crop')
assert.equal(bed.competition(-3579,0),0)
assert.equal(bed.plant(-3581,.22,1),false,"underwater remains protected")
assert.equal(bed.plant(-3581,NaN,1),false)
const closeSave=JSON.parse(JSON.stringify(bed.snapshot()))
checkGarden(closeSave)
const closeReload=gardenModel(m,closeSave)
bed.advance(10)
for(let i=0;i<10;i++)closeReload.advance(1)
assert.deepEqual(closeReload.snapshot(),bed.snapshot(),'same competition after save and daily advances')
farm.advance(10)
assert(trio[0].wet<wet.wet&&trio[0].g<wet.g,'shared water must affect root moisture and growth')
trio[1].picked=true
trio[2].issue=5
bed.advance(10)
assert(trio[0].wet>wet.wet*.9,'harvested or dead neighbours release water')
const saved=JSON.parse(JSON.stringify(farm.snapshot()))
checkGarden(saved)
assert.throws(()=>checkGarden({...saved,days:NaN}))
m.resetWorld();m.seedVillage();m.liveFlow(1)
assert(!m.tilled(700,7))
const [,hx,hy,hz,hm]=hoeTest.rendered[0]
assert(m.edit(hx,hy,hz,hm)&&m.tilled(hx,hy))
assert.equal(m.terrainLevel(hx,hy),before)
for(const [,x,y,z,kind] of rendered)assert(m.edit(x,y,z,kind))
field()
const restored=gardenModel(m,saved)
for(let i=0;i<20;i++)restored.advance(1)
farm.advance(20)
assert.deepEqual(restored.snapshot(),farm.snapshot())
assert.equal(farm.stage(wet),5)
assert.equal(farm.plots[0].issue,5,'dry seedlings fail')
assert.equal(farm.plots[0].cause,'Drought')
assert.equal(restored.plots[0].cause,'Drought')
assert(farm.harvest(wet)>0)
assert.equal(farm.harvest(wet),0)
restored.advance(15)
assert.equal(restored.harvest(restored.plots[1]),0,'missed harvest')
assert(m.pourWater(700,7,100))
for(let i=0;i<10;i++)m.flowStep(.1)
assert(m.tilled(700,7))
assert(m.rootWetness(700,7,grade)>.2,'irrigation reaches worked soil')
// The old 35 cm label referred to depth. Narrow laser widths must
// change the real edit footprint and its preview without moving the rim.
for(const width of [1,2]){
 const x=700,y=50+width*8,tag=-100000-width
 const z=m.terrainLevel(x,y),rim=m.terrainLevel(x+width,y)
 assert.equal(m.digSurface(x,y,tag,23),width*2+1)
 assert(m.edit(x,y,tag,23))
 assert(m.terrainLevel(x,y)<z-1)
 assert.equal(m.terrainLevel(x+width,y),rim)
 assert(m.edit(x,y,tag,20))
 assert(Math.abs(m.terrainLevel(x,y)-z)<.001)
}
console.log('Tractor, repeat grade, replay, watering and growth passed', {grade,edits})

// Exercise the same held-tool panel, projection and dial in both views.
// Collect the drawn root strokes, independent of fonts and antialiasing.
{
 const nodes={},attr=()=>({
  parentNode:{insertBefore(){}},classList:{add(){}},style:{setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]}},
  getAttribute(k){return this[k]},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},
  click(){this.onclick()},append(){}
 })
 const $=id=>nodes[id]??Object.values(nodes).find(n=>n.id===id)??(nodes[id]=attr()),s={walk:true,time:1,tilt:0,yaw:0,third:true}
 const strokes=[],noop=()=>{},gradient=()=>({addColorStop:noop})
 const ctx=new Proxy({
  createRadialGradient:gradient,createLinearGradient:gradient,
  stroke(){strokes.push(this.strokeStyle)}
 },{get:(o,k)=>o[k]??noop})
 const tilled=[]
 const fieldcraft={releaseAxe:noop,inspect:()=>({i:-3581,j:0,z:m.terrainLevel(-3581,0)})}
 const setup=Function('m','$','ctx','s','fieldcraft','noop','globalThis','forge','trailSound',`
  const skyTime={utc:Date.UTC(2020,0,1),speed:1,set(ms){this.utc=ms}}
  const room=false,panel=false,document={createElement:tag=>tag==='canvas'?{getContext:()=>ctx}:$(Math.random())},W=1120,H=700,notify=noop,trail={stopBeam:noop},giants={}
  const alpine={hydro:()=>m,local:()=>[-3581,-2],height:()=>m.terrainLevel(-3581,0)}
  const pointInView=(p,x,y,z)=>[560+100*x,140-100*z,100]
  ${source('action-dial')}
  ${source('crops')}
  ${source('garden')}
  return globalThis.garden
 `)
 const hoe=setup(m,$,ctx,s,fieldcraft,noop,{}, {till:(x,y)=>{tilled.push([x,y]);return hoeTest.till(x,y)}},noop)
 hoe.onFoot()
 hoe.onFoot(true);assert(hoe.sowing,'cycling Hoe → Seeds must equip the packet immediately')
 hoe.onFoot(false);assert(!hoe.sowing)
 const hands=new Float32Array(256)
 hoe.hands(hands);assert.equal(hands[250],-1)
 assert.equal(s.tilt,0,'equipping the hoe should keep the camera still')
 assert(s.third,'equipping the hoe must keep third person')
 const paint=save=>{
  hoe.restore(save);hoe.update(0)
  strokes.length=0
  assert(hoe.soilLayer({walk:true,h:1.7,fov:1},1120,700))
  assert.match($('rootMeter').textContent,/^1 m deep/)
  return strokes.filter(c=>c==='#ffecbc'||c==='#ff6358')
 }
 const pair=structuredClone(closeSave)
 pair.plots.length=2
 for(const p of pair.plots){p.type=0;p.g=1}
 assert(!paint(pair).includes('#ff6358'),'tolerated overlap should not draw a red warning')
 assert(strokes.includes('#bcffba'))
 assert.match($('farmStatus').textContent,/1 neighbor · Room to grow/)
 pair.plots.shift()
 hoe.seeds()[15].choose()
 paint(pair)
 assert(strokes.includes('#ff8277'),'aim ring uses the selected pumpkin footprint')
 assert.match($('farmStatus').textContent,/Water share/)
 hoe.seeds()[0].choose()
 paint(pair)
 assert(strokes.includes('#bcffba'),'the same site fits a radish')
 $('farmTill').click()
 const plants=structuredClone(closeSave)
 assert.equal(paint(plants).length,0,'fresh seeds have no visible roots')
 for(const p of plants.plots)p.g=.08
 const young=paint(plants).length
 assert(young>0)
 for(const p of plants.plots)p.g=.88
 const mature=paint(plants)
 assert(mature.length>young&&mature.includes('#ff6358'),'shared branches grow into view')
 assert.deepEqual(paint(structuredClone(plants)),mature,'stable root view after reload')
 plants.plots[0].picked=true;plants.plots[1].issue=5
 assert(!paint(plants).includes('#ff6358'),'dead and harvested roots no longer overlap')
 $('farmSeeds').click()
 assert.match($('packetPage').textContent,/Seeds/)
 assert.equal($('seedTomato').hidden,true)
 // Open the vegetable category with the stick, then let it return to centre.
 for(let i=0;i<15;i++)hoe.pad([],.866,-.5,.06)
 assert.match($('packetPage').textContent,/Veggies/)
 hoe.pad([],0,0,.01)
 for(let i=0;i<7;i++)hoe.pad([],0,-1,.06)
 assert(parseFloat($('seedTomato').style['--progress'])>0)
 hoe.pad([],0,0,.01)
 assert.equal($('seedTomato').style['--progress'],undefined,'release cancels')
 for(let i=0;i<15;i++)hoe.pad([],0,-1,.06)
 hoe.update(0)
 assert.equal($('seedTomato')['aria-pressed'],'true')
 assert.equal($('farmPlant').textContent,'Tomato')
 hoe.hands(hands);assert.equal(hands[250],1,'tomato seeds match the packet')
 assert.equal(hoe.seeds().length,30)
 s.wings=true
 hoe.update(0)
 assert(hoe.walking,'flight keeps the hoe equipped')
 $('farmSeeds').click()
 $('seedsRoots').click()
 assert.match($('packetPage').textContent,/Roots/)
 assert(hoe.back());assert.equal($('packetPage').textContent,'Seeds');assert(hoe.back())
 const start=hoe.days
 hoe.leave()
 hoe.clock('month')
 assert.equal(hoe.days,start+30)
 hoe.clock('clockStop')
 s.third=false;hoe.onFoot();hoe.update(2);hoe.leave()
 assert.equal(hoe.days,start+30,'tool changes must preserve calendar pace')
 hoe.clock('clockRush');hoe.elapse(1);hoe.clock('clockNormal')
 assert.equal(hoe.days,start+31)
 assert(hoe.activeRate('clockNormal'))
 hoe.clock('decade')
 assert.equal(hoe.days,start+31,'the long jump requires confirmation')
 hoe.clock('decade')
 assert(Math.abs(hoe.days-start-31-3652.425)<.0001)
 assert(!s.third,'first person stays first person')
 let col=745
 fieldcraft.inspect=()=>({i:col,j:47,z:m.terrainLevel(col,47)})
 hoe.onFoot();$('farmTill').click();hoe.update(0)
 hoe.groundPad({7:true},false,0,0,0)
 assert.equal(tilled.length,5,'wider cross of adjacent soil')
 col++;s.time+=.5;hoe.update(.5)
 assert.equal(tilled.length,8,'hold extends strip without reworking old cells')
 hoe.release('pad');col++;s.time+=.5;hoe.update(.5)
 assert.equal(tilled.length,8,'release ends tilling')
 hoe.seeds()[15].choose();hoe.update(0);hoe.hands(hands)
 assert.equal(hands[250],15)
 assert.equal(hands[249],1,'selecting the packet does not plant')
 hoe.press('key');hoe.release('key')
 const placed=hoe.snapshot().plots.at(-1)
 assert.equal(placed.type,15)
 assert.equal(placed.x,col)
 col+=2;s.time+=.2;hoe.update(.2);hoe.hands(hands)
 assert(hands[249]>.4&&hands[249]<.5,'sowing stroke despite moving aim')
 s.time+=.3;hoe.update(.3);hoe.hands(hands)
 assert.equal(hands[249],1)
 assert.equal(hoe.snapshot().plots.at(-1).x,placed.x)
 $('farmTill').click();hoe.hands(hands)
 assert.equal(hands[250],-1,'switch back to the hoe with an empty palm')
 hoe.leave()
 console.log('Hoe cameras, seed dial, world time, root growth, overlap, cleanup and replay passed')
}

// Exercise the CPU depth buffer with a non-word-aligned viewport. The
// foreground tool must occlude the survey even on a reused background.
{
 m.resetWorld()
 const c=new Float32Array(m.memory.buffer,m.config(),256)
 const w=421,h=283,n=w*h,A=Math.cos(.72),B=Math.sin(.72)
 c.fill(0);c.set([0,-36,1.72,3,0,0,1.2,1,0,0,0,B,A,0,A,-B])
 c[20]=c[128]=c[170]=c[174]=c[144]=1;c[21]=m.terrainLevel(0,-36)
 c[173]=.28;c[177]=.6;c[178]=.8;c[248]=15;c[249]=1;c[250]=-1
 m.hoeLift(1,1)
 const actor=new Float32Array(m.memory.buffer,m.playerPose(),41)
 actor.fill(0);actor[0]=1
 const bits=new Uint32Array(m.memory.buffer,m.soilView(1),Math.ceil(n/32))
 for(const at of [0,.005]){
  c[0]=at
  m.render(w,h,0,0)
  const pixels=new Uint32Array(m.memory.buffer,m.framebuffer(),n)
  const depth=new Float32Array(m.memory.buffer,m.eventDepth(),n)
  let land=0,close=0,overlap=0
  for(let i=0;i<n;i++){
   const marked=bits[i>>5]>>>(i&31)&1
   if(marked){land++;assert(depth[i]>0);assert.equal(pixels[i]>>>24,255)}
   if(depth[i]>1.3){close++;overlap+=marked}
  }
  assert(land>5000&&close>100&&overlap===0,JSON.stringify({land,close,overlap}))
 }
 m.soilView(0)
 // The planted hand has to match the character's right hand, cast
 // toward the reticle, then return. Use depth to isolate the glove.
 c[250]=1
 m.seedAim(0,2,c[21])
 const handAt=t=>{
  c[249]=t
  m.render(w,h,0,0)
  const depth=new Float32Array(m.memory.buffer,m.eventDepth(),n)
  let count=0,x=0,y=0
  for(let i=0;i<n;i++)if(depth[i]>1.3){count++;x+=i%w;y+=Math.floor(i/w)}
  assert(count>100)
  return [x/count,y/count]
 }
 const idle=handAt(0),wind=handAt(.15),release=handAt(.31),back=handAt(1)
 assert(idle[0]>w*.6&&wind[0]>idle[0]&&release[0]<idle[0]-8&&release[0]>w/2,
  JSON.stringify({idle,wind,release,back}))
 assert.deepEqual(back,idle,'seed hand returns after the flick')
 console.log('Hands and tools occlude soil on fresh and cached terrain')
}
