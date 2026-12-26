// Packs the game for the live site. The files in public/ and source/shell.html
// stay as they are written: `npm run dev` and the tests use them directly.
//
// - The scripts of the shell keep their order and share one set of names, as
//   separate <script> tags do. They are only minified and joined.
// - Every packed file has its content in its address, so a browser may keep it
//   for good and a changed file is always fetched. `?v=` numbers play no part.
// - Older notes of What's new are left out of the page until someone asks.
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {zstdCompressSync} from 'node:zlib'
import {minifySync} from 'vite'
// Everything packed lives here. The Worker answers for what is gone (worker/packed.js).
export const FOLDER='build'
const NOTES=8,LEAST=600000,TRIES=3
const digest=data=>createHash('sha256').update(data).digest('hex')
const keepNames={function:true,class:true}
// Release a chunk at a file picked by its name, once it is large enough. A
// release that changes one file then leaves the other chunks as they were.
const cut=name=>parseInt(digest(name).slice(0,6),16)%3===0

export function pack(root){
 const read=file=>readFileSync(join(root,'public',file)),files=new Map()
 const add=(name,data)=>{files.set(name,Buffer.from(data));return name}
 // A picture, map or engine named with ?v= gets a folder named after its content.
 // Scripts stay out: workers load their neighbours by plain names.
 const assets=(text,up)=>text.replace(/(["'`(])(?:\.\/)?([\w/-]+\.(?!js\b|css\b)\w+)\?v=\d+/g,(all,open,file)=>{
  if(!existsSync(join(root,'public',file)))throw Error('No such file in public/: '+file)
  const data=read(file)
  return open+up+add(FOLDER+'/'+digest(data).slice(0,10)+'/'+file,data)
 })
 const minify=file=>{
  const {code,map,errors}=minifySync(file,read(file).toString(),{module:false,sourcemap:true,compress:{keepNames},mangle:{keepNames}})
  if(errors.length)throw Error(file+': '+errors[0].message)
  // An imported file is found from the script's own folder, all else from the page.
  return {map,code:assets(code,'./').replace(/\bimport\(([`'"])\.\//g,'import($1../')}
 }
 function script(name,list){
  // The first line keeps one file's 'use strict' from ruling its neighbours.
  let text=';\n',line=1
  const sections=[]
  for(const file of list){
   const {code,map}=minify(file)
   sections.push({offset:{line,column:0},map:{version:3,names:map.names,mappings:map.mappings,sources:['../'+file]}})
   text+=code+'\n;\n';line+=code.split('\n').length+1
  }
  const path=FOLDER+'/'+name+'.'+digest(text).slice(0,10)+'.js'
  add(path+'.map',JSON.stringify({version:3,sections}))
  add(path,text+'//# sourceMappingURL='+path.split('/').pop()+'.map\n')
  return path
 }
 let page=readFileSync(join(root,'source/shell.html'),'utf8')
 // Styles, joined in their order.
 const styles=[]
 page=page.replace(/<link rel="stylesheet" href="\.\/([^"?]+)[^"]*">\n?/g,(all,file)=>{styles.push(file);return styles.length===1?'<!--styles-->\n':''})
 const css=assets(styles.map(file=>read(file).toString()).join('\n'),'../').replace(/url\((["']?)(?!["']|\.\.\/|data:|https?:|#|\/)(?:\.\/)?/g,'url($1../')
 const sheet=add(FOLDER+'/game.'+digest(css).slice(0,10)+'.css',css)
 // Scripts that stand next to each other, in the order of the page.
 const own=/<script src="\.\/([^"?]+)[^"]*"(?: onerror="[^"]*")?><\/script>/g,names=text=>[...text.matchAll(own)].map(m=>m[1])
 const [before,,inside,after]=/^([\s\S]*)(<template id="gameFiles">)([\s\S]*?)<\/template>([\s\S]*)$/.exec(page)?.slice(1)??[]
 if(after===undefined)throw Error('source/shell.html needs a <template id="gameFiles">')
 const plain=(before+inside+after).match(/<script\b/g).length,known=names(page).length
 if(plain!==known)throw Error('A script tag in source/shell.html has a form that '+import.meta.url.split('/').pop()+' does not know')
 const chunks=[];let list=[],size=0
 for(const file of names(inside)){
  list.push(file);size+=read(file).length
  if(size>=LEAST&&cut(file)){chunks.push(list);list=[];size=0}
 }
 if(list.length)chunks.push(list)
 const game=chunks.map(list=>script('game-'+list[0].replace(/\.js$/,''),list))
 // Loads the page again when a file is not there yet: for about a minute after
 // a release, servers with the old and the new files answer in turn.
 const again="globalThis.lateFiles=()=>{let n=9;try{n=+sessionStorage.getItem('late')||0;sessionStorage.setItem('late',n+1)}catch{}if(n>="+TRIES+")return false;setTimeout(()=>location.reload(),2500*(n+1));return true};document.addEventListener('perigeeready',()=>{try{sessionStorage.removeItem('late')}catch{}})"
 const lost="if(!lateFiles()){document.getElementById('phase').textContent='World loader unavailable';const b=document.getElementById('retry');b.hidden=false;b.onclick=()=>location.reload()}"
 let first=true
 const head=before.replace(own,()=>{
  if(!first)return ''
  first=false
  // Small, and the page waits for it, so it comes along with the page.
  return '<script>'+again+'</script><script>'+names(before).map(file=>minify(file).code).join('\n;\n').replaceAll('</script','<\\/script')+'</script>'
 })
 const last=script('start',names(after))
 let ended=false
 const tail=after.replace(own,()=>{
  if(ended)return ''
  ended=true;return '<script src="./'+last+'" onerror="'+lost+'"></script>'
 })
 page=head+'<template id="gameFiles">\n'+game.map(path=>'<script src="./'+path+'"></script>').join('\n')+'\n</template>'+tail
 // Ask for everything at once. The scripts used to wait for the saved world.
 page=page.replace('<!--styles-->',()=>'<link rel="stylesheet" href="./'+sheet+'">\n'+[last,...game].map(path=>'<link rel="preload" as="script" href="./'+path+'">').join('\n'))
 page=assets(page,'./')
 // The newest notes stay in the page: /homepage and the build number read them.
 const notes=[...page.matchAll(/[ \t]*<article data-release="\d+">[\s\S]*?<\/article>\n?/g)]
 if(notes.length>NOTES){
  const from=notes[NOTES].index,to=notes.at(-1).index+notes.at(-1)[0].length,older=page.slice(from,to)
  if(older.replace(/<article data-release="\d+">[\s\S]*?<\/article>/g,'').trim())throw Error('Something other than release notes stands between the release notes')
  const path=add(FOLDER+'/notes.'+digest(older).slice(0,10)+'.html',older)
  page=page.slice(0,from)+'  <p id="olderNotes" data-from="./'+path+'">Loading older notes…</p>\n'+page.slice(to)
 }
 return {page,files}
}

export function clientBundle(){
 let root,command,packed
 return {
  name:'client-bundle',enforce:'pre',
  configResolved(config){root=config.root;command=config.command},
  load(id){
   if(command!=='build'||id.replaceAll('\\','/')!==resolve(root,'source/shell.html').replaceAll('\\','/')+'?raw')return
   packed??=pack(root)
   return 'export default '+JSON.stringify(packed.page)
  },
  // Vite clears and fills dist/client in between, so the last call counts.
  closeBundle:{order:'post',sequential:true,handler(){
   const client=resolve(root,'dist/client')
   if(command!=='build'||!packed||!existsSync(client))return
   rmSync(join(client,FOLDER),{recursive:true,force:true})
   for(const [path,data] of packed.files){
    mkdirSync(dirname(join(client,path)),{recursive:true});writeFileSync(join(client,path),data)
   }
   const headers=join(client,'_headers'),rule='/'+FOLDER+'/*\n  Cache-Control: public, max-age=31536000, immutable\n'+
    // Cloudflare compresses by the type of a file, and never a plain .bin. The
    // ship's mesh shrinks to a seventh. fetch() hands over the same bytes.
    [...packed.files].filter(([path,data])=>path.endsWith('.bin')&&zstdCompressSync(data).length<.8*data.length).map(([path])=>'/'+path+'\n  ! Content-Type\n  Content-Type: text/plain\n').join('')
   const now=existsSync(headers)?readFileSync(headers,'utf8'):''
   if(!now.includes(rule))writeFileSync(headers,now+(now&&!now.endsWith('\n')?'\n':'')+rule)
  }},
 }
}
