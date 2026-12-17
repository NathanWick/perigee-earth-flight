// Spy on real presentation calls. A width/height write wipes a canvas even
// when the value hasn't changed. No simulated display tick may end that way.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const code=readFileSync('public/flight.js','utf8')
function part(from,to){
 const i=code.indexOf(from),j=code.indexOf(to,i)
 assert(i>=0&&j>i)
 return code.slice(i,j)
}
let resizeCount=0,front,raf=[],draws=0,restores=0,missing=false
const canvas=new Proxy({addEventListener(){}},{set(target,key,value){
 if(key==='width'||key==='height'){resizeCount++;front=null}
 target[key]=value;return true
}})
const ctx={globalAlpha:1,drawImage(layer,...coords){
 assert.ok(coords.every(Number.isFinite))
 assert.deepEqual(coords.slice(-4),[0,0,canvas.width,canvas.height])
 if(this.globalAlpha<1)assert.equal(front,'sky')
 front=layer.id;draws++
}}
const alpine={present(p,a){if(a&&!missing)return {id:'ground'}}}
const app=Function('canvas','ctx','alpine','requestAnimationFrame','recover',`
 const mobileDisplay=true,window={addEventListener(){}},document={hidden:false},compass={clientWidth:120,clientHeight:58},$=()=>compass
 let innerWidth=390,innerHeight=844,W,H,sw,sh,dpr,devicePixelRatio=3,worker,buffer,onresize
 let paused=false,started=false,firstPerson=true,s={walk:true},flightGL,frame,gpuRender,scene,displayed,sceneCount=0
 const prepareFlight=()=>{},requestScene=()=>{},failure=()=>{}
 async function software(){gpuRender=null;recover()}
 ${part('function resize(){','function begin(){')}
 ${part('function drawMobile(','function draw(){')}
 return {
  size(w,h){innerWidth=w;innerHeight=h;onresize()},
  draw(alpha){return drawMobile({weather:[0,0],body:0,fov:1},alpha)},
  gpu(lost){gpuRender=()=>{};flightGL={canvas:{id:'sky'},isContextLost:()=>lost,drawingBufferWidth:500,drawingBufferHeight:200}},
  worker(){scene={id:'sky',width:320,height:480};frame={fov:1.4,body:0}}
 }
`)(canvas,ctx,alpine,cb=>raf.push(cb),()=>restores++)
function rotate(w,h){
 for(let i=0;i<30;i++)app.size(w,h)
 assert.equal(raf.length,1)
 raf.shift()()
}
app.draw(1)
assert.equal(front,'ground')
assert.equal(resizeCount,2)
for(let i=0;i<120;i++){
 rotate(390,844);app.draw(1);assert.equal(front,'ground')
}
assert.equal(resizeCount,2)
rotate(0,0);app.draw(1)
assert.equal(resizeCount,2)
rotate(844,390)
for(let i=0;i<90;i++)app.draw(0)
assert.equal(resizeCount,2)
assert.equal(front,'ground')
app.draw(.25)
assert.equal(ctx.globalAlpha,1)
assert.equal(resizeCount,4)
app.gpu(false);app.draw(.25)
assert.equal(front,'ground')
app.draw(0)
assert.equal(front,'sky')
rotate(390,844)
missing=true;app.draw(1)
assert.equal(front,'sky')
assert.equal(resizeCount,4)
app.gpu(true);app.draw(0)
assert.equal(restores,1)
assert.equal(front,'sky')
assert.equal(resizeCount,4)
app.worker();app.draw(0)
assert.equal(resizeCount,6)
assert.equal(front,'sky')
missing=false
for(let i=0;i<90;i++){
 rotate(...(i%2?[1024,768]:[360,720]))
 app.draw(i/89)
 assert.ok(canvas.width*canvas.height<=1001200)
 assert.equal(front,i?'ground':'sky')
}
assert.equal(draws,127 + 2*89) // 88 blended frames and two single-layer endpoints
console.log('Mobile display passed: repeated rotation, delayed frames, GL loss and worker recovery')
