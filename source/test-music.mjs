// What a moment feels like, and what the music makes of it. The real reader
// and the real player run against a described world and a silent device.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const js=name=>read(new URL('../public/'+name+'.js',import.meta.url),'utf8')
const heard=[]
const told=[]
globalThis.signals={on:(name,hear)=>heard.push([name,hear]),report:(name,f)=>told.push([name,f])}
Function(js('moment'))()
const calm={height:.8,hour:12,threat:0,strikes:[],fire:0,rain:0,charge:0},weigh=(w,...a)=>moment.weigh({...calm,...w},a)

// The time of day comes from the Sun, in the morning and in the evening.
assert.equal(weigh({}).light,'day');assert.equal(weigh({height:.02,hour:6}).light,'dawn')
assert.equal(weigh({height:.02,hour:18}).light,'dusk');assert.equal(weigh({height:-.5,hour:1}).light,'night')
// Always day keeps the mornings and evenings of the clock, but no night.
assert.equal(weigh({height:-.5,hour:1,bright:true}).light,'day');assert.equal(weigh({height:.02,hour:6,bright:true}).light,'dawn')
assert.deepEqual(weigh({}),{danger:0,pull:0,hush:0,after:0,light:'day',place:'open'})

// Where you are has its own part. Rock and water come before weather, weather
// before flying, and houses keep the hour of the morning and the evening.
assert.equal(weigh({rain:.3}).place,'rain');assert.equal(weigh({rain:.3,frozen:true}).place,'snow');assert.equal(weigh({rain:.05}).place,'open')
assert.equal(weigh({titan:900,rain:.9,charge:.8}).place,'titan');assert.equal(weigh({titan:9000}).place,'open')
assert.equal(weigh({flying:true,town:50}).place,'sky');assert.equal(weigh({flying:true,rain:.3}).place,'rain')
assert.equal(weigh({town:50}).place,'town');assert.equal(weigh({town:900}).place,'open')
assert.equal(weigh({town:50,height:.02,hour:6}).place,'open');assert.equal(weigh({town:50,height:-.5,hour:1}).place,'open');assert.equal(weigh({town:50,height:-.5,hour:1,bright:true}).place,'town')

// What is great and close draws you in, whether it threatens or not.
assert(weigh({titan:400}).pull>.9&&weigh({titan:400}).danger===0);assert(weigh({titan:2400}).pull<.4)
assert(weigh({funnel:100}).pull>weigh({funnel:1500}).pull&&weigh({funnel:1500}).pull>weigh({}).pull)
assert.equal(weigh({approach:.7,place:'space',away:true}).pull,0);assert.equal(weigh({approach:.7,place:'space'}).pull,.7)

// A bomb: a few counted seconds, nothing for the last three, nothing until its
// sound has arrived and rolled away, then the quiet minute, then ordinary life.
const bomb=(until,age,d=1500,more)=>weigh({strikes:[[{kind:2,r:110,until,age,due:until>0?1:0,count:1,...more},d]]})
assert(bomb(20,0).danger>.2&&bomb(20,0).hush===0&&!('fuse' in bomb(20,0)))
assert.equal(bomb(9,0).fuse,9);assert.equal(bomb(9,0).hush,0);assert.equal(bomb(3.8,0).hush,0);assert.equal(bomb(3.1,0).hush,1);assert(!('fuse' in bomb(0,1)))
assert.equal(bomb(3,0).hush,1);assert.equal(bomb(.1,0).hush,1);assert.equal(bomb(0,1).hush,1)
const late=1500/343+15
assert.equal(bomb(0,late).hush,0);assert.equal(bomb(0,late).after,1);assert.equal(bomb(0,200).after,0)
assert.equal(bomb(0,20,6e3).hush,1,'a far blast is quiet until its sound has come')
assert.deepEqual(bomb(1,0,60000),weigh({}),'a blast beyond the horizon changes nothing')
// Rocks that keep falling leave no pause to be quiet in.
const shower={kind:1,r:30,count:9,due:5,until:2,age:4}
assert.equal(weigh({strikes:[[shower,300]]}).hush,0);assert(weigh({strikes:[[shower,300]]}).danger>.6)

