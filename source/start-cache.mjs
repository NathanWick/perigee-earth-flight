// The engine takes two seconds to lay out the world, and hundreds of tests
// begin with the same one. The first test to need a start keeps the memory it
// left, and the others read it back. The name of the kept file is a hash of
// the engine, every file the start reads and the code of the start itself, so
// a change to any of them makes a new one. PERIGEE_START=fresh keeps nothing.
import {createHash} from 'node:crypto'
import {closeSync,mkdirSync,openSync,readFileSync,readSync,readdirSync,renameSync,rmSync,statSync,writeSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
const PAGE=4096,DAY=864e5
export const folder=join(tmpdir(),'perigee-start')
const open=module=>new WebAssembly.Instance(module).exports
const bytes=m=>new Uint8Array(m.memory.buffer)
// The stretches of memory that differ from an engine that has done nothing.
function changes(now,then){
 const runs=[]
 for(let p=0;p<now.length;p+=PAGE){
  const was=p<then.length?then.subarray(p,p+PAGE):new Uint8Array(PAGE)
  if(!Buffer.compare(now.subarray(p,p+PAGE),was))continue
  const last=runs.at(-1)
  if(last&&last[0]+last[1]===p)last[1]+=PAGE;else runs.push([p,PAGE])
 }
 return runs
}
function keep(path,module,m){
 const now=bytes(m),runs=changes(now,bytes(open(module)))
 mkdirSync(folder,{recursive:true})
 for(const name of readdirSync(folder))try{if(Date.now()-statSync(join(folder,name)).mtimeMs>DAY)rmSync(join(folder,name))}catch{}
 // Written aside and renamed, so nobody reads half a file.
 const aside=path+'.'+process.pid,head=new Float64Array([now.length,runs.length,...runs.flat()])
 const fd=openSync(aside,'w')
 try{
  const write=part=>{for(let at=0;at<part.length;)at+=writeSync(fd,part,at,part.length-at)}
  write(new Uint8Array(head.buffer))
  for(const [at,n] of runs)write(now.subarray(at,at+n))
 }finally{closeSync(fd)}
 renameSync(aside,path)
}
function recall(path,m){
 let fd
 try{fd=openSync(path,'r')}catch{return false}
 try{
  const fill=into=>{for(let at=0;at<into.length;){const n=readSync(fd,into,at,into.length-at,null);if(!n)throw Error('The kept start '+path+' is cut short');at+=n}}
  const size=new Float64Array(2);fill(new Uint8Array(size.buffer))
  const runs=new Float64Array(2*size[1]);fill(new Uint8Array(runs.buffer))
  const more=size[0]-m.memory.buffer.byteLength
  if(more>0)m.memory.grow(more/65536)
  const memory=bytes(m)
  for(let i=0;i<runs.length;i+=2)fill(memory.subarray(runs[i],runs[i]+runs[i+1]))
  return true
 }finally{closeSync(fd)}
}
// `start` gets the engine and must depend on nothing but `files` and `choices`.
export function started(start,files=[],choices=''){
 const engine=readFileSync('public/earth3d.wasm'),module=new WebAssembly.Module(engine),m=open(module)
 if(process.env.PERIGEE_START==='fresh'){start(m);return m}
 const hash=createHash('sha256').update(engine).update(readFileSync(fileURLToPath(import.meta.url))).update(start.toString()).update(JSON.stringify([files,choices]))
 for(const file of files)hash.update(readFileSync(file))
 const path=join(folder,hash.digest('hex').slice(0,32))
 if(!recall(path,m)){
  start(m)
  // A full disk only means that the next test starts the engine again.
  try{keep(path,module,m)}catch(e){console.warn('This start was not kept:',e.message)}
 }
 return m
}
