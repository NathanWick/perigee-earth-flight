// Bodies that are worked out once and kept: every point carried by up to three
// bones, in one list for people and hands. The graphics card has a copy, so a
// kept body costs its bones and nothing else (body-chip.h).
namespace kept {
// Lengths are metres. Colours are finished apart from the light. spare is how
// far a fold keeps the light out, 0 to 255.
struct Point {V at,n,slide;V col;unsigned char bone[3],weight[3],slider,spare;};
static_assert(sizeof(Point)==56);  // public/body-chip.js reads these.
// middle and reach are a ball around the model at rest.
struct Model {unsigned long long key;int first,points,face,faces;V middle;float reach;};
constexpr int Points=240000,Faces=420000,Models=512,Most=12000;
Point points[Points];unsigned short faces[Faces][3];Model models[Models];
int pointsUsed,facesUsed,modelsUsed;
int made[Models][4];               // what the card needs of each model, in the order they were made
int sent;                          // how many of them it has
int worn;                          // models the card draws in this frame
int age;                           // frames since the lists were last emptied
bool full;
// The end of the lists is for a body that found no room. It lasts until the
// next one, and only the processor draws it.
constexpr int LoosePoint=Points-Most,LooseFace=Faces-2*Most;
Model loose;int heldPoints,heldFaces;
void forget(){for(auto &m:models)m.key=0;pointsUsed=facesUsed=modelsUsed=sent=age=0;full=false;}
API(bodyChipPoints) Point* chipPoints(){return points;}
API(bodyChipFaces) unsigned short* chipFaces(){return faces[0];}
API(bodyChipModels) int* chipModels(){return made[0];}
API(bodyChipModelCount) int chipModelCount(){return modelsUsed;}
API(bodyChipModelsSent) int chipModelsSent(int now){const int was=sent;if(now>=0)sent=now;return was;}
// Work the bodies out again from the next frame on, because many were only
// tried on in a menu.
API(forgetBodies) void tidy(){full=true;age=301;}
// A crowd too large for the lists must not have them worked out again each frame.
void begin(){worn=0;age++;if(full&&age>300)forget();}
// Where a model is, or belongs. When there is no room left it is the loose one,
// or null for those who can do without.
Model *find(unsigned long long key,bool must){
 int i=int(key%Models);while(models[i].key&&models[i].key!=key)i=(i+1)%Models;
 if(models[i].key)return models+i;
 if(pointsUsed+Most<=LoosePoint&&facesUsed+2*Most<=LooseFace&&modelsUsed<Models*3/4)return models+i;
 full=true;if(!must)return nullptr;
 heldPoints=pointsUsed;heldFaces=facesUsed;pointsUsed=LoosePoint;facesUsed=LooseFace;
 loose.key=0;return &loose;
}
// Give the room of the loose one back.
void drop(){if(pointsUsed==LoosePoint){pointsUsed=heldPoints;facesUsed=heldFaces;}}
// The next np points and nf faces are a model.
void keep(Model &m,unsigned long long key,int np,int nf){
 V lo=points[pointsUsed].at,hi=lo;
 for(int i=0;i<np;i++){const V p=points[pointsUsed+i].at;lo={mn(lo.x,p.x),mn(lo.y,p.y),mn(lo.z,p.z)};hi={mx(hi.x,p.x),mx(hi.y,p.y),mx(hi.z,p.z)};}
 const V d=hi-lo;m={key,pointsUsed,np,facesUsed,nf,(lo+hi)*.5f,.5f*root(dot(d,d))};
 if(&m==&loose){m.key=0;drop();return;}
 int *q=made[modelsUsed++];q[0]=m.first;q[1]=np;q[2]=m.face;q[3]=nf;
 pointsUsed+=np;facesUsed+=nf;
}
}
