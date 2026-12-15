// Vertex spans refer to the last displayed frame, so a moving animal can
// be selected even if it has since changed direction. No second render pass.
namespace bonds {
constexpr int MAX=36;
float pets[MAX][16],*active;
U eggs[8192];
int nPets,nItems;
struct Item { U id; int type; float x,y,k,a; int start,stop; };
Item items[4096];
API(petBuffer) float* buffer(){return pets[0];}
API(eggBuffer) U* collected(){return eggs;}
API(itemBuffer) Item* targets(){return items;}
API(itemCount) int itemCount(){return nItems;}
U key(U n,int type){return hash(n+0x914ab33u*U(type+1))|1u;}
U identity(float *p){return U(p[0])+(U(p[1])<<16);}
// A companion can walk on an upper floor or under the mansion roof.
float ground(float x,float y){
 if(!active)return elevation(x,y);
 int owner=active[10];
 float floor=params[21];
 if(owner>=0){
  float *q=params+26+owner*6;
  floor=elevation(X+q[0],Y+q[1])+q[2];
 }
 return footing(x,y,floor+1.25f);
}
struct Capture {
 int index=-1;
 bool skip=false;
 Capture(U n,int type,float x,float y,float k,float heading){
  if(active)return;
  U id=key(n,type);
  for(int i=0;i<nPets;i++)if(identity(pets[i])==id){skip=true;return;}
  if(nItems>=4096||sq(X-x)+sq(Y-y)>120*120)return;
  index=nItems++;items[index]={id,type,x,y,k,heading,count,count};
 }
 ~Capture(){if(index>=0)items[index].stop=count;}
};
// Point-in-triangle test in camera space. The software path already has
// a depth image. On GPU, test the selected ray against the scene mesh.
float intersect(int i,float u,float v){
 V a=verts[i].p,b=verts[i+1].p,c=verts[i+2].p;
 float ax=a.x-u*a.z,ay=a.y-v*a.z,bx=b.x-u*b.z,by=b.y-v*b.z,cx=c.x-u*c.z,cy=c.y-v*c.z;
 float wa=bx*cy-by*cx,wb=cx*ay-cy*ax,wc=ax*by-ay*bx;
 if((wa<0||wb<0||wc<0)&&(wa>0||wb>0||wc>0))return 1e9f;
 float sum=wa+wb+wc;
 return ab(sum)<1e-12f?1e9f:(wa*a.z+wb*b.z+wc*c.z)/sum;
}
API(animalAt) int pick(float ax,float ay,float tolerance){
 if(ax<0||ax>1||ay<0||ay>1||!nItems)return -1;
 // Include a little grace around small wings and gaps between legs.
 for(int pass=0;pass<17;pass++){
  float r=pass?pass<=8?tolerance*.45f:tolerance:0;
  float x=W*ax+cos1(PI*.25f*pass)*r*H,y=H*ay+sin1(PI*.25f*pass)*r*H;
  if(x<0||x>=W||y<0||y>=H)continue;
  float u=(x-W*.5f)/fov,v=(H*.5f-y)/fov,dist=121;
  int found=-1;
  for(int j=0;j<nItems;j++){
   Item &p=items[j];
   for(int i=p.start;i<p.stop;i+=3){
    float hit=intersect(i,u,v);
    if(hit<dist){dist=hit;found=j;}
   }
  }
  if(found<0)continue;
  bool blocked=false;
  if(gpu){
   for(int i=0;i<count;i+=3){
    if(i>=items[found].start&&i<items[found].stop)continue;
    if(intersect(i,u,v)<dist-.08f){blocked=true;break;}
   }
  }else{
   float inv=depth[int(y)*W+int(x)];
   blocked=inv>0&&1/inv<dist-.12f;
  }
  if(!blocked)return found;
 }
 return -1;
}
void band(V start,V end,float radius,float k,float fraction){
 if(!active)return;
 V center=mix(start,end,fraction),dir=norm(end-start);
 V side=norm(cross(dir,ab(dir.z)>.9f?V{1,0,0}:V{0,0,1}));
 V down=cross(dir,side);if(down.z>0)down=down*(-1);
 float half=mn(.12f,mx(.016f,k*.057f));
 V color=rgb(U(active[9]));
 V u=center-dir*half,v=center+dir*half;
 rod(u,v,radius,radius,color*1.34f,12);
 rod(v,v+dir*(half*.18f),radius*1.015f,radius*1.015f,rgb(0xffdd86),12);
 V buckle=center+down*radius;
 active[11]=buckle.x;active[12]=buckle.y;active[13]=buckle.z;
 active[14]=mx(start.z,end.z)+.45f*k;
 active[15]=1;
 oval(buckle,{.066f,.066f,.066f},rgb(0xffcc45),6);
}
void rope(float *p){
 if(!p[15])return;
 V a=eye+front*.53f+right*.31f-up*.41f;
 int owner=p[10];
 if(owner>=0){
  float *q=params+26+owner*6;
  a={X+q[0]+.3f,Y+q[1],elevation(X+q[0],Y+q[1])+q[2]+1};
 }
 V b={p[11],p[12],p[13]},prev=a;
 float d=root(dot(b-a,b-a));
 if(d>32)return;
 V col=rgb(U(p[9]));
 for(int j=1;j<=18;j++){
  float t=j/18.f;
  V next=mix(a,b,t);
  next.z-=4*t*(1-t)*(.071f+sm(8,1,d)*.36f);
  float r=owner<0?mix(.003f,.014f,t):.013f;
  rod(prev,next,r,r,col*1.4f,5);
  prev=next;
 }
}
}
