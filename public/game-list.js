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
   {on:'beat',every:{seconds:1.5},do:[{spawn:'sting',any:'glim',aim:'player',speed:13}]},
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
 return [
  {id:'hunt',name:'Timed hunt',note:'Find a big buck before time runs out',icon:'hunt',equip:4,
   intro:'Big bucks score by antler points and weight. Females and young cost points',
   vars:{score:0,bucks:0,mistakes:0,best:0,minutes:5,trophy:0,found:0},
   modes:[
    {id:'five',name:'5 minutes',note:'Score as much as you can',set:{minutes:5}},
    {id:'ten',name:'10 minutes',note:'Score as much as you can',set:{minutes:10}},
    {id:'trophy',name:'Trophy buck',note:'10 antler points or more, in 10 minutes',set:{minutes:10,trophy:10},
     narrator:{keep:[{animal:'Elk',when:{sex:'male',points:{min:'$trophy'}},count:2,ring:[120,240],after:30}]}}
   ],
   minutes:'$minutes',
   show:[['Score','{score}'],['Bucks','{bucks}']],
   narrator:{keep:herd},rules:bucks,
   end:[{if:{found:{min:1}}}],
   results:[
    {if:{found:{min:1}},title:'Trophy taken',tone:'good',text:'{best} antler points. Score {score}, with {left} to spare'},
    {if:{trophy:{min:1}},title:'No trophy this time',text:'Best buck: {best} antler points. Score {score}'},
    ...hunted
   ]},
  // One place with one set of rules. Only the goal differs.
  {id:'camps',name:'Rival camps',note:'Hunt, or feed your camp before the rival does',icon:'camp',equip:4,solo:true,scene:meadow,
   narrator:{setup:{start:[{kind:'camp',at:[7,16]},{kind:'post',name:'post',at:[-45,85]}]},keep:[{kind:'drone',near:'post',home:'post',count:1,after:30},...herd]},
   intro:'A rival drone collects the food that animals leave. You can carry 3',
   vars:{score:0,bucks:0,mistakes:0,best:0,trophy:0,found:0,rival:0,stored:0,need:6,minutes:10},minutes:'$minutes',
   modes:[
    {id:'supply',name:'Stock the camp',note:'Bring 6 food home. A hunt alone is worth nothing',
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
     show:[['Score','{score}'],['Bucks','{bucks}']],rules:bucks,results:hunted}
   ],
   rules:[{on:'ended',when:{who:'drone',by:'player'},say:'Rival drone down for 30 seconds'}],
   results:[{title:'Time is up',text:'Score {score}'}]},
  {id:'storm',name:'Rock storm',note:'Break drifting rocks before they hit you',icon:'storm',equip:4,solo:true,scene:storm,
   intro:'Aim up and hold the trigger. Rocks split in two. Small ones score most',
   narrator:{setup:{start:[{kind:'big',count:'$next',most:12,near:'player',ring:[30,50],up:[8,22],speed:5}]}},
   vars:{score:0,wave:1,next:4,rocks:0,shields:3,minutes:5},minutes:'$minutes',
   modes:[{id:'five',name:'5 minutes',note:'3 shields, a bigger wave each time',set:{minutes:5}},{id:'hard',name:'One shield',note:'One hit ends it',set:{shields:1,minutes:10}}],
   show:[['Score','{score}'],['Shields','{shields}'],['Wave','{wave}']],
   rules:[
    {on:'ended',when:{who:'rock',by:'player'},add:{score:'worth'}},
    {on:'touch',when:{who:'rock',what:'player'},wait:1.5,add:{shields:-1},say:'Hit · {shields} shields left',tone:'bad'}
   ],
   end:[{if:{shields:{max:0}}}],
   results:[{if:{shields:{max:0}},title:'Shields gone',text:'Score {score}, wave {wave}'},{title:'You held out',tone:'good',text:'Score {score}, wave {wave}'}]},
  {id:'march',name:'Glim march',note:'Rows of aliens come down a hill at you',icon:'march',equip:4,solo:true,scene:slope,
   intro:'Step left and right, aim up the hill and fire. Hide behind the boulders. Don’t let them reach you',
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
   vars:{score:0,wave:1,last:3,glims:0,shields:4,pace:2,fresh:2,haste:.06},
   modes:[{id:'three',name:'3 rounds',note:'Each round is faster',set:{last:3}},{id:'endless',name:'No end',note:'See how many rounds you last',set:{last:999}}],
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
   intro:'Wolves come from every side. Each one is worth a point. Don’t let them tear down the camp',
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
  {id:'dash',name:'Distance dash',note:'10 points for every 100 m',icon:'dash',
   intro:'Every 100 m on foot, on an animal or in a vehicle scores 10. Flying does not count',
   vars:{score:0,hundreds:0,minutes:2},
   modes:[{id:'two',name:'2 minutes',note:'On foot, riding or driving',set:{minutes:2}},{id:'five',name:'5 minutes',note:'On foot, riding or driving',set:{minutes:5}}],
   minutes:'$minutes',
   show:[['Score','{score}'],['Distance','{hundreds}00 m']],
   rules:[{on:'travel',when:{by:['foot','animal','vehicle']},every:{metres:100},add:{score:10,hundreds:1}}],
   results:[{title:'Time is up',tone:'good',text:'Score {score}. You covered {hundreds}00 m'}]}
 ]
})()
