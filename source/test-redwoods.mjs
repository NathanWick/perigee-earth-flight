// The giant redwoods: only in California, as solid as they look, felled,
// saved, picked up and burnt like every other tree.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game,cut,frame,draw,stems,restore,wasm,data} from './timber-fixture.mjs'
const X=lon=>(lon+111.7462)*.835711526/.000008993216,Y=lat=>(lat-33.31)/.000008993216
const count=(lon,lat,r=500)=>{const all=[];for(let i=-r;i<=r;i+=23)for(let j=-r;j<=r;j+=23){const x=X(lon)+i,y=Y(lat)+j,h=wasm.giantSpot(x,y);if(h)all.push(h)}return all}

// Where they grow, and where they don't.
for(const [name,lon,lat] of [['the north coast',-124,41.3],['Humboldt',-123.95,40.3],['the Sierra',-118.75,36.56]]){
 const all=count(lon,lat);assert(all.length>60,name+' '+all.length)
 for(const h of all)assert(h>=1&&h<=86,name+' '+h)
 const tall=all.filter(h=>h>21);assert(tall.length>.7*all.length);assert(tall.every(h=>h===Math.round(h)),'whole metres')
 assert(Math.max(...tall)>=75,'tall ones on '+name)
}
for(const [name,lon,lat] of [['the village',-111.7462,33.31],['Oregon',-123.9,43],['Death Valley',-116.8,36.4],['the ocean',-125.5,41.3],['Vermont',-72.7,44],['Germany',10.6,51.8]])assert.equal(count(lon,lat).length,0,name)

// Fell the nearest of them with a plain axe.
const gx=X(-124),gy=Y(41.3);let spot=null
game.at(gx,gy);frame(.05);draw()
const near=()=>{for(let r=0;r<200;r+=2)for(let a=0;a<6.28;a+=.4){
 const x=gx+r*Math.cos(a),y=gy+r*Math.sin(a);game.at(x,y);game.s.yaw=a;game.s.tilt=.05;frame(.05)
 const t=game.kit.target;if(t&&!t.wood&&!t.stump&&t.h>60)return {...t}
}}
spot=near();assert(spot,'a giant within reach of the axe')
const thick=wasm.giantRadius(spot.x,spot.y,spot.h);assert(thick>1.8&&thick<4.5,'thick '+thick)
assert(spot.need>=12&&spot.need<=26,'blows '+spot.need)
{const a=.6,d=thick+2.1;game.at(spot.x-d*Math.sin(a),spot.y-d*Math.cos(a));game.s.yaw=a;game.s.tilt=.05;frame(.05)}
let blows=0
while(blows<40&&game.kit.target?.key===spot.key&&!game.kit.target.stump){assert(cut());blows++;frame(.25);frame(.32)}
assert(Math.abs(blows-spot.need)<=1,'as many blows as it says '+blows+' of '+spot.need)
for(let i=0;i<120;i++)frame(.1);draw()
const rows=()=>Array.from({length:wasm.stemCount?.()??8},(_,i)=>Array.from(stems.slice(i*16,i*16+16)))
const own=()=>rows().find(r=>r[9]===spot.x&&r[10]===spot.y||Math.hypot(r[9]-spot.x,r[10]-spot.y)<1.5)
const span=p=>Math.hypot(p[0]-p[3],p[1]-p[4],p[2]-p[5])
const felled=own();assert(felled,'it lies there')
assert(span(felled)>.85*spot.h&&span(felled)<spot.h,'its whole length '+span(felled)+' of '+spot.h)
assert(felled[6]>1.5,'as thick on the ground '+felled[6])

// The save keeps it in the old format, and it comes back the same.
const vault=read('public/world-vault.js','utf8')
const valid=Function(vault.slice(vault.indexOf(' function validEdit('),vault.indexOf(' function unpack('))+';return validEdit')()
for(const e of JSON.parse(data.get('pg10:solo')))assert(valid(e),JSON.stringify(e))
const [px,py]=game.local()
restore(new Map(data));game.at(px,py);frame(.05);draw()
const back=own();assert(back,'still there after a reload')
felled.forEach((v,i)=>assert(Math.abs(v-back[i])<.05,'reload '+i+' '+v+' '+back[i]))

// Pick it up, walk, and put it down again.
const f=.04,mid=[0,1].map(j=>back[j]+f*(back[j+3]-back[j])),len=Math.hypot(back[3]-back[0],back[4]-back[1])
let lifted=false
for(const side of [1,-1]){
 const u=side*(back[4]-back[1])/len,v=-side*(back[3]-back[0])/len,off=back[6]+1.1
 game.at(mid[0]+off*u,mid[1]+off*v);game.s.yaw=Math.atan2(-u,-v);game.s.tilt=.1;frame(.05);draw()
 if(game.kit.canMove&&game.kit.beamKey('KeyF')){lifted=true;break}
}
assert(lifted,'any tool may pick it up')
for(let i=0;i<20;i++)frame(.05);draw()
assert(Math.abs(span(own())-span(back))<.05,'the same tree in hand')
assert(game.kit.beamKey('Backspace'));for(let i=0;i<80;i++)frame(.05);draw()
assert(own()[2]<wasm.terrainLevel(own()[0],own()[1])+5,'down again')
console.log('Redwoods:',blows,'blows for',spot.h,'m,',(2*thick).toFixed(1),'m thick')

// Fire runs through the litter under them, from one far tree to the next.
{
 const {m}=await import('./earth-fixture.mjs')
 Function(read('public/matter.js','utf8'))();m.resetWorld()
 const g={groundId:0,godMode:{record(){}},atmosphere:{wind:()=>[9,2],rain:()=>0,emit(){},cancel(){}}}
 const fire=Function('globalThis','alpine','forge','fieldcraft','room','notify',read('public/wildfire.js','utf8')+';return globalThis.wildfire')(
  g,{hydro:()=>m,local:q=>[q.x,q.y],notice:m.noticeWait},{godEdit:(x,y,r,k)=>m.edit(x,y,r,k)?'e':null},{timberNear:()=>false},'',()=>{})
 const f=fire.ignite(spot.x+5,spot.y+12,{power:3,seed:3})
 for(let t=0;fire.burning&&t<900;t+=.25)fire.step({rain:0},.25)
 assert(f.burnt>300&&f.span>100,'a forest fire '+f.burnt+' '+f.span)
 console.log('A fire there spreads over',Math.round(f.span),'m')
}
