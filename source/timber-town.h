namespace framewood {
void draw(){
 if(!total||h>1750*rangeScale)return;
 float old=fade;
 for(int i=0;i<total&&count<CAP-74000;i++){
  auto &q=parts[i];if(q.removed||i==held)continue;
  float d2=dot(eye-q.center,eye-q.center);
  float limit=shadowPass?68:q.style==3?1650:q.w>.215f?420:q.style==2?205:q.w<.1f?78:150;
  if(d2>sq(shadowPass?limit:limit*rangeScale)||!visible(q.center,q.length*.5f+q.w+.2f)||obscuresShip(q.center))continue;
  float d=root(d2);space(q.a,0,1,d);
  V a=q.a,b=q.b;
  bool near=d<18*root(detailScale)&&!shadowPass;
  float k=.89f+.19f*rand1(i*9871);
  if(q.t){
   V u=q.side*q.w,v=q.normal*q.t;
   V col=(q.tint?rgb(q.tint):grove::heartwood(q.bark))*k;
   if(q.style==3&&winterCover(a.x,a.y)>.01f)col=mix(col,rgb(0xe8f2f4),winterCover(a.x,a.y)*.8f);
   if(d>58*detailScale&&ab(dot(eye-q.center,q.normal))>q.t+guard+q.w*2){
    V w=v*(dot(eye-a,v)>0?1:-1);
    surface(a+w-u,b+w-u,b+w+u,col);surface(a+w-u,b+w+u,a+w+u,col);continue;
   }
   if(near&&!q.tint){
    float p[16]={};p[6]=q.w;p[7]=float(q.bark);p[9]=q.side.x;p[10]=q.side.y;p[11]=q.side.z;p[12]=q.t;
    grove::sawnBoard(a,b,p);continue;
   }
   auto panel=[&](V c,V e,V f,V tint){
    if(dot(eye-c,c-q.center)<-guard*root(dot(c-q.center,c-q.center)))return;
    surface(c-e-f,c+e-f,c+e+f,tint);surface(c-e-f,c+e+f,c-e+f,tint);
   };
   V l=q.axis*(.5f*q.length);
   for(int s=-1;s<=1;s+=2){
    panel(q.center+v*s,l,u*s,col);
    panel(q.center+u*s,v,l*s,col*.76f);
    panel(q.center+l*s,u,v*s,col*1.06f);
   }
  }else if(q.style==4&&near){
   float p[14]={};p[6]=q.w;p[7]=float(q.bark);p[11]=q.length;
   grove::turnedWood(a,b,p,q.length);
  }else{
   // A structural log is closed at both ends. Never send it through
   // decorative rod simplification (three sides on compact displays).
   float pixels=q.w*fov*root(detailScale)/mx(.2f,d-q.length*.5f);
   int sides=shadowPass?10:pixels>=5?16:pixels>=2?12:8;
   grove::timber(a,b,q.w,q.style==4?0xd69a54:q.bark,0,sides,pixels>=3);
  }
 }
 fade=old;
}
}
