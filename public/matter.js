// Solids, liquids and gases. A solid stops you (solids.h), a liquid runs
// downhill (flood.h, swell.h), and a gas spreads until nothing is left to see.
// This file holds the rules for gases that every smoke, ash and dust shares,
// and the one table of how solids, liquids and gases turn into each other. The
// engine reads the same numbers through source/matter.h, so run
// `node source/matter.mjs` after a change here.
globalThis.matter=(()=>{
 const sat=v=>Math.max(0,Math.min(1,v))
 // A puff never makes more of itself. What it holds is shared out over the
 // ground it covers, so twice as wide is four times as thin. While it climbs
 // it stirs in the air beside it and the area grows evenly (`stir`). Later
 // ever larger eddies pull it apart, and it grows with the third power of
 // time (Richardson). `thick` is how dense a fresh puff is, as optical depth,
 // and `clear` is where the eye sees nothing.
 const thick=3,clear=.02,stir=11
 const area=f=>1+stir*sat(f)+(thick/clear-1-stir)*sat(f)**3
 const gas={
  // How many times wider than at its birth, at this share of its life.
  wider:f=>Math.sqrt(area(f)),
  // Optical depth of what is left: `load` is the share of the first content
  // that rain, fallout and wind have not taken yet.
  depth:(load,f)=>thick*Math.max(0,load)/area(f),
  // How much of the light behind it that takes away, 0 to 1.
  veil:depth=>-Math.expm1(-depth),
  // The same for a puff whose size something else decides, such as the rush
  // of a blow or the wind over a flame: how much light it takes away once it
  // has opened from `from` to `now` metres. `load` is the share that is still
  // in the air, for dust that settles.
  seen:(depth,from,now,load=1)=>gas.veil(depth*Math.max(0,load)*(from/now)**2)
 }
 // Ground, by the names in `ground` in kinds.js. Sand swallows water and dries
 // at once. Clay takes long over both. Anything not named is rock, which has
 // cracks and no pores.
 // drink    how fast it takes in standing water, against a common meadow
 // hold     how long it keeps that water, against the same meadow
 // settle   metres a second that a heap of it, slid down a hill, melts, drains
 //          or packs away by
 const soils={
  Sand:{drink:3,hold:.4,settle:.008},
  Grass:{drink:1,hold:1,settle:.008},
  Soil:{drink:1.3,hold:.9,settle:.008},
  Clay:{drink:.5,hold:1.7,settle:.008},
  Snow:{drink:.4,hold:1.4,settle:.011},
  rock:{drink:.4,hold:.5,settle:.004}
 }
 // Water, by the degrees around it. Whoever has snow, a puddle or wet ground
 // asks here how fast it turns, so all of it thaws and dries in the same weather.
 const water={
  freezes:0,       // degrees: rain falls as snow from here down
  melts:.003,      // metres of water a day that snow loses for each degree above that
  airs:.00002,     // metres a day that the air takes from snow even in the deepest cold
  mild:12,         // degrees at which `soaked` and `hold` count as they are
  cold:3,hot:.35,  // how many times longer the drying takes at 0 and at 32 degrees
  warmest:32,
  soaked:129600,   // seconds until about a third is left in a common meadow
  shallow:1550,    // the same for a flood that has only just sunk in
  back:.7,         // wet ground gives its cloud after this share of that time
  enough:.3,       // drier ground gives none, so every rain has an end
  cloud:60,        // cubic metres in a full cloud over a flood that sank in
  gives:.5         // share of such a cloud over ground that rain left soaked
 }
 const ease=(a,b,v)=>{v=sat((v-a)/(b-a));return v*v*(3-2*v)}
 const change={
  // Solid to liquid and to gas.
  frozen:t=>t<=water.freezes,
  thaw:t=>water.airs+water.melts*Math.max(0,t-water.freezes),
  // Liquid to gas: how many times longer than in mild weather.
  slow:t=>t<water.mild?1+(water.cold-1)*ease(water.mild,water.freezes,t):1+(water.hot-1)*ease(water.mild,water.warmest,t),
  // Solid to gas: how strong the smoke is that so many square metres of burnt
  // ground send up, up to `power`, the strength of the whole fire.
  burn:(area,power)=>Math.min(power,.2+area/10240)
 }
 // What one gives another, when it flows and is not counted: `amount` is what
 // is asked for, `has` what the giver holds, `room` what still fits, and
 // `keeps` the share that arrives. The rest is lost to nowhere. Goods that are
 // counted follow the same rule in `deal` in makings.js, and the engine has
 // this one as matter::pass.
 function pass(amount,has,room=Infinity,keeps=1){
  const given=Math.max(0,Math.min(amount,has,keeps>0?room/keeps:Infinity))
  return {given,got:given*keeps,lost:given*(1-keeps)}
 }
 return {gas,soils,water,change,pass}
})()
