// Runs the tests in scripts/tests.txt, as many at a time as there are cores,
// the slowest first so that none is left running alone at the end.
//   npm test                    every test
//   npm test -- titan ponds     those with one of these words in their name
//   npm run test:water          the water tests
//   --jobs=2    fewer at a time      --times   write the measured seconds down
//   --part=1/8  one of eight shares of about the same length, for GitHub's
//               computers in .github/workflows/tests.yml
// A test that fails runs once more by itself, since a few depend on chance or
// on the clock. Whatever needed that is named at the end.
import {spawn} from 'node:child_process'
import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {availableParallelism} from 'node:os'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=join(dirname(fileURLToPath(import.meta.url)),'..'),list=join(root,'scripts/tests.txt')
const LIMIT=15*60e3
const args=process.argv.slice(2),flags=args.filter(a=>a.startsWith('--')),words=args.filter(a=>!a.startsWith('--'))
const unknown=flags.filter(f=>!/^--(water|times|jobs=[1-9]\d*|part=[1-9]\d*\/[1-9]\d*)$/.test(f))
if(unknown.length)throw Error('Unknown option '+unknown.join(' '))
const rows=readFileSync(list,'utf8').split('\n').filter(l=>l&&!l.startsWith('#')).map(l=>{
 const [command,about,group]=l.split('|').map(v=>v.trim()),byHand=about==='by hand'
 if(!byHand&&!(+about>0)||group&&group!=='water')throw Error('scripts/tests.txt cannot be read here: '+l)
 return {command,file:command.split(' ')[0],byHand,seconds:+about,water:group==='water'}
})
const twice=rows.filter((r,i)=>rows.findIndex(q=>q.command===r.command)!==i).map(r=>r.command)
const known=new Set(rows.map(r=>r.file)),source=readdirSync(join(root,'source'))
const missing=source.filter(f=>/^test-.*\.mjs$/.test(f)&&!known.has(f)),gone=[...known].filter(f=>!source.includes(f))
if(twice.length||missing.length||gone.length){
 if(twice.length)console.error('Twice in scripts/tests.txt:',twice.join(', '))
 if(missing.length)console.error('Not in scripts/tests.txt:',missing.join(', '))
 if(gone.length)console.error('In scripts/tests.txt but not in source/:',gone.join(', '))
 process.exit(1)
}
const every=rows.filter(r=>!r.byHand&&(!flags.includes('--water')||r.water)&&(!words.length||words.some(w=>r.command.includes(w)))).sort((a,b)=>b.seconds-a.seconds)
// Each test in turn goes to the share with the least to do so far, so every
// computer works out the same shares by itself.
const [part,parts]=(flags.find(f=>f.startsWith('--part='))?.slice(7)||'1/1').split('/').map(Number)
if(part>parts)throw Error('There is no part '+part+' of '+parts)
const load=Array(parts).fill(0),chosen=every.filter(r=>{const least=load.indexOf(Math.min(...load));load[least]+=r.seconds;return least===part-1})
if(!chosen.length){console.error('No test has that in its name.');process.exit(1)}
if(!existsSync(join(root,'dist/server/index.js')))console.warn('The game is not built, so tests of the server will fail. Run npm run build first.')
const running=new Set()
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{for(const child of running)child.kill();process.exit(1)})
const run=test=>new Promise(done=>{
 const begun=Date.now(),said=[],[file,...rest]=test.command.split(' ')
 const child=spawn(process.execPath,[join('source',file),...rest],{cwd:root,stdio:['ignore','pipe','pipe']})
 running.add(child)
 let late=false
 const limit=setTimeout(()=>{late=true;child.kill('SIGKILL')},LIMIT)
 child.stdout.on('data',d=>said.push(d));child.stderr.on('data',d=>said.push(d))
 child.on('error',e=>said.push(Buffer.from(String(e))))
 child.on('close',code=>{
  clearTimeout(limit);running.delete(child)
  test.took=(Date.now()-begun)/1000
  if(late)said.push(Buffer.from('\nStopped after '+LIMIT/60e3+' minutes.'))
  test.said=Buffer.concat(said).toString();done(code===0)
 })
})
const tell=test=>console.log(`\n--- ${test.command}\n${test.said.trimEnd().split('\n').slice(-40).join('\n')}\n---`)
const jobs=+(flags.find(f=>f.startsWith('--jobs='))?.slice(7)||availableParallelism()),from=Date.now()
console.log(`${chosen.length} tests, ${jobs} at a time`)
const queue=[...chosen],failed=[];let count=0
await Promise.all(Array.from({length:jobs},async()=>{
 for(let test;test=queue.shift();){
  const ok=await run(test);count++
  if(!ok){failed.push(test);tell(test)}
  console.log(`${ok?'ok  ':'FAIL'} ${count}/${chosen.length} ${test.command} ${test.took.toFixed(1)} s`)
 }
}))
if(flags.includes('--times')){
 const took=new Map(chosen.filter(t=>!failed.includes(t)).map(t=>[t.command,Math.max(1,Math.round(t.took))]))
 writeFileSync(list,readFileSync(list,'utf8').split('\n').map(l=>{const [command]=l.split(' | ');return took.has(command)?l.replace(/\| \d+/,'| '+took.get(command)):l}).join('\n'))
}
const broken=[],lucky=[]
for(const test of failed){console.log('Once more by itself:',test.command);if(await run(test))lucky.push(test);else{broken.push(test);tell(test)}}
const spent=Math.round((Date.now()-from)/1000)
console.log(`\n${chosen.length-broken.length} of ${chosen.length} tests passed in ${Math.floor(spent/60)} min ${spent%60} s`)
if(lucky.length)console.log('Passed only the second time, by itself:',lucky.map(t=>t.command).join(', '))
if(broken.length){console.log('FAILED:',broken.map(t=>t.command).join(', '));process.exit(1)}
