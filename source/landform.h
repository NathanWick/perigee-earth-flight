// The second recipe for land. A world keeps the recipe it started with, so
// nothing built in an older world loses the ground under it. Mountains come
// out of running water: every slope leads down to a stream, two valleys meet
// at a ridge as high as the space between them allows, and no river runs
// above the land beside it unless a dam puts it there.
namespace landform {
bool on=false;
// Smooth minimum and maximum. The two inputs meet over k metres.
float under(float a,float b,float k){float h=mx(0,k-ab(a-b))/k;return mn(a,b)-h*h*k*.25f;}
float over(float a,float b,float k){return -under(-a,-b,k);}
// Gradient noise about zero, with its slope. Value noise draws its own
// square lattice, which reads as blocks and walls once it is made steep.
struct Wave{float z,x,y;};
Wave wave(float x,float y){
 constexpr float dirs[16][2]={{1,0},{.924f,.383f},{.707f,.707f},{.383f,.924f},{0,1},{-.383f,.924f},{-.707f,.707f},{-.924f,.383f},
  {-1,0},{-.924f,-.383f},{-.707f,-.707f},{-.383f,-.924f},{0,-1},{.383f,-.924f},{.707f,-.707f},{.924f,-.383f}};
 int i=fl(x),j=fl(y);
 float p=x-i,q=y-j;
 float u=p*p*p*(p*(p*6-15)+10),v=q*q*q*(q*(q*6-15)+10);
 float du=30*p*p*(p*(p-2)+1),dv=30*q*q*(q*(q-2)+1);
 const float *a=dirs[seed(i,j)>>28],*b=dirs[seed(i+1,j)>>28],*c=dirs[seed(i,j+1)>>28],*d=dirs[seed(i+1,j+1)>>28];
 float A=a[0]*p+a[1]*q,B=b[0]*(p-1)+b[1]*q,C=c[0]*p+c[1]*(q-1),D=d[0]*(p-1)+d[1]*(q-1);
 float k1=B-A,k2=C-A,k3=A-B-C+D;
 return {1.5f*(A+u*k1+v*k2+u*v*k3),
  1.5f*(mix(mix(a[0],b[0],u),mix(c[0],d[0],u),v)+du*(k1+v*k3)),
  1.5f*(mix(mix(a[1],b[1],u),mix(c[1],d[1],u),v)+dv*(k2+u*k3))};
}
// The same 0 to 1 range as noise(), for swapping one for the other. Two
// turned octaves, or the points of the lattice would show as a weave.
float even(float x,float y){return sat(.5f+.5f*wave(.83f*x-.56f*y,.56f*x+.83f*y).z+.27f*wave(1.13f*x+1.42f*y+5.2f,1.13f*y-1.42f*x+9.7f).z);}
// Weathered relief, 0 to 1. Finer octaves fade where the coarser ones are
// already steep, so summits stay broad and flanks grow spurs and gullies.
float massif(float x,float y,int octaves){
 float sum=0,amp=1,sx=0,sy=0;
 for(int k=0;k<octaves;k++){
  auto n=wave(x,y);
  float z=n.z;
  if(k<2){
   // Join half of the broad waves into ranges with blunt crests.
   float r=root(z*z+.05f);
   n.x*=.5f-z/r;n.y*=.5f-z/r;z=.5f*z+.42f-r;
  }
  sx+=n.x*amp*(k?1.6f:1);sy+=n.y*amp*(k?1.6f:1);
  sum+=amp*z/(1+.55f*(sx*sx+sy*sy));
  float t=1.62f*x-1.21f*y+7.3f;y=1.21f*x+1.62f*y-3.1f;x=t;amp*=.48f;
 }
 return sm(-.75f,1.05f,sum);
}
// Heights of the shared four metre chart, in place of the old crags in
// prepareRows. Broad ranges around the village, broken by valleys. The
// chart repeats, so its border is blended there like before.
float hill(float x,float y,float a,float b,float peak,float width){
 float t=1-root(sq(x-a)+sq(y-b)+sq(.11f*width))/width;
 return t>0?peak*1.12f*t*mn(1,.55f+t):0;
}
float ranges(float x,float y){
 float d=root(x*x+y*y);
 // Bend the coordinates so that ridges wander.
 auto w=wave(x*.00071f+3.7f,y*.00071f-8.1f),v=wave(x*.00083f-5.3f,y*.00083f+2.9f);
 float u=x+230*w.z,t=y+230*v.z;
 float mass=hill(u,t,0,1550,740,1270);
 constexpr float peaks[][4]={{610,1760,645,1040},{-1180,1690,720,1480},{1520,1100,590,1130},{-840,2410,920,1680},{1160,-1570,510,1540},{-1350,-1050,650,1490}};
 for(auto &p:peaks)mass=over(mass,hill(u,t,p[0],p[1],p[2],p[3]),140);
 float rock=massif(u*.00125f+23.4f,t*.00125f+82.7f,6);
 float rolling=sm(150,1500,d)*(20+345*rock);
 float height=over(rolling*sm(190,1740,d),mass*(.62f+.80f*rock),90);
 height=height*(sm(260,1570,d)*.76f+.11f)+sm(230,1000,d)*.11f*mass;
 return height+sm(32,280,d)*(7*even(x*.009f+7,y*.009f)+3*even(x*.021f,y*.021f))+sm(300,1300,d)*2.4f*wave(x*.036f,y*.036f).z;
}
// How high land may stand at a distance from the water that drains it, and
// how far it may drop below. Real banks climb at about the slope loose rock
// holds, and a river on a plain has only a faint levee.
float valley(float z,float level,float d,float slope){
 float roof=level+1.6f*sm(0,14,d)+slope*mx(0,d-3)*sm(0,60,d)+110*sq(d/300);
 float floor=level+1.6f*sm(0,14,d)-.03f*mx(0,d-16);
 return over(under(z,roof,.01f+mn(26,.5f*d)),floor,.01f+mn(6,.2f*d));
}
}
