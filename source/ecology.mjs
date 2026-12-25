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
Seven-spot ladybird|0 1 5 flower forage day 1.5 gathering shy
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
// How ready a kind is to fight, 0 to 1. Its nature gives a base and these rows
// correct it. Each individual then lies somewhere around that, and hunger or
// harm to its group raises it for a while. See fury in minds.h.
const fierceRows=`
Lion .58
Grey wolf .5
Bison .55
Brown bear .6
Polar bear .8
Black bear .4
Boar .62
Elephant .5
Elk .28
Wild horse .22
Crocodile .75
American alligator .65
King cobra .5
Bengal tiger .6
Jaguar .5
Snow leopard .3
Cheetah .25
Hornet .7
American badger .6
Mute swan .45
Highland cow .28
Holstein cow .15
Walrus .5
Siberian husky .3
Golden retriever .08
Corgi .15
Great white shark .7
Orca .5
Dragon .9
Unicorn .2
`.trim().split('\n').map(line=>[line.slice(0,line.lastIndexOf(' ')),+line.slice(line.lastIndexOf(' ')+1)])
for(const [name,v] of fierceRows)assert(species.includes(name)&&v>=0&&v<=1,name)
for(const [i,p] of profiles.entries())p.fierce=fierceRows.find(([name])=>name===species[i])?.[1]??
 +({shy:.08,curious:.16,bold:.45}[p.response]+(p.temper.escape==='stand'?.15:0)).toFixed(2)
