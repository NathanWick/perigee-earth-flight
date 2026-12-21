import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const code=['astronomy.min','sky-time','physics','universe','sky-map'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const run=Function('window','self','module','exports','require',code+`
// Astronomical reference positions use the real day/night cycle.
skyRules.set(initial(),'dayLock',false,true)
let worst=0
return (tests)=>{
 if(!skyTime.available)throw Error('ephemeris failed')
 for(const [y,m,d,h,lat,lon,z,expected] of tests){
  const q=initial()
  setGeo(q,lat*RAD,lon*RAD,0,z)
  skyTime.set(Date.UTC(y,m-1,d,h),0)
  const p=view(q)
  for(let i=0;i<9;i++){
   const axis=fromBasis(p.basis,toBasis(p.sky,bodyVector(i+1,p.solar)))
   const [alt,az]=expected[i].map(x=>x*RAD),cos=Math.cos(alt)
   const error=Math.acos(Math.min(1,dot(axis,[cos*Math.sin(az),cos*Math.cos(az),Math.sin(alt)])))/RAD*60
   if(error>2)throw Error([y,i,error])
   worst=Math.max(worst,error)
  }
 }
 skyTime.set(0,0);skyTime.update(5);if(skyTime.utc!==0)throw Error('hold')
 skyTime.set(0,600);skyTime.update(6);if(skyTime.utc!==3600000)throw Error('rate')
 return {maxArcminutes:worst,stars:skyMap[0].length,groups:new Set(skyMap[1].map(a=>a[0])).size}
}`)(globalThis,globalThis,undefined,undefined,undefined)
const stats=run(JSON.parse(read('source/sky-fixtures.json')))
assert(stats.maxArcminutes<2&&stats.groups===88&&stats.stars===5044)
console.log('36 topocentric directions vs DE421, hold and fast clock',stats)
