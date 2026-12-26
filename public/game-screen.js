// The screen a game may bring along: buttons for what can be done right here,
// bars such as energy, a talk box with choices, and a clear view without the
// world's own readouts. games.js says what to show, this file shows it.
// The styles are in games.css.
globalThis.gameScreen=(()=>{
 let box=null,meters,deeds,talk,press_=()=>{},pick=null,at=0,choices=[],shown='',drawn='',plain=false
 const make=(tag,name,into)=>{const e=document.createElement(tag);if(name)e.className=name;into?.append(e);return e}
 // Nothing is added to the page before the first game that needs it.
 function build(){
  if(box)return
  box=make('div');box.id='gameScreen';box.hidden=true
  meters=make('div','gameBars',box);deeds=make('div','gameActs',box);talk=make('section','gameTalk',box)
  talk.setAttribute('role','dialog');talk.setAttribute('aria-live','polite');talk.hidden=true
  document.body.append(box)
 }
 // How a section looks as a whole. An empty one brings the world's own back.
 const parts={map:'game-map',tools:'game-tools',readouts:'game-readouts'}
 function dress({bare=false,world=[],bars:rows,card=true,jump=true,walk=true,color,paper,ink,use=false}={}){
  const page=document.body;plain=!!bare&&!world.includes('readouts')
  if(!page?.classList?.toggle||!page.style&&!bare)return
  page.classList.toggle('game-bare',!!bare)
  page.classList.toggle('game-papered',!!paper)
  page.classList.toggle('game-use',!!bare&&use)
  page.classList.toggle('game-nocard',!card);page.classList.toggle('game-nojump',!jump);page.classList.toggle('game-still',!walk)
  for(const [k,name] of Object.entries(parts))page.classList.toggle(name,!!bare&&world.includes(k))
  for(const [k,v] of [['--game-color',color],['--game-paper',paper],['--game-ink',ink]])v?page.style.setProperty(k,v):page.style?.removeProperty?.(k)
  if(!rows&&meters){meters.replaceChildren();drawn=''}
  globalThis.hudRoom?.arrange?.()
 }
 function bars(rows){
  build();box.hidden=false
  const key=JSON.stringify(rows);if(key===drawn)return
  drawn=key
  while(meters.children.length>rows.length)meters.lastChild.remove()
  rows.forEach((row,i)=>{
   let bar=meters.children[i]
   if(!bar){bar=make('div','gameBar',meters);make('span','',bar);make('i','',bar);make('b','',bar)}
   const [name,line,text]=bar.children,part=Math.max(0,Math.min(1,row.part||0))
   name.textContent=row.name;text.textContent=row.text
   line.style.setProperty('--part',part);line.style.setProperty('--bar',row.color||'#83f6c4');bar.dataset.low=String(part<.2)
  })
 }
 function offer(rows,press){
  if(!box&&!rows.length)return
  build();box.hidden=false
  if(press)press_=press
  const key=JSON.stringify(rows);if(key===shown)return
  shown=key
  while(deeds.children.length>rows.length)deeds.lastChild.remove()
  rows.forEach((row,i)=>{
   let b=deeds.children[i]
   if(!b){
    b=make('button','',deeds);b.type='button';b.tabIndex=-1;make('kbd','',b);make('span','',b)
    b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();press_(i)})
   }
   b.children[0].textContent=row.key;b.children[1].textContent=row.name
  })
 }
 function press(i){const b=deeds?.children[i];if(!b)return;b.dataset.pressed='true';setTimeout(()=>delete b.dataset.pressed,140)}
 function ask(q,done){
  build();box.hidden=false;pick=done;at=0;choices=[]
  if(document.pointerLockElement)document.exitPointerLock?.()
  talk.replaceChildren();talk.hidden=false
  talk.classList.toggle('faced',!!q.face)
  if(q.face){const i=make('img','gameFace',talk);i.alt='';i.src=q.face}
  if(q.name)make('strong','',talk).textContent=q.name
  make('p','',talk).textContent=q.text
  const list=make('div','gameChoices',talk)
  choices=q.choices.map((c,i)=>{
   const b=make('button','',list);b.type='button';b.textContent=c.say
   b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();choose(i)})
   b.addEventListener('pointerenter',()=>mark(i));return b
  })
  document.body.classList.toggle('game-talk',true);mark(0)
 }
 function mark(i){at=(i+choices.length)%choices.length;choices.forEach((b,k)=>b.setAttribute('aria-current',String(k===at)))}
 function choose(i=at){
  if(!pick||!choices[i])return false
  const done=pick;hush();done(i);return true
 }
 function hush(){pick=null;choices=[];if(talk)talk.hidden=true;document.body.classList.toggle?.('game-talk',false)}
 // While somebody asks, the keys belong to the answer.
 function key(code){
  if(!pick)return false
  const n=/^(?:Digit|Numpad)([1-8])$/.exec(code)
  if(n)choose(n[1]-1)
  else if(['ArrowDown','KeyS'].includes(code))mark(at+1)
  else if(['ArrowUp','KeyW'].includes(code))mark(at-1)
  else if(['Enter','Space','KeyY','NumpadEnter'].includes(code))choose()
  return !/^(F\d+|Tab)$/.test(code)
 }
 function clear(){
  if(box){hush();box.hidden=true;meters.replaceChildren();deeds.replaceChildren();shown=drawn=''}
  if(document.body?.classList?.contains?.('game-bare')||document.body?.classList?.contains?.('game-nocard')||document.body?.style?.getPropertyValue?.('--game-color')||document.body?.style?.getPropertyValue?.('--game-paper'))dress()
 }
 return {dress,bars,offer,press,ask,choose,key,clear,get plain(){return plain}}
})()
