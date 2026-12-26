// The fishing rod: what bites where and when, a fight that skill decides, a
// catch that ends in the pack exactly once, and a rod, line, float and fish
// that the engine draws where the page says.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=name=>readFileSync('public/'+name+'.js','utf8')
const m=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const names=Function(read('wild').split('\n').filter(l=>/^(const species=|const wildlife=|species\.push)/.test(l)).join('\n')+'\nreturn species')()
const lives=Function(read('lives')+'\nreturn lifeProfiles')()
assert.equal(names.length,lives.length)
Function(read('makings'))()
// A flat pond, 3 m deep, that starts 2 m north of the player.
const world={deep:3,warm:20,hour:12,rain:0,fish:[],water:'pond',flow:null}
const earned=[],notes=[],heard=[],fell=new Map()
const hydro={memory:m.memory,angler:m.angler,guestLook:m.guestLook,
 waterDepth:(x,y)=>y>2&&y<60?world.deep:0,terrainLevel:()=>5,footing:()=>5,ceiling:()=>1e4,swimBounds:()=>0,solidAt:()=>0,
 soilAt:()=>world.water==='sea'?.05:.6,streamBank:()=>world.water==='river'?-1:50,region:()=>world.area||0,zooWater:()=>world.zoo,
 trailCount:()=>world.fish.length,
 trailTargets(){const at=m.trailTargets(),u=new Uint32Array(m.memory.buffer,at,100),f=new Float32Array(u.buffer,at,100);world.fish.forEach((o,i)=>{u[5*i]=o.id;u[5*i+1]=o.type;f[5*i+2]=o.x;f[5*i+3]=o.y;f[5*i+4]=4});return at},
 trailSizes(){const at=m.trailSizes(),f=new Float32Array(m.memory.buffer,at,40);world.fish.forEach((o,i)=>f[2*i]=o.scale);return at},
 pursue(id,x,y){const o=world.fish.find(o=>o.id===id),d=Math.hypot(x-o.x,y-o.y);if(d>.7){o.x+=(x-o.x)/d*.05;o.y+=(y-o.y)/d*.05}},
 defeat:(id,t)=>{fell.set(id,t);world.fish=world.fish.filter(o=>o.id!==id)},revive:id=>fell.delete(id)}
const s={time:0,yaw:0,rain:0,walk:true}
const env={s,gravityHere:()=>9.81,species:names,lifeProfiles:lives,makings:globalThis.makings,notify:t=>notes.push(t),sight(){},
 alpine:{hydro:()=>hydro,local:()=>[0,0],height:()=>5,flow:()=>world.flow},daylight:()=>({hour:world.hour}),
 things:{mass:(k,o)=>lives[o.type].sexes.kg*(o.scale/lives[o.type].scale)**3},
 fieldcraft:{earn:k=>earned.push(k)},pad:{using:false},mobileDisplay:false}
env.worldClimate={at:()=>({temperature:12+(world.warm-12)/.62})}
env.signals={report:(n,f)=>heard.push([n,f()])}
env.globalThis=env
const src=read('fishing'),fishing=Function('env','with(env){'+src+'\nreturn globalThis.fishing}')(env)

// Each kind is a real animal that breathes water, and goods with a price.
for(const [name,row] of Object.entries(fishing.bites)){
 const life=lives[names.indexOf(name)],g=makings.goods[name]
 assert.equal(life?.breath,'water',name);assert(g?.worth>0&&g.cook&&g.shelf==='Fish'&&/^<svg/.test(g.art()),name+' is goods')
 assert(Object.values(row.waters).some(n=>n>0)&&row.warm[0]<row.warm[1],name)
 const cm=fishing.length(name,life.sexes.kg);assert(cm>5&&cm<400,name+' '+cm)
}
assert(Object.entries(makings.goods).every(([k,g])=>!g.cook||fishing.bites[k]),'only a catch is cooked')
// Place, hour, warmth, depth and rain all matter.
const at=o=>({water:'river',depth:3,warmth:12,hour:12,rain:0,area:0,...o})
const share=(name,o)=>{const l=fishing.chances(at(o)),n=l.reduce((n,f)=>n+f.weight,0);return (l.find(f=>f.name===name)?.weight||0)/n}
assert(share('Catfish',{hour:0})>2*share('Catfish',{hour:12}),'catfish at night')
assert(share('Rainbow trout',{hour:6})>share('Rainbow trout',{hour:0}),'trout at dawn')
assert(share('Salmon',{warmth:8})>.25&&share('Salmon',{warmth:28})<.05,'salmon in cold rivers')
assert(share('Piranha',{warmth:28})>.3&&share('Piranha',{warmth:8})<.03,'piranhas in warm ones')
assert(share('Catfish',{rain:1})>share('Catfish',{}),'rain brings catfish')
const weigh=o=>fishing.chances(at(o)).reduce((n,f)=>n+f.weight,0)
assert(weigh({rain:1})>1.2*weigh({}),'more bites in rain')
assert(!share('Clownfish',{})&&share('Clownfish',{water:'sea',warmth:25}),'reef fish stay in the sea')
assert.equal(fishing.chances(at({depth:.5})).length,0,'too shallow')
assert(!share('Swordfish',{water:'sea',warmth:24,depth:1.1})&&share('Swordfish',{water:'sea',warmth:24,depth:4}),'a big fish needs depth')
for(const water of ['river','pond','sea','cave'])for(const warmth of [4,14,28])for(const hour of [0,6,12,19])
 assert(weigh({water,warmth,hour})>.02,water+' at '+warmth+' and '+hour+' has something')
