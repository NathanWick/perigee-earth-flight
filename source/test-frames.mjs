// This sits on or in that, so it moves with it (public/frames.js): one rule
// for a cart, a lift, a raft, a hand and whatever lies on any of them.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const file=n=>read('public/'+n+'.js','utf8')
Object.assign(globalThis,{s:{body:0},gravityHere:()=>9.81,mix:(a,b,t)=>a+(b-a)*t})
;(0,eval)(['makings','elbow-room','frames','warmth','effects','weighing','game-check','bodies','afloat','decks'].map(file).join('\n')+';globalThis.physicalBodies=physicalBodies')
const {frames}=globalThis,createCast=Function(file('game-cast')+'\nreturn createCast')(),near=(a,b,e,why)=>assert(Math.abs(a-b)<e,(why||'')+' '+a+' is not '+b)
const apart=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]))

// ---- The rule alone.
{
 const c=Math.cos(.7),q=Math.sin(.7),ship={p:[10,20,3],v:[2,1,0],axes:[[c,q,0],[q,-c,0],[0,0,1]],body:{spin:.5}},at=[3,-2,1]
 assert(apart(frames.local(ship,frames.world(ship,at)),at)<1e-12)
 const o=frames.follow(frames.rest({v:[0,0,0]},ship,at,.3)),v=frames.pace(ship,o.p),dt=1e-5,a=.7+.5*dt
 const later={p:ship.p.map((n,i)=>n+ship.v[i]*dt),axes:[[Math.cos(a),Math.sin(a),0],[Math.sin(a),-Math.cos(a),0],[0,0,1]]}
 near(apart(frames.world(later,at).map((n,i)=>(n-o.p[i])/dt),v),0,1e-3,'a place on a turning ship moves at')
 frames.free(o);assert(apart(o.v,v)<1e-12);assert.equal(o.rest,undefined)
 // A flag in a hand on a deck: carried by what is carried.
 const man=frames.follow(frames.rest({v:[0,0,0]},ship,[0,0,0])),flag=frames.follow(frames.rest({v:[0,0,0]},man,[0,0,2],0,true));assert(frames.on(flag,ship)&&!frames.on(ship,flag));near(flag.p[2],5,1e-9)
}
// ---- In a game.
const deck=(l,w)=>{const x=[1,0,0],y=[0,1,0],z=[0,0,1],part=(at,half)=>({id:16,at,half,f:x,r:y,u:z});return {parts:[part([0,0,0],[l,w,.1])]}}
const kinds={cart:{name:'Cart',model:deck(4,3),aboard:true,r:4,hover:.6,kg:4000,bounce:0},lift:{name:'Lift',rests:.05,model:deck(3,3),aboard:true,r:3,kg:9000},
 crate:{name:'Crate',r:.4,kg:20,weight:1,hp:50,bounce:.1},ball:{name:'Ball',r:.2,kg:1,weight:1,bounce:.6},porter:{name:'Porter',r:.4,holds:2,kg:80,hover:.9},flag:{name:'Flag',r:.1,carried:true}}
