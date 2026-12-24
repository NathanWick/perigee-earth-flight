// Every game, as data. Nothing here is code that touches the world: a game
// is starting numbers, rules that listen to signals, a clock and results.
// A scene adds actors of its own and says what happens when they meet.
// docs/games.md explains each field and how to add a game.
const gameList=(()=>{
 const taken={outcome:'killed',by:'player',pet:false}
 const bucks=[
  {on:'placed',when:{again:true,sex:'male'},say:'Another buck has moved in'},
  {on:'animal',when:{...taken,stage:'young'},add:{score:-75,mistakes:1},say:'{label} · Too young · {gain}',tone:'bad'},
  {on:'animal',when:{...taken,sex:'female'},add:{score:-50,mistakes:1},say:'{label} · Female · {gain}',tone:'bad'},
  {on:'animal',when:{...taken,sex:'male',points:{min:'$trophy'}},if:{trophy:{min:1}},add:{found:1},more:true},
  {on:'animal',when:{...taken,sex:'male',points:{min:1}},add:{score:{points:10,mass:.2},bucks:1},max:{best:'points'},
   say:'{label} · {mass} kg · {gain}',tone:'good'},
  // Rams, bulls and others with horns score 0 to 100 against their own kind,
  // so an elephant is not worth more than a great stag.
  {on:'animal',when:{...taken,sex:'male',horn:{above:0}},add:{score:'trophy',bucks:1},say:'{label} · {mass} kg · {gain}',tone:'good'},
  {on:'animal',when:taken,say:'{label} · No points'}
 ]
 const hunted=[
  {if:{bucks:{min:1}},title:'Time is up',tone:'good',text:'Score {score}. Bucks: {bucks}, best {best} antler points. Mistakes: {mistakes}'},
  {title:'Time is up',text:'Score {score}. No bucks this time. Mistakes: {mistakes}'}
 ]
 // What a good hunt needs: ten bucks within a short walk on every side, a few
 // females to tell apart, and a new buck out of sight for each one taken.
 const herd=[
  {animal:'Red deer',when:{sex:'male',points:{min:2}},count:6,ring:[50,180],after:15},
  {animal:'Elk',when:{sex:'male',points:{min:2}},count:4,ring:[70,200],after:20},
  {animal:'Red deer',when:{sex:'female'},count:3,ring:[50,190],after:30}
 ]
 const stag={sex:'male',points:{min:2}}
 // With a pond near by the hunt is about that water: most of the deer live
 // around its shore, and the arrow leads there before it picks a buck. Without
 // one the deer stand around the player, as above.
 const water={find:'water',name:'pond',within:280,reach:28}
 const drinkers=[{...herd[0],near:'pond',ring:[14,90],otherwise:herd[0].ring},herd[1],{...herd[2],near:'pond',ring:[12,90],otherwise:herd[2].ring}]
 const toWater=buck=>[{...buck,within:60},{to:'pond',if:{watered:{max:0}},say:'Water hole'},buck]
 const arrived={on:'reached',when:{value:'pond'},add:{watered:1},say:'Water hole · Crouch and wait, animals come here to drink'}
 const toBuck={to:['Red deer','Elk'],when:stag,say:'Buck'}
 const hunting={after:50,say:['The arrow points to the nearest buck','Antlers mean a male. Walk up slowly and crouch to hold the rifle steady','Shoot two bucks quickly, one after the other, for double points']}
 // Two camps in the wild and a rival that picks up what others leave.
 const meadow={
  player:{holds:3,tags:['collector']},
  kinds:{
   food:{name:'Food',look:'crate',size:.34,r:.6,rests:.5,kg:12,weight:1,bounce:.25,carried:true,life:300,worth:25,mark:'Food',markFrom:4},
   camp:{name:'Your camp',look:'camp',r:3.2,rests:0,fixed:true,solid:false,team:'home',paint:0x4fd1a5,mark:'Your camp',markUp:4.2,markColor:'#83f6c4'},
   post:{name:'Rival camp',tags:['camp'],look:'camp',r:3.2,rests:0,fixed:true,solid:false,team:'rival',paint:0xe2683f,mark:'Rival camp',markUp:4.2,markColor:'#ffb09a'},
   drone:{name:'Rival drone',tags:['collector'],look:'drone',size:.6,r:.8,kg:60,hover:1.5,speed:5,turn:9,holds:1,hp:3,team:'rival',by:'rival',paint:0xe2683f,mark:'Rival drone',markFrom:9,markColor:'#ffb09a',
    mind:[{go:'home',if:'full'},{seek:'food'},{go:'home'}]}
  },
  rules:[
   {on:'animal',when:{outcome:'killed',pet:false,mass:{min:40}},do:[{spawn:'food',count:2,up:.7,spread:.6,speed:1.6,flat:true}]},
   {on:'animal',when:{outcome:'killed',pet:false,mass:{min:2}},do:[{spawn:'food',up:.5}]},
   {on:['touch','stay'],when:{who:'collector',what:'food',free:true,room:true},do:[{take:'what'}]},
   {on:['touch','stay'],when:{who:'collector',what:'camp',friendly:true,carrying:{min:1}},do:[{deliver:'who'}]},
   {on:'touch',when:{who:'round',what:'drone'},do:[{harm:'what',by:'damage'}]},
   {on:'touch',when:{who:'vehicle',what:'drone',speed:{min:4}},do:[{harm:'what',by:3}]}
  ]
 }
 // Rocks drift over the player and break into smaller ones.
 const storm={
  bounds:{radius:58,low:2.4,high:26,edge:'turn'},
  kinds:{
   big:{name:'Boulder',tags:['rock'],look:'rock',r:3,kg:800,hp:2,bounce:1,spin:[.2,.7],speed:6,worth:20,mind:[{seek:'player',pull:.5}]},
   mid:{name:'Rock',tags:['rock'],look:'rock',r:1.9,kg:400,hp:1,bounce:1,spin:[.4,1.2],speed:7,worth:50,mind:[{seek:'player',pull:.6}]},
   small:{name:'Shard',tags:['rock'],look:'rock',r:1.1,kg:200,hp:1,bounce:1,spin:[.8,2],speed:8,worth:100,mind:[{seek:'player',pull:.7}]},
   bolt:{name:'Bolt',look:'bolt',size:.3,r:.35,kg:2,life:1.4,damage:1,bound:false,breaks:true,paint:0x8ef3ff,passes:['player','bolt']}
  },
  tally:{rocks:'rock'},
  rules:[
   {on:'fire',wait:.24,sound:1040,do:[{spawn:'bolt',at:'here',aim:'ray',speed:120,keep:['credit']}]},
   {on:'touch',when:{who:'bolt',what:'rock'},do:[{harm:'what',by:'damage'},{remove:'who'}]},
   {on:'landed',when:{who:'bolt'},do:[{remove:'who'}]},
   {on:'ended',when:{who:'big'},sound:150,do:[{spawn:'mid',count:2,at:'who',spread:1.9,speed:3,keep:['motion']}]},
   {on:'ended',when:{who:'mid'},sound:210,do:[{spawn:'small',count:2,at:'who',spread:1.2,speed:4,keep:['motion']}]},
   {on:'ended',when:{who:'small'},if:{rocks:0},add:{wave:1,next:1},say:'Wave {wave}',do:[{setup:'start',after:2}]}
  ]
 }
 // Made from one sentence: "make a game where wolves raid my camp".
 const raid={
  round:2,blade:1,
  kinds:{
   camp:{name:'Your camp',look:'camp',r:3.2,rests:0,fixed:true,solid:false,hp:100,team:'home',paint:0x4fd1a5,mark:'Your camp',markFrom:12,markUp:4.2,markColor:'#83f6c4'},
   wolf:{name:'Wolf',look:'Grey wolf',hp:2,speed:5.5,damage:.5,worth:1,team:'pack',mark:'Wolf',markFrom:14,markUp:1,markColor:'#ffb09a',mind:[{seek:'camp',stop:2.4}]}
  },
  tally:{wolves:'wolf'},
  rules:[
   {on:'touch',when:{who:['round','blade'],what:'wolf'},do:[{harm:'what',by:'damage'}]},
   {on:'touch',when:{who:'vehicle',what:'wolf',speed:{min:4}},do:[{harm:'what',by:2}]},
   {on:['touch','stay'],when:{who:'wolf',what:'camp'},do:[{harm:'what',by:'damage'}]},
   {on:'beat',every:{seconds:14},if:{sent:{below:'$pack'}},add:{sent:'$wave'},say:'More wolves are coming',do:[{spawn:'wolf',count:'$wave',at:'camp',ring:[50,65]}]}
  ]
 }
 // Rows of small aliens on a hillside. Nobody scripts their path: each one
 // keeps on, turns back at the edge, and copies the neighbour that turned.
 const ranks=[{turn:'back',step:2.5},{match:'glim',within:6.5},{go:'on',speed:'$pace'}]
 const glim={tags:['glim'],r:1,kg:30,hp:1,hover:1.7,turn:9,ghost:true,faces:'near',passes:['glim','flag'],mind:ranks}
 const slope={
  kinds:{
   bell:{name:'Bell glim',look:'bell',...glim,worth:30,paint:0xe05fb0},
   walker:{name:'Walker glim',look:'walker',...glim,worth:20,paint:0x45c9b0},
   lantern:{name:'Lantern glim',look:'lantern',...glim,worth:10,paint:0xf0a53a},
   scout:{name:'Scout',look:'lantern',size:1.4,r:1.6,kg:60,hp:1,life:5.4,ghost:true,bound:false,faces:'near',worth:150,paint:0x8a7bff,passes:['glim','flag','sting']},
   boulder:{name:'Boulder',look:'rock',r:1.1,rests:.7,kg:900,hp:6,fixed:true},
   flag:{name:'Edge',look:'camp',size:.5,r:.5,rests:0,fixed:true,solid:false,paint:0xf5e9c8},
   sting:{name:'Spark',look:'bolt',size:.34,r:.35,kg:1,life:9,bound:false,breaks:true,paint:0xff6a4d,passes:['glim','sting','flag','scout']},
   bolt:{name:'Bolt',look:'bolt',size:.3,r:.45,kg:2,life:1.6,damage:1,bound:false,breaks:true,paint:0x8ef3ff,passes:['player','bolt','flag']}
  },
  tally:{glims:'glim'},
  rules:[
   {on:'fire',wait:.3,sound:1040,do:[{spawn:'bolt',at:'here',aim:'ray',speed:90,keep:['credit']}]},
   {on:'beat',every:{seconds:1.5},do:[{spawn:'sting',any:'glim',aim:'player',speed:11}]},
   {on:'beat',every:{seconds:25},sound:520,do:[{setup:'scout'}]},
   {on:'touch',when:{who:'bolt',what:['glim','scout']},do:[{harm:'what',by:'damage'},{remove:'who'}]},
   {on:'touch',when:{who:['bolt','sting'],what:'boulder'},do:[{harm:'what',by:1},{remove:'who'}]},
   {on:'touch',when:{who:'bolt',what:'sting'},do:[{remove:'who'},{remove:'what'}]},
   {on:'touch',when:{who:'sting',what:'player'},do:[{remove:'who'}]},
   {on:'touch',when:{who:'glim',what:'boulder'},do:[{remove:'what'}]},
   {on:'landed',do:[{remove:'who'}]},
   {on:'ended',when:{who:'glim'},add:{pace:'$haste'},sound:300,more:true},
   {on:'ended',when:{who:'glim'},if:{glims:0},add:{wave:1,fresh:.5},set:{pace:'$fresh'},do:[{setup:'start',after:3}]}
  ]
 }
 // Gates to run through, each somewhere new.
 const gate={name:'Gate',tags:['gate'],look:'camp',rests:0,fixed:true,solid:false,worth:100,paint:0xffc93c}
 const course={kinds:{gate:{...gate,r:3.4},wide:{...gate,size:2,r:7}},rules:[]}
 // A small ring of trade. Every deal is a row that says who gives what. What is
 // left of one is worth something to the next: peel feeds the pig.
 const stall={look:'camp',r:3.4,rests:0,fixed:true,solid:false,markUp:4.2,markFrom:5}
 const near=what=>({on:['touch','stay'],when:{who:'player',what}})
 const fair={
  blade:1,
  goods:{coins:['coin','coins'],apple:['apple','apples'],pie:['pie','pies'],peel:['peel','peel'],truffle:['truffle','truffles'],food:['food']},
  player:{has:{coins:6},room:{apple:6,pie:4,peel:8,truffle:3}},
  mine:{coins:'coins',apples:'apple',pies:'pie',peel:'peel',truffles:'truffle'},
  kinds:{
   orchard:{name:'Orchard',...stall,paint:0xd9483b,mark:'Orchard',markColor:'#ffb0a4',shows:['apple'],has:{apple:8},room:{apple:8},makes:{apple:{every:5}}},
   bakery:{name:'Bakery',...stall,paint:0xf0a53a,mark:'Bakery',markColor:'#ffd58e'},
   inn:{name:'Inn',...stall,paint:0x4b7de0,mark:'Inn',markColor:'#a9c8ff',shows:['coins'],has:{coins:48},room:{coins:96},makes:{coins:{every:3,count:3}}},
   pig:{name:'Pig',look:'Pig',solid:false,r:2.4,speed:1,mark:'Hungry pig',markFrom:5,markUp:1.4,markColor:'#ffc4dc'},
   thief:{name:'Thief',look:'Raccoon',hp:1,speed:6.5,size:1.3,mark:'Thief',markFrom:4,markUp:.9,markColor:'#ff9c8a',mind:[{seek:'player',stop:.2}]}
  },
  deals:{
   buy:{who:{gives:{coins:1}},what:{gives:{apple:1}}},
   gift:{what:{gives:{apple:1}}},
   bake:{who:{gives:{apple:2},left:{pie:1,peel:1}},what:{gets:{}}},
   sale:{who:{gives:{pie:1}},what:{gives:{coins:12}}},
   fine:{who:{gives:{truffle:1}},what:{gives:{coins:25}}},
   feed:{who:{gives:{peel:2},left:{truffle:1}},what:{gets:{food:2}}},
   theft:{part:true,what:{gives:{coins:10}}},
   back:{part:true,who:{gives:{coins:100}}}
  },
  rules:[
   {...near('orchard'),if:{coins:{min:1}},do:[{deal:'buy'}]},{...near('orchard'),if:{coins:0},do:[{deal:'gift'}]},
   {...near('bakery'),do:[{deal:'bake'}]},{...near('pig'),do:[{deal:'feed'}]},{...near('inn'),do:[{deal:'sale'},{deal:'fine'}]},
   {on:'touch',when:{who:'thief',what:'player'},do:[{deal:'theft'},{change:'who',to:{mind:[{flee:'player'}]}}]},
   {on:'touch',when:{who:['round','blade'],what:'thief'},do:[{harm:'what',by:'damage'}]},
   {on:'ended',when:{who:'thief',by:'player'},do:[{deal:'back',with:'player'}]}
  ]
 }
 return [
  {id:'hunt',name:'Timed hunt',note:'Find a big buck before time runs out',icon:'hunt',equip:4,charisma:0,
   intro:'Follow the arrow to the deer. Females and young cost points',
   guide:toWater(toBuck),chain:{seconds:45,most:3},nudge:hunting,
   vars:{score:0,bucks:0,mistakes:0,best:0,minutes:5,trophy:0,found:0,watered:0},
   modes:[
    {id:'five',name:'5 minutes',note:'Score as much as you can',set:{minutes:5},medals:[150,500,1000]},
    {id:'ten',name:'10 minutes',note:'Score as much as you can',set:{minutes:10},medals:[300,1000,2000]},
    {id:'trophy',name:'Trophy buck',note:'10 antler points or more, in 10 minutes',set:{minutes:10,trophy:10},
     guide:toWater({to:['Elk','Red deer'],when:{sex:'male',points:{min:'$trophy'}},say:'Trophy buck'}),nudge:{after:60,say:['The arrow points to a buck with 10 antler points or more']},
     narrator:{keep:[{animal:'Elk',when:{sex:'male',points:{min:'$trophy'}},count:2,near:'pond',ring:[14,110],otherwise:[120,240],after:30}]}}
   ],
   minutes:'$minutes',
   show:[['Score','{score}'],['Bucks','{bucks}']],
   narrator:{setup:{start:[water]},keep:drinkers},rules:[arrived,...bucks],
   end:[{if:{found:{min:1}}}],
   results:[
    {if:{found:{min:1}},title:'Trophy taken',tone:'good',text:'{best} antler points. Score {score}, with {left} to spare'},
    {if:{trophy:{min:1}},title:'No trophy this time',text:'Best buck: {best} antler points. Score {score}'},
    ...hunted
   ]},
  // One place with one set of rules. Only the goal differs.
  {id:'camps',name:'Rival camps',note:'Hunt, or feed your camp before the rival does',icon:'camp',equip:4,charisma:0,solo:true,scene:meadow,
   narrator:{setup:{start:[{kind:'camp',at:[7,16]},{kind:'post',name:'post',at:[-45,85]}]},keep:[{kind:'drone',near:'post',home:'post',count:1,after:30},...herd]},
   intro:'A rival drone collects the food that animals leave. You can carry 3',
   vars:{score:0,bucks:0,mistakes:0,best:0,trophy:0,found:0,rival:0,stored:0,need:6,minutes:10},minutes:'$minutes',
   modes:[
    {id:'supply',name:'Stock the camp',note:'Bring 6 food home. A hunt alone is worth nothing',
     guide:[{to:'camp',when:{friendly:true,room:false},say:'Your camp'},{to:'food',when:{free:true},within:70,say:'Food'},{to:'camp',when:{friendly:true,carrying:{min:1}},say:'Your camp'},{to:['Red deer','Elk'],say:'Deer'}],
     nudge:{after:50,say:['Every deer leaves food. The arrow shows the nearest one','Shoot the rival drone to win half a minute']},
     show:[['Score','{score}'],['Food','{stored} of {need}'],['Rival','{rival}']],
     rules:[
      {on:'delivered',when:{team:'home'},add:{score:'worth',stored:1},say:'Food stored · {gain}',tone:'good'},
      {on:'delivered',when:{team:'rival'},add:{rival:1},say:'The rival got one',tone:'bad'},
      {on:'taken',when:{by:'player'},say:'Food picked up · Take it to your camp'}
     ],
     end:[{if:{stored:{min:'$need'}}},{if:{rival:{min:'$need'}}}],
     results:[
      {if:{stored:{min:'$need'}},title:'Camp stocked',tone:'good',text:'Score {score}, with {left} to spare. The rival got {rival}'},
      {if:{rival:{min:'$need'}},title:'The rival was faster',text:'You stored {stored} of {need}'},
      {title:'Time is up',text:'You stored {stored} of {need}. The rival got {rival}'}]},
    {id:'bucks',name:'Best buck',note:'Only the hunt counts. Food is worth nothing',
     guide:[toBuck],chain:{seconds:45,most:3},nudge:hunting,medals:[300,1000,2000],
     show:[['Score','{score}'],['Bucks','{bucks}']],rules:bucks,results:hunted}
   ],
   rules:[{on:'ended',when:{who:'drone',by:'player'},say:'Rival drone down for 30 seconds'}],
   results:[{title:'Time is up',text:'Score {score}'}]},
  {id:'storm',name:'Rock storm',note:'Break drifting rocks before they hit you',icon:'storm',equip:4,solo:true,scene:storm,
   intro:'Aim up and hold the trigger. Hits in quick succession score up to four times as much',
   guide:[{to:'rock',within:34,count:3,edge:true,tone:'bad',more:true},{to:'rock',say:'Rock'}],chain:{seconds:2.5,most:4},nudge:{after:20,say:['The arrows show rocks you can’t see. Red ones are close','Hold the trigger and sweep across a rock']},
   narrator:{setup:{start:[{kind:'big',count:'$next',most:12,near:'player',ring:[30,50],up:[8,22],speed:5}]}},
   vars:{score:0,wave:1,next:4,rocks:0,shields:3,minutes:5},minutes:'$minutes',
   modes:[{id:'five',name:'5 minutes',note:'3 shields, a bigger wave each time',set:{minutes:5},medals:[2000,6000,12000]},{id:'hard',name:'One shield',note:'One hit ends it',set:{shields:1,minutes:10},medals:[1500,5000,10000]}],
   show:[['Score','{score}'],['Shields','{shields}'],['Wave','{wave}']],
   rules:[
    {on:'ended',when:{who:'rock',by:'player'},add:{score:'worth'}},
    {on:'touch',when:{who:'rock',what:'player'},wait:1.5,add:{shields:-1},say:'Hit · {shields} shields left',tone:'bad'}
   ],
   end:[{if:{shields:{max:0}}}],
   results:[{if:{shields:{max:0}},title:'Shields gone',text:'Score {score}, wave {wave}'},{title:'You held out',tone:'good',text:'Score {score}, wave {wave}'}]},
  {id:'march',name:'Glim march',note:'Rows of aliens come down a hill at you',icon:'march',equip:4,solo:true,scene:slope,
   intro:'Step left and right, aim up and fire. Quick hits in a row score up to four times as much',
   guide:[{to:'scout',say:'Scout'}],chain:{seconds:1.6,most:4},nudge:{after:15,say:['Hide behind a boulder when sparks come down','Shoot the outer files first, so the rest walk farther before they come closer']},
   narrator:{
    field:{width:46,ahead:66,behind:0,face:'uphill'},
    controls:{side:true,run:true,tilt:[-30,50],use:true},
    setup:{
     start:[
      {kind:'player',at:[0,0]},
      {kind:'bell',grid:[8,1],gap:3.6,at:[0,60,8.4],move:[1,0,0]},{kind:'walker',grid:[8,2],gap:3.6,rise:2.1,at:[0,52.8,4.2],move:[1,0,0]},{kind:'lantern',grid:[8,2],gap:3.6,rise:2.1,at:[0,45.6],move:[1,0,0]},
      {kind:'boulder',grid:[4,1],gap:10,at:[0,9]},
      {kind:'flag',grid:[2,1],gap:46,at:[0,2]},{kind:'flag',grid:[2,1],gap:46,at:[0,34]},{kind:'flag',grid:[2,1],gap:46,at:[0,66]}],
     scout:[{kind:'scout',at:[-23,65,15],move:[9,0,0]}]}},
   vars:{score:0,wave:1,last:3,glims:0,shields:5,pace:2,fresh:2,haste:.06},
   modes:[{id:'three',name:'3 rounds',note:'Each round is faster',set:{last:3},medals:[1500,3500,6000]},{id:'endless',name:'No end',note:'See how many rounds you last',set:{last:999},medals:[2500,7000,15000]}],
   show:[['Score','{score}'],['Shields','{shields}'],['Round','{wave}'],['Left','{glims}']],
   rules:[
    {on:'ended',when:{who:['glim','scout'],by:'player'},add:{score:'worth'},more:true},
    {on:'ended',when:{who:'scout',by:'player'},say:'Scout down · {gain}',tone:'good'},
    {on:'ready',when:{value:'start'},if:{wave:{min:2}},say:'Round {wave}'},
    {on:'touch',when:{who:'sting',what:'player'},wait:1,add:{shields:-1},say:'Hit · {shields} shields left',tone:'bad'},
    {on:'touch',when:{who:'glim',what:'player'},set:{shields:0}},
    {on:'edge',when:{who:'glim',value:'near'},set:{shields:0}}
   ],
   end:[{if:{shields:{max:0}}},{if:{wave:{above:'$last'}}}],
   results:[{if:{shields:{max:0}},title:'The hill is theirs',text:'Score {score}, round {wave}'},{title:'You held the hill',tone:'good',text:'All {last} rounds, score {score}'}]},
  {id:'raid',name:'Wolf raid',note:'Keep the wolves off your camp',icon:'camp',equip:4,solo:true,scene:raid,
   intro:'Wolves come from every side. The red arrows show those nearest to your camp',
   guide:[{to:'wolf',near:'camp',count:3,edge:true,tone:'bad',more:true},{to:'wolf',near:'camp',say:'Wolf',tone:'bad'}],
   narrator:{setup:{start:[{kind:'camp',name:'camp',at:[0,9]},{kind:'wolf',count:3,ring:[50,65]}]}},
   vars:{score:0,camp:100,sent:3,pack:12,wave:3,wolves:0,minutes:6},minutes:'$minutes',
   modes:[{id:'dozen',name:'12 wolves',note:'Three at a time',set:{pack:12,wave:3}},{id:'pack',name:'33 wolves',note:'Six at a time',set:{pack:33,wave:6,minutes:8}}],
   show:[['Wolves down','{score} of {pack}'],['Camp','{camp}%']],
   rules:[
    {on:'ended',when:{who:'wolf',by:'player'},add:{score:'worth'},say:'Wolf down · {score} of {pack}',tone:'good'},
    {on:'ended',when:{who:'camp'},set:{camp:0}},
    {on:'hurt',when:{who:'camp'},set:{camp:'left'},more:true},
    {on:'hurt',when:{who:'camp'},wait:8,say:'Wolves are at your camp',tone:'bad'}
   ],
   end:[{if:{camp:{max:0}}},{if:{score:{min:'$pack'}}}],
   results:[
    {if:{camp:{max:0}},title:'The camp is gone',text:'You stopped {score} of {pack} wolves'},
    {if:{score:{min:'$pack'}},title:'The camp is safe',tone:'good',text:'All {pack} wolves stopped, with {camp}% of the camp left'},
    {title:'You held out',tone:'good',text:'{score} wolves stopped, {camp}% of the camp left'}]},
  {id:'fair',name:'Market day',note:'Buy, bake, sell, and mind the thief',icon:'market',equip:4,solo:true,scene:fair,
   intro:'Buy apples, bake pies and sell them at the inn. Walk up to a stall to trade. The arrow shows what comes next',
   narrator:{setup:{start:[{kind:'orchard',ring:[18,30],steep:.2},{kind:'bakery',ring:[25,42],steep:.2},{kind:'inn',ring:[30,50],steep:.2},{kind:'pig',ring:[20,45],steep:.2}]},
    keep:[{kind:'thief',count:'$thieves',ring:[40,60],after:20}]},
   vars:{score:0,coins:6,apples:0,pies:0,peel:0,truffles:0,thieves:1,minutes:5},minutes:'$minutes',
   guide:[{to:'thief',edge:true,tone:'bad',within:40,more:true},{to:'inn',if:{truffles:{min:1}},say:'Sell a truffle'},{to:'inn',if:{pies:{min:3}},say:'Sell pies'},{to:'bakery',if:{apples:{min:4}},say:'Bake pies'},
    {to:'bakery',if:{apples:{min:2},pies:{min:1}},say:'Bake pies'},{to:'inn',if:{pies:{min:1}},say:'Sell pies'},{to:'pig',if:{peel:{min:2}},say:'Feed the pig'},{to:'orchard',say:'Buy apples'}],
   modes:[{id:'five',name:'5 minutes',note:'One thief',set:{minutes:5},medals:[60,150,300]},{id:'busy',name:'Three thieves',note:'5 minutes, and they are quick',set:{minutes:5,thieves:3},medals:[50,120,240]}],
   show:[['Earned','{score}'],['Coins','{coins}'],['Apples','{apples}'],['Pies','{pies}'],['Peel','{peel}']],
   rules:[
    {on:'dealt',when:{value:['sale','fine']},add:{score:'coins'},say:'Sold {gave} · {gain}',tone:'good'},
    {on:'dealt',when:{value:['buy','gift']},say:'You got {got}',sound:620},
    {on:'dealt',when:{value:'bake'},say:'{gave} became {got}',sound:760},
    {on:'dealt',when:{value:'feed'},say:'The pig ate your peel and dug up {got}',tone:'good'},
    {on:'dealt',when:{value:'theft'},say:'The thief took {got}. Shoot to get it back',tone:'bad'},
    {on:'dealt',when:{value:'back'},say:'You got {gave} back',tone:'good'},
    {on:'refused',when:{value:['buy','gift','bake'],why:'full'},wait:4,say:'You can’t carry more {good}'},
    {on:'refused',when:{value:'bake',why:'short'},if:{pies:0},wait:4,say:'Bring 2 apples for a pie'},
    {on:'refused',when:{value:'buy',why:'short'},wait:4,say:'No apples left. More are ripening'}
   ],
   results:[{if:{score:{min:1}},title:'The market closes',tone:'good',text:'You earned {score} coins and have {coins} left'},{title:'The market closes',text:'Nothing sold. Bring pies to the inn'}]},
  // One gate at a time, and the clock only stretches for those who hurry.
  {id:'gates',name:'Gate run',note:'Follow the arrow from gate to gate',icon:'dash',solo:true,scene:course,
   intro:'Follow the arrow. Every gate gives you more time, and gates in a row score more',
   guide:[{to:'gate',say:'Gate',close:0}],
   vars:{score:0,gates:0,bonus:9,least:4,minutes:.5},minutes:'$minutes',
   modes:[
    {id:'foot',name:'On foot',note:'Gates about 100 m apart',medals:[1500,5000,10000],chain:{seconds:10,most:5},
     narrator:{setup:{start:[{kind:'gate',ring:[70,100],steep:.22}]}},rules:[{on:'touch',when:{who:'player',what:'gate'},do:[{remove:'what'},{spawn:'gate',at:'who',ring:[70,130],steep:.22}]}]},
    {id:'wheels',name:'Riding or driving',note:'Gates 200 to 350 m apart',set:{bonus:20,least:10,minutes:1},medals:[1500,5000,10000],chain:{seconds:20,most:5},
     narrator:{setup:{start:[{kind:'wide',ring:[180,260],steep:.22}]}},rules:[{on:'touch',when:{who:'player',what:'gate'},do:[{remove:'what'},{spawn:'wide',at:'who',ring:[200,350],steep:.22}]}]}
   ],
   show:[['Score','{score}'],['Gates','{gates}']],
   rules:[{on:'touch',when:{who:'player',what:'gate'},time:'$bonus',add:{score:100,gates:1,bonus:-1},max:{bonus:'$least'},say:'{time} more seconds · {gain}',tone:'good'}],
   results:[{if:{gates:{min:1}},title:'Time is up',tone:'good',text:'{gates} gates, score {score}'},{title:'Time is up',text:'No gate this time. Follow the arrow'}]},
  {id:'dash',name:'Distance dash',note:'10 points for every 100 m',icon:'dash',
   intro:'Every 100 m on foot, on an animal or in a vehicle scores 10. Flying does not count',
   vars:{score:0,hundreds:0,minutes:2},
   modes:[{id:'two',name:'2 minutes',note:'On foot, riding or driving',set:{minutes:2},medals:[60,150,300]},{id:'five',name:'5 minutes',note:'On foot, riding or driving',set:{minutes:5},medals:[150,400,800]}],
   minutes:'$minutes',
   show:[['Score','{score}'],['Distance','{hundreds}00 m']],
   rules:[{on:'travel',when:{by:['foot','animal','vehicle']},every:{metres:100},add:{score:10,hundreds:1}}],
   results:[{title:'Time is up',tone:'good',text:'Score {score}. You covered {hundreds}00 m'}]}
 ]
})()
