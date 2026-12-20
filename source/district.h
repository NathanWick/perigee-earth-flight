// Coordinate system and file format in geography.py. Neither a road nor a
// stream is selected by camera radius. Only the width filter varies with LOD.
namespace district {
U bytes[3700000];
const short *profiles;
extern bool ready;float weight(float,float);
B climate[2048*1536*2];
API(climateGrid) B* climateGrid(){return climate;}
struct Air {float elevation,wet;};
Air weatherAt(float x,float y,bool ecological=true){
 if(!ready)return {0,.5f};
 float u=(.189593889f+x/(TAU*6371000*.835711526f))*2048-.5f;
 float v=mx(0,mn(1534.99f,(.314944444f-y/(PI*6371000))*1536-.5f));
 int i=fl(u),j=int(v);
 B *a=climate+2*((i&2047)+2048*j),*b=climate+2*(((i+1)&2047)+2048*j);
 float p=u-i,q=v-j;
 float m=mix(mix(a[0],b[0],p),mix(a[4096],b[4096],p),q);
 return {m*m/7*(ecological?1+reliefBias:1),mix(mix(a[1],b[1],p),mix(a[4097],b[4097],p),q)/255};
}
float earthWeight(float x,float y){return ready?sm(10500,26500,mx(ab(x),ab(y)))*(1-weight(x,y)):0;}
 B dem[1024*1024];bool ready;
API(lineIndex) U* index(){return bytes;}
API(cityDEM) B* districtRelief(){return dem;}
API(openChart) int load(U size){
 if(size>sizeof bytes||size<16||bytes[0]>350000||bytes[1]!=262144||bytes[2]>1250000||bytes[3]!=14)return 0;
 U offset=4+5*bytes[0]+3*bytes[1]+bytes[2];
 if(offset*4>size)return 0;
 U water=0;
 while(water<bytes[0]&&int(bytes[8+5*water])>0)water++;
 profiles=(const short*)(bytes+offset);
 ready=(offset+water)*4==size;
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
 float h=mix(mix(p[0],p[1],u-i),mix(p[1024],p[1025],u-i),v-j)*8;
 return mx(.165f*h,h-321);
}
// Odd continuation at each end pins position exactly and gives a
// continuous first derivative at the three interior controls.
float valleyPath(int code,float t){
 float a=(((code>>11)&63)-32)*32,b=(((code>>17)&63)-32)*32,c=(((code>>23)&63)-32)*32;
 float f=t*4;
 if(f<.5f)return a*f;
 if(f>=3.5f)return c*(4-f);
 if(f<1.5f){c=b;b=a;a=0;f-=1;}
 else if(f<2.5f)f-=2;
 else{a=b;b=c;c=0;f-=3;}
 return b+.5f*((a-b)*sq(.5f-f)+(c-b)*sq(.5f+f));
}
struct Layer{float water=9999,road=9999,level=0,span=0,t=0;long long reach=-1;};
Layer at(float,float);
Layer survey(float x,float y){
 Layer l;float axis=99999;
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
   float a=x-p[0],b=y-p[1],u=p[2]-p[0],v=p[3]-p[1],r=p[4]<0?p[4]:p[4]&2047;
   float t=sat((u*a+v*b)/(u*u+v*v)),d=root(sq(a-t*u)+sq(b-t*v));
   if(r>0){
    // Bend the actual wet strip and its valley together. Endpoints,
    // confluences, roads and the local survey remain exact.
    if(p[4]>2047&&t>0&&t<1&&d<r+1950){
     float len=root(u*u+v*v),m=t*(1-t);
     float route=p[4]>>30?valleyPath(p[4],t):r*m*.016f*(mix((p[4]>>11)&255,p[4]>>19,t)-127);
     float wave=sin1(.0033f*t*len+float(p[0]&255)*.061f);
     float phase=t*len/mx(325,r*5)+float(p[0]&255)*.13f;
     wave+=sm(3600,7900,len)*(1-sm(600,850,ab(route)))*
      (2.2f*sin1(phase+.62f*sin1(phase*.47f))+.56f*sin1(phase*2.32f));
     float offset=(route+r*4.25f*m*m*wave)*(1-sm(1240,1950,d-r));
     // Scale the local wavelength to the channel, not the length of
     // the survey chord. Both paths share the same station, head and
     // downstream loss. Taper to the surveyed axis at every junction.
     float lateral=(b*u-a*v)/len-offset;
     d=ab(lateral);
     if(len>18*r&&r<=165&&d<r+280){
      float u0=t*len/mx(58,2.35f*r)+(p[0]&127)*.17f;
      float f=sm(18*r,34*r,len)*sm(0,4*r,mn(t,1-t)*len)*(1-sm(570,795,ab(offset)));
      float meander=mn(92,1.44f*r)*f*(sin1(u0+.68f*sin1(.37f*u0))+.21f*sin1(2.16f*u0));
      lateral-=meander;d=ab(lateral);
      if(r<=62&&(p[0]&7)<3){
       float split=f*sm(.02f,.85f,sin1(u0*.46f));
       float other=ab(lateral-((p[0]&8)?1.f:-1.f)*r*2.9f*split);
       d=mn(d,other+.48f*r);
      }
     }
    }
    if(r<160&&d<r+240)r*=1+(1-sm(96,240,d-r))*(.087f*sin1(.0039f*x+.0047f*y)+.045f*sin1(-.011f*x+.013f*y)+.018f*sin1(.037f*x+.029f*y));
    r*=1+widthBias;
    // The outline is the union of the wet strips. Inside the union use
    // the closest centreline, so a wide trunk cannot lift a tributary.
    // Prefer a surveyed headwater on its own centreline. Far from
    // the origin one float ULP can exceed a metre at a crossing.
    float rank=refs[j]>=262067&&d<=mx(ab(x),ab(y))*1.19e-7f?-.01f:d;
    if(l.water>0?d-r<l.water:(d<=r&&rank<axis)){
     auto h=profiles+2*refs[j];
     l.reach=refs[j];l.t=t;
     axis=rank;// Negative codes reserve one-third metre precision for high headwaters.
     auto metres=[](int k){return k<0?-k/3.f:k*.0625f;};
     l.level=mix(metres(h[0]),metres(h[1]),t);
     l.span=layer?130:refs[j]>=262067?360:(h[0]<0||h[1]<0)?850:1950;
    }
    l.water=mn(l.water,d-r);
   }
   else l.road=mn(l.road,d+r);
  }
 }
 return l;
}
API(roadDistance) float road(float x,float y){return at(x,y).road;}
API(channelDistance) float channel(float x,float y){return at(x,y).water;}
}
