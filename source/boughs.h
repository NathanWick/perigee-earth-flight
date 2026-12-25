// Cut wood that lies about, is carried or stands in a heap: branches, poles and
// short logs, each with its own size, bend and side twigs. Whoever owns them
// (public/scenes.js) keeps one row for each, so a branch is the same branch on
// the tree, in somebody's teeth and in a dam. Included by camp.h.
namespace boughs {
constexpr int most=900;
// Row: its number, both ends (x, y, z), radius at the thick and the thin end,
// colour of the bark, how far it is peeled, how leafy, how many twigs, how both
// ends were cut (0 broken, 1 gnawed), how weathered, how wet, spare.
float rows[1+most*16];
API(boughRows) float* boughRows(){return rows;}
API(boughLimit) int limit(){return most;}
// A tree that somebody other than the player brings down: x, y, height, two
// halves of its id, the way it falls and the seconds since it let go.
constexpr int treesMost=16;
float trees[1+treesMost*8];
API(fellingRows) float* fellingRows(){return trees;}

void one(const float *q,float d){
 const U id=U(q[0]);
 const float r0=q[7],r1=q[8],peel=q[10],leaf=q[11],worn=q[14],wet=q[15];
 V a={q[1],q[2],q[3]},b={q[4],q[5],q[6]};
 LocalRig tile;space(a,0,1,d);
 a=a-modelTile;b=b-modelTile;
 const V way=b-a;const float len=root(dot(way,way));
 if(len<.02f)return;
 const V f=way*(1/len),l=norm(cross(f,ab(f.z)>.92f?V{0,1,0}:V{0,0,1})),t=cross(f,l);
 const float turn=TAU*rand1(id+3),bow=mn(len,2.4f)*(.02f+.05f*rand1(id+5))*(r0>.07f?.4f:1);
 const V side=l*cos1(turn)+t*sin1(turn);
 const U ink=U(q[9]);
 // Bark goes grey with the months and dark in the water. Peeled wood is pale.
 V bark=mix(mix(rgb(ink),rgb(0xd9bd88),peel),mix(rgb(0x8f877a),rgb(0xb3a78f),peel),worn)*(1-.38f*wet)*(.9f+.2f*rand1(id+9));
 V wood=mix(rgb(0xf0c988),rgb(0xa89a80),worn)*(1-.30f*wet);
 const float lod=d/detailScale;
 // As many corners as its thickness on the screen shows, for a dam has hundreds.
 const float seen=r0/mx(lod,1);
 const int pieces=lod<6?4:lod<16?2:1,sides=seen>.012f?9:seen>.006f?6:seen>.0022f?4:3;
 auto at=[&](float u){return a+way*u+side*(bow*sin1(PI*u));};
 const bool cut=q[13]>0&&lod<60;
 // Teeth leave a blunt point: a pale cone with a few broad facets.
 const float point=cut?mn(.22f,1.7f*r0/len):0,tip=cut?mn(.22f,1.7f*r1/len):0;
 V from=at(point);float rf=mix(r0,r1,point);
 for(int i=1;i<=pieces;i++){
  const float u=mix(point,1-tip,float(i)/pieces),r=mix(r0,r1,u);const V to=at(u);
  const int start=count;
  rod(from,to,rf,r,bark,sides);
  if(peel<.35f&&lod<34)stand::grain(start,ink==0xcac6aa?2:ink==0x693c25?1:0);
  from=to;rf=r;
 }
 if(cut){
  const V p=at(point),e=at(0),g=at(1-tip),h=at(1);
  const int n=seen>.012f?7:seen>.004f?5:3;
  const V skew=l*(.35f*r0*(rand1(id+21)-.5f)),lean=l*(.35f*r1*(rand1(id+22)-.5f));
  if(seen>.004f){
   rod(p,mix(p,e,.5f)+skew,r0,r0*.72f,wood*.93f,n);rod(mix(p,e,.5f)+skew,e+skew,r0*.72f,r0*.16f,wood,n);
   rod(g,mix(g,h,.55f)+lean,r1,r1*.62f,wood*.95f,n);rod(mix(g,h,.55f)+lean,h+lean,r1*.62f,r1*.14f,wood,n);
  }else{rod(p,e+skew,r0,r0*.2f,wood*.96f,n);rod(g,h+lean,r1,r1*.2f,wood,n);}
 }
 // Side twigs, bitten short, and leaves while it is fresh.
 const int twigs=lod<12||leaf>.05f&&lod<40?int(q[12]):0;
 for(int i=0;i<twigs;i++){
  const U k=id*31+i*7;
  const float u=.22f+.70f*(i+rand1(k))/twigs,s=TAU*rand1(k+1),long_=len*(.07f+.13f*rand1(k+2))*(1+.8f*leaf);
  const V p=at(u),out=norm(f*(.75f+.4f*rand1(k+3))+l*cos1(s)+t*sin1(s)),e=p+out*long_;
  const float r=mix(r0,r1,u)*.42f;
  rod(p,e,r,r*.55f,bark*.94f,lod<5?5:3);
  if(lod<5&&leaf<.3f)rod(e,e+out*(1.6f*r),r*.55f,.1f*r,wood,4);
  if(leaf>.05f&&lod<30){
   const V green=mix(rgb(0x6d8f3a),rgb(0x8f7a3f),1-leaf);
   for(int j=0;j<(lod<9?5:2);j++){
    const float v=.35f+.65f*(j+rand1(k+10+j))/5,z=TAU*rand1(k+20+j),size=(.05f+.05f*rand1(k+30+j))*(.4f+.6f*leaf);
    const V o=mix(p,e,v),x=norm(out+l*(1.6f*cos1(z))+t*(1.6f*sin1(z))),w=norm(cross(x,V{.2f,.1f,1}));
    const V c=o+x*(2.6f*size),m=o+x*(1.3f*size);
    surface(o,m+w*(.6f*size),c,green);surface(o,c,m-w*(.6f*size),green*.9f);
    surface(o,c,m+w*(.6f*size),green*.8f);surface(o,m-w*(.6f*size),c,green*.75f);
   }
  }
 }
}
void draw(){
 if(h>160||shadowPass)return;
 for(int i=0;i<int(rows[0])&&i<most;i++){
  const float *q=rows+1+16*i;
  const V mid={(q[1]+q[4])*.5f,(q[2]+q[5])*.5f,(q[3]+q[6])*.5f};
  const float d=root(sq(mid.x-X)+sq(mid.y-Y)+sq(mid.z-Z));
  if(d>240*detailScale||d>60*detailScale&&q[7]<.028f)continue;
  if(!visible(mid,.6f*root(sq(q[1]-q[4])+sq(q[2]-q[5])+sq(q[3]-q[6]))+.4f))continue;
  if(count>vertexLimit-60000)return;
  one(q,d);
 }
}
// The same fall that the axe gives a tree, and then it lies there with all its
// branches until somebody has cut them off.
void felling(){
 if(!trees[0])return;
 float copy[9];memcpy(copy,params+183,sizeof copy);const float held=params[169];
 for(int i=0;i<int(trees[0])&&i<treesMost;i++){
  const float *q=trees+1+8*i;
  params[183]=q[0];params[184]=q[1];params[185]=q[2];params[186]=q[3];params[169]=q[4];
  params[187]=mn(q[6],fallSeconds(q[2])-.002f);params[188]=2;params[189]=q[5];params[190]=0;params[191]=0;
  if(q[6]>.6f&&params[187]<.6f)params[187]=.6f;
  treeAction();
 }
 memcpy(params+183,copy,sizeof copy);params[169]=held;
}
}
