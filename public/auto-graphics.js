// Keep weaker computers smooth without asking the player to tune anything.
// Resolution reacts first (alpine.js). When its lowest step still misses,
// draw distances step down here, a little at a time, and stay with this
// computer. The player's own sliders remain the most that is ever drawn.
function autoGraphics(store){
 const KEY='perigee.autoGraphics',WINDOW=90,SETTLE=3000,PATIENCE=40,PATIENCE_MAX=640
 // Shares of the player's render, detail and tree distances, and of the
 // height up to which buildings and trees keep their models.
 const steps=[
  {range:1,detailRange:1,treeRange:1,fullDetail:1},
  {range:.8,detailRange:.9,treeRange:.6,fullDetail:.6},
  {range:.6,detailRange:.8,treeRange:.4,fullDetail:.35}
 ]
 let on=true,tier=0,last=0,hold=0,n=0,sum=0,late=0,strikes=0,clean=0,trial=0,patience=PATIENCE
 // Mean frame time before the first reduction. If the smallest view is no
 // quicker, the display or browser sets the pace and the detail comes back.
 let before=0,stuck=false
 try{
  const saved=JSON.parse(store.getItem(KEY)||'{}')
  on=saved.on!==false
  if([1,2].includes(saved.tier))tier=saved.tier
 }catch{}
 const save=()=>{try{store.setItem(KEY,JSON.stringify({on,tier}))}catch{}}
 const clear=()=>{n=sum=late=0}
 function move(to,now){
  tier=to;strikes=clean=0;clear()
  // A new distance rebuilds the view once. Do not judge that frame.
  hold=now+SETTLE;save()
 }
 function frame(now,playing,resolution,lowest){
  const dt=now-last
  if(!on||stuck||!playing||!last||dt>1500||dt<=0){last=playing?now:0;clear();return}
  last=now
  if(now<hold)return
  sum+=dt;late+=dt>21
  if(++n<WINDOW)return
  const mean=sum/n,slow=late>=.4*n
  clear()
  if(slow){
   clean=0
   if(trial){
    // More detail was too much. Wait much longer before the next try.
    trial=0;patience=Math.min(PATIENCE_MAX,patience*4)
    return move(tier+1,now)
   }
   // Let the resolution settle first.
   if(!lowest||++strikes<2)return
   if(!tier)before=mean
   if(tier<steps.length-1)return move(tier+1,now)
   if(before&&mean>.92*before){stuck=true;move(0,now)}
   return
  }
  strikes=0
  if(trial&&++trial>30){trial=0;patience=PATIENCE}
  clean=resolution===1&&mean<18.5?clean+1:0
  if(tier&&clean>=patience){trial=1;move(tier-1,now)}
 }
 return {
  frame,
  get on(){return on},
  get tier(){return on?tier:0},
  // The player's setting, reduced for this computer.
  scale(name,value){return value*steps[on?tier:0][name]},
  toggle(){on=!on;tier=0;stuck=false;trial=before=0;patience=PATIENCE;move(0,last);return on}
 }
}
