import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const lib=['physics','universe','alpine','forge'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const stub=()=>({children:[],dataset:{},classList:{add(){},remove(){}},append(b){this.children.push(b)},firstChild:{},setAttribute(){},addEventListener(){}})
const el={},$=id=>el[id]??=stub()
$('toolTabs').children=[stub(),stub(),stub()]
const data=new Map()
const {fly,local,gradient,at,height}=Function('wasm','values','$','document','window','canvas','localStorage',lib.replace('let m,config,nHull','let m=wasm,config=values,nHull')+
`;let s=home(),panel='',paused=false,audio=false;forge.attach(wasm);function notify(){}
return {fly,local:alpine.local,gradient:alpine.gradient,height:alpine.height,at(x,y){
  const q=home()
  setGeo(q,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0)
  return q
 }}`)(m,c,$,{...stub(),body:stub(),createElement:stub},stub(),stub(),{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)})
assert(m.size()>4000)
function run(x,y,fps,seconds){
 const q=at(x,y),z=height(q)
 let peak=0,airborne=0,drop=0,previous=z
 for(let j=0;j<fps*seconds;j++){
  fly(q,1/fps,{})
  const current=height(q)+q.jump
  peak=Math.max(peak,q.skid||0)
  airborne=Math.max(airborne,q.jump)
  drop=Math.max(drop,previous-current)
  previous=current
  assert(Number.isFinite(current+q.v+q.jv)&&q.jump>=0)
 }
 return {x,y,peak,airborne,drop,fall:z-previous,end:local(q),speed:q.v}
}
const level=run(0,0,30,2)
assert(level.fall===0&&level.peak===0)
const cliff=run(-3529,0,30,5)
const slope=run(0,1510,30,5)
assert(cliff.airborne>1&&cliff.fall>12&&cliff.speed<.1,'Did not fall and stop on the shelf')
assert(slope.peak>5&&slope.fall>25&&slope.airborne<.1,'Missing downhill slide')
assert.equal(run(0,1518,30,5).fall,0,'Slipped on climbable terrain')
for(const rate of [15,60,120]){
 for(const q of [cliff,slope]){
  const result=run(q.x,q.y,rate,5)
  assert(Math.abs(q.fall-result.fall)<.01&&result.drop<24/rate)
 }
}
console.log('Five-second slide and cliff drop at 15–120 Hz',slope,cliff)
