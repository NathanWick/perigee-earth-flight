// Generate the tables of the engine and the page with `node source/ecology.mjs`.
// What is known about each animal stands in its record in public/casts/, under
// `life`. docs/casts.md explains the words. This file checks them and works out
// what follows from them. The reserve is a habitat analogue in this fictional
// world, not a native range.
//
// References for social and shelter patterns include
// https://www.nps.gov/yell/learn/nature/wolf.htm
// https://animals.sandiegozoo.org/animals/meerkat
// https://www.montereybayaquarium.org/visit/exhibits/giant-pacific-octopus/
// https://www.fisheries.noaa.gov/species/killer-whale
// https://adminzoonooz.sandiegozoo.org/story-hub/zoonooz/family-matters
import assert from 'node:assert/strict'
import {records} from './records.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const {species,wildlife}=Function(readFileSync('public/wild.js','utf8')+';return {species,wildlife}')()
const reserves=Function(readFileSync('public/reserves.js','utf8').split('function reservePoint')[0]+';return reserves')()
const baseScale=[1,1.19,1.55,.8,1,1.34,.54,1.42,.97,.87,1,.115,1,1.7,1.58,1.36,1.24,1.03,1.45,1.61,1.13,.4,.68,.119,1,1.22,1.36]
const words=castCheck.life,forms=words.form
const responses=words.response
const bodyTypes='deer elk bison fox wolf bear hare horse sheep boar eagle butterfly dolphin elephant giraffe zebra lion flamingo crocodile camel ibex starling macaw butterfly salmon tapir reindeer'.split(' ')
const homeTypes=words.home
const dietTypes=words.diet
const cycles=words.active
const kinds=records(species),lives=kinds.map(k=>k.life)
const profiles=lives.map((q,i)=>{
 const name=species[i],{party:[lo,hi],home,diet:food,active,roams:radius,form,response,territorial=false,habitat,tracks}=q
 const area=reserves.findIndex(r=>r[0]===q.reserve)
 assert(area>=0,name+' has no reserve "'+q.reserve+'"')
 assert(Number.isInteger(lo)&&Number.isInteger(hi)&&lo>0&&hi>=lo&&hi<=48,name)
 assert(homeTypes.includes(home)&&dietTypes.includes(food)&&cycles.includes(active),name)
 assert(radius>0&&radius<=24,name)
 assert(habitat.length>=20&&tracks.length>=18,name)
 const scale=i<27?baseScale[i]:wildlife[i-27][2]
 assert(scale>0&&scale<4&&forms.includes(form)&&responses.includes(response),name)
 assert.equal(form==='solo',hi===1,name)
 // `breathes` is only there for what lives in the water.
 const habitatType=q.breathes?'aquatic':home==='burrow'||home==='mound'?'underground':'surface',breath=q.breathes||'air'
 const lifeYears=Math.min(34,2+8*scale)
 return {area,lo,hi,home,food,active,radius,scale,form,response,territorial,habitat,tracks,habitatType,breath,lifeYears}
})
const inWater=i=>!!lives[i].breathes
// Temperament separates animals with the same diet and herd size. Each
// record may say how it departs from a default, set by social form, diet and response.
// escape: run, zigzag, freeze (tuck in or sit tight) or stand (face it).
// play: how often it romps. watch: how often it stops to look around.
// team: how strongly hunters gang up on one quarry. All 0 to 1. The engine
// varies them for every individual, and the young play more.
const escapes=words.escape
for(const [i,p] of profiles.entries()){
 const herd=['herd','colony','flock','family','school'].includes(p.form)
 const base={escape:'run',play:p.breath==='air'&&p.scale>.3?.12:0,watch:herd&&p.response!=='bold'?.3:.12,team:p.form==='pack'||p.form==='pride'?.6:0}
 for(const k of Object.keys(base))base[k]=lives[i][k]??base[k]
 assert(escapes.includes(base.escape),species[i])
 p.temper=base
}
// How ready a kind is to fight, 0 to 1. How it meets people gives a base and
// its record may correct it. Each individual then lies somewhere around that, and hunger or
// harm to its group raises it for a while. See fury in minds.h.
for(const [i,p] of profiles.entries())p.fierce=lives[i].fierce??
 +({shy:.08,curious:.16,bold:.45}[p.response]+(p.temper.escape==='stand'?.15:0)).toFixed(2)
