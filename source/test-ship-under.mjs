// The parked ship is its hull and three legs, not a pillar of air around them.
// Walk below it with the real engine, on Earth and on worlds without a chart.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game as g,wasm as m} from './timber-fixture.mjs'
const physicalBodies=Function(read('public/bodies.js','utf8')+';return physicalBodies')()
const {s,alpine}=g,things=globalThis.things,dt=1/120
// Ship coordinates: forward and right of the middle.
const turn=()=>[Math.sin(s.ship.yaw),Math.cos(s.ship.yaw)]
let X,Y
const put=(f,r,heading)=>{
 const [a,b]=turn()
 g.at(X+f*a+r*b,Y+f*b-r*a)
 Object.assign(s,{walk:true,landed:true,feet:undefined,jump:0,jv:0,falling:false,skid:0,east:0,north:0,v:0,crouch:0,exitHop:null,wings:false,
  yaw:s.ship.yaw+heading,time:s.time+1})
}
const where=()=>{const [e,n]=g.surfaceDelta(s,s.ship.lat,s.ship.lon),[a,b]=turn();return [-e*a-n*b,-e*b+n*a]}
const walk=(seconds,input={forward:1})=>{for(let i=0;i<seconds/dt;i++)g.walkStep(s,input,dt);return where()}
const near=(a,b,e,text)=>assert(Math.abs(a-b)<e,text+': '+a+', not '+b)
const park=(x,y,yaw)=>{g.at(x,y);s.ship={lat:s.lat,lon:s.lon,yaw,body:s.body};[X,Y]=alpine.local(s.ship);things.place(m,X,Y)}
// Open ground, first level and then on a hillside.
const sites={}
for(let i=0;i<9000&&!(sites.level&&sites.slope);i++){
 const x=-1500+(i%90)*34,y=-3700+Math.floor(i/90)*34,z=m.terrainLevel(x,y)
 const drop=Math.max(...[[8,0],[-8,0],[0,8],[0,-8]].map(([a,b])=>Math.abs(m.terrainLevel(x+a,y+b)-z)))
 const kind=drop<.25?'level':drop>1.4&&drop<2.2?'slope':null
 if(!kind||sites[kind]||m.waterDepth(x,y)||m.solidHit(x,y,z,14,3)||m.treeNear(x,y,14))continue
 sites[kind]=[x,y]
}
assert(sites.level&&sites.slope)
for(const yaw of [0,.8,-2.1]){
 park(...sites.level,yaw)
 // Right through, from wing to wing and from nose to tail beside the nose leg.
 put(0,9,-Math.PI/2);assert(walk(6)[1]<-8,'from wing to wing')
 put(8,1.2,Math.PI);assert(walk(6)[0]<-8,'from nose to tail')
 // Each leg stops a walker at its skin, and the walker can leave again.
 put(-2.2,6,-Math.PI/2);const leg=walk(3)[1];assert(leg>2.8&&leg<3.7,'the right leg stops: '+leg)
 assert(walk(1,{forward:-1})[1]>leg+1,'and lets go')
 put(-2.2,-6,Math.PI/2);near(walk(3)[1],-leg,.15,'the left leg')
 put(7,0,Math.PI);const nose=walk(3)[0];assert(nose>2.8&&nose<4,'the nose leg stops: '+nose)
 // A jump ends at the belly, and the player lands and walks on.
 put(0,0,0);s.jv=4.4;let top=0
 for(let i=0;i<150;i++){g.walkStep(s,{},dt);top=Math.max(top,s.jump)}
 assert(top>.5&&top<=.75,'the head stays below the belly: '+top);assert.equal(s.jump,0)
 put(0,12,0);s.jv=4.4;top=0;for(let i=0;i<150;i++){g.walkStep(s,{},dt);top=Math.max(top,s.jump)}
 assert(top>.8,'in the open a jump is as high as ever: '+top)
 assert.equal(things.roof(X,Y,m.terrainLevel(X,Y)+6),Infinity,'nothing hangs over whoever is above it')
}
// On a hillside the hull may come close to the ground on one side. No step
// ever takes the head into it, and nobody is held once inside.
for(const yaw of [0,1.57,3.1,-1.57]){
 park(...sites.slope,yaw)
 for(let k=0;k<16;k++){
  const a=k*Math.PI/8;put(10*Math.cos(a),10*Math.sin(a),a+Math.PI)
  for(let i=0;i<6/dt;i++){
   g.walkStep(s,{forward:1},dt)
   const [x,y]=alpine.local(s),z=alpine.height(s)
   for(const o of things.around(x,y,3,['item']))if(o.hull){
    const [f,l]=o.hull.local(x,y)
    if(Math.abs(f)<o.hull.length&&Math.abs(l)<o.hull.width)assert(o.hull.bottom(f,l)>z+1.45,'head in the hull at '+where())
   }
  }
 }
}
// A car, 1.9 m high, fits between the legs and hits one like any post.
park(...sites.level,0)
const car=(f,r)=>physicalBodies.hull({x:X+r,y:Y+f,yaw:0,length:2.4,width:1.05,z:m.terrainLevel(X,Y),low:.2,high:1.9})
const met=h=>things.around(X,Y,9,['item']).filter(o=>physicalBodies.touch(h,o,.05)?.gap<0)
assert.equal(met(car(-2.2,0)).length,0,'room between the legs');assert(met(car(-2.2,2.9)).length>0,'a leg stops a car')
assert(met(car(-2.2,2.9)).every(o=>o.velocity.every(v=>v===0)&&o.mass===Infinity),'nothing pushes the ship')
// The camera behind somebody below the ship stays below it too.
park(...sites.level,0);put(0,0,0)
const eye=m.terrainLevel(X,Y)+1.72,k=things.outlook([X,Y,eye],[0,-4,1.6],1)
assert(k>.2&&k<.7&&eye+1.6*k<m.parkedHeight(X,Y,0)-.7,'the lens stays below the belly: '+k)
assert.equal(things.outlook([X,Y-30,eye],[0,-4,1.6],1),1)
// Boarding from below: walk out first, then up over the wing.
put(-.5,.8,1);assert(g.wingTransfer(s,true))
let last=null,under=true
for(let i=0;i<2000&&s.exitHop;i++){
 g.walkStep(s,{},dt)
 if(!s.exitHop)break
 const [f,r]=where(),z=s.feet+s.jump-m.terrainLevel(X,Y)
 if(last)assert(Math.hypot(f-last[0],r-last[1],z-last[2])<.14,'no leap at '+[f,r,z])
 if(z<.05&&Math.abs(r)>4.7)under=false
 if(under)assert(z<.05,'nobody rises through the wing: '+[f,r,z])
 last=[f,r,z]
}
assert(!s.walk&&!under,'aboard')
// Worlds without a chart of solid things use the same shapes.
Function('assert',['physics','universe','bodies'].map(n=>read('public/'+n+'.js','utf8')).join('\n')+`
for(const id of [2,3,4]){
 const q=home();board(q);q.body=id;setGeo(q,.44,.45,-.86,0);exitShip(q,false)
 const c=Math.cos(q.ship.yaw),n=Math.sin(q.ship.yaw)
 const go=(f,r,heading,t)=>{
  q.lat=q.ship.lat;q.lon=q.ship.lon;chartMove(q,f*n+r*c,f*c-r*n)
  Object.assign(q,{yaw:q.ship.yaw+heading,east:0,north:0,v:0,jump:0,jv:0})
  for(let i=0;i<t*120;i++)walkStep(q,{forward:1},1/120)
  const [e,k]=surfaceDelta(q,q.ship.lat,q.ship.lon);return [-e*n-k*c,-e*c+k*n]
 }
 assert(go(0,9,-Math.PI/2,6)[1]<-8,'below the ship on '+id)
 const leg=go(-2.2,6,-Math.PI/2,3)[1];assert(leg>2.8&&leg<3.7,'its leg on '+id+' '+leg)
 go(0,0,0,0);q.jv=4.4;let top=0
 for(let i=0;i<600;i++){walkStep(q,{},1/120);top=Math.max(top,q.jump)}
 assert(top>.5&&top<=.75,'its belly on '+id+' '+top)
}`)(assert)
console.log('People walk below the ship, meet its legs and belly, and board from there')
