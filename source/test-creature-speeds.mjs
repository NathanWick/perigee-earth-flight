// Every kind of creature has a walk and a run of its own, and God mode makes
// any of them faster. A Titan speeds up without a jump, plants its feet at any
// speed, runs instead of pattering, and finds back to its clock.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const module=new WebAssembly.Module(read('public/earth3d.wasm'))
const stub=()=>({append(){},classList:{toggle(){},remove(){},add(){}},querySelector:()=>stub(),setAttribute(){},addEventListener(){}})
const code=['physics','universe','mirror','helios','session','kinds','things','weighing','natures','decide','titan-kinds','titan-worm','titan-wings','titan-moves','giants'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('return {frame,draw,attach,hide,equip','return {actors,actor,pose,whereabouts,busy,ridden,near:()=>near,frame,draw,attach,hide,equip')
function world(id){
 const m=new WebAssembly.Instance(module).exports;m.prepare();m.bake();m.seedVillage()
 const c=new Float32Array(m.memory.buffer,m.config(),256),el={},$=id=>el[id]??=stub()
 return Function('m','c','$','document','window','performance','pilotId','const handlers={};'+code+`
 const ambientLoad={level:0},said=[],out=[]
 let alpine={local:q=>[(q.lon-HOME_LON)*R*Math.cos(HOME_LAT),(q.lat-HOME_LAT)*R],height:q=>q.feet??0,hydro:()=>m},flightDeck,firstPerson=true,s=home(),room='',panel='',paused=false,joined=false,audio=false,forge={enabled:false,active:()=>false},keys,drag,joyX,joyY
 const keygen=()=>'',trail={rifle:false,hurt:0,blast(v){this.hurt+=v},claim(){}},notify=t=>said.push(t),W=680,H=410,waitForMaps=()=>false,openPanel=()=>{}
 const [lo,la]=[s.lon,s.lat],skyTime={available:true,frame(){return {sun:[Math.cos(lo),Math.sin(lo),0],days:0,toSky:x=>x}}}
 liveWorld.attach(m);giants.attach(m,c);c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8
 // The orders go out here and come in for everybody at the same moment.
 liveWorld.post=a=>out.push(a)
 function put(x,y){setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),s.yaw,0)}
 return {hear:(who,t,a)=>liveWorld.receive({events:[['x',who,t*1000,a]],eventCursor:1}),giants,s,said,out,trail,put,m,c,kinds:things,titanMoves,frame(t){
  s.time=t;const p=view(s),[x,y]=alpine.local(s);c.set([x,y,1.72,t,0,0,1.235,...p.basis.flat(),0]);c[21]=m.terrainLevel(x,y);giants.frame(p,x,y)}}`)(m,c,$,{body:stub(),createElement:stub,querySelectorAll:()=>[]},stub(),{now:()=>c[3]*1000},id)
}
const near=(p,q,e,why)=>assert(Math.abs(p-q)<=e,why+': '+p+' and '+q)
const a=world('ann'),speeds=a.giants.speeds
let t=300
const go=(seconds,each,dt=.05)=>{for(const end=t+seconds;t<end-1e-6;){t+=dt;a.frame(t);each?.(dt)}}
// Watch one closely while it moves.
function watch(o){
 let last=null,v=0
 return {jump:0,jerk:0,slide:0,flight:0,frames:0,top:0,step(dt){
  const k=o.k,cs=Math.cos(o.yaw),sn=Math.sin(o.yaw),f=o.rig.feet
  const soles=[0,1].map(i=>[o.x+k*(f[2*i]*cs-f[2*i+1]*sn),o.y+k*(f[2*i]*sn+f[2*i+1]*cs),o.rig.legs[i].lift])
  if(last){
   const d=Math.hypot(o.x-last.x,o.y-last.y),now=d/dt
   this.jump=Math.max(this.jump,d);if(v)this.jerk=Math.max(this.jerk,Math.abs(now-v)/dt);this.top=Math.max(this.top,now);v=now
   for(const i of [0,1])if(soles[i][2]<.01&&last.soles[i][2]<.01&&!o.air)this.slide=Math.max(this.slide,Math.hypot(soles[i][0]-last.soles[i][0],soles[i][1]-last.soles[i][1]))
   this.frames++;if(soles[0][2]>1&&soles[1][2]>1&&!o.air)this.flight++
  }
  last={x:o.x,y:o.y,soles}
 }}
}
for(const kind of [0,1,2,3]){
 const row=speeds.kinds().find(q=>q.kind===kind);assert(row.walk>40&&row.run>2*row.walk,row.name+' has a walk and a run')
 const o=a.giants.actor(kind+1,[0,0,1.3,0,kind,t]);o.met=o.fought=o.given=1e9
 a.frame(t);const at=a.giants.whereabouts(o,t);a.put(at.x+2500,at.y)
 go(20);speeds.hasten(kind,1.001);let w=watch(o);go(30,d=>w.step(d))
 const calm=w.top
 const log=[]
 for(const F of [1.5,3,8,20,3]){
  speeds.hasten(kind,F);go(6);w=watch(o)
  const e0=o.gear.E;go(6,d=>{a.put(o.x+2500,o.y);w.step(d)},1/60)
  const v=(o.gear.E-e0)*539/6;log.push([F,Math.round(v),+(w.flight/w.frames).toFixed(2)])
  assert(Math.abs(v/(58.2*F)-1)<.06,row.name+' goes '+F+' times its walk: '+v)
  assert(Math.abs(o.going/v-1)<.06,'and says so: '+o.going)
  assert(w.slide<.05,'a foot on the ground never slides: '+w.slide);assert(w.jerk<12*F,'no jolt: '+w.jerk)
  assert(F<2?w.flight===0:w.flight/w.frames>.15,'a run leaves the ground between two steps, a walk never does: '+w.flight/w.frames)
 }
 console.log(row.name,'walks',calm.toFixed(0)+' m/s, runs',row.run.toFixed(0)+'. [factor, m/s, share of a stride in the air]',JSON.stringify(log))
 // Back on its clock at the next rest, without a jump.
 speeds.hasten(kind,1);w=watch(o);let n=0
 while(o.gear&&n++<400)go(1,d=>{a.put(o.x+2500,o.y);w.step(d)})
 assert(!o.gear,'back on its clock');go(40,d=>{a.put(o.x+2500,o.y);w.step(d)})
 assert(w.jerk<130&&w.slide<.05,'no jump on the way back: '+w.jerk+' '+w.slide);near(o.going,0,60,'and walks as before')
 // With somebody at the reins: a walk on the stick, a run when spurred on.
 a.put(o.x+300,o.y);go(1);a.out.length=0
 const reins=a.giants.reins(a.giants.hosts().find(h=>h.id===o.id));let input={}
 const ride=(seconds,each)=>go(seconds,d=>{a.put(o.x+300,o.y);reins.steer(d,input);for(const m of a.out.splice(0))a.hear('ann',t,m);each?.(d)},1/30)
 ride(5);a.s.yaw=Math.PI/2-o.yaw;const paces=[]
 for(const [F,boost,want] of [[1,false,row.walk],[1,true,row.run],[3,true,3*row.run],[1,false,row.walk]]){
  speeds.hasten(kind,F);input={forward:1,boost};ride(9);w=watch(o);ride(4,d=>{a.s.yaw=Math.PI/2-o.yaw;w.step(d)});paces.push(Math.round(o.going))
  near(o.going/want,1,.07,row.name+' under a rider');assert(w.slide<.05,'feet hold under a rider: '+w.slide);assert(w.jerk<100*F,'no jolt under a rider: '+w.jerk)
 }
 input={};ride(9);near(o.going,0,.5,'and stops');reins.off();console.log('  ridden: walk, run, run sped up three times, walk',paces)
 a.giants.actors.delete(o.id);a.out.length=0
}
// The two that don't walk go faster too, with everything they are up to.
for(const kind of [4,5]){
 const row=speeds.kinds().find(q=>q.kind===kind),o=a.giants.actor(kind+1,[0,0,1,0,kind,t]);o.met=o.fought=o.given=o.visited=1e9
 const pace=[]
 for(const F of [1,3]){speeds.hasten(kind,F);a.put(o.x+3000,o.y);go(F>1?20:80,()=>a.put(o.x+3000,o.y));let far=0,x=o.x,y=o.y;const time=120/F;go(time,()=>{far+=Math.hypot(o.x-x,o.y-y);x=o.x;y=o.y;a.put(x+3000,y)},1/30);pace.push(far/time)}
 console.log(row.name,'goes',pace.map(v=>Math.round(v)));assert(pace[1]/pace[0]>1.8,row.name+' speeds up');speeds.hasten(kind,1);a.giants.actors.delete(kind+1)
}
