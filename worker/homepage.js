// The page at /homepage: how to play, with the latest notes from What's new.
// A control is written {controller|keyboard|touch}, as in public/lessons.js.
const attribute=text=>text.replaceAll('"','&quot;')
export function homepage(page,shell,count=6){
 const notes=[...shell.matchAll(/<article data-release="(\d+)">\s*<h3>([^<]*)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)].slice(0,count)
 const news='<ul class="news">'+notes.map(([,build,title,text])=>'<li><span>Build '+build+'</span><div><h3>'+title+'</h3><p>'+text+'</p></div></li>').join('')+'</ul>'
 return page.replace(/\{([^{}|\n]*)\|([^{}|\n]*)\|([^{}|\n]*)\}([.,]?)/g,(_,pad,keys,touch,stop)=>
  // Keep a full stop on the same line as its button.
  (stop?'<span class="stay">':'')+'<kbd'+(keys.includes('›')?' class="path"':'')+' data-pad="'+attribute(pad)+'" data-touch="'+attribute(touch)+'">'+keys+'</kbd>'+(stop?stop+'</span>':'')).replace('<!--releases-->',()=>news)
}
