// Hands, players and co-op crew share one rig. Drawing a friend borrows the
// local player's pose, so check that the pose always comes back.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const view=(at,n)=>new Float32Array(m.memory.buffer,at,n)
const c=view(m.config(),256),pose=view(m.playerPose(),64),kit=view(m.crewKit(),5)
const sun=[.46,-.62,.64]
function stage(){
 c.fill(0);pose.fill(0);kit.fill(0)
 c.set([0,-3.6,1.15,1.4,0,-1,1.235,1,0,0,0,0,1,0,1,0,0])
 c[20]=c[128]=c[170]=c[131]=c[132]=c[134]=c[144]=1
 c.set([1,...sun,.7,.45,...sun],170);c[21]=m.elevation(0,-3.6)
}
// Vertices of one retained pass; 2 holds other people, 9 the local player.
function draw(id){
 const slot=id===9?8:id-1
 m.prepareFrame(480,480,1,0)
 const from=m.visualPass(slot),to=m.visualPass(id)
 const v=view(m.geometry()+from*16,(to-from)*4).slice()
 for(let i=0;i<v.length;i+=4)assert(Number.isFinite(v[i]+v[i+1]+v[i+2]),'finite vertex in pass '+id)
 return v
}
const friend=(distance,style=0)=>{c[25]=1;c.set([0,-3.6+distance,m.elevation(0,-3.6+distance),Math.PI+.6,3.2,1],26);kit[0]=style}

// A close friend is the full character, a distant one stays cheap.
stage();friend(7);const near=draw(2).length/4
stage();friend(60);const far=draw(2).length/4
assert(near>5000&&near<30000,'close friend detail '+near)
assert(far<near*.45,'distant friend stays simple '+far+' of '+near)

// The borrowed pose, settings and first-person view return bit for bit.
stage();pose[0]=1;pose[5]=1.3;pose[6]=2.4;pose[23]=1;pose[40]=4;c[180]=.3;c[182]=1;c[181]=.4;c[249]=.6;c[250]=2
// The engine also reports counters through this table, so compare its inputs.
const inputs=()=>[c.slice(0,25),c.slice(115,119),c.slice(180,183),c.slice(247,251),c.slice(254,255)].flatMap(a=>[...a])
const alone=draw(9),before=[pose.slice(),inputs()]
for(const style of [0,3,8]){
 friend(7,style<<3);draw(2);c.fill(0,25,32);kit.fill(0)
 assert.deepEqual(pose.slice(),before[0],'player pose after drawing friend '+style)
 assert.deepEqual(inputs(),before[1],'settings after drawing friend '+style)
}
assert.equal(draw(9).length,alone.length,'first-person view after drawing friends')

