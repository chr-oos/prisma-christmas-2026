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
 orbit.enablePan=false;orbit.enableDamping=true;orbit.minPolarAngle=.38;orbit.maxPolarAngle=1.68;orbit.autoRotateSpeed=.56
 function home(){
  let aspect=innerWidth/innerHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(innerWidth,innerHeight)
  camera.aspect=aspect;camera.updateProjectionMatrix()
  let d=Math.max(aspect<.9?10.5:8.95,6.2/aspect)
  camera.position.set(0,1.35,d);orbit.target.set(0,1.78,0);orbit.minDistance=3;orbit.maxDistance=d*1.65;orbit.update()
 }
 home();addEventListener('resize',home);canvas.ondblclick=home;$('reset').onclick=home
 const u={time:{value:0},phase:{value:0},light:{value:new T.Vector2(-.22,.23)},power:{value:1},rough:{value:.28},A:{value:new T.Color()},B:{value:new T.Color()},C:{value:new T.Color()}}
 const palettes=[['00ff83','ffbb39','ff1810'],['ff9737','fff3bc','ffb44c'],['c3c9cf','ffffff','dddddd'],['487eff','d6abff','ad45ff']]
 function palette(){
  palettes[$('palette').selectedIndex].forEach((hex,i)=>{
   u['ABC'[i]].value.set('#'+hex)
   document.body.style.setProperty(['--g','--y','--r'][i],'#'+hex+'34')
  })
 }
 palette();$('palette').onchange=palette
 const model=(await new GLTFLoader().loadAsync(url)).scene;scene.add(model);model.updateMatrixWorld(true)
 const shared='uniform float phase,time,power,rough; uniform vec3 A,B,C; uniform vec2 light;'
 const meshes=[]
 model.traverse(o=>{if(o.isMesh)meshes.push(o)})
 // Reflets de bandes lumineuses en espace caméra
 for(const m of meshes){
  let trim=/Champagne/.test(m.material.name)
  m.material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...u,trim:{value:+trim},mirror:{value:0}},vertexShader:`
 varying vec3 N,V,P;
 void main(){
  vec4 v=modelViewMatrix*vec4(position,1.);
  V=-v.xyz;N=normalMatrix*normal;P=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*v;
 }`,fragmentShader:shared+`
 varying vec3 N,V,P;uniform float trim,mirror;
 float panel(vec3 d,vec3 target,float width,float height){
  vec3 q=d-normalize(target);
  return exp(-dot(q.xz,q.xz)/(width*width)-q.y*q.y/(height*height));
 }
 void main(){
  float h=abs(P.y);
  if(h>phase*5.6-1.8)discard;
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
  if(mirror>.5)col*=.31*exp(-h*4.)*(.76+.24*sin(gl_FragCoord.y*2.));
  gl_FragColor=vec4(col,1.);
 }`})
 }
 const reflection=model.clone();reflection.scale.y=-1;scene.add(reflection)
 reflection.traverse(o=>{if(o.isMesh){let m=o.material;o.material=m.clone();o.material.transparent=true;o.material.blending=T.AdditiveBlending;o.material.depthWrite=false;o.material.uniforms={...m.uniforms,mirror:{value:1}}}})
 // Points prélevés directement sur les surfaces du GLB
 const positions=[],seeds=[],p=new T.Vector3()
 for(const m of meshes){
  const sampler=new MeshSurfaceSampler(m).build(), count=m.geometry.attributes.position.count
  const total=count<500?500:count>15000?12500:2200
  for(let i=0;i<total;i++){
   sampler.sample(p);p.applyMatrix4(m.matrixWorld);positions.push(...p.toArray());seeds.push(Math.random(),Math.random(),Math.random())
  }
 }
 for(let i=0;i<640;i++){positions.push(.45+Math.random()*2,Math.random()*3.9,0);seeds.push(Math.random()+2,Math.random(),Math.random())}
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,3))
 const dust=new T.Points(geo,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:shared+`
 attribute vec3 seed;varying vec3 tint;varying float orbiting;
 void main(){
  vec3 p=position;float a=seed.y*6.283;float opacity=1.;
  if(seed.x>1.){
   a+=time*(.08+.18*seed.z);
   p=vec3(p.x*cos(a),p.y+.08*sin(time+a),p.x*sin(a));
   opacity=(.79+.34*sin(time*1.8+seed.y*50.))*(.48+.85*seed.z);
  }else{
   float q=1.-smoothstep(.02+.26*p.y/3.8+.1*seed.x,.54+.34*p.y/3.8+.09*seed.x,phase);
   a+=q*5.;
   p=mix(p,vec3(cos(a)*(1.+3.*seed.z),seed.x*5.-.6,sin(a)*(1.+3.*seed.z)),q);
   opacity=(.3+.7*seed.z)*(1.-smoothstep(.3,.38,phase-position.y/5.6));
  }
  vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
  gl_PointSize=seed.x>1.?clamp((52.+seed.z*101.)/-mv.z,5.,27.):clamp((24.+seed.z*52.)/-mv.z,1.,18.);
  vec3 c=seed.y<.18?A:seed.y>.82?C:B;
  float glow=exp(-5.*length(gl_Position.xy/gl_Position.w-light));
  orbiting=step(1.,seed.x); tint=mix(c,vec3(1.),.24+glow*.65)*opacity*power*(1.+glow*2.);
 }`,fragmentShader:`varying vec3 tint;varying float orbiting;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d);gl_FragColor=vec4(tint,mix(exp(-120.*r)+.14*exp(-18.*r),1.32*exp(-139.*r)+.24*exp(-21.*r),orbiting));}`}))
 dust.frustumCulled=false;scene.add(dust)
 let auto=!reduced,held=false,last=0,begin=performance.now(),replay=false,done=reduced,from=1,clock=new T.Clock()
 const halo=document.createElement('div')
 halo.style.cssText='position:fixed;top:0;left:0;width:clamp(180px,44vmin,560px);aspect-ratio:1;border-radius:50%;pointer-events:none;z-index:1;mix-blend-mode:screen;background:radial-gradient(circle,#ffda7899 0%,#ffbe4255 8%,#ffac2536 23%,#fd901218 46%,transparent 70%)'
 document.body.append(halo)
 const aim=u.light.value.clone()
 canvas.onpointermove=e=>aim.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight)
 canvas.addEventListener('pointerdown',canvas.onpointermove)
 orbit.addEventListener('start',()=>held=true);orbit.addEventListener('end',()=>{held=false;last=performance.now()})
 const toggle=(id,val)=>$(id).setAttribute('aria-pressed',val)
 toggle('spin',auto);$('spin').onclick=()=>toggle('spin',auto=!auto)
 $('again').onclick=()=>{begin=performance.now();from=u.phase.value;done=false;replay=true}
 const panel=document.querySelector('aside')
 function menu(show){panel.hidden=!show;$('openMenu').setAttribute('aria-expanded',show)}
 $('openMenu').onclick=()=>menu(panel.hidden);canvas.onclick=()=>menu(false)
 function quiet(v){menu(false);document.body.classList.toggle('quiet',v);$('exit').hidden=!v}
 $('hideUI').onclick=()=>quiet(true);$('exit').onclick=()=>quiet(false)
 onkeydown=e=>{if(e.key==='Escape')quiet(false)}
 let audio
 $('sound').onclick=async()=>{
  if(!audio){
   audio=new AudioContext()
   for(let hz of [146.83,220,293.66,369.99,440.3]){
    let osc=audio.createOscillator(),gain=audio.createGain(),lfo=audio.createOscillator(),depth=audio.createGain()
    osc.frequency.value=hz;gain.gain.value=.017;lfo.frequency.value=hz/4200;depth.gain.value=.014
    lfo.connect(depth).connect(gain.gain);osc.connect(gain).connect(audio.destination);osc.start();lfo.start()
   }
   await audio.resume()
  }else if(audio.state==='running')await audio.suspend();else await audio.resume()
  toggle('sound',audio.state==='running')
 }
 $('error').hidden=true
 renderer.setAnimationLoop(()=>{
  const dt=Math.min(clock.getDelta(),.1),now=performance.now(),t=(now-begin)/1000
  let phase=done?1:replay&&t<1.9?from*(1-t/1.9):Math.min(1,(t-(replay?1.9:0))/5.8)
  u.phase.value=phase;u.time.value+=dt;u.light.value.lerp(aim,1-Math.exp(-dt*9))
  u.power.value=$('power').value/100;u.rough.value=$('rough').value/100
  const {x,y}=u.light.value
  halo.style.transform='translate3d('+((1+x)*50)+'vw,'+((1-y)*50)+'vh,0) translate(-50%,-50%)'
  halo.style.opacity=Math.min(1,u.power.value*.9)
  orbit.autoRotate=auto&&!held&&phase===1&&now-last>4000;orbit.update(dt)
  reflection.visible=camera.position.y>0
  if(phase===1)done=true; renderer.render(scene,camera)
 })
}
start().catch(e=>{console.error(e);$('error').textContent='Impossible de lancer la scène. Vérifie que WebGL 2 et l’accélération graphique sont activés.'})
