// Sex, age, size and horns of any animal, living, dead, tamed or placed.
// The engine derives them from the animal's identity, species and size
// (source/sexes.h), so nothing is stored and everyone sees the same answer.
// A game that scores animals reads wildTraits.of(animal).
globalThis.wildTraits=(()=>{
 const engine=()=>typeof alpine!=='undefined'?alpine.hydro?.():null
 const mix32=n=>{n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return (n^(n>>>16))>>>0}
 // Herd and pen animals have no identity. Their place in the herd or pen
 // tells them apart, and never the order they are drawn in.
 function breed(o){
  const r=o?.ref||o
  if(!r)return 0
  if(r.breed)return r.breed>>>0
  return (mix32((r.index??-1)+1+977*((r.house??-1)+1)+(r.type||0)*131)||1)>>>0
 }
 const words=(type,sex,young)=>{
  const names=lifeProfiles[type].sexes.names
  return young?names[2]:names[sex===1?0:1]
 }
 // animal needs {type, scale} and its id. Bodies and pets carry the same.
 function of(o){
  if(!o||o.kind||!Number.isInteger(o.type)||!lifeProfiles[o.type])return null
  const m=engine(),size=o.scale??o.k,p=lifeProfiles[o.type],s=p.sexes
  if(!m?.wildTraits||!(size>0))return null
  // A fallen animal keeps its own number in skinId. Fighting gives herd
  // animals a name in id, which is a string and not an identity.
  const own=o.skinId??(o.ref?o.ref.id:o.id),id=Number.isInteger(own)?own>>>0:0
  const at=m.wildTraits(id||breed(o),o.type,size,id?0:1)
  if(!at)return null
  const [sex,growth,age,horn,left,right,full,young]=new Float32Array(m.memory.buffer,at,8)
  const longest=Math.max(s.maleHorn,s.femaleHorn),tines=left+right>0
  const stage=young?'young':growth<.62?'subadult':'adult'
  const antlers=tines?[left,right]:null,share=longest?Math.min(1,horn/longest):0
  // Horns count for the species that carry them, size for the others.
  const grown=Math.min(1,Math.max(0,(size/p.scale-.57)/.63))
  const trophy=Math.round(100*Math.min(1,tines?.5*(left+right)/(2*s.points)+.5*share:longest?share:grown))
  const name=words(o.type,sex,young),head=antlers?left+' by '+right:horn>.02&&!young?Math.round(horn*100)+' cm '+
   ({tusk:'tusks',ivory:'tusks',ossicone:'horns'}[s.horn]||'horns'):''
  const years=age*p.lifeYears,kind=species[o.type]
  // Lion, lioness: the word says the species already.
  const last=kind.toLowerCase().split(' ').pop(),said=name.startsWith(last)
  const told=stage==='subadult'?'young '+name:name
  return {sex:['female','male','both'][sex],stage,age:years,growth,mass:things.mass('animal',{type:o.type,scale:size}),antlers,horn:share,hornLength:horn,trophy,name,
   label:(said?told[0].toUpperCase()+told.slice(1):kind+' '+told)+(head?', '+head:''),
   note:[told[0].toUpperCase()+told.slice(1),(growth>=.999?'over ':'about ')+(years<1.5?Math.max(1,Math.round(years*12))+' months':Math.round(years)+' years'),head].filter(Boolean).join(' · ')}
 }
 // The size of a newly placed or hatched animal of this identity.
 function size(id,type){
  const m=engine()
  return m?.wildSize?m.wildSize(id>>>0,type,.42+.5*(mix32(id^0x6b1f)/4294967296)):undefined
 }
 return {of,breed,size}
})()
