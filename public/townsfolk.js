// The people of Saturday Corners. Each is an ordinary character, so what
// anyone in the world can do, they can do too, in any town. All of them are
// our own inventions. a and b are metres north and east of the town's middle.
(()=>{
 const sun={skin:0xf3b98e,eyes:1.5,head:1.3,belly:.35,open:0}
 const snow={height:.66,head:2,headWide:1.14,eyes:1.7,legs:.62,open:0,smile:.3}
 const bay={skin:0xf1c3a2,head:1.18,headWide:1.08,eyes:1.3,open:.5}
 const hero={height:1.06,shoulders:1.32,build:.9,eyes:1.35,open:0,smile:.2}
 const candy={height:.8,head:1.6,eyes:1.65,legs:.8,open:0,smile:1}
 const folk={
  butterfield:[
   ['walt','Walt Pudgeon','Couch inspector',-8,-40,{...sun,cut:'bald',belly:1,build:.8,shirt:0xf6f0e6,coat:0x8fc7c0,trousers:0x7a5b45,beard:1},{walk:.8,roam:4,chatty:.9},['I inspected the couch all morning. It passed.','They built a giant pretzel here. I have never been prouder of this town.']],
   ['dot','Dot Pudgeon','Runs everything',7.5,-30,{...sun,face:'wise',cut:'beehive',hair:0xb5452f,streak:0xd9694a,hem:.48,coat:0x55a867,trousers:0xf3b98e,belly:0,height:1.02},{roam:5,chatty:.8},['If you see Walt, the gutters are still waiting.','My hair and I both start the day early.']],
   ['pip','Pip Pudgeon','Aged ten, technically',-7.4,-8,{...sun,cut:'jagged',hair:0x8a4b22,height:.68,head:1.7,belly:.1,coat:0xe2513e,shirt:0xe2513e,trousers:0x3f6fb0,smile:1},{walk:1.6,run:4,roam:8,brave:.9},['I did not do it. What is it, though?','Race you to the snow. Last one there does my homework.']],
   ['quill','Mr. Quill','Nibble Nook',-8.4,4,{...sun,skin:0xa86f4a,cut:'swept',hair:0x2a2026,coat:0x3f9d8a,trousers:0x4b4652,belly:.5,beard:1},{roam:3,trades:false},['Everything in the shop is fresh, or was.','Buy one nibble and the second costs the same.']],
   ['gus','Officer Bunt','Mostly on break',7.6,14,{...sun,cut:'cropped',hat:'cap',coat:0x35558c,trousers:0x27406b,belly:.9,build:1,trim:0xffd34d},{walk:.9,brave:.6,fight:{when:'struck',damage:9}},['Nothing to see here. I checked, lying down.','Crime is down. So is the donut supply. Unrelated.']],
   ['fern','Fern Oddly','Fizz works, bottle 9',7.8,40,{...sun,cut:'bob',hair:0x3a5fa0,streak:0x5a86cf,coat:0xffd23f,trousers:0x35558c,hat:'helmet',belly:.2},{roam:6},['The big bottle is decorative. Please stop asking for a straw.']]],
  northpark:[
   ['obie','Obie','In charge of the plan',-7.6,40,{...snow,hat:'knit',coat:0x3f8f5a,trousers:0x344055,trim:0xf4c542,hair:0x2a2026,shirt:0x3f8f5a},{roam:5,brave:.8,chatty:.9},['We have a plan. It has never worked, but it is a plan.','The bus is late. The bus has been late since Tuesday.']],
   ['tamsin','Tamsin','Has seen things',-7.4,44.5,{...snow,hat:'knit',coat:0xb05fc0,trousers:0x3b3550,trim:0xffffff,cut:'braids',hair:0x7a3d1e},{roam:5},['I told them the pond was thin. Nobody ever listens to the small one.']],
   ['burl','Burl','Always hungry',-7.8,51,{...snow,hat:'cap',coat:0xd8392c,trousers:0x5a4636,headWide:1.3,belly:1,shoulders:1.25,shirt:0xd8392c},{walk:.85,roam:4},['Cocoa counts as lunch if you have enough of it.']],
   ['finch','Finch','Whispers a lot',-6.8,56,{...snow,hat:'hood',coat:0x4c7fc0,trim:0x7a5a3a,trousers:0x2f3f5a,height:.62},{brave:.1,chatty:.2,roam:6},['Mmf. Mm mmf mountain.']],
   ['hale','Mayor Hale','Re-elected by accident',9,-54,{height:.95,head:1.5,eyes:1.4,open:.4,cut:'swept',hair:0xd9dbe2,coat:0x3b4350,trousers:0x3b4350,shirt:0xffffff,trim:0xd8392c,belly:.6,smile:.9},{chatty:1},['This town has never been safer. Please ignore the smoke.','I hereby declare something. My speech is in the other coat.']],
   ['dell','Dell','Hardware and opinions',7.6,-38,{height:.98,head:1.45,eyes:1.3,cut:'cropped',hair:0x8a5a34,beard:3,coat:0xb4593f,trousers:0x4b5563,open:.7,hat:'cap'},{brave:.7,fight:{when:'struck',damage:12}},['You need a shovel. Everybody here needs a shovel.']]],
  chowder:[
   ['hank','Hank Tuttle','Big ideas, small boat',7.6,-28,{...bay,belly:1,build:.9,cut:'short',hair:0x5a3a26,coat:0xf5f1e6,shirt:0xf5f1e6,trousers:0x3f6b50,headTall:1.1},{walk:.9,chatty:1,roam:5},['This reminds me of the time I raced a lobster. It cheated.','I bought the yellow boat. My wife bought the lock on it.']],
   ['lorna','Lorna Tuttle','Piano, patience',8,-8,{...bay,cut:'bob',hair:0xb4562f,coat:0x4a8f8a,trousers:0xc9b08a,belly:0,shoulders:.9},{roam:5},['Hank says dinner will catch itself. We are having toast.']],
   ['sprat','Sprat Tuttle','Future genius',-7.6,-12,{...bay,height:.52,head:2,headWide:1.25,legs:.55,cut:'curls',hair:0xd9a441,coat:0xf4c542,trousers:0x3f5f9f,eyes:1.5,smile:-.3},{walk:1.3,roam:7,brave:1},['I have calculated the tide. You are standing in it at noon.','The lighthouse is mine. I have filed the papers.']],
   ['cap','Captain Brine','Retired twice',-22,-16,{...bay,skin:0xd99c74,hat:'cap',beard:3,hair:0xe9ecef,coat:0x24435f,trousers:0x2b2a33,build:1,trim:0xd9a441},{walk:.8,roam:4,brave:.95,fight:{when:'struck',damage:16}},['The pier creaks when it likes someone. It has never creaked.']],
   ['odette','Odette','The Soggy Oar',-7.5,14,{...bay,skin:0x8a5638,cut:'bun',hair:0x241a1c,coat:0x9a3d36,trousers:0x3b3f55,hem:.3},{chatty:.9},['Chowder of the day is chowder. Tomorrow we get creative.']],
   ['pell','Reverend Pell','Rings the bell',9,34,{...bay,cut:'swept',hair:0xaaa59b,coat:0x2b2a33,shirt:0xffffff,trousers:0x2b2a33,height:1.08,shoulders:.85,hem:.35},{walk:.9},['All are welcome. The good pew is on the left.']]],
  mesa:[
   ['toru','Toru Bolt','Trains before breakfast',-22,-20,{...hero,face:'calm',cut:'spikes',hair:0x1f2430,streak:0x3a4a70,coat:0xe8762c,shirt:0x2f5fa8,trousers:0xe8762c,boots:0x24304f,trim:0x2f5fa8,smile:.8},{walk:1.8,run:7,roam:9,brave:1,health:200,nerve:.1,fight:{when:'struck',damage:22,speed:5}},['Again! That was only my warm-up.','I can hear lunch from here. It is two valleys away.']],
   ['vark','Vark','Rival, by appointment',-20,-31,{...hero,face:'lean',height:.98,cut:'spikes',hair:0x7a2430,streak:0xc23b3b,coat:0xeaf0f6,shirt:0x3b3f8f,trousers:0x3b3f8f,boots:0xf6f0e6,trim:0xffd34d,smile:-1,iris:0x8a2020},{walk:1.6,run:7,roam:7,brave:1,chatty:.15,health:200,nerve:.1,fight:{when:'struck',damage:24,speed:5}},['Hmph. My power is much too high to discuss.']],
   ['juni','Dr. Juni Vale','Inventor',9,44,{height:1,head:1.2,eyes:1.5,face:'bright',cut:'bob',hair:0x38b6a8,streak:0x7ae0d2,hat:'goggles',coat:0xf6f2e8,trousers:0x4a4f58,shirt:0xe8a92c,shoulders:.88},{roam:6},['The flyer works perfectly. It is landing that needs a second opinion.']],
   ['moss','Old Moss','Master of the stage',-19,-12,{height:.72,head:1.6,face:'calm',cut:'bald',beard:3,hair:0xf4f4f0,eyes:1.2,coat:0x5b63b8,trousers:0xe2dac8,belly:.5,hem:.4,open:0},{walk:.7,roam:3,brave:1,health:300,nerve:0,fight:{when:'struck',damage:30,speed:6}},['Strength is knowing when to sit down. I am extremely strong.']],
   ['kiri','Kiri','Small, very fast',7.4,-14,{...hero,height:.6,head:1.8,shoulders:1,cut:'jagged',hair:0x2a2440,coat:0x5fae5a,trousers:0x4a3f80,smile:1,eyes:1.7},{walk:2.2,run:8,roam:12,brave:.9},['Blink and you missed three of my laps.']],
   ['bram','Bram','Lifts boulders, gently',8,8,{...hero,skin:0x7a4b32,height:1.2,shoulders:1.6,build:1,cut:'cropped',hair:0x1a1416,coat:0xc23b3b,trousers:0x3b3f46},{walk:1,brave:.9,health:220,nerve:.2,fight:{when:'struck',damage:26}},['I moved that rock over there. It looked lonely.']]],
  critterton:[
   ['poppy','Poppy Wick','Wagtail House',21,-20,{...candy,cut:'bun',hair:0xff8fb8,streak:0xffc4dc,coat:0xffd23f,trousers:0x9a62d8},{chatty:1,roam:3},['Welcome to Critterton! Walk up to a critter and adopt it.','They all have favourite bowls. Do not swap the bowls.']],
   ['zib','Zib','Reigning Game Den champion',-20,-19,{...candy,face:'boyish',cut:'jagged',hair:0x63d6a4,coat:0x9a62d8,trousers:0x2b2a33,hat:'headset'},{chatty:.7,roam:4},['High score: mine. Second place: also mine.']],
   ['munch','Auntie Munch','Snacks',20,20,{...candy,body:'woman',face:'wise',cut:'curls',hair:0x8a4b22,coat:0xf0524f,trousers:0xfff4e0,belly:.8},{roam:3},['One bun for you, two for the critter. House rule.']],
   ['tink','Tink','Toy Box',-20,20,{...candy,skin:0x9a6242,cut:'ponytail',hair:0x2a2026,coat:0x58b8ee,trousers:0xf0524f,hat:'goggles'},{roam:4},['The box is the best toy. That is why we live in one.']],
   ['bix','Bix','Critter counter',9,6,{...candy,height:.64,head:1.9,cut:'bob',hair:0xffb03f,coat:0x63d6a4,trousers:0x35558c},{walk:1.5,roam:9},['Fourteen... no, that one moved. One, two, three...']]]
 }
 const known=new Set()
 // Homes stay fixed for good: a co-op world knows people by where they live.
 globalThis.townland.settle=lot=>{
  const n=townland.lots.indexOf(lot)
  if(n>=0&&!known.has(n)){
   known.add(n)
   for(const t of townland.towns)for(const [id,name,title,a,b,look,traits,says] of folk[t.id]||[])
    characters.add({id:t.id+'.'+id+(n?'.'+(n+1):''),name,title,place:t.name,x:lot.x+t.v+b,y:lot.y+t.u+a,look,traits,says,there:()=>townland.lot===lot})
  }
  characters.refresh()
 }
})()
