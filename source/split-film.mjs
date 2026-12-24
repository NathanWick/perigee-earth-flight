// Cut a trailer into parts that fit Cloudflare's limit for one static file,
// and write the list worker/film.js joins them from.
import {readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import films from '../worker/film-parts.js'
const [,,name,source]=process.argv,folder='public/home/',limit=20*1024*1024
if(!/^[a-z]+$/.test(name||'')||!source)throw Error('Use: node source/split-film.mjs events film.mp4')
const film=readFileSync(source),count=Math.ceil(film.length/limit),parts=[]
for(const old of readdirSync(folder))if(old.startsWith(name+'-')&&/^[a-z]+-\d+\.part$/.test(old))rmSync(folder+old)
for(let i=0;i<count;i++){
 const piece=film.subarray(i*limit,(i+1)*limit),path='/home/'+name+'-'+(i+1)+'.part'
 writeFileSync('public'+path,piece);parts.push({path,size:piece.length})
}
films[name]=parts
writeFileSync('worker/film-parts.js','// Written by source/split-film.mjs. Each film plays at /home/<name>.mp4.\nexport default '+JSON.stringify(films,null,1)+'\n')
console.log(count+' parts, '+(film.length/1048576).toFixed(1)+' MB')
