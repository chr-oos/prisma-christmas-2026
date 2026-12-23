import {magicSound} from './sound.js'
import * as T from 'three'
import {makeGifts} from './gifts.js'
import {discoveries} from './wishes.js'

const smooth=T.MathUtils.smoothstep, lerp=T.MathUtils.lerp, V=T.Vector3
const tau=Math.PI*2
function sparks(scene){
 const n=1200,xyz=new Float32Array(n*3),params=new Float32Array(n*3),geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.BufferAttribute(xyz,3))
 geometry.setAttribute('params',new T.BufferAttribute(params,3))
 const dots=new T.Points(geometry,new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`attribute vec3 params;varying vec3 v;
   void main(){
    v=params;
    vec4 mv=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(params.x*9./max(.1,-mv.z),1.,210.);
   }`,
  fragmentShader:`varying vec3 v;
   void main(){
    vec2 p=gl_PointCoord-.5;
    float d=dot(p,p);
    float k=exp(-104.*d)+.27*exp(-19.*d);
    if(v.x>34.) k+=.42*exp(-75.*min(abs(p.x),abs(p.y))-6.*length(p));
    gl_FragColor=vec4(1.,.48+.47*v.z,.07+.64*v.z,min(1.,v.y*k));
   }`
 }))
 dots.frustumCulled=false;dots.visible=false;dots.renderOrder=4;scene.add(dots)
 let count=0
 function add(p,size,brightness,heat=1,x=0,y=0,z=0){
  if(brightness<=.001||count>=n)return
  const k=3*count++
  xyz[k]=p.x+x;xyz[k+1]=p.y+y;xyz[k+2]=p.z+z
  params[k]=size;params[k+1]=brightness;params[k+2]=heat
 }
 function finish(){
  dots.visible=count>0;geometry.setDrawRange(0,count)
  if(count)geometry.attributes.position.needsUpdate=geometry.attributes.params.needsUpdate=true
  count=0
 }
 return {add,finish}
}

