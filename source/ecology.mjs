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
import {readFileSync,writeFileSync} from 'node:fs'
const species=Function(readFileSync('public/wild.js','utf8')+';return species')()
const homeTypes='den burrow nest roost hive mound lodge bed reed reef shoal range rock flower ice'.split(' ')
const dietTypes='graze browse hunt forage fish nectar filter scavenge'.split(' ')
const cycles='day night dawn any'.split(' ')
// Display name | reserve   min max   home   feeding   active   radius
const rows=`
Red deer|0 4 13 bed graze dawn 13
Elk|6 5 18 bed graze dawn 16
Bison|5 12 38 bed graze day 19
Red fox|6 1 1 den hunt dawn 10
Grey wolf|4 4 12 den hunt dawn 22
Brown bear|6 1 1 den forage any 14
Hare|5 1 1 bed graze dawn 6
Wild horse|5 4 12 bed graze day 19
Mountain sheep|1 4 14 rock graze day 11
Boar|6 3 10 bed forage night 11
Eagle|0 1 2 nest fish day 22
Butterfly|0 1 5 flower nectar day 3
Dolphin|9 4 12 range fish any 21
Elephant|3 8 15 range browse any 19
Giraffe|3 3 12 range browse day 16
Zebra|3 5 12 bed graze day 18
Lion|3 5 16 den hunt night 19
Flamingo|2 20 48 reed filter any 9
Crocodile|2 1 1 reed hunt night 8
Dromedary|7 4 13 range browse day 19
Ibex|1 4 16 rock browse day 10
Starling|5 12 48 roost forage day 17
Scarlet macaw|8 2 9 nest forage day 16
Monarch|6 8 32 flower nectar day 7
Salmon|1 6 20 shoal forage any 10
Tapir|8 1 1 bed browse night 8
Aurora reindeer|4 1 1 ice graze dawn 9
Great white shark|9 1 1 range hunt any 24
Hammerhead shark|9 5 18 range hunt day 17
Whale shark|9 1 1 range filter any 20
Blacktip reef shark|9 2 6 reef fish dawn 11
Giant Pacific octopus|9 1 1 rock hunt night 3
Blue-ringed octopus|9 1 1 reef hunt night 2
Manta ray|9 1 4 reef filter day 14
Spotted stingray|9 1 3 shoal forage any 8
Clownfish|9 2 5 reef forage day 1.8
Blue tang|9 4 12 reef graze day 5
Butterflyfish|9 2 2 reef forage day 3
Lionfish|9 1 1 reef fish dawn 4
Pufferfish|9 1 1 reef forage day 4
Swordfish|9 1 1 range fish night 21
Barracuda|9 1 1 reef fish day 13
Koi|2 3 9 shoal forage day 5
Rainbow trout|1 1 3 shoal hunt dawn 5
Piranha|8 6 20 shoal hunt day 5
Catfish|2 1 3 shoal scavenge night 5
Moray eel|9 1 1 reef fish night 3
Electric eel|8 1 1 reed fish night 5
Orca|9 3 10 range hunt any 22
Humpback whale|9 1 3 range filter any 23
Beluga|9 5 12 shoal fish any 17
Moon jellyfish|9 8 28 shoal filter any 5
Sea nettle|9 3 13 shoal hunt any 5
Reef squid|9 4 15 reef hunt dawn 7
Cuttlefish|9 1 1 shoal hunt night 5
Red king crab|9 3 12 rock scavenge any 5
Blue crab|2 1 3 reed scavenge night 4
Green sea turtle|9 1 1 reef graze day 11
Leatherback turtle|9 1 1 range hunt any 22
Galápagos tortoise|5 1 2 bed graze day 5
Box turtle|0 1 1 bed forage day 3
King cobra|8 1 1 den hunt day 7
Western rattlesnake|1 1 1 rock hunt dawn 4
Emerald tree boa|8 1 1 roost hunt night 3
Corn snake|5 1 1 burrow hunt dawn 4
Green anaconda|2 1 1 reed hunt night 7
Gila monster|1 1 1 burrow forage dawn 3
Leopard gecko|7 1 1 rock hunt dawn 2
Crested gecko|8 1 1 roost forage night 2
Green iguana|8 1 1 roost browse day 5
Panther chameleon|8 1 1 roost hunt day 2
Komodo dragon|3 1 1 burrow scavenge day 9
Bearded dragon|7 1 1 rock forage day 3
American alligator|2 1 1 reed hunt night 8
Dart frog|8 1 2 bed hunt day 2
Red-eyed tree frog|8 1 3 roost hunt night 2
Bullfrog|2 1 1 reed hunt night 3
Axolotl|2 1 1 reed hunt night 2
Fire salamander|6 1 1 rock hunt night 2
Honeybee|0 8 22 hive nectar day 8
Bumblebee|6 3 7 burrow nectar day 7
Hornet|3 3 8 hive hunt day 6
Blue morpho|8 1 4 flower forage day 4
Luna moth|6 1 1 roost forage night 4
Swallowtail|0 1 4 flower nectar day 5
Emperor dragonfly|2 1 1 reed hunt day 6
Scarlet dragonfly|8 1 2 reed hunt day 4
Seven-spot ladybird|0 1 5 flower hunt day 1.5
Hercules beetle|8 1 1 roost forage night 2
Jewel beetle|6 1 3 roost browse day 2
Carpenter ant|5 8 23 mound forage night 3
Fire ant|3 12 32 mound forage any 3
Praying mantis|6 1 1 flower hunt day 1.4
Grasshopper|5 2 9 bed graze day 2
Tarantula|1 1 1 burrow hunt night 2
Jumping spider|6 1 1 flower hunt day 1.2
Black widow|1 1 1 rock hunt night 1
Bark scorpion|1 1 1 rock hunt night 2
Emperor scorpion|8 1 5 burrow hunt night 2
Garden snail|0 1 5 bed graze night 1
Siberian husky|4 2 7 lodge forage day 10
Golden retriever|0 1 2 lodge forage day 7
Border collie|5 1 2 lodge forage day 12
Corgi|0 1 2 lodge forage day 7
Tabby cat|0 1 1 lodge hunt dawn 5
Tuxedo cat|0 1 1 lodge hunt dawn 6
Siamese cat|0 1 1 lodge hunt dawn 5
Snow leopard|4 1 1 rock hunt dawn 14
Bengal tiger|8 1 1 den hunt night 18
Jaguar|8 1 1 den hunt dawn 16
Cheetah|3 1 3 bed hunt day 17
Red panda|6 1 1 roost browse dawn 5
Giant panda|6 1 1 den browse any 6
Raccoon|6 1 2 den forage night 6
Polar bear|4 1 1 ice hunt any 18
Black bear|6 1 1 den forage dawn 10
Highland cow|5 5 16 bed graze day 10
Holstein cow|5 7 22 bed graze day 10
Mountain goat|1 3 10 rock graze day 9
Alpaca|5 4 12 bed graze day 9
Llama|1 3 9 bed graze day 9
Pig|5 3 10 lodge forage day 6
Hedgehog|0 1 1 burrow forage night 3
Emperor penguin|4 18 48 ice fish any 9
Mallard duck|2 3 12 reed forage day 6
Mute swan|2 2 2 reed graze day 8
Barn owl|6 1 2 roost hunt night 13
Snowy owl|4 1 1 rock hunt any 14
Toucan|8 3 8 nest forage day 9
Kingfisher|2 1 1 burrow fish day 8
Hummingbird|8 1 1 nest nectar day 6
Puffin|4 6 21 burrow fish day 11
Peacock|3 3 7 roost forage day 7
Harbor seal|9 3 12 rock fish any 10
Walrus|4 9 25 ice forage any 10
Fennec fox|7 2 6 burrow hunt night 6
Meerkat|7 8 24 burrow forage day 7
`.trim().split('\n')
assert.equal(rows.length,species.length)
const profiles=rows.map((line,i)=>{
 const [name,data]=line.split('|')
 assert.equal(name,species[i])
 const [a,l,h,home,food,active,r]=data.split(/\s+/)
 const area=+a,lo=+l,hi=+h,radius=+r
 assert(Number.isInteger(area)&&area>=0&&area<10,name)
 assert(Number.isInteger(lo)&&Number.isInteger(hi)&&lo>0&&hi>=lo&&hi<=48,name)
 assert(homeTypes.includes(home)&&dietTypes.includes(food)&&cycles.includes(active),name)
 assert(radius>0&&radius<=24,name)
 return {area,lo,hi,home,food,active,radius}
})
const banner='// Generated by node source/ecology.mjs\n'
writeFileSync('public/lives.js',banner+'const lifeProfiles=[\n'+profiles.map((p,i)=>' '+JSON.stringify(p)+', // '+species[i]).join('\n')+'\n]\n')
const lines=profiles.map(({area,lo,hi,home,food,active,radius},i)=>
 ' {'+[area,lo,hi,home,food,active,radius.toFixed(1)+'f'].join(',')+'}, // '+species[i])
writeFileSync('source/lives.h',banner+`#pragma once
namespace lives {
enum Home{${homeTypes}};
enum Diet{${dietTypes}};
enum Active{${cycles}};
struct Profile{int area,lo,hi; Home home; Diet food; Active active; float radius;};
constexpr Profile all[]={
${lines.join('\n')}
};
}
`)
console.log('Checked',profiles.length,'profiles across',new Set(profiles.map(p=>p.area)).size,'reserves.')
