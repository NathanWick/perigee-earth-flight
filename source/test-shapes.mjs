import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const params=new Float32Array(m.memory.buffer,m.config(),256)
// Run the movement code against the seeded world with an in-memory save.
const lib=['physics','universe','alpine','forge'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const stub=()=>({children:[],dataset:{},classList:{add(){},remove(){}},append(b){this.children.push(b)},firstChild:{},setAttribute(){},addEventListener(){}})
const el={},$=id=>el[id]??=stub()
$('toolTabs').children=[stub(),stub(),stub()]
const data=new Map()
const game=Function('wasm','values','$','document','window','canvas','localStorage',lib.replace('let m,config,nHull','let m=wasm,config=values,nHull')+
`;let s=home(),panel='',paused=false,audio=false;forge.attach(wasm);function notify(){}
return {s,home,forge,fly,local:alpine.local,displace,height:alpine.height}`)(
 m,params,$,{...stub(),body:stub(),createElement:stub},stub(),stub(),{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)})
const {s,home,forge,fly,local,displace,height}=game
s.tilt=.32
forge.key('KeyG');forge.key('Digit3');forge.key('KeyV')
for(const code of [88,89,90,3]){
 forge.stroke(false)
 assert.deepEqual(JSON.parse(data.get('pg10:solo')).at(-1).slice(1),[0,5,0,code]);assert.equal(m.solidAt(0,5,0),code)
}

forge.undo();assert.equal(m.solidAt(0,5,0),90)
forge.world('test');forge.world('');assert.equal(m.solidAt(0,5,0),90)
forge.undo();forge.undo();forge.undo()
for(let i=0;i<3;i++)forge.key('KeyV')
forge.key('KeyT');forge.stroke(false)
assert.equal(m.solidAt(0,5,0),92)
forge.key('KeyV');forge.stroke(false)
assert.equal(m.solidAt(0,5,0),3)
m.edit(50,2,0,91)
assert.equal(m.elevation(50.25,2.5),.25)
assert.equal(m.footing(50.25,2.5,1.1),.25)
assert(m.ceiling(50.25,2.5,.25)>5)
m.edit(50,2,0,95);assert.equal(m.ceiling(50.25,2.5,0),.25)
console.log('Quarter stacking, full cells, undo and replay, matching slopes and collision passed')
