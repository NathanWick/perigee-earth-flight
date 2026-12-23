// An intact rock has one composition in world space. Use the original
// overburden, so opening a tunnel or lowering a bank exposes the same seam.
namespace geology {
enum Material {Air, Copper, Iron, Quartz, Stone, Grass, Soil, Sand, Snow, Clay, Timber, Masonry};
int deposit(float x,float y,float z,float depth){
 // An ellipsoidal host and two intersecting shoulders share one
 // composition. Test the current 3D cell only. All lobes fit entirely
 // inside it, so newly exposed walls and a mining ray agree without
 // generating any objects in unopened rock.
 if(depth>3){
  int i=fl(x/18),j=fl(y/18),k=fl(z/12);
  U site=hash(seed(i,j)^U(k)*0x6813c39u);
  if(rand1(site+1)<.6f){
   float a=x-18*i-7-4*rand1(site+2),b=y-18*j-7-4*rand1(site+3);
   float c=z-12*k-4-4*rand1(site+4);
   if(site&1){float tmp=b;b=a;a=tmp;}
   float tilt=(rand1(site+5)-.5f)*.46f;
   c+=a*tilt;
   if(sq(a/4.5f)+sq(b/2.8f)+sq(c/1.95f)<1||
      sq((a-3.2f)/2.4f)+sq((b-.83f)/1.7f)+sq((c+.52f)/1.54f)<1||
      sq((a+2.6f)/2.25f)+sq((b+1.28f)/1.92f)+sq((c-.34f)/1.21f)<1)
    return Copper+int(hash(site+6)%3);
  }
 }
 // Two inclined, gently folded strata intersect a much larger host body.
 // Near the surface most seams are covered. Iron is common at depth.
 float u=x*.081f+z*.034f,v=y*.078f-z*.052f;
 float fold=noise(u,v);
 float band=.146f*z+.048f*x-.059f*y+1.48f*fold;
 float core=ab(band-fl(band)-.5f);
 float width=(.025f+.135f*sm(0,18,depth))*sm(.29f,.74f,noise(u*.49f+17,v*.49f-6));
 if(core>=width)return Stone;
 float host=noise(.022f*x+z*.036f,.026f*y-.019f*z);
 if(host<.36f)return Quartz;
 return host<.69f-.21f*sm(10,64,depth)?Copper:Iron;
}
V pigment(int id,V base,float x,float y,float z){
 float grain=noise(x*.83f+.65f*z,y*1.2f-z*.77f);
 if(id>=Copper&&id<=Quartz){
  V seam=id==Copper?mix(rgb(0x278981),rgb(0xff9651),sm(.14f,.64f,grain)):
   id==Iron?mix(rgb(0x382a2a),rgb(0xd2deeb),sm(.28f,.86f,grain)):
    mix(rgb(0x49bdbf),rgb(0xfdffff),sm(.34f,.78f,grain));
  return mix(base,seam,.87f);
 }
 // Keep grain fixed to the ground, even under changing light and snow.
 if(id==Sand)return base*(.94f+.085f*grain+.038f*sin1(y*3.3f+.51f*x+grain));
 if(id==Snow)return base*(.958f+.059f*grain);
 if(id==Stone)return base*(.89f+.19f*grain+.047f*sin1(4*z+.65f*x-.47f*y+grain));
 return base;
}
// A metre vertex on a steep cut stands for the whole face between its
// neighbours. One mineral hit there used to stretch into a pale spike, so
// filter the seam along the face. Mining still tests the exact cell.
V facePigment(int id,V base,float x,float y,float z,float depth,V n){
 float run=root(n.x*n.x+n.y*n.y);
 float w=id>=Copper&&id<=Quartz?sm(.45f,.8f,run):0;
 if(w<=0)return pigment(id,base,x,y,z);
 V down={n.x*n.z/run,n.y*n.z/run,-run},sum={};
 float reach=.42f/mx(.12f,n.z);
 for(int i=-3;i<=3;i++){
  V p=V{x,y,z}+down*(reach*i/3);
  float d=mx(0,depth-down.z*(reach*i/3));
  int k=i?deposit(p.x,p.y,p.z,d):id;
  sum=sum+pigment(k,base,p.x,p.y,p.z);
 }
 return mix(pigment(id,base,x,y,z),sum*(1/7.f),w);
}
}
