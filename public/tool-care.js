// Grades and wear of the tools in the hand. What a grade is, what it costs and
// how long it lasts is data in makings.js, so any tool joins with one row. Here
// is how worn yours are, and what that does to a stroke. Kept in the pack, as
// `goods.kit`: {pick:{grade:'iron',worn:120}}, where worn counts blows.
globalThis.toolCare=(()=>{
 const {grades,tools}=makings.care,plain=grades[0]
 let goods={},keep=()=>{},say=()=>{},unsaved=0
 // Dev mode has the standard tools, and those never wear. A choice in Dev lab
 // counts first. Without one, free materials bring it along, and the owner's
 // linked computer (fix-desk.js) has it everywhere.
 const linked=()=>{try{return !!localStorage.getItem('nmc.fix')}catch{return false}}
 function standard(t=typeof trials==='undefined'?undefined:trials){
  return t?.tools??(linked()||!!t?.materials&&(typeof room==='undefined'||!room))
 }
 const same=tool=>tools[tool]?.like||tool
 // A saved tool that makes no sense is a new standard one.
 function of(tool){
  tool=same(tool)
  const own=!standard()&&goods.kit?.[tool]
  const grade=own&&grades.find(g=>g.key===own.grade)||plain
  const worn=own&&own.worn>0&&Number.isFinite(own.worn)?Math.min(1,own.worn/grade.lasts):0
  return {tool,grade,worn}
 }
 // The last quarter of its life a tool slows down, to `spent` of its work. It
 // never breaks, so nobody is left without one.
 const spent=.55
 const left=worn=>1-(1-spent)*Math.max(0,worn-.75)/.25
 const force=tool=>{const {grade,worn}=of(tool);return grade.force*left(worn)}
 const pace=tool=>{const {grade,worn}=of(tool);return grade.pace*left(worn)}
 const put=(tool,grade,worn)=>{goods.kit={...goods.kit,[tool]:{grade,worn}}}
 // One blow that landed.
 function use(tool){
  if(!tools[same(tool)]||standard())return
  const {tool:name,grade,worn}=of(tool),was=Math.round(worn*grade.lasts)
  if(was>=grade.lasts)return
  put(name,grade.key,was+1)
  const now=(was+1)/grade.lasts,row=tools[name]
  if(now>=1)say(title(name)+' is worn out · Slow until repaired in Crafting')
  else if(worn<.75&&now>=.75)say(title(name)+' is getting worn · Repair it in Crafting')
  if(++unsaved>=20||now>=1)store()
 }
 function store(){unsaved=0;keep()}
 const title=tool=>{const {tool:name,grade}=of(tool),n=tools[name].name;return grade===plain?n:grade.name+' '+n.toLowerCase()}
 // For the readout in play: nothing at all in dev mode.
 const state=tool=>standard()||!tools[same(tool)]?'':Math.floor(100*of(tool).worn+1e-9)+'% worn'
 // A repair costs its share of the wear, and at least one.
 function repair(tool){
  const {grade,worn}=of(tool)
  return Object.fromEntries(Object.entries(grade.mend).map(([k,n])=>[k,Math.max(1,Math.ceil(n*worn-1e-9))]))
 }
 // Why a row of the Upgrades shelf can't be made now, or ''.
 function stops(row){
  if(standard())return 'Dev mode · Standard tools'
  const {grade,worn}=of(row.tool)
  if(row.mend)return worn<.01?'As good as new':''
  const have=grades.indexOf(grade),want=grades.findIndex(g=>g.key===row.grade)
  return have===want?'In use · '+state(row.tool):have>want?'Yours is better':''
 }
 function make(row){
  if(row.mend)put(row.tool,of(row.tool).grade.key,0)
  else put(row.tool,row.grade,0)
  unsaved=0
 }
 // How a tool looks, for the drawing in tools.js: the colour of its metal, how
 // much of it shows, whether it is a gem, and the wear. Nothing for a plain new one.
 function look(tool){
  const {grade,worn}=of(tool)
  return grade.colour||worn?{colour:grade.colour||[0,0,0],tint:grade.colour?1:0,gem:grade.gem?1:0,worn}:null
 }
 function attach(pack,save,tell){goods=pack;keep=save;say=tell}
 return {attach,standard,of,force,pace,use,title,state,repair,stops,make,look}
})()
