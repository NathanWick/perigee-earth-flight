// Things of a game that stand on the screen: what the check refuses, how they
// come and go like any actor, and what a hand, a key or a controller does.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {species as names} from '../worker/species.js'
import '../public/cast-body.js'
import '../public/cast-skills.js'
import '../public/cast-check.js'
const root=new URL('../public/',import.meta.url),file=n=>read(new URL(n+'.js',root),'utf8'),species=names(file('wild'))
for(const n of ['makings','elbow-room','frames','warmth','game-list','weighing','cast-mind'])(0,eval)(file(n).replace(/^const gameList/m,'globalThis.gameList'))
const {gameCheck,gameList,castCheck}=globalThis,copy=o=>JSON.parse(JSON.stringify(o))
const cannon=gameList.find(g=>g.id==='cannon')
const game={id:'t',name:'Test',note:'',intro:'',solo:true,minutes:5,vars:{score:0,power:20,lives:2},modes:[{id:'a',name:'A',note:''}],show:[['S','{score}']],results:[{title:'Over',text:''}],
 scene:{pictures:{dot:{size:[2,2],parts:[{shape:'ball',size:2,color:'#ffffff'}]}},
  kinds:{tank:{name:'Tank',look:'crate',r:1,speed:10,ghost:true,hover:1,hp:4,mind:[{steer:'stick'}]},raft:{name:'Raft',look:'crate',r:1,speed:30,ghost:true,hover:1,mind:[{steer:'bar',to:'place'}]},shell:{name:'Shell',look:'bolt',life:5},
   stick:{name:'Stick',screen:{form:'stick',knob:'dot'}},bar:{name:'Bar',screen:{form:'slider',input:'none',sets:'power',range:[10,30],stays:true}},
   gun:{name:'Gun',screen:{form:'button',picture:'dot',again:.2}},health:{name:'Health',screen:{form:'meter',of:'tank'}},hearts:{name:'Hearts',screen:{form:'picture',picture:'dot',count:'$lives',if:{lives:{min:1}}}},
   sign:{name:'Sign',life:2,screen:{form:'board',title:'Now {score}'}}},
  rules:[{on:'act',when:{value:'gun'},add:{score:1},do:[{spawn:'shell',any:'tank',aim:'ahead',speed:9}]},{on:'moved',when:{what:'bar',value:{above:.9}},do:[{spawn:'sign'},{harm:'what',by:1}]}]},
 narrator:{field:{width:42,ahead:60,behind:0},controls:{},setup:{start:[{kind:'tank',at:[0,5]},{kind:'raft',at:[0,9]},...['stick','bar','gun','health','hearts'].map(kind=>({kind}))]}}}
