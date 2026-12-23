import {view as frame} from './stage.js'
import {enchant} from './magic.js'
import {startAngle,sweep,tip} from './spiral.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import url from './Luma-V2.glb'

// La fée est dans la même scène que le sapin. Les rubans occultent ses passages arrière.
export async function addLuma(scene,camera,canvas,u,reduced,path,ribbon){
 const gltf=await new GLTFLoader().loadAsync(url)
 const fairy=new T.Group(), pivot=new T.Group()
 scene.add(fairy);fairy.add(pivot);pivot.add(gltf.scene);gltf.scene.position.y=-1.04
 const mixer=new T.AnimationMixer(gltf.scene)
 mixer.clipAction(gltf.animations.find(a=>a.name==='Vol')).play()
 const key=new T.DirectionalLight(0xffedd2,2.45),rim=new T.DirectionalLight(0xffb13b,3.4)
 key.position.set(3,5,4);rim.position.set(-3,2,-4)
 scene.add(camera,new T.HemisphereLight(0xfff5ee,0xa8889b,1.6))
 camera.add(key,rim,key.target,rim.target)
 gltf.scene.traverse(m=>{if(m.isMesh){
  m.frustumCulled=false
  const mat=m.material
  if(!Array.isArray(mat)&&mat.name==='Or solaire')mat.emissiveIntensity=.52
 }})
 // Une seule géométrie pour les étincelles qui restent dans le sillage
 const count=155,geo=new T.BufferGeometry(),xyz=new Float32Array(count*3),life=new Float32Array(count)
 const velocity=new Float32Array(count*3)
 geo.setAttribute('position',new T.BufferAttribute(xyz,3));geo.setAttribute('life',new T.BufferAttribute(life,1))
 const trail=new T.Points(geo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{power:u.power},
  vertexShader:`attribute float life; varying float v;void main(){v=life;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=1.+life*12.;}`,
  fragmentShader:`varying float v;uniform float power;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d);gl_FragColor=vec4(1.,.56+.34*v,.18+.46*v,v*power*(exp(-97.*r)+.25*exp(-18.*r)));}`
 }))
 trail.frustumCulled=false;scene.add(trail)
 const pointer=new T.Vector2(),goal=new T.Vector3(),last=new T.Vector3(),screen=new T.Vector3()
 const section=new T.Vector2(),center=new T.Vector3(0,1.78,0)
 let active=!reduced,time=0,touch=-10,age=0,init=false,slot=0,remainder=0
 let angle=startAngle,base=startAngle-sweep,fromR=.45,fromY=3.44,tracking=false,forming=!reduced
 const magic=await enchant(scene,camera,fairy,gltf.scene,ribbon,u)
 const gifts=magic.presents
 let pick=null
 const cast=document.getElementById('cast'),hint=document.getElementById('hint')
 let press=null,mouse=null,lastHint='',tap=null,view='free',pending=null
 let resume=1
 function navigation(mode){
  view=mode
  if(mode==='held'){
   touch=-10;pending=null;resume=0
  }else if(mode==='free'){
   if(pending&&(pending.tap||performance.now()-pending.at<180))guide(pending)
   pending=null
  }
 }
 function ready(){return active&&init&&!forming&&!magic.busy&&!gifts.discovering}
 function hit(x,y){
  if(!ready()||screen.z>1||screen.z< -1)return false
  const h=frame.h*fairy.scale.x/(2*Math.tan(camera.fov*Math.PI/360)*fairy.position.distanceTo(camera.position))
  const dx=x-frame.x-(1+screen.x)*frame.w/2,dy=y-frame.y-(1-screen.y)*frame.h/2
  return (dx/Math.max(25,.84*h))**2+(dy/Math.max(29,1.18*h))**2<=1
 }
 function invoke(){
  if(!ready())return
  magic.begin();touch=-10;press=null
 }
 cast.onclick=()=>{invoke();document.getElementById('openMenu').click()}
 function showHint(){
  const line=magic.busy||gifts.discovering?'':magic.given?(gifts.count===3?'Sélectionne un cadeau pour relire son vœu':('Choisis un cadeau à ouvrir avec Luma · '+gifts.count+' / 3')):!active||forming?'Glisse pour tourner · Pince ou utilise la molette':
   (matchMedia('(pointer:coarse)').matches?'Touche':'Clique sur')+(magic.given?' Luma pour rallumer le sapin':' Luma pour illuminer le sapin · Glisse pour tourner')
  if(line!==lastHint){hint.textContent=lastHint=line}
  if(cast.disabled===ready())cast.disabled=!ready()
  canvas.style.cursor=gifts.hover>=0||mouse&&hit(...mouse)?'pointer':''
 }
 canvas.addEventListener('pointerdown',e=>{
  const id=e.isPrimary&&e.button===0&&!magic.busy?gifts.pick(e.clientX,e.clientY):-1
  pick=id<0?null:{id,x:e.clientX,y:e.clientY,pointer:e.pointerId}
  if(pick){press=tap=null;return}
  tap=e.isPrimary&&e.pointerType==='touch'?{x:e.clientX,y:e.clientY,id:e.pointerId}:null
  press=e.isPrimary&&e.button===0&&hit(e.clientX,e.clientY)?{x:e.clientX,y:e.clientY,id:e.pointerId}:null
 })
 canvas.addEventListener('pointerup',e=>{
  if(pick&&pick.pointer===e.pointerId&&Math.hypot(e.clientX-pick.x,e.clientY-pick.y)<8){
   gifts.choose(pick.id);touch=-10;pending=null
  }else if(press&&press.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<10)invoke()
  else if(tap&&tap.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<8&&ready()){
   pending={x:tap.x,y:tap.y,tap:true}
  }
  pick=press=tap=null
 })
 function cancel(){pick=press=tap=pending=null;gifts.hover=-1}
 canvas.addEventListener('pointercancel',cancel)
 window.addEventListener('blur',cancel)
 const btn=document.getElementById('fairy')
 function label(){btn.setAttribute('aria-pressed',active);btn.textContent=active?'Luma · visible':'Luma · masquée'}
 label()
 function reset(){init=false;life.fill(0);touch=-10;age=0;tracking=false;forming=true;base=startAngle-sweep;fromR=.45;fromY=3.44}
 btn.onclick=()=>{active=!active;magic.stop();reset();label();showHint()}
 function guide({x,y}){
  if(!ready())return
  pointer.set(2*(x-frame.x)/frame.w-1,1-2*(y-frame.y)/frame.h)
  touch=time
 }
 function follow(e){
  const x=e.clientX,y=e.clientY
  if(pick&&Math.hypot(x-pick.x,y-pick.y)>8)pick=null
  if(press&&Math.hypot(x-press.x,y-press.y)>8)press=null
  if(tap&&Math.hypot(x-tap.x,y-tap.y)>8)tap=null
  if(e.pointerType==='touch')return
  const moved=!mouse||mouse[0]!==x||mouse[1]!==y
  mouse=[x,y]
  gifts.hover=e.buttons||magic.busy?-1:gifts.pick(x,y)
  if(gifts.hover>=0){touch=-10;pending=null;return}
  if(!moved||view==='held'||press||e.buttons||!ready())return
  if(view==='settling')pending={x,y,at:performance.now()}
  else guide({x,y})
 }
 canvas.addEventListener('pointermove',follow)
 canvas.addEventListener('pointerleave',e=>{
  if(e.pointerType==='touch')return
  mouse=null;gifts.hover=-1;pending=null;touch=Math.min(touch,time-1.5)
 })
 function update(dt,phase){
  if((magic.castingGift||gifts.rising)&&!active){active=true;label()}
  btn.disabled=magic.castingGift||gifts.rising
  fairy.visible=trail.visible=active
  camera.updateMatrixWorld()
  if(magic.given&&mouse&&view==='free'&&!magic.busy)gifts.hover=gifts.pick(...mouse)
  gifts.tick(dt,magic.given,view!=='free')
  if(!active){showHint();return 1}
  const paused=view!=='free'&&init
  // Les ailes continuent de battre. Le temps de la trajectoire reste arrêté.
  mixer.update(dt)
  if(!paused){time+=dt;resume=Math.min(1,resume+dt/.28)}
  forming=phase<1
  const distance=camera.position.distanceTo(center),half=Math.tan(camera.fov*Math.PI/360)
  const depth=Math.max(.76,distance-2.18)
  const scale=T.MathUtils.clamp(distance*half*(camera.aspect<.8?.115:.16),.27,.40)
  let inward=.86,bank=.14,lean=.16
  let yaw
  if(magic.busy){
   yaw=magic.move(dt,goal)
   angle=Math.atan2(goal.z,goal.x);tracking=true;lean=.06;bank=0
  }else if(paused||press){
   goal.copy(fairy.position);yaw=fairy.rotation.y
  }else if(gifts.rising){
   gifts.ascend(goal);angle=Math.atan2(goal.z,goal.x);touch=-10;tracking=true
   inward=1.57;lean=.055;bank=0
  }else if(forming){
   const t=Math.min(1,phase/tip),finish=T.MathUtils.smoothstep(phase,tip,1)
   path(t,section)
   angle=startAngle-sweep*t
   const r=T.MathUtils.lerp(section.x+.225+.19*t*t,.45,finish)
   const h=T.MathUtils.lerp(Math.max(.33,section.y+.22),3.44,finish)
   goal.set(r*Math.cos(angle),h,r*Math.sin(angle))
   inward=1.02+finish*.55;bank=.24*(1-finish);lean=.21*(1-finish)
  }else if(time-touch<2.3){
   tracking=true
   goal.set((T.MathUtils.clamp(pointer.x,-.85,.85)+camera.projectionMatrix.elements[8])*half*depth*camera.aspect,T.MathUtils.clamp(pointer.y,-.77,.77)*half*depth,-depth).applyMatrix4(camera.matrixWorld)
   if(init)goal.lerpVectors(fairy.position,goal,1-Math.exp(-dt*9*resume))
   angle=Math.atan2(goal.z,goal.x)
   inward=1.54;bank=0;lean=.05
  }else{
   if(tracking){
    base=angle;age=0;tracking=false
    fromR=Math.hypot(fairy.position.x,fairy.position.z);fromY=fairy.position.y
   }
   age+=dt*resume
   const enter=T.MathUtils.smoothstep(age,0,1.8)
   const cycle=age%18,pause=T.MathUtils.smoothstep(cycle,12,14)*(1-T.MathUtils.smoothstep(cycle,16,18))
   // Coordonnées cylindriques dans la scène, indépendantes de la caméra.
   angle=base-.86*(age-.5*(1-Math.exp(-age*2)))
   const r=T.MathUtils.lerp(fromR,T.MathUtils.lerp(1.46+.11*Math.cos(age*.87),.47,pause),enter)
   const h=T.MathUtils.lerp(fromY,T.MathUtils.lerp(1.84+.56*Math.cos(age*1.28),3.43,pause),enter)
   goal.set(r*Math.cos(angle),h+.038*enter*Math.sin(time*3),r*Math.sin(angle))
   const cruise=enter*(1-pause)
   inward=1.57-.71*cruise;bank*=cruise;lean*=cruise
  }
  if(!init){last.copy(goal);fairy.scale.setScalar(scale);init=true}
  fairy.position.copy(goal)
  // Axe facial local +Z. La direction mêle tangente et regard vers le sapin.
  fairy.rotation.y=yaw??(Math.PI-angle+inward)
  if(!press&&!paused){
   pivot.rotation.x=T.MathUtils.damp(pivot.rotation.x,lean,11,dt)
   pivot.rotation.z=T.MathUtils.damp(pivot.rotation.z,bank,11,dt)
  }
  if(!paused)fairy.scale.setScalar(T.MathUtils.damp(fairy.scale.x,scale,7,dt))
  magic.pose(time,forming,gifts.rising)
  if(magic.busy)magic.effects()
  screen.copy(goal).project(camera)
  u.light.value.set(screen.x,screen.y)
  remainder+=dt*135
  const births=Math.floor(remainder);remainder-=births
  for(let i=0;i<count;i++){
   life[i]=Math.max(0,life[i]-dt*(forming?1.65:.99))
   if(life[i])for(let j=0;j<3;j++)xyz[i*3+j]+=velocity[i*3+j]*dt
  }
  for(let i=0;i<births;i++){
   slot=(slot+1)%count;life[slot]=.48+Math.random()*.51
   for(let j=0;j<3;j++){
    const ix=slot*3+j
    xyz[ix]=T.MathUtils.lerp(last.getComponent(j),fairy.position.getComponent(j),i/births)+(Math.random()-.5)*.11-(j===1?.11:0)
    velocity[ix]=(Math.random()-.5)*.19-(j===1?.16:0)
   }
  }
  last.copy(fairy.position);geo.attributes.position.needsUpdate=geo.attributes.life.needsUpdate=true
  showHint()
  return .49
 }
 update.guideState=()=>({active,ready:ready(),busy:magic.busy,given:magic.given,count:gifts.count,discovering:gifts.discovering,rising:gifts.rising,complete:gifts.complete})
 update.cast=invoke
 update.showFairy=()=>{if(!active&&!btn.disabled)btn.click()}
 update.lockSpin=()=>gifts.lockSpin
 update.dismiss=gifts.hide
 update.navigation=navigation
 update.busy=()=>magic.busy||!!press
 update.giftAngle=()=>magic.giftAngle
 update.wide=()=>magic.framing
 update.reset=()=>{cancel();magic.reset();reset();showHint()}
 return update
}
