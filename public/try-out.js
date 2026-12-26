'use strict'
// Can this computer keep up with a nicer picture? One way to find out, for the
// enhanced look (enhanced.js) and for smart upscaling (upscale.js). It is only
// asked where the player has made no choice.
// Smooth play earns it a try. When play stops being smooth it comes off, and
// only if that helped was it to blame. A computer that failed its first try is
// left alone for a month. One where it has worked starts with it, and gets three
// chances in one visit, because a flood or a crowd can be the cause too.
//   key   where this computer keeps the answer
//   tell  called after it comes on or goes off
globalThis.tryOut=(key,tell)=>{
 const AGAIN=30*864e5,WINDOW=90,SETTLE=4000
 let on=false,proven=false,refused=false,last=0,hold=0,n=0,sum=0,late=0,good=0,bad=0,before=0,strikes=0
 try{const v=localStorage.getItem(key);proven=v==='yes';refused=Date.now()-Number(v?.match(/^no (\d+)$/)?.[1]||0)<AGAIN}catch{}
 const note=v=>{try{localStorage.setItem(key,v)}catch{}}
 const clear=()=>{n=sum=late=0}
 function wear(yes,now,rest=SETTLE){on=yes;good=bad=0;clear();hold=now+rest;tell()}
 function blame(now){
  before=0
  if(proven&&++strikes<3){hold=now+strikes*120000;return}
  refused=true;proven=false;note('no '+Date.now());return 'off'
 }
 // Called for every frame. sharp: the full resolution is drawn. able: there is a
 // graphics chip, and neither a phone nor Performance quality rules it out.
 // Answers 'on' or 'off' when the player should hear about a change.
 function frame(now,playing,sharp,able){
  if(!able){if(on)wear(false,now);before=last=0;return}
  if(proven&&!strikes&&!on&&!before&&now>=hold)wear(true,now)
  const dt=now-last
  if(!playing||!last||dt<=0||dt>1500){last=playing?now:0;clear();return}
  last=now
  if(now<hold)return
  sum+=dt;late+=dt>21
  if(++n<WINDOW)return
  const mean=sum/n,slow=late>=.4*n,smooth=late<=.1*n&&mean<18.5
  clear()
  if(before){
   if(!slow||mean<.92*before)return blame(now)
   // Just as slow without it. Something else sets the pace.
   before=0;wear(true,now,60000);return
  }
  if(on){
   // The first time it must also hold the full resolution. Later a dip is
   // left to alpine.js, which raises it again by itself.
   if(!slow&&(sharp||proven)){bad=0;if(!proven&&++good>=4){proven=true;note('yes')}return}
   bad+=slow?4:1
   if(bad>7){wear(false,now,1500);before=mean}
   return
  }
  if(refused)return
  good=smooth&&sharp?good+1:0
  if(good>1){wear(true,now);return proven?undefined:'on'}
 }
 return {frame,
  // Frames so slow that the graphics chip itself is in doubt.
  drop(now){wear(false,now);blame(now)},
  get on(){return on},
  // Off for a moment, to see whether that helps.
  get judging(){return before>0},
  // On, but not yet sure to stay. Two things must not be tried at once.
  get doubtful(){return before>0||on&&(!proven||bad>0)},
  get waiting(){return !on&&!before&&!proven&&!refused}}
}
