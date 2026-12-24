// Herds, crowds and flames can be handed to the graphics card as tubes, ovals and
// rings. Built out again, those parts must be the very triangles the engine
// draws in the usual version, in the same place and colour, and an animal must
// be as easy to pick out. The usual version is the default and hands over
// nothing.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const view=(at,n)=>new Float32Array(m.memory.buffer,at,n),c=view(m.config(),256),scene=view(m.trailObjects(),512)
// Far bodies may keep their last pose for a moment. Compare fresh ones.
m.noticeEnable(0)
m.terrainBands();m.renderRange(2);m.treeRange(2.5)
function stand(y,time){
 c.set([0,y,1.72,time,0,-1,1.235,1,0,0,0,.18,.98,0,.98,-.18,0]);c[20]=c[128]=c[131]=c[132]=c[134]=c[144]=1;c[22]=1.72
 c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170);c[21]=m.walkHeight(0,y)
}
// The triangles of one pass, by where their middle is.
function drawn(pass,chip){
 m.bodyChip(+chip);m.prepareFrame(1280,720,2,0)
 let from=0,to=0
 for(let i=0;i<=pass;i++){from=to;to=m.visualPass(i);if(!i&&!pass)from=0}
 const own=to-from,handed=m.bodyChipCorners()
 if(chip)to=m.bodyChipExpand()
 return {own,handed,v:view(m.geometry()+16*from,4*(to-from)).slice()}
}
const middle=(v,i)=>[0,1,2].map(k=>(v[i+k]+v[i+4+k]+v[i+8+k])/3)
const inks=(v,i)=>{const u=new Uint32Array(v.buffer,4*i,12);return [u[3],u[7],u[11]].map(q=>[q&255,q>>8&255,q>>16&255,q>>>24])}
function same(old,chip,where){
 const places=new Map()
 for(let i=0;i<chip.length;i+=12){const p=middle(chip,i),k=p.map(q=>Math.round(q*50)).join();places.has(k)||places.set(k,[]);places.get(k).push([p,i])}
 let lost=0,tone=0
 for(let i=0;i<old.length;i+=12){
  const p=middle(old,i),[a,b,d]=p.map(q=>Math.round(q*50)),ink=inks(old,i).map(q=>q.reduce((s,n)=>s+n)).sort((x,y)=>x-y)
  let found=false,close=false
  for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)for(const [q,j] of places.get([a+x,b+y,d+z].join())||[]){
   if(Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])>.001)continue
   found=true
   close||=inks(chip,j).map(q=>q.reduce((s,n)=>s+n)).sort((x,y)=>x-y).every((n,k)=>Math.abs(n-ink[k])<9)
  }
  if(!found)lost++;else if(!close)tone++
 }
 assert.equal(lost,0,where+': triangles are missing')
 assert(tone<=old.length/12*.001,where+': colours differ '+tone)
}
const usual=(pass,where,least,share=.6)=>{
 drawn(pass,false);const old=drawn(pass,false),chip=drawn(pass,true)
 assert.equal(old.handed,0,'nothing is handed over in the usual version')
 assert(chip.handed>least&&chip.own<old.own*share,where+': too little is handed over '+[old.own,chip.own,chip.handed])
 same(old.v,chip.v,where)
 // Every part is in one of the lists the card draws from.
 const n=m.bodyChipSort(),rows=[...new Int32Array(m.memory.buffer,m.bodyChipDraws(),5*n)]
 let corners=0;for(let i=0;i<rows.length;i+=5)corners+=rows[i+2]*rows[i+4]
 assert.equal(corners,chip.handed,where+': the lists do not add up')
}
// A meadow full of grazers.
for(let i=0;i<60;i++){stand(-3600,45+i/30);m.prepareFrame(1280,720,2,0);m.visualPass(0);m.visualPass(1);m.finishFrame()}
// The animals on the shared body (source/fauna.h) have one skin of their own,
// so the card gets only their eyes, noses and horns.
usual(1,'herd',2000,1)
// Pick out animals all over the view. Both versions must find the same ones.
function picks(chip){
 m.bodyChip(+chip);m.prepareFrame(1280,720,2,0);for(let i=0;i<10;i++)m.visualPass(i);m.finishFrame()
 const out=[]
 for(let y=.2;y<.7;y+=.04)for(let x=.03;x<1;x+=.03){const i=m.animalAt(x,y,.01);out.push(i,i<0?0:Math.round(m.animalDepth()*50))}
 return out
}
const [plain,handed]=[picks(false),picks(true)],found=plain.filter((n,i)=>!(i&1)&&n>=0).length
assert(found>10,'no animal in sight to pick out');let wrong=0
for(let i=0;i<plain.length;i+=2)if(plain[i]!==handed[i]||Math.abs(plain[i+1]-handed[i+1])>1)wrong++
assert(wrong<=found*.03,'animals are picked out differently '+[wrong,found])
// A crowd on the green, of the village's own people and of its trolls.
for(const troll of [0,1]){
 stand(-3.6,1.4);m.villageTrolls(troll);c[247]=24
 for(let i=0;i<24;i++){const x=(i%8-3.5)*1.4,y=-3.6+5+3*Math.floor(i/8);scene.set([3+i%4,x,y,m.elevation(x,y),-Math.PI/2,.6,0,0],8*i)}
 usual(2,troll?'trolls':'people',60000)
 // A blade still finds the body in front of it.
 new Uint32Array(m.memory.buffer,m.actorKeys(),64).set(Array.from({length:24},(_,i)=>i+100))
 const hit=chip=>{scene[1]=0;scene[2]=-1.6;scene[3]=m.elevation(0,-1.6);c.set([0,0,1,0,1,0],10);drawn(2,chip);const at=m.bladeProbe(100,1);return at?[...view(at,8)]:null}
 const [a,b]=[hit(false),hit(true)]
 assert(a&&b&&Math.abs(a[7]-b[7])<.002,'the blade meets another body '+[a?.[7],b?.[7]])
}
// Every haircut, hat and beard, in coats long and short, all in mid-stride.
// Their grids stay on the card, so a second look at them must not send them again.
stand(-3.6,1.5);m.villageTrolls(0);c[247]=36
const looks=view(m.castLooks(),36*32),wears=new Int32Array(m.memory.buffer,m.castWears(),64),phases=view(m.trailPhases(),64)
for(let i=0;i<36;i++){
 const x=(i%9-4)*.9,y=-3.6+2.6+1.6*Math.floor(i/9)
 looks.set([0xb98263,0x2a1c1a+i*0x30201,0x4b2f26,0x8a5a2c,0xb32f35+i*0x211,0x2c3248,0x3a4260,0x2c3350,0x2e2230,0xffb937,
  i%12,i<12?0:i%8,i%4,i%3/2,.8+i%5*.1,1+i%4*.2,1+i%2*.15,1-i%3*.1,1+i%3*.3,.8+i%4*.2,.8+i%3*.1,i%3/2,.08+i%5*.14,i%4*.14,1+i%4,.4,0],32*i)
 scene.set([3+i%4,x,y,m.elevation(x,y),-Math.PI/2+(i%5-2)*.4,i%4/3,0,0],8*i);wears[i]=i+1;phases[i]=i*.7
}
usual(2,'wardrobe',60000)
const due=()=>[...new Int32Array(m.memory.buffer,m.bodyChipDue(),4)]
assert(due()[1]>0,'the card gets the points of clothes and heads')
stand(-3.6,1.7);drawn(2,true);assert.equal(due()[1],0,'points are sent twice')
m.bodyChipForget();assert(due()[1]>0,'a new card starts without points')
// So many new looks that the room for their points runs out and is used again.
for(let k=0;k<14;k++){for(let i=0;i<36;i++)looks[32*i]+=257;drawn(2,true)}
usual(2,'new looks',60000)
wears.fill(0)
// A burning wood, the near trees finely cut and the far ones coarse.
stand(-3600,46);c[247]=0
const fire=view(m.flameBuffer(),3+6*80)
fire.set([80,.2,.1]);for(let i=0;i<80;i++){const x=(i%10-4.5)*6,y=-3592+7*Math.floor(i/10);fire.set([x,y,m.elevation(x,y),i%4?14:-3,.9,1],3+6*i)}
usual(4,'flames',20000)
console.log('Herds, crowds and flames as parts: same triangles, colours, aim and touch')
