// A controller on the pages outside the game: How to play, Games, Simulations,
// Shared builds and Find a place. It moves the browser's own focus, so every
// link, button and field keeps doing what it does for a mouse. The buttons
// mean what they mean in the game's menus (public/controller.js).
globalThis.sitePad=(()=>{
 const root=new URL('../',document.currentScript.src),at=p=>new URL(p,root).href
 const pages=[['homepage','How to play'],['games','Games'],['simulations','Simulations'],['resources','Shared builds'],['games/scout','Find a place']]
 const here=pages.findIndex(([p])=>new URL(p,root).pathname===location.pathname.replace(/\/$/,''))
 const store={get(k){try{return JSON.parse(sessionStorage.getItem(k))}catch{return null}},set(k,v){try{sessionStorage.setItem(k,JSON.stringify(v))}catch{}},drop(k){try{sessionStorage.removeItem(k)}catch{}}}
 // The world the player came from: their own or the shared one.
 const world=()=>{try{return at(sessionStorage.getItem('nmc.simFrom')==='/world'?'world':'./')}catch{return at('./')}}
 const sony={A:'×',B:'○',X:'□',Y:'△',RT:'R2',LT:'L2',LB:'L1',RB:'R1',Start:'Options'}
 const make=(tag,name,text)=>{const e=document.createElement(tag);if(name)e.className=name;if(text!=null)e.textContent=text;return e}
 const calm=matchMedia('(prefers-reduced-motion:reduce)')
 let using=false,ps=false,index=-1,prev=[],by=-1,looping=false,last=0
 let held='',again=0,goal=null,holding=null,keyboard=null,origin=null,shot=null,note='',noteUntil=0,want=null
 const remember=()=>store.set('nmc.sitePage',location.pathname+location.search)
 remember()

 // ---- The line at the bottom -----------------------------------------------
 const bar=make('div','padBar');bar.setAttribute('aria-hidden','true')
 if('popover' in bar)bar.popover='manual'
 const tabs=make('div','padPages'),hints=make('div','padKeys');let written='',over=null
 pages.forEach(([,name],i)=>tabs.append(make('span',i===here?'on':'',name)))
 const left=make('kbd','','LB'),right=make('kbd','','RB');tabs.prepend(left);tabs.append(right)
 bar.append(tabs,hints)
 function hint(){
  if(!using)return
  const e=current(),dialog=opened(),video=e?.tagName==='VIDEO'&&e
  const list=keyboard?[['A','Type'],['X','Erase'],['RB','Space'],['LB','Aa #'],['LT RT','Move cursor'],['Y','Done']]:
   holding?.tagName==='CANVAS'?[['Stick','Move'],['LT RT','Zoom'],['A','Choose the middle'],['B','Done']]:
   holding?[['← →','Change'],['A','Done']]:
   dialog?.id==='photo'?[['← →','Next photo'],['B','Close']]:
   dialog?[['A','Choose'],['B','Close']]:
   [...e?[['A',video?(video.paused?'Play':'Pause'):typed(e)?'Type':adjusts(e)?'Adjust':'Choose']]:[],
    ...video?[['← →','Skip 10 s'],['Y','Full screen']]:[],
    ['B',playing()?'Stop':here>0?'Back':'Play'],['LT RT','Sections'],...video?[]:[['Right stick','Scroll']],...here>0?[['Start','Play']]:[]]
  const text=noteUntil>performance.now()?note:JSON.stringify([ps,list])
  if(text!==written){
   written=text;left.textContent=ps?'L1':'LB';right.textContent=ps?'R1':'RB';tabs.hidden=!!(keyboard||holding||dialog)
   hints.replaceChildren(...text===note?[make('span','',note)]:list.map(([key,does])=>{
    const s=make('span');for(const k of key.split(' ').length>1&&!/stick|←/.test(key)?key.split(' '):[key])s.append(make('kbd','',ps&&sony[k]||k));s.append(does);return s
   }))
  }
  // A dialog covers everything that was there before it.
  if(bar.popover&&(over!==dialog||!bar.matches(':popover-open'))){over=dialog;if(bar.matches(':popover-open'))bar.hidePopover();bar.showPopover()}
  if(keyboard)keyboard.box.style.bottom=bar.offsetHeight+8+'px'
 }
 const say=text=>{note=text;noteUntil=performance.now()+5000}
 function mode(on){
  if(on===using)return
  using=on;document.documentElement.classList.toggle('padOn',on)
  if(on){if(!bar.isConnected)document.body.append(bar);if(!usable(current()))light(first())}
  else{type(null);hold(null);light(null,true);goal=null;written='';bar.remove();over=null}
 }

 // ---- What can be chosen ---------------------------------------------------
 // Other sites and pages of plain text have no way back with a controller.
 const lost=a=>{const u=new URL(a.href,location.href);return u.origin!==location.origin||u.pathname.endsWith('.md')||u.searchParams.has('agent')}
 const typed=e=>e.tagName==='TEXTAREA'||e.tagName==='INPUT'&&['text','search'].includes(e.type)
 const adjusts=e=>e.type==='range'||e.tagName==='CANVAS'
 const opened=()=>[...document.querySelectorAll('dialog[open]')].at(-1)||null
 const usable=e=>!!e&&e.isConnected&&!e.disabled&&e.getClientRects().length>0&&(!e.checkVisibility||e.checkVisibility({visibilityProperty:true}))&&!(e.tagName==='A'&&lost(e))&&(opened()?opened().contains(e):true)
 const choices=()=>[...(opened()||document).querySelectorAll('a[href],button,input,select,textarea,summary,canvas[tabindex],video[controls]')].filter(e=>!e.closest('.padKeyboard')&&usable(e))
 const playing=()=>[...document.querySelectorAll('video')].find(v=>!v.paused&&!v.ended)
 let lit=null
 const current=()=>usable(lit)?lit:null
 function light(e,quiet){
  if(lit!==e)lit?.classList.remove('padAt')
  lit=e
  if(!e||quiet)return
  e.classList.add('padAt')
  if(document.activeElement!==e)e.focus({preventScroll:true})
 }
 // Places on the whole page, as it will be once the scrolling has ended. What
 // sticks to the top of the window counts where it stands in the page.
 const scroll=()=>opened()?0:goal??scrollY
 function box(e){
  const r=e.getBoundingClientRect(),stuck=!opened()&&e.closest('.bar,.device'),y=opened()?0:scrollY
  let top=r.top+y
  if(stuck){const before=stuck.previousElementSibling;top=r.top-stuck.getBoundingClientRect().top+(before?before.getBoundingClientRect().bottom+y:0)}
  return {e,left:r.left,right:r.right,top,bottom:top+r.height,stuck:!!stuck&&r.bottom>0&&r.top<innerHeight}
 }
 const topPad=()=>opened()?0:document.querySelector('.device')?130:76
 const bottomPad=()=>keyboard?keyboard.box.offsetHeight+bar.offsetHeight+16:bar.offsetHeight+16
 const view=()=>({top:scroll()+topPad(),bottom:scroll()+innerHeight-bottomPad()})
 const seen=b=>{const v=view();return b.stuck||b.bottom>v.top+4&&b.top<v.bottom-4}
 const limit=y=>Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,y))
 function glide(y){if(opened())return;goal=limit(y);if(calm.matches){scrollTo({top:goal,behavior:'instant'});goal=null}}
 function show(e){
  if(opened()){e.scrollIntoView({block:'nearest'});return}
  const b=box(e),v=view(),tall=b.bottom-b.top>v.bottom-v.top
  if(e.closest('.bar'))glide(0)
  else if(b.top<v.top||tall)glide(b.top-topPad()-12)
  else if(b.bottom>v.bottom)glide(scroll()+b.bottom-v.bottom+12)
 }
 function first(){
  const all=choices().map(box),main=all.filter(b=>!b.e.closest('.bar,.device')&&seen(b))
  return (main.find(b=>b.e.matches('.play'))||main[0]||(scroll()<9?all[0]:null))?.e||null
 }
 const apart=(a,b,c,d)=>Math.max(0,c-b,a-d)
 // The nearest choice that way, or null.
 function toward(dir,from,all){
  let best=null,least=Infinity
  for(const b of all){
   if(b.e===from.e)continue
   let score
   if(dir==='down'||dir==='up'){
    const gap=dir==='down'?b.top-from.bottom:from.top-b.bottom
    if(gap<-6)continue
    score=gap+.6*apart(from.left,from.right,b.left,b.right)+.05*Math.abs(b.left-from.left)
   }else{
    const gap=dir==='right'?b.left-from.right:from.left-b.right
    if(gap<-6||apart(from.top,from.bottom,b.top,b.bottom)>0)continue
    score=gap+.6*Math.abs((b.top+b.bottom-from.top-from.bottom)/2)
   }
   if(score<least){least=score;best=b}
  }
  return best
 }
 function move(dir){
  const all=choices().map(box),v=view(),now=current()&&all.find(b=>b.e===current()),on=now&&seen(now)
  const wide={left:0,right:innerWidth,top:v.top,bottom:v.top},down=dir==='down'
  if(dir==='left'||dir==='right'){const to=on&&toward(dir,now,all);if(to){light(to.e);show(to.e)}else if(!on)light(first());return}
  const from=on?now:down?wide:{...wide,top:v.bottom,bottom:v.bottom}
  const to=toward(dir,from,all),far=(v.bottom-v.top)*.5
  // Long texts without a choice are read a good half window at a time.
  if(!to||(down?to.bottom-v.bottom:v.top-to.top)>far&&!opened()){glide(scroll()+(down?1.2:-1.2)*far);return}
  light(to.e);show(to.e)
 }
 // The triggers go from heading to heading.
 function section(d){
  if(opened())return
  const y=scroll()+topPad(),marks=[0,...[...document.querySelectorAll('main h2,main h1')].filter(h=>h.getClientRects().length).map(h=>h.getBoundingClientRect().top+scrollY-24)].sort((a,b)=>a-b)
  const to=d>0?marks.find(m=>m>y+8):marks.findLast(m=>m<y-8)
  if(to===undefined){if(d<0)glide(0);return}
  glide(to-topPad());light(null);light(first())
 }
 function flip(d){if(here>=0)go(at(pages[(here+d+pages.length)%pages.length][0]))}
 const go=to=>{location.href=to}

 // ---- Fields ---------------------------------------------------------------
 const tell=(e,...names)=>{for(const n of names)e.dispatchEvent(new Event(n,{bubbles:true}))}
 function pick(select){
  const d=make('dialog','padList'),title=make('p','',select.closest('label')?.querySelector('span')?.textContent||document.querySelector('label[for="'+select.id+'"]')?.textContent||'Choose')
  d.append(title)
  for(const o of select.options){
   if(o.disabled||o.hidden)continue
   const b=make('button','',o.textContent);b.type='button';b.setAttribute('aria-pressed',String(o.selected))
   b.onclick=()=>{d.close();select.value=o.value;tell(select,'input','change')};d.append(b)
  }
  d.onclose=()=>{d.remove();light(select)}
  document.body.append(d);d.showModal();light(d.querySelector('[aria-pressed=true]')||d.querySelector('button'))
  lit?.scrollIntoView({block:'nearest'})
 }
 let cross=null
 function hold(e){
  if(holding){holding.classList.remove('padHeld');if(holding.type==='range')tell(holding,'change')}
  cross?.remove();cross=null;holding=e
  if(!e)return
  e.classList.add('padHeld');show(e)
  if(e.tagName==='CANVAS'){cross=make('div','padCross');document.body.append(cross)}
 }
 const key=(e,k)=>e.dispatchEvent(new KeyboardEvent('keydown',{key:k,cancelable:true}))
 function adjust(dir){
  if(holding.tagName==='CANVAS'){key(holding,{left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown'}[dir]);return}
  const {min,max,step}=holding,by=Math.max(+step||1,Math.round((max-min)/50)),d=dir==='right'||dir==='up'?1:-1
  holding.value=+holding.value+d*by;tell(holding,'input')
 }

 // ---- The keyboard ---------------------------------------------------------
 // Laid out like the one in the game, ten columns wide, with small letters,
 // capitals and signs, because these fields take whole sentences and JSON.
 const sheets=[['1234567890','qwertyuiop','asdfghjkl⌫','zxcvbnm,.?'],['1234567890','QWERTYUIOP','ASDFGHJKL⌫','ZXCVBNM!\'-'],['1234567890','{}[]()<>"\'',':;,.!?-_/⌫','+=*#@&%$|\\']]
 const foot=[['Aa #',1],['Space',3],['◀',1],['▶',1],['↵',2],['Done',2]]
 function type(field){
  if(keyboard){keyboard.box.remove();const f=keyboard.field;keyboard=null;tell(f,'change');if(using){light(f);show(f)}}
  if(!field)return
  const box=make('div','padKeyboard');box.onpointerdown=e=>e.preventDefault()
  keyboard={field,box,sheet:0,row:2,column:4,keys:[]}
  document.body.append(box);lay();show(field);field.selectionStart=field.selectionEnd=field.value.length
 }
 function lay(){
  const k=keyboard;k.keys=[]
  const rows=[...sheets[k.sheet].map(r=>[...r].map(c=>[c,1])),foot.map(([n,w])=>n==='↵'&&k.field.tagName!=='TEXTAREA'?['Clear',w]:[n,w])]
  k.box.replaceChildren(...rows.flatMap((r,row)=>{
   let left=0
   return r.map(([name,span])=>{const b=make('button','',name);b.type='button';b.tabIndex=-1;b.style.gridColumn='span '+span;b.onclick=()=>press(name);k.keys.push({b,name,row,left,span});left+=span;return b})
  }))
  mark()
 }
 const under=()=>keyboard.keys.find(k=>k.row===keyboard.row&&keyboard.column>=k.left&&keyboard.column<k.left+k.span)
 function mark(){const on=under();for(const k of keyboard.keys)k.b.classList.toggle('on',k===on)}
 function step(dir){
  const k=keyboard,on=under()
  if(dir==='up'||dir==='down')k.row=(k.row+(dir==='up'?4:1))%5
  else k.column=dir==='right'?(on.left+on.span)%10:(on.left+9)%10
  mark()
 }
 function write(text,back=0){
  const f=keyboard.field,a=f.selectionStart,b=f.selectionEnd
  if(text&&f.maxLength>0&&f.value.length-(b-a)+text.length>f.maxLength)return
  f.setRangeText(text,a===b?Math.max(0,a-back):a,b,'end');tell(f,'input')
 }
 function caret(d){const f=keyboard.field,p=Math.max(0,Math.min(f.value.length,(d<0?f.selectionStart:f.selectionEnd)+d));f.setSelectionRange(p,p);f.blur();f.focus({preventScroll:true})}
 function press(name){
  if(name==='Done')type(null)
  else if(name==='Aa #'){keyboard.sheet=(keyboard.sheet+1)%3;lay()}
  else if(name==='⌫')write('',1)
  else if(name==='Clear'){keyboard.field.select();write('')}
  else if(name==='◀'||name==='▶')caret(name==='◀'?-1:1)
  else write(name==='Space'?' ':name==='↵'?'\n':name)
 }

 // ---- The buttons ----------------------------------------------------------
 function photo(d){
  const all=[...document.querySelectorAll('[data-photo]')],next=all[(all.indexOf(shot)+d+all.length)%all.length]
  opened().close();over=null;shot=origin=next;next.click();light(opened().querySelector('button'))
 }
 function choose(){
  const e=current()
  if(!e){light(first());return}
  if(typed(e)&&!e.readOnly)return type(e)
  if(e.tagName==='SELECT')return pick(e)
  if(adjusts(e))return hold(e)
  if(e.tagName==='VIDEO'){e.paused?e.play().catch(()=>{}):e.pause();return}
  // A link within the page scrolls there and lights its first choice.
  const id=e.tagName==='A'&&e.hash&&e.pathname===location.pathname&&document.getElementById(e.hash.slice(1))
  if(id){glide(id.id==='top'?0:id.getBoundingClientRect().top+scrollY-topPad());light(null);light(first());return}
  const before=opened();origin=e
  if(e.dataset.photo)shot=e
  const film=e.matches('.watch')&&e.closest('.film')?.querySelector('video')
  e.click()
  if(film){
   light(film);show(film)
   // Some browsers do not count a controller as a touch of the page.
   setTimeout(()=>{if(film.paused&&!film.ended&&!film.currentTime){film.muted=true;film.play().then(()=>say('This browser plays it without sound. Click the film for sound.')).catch(()=>{})}},600)
  }else if(opened()!==before)light(opened()?opened().querySelector('button'):usable(origin)?origin:first())
 }
 function back(){
  const dialog=opened(),film=playing()
  if(document.fullscreenElement)document.exitFullscreen()
  else if(dialog){dialog.close();if(dialog.isConnected||!usable(lit))light(usable(origin)?origin:first())}
  else if(film)film.pause()
  else go(here===4?at('games'):here>0?at('homepage'):world())
 }
 const dirs={12:'up',13:'down',14:'left',15:'right'}
 function act(now,pressed,btn,axes){
  const dead=v=>Math.abs(v)>.18?v:0,[x,y,,ry]=axes.map(dead)
  const stick=Math.max(Math.abs(x),Math.abs(y))>.57?Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up':''
  const dir=dirs[[12,13,14,15].find(i=>btn[i])]||stick
  let turn=false
  if(!dir)held=''
  else if(dir!==held||now>=again){again=now+(held===dir?holding||keyboard?105:142:365);held=dir;turn=true}
  if(keyboard){
   if(!keyboard.field.isConnected||pressed[1]||pressed[3]||pressed[9])return type(null)
   if(pressed[0])press(under().name)
   else if(pressed[2]){write('',1);erase=now+400}
   else if(btn[2]&&now>=erase){write('',1);erase=now+90}
   else if(pressed[4])press('Aa #')
   else if(pressed[5])write(' ')
   else if(pressed[6]||pressed[7])caret(pressed[6]?-1:1)
   else if(turn)step(dir)
   return
  }
  if(holding){
   if(pressed[1]||!usable(holding)||pressed[0]&&holding.type==='range')return hold(null)
   if(pressed[0])key(holding,'Enter')
   else if(pressed[6]||pressed[7])key(holding,pressed[7]?'+':'-')
   else if(turn)adjust(dir)
   return
  }
  const video=current()?.tagName==='VIDEO'&&current()
  if(pressed[1])return back()
  if(pressed[9])return go(world())
  if(pressed[0])return choose()
  if(document.fullscreenElement&&!video)return
  if(pressed[3]&&video){document.fullscreenElement?document.exitFullscreen():video.requestFullscreen?.()?.catch?.(()=>say('This browser doesn’t open it full screen from a controller.'));return}
  if(turn&&video&&(dir==='left'||dir==='right')){video.currentTime=Math.max(0,Math.min(video.duration||0,video.currentTime+(dir==='left'?-10:10)));return}
  if(document.fullscreenElement)return
  if(opened()?.id==='photo'){if(turn&&(dir==='left'||dir==='right'))photo(dir==='left'?-1:1);return}
  if(!opened()){
   if(pressed[4]||pressed[5])return flip(pressed[4]?-1:1)
   if(pressed[6]||pressed[7])return section(pressed[6]?-1:1)
  }
  if(ry){
   const d=ry*Math.abs(ry)*(now-last)*2.4
   if(opened())opened().scrollTop+=d
   else{goal=null;scrollTo({top:scrollY+d,behavior:'instant'})}
  }
  if(turn)move(dir)
 }
 let erase=0
 const down=b=>b.pressed||b.value>.52
 function poll(now){
  let list=[]
  try{list=[...navigator.getGamepads()]}catch{}
  let game=list[index]
  if(!game||game.connected===false){
   game=list.find(p=>p&&p.connected!==false&&p.buttons.length>=10&&p.axes.length>=4);prev=null
   if(!game){index=-1;return false}
   index=game.index;ps=/dualshock|dualsense|playstation|054c|wireless controller/i.test(game.id)&&!/xbox|045e/i.test(game.id)
  }
  const btn=[...game.buttons].map(down),axes=[...game.axes].slice(0,4)
  if(document.hidden||!document.hasFocus()){prev=btn;return true}
  // On a new page the first press is what shows the controller to it. The one
  // that opened the page may still be down and must not act again.
  if(!prev){
   prev=btn.map((on,i)=>on&&(!came||i===came.by&&now<(i===4||i===5?500:1000)))
   if(!came&&btn.some(Boolean)){mode(true);return true}
  }
  const pressed=btn.map((on,i)=>on&&!prev[i])
  prev=btn
  const active=pressed.some(Boolean)||axes.some(v=>Math.abs(v)>.57)
  if(pressed.some(Boolean)){by=pressed.indexOf(true);want=null}
  if(!using){if(active){mode(true);held='wake';again=now+365}return true}
  if(active)came=null
  // Something else took the focus, such as the page itself.
  const focus=document.activeElement
  if(focus!==lit&&focus!==document.body&&usable(focus)&&focus.matches('a[href],button,input,select,textarea,summary,canvas,video')&&!keyboard){goal=null;light(focus)}
  act(now,pressed,btn,axes)
  return true
 }
 function frame(now){
  if(poll(now)||using&&came){
   if(goal!==null){
    const left=goal-scrollY
    if(Math.abs(left)<1.5){scrollTo({top:goal,behavior:'instant'});goal=null}
    else scrollTo({top:scrollY+left*(1-Math.exp(-(now-last)/70))+Math.sign(left)*.6,behavior:'instant'})
   }
   if(cross&&holding){const r=holding.getBoundingClientRect();cross.style.transform='translate('+(r.left+r.width/2)+'px,'+(r.top+r.height/2)+'px)'}
   // Back from a game: light the one that was started, once the list is here.
   if(want){
    const e=[...document.querySelectorAll('a[href]')].find(a=>a.href===want.href)
    if(e&&usable(e)){want=null;light(e);show(e)}else if(now>want.until)want=null
   }
   hint();last=now;requestAnimationFrame(frame)
  }else{looping=false;mode(false)}
 }
 function begin(){if(!looping){looping=true;last=performance.now();requestAnimationFrame(frame)}}
 addEventListener('gamepadconnected',begin)
 for(const n of ['pointerdown','keydown','wheel'])addEventListener(n,e=>{if(e.isTrusted&&!e.target.closest?.('.padKeyboard'))mode(false)},{capture:true,passive:true})
 addEventListener('pointermove',e=>{if(e.isTrusted&&Math.hypot(e.movementX,e.movementY)>3)mode(false)},{passive:true})
 addEventListener('pagehide',()=>{
  remember()
  if(!using)return
  store.set('nmc.sitePad',{ps,by})
  store.set('nmc.siteAt',{path:location.pathname,href:lit?.tagName==='A'?lit.href:''})
 })
 // Who came here with a controller sees the buttons at once.
 let came=store.get('nmc.sitePad');store.drop('nmc.sitePad')
 function arrive(){
  if(!came)return
  ps=!!came.ps
  const old=store.get('nmc.siteAt');store.drop('nmc.siteAt')
  if(old?.path===location.pathname&&old.href)want={href:old.href,until:performance.now()+5000}
  mode(true);begin()
 }
 if(document.readyState==='complete')arrive();else addEventListener('load',arrive)
 // A page that the browser kept has its old press still in memory.
 addEventListener('pageshow',e=>{if(e.persisted){prev=null;index=-1;begin()}})
 return {get using(){return using},get lit(){return current()}}
})()
