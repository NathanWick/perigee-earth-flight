namespace angling {
// The fish itself is the animal it always is. It is drawn where it swims,
// then turned so that its mouth is on the hook.
void fish(){
 const int t=int(row[16]);const float k=row[17];
 if(t<0||t>=zoo::total||k<=0||!zoo::enabled(t))return;
 const float x=row[6],y=row[7],z=row[8],a=row[18],phase=row[20];
 if(sq(X-x)+sq(Y-y)>sq(80))return;
 static float self[16];self[2]=t;self[3]=x;self[4]=y;self[5]=a;self[6]=k;self[10]=-5;
 LocalRig tile;const V tail=modelTail;
 modelTail={float(row[6]-x),float(row[7]-y),0};
 const int first=count;const bool whole=completeRig;const float weight=strideWeight;
 bonds::active=self;completeRig=true;strideWeight=1;
 if(t>=27)zoo::show(t,x,y,a,phase,k,0,z);
 else{
  space({x,y,z},a,k,0);
  if(!beasts::draw({t,x,y,z,a,k,phase,root(sq(x-X)+sq(y-Y)),0,sexes::seen(0,t,k),true,false}))
   anatomy::swim(t,k,phase,root(sq(x-X)+sq(y-Y)),rgb(0xe55243),rgb(0x7f963f));
 }
 bonds::active=nullptr;completeRig=whole;strideWeight=weight;
 const V pivot=toCam({x,y,z})+projectRay(geographic(modelTail));
 modelTail=tail;
 if(count<=first)return;
 const V u=projectRay({cos1(a),sin1(a),0}),v=projectRay({-sin1(a),cos1(a),0}),w=projectRay({0,0,1});
 float nose=-1e9f;V mouth{};
 for(int i=first;i<count;i++){
  const V d=verts[i].p-pivot,q={dot(d,u),dot(d,v),dot(d,w)};verts[i].p=q;
  // The snout, not a fin or the sword that reaches past it.
  if(ab(q.y)<.10f*k&&ab(q.z)<.12f*k&&q.x>nose){nose=q.x;mouth=q;}
 }
 if(nose<-1e8f)nose=0;
 const float c=cos1(row[19]),s=sin1(row[19]),e=cos1(row[21]),f=sin1(row[21]);
 for(int i=first;i<count;i++){
  V q=verts[i].p-mouth;
  q={q.x,q.y*e-q.z*f,q.y*f+q.z*e};
  q={q.x*c-q.z*s,q.y,q.x*s+q.z*c};
  verts[i].p=pivot+u*q.x+v*q.y+w*q.z;
 }
}
void draw(){
 if(!row[5]&&row[16]<0&&row[12]<=0)return;
 if(h>=210)return;
 struct Close{int old=crowdLOD;Close(){crowdLOD=0;}~Close(){crowdLOD=old;}} close;
 {
  Placed here;space(eye,0,1,0);
  auto at=[&](int i){return here.at(row[i],row[i+1],float(row[i+2]));};
  if(row[12]>0)ring(at(13),row[12]);
  if(row[5]){
   const V end=at(6);
   if(row[10])bobber(end,row[11]);
   if(tipped)drawLine(eye-modelTile+cameraTail+right*tip[0]+up*tip[1]+front*tip[2],row[10]?end+V{0,0,.03f}:end,row[9]);
  }
 }
 fish();
}
}
