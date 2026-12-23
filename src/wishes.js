import {view} from './stage.js'
import {magicSound} from './sound.js'
import * as T from 'three'
import {symbol} from './symbols.js'
const V=T.Vector3,smooth=T.MathUtils.smoothstep,tau=2*Math.PI
const titles=['L’espoir','La lumière','L’amour']
const wishes=['Que chaque nouveau jour soit une promesse de renouveau.','Que la lumière accompagne chacun de tes pas.','Que l’amour et le partage nous rapprochent.']
const colors=['#76ffc1','#ffd070','#ff8087']
const rgb=[[.18,1,.55],[1,.65,.13],[1,.075,.11],[1,.88,.56]]

function lightTrails(scene){
 const g=new T.BufferGeometry(),n=1900,xyz=new Float32Array(n*3),data=new Float32Array(n*3)
 g.setAttribute('position',new T.BufferAttribute(xyz,3));g.setAttribute('params',new T.BufferAttribute(data,3))
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{colors:{value:rgb.map(v=>new T.Vector3(...v))},resolution:{value:1}},
  vertexShader:`attribute vec3 params;uniform vec3 colors[4];uniform float resolution;varying vec4 tint;
  void main(){
   vec4 mv=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*mv;gl_PointSize=clamp(params.x*resolution/-mv.z,1.,300.);
   tint=vec4(colors[int(params.y)],params.z);
  }`,
  fragmentShader:`varying vec4 tint;void main(){
   vec2 d=gl_PointCoord-.5;float r=dot(d,d);
   gl_FragColor=vec4(tint.rgb,tint.a*(exp(-68.*r)+.18*exp(-19.*r)));
  }`})
 const points=new T.Points(g,mat);points.frustumCulled=false;points.renderOrder=5;scene.add(points)
 let count=0
 function dot(p,size,color,alpha,x=0,y=0,z=0){
  if(alpha<.001||count>=n)return
  const k=count++*3
  xyz[k]=p.x+x;xyz[k+1]=p.y+y;xyz[k+2]=p.z+z
  data[k]=size;data[k+1]=color;data[k+2]=alpha
 }
 function flush(){
  mat.uniforms.resolution.value=view.h*Math.min(1.65,devicePixelRatio)
  points.visible=count>0;g.setDrawRange(0,count);count=0
  g.attributes.position.needsUpdate=g.attributes.params.needsUpdate=true
 }
 return {dot,flush}
}

