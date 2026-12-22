import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.mythicalEnabled(1);m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const code=['physics','universe','wild','lives','alpine','reserves','tracking'].map(name=>read('public/'+name+'.js','utf8')).join('\n').replace('let m,config,nHull','let m=wasm,config=values,nHull')
const game=Function('wasm','values',`
 const handlers={},$=()=>({}),joined=false,forge={settle(q){q.feet=alpine.height(q)}}
 let pendingFlight=null,firstPerson=true,joyX=0,joyY=0,s
 function displays(){}function notify(){}function openPanel(){}
 `+code+`
 s=home()
 return {wildlifeTrail,local:alpine.local,view,lifeProfiles,get q(){return s}}`)(m,c)
const issues=[]
let max=0,hidden=[]
for(let t=0;t<144;t++){
 const a=game.lifeProfiles[t]
 m.territory(t)
 if(m.region(c[150],c[151])!==a.area||!c[155]||c[154]<a.lo||c[154]>a.hi)issues.push([t,'home'])
 const home=c.slice(150,156)
 game.q.time=13
 game.wildlifeTrail.track(t)
 const p=game.view(game.q),[x,y]=game.local(p)
 c.set([x,y,p.h,p.time,0,0,p.fov,...p.basis.flat(),0]);c[20]=c[128]=1;c[21]=m.elevation(x,y);c[147]=t+1
 m.render(480,270,1,0)
 max=Math.max(max,m.triangles())
 if(c[158]<a.lo||c[158]>a.hi)issues.push([t,'group',c[158],a.lo,a.hi])
 if(!Array.from({length:m.itemCount()},(_,i)=>new Uint32Array(m.memory.buffer,m.itemBuffer()+32*i,2)[1]).includes(t))hidden.push(t)
 m.territory(t);assert.deepEqual(c.slice(150,156),home)
}
console.log('144 primary sites checked. Issues',issues,'out of view',hidden,'peak triangle count',max)
assert.equal(issues.length,0);assert(!hidden.length)
