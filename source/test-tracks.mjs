// Prints and droppings: who left them, which way, and how they fade. All of
// it follows from the animal and the date, and nothing goes into a save.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {m} from './earth-fixture.mjs'

const script=(name,what='0')=>Function(read('public/'+name,'utf8')+';return '+what)()
globalThis.species=script('wild.js','species');globalThis.lifeProfiles=script('lives.js','lifeProfiles')
script('footprints.js');script('wild-calls.js');script('tracks.js')
let animals=[]
globalThis.s={time:1000,walk:true};globalThis.garden={days:40.2};globalThis.room=''
globalThis.trail={nearby:()=>animals}
const deer=species.indexOf('Red deer'),fox=species.indexOf('Red fox')
const settle=(x,y,place='0/')=>{
 tracks.step(m,x,y,0,place)
 for(let i=0;i<40;i++)wildCalls.survey(m,x,y,400)
 for(let i=0;i<40000&&(i<900||!tracks.idle);i++){if(i%100===0)s.time+=1;tracks.step(m,x,y,0,place)}
 assert(tracks.idle)
}
const picture=()=>createHash('sha1').update(footprints.data.subarray(tracks.offset)).digest('hex')

// Feet and droppings fit the kind.
assert.equal(lifeProfiles[deer].foot.shape,'cloven');assert.equal(lifeProfiles[deer].scat,'pellets')
assert.equal(lifeProfiles[fox].foot.shape,'dog')
for(const [i,p] of lifeProfiles.entries())if(p.habitatType==='aquatic'&&p.breath!=='air')assert(!p.foot?.stride||/crab|frog|Axolotl/i.test(species[i]),species[i])

// The land is written on before anybody moves.
settle(700,60)
const kinds=new Set(tracks.shown.map(q=>species[q.t.type]))
console.log(tracks.shown.length+' prints of '+[...kinds].join(', ')+' and '+tracks.droppings.length+' droppings around one spot')
assert(tracks.shown.length>50&&kinds.has('Red deer')&&tracks.droppings.length)
const first=picture(),herd=tracks.shown.filter(q=>q.t.type===deer)

// Coming back at the same moment shows the same prints.
settle(-900,-400,'0/away');assert.notEqual(picture(),first)
settle(700,60,'0/');assert.equal(picture(),first,'the same date gives the same tracks')

// A herd's trail leads to the herd.
{
 const q=herd[0],home=[...wildCalls.grounds.values()].filter(g=>g.type===deer)
 const end=q.t.points.at(-1)
 assert(home.some(g=>Math.hypot(g.home[0]-end.x,g.home[1]-end.y)<3||Math.hypot(g.x-end.x,g.y-end.y)<3),'it ends where they live')
 for(let i=1;i<q.t.points.length;i++)assert(q.t.points[i].at>=q.t.points[i-1].at,'fresher the farther you follow')
 assert(tracks.onward(q).on||q.i>=q.t.points.length-2)
}

// It fades with the hours. By the next day other trails lie there.
{
 const age=herd.reduce((n,q)=>n+q.age,0)/herd.length
 garden.days+=1/24;s.time+=30;settle(700,60)
 const later=tracks.shown.filter(q=>q.t.type===deer)
 const same=later.filter(q=>herd.some(p=>p.t===q.t&&p.i===q.i))
 if(same.length)assert(same.reduce((n,q)=>n+q.age,0)/same.length>age-.2)
 garden.days+=1;s.time+=30;settle(700,60)
 assert(tracks.shown.every(q=>q.age>=0&&q.age<1));assert.notEqual(picture(),first)
}

// A live animal leaves prints as it goes, none while it flies or swims.
{
 settle(700,60);const x=702,y=58,z=()=>m.elevation(x,y)
 animals=[{type:fox,id:77,x,y,z:z()+.3,k:lifeProfiles[fox].scale,a:0}]
 for(let i=0;i<40;i++){animals[0].x+=.5;animals[0].z=m.elevation(animals[0].x,y)+.3;s.time+=.3;tracks.step(m,700,60,0,'0/')}
 settle(700,60)
 const mine=tracks.shown.filter(q=>q.t.id===77)
 assert(mine.length>15,'the fox left '+mine.length);assert(mine.every(q=>q.age<.05))
 assert.match(tracks.onward(mine[2]).way,/east/)
 const n=tracks.live.get(fox+'/77').points.length
 for(let i=0;i<20;i++){animals[0].x+=1;animals[0].z=m.elevation(animals[0].x,y)+9;s.time+=.3;tracks.step(m,700,60,0,'0/')}
 assert.equal(tracks.live.get(fox+'/77').points.length,n,'no prints in the air')
 // An hour of rain takes them away.
 animals=[]
 for(let i=0;i<60;i++)tracks.step(m,700,60,70,'0/',1)
 s.time+=30;settle(700,60)
 assert(!tracks.shown.some(q=>q.t.id===77),'rain washes prints out')
}

// None of this reaches a save, and saved droppings keep their six numbers.
assert(!/tracks|kinds/.test(read('public/wildlife-clock.js','utf8').match(/function snapshot\(\)\{.*\}/)[0]))
console.log('Prints fit the foot, lead to the animal, fade by the hour and follow from the date')