assert(weigh({threat:.9}).danger===.9);assert.equal(weigh({threat:.9,away:true}).danger,0)
assert(weigh({funnel:100}).danger>weigh({funnel:600}).danger);assert.equal(weigh({funnel:600}).place,'storm')
assert.equal(weigh({funnel:600,place:'deep'}).place,'deep');assert.equal(weigh({rain:.9,charge:.8}).place,'storm')
assert(weigh({left:4}).danger>weigh({left:12}).danger);assert.equal(weigh({left:0}).danger,0)
// Any game or creature can add its own, and nonsense does no harm.
assert.equal(heard[0][0],'mood')
assert.equal(weigh({},{from:'boss',danger:3}).danger,1);assert.equal(weigh({},{from:'boss',danger:'x',light:'x'}).danger,0)
assert.equal(weigh({},{from:'temple',place:'deep'}).place,'deep')

// Big things are told once, at the step where they happen.
const watching=()=>{const w=moment.watcher();return f=>{const a={...calm,...f};return w(a,moment.weigh(a)).map(d=>d.what)}}
let see=watching();assert.deepEqual(see({}),[])
const falling={key:'a',kind:2,r:110,until:30,age:0,due:1,count:1},at=f=>see({strikes:[[{...Object.assign(falling,f)},1500]]})
assert.deepEqual(at({}),['omen']);assert.deepEqual(at({until:12}),[],'only once')
assert.deepEqual(at({until:3}),[]);assert.deepEqual(at({until:0,due:0,age:2}),[],'its light is silent')
assert.deepEqual(at({age:1500/343+.1}),['blow'],'with the sound, not the light');assert.deepEqual(at({age:9}),[])
assert.deepEqual(at({age:40}),['over']);assert.deepEqual(at({age:41}),[])
see=watching();assert.deepEqual(see({strikes:[[{...falling,due:0,age:20},900]]}),[],'an old blast in a loaded world is not news')
see=watching();see({});assert.deepEqual(see({strikes:[[{...falling},90000]]}),[],'nor is one beyond the horizon')
see=watching();see({});assert.deepEqual(see({threat:.4}),[]);assert.deepEqual(see({threat:.8}),['turn']);assert.deepEqual(see({threat:.5}),[]);assert.deepEqual(see({threat:.8}),[],'one hunt, one turn')
assert.deepEqual(see({}),['over'])
see=watching();see({});assert.deepEqual(see({funnel:700}),['arrival']);assert.deepEqual(see({funnel:100}),['turn'])
see=watching();see({dust:null});assert.deepEqual(see({dust:600}),['omen']);assert.deepEqual(see({dust:-5}),['blow'])
see=watching();see({});assert.deepEqual(see({quake:4}),['arrival']);assert.deepEqual(see({quake:4}),[])
see=watching();see({landed:5,landing:9});assert.deepEqual(see({landed:9,landing:12}),[]);assert.deepEqual(see({landed:12,landing:60}),['blow'])
see=watching();see({});assert.deepEqual(see({quake:4,away:true}),[])
heard.find(([n])=>n==='vehicle')[1]({outcome:'wrecked',driver:'other'});assert.equal(told.length,0)
heard.find(([n])=>n==='vehicle')[1]({outcome:'wrecked',driver:'player'});assert.equal(told[0][1].what,'blow')

