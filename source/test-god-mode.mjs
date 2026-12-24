import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const js=name=>readFileSync('public/'+name+'.js','utf8')
// The worker sweeps ground columns from the lower edge up. When
// looking straight down the lower half starts south of the focus.
const renderer=js('world')
const scanStart=Function('mix','smooth',renderer.slice(renderer.indexOf('function scanStart('),renderer.indexOf('function local('))+';return scanStart')((a,b,x)=>a+(b-a)*x,()=>1)
for(const h of [4750,7000,9200]){
 const lens=1.235
 assert(scanStart(h,0,1,lens,h)<=-h*lens*.5)
 assert(scanStart(h,1,0,lens,h)>0)
}
const {openWorldVault,fieldStorage}=Function(js('world-vault')+';return {openWorldVault,fieldStorage}')()
const vault=globalThis.worldVault=openWorldVault(fieldStorage({crypto,localStorage:{getItem:()=>null}}))
await vault.open()
const player={walk:true,feet:m.elevation(415,128),jump:3,lat:0,lon:0,yaw:0,pitch:.4,time:0}
const eye=player.feet
const stub=()=>({children:[],append(b){this.children.push(b)},style:{setProperty(){},removeProperty(){}},removeAttribute(){},classList:{toggle(){},add(){},remove(){}},setAttribute(){},querySelectorAll:()=>[],addEventListener(){}})
const ui=new Map(),$=id=>{if(!ui.has(id))ui.set(id,stub());return ui.get(id)}
$('levelOptions').children=Array.from({length:5},stub)
const alpine={hydro:()=>m,local:q=>q.chart??(q===player?[415,128]:[Math.round(q.lon*6371000),128]),flowStep:dt=>m.flowStep(dt),height:()=>eye}
const forge=Function('s','alpine','$','fieldcraft','document','window',`
 const started=true,room='',paused=false,panel='',R=6371000,HOME_LAT=0,HOME_LON=0,innerHeight=680,innerWidth=1240,H=680,W=1240
 let keys,drag,footTap,flightTap,lastTime
 const smooth=(a,b,x)=>Math.max(0,Math.min(1,(x-a)/(b-a))),mix=(a,b,t)=>a+(b-a)*t
 const earthStudio={surveyCamera:(lat,lon,h,yaw,pitch)=>({lat,lon,h,yaw,pitch,basis:[[1,0],[0,1]]})}
 function view(s){return {...s,h:1.72+s.jump,fov:1.235}}
 function home(){return {walk:true,jump:0}}
 const drawnView=null,flightView=()=>view(s)
 function setGeo(q,lat,lon,yaw){Object.assign(q,{lat,lon,yaw})}
 function chartMove(q,e,n){q.lon+=e/R;q.lat+=n/R}
 function displace(p,e,n){chartMove(p,e,n)}
 function arriveEarth(q){Object.assign(s,q)}
 function draw(){}
 const ctx=new Proxy({
  createRadialGradient:()=>({addColorStop(){}}),
  moveTo(x,y){this.a=[x,y]},lineTo(x,y){this.b=[x,y]},
  stroke(){if(this.strokeStyle==='#f8fffee0')fieldcraft.line=[this.a,this.b]}
 },{get:(o,k)=>o[k]??(()=>{})})
 function toBasis(b,v){return v}
 function pointInView(p,e,n,z){
  const a=Math.cos(p.yaw),b=Math.sin(p.yaw),k=H/(-z*p.fov)
  return [W/2+k*(e*a-n*b),H/2-k*(e*b+n*a),k]
 }
 alpine.sight=alpha=>{
  fieldcraft.line=null
  godMode.overlay(godMode.camera,alpha)
  return fieldcraft.line
 }
 function notify(){}
 function prepareFlight(){}
 function releaseSteering(){}
 function updateAudio(){}
 ${js('forge')}
 ${js('survey')}
 ${js('action-dial')}
 ${js('god')}
 return forge
`)(player,alpine,$,{clear(){},travel(){}},{body:stub(),createElement:stub},stub())
forge.attach(m);m.liveFlow(1)
const run=n=>{for(let j=0;j<2*n;j++)godMode.frame(.05)}
assert(godMode.map());run(29)
assert.equal(godMode.camera.h,1280,'map uses the survey camera after a shorter rise')
const checkSight=alpha=>{
 const [[x,y],[u,v]]=alpine.sight(alpha)
 assert(Math.abs(x-u)<.001&&y-v>=54&&y-v<=84,'Readable north-facing sector')
}
checkSight(1)
godMode.pad([],{6:true},0,0,6);run(55)
assert.equal(godMode.camera.h,11000000)
assert(!godMode.camera.observer)
checkSight(0)
player.yaw=Math.PI/2
const [[x0,y0],[x1,y1]]=alpine.sight(0)
assert(x1-x0>50&&Math.abs(y1-y0)<.01,'East in orbit')
player.yaw=0
$('godSight').onclick();assert.equal(alpine.sight(0),null)
$('godSight').onclick()
$('godBack').onclick();run(44)
for(const sign of [-1,1]){
 player.lat=sign*89.6*Math.PI/180
 godMode.map();run(30)
 assert($('godBar').hidden&&$('godRing').hidden)
 $('godApply').onclick();run(6);assert.equal(forge.history().length,0)
 const p=godMode.camera
 godMode.pad({4:true},{4:true},0,0,.016);run(1)
 assert.equal(godMode.camera.h,p.h);assert.equal(p.lat,godMode.camera.lat)
 assert.equal(godMode.camera.h,p.h);assert(!$('godBar').hidden&&!$('godRing').hidden&&godMode.armed,'the hands come out over the same view')
 $('earthTools').onclick();$('godTools').children[0].onclick();run(1)
 assert(!$('godRing').hidden)
 assert.equal(godMode.camera.chartEast,1)
 assert.equal($('godRing').style.transform,'translate(-50%,-50%) scaleY(1)')
 godMode.pad([],[],0,0,2,.3,-1);run(2)
 assert(godMode.camera.pitch<.58)
 $('godToggle').onclick();run(1)
 assert($('godBar').hidden)
 $('godBack').onclick();run(44)
}
player.lat=0
player.rover={}
assert(godMode.map());run(29)
assert.equal($('godBar').hidden,true)
$('godApply').onclick();run(5)
assert.equal(forge.history().length,0,'vehicle map cannot edit terrain')
$('godBack').onclick();run(44)
delete player.rover
godMode.enter();run(29)
assert.equal(godMode.camera.h,85)
const closePlayer=godMode.camera.observer
assert(closePlayer?.cone&&closePlayer.x===415&&Math.abs(closePlayer.z-eye-1.72-player.jump)<.0001)
godMode.pad({4:true},{4:true},0,0,.016)
$('godWorld').onclick()
godMode.pad({0:true},[],0,0,.016);run(1)
assert.equal(godMode.camera.observer.cone,false)
$('godSight').onclick();run(1)
assert.deepEqual(godMode.camera.observer,closePlayer)
godMode.pad({1:true},[],0,0,.016)
$('godApply').onclick();assert.equal(forge.history().length,0)
godMode.pad([],[],0,0,.016,0,-1)
godMode.pad({0:true},[],0,0,.016)
assert(!$('godTools').hidden)
godMode.pad({0:true},[],0,0,.016)
const target=godMode.camera.lon
godMode.pad([],[],0,0,.8,.75,-1);run(1)
const orbit=godMode.camera
assert(Math.abs(orbit.pitch-(Math.PI/2-.76))<.001&&orbit.yaw>.7,'right stick tilts and turns within the limit')
assert(Math.abs((orbit.lon-target)*6371000+orbit.h*Math.tan(.76)*Math.sin(orbit.yaw))<.02,'tilt keeps cursor over target')
godMode.pad({11:true},[],0,0,.016);run(1)
assert.equal(godMode.camera.pitch,Math.PI/2)
assert.equal(godMode.camera.lon,target)
assert.equal(godMode.camera.yaw,0)
{
 // Held, RB gives the D-pad to Clouds and Fly here and never changes the tool.
 let shown='true'
 $('godClouds').setAttribute=(_,v)=>shown=v
 const tool=$('godSection').textContent,sky=()=>shown,before=sky()
 const chord=()=>{godMode.pad({5:true},{5:true},0,0,.016);godMode.pad({13:true},{5:true,13:true},0,0,.016);godMode.pad([],[],0,0,.016);run(1)}
 chord();assert.notEqual(sky(),before);chord();assert.equal(sky(),before)
 assert.equal($('godSection').textContent,tool)
 assert.deepEqual(['godFly','godClouds'].map(godMode.button),['RB + ↑','RB + ↓'])
}
const original=m.terrainLevel(0,128)
godMode.pad({7:true},{7:true},0,0,.016);run(8);godMode.pad([],[],0,0,.016);run(1)
$('godUndo').onclick();run(20)
assert.equal(forge.history().length,0,'R2 never uses a power')
godMode.pad({0:true},[],0,0,.016);run(2)
assert.equal(forge.history().length,0,'no excavation before impact')
$('godUndo').onclick();run(4)
assert.equal(forge.history().length,0,'cancel in flight')
$('godApply').onclick();run(5)
assert.equal(forge.history().at(-1).op[4],25,'10 m dig uses shovel')
$('godUndo').onclick()
assert.equal(m.terrainLevel(0,128),original)
// Holding the D-pad runs through the sizes, down to 1 m for Dig. Clear
// needs at least 3 m.
{
 const buttons=i=>Array.from({length:18},(_,k)=>k===i),none=buttons(-1),label=()=>$('godRadius').textContent
 const hold=(i,n)=>{godMode.pad(buttons(i),buttons(i),0,0,.016);for(let k=0;k<n;k++)godMode.pad(none,buttons(i),0,0,.016);godMode.pad(none,none,0,0,.016);run(1);return label()}
 assert.equal(label(),'Radius 10 m')
 assert.equal(hold(13,0),'Radius 8 m');assert.equal(hold(12,0),'Radius 10 m')
 assert.equal(hold(13,120),'Radius 1 m')
 $('godApply').onclick();run(5)
 assert.deepEqual(forge.history().at(-1).op.slice(3),[-100001,23]);$('godUndo').onclick()
 $('godTools').children[3].onclick();run(1);assert.equal(label(),'Radius 3 m')
 $('godTools').children[0].onclick();run(1)
 assert.equal(hold(12,60),hold(-1,0))
}
$('godZoom').value=950;$('godZoom').oninput();run(92)
assert(godMode.camera.h>5000000)
$('godApply').onclick()
assert.equal(forge.history().length,0,'large footprint needs confirmation')
$('godApply').onclick();run(5)
assert(m.regionCover(415,128))
$('godUndo').onclick()
assert.equal(m.regionCover(415,128),0)
$('godBack').onclick();run(44)
assert(!godMode.active)
assert.equal(player.feet,eye)
assert.equal(player.jump,3)
console.log('Eye to orbit and back, large edit confirmation, real shovel and restoration of hover height passed')
player.third=true
godMode.enter();run(41)
assert($('godTabs').hidden&&!$('terrainDock').hidden,'the last power is ready on entry')
{
 // The triggers zoom with a power in hand exactly as they do without one.
 const pull=(n,btn)=>{for(let i=0;i<n;i++){godMode.pad([],btn,0,0,.1);godMode.frame(.1)}run(60);return godMode.camera.h}
 const from=godMode.camera.h,out=pull(5,{6:true})
 assert(out>from*2,'LT zooms out with a power in hand')
 assert(Math.abs(pull(5,{7:true})/from-1)<.05,'RT zooms back in')
 assert.equal(forge.history().length,0,'and uses nothing')
 assert(Math.abs(pull(5,{6:true,7:true})/from-1)<.05,'both together cancel out')
 assert($('godTabs').hidden&&!$('terrainDock').hidden,'zooming keeps the power in hand')
 assert.equal(pull(120,{6:true}),11000000,'zoom out reaches the whole planet')
 $('godBack').onclick();run(44);godMode.enter();run(41)
}
$('godParent').onclick();$('godParent').onclick()
godMode.pad([],[],1,0,.1);run(3)
const destination=godMode.camera.lon
assert(Math.abs(destination-player.lon)*6371000>1)
$('godZoom').value=0;$('godZoom').oninput();run(55)
assert(godMode.active&&godMode.camera.h===5)
for(const hz of [60,120,240]){
 for(let i=0;i<hz/4;i++){
  godMode.pad([],{6:true},0,0,1/hz)
  godMode.frame(1/hz)
 }
 assert(godMode.camera.h>6,'zoom out from 5 m at '+hz+' Hz')
 $('godZoom').value=0;$('godZoom').oninput();run(30)
}
function hold(n){
 for(let i=0;i<2*n;i++){godMode.pad([],{7:true},0,0,.05);godMode.frame(.05)}
 godMode.pad([],[],0,0,.1);run(1)
}
hold(5);hold(5);assert(godMode.active,'release cancels entry')
$('godToggle').onclick()
godMode.pad([],[],0,0,2,.4,-1);run(1)
const facing=godMode.camera.yaw
assert(godMode.camera.pitch<.27)
hold(8);run(16)
assert(Math.abs(player.yaw-facing)<.01)
assert(!godMode.active&&!player.third&&Math.abs(player.lon-destination)*6371000<4,'zoom to ground at cursor')
godMode.map();run(30)
godMode.pad([],[],1,0,.11);run(2)
const targetMap=godMode.camera.lon
$('godZoom').value=0;$('godZoom').oninput();run(65)
hold(14);run(16)
assert(!godMode.active&&Math.abs(player.lon-targetMap)*6371000<4,'map without editing lands at cursor too')
const tiles=m.flowTiles()
const stamp=(x,y,r,kind)=>assert(forge.godEdit(x,y,r,kind))
const dry=-300000,shore=-515000
assert(m.soilAt(dry,0)>.95&&m.waterDepth(dry,0)===0)
const before=m.mapOriginal(dry,0)
stamp(dry,0,145000,44)
const tileAt=x=>godMode.surface().find(t=>t.x===x).pixels[32*64+32]
const isolated=tileAt(dry)
assert(isolated)
assert(m.terrainLevel(dry,0)<-1000&&m.waterDepth(dry,0)===0,'isolated bowl')
stamp(shore,0,165000,44)
assert.notEqual(tileAt(dry),isolated,'orbital material must update behind the ship')
assert.equal(m.mapTerrain(dry,0)>>>0,0xff966a24,'hydraulic survey is wet')
assert.equal(m.tidalWater(dry,0),1)
assert.equal(tileAt(dry),0xff593214,'ocean material on connected inland cut')
assert.strictEqual(godMode.surface(),godMode.surface(),'unchanged tiles must be reused')
assert(m.waterDepth(dry,0)>1000,'new overlapping outlet connects earlier cut to Pacific')
assert(Math.abs(m.terrainLevel(dry,0))<.01)
assert.equal(m.impounded(dry,0),1)
assert.notEqual(m.mapTerrain(dry,0),before)
assert.equal(m.mapOriginal(dry,0),before)
assert.equal(m.flowTiles(),tiles,'continent brush created metre tiles')
stamp(-1100000,0,10000,45)
assert(m.terrainLevel(-1100000,0)>1000&&m.waterDepth(-1100000,0)===0,'new island')
stamp(9300,11000,350,46)
assert(Math.abs(m.elevation(9300,11000)-m.elevation(9400,11000))<.05)
stamp(9300,11000,60,48)
assert.equal(m.regionCover(9300,11000),2)
assert.equal(m.regionCover(11000,11000),0)
stamp(9300,11000,25,47)
assert.equal(m.regionCover(9300,11000),1)
assert.equal(m.regionCover(9340,11000),2)
const tree=[-6.18,11.8,0]
assert(m.treeSpan(...tree))
stamp(-6,12,25,47)
assert(!m.treeSpan(...tree),'cleared trees still block the ship')
const text=vault.portable(await vault.commit({}))
const ops=JSON.parse(vault.unpack(text).entries['pg10:solo'])
assert.deepEqual(ops,forge.history().map(v=>v.op))
m.resetWorld()
assert.equal(m.regionCover(dry,0),0)
assert(m.treeSpan(...tree))
for(const op of ops)assert(m.edit(...op.slice(1)))
assert(m.impounded(dry,0)&&m.waterDepth(dry,0)>1000)
assert(!m.treeSpan(...tree))
assert.equal(m.regionCover(9340,11000),2)
console.log('Coast connectivity, inland isolation, raised land, level, clear, scorch and portable save replay passed')
// Repeat the reported God-mode strike on a fresh survey, using the same
// sandbox fixture, journal and orbital texture generator as the game.
m.resetWorld()
m.liveFlow(1)
const {fieldExperiments}=Function(js('sandbox')+';return {fieldExperiments}')()
const impact=fieldExperiments(m).find(e=>e.id==='basin')
const {x:bx,y:by,r:br}=impact.survey
const inland=[bx+1875,by+2625]
const sample=()=>m.waterDepth(...inland)
assert.equal(sample(),0)
assert(m.waterDepth(bx-4875,by-10875)>0,'river crosses the crater rim')
impact.run(forge.godEdit)
assert.equal(sample(),0,'arrival must take time')

