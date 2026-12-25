// A field is one thing with a few facts. They follow from the place and the
// date, agree with the rest of the world, and cost no list of blades.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
m.resetWorld();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const draw=(x=600,y=0,gpu=1)=>{
 c.fill(0);c[20]=c[128]=1
 c.set([x,y,1.72,3,0,.4,1.1,1,0,0,0,0,1,0,1,0,0],0)
 c[21]=m.elevation(x,y);c[170]=c[174]=1;c[173]=.8;c[244]=2
 const n=m.prepareFrame(640,360,gpu,0),ends=[];for(let i=0;i<8;i++)ends.push(m.visualPass(i))
 return {n:n+':'+ends.join(),count:n,all:Buffer.from(new Uint8Array(m.memory.buffer,m.geometry(),(gpu?ends[7]:n)*16))}
}
const declination=month=>-.409*Math.cos(2*Math.PI*(month+.35)/12)
const season=month=>m.solarSeason(declination(month),declination(month-1))
// Square metres i..i+n of one row, or the wide cells of the distance.
const cells=(i,j,n=64,size=1)=>{
 m.swardRow(i,j,n,size)
 const u=new Uint32Array(m.memory.buffer,m.swardCells(),n*4).slice(),f=new Float32Array(u.buffer)
 return Array.from({length:n},(_,k)=>({z:f[k*4],height:(u[k*4+1]&255)*.005,dry:(u[k*4+1]>>>8&255)/255,seed:(u[k*4+1]>>>16&255)/255,bloom:(u[k*4+1]>>>24)/255,cover:(u[k*4+2]>>>24)/255,leaf:[0,8,16].map(b=>u[k*4+2]>>>b&255)}))
}
const patch=(x,y,size=1,n=32)=>{const list=[];for(let j=0;j<n;j+=4)list.push(...cells(Math.floor(x/size),Math.floor(y/size)+j,n,size));return list}
const mean=(list,key)=>list.reduce((a,v)=>a+v[key],0)/list.length
season(6)
// Without the card the engine draws what it always drew.
for(let i=0;i<4;i++)draw()
const usual=draw(),soft=draw(600,0,0)
m.swardLive(1);draw();const bare=draw();assert.notEqual(bare.n,usual.n,'the card grows the grass now')
assert(bare.count<usual.count,'fewer corners on the processor')
assert.equal(m.swardLive(-1),1)
m.swardLive(0);draw();const back=draw();assert.equal(back.n,usual.n);assert(back.all.equals(usual.all),'the usual meadow comes back whole')
assert(draw(600,0,0).all.equals(soft.all),'and so does the simple renderer');draw()
// A meadow stands on the drawn ground.
const meadow=patch(600,0)
for(const v of meadow){assert(Number.isFinite(v.z)&&v.height>=0&&v.height<1.3)}
assert(meadow.filter(v=>v.cover>.1).length>200,'a meadow in the field')
// Lush here, thin there, and the same again when asked twice.
for(const [x,y] of [[600,0],[60,-3560]]){
 draw(x,y);const wide=[];for(let j=0;j<192;j+=8)wide.push(...cells(x,y+j,192).filter(v=>v.cover))
 const part=f=>wide.filter(f).length/wide.length
 assert(part(v=>v.cover>.85)>.3&&part(v=>v.cover<.5)>.15,'thick and thin ground at '+x+' '+y)
 const tall=wide.filter(v=>v.cover>.9),poor=wide.filter(v=>v.cover<.4)
 assert(mean(tall,'height')>1.25*mean(poor,'height'),'the lush ground stands taller')
}
draw()
for(const [k,v] of cells(600,0,32).entries())assert(Math.abs(v.z-m.elevation(600.5+k,.5))<1)
// Each place has a grass of its own.
draw(60,-3560);const savanna=patch(60,-3560)
assert(mean(savanna,'height')>mean(meadow,'height')*1.3,'savanna grass is tall')
assert(mean(savanna,'dry')>mean(meadow,'dry')+.3,'and dry')
// One field is never one colour: straw on poor ground, green where it is good.
const straw=v=>v.leaf[0]>v.leaf[1],share=list=>{const l=list.filter(v=>v.cover);return l.filter(straw).length/l.length}
assert(meadow[0].leaf[1]>meadow[0].leaf[0],'a meadow is green')
const span=()=>{const l=[];for(let j=0;j<256;j+=16)l.push(...cells(60,-3560+j,256));return l}
const summer=share(span());season(1);draw(60,-3560);const winter=share(span());season(6);draw(60,-3560)
assert(summer>.1&&summer<.8,'a savanna is part straw, part green '+summer);assert(winter>summer+.1&&winter<.97,'more straw in winter, never all of it '+winter)
// Dead grass is straw and tan. Bright yellow has far less blue than red.
season(11);draw();for(const v of span().filter(v=>v.cover&&straw(v)))assert(v.leaf[2]>.4*v.leaf[0],'no bright yellow '+v.leaf);season(6);draw(60,-3560)
// The distance sees the same field in wider cells.
const wide=patch(60,-3560,4,16)
for(const key of ['height','cover','dry'])assert(Math.abs(mean(wide,key)-mean(savanna,key))<.22,key+' agrees at a distance')
// None at sea, on the village houses or on paths.
draw();for(const v of cells(-25000000,0,16))assert.equal(v.cover,0,'no grass at sea')
assert(patch(-24,-44).some(v=>!v.cover),'none through the houses')
// The look follows from the date alone: any order of dates gives the same field.
draw();const at=month=>{season(month);return patch(600,0)}
const june=at(6),october=at(10),january=at(1)
assert.deepEqual(at(6),june,'June is June again')
assert(mean(june,'bloom')>.1&&mean(january,'bloom')===0,'flowers in summer only')
assert(mean(october,'dry')>mean(june,'dry')+.1,'autumn dries it')
assert(mean(january,'height')<mean(june,'height'),'winter beats it down')
season(6)
// Edits count. Digging and clearing remove it, and fire takes it for a while.
const stamp=m.swardStamp(),here=(x,y)=>{const v=cells(Math.floor(x),Math.floor(y),1)[0];return v.cover}
const was=here(620,8),there=here(640,8);assert(was>.1);assert(m.edit(620,8,6,48));assert.notEqual(m.swardStamp(),stamp,'the card hears of it')
m.natureDate(20000);m.fireDate(19999);assert(here(620,8)<was*.4,'burnt bare')
m.fireDate(20000-200);const healed=here(620,8);assert(healed>was*.7,'grown back by the next season')
assert(here(640,8)>there*.7,'only where it burnt')
assert(m.edit(660,8,6,44));assert.equal(here(660,8),0,'cleared ground stays clear')
// The hoe finds clumps where the field stands.
m.swardLive(1);const found=()=>{const a=new Float32Array(m.memory.buffer,m.rootSites(605,5,0),1+768*8);return Array.from({length:a[0]},(_,k)=>a.slice(1+k*8,9+k*8)).filter(v=>v[0]===6)}
assert(found().length>3,'clumps for the hoe');m.swardLive(0)
// A game trims it, and the engine's own tufts follow the same two numbers.
{draw();const whole=draw().count;m.swardTrim(.5,.3);draw();const less=draw().count;m.swardTrim(1,1);draw();assert(less<whole,'a game thins the tufts');assert.equal(draw().count,whole,'and they come back')}
// The page: where someone went, the field lies flat, then stands up again.
let stored=null
const box={},store={getItem:()=>stored,setItem(k,v){stored=v},removeItem(){stored=null}}
Function('globalThis','localStorage','shadowMaps',read('public/sward.js','utf8'))(box,store,{shader:''})
const {sward}=box,{tread}=sward
assert.equal(sward.mode,'full');sward.set('light');assert.equal(stored,'light');sward.set('nonsense');assert.equal(sward.mode,'full');assert.equal(stored,null)
tread.tick(100);tread.press(10.2,-7.4,.3,0,45)
assert(tread.flat(10.2,-7.4)>40);assert.equal(tread.flat(13,-7.4),0)
tread.press(10.2,-7.4,.3,0,10);assert(tread.flat(10.2,-7.4)>40,'a light step does not lift a heavy one')
tread.tick(118);tread.tick(136);assert(tread.flat(10.2,-7.4)>5);tread.tick(148);assert.equal(tread.flat(10.2,-7.4),0,'it stands again')
tread.press(10.2,-7.4,.3,0,45);tread.clear(1+16,-1);assert.equal(tread.flat(10.2,-7.4),0,'new ground arrives untrodden')
tread.press(3,3,.3,0,45);tread.tick(9000);assert.equal(tread.flat(3,3),0,'years later nothing is left')
// Fewer blades with distance, without a step.
for(let d=1;d<489;d++){const a=sward.thick(d),b=sward.thick(d+1);assert(b<=a+1e-9&&b>a*.8)}
// Its pictures hold whole numbers. On a unit that the surface program reads,
// every draw of the ground would fail.
{const units=name=>[...read('public/'+name+'.js','utf8').matchAll(/\b(?:FIELD|TREAD|SKIN|RING|UNIT|BARK|CARDS)=(\d+)/g)].map(v=>+v[1]),mine=units('sward')
 assert.equal(mine.length,2)
 for(const name of ['water-chip','body-chip','trees'])for(const u of units(name))assert(!mine.includes(u),name+' also uses texture unit '+u)}
