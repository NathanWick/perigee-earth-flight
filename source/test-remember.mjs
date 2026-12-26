// What single characters have learnt and become, from one play to the next.
import assert from 'node:assert/strict'
import {webcrypto} from 'node:crypto'
import {readFileSync as read} from 'node:fs'
globalThis.s={time:0}
for(const n of ['makings','elbow-room','frames','warmth','effects','weighing','game-check','cast-body','cast-skills','cast-check','cast-mind'])await import('../public/'+n+'.js').catch(()=>(0,eval)(read(new URL('../public/'+n+'.js',import.meta.url),'utf8')))
for(const [n,name] of [['bodies','physicalBodies'],['game-cast','createCast'],['remember','remember']])globalThis[name]=Function(read(new URL('../public/'+n+'.js',import.meta.url),'utf8')+';return '+name)()
const {remember,castCheck,createCast}=globalThis
const cast={name:'Village',things:[
 {id:'medicine',name:'Medicine',kind:'package',nature:{curious:[.9,.9]},effects:{damage:{gets:.5}},habits:[{every:2,if:{near:'patient',within:4},do:[{mend:5}]}]},
 {id:'zap',name:'Zap',kind:'ability',about:'x',every:2,if:{near:'prey',within:4},do:[{harm:5}]},
 {id:'villager',name:'Villager',is:'thing',kind:'creature',lasts:true,abilities:{bite:true},nature:{bold:[0,1],curious:[0,1]},hp:20,model:{parts:[{shape:'ball',size:1,color:'#aaaaaa'}]}}]}
assert.deepEqual(castCheck.check(cast),[])
const book=castCheck.complete(cast),t=book.things.get('villager')
const kinds={villager:{name:'Villager',look:'villager',r:.4,kg:70,hp:20,speed:1,turn:4,hover:.5,nature:t.nature,skills:t.skills,lasts:t.lasts,tags:[]},elder:{name:'Elder',look:'villager',r:.4,kg:70,hp:30,hover:.5,nature:t.nature},rock:{name:'Rock',look:'rock',r:.4,kg:90,hover:.4,lasts:true}}
const play=(known,seed)=>{const c=createCast({kinds,learn:book.learn,known},{floor:()=>0,gravity:()=>9.81,player:()=>({p:[900,0,0],v:[0,0,0],yaw:0})},()=>{},seed,{setup:{start:[]}})
 return {c,who:[0,1,2].map(i=>c.make('villager',{p:[5*i,10,.5]})),rock:c.make('rock',{p:[40,10,.4]})}}

// The first time: one learns, one becomes an elder, one dies, and a rock is taught.
const one=play({},1),[anna,ben,cleo]=one.who
const turn=(c,a,to)=>c.act([{change:'who',to}],{actors:{who:a}})
turn(one.c,anna,{learn:'medicine'});turn(one.c,anna,{learn:'zap'});turn(one.c,anna,{forget:'bite',team:'healers'})
turn(one.c,ben,{kind:'elder',effects:{damage:{gives:2}}});cleo.gone=true;turn(one.c,one.rock,{learn:'medicine'})
const after=one.c.lives()
assert.deepEqual(Object.keys(after),['villager.1','villager.2','villager.3','rock.1']);assert.equal(after['villager.3'],null)
assert.deepEqual([after['villager.1'].learn,after['villager.1'].lost,after['villager.1'].team],[['medicine','zap'],['bite'],'healers'])
assert.equal(after['villager.2'].kind,'elder')
const text=remember.join(undefined,'village',after),kept=JSON.parse(text).village
assert(remember.valid(JSON.parse(text)));assert(!('villager.3' in kept));assert(text.length<700,'it is short: '+text.length)