for(const roll of [0,.5,.999999])assert(fishing.pick(fishing.chances(at({})),roll))

// The fight. Letting go in time lands every size, and pulling without a
// thought only the small ones. The frame rate makes no difference.
let seed=1;const rand=()=>(seed=seed*16807%2147483647)/2147483647
function play(kg,policy,dt=1/60){
 const f=fishing.fight(kg);f.line=14;let t=0,on=true
 for(;t<150;t+=dt){
  on=policy(f,on)
  const end=fishing.tug(f,on,dt,rand)
  if(end)return {end,t}
  if(f.line<2.7){if(f.vigour<.55||f.power<.55)return {end:'landed',t};f.line=2.7;f.running=true;f.turn=Math.max(f.turn,1);f.vigour-=.12}
 }
 return {end:'time',t}
}
const careful=(f,on)=>f.pull<(on?.88:.6),many=(kg,policy,dt)=>Array.from({length:60},()=>play(kg,policy,dt))
const won=l=>l.filter(r=>r.end==='landed').length/l.length,mean=l=>l.reduce((n,r)=>n+r.t,0)/l.length
let before=0
for(const kg of [.5,2,6,15,180]){
 const good=many(kg,careful),slow=many(kg,careful,1/20),hold=many(kg,()=>true)
 console.log(kg+' kg: careful '+won(good)+' in '+mean(good).toFixed(1)+' s, at 20 fps '+won(slow)+', always reeling '+won(hold))
 assert(won(good)>.93,'skill lands '+kg+' kg');assert(won(slow)>.85);assert(mean(good)<75&&mean(good)>before*.9,'longer for bigger');before=mean(good)
 assert(kg<=2?won(hold)>.9:kg>=15?won(hold)<.05:true,'reeling blindly '+kg)
 assert.equal(won(many(kg,()=>false)),0,'doing nothing lands nothing')
}

