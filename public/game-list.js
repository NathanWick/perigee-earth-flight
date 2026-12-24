// Every game, as data. Nothing here is code that touches the world: a game
// is starting numbers, rules that listen to signals, a clock and results.
// docs/games.md explains each field and how to add a game.
const gameList=(()=>{
 const taken={outcome:'killed',by:'player',pet:false}
 return [
  {id:'hunt',name:'Timed hunt',note:'Find a big buck before time runs out',icon:'hunt',equip:4,
   intro:'Big bucks score by antler points and weight. Females and young cost points',
   vars:{score:0,bucks:0,mistakes:0,best:0,minutes:5,trophy:0,found:0},
   modes:[
    {id:'five',name:'5 minutes',note:'Score as much as you can',set:{minutes:5}},
    {id:'ten',name:'10 minutes',note:'Score as much as you can',set:{minutes:10}},
    {id:'trophy',name:'Trophy buck',note:'10 antler points or more, in 10 minutes',set:{minutes:10,trophy:10}}
   ],
   minutes:'$minutes',
   show:[['Score','{score}'],['Bucks','{bucks}']],
   rules:[
    {on:'animal',when:{...taken,stage:'young'},add:{score:-75,mistakes:1},say:'{label} · Too young · {gain}',tone:'bad'},
    {on:'animal',when:{...taken,sex:'female'},add:{score:-50,mistakes:1},say:'{label} · Female · {gain}',tone:'bad'},
    {on:'animal',when:{...taken,sex:'male',points:{min:'$trophy'}},if:{trophy:{min:1}},add:{found:1},more:true},
    {on:'animal',when:{...taken,sex:'male',points:{min:1}},add:{score:{points:10,mass:.2},bucks:1},max:{best:'points'},
     say:'{label} · {mass} kg · {gain}',tone:'good'},
    // Rams, bulls and others with horns score 0 to 100 against their own kind,
    // so an elephant is not worth more than a great stag.
    {on:'animal',when:{...taken,sex:'male',horn:{above:0}},add:{score:'trophy',bucks:1},say:'{label} · {mass} kg · {gain}',tone:'good'},
    {on:'animal',when:taken,say:'{label} · No points'}
   ],
   end:[{if:{found:{min:1}}}],
   results:[
    {if:{found:{min:1}},title:'Trophy taken',tone:'good',text:'{best} antler points. Score {score}, with {left} to spare'},
    {if:{trophy:{min:1}},title:'No trophy this time',text:'Best buck: {best} antler points. Score {score}'},
    {if:{bucks:{min:1}},title:'Time is up',tone:'good',text:'Score {score}. Bucks: {bucks}, best {best} antler points. Mistakes: {mistakes}'},
    {title:'Time is up',text:'Score {score}. No bucks this time. Mistakes: {mistakes}'}
   ]},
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
