// Solids, liquids and gases. A solid stops you (solids.h), a liquid runs
// downhill (flood.h, swell.h), and a gas spreads until nothing is left to see.
// This file holds the rules for gases that every smoke, ash and dust shares.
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
 return {gas}
})()
