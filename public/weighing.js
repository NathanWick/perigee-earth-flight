// How anybody decides, wherever they live: people, pets, cars and Titans on the
// page (decide.js), characters of games (cast-mind.js) and beavers (colony.js).
// source/drives.h has the same rule for the engine's wild animals.
//
// Facts go in as shares from 0 to 1: hunger, danger, distance, cold, or whatever
// a game makes up. Nothing here knows their names. Every choice open to somebody
// gets a weight from the shares that speak for it and against it, leaned by the
// individual's nature, and the heaviest wins.
//
//  weight = base + (1 - base) * need ^ rise
//
// `base` is how much it matters when nothing presses, `rise` how late and how
// steeply it climbs. A full need weighs 1, more than anything that is not full,
// so an animal dying of thirst walks out past what it fears.
globalThis.weighing=(()=>{
 const unit=n=>Math.max(0,Math.min(1,n)),plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
 // need^rise, straight between whole powers, as in drives.h.
 const lift=(n,rise)=>{n=unit(n);const k=Math.floor(rise),a=n**k;return a+(rise-k)*(a*n-a)}
 const weigh=(base,rise,need)=>base+(1-base)*lift(need,rise)
 // How the nature of an individual turns the base of a drive up or down:
 // [trait, factor at 0, what a full trait adds]. Half way is neutral.
 const leans={safety:['bold',1.4,-.8],defend:['fierce',.7,.6],company:['social',.6,.8],look:['curious',.5,1],play:['playful',.5,1]}
 const lean=(drive,trait)=>{const q=leans[drive];return q?q[1]+q[2]*(trait(q[0])??.5):1}
 const leaned=(base,by)=>Math.min(.97,base*by)
 // Several shares as one. Each closes a part of what is left to 1, so the
 // strongest decides and calm ones never water it down, as an average would.
 // `parts` says how much each counts, `share` gives them by name.
 function joined(parts,share){
  let left=1
  for(const k in parts)left*=1-unit(parts[k])*unit(share(k)??0)
  return 1-left
 }
 // What a want weighs. What speaks against it loses its say as the need nears
 // its limit: half a need gives way to fear, a need of .99 hardly at all.
 function want(q,share,by=1){
  const need=joined(q.for||{},share),doubt=q.against?joined(q.against,share):0
  return weigh(leaned(q.base??.1,by),q.rise??2,need)*(1-doubt*(1-need**6))
 }
 // ---- What a record may say: `feels`, the shares somebody has of their own,
 // and `wants`, choices made of any shares.
 const word=/^[a-z][A-Za-z0-9]{0,23}$/,tag=/^[A-Za-z][A-Za-z0-9 ]{0,29}$/
 function check(o,at,bad){
  const num=(v,lo,hi,here)=>{if(!Number.isFinite(v)||v<lo||v>hi)bad(here,'must be a number from '+lo+' to '+hi)}
  const map=(v,here,most,each)=>{
   if(!plain(v)||Object.keys(v).length>most)return bad(here,'must be an object with at most '+most+' entries')
   for(const [k,q] of Object.entries(v)){if(!word.test(k))bad(here,'"'+k+'" is not a simple name');else each(q,here+'.'+k)}
  }
  if(o.feels!==undefined)map(o.feels,at+'.feels',8,(q,here)=>{
   if(typeof q==='number')return num(q,0,1,here)
   if(!plain(q)||!Object.keys(q).length||Object.keys(q).some(k=>!['hours','start'].includes(k)))return bad(here,'must be a share from 0 to 1, or {hours, start}')
   if(q.hours!==undefined)num(q.hours,.02,2000,here+'.hours');if(q.start!==undefined)num(q.start,0,1,here+'.start')
  })
  if(o.wants!==undefined)map(o.wants,at+'.wants',8,(q,here)=>{
   if(q===false)return
   if(!plain(q))return bad(here,'must be an object')
   for(const k of Object.keys(q))if(!['base','rise','for','against','go','meets'].includes(k))bad(here,'unknown field '+k+'. Known: base, rise, for, against, go, meets')
   if(q.base!==undefined)num(q.base,0,1,here+'.base');if(q.rise!==undefined)num(q.rise,1,4,here+'.rise')
   if(q.for===undefined)bad(here+'.for','is missing: which shares speak for it, as in {"thirst":1}');else map(q.for,here+'.for',8,(n,w)=>num(n,0,1,w))
   if(q.against!==undefined)map(q.against,here+'.against',8,(n,w)=>num(n,0,1,w))
   const g=q.go,ways=['seek','flee','go','stay']
   if(!plain(g)||ways.filter(k=>g[k]!==undefined).length!==1)return bad(here+'.go','needs one of seek, flee, go or stay')
   for(const [k,v] of Object.entries(g)){
    if(k==='seek'||k==='flee'){if(typeof v!=='string'||!tag.test(v))bad(here+'.go.'+k,'must be a tag or a kind')}
    else if(k==='go'){if(v!=='home')bad(here+'.go.go','must be home')}
    else if(k==='stay'){if(v!==true)bad(here+'.go.stay','must be true')}
    else if(k==='within')num(v,.5,1000,here+'.go.within')
    else if(k==='stop')num(v,0,60,here+'.go.stop')
    else if(k==='pace')num(v,.05,1,here+'.go.pace')
    else bad(here+'.go','unknown field '+k+'. Known: '+ways.join(', ')+', within, stop, pace')
   }
   if(q.meets!==undefined&&(!Array.isArray(q.meets)||q.meets.length>8||q.meets.some(k=>typeof k!=='string'||!word.test(k))))bad(here+'.meets','must be a list of at most 8 shares')
  })
 }
 return {lift,weigh,leans,lean,leaned,joined,want,check}
})()