// The player.
Function(js('audio/score'))()
let now=10,started=[],fetched=0,feel,store={}
const param=()=>({value:0,setTargetAtTime(v,t,k){assert([v,t,k].every(Number.isFinite)&&k>0);this.target=v}})
const node=()=>({gain:param(),playbackRate:param(),connect(){},disconnect(){},start(at,from,length){assert(at>=now&&from>=0&&length>0);started.push({at,from,length,rate:this.playbackRate.value})}})
const device=()=>({get currentTime(){return now},createGain:node,createBufferSource:node,decodeAudioData:async()=>({})})
const fresh=()=>{
 globalThis.localStorage={getItem:k=>store[k]??null,setItem(k,v){store[k]=String(v)}}
 globalThis.moment={read:()=>feel};globalThis.fetch=async()=>{fetched++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}}
 Function(js('music'))();return device()
}
const quiet={danger:0,pull:0,hush:0,after:0,light:'day',place:'open'},out=node()
const run=(ac,seconds,f)=>{started=[];feel={...quiet,...f};for(const end=now+seconds;now<end;now+=.08)music.step(ac,out);return started}
const voice=n=>Object.entries(scoreBank.takes).find(([,v])=>v.some(t=>t[1]===n.from))[0]
const clock=n=>/^(t[io]ck|watch|clunk)$/.test(voice(n)),ticks=list=>list.filter(clock).sort((a,b)=>a.at-b.at)
const count=(list,name)=>list.filter(n=>voice(n)===name).length

// Turned off, it asks for nothing and plays nothing.
store['nmc.music']='0'
let ac=fresh();assert.equal(music.volume,0)
run(ac,60,{light:'dawn'});await new Promise(r=>setTimeout(r,5));assert.equal(fetched,0);assert.equal(started.length,0)
store={};ac=fresh();assert.equal(music.volume,60)
run(ac,1);await new Promise(r=>setTimeout(r,5));assert.equal(fetched,1);assert(music.ready)

// Every place has its part, and stays sparse enough for any computer. On
// Earth it is clocks, wind and Titans. Drums and throats are for space.
const old=['big','mid','hand','wood','chant','choir'],kin=['bed','air','titan','giant','tick','tock','watch','clunk','tread']
for(const [name,f] of Object.entries({dawn:{light:'dawn'},day:{},dusk:{light:'dusk'},night:{light:'night'},...Object.fromEntries('town sky rain snow storm titan deep water space'.split(' ').map(k=>[k,{place:k}]))})){
 run(ac,15,f);const list=run(ac,240,f)
 assert.equal(music.mood,name);assert(list.length>8,name+' is worth hearing')
 for(const n of list)assert(name==='space'?!clock(n):!old.includes(voice(n)),name+' '+voice(n));for(const n of list)assert([...old,...kin].includes(voice(n)))
}
for(const place of ['titan','space'])for(const pull of [.5,1]){
 run(ac,20,{place,pull});const list=run(ac,60,{place,pull})
 for(let t=now-50;t<now;t++)assert(list.filter(n=>n.at<=t&&n.at+n.length/n.rate>t).length<=34,place+' voices')
}
// A clock comes and goes where it is calm. It is away more than it is there.
for(const f of [{light:'dawn'},{light:'dusk'},{place:'deep'}]){
 run(ac,40,f);const list=run(ac,900,f),t=ticks(list),passages=[]
 for(const n of t){const p=passages.at(-1);if(p&&n.at-p.at(-1).at<7)p.push(n);else passages.push([n])}
 const spent=passages.reduce((a,p)=>a+p.at(-1).at-p[0].at,0)
 assert(passages.length>=3,'it does come back: '+passages.length);assert(spent>20&&spent<900*.5,'ticking for '+spent+' of 900 s')
 for(const p of passages)assert(p.at(-1).at-p[0].at<30,'a short passage')
}
// It rests as well.
run(ac,60,{});const day=run(ac,900,{});let sounding=0
for(let t=now-900;t<now;t++)sounding+=day.some(n=>n.at<=t&&n.at+n.length/n.rate>t)
assert(sounding>200&&sounding<700,'music for '+sounding+' of 900 s')
// Every note stays close to the pitch it was made at, or it sounds false.
assert([...day].every(n=>n.rate>.74&&n.rate<1.35))
for(const m of Object.values(music.parts))assert(m.heat<=.3&&m.rest[0]>=12&&Math.abs(m.deep)<=5&&(m.kin||m.clock[1]<=1))

