// Local habitat simulation. Animal groups follow repeatable paths across
// adjacent cells so that an expedition can catalogue the same species.
const species=['Red deer','Elk','Bison','Red fox','Grey wolf','Brown bear','Hare','Wild horse','Mountain sheep','Boar','Eagle','Butterfly','Dolphin','Elephant','Giraffe','Zebra','Lion','Flamingo','Crocodile','Dromedary','Ibex','Starling','Scarlet macaw','Monarch','Salmon','Tapir','Aurora reindeer']
if(globalThis.groundId){
 species[3]=globalThis.groundId===2?'Martian dusk runner':'Aurora runner'
 species[6]=globalThis.groundId===2?'Martian sprig':'Moon tuft'
}

const sightings=new Set()
let scanMask=0
const extraSightings=new Set(),crewSightings=new Set()
function logged(i){return i<27?!!((scanMask|journalMask)&(1<<i)):extraSightings.has(i)||crewSightings.has(i)}
// `recalled` is one that a saved world already knew, so it is no news. The
// others wait in `newSights` until the player is really there to be told.
let newSights=[]
function sight(i,recalled=false){
 if(sightings.has(i))return
 sightings.add(i);if(i<27)scanMask|=1<<i;else extraSightings.add(i)
 if(!recalled&&species[i]&&newSights.length<20)newSights.push(i)
}
function tellSights(){
 for(const i of newSights.splice(0))globalThis.signals?.report('first',()=>({who:['player'],what:['animal',species[i]],by:'player',species:species[i],type:i,...nearestAnimal(i)}))
}
// Where the closest one of a kind stands, among those beside the player.
function nearestAnimal(type){
 if(typeof trail==='undefined'||typeof alpine==='undefined')return {}
 const [x,y]=alpine.local(s);let best=null,metres=Infinity
 for(const o of trail.nearby?.()||[])if(o.type===type){const d=Math.hypot(o.x-x,o.y-y);if(d<metres){best=o;metres=d}}
 return best?{at:[best.x,best.y,best.z||0],metres:Math.round(metres),id:best.id}:{}
}
const hides=[
 [],[],['#483020','#966139',1.63],['#af3917','#ef8337',.73],['#52555a','#aeb4ad',.94],['#482a19','#815238',1.47],['#8c7360','#e6d7bd',.42],['#70391e','#bc7441',1.53],['#897c6b','#e6dfcb',.93],['#392820','#6d4934',.86]
]
function animal(c,type,t,seed){
 if(type<2){grazer(c,t,type?1:2);return}
 const wave=Math.sin(t*4.8+seed),alert=Math.sin(t*.87+seed)
 const oval=(x,y,a,b,color,angle=0)=>{
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,angle,0,TAU);c.fill()
 }
 const line=(color,width,...pts)=>{
  c.lineWidth=width;c.lineCap='round';c.strokeStyle=color;c.beginPath()
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.stroke()
 }
 if(type===12){
  c.rotate(.6*Math.cos(t*2+seed))
  oval(0,0,1,.25,'#4b7487');oval(.8,0,.42,.086,'#b5d4cd')
  oval(-.9,0,.33,.08,'#374f65',.42);oval(-.9,0,.33,.08,'#374f65',-.42)
  oval(-.18,-.22,.24,.061,'#415b6d',.94);oval(.6,-.06,.029,.029,'#0c1620');return
 }
 const [dark,light]=hides[type],fox=type===3,wolf=type===4,canine=fox||wolf,horse=type===7,bison=type===2,bear=type===5,hare=type===6,sheep=type===8
 const y=horse?-.86:canine?-.58:hare?-.36:-.63
 const span=hare?.27:.45
 const walk=wave*(hare?.23:.11)
 const legs=side=>{
  for(let k of [-1,1]){
   let hip=k*span,ankle=hip+side*k*walk,middle=hip-.072*k+walk*.45
   line(side===1?dark:'#2e211d',horse?.056:bear?.148:.087,hip,y,middle,y*.42,ankle,-.058)
   oval(ankle+.03,-.045,.074,.047,'#221a19')
   oval(hip,y+.10,bear?.19:.12,hare?.14:.226,dark)
  }
 }
 legs(-1)
 if(canine||horse){
  line(dark,horse?.11:.138,-.5,y-.07,-.82,y+.08,-.92,y+.36+.06*wave)
  if(fox)oval(-.95,y+.35+.06*wave,.075,.125,'#f1dfc8',.43)
 }
 const coat=c.createLinearGradient(0,y-.32,0,y+.23)
 coat.addColorStop(0,light);coat.addColorStop(1,dark)
 oval(0,y,hare?.39:.637,canine?.183:horse?.245:.317,coat)
 legs(1)
 oval(0,y-.025,hare?.35:.59,canine?.171:horse?.219:.257,coat)
 if(bison||bear)oval(.31,y-.102,.375,bison?.413:.31,dark)
 if(hare)oval(-.39,y,.10,.091,'#fbf0d9')
 if(sheep)for(let i=0;i<9;i++)oval(-.51+.121*i,y-.126,.162,.165+.04*Math.sin(i),light)
 c.save();c.translate(hare?.31:.51,y)
 c.rotate((horse?.58:.13)*alert)
 if(horse){
  line('#2f201a',.175,-.12,-.13,.12,-.6)
  line(light,.237,-.09,0,.185,-.5);c.translate(.14,-.49)
 }
 if(canine)c.translate(.04,-.12)
 if(hare)c.translate(0,-.16)
 if(bison)c.translate(.083,.022)
 oval(.048,-.025,bison?.244:.197,bison?.289:.207,dark)
 oval(.19,.044,canine?.203:.16,canine?.096:.12,fox?'#fff0d8':light,.24)
 oval(canine?.36:.317,.086,.051,.055,'#201e20')
 for(let k of [-1,1]){
  oval(-.05+.069*k,-.206,hare?.067:.074,hare?.27:canine?.14:.08,dark,k*.46-.21)
  if(bison||sheep)line('#dfcc9e',.042,.02,-.13,.04+k*.132,-.233,.056+k*.167,-.33)
 }
 oval(.133,-.061,.026,.026,'#15181c');c.restore()
}
function herds(p,g,items,project,ground,dry,X,Y,cos,T,w,h,random,variant,onLand){
 if(p.h>178)return
 const alive=p.body===0||kind(p.body)===11
 if(!alive)return
 const cell=42,startX=Math.floor(X/cell),startY=Math.floor(Y/cell)
 const area=Math.floor(X/320)+Math.floor(Y/320)*50000
 for(let a=startX-5;a<=startX+5;a++)for(let b=startY-4;b<=startY+4;b++){
  const seed=variant(a,b),id=(seed>>>0)%10
  let x=((a+.18+.64*random(seed+106))*cell-X)*cos,y=(b+.18+.64*random(seed+93))*cell-Y
  if(Math.hypot(x,y)>170)continue
  const land=dry(X+x/cos,Y+y),type=land?id:12
  if(onLand!==land||!land&&random(seed)<.46)continue
  let size=type===12?1:type<2?1.15:hides[type][2]
  const count=type===5?2:2+(seed>>>7)%5
  for(let j=0;j<count;j++){
   const time=T+random(seed+j)*23,phase=time*.28+seed%29
   let dx=x+Math.sin(phase)*6.5+(random(seed+j*51)-.5)*14
   let dy=y+Math.cos(phase*.69)*4.6+(random(seed+j*71)-.5)*13
   let d=Math.hypot(dx,dy)
   if(d>139||d<.3)continue
   if(p.body===0&&land&&Math.hypot(dx+(p.lon-HOME_LON)*R*cos,dy+(p.lat-HOME_LAT)*R)<29)continue
   const shy=smooth(14,2,d)
   dx+=dx/d*shy*3.6;dy+=dy/d*shy*3.6
   const z=land?ground(dx,dy):-p.h+.9*Math.sin(time*2+seed)
   const pt=project(dx,dy,z)
   if(!pt||pt[0]<-50||pt[0]>w+50||pt[1]<-30||pt[1]>h+100||!land&&z< -p.h-.25)continue
   let alpha=smooth(178,48,p.h)*smooth(139,88,d)
   if(d>36&&land&&!habitat.valley(p))for(let k=.24;k<1;k+=.225)alpha*=smooth(-1,.4,z*k-ground(dx*k,dy*k))
   if(alpha<.02)continue
   if(alpha>.52&&d<42&&pt[0]>0&&pt[0]<w&&pt[1]>0&&pt[1]<h)sight(type)
   const direction=Math.cos(phase)*Math.cos(p.yaw)+Math.sin(phase*.69)*Math.sin(p.yaw)
   items.push({animal:true,pt,type,seed:seed+j,time,alpha,size:size*(.79+random(seed+j*47)*.36),dir:direction>0?1:-1})
  }
 }
 // A cluster lives around each meadow. Each wing closes about the thorax.
 if(onLand&&p.h<14)for(let i=0;i<40;i++){
  const seed=area+i,phase=T*.63+seed
  const x=13*Math.sin(i*7.06)+1.9*Math.sin(phase),y=14*Math.cos(i*4.39)+1.24*Math.cos(phase)
  const pt=project(x,y,ground(x,y)+1.22+.46*Math.sin(phase*3))
  if(!pt||pt[0]<0||pt[0]>w||pt[1]<0||pt[1]>h)continue
  const r=Math.min(12,pt[2]*.048)
  g.globalAlpha=smooth(14,4,p.h);g.fillStyle=['#ffd169','#ff9451','#89ccfc'][i%3]
  for(let k of [-1,1]){
   g.beginPath();g.ellipse(pt[0]+k*r*.47,pt[1],r*(.18+.44*Math.abs(Math.cos(T*12+i))),r*.85,k*.6,0,TAU);g.fill()
  }
  if(p.walk&&r>1.4)sight(11)
 }
 g.globalAlpha=1
}
// Generated species list
const wildlife=[["Great white shark","shark",2.25,9],["Hammerhead shark","hammer",1.65,9],["Whale shark","whaleShark",3.1,9],["Blacktip reef shark","shark",1.16,9],["Giant Pacific octopus","octopus",1.23,9],["Blue-ringed octopus","octopus",0.48,9],["Manta ray","ray",1.65,9],["Spotted stingray","ray",0.88,9],["Clownfish","fish",0.43,9],["Blue tang","fish",0.5,9],["Butterflyfish","fish",0.37,9],["Lionfish","spiny",0.56,9],["Pufferfish","puff",0.55,9],["Swordfish","sword",1.3,9],["Barracuda","sword",0.86,9],["Koi","fish",0.55,2],["Rainbow trout","fish",0.6,1],["Piranha","fish",0.39,8],["Catfish","eel",0.76,2],["Moray eel","eel",0.98,9],["Electric eel","eel",1.13,8],["Orca","whale",2.66,9],["Humpback whale","whale",3.6,9],["Beluga","whale",1.95,9],["Moon jellyfish","jelly",0.64,9],["Sea nettle","jelly",0.75,9],["Reef squid","squid",0.82,9],["Cuttlefish","squid",0.48,9],["Red king crab","crab",0.68,9],["Blue crab","crab",0.42,2],["Green sea turtle","seaTurtle",0.99,9],["Leatherback turtle","seaTurtle",1.36,9],["Galápagos tortoise","tortoise",1.09,5],["Box turtle","tortoise",0.42,0],["King cobra","cobra",1.18,8],["Western rattlesnake","snake",0.88,1],["Emerald tree boa","snake",0.95,8],["Corn snake","snake",0.63,5],["Green anaconda","snake",1.92,2],["Gila monster","lizard",0.7,1],["Leopard gecko","gecko",0.47,7],["Crested gecko","gecko",0.44,8],["Green iguana","lizard",0.94,2],["Panther chameleon","gecko",0.63,8],["Komodo dragon","lizard",1.68,3],["Bearded dragon","lizard",0.59,7],["American alligator","gator",1.56,2],["Dart frog","frog",0.33,8],["Red-eyed tree frog","frog",0.36,8],["Bullfrog","frog",0.5,2],["Axolotl","axolotl",0.54,2],["Fire salamander","gecko",0.42,6],["Honeybee","bee",0.25,0],["Bumblebee","bee",0.33,6],["Hornet","bee",0.29,3],["Blue morpho","flutter",0.42,8],["Luna moth","flutter",0.46,6],["Swallowtail","flutter",0.38,0],["Emperor dragonfly","dragonfly",0.38,2],["Scarlet dragonfly","dragonfly",0.37,8],["Seven-spot ladybird","beetle",0.22,0],["Hercules beetle","beetle",0.37,8],["Jewel beetle","beetle",0.28,6],["Carpenter ant","ant",0.22,5],["Fire ant","ant",0.21,3],["Praying mantis","mantis",0.41,6],["Grasshopper","mantis",0.32,5],["Tarantula","spider",0.39,1],["Jumping spider","spider",0.27,6],["Black widow","spider",0.31,1],["Bark scorpion","scorpion",0.39,1],["Emperor scorpion","scorpion",0.48,3],["Garden snail","snail",0.31,0],["Siberian husky","dog",0.84,4],["Golden retriever","dog",0.87,0],["Border collie","dog",0.78,5],["Corgi","dog",0.61,0],["Tabby cat","cat",0.53,0],["Tuxedo cat","cat",0.54,0],["Siamese cat","cat",0.51,0],["Snow leopard","cat",1.05,4],["Bengal tiger","cat",1.46,8],["Jaguar","cat",1.13,8],["Cheetah","cat",1.13,3],["Red panda","panda",0.76,6],["Giant panda","panda",1.32,6],["Raccoon","panda",0.71,6],["Polar bear","bear",1.97,4],["Black bear","bear",1.45,6],["Highland cow","cow",1.41,5],["Holstein cow","cow",1.46,5],["Mountain goat","goat",0.99,1],["Alpaca","alpaca",1.05,5],["Llama","alpaca",1.26,1],["Pig","pig",0.88,5],["Hedgehog","hedgehog",0.39,0],["Emperor penguin","penguin",0.91,4],["Mallard duck","duck",0.6,2],["Mute swan","duck",1.07,2],["Barn owl","owl",0.69,6],["Snowy owl","owl",0.73,4],["Toucan","toucan",0.79,8],["Kingfisher","toucan",0.47,2],["Hummingbird","bird",0.36,8],["Puffin","bird",0.54,4],["Peacock","peacock",1.02,3],["Harbor seal","seal",1.18,9],["Walrus","seal",1.72,4],["Fennec fox","dog",0.58,7],["Meerkat","panda",0.59,7],["American badger","badger",0.7,5],["Unicorn","unicorn",1.42,6],["Dragon","dragon",2.45,1],["Blue whale","whale",3.72,9],["Giant squid","squid",2.91,9],["Goblin shark","shark",1.66,9],["Megalodon","shark",3.41,9]]
species.push(...wildlife.map(r=>r[0]))