// A crouch opens the knees, standing still and through a whole stride.
// The gap is measured on a friend who faces the lens, at the height of the
// knees and ahead of the hips.
const stance=view(m.crewStances(),5)
const kneeGap=speed=>{
 stage();c.set([0,3,0,Math.PI,speed,1],26);c[25]=1;stance.set([1,1])
 const v=draw(2),gap=[9,9];stance.fill(0)
 for(let i=0;i<v.length;i+=4)if(v[i+1]>-.76&&v[i+1]<-.58&&v[i+2]<2.82){const k=+(v[i]>0);gap[k]=Math.min(gap[k],Math.abs(v[i]))}
 return gap[0]+gap[1]
}
for(const speed of [0,.8,1.6])assert(kneeGap(speed)>.2,'knees stay apart in a crouch at '+speed+' m/s: '+kneeGap(speed))
// Every tool keeps a hand on it, and a strike moves the hand.
const tools={empty:()=>{},axe:()=>c[182]=1,sword:()=>c[248]=2,bucket:()=>c[248]=3,rifle:()=>c[248]=5,shovel:()=>c[248]=7,rake:()=>c[248]=8,torch:()=>c[180]=1,phone:()=>c[248]=16}
const seen=new Map()
for(const [name,hold] of Object.entries(tools)){
 stage();pose[0]=pose[23]=c[181]=c[249]=1;hold();const still=draw(9)
 assert(still.length/4>900&&still.length/4<24000,name+' vertex budget '+still.length/4)
 let key=still.length
 for(const v of new Uint32Array(still.buffer))key=Math.imul(key,31)+v|0
 assert(!seen.has(key),name+' looks the same as '+seen.get(key));seen.set(key,name)
}
stage();pose[0]=pose[23]=1;c[182]=1;c[181]=1;const rest=draw(9);c[181]=.3;const swing=draw(9)
let moved=0;for(let i=0;i<Math.min(rest.length,swing.length);i+=4)moved=Math.max(moved,Math.hypot(rest[i]-swing[i],rest[i+1]-swing[i+1]))
assert(moved>.05,'axe strike moves the hands')
// A blow is one movement: it gathers speed into the hit, is held back by what
// it meets as it sweeps on, and comes back without a jump, also when the next blow follows at once.
const strokes=(hold,span,hit,bite,every)=>{
 const path=[]
 for(let i=-4;i<100;i++){
  const t=i/60,u=t<0?0:every?t%every:t
  stage();pose[0]=pose[23]=1;c[3]=30+t;hold(u<span?u/span:0);m.toolBite(u>=hit?bite:0)
  m.prepareFrame(480,270,1,0);m.visualPass(9)
  const from=m.foreground(),v=view(m.geometry()+from*16,(m.triangles()*3-from)*4)
  let x=0,y=0,z=0,n=0;for(let k=0;k<v.length;k+=4){x+=v[k];y+=v[k+1];z+=v[k+2];n++}
  path.push([x/n,y/n,z/n])
 }
 return path.slice(4)
}
const chop=u=>{c[182]=1;c[181]=u},pick=u=>{c[248]=7;c[249]=u||1}
for(const [name,hold,span,hit] of [['axe',chop,.502,.218],['pickaxe',pick,.49,.164]]){
 for(const every of [0,span]){
  const p=strokes(hold,span,hit,1,every),step=p.map((q,i)=>i?Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1],q[2]-p[i-1][2]):0)
  const at=Math.floor(hit*60),blow=Math.max(...step.slice(at-3,at+2)),end=every?Math.floor(span*60):99
  assert(Math.max(...step.slice(at+3,end))<blow*.7,name+' leaves the wood slower than it went in')
  // Only the slow breathing sway is left at rest.
  if(!every)assert(step.at(-1)<4e-4&&Math.hypot(p.at(-1)[0]-p[0][0],p.at(-1)[1]-p[0][1])<.012,name+' comes to rest where it began')
  for(let i=at+3;i<end-1;i++)assert(Math.abs(step[i+1]-step[i])<blow*.25,name+' recovers without a jump at frame '+i)
 }
 const stuck=strokes(hold,span,hit,1,0),missed=strokes(hold,span,hit,0,0),i=Math.floor(hit*60)+6
 assert(stuck[i][1]>missed[i][1]+.03,name+' stays in what it hits and swings through the air')
}
m.toolBite(0)
// Empty hands hang low and swing in turn, each against its own boot. A boot
// is forward when its side times the sine of the stride is positive.
const reach=(side,phase,speed,crouch=0)=>{
 stage();pose[0]=pose[23]=1;pose[5]=phase;pose[6]=c[129]=speed;pose[47]=crouch;c[249]=1
 const v=draw(9);let top=-9
 for(let i=0;i<v.length;i+=4){
  assert(v[i+2]>.05,'a sleeve stays in front of the eye')
  if(v[i]*side>0)top=Math.max(top,v[i+1]/v[i+2])
 }
 return top
}
for(const [speed,crouch] of [[1.6,1],[3.2,0],[11,0]])for(const side of [-1,1]){
 const ahead=reach(side,-side*Math.PI/2,speed,crouch),behind=reach(side,side*Math.PI/2,speed,crouch)
 assert(ahead>behind+.02,'hand '+side+' swings against its boot at '+speed+' m/s')
}
assert(reach(1,0,0)<-.42&&reach(-1,0,0)<-.42,'hands rest at the bottom of the view')
// A run is subtle. The fists stay down and never reach ahead.
assert(reach(1,-Math.PI/2,11)<reach(1,-Math.PI/2,3.2),'running hands stay lower than walking hands')
assert(reach(1,-Math.PI/2,11)<-.34,'running hands stay at the bottom of the view')
// Whatever the player bumps into stays behind the hands. Every tool, swing and
// movement also keeps clear of the near plane, which cuts at five centimetres.
Object.assign(tools,{hoe:()=>{c[248]=15;c[250]=-1},seeds:()=>{c[248]=15;c[250]=2},tenth:()=>c[248]=10,twelfth:()=>c[248]=12,egg:()=>{c[248]=13;c[250]=1},reload:()=>{c[248]=5;c[250]=.65},combo:()=>{c[248]=2;c[250]=1},charged:()=>{c[248]=2;c[250]=2.9}})
const moves={rest(){},walk(){pose[5]=1.6;pose[6]=c[129]=3.2},run(){pose[5]=4.7;pose[6]=c[129]=11},duck(){pose[47]=1},reach(){pose[22]=.6},fall(){pose[7]=.7},climb(){pose[48]=.6;pose.set([-.25,.45,.4,1,.25,.45,.4,1],51)}}
for(const i of [.1,.25,.4,.55,.7,.85])moves['strike '+i]=()=>{c[181]=c[249]=i}
for(const [name,hold] of Object.entries(tools))for(const [move,act] of Object.entries(moves)){
 stage();pose[0]=pose[23]=c[181]=c[249]=1;act();hold();m.prepareFrame(480,270,1,0)
 const world=m.visualPass(8);m.visualPass(9)
 const from=m.foreground(),v=view(m.geometry()+from*16,(m.triangles()*3-from)*4)
 assert(from>=world&&v.length,name+' is in the foreground during '+move)
 for(let i=0;i<v.length;i+=4)if(Math.abs(v[i])<v[i+2]*1.0977&&Math.abs(v[i+1])<v[i+2]*.6175)
  assert(v[i+2]>.12,name+' stays clear of the near plane during '+move)
}
stage();pose[0]=pose[4]=pose[23]=1;pose[2]=-4;draw(9)
assert.equal(m.foreground(),m.triangles()*3,'the player seen from outside is part of the world')
// The software renderer: someone standing against the lens never covers the hands.
const picture=close=>{
 stage();pose[0]=pose[23]=c[181]=1;c[182]=1;if(close)friend(3.95)
 m.render(240,136,0,0);return [view(m.eventDepth(),240*136).slice(),new Uint32Array(m.memory.buffer,m.framebuffer(),240*136).slice()]
}
const [clear,shown]=picture(false),[,crowded]=picture(true)
let hand=0,covered=0,behind=0
for(let i=0;i<clear.length;i++)if(clear[i]>1.4){hand++;if(shown[i]!==crowded[i])covered++}else if(shown[i]!==crowded[i])behind++
assert(hand>900&&behind>4000,'the friend stands behind the axe '+hand+' '+behind)
assert(covered<hand*.02,'nothing cuts the hand or the axe '+covered+' of '+hand)
// Bare hands take the chosen skin, outfits keep their gloves, and a friend's
// skin comes from the fraction in the shared kit.
const pale=v=>{const u=new Uint32Array(v.buffer);let n=0
 for(let i=3;i<u.length;i+=4){const r=u[i]&255,g=u[i]>>8&255,b=u[i]>>16&255;if(r>170&&r>g+18&&g>b+6&&b>95)n++}
 return n}
