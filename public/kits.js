// Add-ons can be toggled live. A pinned base only changes on world creation.
globalThis.kitPanel=(()=>{
 const by=id=>document.getElementById(id),c=worldContent
 const grid=by('kitGrid'),picker=by('kitFile'),note=by('kitStatus')
 const labels={core:'Core',scenario:'Scenario',addon:'Add-on',community:'Imported'}
 function part(tag,label){
  const el=document.createElement(tag);el.textContent=label;return el
 }
 function show(message){
  grid.replaceChildren()
  note.textContent=message||c.warning||'Select a base under Saved worlds → New world. Kits travel with your save.'
  for(const p of c.packs().sort((a,b)=>+c.active(b)-+c.active(a))){
   const locked=p.layer==='core'||p.base||p.creationOnly,on=c.active(p)
   const item=document.createElement(locked?'div':'button'),desc=part('span','')
   desc.append(part('strong',p.name),part('small',(p.base?'Base world':p.creationOnly?'New worlds only':labels[p.layer])+' · v'+p.version+(p.records.length?' · '+p.records.length+' entries':'')))
   item.className='kitCard'
   item.append(part('b',p.base?'◉':p.layer==='core'?'◆':'✦'),desc,part('em',on?locked?'Active':'On':locked?'New world':'Off'))
   item.dataset.on=on
   if(!locked){
    item.setAttribute('aria-pressed',on)
    item.onclick=()=>{
     try{
      if(p.id==='mythical'&&on&&[138,139].includes(s.riding?.animal?.type))throw Error('Dismount first.')
      if(p.id==='market'&&on&&globalThis.cargo?.carrying)throw Error('Put down the item or cart first.')
      c.toggle(p.id);show();[...grid.children].find(el=>el.dataset.pack===p.id)?.focus()}
     catch(e){note.textContent=e.message}
    }
   }
   item.dataset.pack=p.id
   grid.append(item)
  }
 }
 by('kitAdd').onclick=()=>picker.click()
 picker.onchange=async()=>{
  const file=picker.files[0];picker.value=''
  if(!file)return
  try{
   if(file.size>131072)throw Error('Use a JSON kit under 128 KB.')
   const kit=c.add(await file.text())
   show(kit.name+(kit.base?' installed. Choose it in New world.':' enabled.'))
  }catch(e){note.textContent=e.message}
 }
 return {show}
})()
