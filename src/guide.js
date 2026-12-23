import {silenceVoice,narrate,unlockVoice} from './sound.js'
const $=id=>document.getElementById(id)
const storageKey='prisma.guide.2026.1'
const coarse=()=>matchMedia('(pointer:coarse)').matches
function firstVisit(){
 try{return localStorage.getItem(storageKey)!=='seen'}catch{return true}
}
function markSeen(){try{localStorage.setItem(storageKey,'seen')}catch{}}
export function createGuide(fly,card){
 const panel=$('lumaGuide'),title=$('guideTitle'),line=$('guideMessage'),action=$('guideAction'),dismiss=$('guideDismiss'),voice=$('guideVoice')
 const greeting=card.incoming
 let enabled=firstVisit()||!!greeting,received=!!greeting,voiced=true,waiting=false,key=''
 voice.hidden=!(window.AudioContext||window.webkitAudioContext)
 function label(blocked=false){
  waiting=blocked
  const on=voiced&&!waiting
  voice.setAttribute('aria-pressed',String(on))
  voice.textContent=on?'Couper la voix':'Écouter Luma'
 }
 label()
 function stopVoice(){silenceVoice();label()}
 function speak(){if(voiced&&key&&!panel.hidden)narrate(key,label)}
 function interact(event){
  if(!waiting||panel.hidden||event.target.closest?.('button,input,select,textarea'))return
  if(event.type==='keydown'&&(event.repeat||event.ctrlKey||event.metaKey||event.altKey))return
  unlockVoice()
 }
 for(const name of ['pointerdown','pointerup','touchend','click','keydown']){
  document.addEventListener(name,interact,{capture:true,passive:true})
 }
 voice.onclick=()=>{
  if(waiting){unlockVoice();return}
  voiced=!voiced
  label()
  if(voiced)speak()
  else stopVoice()
 }
 function dismissGuide(){enabled=false;received=false;markSeen();stopVoice();panel.hidden=true;key=''}
 dismiss.onclick=dismissGuide
 $('guideAgain').onclick=()=>{
  enabled=true;received=false;key=''
  if($('openMenu').getAttribute('aria-expanded')==='true')$('openMenu').click()
 }
 if(greeting)$('receivedCard').hidden=false
 $('receivedCard').onclick=()=>{
  enabled=true;received=true;key=''
  if($('openMenu').getAttribute('aria-expanded')==='true')$('openMenu').click()
 }
 function showStage(id,heading,body,button,fn){
  panel.hidden=false
  if(key===id)return
  key=id;title.textContent=heading;line.textContent=body
  action.hidden=!button
  if(button){action.textContent=button;action.onclick=fn}
  panel.dataset.stage=id;line.scrollTop=panel.scrollTop=panel.firstElementChild.scrollTop=0
  markSeen();speak()
 }
 function pause(){
  if(!panel.hidden)stopVoice()
  panel.hidden=true;key=''
 }
 function update(phase){
  const s=fly.guideState()
  const wish=$('wish')
  if(!enabled||card.opened||document.body.classList.contains('quiet')||$('openMenu').getAttribute('aria-expanded')==='true'){pause();return}
  if(s.busy||s.discovering||s.rising||wish.classList.contains('visible')){received=false;pause();return}
  if(received&&greeting){
   const head=greeting.to?'Pour '+greeting.to:'Une carte pour toi'
   const text=(greeting.from?greeting.from+' t’offre cette expérience.\n':'')+(greeting.note||'Que la lumière de Noël t’accompagne.')
   showStage('received',head,text,'Découvrir avec Luma',()=>{stopVoice();received=false;key='';update(phase)})
   return
  }
  if(phase<1){
   showStage('formation','Bienvenue, moi c’est Luma.',''+(coarse()?'Glisse pour tourner. Pince pour zoomer.':'Glisse pour tourner. Utilise la molette pour zoomer.'),null)
  }else if(!s.given){
   if(!s.active){
    showStage('hidden','Retrouve-moi dans la scène.','Je connais le sort qui fera apparaître les trois cadeaux.','Faire apparaître Luma',()=>fly.showFairy())
   }else if(s.ready){
    showStage('cast','Un peu de magie ?',(coarse()?'Touche-moi':'Clique sur moi')+' pour révéler les trois cadeaux.','Enchanter',()=>fly.cast())
   }else pause()
  }else if(s.count<3){
   const left=3-s.count
   const heading=s.count===0?'Trois cadeaux t’attendent.':left===2?'Deux vœux à découvrir.':'Il reste un dernier vœu.'
   showStage('gift'+s.count,heading,(coarse()?'Touche':'Choisis')+' un coffret. Je l’ouvre pour toi.',null)
  }else if(s.complete){
   showStage('done','La magie continue.','Offre cette expérience à quelqu’un qui t’est cher.','Offrir la carte',card.open)
  }else pause()
 }
 function onModal(){if(!panel.hidden){pause()}}
 return {update,onModal,dismiss:dismissGuide}
}