const problems=g=>gameCheck.check(g,species)
assert.deepEqual(problems(game),[]);assert.deepEqual(problems(cannon),[])
// ---- What is refused, by name.
for(const [change,why] of [
 [g=>{g.scene.kinds.gun.screen.form='lever'},/screen\.form: must be one of/],
 [g=>{g.scene.kinds.gun.screen.at=[1,2]},/unknown field at/],
 [g=>{g.scene.kinds.gun.screen.picture='nope'},/no picture of this game/],
 [g=>{g.scene.kinds.gun.screen.picture={size:[4,4],parts:[{shape:'pixels',rows:['ab'],colors:{a:'#ffffff'}}]}},/"b" is not in colors/],
 [g=>{g.scene.kinds.gun.kg=4},/unknown field kg/],
 [g=>{g.scene.kinds.gun.screen.knob='dot'},/knob is only for stick and slider/],
 [g=>{g.scene.kinds.bar.screen.sets='fuel'},/"fuel" is not in vars/],
 [g=>{g.scene.kinds.health.screen.of='gun'},/nothing in the world of this game is called "gun"/],
 [g=>{g.scene.kinds.health.screen={form:'meter',value:'$lives'}},/needs value and most, or of/],
 [g=>{g.scene.kinds.sign.screen.title='{gold}'},/\{gold\} is not a number/],
 [g=>{g.scene.kinds.tank.mind=[{steer:'raft'}]},/not a stick or a slider/],
 [g=>{g.narrator.setup.start.push({kind:'gun',at:[0,3]})},/at is a matter of the world/],
 [g=>{g.narrator.keep=[{kind:'gun',ring:[3,4],count:1}]},/world/],
 [g=>{g.narrator.setup.start.pop()},/hearts: is never brought/],
 [g=>{g.narrator.controls={roam:true}},/a button on the screen needs controls without roam/],
 [g=>{g.scene.kinds.gun.grows={into:'shell',after:2}},/in the world or on the screen/]]){
 const g=copy(game);change(g);assert(problems(g).some(p=>why.test(p)),why+' in '+problems(g).join('\n'))
}
assert(gameCheck.director({id:'d',name:'D',scene:{kinds:{gun:game.scene.kinds.gun}},narrator:{setup:{a:[{kind:'gun',near:'x'}]},watch:[{name:'x',at:[0,0]}]},rules:[{on:'wet',when:{value:'x'},do:[{setup:'a'}]}]},species).some(p=>/only a game has the screen/.test(p)))
// ---- A look that many games share is a record in a cast.
const cast={name:'Dials',things:[{id:'dial',name:'Dial',kind:'display',type:'meter',screen:{form:'meter',way:'round',size:18,color:'#d98a4e'}},{id:'small',name:'Small dial',kind:'display',is:'dial',screen:{size:9}}]}
assert.deepEqual(castCheck.check(cast),[]);assert.deepEqual(castCheck.complete(cast).things.get('small').screen,{form:'meter',way:'round',size:9,color:'#d98a4e'})
{const bad=copy(cast);bad.things[0].screen.form='x';assert(castCheck.check(bad).length);bad.things[0].screen={};assert(castCheck.check(bad).some(p=>/form is missing/.test(p)));bad.things[1].is='animal';assert(castCheck.check(bad).some(p=>/builds on another/.test(p)))}
{const g=copy(game);g.cast='dials';g.scene.kinds.health={name:'Health',look:'dial',screen:{of:'tank'}};assert.deepEqual(gameCheck.check(g,species,new Set(['dial'])),[]);assert(gameCheck.check(g,species,new Set(['other'])).length)}
// ---- Played through the referee, without a page.
class Node{constructor(){this.children=[];this.dataset={};this.style={setProperty(){},removeProperty(){}};this.hidden=true}append(...a){this.children.push(...a)}replaceChildren(...a){this.children=a}querySelector(){return new Node()}toggleAttribute(){}hasAttribute(){return false}setAttribute(){}getBoundingClientRect(){return null}}
const nodes={},$=id=>nodes[id]??=new Node(),seen={list:[]},listeners={}
let clock=0
const at=[0,0],s={walk:true,body:0,yaw:0,tilt:0,lat:0,lon:0,east:0,north:0,time:0,walkDistance:4}
const ground={footing:()=>0,elevation:()=>0,waterDepth:()=>0,solidHit:()=>0,memory:{buffer:new ArrayBuffer(64)}},document_={hidden:false,pointerLockElement:{},exitPointerLock(){this.pointerLockElement=null},createElement:()=>new Node(),getElementById:$,body:{classList:{contains:()=>false}}}
const G={gameCheck,makings:globalThis.makings,addEventListener:(n,f)=>listeners[n]=f,gameDisplay:{show(l,h){seen.list=l;seen.hands=h},move(id,p){seen.moved=[id,p]},flash(){},clear(){seen.list=[]}}}
const env={s,species,ac:null,audio:false,room:null,started:true,paused:false,panel:'',$,notify(){},R:1,alpine:{local:()=>[...at],height:()=>0,hydro:()=>ground},trail:{selected:1,select(i){this.selected=i}},things:{sweep:()=>null},
 chartMove:(q,x,y)=>{at[0]+=x;at[1]+=y},setGeo(){},physicalBodies:{pull:1,gravity:()=>9.81,bed:()=>0},skyRules:{calm:false,set(){}},performance:{now:()=>clock},setInterval:()=>1,clearInterval(){},getComputedStyle:()=>({visibility:'visible'}),document:document_}
