// What is put up for a holiday, as data. The engine draws the pieces
// (source/christmas.h) and knows no place and no season by itself: with an
// empty list the village simply looks as it does the rest of the year.
//
// lights   [x, y, half, base, high]  bulbs along both slopes of a gable roof
// garland  [x, y, z, half, sag]      a festoon hung between two posts
// wreath   [x, y, z, radius]
// cane     [x, y, side]
// parcel   [x, y, size, angle, paper, ribbon]
// snowman  [x, y, turn, size]
globalThis.holidays=(()=>{
 const order=['lights','garland','wreath','cane','parcel','snowman']
 function christmas(){
  const list=[['lights',0,28,10,12,7],['garland',0,25,6,5,.86],['wreath',.5,24.61,9.33,1.68]]
  const papers=[[0x168571,0xcd1034,0x243c86],[0x902148,0x087457,0xd92d27]]
  for(const s of [-1,1]){
   const y=s<0?26:28
   list.push(['lights',14*s,y,7,10,5],['garland',14*s,y,5,6,.75])
   for(let j=0;j<3;j++){
    const x=s*(33+3*(j%2)),b=10+j*18
    list.push(['lights',x,b-3,6,5,4],['garland',x,b-2,4,4,.46],['wreath',x+.5,b-.32,6.05,.91])
   }
   for(let j=0;j<3;j++)list.push(['cane',s*2.94,11.65+j*5.1,s])
   for(let j=0;j<3;j++)list.push(
    ['parcel',s*(5.42+.92*j),9.55+(j===1?-.45:.2),j===1?1.04:.76,j*.35,papers[0][j],0xffcc55],
    ['parcel',s*(2.7-.67*j),14.25+.25*j,.68+.14*(j%2),-.16*j,papers[1][j],0xffe183])
   for(let j=0;j<2;j++)list.push(['snowman',12*s,-14-j*18,1.57+.42*s,1])
  }
  list.push(['snowman',-2.12,8.52,-1.06,1],['snowman',2.46,18.27,-1.93,.88])
  for(let x=-18;x<=18;x+=12)list.push(['garland',x,-20,4,3,.62])
  return list
 }
 const list={christmas:christmas()}
 // Hand one of them to the engine. Whether it shows is the player's switch.
 function attach(m,name='christmas'){
  if(!m.festiveProps)return
  const rows=list[name]||[],room=m.festiveRoom()
  if(rows.length>room)throw Error('Too many pieces for '+name)
  new Float32Array(m.memory.buffer,m.festiveProps(rows.length),7*room).set(rows.flatMap(([kind,...v])=>[order.indexOf(kind),...v,0,0,0,0,0,0].slice(0,7)))
 }
 return {attach,list,order}
})()
