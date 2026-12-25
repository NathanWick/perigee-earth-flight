import {gunzipSync} from 'node:zlib';import {readFileSync as rd} from 'node:fs'
import {createScout,geo,local,sizes,course} from '../public/scout-core.js'
import {open} from './confluences.mjs'
const bin=gunzipSync(rd('public/scout.bin')),net=gunzipSync(rd('public/drainage.bin')),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)
const w=new WebAssembly.Instance(new WebAssembly.Module(rd("public/scout.wasm")));const S=await createScout(w,new Blob([bin]).stream(),new Blob([net]).stream())
import {png} from '../public/scout-core.js';import {writeFileSync} from 'node:fs'
const T=(n,f)=>{const t=performance.now(),r=f();console.log('\n#',n,performance.now()-t|0,'ms\n'+(r.px?"":JSON.stringify(r).slice(0,1500)));return r}
const g=T('gorge sea w30',()=>S.find('gorge',{sea:true,width:30,most:6}))
T('gorge near Oregon',()=>S.find('gorge',{near:[45,-120],within:800,sea:true,width:20,most:3}))
for(const k of ['mouth','lake','beach','island','peak','plain'])T(k,()=>S.find(k,{near:[45,8],within:2500,most:2}))
const p=g[0].at;const r=T('lakes',()=>S.find('lake',{most:12}));T('river',()=>S.river(...p,12));T('up',()=>S.river(...p,6,true));const l=S.look(...p,1600,g[0].flows);console.log(l.around.land.join('\n'),JSON.stringify({...l,around:0}))
let i=0;for(const [q,f] of [[g[0].at,g[0].flows],[g[2].at,g[2].flows]]){for(const v of [T.bind(0,'map',()=>S.map(...q,4000,r.points.slice(0,9).map(p=>p.at))),T.bind(0,'view',()=>S.view(...q,f,25,-6))]){const t=performance.now(),im=v();const b=Buffer.from(await (await png(im)).arrayBuffer());writeFileSync('/tmp/lw/o'+i+++'.png',b);console.log(b.length)}}
