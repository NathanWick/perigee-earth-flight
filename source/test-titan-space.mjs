// Titans seen from high up: always at their true size, where the ground shows
// them too, and faded out before they are only a speck.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const stub=()=>({append(){},classList:{toggle(){},remove(){},add(){}},querySelector:()=>stub(),setAttribute(){},addEventListener(){}})
const el={},$=id=>el[id]??=stub()
const code=['blast','physics','universe','mirror','helios','session','kinds','things','weighing','natures','decide','titan-kinds','titan-worm','titan-wings','titan-moves','giants','mounts'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('return {frame,draw,attach,hide,equip','return {actors,actor,near:()=>near,frame,draw,attach,hide,equip')
Function('m','c','$','document','window','assert','process','const handlers={};let clock=0;const performance={now:()=>clock};'+code+`
const ambientLoad={level:0}
// Land everywhere but in the north of the Pacific.
const sea=(lat,lon)=>lat>.2&&(lon>2.6||lon<-2.25)
const shore=new Uint8Array(2048*1024).map((_,i)=>sea((.5-(Math.floor(i/2048)+.5)/1024)*Math.PI,((i%2048+.5)/2048)*TAU-Math.PI)?0:255)
let alpine={chartScale:p=>p.walk?1:Math.max(.175,Math.cos(p.lat))/Math.cos(HOME_LAT),coast:()=>shore,deflect:(q,u,v)=>[u,v],local:q=>[(q.lon-HOME_LON)*R*Math.cos(HOME_LAT),(q.lat-HOME_LAT)*R],height:q=>q.feet??0,hydro:()=>m},flightDeck={hit(){}},firstPerson=true,s=home(),room
const keygen=()=>'',trail={rifle:false,blast(){},claim(){}},notify=()=>{},waitForMaps=()=>false,openPanel=()=>{}
const skyTime={available:true,frame(){return {sun:[1,0,0],days:0,toSky:x=>x}}}
liveWorld.attach(m);giants.attach(m,c)
const down=.9,basis=[[1,0,0],[0,Math.sin(down),Math.cos(down)],[0,Math.cos(down),-Math.sin(down)]]
const meshes=new Map()
function see(lat,lon,h,n=60,{fov=1.235,walk=false}={}){
 meshes.clear();giants.actors.clear();const p={body:0,walk,lat,lon,h,fov,basis,sun:[.36,.48,.8]};let list
 const x=(lon-HOME_LON)*R*Math.cos(HOME_LAT),y=(lat-HOME_LAT)*R;c.fill(0,241,254);c[2]=h;c[20]=1;c[21]=0;c[3]=100
 for(let i=0;i<n;i++){clock+=60;list=giants.afar(p,x,y,1.6,(id,v)=>meshes.set(id,new Float32Array(v.slice().buffer)),id=>meshes.delete(id))}
 return list
}
// They are rare: over most places there is none in sight from the air, so the
// lowest looks are taken where one lives.
let bare=0;for(let i=0;i<12;i++)bare+=!see(.62-i*.02,-1.7+i*.03,9000,8).length
assert(bare>=4,'most of the land has no Titan: '+bare+' of 12')
let one;for(let i=0;!one;i++)one=see(.62-i*.02,-1.7+i*.03,40000,8).map(q=>giants.actors.get(q.id)).find(o=>!o.mover)
const lat=HOME_LAT+(one.homeY-4000)/R,lon=HOME_LON+one.homeX/(R*Math.cos(HOME_LAT))
let last=2
for(const h of [5000,9000,20000,40000,55000,70000,97000]){
 const list=see(lat,lon,h),shown=list.find(q=>q.id===one.id)?.show??0
 assert(list.length<=6,h+' m up: '+list.length)
 for(const q of list){
  const v=meshes.get(q.id);assert(v?.length>300*4,'it has a body: '+q.id+' '+giants.actors.get(q.id)?.kind+' '+v?.length)
  // The corners are metres around its own feet, not somewhere on the chart.
  for(let i=0;i<v.length;i+=4)assert(Math.hypot(v[i],v[i+1],v[i+2])<4500,'a corner went astray')
  assert(Math.abs(Math.hypot(...q.turn.slice(0,3))-1)<1e-3,'true size');assert(q.at[2]>-3000)
  const o=giants.actors.get(q.id),lat=HOME_LAT+o.homeY/R,lon=HOME_LON+o.homeX/(R*Math.cos(HOME_LAT))
  assert(!sea(lat-.004,lon)||!sea(lat+.004,lon),'they stand on land')
  // Nobody shows as a speck: at least 1.1 % of the height of the picture.
  assert(1300/q.d/1.235>.011,'a speck '+q.d)
 }
 console.log(h/1000+' km up: it shows',(100*shown).toFixed(0)+' %, '+(130000/h/1.235).toFixed(1)+' % of the picture tall')
 assert(shown<=last,'it only fades on the way up');last=shown
 if(h<=40000)assert(shown>.99,'in full view '+h);if(h===70000)assert(shown>0&&shown<.6,'fading '+shown)
}
assert.equal(last,0,'gone from 97 km up')
for(const h of [120000,400000,5500000])assert.equal(see(lat,lon,h,20).length,0,'none from space')
// A spyglass brings them back.
assert(see(lat-73000/R,lon,97000,60,{fov:.6}).some(q=>q.id===one.id),'seen through a lens')
// In the suit the ground isn't squeezed towards the poles. Below the height
// where the ground fades in, both must put it in the same place.
{
 let far;for(let i=0;!far;i++){const la=1+i*.004;for(const q of see(la,-1.7,20000,8)){const o=giants.actors.get(q.id);if(!o.mover)far=o}}
 const X=far.homeX+3000,la=HOME_LAT+(far.homeY-4000)/R,lo=HOME_LON+X/(R*Math.cos(HOME_LAT)),k=Math.cos(la)/Math.cos(HOME_LAT)
 const side=(h,walk)=>{const q=see(la,lo,h,60,{walk}).find(q=>q.id===far.id);return q.at[0]/(giants.actors.get(far.id).x-X)}
 for(const [h,walk,want] of [[5000,true,1],[8000,true,1],[14000,true,k],[5000,false,k]])assert(Math.abs(side(h,walk)-want)<.01,'where the ground shows it '+h)
}
// Over the open sea there are none, and nothing breaks at the date line or a pole.
assert.equal(see(.75,3.1,30000).length,0,'none stands in the sea');see(-.3,3.14159,30000);see(1.5,0,30000)
// The picture of one leaves the rest of the engine alone.
const before=Float32Array.from(c);see(lat,lon,20000,3);c.fill(0,241,254);before.fill(0,241,254)
assert.deepEqual([...c.slice(170,180)],[...before.slice(170,180)],'the light is put back')
`)(m,c,$,{body:stub(),createElement:stub},stub(),assert,process)
console.log('Titans have their true size from every height')
