// What a player did, added up from the signals for the owner's visitor list.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import vm from 'node:vm'
const code=read('public/signals.js','utf8'),deedCode=read('public/deeds.js','utf8')
const make=code.slice(code.indexOf('const createSignals'),code.indexOf('// Ground covered'))
const box=vm.createContext({console,performance})
vm.runInContext(make+';globalThis.signals=createSignals()',box)
vm.runInContext(deedCode.slice(0,deedCode.indexOf('globalThis.deeds=')),box)
let at='Pinecrest',clock=0
const {signals}=box,deeds=box.createDeeds(signals,()=>at,()=>clock),take=()=>{const t=deeds.take();return {back:t.back,out:JSON.parse(JSON.stringify(t.out))}}
deeds.look();deeds.look();clock=10000
for(let i=0;i<3;i++)signals.report('fell',{value:7})
signals.report('travel',{metres:.4,by:'foot'});signals.report('travel',{metres:12.2,by:'foot'});signals.report('travel',{metres:.2,by:'ship'})
signals.report('animal',{by:'other',outcome:'killed',species:'Hare'});signals.report('animal',{by:'player',outcome:'hurt',species:'Hare'});signals.report('animal',{by:'player',outcome:'killed',species:'Hare'})
signals.report('vehicle',{driver:'other',outcome:'wrecked',kind:'buggy'});signals.report('power',{name:'Meteor'});signals.report('game',{name:'Farm'})
at='Juniper City';deeds.look();clock=12000
const first=take()
assert.deepEqual(first.out,[['went','Pinecrest',1,12],['fell','',3,2],['travel','foot',13,2],['killed','Hare',1,2],['power','Meteor',1,2],['game','Farm',1,2],['went','Juniper City',1,2]])
// What the server did not get comes back and is added to what came since.
signals.report('fell');signals.report('photo');first.back()
const again=take().out;assert.equal(again.find(d=>d[0]==='fell')[2],4);assert(again.some(d=>d[0]==='photo'))
assert.deepEqual(take().out,[])
for(let i=0;i<99;i++)signals.report('catch',{species:'Fish '+i});assert.equal(take().out.length,40)
// Each deed has its words on the page, and each signal is really reported.
const page=read('public/home/home.js','utf8'),words=page.slice(page.indexOf('const did={'),page.indexOf('const open='))
const known=[...deedCode.matchAll(/note\('(\w+)'|'(killed|struck|flooded|wrecked)'/g)].map(m=>m[1]||m[2]).concat(/for\(const what of \[([^\]]+)/.exec(deedCode)[1].replaceAll("'",'').split(','))
for(const what of known)assert(new RegExp('\\b'+what+':').test(words),what+' has no words in home.js')
assert(read('public/divine.js','utf8').includes("report('power'")&&read('public/games.js','utf8').includes("report('game'"))
console.log('Deeds: '+new Set(known).size+' kinds, added up, handed over once')
