// The shell's game bundle number doubles as the release number. Keep the
// newest player-facing note first in the pause menu when shipping features.
import {readFileSync} from 'node:fs'
const html=readFileSync(new URL('../source/shell.html',import.meta.url),'utf8')
const version=Number(html.match(/flight\.js\?v=(\d+)/)?.[1])
const releases=[...html.matchAll(/<article data-release="(\d+)">([\s\S]*?)<\/article>/g)]
if(!version||Number(releases[0]?.[1])!==version||releases.some(([,v,body],i)=>!body.includes('<p>')||i&&Number(v)>=Number(releases[i-1][1])))
 console.warn('Release notes need attention. Add a brief entry for v'+version+' at the top of What’s new in source/shell.html.')