// A whole prairie is a handful of draws and never one for each patch. A stand-in
// card counts them, and its clock answers as we tell it.
{
 const run=(name,cost,frames=700)=>{
  let draws=0,plants=0,bytes=0
  const clock={TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2,QUERY_RESULT:3},stats=()=>field.stats
  const gl=new Proxy({RENDERER:'RENDERER',QUERY_RESULT:'ns',QUERY_RESULT_AVAILABLE:'ready',
   getExtension:k=>/timer/.test(k)?clock:null,getParameter:k=>k==='RENDERER'?name:k===2?false:32,getProgramParameter:()=>true,getUniformLocation:(p,k)=>k,
   getQueryParameter:(q,k)=>k==='ready'?true:cost(stats().share),bufferData:(kind,v)=>{bytes=v.byteLength||0},
   drawElementsInstanced:(a,b,c,d,n)=>{draws++;plants+=n*32},drawArraysInstanced:(a,b,c,n)=>{draws++}},{get:(o,k)=>k in o?o[k]:/^[A-Z]/.test(k)?k:()=>({})})
  const field=sward.attach(gl,m,()=>{},'')
  const u={axes:[1,0,0,0,0,1,0,-1,0],focal:[.8,1.2],camera:[0,0,m.elevation(60,-3560)+1.72],east:1,shadows:{},fires:0}
  const o={x:60,y:-3560,h:1.72,level:0,time:9100,walker:[0,0,0],tall:720}
  for(let i=0;i<30;i++){sward.rush();field.draw(u,o)}
  draws=plants=0;field.draw(u,o);const one={draws,plants,bytes,blades:field.stats.blades,tiles:field.stats.tiles}
  let least=1;for(let i=0;i<frames;i++){field.draw(u,o);least=Math.min(least,field.stats.share)}
  return {...one,share:field.stats.share,least}
 }
 draw(60,-3560)
 const mac=run('Apple M4',()=>5e6)
 assert(mac.blades>5e4&&mac.tiles>200,'a full prairie');assert(mac.draws<=6,mac.draws+' draws for a prairie')
 assert(mac.plants>=mac.blades&&mac.plants<mac.blades*1.2,'bunches hold the blades and little more');assert(mac.bytes<9e4)
 assert.equal(mac.least,1,'a clock for the whole picture never thins the field')
 assert.equal(run('Some other card',()=>5e6,3000).share,1,'nor one that does not notice the grass')
 const slow=run('Some other card',share=>8e6*share,3000);assert(slow.share>.2&&slow.share<.4,'a slow card gets what it can pay for')
 assert.equal(run('Some other card',share=>1e6*share,3000).share,1,'a quick card gets all of it')
}
const shell=read('source/shell.html','utf8'),order=['sward','alpine'].map(n=>shell.indexOf('./'+n+'.js'))
assert(order[0]>0&&order[1]>order[0]&&shell.includes('id="grassSetting"'))
console.log('Fields: one thing with a few facts, by place, date, fire and feet')
