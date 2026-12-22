// Net local storage change per minute of hydraulic simulation. A steady
// river can read zero even while it carries water through this window.
function waterSampler(){
 const gallons=264.17205236
 let ref,last,rate
 function reset(){ref=last=rate=null}
 function read(m,actor,x,y,z,mode,time){
  const i=Math.floor(x),j=Math.floor(y)
  const [volume,kind,rim,below]=new Float64Array(m.memory.buffer,m.surveyWaterVolume(i,j,z),4)
  const amount=volume*gallons
  const now={m,actor,i,j,mode,time,amount,below,z}
  if(!last||last.m!==m||last.actor!==actor||last.i!==i||last.j!==j||last.mode!==mode||
    last.below!==below||below&&Math.abs(z-last.z)>1||time<=last.time||time-last.time>2){
   ref=now;rate=null
  }else if(time-ref.time>=1){
   rate=(amount-ref.amount)*60/(time-ref.time)
   ref=now
  }
  last=now
  return {amount,kind,rim,below,rate}
 }
 return {read,reset}
}
if(typeof document!=='undefined')globalThis.waterGauge=(()=>{
 const root=document.createElement('div'),sampler=waterSampler()
 root.id='waterGauge';root.hidden=true
 root.innerHTML='<div></div><div><b></b><i></i></div><div></div>'
 $('pacing').append(root)
 const format=v=>v.toLocaleString('en-US',{maximumFractionDigits:Math.abs(v)<100?1:0})
 const kinds=['Water','Ocean · Infinite supply','River · Upstream supply','Lake · Finite storage','Stored water','Spring supply']
 let after=0
 function reset(){after=0;sampler.reset();root.hidden=true}
 function sample(t){
  if(t<after)return
  const m=alpine.hydro()
  if(paused||hidden||panel||!s.walk||s.trip||s.body!==(globalThis.groundId||0)||!m?.surveyWaterVolume)return reset()
  after=t+360
  const target=this.target,[x,y]=target?[target.i,target.j]:alpine.local(s)
  const z=target?.z??s.feet??m.terrainLevel(x,y)
  const {amount,kind,rate,rim}=sampler.read(m,s,x,y,z,!!target,alpine.waterTime)
  const source=kinds[kind]
  root.children[0].textContent=(target?'Aim':'Feet')+' · 5 m radius'
  root.querySelector('b').textContent='≈ '+format(amount)+' gal'
  const change=root.querySelector('i')
  change.textContent='Net '+(rate==null?'—':(rate>=.05?'+':'')+format(Math.abs(rate)<.05?0:rate))+' gpm'
  change.dataset.flow=rate<-.05?'down':rate>=.05?'up':''
  root.children[2].textContent=amount?source+(kind===4&&!rim?' · Contained':''):'No water'
  root.title='Estimated US gallons in a 5 m radius. Gpm measures net change per minute in the same area. Hold your aim steady.'
  root.hidden=false
 }
 return {sample,reset}
})()
