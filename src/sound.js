import spiralURL from './spirale.mp3'
import voiceURL from './luma-fr.mp3'
import spellURL from './magie.mp3'

// Repères des prises françaises, en secondes. Le navigateur ne lit jamais
// le contenu privé des cartes à l’aide d’un service de synthèse vocale.
const lines={formation:[.08,7.73],cast:[8.39,13.7],gift0:[14.37,18.79],gift1:[19.37,22.23],
 gift2:[22.81,25.83],done:[26.51,32.7],received:[33.56,38.48],hidden:[39.24,43.73]}
const cues={charge:[0,1.86],impact:[2.40,4.42],star:[5.16,8.84]}
const Context=window.AudioContext||window.webkitAudioContext
let ctx,fxBuffer,voiceBuffer,enabled=true,current=null,epoch=0,fxEpoch=0
const playing=new Set(),talking=new Set()
function wake(){
 if(!Context)return
 if(!ctx)ctx=new Context()
 if(ctx.state!=='running')ctx.resume().catch(()=>{})
 return ctx
}
function decode(url){
 const bytes=Uint8Array.from(atob(url.slice(url.indexOf(',')+1)),x=>x.charCodeAt(0))
 return ctx.decodeAudioData(bytes.buffer)
}
function play(buffer,[from,to],level,rate=1,delay=0){
 const source=ctx.createBufferSource(),gain=ctx.createGain()
 source.buffer=buffer;source.playbackRate.value=rate
 source.connect(gain).connect(ctx.destination)
 const start=ctx.currentTime+delay,end=start+(to-from)/rate
 gain.gain.setValueAtTime(0,start)
 gain.gain.linearRampToValueAtTime(level,start+.009)
 gain.gain.setValueAtTime(level,end-.06)
 gain.gain.linearRampToValueAtTime(0,end)
 const entry={source,gain,end}
 source.onended=()=>{playing.delete(entry);talking.delete(entry);if(current===entry)current=null;source.disconnect();gain.disconnect()}
 source.start(start,from,to-from)
 return entry
}
function fade(entry){
 const now=ctx.currentTime,volume=entry.gain.gain
 volume.cancelScheduledValues(now);volume.setTargetAtTime(0,now,.012)
 entry.source.stop(now+.06)
}
// Une seule réplique en attente si le navigateur exige un geste.
let pending=null
function flushVoice(){
 if(!pending||ctx.state!=='running')return
 const start=pending
 pending=null
 start()
}
export function unlockVoice(){
 if(pending&&ctx)ctx.resume().then(flushVoice).catch(()=>{})
}
export function silenceVoice(){
 pending=null
 epoch++
 for(const entry of talking)fade(entry)
 talking.clear();current=null
}
export function narrate(id,waiting){
 if(!lines[id]||!Context)return
 const ticket=++epoch
 pending=null
 try{
  if(!ctx){
   ctx=new Context()
  }
  ctx.addEventListener('statechange',flushVoice)
  pending=async()=>{
   waiting(false)
   try{
    voiceBuffer??=decode(voiceURL)
    const buffer=await voiceBuffer
    if(ticket!==epoch)return
    const delay=current?Math.max(0,current.end-ctx.currentTime)+.06:0
    current=play(buffer,lines[id],.9,1,delay)
    talking.add(current)
   }catch{document.getElementById('guideVoice').hidden=true}
  }
  if(ctx.state==='running')flushVoice()
  else{waiting(true);unlockVoice()}
 }catch{document.getElementById('guideVoice').hidden=true}
}
// La position de la spirale est l’horloge de l’effet, y compris après
// une interruption de navigation ou une autorisation audio tardive.
let track,clip,spiral=null,forming=false,position=0,paused=false
function stopSpiral(){
 if(spiral){fade(spiral);playing.delete(spiral);spiral=null}
}
function startSpiral(){
 if(!forming||paused||!enabled||document.hidden||ctx?.state!=='running'||!clip||spiral)return
 spiral=play(clip,[position,clip.duration],1)
 spiral.origin=spiral.end-clip.duration
 playing.add(spiral)
}
export function unlockSpiral(){
 if(!enabled||!Context)return
 try{
  if(!ctx)ctx=new Context()
  if(ctx.state!=='running')ctx.resume().catch(()=>{})
  track??=decode(spiralURL).then(buffer=>{clip=buffer}).catch(()=>{track=null})
 }catch{/* L’animation reste accessible sans audio. */}
}
export function followSpiral(seconds,hold){
 const first=!forming
 forming=true;position=seconds;paused=hold
 if(!enabled||!Context)return
 if(first)unlockSpiral()
 if(paused||document.hidden){stopSpiral();return}
 if(spiral&&Math.abs(ctx.currentTime-spiral.origin-position)>.24)stopSpiral()
 startSpiral()
}
export function finishSpiral(){
 // Laisser s’éteindre le carillon quand l’étoile est entièrement dessinée.
 forming=false;spiral=null
}

export function silenceMagic(){
 spiral=null
 fxEpoch++
 for(const entry of playing)fade(entry)
 playing.clear()
}
export async function magicSound(id,rate=1,level=.82){
 if(!enabled||!wake())return
 const ticket=fxEpoch
 try{
  fxBuffer??=decode(spellURL)
  const buffer=await fxBuffer
  if(ticket===fxEpoch&&enabled)playing.add(play(buffer,cues[id],level,rate))
 }catch{console.warn('Lecture du bruitage indisponible.')}
}
export function setupSound(){
 const toggle=document.getElementById('sound'),voice=document.getElementById('guideVoice')
 if(!Context){toggle.hidden=voice.hidden=true;return}
 // Sur les visites suivantes, le guide ne s’affiche plus. La scène
 // peut donc déverrouiller le son indépendamment de la voix.
 function interact(e){
  if(forming&&enabled&&ctx?.state!=='running'&&!e.target.closest?.('button,select,textarea,input'))unlockSpiral()
 }
 for(const name of ['pointerdown','pointerup','touchend','click','keydown']){
  document.addEventListener(name,interact,{capture:true,passive:true})
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSpiral()})
 function label(){
  toggle.textContent=enabled?'Sorts ♪':'Sorts ×'
  toggle.setAttribute('aria-pressed',String(enabled))
  toggle.title=toggle.ariaLabel=enabled?'Couper les sons magiques':'Activer les sons magiques'
 }
 toggle.onclick=()=>{enabled=!enabled;if(!enabled)silenceMagic();else if(forming)unlockSpiral();else wake();label()}
 label()
}
