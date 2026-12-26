// The morning of Pearl Harbor at /simulations, played without a picture: the
// events come in their order, ships settle or roll over by the holes in them,
// and a boat brings everybody out of the water to the hospital ship.
import assert from 'node:assert/strict'
import {play,record} from './play-record.mjs'
const morning=record('pearl741')
assert.deepEqual(gameCheck.check({...morning,id:'pearl741'},[]),[])
const wrong=change=>{const g=structuredClone(morning);change(g);return gameCheck.check({...g,id:'pearl741'},[]).join('\n')}
assert.match(wrong(g=>{g.scene.town.houses=3}),/houses/);assert.match(wrong(g=>{g.scene.town.deep=90}),/deep/);assert.match(wrong(g=>{g.scene.town.ground='grass'}),/ground/)
assert.match(wrong(g=>{g.scene.kinds.wreck.smokes.high=1e5}),/smokes/);assert.match(wrong(g=>{g.scene.kinds.oklahoma.floats.halves=2}),/halves/)
{
 const o=play(morning,'watch',{water:15}),up=k=>o.one(k).axes[2][2],keel={}
 o.until(20);for(const k of ['oklahoma','westvirginia','california'])keel[k]=o.one(k).p[2]
 o.until(66);assert(o.one('arizona'),'The Arizona still lies there at four past eight')
 o.until(90);assert(o.one('wreck')&&!o.one('arizona'),'and is lost at six past')
 assert(up('oklahoma')<.4,'The Oklahoma is rolling over: '+up('oklahoma'))
 o.until(180);assert(up('oklahoma')<-.5,'and lies with its bottom up');assert(Math.abs(o.one('oklahoma').p[1]-438)<5,'where it was moored')
 assert(o.one('westvirginia').p[2]<keel.westvirginia-1.5&&up('westvirginia')>.95,'The West Virginia settles upright')
 o.until(400);assert(o.one('nevadago').p[1]>2200,'The Nevada has run aground by the channel')
 assert(o.one('oklahoma').p[2]>-15,'Nothing sinks into the ground')
 const hits=o.when('blast');assert(hits.length>=9&&hits[0]>38&&hits[0]<46,'The first torpedo hits at about 07:58: '+hits)
 assert(!o.heard.some(h=>h[0]==='refused'));o.until(520);assert(o.run.over,'The camera part ends')
}
{
 // Someone who steers for the nearest swimmer, waits for them, and goes back
 // once six are on board.
 const o=play(morning,'boat',{carrier:'launch',water:15,help(o){
  const a=o.one('launch'),v=o.run.vars,far=q=>Math.hypot(q.p[0]-a.p[0],q.p[1]-a.p[1]);if(v.t<74)return
  const out=o.all('swimmer').filter(q=>!q.holder).sort((p,q)=>far(p)-far(q)),to=v.load>=6||!out.length&&v.load?o.one('gate'):out[0];if(!to){a.helm=null;return}
  const off=Math.atan2(to.p[1]-a.p[1],to.p[0]-a.p[0])-a.body.yaw,e=Math.atan2(Math.sin(off),Math.cos(off)),d=far(to)
  a.helm={forward:d<9?0:Math.abs(e)>1?.2:Math.min(1,.25+d/60),side:Math.max(-1,Math.min(1,-2*e)),until:1e9}
 }})
 o.until(60);assert.equal(o.run.vars.load,0);o.until(200);assert(o.run.vars.saved+o.run.vars.load>=6,'The first people are out of the water')
 o.until(520);assert(o.run.vars.saved>=12,'At least two loads reach the Solace: '+o.run.vars.saved);assert(o.run.over)
 assert.equal(o.cast.actors.filter(a=>a.kind==='mate'&&!a.gone).length,2,'The crew stays in the boat')
}
console.log('Pearl Harbor: the ships, the hits and the rescue boat passed')
