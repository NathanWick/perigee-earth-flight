// One way to decide, open to whatever a record or a game makes up
// (public/weighing.js, docs/casts.md).
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const file=n=>read('public/'+n+'.js','utf8')
for(const n of ['makings','elbow-room','frames','warmth','effects','weighing','game-check','cast-body','cast-skills','cast-check','cast-mind'])Function(file(n))()
const {weighing,castCheck,gameCheck}=globalThis,createCast=Function(file('game-cast')+'\nreturn createCast')()

// ---- The rule.
const say=o=>k=>o[k],drink={base:.1,rise:2,for:{thirst:1},against:{danger:.9}}
assert.equal(weighing.joined({a:1,b:1},say({a:0,b:0})),0);assert.equal(weighing.joined({a:1,b:.2},say({a:1,b:0})),1,'the strongest is never watered down')
assert(weighing.joined({a:1,b:1},say({a:.6,b:.6}))>.6);assert.equal(weighing.joined({new:1},say({})),0,'what nobody feels counts for nothing')
{
 const fear=d=>weighing.weigh(.3,1,d),thirst=(t,danger)=>weighing.want(drink,say({thirst:t,danger}))
 assert(thirst(.5,.8)<fear(.8),'half thirsty, it runs');assert(thirst(.8,.9)<fear(.9));assert(thirst(.99,.9)>fear(.9),'nearly dying of thirst, it drinks')
 let last=-1;for(let t=0;t<=1.0001;t+=.01){const n=thirst(t,.7);assert(n>=last&&n<=1);last=n}
 assert(thirst(1,1)>.999);assert(thirst(.99,0)-thirst(.89,0)>4*(thirst(.2,0)-thirst(.1,0)),'it climbs steeply near the limit')
}

// ---- Records.
const lore={group:'x',about:'x'},model={parts:[{shape:'box',size:1,color:'#808080'}]}
const cast={name:'Snow',things:[
 {id:'lamplighter',name:'Lamplighter',is:'person',model,feels:{cold:{hours:.5,start:0},hope:0},
  wants:{warm:{base:.05,rise:3,for:{cold:1},against:{danger:.8},go:{seek:'fire',stop:2,pace:1},meets:['cold']},follow:{base:0,rise:1,for:{hope:1},go:{seek:'lamp'}}}},
 {id:'frost',name:'Frost fear',kind:'package',feels:{cold:.2},wants:{warm:{for:{cold:1},go:{seek:'fire'}}}}]}
assert.deepEqual(castCheck.check(cast),[])
const wrong=(o,says)=>{const c=structuredClone(cast);Object.assign(c.things[0],o);const out=castCheck.check(c);assert(out.some(p=>says.test(p)),says+' in '+JSON.stringify(out))}
wrong({feels:{cold:2}},/from 0 to 1/);wrong({feels:{'<b>':1}},/simple name/);wrong({feels:{cold:{hours:0}}},/hours/);wrong({wants:{a:{go:{seek:'fire'}}}},/for: is missing/)
wrong({wants:{a:{for:{x:1}}}},/needs one of seek/);wrong({wants:{a:{for:{x:1},go:{seek:'fire',run:'alert(1)'}}}},/unknown field run/);wrong({wants:{a:{for:{x:9},go:{stay:true}}}},/from 0 to 1/)
wrong({wants:{a:{for:{x:1},go:{seek:'a',flee:'b'}}}},/needs one/);wrong({wants:[1]},/object/)

// ---- In a game: a need of the game's own making against fear, step by step.
const book=castCheck.complete(cast),t=book.things.get('lamplighter')
const kinds={lamplighter:{name:'L',hp:100,speed:4,turn:20,nature:{bold:[.5,.5],patient:[.5,.5]},drives:{safety:{base:.3,rise:1}},feels:t.feels,wants:t.wants,group:'person',r:.4,hover:.5,kg:70,mind:[{go:'about'}]},
 fire:{name:'F',fixed:true,r:.4,solid:false},lamp:{name:'P',fixed:true,r:.2,solid:false},wolf:{name:'W',group:'wolf',hunts:['person'],r:.5,hover:.5,kg:40,fixed:true,solid:false}}
const stage=(seed=5)=>{const c=createCast({kinds,learn:book.learn},{floor:()=>0,gravity:()=>9.81,player:()=>({p:[900,900,1],v:[0,0,0],yaw:0})},()=>{},seed,{setup:{start:[]}});return {c,go:s=>{for(let i=0;i<s*60;i++)c.step()},feel:(a,what,by)=>c.act([{feel:'who',what,by}],{actors:{who:a}})}}
{
 // A wolf stands before the fire.
 const reach=cold=>{const {c,go,feel}=stage();c.make('fire',{p:[12,0,0]});c.make('wolf',{p:[12,2,.5]});const a=c.make('lamplighter',{p:[0,0,.5]});feel(a,'cold',cold);go(1);return {why:a.wits.why,x:a.v[0]}}
 assert.equal(reach(.3).why,'safety');assert(reach(.3).x<=0);assert.equal(reach(.99).why,'warm');assert(reach(.99).x>0,'freezing, it goes to the fire though a wolf stands there')
}
{
 // Cold grows by itself, is met at the fire, and grows again.
 const {c,go}=stage();c.make('fire',{p:[8,0,0]});const a=c.make('lamplighter',{p:[0,0,.5]});assert.equal(a.feels.cold,0);go(28);let low=1,high=a.feels.cold
 for(let i=0;i<60;i++){go(1);low=Math.min(low,a.feels.cold);high=Math.max(high,a.feels.cold)}
 assert(high>.3&&low<high-.2,'cold from '+low+' to '+high)
}
{
 // An input the game invents in the middle of play, for one of two.
 const {c,go,feel}=stage();c.make('lamp',{p:[0,30,0]});const a=c.make('lamplighter',{p:[0,0,.5]}),b=c.make('lamplighter',{p:[5,0,.5]});feel(a,'hope',.9);go(3)
 assert.equal(a.wits.why,'follow');assert(a.p[1]>5);assert.notEqual(b.wits.why,'follow');assert.equal(b.feels.hope,0);feel(a,'hope',-1);assert.equal(a.feels.hope,0)
}
{
 // A lamp that learns to feel the cold wants warmth. Its record doesn't change.
 const {c}=stage(),lamp=c.make('lamp',{p:[0,0,0]});c.act([{change:'who',to:{learn:'frost'}}],{actors:{who:lamp}});assert.equal(lamp.feels.cold,.2);assert(lamp.wants.warm);assert.equal(kinds.lamp.wants,undefined)
 c.act([{change:'who',to:{forget:'frost'}}],{actors:{who:lamp}});assert.equal(lamp.wants.warm,undefined);assert.equal(lamp.feels.cold,undefined)
}
console.log('One weighing: open inputs, an extreme is never watered down, and nobody shares a mind')
