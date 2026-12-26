// The World builder in the Dev lab: sliders, a live globe and the way there.
// It only makes a record (built-world.js, docs/worlds.md). The planet itself
// is built when somebody goes there, and a link carries a whole world. What
// somebody builds on one is kept in this browser (world-vault.js), and listed here.
globalThis.worldBuilder=(()=>{
 const by=id=>document.getElementById(id),page=by('builderPage'),P=globalThis.planetMaker,store='nmc.worldBuilder'
 if(!page||!P)return null
 const make=(tag,text='',more={})=>Object.assign(document.createElement(tag),{textContent:text},more)
 let v=globalThis.builtWorld?P.clean(builtWorld):null,map=null,turn=-1.95,drawing=0,late=0,built=false
 if(!v)try{v=P.clean(JSON.parse(localStorage.getItem(store))||P.presets[0])}catch{v=P.clean(P.presets[0])}
 const canvas=by('builderGlobe'),pen=canvas.getContext('2d'),image=pen.createImageData(canvas.width,canvas.height),shown={}
 const keep=()=>{try{localStorage.setItem(store,JSON.stringify(v))}catch{}}
 // What a slider says. The Earth is the measure for most of them.
 const words={
  size:n=>Math.round(12742*n).toLocaleString()+' km across'+(n===1?' · as the Earth':''),
  gravity:n=>n===1?'As on the Earth':n.toFixed(2)+' × Earth',
  land:n=>Math.round(100*n)+'%',
  pieces:n=>n<.75?'One or two giants':n<1.4?'A few, as on the Earth':n<2.1?'Many':'Islands everywhere',
  mountains:n=>n<.1?'Flat':n<.75?'Hills':n<1.25?'As on the Earth':n<1.7?'High':'Twice the Earth',
  warmth:n=>(n=Math.round(n))?(n>0?'+':'−')+Math.abs(n)+' °C':'As on the Earth',
  rain:n=>n<.2?'Desert':n<.75?'Dry':n<1.25?'As on the Earth':n<1.7?'Wet':'Dripping wet',
  air:n=>n===1?'As on the Earth':n.toFixed(2)+' × Earth',
  sea:n=>n===1?'As on the Earth':n.toFixed(2)+' × fresh water',
  trees:n=>n<.05?'None':n<.75?'Few':n<1.25?'As on the Earth':n<1.7?'Thick':'As thick as it gets'}
 function draw(){
  P.globe(map,canvas.width,turn,.35,image.data);pen.putImageData(image,0,0)
 }
 function look(){map=P.picture(v,320);draw()}
 function spin(){
  drawing=0
  if(page.hidden||!page.closest('dialog')?.open)return
  turn+=.004;draw();drawing=requestAnimationFrame(spin)
 }
 const changed=()=>{keep();by('builderName').value=v.name;for(const f of Object.values(shown))f()
  // One new globe per picture, however fast the slider moves.
  late||=requestAnimationFrame(()=>{late=0;look()})}
 function build(){
  if(built)return
  built=true
  const box=by('builderDials')
  for(const [key,d] of Object.entries(P.dials)){
   const row=make('label','',{className:'builderDial',title:d.note}),value=make('output'),input=make('input','',{type:'range',min:d.lo,max:d.hi,step:key==='warmth'?1:key==='land'?.01:.05})
   input.setAttribute('aria-label',d.name)
   input.oninput=()=>{v[key]=+input.value;changed()}
   row.append(make('span',d.name),value,input);box.append(row)
   shown[key]=()=>{input.value=v[key];value.textContent=words[key](v[key]);input.setAttribute('aria-valuetext',value.textContent)}
  }
  const kind=make('label','',{className:'builderDial'}),pick=make('select');pick.setAttribute('aria-label','Kind of tree')
  for(const [id,name] of Object.entries(P.kindNames))pick.append(make('option',name,{value:id}))
  pick.onchange=()=>{v.tree=pick.value;changed()}
  kind.append(make('span','Kind of tree'),pick);box.append(kind)
  shown.tree=()=>{pick.value=v.tree}
  const all=make('button','',{type:'button',className:'builderDial'});all.setAttribute('role','switch')
  all.append(make('span','Trees in every climate'),make('output'))
  all.onclick=()=>{v.everywhere=!v.everywhere;changed()};box.append(all)
  shown.everywhere=()=>{all.setAttribute('aria-checked',v.everywhere);all.lastChild.textContent=v.everywhere?'On · also in snow and desert':'Off · where they would grow'}
  const list=by('builderWorlds')
  for(const o of P.presets)list.append(make('button',o.name,{type:'button',title:o.about,onclick(){v=P.clean(o);changed();by('builderNote').textContent=o.about}}))
  list.append(make('button','Other continents',{type:'button',title:'The same settings, another map',onclick(){v.seed=Math.floor(Math.random()*1e6);changed()}}),
   make('button','Surprise me',{type:'button',title:'Everything by chance',onclick(){v=P.surprise();changed()}}))
  by('builderName').onchange=()=>{v=P.clean({...v,name:by('builderName').value});changed()}
 }
 // The planets somebody has been to. Forgetting one asks a second time.
 let shelf=null
 async function visited(){
  const box=by('builderVisited'),list=await (shelf??=openPlanets(globalThis)).then(q=>q?.list()).catch(()=>null)||[]
  const here=globalThis.builtWorld&&P.idOf(builtWorld)
  box.replaceChildren();by('builderKept').hidden=!list.length
  for(const w of list){
   const row=make('div','',{className:'saveSlot'}),open=make('button','',{type:'button'}),info=make('span'),gone=make('button','×',{type:'button',disabled:w.id===here})
   info.append(make('strong',w.name),make('small',(w.id===here?'You are here':new Date(w.updated).toLocaleDateString())+' · '+w.edits+' edits'))
   open.append(info,'Choose ›');open.onclick=()=>{v=P.clean({...P.unpack(w.id),name:w.name});changed();by('builderNote').textContent='You have been here before. Fly there and it is as you left it.'}
   gone.setAttribute('aria-label','Forget '+w.name)
   gone.onclick=async()=>{
    if(gone.textContent==='×'){gone.textContent='Forget?';return}
    try{await (await shelf).forget(w)}catch(e){note(e.message)}
    void visited()
   }
   row.append(open,gone);box.append(row)
  }
 }
 const note=text=>{by('builderNote').textContent=text}
 // The page that owns the address bar goes, never a frame inside it.
 async function leave(){
  try{await worlds.settle();worlds.pack()}catch(e){return note(e.message)}
  ;(globalThis.voyage?.page||globalThis).location.assign(neighbour.address())
 }
 const blocked=()=>besideBlocked(10)||(s.trip?'You are on your way already':'')
 function fly(){
  if(!globalThis.builtWorld){neighbour.choose(v);weighNeighbour()}
  if(driveBlocked(10))return note(driveBlocked(10))
  menu(false);selectedBody=10;launchDrive(10)
 }
 function jump(){
  if(globalThis.builtWorld){ // From one built world straight to another.
   ;(globalThis.voyage?.page||globalThis).location.assign(P.address(v));return
  }
  if(blocked())return note(blocked())
  neighbour.choose(v);void leave()
 }
 by('builderFly').onclick=fly
 by('builderJump').onclick=jump
 by('builderHome').onclick=()=>void leave()
 by('builderLink').onclick=async()=>{
  const link=location.origin+P.address(v)
  try{await navigator.clipboard.writeText(link);note('Link copied. Anyone who opens it lands on this planet.')}catch{note(link)}
 }
 function show(){
  build();changed();void visited()
  const away=!!globalThis.builtWorld
  by('builderHome').hidden=!away
  by('builderFly').textContent=away?'Fly back to the Earth':'Fly there'
  by('builderJump').textContent=away?'Go to this new planet':'Go there now'
  note(away?'You are on '+builtWorld.name+(worldVault.lasting?'. What you build and collect here is kept in this browser.':'. This browser keeps nothing of it.')+' Your own world waits as you left it.':
   blocked()||'What you build on a planet is kept in this browser. Your own world stays as it is.')
  if(!drawing)drawing=requestAnimationFrame(spin)
 }
 return {show,get world(){return v},set world(o){v=P.clean(o);changed()},fly,jump}
})()
