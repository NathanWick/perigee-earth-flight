// The jobs that people of this game hand out, as data. trail.js carries them
// out and knows none by heart: it asks a job for its `task` and reads the rest
// from its row. A game without jobs leaves both lists empty.
//
// givers, one row for each `job` number in the traits of characters.js:
//  thanks  what they say when a job is done
//  offers  which jobs they have, by how many the player has done for them
//  moved   what the player hears when a saved job of theirs no longer exists
//
// list, one row for each job. Its place is saved in every world and shared in
// co-op, so only add at the end:
//  job     who hands it out
//  task    fetch  fill the water tin, at reserve `basin` or any fresh water
//          hunt   take a wild animal of `type`
//          watch  look at one from nearby for two seconds
//          survey take a reading at reserve `site`, or on the summit
//  action  what the button says, `request` what the person says
globalThis.jobs={
 place:'Pinecrest Green',
 pay:{logs:3,health:100,text:'3 logs and full health',note:'+3 logs · Full health'},
 givers:[
  {thanks:'That’s enough for the whole camp. Thank you.',offers:done=>done?[0,8]:[0]},
  {thanks:'That’s exactly what I needed. Thanks for going out there.',offers:done=>[1,3+done%3]},
  {thanks:'I’ll add that reading to our trail map.',offers:done=>[[2,6,7][done%3]],moved:'Ivo now needs a reading from the North summit.'}
 ],
 list:[
  {job:0,task:'fetch',title:'Water for the camp',action:'Fill water tin',request:'The cooking pot is empty. Bring back fresh water from a river or the desert oasis. Leave the salt water in the lagoon.'},
  {job:1,task:'hunt',title:'A hunter’s trail',type:0,action:'Hunt red deer',request:'The camp needs venison. Follow a wild red deer and take it with your sword or Longshot. Leave the tame ones alone.'},
  {job:2,task:'survey',title:'Above Pinecrest',site:0,action:'Survey the summit',request:'We need the height of the ridge north of the manor. Get your boots on the North summit and take a reading.'},
  {job:1,task:'watch',title:'Along the shallows',type:17,action:'Watch a flamingo',request:'I’m keeping a count of the birds at Rosewater Delta. Get a clear look at a wild flamingo without hurting it.'},
  {job:1,task:'watch',title:'Prairie watch',type:2,action:'Watch a bison',request:'The bison move across Thunder Prairie. See how close you can get to one without disturbing the herd.'},
  {job:1,task:'watch',title:'At the treeline',type:1,action:'Watch an elk',request:'I’ve seen elk come down from the woods. See if you can spot one of the wild ones from the trail.'},
  {job:2,task:'survey',title:'Above the bend',site:1,action:'Survey the overlook',request:'The river cuts deep into Ember Canyon. Take a reading from the sandstone overlook on the east bank.'},
  {job:2,task:'survey',title:'The ice line',site:4,action:'Survey the gorge',request:'We need another reading above the ice at Frostcut Gorge. Stand at the trailhead on the rim.'},
  {job:0,task:'fetch',title:'Oasis water',basin:7,action:'Sample the oasis',request:'The trail crew needs a water sample from the oasis at Mirage Springs. Fill your water tin there.'}
 ]
}
