// The enhanced look comes on where it stays smooth. Without it the engine draws
// what it always drew.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const page=(name,box={},stored=null)=>{
 box.localStorage={getItem:()=>stored,setItem(k,v){stored=v},removeItem(){stored=null}}
 Function('globalThis','localStorage','document','notify',read('public/try-out.js','utf8')+read('public/'+name+'.js','utf8'))(box,box.localStorage,{getElementById:()=>null},()=>{})
 box.stored=()=>stored
 return box
}
// The choice.
{const box=page('enhanced'),e=box.enhanced
 assert.equal(e.mode,'off','the usual look until this computer has shown what it can do');assert(!e.look&&!e.gpu)
 let heard=0;e.listen(()=>heard++)
 e.set('on');assert(e.look&&e.gpu&&heard===1);assert.equal(box.stored(),'on')
 e.set('look');assert(e.look&&!e.gpu);e.set('nonsense');assert.equal(e.mode,'off');assert.equal(box.stored(),'off')
 // The speed test wears a look without touching the choice.
 e.force('on');assert(e.look);assert.equal(e.chosen,'off');assert.equal(box.stored(),'off');e.force(null);assert(!e.look)
 assert(page('enhanced',{},'on').enhanced.look);assert(!page('enhanced',{},'broken').enhanced.on)
}
// Without a choice the computer decides. cost(look) is the length of a frame.
{const start=(kept={})=>{
  const box={},store={getItem:k=>kept[k]??null,setItem(k,v){kept[k]=v},removeItem(k){delete kept[k]}}
  Function('globalThis','localStorage',read('public/try-out.js','utf8')+read('public/enhanced.js','utf8'))(box,store)
  let t=1000;const said=[]
  return {e:box.enhanced,kept,said,play(seconds,cost,o={}){
   let ms=0,turns=0,was=box.enhanced.look
   while(ms<seconds*1000){const dt=cost(box.enhanced.look);ms+=dt;t+=dt
    const v=box.enhanced.frame(t,o.playing??true,o.sharp??true,o.able??true);if(v)said.push(v)
    if(was!==box.enhanced.look){turns++;was=!was}}
   return turns}}
 }
 const strong=()=>16.7,weak=look=>look?34:16.7,flood=()=>45
 // A strong computer gets the look, hears about it once, and starts with it next time.
 const a=start();a.play(2,strong);assert(!a.e.look,'not before it has measured');a.play(30,strong)
 assert(a.e.look);assert.deepEqual(a.said,['on']);assert.equal(a.kept['perigee.enhancedAuto'],'yes');assert.equal(a.kept['perigee.enhanced'],undefined,'no choice is made for the player')
 const b=start(a.kept);b.play(.1,strong);assert(b.e.look,'worn from the first frame');assert.deepEqual(b.said,[])
 // A flood that is slow either way does not cost the look for good.
 b.play(20,flood);b.play(120,strong);assert(b.e.look);assert.equal(b.kept['perigee.enhancedAuto'],'yes')
 // A weaker one tries once, steps back, and is left alone for a month.
 const c=start();assert.equal(c.play(300,weak),2,'on and off once');assert(!c.e.look);assert.deepEqual(c.said,['on','off'])
 const d=start(c.kept);assert.equal(d.play(300,weak),0,'no second try soon')
 c.kept['perigee.enhancedAuto']='no '+(Date.now()-31*864e5);const e=start(c.kept);e.play(30,strong);assert(e.e.look)
 // One that only copes by drawing fewer pixels keeps the usual look.
 const f=start();f.play(6,strong);assert(f.e.look);f.play(30,strong,{sharp:false});assert(!f.e.look)
 // Slow already, a phone, or software drawing: never tried.
 for(const [cost,o] of [[()=>25,{}],[strong,{able:false}],[strong,{playing:false}],[strong,{sharp:false}]]){const q=start();assert.equal(q.play(60,cost,o),0)}
 b.play(.1,strong,{able:false});assert(!b.e.look,'Performance quality takes it off at once');b.play(5,strong);assert(b.e.look)
 // The player's word is final, both ways.
 const off=start({'perigee.enhancedAuto':'yes','perigee.enhanced':'off'});assert.equal(off.play(60,strong),0);assert(!off.e.look)
 const on=start({'perigee.enhanced':'on'});assert.equal(on.play(60,weak),0);assert(on.e.look)
 b.e.set('off');b.play(60,strong);assert(!b.e.look);assert.equal(b.kept['perigee.enhanced'],'off')
 // Frames so slow that the chip is in doubt.
 const g=start();g.play(8,strong);g.e.drop(99999);assert(!g.e.look);assert(/^no /.test(g.kept['perigee.enhancedAuto']))
}
// The page.
const shell=read('source/shell.html','utf8'),order=['enhanced','alpine'].map(n=>shell.indexOf('./'+n+'.js'))
assert(order[0]>0&&order.every((v,i)=>!i||v>order[i-1]))
for(const id of ['enhancedLook','lookCompare'])assert(shell.includes('id="'+id+'"'))
// Smoke, dust, rain and funnels leave no depth. Clouds painted after them would
// cover them, so the clouds come first and the last step adds none.
// The Effects Studio times these passes through `part`, which changes no order.
{const alpine=read('public/alpine.js','utf8').replace(/part\('\w+',\(\)=>(draw\w+\(.*\))\)$/gm,'$1'),look=read('public/enhanced.js','utf8')
 const after=['drawRain(p','drawMist(layer','drawDust(p','drawStorm(p','drawBlasts(p','finishLook(p']
 let turns=0
 for(let at=alpine.indexOf('   drawClouds(p,w,h)');at>0;at=alpine.indexOf('   drawClouds(p,w,h)',at+1),turns++){
  let last=at;for(const name of after){const next=alpine.indexOf('   '+name,at);assert(next>last&&next<at+700,name+' is drawn after the clouds');last=next}
 }
 assert.equal(turns,2,'on both ways to draw the world')
 // Behind a Titan that fades into the haze they hang early, and then not again.
 assert.equal(alpine.split(/[ ;]hangFirst\(p,w,h\)/).length-1,2,'on both ways, before the Titans')
 assert(/hangFirst\(p,w,h\)[\s\S]{0,420}moving\(/.test(alpine)&&alpine.includes('if(hung){hung=false;return}'))
 const compose=look.slice(look.indexOf('const compose=make('),look.indexOf('const maps='))
 assert(!/\bsky\b,uv|heaven/.test(compose),'the last step adds no clouds')}
// The speed test takes turns, then leaves everything as it found it.
{const box=page('enhanced');globalThis.chipWork=page('chip-work').chipWork;page('rain-trial',box)
 assert.equal(box.rainTrial.card,false);box.rainTrial.attach({getExtension:()=>null},false)
 assert(box.rainTrial.card);assert.equal(box.enhanced.mode,'off')}
// Eight turns, half of them in each look, and the choice is untouched.
{const box=page('enhanced');box.s={walk:true,h:0};globalThis.s=box.s;page('rain-trial',box)
 const panel={replaceChildren(){},hidden:true},node=()=>({append(){}})
 globalThis.document={getElementById:()=>panel,createElement:node}
 Function('globalThis','localStorage','document',read('public/rain-trial.js','utf8'))(box,box.localStorage,{getElementById:id=>id==='rainResult'?panel:null,createElement:node})
 const trial=box.rainTrial;trial.attach({getExtension:()=>null},false)
 trial.start('rain');assert(!trial.testing,'no rain test without the rain chip')
 trial.start('look');let worn=0,plain=0
 for(let t=0;t<30000&&trial.testing;t+=16){box.enhanced.look?worn++:plain++;trial.sample(t+1000,4)}
 assert(!trial.testing,'it ends by itself');assert(Math.abs(worn-plain)<20&&worn>500,[worn,plain].join())
 assert.equal(box.enhanced.mode,'off')
 trial.start('look');trial.sample(50000,4);trial.cancel();assert.equal(box.enhanced.mode,'off')}
console.log('Enhanced look: on where play stays smooth, the player decides')