const tile=()=>godMode.surface().find(t=>t.x===bx)
const wetPixel=()=>tile().pixels[39*64+37]===0xff966a24
const time=n=>{for(let i=0;i<4*n;i++)m.flowStep(.25)}
assert(!wetPixel(),'dry ground before arrival')
const first=tile()
time(1)
assert(m.waterWork()&1)
assert(!wetPixel(),'the far shore cannot fill ahead of the advancing edge')
assert.notEqual(tile(),first,'orbital image must update without a new edit or zoom')
const reached=[bx-3000,by-6000]
assert(m.waterDepth(...reached)>4,'inlet flows before the inland bank fills')
time(6)
const partial=m.waterDepth(bx,by)
assert(partial>0&&partial<1662,'centre in mid-fill')
const state=Array.from({length:8},(_,k)=>{
 const n=m.saveWater(k)
 return new Uint8Array(m.memory.buffer,m.waterPort(),n*32).slice()
})
assert(state[2].length>0)
m.liveFlow(0);m.resetWorld();impact.run();m.liveFlow(1)
for(const [k,data] of state.entries()){
 new Uint8Array(m.memory.buffer,m.waterPort(),data.length).set(data)
 assert(m.loadWater(k,data.length/32))
}
assert(m.loadWater(8,0))
assert(Math.abs(m.waterDepth(bx,by)-partial)<.01,'reload must restore the moving shoreline')
time(33)
assert(sample()>100,'connected crater flooded beyond the old river')
assert(Math.abs(m.terrainLevel(...inland)-89)<.1,'settled pool agrees with channel datum')
assert.equal(m.impounded(...inland),1)
assert(wetPixel(),'high-altitude surface must match the deep pool')
assert.equal(m.flowTiles(),0)
assert.equal(m.waterWork(),0)
const settled=tile(),version=m.regionWaterVersion()
time(60)
assert.equal(m.regionWaterVersion(),version)
assert.strictEqual(tile(),settled)
console.log('Colorado impact inundation reached the 89 m datum, saved mid-flow and slept after filling')

