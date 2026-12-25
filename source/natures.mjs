// What drives each kind of animal, as data. The engine and the page weigh
// every decision with these numbers, so a kind needs no code of its own.
//
// drives: base, rise, hours. `base` is how much it matters when little presses,
//   0 to 1. `rise` is how need lifts it: 1 evenly, 4 stays low for long and then
//   shoots up. weight = base + (1 - base) * need^rise, so a full need outweighs
//   anything. `hours` is how long until the need is full (food and water).
// nature: a range, 0 to 1. Each animal has its own place in it, by its number.
//   bold lowers safety, fierce raises defend, social raises company, curious
//   raises look, playful raises play, patient keeps it at one thing for longer.
//   0.5 changes nothing.
// A kind starts from its diet, its form and its temperament in ecology.mjs. The
// rows below say where it departs from that: "drive base rise hours" with later
// numbers optional, or "nature low high".
// Run node source/natures.mjs after a change, then rebuild the engine.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {records} from './records.mjs'
export const driveNames='safety water food shelter defend company rest look play mate young build'.split(' ')
export const natureNames='bold fierce curious playful social patient'.split(' ')
const read=n=>readFileSync(new URL('../public/'+n+'.js',import.meta.url),'utf8')
const [species,profiles]=Function(read('wild')+'\n'+read('lives')+'\nreturn [species,lifeProfiles]')()
const kinds=records(species)
const has=(list,v)=>list.includes(v)
export const table=profiles.map((p,i)=>{
 const hunter=p.food==='hunt',crowd=has(['herd','flock','school','colony','bloom'],p.form),kin=has(['pack','pride','family','pod','sounder','coalition'],p.form)
 const {play=.12,watch=.12}=p.temper||{},stands=p.temper?.escape==='stand'
 const drives={
  safety:[{shy:.65,curious:.58,bold:.4}[p.response]-(stands?.12:0),1],
  water:[.3,1,24],
  food:[hunter?.15:.32,hunter?1.6:1,24],
  shelter:[has(['den','burrow','lodge','nest'],p.home)?.35:p.home==='range'?.12:.22,1],
  defend:[.3,1],
  company:[crowd?.4:kin?.42:p.form==='solo'?.03:.25,1],
  rest:[hunter?.45:.22,1],
  look:[+(.12+.25*watch).toFixed(3),1],
  play:[+Math.min(1,.5*play).toFixed(3),1],
  mate:[.4,1],young:[kin||crowd?.5:.35,1],
  // Something of its own to build, such as a dam. None of these kinds does yet.
  build:[0,1]}
 const f=p.fierce??.1,r=n=>+Math.max(0,Math.min(1,n)).toFixed(3)
 const nature={
  bold:{shy:[.2,.6],curious:[.35,.75],bold:[.55,.95]}[p.response],
  fierce:[r(.6*f),r(1.4*f)],
  curious:{shy:[.1,.5],curious:[.45,.9],bold:[.2,.65]}[p.response],
  playful:[r(.45*play),r(1.55*play)],
  social:crowd?[.5,1]:kin?[.45,.95]:p.form==='solo'?[0,.3]:[.3,.7],
  patient:hunter?[.4,.8]:p.scale>1.2?[.45,.85]:p.scale<.6?[.1,.5]:[.3,.7]}
 // Its record says where it departs from that.
 for(const [key,q] of Object.entries(kinds[i].drives||{})){assert(drives[key],species[i]+': '+key);['base','rise','hours'].forEach((k,n)=>{if(q[k]!==undefined)drives[key][n]=q[k]})}
 for(const [key,q] of Object.entries(kinds[i].nature||{})){assert(nature[key],species[i]+': '+key);nature[key]=[...q]}
 for(const [key,[base,rise]] of Object.entries(drives))assert(base>=0&&base<=1&&rise>=1&&rise<=4,species[i]+': '+key)
 for(const [key,[lo,hi]] of Object.entries(nature))assert(lo>=0&&lo<=hi&&hi<=1,species[i]+': '+key)
 return {drives,nature}
})
function output(path,content){
 const file=new URL('../'+path,import.meta.url)
 if(process.argv.includes('--check'))assert(readFileSync(file,'utf8')===content,path+' is out of date. Run node source/natures.mjs')
 else writeFileSync(file,content)
}
// Minds that are no animal of the engine: people, cars and Titans. The page
// weighs their decisions with the same rule. Whatever a row leaves out is as
// in `person`.
const plain={
 drives:{safety:[.55,1],water:[.3,1,24],food:[.25,1,24],shelter:[.25,1],defend:[.3,1],company:[.3,1],rest:[.25,1],look:[.2,1],play:[.08,1],mate:[.1,1],young:[.5,1],build:[0,1]},
 nature:{bold:[.3,.7],fierce:[.1,.3],curious:[.3,.7],playful:[.1,.4],social:[.3,.7],patient:[.3,.7]}}
