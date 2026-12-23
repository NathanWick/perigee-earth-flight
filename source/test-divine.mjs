// The God mode hands: a sound mesh, finite poses for every power, and a layer
// that disappears whenever nothing draws it.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import vm from 'node:vm'

const packed=readFileSync('public/divine-hand.bin')
assert(packed.length<600*1024,'the hands stay a small download')
const plain=gunzipSync(packed)
assert.equal(plain.length,8+15*36+plain.readUInt32LE(0)*28+plain.readUInt32LE(4)*2)

let clock=1000,lost=false
const drawn=[],uploads=[],matrices=[]
const gl=new Proxy({},{get:(_,k)=>{
 if(k==='getProgramParameter')return (p,what)=>what==='ACTIVE_UNIFORMS'?0:true
 if(k==='ACTIVE_UNIFORMS'||k==='LINK_STATUS')return k
 if(k==='isContextLost')return ()=>lost
 if(k==='bufferData')return (_,data)=>uploads.push(data)
 if(k==='uniformMatrix4fv')return (_,flip,m)=>matrices.push([...m])
 if(k==='drawElements')return (_,n)=>drawn.push(n)
 if(typeof k==='string'&&/^[A-Z0-9_]+$/.test(k))return 1
 return ()=>({})
}})
const listeners={},layer={hidden:true,setAttribute(){},addEventListener:(k,f)=>listeners[k]=f,getContext:()=>gl}
const toggle={checked:true},stored={}
const context=vm.createContext({console,Response,DecompressionStream,Float32Array,Uint32Array,Uint8Array,Uint16Array,Math,Error,
 $:id=>id==='divineHands'?toggle:{after(){}},
 document:{createElement:()=>layer},localStorage:{getItem:k=>stored[k]??null,setItem:(k,v)=>stored[k]=v},
 performance:{now:()=>clock},innerWidth:1440,innerHeight:900,devicePixelRatio:2,
 fetch:async()=>new Response(packed)})
vm.runInContext(readFileSync('public/divine.js','utf8'),context)
const divine=context.divine,view={sun:[.4,-.3,.8],basis:[[1,0,0],[0,1,0],[0,0,-1]]}
divine.begin();divine.draw(view,'Dig',0);divine.end()
assert(layer.hidden,'nothing shows until the mesh arrives')
for(let i=0;i<200&&uploads.length<2;i++){await new Promise(r=>setTimeout(r,5));divine.begin();divine.draw(view,'Dig',0);divine.end()}
assert.equal(layer.hidden,false)

const vertices=uploads.find(v=>v instanceof Uint8Array),indices=uploads.find(v=>v instanceof Uint16Array),count=vertices.length/28
assert(indices.every(v=>v<count),'every triangle names a real vertex')
for(let i=0;i<count;i++){
 const o=i*28
 assert.equal(vertices[o+24]+vertices[o+25]+vertices[o+26]+vertices[o+27],255,'bone weights are whole')
 for(let k=20;k<24;k++)assert(vertices[o+k]<17)
}

const powers=['Dig','Fill','Level','Clear','Scorch','River','Garden','Meteor','Meteor shower','Nuclear burst','Volcano','Earthquake','Tornado','Tsunami','Forest fire','Haboob','Unknown']
for(const name of powers){
 matrices.length=0
 divine.cast(name)
 for(let i=0;i<90;i++){clock+=1000/60;divine.begin();divine.move(Math.sin(i),Math.cos(i));divine.draw(view,name,.4);divine.end()}
 assert.equal(matrices.length,180,'both hands draw each frame')
 for(const m of matrices){
  assert(m.every(Number.isFinite),name+' keeps a finite pose')
  // Bones only turn and move, so no pose can stretch the hand.
  for(let b=0;b<17;b++)assert(Math.abs(Math.hypot(m[b*16],m[b*16+1],m[b*16+2])-1)<.01,name+' never stretches')
  assert(m[16+14]<-20,name+' stays in front of the eye')
 }
}
// The player's own hands, the change and every idle sign keep the same promises.
const sound=(opts,frames,what)=>{
 matrices.length=0
 for(let i=0;i<frames;i++){clock+=1000/60;divine.begin();divine.draw(view,'Dig',.2,opts(i/frames));divine.end()}
 for(const m of matrices){
  assert(m.every(Number.isFinite),what+' keeps a finite pose')
  for(let b=0;b<17;b++)assert(Math.abs(Math.hypot(m[b*16],m[b*16+1],m[b*16+2])-1)<.01,what+' never stretches')
 }
}
for(const flying of [true,false])sound(t=>({form:t,flying}),60,'the change')
sound(()=>({}),60,'rest')
for(const name of ['gather','rise','clench','ripple']){divine.omen(name);sound(()=>({}),250,name);assert.equal(divine.sign,'',name+' ends')}
let seen=false
for(let i=0;i<1500&&!seen;i++){clock+=1000/60;divine.begin();divine.draw(view,'Dig',0);divine.end();seen=!!divine.sign}
assert(seen,'idle hands make a sign now and then')
divine.cast('Dig');assert.equal(divine.sign,'','a power interrupts it')
sound(()=>({away:true}),60,'leaving');assert(layer.hidden,'hands lower out of view instead of vanishing')
sound(()=>({}),5,'return');assert(!layer.hidden)
divine.begin();divine.end();assert(layer.hidden,'an open menu or a journey clears the hands')
toggle.checked=false;divine.begin();divine.draw(view,'Dig',0);divine.end();assert(layer.hidden,'the setting turns them off')
toggle.checked=true;toggle.onchange();assert.equal(stored['perigee.hands'],'on')
// A lost graphics context waits, then rebuilds when it returns.
listeners.webglcontextlost({preventDefault(){}});lost=true
divine.begin();divine.draw(view,'Dig',0);divine.end();assert(layer.hidden)
lost=false;uploads.length=0;divine.begin();divine.draw(view,'Dig',0);divine.end()
assert(!layer.hidden&&uploads.length>1,'the mesh is sent again')
console.log('God mode hands: '+count+' vertices, '+powers.length+' powers, hiding and recovery passed')
