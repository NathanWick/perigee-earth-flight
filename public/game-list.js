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
 // The same rows, played from above with a cannon. The slider, the button, the
 // lives and the score are things of the game too, and stand on the screen.
 const row={hover:1.7,ghost:true},ship=['......a......','.....aaa.....','.....aaa.....','.aaaaaaaaaaa.','aaaaaaaaaaaaa','aabaaabaaabaa','aaaaaaaaaaaaa']
 const arcade={
  models:{cannon:{parts:[{shape:'box',at:[0,0,-.35],size:[2,3.4,.9],color:'#37c98f'},{shape:'box',at:[.1,0,.3],size:[1.3,2,.6],color:'#83f6c4'},{shape:'tube',at:[1.1,0,.35],size:[.5,.5,1.8],turn:[0,-90,0],color:'#e8fff5'}]}},
  pictures:{
   ship:{size:[13,7],parts:[{shape:'pixels',rows:ship,colors:{a:'#83f6c4',b:'#0b1d29'}}]},
   bolt:{size:[10,10],parts:[{shape:'pixels',rows:['...aa.','..aa..','.aaaa.','...aa.','..aa..','.aa...'],colors:{a:'#ffda84'}}]},
   track:{size:[60,10],parts:[{shape:'box',at:[30,5],size:[59,9],round:4.5,color:'#07131fd8',edge:'#83f6c4',wide:.5},{shape:'line',points:[[7,5],[53,5]],color:'#83f6c455',wide:.5},
    ...[12,21,30,39,48].map(x=>({shape:'ball',at:[x,5],size:1.1,color:'#83f6c4'})),{shape:'shape',points:[[2.4,5],[4.4,3.4],[4.4,6.6]],color:'#83f6c4'},{shape:'shape',points:[[57.6,5],[55.6,3.4],[55.6,6.6]],color:'#83f6c4'}]}},
  kinds:{
   ...Object.fromEntries(['bell','walker','lantern'].map(k=>[k,{...slope.kinds[k],passes:['glim']}])),
   cannon:{name:'Cannon',look:'cannon',r:1.5,kg:900,by:'player',speed:19,mind:[{steer:'slider'}],faces:'ahead',...row,hover:1},
   wall:{name:'Wall',look:'crate',r:1.3,rests:.8,kg:900,hp:6,fixed:true},
   sting:{name:'Spark',look:'bolt',size:.4,r:.4,kg:1,life:9,bound:false,paint:0xff6a4d,passes:['glim','sting','player'],...row},
   bolt:{name:'Bolt',look:'bolt',size:.4,r:.55,kg:2,life:1.3,damage:1,bound:false,paint:0x8ef3ff,passes:['player','bolt','cannon'],...row},
   slider:{name:'Steering',screen:{form:'slider',dock:'bottom',size:[56,10],picture:'track',knob:'ship'}},
   fire:{name:'Fire',screen:{form:'button',dock:'bottom right',size:16,picture:'bolt',color:'#ffda84',again:.34}},
   board:{name:'Score board',screen:{form:'board',dock:'top',letters:'arcade',rows:[['Score','{score}'],['Round','{wave}'],['Left','{glims}']]}},
   lives:{name:'Lives',screen:{form:'picture',dock:'top left',picture:'ship',size:[7,4],count:'$lives'}},
   alarm:{name:'Alarm',life:2.2,screen:{form:'board',dock:'middle',letters:'arcade',color:'#ff8f7a',title:'Hit!',text:'{lives} left'}}
  },
  tally:{glims:'glim'},
  rules:[
   {on:'act',when:{value:'fire'},sound:1040,do:[{spawn:'bolt',any:'cannon',aim:'ahead',speed:48,keep:['credit']}]},
   {on:'beat',every:{seconds:1.4},do:[{spawn:'sting',any:'glim',aim:'near',speed:12}]},
   {on:'touch',when:{who:'bolt',what:'glim'},do:[{harm:'what',by:'damage'},{remove:'who'}]},
   {on:'touch',when:{who:['bolt','sting'],what:'wall'},do:[{harm:'what',by:1},{remove:'who'}]},
   {on:'touch',when:{who:'bolt',what:'sting'},do:[{remove:'who'},{remove:'what'}]},
   {on:'touch',when:{who:'sting',what:'cannon'},do:[{remove:'who'},{spawn:'alarm'}],more:true},
   {on:'touch',when:{who:'glim',what:'wall'},do:[{remove:'what'}]},
   {on:'ended',when:{who:'glim'},add:{pace:'$haste'},sound:300,more:true},
   {on:'ended',when:{who:'glim'},if:{glims:0},add:{wave:1,fresh:.5},set:{pace:'$fresh'},do:[{setup:'rows',after:2}]}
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

 // ---- A small farm --------------------------------------------------------
 // Seen from above through a long lens, in spring, with a screen of its own.
 // The plants, the animals, the people and the tools are the world's. A plot
 // is one thing that turns into the next: soil, bed, seed, sprout, ripe.
 // Watered plants grow overnight.
 const box=(size,at,color,more={})=>({shape:'box',size,at,color,...more}),ball=(size,at,color,more={})=>({shape:'ball',size,at,color,...more}),tube=(size,at,color,more={})=>({shape:'tube',size,at,color,...more})
 const pair=f=>[1,-1].flatMap(f),soils={weeds:['#7d5a38','#8a6540'],bed:['#7a4c2e','#935f3a'],wet:['#40261a','#523224']}
 const crops=[
  {id:'turnip',name:'Turnip',of:'Turnip',nights:2,size:1.6,rows:[2,2],gap:.85,seeds:'turnips',yields:4,load:16},
  {id:'straw',name:'Strawberry',of:'Strawberry',nights:3,size:2.4,rows:[2,2],gap:.85,seeds:'straws',yields:5,load:24,again:1},
  {id:'berry',name:'Moonberry',of:'Blueberry',nights:3,size:1.5,rows:[2,1],gap:.9,seeds:'berries',yields:6,load:42,again:1},
  {id:'pumpkin',name:'Pumpkin',of:'Pumpkin',nights:4,size:1.6,rows:[1,1],seeds:'pumpkins',yields:1,load:64}
 ]
 const farmModels=Object.fromEntries(Object.entries(soils).map(([k,[c,d]])=>[k,{parts:[box([1.985,1.985,.2],[0,0,.0],c,{shine:k==='wet'?.35:.05}),...k==='weeds'?[]:[-.72,-.24,.24,.72].map(y=>tube([.4,.4,1.86],[0,y,.06],d,{turn:[0,90],shine:k==='wet'?.4:.05}))]}]))
 const bed={rests:0,r:.95,fixed:true,solid:false}
 const plots={soil:{name:'Weedy soil',look:'weeds',tags:['plot'],plant:{of:'Daisy',grown:.8,rows:[2,2],gap:.8,size:.9,up:.08},...bed},bed:{name:'Bed',look:'bed',tags:['plot'],...bed}},growth=[]
 for(const {id,name,nights,of,size,rows,gap} of crops){
  const plant=grown=>({of,size,rows,...gap&&{gap},up:.16,grown})
  for(let n=0;n<nights;n++)for(const wet of [false,true])
   plots[id+n+(wet?'wet':'')]={name:name+(n?' sprout':' seeds'),look:wet?'wet':'bed',tags:['plot',wet?'wet':'dry'],plant:plant(n?.12+.7*n/nights:.07),...bed}
  plots[id]={name,look:'bed',tags:['plot','ripe'],plant:plant(1),...bed}
  // The oldest first, so that nothing grows twice in one night.
  for(let n=nights;n--;)growth.push({all:id+n+'wet',to:{kind:n===nights-1?id:id+(n+1)}})
 }
 const timber='#b98855',cream='#fff0cf',roof='#e0644c',post=(x,y,h=1)=>[tube([.17,.17,h],[x,y,h/2],timber),ball(.24,[x,y,h+.02],'#fff3dc')]
 Object.assign(farmModels,{
  cottage:{parts:[box([5,4.6,2.5],[0,0,1.25],cream),...pair(e=>[box([5.9,3.3,.3],[0,1.36*e,3.2],roof,{turn:[0,0,36*e]}),box([.12,.95,.95],[-2.53,1.45*e,1.45],'#ffe08a',{glow:true}),box([.3,1.15,.24],[-2.62,1.45*e,.82],'#8f5b34'),box([.16,1.7,.18],[-2.98,.68*e,3.68],'#fff3dc',{turn:[0,0,36*e]})]),
   ...[0,1,2,3,4,5].map(i=>box([4.9,4-.68*i,.26],[0,0,2.6+.25*i],cream)),tube([.44,.44,6],[0,0,4.12],'#c94f3b',{turn:[0,90]}),box([.16,1.1,1.35],[-2.5,0,.7],'#5f9c8c'),tube([1.1,1.1,.16],[-2.5,0,1.38],'#5f9c8c',{turn:[0,90]}),ball(.14,[-2.62,.34,.85],'#ffd75e',{shine:.8}),
   box([.8,.8,1.9],[1.2,1.3,3.7],'#c98f6b'),box([1,1,.2],[1.2,1.3,4.7],'#8f5b45'),box([.9,1.7,.14],[-3,0,.07],'#d8c6a5')]},
  wagon:{parts:[box([2.8,1.6,.8],[0,0,1],'#c98a50'),...[-.96,-.32,.32,.96].map((x,i)=>box([.66,2.3,.12],[x,0,2.75],i%2?'#fff3d6':'#f0786a')),...pair(e=>[1.3,-1.3].map(x=>tube([.1,.1,1.4],[x,.72*e,2],'#8f5b34'))),...pair(e=>[1,-1].map(x=>tube([.95,.95,.18],[x,.95*e,.48],'#7c4a2a',{turn:[0,0,90]}))),
   ...pair(e=>[1,-1].map(x=>ball(.28,[x,1.02*e,.48],'#ffd75e'))),ball([.62,.62,.48],[.7,.2,1.55],'#ff9234'),ball(.36,[0,-.35,1.55],'#7d5cff'),ball(.36,[.05,.2,1.55],'#f6eef4')]},
  coop:{parts:[box([1.8,1.5,1.1],[0,0,.85],'#f2b865'),...pair(e=>[box([2.2,1.15,.16],[0,.46*e,1.62],'#6fa3e0',{turn:[0,0,34*e]}),tube([.14,.14,.4],[.7,.6*e,.2],'#8f5b34'),tube([.14,.14,.4],[-.7,.6*e,.2],'#8f5b34')]),tube([.7,.7,.1],[-.92,0,.8],'#50301d',{turn:[0,90]}),box([.9,.5,.08],[-1.25,0,.22],timber,{turn:[0,30]}),ball(.2,[-1.1,0,1.62],'#ffd75e')]},
  egg:{parts:[ball([.34,.34,.44],[0,0,.22],'#fff7e2',{shine:.6})]},pail:{parts:[tube([.36,.36,.5],[0,0,.25],'#cfd8de',{top:1.25,metal:.4,shine:.6}),tube([.4,.4,.06],[0,0,.48],'#fffdf5')]},
  fence:{parts:[...post(-1.4,0),...post(0,0),...post(1.4,0),box([3.1,.1,.17],[0,0,.78],'#e6b87c'),box([3.1,.1,.17],[0,0,.4],'#e6b87c')]},
  lamp:{parts:[tube([.13,.13,2],[0,0,1],'#7c4a2a'),box([.46,.46,.08],[0,0,2.42],roof),ball(.36,[0,0,2.18],'#ffe9a0',{glow:true}),tube([.4,.4,.2],[0,0,.1],'#a9a294')]},
  scarecrow:{parts:[tube([.12,.12,1.5],[0,0,.75],timber),tube([.12,.12,1.7],[0,0,1.25],timber,{turn:[0,0,90]}),box([.4,.7,.75],[0,0,1.1],'#5b87c9'),...pair(e=>box([.3,.5,.3],[0,.55*e,1.27],'#5b87c9')),ball(.56,[0,0,1.8],'#f6dca0'),tube([1.1,1.1,.07],[0,0,2],'#e3b552'),tube([.62,.62,.36],[0,0,2.18],'#e3b552',{top:.7}),tube([.64,.64,.1],[0,0,2.08],'#e0533f'),...pair(e=>ball(.08,[-.27,.12*e,1.84],'#3c2a20'))]},
  hay:{parts:[tube([1.3,1.3,1.1],[0,0,.62],'#e9c863',{turn:[0,0,90]}),tube([.9,.9,1.12],[0,0,.62],'#d3ad48',{turn:[0,0,90]}),tube([1.32,1.32,.1],[0,.3,.62],'#c99a3c',{turn:[0,0,90]}),tube([1.32,1.32,.1],[0,-.3,.62],'#c99a3c',{turn:[0,0,90]})]},
  mail:{parts:[tube([.12,.12,.9],[0,0,.45],timber),box([.6,.36,.28],[0,0,1.02],'#e0644c'),tube([.36,.36,.6],[0,0,1.16],'#e0644c',{turn:[0,90]}),box([.05,.05,.3],[.1,.22,1.3],'#ffd75e')]},
  stone:{parts:[ball([.75,.62,.16],[0,0,.02],'#cfc8b8')]},soilless:{parts:[ball([.3,.3,.06],[0,0,0],'#7fae52')]}
 })
 // Everybody has a big head, like in a picture book.
 const cute={height:.86,legs:.72,head:1.95,eyes:1.5,smile:1,face:'doll'}
 const villagers={
  farmer:{...cute,skin:'#f2c4a0',hair:'#8a4a2a',streak:'#b06a3a',coat:'#e2574a',lining:'#f0c45c',shirt:'#fff3dc',trousers:'#4f7fd0',boots:'#8a4f30',trim:'#fff3dc',cut:'short',hat:'brim'},
  nell:{...cute,skin:'#f0b993',hair:'#c9562f',streak:'#e5793f',coat:'#5fae82',lining:'#fff3dc',shirt:'#fff6e6',trousers:'#7a5a94',boots:'#6b3f2a',trim:'#ffd75e',cut:'braids',body:'woman'},
  pip:{...cute,height:.62,head:2,skin:'#c98d62',hair:'#3b2620',streak:'#5b3a2c',coat:'#ffb03a',lining:'#fff3dc',shirt:'#fff3dc',trousers:'#3f8f8a',boots:'#6b3f2a',trim:'#ff7a5c',cut:'curls'}
 }
 const decor={rests:0,fixed:true,solid:false},flowers=(of,rows=[3,2],size=1.2)=>({name:'Flowers',look:'soilless',r:.6,plant:{of,rows,gap:.38,size},...decor})
 const night={add:{day:1},set:{energy:'$full',light:90,hour:10,milked:0},tone:'good',sound:[392,0,523,659],do:[...growth,{spawn:'egg',any:'duck',at:'home',ring:[1.2,2.6]}]}
 const farm={
  models:farmModels,people:villagers,
  player:{look:'farmer'},
  kinds:{...plots,
   cottage:{name:'Cottage',look:'cottage',r:3.1,...decor},wagon:{name:'Market wagon',look:'wagon',r:1.7,...decor},coop:{name:'Duck house',look:'coop',r:1.2,...decor},
   fence:{name:'Fence',look:'fence',r:1.6,...decor},lamp:{name:'Lamp',look:'lamp',r:.4,...decor},scarecrow:{name:'Scarecrow',look:'scarecrow',r:.5,...decor},hay:{name:'Hay',look:'hay',r:.8,...decor},mail:{name:'Letter box',look:'mail',r:.4,...decor},stone:{name:'Stepping stone',look:'stone',r:.4,...decor},
   daisies:flowers('Daisy'),poppies:flowers('Poppy'),lavender:flowers('Lavender',[3,1],1.1),sunflowers:flowers('Sunflower',[3,1],1),
   egg:{name:'Egg',look:'egg',r:.4,...decor},
   nell:{name:'Nell',look:'nell',solid:false,speed:1},
   pip:{name:'Pip',look:'pip',solid:false,speed:1.6,mind:[{seek:'player',within:5,stop:2},{seek:'cow',stop:3.2}]},
   corgi:{name:'Biscuit',look:'Corgi',size:1.35,speed:4,solid:false,tags:['pet'],mind:[{seek:'player',stop:1.7}]},
   cow:{name:'Clover',look:'Holstein cow',speed:.7,solid:false,tags:['pet'],mind:[{seek:'player',within:4,stop:2.2},{go:'home',stop:1.5}]},
   duck:{name:'Duck',look:'Mallard duck',size:1.5,speed:1.1,solid:false,tags:['pet'],mind:[{seek:'player',within:6,stop:1.6,speed:1.6},{go:'home',stop:1.5}]}},
  tally:{ducks:'duck'},rules:[]
 }
 const packets={turnip:12,straw:20,berry:30,pumpkin:36}
 const stock=[
  ...crops.map(c=>({say:c.name+' seeds, 3 for '+packets[c.id]+' coins',value:c.id,if:{coins:{min:packets[c.id]}}})),
  {say:'A duck that lays eggs, 45 coins',value:'duck',if:{coins:{min:45},ducks:{max:4}}},{say:'Hearty meals, 8 more energy every day, 60 coins',value:'meal',if:{coins:{min:60},full:{below:40}}}
 ]
 const farming={id:'farm',name:'Moonberry farm',note:'Till, sow, water and sell for a week',icon:'market',equip:-1,solo:true,scene:farm,
  intro:'Your own farm for a week. Till the soil, sow, water, and sleep',
  world:{weather:false,animals:false,month:5,hour:'$hour',festive:false},
  view:{from:'above',distance:8,tilt:-37,lens:36},
  screen:{bare:true,color:'#e8803a',paper:'#fff3d6',ink:'#4a2f1b',bars:[{name:'Energy',value:'$energy',most:'$full',color:'#f2a33c'},{name:'Daylight',value:'$light',most:90,color:'#6fb7e8'}]},
  narrator:{
   field:{radius:19,face:'flat',facing:0},controls:{side:true,forward:true,run:true},
   setup:{start:[
    {kind:'soil',grid:[4,3],gap:1.98,at:[0,2.5]},{kind:'cottage',turn:22,at:[-8.6,8.5]},{kind:'wagon',turn:75,at:[8.4,7.4]},{kind:'nell',turn:180,at:[6.9,5.4]},{kind:'coop',name:'coop',turn:-28,at:[8.6,-.6]},{kind:'duck',home:'coop',at:[7,-1.6]},
    {kind:'fence',turn:90,grid:[4,1],gap:2.9,at:[0,10]},{kind:'fence',grid:[1,3],gap:2.9,at:[-4.9,2.2]},{kind:'scarecrow',turn:0,at:[0,8.9]},
    {kind:'corgi',at:[-1.6,-1]},{kind:'cow',at:[-8.5,-1.5]},{kind:'pip',at:[-6.4,-2.6]},{kind:'hay',turn:30,at:[-10.6,1]},{kind:'lamp',at:[-5.2,6.2]},{kind:'lamp',at:[5.3,8.3]},{kind:'lamp',at:[5.6,-1.6]},{kind:'mail',turn:180,at:[-5.8,5]},
    {kind:'stone',at:[-6.6,4.4]},{kind:'stone',at:[-6,3.2]},{kind:'stone',at:[-5.9,1.9]},{kind:'stone',at:[-5.2,.7]},{kind:'stone',at:[-4,0]},{kind:'stone',at:[-2.7,-.3]},
    {kind:'daisies',at:[-6.4,5.6]},{kind:'poppies',at:[-10.9,4.6]},{kind:'lavender',at:[4.7,9.2]},{kind:'poppies',at:[5.1,.6]},{kind:'daisies',at:[10.4,3]},{kind:'lavender',at:[-4,-2.6]},{kind:'sunflowers',at:[-3.4,9.2]},{kind:'sunflowers',at:[3.2,9.2]},{kind:'daisies',at:[2.8,-3]}],
    duck:[{kind:'duck',home:'coop',at:[8,-2]}]}},
  vars:{score:0,coins:20,day:1,last:7,energy:24,full:24,light:90,hour:10,turnips:6,straws:0,berries:0,pumpkins:0,crate:0,load:0,ducks:1,met:0,milked:0},
  modes:[{id:'week',name:'One week',note:'Seven days, 90 seconds each',set:{last:7},medals:[80,180,300]},{id:'fortnight',name:'Two weeks',note:'Time to grow moonberries',set:{last:14},medals:[300,700,1200]}],
  show:[['Day','{day} of {last}'],['Coins','{coins}'],['Crate','{crate}']],
  begin:'fields',
  sections:{
   fields:{
    acts:[
     {id:'pick',name:'Harvest',near:'ripe',within:.5,tool:'pick'},{id:'egg',name:'Pick up the egg',near:'egg',within:1,tool:'pick'},
     {id:'water',name:'Water',near:'dry',within:.4,tool:'tin',if:{energy:{min:1}}},
     ...crops.map(c=>({id:c.id,name:'Sow '+c.name.toLowerCase().replace(/y$/,'ie')+'s'+' · {'+c.seeds+'}',near:'bed',within:.4,tool:'seeds',seed:c.of,if:{[c.seeds]:{min:1},energy:{min:1}}})),
     {id:'till',name:'Till',near:'soil',within:.4,tool:'hoe',if:{energy:{min:1}}},
     {id:'trade',name:'Trade with Nell',near:['nell','wagon'],within:1.4},{id:'sleep',name:'Sleep until morning',near:'cottage',within:1.6,wait:2},
     {id:'milk',name:'Milk Clover',near:'cow',within:1.4,tool:'pick',if:{milked:0}},{id:'chat',name:'Talk to Pip',near:'pip',within:1.2},
     {id:'pet',name:'Pet',near:'pet',within:.9,wait:1,tool:'pick'}],
    guide:[{to:'cottage',if:{energy:{max:0}},say:'Sleep',close:4},{to:'wagon',if:{crate:{min:4}},say:'Sell',close:3}],
    rules:[
     {on:'entered',if:{met:0},set:{met:1},ask:{name:'Nell, the neighbour',face:'nell',text:'So you are the new farmer! Till a plot, sow it and water it. Watered plants grow while you sleep. I buy whatever you put in the crate, over at my wagon.',choices:[{say:'I will do my best',value:'start'}]}},
     {on:'act',when:{value:'till'},add:{energy:-1},sound:180,do:[{change:'what',to:{kind:'bed'}}]},
     ...crops.map(c=>({on:'act',when:{value:c.id},add:{energy:-1,[c.seeds]:-1},sound:420,do:[{change:'what',to:{kind:c.id+0}}]})),
     ...crops.flatMap(c=>Array.from({length:c.nights},(_,n)=>({on:'act',when:{value:'water',what:c.id+n},add:{energy:-1},sound:[700,820],do:[{change:'what',to:{kind:c.id+n+'wet'}}]}))),
     ...crops.map(c=>({on:'act',when:{value:'pick',what:c.id},add:{crate:c.yields,load:c.load},pop:'+'+c.yields+' '+c.name,sound:[660,880,990],do:[{change:'what',to:{kind:c.again?c.id+c.again:'bed'}}]})),
     {on:'act',when:{value:'egg'},add:{crate:1,load:9},pop:'+1 Egg',sound:[660,880],do:[{remove:'what'}]},
     {on:'act',when:{value:'milk'},set:{milked:1},add:{crate:1,load:12},pop:'+1 Milk ♥',sound:[520,660,784]},
     {on:'act',when:{value:'pet'},sound:[880,1040],pop:'♥'},
     {on:'act',when:{value:'chat'},pop:'♥',ask:{name:'Pip',face:'pip',text:'Clover gives milk every morning. And moonberries grow again after you pick them, so you only sow them once!',choices:[{say:'Thanks, Pip',value:'thanks'}]}},
     {on:'act',when:{value:'trade'},go:'wagon'},
     {on:'act',when:{value:'sleep'},...night,say:'Day {day}. Good morning'},
     {on:'beat',every:{seconds:1},add:{light:-1,hour:.045},more:true},
     {on:'beat',if:{light:{max:0}},wait:2,...night,say:'You fell asleep where you stood. Day {day}'}
    ]},
   wagon:{
    controls:{},view:{from:'above',distance:9.5,tilt:-33,lens:32},
    rules:[
     {on:'chosen',when:{value:'sell'},add:{coins:'$load',score:'$load'},more:true,say:'Sold for {load} coins',tone:'good'},
     {on:'chosen',when:{value:'sell'},set:{load:0,crate:0},more:true},
     ...crops.map(c=>({on:'chosen',when:{value:c.id},add:{[c.seeds]:3,coins:-packets[c.id]},more:true,sound:660})),
     {on:'chosen',when:{value:'duck'},add:{coins:-45},more:true,sound:[880,1040],do:[{setup:'duck'}]},{on:'chosen',when:{value:'meal'},add:{coins:-60,full:8,energy:8},more:true,sound:660},
     {on:'chosen',when:{value:'bye'},go:'fields'},
     {on:['entered','chosen'],ask:{name:'Nell',face:'nell',text:'You have {coins} coins. The crate holds {crate} things, worth {load}. What will it be?',
      choices:[{say:'Sell it all for {load} coins',value:'sell',if:{load:{min:1}}},...stock,{say:'Back to the farm',value:'bye'}]}}
    ]}},
  end:[{if:{day:{above:'$last'}}}],
  results:[{if:{score:{min:180}},title:'A farmer through and through',tone:'good',text:'You earned {score} coins in {last} days'},{if:{score:{min:1}},title:'The season is over',tone:'good',text:'You earned {score} coins in {last} days'},{title:'The season is over',text:'Nothing sold. Plants need water every day, and Nell buys at her wagon'}]}

 // ---- A hunter's lodge ------------------------------------------------------
 // Orders to choose from, few rounds, and a walk back to be paid.
 const lodgeScene={
  models:{
   lodge:{parts:[box([6,5,2.4],[0,0,1.2],'#7a4d2c'),...[.4,1.1,1.8].map(z=>box([6.1,5.1,.12],[0,0,z],'#5c3820')),box([6.8,3.4,.3],[0,1.4,3.2],'#2f5d46',{turn:[0,0,-36]}),box([6.8,3.4,.3],[0,-1.4,3.2],'#2f5d46',{turn:[0,0,36]}),box([5.9,3,1.1],[0,0,2.8],'#7a4d2c'),box([.14,1.2,2],[-3.02,0,1],'#3c2414'),box([.1,.9,.8],[-3.04,1.6,1.5],'#ffd98a',{glow:true}),box([.8,.8,2.2],[1.6,1.2,4],'#8d8a86'),tube([.1,.1,1.4],[-3.1,-.5,2.9],'#efe3c8',{turn:[0,0,50]}),tube([.1,.1,1.4],[-3.1,.5,2.9],'#efe3c8',{turn:[0,0,-50]})]},
   stack:{parts:[-.5,0,.5].map(y=>tube([.45,.45,2],[0,y,.24],'#a8743f',{turn:[0,90]})).concat([-.25,.25].map(y=>tube([.45,.45,2],[0,y,.63],'#b98550',{turn:[0,90]})),tube([.45,.45,2],[0,0,1.02],'#a8743f',{turn:[0,90]}))}},
  kinds:{lodge:{name:'Lodge',look:'lodge',r:3.4,...decor,mark:'Lodge',markFrom:25,markUp:5,markColor:'#ffd98a'},stack:{name:'Firewood',look:'stack',r:1.1,...decor}},rules:[]
 }
 const orders=[
  {id:1,done:'inn',need:2,pay:60,name:'Venison for the inn: 2 bucks, 60 coins',brief:'The inn needs two bucks. Leave the females and the young'},
  {id:2,done:'pen',need:3,pay:90,name:'Wolves at the sheep pen: 3 wolves, 90 coins',brief:'Three wolves have learned the way to the sheep pen'},
  {id:3,done:'hall',need:1,pay:120,name:'A crown for the hall: 1 stag with 10 points, 120 coins',brief:'The hall wants a stag with ten antler points or more'}
 ]
 const counted={add:{got:1},say:'{label} · {got} of {need}',tone:'good'}
 const chase={guide:[{to:'lodge',if:{left:{max:0}},say:'Back to the lodge',close:8},{to:['Red deer','Elk'],if:{order:1},when:stag,say:'Buck'},{to:'Grey wolf',if:{order:2},say:'Wolf',tone:'bad'},{to:['Elk','Red deer'],if:{order:3},when:{sex:'male',points:{min:10}},say:'Great stag'}],
  acts:[{id:'home',name:'Go in and report',near:'lodge',within:3}],show:[['Order','{got} of {need}'],['Rounds','{rounds}'],['Coins','{coins}']]}
 const hunt=[
  {on:'animal',when:{...taken,species:['Red deer','Elk'],sex:'female'},add:{coins:-15,score:-15,mistakes:1},say:'{label} · A fine of 15 coins',tone:'bad'},
  {on:'animal',when:{...taken,species:['Red deer','Elk'],stage:'young'},add:{coins:-15,score:-15,mistakes:1},say:'{label} · Too young, a fine of 15 coins',tone:'bad'},
  {on:'animal',if:{order:1,left:{min:1}},when:{...taken,species:['Red deer','Elk'],...stag},...counted,add:{got:1,left:-1}},
  {on:'animal',if:{order:2,left:{min:1}},when:{...taken,species:'Grey wolf'},...counted,add:{got:1,left:-1}},
  {on:'animal',if:{order:3,left:{min:1}},when:{...taken,species:['Red deer','Elk'],sex:'male',points:{min:10}},...counted,add:{got:1,left:-1}},
  {on:'animal',when:taken,say:'{label} · Not what was ordered'},
  {on:'act',when:{value:'home'},go:'lodge'}
 ]
 const afootWith={side:true,forward:true,turn:true,tilt:true,run:true,jump:true}
 const lodging={id:'lodge',name:"Hunter's lodge",note:'Take orders, count your rounds, get paid',icon:'hunt',equip:4,charisma:0,solo:true,scene:lodgeScene,
  intro:'Three orders are waiting at the lodge. Every round counts',
  view:{from:'behind',distance:4},
  narrator:{field:{radius:400,face:'flat'},controls:{...afootWith,use:true},setup:{start:[{kind:'lodge',name:'lodge',at:[0,11]},{kind:'stack',at:[5.5,9]}]},
   keep:[...herd,{animal:'Elk',when:{sex:'male',points:{min:10}},count:2,near:'lodge',ring:[90,190],after:30},{animal:'Grey wolf',count:4,near:'lodge',ring:[90,200],after:40}]},
  screen:{bare:true,world:['map'],color:'#d9a441',paper:'#21170fe8',ink:'#f7ead2',bars:[{name:'Rounds',value:'$rounds',most:12,color:'#d9a441'}]},
  vars:{score:0,coins:0,rounds:8,order:0,need:1,got:0,left:0,inn:0,pen:0,hall:0,done:0,mistakes:0,minutes:20},minutes:'$minutes',
  modes:[{id:'day',name:'A day out',note:'8 rounds, 20 minutes',set:{rounds:8,minutes:20},medals:[100,200,260]},{id:'sharp',name:'Sharpshooter',note:'5 rounds, 12 minutes',set:{rounds:5,minutes:12},medals:[90,180,250]}],
  show:[['Orders done','{done} of 3'],['Coins','{coins}']],
  begin:'lodge',
  sections:{
   lodge:{controls:{},rules:[
    ...orders.map(o=>({on:'entered',if:{order:o.id,left:0},add:{coins:o.pay,score:o.pay,done:1},set:{order:0,[o.done]:1},say:'Order filled · {gain}',tone:'good',sound:[523,659,784],more:true})),
    ...orders.map(o=>({on:'chosen',when:{value:o.done},set:{order:o.id,need:o.need,left:o.need,got:0},say:o.brief,go:'wild'})),
    {on:'chosen',when:{value:'rounds'},add:{rounds:3,coins:-12},sound:660,more:true},
    {on:'chosen',when:{value:'on'},go:'wild'},
    {on:['entered','chosen'],if:{done:{below:3}},ask:{name:'Oda, keeper of the lodge',text:'Orders done: {done} of 3. You have {rounds} rounds and {coins} coins. What now?',choices:[
     {say:'Back out, the order is not filled yet',value:'on',if:{order:{min:1}}},
     ...orders.map(o=>({say:o.name,value:o.done,if:{order:0,[o.done]:0}})),
     {say:'3 rounds for 12 coins',value:'rounds',if:{coins:{min:12}}},{say:'Call it a day',value:'quit'}]}}]},
   wild:{...chase,rules:[{on:'shot',if:{rounds:{max:1}},set:{rounds:0},say:'That was the last round. Go back to the lodge',tone:'bad',go:'empty'},{on:'shot',add:{rounds:-1}},{on:'entered',if:{rounds:0},go:'empty'},...hunt]},
   // The same land with an empty rifle: everything but the trigger.
   empty:{...chase,controls:afootWith,guide:[{to:'lodge',say:'Back to the lodge',close:8}],rules:hunt}},
  rules:[{on:'chosen',when:{value:'quit'},set:{done:4}}],
  end:[{if:{done:{min:3}}}],
  results:[{if:{done:3},title:'Every order filled',tone:'good',text:'{coins} coins and {rounds} rounds left. Mistakes: {mistakes}'},{title:'The day is over',text:'{coins} coins earned. Mistakes: {mistakes}'}]}

 // ---- War with tin soldiers ---------------------------------------------------
 const wheel=(x,y)=>tube([.7,.7,.4],[x,y,.35],'#2b2f33',{turn:[0,0,90]})
 const war={
  round:2,
  models:{
   soldier:{parts:[tube([.62,.62,.12],[0,0,-.84],'#3f6b3a'),box([.2,.18,.62],[0,.14,-.48],'#355c7d'),box([.2,.18,.62],[0,-.14,-.48],'#355c7d'),box([.34,.56,.62],[0,0,.1],'#c8453b',{metal:.5,shine:.8}),ball(.36,[0,0,.6],'#f0c39a',{shine:.6}),tube([.38,.38,.3],[0,0,.86],'#22262b',{shine:.8}),box([.9,.08,.1],[.35,-.3,.22],'#50565c',{metal:.8}),box([.4,.14,.14],[.2,-.3,.18],'#c8453b')]},
   tank:{parts:[box([4,2.3,.9],[0,0,.85],'#7d8b52',{metal:.4,shine:.6}),box([4.3,.55,.9],[0,1.2,.55],'#3a3f35'),box([4.3,.55,.9],[0,-1.2,.55],'#3a3f35'),tube([1.9,1.9,.8],[-.2,0,1.65],'#8d9c5e',{top:.8,metal:.4}),tube([.26,.26,2.6],[1.7,0,1.75],'#5a6244',{turn:[0,90],metal:.6}),tube([.6,.6,.2],[-.4,0,2.15],'#5a6244')]},
   plane:{parts:[tube([1.3,1.3,8],[0,0,0],'#8a949c',{turn:[0,90],top:.5,metal:.6,shine:.8}),box([1.9,12,.2],[.6,0,.1],'#9aa5ad',{metal:.6}),box([1.1,4,.16],[-3.6,0,.3],'#9aa5ad'),box([1.1,.16,1.5],[-3.6,0,.9],'#c8453b'),tube([.16,2.4,.1],[4.1,0,0],'#2b2f33',{turn:[0,90],spin:1400}),ball([1.6,.9,.9],[1.4,0,.6],'#8fd0ea',{shine:1})]},
   bomb:{parts:[ball([1.1,.5,.5],[0,0,0],'#2b2f33',{metal:.7,shine:.8}),box([.3,.6,.05],[-.6,0,0],'#c8453b'),box([.3,.05,.6],[-.6,0,0],'#c8453b')]},
   grenade:{parts:[ball(.3,[0,0,0],'#4f6b34'),box([.1,.1,.14],[0,0,.18],'#c9c9c9',{metal:.9})]},
   drum:{parts:[tube([.9,.9,1.2],[0,0,.6],'#c8453b',{metal:.6,shine:.7}),tube([.94,.94,.1],[0,0,.35],'#8f2f28'),tube([.94,.94,.1],[0,0,.85],'#8f2f28')]},
   bunker:{parts:[box([5,5,1.5],[0,0,.75],'#a39a86'),box([5.6,5.6,.35],[0,0,2.2],'#8b8371'),...[[2.2,2.2],[2.2,-2.2],[-2.2,2.2],[-2.2,-2.2]].map(([x,y])=>box([.5,.5,.7],[x,y,1.8],'#8b8371')),...[-2,-1,0,1,2].map(y=>ball([.7,1.15,.55],[2.9,y,.3],'#c9b27c')),tube([.1,.1,3.4],[-1.8,0,4],'#d8d8d8'),box([1.5,.05,.9],[-1,0,5.2],'#4fd1a5')]}},
  kinds:{
   bunker:{name:'Bunker',look:'bunker',r:3.6,rests:0,fixed:true,solid:false,hp:100,team:'home',mark:'Bunker',markFrom:30,markUp:6,markColor:'#83f6c4'},
   soldier:{name:'Tin soldier',tags:['enemy','foot'],look:'soldier',r:.8,kg:40,hp:2,hover:.92,speed:3,turn:9,damage:1,worth:10,team:'tin',mind:[{seek:'bunker',stop:3.6}]},
   tank:{name:'Tin tank',tags:['enemy'],look:'tank',r:2.1,kg:900,hp:10,hover:.05,speed:2,turn:3,damage:4,worth:60,team:'tin',mark:'Tank',markUp:2.6,markColor:'#ff9c8a',mind:[{seek:'bunker',stop:26}]},
   plane:{name:'Bomber',tags:['bomber'],look:'plane',r:3,kg:900,hp:4,hover:27,ghost:true,bound:false,life:16,worth:80,team:'tin',mark:'Bomber',markColor:'#ff9c8a',markFrom:20,passes:['bomb'],mind:[{go:'on',speed:28}]},
   bomb:{name:'Bomb',look:'bomb',r:.4,kg:50,weight:1,breaks:true,bound:false,life:12,passes:['bomb','bomber','player']},
   shell:{name:'Shell',look:'bolt',size:.4,r:.3,kg:4,weight:.12,breaks:true,life:5,paint:0xffb347,passes:['enemy','shell'],team:'tin'},
   grenade:{name:'Grenade',look:'grenade',r:.16,kg:1,weight:1,bounce:.35,life:1.7,spin:[4,9],passes:['player','bunker']},
   drum:{name:'Fuel drum',look:'drum',r:.65,rests:0,kg:120,hp:1,fixed:true}},
  tally:{enemies:'enemy',planes:'bomber'},
  rules:[
   {on:'touch',when:{who:'round',what:['enemy','drum','bomber']},do:[{harm:'what',by:'damage'}]},
   {on:['touch','landed'],when:{who:'bomb'},do:[{blast:'who',size:9,harm:8,push:16},{remove:'who'}]},
   {on:['touch','landed'],when:{who:'shell'},do:[{blast:'who',size:3.5,harm:9,spares:'enemy'},{remove:'who'}]},
   {on:'ended',when:{who:'grenade',why:'time'},do:[{blast:'who',size:7,harm:6,push:14,spares:'bunker'}]},
   {on:'ended',when:{who:'drum'},do:[{blast:'who',size:8,harm:8,push:14,spares:'bunker',after:.12}]},
   {on:'ended',when:{who:'tank'},do:[{blast:'who',size:7,harm:3,push:8,spares:'bunker'}],more:true},
   {on:'ended',when:{who:'plane',by:'player'},do:[{blast:'who',size:12}],more:true},
   {on:['touch','stay'],when:{who:'foot',what:'bunker'},do:[{harm:'what',by:'damage'}]},
   {on:'beat',every:{seconds:3},do:[{spawn:'shell',any:'tank',aim:'player',speed:38,up:1.8,spread:0}]},
   {on:'beat',every:{seconds:.6},if:{planes:{min:1}},do:[{spawn:'bomb',any:'bomber',keep:['motion'],up:-2}]},
   {on:'act',when:{value:'throw'},do:[{spawn:'grenade',at:'here',aim:'ray',speed:19,keep:['credit']}]},
   {on:'act',when:{value:'strike'},do:[0,.35,.7,1.05,1.4,1.75,2.1].map((after,i)=>({spawn:'bomb',at:'front',ring:[2,16],up:[38,44],after:1.2+after}))}
  ]
 }
 const siege={id:'siege',name:'Tin war',note:'Hold a bunker with grenades and air strikes',icon:'storm',equip:4,solo:true,scene:war,
  intro:'Tin soldiers are marching on your bunker. Shoot, throw grenades, and call in bombs',
  chain:{seconds:3,most:4},view:{from:'eyes'},
  narrator:{controls:{...afootWith,use:true},field:{radius:45,face:'flat'},
   setup:{
    start:[{kind:'bunker',name:'bunker',at:[0,-9]},{kind:'drum',at:[-14,24]},{kind:'drum',at:[12,28]},{kind:'drum',at:[2,34]},{kind:'soldier',name:'front',at:[0,38]}],
    wave:[{kind:'soldier',grid:[4,1],gap:2.4,at:[-16,60]},{kind:'soldier',grid:[4,1],gap:2.4,at:[14,64]},{kind:'soldier',count:'$extra',most:16,near:'bunker',ring:[55,75]},{kind:'tank',count:'$tanks',most:4,near:'front',ring:[24,40]}],
    raid:[{kind:'plane',at:[-190,44],move:[28,0,0]},{kind:'plane',at:[-215,58],move:[28,0,0]}]}},
  screen:{bare:true,world:['map'],color:'#ff8a4d',paper:'#1d2226ea',ink:'#f3efe6',bars:[{name:'You',value:'$health',most:100,color:'#ff8a4d'},{name:'Bunker',value:'$bunker',most:100,color:'#83f6c4'}]},
  vars:{score:0,wave:1,last:5,extra:0,tanks:0,enemies:1,planes:0,health:100,bunker:100,grenades:6,strikes:1,called:0},
  modes:[{id:'five',name:'5 waves',note:'Bombers from the second wave on',set:{last:5},medals:[400,900,1600]},
   {id:'moon',name:'Low gravity',note:'Everything flies farther and falls slowly',set:{last:5},medals:[400,900,1600],physics:{gravity:.35,jump:1.3}},
   {id:'endless',name:'No end',note:'How many waves can you stop?',set:{last:9999},medals:[900,2000,4000]}],
  guide:[{to:'enemy',near:'bunker',count:3,edge:true,tone:'bad',more:true},{to:'bomber',tone:'bad',say:'Bomber',within:160}],
  show:[['Score','{score}'],['Wave','{wave}'],['Left','{enemies}']],
  acts:[{id:'throw',name:'Grenade · {grenades}',if:{grenades:{min:1}},wait:.7},{id:'strike',name:'Air strike · {strikes}',if:{strikes:{min:1}},wait:4}],
  rules:[
   {on:'ready',when:{value:'start'},do:[{setup:'wave',after:3}]},
   {on:'act',when:{value:'throw'},add:{grenades:-1},sound:330},
   {on:'act',when:{value:'strike'},add:{strikes:-1},say:'Bombs away. Stay close to the bunker',sound:[880,0,880]},
   {on:'ended',when:{who:['enemy','bomber'],why:'harm'},add:{score:'worth'},more:true},
   {on:'ended',when:{who:'bomber',by:'player'},say:'Bomber down · {gain}',tone:'good'},
   {on:'hurt',when:{who:'bunker'},set:{bunker:'left'},more:true},
   {on:'hurt',when:{who:'bunker',left:{max:40}},wait:8,say:'The bunker is breaking',tone:'bad'},
   {on:'ended',when:{who:'bunker'},set:{bunker:0},do:[{blast:'who',size:14}]},
   {on:'hurt',when:{who:'player'},add:{health:{lost:-2}},tone:'bad'},
   {on:'beat',every:{seconds:4},if:{health:{below:100}},add:{health:2},more:true},
   {on:'beat',every:{seconds:30},if:{wave:{min:2}},do:[{setup:'raid'}],say:'Bombers coming in',tone:'bad',sound:[240,300,240,300],more:true},
   {on:'beat',if:{enemies:0,called:0},wait:1,set:{called:1},add:{wave:1},more:true},
   {on:'beat',if:{called:1,wave:{max:'$last'}},wait:1,set:{called:2},ask:{name:'Field radio',text:'The field is clear. What should we send before wave {wave}?',choices:[{say:'6 grenades',value:'grenades'},{say:'2 air strikes',value:'strikes'},{say:'Engineers to mend the bunker',value:'mend'}]}},
   {on:'chosen',when:{value:'grenades'},add:{grenades:6},more:true},{on:'chosen',when:{value:'strikes'},add:{strikes:2},more:true},
   {on:'chosen',when:{value:'mend'},set:{bunker:100},more:true,do:[{all:'bunker',to:{hp:100}}]},
   {on:'chosen',add:{grenades:2,extra:2,tanks:.5},set:{called:0},say:'Wave {wave}',do:[{setup:'wave'}]}
  ],
  end:[{if:{bunker:{max:0}}},{if:{health:{max:0}}},{if:{wave:{above:'$last'}}}],
  results:[{if:{bunker:{max:0}},title:'The bunker fell',text:'Score {score}, wave {wave}'},{if:{health:{max:0}},title:'You were hit too often',text:'Score {score}, wave {wave}'},{title:'The tin army gives up',tone:'good',text:'Score {score}. The bunker stands at {bunker}%'}]}
 // ---- Mister Withy ---------------------------------------------------------
 // A wood at night, eight torn pages, and somebody made of branches who only
 // moves while nobody looks. How he behaves is all in the rows below: where he
 // turns up, how close, and when he stops pretending.
 // A thin rod from one place to another: [forward, right, up].
 const rod=(a,b,wide,color,top=.75)=>{
  const d=b.map((n,i)=>n-a[i]),l=Math.hypot(...d),r=n=>Math.round(n*1000)/1000,deg=n=>Math.round(n*180/Math.PI)
  return {shape:'tube',at:a.map((n,i)=>r((n+b[i])/2)),size:[wide,wide,r(l)],top,turn:[deg(Math.atan2(-d[1],-d[0])),deg(Math.acos(d[2]/l))],color,shine:.05}
 }
 const bark='#6b5a4b',dark='#2c241e',bone='#d8cfb8',both=f=>[-1,1].flatMap(f)
 const withyModel=[
  ...both(k=>[rod([-.04,.2*k,-1.6],[0,.12*k,.15],.09,bark,1.4),rod([0,.3*k,1.05],[.05,.52*k,.1],.1,bark),rod([.05,.52*k,.1],[.2,.5*k,-.85],.075,bark),
   ...[-.09,0,.09].map(n=>rod([.2,.5*k,-.82],[.27,(.5+n)*k,-1.2],.03,dark,.2)),rod([0,.1*k,1.62],[-.12,.42*k,2.25],.06,dark,.2)]),
  tube([.5,.34,1.15],[0,0,.55],dark,{top:1.25}),box([.1,.5,1.5],[-.2,0,.1],dark,{turn:[0,7]}),box([.07,.3,1.2],[-.27,.2,-.3],bark,{turn:[8,10,6]}),
  tube([.12,.12,.35],[0,0,1.25],bark),ball([.26,.34,.6],[.06,0,1.5],'#a7a08e',{glow:true}),...both(k=>[ball([.1,.1,.15],[.155,.075*k,1.55],'#050505')]),box([.05,.025,.2],[.165,0,1.34],'#1a1310'),
  rod([-.02,0,1.7],[-.2,-.08,2.5],.055,dark,.2)]
 const wood='#5d4a38',grey='#77766f',old='#8a7a5e'
 const sheet=(at,turn=[0,0,0])=>box([.03,.34,.44],at,'#fff3cf',{glow:true,turn})
 // Places a page can hang. Each is a landmark of its own to find the way by.
 const haunts={
  stump:['Hollow stump',[tube([1.5,1.5,1],[0,0,.5],wood,{top:.8}),tube([.9,.9,.1],[0,0,1],'#17110c'),rod([.5,.5,.6],[1,1,0],.3,wood),rod([-.5,.4,.6],[-1.1,.8,0],.3,wood),rod([0,-.6,.6],[.2,-1.2,0],.3,wood)],[.72,0,.62]],
  stones:['Standing stones',[[0,0,2.5,8],[1.5,1.1,1.7,-12],[-1.3,1.2,1.9,6],[-1.1,-1.3,1.5,-9],[1.3,-1.2,2.1,11]].map(([x,y,h,t])=>box([.42,.8,h],[x,y,h/2-.1],grey,{turn:[t*4,t]})),[.32,0,1.3]],
  cart:['Broken cart',[box([2.4,1.3,.14],[0,0,.75],wood,{turn:[0,14]}),box([2.4,.1,.5],[0,.65,1],old,{turn:[0,14]}),box([2.4,.1,.5],[0,-.65,1],old,{turn:[0,14]}),tube([1.1,1.1,.12],[-.7,.85,.5],dark,{turn:[0,0,90]}),tube([1.1,1.1,.12],[1.1,-1.3,.07],dark),rod([1.1,.4,.9],[2.6,.5,.1],.1,wood)],[1.3,0,1.2]],
  well:['Dry well',[tube([1.7,1.7,.9],[0,0,.45],grey),tube([1.35,1.35,.06],[0,0,.9],'#040404'),...both(k=>[box([.14,.14,2.3],[0,.85*k,1.15],wood)]),box([1.4,2.3,.12],[.3,0,2.45],dark,{turn:[0,-28]}),box([1.4,2.3,.12],[-.55,0,2.4],dark,{turn:[0,32]}),rod([0,0,2.2],[0,.03,1.2],.03,old)],[.88,0,.6]],
  scarecrow:['Scarecrow',[tube([.14,.14,2.6],[0,0,1.3],wood),rod([0,-1,1.85],[0,1,1.95],.1,wood),box([.3,.62,.95],[0,0,1.5],'#4b4a40'),...both(k=>[box([.12,.5,.5],[0,.62*k,1.72],'#4b4a40',{turn:[0,0,8*k]})]),ball([.38,.38,.46],[.02,0,2.35],'#a08a5f'),tube([.85,.85,.05],[0,0,2.52],dark),tube([.45,.45,.35],[0,0,2.7],dark,{top:.7})],[.2,0,1.55]],
  tent:['Empty tent',[box([2.6,1.7,.05],[0,.55,.75],'#5b6350',{turn:[0,0,-58]}),box([2.6,1.7,.05],[0,-.55,.75],'#525a48',{turn:[0,0,58]}),tube([.07,.07,1.6],[1.3,0,.8],old),tube([.07,.07,1.6],[-1.3,0,.8],old),box([1.7,.7,.12],[0,0,.08],'#6b4038')],[1.4,0,1.1]],
  signpost:['Signpost',[box([.18,.18,2.6],[0,0,1.3],wood),box([.08,1.3,.28],[.1,.4,2.3],old,{turn:[0,0,7]}),box([.08,1.1,.26],[.1,-.35,1.95],old,{turn:[0,0,-11]}),tube([.7,.7,.3],[0,0,.1],grey,{top:.6})],[.13,0,1.35]],
  chair:['Lone chair',[box([.55,.55,.07],[0,0,.55],wood),box([.07,.55,.8],[-.25,0,.98],wood),...[[.22,.22],[.22,-.22],[-.22,.22],[-.22,-.22]].map(([x,y])=>box([.06,.06,.55],[x,y,.27],wood)),ball([.2,.24,.36],[-.05,0,.78],bone)],[-.19,0,1.2]]}
 const pillar=k=>[box([.8,.8,2.9],[0,2*k,1.45],grey),box([1,1,.2],[0,2*k,3],'#5f5e58'),ball(.36,[0,2*k,3.35],'#ffb45a',{glow:true})]
 const leafOf=(k,open)=>[-.3,-.75,-1.2,-1.65].map(y=>open?tube([.07,.07,2.5],[(1.65+y)*.95+.1,1.6*k,1.35],dark):tube([.07,.07,2.5],[0,-y*k,1.35],dark)).concat([.5,2.2].map(z=>open?box([1.5,.08,.1],[.8,1.6*k,z],dark):box([.08,1.6,.1],[0,.9*k,z],dark)))
 const gateOf=open=>({parts:[...both(pillar),...both(k=>leafOf(k,open))]})
 const landmark={rests:0,fixed:true,solid:false},spotsOf=Object.entries(haunts)
 const player='player'
 const tale=[
  'Page 1: “We found a figure of bent twigs by the gate. My brother gave it a name. We should not have.”',
  'Page 2: “It stands in another place each morning. Nobody has ever seen it walk.”',
  'Page 3: “Don’t look at it for long. Your head fills with noise.” Something is coming. RUN',
  'Page 4: “It is taller than last week. It has a face now. I know whose coat that is.”',
  'Page 5: “When it runs, it does not make a sound.” RUN',
  'Page 6: “My brother went out to give it back its name. Now there are two voices in the wood.”',
  'Page 7: “It never wanted us. It wanted to be looked for.” RUN',
  'Page 8: “If you are reading this, he has let you.” The gate is open. RUN BACK TO THE GATE']
 // He comes from behind, and for a while he doesn't stop.
 const rush=[{bring:'withy',at:player,ring:[15,19],hidden:true},{urge:'withy',to:{seek:player,speed:'$rage',stop:.1},for:13},{voice:'growl',at:'withy'}]
 const lurk=(low,high,ring,wait)=>({on:'beat',every:{seconds:wait},if:{score:{min:low,max:high},hunt:0},more:true,do:[{bring:'withy',at:player,ring,hidden:true},{voice:'snap',at:'withy',after:.4}]})
 const walking={side:true,forward:true,turn:true,tilt:true,run:true}
 const dim={bare:true,color:'#a9a28c',paper:'#0b0d0ce6',ink:'#e6e0cc'}
 const withy={id:'withy',name:'Mister Withy',note:'Eight pages in a dark wood. You are not alone',icon:'eyes',equip:3,solo:true,
  intro:'The gate has shut behind you. Find 8 torn pages. If you see him, look away. If he runs, run',
  world:{weather:false,animals:false,hour:0,festive:false},
  view:{from:'eyes'},physics:{top:5.8},nerves:{value:'$dread',most:100},
  screen:{...dim,quiet:4},
  scene:{
   models:{withyM:{parts:withyModel},shutM:gateOf(false),openM:gateOf(true),...Object.fromEntries(spotsOf.flatMap(([k,[,parts,at]])=>[[k+'M',{parts}],[k+'P',{parts:[...parts,sheet(at)]}]]))},
   kinds:{
    withy:{name:'Mister Withy',look:'withyM',r:.55,kg:90,hover:1.6,speed:1,turn:30,ghost:true,sight:46,passes:['still'],
     mind:[{seek:player,speed:'$creep',if:'unseen',stop:2.4},{seek:player,speed:0,stop:.5}]},
    shut:{name:'Gate',tags:['still','gate'],look:'shutM',r:2.2,...landmark},open:{name:'Open gate',tags:['still','gate'],look:'openM',r:2.2,...landmark},
    ...Object.fromEntries(spotsOf.flatMap(([k,[name]])=>[[k,{name,tags:['still','page'],look:k+'P',r:1.2,...landmark}],[k+'Bare',{name,tags:['still'],look:k+'M',r:1.2,...landmark}]]))},
   rules:[]},
  narrator:{field:{radius:92,face:'woods'},controls:walking,
   setup:{start:[{kind:'shut',name:'gate',ring:[5,8],arc:[160,200],steep:.3},...spotsOf.map(([k],i)=>({kind:k,ring:i%2?[56,76]:[34,52],arc:[i*45-14,i*45+14],steep:.35}))],
    him:[{kind:'withy',near:player,ring:[34,42]}]}},
  vars:{score:0,dread:0,hunt:0,caught:0,won:0,creep:0,rage:4.8,far:2,mid:5,close:9,arrow:1},
  modes:[
   {id:'dusk',name:'With a guide',note:'An arrow leads to the next page',set:{arrow:1}},
   {id:'night',name:'Alone',note:'No arrow, and he is quicker',set:{arrow:0,rage:5.2,far:3,mid:7,close:12}}],
  show:[['Pages','{score} of 8']],
  begin:'search',
  sections:{
   search:{
    guide:[{to:'page',if:{arrow:1,hunt:0},say:'Page',close:4}],
    acts:[{id:'take',name:'Take the page',near:'page',within:1.8,wait:.6}],
    rules:[
     {on:'gaze',when:{outcome:'began'},if:{hunt:0},wait:7,sound:'sting',more:true},
     {on:'gaze',when:{outcome:['began','holds'],metres:{max:10}},if:{hunt:0},add:{dread:'$close'}},
     {on:'gaze',when:{outcome:['began','holds'],metres:{max:20}},if:{hunt:0},add:{dread:'$mid'}},
     {on:'gaze',when:{outcome:['began','holds']},if:{hunt:0},add:{dread:'$far'}},
     {on:'act',when:{value:'take'},sound:'paper',more:true},
     ...spotsOf.map(([k])=>({on:'act',when:{value:'take',what:k},more:true,do:[{change:'what',to:{kind:k+'Bare'}}]})),
     ...tale.map((say,i)=>({on:'act',when:{value:'take'},if:{score:i},add:{score:1},say,...[
      {set:{creep:.5},do:[{setup:'him'},{voice:'creak',at:'gate',after:2}]},{set:{creep:.8}},{set:{creep:1.1,hunt:13,dread:45},do:rush},{set:{creep:1.4}},
      {set:{creep:1.7,hunt:13,dread:50},do:rush},{set:{creep:2.1}},{set:{creep:2.5,hunt:13,dread:55},do:rush},
      {set:{hunt:99,dread:60},do:[{all:'gate',to:{kind:'open'}},{bring:'withy',at:player,ring:[18,23],hidden:true,away:'gate'},{urge:'withy',to:{seek:player,speed:'$rage',stop:.1}},{voice:'gate',at:'gate'},{voice:'growl',at:'withy',after:1}],go:'flee'}][i]})),
     {on:'beat',every:{seconds:1},if:{hunt:{min:2}},add:{hunt:-1},more:true},
     {on:'beat',wait:2,if:{hunt:1},set:{hunt:0},sound:'creak',say:'Silence. He let you go',more:true,do:[{bring:'withy',at:player,ring:[45,60],hidden:true}]},
     lurk(1,2,[22,32],19),lurk(3,4,[15,23],15),lurk(5,7,[9,16],11),
     {on:'beat',every:{seconds:23},if:{score:{min:2}},more:true,do:[{voice:'whisper',at:player,ring:[6,14]}]},
     {on:'beat',every:{seconds:17},if:{hunt:0},more:true,do:[{voice:'rustle',at:player,ring:[12,24]}]},
     {on:'beat',every:{seconds:9},if:{score:{min:3}},more:true,do:[{voice:'breath',at:'withy'}]},
     {on:'beat',every:{seconds:1},if:{dread:{min:7},hunt:0},add:{dread:-7},more:true}
    ]},
   flee:{
    show:[['Gate','OPEN']],
    guide:[{to:'gate',say:'Gate',close:3}],
    rules:[
     {on:'beat',every:{seconds:1},add:{rage:.03},more:true},
     {on:'beat',every:{seconds:6},more:true,do:[{voice:'breath',at:'withy'}]},
     {on:['touch','stay'],when:{who:player,what:'open'},if:{caught:0},add:{won:1},sound:'gate'}]},
   caught:{
    screen:{...dim,quiet:0},guide:[{to:'gate',if:{caught:0},say:'Gate'}],
    controls:{tilt:true},
    rules:[{on:'beat',every:{seconds:.2},add:{caught:1}}]}
  },
  rules:[
   {on:['touch','stay'],when:{who:'withy',what:player},if:{caught:0,won:0},set:{caught:1},more:true},
   {on:'beat',wait:.2,if:{dread:{min:100},caught:0,won:0},set:{caught:1},more:true},
   {on:'beat',wait:1,if:{caught:1},set:{caught:2,dread:100},sound:'shriek',go:'caught',
    do:[{urge:'withy',to:{seek:player,speed:0,stop:.1}},{bring:'withy',at:player,ring:[1.3,1.4]},{look:'withy',up:1.35}]}
  ],
  end:[{if:{won:{min:1}}},{if:{caught:{min:13}}}],
  results:[
   {if:{won:{min:1}},title:'You got away',tone:'good',text:'All 8 pages, and the gate is shut again. He is on the other side. Probably'},
   {title:'He has you',tone:'bad',text:'Mister Withy keeps the {score} pages you found. Don’t look at him for so long, and run when he runs'}]}

 // Hush. A blind dragon sleeps on its gold and hears everything. While it
 // snores its ears are dull ($dull), in the silence between they are keen.
 const gold='#e9b53a',deep='#b57f22',pale='#d9d2bd',stoneC='#8b8276'
 const cartM=[box([2.3,1.3,.14],[0,0,.78],wood),...both(k=>[box([2.3,.09,.5],[0,.65*k,1.05],old),tube([1.15,1.15,.13],[-.35,.8*k,.57],dark,{turn:[0,0,90]}),box([1.7,.09,.09],[1.9,.42*k,.72],wood,{turn:[0,-9]})]),box([.09,1.3,.5],[-1.1,0,1.05],old),
  rod([-1.05,.55,1],[-1.05,.55,2.5],.05,dark),ball([.3,.3,.38],[-1.05,.55,2.62],'#ffb04a',{glow:true}),box([.8,.8,.3],[-.5,-.1,.98],'#7a4a35')]
 const purse=[ball([.42,.42,.4],[0,0,0],'#8a5a35'),tube([.16,.16,.14],[0,0,.24],'#6d4428',{top:1.5}),ball([.2,.2,.1],[.02,0,.31],gold,{metal:.8,shine:.6})]
 const goblet=[tube([.3,.3,.05],[0,0,-.27],gold,{metal:.9,shine:.7}),tube([.07,.07,.26],[0,0,-.14],gold,{metal:.9,shine:.7}),tube([.2,.2,.3],[0,0,.12],gold,{top:1.7,metal:.9,shine:.7}),ball(.09,[.17,0,.14],'#b3202c',{shine:.8})]
 const chest=[box([.62,.95,.42],[0,0,-.1],'#6b4326'),tube([.62,.62,.95],[0,0,.11],'#7a4d2c',{turn:[0,0,90]}),...[-.36,0,.36].map(y=>box([.66,.08,.5],[0,y,-.06],gold,{metal:.8,shine:.5})),box([.08,.2,.2],[.33,0,.08],gold,{metal:.9,shine:.7})]
 const crown=[tube([.56,.56,.2],[0,0,0],gold,{top:1.12,metal:.9,shine:.8}),...spread8(i=>[tube([.13,.13,.26],[.27*Math.cos(i*Math.PI/3),.27*Math.sin(i*Math.PI/3),.2],gold,{top:0,metal:.9,shine:.8})]),...spread8(i=>[ball(.09,[.3*Math.cos(i*Math.PI/3),.3*Math.sin(i*Math.PI/3),.02],i%2?'#2c7fd0':'#c4212f',{glow:true})])]
 function spread8(f){return [0,1,2,3,4,5].flatMap(f)}
 const mound=[[0,0,7.4,.8],[2.4,1.4,3.4,.95],[-2.6,-1.2,3.8,1],[.6,-2.8,3,.75],[-1.4,2.7,2.8,.7]].map(([x,y,w,h],i)=>ball([w,w*.9,h],[x,y,0],i%2?deep:gold,{metal:.75,shine:.55}))
  .concat([[3.6,-1.6],[-3.9,1.2],[1.3,3.7],[-.8,-4],[4.1,1.2],[-3.2,-3]].map(([x,y],i)=>tube([.7,.7,.1],[x,y,.12],i%2?gold:deep,{metal:.8,shine:.6,turn:[0,i*13-30,i*9]})))
 const bonesM=[rod([-.5,-.2,.09],[.45,.15,.12],.06,pale),rod([-.2,.4,.07],[.3,-.45,.1],.05,pale),ball([.34,.26,.27],[.42,.38,.14],pale),...[-.25,0,.25].map(x=>rod([x-.35,.12,.05],[x-.3,.5,.3],.035,pale)),...both(k=>[ball(.07,[.57,.38+.07*k,.17],'#1a1713')])]
 const coinsM=[[0,0],[.3,.22],[-.32,.15],[.1,-.36],[-.2,-.3],[.42,-.12],[-.05,.4]].map(([x,y],i)=>tube([.3,.3,.05],[x,y,.04],i%2?gold:deep,{metal:.85,shine:.7,turn:[0,i*7-15]}))
 const column=(h,lean)=>[box([1.5,1.5,.4],[0,0,.15],stoneC),tube([1.05,1.05,h],[0,0,h/2+.3],'#9c9385',{top:.92,turn:[0,lean]}),...h>3?[box([1.35,1.35,.35],[-Math.sin(lean*Math.PI/180)*h/2,0,h+.4],stoneC,{turn:[0,lean]})]:[tube([1,1,1.7],[1.6,.9,.45],'#9c9385',{turn:[35,90]})]]
 const loot={carried:true,rests:1,passes:['player','dragon','loot']}
 const dragon={name:'Dragon',look:'Dragon',size:6,r:3.2,kg:9000,turn:3,hears:'$ear',tags:['dragon'],passes:['loot','stone','bones']}
 const shout=(title,text,color)=>({form:'board',dock:'bottom',shift:[0,13],size:[62,12],title,text,color,paper:'#0c0d12d0',ink:'#f4ead2',round:18})
 const lost=[{all:'dragon',to:{kind:'homing'}},{voice:'roar',at:'dragon'},{setup:'back'},{dim:.85,over:0},{dim:0,over:1.6,after:.1}]
 const hush={id:'hush',name:'Hush',note:'A blind dragon sleeps on its gold. It hears everything',icon:'hush',solo:true,equip:-1,minutes:4,
  intro:'Carry gold to your cart before the sun is up. Walk while the dragon snores. Freeze when it goes silent',
  place:{at:[29.975246,35.088706],facing:62},
  world:{weather:false,animals:false,month:6,hour:'$hour',festive:false},
  view:{from:'behind',distance:5.5,tilt:-9},physics:{top:'$top'},nerves:{value:'$alarm',most:220},
  screen:{bare:true,card:false,quiet:9,color:'#e9b53a',paper:'#14100be0',ink:'#f7e9c8',bars:[{name:'Your noise',value:'$near',most:100,color:'#7fd0ff'},{name:'Dragon waking',value:'$alarm',most:100,color:'#ff6a3c'}]},
  scene:{
   models:{cartM:{parts:cartM},purseM:{parts:purse},gobletM:{parts:goblet},chestM:{parts:chest},crownM:{parts:crown},moundM:{parts:mound},bonesM:{parts:bonesM},coinsM:{parts:coinsM},tallM:{parts:column(4.6,3)},stubM:{parts:column(2.2,0)},
    fireM:{parts:[{shape:'ring',at:[0,0,.12],size:[7,7,1],thick:.12,color:'#ff7a2a',glow:true},{shape:'ring',at:[0,0,.1],size:[3.4,3.4,1],thick:.07,color:'#ffd07a',glow:true}]}},
   player:{holds:3,loud:'din',audible:'near'},
   kinds:{
    sleeper:{...dragon,smokes:.5,mind:[{go:'rest'}]},listener:{...dragon,mind:[{go:'rest'}]},
    rising:{...dragon,mark:'It wakes',markUp:6,markColor:'#ff6a3c',grows:{into:'hunter',after:1.8}},
    hunter:{...dragon,mark:'It listens',markUp:6,markColor:'#ff6a3c',mind:[{go:'noise',speed:'$chase',if:'heard',stop:.4},{go:'noise',speed:3.2,stop:7}]},
    homing:{...dragon,mind:[{go:'home',speed:7,stop:.3}]},
    mound:{name:'Gold hoard',look:'moundM',r:3.2,fixed:true,solid:false,ghost:true},
    nest:{name:'Nest',look:'coinsM',r:1.5,fixed:true,solid:false},
    cart:{name:'Your cart',look:'cartM',r:1.7,fixed:true,mark:'Your cart',markFrom:14,markUp:3,markColor:'#ffda84'},
    purse:{...loot,name:'Purse',look:'purseM',tags:['loot','small'],r:.24,kg:3,worth:10},
    goblet:{...loot,name:'Goblet',look:'gobletM',tags:['loot','small'],r:.3,kg:5,worth:20},
    chest:{...loot,name:'Chest',look:'chestM',tags:['loot','large'],r:.36,kg:22,worth:60},
    crown:{...loot,name:'Crown',look:'crownM',tags:['loot','small'],r:.16,size:1.15,kg:6,worth:100},
    bones:{name:'Old bones',tags:['crunch'],look:'bonesM',r:.6,fixed:true,solid:false},coins:{name:'Loose coins',tags:['crunch'],look:'coinsM',r:.6,fixed:true,solid:false},
    tall:{name:'Pillar',look:'tallM',r:.75,fixed:true},stub:{name:'Broken pillar',look:'stubM',r:.8,fixed:true},
    stone:{name:'Stone',look:'rock',r:.12,kg:.5,life:8,breaks:true,weight:1,passes:['player','loot','crunch']},
    fire:{name:'Fire',look:'fireM',r:.3,fixed:true,ghost:true,life:1.25},
    tally:{name:'Score board',screen:{form:'board',dock:'top right',size:[36,13],rows:[['Gold','{score}'],['Until dawn','{left}'],['Lives','{lives}']]}},
    snoring:{name:'Snoring',screen:{...shout('It snores','Walk now, and crouch close to it','#8fe3a4'),if:{awake:0,quiet:0}}},
    silent:{name:'Silence',screen:{...shout('SILENCE','Don’t move','#ff8a6a'),if:{awake:0,quiet:1}}},
    awake:{name:'Awake',screen:{...shout('IT IS AWAKE','It is blind. Stand still, or throw a stone far away','#ff5a3a'),if:{awake:1}}},
    going:{name:'Going home',screen:{...shout('It goes back to sleep','Quick, while it walks','#ffd27a'),if:{awake:2}}}},
   rules:[]},
  narrator:{field:{radius:85,face:'flat'},controls:{side:true,forward:true,turn:true,tilt:true,run:true},
   setup:{back:[{kind:'player',at:[0,0]}],
    start:[{kind:'cart',name:'cart',at:[-4.2,1.5],turn:20},{kind:'mound',name:'hoard',at:[0,44]},{kind:'nest',at:[0,44]},{kind:'sleeper',at:[0,44],turn:75,home:'hoard'},
     {kind:'crown',near:'hoard',ring:[5.2,6.4],count:2},{kind:'chest',near:'hoard',ring:[7.5,13],count:4},{kind:'goblet',near:'hoard',ring:[9,16],count:5},{kind:'purse',near:'hoard',ring:[15,25],count:6},
     {kind:'coins',near:'hoard',ring:[6,13],count:9},{kind:'bones',near:'hoard',ring:[10,28],count:14},{kind:'tall',near:'hoard',ring:[13,24],count:5},{kind:'stub',near:'hoard',ring:[11,27],count:5},
     {kind:'tally'},{kind:'snoring'},{kind:'silent'},{kind:'awake'},{kind:'going'}]}},
  vars:{score:0,alarm:0,din:0,near:0,ear:1.2,dull:1.2,keen:9,quiet:0,turn:9,awake:0,calm:0,chase:6.4,lives:3,bag:0,top:6,stones:4,hour:5.6,gold:17},
  modes:[
   {id:'heavy',name:'Heavy sleeper',note:'An arrow leads to the gold',set:{guide:1}},
   {id:'light',name:'Light sleeper',note:'Sharper ears, shorter snores, no arrow',set:{guide:0,dull:1.8,keen:13,ear:1.8,chase:7.2,stones:3}}],
  show:[['Gold','{score}'],['Lives','{lives}'],['Stones','{stones}'],['Until dawn','{left}']],
  medals:[120,280,450],
  guide:[{to:'cart',if:{bag:{min:1}},say:'Cart',close:3},{to:'loot',if:{guide:1,bag:0,awake:0},say:'Gold',close:2}],
  acts:[{id:'take',name:'Take it',near:'loot',within:1.9,if:{bag:{max:2}},wait:.5},{id:'throw',name:'Throw a stone ({stones})',if:{stones:{min:1}},wait:1}],
  rules:[
   {on:'act',when:{value:'take'},do:[{take:'what'}]},
   {on:'act',when:{value:'throw'},add:{stones:-1},do:[{spawn:'stone',at:'here',aim:'ray',speed:17,up:.7,keep:['credit']}]},
   {on:'landed',when:{who:'stone'},do:[{noise:'who',loud:32},{voice:'clink',at:'who'},{voice:'knock',at:'who'},{remove:'who'}]},
   {on:'taken',when:{who:player,what:'large'},add:{bag:1,top:-1.6},sound:'clink',say:'{other}. It is heavy, and it rattles'},
   {on:'taken',when:{who:player},add:{bag:1,top:-.4},sound:'clink',say:'{other}, worth {otherWorth}'},
   {on:['touch','stay'],when:{who:player,what:'cart',carrying:{min:1}},do:[{deliver:'who'}],set:{bag:0,top:6,stones:4}},
   {on:'delivered',add:{score:'worth',gold:-1},pop:'+{worth}',sound:[523,659,784]},
   {on:'touch',when:{who:player,what:'bones'},wait:.8,sound:'snap',pop:'crack',do:[{noise:'what',loud:15}]},
   {on:'touch',when:{who:player,what:'coins'},wait:.8,sound:'clink',pop:'clink',do:[{noise:'what',loud:11}]},
   // Asleep: every noise it makes out wakes it a little more.
   {on:'heard',when:{outcome:['began','holds'],who:['sleeper','listener']},if:{awake:0},add:{alarm:{value:22,seconds:12}},more:true},
   {on:'heard',when:{who:'sleeper'},if:{awake:0,alarm:{min:40}},set:{quiet:1,turn:5,ear:'$keen'},sound:'growl',do:[{all:'sleeper',to:{kind:'listener'}}]},
   {on:'heard',when:{who:'listener'},if:{awake:0,alarm:{min:100}},set:{awake:1,quiet:0,alarm:100,calm:9,ear:2.6},do:[{voice:'roar',at:'who'},{all:'dragon',to:{kind:'rising'}}]},
   // Awake: it goes to what it hears, and breathes fire on it.
   {on:'heard',when:{who:'hunter',outcome:['began','holds'],value:{min:.12}},set:{calm:8},more:true},
   {on:'heard',when:{who:'hunter',outcome:['began','holds'],value:{min:.3}},wait:2.6,do:[{spawn:'fire',at:'here'},{voice:'growl',at:'who'}]},
   {on:'ended',when:{who:'fire'},do:[{blast:'who',size:4.4,harm:5,spares:'loot'}]},
   {on:['touch','hurt'],when:{who:['hunter',player],what:[player,'hunter']},if:{awake:1},wait:4,tone:'bad',add:{lives:-1},set:{awake:2,bag:0,top:6,alarm:60},say:'It got you. The gold you carried lies where you fell',do:[{drop:'what'},{drop:'who'},...lost]},
   {on:'hurt',when:{who:player},wait:4,tone:'bad',add:{lives:-1},set:{awake:2,bag:0,top:6,alarm:60},say:'Burnt. The gold you carried lies where you fell',do:[{drop:'who'},...lost]},
   {on:['touch','stay'],when:{who:'homing',what:'nest'},if:{awake:2},set:{awake:0,quiet:0,alarm:20,turn:7,ear:'$dull'},do:[{all:'dragon',to:{kind:'sleeper'}},{voice:'snore',at:'dragon'}]},
   {on:'beat',every:{seconds:1},add:{turn:-1,hour:.0026},more:true},
   {on:'beat',every:{seconds:1},if:{awake:1},add:{calm:-1},more:true},
   {on:'beat',every:{seconds:1},if:{awake:{min:0,max:0},alarm:{min:4}},add:{alarm:-4},more:true},
   {on:'beat',wait:.5,if:{awake:1,calm:{max:0}},set:{awake:2,alarm:50},do:[{all:'dragon',to:{kind:'homing'}}]},
   {on:'beat',wait:.5,if:{awake:0,quiet:0,turn:{max:0}},set:{quiet:1,turn:[3,6],ear:'$keen'},do:[{all:'sleeper',to:{kind:'listener'}}]},
   {on:'beat',wait:.5,if:{awake:0,quiet:1,turn:{max:0}},set:{quiet:0,turn:[6,12],ear:'$dull'},do:[{all:'listener',to:{kind:'sleeper'}},{voice:'snore',at:'dragon'}]},
   {on:'beat',every:{seconds:4.2},if:{awake:0,quiet:0},do:[{voice:'snore',at:'dragon'}]}],
  end:[{if:{lives:{max:0}}},{if:{gold:{max:0}}}],
  results:[
   {if:{lives:{max:0}},title:'The dragon keeps you',tone:'bad',text:'{score} in gold reached the cart. Freeze when it goes silent. When it is awake, throw a stone and walk the other way'},
   {if:{gold:{max:0}},title:'Not one coin left',tone:'good',text:'It wakes in an empty nest, and you are far away. {score} in gold'},
   {if:{score:{min:280}},title:'A thief for the songs',tone:'good',text:'{score} in gold before sunrise, and it never saw you'},
   {if:{score:{min:1}},title:'Sunrise',tone:'good',text:'{score} in gold. A crown is worth 100, but it lies right by the dragon’s belly. Lure it away with a stone?'},
   {title:'Sunrise',text:'The cart is empty. Take the purses on the outside first, while it snores'}]}

 // Little Twister: the player is the wind. The funnel is the engine's own, led
 // by `me`, and everything on the farm is only a size, a tier and a worth.
 const twister=(()=>{
 const red='#a8392c',white='#ece5d6',straw='#d8b557',wood='#8a6a48',tin='#aeb6ba',dark='#3a3230'
 const box=(at,size,color,more)=>({shape:'box',at,size,color,...more}),tube=(at,size,color,more)=>({shape:'tube',at,size,color,...more}),ball=(at,size,color,more)=>({shape:'ball',at,size,color,...more})
 const roof=(w,l,z,color)=>[box([0,-w*.27,z],[l,w*.66,.16*w/6],color,{turn:[0,0,-35]}),box([0,w*.27,z],[l,w*.66,.16*w/6],color,{turn:[0,0,35]})]
 const wheels=(x,y,r)=>[[x,y],[x,-y],[-x,y],[-x,-y]].map(([a,b])=>tube([a,b,0],[2*r,2*r,.3],dark,{turn:[0,0,90]}))
 const yard={
  baleM:[tube([0,0,.45],[.9,.9,1.1],straw,{turn:[0,0,90]}),tube([0,0,.45],[.5,.5,1.13],'#c49a3e',{turn:[0,0,90]})],
  churnM:[tube([0,0,.4],[.5,.5,.8],tin,{metal:.7,shine:.6}),tube([0,0,.9],[.3,.3,.25],tin,{metal:.7,shine:.6})],
  basketM:[tube([0,0,.25],[.7,.7,.5],wood,{top:1.2}),ball([.12,.1,.55],.32,'#c23b2a'),ball([-.12,.08,.55],.32,'#d0502f'),ball([0,-.14,.57],.32,'#b8352a')],
  crowM:[box([0,0,1],[.12,.12,2],wood),box([0,0,1.5],[.12,1.7,.12],wood),box([0,0,1.35],[.3,.6,.8],'#4a6aa0'),ball([0,0,1.98],.42,straw),tube([0,0,2.2],[.75,.75,.06],dark),tube([0,0,2.38],[.4,.4,.35],dark,{top:.7})],
  barrowM:[box([0,0,.6],[1.2,.7,.4],'#3f7a4a'),tube([.75,0,.25],[.5,.5,.12],dark,{turn:[0,0,90]}),box([-.9,.3,.6],[1,.07,.07],wood),box([-.9,-.3,.6],[1,.07,.07],wood)],
  stackM:[tube([0,0,.9],[3,3,1.8],straw),tube([0,0,2.4],[3,3,1.3],'#cfa948',{top:.1})],
  wagonM:[box([0,0,.35],[3.6,1.8,.2],wood),box([0,.9,.75],[3.6,.1,.7],red),box([0,-.9,.75],[3.6,.1,.7],red),box([0,0,.9],[3.2,1.6,.9],straw),...wheels(1.2,1,.45)],
  carM:[box([0,0,.45],[4.4,1.8,.7],'#3f6f9c',{shine:.6}),box([.35,0,1.1],[1.5,1.6,.75],'#243440',{shine:.9}),box([-1.3,0,.86],[1.6,1.5,.1],dark),...wheels(1.35,.85,.4)],
  tractorM:[box([.7,0,.6],[2,.8,.8],'#3c7d3a',{shine:.5}),box([-.7,0,1.5],[1.2,1.2,1.5],'#2b3a30',{shine:.8}),box([-.7,0,2.3],[1.5,1.4,.12],'#3c7d3a'),tube([1.2,.2,1.3],[.12,.12,.9],dark),tube([-.8,.85,.25],[1.7,1.7,.4],dark,{turn:[0,0,90]}),tube([-.8,-.85,.25],[1.7,1.7,.4],dark,{turn:[0,0,90]}),tube([1.3,.6,-.1],[.9,.9,.3],dark,{turn:[0,0,90]}),tube([1.3,-.6,-.1],[.9,.9,.3],dark,{turn:[0,0,90]})],
  treeM:[tube([0,0,1.8],[.6,.6,3.6],wood,{top:.7}),ball([0,0,4.8],[4.6,4.6,4],'#5c8a3c'),ball([.9,.8,5.8],[2.8,2.8,2.6],'#6e9c46')],
  shedM:[box([0,0,1.4],[4.6,3.6,2.8],'#9a7a55'),box([2.32,0,1.1],[.08,1.4,2.2],dark),...roof(3.6,5,3.3,tin)],
  pumpM:[tube([0,0,4],[1.8,1.8,8],tin,{top:.25,metal:.5}),box([.6,0,8.2],[.1,4.6,.5],white,{turn:[0,0,45]}),box([.6,0,8.2],[.1,4.6,.5],white,{turn:[0,0,-45]}),box([-1.2,0,8.2],[1.8,.08,1],red)],
  houseM:[box([0,0,2.7],[9,7,5.4],white),box([4.55,0,1.2],[.1,1.3,2.4],red),...[-2.4,2.4].map(y=>box([4.55,y,1.7],[.1,1.3,1.4],'#ffe9a8',{glow:true})),...[-2.4,0,2.4].map(y=>box([4.55,y,4.1],[.1,1.2,1.2],'#ffe9a8',{glow:true})),...roof(7,9.8,6.6,'#5a5f68'),box([-2,1.8,8],[.9,.9,2.4],red)],
  siloM:[tube([0,0,7],[5,5,14],'#c9ced0',{metal:.4,shine:.4}),ball([0,0,14],[5,5,4],tin,{metal:.6,shine:.5}),...[3,7,11].map(z=>tube([0,0,z],[5.15,5.15,.25],'#8d9498'))],
  barnM:[box([0,0,4],[17,11,8],red),box([8.55,0,2.8],[.1,4.6,5.6],white),box([8.62,0,2.8],[.1,4,5],'#7c2a20'),box([8.68,0,2.8],[.08,.35,6.2],white,{turn:[0,0,40]}),box([8.68,0,2.8],[.08,.35,6.2],white,{turn:[0,0,-40]}),...roof(11,18,9.8,'#4c4a4c'),box([8.55,0,8.4],[.1,2,2],white)],
  towerM:[...[[2.2,2.2],[2.2,-2.2],[-2.2,2.2],[-2.2,-2.2]].map(([x,y])=>tube([x,y,5.5],[.35,.35,11],tin)),tube([0,0,13.5],[7,7,5],'#7fb0b8',{shine:.4}),tube([0,0,17],[7.4,7.4,2.2],'#4f7f88',{top:.05}),tube([0,0,5.5],[.5,.5,11],tin)],
  pondM:[tube([0,0,.04],[13,13,.08],'#4f93c4',{shine:.95}),tube([0,0,.02],[14.4,14.4,.06],'#8f8462')]}
 const lifts=(n,o)=>({kg:20,solid:false,tags:['t'+n,'food'],passes:['food'],...o})
 const tiers=[[0,.12,'hay, ducks and apples'],[1.7,.2,'sheep and scarecrows'],[2.8,.33,'cows and hay wagons'],[4.4,.5,'cars, tractors and trees'],[7,.9,'sheds and wind pumps'],[10,1.4,'houses and silos'],[14,2,'the barns and the water tower']]
 return {id:'twister',name:'Little Twister',note:'You are the wind. Eat the farm, from ducks to barns',icon:'storm',solo:true,equip:-1,minutes:3,
  intro:'Steer the whirlwind over small things and grow. Then swallow both barns and the water tower',
  world:{blank:'grass',month:7,hour:17.2,festive:false,grass:{tall:.6,thick:.4}},
  view:{from:'behind',on:'me',distance:13,tilt:-20,at:[0,0,3]},
  chain:{seconds:3,most:5},
  screen:{bare:true,card:false,quiet:9,color:'#ffd36a',paper:'#1c1a16d8',ink:'#fff3d6'},
  scene:{most:120,bounds:{radius:168,low:0,high:300,edge:'turn'},
   models:Object.fromEntries(Object.entries(yard).map(([k,parts])=>[k,{parts}])),
   player:{holds:0},
   kinds:{
    me:{name:'You',r:1.6,kg:50,look:'rock',size:.05,hover:0,rests:0,speed:9,turn:36,solid:false,holds:14,whirls:{wide:1.5,high:6,pace:8},mind:[{steer:'player'}]},
    duck:lifts(1,{name:'Duck',look:'Mallard duck',speed:2,kg:3,worth:5,mind:[{flee:'me',within:7}]}),
    bale:lifts(1,{name:'Hay bale',look:'baleM',r:.5,fixed:true,worth:5}),churn:lifts(1,{name:'Milk churn',look:'churnM',r:.4,fixed:true,worth:5}),basket:lifts(1,{name:'Apples',look:'basketM',r:.4,fixed:true,worth:5}),
    sheep:lifts(2,{name:'Sheep',look:'Mountain sheep',speed:4,worth:15,mind:[{flee:'me',within:11}]}),
    crow:lifts(2,{name:'Scarecrow',look:'crowM',r:.6,fixed:true,worth:15}),barrow:lifts(2,{name:'Wheelbarrow',look:'barrowM',r:.7,fixed:true,worth:15}),
    cow:lifts(3,{name:'Cow',look:'Holstein cow',speed:5,worth:40,mind:[{flee:'me',within:16}]}),
    wagon:lifts(3,{name:'Hay wagon',look:'wagonM',r:1.5,fixed:true,worth:40}),stack:lifts(3,{name:'Haystack',look:'stackM',r:1.6,fixed:true,worth:40}),
    car:lifts(4,{name:'Pickup',look:'carM',r:1.8,rests:.46,weight:1,speed:9,worth:80,mind:[{go:'on'}]}),
    tractor:lifts(4,{name:'Tractor',look:'tractorM',r:1.6,fixed:true,hover:.6,worth:80}),tree:lifts(4,{name:'Apple tree',look:'treeM',r:1.6,fixed:true,worth:60}),
    shed:lifts(5,{name:'Shed',look:'shedM',r:2.6,fixed:true,worth:150}),pump:lifts(5,{name:'Wind pump',look:'pumpM',r:1.4,fixed:true,worth:150}),
    house:lifts(6,{name:'Farmhouse',look:'houseM',r:5,fixed:true,worth:300}),silo:lifts(6,{name:'Silo',look:'siloM',r:3,fixed:true,worth:300}),
    barn:lifts(7,{name:'Red barn',look:'barnM',r:7.5,fixed:true,worth:800}),tower:lifts(7,{name:'Water tower',look:'towerM',r:4,fixed:true,worth:800}),
    pond:{name:'Cold pond',look:'pondM',r:6.4,fixed:true,solid:false,tags:['cold'],mark:'Cold water',markFrom:45,markUp:2,markColor:'#8fd0ff'},
    tally:{name:'Score board',screen:{form:'board',dock:'top right',size:[36,13],rows:[['Score','{score}'],['Time','{left}'],['Barns and tower','{big} of 3']]}},
    meter:{name:'Strength',screen:{form:'meter',dock:'top',size:[50,5],label:'Strength',value:'$size',most:16,color:'#ffd36a'}},
    ...Object.fromEntries(tiers.map(([from,,what],i)=>['can'+(i+1),{name:'What you can lift',screen:{form:'board',dock:'bottom',shift:[0,4],size:[74,12],title:'Eat '+what,text:tiers[i+1]?'Grow, and you can lift '+tiers[i+1][2]:'Nothing on this farm is safe',color:'#ffe08a',paper:'#1c1a16d0',ink:'#fff3d6',round:18,if:{size:{min:from,...(tiers[i+1]&&{below:tiers[i+1][0]})}}}}]))},
   rules:[]},
  narrator:{field:{radius:170,face:'flat'},controls:{side:true,forward:true,turn:true,tilt:true},
   setup:{start:[{kind:'me',at:[0,0]},{kind:'tally'},{kind:'meter'},...tiers.map((t,i)=>({kind:'can'+(i+1)})),
    {kind:'bale',ring:[7,34],count:10},{kind:'basket',ring:[9,40],count:6},{kind:'churn',ring:[10,40],count:4},{kind:'duck',ring:[10,30],count:7},
    {kind:'crow',ring:[25,70],count:5},{kind:'barrow',ring:[22,60],count:4},{kind:'sheep',ring:[32,60],count:8},
    {kind:'cow',ring:[45,90],count:7},{kind:'wagon',ring:[40,95],count:4},{kind:'stack',ring:[45,110],count:4},
    {kind:'car',ring:[60,110],count:3},{kind:'tractor',ring:[60,120],count:3},{kind:'tree',ring:[55,140],count:7},
    {kind:'shed',ring:[70,125],count:4},{kind:'pump',ring:[70,130],count:3},
    {kind:'house',ring:[95,140],count:2},{kind:'silo',ring:[90,140],count:3},{kind:'barn',at:[20,125]},{kind:'tower',at:[-95,80]},{kind:'barn',at:[60,-120]},
    {kind:'pond',ring:[24,130],count:6}]},
   keep:[{kind:'bale',near:'player',ring:[18,45],count:7,after:3},{kind:'sheep',near:'player',ring:[40,70],count:3,after:6},{kind:'cow',near:'player',ring:[50,90],count:3,after:8}]},
  vars:{score:0,size:1,eaten:0,big:0,tier:1,fade:-.015},
  modes:[{id:'farm',name:'Summer storm',note:'3 minutes to swallow what you can'},{id:'dry',name:'Dying wind',note:'You fade faster',set:{fade:-.042}}],
  show:[['Score','{score}'],['Strength','{size}'],['Time','{left}']],medals:[2500,8000,15000],
  rules:[
   {on:'ready',wait:3600,do:[{strike:'tornado',name:'funnel',at:'player',follows:'me',wide:.06,power:2,life:600}]},
   ...tiers.map(([from],i)=>({on:['touch','stay'],when:{who:'me',what:'t'+(i+1)},...(from&&{if:{size:{min:from}}}),do:[{take:'what'}]})),
   ...tiers.map(([,food],i)=>({on:'taken',when:{who:'me',what:'t'+(i+1)},add:{score:'otherWorth',size:food,eaten:1,...(i===6&&{big:1})},pop:'+{gain} {other}',sound:i<3?'rustle':i<5?'creak':'crash',do:[{grow:'me',to:'$size'}]})),
   {on:'touch',when:{who:'me',what:'food'},wait:1.5,pop:'Too heavy yet',sound:'knock'},
   ...tiers.slice(1).map(([from],i)=>({on:'beat',wait:.3,if:{tier:i+1,size:{min:from}},set:{tier:i+2},sound:[392,523,659],more:true})),
   {on:['touch','stay'],when:{who:'me',what:'cold'},add:{size:-.12},tone:'bad',pop:'Cold!',do:[{grow:'me',to:'$size'}]},
   {on:'beat',every:{seconds:1},add:{size:'$fade'},do:[{grow:'me',to:'$size'}],more:true},
   {on:'beat',every:{seconds:1},if:{size:{min:3}},add:{size:-.06},more:true},
   {on:'beat',every:{seconds:1},if:{size:{min:8}},add:{size:-.1},more:true},
   {on:'beat',every:{seconds:1},if:{size:{min:15}},add:{size:-.3},more:true}],
  end:[{if:{size:{max:.45}}}],
  results:[
   {if:{size:{max:.45}},title:'Only a breeze is left',tone:'bad',text:'{score} points. Keep eating, and stay off the cold ponds'},
   {if:{big:{min:3}},title:'They will name you',tone:'good',text:'{score} points, {eaten} things swallowed. There was a farm here once'},
   {if:{score:{min:1000}},title:'The wind lies down',tone:'good',text:'{score} points, {big} of the 3 great ones. Swallow quickly one after another: up to five times the points'},
   {title:'The wind lies down',text:'{score} points. Go round the yard first: hay and ducks make you strong enough for sheep'}]}
 })()

 // Outrun the Mountain: a sled on the real slope, and the engine's own snow
 // behind it. Nobody planned the way of either.
 const mountain=(()=>{
  const dark='#22262c',wood='#a8743f',red='#c8372d',coat='#2f6fb3',skin='#e8b48c'
  const box=(at,size,color,more)=>({shape:'box',at,size,color,...more}),tube=(at,size,color,more)=>({shape:'tube',at,size,color,...more}),ball=(at,size,color,more)=>({shape:'ball',at,size,color,...more})
  const sledM=[...[.32,-.32].flatMap(y=>[box([0,y,.05],[1.5,.05,.06],'#d9dde2',{metal:.6,shine:.8}),box([.82,y,.16],[.32,.05,.05],'#d9dde2',{turn:[0,45,0],metal:.6}),box([.3,y,.16],[.06,.05,.2],wood),box([-.4,y,.16],[.06,.05,.2],wood)]),
   box([0,0,.28],[1.35,.72,.05],wood),box([-.25,0,.36],[.5,.42,.14],red),
   box([-.28,0,.7],[.32,.46,.6],coat),ball([-.24,0,1.16],.3,skin),ball([-.27,0,1.25],[.33,.33,.25],red),ball([-.27,0,1.42],.11,'#ffffff'),
   tube([-.24,0,.98],[.34,.34,.12],'#f4c542'),box([-.62,.1,1],[.5,.1,.06],'#f4c542',{turn:[0,-8,0]}),
   ...[.15,-.15].flatMap(y=>[box([.12,y,.46],[.62,.17,.17],'#2a3140'),box([.5,y,.42],[.16,.15,.26],dark)]),...[.29,-.29].map(y=>box([.02,y,.72],[.55,.12,.12],coat,{turn:[0,-22,0]}))]
  const gateM=[...[2.6,-2.6].flatMap(y=>[tube([0,y,1.3],[.09,.09,2.6],'#f2f2f2'),box([0,y*.72,2.1],[.03,.9,.6],red)])]
  const goalM=[...[13,-13].map(y=>tube([0,y,5],[.6,.6,10],red)),box([0,0,9.2],[.3,26,2.4],'#f4f4f4'),...Array.from({length:12},(_,i)=>box([-.2,2.17*i-11.9,i%2?9.8:8.6],[.06,2.17,1.2],dark))]
  // Where the slope leads, found by letting a sled run: metres right and ahead, and which way it goes there.
  const gates=[[9,60,4],[20,139,-10],[-18,209,-28],[-88,274,-47],[-145,335,-43],[-227,420,-44],[-300,490,-46],[-345,562,-32],[-385,610,-40]]
  return {id:'mountain',name:'Outrun the Mountain',note:'A sled, a mountain, and an avalanche right behind you',icon:'dash',solo:true,equip:-1,minutes:3,
   intro:'The slope is breaking loose. Steer down, stay ahead of the snow, and reach the arch in the valley',
   place:{at:[46.843943,9.628577],facing:178},world:{weather:false,animals:false,month:1,hour:10.4,festive:false},
   view:{from:'behind',on:'sled',follows:true,distance:6.5,tilt:-14,at:[0,0,1.1]},
   screen:{bare:true,card:false,quiet:9,color:'#8fd0ff',paper:'#0f1a26d8',ink:'#eef6ff'},
   scene:{measures:{gap:['sled','avalanche'],speed:'sled',togo:['sled','goal']},
    models:{sledM:{parts:sledM},gateM:{parts:gateM},goalM:{parts:goalM}},player:{holds:0},
    kinds:{sled:{name:'You',look:'sledM',r:.5,rests:0,kg:90,weight:1,turn:4,coasts:{rub:.05,drag:.009,turn:1.7,grip:3.2,brake:5,push:3},mind:[{steer:'player'}]},
     gate:{name:'Gate',look:'gateM',r:2.7,fixed:true,solid:false,worth:50},goal:{name:'Arch',look:'goalM',r:12,fixed:true,solid:false},
     tally:{name:'Score board',screen:{form:'board',dock:'top right',size:[36,13],rows:[['Score','{score}'],['Speed','{speed} m/s'],['To the arch','{togo} m']]}},
     how:{name:'What to do',life:9,screen:{form:'board',dock:'bottom',shift:[0,5],size:[88,14],title:'Race the avalanche to the arch below',text:'Left and right steer, forward is faster, back brakes. Red gates score',color:'#8fd0ff',paper:'#0f1a26e0',ink:'#eef6ff',round:18}},
     meter:{name:'Avalanche',screen:{form:'meter',dock:'top',size:[54,5],label:'Avalanche {gap} m behind',value:'$gap',most:120,color:'#8fd0ff',if:{gap:{below:200}}}}},
    rules:[]},
   narrator:{field:{radius:400,facing:178},controls:{side:true,forward:true,turn:true,tilt:true},setup:{start:[{kind:'sled',at:[0,0]},{kind:'tally'},{kind:'meter'},{kind:'how'},
    ...gates.map(([right,ahead,turn])=>({kind:'gate',at:[right,ahead],turn})),{kind:'goal',at:[-430,658],turn:-43}]}},
   vars:{score:0,gates:0,head:6,power:5,over:0,home:0,slides:1,near:0},
   modes:[{id:'day',name:'First light',note:'A good head start'},{id:'late',name:'Late start',note:'The snow is right behind you',set:{head:5}}],
   show:[['Score','{score}'],['Gates','{gates} of 9'],['To the arch','{togo} m']],medals:[1500,4000,7000],chain:{seconds:12,most:5},
   guide:[{to:'goal',say:'Arch'}],
   rules:[{on:'ready',wait:3600,say:'It is breaking loose! Go!',sound:'crash',do:[{strike:'avalanche',at:[0,-45],power:5,after:'$head'}]},
    {on:'beat',every:{seconds:.5},if:{slides:1,togo:{max:330}},set:{slides:2},say:'Another one breaks loose above you',sound:'crash',do:[{strike:'avalanche',at:[-150,345],power:5}],more:true},
    {on:'touch',when:{who:'sled',what:'gate'},add:{score:'otherWorth',gates:1},pop:'Gate! {gain}',sound:[659,988],do:[{remove:'what'}]},
    {on:'beat',every:{seconds:.2},if:{togo:{max:22}},add:{score:1000},set:{home:1},sound:[523,659,784,1047]},
    {on:'beat',every:{seconds:.5},if:{near:0,togo:{max:110}},set:{near:1},more:true},
    {on:'beat',every:{seconds:.5},if:{near:1,togo:{min:150}},set:{home:2},more:true},
    {on:'touch',when:{who:'sled',what:'goal'},add:{score:1000},set:{home:1},sound:[523,659,784,1047]},
    {on:'swept',when:{who:'sled'},set:{over:1},tone:'bad',sound:'crash'},
    {on:'landed',when:{who:'sled',value:'solid',speed:{min:4}},pop:'Ouch!',tone:'bad',sound:'crash'},
    {on:'landed',when:{who:'sled',value:'ground',seconds:{min:.6}},add:{score:{seconds:60}},pop:'{seconds} s in the air',sound:'knock'},
    {on:'beat',every:{seconds:1},if:{gap:{max:40}},add:{score:15},pop:'Close!',more:true}],
   end:[{if:{over:1}},{if:{home:{min:1}}}],
   results:[{if:{home:1,gates:{min:8}},title:'Faster than the mountain',tone:'good',text:'{score} points, {gates} gates. Nobody will believe you'},
    {if:{home:1},title:'Down in one piece',tone:'good',text:'{score} points, {gates} of 9 gates. Gates in a row count up to five times, and so does snow at your heels'},
    {if:{home:2},title:'Away, but past the arch',text:'{score} points, {gates} of 9 gates. Through the arch is worth 1000 more'},
    {if:{over:1},title:'The mountain won',tone:'bad',text:'{score} points, {togo} metres from the arch. Point the sled straight down, and lean forward for speed'},
    {title:'Lost up there',text:'{score} points. The valley is downhill: follow the gully'}]}
 })()

 // Skyhook: a rope, balloons and a long way down. How far somebody gets is up
 // to when they let go.
 const skyhook=(()=>{
  const box=(at,size,color,more)=>({shape:'box',at,size,color,...more}),tube=(at,size,color,more)=>({shape:'tube',at,size,color,...more}),ball=(at,size,color,more)=>({shape:'ball',at,size,color,...more})
  const meM={parts:[box([0,0,-.1],[.34,.46,.62],'#f28c28'),ball([0,0,.4],.32,'#e8b48c'),ball([0,0,.47],[.36,.36,.26],'#5a3a22'),box([.13,0,.43],[.08,.32,.1],'#26344a'),box([-.24,0,-.05],[.18,.34,.44],'#7a4a2a'),
   ...[.24,-.24].flatMap(y=>[box([.02,y,.42],[.14,.13,.66],'#f28c28'),ball([.02,y*.55,.8],.14,'#e8b48c')]),...[.13,-.13].flatMap(y=>[box([-.08,y,-.62],[.18,.17,.56],'#26344a',{turn:[0,-18,0]}),box([-.16,y,-.94],[.28,.16,.13],'#5a3a22')]),
   box([-.5,.06,.22],[.75,.05,.16],'#d6404a',{turn:[8,10,0]})]}
  const balloon=(a,b)=>({parts:[ball([0,0,2.1],[3,3,3.5],a),...[0,60,120].map(t=>ball([0,0,2.1],[3.05,.85,3.53],b,{turn:[t,0,0]})),tube([0,0,.32],[.9,.9,.3],b),box([0,0,-.02],[.5,.5,.4],'#8a5a34'),...[45,135].map(t=>box([0,0,-.34],[.7,.06,.06],'#d9b34a',{turn:[t,0,0]}))]})
  const starM={parts:[ball([0,0,0],.9,'#ffd84a',{glow:true}),...[0,60,120].map(t=>box([0,0,0],[.22,2.1,.32],'#ffb41f',{turn:[90,0,t],spin:0,glow:true}))]}
  const hold=(look,more)=>({name:'Balloon',look,r:1.4,fixed:true,solid:false,tags:['hold'],...more})
  return {id:'skyhook',name:'Skyhook',note:'Swing from balloon to balloon above a deep valley',icon:'dash',solo:true,equip:-1,
   intro:'Hold to throw your rope to a balloon, swing, and let go at the right moment. Stay above the ground',
   place:{at:[28.6568,83.587],facing:135},world:{weather:false,animals:false,month:10,hour:9.2,festive:false},
   view:{from:'behind',on:'me',distance:12,tilt:-6,at:[0,0,1.5]},
   screen:{bare:true,card:false,quiet:9,color:'#ffcf6a',paper:'#1d2433d8',ink:'#fff7e6'},
   scene:{measures:{far:['me','begin'],high:['me','ground']},models:{meM,redM:balloon('#d6404a','#f7efe0'),blueM:balloon('#5b88c9','#f7efe0'),paleM:balloon('#c9b8ae','#a89a92'),goldM:balloon('#f0b428','#fff2c4'),starM,dotM:{parts:[ball([0,0,0],.05,'#ffffff')]}},player:{holds:0},
    kinds:{me:{name:'You',look:'meM',r:.7,kg:60,weight:1.35,hangs:{reach:50,reel:4.5,short:8,push:6,drag:.0028,color:'#f7e6c0',marks:'hold',steady:.7},mind:[{steer:'player'}]},
     begin:{name:'Start',look:'dotM',r:.1,fixed:true,solid:false},
     red:hold('redM'),blue:hold('blueM'),gold:hold('goldM',{name:'Golden balloon',tags:['hold','lifter']}),
     used:hold('paleM',{grows:{into:'burst',after:'$stay'}}),lift:hold('goldM',{fixed:false,weight:-.28,grows:{into:'burst',after:3.2}}),
     burst:{name:'Burst balloon',look:'dotM',r:.3,fixed:true,solid:false,life:.2},
     star:{name:'Star',look:'starM',r:3.2,fixed:true,solid:false,worth:50},
     tally:{name:'Score board',screen:{form:'board',dock:'top right',size:[36,13],rows:[['Score','{score}'],['Flown','{far} m'],['Above the ground','{high} m']]}},
     meter:{name:'Height',screen:{form:'meter',dock:'top',size:[50,5],label:'Height',value:'$high',most:200,color:'#ffcf6a'}},
     how:{name:'What to do',life:10,screen:{form:'board',dock:'bottom',shift:[0,5],size:[88,14],title:'Hold to hook a balloon, let go to fly',text:'Space, click or A. Let go on the way up. Used balloons burst, and the ground is the end',color:'#ffcf6a',paper:'#1d2433e0',ink:'#fff7e6',round:18}},
     grab:{name:'Rope',screen:{form:'button',dock:'bottom right',label:'Rope'}}},
    rules:[]},
   narrator:{field:{radius:400,facing:135},controls:{side:true,forward:true,turn:true,tilt:true},
    setup:{start:[{kind:'me',at:[0,0,110]},{kind:'begin',at:[0,0,110]},{kind:'red',at:[0,22,135],level:true},{kind:'blue',at:[5,60,136],level:true},{kind:'red',at:[-5,100,136],level:true},{kind:'tally'},{kind:'meter'},{kind:'how'},{kind:'grab'}]},
    keep:[...['red','blue'].map((kind,i)=>({kind,near:'player',ring:[34,112],arc:i?[-4,30]:[-30,4],level:true,up:[-7,11],count:5,after:3})),{kind:'gold',near:'player',ring:[70,120],arc:[-20,20],level:true,up:[-8,4],count:1,after:9},{kind:'star',near:'player',ring:[25,100],arc:[-12,12],level:true,up:[-14,2],count:6,after:3}]},
   vars:{score:0,stars:0,hooks:0,stay:4.5,next:100,down:0},
   modes:[{id:'morning',name:'Morning air',note:'Balloons hold for a few seconds'},{id:'thin',name:'Thin skins',note:'Balloons burst almost at once',set:{stay:2.4}}],
   show:[['Score','{score}'],['Flown','{far} m']],medals:[1500,5000,12000],chain:{seconds:7,most:5},
   rules:[{on:'ready',wait:3600,do:[{hook:'me',to:'hold'}]},
    {on:'act',when:{value:'grab'},do:[{hook:'me',to:'hold'}]},
    {on:'release',when:{value:'grab'},do:[{unhook:'me'}]},
    {on:'hooked',when:{what:'lifter'},add:{score:40,hooks:1},pop:'Up you go!',sound:[523,784],do:[{change:'what',to:{kind:'lift'}}]},
    {on:'hooked',when:{what:['red','blue']},add:{score:10,hooks:1},sound:'creak',do:[{change:'what',to:{kind:'used'}}]},
    {on:'touch',when:{who:'me',what:'star'},add:{score:'otherWorth',stars:1},pop:'Star!',sound:[880,1175],do:[{remove:'what'}]},
    {on:'grown',when:{who:'burst'},sound:'snap',more:true},
    {on:'beat',every:{seconds:.2},if:{far:{min:'$next',below:9000}},add:{score:100,next:100},say:'{far} metres!',sound:[659,880],more:true},
    {on:'beat',every:{seconds:12},if:{stay:{min:1.8}},add:{stay:-.2},more:true},
    {on:'landed',when:{who:'me',value:'ground'},set:{down:1},sound:'crash'}],
   end:[{if:{down:1}}],
   results:[{if:{far:{min:1000}},title:'A kilometre on a rope',tone:'good',text:'{score} points, {far} m and {stars} stars from {hooks} balloons'},
    {if:{far:{min:300}},title:'Well swung',tone:'good',text:'{score} points, {far} m and {stars} stars. Golden balloons carry you up'},
    {title:'Down you are',text:'{score} points, {far} m. Let go when you swing up and forward, then hook the next one early'}]}
 })()

 return [
  hush,twister,mountain,skyhook,withy,
  farming,lodging,siege,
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
  {id:'cannon',name:'Glim cannon',note:'Slide the cannon and shoot the rows',icon:'march',equip:-1,solo:true,scene:arcade,
   intro:'Drag the slider to move the cannon. Hold the button to fire',chain:{seconds:1.2,most:4},
   view:{from:'seat',on:'cannon',at:[0,-15,15],tilt:-30},
   screen:{bare:true,card:false,color:'#83f6c4',paper:'#07131fd8',ink:'#eafff6'},world:{weather:false,animals:false},
   narrator:{
    field:{width:44,ahead:50,behind:0,face:'flat'},controls:{},
    setup:{
     start:[{kind:'cannon',at:[0,4]},{kind:'slider'},{kind:'fire'},{kind:'board'},{kind:'lives'},
      {kind:'wall',grid:[4,1],gap:10,at:[0,10]},
      {kind:'bell',grid:[8,1],gap:3.8,at:[0,45],move:[1,0,0]},{kind:'walker',grid:[8,1],gap:3.8,at:[0,40.5],move:[1,0,0]},{kind:'lantern',grid:[8,2],gap:3.8,at:[0,31.5],move:[1,0,0]}],
     rows:[{kind:'bell',grid:[8,1],gap:3.8,at:[0,45],move:[1,0,0]},{kind:'walker',grid:[8,1],gap:3.8,at:[0,40.5],move:[1,0,0]},{kind:'lantern',grid:[8,2],gap:3.8,at:[0,31.5],move:[1,0,0]}]}},
   vars:{score:0,wave:1,last:3,glims:0,lives:3,pace:3,fresh:3,haste:.12},
   modes:[{id:'three',name:'3 rounds',note:'Each round is faster',set:{last:3},medals:[1000,2500,4500]},{id:'endless',name:'No end',note:'See how many rounds you last',set:{last:999},medals:[2000,6000,12000]}],
   show:[['Score','{score}'],['Lives','{lives}'],['Round','{wave}']],
   rules:[
    {on:'ended',when:{who:'glim',by:'player'},add:{score:'worth'}},
    {on:'touch',when:{who:'sting',what:'cannon'},add:{lives:-1},tone:'bad',sound:[220,0,160]},
    {on:'touch',when:{who:'glim',what:'cannon'},set:{lives:0}},
    {on:'edge',when:{who:'glim',value:'near'},set:{lives:0}}
   ],
   end:[{if:{lives:{max:0}}},{if:{wave:{above:'$last'}}}],
   results:[{if:{lives:{max:0}},title:'The rows got through',text:'Score {score}, round {wave}'},{title:'All rows are down',tone:'good',text:'All {last} rounds, score {score}'}]},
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
// The server hands these out as examples (worker/public-games.js).
globalThis.gameList=gameList
