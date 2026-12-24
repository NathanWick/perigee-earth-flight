// The city's street things after years outdoors. How each one looks, and
// whether it still stands, follows from the date and its own square metre.
// Nothing is saved: a world set back to its first day has every lamp again.
namespace metro {
constexpr int halfYear=6;
int era(){return ages::shown()/halfYear;}
float outdoors(){return era()*halfYear*ages::month/ages::year;}
ages::Kind stuff(int what){return what==Bench||what==Stall?ages::Timber:what==Car?ages::Coachwork:what==Planter?ages::Stone:ages::Iron;}
U named(int x,int y){return hash(U(x)*73856093u^U(y)*19349663u);}
float spent(int what,int x,int y){return outdoors()/ages::life(stuff(what),named(x,y));}
Fate fate(int what,int x,int y){
 if(!era()||what==Planter)return Standing; // stone outlasts the calendar
 const float s=spent(what,x,y);
 return s>=1?Gone:s>ages::table[stuff(what)].whole?Fallen:Standing;
}
void wear(Item &p,ages::Kind kind,float damp,float vary){
 const auto s=ages::skin(kind,outdoors(),damp,vary);
 p.flags|=Weathered;p.data[1]=s.worn;p.data[2]=vary;
 p.data[3]=float(U(s.bare.x)<<16|U(s.bare.y)<<8|U(s.bare.z));
}
void decay(Street &q){
 const float damp=1-dryland(west+(q.cell%columns+.5f)*pitchX,south+(q.cell/columns+.5f)*pitchY);
 int next=0;
 for(int k=0;k<listSize;k++){
  Item &p=q.items[k];
  while(next<q.things&&k>=q.list[next].first+q.list[next].count)next++;
  const Thing *t=next<q.things&&k>=q.list[next].first?&q.list[next]:nullptr;
  if(p.flags==255||p.flags&Hidden)continue;
  const int m=p.material;
  // Parts of one thing age alike.
  const float vary=rand1(t?named(fl(t->x),fl(t->y))+5:named(fl(p.x*4),fl(p.y*4)));
  if(t&&t->what==Stall&&m==Paint){p.flags=255;continue;} // the fruit is long gone
  // Remains sink into the ground until nothing is left.
  if(t&&t->state>=0){
   const float s=spent(t->what,fl(t->x),fl(t->y)),whole=ages::table[stuff(t->what)].whole;
   const float left=1-.8f*sat((s-whole)/(1-whole));
   p.z=ground+(p.z-ground)*left;p.hz*=left;
  }
  if(m==Wood||(m==Goods&&t))wear(p,ages::Timber,damp,vary);
  else if(m==Fabric||m==Sign)wear(p,ages::Cloth,damp,vary);
  else if(m==Paint)wear(p,ages::Coachwork,damp,vary);
  else if(m==Metal||(m==Plain&&t&&t->what!=Car))wear(p,ages::Iron,damp,vary); // tyres stay black
  else if((m==Stone||m==Concrete)&&p.z-p.hz<ground+1)wear(p,ages::Stone,damp,vary);
 }
}
}
