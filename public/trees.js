// Every standing tree, drawn by the graphics card.
//
// Models are grown once from a rule for each species: a trunk, limbs, twigs
// and sprays of leaves, at three levels of detail. Each model is then
// photographed from all sides for the distance. The engine (source/stand.h)
// says where trees stand and how the date finds them. That answer never depends
// on the camera, so whole squares of forest stay on the card until the world
// itself changes. Without WebGL the engine draws its own plain trees instead.
globalThis.treeline=(()=>{
 const TAU=2*Math.PI,GOLD=2.39996
 const mix=(a,b,t)=>a+(b-a)*t,sat=n=>Math.min(1,Math.max(0,n)),ease=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
 const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const unit=v=>{const n=Math.hypot(...v)||1;return [v[0]/n,v[1]/n,v[2]/n]}
 const dice=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}

 // Species. Shape numbers are fractions of the height. `trunk` repeats
 // stand::trunk in source/stand.h: lean, top, foot radius, tip radius.
 const Bark={plates:0,furrows:1,papery:2,rings:3,ribs:4,strands:5,smooth:6}
 const Leaf={fir:0,spruce:1,cedar:2,oak:3,maple:4,beech:5,aspen:6,willow:7,acacia:8,frond:9,fan:10,birch:11}
 const cone=[0,1,.0223,.0012],round=[.024,.68,.030,.012],palm=[.16,.93,.024,.014]
 const kinds=[
  {name:'Pine',form:'conifer',trunk:cone,bark:Bark.plates,leaf:Leaf.fir,wide:.215,from:.17,power:.92,droop:.12,whorls:28,ring:7,card:.098},
  {name:'Cactus',form:'cactus',trunk:[0,.52,.031,.021],bark:Bark.ribs},
  {name:'Date palm',form:'palm',trunk:palm,bark:Bark.rings,leaf:Leaf.frond,fronds:30,long:.40,arch:.55,card:.13},
  {name:'Acacia',form:'broad',trunk:round,bark:Bark.furrows,leaf:Leaf.acacia,wide:.52,deep:.13,mid:.80,low:.42,limbs:9,rise:.55,card:.105,flat:1},
  {name:'Oak',form:'broad',trunk:round,bark:Bark.furrows,leaf:Leaf.oak,wide:.37,deep:.37,mid:.65,low:.28,limbs:14,rise:.30,card:.098,knotty:1.5},
  {name:'Savanna thorn',form:'broad',trunk:round,bark:Bark.furrows,leaf:Leaf.acacia,wide:.50,deep:.16,mid:.78,low:.40,limbs:9,rise:.5,card:.10,flat:1},
  {name:'Maple',form:'broad',trunk:round,bark:Bark.furrows,leaf:Leaf.maple,wide:.33,deep:.41,mid:.62,low:.25,limbs:15,rise:.46,card:.098},
  {name:'Fan palm',form:'palm',trunk:palm,bark:Bark.rings,leaf:Leaf.fan,fronds:34,long:.22,arch:.5,card:.15},
  {name:'Cedar',form:'conifer',trunk:cone,bark:Bark.strands,leaf:Leaf.cedar,wide:.25,from:.14,power:.72,droop:.16,whorls:26,ring:7,card:.115},
  {name:'Coconut palm',form:'palm',trunk:palm,bark:Bark.rings,leaf:Leaf.frond,fronds:20,long:.44,arch:.85,card:.15},
  {name:'Aspen',form:'broad',trunk:[.024,.76,.030,.012],bark:Bark.papery,leaf:Leaf.aspen,wide:.20,deep:.42,mid:.64,low:.24,limbs:16,rise:.62,card:.078},
  {name:'Birch',form:'broad',trunk:round,bark:Bark.papery,leaf:Leaf.birch,wide:.27,deep:.42,mid:.63,low:.24,limbs:15,rise:.66,card:.086,weep:.5},
  {name:'Broad oak',form:'broad',trunk:round,bark:Bark.furrows,leaf:Leaf.oak,wide:.47,deep:.33,mid:.68,low:.28,limbs:15,rise:.26,card:.110,knotty:1.4},
  {name:'Willow',form:'broad',trunk:round,bark:Bark.furrows,leaf:Leaf.willow,wide:.38,deep:.30,mid:.72,low:.36,limbs:12,rise:.55,card:.085,strands:1},
  {name:'Beech',form:'broad',trunk:round,bark:Bark.smooth,leaf:Leaf.beech,wide:.33,deep:.42,mid:.61,low:.20,limbs:15,rise:.40,card:.094},
  {name:'Spruce',form:'conifer',trunk:cone,bark:Bark.plates,leaf:Leaf.spruce,wide:.20,from:.11,power:.95,droop:.26,whorls:34,ring:7,card:.088},
 ]

 // Grow one tree of height 1. Limbs are chains of points with a radius, leaves
 // are cards that carry a whole spray.
 function grow(kind,variant){
  const q=kinds[kind],young=variant===3,r=dice(kind*977+variant*131+7),limbs=[],leaves=[]
  const [lean,top,r0,r1]=q.trunk,within=(a,b)=>a+(b-a)*r()
  const axis=z=>[lean*(z+.08)/(top+.08),0,z],girth=z=>mix(r0,r1,sat((z+.08)/(top+.08)))
  let centre=[lean,0,q.mid||.55],size=[q.wide||.3,q.wide||.3,q.deep||.4]
  const limb=(points,radii,flex,rank,level)=>limbs.push({points,radii,flex,rank,level})
  // A card hangs from `at` along `dir`. `up` is the side that faces the light.
  const spray=(at,dir,up,long,wide,flex,rank,more={})=>leaves.push({at,dir:unit(dir),up:unit(up),long,wide,flex,rank,turn:r(),...more})
  if(q.form==='conifer'){
   const whorls=young?Math.round(q.whorls*.6):q.whorls,from=young?.04:q.from+.03*variant,wide=q.wide*(young?1.15:1)
   centre=[0,0,.42];size=[wide,wide,.6]
   let turn=r()*TAU
   for(let i=0;i<whorls;i++){
    const t=(i+.35*r())/whorls,z=mix(from,.965,Math.pow(t,.88)),reach=wide*Math.pow(1-(z-from)/(1-from),q.power)+.012
    const count=Math.max(3,Math.round(q.ring*(1-.45*t)-.4+r()))
    turn+=GOLD*.6
    for(let k=0;k<count;k++){
     const a=turn+k*TAU/count+.5*(r()-.5),long=reach*within(.74,1.12),z0=z+.012*(r()-.5),out=[Math.cos(a),Math.sin(a),0]
     // Low boughs sag under their own weight and lift at the tip.
     const sag=q.droop*(1.15-t)*1.3-.32*t,rank=r(),pts=[],rad=[],n=4
     for(let j=0;j<=n;j++){const u=j/n;pts.push([out[0]*long*u,out[1]*long*u,z0-long*(sag*u*(1.35-.62*u))]);rad.push(mix(.17*girth(z)+.0012,.0006,u))}
     limb(pts,rad,.9,rank,1)
     const at=u=>{const f=u*n,j=Math.min(n-1,Math.floor(f));return pts[j].map((v,c)=>mix(v,pts[j+1][c],f-j))}
     const side=[-out[1],out[0],0],pair=Math.max(2,Math.round(long/(q.card*.43)))
     for(let j=0;j<pair;j++){
      const u=mix(.16,.84,(j+.5)/pair),p=at(u),len=q.card*mix(1.15,.72,u)*mix(.42,1.12,sat(1.35*long/wide))
      for(const s of [-1,1]){
       const d=add(add(out,side,s*mix(1.35,.75,u)),[0,0,1],-sag*.45-.10+.16*(r()-.5))
       spray(p,d,add([0,0,1],side,s*.34+.9*(r()-.5)),len*within(.85,1.2),len*.80,.45+.5*u,rank)
      }
     }
     spray(at(.66),add(out,[0,0,1],-sag*.35),[.2*(r()-.5),.2*(r()-.5),1],Math.max(q.card*.35,long*.44),q.card*mix(.4,.8,sat(1.5*long/wide)),.95,rank)
     if(long>.05)for(const u of [.34,.62])spray(at(u),add(out,[0,0,1],-.75-.5*r()),add(out,[0,0,1],.6),q.card*.85*mix(.55,1,sat(long/wide)),q.card*.7,.5,rank)
    }
   }
   for(let k=0;k<5;k++){const a=k*TAU/5,out=[Math.cos(a),Math.sin(a),0];spray([0,0,.945+.008*k],add(out,[0,0,1],1.6),add(out,[0,0,1],-.4),q.card*.55,q.card*.30,.9,0)}
  }else if(q.form==='palm'){
   const crown=axis(top);centre=add(crown,[0,0,-.03]);size=[q.long,q.long,q.long*.8]
   const n=young?Math.round(q.fronds*.5):q.fronds
   for(let i=0;i<n;i++){
    const a=i*GOLD+.3*r(),t=i/n,climb=mix(1.25,-.55,t),out=[Math.cos(a),Math.sin(a),0],rank=r()
    const long=q.long*within(.86,1.1)*(young?1.2:1)
    let dir=unit([out[0]*Math.cos(climb),out[1]*Math.cos(climb),Math.sin(climb)]),p=add(crown,[0,0,.012*(1-t)])
    const side=[-out[1],out[0],0]
    if(q.leaf===Leaf.fan){
     const pts=[p],rad=[.0028];for(let j=1;j<=3;j++){p=add(p,dir,long*.24);dir=unit(add(dir,[0,0,-1],.12*q.arch));pts.push(p);rad.push(.002)}
     limb(pts,rad,.7,rank,1)
     spray(add(p,dir,-.02),add(dir,[0,0,-1],.15),cross(side,dir),q.card*1.35,q.card*1.5,.95,rank,{ao:mix(1,.62,t)})
    }else{
     // One long card, bent over in steps, with a keel along the middle.
     const steps=7,strip=[];for(let j=0;j<=steps;j++){strip.push({p,dir});p=add(p,dir,long/steps);dir=unit(add(dir,[0,0,-1],q.arch*.30*(.4+j/steps)))}
     leaves.push({strip,side,wide:q.card*1.25,flex:.9,rank,turn:r(),ao:mix(1,.6,t),keel:.32})
    }
   }
  }else if(q.form==='cactus'){
   centre=[0,0,.35];size=[.15,.15,.4]
   for(let j=0,n=young?0:2+variant%2;j<n;j++){
    const a=j*TAU/n+r(),out=[Math.cos(a),Math.sin(a),0],z=within(.20,.31),w=within(.075,.105),h=within(.12,.21),pts=[],rad=[]
    for(const [u,v] of [[0,0],[.45,.005],[.82,.022],[1,.06],[1,.5],[1,.95],[1,.985],[1,1]]){pts.push([out[0]*w*u,out[1]*w*u,z+v*h]);rad.push(v===1?.002:v>.96?.0115:.0165)}
    limb(pts,rad,.03,1,1)
   }
  }else{
   const strands=q.strands,knotty=q.knotty||1,weep=q.weep||0,wide=q.wide*(young?.85:1),count=young?Math.round(q.limbs*.6):q.limbs
   centre=[lean*.9,0,q.mid];size=[wide,wide,q.deep]
   // How far along a ray the crown ends.
   const edge=(p,d)=>{const a=[0,1,2].map(i=>(p[i]-centre[i])/size[i]),b=[0,1,2].map(i=>d[i]/size[i]),A=dot(b,b),B=dot(a,b),C=dot(a,a)-1;return Math.max(.02,(-B+Math.sqrt(Math.max(0,B*B-A*C)))/A)}
   const lumps=Array.from({length:9},()=>[unit([r()-.5,r()-.5,(r()-.35)*.9]),within(-.30,.26)])
   const uneven=d=>lumps.reduce((n,[v,k])=>n+k*Math.max(0,dot(v,d)-.55)*2,1)
   function chain(p,dir,long,steps,lift,bend){
    const pts=[p];let d=unit(dir)
    for(let j=0;j<steps;j++){
     d=unit([d[0]+(r()-.5)*bend,d[1]+(r()-.5)*bend,d[2]+(r()-.5)*bend+lift/steps])
     p=add(p,d,long/steps);pts.push(p)
    }
    return pts
   }
   const along=(pts,u)=>{const f=Math.min(.9999,u)*(pts.length-1),j=Math.floor(f);return [pts[j].map((v,c)=>mix(v,pts[j+1][c],f-j)),unit(add(pts[j+1],pts[j],-1))]}
   const taper=(n,a,b)=>Array.from({length:n},(_,j)=>mix(a,b,Math.pow(j/(n-1),.8)))
   const twig=(p,d,rank,flex,reach)=>{
    const out=unit([0,1,2].map(i=>(p[i]-centre[i])/size[i]))
    if(strands){
     // Willow: long switches that hang almost to the ground.
     for(let k=0;k<2;k++){
      const long=Math.min(p[2]-.10,within(.16,.40)),strip=[];let at=add(p,[(r()-.5)*.05,(r()-.5)*.05,0]),dir=unit(add(add(out,d,.4),[0,0,1],.1))
      for(let j=0;j<=4;j++){strip.push({p:at,dir});at=add(at,dir,long/4);dir=unit(add(dir,[0,0,-1],j?1.5:.9))}
      const a=r()*TAU;leaves.push({strip,side:[Math.cos(a),Math.sin(a),0],wide:q.card*1.5,flex:1,rank,turn:r(),keel:0,hang:1})
     }
     spray(p,add(d,out),add([0,0,1],out,.4),q.card*.9,q.card*.8,flex,rank);return
    }
    const n=young?2:3
    for(let k=0;k<n;k++){
     const dir=add(add(d,out,.7),[r()-.5,r()-.5,(r()-.5)*(q.flat?.5:1.1)-weep*.6],1.25)
     const up=q.flat?[.5*(r()-.5),.5*(r()-.5),1]:add([(r()-.5)*1.3,(r()-.5)*1.3,.75],out,.75)
     spray(add(p,d,-reach*.25*k),dir,up,q.card*within(.85,1.25),q.card*within(.8,1.1),flex,rank)
    }
   }
   const heavy=q.flat?.012:.0135
   for(let i=-2;i<count;i++){
    // Two leaders carry on where the trunk ends.
    const lead=i<0,t=lead?.98:(i+.5*r())/count,z=mix(q.low,top*.985,Math.pow(t,.9)),a=lead?i*Math.PI+r():i*GOLD+.6*(r()-.5),base=axis(lead?top-.004:z),rank=Math.max(0,i/count)
    const rise=mix(q.rise*.55,q.rise*2.1,t*t)+.25*(r()-.5)+(lead?q.flat?.6:1.3:0),out=unit([Math.cos(a),Math.sin(a),rise])
    const long=edge(base,out)*uneven(out)*within(.80,1.0),pts=chain(base,out,long,6,q.flat?.75*(1-t):.35,.34*knotty)
    const thick=lead?r1*.86:Math.min(girth(z)*.72,heavy*(.55+long*1.5))
    limb(pts,taper(7,thick,.0016),.35,rank,1)
    const forks=Math.max(3,Math.round((young?4:6)*mix(.6,1.25,sat(long/.35))))
    for(let j=0;j<forks;j++){
     const u=mix(.24,1,(j+.7*r())/forks),[p,d]=along(pts,u),spin=j*GOLD+r(),side=unit(cross(d,[.1,.05,1])),over=cross(side,d)
     const dir=add(add(add(d,side,Math.cos(spin)*1.15),over,Math.sin(spin)*(q.flat?.35:.9)),[0,0,1],.15)
     const free=edge(p,unit(dir)),len=Math.min(long*.62*mix(1.05,.55,u)+.03,Math.max(.045,free*.95)),sub=chain(p,dir,len,4,.22-weep*.5,.42*knotty)
     limb(sub,taper(5,Math.min(thick*.6*mix(1,.4,u),.0052),.0009),.62,rank,2)
     const shoots=Math.max(2,Math.round((young?3:4)*mix(.7,1.3,sat(len/.2))))
     for(let k=0;k<shoots;k++){
      const v=mix(.38,1,(k+.8*r())/shoots),[o,e]=along(sub,v),swing=k*GOLD+3*r(),s2=unit(cross(e,[.05,.1,1])),o2=cross(s2,e)
      const way=add(add(add(e,s2,Math.cos(swing)*1.1),o2,Math.sin(swing)*(q.flat?.3:.9)),[0,0,1],.12-weep*.35),reach=within(.035,.075)
      const tip=add(o,unit(way),reach)
      limb([o,tip],[.0011,.0004],.85,rank,3)
      twig(tip,unit(way),rank,.9,reach)
     }
     twig(sub[4],unit(add(sub[4],sub[3],-1)),rank,.85,.04)
    }
   }
  }
  // Shuffle, so that any first part of the list is an even sample.
  for(let i=leaves.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[leaves[i],leaves[j]]=[leaves[j],leaves[i]]}
  return {q,kind,young,limbs,leaves,centre,size,trunk:q.trunk}
 }

 // Interleaved vertices: position, normal with shade, texture place, sway,
 // phase, rank and material, then the way from the middle of the part and
 // whether the next level keeps it. As a tree shrinks on the screen the parts
 // that the next level lacks shrink away and the others grow to take their
 // place, so the exchange itself changes nothing.
 const STRIDE=36,TRUNK=64,LEAF=128,SPREAD=[1,1.38,2.15],SHARE=[1,.46,.165]
 function mesher(){
  let room=1<<16,data=new ArrayBuffer(room*STRIDE),f=new Float32Array(data),b=new Int8Array(data),u=new Uint8Array(data),h=new Int16Array(data)
  let n=0;let index=new Uint32Array(1<<18),m=0
  function vertex(p,normal,shade,s,t,flex,phase,rank,mat,middle=p,keep=1,up=[0,0,0],dip=0){
   if(n===room){room*=2;const next=new ArrayBuffer(room*STRIDE);new Uint8Array(next).set(u);data=next;f=new Float32Array(data);b=new Int8Array(data);u=new Uint8Array(data);h=new Int16Array(data)}
   const i=n*STRIDE
   f[i/4]=p[0];f[i/4+1]=p[1];f[i/4+2]=p[2]
   for(let k=0;k<3;k++)b[i+12+k]=Math.round(127*normal[k]);b[i+15]=Math.round(127*sat(shade))
   h[i/2+8]=Math.round(s*2048);h[i/2+9]=Math.round(t*2048)
   u[i+20]=255*sat(flex);u[i+21]=255*phase;u[i+22]=255*sat(rank);u[i+23]=mat
   for(let k=0;k<3;k++)h[i/2+12+k]=Math.round(65534*Math.max(-.5,Math.min(.5,p[k]-middle[k])))
   h[i/2+15]=keep
   for(let k=0;k<3;k++)b[i+32+k]=Math.round(127*up[k])
   b[i+35]=Math.round(127*Math.max(-1,Math.min(1,dip*20)))
   return n++
  }
  function tri(a,c,d){if(m+3>index.length){const next=new Uint32Array(index.length*2);next.set(index);index=next}index[m++]=a;index[m++]=c;index[m++]=d}
  return {vertex,tri,get vertices(){return n},get indices(){return m},bytes:()=>new Uint8Array(data,0,n*STRIDE),order:()=>index.subarray(0,m)}
 }
 function shape(out,tree,level){
  const {q,limbs,leaves,centre,size}=tree,[lean,top,r0,r1]=tree.trunk,start=out.indices
  const inside=p=>Math.hypot((p[0]-centre[0])/size[0],(p[1]-centre[1])/size[1],(p[2]-centre[2])/size[2])
  function tube(points,radii,sides,flexA,flexB,rank,mat,shades,wrap,scale,keep=1){
   let ref=Math.abs(unit(add(points[1],points[0],-1))[2])>.9?[1,0,0]:[0,0,1],before=0,run=0
   for(let j=0;j<points.length;j++){
    const d=unit(add(points[Math.min(points.length-1,j+1)],points[Math.max(0,j-1)],-1)),s=unit(cross(ref,d)),t=cross(d,s)
    if(j)run+=Math.hypot(...add(points[j],points[j-1],-1))
    const first=out.vertices
    for(let i=0;i<=sides;i++){
     const a=i*TAU/sides,n=add(s.map(v=>v*Math.cos(a)),t,Math.sin(a)),e=radii[j]*(typeof mat==='object'?mat.flare(a,j):1)
     out.vertex(add(points[j],n,e),n,shades[j],i*wrap/sides,run*scale,mix(flexA,flexB,j/(points.length-1)),.37,rank,typeof mat==='object'?mat.id:mat,points[j],keep)
    }
    if(j)for(let i=0;i<sides;i++){out.tri(before+i,before+i+1,first+i);out.tri(first+i,before+i+1,first+i+1)}
    before=first
   }
  }
  // The trunk is the engine's cone, with roots that spread into the soil.
  const heights=level===2?[-.08,.004,.045,.10,.36,1]:[-.08,-.015,.004,.02,.045,.10,.2,.36,.55,.78,1],sides=[14,9,9][level]
  const line=heights.map(t=>{const z=t<=.1?t:mix(.1,top,(t-.1)/.9),k=(z+.08)/(top+.08);return [[lean*k,0,z],mix(r0,r1,k),z]})
  const flare={id:q.bark|TRUNK,flare:(a,j)=>{const z=line[j][2],k=sat(1-z/.05);return q.form==='palm'||q.form==='cactus'?1:1+k*k*(.22+.42*Math.pow(.5+.5*Math.cos(5*a),2))}}
  if(q.form==='cactus'){line.push([[0,0,top+.012],.013,top+.012],[[0,0,top+.017],.001,top+.017])}
  tube(line.map(v=>v[0]),line.map(v=>v[1]),sides,0,0,0,flare,line.map(v=>mix(.62,1,ease(-.02,.06,v[2]))*mix(1,.62,ease(.9,.2,inside(v[0])))),q.form==='cactus'?3:3,q.form==='cactus'?9:11)
  const branches=out.indices
  for(const l of limbs){
   const missing=k=>k===2&&(l.level>1||q.form==='conifer')||k===1&&(l.level>2||q.form==='conifer'&&l.rank>.6)
   if(missing(level))continue
   const n=l.points.length,keep=q.form==='cactus'?l.points.map((_,i)=>i):level&&n>4?[0,2,4,n-1].filter((v,i,a)=>a.indexOf(v)===i):l.points.map((_,i)=>i)
   const fat=level?1+.5*level:1
   tube(keep.map(i=>l.points[i]),keep.map(i=>l.radii[i]*(l.level>1?fat:1)),l.level===3?3:l.level===2?(level?3:4):[7,5,4][level]+(q.form==='cactus'?4:0),l.level>1?.3:0,l.flex,l.rank,q.bark,keep.map(i=>mix(.5,1,ease(.25,1,inside(l.points[i])))),q.form==='cactus'?3:l.level===1?2:1,q.form==='cactus'?9:11,missing(level+1)?0:level===0&&l.level>1?2:1)
  }
  const crown=out.indices
  // Fewer, larger sprays further away cover the same area.
  // The first leaves of the list belong to every level.
  const share=q.form==='palm'?[1,1,.62,0]:[...SHARE,0],spread=q.form==='palm'?1:SPREAD[level],count=share[level]*leaves.length,kept=share[Math.min(2,level+1)]*leaves.length
  for(let i=0;i<count;i++){
   const c=leaves[i],mat=q.leaf|LEAF,phase=c.turn,strips=c.strip,keep=i<kept?1:0
   const light=p=>{const d=inside(p);return (c.ao||1)*mix(.36,1,ease(.25,1.02,d))*mix(.72,1,ease(centre[2]-size[2],centre[2]+size[2]*.3,p[2]))}
   if(strips){
    const step=level===2&&!c.hang?3:level===2?2:level===1?2:1,rows=strips.filter((_,j)=>j%step===0||j===strips.length-1),w=c.wide*.5*spread
    let before=0
    rows.forEach((v,j)=>{
     const t=j/(rows.length-1),over=unit(cross(c.side,v.dir)),up=over[2]<0?over.map(n=>-n):over,first=out.vertices
     const outward=unit([0,1,2].map(k=>(v.p[k]-centre[k])/size[k])),n=unit(c.hang?add(outward,[0,0,1],.35):add(up,outward,.5)),shade=light(v.p)
     out.vertex(add(add(v.p,c.side,-w),up,-w*c.keel),unit(add(n,c.side,-.35)),shade,0,t,c.flex*t,phase,c.rank,mat,v.p,keep)
     out.vertex(v.p,n,shade*.93,.5,t,c.flex*t,phase,c.rank,mat,v.p,keep)
     out.vertex(add(add(v.p,c.side,w),up,-w*c.keel),unit(add(n,c.side,.35)),shade,1,t,c.flex*t,phase,c.rank,mat,v.p,keep)
     if(j)for(const k of [0,1]){out.tri(before+k,before+k+1,first+k);out.tri(first+k,before+k+1,first+k+1)}
     before=first
    })
    continue
   }
   const side=unit(cross(c.dir,c.up)),up=cross(side,c.dir),long=c.long*spread,w=c.wide*spread*.5
   // A larger spray grows from its middle, or the crown would swell with distance.
   const root=add(c.at,c.dir,-.5*(long-c.long)-.04*long),mid=add(root,c.dir,long*.54)
   const outward=unit([0,1,2].map(k=>(mid[k]-centre[k])/size[k])),soft=unit(add(add(outward,up,q.form==='conifer'?.7:.35),[0,0,1],.18))
   const corner=(s,t,dip)=>{const p=add(add(add(root,c.dir,long*t),side,s*w),up,dip),own=add(add(mid,c.dir,c.long*(t-.54)),side,s*c.wide*.5);return out.vertex(p,unit(add(add(soft,side,s*.22),c.dir,(t-.4)*.25)),light(own),s*.5+.5,t,c.flex*(.55+.45*t),phase,c.rank,mat,mid,keep,up,dip)}
   if(level===2){const a=corner(-1,0,0),d=corner(1,0,0),e=corner(-1,1,0),g=corner(1,1,0);out.tri(a,d,e);out.tri(e,d,g)}
   else{
    // Close up a spray folds along its stem and nods at the tip.
    const a=corner(-1,0,-w*.10),k=corner(0,0,w*.12),d=corner(1,0,-w*.10),e=corner(-1,1,-w*.42),j=corner(0,1,-w*.16),g=corner(1,1,-w*.42)
    out.tri(a,k,e);out.tri(e,k,j);out.tri(k,d,j);out.tri(j,d,g)
   }
  }
  return {trunk:[start,branches-start],branches:[branches,crown-branches],leaves:[crown,out.indices-crown],all:[start,out.indices-start],wood:[start,crown-start]}
 }

 // Leaf sprays are painted once. Red is brightness, green how yellow a leaf
 // is, blue marks the twig. The colour itself comes from the date.
 function paintLeaves(size){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size
  const pen=canvas.getContext('2d',{willReadFrequently:true}),layers=[]
  const ink=(b,h)=>`rgb(${Math.round(255*sat(b))},${Math.round(255*sat(h))},0)`
  for(let id=0;id<12;id++){
   const r=dice(id*71+5);pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,size,size)
   // The stem starts at the middle of the first row.
   pen.setTransform(size,0,0,size,size/2,0);pen.lineCap='round';pen.lineJoin='round'
   const stem=(a,b,w,bow=0)=>{pen.strokeStyle='rgb(120,90,255)';pen.lineWidth=w;pen.beginPath();pen.moveTo(...a);pen.quadraticCurveTo((a[0]+b[0])/2+bow*(b[1]-a[1]),(a[1]+b[1])/2-bow*(b[0]-a[0]),...b);pen.stroke()}
   function blade(x,y,angle,long,wide,form){
    pen.save();pen.translate(x,y);pen.rotate(angle-Math.PI/2);pen.scale(wide,long)
    const b=.52+.36*r(),h=.25+.5*r(),shade=pen.createLinearGradient(-.5,0,.5,0)
    shade.addColorStop(0,ink(b*1.1,h));shade.addColorStop(.49,ink(b*1.02,h));shade.addColorStop(.51,ink(b*.80,h*.9));shade.addColorStop(1,ink(b*.88,h))
    pen.fillStyle=shade;pen.beginPath()
    if(form==='maple'){const p=[[0,0],[.12,.2],[.42,.08],[.34,.24],[.62,.36],[.42,.46],[.5,.68],[.24,.6],[.17,.74],[0,1]];p.forEach(([u,v],i)=>i?pen.lineTo(u,v):pen.moveTo(u,v));p.slice(1,-1).reverse().forEach(([u,v])=>pen.lineTo(-u,v))}
    else if(form==='oak'){pen.moveTo(0,0);const lobes=[[.16,.16,.28,.26],[.12,.34,.44,.46],[.16,.54,.46,.68],[.2,.74,.28,.88]];for(const [a,v,c,w] of lobes){pen.quadraticCurveTo(a,v-.05,a,v);pen.quadraticCurveTo(c*1.25,v,c,w);pen.quadraticCurveTo(c,w+.05,a*1.1,w+.05)}pen.quadraticCurveTo(.12,1,0,1);for(const [a,v,c,w] of lobes.reverse()){pen.quadraticCurveTo(-c,w+.05,-c,w);pen.quadraticCurveTo(-c*1.25,v,-a,v)}}
    else if(form==='round'){pen.moveTo(0,0);pen.bezierCurveTo(.62,.05,.62,.72,0,1);pen.bezierCurveTo(-.62,.72,-.62,.05,0,0)}
    else{pen.moveTo(0,0);pen.bezierCurveTo(.55,.28,.42,.7,0,1);pen.bezierCurveTo(-.42,.7,-.55,.28,0,0)}
    pen.closePath();pen.fill()
    pen.strokeStyle=ink(b*1.28,h*1.1);pen.lineWidth=.035;pen.beginPath();pen.moveTo(0,0);pen.lineTo(0,.9);pen.stroke()
    pen.lineWidth=.018;for(let k=1;k<4;k++)for(const s of [-1,1]){pen.beginPath();pen.moveTo(0,k*.2);pen.lineTo(s*.26,k*.2+.16);pen.stroke()}
    pen.restore()
   }
   // Leaves alternate up a stem that forks.
   function leafy(n,long,wide,form,fork=2,gap=0){
    const twigs=[[[0,0],[.02,.93],0]];for(let k=0;k<fork;k++)for(const s of [-1,1]){const y=.12+k*.25+.06*r();twigs.push([[0,y],[s*(.36-.05*k),y+.30+.08*r()],s*.12])}
    for(const [a,b,bow] of twigs)stem(a,b,.011,bow)
    const list=[]
    for(const [a,b] of twigs){const m=Math.round(n*(a[1]===0?1:.55));for(let i=0;i<m;i++){const t=mix(.14+gap,1,(i+.5*r())/m),s=i%2?1:-1,x=mix(a[0],b[0],t),y=mix(a[1],b[1],t),dir=Math.atan2(b[1]-a[1],b[0]-a[0]);list.push([x,y,dir+s*within(.5,1.15)*(1-.5*t)])}list.push([b[0],b[1]-.02,Math.atan2(b[1]-a[1],b[0]-a[0])])}
    for(let i=list.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
    for(const [x,y,a] of list){const k=within(.75,1.12),l=Math.min(long*k,(.97-Math.max(0,y+long*k*Math.sin(a)-.97)-y)/Math.max(.2,Math.sin(a))||long*k);blade(x,y,a,Math.max(long*.45,Math.min(long*k,l)),wide*k,form)}
   }
   const within=(a,b)=>a+(b-a)*r()
   // Needles along a twig that branches in one plane.
   function needles(long,step,lean,width,fan){
    const twigs=[[[0,0],[0,.93]]];for(let y=.08;y<.80;y+=fan)for(const s of [-1,1]){const l=.40*Math.sin(Math.PI*Math.min(1,(y+.30)*.86))*within(.8,1.1);twigs.push([[0,y],[s*l*.86,y+l*.66]])}
    for(const [a,b] of twigs)stem(a,b,.010)
    for(const [a,b] of twigs){
     const l=Math.hypot(b[0]-a[0],b[1]-a[1]),d=Math.atan2(b[1]-a[1],b[0]-a[0])
     for(let t=.03;t<l;t+=step)for(const s of [-1,1]){
      const x=a[0]+(b[0]-a[0])*t/l,y=a[1]+(b[1]-a[1])*t/l,g=d+s*lean*within(.8,1.15),n=long*within(.75,1.1)*(1-.35*t/l),bright=.42+.4*r()+(t/l>.7?.14:0)
      pen.strokeStyle=ink(bright,.25+.4*r()+(t/l>.75?.2:0));pen.lineWidth=width*within(.8,1.2);pen.beginPath();pen.moveTo(x,y);pen.lineTo(Math.max(-.49,Math.min(.49,x+Math.cos(g)*n)),Math.min(.99,y+Math.sin(g)*n));pen.stroke()
     }
    }
   }
   if(id===Leaf.fir)needles(.080,.0070,.92,.0066,.100)
   else if(id===Leaf.spruce)needles(.058,.0066,.78,.0070,.086)
   else if(id===Leaf.cedar)needles(.045,.011,.52,.021,.082)
   else if(id===Leaf.oak)leafy(11,.23,.17,'oak',3)
   else if(id===Leaf.maple)leafy(9,.23,.22,'maple',3)
   else if(id===Leaf.beech)leafy(13,.19,.135,'oval',3)
   else if(id===Leaf.aspen)leafy(11,.145,.135,'round',3)
   else if(id===Leaf.birch)leafy(12,.155,.115,'oval',3)
   else if(id===Leaf.willow){for(const [u,l,k] of [[-.3,.86,.8],[.27,.92,1],[-.02,.99,.9]]){stem([u*.4,0],[u,l],.011,.03);for(let i=0;i<42;i++){const t=(i+r())/42;blade(mix(u*.4,u,t),t*(l-.1),(i%2?1:-1)*within(.35,.75)*-1+Math.PI/2,.15*k*within(.7,1.1),.052,'oval')}}}
   else if(id===Leaf.acacia){for(const [a,b] of [[[0,0],[0,.92]],[[0,.1],[-.36,.52]],[[0,.1],[.36,.52]],[[0,.34],[-.36,.80]],[[0,.34],[.36,.80]],[[0,.58],[-.2,.95]],[[0,.58],[.2,.95]]]){stem(a,b,.009);const d=Math.atan2(b[1]-a[1],b[0]-a[0]);for(let i=0;i<15;i++)for(const s of [-1,1]){const t=mix(.1,1,i/14);blade(mix(a[0],b[0],t),mix(a[1],b[1],t),d+s*1.15,.075*within(.8,1.1),.036,'oval')}}}
   else if(id===Leaf.frond){stem([0,0],[0,.985],.022);for(let i=0;i<64;i++)for(const s of [-1,1]){const t=mix(.07,.985,i/63),l=.5*Math.pow(Math.sin(Math.PI*mix(.16,.93,t)),.6);blade(0,t,Math.PI/2-s*mix(1.12,.42,t)*within(.94,1.06),l*.93,.030,'oval')}}
   else if(id===Leaf.fan){stem([0,0],[0,.2],.02);for(let i=0;i<38;i++){const a=mix(-.52,Math.PI+.52,i/37);blade(0,.24,a,Math.min(.49/Math.max(.35,Math.abs(Math.cos(a))),Math.sin(a)>0?.74:.45)*within(.92,1)*(Math.abs(Math.cos(a))>.6?.98:1),.055,'oval')}}
   layers.push(pen.getImageData(0,0,size,size).data)
  }
  return layers
 }
 // Smaller copies keep the same share of leaf, or trees would thin out with
 // distance. Colour spreads under the edges, so nothing turns dark there.
 function shrink(data,size){
  const levels=[],cover=d=>{let n=0;for(let i=3;i<d.length;i+=4)n+=d[i]>110;return n*4/d.length},goal=cover(data)
  let sum=[0,0,0],n=0;for(let i=0;i<data.length;i+=4)if(data[i+3]>200){sum[0]+=data[i];sum[1]+=data[i+1];sum[2]+=data[i+2];n++}
  sum=sum.map(v=>v/Math.max(1,n));for(let i=0;i<data.length;i+=4)if(data[i+3]<8){data[i]=sum[0];data[i+1]=sum[1];data[i+2]=sum[2]*.5}
  levels.push(data)
  for(let s=size;s>1;s>>=1){
   const from=levels[levels.length-1],h=s>>1,to=new Uint8ClampedArray(h*h*4)
   for(let y=0;y<h;y++)for(let x=0;x<h;x++){
    let w=0,a=0,c=[0,0,0];for(const k of [4*(2*y*s+2*x),4*(2*y*s+2*x+1),4*((2*y+1)*s+2*x),4*((2*y+1)*s+2*x+1)]){const v=from[k+3]+1;w+=v;a+=from[k+3];for(let i=0;i<3;i++)c[i]+=from[k+i]*v}
    const o=4*(y*h+x);for(let i=0;i<3;i++)to[o+i]=c[i]/w;to[o+3]=a/4
   }
   levels.push(to)
  }
  for(let k=1;k<levels.length-2;k++){
   const d=levels[k],count=new Uint32Array(256);for(let i=3;i<d.length;i+=4)count[d[i]]++
   let left=goal*d.length/4,cut=255;while(cut>8&&left>0)left-=count[cut--]
   const gain=Math.min(3,110/Math.max(8,cut));for(let i=3;i<d.length;i+=4)d[i]*=gain
  }
  return levels
 }
 // Bark repeats around and up the trunk. Red is brightness, green and blue the
 // slope of the surface, alpha a second tone: moss, scars and lenticels.
 function paintBark(size){
  const layers=[],hash=(x,y,k)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(k,2147483647);n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
  const noise=(x,y,w,h,k)=>{x*=w;y*=h;const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const at=(u,v)=>hash(((i+u)%w+w)%w,((j+v)%h+h)%h,k);return mix(mix(at(0,0),at(1,0),a),mix(at(0,1),at(1,1),a),b)}
  for(let id=0;id<7;id++){
   const height=new Float32Array(size*size),tone=new Float32Array(size*size)
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,bend=.07*(noise(u,v,4,3,1)-.5),fine=noise(u,v,64,48,2),grit=noise(u,v,24,20,3)
    let h=0,t=0
    if(id===Bark.plates){
     // Cells taller than wide, split by dark cracks.
     let one=9,two=9,own=0;const gx=u*7,gy=v*5;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const cx=Math.floor(gx)+i,cy=Math.floor(gy)+j,a=(cx%7+7)%7,b=(cy%5+5)%5,d=Math.hypot((cx+.15+.7*hash(a,b,5)-gx),(cy+.15+.7*hash(a,b,6)-gy)*.72);if(d<one){two=one;one=d;own=hash(a,b,7)}else if(d<two)two=d}
     h=ease(.02,.26,two-one+.10*(grit-.5))*(.62+.3*own)+.16*fine;t=own
    }else if(id===Bark.furrows){const ridge=Math.abs(2*(((u+bend+.05*(noise(u,v,9,5,8)-.5))*8)%1+1)%1-1);const broken=noise(u,v,8,12,9);h=ease(.08,.72,ridge)*(.62+.38*broken)+.17*fine+.12*grit;t=noise(u,v,5,4,10)}
    else if(id===Bark.papery){const mark=ease(.66,.80,noise(u,v,5,30,11)*(.75+.5*noise(u,v,4,60,12)));h=.80+.10*grit+.05*fine-.45*mark;t=mark+.75*ease(.70,.86,noise(u,v,3,4,13))}
    else if(id===Bark.rings){const s=(v*14+.35*noise(u,v,8,14,14))%1;h=.45+.45*ease(0,.7,s)*ease(1,.86,s)+.14*fine;t=grit}
    else if(id===Bark.ribs){const s=Math.abs(2*((u*4)%1)-1);h=.35+.6*Math.sqrt(1-s*s*.9)+.05*fine;t=ease(.86,.97,1-s)*(((v*18)%1)<.35?1:0)}
    else if(id===Bark.strands){const s=noise(u+bend*1.4,v,22,3,15),l=noise(u+bend,v,44,5,16);h=.35+.45*s+.28*l+.06*fine;t=noise(u,v,6,3,17)}
    else{h=.78+.10*grit+.05*fine-.14*ease(.6,.8,noise(u,v,3,16,18));t=ease(.5,.8,noise(u,v,4,4,19))}
    height[y*size+x]=h;tone[y*size+x]=t
   }
   const out=new Uint8Array(size*size*4),at=(x,y)=>height[(y&size-1)*size+(x&size-1)]
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){const o=4*(y*size+x),k=id===Bark.papery||id===Bark.smooth?3:5.5;out[o]=255*sat(at(x,y)*.86);out[o+1]=128+127*Math.max(-1,Math.min(1,(at(x-1,y)-at(x+1,y))*k*.5));out[o+2]=128+127*Math.max(-1,Math.min(1,(at(x,y-1)-at(x,y+1))*k*.5));out[o+3]=255*sat(tone[y*size+x])}
   layers.push(out)
  }
  return layers
 }

 // Shared by the models, the distant pictures and the shadows.
 const siting=blast=>blast+`
  layout(location=4) in vec4 siteA; // place, height
  layout(location=5) in vec4 siteB; // leaf colour, turn
  layout(location=6) in vec4 siteC; // width, girth, reach, kind
  layout(location=7) in vec4 siteD; // snow, leaves, bark colour, shape
  uniform vec2 corner;uniform float eastRatio,cameraZ;
  uniform vec4 wind; // direction, strength, time
  vec3 stem(){return vec3((corner+siteA.xy)*vec2(eastRatio,1.),siteA.z-cameraZ);}
  float gust(vec2 at){return .62+.38*sin(wind.w*1.3+at.x*.021+at.y*.017+siteB.w)*sin(wind.w*.47+at.y*.031);}
  // The whole trunk leans with the wind, more towards the top.
  // A blast throws it over, each tree a little stiffer or softer.
  vec3 lean(float up){
   vec3 way=vec3(wind.xy*wind.z*siteA.w*.045*up*up*gust(siteA.xy),0.);
   if(shocks>0){vec2 over=blastLean(stem())*(.85+.05*siteB.w)*(1.+.06*sin(9.*shock[1].x+siteB.w*7.));way+=bent(over,siteA.w*max(up,0.),clamp(up,0.,1.));}
   return way;
  }
 `
 const still='uniform int shocks;uniform vec4 shock[8];vec2 blastLean(vec3 p){return vec2(0.);}vec3 bent(vec2 a,float b,float c){return vec3(0.);}'
 const posing=`
  layout(location=0) in vec3 pos;
  layout(location=1) in vec4 facing;
  layout(location=2) in vec2 uv;
  layout(location=3) in uvec4 trait; // flex, phase, rank, material
  layout(location=8) in vec4 part; // from its middle, kept by the next level
  layout(location=9) in vec4 fold; // which way a spray folds, and how far
  uniform float flat_;
  uniform vec3 morph; // size at the exchange, growth of leaves, metres to pixels
  uniform vec4 stemShape; // lean, top
  uniform bool posed;
  uniform vec4 pivot,direction,shift; // sine, cosine, trim
  uniform vec2 fallen; // state, slope
  bool leafMat(){return (trait.w&128u)!=0u;}
  // A leaf drops at its own moment of the autumn.
  bool dropped(){
   float own=float((trait.y*167u+trait.z*59u+uint(siteB.w*40.))&255u)/255.;
   if(leafMat()&&own>=siteD.y)return true;
   return posed&&shift.w>0.&&(trait.w&64u)==0u&&float(trait.z)/255.<.34*shift.w;
  }
  void pose(out vec3 p,out vec3 n){
   float h=siteA.w,up=pos.z,k=stemShape.x*(max(up,-.08)+.08)/(stemShape.y+.08);
   vec3 at=pos;
   if(morph.x>0.){
    float t=1.-smoothstep(morph.x,morph.x*1.7,h*morph.z/length(stem()+vec3(0.,0.,h*.5)));
    at+=part.xyz*.5*((part.w>0.?mix(1.,leafMat()?morph.y:part.w>.00004?1.5:1.,t):1.-t)-1.)-fold.xyz*fold.w*.05*flat_*t*mix(1.,morph.y,t);
   }
   up=at.z;
   vec2 q=at.xy-vec2(k,0.);bool trunk=(trait.w&64u)!=0u;
   q=q*(trunk?siteC.y:siteC.x)+vec2(k,0.);
   float c=cos(siteB.w),s=sin(siteB.w);mat2 turn=mat2(c,s,-s,c);
   p=vec3(turn*q,up)*h;n=normalize(vec3(turn*facing.xy,facing.z));
   float flex=float(trait.x)/255.,phase=float(trait.y)*.0246+siteB.w;
   if(!posed||fallen.x<.5){
    p+=lean(up);
    float t=wind.w,power=.25+wind.z;
    p+=h*flex*flex*.0075*power*vec3(sin(t*1.9+phase+up*5.),cos(t*1.6+phase*1.3),.7*sin(t*2.3+phase*.7));
    if(leafMat())p+=n*.045*power*flex*sin(t*(5.+3.*fract(phase*3.7))+phase*7.);
   }
   if(posed){
    if(fallen.x>1.5||p.z>pivot.z&&fallen.x>.5){
     vec3 r=p-pivot.xyz;float t=dot(r,direction.xyz);
     p+=shift.xyz+direction.xyz*(t*(direction.w-1.)+r.z*pivot.w)+vec3(0.,0.,r.z*(direction.w-1.)-t*pivot.w);
     float m=dot(n,direction.xyz);
     n+=direction.xyz*(m*(direction.w-1.)+n.z*pivot.w)+vec3(0.,0.,n.z*(direction.w-1.)-m*pivot.w);
    }
    // Branches of a tree that lies down press flat against the ground.
    if(fallen.x>1.5){float run=clamp(dot(p,direction.xyz)/max(1.,.7*h),0.,1.4),low=fallen.y*run+.05;if(p.z<low)p.z=low+.12*(p.z-low);}
   }
  }
 `
 const weaving=`
  uniform highp sampler2DArray leaves,barks;
  float weave(vec2 q){return fract(52.9829189*fract(dot(floor(q),vec2(.06711056,.00583715))));}
 `
 const lighting=`
  uniform vec3 sun,ambient,haze;uniform vec4 air;uniform vec2 handoff;
  uniform vec4 hearth[4];uniform int fireCount;
  // Haze and firelight change slowly, so each corner works them out once.
  vec3 fires(vec3 ray){
   vec3 glow=vec3(0.);
   for(int i=0;i<4;i++){if(i>=fireCount)break;vec3 d=ray-hearth[i].xyz;float r=dot(d,d),f=max(0.,1.-r/196.);glow+=vec3(.84,.50,.21)*hearth[i].w*(f*f/(1.+r/48.)+.55*f/(1.+.65*r))*(1.-.7*ambient.r);}
   return glow;
  }
  vec2 mist(vec3 ray){
   float d=length(ray.xy),t=d*air.x,f=1.-(1.-smoothstep(7000.,14400.,d/(1.+air.w)))/((1.+t+t*t)*(1.+air.y*d*smoothstep(240.,1900.,d)));
   return vec2(clamp(f,0.,1.),handoff.y>0.?1.-handoff.y*smoothstep(1.04,3.65,length(ray)/max(1.,handoff.x)):1.);
  }
  vec3 lit(vec3 col,vec3 n,float shade,float open,float through,vec3 glow){
   float face=dot(n,sun),k=clamp(face*.78+.2+n.z*.18,0.,1.);
   k=mix(k,max(k,.62-.28*face),through);
   k*=1.-shade;
   vec3 light=(col*(vec3(.50,.60,.73)*open+k*vec3(.71,.57,.38)*mix(1.,open,.45))+vec3(.012,.018,.028)*open)*ambient;
   return light+col*glow;
  }
  vec4 finish(vec3 light,vec2 mist){
   vec3 over=max(light-.76,vec3(0.));light=min(light,vec3(.76))+.24*over/(.24+over);
   return vec4(mix(light,haze*ambient,mist.x),1.)*mist.y;
  }
  vec3 tint(float code){int c=int(code+.5);return vec3(c&255,(c>>8)&255,c>>16)/255.;}
 `
 const barkCode=`
  uvec4 v=trait;`

 // The renderer. It returns null when the card cannot hold the models.
 function attach(gl,m,compile,small,blast=still){
  if(!m.standFill||gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS)<20)return null
  const LEAVES=16,BARK=17,CARDS=18,side=small?256:512,tile=small?64:128,ways=8,tiers=3,slopes=[0,40,78].map(n=>n*Math.PI/180)
  const place=siting(blast)
  const make=(vertex,fragment)=>{
   const p=gl.createProgram();compile(gl.VERTEX_SHADER,vertex,p);compile(gl.FRAGMENT_SHADER,fragment,p);gl.linkProgram(p)
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
   const at={};return {program:p,at:k=>k in at?at[k]:at[k]=gl.getUniformLocation(p,k)}
  }
  const meshVertex=`
   ${place}${posing}${shadowMaps.shader}${lighting}
   uniform mat3 axes;uniform vec2 focal,rimStep;uniform float pixels;out vec3 glow_;out vec2 mist_;
   out float cast_;out vec3 ray,normal_,leaf_;out vec2 uv_;out float shade_,size_,snow_,tone_,open_;flat out uint mat_;flat out vec3 bark_;
   void main(){
    vec3 p,n;pose(p,n);vec3 base=stem();
    p.x*=eastRatio;ray=base+p;normal_=n;uv_=uv/2048.;open_=facing.w;mat_=trait.w;snow_=siteD.x;
    size_=siteA.w*pixels/length(base+vec3(0.,0.,siteA.w*.5));
    tone_=float(trait.y)/255.;leaf_=siteB.rgb/255.;bark_=tint(siteD.z);glow_=fires(ray);mist_=mist(ray);
    // Leaves are small. One look at the shadow for each corner is enough.
    cast_=leafMat()&&sunStrength>0.?.84*sunStrength*sunShade(ray+sun*.45,vec2(0.)):0.;
    vec3 v=transpose(axes)*ray;
    gl_Position=dropped()?vec4(2.,2.,2.,1.):vec4(v.xy*focal,.1-v.z,v.z);
    if(rimStep.x>0.){float a=float(gl_InstanceID)*.7853982;gl_Position.xy+=vec2(cos(a),sin(a))*rimStep*gl_Position.w;}
   }`
  const surface=`
   // Colour, opacity and normal of leaf or bark at this pixel.
   vec4 leafInk(vec2 uv,float id,vec3 leaf,float tone){
    vec4 t=texture(leaves,vec3(uv,id));
    leaf=mix(leaf,vec3(dot(leaf,vec3(.3,.55,.15))),.14);
    vec3 c=leaf*(.46+.86*t.r)*(.80+.40*tone);
    c=mix(c,c*vec3(1.30,1.12,.62),(t.g-.3)*.55);
    return vec4(mix(c,vec3(.36,.29,.20)*(.5+t.r),t.b*.85),t.a);
   }
   vec3 barkInk(vec2 uv,float id,vec3 bark,inout vec3 n,vec3 up){
    vec4 t=texture(barks,vec3(uv,id));
    vec3 along=normalize(up-n*dot(up,n)),around=cross(along,n);
    n=normalize(n+around*(t.g-.502)*1.5+along*(t.b-.502)*1.5);
    vec3 c=bark*(.42+.86*t.r);
    if(id<.5)c*=mix(vec3(.86,.90,.96),vec3(1.18,1.0,.84),t.a);
    else if(id<1.5)c=mix(c,vec3(.33,.38,.22)*(.4+.8*t.r),.38*smoothstep(.55,.8,t.a));
    else if(id<2.5)c=mix(c,vec3(.12,.105,.095),.85*clamp(t.a,0.,1.));
    else if(id>3.5&&id<4.5)c+=.4*t.a;
    else if(id>5.5)c=mix(c,c*vec3(.80,.90,.76),t.a*.6);
    return c;
   }`
  const mesh=make(meshVertex,`
   precision highp int;
   in float cast_;in vec3 ray,normal_,leaf_;in vec2 uv_;in float shade_,size_,snow_,tone_,open_;in vec3 glow_;in vec2 mist_;flat in uint mat_;flat in vec3 bark_;
   uniform vec2 range;uniform vec4 rimInk;uniform bool samples;
   ${weaving}${lighting}${shadowMaps.shader}${surface}
   out vec4 pixel;
   void main(){
    float w=weave(gl_FragCoord.xy);
    if(w>=smoothstep(range.x,range.x*1.28,size_))discard;
    bool leafy=(mat_&128u)!=0u;float id=float(mat_&15u);
    vec3 n=normalize(normal_),col;float through=0.;
    if(leafy){
     vec4 c=leafInk(uv_,id,leaf_,tone_);
     // A flat spray seen along its edge would look like a blade.
     float edge=abs(dot(normalize(cross(dFdx(ray),dFdy(ray))),normalize(ray)));
     // Leaves right in front of the eyes give way.
     if(c.a<.42||w>=smoothstep(.35,1.5,length(ray))||edge<(id<3.?.03+.09*w:.09+.17*w))discard;
     col=c.rgb;through=.75;
    }else col=barkInk(uv_,id,bark_,n,vec3(0.,0.,1.));
    if(rimInk.a>0.){pixel=rimInk;return;}
    float cover=snow_*(leafy?.82:.9)*smoothstep(leafy?.10:.45,leafy?.85:.85,n.z+.5*(tone_-.5)+.35*(dot(col,vec3(.4))-.12));
    col=mix(col,vec3(.90,.93,.97),cover);
    float shade=cast_;
    if(!leafy&&sunStrength>0.)shade=.84*sunStrength*sunShade(ray+n*.05+sun*.04,-n.xy/max(.25,abs(n.z)));
    pixel=finish(lit(col,n,shade,mix(.42,1.,open_),through,glow_),mist_);
   }`)
  const card=make(`
   ${place}
   layout(location=0) in vec2 at;
   uniform mat3 axes;uniform vec2 focal;uniform float pixels,scale,switchAt;uniform float layers[128];uniform vec4 extents[64];
   flat out vec3 leaf_,right_,up_,front_,glow_;flat out vec2 mist_;out vec2 at_;flat out float size_,snow_,shade_,near_;flat out vec4 frame;flat out vec2 layer_;flat out vec3 bark_,mixing;
   ${lighting}${shadowMaps.shader}
   void main(){
    vec3 base=stem();float h=siteA.w,d=length(base+vec3(0.,0.,h*.5));
    size_=h*pixels/d;
    float flat_=length(base.xy),end=siteC.z*scale;
    near_=1.-smoothstep(end*.80,end,flat_);
    // Out of range, still a model, or outside the view: nothing to work out.
    vec3 eye=transpose(axes)*(base+vec3(0.,0.,h*.5));float room=h*1.1;
    gl_Position=vec4(2.,2.,2.,1.);
    if(near_<=0.||size_>switchAt*1.3||eye.z<-room||abs(eye.x)*focal.x>eye.z+room*(1.+focal.x)||abs(eye.y)*focal.y>eye.z+room*(1.+focal.y))return;
    float young=siteD.w>=2.?1.:0.;
    int model=int(siteC.w)*4+(young>.5?3:int(fract(siteD.w)*3.));
    vec4 e=extents[model];
    // Seen from which side, and how steeply?
    vec3 to=-(base+vec3(0.,0.,h*e.z))/max(.001,length(base+vec3(0.,0.,h*e.z)));
    float az=(atan(to.y,to.x)-siteB.w)/6.2831853*8.,climb=clamp(asin(clamp(to.z,0.,1.))/.6981317,0.,1.95);
    float a=floor(az),b=floor(climb);
    frame=vec4(mod(a,8.),mod(a+1.,8.),b,b+1.);
    mixing=vec3(smoothstep(.15,.85,az-a),smoothstep(.25,.75,climb-b),0.);
    vec3 right=normalize(vec3(-to.y,to.x,0.)+vec3(1e-5,0.,0.)),up=cross(to,right);
    float high=e.y*length(to.xy)+e.x*siteC.x*max(0.,to.z);
    at_=at;
    vec3 p=vec3(0.,0.,h*e.z)+right*at.x*e.x*siteC.x*h+up*at.y*high*h;
    p+=lean(clamp(p.z/h,0.,1.));p.x*=eastRatio;
    vec3 ray=base+p,heart=base+vec3(0.,0.,h*.5);glow_=fires(heart);mist_=mist(heart);right_=right;up_=up;front_=to;
    leaf_=siteB.rgb/255.;bark_=tint(siteD.z);snow_=siteD.x;
    layer_=vec2(layers[model*2],layers[model*2+1]);
    mixing.z=siteD.y;
    shade_=sunStrength>0.?.84*sunStrength*sunShade(base+vec3(0.,0.,h*.62)+sun*h*.34,vec2(0.)):0.;
    vec3 v=transpose(axes)*ray;
    gl_Position=vec4(v.xy*focal,.1-v.z,v.z);
   }`,`
   precision highp int;
   flat in vec3 leaf_,right_,up_,front_,glow_;flat in vec2 mist_;in vec2 at_;flat in float size_,snow_,shade_,near_;flat in vec4 frame;flat in vec2 layer_;flat in vec3 bark_,mixing;
   uniform float switchAt;uniform highp sampler2DArray cards;
   ${weaving}${lighting}
   out vec4 pixel;
   vec4 look(float way,float tier,float layer,vec2 dx,vec2 dy){
    vec2 q=(vec2(way,tier)+clamp(at_*.5+.5,.004,.996))/vec2(8.,4.);
    return textureGrad(cards,vec3(q,layer),dx,dy);
   }
   // Small trees take one of the neighbouring pictures at each pixel. That
   // costs a quarter, and no eye can tell it from the blend.
   vec4 pick(float layer,float w){
    vec2 k=.5/vec2(8.,4.);
    return look(fract(w*7.3)<mixing.x?frame.y:frame.x,fract(w*13.7)<mixing.y?frame.w:frame.z,layer,dFdx(at_)*k,dFdy(at_)*k);
   }
   vec4 view(float layer){
    vec2 k=.5/vec2(8.,4.),dx=dFdx(at_)*k,dy=dFdy(at_)*k;
    vec4 low=mix(look(frame.x,frame.z,layer,dx,dy),look(frame.y,frame.z,layer,dx,dy),mixing.x);
    if(mixing.y<.01)return low;
    return mix(low,mix(look(frame.x,frame.w,layer,dx,dy),look(frame.y,frame.w,layer,dx,dy),mixing.x),mixing.y);
   }
   void main(){
    float w=weave(gl_FragCoord.xy);
    if(w<smoothstep(switchAt,switchAt*1.28,size_)||w>=near_)discard;
    // A tree halfway through autumn shows its branches between the leaves.
    float leafy=mixing.z,spot=weave(floor(at_*31.)+17.);
    bool bare=layer_.y>=0.&&leafy<.97&&spot>=leafy;
    float layer=bare?layer_.y:layer_.x;
    if(layer<0.)layer=layer_.x;
    vec4 t=size_<64.?pick(layer,w):view(layer);
    if(t.a<(bare?.16:.36))discard;
    // Undo the neutral backdrop of the photograph.
    vec3 q=clamp((t.rgb-vec3(bare?.25:.75,.5,.5)*(1.-t.a))/max(t.a,.05),0.,1.);
    bool wood=bare||q.r<.5;float bright=wood?q.r*2.:q.r*2.-1.;
    vec2 e=q.gb*2.-1.;vec3 n=normalize(right_*e.x+up_*e.y+front_*sqrt(max(.04,1.-dot(e,e))));
    vec3 col=wood?bark_*(.30+1.0*bright):leaf_*(.36+1.02*bright);
    col=mix(col,vec3(.90,.93,.97),snow_*smoothstep(.0,.8,n.z*.7+.75*(bright-.42))*(wood?.6:.8));
    pixel=finish(lit(col,n,shade_,mix(.55,1.,bright),wood?0.:.75,glow_),mist_);
   }`)
  // Pictures for the distance: brightness with a mark for wood or leaf, and
  // the direction the surface faces.
  const photo=make(`
   ${place}${posing}
   uniform vec3 right,up,front;uniform vec4 frame; // half width, half height, middle
   out vec2 uv_;out vec3 normal_;out float open_,tone_;flat out uint mat_;
   void main(){
    vec3 p,n;pose(p,n);p.z-=frame.z;
    uv_=uv/2048.;normal_=vec3(dot(n,right),dot(n,up),dot(n,front));open_=facing.w;tone_=float(trait.y)/255.;mat_=trait.w;
    gl_Position=vec4(dot(p,right)/frame.x,dot(p,up)/frame.y,dot(p,front)*.4,1.);
   }`,`
   precision highp int;
   in vec2 uv_;in vec3 normal_;in float open_,tone_;flat in uint mat_;${weaving}
   out vec4 pixel;
   void main(){
    bool leafy=(mat_&128u)!=0u;vec4 t=leafy?texture(leaves,vec3(uv_,float(mat_&15u))):vec4(texture(barks,vec3(uv_,float(mat_&15u))).r,0.,0.,1.);
    if(t.a<.42)discard;
    float b=leafy?(.12+.62*t.r)*(.84+.32*tone_)*mix(.34,1.,open_)*1.15:t.r*mix(.5,1.,open_);
    pixel=vec4((leafy?.52:0.)+.47*clamp(b,0.,1.),normalize(normal_).xy*.5+.5,1.);
   }`)
  const casting=`uniform vec3 origin;uniform vec2 slope,zoom;
   void put(vec3 p){vec3 d=p;gl_Position=vec4((d.xy-slope*d.z)*zoom.x,clamp(d.z*zoom.y,-1.,1.),1.);}`
  const caster=make(`
   ${place}${posing}${casting}
   out vec2 uv_;flat out uint mat_;
   void main(){vec3 p,n;pose(p,n);p.x*=eastRatio;uv_=uv/2048.;mat_=trait.w;put(stem()+p);if(dropped())gl_Position=vec4(2.,2.,2.,1.);}`,`
   precision highp int;in vec2 uv_;flat in uint mat_;${weaving}
   void main(){if((mat_&128u)!=0u&&texture(leaves,vec3(uv_,float(mat_&15u))).a<.42)discard;}`)
  const farCaster=make(`
   ${place}${casting}
   layout(location=0) in vec2 at;uniform float layers[128],scale,reach_;uniform vec4 extents[64];uniform vec3 toward;
   out vec2 at_;flat out float way,tier,layer;
   void main(){
    vec3 base=stem();float h=siteA.w;int model=int(siteC.w)*4+(siteD.w>=2.?3:int(fract(siteD.w)*3.));vec4 e=extents[model];
    way=mod(floor((atan(toward.y,toward.x)-siteB.w)/6.2831853*8.+.5),8.);
    layer=siteD.y<.35&&layers[model*2+1]>=0.?layers[model*2+1]:layers[model*2];at_=at;
    // The picture stands square to the sun, seen the way the sun sees it.
    tier=min(2.,floor(asin(clamp(toward.z,0.,1.))/.6981317+.5));
    vec3 right=normalize(vec3(-toward.y,toward.x,0.)+vec3(1e-5,0.,0.)),up=cross(toward,right);
    vec3 p=vec3(0.,0.,h*e.z)+right*at.x*e.x*siteC.x*h+up*at.y*h*(e.y*length(toward.xy)+e.x*siteC.x*toward.z);p.x*=eastRatio;
    put(base+p);if(length(base.xy)>reach_)gl_Position=vec4(2.,2.,2.,1.);
   }`,`
   in vec2 at_;flat in float way,tier,layer;uniform highp sampler2DArray cards;
   void main(){if(texture(cards,vec3((vec2(way,tier)+at_*.5+.5)/vec2(8.,4.),layer)).a<.3)discard;}`)

  const array=(unit,size,count,format,wrap)=>{
   const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D_ARRAY,t)
   gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.log2(size)+1,format,size,size,count)
   gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,wrap)
   return t
  }
  const sharp=gl.getExtension('EXT_texture_filter_anisotropic')
  const crisp=n=>{if(sharp)gl.texParameterf(gl.TEXTURE_2D_ARRAY,sharp.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(n,gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))}
  array(LEAVES,side,12,gl.RGBA8,gl.CLAMP_TO_EDGE);crisp(4)
  paintLeaves(side).forEach((data,i)=>shrink(data,side).forEach((d,k)=>gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,k,0,0,i,side>>k,side>>k,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(d.buffer,d.byteOffset,d.length))))
  const grain=array(BARK,256,7,gl.RGBA8,gl.REPEAT);crisp(8)
  paintBark(256).forEach((data,i)=>gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,256,256,1,gl.RGBA,gl.UNSIGNED_BYTE,data))
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY)

  // ------------------------------------------------ models and their pictures
  const models=Array(64).fill(null),extents=new Float32Array(256),layers=new Float32Array(128).fill(-1)
  const stats={trees:0,near:0,triangles:0,draws:0,squares:0,models:0,waiting:0,detail:1,gather:0}
  const siteSize=64,sites=()=>new Float32Array(m.memory.buffer,m.standSites(),16*4096)
  const lone=gl.createBuffer(),stream=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,lone);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,0,1,0,0,0,0,1,1,1,0,0,1,0,0]),gl.STATIC_DRAW)
  const places=(buffer,offset,divisor=1)=>{
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
   for(let k=0;k<4;k++){gl.enableVertexAttribArray(4+k);gl.vertexAttribPointer(4+k,4,gl.FLOAT,false,siteSize,offset*siteSize+16*k);gl.vertexAttribDivisor(4+k,divisor)}
  }
  const photoFrame=gl.createFramebuffer(),studio=gl.createFramebuffer(),film=[gl.createRenderbuffer(),gl.createRenderbuffer()]
  const wide=tile*ways,tall=tile*4
  {
   const most=Math.min(4,gl.getParameter(gl.MAX_SAMPLES))
   gl.bindFramebuffer(gl.FRAMEBUFFER,studio)
   gl.bindRenderbuffer(gl.RENDERBUFFER,film[0]);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,most,gl.RGBA8,wide,tall)
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,film[0])
   gl.bindRenderbuffer(gl.RENDERBUFFER,film[1]);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,most,gl.DEPTH_COMPONENT24,wide,tall)
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,film[1])
   gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  }
  let album=null,room=0,used=0
  function shelves(count){
   const next=gl.createTexture();gl.activeTexture(gl.TEXTURE0+CARDS);gl.bindTexture(gl.TEXTURE_2D_ARRAY,next)
   const levels=Math.log2(tile)-1
   gl.texStorage3D(gl.TEXTURE_2D_ARRAY,levels,gl.RGBA8,wide,tall,count)
   gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,gl.CLAMP_TO_EDGE)
   if(album){
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,photoFrame)
    for(let i=0;i<used;i++)for(let k=0;k<levels;k++){
     gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,album,k,i)
     gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY,k,0,0,i,0,0,wide>>k,tall>>k)
    }
    gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,null,0,0)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null)
    gl.deleteTexture(album)
   }
   album=next;room=count
  }
  const pose=(use,q)=>{gl.uniform1i(use.at('posed'),0);gl.uniform3f(use.at('morph'),0,1,1);gl.uniform4f(use.at('wind'),0,0,0,0);gl.uniform1i(use.at('leaves'),LEAVES);gl.uniform1i(use.at('barks'),BARK);gl.uniform4f(use.at('stemShape'),q.trunk[0],q.trunk[1],0,0)}
  // Mips are built level by level for one layer only, so that a new species
  // never makes the card rebuild the pictures of all others.
  let halve
  function photograph(model,bare){
   if(used===room)shelves(room?room*2:small?8:16)
   const layer=used++,{size,middle,mesh:g}=model,half=[size[0],size[1]]
   gl.bindFramebuffer(gl.FRAMEBUFFER,studio);gl.viewport(0,0,wide,tall)
   gl.clearColor(bare?.25:.75,.5,.5,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   gl.useProgram(photo.program);pose(photo,model.q)
   gl.uniform2f(photo.at('corner'),0,0);gl.uniform1f(photo.at('eastRatio'),1);gl.uniform1f(photo.at('cameraZ'),0)
   gl.bindVertexArray(model.array);places(lone,0)
   for(let t=0;t<tiers;t++)for(let w=0;w<ways;w++){
    const a=w*TAU/ways,e=slopes[t],front=[Math.cos(a)*Math.cos(e),Math.sin(a)*Math.cos(e),Math.sin(e)],right=[-Math.sin(a),Math.cos(a),0],up=cross(front,right)
    gl.viewport(w*tile,t*tile,tile,tile)
    gl.uniform3f(photo.at('right'),...right);gl.uniform3f(photo.at('up'),...up);gl.uniform3f(photo.at('front'),...front)
    gl.uniform4f(photo.at('frame'),half[0],half[1]*Math.cos(e)+half[0]*Math.sin(e),middle,0)
    const [start,n]=bare?g[0].wood:g[0].all;gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,start*4)
   }
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,studio);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,photoFrame)
   gl.framebufferTextureLayer(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,album,0,layer)
   gl.blitFramebuffer(0,0,wide,tall,0,0,wide,tall,gl.COLOR_BUFFER_BIT,gl.NEAREST)
   halve??=[gl.createFramebuffer(),gl.createFramebuffer()]
   for(let k=1;k<Math.log2(tile)-1;k++){
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,halve[0]);gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,album,k-1,layer)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,halve[1]);gl.framebufferTextureLayer(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,album,k,layer)
    gl.blitFramebuffer(0,0,wide>>k-1,tall>>k-1,0,0,wide>>k,tall>>k,gl.COLOR_BUFFER_BIT,gl.LINEAR)
   }
   gl.bindFramebuffer(gl.FRAMEBUFFER,null)
   return layer
  }
  function build(id){
   const kind=id>>2,variant=id&3,tree=grow(kind,variant),out=mesher(),parts=[0,1,2].map(level=>shape(out,tree,level))
   const array=gl.createVertexArray(),vertices=gl.createBuffer(),order=gl.createBuffer(),data=out.bytes(),f=new Float32Array(data.buffer,0,data.length/4)
   gl.bindVertexArray(array)
   gl.bindBuffer(gl.ARRAY_BUFFER,vertices);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,order);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,out.order(),gl.STATIC_DRAW)
   for(let k=0;k<4;k++)gl.enableVertexAttribArray(k)
   gl.vertexAttribPointer(0,3,gl.FLOAT,false,STRIDE,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,STRIDE,12)
   gl.vertexAttribPointer(2,2,gl.SHORT,false,STRIDE,16);gl.vertexAttribIPointer(3,4,gl.UNSIGNED_BYTE,STRIDE,20)
   gl.enableVertexAttribArray(8);gl.vertexAttribPointer(8,4,gl.SHORT,true,STRIDE,24)
   gl.enableVertexAttribArray(9);gl.vertexAttribPointer(9,4,gl.BYTE,true,STRIDE,32)
   let high=0,broad=.02
   for(let i=0;i<out.vertices;i++){const o=i*STRIDE/4;high=Math.max(high,f[o+2]);broad=Math.max(broad,Math.hypot(f[o],f[o+1]))}
   const model={q:kinds[kind],array,mesh:parts,size:[broad*1.02,(high+.012)/2],middle:(high-.006)/2,bytes:data.length+out.indices*4}
   models[id]=model;extents.set([model.size[0],model.size[1],model.middle,0],id*4)
   layers[id*2]=photograph(model,false)
   gl.bindVertexArray(null)
   stats.models++
   return model
  }
  const spare=[]
  const modelOf=(kind,pick)=>kind*4+(pick>=2?3:Math.floor((pick%1)*3))
  // Bare branches need a picture of their own.
  function undress(id){if(layers[id*2+1]<0&&kinds[id>>2].form==='broad')layers[id*2+1]=photograph(models[id],true)}

  // -------------------------------------------------- squares of the forest
  const spans=[0,1,2].map(k=>m.standSquare(k)),depth=[640,1550,2240]
  const squares=new Map(),wanted=[]
  let lastStamp=null,home=null
  // Four squares share one buffer and one call.
  const blocks=new Map()
  function blockOf(q){
   const i=q.i>>1,j=q.j>>1,key=q.layer+','+i+','+j;let b=blocks.get(key)
   if(!b)blocks.set(key,b={key,layer:q.layer,squares:new Set,west:q.west-(q.i&1)*q.wide,south:q.south-(q.j&1)*q.deep,wide:2*q.wide,deep:2*q.deep,count:0,low:0,high:0,dirty:true})
   b.squares.add(q);return b
  }
  function leave(q){
   const b=blockOf(q);b.squares.delete(q);b.dirty=true
   if(!b.squares.size){if(b.array){gl.deleteVertexArray(b.array);gl.deleteBuffer(b.buffer)}blocks.delete(b.key)}
  }
  function settle(b){
   b.dirty=false;b.count=0;b.low=1e9;b.high=-1e9
   for(const q of b.squares)if(q.count){b.count+=q.count;b.low=Math.min(b.low,q.low);b.high=Math.max(b.high,q.high)}
   if(!b.count)return
   const data=new Float32Array(b.count*16);let n=0
   for(const q of b.squares)if(q.count){
    data.set(q.data,n);const dx=q.west-b.west,dy=q.south-b.south
    for(const end=n+q.data.length;n<end;n+=16){data[n]+=dx;data[n+1]+=dy}
   }
   b.buffer??=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
   if(!b.array){b.array=gl.createVertexArray();gl.bindVertexArray(b.array);gl.bindBuffer(gl.ARRAY_BUFFER,corners);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);places(b.buffer,0);gl.bindVertexArray(null)}
  }
  function fill(q){
   const n=m.standFill(q.layer,q.i,q.j),fresh=sites().subarray(0,n*16),old=q.data
   q.stamp=lastStamp
   // Most squares come back unchanged. Those cost no upload and no new shadow.
   if(old?.length===fresh.length&&old.every((v,k)=>v===fresh[k]))return
   const data=fresh.slice()
   q.data=data;q.count=n
   let low=1e9,high=-1e9
   for(let o=0;o<data.length;o+=16){
    low=Math.min(low,data[o+2]);high=Math.max(high,data[o+2]+data[o+3])
    const id=modelOf(data[o+11],data[o+15])
    if(!models[id])build(id)
    if(data[o+13]<.97)undress(id)
   }
   q.low=low;q.high=high
   blockOf(q).dirty=true
   stamp++
  }
  const corners=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,corners);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW)
  let stamp=0,cityFrom=null
  const nearest=(q,x,y)=>Math.hypot(Math.max(q.west-x,0,x-q.west-q.wide),Math.max(q.south-y,0,y-q.south-q.deep))
  // Keep every square in reach, and a border beyond it so that walking never
  // finds an empty one. The nearest come first.
  function tend(x,y,far,urgent){
   const began=performance.now(),now=m.standStamp(),scale=far
   const moved=!home||Math.hypot(x-home[0],y-home[1])>24||home[2]!==scale
   if(moved){
    home=[x,y,scale];const keep=new Set
    for(let layer=0;layer<3;layer++){
     const side=spans[layer],reach=depth[layer]*scale+side*.6
     for(let j=Math.floor((y-reach)/side);j<=Math.floor((y+reach)/side);j++)for(let i=Math.floor((x-reach)/side);i<=Math.floor((x+reach)/side);i++){
      const q={layer,i,j,west:i*side,south:j*side,wide:side,deep:side,stamp:null,count:0}
      if(nearest(q,x,y)>reach)continue
      const key=layer+','+i+','+j;keep.add(key);if(!squares.has(key))squares.set(key,q)
     }
    }
    if(globalThis.metro?.columns){
     const [px,py]=metro.pitch,nx=metro.columns,ny=metro.rows,reach=1250*scale
     for(let j=Math.max(0,Math.floor((y-metro.south-reach)/py));j<Math.min(ny,(y-metro.south+reach)/py);j++)for(let i=Math.max(0,Math.floor((x-metro.west-reach)/px));i<Math.min(nx,(x-metro.west+reach)/px);i++){
      const key='3,'+i+','+j;keep.add(key);if(!squares.has(key))squares.set(key,{layer:3,i,j,west:metro.west+i*px,south:metro.south+j*py,wide:px,deep:py,stamp:null,count:0})
     }
    }
    for(const [key,q] of squares)if(!keep.has(key)&&nearest(q,x,y)>(depth[q.layer]||1250)*scale+2.5*q.wide){if(q.stamp!==null)leave(q);squares.delete(key);stamp++}
   }
   if(now!==lastStamp||moved){
    lastStamp=now;wanted.length=0
    for(const q of squares.values())if(q.stamp!==now){q.away=nearest(q,x,y);wanted.push(q)}
    wanted.sort((a,b)=>b.away-a.away)
   }
   let done=0
   while(wanted.length){
    const q=wanted[wanted.length-1]
    // What changed beside the player shows in this very frame. So does
    // everything the first time.
    if(!urgent&&q.away>70&&performance.now()-began>(q.data?2:3.5))break
    wanted.pop();if(q.stamp!==lastStamp)fill(q)
    done++
   }
   stats.waiting=wanted.length;stats.squares=squares.size
   if(done)stats.gather=performance.now()-began
   return done
  }
  // Spare time before the next frame also prepares the species not yet seen.
  const batchRoom=new Float32Array(16*24000)
  let detail=1,view=null
  const thresholds=[760,240,small?150:112]
  function gather(x,y,limit,test){
   // Lists of trees near enough for a model, by model and level.
   const lists=new Map(),close=[]
   for(const q of squares.values())if(q.count&&(q.near=nearest(q,x,y))<=limit)close.push(q)
   close.sort((a,b)=>a.near-b.near)
   for(const q of close){
    const d=q.data
    for(let o=0;o<d.length;o+=16){
     const level=test(q.west+d[o]-x,q.south+d[o+1]-y,d,o)
     if(level<0)continue
     for(let k=0;k<3;k++)if(level>>k&1){const id=modelOf(d[o+11],d[o+15])*4+k;let l=lists.get(id);if(!l)lists.set(id,l=[]);l.push(q,o)}
    }
   }
   return lists
  }
  function submit(lists,x,y,use,part){
   let n=0;const runs=[]
   for(const [id,l] of [...lists].sort((a,b)=>(a[0]&3)-(b[0]&3)||a[0]-b[0])){
    const first=n
    for(let k=0;k<l.length&&n<24000;k+=2){const q=l[k],o=l[k+1];batchRoom.set(q.data.subarray(o,o+16),n*16);batchRoom[n*16]=q.west+q.data[o]-x;batchRoom[n*16+1]=q.south+q.data[o+1]-y;n++}
    runs.push([id>>2,id&3,first,n-first])
   }
   if(!n)return runs
   gl.bindBuffer(gl.ARRAY_BUFFER,stream);gl.bufferData(gl.ARRAY_BUFFER,batchRoom.subarray(0,n*16),gl.STREAM_DRAW)
   for(const [id,level,first,count] of runs){
    const model=models[id],[start,size]=model.mesh[level][part];gl.bindVertexArray(model.array);places(stream,first)
    gl.uniform4f(use.at('stemShape'),model.q.trunk[0],model.q.trunk[1],0,0)
    if(use===mesh){
     // Only the last level fades, into its picture.
     gl.uniform2f(use.at('range'),level===2?thresholds[2]*detail:.001,1e9)
     gl.uniform3f(use.at('morph'),level<2?thresholds[level]*detail:0,level<2&&model.q.form!=='palm'?SPREAD[level+1]/SPREAD[level]:1,view.pixels)
     gl.uniform1f(use.at('flat_'),level===1?1:0)
    }
    gl.drawElementsInstanced(gl.TRIANGLES,size,gl.UNSIGNED_INT,start*4,count)
    stats.triangles+=size/3*count;stats.draws++
   }
   return runs
  }
  function lights(use,u){
   const at=use.at
   gl.uniformMatrix3fv(at('axes'),false,u.axes);gl.uniform2fv(at('focal'),u.focal);gl.uniform1f(at('eastRatio'),u.east);gl.uniform1f(at('cameraZ'),u.camera[2])
   gl.uniform3fv(at('sun'),u.sun);gl.uniform3fv(at('ambient'),u.ambient);gl.uniform3fv(at('haze'),u.haze);gl.uniform4fv(at('air'),u.air);gl.uniform2fv(at('handoff'),u.handoff)
   gl.uniform1i(at('fireCount'),u.fires);if(u.fires)gl.uniform4fv(at('hearth[0]'),u.lights,0,16)
   gl.uniform1i(at('sunMaps'),u.shadows.sunUnit);gl.uniform1i(at('lampMaps'),u.shadows.lampUnit)
   gl.uniform4fv(at('sunFrame[0]'),u.shadows.cameraRows);gl.uniform2fv(at('sunTilt[0]'),u.shadows.slopes);gl.uniform1f(at('sunStrength'),u.strength)
   gl.uniform1i(at('leaves'),LEAVES);gl.uniform1i(at('barks'),BARK);gl.uniform1i(at('cards'),CARDS)
   gl.uniform4fv(at('wind'),u.wind);gl.uniform1f(at('pixels'),u.pixels)
   gl.uniform1i(at('shocks'),u.shocks||0);if(u.shocks)gl.uniform4fv(at('shock[0]'),u.shock)
  }
  function crownPose(use,c,o){
   gl.uniform1i(use.at('posed'),1)
   gl.uniform4f(use.at('pivot'),c[o+16],c[o+17],c[o+18],c[o+19]);gl.uniform4f(use.at('direction'),c[o+20],c[o+21],c[o+22],c[o+23])
   gl.uniform4f(use.at('shift'),c[o+24],c[o+25],c[o+26],c[o+27]);gl.uniform2f(use.at('fallen'),c[o+28],c[o+29])
  }
  // Trees whose trunk the engine draws, because an axe has been at it.
  function crowns(x,y,use,levelOf){
   const n=m.standCrownCount();if(!n)return
   const c=new Float32Array(m.memory.buffer,m.standCrowns(),n*36)
   for(let k=0;k<n;k++){
    const o=k*36,dx=c[o+31]-x,dy=c[o+32]-y,level=levelOf(dx,dy,c,o)
    if(level<0)continue
    const id=modelOf(c[o+11],c[o+15]),model=models[id]||build(id)
    gl.useProgram(use.program)
    const one=c.slice(o,o+16);one[0]=dx;one[1]=dy
    gl.bindVertexArray(model.array);gl.bindBuffer(gl.ARRAY_BUFFER,stream);gl.bufferData(gl.ARRAY_BUFFER,one,gl.STREAM_DRAW);places(stream,0)
    // The engine keeps the notched trunk upright, so its branches stay too.
    crownPose(use,c,o);gl.uniform1i(use.at('shocks'),0);gl.uniform4f(use.at('stemShape'),model.q.trunk[0],model.q.trunk[1],0,0)
    if(use===mesh){gl.uniform2f(use.at('range'),.001,1e9);gl.uniform3f(use.at('morph'),0,1,1)}
    const g=model.mesh[level],start=g.branches[0],size=g.leaves[0]+g.leaves[1]-start
    gl.drawElements(gl.TRIANGLES,size,gl.UNSIGNED_INT,start*4);stats.triangles+=size/3;stats.draws++
   }
   gl.uniform1i(use.at('posed'),0);if(view)gl.uniform1i(use.at('shocks'),use===mesh?view.shocks||0:0)
  }
  function draw(u){
   view=u
   const [x,y,z]=u.camera,b=u.axes,tx=1/u.focal[0],ty=1/u.focal[1],K=u.pixels
   stats.triangles=stats.draws=stats.near=stats.trees=0
   const seen=(cx,cy,cz,r)=>{const dx=cx*u.east,X=b[0]*dx+b[1]*cy+b[2]*cz,Y=b[3]*dx+b[4]*cy+b[5]*cz,Z=b[6]*dx+b[7]*cy+b[8]*cz;return Z>-r&&Math.abs(X)<Z*tx+r*Math.hypot(1,tx)&&Math.abs(Y)<Z*ty+r*Math.hypot(1,ty)}
   gl.disable(gl.CULL_FACE)
   // Models.
   gl.useProgram(mesh.program);lights(mesh,u);gl.uniform2f(mesh.at('corner'),0,0);gl.uniform1i(mesh.at('posed'),0);gl.uniform2f(mesh.at('rimStep'),0,0);gl.uniform4f(mesh.at('rimInk'),0,0,0,0)
   const [big,mid,low]=thresholds.map(n=>n*detail),limit=62*K/low
   const lists=gather(x,y,limit,(dx,dy,d,o)=>{
    const h=d[o+3],dz=d[o+2]-z+h*.5,s=h*K/Math.hypot(dx,dy,dz)
    if(s<low||!seen(dx,dy,dz,h*(.52+.3*d[o+8])))return -1
    stats.near++
    return s>big?1:s>mid?2:4
   })
   submit(lists,x,y,mesh,'all')
   crowns(x,y,mesh,(dx,dy,c,o)=>{const h=c[o+3],s=h*K/Math.max(1,Math.hypot(dx,dy,c[o+2]-z));return seen(dx,dy,c[o+2]-z+h*.5,h*1.6)?s>big?0:s>mid?1:2:-1})
   // Pictures of everything else, one call for each block.
   gl.useProgram(card.program);lights(card,u)
   gl.activeTexture(gl.TEXTURE0+CARDS);gl.bindTexture(gl.TEXTURE_2D_ARRAY,album)
   gl.uniform1f(card.at('switchAt'),low);gl.uniform1f(card.at('scale'),u.reach);gl.uniform1fv(card.at('layers[0]'),layers);gl.uniform4fv(card.at('extents[0]'),extents)
   // Near blocks first, so that hidden trees behind them cost nothing.
   const row=[];for(const q of blocks.values()){if(q.dirty)settle(q);if(!q.count)continue;q.near=nearest(q,x,y);if(q.near<=(depth[q.layer]||1100)*u.reach)row.push(q)}
   row.sort((a,b)=>a.near-b.near)
   for(const q of row){
    const mid=(q.low+q.high)/2
    if(!seen(q.west+q.wide/2-x,q.south+q.deep/2-y,mid-z,Math.hypot(q.wide/2+12,q.deep/2+12,(q.high-q.low)/2)))continue
    gl.uniform2f(card.at('corner'),q.west-x,q.south-y)
    gl.bindVertexArray(q.array);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,q.count)
    stats.trees+=q.count;stats.draws++
   }
   // Trade a little detail for speed in the thickest woods. The change is
   // slow, and every tree blends from one level into the next.
   const most=small?450000:u.level===2?700000:2200000,goal=stats.triangles>most?Math.min(2.6,detail*Math.sqrt(stats.triangles/most)):1
   detail+=(goal-detail)*.06;stats.detail=detail
   gl.bindVertexArray(null)
  }
  // Mark the trunk under the crosshair with a thin outline.
  function outline(u,tx,ty,w,h,unit){
   const [x,y]=u.camera;let found=null
   for(const q of squares.values()){if(!q.count||nearest(q,tx,ty)>1)continue;for(let o=0;o<q.data.length;o+=16)if(Math.hypot(q.west+q.data[o]-tx,q.south+q.data[o+1]-ty)<.35)found=[q,o]}
   if(!found)return false
   const [q,o]=found,one=q.data.slice(o,o+16),model=models[modelOf(one[11],one[15])];one[0]=q.west+q.data[o]-x;one[1]=q.south+q.data[o+1]-y
   gl.useProgram(mesh.program);lights(mesh,u);gl.uniform2f(mesh.at('corner'),0,0);gl.uniform1i(mesh.at('posed'),0);gl.uniform2f(mesh.at('range'),.001,1e9);gl.uniform3f(mesh.at('morph'),0,1,1)
   gl.uniform4f(mesh.at('stemShape'),model.q.trunk[0],model.q.trunk[1],0,0)
   gl.bindVertexArray(model.array);gl.bindBuffer(gl.ARRAY_BUFFER,stream);gl.bufferData(gl.ARRAY_BUFFER,one,gl.STREAM_DRAW);places(stream,0,8)
   const s=one[3]*u.pixels/Math.hypot(one[0],one[1],one[2]-u.camera[2]+one[3]*.5),[start,size]=model.mesh[s>thresholds[0]*detail?0:s>thresholds[1]*detail?1:2].trunk
   const pass=(ink,step,copies)=>{gl.uniform4f(mesh.at('rimInk'),...ink);gl.uniform2f(mesh.at('rimStep'),step/w,step/h);gl.drawElementsInstanced(gl.TRIANGLES,size,gl.UNSIGNED_INT,start*4,copies)}
   gl.enable(gl.STENCIL_TEST);gl.clear(gl.STENCIL_BUFFER_BIT);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   gl.stencilFunc(gl.EQUAL,0,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR)
   pass([.42,.96,.85,.05],0,1);pass([.62,1,.91,.88],2.8*unit,8);pass([.01,.13,.16,.42],4.6*unit,8)
   gl.disable(gl.BLEND);gl.disable(gl.STENCIL_TEST);gl.depthMask(true);gl.uniform4f(mesh.at('rimInk'),0,0,0,0);gl.bindVertexArray(null)
   return true
  }
  let poseKey=''
  // The closest map takes real models, the wider ones pictures that face the sun.
  function cast(level,v,east){
   const push=Math.hypot(...v.slope),reach=v.wide*.71+(level<1?30:60)*(1+push)
   const begin=({program,at})=>{
    gl.useProgram(program)
    gl.uniform2f(at('corner'),0,0);gl.uniform1f(at('eastRatio'),east);gl.uniform1f(at('cameraZ'),v.z);gl.uniform4f(at('wind'),0,0,0,0)
    gl.uniform2f(at('slope'),...v.slope);gl.uniform2f(at('zoom'),2/v.wide,1/v.tall)
   }
   if(level){
    const at=farCaster.at,n=Math.hypot(push,1);begin(farCaster)
    gl.activeTexture(gl.TEXTURE0+CARDS);gl.bindTexture(gl.TEXTURE_2D_ARRAY,album);gl.uniform1i(at('cards'),CARDS)
    gl.uniform1fv(at('layers[0]'),layers);gl.uniform4fv(at('extents[0]'),extents);gl.uniform1f(at('reach_'),reach*1.1)
    gl.uniform3f(at('toward'),v.slope[0]/n,v.slope[1]/n,1/n)
    for(const q of blocks.values()){if(q.dirty)settle(q);if(!q.count||nearest(q,v.x,v.y)>reach)continue;gl.uniform2f(at('corner'),q.west-v.x,q.south-v.y);gl.bindVertexArray(q.array);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,q.count)}
   }
   if(level<2){
    begin(caster);gl.uniform1i(caster.at('posed'),0);gl.uniform1i(caster.at('leaves'),LEAVES)
    if(!level)submit(gather(v.x,v.y,reach,(dx,dy,d,o)=>Math.max(Math.abs(dx),Math.abs(dy))>v.wide*.5+d[o+3]*(.5+push)?-1:4),v.x,v.y,caster,'all')
    crowns(v.x,v.y,caster,(dx,dy,c,o)=>Math.hypot(dx,dy)>reach+c[o+3]?-1:2)
   }
   gl.bindVertexArray(null)
  }
  m.standOn(1)
  const self={draw,cast,outline,tend,stats,bark:BARK,models,squares,
   // Falling trees move their shadow every frame.
   get stamp(){
    const n=m.standCrownCount();if(n){const c=new Float32Array(m.memory.buffer,m.standCrowns(),n*36);let k=n;for(let i=0;i<n;i++)if(c[i*36+28])k=k*31+c[i*36+19]*4096+c[i*36+24]*64+c[i*36+31]|0;if(k!==poseKey){poseKey=k;stamp++}}
    return stamp
   }}
  return globalThis.stand=self
 }
 return {attach,grow,kinds,paintLeaves,paintBark}
})()
