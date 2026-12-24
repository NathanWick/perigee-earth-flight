// The city's street things at any date: straight from the calendar, the same
// whichever way the date was reached, and never written into the save.
import assert from 'node:assert/strict'
import {m,cityFixture} from './city-fixture.mjs'
const lib=cityFixture(),{forge,civic}=lib,city=civic.city,year=365.2425
const all=()=>{const list=[];for(let j=0;j<city.rows;j++)for(let i=0;i<city.columns;i++)list.push(...city.things(i,j));return list}
const at=y=>m.natureDate(Math.round(y*year)),place=t=>t.x+','+t.y
const pieces=()=>{const out=[];for(let j=4;j<12;j++)for(let i=4;i<12;i++){const p=m.metroStreet(i,j)/4,w=new Int32Array(m.memory.buffer);out.push(...w.slice(w[p+1]/4,w[p+1]/4+w[p]*13))}return out}
const lamps=()=>[...new Uint16Array(m.memory.buffer,m.metroLampsOut(),city.columns*city.rows)].reduce((n,b)=>n+b.toString(2).replaceAll('0','').length,0)
at(0)
const first=all(),fresh=pieces(),dark=lamps(),saved=forge.history().length
assert(first.every(t=>t.state===-1));assert.equal(dark,0)
for(let o=0;o<fresh.length;o+=13)assert(!(fresh[o+8]>>>27&1),'new things already weathered')
// Standing, then lying, then gone. No kind starts to fall before its time.
const count=y=>{at(y);const now=all(),by={};for(const t of now){const q=by[t.what]??={stand:0,lie:0};q[t.state<0?'stand':'lie']++}return by}
const total=count(0),early=count(25),late=count(150),end=count(280)
for(let k=1;k<9;k++){assert.equal(early[k].stand,total[k].stand,'fell within 25 years: '+k)
 if(k!==8)assert(!end[k],'still here after 280 years: '+k)}
assert.equal(end[8].stand,total[8].stand,'stone planters outlast the calendar')
assert(!late[7],'a car after 150 years');const mid=count(105);assert(mid[1].lie>50&&mid[1].stand>50,'lamps should go one by one')
// A lamp that lies or is gone gives no light, and nothing falls into a wall.
at(110);assert(lamps()>50)
const old=all(),there=new Map(old.map(t=>[place(t),t]))
for(const t of old)if(t.what===1&&t.state>=0){
 assert(t.high<city.grade+1.81&&t.low>city.grade-.05)
 assert(m.metroLotAt(t.cx+t.hx-.1,t.cy+t.hy-.1)<0&&m.metroLotAt(t.cx-t.hx+.1,t.cy-t.hy+.1)<0,'a lamp in a wall')}
// The date alone decides, not the way there.
const direct=pieces();for(const y of [3,60,200,109,110])at(y),m.metroStreet(8,8);assert.deepEqual(pieces(),direct)
at(0);assert.deepEqual(pieces(),fresh);assert.equal(all().length,first.length);assert.equal(lamps(),0)
assert.equal(forge.history().length,saved,'age was saved')
// What somebody knocked over stays down, whatever the date, until it rusts away.
const t=first.find(t=>t.what===1);assert(m.edit(t.x,t.y,1,237))
const find=()=>all().find(q=>place(q)===place(t))
assert.equal(find().state,1);at(60);assert.equal(find().state,1);at(280);assert(!find());at(0);assert.equal(find().state,1)
// Walls, roofs, road and paint: untouched on the first day, never fresher
// later, the same however the date was reached. Every building still stands.
const wear=y=>{at(y);return [...new Float32Array(m.memory.buffer,m.metroAge(),8)]},without=v=>v.filter((_,i)=>i!==3)
assert(without(wear(0)).every(v=>v===0));let last=without(wear(0))
const shells=m.metroShellCount();
for(const y of [1,10,30,100,281]){const now=without(wear(y));assert(now.every((v,i)=>v>=last[i]&&Number.isFinite(v)));last=now}
assert(wear(1)[4]<.1&&wear(10)[4]>.3&&wear(30)[4]>1,'road paint lasts about 18 years')
assert(wear(281)[0]<.6&&wear(281)[6]===1);assert.equal(m.metroShellCount(),shells)
const once=wear(77);wear(200);wear(0);assert.deepEqual(wear(77),once);assert.deepEqual([...city.wear()],once)
at(0);assert.equal(forge.history().length,saved)
console.log('street things age by the date')
