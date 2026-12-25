// The arrow that shows the way, for anything that has a place to lead to: a
// game, the recipe the player pinned, a marker. While the place is in view the
// arrow stands over it. Otherwise it sits beside the middle of the picture and
// says which way to turn.
//
//  wayArrow.draw(p, rows, covered)
//
// A row is one place:
//  at()    where it is now, [x, y, z] in local metres, or nothing when gone
//  up      how far above that the arrow points
//  say     a few words beside the distance
//  color   any colour. Gold when left out
//  close   it is not shown nearer than this, in metres (5)
//  edge    only a small arrow without words, for what is out of view
//  named   something else already writes its name and distance over it
// Keep the same row from one frame to the next: it remembers its heading.
// `covered` is a box on the page, in page pixels, that nothing is drawn under.
const wayArrow=globalThis.wayArrow=(()=>{
 const gold='#ffe39a',away=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(d<9950?1:0)+' km'
 // Where things are in this picture, for a camera `p`.
 function sight(p){
  const [x,y]=alpine.local(s),eye=alpine.height(p)+p.h,[rx,ry]=p.basis[0]
  return {x,y,
   spot(q,up=0){const at=pointInView(p,q[0]-x,q[1]-y,q[2]+up-eye);return at&&at[0]>=0&&at[0]<=W&&at[1]>=0&&at[1]<=H?at:null},
   // Which way something is from where the player looks, 0 ahead.
   turnTo(q){const e=q[0]-x,n=q[1]-y;return Math.atan2(e*rx+n*ry,n*rx-e*ry)}}
 }
 function pill(text,x,y,color=gold){
  const w=ctx.measureText(text).width/2+7*dpr
  ctx.fillStyle='rgba(8,22,34,.62)';ctx.beginPath();ctx.roundRect(x-w,y-10*dpr,2*w,20*dpr,9*dpr);ctx.fill()
  ctx.fillStyle=color;ctx.fillText(text,x,y+4*dpr)
 }
 // A pointer whose tip looks along `turn`: 0 is up, a quarter turn is right.
 function pointer(x,y,turn,size,color=gold){
  ctx.save();ctx.translate(x,y);ctx.rotate(turn)
  ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(size*.78,size*.72);ctx.lineTo(0,size*.3);ctx.lineTo(-size*.78,size*.72);ctx.closePath()
  ctx.lineJoin='round';ctx.lineWidth=size*.34;ctx.strokeStyle='rgba(8,22,34,.8)';ctx.stroke();ctx.fillStyle=color;ctx.fill();ctx.restore()
 }
 const under=(box,u,v,room)=>box&&u>(box.left-60)*dpr&&u<(box.right+60)*dpr?Math.max(v,box.bottom*dpr+room):v
 // Two that lead the same way in one picture don't write over each other.
 let picture=null,taken=[]
 function clear(u,v,w,step){
  for(let i=0;i<6&&taken.some(t=>Math.abs(t[1]-v)<21*dpr&&Math.abs(t[0]-u)<t[2]+w);i++)v+=step
  taken.push([u,v,w]);return v
 }
 function draw(p,rows,covered=null){
  if(!rows.length)return
  if(p!==picture){picture=p;taken=[]}
  const {x,y,spot,turnTo}=sight(p),now=performance.now(),ring=.27*Math.min(W,H)
  ctx.save();ctx.textAlign='center';ctx.font='600 '+12*dpr+'px system-ui'
  for(const t of rows){
   const q=t.at(),d=q&&Math.hypot(q[0]-x,q[1]-y)
   if(!q||d<(t.close??5))continue
   const color=t.color||gold,text=(t.say?t.say+' · ':'')+away(d),at=spot(q,t.up),half=ctx.measureText(text).width/2+7*dpr
   if(at){
    if(t.edge)continue
    const hop=Math.abs(Math.sin(now/330))*5*dpr,top=under(covered,at[0],Math.max(at[1]-(t.named?24*dpr:0),64*dpr),54*dpr)
    // Something with a name over it already only needs what to do there.
    const words=!t.named?text:t.say&&t.say!==t.named?t.say:''
    if(words)pill(words,at[0],clear(at[0],top-36*dpr,half,-22*dpr)-hop,color)
    pointer(at[0],top-13*dpr-hop,Math.PI,9*dpr,color);continue
   }
   // It swings to a new heading instead of jumping.
   const want=turnTo(q);t.turn??=want;t.turn+=Math.atan2(Math.sin(want-t.turn),Math.cos(want-t.turn))*.25
   const e=Math.sin(t.turn),n=-Math.cos(t.turn),size=(t.edge?10:15)*dpr*(1+.08*Math.sin(now/(d<40?90:200)))
   // Nothing to aim at through a sight: only the big arrow stays.
   if(t.edge&&s.scoped)continue
   const u=W/2+e*ring*1.25;let v=under(covered,u,H/2+n*ring,46*dpr)
   if(n<0&&Math.hypot(u-W/2,v-H/2)<44*dpr)v=H/2+ring*.8
   if(!t.edge)v=clear(u,v,half,24*dpr)
   pointer(u,v,t.turn,size,color)
   if(!t.edge)pill(text,u+e*(17*dpr+half),v+n*30*dpr,color)
  }
  ctx.restore()
 }
 return {draw,sight,pill,pointer,under,away}
})()
