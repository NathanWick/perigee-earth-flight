// Held tools: every model is sound in both cuts, the card and the engine agree
// on what is held, one hand swings the axe and the pickaxe the way each should
// go, two hands stay clear of each other, and chips fly and settle.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {clearance} from './arm-clearance.mjs'
const {instance:{exports:m}}=await WebAssembly.instantiate(readFileSync('public/earth3d.wasm'))
m.prepare();m.bake()
const floats=(at,n)=>new Float32Array(m.memory.buffer,at,n),ints=(at,n)=>new Int32Array(m.memory.buffer,at,n)

const kinds=readFileSync('source/toolkit.h','utf8').match(/enum Tool \{([^}]+)\}/)[1].split(',').map(v=>v.trim()).slice(0,-1)
assert.equal(m.toolModels(),kinds.length)
let points=0
for(const [id,name] of kinds.entries()){
 const [n,corners]=ints(m.toolModel(id),2),list=floats(m.toolPoints(),n*16),faces=new Uint16Array(m.memory.buffer,m.toolFaces(),corners)
 points+=n
 assert(n>0&&n<65536&&corners%3===0,name)
 assert(list.every(Number.isFinite),name+' is finite')
 assert(faces.every(v=>v<n),name+' names real points')
 // The sides agree with the normals, or light falls on the wrong one.
 let wrong=0,all=0
 for(let i=0;i<corners;i+=3){
  const [a,b,c]=[faces[i],faces[i+1],faces[i+2]].map(v=>list.subarray(v*16,v*16+8)),u=[0,1,2].map(k=>b[k]-a[k]),v=[0,1,2].map(k=>c[k]-a[k])
  const w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],size=Math.hypot(...w);if(size<1e-9)continue
  const g=[0,1,2].map(k=>a[4+k]+b[4+k]+c[4+k]);all++;if(Math.abs(w[0]*g[0]+w[1]*g[1]+w[2]*g[2])<.05*size)wrong++
 }
 assert(wrong<all*.03,`${name}: ${wrong} of ${all} sides lie across their own normals`)
 const [few,plain,used,total]=ints(m.toolCoarse(id),4)
 assert(few>0&&few<n&&plain>0,name+' has a coarse cut');assert(used<30000&&total<120000,'the coarse cuts fit')
}
assert(points<90000,'the fine models stay a small upload')

const c=floats(m.config(),256),pose=floats(m.playerPose(),64),sun=[.46,-.62,.64]
let clock=10
function hold(set,card,wide=640,high=440){
 c.fill(0);pose.fill(0);c.set([0,-3.6,1.15,1.4,0,-1,1.235,1,0,0,0,0,1,0,1,0,0]);for(const i of [20,128,170,131,132,134,144])c[i]=1
 c.set([1,...sun,.7,.45,...sun],170);c[21]=m.elevation(0,-3.6);pose[0]=pose[23]=1;c[181]=c[249]=1;c[3]=clock+=.05
 set(c);m.toolChip(card);m.prepareFrame(wide,high,1,0);m.visualPass(8);m.visualPass(9)
 const palms=floats(m.toolPalms(),552)
 const n=m.toolPosed(),poses=floats(m.toolPoses(),n*24).slice()
 assert(poses.every(Number.isFinite)&&palms.every(Number.isFinite))
 return {tools:Array.from({length:n},(_,i)=>poses[i*24+3]),poses,hands:palms[0]+palms[276],triangles:m.triangles()}
}
const held={Axe:c=>c[182]=1,Pickaxe:c=>c[248]=7,Fork:c=>c[248]=8,Staff:c=>c[248]=9,Sword:c=>c[248]=2,Bucket:c=>c[248]=3,Rifle:c=>c[248]=5,Laser:c=>c[248]=10,Sling:c=>c[248]=12,Hoe:c=>{c[248]=15;c[250]=-1},Lodestone:c=>c[248]=17,Rod:c=>c[248]=18}
for(const [name,set] of Object.entries(held)){
 const engine=hold(set,0),card=hold(set,3)
 assert(!engine.tools.length&&!engine.hands,name+': without the card the engine draws it all')
 assert(card.tools.includes(kinds.indexOf(name)),name+' reaches the card')
 assert(card.hands>=1,name+' sits in a hand')
 if(process.env.SHOW)console.log(name,engine.triangles,card.triangles,card.tools,card.hands)
 // The rod's thin part bends with the fish, so the engine always draws that.
 assert(name==='Rod'||card.triangles<engine.triangles,name+' costs the engine less')
}

