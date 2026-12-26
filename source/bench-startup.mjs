// How long a player waits. Puts a fast HTTP/2 server with compression in front
// of a running game, the way the live site has one, then opens the page in a
// fresh browser and again with its cache.
//   npm run build && npm start -- --port 3000
//   node source/bench-startup.mjs http://127.0.0.1:3000 [plain|home|phone] [runs]
import {createSecureServer} from 'node:http2'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {createHash,X509Certificate} from 'node:crypto'
import {createRequire} from 'node:module'
import {connect as netConnect,createServer} from 'node:net'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {zstdCompressSync,constants} from 'node:zlib'
const {chromium}=createRequire(import.meta.url)('playwright')
const [origin='http://127.0.0.1:3000',only='',times='1']=process.argv.slice(2)
// Bits a second, milliseconds there and back, how much slower the processor is.
const lines={plain:null,home:[50e6,30,1],phone:[10e6,80,4]}
const folder=mkdtempSync(join(tmpdir(),'startup-')),key=join(folder,'key'),cert=join(folder,'cert')
execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-days','2','-subj','/CN=localhost'],{stdio:'ignore'})
const kept=new Map()
async function file(url){
 if(kept.has(url))return kept.get(url)
 const r=await fetch(origin+url,{redirect:'manual'}),head={},type=r.headers.get('content-type')||''
 for(const name of ['content-type','cache-control','etag','location'])if(r.headers.get(name))head[name]=r.headers.get(name)
 let body=Buffer.from(await r.arrayBuffer())
 if(body.length>800&&/text|javascript|json|svg|wasm/.test(type)){
  body=zstdCompressSync(body,{params:{[constants.ZSTD_c_compressionLevel]:3}});head['content-encoding']='zstd'
 }
 const got={status:r.status,head,body}
 if(!url.startsWith('/api/'))kept.set(url,got)
 return got
}
const server=createSecureServer({key:readFileSync(key),cert:readFileSync(cert)},async(q,a)=>{
 try{
  const got=await file(q.url)
  if(got.head.etag&&q.headers['if-none-match']===got.head.etag){a.writeHead(304,got.head);return a.end()}
  a.writeHead(got.status,got.head);a.end(q.method==='HEAD'?undefined:got.body)
 }catch{a.writeHead(502);a.end()}
}).listen(0,'127.0.0.1')
await new Promise(ok=>server.on('listening',ok))
// The line between the browser and the server: so many bits a second for the
// whole connection, and a delay each way. The browser's own slow-network
// setting lets many small files through too quickly.
let line=null,waiting=0
const wire=connect=>createServer({allowHalfOpen:true},near=>{
 const far=connect()
 for(const [from,to,speed] of [[near,far,.2],[far,near,1]]){
  // Pieces leave in the order they came, each when its turn on the line is over.
  const queue=[];let free=0,timer=0
  const pass=()=>{
   timer=0
   while(queue.length&&(!line||queue[0].at<=performance.now())){
    const {data}=queue.shift();waiting--
    if(!to.destroyed)data?to.write(data):to.end()
   }
   if(queue.length<16)from.resume()
   if(queue.length)timer=setTimeout(pass,Math.max(1,queue[0].at-performance.now()))
  }
  const put=data=>{
   const now=performance.now()
   if(line)free=Math.max(now,free)+(data?.length||0)*8/(line[0]*speed)*1000
   waiting++;queue.push({data,at:line?free+line[1]/2:now})
   if(queue.length>32)from.pause()
   if(!timer)pass()
  }
  from.on('data',put);from.on('end',()=>put(null))
  from.on('error',()=>to.destroy())
 }
})
const road=wire(()=>netConnect(server.address().port,'127.0.0.1')).listen(0,'127.0.0.1')
await new Promise(ok=>road.on('listening',ok))
const page='https://localhost:'+road.address().port+'/'
// Trust this one certificate. A browser that ignores a bad one keeps no cache.
const trust=createHash('sha256').update(new X509Certificate(readFileSync(cert)).publicKey.export({type:'spki',format:'der'})).digest('base64')
const browser=await chromium.launch({args:['--ignore-certificate-errors-spki-list='+trust]})
const middle=list=>list.sort((a,b)=>a-b)[list.length>>1]
async function open(context,shape){
 line=shape
 const tab=await context.newPage(),cdp=await context.newCDPSession(tab),sent={count:0,bytes:0,early:0}
 const errors=[];tab.on('pageerror',e=>errors.push(e.message))
 await cdp.send('Network.enable')
 if(line)await cdp.send('Emulation.setCPUThrottlingRate',{rate:line[2]})
 // The moment every script has run and the engine begins to load.
 await tab.addInitScript(()=>document.addEventListener('perigeeready',()=>{globalThis.scriptsReady=performance.now()}))
 let playing=false
 cdp.on('Network.loadingFinished',e=>{if(!playing)sent.bytes+=e.encodedDataLength})
 cdp.on('Network.requestWillBeSent',()=>{if(!playing)sent.count++})
 await tab.goto(page,{waitUntil:'commit'})
 await tab.waitForFunction(()=>typeof started!=='undefined'&&started,null,{timeout:90000,polling:50})
 playing=true
 const at=await tab.evaluate(()=>({play:performance.now(),
  html:performance.getEntriesByType('navigation')[0].responseEnd,scripts:globalThis.scriptsReady}))
 await tab.close()
 // Maps still on the line, and more than a gigabyte handed back, must not slow
 // the next visit.
 line=null
 for(let calm=0;calm<5;calm=waiting?0:calm+1)await new Promise(ok=>setTimeout(ok,500))
 return {...at,...sent,errors}
}
await (async()=>{const c=await browser.newContext({viewport:{width:900,height:500}});await open(c,null);await c.close()})()
for(const [name,line] of Object.entries(lines)){
 if(only&&only!==name)continue
 const seen={first:[],again:[]}
 for(let i=0;i<+times;i++){
  const context=await browser.newContext({viewport:{width:900,height:500}})
  seen.first.push(await open(context,line));seen.again.push(await open(context,line))
  await context.close()
 }
 for(const [visit,runs] of Object.entries(seen)){
  const of=k=>middle(runs.map(r=>r[k]))
  console.log([name,visit,'visit: page after',(of('html')/1000).toFixed(1)+' s, scripts ran after',(of('scripts')/1000).toFixed(1)+' s,','playing after',(of('play')/1000).toFixed(1)+' s,',of('count'),'requests,',(of('bytes')/1e6).toFixed(2),'MB'].join(' '))
  for(const e of new Set(runs.flatMap(r=>r.errors)))console.log('  error:',e)
 }
}
await browser.close();server.close();rmSync(folder,{recursive:true})
process.exit()