// How readily a kind takes to a person, 0 to 1. Most kinds are at ease with
// someone they like. These few stay very afraid of people. See ease in minds.h.
const trustRows=`
Red fox .3
Hare .2
Snow leopard .1
Jaguar .3
Fennec fox .3
Meerkat .35
Ibex .35
Tapir .35
American badger .35
Snowy owl .2
Kingfisher .2
Starling .3
`.trim().split('\n').map(line=>[line.slice(0,line.lastIndexOf(' ')),+line.slice(line.lastIndexOf(' ')+1)])
for(const [name,v] of trustRows)assert(species.includes(name)&&v>=0&&v<=1,name)
for(const [i,p] of profiles.entries())p.trust=trustRows.find(([name])=>name===species[i])?.[1]??1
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
const hornTypes='none antler rack ram ibex cow goat tusk ivory ossicone'.split(' ')
const sexRows=`
Red deer|names stag/hind/calf size 1.2 males .34 grow .72 horn antler .82 0 points 7 sack .7 udder .3 group 1 5 apart 400 wary 2.4
Elk|names bull/cow/calf size 1.14 males .32 grow .72 horn antler 1.12 0 points 7 sack .7 udder .3 group 1 7 apart 560 wary 2.3
Bison|names bull/cow/calf size 1.2 males .4 grow .7 horn cow .5 .36 sack .9 udder .4 group 3 14 apart 950 wary 1.2
Red fox|names dog/vixen/cub size 1.06 sack .3 apart 460 wary 2.2
Grey wolf|names male/female/pup size 1.08 sack .4 group 2 7 apart 1500 wary 2.2
Brown bear|names boar/sow/cub size 1.22 grow .7 sack .3 apart 1400 wary 1.2
Hare|names buck/doe/leveret size .97 apart 230 wary 1.5
Wild horse|names stallion/mare/foal size 1.04 males .3 grow .5 sack .8 udder .35 group 2 8 apart 900 wary 2
Mountain sheep|names ram/ewe/lamb size 1.18 males .42 grow .75 horn ram .95 .26 sack 1 udder .4 group 2 8 apart 620 wary 2.3
Boar|names boar/sow/piglet size 1.14 males .35 grow .7 horn tusk .2 .05 sack .9 udder .35 group 1 7 apart 560 wary 1.8
Eagle|names male/female/eaglet size .88 group 1 2 apart 800
Butterfly|size .95 apart 110
Dolphin|names bull/cow/calf size 1.04 group 3 12 apart 700
Elephant|names bull/cow/calf size 1.24 males .3 grow .9 horn ivory 1.7 .9 udder .2 group 4 12 apart 1100
Giraffe|names bull/cow/calf size 1.15 males .4 grow .65 horn ossicone .2 .14 sack .6 udder .3 group 2 8 apart 800 wary 1.6
Zebra|names stallion/mare/foal size 1.04 males .3 grow .45 sack .7 udder .3 group 3 12 apart 500 wary 1.8
Lion|names lion/lioness/cub size 1.16 males .26 grow .55 sack .8 group 2 9 apart 1300
Flamingo|size 1.09 group 12 40 apart 500 wary 1.4
Crocodile|names bull/cow/hatchling size 1.25 grow .9 apart 420
Dromedary|names bull/cow/calf size 1.09 males .3 grow .5 sack .6 udder .5 group 2 10 apart 800
Ibex|names buck/doe/kid size 1.25 males .42 grow .9 horn ibex 1.05 .28 sack .8 udder .3 group 2 8 apart 620 wary 2.4
Starling|group 3 9 apart 260
Scarlet macaw|names cock/hen/chick group 2 5 apart 420
Monarch|size 1.05 apart 160
Salmon|names buck/hen/smolt size 1.04 apart 220
Tapir|names bull/cow/calf size .96 apart 700 wary 1.7 sack .2
Aurora reindeer|names bull/cow/calf size 1.16 grow .72 horn rack 1.1 .42 points 8 sack .5 udder .25 apart 1500
Great white shark|names male/female/pup size .8 apart 1600
Hammerhead shark|names male/female/pup size .82 apart 1100
Whale shark|names male/female/pup size .85 apart 2000
Blacktip reef shark|names male/female/pup size .92 apart 420
Giant Pacific octopus|size .95 apart 420
Blue-ringed octopus|size .8 apart 260
Manta ray|size .85 apart 700
Spotted stingray|size .85 apart 320
Clownfish|size .7 males .7 apart 110
Swordfish|size .75 apart 1200
Barracuda|size .9 apart 420
Koi|names male/female/fry size .92 apart 200
Rainbow trout|names buck/hen/fry size 1.04 apart 200
Moray eel|size 1.1 apart 260
Orca|names bull/cow/calf size 1.18 males .4 grow .7 apart 1500
Humpback whale|names bull/cow/calf size .95 apart 1900
Beluga|names bull/cow/calf size 1.2 grow .6 apart 1100
Red king crab|size 1.15 apart 260
Blue crab|names jimmy/sook/juvenile size 1.12 apart 160
Green sea turtle|names male/female/hatchling size .94 apart 500
Leatherback turtle|names male/female/hatchling apart 1500
Galápagos tortoise|names male/female/hatchling size 1.28 grow .8 apart 300
Box turtle|names male/female/hatchling size 1.05 apart 300
King cobra|names male/female/hatchling size 1.2 grow .7 apart 700
Western rattlesnake|names male/female/snakelet size 1.12 apart 400
Emerald tree boa|size .9 apart 420
Corn snake|size 1.08 apart 360
Green anaconda|names male/female/snakelet size .62 apart 600
Gila monster|size 1.05 apart 420
Green iguana|names male/female/hatchling size 1.15 grow .7 apart 220
Panther chameleon|size 1.4 grow .6 apart 220
Komodo dragon|names male/female/hatchling size 1.25 grow .85 apart 700
Bearded dragon|size 1.08 apart 260
American alligator|names bull/cow/hatchling size 1.28 grow .9 apart 420
Dart frog|size .92 apart 90
Red-eyed tree frog|size .72 apart 90
Bullfrog|names male/female/froglet size .93 apart 140
Honeybee|names drone/worker/larva size 1.15 males .04
Bumblebee|names drone/worker/larva males .08
Hornet|names drone/worker/larva males .08
Hercules beetle|size 1.5
Carpenter ant|names drone/worker/larva males 0
Fire ant|names drone/worker/larva males 0
Praying mantis|names male/female/nymph size .78
Grasshopper|names male/female/nymph size .8
Tarantula|names male/female/spiderling size .88 apart 160
Jumping spider|names male/female/spiderling size .82
Black widow|names male/female/spiderling size .5 apart 140
Bark scorpion|size .9 apart 160
Emperor scorpion|size .93 apart 160
Garden snail|names snail/snail/young snail males -1
Siberian husky|names male/female/pup size 1.07 sack .5
Golden retriever|names male/female/pup size 1.06 sack .5
Border collie|names male/female/pup size 1.06 sack .5
Corgi|names male/female/pup size 1.05 sack .4
Tabby cat|names tom/queen/kitten size 1.09 sack .4
Tuxedo cat|names tom/queen/kitten size 1.09 sack .4
Siamese cat|names tom/queen/kitten size 1.09 sack .4
Snow leopard|names male/female/cub size 1.12 grow .5 sack .5 apart 2600 wary 2.6
Bengal tiger|names tiger/tigress/cub size 1.18 grow .55 sack .6 apart 2200 wary 1.6
Jaguar|names male/female/cub size 1.14 grow .5 sack .6 apart 1900 wary 1.8
Cheetah|names male/female/cub size 1.07 sack .5 group 1 3 apart 1500 wary 1.6
Red panda|names male/female/cub sack .2 apart 700 wary 1.6
Giant panda|names boar/sow/cub size 1.1 grow .5 sack .2 apart 900
Raccoon|names boar/sow/kit size 1.09 sack .2 group 1 3 apart 380 wary 1.4
Polar bear|names boar/sow/cub size 1.27 grow .75 sack .2 apart 1900
Black bear|names boar/sow/cub size 1.2 grow .7 sack .3 apart 1100 wary 1.7
Highland cow|names bull/cow/calf size 1.12 males .1 grow .5 horn cow .75 .85 sack 1 udder .6 group 3 10 apart 700
Holstein cow|names bull/cow/calf size 1.13 males .05 grow .5 horn cow .22 .16 sack 1 udder 1 group 4 14 apart 700
Mountain goat|names billy/nanny/kid size 1.14 males .42 grow .7 horn goat .28 .2 sack .6 udder .4 group 2 7 apart 620 wary 2.2
Alpaca|names male/female/cria sack .5 males .3 group 3 9 apart 600
Llama|names male/female/cria sack .5 males .3 group 3 8 apart 600
Pig|names boar/sow/piglet size 1.05 males .15 sack 1 udder .6 apart 600
Hedgehog|names boar/sow/hoglet size 1.03 apart 320
Emperor penguin|names male/female/chick size 1.02
Mallard duck|names drake/hen/duckling size 1.05 group 2 6 apart 320 wary 1.5
Mute swan|names cob/pen/cygnet size 1.07 apart 600
Barn owl|names male/female/owlet size .94 apart 700
Snowy owl|names male/female/owlet size .88 apart 1200 wary 1.6
Toucan|names cock/hen/chick size 1.05 group 2 5 apart 420
Kingfisher|size .98 apart 420
Hummingbird|size .93 apart 180
Peacock|names peacock/peahen/peachick size 1.12 males .35 grow .5 group 2 6 apart 600
Puffin|size 1.03 apart 260
Harbor seal|names bull/cow/pup size 1.07 grow .5 apart 460
Walrus|names bull/cow/calf size 1.16 males .3 grow .75 horn ivory .75 .55 apart 1100
Fennec fox|names dog/vixen/kit size 1.04 sack .3 apart 420 wary 2
Meerkat|names male/female/pup sack .2 apart 380 wary 2
American badger|names boar/sow/kit size 1.09 sack .2 apart 700 wary 1.4
Unicorn|names stallion/mare/foal size 1.03 sack .5 udder .25 group 1 3
Dragon|size .95
Blue whale|names bull/cow/calf size .95 apart 2600
Giant squid|size .7 apart 1800
Goblin shark|names male/female/pup size .88 apart 1600
Megalodon|names male/female/pup size .8 apart 3000
`.trim().split('\n').map(line=>line.split('|'))
for(const [name] of sexRows)assert(species.includes(name),name)
// Kilograms of a typical grown animal, both sexes together.
const kilograms={'Red deer':160,Elk:290,Bison:620,'Red fox':6.5,'Grey wolf':40,'Brown bear':240,Hare:4,'Wild horse':400,'Mountain sheep':85,Boar:85,Eagle:5,
 Dolphin:200,Elephant:4200,Giraffe:950,Zebra:300,Lion:155,Flamingo:3,Crocodile:350,Dromedary:480,Ibex:65,'Scarlet macaw':1,Salmon:5,Tapir:220,'Aurora reindeer':130,
 'Great white shark':900,'Hammerhead shark':230,'Whale shark':11000,'Blacktip reef shark':14,'Manta ray':1300,Swordfish:180,Orca:4300,'Humpback whale':28000,Beluga:1200,
 'Green sea turtle':140,'Leatherback turtle':400,'Galápagos tortoise':190,'King cobra':6,'Green anaconda':45,'Komodo dragon':65,'American alligator':200,
 'Siberian husky':23,'Golden retriever':30,'Border collie':17,Corgi:12,'Tabby cat':4.5,'Tuxedo cat':4.5,'Siamese cat':4,'Snow leopard':42,'Bengal tiger':170,Jaguar:75,Cheetah:48,
 'Red panda':4.5,'Giant panda':100,Raccoon:7.5,'Polar bear':380,'Black bear':105,'Highland cow':580,'Holstein cow':680,'Mountain goat':80,Alpaca:62,Llama:135,Pig:210,Hedgehog:.8,
 'Emperor penguin':30,'Mallard duck':1.1,'Mute swan':10,'Barn owl':.5,'Snowy owl':2,Toucan:.6,Puffin:.5,Peacock:4.5,'Harbor seal':95,Walrus:1100,'Fennec fox':1.3,Meerkat:.75,
 'American badger':8.5,Unicorn:420,Dragon:1500,'Blue whale':120000,'Giant squid':200,'Goblin shark':180,Megalodon:45000}