// The closer it is, the quicker the clock and the more often a Titan speaks.
// It never beats faster than a heart that sprints.
const spoken=l=>count(l,'titan')+count(l,'giant'),settle=(f)=>{run(ac,40,f);return run(ac,60,f)}
let last=0,said=0
for(const pull of [.3,.6,1]){const l=settle({place:'titan',pull}),n=l.filter(n=>/^t[io]ck$/.test(voice(n))).length;assert(n>last&&n<=music.pace[1]+4,'ticks a minute: '+n);assert(spoken(l)>=said);last=n;said=spoken(l)}
assert(last>120&&said>=8&&music.pace[1]<=170)
// The same for a tornado, and drums for a planet.
assert(ticks(settle({place:'storm',pull:1,danger:.85})).length>ticks(settle({place:'storm',pull:.25})).length)
const afar=settle({place:'space'}),close=settle({place:'space',pull:1});assert(count(close,'big')>2*count(afar,'big')&&count(close,'hand')>30&&count(afar,'hand')===0)
// A hunt grows out of the calm and leaves slowly.
run(ac,60,{});let list=run(ac,20,{danger:1});assert(ticks(list).length>25&&music.heat>.9);run(ac,3,{});assert(music.heat>.4);run(ac,30,{});assert(music.heat<.1)

// Before a blast only a light watch, about once a second, then three empty
// seconds. The count follows the blast, not the frame.
run(ac,60,{});started=[]
{const land=now+14;for(;now<land;now+=.08){feel={...quiet,danger:.25,fuse:land-now,hush:land-now<3.4?1:0};music.step(ac,out)}
 const t=started.filter(n=>n.at>land-13.5);assert(t.every(n=>voice(n)==='watch'),'only the watch');assert(t.length>=10&&t.length<=18,'ticks: '+t.length)
 assert(t.every(n=>n.at<land-3),'silent for three seconds');assert(t.some(n=>n.at>land-5))}

// The held breath: not one new note, and the line is closed. Then it returns.
run(ac,10,{danger:.8});assert.equal(run(ac,20,{hush:1,danger:.8}).length,0)
list=run(ac,15,{after:1});assert.equal(music.mood,'after');assert(list.length>0&&list.filter(n=>!clock(n)).length<12)

// The clock stops for a blast too, and starts again slowly.
assert(ticks(list).length<18)

// One deep answer to something big: not the same twice, not again too soon,
// and never in the breath before a blast.
const deep=n=>/^(beast|stone|bell|tread)$/.test(voice(n)),hit=(what,f={})=>{started=[];return music.hit({what,...f})&&started.map(n=>voice(n)+n.rate.toFixed(1)).join()}
now+=100;run(ac,1,{})
let before=''
for(let i=0;i<9;i++){const h=hit('blow',{power:1});assert(h&&h!==before&&started.every(deep));before=h;assert.equal(hit('blow'),false,'too soon');run(ac,20,{})}
for(const [what,all] of Object.entries(music.hits)){now+=100;run(ac,1,{});assert(hit(what));for(const h of all)for(const [v,p,late] of h)assert(late<6&&Math.abs(p-scoreBank.takes[v][0][0])<=5)}
now+=100;run(ac,2,{hush:1});assert.equal(hit('omen'),false);assert(hit('blow'),'the blast itself may answer')
assert.equal(hit('omen',{power:0}),false);assert.equal(heard.filter(([n])=>n==='drama').length>0,true)
run(ac,1,{});assert(!run(ac,5,{}).some(clock),'the clock stops to listen')

// A frozen game must not pile notes up for later.
now+=300;started=[];feel={...quiet,danger:1};music.step(ac,out);assert(started.length<12)
music.setVolume(35);assert.equal(store['nmc.music'],'35');music.setVolume(NaN);assert.equal(music.volume,0);now+=100;assert.equal(hit('blow'),false,'off is off')

// The page loads the notes' index, the mood and the player, and offers a way to turn it off.
const shell=read(new URL('shell.html',import.meta.url),'utf8')
assert(shell.indexOf('./signals.js')<shell.indexOf('./moment.js'));assert(shell.indexOf('./audio/score.js')<shell.indexOf('./music.js'))
assert(/id="musicVolume"[^>]*min="0"/.test(shell))
console.log('Moments, moods, tension, silence and rest passed')
