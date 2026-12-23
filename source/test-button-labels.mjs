// Every controller label must stand on a button the game still has, name a
// real key, and disappear when the controller is put down.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import vm from 'node:vm'
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
const page=read('source/shell.html'),scripts=readdirSync(new URL('../public',import.meta.url)).filter(f=>f.endsWith('.js')&&f!=='button-labels.js').map(f=>read('public/'+f)).join('\n')
assert(page.indexOf('button-labels.css')>0&&page.indexOf('src="button-labels.js')>0||/button-labels\.js/.test(page))

// A page small enough to follow by hand.
const nodes={},body={}
const node=id=>nodes[id]??={id,dataset:{},attributes:{},textContent:id,hidden:false,
 getAttribute(n){return this.attributes[n]??null},hasAttribute(n){return n in this.attributes},
 setAttribute(n,v){this.attributes[n]=v},removeAttribute(n){delete this.attributes[n]}}
const document={hidden:false,body,activeElement:body,getElementById:id=>nodes[id]||null,
 createElement:()=>({setAttribute(){},style:{}}),
 querySelectorAll(where){
  if(where==='[data-pad-text]')return Object.values(nodes).filter(n=>n.dataset.padText)
  if(where.startsWith('[data-button]'))return Object.values(nodes).filter(n=>n.attributes['data-button']||n.attributes['data-word'])
  return where.split(',').map(w=>/^#(\w+)$/.exec(w)?.[1]).filter(id=>id&&nodes[id]).map(id=>nodes[id])
 }}
const names={A:'×',B:'○',X:'□',Y:'△',LB:'L1',RB:'R1',LT:'L2',RT:'R2',Start:'Options'}
let playstation=true
const pad={using:false,touchpad:true,legend:t=>playstation?t.replace(/\b(LB|RB|LT|RT|Start|A|B|X|Y)\b/g,k=>names[k]):t}
const env={document,pad,s:{wings:false},performance:{now:()=>0},requestAnimationFrame(){},innerWidth:1280,Map,garden:{choosing:false}}
vm.createContext(env);vm.runInContext(read('public/button-labels.js'),env)
const {refresh,collect,rules}=env.buttonLabels

const ids=[...new Set(rules.flatMap(([where])=>[...where.matchAll(/#(\w+)/g)].map(m=>m[1])))]
for(const id of ids)assert(new RegExp('id="'+id+'"|[\'"`]'+id+'[\'"`]|#'+id+'\\b').test(page+scripts),id+' is not in the game any more')
// God mode answers for each of its own buttons.
const god=read('public/god.js'),cases=[...god.slice(god.indexOf('function button(id)'),god.indexOf('function guide()')).matchAll(/case '(\w+)'/g)].map(m=>m[1])
for(const id of cases)assert(ids.includes(id),id+' has a key in god.js but no label')
for(const [where,key] of rules)if(typeof key==='string')
 for(const part of key.split(/ \+ | /))assert(/^(A|B|X|Y|LB|RB|LT|RT|L3|R3|Start|View|Touchpad|[↑↓←→])$/.test(part),where+' names '+key)

for(const id of ['menuBack','resumeGame','close','godToggle','seedDone'])node(id)
const help=node('help');help.textContent='Press 9';help.dataset.padText='Press LT'
collect();refresh(0)
assert.equal(nodes.menuBack.attributes['data-button'],undefined,'nothing without a controller')
pad.using=true;refresh(1)
assert.equal(nodes.menuBack.attributes['data-button'],'○')
assert.equal(nodes.resumeGame.attributes['data-button'],'Options')
assert.equal(nodes.close.attributes['data-word'],'Close')
assert.equal(nodes.seedDone.attributes['data-button'],'○')
assert.equal(nodes.godToggle.attributes['data-button'],undefined,'God mode is closed')
assert.equal(help.textContent,'Press L2')
assert.equal(nodes.menuBack.textContent,'menuBack','the words themselves never change')
env.godMode={active:true,button:id=>id==='godToggle'?'LB':''};refresh(2)
assert.equal(nodes.godToggle.attributes['data-button'],'L1')
env.s.wings=true;refresh(3)
assert.equal(nodes.seedDone.attributes['data-button'],undefined,'B descends in the air')
pad.using=false;refresh(4)
assert(Object.values(nodes).every(n=>!('data-button' in n.attributes)&&!('data-word' in n.attributes)))
assert.equal(help.textContent,'Press 9')
playstation=false;pad.using=true;refresh(5)
assert.equal(nodes.menuBack.attributes['data-button'],'B')
assert.equal(help.textContent,'Press LT')
console.log(rules.length+' button labels match the game')