for(const name in kilograms)assert(species.includes(name),name)
for(const [i,p] of profiles.entries()){
 const r={names:['male','female','young'],size:1,males:.5,grow:.38,horn:'none',maleHorn:0,femaleHorn:0,points:0,sack:0,udder:0,
  group:[p.lo,p.hi],apart:Math.round(120+260*Math.min(2,p.scale)),wary:p.response==='shy'?1.2:1}
 const row=sexRows.find(([name])=>name===species[i])
 const words=row?row[1].replace(/young snail/,'young_snail').split(' '):[]
 for(let j=0;j<words.length;){
  const key=words[j++]
  assert(Object.hasOwn(r,key)&&key!=='maleHorn'&&key!=='femaleHorn',row[0]+': '+key)
  if(key==='names')r.names=words[j++].split('/').map(v=>v.replace('_',' '))
  else if(key==='group')r.group=[+words[j++],+words[j++]].map(n=>Math.min(p.hi,n))
  else if(key==='horn'){
   r.horn=words[j++];assert(hornTypes.includes(r.horn),row[0])
   if(r.horn!=='none'){r.maleHorn=+words[j++];r.femaleHorn=+words[j++]}
  }else r[key]=+words[j++]
  assert([r.size,r.males,r.grow,r.maleHorn,r.femaleHorn,r.points,r.sack,r.udder,r.apart,r.wary,...r.group].every(Number.isFinite),row[0])
 }
 // Removal keys are paged by the largest group of the original profile.
 assert(r.names.length===3&&r.group[0]>0&&r.group[1]>=r.group[0]&&r.group[1]<=p.hi,species[i]+' group')
 assert(r.size>.4&&r.size<1.6&&r.males<=1&&r.grow>=.38&&r.grow<=1&&r.points<=8&&r.apart>=60,species[i])
 // The size of the roster stays that of a typical animal.
 const share=Math.max(0,r.males)
 r.femaleSize=1/(1+share*(r.size-1));r.maleSize=r.size*r.femaleSize
 for(const key of ['femaleSize','maleSize'])r[key]=+r[key].toFixed(3)
 r.kg=kilograms[species[i]]??+(9*p.scale**3).toPrecision(2)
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
// A salamander borrows the gecko's rig.
const shelves={'Fire salamander':'Amphibians'}
const pets={dog:['Siberian husky','Golden retriever','Border collie','Corgi'],cat:['Tabby cat','Tuxedo cat','Siamese cat']}
// Health and bite. The largest are worth more than their drawn size says.
const giants=['Bison','Elephant','Giraffe','Walrus','Whale shark','Humpback whale','Blue whale']
const health={Unicorn:135,Dragon:320,'American badger':48,'Blue whale':1650,'Giant squid':310,'Goblin shark':200,Megalodon:920}
// The first animals also have a size of their own as pets and spawn eggs, and
// a measured top speed in metres per second.
const tame=[1,1.16,1.4,.75,1,1.25,.5,1.5,.98,.84,1,.16,1,1,1,1,1,1,1,1,1,.5,.9,.26,1,1,1.35]
const paces=[6.6,6.15,4.1,5.65,6.8,4.6,5.85,7.75,5.25,4.45,7.6,1.1,6,3.5,5.35,6.85,7.2,5,2.8,4.8,5.45,6,5.7,1,3,4,6.2]
for(const [i,p] of profiles.entries()){
 const name=species[i],rig=bodyTypes[i]??wildlife[i-27][1],rows=bodyRows.filter(([rigs])=>rigs.split(' ').includes(rig))
 assert.equal(rows.length,1,name+' needs one body row for '+rig)
 const [,family,build,fly]=rows[0],big=giants.includes(name),size=p.scale
 Object.assign(p,{family:shelves[name]??family,build},fly&&{fly})
 for(const [pet,names] of Object.entries(pets))if(names.includes(name))p.pet=pet
 p.hp=health[name]??(build==='bear'?155:big?206:build==='bird'?30:Math.max(14,Math.round(60*size)))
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
const wingStyles='ground soar cloud line'.split(' ')
const wingRows=`
Eagle|90 280 12 55 210 50 soar
Starling|14 60 11 42 70 35 cloud
Scarlet macaw|25 70 11 70 60 40 line
Barn owl|3 12 6 40 45 35 line
Snowy owl|4 22 7.5 50 45 40 line
Toucan|12 32 8.5 45 34 40 line
Kingfisher|2 7 9 30 16 22 line
Hummingbird|1.2 5 4.5 10 16 10 line
Puffin|10 45 14 80 60 45 line
Dragon|60 220 14 75 170 60 soar
Flamingo|22 60 13 85 60 110 line
Mallard duck|14 45 15 70 45 75 line
Mute swan|10 32 14 95 50 100 line
`.trim().split('\n').map(line=>line.split('|'))
const waterfowl=['Flamingo','Mallard duck','Mute swan']
for(const [name] of wingRows)assert(profiles[species.indexOf(name)]?.fly==='free'||waterfowl.includes(name),name)
for(const [i,p] of profiles.entries()){
 const words=wingRows.find(([name])=>name===species[i])?.[1].split(' ')
 if(!words)continue
 const [low,high,pace,loop,aloft,rest]=words.slice(0,6).map(Number)
 assert(words.length===7&&wingStyles.includes(words[6])&&low>0&&high>=low&&pace>0&&loop>0&&aloft>0&&rest>0,species[i])
 p.wings={low,high,pace,loop,aloft,rest,style:words[6]}
}
// One food web drives both prey selection and danger recognition.
const prey={
 3:[6,122],4:[0,1,2,6,8,9,26,119],16:[0,1,2,9,14,15,19,119,120],18:[17,124,125],
 65:[6,25,113,121,124,125],32:[35,56],44:[42,43],54:[35,36,56],
 27:[34,35,36,37,38,39,40,41,42,43,133],107:[8,20,118],108:[25,9,0]
}
prey[110]=[0,1,6,15,119,120];prey[73]=prey[18];prey[109]=prey[108]
for(const i of [28,30,48])prey[i]=prey[27]
// Meat eaters whose size alone would send them after the wrong animals.
const insects='Butterfly, Monarch, Honeybee, Bumblebee, Blue morpho, Luna moth, Swallowtail, Hercules beetle, Jewel beetle, Carpenter ant, Fire ant, Grasshopper'
const small='Hare, Hedgehog, Starling, Mallard duck, Crested gecko, Leopard gecko'
for(const row of `
King cobra|Corn snake, Leopard gecko, Crested gecko, Bearded dragon, Box turtle, Bullfrog
Western rattlesnake|Hare, Meerkat, Starling, Crested gecko, Leopard gecko, Bearded dragon
Emerald tree boa|Starling, Scarlet macaw, Hummingbird, Crested gecko, Red-eyed tree frog, Hare
Corn snake|Starling, Hummingbird, Crested gecko, Leopard gecko, Red-eyed tree frog
Green anaconda|Tapir, Pig, Boar, Hare, Mallard duck, Mute swan
Panther chameleon|${insects}
Bullfrog|${insects}, Garden snail
Tabby cat|${insects}, Starling, Hummingbird
Tuxedo cat|${insects}, Starling, Hummingbird
Siamese cat|${insects}, Starling, Hummingbird
Polar bear|Harbor seal, Walrus, Aurora reindeer, Emperor penguin, Puffin
Barn owl|${small}, Grasshopper, Luna moth, Hercules beetle
Snowy owl|${small}, Puffin
Fennec fox|${insects}, Hare, Starling, Crested gecko, Leopard gecko, Bearded dragon
American badger|${small}, Bumblebee, Honeybee, Carpenter ant, Corn snake, Garden snail
Leatherback turtle|Moon jellyfish, Sea nettle
Jaguar|Tapir, Boar, Red deer, Galápagos tortoise, Box turtle
Dragon|Red deer, Elk, Bison, Wild horse, Mountain sheep, Boar, Zebra, Dromedary, Ibex, Aurora reindeer, Highland cow, Holstein cow, Mountain goat, Alpaca, Llama, Pig
Blacktip reef shark|Spotted stingray, Clownfish, Blue tang, Butterflyfish, Lionfish, Pufferfish, Swordfish, Barracuda, Koi, Rainbow trout
`.trim().split('\n')){
 const [name,list]=row.split('|'),i=species.indexOf(name),found=list.split(', ').map(n=>species.indexOf(n))
 assert(i>=0&&found.every(j=>j>=0&&j!==i),row)
 prey[i]=found
}
for(const [i,p] of profiles.entries()){
 p.prey=prey[i]??profiles.flatMap((q,j)=>{
  if(i===j)return []
  if(p.food==='fish')return [24,35,36,37,42,43].includes(j)?[j]:[]
  if(p.food!=='hunt'||swimmers.has(i)!==swimmers.has(j))return []
  const ratio=q.scale/p.scale
  return ratio>.08&&ratio<.73&&q.food!=='hunt'?[j]:[]
 })
}
// What each kind finds to eat apart from prey: on the ground | from bushes and
// trees | fallen under them. A dash is nothing. Aquatic feeders have one word.
const menuRows=`
Red deer|grass|leaves|acorns
Elk|grass|leaves|-
Bison|grass|leaves|-
Brown bear|roots|-|berries
Hare|grass|twigs|-
Wild horse|grass|leaves|-
Mountain sheep|grass|leaves|-
Boar|roots|-|acorns
Elephant|grass|leaves|fruit
Giraffe|-|leaves|seed pods
Zebra|grass|leaves|-
Dromedary|dry grass|thorn leaves|-
Ibex|grass|leaves|-
Starling|insects|-|seeds
Scarlet macaw|-|-|nuts
Tapir|-|leaves|fruit
Aurora reindeer|lichen|leaves|-
Salmon|small fish
Spotted stingray|shellfish
Clownfish|algae
Blue tang|algae
Butterflyfish|coral
Pufferfish|shellfish
Koi|water plants
Catfish|scraps
Red king crab|scraps
Blue crab|scraps
Green sea turtle|seagrass
Galápagos tortoise|grass|leaves|cactus fruit
Box turtle|insects|-|berries
Gila monster|eggs|-|-
Crested gecko|insects|-|fruit
Green iguana|-|leaves|fruit
Bearded dragon|insects|leaves|-
Blue morpho|-|-|fruit
Luna moth|-|leaves|-
Seven-spot ladybird|aphids|-|-
Hercules beetle|-|-|fruit
Jewel beetle|-|leaves|-
Carpenter ant|insects|-|-
Fire ant|insects|-|seeds
Grasshopper|grass|leaves|-
Garden snail|grass|leaves|-
Siberian husky|scraps|-|-
Golden retriever|scraps|-|-
Border collie|scraps|-|-
Corgi|scraps|-|-
Red panda|-|bamboo|berries
Giant panda|-|bamboo|-
Raccoon|insects|-|fruit
Black bear|roots|-|berries
Highland cow|grass|leaves|-
Holstein cow|grass|leaves|-
Mountain goat|grass|leaves|-
Alpaca|grass|leaves|-
Llama|grass|leaves|-
Pig|roots|-|fruit
Hedgehog|insects|-|-
Mallard duck|grass|-|seeds
Mute swan|grass|water plants|-
Toucan|insects|-|fruit
Peacock|insects|-|seeds
Walrus|shellfish|-|-
Meerkat|insects|-|-
Unicorn|grass|leaves|fruit
Flamingo|shrimp
Whale shark|plankton
Manta ray|plankton
Humpback whale|krill
Moon jellyfish|plankton
Blue whale|krill
Komodo dragon|carrion
`.trim().split('\n').map(r=>r.split('|'))
for(const [name] of menuRows)assert(species.includes(name),name)
const bugs=new Set([...insects.split(', '),'Garden snail','Seven-spot ladybird'])
for(const [i,p] of profiles.entries()){
 const words=(menuRows.find(([name])=>name===species[i])??[]).slice(1),plants=['graze','browse','forage'].includes(p.food)
 const land=words.length===3
 assert(!land||plants,species[i])
 assert(!plants||land||words.length===1&&swimmers.has(i),species[i]+' needs a menu')
 // Names for the engine's meals: grass, leaves, seeds and food in the water.
 p.meals=land?words.map(w=>w==='-'?'':w):p.food==='nectar'?['nectar']:words.length?words:['fish']
 const catches=p.food==='hunt'?[...new Set(p.prey.map(j=>bugs.has(species[j])?'insects':/jellyfish|nettle/i.test(species[j])&&p.prey.length<3?'jellyfish':swimmers.has(j)?'fish':'meat'))]:[]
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
const voices='howl bark yelp roar growl bellow bleat whinny grunt trumpet bugle hoot shriek whistle song chatter squawk quack honk croak chirr buzz hiss rattle meow'.split(' ')
const feet='cloven hoof dog cat bear round bird web hand hare camel'.split(' ')
const scats='pellets balls pat twist splash tubes'.split(' ')
const signRows=`
Red deer|voice bleat 190 260 9 any bark foot cloven 7.5 scat pellets
Elk|voice bugle 1500 900 10 dawn bark foot cloven 11 scat pellets
Bison|voice grunt 62 420 12 day bellow foot cloven 14 scat pat
Red fox|voice yelp 620 520 9 night yelp foot dog 5.5 scat twist
Grey wolf|voice howl 430 1700 14 night growl foot dog 11.5 scat twist
Brown bear|voice growl 85 320 6 any roar foot bear 25 scat pat
Hare|foot hare 12 scat pellets
Wild horse|voice whinny 760 620 9 day whinny foot hoof 13 scat balls
Mountain sheep|voice bleat 270 320 12 day bark foot cloven 8 scat pellets
Boar|voice grunt 88 180 22 night shriek foot cloven 6.5 scat tubes
Eagle|voice whistle 2700 700 14 day whistle foot bird 14 scat splash
Elephant|voice trumpet 420 1400 7 any trumpet foot round 45 scat balls
Giraffe|foot cloven 30 scat pellets
Zebra|voice bark 720 520 12 day bark foot hoof 10 scat balls
Lion|voice roar 118 1700 8 night growl foot cat 12.5 scat twist
Flamingo|voice honk 420 360 26 day honk foot web 9 scat splash
Crocodile|voice growl 52 260 3 night hiss foot hand 19 scat tubes
Dromedary|voice bellow 135 420 7 day bellow foot camel 19 scat pellets
Ibex|voice bleat 340 260 8 day whistle foot cloven 6.5 scat pellets
Starling|voice chatter 3000 160 34 day chatter foot bird 4 scat splash
Scarlet macaw|voice squawk 1050 620 20 day squawk scat splash
Tapir|voice whistle 1900 220 5 night whistle foot hand 16 scat balls
Aurora reindeer|voice grunt 105 260 9 any bark foot cloven 10 scat pellets
Red king crab|foot bird 4
Blue crab|foot bird 3
Galápagos tortoise|voice bellow 72 120 3 day hiss foot round 11 scat tubes
Box turtle|foot hand 3
King cobra|voice hiss 1900 26 3 day hiss
Western rattlesnake|voice rattle 5200 34 2 any rattle
Komodo dragon|voice hiss 700 60 4 day hiss foot hand 14 scat twist
Gila monster|voice hiss 1800 16 2 any hiss foot hand 5
Green iguana|foot hand 7
Bearded dragon|foot hand 4
American alligator|voice growl 48 420 4 night hiss foot hand 19 scat tubes
Dart frog|voice chirr 2700 60 30 day chirr
Red-eyed tree frog|voice croak 1500 80 34 night croak
Bullfrog|voice croak 105 340 30 night yelp foot web 7
Honeybee|voice buzz 235 14 40 day buzz
Bumblebee|voice buzz 165 14 30 day buzz
Hornet|voice buzz 105 18 34 day buzz
Emperor dragonfly|voice buzz 40 8 14 day buzz
Grasshopper|voice chirr 5600 60 40 day chirr
Siberian husky|voice howl 540 900 7 any bark foot dog 8.5 scat twist
Golden retriever|voice bark 420 380 8 day bark foot dog 8.5 scat twist
Border collie|voice bark 560 380 8 day bark foot dog 7 scat twist
Corgi|voice bark 680 340 9 day bark foot dog 6 scat twist
Tabby cat|voice meow 560 90 7 any hiss foot cat 3.5 scat twist
Tuxedo cat|voice meow 600 90 7 any hiss foot cat 3.5 scat twist
Siamese cat|voice meow 480 120 12 any hiss foot cat 3.5 scat twist
Snow leopard|voice meow 260 420 3 dawn growl foot cat 10 scat twist
Bengal tiger|voice roar 98 1300 6 night growl foot cat 15 scat twist
Jaguar|voice growl 105 620 7 night growl foot cat 11 scat twist
Cheetah|voice whistle 1700 260 7 day growl foot dog 9 scat twist
Red panda|voice whistle 2200 80 4 dawn hiss foot bear 6 scat pellets
Giant panda|voice bleat 330 160 4 any bark foot bear 14 scat tubes
Raccoon|voice chatter 1300 130 9 night growl foot hand 8 scat twist
Polar bear|voice growl 78 420 4 any roar foot bear 30 scat pat
Black bear|voice growl 118 220 5 dawn growl foot bear 17 scat pat
Highland cow|voice bellow 118 620 9 day bellow foot cloven 12 scat pat
Holstein cow|voice bellow 130 620 11 day bellow foot cloven 12.5 scat pat
Mountain goat|voice bleat 390 260 9 day bleat foot cloven 6.5 scat pellets
Alpaca|voice bleat 480 120 9 day shriek foot camel 5.5 scat pellets
Llama|voice bleat 400 130 7 day shriek foot camel 7.5 scat pellets
Pig|voice grunt 112 140 28 day shriek foot cloven 6 scat tubes
Hedgehog|voice grunt 210 26 14 night hiss foot hand 3 scat twist
Emperor penguin|voice honk 520 620 22 any honk foot web 11 scat splash
Mallard duck|voice quack 310 320 20 day quack foot web 7 scat splash
Mute swan|voice honk 260 260 6 day hiss foot web 16 scat splash
Barn owl|voice shriek 2400 520 9 night hiss scat splash
Snowy owl|voice hoot 320 900 9 any bark foot bird 9 scat splash
Toucan|voice croak 820 520 14 day croak scat splash
Kingfisher|voice chatter 4300 220 12 day chatter scat splash
Hummingbird|voice buzz 46 12 26 day chatter
Puffin|voice growl 170 120 9 day growl foot web 6 scat splash
Peacock|voice squawk 840 900 9 dawn squawk foot bird 12 scat splash
Harbor seal|voice grunt 190 220 12 any growl
Walrus|voice bellow 95 520 12 any bellow
Fennec fox|voice yelp 980 220 9 night yelp foot dog 3 scat twist
Meerkat|voice chatter 1700 140 16 day bark foot dog 3 scat twist
American badger|voice grunt 150 60 6 night growl foot bear 7 scat twist
Unicorn|voice whinny 980 620 6 dawn whinny foot hoof 12 scat balls
Dragon|voice roar 62 2200 4 day roar foot bird 62 scat balls
`.trim().split('\n').map(line=>line.split('|'))
for(const [name] of signRows)assert(species.includes(name),name)
for(const [i,p] of profiles.entries()){
 const words=signRows.find(([name])=>name===species[i])?.[1].split(' ')||[]
 p.voice=p.foot=p.scat=null
 for(let j=0;j<words.length;){
  const key=words[j++]
  if(key==='voice'){
   const [call,hz,reach,often,when,alarm]=words.slice(j,j+=6)
   p.voice={call,hz:+hz,reach:+reach,often:+often,when,alarm}
   assert(voices.includes(call)&&voices.includes(alarm)&&cycles.includes(when)&&p.voice.hz>20&&p.voice.reach>0&&p.voice.often>0,species[i])
  }else if(key==='foot'){
   p.foot={shape:words[j++],cm:+words[j++]}
   // Metres between two prints at a walk, one foot after the other.
   p.foot.stride=+Math.max(.05,.2*p.sexes.kg**.25).toFixed(3)
   // These come and go by air. They leave prints only where they stand.
   if(['Eagle','Starling','Snowy owl','Puffin','Dragon'].includes(species[i]))p.foot.flies=true
   assert(feet.includes(p.foot.shape)&&p.foot.cm>0,species[i])
  }else if(key==='scat'){p.scat=words[j++];assert(scats.includes(p.scat),species[i])}
  else assert.fail(species[i]+': '+key)
 }
}
// How fast each kind goes in metres a second: at an easy walk, or cruising for
// one that swims, and flat out. Real animals set the order and the walk. Flat
// out is about six tenths of the real thing, so a chase stays within sight.
// Whatever flies by itself has wingRows instead. Read by source/gaits.h.
const gaitRows=`
Red deer 1.3 10.5
Elk 1.45 10
Bison 1.15 8.6
Red fox 1.15 8.4
Grey wolf 1.7 10.2
Brown bear 1.2 8.4
Hare .8 10.4
Wild horse 1.6 13
Mountain sheep 1 8.6
Boar 1.05 7.8
Elephant 1.5 6
Giraffe 1.55 9.4
Zebra 1.4 11.6
Lion 1.05 11.2
Crocodile .5 4
Dromedary 1.3 9.6
Ibex 1.05 8.6
Tapir .95 7.4
Aurora reindeer 1.45 10.8
Galápagos tortoise .11 .3
Box turtle .07 .18
King cobra .6 2.6
Western rattlesnake .35 1.4
Emerald tree boa .22 .7
Corn snake .4 1.5
Green anaconda .35 1.6
Gila monster .25 .7
Leopard gecko .35 1.6
Crested gecko .4 2
Green iguana .45 4.6
Panther chameleon .09 .3
Komodo dragon .8 4.6
Bearded dragon .4 2.8
American alligator .55 4.2
Dart frog .35 1.4
Red-eyed tree frog .3 1.6
Bullfrog .4 2.4
Fire salamander .1 .3
Seven-spot ladybird .06 .16
Hercules beetle .06 .18
Jewel beetle .08 .24
Carpenter ant .1 .3
Fire ant .1 .3
Praying mantis .1 .7
Grasshopper .15 1.8
Tarantula .16 .9
Jumping spider .12 1
Black widow .08 .4
Bark scorpion .16 .7
Emperor scorpion .14 .6
Garden snail .032 .05
Siberian husky 1.5 9.4
Golden retriever 1.35 8.4
Border collie 1.5 9.8
Corgi 1 6
Tabby cat .85 7
Tuxedo cat .85 7
Siamese cat .95 7.4
Snow leopard 1 10
Bengal tiger 1.2 10.6
Jaguar 1.1 10.4
Cheetah 1.25 17
Red panda .7 4.4
Giant panda .8 4.6
Raccoon .75 4.8
Polar bear 1.3 7.8
Black bear 1.1 8.2
Highland cow .95 6
Holstein cow 1 6.2
Mountain goat .95 7.4
Alpaca 1 7.8
Llama 1.15 8.6
Pig .8 4.8
Hedgehog .35 1.8
Emperor penguin .45 1.7
Mallard duck .4 1.8
Mute swan .5 2.4
Peacock .65 3.6
Harbor seal .35 1.5
Walrus .55 2.6
Fennec fox .95 8
Meerkat .7 5.4
American badger .75 5
Unicorn 1.7 14
Dolphin 2.6 9
Salmon 1 5
Great white shark 1.8 8.5
Hammerhead shark 1.6 7
Whale shark 1.1 3
Blacktip reef shark 1.1 6
Giant Pacific octopus .35 3.2
Blue-ringed octopus .2 1.2
Manta ray 1.6 5.4
Spotted stingray .7 3.4
Clownfish .35 1.6
Blue tang .6 2.6
Butterflyfish .5 2
Lionfish .25 1.4
Pufferfish .3 1.1
Swordfish 2.6 12
Barracuda 1.1 9
Koi .4 2.4
Rainbow trout .7 4.4
Piranha .6 3
Catfish .5 2.8
Moray eel .4 2.2
Electric eel .4 1.8
Orca 2.8 9.4
Humpback whale 1.7 5
Beluga 1.4 4.6
Moon jellyfish .12 .3
Sea nettle .15 .35
Reef squid .7 5
Cuttlefish .4 3.2
Red king crab .25 .9
Blue crab .3 1.4
Green sea turtle .7 3.4
Leatherback turtle .9 3.8
Axolotl .15 .9
Blue whale 2.2 6
Giant squid 1.2 5
Goblin shark .7 3
Megalodon 2.2 9
`.trim().split('\n').map(line=>/^(.+) ([\d.]+) ([\d.]+)$/.exec(line).slice(1))
for(const [name] of gaitRows)assert(species.includes(name),name)
for(const [i,p] of profiles.entries()){
 const row=gaitRows.find(([name])=>name===species[i])
 p.gait=row?{walk:+row[1],run:+row[2]}:null
 assert(p.gait?p.gait.walk>0&&p.gait.run>p.gait.walk&&p.gait.run<=20:p.fly,species[i]+' needs a walk and a run in gaitRows')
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
// How a bird travels. See wingRows in ecology.mjs and skyways.h.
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
