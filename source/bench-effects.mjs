// What a step of a game costs with crowds that use `effects` and crowds that
// don't. Give another checkout to compare with, and run both in turn:
//   node source/bench-effects.mjs [folder of the checkout]
import {existsSync,readFileSync as read} from 'node:fs'
const root=process.argv[2]||new URL('..',import.meta.url).pathname,file=n=>read(root+'/public/'+n+'.js','utf8')
for(const n of ['makings','elbow-room','frames','effects','game-check','cast-body','cast-skills','cast-check','weighing','cast-mind'])if(existsSync(root+'/public/'+n+'.js'))Function(file(n))()
const createCast=Function(file('game-cast')+'\nreturn createCast')(),known=!!globalThis.effects
function run(n,kinds,place,rules,secs=20){
 const player={p:[500,500,1],v:[0,0,0],yaw:0};let hurt=0
 const cast=createCast({kinds,most:120},{floor:()=>0,gravity:()=>9.81,player:()=>player},(name,f)=>{if(name==='hurt')hurt++;else if((name==='touch'||name==='stay')&&rules)cast.act([{harm:'what',by:1},{harm:'who',by:1}],f)},7,{setup:{start:[]}})
 for(let i=0;i<n;i++){const [p,v]=place(i,cast);cast.make(Object.keys(kinds)[i%Object.keys(kinds).length],{p,v})}
 for(let i=0;i<120;i++)cast.step()
 const t=performance.now();for(let i=0;i<secs*60;i++)cast.step();return [(performance.now()-t)/secs/60*1000,hurt]
}
const grid=i=>[[i%11*3,Math.floor(i/11)*3,1],[0,0,0]],crowd=i=>[[i%11*1.2,Math.floor(i/11)*1.2,1],[Math.sin(i)*2,Math.cos(i)*2,0]]
const pair=(one,two)=>({a:{r:.8,hp:1e9,kg:9,bounce:1,...one},b:{r:.8,hp:1e9,kg:90,bounce:1,...two}})
const cases={'120 resting, never harmed':[120,{crate:{r:.5,weight:1,kg:9,hp:50}},grid,false],
 '120 crowded, 2 harms a contact':[120,pair(),crowd,true],
 ...known&&{'the same, all with effects':[120,pair({effects:{damage:{gives:2}}},{effects:{damage:{gets:.5}}}),crowd,true],'the same, half invulnerable':[120,pair({effects:{damage:{gets:0}}}),crowd,true]}}
const best={};for(let r=0;r<11;r++)for(const [k,c] of Object.entries(cases)){const q=run(...c);if(!best[k]||q[0]<best[k][0])best[k]=q}
for(const [k,[us,h]] of Object.entries(best))console.log(k.padEnd(34),us.toFixed(1),'µs a step',h,'harms')
