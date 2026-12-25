// What a shared build may hold. Anyone can send one, so the browser and the
// server both run this file before anything else reads it. A build is only
// whole numbers: a part is one row of the workbench, [kind, length and radius
// in cm, wood colour, x, y, z in mm, yaw, tilt and roll in thousandths of a
// degree], and a board adds the cuts of its two ends. A join is a list of
// parts that hold together. There is no text, address or code in it.
globalThis.buildCheck=(()=>{
 const most={parts:400,pieces:1000,joins:200,size:60000,reach:60000,name:40}
 const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
 const int=(v,lo,hi)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi
 // The number of kinds the workbench knows. A newer build of the game may
 // know more, and an older one then refuses the part instead of guessing.
 function check(data,kinds=128){
  if(!plain(data)||data.format!=='nmc-build'||data.version!==1)return 'This isn’t a build from the game.'
  if(Object.keys(data).some(k=>!['format','version','parts','joins'].includes(k)))return 'This build has something the game doesn’t know.'
  const {parts,joins}=data
  if(!Array.isArray(parts)||!parts.length||!Array.isArray(joins))return 'This build is empty.'
  if(parts.length>most.parts||joins.length>most.joins)return 'This build is too large to share.'
  for(const p of parts){
   if(!Array.isArray(p)||p.length!==10&&p.length!==12)return 'A part of this build is damaged.'
   const [kind,cm,r,bark,x,y,z,yaw,tilt,roll,a=0,b=0]=p
   if(!int(kind,0,kinds)||!int(cm,1,2047)||!int(r,1,64)||!int(bark,0,0xffffff)||![x,y].every(v=>int(v,-most.reach,most.reach))||
      !int(z,-10000,most.reach)||![yaw,tilt,roll].every(v=>int(v,-360000,360000))||![a,b].every(v=>int(v,-3,3))||p.length===12&&(kind!==1||!a&&!b))
    return 'A part of this build is damaged.'
  }
  const used=new Set()
  for(const g of joins){
   if(!Array.isArray(g)||g.length<2||g.length>191)return 'A joint of this build is damaged.'
   for(const i of g){
    if(!int(i,0,parts.length-1)||used.has(i))return 'A joint of this build is damaged.'
    used.add(i)
   }
  }
  return ''
 }
 // A title is shown to other people, so it is one short line of plain text.
 const title=v=>typeof v==='string'?v.normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} '’.,!?&()+-]/gu,' ').replace(/\s+/g,' ').trim().slice(0,most.name).trim():''
 return {check,title,most}
})()
