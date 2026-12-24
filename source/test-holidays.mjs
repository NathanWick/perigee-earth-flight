// Holiday decorations and jobs are lists of the game. The engine draws what the
// list says and nothing without one.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
globalThis.eval(read('public/holidays.js','utf8'));globalThis.eval(read('public/jobs.js','utf8'))
const c=new Float32Array(m.memory.buffer,m.config(),256)
const picture=()=>{
 c.fill(0);c[20]=c[128]=1;c.set([0,8,1.72,9,0,-1,1.19,1,0,0,0,0,1,0,1,0]);c[21]=m.elevation(0,8)
 c.set([1,-.6,0,.8,1,1,-.6,0,.8,0],170);m.stemSize(0,0)
 c[3]=500;m.render(320,180,0,0);c[3]=9;m.render(320,180,0,0)
 return new Uint32Array(m.memory.buffer,m.framebuffer(),320*180).slice()
}
const plain=picture();holidays.attach(m);const dressed=picture(),changed=dressed.filter((v,i)=>v!==plain[i]).length
assert(changed>500,'decorations show: '+changed)
holidays.attach(m,'none');assert.deepEqual(picture(),plain,'an empty list leaves the plain village')
for(const row of holidays.list.christmas){assert(holidays.order.includes(row[0]));assert(row.length<=7&&row.slice(1).every(Number.isFinite))}
// Numbers of jobs are saved, so the old nine stay where they are.
assert.deepEqual(jobs.list.slice(0,9).map(j=>j.job+j.task),['0fetch','1hunt','2survey','1watch','1watch','1watch','2survey','2survey','0fetch'])
for(const [i,g] of jobs.givers.entries())for(let done=0;done<12;done++)for(const n of g.offers(done))assert.equal(jobs.list[n].job,i)
console.log(holidays.list.christmas.length+' decorations and '+jobs.list.length+' jobs are data')
