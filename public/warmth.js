// Warmth: how warm a thing is, what warms it, and when that changes it. Any
// object of a game can give it and get it (`effects.heat`), and whoever has no
// use for it is never asked. What is as warm as its surroundings costs one look
// every few seconds. The step below is exact for any length of time, so what
// changes slowly or far away is worked out rarely and in larger amounts, and
// the heat that moved is the same. Degrees Celsius, kilowatts, kilograms.
//
// Nobody here knows games or the world. `game-cast.js` brings the objects.
globalThis.warmth=(()=>{
 // Joules that warm a kilogram by one degree, for flesh, wood, stone and wet
 // things taken together, and watts a square metre loses for each degree.
 const HOLDS=2000,AIR=10,WATER=300
 // An hour of the world passes in a minute of a game, as for hunger.
 const HASTE=60
 const near=(n,a,b)=>Math.max(a,Math.min(b,n))
 const area=r=>4*Math.PI*r*r
 // How many degrees a source of so many kilowatts adds at a distance, once
 // whatever stands there has warmed through. Half as far is four times as warm.
 const rise=(kw,d)=>near(kw*1000/(16*Math.PI*Math.max(.3,d)**2*AIR),-150,1200)
 // Farther than this it is less than half a degree.
 const reach=kw=>Math.sqrt(Math.abs(kw)*1000/(16*Math.PI*AIR*.5))
 // Seconds until two thirds of a difference are gone. Small things are quick,
 // and water takes heat thirty times as fast as air.
 const lag=(kg,r,wet)=>Math.max(.2,kg*HOLDS/((wet?WATER:AIR)*area(r))/HASTE)
 // The exact way towards what surrounds it.
 const ease=(now,to,dt,slow)=>to+(now-to)*Math.exp(-dt/slow)
 // When to look again: before it has changed by half a degree, at least every
 // four seconds and at most four times a second. Far away eight times as rarely.
 const wait=(now,to,slow,far)=>{const rate=Math.abs(to-now)/slow;return near(rate?.5/rate:4,.25,4)*(far?8:1)}
 // What a thing gives off that is itself hotter or colder than the air.
 const glow=(now,air,r)=>AIR*area(r)*(now-air)/1000
 // What is felt of it: nothing within `mild`, all of it thirty degrees outside.
 const mild=[8,32]
 const cold=(t,[lo]=mild)=>near((lo-t)/30,0,1),hot=(t,[,hi]=mild)=>near((t-hi)/30,0,1)
 return {HOLDS,HASTE,rise,reach,lag,ease,wait,glow,mild,cold,hot}
})()
