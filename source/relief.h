// Reconstruct one continuous field from the four-metre survey. Every
// triangle uses the same phases and weights as its neighbours on its
// edges. Support radii stay smaller than each triangle's minimum altitude.
// The kernel and its derivative are both zero when a contributor leaves.
namespace geology {
float atlas(float x,float y){
 x*=.25f;y*=.25f;int i=fl(x),j=fl(y);
 return mix(mix(raw(i,j),raw(i+1,j),x-i),mix(raw(i,j+1),raw(i+1,j+1),x-i),y-j);
}
// Bake-only switch. The rotated chart must not leak into the repeating
// reference tile: its borders would no longer meet (see bake-flight.mjs).
bool reference;
float extent(float x,float y){
 if(reference)return 0;
 // Keep the original settlement, reserves and both authored galleries.
 float r=mx(ab(x),ab(y));
 if(r<10500)return 0;
 float mouth=mx(mn(ab(x+98304),ab(x+131072)),ab(y-2112)-2112);
 return sm(10500,16500,r)*sm(900,3300,mouth);
}
struct Patch {float x,y,w;};
Patch patch(float x,float y,int i,int j){
 float u=x-(3072+i*4096+j*2048),v=y-(2368+j*3584);
 // The origin of the relief chart is the original Prairie ridge survey.
 U h=seed(i-322,j-50);
 // A rational half-angle rotation has unit scale, so every parent
 // footprint still represents exactly the same number of 4 m samples.
 int r=(h>>22)&3;
 float k=(int(h>>24)-int(h>>31)*256)*(.41421356f/128.f);
 float f=(r&2?-1.f:1.f)/(1+k*k);
 float cs=(1-k*k)*f,sn=2*k*f;
 float a=cs*u-sn*v,b=sn*u+cs*v;
 float t=mx(0,.75f-(u*u+v*v)/16777216.f);
 return {7168.f+4*(h&2047)+(r&1?-b:a),1344.f+4*((h>>11)&2047)+(r&1?a:b),t*t};
}
template<class F>auto field(float x,float y,F read){
 float w=extent(x,y);
 if(!w)return read(x,y);
 float q=(y-2368)/3584, p=(x-3072)/4096-.5f*q;
 int i=fl(p),j=fl(q),s=(p-i)+(q-j)>1;
 Patch a=patch(x,y,i+s,j+s),b=patch(x,y,i+1,j),c=patch(x,y,i,j+1);
 float scale=1/(a.w+b.w+c.w);
 auto z=read(a.x,a.y)*(a.w*scale)+read(b.x,b.y)*(b.w*scale)+read(c.x,c.y)*(c.w*scale);
 return w==1?z:mix(read(x,y),z,w);
}
}
API(nativeRelief) float sample(float x,float y){if(blank::bare())return blank::ground(x,y);return geology::field(x,y,geology::atlas);}
