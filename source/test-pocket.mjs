// The live picture has to stay on the phone's glass, and the phone has to
// stay out of the part of the view that becomes the photo.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const view=(at,n)=>new Float32Array(m.memory.buffer,at,n)
const c=view(m.config(),256),pose=view(m.playerPose(),43),pocket=view(m.pocketPose(),13)
const sun=[.46,-.62,.64]
function draw(W,H,{hand=16,raise=0,clear=0,third=0,fly=0,lean=0,time=1.4}={}){
 c.fill(0);pose.fill(0);pocket.fill(0)
 c.set([0,-3.6,1.72,time,0,-1,1.235,1,0,0,0,0,1,0,1,0,0])
 c[20]=c[128]=c[170]=c[131]=c[132]=c[134]=c[144]=1
 c.set([1,...sun,.7,.45,...sun],170);c[21]=m.elevation(0,-3.6)
 pose[0]=pose[23]=c[249]=1;pose[4]=third;pose[10]=fly;pose[12]=lean;c[248]=hand
 pocket.set([0,raise,clear])
 m.prepareFrame(W,H,1,0)
 const from=m.visualPass(8),to=m.visualPass(9)
 return {vertices:to-from,on:pocket[3],glass:Array.from({length:4},(_,i)=>[pocket[4+2*i]*W,pocket[5+2*i]*H])}
}
const edge=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
for(const [W,H] of [[1280,720],[1920,1080],[2560,1080],[1440,900]]){
 for(const raise of [0,1]){
  const {on,glass:[a,b,d,e]}=draw(W,H,{raise})
  assert.equal(on,1,'glass missing')
  for(const [x,y] of [a,b,d,e])assert(x>0&&x<W&&y>0&&y<H*1.02,'glass leaves a '+W+' by '+H+' view')
  assert(b[0]>a[0]&&e[1]>a[1]&&d[0]>e[0]&&d[1]>b[1],'glass is mirrored or upside down')
  const ratio=(edge(a,e)+edge(b,d))/(edge(a,b)+edge(e,d))
  assert(ratio>1.8&&ratio<2.4,'glass shape '+ratio)
  if(raise)assert(edge(a,e)>H*.5,'album is too small to see')
  // The photo is the middle 3:4 of the view.
  else if(W/H>1.7)assert(Math.min(a[0],e[0])>W/2+H*.375,'phone covers its own picture')
 }
}
assert.equal(draw(1280,720,{hand:2}).on,0,'glass stays after switching to the sword')
assert.equal(draw(1280,720,{third:1}).on,0,'chase view uses the docked screen')
const held=draw(1280,720),gone=draw(1280,720,{clear:1})
assert.equal(gone.on,0);assert(gone.vertices<held.vertices*.5,'hand appears in the photo')
assert.equal(draw(1280,720,{fly:1,lean:.3}).on===1,true,'glass is lost in slow flight')
// The phone is a passing tool. A save keeps whatever was held before it.
const trail=read('public/trail.js','utf8')
assert(trail.includes('JSON.stringify(borrowed.includes(state.hand)?{...state,hand:previousHand}:state)'))
assert(/borrowed=\[11,14,16,18,19,20\]/.test(trail),'so are the garden tools, the gravity beam and the rod')
assert(!/worldVault|localStorage/.test(read('public/pocket.js','utf8')),'photos must stay out of world saves')
console.log('Phone glass, clear camera view, album, flight and photo without the hand passed')
