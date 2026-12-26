// Running is the keyboard's ordinary pace: a tap of Shift walks, a hold
// sprints, and Shift as half of a shortcut changes nothing.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const js=name=>read('public/'+name+'.js','utf8'),cut=(t,a,b)=>t.slice(t.indexOf(a),t.indexOf(b,t.indexOf(a)))
const code=js('physics')+js('universe')+cut(js('flight'),'function shiftPress(','function navInput(')+
 cut(js('expedition'),'function walkInput()','function wings()')+cut(js('controller'),' function mixInput(',' function display(').replace(/\brun\b/g,'choice')
Function('assert','pace',`
${code}
let keys={},s=home(),joyX=0,joyY=0,now=1000,choice=0,flySprint=true,flightBoost=2,diving=false,paused=false,panel='',gate=true
const performance={now:()=>now},heard={},notes=[],notify=t=>notes.push(t),window={addEventListener:(k,f)=>(heard[k]??=[]).push(f)}
const cap=n=>Math.max(-1,Math.min(1,n))
globalThis.games={allows:()=>gate,rein:(q,c)=>c,swing:(q,a)=>a,pen(){}}
Function('s','window','performance','notify','env','with(env){'+pace+'}')(s,window,performance,notify,
 {get keys(){return keys},get paused(){return paused},get panel(){return panel}})
const footPace=globalThis.footPace,fire=(k,code)=>{for(const f of heard[k])f({code})}
const down=k=>{fire('keydown',k);shiftPress(k,now);keys[k]=true}
const up=k=>{fire('keyup',k);keys[k]=false}
const input=()=>{const c=walkInput();mixInput(c);return c}
const go=t=>{for(let i=0;i<t*60;i++){now+=1000/60;fly(s,1/60,input())}return s.v}
const near=(v,want,why)=>assert(Math.abs(v-want)<.05,why+' '+v)
const tap=(ms=90)=>{down('ShiftLeft');go(ms/1000);up('ShiftLeft')}
down('KeyW')
near(go(1),11,'runs at once')
// Q and E step sideways at the same pace, without turning, and undo each other.
up('KeyW');go(1)
for(const [k,side] of [['KeyQ',-1],['KeyE',1]]){
 const yaw=s.yaw;down(k);near(go(1),11,k+' runs');assert.equal(input().side,side);assert(Math.sign(s.east*Math.cos(yaw)-s.north*Math.sin(yaw))===side,k);assert.equal(s.yaw,yaw)
 down(side<0?'KeyA':'KeyD');assert.equal(input().side,side,'never doubled');up('KeyA');up('KeyD');up(k);go(1)
}
down('KeyQ');down('KeyE');assert.equal(input().side,0);up('KeyQ');up('KeyE')
down('KeyW');go(1)
// The sprint only comes with a held Shift, whatever was chosen for it.
for(const [pick,fast] of [[0,16],[2,22]]){
 choice=pick;near(go(1),11,'ordinary run with sprint '+pick)
 down('ShiftLeft');near(go(1),fast,'held');up('ShiftLeft');near(go(1),11,'let go');assert(footPace.running)
}
choice='super';near(go(9),11,'super never starts by itself');assert.equal(s.dashTime,0)
down('ShiftLeft');assert(go(.4)<12);assert(go(4.5)>300,'super on a held Shift');up('ShiftLeft');go(1);near(go(1),11,'after super')
// A tap walks and another runs, without a lurch on the way.
choice=2;down('ShiftLeft');assert(go(.15)<11.05,'a tap never sprints');up('ShiftLeft')
near(go(1),3.2,'walks');assert.match(notes.at(-1),/^Walking/)
down('ShiftLeft');near(go(1),22,'a hold sprints from a walk');up('ShiftLeft');near(go(1),3.2,'and walks on')
tap();near(go(1),11,'runs again')
// Tap and hold keeps its faster gait and leaves the pace alone.
tap();go(.1);down('ShiftLeft');near(go(1),32,'double tap and hold');up('ShiftLeft');assert(footPace.running)
tap();go(.1);tap();assert(footPace.running,'two taps cancel out');go(1)
// Shortcuts, clicks and places where nobody runs.
down('ShiftLeft');fire('keydown','KeyF');up('ShiftLeft');assert(footPace.running,'Shift + F')
down('ShiftLeft');fire('pointerdown');up('ShiftLeft');assert(footPace.running,'Shift + click')
for(const [on,off] of [[()=>paused=true,()=>paused=false],[()=>panel='party',()=>panel=''],[()=>gate=false,()=>gate=true],
  [()=>s.wings=true,()=>s.wings=false],[()=>s.swim=true,()=>s.swim=false],[()=>s.riding={pace:1},()=>delete s.riding],[()=>s.rover={},()=>delete s.rover]]){
 on();down('ShiftLeft');up('ShiftLeft');assert(footPace.running,String(on));off();now+=1000
}
for(const at of ['wings','swim','riding','rover','climb','scoped']){s[at]=true;assert(!walkInput().boost,at);delete s[at]}
// Crouched, the keys creep. Holding Shift stands up and runs.
s.ducking=true;assert(go(1)<2&&s.ducking,'creeps');down('ShiftLeft');go(1);up('ShiftLeft');assert(!s.ducking&&footPace.running)
// A stick on the screen or a pad is not the keyboard.
keys={};joyY=-1;assert(!walkInput().boost&&!walkInput().jog);joyY=0
keys={KeyW:true};const c=walkInput();mixInput(c,{x:0,y:0,look:0,pitch:0,lift:0,boost:true});assert.equal(c.runBoost,2,'a pad that sprints wins')
console.log('The keyboard runs, a tap of Shift walks, a hold sprints and shortcuts leave the pace alone')
`)(assert,js('foot-pace'))
