// Keep the equipped picture separate from hover/hold feedback. The same
// buttons update every frame, so only copy artwork on a selection change.
function showDialCenter(button,source,name,action=''){
 const svg=source?.querySelector?.('svg')
 if(!svg){button.textContent=name;return}
 const key=name+'|'+action
 // Different powers can share a caption, so compare the picture as well.
 if(button.dataset.hub===key&&button.dialArt===svg&&button.firstElementChild?.tagName==='svg')return
 button.dataset.hub=key;button.dialArt=svg
 const label=document.createElement('span'),art=svg.cloneNode(true)
 art.setAttribute('aria-hidden','true')
 label.textContent=name
 button.replaceChildren(art,label)
 if(action){
  const sub=document.createElement('b')
  sub.textContent=action;button.append(sub)
 }
}
// A tool dial keeps its parent action in the middle. A released stick
// needs to cross centre before it can activate another item.
function createActionDial(node,center){
 let items=[],focus=-1,time=0,latched=false
 function point(i,progress=0){
  if(i!==focus){
   items[focus]?.removeAttribute('data-aim')
   items[focus]?.style.removeProperty('--progress')
   focus=i
   items[i]?.setAttribute('data-aim','')
   time=0
  }
  items[i]?.style.setProperty('--progress',progress+'turn')
 }
 function arrange(buttons,action=center){
  center=action
  point(-1)
  items=buttons
  items.forEach((b,i)=>{
   const angle=2*Math.PI*i/items.length
   b.style.left=(50+36*Math.sin(angle))+'%'
   b.style.top=(50-36*Math.cos(angle))+'%'
   b.onpointerenter=e=>{if(e.pointerType==='mouse')point(i)}
   b.onpointerleave=()=>{if(i===focus)point(-1)}
  })
 }
 function select(){
  const b=items[focus]||center
  point(-1)
  b.click()
 }
 function input(edge,x=0,y=0,dt=0){
  const r=Math.hypot(x,y)
  if(r<.39)latched=false
  if(edge[0]){latched=r>.4;select();return true}
  if(edge[12]||edge[13]||edge[14]||edge[15]){
   point(focus<0?0:(focus+(edge[12]||edge[14]?-1:1)+items.length)%items.length)
   return true
  }
  if(!latched&&r>.55){
   const i=(Math.round(Math.atan2(x,-y)*items.length/(2*Math.PI))+items.length)%items.length
   if(i!==focus)point(i)
   if(items[i].disabled||items[i].hasAttribute?.('data-confirm'))return true
   time+=Math.min(dt,.08)*1000/(typeof dialHoldMs==='number'?dialHoldMs:780)
   point(i,time)
   if(time>=1){latched=true;select()}
   return true
  }
  if(time)point(-1)
  return latched
 }
 function key(k){
  const button={ArrowUp:12,ArrowDown:13,ArrowLeft:14,ArrowRight:15,Enter:0}[k]
  return button!==undefined&&input({[button]:true})
 }
 node.classList.add('toolDial')
 return {arrange,input,key,get focused(){return focus>=0},clear(){latched=false;point(-1)}}
}
