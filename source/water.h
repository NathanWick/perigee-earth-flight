// A world-anchored, streaming patch for nearby water. Keep the distant
// land pass intact. Cache the static shoreline, never cache wave phase.
namespace tide {
constexpr int D=100;
struct Node{int i,j; U stamp;float edge,z,bed,warp;bool wide;};
Node cache[D][D];
struct Point{V p; U color;bool water;};
Point strip[2][D];
int total;
API(waveVertices) int waveVertices(){return total;}
float crest(float x,float y,float edge,float t,float warp){
 // Short waves refract into the beach. Long swells cross in deep water.
 float p=.60f*edge-2.34f*t+.68f*sin1(.22f*x+.092f*y-.5f*t);
 float a=sin1(p),b=.68f*sin1(.174f*x-.35f*y-1.95f*t+warp)
                    +.39f*sin1(.319f*x+.122f*y-1.77f*t-.68f*warp);
 return mix(b,a,sm(-31,-7,edge))+.22f*sin1(.93f*y+.34f*x-3.1f*t)+.18f*sin1(.68f*x-.56f*y-2.97f*t);
}
// Shallow rock outcrops and bent ribbons of eelgrass, attached to
// world positions on the same bathymetric field as the diver.
void garden(){
 LocalRig rig;
 int x0=fl(X/2),y0=fl(Y/2);
 for(int v=y0-10;v<=y0+10;v++)for(int u=x0-10;u<=x0+10;u++){
  U id=seed(u,v);
  if((id&7)>4)continue;
  float x=(u+rand1(id+2))*2,y=(v+rand1(id+3))*2;
  float d=root(sq(x-X)+sq(y-Y));
  if(d>19||count>CAP-55000)continue;
  float depth=waterDepth(x,y);
  if(depth<1.4f)continue;
  V base={x,y,terrainZ(x,y)-depth-.17f};
  if(!visible(base,2.4f))continue;
  float k=sm(19,12,d)*(.55f+.73f*rand1(id+5));
  space(base,rand1(id+6)*TAU,k,d);
  if((id&7)==0){
   oval(origin,{.85f,.64f,.59f},rgb(0x736f63),5);
   if(d<12)oval(pos(.38f,.55f,.1f),{.46f,.48f,.39f},rgb(0x887666),5);
  }else{
   V shade=mix(rgb(0x11624e),rgb(0x78b752),rand1(id+8));
   for(int l=0;l<7;l++){
    float angle=2.4f*l,w=.59f+.66f*rand1(id+10+l);
    V root=pos(.28f*cos1(angle),.28f*sin1(angle),0);
    V sway=axisY*(.15f*sin1(T*.95f+u+v)) + axisX*(.28f*cos1(angle)+.12f);
    V mid=root+axisZ*(w*.54f)+sway*.29f,tip=root+axisZ*w+sway;
    V e=(axisX*sin1(angle)-axisY*cos1(angle))*.057f;
    surface(root-e,root+e,mid+e,shade);surface(root-e,mid+e,mid-e,shade);
    surface(mid-e,mid+e,tip,shade*1.38f);
   }
  }
 }
}
void draw(){
 total=0;
 if(h>=145||count>CAP-75000||(land(X,Y)>.105f&&shoreDistance(X,Y)>150))return;
 if(h<18)garden();
 int start=count;
 float t=params[127]?params[127]:T;
 float step=2.f;
 int ii=fl(X/step)-D/2,jj=fl(Y/step)-D/2;
 float fade=sm(145,16,h);
 // Below one step of packed opacity a patch has no visible contribution.
 if(fade<.025f)return;
 float reach=96;
 while(reach>30&&fade*sm(96,26,reach-4)<.025f)reach-=2;
 float clip=(reach+4)*(reach+4);
 for(int j=0;j<D;j++)for(int i=0;i<D;i++){
  int u=i+ii,v=j+jj;
  float x=u*step,y=v*step,d2=sq(x-X)+sq(y-Y);
  auto &p=strip[j&1][i];
  if(d2>clip){p.water=false;p.p.z=-1e6f;continue;}
  auto &a=cache[U(u+33554432)%D][U(v+33554432)%D];
  if(a.stamp!=revision||a.i!=u||a.j!=v){
   float soil=land(x,y),edge=bankMeter(x,y,soil);
   bool wide=soil<.12f||habitat(x,y).kind==9;
   a={u,v,revision,edge,edge<4?terrainZ(x,y):0,basinDepth(x,y,edge,soil<.12f),4.4f*(noise(.025f*x,.025f*y)-.5f),wide};
   if(modified(fl(x),fl(y)))a.edge=100;
  }
  p.water=a.edge<0&&d2<96*96;
  if(a.edge<4&&d2<101*101&&visible({x,y,a.z},step*3)){
   float f=fade*sm(96,26,root(d2)),edge=a.edge;
   float wave=crest(x,y,edge,t,a.warp);
   float amp=(a.wide?.34f:.088f)*f*(1+.41f*wet);
   float strength=sm(.02f,1.48f,a.bed);
   float z=a.z+f*.034f+amp*strength*(wave+.18f*wave*wave);
   if(edge>0)z-=edge*.17f;
   p.p=toCam({x,y,z-d2/12742000});
   float breaker=sm(-18,-4,edge)*sm(.56f,1.12f,wave);
   float spray=sat(breaker*.92f+sm(-2.1f,0,edge+.61f*wave)*.87f);
   float foam=spray*sm(.06f,.7f,noise(.84f*x-.54f*t,.78f*y+.35f*t));
   float glancing=1-sat(ab(Z-z)/root(.01f+d2+sq(Z-z)));
   float reflect=sq(glancing)*(.67f+.13f*wave);
   // Fade opacity as well as displacement. The old +1-f forced
   // outlying triangles completely opaque at the boundary.
   float alpha=f*sat(.33f+sm(0,11,a.bed)*.44f+reflect+foam);
   V tint=mix(rgb(0x26c1b7),rgb(0x05517d),sm(.4f,11,a.bed))*(1+.104f*wave);
   tint=mix(tint,Z>=z?mix(rgb(0x91c7df),haze,wet):rgb(0x7cd6dc),reflect);
   tint=mix(tint,rgb(0xf2fffb),foam);
   p.color=(pack(tint)&0xffffff)|(U(10+40*alpha)<<24);
  }else p.p.z=-1e6f;
  if(!i||!j)continue;
  Point &b=strip[(j-1)&1][i-1],&c=strip[(j-1)&1][i],&e=strip[j&1][i-1];
  if(!(b.water||c.water||e.water||p.water)||mn(mn(p.p.z,b.p.z),mn(c.p.z,e.p.z))< -99999)continue;
  tri(b.p,c.p,p.p,b.color,c.color,p.color);tri(b.p,p.p,e.p,b.color,p.color,e.color);
 }
 total=count-start;
}
}
