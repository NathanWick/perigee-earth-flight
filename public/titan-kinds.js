// What sorts of Titans there are, one row each. giants.js keeps their lives:
// where they are at home, their health, shots, names and riders. A row says
// what is special. The first four walk on legs, and giants.js moves them.
// Any other brings a `mover` from a file of its own, and may bring its own
// colours for the surface shader. See docs/things.md, "Titans that don't walk".
//
//  name, title   on the plate when it comes into view
//  about         one line under its picture
//  gentle        it never answers a shot
//  run           how many times its walk it runs, when it hunts or is spurred on.
//                A walk is 58 m/s, so 3 is 390 miles an hour. Only for legs
//  body          its parts and what they are worth, in things.bodies
//  size          a text for how big one of scale k is
//  paint, skin   GLSL, see titan-skin.js
//  mover         how it lives, see below
//
// A mover gets the actor `o`, a time `t` and `G`, the tools giants.js lends:
//  home(x,y,G)           may one live wild around here?
//  whereabouts(o,t,G)    {x,y,...} from the clock and the shared events alone
//  pose(o,t,G)           sets o.x,o.y,o.z,o.yaw,o.face,o.eye,o.row and fills
//                        o.shape, 96 numbers for its own drawing. o.hidden
//                        leaves it out of the picture, the sights and the way
//  impacts(o,t,x,y,G)    what it does to the ground and the ears, once a frame
//  wish(o,t,me,G)        what this player's presence makes it want, posted as
//                        event 14 with G.ask
//  want(o,kind,t,at,event,G)   somebody posted that: the same for everybody
//  answer(o,t,event,G)   it was shot
//  warning(o,t,who,G)    {eta,gap,near,kind,ring:[x,y,z,r]} before a blow
//  shadow(o)             where its body and two wings or ends throw a shadow
//  clouds                true if banks of cloud hang around it (titan-air.js)
//  voice(o,near,throat,G)   its call
//  host(o,on,G) seat(o,G) reins(o,G)   riding it, as in things.js
//  rider(o,t)            who holds the reins
//  hurry(o,by)           lets it live `by` seconds more than the clock did, for
//                        the Speeds control in God mode
globalThis.titanKinds=(()=>{
 const list=[
  {name:'Cairn',title:'The mountain that walks',about:'Stone giant',run:2.2},
  {name:'Vesper',title:'The storm that breathes',about:'Thunder beast',run:3.4},
  {name:'Beacon',title:'The city that wandered off',about:'Steel giant',run:2.6},
  {name:'Bellwether',title:'The bell that went looking for its valley',about:'Gentle iron robot',gentle:true,run:3}
 ]
 const LEGS=4
 const plan=kind=>list[kind]?.body||'titan'
 const glsl=(part,start)=>list.map((row,i)=>row?.[part]&&i>=LEGS?`if(family==${i}){${row[part]}}`:'').filter(Boolean).join('else ')||start
 return {list,LEGS,plan,add(kind,row){list[kind]=row;return row},
  // Who lives in a wild cell of the map, from its number 0 to 63. Those that
  // walk keep the cells they always had.
  wild(n){return n?list[n]?.mover&&n>=LEGS?n:null:-1},
  get paints(){return glsl('paint','')},get skins(){return glsl('skin','')}}
})()