// Different cut, same river. Raise a sill across its only contact.
// The centre remains below sea level but cannot borrow water through rock.
for(const blocked of [false,true]){
 m.resetWorld()
 if(blocked)assert(m.edit(-240000,361600,2000,45))
 assert(m.edit(-240000,366600,5000,44))
 time(40)
 assert.equal(m.waterDepth(-240000,366600)>1,!blocked)
 if(blocked)assert.equal(m.waterDepth(-240000,361600),0,'raised inlet must be dry')
}
m.resetWorld()
assert.equal(m.waterDepth(-3560,0),0)
assert(m.edit(-3560,0,150,44))
time(40)
assert(m.waterDepth(-3560,0)>5,'Ember Canyon bank must fill too')
console.log('Open and obstructed inlets and second river passed')

// The receiving line has no river of its own. Each of its three joins
// must conduct the surge. The atlas is queried on both sides of arrival.
m.worldStreams(1);m.resetWorld()
const chain=fieldExperiments(m).find(e=>e.id==='breach')
const gauges=[0,7000,12500,17700,23000]
const tail=bx+gauges.at(-1)
const depths=()=>gauges.map(d=>m.waterDepth(bx+d,by))
chain.prepare(forge.godEdit)
time(5)
assert(depths().every(d=>d===0)&&!m.waterWork(),'no water from disconnected pits')
impact.run(forge.godEdit)
function orbitalWet(x,y){
 for(const tile of godMode.surface()){
  const i=Math.floor((x-tile.x)*32/tile.r+32),j=Math.floor((y-tile.y)*32/tile.r+32)
  if(i<0||j<0||i>=64||j>=64)continue
  const pixel=tile.pixels[64*j+i]
  if(pixel)return pixel===0xff966a24
 }
 return false
}
assert(!orbitalWet(tail,by))
const arrival=gauges.map(()=>0)
for(let tick=1;tick<=100;tick++){
 m.flowStep(.05)
 depths().forEach((d,i)=>{
  if(arrival[i]||d<.05)return
  arrival[i]=tick/20
  const x=bx+gauges[i]
  assert(Math.hypot(m.flowEast(x,by),m.flowNorth(x,by))>0,'moving front needs a current')
 })
 if(tick===50)assert(!orbitalWet(tail,by),'cannot paint the receiving basin early')
}
assert(arrival.every((t,i)=>t>0&&(!i||t>arrival[i-1])),'successive arrivals within five seconds')
assert(orbitalWet(tail,by),'orbital tile must follow water without zooming')
assert(m.waterDepth(tail,by)<10&&m.waterWork(),'contact precedes bulk storage')
time(2)
assert(m.waterDepth(bx,by)<partial,'a larger receiving volume needs longer at the same inlet')
const mid=depths()
const snapshot=Array.from({length:8},(_,k)=>{
 const n=m.saveWater(k)
 return new Uint8Array(m.memory.buffer,m.waterPort(),n*32).slice()
})
const replay=()=>{
 m.liveFlow(0);m.resetWorld();chain.run();m.liveFlow(1)
}
const restore=blocks=>{
 for(const [k,bytes] of blocks.entries()){
  new Uint8Array(m.memory.buffer,m.waterPort(),bytes.length).set(bytes)
  assert(m.loadWater(k,bytes.length/32))
 }
 assert(m.loadWater(8,0))
}
replay()
restore(snapshot)
assert.deepEqual(depths(),mid)
time(8)
const filling=depths(),level=m.terrainLevel(bx,by)
assert(filling.every((d,i)=>d>mid[i]))
assert(gauges.every(d=>Math.abs(m.terrainLevel(bx+d,by)-level)<.05),'one rising stage across joins')
time(12)
assert(gauges.every(d=>Math.abs(m.terrainLevel(bx+d,by)-89)<.05))
assert.equal(m.waterWork(),0)
assert.equal(m.flowTiles(),0)
assert.equal(m.flowEast(tail,by),0)
assert.equal(m.flowNorth(tail,by),0)
const equilibrium=depths()
replay()
assert.deepEqual(depths(),equilibrium,'settled replay without active water blocks')
// Legacy saves only recorded progress for the original river inlet.
const legacy=snapshot.slice()
legacy[2]=snapshot[2].slice(-32)
const row=new Float32Array(legacy[2].buffer)
assert.equal(row[3],-4)
row[2]=3;row[5]=0
restore(legacy)
assert(m.waterWork()&&m.waterDepth(tail,by)===0,'migration must not settle the extension early')
time(30)
assert.deepEqual(depths(),equilibrium)
console.log('Chain reaction arrival seconds at 0, 7, 12.5, 17.7 and 23 km',arrival,'including moving and settled reloads')