G.physicalBodies=env.physicalBodies
const code=['signals','game-list','game-cast','way-arrow','games'].map(file).join('\n').replaceAll('globalThis.','G.').replace(/^const /gm,'var ')
const games=Function('W','with(W){'+code+'\nreturn G.games}')(new Proxy({...env,G},{has:(t,k)=>k in t||k==='signals',get:(t,k)=>k==='signals'?G.signals:k in env?env[k]:t[k]}))
let input={side:0,forward:0},out
const run=t=>{for(let i=0;i<t*5;i++){clock+=200;for(let k=0;k<12;k++){out=games.rein(s,input);games.frame(1/60)}games.step()}}
const of=k=>games.cast.actors.find(a=>a.kind===k),place=k=>games.cast.frame.of(of(k).p),shown=k=>seen.list.find(o=>o.name===k)
assert.deepEqual(games.bring([game]),['t']);assert(games.start('t'));run(.4)
assert.deepEqual(seen.list.map(o=>o.name),['Stick','Bar','Gun','Health','Hearts']);assert.equal(shown('Hearts').count,2);assert.equal(shown('Gun').key,'Y')
assert(games.pointer&&!document_.pointerLockElement,'the mouse is free to take hold of things')
assert.equal(of('bar').set[0],0,'a slider that stays begins where its number is')
// The stick by keys, and the same by hand. The player stands still.
input={side:1,forward:0};run(1);assert(Math.abs(place('tank')[0]-10)<.6,place('tank'));assert.deepEqual(of('stick').set,[1,0]);assert.equal(out.side,0)
input={side:0,forward:0};run(.4);const [x0]=place('tank');run(.4);assert.equal(place('tank')[0],x0,'let go, it stands')
seen.hands.drag(of('stick').id,[0,.5]);run(1);assert(Math.abs(place('tank')[1]-10)<.6,place('tank'));seen.hands.drag(of('stick').id,[-1,0]);run(6);assert(Math.abs(place('tank')[0]+20)<.2,'it stays inside the field '+place('tank'));seen.hands.drag(of('stick').id,null);run(.2);assert.deepEqual(of('stick').set,[0,0])
// Walking about never shifts what stands on the screen, and it has no place.
at[0]+=30;run(.2);assert.equal(seen.list.length,5);at[0]-=30;assert.equal(games.aimed([0,0,1],[0,1,0],99)?.actor.def.screen,undefined);assert(!games.outlines(0,0,99).some(o=>o.name==='Gun'))
// A slider that stays sets a number and is a map of the field.
seen.hands.drag(of('bar').id,[.5,0]);run(1.5);seen.hands.drag(of('bar').id,null);run(.4);assert.equal(games.active.vars.power,25);assert(Math.abs(place('raft')[0]-10)<.3,place('raft'));assert(!of('sign'))
seen.hands.drag(of('bar').id,[1,0]);run(.4);assert.equal(shown('Sign').title,'Now 0');run(3);assert(!of('sign'),'it leaves by itself')
// Pressed by finger, key and controller, and again while it is held.
seen.hands.press(of('gun').id,true);run(1);seen.hands.press(of('gun').id,false);const n=games.active.vars.score;assert(n>=4&&n<=6,n);run(1);assert.equal(games.active.vars.score,n)
assert(of('shell').v[1]===9);assert(games.key('KeyY',false));run(1);assert(games.key('KeyY',true));listeners.keyup({code:'KeyY'});const m=games.active.vars.score;assert(m>=n+4,m);run(1);assert.equal(games.active.vars.score,m)
const pressed=Array(16).fill(false),held=[...pressed];pressed[0]=held[0]=true;games.pad(pressed,held);assert.equal(pressed[0],false);run(.6);games.pad(Array(16).fill(false),Array(16).fill(false));const k=games.active.vars.score;assert(k>=m+3,k);run(.6);assert.equal(games.active.vars.score,k)
// Rules reach them like anything else.
games.cast.act([{all:'tank',to:{hp:1}},{all:'gun',to:{kind:'sign'}}],{});run(.2);assert.equal(shown('Health').number,'25%');assert(!shown('Gun')&&shown('Sign'))
games.stop();assert.deepEqual(seen.list,[]);assert.equal(games.pointer,false)
// A game whose own words name the key E was made before E stepped sideways. It
// keeps that button. Any other leaves E to the feet.
{games.stop();const old=copy(game);old.id='old';old.intro='Press E to fire';assert.deepEqual(games.bring([old]),['old']);assert(games.start('old'));run(.4)
 assert.equal(shown('Gun').key,'E');assert(games.key('KeyE',false)&&!games.key('KeyY',false));listeners.keyup({code:'KeyE'});games.stop()
 games.bring([game]);assert(games.start('t'));run(.4);assert(!games.key('KeyE',false)&&!games.mutes('KeyE')&&!games.mutes('KeyQ')&&games.mutes('Backquote'));games.stop()}
console.log('Things of the screen: the check, casts, sticks, sliders, buttons, steering and clean exit passed')
