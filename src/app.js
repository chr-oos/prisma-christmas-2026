import {fit,view} from './stage.js'
import {setupSound,silenceVoice,silenceMagic,followSpiral,finishSpiral,unlockSpiral} from './sound.js'
import {createCard} from './card.js'
import {createGuide} from './guide.js'
import {prepareSpiral} from './spiral.js'
import {addLuma} from './luma.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {MeshSurfaceSampler} from 'three/addons/math/MeshSurfaceSampler.js'
import url from './sapin.glb'
const $=id=>document.getElementById(id), reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
async function start(){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true}), canvas=renderer.domElement
 document.body.append(canvas)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.05,70),orbit=new OrbitControls(camera,canvas)
 orbit.enablePan=false;orbit.enableDamping=true;orbit.dampingFactor=.18;orbit.minPolarAngle=.38;orbit.maxPolarAngle=1.68;orbit.autoRotateSpeed=.56
 let framing=0,homeDistance=0,autoTilt=true
 const offset=new T.Vector3(),spherical=new T.Spherical()
 function home(){
  fit(canvas)
  let aspect=view.w/view.h
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(view.w,view.h)
  camera.aspect=aspect;camera.clearViewOffset()
  let d=Math.max(8.95,6.2/aspect)
  homeDistance=Math.hypot(d,.43)
  autoTilt=true
  setField()
  orbit.target.set(0,1.78-.5*framing,0)
  spherical.set(homeDistance,tilt(framing),0)
  camera.position.setFromSpherical(spherical).add(orbit.target)
  orbit.minDistance=3;orbit.maxDistance=d*1.65;orbit.update()
 }
 function tilt(f){
  return T.MathUtils.lerp(Math.acos(-.43/homeDistance),T.MathUtils.degToRad(73),f)
 }
 // Recul progressif pendant la descente des trois lumières. Conserver
 // l’angle choisi si le visiteur a déjà incliné la vue à la main.
 function frameGifts(dt,goal){
  if(navigating)return
  const next=T.MathUtils.damp(framing,goal,9,dt)
  if(Math.abs(next-goal)<.0001&&framing===goal)return
  spherical.setFromVector3(offset.subVectors(camera.position,orbit.target))
  if(Math.abs(spherical.phi-tilt(framing))>.001)autoTilt=false
  framing=Math.abs(next-goal)<.0001?goal:next
  if(autoTilt)spherical.phi=tilt(framing)
  orbit.target.y=1.78-.5*framing
  camera.position.setFromSpherical(spherical).add(orbit.target)
  camera.lookAt(orbit.target)
  setField()
 }
 function setField(){
  const halfWidth=2.32+.54*T.MathUtils.smoothstep(camera.aspect,.59,.90)
  const wide=Math.max(36.6,T.MathUtils.radToDeg(2*Math.atan(halfWidth/(homeDistance*camera.aspect))))
  camera.fov=T.MathUtils.lerp(29,wide,framing)
  camera.updateProjectionMatrix()
 }
 // Sur écran étroit, décaler le cadre vers les cadeaux en vue de profil.
 // Le centre de rotation reste sur l’axe du sapin et le zoom reste libre.
 function centerGifts(){
  const ratio=1-T.MathUtils.smoothstep(camera.aspect,.59,.90)
  if(!framing||!ratio){
   if(camera.view?.enabled)camera.clearViewOffset()
   return
  }
  const side=Math.sin(fly.giftAngle()-Math.atan2(camera.position.x,camera.position.z))
  const halfHeight=homeDistance*Math.tan(T.MathUtils.degToRad(camera.fov/2))
  const shift=.59*ratio*framing*side*view.h/(2*halfHeight)
  camera.setViewOffset(view.w,view.h,shift,0,view.w,view.h)
 }
 home();addEventListener('resize',home);canvas.ondblclick=()=>{if(!fly.busy())home};$('reset').onclick=home
 const u={lamp:{value:new T.Vector3()},sun:{value:0},finale:{value:-1},spell:{value:-1},impact:{value:.4},time:{value:0},phase:{value:0},light:{value:new T.Vector2(-.22,.23)},power:{value:1},rough:{value:.28},A:{value:new T.Color()},B:{value:new T.Color()},C:{value:new T.Color()}}
 const palettes=[['00ff83','ffbb39','ff1810'],['ff9737','fff3bc','ffb44c'],['c3c9cf','ffffff','dddddd'],['487eff','d6abff','ad45ff']]
 function palette(){
  palettes[$('palette').selectedIndex].forEach((hex,i)=>{
   u['ABC'[i]].value.set('#'+hex)
   document.body.style.setProperty(['--g','--y','--r'][i],'#'+hex+'34')
  })
 }
 palette();$('palette').onchange=palette
 const model=(await new GLTFLoader().loadAsync(url)).scene;scene.add(model);model.updateMatrixWorld(true)
 const shared='uniform float phase,time,power,rough,spell,impact,finale,sun; uniform vec3 A,B,C,lamp; uniform vec2 light;'
 const meshes=[]
 model.traverse(o=>{if(o.isMesh)meshes.push(o)})
 const path=prepareSpiral(meshes)
 // Reflets de bandes lumineuses en espace caméra
 for(const m of meshes){
  let trim=/Champagne/.test(m.material.name)
  m.material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...u,trim:{value:+trim},mirror:{value:0}},vertexShader:`
 varying float progress; varying vec3 N,V,P;
 attribute vec3 reveal;
 void main(){
  progress=reveal.x;
  vec4 v=modelViewMatrix*vec4(position,1.);
  V=-v.xyz;N=normalMatrix*normal;P=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*v;
 }`,fragmentShader:shared+`
 varying float progress; varying vec3 N,V,P;uniform float trim,mirror;
 float panel(vec3 d,vec3 target,float width,float height){
  vec3 q=d-normalize(target);
  return exp(-dot(q.xz,q.xz)/(width*width)-q.y*q.y/(height*height));
 }
 void main(){
  float h=abs(P.y);
  if(progress>phase)discard;
  vec3 n=normalize(N),v=normalize(V),r=reflect(-v,n);
  float w=.075+.22*rough;
  float f=pow(1.-abs(dot(n,v)),3.);
  vec3 L=A*panel(r,vec3(-1.,.14,-.55),w,.87)+C*panel(r,vec3(1.,.1,-.48),w,.87)
   +B*panel(r,vec3(.05,.64,-1.),w*1.7,.65);
  vec3 spot=vec3(sin(light.x*2.6),light.y*1.7+(1.8-h)*.17,cos(light.x*2.6));
  L+=vec3(1.,.65,.16)*(1.13*panel(r,spot,w*1.48,.58)+.24*panel(r,spot,w*3.,1.)) + vec3(.32,.22,.11)*panel(r,spot,w*.71,.32);
  L+=vec3(.46,.43,.4)*panel(r,vec3(.32,1.,.2),.35,.13);
  vec3 col=vec3(.043,.04,.039)+.055*abs(n.y)+f*.17+power*L*(1.55-.7*rough);
  col=mix(col,col*vec3(1.,.8,.45)+vec3(.42,.287,.124)*power,trim);
  col+=vec3(1.,.69,.23)*power*1.25*(1.-smoothstep(0.,.012,phase-progress))*(1.-smoothstep(.993,1.,phase));
  if(spell>1.48){
   float delay=progress<impact?(impact-progress)/impact*.81:(progress-impact)/(1.-impact)*1.58;
   float d=spell-1.61-delay;
   float pulse=exp(-d*d*55.);
   float afterglow=smoothstep(-.1,.12,d)*(1.-smoothstep(.15,1.67,d));
   col+=vec3(1.,.59,.13)*(pulse*1.52+afterglow*(.22+.37*f+.21*trim));
  }
  if(sun>0.){
   vec3 delta=lamp-P;
   vec3 ray=mat3(viewMatrix)*normalize(delta);
   float falloff=3.5/(1.+dot(delta,delta));
   float reflection=pow(max(0.,dot(ray,r)),12.);
   col+=sun*vec3(1.,.56,.08)*falloff*(.1+.21*f+.22*trim+1.6*reflection);
  }
  if(finale>2.88){
   float delta=finale-3.18-1.95*(1.-progress);
   vec3 lightColor=mix(vec3(.06,1.,.53),vec3(1.,.69,.12),smoothstep(-.95,0.,P.x));
   lightColor=mix(lightColor,vec3(1.,.085,.08),smoothstep(.0,.95,P.x));
   col+=lightColor*(1.25*exp(-delta*delta*18.)+.26*smoothstep(-.12,.14,delta)*(1.-smoothstep(.25,1.75,delta)));
  }
  if(mirror>.5)col*=.31*exp(-h*4.)*(.76+.24*sin(gl_FragCoord.y*2.));
  gl_FragColor=vec4(col,1.);
 }`})
 }
 const reflection=model.clone();reflection.scale.y=-1;scene.add(reflection)
 reflection.traverse(o=>{if(o.isMesh){let m=o.material;o.material=m.clone();o.material.transparent=true;o.material.blending=T.AdditiveBlending;o.material.depthWrite=false;o.material.uniforms={...m.uniforms,mirror:{value:1}}}})
 // Points prélevés directement sur les surfaces du GLB
 const positions=[],seeds=[],timing=[],color=new T.Color(),p=new T.Vector3()
 for(const m of meshes){
  const sampler=new MeshSurfaceSampler(m).build(), count=m.geometry.attributes.position.count
  const total=count<500?500:count>15000?12500:2200
  for(let i=0;i<total;i++){
   sampler.sample(p,undefined,color);timing.push(color.r);p.applyMatrix4(m.matrixWorld);positions.push(...p.toArray());seeds.push(Math.random(),Math.random(),Math.random())
  }
 }
 for(let i=0;i<640;i++){timing.push(0);positions.push(.45+Math.random()*2,Math.random()*3.9,0);seeds.push(Math.random()+2,Math.random(),Math.random())}
 const geo=new T.BufferGeometry()
 geo.setAttribute('arrival',new T.Float32BufferAttribute(timing,1))
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,3))
 const dust=new T.Points(geo,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:shared+`
 attribute float arrival;attribute vec3 seed;varying vec3 tint;varying float orbiting;
 void main(){
  vec3 p=position;float a=seed.y*6.283;float opacity=1.;
  if(seed.x>1.){
   a+=time*(.08+.18*seed.z);
   p=vec3(p.x*cos(a),p.y+.08*sin(time+a),p.x*sin(a));
   opacity=(.79+.34*sin(time*1.8+seed.y*50.))*(.48+.85*seed.z);
  }else{
   float delta=phase-arrival;
   float q=1.-smoothstep(-.063,-.002,delta);
   a+=q*4.;
   p+=q*vec3(cos(a),seed.x*2.-1.,sin(a))*(.15+.7*seed.z);
   opacity=(.14+.36*seed.z)*smoothstep(-.063,-.016,delta)*(1.-smoothstep(.0,.025,delta))*(1.-smoothstep(.98,1.,phase));
  }
  if(opacity<.001){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
  vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
  gl_PointSize=seed.x>1.?clamp((52.+seed.z*101.)/-mv.z,5.,27.):clamp((24.+seed.z*52.)/-mv.z,1.,18.);
  vec3 c=seed.y<.18?A:seed.y>.82?C:B;
  float glow=exp(-5.*length(gl_Position.xy/gl_Position.w-light));
  orbiting=step(1.,seed.x); tint=mix(c,vec3(1.),.24+glow*.65)*opacity*power*(1.+glow*2.);
 }`,fragmentShader:`varying vec3 tint;varying float orbiting;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d);gl_FragColor=vec4(tint,mix(exp(-120.*r)+.14*exp(-18.*r),1.32*exp(-139.*r)+.24*exp(-21.*r),orbiting));}`}))
 dust.frustumCulled=false;scene.add(dust)
 const ribbon=meshes.reduce((a,b)=>a.geometry.attributes.position.count>b.geometry.attributes.position.count?a:b)
 const fly=await addLuma(scene,camera,canvas,u,reduced,path,ribbon)
 const card=createCard(),guide=createGuide(fly,card)
 let auto=!reduced,held=false,navigating=false,last=0,still=0,elapsed=0,done=reduced,clock=new T.Clock()
 const halo=document.createElement('div')
 halo.style.cssText='position:fixed;top:0;left:0;width:clamp(180px,44vmin,560px);aspect-ratio:1;border-radius:50%;pointer-events:none;z-index:1;mix-blend-mode:screen;background:radial-gradient(circle,#ffda7899 0%,#ffbe4255 8%,#ffac2536 23%,#fd901218 46%,transparent 70%)'
 document.body.append(halo)
 const aim=u.light.value.clone()
 canvas.onpointermove=e=>aim.set(2*(e.clientX-view.x)/view.w-1,1-2*(e.clientY-view.y)/view.h)
 canvas.addEventListener('pointerdown',canvas.onpointermove)
 // L’inertie continue après l’événement end de Three.js. Ne libérer le vol
 // qu’une fois le mouvement de la caméra devenu imperceptible.
 const before=new T.Vector3()
 orbit.addEventListener('start',()=>{
  held=navigating=true;still=0
  orbit.autoRotate=false
  fly.navigation('held')
 })
 function release(){
  if(!held)return
  held=false;still=0;last=performance.now()
  fly.navigation('settling')
 }
 orbit.addEventListener('end',release)
 window.addEventListener('blur',release)
 function updateView(dt,now){
  orbit.autoRotate=auto&&!fly.lockSpin()&&!fly.busy()&&!navigating&&done&&now-last>4000
  // Durée d’amortissement comparable sur un mobile lent et un écran rapide.
  orbit.dampingFactor=T.MathUtils.clamp(1-Math.exp(-12*dt),.06,.78)
  before.copy(camera.position)
  if(!fly.busy()||held)orbit.update(dt)
  if(navigating&&!held){
   const motion=camera.position.distanceTo(before)/camera.position.distanceTo(orbit.target)
   still=motion<.00010?still+dt:0
   if(still>=.12){
    navigating=false
    fly.navigation('free')
   }
  }
 }
 const toggle=(id,val)=>$(id).setAttribute('aria-pressed',val)
 toggle('spin',auto);$('spin').onclick=()=>toggle('spin',auto=!auto)
 $('again').onclick=()=>{silenceMagic();silenceVoice();finishSpiral();elapsed=0;done=false;fly.reset();guide.restart();unlockSpiral()}
 const panel=document.querySelector('aside')
 function menu(show){panel.hidden=!show;$('openMenu').setAttribute('aria-expanded',show)}
 $('openMenu').onclick=()=>menu(panel.hidden);canvas.onclick=()=>menu(false)
 function quiet(v){menu(false);document.body.classList.toggle('quiet',v);$('exit').hidden=!v}
 $('hideUI').onclick=()=>quiet(true);$('exit').onclick=()=>quiet(false)
 onkeydown=e=>{if(e.key==='Escape'&&!card.opened&&!e.defaultPrevented){quiet(false);fly.dismiss()}}
 $('cardDialog').addEventListener('cancel',e=>{e.preventDefault();card.close()})
 setupSound()
 let audio
 $('ambience').onclick=async()=>{
  if(!audio){
   audio=new AudioContext()
   for(let hz of [146.83,220,293.66,369.99,440.3]){
    let osc=audio.createOscillator(),gain=audio.createGain(),lfo=audio.createOscillator(),depth=audio.createGain()
    osc.frequency.value=hz;gain.gain.value=.017;lfo.frequency.value=hz/4200;depth.gain.value=.014
    lfo.connect(depth).connect(gain.gain);osc.connect(gain).connect(audio.destination);osc.start();lfo.start()
   }
   await audio.resume()
  }else if(audio.state==='running')await audio.suspend();else await audio.resume()
  toggle('ambience',audio.state==='running')
 }
 $('error').hidden=true
 renderer.setAnimationLoop(()=>{
  const dt=Math.min(clock.getDelta(),.1),now=performance.now()
  if(card.opened){if(!done)followSpiral(elapsed,true);guide.onModal();return}
  updateView(dt,now)
  if(!navigating)elapsed+=dt
  const phase=done?1:Math.min(1,elapsed/11.5)
  u.phase.value=phase;u.time.value+=dt;u.light.value.lerp(aim,1-Math.exp(-dt*9))
  u.power.value=$('power').value/100;u.rough.value=$('rough').value/100
  frameGifts(dt,fly.wide())
  centerGifts()
  if(fly.busy())last=now
  const glowLevel=fly(dt,phase)
  const {x,y}=u.light.value
  halo.style.transform='translate3d('+(view.x+(1+x)*view.w/2)+'px,'+(view.y+(1-y)*view.h/2)+'px,0) translate(-50%,-50%)'
  halo.style.opacity=Math.min(1,u.power.value*.9*glowLevel)
  reflection.visible=camera.position.y>0
  guide.update(phase)
  if(!done){
   if(phase<1)followSpiral(elapsed,navigating)
   else{finishSpiral();done=true}
  }
  renderer.render(scene,camera)
 })
}
start().catch(e=>{console.error(e);$('error').textContent='Impossible de lancer la scène. Vérifie que WebGL 2 et l’accélération graphique sont activés.'})