// Digging one new section at a time should not replay the filled part
// of the valley or charge its storage against the new inflow again.
m.resetWorld();impact.run();time(30)
for(const offset of [12500,17700,23000]){
 assert(m.edit(bx+offset,by,5000,44))
 assert.equal(m.waterDepth(bx+offset,by),0)
 time(.25)
 assert.equal(m.waterDepth(bx+offset,by),0,'new cut must not fill instantly')
 time(.75)
 assert(m.waterDepth(bx+offset,by)>.1,'advance from neighbouring water')
 assert(Math.abs(m.terrainLevel(bx,by)-89)<.05,'previous pool stayed full')
 time(3)
 assert.equal(m.waterWork(),0,'only new storage needs filling')
}
assert.deepEqual(depths(),equilibrium,'same settled water regardless of opening sequence')

// Compare a dry strike, active bulk filling and the sleeping pool at the
// closest mesh, the atlas handoff and the highest God-mode camera.
function freshChart(){
 vault.setJournal([]);forge.world('')
 m.worldStreams(1);m.liveFlow(1)
}
const valley=fieldExperiments(m).find(e=>e.id==='valley')
const lens=(x,y,h)=>({chart:[x,y],lat:0,h})
function cycle(x,y){
 const z=m.terrainLevel(x,y),d=m.waterDepth(x,y),rev=m.regionWaterVersion()
 const far=godMode.surface(lens(x,y,11000000))
 const views=[225000,42000,8200,4100,25,8200,11000000]
 let closest
 for(const h of views){
  const p=lens(x,y,h),pages=godMode.surface(p)
  assert(pages.length<=32)
  assert.strictEqual(godMode.surface(p),pages,'stationary lens reuses atlas')
  if(h===8200){
   assert(pages.length>far.length&&pages[0].r<far.at(-1).r,'magnification resamples local terrain')
   if(closest)assert.strictEqual(pages[0],closest,'revisiting the same detail page')
   closest=pages[0]
  }else if(h<4750||h===11000000)assert.strictEqual(pages,far)
  // Compare the actual pixel centre, including while the front moves.
  const page=pages[0],i=Math.floor((x-page.x)*32/page.r+32),j=Math.floor((y-page.y)*32/page.r+32)
  const u=page.x+(i-31.5)*page.r/32,v=page.y+(j-31.5)*page.r/32
  const wetColor=m.mapRegional(u,v)>>>0
  const material=wetColor===0xff966a24&&m.tidalWater(u,v)?0xff593214:wetColor
  assert.equal(page.pixels[i+64*j],material,'atlas must reflect current water and ocean connectivity')
  assert.equal(m.terrainLevel(x,y),z);assert.equal(m.waterDepth(x,y),d)
  assert.equal(m.regionWaterVersion(),rev,'zoom cannot tick the flood')
 }
}
freshChart()
valley.run(forge.godEdit)
const bottom=m.terrainLevel(bx,by)
assert(bottom< -3300&&m.waterWork()&&m.waterDepth(bx,by)===0,'a real inlet with a bank beside it')
cycle(bx,by)
time(4)
assert(m.waterDepth(bx,by)>5&&m.terrainLevel(bx,by)<89&&m.waterWork())
cycle(bx,by)
time(11)
assert(Math.abs(m.terrainLevel(bx,by)-89)<.01&&Math.abs(m.waterDepth(bx,by)-(89-bottom))<.02)
assert.equal(m.waterWork(),0)
cycle(bx,by)
assert.equal(m.flowTiles(),0)
freshChart()
stamp(-300000,0,1500000,44)
assert(m.waterDepth(-300000,0)>3300&&m.terrainLevel(-300000,0)===0)
cycle(-300000,0)
assert.equal(m.flowTiles(),0)
assert.equal(m.waterWork(),0)
console.log('Maximum brush, highest camera, cached refinement, active and settled water passed')

