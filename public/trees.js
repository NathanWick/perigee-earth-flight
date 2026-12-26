// Every standing tree and bush, drawn by the graphics card.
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
 const Leaf={fir:0,spruce:1,cedar:2,oak:3,maple:4,beech:5,aspen:6,willow:7,acacia:8,frond:9,fan:10,birch:11,twigs:12,switches:13,fern:14,berry:15,box:16,sage:17,blossom:18,juniper:19},LEAF_KINDS=20
 const cone=[0,1,.0223,.0012],round=[.024,.68,.030,.012],palm=[.16,.93,.024,.014],none=[0,.02,0,0]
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
  // Undergrowth, in the order of stand::Shrub. Height 1 is the whole bush. The
  // half width goes with the reach of its leaves in softAt (source/solids.h).
  {name:'Fern',form:'fern',trunk:none,bark:Bark.strands,leaf:Leaf.fern,fronds:15,long:1.22,arch:.62,card:.36},
  {name:'Hazel',form:'shrub',trunk:none,bark:Bark.smooth,leaf:Leaf.beech,wide:.60,stems:13,splay:.20,card:.25,forks:5,shoots:3,wood:.017},
  {name:'Berry bush',form:'shrub',trunk:none,bark:Bark.smooth,leaf:Leaf.berry,wide:.66,stems:14,splay:.10,card:.22,forks:5,shoots:3,wood:.013},
  {name:'Boxwood',form:'shrub',trunk:none,bark:Bark.strands,leaf:Leaf.box,wide:.60,stems:17,splay:.03,card:.17,forks:4,shoots:2,wood:.013,trim:1},
  {name:'Sagebrush',form:'shrub',trunk:none,bark:Bark.strands,leaf:Leaf.sage,wide:.66,stems:13,splay:.12,card:.23,forks:4,shoots:3,wood:.018,rough:1.5},
  {name:'Juniper',form:'shrub',trunk:none,bark:Bark.strands,leaf:Leaf.juniper,wide:.70,stems:14,splay:.05,card:.22,slim:.85,forks:5,shoots:4,wood:.015,rough:1.3},
  {name:'Flowering shrub',form:'shrub',trunk:none,bark:Bark.smooth,leaf:Leaf.blossom,wide:.63,stems:14,splay:.12,card:.22,forks:5,shoots:3,wood:.013},
 ]
 const BUSH=16
 // Giant redwoods, 48 to 86 m tall, come after a gap: the shaders take their
 // looks from a page of 16 kinds, and this is the first one on the third page.
 // The trunk counts double here, and stand::describe halves the girth, so that
 // the pictures for the distance show it as thick as it is.
 const REDWOOD=32,GIANTS=7
 kinds[REDWOOD]={name:'Giant redwood',form:'conifer',giant:1,trunk:[0,.93,.0446,.0124],bark:Bark.strands,leaf:Leaf.cedar,wide:.125,from:.06,power:.8,droop:.14,whorls:40,ring:7,card:.037}

 // Grow one tree of height 1. Limbs are chains of points with a radius, leaves
 // are cards that carry a whole spray.
 function grow(kind,variant){
  const q=kinds[kind],young=variant===3,r=dice(kind*977+variant*131+7),limbs=[],leaves=[]
  const [lean,top,r0,r1]=q.trunk,within=(a,b)=>a+(b-a)*r()
  const axis=z=>[lean*(z+.08)/(top+.08),0,z],girth=z=>mix(r0,r1,sat((z+.08)/(top+.08)))
  let centre=[lean,0,q.mid||.55],size=[q.wide||.3,q.wide||.3,q.deep||.4]
  const limb=(points,radii,flex,rank,level)=>limbs.push({points,radii,flex,rank,level})
  // A card hangs from `at` along `dir`. `up` is the side that faces the light.
  const spray=(at,dir,up,long,wide,flex,rank,more={})=>{
   dir=unit(dir)
   // Nothing grows into the soil.
   if(q.form==='shrub'&&at[2]+dir[2]*long*1.3<.03)dir=unit([dir[0],dir[1],Math.max(0,.03-at[2])/long+.06*r()])
   leaves.push({at,dir,up:unit(up),long,wide,flex,rank,turn:r(),...more})
  }
  if(q.giant&&!young){
   // A bare column for almost half its height, then a narrow, ragged crown of
   // short heavy boughs in tufts, blunt at the top where storms broke it.
   const from=.36+.05*variant,wide=q.wide*[1,.86,1.12][variant],foot=[.012,.07,.03][variant]
   centre=[0,0,mix(from,1,.5)];size=[wide,wide,(1-from)*.56]
   const bough=(z,a,long,sag,rank)=>{
    const out=[Math.cos(a),Math.sin(a),0],side=[-out[1],out[0],0],pts=[],rad=[],n=4,start=girth(z)*.8
    for(let j=0;j<=n;j++){const u=j/n;pts.push([out[0]*(start+long*u),out[1]*(start+long*u),z+long*(.42*u*u-sag*u)]);rad.push(mix(.0030+.022*long,.0006,Math.sqrt(u)))}
    limb(pts,rad,.7,rank,1)
    const at=u=>{const f=u*n,j=Math.min(n-1,Math.floor(f));return pts[j].map((v,c)=>mix(v,pts[j+1][c],f-j))}
    const pair=Math.max(3,Math.round(long/(q.card*.17)))
    for(let j=0;j<pair;j++){
     const u=mix(.22,.92,(j+.5)/pair),p=at(u),len=q.card*mix(1.1,.75,u)*within(.8,1.2)
     for(const s of [-1,1]){
      const reach=len*mix(.55,.15,u)*r(),o=add(p,side,s*reach)
      spray(add(o,[0,0,1],.012*(r()-.4)),add(add(out,side,s*mix(1.3,.7,u)),[0,0,1],-.18+.5*(r()-.5)),add([0,0,1],side,s*.4+.9*(r()-.5)),len,len*.85,.4+.45*u,rank)
     }
     // Tufts stand up from the bough and hang below it.
     if(r()<.75)spray(p,add(out,[0,0,1],within(-1.1,.9)),add(out,[0,0,1],.5),len*.8,len*.75,.5,rank)
    }
    spray(at(.8),add(out,[0,0,1],.12),[.3*(r()-.5),.3*(r()-.5),1],q.card*1.1,q.card*.8,.9,rank)
   }
   const boughs=96
   let turn=r()*TAU
   for(let i=0;i<boughs;i++){
    const t=(i+.8*r())/boughs,z=mix(from,.955,Math.pow(t,.94)),lump=.72+.5*Math.pow(Math.abs(Math.sin(i*1.7+variant*2.1)),2)*r()
    turn+=GOLD+.5*(r()-.5)
    // Widest a third of the way up its crown, then a round shoulder.
    const reach=wide*(.52+.48*ease(0,.22,t))*Math.sqrt(Math.max(.05,1-Math.pow(t,3.2)))*lump
    bough(z,turn,Math.max(.028,reach),mix(.46,-.10,t),r())
   }
   for(let k=0;k<9;k++){const a=k*GOLD,out=[Math.cos(a),Math.sin(a),0];spray([out[0]*.006,out[1]*.006,.925+.006*k],add(out,[0,0,1],.9+.2*k),add(out,[0,0,1],-.4),q.card*.95,q.card*.7,.8,0)}
   // A few boughs hold on far below the crown, and bark sprouts in places.
   for(let k=0;k<5;k++)bough(mix(.20,from,(k+r())/5),r()*TAU,.03+.022*r(),.42,.55+.4*r())
   for(let k=0;k<12;k++){const a=r()*TAU,z=mix(.10,from,r()),out=[Math.cos(a),Math.sin(a),0],e=girth(z)*.93;spray([out[0]*e,out[1]*e,z],add(out,[0,0,1],.3*(r()-.3)),[0,0,1],q.card*.55,q.card*.5,.5,.6+.4*r())}
   return shuffled({foot,from,folds:[8,9,7][variant]})
  }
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
  }else if(q.form==='fern'){
   // A shuttlecock of fronds. The young ones in the middle stand up.
   centre=[0,0,.20];size=[.50,.50,.42]
   for(let i=0;i<q.fronds;i++){
    const t=(i+.5)/q.fronds,a=i*GOLD+.5*(r()-.5),climb=mix(1.34,.62,Math.pow(t,.7))+.16*(r()-.5),out=[Math.cos(a),Math.sin(a),0],long=q.long*within(.82,1.08)*mix(.84,1,t)
    let dir=unit([out[0]*Math.cos(climb),out[1]*Math.cos(climb),Math.sin(climb)]),p=[out[0]*.03,out[1]*.03,-.03]
    const steps=6,strip=[];for(let j=0;j<=steps;j++){if(p[2]<.03&&j){p[2]=.03;dir=unit([dir[0],dir[1],.02])}strip.push({p,dir});p=add(p,dir,long/steps);dir=unit(add(add(dir,[0,0,-1],q.arch*.46*(.25+j/steps)),out,.05))}
    const twist=.35*(r()-.5)
    leaves.push({strip,side:unit([-out[1],out[0],twist]),wide:q.card*within(.85,1.1),flex:.8,rank:r(),turn:r(),ao:mix(.86,1,t),keel:.22})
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
   centre=[lean*.9,0,q.mid||.24];size=[wide,wide,q.deep||.74]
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
     spray(add(p,d,-reach*.25*k),dir,up,q.card*within(.85,1.25),q.card*within(.8,1.1)*(q.slim||1),flex,rank)
    }
   }
   const heavy=q.flat?.012:.0135
   // A bush has no trunk: many stems leave the soil together, the inner ones
   // upright and the outer ones low, and end at the same rounded outline.
   if(q.form==='shrub')for(let i=0;i<q.stems;i++){
    const t=(i+.5)/q.stems,a=i*GOLD+.5*(r()-.5),climb=Math.max(.07,mix(1.42,q.splay,Math.pow(t,.62))+.2*(r()-.5)),out=[Math.cos(a)*Math.cos(climb),Math.sin(a)*Math.cos(climb),Math.sin(climb)]
    const base=[Math.cos(a)*.10*t,Math.sin(a)*.10*t,-.03],bumps=q.trim?1+.14*(uneven(out)-1):1+(q.rough||1)*(uneven(out)-1)
    const long=edge(base,out)*bumps*within(q.trim?.72:.80,q.trim?.80:.98),pts=chain(base,out,long,5,.18*(1-t),.34),rank=r()
    limb(pts,taper(6,q.wood*within(.75,1.1),.002),.35,rank,1)
    for(let j=0;j<q.forks;j++){
     const u=mix(.24,1,(j+.8*r())/q.forks),[p,d]=along(pts,u),spin=j*GOLD+6*r(),side=unit(cross(d,[.1,.05,1])),over=cross(side,d)
     const dir=add(add(add(d,side,Math.cos(spin)*1.1),over,Math.sin(spin)*.9),[0,0,1],.2),len=Math.min(long*.5,Math.max(.05,edge(p,unit(dir))*.9*bumps)),sub=chain(p,dir,len,3,.2,.4)
     limb(sub,taper(4,q.wood*.42,.0012),.62,rank,2)
     for(let k=0;k<q.shoots;k++){
      const [o,e]=along(sub,mix(.35,1,(k+.8*r())/q.shoots)),swing=k*GOLD+6*r(),s2=unit(cross(e,[.05,.1,1])),way=unit(add(add(add(e,s2,Math.cos(swing)),cross(s2,e),Math.sin(swing)*.9),[0,0,1],.2)),reach=within(.03,.07),tip=add(o,way,reach)
      if(k%2)limb([o,tip],[.0014,.0006],.85,rank,3)
      twig(tip,way,rank,.9,reach)
     }
    }
   }
   // A clipped bush ends in a closed skin of leaves.
   if(q.trim)for(let i=0;i<230;i++){
    const h=(i+.5)/230,a=i*GOLD,w=Math.sqrt(1-h*h),out=unit([Math.cos(a)*w/size[0],Math.sin(a)*w/size[1],h/size[2]]),ray=unit([Math.cos(a)*w,Math.sin(a)*w,h+.02])
    const at=add([0,0,.03],ray,edge([0,0,.03],ray)*(1+.14*(uneven(ray)-1))*within(.90,.99)),side=unit(cross(out,[r()-.5,r()-.5,1.2]))
    spray(at,add(add(out,side,r()-.5),cross(side,out),within(-.5,.7)),add([(r()-.5)*.8,(r()-.5)*.8,.5],out),q.card*within(.85,1.15),q.card*within(.9,1.2),.8,r())
   }
   if(q.form!=='shrub')for(let i=-2;i<count;i++){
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
  return shuffled()
  // Shuffle, so that any first part of the list is an even sample.
  function shuffled(more={}){
  for(let i=leaves.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[leaves[i],leaves[j]]=[leaves[j],leaves[i]]}
  return {q,kind,young,limbs,leaves,centre,size,trunk:q.trunk,...more}
  }
 }

 // Interleaved vertices: position, normal with shade, texture place, sway,
 // phase, rank and material, then the way from the middle of the part and
 // whether the next level keeps it. As a tree shrinks on the screen the parts
 // that the next level lacks shrink away and the others grow to take their
 // place, so the exchange itself changes nothing.
 const STRIDE=36,TRUNK=64,LEAF=128,TORN=32
 // How much larger the leaves of each level are, and how many of them it has.
 const spreads=q=>q.form==='palm'||q.form==='fern'?[1,1,1]:q.form==='shrub'?[1,1.24,1.62]:[1,1.38,2.15]
 const shares=q=>q.form==='palm'?[1,1,.62,0]:q.form==='fern'?[1,1,1,0]:q.form==='shrub'?[1,.60,.33,0]:[1,.46,.165,0]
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
     const a=i*TAU/sides;let n=add(s.map(v=>v*Math.cos(a)),t,Math.sin(a));const e=radii[j]*(typeof mat==='object'?mat.flare(a,j):1),at=add(points[j],n,e)
     // Folds in the trunk catch the light on one side.
     if(mat.folded){const by=(mat.flare(a+.02,j)-mat.flare(a-.02,j))/(.04*mat.flare(a,j));n=unit(add(n,add(s.map(v=>-v*Math.sin(a)),t,Math.cos(a)),-by))}
     out.vertex(at,n,mat.shade?shades[j]*mat.shade(a,j):shades[j],i*wrap/sides,run*scale,mix(flexA,flexB,j/(points.length-1)),.37,rank,typeof mat==='object'?mat.id:mat,points[j],keep)
    }
    if(j)for(let i=0;i<sides;i++){out.tri(before+i,before+i+1,first+i);out.tri(first+i,before+i+1,first+i+1)}
    before=first
   }
  }
  // The trunk is the engine's cone, with roots that spread into the soil.
  const giant=q.giant&&!tree.young
  const heights=giant?[[-.08,-.01,0,.003,.007,.012,.018,.025,.033,.042,.054,.07,.1,.16,.26,.4,.6,.8,1],[-.08,0,.01,.025,.045,.07,.12,.25,.5,1],[-.08,.004,.045,.10,.36,1]][level]:level===2?[-.08,.004,.045,.10,.36,1]:[-.08,-.015,.004,.02,.045,.10,.2,.36,.55,.78,1],sides=(giant?[72,28,12]:[14,9,9])[level]
  const line=heights.map(t=>{const z=t<=.1?t:mix(.1,top,(t-.1)/.9),k=(z+.08)/(top+.08);return [[lean*k,0,z],mix(r0,r1,k),z]})
  const flare={id:q.bark|TRUNK,flare:(a,j)=>{const z=line[j][2],k=sat(1-z/.05);return q.form==='palm'||q.form==='cactus'?1:1+k*k*(.22+.42*Math.pow(.5+.5*Math.cos(5*a),2))}}
  if(giant){
   // Broad folds run far up the trunk and spread into the soil as roots. A fire
   // long ago burnt a hollow into one side of the foot, as high as a house in
   // some and hardly there in others.
   const folds=tree.folds,lobe=a=>Math.pow(.5+.5*Math.cos(folds*a+.9*Math.sin(2*a+1)),2)
   const hollow=(a,z)=>{const top=tree.foot,near=Math.abs(Math.atan2(Math.sin(a-1.3),Math.cos(a-1.3))),t=sat(1-z/top);return z>=top?0:ease(.62*Math.sqrt(t)+.05,.22*Math.sqrt(t),near)*ease(0,.3,t)}
   flare.folded=true
   flare.flare=(a,j)=>{const z=line[j][2],k=sat(1-z/.055),up=sat(1-z/.45);return (1+k*k*(.13+.40*lobe(a))+up*.07*(lobe(a)-.4)+.02*Math.sin(3*a+z*40))*(1-.42*hollow(a,z))}
   flare.shade=(a,j)=>{const z=line[j][2];return mix(1,.12,hollow(a,z))*mix(1,.72+.4*lobe(a),sat(1-z/.5))}
  }
  if(q.form==='cactus'){line.push([[0,0,top+.012],.013,top+.012],[[0,0,top+.017],.001,top+.017])}
  if(r0)tube(line.map(v=>v[0]),line.map(v=>v[1]),sides,0,0,0,flare,line.map(v=>mix(.62,1,ease(-.02,.06,v[2]))*mix(1,.62,ease(.9,.2,inside(v[0])))),giant?9:3,q.form==='cactus'?9:giant?15.5:11)
  // Below the soil the trunk ends in torn wood and the stubs of its roots. They
  // show once something has knocked the tree over.
  if(r0&&q.form!=='cactus'){
   const sides=[10,7,5][level],reach=q.form==='palm'?1:1.5,id=q.bark|TRUNK|TORN,ring=[]
   for(let i=0;i<sides;i++){const a=i*TAU/sides,x=Math.cos(a),y=Math.sin(a);ring.push(out.vertex([x*r0*reach,y*r0*reach,-.074],[x*.5,y*.5,-.86],.9,x,y,0,.37,0,id))}
   const tip=out.vertex([0,0,-.092],[0,0,-1],.8,0,0,0,.37,0,id)
   for(let i=0;i<sides;i++)out.tri(ring[i],tip,ring[(i+1)%sides])
   if(level<2&&q.form!=='palm')for(let k=0;k<5;k++){
    // The five folds in the foot of the trunk (flare) run on as roots.
    const a=k*TAU/5+.3*Math.sin(k*7.1),long=1.5+.8*Math.abs(Math.sin(k*3.7)),x=Math.sin(a),y=-Math.cos(a)
    tube([[x*r0*.9,y*r0*.9,-.062],[x*r0*(1+long*.55),y*r0*(1+long*.55),-.088],[x*r0*(1+long),y*r0*(1+long),-.088-r0*long*.8]],[r0*.46,r0*.27,r0*.05],level?4:6,0,0,0,q.bark|TRUNK,[.9,.85,.8],1,11)
   }
  }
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
  const share=shares(q),spread=spreads(q)[level],count=share[level]*leaves.length,kept=share[Math.min(2,level+1)]*leaves.length
  for(let i=0;i<count;i++){
   const c=leaves[i],mat=q.leaf|LEAF,phase=c.turn,strips=c.strip,keep=i<kept?1:0
   const light=p=>{const d=inside(p);return (c.ao||1)*mix(giant?.58:.36,1,ease(.25,1.02,d))*mix(.72,1,ease(centre[2]-size[2],centre[2]+size[2]*.3,p[2]))}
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
 function paintLeaves(size,only){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size
  const pen=canvas.getContext('2d',{willReadFrequently:true}),layers=[]
  const ink=(b,h)=>`rgb(${Math.round(255*sat(b))},${Math.round(255*sat(h))},0)`
  // No line may be thinner than a pixel of its picture, or it falls apart
  // into specks. A small picture has fewer shoots instead.
  const thin=1.1/size
  for(let id=0;id<LEAF_KINDS;id++){
   if(only!=null&&id!==only)continue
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
   else if(id===Leaf.twigs){
    // What is left of a spray when its leaves are down. Shoots leave a stem
    // on alternate sides, and each has shoots of its own.
    let count=0
    const shoot=(x,y,a,long,w,depth)=>{
     const own=count++,least=depth>1?0:depth?own%2?32:64:[128,256,512][own%3];let from=[x,y];const n=depth?6:3
     for(let i=1;i<=n;i++){
      a+=(r()-.5)*.30;const to=[from[0]+Math.cos(a)*long/n,from[1]+Math.sin(a)*long/n];if(Math.abs(to[0])>.485||to[1]>.985||to[1]<0)return
      pen.strokeStyle=ink(within(.35,.8)+.12*(1-depth/2),.3);pen.lineWidth=Math.max(thin,w*(1-.6*i/n));pen.beginPath();pen.moveTo(...from);pen.lineTo(...to);if(size>=least)pen.stroke()
      if(depth)for(const side of depth>1?[-1,1]:[i%2?1:-1])shoot(...to,a+side*within(.45,.95),long*within(.42,.62)*(1-.45*i/n),w*.62,depth-1)
      from=to
     }
    }
    shoot(0,0,Math.PI/2,.86,.021,2);shoot(-.02,.03,Math.PI/2+.62,.52,.014,1);shoot(.02,.03,Math.PI/2-.62,.52,.014,1)
   }
   else if(id===Leaf.switches){for(let i=0;i<9;i++){const x=within(-.43,.43),end=Math.max(-.47,Math.min(.47,x+.34*(r()-.5))),long=within(.5,.99);pen.strokeStyle=ink(within(.4,.85),.3);pen.lineWidth=Math.max(thin,within(.009,.019));pen.beginPath();pen.moveTo(x*.3,0);pen.bezierCurveTo(x*.9,long*.25,x+.2*(r()-.5),long*.65,end,long);if(size>=[0,64,128,0,64,64,32,32,128][i])pen.stroke()}}
   else if(id===Leaf.fern){
    // Pairs of leaflets, long at the foot and short at the tip, each toothed.
    stem([0,0],[0,.985],.018)
    for(let i=0;i<30;i++)for(const s of [-1,1]){
     const t=mix(.09,.975,Math.pow(i/29,.92)),l=.49*Math.pow(1-t,.62)*mix(.55,1,sat(t*5))*within(.93,1.04)+.012,a=Math.PI/2-s*mix(1.38,1.0,t),n=Math.max(3,Math.round(l*38)),dx=Math.cos(a),dy=Math.sin(a)
     for(let k=0;k<n;k++)for(const e of [-1,1]){const v=(k+.3)/n,w=.030*(1-v*.85)*mix(1,.6,t)+.006;blade(dx*l*v,t+dy*l*v,a+e*.95,w*1.35,w*.95,'oval')}
     blade(dx*l*.8,t+dy*l*.8,a,l*.22,.016,'oval')
    }
   }
   else if(id===Leaf.berry){
    leafy(12,.135,.088,'oval',3)
    // Green and blue together mark what a bush bears. The engine sets its colour.
    for(let i=0;i<8;i++){const x=within(-.33,.33),y=within(.25,.88);for(let k=0;k<3;k++){const u=x+within(-.032,.032),v=y+within(-.032,.032),w=within(.017,.023);pen.fillStyle='rgb(150,255,255)';pen.beginPath();pen.arc(u,v,w,0,TAU);pen.fill();pen.fillStyle='rgb(255,255,255)';pen.beginPath();pen.arc(u-w*.3,v+w*.35,w*.34,0,TAU);pen.fill()}}
   }
   else if(id===Leaf.box)leafy(17,.092,.062,'round',4)
   else if(id===Leaf.juniper){
    // Feathers: thin side shoots, each covered in scales no longer than a tooth.
    stem([0,0],[0,.9],.012)
    for(let i=0;i<17;i++){
     const t=.10+.80*i/16,sd=i%2?1:-1,l=.46*Math.pow(1-t,.55)*within(.75,1.05)+.06,a=Math.PI/2-sd*within(.62,.92)*(1-.45*t),dx=Math.cos(a),dy=Math.sin(a),n=Math.ceil(l*42)
     stem([0,t],[dx*l,t+dy*l],.007)
     for(let k=0;k<n;k++)for(const e of [-1,1]){const v=(k+.5)/n;blade(dx*l*v,t+dy*l*v,a+e*.62,.042*(1-.35*v),.017,'oval')}
     blade(dx*l*.94,t+dy*l*.94,a,.04,.018,'oval')
    }
    blade(0,.88,Math.PI/2,.09,.024,'oval')
   }
   else if(id===Leaf.sage)leafy(15,.150,.030,'oval',4)
   else if(id===Leaf.blossom){
    leafy(11,.150,.082,'oval',3)
    for(let i=0;i<11;i++){
     const x=within(-.36,.36),y=within(.18,.90),w=within(.036,.054),turn=r()*TAU
     for(let k=0;k<5;k++){const a=turn+k*TAU/5;pen.fillStyle=`rgb(${Math.round(within(175,250))},255,255)`;pen.beginPath();pen.ellipse(x+Math.cos(a)*w*.55,y+Math.sin(a)*w*.55,w*.56,w*.40,a,0,TAU);pen.fill()}
     pen.fillStyle='rgb(110,255,255)';pen.beginPath();pen.arc(x,y,w*.22,0,TAU);pen.fill()
    }
   }
   layers.push(pen.getImageData(0,0,size,size).data)
  }
  return layers
 }
 // Bare twigs are drawn afresh for each size. Averages of lines are specks.
 function drawn(id,size){
  const levels=[];for(let s=size;s>=16;s>>=1)levels.push(paintLeaves(s,id)[0])
  const sum=[0,0,0];let n=0;for(let i=0;i<levels[0].length;i+=4)if(levels[0][i+3]>200){for(let k=0;k<3;k++)sum[k]+=levels[0][i+k];n++}
  for(const d of levels)for(let i=0;i<d.length;i+=4)if(d[i+3]<8){for(let k=0;k<3;k++)d[i+k]=sum[k]/n}
  return levels.concat(shrink(levels.pop(),16))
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
 // slope of the surface, alpha a second tone: moss, scars and lenticels. The
 // graphics card paints it once at the start, the same on every computer.
 const barkPaint=`
  uniform int kind;uniform sampler2D draft;in vec2 uv;out vec4 pixel;
  float hash(ivec2 p,int k){uint n=uint(p.x)*374761393u^uint(p.y)*668265263u^uint(k)*2147483647u;n=(n^(n>>13u))*1274126177u;n=(n^(n>>15u))*2246822519u;return float((n^(n>>16u))>>8u)/16777216.;}
  ivec2 wrap(ivec2 p,ivec2 size){return ((p%size)+size)%size;}
  float noise(vec2 p,ivec2 size,int k){
   p*=vec2(size);ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(wrap(i,size),k),hash(wrap(i+ivec2(1,0),size),k),f.x),mix(hash(wrap(i+ivec2(0,1),size),k),hash(wrap(i+1,size),k),f.x),f.y);
  }
  // Distance to the seam between two cells, and the cell's own number.
  vec3 cells(vec2 p,ivec2 size,float squash,int k){
   p*=vec2(size);ivec2 at=ivec2(floor(p));float one=9.,two=9.;ivec2 own=at;vec2 off=vec2(0.);
   for(int j=-2;j<=2;j++)for(int i=-1;i<=1;i++){
    ivec2 c=at+ivec2(i,j),w=wrap(c,size);vec2 q=vec2(c)+.12+.76*vec2(hash(w,k),hash(w,k+1))-p;float d=length(q*vec2(1.,squash));
    if(d<one){two=one;one=d;own=w;off=q;}else if(d<two)two=d;
   }
   return vec3(two-one,hash(own,k+2),off.y);
  }
  // Height and second tone.
  vec2 bark(vec2 p){
   float grit=noise(p,ivec2(56,44),3),fine=noise(p,ivec2(150,120),2);
   vec2 bend=vec2(noise(p,ivec2(4,3),1),noise(p,ivec2(5,4),4))-.5,rough=vec2(noise(p,ivec2(22,30),5),noise(p,ivec2(26,34),6))-.5;
   if(kind==0){
    // Long ragged ridges, broken into thin flakes that lie over each other.
    vec2 q=p+.10*bend+rough*vec2(.030,.022);
    vec3 ridge=cells(q,ivec2(8,3),.45,20),flake=cells(q+.02*rough.yx,ivec2(15,17),.8,30),chip=cells(q+.3,ivec2(31,41),.7,40);
    float deep=smoothstep(.0,.30+.25*noise(p,ivec2(9,7),7),ridge.x);
    float lift=.5+.5*flake.y+.35*clamp(flake.z,-.5,.5);
    float h=deep*(.44+.30*lift*smoothstep(0.,.16,flake.x)+.13*chip.y*smoothstep(0.,.2,chip.x))+.13*fine+.10*grit;
    return vec2(h+.10,clamp(.28+.34*flake.y+.22*ridge.y+.3*(grit-.5)-.25*(1.-deep),0.,1.));
   }
   if(kind==1){
    // Ridges that part and meet again around long hollows.
    vec2 q=p+vec2(.13,.05)*bend+rough*vec2(.020,.030);
    vec3 long_=cells(q,ivec2(10,2),.40,50),split=cells(q+.37,ivec2(17,7),.42,60);
    float deep=smoothstep(.02,.52,long_.x),crack=smoothstep(0.,.17,split.x);
    float grain=noise(q,ivec2(84,7),8);
    float h=.10+deep*(.50+.20*crack+.10*long_.y)+.17*grain*(.4+.6*deep)+.09*fine+.07*grit;
    return vec2(h,noise(p,ivec2(4,4),10)*.7+.3*noise(p,ivec2(19,17),9));
   }
   if(kind==2){
    // White paper skin with thin breathing slits and a few old scars.
    float slit=0.;
    for(int s=0;s<3;s++){
     ivec2 size=s==0?ivec2(5,19):s==1?ivec2(9,41):ivec2(17,73);vec2 g=(p+.012*vec2(0.,noise(p,ivec2(7,3),12+s)))*vec2(size);ivec2 at=ivec2(floor(g));
     for(int i=-1;i<=1;i++){
      ivec2 c=at+ivec2(i,0),w=wrap(c,size);float r=hash(w,70+s);if(r>(s==0?.24:.30))continue;
      vec2 d=g-vec2(c)-vec2(hash(w,80+s),.35+.3*hash(w,90+s));float wide=.25+.6*hash(w,100+s);
      float thick=(s==0?.17:.24)*(.5+.5*hash(w,110+s))*(.75+.5*noise(p,ivec2(90,30),13));
      slit=max(slit,(1.-smoothstep(thick*.55,thick,abs(d.y)+thick*.9*pow(abs(d.x)/wide,3.)))*(s==0?1.:s==1?.8:.5));
     }
    }
    // Scars under lost branches are dark, rough and wider than tall.
    vec2 size=vec2(2.,3.),g=p*size;ivec2 at=ivec2(floor(g));float scar=0.;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 c=at+ivec2(i,j),w=wrap(c,ivec2(size));if(hash(w,120)>.34)continue;vec2 d=(g-vec2(c)-.3-.4*vec2(hash(w,121),hash(w,122)))/vec2(.30,.13)+rough*1.3;d.y+=.55*abs(d.x);scar=max(scar,1.-smoothstep(.55,1.,length(d)+.5*(grit-.5)));}
    float peel=noise(p+.02*bend,ivec2(3,46),14),paper=noise(p,ivec2(3,5),15);
    float h=.80+.10*peel+.05*fine+.06*paper-.30*slit-.42*scar;
    return vec2(h,clamp(max(slit*.92,scar)+.10*smoothstep(.62,.9,peel)+.10*smoothstep(.5,.9,paper),0.,1.));
   }
   if(kind==3){float s=fract(p.y*14.+.35*noise(p,ivec2(8,14),14)+.25*rough.y);return vec2(.40+.42*smoothstep(0.,.7,s)*smoothstep(1.,.86,s)+.12*noise(p,ivec2(80,14),16)+.12*fine,grit);}
   if(kind==4){float s=abs(2.*fract(p.x*4.)-1.);return vec2(.35+.6*sqrt(1.-s*s*.9)+.05*fine,smoothstep(.86,.97,1.-s)*step(fract(p.y*18.),.35));}
   if(kind==5){
    // Soft fibres that peel in strips.
    vec2 q=p+vec2(.12,.04)*bend+rough*vec2(.012,.02);
    vec3 strip=cells(q,ivec2(13,3),.40,130);float split=smoothstep(0.,.40,strip.x);
    float fibre=noise(q,ivec2(48,5),15),thread=noise(q,ivec2(110,9),16);
    return vec2(.14+split*(.36+.12*strip.y)+.26*fibre+.18*thread+.05*fine,clamp(.4*strip.y+.5*noise(p,ivec2(6,3),17),0.,1.));
   }
   // Beech stays smooth, with faint wrinkles and lichen.
   float fold=noise(p+.03*bend,ivec2(5,34),18),spot=noise(p,ivec2(9,11),19);
   return vec2(.78+.09*grit+.06*fine-.10*smoothstep(.66,.9,fold),.75*smoothstep(.52,.85,.6*noise(p,ivec2(4,4),19)+.4*spot));
  }
  void main(){
   // First the heights alone, then the slopes between them.
   if(kind>=0){vec2 h=bark(uv);float fine=clamp(h.x,0.,1.)*255.;pixel=vec4(floor(fine)/255.,fract(fine),h.y,1.);return;}
   ivec2 at=ivec2(gl_FragCoord.xy),size=textureSize(draft,0);
   #define high(o) dot(texelFetch(draft,wrap(at+o,size),0).rg,vec2(1.,1./255.))
   vec2 slope=vec2(high(ivec2(-1,0))-high(ivec2(1,0)),high(ivec2(0,-1))-high(ivec2(0,1)))*(kind==-3||kind==-7?3.:5.)*float(size.x)/512.;
   pixel=vec4(high(ivec2(0))*.86,.502+.498*clamp(slope,-1.,1.),texelFetch(draft,at,0).b);
  }`

 // How bark looks on every trunk and log. alpine.js wears it on cut wood too.
 const barkInk=sheet=>`
   vec3 barkInk(vec2 uv,vec2 dx,vec2 dy,float id,vec3 bark,inout vec3 n,vec3 up){
    vec4 t=textureGrad(${sheet},vec3(uv,id),dx,dy);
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

 // Shared by the models, the distant pictures and the shadows.
 const siting=blast=>blast+`
  layout(location=4) in vec4 siteA; // place, height
  layout(location=5) in vec4 siteB; // leaf colour, turn
  layout(location=6) in vec4 siteC; // width, girth, reach, kind
  layout(location=7) in vec4 siteD; // snow, leaves, bark colour, shape
  uniform vec2 corner;uniform float eastRatio,cameraZ;
  uniform vec4 wind; // direction, strength, time
  vec3 stem(){return vec3((corner+siteA.xy)*vec2(eastRatio,1.),siteA.z-cameraZ);}
  // Pictures exist in four states: in leaf, half shed, bare twigs, dead wood.
  bool bare(float id){return abs(id-12.5)<.9;}
  bool bushy(){return siteC.w>15.5&&siteC.w<31.5;}
  int state(float leaves){return leaves<0.?3:leaves<.25?2:leaves<.75?1:0;}
  float worn(float leaves){return leaves<0.?leaves:leaves<.25?0.:leaves<.75?.5:1.;}
  // A tree that something pressed down lies with its top the way it is turned.
  // Its slope shares a slot with the snow (lay in source/stand.h).
  bool lies(){return siteD.x>=4.;}
  float slot(){return mod(siteD.x-4.,64.);}
  float snowed(){return lies()?floor(slot()*.5)/15.:siteD.x;}
  // One that a blast has only just thrown over stands until the front gets
  // there: 0 upright, 1 on the ground. Two rows per blast: place, height of the
  // burst and size of the crater, then its age.
  uniform int blows;uniform vec4 blow[16];
  float down(){
   if(siteD.x<68.||blows==0)return 1.;
   float t=-1e9;vec3 foot=stem();
   for(int i=0;i<blows;i++){vec4 b=blow[2*i];float d=length(vec3(foot.xy-b.xy,b.z));if(d<8.4*b.w)t=max(t,blow[2*i+1].x-d/343.);}
   if(t<-1e8)return 1.;
   t=clamp((t-.5*fract(siteB.w*7.))/(1.1+.035*siteA.w),0.,1.);return t*t*(.8+.2*t);
  }
  // The slope of its trunk: against the land at rest, steeper on the way down.
  float slant(float fell){float v=slot(),e=((v-2.*floor(v*.5))/1.9-.5)*3.;return fell<1.?tan(mix(1.5,atan(e),fell)):e;}
  vec3 laid(vec3 v,vec2 d,float e){float l=inversesqrt(1.+e*e),a=dot(v.xy,d);return vec3(v.xy+d*(a*(e*l-1.)+v.z*l),v.z*e*l-a*l);}
  float gust(vec2 at){return .82+.18*sin(wind.w*1.3+at.x*.021+at.y*.017+siteB.w)*sin(wind.w*.47+at.y*.031);}
  // The whole trunk leans with the wind, more towards the top. It holds that
  // lean and gusts only add to it, so a crown 200 m off shows where the wind
  // goes and how hard it blows. A bare dead trunk catches little of it. Up
  // close a tree stands nearly straight, as the one the axe marks does.
  float sail(){return wind.z*(.09+.04*min(wind.z,1.2))*(siteD.y<0.?.35:1.)*mix(.4,1.,smoothstep(5.,32.,length(stem().xy)));}
  // A blast throws it over, each tree a little stiffer or softer.
  vec3 lean(float up){
   vec3 way=vec3(wind.xy*sail()*siteA.w*up*up*gust(siteA.xy),0.);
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
  uniform vec4 stemShape; // lean, top, radius at the soil
  uniform bool posed;
  uniform vec4 pivot,direction,shift; // sine, cosine, trim
  uniform vec3 fallen; // state, ground below the crown and below the foot
  bool leafMat(){return (trait.w&128u)!=0u;}
  uniform float settle; // size below which a tree wears just what its picture wears
  // A spray loses its leaves at its own moment of the autumn and stays as twigs.
  // Above zero it still has leaves, and near zero it is about to lose them.
  float leafed(){
   if(!leafMat()||siteD.y>=1.)return 1.;
   float own=float((trait.y*167u+trait.z*59u)&255u)/255.,have=siteD.y;
   if(settle>0.)have=mix(worn(have),have,smoothstep(settle,settle*2.4,siteA.w*morph.z/length(stem()+vec3(0.,0.,siteA.w*.5))));
   return have-own;
  }
  bool twiggy(){return leafed()<=0.;}
  uint sticks(){return 128u|((trait.w&31u)==7u?13u:12u);}
  uint dress(){return twiggy()?sticks():trait.w;}
  bool dropped(){
   if(leafMat()&&siteD.y<0.)return true;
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
   if(!posed&&lies()){
    // Branches are crushed against the slope, and the trunk rests on it.
    vec2 d=vec2(c,s);float fell=down(),e=slant(fell),thick=stemShape.z*siteC.y*h;
    p=laid(p,d,e);n=laid(n,d,e);
    float soil=dot(p.xy,d)*e,over=p.z-soil,rests=soil+(trunk?over+.7*thick:over*(over>0.?.3:.06)+.4*thick);
    p.z=fell<1.?mix(p.z,rests,smoothstep(.75,1.,fell)):rests;
   }else if(!posed||fallen.x<.5){
    p+=lean(up);
    float t=wind.w,power=.25+wind.z;
    p+=h*flex*flex*.0075*power*vec3(sin(t*1.9+phase+up*5.),cos(t*1.6+phase*1.3),.7*sin(t*2.3+phase*.7));
    if(leafMat())p+=n*.045*power*flex*sin(t*(5.+3.*fract(phase*3.7))+phase*7.);
   }
   // A bush gives way to whoever walks through it.
   if(bushy()&&settle>0.){
    vec3 b=stem()+p;float d=length(b.xy)+.001,push=(1.-smoothstep(.12,.85,d))*smoothstep(0.,.35,up)*(1.-smoothstep(.2,.9,b.z));
    p.xy+=b.xy/d*.42*push;p.z-=.22*h*push;
   }
   if(posed){
    if(fallen.x>1.5||p.z>pivot.z&&fallen.x>.5){
     vec3 r=p-pivot.xyz;float t=dot(r,direction.xyz);
     p+=shift.xyz+direction.xyz*(t*(direction.w-1.)+r.z*pivot.w)+vec3(0.,0.,r.z*(direction.w-1.)-t*pivot.w);
     float m=dot(n,direction.xyz);
     n+=direction.xyz*(m*(direction.w-1.)+n.z*pivot.w)+vec3(0.,0.,n.z*(direction.w-1.)-m*pivot.w);
    }
    // Branches of a tree that lies down press flat against the ground.
    if(fallen.x>1.5){float run=clamp(dot(p-pivot.xyz-shift.xyz,direction.xyz)/max(1.,.7*h),0.,1.4),low=mix(fallen.z,fallen.y,run)+.05;if(p.z<low)p.z=low+.12*(p.z-low);}
   }
  }
 `
 const weaving=`
  uniform highp sampler2DArray leaves,barks;
  bool bare_(float id){return abs(id-12.5)<.9;}float weave(vec2 q){return fract(52.9829189*fract(dot(floor(q),vec2(.06711056,.00583715))));}
  // Light and dark within a spray. The fewer pixels it covers the calmer it is,
  // or the crown turns to grain. The average stays the same.
  float leafLight(float r,float tone,vec2 uv){
   float k=mix(.56,.92,smoothstep(40.,260.,1./max(1e-5,length(fwidth(uv)))));
   return (.993+.86*k*(r-.62))*(1.+.40*k*(tone-.5));
  }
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
  // Leaves are a little deeper in colour than the flat tint of their kind.
  vec3 rich(vec3 leaf){return max(vec3(0.),mix(vec3(dot(leaf,vec3(.3,.55,.15))),leaf,.91));}
  vec3 lit(vec3 col,vec3 n,float shade,float open,float through,vec3 glow){
   float face=dot(n,sun),k=clamp(face*.78+.2+n.z*.18,0.,1.);
   k=mix(k,max(k,.62-.28*face),through);
   k*=1.-shade;
   vec3 light=(col*(mix(vec3(.50,.60,.73),vec3(.53,.63,.68),through)*open+k*vec3(.71,.57,.38)*mix(1.,open,.45))+vec3(.012,.018,.028)*open)*ambient;
   return light+col*glow;
  }
  vec4 finish(vec3 light,vec2 mist){
   vec3 over=max(light-.76,vec3(0.));light=min(light,vec3(.76))+.24*over/(.24+over);
   return vec4(mix(light,haze*ambient,mist.x),1.)*mist.y;
  }
  // Young wood is darker and browner than the bark of the trunk, also on a
  // white birch. A few last leaves lend their colour to the whole crown.
  vec3 twigs(vec3 bark,vec3 leaf,float leaves){return mix(mix(bark*.80,vec3(.35,.275,.23),.62),leaf*.8,clamp(leaves,0.,.25));}
  vec3 tint(float code){int c=int(code+.5);return vec3(c&255,(c>>8)&255,c>>16)/255.;}
 `
 const barkCode=`
  uvec4 v=trait;`

 // Where the middle of a tree the engine poses is now, beside its root. One that lies or is
 // carried can be far from where it grew. The same sum as in `pose`.
 function middle(c,o){
  const half=c[o+3]*.5,[a,b,d]=c.subarray(o+16,o+19),sine=c[o+19],dir=c.subarray(o+20,o+22),cosine=c[o+23]
  if(c[o+28]<.5||c[o+28]<1.5&&half<=d)return [0,0,half]
  const z=half-d,along=-a*dir[0]-b*dir[1],go=along*(cosine-1)+z*sine
  return [c[o+24]+dir[0]*go,c[o+25]+dir[1]*go,c[o+26]+half+z*(cosine-1)-along*sine]
 }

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
   out float cast_;out vec3 ray,normal_,leaf_;out vec2 uv_;out float shade_,size_,snow_,tone_,open_;flat out uint mat_;flat out vec3 bark_,twig_,fruit_;flat out float full_,few_,clear_;
   void main(){
    vec3 p,n;pose(p,n);vec3 base=stem();fruit_=bushy()&&siteC.y>0.?tint(siteC.y):vec3(-1.);
    p.x*=eastRatio;ray=base+p;normal_=n;uv_=uv/2048.;open_=facing.w;mat_=dress();snow_=snowed();
    size_=siteA.w*pixels/length(base+vec3(0.,0.,siteA.w*.5));
    tone_=float(trait.y)/255.;leaf_=siteB.rgb/255.;bark_=tint(siteD.z);glow_=fires(ray);
    if(siteD.y>=0.){vec3 fine=twigs(bark_,leaf_,siteD.y);twig_=fine;if(leafMat()){if(bare(float(mat_&31u)))leaf_=fine;}else bark_=mix(bark_,fine,smoothstep(.45,.75,float(trait.x)/255.));}mist_=mist(ray);
    // A whole limb goes bare at one moment. Its sprays follow one by one, and
    // each sheds tuft by tuft, so a limb never changes at a stroke.
    full_=leafMat()&&siteD.y<1.?clamp((leafed()/.05+siteD.y)*1.5-.5-sin(dot(pos-part.xyz,vec3(97.,131.,83.)))*.5,0.,1.):1.;
    // In a crown that is nearly bare, single leaves are left on a spray.
    few_=leafMat()&&siteD.y<1.?mix(.50,1.5,smoothstep(.12,.6,siteD.y)):9.;
    // A trunk that the lens stands in gives way, so that none is cut open.
    float girth=stemShape.z*siteC.y*siteA.w;
    clear_=!bushy()&&(trait.w&64u)!=0u&&base.z<0.&&base.z+siteA.w>0.?smoothstep(girth+.02,girth+.2,length(base.xy)):1.;
    // Leaves are small. A few looks at the shadow for each corner are enough.
    // The deeper a leaf sits behind others the darker it gets, not at one stroke.
    cast_=0.;
    if(leafMat()&&sunStrength>0.){
     vec3 off=.45*normalize(cross(sun,vec3(.3,.8,.1)));
     cast_=.28*sunStrength*(sunShade(ray+sun*.45,vec2(0.))+sunShade(ray+off+sun*1.1,vec2(0.))+sunShade(ray-off+sun*2.2,vec2(0.)));
    }
    vec3 v=transpose(axes)*ray;
    gl_Position=dropped()?vec4(2.,2.,2.,1.):vec4(v.xy*focal,.1-v.z,v.z);
    if(rimStep.x>0.){float a=float(gl_InstanceID)*.7853982;gl_Position.xy+=vec2(cos(a),sin(a))*rimStep*gl_Position.w;}
   }`
  const surface=`
   // Colour, opacity and normal of leaf or bark at this pixel.
   vec4 leafInk(vec2 uv,float id,vec3 leaf,float tone,vec3 fruit){
    vec4 t=texture(leaves,vec3(uv,id));
    if(bare_(id))return vec4(leaf*(.50+.80*t.r)*(.82+.36*tone),t.a);
    leaf=rich(leaf);
    vec3 c=leaf*leafLight(t.r,tone,uv);
    float grown=smoothstep(.45,.85,t.g*t.b);
    c=mix(c,c*vec3(1.30,1.12,.62),(t.g-.3)*.55*(1.-grown));
    c=mix(c,vec3(.36,.29,.20)*(.5+t.r),t.b*.85*(1.-grown));
    if(fruit.r>=0.)c=mix(c,fruit*(.40+.72*t.r),grown);
    return vec4(c,t.a);
   }
   ${barkInk('barks')}`
  const mesh=make(meshVertex,`
   precision highp int;
   in float cast_;in vec3 ray,normal_,leaf_;in vec2 uv_;in float shade_,size_,snow_,tone_,open_;in vec3 glow_;in vec2 mist_;flat in uint mat_;flat in vec3 bark_,twig_,fruit_;flat in float full_,few_,clear_;
   uniform vec2 range;uniform vec4 rimInk;uniform bool samples;
   ${weaving}${lighting}${shadowMaps.shader}${surface}
   out vec4 pixel;
   // Fixed to the leaves, so nothing crawls over them as the view moves.
   float tuft(vec2 uv){vec2 q=floor(uv*9.+.35*sin(uv.yx*31.));return fract(sin(dot(q,vec2(12.99,78.23)))*437.58)*.998+.001;}
   // One leaf in each cell of a spray, for the last ones that hang on.
   float lastLeaf(vec2 uv){
    vec2 q=uv*11.+.35*sin(uv.yx*31.),own=floor(q);vec3 luck=fract(sin(dot(own,vec2(39.35,11.14))+vec3(0.,1.7,4.1))*437.58);
    vec2 d=fract(q)-.5-.34*(luck.yz-.5);float a=6.283*luck.x,large=.55+.55*luck.y;
    d=vec2(cos(a)*d.x+sin(a)*d.y,cos(a)*d.y-sin(a)*d.x);
    return length(d*vec2(1.,1.5+d.x))/large+(luck.z<.3?.4:0.);
   }
   void main(){
    bool leafy=(mat_&128u)!=0u;float id=float(mat_&31u),w=leafy?fract(tuft(uv_)+tone_*7.3):.5;
    // Everything that can remove this pixel lowers one number, and a single
    // discard ends the shader. An Apple chip no longer works out the
    // neighbours of a pixel after a discard or behind a skipped "or", so
    // what is taken from them (dFdx, and texture without a level) turns
    // into noise there: twigs fell apart into specks.
    // Leaves come and go tuft by tuft, wood all at once. Dots would look like
    // grain. The picture is there before the first ones leave.
    float keep=smoothstep(range.x,range.x*1.14,size_)-w;
    if(clear_<1.)keep=min(keep,clear_-weave(gl_FragCoord.xy));
    vec3 n=normalize(normal_),col;float through=0.;
    if(leafy){
     vec3 ink=leaf_;
     if(!bare_(id)&&(tuft(uv_)>=full_||lastLeaf(uv_)>=few_)){id=id>6.5&&id<7.5?13.:12.;ink=twig_;}
     vec4 c=leafInk(uv_,id,ink,tone_,fruit_);
     // A flat spray seen along its edge would look like a blade.
     float edge=abs(dot(normalize(cross(dFdx(ray),dFdy(ray))),normalize(ray)));
     // Leaves right in front of the eyes give way.
     keep=min(min(keep,c.a-.42),min(smoothstep(.35,1.5,length(ray))-w,edge-(id<3.?.03+.09*w:.09+.17*w)));
     col=c.rgb;through=bare_(id)?.3:.75;
    }else if((mat_&32u)!=0u){
     // Splintered wood in the middle, earth and bark around it.
     float r=length(uv_),ragged=sin(atan(uv_.y,uv_.x)*9.+3.*sin(uv_.x*7.))*.07;
     col=mix(mix(vec3(.60,.42,.25),vec3(.74,.55,.34),.5+.5*sin(r*34.+uv_.x*5.)),vec3(.20,.145,.10)*(.85+.3*sin(uv_.x*23.)*sin(uv_.y*19.)),smoothstep(.52,.66,r+ragged));
    }else col=barkInk(uv_,dFdx(uv_),dFdy(uv_),id,bark_,n,vec3(0.,0.,1.))*mix(.22,1.,smoothstep(.04,.26,open_)); // charcoal in a burnt hollow
    if(keep<=0.)discard;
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
   uniform mat3 axes;uniform vec2 focal;uniform float pixels,scale,switchAt,grown;uniform vec4 layers[64],extents[64];
   flat out vec3 leaf_,right_,up_,front_,glow_;flat out vec2 mist_;out vec2 at_;flat out float size_,snow_,shade_,near_;flat out vec4 frame;flat out float layer_,through_,solid_;flat out vec4 jewel_;flat out vec3 bark_;flat out vec2 mixing;
   ${lighting}${shadowMaps.shader}
   void main(){
    vec3 base=stem();float h=siteA.w,d=length(base+vec3(0.,0.,h*.5));
    size_=h*pixels/d;
    float flat_=bushy()?length(base):length(base.xy),end=siteC.z*scale;
    near_=grown*(1.-smoothstep(end*.80,end,flat_));
    // Out of range, still a model, or outside the view: nothing to work out.
    vec3 eye=transpose(axes)*(base+vec3(0.,0.,h*.5));float room=h*1.1;
    gl_Position=vec4(2.,2.,2.,1.);
    if(near_<=0.||size_>switchAt*1.3||eye.z<-room||abs(eye.x)*focal.x>eye.z+room*(1.+focal.x)||abs(eye.y)*focal.y>eye.z+room*(1.+focal.y))return;
    float young=siteD.w>=2.?1.:0.;
    int model=(int(siteC.w)&15)*4+(young>.5?3:int(fract(siteD.w)*3.));
    vec4 e=extents[model],ext=e;
    // Seen from which side, and how steeply?
    vec3 to=-(base+vec3(0.,0.,h*e.z))/max(.001,length(base+vec3(0.,0.,h*e.z)));
    float az=(atan(to.y,to.x)-siteB.w)/6.2831853*8.,climb=clamp(asin(clamp(to.z,0.,1.))/.6981317,0.,1.95);
    float a=floor(az),b=floor(climb);
    frame=vec4(mod(a,8.),mod(a+1.,8.),b,b+1.);
    mixing=vec2(smoothstep(.15,.85,az-a),smoothstep(.25,.75,climb-b));
    vec3 right=normalize(vec3(-to.y,to.x,0.)+vec3(1e-5,0.,0.)),up=cross(to,right);
    float high=e.y*length(to.xy)+e.x*siteC.x*max(0.,to.z);
    at_=at;
    vec3 p=vec3(0.,0.,h*e.z)+right*at.x*e.x*siteC.x*h+up*at.y*high*h;
    p+=lean(clamp(p.z/h,0.,1.));p.x*=eastRatio;
    if(lies()){
     // The side view of the tree, turned about the trunk to face the eye.
     vec2 d=vec2(cos(siteB.w),sin(siteB.w));float fell=down(),e=slant(fell);vec3 along=laid(vec3(0.,0.,1.),d,e),low=laid(vec3(d,0.),d,e),side=vec3(-d.y,d.x,0.);
     to=-normalize(base+along*h*ext.z);right=normalize(cross(along,to)+side*1e-4);up=along;to=cross(right,up);
     az=atan(dot(to,side),dot(to,low))/6.2831853*8.;a=floor(az);frame=vec4(mod(a,8.),mod(a+1.,8.),0.,0.);mixing=vec2(smoothstep(.15,.85,az-a),0.);
     float wide=ext.x*siteC.x*h,flat2=mix(1.,.3,abs(right.z));
     p=along*(h*ext.z+at.y*ext.y*h)+right*at.x*wide*flat2;p.z+=fell*(.03*h+abs(right.z)*wide*.26);p.x*=eastRatio;
    }
    vec3 ray=base+p,heart=base+vec3(0.,0.,h*.5);glow_=fires(heart);mist_=mist(heart);right_=right;up_=up;front_=to;
    leaf_=siteB.rgb/255.;bark_=tint(siteD.z);snow_=snowed();
    int wear=state(siteD.y);layer_=layers[model][wear];if(layer_<0.)return;
    through_=wear==2?.3:.75;if(wear==2)leaf_=twigs(bark_,leaf_,siteD.y);
    else leaf_=rich(leaf_)*vec3(1.033,1.013,.958);
    jewel_=bushy()&&siteC.y>0.?vec4(tint(siteC.y),siteC.w>21.5?.17:.07):vec4(0.);
    solid_=wear==2?.52:.36;
    shade_=sunStrength>0.?.84*sunStrength*sunShade(base+vec3(0.,0.,h*.62)+sun*h*.34,vec2(0.)):0.;
    vec3 v=transpose(axes)*ray;
    gl_Position=vec4(v.xy*focal,.1-v.z,v.z);
   }`,`
   precision highp int;
   flat in vec3 leaf_,right_,up_,front_,glow_;flat in vec2 mist_;in vec2 at_;flat in float size_,snow_,shade_,near_;flat in vec4 frame;flat in float layer_,through_,solid_;flat in vec4 jewel_;flat in vec3 bark_;flat in vec2 mixing;
   uniform float switchAt;uniform highp sampler2DArray cards;
   ${weaving}${lighting}
   out vec4 pixel;
   vec4 look(float way,float tier,float layer,vec2 dx,vec2 dy){
    vec2 q=(vec2(way,tier)+clamp(at_*.5+.5,.004,.996))/vec2(8.,3.);
    return textureGrad(cards,vec3(q,layer),dx,dy);
   }
   // Small trees take one of the neighbouring pictures for each lump. That
   // costs a quarter, and no eye can tell it from the blend.
   vec4 pick(float layer,float w){
    vec2 k=.5/vec2(8.,3.);
    return look(fract(w*7.3)<mixing.x?frame.y:frame.x,fract(w*13.7)<mixing.y?frame.w:frame.z,layer,dFdx(at_)*k,dFdy(at_)*k);
   }
   vec4 view(float layer){
    vec2 k=.5/vec2(8.,3.),dx=dFdx(at_)*k,dy=dFdy(at_)*k;
    vec4 low=mix(look(frame.x,frame.z,layer,dx,dy),look(frame.y,frame.z,layer,dx,dy),mixing.x);
    if(mixing.y<.01)return low;
    return mix(low,mix(look(frame.x,frame.w,layer,dx,dy),look(frame.y,frame.w,layer,dx,dy),mixing.x),mixing.y);
   }
   void main(){
    // Lumps of the crown, never single pixels, come and go.
    vec2 lump=floor(at_*13.+.4*sin(at_.yx*17.));
    float w=fract(sin(dot(lump,vec2(12.99,78.23)))*437.58)*.998+.001;
    float keep=min(w-smoothstep(switchAt*1.12,switchAt*1.28,size_),near_-w-1e-5);
    vec4 t=size_<64.?pick(layer_,w):view(layer_);
    // Twigs are finer than a pixel of the picture. The edge that keeps their
    // crown as full as the model depends on the size, and on the side they show.
    keep=min(keep,t.a-(solid_>.5?mix(mix(.70,.60,smoothstep(36.,112.,size_)),mix(.36,.16,smoothstep(36.,112.,size_)),smoothstep(.15,.8,front_.z)):solid_));
    if(keep<0.)discard;
    // Undo the neutral backdrop of the photograph.
    vec3 q=clamp((t.rgb-vec3(.75,.5,.5)*(1.-t.a))/max(t.a,.05),0.,1.);
    bool wood=q.r<.5;float bright=max(0.,wood?.96-q.r*2.:q.r*2.-1.04);
    vec2 e=q.gb*2.-1.;vec3 n=normalize(right_*e.x+up_*e.y+front_*sqrt(max(.04,1.-dot(e,e))));
    vec3 col=(wood?bark_:leaf_)*1.5*bright;
    if(jewel_.a>0.&&!wood){
     // Flowers and berries are dots up close and a hint of colour far away.
     vec2 cell=at_*vec2(23.,19.),own=floor(cell)+layer_*7.;vec3 luck=fract(sin(own.x*vec3(12.99,39.35,73.16)+own.y*vec3(78.23,11.14,52.24))*43758.55);
     float dot_=step(luck.x,jewel_.a*1.7)*(1.-smoothstep(.30,.42,length(fract(cell)-.3-.4*luck.yz)));
     col=mix(col,jewel_.rgb*(.4+.6*bright),mix(jewel_.a*.7,dot_,smoothstep(34.,70.,size_)));
    }
    col=mix(col,vec3(.90,.93,.97),snow_*smoothstep(.0,.8,n.z*.7+.75*(bright*1.5-.62))*(wood?.6:.8));
    pixel=finish(lit(col,n,shade_,1.,wood?0.:through_,glow_),mist_);
   }`)
  // Pictures for the distance: brightness with a mark for wood or leaf, and
  // the direction the surface faces.
  const photo=make(`
   ${place}${posing}
   uniform vec3 right,up,front;uniform vec4 frame; // half width, half height, middle
   out vec2 uv_;out vec3 normal_;uniform float base_; // where the crown of a broad tree begins, or 9
   out float open_,tone_,fine_,high_;flat out float crown_;flat out uint mat_;
   void main(){
    vec3 p,n;pose(p,n);p.z-=frame.z;
    uv_=uv/2048.;normal_=vec3(dot(n,right),dot(n,up),dot(n,front));open_=facing.w;tone_=float(trait.y)/255.;mat_=dress();
    // Twigs count as foliage, darker between leaves. Inside the crown even the trunk does.
    fine_=siteD.y<0.?0.:(mat_&128u)!=0u?(bare(float(mat_&31u))?1.:0.):smoothstep(.45,.75,float(trait.x)/255.);crown_=siteD.y==0.?1.:0.;high_=pos.z-base_;
    gl_Position=dropped()?vec4(2.,2.,2.,1.):vec4(dot(p,right)/frame.x,dot(p,up)/frame.y,dot(p,front)*.4,1.);
   }`,`
   precision highp int;
   in vec2 uv_;in vec3 normal_;in float open_,tone_,fine_,high_;flat in float crown_;flat in uint mat_;${weaving}
   uniform bool column; // a giant: all wood below its crown, all green above
   out vec4 pixel;
   void main(){
    bool leafy=(mat_&128u)!=0u;vec4 t=leafy?texture(leaves,vec3(uv_,float(mat_&31u))):vec4(texture(barks,vec3(uv_,float(mat_&31u))).r,0.,0.,1.);
    // The same brightness as the model has here, with the shade inside the crown.
    float light=leafLight(t.r,tone_,uv_);
    if(t.a<.42)discard;
    float b=(leafy?light:.42+.86*t.r)*pow(mix(.42,1.,open_),.75);
    if(fine_>.5){b=(.50+.80*t.r)*(.82+.36*tone_)*pow(mix(.42,1.,open_),.75);leafy=true;if(crown_<.5)b*=.5;}
    else if(!leafy&&high_>0.){leafy=true;b*=column?.8:crown_>.5?1.2:.55;}
    else if(column&&high_<-.05)leafy=false;
    b/=1.5;
    // Wood counts down and foliage up, so what mixes between them is dark, never a spark.
    b=clamp(b,0.,1.);pixel=vec4(leafy?.52+.47*b:.48-.47*b,normalize(normal_).xy*.5+.5,1.);
   }`)
  const casting=`uniform vec3 origin;uniform vec2 slope,zoom;
   void put(vec3 p){vec3 d=p;gl_Position=vec4((d.xy-slope*d.z)*zoom.x,clamp(d.z*zoom.y,-1.,1.),1.);}`
  const caster=make(`
   ${place}${posing}${casting}
   out vec2 uv_;flat out uint mat_;
   void main(){vec3 p,n;pose(p,n);p.x*=eastRatio;uv_=uv/2048.;mat_=dress();put(stem()+p);if(dropped())gl_Position=vec4(2.,2.,2.,1.);}`,`
   precision highp int;in vec2 uv_;flat in uint mat_;${weaving}
   void main(){if((mat_&128u)!=0u&&texture(leaves,vec3(uv_,float(mat_&31u))).a<.42)discard;}`)
  const farCaster=make(`
   ${place}${casting}
   layout(location=0) in vec2 at;uniform float scale,reach_;uniform vec4 layers[64],extents[64];uniform vec3 toward;
   out vec2 at_;flat out float way,tier,layer;
   void main(){
    vec3 base=stem();float h=siteA.w;int model=(int(siteC.w)&15)*4+(siteD.w>=2.?3:int(fract(siteD.w)*3.));vec4 e=extents[model];
    way=mod(floor((atan(toward.y,toward.x)-siteB.w)/6.2831853*8.+.5),8.);
    layer=layers[model][state(siteD.y)];at_=at;
    // The picture stands square to the sun, seen the way the sun sees it.
    tier=min(2.,floor(asin(clamp(toward.z,0.,1.))/.6981317+.5));
    vec3 right=normalize(vec3(-toward.y,toward.x,0.)+vec3(1e-5,0.,0.)),up=cross(toward,right);
    vec3 p=vec3(0.,0.,h*e.z)+right*at.x*e.x*siteC.x*h+up*at.y*h*(e.y*length(toward.xy)+e.x*siteC.x*toward.z);p.x*=eastRatio;
    put(base+p);if(layer<0.||lies()||length(base.xy)>reach_)gl_Position=vec4(2.,2.,2.,1.);
   }`,`
   in vec2 at_;flat in float way,tier,layer;uniform highp sampler2DArray cards;
   void main(){if(texture(cards,vec3((vec2(way,tier)+at_*.5+.5)/vec2(8.,3.),layer)).a<.3)discard;}`)

  const array=(unit,size,count,format,wrap)=>{
   const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D_ARRAY,t)
   gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.log2(size)+1,format,size,size,count)
   gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,wrap)
   return t
  }
  const sharp=gl.getExtension('EXT_texture_filter_anisotropic')
  const crisp=n=>{if(sharp)gl.texParameterf(gl.TEXTURE_2D_ARRAY,sharp.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(n,gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))}
  array(LEAVES,side,LEAF_KINDS,gl.RGBA8,gl.CLAMP_TO_EDGE);crisp(4)
  paintLeaves(side).forEach((data,i)=>(i===Leaf.twigs||i===Leaf.switches?drawn(i,side):shrink(data,side)).forEach((d,k)=>gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,k,0,0,i,side>>k,side>>k,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(d.buffer,d.byteOffset,d.length))))
  // Red is light and shade, which the eye follows more than the direction.
  const pack=globalThis.texturePack?.(gl)||null,care=[4,1,1,2]
  pack?.swap(gl.TEXTURE_2D_ARRAY,gl.getParameter(gl.TEXTURE_BINDING_2D_ARRAY),side,side,{unit:LEAVES,count:LEAF_KINDS,care})
  const grainSide=small?256:512,grain=array(BARK,grainSide,7+(globalThis.rocks?.layers||0),gl.RGBA8,gl.REPEAT);crisp(8)
  {
   const running=gl.getParameter(gl.CURRENT_PROGRAM),press=make('out vec2 uv;void main(){vec2 at=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);uv=at;gl_Position=vec4(2.*at-1.,0.,1.);}','precision highp int;'+barkPaint)
   const frame=gl.createFramebuffer(),blank=gl.createVertexArray();gl.bindVertexArray(blank);gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.viewport(0,0,grainSide,grainSide)
   const set=[gl.DEPTH_TEST,gl.BLEND,gl.CULL_FACE,gl.STENCIL_TEST,gl.SCISSOR_TEST].filter(k=>gl.isEnabled(k));set.forEach(k=>gl.disable(k));gl.useProgram(press.program)
   const draft=gl.createTexture();gl.activeTexture(gl.TEXTURE0+CARDS);gl.bindTexture(gl.TEXTURE_2D,draft);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,grainSide,grainSide)
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
   const sheet=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,sheet);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,draft,0)
   for(let i=0;i<7;i++){
    gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,sheet);gl.uniform1i(press.at('kind'),i);gl.drawArrays(gl.TRIANGLES,0,3)
    gl.bindTexture(gl.TEXTURE_2D,draft);gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,grain,0,i);gl.uniform1i(press.at('draft'),CARDS);gl.uniform1i(press.at('kind'),-1-i);gl.drawArrays(gl.TRIANGLES,0,3)
   }
   gl.bindTexture(gl.TEXTURE_2D,null);gl.deleteTexture(draft);gl.deleteFramebuffer(sheet)
   set.forEach(k=>gl.enable(k));gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindVertexArray(null);gl.deleteFramebuffer(frame);gl.deleteVertexArray(blank);gl.useProgram(running);gl.deleteProgram(press.program)
   gl.activeTexture(gl.TEXTURE0+BARK);gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
  }

  // ------------------------------------------------ models and their pictures
  const models=Array(192).fill(null),extents=new Float32Array(768),layers=new Float32Array(768).fill(-1)
  // The shaders know 16 kinds at a time: the trees, the bushes, or the giants.
  const pages=[0,1,2].map(k=>[layers.subarray(k*256,k*256+256),extents.subarray(k*256,k*256+256)])
  const stats={trees:0,hidden:0,near:0,triangles:0,draws:0,squares:0,models:0,waiting:0,detail:1,gather:0}
  const siteSize=64,sites=()=>new Float32Array(m.memory.buffer,m.standSites(),16*4096)
  const lone=gl.createBuffer(),stream=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,lone);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([1,.5,0,-1].flatMap(leaves=>[0,0,0,1,0,0,0,0,1,1,1,0,0,leaves,0,0])),gl.STATIC_DRAW)
  const places=(buffer,offset,divisor=1)=>{
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
   for(let k=0;k<4;k++){gl.enableVertexAttribArray(4+k);gl.vertexAttribPointer(4+k,4,gl.FLOAT,false,siteSize,offset*siteSize+16*k);gl.vertexAttribDivisor(4+k,divisor)}
  }
  const photoFrame=gl.createFramebuffer(),studio=gl.createFramebuffer(),film=[gl.createRenderbuffer(),gl.createRenderbuffer()]
  const wide=tile*ways,tall=tile*tiers
  {
   const most=Math.min(4,gl.getParameter(gl.MAX_SAMPLES))
   gl.bindFramebuffer(gl.FRAMEBUFFER,studio)
   gl.bindRenderbuffer(gl.RENDERBUFFER,film[0]);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,most,gl.RGBA8,wide,tall)
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,film[0])
   gl.bindRenderbuffer(gl.RENDERBUFFER,film[1]);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,most,gl.DEPTH_COMPONENT24,wide,tall)
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,film[1])
   gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  }
  const levels=Math.log2(tile)-1
  let album=null,room=0,used=0
  // Pictures are packed where the card can (texture-pack.js): the first album
  // is plain, then its pictures move to a packed one, one per frame. A packed
  // album cannot be drawn on, so later pictures are drawn on a proof first.
  let packed=false,proof=null,moving=null
  function sheet(next){
   gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,gl.CLAMP_TO_EDGE)
   return next
  }
  function repack(some){
   if(!album||!pack?.ready)return
   if(!moving){
    // Start a larger album before the last pages are gone.
    if(packed&&(room>=256||room-used+free.length>=8))return
    gl.activeTexture(gl.TEXTURE0+CARDS)
    if(!proof){
     proof=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,proof)
     gl.texStorage3D(gl.TEXTURE_2D_ARRAY,levels,gl.RGBA8,wide,tall,1);sheet(proof)
    }
    const count=packed?room+(small?16:32):room
    moving={count,done:0,next:sheet(pack.shelf(wide,tall,count,levels))}
   }
   for(;some>0&&moving.done<used;some--,moving.done++)pack.layer(album,moving.done,moving.next,moving.done,wide,tall,levels,{care})
   if(moving.done<used)return
   gl.deleteTexture(album);album=moving.next;room=moving.count;packed=true;moving=null
  }
  function shelves(count){
   if(moving){gl.deleteTexture(moving.next);moving=null}
   const next=gl.createTexture();gl.activeTexture(gl.TEXTURE0+CARDS);gl.bindTexture(gl.TEXTURE_2D_ARRAY,next)
   gl.texStorage3D(gl.TEXTURE_2D_ARRAY,levels,gl.RGBA8,wide,tall,count);sheet(next)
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
  // Pictures that no tree wears any more make room when the season turns.
  const free=[],stateOf=leaves=>leaves<0?3:leaves<.25?2:leaves<.75?1:0
  function clear(){
   const worn=new Set;for(const q of squares.values())if(q.data)for(let o=0;o<q.data.length;o+=16)worn.add(modelOf(q.data[o+11],q.data[o+15])*4+stateOf(q.data[o+13]))
   for(let k=0;k<layers.length;k++)if(layers[k]>=0&&!worn.has(k)){free.push(layers[k]);layers[k]=-1}
  }
  function photograph(model,state){
   if(!free.length&&used===room){if(room)clear();if(!free.length){if(packed)repack(256);else shelves(room?room+(small?16:32):small?16:32)}}
   const layer=free.length?free.pop():used++,page=packed?proof:album,at=packed?0:layer,{size,middle,mesh:g}=model,half=[size[0],size[1]]
   gl.bindFramebuffer(gl.FRAMEBUFFER,studio);gl.viewport(0,0,wide,tall)
   gl.clearColor(.75,.5,.5,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   gl.useProgram(photo.program);pose(photo,model.q)
   gl.uniform1f(photo.at('base_'),model.crown&&state<3?model.crown:model.q.form==='broad'&&state<3?model.q.low*1.05:model.q.form==='shrub'&&state<3?-1:9);gl.uniform1i(photo.at('column'),model.crown?1:0);gl.uniform2f(photo.at('corner'),0,0);gl.uniform1f(photo.at('eastRatio'),1);gl.uniform1f(photo.at('cameraZ'),0)
   gl.bindVertexArray(model.array);places(lone,state)
   for(let t=0;t<tiers;t++)for(let w=0;w<ways;w++){
    const a=w*TAU/ways,e=slopes[t],front=[Math.cos(a)*Math.cos(e),Math.sin(a)*Math.cos(e),Math.sin(e)],right=[-Math.sin(a),Math.cos(a),0],up=cross(front,right)
    gl.viewport(w*tile,t*tile,tile,tile)
    gl.uniform3f(photo.at('right'),...right);gl.uniform3f(photo.at('up'),...up);gl.uniform3f(photo.at('front'),...front)
    gl.uniform4f(photo.at('frame'),half[0],half[1]*Math.cos(e)+half[0]*Math.sin(e),middle,0)
    const [start,n]=state===3&&model.q.form!=='fern'?g[0].wood:g[0].all;gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,start*4)
   }
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,studio);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,photoFrame)
   gl.framebufferTextureLayer(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,page,0,at)
   gl.blitFramebuffer(0,0,wide,tall,0,0,wide,tall,gl.COLOR_BUFFER_BIT,gl.NEAREST)
   halve??=[gl.createFramebuffer(),gl.createFramebuffer()]
   for(let k=1;k<levels;k++){
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,halve[0]);gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,page,k-1,at)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,halve[1]);gl.framebufferTextureLayer(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,page,k,at)
    gl.blitFramebuffer(0,0,wide>>k-1,tall>>k-1,0,0,wide>>k,tall>>k,gl.COLOR_BUFFER_BIT,gl.LINEAR)
   }
   gl.bindFramebuffer(gl.FRAMEBUFFER,null)
   if(packed)pack.layer(proof,0,album,layer,wide,tall,levels,{care})
   if(moving&&layer<moving.done)pack.layer(page,at,moving.next,layer,wide,tall,levels,{care})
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
   let high=0,broad=.02;const soil=kind<BUSH||kind===REDWOOD?0:.07 // leaves of a bush brush the ground
   for(let i=0;i<out.vertices;i++){const o=i*STRIDE/4;high=Math.max(high,f[o+2]);broad=Math.max(broad,Math.hypot(f[o],f[o+1]))}
   const model={q:kinds[kind],crown:tree.from?tree.from+.03:0,array,mesh:parts,size:[broad*1.02,(high+.012+soil)/2],middle:(high-.006-soil)/2,bytes:data.length+out.indices*4}
   models[id]=model;extents.set([model.size[0],model.size[1],model.middle,0],id*4)
   gl.bindVertexArray(null)
   stats.models++
   return model
  }
  const spare=[]
  const modelOf=(kind,pick)=>kind*4+(pick>=2?3:Math.floor((pick%1)*3))
  // Each tree needs a picture of its kind in the state it is in.
  function show(id,leaves){const k=id*4+stateOf(leaves);if(layers[k]<0)layers[k]=photograph(models[id],k&3)}

  // -------------------------------------------------- squares of the forest
  // Layers 0 to 2 are the forest, 3 the city's trees, 4 the undergrowth, 5 the
  // bushes along the streets, 6 the garden beds and 7 the giant redwoods.
  const spans=[0,1,2].map(k=>m.standSquare(k)),depth=[640,1550,2240,1250,,,,5200],giantSide=m.giantsWithin?m.standSquare(GIANTS):0,brushSide=m.standSquare(4),brushDepth=245,ceiling=230
  const brushy=q=>q.layer>3&&q.layer<GIANTS,pageOf=q=>q.layer===GIANTS?2:+brushy(q),beds=[...new Float32Array(m.memory.buffer,m.standBeds(),4)]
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
   // Sixteen cells, each one run of the buffer, so that those behind a ridge
   // can stay out of the call.
   const cells=Array.from({length:16},()=>({count:0,born:-1e9,low:1e9,high:-1e9,west:1e9,east:-1e9,south:1e9,north:-1e9}))
   // Squares of bushes are no larger than one such cell.
   const cellOf=brushy(b)?()=>0:(x,y)=>Math.min(3,Math.max(0,Math.floor(4*x/b.wide)))+4*Math.min(3,Math.max(0,Math.floor(4*y/b.deep)))
   const each=visit=>{for(const q of b.squares)if(q.count){const d=q.data,dx=q.west-b.west,dy=q.south-b.south;for(let o=0;o<d.length;o+=16)visit(d,o,d[o]+dx,d[o+1]+dy,q)}}
   each((d,o,x,y,q)=>{
    const c=cells[cellOf(x,y)],h=d[o+3];c.count++;c.born=Math.max(c.born,q.born)
    c.low=Math.min(c.low,d[o+2]);c.high=Math.max(c.high,d[o+2]+1.15*h+1)
    c.west=Math.min(c.west,x-h);c.east=Math.max(c.east,x+h);c.south=Math.min(c.south,y-h);c.north=Math.max(c.north,y+h)
   })
   let first=0;for(const c of cells){c.first=c.next=first;first+=c.count;c.x=(c.west+c.east)/2;c.y=(c.south+c.north)/2;c.r=Math.hypot(c.east-c.west,c.north-c.south)/2}
   const data=new Float32Array(b.count*16)
   each((d,o,x,y)=>{const n=16*cells[cellOf(x,y)].next++;data.set(d.subarray(o,o+16),n);data[n]=x;data[n+1]=y})
   b.cells=cells.filter(c=>c.count)
   b.buffer??=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
   if(!b.array){b.array=gl.createVertexArray();gl.bindVertexArray(b.array);gl.bindBuffer(gl.ARRAY_BUFFER,corners);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);places(b.buffer,0);gl.bindVertexArray(null)}
  }
  // With a time to stop at, returns false when rows are left for a later frame.
  function fill(q,stamped,until,born=-1e9){
   let n=-1
   if(until&&m.standPart)while((n=m.standPart(q.layer,q.i,q.j))<0)if(performance.now()>until)return false
   if(n<0)n=m.standFill(q.layer,q.i,q.j)
   const fresh=sites().subarray(0,n*16),old=q.data
   q.stamp=stamped
   // Most squares come back unchanged. Those cost no upload and no new shadow.
   if(old?.length===fresh.length&&old.every((v,k)=>v===fresh[k]))return true
   const data=fresh.slice()
   if(!old)q.born=born
   q.data=data;q.count=n
   let low=1e9,high=-1e9
   for(let o=0;o<data.length;o+=16){
    low=Math.min(low,data[o+2]);high=Math.max(high,data[o+2]+data[o+3])
    const id=modelOf(data[o+11],data[o+15])
    if(!models[id])build(id)
    show(id,data[o+13])
   }
   q.low=low;q.high=high
   blockOf(q).dirty=true
   if(!brushy(q)||q.away<130)stamp++
   return true
  }
  const corners=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,corners);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW)
  let stamp=0,cityFrom=null
  const outside=(west,south,side,u,v,reach)=>Math.max(west-u,0,u-west-side)**2+Math.max(south-v,0,v-south-side)**2>reach*reach
  const nearest=(q,x,y)=>Math.hypot(Math.max(q.west-x,0,x-q.west-q.wide),Math.max(q.south-y,0,y-q.south-q.deep))
  // Keep every square in reach, and a border beyond it so that walking never
  // finds an empty one. The squares deepest inside the reach of their layer come
  // first: by plain distance, the wide squares far ahead would always come last.
  // In flight the trees also reach round the place the camera is about to reach.
  const pace={x:0,y:0,t:0,east:0,north:0}
  let begun=null // a square with rows left
  function tend(x,y,far,urgent,height=0){
   const began=performance.now(),stamps=[m.standStamp(),m.standBrushStamp(4),m.standBrushStamp(5),m.standBrushStamp(6)],now=stamps.join(),scale=far
   const stampOf=q=>stamps[brushy(q)?q.layer-3:0],reachOf=k=>k>3&&k<GIANTS?brushReach:depth[k]*scale
   const dt=(began-pace.t)/1000,vx=(x-pace.x)/dt,vy=(y-pace.y)/dt
   if(dt>0&&dt<.25&&Math.hypot(vx,vy)<4000){pace.east+=(vx-pace.east)*Math.min(1,5*dt);pace.north+=(vy-pace.north)*Math.min(1,5*dt)}else pace.east=pace.north=0
   Object.assign(pace,{x,y,t:began})
   const speed=Math.hypot(pace.east,pace.north),lead=speed>12?Math.min(.6,200/speed):0,ax=x+lead*pace.east,ay=y+lead*pace.north
   // Nobody sees a bush from high up.
   const ground=height<ceiling,brushReach=(small?.6:1)*brushDepth*Math.min(1.6,scale)
   const moved=!home||Math.hypot(x-home[0],y-home[1])>(ground?12:speed>120?60:24)||home[2]!==scale||home[3]!==ground
   if(moved){
    home=[x,y,scale,ground];const keep=new Set
    const want=(layer,i,j,west,south,wide,deep)=>{const key=layer+','+i+','+j;keep.add(key);if(!squares.has(key))squares.set(key,{layer,i,j,west,south,wide,deep,stamp:null,count:0,born:-1e9})}
    if(ground){
     const reach=brushReach+brushSide*.5
     for(let j=Math.floor((y-reach)/brushSide);j<=Math.floor((y+reach)/brushSide);j++)for(let i=Math.floor((x-reach)/brushSide);i<=Math.floor((x+reach)/brushSide);i++)
      if(nearest({west:i*brushSide,south:j*brushSide,wide:brushSide,deep:brushSide},x,y)<=reach)want(4,i,j,i*brushSide,j*brushSide,brushSide,brushSide)
     if(nearest({west:beds[0],south:beds[1],wide:beds[2],deep:beds[3]},x,y)<=reach)want(6,0,0,...beds)
    }
    for(let layer=0;layer<3;layer++){
     const side=spans[layer],reach=depth[layer]*scale+side*.6
     for(let j=Math.floor((Math.min(y,ay)-reach)/side);j<=Math.floor((Math.max(y,ay)+reach)/side);j++)for(let i=Math.floor((Math.min(x,ax)-reach)/side);i<=Math.floor((Math.max(x,ax)+reach)/side);i++){
      const west=i*side,south=j*side
      if(outside(west,south,side,x,y,reach)&&(!lead||outside(west,south,side,ax,ay,reach)))continue
      want(layer,i,j,west,south,side,side)
     }
    }
    if(giantSide&&m.giantsWithin(x,y,depth[GIANTS]*scale)){
     const side=giantSide,reach=depth[GIANTS]*scale+side*.3
     for(let j=Math.floor((y-reach)/side);j<=Math.floor((y+reach)/side);j++)for(let i=Math.floor((x-reach)/side);i<=Math.floor((x+reach)/side);i++)
      if(!outside(i*side,j*side,side,x,y,reach))want(GIANTS,i,j,i*side,j*side,side,side)
    }
    if(globalThis.metro?.columns){
     const [px,py]=metro.pitch,nx=metro.columns,ny=metro.rows,reach=1250*scale
     for(let j=Math.max(0,Math.floor((y-metro.south-reach)/py));j<Math.min(ny,(y-metro.south+reach)/py);j++)for(let i=Math.max(0,Math.floor((x-metro.west-reach)/px));i<Math.min(nx,(x-metro.west+reach)/px);i++){
      const at=[i,j,metro.west+i*px,metro.south+j*py,px,py];want(3,...at)
      if(ground&&nearest({west:at[2],south:at[3],wide:px,deep:py},x,y)<=brushReach)want(5,...at)
     }
    }
    for(const [key,q] of squares)if(!keep.has(key)&&(brushy(q)&&!ground||nearest(q,x,y)>reachOf(q.layer)+(brushy(q)?1.5:2.5)*Math.min(q.wide,640))){if(q.stamp!==null)leave(q);squares.delete(key);stamp++}
   }
   if(now!==lastStamp||moved){
    lastStamp=now;wanted.length=0
    for(const q of squares.values())if(q.stamp!==stampOf(q)){
     q.away=nearest(q,x,y);q.rank=(lead?Math.min(q.away,nearest(q,ax,ay)):q.away)/reachOf(q.layer)
     // An empty square shows more than one that is out of date, unless that is close.
     if(q.data&&q.away>200)q.rank++
     wanted.push(q)
    }
    // Beside the player nothing may wait. Then the square that is half done.
    for(const q of wanted)if(q.away<=70)q.rank=q.away*1e-6;else if(q===begun)q.rank=.001
    wanted.sort((a,b)=>b.rank-a.rank)
   }
   let done=0
   while(wanted.length){
    const q=wanted[wanted.length-1]
    // What changed beside the player shows in this very frame. So does
    // everything the first time. Trees that should be in view already get more
    // of the frame.
    const wait=!urgent&&q.away>(brushy(q)?q.data?14:40:70)
    // Spend the flight lead over several frames. Use actual distance here:
    // a half-finished square gets first place in the queue even far ahead.
    // Restore the full budget as the backlog grows or the square comes
    // within the last 5% beyond its draw distance.
    const distance=q.away/reachOf(q.layer)
    const spare=lead?Math.max(0,Math.min(2.5-wanted.length*.05,50*(distance-1))):0
    const budget=3.5-spare
    const until=began+(q.data?2:budget+Math.min(3,12*Math.max(0,.9-distance)))
    if(wait&&performance.now()>until)break
    if(q.stamp!==stampOf(q)&&!fill(q,stampOf(q),wait&&until,urgent?-1e9:began)){begun=q;break}
    begun=null;wanted.pop()
    done++
   }
   repack(1)
   stats.waiting=wanted.length;stats.squares=squares.size;stats.pictures=used;stats.packed=packed
   if(done)stats.gather=performance.now()-began
   return done
  }
  // Spare time before the next frame also prepares the species not yet seen.
  const fadeIn=900 // milliseconds
  const batchRoom=new Float32Array(16*24000)
  const wear=(use,page)=>{gl.uniform4fv(use.at('layers[0]'),pages[page][0]);gl.uniform4fv(use.at('extents[0]'),pages[page][1])}
  let detail=1,view=null
  const thresholds=[760,240,small?150:112]
  function gather(x,y,limit,test,bushes=1,giants=1.45){
   // Lists of trees near enough for a model, by model and level.
   const lists=new Map(),close=[]
   for(const q of squares.values())if(q.count&&(q.near=nearest(q,x,y))<=(brushy(q)?limit*bushes:q.layer===GIANTS?limit*giants:limit))close.push(q)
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
    gl.uniform4f(use.at('stemShape'),model.q.trunk[0],model.q.trunk[1],model.q.trunk[2],0)
    if(use===mesh){
     // Only the last level fades, into its picture.
     gl.uniform2f(use.at('range'),level===2?thresholds[2]*detail:.001,1e9)
     gl.uniform3f(use.at('morph'),level<2?thresholds[level]*detail:0,level<2?spreads(model.q)[level+1]/spreads(model.q)[level]:1,view.pixels)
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
   fronts(use,u.camera[0],u.camera[1],u.east)
  }
  // Every blast that still travels, whether or not it bends anything here.
  const blow=new Float32Array(64)
  function fronts(use,x,y,east=1){
   const list=globalThis.shockwave?.waves||[]
   list.forEach((w,i)=>blow.set([(w.x-x)*east,w.y-y,w.burst,w.r,w.age,0,0,0],8*i))
   gl.uniform1i(use.at('blows'),list.length);if(list.length)gl.uniform4fv(use.at('blow[0]'),blow)
  }
  function crownPose(use,c,o){
   gl.uniform1i(use.at('posed'),1)
   gl.uniform4f(use.at('pivot'),c[o+16],c[o+17],c[o+18],c[o+19]);gl.uniform4f(use.at('direction'),c[o+20],c[o+21],c[o+22],c[o+23])
   gl.uniform4f(use.at('shift'),c[o+24],c[o+25],c[o+26],c[o+27]);gl.uniform3f(use.at('fallen'),c[o+28],c[o+29],c[o+33])
  }
  // Trees whose trunk the engine draws, because an axe has been at it.
  function crowns(x,y,use,levelOf){
   const n=m.standCrownCount();if(!n)return
   const c=new Float32Array(m.memory.buffer,m.standCrowns(),n*36)
   for(let k=0;k<n;k++){
    const o=k*36;if(c[o+28]<0)continue
    const dx=c[o+31]-x,dy=c[o+32]-y,at=middle(c,o),level=levelOf(dx+at[0],dy+at[1],c[o+2]+at[2],c[o+3])
    if(level<0)continue
    const id=modelOf(c[o+11],c[o+15]),model=models[id]||build(id)
    gl.useProgram(use.program)
    const one=c.slice(o,o+16);one[0]=dx;one[1]=dy
    gl.bindVertexArray(model.array);gl.bindBuffer(gl.ARRAY_BUFFER,stream);gl.bufferData(gl.ARRAY_BUFFER,one,gl.STREAM_DRAW);places(stream,0)
    // The engine keeps the notched trunk upright, so its branches stay too.
    crownPose(use,c,o);gl.uniform1i(use.at('shocks'),0);gl.uniform4f(use.at('stemShape'),model.q.trunk[0],model.q.trunk[1],model.q.trunk[2],0)
    if(use===mesh){gl.uniform2f(use.at('range'),.001,1e9);gl.uniform3f(use.at('morph'),0,1,view.pixels)
     // Its leaves follow from how far away it is now, not from its root.
     const z=c[o+2]-view.camera[2],h=c[o+3];gl.uniform1f(use.at('settle'),thresholds[1]*detail*Math.hypot(dx+at[0],dy+at[1],z+at[2])/Math.max(.1,Math.hypot(dx,dy,z+h*.5)))}
    const g=model.mesh[level],start=g.branches[0],size=g.leaves[0]+g.leaves[1]-start
    gl.drawElements(gl.TRIANGLES,size,gl.UNSIGNED_INT,start*4);stats.triangles+=size/3;stats.draws++
   }
   gl.uniform1i(use.at('posed'),0);if(view)gl.uniform1i(use.at('shocks'),use===mesh?view.shocks||0:0)
  }
  // Bushes that were pulled out of the ground, wherever they are now.
  let pulls=0,pullKey=0
  const pulled=()=>new Float32Array(m.memory.buffer,m.standPulls(),pulls*16)
  function uprooted(x,y,use,levelOf){
   if(!pulls)return
   const c=pulled();gl.useProgram(use.program);gl.uniform1i(use.at('posed'),0)
   for(let o=0;o<c.length;o+=16){
    const dx=c[o]-x,dy=c[o+1]-y,level=levelOf(dx,dy,c[o+2]+c[o+3]/2,c[o+3]);if(level<0)continue
    const id=modelOf(c[o+11],c[o+15]),model=models[id]||build(id),one=c.slice(o,o+16);one[0]=dx;one[1]=dy
    gl.bindVertexArray(model.array);gl.bindBuffer(gl.ARRAY_BUFFER,stream);gl.bufferData(gl.ARRAY_BUFFER,one,gl.STREAM_DRAW);places(stream,0)
    gl.uniform4f(use.at('stemShape'),model.q.trunk[0],model.q.trunk[1],model.q.trunk[2],0)
    if(use===mesh){gl.uniform2f(use.at('range'),.001,1e9);gl.uniform3f(use.at('morph'),0,1,view.pixels);gl.uniform1f(use.at('flat_'),0)}
    const [start,size]=model.mesh[level].all;gl.drawElementsInstanced(gl.TRIANGLES,size,gl.UNSIGNED_INT,start*4,1)
    stats.triangles+=size/3;stats.draws++
   }
  }
  // Where the nearest trunks that the engine draws have their root and axis.
  // Three rows take a point beside the camera to the upright model, the last
  // holds its width at the soil, its taper, and the heights it covers.
  const boles=new Float32Array(128)
  function lay(u){
   const n=m.standCrownCount(),[x,y,z]=u.camera;if(!n)return 0
   const c=new Float32Array(m.memory.buffer,m.standCrowns(),n*36),near=[]
   for(let k=0;k<n;k++){const at=middle(c,k*36);near.push([Math.hypot(c[k*36+31]+at[0]-x,c[k*36+32]+at[1]-y),k*36])}
   near.sort((a,b)=>a[0]-b[0]);let count=0
   for(const [,o] of near){
    const h=c[o+3],{trunk:[tilt,top,r0,r1]}=kinds[c[o+11]],base=[c[o+31]-x,c[o+32]-y,c[o+2]-z],cs=Math.cos(c[o+7]),sn=Math.sin(c[o+7])
    const pivot=c.subarray(o+16,o+19),sine=c[o+19],dir=c.subarray(o+20,o+22),cosine=c[o+23],shift=c.subarray(o+24,o+27),state=c[o+28]
    // Until it breaks off, the foot of a leaning trunk stands still.
    for(const pose of state>1.5?[true]:state>.5?[true,false]:[false]){
     if(count===8)return count
     // Turn back around the pivot, then stand on the root.
     const row=(a,b,d)=>{
      let move=[a,b,d],far=0
      if(pose){const t=a*dir[0]+b*dir[1];move=[a+dir[0]*(t*(cosine-1)+d*sine),b+dir[1]*(t*(cosine-1)+d*sine),d*cosine-t*sine];far=a*pivot[0]+b*pivot[1]+d*pivot[2]-move[0]*(pivot[0]+shift[0])-move[1]*(pivot[1]+shift[1])-move[2]*(pivot[2]+shift[2])}
      return [move[0]/u.east,move[1],move[2],far-move[0]*base[0]-move[1]*base[1]-move[2]*base[2]].map(v=>v/h)
     }
     const up=row(0,0,1),k=tilt/(top+.08),slant=[-k*up[0],-k*up[1],-k*up[2],-k*(up[3]+.08)]
     const g=c[o+9],fall=(r0-r1)/(top+.08)
     boles.set(row(cs,sn,0).map((v,i)=>v+slant[i]),count*16);boles.set(row(-sn,cs,0),count*16+4);boles.set(up,count*16+8)
     boles.set([g*(r0-.08*fall),g*fall,pose?pivot[2]/h-.03:-.2,!pose&&state>.5?pivot[2]/h+.03:top+.1],count*16+12)
     count++
    }
   }
   return count
  }
  function draw(u){
   view=u
   const [x,y,z]=u.camera,b=u.axes,tx=1/u.focal[0],ty=1/u.focal[1],K=u.pixels
   stats.triangles=stats.draws=stats.near=stats.trees=stats.hidden=0;pulls=m.standPullCount?.()||0
   const seen=(cx,cy,cz,r)=>{const dx=cx*u.east,X=b[0]*dx+b[1]*cy+b[2]*cz,Y=b[3]*dx+b[4]*cy+b[5]*cz,Z=b[6]*dx+b[7]*cy+b[8]*cz;return Z>-r&&Math.abs(X)<Z*tx+r*Math.hypot(1,tx)&&Math.abs(Y)<Z*ty+r*Math.hypot(1,ty)}
   gl.disable(gl.CULL_FACE)
   // Models.
   gl.useProgram(mesh.program);lights(mesh,u);gl.uniform2f(mesh.at('corner'),0,0);gl.uniform1i(mesh.at('posed'),0);gl.uniform1f(mesh.at('settle'),thresholds[1]*detail);gl.uniform2f(mesh.at('rimStep'),0,0);gl.uniform4f(mesh.at('rimInk'),0,0,0,0)
   const [big,mid,low]=thresholds.map(n=>n*detail),limit=62*K/low
   const lists=gather(x,y,limit,(dx,dy,d,o)=>{
    const h=d[o+3],dz=d[o+2]-z+h*.5,s=h*K/Math.hypot(dx,dy,dz)
    if(s<low||!seen(dx,dy,dz,h*(d[o+12]<4?.52+.3*d[o+8]:1.2))||m.hidden(x+dx,y+dy,d[o+2]+1.15*h+1,h))return -1
    stats.near++
    return s>big?1:s>mid?2:4
   },.045)
   submit(lists,x,y,mesh,'all')
   const near=(dx,dy,mz,h)=>{const s=h*K/Math.max(1,Math.hypot(dx,dy,mz-z));return seen(dx,dy,mz-z,h*1.1)?s>big?0:s>mid?1:2:-1}
   uprooted(x,y,mesh,near);crowns(x,y,mesh,near)
   // Pictures of everything else, one call for each block.
   gl.useProgram(card.program);lights(card,u)
   gl.activeTexture(gl.TEXTURE0+CARDS);gl.bindTexture(gl.TEXTURE_2D_ARRAY,album)
   gl.uniform1f(card.at('switchAt'),low);   // Near blocks first, so that hidden trees behind them cost nothing.
   const now=performance.now(),row=[];for(const q of blocks.values()){if(q.dirty)settle(q);if(!q.count)continue;q.near=nearest(q,x,y);if(q.near<=(brushy(q)?u.camera[2]-q.high<brushDepth?brushDepth:-1:depth[q.layer])*u.reach)row.push(q)}
   row.sort((a,b)=>a.near-b.near);let shown=-1
   for(const q of row){
    const mid=(q.low+q.high)/2
    if(!seen(q.west+q.wide/2-x,q.south+q.deep/2-y,mid-z,Math.hypot(q.wide/2+12,q.deep/2+12,(q.high-q.low)/2)))continue
    if(shown!==pageOf(q)){shown=pageOf(q);wear(card,shown);gl.uniform1f(card.at('scale'),shown===1?Math.min(1.6,u.reach)*(small?.6:1):u.reach)}
    gl.uniform2f(card.at('corner'),q.west-x,q.south-y)
    // Leave out what stands behind land. Short gaps are cheaper to draw.
    // One that has only just been filled fades in.
    let from=0,to=0,shade=1
    const flush=()=>{
     if(to<=from)return
     gl.uniform1f(card.at('grown'),shade)
     gl.bindVertexArray(q.array);if(q.first!==from)places(q.buffer,q.first=from)
     gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,to-from);stats.trees+=to-from;stats.draws++
    }
    for(const c of q.cells){
     const cx=q.west+c.x,cy=q.south+c.y
     if(!seen(cx-x,cy-y,(c.low+c.high)/2-z,Math.hypot(c.r,(c.high-c.low)/2)))continue
     if(m.hidden(cx,cy,c.high,c.r)){stats.hidden+=c.count;continue}
     const age=Math.min(1,(now-c.born)/fadeIn)
     if(c.first-to>160||age!==shade&&to>from){flush();from=c.first}else if(to<=from)from=c.first
     to=c.first+c.count;shade=age
    }
    flush()
   }
   // Trade a little detail for speed in the thickest woods. The change is
   // slow, and every tree blends from one level into the next.
   const most=small?450000:u.level===2?700000:2200000,goal=stats.triangles>most?Math.min(2.6,detail*Math.sqrt(stats.triangles/most)):1
   detail+=(goal-detail)*.06;stats.detail=detail
   gl.bindVertexArray(null)
  }
  // Mark the trunk under the crosshair with a thin outline.
  function outline(u,tx,ty,w,h,unit,bush){
   const [x,y]=u.camera;let found=null
   for(const q of squares.values()){if(!q.count||brushy(q)!==bush||nearest(q,tx,ty)>1)continue;for(let o=0;o<q.data.length;o+=16)if(Math.hypot(q.west+q.data[o]-tx,q.south+q.data[o+1]-ty)<.35)found=[q,o]}
   if(!found)return false
   const [q,o]=found,one=q.data.slice(o,o+16),model=models[modelOf(one[11],one[15])];one[0]=q.west+q.data[o]-x;one[1]=q.south+q.data[o+1]-y
   // From inside a bush the lines would only cover the view.
   if(bush&&Math.hypot(one[0],one[1])<.8)return true
   gl.useProgram(mesh.program);lights(mesh,u);gl.uniform2f(mesh.at('corner'),0,0);gl.uniform1i(mesh.at('posed'),0);gl.uniform2f(mesh.at('range'),.001,1e9);gl.uniform3f(mesh.at('morph'),0,1,1)
   gl.uniform4f(mesh.at('stemShape'),model.q.trunk[0],model.q.trunk[1],model.q.trunk[2],0)
   gl.bindVertexArray(model.array);gl.bindBuffer(gl.ARRAY_BUFFER,stream);gl.bufferData(gl.ARRAY_BUFFER,one,gl.STREAM_DRAW);places(stream,0,8)
   const s=one[3]*u.pixels/Math.hypot(one[0],one[1],one[2]-u.camera[2]+one[3]*.5),[start,size]=model.mesh[s>thresholds[0]*detail?0:s>thresholds[1]*detail?1:2][bush?'all':'trunk']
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
   const push=Math.hypot(...v.slope),reach=v.wide*.71+(level<1?30:60)*(1+push),tall=90*Math.min(3,push)
   const begin=use=>{
    const {program,at}=use;gl.useProgram(program);fronts(use,v.x,v.y,east)
    gl.uniform2f(at('corner'),0,0);gl.uniform1f(at('eastRatio'),east);gl.uniform1f(at('cameraZ'),v.z);gl.uniform4f(at('wind'),0,0,0,0)
    gl.uniform2f(at('slope'),...v.slope);gl.uniform2f(at('zoom'),2/v.wide,1/v.tall)
   }
   if(level){
    const at=farCaster.at,n=Math.hypot(push,1);begin(farCaster)
    gl.activeTexture(gl.TEXTURE0+CARDS);gl.bindTexture(gl.TEXTURE_2D_ARRAY,album);gl.uniform1i(at('cards'),CARDS)
    gl.uniform1f(at('reach_'),reach*1.1);let shown=-1
    gl.uniform3f(at('toward'),v.slope[0]/n,v.slope[1]/n,1/n)
    for(const q of blocks.values()){if(q.dirty)settle(q);if(!q.count||brushy(q)&&level>1||nearest(q,v.x,v.y)>reach+(q.layer===GIANTS?tall:0))continue;if(shown!==pageOf(q)){wear(farCaster,shown=pageOf(q));gl.uniform1f(at('reach_'),(reach+(shown===2?tall:0))*1.1)}gl.uniform2f(at('corner'),q.west-v.x,q.south-v.y);gl.bindVertexArray(q.array);if(q.first)places(q.buffer,q.first=0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,q.count)}
   }
   if(level<2){
    begin(caster);gl.uniform1i(caster.at('posed'),0);gl.uniform1i(caster.at('leaves'),LEAVES)
    if(!level)submit(gather(v.x,v.y,reach,(dx,dy,d,o)=>Math.max(Math.abs(dx),Math.abs(dy))>v.wide*.5+d[o+3]*(.5+push)?-1:4,1,1+tall/reach),v.x,v.y,caster,'all')
    const near=(dx,dy,z,h)=>Math.hypot(dx,dy)>reach+h?-1:2
    uprooted(v.x,v.y,caster,near);crowns(v.x,v.y,caster,near)
   }
   gl.bindVertexArray(null)
  }
  m.standOn(1)
  const self={draw,lay,boles,cast,outline,tend,stats,bark:BARK,barkSheet:grain,models,squares,
   // Falling trees move their shadow every frame.
   get stamp(){
    // So does a wood while the front of a blast goes through it.
    if(view)for(const w of globalThis.shockwave?.waves||[]){
     const d=w.age*343-Math.hypot(w.x-view.camera[0],w.y-view.camera[1])
     if(d>-400&&d<2000){stamp++;break}
    }
    // A bush in the beam moves its shadow along.
    pulls=m.standPullCount?.()||0;let key=pulls;if(pulls){const c=pulled();for(let o=0;o<c.length;o+=16)key=key*31+c[o]*64+c[o+1]*4096+c[o+2]*512+c[o+7]*64|0}
    if(key!==pullKey){pullKey=key;stamp++}
    const n=m.standCrownCount();if(n){const c=new Float32Array(m.memory.buffer,m.standCrowns(),n*36);let k=n;for(let i=0;i<n;i++)if(c[i*36+28]>0)k=k*31+c[i*36+19]*4096+c[i*36+24]*64+c[i*36+31]|0;if(k!==poseKey){poseKey=k;stamp++}}
    return stamp
   }}
  return globalThis.stand=self
 }
 return {attach,middle,grow,kinds,paintLeaves,shrink,drawn,lighting,barkInk:barkInk('crowns')}
})()