// One hand on the axe and the pickaxe, and every blow is the same. At a
// standing tree the axe comes from the upper right through the mark and goes on
// to the lower left. At a log it chops down with a slight slant from the right shoulder, and so
// does the pickaxe. The mark of the log
// is far below, and the blow is kept in view (1.2 ahead, .34 of that down).
const strokes=[
 {name:'axe at a tree',up:.522,out:.17,hit:.218/.502,mark:[.05,1.3,-.12],set:(c,t)=>{c[182]=1;c[181]=t;c.set([.05,1.3,-.12,2],115)}},
 {name:'axe at a log',up:.522,out:.17,hit:.218/.502,mark:[0,1.2,-.408],down:true,set:(c,t)=>{c[182]=1;c[181]=t;c.set([0,1.2,-.7,1],115)}},
 {name:'pickaxe',up:.471,out:.30,hit:.164/.49,mark:[0,1,0],down:true,set:(c,t)=>{c[248]=7;c[249]=t}}
]
for(const {name,up,out,hit,mark,set,down} of strokes){
 const seen=[]
 for(const met of [1,0,1]){
  // Where the middle of the edge stands in view, right and up.
  const path=[];clock+=3 // At rest again.
  for(const t of [0,.5*hit,.85*hit,hit,hit+.12,hit+.2,.99]){
   const r=hold(c=>{set(c,t);m.toolBite(t>=hit?met:0)},3),q=r.poses
   assert.equal(r.hands,1,`one hand holds the ${name}`)
   const at=(a,b)=>{const e=[0,1,2].map(k=>q[12+k]+a*q[8+k]+b*q[k]);return [e[0]/e[2],e[1]/e[2]]}
   path.push(at(up,out))
   // Head and haft cross squarely in the view, not only in space.
   if(t===hit&&down){
    // Haft and head slant in one line, a little to the left of upright.
    const lean=(a,b)=>Math.atan2(a[0]-b[0],b[1]-a[1])*180/Math.PI,haft=lean(at(up-.2,0),at(up,0)),head=lean(at(up,out),at(up,-.1))
    if(process.env.SHOW)console.log(name,'slant of haft and head',haft.toFixed(0),head.toFixed(0))
    assert(haft>4&&haft<30,`${name}: the haft slants ${haft.toFixed(0)} degrees`)
    assert(Math.abs(haft-head)<8,`${name}: the head slants ${head.toFixed(0)} degrees on a haft at ${haft.toFixed(0)}`)
   }else if(!t||t===hit){
    const eye=at(up,0),low=at(up-.12,0),tip=at(up,.12),a=[eye[0]-low[0],eye[1]-low[1]],b=[tip[0]-eye[0],tip[1]-eye[1]]
    const turn=Math.acos((a[0]*b[0]+a[1]*b[1])/Math.hypot(...a)/Math.hypot(...b))*180/Math.PI
    if(process.env.SHOW)console.log(name,t.toFixed(2),'haft to head',turn.toFixed(0))
    assert(turn>70&&turn<126,`${name}: the haft meets the head at ${turn.toFixed(0)} degrees`)
   }
  }
  const [,top,near,land,,through]=path,off=Math.hypot(land[0]-mark[0]/mark[1],land[1]-mark[2]/mark[1])
  if(process.env.SHOW)console.log(name,path.map(p=>p.map(v=>v.toFixed(2)).join()).join(' '))
  assert(off<(name==='pickaxe'?.3:.14),`the ${name} lands ${off.toFixed(3)} off the mark`)
  assert(top[1]>land[1]+.3,`the ${name} comes from above`)
  if(down)assert(top[0]-land[0]<.55&&near[0]-land[0]<.2,`the ${name} comes down with only a slight slant`)
  else{
   assert(top[0]>land[0]+.15,`the ${name} comes from the right`)
   // Wood holds it back, air does not.
   const far=met?.3:1
   assert(through[0]<land[0]-.1*far&&through[1]<land[1]-.05*far,`the ${name} goes on to the lower left`)
  }
  seen.push(land)
 }
 assert(Math.hypot(seen[0][0]-seen[2][0],seen[0][1]-seen[2][1])<.02,`every blow of the ${name} is the same`)
}

