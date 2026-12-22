import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'

const js=readFileSync('public/plumbing.js','utf8')
const line=Function(js.split('globalThis.plumbing=')[0]+';return hydraulicLine()')()
const near=(a,b)=>assert(Math.abs(a-b)<.0001,a+' vs '+b)
const tip=[14,19,0]
const w={intake:false,x:14,y:15,z:0,yaw:0,depth:4.2,pipe:[],reserve:20,charge:0,pending:0,target:tip}
assert.equal(line.discharge(w,tip).flow,0)
assert(line.discharge(w,tip,.6).flow>0)
w.charge=10
assert(line.discharge(w,tip).flow>0)
assert.equal(line.discharge(w,[14,19,9]).flow,0)
assert.equal(line.discharge(w,[14,60,0]).flow,0)
w.pipe.push([14,40,1],[14,55,1])
assert(line.discharge(w,[14,60,0]).flow>0)
w.pipe[0][2]=12
assert.equal(line.discharge(w,[14,60,0]).flow,0)
w.pipe=[]
m.liveFlow(1)
// A blocked outlet retains the dose. Reopening spends exactly the remaining
// charge and deposits a real, recoverable water column.
const blocked={pourLitres:()=>0}
for(let i=0;i<6;i++)assert.equal(line.transfer(w,blocked,tip,1,0),0)
near(w.pending+w.reserve,20)
assert(w.pending>=6)
let litres=0
for(let i=0;i<8;i++)litres+=line.transfer(w,m,tip,1,0)
near(litres,10)
near(w.pending,0)
near(w.reserve,10)
near(w.charge,0)
near(m.drawLitres(...tip,20),10)
const river={...w,intake:true,level:4,z:3,depth:1}
const rate=line.discharge(river,tip).flow
assert(rate>0)
assert(line.discharge({...river,level:6},tip).flow>rate)
assert.equal(line.discharge({...river,level:-1},tip).flow,0)
console.log('Hose reach, pipe crests, wheel lift, gravity feed, priming and blocked outlet conservation passed')
