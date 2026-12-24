'use strict'
// Keep the ground's close-up colours as the camera climbs. Overhead blocks
// of the same materials, with rooftops and real tree crowns, live in five
// wrapped layers of 1, 2, 4, 8 and 16 m texels. Each sits at a fixed world
// address, so rising, turning and coming back reuse what is already there.
// Every layer is drawn at every height, whichever ones are being painted, so
// far detail stays in sight until the camera has left it behind.
// The coarse mesh still supplies height, water and anything not drawn yet.
const groundDetail=(()=>{
 const side=32,sizes=[1,2,4,8,16],top=sizes.length-1,low=12,start=90,full=190
 const shader=`
   uniform highp sampler2DArray detailPages;
   uniform vec4 detailPage[${sizes.length}]; // wrapped origin, inverse width, layer
   uniform vec4 detailBounds[${sizes.length}]; // window centre from the eye, half width, texel
   uniform vec2 detailMix; // strength below the eye, strength far away
   // Low down, the ground nearby shows its own materials and only the land
   // beyond them keeps its pages.
   float detailShare(float dist){return mix(detailMix.x,detailMix.y,smoothstep(700.,1700.,dist));}
   vec4 detailGround(vec2 ray,float width){
    vec4 sum=vec4(0.);
    for(int i=0;i<${sizes.length};i++){
     if(sum.a>.995)break;
     vec4 page=detailPage[i],bounds=detailBounds[i];
     // Skip a layer with nothing in it, one that ends before this place, and
     // texels too small to see. The next one already holds their average.
     vec2 edge=abs(ray-bounds.xy);
     float off=max(edge.x,edge.y),fine=i<${top}?width/bounds.w:0.;
     if(off>=bounds.z||fine>=4.4)continue;
     float w=(1.-smoothstep(bounds.z*.9,bounds.z,off))*(1.-smoothstep(2.2,4.4,fine));
     sum+=(1.-sum.a)*w*textureLod(detailPages,vec3(page.xy+ray*page.z,page.w),0.);
    }
    return sum;
   }`
 let source,layers=null,pending=0,epoch=null,revision=-1,sun=null,utc=0,turn=0,fine=0,refreshAt=0,built=0,lastTime=0,last=[]
 const make=n=>({keys:new Int32Array(n*n*2).fill(0x7fffffff),state:new Uint8Array(n*n),water:new Int32Array(n*n),shape:new Int32Array(n*n),turn:new Int32Array(n*n),since:new Float64Array(n*n)})
 const wrap=(v,n)=>((v%n)+n)%n
 // 0 empty, 1 current, 2 out of date and not yet compared with the world,
 // 3 shows something that is gone, 4 was 3 and is now clear, 5 only drifting.
 // A wrong picture goes first. It may stay this long, so that a small stroke
 // never flashes the mesh beneath it. After that the mesh, which is always
 // right, shows through until the new picture is ready.
 const patience=120,rank=[0,0,1e7,-1e7,-1e7,1e7]
 function wrong(page,k,now){
  if(page.state[k]===3||page.state[k]===4)return
  page.state[k]=3;page.since[k]=now
 }
 function stale(){
  if(!layers)return
  for(let l=0;l<sizes.length;l++){
   const {state}=layers.pages[l]
   for(let k=0;k<state.length;k++)if(state[k]===1||state[k]===5)state[k]=2
  }
 }
 function touched(before,x,y,r){
  if(before!==revision)return
  revision=source?.worldRevision()??-1
  if(!layers)return
  const now=performance.now(),near=(v,a,w)=>Math.max(a-v,0,v-a-w)
  for(let l=0;l<sizes.length;l++){
   const page=layers.pages[l],{keys,state}=page,w=side*sizes[l]
   for(let k=0;k<state.length;k++)if(state[k]&&Math.hypot(near(x,keys[2*k]*w,w),near(y,keys[2*k+1]*w,w))<r+4)wrong(page,k,now)
  }
 }
 function reset(){if(layers)for(const p of layers.pages)p.state.fill(0),p.keys.fill(0x7fffffff)}
 // The layers to paint: one near a screen pixel, a middle one, and always the
 // widest. `was` is the last fine layer, kept while it is nearly right, so that
 // a hill underneath or a change of resolution doesn't swap it back and forth.
 function choose(metres,economy,was=-1){
  const level=Math.log2(Math.max(1,metres*(economy?2:1)))
  const fine=was>=0&&Math.abs(level-was)<.65?was:Math.max(0,Math.min(3,Math.round(level)))
  return fine>1?[fine,top]:[fine,fine+2,top]
 }
 function attach(gl,m,loc,unit,mobile){
  if(!m.detailRows)return null
  source=m
  const n=mobile?16:32,texture=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D_ARRAY,texture)
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,n*side,n*side,sizes.length)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.REPEAT)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.REPEAT)
  gl.uniform1i(loc('detailPages'),unit)
  layers={n,pages:sizes.map(()=>make(n)),job:null}
  const pageLoc=loc('detailPage[0]'),boundsLoc=loc('detailBounds[0]'),mixLoc=loc('detailMix')
  const blank=new Uint8Array(side*side*4),pages=new Float32Array(4*sizes.length),bounds=new Float32Array(4*sizes.length)
  gl.uniform2f(mixLoc,0,0)
  let shown=false
  const put=(l,k,data)=>gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,k%n*side,Math.floor(k/n)*side,l,side,side,1,gl.RGBA,gl.UNSIGNED_BYTE,data)
  // Returns true when any texel changed, so retained frames repaint.
  return (p,x,y,east,wide,pixels,level)=>{
   const on=p.h>low&&(p.body||0)===(globalThis.groundId||0)&&(p.godSurvey||p.mapPose||!p.mirror&&!p.tune)&&!p.diveView
   if(!on){
    if(shown){gl.uniform2f(mixLoc,0,0);shown=false;return true}
    return false
   }
   const now=performance.now(),metres=p.fov*p.h/pixels
   const near=p.h>start,chosen=choose(metres,mobile||level===2,fine)
   fine=chosen[0]
   // Down here only the land beyond the close materials needs pages.
   if(!near&&chosen.length>2)chosen.shift()
   const light=p.sun||[0,0,1],change=m.detailEpoch(),rev=m.worldRevision(),day=globalThis.skyTime?.utc||0
   if(revision!==rev){revision=rev;stale()}
   // Seasons, daylight and growth drift. Repaint in place, never blank.
   if(epoch===null||!sun){epoch=change;sun=light.slice();utc=day}
   else if(now>refreshAt){
    const later=light.some((v,i)=>Math.abs(v-sun[i])>(i===2?.08:.13))||Math.abs(day-utc)>1.728e8
    if(later){turn++;sun=light.slice();utc=day}
    if(later||change!==epoch){epoch=change;refreshAt=now+2500;stale()}
   }
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D_ARRAY,texture)
   let dirty=!shown
   shown=true
   const [bu,bv,bw]=p.basis,half=p.fov*.5,aspect=wide/pixels
   const queue=[],middle=chosen.length>2?n/2*side*sizes[chosen[1]]*.85:0
   let expired=0,any
   sizes.forEach((step,l)=>{
    const order=chosen.indexOf(l),kept=order<0,widest=l===top
    const w=side*step,page=layers.pages[l],{keys,state,water,shape}=page
    const ci=Math.round(x/w),cj=Math.round(y/w)
    pages.set([wrap(x,n*w)/(n*w),wrap(y,n*w)/(n*w),1/(n*w),l],l*4)
    any=false
    bounds.set([ci*w-x,cj*w-y,(n/2)*w-step,step],l*4)
    for(let bj=cj-n/2;bj<cj+n/2;bj++)for(let bi=ci-n/2;bi<ci+n/2;bi++){
     const k=wrap(bi,n)+wrap(bj,n)*n
     if(keys[2*k]!==bi||keys[2*k+1]!==bj){
      if(state[k]){put(l,k,blank);dirty=true}
      keys[2*k]=bi;keys[2*k+1]=bj;state[k]=0
     }
     any||=state[k]>0
     if(kept){
      // Nothing repaints a layer that is only kept. Clear what has gone wrong
      // or was painted in another light, a few blocks at a time.
      if(!state[k])continue
      if(state[k]>2&&state[k]<5?now-page.since[k]>patience:page.turn[k]!==turn&&expired<48){
       put(l,k,blank);state[k]=0;dirty=true;expired++
       continue
      }
     }
     const rest=(k+built+Math.floor(now/16))%64
     if(state[k]===1&&rest)continue
     const a=((bi+.5)*w-x)*east,b=(bj+.5)*w-y,r=w*.75
     const deep=a*bw[0]+b*bw[1]-p.h*bw[2]
     const seen=deep>-r&&Math.abs(a*bu[0]+b*bu[1]-p.h*bu[2])<Math.max(0,deep)*half*aspect+r*2&&
      Math.abs(a*bv[0]+b*bv[1]-p.h*bv[2])<Math.max(0,deep)*half+r*2
     if(!seen)continue
     if(state[k]===1){
      // Moving water crosses blocks that no edit has touched.
      const flow=m.detailWater(bi,bj,step)
      if(flow===water[k])continue
      state[k]=2
     }
     // A waiting picture can go wrong too, as water comes or goes.
     if(state[k]===5&&!rest)state[k]=2
     if(state[k]===2&&performance.now()-now<2){
      if(m.detailShape(bi,bj,step)===shape[k])state[k]=5
      else wrong(page,k,now)
     }
     if(kept)continue
     const reach=Math.hypot(a,b)
     if(!near&&reach+r<700)continue
     // Unresolved far texels belong to the wider layer.
     if(!widest&&metres*Math.max(1,deep/p.h)>step*4.4)continue
     // The middle layer first, then the land beyond it, then the sharpest one.
     // What the middle layer hides comes last, ready for a climb.
     const group=chosen.length<3?(widest?0:1):order===1?0:!widest?2:reach>middle?1:3
     queue.push([rank[state[k]]+group*1e6+reach,l,bi,bj,k])
    }
    if(!any)bounds[l*4+2]=0
   })
   pending=queue.length
   if(pending){
    queue.sort((a,b)=>a[0]-b[0])
    // A paused map has time to spare. Flight gets a thinner slice.
    const slow=!near||now-lastTime>24||mobile||level===2
    const still=last[0]===x&&last[1]===y&&last[2]===p.h
    const budget=(p.godSurvey||still?5:3)*(slow?.5:1)*(queue[0][0]>=1e7?.6:1)
    const cells=m.detailCells()
    for(const [,l,bi,bj,k] of queue){
     const job=layers.job,same=job&&job.l===l&&job.bi===bi&&job.bj===bj&&job.rev===rev
     const task=same?job:{l,bi,bj,rev,row:0,water:m.detailWater(bi,bj,sizes[l]),shape:m.detailShape(bi,bj,sizes[l])}
     while(task.row<side){
      // A cold row of 64 surveys alone can take a millisecond.
      m.detailRows(bi,bj,sizes[l],task.row,task.row+1)
      task.row++
      if(performance.now()-now>budget)break
     }
     if(task.row<side){layers.job=task;break}
     layers.job=null
     put(l,k,new Uint8Array(m.memory.buffer,cells,side*side*4))
     const page=layers.pages[l]
     page.state[k]=1;page.turn[k]=turn;page.water[k]=task.water;page.shape[k]=task.shape
     bounds[l*4+2]=(n/2*side-1)*sizes[l]
     dirty=true;built++;pending--
     if(performance.now()-now>budget)break
    }
    for(const [,l,,,k] of queue){
     const page=layers.pages[l]
     if(page.state[k]===3&&now-page.since[k]>patience){put(l,k,blank);page.state[k]=4;dirty=true}
    }
   }
   lastTime=now;last=[x,y,p.h]
   gl.uniform4fv(pageLoc,pages);gl.uniform4fv(boundsLoc,bounds)
   const ease=(from,to)=>{const t=Math.max(0,Math.min(1,(p.h-from)/(to-from)));return t*t*(3-2*t)}
   gl.uniform2f(mixLoc,ease(start,full),ease(low,45))
   return dirty
  }
 }
 return {shader,attach,touched,reset,choose,get pending(){return pending},get built(){return built}}
})()
