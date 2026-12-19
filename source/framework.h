// Pinecrest structures use the same finite round and rectangular sections
// as field timber. A two-metre spatial index selects candidates only. Its
// cell boundaries never participate in drawing, aiming or player contact.
namespace framewood {
constexpr int base=65536,capacity=32768,stride=224,rows=112,links=245760;
struct Timber {
 V a,b,axis,side,normal,center;
 float length,w,t;
 U bark,tint;
 int style; // 0 shaft, 1 post, 2 board, 3 roof, 4 spindle, 5 detail
 bool removed;
 float extent(V n)const{
  float v=dot(n,side),u=dot(n,normal);
  return ab(dot(axis,n))*.5f*length+(t?w*ab(v)+t*ab(u):w*root(v*v+u*u));
 }
 // Intersect a vertical line against the member, in its own frame.
 bool interval(float x,float y,float &lo,float &hi)const{
  if(removed)return false;
  V p={x-center.x,y-center.y,0};
  lo=-32;hi=32;
  auto slab=[&](V u,float size){
   float k=dot(p,u);
   if(ab(u.z)<.00001f)return ab(k)<=size+.0001f;
   float a=(-size-k)/u.z,b=(size-k)/u.z;
   lo=mx(lo,mn(a,b));hi=mn(hi,mx(a,b));return lo<=hi;
  };
  if(!slab(axis,length*.5f))return false;
  if(t){
   if(!slab(side,w)||!slab(normal,t))return false;
  }else{
   float a=dot(p,side),b=dot(p,normal);
   float A=sq(side.z)+sq(normal.z),B=a*side.z+b*normal.z,C=a*a+b*b-w*w;
   if(A<.000001f){if(C>0)return false;}
   else{
    float d=B*B-A*C;if(d<0)return false;
    lo=mx(lo,(-B-root(d))/A);hi=mn(hi,(-B+root(d))/A);
    if(lo>hi)return false;
   }
  }
  lo+=center.z;hi+=center.z;return true;
 }
};
Timber parts[capacity];
int total,townEnd,entries,head[stride*rows],next[links],member[links];
bool complete;
// Local preview only. The actual part stays in the world until Place.
int held=-1;
API(previewStock) void previewStock(int id){held=id>=base&&id<base+total?id-base:-1;}
void reset(){held=-1;complete=false;total=townEnd=entries=0;memset(head,0,sizeof head);}
int slot(int x,int y){return U(x)<stride&&U(y)<rows?x+y*stride:-1;}
int nearby(float x,float y){
 int k=slot(fl(x*.5f)+32,fl(y*.5f)+56);
 return k<0?0:head[k];
}
int add(V a,V b,float w,float t,V side,U bark,U tint,int style){
 V f=b-a;float len=root(dot(f,f));
 if(total>=capacity||len<.005f)return -1;
 f=f*(1/len);
 if(!t)side=ab(f.z)>.9999f?V{1,0,0}:norm(cross({0,0,1},f));
 V n=norm(cross(f,side)),c=(a+b)*.5f;
 auto &q=parts[total];
 q={a,b,f,cross(n,f),n,c,len,w,t,bark,tint,style,false};
 float dx=q.extent({1,0,0})+.002f,dy=q.extent({0,1,0})+.002f;
 for(int i=fl((c.x-dx)/2);i<=fl((c.x+dx)/2);i++)
  for(int j=fl((c.y-dy)/2);j<=fl((c.y+dy)/2);j++){
   int k=slot(i+32,j+56);
   if(k<0||entries+1>=links)continue;
   next[++entries]=head[k];member[entries]=total;head[k]=entries;
  }
 return total++;
}
float floor(float x,float y,float below,float ground){
 for(int i=nearby(x,y);i;i=next[i]){
  float a,b;
  if(parts[member[i]].interval(x,y,a,b)&&b<=below+.0001f)ground=mx(ground,b);
 }
 return ground;
}
float ceiling(float x,float y,float feet,float sky){
 for(int i=nearby(x,y);i;i=next[i]){
  float a,b;
  if(parts[member[i]].interval(x,y,a,b)&&b>feet+.001f)sky=mn(sky,a);
 }
 return sky;
}
int solid(float x,float y,float z,float h=0){
 for(int i=nearby(x,y);i;i=next[i]){
  auto &q=parts[member[i]];float a,b;
  if(q.interval(x,y,a,b)&&a<z+h+.0001f&&b>z+.0001f)return q.style==3?10:3;
 }
 return 0;
}
int impact(V p,float radius){
 int count=0;
 for(int i=0;i<total;i++){
  auto &q=parts[i];if(q.removed)continue;
  V u=p-q.a;
  V d=u-q.axis*mx(0,mn(q.length,dot(u,q.axis)));
  if(dot(d,d)<sq(radius+q.w)){q.removed=true;count++;}
 }
 return count;
}
void draw();
}
