// Inside nature::minds. A kind of animal whose record was changed while the
// game runs. public/animal-kinds.js works out the numbers with the same code as
// the build and writes them here in this order, prey as one bit for each kind.
// Homes, group sizes and bodies stay: saves and drawings go by them.
struct Given{float numbers[64];U prey[8];} given;
static_assert(sizeof(lives::all->prey)<=sizeof(given.prey));
API(givenKind) Given* givenKind(){return &given;}
// 1 if anything differs from before.
API(takeKind) int takeKind(int t){
 if(t<0||t>=lives::roster)return 0;
 const float *n=given.numbers;int news=0;
 const auto put=[&](auto &to){const auto v=decltype(+to)(*n++);news|=to!=v;to=v;};
 const auto word=[&](auto &to){const int v=int(*n++);news|=int(to)!=v;to=static_cast<__remove_reference_t(decltype(to))>(v);};
 auto &p=lives::all[t];auto &w=p.wings;auto &r=natures::rows[t];
 word(p.food);word(p.active);word(p.response);word(p.escape);word(p.territorial);
 put(p.play);put(p.watch);put(p.team);put(p.sexes.kg);put(p.wary);word(p.menu);
 put(p.fierce);put(p.trust);put(p.walk);put(p.run);
 put(w.low);put(w.high);put(w.pace);put(w.loop);put(w.aloft);put(w.rest);word(w.style);
 for(auto &d:r.drives){put(d[0]);put(d[1]);}
 put(r.hours[0]);put(r.hours[1]);
 for(auto &d:r.nature){put(d[0]);put(d[1]);}
 for(U i=0;i<sizeof(p.prey)/sizeof(*p.prey);i++){news|=p.prey[i]!=given.prey[i];p.prey[i]=given.prey[i];}
 return news;
}
