// The guide at /homepage: served by the built Worker, with every control
// resolved, every file it names present, and the newest notes included.
import {existsSync,readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {pack} from '../scripts/vite/client-bundle.mjs'
import worker from '../dist/server/index.js'
const get=path=>worker.fetch(new Request('https://test.local'+path),{})
const res=await get('/homepage')
assert.equal(res.status,200);assert.match(res.headers.get('content-type'),/^text\/html/)
const page=await res.text(),shell=read('source/shell.html','utf8')
const slash=await get('/homepage/')
assert.equal(slash.status,308);assert.equal(slash.headers.get('location'),'https://test.local/homepage')
// The main address still opens the game, packed.
assert.equal(await (await get('/')).text(),pack(process.cwd()).page)
assert(!/[{}]/.test(page),'a control was not written {controller|keyboard|touch}')
const controls=[...page.matchAll(/<kbd(?: class="path")? data-pad="([^"]*)" data-touch="([^"]*)">([^<]*)<\/kbd>/g)]
assert(controls.length>50);assert.equal(controls.length,page.match(/<kbd/g).length)
for(const [all,pad,,keys] of controls)assert(pad&&keys,all)
// A control inside a sentence can't be left out on any device.
for(const [p] of page.matchAll(/<p>[\s\S]*?<\/p>/g))assert(!p.includes('data-touch=""'),p)
for(const [,file] of page.matchAll(/(?:src|href)="\.\/([^"?#]+)/g))if(!['world','games','simulations','resources','api/play','home/trailer.mp4','home/events.mp4'].includes(file))assert(existsSync('public/'+file),file)
for(const [,id] of page.matchAll(/href="#([^"]+)"/g))assert(page.includes('id="'+id+'"'),id)
const builds=[...page.matchAll(/<span>Build (\d+)<\/span>/g)].map(m=>Number(m[1]))
assert.equal(builds.length,6);assert.equal(builds[0],Number(shell.match(/data-release="(\d+)"/)[1]))
console.log('Homepage: '+controls.length+' controls, newest note is build '+builds[0])
