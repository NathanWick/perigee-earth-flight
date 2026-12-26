// UTC is the same instant on every chart. Local solar noon, the Sun's
// daily energy and the thermal response vary with position. Season names
// are display labels only, never inputs to plant or animal decisions.
globalThis.worldClimate=(()=>{
 const day=86400000,rad=Math.PI/180,turn=2*Math.PI,j2000=Date.UTC(2000,0,1,12)
 const seasons=['Spring','Summer','Autumn','Winter']
 const weekdays=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
 // A built world has its own size and warmth (built-world.js).
 const radius=6371000*(globalThis.builtWorld?.size||1),warm=globalThis.builtWorld?.warmth||0
 const sat=n=>Math.min(1,Math.max(0,n))
 const wrap=(n,period)=>n-period*Math.floor(n/period)
 const origin=()=>typeof HOME_LAT==='number'?HOME_LAT:33.31*rad
 const meridian=()=>typeof HOME_LON==='number'?HOME_LON:-111.7462*rad
 // Approximate apparent solar longitude with the first two terms of
 // the equation of centre. The atmosphere lags solar forcing by 24 days.
 function orbit(ms){
  const d=(ms-j2000)/day,M=(357.529+.98560028*d)*rad
  const mean=(280.459+.98564736*d)*rad
  const longitude=wrap(mean+rad*(1.915*Math.sin(M)+.02*Math.sin(2*M)),turn)
  const tilt=(23.4393-.00000036*d)*rad
  const declination=Math.asin(Math.sin(tilt)*Math.sin(longitude))
  const rightAscension=Math.atan2(Math.cos(tilt)*Math.sin(longitude),Math.cos(longitude))
  return {longitude,declination,equation:wrap(mean-rightAscension+Math.PI,turn)-Math.PI}
 }
 let epoch,phase
 function sunlight(ms){
  // All plants on one day can share the same sun path. The light
  // integral includes night, even if the player has pinned daylight.
  const key=Math.floor(ms/day)
  if(key!==epoch){
   epoch=key
   const noon=(key+.5)*day
   const {declination}=orbit(noon),lag=orbit(noon-24*day).declination
   phase={declination,lag,sin:Math.sin(declination),cos:Math.cos(declination),heat:Math.sin(lag)}
  }
  return phase
 }
 // Heat lags day length. Carry both so a spring thaw and an autumn
 // chill at the same temperature do not produce identical foliage.
 function snowState(ms=skyTime.shown){
  const p=sunlight(ms)
  return [44*p.heat,+(typeof festive!=='undefined'&&festive),p.sin]
 }
 // Area of turning broadleaf crowns. Mean-age succession::foliage,
 // with treeKind's mixed stands estimated where individual IDs are
 // unresolved. Wetness limits occupancy, elevation limits broadleaves.
 function canopy(sine,z,wet,state){
  if(wet<=.115||z>=2200||state?.[2]==null)return 0
  const t=29+warm-48*sine*sine-.0065*Math.max(0,z)+state[0]*sine
  const d=state[2]
  const h=Math.acos(Math.max(-1,Math.min(1,-sine*d/Math.sqrt(Math.max(1e-12,(1-sine*sine)*(1-d*d))))))
  const short=sat((12.6-24*h/Math.PI)/3.1),chill=sat((14-t)/12)
  const stress=sat(.64*short*short*(3-2*short)+.55*chill*chill*(3-2*chill))
  const moist=sat((wet-.115)/.365),low=sat((2200-z)/1800)
  return .88*stress*moist*moist*(3-2*moist)*(.34+.75*wet)*.55*low*low*(3-2*low)
 }
 function cover(frost,ice,wet){
  const u=sat((wet-.045)/.495)
  return ice?1:frost*(.17+.83*u*u*(3-2*u))
 }
 // Allocation-free version for software flight and overview samples.
 function snowCover(sine,z,wet,heat,holiday=0){
  const annual=29+warm-48*sine*sine-.0065*Math.max(0,z)
  const temperature=annual+heat*sine
  const f=sat((5-temperature)/9),w=sat((12-temperature)/7)
  return Math.max(cover(f*f*(3-2*f),annual+17.5*Math.abs(sine)<=0,wet),holiday*w*w*(3-2*w))
 }
 function solarHeight(lat,hour,ms=skyTime.shown){
  const p=sunlight(ms)
  return Math.sin(lat)*p.sin-Math.cos(lat)*p.cos*Math.cos(hour*Math.PI/12)
 }
 function publish(m,ms=skyTime.shown){
  const p=sunlight(ms)
  m?.solarSeason?.(p.declination,p.lag)
 }
 // Same latitude bands and 6.5 K/km lapse as source/climate.h. Integrate
 // cos(zenith) between sunrise and sunset, including 24 h polar day.
 function at(x,y,z=0,moisture=.7,ms=skyTime.shown){
  const lat=Math.max(-Math.PI/2,Math.min(Math.PI/2,origin()+y/radius))
  const lon=meridian()+x/(radius*Math.cos(origin())),p=sunlight(ms)
  const sine=Math.sin(lat),a=sine*p.sin,b=Math.max(1e-10,Math.cos(lat)*p.cos)
  const h=Math.acos(Math.max(-1,Math.min(1,-a/b)))
  const sun=sat((h*a+b*Math.sin(h))/1.26),hours=24*h/Math.PI
  const annual=29+warm-48*sine*sine-.0065*Math.max(0,z)
  const temperature=annual+44*sine*p.heat
  const barren=!!globalThis.groundId&&typeof kind==='function'&&kind(globalThis.groundId)!==11
  const ice=annual+17.5*Math.abs(sine)<=0
  const t=sat((5-temperature)/9),frost=ice?1:t*t*(3-2*t)
  const growth=ice||barren?0:sat(temperature/15)*sat(sun/.63)*sat(moisture/.55)
  return {temperature,hours,sun,noon:sat(a+b),growth,frost,ice,barren,moisture,snow:barren?0:cover(frost,ice,moisture),
   latitude:lat/rad,longitude:wrap(lon/rad+180,360)-180,altitude:z}
 }
 // Cardinal temperature limits give a broad useful band around the
 // optimum. Water access and light can each independently limit growth.
 function suitability(profile,c=current()){
  if(c.ice||c.barren||c.submerged||c.temperature<=0)return 0
  const [low,ideal,high]=profile?.temperature||[0,18,41]
  const heat=sat((c.temperature-low)/Math.max(.1,ideal-low))
  const cool=sat((high-c.temperature)/Math.max(.1,high-ideal))
  const light=sat(c.sun/Math.max(.01,profile?.sun??.63))
  const water=sat(c.moisture/Math.max(.01,profile?.water??.55))
  return (1-(1-heat*cool)**2)*light*water
 }
 function calendar(q=s,ms=skyTime.shown){
  const phase=orbit(ms),lat=q.lat||0,lon=q.lon||0
  const season=seasons[(Math.floor(phase.longitude*4/turn)+(lat<0?2:0))%4]
  const approx=ms/day+(lon+phase.equation)/turn
  const hour=q.pos&&ms===skyTime.shown&&typeof clockSky==='function'?clockSky(q).hour:wrap(approx,1)*24
  // Use the observer's actual solar hour. Unwrap it onto the adjacent
  // local date using longitude, so midnight changes both fields at once.
  const local=new Date((Math.round(approx-hour/24)+hour/24)*day)
  const iso=local.toISOString(),year=local.getUTCFullYear()
  const dayOfYear=Math.floor((local.getTime()-Date.UTC(year,0,1))/day)+1
  return {utc:ms,year,date:iso.slice(0,10),time:iso.slice(11,16),weekday:weekdays[local.getUTCDay()],
   day:dayOfYear,dayOfYear,season,hour,declination:phase.declination/rad}
 }
 function current(q=s){
  const m=typeof alpine!=='undefined'&&alpine.hydro?.()
  const [x,y]=m&&alpine.local?alpine.local(q):[(q.lon-meridian())*radius*Math.cos(origin()),(q.lat-origin())*radius]
  const here=m&&(q.body||0)===(globalThis.groundId||0)
  const z=here?m.terrainLevel(x,y):0,depth=here?m.waterDepth(x,y):0
  // What the place is usually like, whatever fell there today.
  const wet=here?(m.waterReach||m.rootWetness)(x,y,z):0
  const rain=globalThis.atmosphere?.rain?.(x,y)??0
  const c=at(x,y,z,Math.max(wet,rain)),id=here?m.region?.(x,y):0
  const region=here&&!q.body&&typeof reserves!=='undefined'&&(id||Math.hypot(x,y)<1800)?reserves[id]?.[0]:null
  const biome=c.barren?'Barren':depth>.02?'Water':c.ice?'Ice cap':z>2700?'Alpine':
   c.frost>.7?'Frostland':wet>.65?'Wetland':wet>.24?'Woodland':c.temperature>26?'Dryland':'Grassland'
  return {...calendar(q),...c,x,y,rain,submerged:depth>.02,biome,
   region:region||(typeof titleOf==='function'?titleOf(q.body||0):'Earth'),age:globalThis.garden?.days||0}
 }
 return {at,calendar,current,suitability,publish,solarHeight,snowState,snowCover,canopy}
})()
