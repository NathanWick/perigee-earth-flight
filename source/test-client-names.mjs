// The scripts of the page share one set of names. This reads them together, in
// the order of source/shell.html, as TypeScript sees plain JavaScript, and
// fails for a name nothing defines, one that is defined twice and a new value
// for a constant. No types are asked for.
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync as read,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import ts from 'typescript'
const shell=read('source/shell.html','utf8'),files=[...shell.matchAll(/<script src="\.\/([^"?]+)/g)].map(m=>m[1])
assert.equal(new Set(files).size,files.length,'a script stands in the page twice: '+files.filter((f,i)=>files.indexOf(f)!==i))
assert(files.length>200)
// Names that a file puts on globalThis itself, and the library with its own build.
const given=new Set(['Astronomy'])
for(const file of readdirSync('public').filter(f=>f.endsWith('.js')))for(const m of read('public/'+file,'utf8').matchAll(/\b(?:globalThis|window)\.(\w+)\s*(?:\?\?)?=(?!=)/g))given.add(m[1])
export function faults(paths,known=given){
 const program=ts.createProgram(paths,{allowJs:true,checkJs:true,noEmit:true,strict:false,types:[],target:ts.ScriptTarget.ESNext,
  moduleDetection:ts.ModuleDetectionKind.Legacy,lib:['lib.esnext.d.ts','lib.dom.d.ts','lib.dom.iterable.d.ts']})
 // 2304, 2552 no such name; 2300, 2451 twice; 2588 constant.
 const watched=new Set([2304,2552,2300,2451,2588])
 return program.getSourceFiles().filter(f=>!f.isDeclarationFile).flatMap(f=>[...program.getSyntacticDiagnostics(f),...program.getSemanticDiagnostics(f)])
  .filter(d=>d.category===ts.DiagnosticCategory.Error&&(watched.has(d.code)||d.code<2000&&![1117,1313,1323].includes(d.code)))
  .map(d=>({text:ts.flattenDiagnosticMessageText(d.messageText,' '),at:d.file.fileName.split('/').pop()+':'+(d.file.getLineAndCharacterOfPosition(d.start).line+1),guarded:d.file.text}))
  // A part that may be missing is asked for with typeof first.
  .filter(d=>{const name=/Cannot find name '(\w+)'/.exec(d.text)?.[1];return !name||!known.has(name)&&!d.guarded.includes('typeof '+name)}).map(d=>d.at+' '+d.text)
}
const found=faults(files.filter(f=>f!=='astronomy.min.js').map(f=>resolve('public',f)))
assert.deepEqual(found,[],'\n'+found.join('\n'))
// The check itself: each kind of fault is seen, and a guarded name is not one.
const box=mkdtempSync(join(tmpdir(),'names-')),put=(name,text)=>{writeFileSync(join(box,name),text);return join(box,name)}
const seen=faults([put('a.js','if(typeof absent!=="undefined")absent()\nmissing()\n'),put('b.js','const later=1\nlet twice\nlater=2\n'),put('c.js','let twice\n')],new Set())
rmSync(box,{recursive:true})
for(const text of ["'missing'","'twice'",'constant'])assert(seen.some(v=>v.includes(text)),text+' in '+seen)
assert(!seen.some(v=>v.includes('absent')))
console.log('Names shared by '+files.length+' scripts passed')
