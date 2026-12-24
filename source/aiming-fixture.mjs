// For tests that load one game file by itself: public/aiming.js to put in front
// of it, and the stumps that the player could aim at.
import {readFileSync} from 'node:fs'
export const aimingCode=readFileSync(new URL('../public/aiming.js',import.meta.url),'utf8').replace('globalThis.aiming=','const aiming=')+'\n'
export function stumpNear(m,x,y,feet){
 const v=new Float32Array(m.memory.buffer,m.woodNear(x,y,feet,0),769)
 for(let k=0;k<v[0];k++)if(v[1+16*k])return v.slice(1+16*k,17+16*k)
}
