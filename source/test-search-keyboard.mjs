// The controller's keyboard: every key can be reached in a few presses, a held
// stick repeats, remembered text acts as selected, and dead letters are marked.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const bench=read('workbench.js'),code=bench.slice(bench.indexOf('const padText='))
let focused=null
const element=tag=>({tag,children:[],classes:new Set(),style:{},textContent:'',
 get firstChild(){return this.children[0]},append(...e){for(const c of e){c.parent=this;this.children.push(c)}},
 remove(){this.parent.children.splice(this.parent.children.indexOf(this),1)},setAttribute(){},focus(){focused=this},
 classList:{toggle(){}}})
const make=tag=>{const e=element(tag);e.classList={toggle:(n,on)=>on?e.classes.add(n):e.classes.delete(n)};return e}
const dialog=make('dialog'),events=[]
const field=(value,maxLength=-1)=>({value,maxLength,getClientRects:()=>[1],closest:()=>dialog,focus(){focused=this},dispatchEvent:e=>events.push(e.type)})
const env=vm.createContext({document:{createElement:make},pad:{legend:s=>s},Event:class{constructor(type){this.type=type}}})
const padText=vm.runInContext(code+';padText',env)
let now=0
const names=[...'1234567890QWERTYUIOPASDFGHJKL','⌫',...'ZXCVBNM','Space','Clear','Done']
const box=()=>dialog.children[0],text=()=>box().firstChild.textContent,key=()=>names[box().children.indexOf(focused)-1]
const frame=(keys=[],x=0,y=0,pitch=0,ms=16,edge=keys)=>padText.move(now+=ms,Object.fromEntries(edge.map(k=>[k,true])),Object.fromEntries(keys.map(k=>[k,true])),x,y,pitch)
const tap=(...k)=>{frame(k);frame()}

// The way to every key and back, by D-pad alone.
let el=field('');padText.open(el);assert.equal(key(),'G','starts in the middle')
const steps={12:0,13:0,14:0,15:0},dist=new Map([['G',[]]]),queue=['G']
while(queue.length){
 const from=queue.shift()
 for(const d of [12,13,14,15]){
  padText.dismiss();padText.open(el)
  for(const k of [...dist.get(from),d])tap(k)
  if(!dist.has(key())){dist.set(key(),[...dist.get(from),d]);queue.push(key())}
 }
}
assert.equal(dist.size,names.length,'every key can be reached')
const far=Math.max(...[...dist.values()].map(p=>p.length));assert(far<=7,'farthest key is '+far+' presses away')
// Going over a wide key and back returns to the same letter.
padText.dismiss();padText.open(el)
for(const start of [[],[15],[15,15]]){
 padText.dismiss();padText.open(el);for(const k of start)tap(k)
 const at=key();tap(13);tap(13);tap(12);tap(12);assert.equal(key(),at)
}
padText.dismiss();padText.open(el);tap(12);for(let i=0;i<4;i++)tap(14)
assert.equal(key(),'Q');tap(14);assert.equal(key(),'P','a row wraps onto itself')

// A stick pointing mostly right goes right, and holding it repeats.
padText.dismiss();padText.open(el)
frame([],.8,.6);assert.equal(key(),'H');frame([],.8,.6);assert.equal(key(),'H','one step at first')
frame([],.8,.6,0,300);assert.equal(key(),'J');frame([],.8,.6,0,110);assert.equal(key(),'K');frame()
// Typing, space on RB, erase on X, and erase repeating only for a press made here.
frame([2],0,0,0,900,[]);assert.equal(text(),'','a button still held from opening erases nothing');frame()
tap(0);tap(5);tap(0);assert.equal(text(),'K K')
frame([2]);assert.equal(text(),'K ');frame([2],0,0,0,100,[]);assert.equal(text(),'K ');frame([2],0,0,0,400,[]);assert.equal(text(),'K')
frame();tap(3);assert.equal(el.value,'K');assert.deepEqual(events.splice(0),['input','change']);assert.equal(dialog.children.length,0);assert.equal(focused,el)
// Cancelling leaves an ordinary field alone, and its length limit holds.
el=field('ABCD',5);padText.open(el);tap(0);tap(0);assert.equal(text(),'ABCDG');tap(1);assert.equal(el.value,'ABCD')
assert.equal(events.length,0)

// A live search follows each letter; remembered text acts as selected.
let moved=0,chosen=0
const live={next:()=>new Set('e '),step:d=>moved+=d,choose:()=>chosen++}
const search=value=>{padText.dismiss();events.length=0;el=field(value);padText.open(el,{fresh:true,live})}
const dead=()=>names.filter((n,j)=>box().children[j+1].classes.has('nowhere'))
search('CAVE');assert.equal(dead().length,0,'nothing is greyed out before starting over')
tap(0);assert.equal(el.value,'G');assert(!dead().includes('E')&&!dead().includes('Space')&&dead().includes('Q')&&!dead().includes('⌫')&&!dead().includes('Done'))
tap(0);assert.equal(el.value,'GG')
search('CAVE');tap(2);assert.equal(el.value,'')
search('CAVE');tap(5);tap(0);assert.equal(el.value,'CAVE G')
frame([],0,0,1);frame([],0,0,1);assert.equal(moved,1);frame([],0,0,1,400);assert.equal(moved,2);frame()
events.length=0;tap(3);assert.equal(events.length,0,'going to the results keeps the highlighted one')
search('CAVE');tap(7);assert.equal(chosen,1)
padText.dismiss()

// The last search is one browser setting, outside every world.
assert(!read('world-vault.js').includes('nmc.lastSearch'))
console.log('Search keyboard passed: '+names.length+' keys, at most '+far+' presses from the start')
