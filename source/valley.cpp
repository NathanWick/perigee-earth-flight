// Bake distant relief, direct sun, cloud cover and aerial perspective onto
// a cylindrical angular map. All angles referenced to geographic north.
#include <cmath>
#include <algorithm>
#include <cstdio>
#include <cstdint>
using namespace std;
constexpr int W=8192,H=1536;
const float TAU=6.2831853f, F=W/TAU;
struct rgb{
 float r,g,b;
 rgb operator+(rgb v)const{return {r+v.r,g+v.g,b+v.b};}
 rgb operator*(float f)const{return {r*f,g*f,b*f};}
};
rgb buf[H][W];
float sat(float x){return max(0.f,min(1.f,x));}
float s(float x){x=sat(x);return x*x*(3-2*x);}
float mix(float a,float b,float f){return a+(b-a)*f;}
rgb mix(rgb a,rgb b,float f){return a*(1-f)+b*f;}
float rand2(int x,int y){
 unsigned u=uint32_t(x)*0x453adffbU+uint32_t(y)*0x12bcc731U;
 u^=u>>16;u*=0x456bf13bU;u^=u>>13;u*=0x78111abdU;return (u^(u>>16))/4294967296.f;
}
float noise(float x,float y){
 int i=floorf(x),j=floorf(y);
 float a=s(x-i),b=s(y-j);
 return mix(mix(rand2(i,j),rand2(i+1,j),a),mix(rand2(i,j+1),rand2(i+1,j+1),a),b);
}
float fb(float x,float y,int n=6){
 float t=0,w=.55;
 for(int j=0;j<n;j++){
  t+=noise(x,y)*w;
  float z=1.65*x+1.27*y;x=1.65*y-1.27*x+500;y=z;w*=.47;
 }
 return t;
}
float peaks(float x,float y){
 float a=x*.72,b=y*.72;
 float m=0,g=1,q=1;
 for(int i=0;i<9;i++){
  float k=1-abs(noise(a,b)*2-1);
  k=k*k*(.25+.75*q);
  m+=g*k;q=min(1.f,2*k);
  g*=.495;
  float z=a*1.82-b*.927;a=a*.927+b*1.82+37;b=z;
 }
 return m;
}
float mountain(float x,float y,float d,float theta){
 float a=cosf(theta),b=sinf(theta);
 float ridge=.39f+.18f*cosf(theta*6-.53)+.077*cosf(theta*11+.12)+.06*cosf(theta*18);
 float mass=sat(1-abs(d-5.4f-.9f*b)/4);
 return mass*(.39f+ridge*2.3f+.86f*peaks(x+6,y+26))+.42*fb(x*2,y*2);
}
int main(){
 #pragma omp parallel for schedule(dynamic,32)
 for(int u=0;u<W;u++){
  float a=(u-W/2)/F,dx=sinf(a),dy=cosf(a);
  for(int j=0;j<H;j++){
   float h=max(.012f,(1460-j)/F);
   float z=sinf(h),d=cosf(h);
   float sol=sat(.927*d*cosf(a+.5)+.375*z);
   rgb sky=mix({255,235,192},{36,136,207},1-expf(-5*h));
   sky=mix(sky,{9,71,147},s((h-.22)/.76)*.93);
   float x=2.4*dx*d/z,y=2.4*dy*d/z;
   float cl=fb(x+3,y*.81);
   float c=fb(x+cl*.68,y*.81+cl*.85);
   float den=s((c-.5)*6)*s(h*7);
   rgb cloud=mix({255,254,236},{147,176,203},s((c-.557)*4)*.8);
   sky=mix(sky,cloud,den);
   sky=sky+rgb{174,102,44}*(powf(sol,12)*.62)+rgb{164,147,103}*powf(sol,75);
   buf[j][u]=sky;
  }
  int edge=H;
  for(float d=1.1;d<10;d+=.0028){
   float x=dx*d,y=dy*d;
   float h=mountain(x,y,d,a);
   float z=atanf(.69*h/d);
   int top=1460-int(z*F*s((d-1.1)/1.4));
   if(top>=edge)continue;
   float dl=.003;
   float ax=(mountain(x+dl,y,d+dx*dl,a+dy*dl/d)-h)/dl;
   float ay=(mountain(x,y+dl,d+dy*dl,a-dx*dl/d)-h)/dl;
   float slope=sqrtf(1+ax*ax+ay*ay);
   float sun=sat((.86*ax-.22*ay+.63)/slope);
   float grain=fb(x*92,y*92,4);
   float snow=s((h-1.54f-.19f*slope+grain*.7)*5.2f);
   float fog=sat(d*.05+.5*expf(-h*.98f));
   rgb crag=mix({32,54,83},{205,163,127},sun)*(.66+grain*.59);
   rgb ice=mix({109,160,214},{255,246,213},sat(sun*1.9));
   rgb p=mix(crag,ice,snow);
   p=mix(p,{162,204,234},fog)+rgb{74,47,26}*powf(sat(cosf(a+.5)),14);
   for(int j=max(0,top);j<edge;j++)buf[j][u]=p;
   edge=top;
  }
  for(int n=0;n<4;n++){
   float v=fb(dx*4+31*n,dy*4+13*n,6);
   float h=(.154-.035*n)*(.28+v*1.44-.24*cosf(a*5+n));
   float treetop=0;
   for(int i=-3;i<=3;i++)treetop=max(treetop,rand2((u+i+W)%W,n)*(.003f+.004f*n)-abs(i)*.005f);
   int top=1460-F*(h+treetop);
   float smog=.12*powf(sat(cosf(a+.5)),10);
   for(int j=max(0,top);j<H;j++){
    float z=(j-(1460-F*h))/210.f;
    float t=noise(dx*198+z*23,dy*198-z*21);
    float bright=t*.28+fb(dx*19+z*7,dy*19-z*8)*.56+rand2(u,j)*.12;
    rgb forest=mix({12,43,52},{95,134,65},bright*bright);
    float fog=sat(.58-.182*n+z*.42+smog);
    buf[j][u]=mix(forest,{160,200,209},fog)+rgb{76,40,11}*smog;
   }
  }
 }
 for(auto&row:buf)for(rgb p:row)for(float x:{p.r,p.g,p.b})putchar(int(clamp(x,0.f,255.f)));
}
