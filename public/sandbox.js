// These are setups, not simulations. Only edits, impulses and observation
// points belong here. The live engine supplies all motion and water levels.
function fieldExperiments(m,wood){
 const step=seconds=>{for(let i=0;i<seconds*4;i++)m.flowStep(.25)}
 function cuts(end,from=end+6){
  for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]])
   for(let d=from;d>=end;d-=2)m.edit(400+a*d,138+b*d,480-10*(d-6),29)
 }
 function box(start,end,left,right,bottom){
  for(let x=start+1;x<=end;x+=2)for(let y=left+1;y<=right;y+=2)
   for(let z=34;z>=bottom;z-=2)m.edit(-131072+x,157+y,z*100,34)
 }
 function quarry(from,to){
  for(let i=from;i>=to;i-=2)for(let z=19;z>=9;z-=2)
   for(let j=-2;j<=4;j+=2)m.edit(3600+i,-3600+j,z*100,34)
 }
 const depth=(x,y)=>m.waterDepth(x,y).toFixed(2)+' m'
 const rise=v=>(v>0?'+':'')+(100*v).toFixed(1)+' cm'
 const pin=(x,y)=>m.caveWater(x+.5,y+.5,99)
 const channel=(from,to)=>{for(let u=from;u>=to;u-=2)m.edit(-3600+u,0,1450,29)}
 const point=(x,y,z,alt,yaw,tilt)=>({x,y,z,alt,yaw,tilt})
 const spring=(u,z)=>m.caveWater(-131072+u+.5,157.5,z)
 let full,extra=0
 return [
  {id:'pond',place:'Zoo grounds',name:'Four rivers',hint:'Open four downhill cuts from a 140 m³ pond.',action:'Open banks',
   view:point(400,112,null,32,0,.97),
   setup(){
    m.edit(400,138,500,31);m.pourWater(400,138,140);step(120)
    cuts(14,26);step(3);full=m.terrainLevel(400,138)
   },
   run(){cuts(6)},
   read:()=> 'Lake '+rise(m.terrainLevel(400,138)-full)+'  ·  East '+depth(421,138)},
  {id:'logs',place:'Zoo grounds',name:'Timber run',hint:'Send three logs down the hill toward the zoo.',action:'Roll logs',
   view:point(404,-32,null,6,0,.53),
   run(){
    for(let i=0;i<3;i++){
     const x=408+2*i,y=-20,z=m.elevation(x,y)+.9
     wood([4,0,300,22,[0x995431,0xb26e44,0x814225][i],x*1000,y*1000,Math.round(z*1000),90,0,0])
    }
   },read:()=> '3 logs  ·  3 m each  ·  West slope'},
  {id:'dam',place:'Ember Canyon',name:'Dam break',hint:'Breach an earth dam and watch the dry bed refill.',action:'Breach dam',
   view:point(-3593,-34,null,22,-.22,.62),
   setup(){for(let u=-24;u<=24;u+=8)for(let i=0;i<16;i++)m.edit(-3600+u,0,0,22);step(26)},
   run(){for(let u=-8;u<=8;u+=2)m.edit(-3600+u,0,1350,31)},
   read:()=> 'Above '+depth(-3600,16)+'  ·  Below '+depth(-3610,-15)},
  {id:'branch',place:'Ember Canyon',name:'Irrigation',hint:'Connect a dry farm channel to a flowing river.',action:'Cut inlet',
   view:point(-3576,-21,null,16,0,.69),
   setup(){channel(38,26);step(5)},run(){channel(24,18)},
   read:()=> 'River '+depth(-3600,0)+'  ·  Trench '+depth(-3564,0)},
  {id:'oasis',place:'Mirage Springs',name:'Lake & quarry',hint:'Drain a lake into a pit, then add 600 m³ at a time.',action:'Cut bank',again:'Pour 600 m³',
   view:point(3664,-3613,null,11,.38,.79),
   setup(){full=m.terrainLevel(3600,-3600);quarry(75,69)},
   run(){quarry(67,61)},repeat(){if(m.pourWater(3667,-3600,600))extra+=600},
   read:()=> 'Lake '+rise(m.terrainLevel(3600,-3600)-full)+'  ·  Pit '+depth(3672,-3600)+(extra?'  ·  +'+extra+' m³':'')},
  {id:'spring',place:'Underground',name:'Spring falls',hint:'Open a cave spring above a deep, empty pit.',action:'Open sluice',
   view:point(-131037,158.5,20,7,-1.69,.59),
   setup(){full=spring(0,34);box(26,39,-5,6,20);step(1)},
   run(){box(14,25,-2,1,28)},
   read:()=> 'Spring '+rise(spring(0,34)-full)+'  ·  Pit '+Math.max(0,spring(33,20)-20).toFixed(2)+' m'},
  {id:'cave',place:'Underground',name:'Still pool',hint:'Watch a finite cave pool empty under a skylight.',action:'Dig outlet',
   view:point(-131072,1958,97,5,1.57,.25),
   setup(){full=pin(-131080,1958)},
   run(){for(let i=24;i>=14;i-=2)for(let z=97;z<=101;z+=2)m.edit(-131080+i,1959,z*100,34)},
   read:()=> 'Lake '+rise(pin(-131080,1958)-full)+'  ·  Outlet '+Math.max(0,pin(-131056,1958)-97).toFixed(2)+' m'},
  {id:'flight',place:'Zoo grounds',name:'Touchdown',hint:'Follow the pilot from a hover into a crouched landing.',action:'Land',again:'Fly again',
   view:point(375,91,null,12,-2.14,.18),third:true,
   read:()=> 'Personal flight  ·  Third person'},
  {id:'table',place:'Zoo grounds',name:'Field kitchen',hint:'Lift a duck, set it on a table and prepare a meal or a trophy.',action:'Bring duck & stick',
   view:point(400,135.9,6,0,0,.94),ground:true,
   setup(){
    m.edit(400,138,600,31)
    const recipe=createJoinery().recipes.findIndex(r=>r[0]==='trestle')+1
    wood([4,recipe,300,24,0x70432a,400000,138000,6000,0,0,0])
   },
   run(){fieldItems.seed(400,137.05,m.elevation(400,137.05))},
   read:()=>fieldItems.label==='Set down'?'Look up at the tabletop':fieldItems.label==='Table actions'?'Pick up or prepare the item':'Aim at an item  ·  '+(pad.using?pad.legend('A'):'Enter')+' to use'}
 ]
}
if(typeof document!=='undefined')globalThis.fieldStation=(()=>{
 const session=globalThis.fieldSession
 const list=$('stationList'),hud=$('station'),note=$('stationNote')
 const href=id=>location.pathname+(id?'?sandbox='+id:'')
 let experiment,released=false,next=0
 function visit(id){
  if(session)location.replace(href(id))
  else worlds.visitSandbox(href(id))
 }
 const icons=[
  'M16 3v26M3 16h26M12 7l4-4 4 4M12 25l4 4 4-4M7 12l-4 4 4 4M25 12l4 4-4 4',
  'M4 25l24-10M7 14a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 14h.1M22 21l6 2-3 5',
  'M4 26h24M7 25l2-19h14l2 19M9 11h14M8 17h16M12 25l1-7 4 3 2-8 2 12',
  'M6 4v24M12 4v6q0 3 3 3h12M12 28v-6q0-3 3-3h12',
  'M4 13q7 3 12 0t12 0M4 19q7 3 12 0t12 0M4 25q7 3 12 0t12 0M16 3v5',
  'M3 6h10q5 0 5 6v10M3 11h7q3 0 3 5v6M3 26q5-5 12 0t13 0M23 13v5',
  'M3 24l5-13 9-6 9 8 3 11M7 24q5-4 10 0t10 0M13 18l3-7 3 7',
  'M16 3l11 19-11-5-11 5zM7 28h18M16 17v7',
  'M3 12h26v4H3zM6 16v11h3V16M23 16v11h3V16M10 11Q11 2 16 4T22 11'
 ]
 for(const [i,item] of fieldExperiments().entries()){
  const b=document.createElement('button')
  b.dataset.site=item.id
  b.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+icons[i]+'"/></svg><span><small>'+item.place+'</small><strong>'+item.name+'</strong>'+item.hint+'</span>'
  b.onclick=()=>visit(item.id)
  if(item.id===session)b.setAttribute('aria-current','true')
  list.append(b)
 }
 if(!session)return
 $('worldButton').hidden=$('padCrew').hidden=true
 $('fieldActions').hidden=false
 note.textContent='Temporary Earth · Reset or switch experiments to clear all sandbox edits. Your saved world stays separate.'
 const reset=()=>visit(experiment.id),exit=()=>visit('')
 $('stationClose').onclick=$('fieldHome').onclick=exit
 $('stationReset').onclick=$('fieldReset').onclick=reset
 $('stationChoose').onclick=()=>{menu(true);playMenu.page('fieldPage')}
 $('fieldRelease').onclick=()=>{menu(false);release()}
 $('stationRun').onclick=release
 function frame(){
  const {x,y,z,alt,yaw,tilt}=experiment.view
  setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0)
  Object.assign(s,{feet:z??alpine.hydro().elevation(x,y),v:0,jv:0,east:0,north:0,jump:alt,yaw,tilt,third:!!experiment.third,
   wings:!experiment.ground,gliding:false,falling:false,swim:false,landLatch:false})
 }
 function start(){
  const m=alpine.hydro()
  const sites=fieldExperiments(m,op=>forge.campEdit(0,0,op,234))
  experiment=sites.find(e=>e.id===session)||sites[0]
  trials.materials=true
  skyTime.set(Date.UTC(2026,8,26,18),0,false)
  skyRules.set(s,'calm',true)
  experiment.setup?.()
  frame()
  if(experiment.third)trail.select(0)
  else if(experiment.ground)trail.select(1)
  else trail.select(9)
  $('stationTitle').textContent=experiment.name
  update(0)
 }
 function release(){
  if(!experiment||paused||panel||s.trip||s.body||!s.walk||s.riding||s.climb||s.exitHop||fieldcraft.placing)return
  if(experiment.third){
   if(released){frame();released=false}
   else{s.third=true;s.gliding=true;s.landLatch=true;released=true}
  }else if(!released){
   experiment.run();released=true
  }else if(experiment.repeat)experiment.repeat()
  else return
  next=0;update(0)
 }
 window.addEventListener('keydown',e=>{
  if(!e.shiftKey||e.code!=='Enter'||paused||panel||!started)return
  e.preventDefault();e.stopImmediatePropagation()
  if(!e.repeat)release()
 },true)
 function update(t){
  if(!experiment||t<next)return
  next=t+160
  const text=released?experiment.again||(experiment.ground?'Ready':'Released'):experiment.action
  const done=released&&!experiment.again
  const hint=pad.using?pad.legend('LB + →'):'Shift + Enter'
  hud.hidden=paused||!!panel||!!s.trip||!!s.body||!s.walk||!$('padWheel').hidden
  $('stationRun').disabled=$('fieldRelease').disabled=done
  $('stationRun').textContent=text+(done||mobileDisplay&&!pad.using?'':'  ·  '+hint)
  $('fieldRelease').textContent=text
  $('stationMeter').textContent=experiment.third?'Height '+s.jump.toFixed(1)+' m  ·  '+(s.wings?s.gliding?'Landing':'Hover':'Grounded'):experiment.read()
 }
 return {start,release,update}
})()
