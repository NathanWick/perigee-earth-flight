// The same rain, snow and hail placed by the graphics card (rain-chip.js, the
// usual way where there is one) or by the processor. Both stay in the game.
// The choice belongs to this computer, and a short test runs them in turn on one spot.
// The same test compares other choices the game keeps side by side.
globalThis.rainTrial=(()=>{
 const el=id=>document.getElementById(id),KEY='perigee.rainTrial'
 const modes=[
  {id:'old',name:'Processor',note:'The way it used to work'},
  {id:'chip',name:'Graphics chip',note:'The same rain'},
  {id:'more',name:'Graphics chip, 4× drops',note:'Four times as many, finer drops',more:4}
 ]
 let picked=null,card=false,ready=false,test=null,last,box,hideAt=0
 try{const kept=modes.findIndex(v=>v.id===localStorage.getItem(KEY));if(kept>=0)picked=kept}catch{}
 // What can be compared: its name, its choices, how to show one of them for a
 // moment (null ends that) and where the switch is.
 const subjects={
  rain:{name:'Rain',modes,where:'Start, Dev lab, Rain'},
  look:{name:'Look',modes:[{id:'off',name:'Current look'},{id:'on',name:'Enhanced look'}],order:[0,1,1,0,0,1,1,0],show:id=>globalThis.enhanced?.force(id),where:'Settings, under Graphics'},
  upscale:{name:'Upscaling',get modes(){return upscale.modes},show:id=>upscale.preview(id),where:'Start, Settings, Smart upscaling'}
 }
 const usual=()=>picked??(chipWork.real?1:0)
 const now=()=>test?.kind==='rain'?test.steps[test.at]:usual()
 const show=()=>test.subject.show?.(test.subject.modes[test.steps[test.at]].id)
 function label(){
  const b=el('rainMode');if(!b)return
  const mode=usual()
  b.firstChild.nodeValue='Rain: '+modes[mode].name
  b.disabled=el('rainCompare').disabled=!ready
  b.title=ready?modes[mode].note:'Needs the 3D graphics of this computer'
 }
 function set(i){
  picked=(i+modes.length)%modes.length
  try{localStorage.setItem(KEY,modes[picked].id)}catch{}
  label()
 }
 // Time the graphics card needs for one whole scene. The answer arrives some
 // frames later and is never waited for. Not every browser gives it.
 let gl,ext,open=null,waiting=[]
 function attach(context,rain=true){gl=context;ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');card=true;ready=rain;waiting=[];open=null;label();globalThis.enhanced?.tell()}
 function begin(){
  if(!test||test.clock<SETTLE||!ext||open||waiting.length>8||typeof costScope!=='undefined'&&costScope.on)return
  open=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,open)
 }
 function end(){
  if(open){gl.endQuery(ext.TIME_ELAPSED_EXT);waiting.push({id:open,at:test.at,test});open=null}
  if(!waiting.length)return
  const bad=gl.getParameter(ext.GPU_DISJOINT_EXT)
  while(waiting.length&&(bad||gl.getQueryParameter(waiting[0].id,gl.QUERY_RESULT_AVAILABLE))){
   const q=waiting.shift()
   if(!bad&&test&&q.test===test){
    const a=test.data[test.steps[q.at]];a.card+=gl.getQueryParameter(q.id,gl.QUERY_RESULT)/1e6;a.cards++
   }
   gl.deleteQuery(q.id)
  }
 }
 const SETTLE=600,PHASE=2600,ORDER=[0,1,2,2,1,0,0,1,2]
 function start(kind='rain'){
  const subject=subjects[kind]
  if(!(kind==='rain'?ready:card)||test||!subject)return
  if(!s.walk||s.h>60)return say([['Stand on the ground first, then compare again.','']],8000)
  test={kind,subject,steps:subject.order||ORDER,at:0,clock:0,data:subject.modes.map(()=>({ms:0,frames:0,time:0,worst:0,card:0,cards:0}))}
  last=undefined;show();draw()
 }
 function cancel(){if(test){test.subject.show?.(null);test=null;box.hidden=true}}
 // Once for each played frame, with the processor's work in it.
 function sample(t,cpu){
  if(!test){if(hideAt&&t>hideAt){hideAt=0;box.hidden=true}return}
  const gap=last===undefined?0:t-last
  last=t
  if(!(gap>0)||gap>1000)return
  test.clock+=gap
  if(test.clock>SETTLE){
   const a=test.data[test.steps[test.at]]
   a.ms+=cpu;a.frames++;a.time+=gap;a.worst=Math.max(a.worst,gap)
  }
  if(test.clock<PHASE)return
  test.clock=0
  if(++test.at<test.steps.length){show();return draw()}
  const done=test;cancel()
  report(done)
 }
 function say(rows,time){
  box??=el('rainResult')
  box.replaceChildren(...rows.map(([a,...more])=>{
   const p=document.createElement('p'),b=document.createElement('b');b.textContent=a;p.append(b)
   for(const v of more){const i=document.createElement('span');i.textContent=v;p.append(i)}
   return p
  }))
  box.hidden=false;hideAt=time?performance.now()+time:0
 }
 function draw(){say([['Comparing '+test.subject.name.toLowerCase()+' '+(test.at+1)+' of '+test.steps.length,''],[test.subject.modes[test.steps[test.at]].name,''],['Stand still for a fairer test','']])}
 // What holds the frame rate back, from the time each side needs of a frame.
 function limit(a){
  const frame=a.time/a.frames,cpu=a.ms/a.frames,card=a.cards?a.card/a.cards:null
  if(frame<17.6&&cpu<.8*frame&&(card??0)<.8*frame)return 'Neither chip is at its limit here.'
  if(cpu>=.8*frame&&cpu>=(card??0))return 'The processor sets the pace here.'
  if(card!=null&&card>=.8*frame)return 'The graphics chip sets the pace here.'
  return card==null?'The processor has time left here. This browser hides the graphics chip’s time.':'Neither chip fills the frame. The browser or screen sets the pace.'
 }
 function report({data,subject,kind}){
  if(data.some(a=>!a.frames))return say([['The test was interrupted. Try it again.','']],8000)
  const ms=v=>v.toFixed(1)+' ms',rows=[[subject.name+' test','FPS','Processor','Graphics','Worst']]
  data.forEach((a,i)=>rows.push([subject.modes[i].name,String(Math.round(1000*a.frames/a.time)),ms(a.ms/a.frames),a.cards?ms(a.card/a.cards):'hidden',ms(a.worst)]))
  rows.push([limit(data[kind==='look'?1:0]),''],['Switch in '+subject.where,''])
  say(rows,60000)
 }
 if(el('rainMode')){
  el('rainMode').onclick=()=>set(usual()+1)
  el('rainCompare').onclick=()=>{openPanel('');start()}
 }
 chipWork.hear(label);label()
 return {attach,begin,end,sample,start,cancel,set,limit,modes,
  get chip(){return ready&&now()>0},get more(){return modes[now()].more||1},
  get testing(){return test?test.kind:''},get card(){return card},get mode(){return modes[usual()].id}}
})()
