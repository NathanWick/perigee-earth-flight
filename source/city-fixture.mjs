import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
export {m}
export function cityFixture(towns=false){
 const stub=()=>({children:[],dataset:{},classList:{add(){},remove(){}},append(b){this.children.push(b)},firstChild:{},setAttribute(){},addEventListener(){},close(){}})
 const el={},$=id=>el[id]??=stub()
 $('toolTabs').children=[stub(),stub(),stub()]
 const data=new Map()
 const code=['makings','physics','universe','alpine','aiming','forge','bodies','motorcar','crumple','buggy','wild','lives','weighing','natures','decide','habitat','joinery','kinds','things','metro','collapse','market-place',...(towns?['farmland','townland','characters','townsfolk','tamarack']:[]),'commons'].map(n=>read('public/'+n+'.js','utf8')).join('\n;')
 return Function('wasm','$','document','window','canvas','localStorage','handlers',
  code.replace('let m,config,nHull','let m=wasm,config=new Float32Array(wasm.memory.buffer,wasm.config(),256),nHull')+`
  // No loose timber stands about in this city.
  physicalBodies.member=()=>{}
  let s=home(),panel='',paused=false,audio=false,dialog,trades=0
  const itemDial={show(a){dialog=a}},fieldcraft={market(){trades++},clear(){},travel(){},replay(){},rackAck(){},prepareImpact(){},collectThing(){}}
  function menu(value){paused=value}
  function notify(text){s.notice=text}
  forge.attach(wasm)
  function at(x,y,yaw,feet){
   setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),yaw,0)
   Object.assign(s,{yaw,feet,jump:0,jv:0,east:0,north:0,v:0,falling:false})
  }
  return {run,s,forge,buggy,civic,collapse,at,local:()=>alpine.local(s),select:i=>dialog.items[i].choose(),get trades(){return trades}}
 `)(m,$,{...stub(),body:stub(),createElement:stub},stub(),stub(),{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}, {})
}
