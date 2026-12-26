// An Apple graphics chip stops working out the neighbours of a pixel after a
// `discard`, or behind a skipped `||`. Whatever is taken from them
// (dFdx, dFdy, fwidth, and a texture read without a level) is noise there:
// twigs and leaves fall apart into specks. No other browser shows it, so this
// check reads the shaders instead: nothing may ask for neighbours once the
// first discard has been passed. Of the textures only those with smaller copies
// count, they are listed in ASK (t is for the examples below).
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'

const root=new URL('../public/',import.meta.url),ASK=/\b(dFdx|dFdy|fwidth|texture\s*\(\s*(?:leaves|cards|barks|crowns|letters|t)\b)/
// The body that starts at the brace at `from`.
const body=(text,from)=>{let n=0;for(let i=from;i<text.length;i++){if(text[i]==='{')n++;else if(text[i]==='}'&&!--n)return text.slice(from,i+1)}return text.slice(from)}
const plain=text=>text.replace(/\/\/[^\n]*/g,'')

export function late(file,text){
 const source=plain(text),helpers=new Set,found=[]
 for(const m of source.matchAll(/\b(?:void|float|int|bool|vec[234]|mat[234])\s+(\w+)\s*\([^(){};]*\)\s*\{/g))
  if(m[1]!=='main'&&ASK.test(body(source,m.index+m[0].length-1)))helpers.add(m[1])
 const call=helpers.size?RegExp(`\\b(${[...helpers].join('|')})\\s*\\(`):null
 for(const m of source.matchAll(/void main\(\)\s*\{/g)){
  const text=body(source,m.index+m[0].length-1),at=text.indexOf('discard')
  // The statement of the discard itself: its condition is fine, an "or" in it is not.
  if(at<0)continue
  const start=Math.max(text.lastIndexOf(';',at),text.lastIndexOf('{',at),text.lastIndexOf('}',at)),test=text.slice(start+1,at),rest=text.slice(at)
  for(const part of [test.slice(Math.max(0,test.search(/\|\|/))||test.length),rest]){
   const hit=part.match(ASK)||call&&part.match(call)
   if(hit){found.push(`${file}: ${hit[1]} after a discard, near "${part.slice(Math.max(0,hit.index-30),hit.index+60).replace(/\s+/g,' ')}"`);break}
  }
 }
 return found
}

if(process.argv[1]===new URL(import.meta.url).pathname){
 // The check itself must see both forms of the mistake.
 assert.equal(late('a','void main(){if(x)discard;float f=fwidth(u);}').length,1)
 assert.equal(late('b','void main(){if(a<.4||texture(t,uv).a<.1)discard;}').length,1)
 assert.equal(late('c','float line(float x){return fwidth(x);}void main(){if(x)discard;y=line(u);}').length,1)
 assert.equal(late('d','void main(){float keep=min(texture(t,uv).a-.42,fwidth(u));if(keep<0.)discard;}').length,0)
 // Only at the rim of a hole in the ground or in a wall, where nothing thin is drawn.
 const known=new Set(['alpine.js','metro.js'])
 const all=readdirSync(root).filter(f=>f.endsWith('.js')&&!known.has(f)).flatMap(f=>late(f,readFileSync(new URL(f,root),'utf8')))
 console.log(all.join('\n')||'Every shader asks for neighbouring pixels before its first discard.')
 assert.equal(all.length,0,'neighbouring pixels asked for after a discard')
}
