// Things of a game that stand on the screen and not in the world: sticks,
// sliders, buttons, meters, boards and pictures. They are actors like all
// others (game-cast.js). games.js says which are there and what they read,
// this file draws them and tells what a hand does to them. How one looks is
// data from its game, so nothing here is ever read as code or as HTML.
// The styles are in games.css. docs/games.md explains the fields.
globalThis.gameDisplay=(()=>{
 const usual={stick:['bottom left',26],slider:['bottom',[56,11]],button:['bottom right',16],meter:['top left',[34,4]],board:['top',null],picture:['middle',30]}
 let box=null,docks=null,here=new Map(),hands={},size='',way=null
 const make=(tag,name,into)=>{const e=document.createElement(tag);if(name)e.className=name;into?.append(e);return e}
 const near=(n,a,b)=>Math.max(a,Math.min(b,n)),pair=v=>Array.isArray(v)?v:[v,v]
 function build(){
  if(box)return
  box=make('div');box.id='gameDisplay';box.hidden=true;docks={}
  for(const name of gameCheck.display.docks){docks[name]=make('div','gameDock',box);docks[name].dataset.dock=name}
  document.body.append(box)
 }
 // ---- Pictures: flat shapes, x to the right and y down from the corner. ----
 const svg=(tag,set,into)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(set))if(v!==undefined)e.setAttribute(k,v);into?.append(e);return e}
 function paint(def,scene){
  if(typeof def==='string'&&!Object.hasOwn(scene||{},def)){
   // An icon of the game itself.
   const e=svg('svg',{viewBox:'0 0 48 48'});e.innerHTML=globalThis.gameIcons?.[def]||'';e.setAttribute('stroke','#10293d');e.setAttribute('stroke-width','1.45');e.setAttribute('stroke-linejoin','round');return e
  }
  const {size:[w,h],parts}=typeof def==='string'?scene[def]:def,root=svg('svg',{viewBox:'0 0 '+w+' '+h})
  for(const p of parts){
   const [x,y]=p.at||[w/2,h/2],edge={stroke:p.edge,'stroke-width':p.edge&&(p.wide??1)},turn=p.turn&&'rotate('+p.turn+' '+x+' '+y+')'
   if(p.shape==='box'){const [a,b]=pair(p.size);svg('rect',{x:x-a/2,y:y-b/2,width:a,height:b,rx:p.round,fill:p.color,transform:turn||undefined,...edge},root)}
   else if(p.shape==='ball'){const [a,b]=pair(p.size);svg('ellipse',{cx:x,cy:y,rx:a/2,ry:b/2,fill:p.color,transform:turn||undefined,...edge},root)}
   else if(p.shape==='line')svg('polyline',{points:p.points.join(' '),fill:'none',stroke:p.color,'stroke-width':p.wide??1,'stroke-linecap':'round','stroke-linejoin':'round'},root)
   else if(p.shape==='shape')svg('polygon',{points:p.points.join(' '),fill:p.color,'stroke-linejoin':'round',...edge},root)
   else{
    // One path for each colour, so a big sprite is still a few elements.
    const k=pair(p.size??1),wide=Math.max(...p.rows.map(r=>r.length)),left=x-wide*k[0]/2,top=y-p.rows.length*k[1]/2,runs={}
    p.rows.forEach((row,j)=>{for(const m of row.matchAll(/([^.])\1*/g))(runs[m[1]]||=[]).push('M'+(left+m.index*k[0])+' '+(top+j*k[1])+'h'+m[0].length*k[0]+'v'+k[1]+'h'+-m[0].length*k[0]+'z')})
    for(const [c,d] of Object.entries(runs))svg('path',{d:d.join(''),fill:p.colors[c],'shape-rendering':'crispEdges',transform:turn||undefined},root)
   }
  }
  return root
 }
 // ---- One thing ------------------------------------------------------------
 function piece(o){
  const {spec}=o,form=spec.form,[,most]=usual[form],e=make('div','gameThing'),q={e,o,id:o.id,held:null}
  // A size is in hundredths of the shorter side of the screen.
  const want=spec.size??most,[w,h]=want==null?[null,null]:Array.isArray(want)?want:form==='meter'&&spec.way!=='round'?spec.way==='up'?[4,want]:[want,4]:form==='slider'?spec.way==='up'?[11,want]:[want,11]:form==='board'?[want,null]:[want,want]
  e.dataset.form=form;e.dataset.way=spec.way||'across';e.dataset.letters=spec.letters||'plain';e.toggleAttribute('data-clear',!!spec.clear)
  const css=e.style;css.zIndex=spec.layer||0
  for(const [k,v] of [['--color',spec.color],['--paper',spec.paper],['--ink',spec.ink],['--w',w],['--h',h],['--x',spec.shift?.[0]],['--y',spec.shift&&-spec.shift[1]],['--round',spec.round],['--steps',spec.steps]])if(v!=null)css.setProperty(k,v)
  e.setAttribute('aria-label',o.label||o.name)
  const art=(def,name)=>{if(def==null)return null;const s=paint(def,o.pictures);s.classList.add(name);return s}
  const words=(tag,name,into)=>{const s=make(tag,name,into);return {s,set(t){if(s.textContent!==t)s.textContent=t;s.hidden=!t}}}
  if(form==='board'){
   const back=art(spec.picture,'gameArt');if(back)e.append(back)
   q.title=words('strong','',e);q.text=words('p','',e);q.list=make('dl','',e)
  }else{
   q.label=words('span','gameLabel',e);const body=q.body=make('div','gameBody');e.append(body)
   if(form==='slider'||form==='stick'){
    const back=art(spec.picture,'gameArt');if(back)body.append(back);else body.dataset.plain=''
    q.knob=make('i','gameKnob',body);const face=art(spec.knob,'gameArt');if(face)q.knob.append(face);else q.knob.dataset.plain=''
   }else if(form==='meter'){
    q.bar=make('i','gameFill',body);q.num=words('b','',body)
    const back=art(spec.picture,'gameArt');if(back)e.prepend(back)
   }else if(form==='button'){
    const face=art(spec.picture,'gameArt');if(face)body.append(face)
    // Without a picture the words are the button.
    else body.append(q.label.s)
    q.key=words('kbd','',body)
   }
  }
  if(o.press||q.knob){
   e.dataset.live='';const target=q.body||e
   target.addEventListener('pointerdown',ev=>{
    ev.preventDefault();ev.stopPropagation()
    if(q.held!=null)return
    q.held=ev.pointerId;try{target.setPointerCapture(ev.pointerId)}catch{}
    e.dataset.held='';q.knob?pull(q,ev):hands.press?.(q.id,true)
   })
   if(q.knob)target.addEventListener('pointermove',ev=>{if(ev.pointerId===q.held)pull(q,ev)})
   const let_=ev=>{if(ev.pointerId!==q.held)return;q.held=null;delete e.dataset.held;q.knob?hands.drag?.(q.id,null):hands.press?.(q.id,false)}
   for(const n of ['pointerup','pointercancel','lostpointercapture'])target.addEventListener(n,let_)
   target.addEventListener('contextmenu',ev=>ev.preventDefault())
  }
  read(q,o);return q
 }
 // Where the hand is on a stick or a slider, from -1 to 1, right and up.
 function pull(q,ev){
  const r=q.body.getBoundingClientRect(),k=q.knob.getBoundingClientRect(),{form,way}=q.o.spec
  let x=(ev.clientX-r.left-r.width/2)/Math.max(8,(r.width-k.width)/2),y=(r.top+r.height/2-ev.clientY)/Math.max(8,(r.height-k.height)/2)
  if(form==='stick'){const l=Math.max(1,Math.hypot(x,y));x/=l;y/=l}
  else if(way==='up')x=0
  else y=0
  hands.drag?.(q.id,[near(x,-1,1),near(y,-1,1)])
 }
 function read(q,o){
  q.o=o;const {spec}=o
  q.label?.set(o.label||'')
  if(q.title){
   q.title.set(o.title||'');q.text.set(o.text||'')
   const key=JSON.stringify(o.rows||[]);if(key!==q.rows){q.rows=key;q.list.replaceChildren(...(o.rows||[]).map(([a,b])=>{const d=make('div');make('dt','',d).textContent=a;make('dd','',d).textContent=b;return d}))}
  }
  if(q.bar){q.bar.style.setProperty('--part',near(o.part||0,0,1).toFixed(4));q.e.dataset.low=String(o.part<.2);q.num.set(o.number||'')}
  if(q.key)q.key.set(o.key||'')
  if(spec.form==='picture'&&q.count!==(o.count??1)){
   q.count=o.count??1;q.body.replaceChildren(...Array.from({length:q.count},()=>{const s=paint(spec.picture,o.pictures);s.classList.add('gameArt');return s}))
  }
  if(o.set)stand(q,o.set)
 }
 function stand(q,[x,y]){
  const key=x.toFixed(3)+' '+y.toFixed(3);if(key===q.at||!q.knob)return
  q.at=key;q.knob.style.setProperty('--sx',x.toFixed(3));q.knob.style.setProperty('--sy',(-y).toFixed(3))
 }
 // ---- All of them ------------------------------------------------------------
 // Two rows of things never lie on each other: the middle one makes way for
 // what stands left and right of it, and for the card of the game.
 function arrange(card){
  const at=n=>[...docks[n].children].map(e=>e.getBoundingClientRect()).reduce((a,r)=>r.width?a?[Math.min(a[0],r.left),Math.min(a[1],r.top),Math.max(a[2],r.right),Math.max(a[3],r.bottom)]:[r.left,r.top,r.right,r.bottom]:a,null)
  for(const e of Object.values(docks))e.style.translate=''
  const meets=(a,b)=>a&&b&&a[0]<b[2]+6&&a[2]>b[0]-6&&a[1]<b[3]+6&&a[3]>b[1]-6
  const taken=[card,way?.getBoundingClientRect()].filter(r=>r?.width).map(r=>[r.left,r.top,r.right,r.bottom])
  for(const [edge,to] of [['top',1],['bottom',-1]]){
   const settled=to>0&&card?[[card.left,card.top,card.right,card.bottom]]:[]
   for(const n of [edge+' left',edge+' right',edge]){
    const own=at(n);if(!own)continue
    let by=0
    for(let i=0;i<4;i++){
     const r=[own[0],own[1]+by,own[2],own[3]+by],hit=settled.find(s=>meets(r,s));if(!hit)break
     by=to>0?hit[3]+8-own[1]:hit[1]-8-own[3]
    }
    if(by)docks[n].style.translate='0 '+Math.round(by)+'px'
    settled.push([own[0],own[1]+by,own[2],own[3]+by]);taken.push(settled.at(-1))
   }
  }
  // What stands halfway up a side moves up or down into the free part of its
  // edge, and further in where a low screen has no such part.
  for(const [n,to] of [['left',1],['right',-1]]){
   const own=at(n);if(!own)continue
   const wide=own[2]-own[0],tall=own[3]-own[1],fits=(x,y)=>x>=0&&x+wide<=innerWidth&&y>=8&&y+tall<=innerHeight-8&&!taken.some(s=>meets([x,y,x+wide,y+tall],s))
   let best=null
   for(let step=0;step<innerWidth/2&&!best;step+=12){
    const x=own[0]+to*step
    for(let d=0;d<innerHeight&&!best;d+=6)for(const y of [own[1]-d,own[1]+d])if(!best&&fits(x,y))best=[x-own[0],y-own[1]]
   }
   if(best&&(best[0]||best[1]))docks[n].style.translate=best.map(v=>Math.round(v)+'px').join(' ')
   taken.push(best?[own[0]+best[0],own[1]+best[1],own[2]+best[0],own[3]+best[1]]:own)
  }
 }
 function show(list,h,card){
  if(!list.length&&!here.size)return
  build();hands=h;box.hidden=!list.length
  const left=new Map(here);let changed=false
  for(const o of list){
   const key=JSON.stringify([o.spec,o.press]),old=here.get(o.id)
   left.delete(o.id)
   if(old&&old.stamp===key){read(old,o);continue}
   const q=piece(o);changed=true
   if(old)old.e.replaceWith(q.e);else docks[o.spec.dock||usual[o.spec.form][0]].append(q.e)
   q.stamp=key;here.set(o.id,q)
  }
  for(const [id,q] of left){q.e.remove();here.delete(id);changed=true;if(q.held!=null)q.knob?hands.drag?.(id,null):hands.press?.(id,false)}
  // The button to get in or out of something comes and goes beside them.
  way??=document.getElementById?.('exit')||null
  const text=(way?.hidden??true)+' '+box.textContent.length+' '+innerWidth+' '+innerHeight+' '+(card?[card.left,card.top,card.right,card.bottom].map(Math.round):'')
  if(changed||text!==size){size=text;arrange(card)}
  const live=list.some(o=>o.spec.input&&o.spec.input!=='none'||['stick','slider'].includes(o.spec.form)&&o.spec.input!=='none')
  document.body.classList.toggle('game-stick',live)
  document.body.classList.toggle('game-buttons',list.some(o=>o.press))
 }
 const move=(id,at)=>{const q=here.get(id);if(q)stand(q,at)}
 function flash(id){const e=here.get(id)?.e;if(!e)return;e.dataset.pressed='';setTimeout(()=>delete e.dataset.pressed,140)}
 function clear(){show([],hands);if(box)box.hidden=true}
 return {show,move,flash,clear}
})()
