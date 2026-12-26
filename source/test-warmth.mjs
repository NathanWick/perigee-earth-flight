// Warmth: what gives it, what gets it, when it turns a thing into another, and
// that it costs nothing where nothing changes.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const file=n=>read('public/'+n+'.js','utf8'),near=(a,b,e,why)=>assert(Math.abs(a-b)<=e,(why||'')+': '+a+' is not '+b)
Object.assign(globalThis,{s:{body:0},gravityHere:()=>9.81,mix:(a,b,t)=>a+(b-a)*t})
;(0,eval)(['makings','elbow-room','frames','warmth','effects','weighing','game-check','cast-mind','bodies','afloat'].map(file).join('\n')+';globalThis.physicalBodies=physicalBodies')
const createCast=(0,eval)(file('game-cast')+';createCast')
// The same heat moves in one large step as in many small ones.
{
 const {ease,lag,rise,reach,wait}=warmth,slow=lag(20,.4);let t=0;for(let i=0;i<4000;i++)t=ease(t,100,.01,slow)
 near(t,ease(0,100,40,slow),1e-9,'forty seconds at once or in four thousand parts')
 near(rise(40,4)/rise(40,8),4,1e-9,'half as far is four times as warm');near(rise(40,reach(40)),.5,1e-9)
 assert.equal(wait(20,20,slow,false),4);assert.equal(wait(20,20,slow,true),32);assert(wait(0,500,1,false)===.25);assert(lag(20,.4,true)<lag(20,.4)/20,'water takes heat faster')
}
const play=(kinds,start,o={})=>{
 const player={p:[500,500,1],v:[0,0,0],yaw:0},heard=[];let asked=0
 const world={floor:()=>0,gravity:()=>9.81,player:()=>player,air:p=>{asked++;return {degrees:-5,wet:false,...o.air?.(p)}},fires:o.fires,walk:(from,x,y)=>0}
 const cast=createCast({kinds,...o.scene},world,(n,f)=>heard.push([n,f]),1,{setup:{start}});cast.begin({signals:o.signals||['turned','cold','hot','mild']})
 return {cast,player,heard,go:t=>{for(let i=0;i<t*60;i++)cast.step()},of:k=>cast.actors.filter(a=>a.kind===k),get asked(){return asked},told:n=>heard.filter(h=>h[0]===n).length}
}
const fire={name:'Fire',look:'camp',r:.5,fixed:true,heat:{power:40}},ice={name:'Ice',look:'crate',r:.4,kg:30,fixed:true,degrees:-10,turns:[{above:0,into:'puddle',takes:334}]},puddle={name:'Puddle',look:'crate',r:.4,kg:30,fixed:true,turns:[{below:0,into:'ice',takes:334}]}
// Ice beside a fire melts, takes its time at the melting point, and the block
// far from it stays ice.
{
 const g=play({fire,ice,puddle},[{kind:'fire',at:[0,0]},{kind:'ice',at:[1.2,0]},{kind:'ice',at:[60,0]}]);g.go(5)
 const [near_,far]=g.of('ice');assert(near_.degrees>-10,'it warms');g.go(20);assert.equal(near_.kind,'ice');near(near_.degrees,0,.01,'and stands at its melting point')
 g.go(240);assert.equal(near_.kind,'puddle','then it melts');assert.equal(far.kind,'ice');near(far.degrees,-5,.6,'the other is as cold as the air');assert.equal(g.told('turned'),1)
 g.of('fire')[0].gone=true;g.go(2000);assert.equal(near_.kind,'ice','without the fire it freezes again')
}
// Each way by itself: a fire that gives nothing, ice that gets nothing.
{
 const g=play({fire,ice,puddle,still:{...ice,effects:{heat:{gets:0}}},show:{...fire,effects:{heat:{gives:0}}}},[{kind:'fire',at:[0,0]},{kind:'still',at:[1.2,0]},{kind:'show',at:[60,0]},{kind:'ice',at:[61.2,0]}]);g.go(300)
 near(g.of('still')[0].degrees,-10,1e-6,'what gets none keeps its own');assert.equal(g.of('ice').length,1,'a fire that gives none warms nobody')
}
// A hot stone warms what lies beside it and cools as it does.
{
 const g=play({stone:{name:'Stone',look:'rock',r:.5,kg:400,fixed:true,degrees:900},cup:{name:'Cup',look:'crate',r:.1,kg:.5,fixed:true,mild:[0,30]}},[{kind:'stone',at:[0,0]},{kind:'cup',at:[1,0]}])
 g.go(8);const cup=g.of('cup')[0],stone=g.of('stone')[0],warm=cup.degrees,hot=stone.degrees;assert(warm>20&&hot<900,'the cup is warm: '+[warm,hot]);g.go(900);assert(stone.degrees<hot/3&&cup.degrees<warm/2,'both cool down: '+[stone.degrees,cup.degrees])
}
// Whoever is cold goes to the fire, by the same weighing as for every wish,
// and is told to be warm there. The player is told too.
{
 const man={name:'Man',look:'crate',person:0,r:.5,hover:.9,kg:70,speed:4,wants:{warm:{base:.02,rise:1,for:{cold:1},go:{seek:'fire',stop:1.5}}}}
 const g=play({fire,man},[{kind:'fire',at:[25,0]},{kind:'man',at:[0,0]}]);g.go(1);const a=g.of('man')[0];assert(warmth.cold(a.degrees)>.3)
 g.go(40);assert(Math.hypot(a.p[0]-g.of('fire')[0].p[0],a.p[1]-g.of('fire')[0].p[1])<6,'at the fire: '+a.p);g.go(120);assert(g.told('mild')>=1&&g.told('cold')>=2,'both are cold, one gets warm: '+g.heard.map(h=>h[0]))
}
// Real fires, water and a spell.
{
 const g=play({cup:{name:'Cup',look:'crate',r:.1,kg:.5,fixed:true,mild:[0,30]}},[{kind:'cup',at:[0,0]}],{fires:()=>[[500,501,0,200]]});g.go(20);assert(g.of('cup')[0].degrees>50,'a burning tree warms it')
 const w=play({cup:{name:'Cup',look:'crate',r:.3,kg:20,fixed:true,degrees:90}},[{kind:'cup',at:[0,0]}],{air:()=>({degrees:5,wet:true})});w.go(5);assert(w.of('cup')[0].degrees<20,'water cools it fast')
 w.cast.act([{warm:'cup',by:100}],{});assert(w.of('cup')[0].degrees>100)
}
// It costs nothing where nobody asks for it, and next to nothing at rest.
{
 const g=play({fire,crate:{name:'Crate',look:'crate',r:.4,fixed:true}},[{kind:'fire',at:[0,0]},{kind:'crate',at:[2,0],count:40}],{signals:[]});g.go(30);assert.equal(g.asked,0,'nobody is looked at')
 const h=play({cup:{name:'Cup',look:'crate',r:.1,kg:.5,fixed:true,mild:[-30,30]}},[{kind:'cup',at:[2,0],count:40}],{signals:[]});h.go(4);const was=h.asked;h.go(40);assert(h.asked-was<=40*11,'at rest once in four seconds: '+(h.asked-was)/40)
 h.player.p=[2000,2000,1];h.go(5);const then=h.asked;h.go(64);assert(h.asked-then<=40*3,'far away once in half a minute: '+(h.asked-then)/40)
 const base={id:'x',name:'X',note:'n',intro:'i',solo:true,minutes:5,modes:[{id:'one',name:'One',note:'Alone'}],vars:{score:0},show:[['Score','{score}']],results:[{title:'Score',text:'{score}'}],scene:{kinds:{fire,ice,puddle}},physics:{degrees:-12},rules:[{on:'turned',do:[{warm:'fire',by:5}]}]}
 const wrong=(k,v)=>gameCheck.check({...base,scene:{...base.scene,kinds:{...base.scene.kinds,ice:{...ice,[k]:v}}}},['Lion'])
 assert.deepEqual(gameCheck.check(base,['Lion']),[]);assert(wrong('turns',[{into:'steam'}]).length);assert(wrong('heat',{power:'much'}).length);assert(wrong('degrees',9e9).length)
}
console.log('Warmth: fires, ice, hot stones, wishes, and nothing at rest')
