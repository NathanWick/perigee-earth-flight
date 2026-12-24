// The trailers on /homepage: parts are joined and cut to the range a browser
// asks for, and the list of parts matches the files that ship.
import {readFileSync as read,statSync} from 'node:fs'
import assert from 'node:assert/strict'
import {film} from '../worker/film.js'
import films from '../worker/film-parts.js'
const whole=Uint8Array.from({length:1000},(_,i)=>i*7%251),cuts=[0,300,301,1000]
const fake=cuts.slice(1).map((end,i)=>({path:'/part'+i,size:end-cuts[i]})),opened=[]
const open=async path=>{
 opened.push(path);const i=Number(path.slice(5)),data=whole.slice(cuts[i],cuts[i+1])
 return new Response(new ReadableStream({start(c){for(let k=0;k<data.length;k+=64)c.enqueue(data.slice(k,k+64));c.close()}}))
}
const ask=(range,method='GET')=>film(new Request('https://test.local/home/trailer.mp4',{method,headers:range?{range}:{}}),fake,open)
for(const [range,from,to] of [['bytes=0-1',0,1],['bytes=0-',0,999],['bytes=299-301',299,301],['bytes=300-300',300,300],['bytes=640-',640,999],['bytes=-5',995,999],['bytes=900-5000',900,999]]){
 const got=await ask(range);assert.equal(got.status,206,range)
 assert.equal(got.headers.get('content-range'),`bytes ${from}-${to}/1000`);assert.equal(got.headers.get('content-length'),String(to-from+1))
 assert.deepEqual(new Uint8Array(await got.arrayBuffer()),whole.slice(from,to+1),range)
}
// A part before the range is never fetched.
opened.length=0;await (await ask('bytes=640-650')).arrayBuffer();assert.deepEqual(opened,['/part2'])
const all=await ask();assert.equal(all.status,200);assert.equal(all.headers.get('accept-ranges'),'bytes');assert.deepEqual(new Uint8Array(await all.arrayBuffer()),whole)
assert.equal((await ask('bytes=1000-')).status,416)
const head=await ask('bytes=0-9','HEAD');assert.equal(head.status,206);assert.equal((await head.arrayBuffer()).byteLength,0)
for(const [name,parts] of Object.entries(films)){
 // Cloudflare refuses a static file over 25 MB.
 for(const part of parts){const {size}=statSync('public'+part.path);assert.equal(size,part.size,part.path);assert(size<25*1024*1024,part.path)}
 // The header must come first, or a browser fetches the whole film to start.
 const start=read('public'+parts[0].path).toString('latin1');assert.equal(start.slice(4,8),'ftyp')
 assert(start.indexOf('moov')>0&&start.indexOf('moov')<start.indexOf('mdat'))
 console.log(name+': '+parts.length+' parts, '+(parts.reduce((n,p)=>n+p.size,0)/1048576).toFixed(1)+' MB')
}
