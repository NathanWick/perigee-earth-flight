# Zookeeper

The roster includes 142 animals by default. The optional **Mystical** kit adds unicorns and dragons. Press **`` ` ``** for the field guide. Track up to six targets for the compass. Select **Quests** to track expeditions or start a dive to survey the Titanic or Bismarck.

The **field guide** shows the enabled species. Search for a species, habitat, track, shelter, social group or time of day. **Place one here** puts a wild one in front of you and **Take its egg** puts its egg in your hand. **Go to its home** finds a wild member of that species at its home reserve and starts tracking it. **Adopt** adds a companion where you are. Player pets can also walk to their individual homes at the zoo.

## How to read the roster

* The reserve is the game destination. The names describe fictional habitat analogues. The habitat, route and sign columns give natural-history clues. The Aurora reindeer is fictional. Megalodon is an extinct species reconstructed for the game. Open-ocean adults can be much larger than the companion and aquarium models. Clues such as slime, footprints and discarded shells are identification notes. The game does not place these signs in terrain or simulate every plant and prey species in the notes.
* The social group is the normal size range at the main site. Satellite territories can have outliers. A pair can mean one or two animals, a sounder is a boar or pig group, a coalition is a cheetah group, and a bloom is a gathering of jellyfish. A gathering need not travel together. Nearby pack, pod, flock and school members match headings more strongly. Pairs and families regroup early. Protective, hunting and feeding decisions are separate.
* The response describes possible encounters with adult wildlife. Curious animals may approach a quiet player. Bold animals may charge. Shy animals lack both special approaches. Territorial groups can have infrequent contests. These labels do not change the behaviour of adopted pets, zoo residents or egg visitors.
* Active indicates the local activity cycle. Dawn includes dusk. Diet is an animation and foraging category. Only certain predators pursue specific live prey. Adult Luna moths seek mates at night and do not eat. Radius is the scale of a foraging route in metres, not a hard fence. Scale is the adult wild model multiplier. Atlas tiles use row letters and one-based columns.

## Visiting and travelling with the player

The field guide supplies each species' size, social group, response to people, feeding activity and roaming radius. `animalMotion.profile` in `public/herd.js` turns them into preferred space, inspection frequency, group attraction, food preference and jumping ability. Dogs and cats have closer personal distances. Large, shy grazers get more room. Tune the shared species row first, then use an explicit exception for a physical trait such as a deer's leap.

How far pets let you go, in Settings under Game, controls how far the player can move from a companion before it follows. The default is 40 m, adjustable from 10 to 100 m in 5 m steps. Within that distance animals can inspect, graze or join a neighbour. Brief crossings get a grace period, extended after seven seconds at a site. Once following, pets catch up to a comfortable species-specific distance before settling again. A large herd also needs room for its outer ranks. Fast travel and separations over 145 m can relocate stranded followers. Calling requests a rendezvous. An offered snack draws hungry animals with the matching diet for up to 20 seconds. The sampler is free and hunger is transient. The controller and keyboard use the same commands. A temporary mount remains local after dismount and can retire after three minutes when the player leaves the area.

## Specialist responsibilities

1. Preserve numeric IDs across saves, sightings, adoption, mounts, enclosure assignments, co-op and gallery portraits. Append new species. Review the identity in `public/wild.js`, the model and colors in `source/catalogue.mjs` for extended species, saddle offsets in `public/companions.js`, and the zoo mapping in `public/sanctuary.js`.
2. Give each species one record in `public/casts/`, with its `group`, `hunts`, `life` and `lore` ([casts.md](casts.md)). What several kinds share goes in their type, as with `dog` and `cat`. Check the natural habitat, track anatomy, diet, day cycle and social pattern with an appropriate wildlife authority. Use a wake, flight path or feeding sign for an animal that leaves no reliable footprint. Check that the destination has compatible footing and water. Run `node source/ecology.mjs` and `node source/natures.mjs` to regenerate the table, `public/lives.js`, `source/lives.h` and the natures. Both take `--check` to catch drift.
3. After a rig change, build the engine with `source/forge.sh`. Run `node source/gallery.mjs --animals` to refresh the 12-column portrait atlas from the actual models. Review each changed tile at normal and phone sizes. Check silhouette, anatomy, color contrast, margin around ears, wings and tails, and agreement with the live model in motion. Update the atlas URL version in `public/gallery.css` after a new bake. Coordinate atlas row count and CSS percentages when growing beyond 144 tiles.
4. Run `node source/test-zookeeper.mjs` for one-to-one profile, track, scale, group, art and removal checks. Run the nature, wild-social, decisions, anatomy, gallery, pets, sanctuary and riding suites with the matching WASM. Visit changed species from the guide. Check day and night, formation, nearby terrain, approach behavior, recollection after travel and release from the correct pen. Use an isolated save.

## Escape movement

Preserve double precision for wild positions, destinations, contacts and network poses. Near the far side of the world, two adjacent 32-bit float coordinates can be two metres apart. A running stride can be just a few centimetres. Splitting coordinates into a base and an offset lets the renderer and the sword agree on where each body is. Use the same footprint for initial recoil and normal travel. After a blocked step, check the near edge of the obstacle before committing to a detour.

Run `node source/test-escape.mjs` after changing movement, targeting or shared poses. It compares actual displacement after sword hits near Pinecrest, on the prairie and far from the origin at 30 and 60 Hz, including a boulder detour, surviving witnesses and a co-op round trip.

## Habitat and track register

<!-- generated roster -->

| ID | Animal | Reserve | Home | Diet | Active | Social group | Response | Radius (m) | Scale | Rig and tile | Habitat and route | Tracks or signs |
|---:|---|---|---|---|---|---|---|---:|---:|---|---|---|
| 0 | Red deer | Pinecrest Green | bed | graze | dawn | herd 4–13 | shy | 13 | 1 | deer A1 | From shaded woodland to grassy clearings | Two tapered hoof halves, often in single file |
| 1 | Elk | Amberwood | bed | graze | dawn | herd 5–18 | shy | 16 | 1.19 | elk A2 | From forest cover to open grazing meadows | Large rounded split hooves with a narrow central gap |
| 2 | Bison | Thunder Prairie | bed | graze | day | herd 12–38 | bold, territorial | 19 | 1.55 | bison A3 | Across open prairie to grass and water | Broad split hooves and dusty wallows |
| 3 | Red fox | Amberwood | den | hunt | dawn | solo 1 | curious | 10 | 0.8 | fox A4 | From a sheltered den to woodland edges | Small oval paw prints in a narrow line |
| 4 | Grey wolf | Frostcut Gorge | den | hunt | dawn | pack 4–12 | bold, territorial | 22 | 1 | wolf A5 | Along forest trails and open snowy ridges | Large four-toed prints with claws, often in single file |
| 5 | Brown bear | Amberwood | den | forage | any | solo 1 | bold | 14 | 1.34 | bear A6 | From cool forest cover to streams and berry patches | Five toes with long claw tips and a broad heel |
| 6 | Hare | Thunder Prairie | bed | graze | dawn | solo 1 | curious | 6 | 0.54 | hare A7 | From shallow grass beds to open feeding patches | Long hind prints land ahead of two smaller foreprints |
| 7 | Wild horse | Thunder Prairie | bed | graze | day | herd 4–12 | curious | 19 | 1.42 | horse A8 | Across open grassland toward water | Single curved hoof rim, often a triangular centre |
| 8 | Mountain sheep | Ember Canyon | rock | graze | day | herd 4–14 | curious, territorial | 11 | 0.97 | sheep A9 | Between rocky ledges and grassy slopes | Paired sharp hoof edges on loose scree |
| 9 | Boar | Amberwood | bed | forage | night | sounder 3–10 | bold, territorial | 11 | 0.87 | boar A10 | From thick undergrowth to muddy forest clearings | Blunt split hooves with outer dewclaw marks in mud |
| 10 | Eagle | Pinecrest Green | nest | fish | day | pair 1–2 | shy | 22 | 1 | eagle A11 | From a high nest over open water and slopes | No trail in flight, hooked talon marks at landing |
| 11 | Butterfly | Pinecrest Green | flower | nectar | day | gathering 1–5 | shy | 3 | 0.115 | butterfly A12 | Between sunny flowers on sheltered meadow edges | No footprints in flight, fluttering visits to blooms |
| 12 | Dolphin | Pearl Lagoon | range | fish | any | pod 4–12 | shy | 21 | 1 | dolphin B1 | Along coastal channels in search of fish | No footprints, a curved fin and wake at the surface |
| 13 | Elephant | Sungrass Plains | range | browse | any | herd 8–15 | curious | 19 | 1.7 | elephant B2 | Across grassy plains to water and shade | Huge round prints, hind feet more oval |
| 14 | Giraffe | Sungrass Plains | range | browse | day | herd 3–12 | shy | 16 | 1.58 | giraffe B3 | Across savanna grass to tall tree crowns | Large paired hooves spaced in long strides |
| 15 | Zebra | Sungrass Plains | bed | graze | day | herd 5–12 | curious | 18 | 1.36 | zebra B4 | Between open grazing lawns and watering holes | Single oval hoof impressions on well-used trails |
| 16 | Lion | Sungrass Plains | den | hunt | night | pride 5–16 | bold, territorial | 19 | 1.24 | lion B5 | From shaded cover to open herd routes | Four round toes and a broad pad, usually no claws |
| 17 | Flamingo | Rosewater Delta | reed | filter | any | colony 20–48 | shy | 9 | 1.03 | flamingo B6 | Across shallow lagoons to muddy feeding flats | Three webbed front toes in shallow mud |
| 18 | Crocodile | Rosewater Delta | reed | hunt | night | solo 1 | bold | 8 | 1.45 | crocodile B7 | From slow river channels to sunny banks | Splayed toes and a sweeping tail groove |
| 19 | Dromedary | Mirage Springs | range | browse | day | herd 4–13 | shy | 19 | 1.61 | camel B8 | Across dry dunes to sparse scrub and water | Two broad padded toes spread in sand |
| 20 | Ibex | Ember Canyon | rock | browse | day | herd 4–16 | shy, territorial | 10 | 1.13 | ibex B9 | From cliff ledges to rocky browsing slopes | Narrow cloven hooves grip rough slopes |
| 21 | Starling | Thunder Prairie | roost | forage | day | flock 3–9 | shy | 17 | 0.4 | starling B10 | From communal tree roosts to short grass | Fine walking prints, three toes forward and one back |
| 22 | Scarlet macaw | Fern Ravine | nest | forage | day | flock 2–6 | shy | 16 | 0.68 | macaw B11 | Between tall rainforest nests and fruiting trees | Two toes forward and two back on a branch |
| 23 | Monarch | Amberwood | flower | nectar | day | gathering 8–32 | shy | 7 | 0.119 | butterfly B12 | Between nectar meadows and sheltered tree roosts | No trail in flight, slow glides between flowers |
| 24 | Salmon | Ember Canyon | shoal | forage | any | school 6–20 | shy | 10 | 1 | salmon C1 | Up cold running water toward gravel shallows | No footprints, cleared gravel at spawning sites |
| 25 | Tapir | Fern Ravine | bed | browse | night | solo 1 | curious | 8 | 1.22 | tapir C2 | Along dense forest paths to muddy streams | Four front toes and three rear toes, middle toe largest |
| 26 | Aurora reindeer | Frostcut Gorge | ice | graze | dawn | solo 1 | shy | 9 | 1.36 | reindeer C3 | Across snowy highlands to the north summit | Wide crescent hooves spread on snow |
| 27 | Great white shark | Pearl Lagoon | range | hunt | any | solo 1 | shy | 24 | 2.25 | shark C4 | Along deep channels near rocky coasts | No footprints, a tall triangular fin when surfacing |
| 28 | Hammerhead shark | Pearl Lagoon | range | hunt | day | school 5–18 | shy | 17 | 1.65 | hammer C5 | From offshore slopes toward reef edges | No footprints, a wide head sweeping side to side |
| 29 | Whale shark | Pearl Lagoon | range | filter | any | solo 1 | shy | 20 | 3.1 | whaleShark C6 | Through warm open water to plankton patches | No footprints, a spotted back near the surface |
| 30 | Blacktip reef shark | Pearl Lagoon | reef | fish | dawn | school 2–6 | shy | 11 | 1.16 | shark C7 | Along shallow coral shelves and lagoon margins | No footprints, dark fin tips cutting through shallows |
| 31 | Giant Pacific octopus | Pearl Lagoon | rock | hunt | night | solo 1 | shy | 3 | 1.23 | octopus C8 | From a rocky den to nearby shellfish beds | Discarded shells near the den entrance |
| 32 | Blue-ringed octopus | Pearl Lagoon | reef | hunt | night | solo 1 | shy | 2 | 0.48 | octopus C9 | Between rocky tide pools and narrow crevices | No reliable footprints, bright rings when alarmed |
| 33 | Manta ray | Pearl Lagoon | reef | filter | day | gathering 1–4 | shy | 14 | 1.65 | ray C10 | From reef cleaning sites into plankton-rich channels | No footprints, broad wing tips above the surface |
| 34 | Spotted stingray | Pearl Lagoon | shoal | forage | any | gathering 1–3 | shy | 8 | 0.88 | ray C11 | Across sandy flats beside reefs | Shallow body hollows and disturbed sand |
| 35 | Clownfish | Pearl Lagoon | reef | forage | day | family 2–5 | shy | 1.8 | 0.43 | fish C12 | From sheltered anemone tentacles to nearby water | No footprints, quick returns to one host |
| 36 | Blue tang | Pearl Lagoon | reef | graze | day | school 4–12 | shy | 5 | 0.5 | fish D1 | Along sunlit coral faces to algae patches | No footprints, grazing groups over reef rock |
| 37 | Butterflyfish | Pearl Lagoon | reef | forage | day | pair 2 | shy | 3 | 0.37 | fish D2 | Between coral heads on shallow reef slopes | No footprints, pairs weaving through coral |
| 38 | Lionfish | Pearl Lagoon | reef | fish | dawn | solo 1 | shy | 4 | 0.56 | spiny D3 | From shaded reef ledges to small fish in open gaps | No footprints, fan-shaped fins under ledges |
| 39 | Pufferfish | Pearl Lagoon | reef | forage | day | solo 1 | shy | 4 | 0.55 | puff D4 | Along reef crevices and sandy feeding flats | No reliable footprints, crushed shell fragments |
| 40 | Swordfish | Pearl Lagoon | range | fish | night | solo 1 | shy | 21 | 1.3 | sword D5 | From deep open sea toward surface prey at night | No footprints, fast surface splashes |
| 41 | Barracuda | Pearl Lagoon | reef | fish | day | solo 1 | shy | 13 | 0.86 | sword D6 | Around reef drop-offs and open channels | No footprints, a long silver silhouette |
| 42 | Koi | Rosewater Delta | shoal | forage | day | school 3–9 | shy | 5 | 0.55 | fish D7 | From planted pond margins to quiet open pools | No footprints, ripples and stirred bottom silt |
| 43 | Rainbow trout | Ember Canyon | shoal | hunt | dawn | gathering 1–3 | shy | 5 | 0.6 | fish D8 | From cold pools to fast riffles | No footprints, surface rings near insect hatches |
| 44 | Piranha | Fern Ravine | shoal | hunt | day | school 6–20 | shy | 5 | 0.39 | fish D9 | From flooded forest cover into warm river channels | No footprints, clustered flashes in dark water |
| 45 | Catfish | Rosewater Delta | shoal | scavenge | night | gathering 1–3 | shy | 5 | 0.76 | eel D10 | Along muddy river bottoms under overhanging banks | No reliable footprints, silt stirred near the bed |
| 46 | Moray eel | Pearl Lagoon | reef | fish | night | solo 1 | shy | 3 | 0.98 | eel D11 | From coral holes to reef hunting paths at night | No footprints, a head peering from a crevice |
| 47 | Electric eel | Fern Ravine | reed | fish | night | solo 1 | shy | 5 | 1.13 | eel D12 | Through slow muddy water near submerged roots | No footprints, repeated rises for air |
| 48 | Orca | Pearl Lagoon | range | hunt | any | pod 3–10 | shy | 22 | 2.66 | whale E1 | Along cold coasts and open prey routes | No footprints, groups of tall fins and blows |
| 49 | Humpback whale | Pearl Lagoon | range | filter | any | pod 1–3 | shy | 23 | 3.6 | whale E2 | Between coastal feeding grounds and open ocean | No footprints, bubble rings and broad tail flukes |
| 50 | Beluga | Pearl Lagoon | shoal | fish | any | pod 5–12 | shy | 17 | 1.95 | whale E3 | Through icy shallows toward sheltered estuaries | No footprints, pale backs and small surface blows |
| 51 | Moon jellyfish | Pearl Lagoon | shoal | filter | any | bloom 8–28 | shy | 5 | 0.64 | jelly E4 | Drifting with currents in sheltered bays | No footprints, translucent bells in drifting clusters |
| 52 | Sea nettle | Pearl Lagoon | shoal | hunt | any | bloom 3–13 | shy | 5 | 0.75 | jelly E5 | Drifting along coastal currents and estuaries | No footprints, long tentacles beneath the bell |
| 53 | Reef squid | Pearl Lagoon | reef | hunt | dawn | school 4–15 | shy | 7 | 0.82 | squid E6 | From shallow seagrass to coral margins | No footprints, colour changes and sudden jetting |
| 54 | Cuttlefish | Pearl Lagoon | shoal | hunt | night | solo 1 | shy | 5 | 0.48 | squid E7 | Between sandy bottoms and seagrass beds | No footprints, a fine sand cloud on departure |
| 55 | Red king crab | Pearl Lagoon | rock | scavenge | any | gathering 3–12 | shy | 5 | 0.68 | crab E8 | Across cold rocky seabeds to food patches | Long rows of leg-tip dimples in soft sediment |
| 56 | Blue crab | Rosewater Delta | reed | scavenge | night | gathering 1–3 | shy | 4 | 0.42 | crab E9 | Between brackish grass beds and sandy channels | Sideways pinpricks in soft mud |
| 57 | Green sea turtle | Pearl Lagoon | reef | graze | day | solo 1 | shy | 11 | 0.99 | seaTurtle E10 | From reef shelters to shallow seagrass meadows | Paired flipper sweeps on nesting beaches |
| 58 | Leatherback turtle | Pearl Lagoon | range | hunt | any | solo 1 | shy | 22 | 1.36 | seaTurtle E11 | Across open seas to sandy nesting beaches | A wide symmetrical flipper trail in sand |
| 59 | Galápagos tortoise | Thunder Prairie | bed | graze | day | pair 1–2 | shy | 5 | 1.09 | tortoise E12 | Between grassy clearings and muddy wallows | Round, heavy foot dents with blunt claw marks |
| 60 | Box turtle | Pinecrest Green | bed | forage | day | solo 1 | shy | 3 | 0.42 | tortoise F1 | From damp leaf litter to sunny woodland gaps | Small clawed prints and a low shell scrape |
| 61 | King cobra | Fern Ravine | den | hunt | day | solo 1 | shy | 7 | 1.18 | cobra F2 | Through tropical forest cover toward clearings | A broad winding track through soft soil |
| 62 | Western rattlesnake | Ember Canyon | rock | hunt | dawn | solo 1 | shy | 4 | 0.88 | snake F3 | Between warm rock ledges and sheltered crevices | A sinuous groove across loose sand |
| 63 | Emerald tree boa | Fern Ravine | roost | hunt | night | solo 1 | shy | 3 | 0.95 | snake F4 | Along branches above dense rainforest undergrowth | No usual ground trail, coils over a branch |
| 64 | Corn snake | Thunder Prairie | burrow | hunt | dawn | solo 1 | shy | 4 | 0.63 | snake F5 | Along field margins toward logs and burrows | A narrow winding groove and shed skin |
| 65 | Green anaconda | Rosewater Delta | reed | hunt | night | solo 1 | shy | 7 | 1.92 | snake F6 | Between marsh vegetation and quiet riverbanks | A broad slide through mud or flattened reeds |
| 66 | Gila monster | Ember Canyon | burrow | forage | dawn | solo 1 | shy | 3 | 0.7 | lizard F7 | From a cool burrow onto warm desert rock | Wide clawed prints and a heavy tail drag |
| 67 | Leopard gecko | Mirage Springs | rock | hunt | dawn | solo 1 | shy | 2 | 0.47 | gecko F8 | From rocky crevices to dry insect-rich ground | Tiny splayed toe marks on dusty ground |
| 68 | Crested gecko | Fern Ravine | roost | forage | night | solo 1 | shy | 2 | 0.44 | gecko F9 | Along moist woodland branches and leaves | No usual ground trail, wide toe pads grip bark |
| 69 | Green iguana | Fern Ravine | roost | browse | day | solo 1 | shy | 5 | 0.94 | lizard F10 | From riverside branches to sunny canopy gaps | Long clawed toe prints beside a tail drag |
| 70 | Panther chameleon | Fern Ravine | roost | hunt | day | solo 1 | shy | 2 | 0.63 | gecko F11 | Between leafy branches and sunny rainforest edges | No usual ground trail, paired grips on twigs |
| 71 | Komodo dragon | Sungrass Plains | burrow | scavenge | day | solo 1 | shy | 9 | 1.68 | lizard F12 | From dry woodland burrows to open savanna | Deep clawed tracks and a sweeping tail furrow |
| 72 | Bearded dragon | Mirage Springs | rock | forage | day | solo 1 | shy | 3 | 0.59 | lizard G1 | Between scrub, warm rocks and low perches | Long hind toes with a thin tail line |
| 73 | American alligator | Rosewater Delta | reed | hunt | night | solo 1 | bold | 8 | 1.56 | gator G2 | From freshwater channels to muddy basking banks | Five front toes, four rear toes and a tail slide |
| 74 | Dart frog | Fern Ravine | bed | hunt | day | pair 1–2 | shy | 2 | 0.33 | frog G3 | From wet rainforest litter to sheltered pools | Tiny paired landings with rounded toe tips |
| 75 | Red-eyed tree frog | Fern Ravine | roost | hunt | night | gathering 1–3 | shy | 2 | 0.36 | frog G4 | From leaves above water to humid pond edges | No usual ground trail, toe discs grip wet leaves |
| 76 | Bullfrog | Rosewater Delta | reed | hunt | night | solo 1 | shy | 3 | 0.5 | frog G5 | From reedy pond margins to open shallows | Webbed hind prints outside smaller foreprints |
| 77 | Axolotl | Rosewater Delta | reed | hunt | night | solo 1 | shy | 2 | 0.54 | axolotl G6 | Along cool lake bottoms among aquatic plants | No lasting trail, short steps in soft sediment |
| 78 | Fire salamander | Amberwood | rock | hunt | night | solo 1 | shy | 2 | 0.42 | gecko G7 | From damp logs to shaded woodland streams | Four front toes, five rear toes and a tail trace |
| 79 | Honeybee | Pinecrest Green | hive | nectar | day | colony 8–22 | shy | 8 | 0.25 | bee G8 | From a shared hive to flower-rich meadows | No footprints in flight, repeated pollen trips |
| 80 | Bumblebee | Amberwood | burrow | nectar | day | colony 3–7 | shy | 7 | 0.33 | bee G9 | From a sheltered ground nest to nearby blooms | No trail in flight, low buzzing over flowers |
| 81 | Hornet | Sungrass Plains | hive | hunt | day | colony 3–8 | shy | 6 | 0.29 | bee G10 | From a paper nest to wooded feeding edges | No trail in flight, repeated flights to a nest |
| 82 | Blue morpho | Fern Ravine | flower | forage | day | gathering 1–4 | shy | 4 | 0.42 | flutter G11 | Along shady rainforest paths toward fallen fruit | No footprints in flight, bright blue wing flashes |
| 83 | Luna moth | Amberwood | roost | forage | night | solo 1 | shy | 4 | 0.46 | flutter G12 | Among broadleaf trees and moonlit forest openings | No footprints in flight, long trailing hindwings |
| 84 | Swallowtail | Pinecrest Green | flower | nectar | day | gathering 1–4 | shy | 5 | 0.38 | flutter H1 | From sunny gardens to damp mineral patches | No trail in flight, gatherings on wet soil |
| 85 | Emperor dragonfly | Rosewater Delta | reed | hunt | day | solo 1 | shy | 6 | 0.38 | dragonfly H2 | Patrolling above reed-lined ponds | No trail in flight, cast larval skins on stems |
| 86 | Scarlet dragonfly | Fern Ravine | reed | hunt | day | pair 1–2 | shy | 4 | 0.37 | dragonfly H3 | From waterside perches over sunny pools | No trail in flight, repeated returns to one twig |
| 87 | Seven-spot ladybird | Pinecrest Green | flower | forage | day | gathering 1–5 | shy | 1.5 | 0.22 | beetle H4 | Across garden leaves to aphid colonies | Tiny steps rarely register, look near aphids |
| 88 | Hercules beetle | Fern Ravine | roost | forage | night | solo 1 | shy | 2 | 0.37 | beetle H5 | From decaying rainforest wood to fallen fruit | Larval feeding tunnels in rotten wood |
| 89 | Jewel beetle | Amberwood | roost | browse | day | gathering 1–3 | shy | 2 | 0.28 | beetle H6 | Along sunlit trunks and woodland foliage | Some larvae leave D-shaped exit holes in bark |
| 90 | Carpenter ant | Thunder Prairie | mound | forage | night | colony 8–23 | shy | 3 | 0.22 | ant H7 | From wood nests along branches to food | Single-file trails and coarse wood shavings |
| 91 | Fire ant | Sungrass Plains | mound | forage | any | colony 12–32 | shy | 3 | 0.21 | ant H8 | From raised soil mounds into open grassland | Narrow trails streaming from loose earth |
| 92 | Praying mantis | Amberwood | flower | hunt | day | solo 1 | shy | 1.4 | 0.41 | mantis H9 | Between leafy stems near passing insects | No clear footprints, foamy egg cases on twigs |
| 93 | Grasshopper | Thunder Prairie | bed | graze | day | gathering 2–9 | shy | 2 | 0.32 | mantis H10 | Between tall grasses and sunlit bare soil | Paired jump marks and irregularly chewed leaf edges |
| 94 | Tarantula | Ember Canyon | burrow | hunt | night | solo 1 | shy | 2 | 0.39 | spider H11 | From a silk-lined burrow to nearby open ground | Silk at a burrow mouth and tiny leg impressions |
| 95 | Jumping spider | Amberwood | flower | hunt | day | solo 1 | shy | 1.2 | 0.27 | spider H12 | Across sunny leaves and bark in short leaps | Fine safety threads between landing points |
| 96 | Black widow | Ember Canyon | rock | hunt | night | solo 1 | shy | 1 | 0.31 | spider I1 | Under sheltered rocks and low wooden ledges | Irregular tangled webs close to cover |
| 97 | Bark scorpion | Ember Canyon | rock | hunt | night | solo 1 | shy | 2 | 0.39 | scorpion I2 | From loose bark into warm rocky gaps | Paired rows of tiny leg-tip marks in dust |
| 98 | Emperor scorpion | Fern Ravine | burrow | hunt | night | gathering 1–5 | shy | 2 | 0.48 | scorpion I3 | Through humid forest litter to sheltered burrows | Small punctures near a burrow entrance |
| 99 | Garden snail | Pinecrest Green | bed | graze | night | gathering 1–5 | shy | 1 | 0.31 | snail I4 | From cool damp cover to fresh leaves | A shiny unbroken slime trail |
| 100 | Siberian husky | Frostcut Gorge | lodge | forage | day | pack 2–7 | curious | 10 | 0.84 | dog I5 | From a shelter along snowy pack routes | Four clawed toes and a compact oval pad |
| 101 | Golden retriever | Pinecrest Green | lodge | forage | day | pair 1–2 | curious | 7 | 0.87 | dog I6 | From home across open grass and pond edges | Rounded paw prints with claw tips |
| 102 | Border collie | Thunder Prairie | lodge | forage | day | pair 1–2 | curious | 12 | 0.78 | dog I7 | Between a farmyard and open grazing fields | Close-set paw prints on looping runs |
| 103 | Corgi | Pinecrest Green | lodge | forage | day | pair 1–2 | curious | 7 | 0.61 | dog I8 | Between a homestead and short-grass paths | Four-toed paw prints spaced in short strides |
| 104 | Tabby cat | Pinecrest Green | lodge | hunt | dawn | solo 1 | curious | 5 | 0.53 | cat I9 | Along grassy garden borders toward shelter | Small rounded paw prints with retracted claws |
| 105 | Tuxedo cat | Pinecrest Green | lodge | hunt | dawn | solo 1 | curious | 6 | 0.54 | cat I10 | Between sheds and sheltered garden edges | Round prints, hind paws often land in foreprints |
| 106 | Siamese cat | Pinecrest Green | lodge | hunt | dawn | solo 1 | curious | 5 | 0.51 | cat I11 | From a warm home along quiet wall edges | Compact four-toed prints, usually without claws |
| 107 | Snow leopard | Frostcut Gorge | rock | hunt | dawn | solo 1 | bold | 14 | 1.05 | cat I12 | Along snowy cliff ledges and rocky passes | Wide furry paw impressions in snow |
| 108 | Bengal tiger | Fern Ravine | den | hunt | night | solo 1 | bold | 18 | 1.46 | cat J1 | Along dense forest trails toward water | Large round paws with four toes and a wide pad |
| 109 | Jaguar | Fern Ravine | den | hunt | dawn | solo 1 | bold | 16 | 1.13 | cat J2 | From thick tropical cover toward riverbanks | Heavy round prints with a broad three-lobed heel |
| 110 | Cheetah | Sungrass Plains | bed | hunt | day | coalition 1–3 | shy | 17 | 1.13 | cat J3 | Across short savanna grass to open pursuit routes | Narrow cat tracks often showing claw points |
| 111 | Red panda | Amberwood | roost | browse | dawn | solo 1 | curious | 5 | 0.76 | panda J4 | Between cool forest branches and bamboo patches | Small furry paw prints with short claws |
| 112 | Giant panda | Amberwood | den | browse | any | solo 1 | shy | 6 | 1.32 | panda J5 | Through dense bamboo toward shaded resting spots | Broad five-toed prints and stripped bamboo stems |
| 113 | Raccoon | Amberwood | den | forage | night | pair 1–2 | curious | 6 | 0.71 | panda J6 | From a hollow tree to shallow wooded streams | Five long fingers like tiny handprints |
| 114 | Polar bear | Frostcut Gorge | ice | hunt | any | solo 1 | bold | 18 | 1.97 | bear J7 | Across sea ice to seal breathing holes | Huge five-toed paw prints with furry edges |
| 115 | Black bear | Amberwood | den | forage | dawn | solo 1 | bold | 10 | 1.45 | bear J8 | From forest cover to berry-rich clearings | Five toes, short claws and a long hind heel |
| 116 | Highland cow | Thunder Prairie | bed | graze | day | herd 5–16 | curious | 10 | 1.41 | cow J9 | Across rough pasture to sheltered grassy slopes | Wide split hooves pressed into soft turf |
| 117 | Holstein cow | Thunder Prairie | bed | graze | day | herd 7–22 | curious | 10 | 1.46 | cow J10 | From pasture toward water and farm shelter | Deep paired hoof halves on repeated paths |
| 118 | Mountain goat | Ember Canyon | rock | graze | day | herd 3–10 | curious, territorial | 9 | 0.99 | goat J11 | From narrow rock shelves to alpine meadows | Two small hoof tips with flexible pads |
| 119 | Alpaca | Thunder Prairie | bed | graze | day | herd 4–12 | curious | 9 | 1.05 | alpaca J12 | Between grassy uplands and sheltered herd paths | Two small toe tips above soft oval pads |
| 120 | Llama | Ember Canyon | bed | graze | day | herd 3–9 | curious | 9 | 1.26 | alpaca K1 | Across rocky highland trails to grassy slopes | Two long padded toes on narrow paths |
| 121 | Pig | Thunder Prairie | lodge | forage | day | sounder 3–10 | curious | 6 | 0.88 | pig K2 | From a farm shelter to soft ground and mud | Rounded split hooves around rooted soil |
| 122 | Hedgehog | Pinecrest Green | burrow | forage | night | solo 1 | curious | 3 | 0.39 | hedgehog K3 | From leaf nests along sheltered grass margins | Five small toes with long rear footprints |
| 123 | Emperor penguin | Frostcut Gorge | ice | fish | any | colony 18–48 | shy | 9 | 0.91 | penguin K4 | Across sea ice between colony and open water | Webbed waddling prints and belly slides |
| 124 | Mallard duck | Rosewater Delta | reed | forage | day | flock 3–7 | shy | 6 | 0.6 | duck K5 | From reedy cover to open wetland pools | Small webbed triangles in alternating steps |
| 125 | Mute swan | Rosewater Delta | reed | graze | day | pair 2 | shy | 8 | 1.07 | duck K6 | Between a reed nest and shallow feeding water | Large webbed tracks on muddy banks |
| 126 | Barn owl | Amberwood | roost | hunt | night | pair 1–2 | shy | 13 | 0.69 | owl K7 | From tree hollows over open night meadows | No trail in flight, pellets beneath a roost |
| 127 | Snowy owl | Frostcut Gorge | rock | hunt | any | solo 1 | shy | 14 | 0.73 | owl K8 | Between exposed perches over snowy open ground | Feather-edged talon marks near a landing |
| 128 | Toucan | Fern Ravine | nest | forage | day | flock 3–8 | shy | 9 | 0.79 | toucan K9 | Through high tropical branches toward fruiting trees | Two toes forward and two back on bark |
| 129 | Kingfisher | Rosewater Delta | burrow | fish | day | solo 1 | shy | 8 | 0.47 | toucan K10 | From a steep riverbank burrow to fishing perches | No trail in flight, plunge rings below a perch |
| 130 | Hummingbird | Fern Ravine | nest | nectar | day | solo 1 | shy | 6 | 0.36 | bird K11 | Between bright flowers and tiny branch nests | No footprints in flight, hovering at flower tubes |
| 131 | Puffin | Frostcut Gorge | burrow | fish | day | colony 4–9 | shy | 11 | 0.54 | bird K12 | From coastal burrows to open fishing water | Small webbed prints and worn paths near burrows |
| 132 | Peacock | Sungrass Plains | roost | forage | day | flock 3–7 | shy | 7 | 1.02 | peacock L1 | From a tree roost to grassy forest margins | Large three-pronged prints and trailing feather marks |
| 133 | Harbor seal | Pearl Lagoon | rock | fish | any | colony 3–12 | shy | 10 | 1.18 | seal L2 | Between coastal feeding water and rocky haul-outs | Smooth belly trails and short flipper marks |
| 134 | Walrus | Frostcut Gorge | ice | forage | any | herd 9–25 | shy | 10 | 1.72 | seal L3 | From sea ice to shallow shellfish beds | Broad flipper dents and deep body slides |
| 135 | Fennec fox | Mirage Springs | burrow | hunt | night | family 2–6 | curious | 6 | 0.58 | dog L4 | From a dune burrow onto cool night sand | Tiny furry paw marks in a narrow line |
| 136 | Meerkat | Mirage Springs | burrow | forage | day | family 8–24 | curious | 7 | 0.59 | panda L5 | From shared burrows to open scrub and sand | Small four-toed prints with long front claws |
| 137 | American badger | Thunder Prairie | burrow | hunt | night | solo 1 | shy, territorial | 11 | 0.7 | badger L6 | Across Wisconsin grasslands and open Midwest prairie, digging for ground squirrels | Broad five-toed prints and deep claw marks beside fresh earth |
| 138 | Unicorn | Amberwood | bed | graze | dawn | herd 2–4 | curious | 16 | 1.42 | unicorn L7 | Grazing at first light in woodland clearings | Pairs of round hoofprints beside silver mane hairs |
| 139 | Dragon | Ember Canyon | nest | hunt | day | solo 1 | bold, territorial | 24 | 2.45 | dragon L8 | Riding warm updrafts from a sandstone cliff nest | Talons scored across ledges and golden scales |
| 140 | Blue whale | Pearl Lagoon | range | filter | any | solo 1 | shy | 24 | 3.72 | whale L9 | Filtering krill in blue water along productive ocean margins | A tall column of spray and a distant low song |
| 141 | Giant squid | Pearl Lagoon | range | hunt | night | solo 1 | shy | 18 | 2.91 | squid L10 | Stalking fish in the dark midwater zone below the sunlit surface | Two long feeding tentacles trailing eight shorter arms |
| 142 | Goblin shark | Pearl Lagoon | range | hunt | any | solo 1 | shy | 13 | 1.66 | shark L11 | Cruising the dark continental slope above deep sediment | A long flat snout over a flexible jaw |
| 143 | Megalodon | Pearl Lagoon | range | hunt | any | solo 1 | bold, territorial | 23 | 3.41 | shark L12 | Extinct species · speculative reconstruction in the open ocean | A broad tail crescent and huge serrated teeth |
