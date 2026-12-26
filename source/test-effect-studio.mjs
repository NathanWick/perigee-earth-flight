// The Effects Studio: its list of ticks, its dice, how it averages timings,
// and that the game still asks it at each place where it takes over.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const file=n=>read('public/'+n+'.js','utf8'),source=file('effect-studio')
const {studioTicks,studioDice,studioUsual}=Function(source.split('globalThis.effectStudio=')[0]+'return {studioTicks,studioDice,studioUsual}')()
const close=(a,b,why)=>assert(Math.abs(a-b)<1e-9,why+': '+a+' is not '+b)

// ---- Ticks ----------------------------------------------------------------
const run=studioTicks()
run.add(3);assert.equal(run.length,180)
let waited=0;while(run.waiting){close(run.next(),1/60,'a whole tick');waited++}
assert.equal(waited,180);assert.equal(run.next(),0,'nothing is left to play')
run.strike();close(run.time,0,'the clock starts at the strike')
run.add(1);while(run.waiting)run.next();close(run.time,1,'a second on')
run.strike();close(run.time,1,'it strikes only once')
// One step back plays the same ticks again, without the last.
run.cut(1/60);run.rewind();assert.equal(run.struck,false)
for(let i=0;run.waiting;i++){run.next();if(i===179)run.strike()}
close(run.time,59/60,'one frame back')
run.add(1/240);run.next();close(run.time,59/60+1/240,'a quarter of a frame')
run.cut(1/240);assert.equal(run.length,239);run.cut(100);assert.equal(run.length,0,'never before the start');run.rewind()
run.add(1);run.next();run.next();run.hold();assert.equal(run.length,2,'stopping drops what was not played')

// ---- Dice and averages ----------------------------------------------------
const throws=(d,n=50)=>Array.from({length:n},()=>d())
assert.deepEqual(throws(studioDice(7)),throws(studioDice(7)));assert.notDeepEqual(throws(studioDice(7)),throws(studioDice(8)))
assert(throws(studioDice(3),5000).every(v=>v>=0&&v<1))
assert(Math.abs(throws(studioDice(3),20000).reduce((a,b)=>a+b)/20000-.5)<.01)
close(studioUsual([1,1,1,1,1,1,1,400]),1,'one hitch does not count');close(studioUsual([5]),5,'one value');assert.equal(studioUsual([]),0)

// ---- Every force of nature has a size for the camera ----------------------
Function(file('effects'))();Function(file('weighing'))();Function(file('game-check'))()
const spans=source.match(/const spanOf=\{([^]*?)\n const cast/)[1]
for(const k of gameCheck.strikes)assert(new RegExp("(^|[\\s,{])'?"+k+"'?:").test(spans),k+' needs a line in spanOf')

// ---- Where the game hands over --------------------------------------------
const flight=file('flight'),alpine=file('alpine'),shell=read('source/shell.html','utf8')
for(const line of ['if(studio&&studio.takes(t))return','studio.seconds','studio.hands(ctrl)','studio?studio.picture():draw()','effectStudio.key(e)'])assert(flight.includes(line),'flight.js: '+line)
assert(file('controller').includes('effectStudio.pad('));assert(file('event-atlas').includes('effectStudio?.spent'))
const passes=[...source.match(/const passes=\{(.*)\}/)[1].matchAll(/(\w+):'/g)].map(m=>m[1])
for(const id of passes)assert(alpine.includes("part('"+id+"',"),'alpine.js draws '+id+' through part()')
for(const m of alpine.matchAll(/ part\('(\w+)'/g))assert(passes.includes(m[1]),m[1]+' needs a name in passes')
assert(shell.includes('id="effectStudioLaunch"')&&file('play').includes("'effectStudioLaunch'"),'the Dev lab opens it')
// Everywhere else the drawing code calls its passes directly.
assert(source.includes('if(!mine())return {visit,active:false}'))
console.log('Effects Studio: ticks, dice, sizes and hand-overs hold')
