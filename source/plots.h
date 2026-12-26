// Rectangles of land by who has them, for what somebody carried off and put
// down. Whoever asks about a point meets only the few that lie over it, so a
// world may keep many. Each is at most a city block wide.
template<int most> struct Plots {
 static constexpr int buckets=256,spread=9;
 static constexpr float cell=64;
 struct Link {short who,next;} link[most*spread+1];
 short head[buckets];int size;
 static int slot(int i,int j){return hash(U(i)*73856093u^U(j)*19349663u)&(buckets-1);}
 void clear(){memset(head,0,sizeof head);size=0;}
 void add(int who,float x0,float y0,float x1,float y1){
  for(int i=fl(x0/cell);i<=fl(x1/cell);i++)for(int j=fl(y0/cell);j<=fl(y1/cell);j++){
   if(size>=most*spread)return;
   auto &h=head[slot(i,j)];
   if(h&&link[h].who==who)continue; // two cells of its own in one bucket
   link[++size]={short(who),h};h=short(size);
  }
 }
 template<class F> void at(float x,float y,F f)const{
  if(size)for(int k=head[slot(fl(x/cell),fl(y/cell))];k;k=link[k].next)f(link[k].who);
 }
};
