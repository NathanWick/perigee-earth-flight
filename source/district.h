// Coordinate system and file format in geography.py. Neither a road nor a
// stream is selected by camera radius. Only the width filter varies with LOD.
namespace district {
U bytes[2250000]; B dem[1024*1024];bool ready;
API(lineIndex) U* index(){return bytes;}
API(cityDEM) B* districtRelief(){return dem;}
API(openChart) int load(U size){
 if(size>sizeof bytes||size<16||bytes[0]>250000||bytes[1]!=262144||bytes[2]>900000||bytes[3]!=14)return 0;
 ready=4*(4+5*bytes[0]+3*bytes[1]+bytes[2])==size;
 return ready;
}
float weight(float x,float y){
 if(!ready)return 0;
 float outer=65536-mx(ab(x+24576),ab(y-24576));
 return sm(0,5900,outer)*sm(6000,10800,mx(ab(x-1800)-1800,ab(y)));
}
float height(float x,float y){
 float u=(x+90112)/128-.5f,v=(y+40960)/128-.5f;
 u=mn(1022.999f,mx(0,u));v=mn(1022.999f,mx(0,v));
 int i=u,j=v;B *p=dem+i+j*1024;
 return mix(mix(p[0],p[1],u-i),mix(p[1024],p[1025],u-i),v-j)*8-384;
}
struct Layer{float water=9999,road=9999;};
Layer at(float x,float y){
 Layer l;
 if(!ready||ab(x)<500&&ab(y)<350)return l;
 const U *table=bytes+4+5*bytes[0],*refs=table+3*bytes[1];
 for(int layer=0;layer<2;layer++){
  if(layer&&(x< -90200||x>41050||y< -41050||y>90200))break;
  int unit=layer?256:16384;
  U key=U(int(fl(x/unit))+2048)+4096u*U(int(fl(y/unit))+2048)+(layer<<25);
  U mask=bytes[1]-1,i=(key*2654435761u)>>bytes[3];
  while(table[3*i]&&table[3*i]!=key)i=(i+1)&mask;
  U start=table[3*i+1],n=table[3*i+2];
  for(U j=start;j<start+n;j++){
   auto p=(const int*)(bytes+4+5*refs[j]);
   float a=x-p[0],b=y-p[1],u=p[2]-p[0],v=p[3]-p[1],r=p[4];
   float t=sat((u*a+v*b)/(u*u+v*v)),d=root(sq(a-t*u)+sq(b-t*v));
   if(r>0)l.water=mn(l.water,d-r);
   else l.road=mn(l.road,d+r);
  }
 }
 return l;
}
API(roadDistance) float road(float x,float y){return at(x,y).road;}
API(channelDistance) float channel(float x,float y){return at(x,y).water;}
}
