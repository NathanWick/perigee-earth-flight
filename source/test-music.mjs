// What a moment feels like, and what the music makes of it. The real reader
// and the real player run against a described world and a silent device.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const js=name=>read(new URL('../public/'+name+'.js',import.meta.url),'utf8')
const heard=[]
globalThis.signals={on:(name,hear)=>heard.push([name,hear])}
Function(js('moment'))()
const calm={height:.8,hour:12,threat:0,strikes:[],fire:0,rain:0,charge:0},weigh=(w,...a)=>moment.weigh({...calm,...w},a)

// The time of day comes from the Sun, in the morning and in the evening.
assert.equal(weigh({}).light,'day');assert.equal(weigh({height:.02,hour:6}).light,'dawn')
assert.equal(weigh({height:.02,hour:18}).light,'dusk');assert.equal(weigh({height:-.5,hour:1}).light,'night')
// Always day keeps the mornings and evenings of the clock, but no night.
assert.equal(weigh({height:-.5,hour:1,bright:true}).light,'day');assert.equal(weigh({height:.02,hour:6,bright:true}).light,'dawn')
assert.deepEqual(weigh({}),{danger:0,hush:0,after:0,light:'day',place:'open'})

// A bomb: tension on the way in, nothing just before, nothing until its sound
// has arrived and rolled away, then the quiet minute, then ordinary life.
const bomb=(until,age,d=1500,more)=>weigh({strikes:[[{kind:2,r:110,until,age,due:until>0?1:0,count:1,...more},d]]})
assert(bomb(20,0).danger>.25&&bomb(20,0).hush===0);assert(bomb(8,0).danger>bomb(20,0).danger)
assert.equal(bomb(3.9,0).hush,1);assert.equal(bomb(.1,0).hush,1);assert.equal(bomb(0,1).hush,1)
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
const quiet={danger:0,hush:0,after:0,light:'day',place:'open'},out=node()
const run=(ac,seconds,f)=>{started=[];feel={...quiet,...f};for(const end=now+seconds;now<end;now+=.08)music.step(ac,out);return started}
const voice=n=>Object.entries(scoreBank.takes).find(([,v])=>v.some(t=>t[1]===n.from))[0]
const clock=n=>/^t[io]ck$/.test(voice(n)),ticks=list=>list.filter(clock).sort((a,b)=>a.at-b.at)
const count=(list,name)=>list.filter(n=>voice(n)===name).length

// Turned off, it asks for nothing and plays nothing.
store['nmc.music']='0'
let ac=fresh();assert.equal(music.volume,0)
run(ac,60,{light:'dawn'});await new Promise(r=>setTimeout(r,5));assert.equal(fetched,0);assert.equal(started.length,0)
store={};ac=fresh();assert.equal(music.volume,60)
run(ac,1);await new Promise(r=>setTimeout(r,5));assert.equal(fetched,1);assert(music.ready)

// Each mood sounds only calm voices, and stays sparse enough for any computer.
const calmVoices=['strings','cello','pipe','drone','glass','tick','tock']
for(const [name,f] of Object.entries({dawn:{light:'dawn'},day:{},dusk:{light:'dusk'},night:{light:'night'},storm:{place:'storm'},deep:{place:'deep'},water:{place:'water'},space:{place:'space'}})){
 const list=run(ac,60,f)
 assert.equal(music.mood,name);assert(list.every(n=>calmVoices.includes(voice(n))),name)
 for(let t=now-60;t<now;t+=1)assert(list.filter(n=>n.at<=t&&n.at+n.length/n.rate>t).length<=22,name+' voices')
}
// A clock runs under every mood, tick then tock, and evenly.
for(const [f,every] of [[{light:'dawn'},1],[{place:'space'},2]]){
 run(ac,20,f);const t=ticks(run(ac,20,f))
 assert(t.length>=20/every-2,'the clock runs');for(let i=1;i<t.length;i++){assert(Math.abs(t[i].at-t[i-1].at-every)<.03);assert.notEqual(voice(t[i]),voice(t[i-1]))}
}
// It rests as well: over ten minutes of day, more silence than music.
const day=run(ac,600,{});let sounding=0
for(let t=now-600;t<now;t++)sounding+=day.some(n=>n.at<=t&&n.at+n.length/n.rate>t)
assert(sounding>90&&sounding<360,'music for '+sounding+' of 600 s')
// Every note stays close to the pitch it was made at, or it sounds false.
for(const m of Object.values(music.moods)){
 for(const c of m.chords)for(const p of c)assert([0,2,4,6,7,9,11].includes(p%12),'one scale: '+p)
 assert(m.every>=8&&(m.level<=1))
}
assert([...day].every(n=>n.rate>.74&&n.rate<1.35))

// Something hunts: bows, then a pulse, then a chase. A glimpse is only bows.
let list=run(ac,20,{danger:.25});assert(count(list,'tremolo')>0);assert.equal(count(list,'heart'),0)
list=run(ac,20,{danger:.55});const slow=count(list,'heart');assert(slow>10);assert(ticks(list).length>25,'time runs faster in danger');assert.equal(count(list,'drum'),0)
list=run(ac,20,{danger:1});assert(count(list,'heart')>slow&&count(list,'stroke')>10&&count(list,'drum')>3)
run(ac,14,{});list=run(ac,20,{});assert.equal(count(list,'heart')+count(list,'stroke'),0);assert(count(list,'strings')>0,'the calm comes back')

// The held breath: not one new note, and the line is closed. Then it returns.
run(ac,10,{danger:.8});assert.equal(run(ac,20,{hush:1,danger:.8}).length,0)
list=run(ac,15,{after:1});assert.equal(music.mood,'after');assert(list.length>0&&list.filter(n=>!clock(n)).length<12)

// The clock stops for a blast too, and starts again slowly.
assert(ticks(list).length>3&&ticks(list).length<9)

// A frozen game must not pile notes up for later.
now+=300;started=[];feel={...quiet,danger:1};music.step(ac,out);assert(started.length<12)
music.setVolume(35);assert.equal(store['nmc.music'],'35');music.setVolume(NaN);assert.equal(music.volume,0)

// The page loads the notes' index, the mood and the player, and offers a way to turn it off.
const shell=read(new URL('shell.html',import.meta.url),'utf8')
assert(shell.indexOf('./signals.js')<shell.indexOf('./moment.js'));assert(shell.indexOf('./audio/score.js')<shell.indexOf('./music.js'))
assert(/id="musicVolume"[^>]*min="0"/.test(shell))
console.log('Moments, moods, tension, silence and rest passed')
