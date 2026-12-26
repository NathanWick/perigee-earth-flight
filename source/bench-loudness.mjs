// Render the production mixer offline in Chromium and measure what reaches
// the speakers. Peak is dBFS. Loudness is ITU-R BS.1770, the loudest 400 ms.
// node source/bench-loudness.mjs [--root checkout] [--wav dir] [filter]
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {createRequire} from 'node:module'
import {createServer} from 'node:http'
const args=process.argv.slice(2),option=k=>{const i=args.indexOf(k);return i<0?null:args.splice(i,2)[1]}
const root=option('--root')||new URL('..',import.meta.url).pathname,wav=option('--wav'),filter=args[0]
let pw
try{pw=createRequire(import.meta.url)('playwright')}catch{throw Error('This bench needs Playwright with Chromium.')}
const js=name=>readFileSync(root+'/public/'+name+'.js','utf8'),flight=js('flight')
const engine=flight.slice(flight.indexOf('let currentSound'),flight.indexOf('function menu(v,help='))
const page=`(()=>{
globalThis.fieldClips={};${existsSync(root+'/public/audio/clips.js')?js('audio/clips'):''}
${existsSync(root+'/public/audio/foley.js')?js('audio/foley'):''}
${js('field-audio')}
${existsSync(root+'/public/blast-audio.js')?js('blast-audio'):''}
${existsSync(root+'/public/weather-audio.js')?js('weather-audio'):''}
${existsSync(root+'/public/music.js')?js('audio/score')+'\n'+js('music'):''}
// Music has scenes of its own. Everywhere else it stays off.
globalThis.music?.setVolume(0)
const still={danger:0,pull:0,hush:0,after:0,light:'day',place:'open'}
let feel=still
globalThis.moment={read:()=>feel}
const drama=(what,power=.9)=>globalThis.music?.hit?.({what,power})
// Scenes describe a place instead of building one.
if(globalThis.weatherAudio){weatherAudio.room=(...a)=>a[0].place||{open:1,covered:false,roof:Infinity,leaves:0}}
globalThis.scene=async(play,seconds)=>{
 const rate=48000,offline=new OfflineAudioContext(2,rate*seconds,rate)
 const AudioContext=function(){return offline}
 // An offline device reads as suspended until rendering starts.
 Object.defineProperty(offline,'state',{get:()=>'running'});offline.resume=()=>{}
 // Hold the first frame until every recording is decoded.
 const load=fieldAudio.load;let loaded;fieldAudio.load=ac=>loaded=load(ac)
 const game=Function('AudioContext',${JSON.stringify(js('physics')+'\n'+js('universe')+`
 let ac,engine,wind,amp,audio=true,paused=false,festive=false
 const firstPerson=false
 let s={...home(),time:1,v:0,skid:0,rain:0,charge:0,h:0,thrust:0,impactTime:-9,impactSpeed:0}
 const local={buried:false,z:0,material:5,water:0,shore:9999}
 const fieldcraft={fireRange:Infinity,night:false}
 const alpine={region:()=>0,shore:()=>local.shore,height:()=>local.z,belowRock:()=>local.buried,local:()=>[0,0],
  severe:false,funnel:null,dustWall:null,
  hydro:()=>({place:local.place,ceiling:()=>1e4,terrainLevel:()=>0,memory:{buffer:new Float32Array([local.cold?-5:18]).buffer},climateSample:()=>0,surfaceMaterial:()=>local.material,waterDepth:()=>local.water,caveDrips:()=>true})},$=()=>({setAttribute(){}})
 `)}+${JSON.stringify(engine)}+${JSON.stringify((existsSync(root+'/public/game-sounds.js')?js('game-sounds'):'')+`
 return {start:startAudio,trailSound,updateAudio,local,alpine,fieldcraft,get s(){return s},
  ship(h){s=initial();setGeo(s,0,0,0,h);s.v=0;s.vel=[0,0,0];return s}}`)})(AudioContext)
 feel=still;game.start();await loaded;for(let i=0;i<200&&globalThis.music?.volume&&!music.ready;i++)await new Promise(r=>setTimeout(r,25));await globalThis.blastAudio?.warm(offline);fieldAudio.load=load
 for(let i=1;i<seconds*12.5;i++){
  const t=i*.08
  offline.suspend(t).then(()=>{play(game,t,(at,f)=>{if(t>=at&&t-.08<at)f()});game.updateAudio(game.input);OfflineAudioContext.prototype.resume.call(offline)})
 }
 game.updateAudio()
 const out=await offline.startRendering()
 return [0,1].map(c=>out.getChannelData(c))
}
// K weighting at 48 kHz, 400 ms blocks every 100 ms.
globalThis.measure=ch=>{
 const biquad=(x,b,a)=>{const y=new Float64Array(x.length);let p=0,q=0,r=0,s=0;for(let i=0;i<x.length;i++){const v=b[0]*x[i]+b[1]*p+b[2]*q-a[0]*r-a[1]*s;q=p;p=x[i];s=r;r=v;y[i]=v}return y}
 const k=ch.map(x=>biquad(biquad(x,[1.53512485958697,-2.69169618940638,1.19839281085285],[-1.69065929318241,.73248077421585]),[1,-2,1],[-1.99004745483398,.99007225036621]))
 let peak=0,loud=0,sum=0,n=0
 for(const x of ch)for(const v of x)peak=Math.max(peak,Math.abs(v))
 for(let i=0;i+19200<=k[0].length;i+=4800){let e=0;for(const x of k)for(let j=i;j<i+19200;j++)e+=x[j]*x[j];e/=19200;loud=Math.max(loud,e);sum+=e;n++}
 const db=e=>e>0?Math.round((-.691+10*Math.log10(e))*10)/10:-99
 return {peak:Math.round(200*Math.log10(peak||1e-9))/10,loud:db(loud),mean:db(sum/n)}
}
const one=(kind,...a)=>[2.6,(g,t,at)=>at(.4,()=>g.trailSound(kind,...a))]
const boom=(kind,range,power,small)=>[12,(g,t,at)=>at(.4,()=>g.trailSound(kind,1,range,{power,pan:.2,small}))]
const steady=(set,seconds=6)=>[seconds,(g,t)=>{set(g.s,g.local,g,t)}]
// How a moment feels over time: [from second, what changes].
const mood=(seconds,...steps)=>[seconds,(g,t)=>{feel=Object.assign({},still,...steps.filter(([at])=>t>=at).map(([,f])=>f))},60]
globalThis.scenes={
...Object.fromEntries(['dawn','day','dusk','night'].map(k=>['music '+k,mood(75,[0,{light:k}])])),
 ...Object.fromEntries('town sky rain snow storm titan deep water space'.split(' ').map(k=>['music '+k,mood(75,[0,{place:k}])])),
 // Coming close to something, and away again, without the wind around it.
 ...Object.fromEntries([['titan',78,'titan',2500,350,.3,.7],['tornado',84,'storm',2600,90,.25,.75],['planet',84,'space',1,0,0,1]].map(([k,seconds,place,far,near,low,high])=>['music near '+k,[seconds,(g,t,at)=>{
  const smooth=(a,b,v)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)}
  g.local.place={open:0,covered:true,roof:99,leaves:0}
  const d=far+(near-far)*(t<62?Math.max(0,t-8)/54:Math.max(0,1-(t-62)/10)),c=smooth(far,near,d)
  feel={...still,place,pull:low+high*c,danger:k==='tornado'?.2+.65*smooth(900,80,d):0}
  if(k==='titan')at(16,()=>drama('arrival',.9))},100]])),
 'music quiet':[90,g=>{g.local.place={open:0,covered:true,roof:99,leaves:0};feel={...still,light:'dawn'}},100],
 'music wolves':mood(62,[0,{light:'dusk'}],[14,{danger:.25}],[22,{danger:.62}],[31,{danger:1}],[44,{danger:0}]),
 'music blast':[70,(g,t,at)=>{
  const land=26;feel={...still,danger:t>4&&t<land?.25:0,hush:t>land-3.4&&t<land+14?1:0,after:t>=land?1:0};if(t>land-15&&t<land)feel.fuse=land-t
  at(5,()=>drama('omen'));at(land+2.9,()=>{g.trailSound('nuclear',1,1000,{power:3,pan:.2});drama('blow')});at(land+14.5,()=>drama('over',.6))},60],
 'music minutes':[170,()=>{feel={...still,light:'dusk'}},60],
 ...Object.fromEntries(['omen','blow','arrival','turn','over'].map(k=>['music '+k,[60,(g,t,at)=>{feel={...still,light:'dusk'};for(let i=0;i<4;i++)at(4+i*13.5,()=>drama(k,1))},100]])),
 'music loudest':[30,(g,t,at)=>{feel={...still,danger:1};Object.assign(g.s,{rain:1,charge:1});for(let i=0;i<5;i++)at(18+i*.08,()=>{if(!i)drama('blow',1);for(const k of ['rifle','timber','crack','touchdown'])g.trailSound(k,1,2)})},100],
 ...Object.fromEntries('chop crack timber rifle bolt latch joint swing sling pickup stone mine ore shatter dig digrock land touchdown splash stroke snow sand earth plank rock drip spark rumble'.split(' ').map(k=>[k,one(k)])),
 'chop 9 m away':one('chop',1,9),'meteor near':boom('meteor',40,4),'meteor 4 km':boom('meteor',4000,4),
 'nuclear near':boom('nuclear',30,10),'nuclear 3 km':boom('nuclear',3000,10),'nuclear 1 km':boom('nuclear',1000,3),'nuclear 15 km':boom('nuclear',15000,5),'bomber passing':[24,(g,t,at)=>{const y=-900+68*t,d=Math.hypot(y,300);globalThis.worldEvents={aircraft:()=>({range:d,away:68*y/d,behind:y/d,pan:.3,left:30,count:1})}}],'bomber 3 km away':[8,()=>{globalThis.worldEvents={aircraft:()=>({range:3000,away:-60,behind:-.9,pan:.3,left:30,count:1})}}],'sea impact':boom('seaImpact',300,6),eruption:boom('eruption',500,8),
 // Two and five bombs, with the booms born where their fronts meet.
 'nuclear pair':[16,(g,t,at)=>{for(const [when,range,echo] of [[.4,1400,0],[1.5,1900,0],[2.6,1700,.95],[8,1400,.6],[9.4,1900,.6]])at(when,()=>g.trailSound('nuclear',1,range,{power:3,pan:.3,small:!!echo,echo}))}],
 'nuclear salvo':[16,(g,t,at)=>{for(let i=0;i<5;i++)at(.4+i*.3,()=>g.trailSound('nuclear',1,300+90*i,{power:5,pan:.2*i-.4,small:i>0}));for(let i=0;i<12;i++)at(1.2+i*.34,()=>g.trailSound('nuclear',1,400,{power:5,pan:.1,small:true,echo:.95}))}],
 meadow:steady((s,l)=>{}),'river bank':steady((s,l)=>{l.shore=3}),campfire:steady((s,l,g)=>{g.fieldcraft.fireRange=2.5}),
 rain:steady(s=>{s.rain=.8}),storm:steady((s,l,g,t)=>{s.rain=1;s.charge=1;s.time=1+t},14),
 'rain under a canopy':steady((s,l)=>{s.rain=.8;l.place={open:.61,covered:true,roof:7.5,leaves:0}}),
 'rain on a stall':steady((s,l)=>{s.rain=1;l.place={open:.88,covered:true,roof:1.4,leaves:0}}),
 'rain in a house':steady((s,l)=>{s.rain=.8;l.place={open:.06,covered:true,roof:5.9,leaves:0}}),
 'rain under a tree':steady((s,l)=>{s.rain=.8;l.place={open:1,covered:false,roof:Infinity,leaves:1}}),
 'rain in a truck':steady(s=>{Object.assign(s,{rain:.8,east:0,north:0,rover:{heading:0}})}),
 hail:steady(s=>{Object.assign(s,{rain:1,climate:7})}),
 'hail on a roof':steady((s,l)=>{Object.assign(s,{rain:1,climate:7});l.place={open:.06,covered:true,roof:3,leaves:0}}),
 snowfall:steady((s,l)=>{s.rain=1;l.cold=true}),
 'tornado 30 m':steady((s,l,g)=>{Object.assign(s,{rain:1,charge:1,climate:6});Object.assign(g.alpine,{severe:true,funnel:[0,30,5]})}),
 'inside a haboob':steady((s,l,g)=>{s.climate=5;Object.assign(g.alpine,{severe:true,dustWall:[-90,5]})}),
 'personal flight':steady(s=>{Object.assign(s,{wings:true,jump:60,v:80})}),'terminal dive':steady(s=>{Object.assign(s,{wings:true,jump:400,v:260,jv:-260})}),
 'roadster 120 mph':steady(s=>{Object.assign(s,{v:54,east:0,north:54,rover:{roadster:true,heading:0}})}),buggy:steady(s=>{Object.assign(s,{v:18,east:0,north:18,rover:{heading:0}})}),dive:steady((s,l)=>{Object.assign(s,{swim:true,dive:4,v:1})}),tractor:steady(s=>{Object.assign(s,{v:8,east:0,north:8,rover:{tractor:true,heading:0}})}),
 'ship burn':[6,(g,t,at)=>{if(!g.input){g.ship(300);g.input={forward:1}};Object.assign(g.s,{thrust:1,free:true,v:200,h:300,landed:false})}],
 // What a game can play by name, and fear from none to the most it can be.
 ...Object.fromEntries('snap rustle creak whisper breath knock growl sting shriek bell gate paper shatter crash propeller siren tram cicada simmer clink tick fire ring steps'.split(' ').map(k=>['game '+k,[7,(g,t,at)=>at(.4,()=>gameSounds.play(k))]])),
 'game fear':[14,(g,t,at)=>nerves.set(t/9)],
 'game caught':[5,(g,t,at)=>{nerves.set(1);at(1,()=>{gameSounds.play('shriek');gameSounds.play('growl')})}],
 'everything at once':[8,(g,t,at)=>{Object.assign(g.s,{rain:1,charge:1,wings:true,jump:30,v:260});g.local.shore=1;for(let i=0;i<5;i++)at(.5+i*.08,()=>{for(const k of ['rifle','timber','crack','touchdown'])g.trailSound(k)});for(let i=0;i<4;i++)at(.6+i*.3,()=>{g.trailSound('nuclear',1,2,{power:10,pan:0});g.trailSound('eruption',1,2,{power:10,pan:0})})}]
}
})()`
const types={mp3:'audio/mpeg',js:'text/javascript'}
const server=createServer((q,r)=>{
 const p=new URL(q.url,'http://x').pathname
 if(p==='/')return r.setHeader('content-type','text/html').end('<!doctype html>')
 try{r.setHeader('content-type',types[p.split('.').pop()]||'application/octet-stream').end(readFileSync(root+'/public'+p))}catch{r.writeHead(404).end()}
}).listen(0,'127.0.0.1')
await new Promise(r=>server.once('listening',r))
const browser=await pw.chromium.launch(),tab=await browser.newPage()
tab.on('pageerror',e=>console.error(e.message))
// Every scene gets a fresh page, so repeat limits cannot leak between them.
const fresh=async()=>{await tab.goto('http://127.0.0.1:'+server.address().port+'/');await tab.evaluate(page)}
await fresh()
const names=(await tab.evaluate(()=>Object.keys(scenes))).filter(n=>!filter||n.includes(filter))
if(wav)mkdirSync(wav,{recursive:true})
let over=0
console.log('scene'.padEnd(20),'peak dBFS','  loudest LUFS','  average')
for(const n of names){
 await fresh()
 const r=await tab.evaluate(async([n,keep])=>{
  const [seconds,play,music=0]=scenes[n];globalThis.music?.setVolume(music)
  const ch=await scene(play,seconds),m=measure(ch)
  if(keep){const a=new Int16Array(ch[0].length*2);for(let i=0;i<ch[0].length;i++)for(let c=0;c<2;c++)a[i*2+c]=Math.max(-1,Math.min(1,ch[c][i]))*32767
   let s='';const b=new Uint8Array(a.buffer);for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));m.pcm=btoa(s)}
  return m
 },[n,!!wav])
 console.log(n.padEnd(20),String(r.peak).padStart(8),String(r.loud).padStart(12),String(r.mean).padStart(12))
 if(r.peak>-5.9||r.loud>-14)over++
 if(wav){
  const d=Buffer.from(r.pcm,'base64'),h=Buffer.alloc(44);h.write('RIFF');h.writeUInt32LE(36+d.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(48000,24);h.writeUInt32LE(192000,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(d.length,40)
  writeFileSync(wav+'/'+n.replace(/\W+/g,'-')+'.wav',Buffer.concat([h,d]))
 }
}
await browser.close();server.close()
console.log(over?over+' scenes above the ceiling':'Every scene stays below -6 dBFS and -14 LUFS')
process.exitCode=over?1:0