// A wrist bends about 20 degrees toward the thumb and 35 the other way. No hold
// asks for more, at rest or through a blow, so the forearm runs on into the hand.
const swung={...held,Longsword:c=>{m.longBlade(1);c[248]=2},Cut:c=>{c[248]=2;c[250]=3},Tree:c=>{c[182]=1;c.set([.05,1.3,-.12,2],115)},Torch:c=>c[180]=1}
delete swung.Staff
for(const [name,set] of Object.entries(swung))for(const t of [1,.08,.16,.25,.34,.42,.5,.62,.75,.9]){
 hold(c=>{set(c);c[c[182]?181:249]=t},3);m.longBlade(0)
 const palms=floats(m.toolPalms(),552)
 // The second hand of the torch is empty.
 for(const o of name==='Torch'?[0]:[0,276])if(palms[o]){
  const row=(bone,k)=>{const v=[0,1,2].map(i=>palms[o+4+16*bone+4*k+i]),l=Math.hypot(...v);return v.map(x=>x/l)},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  const arm=row(0,1),side=Math.atan2(dot(arm,row(1,0)),dot(arm,row(1,1)))*180/Math.PI,over=Math.asin(dot(arm,row(1,2)))*180/Math.PI
  assert(side>-20&&side<35&&Math.abs(over)<20,`${name} at ${t}: the wrist bends ${side.toFixed(0)} sideways and ${over.toFixed(0)} over`)
 }
}

// Two hands on one handle: through every cut of the longsword, and with the
// rifle, neither arm runs into the other, into a hand or into the tool, and the
// lens never looks inside a sleeve. On a wide window and on an upright phone.
const shapes=new Map(),model=id=>{if(!shapes.has(id)){const [n]=ints(m.toolModel(id),2);shapes.set(id,floats(m.toolPoints(),n*16).slice())}return shapes.get(id)}
const cuts=[]
for(const [wide,high] of [[1600,1000],[560,1000]]){
 const measure=(name,set)=>{
  const r=hold(set,3,wide,high),q=clearance(floats(m.toolPalms(),552),r.poses,model,wide/high)
  assert.equal(r.hands,2,name+' takes both hands')
  assert(q.arms<-2,`${name}: the arms are ${q.arms.toFixed(1)} cm into each other`)
  assert(q.hands<1.2,`${name}: a hand is ${q.hands.toFixed(1)} cm into the other sleeve`)
  assert(!q.cut.some(Boolean)&&!q.end.some(Boolean),name+' shows no open sleeve')
  if(name!=='rifle')assert(q.steel<0,`${name}: the sword is ${q.steel.toFixed(1)} cm into a sleeve`)
  return r
 }
 for(const met of [0,.7])for(const kind of [0,1,3])for(let t=0;t<=1;t+=.0725){
  const r=measure('longsword cut '+kind+' at '+t.toFixed(2),c=>{m.longBlade(1);c[248]=2;c[250]=kind;c[249]=t;m.toolBite(t>.34?met:0)})
  assert(r.tools.includes(kinds.indexOf('Longsword')))
  if(!met&&wide>high&&Math.abs(t-.58)<.03)cuts[kind]=r.poses.slice(0,3)
 }
 m.longBlade(0)
 measure('rifle',c=>c[248]=5)
}
assert(cuts[0][2]<cuts[1][2]-.2||cuts[0][1]<cuts[1][1]-.2,'one cut falls, the next comes in level')

// A sword is one piece: the blade, grip and pommel share a line, and the guard
// lies in the plane of the blade. At rest it stands square to the grip on screen.
for(const name of ['Sword','Practice','Longsword']){
 const q=model(kinds.indexOf(name)),span=(from,to)=>{
  const low=[9,9,9],high=[-9,-9,-9];
  for(let i=0;i<q.length;i+=16)if(q[i+2]>=from&&q[i+2]<=to)for(let k=0;k<3;k++){low[k]=Math.min(low[k],q[i+k]);high[k]=Math.max(high[k],q[i+k])}
  return {wide:[0,1,2].map(k=>high[k]-low[k]),mid:[0,1,2].map(k=>(high[k]+low[k])/2)}
 }
 const blade=span(.25,2),guard=span(.12,.20),grip=span(-.12,.10),pommel=span(-.4,-.14)
 assert(blade.wide[0]>2*blade.wide[1],name+' has a flat blade')
 assert(guard.wide[0]>3*guard.wide[1],name+': the guard lies in the plane of the blade')
 for(const part of [blade,guard,grip,pommel])assert(Math.hypot(part.mid[0],part.mid[1])<.002,name+': every part sits on one line')
}
for(const long of [0,1]){
 const pose=hold(c=>{m.longBlade(long);c[248]=2},3,1600,1000).poses,o=[...Array(pose.length/24).keys()].map(i=>i*24).find(o=>pose[o+3]===kinds.indexOf(long?'Longsword':'Sword'))
 const seen=(x,z)=>{const v=[0,1,2].map(k=>pose[o+12+k]+pose[o+k]*x+pose[o+8+k]*z);return [v[0]/v[2],v[1]/v[2]]}
 const way=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI,off=Math.abs((way(seen(0,-.12),seen(0,.14))-way(seen(-.1,.147),seen(.1,.147))+720)%180-90)
 assert(off<15,`${long?'the longsword':'the sword'}: the guard looks ${off.toFixed(0)} degrees askew at rest`)
}
m.longBlade(0)

