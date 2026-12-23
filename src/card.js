// Carte autonome et lien de vœux. Les champs personnalisés restent dans le
// fragment de l’URL ou dans le fichier HTML offert, sans service de collecte.
const $=id=>document.getElementById(id)
const clean=(s,n)=>String(s||'').trim().slice(0,n)
const standard='Que la paix, la lumière et l’amour t’accompagnent en cette fin d’année.'
const names={to:48,from:48,note:240}
function parse(value){
 const p=new URLSearchParams(value)
 if(p.get('carte')!=='1')return null
 const result={}
 for(const k in names)result[k]=clean(p.get(k),names[k])
 return result
}
function serialize(data){
 const p=new URLSearchParams({carte:'1'})
 for(const k in names)if(data[k])p.set(k,data[k])
 return p.toString()
}
function incoming(){
 const url=parse(location.hash.slice(1))
 if(url)return url
 try{return parse(decodeURIComponent(document.documentElement.dataset.card||''))}catch{return null}
}
// Capturer le document avant l’initialisation de Three.js et du guide.
// Un fichier autonome peut ainsi être offert même sans hébergement.
const template='<!doctype html>\n'+document.documentElement.outerHTML
export function createCard(){
 const dialog=$('cardDialog'),fields={to:$('cardTo'),from:$('cardFrom'),note:$('cardNote')}
 const address=$('cardUrl'),status=$('cardStatus')
 const hosted=/^https?:$/.test(location.protocol)&&!['localhost','127.0.0.1','[::1]'].includes(location.hostname)
 let lastFocus=null
 function data(){
  const out={}
  for(const k in names)out[k]=clean(fields[k].value,names[k])
  return out
 }
 function addressOf(d){
  const url=new URL(location.href)
  url.hash=serialize(d)
  return url.href
 }
 function message(d){
  return [d.to?'Pour '+d.to:'Joyeux Noël !',d.note||standard,d.from?'— '+d.from:'','Je t’offre les trois vœux de Luma dans PRISMA.'].filter(Boolean).join('\n')
 }
 function render(){
  const d=data()
  $('previewTo').textContent=d.to?'Pour '+d.to:'Joyeux Noël'
  $('previewNote').textContent=d.note||standard
  $('previewFrom').textContent=d.from?'Avec affection, '+d.from:''
  $('previewFrom').hidden=!d.from
  address.value=hosted?addressOf(d):''
  status.textContent=''
 }
 function open(){
  if(dialog.open)return
  lastFocus=document.activeElement
  render()
  dialog.showModal()
 }
 function close(){if(dialog.open)dialog.close()}
 dialog.addEventListener('close',()=>{if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true})})
 $('closeCard').onclick=close
 $('shareCard').onclick=open
 $('sendWish').onclick=open
 dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()}})
 for(const input of Object.values(fields))input.addEventListener('input',render)
 $('hostedActions').hidden=!hosted
 $('offlineHelp').hidden=hosted
 $('webHelp').hidden=!hosted
 $('systemShare').hidden=!hosted||typeof navigator.share!=='function'
 $('copyCard').onclick=async()=>{
  const url=addressOf(data())
  try{await navigator.clipboard.writeText(url);status.textContent='Lien de vœux copié.'}
  catch{
   address.focus();address.select()
   try{status.textContent=document.execCommand('copy')?'Lien de vœux copié.':'Sélectionne et copie le lien.'}
   catch{status.textContent='Sélectionne et copie le lien.'}
  }
 }
 $('systemShare').onclick=async()=>{
  const d=data()
  try{await navigator.share({title:'PRISMA — Les trois vœux de Luma',text:message(d),url:addressOf(d)})}
  catch(e){if(e.name!=='AbortError')status.textContent='Le partage est indisponible. Tu peux copier le lien.'}
 }
 $('shareWhatsapp').onclick=()=>{
  const d=data()
  window.open('https://wa.me/?text='+encodeURIComponent(message(d)+'\n'+addressOf(d)),'_blank','noopener,noreferrer')
 }
 $('downloadCard').onclick=()=>{
  const encoded=encodeURIComponent(serialize(data()))
  const html=template.replace(/<html\b[^>]*>/i,'<html lang="fr" data-card="'+encoded+'">')
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
  const a=document.createElement('a');a.href=url;a.download='PRISMA-Les-trois-voeux-de-Luma.html'
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
  status.textContent='Carte préparée au format HTML. Tu peux l’envoyer comme fichier.'
 }
 return {incoming:incoming(),open,close, get opened(){return dialog.open}}
}