export function discoveries(scene,camera,boxes,u,fairy,castGift,busy){
 const {items}=boxes,{dot,flush}=lightTrails(scene)
 const panel=document.querySelector('#wish'),label=panel.querySelector('small'),line=panel.querySelector('p')
 const buttons=[...document.querySelectorAll('#presents button')],controls=document.querySelector('#presents')
 const ray=new T.Raycaster(),cursor=new T.Vector2(),spot=new V(),p=new V(),star=new V(0,3.41,0)
 const start=new V(),landing=new V(),side=new V(),front=new V()
 const seeds=Array.from({length:300},()=>[Math.random(),Math.random(),Math.random()])
 const animate=items.map(({obj,h},i)=>symbol(i,obj,h,u.lamp.value))
 const fragments=items.map(()=>Array.from({length:290},()=>new V()))
 // Les trois brins suivent la même hélice conique avec un décalage de 120°.
 function spiral(out,i,f){
  const a=tau*((i-1)/3+1.58*f),r=1.59*(1-f)+.13*Math.sin(Math.PI*f)
  return out.set(0,1.07+2.34*f,0).addScaledVector(side,r*Math.sin(a)).addScaledVector(front,r*Math.cos(a))
 }
 const targets=items.flatMap(({pickable},i)=>{
  for(const mesh of pickable)mesh.userData.gift=i
  return pickable
 })
 let enabled=false,clock=0,message=-1,age=0,final=-1,hover=-1,shown=false
 const times=[-1,-1,-1]
 function hide(){panel.classList.remove('visible');document.getElementById('sendWish').hidden=true;shown=false}
 function show(i){
  const ending=i===3
  label.textContent=ending?'Joyeux Noël 2026':titles[i]
  line.textContent=ending?'Que la lumière nous rassemble.':wishes[i]
  panel.style.setProperty('--accent',colors[i]||'#ffda96')
  panel.classList.toggle('ending',ending);panel.classList.add('visible')
  document.getElementById('sendWish').hidden=!ending
  shown=true
 }
 panel.querySelector('button').onclick=hide
 function reset(){
  times.fill(-1);enabled=false;final=message=hover=-1;age=0;u.finale.value=-1;u.sun.value=0
  hide();flush();controls.hidden=true
  items.forEach(({open},i)=>{open(-1,0);animate[i](-1,0,camera);buttons[i].textContent=['Paquet vert','Paquet doré','Paquet rouge'][i]})
 }
 reset()
 function pick(x,y){
  if(!enabled||final>=0&&final<6)return -1
  x-=view.x;y-=view.y
  cursor.set(x/view.w*2-1,1-y/view.h*2)
  ray.setFromCamera(cursor,camera)
  const hit=ray.intersectObjects(targets,false)[0]
  if(hit)return hit.object.userData.gift
  // Marge de sélection pour les petits écrans, les nœuds et les symboles.
  let best=1,which=-1
  items.forEach(({obj,h},i)=>{
   obj.localToWorld(p.set(0,h*.55,0))
   const r=Math.max(23,.58*h*view.h/(2*Math.tan(camera.fov*Math.PI/360)*p.distanceTo(camera.position)))
   p.project(camera)
   if(p.z>1||p.z< -1)return
   const d=Math.hypot(x-(p.x+1)*view.w/2,(y-(1-p.y)*view.h/2)*.85)/r
   if(d<best){best=d;which=i}
  })
  return which
 }
 function locked(){return !enabled||busy()||final>=0&&final<6}
 function choose(i){
  if(i<0||locked())return
  hide();message=hover=-1
  if(times[i]<0)castGift(i)
  else{message=i;age=0;show(i)}
 }
 function unlock(i){
  times[i]=0;message=i;age=0
  buttons[i].textContent='Relire · '+titles[i]
 }
 buttons.forEach((button,i)=>button.onclick=()=>{choose(i);document.querySelector('#openMenu').click()})
 function tick(dt,available,paused){
  if(!available){flush();return}
  enabled=true;controls.hidden=false
  const disabled=locked()
  for(const button of buttons)if(button.disabled!==disabled)button.disabled=disabled
  clock+=dt
  if(message>=0){
   age+=dt
   if(age-dt<1.45&&age>=1.45&&!shown)show(message)
   if(age>=5.6){hide();message=-1}
  }
  if(final<0&&message<0&&times.every(v=>v>=5.55)){
   animate.forEach((a,i)=>a.sample(fragments[i]))
   final=0;hide();message=hover=-1;start.copy(fairy.position)
   front.copy(camera.position).setY(0).normalize();side.set(front.z,0,-front.x)
   landing.copy(star).addScaledVector(side,start.dot(side)<0?-.49:.49).addScaledVector(front,.18)
  }
  if(final>=0){
   const old=final
   if(!paused)final+=dt*(final<3.62?.68:1)
   if(old<3.05&&final>=3.05)magicSound('star',.88,1)
   if(old<3.62&&final>=3.62)show(3)
   u.finale.value=final
  }
  items.forEach(({obj,h,open},i)=>{
   if(times[i]>=0)times[i]+=dt
   const t=times[i],focus=hover===i&&t<0?(.68+.32*Math.sin(clock*5)):0
   open(t,focus);animate[i](t,clock,camera,final,dot)
   obj.localToWorld(spot.set(0,h+.025,0))
   if(t<0){
    dot(spot,1.32,1,focus*.55)
    return
   }
   const spark=smooth(t,.51,1.13)*(1-smooth(t,1.22,2.18))
   dot(spot,1.95,i,spark*.94);dot(spot,.83,3,spark)
   const level=smooth(t,.96,1.9)
   dot(spot,1.64,i,.18*level*(1-smooth(final,0,.86)),0,i===2?.728:.866,0)
   if(t<3.5)for(let j=0;j<112;j++){
    const [a,b,c]=seeds[j],f=smooth(t-.58*a,.58,2.8),r=.06+.29*f*b
    dot(spot,.065+c*.12,j%3===0?3:i,Math.sin(Math.PI*f)*.96,r*Math.cos(a*tau+f*4),f*(.46+c*.58),r*Math.sin(a*tau+f*4))
   }
   if(final>=0&&final<3.84){
    for(let j=0;j<290;j++){
     const [a,b,c]=seeds[j],age=final-.81*a,f=smooth(age,.29,2.98)
     const gather=smooth(age,0,.64),r=(.025+.11*b*b)*Math.sin(Math.PI*gather)+.067*b*b*Math.sin(Math.PI*f)
     spiral(p,i,f).lerp(fragments[i][j],1-gather)
     const k=smooth(age,-.06,.12)*(1-smooth(age,2.78,3.03))
     dot(p,.067+.094*c,i,k*(1-.42*b),r*Math.cos(tau*c),r*(a-.5),r*Math.sin(tau*c))
    }
   }
  })
  u.sun.value=smooth(times[1],1.1,1.88)*(1-.78*smooth(times[1],2.22,4.7))*(1-smooth(final,0,.86))
  if(final>2.48&&final<6.3){
   const flash=smooth(final,2.5,3.18)*(1-smooth(final,3.26,5.46))
   dot(star,3.2,1,flash);dot(star,1.5,3,1.5*flash)
   for(let j=0;j<300;j++){
    const [a,b,c]=seeds[j],f=smooth(final-.45*c,2.94,5.74),r=(.45+1.7*b)*Math.sqrt(f)
    dot(star,.065+.13*c,j%4,Math.sin(Math.PI*f)*1.14,r*Math.cos(a*tau),r*(c-.56)-f*f*2.45,r*Math.sin(a*tau))
   }
  }
  flush()
 }
 function ascend(goal){
  const f=smooth(final,.18,2.96)
  spiral(goal,1,f).lerp(start,1-smooth(final,0,.68))
  goal.lerp(landing,smooth(f,.83,1))
  goal.y+=.026*Math.sin(final*3)*f
 }
 return {tick,choose,unlock,pick,ascend,reset,hide,
  set hover(i){hover=i},get hover(){return hover},
  get count(){return times.filter(v=>v>=0).length},
  get discovering(){return message>=0||final>=0&&final<6},
  get rising(){return final>=0&&final<6},
  get lockSpin(){return hover>=0||message>=0||final>=0&&final<6||shown},
  get complete(){return final>=6}}
}
