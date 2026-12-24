// Draw the same centreline as the support plane. Keep lane stripes
// eye-relative so a narrow line survives the east-coast float spacing.
namespace highways {
U pack3(V v){return U(v.x)<<16|U(v.y)<<8|U(v.z);}
void draw(){
 if(!size||planet::id||shadowPass||h>2800)return;
 float reach=mn(3700,1460+.8f*h);
 int left=int(X-reach)>>13,right=int(X+reach)>>13,bottom=int(Y-reach)>>13,top=int(Y+reach)>>13;
 static U visit[capacity],frame;
 ++frame;
 const float dampness=ages::shown()?1-dryland(X,Y):0;
 for(int j=bottom;j<=top;j++)for(int i=left;i<=right;i++)
 for(int key=heads[seed(i,j)&65535];key;key=refs[key-1].next){
  auto &b=refs[key-1];
  if(b.i!=i||b.j!=j||visit[b.k]==frame)continue;
  visit[b.k]=frame;
  auto &r=road[b.k];
  V dir=r.d*(1/r.length),side={dir.y,-dir.x,0};
  V origin={(r.a.x-X)-cameraTail.x,(r.a.y-Y)-cameraTail.y,0};
  float along=-dot(dir,origin),across=dot(side,origin);
  if(ab(across)>reach||along< -reach||along>r.length+reach)continue;
  auto point=[&](float l,float u,float lift){
   V p=origin+dir*l+side*u;
   float z=level(X+p.x,Y+p.y)+lift;
   return gridCam(p,z);
  };
  float start=mx(0,fl((along-reach)/12)*12),end=mn(r.length,along+reach);
  for(float k=start;k<end&&count<vertexLimit-12000;k+=12){
   float last=mn(k+12,r.length),mid=(k+last)*.5f;
   float d=root(sq(mid-along)+sq(across)+sq(h));
   if(d>reach*1.4f)continue;
   float fog=sm(reach*.54f,reach*1.15f,d);
   auto color=[&](U c){return pack(mix(light(rgb(c),.38f+.6f*sat(sun.z)),haze,fog));};
   auto quad=[&](V a,V b,V c,V e,U code){
    U col=color(code);tri(a,b,c,col,col,col);tri(c,e,a,col,col,col);
   };
   auto strip=[&](float u,float v,float up,U c,float length=12){
    float l=mn(k+length,last);
    quad(point(k,u,up),point(k,v,up),point(l,v,up),point(l,u,up),c);
   };
   // A stretch, its lanes and its paint each age by their own number.
   const U stretch=hash(seed(b.k,int(k/12))+0x51a9);
   const float years=ages::since(0),damp=years>0?dampness:0;
   auto worn=[&](U c,ages::Kind kind,U id){
    if(years<=0)return c;
    V v=ages::worn(rgb(c),kind,years,damp,rand1(id+1331));
    return pack3(v);
   };
   bool bridge=false;
   if(years>0&&d<1000){V p=origin+dir*mid;bridge=level(X+p.x,Y+p.y)-surveyTerrain(X+p.x,Y+p.y)>1.6f;}
   const float cracked=years>0?sm(.12f,.55f,ages::slab(stretch).share):0;
   if(years<=0)strip(-10.6f,10.6f,0,0x41474d);
   else if(cracked<=0||bridge||d>900)strip(-10.6f,10.6f,0,worn(0x41474d,ages::Asphalt,stretch));
   else{
    const int cuts=d<260?4:2;
    for(int lane=0;lane<6;lane++)for(int part=0;part<cuts;part++){
    // Slabs go one by one. The graded ground below is what remains.
    const U slab=hash(stretch+lane*4+part);
    const float left=ages::slab(slab).left;
    if(left<.25f+.5f*rand1(slab+3))continue;
    const float size=12.f/cuts,u=-10.6f+lane*21.2f/6,v=u+21.2f/6,l=k+part*size,e=mn(l+size,last);
    if(e<=l)continue;
    const U c=worn(0x41474d,ages::Asphalt,slab);
    // Edges crumble inwards, each corner at its own pace.
    const float eaten=sm(1,.3f,left);
    auto in=[&](int n){return eaten*(.15f+1.05f*rand1(slab+20+n));};
    V rim[8]={point(l+in(0),u+in(1),0),point(l+in(2)*.4f,mix(u,v,.3f+.4f*rand1(slab+31)),0),point(l+in(3),v-in(4),0),point(mix(l,e,.3f+.4f*rand1(slab+32)),v-in(5)*.4f,0),
     point(e-in(6),v-in(7),0),point(e-in(8)*.4f,mix(u,v,.3f+.4f*rand1(slab+33)),0),point(e-in(9),u+in(10),0),point(mix(l,e,.3f+.4f*rand1(slab+34)),u+in(11)*.4f,0)};
    if(eaten<=0)quad(rim[0],rim[2],rim[4],rim[6],c);
    else{const U ink=color(c);for(int n=1;n<7;n++)tri(rim[0],rim[n],rim[n+1],ink,ink,ink);}
    if(d>150||eaten>.6f)continue;
    const float gap=.015f+.045f*cracked,m=l+(e-l)*(.2f+.6f*rand1(slab+5)),w=u+(v-u)*rand1(slab+6);
    const float close=sm(150,110,d)*gap;
    auto crack=[&](float l0,float u0,float l1,float u1){
     const float du=ab(l1-l0)>ab(u1-u0)?close:0,dl=du?0:close;
     quad(point(l0,u0,.012f),point(l0+dl,u0+du,.012f),point(l1+dl,u1+du,.012f),point(l1,u1,.012f),damp>.4f&&cracked>.4f?0x566b35:0x2a2c2c);
    };
    crack(l,w,m,mix(u,v,rand1(slab+7)));crack(m,u,mn(e,m+1.6f*rand1(slab+8)),v);
    // Grass roots in the joints first.
    if(d<70&&damp>.2f&&count<vertexLimit-16000)for(int t=0;t<int(7*cracked);t++){
     const U id=hash(slab+40+t);
     const float at=l+(e-l)*rand1(id),side0=t%2?u:u+(v-u)*rand1(id+1),tall=(.12f+.26f*rand1(id+2))*cracked*sm(70,45,d);
     const V foot=point(at,side0,0),tip=point(at+.10f,side0+.12f*(rand1(id+3)-.5f),tall),wide=point(at,side0+.035f,0),back=point(at+.035f,side0-.02f,0);
     const U ink=color(rand1(id+4)<.5f?0x6f8f3c:0x87a04a);
     tri(foot,wide,tip,ink,ink,ink);tri(back,foot,tip,ink,ink,ink);
    }
   }
   }
   if(d<1000){
    V p=origin+dir*mid;
    float x=X+p.x,y=Y+p.y;
    if(years<=0)bridge=level(x,y)-surveyTerrain(x,y)>1.6f;
    if(bridge){
     for(int sign=-1;sign<=1;sign+=2){
      float u=10.55f*sign;
      quad(point(k,u,-.78f),point(last,u,-.78f),point(last,u,rail),point(k,u,rail),0xa7a49e);
      strip(u-.19f,u+.19f,rail,0xc6c3bd);
     }
     quad(point(k,-10.6f,-.78f),point(last,-10.6f,-.78f),point(last,10.6f,-.78f),point(k,10.6f,-.78f),0x79766d);
     if(int(k/12)%4==0)for(int sign=-1;sign<=1;sign+=2){
      float u=6*sign;
      V a=origin+dir*k+side*u;
      a.x+=X;a.y+=Y;a.z=level(a.x,a.y)-.4f;
      V base=a;base.z=surveyTerrain(a.x,a.y)-7;
      float stored=fade;fade=fog;rod(base,a,.91f,.92f,rgb(0x998f80),7);fade=stored;
     }
    }
   }
   // Paint is gone long before the road is.
   const auto paint=ages::at(ages::Marking,stretch);
   if(d<670&&paint.left>.12f&&cracked<.75f){
    auto mark=[&](U c){return years<=0?c:pack3(mix(rgb(worn(0x41474d,ages::Asphalt,stretch)),rgb(worn(c,ages::Marking,stretch)),paint.left));};
    for(int sign=-1;sign<=1;sign+=2){
     float u=8.4f*sign;
     strip(u-.12f,u+.12f,.04f,mark(0xfaf6e1));
     u=4.38f*sign;
     strip(u-.115f,u+.115f,.045f,mark(0xfffefa),4);
     u=.28f*sign;
     strip(u-.105f,u+.105f,.04f,mark(0xffbd39));
    }
   }
  }
 }
}
}
