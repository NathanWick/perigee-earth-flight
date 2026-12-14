// Parallel sun rays all have the same light-space coordinates. The map
// window scrolls in whole texels and depth is measured in world metres.
float shade[512*512],lightX,lightY;
bool shadowPass;
API(shadows) float* shadows(){return shade;}
V projectSun(V p){
 return {(p.x-p.z*(sun.x/sun.z))*6-lightX,(p.y-p.z*(sun.y/sun.z))*6-lightY,p.z};
}
void castFace(V a,V b,V c){
 a=projectSun(a);b=projectSun(b);c=projectSun(c);
 auto swap=[](V &p,V &q){if(p.y>q.y){V t=p;p=q;q=t;}};
 swap(a,b);swap(b,c);swap(a,b);
 if(c.y<0||a.y>=512||c.y==a.y)return;
 V span=(c-a)*(1/(c.y-a.y));
 for(int s=0;s<2;s++){
  V u=s?b:a,v=s?c:b;if(u.y==v.y)continue;
  V step=(v-u)*(1/(v.y-u.y));
  int lo=mx(0,fl(u.y+.5f)),hi=mn(512,fl(v.y+.5f));
  for(int j=lo;j<hi;j++){
   V p=a+span*(j+.5f-a.y),q=u+step*(j+.5f-u.y);
   if(p.x>q.x){V t=p;p=q;q=t;}
   int l=mx(0,fl(p.x+.5f)),r=mn(512,fl(q.x+.5f));if(l>=r)continue;
   float dz=(q.z-p.z)/(q.x-p.x),z=p.z+(l+.5f-p.x)*dz;
   for(int i=l;i<r;i++,z+=dz)shade[j*512+i]=mx(shade[j*512+i],z);
  }
 }
}
float occlusion(V p,float d){
 V uv=projectSun(p);
 float x=uv.x-.5f,y=uv.y-.5f;
 int i=fl(x),j=fl(y);if(U(i)>=511||U(j)>=511)return 0;
 int k=j*512+i;float z=p.z+.115f;
 float oc=mix(mix(shade[k]>z,shade[k+1]>z,x-i),mix(shade[k+512]>z,shade[k+513]>z,x-i),y-j);
 return oc*sm(41,31,mx(ab(x-256),ab(y-256))/6)*sm(64,33,d)*(1-.68f*wet);
}
