// The new-build notice and the refresh. A reload must never come before the
// save, and must never happen without a press.
import {readFileSync as read} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {release} from '../worker/release.js'
import {changelogProblem} from '../scripts/check-changelog.mjs'
const shell=read('source/shell.html','utf8'),now=release(shell)
// Open games learn about a release from this number alone.
assert.equal(now.build,Number(shell.match(/data-release="(\d+)"/)[1]),'bump flight.js with every release')
assert(now.build>=233&&now.title.length>3,'the shell names its own build')
assert.deepEqual(release('nothing here'),{build:0,title:''})
assert.equal(changelogProblem(shell),'')
// A release may leave any one script alone, as build 239 did with flight.js.
const note=n=>'<article data-release="'+n+'">\n <h3>T'+n+'</h3><p>x</p></article>',files='<script src="./flight.js?v=238"></script><script src="./forge.js?v=239"></script>'
assert.deepEqual(release(note(239)+note(238)+files),{build:239,title:'T239'})
assert.equal(changelogProblem(note(239)+note(238)+files),'')
assert.match(changelogProblem(note(238)+files),/stamped v239/)
assert.match(changelogProblem(note(238)+note(239)),/out of order/)
const code=read('public/game-update.js','utf8')
function page({shared=false,name='',room='',field='',settle=async()=>{}}={}){
 const els={},log=[],timers=[];let clock=1e7
 const $=id=>els[id]??={hidden:true,textContent:'',classList:{add(){},remove(){}},addEventListener(k,f){this['on'+k]=f}}
 const box={$,console,room,fieldSession:field,started:true,paused:false,s:{},reply:{build:300,title:'Now'},
  account:{shared,name},forge:{queued:()=>false},pad:{using:true,legend:t=>t},toggleMenu:()=>log.push('menu'),
  worlds:{settle:async()=>{log.push('save');await settle();log.push('saved')}},
  document:{hidden:false,querySelector:q=>q==='[data-release]'?{dataset:{release:'300'}}:null,addEventListener(){}},location:{reload:()=>log.push('reload')},
  performance:{now:()=>clock},matchMedia:()=>({matches:false}),requestAnimationFrame:f=>f(),AbortSignal,
  setTimeout:f=>(timers.push(f),timers.length),clearTimeout(){},setInterval:f=>{box.tick=f},
  DOMParser:class{parseFromString(t){return {body:{textContent:t.replace(/&amp;/g,'&')}}}},
  fetch:async()=>{log.push('ask');if(box.reply instanceof Error)throw box.reply;return {ok:!!box.reply,json:async()=>box.reply}}}
 box.globalThis=box
 vm.runInNewContext(code,box)
 const beat=async(ms=5000)=>{clock+=ms;box.tick();await new Promise(r=>setImmediate(r))}
 return {box,$,log,beat,async press(){await $('refreshGame').onclick();return log.filter(v=>v!=='ask')}}
}
let p=page()
await p.beat();await p.beat()
assert(p.$('updateButton').hidden&&p.$('updateNotice').hidden,'quiet on the live build')
assert.equal(p.log.filter(v=>v==='ask').length,1,'asks every few minutes, not every tick')
p.box.reply={build:299,title:'Older'};await p.beat(300000);assert(p.$('updateButton').hidden,'an older build is not an update')
p.box.reply={build:301,title:'Caves &amp; dragons'};p.box.paused=true
await p.beat(300000);await p.beat();assert(p.$('updateNotice').hidden,'not over a menu');assert(!p.$('updateButton').hidden)
assert.equal(p.$('updateLabel').textContent,'Build 301 · Caves & dragons')
p.box.paused=false;await p.beat();assert(!p.$('updateNotice').hidden)
p.$('updateNotice').hidden=true;p.box.reply={build:302,title:'More'}
await p.beat(300000);await p.beat();assert(p.$('updateNotice').hidden,'the next build stays quiet')
await p.beat(3600000);await p.beat();assert(!p.$('updateNotice').hidden,'one reminder an hour')
p.box.reply=Error('offline');await p.beat(300000);p.box.reply=null;await p.beat(300000);p.box.reply={build:'x'};await p.beat(300000)
assert.equal(p.box.gameUpdate.latest.build,302,'a bad answer changes nothing')
assert(!p.log.includes('reload'),'never reloads by itself')
assert.deepEqual(await p.press(),['save','saved','reload'])
// A failed save stays in the game until a second press.
p=page({settle:async()=>{throw Error('Storage full.')}})
assert.deepEqual(await p.press(),['save']);assert.match(p.$('refreshStatus').textContent,/Storage full/)
assert.deepEqual(await p.press(),['save','save','reload'])
p=page({settle:async()=>{throw Error('Storage full.')}})
await assert.rejects(p.box.gameUpdate.refresh(),/Storage full/,'other features hear why it stayed')
// Places that a reload would lose ask first.
for(const o of [{shared:true},{room:'abc'},{field:'mill'}]){
 p=page(o);assert.deepEqual(await p.press(),[],JSON.stringify(o));assert.match(p.$('refreshStatus').textContent,/Press again/)
 assert.deepEqual(await p.press(),['save','saved','reload'])
}
p=page({shared:true,name:'Vega',room:'abc'});assert.deepEqual(await p.press(),['save','saved','reload'])
console.log('Refresh and new-build notice passed')
