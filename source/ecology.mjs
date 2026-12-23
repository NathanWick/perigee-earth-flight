// Generate both representations together with `node source/ecology.mjs`.
// Each entry describes a typical encounter, not population/census limits.
// The last column scales a foraging route to the playable landscape (metres).
// "dawn" includes dusk. "any" means activity can occur throughout the day.
// The reserve is a habitat analogue in this fictional world, not a native range.
//
// References for social and shelter patterns include
// https://www.nps.gov/yell/learn/nature/wolf.htm
// https://animals.sandiegozoo.org/animals/meerkat
// https://www.montereybayaquarium.org/visit/exhibits/giant-pacific-octopus/
// https://www.fisheries.noaa.gov/species/killer-whale
// https://adminzoonooz.sandiegozoo.org/story-hub/zoonooz/family-matters
import assert from 'node:assert/strict'
import {fieldNotes} from './field-notes.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const {species,wildlife}=Function(readFileSync('public/wild.js','utf8')+';return {species,wildlife}')()
const reserves=Function(readFileSync('public/reserves.js','utf8').split('function reservePoint')[0]+';return reserves')()
const baseScale=[1,1.19,1.55,.8,1,1.34,.54,1.42,.97,.87,1,.115,1,1.7,1.58,1.36,1.24,1.03,1.45,1.61,1.13,.4,.68,.119,1,1.22,1.36]
const forms='solo pair herd pack pod pride colony school flock family sounder coalition bloom gathering'.split(' ')
const responses=['shy','curious','bold']
const bodyTypes='deer elk bison fox wolf bear hare horse sheep boar eagle butterfly dolphin elephant giraffe zebra lion flamingo crocodile camel ibex starling macaw butterfly salmon tapir reindeer'.split(' ')
const homeTypes='den burrow nest roost hive mound lodge bed reed reef shoal range rock flower ice'.split(' ')
const dietTypes='graze browse hunt forage fish nectar filter scavenge'.split(' ')
const cycles='day night dawn any'.split(' ')
// Name | reserve min max shelter diet activity radius social response [territorial]
// Social describes an encounter. A gathering may be temporary or passive.
// Response denotes eligibility for a rare approach or defensive charge.
const rows=`
Red deer|0 4 13 bed graze dawn 13 herd shy
Elk|6 5 18 bed graze dawn 16 herd shy
Bison|5 12 38 bed graze day 19 herd bold territorial
Red fox|6 1 1 den hunt dawn 10 solo curious
Grey wolf|4 4 12 den hunt dawn 22 pack bold territorial
Brown bear|6 1 1 den forage any 14 solo bold
Hare|5 1 1 bed graze dawn 6 solo curious
Wild horse|5 4 12 bed graze day 19 herd curious
Mountain sheep|1 4 14 rock graze day 11 herd curious territorial
Boar|6 3 10 bed forage night 11 sounder bold territorial
Eagle|0 1 2 nest fish day 22 pair shy
Butterfly|0 1 5 flower nectar day 3 gathering shy
Dolphin|9 4 12 range fish any 21 pod shy
Elephant|3 8 15 range browse any 19 herd curious
Giraffe|3 3 12 range browse day 16 herd shy
Zebra|3 5 12 bed graze day 18 herd curious
Lion|3 5 16 den hunt night 19 pride bold territorial
Flamingo|2 20 48 reed filter any 9 colony shy
Crocodile|2 1 1 reed hunt night 8 solo bold
Dromedary|7 4 13 range browse day 19 herd shy
Ibex|1 4 16 rock browse day 10 herd shy territorial
Starling|5 3 9 roost forage day 17 flock shy
Scarlet macaw|8 2 6 nest forage day 16 flock shy
Monarch|6 8 32 flower nectar day 7 gathering shy
Salmon|1 6 20 shoal forage any 10 school shy
Tapir|8 1 1 bed browse night 8 solo curious
Aurora reindeer|4 1 1 ice graze dawn 9 solo shy
Great white shark|9 1 1 range hunt any 24 solo shy
Hammerhead shark|9 5 18 range hunt day 17 school shy
Whale shark|9 1 1 range filter any 20 solo shy
Blacktip reef shark|9 2 6 reef fish dawn 11 school shy
Giant Pacific octopus|9 1 1 rock hunt night 3 solo shy
Blue-ringed octopus|9 1 1 reef hunt night 2 solo shy
Manta ray|9 1 4 reef filter day 14 gathering shy
Spotted stingray|9 1 3 shoal forage any 8 gathering shy
Clownfish|9 2 5 reef forage day 1.8 family shy
Blue tang|9 4 12 reef graze day 5 school shy
Butterflyfish|9 2 2 reef forage day 3 pair shy
Lionfish|9 1 1 reef fish dawn 4 solo shy
Pufferfish|9 1 1 reef forage day 4 solo shy
Swordfish|9 1 1 range fish night 21 solo shy
Barracuda|9 1 1 reef fish day 13 solo shy
Koi|2 3 9 shoal forage day 5 school shy
Rainbow trout|1 1 3 shoal hunt dawn 5 gathering shy
Piranha|8 6 20 shoal hunt day 5 school shy
Catfish|2 1 3 shoal scavenge night 5 gathering shy
Moray eel|9 1 1 reef fish night 3 solo shy
Electric eel|8 1 1 reed fish night 5 solo shy
Orca|9 3 10 range hunt any 22 pod shy
Humpback whale|9 1 3 range filter any 23 pod shy
Beluga|9 5 12 shoal fish any 17 pod shy
Moon jellyfish|9 8 28 shoal filter any 5 bloom shy
Sea nettle|9 3 13 shoal hunt any 5 bloom shy
Reef squid|9 4 15 reef hunt dawn 7 school shy
Cuttlefish|9 1 1 shoal hunt night 5 solo shy
Red king crab|9 3 12 rock scavenge any 5 gathering shy
Blue crab|2 1 3 reed scavenge night 4 gathering shy
Green sea turtle|9 1 1 reef graze day 11 solo shy
Leatherback turtle|9 1 1 range hunt any 22 solo shy
Galápagos tortoise|5 1 2 bed graze day 5 pair shy
Box turtle|0 1 1 bed forage day 3 solo shy
King cobra|8 1 1 den hunt day 7 solo shy
Western rattlesnake|1 1 1 rock hunt dawn 4 solo shy
Emerald tree boa|8 1 1 roost hunt night 3 solo shy
Corn snake|5 1 1 burrow hunt dawn 4 solo shy
Green anaconda|2 1 1 reed hunt night 7 solo shy
Gila monster|1 1 1 burrow forage dawn 3 solo shy
Leopard gecko|7 1 1 rock hunt dawn 2 solo shy
Crested gecko|8 1 1 roost forage night 2 solo shy
Green iguana|8 1 1 roost browse day 5 solo shy
Panther chameleon|8 1 1 roost hunt day 2 solo shy
Komodo dragon|3 1 1 burrow scavenge day 9 solo shy
Bearded dragon|7 1 1 rock forage day 3 solo shy
American alligator|2 1 1 reed hunt night 8 solo bold
Dart frog|8 1 2 bed hunt day 2 pair shy
Red-eyed tree frog|8 1 3 roost hunt night 2 gathering shy
Bullfrog|2 1 1 reed hunt night 3 solo shy
Axolotl|2 1 1 reed hunt night 2 solo shy
Fire salamander|6 1 1 rock hunt night 2 solo shy
Honeybee|0 8 22 hive nectar day 8 colony shy
Bumblebee|6 3 7 burrow nectar day 7 colony shy
Hornet|3 3 8 hive hunt day 6 colony shy
Blue morpho|8 1 4 flower forage day 4 gathering shy
Luna moth|6 1 1 roost forage night 4 solo shy
Swallowtail|0 1 4 flower nectar day 5 gathering shy
Emperor dragonfly|2 1 1 reed hunt day 6 solo shy
Scarlet dragonfly|8 1 2 reed hunt day 4 pair shy
Seven-spot ladybird|0 1 5 flower hunt day 1.5 gathering shy
Hercules beetle|8 1 1 roost forage night 2 solo shy
Jewel beetle|6 1 3 roost browse day 2 gathering shy
Carpenter ant|5 8 23 mound forage night 3 colony shy
Fire ant|3 12 32 mound forage any 3 colony shy
Praying mantis|6 1 1 flower hunt day 1.4 solo shy
Grasshopper|5 2 9 bed graze day 2 gathering shy
Tarantula|1 1 1 burrow hunt night 2 solo shy
Jumping spider|6 1 1 flower hunt day 1.2 solo shy
Black widow|1 1 1 rock hunt night 1 solo shy
Bark scorpion|1 1 1 rock hunt night 2 solo shy
Emperor scorpion|8 1 5 burrow hunt night 2 gathering shy
Garden snail|0 1 5 bed graze night 1 gathering shy
Siberian husky|4 2 7 lodge forage day 10 pack curious
Golden retriever|0 1 2 lodge forage day 7 pair curious
Border collie|5 1 2 lodge forage day 12 pair curious
Corgi|0 1 2 lodge forage day 7 pair curious
Tabby cat|0 1 1 lodge hunt dawn 5 solo curious
Tuxedo cat|0 1 1 lodge hunt dawn 6 solo curious
Siamese cat|0 1 1 lodge hunt dawn 5 solo curious
Snow leopard|4 1 1 rock hunt dawn 14 solo bold
Bengal tiger|8 1 1 den hunt night 18 solo bold
Jaguar|8 1 1 den hunt dawn 16 solo bold
Cheetah|3 1 3 bed hunt day 17 coalition shy
Red panda|6 1 1 roost browse dawn 5 solo curious
Giant panda|6 1 1 den browse any 6 solo shy
Raccoon|6 1 2 den forage night 6 pair curious
Polar bear|4 1 1 ice hunt any 18 solo bold
Black bear|6 1 1 den forage dawn 10 solo bold
Highland cow|5 5 16 bed graze day 10 herd curious
Holstein cow|5 7 22 bed graze day 10 herd curious
Mountain goat|1 3 10 rock graze day 9 herd curious territorial
Alpaca|5 4 12 bed graze day 9 herd curious
Llama|1 3 9 bed graze day 9 herd curious
Pig|5 3 10 lodge forage day 6 sounder curious
Hedgehog|0 1 1 burrow forage night 3 solo curious
Emperor penguin|4 18 48 ice fish any 9 colony shy
Mallard duck|2 3 7 reed forage day 6 flock shy
Mute swan|2 2 2 reed graze day 8 pair shy
Barn owl|6 1 2 roost hunt night 13 pair shy
Snowy owl|4 1 1 rock hunt any 14 solo shy
Toucan|8 3 8 nest forage day 9 flock shy
Kingfisher|2 1 1 burrow fish day 8 solo shy
Hummingbird|8 1 1 nest nectar day 6 solo shy
Puffin|4 4 9 burrow fish day 11 colony shy
Peacock|3 3 7 roost forage day 7 flock shy
Harbor seal|9 3 12 rock fish any 10 colony shy
Walrus|4 9 25 ice forage any 10 herd shy
Fennec fox|7 2 6 burrow hunt night 6 family curious
Meerkat|7 8 24 burrow forage day 7 family curious
American badger|5 1 1 burrow hunt night 11 solo shy territorial
Unicorn|6 2 4 bed graze dawn 16 herd curious
Dragon|1 1 1 nest hunt day 24 solo bold territorial
Blue whale|9 1 1 range filter any 24 solo shy
Giant squid|9 1 1 range hunt night 18 solo shy
Goblin shark|9 1 1 range hunt any 13 solo shy
Megalodon|9 1 1 range hunt any 23 solo bold territorial
`.trim().split('\n')
assert.equal(rows.length,species.length)
assert.equal(fieldNotes.length,species.length)
// Movement and respiration are independent. Turtles and cetaceans
// live in water but must surface. Burrow dwellers still need air.
const divers=new Set([12,48,49,50,57,58,140])
const swimmers=new Set([12,24,77,...Array.from({length:32},(_,i)=>27+i),140,141,142,143])
const profiles=rows.map((line,i)=>{
 const [name,data]=line.split('|')
 assert.equal(name,species[i])
 const [a,l,h,home,food,active,r,form,response,territory,...extra]=data.split(/\s+/)
 const area=+a,lo=+l,hi=+h,radius=+r
 assert(Number.isInteger(area)&&area>=0&&area<10,name)
 assert(Number.isInteger(lo)&&Number.isInteger(hi)&&lo>0&&hi>=lo&&hi<=48,name)
 assert(homeTypes.includes(home)&&dietTypes.includes(food)&&cycles.includes(active),name)
 assert(radius>0&&radius<=24,name)
 const [animal,habitat,tracks,...other]=fieldNotes[i]
 assert.equal(animal,name)
 assert(habitat.length>=20&&tracks.length>=18&&!other.length,name)
 const scale=i<27?baseScale[i]:wildlife[i-27][2]
 assert(scale>0&&scale<4&&forms.includes(form)&&responses.includes(response),name)
 assert.equal(form==='solo',hi===1,name)
 assert(!extra.length&&(!territory||territory==='territorial'),name)
 const aquatic=swimmers.has(i),breath=aquatic&&!divers.has(i)?'water':'air'
 const habitatType=aquatic?'aquatic':home==='burrow'||home==='mound'?'underground':'surface'
 const lifeYears=Math.min(34,2+8*scale)
 return {area,lo,hi,home,food,active,radius,scale,form,response,territorial:!!territory,habitat,tracks,habitatType,breath,lifeYears}

})
// Temperament separates animals with the same diet and herd size. Each
// line lists exceptions to a default from social form, diet and response.
// escape: run, zigzag, freeze (tuck in or sit tight) or stand (face it).
// play: how often it romps. watch: how often it stops to look around.
// team: how strongly hunters gang up on one quarry. All 0 to 1. The engine
// varies them for every individual, and the young play more.
const escapes=['run','zigzag','freeze','stand']
const temperRows=`
Bison|stand
Grey wolf|run play .4 team 1
Brown bear|stand play .25
Hare|zigzag watch .6
Wild horse|run play .4
Mountain sheep|run play .3 watch .45
Boar|stand
Elephant|stand play .4
Zebra|run play .3 watch .4
Lion|stand play .35 team .8
Ibex|run play .3 watch .45
Garden snail|freeze
Galápagos tortoise|freeze
Box turtle|freeze
Hedgehog|freeze
Red panda|run play .5
Giant panda|freeze play .6
Polar bear|stand play .2
Black bear|run play .35
Highland cow|stand
Mountain goat|run play .5 watch .4
Siberian husky|run play .8 team .7
Golden retriever|run play .9
Border collie|run play .8 watch .5
Corgi|run play .8
Tabby cat|zigzag play .5
Tuxedo cat|zigzag play .5
Siamese cat|zigzag play .6 watch .4
Cheetah|run play .3 watch .5 team .6
Raccoon|run play .5
Pig|zigzag play .4
Harbor seal|run play .4
Walrus|stand
Fennec fox|zigzag play .6 watch .5
Meerkat|zigzag play .6 watch .9
American badger|stand
Unicorn|run play .5
`.trim().split('\n').map(line=>line.split('|'))
for(const [i,p] of profiles.entries()){
 const herd=['herd','colony','flock','family','school'].includes(p.form)
 const base={escape:'run',play:p.breath==='air'&&p.scale>.3?.12:0,watch:herd&&p.response!=='bold'?.3:.12,team:p.form==='pack'||p.form==='pride'?.6:0}
 const row=temperRows.find(([name])=>name===species[i])
 if(row){
  const [escape,...rest]=row[1].split(' ')
  assert(escapes.includes(escape)&&rest.length%2===0,row[0])
  base.escape=escape
  for(let j=0;j<rest.length;j+=2){
   assert(['play','watch','team'].includes(rest[j])&&+rest[j+1]>=0&&+rest[j+1]<=1,row[0])
   base[rest[j]]=+rest[j+1]
  }
 }
 p.temper=base
}
for(const [name] of temperRows)assert(species.includes(name),name)
// One food web drives both prey selection and danger recognition.
const prey={
 3:[6,122],4:[0,1,2,6,8,9,26,119],16:[0,1,2,9,14,15,19,119,120],18:[17,124,125],
 65:[6,25,113,121,124,125],32:[35,56],44:[42,43],54:[35,36,56],
 27:[34,35,36,37,38,39,40,41,42,43,133],107:[8,20,118],108:[25,9,0]
}
prey[110]=[0,1,6,15,119,120];prey[73]=prey[18];prey[109]=prey[108]
for(const i of [28,30,48])prey[i]=prey[27]
for(const [i,p] of profiles.entries()){
 p.prey=prey[i]??profiles.flatMap((q,j)=>{
  if(i===j)return []
  if(p.food==='fish')return [24,35,36,37,42,43].includes(j)?[j]:[]
  if(p.food!=='hunt'||swimmers.has(i)!==swimmers.has(j))return []
  const ratio=q.scale/p.scale
  return ratio>.08&&ratio<.73&&q.food!=='hunt'?[j]:[]
 })
}
for(const [i,p] of profiles.entries())p.predators=profiles.flatMap((q,j)=>q.prey.includes(i)?[j]:[])
function output(path,content){
 if(process.argv.includes('--check')){
  assert(readFileSync(path,'utf8')===content,path+' is out of date. Run node source/ecology.mjs')
 }else writeFileSync(path,content)
}
const banner='// Generated by node source/ecology.mjs\n'
output('public/lives.js',banner+'const lifeProfiles=[\n'+profiles.map((p,i)=>' '+JSON.stringify(p)+', // '+species[i]).join('\n')+'\n]\n')
const lines=profiles.map(({area,lo,hi,home,food,active,radius,scale,form,response,territorial,habitatType,breath,lifeYears,prey,temper},i)=>
 ' {'+[area,lo,hi,home,food,active,radius.toFixed(1)+'f',scale.toFixed(3)+'f','Form::'+form,'Response::'+response,territorial,habitatType==='aquatic',breath==='air',lifeYears.toFixed(4)+'f',
  '{'+Array.from({length:Math.ceil(profiles.length/32)},(_,word)=>'0x'+(prey.reduce((bits,t)=>t>>>5===word?bits|1<<(t%32):bits,0)>>>0).toString(16)+'u').join(',')+'}','Escape::'+temper.escape,...[temper.play,temper.watch,temper.team].map(v=>v.toFixed(2)+'f')].join(',')+'}, // '+species[i])
output('source/lives.h',banner+`#pragma once
namespace lives {
enum Home{${homeTypes}};
enum Diet{${dietTypes}};
enum Active{${cycles}};
enum class Form{${forms}};
enum class Response{${responses}};
enum class Escape{${escapes}};
struct Profile{int area,lo,hi; Home home; Diet food; Active active; float radius,scale; Form form; Response response; bool territorial,aquatic,airBreather; float lifeYears; unsigned prey[${Math.ceil(profiles.length/32)}]; Escape escape; float play,watch,team;};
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
