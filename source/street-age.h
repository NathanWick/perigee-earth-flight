// The city's street things after years outdoors. How each one looks, and
// whether it still stands, follows from the date and its own square metre.
// Nothing is saved: a world set back to its first day has every lamp again.
namespace metro {
constexpr int halfYear=6;
int era(){return ages::shown()/halfYear;}
float outdoors(){return era()*halfYear*ages::month/ages::year;}
ages::Kind stuff(int what){return what==Bench||what==Stall||what==Hedge?ages::Timber:what==Car?ages::Coachwork:what==Planter?ages::Stone:ages::Iron;}
U named(int x,int y){return hash(U(x)*73856093u^U(y)*19349663u);}
float spent(int what,int x,int y){return outdoors()/ages::life(stuff(what),named(x,y));}
Fate fate(int what,int x,int y){
 if(!era()||what==Planter||what==Hedge)return Standing; // stone outlasts the calendar, and a hedge grows back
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
  if(p.flags==255||(p.flags&Hidden&&!t))continue;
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
  if(p.flags&Hidden)continue;
  if(m==Wood||(m==Goods&&t))wear(p,ages::Timber,damp,vary);
  else if(m==Fabric||m==Sign)wear(p,ages::Cloth,damp,vary);
  else if(m==Paint)wear(p,ages::Coachwork,damp,vary);
  else if(m==Metal||(m==Plain&&t&&t->what!=Car))wear(p,ages::Iron,damp,vary); // tyres stay black
  else if((m==Stone||m==Concrete)&&p.z-p.hz<ground+1)wear(p,ages::Stone,damp,vary);
 }
}
// What years do to walls, roofs, roadway and paint. They are large and stay
// put, so the whole city shares one set and the shaders vary it by place.
// Walls: share worn, moss, years, colour under it. Streets: share of its life
// the paint has used, how far the asphalt has faded, how far grass has come.
float ageing[8];
const float *wear(){
 const float years=outdoors(),damp=1-dryland(west+columns*pitchX*.5f,south+rows*pitchY*.5f);
 const auto &paint=ages::table[ages::Marking],&road=ages::table[ages::Asphalt],&wall=ages::table[ages::Masonry];
 ageing[0]=wall.most*years/(years+wall.soon);ageing[1]=wall.moss*damp*years/(years+70);
 ageing[2]=years;ageing[3]=float(wall.bare);
 ageing[4]=years/(paint.least+paint.extra*.5f);ageing[5]=road.most*years/(years+road.soon);
 ageing[6]=era()?sm(.18f,.8f,years/160):0;ageing[7]=0;
 return ageing;
}
API(metroAge) const float* metroAgeApi(){return wear();}
}
