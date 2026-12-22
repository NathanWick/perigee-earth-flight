// Draw the same centreline as the support plane. Keep lane stripes
// eye-relative so a narrow line survives the east-coast float spacing.
namespace highways {
void draw(){
 if(!size||planet::id||shadowPass||h>2800)return;
 float reach=mn(3700,1460+.8f*h);
 int left=int(X-reach)>>13,right=int(X+reach)>>13,bottom=int(Y-reach)>>13,top=int(Y+reach)>>13;
 static U visit[capacity],frame;
 ++frame;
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
   strip(-10.6f,10.6f,0,0x41474d);
   bool bridge=false;
   if(d<1000){
    V p=origin+dir*mid;
    float x=X+p.x,y=Y+p.y;
    bridge=level(x,y)-surveyTerrain(x,y)>1.6f;
    if(bridge){
     for(int sign=-1;sign<=1;sign+=2){
      float u=10.55f*sign;
      quad(point(k,u,-.78f),point(last,u,-.78f),point(last,u,.54f),point(k,u,.54f),0xa7a49e);
      strip(u-.19f,u+.19f,.54f,0xc6c3bd);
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
   if(d<670){
    for(int sign=-1;sign<=1;sign+=2){
     float u=8.4f*sign;
     strip(u-.12f,u+.12f,.04f,0xfaf6e1);
     u=4.38f*sign;
     strip(u-.115f,u+.115f,.045f,0xfffefa,4);
     u=.28f*sign;
     strip(u-.105f,u+.105f,.04f,0xffbd39);
    }
   }
  }
 }
}
}
