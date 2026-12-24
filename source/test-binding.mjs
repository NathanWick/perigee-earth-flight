// Aim, select and join through the same callbacks as the belt and touch UI.
// Only the camera and DOM are stubbed. Run the real journal replay on commit.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const code=['makings','joinery','builder'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const {s,binder,parts,draw,add,edits,hint,view,shop,geo,beams,markers}=Function(code+`
 const W=1000,H=800,innerWidth=W,innerHeight=H,alpine={local:()=>[0,0]}
 const s={time:0},view={basis:[[1,0,0],[0,0,1],[0,1,0]],fov:1,h:1.6}
 const markers=[]
 const ctx={beginPath(){},arc(x,y,r){markers.push(r)},fill(){}}
 drawBuildGuide=(p,g,e,plan,sel,mark,overlay)=>{
  if(markers.active)overlay({trace(){},project:()=>[500,400,245],scale:1,stroke(){}})
 }
 const elements={},$=id=>elements[id]??={append(){}}
 const document={createElement:()=>({dataset:{},setAttribute(){}})}
 const beams=new Map(),edits=[],geo=createJoinery()
 const shop=timberWorkshop(geo,{beams,fallen:new Map(),timberId:a=>a.join(':'),settlement:-1})
 const forge={campEdit(x,y,payload,op){
  edits.push([x,y,payload,op])
  shop.replay([x,y],payload,'join')
  return true
 }}
 const binder=createBinder(geo,shop,()=>{}),parts=[]
 function add(pose){
  const ids=[parts.length+1,0]
  const t={ids,pose,key:ids.join(':'),stage:3,placed:true,cm:400}
  beams.set(t.key,t);parts.push(t);binder.targets.push({t,q:pose})
 }
 return {s,binder,parts,edits,add,view,shop,geo,beams,markers,draw:()=>binder.draw(view,0),hint:()=>$('bindHint').textContent}
