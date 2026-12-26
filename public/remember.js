// What single characters have learnt and become, kept with the world. A kind of
// a game with `lasts:true` has individuals that come back: the third guard of
// the last time is the third guard of the next, with the nature it drew then,
// what it was taught since, what was changed about it and the side it is on.
// Whoever died is born anew. docs/casts.md, "Characters that stay".
//
// One entry of a save, `perigee.known`: {game:{'guard.3':{…}}}. It names packages,
// abilities, kinds and traits, and never holds code. A name that is gone by the
// next time is passed over. Loads before world-vault.js reads a save from a file.
globalThis.remember=(()=>{
 // Pages from before build 480 refuse a save with this entry online and in
 // files. So that build only reads it. A later release turns this on.
 const writes=false
 const key='perigee.known',limits={games:40,each:60,learnt:12,size:120000}
 const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o),share=n=>Number.isFinite(n)&&n>=0&&n<=1
 const id=/^[A-Za-z][A-Za-z0-9_-]{0,39}$/,who=/^[A-Za-z][A-Za-z0-9_-]{0,39}\.\d{1,3}$/,named=v=>typeof v==='string'&&id.test(v)
 const names=v=>Array.isArray(v)&&v.length<=limits.learnt&&v.every(named)
 const fields={kind:named,team:v=>typeof v==='string'&&v.length<=24,learn:names,lost:names,
  nature:v=>plain(v)&&Object.keys(v).length<=20&&Object.entries(v).every(([k,n])=>id.test(k)&&share(n)),
  effects:v=>{let good=plain(v);if(good)globalThis.effects?.check(v,'effects',()=>{good=false});return good}}
 const one=v=>plain(v)&&Object.entries(v).every(([k,q])=>Object.hasOwn(fields,k)&&fields[k](q))
 const valid=data=>plain(data)&&Object.keys(data).length<=limits.games&&Object.entries(data).every(([game,all])=>/^[A-Za-z0-9_-]{1,40}$/.test(game)&&plain(all)&&Object.keys(all).length<=limits.each&&Object.entries(all).every(([k,v])=>who.test(k)&&one(v)))
 function read(text){
  try{const data=JSON.parse(text||'{}');if(valid(data))return data}catch{}
  return {}
 }
 // Those of one game, as they were left.
 const of=game=>read(globalThis.worldVault?.getItem(key))[game]||{}
 // `all` is what each of them is like now, or null for one that died. The rest
 // of the entry stays as it is, and what no longer fits isn't added.
 function join(text,game,all){
  const data=read(text),mine={...data[game]}
  for(const [k,v] of Object.entries(all))if(v===null)delete mine[k];else if(one(v)&&who.test(k)&&(k in mine||Object.keys(mine).length<limits.each))mine[k]=v
  if(!Object.keys(mine).length)delete data[game]
  else if(data[game]||Object.keys(data).length<limits.games)data[game]=mine
  const out=JSON.stringify(data)
  return out.length<=limits.size?out:text||'{}'
 }
 function keep(game,all){
  if(!writes||!Object.keys(all).length)return
  const old=globalThis.worldVault?.getItem(key),now=join(old,game,all)
  if(now!==(old||'{}'))worldVault.setItem(key,now)
 }
 return {key,limits,writes,valid,of,join,keep}
})()
