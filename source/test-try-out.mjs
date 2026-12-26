// The computer decides about smart upscaling and the enhanced look by itself,
// one at a time. This runs the lines of alpine.js that hand out the turns.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const code=n=>read('public/'+n+'.js','utf8'),game=code('alpine')
const from=game.indexOf('  const look=globalThis.enhanced,finer='),to=game.indexOf('\n',game.indexOf('  finer?.frame(',from))
assert(from>0&&to>from)
const turn=Function('globalThis','now','p','renderer','mobile','level','paced','graphics','started','paused','document',game.slice(from,to)+';return changed')
// cost(look, finer) is the length of a frame.
function start(kept={}){
 const box={chipWork:{real:true}},store={getItem:k=>kept[k]??null,setItem(k,v){kept[k]=v},removeItem(k){delete kept[k]}}
 for(const n of ['try-out','upscale','enhanced'])Function('globalThis','localStorage',code(n))(box,store)
 let t=1000;const said=[],order=[]
 const state=()=>(box.upscale.mode==='off'?'':'fine ')+(box.enhanced.look?'look':'')
 return {box,kept,said,order,state,play(seconds,cost,o={}){
  if(o.chip!==undefined)box.chipWork.real=o.chip
  let was=state();const end=t+seconds*1000
  while(t<end){
   t+=cost(box.enhanced.look,box.upscale.mode!=='off')
   const v=turn(box,t,{walk:true,...o.p},o.renderer??{},!!o.mobile,o.level??0,o.paced??1,null,true,!!o.paused,{hidden:false})
   if(v)said.push(v)
   const is=state();if(is!==was)order.push(was=is)
  }}}
}
const fast=()=>16.7,heavyLook=l=>l?34:16.7,heavyFine=(l,f)=>f?34:16.7,both=(l,f)=>l&&f?34:16.7
const FINE='perigee.upscaleAuto',LOOK='perigee.enhancedAuto'
// A strong computer gets the smoother picture first, then the look, and keeps both.
{const a=start();a.play(2,fast);assert.equal(a.state(),'','not before it has measured')
 a.play(60,fast);assert.deepEqual(a.order,['fine ','fine look']);assert.equal(a.kept[FINE],'yes');assert.equal(a.kept[LOOK],'yes')
 assert.equal(a.kept['perigee.upscale'],undefined,'no choice is made for the player')
 const b=start(a.kept);b.play(.1,fast);assert.equal(b.state(),'fine look','both from the first frame next time')
 // A flood that is slow either way costs neither for good.
 b.play(30,()=>45);b.play(400,fast);assert.equal(b.state(),'fine look')
 b.play(.1,fast,{level:2});assert.equal(b.state(),'','Performance quality takes both off at once')}
// Each is blamed only for what it costs itself.
{const a=start();a.play(200,heavyLook);assert.equal(a.state(),'fine ');assert(/^no /.test(a.kept[LOOK]))}
{const a=start();a.play(200,heavyFine);assert.equal(a.state(),'look');assert(/^no /.test(a.kept[FINE]))}
{const a=start();a.play(200,both);assert.equal(a.state(),'fine ','the one that is sure stays')}
// One that has the look already and can't carry more keeps the look.
{const a=start({[LOOK]:'yes'});a.play(300,both);assert.equal(a.state(),'look')}
// Never tried: a slow computer, a phone, a drawing made in software, a card that is only the processor.
for(const [cost,o] of [[()=>25,{}],[fast,{mobile:true}],[fast,{renderer:false}],[fast,{level:2}],[fast,{paced:.8}],[fast,{paused:true}],[fast,{p:{mirror:true}}]]){
 const a=start();a.play(90,cost,o);assert.equal(a.state(),'');assert.equal(a.kept[FINE],undefined)}
{const a=start();a.play(90,fast,{chip:false});assert.equal(a.box.upscale.mode,'off');assert(a.box.enhanced.look,'the look goes by its own rule')}
// The player's word is final, both ways, and also when it was given long ago.
for(const id of ['off','fast','sharp']){const a=start({'perigee.upscale':id,[FINE]:'yes'});a.play(120,heavyFine);assert.equal(a.box.upscale.mode,id);assert(!a.box.upscale.alone)}
{const a=start();a.play(60,fast);a.box.upscale.set(0);a.play(120,fast);assert.equal(a.box.upscale.mode,'off');assert.equal(a.kept['perigee.upscale'],'off')}
{const a=start({'perigee.enhanced':'on'});a.play(60,fast);assert.equal(a.state(),'fine look','a choice about one says nothing about the other')}
// Frames so slow that the graphics chip itself is in doubt.
{const a=start();a.play(5,fast);assert(a.box.upscale.alone);a.box.upscale.drop(99999);assert.equal(a.box.upscale.mode,'off');assert(/^no /.test(a.kept[FINE]))}
// The order of the files in the page.
const shell=read('source/shell.html','utf8'),order=['try-out','enhanced','upscale','alpine'].map(n=>shell.indexOf('./'+n+'.js'))
assert(order.every((v,i)=>v>0&&(!i||v>order[i-1])))
console.log('Smoother picture and enhanced look: tried one at a time, kept where play stays smooth, the player decides')
