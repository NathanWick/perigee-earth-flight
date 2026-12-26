// What moves in a game moves evenly in the picture, whatever the frame rate,
// and a long board beside the eye doesn't reach through nearer things.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
import {ark,arkKind} from './ark.mjs'
const file=n=>read('public/'+n+'.js','utf8')
Object.assign(globalThis,{window:globalThis,s:{body:0},localGravity:()=>9.81,gravityHere:()=>9.81,mix:(a,b,t)=>a+(b-a)*t})
;(0,eval)(['makings','elbow-room','frames','warmth','effects','weighing','game-check','bodies','afloat','decks'].map(file).join('\n')+';globalThis.physicalBodies=physicalBodies')
const createCast=(0,eval)(file('game-cast')+';createCast'),source=file('games')
const carve=(0,eval)('(()=>{'+source.slice(source.indexOf(' function carve'),source.indexOf(' // One row for each solid'))+';return carve})()')
const ship={...arkKind,model:carve(ark),size:1,r:8}
let seed=5;const random=()=>(seed=seed*16807%2147483647)/2147483647
// How much the speed changes between two pictures, at uneven moments.
function uneven(cast,read,frames=200){
 let was,speed,worst=0
 for(let i=0;i<frames;i++){
  const dt=.004+.02*random();cast.advance(dt);const p=read()
  if(was){const v=p.map((q,j)=>(q-was[j])/dt);if(speed)worst=Math.max(worst,Math.hypot(...v.map((q,j)=>q-speed[j])));speed=v}
  was=[...p]
 }
 return worst
}
const world={sea:()=>[0,0,0,0,0],floor:()=>0,depth:()=>0,gravity:()=>9.81,player:()=>({p:[500,500,1],v:[0,0,0],yaw:0}),walk:()=>0}
{
 // A ball that flies straight, one that turns, and one held in the hand of another.
 const cast=createCast({kinds:{ball:{name:'Ball',look:'crate',r:.3,weight:0,drag:0,solid:false},carrier:{name:'Carrier',look:'crate',r:.4,weight:0,drag:0,holds:1,solid:false}}},world,()=>{},3,{setup:{}});cast.begin({signals:[]})
 const ball=cast.make('ball',{p:[0,0,50],v:[7,3,0]});assert(ball,'a ball')
 assert(uneven(cast,()=>ball.p)>1,'between the steps it stands still')
 const even=uneven(cast,()=>(ball.shown||ball).p);assert(even<.001,'it is drawn gliding: '+even)
 ball.w=[0,0,2];cast.advance(1/60)
 let old,least=9,most=0
 for(let i=0;i<120;i++){const dt=.006+.01*random();cast.advance(dt);const f=(ball.shown||ball).axes[0],a=Math.atan2(f[1],f[0]);if(old!==undefined&&i>4){const w=Math.abs(Math.atan2(Math.sin(a-old),Math.cos(a-old)))/dt;least=Math.min(least,w);most=Math.max(most,w)}old=a}
 assert(least>1.99&&most<2.01,`it turns evenly: ${least} to ${most}`)
 // It never shows where it has not been.
 cast.advance(.0101);const at=(ball.shown||ball).p[0];assert(at<=ball.p[0]+1e-9&&at>=ball.old[0]-1e-9)
 // Put somewhere else, it is there at once and not on the way.
 ball.old=[...ball.p];ball.p=[900,0,50];cast.advance(0);assert.equal((ball.shown||ball).p[0],900)
}
{
 // An animal that walks back to its place on a ship that sails.
 const cast=createCast({kinds:{ark:{...ship,holds:4,berths:[[0,0,0,0],[4,0,0,0]]},cow:{name:'Cow',look:'crate',beast:1,size:1,r:.6,hover:.7,kg:400,carried:true}}},
  {...world,sea:()=>[14,14,0,0,0],depth:()=>14},()=>{},3,{setup:{start:[{kind:'ark',at:[0,0]},{kind:'cow',aboard:'ark',berth:1}]}})
 cast.begin({signals:[]});for(let i=0;i<300;i++)cast.step()
 const a=cast.actors.find(o=>o.kind==='ark'),cow=cast.actors.find(o=>o.kind==='cow')
 cow.slid=[1.6,0];a.astir=true;cast.advance(1/60)
 let walked=0;for(let i=0;i<500&&!walked;i++){cast.step();walked=cow.slid[0]<1.5}
 assert(walked,'it walks home')
 const even=uneven(cast,()=>frames.local(a,cow.p),40);assert(even<.02,'and glides along the deck: '+even)
}
{
 // A pen on the ship with a cow in it. Both are where the deck is, between steps too.
 const cast=createCast({kinds:{ark:{...ship,holds:4,berths:[[0,0,0,0]]},pen:{name:'Pen',look:'pen',model:carve({parts:[{shape:'box',size:[3,3,.2],color:'#aa7744'}]}),size:1,r:1.5,aboard:true,holds:2,berths:[[.5,.4,.1,0]]},cow:{name:'Cow',look:'crate',beast:1,size:1,r:.6,hover:.7,kg:400,carried:true}}},
  {...world,sea:()=>[14,14,0,0,0],depth:()=>14},()=>{},3,{setup:{start:[{kind:'ark',at:[0,0]},{kind:'pen',aboard:'ark'},{kind:'cow',aboard:'pen'}]}})
 cast.begin({signals:[]});for(let i=0;i<300;i++)cast.step()
 const a=cast.actors.find(o=>o.kind==='ark'),cow=cast.actors.find(o=>o.kind==='cow'),first=(cast.advance(0),frames.local(a,cow.p));assert.equal(cow.holder.kind,'pen')
 let off=0;for(let i=0;i<90;i++){a.v=[6,2,0];a.body.spin=.05;cast.advance(.004+.02*random());off=Math.max(off,Math.hypot(...frames.local(a,cow.p).map((q,j)=>q-first[j])))}
 assert(off<1e-5,'a cow in a pen on board stays where it stands: '+off)
}
// ---- The engine --------------------------------------------------------------
const c=new Float32Array(m.memory.buffer,m.config(),256),pieces=(0,eval)(file('pieces')+';pieces')
const x=3589362,y=-7794872,z=m.elevation(x,y);let t=30,herd=0
function frame(){
 c.fill(0);c.set([x,y,1.72,t+=.2,0,-1,1.235,1,0,0,0,0,1,0,1,0,0]);c[20]=c[128]=c[131]=1;c[21]=z;c[22]=1.72
 c.set([1,-.6,0,.8,1,1,-.6,0,.8,0],170);c[130]=herd;m.render(320,180,2,0)
 return new Float32Array(m.memory.buffer,m.geometry(),m.triangles()*12)
}
{
 // A board of 120 m that runs past the eye, 3 m to the side.
 // It glows in a colour of its own, so its triangles are easy to find.
 const sizes=row=>{
  globalThis.games={rows:[row]};pieces.draw(m,x,y)
  const v=frame(),ink=new Uint8Array(v.buffer,v.byteOffset,v.byteLength),out=[]
  for(let k=0;k<v.length;k+=12){
   if(![0,1,2].every(i=>{const q=4*(k+4*i+3);return ink[q+3]===0x40&&ink[q]>180&&ink[q+1]<80&&ink[q+2]>180}))continue
   const e=(i,j)=>Math.hypot(v[k+4*i]-v[k+4*j],v[k+4*i+1]-v[k+4*j+1],v[k+4*i+2]-v[k+4*j+2]);out.push(Math.max(e(0,1),e(1,2),e(2,0)))
  }
  return out
 }
 for(const [id,name] of [[16,'board'],[18,'mast']]){
  const long=id===16?[60,.2,.3]:[.2,.2,60],axes=id===16?[[0,1,0],[1,0,0]]:[[1,0,0],[0,0,1]]
  const row={kind:{id},p:[x+3,y+20,z+2],axes,size:60,paint:0xff00ff,style:1,more:[...long,1,.2,0]},list=sizes(row)
  assert(list.length>100,'the '+name+' is drawn in pieces')
  assert(Math.max(...list)<8.6,'no face of the '+name+' reaches from the eye to its far end')
 }
 // What is short stays as cheap as it was.
 const small=sizes({kind:{id:16},p:[x+3,y+20,z+2],axes:[[0,1,0],[1,0,0]],size:3,paint:0xff00ff,style:1,more:[2.9,.2,.3,1,.2,0]}).length
 assert(small>0&&small<=12,'a short board has twelve triangles, not '+small);globalThis.games={rows:[]};pieces.draw(m,x,y)
}
{
 // An animal on a deck leans exactly as far as the deck, also by a hair.
 const pet=new Float32Array(m.memory.buffer,m.petBuffer(),16),code=v=>Math.round(2048*v)+1024
 const stand=(pitch,roll)=>{
  pet.fill(0);pet.set([7,0,9,x,y+6,0,1,0,0,0x1000000,-3,0,0,z,-3-2048*code(pitch)-code(roll)]);herd=1
  frame();return new Float32Array(m.memory.buffer,m.geometry()+16*m.stillEnd(),4*(m.herdEnd()-m.stillEnd())).slice()
 }
 stand(0,0);const flat=stand(0,0);assert(flat.length>400,'the animal is drawn')
 let top=0;for(let k=0;k<flat.length;k+=4)if(flat[k+1]>flat[4*top+1])top=k/4
 const moved=lean=>{const now=stand(0,lean);assert.equal(now.length,flat.length);return Math.hypot(now[4*top]-flat[4*top],now[4*top+2]-flat[4*top+2])/lean}
 const far=moved(.05);assert(far>.4,'its head goes to the side')
 for(const lean of [.0015,.004,.011])assert(Math.abs(moved(lean)/far-1)<.05,`a deck that leans by ${lean} moves it ${(moved(lean)/far).toFixed(2)} times as far as it should`)
}
console.log('Even motion between steps, long boards beside the eye and animals on a deck passed')