const stage=()=>{const heard=[],cast=createCast({kinds,most:60},{floor:()=>0,gravity:()=>9.81,player:()=>({p:[900,900,1],v:[0,0,0],yaw:0})},(n,f)=>heard.push([n,f]),3,{setup:{start:[]}});return {cast,heard,make:(k,p,o={})=>cast.make(k,{p,...o}),go(sec,each){for(let i=0;i<sec*60;i++){each?.();cast.step()}}}}
{
 // It falls on, stays where it lies, and one beside it stays behind.
 const w=stage(),cart=w.make('cart',[0,0,.6]),on=w.make('crate',[3,.5,2]),off=w.make('crate',[0,8,.4]);let drive=()=>{cart.v=[3,0,0]}
 w.go(3,drive);assert.equal(on.rest?.of,cart);const at=[...on.rest.at];w.go(5,drive);assert(cart.p[0]>22);assert(apart(on.rest.at,at)<.05,'it rests '+on.rest.at+' was '+at);near(on.p[2],1.1,.05);assert(off.p[0]<.1);assert(on.asleep,'and costs next to nothing')
 // Round a bend it turns with the cart.
 const way=Math.atan2(on.axes[0][1],on.axes[0][0]);let a=0;w.go(2,()=>{a+=.5/60;cart.v=[3*Math.cos(a),3*Math.sin(a),0]});assert(apart(on.rest.at,at)<.1);near(Math.atan2(on.axes[0][1],on.axes[0][0])-way,1,.1,'turned by')
 // The cart is gone: the crate keeps its way and comes down.
 w.cast.act([{remove:'who'}],{actors:{who:cart}});w.go(1/60);assert(!on.rest);assert(Math.hypot(on.v[0],on.v[1])>2,'it flies on');w.go(3);near(on.p[2],.4,.03);assert(on.asleep)
}
{
 // Up with a lift, down again, and over the edge.
 const w=stage(),lift=w.make('lift',[0,0,.5],{}),box=w.make('crate',[0,0,1.1]);w.go(.5);assert.equal(box.rest?.of,lift)
 w.go(4,()=>{lift.v=[0,0,1.5]});assert(lift.p[2]>6);near(box.p[2]-lift.p[2],.5,.03);w.go(3,()=>{lift.v=[0,0,-1.5]});near(box.p[2]-lift.p[2],.5,.03)
 lift.v=[0,0,0];box.asleep=false;box.v=[6,0,2];w.go(2.5);assert(!box.rest&&box.p[0]>3.2,'pushed over the edge');near(box.p[2],.4,.03)
}
{
 // What a holder carries goes where the holder is, also on a cart, and a kind that nobody thought of can carry too.
 const w=stage(),cart=w.make('cart',[0,0,.6]),man=w.make('porter',[1,0,1.7]),flag=w.make('flag',[1,0,1.7]);w.cast.act([{take:'what',for:'who'}],{actors:{who:man,what:flag}});w.go(4,()=>{cart.v=[2,0,0]})
 assert.equal(flag.holder,man);assert.equal(man.rest?.of,cart);assert(cart.p[0]-man.p[0]<1&&man.p[0]>6,'the porter stays');near(flag.p[0],man.p[0],.05);assert(flag.p[2]<man.p[2])
 w.cast.act([{drop:'who'}],{actors:{who:man}});assert(!flag.holder);w.go(.1);assert(!flag.rest||flag.rest.loose)
}
{
 // A tilted deck lets things slide, a level one doesn't.
 const run=tilt=>{const w=stage(),lift=w.make('lift',[0,0,3]),box=w.make('crate',[0,0,3.6]);lift.axes=[[Math.cos(tilt),0,-Math.sin(tilt)],[0,-1,0],[-Math.sin(tilt),0,-Math.cos(tilt)].map(n=>-n)];w.go(1.6);return box.rest?box.rest.at[0]:9}
 assert(Math.abs(run(0))<.05);assert(Math.abs(run(.2))<.3,'and holds on a gentle slope '+run(.2));assert(run(.5)>.5,'it slides '+run(.5))
}
{
 // A truck is no thing of the game, and carries by the same rule: its bed is lower than its roof, it may lean, and it lets go when it is gone.
 const truck={id:-10,kind:'vehicle',def:{name:'Vehicle'},gone:false,p:[0,0,0],v:[0,0,0],top:f=>f<-1?1.4:2.3,body:{box:{front:2.8,back:-2.8,left:-1.4,right:1.4,keel:.5,top:2.3},L:2.8,W:1.4,yaw:0,pitch:0,roll:0,spin:0}}
 let way=0,x=0,y=0;const pose=()=>{truck.p=[x,y,0];truck.axes=[[Math.cos(way),Math.sin(way),0],[Math.sin(way),-Math.cos(way),0],[0,0,1]];truck.body.yaw=way};pose()
 const cast=createCast({kinds,most:60},{floor:()=>0,gravity:()=>9.81,player:()=>({p:[900,900,1],v:[0,0,0],yaw:0}),carriers:()=>truck.gone?[]:[truck]},()=>{},3,{setup:{start:[]}}),go=(sec,f)=>{for(let i=0;i<sec*60;i++){f?.();cast.step()}}
 const box=cast.make('crate',{p:[-2,.3,3]}),roof=cast.make('crate',{p:[0,0,4]}),beside=cast.make('crate',{p:[0,5,.4]});go(3)
 assert.equal(box.rest?.of,truck);near(box.p[2],1.8,.03,'on the bed');near(roof.p[2],2.7,.03,'on the roof');assert(!beside.rest)
 go(4,()=>{way+=.3/60;const v=20/60;x+=v*Math.cos(way);y+=v*Math.sin(way);truck.v=[1200*v/20*Math.cos(way)/60,0,0];pose()})
 assert(Math.hypot(...box.p.slice(0,2))>50);const [f,r]=frames.local(truck,box.p);near(f,-2,.12);near(r,-.3,.12);assert(Math.hypot(...beside.p.slice(0,2))<5.2)
 cast.advance(.02);x+=1;pose();cast.advance(.001);near(box.shown.p[0]-frames.world(truck,box.rest.at)[0],0,.01,'drawn where the truck is now')
 truck.gone=true;go(2);assert(!box.rest);near(box.p[2],.4,.05)
}
{
 // Nobody pays who has nothing to do with it.
 const w=stage();for(let i=0;i<50;i++)w.make('ball',[i*3,0,4]);const t=performance.now();w.go(10);console.log('50 balls without a carrier: '+((performance.now()-t)/600).toFixed(3)+' ms a step');assert(w.cast.actors.every(a=>a.rest===undefined))
}
console.log('One rule for carrying: carts, lifts, hands, bends, slopes and letting go')
