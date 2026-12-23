import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256);m.worldStreams(1);m.liveFlow(1);c[144]=2
const near=(x,y,max,test)=>{for(let r=2;r<=max;r*=1.18)for(let i=0;i<24;i++){const a=i*Math.PI/12;if(test(x+r*Math.cos(a),y+r*Math.sin(a)))return r}return Infinity}
const show=(name,pts)=>{const w=pts.map(([x,y])=>near(x,y,3000,(u,v)=>m.waterDepth(u,v)>.06)),f=pts.map(([x,y])=>near(x,y,300,(u,v)=>m.wildForage(u,v,0,1)))
 const q=(a,l)=>Math.round(100*a.filter(v=>v<=l).length/a.length)+'%'
 console.log(name,'water within 60/96/200/400/800/3000:',[60,96,200,400,800,3000].map(l=>q(w,l)).join(' '),'· grass within 30/300:',q(f,30),q(f,300))}
const pts=[];for(let t=0;t<140;t++)if(m.territory(t))pts.push([c[150],c[151]]);show('reserve homes',pts)
for(const [n,x,y] of [['village',0,-100],['wilds 1',900,1300],['wilds 2',1500,-2100],['wilds 3',20000,9000],['far N',300000,900000],['east',2500000,600000],['africa',12000000,-3800000]]){
 const p=[];for(let i=0;i<40;i++)p.push([x+(i%8-4)*61,y+((i>>3)-2)*61]);show(n,p.filter(([a,b])=>m.waterDepth(a,b)<.05))}
let t=performance.now();for(let i=0;i<20000;i++)m.waterDepth(900+i*.37%400,1300+i*.71%400);console.log('waterDepth us',(performance.now()-t)/20)
