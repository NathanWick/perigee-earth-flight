// Rules that run in the open world by themselves, as data. The format is the
// one of games: docs/games.md, "Rules outside a game". The same records can
// come from the database, checked by gameCheck.director.
const directorList=[
 {id:'sightings',name:'First sightings',note:'Says so when you see a kind of animal for the first time',always:true,
  // lore.js shows the card that says what it is.
  rules:[{on:'first',sound:[660,880],
   do:[{event:'First sighting: {species}',what:'You have never seen this kind of animal in this world before.',why:'You came close enough to see it',seconds:25,tone:'good'}]}]},
 {id:'hunts',name:'Hunts nearby',note:'Marks a hunt that begins near you',
  rules:[{on:'saw',when:{outcome:'chases',who:'animal',metres:{max:150}},wait:120,
   do:[{event:'{name} hunting',what:'It has seen its prey: {other}.',why:'{name} noticed {other}',seconds:30}]}]}
]
globalThis.directorList=directorList
