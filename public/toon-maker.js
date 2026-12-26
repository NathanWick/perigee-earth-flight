// The character creator. A toon is a look, the same plain record that everyone
// in characters.js has, with a name. Toons are kept on this device, never in a
// save. In a room the look travels as the numbers of characters.pack().
globalThis.toonMaker=(()=>{
 const key='perigee.toons',most=12
 let toons=[]
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(toons.map(({who,name,made})=>({id:who,name,look:made}))))}catch{}}
 const find=id=>toons.find(t=>t.who===id)
 function keep(id,name,look){
  characters.make(id,look,name)
  const toon=characters.find(id),at=toons.findIndex(t=>t.who===id)
  if(at<0)toons.push(toon);else toons[at]=toon
  return toon
 }
 try{
  for(const t of JSON.parse(localStorage.getItem(key))||[]){
   // One that this build can't read is left out, the others stay.
   try{if(/^toon\.\d+$/.test(t.id)&&toons.length<most)keep(t.id,String(t.name).slice(0,20)||'Toon',t.look)}catch{}
  }
 }catch{}
 const hex=n=>'#'+n.toString(16).padStart(6,'0'),number=v=>parseInt(v.slice(1),16)
 const skins=[0xf8d6c4,0xf2bda2,0xe2a681,0xd9a077,0xb97f55,0x9a5f41,0x8a5238,0x6e4330,0x5f3a29,0x8fbf6a,0x6fa8dc,0xa88bd6,0xe58fa8,0xa9b4bd]
 const hairs=[0x161216,0x2a1d1c,0x4b2f26,0x6b3f24,0x8a4a2a,0xa8542a,0xc8702f,0xd9a04a,0xf0d08a,0xb7b9c2,0xf4f6fa,0xd8434e,0xf07ab0,0x8a5bd6,0x3f7fd8,0x25b8b0,0x5cb84a]
 const irises=[0x5a3420,0x7a5230,0x86703a,0x5f8a5a,0x3fa06a,0x4d86b8,0x6fb6e0,0x6f7f94,0x8a5bd6,0xd8434e,0xf2a52c]
 const cloths=[0x1d2028,0x4a4f5c,0x9aa3ad,0xf6f0e6,0x5a3a2a,0x8a6440,0xd8b98a,0xb32f35,0xe2503a,0xf08a2c,0xf2c03c,0x7fb23a,0x1f8f5a,0x1f9a96,0x3f9fe0,0x2f5fb3,0x34406e,0x6a4fd0,0xa8479c,0xf08fb4]
 const start={skin:0xf2bda2,hair:0x6b3f24,streak:0x8a4a2a,iris:0x4d86b8,coat:0x1f9a96,lining:0xf6f0e6,shirt:0xf6f0e6,trousers:0x34406e,boots:0x5a3a2a,trim:0xf2c03c,
  form:'person',body:'man',face:'boyish',cut:'swept',hat:'none',beard:0,gear:'none',build:.3,belly:0,shoulders:1,head:1.1,headWide:1,headTall:1,eyes:1.1,smile:.4,hem:.15,open:.3}
 // What can be set, page by page. `person` is hidden behind a troll's mask.
 const color=(field,name,list,person)=>({field,name,list,person})
 const range=(field,name,lo,hi,person)=>({field,name,lo,hi,person})
 const tiles=(field,name,options,person,whole)=>({field,name,options,person,whole})
 const named=o=>Object.entries(o)
 const pages=[
  {name:'Body',whole:true,rows:[
   tiles('form','Kind',[['person','Person'],['troll','Troll']],false,true),
   tiles('body','Figure',[['man','Man'],['woman','Woman']],false,true),
   color('skin','Skin',skins),range('build','Build',0,1),range('belly','Belly',0,1),range('shoulders','Shoulders',.9,1.15),range('head','Head size',.9,1.6)]},
  {name:'Face',rows:[
   tiles('face','Face',named({square:'Square',lean:'Lean',boyish:'Boyish',soft:'Soft',clear:'Clear',bright:'Bright',strong:'Strong',calm:'Calm',weathered:'Weathered',wise:'Wise',hearty:'Hearty',young:'Young',doll:'Doll'}),true),
   color('iris','Eyes',irises),range('eyes','Eye size',.8,1.6,true),
   tiles('beard','Beard',[[0,'None'],[1,'Short'],[2,'Full'],[3,'Moustache']],true),
   range('smile','Smile',0,.75,true),range('headWide','Face width',.85,1.2),range('headTall','Face height',.85,1.2)]},
  {name:'Hair',rows:[
   tiles('cut','Haircut',named({short:'Short',swept:'Swept',jagged:'Jagged',cropped:'Cropped',curls:'Curls',bob:'Bob',ponytail:'Ponytail',bun:'Bun',braids:'Braids',beehive:'Beehive',spikes:'Spikes',bald:'Bald'}),true),
   color('hair','Hair color',hairs),color('streak','Highlights',hairs)]},
  {name:'Hat',rows:[
   tiles('hat','Hat',named({none:'None',brim:'Wide brim',knit:'Woolly hat',cap:'Cap',hood:'Hood',goggles:'Goggles',headset:'Headset',helmet:'Helmet',dome:'Space helmet'}),true),
   color('trim','Trim color',cloths)]},
  {name:'Clothes',whole:true,rows:[
   color('coat','Jacket',cloths),color('lining','Lining',cloths),color('shirt','Shirt',cloths),color('trousers','Trousers',cloths),color('boots','Boots',cloths),color('trim','Trim',cloths),
   range('hem','Jacket length',.04,.5),range('open','Jacket open',0,.6)]},
  {name:'Extras',whole:true,rows:[tiles('gear','Carries',[['none','Nothing'],['spear','Cape'],['satchel','Satchel'],['rope','Rope'],['pack','Backpack'],['air','Space suit']],false,true)]}
 ]
 const lens=whole=>whole?[.8,1.16]:[.04,3.3]
 let dialog,draft=null,editing='',page=0,angle=-.3,frame=0,last=0,tiling=[],tileAt=0,asked=false,left=null
 const node=q=>dialog.querySelector(q)
 const engine=()=>alpine.hydro?.()
 const el=(name,text,cls)=>{const e=document.createElement(name);if(text)e.textContent=text;if(cls)e.className=cls;return e}
 // Draw a look into a canvas, seen whole or from the chest up.
 let full
 function picture(canvas,look,whole,time,turn){
  const m=engine()
  if(!m?.gearPortrait||!m.wearLook)return
  characters.wear(0,look)
  m.portraitLens?.(...lens(whole))
  try{
   const at=m.gearPortrait(11,-1,time,turn)
   full??=Object.assign(el('canvas'),{width:480,height:600})
   full.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(m.memory.buffer,at,480*600*4),480,600),0,0)
   const g=canvas.getContext('2d'),{width:w,height:h}=canvas,k=Math.max(w/480,h/600)
   g.clearRect(0,0,w,h);g.drawImage(full,(w-480*k)/2,(h-600*k)/2,480*k,600*k)
  }finally{m.portraitLens?.(.77,1)}
 }
 function create(){
  dialog=el('dialog');dialog.id='toonMaker';dialog.setAttribute('aria-labelledby','toonTitle')
  dialog.innerHTML=`<div class="toonTop"><h2 id="toonTitle">Create your toon</h2><button type="button" id="toonExit" aria-label="Close without saving">×</button></div>
   <div class="toonView"><canvas width="480" height="600" aria-label="Your toon. Drag to turn."></canvas>
    <div class="toonTurn"><button type="button" aria-label="Turn left">‹</button><button type="button" aria-label="Turn right">›</button></div></div>
   <div class="toonSide"><div class="toonTabs" role="tablist" aria-label="What to change"></div><div id="toonRows"></div></div>
   <div class="toonFoot"><label>Name <input type="text" id="toonName" maxlength="20" autocomplete="off" spellcheck="false"></label>
    <button type="button" id="toonDelete">Delete</button><button type="button" id="toonRandom">Surprise me</button><button type="button" id="toonSave">Save and wear</button><small id="toonKeys"></small></div>`
  document.body.append(dialog)
  const canvas=node('canvas'),[less,more]=dialog.querySelectorAll('.toonTurn button')
  less.onclick=()=>{angle-=.55};more.onclick=()=>{angle+=.55}
  let from
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);from=[angle,e.clientX]}
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))angle=from[0]+(e.clientX-from[1])*.015}
  node('.toonTabs').append(...pages.map((p,i)=>{const b=el('button',p.name);b.type='button';b.setAttribute('role','tab');b.onclick=()=>turn(i);return b}))
  node('#toonExit').onclick=close
  node('#toonRandom').onclick=surprise
  node('#toonSave').onclick=finish
  node('#toonDelete').onclick=remove
  dialog.oncancel=e=>{e.preventDefault();close()}
  dialog.addEventListener('keydown',e=>{
   const at=document.activeElement,way={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key]
   if(!way||at.tagName!=='BUTTON')return
   const all=[...at.parentElement.children].filter(b=>b.tagName==='BUTTON')
   all[(all.indexOf(at)+way+all.length)%all.length].focus();e.preventDefault()
  })
 }
 function turn(i){
  page=(i+pages.length)%pages.length
  node('.toonTabs').querySelectorAll('button').forEach((b,k)=>b.setAttribute('aria-selected',String(k===page)))
  rows()
 }
 function set(field,value){
  draft[field]=value
  // A mask covers the face, so the rows for it come and go.
  if(field==='form')rows(field)
  mark();retile()
 }
 function rows(field){
  const troll=draft.form==='troll'
  tiling=[]
  const list=pages[page].rows.filter(r=>!troll||!r.person).map(r=>{
   const box=el('fieldset');box.dataset.field=r.field;box.append(el('legend',r.name))
   if(r.lo!=null){
    const input=Object.assign(el('input'),{type:'range',min:r.lo,max:r.hi,step:(r.hi-r.lo)/20,value:draft[r.field]})
    input.setAttribute('aria-label',r.name);input.oninput=()=>set(r.field,Math.round(input.valueAsNumber*1000)/1000)
    box.append(input)
   }else{
    const group=el('div','',r.list?'toonColors':'toonTiles')
    if(r.list){
     group.append(...r.list.map((c,i)=>{const b=el('button');b.type='button';b.value=c;b.style.setProperty('--tone',hex(c));b.setAttribute('aria-label',r.name+' '+(i+1));b.onclick=()=>set(r.field,c);return b}))
     const any=el('label','','toonAny'),input=Object.assign(el('input'),{type:'color',value:hex(draft[r.field])})
     any.title='Any color';input.setAttribute('aria-label',r.name+', any color');input.oninput=()=>set(r.field,number(input.value));any.append(input);group.append(any)
    }else group.append(...r.options.map(([value,name])=>{
     const b=el('button'),art=Object.assign(el('canvas'),{width:132,height:r.whole?198:150})
     b.type='button';b.value=value;b.append(art,el('span',name));b.onclick=()=>set(r.field,value)
     tiling.push({art,field:r.field,value,whole:r.whole});return b
    }))
    box.append(group)
   }
   return box
  })
  if(!list.length)list.push(el('p','A troll wears its mask instead. Change its colors under Hair and Face.'))
  node('#toonRows').replaceChildren(...list);node('#toonRows').scrollTop=0
  mark();retile()
  if(field)node('[data-field='+field+'] [aria-pressed=true]')?.focus()
 }
 function mark(){
  for(const box of dialog.querySelectorAll('#toonRows fieldset')){
   const value=draft[box.dataset.field]
   for(const b of box.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.value===String(value)))
   const any=box.querySelector('.toonAny')
   if(any){any.style.setProperty('--tone',hex(value));any.firstChild.value=hex(value);any.dataset.on=String(!box.querySelector('[aria-pressed=true]'))}
  }
  asked=false;node('#toonDelete').textContent='Delete'
 }
 // The small pictures follow every change, a few in each frame.
 const retile=()=>{tileAt=0}
 function animate(now){
  if(!dialog?.open)return
  frame=requestAnimationFrame(animate)
  if(now-last<33)return
  last=now
  picture(node('.toonView canvas'),draft,pages[page].whole,now/1000,angle)
  for(let n=0;n<2&&tileAt<tiling.length;n++){
   const t=tiling[tileAt++]
   picture(t.art,{...draft,[t.field]:t.value},t.whole,2.2,-.3)
  }
 }
 const any=list=>list[Math.floor(Math.random()*list.length)]
 function surprise(){
  const between=(a,b)=>Math.round((a+Math.random()*(b-a))*100)/100
  const options=field=>pages.flatMap(p=>p.rows).find(r=>r.field===field).options.map(o=>o[0])
  const body=any(['man','woman']),natural=Math.random()<.85
  Object.assign(draft,{form:Math.random()<.08?'troll':'person',body,skin:any(natural?skins.slice(0,9):skins.slice(9)),hair:any(natural?hairs.slice(0,11):hairs),iris:any(irises),
   face:any(options('face').slice(0,-1)),cut:any(options('cut')),hat:Math.random()<.5?'none':any(options('hat')),beard:body==='man'&&Math.random()<.45?any([1,2,3]):0,
   gear:Math.random()<.5?'none':any(options('gear')),build:between(0,1),belly:Math.random()<.7?0:between(.2,1),shoulders:between(.92,1.12),head:between(1,1.25),headWide:between(.93,1.08),headTall:between(.93,1.08),
   eyes:between(.95,1.3),smile:between(.1,.7),hem:between(.05,.4),open:between(0,.5)})
  for(const part of ['coat','lining','shirt','trousers','boots','trim'])draft[part]=any(cloths)
  draft.streak=draft.hair
  rows()
 }
 // Open with a toon's id to change it, or without one for a new toon. Leaving
 // keeps the unfinished one until the page closes.
 function open(id=''){
  if(dialog?.open)return
  if(!engine()?.gearPortrait){notify('Your toon is ready to make in a moment');return}
  if(!dialog)create()
  if(!paused)menu(true)
  const old=find(id);editing=old?id:''
  let name=old?.name
  if(left?.id===editing){draft=left.look;name=left.name}
  else draft={...start,...old?.made}
  if(!name){let n=toons.length+1;while(toons.some(t=>t.name==='Toon '+n))n++;name='Toon '+n}
  node('#toonTitle').textContent=old?'Change '+old.name:'Create your toon'
  node('#toonName').value=name;node('#toonDelete').hidden=!old
  node('#toonKeys').textContent=typeof pad!=='undefined'&&pad.using?pad.legend('LB / RB Page  ·  Right stick Turn  ·  X Surprise me  ·  Y Save  ·  B Back'):''
  angle=-.3;last=0
  dialog.showModal();turn(0)
  node('.toonTabs button').focus({preventScroll:true})
  frame=requestAnimationFrame(animate)
 }
 function shut(){
  cancelAnimationFrame(frame);dialog.close()
  characters.wear(0,globalThis.pilotLook)
  engine()?.forgetBodies?.()
 }
 function close(){
  if(!dialog?.open)return
  left={id:editing,look:draft,name:node('#toonName').value}
  shut();playMenu.characters()
 }
 function finish(){
  const name=node('#toonName').value.trim()||'Toon'
  if(!editing){let n=1;while(find('toon.'+n))n++;editing='toon.'+n}
  keep(editing,name,draft);save();left=null
  shut();wearCharacter(editing);menu(false);notify('You are '+name)
 }
 function remove(){
  if(!asked){asked=true;node('#toonDelete').textContent='Really delete?';return}
  toons=toons.filter(t=>t.who!==editing);save();left=null
  const worn=globalThis.pilotLook===editing
  characters.make(editing,null)
  if(worn)document.getElementById('pilotGrid').firstElementChild.click()
  shut();playMenu.characters()
 }
 return {list:()=>toons,find,open,get active(){return !!dialog?.open},get full(){return toons.length>=most},
  // What friends in a room are told: the look alone, without its name.
  packet:()=>{const t=find(globalThis.pilotLook);return t&&characters.pack(t.made)},
  // Bumpers change the page, the right stick turns the toon. The rest of the
  // buttons work as in every other window.
  pad(pressed,look){
   if(Math.abs(look)>.1)angle+=look*.04
   const step=pressed[4]||pressed[6]?-1:pressed[5]||pressed[7]?1:0
   if(step){turn(page+step);node('.toonTabs').children[page].focus();return true}
   if(pressed[2])surprise();else if(pressed[3])finish();else return false
   return true
  }}
})()
