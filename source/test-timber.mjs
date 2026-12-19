// Replay the actual game systems against isolated local storage.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const wasm=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
wasm.prepare();wasm.bake()
const c=new Float32Array(wasm.memory.buffer,wasm.config(),256)
const data=new Map(),storage={setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}
const stub=()=>({children:[],style:{},dataset:{},classList:{add(){},remove(){}},append(b){this.children.push(b)},firstChild:{},setAttribute(){},addEventListener(){},showModal(){this.open=true},close(){this.open=false}})
const code=['physics','universe','alpine','forge','rafts','camp'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const run=()=>{
 const events={},el={},$=id=>el[id]??=stub()
 $('toolTabs').children=[stub(),stub(),stub()]
 return Function('wasm','c','$','document','window','canvas','localStorage','handlers',`
 const trials={timber:true};let audio=false,panel='',paused=false,joined=false,festive=true,pad={using:false},s,notice
 function notify(t){notice=t}
 function menu(v){paused=v}
 `+code.replace('let m,config,nHull','let m=wasm,config=c,nHull')+`
 campTimeShift=8*3600;s=home();fieldcraft.attach(wasm,c);forge.attach(wasm)
 function frame(dt=0){
  s.time+=dt
  const p=view(s),[x,y]=alpine.local(s)
  c.set([x,y,p.h,p.time,0,0,p.fov,...p.basis.flat(),0])
  c[20]=1;c[21]=wasm.elevation(x,y);c[128]=1
  c.set([1,...p.sun,smooth(-.155,.235,p.sun[2]),(p.solar.days%1)*TAU,-.62,-.55,.56,0],170)
  fieldcraft.frame(p,x,y)
  return p
 }
 function at(x,y){setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0);s.tilt=.38;return frame()}
 return {leave:()=>window.events.pagehide(),s,kit:fieldcraft,forge,at,frame,$,step:(ctrl={})=>run(s,1/120,ctrl),get notice(){return notice}}
 `)(wasm,c,$,{...stub(),body:stub(),createElement:stub},{events,addEventListener:(k,f)=>events[k]=f},stub(),storage,{})
}
let game=run()
const cut=()=>game.kit.chop()
const key=k=>game.kit.key('Key'+k)
const frame=t=>game.frame(t)
function draw(gpu=1){
 let v=wasm.render(420,280,gpu,0)
 assert(wasm.triangles()<333334)
 return v
}
const stems=new Float32Array(wasm.memory.buffer,wasm.stemData(),256*16)
function restore(snapshot){
 data.clear();for(const entry of snapshot)data.set(...entry)
 wasm.clearGrove();wasm.clearNotches();game=run()
}
game.at(-10,5.8)
for(let i=0;i<5;i++){assert(cut());frame(.25);frame(.32)}
assert.equal(c[188],2);assert.equal(c[190],0)
frame(2);draw()
assert.equal(JSON.parse(data.get('perigee.pack.v1')??'{}').drops?.length??0,0)
assert.equal(stems[8],0)
const [a,b,z,u,v,w]=stems
const length=Math.hypot(u-a,v-b,w-z)
console.log('rest axis',a,b,z,u,v,w,'length',length)
assert(Math.abs(length-(14-wasm.cutHeight(-10,8)))<.05)
function approach(){
 const x=a+.61*(u-a),y=b+.61*(v-b)
 game.at(x-1.9,y);game.s.yaw=Math.PI/2;game.s.tilt=.54;frame(.02);draw()
}
for(let i=1;i<=3;i++){
 approach();assert(game.kit.target?.wood)
 assert(cut());frame(.24);frame(.32);draw()
 assert.equal(stems[8],i);assert.equal(game.kit.goods.kindling,i)
 if(i===1){restore(new Map(data));approach();assert.equal(stems[8],1)}
}
const cleared=new Map(data)
assert(game.kit.beamKey('Slash'));frame(.24);frame(.32);draw()
const pile=JSON.parse(data.get('perigee.pack.v1')).drops
assert.equal(pile.length,4);assert(!game.kit.target?.wood)
for(const {pose:[x,y]} of pile){game.at(x,y);frame(.6);frame(.6)}
assert.equal(game.kit.logs,4)
game.at(0,0);key('V');assert.equal(game.kit.logs,2);assert.equal(game.kit.goods.kindling,2)
for(const post of [false,true]){
 restore(cleared);approach()
 assert(game.kit.beamKey('KeyF'));assert(game.kit.goods.beam)
 restore(new Map(data));game.at(0,0);frame(.05);draw();assert.equal(stems[8],5)
 if(post)assert(game.kit.beamKey('Slash'))
 assert(game.kit.chop());assert(!game.kit.goods.beam)
 restore(new Map(data));game.at(0,0);frame(.05);draw()
 assert.equal(stems[8],4)
 assert.equal(stems[5]>stems[2],post)
 const [dx,dy]=game.kit.timberBlock(game.s,stems[0],stems[1]-.7,0,.44)
 assert(dy<.44)
}
console.log('Trim, reload, split, kindle, carry, place, collision and replay OK')
// Cut wherever the preview is on a stripped log. Move both halves,
// click one on top of the other, and re-cut the upper member in place.
restore(cleared)
function aim(p,f,d=1.98){
 const X=p[0]+(p[3]-p[0])*f,Y=p[1]+(p[4]-p[1])*f,Z=p[2]+(p[5]-p[2])*f
 game.at(X,Y-d)
 game.s.yaw=0;game.s.tilt=Math.atan2(c[21]+1.72-Z,d);frame(.05);draw()
}
const stem=(k=0)=>Array.from(stems.slice(16*k,16*k+16))
const size=p=>Math.round(100*Math.hypot(p[0]-p[3],p[1]-p[4],p[2]-p[5]))
function swing(){
 const part=game.kit.target.cm
 assert(cut());frame(.24);frame(.32);draw()
 return part
}
aim([a,b,z,u,v,w],.42)
const pin=stems[14]
assert(pin>.39&&pin<.45)
const start=swing()
assert.equal(start,Math.round(pin*length*100))
const left=stem(),right=stem(1)
assert.equal(size(left),start);assert.equal(size(left)+size(right),Math.round(100*length))
assert.deepEqual(left.slice(3,6),right.slice(0,3))
aim(left,.5);assert(game.kit.beamKey('KeyF'))
assert.equal(game.kit.goods.beam.len,start/100)
game.at(0,0);frame(.05);assert(cut());frame(.1);draw()
const rail=stem(1)
aim(right,.55);assert(game.kit.beamKey('KeyF'))
aim(rail,.5)
assert.equal(stems[15],1,'no support snap')
assert(cut());frame(.05);draw()
const top=stem(1)
assert(Math.abs((top[2]-rail[2])-rail[6]-top[6])<.015)
assert(Math.abs(top[1]-rail[1])<.005)
restore(new Map(data));aim(top,.38)
assert.equal(stem(1)[8],4);assert(stem(1)[14]>.34&&stem(1)[14]<.42)
const second=swing()
assert.equal(size(stem(1)),second)
assert.equal(size(stem(1))+size(stem(2)),size(top))
assert.equal(size(stem()),size(rail))
aim(stem(1),.45);assert(game.kit.beamKey('KeyF'))
game.at(0,-8);game.s.tilt=.6;assert(game.kit.beamKey('Slash'));assert(cut())
frame(.06);draw()
const upright=stem(2)
assert(upright[5]>upright[2])
aim(upright,.5);assert(stem(2)[14]>.3&&stem(2)[14]<.7)
const postCut=swing()
assert.equal(size(stem(2)),postCut);assert.equal(size(stem(3))+postCut,second)
console.log('Cut lengths, stack, reload, upper crosscut and upright cut passed',start,second,postCut)
// Short crosscuts are available immediately and give a single item.
// Test both pickup paths and durable removal on the very same saved cut.
restore(cleared)
aim([a,b,z,u,v,w],.107)
const short=swing(),bit=stem()
assert(short>50&&short<=200)
const halves=new Map(data)
for(const walk of [false,true]){
 restore(halves)
 aim(bit,.5)
 assert(game.kit.target?.wood?.loose)
 if(walk)game.at(bit[0],bit[1])
 else assert(game.kit.beamKey('KeyF'))
 frame(.11);draw()
 assert.equal(game.kit.logs,1);assert(!game.kit.goods.beam)
 restore(new Map(data));game.at(bit[0],bit[1]);frame(.5);draw()
 assert.equal(game.kit.logs,1);assert.equal(size(stem()),Math.round(length*100)-short)
}
for(const input of ['key','p9','pad']){
 restore(new Map())
 game.at(-10,5.8)
 assert(game.kit.holdAxe(input))
 frame(.23);draw()
 game.kit.releaseAxe(input)
 for(let i=0;i<7;i++){frame(.15);draw()}
 assert.equal(game.kit.target.hits,1)
 assert(game.kit.holdAxe(input))
 game.kit.releaseAxe('other')
 for(let i=0;i<26;i++){game.s.tilt=.38+.005*Math.sin(i);frame(.09);draw()}
 assert.equal(c[188],2)
 frame(2);draw()
 assert.equal(stems[8],0)
}
console.log('Single reward for F and proximity pickup, hold/release for key, pointer and pad passed')

{
// Craft, place and lash actual inventory boards on Ember Canyon water.
restore(new Map())
game.at(-3600,-2);game.s.feet=17;game.s.tilt=.73;game.kit.reward(3)
game.$('makeplank').onclick()
frame(.03);draw()
assert.equal(stem()[8],7)
assert(cut())
frame(.1);draw()
assert.equal(stem()[8],6)
assert(game.kit.target?.wood?.board)
for(let i=0;i<2;i++){
 assert(cut());frame(.05);draw()
}
assert.equal(game.kit.logs,0)
assert.equal(game.kit.target.wood.raft.parts.size,3)
const origin=stem()
const here=()=>[(game.s.lon+111.7462*Math.PI/180)*6371000*Math.cos(33.31*Math.PI/180),(game.s.lat-33.31*Math.PI/180)*6371000]
game.at((origin[0]+origin[3])/2,(origin[1]+origin[4])/2)
game.s.feet=15.74;game.s.swim=true;game.s.dive=-.46
for(let i=0;i<120*14;i++){
 game.step()
 if(i%240===0)frame(.01)
 assert(!game.s.swim)
}
frame(.02);draw()
assert(stem()[1]<origin[1]-8)
assert(Math.abs(game.s.feet-stem()[2]-.12)<.015)
for(const k of [1,2])assert(Math.abs(Math.abs(stem(k)[1]-stem()[1])/.735-Math.round(Math.abs(stem(k)[1]-stem()[1])/.735))<.02)
const [rx,ry]=here(),before=stem()
game.leave()
restore(new Map(data));game.at(rx,ry);game.s.feet=17
frame(.02);draw()
assert(Math.hypot(stem()[0]-before[0],stem()[1]-before[1])<.04)
const wall=Math.floor(ry)-5
for(let x=Math.floor(rx)-15;x<rx+15;x++)assert(wasm.edit(x,wall,17,2))
for(let i=0;i<120*8;i++)game.step()
frame(.02);draw()
console.log('wall',wall,ry,here(),stem().slice(0,3))
assert(here()[1]>wall+.8)
for(let i=0;i<160;i++)game.step({side:1})
assert(game.s.swim)
wasm.resetWorld()
restore(cleared);approach()
assert(game.kit.beamKey('KeyF'))
game.at(-3600,-2);game.s.feet=17;game.s.tilt=.73
frame(.02);draw();assert.equal(stem()[8],7)
assert(cut());frame(.02);draw();assert.equal(stem()[8],6)
console.log('Floating timber, lashing, boarding, drift, reload, obstacle and dismount passed')
}
// Both authored sites expose structural stock to the very same hand-tool
// interactions, centi­metre journal and cut replay as a felled tree.
wasm.resetWorld();restore(new Map())
assert(wasm.stockCount()>1000)
function piece(i){
 const ptr=wasm.stockData(i)
 return ptr&&Array.from(new Float32Array(wasm.memory.buffer,ptr,10))
}
function findStock(zoo){
 for(let i=0;i<wasm.stockCount();i++){
  const p=piece(i)
  if(!p||p[0]>200!==zoo||p[9]!==1||p[5]-p[2]<3||p[2]<(zoo?9:0))continue
  if(!zoo&&Math.abs(p[0])>38)continue
  const v=Math.min(.5,1.65/(p[5]-p[2]))
  aim(p,v,2.1)
  if(game.kit.target?.wood?.stock&&game.kit.target.wood.ids[1]===i)return i
 }
 assert.fail('Aim must find a removable '+(zoo?'zoo':'town')+' upright')
}
const house=findStock(false)
assert(game.kit.beamKey('KeyF'));assert(game.kit.goods.beam)
assert(!piece(house))
game.at(0,0);game.s.tilt=.62;frame(.02)
assert(game.kit.adjust('KeyR'));assert(game.kit.adjust('ArrowRight',true))
assert(game.kit.adjust('BracketRight',true));assert(game.kit.adjust('Period',true))
frame(.04)
const pinned=stem()
assert(game.kit.beamKey('KeyF'));assert(!game.kit.goods.beam)
const all=JSON.parse(data.get('pg10:solo'))
assert.equal(all.at(-1)[4],233)
wasm.resetWorld();restore(new Map(data));game.at(0,0);frame(.03);draw()
assert(!piece(house))
for(let k=0;k<6;k++)assert(Math.abs(pinned[k]-stem()[k])<.006,[k,pinned,stem()])
const pen=findStock(true)
const len=size(piece(pen))
const atCut=swing()
assert(atCut>0&&atCut<len);assert(!piece(pen))
wasm.resetWorld();restore(new Map(data));assert(!piece(pen))
console.log('Lifted town post, nudged by 1 cm, turned and tilted by 1°, crosscut zoo post, reloaded both sites')
