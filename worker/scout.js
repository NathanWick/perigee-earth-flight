// Questions about the land, for people and AI agents who make games:
// /api/world. Everything is a plain GET, so an agent that can only open web
// addresses can use it too. public/scout-core.js knows the land.
import {createScout,png,searches} from '../public/scout-core.js'
import {reply,no,cors,visitor} from './public-games.js'
// New pictures cost computing time (about 2 seconds), and so does reading the
// land after a pause (`opens`, about 3). Together these stay well inside what
// the Cloudflare plan includes. The same question again comes from the cache.
export const limits={pictures:60,questions:400,everyonePictures:200,everyoneQuestions:2000,opens:200}
let ready,tables
async function open(assets,origin){
 const file=async name=>{
  const res=await assets.fetch(new Request(origin+'/'+name));if(!res.ok)throw Error(name+' is missing')
  return res.body.pipeThrough(new DecompressionStream('gzip'))
 }
 // Read only when somebody asks, so nothing else on the server waits for it.
 const {default:module}=await import('../public/scout.wasm')
 return createScout(await WebAssembly.instantiate(module,{}),await file('scout.bin'),await file('drainage.bin'))
}
const number=(q,name,fallback,low,high)=>{
 const raw=q.get(name);if(raw===null||raw==='')return fallback
 const v=Number(raw);if(!Number.isFinite(v)||v<low||v>high)throw Error(name+' must be a number from '+low+' to '+high)
 return v
}
export function pair(text,name='at'){
 const v=String(text||'').split(',').map(s=>s.trim()===''?NaN:Number(s))
 if(v.length!==2||!v.every(Number.isFinite)||Math.abs(v[0])>80||Math.abs(v[1])>180)throw Error(name+' must be latitude,longitude, such as '+name+'=36.1,-112.1, at most 80 degrees north or south')
 return v
}
export async function scoutWorld(req,env,schema,version,ctx,now=Date.now()){
 const url=new URL(req.url),q=url.searchParams,origin=url.origin,act=url.pathname.replace(/^\/api\/world\/?/,'').replace(/\/$/,'')
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors})
 if(req.method!=='GET')return no(405,'Use GET.')
 const guide=origin+'/games/guide.md'
 if(!act)return reply({
  about:'Look around the Earth of No Man\'s Craft before you make a game. Places are latitude,longitude. Heights and sizes are in metres.',
  ask:{look:origin+'/api/world/look?at=36.1,-112.1&size=1200',find:origin+'/api/world/find?kind=gorge&near=36.1,-112.1&within=800&sea=1',river:origin+'/api/world/river?at=36.1,-112.1&km=15',
   map:origin+'/api/world/map.png?at=36.1,-112.1&size=3000',view:origin+'/api/world/view.png?at=36.1,-112.1&facing=90&up=20'},
  kinds:searches,page:origin+'/games/scout',guide})
 if(!['look','find','river','map.png','view.png'].includes(act))return no(404,'There is nothing at this address.',{guide})

 // ---- Read the question before anything is worked out.
 let run,picture=act.endsWith('.png')
 try{
  if(act==='find'){
   const kind=q.get('kind')||''
   if(!Object.hasOwn(searches,kind))throw Error('kind must be one of '+Object.keys(searches).join(', '))
   const near=q.get('near')?pair(q.get('near'),'near'):undefined
   const o={near,within:number(q,'within',near?1000:20100,1,20100),width:number(q,'width',0,0,4000),sea:['1','true','yes'].includes(q.get('sea')),most:number(q,'most',8,1,20)}
   run=s=>({kind,means:searches[kind],places:s.find(kind,o)})
  }else{
   const at=pair(q.get('at')),facing=number(q,'facing',0,-360,360)
   if(act==='look'){
    const size=number(q,'size',1200,50,40000)
    const more='?at='+at.join()
    run=s=>({...s.look(...at,size,facing),legend:{'.':'grass or open ground','#':'forest',':':'desert','*':'snow','^':'steeper than 35 degrees','~':'river or lake','o':'pond','=':'sea'},
     pictures:{map:origin+'/api/world/map.png'+more+'&size='+size,view:origin+'/api/world/view.png'+more+'&facing='+facing+'&up=20'}})
   }else if(act==='river'){
    const km=number(q,'km',15,.2,60),up=q.get('way')==='up'
    run=s=>s.river(...at,km,up)||{points:[],ends:'There is no river within 6 km'}
   }else if(act==='map.png'){
    const size=number(q,'size',3000,60,20000000),marks=(q.get('mark')||'').split(';').filter(Boolean).slice(0,30).map(p=>pair(p,'mark'))
    run=s=>s.map(...at,size,marks)
   }else{
    const up=number(q,'up',2,1,3000),tilt=number(q,'tilt',-3,-80,60)
    run=s=>s.view(...at,facing,up,tilt)
   }
  }
 }catch(e){return no(400,e.message,{guide})}

 // The land doesn't change between builds, so an answer can be kept.
 const cache=globalThis.caches?.default
 q.sort();const key=new Request(origin+'/api/world/'+act+'?'+q+'&build='+version)
 const kept=await cache?.match(key).catch(()=>null);if(kept)return kept
 if(env.DB){
  tables??=env.DB.batch(schema.split('--> statement-breakpoint').map(q=>env.DB.prepare(q.trim()).bind()))
  try{await tables}catch(e){tables=undefined;throw e}
  const {who,today,within}=await visitor(req,env.DB,now),sort=picture?'pictures':'questions'
  if(!await within('look-'+sort+':'+who,limits[sort]))return no(429,'That’s '+limits[sort]+' new '+sort+' today. '+(picture?'Questions with look, find and river still work, and '+origin+'/games/scout draws pictures without a limit.':'Try again tomorrow.'))
  if(!await within('look-'+sort+':all:'+today,limits[picture?'everyonePictures':'everyoneQuestions']))return no(429,'Too many people are looking today. '+origin+'/games/scout still works, because it runs in your browser.')
  if(!ready&&!await within('look-opens:all:'+today,limits.opens))return no(429,'The land was looked at a lot today. '+origin+'/games/scout still works, because it runs in your browser.')
 }
 ready??=open(env.ASSETS,origin)
 let scout;try{scout=await ready}catch(e){ready=undefined;console.error(e);return no(503,'The land can’t be read right now.')}
 const got=run(scout),headers={...cors,'Cache-Control':'public, max-age=86400'}
 const res=picture?new Response(await png(got),{headers:{...headers,'Content-Type':'image/png'}}):Response.json(got,{headers})
 if(cache){const put=cache.put(key,res.clone()).catch(()=>{});ctx?.waitUntil?ctx.waitUntil(put):await put}
 return res
}
