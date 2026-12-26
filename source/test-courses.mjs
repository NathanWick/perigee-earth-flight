// Courses: lines that things of a game follow (public/courses.js), how what
// has wings or thrust holds itself on one, and the sound that goes along
// (public/hums.js).
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import '../public/game-check.js'
import '../public/courses.js'
import '../public/hums.js'
const file=n=>read('public/'+n+'.js','utf8')
for(const n of ['makings','elbow-room','frames','warmth','effects','weighing'])Function(file(n))()
const {createCast}=Function(file('game-cast')+'\nreturn {createCast}')(),near=(a,b,e,m)=>assert(Math.abs(a-b)<=e,m+': '+a+' is not '+b)

// ---- The line itself --------------------------------------------------------
{
 const c=courses.make([[0,0,200],[0,500,60],[0,900,0]],{when:[0,20,60],rest:'end'})
 assert.equal(c.whole,60);assert.deepEqual(c.at(20).p.map(Math.round),[0,500,60],'it is at its points on time')
 let low=1e9,last=null;for(let t=0;t<=60;t+=.1){const o=c.at(t);low=Math.min(low,o.p[2]);if(last)assert(Math.hypot(...o.p.map((v,i)=>v-last[i]))<5,'no jump at '+t);last=o.p}
 assert(low>=-1e-9,'a landing never dips into the ground');near(Math.hypot(...c.at(60).v),0,1e-6,'it comes to rest')
 const ring=courses.make([[0,0,5],[50,50,5],[0,100,5],[-50,50,5],[0,0,5]],{speed:10,loop:true}),a=ring.at(0),b=ring.at(ring.whole-1e-6)
 near(Math.hypot(...a.v.map((v,i)=>v-b.v[i])),0,1e-3,'a loop closes without a jerk');assert.deepEqual(ring.at(ring.whole*3+4).p.map(v=>v.toFixed(3)),ring.at(4).p.map(v=>v.toFixed(3)))
}
// Wings lean into the turn as far as the turn asks, thrust leans the way it pushes.
{
 const start=[[0,1,0],[1,0,0],[0,0,1]],bank=courses.pose('wings',[0,60,0],[9.81,0,0],9.81,start)
 near(Math.atan2(bank[2][0],bank[2][2])*180/Math.PI,45,.01,'45 degrees for a turn as strong as gravity')
 const brake=courses.pose('thrust',[0,20,0],[0,-1.62,0],1.62,start);assert(brake[2][1]<-.6&&brake[0][2]>.6,'it leans back to brake');near(brake[1][0],1,1e-9,'and keeps its heading')
 for(const [f,v,a] of [['wings',[0,0,-30],[0,0,0]],['thrust',[0,0,0],[0,0,-20]],['',[3,4,0],[0,0,0]]]){const x=courses.pose(f,v,a,9.81,start);for(const q of x)near(Math.hypot(...q),1,1e-6,'an axis is one long');near(x[0].reduce((n,k,i)=>n+k*x[2][i],0),0,1e-6,'square')}
}
// ---- In a game --------------------------------------------------------------
{
 const heard=[],washed=[],scene={courses:{go:{points:[[0,0,40],[0,100,10],[0,120,0]],speed:20,rest:'end'}},
  kinds:{lead:{name:'Lead',look:'crate',r:1,rests:0,flies:'thrust',fixed:true,mind:[{along:'go'},{go:'on',speed:0}]},wall:{name:'Wall',look:'crate',r:1,fixed:true}}}
 const world={floor:(x,y)=>y/100,gravity:()=>9.81,player:()=>({p:[500,500,0],v:[0,0,0],yaw:0}),wash:(p,floor,k)=>washed.push(k)}
 const cast=createCast(scene,world,(n,f)=>heard.push([n,f.value]),3,{setup:{start:[{kind:'lead',at:[0,0,40]},{kind:'lead',at:[8,0,40]},{kind:'wall',at:[0,90]}]}});cast.begin({signals:['arrived']})
 // The scene is laid around the player.
 const [a,b]=cast.actors.filter(q=>q.kind==='lead'),from=cast.frame.o;for(let i=0;i<30;i++)cast.step()
 near(b.p[0]-a.p[0],8,.01,'one beside the other stays beside it')
 for(let i=0;i<60*12;i++)cast.step()
 near(a.p[2],world.floor(...a.p),.02,'it stands on the ground at the end, on a slope too');near(a.p[1]-from[1],120,.05,'and at the end of its line')
 assert.deepEqual(heard.filter(h=>h[0]==='arrived').map(h=>h[1]),['go','go'],'each says once that it is there');assert(washed.length>5&&washed.at(-1)>.6,'dust flies while it comes down')
 const n=washed.length;for(let i=0;i<120;i++)cast.step();assert.equal(washed.length,n,'and none afterwards')
}
// The checks say what is wrong with one.
{
 const game=c=>({id:'x',name:'X',note:'n',icon:'eyes',solo:true,minutes:1,vars:{t:0},show:[['T','{t}']],scene:{courses:{c},kinds:{a:{name:'A',look:'crate',mind:[{along:'c'}]}},rules:[]},rules:[],modes:[],results:[{title:'a',text:'b'}]}),says=c=>gameCheck.check(game(c),[]).filter(m=>/courses|along/.test(m)).join()
 assert.equal(says({points:[[0,0,1],[0,9,1]],speed:3}),'');assert.match(says({points:[[0,0,1],[0,9,1]]}),/speed, or seconds/);assert.match(says({points:[[0,0,1,0],[0,9,1,0]]}),/later/)
 assert.match(says({points:[[0,0,1,0],[0,9,1,4]],loop:true}),/loop needs speed/);const g=game({points:[[0,0,1],[0,9,1]],speed:3});g.scene.kinds.a.mind=[{along:'nowhere'}];assert.match(gameCheck.check(g,[]).join(),/no course/)
 // One switch each for legs, wings and thrust; a sound of hums.js for each name.
 const source=read('public/game-check.js','utf8');assert.deepEqual(/hums=\[(.*?)\]/.exec(source)[1].replaceAll("'",'').split(',').sort(),hums.names.sort())
}
// ---- The sound --------------------------------------------------------------
{
 const ear={p:[0,0,2],v:[0,0,0],yaw:0},to=hums.heard('propeller',[0,300,50],[0,-90,0],1,ear),off=hums.heard('propeller',[0,300,50],[0,90,0],1,ear),side=hums.heard('jet',[200,0,2],[0,0,0],1,ear)
 assert(to.pitch>1.25&&off.pitch<.85,'higher as it comes, lower as it goes');near(side.pan,.85,.01,'from the right');assert(hums.heard('jet',[2000,0,2],[0,0,0],1,ear).level<.02)
 assert.equal(hums.heard('rocket',[0,9,2],[0,0,0],1,ear,false).level,0,'nothing is heard through a vacuum');assert(hums.heard('rocket',[0,9,2],[0,0,0],1,ear,false,true).level>.3,'but through the floor it is')
}
console.log('Courses, wings, thrust and hums: ok')
