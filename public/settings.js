// What the player has chosen in the menus. Choices belong to the player on this
// computer: they are written the moment they are made, and they are the same in
// every world and after every reload or new build. Loads before the world vault.
//
// A new setting needs one of these:
// - playerSettings.get(name) and .set(name,value) in its own script, or
// - data-keep="name" on a checkbox, slider or list in shell.html. Its value is
//   put back when the game starts, and its own handlers hear about it.
// source/test-settings.mjs fails for a menu switch that does neither.
globalThis.playerSettings=(()=>{
 const prefix='nmc.setting.'
 // The world vault still writes these into the world, as it always has, so
 // world files and online saves are unchanged. The copy here wins.
 const device=['pg.fps','perigee.quality1','perigee.surface','perigee.winter','perigee.fairClouds','perigee.steady','perigee.renderDistance','perigee.detailDistance','perigee.treeDetailDistance']
 // Rules a world can have its own version of. A world without one starts with
 // the player's last choice.
 const rules=['perigee.trials.v1','perigee.sky.v1','perigee.nudge.v1','perigee.flight13','perigee.shipLights']
 const get=name=>{try{return localStorage.getItem(prefix+name)}catch{return null}}
 const set=(name,value)=>{try{localStorage.setItem(prefix+name,String(value))}catch{}}
 // How one world reads and writes them. `skip` lists what stays out of it.
 function forWorld(skip=[]){
  const uses=k=>!skip.includes(k)&&(device.includes(k)||rules.includes(k))
  function wrote(k,value,world){
   if(!uses(k))return
   set(k,device.includes(k)?value:JSON.stringify([world,String(value)]))
  }
  // Fill in a world that is being opened. A choice made just before the page
  // closed may be newer than the world's last save.
  function fill(entries,world){
   for(const k of [...device,...rules])if(uses(k)){
    let kept=get(k),same=true
    if(kept!=null&&rules.includes(k))try{const [at,value]=JSON.parse(kept);kept=typeof value==='string'?value:null;same=at===world}catch{kept=null}
    if(kept!=null&&(same||entries[k]==null))entries[k]=kept
    else if(kept==null&&entries[k]!=null)wrote(k,entries[k],world)
   }
  }
  return {wrote,fill}
 }
 function restore(){
  for(const e of document.querySelectorAll('[data-keep]')){
   const name=e.dataset.keep,box=e.type==='checkbox',value=get(name)
   if(value!=null&&value!==String(box?e.checked:e.value)){
    if(box)e.checked=value==='true';else e.value=value
    for(const type of ['input','change'])e.dispatchEvent(new Event(type,{bubbles:true}))
   }
   e.addEventListener('change',()=>set(name,box?e.checked:e.value))
  }
 }
 globalThis.document?.addEventListener('perigeeready',restore)
 return {device,rules,get,set,forWorld}
})()