// How a blow moves, 60 pictures a second. The tool turns round at the top without
// a stop, the hand is past its fastest when the head is at its own, something
// hard throws the head back, and nothing jumps on the way to rest.
const blows=[
 {name:'axe at a tree',up:.522,out:.17,hit:.218,span:.502,set:(c,t)=>{c[182]=1;c[181]=t;c.set([.05,1.3,-.12,2],115)}},
 {name:'axe at a log',up:.522,out:.17,hit:.218,span:.502,set:(c,t)=>{c[182]=1;c[181]=t;c.set([0,1.2,-.408,1],115)}},
 {name:'pickaxe',up:.471,out:.30,hit:.164,span:.49,hard:1,set:(c,t)=>{c[248]=7;c[249]=t}},
 {name:'sword',up:.8,out:0,hit:.164,span:.49,hard:1,cut:1,set:(c,t)=>{c[248]=2;c[249]=t}},
 {name:'wide cut',up:.8,out:0,hit:.231,span:.69,hard:1,cut:1,set:(c,t)=>{c[248]=2;c[250]=3;c[249]=t}},
 {name:'longsword',up:1.05,out:0,hit:.231,span:.69,hard:1,cut:1,set:(c,t)=>{m.longBlade(1);c[248]=2;c[249]=t}}
]
for(const {name,up,out,hit,span,hard,cut,set} of blows)for(const met of [1,0]){
 const path=[],dt=1/60;clock+=5
 for(let i=0;i<78;i++){
  const u=i*dt/span;clock+=dt-.05
  const q=hold(c=>{set(c,u<1?u:0);m.toolBite(u*span>=hit?met:0)},3,1600,1000).poses
  path.push({hand:[...q.slice(12,15)],head:[0,1,2].map(k=>q[12+k]+up*q[8+k]+out*q[k])})
 }
 const speed=part=>path.slice(1).map((p,i)=>Math.hypot(...p[part].map((v,k)=>v-path[i][part][k]))/dt)
 const head=speed('head'),hand=speed('hand'),at=Math.floor(hit/dt),drive=head.slice(0,at),top=Math.max(...drive)
 if(process.env.SHOW)console.log(name,met,head.map(v=>v.toFixed(0)).join(' '))
 assert(top>8,`${name}: the head reaches only ${top.toFixed(1)} m/s`)
 // One picture at most is slow at the top, where the way up becomes the way down.
 const rise=Math.max(...drive.slice(0,Math.floor(at*.45))),turn=drive.slice(2)
 assert(Math.min(...turn)>.12*rise&&turn.filter(v=>v<.2*rise).length<=1,`${name} stops between the way up and the way down`)
 assert(hand.slice(at-2,at).every((v,i)=>v<.55*head[at-2+i]),`${name}: the head whips past the hand`)
 const after=head.slice(at+1)
 if(met&&hard)assert(Math.max(...after.slice(1,5))>1.2,`${name}: something hard throws it back`)
 assert(Math.max(...after.slice(9))<11,`${name} drifts back without a jump`)
 assert(Math.hypot(...path.at(-1).head.map((v,k)=>v-path[0].head[k]))<.03,`${name} comes to rest where it was`)
 if(cut&&!met){
  const x=path.map(p=>p.head[0]/p.head[2]),low=Math.min(...x.slice(at)),high=Math.max(...x.slice(0,at))
  assert(high-low>.7,`${name}: the point crosses only ${(high-low).toFixed(2)} of the view`)
 }
 m.longBlade(0)
}
{ // From the eyes the view goes along with the shoulders, and points true at the hit.
 const sway=t=>{hold(c=>{c[182]=1;c[181]=t},3);return Math.hypot(...floats(m.strokeSway(),3))}
 clock+=5;sway(0);assert(sway(.2)>.004&&sway(.2)<.03);assert(sway(.218/.502)<.0005);assert(sway(.7)>.004&&sway(.7)<.03)
 clock+=5;assert.equal(floats(m.strokeSway(),3).length,3)
}

// Chips fly, lie still and then are gone. The view looks down to where they land.
const count=()=>hold(c=>c.set([0,.8,.6,0,.6,-.8],10),3).triangles,before=count(),z=m.elevation(0,-1.6)
m.woodChips(0,-1.6,z+1,1.57,12,3,5)
clock+=.5;assert(count()>before+100,'chips fly');clock+=.9;assert(count()>before+100,'chips lie on the ground');clock+=3;assert(count()<before+60,'chips are gone')
console.log(`Held tools: ${kinds.length} models, ${points} points, ${Object.keys(held).length} grips, one-handed strokes, swings without a stop, clear arms and chips, wrists that bend like real ones and straight swords passed`)
