// Local encounters. Nothing in the battle state aliases a pet, herd, ship,
// live player or quest record. Even a knockout only lasts for this visit.
const siege=(()=>{
 const halls=[
  {name:'Dawnwatch',land:'Pinecrest',seal:'Sun',difficulty:'I',enemy:[[-2,2,2],[4,4,2],[-3,3,0]]},
  {name:'Thornspire',land:'Amberwood',seal:'Thorn',difficulty:'II',enemy:[[9,0,2],[-2,2,1],[-4,3,2],[-3,5,0],[4,6,1]]},
  {name:'Ashenhold',land:'Sungrass',seal:'Wing',difficulty:'III',enemy:[[-3,0,1],[-2,1,2],[-4,2,1],[-5,3,0],[-4,4,1],[-2,5,2],[-3,6,1]]}
 ]
 const guards={
  '-2':['Iron guard',32,7],'-3':['Veil witch',21,8],'-4':['Horned brute',44,10],'-5':['Cinder drake',82,15],
  4:['Dire wolf',22,6],9:['Briar tusk',32,7]
 }
 const slots=[3,2,4,1,5,0,6]
 function create(id,pets=[],armor=0,seals=[]){
  const units=[]
  function add(team,name,type,x,y,max,power,group=[]){
   units.push({id:units.length,name,team,type,x,y,hp:max,max,power,group})
  }
  add(0,'You',-1,3,3,95+6*((armor&1)+((armor>>1)&1)+((armor>>2)&1)),27+seals.length*2)
  // The captain and twenty independent positions. For a larger party,
  // attach every extra fighter to the smallest matching detachment.
  const camps=Array.from({length:Math.min(20,pets.length)},()=>[])
  for(let i=0;i<pets.length;i++){
   const p=pets[i]
   let g=camps[i]
   if(!g){
    const same=camps.filter(c=>c[0].type===p.type)
    g=(same.length?same:camps).reduce((a,b)=>a.length<=b.length?a:b)
   }
   g.push(p)
  }
  for(let i=0;i<camps.length;i++){
   const team=camps[i],p=team[0],a=i+1
   const size=Math.min(2,Math.max(.2,p.scale||1))
   add(0,p.name,p.type,slots[a%7],3+Math.floor(a/7),Math.round(20+16*size+10*Math.log2(team.length)),Math.round(8+5*size+4*Math.log2(team.length)),team)
  }
  for(const [type,x,y] of halls[id].enemy)add(1,guards[type][0],type,x,y,guards[type][1],guards[type][2])
  return {id,units,round:1,selected:0,phase:'plan',events:[],last:[],winner:null}
 }
 const living=(g,team)=>g.units.filter(u=>u.hp>0&&u.team===team)
 function target(g,u){
  let best,score=Infinity
  for(const p of g.units)if(p.hp>0&&p.team!==u.team){
   const cost=Math.abs(p.x-u.x)*10+Math.abs(p.y-u.y)
   if(cost<score){best=p;score=cost}
  }
  return best
 }
 function move(g,x,y){
  if(g.phase!=='plan'||!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>6||y<3||y>5)return false
  const a=g.units[g.selected],b=living(g,0).find(u=>u.x===x&&u.y===y)
  if(!a||a.team||!a.hp)return false
  if(b){b.x=a.x;b.y=a.y}
  a.x=x;a.y=y;return true
 }
 function cycle(g,d=1){
  if(g.phase!=='plan')return
  const party=living(g,0),n=party.length
  if(n)g.selected=party[(party.findIndex(u=>u.id===g.selected)+d+n)%n].id
 }
 const power=(a,b)=>Math.max(1,Math.round(a.power*(a.x===b.x?1.24:1)*(a.y===(a.team?2:3)?1.11:1)))
 function start(g){
  if(g.phase!=='plan')return
  // Snapshot both lines before resolving any damage. A defender killed
  // during the clash still gets its planned attack this round.
  g.phase='fight';g.events=[];g.last=[]
  for(const team of [0,1]){
   const line=living(g,team)
   for(const [j,a] of line.entries()){
    const b=target(g,a),delay=(team?.37:0)+j*Math.min(.18,1.9/line.length)
    g.events.push({a,b,dmg:power(a,b),delay,hit:delay+.47})
   }
  }
  g.events.sort((a,b)=>a.hit-b.hit)
  g.duration=Math.max(...g.events.map(e=>e.delay))+1.17
 }
 function progress(g,t,onHit){
  if(g.phase!=='fight')return
  for(const e of g.events)if(t>=e.hit&&!e.done){
   e.done=true;e.b.hp=Math.max(0,e.b.hp-e.dmg);e.b.flash=e.hit
   g.last.push(e.a.name+' → '+e.b.name+'  −'+e.dmg)
   onHit?.(e)
  }
  if(t<g.duration)return
  const a=living(g,0),b=living(g,1)
  g.events=[]
  for(const u of g.units)delete u.flash
  if(!a.length||!b.length){g.phase='end';g.winner=!a.length&&!b.length?'draw':b.length?'lost':'won';return}
  // Advance empty files, then close on an occupied enemy lane.
  for(const u of b){
   const aim=target(g,u)
   const options=[[u.x,u.y+1],[u.x+Math.sign(aim.x-u.x),u.y]]
   if(u.type===-3||u.type===-5)options.reverse()
   for(const [x,y] of options){
    if(y>2||b.some(q=>q.x===x&&q.y===y))continue
    u.from=[u.x,u.y];u.x=x;u.y=y;break
   }
  }
  if(!g.units[g.selected].hp)g.selected=a[0].id
  g.phase='plan';g.round++
 }
 return {halls,create,living,target,move,cycle,start,progress,power}
})()
