// Replay the actual game systems against isolated local storage.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const wasm=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
wasm.prepare();wasm.bake()
const c=new Float32Array(wasm.memory.buffer,wasm.config(),256)
const data=new Map(),storage={setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}
const stub=()=>({children:[],style:{},dataset:{},classList:{add(){},remove(){}},append(b){this.children.push(b)},firstChild:{},setAttribute(){},addEventListener(){},showModal(){this.open=true},close(){this.open=false}})
const code=['physics','universe','alpine','forge','bodies','pieces','crumple','buggy','parkour','rafts','kinds','makings','tool-care','things','aiming','joinery','timber-physics','builder','village-doors','camp'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('stumpLog,goods,market','stumpLog,goods,trade,coins,market')
 .replace('return {prepareImpact:','return {dynamics,rafts,shop,beams,address,prepareImpact:')
 .replace('exitBlocked,get indoors','pilotPose,suitPose,exitBlocked,get indoors')
const run=()=>{
 const events={},el={},$=id=>el[id]??=stub()
 $('toolTabs').children=[stub(),stub(),stub()]
 return Function('wasm','c','$','document','window','canvas','localStorage','handlers',`
 const trials=globalThis.testTrials||{timber:true};let trail,audio=false,panel='',paused=false,joined=false,festive=true,pad={using:false,legend:k=>k},s,notice
 function notify(t){notice=t}
 function menu(v){paused=v}
 `+code.replace('let m,config,nHull','let m=wasm,config=c,nHull')+`
 campTimeShift=8*3600;s=home();fieldcraft.attach(wasm,c);forge.attach(wasm)
 function frame(dt=0){
  s.time+=dt
  const p=view(s),[x,y]=alpine.local(s)
  c.set([x,y,p.h,p.time,0,0,p.fov,...p.basis.flat(),0])
  c[20]=1;c[21]=s.testFloor??wasm.elevation(x,y);c[128]=1
  c.set([1,...p.sun,smooth(-.155,.235,p.sun[2]),(p.solar.days%1)*TAU,-.62,-.55,.56,0],170)
  fieldcraft.frame(p,x,y)
  return p
 }
 function at(x,y){setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0);s.tilt=.38;return frame()}
 return {bootsDown,document,canvas,get tools(){return $('toolRack').children.find(el=>el.id==='joinTools')},
  walkStep,walkingView,alpine,buggy,joinery:createJoinery(),depart,travel,view,board,setGeo,enu,unit,fromBasis,canSkydive,startSkydive,shipLoose,deployChute,surfaceDelta,wingTransfer,pose(p=view(s)){const pose=alpine.pilotPose(p);if(pose)alpine.suitPose(pose,pose.off);return new Float32Array(wasm.memory.buffer,wasm.playerPose(),40).slice()},trials,pad,jumpSpeed,setTool:tool=>{trail=tool},local:()=>alpine.local(s),leave:()=>window.events.pagehide(),s,kit:fieldcraft,forge,at,frame,$,step:(ctrl={})=>run(s,1/120,ctrl),get notice(){return notice}}
 `)(wasm,c,$,{...stub(),body:stub(),createElement:stub},{events,addEventListener:(k,f)=>events[k]=f},stub(),storage,{})
}
let game=run()
const cut=()=>game.kit.chop()
const key=k=>game.kit.key('Key'+k)
const frame=t=>game.frame(t)
function draw(gpu=1){
 let v=wasm.render(420,280,gpu,0)
 assert(wasm.triangles()<333334)
 return v
}
const stems=new Float32Array(wasm.memory.buffer,wasm.stemData(),256*16)
function restore(snapshot){
 data.clear();for(const entry of snapshot)data.set(...entry)
 wasm.clearGrove();wasm.clearBrush();wasm.clearNotches();game=run()
}
export {game,cut,key,frame,draw,stems,restore,wasm,c,data}
