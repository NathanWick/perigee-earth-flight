// Local damage is independent of the short shake animation. Finished trees
// use the existing shared felling journal. No geometry is stored per frame.
namespace grove {
constexpr int sides=20;
struct Notch{int x,y;bool used;float depth[sides],height;};
Notch marks[512];int marked;
Notch* findMark(int x,int y,bool add){
 U slot=seed(x,y)&511;
 for(int i=0;i<512;i++){
  auto &m=marks[(slot+i)&511];
  if(!m.used){
   if(!add)return nullptr;
   m={x,y,true,{}};marked++;return &m;
  }
  if(m.x==x&&m.y==y)return &m;
 }
 return nullptr;
}
API(setCut) void setCut(float x,float y,float z){
 if(z<.18f||z>4.f)return;
 auto &cut=cell(fl(x),fl(y));
 if(cut.used)cut.height=z;
 else if(auto *m=findMark(fl(x),fl(y),true))m->height=z;
}
API(cutHeight) float atHeight(float x,float y){
 auto &cut=cell(fl(x),fl(y));
 if(cut.used&&cut.height)return cut.height;
 auto *m=marked?findMark(fl(x),fl(y),false):nullptr;
 return m&&m->height?m->height:kerf;
}
API(clearNotches) void resetMarks(){
 if(marked){memset(marks,0,sizeof marks);marked=0;stored=false;++revision;}
}
API(notch) void notch(float x,float y,float dir,float strength){
 Notch *m=findMark(fl(x),fl(y),true);if(!m)return;
 for(int j=0;j<sides;j++){
  // The wedge faces the actual axe strike. Working round the tree cuts
  // the opposite side without rotating or erasing the first cut.
  float dot=-cos1(dir-TAU*j/sides);
  float bite=sm(.06f,.91f,dot)*strength*(1.09f+.13f*rand1(j+57));
  m->depth[j]=mn(.92f,m->depth[j]+bite);
 }
 stored=false;++revision;
}
void trunk(V base,V top,float r0,float r1,V bark,int n,float z,float d){
 auto cut=marked&&d<50?findMark(fl(base.x),fl(base.y),false):nullptr;
 if(!cut&&!severed){rod(base,top,r0,r1,bark,n);return;}
 // Two sloping planes meet inside the trunk. There is no intact cylinder
 // behind the wound. Match the taper and lean of the original tree.
 float kerf=atHeight(base.x,base.y);
 V prev[7];float prevDepth=0;
 for(int i=0;i<=sides;i++){
  int j=i%sides;float yaw=j*TAU/sides;
  V normal={cos1(yaw),sin1(yaw),0};
  float bite=cut?cut->depth[j]:0,height=z+kerf+.021f*sin1(yaw*5);
  float half=mx(.002f,sm(0,.28f,bite)*.048f+mn(.27f,r0*.88f)*bite);
  float levels[]={base.z,height-half,height-half*.18f,height,height+half*.17f,height+half,top.z};
  float depth[]={0,0,.79f*bite,bite,.82f*bite,0,0};
  V ring[7];
  for(int k=0;k<7;k++){
   float u=sat((levels[k]-base.z)/(top.z-base.z));
   ring[k]=mix(base,top,u)+normal*(mix(r0,r1,u)*(1-depth[k]));
  }
  if(severed){
   // Expose the heartwood on the moving section. Nothing below the
   // middle ring of the existing wedge belongs to the falling mesh.
   float u=sat((z+kerf-base.z)/(top.z-base.z));
   V center=mix(base,top,u);
   if(i)surface(center,ring[3],prev[3],rgb(0xe7a457));
  }
  if(i)for(int k=severed?3:0;k<6;k++){
   V color=bark;
   if(k>0&&k<5&&bite+prevDepth>.001f){
    color=rgb(k==1?0xffce82:k==2?0xcc782d:k==3?0x763617:0xe09a56);
    color=color*(.91f+.18f*rand1(j+32));
   }
   surface(prev[k],ring[k],prev[k+1],color);
   surface(prev[k+1],ring[k],ring[k+1],color);
  }
  for(int k=0;k<7;k++)prev[k]=ring[k];
  prevDepth=bite;
 }
}
}
