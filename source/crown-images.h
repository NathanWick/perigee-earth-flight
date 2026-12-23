// Shared colour-neutral depth slices. Eight viewing elevations per family,
// generated once. Position, age, light, snow and colour belong to the site.
// Corner codes 80..207 are local to the tree pass.
namespace crownImages {
constexpr int side=32;
B atlas[32][side][side];
API(crownImages) B* bakeRims(){
 static bool ready;
 if(ready)return &atlas[0][0][0];
 ready=true;
 for(int n=0;n<32;n++){
  int kind=n/8;
  float angle=(n%8)*PI/14,s=sin1(angle),c=cos1(angle);
  for(int j=0;j<side;j++)for(int i=0;i<side;i++){
   float x=(i-15.5f)/16,y=(j-15.5f)/16;
   float closest=-10,intensity=0;
   // Project each lobe onto the vertical plane through the crown.
   auto lobe=[&](float u,float v,float z,float width,float height,float brightness){
    float a=(x-u)/width,b=(y-(z*c+v*s))/root(sq(height*c)+sq(width*s));
    float d=1-a*a-b*b;
    if(d<=0)return;
    float front=z*s-v*c+root(d)*width;
    if(front<=closest)return;
    closest=front;intensity=brightness*(.78f+.23f*root(d)+.12f*b-.07f*a);
   };
   if(kind==0){
    for(int k=0;k<4;k++){
     float w=.79f-.14f*k,z=-.64f+k*.4f;
     lobe(0,0,z,w,.34f,.92f+.045f*k);
     for(int r=0;r<7;r++){
      float t=r*TAU/7+k*1.57f;
      lobe(.79f*w*cos1(t),.79f*w*sin1(t),z-.095f,w*.4f,.17f,.82f+.055f*k);
     }
    }
   }else{
    lobe(0,0,.03f,.81f,.85f,1);
    for(int k=0;k<9;k++){
     float t=k*2.4f+kind,w=.34f+.08f*rand1(n/8+37*k);
     lobe(.57f*cos1(t),.57f*sin1(t),-.25f+.061f*k,w,.52f,.88f+.03f*k);
    }
   }
   atlas[n][j][i]=B(mn(255,195*intensity));
  }
 }
 return &atlas[0][0][0];
}
// Observer-relative, independent of view direction. The quad lies at
// the actual crown depth and rotates towards horizontal for nadir views.
void draw(V base,float w,float radius,int kind,U id,V leaf,float snow){
 bakeRims();
 bool flat=kind==3||kind==5||kind==12;
 int family=!kind?0:flat?2:kind==10||kind==15?3:1;
 float half=w*(!kind?.38f:flat?.21f:.31f);
 V mid=base+V{0,0,w*(flat?.92f:family==3?1.1f:1)-half};
 float d=root(sq(mid.x)+sq(mid.y)),dz=Z-mid.z;
 float len=mx(.01f,root(d*d+dz*dz)),s=dz/len,c=d/len;
 // Near vertical, bind the rim orientation to the plot. Rotating the
 // observer around a fixed overhead tree must not spin its canopy.
 float t=sm(.72f,.99f,ab(s)),b=rand1(id+42)*TAU;
 V sideAxis=d>.001f?V{mid.y/d,-mid.x/d,0}:V{1,0,0};
 V other={-sideAxis.y*s,sideAxis.x*s,c};
 float cs=1,sn=0;
 if(t>0){
  float dotX=cos1(b)*sideAxis.x+sin1(b)*sideAxis.y;
  float dotY=sin1(b)*sideAxis.x-cos1(b)*sideAxis.y;
  // The mask is symmetric enough to choose the nearer half turn.
  cs=mix(1,ab(dotX),t);sn=(dotX<0?-dotY:dotY)*t;
  float inv=1/root(cs*cs+sn*sn);cs*=inv;sn*=inv;
 }
 V u=(sideAxis*cs+other*sn)*radius;
 V v=(other*cs-sideAxis*sn)*root(sq(radius*s)+sq(half*c));
 int level=0;
 while(level<7&&ab(s)>sin1((level+.5f)*PI/14))level++;
 U color=(tint(mix(leaf,rgb(0xe2effc),.47f*snow),sat(.29f+.68f*sun.z))&0xffffff)|
         (U(80+4*(8*family+level))<<24);
 V a=modelCam(mid-u-v),b0=modelCam(mid+u-v),e=modelCam(mid-u+v),f=modelCam(mid+u+v);
 constexpr U Xbit=1u<<24,Ybit=2u<<24;
 tri(a,b0,e,color,color|Xbit,color|Ybit);
 tri(e,b0,f,color|Ybit,color|Xbit,color|Xbit|Ybit);
}
// One face carries the crown down to the ground. It turns with the image,
// stands just behind it and ends inside it, so the two never share a depth.
// From above the crown hides it.
void stem(V base,float w,float radius,int kind,float d,float size){
 float width=.024f*w*sm(185,80,h)*sm(.05f,.25f,size);
 bool flat=kind==3||kind==5||kind==12;
 V away=V{base.x,base.y,0}*(1/d),across={away.y*width,-away.x*width,0};
 V foot=base+away*(.12f*radius);
 // The face looks straight at the viewer, so its light needs no normal.
 float lit=sat(.2f-.78f*(away.x*sun.x+away.y*sun.y));
 face(foot-across,foot+across,foot+V{0,0,w*(!kind?.5f:flat?.66f:.6f)},tint(rgb(treeBark(kind)),lit));
}
}
