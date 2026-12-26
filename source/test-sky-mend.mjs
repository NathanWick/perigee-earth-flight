// A broken number in the weather turned the whole planet black, and stayed for
// good because the sky eases from what it was. It has to heal by itself.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const code=['astronomy.min','sky-time','physics','universe'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const {initial,view,advance,skyRules}=Function('window','self','module','exports','require',code+'\nreturn {initial,view,advance,skyRules}')(globalThis,globalThis,undefined,undefined,undefined)
const whole=p=>p.weather.every(Number.isFinite)
for(const key of ['cover','rain','charge'])for(const bad of [NaN,undefined,Infinity]){
 const q=initial();q.climate=3;q[key]=bad
 assert(whole(view(q)),key+' reaches the globe broken')
 q[key]=bad;advance(q,.05,{})
 assert(Number.isFinite(q[key]),key+' stays broken')
 for(let i=0;i<200;i++)advance(q,.05,{})
 assert(q.rain>.5&&q.rain<=1,'the shower comes back after '+key+' broke: '+q.rain)
}
// Every storm at every strength, and one past the strongest.
for(let climate=3;climate<=8;climate++)for(let level=1;level<=6;level++){
 const q=initial();q.climate=climate;q.grades={[climate]:level}
 let low=1
 for(let i=0;i<100;i++){advance(q,.05,{});low=Math.min(low,q.rain)}
 assert(whole(view(q))&&low>=0&&q.rain<=1,'climate '+climate+' level '+level+': '+q.rain)
}
// Without the limit the strongest-plus-one gives no number at all.
{const q=initial();q.climate=3;q.grades={3:6};advance(q,.05,{});assert(q.rain>0,'rain past the strongest level')}
console.log('The sky heals from a broken number')
