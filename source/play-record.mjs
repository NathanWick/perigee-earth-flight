// Plays a game or a simulation of the world from its record, on flat water and
// without a picture, for tests. `play(game,'boat')` starts that mode. The object
// it returns runs it (`until(t)` seconds of the game's own `t`), finds things
// (`one`, `all`) and says when a signal came (`when`). `help` is called twelve
// times a second and may do what a player would.
import {readFileSync} from 'node:fs'
const file=n=>readFileSync(new URL('../public/'+n+'.js',import.meta.url),'utf8')
Object.assign(globalThis,{s:{body:0},localGravity:()=>9.81,gravityHere:()=>9.81,mix:(a,b,t)=>a+(b-a)*t})
;(0,eval)(['flooding','makings','elbow-room','frames','warmth','effects','weighing','game-check','bodies','afloat','decks','courses'].map(file).join('\n')+';globalThis.physicalBodies=physicalBodies')
const {createCast,narration}=Function(file('game-cast')+'\nreturn {createCast,narration}')(),source=file('games'),gameRun=Function(source.split('// The referee')[0]+'return gameRun')()
const carve=(0,eval)('(()=>{'+source.slice(source.indexOf(' function carve'),source.indexOf(' // One row for each solid'))+';return carve})()')
export const record=id=>JSON.parse(readFileSync(new URL('../public/simulations/'+id+'.json',import.meta.url),'utf8'))
export function play(game,as,{carrier='ship',water=3700,help}={}){
 const mode=game.modes.find(m=>m.id===as),player={p:[0,0,1],v:[0,0,0],yaw:0},heard=[],cuts=[],scene=structuredClone(game.scene),plan=narration(game,mode);plan.unseen=!!mode.camera
 for(const d of Object.values(scene.kinds)){
  if(Object.hasOwn(scene.people,d.look)){const tall=scene.people[d.look].height??1;Object.assign(d,{person:1,hover:.9*tall,r:.36,kg:72*tall**2.4,size:tall})}
  else if(scene.models[d.look]){const model=carve(scene.models[d.look]),size=d.size??1;Object.assign(d,{model,size,r:d.r??Math.max(.05,Math.min(20,.7*model.reach*size))})}
 }
 const world={sea:()=>[0,water,0,0,-water],depth:()=>water,floor:()=>-water,gravity:()=>9.81,player:()=>player,walk:()=>null,sound(){},strike:()=>({stop(){}}),sky(){},cut:o=>{cuts.push(o.cut);return true},weather:()=>0}
 let run;const cast=createCast(scene,world,(name,f)=>{heard.push([name,f,run?.vars.t]);run?.hear(name,f)},7,plan)
 run=gameRun(game,mode,{act:cast.act,count:cast.count,owns:cast.owns,now:()=>cast.clock});cast.begin(run)
 const o={run,cast,player,heard,cuts,one:k=>cast.actors.find(a=>a.kind===k&&!a.gone),all:k=>cast.actors.filter(a=>a.tags.includes(k)&&!a.gone),when:n=>heard.filter(h=>h[0]===n).map(h=>h[2])}
 // Right, ahead and up on the ship, whatever it does.
 o.at=(r,a,u)=>frames.world(o.one(carrier),[a,r,u]);o.place=p=>{const [a,r,u]=frames.local(o.one(carrier),p);return [r,a,u]}
 o.until=t=>{while(run.vars.t<t&&!run.over)for(let i=0;i<12;i++){for(let j=0;j<5;j++)cast.step();run.hear('beat',{seconds:1/12});help?.(o,1/12)}}
 return o
}
