// Precompute compact flight texture levels so phones never have to decode
// the original atlases. Surface geometry and collision maps stay full scale.
import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
await mkdir('public/compact',{recursive:true})
for(const [name,width,height] of [
 ['earth',2048,1024],['basin',2048,1366],['range',1024,1024],
 ['relief',1024,1024],['galaxy',1536,684],['vapor',768,768]
]){
 await sharp('public/'+name+'.webp').resize(width,height,{fit:'fill'})
  .webp({quality:91,smartSubsample:true}).toFile('public/compact/'+name+'.webp')
}
