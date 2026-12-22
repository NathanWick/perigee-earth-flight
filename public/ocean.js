// Geographic landmarks in the same metre chart as the rest of Earth.
// The world owns the depth survey. These are destinations, not floors.
globalThis.ocean=(()=>{
 const names=['Challenger Deep · Mariana Trench','Great Barrier Reef','RMS Titanic','Bismarck','Kamaʻehuakanaloa']
 const keys=['mariana','reef','titanic','bismarck','volcano']
 const fields=['depth','floor','clearance','temperature','light','pressure','salinity','reef','vent','slope','currentEast','currentNorth']
 const mesh=()=>typeof alpine!=='undefined'?alpine.hydro?.():null
 let chart
 function locations(){
  const m=mesh()
  if(chart||!m?.oceanSites)return chart||{}
  const start=m.oceanSites(),v=new DataView(m.memory.buffer)
  chart={}
  for(let i=0;i<keys.length;i++){
   const p=start+24*i
   chart[keys[i]]={name:names[i],id:keys[i],x:v.getFloat64(p,true),y:v.getFloat64(p+8,true),
    z:v.getFloat32(p+16,true),yaw:v.getFloat32(p+20,true)}
  }
  return chart
 }
 function at(x,y,z=0){
  const m=mesh()
  if(!m?.oceanAt||![x,y,z].every(Number.isFinite))return
  const a=new Float32Array(m.memory.buffer,m.oceanAt(x,y,z),fields.length),v={}
  for(let i=0;i<fields.length;i++)v[fields[i]]=a[i]
  v.temperatureC=v.temperature
  v.pressureAtm=v.pressure
  v.below=Math.min(v.depth,Math.max(0,-z))
  v.zone=!v.depth?'Land':v.below<200?'Sunlight':v.below<1000?'Twilight':v.below<4000?'Midnight':v.below<6000?'Abyssal':'Hadal'
  return v
 }
 return {at,get sites(){return locations()},depth:(x,y)=>mesh()?.oceanDepth(x,y)??0,
  floor:(x,y)=>mesh()?.oceanFloor(x,y)??0}
})()
