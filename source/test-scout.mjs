// The land that the website describes (public/scout.wasm, public/scout.bin,
// /api/world) is the land of the game, and a game can begin at any spot of it.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createScout,local,geo,apart,searches,png} from '../public/scout-core.js'
import {surveys} from './scout-atlas.mjs'
import {registerHooks} from 'node:module'
import '../public/makings.js'
import '../public/elbow-room.js'
import '../public/effects.js'
import '../public/game-check.js'
// The server gets its wasm file as a compiled module, so do the same here.
registerHooks({load:(url,context,next)=>url.endsWith('scout.wasm')?{format:'module',shortCircuit:true,source:`import {readFileSync} from 'node:fs';export default new WebAssembly.Module(readFileSync(${JSON.stringify(new URL(url).pathname)}))`}:next(url,context)})
const {scoutWorld,limits,pair}=await import('../worker/scout.js')

// ---- The files are fresh --------------------------------------------------
const bin=gunzipSync(read('public/scout.bin')),net=gunzipSync(read('public/drainage.bin'))
{const parts=surveys();for(const [name,b] of Object.entries(parts))assert(bin.includes(b.subarray(b.length>>1,(b.length>>1)+4096)),'public/scout.bin has an old '+name+': run source/scout-atlas.mjs')}
const wasm=new WebAssembly.Instance(new WebAssembly.Module(read('public/scout.wasm')))
const scout=await createScout(wasm,new Blob([bin]).stream(),new Blob([net]).stream())
globalThis.naturalLand=true
const {m}=await import('./earth-fixture.mjs')
m.worldStreams(1);m.pondsOn(1)
let seed=7,wet=0,worst=0;const random=()=>(seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9>>>0)/4294967296
for(let i=0;i<400;i++){
 const p=[140*random()-65,360*random()-180],[x,y]=local(...p).map(Math.fround),q=scout.spot(x,y)
 worst=Math.max(worst,Math.abs(m.originalHeight(x,y)-q.z));if(q.depth>0)wet++
}
console.log('400 spots · worst difference',worst,'m ·',wet,'in water')
assert(worst<.02,'public/scout.wasm has old land: run source/forge-scout.sh, then source/scout-atlas.mjs');assert(wet>150)

// ---- Asking ----------------------------------------------------------------
const gorges=scout.find('gorge',{near:[33.31,-111.75],within:1500,sea:true,most:5});assert(gorges.length>=3)
for(const g of gorges){
 assert(Math.min(g.walls.left,g.walls.right)>=60,'a gorge has walls');assert(g.sea?.km>0)
 // The walls are there in the game, and the water between them.
 const [x,y]=local(...g.at);assert(m.waterDepth(x,y)>0,'a river in the game, too')
 const a=(g.flows+90)*Math.PI/180;for(const side of [1,-1]){let top=0;for(let d=0;d<=600;d+=20)top=Math.max(top,m.originalHeight(x+side*d*Math.sin(a),y+side*d*Math.cos(a))-g.level);assert(top>40,'a wall on each side in the game')}
}
for(const kind of Object.keys(searches)){const got=scout.find(kind,{most:3});assert(got.length>0,'some '+kind);for(const p of got)assert(p.at.every(Number.isFinite))}
{ // Downstream is downhill, and it goes on where it says.
 const r=scout.river(...gorges[0].at,20);assert(r.points.length>3)
 for(let i=1;i<r.points.length;i++){assert(r.points[i].level<=r.points[i-1].level+.5,'a river runs down');assert(r.points[i].km>r.points[i-1].km)}
}
{const l=scout.look(...gorges[0].at,600,90);assert.equal(l.land,'river');assert.equal(l.around.land.length,l.around.heights.length);assert(l.around.land.some(q=>q.includes('~')))}
{const {px,w,h}=scout.map(...gorges[0].at,3000,[]),b=new Uint8Array(await (await png({px,w,h})).arrayBuffer());assert.deepEqual([...b.slice(1,4)],[80,78,71])}

