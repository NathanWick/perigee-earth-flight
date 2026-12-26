// The gravity beam takes everybody: those who live by the clock alone and those
// of a running game. They come down again and go on.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const lib=['effects','physics','universe','alpine','wild','aiming','forge','reserves','lives','weighing','natures','decide','kinds','things','urges','herd','wayfinder','sanctuary','companions','characters','jobs','trail'].map(n=>read('public/'+n+'.js','utf8')).join('\n').replace('let m,config,nHull','let m=wasm,config=values,nHull')
function game(){
 const stub=()=>({children:[],querySelector:stub,after(){},style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){}},append(...e){this.children.push(...e)},replaceChildren(...e){this.children=e},setAttribute(){},addEventListener(){}}),el={},data=new Map()
 const $=id=>el[id]??=stub();$('toolTabs').children=[stub(),stub(),stub()]
 return Function('wasm','values','$','document','window','localStorage',`
 const pen=globalThis.pen
 let s,handlers={},keys={},panel='',paused=false,audio=false,canvas=window,joyX=0,joyY=0,joined=false,pendingFlight,firstPerson,mobileDisplay=false,pad={using:false}
 const fieldcraft={swish(){}},displays=()=>{},notify=()=>{},openPanel=()=>{},lineElement=()=>document.createElement()
 ${lib}
 s=home();forge.attach(wasm);companions.attach(wasm);trail.attach(wasm,values)
 globalThis.civic={populate(x,y,t,push){for(const r of pen){r.x=20+t*.1;r.y=0;r.z=wasm.elevation(r.x,0);r.a=0;push(r,-3)}}}
 return {things,trail,park,companions,herd,view,displace,local:alpine.local,get q(){return s}}`)(m,c,$,{...stub(),body:stub(),createElement:stub},stub(),{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)})
}
// Somebody of the zoo is where the clock says, until somebody strong comes.
{
 globalThis.pen=[{id:5,type:0,scale:1.4,color:0,phase:0,motion:0,publicPen:true}]
 const g=game(),q=g.q,[cow]=pen;q.walk=true;g.displace(q,...[20,-8].map((v,i)=>v-g.local(q)[i]));q.feet=m.elevation(20,-8)
 const frame=(dt=1/30)=>{q.time+=dt;const [x,y]=g.local(q),p=g.view(q);c.set([x,y,p.h,p.time,0,0,p.fov,...p.basis.flat()]);c[21]=q.feet;g.companions.prepare(p,c,[])}
 frame();frame()
 const line={x:20,y:-8,z:q.feet+1.7,u:0,v:1,w:-.05},rows=()=>g.things.loose(line,26).filter(o=>o.key===cow)
 assert.equal(rows().length,1,'in reach');assert(rows()[0].kg>50)
 const body=rows()[0].hold(),ground=cow.z
 for(let i=0;i<60;i++){const v=body.velocity();body.push([-v[0],-v[1],3-v[2]]);frame()}
 assert(cow.z>ground+3,'up in the air '+(cow.z-ground));assert(cow.flat&&cow.motion===1,'legs in the air')
 body.push([-14,0,2]);let t=0;for(;t<20&&(cow.flat||t<.5);t+=1/30)frame()
 assert(t<8,'on its legs again after '+t);assert(cow.x<15,'where it was thrown '+cow.x);assert(Math.abs(cow.z-m.footing(cow.x,cow.y,cow.z+.5))<.1,'on the ground')
 let last=cow.x;for(t=0;t<60&&body.alive();t+=1/30){frame();assert(Math.abs(cow.x-last)<.6,'no leap on the way home');last=cow.x}
 assert(!body.alive()&&t<40,'back in its place after '+t);frame()
}
// Whoever has legs in a game stops walking and thinking while off the ground.
{
 for(const n of ['makings','elbow-room'])Function(read('public/'+n+'.js','utf8'))()
 const createCast=Function(read('public/game-cast.js','utf8')+'\nreturn createCast')()
 const cast=createCast({kinds:{guard:{name:'Guard',person:'ranger',size:1}},start:[{kind:'guard',at:[0,8]}]},{floor:()=>0,gravity:()=>9.8,player:()=>({p:[0,0,1],v:[0,0,0],yaw:0}),walk:()=>0},()=>{},3,{watch:[],setup:{start:[{kind:'guard',at:[0,8]}]}})
 cast.begin({read:()=>0});const a=cast.actors.find(a=>a.kind==='guard');assert(a&&cast.legs(a))
 const from=[...a.p];a.tossed=true;a.v=[6,0,8];let top=0,t=0
 for(;t<6&&a.tossed;t+=1/60){cast.step();top=Math.max(top,a.p[2])}
 assert(top>from[2]+2.5&&a.p[0]>from[0]+5,'thrown to '+a.p);assert(!a.tossed&&t<5&&a.p[2]<from[2]+.6,'and down again')
}
console.log('Whoever lives by the clock or in a game can be lifted, falls and walks on')