// The next time, with other dice: the same people.
const two=play(kept,99),[anna2,ben2,cleo2]=two.who
assert.deepEqual(anna2.packages,['medicine']);assert(anna2.skills.some(k=>k.id==='zap')&&!anna2.skills.some(k=>k.id==='bite'));assert.equal(anna2.team,'healers');assert.equal(anna2.effects.damage.gets,.5)
for(const [a,b] of [[anna,anna2],[ben,ben2]])for(const k in a.nature)assert(Math.abs(a.nature[k]-b.nature[k])<.001,k)
assert.equal(ben2.kind,'elder');assert.equal(ben2.effects.damage.gives,2);assert(two.rock.skills.length>0,'the rock still knows it')
assert(Math.abs(cleo2.nature.bold-cleo.nature.bold)>.001,'somebody new took the place of the dead one')
assert.deepEqual(JSON.parse(JSON.stringify(two.c.lives()['villager.1'])),kept['villager.1'],'nothing drifts')
// Within one play the next one is somebody new as well.
anna2.gone=true;assert.deepEqual(two.c.make('villager',{p:[60,0,.5]}).packages,undefined)
// What is gone from the cast or the game by then is passed over.
const odd=play({'villager.1':{learn:['flying'],lost:['swim'],kind:'ghost',nature:{evil:1}}},3).who[0];assert.equal(odd.kind,'villager');assert(!('evil' in odd.nature))
// A kind that doesn't ask for it has nobody who stays.
assert(!Object.keys(after).some(k=>k.startsWith('elder')))

// ---- The entry ----------------------------------------------------------------
for(const bad of [[],{a:[]},{'a b':{}},{a:{villager:{}}},{a:{'villager.1':{code:'x'}}},{a:{'villager.1':{learn:'x'}}},{a:{'villager.1':{learn:['x()']}}},{a:{'villager.1':{nature:{bold:2}}}},{a:{'villager.1':{effects:{damage:{gives:1e9}}}}}])assert(!remember.valid(bad),JSON.stringify(bad))
const other=JSON.stringify({other:{'guard.1':{team:'red'}}})
assert.deepEqual(JSON.parse(remember.join(other,'village',after)).other,{'guard.1':{team:'red'}},'other games stay as they are')
const full=JSON.stringify(Object.fromEntries(Array.from({length:remember.limits.games},(_,i)=>['g'+i,{'a.1':{team:'x'}}])))
assert.equal(remember.join(full,'village',after),full,'a full entry loses nobody')
assert(!('villager.1' in (JSON.parse(remember.join(text,'village',{'villager.1':null})).village)))

// ---- In a save -----------------------------------------------------------------
const {openWorldVault}=Function(read(new URL('../public/world-vault.js',import.meta.url),'utf8')+';return {openWorldVault}')()
const storage=()=>{const all=new Map();return {getItem:k=>all.get(k)??null,setItem:(k,v)=>void all.set(k,String(v)),removeItem:k=>void all.delete(k),key:i=>[...all.keys()][i],get length(){return all.size}}}
const page={crypto:webcrypto,localStorage:storage(),sessionStorage:storage()}
const v=openWorldVault(page);await v.open();v.setItem('perigee.scenes','{}')
const before=v.portable(await v.commit({}));assert(!before.includes('perigee.known'),'an old world has no such entry')
// Keeping adds this one entry and touches nothing else. A game without anybody
// who stays leaves a save as it was.
globalThis.worldVault=v;const was={...v.snapshot()}
remember.keep('village',{});assert.deepEqual({...v.snapshot()},was)
remember.keep('village',after);assert.deepEqual({...v.snapshot()},{...was,[remember.key]:text})
const file=v.portable(await v.commit({}))
assert.equal(v.unpack(file).entries[remember.key],text);assert.equal(v.unpack(file).entries['perigee.scenes'],'{}')
v.setItem(remember.key,'{"a":{"b.1":{"run":"alert(1)"}}}');assert.throws(()=>v.unpack(v.portable({...v.current,entries:v.snapshot()})))
v.setItem(remember.key,text);assert.deepEqual(remember.of('village'),kept);assert.deepEqual(remember.of('nobody'),{})
remember.keep('village',{'villager.1':null});assert.equal(v.getItem(remember.key),remember.join(text,'village',{'villager.1':null}))
console.log('Remembering passed')
