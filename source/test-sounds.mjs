// Exercise the production scheduler without an audio device. Every source
// must use finite parameters, respect mute and pause, and stop after playback.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const code=read('public/flight.js','utf8'),started=[],ended=[]
function finite(...values){assert(values.every(Number.isFinite))}
function positive(value,time){finite(value,time);assert(value>0)}
const param=()=>({value:0,setValueAtTime:finite,setTargetAtTime:finite,cancelScheduledValues:finite,
 linearRampToValueAtTime:finite,exponentialRampToValueAtTime:positive})
function node(){
 return {gain:param(),frequency:param(),Q:param(),connect(target){assert(target)},
  start(t=0,offset=0){finite(t,offset);started.push(this);this.began=t},
  stop(t){assert(t>this.began&&t-this.began<2);ended.push(this)}}
}
class AudioContext{
 currentTime=10;sampleRate=48000;destination={}
 createGain=node;createBufferSource=node;createOscillator=node;createBiquadFilter=node
 createBuffer(n,size){return {getChannelData:()=>new Float32Array(size)}}
 resume(){}
}
const physics=read('public/physics.js','utf8')
const game=Function('AudioContext',`
let ac,engine,wind,amp,audio=false,paused=false,festive=false
const s={time:1,stride:0,walk:true,body:0,v:6,skid:7,rain:.5,charge:0,h:0,thrust:0,impactTime:1,impactSpeed:8}
const alpine={shore:()=>999},$=()=>({setAttribute(){}}),smooth=(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a)))
`+physics.slice(physics.indexOf('let sharedWeather='),physics.indexOf('function advance('))+code.slice(code.indexOf('let currentSound'),code.indexOf('function menu(v,help='))+`
return {setAudio,trailSound,updateAudio,pause(){paused=true;updateAudio()}}`)(AudioContext)
game.trailSound('chop')
assert.equal(started.length,0)
game.setAudio()
assert.equal(ended.length,4) // slide gravel and a landing
game.updateAudio()
assert.equal(ended.length,4)
for(const [kind,n] of Object.entries({swing:1,chop:3,crack:10,timber:7,pickup:3})){
 const prev=ended.length
 game.trailSound(kind)
 assert.equal(ended.length-prev,n,kind)
}
const total=started.length
assert.equal(total,ended.length+2)
game.setAudio();game.trailSound('timber')
game.setAudio();game.pause();game.trailSound('chop')
assert.equal(started.length,total)
console.log('Timed slide, landing and forestry sounds, mute and pause passed')
