// Below a dam the river runs dry, and whatever is built in that bed leaves it
// dry: blocks stand on the bare bed, and no rock is taken for the dam.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const X=-4555863,Y=3109109
const depth=(x,y)=>m.waterDepth(X+x,Y+y),run=s=>{for(let i=0;i<s*4;i++)m.flowStep(.25)}
const edit=(x,y,z,op)=>m.edit(X+x,Y+y,z,op)
const stack=(x,y,n)=>{const z=Math.floor(m.terrainLevel(X+x,Y+y));for(let k=0;k<n;k++)edit(x,y,z+k,3)}
const dam=()=>{
 m.resetWorld();m.worldStreams(1);m.liveFlow(1);m.riverView(X,Y,4000)
 for(let r=0;r<2;r++)for(let k=-3;k<=3;k++)edit(k*50,0,-60,45)
 run(75)
}
const build={
 block:(x,y)=>stack(x,y,1),stack:(x,y)=>stack(x,y,5),
 wall:(x,y)=>{const z=Math.floor(m.terrainLevel(X+x,Y+y));for(let i=-6;i<=6;i++)for(let k=0;k<3;k++)edit(x+i,y,z+k,3)},
 bank:(x,y)=>edit(x,y,0,36),fill3:(x,y)=>edit(x,y,0,20),fill6:(x,y)=>edit(x,y,0,21),fill10:(x,y)=>edit(x,y,0,22),
 pile:(x,y)=>{for(let k=0;k<5;k++)edit(x,y,0,22)},
 spray:(x,y)=>{for(let k=0;k<6;k++)edit(x+k*3-9,y+(k%3)*3,0,20)},
 r25:(x,y)=>edit(x,y,-25,45),r60:(x,y)=>edit(x,y,-60,45),
}
m.resetWorld();m.worldStreams(1);m.liveFlow(1)
const river=[];for(let y=-1250;y<=-100;y+=25)for(let x=-300;x<=300;x+=25)if(depth(x,y)>1)river.push([x,y])
assert(river.length>150)
dam();const bed=river.filter(([x,y])=>depth(x,y)===0)
assert(bed.length>120,'the river below the dam is dry')
// Between the metre points too, where a film of water once covered the bed.
for(let y=-135;y<-95;y+=.5)for(let x=60;x<200;x+=.5)assert(depth(x,y)<.001,'a film of water at '+[x,y])

for(const [x,y] of [[200,-460],[100,-250],[130,-100]])for(const name of ['block','stack','wall']){
 dam();build[name](x,y);let wet=0
 for(const when of ['at once','later']){
  for(let v=-9;v<=9;v++)for(let u=-9;u<=9;u++)if(depth(x+u,y+v)>.01)wet++
  assert.equal(wet,0,name+' at '+[x,y]+' stands in water '+when);run(5)
 }
}
console.log('Blocks in a dry bed stay dry')

const lists={
 'rock higher than the old river':'wall,150,-175 fill6,225,-375 pile,100,-575 r25,-75,-700 r60,50,-1100 bank,-50,-1000',
 'rock on many shores':'fill3,75,-500 r25,175,-275 stack,50,-825 r60,25,-775 r25,125,-475 r25,0,-1050 r60,150,-525 r60,100,-475 stack,25,-750 fill3,100,-400 bank,100,-650 spray,50,-950 r60,75,-225 spray,175,-425',
}
for(const [name,list] of Object.entries(lists)){
 dam();const before=depth(100,200)
 for(const step of list.split(' ')){
  const [kind,x,y]=step.split(',');build[kind](+x,+y);run(.25)
  assert.equal(m.riverStatus(X,Y),3,name+': the dam still holds after '+step)
 }
 run(10)
 assert(depth(100,200)>before,'the pool above the dam goes on rising')
 for(const p of bed)assert(depth(...p)<.15,name+': the bed is wet at '+p)
}
console.log('No amount of rock below the dam brings the river back')

// Opening the dam still does.
for(let k=0;k<3;k++)edit(0,0,45,44),edit(100,0,45,44)
run(60)
assert(bed.filter(p=>depth(...p)>1).length>bed.length/3,'the river comes back through a breach')
console.log('A breach does')
