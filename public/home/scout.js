// The page at /games/scout. Everything is worked out in this browser.
import {local,geo,spotted} from '../scout-core.js?v=435'
const $=id=>document.getElementById(id),worker=new Worker(new URL('./scout-worker.js?v=435',import.meta.url),{type:'module'})
const waiting=new Map();let last=0
const ask=(act,args=[],slot)=>new Promise((yes,no)=>{const id=++last;waiting.set(id,[yes,no]);worker.postMessage({id,act,args,slot})})
worker.onmessage=({data:{id,got,error,skipped}})=>{const [yes,no]=waiting.get(id);waiting.delete(id);if(error)no(Error(error));else if(!skipped)yes(got)}
worker.onerror=()=>say('This browser can’t show the Earth here. The addresses for AI agents still work.')
const say=text=>{$('state').textContent=text}
const asked=new URLSearchParams(location.search),given=(asked.get('at')||'').split(',').map(Number)
let at=given.length===2&&given.every(Number.isFinite)&&asked.get('at')?given:[36.1,-112.1],middle=at,wide=Number(asked.get('size'))||6000
let start=at,facing=Number(asked.get('facing'))||0,startFacing=facing,spots={},pick=0
const whole=[5,0],earth=34e6
const up=()=>Math.round(2*(500**($('up').value/100)))
const paint=(canvas,{px,w,h})=>{canvas.width=w;canvas.height=h;canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer),w,h),0,0)}
const metres=v=>v>=10000?Math.round(v/1000).toLocaleString('en')+' km':v>=1000?(v/1000).toFixed(1)+' km':Math.round(v)+' m'
const ways=['north','north-east','east','south-east','south','south-west','west','north-west'],way=d=>ways[Math.round(d/45)%8]