// An inlet much narrower than its receiving valley. Compare the physical
// gauges at both camera scales, with a real save during the rise.
const spill=fieldExperiments(m).find(e=>e.id==='overflow')
const gaugesMead=[[-205200,319300],[-201179,320400],[-199006,320983]]
const readMead=()=>gaugesMead.map(p=>m.waterDepth(...p))
function measureMead(alt){
 freshChart()
 spill.prepare(forge.godEdit)
 assert(m.regionDetail(...gaugesMead[1])>1.35)
 assert.equal(m.regionDetail(0,0),1)
 time(5)
 assert.deepEqual(readMead(),[0,0,0])
 assert.equal(m.waterWork(),0)
 const floors=gaugesMead.map(p=>m.terrainLevel(...p))
 spill.run(forge.godEdit)
 const arrival=[0,0,0],samples=[]
 const cfg=new Float32Array(m.memory.buffer,m.config(),256)
 for(let tick=1;tick<=280;tick++){
  m.flowStep(.25)
  const ds=readMead()
  ds.forEach((d,i)=>{if(!arrival[i]&&d>.1)arrival[i]=tick/4})
  if(tick%12===0){
   const [x,y]=gaugesMead[1]
   const rev=m.regionWaterVersion()
   if(alt>10000)godMode.surface(lens(x,y,alt))
   else{
    cfg.set([x,y,alt,tick/4,0,-1,1.235,0,-1,0,0,0,1,-1,0,0,0])
    cfg[20]=1;cfg[21]=m.terrainLevel(x,y)
    m.prepareFrame(1060,710,4,0);m.visualPass(9);m.finishFrame()
    if(ds[1]>.1)assert(m.waveVertices()>100,'no water in front of the ground camera')
   }
   assert.equal(m.regionWaterVersion(),rev)
   assert.deepEqual(readMead(),ds)
   samples.push(ds)
  }
  if(tick===40)assert(ds.every(d=>d>.1&&d<5),'shallow first wetting across basin')
  if(tick===120){
   assert(ds[1]>5&&ds[1]<89-floors[1])
   const bytes=Array.from({length:8},(_,k)=>new Uint8Array(m.memory.buffer,m.waterPort(),m.saveWater(k)*32).slice())
   m.liveFlow(0);m.resetWorld();spill.run();m.liveFlow(1);restore(bytes)
   assert.deepEqual(readMead(),ds)
  }
 }
 assert(arrival[0]>0&&arrival[0]<arrival[1]&&arrival[1]<arrival[2]&&arrival[2]<10)
 readMead().forEach((d,i)=>assert(Math.abs(d+floors[i]-89)<.02))
 assert(!m.waterWork()&&!m.flowTiles())
 return {arrival,samples}
}
const highMead=measureMead(17500)
assert.deepEqual(measureMead(1.75),highMead)
console.log('Lake Mead inlet, centre and far-side arrivals at both heights',highMead.arrival)

