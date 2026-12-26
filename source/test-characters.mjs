// Everyone in public/characters.js shares one set of abilities. A newcomer
// from another file must get all of them, saves and rooms must keep knowing
// the first ten people, and any proportions must stay drawable.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256),data=new Map(),els={}
const stub=()=>({children:[],dataset:{},setAttribute(){},after(){},append(b){this.children.push(b);if(b)els[b.id]=b},querySelector(q){return this[q]??=stub()},showModal(){},close(){},style:{},firstChild:{style:{}},lastChild:{}})
const $=id=>els[id]??=stub()
const lib=['effects','physics','universe','wild','lives','weighing','natures','decide','kinds','things','herd','session','characters','jobs','elbow-room','trail'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('return {flush:save,attach','return {flush:save,state,actors:()=>actors,guards,wounds,down,hurt,personKey,converse,locate,attach')
const reserveData=read('public/reserves.js','utf8').split('function reservePoint')[0]
Function('m','c','$','document','localStorage','assert','read',reserveData+lib+`
let s=home(),panel='',joined=false,forge={enabled:false},audio=false,paused=false,sun=.8,said=[]
const crewMotion={pose:()=>({}),packet(){}},fieldcraft={lit:false,swish(){},reward(){}},pad={using:false}
function notify(t){said.push(t)}
function menu(){}
const alpine={local:p=>[(p.lon-HOME_LON)*R*Math.cos(HOME_LAT),(p.lat-HOME_LAT)*R]}
const pilotId='b',peers=new Map();let room=''
globalThis.document=document
liveWorld.attach(m);trail.attach(m,c);trail.select(-1)
let X=0,Y=0
function frame(dt=1/30){
 s.time+=dt;s.lat=HOME_LAT+Y/R;s.lon=HOME_LON+X/(R*Math.cos(HOME_LAT))
 const p=view(s);c[20]=1;c[21]=m.footing(X,Y,m.terrainLevel(X,Y)+1.5);c.set(p.basis.flat(),7);trail.frame(p,X,Y)
}
const play=(x,y,seconds)=>{X=x;Y=y;for(let i=0;i<seconds*30;i++)frame()}
const who=id=>trail.actors().find(o=>o.who===id),gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
// The first ten keep the names, homes and numbers that saves and rooms use.
assert.deepEqual(characters.list.map(p=>p.id),['4:2.65:5.8','5:-4.8:6.4','6:6.8:-1','3:-3736:-19','3:-3425:51','3:97:3599','3:-3607:3679','3:3594:-3520','3:3603:-124','3:174:1630'])
assert.deepEqual(characters.list.map(p=>p.key),[1,2,3,4,5,6,7,8,9,10])
// Mistakes are caught when a person is added, not when somebody meets them.
for(const bad of [{id:'x'},{id:'mira',name:'M',x:1,y:1},{id:'x',name:'X',x:2.65,y:5.8},{id:'x',name:'X',x:1,y:1,look:{hed:2}},{id:'x',name:'X',x:1,y:1,look:{cut:'mohawk'}},{id:'x',name:'X',x:1,y:1,look:{height:NaN}},{id:'x',name:'X',x:1,y:1,look:{coat:'red'}},{id:'x',name:'X',x:1,y:1,traits:{runs:2}},{id:'x',name:'X',x:1,y:1,role:'king'}])
 assert.throws(()=>characters.add(bad))
assert.equal(characters.list.length,10)
// Newcomers may arrive after the world has started.
play(14,20,1)
const A=[0,12],B=[-2.5,12],C=[2.5,12]
characters.add({id:'ann',name:'Ann',title:'Baker',place:'Test',x:A[0],y:A[1],look:{height:.62,head:2.1,eyes:1.8,legs:.6},says:['One','Two']})
characters.add({id:'bo',name:'Bo',x:B[0],y:B[1],look:{cut:'spikes'},traits:{fight:{when:'struck'},nerve:.3,health:200}})
characters.add({id:'cy',name:'Cy',x:C[0],y:C[1],traits:{chatty:0,roam:20,walk:1.5}})
play(14,20,1)
assert(who('ann')&&who('bo')&&who('cy'))
assert.equal(new Set(characters.list.map(p=>p.key)).size,13)
// Someone whose place is missing from this world stays away with it.
let built=false;characters.add({id:'di',name:'Di',x:12,y:27,there:()=>built});play(14,20,.2);assert(!who('di'))
built=true;characters.refresh();play(14,20,.2);assert(who('di'));built=false;characters.refresh();play(14,20,.2);assert(!who('di'))
// They walk about, and a wide roamer goes farther.
let far={ann:0,cy:0};for(let i=0;i<90;i++){play(0,1,1);for(const k in far)far[k]=Math.max(far[k],gap(who(k),characters.find(k)))}
assert(far.ann>.8&&far.ann<5&&far.cy>far.ann,'strolls '+JSON.stringify(far))
// Anyone can be talked to and asked along, then left to go home.
play(who('ann').x,who('ann').y-1.5,.2);trail.converse()
assert.equal($('ranger').h2.textContent,'Ann');assert.equal($('ranger').p.textContent,'One')
$('otherJob').onclick();assert.equal($('ranger').p.textContent,'Two')
$('walkAlong').onclick()
const start=[X,Y];for(let i=1;i<=40;i++)play(mix(start[0],3,i/40),mix(start[1],-25,i/40),.5)
play(X,Y,4);assert(gap(who('ann'),{x:X,y:Y})<4,'Ann kept up: '+gap(who('ann'),{x:X,y:Y}))
who('ann').follows=false;const led=gap(who('ann'),characters.find('ann'));play(X,Y,12);assert(gap(who('ann'),characters.find('ann'))<led-4,'Ann heads home')
// Three asked along at once stop side by side, not all on one spot.
{
 const pals=['ann','bo','cy'].map(who);for(const o of pals){o.follows=true;[o.x,o.y]=[X,Y-7];o.z=m.footing(o.x,o.y,m.terrainLevel(o.x,o.y)+1.5)}
 play(X,Y,1);assert(Math.min(gap(pals[0],pals[1]),gap(pals[1],pals[2]),gap(pals[0],pals[2]))>.5,'still one heap')
 play(X,Y,9);const near=Math.min(gap(pals[0],pals[1]),gap(pals[1],pals[2]),gap(pals[0],pals[2]));assert(near>.5,'stand in each other: '+near)
 for(const o of pals){assert(gap(o,{x:X,y:Y})<4.5);o.follows=false}
 play(X,Y,12)
}
// A blow: one runs, the fighter hits back until their nerve goes.
play(0,8,1)
const ann=who('ann'),before=gap(ann,{x:X,y:Y});let bo=who('bo')
play(bo.x-1.5,bo.y,.1);trail.hurt(bo,true,0);trail.state.hp=100
play(X,Y,5);bo=who('bo');assert(bo.angry>0&&trail.state.hp<100,'Bo fights back')
for(let i=0;i<5&&!trail.down.get(bo.id);i++)trail.hurt(bo,true,0);play(X,Y,2)
assert(trail.wounds.get(bo.id).hp<=60);bo=who('bo');assert(/Retreat|cover/.test(bo.mode),'Bo gives up: '+bo.mode)
trail.hurt(bo,true,0);trail.hurt(bo,true,0);assert(said.some(t=>/Bo is out of breath/.test(t)));play(X,Y,13);assert(who('bo'),'back after a rest')
// Fire moves everyone, quest givers too.
X=0;Y=12;play(0,12,1)
const mira=who('mira'),from={x:mira.x,y:mira.y}
globalThis.wildfire={active:true,fires:[{x:mira.x+2,y:mira.y,span:4,size:8,live:[{x:mira.x+2,y:mira.y}]}]}
const flame={x:mira.x+2,y:mira.y}
play(0,12,4);assert(gap(who('mira'),flame)>7,'Mira leaves the flames');assert(!/cover/.test(who('mira').mode),'distance, not cover');delete globalThis.wildfire
// A sentinel is the same kind of person with other traits.
const post=characters.find('sentinel.7');let hp=trail.state.hp=100
play(post.x+60,post.y,20);assert(gap(who('sentinel.7'),post)<5);const idle=gap(who('sentinel.7'),post)
play(post.x+3,post.y,6);assert(trail.state.hp<100,'the sentinel still attacks')
console.log('Newcomers stroll, talk, follow, flee, fight and rest like everyone else')
// Odd proportions stay finite and inside the budget.
const wears=new Int32Array(m.memory.buffer,m.castWears(),64),looks=new Float32Array(m.memory.buffer,m.castLooks(),128*32),scene=new Float32Array(m.memory.buffer,m.trailObjects(),512)
const draw=(look,d)=>{
 c.fill(0);scene.fill(0);c.set([0,-3.6,1.15,1.4,0,-1,1.235,1,0,0,0,0,1,0,1,0,0],0)
 c[20]=c[128]=c[170]=c[131]=c[132]=c[134]=c[144]=1;c.set([1,.46,-.62,.64,.7,.45,.46,-.62,.64],170);c[21]=m.elevation(0,-3.6);c[247]=1
 scene.set([4,0,-3.6+d,m.elevation(0,-3.6+d),-Math.PI/2,0,0,0]);wears[0]=look
 m.prepareFrame(960,540,1,0);const a=m.visualPass(1),b=m.visualPass(2)
 for(const v of new Float32Array(m.memory.buffer,m.geometry()+a*16,(b-a)*4).filter((v,i)=>i%4<3))if(!Number.isFinite(v))throw new Error('not finite')
 return b-a
}
for(const cut of characters.cuts)for(const hat of ['none','cap','hood']){
 const p=characters.add({id:cut+hat,name:'T',x:900+characters.list.length,y:900,look:{cut,hat,height:.5+Math.random(),head:2,eyes:2,belly:1,legs:.6,hem:.5}})
 const near=draw(p.look,2.6);assert(near>4000&&near<40000,cut+' '+near);assert(draw(p.look,80)<4500)
}
looks.fill(-1e9,0,32);draw(1,2.6);looks.fill(1e9,0,32);draw(1,2.6)
console.log('Every hair and hat drawn at odd proportions')
// Anyone's look can be worn. It is a picture on the player's own joints.
const shot=id=>{characters.wear(0,id);const at=m.gearPortrait(id?11:0,-1,1.3,-.3);let h=0;for(const v of new Uint32Array(m.memory.buffer,at,480*600))h=Math.imul(h,31)+v|0;characters.wear(0,'');return h}
const plainSuit=shot('')
const ids=['mira','rowan','ivo','sentinel.1','ann','baldhood','beehivenone'],seen=ids.map(shot)
assert.equal(new Set([plainSuit,...seen]).size,ids.length+1,'each look is its own picture')
assert.equal(shot(''),plainSuit,'taking it off leaves nothing behind')
// The village shows trolls until somebody picks the people, and remembers it.
assert.equal(localStorage.getItem('nmc.villageTrolls')??null,null);assert.equal($('villageFolk').value,'trolls')
$('villageFolk').value='people';$('villageFolk').onchange();assert.notEqual(shot('mira'),seen[0],'people instead of trolls');assert.equal(localStorage.getItem('nmc.villageTrolls'),'0')
$('villageFolk').value='trolls';$('villageFolk').onchange();assert.equal(shot('mira'),seen[0],'and back');assert.equal(localStorage.getItem('nmc.villageTrolls'),'1')
// Others in a room see it, from the fraction of a number old pages ignore.
assert.equal(new Set(characters.list.map(p=>characters.sign(p.who))).size,characters.list.length)
globalThis.pilotStyle=11;globalThis.pilotLook='ann'
const sent=trail.kit();assert(sent.length===6&&sent.every(v=>Number.isFinite(v)&&Math.abs(v)<=100));assert.equal(sent[1]>>3,0)
globalThis.pilotStyle=3;const suit=trail.kit();assert.equal(Math.trunc(sent[0]),suit[0]);assert.equal(suit[1]>>3,3);globalThis.pilotStyle=0
const callsign=id=>id
function crowd(id,d=6){
 c.fill(0);scene.fill(0);c.set([0,-3.6,1.15,1.4,0,-1,1.235,1,0,0,0,0,1,0,1,0,0],0)
 c[20]=c[128]=c[170]=c[131]=c[132]=c[134]=c[144]=1;c.set([1,.46,-.62,.64,.7,.45,.46,-.62,.64],170);c[21]=m.elevation(0,-3.6);c[25]=11
 for(let i=0;i<11;i++){
  c.set([(i-5)*.9,d,0,Math.PI,0,1],26+6*i)
  globalThis.pilotLook=id;globalThis.pilotStyle=id?11:0;liveWorld.guest({a:Object.assign(Array(23),{19:trail.kit()})},i,'Friend')
 }
 globalThis.pilotStyle=0;globalThis.pilotLook=''
 m.prepareFrame(960,540,1,0);const a=m.visualPass(1),b=m.visualPass(2);let h=b-a
 for(const [i,v] of new Float32Array(m.memory.buffer,m.geometry()+a*16,(b-a)*4).entries())if(i%4<3&&!Number.isFinite(v))throw new Error('not finite')
 return h
}
const usual=crowd(''),masked=crowd('mira')
assert.notEqual(masked,usual,'guests wear it too');assert(masked<190000,'a room of masks '+masked);assert.equal(crowd(''),usual)
for(const id of ['ann','baldhood'])crowd(id)
// A look made in the character creator belongs to nobody and is worn like the
// others, by this player or, sent as numbers, by a friend in a room.
{
 const look={hair:0xd8434e,cut:'curls',hat:'cap',coat:0x2f5fb3},rows=characters.pack(look);characters.make('toon.1',look,'Pip')
 assert.equal(rows.length,29);assert(rows.every((v,i)=>i<10?Number.isInteger(v)&&v>=0&&v<=0xffffff:v>=0&&v<=20),'the server takes it')
 const toon=shot('toon.1');assert(![plainSuit,...seen].includes(toon));assert.equal(shot(look),toon);assert.equal(shot(rows),toon);assert.equal(shot(''),plainSuit)
 assert(!characters.list.some(p=>p.who==='toon.1'));assert(!characters.looks().some(p=>p.who==='toon.1'));assert.equal(characters.find('toon.1').name,'Pip')
 assert.throws(()=>characters.make('mira',look));assert.throws(()=>characters.make('toon.2',{cut:'mohawk'}))
 for(let i=1;i<=12;i++)assert.equal(characters.signed(characters.sign('toon.'+i)),'','no toon passes for somebody else on an older page')
 characters.wear(0,'mira');for(let k=1;k<12;k++)characters.wear(k,characters.pack({...look,coat:k}))
 characters.redress();characters.wear(0,'');assert.equal(shot('toon.1'),toon)
 for(let k=1;k<12;k++)characters.wear(k,'')
 // The creator looks closer, and leaves the picture as it was.
 m.portraitLens(.04,3.3);assert.notEqual(shot('toon.1'),toon);m.portraitLens(.77,1);assert.equal(shot('toon.1'),toon)
 characters.make('toon.1',null);assert(!characters.find('toon.1'))
}
console.log('Any look can be worn, alone and by a full room:',usual,'vertices, or',masked,'with masks')
`)(m,c,$,{createElement:stub,body:stub()},{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)},assert,read)
