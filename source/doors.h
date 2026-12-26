// Every door that opens, wherever it hangs: Pinecrest's houses (fittings.h)
// and any building the grounds put up (commons.h). A door is one or two
// leaves that are ordinary members of their building, so they stop walkers,
// rounds and beasts and go when the building goes. Here is what turns them.
//
// A number means the same door on every machine and in every build: the
// village has the first ones, the grounds count on from there.
namespace framewood::doors {
constexpr int village=24,limit=village+232;
struct Door {
 Timber *leaf[2];   // the contact, none where there is no such door
 V at,along;        // middle of the threshold, and level along it
 float half,tall;
 U paint;
 int leaves,hand;   // a single leaf hangs on this end, -1 or 1
 bool slides;       // along the wall, in front of it
 int state;         // contact: 0 shut, 1 or -1 open to that side of `along`
 float swing;       // picture: the same, with every step between
 const Assembly &home()const{return lots[leaf[0]->lot];}
 bool there()const{return leaf[0]&&(home().moved?!leaf[0]->removed&&!leaf[0]->away&&!lots[leaf[0]->lot].fallen():!leaf[0]->lost());}
 // Everything above is where it was built. A building that was moved took its doors along.
 V shift()const{return home().moved?home().shift:V{};}
 V across()const{return {-along.y,along.x,0};}
 float width()const{return leaves>1?half:2*half;}
 // Two leaves overlap by a hair, so nobody finds the crack between them.
 float contact()const{return width()+(leaves>1?.01f:0);}
 int side(int k)const{return leaves>1?k?1:-1:hand;}
};
Door list[limit];
int grounds;
Door *find(int i){return U(i)<U(limit)&&list[i].leaf[0]?list+i:nullptr;}
// Where a leaf is with the door this far open: its fixed end and its run.
void place(const Door &d,int k,float turn,V &from,V &run){
 const float s=float(d.side(k)),a=turn*TAU*.25f;
 from=d.at+d.along*(s*d.half);run=d.along*-s;
 if(d.slides){from=from+d.along*(s*ab(turn)*.94f*d.width())-d.across()*.09f;return;}
 run=run*cos1(a)+d.across()*sin1(a);
}
// The contact follows at once, the picture takes its time.
void pose(Door &d,int state){
 d.state=state;
 for(int k=0;k<d.leaves;k++){
  auto &q=*d.leaf[k];V from,run;
  place(d,k,float(state),from,run);
  if(state&&!d.slides)run=norm(d.across()*float(state)); // exactly square
  from.z+=d.tall*.5f+.01f;
  q.a=from;q.b=from+run*d.contact();q.axis=run;q.side={0,0,1};q.normal=cross(run,q.side);
  q.center=(q.a+q.b)*.5f;
 }
}
float sheet[12];
API(doorLimit) int doorLimit(){return limit;}
// Threshold, half width, height, state, swing, standing, along, leaves,
// and the end a single leaf hangs on, plus 4 for one that slides.
API(doorAt) float *doorAt(int i){
 auto *d=find(i);if(!d)return nullptr;
 const V at=d->at+d->shift();
 const float row[]={at.x,at.y,at.z,d->half,d->tall,float(d->state),d->swing,float(d->there()),d->along.x,d->along.y,float(d->leaves),float(d->hand+(d->slides?4:0))};
 for(int k=0;k<12;k++)sheet[k]=row[k];
 return sheet;
}
int close[33];
// Doors whose middle is within r, count first.
API(doorsNear) int *doorsNear(float x,float y,float r){
 close[0]=0;
 for(int i=0;i<village+grounds&&close[0]<32;i++){
  auto &d=list[i];
  if(!d.leaf[0])continue;
  const V at=d.at+d.shift();
  if(ab(at.x-x)<=r&&ab(at.y-y)<=r&&d.there())close[++close[0]]=i;
 }
 return close;
}
API(turnDoor) void turnDoor(int i,int state){if(auto *d=find(i))pose(*d,state);}
}
