// Furnishings are attached to removable village blocks.
namespace rooms {
void box(V c,float a,float b,float h,V tint){
 V u={a,0,0},v={0,b,0},w={0,0,h};
 auto side=[&](V p,V q,V r){
  if(quick&&dot(eye-p,p-c)<-guard*root(dot(p-c,p-c)))return;
  surface(p-q-r,p+q-r,p+q+r,tint);surface(p+q+r,p-q+r,p-q-r,tint);
 };
 side(c+u,v,w);side(c-u,w,v);side(c+v,w,u);side(c-v,u,w);side(c+w,u,v);
}
void draw(){
 if(h>60||ab(X)>100||ab(Y-35)>100)return;
 V velvet=rgb(0x13665f),brass=rgb(0xe4ad53),linen=rgb(0xffebbf),berry=rgb(0x9c283b),walnut=rgb(0x603323);
 space({0,0,0},0,1,0);
 if(visible({.5f,41,2},14)){
  // Woven runner. Leave access to both staircases and the rear exit.
  for(int y=32;y<50;y++)for(int i=-2;i<=2;i++){
   if(!solidAt(i,y,0)||solidAt(i,y,1))continue;
   float a=i+.5f,b=y+.5f;
   box({a,b,1.008f},.501f,.501f,.008f,ab(i)==2?velvet:berry);
   if(ab(i)==2){
    box({a,b,1.019f},.055f,.501f,.003f,brass);
    box({a-i*.18f,b,1.019f},.028f,.501f,.003f,linen);
   }
   if(!i&&y%3==2){
    V p={a,b,1.024f},u={.43f,0,0},v={0,.46f,0};
    surface(p-u,p-v,p+u,brass);surface(p+u,p+v,p-u,brass);
    p.z+=.004f;u=u*.65f;v=v*.65f;
    surface(p-u,p-v,p+u,velvet);surface(p+u,p+v,p-u,velvet);
   }
  }
  for(int s=-1;s<=1;s+=2){
   float x=3*s+.5f;
   for(int i=39;i<=43;i++){
    if(solidAt(3*s,i,1)!=lodge::Oak||solidAt(3*s,i,2))continue;
    float y=i+.5f;
    box({x,y,2.085f},.512f,.493f,.093f,velvet);
    box({x-s*.51f,y,2.085f},.012f,.49f,.014f,brass);
    box({x+s*.421f,y,2.425f},.085f,.497f,.43f,velvet);
    box({x+s*.421f,y,2.871f},.091f,.499f,.024f,brass);
    if(i!=41)oval({x+s*.233f,y,2.445f},{.15f,.369f,.321f},i%2?berry:linen,8);
   }
   for(int i=38;i<=45;i+=7){
    if(solidAt(4*s,i,3)!=lodge::Light)continue;
    V p={4*s+.5f,i+.5f,3.5f};
    for(int j=-1;j<=1;j+=2)box(p+V{0,0,j*.478f},.561f,.561f,.042f,brass);
    for(int j=-1;j<=1;j+=2)for(int k=-1;k<=1;k+=2)box(p+V{j*.49f,k*.49f,0},.04f,.04f,.47f,walnut);
   }
  }
 }
 for(int s=-1;s<=1;s+=2){
  int x=14*s,y=s<0?29:31;
  if(visible({x+.5f,y+6.f,2},6)){
   if(s<0){
    for(int i=-1;i<=1;i++){
     if(solidAt(x+i,y+6,1)!=lodge::Copper)continue;
     box({x+i+.5f,y+6.5f,2.09f},.495f,.5f,.1f,velvet);
     oval({x+i+.5f,y+6.8f,2.48f},{.405f,.194f,.35f},i?linen:berry,8);
    }
    if(solidAt(x,y+4,1)==lodge::Oak)for(int i=0;i<3;i++){
     box({x+.5f+i*.04f,y+4.5f,2.05f+i*.1f},.35f,.235f,.05f,i==0?berry:i==1?brass:velvet);
    }
   }else for(int i=-3;i<=3;i+=2)for(int j=5;j<=6;j++){
    if(solidAt(x+i,y+j,1)!=lodge::Oak)continue;
    V p={x+i+.5f,y+j+.5f,2.032f};
    oval(p,{.347f,.347f,.05f},linen,12);
    box(p+V{.41f,0,0},.053f,.218f,.015f,velvet);
    oval(p+V{-.36f,j==5?.26f:-.26f,.11f},{.098f,.098f,.14f},brass,7);
   }
  }
  for(int j=-1;j<3;j++){
   int bx=j<0?x:s*(33+3*(j%2)),by=j<0?y+10:13+j*18,z=j<0?6:1;
   if(!visible({bx+.0f,by+2.f,z+1.f},4))continue;
   for(int a=-2;a<2;a++)for(int b=0;b<3;b++){
    if(solidAt(bx+a,by+b,z)!=(b==2?lodge::Lime:lodge::Copper))continue;
    V p={bx+a+.5f,by+b+.5f,z+1.075f};
    if(b<2)box(p,.501f,.501f,.084f,b?velvet:berry);
    else oval(p,{.485f,.41f,.192f},linen,8);
   }
  }
 }
}
}