// How readily a kind takes to a person, 0 to 1. Most kinds are at ease with
// someone they like. These few stay very afraid of people. See ease in minds.h.
for(const [i,p] of profiles.entries())p.trust=lives[i].trust??1
// Sex, growth, horns, rarity and caution. Every species is listed by the
// ways it departs from the defaults below. Source of truth for the rigs, the
// territories, the field guide and any game that scores an animal.
// names: male/female/young.
// size: how long a grown male is for each metre of a grown female.
// males: the share of animals that are male. Nobody is, of the snails.
// grow: the part of a life over which males grow. Females stop at .38.
// horn: kind, male length and female length in metres on a full-grown animal.
// points: the most tines a side of a full-grown antler carries.
// sack and udder: how much shows from behind and below, 0 to 1.
// group: how many keep company in the wild. Named reserves hold more.
// apart: typical metres between two groups in open country.
// wary: how far off it minds a walker, against the default of 1.
const hornTypes=words.horn
for(const [i,p] of profiles.entries()){
 const r={names:['male','female','young'],size:1,males:.5,grow:.38,horn:'none',maleHorn:0,femaleHorn:0,points:0,sack:0,udder:0,
  group:[p.lo,p.hi],apart:Math.round(120+260*Math.min(2,p.scale)),wary:p.response==='shy'?1.2:1}
 const {names,dimorphism:size,males,grow,horn,points,sack,udder,group,apart,wary}=lives[i]
 for(const [k,v] of Object.entries({names,size,males,grow,points,sack,udder,apart,wary}))if(v!==undefined)r[k]=v
 if(group)r.group=group.map(n=>Math.min(p.hi,n))
 if(horn){[r.horn,r.maleHorn=0,r.femaleHorn=0]=horn;assert(hornTypes.includes(r.horn),species[i])}
 // Removal keys are paged by the largest group of the original profile.
 assert(r.names.length===3&&r.group[0]>0&&r.group[1]>=r.group[0]&&r.group[1]<=p.hi,species[i]+' group')
 assert(r.size>.4&&r.size<1.6&&r.males<=1&&r.grow>=.38&&r.grow<=1&&r.points<=8&&r.apart>=60,species[i])
 // The size of the roster stays that of a typical animal.
 const share=Math.max(0,r.males)
 r.femaleSize=1/(1+share*(r.size-1));r.maleSize=r.size*r.femaleSize
 for(const key of ['femaleSize','maleSize'])r[key]=+r[key].toFixed(3)
 r.kg=kinds[i].kg??+(9*p.scale**3).toPrecision(2)
 p.sexes=r
}
// What a body can do follows from the body itself. A row is one kind of body:
// the rigs drawn with it, its shelf in the guide and its build. A build decides
// where a hit lands and which plan in things.js it has. Some rows add how it
// flies: free lives on the wing, short walks and takes off when it has to.
const bodyRows=`
eagle starling macaw owl toucan bird|Birds|bird|free
flamingo duck peacock|Birds|bird|short
penguin|Birds|bird
butterfly bee flutter dragonfly|Bugs|insect|free
beetle ant mantis spider scorpion snail|Bugs|insect
crocodile gator lizard gecko snake cobra|Reptiles|crawler
seaTurtle tortoise|Reptiles|shell
dragon|Reptiles|dragon|free
frog axolotl|Amphibians|beast
shark hammer whaleShark octopus ray fish spiny puff sword eel whale jelly squid crab dolphin salmon|Aquatic|swimmer
seal|Aquatic|beast
bear|Mammals|bear
deer elk bison fox wolf hare horse sheep boar elephant giraffe zebra lion camel ibex tapir reindeer dog cat panda cow goat alpaca pig hedgehog badger unicorn|Mammals|beast
`.trim().split('\n').map(r=>r.split('|'))
// Health and bite. The largest are worth more than their drawn size says: those
// with `giant` in their record. A salamander borrows the gecko's rig, so its
// record names its shelf.
// The first animals also have a size of their own as pets and spawn eggs, and
// a measured top speed in metres per second.
const tame=[1,1.16,1.4,.75,1,1.25,.5,1.5,.98,.84,1,.16,1,1,1,1,1,1,1,1,1,.5,.9,.26,1,1,1.35]
const paces=[6.6,6.15,4.1,5.65,6.8,4.6,5.85,7.75,5.25,4.45,7.6,1.1,6,3.5,5.35,6.85,7.2,5,2.8,4.8,5.45,6,5.7,1,3,4,6.2]
for(const [i,p] of profiles.entries()){
 const name=species[i],rig=bodyTypes[i]??wildlife[i-27][1],rows=bodyRows.filter(([rigs])=>rigs.split(' ').includes(rig))
 assert.equal(rows.length,1,name+' needs one body row for '+rig)
 const [,family,build,fly]=rows[0],big=!!lives[i].giant,size=p.scale
 Object.assign(p,{family:lives[i].shelf??family,build},fly&&{fly})
 if(lives[i].pet)p.pet=lives[i].pet
 p.hp=kinds[i].hp??(build==='bear'?155:big?206:build==='bird'?30:Math.max(14,Math.round(60*size)))
 p.bite=build==='bear'?29:big?34:Math.round(10+6*size)
 p.tame=tame[i]??size
 if(paces[i])p.pace=paces[i]
}
// How high and how a bird flies: lowest and highest cruise in metres above its
// home, pace in m/s, half the width of its rounds in metres, seconds in the air
// and on the ground, and the style. soar: circles on still wings in rising air.
// cloud: a swirling flock. line: together, each behind and beside another.
// Waterfowl swim and walk between their flights, see grown and shore there.
// Every other animal with wings stays close to the ground, as in minds.h.
const wingStyles=words.wings.style
for(const [i,p] of profiles.entries()){
 const w=lives[i].wings
 if(!w)continue
 const {low,high,pace,loop,aloft,rest,style}=w
 assert(p.fly&&wingStyles.includes(style)&&low>0&&high>=low&&pace>0&&loop>0&&aloft>0&&rest>0,species[i])
 p.wings={low,high,pace,loop,aloft,rest,style}
}
// One food web drives both prey selection and danger recognition. A hunter
// takes the groups that its record `hunts`, if they weigh what it can bring
// down: `quarry` in kilograms, or else what follows from its own weight and
// whether it hunts together. Another hunter must be clearly lighter, so no two
// kinds hunt each other. A kind without a group is hunted by nobody.
const together=['pack','pride','coalition','colony']
for(const [i,p] of profiles.entries()){
 const {kg}=p.sexes,[least,most]=lives[i].quarry??[kg<20?0:.05*kg,kg*(together.includes(p.form)?8:1.3)]
 p.prey=profiles.flatMap((q,j)=>{
  if(i===j||!kinds[i].hunts?.includes(kinds[j].group)||inWater(j)&&!inWater(i)&&p.food!=='fish')return []
  const other=q.sexes.kg
  return other>=least&&other<=most&&(!kinds[j].hunts||other<.6*kg)?[j]:[]
 })
 assert(!!kinds[i].hunts===['hunt','fish'].includes(p.food)&&(!kinds[i].hunts||p.prey.length),species[i]+' needs groups to hunt, and only a hunter does')
}
// What each kind finds to eat apart from prey: on the ground | from bushes and
// trees | fallen under them. A dash is nothing. Aquatic feeders have one word.
for(const [i,p] of profiles.entries()){
 const menu=lives[i].menu??[],plants=['graze','browse','forage'].includes(p.food)
 const land=menu.length===3
 assert(!land||plants,species[i])
 assert(!plants||land||menu.length===1&&inWater(i),species[i]+' needs a menu')
 // Names for the engine's meals: grass, leaves, seeds and food in the water.
 p.meals=land?[...menu]:p.food==='nectar'?['nectar']:menu.length?menu:['fish']
 const catches=p.food==='hunt'?[...new Set(p.prey.map(j=>kinds[j].group==='bug'?'insects':kinds[j].group==='jelly'?'jellyfish':inWater(j)?'fish':'meat'))]:[]
 if(p.food==='hunt')p.meals=[]
 p.eats=p.food==='hunt'?catches.sort((a,b)=>p.prey.length&&(b==='meat')-(a==='meat')):p.meals.filter(Boolean)
 assert(p.eats.length,species[i])
 // Bits: ground, leaves, fallen, and whether the ground food is a plant.
 p.menu=land?p.meals.reduce((n,w,j)=>n|(w?1<<j:0),0)|(/grass|lichen|roots/.test(p.meals[0])?8:0):plants?15:0
}
for(const [i,p] of profiles.entries())p.predators=profiles.flatMap((q,j)=>q.prey.includes(i)?[j]:[])
// What gives an animal away: its voice, its feet and what it leaves behind.
// Every kind with any of them has one row, and wild-voices.js, wild-calls.js
// and tracks.js do the rest for all of them.
// voice hz reach often when alarm: which voice, how high a typical grown animal
// sounds, how many metres it carries, calls an hour from one group, and the
// hours it keeps. The alarm is the voice of fright and anger.
// foot shape cm: length of a typical print. scat: the shape of its droppings.
const voices=words.calls.call
const feet=words.foot.shape
const scats=words.scat
for(const [i,p] of profiles.entries()){
 const {calls,foot,scat}=lives[i]
 p.voice=calls??null;p.foot=null;p.scat=scat??null
 if(calls)assert(voices.includes(calls.call)&&voices.includes(calls.alarm)&&cycles.includes(calls.when)&&calls.hz>20&&calls.reach>0&&calls.often>0,species[i])
 if(foot){
  // Metres between two prints at a walk, one foot after the other. Those that
  // come and go by air leave prints only where they stand: `flies`.
  const {flies,...print}=foot
  p.foot={...print,stride:+Math.max(.05,.2*p.sexes.kg**.25).toFixed(3),...flies&&{flies}}
  assert(feet.includes(foot.shape)&&foot.cm>0,species[i])
 }
 assert(!scat||scats.includes(scat),species[i])
}
// How fast each kind goes in metres a second: at an easy walk, or cruising for
// one that swims, and flat out. Real animals set the order and the walk. Flat
// out is about six tenths of the real thing, so a chase stays within sight.
// Whatever flies by itself has `wings` in its record instead. Read by source/gaits.h.
for(const [i,p] of profiles.entries()){
 const {walk,run}=lives[i]
 p.gait=walk?{walk,run}:null
 assert(p.gait?p.gait.walk>0&&p.gait.run>p.gait.walk&&p.gait.run<=20:p.fly,species[i]+' needs a walk and a run')
}
function output(path,content){
 if(process.argv.includes('--check')){
  assert(readFileSync(path,'utf8')===content,path+' is out of date. Run node source/ecology.mjs')
 }else writeFileSync(path,content)
}
const banner='// Generated by node source/ecology.mjs\n'
output('public/lives.js',banner+'const lifeProfiles=[\n'+profiles.map((p,i)=>' '+JSON.stringify(p)+', // '+species[i]).join('\n')+'\n]\n')
const lines=profiles.map(({area,lo,hi,home,food,active,radius,scale,form,response,territorial,habitatType,breath,lifeYears,prey,temper,sexes,menu,fierce,trust,wings,gait},i)=>
 ' {'+[area,lo,hi,home,food,active,radius.toFixed(1)+'f',scale.toFixed(3)+'f','Form::'+form,'Response::'+response,territorial,habitatType==='aquatic',breath==='air',lifeYears.toFixed(4)+'f',
  '{'+Array.from({length:Math.ceil(profiles.length/32)},(_,word)=>'0x'+(prey.reduce((bits,t)=>t>>>5===word?bits|1<<(t%32):bits,0)>>>0).toString(16)+'u').join(',')+'}','Escape::'+temper.escape,...[temper.play,temper.watch,temper.team].map(v=>v.toFixed(2)+'f'),
  '{'+[sexes.males,sexes.maleSize,sexes.femaleSize,sexes.grow].map(v=>v.toFixed(3)+'f')+',Horn::'+sexes.horn+','+[sexes.maleHorn,sexes.femaleHorn].map(v=>v.toFixed(2)+'f')+','+sexes.points+','+[sexes.sack,sexes.udder].map(v=>v.toFixed(2)+'f')+','+sexes.kg.toPrecision(4)+'}',
  ...sexes.group,sexes.apart.toFixed(1)+'f',sexes.wary.toFixed(2)+'f',menu,fierce.toFixed(2)+'f',trust.toFixed(2)+'f',...[gait?.walk||0,gait?.run||0].map(v=>v.toFixed(3)+'f'),
  '{'+(wings?[wings.low,wings.high,wings.pace,wings.loop,wings.aloft,wings.rest].map(v=>v.toFixed(1)+'f').join(',')+',Wings::'+wings.style:'')+'}'].join(',')+'}, // '+species[i])
