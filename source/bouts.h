// Inside nature::minds. How long a land animal keeps at one thing. Everything
// it does at leisure is a bout: it lies down for minutes, grazes for a good
// while in one place, drinks its fill, looks about, and walks a real distance
// in between, mostly straight on. How much of each, and for how long, follows
// from the drives and the patience of its kind in natures.mjs. Danger, hunger, thirst and company are
// decided in minds.h and may end a bout early. Both the close simulation and
// away.h use these numbers.
namespace bouts {
// Shares of a full stomach or a full drink taken in a second.
constexpr float meal=.03f,nibble=.006f,gulp=.045f;
// Small bodies live faster than big ones.
float tempo(float k){return mn(1.4f,mx(.35f,.3f+.7f*k));}
float rest(Agent &o,int t,float k){return drives::patience(o.id,t)*tempo(k)*(50+130*random(o));}
float graze(Agent &o,int t,float k){return drives::patience(o.id,t)*tempo(k)*(16+34*random(o));}
float draught(Agent &o){return 8+8*random(o);}
float leg(Agent &o,float k){return (2+4*random(o))*mn(1.7f,mx(.32f,k));}
// Now and then it trots a longer way instead of walking. The playful and the
// young do so more often.
bool spry(Agent &o,int t){return random(o)<.1f+.22f*all[t].play+(o.young?.12f:0);}
// In no hurry, so it also turns without haste.
bool calm(const Agent &o){
 return o.panic<=T&&(o.action==Rest||o.action==Eat||o.action==Watch&&o.rousedUntil<=T||o.action==Investigate||
  (o.action==Roam&&!o.foodVisit||o.action==Home||o.action==Regroup)&&o.desire<1.6f);
}
// The next thing to do when nothing is needed. `x`, `y` is its place in the
// herd or by the den, `gap` metres away. `goal` and `stop` are chooseGoal's.
template<class R,class Goal,class Stop>
void next(Agent &o,int t,float k,const R &r,double x,double y,float gap,float leash,float stroll,float run,float roll,float mood,float watch,bool hunter,bool crowded,Goal goal,Stop stop){
 const float room=mx(3,mn(.45f*leash,9));
 const bool walked=o.action==Roam||o.action==Home||o.action==Regroup||o.action==Travel;
 if(gap<=room&&!crowded){
  if(r.asleep){stop(Rest,rest(o,t,k));return;}
  // It has just come to a halt or finished a bout. A short look around first
  // for the watchful, then food or rest. Never one look after another.
  if(walked&&mood>1-.5f*watch){
   o.look=o.yaw+(random(o)-.5f)*1.6f;stop(Watch,3+5*random(o));return;
  }
  // One with an empty stomach has something better to do than lie about.
  const float lie=mx(.04f,1.35f*drives::kind(t).drives[natures::rest][0]-.2f)+.35f*r.rest;
  if(!hungry(o)&&o.action!=Rest&&roll<lie){stop(Rest,rest(o,t,k));return;}
  if(o.action!=Eat&&!hunter&&thirst::pasture(o.x,o.y,t)){stop(Eat,graze(o,t,k));return;}
  if(walked&&roll>.8f){o.look=o.yaw+(random(o)-.5f)*1.2f;stop(Investigate,3+4*random(o));return;}
 }
 // Walk on. Mostly the way it already faces, and back towards its place the
 // farther it has strayed.
 const bool trot=!r.asleep&&o.stamina>.5f&&o.condition<.3f&&spry(o,t);
 // Hurried from God mode, it also goes farther before it stops.
 const float far=leg(o,k)*(trot?2.2f:1)*mx(1,mn(6,gaits::hurry(t))),turn=1.5f*(random(o)-.5f),pull=sm(.3f*room,room,gap);
 const float back=angleOf(y-o.y,x-o.x);
 const float a=o.yaw+turn+pull*wrap(back-o.yaw-turn);
 const float step=gap>room?mx(far,mn(gap*.8f,14)):far,pace=trot?gaits::trot(stroll,run):stroll*(gap>1.6f*room?1.5f:1);
 goal(r.action==3&&gap>room?Home:Roam,o.x+step*cos1(a),o.y+step*sin1(a),pace,2+1.3f*step/pace);
}
}
