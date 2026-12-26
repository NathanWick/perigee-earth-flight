// Nobody stands inside somebody else: people and animals of any game, wherever
// they appear or stop, and the residents of the world.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const file=n=>read('public/'+n+'.js','utf8')
Function(file('makings'))();Function(file('elbow-room'))();Function(file('frames'))();Function(file('warmth'))();Function(file('effects'))();Function(file('weighing'))()
const {createCast,narration,gameRun}=Function(file('game-cast')+file('games').split('// The referee')[0]+'return {createCast,narration,gameRun}')()
const apart=(a,b)=>Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1])
const closest=list=>{let d=Infinity;list.forEach((a,i)=>list.slice(i+1).forEach(b=>d=Math.min(d,apart(a,b))));return d}
const person=o=>({person:1,size:1,kg:72,hover:.9,r:.36,turn:9,speed:1.2,solid:false,...o})
function stage(kinds,start=[],o={}){
 const player={p:[0,0,1],v:[0,0,0],yaw:0},touched=[],game={rules:[],scene:{kinds},narrator:{setup:{start}},results:[{title:'End',text:''}]}
 const world={floor:()=>0,gravity:()=>9.81,player:()=>player,walk:(from,x,y)=>o.wall?.(x,y)?null:0,...o.world}
 const cast=createCast(game.scene,world,(n,f)=>touched.push([n,f]),7,narration(game,null)),run=gameRun(game,null,{act:cast.act,count:cast.count,owns:cast.owns,now:()=>cast.clock})
 cast.begin(run)
 return {cast,player,touched,go(s,each){for(let i=0;i<Math.round(s*60);i++){cast.step();each?.()}},of:k=>cast.actors.filter(a=>a.kind===k&&!a.gone)}
}
const follow=[{seek:'player',stop:1.7,speed:1.5}]

