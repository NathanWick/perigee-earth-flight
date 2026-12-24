// A room that refuses one request must not cut the player off for good.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const code=fs.readFileSync('public/coop.js','utf8'),from=code.indexOf('const crewTrouble='),to=code.indexOf('async function syncCrew')
assert(from>0&&to>from)
let edits,events,optional
const dropped=[],c=vm.createContext({performance:{now:()=>0},JSON,room:'r',pilotId:'p',s:{},extraSightings:[],snapshot:()=>[],flightMotion(){},
 roomSky:{packet:()=>({})},companions:{packet:()=>[]},herd:{packet:()=>[]},crewMotion:{packet:()=>optional},fieldcraft:{inHands:()=>optional},
 forge:{payload:(n=24)=>({edits:edits.slice(0,n)}),refuse(id){dropped.push(id);edits=edits.filter(e=>e[0]!==id)}},
 liveWorld:{packet:(n=12)=>({eventCursor:4,events:events.slice(0,n),poses:[],stance:optional}),refuse(id){dropped.push(id);events=events.filter(e=>e[0]!==id)}}})
vm.runInContext(code.slice(from,to)+';this.packet=()=>crewPacket(0);this.refused=crewRefused;this.trouble=crewTrouble',c)
// The room accepts anything but the marked parts.
const run=()=>{
 for(let n=1;n<200;n++){
  const msg=c.packet()
  if(![...msg.edits,...msg.events].some(e=>e[1]==='bad')&&![msg.stance,msg.path,msg.load].includes('bad')){
   edits=edits.filter(e=>!msg.edits.includes(e));events=events.filter(e=>!msg.events.includes(e))
   if(!edits.length&&!events.length)return n
  }else c.refused(msg)
 }
 assert.fail('the queue never cleared')
}
const list=(k,n,bad)=>Array.from({length:n},(_,i)=>[k+i,i===bad?'bad':'good'])
const cases=[[30,3,17,-1],[0,5,-1,0],[1,0,0,-1],[8,8,-1,7],[0,0,-1,-1]]
for(const [a,b,x,y] of cases)for(const stance of [undefined,'bad']){
 edits=list('e',a,x);events=list('v',b,y);optional=stance;dropped.length=0;c.trouble.level=0
 run()
 assert.deepEqual(dropped,[...(x>=0?['e'+x]:[]),...(y>=0?['v'+y]:[])],'only the refused part is given up')
}
// Turning parts wrap, so no journey is too long to describe.
for(const file of ['buggy','submarine'])assert(!/b\.spin\+=q\.v|b\.spin\+=dt/.test(fs.readFileSync('public/'+file+'.js','utf8')),file+' spin wraps')
console.log('A refused request gives up only the part at fault, and long rides stay describable')
