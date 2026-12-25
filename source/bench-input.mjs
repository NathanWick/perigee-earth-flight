// How long the game itself takes to answer a press: the first picture that
// moves, and how far that picture trails the motion it shows. The browser,
// the graphics chip and the screen come on top and are not counted here.
// node source/bench-input.mjs [folder of another build's public files]
import {readFileSync as read} from 'node:fs'
const dir=process.argv[2]||'public',js=name=>read(dir+'/'+name+'.js','utf8')
const game=Function(js('physics')+'\n'+js('universe')+`
 const flightDeck={advance(){},settings:{level:true}}
 return {home,fly,walkingView,flyingView,mountView,askJump,jumpSpeed,board,setGeo,R}`)()
const {home,fly,walkingView,R}=game
const foot=s=>{for(let i=0;i<30;i++)fly(s,1/120,{});return s}
const kinds={
 'Jump':{start:()=>foot(home()),press:s=>game.askJump(s,game.jumpSpeed),input:{},read:s=>walkingView(s).h,seen:.01},
 'Walk':{start:()=>foot(home()),input:{forward:1},read:s=>walkingView(s).lat*R,seen:.005},
 'Look':{start:()=>foot(home()),input:{look:1},read:s=>walkingView(s).yaw,seen:.002},
 'Ship turn':{start:()=>{const s=home();game.board(s);s.landed=false;game.setGeo(s,.3,.3,.4,3000);for(let i=0;i<240;i++)fly(s,1/120,{forward:1});return s},
  input:{forward:1,turn:1},still:{forward:1},read:s=>game.mountView(game.flyingView(s),true,1.6).yaw,seen:.0005}
}
for(const hz of [60,120])for(const [name,k] of Object.entries(kinds)){
 const first=[],trail=[]
 for(let n=0;n<200;n++){
  // Displays are never exactly in step with the 120 Hz physics.
  const dt=1/hz,phase=(n*.618)%1,wait=((n*.382)%1)*dt,s=k.start()
  fly(s,phase/120,k.still||{})
  for(let i=0;i<4;i++)fly(s,dt,k.still||{})
  const was=k.read(s);k.press?.(s)
  // The same press with the motion worked out in very small steps.
  let t=dt-wait,done=false
  for(let i=0;i<30;i++,t+=dt){
   fly(s,dt,k.input)
   if(!done&&Math.abs(k.read(s)-was)>k.seen){first.push(t*1000);done=true}
  }
  // At an even speed, how much older the picture is than the world.
  const a=k.read(s);fly(s,1/120,k.input);const b=k.read(s),rate=(b-a)*120
  trail.push(1000*(name==='Walk'?(s.lat*R-b)/rate+s.accumulator:30*dt+1/120-(b-was)/rate))
 }
 const mean=a=>a.reduce((p,v)=>p+v,0)/a.length
 console.log(`${hz} Hz  ${name.padEnd(9)} first picture that moves: ${mean(first).toFixed(1)} ms on average, ${Math.max(...first).toFixed(1)} at worst`+(name==='Jump'?'':`; the picture trails by ${mean(trail).toFixed(1)} ms`))
}
