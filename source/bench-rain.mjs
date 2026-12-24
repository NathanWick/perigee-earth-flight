// Processor time for the heaviest rain (3) and hail (7), placed by the
// processor and by the graphics card (rain-chip.js).
import {m} from './earth-fixture.mjs'
m.resetWorld();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
let t=3
const look=(chip,yaw,x,y,kind,wet)=>{const u=Math.cos(yaw),v=Math.sin(yaw);c.fill(0);c[20]=c[128]=1
 c.set([x,y,1.72,t+=.016,wet,.4,1.1,u,-v,0,0,0,1,v,u,0,0],0);c[21]=m.elevation(x,y);c[134]=kind;c[244]=5
 m.rainChip(chip);m.prepareFrame(1920,1080,2,0);for(let i=0;i<7;i++)m.visualPass(i)
 const a=performance.now(),n0=m.visualPass(6),n=m.visualPass(7);return [performance.now()-a,n-n0]}
for(const [name,x,y,speed] of [['village',5,-20,0],['walking',209,-1,3],['fast',209,-1,40]])for(const kind of [3,7])for(const chip of [0,1]){
 for(let i=0;i<60;i++)look(chip,0,x+speed*i*.016,y,kind,1)
 const a=[];let n=0;for(let i=0;i<200;i++){const r=look(chip,i*.02,x+speed*(60+i)*.016,y,kind,1);a.push(r[0]);n+=r[1]}
 a.sort((p,q)=>p-q);console.log(name,kind,chip?'chip':'cpu',(a.reduce((p,q)=>p+q)/200).toFixed(2),'p95',a[190].toFixed(2),'max',a[199].toFixed(2),'verts',Math.round(n/200))}
