// The number tables behind ASTC, and what happens on cards that cannot pack.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
let saved=null
const load=()=>{const g={};Function('globalThis','localStorage',read('public/texture-pack.js'))(g,{getItem:()=>saved});return g.texturePack}
const pack=load()
// Every group of five base-3 digits has a code, and all codes differ.
const digits=pack.digits()
assert.equal(digits.length,243)
assert(digits.every(v=>v>=0&&v<256));assert.equal(new Set(digits).size,243)
// Short groups drop the bits past their last digit, so those must be zero.
assert(digits.slice(0,3).every(v=>v<4));assert(digits.slice(0,27).every(v=>v<32))
assert.deepEqual(digits.slice(0,3),[0,1,2])
// The nearest of 192 steps is never more than one away, and both ends are exact.
const steps=pack.steps()
assert.equal(steps.length,256);assert.equal(steps[0]>>8,0);assert.equal(steps[255]>>8,255)
steps.forEach((v,i)=>{assert((v&255)<192);assert(Math.abs((v>>8)-i)<=1,`step ${i}`)})
// A card without a format, a software renderer and the switch all say no.
const card=(name,has)=>({RENDERER:1,getParameter:()=>name,getExtension:k=>has.includes(k)?{}:null})
assert.equal(pack(card('Old card',[])),null)
assert.equal(pack(card('ANGLE (Google, Vulkan (SwiftShader Device))',['EXT_texture_compression_bptc'])),null)
saved='off';assert.equal(load()(card('Good card',['EXT_texture_compression_bptc'])),null)
// Load order, and exact numbers stay out.
const shell=read('source/shell.html')
assert(shell.indexOf('./texture-pack.js')>0&&shell.indexOf('./texture-pack.js')<shell.indexOf('./trees.js'))
assert(read('public/scene.js').includes("if(i!==2)pack?.swap("),'range.webp holds heights')
console.log('Texture packing tables, refusals and load order pass')
