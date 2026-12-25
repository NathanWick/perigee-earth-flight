// The page at /world must stand on the shared room's own land and keep its
// own save. When it stood on a new solo world's land it opened itself again as
// an ordinary room, and nothing gathered there was saved.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const file=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8')
const shared=file('coop.js').match(/const sharedRoom='([a-f0-9]{32})'/)[1]
const store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),key:i=>[...m.keys()][i],get length(){return m.size}}}
async function page(address){
 const at=new URL(address,'https://game.local'),element={hidden:true}
 const location={get pathname(){return at.pathname},get search(){return at.search},get hash(){return at.hash},href:at.href,origin:at.origin}
 const history={replaceState(_,__,to){const next=new URL(to,at);at.pathname=next.pathname;at.search=next.search;at.hash=next.hash}}
 const document={addEventListener(){},getElementById:id=>id==='preview'?null:element}
 const scope={document,location,history,localStorage:store(),sessionStorage:store(),crypto,playerSettings:{device:[],forWorld:()=>undefined}}
 const names=['globalThis','window',...Object.keys(scope),'setInterval','clearInterval']
 scope.globalThis=scope;scope.window={addEventListener(){}};scope.setInterval=()=>0;scope.clearInterval=()=>{}
 const run=(code,...more)=>Function(...names,...more.map(m=>m[0]),code)(...names.map(n=>scope[n]),...more.map(m=>m[1]))
 const openWorldVault=run(file('world-vault.js').split("\nif(typeof document!=='undefined'){")[0]+'\nreturn openWorldVault')
 scope.worldVault=openWorldVault(scope)
 run(file('account.js'),['openWorldVault',openWorldVault],['worldVault',scope.worldVault])
 await scope.account.open()
 const boot=run(file('boot.js')+'\nreturn earthBoot')
 return {account:scope.account,boot,vault:scope.worldVault.current.name,address:at.pathname+at.search+at.hash}
}
const other='0123456789ab4def0123456789abcdef',newer=other.slice(0,12)+'c'+other.slice(13)
const solo=await page('/')
assert.equal(solo.boot.land,true,'a new solo world stands on the newer land')
assert.equal(solo.account.shared,false);assert.equal(solo.account.room,'')
const world=await page('/world')
assert.equal(world.account.shared,true);assert.equal(world.account.room,shared,'account.js and coop.js name the same room')
assert.equal(world.vault,'Shared world')
assert.equal(world.boot.land,world.boot.landOf(shared),'the shared page opens on the land of its room')
// The room's own address is the shared world too, never an ordinary room.
for(const from of ['/#crew='+shared,'/world#crew='+shared.toUpperCase()]){
 const p=await page(from)
 assert.equal(p.account.shared,true,from);assert.equal(p.address,'/world');assert.equal(p.boot.land,p.boot.landOf(shared))
}
for(const key of [other,newer]){
 const p=await page('/world#crew='+key)
 assert.equal(p.account.shared,false);assert.equal(p.address,'/#crew='+key);assert.equal(p.boot.land,p.boot.landOf(key))
}
for(const trial of ['/world?dev=1','/world?sandbox=mill','/world?sim=storm','/?sim=storm#crew='+shared])assert.equal((await page(trial)).account.shared,false,trial)
console.log('The shared world opens on its own land, with its own save')