// ---- The server ------------------------------------------------------------
const files={fetch:async r=>new Response(read('public/'+new URL(r.url).pathname.slice(1)))}
const ask=async(path,env={ASSETS:files},method='GET')=>{const r=await scoutWorld(new Request('https://test.local/api/world'+path,{method}),env,'',1);return [r.status,r.headers.get('content-type').startsWith('image')?await r.arrayBuffer():await r.json(),r.headers]}
{const [code,got]=await ask('');assert.equal(code,200);assert.deepEqual(Object.keys(got.ask),['look','find','river','map','view'])}
{const [code,got,h]=await ask('/look?at='+gorges[0].at);assert.equal(code,200);assert.equal(got.land,'river');assert.equal(h.get('access-control-allow-origin'),'*')}
{const [code,got]=await ask('/find?kind=gorge&near=33.31,-111.75&within=1500&sea=1&most=1');assert.equal(code,200);assert.deepEqual(got.places[0].at,gorges[0].at)}
assert.equal((await ask('/view.png?at='+gorges[0].at+'&facing='+gorges[0].flows))[0],200)
for(const bad of ['/look','/look?at=1','/look?at=91,0','/look?at=1,2&size=0','/find?kind=castle','/find?kind=__proto__','/river?at=1,x','/map.png?at=1,1&size=1e99','/view.png?at=1,1&facing=NaN'])assert.equal((await ask(bad))[0],400,bad)
assert.equal((await ask('/nothing'))[0],404);assert.equal((await ask('/look?at=1,1',undefined,'POST'))[0],405)
{ // Each connection has its share of new questions, and then hears where to go on.
 const {DatabaseSync}=await import('node:sqlite'),db=new DatabaseSync(':memory:'),tables=read('drizzle/0004_fix_requests.sql','utf8')+'\n--> statement-breakpoint\n'+read('drizzle/0007_public_games.sql','utf8')
 const DB={prepare(q){return {bind(...v){return {run:async()=>({results:db.prepare(q).all(...v)})}}}},async batch(list){const out=[];for(const q of list)out.push(await q.run());return out}}
 const from=ip=>scoutWorld(new Request('https://test.local/api/world/look?at='+gorges[0].at,{headers:{'cf-connecting-ip':ip}}),{ASSETS:files,DB},tables,1),was=limits.questions
 limits.questions=2
 assert.deepEqual([(await from('10.0.0.1')).status,(await from('10.0.0.1')).status,(await from('10.0.0.1')).status,(await from('10.0.0.2')).status],[200,200,429,200]);limits.questions=was
}
assert.throws(()=>pair('1,2,3'));assert(limits.pictures<=100&&limits.everyonePictures<=200&&limits.opens<=200,'pictures cost computing time: ask Nathan first')

// ---- A place in a game -----------------------------------------------------
const at=gorges[0].at,down=scout.river(...at,2).points.at(-1).at
const game=over=>({id:'gorge',name:'Gorge',note:'n',intro:'i',solo:true,vars:{score:0},modes:[{id:'a',name:'A',note:''}],show:[['Score','{score}']],minutes:1,results:[{title:'Over',text:''}],
 place:{at,facing:gorges[0].flows},spots:{down},scene:{kinds:{box:{name:'Box',look:'crate',size:1}}},
 narrator:{watch:[{name:'gate',near:'down',r:5},{name:'left',near:'down',at:[-10,0]}],setup:{start:[{kind:'box',near:'down',at:[0,3]}]}},guide:[{to:'down',say:'Go'}],...over})
const {check,ownWorld}=globalThis.gameCheck,wrong=(over,text)=>{const p=check(game(over));assert(p.some(q=>q.includes(text)),text+' in '+JSON.stringify(p))}
assert.deepEqual(check(game()),[]);assert(ownWorld(game()),'a place needs a world of its own');assert(!ownWorld(game({place:undefined})))
wrong({place:{at:[85,0]}},'80 degrees');wrong({place:{at:[1]}},'game.place.at');wrong({place:{facing:3}},'at is missing');wrong({place:{at,facing:400}},'facing');wrong({solo:false},'needs solo:true')
wrong({spots:{down:[at[0]+1,at[1]]}},'At most 20');wrong({spots:{player:down}},'already taken');wrong({spots:{gate:down}},'already taken')
{const g=game();delete g.place;assert(check(g).some(q=>q.includes('needs place')))}
wrong({guide:[{to:'nowhere',say:'Go'}]},'nowhere')
{ // Named spots stand where the map has them, seen from the start of the game.
 const o=local(...at),d=local(...down),yaw=gorges[0].flows*Math.PI/180,g=game()
 const createCast=Function(read('public/game-cast.js','utf8')+'\nreturn createCast')()
 const cast=createCast(g.scene,{floor:()=>0,gravity:()=>9.8,player:()=>({p:[...o,1],v:[0,0,0],yaw}),walk:()=>0},()=>{},3,{watch:g.narrator.watch,setup:g.narrator.setup,spots:{down:d}})
 cast.begin({read:()=>0});const box=cast.actors.find(a=>a.kind==='box')
 const [x,y]=[d[0]+3*Math.sin(yaw),d[1]+3*Math.cos(yaw)];assert(Math.hypot(box.p[0]-x,box.p[1]-y)<.6,'a box beside the spot '+box.p+' '+[x,y])
 const left=cast.whereIs('left');assert(Math.hypot(left[0]-d[0]+10*Math.cos(yaw),left[1]-d[1]-10*Math.sin(yaw))<.1);assert(apart(geo(...left),down)<.02)
}
// What the instructions show is true.
{
 const text=read('docs/games-api.md','utf8');for(const kind of Object.keys(searches))assert(text.includes('`'+kind+'`'),kind+' is in the guide')
 const [,place]=text.match(/"place": (\{.*?\}),\n/),[,spots]=text.match(/"spots": (\{.*?\})\n/)
 assert.deepEqual(check(game({place:JSON.parse(place),spots:{down:JSON.parse(place).at,...JSON.parse(spots)}})),[]);for(const p of [JSON.parse(place).at,...Object.values(JSON.parse(spots))])assert.equal(scout.look(...p,600).land,'river',p+' is on the river')
}
console.log('Looking around the Earth and places in games passed')
