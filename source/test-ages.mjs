// The look of a thing at a date must not depend on how the date was reached,
// day zero must be the untouched world, and what is drawn must be what blocks.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {m} from './earth-fixture.mjs'
const Kind={Grass:0,Shrub:1,Tree:2,Stone:3,Timber:4,Painted:5,Asphalt:6,Marking:7}
const year=365.2425,day=y=>Math.round(y*year)
const state=(kind,id,born=0)=>[...new Float32Array(m.memory.buffer,m.ageOf(kind,id,born),4)]
assert.equal(m.ageOf(99,1,0),0)
for(const kind of Object.values(Kind))for(let id=1;id<200;id+=7){
 m.natureDate(0)
 const [,,left,life]=state(kind,id)
 assert.equal(left,1,'new on the first day');assert(life>0)
 if(kind<3)continue
 let last=1
 for(const y of [5,30,90,150,281]){
  m.natureDate(day(y))
  const [years,share,now]=state(kind,id)
  assert(Math.abs(years-y)<.09&&share<=1&&now>=0&&now<=last);last=now
  // Something put up later is younger by exactly that much.
  assert(Math.abs(state(kind,id,day(y)-day(2))[0]-2)<.09)
 }
}
// The table must keep the lifetimes trees and plants had before it existed.
for(let id=1;id<4000;id+=191){
 const life=state(Kind.Tree,id)[3];assert(life>=78&&life<=133)
 const shrub=state(Kind.Shrub,id)[3];assert(shrub>=3&&shrub<=15)
}
const rocks=(x,y)=>{
 const a=new Float32Array(m.memory.buffer,m.brushNear(x,y),1+64*8),list=new Map()
 for(let i=0;i<a[0];i++){const v=a.slice(1+8*i,9+8*i);if(v[7])list.set(v.slice(0,3).join(),{x:v[3],y:v[4],size:v[6]})}
 return list
}
const spots=[];for(let x=300;x<4200&&spots.length<60;x+=97)for(let y=-2600;y<2600;y+=211)if(rocks(x,y).size)spots.push([x,y])
assert(spots.length>20)
const survey=()=>new Map(spots.flatMap(p=>[...rocks(...p)]))
m.natureDate(0);const fresh=survey()
m.natureDate(day(100));const century=survey()
m.natureDate(day(281));const old=survey()
let ratio=0
for(const [k,r] of fresh){
 const c=century.get(k),o=old.get(k)
 assert(c&&c.size<=r.size&&(!o||o.size<c.size),'a rock only wears down')
 ratio+=(o?.size||0)/r.size
}
ratio/=fresh.size;assert(ratio>.55&&ratio<.95,'visible but not swept away: '+ratio)
// Contact follows the worn rock.
let tested=0
for(const [k,o] of old){
 const reach=r=>r.size*(k.endsWith(',1')?.85:.76)
 const r=fresh.get(k);if(reach(r)-reach(o)<.12||r.size*.47<.3)continue
 const at=[r.x+(reach(r)+reach(o))/2,r.y]
 m.natureDate(0);const before=m.solidHit(...at,m.terrainLevel(...at),.005,1);m.natureDate(day(281));const after=m.solidHit(...at,m.terrainLevel(...at),.005,1)
 assert(before);tested+=!after
}
assert(tested>0)
// Drawn triangles: the same picture whether the years are stepped or skipped.
const c=new Float32Array(m.memory.buffer,m.config(),256)
const highways=(Function(read('public/highways.js','utf8'))(),globalThis.highways)
globalThis.worldContent={base:'earth',roads:true};highways.install(m,read('public/interstates.bin'))
const picture=([x,y,z],on)=>{
 m.natureDate(on)
 c.fill(0);c[20]=c[128]=c[131]=1
 c.set([x,y,1.72,9,0,-1,1.19,1,0,0,0,.2,.98,0,.98,-.2]);c[21]=z??m.elevation(x,y)
 c.set([1,-.6,0,.8,1,1,-.6,0,.8,0],170)
 m.stemSize(0,0)
 // A clock that steps back makes the second frame rebuild every layer.
 c[3]=500;m.render(320,180,0,0);c[3]=9;m.render(320,180,0,0)
 return createHash('sha1').update(new Uint8Array(m.memory.buffer,m.framebuffer(),320*180*4)).digest('hex')
}
const road=[-598397.854,80947.938];road.push(m.highwayDeck(...road))
for(const place of [[0,-26],road,spots[8]]){
 const first=picture(place,0),jump=picture(place,day(60))
 assert.notEqual(jump,first,'sixty years must show')
 for(let y=5;y<60;y+=11)picture(place,day(y))
 assert.equal(picture(place,day(60)),jump,'stepping and skipping agree')
 assert.equal(picture(place,0),first,'nothing is kept from the years between')
}
// A broken road still carries its traffic.
m.natureDate(0);const deck=m.highwayDeck(...road);m.natureDate(day(281));assert.equal(m.highwayDeck(...road),deck)
// Rivers hold their surveyed courses unless the world lets them move. Then
// the date alone decides, the first day is the survey, and decks stay put.
m.worldStreams(1)
const valleys=[[471060,898682],[18558,15590],[9532,-25314],[-18037,13582]]
const courses=()=>{
 const rows=[]
 for(const [x,y] of valleys)for(let j=-24;j<=24;j++)for(let i=-24;i<=24;i++)rows.push(m.channelDistance(x+i*17,y+j*17),m.elevation(x+i*17,y+j*17))
 return rows
}
const moved=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=2)n+=(a[i]<0)!==(b[i]<0);return n}
m.natureDate(0);const surveyed=courses(),span=m.highwayDeck(...road)
m.natureDate(day(281));assert.deepEqual(courses(),surveyed,'existing worlds keep their rivers')
m.riversAge(1);const late=courses(),change=moved(surveyed,late)
assert(change>40,'bends travel over the centuries')
assert.equal(m.highwayDeck(...road),span)
m.natureDate(0);assert.deepEqual(courses(),surveyed,'the first day is the survey')
for(const y of [4,40,120])m.natureDate(day(y)),courses()
m.natureDate(day(281));assert.deepEqual(courses(),late,'stepping and skipping agree')
m.riversAge(0);assert.deepEqual(courses(),surveyed)
console.log('River courses follow the date:',change,'of',late.length/2,'points change between bank and water')
console.log('Aging follows from the date alone:',fresh.size,'rocks keep',(100*ratio).toFixed(0)+'% after 281 years')
