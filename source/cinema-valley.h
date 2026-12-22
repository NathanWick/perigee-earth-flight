// The river is a single game Course. Its metre stations drive both the
// flight path and the banks. Cache the mesh once per theatre instance.
namespace cinevalley {
constexpr int start=-2100,step=12,rows=321;
constexpr float edge[]={0,6,11,14,16,19,22,26,32,40,51,65,82,103,129,161,200,250,315,397,500,633,800,995,1260,1570,2000,2800,4500};
constexpr int side=sizeof(edge)/sizeof(edge[0])-1;
constexpr int bands=2*side;
struct Site { V p,color; };
Site grid[rows][bands+1];
struct Pine { V p,ink;float h;V normal; };
Pine forest[18000];
int trees;
bool ready;
float axis(float y){
 return -85+sm(-50,-260,y)*(63*sin1(.0074f*y)+18*sin1(.015f*y+.7f))+29*sm(60,340,y)*sin1(.016f*y);
}
float station(float y){return (y-start)/step;}
float centre(float y){
 int i=int(fl(station(y)));
 return mix(axis(start+i*step),axis(start+(i+1)*step),station(y)-i);
}
float water(float y){return -2.1f-.001f*y;}
float mountain(float x,float y,float d){
 float g=noise(.0053f*x,.0063f*y),a=noise(.013f*x,.014f*y);
 float ridge=1-ab(2*noise(.00284f*x,.00285f*y)-1);
 float rise=sm(56,515,d)*(.24f+.76f*ridge);
 float far=sm(450,1500,d)+.83f*sm(180,1250,y);
 float z=(.35f+.65f*g)*(rise*392+far*(360+570*ridge))+a*14*sm(35,135,d);
 return mix(water(y)+2.f,z+5*noise(x*.019f,y*.012f),sm(0,48,d)) *
     sm(51,130,mx(ab(x),ab(y)))-.034f;
}
void prepare(){
 if(ready)return;
 ready=true;
 drawn::Course &course=drawn::rivers[0];
 course={0,rows-1,-270,start-46,90,start+step*(rows-1)+46,0,14,24,water(start),water(start+step*(rows-1))};
 for(int i=0;i<rows-1;i++){
  float y=start+i*step,x=axis(y),dx=axis(y+step)-x,L=root(sq(dx)+sq(step));
  drawn::line[i]={x,y,dx/L,step/L,course.length,L};
  course.length+=L;
 }
 drawn::used=rows-1;drawn::count=1;drawn::epoch++;
 for(int i=0;i<rows;i++){
  float y=start+i*step,x=axis(y);
  float slope=(axis(y+step)-axis(y-step))/(step*2);
  float width=root(1+sq(slope));
  for(int k=-side;k<=side;k++){
   U id=seed(k,i);
   int j=k<0?-k:k;
   float d=edge[j],s=k<0?-1:1;
   // Give the shallow margin a little width variation along each bend.
   float u=x+s*d*mix(width,1,sm(14,100,d))*(1+.09f*sin1(.073f*y+s)*sm(5,13,d)*sm(25,16,d));
   float v=y;
   if(d>25){
    u+=s*(edge[j]-edge[j-1])*(rand1(id)-.5f)*.64f;
    v+=step*(rand1(id+96)-.5f)*.57f;
   }
   // Stitch the ruined plaza to the river terrace at the same 72 m
   // boundary as the close mesh. Its interior belongs to the impact.
   if(ab(y)<=36&&k>=9){
    v=y;
    if(k==9)u=-45;
    if(k>=10&&k<=14)u=-36+(k-10)*18;
   }
   bool river=j<=3;
   float z=drawn::shape(u,v,mountain(u,v,d));
   if(ab(v)<=36&&ab(u)<=36)z=0;
   if(river)z=drawn::sample(x,y).level;
   V col=river?mix(rgb(0x106184),rgb(0x59dbcb),sm(3,15,d)):
    mix(rgb(0xb99a69),mix(rgb(0x3c6651),rgb(0x8e9954),noise(u*.027f,v*.02f)),sm(15,25,d));
   if(!river){
    col=mix(col,rgb(0x695668),sm(18,150,z));
    col=mix(col,rgb(0xffddd3),sm(259,386,z+76*rand1(id+11)));
   }
   grid[i][k+side]={{u,v,z},col*(.89f+.19f*rand1(id+9))};
  }
  if(!i)continue;
  for(int k=0;k<bands;k++){
   int j=k<side?side-1-k:k-side;
   if(j<5||j>18)continue;
   for(int n=0;n<(j>10?3:2);n++){
    U id=seed(k*11+n,20+i);
    float x=rand1(id),y=rand1(id+1);
    // Seat each trunk on the rendered triangle, including on steep banks.
    V a=grid[i-1][k].p,b=grid[i-1][k+1].p,c=grid[i][k+1].p,d=grid[i][k].p;
    V p=x>y?a+(b-a)*(x-y)+(c-a)*y:a+(d-a)*(y-x)+(c-a)*x;
    V normal=norm(x>y?cross(b-a,c-a):cross(c-a,d-a));
    if(mx(ab(p.x),ab(p.y))<41||p.z>115||trees>=18000||noise(.031f*p.x,.025f*p.y)<.21f+.28f*rand1(id+3))continue;
    float rise=3.5f+10*rand1(id+4);
    V col=mix(rgb(0x123340),rgb(0x327654),rand1(id+5));
    if(rand1(id+6)<.12f)col=mix(rgb(0xd97728),rgb(0xeba733),rand1(id+7));
    forest[trees++]={p,col,rise,normal};
   }
  }
 }
}
void conifer(Pine tree,float range){
 V o=tree.p,up={0,0,1};
 float h=tree.h;
 V base=o-up*(.15f*h),tip=o+up*h;
 if(range<510&&tree.normal.z>.59f){
  V normal=tree.normal;
  auto footprint=[&](float dx,float dy){
   return o+V{dx,dy,-(dx*normal.x+dy*normal.y)/normal.z}*h+up*.043f;
  };
  V a=footprint(.09f,.39f),b=footprint(.36f,.12f);
  V start=footprint(-.07f,-.075f),end=footprint(.57f,.68f);
  U shade=pack(mix(rgb(0x243538),rgb(0x48503b),sm(300,510,range)));
  face(start,b,a,shade);face(a,b,end,shade);
 }
 if(range<134)rod(base,o+up*(.72f*h),.19f,.1f,rgb(0x463230),4);
 V across=norm(cross(up,o-eye))*(.24f*h);
 if(range>225){
  face(base-across,base+across,tip,pack(tree.ink));
  return;
 }
 for(int i=0;i<(range<118?3:1);i++){
  float k=range<118?.18f+i*.204f:-.17f;
  V foot=o+up*(k*h),peak=i==2||range>=118?tip:foot+up*(h*.46f);
  V last=foot+V{0,.24f*h*(1-i*.19f),0};
  for(int j=1;j<=5;j++){
   float a=j*TAU*.2f;
   V b=foot+V{sin1(a),cos1(a),0}*(.24f*h*(1-i*.19f));
   surface(b,last,peak,tree.ink*(1+i*.15f));last=b;
  }
 }
}
void draw(){
 prepare();
 for(int i=1;i<rows;i++){
  const auto line=grid[i],prev=grid[i-1];
  for(int k=0;k<bands;k++){
   if(i>172&&i<=178&&k>=side+10&&k<side+14)continue;
   V a=prev[k].p,b=prev[k+1].p,c=line[k+1].p,d=line[k].p;
   V p=(a+c)*.5f;
   if(!visible(p,step+mx(ab(b.x-a.x),ab(c.z-a.z))))continue;
   V ink=mix(prev[k].color,line[k+1].color,.5f);
   if(k>=side-3&&k<side+3){
    float glint=sm(.5f,1,sin1(.306f*p.y-1.3f*T+.14f*p.x))*sm(16,1,ab(p.x-centre(p.y)-4*sin1(.1f*p.y)));
    ink=mix(ink,rgb(0xffecad),.085f*glint);
    face(a,b,c,pack(ink));face(a,c,d,pack(ink*1.035f));
    if(visible(p,14)&&dot(eye-p,eye-p)<810000){
     for(int j=0;j<7;j++){
      U id=seed(9*k+j,i);
      float r=rand1(id+52)+T*.11f;
      V q=mix(mix(a,d,r-fl(r)),mix(b,c,r-fl(r)),rand1(id)*.65f+.17f);
      q.z+=.056f;
      float w=.12f+1.1f*rand1(id+7);
      face(q-V{w,0,0},q+V{w,0,0},q+V{0,.27f,0},pack(mix(ink,rgb(0xfff4d3),.4f+.3f*glint)));
     }
    }
   }else{
    surface(a,b,c,ink);surface(a,c,d,ink*.96f);
   }
  }
 }
 for(int i=0;i<trees;i++){
  auto &p=forest[i];
  if(!visible(p.p,p.h))continue;
  float d=root(dot(p.p-eye,p.p-eye));
  if(d<1700)conifer(p,d);
 }
}
}