// A vehicle or a swimmer may use the endpoint without terrain permissions.
for(const [key,value] of [['rover',{}],['swim',true]]){
 player[key]=value
 assert(godMode.map());run(30)
 assert($('godBar').hidden)
 godMode.pad([],[],1,0,.15);run(2)
 const lon=godMode.camera.lon
 $('godZoom').value=1;$('godZoom').oninput();run(65)
 hold(14);run(16)
 assert(!godMode.active&&Math.abs(player.lon-lon)*6371000<4,key+' map endpoint')
 delete player[key]
}
freshChart()
const branch=[[-3600,0],[-3000,0]],oldBed=m.originalHeight(-3300,0)
assert(m.waterDepth(...branch[0])>1&&m.waterDepth(...branch[1])===0)
assert(forge.godRiver(branch,10))
assert.equal(m.originalHeight(-3300,0),oldBed)
assert(m.terrainLevel(-3300,0)<oldBed-50,'real valley graded through high ground')
let lastZ=Infinity
for(let x=-3600;x<=-3000;x+=5){
 const z=m.terrainLevel(x,0)
 assert(z<lastZ&&m.waterDepth(x,0)>2,'continuous downhill surface')
 lastZ=z
 if(x<-3540)continue // clear of the original reserve river
 assert(m.terrainLevel(x,13)>z&&m.waterDepth(x,13)===0)
 assert(new Float32Array(m.memory.buffer,m.waterMotion(x,0,z-1),4)[2]>0)
 assert.equal(m.mapRegional(x,0)>>>0,0xff966a24)
}
assert.equal(m.flowTiles(),0)
const joinZ=m.terrainLevel(-3000,0)
assert(forge.godRiver([[-3000,0],[-2970,50],[-2910,80]],6))
assert(Math.abs(m.terrainLevel(-3000,0)-joinZ)<.02&&m.waterDepth(-2910,80)>1)
assert(forge.godRiver([[415,128],[590,129],[620,222]],6),'independent spring')
const savedRivers=JSON.parse(vault.unpack(vault.portable(await vault.commit({}))).entries['pg10:solo'])
const snapshotRivers=()=>[m.terrainLevel(-3120,0),m.waterDepth(-2910,80),m.waterDepth(620,222)]
const observed=snapshotRivers()
assert(observed[2]>1)
forge.undo()
assert.equal(m.waterDepth(620,222),0,'one stroke = one undo')
vault.setJournal(savedRivers);forge.world('')
assert.deepEqual(snapshotRivers(),observed)
const up=m.waterDepth(-3340,0),down=m.waterDepth(-3260,0)
for(let i=-24;i<=24;i+=2)for(let j=0;j<4;j++)m.edit(-3300,i,0,20)
for(let i=0;i<80;i++)m.flowStep(.125)
assert(m.waterDepth(-3340,0)>up+.4&&m.waterDepth(-3260,0)<down-1,'drawn reach can be dammed')
freshChart()
assert.equal(m.terrainLevel(-3300,0),oldBed)
console.log('Drawn spring, branching, downhill motion, dam, extension, undo, world isolation and portable replay passed')