const held=style=>{stage();pose[0]=pose[23]=1;pose[40]=style;c[181]=c[249]=1;return draw(9)}
assert(pale(held(0))>1500,'the plain suit has light hands by default')
assert(pale(held(6/16))<60,'a deep skin tone reaches the hands')
// Outfits show the same human hands, and only hand armor covers them.
assert(pale(held(3+1/16))>1500,'an outfit leaves the hands bare')
const gear=new Uint32Array(m.memory.buffer,m.wearables(),21)
const armoured=style=>{gear.set([0xff27456b,0xffe8a33d,1],9);const v=held(style);gear.fill(0);return v}
assert(pale(armoured(3+1/16))<pale(held(3+1/16))/4,'hand armor brings gloves')
assert.deepEqual(armoured(3+5/16),armoured(3+1/16),'skin leaves gloves alone')
// God mode takes over these very hands: every bone is a pure turn in front of
// the eye, and neighbouring bones agree on the joint they share.
{
 stage();pose[0]=pose[23]=pose[41]=1;c[181]=c[249]=1;draw(9)
 const bin=gunzipSync(read('public/divine-hand.bin')),o=view(m.heldHands(),48+2*273)
 const place=(b,p)=>[0,1,2].map(r=>b[r]*p[0]+b[4+r]*p[1]+b[8+r]*p[2]+b[12+r])
 assert(o[0]>.2&&o[1]>=o[0]&&o[2]===1,'the lens and the flight pose are kept')
 for(const at of [48,321]){
  assert.equal(o[at],1);const bone=i=>o.subarray(at+1+i*16,at+17+i*16)
  for(let i=0;i<17;i++){
   const b=bone(i);assert(Math.abs(Math.hypot(b[0],b[1],b[2])-1)<.02&&b[14]<-10,'bone '+i+' only turns')
   if(i<2)continue
   const joint=[0,4,8].map(k=>bin.readFloatLE(8+(i-2)*36+k)),p=place(b,joint),q=place(bone((i-2)%3?i-1:1),joint)
   assert(Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<.05,'joint '+i+' holds together')
  }
 }
}
// The outfit and skin stay on after the page clears the pose for its map camera.
{
 const look=(style,clear)=>{held(style);if(clear)pose.fill(0);return [...view(m.heldHands(),48).slice(12,36)]}
 assert.deepEqual(look(7+5/16,true),look(7+5/16),'a cleared pose keeps the hands as they were')
 assert.notDeepEqual(look(7+5/16,true),look(0),'and they are not the plain suit')
}
const face=code=>{stage();friend(5);kit[1]=code;return pale(draw(2))}
assert(face(0)>face(6/16)+300,'friends show their own skin')
assert(8*10+7+6/16<100,'the shared kit stays inside the server limit')
console.log('Friend',near,'vertices close,',far,'far; pose restored;',seen.size,'grips')
