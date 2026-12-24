// Several dams on real rivers at once, with the 200 m laser fill and with a
// small brush: each one has to hold water back, dry the bed below it and let
// go when it is breached, also while the next one is still being built.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const X=2472976,Y=599801,frame=1/4
const at=([x,y])=>[X+x,Y+y]
const depth=p=>m.waterDepth(...at(p)),level=p=>m.terrainLevel(...at(p)),status=p=>m.riverStatus(...at(p))
const run=s=>{for(let i=0;i<s/frame;i++)m.flowStep(frame)}
const fresh=()=>{m.resetWorld();m.worldStreams?.(1);m.liveFlow(1);m.riverView(X,Y,3000)}
// A river 300 m wide. It runs from the north-east to the south-west.
const below=[-400,-130],lower=[-180,25],between=[20,190],upper=[200,320],above=[430,420]
const stretches=[below,lower,between,upper,above]
const near=(a,b,d,why)=>assert(Math.abs(a-b)<d,why+': '+a+' and '+b)
function dam([x,y],each){
 for(let k=-3;k<=3;k++){
  assert(m.edit(...at([Math.round(x+k*52),Math.round(y-k*52)]),-70,45))
  run(frame);each?.(k)
 }
}
const breach=([x,y])=>{for(let k=0;k<2;k++)assert(m.edit(...at([x,y]),45,44))}

fresh()
const datum=level(above),natural=stretches.map(depth)
assert(natural.every(d=>d>3))
dam(lower,k=>{if(k<0)near(level(above),datum,.4,'an open gap still carries the river')})
assert.equal(status(lower),3,'the first dam holds')
run(40)
assert(level(between)>datum+1,'water rises above the first dam')
assert.equal(depth(below),0,'the bed below it is dry')
// The second dam goes up while the first is still filling.
dam(upper)
assert.equal(status(upper),3,'the second dam holds too')
run(40)
assert(level(above)>datum+1.5,'water rises above the second dam')
assert(level(between)<level(above)-1,'the stretch between them has lost its supply')
run(440)
for(const p of [lower,upper])assert.equal(depth(p),0,'the crests are dry')
near(level(below),datum,.2,'once it spills, the river runs on below')
breach(lower);breach(upper);run(320)
stretches.forEach((p,i)=>near(level(p),datum,.2,'both breaches give the river back at '+i))
assert(stretches.every((p,i)=>depth(p)>natural[i]-.2))
assert.equal(m.flowStep(frame),0,'nothing is left running')
console.log('Two wide dams, one built while the other fills, and two breaches passed')

// The first dam closes while the river still runs. The second goes up above
// it. The pool between them stands still until the upper one spills, and the
// bed below the lower one stays dry all that time. It used to run again for a
// moment, because only one dam of the two was solved.
fresh()
dam(lower);run(12)
const stood=level(between)
dam(upper);run(35)
for(let i=0;i<14&&status(upper)===3;i++){
 assert.equal(depth(below),0,'no water comes back below the lower dam')
 near(level(between),stood,.4,'the pool between the dams waits')
 run(5)
}
for(let i=0;i<60&&status(upper)===3;i++)run(5)
const full=level(above)
assert(full>datum+3)
run(60)
near(level(above),full,.4,'the upper pool is full')
assert(level(between)>stood+.8,'its overflow fills the next one')
for(let i=0;i<60&&status(lower)===3;i++){assert.equal(depth(below),0);run(5)}
run(60)
near(level(below),datum,.2,'the river runs on once both are full')
breach(lower);run(40)
near(level(between),datum,.4,'a breach empties the lower pool')
assert(level(above)>datum+3,'and leaves the upper one')
console.log('Two dams fill one after the other')

// A dam across a bed that has already dried out must not bring the water back,
// next to the first dam or a kilometre and a half further down the river.
fresh()
dam(upper);run(75)
assert.equal(depth(between),0)
dam(lower)
assert(depth(between)<.6,'no water appears behind the new dam')
run(5);assert(depth(between)<.6)
assert(level(above)>datum+1.5,'the upper pool keeps its water')
const far=[-1500,-470],behind=[-1330,-420]
fresh()
dam(upper);run(100)
assert.equal(depth(behind),0,'the river is dry this far down')
for(let y=-750;y<=-200;y+=50)assert(m.edit(...at([far[0],y]),-70,45))
assert(depth(behind)<.6,'and stays dry behind a new dam')
assert.equal(status(far),3,'and it is closed, although another dam stands further up')
run(5);assert(depth(behind)<.6)
console.log('Dams across a dry bed hold no water of their own')

// Three rivers' worth of 200 m strokes, more than the old grid could hold.
fresh()
const width=y=>{let best=[0,0],start=null;for(let x=-900;x<=900;x+=5){const wet=m.waterDepth(X+x,Y+y)>.5;if(wet&&start===null)start=x;if(!wet&&start!==null){if(x-start>best[1]-best[0])best=[start,x];start=null}}return best}
const placed=[]
for(const y of [750,-450,450]){
 const [a,b]=width(y)
 for(let x=a-60;x<=b+60;x+=80)assert(m.edit(Math.round(X+x),Y+y,-100,45))
 placed.push([Math.round((a+b)/2),y]);run(30)
}
assert(!m.flowLimited())
for(const p of placed.slice(0,2)){assert(status(p)>=3,'dam at '+p+' has status '+status(p));assert.equal(depth(p),0)}
console.log('Dams on',placed.length,'rivers with',m.flowTiles(),'tiles passed')

// A full pool leaves over the lowest pass, also one far from the dam. It used
// to fill the next valley to its own brim, 30 m deep.
for(const R of [10,40]){
 fresh()
 const y=-450,[a,b]=width(y),valley=[-150,150,300,450].map(v=>{const [c,d]=width(v);return [Math.round((c+d)/2),v]})
 const was=valley.map(level)
 for(let x=a-60;x<=b+60;x+=R*.8)for(let k=0;k<(R>10?1:16);k++)m.edit(Math.round(X+x),Y+y,R>10?-R:0,R>10?45:22)
 assert(status([Math.round((a+b)/2),y])>=3)
 for(let i=0;i<8;i++){
  run(25)
  valley.forEach((p,k)=>assert(level(p)<was[k]+.5,'the next valley rose by '+(level(p)-was[k])))
 }
}
console.log('A pool spills into the next valley without filling it')