// Lock to a real water surface once. A portable save must carry that
// grade for both local and regional brushes, independent of the source.
const grade=forge.mapGrade
for(const g of [grade,forge.grade]){
 g.choose(4);g.pick(415,128);assert(g.picking)
 const x=-3600
 assert(m.waterDepth(x,0)>.01)
 g.pick(x,0);assert.equal(g.cm,Math.ceil(m.terrainLevel(x,0)*100)+5)
 assert(!g.picking)
 g.choose(0)
}
grade.choose(2)
const beforeGrade=forge.history().length
grade.pick(415,128)
assert(grade.picking,'reject a dry water sample')
assert(m.waterDepth(-1100000,0)>.01)
grade.pick(-1100000,0)
assert(!grade.picking)
assert.equal(grade.cm,Math.round(m.terrainLevel(-1100000,0)*100))
assert.equal(forge.history().length,beforeGrade)
assert(forge.godEdit(415,128,25,46,grade.cm))
assert(Math.abs(m.terrainLevel(415,128)-grade.cm/100)<.015)
grade.choose(3)
grade.pick(520,189)
assert(Number.isInteger(grade.cm))
const plane=grade.cm
assert(forge.godEdit(650,189,60,46,plane))
assert(forge.godEdit(545,189,6,46,plane))
assert.equal(forge.history().at(-1).op[3],plane)
const savedGrades=JSON.parse(vault.unpack(vault.portable(await vault.commit({}))).entries['pg10:solo'])
const heights=()=>[m.terrainLevel(650,189),m.terrainLevel(545,189)]
for(const z of heights())assert(Math.abs(z-plane/100)<.015,[z,plane])
const leveled=heights()
freshChart()
vault.setJournal(savedGrades);forge.world('')
assert.deepEqual(heights(),leveled)
assert(godMode.enter());run(35)
$('disasters').onclick();assert($('godTools').hidden)
$('earthTools').onclick();assert(!$('godTools').hidden)
$('godTools').children[2].onclick()
assert(!$('levelOptions').hidden)
assert.equal(grade.mode,0,'reloading a world should clear its transient sample')
assert.equal(grade.cm,null)
for(const reference of [4,2,3,1,0]){
 godMode.pad({15:true},[],0,0,.016)
 assert.equal(grade.mode,reference)
 assert.equal(grade.cm,reference===1?0:null)
 assert.equal(grade.picking,reference>=2)
}
console.log('Surveyed water, dry land and sea grade, local and regional stamps, controls and portable replay passed')
