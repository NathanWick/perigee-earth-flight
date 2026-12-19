// An intact rock has one composition in world space. Use the original
// overburden, so opening a tunnel or lowering a bank exposes the same seam.
namespace geology {
enum Material {Air, Copper, Iron, Quartz, Stone, Grass, Soil, Sand, Snow, Clay, Timber, Masonry};
int deposit(float x,float y,float z,float depth){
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
}