output('source/lives.h',banner+`#pragma once
namespace lives {
enum Home{${homeTypes}};
enum Diet{${dietTypes}};
enum Active{${cycles}};
enum class Form{${forms}};
enum class Response{${responses}};
enum class Escape{${escapes}};
enum class Horn{${hornTypes}};
// Share of males, full size of each sex, how long males grow, headgear, weight.
struct Sexes{float males,male,female,grow; Horn horn; float maleHorn,femaleHorn; int points; float sack,udder,kg;};
// How a bird travels. See wings in docs/casts.md and skyways.h.
struct Wings{enum Style{${wingStyles}}; float low,high,pace,loop,aloft,rest; Style style;};
struct Profile{int area,lo,hi; Home home; Diet food; Active active; float radius,scale; Form form; Response response; bool territorial,aquatic,airBreather; float lifeYears; unsigned prey[${Math.ceil(profiles.length/32)}]; Escape escape; float play,watch,team; Sexes sexes; int few,many; float apart,wary; int menu; float fierce,trust,walk,run; Wings wings;};
inline Profile all[]={
${lines.join('\n')}
};
}
`)
const path='docs/zookeeper.md',marker='<!-- generated roster -->'
const guide=readFileSync(path,'utf8')
assert(guide.includes(marker))
const table=profiles.map(({area,lo,hi,home,food,active,radius,scale,form,response,territorial},i)=>{
 const group=lo===hi?hi:lo+'–'+hi
 const {habitat,tracks}=profiles[i]
 const art=bodyTypes[i]??wildlife[i-27][1]
 const tile=String.fromCharCode(65+Math.floor(i/12))+(i%12+1)
 return '| '+[i,species[i],reserves[area][0],home,food,active,form+' '+group,response+(territorial?', territorial':''),radius,scale,art+' '+tile,habitat,tracks].join(' | ')+' |'
})
output(path,guide.split(marker)[0]+marker+'\n\n'+[
 '| ID | Animal | Reserve | Home | Diet | Active | Social group | Response | Radius (m) | Scale | Rig and tile | Habitat and route | Tracks or signs |',
 '|---:|---|---|---|---|---|---|---|---:|---:|---|---|---|',...table,''
].join('\n'))
console.log('Checked',profiles.length,'profiles across',new Set(profiles.map(p=>p.area)).size,'reserves.')