// The whole way, with the hands that keyboard, mouse, pad and touch share.
const view=new Float64Array(32);view.set([0,1,-.1],13)
const row=()=>new Float64Array(m.memory.buffer,m.angler(),32)
const tick=(n=1,dt=1/30)=>{for(let i=0;i<n;i++){s.time+=dt;fishing.frame(hydro,view,true)}}
const until=(f,limit=4000)=>{let n=0;while(!f()){tick();assert(++n<limit,'never: '+f+' '+fishing.state)}return n/30}
function cast(hold=14){fishing.press('key');tick(hold);assert.equal(fishing.state,'wind');fishing.release('key');assert.equal(fishing.state,'fly');until(()=>fishing.state!=='fly')}
function bite(){until(()=>/^Now/.test(fishing.hint()));fishing.press('key');tick()}
function reel(){while(fishing.state==='fight'){const level=row()[3]/1.02;if(level>.8)fishing.release('key');else if(level<.55)fishing.press('key');tick()}fishing.release('key')}
tick(3);assert.equal(fishing.state,'ready');assert.equal(row()[10],1,'the float hangs from the tip')
cast();assert.equal(fishing.state,'float');assert(row()[7]>4&&Math.abs(row()[8]-5)<.1,'the float lies on the water')
bite();assert.equal(fishing.state,'fight');assert.equal(row()[16],fishing.fish.type)
let tries=0
while(!earned.length){assert(++tries<12);reel();if(!earned.length){until(()=>fishing.state==='ready');cast();bite()}}
assert.equal(earned.length,1);assert(names.includes(earned[0]));tick(40);assert.equal(fishing.state,'show');assert.equal(earned.length,1,'once in the pack')
assert.equal(heard.length,1);assert.equal(heard[0][0],'catch');assert.equal(heard[0][1].species,earned[0]);assert(heard[0][1].kg>0)
assert(/In your pack/.test(fishing.hint()));fishing.stop();assert.equal(row()[16],-1);assert.equal(earned.length,1)
// A wild fish that swims there is the one that comes, bites and is gone.
world.fish=[{id:77,type:names.indexOf('Koi'),x:2,y:14,scale:.5}]
Math.random=(old=>()=>.02+.96*old())(Math.random)
let got=0
for(let i=0;i<12&&!got;i++){
 cast();until(()=>fishing.fish);const o=fishing.fish
 if(o.real){assert.equal(o.id,77);bite();assert.equal(fell.has(77),true,'it left the water');assert(!world.fish.length)
  const had=earned.length;fishing.stop();assert(!fell.has(77),'let go it swims again');assert.equal(earned.length,had);got=1}
 fishing.stop()
}
assert(got,'the wild one came')
// Wrong places say so, and give nothing.
view.set([0,-1,0],13);cast();assert.equal(fishing.state,'back');assert(/No water/.test(notes.at(-1)));fishing.stop()
view.set([0,1,-.1],13);world.deep=.3;cast();assert(/shallow/i.test(fishing.hint()));fishing.stop();world.deep=3
world.zoo=1;cast();assert(/zoo/.test(fishing.hint()));tick(400);assert.equal(fishing.fish,null);fishing.stop();world.zoo=0
// The reef and the rainforest are warm in winter too.
world.warm=6;for(const [area,name] of [[9,'Clownfish'],[8,'Piranha'],[4,'Salmon']]){world.area=area;world.water='river';assert(fishing.look(0,20,5).list.slice(0,4).some(q=>q.name===name),name+' in '+area)}
world.area=0;world.water='pond';world.warm=20
// Lost focus or a menu drops the wind-up without a cast.
fishing.press('pad');tick(5);fishing.release(undefined,false);assert.equal(fishing.state,'ready')

// What the engine draws.
const floats=(p,n)=>new Float32Array(m.memory.buffer,p,n),c=floats(m.config(),256),pose=floats(m.playerPose(),43)
function draw(set={},third=0){
 c.fill(0);pose.fill(0)
 c.set([0,-3.6,1.72,1.4,0,-1,1.235,1,0,0,0,0,1,0,1,0,0]);c[20]=c[128]=c[170]=c[131]=c[132]=c[134]=c[144]=1
 c.set([1,.46,-.62,.64,.7,.45,.46,-.62,.64],170);c[21]=m.elevation(0,-3.6)
 pose[0]=pose[23]=c[249]=1;pose[4]=third;c[248]=18
 const r=row();r.fill(0,0,24);r[0]=1;r[16]=-1;r[1]=.5;for(const k in set)r[k]=set[k]
 m.prepareFrame(1280,720,1,0)
 const a=m.visualPass(7),b=m.visualPass(8),d=m.visualPass(9);return {line:b-a,hand:d-b,tip:[...row().subarray(24,27)]}
}
const z=m.elevation(0,-3.6)
const bare=draw(),cast_=draw({5:1,6:0,7:7,8:z+1,10:1,9:.3,12:.4,13:0,14:7,15:z+1})
assert(bare.hand>800,'a rod and a hand');assert(cast_.line>bare.line+400,'line, float and ring')
assert(Math.hypot(bare.tip[0],bare.tip[1]+3.6)<3.5&&bare.tip[2]>z+1,'the tip is by the player: '+bare.tip)
assert(draw({1:2.3}).tip[1]<draw({1:.3}).tip[1],'raised, the tip comes back')
assert(draw({},1).hand>400,'also seen from behind')
for(const name in fishing.bites){
 const type=names.indexOf(name),r=draw({5:1,6:0,7:3,8:z+1,16:type,17:lives[type].scale,18:1,19:1.3,20:2})
 assert(r.line>draw({5:1,6:0,7:3,8:z+1}).line+150,name+' is drawn')
}
// The rod is a passing tool: a save keeps whatever was held before it.
assert(read('trail').includes('JSON.stringify(borrowed.includes(state.hand)?{...state,hand:previousHand}:state)')&&/borrowed=\[[\d,]*\b19\b/.test(read('trail')))
assert(read('camp').includes('Object.assign(goods,bag?.goods||{})'),'an older page keeps names it does not know')
assert(!/localStorage|worldVault/.test(src),'fishing keeps nothing of its own')
console.log('Fishing · bites, fights, the catch, wild fish and drawing passed')