// A small picture at once, then a sharp one.
async function drawMap(){
 $('scale').textContent='White bar: '+metres(wide/4)
 for(const size of [[256,160],[640,400]]){
  const got=await ask('map',[...middle,wide,Object.values(spots),size,at],'map')
  paint($('map'),got)
 }
}
async function drawView(){
 $('facingText').textContent=way(facing)+', '+facing+'°';$('upText').textContent=up()+' m'
 for(const size of [[160,100],[480,300]])paint($('view'),await ask('view',[...at,facing,up(),up()>60?-14:-4,size],'view'))
}
const oops=e=>say(e.message)
async function tell(){
 const it=++pick,s=await ask('look',[...at,1000,facing],'look');if(it!==pick)return
 const rows=[['Place',at.map(v=>v.toFixed(5)).join(', ')],['Height',s.height+' m'],['Land',s.land+(s.depth?', '+s.depth+' m deep':s.steep>4?', '+s.steep+'° steep':', level')]]
 if(s.river)rows.push(['Nearest river',(s.river.metres?metres(s.river.metres)+' '+s.river.direction:'here')+', '+s.river.width+' m wide'],['It flows',way(s.river.flows)+(s.river.sea?', '+s.river.sea.km.toLocaleString('en')+' km to the sea':', but not to the sea')],['Banks rise',s.river.walls.left+' m on the left, '+s.river.walls.right+' m on the right'])
 $('facts').replaceChildren(...rows.map(([a,b])=>{const box=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=a;dd.textContent=b;box.append(dt,dd);return box}))
}
const record=()=>({place:{at:start.map(v=>+v.toFixed(6)),facing:startFacing},...Object.keys(spots).length?{spots}:{}})
function write(){
 // One place to a line.
 const r=record(),rows=['"place": '+JSON.stringify(r.place)];if(r.spots)rows.push('"spots": {\n'+Object.entries(r.spots).map(([k,v])=>'  '+JSON.stringify(k)+': '+JSON.stringify(v)).join(',\n')+'\n}')
 $('json').textContent=rows.join(',\n')
 $('spots').replaceChildren(...Object.keys(spots).map(name=>{
  const li=document.createElement('li'),b=document.createElement('button');li.append(name);b.type='button';b.className='quiet';b.textContent='Remove';b.setAttribute('aria-label','Remove '+name)
  b.onclick=()=>{delete spots[name];write();drawMap().catch(oops)};li.append(b);return li
 }))
}
function choose(p,turn){
 at=p.map(v=>+v.toFixed(6));if(turn!==undefined){facing=Math.round(turn/5)*5%360;$('facing').value=facing}
 history.replaceState(null,'','?at='+at.join()+'&facing='+facing+'&size='+Math.round(wide))
 return Promise.all([drawMap(),drawView(),tell()]).catch(oops)
}
function move(p){middle=[Math.max(-80,Math.min(80,p[0])),p[1]];drawMap().catch(oops)}
function zoom(k,round){
 const old=wide;wide=Math.max(200,Math.min(earth,wide*k));if(wide===old)return
 if(wide>=earth*.7)middle=whole
 else if(round){const [x,y]=local(...middle),[u,v]=local(...round),f=wide/old;middle=geo(u+(x-u)*f,v+(y-v)*f)}
 drawMap().catch(oops)
}
$('closer').onclick=()=>zoom(.4,wide>earth*.7?at:undefined);$('farther').onclick=()=>zoom(2.5)
$('earth').onclick=()=>{wide=earth;middle=whole;drawMap().catch(oops)}
const under=e=>{const b=$('map').getBoundingClientRect(),[x,y]=local(...middle);return geo(x+((e.clientX-b.left)/b.width-.5)*wide,y+(.5-(e.clientY-b.top)/b.height)*wide*.625)}
let held=null
$('map').onpointerdown=e=>{held={x:e.clientX,y:e.clientY,middle,moved:false};$('map').setPointerCapture(e.pointerId)}
$('map').onpointermove=e=>{
 if(!held)return
 const dx=e.clientX-held.x,dy=e.clientY-held.y;if(!held.moved&&Math.hypot(dx,dy)<6)return
 held.moved=true;const b=$('map').getBoundingClientRect(),[x,y]=local(...held.middle);move(geo(x-dx/b.width*wide,y+dy/b.height*wide*.625))
}
$('map').onpointerup=e=>{if(held&&!held.moved)choose(under(e));held=null}
$('map').onpointercancel=()=>held=null
$('map').addEventListener('wheel',e=>{e.preventDefault();clearTimeout(zoom.later);zoom.sum=(zoom.sum||0)+e.deltaY;const p=under(e);zoom.later=setTimeout(()=>{zoom(Math.exp(Math.max(-1.2,Math.min(1.2,zoom.sum/400))),p);zoom.sum=0},90)},{passive:false})
$('map').onkeydown=e=>{
 const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
 if(step){e.preventDefault();const [x,y]=local(...middle);move(geo(x+step[0]*wide/5,y+step[1]*wide/8))}
 else if(e.key==='+'||e.key==='=')zoom(.4);else if(e.key==='-')zoom(2.5);else if(e.key==='Enter')choose(middle)
}
$('facing').value=facing
$('facing').oninput=()=>{facing=Number($('facing').value);drawView().catch(oops)};$('up').oninput=()=>drawView().catch(oops)
$('search').onsubmit=async e=>{
 e.preventDefault();const kind=$('kind').value,within=Number($('range').value)||undefined
 say('Searching…');$('go').disabled=true
 try{
  const list=await ask('find',[kind,{near:within?at:undefined,within:within||20100,sea:$('sea').checked,most:8}])
  $('results').replaceChildren(...list.map((p,i)=>{
   const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed','false')
   b.textContent=(p.away!==undefined?p.away.toLocaleString('en')+' km away':p.at.map(v=>v.toFixed(1)).join(', '))+(p.walls?', '+p.width+' m wide'+(kind==='gorge'?', walls '+Math.min(p.walls.left,p.walls.right)+' m':''):p.rise?', rises '+p.rise+' m':'')
   b.onclick=()=>{for(const o of $('results').children)o.setAttribute('aria-pressed',o===b);wide=Math.min(wide,6000);middle=p.at;choose(p.at,p.flows);say('')}
   return b
  }))
  say(list.length?'Choose one of these places.':'Nothing like that was found. Try a wider search.')
 }catch(e){oops(e)}
 $('go').disabled=false
}
const rivers=()=>{$('sea').closest('label').hidden=!['gorge','river'].includes($('kind').value)}
$('kind').onchange=rivers;rivers()
$('start').onclick=()=>{start=at;startFacing=facing;write();say('The game starts here now.')}
$('spot').onsubmit=e=>{e.preventDefault();const name=$('spotName').value.trim();if(!name)return $('spotName').focus();if(Object.keys(spots).length>=20&&!spots[name])return say('Twenty spots are the most.');spots[name]=spotted(...local(...at));$('spotName').value='';write();drawMap().catch(oops)}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('json').textContent);$('copy').textContent='Copied'}catch{const r=document.createRange();r.selectNodeContents($('json'));getSelection().removeAllRanges();getSelection().addRange(r);$('copy').textContent='Selected, copy it now'}setTimeout(()=>$('copy').textContent='Copy',2500)}
// A game with nothing to do in it, only to walk about at the place.
$('walk').onclick=()=>{
 const game={id:'draft',name:'Look around',note:'Walk about at the place you chose',icon:'dash',intro:'Look around. Leave from the quick wheel',solo:true,vars:{score:0},modes:[{id:'look',name:'Look around',note:'No goal and no clock'}],show:[['Look around','']],end:[{if:{score:{min:1}}}],rules:[],results:[{title:'Done',tone:'good',text:'You had a look'}],...record()}
 localStorage.setItem('nmc.gameDraft',JSON.stringify(game))
 if(globalThis.sitePad?.using){sessionStorage.setItem('nmc.scoutKept',JSON.stringify({start,startFacing,spots}));location.href='../?game=draft&world=own'}
 else window.open('../?game=draft&world=own','_blank')
}
// Back from walking there with a controller, which stays in one tab.
try{const kept=JSON.parse(sessionStorage.getItem('nmc.scoutKept'));sessionStorage.removeItem('nmc.scoutKept');if(kept)({start,startFacing,spots}=kept)}catch{}
write()
choose(at).then(()=>say(''))
