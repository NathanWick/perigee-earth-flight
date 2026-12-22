// A pack may add a whole set or a single replacement part. The source is
// per piece so that disabling a pack never changes another piece's identity.
;(()=>{
 const kits=[
  ['pioneer','Pioneer','#ed983f','#ffedb2',0,
   ['Survey helm','Pressure vest','Trail boots','Work gloves','Oxygen pack','Bronze sword','Round shield'],
   ['starter','starter','starter','starter','starter','starter','starter'],
   [12,30,13,2,2,3,3]],
  ['glacier','Glacier','#58c1ec','#c8fff6',1,
   ['Ice crown','Glacier plate','Frost greaves','Ice grips','Glider fins','Ice shard','Crystal shield'],
   ['chest','quest','chest','starter','quest','chest','quest'],
   [14,32,14,3,3,7,5]],
  ['ember','Ember','#e44736','#ffcc59',2,
   ['Fire crest','Ember cuirass','Ash boots','Forge gloves','Heat sink','Sun blade','Sun shield'],
   ['quest','chest','starter','chest','chest','quest','quest'],
   [14,33,12,4,3,8,4]],
  ['orchid','Orchid','#9762df','#ffbaff',1,
   ['Petal crown','Orchid armor','Dusk boots','Silk gloves','Bloom wings','Thorn sword','Lotus shield'],
   ['chest','quest','quest','chest','chest','quest','starter'],
   [15,32,15,3,4,8,4]]
 ]
 for(const [id,name,color,trim,shape,names,sources,values] of kits){
  const slots=['head','torso','boots','hands','back','blade','guard'].map((id,i)=>({
   id,name:names[i],source:sources[i],stats:{[id==='blade'?'power':'armor']:values[i]}
  }))
  worldContent.register({id:'outfit-'+id,name:name+' equipment',version:1,layer:id==='pioneer'?'core':'addon',enabled:true,
   records:[{kind:'gear',id:'set-'+id,name,color,trim,shape,slots}]})
 }
})()
