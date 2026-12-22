// Chart and Riverbank search consume the same vertices as the bank solver.
// The browser reads 24 floats per reach (nine xy pairs, two radii, levels,
// discharge and the number of incoming branches). Skip continental scales.
namespace watershed {
struct Record{float xy[18],r0,r1,z0,z1,supply,arms;};
Record records[12288];
float widths[12288][9];
API(streamWidths) float* streamWidths(){return widths[0];}
API(streamPort) Record* streamPort(){return records;}
API(streamLines) int streamLines(float x,float y,float width,float height){
 if(!enabled||!district::ready||width<=0||height<=0||width>24576||height>24576||
    ab(x)>30000000||ab(y)>16000000)return 0;
 float l=x-width*.5f,r=x+width*.5f,b=y-height*.5f,t=y+height*.5f;
 int count=0;
 for(int j=fl(b/step)-1;j<=fl(t/step)+1;j++)for(int i=fl(l/step)-1;i<=fl(r/step)+1;i++){
  auto &e=build(i,j);
  if(!e.next||e.maxX<l||e.minX>r||e.maxY<b||e.minY>t)continue;
  auto &row=records[count++];
  for(int a=0;a<=parts;a++){row.xy[a*2]=e.x[a];row.xy[a*2+1]=e.y[a];widths[count-1][a]=e.width(e.s[a]/e.length());}
  row.r0=e.r0;row.r1=e.r1;row.z0=e.z0;row.z1=e.z1;
  row.supply=collect(i,j);row.arms=0;
  for(int u=-1;u<=1;u++)for(int v=-1;v<=1;v++){
   if(!u&&!v)continue;
   auto &p=route(i+u,j+v);
   if(p.dx==-u&&p.dy==-v&&collect(i+u,j+v)>=threshold)row.arms++;
  }
 }
 return count;
}
}
