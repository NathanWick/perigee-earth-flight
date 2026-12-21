// IDs, never per-slot flags. An adopted animal can move render slots.
namespace care {
U wrapped[4097];
API(animalWraps) U* wraps(){return wrapped;}
bool bandage(U key){
 if(!key||!wrapped[0])return false;
 int low=1,high=wrapped[0]>4096?4096:int(wrapped[0]);
 while(low<=high){
  int j=(low+high)>>1;
  if(wrapped[j]==key)return true;
  if(wrapped[j]<key)low=j+1;else high=j-1;
 }
 return false;
}
// Clip a band from the posed torso so it fits different builds.
void wrap(int start,V origin,V dir,float width){
 int end=count;
 for(int i=start;i+2<end;i+=3){
  V a[6],b[6];
  for(int j=0;j<3;j++)a[j]=verts[i+j].p;
  int n=3;
  for(int pass=0;pass<2;pass++){
   int m=0;float side=pass?-1:1;
   for(int j=0,k=n-1;j<n;k=j++){
    float d=dot(dir,a[j]-origin)*side-width,e=dot(dir,a[k]-origin)*side-width;
    if((d<=0)!=(e<=0))b[m++]=mix(a[k],a[j],e/(e-d));
    if(d<=0)b[m++]=a[j];
   }
   n=m;for(int j=0;j<n;j++)a[j]=b[j];
  }
  U c=pack(rgb(0xffefd0));
  for(int j=2;j<n;j++)emit(a[0]*.99955f,a[j-1]*.99955f,a[j]*.99955f,c,c,c);
 }
}
float traces[1+5*160];
API(animalSigns) float* signs(){return traces;}
void draw(){
 for(int i=0;i<160&&i<traces[0];i++){
  const float* s=traces+1+5*i;
  float x=s[0],y=s[1],d=root(sq(x-X)+sq(y-Y));
  if(d>36)continue;
  float z=terrainZ(x,y);
  if(!visible({x,y,z},1))continue;
  LocalRig rig;space({x,y,z},s[3],s[2],d);
  if(s[4]){
   oval(pos(0,0,.006f),{.21f,.13f,.012f},rgb(0x79613a),7);
   if(s[4]>1)rod(pos(.12f,0,.39f),pos(0,0,.014f),.009f,.013f,rgb(0xd9b558),4);
  }else for(int j=0;j<4;j++){
   oval(pos(.071f*cos1(j*2),.069f*sin1(j*2),j==3?.092f:.035f),{.076f,.067f,.065f},rgb(j==3?0x78553b:0x583c2c),5);
  }
 }
}
}
