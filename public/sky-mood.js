// A colour that lies over the whole sky, and how much light still comes
// through: a sky that glows red, the dark under soot, a green storm light.
// `sky` in a rule of a game sets it (docs/games.md). The engine draws the sky
// and the haze with it (`skyMood` in source/earth.cpp), alpine.js the light on
// the ground. Never saved, and gone when the game ends.
globalThis.skyMood=(()=>{
 const clear={tint:[0,0,0],share:0,light:1,side:[0,1],narrow:0}
 let from={...clear},to={...clear},begun=0,lasts=0,now={...clear},told=''
 const clock=()=>typeof s==='undefined'?0:s.time,mix=(a,b,t)=>a+(b-a)*t
 function read(){
  const t=lasts?Math.max(0,Math.min(1,(clock()-begun)/lasts)):1
  // From a clear sky the colour is there at once and only its share grows.
  const a=from.share?from.tint:to.tint,b=to.share?to.tint:a
  now={tint:a.map((v,i)=>mix(v,b[i],t)),share:mix(from.share,to.share,t),light:mix(from.light,to.light,t),side:to.narrow?to.side:from.side,narrow:mix(from.share?from.narrow:to.narrow,to.share?to.narrow:from.narrow,t)}
  return now
 }
 // `side` is east and north of where it glows, for a glow from one side.
 function set(tint,share=1,light=1,over=2,side=null){
  from=read();begun=clock();lasts=Math.max(0,over)
  const n=parseInt(String(tint).slice(1),16);to={tint:[n>>16&255,n>>8&255,n&255],share,light,side:side||[0,1],narrow:+!!side}
 }
 function clearAll(){from={...clear};to={...clear};lasts=0;read()}
 // Hands it to the engine before a frame is drawn, only when it changed.
 function tell(m){
  const q=read(),key=q.share||q.light!==1?[...q.tint.map(Math.round),Math.round(q.share*50),Math.round(q.light*50),Math.round(q.narrow*50),...q.side].join():''
  if(key!==told&&m?.skyMood){told=key;m.skyMood(...q.tint,q.share,...q.side,q.narrow)}
  return q
 }
 // The colour of the light that such a sky gives, 1 where nothing changes.
 function shade(out){
  if(!now.share&&now.light===1)return out
  const most=Math.max(1,...now.tint)
  for(let i=0;i<3;i++)out[i]*=mix(1,now.tint[i]/most,now.share*(.8-.6*now.narrow))*Math.max(1,now.light)
  return out
 }
 return {to:set,clear:clearAll,tell,shade,get now(){return read()},get active(){return now.share>0||now.light!==1}}
})()
