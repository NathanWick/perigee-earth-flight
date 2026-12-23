// The newest note in What's new is the release number, for players and for
// the new-version notice. Every script or style stamped for a release needs a
// note with that number at the top.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
export function changelogProblem(html){
 const releases=[...html.matchAll(/<article data-release="(\d+)">([\s\S]*?)<\/article>/g)].map(([,v,body])=>[Number(v),body])
 const stamp=Math.max(0,...[...html.matchAll(/(?:src|href)="\.\/[^"?]+\?v=(\d+)"/g)].map(m=>Number(m[1])))
 if(!releases.length)return 'What’s new has no entries.'
 if(releases[0][0]<stamp)return 'Files are stamped v'+stamp+' but the newest entry in What’s new is '+releases[0][0]+'. Add <article data-release="'+stamp+'"> at the top, or open games will not hear about this build.'
 const bad=releases.find(([v,body],i)=>!body.includes('<p>')||i&&v>=releases[i-1][0])
 return bad?'What’s new entry '+bad[0]+' is empty or out of order.':''
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const problem=changelogProblem(readFileSync(new URL('../source/shell.html',import.meta.url),'utf8'))
 if(problem)console.warn('Release notes need attention. '+problem)
}
