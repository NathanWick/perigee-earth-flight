// Inside nature::minds. How fast each kind walks and runs. The numbers are
// `walk` and `run` in its record (docs/casts.md), in metres a second. minds.h says
// when an animal walks, trots or runs, and asks here how fast that is.
namespace gaits {
// How many times faster than it would a kind goes, set in God mode. All its
// movement is hurried, starting, turning and stopping too, so it still gets
// where it wants to. 1 is natural.
float haste[lives::roster];
float hurry(int t){return t>=0&&t<lives::roster&&haste[t]>0?haste[t]:1;}
API(wildHaste) float setHaste(int t,float v){
 if(t<0||t>=lives::roster)return 0;
 if(v>0)haste[t]=mn(20,mx(.1f,v));
 return hurry(t);
}
// Young and small ones have shorter legs than the kind's own size.
float legs(int t,float k){return mn(1.12f,mx(.55f,root(k/mx(.05f,all[t].scale))));}
bool rated(int t){return t>=0&&t<lives::roster&&all[t].walk>0;}
// An easy walk. Each one has its own pace, a third above or below its kind's.
float walk(const Agent &o,int t,float k){
 const float bold=rand1(o.id+79);
 if(rated(t))return all[t].walk*(.72f+.56f*bold)*legs(t,k);
 if(flies(t))return k>.35f?3.3f:1.05f;
 return (.57f+.57f*bold)*mn(1.7f,mx(.32f,k))+.24f;
}
// The fastest a kind ever goes. A world's own rules come first.
float best(int t,float k){
 if(t>=0&&t<lives::roster&&lives::dash[t]>0)return lives::dash[t];
 return rated(t)?all[t].run*legs(t,k):mn(5.25f,1.2f+k*3.25f);
}
// In a hurry, but not for its life.
float run(int t,float k,float stroll){return flies(t)&&!rated(t)?stroll*2.1f:mx(stroll,.72f*best(t,k));}
// Between the two: a trot, for a longer way or in high spirits.
float trot(float stroll,float run){return root(stroll*run);}
}
