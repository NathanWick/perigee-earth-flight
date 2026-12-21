// Offline authoring only. Preview prompts with no arguments. An explicit
// --generate and an ElevenLabs account with credits are needed for synthesis.
import {mkdir,writeFile,readFile,rename} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
const dir=fileURLToPath(new URL('../public/audio/',import.meta.url))
const library={
 joint:[.6,'small hardwood mortise clicking snugly into a timber post'],
 spark:[.52,'two tiny soft campfire crackles from a resinous pine log'],
 touchdown:[1.5,'heavy landing struts compress, pneumatic release and a soft gritty thud'],
 splash:[.85,'one running boot splashes into a shallow stream, droplets falling'],
 stroke:[1.1,'single smooth swimming stroke through calm fresh water'],
 snow:[.63,'one boot softly crunches fresh snow'],
 sand:[.56,'one boot presses and slides through loose dry sand'],
 earth:[.56,'single hiking boot footstep on a grassy dirt path'],
 plank:[.48,'one boot on hollow wooden floorboards with a faint creak'],
 rock:[.52,'single rubber sole landing on gritty stone'],
 drip:[.93,'one water droplet falls into a still pool, little plink'],
 sling:[.51,'leather slingshot snaps and pebble zips away'],
 swing:[.39,'axe head swishes through air, soft cloth rustle'],
 chop:[.69,'heavy sharp axe bites into a solid pine trunk, wood chips scatter'],
 crack:[1.2,'wood fibers splitting then a sharp branch break'],
 timber:[2.4,'heavy pine tree lands on forest floor with leaves shaking and a low thump'],
 pickup:[.49,'wooden handle picked up with a leather glove'],
 stone:[.5,'tiny loose pebbles scattering across stone'],
 land:[.65,'a pair of boots land heavily on firm soil with a subtle gear rattle'],
 rifle:[1.05,'single futuristic sporting rifle shot, weighty low crack, short soft tail'],
 bolt:[.34,'single smooth sliding mechanical rifle bolt pulled back'],
 latch:[.31,'single metallic rifle bolt snaps back into place with a muted click']
}
const selected=process.argv.slice(2).filter(k=>!k.startsWith('--'))
const kinds=selected.length?selected:Object.keys(library)
for(const k of kinds)if(!Object.hasOwn(library,k))throw Error('Unknown sound: '+k)
if(!process.argv.includes('--generate')){
 for(const k of kinds)console.log(k,...library[k])
 process.exit(0)
}
const key=process.env.ELEVENLABS_API_KEY
if(!key)throw Error('Set ELEVENLABS_API_KEY for the authoring process only.')
await mkdir(dir,{recursive:true})
const file=dir+'clips.js'
let clips=JSON.parse((await readFile(file,'utf8')).split('=')[1].trim())
for(const k of kinds){
 if(clips[k]&&!process.argv.includes('--replace'))continue
 const [duration_seconds,description]=library[k]
 const res=await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128',{
  method:'POST',headers:{'xi-api-key':key,'Content-Type':'application/json'},
  body:JSON.stringify({model_id:'eleven_text_to_sound_v2',duration_seconds,loop:false,
   text:'Close realistic game foley, immediate onset, dry and isolated, '+description+'. No voices, background, reverb or music.'})
 })
 if(!res.ok||!res.headers.get('content-type')?.startsWith('audio/'))throw Error(k+' failed ('+res.status+')')
 const data=new Uint8Array(await res.arrayBuffer())
 if(data.length<512)throw Error('Incomplete clip for '+k)
 await writeFile(dir+k+'.mp3.tmp',data)
 await rename(dir+k+'.mp3.tmp',dir+k+'.mp3')
 clips[k]=Date.now()
 await writeFile(file+'.tmp','globalThis.fieldClips='+JSON.stringify(clips)+'\n')
 await rename(file+'.tmp',file)
 console.log('Saved',k)
}