`)()
for(const [y,z,dir] of [[4,1.4,1],[4,1.8,-1],[5,2.5,1]])add([-2*dir,y,z,2*dir,y,z,.2,0,4])
draw()
const tap=(x,y)=>binder.pointer(x,y,true)
tap(320,440)
assert.match(hint(),/touching wood/)
tap(500,256)
assert.match(hint(),/must touch/)
tap(680,360)
assert.match(hint(),/Ready/)
binder.action('back')
assert.match(hint(),/touching wood/)
assert.equal(edits.length,0)
// Off-centre third-person camera. Pick above and to the left of the crosshair.
view.shoulder=[.6,-1,.1]
draw();tap(404,384)
assert.match(hint(),/Ready/)
binder.action('join')
assert.equal(edits.length,1)
assert.equal(edits[0][3],234)
assert.equal(edits[0][2][0],0)
assert.equal(parts[0].group,parts[1].group)
assert.equal(parts[1].group.size,2)
assert.match(hint(),/Joined/)
binder.reset()
for(const t of parts)binder.targets.push({t,q:t.pose})
draw();tap(404,448);tap(404,384)
assert.match(hint(),/Already joined/)
assert.equal(edits.length,1)
console.log('Mouse and shoulder rays, failed second pick, back, explicit join and duplicate rejection passed')
binder.reset()
view.shoulder=null
for(const z of [1.4,1.8])add([-2,10,z,2,10,z,.2,0,4])
draw();tap(500,416)
assert.match(hint(),/6 m/)
s.wings=true
draw();tap(500,416)
assert.match(hint(),/touching wood · 14 m/)
tap(500,384)
assert.match(hint(),/Ready/)
binder.action('join')
assert.equal(parts[3].group.size,2)
console.log('Binding at 10 m rejected on foot and accepted in flight')

// Aim at the bottom boards. Both walls move as rigid bodies, with A fixed.
binder.reset()
s.wings=false
beams.clear()
const first=parts.length
for(const x of [-4.2,.5]){
 for(let i=0;i<10;i++){
  const z=1.6+.4*i
  add([x,4,z,x+4,4,z,.2,0,4,0,1,0,.2])
  if(i){
   const [a,b]=parts.slice(-2)
   shop.replay(a.ids,shop.bind(a,b),'wall')
  }
 }
}
const walls=parts.slice(first),a=walls[0],b=walls[10],old=walls.map(t=>t.pose.slice())
binder.action('mode');draw();tap(450,400);tap(610,400)
assert.match(hint(),/Pull B to A/)
assert.deepEqual(walls.map(t=>t.pose),old)
assert.equal(a.group.size,10)
assert.equal(b.group.size,10)
binder.action('join')
assert.equal(edits.at(-1)[2][0],12)
assert.equal(a.group.size,20)
for(const [i,t] of walls.entries()){
 const q=old[i].slice()
 if(i>=10){q[0]-=.7;q[3]-=.7}
 assert(q.every((n,j)=>Math.abs(t.pose[j]-n)<1e-6))
}
const seam=shop.links(a).at(-1)
assert.equal(seam.a,a)
assert.equal(seam.b,b)
assert(Math.hypot(...geo.sub(shop.jointPoint(seam),[-.2,4,1.6]))<1e-6)
shop.change(shop.parts(a),geo.mid(a.pose),[0,0,4],geo.rotation(90,0,0))
assert(Math.hypot(...geo.sub(shop.jointPoint(seam),[0,-2,4]))<1e-6)
shop.detach(a.ids,b.ids,'split')
assert.equal(a.group.size,10)
assert.equal(b.group.size,10)
assert.notEqual(a.group,b.group)
assert(shop.pull(a,b,[0,0,0],[0,0,0]).problem)
const original=walls.map(t=>t.pose.slice())
shop.replay(a.ids,edits.at(-1)[2],'stale')
assert.deepEqual(walls.map(t=>t.pose),original)
assert.equal(a.group.size,10)
console.log('Two ten-board walls joined at their bottom ends, rotated and separated at the selected pin')

// No end assist. Pin an off-centre spot on a side face to a post.
binder.reset()
beams.clear()
add([-2,4,1.6,2,4,1.6,.2,0,4,0,1,0,.2])
add([.65,1,1.6,.65,3,1.6,.2,0,4,1,0,0,.2])
const [rail,post]=parts.slice(-2)
binder.action('mode');binder.action('ends');draw()
assert(!shop.pull(rail,post,[0,-200,0],[0,-1000,0]).problem)
const join=shop.pull(rail,post,[-475,-200,0],[52,1000,0])
assert(!join.problem,join.problem)
shop.replay(rail.ids,join.payload,'exact')
assert.equal(rail.group.size,2)
assert(Math.hypot(...geo.sub(shop.jointPoint(shop.links(rail)[0]),[-.475,3.8,1.6]))<1e-6)
console.log('Exact face point retained and overlapping join permitted')

// Reversing the grain or selecting an inner course must never change
// the requested physical side. Flip reverses both the edge and the seat.
const {timberSide,timberSnap,timberEdge}=Function(code+'\nreturn {timberSide,timberSnap,timberEdge}')()
for(const dir of [-1,1])for(const playerSide of [-1,1])for(const hit of [-.14,0,.14])for(const flip of [true,false]){
 const player=[0,playerSide*2]
 const rails=[-.4,0,.4].map((y,i)=>{
  const d=i===1?dir:-dir
  return {pose:[-2*d,y,.2,2*d,y,.2,.2,0,4]}
 })
 const rail=rails[1];rail.group=new Set(rails)
 const side=timberSide(geo,rail.pose,player,[.8,hit,.27])
 const expected=(Math.sign(hit)||playerSide)*(flip?-1:1)
 const edge=timberEdge(geo,rail,'Side',flip,player,side)
 assert.equal(edge.pose[1],expected*.4)
 const piece={kind:0,len:4,r:.2,bark:0}
 const plan=timberSnap(geo,edge.pose,.5,piece,'Side',flip,player,side)
 assert(Math.abs(plan.center[1]-expected*.8)<1e-6)
 const corner=timberSnap(geo,rail.pose,.95,piece,'Corner',flip,player,side)
 assert.equal(Math.sign(corner.center[1]),expected)
}
console.log('Side and corner match near or far face, reversed grain, grouped outside edge and Flip')

binder.reset()
parts.length=0;beams.clear();edits.length=0
for(let i=0;i<7;i++)add([-2,4,.2+i*.4,2,4,.2+i*.4,.2,0,4])
add([3.1,4,1,5,4,1,.2,0,4])
binder.action('ends')
binder.select({ids:parts[3].ids,f:.5})
assert.match(hint(),/7 pieces · 6 new joints/)
markers.active=true
draw()
assert.equal(markers.length,6)
assert(markers.every(r=>r>=5&&r<=9),'Marker size must be independent of projection depth')
assert.equal(edits.length,0)
binder.action('back')
assert.equal(edits.length,0)
binder.select({ids:parts[0].ids,f:.5})
binder.action('join')
assert.equal(edits.length,1)
assert.equal(edits[0][2][0],24)
assert.equal(parts[0].group.size,7)
assert.equal(parts[0].group.joints.length,6)
assert(!parts[7].group)
console.log('Bind all previews and cancels, then joins seven touching logs in one edit with six seams')

// Snap ends must rotate B onto A's slanted face. The picks are on
// the long edges, with room between the pieces before confirmation.
binder.reset()
beams.clear()
edits.length=parts.length=0
add([-4.2,4,1.6,-.2,4,1.6,.2,0,4,0,1,0,.1,37])
add([.5,4,1.6,4.5,4,1.6,.2,0,4,0,1,0,.1,13])
binder.action('mode')
draw();tap(430,400);tap(700,400)
assert.match(hint(),/Miter · 90°/)
const [fixed,loose]=parts
const before=loose.pose
binder.action('join')
assert.equal(edits[0][2][0],30)
assert(fixed.group.has(loose))
assert(Math.abs(geo.dot(geo.span(fixed.pose),geo.span(loose.pose)))<.0001)
assert(!geo.touching(fixed.pose,loose.pose,-.002))
assert(geo.touching(fixed.pose,loose.pose,.002))
assert(Math.hypot(...geo.sub(shop.jointPoint(fixed.group.joints[0]),geo.miterCenter(fixed.pose,1)))<.001)
assert.notDeepEqual(before,loose.pose)
console.log('Point-to-point Snap ends seats complementary miters on the chosen corner')
