// The packed page of the live site against the files it is made from.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import vm from 'node:vm'
import {pack,FOLDER} from '../scripts/vite/client-bundle.mjs'
import {packed} from '../worker/packed.js'
import {homepage} from '../worker/homepage.js'
import {release} from '../worker/release.js'
const shell=read('source/shell.html','utf8'),{page,files}=pack(process.cwd())
const wanted=[...shell.matchAll(/<script src="\.\/([^"?]+)/g)].map(m=>m[1])
// Every script once, in the order of the page. The first one stands in the page itself.
const tags=[...page.matchAll(/<script src="\.\/([^"]+)"/g)].map(m=>m[1])
const inside=path=>JSON.parse(files.get(path+'.map')).sections.map(s=>s.map.sources[0].slice(3))
assert.deepEqual(['voyage.js',...tags.flatMap(inside)],wanted)
assert(tags.length<20&&tags.length>5,tags.length+' files')
let before=0
for(const file of wanted.slice(1))before+=read('public/'+file).length
assert(tags.reduce((n,path)=>n+files.get(path).length,0)<.8*before,'smaller than the sources')
// Top-level names are what the files share. They must keep them.
const all=tags.map(path=>files.get(path).toString()).join('\n')
for(const name of ['earthBoot','alpine','mobileDisplay','begin','trail','fieldcraft','giants'])assert.match(all,new RegExp('(?:const|let|function) [^;]*\\b'+name+'\\b'),name)
for(const path of tags){new vm.Script(files.get(path).toString(),{filename:path});assert(files.get(path).toString().startsWith(';\n'),'no file makes its neighbours strict')}
for(const m of page.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1])
// Whatever the page, a script or a style names in the folder is there.
const named=[page,all,...[...files].filter(([p])=>p.endsWith('.css')).map(([,d])=>d.toString())].flatMap(text=>[...text.matchAll(/build\/[\w./-]+/g)].map(m=>m[0]))
assert(named.length>20)
for(const path of named)assert(files.has(path),path+' is not packed')
assert(!/earth3d\.wasm\?v=|hull\.bin\?v=|\.css\?v=/.test(page+all),'nothing is left to a ?v= number that has its content in its address')
const css=files.get([...files.keys()].find(p=>p.endsWith('.css'))).toString()
for(const [,path] of css.matchAll(/url\(["']?([^)"']+)/g))assert(/^(\.\.\/|data:|#|https?:)/.test(path),path)
assert.deepEqual([...pack(process.cwd()).files.keys()],[...files.keys()],'the same files give the same addresses')
// The newest notes stay, the others are complete in their own file.
const count=text=>text.match(/data-release="/g)?.length||0,older=files.get([...files.keys()].find(p=>p.includes('/notes.'))).toString()
assert.equal(count(page)+count(older),count(shell));assert(count(page)>=6)
assert.deepEqual(release(page),release(shell))
const guide=read('source/homepage.html','utf8');assert.equal(homepage(guide,page),homepage(guide,shell))
for(const id of [...shell.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]))assert(page.includes('id="'+id+'"'),id)
// An older page still gets its maps, under the plain name and not to keep.
const assets={fetch:async url=>new URL(url).pathname==='/hull.bin'?new Response('hull',{headers:{etag:'1','cache-control':'public'}}):new Response('',{status:404})}
const ask=path=>packed(new Request('https://game.test/'+path),assets)
let r=await ask(FOLDER+'/0123456789/hull.bin')
assert.equal(await r.text(),'hull');assert.equal(r.headers.get('cache-control'),'no-store')
for(const path of [FOLDER+'/game-old.0123456789.js',FOLDER+'/0123456789/none.bin',FOLDER+'/0123456789/../x.js']){
 r=await ask(path);assert.equal(r.status,404);assert.equal(r.headers.get('cache-control'),'no-store')
}
console.log('Packed page passed: '+wanted.length+' scripts in '+(tags.length)+' files')
