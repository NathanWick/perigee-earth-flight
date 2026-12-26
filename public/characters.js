// Everyone who can be met in the world is one entry in this list. A character
// is data: a name, a home, a look, traits and a few lines. Behaviour lives in
// trail.js and reads the traits, so a new ability works for everybody at once.
// See docs/characters.md before adding a person, a trait or an ability.
const characters=(()=>{
 // Every trait has a value that suits anybody. A character lists only what
 // sets them apart. Speeds are m/s, distances metres, times seconds.
 const ordinary={
  health:100,
  rest:12,       // until they are back after a defeat
  walk:1.12,run:3.35,
  roam:2.9,      // how far from home a stroll goes
  brave:null,    // 0 to 1, or null for a value of their own
  charisma:1,    // how animals take to them: 1 at ease, 0 keeps them away
  chatty:.6,     // 0 never waves, 1 greets from farther off and more often
  nerve:1,       // runs from a blow below this share of health
  weather:true,  // takes breaks in cold and heat
  fire:true,     // keeps away from flames
  follows:true,  // may be asked along
  trades:false,
  job:null,      // which list of quests they hand out
  fight:null     // {when:'near'|'struck',damage,sight,speed,reach,every}
 }
 const brawl={when:'struck',damage:12,sight:16,speed:2.23,reach:1.65,every:1.55}
 const cuts='short ponytail curls bob bun cropped braids swept bald spikes beehive jagged'.split(' ')
 const hats='none brim knit goggles helmet headset cap hood dome'.split(' ')
 const gears='spear satchel binoculars rope none pack air'.split(' ')
 // Faces and bodies are sculpted in source/person-mesh.py. Without one named,
 // the look decides: hair, beard, build, skin and height.
 const visages='any square lean boyish soft clear bright strong calm weathered wise hearty young doll'.split(' ')
 const bodies='any man woman'.split(' ')
 const colours='skin hair streak iris coat lining shirt trousers boots trim'.split(' ')
 const plain={skin:0xf0bd98,hair:0x4b2f26,streak:0x6b4a38,iris:0x4d86b8,coat:0x4d86b8,lining:0xf6f0e6,shirt:0xf6f0e6,trousers:0x34507e,boots:0x4a2f26,trim:0xffb937,
  cut:'short',hat:'none',beard:0,build:.4,height:1,head:1,headWide:1,headTall:1,eyes:1,shoulders:1,legs:1,belly:0,hem:.13,open:.3,gear:'none',smile:.5,form:'person',face:'any',body:'any'}
 const list=[],byId=new Map(),byWire=new Map(),roles=new Map(),wardrobe=[]
 const room=128,row=32
 let version=0,mesh=null
 const unknown=(what,names,ok)=>{for(const k of Object.keys(names||{}))if(!(k in ok))throw new Error('Unknown '+what+' '+k)}
 const pick=(names,v,what)=>{const i=names.indexOf(v);if(i<0)throw new Error('Unknown '+what+' '+v);return i}
 // Eyes nobody chose a colour for: brown in dark faces, mixed in fair ones.
 const eyes=l=>{
  const tone=(l.skin>>16)*.3+(l.skin>>8&255)*.6+(l.skin&255)*.1,k=(Math.imul(l.hair^l.coat,2654435761)>>>0)%8
  return tone<150?[0x5a3420,0x6b4226,0x4a2a1c,0x7a5230][k%4]:[0x4d86b8,0x6b4226,0x5f8a5a,0x7a5230,0x6f93a8,0x86703a,0x5a3420,0x4d86b8][k]
 }
 function pack(look){
  unknown('look',look,plain)
  const l={...plain,...look}
  if(look.iris==null)l.iris=eyes(l)
  const r=[...colours.map(k=>l[k]),pick(cuts,l.cut,'cut'),pick(hats,l.hat,'hat'),l.beard,l.build,l.height,l.head,l.headWide,l.headTall,l.eyes,l.shoulders,l.legs,l.belly,l.hem,l.open,
   pick(gears,l.gear,'gear'),l.smile,+(pick(['person','troll'],l.form,'form')===1),pick(visages,l.face,'face'),pick(bodies,l.body,'body')]
  if(!r.every(Number.isFinite))throw new Error('A look needs plain numbers')
  return r
 }
 function traits(...parts){
  const t={...ordinary}
  for(const p of parts){
   unknown('trait',p,ordinary)
   Object.assign(t,p)
  }
  if(t.fight){unknown('fight',t.fight,brawl);t.fight={...brawl,...t.fight}}
  return t
 }
 // A role is a named set of traits, for people who have the same work.
 function role(name,values){traits(values);roles.set(name,values)}
 // Marks from a blade are saved by number. The first ten keep the numbers
 // they had as places in a list. Later ones come from the home itself, so
 // the order in which towns load does not matter.
 function number(wire,index){
  if(index<10)return index+1
  let h=2166136261
  for(const c of wire)h=Math.imul(h^c.charCodeAt(0),16777619)
  return (h>>>0)%4294966000+1000
 }
 function add(c){
  const kind=c.kind??4,wire=[kind,c.x,c.y].join(':')
  if(!c.id||!c.name||![c.x,c.y].every(Number.isFinite))throw new Error('A character needs an id, a name and a home')
  if(byId.has(c.id)||byWire.has(wire))throw new Error('Two characters share '+(byId.has(c.id)?c.id:'the home '+wire))
  if(c.role&&!roles.has(c.role))throw new Error('Unknown role '+c.role)
  const t=traits(roles.get(c.role),c.traits)
  // Saves and co-op messages know a person by kind and home. Neither needs
  // the look or the name, so old worlds and rooms accept newcomers.
  const person={id:wire,name:c.name,title:c.title||'',place:c.place||'',kind,x:c.x,y:c.y,who:c.id,traits:t,says:c.says||[],there:c.there,key:number(wire,list.length),look:0,tall:c.look?.height??1,
   brave:t.brave??Math.abs(Math.sin(c.x*1.27+c.y*.66))}
  if(c.look){
   if(wardrobe.length>=room)throw new Error('The wardrobe is full')
   wardrobe.push(pack(c.look));person.look=wardrobe.length
  }
  list.push(person);byId.set(c.id,person);signs.set(sign(c.id),c.id);byWire.set(wire,person);version++;dress()
  return person
 }
 // A look for people who are not on this list, such as the crowd of a city.
 function outfit(look){
  if(wardrobe.length>=room)throw new Error('The wardrobe is full')
  wardrobe.push(pack(look));dress()
  return wardrobe.length
 }
 // Looks that a game brings, for as long as it runs. Their places are used
 // again by the next one, so any number of games fit.
 const lent=new Map(),spare=[]
 function lend(look){
  const key=JSON.stringify(look)
  if(lent.has(key))return lent.get(key)
  let slot=spare.pop()
  if(slot){wardrobe[slot-1]=pack(look);dress()}else slot=outfit(look)
  lent.set(key,slot);return slot
 }
 function giveBack(){spare.push(...lent.values());lent.clear()}
 function dress(){
  if(!mesh?.castLooks)return
  const v=new Float32Array(mesh.memory.buffer,mesh.castLooks(),room*row)
  wardrobe.forEach((r,i)=>v.set(r,i*row))
  if(mesh.wearLook){for(const [slot,id] of worn)put(slot,id);if(costume&&!worn.has(0))put(0)}
 }
 // Any look can be worn by a player. Slot 0 is this player and 1 to 11 are
 // the others in a room. A look from a town that is still loading, or from a
 // newer build, is put on when its owner turns up.
 const worn=new Map()
 // Looks made in the character creator (toon-maker.js). They are plain looks
 // like everyone else's, and belong to nobody who stands in the world.
 const made=new Map(),own=new Map()
 function make(id,look,name=''){
  if(byId.has(id))throw new Error('Two characters share '+id)
  if(look){pack(look);made.set(id,{who:id,name,made:look})}else made.delete(id)
 }
 // A slot that wears such a look keeps one place in the wardrobe for it.
 function tailor(slot,look){
  let at=own.get(slot)
  if(!at){
   if(wardrobe.length>=room&&!spare.length)return 0
   at=spare.pop()||wardrobe.push(look);own.set(slot,at)
  }else if(wardrobe[at-1].every((v,i)=>v===look[i]))return at
  wardrobe[at-1]=look
  if(mesh?.castLooks)new Float32Array(mesh.memory.buffer,mesh.castLooks(),room*row).set(look,(at-1)*row)
  return at
 }
 // What a game dresses the player in, over their own choice and never kept.
 let costume=0
 const dressUp=slot=>{if(costume===slot)return;costume=slot;if(mesh?.wearLook)put(0,worn.get(0))}
 function put(slot,id){
  const p=byId.get(id)
  mesh.wearLook(slot,!slot&&costume||(typeof id==='number'?id:p?p.look||-p.kind:0))
 }
 // id is somebody's id, a look, or a look packed into numbers by a friend's page.
 function wear(slot,id){
  if(made.has(id))id=made.get(id).made
  if(id&&typeof id==='object')id=tailor(slot,Array.isArray(id)?id:pack(id))
  if(!id&&!worn.has(slot))return
  if(id)worn.set(slot,id);else worn.delete(slot)
  if(mesh?.wearLook)put(slot,id)
 }
 // Fourteen bits that stand for one look in a co-op message.
 const signs=new Map()
 function sign(id){
  let h=2166136261
  for(const c of id||'')h=Math.imul(h^c.charCodeAt(0),16777619)
  return id?((h>>>0)%16383)+1:0
 }
 // One entry for each different appearance.
 const looks=()=>{const seen=new Set();return list.filter(p=>{const k=p.look||-p.kind;return !seen.has(k)&&seen.add(k)})}
 function attach(m){mesh=m;dress()}
 // Water, Wildlife and Survey are the lines of work on Pinecrest Green.
 // Quests are numbered by job in saves, so keep these three in order.
 role('ranger',{trades:true})
 role('sentinel',{health:90,rest:65,walk:1.6,brave:.86,chatty:0,nerve:.35,follows:false,fight:{when:'near',damage:18}})
 for(const [id,name,title,x,y,job] of [['mira','Mira','Water',2.65,5.8,0],['rowan','Rowan','Wildlife',-4.8,6.4,1],['ivo','Ivo','Survey',6.8,-1,2]])
  add({id,name,title,place:'Pinecrest Green',kind:4+job,x,y,role:'ranger',traits:{job}})
 for(const [i,[x,y]] of [[-3736,-19],[-3425,51],[97,3599],[-3607,3679],[3594,-3520],[3603,-124],[174,1630]].entries())
  add({id:'sentinel.'+(i+1),name:'Sentinel',kind:3,x,y,role:'sentinel'})
 // Call this when the land changes under people whose place may be missing.
 const refresh=()=>{version++}
 const find=id=>byWire.get(id)||byId.get(id)||made.get(id)||globalThis.routines?.find(id)
 return {add,outfit,make,pack,lend,giveBack,dressUp,get costume(){return costume},role,attach,refresh,wear,sign,looks,signed:n=>signs.get(n)||'',redress:dress,list,cuts,hats,gears,visages,bodies,ordinary,plain,get version(){return version},
  // By saved id, for anyone, also a person this build no longer knows.
  find,name:(id,kind)=>find(id)?.name||(kind===3?'Sentinel':'Visitor')}
})()