// The spot from the report: three who got up follow the player and stop.
for(const from of [[[6,6],[6.4,6],[7,7]],[[9,0],[12,0],[15,0]],[[5,5],[5,5],[5,5]]]){
 const t=stage({guest:person({mind:follow})})
 for(const [x,y] of from)t.cast.make('guest',{p:[x,y,.9]})
 assert(closest(t.of('guest'))>.6,'they already begin side by side')
 t.go(14);assert(closest(t.of('guest'))>.6,'stopped inside each other: '+closest(t.of('guest')))
 for(const a of t.of('guest'))assert(Math.hypot(...a.p.slice(0,2))<3.4,'somebody was left behind')
 // They come to rest, and don't shuffle about.
 const was=t.of('guest').map(a=>[...a.p]);t.go(6)
 t.of('guest').forEach((a,i)=>assert(Math.hypot(a.p[0]-was[i][0],a.p[1]-was[i][1])<.25,'never comes to rest'))
 // And they still come along.
 t.player.p=[30,0,1];t.go(35);for(const a of t.of('guest'))assert(Math.hypot(a.p[0]-30,a.p[1])<3.4,'stays behind')
 assert(closest(t.of('guest'))>.6)
}
// A crowd around one player: more than fit into the first ring.
{
 const t=stage({guest:person({mind:follow})},[{kind:'guest',count:20,at:[8,8]}])
 assert.equal(t.of('guest').length,20);assert(closest(t.of('guest'))>.6,'laid out on one spot')
 t.go(30);assert(closest(t.of('guest'))>.55,'a crowd of twenty: '+closest(t.of('guest')))
 const was=t.of('guest').map(a=>[...a.p]);t.go(5);const drift=t.of('guest').map((a,i)=>Math.hypot(a.p[0]-was[i][0],a.p[1]-was[i][1])).sort((a,b)=>a-b)
 assert(drift[10]<.3,'the crowd never settles '+drift)
}
// Two who meet head on get past each other, and never walk through.
{
 const t=stage({east:person({mind:[{seek:'right',stop:.3}]}),west:person({mind:[{seek:'left',stop:.3}]}),right:{fixed:true,solid:false,r:.1},left:{fixed:true,solid:false,r:.1}},[{kind:'right',at:[8,0]},{kind:'left',at:[-8,0]}])
 t.cast.make('east',{p:[-5,0,.9]});t.cast.make('west',{p:[5,0,.9]});let least=9
 t.go(14,()=>least=Math.min(least,apart(t.of('east')[0],t.of('west')[0])))
 assert(least>.5,'walked through '+least);assert(t.of('east')[0].p[0]>7&&t.of('west')[0].p[0]<-7,'got stuck head on')
}
// Whoever stands stays put, the light one makes room, a wall is respected,
// and what a game lets overlap still may.
{
 const t=stage({stone:person({fixed:true}),guest:person({mind:[{go:'home'}]})})
 const fixed=t.cast.make('stone',{p:[0,5,.9]}),a=t.cast.make('guest',{p:[0,9,.9],home:[0,5,.9]});t.go(8)
 assert.deepEqual(fixed.p.slice(0,2),[0,5]);assert(apart(a,fixed)>.6)
 const u=stage({ox:{beast:3,size:2.4,kg:900,hover:1,r:1.2},hen:{beast:4,size:.4,kg:2,hover:.2,r:.35}})
 const ox=u.cast.make('ox',{p:[0,6,1]}),hen=u.cast.make('hen',{p:[8,6,.2]});hen.p=[.3,6,.2];u.go(4)
 assert(Math.hypot(ox.p[0],ox.p[1]-6)<.05,'a hen pushes an ox');assert(apart(ox,hen)>1.3)
 const w=stage({guest:person({})},[],{wall:x=>x<4.99});const p=w.cast.make('guest',{p:[5,5,.9]}),q=w.cast.make('guest',{p:[7,5,.9]});q.p=[5.1,5,.9];w.go(3)
 assert(p.p[0]>4.98&&q.p[0]>4.98&&apart(p,q)>.6,'pushed into the wall, or stuck at it')
 const g=stage({ghost:person({ghost:true}),pal:person({passes:['pal']})});for(const k of ['ghost','pal'])for(let i=0;i<2;i++)g.cast.make(k,{p:[k==='pal'?9:4,5,.9]});g.go(1)
 assert.equal(closest(g.of('ghost')),0);assert.equal(closest(g.of('pal')),0)
}
// One touch stays one touch while they stand together.
{
 const t=stage({guest:person({mind:[{seek:'stone'}],r:.6}),stone:person({fixed:true,r:.6})})
 t.cast.make('stone',{p:[0,5,.9]});t.cast.make('guest',{p:[0,9,.9]});t.go(12)
 assert.equal(t.touched.filter(([n])=>n==='touch').length,1,'meets the same one again and again')
}
// The same rule in the hands of trail.js, city walkers at a crossing included.
{
 const list=Array.from({length:12},(_,i)=>({who:{},x:.02*i,y:0,z:0,r:.33,kg:75,vx:0,vy:0})),step=(o,x,y)=>true
 for(let i=0;i<240;i++)elbowRoom.part(list,1/30,step)
 let least=9;list.forEach((a,i)=>list.slice(i+1).forEach(b=>least=Math.min(least,Math.hypot(a.x-b.x,a.y-b.y))));assert(least>.6,'still a heap: '+least)
 // On different floors they don't concern each other.
 const two=[{who:{},x:0,y:0,z:0,r:.33,kg:75,vx:0,vy:0},{who:{},x:0,y:0,z:3,r:.33,kg:75,vx:0,vy:0}];assert.equal(elbowRoom.part(two,.03,step),0)
 const many=Array.from({length:120},(_,i)=>({who:{},x:i%12*.7,y:(i/12|0)*.7,z:0,r:.36,kg:75,vx:1,vy:0})),t0=performance.now()
 for(let i=0;i<200;i++)elbowRoom.part(many,1/60,()=>true)
 const ms=(performance.now()-t0)/200;assert(ms<1.5,'120 in one crowd take '+ms+' ms');console.log('PASS elbow room, '+ms.toFixed(3)+' ms for a crowd of 120')
}
