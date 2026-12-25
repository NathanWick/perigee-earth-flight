// Creatures as data. A record says what a body is made of, castBody checks it
// and writes it as the numbers that source/recipe.h draws. The browser and the
// server run the same check, so nothing unknown ever reaches the engine, and
// nothing here is run as code. docs/casts.md explains every field.
globalThis.castBody=(()=>{
 const size=1088,slots=48,first=1024
 const gaits={hoof:0,paw:1,pace:2,lumber:3,hop:4,scurry:5},skins={fur:0,scales:1,feathers:2,smooth:3},feet={hoof:0,cloven:1,paw:2}
 const places={body:1,legs:2,tail:4,head:8},axes={top:1,length:2,x:3,z:4,side:5},patterns={plain:0,stripes:1,spots:2,mottle:3},shapes={horn:0,plate:1,rod:2,club:3,fan:4}
 const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)
 const hex=/^#[0-9a-f]{6}$/i
 // What a field may be. Each entry: how to test it, and what it is when left out.
 const num=(lo,hi,def)=>({lo,hi,def}),color=def=>({color:true,def}),one=(list,def)=>({one:list,def}),list=(n,lo,hi,def)=>({n,lo,hi,def}),flag=def=>({flag:true,def})
 const leg={at:list(3,-6,6),bones:list(3,.01,5),wide:list(5,.002,2),lean:num(-.6,.6,0),deep:num(.5,2.5,1.25),splay:num(-1,2,0),sprawl:num(0,1,0),foot:one(feet,'paw'),footSize:num(.2,3,1),claws:num(0,3,.6),color:color('#2a2320')}
 const spec={
  gait:one(gaits,'paw'),bend:num(0,1,.3),flat:num(0,1,.15),wriggle:num(0,.5,0),
  tail:{length:num(.02,8),rise:num(-1.6,1.6,-.3),curl:num(-4,4,0),root:num(.004,2,.06),end:num(.002,2,.02),tip:num(0,1,.3),wag:num(0,1,.15),rate:num(0,6,1.5)},
  eye:{at:list(3,-3,3),r:num(.004,1),iris:color('#c98a2c'),lid:color('#3a2a20'),pupil:num(.15,2.4,1),ahead:num(-.9,.95,.35),almond:flag(false)},
  ears:{at:list(3,-3,3),tip:list(3,-4,4),wide:num(.005,1,.05),round:num(-1,1,0),cup:num(0,1,.3),color:color('#6a4a34'),inside:color('#d8b8a0')},
  nose:{at:list(2,-3,3),wide:num(.003,1,.03),high:num(.003,1,.025),color:color('#1b1516')},
  layer:{on:null,color:color(),much:num(0,1,1),along:one(axes),from:num(-9,9,-1),to:num(-9,9,1),pattern:one(patterns,'plain'),size:num(.01,3,.12),bend:num(0,3,.5),seed:num(0,99,0)},
  grow:{on:one(places),from:num(0,1,0),to:num(0,1),count:num(1,24,1),turn:num(-1,1,.25),both:flag(false),length:num(.005,4),wide:num(.002,1.5,.02),thick:num(.05,1.5,1),lean:num(-2.2,2.2,.3),curl:num(-5,5,0),arch:num(0,1,0),shape:one(shapes,'horn'),color:color('#cfc3a8'),tip:color(),sway:num(0,.8,0),twist:num(-.5,.5,0)}}
 const limits={trunk:[3,10],neck:[0,8],stations:16,skull:[3,12],layers:16,grow:32,grown:72,eyes:3}

 // Every mistake with its place, so whoever wrote it can fix all at once.
 function check(body,at='body',problems=[]){
  const bad=(where,text)=>{if(problems.length<40)problems.push(where+': '+text)}
  const value=(q,v,here)=>{
   if(v===undefined){if(q.def===undefined&&!q.color)bad(here,'is missing');else if(q.def===undefined&&q.color&&q!==spec.grow.tip)bad(here,'is missing');return}
   if(q.color){if(typeof v!=='string'||!hex.test(v))bad(here,'must be a colour such as #e8dcc3')}
   else if(q.flag){if(typeof v!=='boolean')bad(here,'must be true or false')}
   else if(q.one){if(typeof v!=='string'||!has(q.one,v))bad(here,'must be one of '+Object.keys(q.one).join(', '))}
   else if(q.n){if(!Array.isArray(v)||v.length!==q.n||v.some(n=>!Number.isFinite(n)||n<q.lo||n>q.hi))bad(here,'must be '+q.n+' numbers from '+q.lo+' to '+q.hi)}
   else if(!Number.isFinite(v)||v<q.lo||v>q.hi)bad(here,'must be a number from '+q.lo+' to '+q.hi)
  }
  const fields=(q,o,here,skip=[])=>{
   if(!plain(o))return bad(here,'must be an object'),false
   for(const k of Object.keys(o))if(!has(q,k)&&!skip.includes(k))bad(here,'unknown field '+k+'. Known: '+[...Object.keys(q),...skip].join(', '))
   for(const [k,r] of Object.entries(q))if(r&&!skip.includes(k))value(r,o[k],here+'.'+k)
   return true
  }
  const stations=(v,[lo,hi],here)=>{
   if(!Array.isArray(v)||v.length<lo||v.length>hi)return bad(here,'must be a list of '+lo+' to '+hi+' rows')
   v.forEach((r,i)=>{if(!Array.isArray(r)||r.length!==5||r.some((n,j)=>!Number.isFinite(n)||Math.abs(n)>8||j>1&&(n<.001||n>4)))bad(here+'['+i+']','must be [x, z, half width, height above, height below] in metres')})
  }
  const top={gait:spec.gait,bend:spec.bend,flat:spec.flat,wriggle:spec.wriggle}
  if(!fields(top,body,at,['trunk','neck','legs','tail','head','coat','grow']))return problems
  stations(body.trunk,limits.trunk,at+'.trunk')
  if(body.neck!==undefined)stations(body.neck,limits.neck,at+'.neck')
  if((body.trunk?.length||0)+(body.neck?.length||0)>limits.stations)bad(at,'trunk and neck may have '+limits.stations+' rows together')
  if([...Array.isArray(body.trunk)?body.trunk:[],...Array.isArray(body.neck)?body.neck:[]].some((r,i,a)=>i&&Math.hypot(r?.[0]-a[i-1]?.[0],r?.[1]-a[i-1]?.[1])<.002))bad(at,'two rows of the trunk or neck are in the same place')
  if(body.legs!==undefined){
   if(!plain(body.legs)||!body.legs.hind)bad(at+'.legs','needs hind, and may have fore')
   else for(const [k,o] of Object.entries(body.legs))['hind','fore'].includes(k)?fields(leg,o,at+'.legs.'+k):bad(at+'.legs','unknown field '+k+'. Known: hind, fore')
  }
  if(body.tail!==undefined)fields(spec.tail,body.tail,at+'.tail')
  const head=body.head
  if(head!==undefined&&fields({down:num(-1.2,1.6,.4),length:num(.02,4,.3),graze:num(0,2,1.2)},head,at+'.head',['skull','eyes','ears','nose'])){
   stations(head.skull,limits.skull,at+'.head.skull')
   if(head.eyes!==undefined){if(!Array.isArray(head.eyes)||head.eyes.length>limits.eyes)bad(at+'.head.eyes','must be a list of at most '+limits.eyes+' pairs');else head.eyes.forEach((e,i)=>fields(spec.eye,e,at+'.head.eyes['+i+']'))}
   if(head.ears!==undefined)fields(spec.ears,head.ears,at+'.head.ears')
   if(head.nose!==undefined)fields(spec.nose,head.nose,at+'.head.nose')
  }
  if(!plain(body.coat))bad(at+'.coat','is missing')
  else{
   fields({skin:one(skins,'fur'),color:color()},body.coat,at+'.coat',['layers'])
   const rows=body.coat.layers
   if(rows!==undefined){if(!Array.isArray(rows)||rows.length>limits.layers)bad(at+'.coat.layers','must be a list of at most '+limits.layers)
    else rows.forEach((l,i)=>{const here=at+'.coat.layers['+i+']';if(fields({...spec.layer,along:one(axes,'none')},l,here,['on','along'])){
     if(l.along!==undefined)value(one(axes),l.along,here+'.along')
     if(l.on!==undefined&&(!Array.isArray(l.on)||!l.on.length||l.on.some(p=>typeof p!=='string'||!has(places,p))))bad(here+'.on','must be a list from '+Object.keys(places).join(', '))
     if(l.along!==undefined&&(l.from??-1)===(l.to??1))bad(here,'from and to must differ')}})}
  }
  if(body.grow!==undefined){
   if(!Array.isArray(body.grow)||body.grow.length>limits.grow)bad(at+'.grow','must be a list of at most '+limits.grow)
   else{
    body.grow.forEach((g,i)=>{const here=at+'.grow['+i+']';if(fields({...spec.grow,to:num(0,1,0)},g,here)){
     if(g.on==='tail'&&!body.tail||g.on==='head'&&!head)bad(here+'.on','this body has no '+g.on)
     if(g.on==='legs')bad(here+'.on','nothing can grow on legs yet')
     if(g.count!==undefined&&!Number.isInteger(g.count))bad(here+'.count','must be a whole number')}})
    const all=body.grow.reduce((n,g)=>n+(g?.count||1)*(g?.both?2:1),0)
    if(all>limits.grown)bad(at+'.grow',all+' things grow on it, at most '+limits.grown+' may')
   }
  }
  return problems
 }

 // The record as numbers, in the order of `Recipe` in source/recipe.h.
 const ink=v=>parseInt(v.slice(1),16),of=(o,k,q)=>o?.[k]??q[k].def
 function encode(body){
  const f=new Float32Array(size),neck=body.neck||[],rows=[...body.trunk,...neck],{coat,head,tail}=body
  const legs=body.legs?.hind?body.legs.fore?2:1:0
  f.set([1,gaits[body.gait||'paw'],rows.length,body.trunk.length,legs,skins[coat.skin||'fur'],head?.skull.length||0,ink(coat.color),
   body.bend??.3,head?.down??.4,head?.length??.3,head?.graze??1.2,body.flat??.15,body.wriggle??0,coat.layers?.length||0,body.grow?.length||0],0)
  rows.forEach((r,i)=>f.set(r,16+5*i))
  const limb=(o,at)=>f.set([...o.at,...o.bones,o.lean??0,...o.wide,o.deep??1.25,o.splay??0,o.sprawl??0],at)
  // Without legs the trunk still needs to know where it bends.
  const last=body.trunk.at(-1),start=body.trunk[0],low=(x,z)=>({at:[x,.05,Math.max(.02,z)],bones:[.02,.02,.02],wide:[.01,.01,.01,.01,.01]})
  const hind=body.legs?.hind||low(start[0]*.7+last[0]*.3,start[1]),fore=body.legs?.fore||low(last[0]*.85+start[0]*.15,legs?hind.at[2]:last[1])
  limb(hind,96);limb(fore,111)
  ;[hind,fore].forEach((o,i)=>f.set([feet[o.foot||'paw'],o.footSize??1,o.claws??.6,ink(o.color||'#2a2320')],126+4*i))
  if(tail)f.set(['length','rise','curl','root','end','tip','wag','rate'].map(k=>of(tail,k,spec.tail)),134)
  head?.skull.forEach((r,i)=>f.set(r,144+5*i))
  head?.eyes?.forEach((e,i)=>f.set([1,...e.at,e.r,ink(of(e,'iris',spec.eye)),ink(of(e,'lid',spec.eye)),of(e,'pupil',spec.eye),of(e,'ahead',spec.eye),e.almond?1:0],204+10*i))
  if(head?.ears){const e=head.ears,q=k=>of(e,k,spec.ears);f.set([1,...e.at,...e.tip,q('wide'),q('round'),q('cup'),ink(q('color')),ink(q('inside'))],234)}
  if(head?.nose){const e=head.nose,q=k=>of(e,k,spec.nose);f.set([1,...e.at,q('wide'),q('high'),ink(q('color'))],246)}
  f[252]=measure(body).reach
  coat.layers?.forEach((l,i)=>{const q=k=>of(l,k,spec.layer);f.set([(l.on||Object.keys(places)).reduce((n,p)=>n|places[p],0),patterns[q('pattern')],ink(l.color),q('much'),l.along?axes[l.along]:0,q('from'),q('to'),q('size'),q('bend'),q('seed')],256+12*i)})
  body.grow?.forEach((g,i)=>{const q=k=>of(g,k,spec.grow);f.set([places[g.on],q('from'),g.to??q('from'),q('count'),q('turn'),g.both?1:0,g.length,q('wide'),q('thick'),q('lean'),q('curl'),q('arch'),shapes[q('shape')],ink(q('color')),ink(g.tip||q('color')),q('sway'),q('twist')],448+20*i)})
  return f
 }
 // How far it reaches, for what others bump into and how heavy it is.
 function measure(body){
  const all=[...body.trunk,...body.neck||[]],xs=all.map(r=>r[0]),tall=Math.max(...all.map(r=>r[1]+r[3]))
  const long=Math.max(...xs)-Math.min(...xs),wide=2*Math.max(...body.trunk.map(r=>r[2]))
  let volume=0;for(let i=1;i<all.length;i++){const [a,b]=[all[i-1],all[i]],s=r=>Math.PI/2*r[2]*(r[3]+r[4]);volume+=Math.hypot(b[0]-a[0],b[1]-a[1])*(s(a)+s(b))/2}
  const far=Math.max(...xs.map(Math.abs))+(body.tail?body.tail.length:0)+(body.head?body.head.length:0)
  return {tall,long,wide,reach:Math.hypot(far,tall+(body.head?body.head.length:0)),kg:Math.max(.1,1150*volume),r:Math.max(.2,Math.min(8,.36*long+.25*wide))}
 }
 return {check,encode,measure,size,slots,first,limits,spec:{...spec,leg}}
})()
