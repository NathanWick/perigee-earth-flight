// A flow and a body: whatever moves here, air or water, carries everybody by
// the same rule and by their weight.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256),X=900,Y=-1400
const at=(x,y,z,{tall=1.7,mass=75,grip=.6,u=0,v=0,dt=0}={})=>{const f=[...new Float32Array(m.memory.buffer,m.flowAt(x,y,z,tall,mass,grip,u,v,dt),10)]
 return {air:f.slice(0,3),water:f.slice(3,5),top:f[5],wet:f[6],go:f.slice(7)}}
const ground=(x,y)=>m.terrainLevel(x,y),speed=v=>Math.hypot(v[0],v[1])
const calm=at(X,Y,ground(X,Y));assert.deepEqual([...calm.air,...calm.water,...calm.go],[0,0,0,0,0,0,0,0],'still air')

// A tornado: the light fly, the heavy stand, nobody goes faster than the air.
Object.assign(c,{134:6,136:X,137:Y,244:3})
const by=[5,75,600,1500,6000,40000].map(mass=>at(X+15,Y,ground(X+15,Y),{mass}))
for(let i=1;i<by.length;i++)assert(speed(by[i].go)<=speed(by[i-1].go)+1e-4&&by[i].go[2]<=by[i-1].go[2],'heavier moves less')
assert(speed(by[1].go)>10&&speed(by[5].go)<speed(by[1].go)*.6)
for(const b of by)assert(speed(b.go)<=speed(b.air)+1e-3)
assert(speed(at(X+200,Y,ground(X+200,Y)).air)===0,'it has an edge')

// A haboob is a wall of air: a shove as the front passes, then a steady wind
// one can walk in, and an end.
Object.assign(c,{134:5,138:0})
const wall=(d,g=3,o)=>{c[135]=d;c[244]=g;return at(X,Y,ground(X,Y),o)}
assert.equal(speed(wall(60).air),0,'nothing before it')
const front=wall(0);assert(front.go[1]<-4&&Math.abs(front.go[0])<1e-3,'pushed the way it travels')
assert(speed(wall(-60).go)<1.2,'then a walker holds')
assert(speed(wall(0,5).go)>speed(front.go)&&speed(wall(0,1).go)<2)
assert.equal(speed(wall(-700,5).air),0,'and it ends')
assert(speed(wall(0,3,{mass:3100,grip:1}).go)<.01,'a truck stays put')
c[134]=0

// Rivers: the wet share counts, wading is hard, swimming goes with the stream.
let seen=0,waded=0
for(let x=-3000;x<3000&&seen<40;x+=37)for(let y=-3000;y<3000&&seen<40;y+=41){
 const depth=m.waterDepth(x,y);if(depth<.2)continue
 const bed=ground(x,y)-depth,foot=at(x,y,bed),flow=speed(foot.water);if(flow<.3)continue
 seen++
 assert(speed(foot.go)<=flow+1e-3&&foot.go[0]*foot.water[0]+foot.go[1]*foot.water[1]>=0,'with the stream')
 const float=at(x,y,ground(x,y)-1.6,{grip:.05});if(float.wet>.9)assert(speed(float.go)>flow*.8,'a swimmer drifts along')
 if(depth<.3){assert(speed(foot.go)<flow*.5,'ankle deep holds');waded++}
 assert(Math.abs(foot.top-ground(x,y))<.2)
 assert.equal(speed(at(x,y,ground(x,y)+3).water),0,'not above it')
}
assert(seen>12,'rivers '+seen)

// Something loose gathers speed, the same at any frame rate, up to the flow.
Object.assign(c,{134:5,135:0,244:5})
const fly=n=>{let u=0,v=0;for(let i=0;i<n;i++){const g=at(X,Y,ground(X,Y),{mass:15,grip:0,u,v,dt:1/n}).go;u+=g[0];v+=g[1]}return Math.hypot(u,v)}
const one=fly(1),many=fly(240);assert(Math.abs(one-many)<.01*many&&many<speed(at(X,Y,ground(X,Y)).air),one+' '+many)
c[134]=0
const start=process.hrtime.bigint();for(let i=0;i<4e4;i++)m.flowAt(X+i%50,Y,20,1.7,75,.6,0,0,0)
const cost=Number(process.hrtime.bigint()-start)/4e7;assert(cost<12,'cost '+cost)
console.log(`Wind and water carry by weight. ${seen} river places, ${cost.toFixed(2)} µs each`)
