// An empty land for a game: level, bare, and with water, weather and boats that
// work. The Earth is the same again without it.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
globalThis.naturalLand=true
const {m}=await import('./earth-fixture.mjs')
await import('../public/makings.js');await import('../public/effects.js');await import('../public/game-check.js')
const {gameCheck}=globalThis

// ---- What a game may ask for ----------------------------------------------
const base={id:'plain',name:'Plain',note:'Walk about',icon:'dash',intro:'Look around',solo:true,vars:{score:0},
 modes:[{id:'one',name:'One',note:'No goal'}],show:[['Score','{score}']],end:[{if:{score:{min:1}}}],rules:[],results:[{title:'Done',text:'Over'}]}
const wrong=more=>JSON.stringify(gameCheck.check({...base,...more}))
const fine=wrong({})
for(const blank of gameCheck.blanks){assert.equal(wrong({world:{blank}}),fine,blank+' fits');assert(gameCheck.ownWorld({...base,world:{blank}}),'it opens in a world of its own')}
assert(!gameCheck.ownWorld(base))
assert.notEqual(wrong({world:{blank:'lava'}}),fine)
assert.match(wrong({world:{blank:'grass'},place:{at:[33,-111]}}),/leave out place/)
assert.notEqual(wrong({world:{blank:'grass'},solo:false}),fine,'solo only')

// ---- The land --------------------------------------------------------------
const midX=208000,midY=144000,far=[[0,0],[900,-400],[-6000,2500],[21000,-17000]].map(([x,y])=>[midX+x,midY+y])
const probe=[[midX,midY],[0,0],[2400,-900],[-61000,40500]],survey=()=>probe.map(([x,y])=>[m.originalHeight(x,y),m.waterDepth(x,y)])
const earth=survey()
{ // The middle in the page is the middle in the engine.
 const code=read(new URL('../public/world-vault.js',import.meta.url),'utf8'),[lat,lon]=Function('return '+code.match(/blankMiddle=(\[.+\])/)[1])()
 const R=6371000,k=Math.PI/180;assert(Math.abs((lat-33.31)*k*R-midY)<.01&&Math.abs((lon+111.7462)*k*R*Math.cos(33.31*k)-midX)<.01)
}
gameCheck.blanks.forEach((name,i)=>{
 assert.equal(m.blankLand(i+1),i+1)
 for(const [x,y] of far){
  if(name==='sea'&&(x!==midX||y!==midY)){assert(m.waterDepth(x,y)>5,'open sea at '+x);continue}
  const z=m.originalHeight(x,y);assert(Math.abs(z-(name==='sea'?5.85:40))<.5,name+' is '+z+' m high')
  assert.equal(m.waterDepth(x,y),0,name+' is dry')
 }
 // No trunk, rock or post, and no ore.
 for(const [x,y] of far.slice(0,3))assert.equal(new Float32Array(m.memory.buffer,m.solidNear(x,y,60),1)[0],0,name+' has nothing on it')
})
{ // The island ends in a beach on every side, and deep water begins behind it.
 for(let a=0;a<6.28;a+=.4){let shore=0
  for(let r=0;r<900;r+=5){const d=m.waterDepth(midX+r*Math.cos(a),midY+r*Math.sin(a));if(d>0&&!shore)shore=r;if(shore&&r>shore+60)assert(d>5,'no shoals off the island')}
  assert(shore>180&&shore<360,'shore at '+shore)}
}
m.blankLand(0);assert.deepEqual(survey(),earth,'the Earth is as it was')

// ---- A boat measures what it touches ----------------------------------------
await import('../public/bodies.js');await import('../public/afloat.js')
{const def={size:4,floats:.5},a={def,p:[0,0,0],v:[2,0,0],kg:4000,axes:[[1,0,0],[0,-1,0],[0,0,1]]};let asked=0
 const world={gravity:()=>9.81,sea:()=>[2,2,1,0,0],bumps(h){asked++;assert(Number.isFinite(h.reach)&&h.reach>=Math.max(h.length,h.width));return []}}
 for(let i=0;i<60;i++)afloat.step(a,.05,world);assert(asked>0)}
console.log('Empty lands passed')