export async function enchant(scene,camera,fairy,rig,ribbon,u){
 const boxes=await makeGifts(scene),{set,items}=boxes,{add,finish}=sparks(scene)
 let gift=-1,arrived=false
 const bend=new V()
 // Quand un ruban masque Luma, un reflet de sa silhouette révèle le geste.
 // Les doubles partagent la géométrie et le squelette de la fée.
 const glimmer=new T.MeshBasicMaterial({
  color:0xffcf73,transparent:true,depthWrite:false,depthFunc:T.GreaterDepth,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
 })
 const echoes=[]
 rig.traverse(m=>{
  if(m.isSkinnedMesh&&/Ailes|Chignon|Genesis|Tenue|Bottines/.test(m.name)){
   const echo=m.clone(false)
   echo.material=glimmer;echo.renderOrder=3;echo.visible=false
   echoes.push({m,echo})
  }
 })
 for(const {m,echo} of echoes)m.parent.add(echo)
 function silhouette(alpha){
  glimmer.opacity=alpha
  for(const {echo} of echoes)echo.visible=alpha>.001
 }
 const presents=discoveries(scene,camera,boxes,u,fairy,begin,()=>t>=0)
 const start=new V(),hit=new V(),star=new V(0,3.41,0),hand=new V(),p=new V()
 const side=new V(),front=new V(),destination=items.map(()=>new V())
 const rand=Array.from({length:260},()=>[Math.random(),Math.random(),Math.random()])
 const left=rig.getObjectByName('HandL')||rig.getObjectByName('Hand.L')
 const right=rig.getObjectByName('HandR')||rig.getObjectByName('Hand.R')
 const joints=[left,right].filter(Boolean).map((wrist,i)=>({wrist,elbow:wrist.parent,arm:wrist.parent.parent,sign:i?-1:1}))
 const q=new T.Quaternion(),inverse=new T.Quaternion(),change=new T.Quaternion(),direction=new V(),axis=new V()
 function raise(bone,x,y,z,weight){
  bone.getWorldQuaternion(q)
  axis.set(0,1,0).applyQuaternion(q)
  direction.set(x,y,z).normalize().applyQuaternion(fairy.quaternion)
  change.setFromUnitVectors(axis,direction)
  bone.parent.getWorldQuaternion(inverse).invert()
  q.premultiply(change).premultiply(inverse)
  bone.quaternion.slerp(q,weight)
 }
 let t=-1,given=false,originYaw=0,aimYaw=0,handTilt=0
 const shot=new V(),radial=new V(),projected=new V(),ndc=new V(),cross=new V(),up=new V()
 const vertical=new V(0,1,0)
 // Choisir un point du maillage proche de la fée avec un trajet lisible à l’écran.
 // Le même sommet fournit la position de l’impact et le départ de l’onde.
 function aim(){
  const {position,reveal}=ribbon.geometry.attributes
  const shoulder=start.clone().addScaledVector(vertical,.29*fairy.scale.x)
  const toTree=new V(-start.x,0,-start.z).normalize()
  ndc.copy(shoulder).project(camera)
  let best=Infinity
  for(let i=0;i<position.count;i+=9){
   const f=reveal.getX(i)
   if(f<.045||f>.887)continue
   p.fromBufferAttribute(position,i).applyMatrix4(ribbon.matrixWorld)
   projected.copy(p).project(camera)
   if(projected.z>1||projected.z< -1)continue
   const span=Math.hypot((ndc.x-projected.x)*camera.aspect,ndc.y-projected.y)
   shot.subVectors(p,shoulder)
   const distance=shot.length(),horizontal=Math.hypot(shot.x,shot.z)
   radial.copy(p).setY(0).normalize()
   const nearSide=-radial.dot(toTree),visible=radial.dot(front)
   const severity=Math.max(0,Math.abs(shot.y)-1.4*horizontal)
   const outside=Math.max(0,Math.abs(projected.x)-.86,Math.abs(projected.y)-.86)
   const score=.36*distance+.25*Math.abs(p.y-1.7)+.24*Math.abs(shot.y)
    +1.15*Math.max(0,.55-nearSide)+.38*Math.max(0,.5-visible)
    +5*Math.max(0,.46-span)+3*Math.max(0,.94-distance)+1.25*severity+4*outside
   if(score<best){best=score;hit.copy(p);u.impact.value=f}
  }
  if(!Number.isFinite(best)){hit.fromBufferAttribute(position,0).applyMatrix4(ribbon.matrixWorld);u.impact.value=.001}
  orient(shoulder)
 }
 function orient(shoulder){
  shot.subVectors(hit,shoulder)
  const delta=Math.atan2(shot.x,shot.z)-originYaw
  aimYaw=originYaw+Math.atan2(Math.sin(delta),Math.cos(delta))
  handTilt=T.MathUtils.clamp(Math.atan2(shot.y,Math.hypot(shot.x,shot.z)),-1.24,1.18)
 }
 function begin(index=-1){
  if(t>=0)return
  gift=index;arrived=false
  magicSound('charge',gift<0?1.07:1.11, .81)
  t=0;start.copy(fairy.position);originYaw=fairy.rotation.y
  front.copy(camera.position).setY(0).normalize()
  side.set(front.z,0,-front.x)
  if(gift>=0){
   const {obj,aim:target}=items[gift]
   obj.localToWorld(hit.copy(target))
   orient(p.copy(start).addScaledVector(vertical,.29*fairy.scale.x))
   // Dévier le sort vers l’extérieur si le trajet traverse le sapin.
   const mid=p.lerpVectors(start,hit,.5).setY(0)
   const detour=1-smooth(mid.length(),.12,1.35)
   const sign=Math.sign(mid.dot(side))||1
   // Adapter la courbure à la largeur du cadre, surtout en mode portrait.
   let width=.16+detour*1.32
   const half=Math.tan(camera.fov*Math.PI/360)*camera.aspect
   for(let k=1;k<16;k++){
    const f=k/16,s=Math.sin(Math.PI*f)
    p.lerpVectors(start,hit,f).addScaledVector(front,.46*detour*s)
    p.y+=.24*s
    p.applyMatrix4(camera.matrixWorldInverse)
    width=Math.min(width,(-p.z*half*.90-sign*p.x)/s)
   }
   bend.copy(side).multiplyScalar(sign*Math.max(0,width)).addScaledVector(front,.46*detour)
   bend.y=.24
  }else aim()
  if(!given){
   set.rotation.y=Math.atan2(front.x,front.z)
   items.forEach(({obj,h},i)=>{destination[i].copy(obj.position).applyQuaternion(set.quaternion);destination[i].y=h+.05})
  }
 }
 function stop(){
  t=gift=-1;u.spell.value=-1;silhouette(0);finish()
  if(!given)items.forEach(({obj})=>obj.visible=false)
 }
 function reset(){given=false;presents.reset();stop()}
 function move(dt,goal){
  const old=t
  t+=dt
  if(old<1.64&&t>=1.64)magicSound('impact',gift<0?1:[.93,1.06,1.17][gift],.96)
  if(gift<0&&old<3.02&&t>=3.02)magicSound('star',1.1,.89)
  // L’ancrage est fixé dès l’appui. Seule la pose change pendant le sort.
  goal.copy(start)
  const end=Math.atan2(-start.x,-start.z),diff=end-aimYaw
  return lerp(originYaw,aimYaw,smooth(t,0,.58))+Math.atan2(Math.sin(diff),Math.cos(diff))*smooth(t,2.3,gift>=0?2.9:3.45)
 }
 // Les rotations du clip Vol sont réévaluées à chaque image. Les mains,
 // non animées dans le GLB, repartent de leur orientation de repos.
 for(const j of joints)j.rest=j.wrist.quaternion.clone()
 const curl=new T.Quaternion(),palm=new T.Euler()
 function pose(clock,formation,rising){
  for(const {wrist,rest,arm,elbow,sign} of joints){
   const wave=Math.sin(clock*2.27+.54*sign),sway=Math.sin(clock*1.46+sign*1.7)
   const sweep=formation||rising
   const high=sweep?(sign>0?.85:.45):.18
   raise(arm,sign*(.61+.20*sway),-.78+high+.28*wave,.18+.21*sway,sweep?.84:.6)
   raise(elbow,sign*(.29+.23*wave),-.37+high+.36*sway,.74+.13*wave,sweep?.93:.74)
   wrist.quaternion.copy(rest).multiply(curl.setFromEuler(palm.set(.17*wave,.09*sway,.15*sign*sway)))
  }
 }
 function effects(){
  for(const {elbow,arm,wrist,sign} of joints){
   // Élan asymétrique, mains qui se rapprochent, projection puis relâchement.
   const beat=t-(sign<0?.095:0)
   const stretch=smooth(beat,0,.48)*(1-smooth(beat,1.91,2.75))
   const gather=smooth(beat,.04,.53)*(1-smooth(beat,.64,1.04))
   const recoil=smooth(beat,1,1.15)*(1-smooth(beat,1.16,1.52))
   const relax=smooth(beat,1.76,2.41)
   const upper=handTilt-.26-.83*gather+.17*recoil-.46*relax
   const lower=handTilt+.28+.56*gather-.15*recoil
   raise(arm,sign*(.09+.61*gather+.45*relax),Math.sin(upper),Math.cos(upper),stretch)
   raise(elbow,-sign*(.56+.73*gather-.39*relax),Math.sin(lower),Math.cos(lower),stretch)
   wrist.quaternion.multiply(curl.setFromEuler(palm.set(-.28*stretch,.22*sign*gather,.35*sign*recoil)))
  }
  if(joints.length===2){
   left.getWorldPosition(hand);right.getWorldPosition(p);hand.lerp(p,.5)
   hand.addScaledVector(direction.set(Math.sin(aimYaw)*Math.cos(handTilt),Math.sin(handTilt),Math.cos(aimYaw)*Math.cos(handTilt)),.056)
  }else fairy.localToWorld(hand.set(0,.2,.5))
  u.spell.value=gift<0?t:-1
  // Concentration du pouvoir, puis faisceau à deux filaments.
  const charge=smooth(t,.28,1.04)*(1-smooth(t,1.44,1.92))
  add(hand,100,charge*1.65,.38);add(hand,35,charge*2)
  if(t<1.65)for(const [r,s,v] of rand.slice(0,75)){
   const a=s*tau+t*6,d=(.045+.29*r)*(1-.77*charge)
   add(hand,5+v*9,charge*.85,v,d*Math.cos(a),d*Math.sin(a),d*(v-.5))
  }
  const head=smooth(t,1,1.64),tail=smooth(t,1.68,2.14)
  if(head>tail){
   shot.subVectors(hit,hand).normalize()
   cross.crossVectors(shot,Math.abs(shot.y)>.98?side:vertical).normalize()
   up.crossVectors(cross,shot)
   for(let i=0;i<200;i++){
    const f=lerp(tail,head,i/199),a=f*17-t*12
    p.lerpVectors(hand,hit,f)
    if(gift>=0)p.addScaledVector(bend,Math.sin(Math.PI*f))
    const r=.053*Math.sin(Math.PI*f),k=Math.min(1,(head-tail)*5)
    add(p,8,.68*k,.91);add(p,23,.076*k,.3)
    direction.copy(cross).multiplyScalar(r*Math.cos(a)).addScaledVector(up,r*Math.sin(a))
    add(p,6,.42*k,.6,direction.x,direction.y,direction.z)
    add(p,6,.42*k,.6,-direction.x,-direction.y,-direction.z)
   }
   add(hit,97,1.35*smooth(t,1.49,1.68)*(1-smooth(t,1.8,2.32)),.46)
  }
  if(gift>=0){
   // Seul l’impact sur le nœud autorise l’ouverture du coffret choisi.
   const behind=1-smooth(start.dot(p.copy(camera.position).setY(0).normalize()),-.42,.04)
   silhouette(.39*behind*smooth(t,0,.38)*(1-smooth(t,1.98,2.72)))
   const age=t-1.64
   if(age>=0){
    if(!arrived){presents.unlock(gift);arrived=true}
    const fade=1-smooth(age,.12,.87)
    add(hit,121,1.5*fade,.32)
    for(let j=0;j<112;j++){
     const [a,b,c]=rand[j],d=(.08+.34*b)*(1-Math.exp(-age*5))
     add(hit,4+c*9,fade*(.38+.61*b),.28+.54*c,
       d*Math.cos(a*tau),d*(c*1.55-.18)-age*age*.25,d*Math.sin(a*tau))
    }
   }
   finish()
   if(t>=2.9)stop()
   return
  }
  // Éclat au sommet et pluie de poussière d'or.
  const burst=smooth(t,2.87,3.19)*(1-smooth(t,3.26,4.35))
  add(star,176,1.8*burst,.42);add(star,72,1.6*burst)
  if(t>3.03&&t<4.72)for(const [a,b,c] of rand){
   const age=t-3.03,dist=(.23+b*.94)*(1-Math.exp(-age*2.4))
   add(star,5+9*c,(1-smooth(age,.18,1.55))*c,.24+c*.65,
    Math.cos(a*tau)*dist,dist*(c*1.6-.68)-age*age*.72,Math.sin(a*tau)*dist)
  }
  if(!given)items.forEach(({obj,h},i)=>{
   const local=t-3.12-i*.18,fall=smooth(local,0,.96),dest=destination[i]
   if(local>0&&local<1.58){
    for(let j=0;j<125;j++){
     const [a,b,c]=rand[j],f=smooth(local-.37*a,0,.96)
     p.lerpVectors(star,dest,f)
     p.addScaledVector(side,(i-1)*1.09*Math.sin(f*Math.PI))
     p.addScaledVector(front,.64*Math.sin(f*Math.PI))
     const d=(.025+.17*a)*Math.sin(f*Math.PI)
     add(p,5+9*b,(1-a*.8)*(1-smooth(local,1,1.58)),c,Math.sin(b*tau)*d,c*d,d*Math.cos(b*tau))
    }
   }
   const grow=smooth(local,.87,1.53)
   obj.visible=grow>0
   obj.scale.setScalar(grow*(1+.17*Math.sin(grow*Math.PI)))
   p.copy(dest);p.y=h*grow
   add(p,105,fall*smooth(local,.67,.96)*(1-smooth(local,1,1.65))*1.7,.5)
   if(grow>0&&grow<1)for(let j=0;j<76;j++){
    const [a,b,c]=rand[j]
    add(p,5+8*b,Math.sin(grow*Math.PI),b,(a-.5)*.65,(b-.4)*.39,(c-.5)*.61)
   }
  })
  finish()
  if(t>=(given?4.78:5.35)){given=true;stop()}
 }
 return {begin,stop,reset,move,pose,effects,presents,get busy(){return t>=0},get castingGift(){return gift>=0},get given(){return given},get giftAngle(){return set.rotation.y},get framing(){return given?1:smooth(t,3.04,5.32)}}
}