const other=(drives={},nature={})=>({drives:{...plain.drives,...drives},nature:{...plain.nature,...nature}})
const titan=(drives={},nature={})=>other({safety:[0,1],food:[0,1],water:[0,1],shelter:[0,1],mate:[0,1],young:[0,1],play:[0,1],rest:[.25,1],look:[.12,2],defend:[.08,2],company:[.1,1],...drives},{bold:[.8,1],curious:[.2,.7],fierce:[.3,.6],...nature})
export const others={
 person:other(),
 car:other({safety:[.6,1],company:[0,1],play:[0,1],mate:[0,1]},{fierce:[0,.1]}),
 // Titans, a row for each kind in titan-kinds.js that differs from the first.
 // rest: how content one is on its round. defend: its country, and itself.
 // look: somebody small down there. company: friends, and laying down a hand.
 titan:titan(),
 'titan 0':titan({rest:[.3,1]},{patient:[.8,1],curious:[.1,.5]}),
 'titan 1':titan({defend:[.12,2]},{fierce:[.6,1],social:[.1,.5]}),
 'titan 2':titan({look:[.13,2]},{curious:[.4,.8]}),
 'titan 3':titan({look:[.13,2],defend:[.05,2.4]},{fierce:[0,.1],curious:[.6,1],social:[.8,1],bold:[.7,1]}),
 'titan 4':titan({look:[.09,2]},{fierce:[.6,1],social:[0,.1]}),
 'titan 5':titan({look:[.13,2]},{fierce:[.5,.9],curious:[.5,.9],patient:[.1,.4]})}
const f=n=>n.toFixed(3).replace(/0+$/,'').replace(/\.$/,'.0')+'f'
output('source/natures.h',`// Generated by node source/natures.mjs
#pragma once
namespace natures {
enum Drive{${driveNames.join(',')},Drives};
enum Nature{${natureNames.join(',')},Natures};
struct Row{float drives[Drives][2],hours[2],nature[Natures][2];}; // base, rise; water, food; low, high
inline const Row rows[]={
${table.map(({drives,nature},i)=>` {{${driveNames.map(k=>`{${f(drives[k][0])},${f(drives[k][1])}}`)}},{${f(drives.water[2])},${f(drives.food[2])}},{${natureNames.map(k=>`{${nature[k].map(f)}}`)}}}, // ${species[i]}`).join('\n')}
};
}
`)
output('public/natures.js',`// Generated by node source/natures.mjs. What drives each kind of animal: base,
// rise and hours of each drive, and the range of each side of its nature.
globalThis.natures=(()=>{
 const rows=${JSON.stringify(table.map(({drives,nature})=>[driveNames.map(k=>drives[k]),natureNames.map(k=>nature[k])]))}
 const others=${JSON.stringify(Object.fromEntries(Object.entries(others).map(([k,{drives,nature}])=>[k,[driveNames.map(d=>drives[d]),natureNames.map(d=>nature[d])]])))}
 const drives=${JSON.stringify(driveNames)},natures=${JSON.stringify(natureNames)}
 // The one rule by which a need is weighed, the same as weigh() in drives.h.
 const lift=(n,rise)=>{n=Math.max(0,Math.min(1,n));const k=Math.floor(rise),a=n**k;return a+(rise-k)*(a*n-a)}
 const weigh=(base,rise,need)=>base+(1-base)*lift(need,rise)
 return {drives,natures,weigh,of(type){const r=rows[type]||others[type];return r&&{drives:Object.fromEntries(drives.map((k,i)=>[k,r[0][i]])),nature:Object.fromEntries(natures.map((k,i)=>[k,r[1][i]]))}}}
})()
`)
