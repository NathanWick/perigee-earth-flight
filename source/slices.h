// A long calculation that can pause between two steps and go on in a later
// frame. `Task` is a coroutine: `co_await breath()` offers a pause there. When
// nobody asked for pauses it runs straight through, so one piece of code
// serves both a frame's budget and a caller that needs the answer now.
// This is the small part of <coroutine> it takes, as the engine is built
// without a C++ library.
namespace std {
template<class R,class...> struct coroutine_traits{using promise_type=typename R::promise_type;};
template<class P=void> struct coroutine_handle;
template<> struct coroutine_handle<void>{
 void *at=nullptr;
 static coroutine_handle from_address(void *p){coroutine_handle h;h.at=p;return h;}
 void *address()const{return at;}
 void resume()const{__builtin_coro_resume(at);}
 void destroy()const{__builtin_coro_destroy(at);}
 bool done()const{return __builtin_coro_done(at);}
};
template<class P> struct coroutine_handle:coroutine_handle<>{
 static coroutine_handle from_address(void *p){coroutine_handle h;h.at=p;return h;}
 static coroutine_handle from_promise(P &p){return from_address(__builtin_coro_promise(&p,alignof(P),true));}
 P &promise()const{return *static_cast<P*>(__builtin_coro_promise(at,alignof(P),false));}
};
}
namespace slices {
// Calls nest, so their frames are given back in the opposite order. Big
// arrays do not belong in them: make those static.
alignas(16) char frames[65536];
int depth;
bool pausing;      // may the running task stop here?
bool rested;       // it just did
constinit std::coroutine_handle<> leaf={}; // where to go on after a pause
struct Always{bool await_ready(){return false;}void await_suspend(std::coroutine_handle<>){}void await_resume(){}};
struct Never{bool await_ready(){return true;}void await_suspend(std::coroutine_handle<>){}void await_resume(){}};
struct Breath{
 bool await_ready(){return !pausing;}
 void await_suspend(std::coroutine_handle<> h){leaf=h;rested=true;}
 void await_resume(){}
};
inline Breath breath(){return {};}
struct PromiseBase{
 std::coroutine_handle<> caller;
 void *operator new(__SIZE_TYPE__ n){
  n=(n+15)/16*16;
  if(depth+n>sizeof frames)__builtin_trap();
  void *p=frames+depth;depth+=int(n);return p;
 }
 void operator delete(void *p,__SIZE_TYPE__){depth=int(static_cast<char*>(p)-frames);}
 Always initial_suspend(){return {};}
 // Whoever waited goes on at once, in the same slice.
 struct Return{
  bool await_ready()noexcept{return false;}
  template<class P> void await_suspend(std::coroutine_handle<P> h)noexcept{leaf=h.promise().caller;}
  void await_resume()noexcept{}
 };
 Return final_suspend()noexcept{return {};}
 void unhandled_exception(){}
};
template<class T> struct Slot{T value;void return_value(T v){value=v;}};
template<> struct Slot<void>{void return_void(){}};
template<class T=void> struct Task{
 struct promise_type:PromiseBase,Slot<T>{
  Task get_return_object(){return Task{std::coroutine_handle<promise_type>::from_promise(*this)};}
 };
 std::coroutine_handle<promise_type> h;
 Task(){}
 explicit Task(std::coroutine_handle<promise_type> q):h(q){}
 Task(const Task&)=delete;
 Task(Task &&o):h(o.h){o.h.at=nullptr;}
 ~Task(){if(h.at)h.destroy();}
 bool await_ready(){return false;}
 void await_suspend(std::coroutine_handle<> from){h.promise().caller=from;leaf=h;}
 T await_resume(){if constexpr(!__is_same(T,void))return h.promise().value;}
};
// One task that outlives the call that began it. Without a destructor, which
// a global may not have here.
struct Job{
 std::coroutine_handle<> h;
 void begin(Task<> &&t){drop();leaf=h=t.h;t.h.at=nullptr;}
 void drop(){if(h.at)h.destroy();h.at=nullptr;}
};
// Go on to the next pause, or with pause=false to the end. True once done.
inline bool run(bool pause){
 pausing=pause;rested=false;
 while(leaf.at&&!rested)leaf.resume();
 return !leaf.at;
}
}
