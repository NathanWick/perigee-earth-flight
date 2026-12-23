// Target silhouettes use the actual draw ranges. Store relative indices
// for scenery so focus changes never invalidate a retained WebGL mesh.
namespace interaction {
struct Range {int start,end;};
struct Prop {float x,y;Range vertices;};
struct Catalog {
 int base,size;
 Prop props[384];
 void begin(){base=count;size=0;}
 Range find(float x,float y){
  for(int i=0;i<size;i++)if(props[i].x==x&&props[i].y==y)return props[i].vertices;
  return {};
 }
};
Catalog scene[2+grovePart::extra]; // trees, ground props, other forest parts
int page(int k){return k==1&&grovePart::part>0?1+grovePart::part:k-1;}
int kind;
bool recording;
float x,y;
Range targets[8];
int used;
API(targetSite) void site(int k,float a,float b){
 if(!gpu&&(kind!=k||x!=a||y!=b))stored=false;
 kind=k;x=a;y=b;
}
void add(int first,int end){
 if(first<end&&used<8)targets[used++]={first,end};
}
struct Record {
 int k;float a,b;int start=count;
 ~Record(){
  if(!recording||start>=count||shadowPass||ab(a-X)>24||ab(b-Y)>24)return;
  auto &layer=scene[page(k)];
  if(layer.size<384)layer.props[layer.size++]={a,b,{start-layer.base,count-layer.base}};
  if(!gpu&&kind==k&&a==x&&b==y)add(start,count);
 }
};
API(targetRanges) int* ranges(int batched){
 static int data[28];
 int n=0;
 for(int i=0;i<used;i++){
  auto r=targets[i];
  data[++n]=0;data[++n]=r.start;data[++n]=r.end-r.start;
 }
 if(kind>=1&&kind<=2){
  int at=kind-1;auto r=scene[at].find(x,y);
  // A tree belongs to one part. Its buffer follows the two borders.
  if(kind==1&&grovePart::enabled)for(int i=2;i<2+grovePart::extra&&r.end<=r.start;i++)r=scene[at=i].find(x,y);
  auto &c=scene[at];
  if(r.end>r.start){
   data[++n]=batched?(at>1?at+6:kind+3):0;
   data[++n]=r.start+(batched?0:c.base);
   data[++n]=r.end-r.start;
  }
 }
 data[0]=n;return data;
}
bool selected(int v){
 for(int i=0;i<used;i++)if(v>=targets[i].start&&v<targets[i].end)return true;
 return false;
}
// Software depth testing leaves a temporary alpha marker on visible
// target pixels only. Restore opaque alpha before presenting the frame.
void finish(){
 if(!used&&!kind)return;
 auto marked=[](int i){return (image[i]>>24)==254;};
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  int i=y*W+x;if(!marked(i))continue;
  auto edge=[&](int b){
   if(!marked(b)&&depth[b]<depth[i])image[b]=pack(mix(unpack(image[b]),V{155,250,231},.86f));
  };
  if(x)edge(i-1);
  if(x+1<W)edge(i+1);
  if(y)edge(i-W);
  if(y+1<H)edge(i+W);
 }
 for(int i=0;i<W*H;i++)if(marked(i))image[i]|=0xff000000;
}
}
