#pragma once
// Creatures that arrive as data, while the game runs. A recipe is a list of
// numbers that public/cast-body.js writes from a character's record. It names
// the same building blocks that the files in source/fauna/ use: a trunk, legs,
// a tail, a head, a coat, and things that grow out of the skin. One drawer
// reads them all, so a new creature needs no new engine. docs/casts.md.
namespace casts {
using namespace beasts;
constexpr int most=48,first=1024; // Slots, and the type of the one in slot 0.
// Only floats, in this order. `layout` in cast-body.js is its other half.
struct Layer {float on,kind,color,much,axis,from,to,size,bend,seed,spare[2];};
struct Growth {float on,u0,u1,count,turn,mirror,len,wide,deep,lean,curl,arch,shape,color,tip,sway,twist,spare[3];};
struct Recipe {
 float live,way,stations,torso,legs,skin,heads,tone;
 float flex,headDown,headLength,grazeHead,flat,wriggle,layers,growths;
 Station body[16];
 Leg hind,fore;
 float boot[2][4];       // kind, size, claws, colour
 Tail tail;float spare[2];
 Station head[12];
 float eyes[3][10];      // on, x, y, z, r, iris, lid, pupil, ahead, almond
 float ears[12];         // on, base, tip, w, round, cup, outer, inner
 float nose[6];          // on, x, z, w, h, colour
 float reach;            // farthest from the ground below its middle, metres
 float room[3];
 Layer coat[16];
 Growth grow[32];
};
static_assert(sizeof(Recipe)==1088*sizeof(float));
Recipe recipes[most];
API(castRecipe) float* castRecipe(int slot){return slot>=0&&slot<most?(float*)&recipes[slot]:nullptr;}
API(castFirst) int castFirst(){return first;}
bool has(int t){return t>=first&&t<first+most;}
float reach(int t){return mx(1.f,recipes[t-first].reach);}
V tone(int t){return rgb(U(recipes[t-first].tone));}
// 0 fur, 1 scales, 2 feathers, 3 smooth: what is printed on it from close by.
int skin(int t){return int(recipes[t-first].skin);}

enum {Trunk=1,Limb=2,Rear=4,Skull=8};
// A coat is a few layers of paint, each laid over the ones before it. A layer
// covers a part of the body between two places, softly, in one pattern.
ONE_COPY V paint(const Recipe &q,const Spot &s,int where){
 V c=rgb(U(q.tone));const int n=int(q.layers);
 for(int i=0;i<n;i++){
  const Layer &l=q.coat[i];
  if(!(int(l.on)&where))continue;
  float w=l.much;
  if(l.axis>0){
   const float v=l.axis==1?s.top:l.axis==2?s.u:l.axis==3?s.x:l.axis==4?s.z:ab(s.side);
   // From one place to the other it goes from nothing to all of it.
   w*=l.from<l.to?sm(l.from,l.to,v):1-sm(l.to,l.from,v);
  }
  if(w<=.002f)continue;
  if(l.kind==1){ // Stripes across the body, bent by noise so none are alike.
   const float a=(where==Trunk||where==Skull?s.x:s.u)/l.size+l.bend*(blot(s.x,s.y,s.z,3*l.size,U(l.seed))-.5f)*2;
   w*=sm(-.15f,.35f,sin1(TAU*(a-fl(a))));
  }else if(l.kind==2)w*=sm(.56f,.62f,blot(s.x,s.y,s.z,l.size,U(l.seed)));
  else if(l.kind==3)w*=blot(s.x,s.y,s.z,l.size,U(l.seed));
  c=mix(c,rgb(U(l.color)),w);
 }
 return c;
}

// The skin that was drawn last, kept so that things can grow out of it.
V bed[ringsMost][sidesMost],core[ringsMost];int bedRows=0,bedSides=0;
void keep(){
 bedRows=sleeve.n;bedSides=sleeve.sides;
 for(int r=0;r<bedRows;r++){
  V c={};for(int i=0;i<=bedSides;i++){bed[r][i]=sleeve.p[r][i];if(i<bedSides)c=c+bed[r][i];}
  core[r]=c*(1.f/bedSides);
 }
}
// A place on it: u from its first row to its last, turn round it with 0 at the
// left, a quarter at the top and three quarters underneath.
V on(float u,float turn,V &out,V &along){
 const float a=sat(u)*(bedRows-1),b=(turn-fl(turn))*bedSides;
 const int r=int(mn(bedRows-2,fl(a))),i=int(mn(bedSides-1,fl(b)));const float f=a-r,g=b-i;
 const V p=mix(mix(bed[r][i],bed[r][i+1],g),mix(bed[r+1][i],bed[r+1][i+1],g),f),c=mix(core[r],core[r+1],f);
 out=norm(p-c);along=norm(core[r+1]-core[r]);
 return p;
}
// Horns, plates, spikes, fins, feelers, arms and tufts are one thing: a tapered
// shape that stands on the skin, alone, in a row, or on both sides.
ONE_COPY void grow(const Recipe &q,const Beast &b,int where){
 if(bedRows<2)return;
 const float ahead=where==Rear?-1.f:1.f;
 for(int e=0;e<int(q.growths);e++){
  const Growth &g=q.grow[e];
  if(int(g.on)!=where)continue;
  const int n=int(g.count);
  for(int i=0;i<n;i++)for(int j=0;j<(g.mirror>0?2:1);j++){
   const float v=n>1?float(i)/(n-1):0,size=n>1?mix(1,sin1(PI*(.12f+.76f*v)),g.arch):1;
   V out,along;const V p=on(mix(g.u0,g.u1,v),j?.5f-g.turn:g.turn,out,along);
   const V rear=norm(along-out*dot(along,out))*-ahead;
   const float len=g.len*size*b.k,wide=g.wide*size;
   const bool fine=len>.25f;
   const int steps=b.close?fine?5:3:b.near?3:2,sides=b.close&&fine?6:5;
   const float wave=g.sway*sin1(T*1.9f+TAU*b.idle.seed+i*.7f+j*1.3f)+.5f*g.sway*b.move.wave(1,.13f*i);
   V c[7];float r[7];c[0]=p-out*(.35f*mn(wide*b.k,len));
   for(int s=0;s<=steps;s++){
    const float w=float(s)/steps,a=g.lean+(g.curl+wave)*w;
    if(s)c[s]=c[s-1]+(out*cos1(a)+rear*sin1(a))*(len/steps);
    // A horn tapers, a plate is a leaf, a rod keeps its width, a club swells.
    r[s]=wide*(g.shape==1?mx(.05f,(.55f+1.5f*w)*(1-w*w)*1.05f):g.shape==2?1-.25f*w*w:g.shape==3?.45f+.75f*w*w:g.shape==4?root(mx(.02f,1-sq(sq(w))))*(.62f+.38f*sin1(PI*mn(1,.8f*w))):1-.96f*w);
   }
   const V low=rgb(U(g.color)),high=rgb(U(g.tip));
   // Far off a rod with three sides says the same.
   if(b.far){rod(c[0],c[steps],b.k*mx(r[0],r[1])*.8f,b.k*r[steps],mix(low,high,.5f),3);continue;}
   const V d=norm(c[1]-c[0]),broad=rear*cos1(TAU*g.twist)+cross(d,rear)*sin1(TAU*g.twist);
   hose(c,r,steps+1,[&](const Spot &s){return mix(low,high,sm(.25f,.95f,s.u));},sides,g.deep,cross(d,broad)*b.k);
  }
 }
}

ONE_COPY void draw(const Call &a){
 const Recipe &q=recipes[a.t-first];
 if(q.live<1)return;
 const int way=int(q.way),pairs=int(q.legs);
 Plan plan={q.body,int(q.torso),int(q.stations),q.hind,q.fore,Way(way),q.flex,q.headDown,q.headLength,q.grazeHead,q.flat,q.wriggle};
 plan.only=pairs==1?-1:0;
 Beast b=begin(a.t,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 // Two legs step in turn at every speed. They never gallop.
 if(pairs==1){b.move.trot=mx(b.move.trot,b.move.gallop);b.move.gallop=0;}
 auto coat=[&](const Spot &s){return paint(q,s,Trunk);};
 hide(b,a.x,a.y,a.heading,a.id,coat);
 // hide() leaves the whole trunk behind, neck included.
 keep();grow(q,b,Trunk);
 if(pairs){
  // The stripes of a thigh are those of the flank beside it.
  legs(b,coat,[&](const Spot &s,int,int){return paint(q,s,Limb);},[&](int i,int,const Leg &l){
   const float *o=q.boot[i>0];const V c=rgb(U(o[3])),fur=paint(q,{1,l.x,l.y,0,0,0},Limb);
   if(o[0]==0)hoof(b,l,false,c,fur,o[1]);
   else if(o[0]==1)hoof(b,l,true,c,fur,o[1]);
   else paw(b,l,fur,c,o[1],o[2]);
  });
 }
 if(q.tail.len>0){
  beasts::tail(b,q.tail,[&](const Spot &s){return paint(q,s,Rear);});
  keep();grow(q,b,Rear);
 }
 if(q.heads<2)return;
 Head head(b);
 shell(b,q.head,int(q.heads),[&](const Spot &s){return paint(q,s,Skull);},14,12);
 keep();grow(q,b,Skull);
 for(const auto &e:q.eyes)if(e[0]>0){
  if(e[9]>0)almond(b,{e[1],e[2],e[3]},e[4],rgb(U(e[5])),rgb(U(e[6])),e[8],e[7]);
  else beasts::eye(b,e[1],e[2],e[3],e[4],rgb(U(e[5])),rgb(U(e[6])),e[7],e[8]);
 }
 const float *w=q.ears;
 if(w[0]>0)ear(b,{w[1],w[2],w[3]},{w[4],w[5],w[6]},w[7],rgb(U(w[10])),rgb(U(w[11])),w[8],w[9]);
 const float *o=q.nose;
 if(o[0]>0)nose(b,o[1],o[2],o[3],o[4],rgb(U(o[5])));
}
// As zoo::show and beast() do for the animals that are built in.
void show(int t,float x,float y,float a,float phase,float k){
 if(!has(t)||recipes[t-first].live<1)return;
 LocalRig tile;
 const float d=root(sq(x-X)+sq(y-Y)),z=bonds::ground(x,y);
 if(d>wildlifeView::rigRange(bonds::wide()?155:88)*mx(1,k/3.6f)||k<.01f)return;
 if(!visible({x,y,z+k*.6f},k*mx(3.2f,reach(t))))return;
 space({x,y,z},a,k,d);
 sexes::Traits self;self.sex=sexes::Both;self.full=k;
 draw({t,x,y,z,a,k,phase,d,0,self});
}
}
