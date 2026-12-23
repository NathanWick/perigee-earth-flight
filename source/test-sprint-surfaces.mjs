// A sprint over stairs, posts, logs and open ground, with the live walking solver.
import assert from 'node:assert/strict'
import {game,wasm as m} from './timber-fixture.mjs'
const s=game.s,eye=()=>{s.accumulator=0;const p=game.walkingView(s);return game.alpine.height(p)+p.h}
const RUN={forward:1,boost:true},TWICE={...RUN,runBoost:2}
function place(x,y,yaw=0,feet){
 game.at(x,y)
 Object.assign(s,{time:0,walk:true,third:false,yaw,feet,jump:0,jv:0,v:0,east:0,north:0,stride:0,falling:false,wings:false,ducking:false,crouch:0,skid:0})
 parkour.stop(s)
}
// Trace one run: moves made, the largest lens step, and speed by position.
function go(seconds,c){
 const out={moves:[],jolt:0,path:[]};let last=eye(),was
 for(let i=0;i<seconds*120;i++){
  game.walkStep(s,c)
  if(s.scramble&&s.scramble!==was){was=s.scramble;out.moves.push(was)}
  const now=eye(),[,y]=game.alpine.local(s)
  out.jolt=Math.max(out.jolt,Math.abs(now-last));last=now
  out.path.push([y,s.v,s.jump>0&&!s.scramble])
 }
 return out
}
const within=(t,a,b)=>t.path.filter(p=>p[0]>a&&p[0]<b).map(p=>p[1])
const wood=(kind,x,y,z,length,radius,pitch=0)=>assert(game.forge.campEdit(0,0,[4,kind,length,radius,0x70432a,x*1000,y*1000,Math.round(z*1000),0,pitch,0],234))
const ground=(x,y)=>m.elevation(x,y)
const Y=-32
// The two flights at the zoo, with a landing between them.
const X=220.5,middle=[-81.6,-78.2],sure=(a,b)=>assert(Math.abs(a-b)<.05,a+' is not '+b)
for(const [c,most] of [[RUN,5],[TWICE,6]]){
 place(X,-90);const up=go(3.4,c),flights=[within(up,-89,-85.6),within(up,...middle)]
 for(const v of flights){
  assert(v.length>60,'the flight takes time '+v.length)
  assert(Math.max(...v)<most&&Math.min(...v)>3.6,'pace going up '+[Math.min(...v),Math.max(...v)])
 }
 assert(Math.max(...within(up,-84.8,-82.5))<9.5,'no dash across the landing')
 assert(up.jolt<.08,'smooth going up '+up.jolt)
 assert(!up.path.some(p=>p[0]<-78&&p[2]),'boots stay on the treads')
 place(X,-77.6,Math.PI,15);const down=go(1.6,c),v=within(down,-82,-78.5)
 sure(m.footing(X,-77.6,15.1),15)
 assert(Math.max(...v)<8&&Math.min(...v)>3.6,'pace going down '+Math.max(...v));assert(down.jolt<.1,'smooth going down '+down.jolt)
}
// A post is vaulted head on and when only a shoulder would hit it.
// Driven half a metre into the ground, so that it stays upright.
wood(0,30,Y,ground(30,Y)+.3,160,16,90)
for(const c of [RUN,TWICE])for(const off of [0,.25,-.25]){
 place(30+off,Y-6);const t=go(1.4,c)
 assert.deepEqual(t.moves.map(a=>a.kind),['vault'],'post '+off)
 // The palm is on the post, not beside it.
 const a=t.moves[0],side=(a.mirror?1:-1)*a.hold
 assert(Math.abs(off+side)<.17,'palm on the post '+[off,side]);assert(t.jolt<.06)
}
place(30.8,Y-6);assert.equal(go(1.4,RUN).moves.length,0,'a clear miss is left alone')
// A low log is hopped at an even pace. A walk just steps over it.
wood(0,14,Y,ground(14,Y)+.17,400,17)
for(const c of [RUN,TWICE]){
 place(14,Y-6);const t=go(1.4,c)
 assert.equal(t.moves.length,1);assert(t.moves[0].hop)
 assert(Math.min(...within(t,Y-.6,Y+.6))>7,'a hop keeps its stride');assert(t.jolt<.08)
}
place(14,Y-3);assert.equal(go(1.6,{forward:1}).moves.length,0)
// Open ground keeps its full speed.
place(60,Y-20);const open=go(1.6,TWICE);assert(open.path.at(-1)[1]>21.5,'open ground '+open.path.at(-1)[1])
console.log('Sprinted up and down stairs, over a post from three sides and a log, and across open ground')
