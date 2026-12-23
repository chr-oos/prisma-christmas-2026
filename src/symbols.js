import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const V=T.Vector3,tau=Math.PI*2,smooth=T.MathUtils.smoothstep
const gem=new T.IcosahedronGeometry(1,0),round=new T.IcosahedronGeometry(1,1)
function crystal(color,fade){
 return new T.ShaderMaterial({uniforms:{tint:{value:new T.Color(color)},fade},
 vertexShader:`varying vec3 N,P;
 void main(){N=normalMatrix*normal;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 N,P;uniform vec3 tint;uniform float fade;
 void main(){
  if(fade>0.&&fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005838))))<fade)discard;
  vec3 n=normalize(N);
  float a=dot(n,normalize(vec3(-.5,.84,.46)));
  float edge=pow(1.-abs(n.z),2.);
  float shine=pow(max(0.,dot(n,normalize(vec3(-.36,.49,.8)))),16.);
  float gleam=pow(max(0.,dot(n,normalize(vec3(.81,-.33,.48)))),12.);
  vec3 c=tint*(.14+1.09*max(a,0.)+.3*abs(a)+edge*1.68+.11*sin(P.y*39.));
  c+=vec3(1.,.89,.54)*(shine+gleam+.25*edge+.15*fade);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`})
}
function mesh(root,g,m,x=0,y=0,z=0){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);root.add(o);return o
}
// Réunir les détails fixes par matériau pour limiter les appels de rendu.
function batch(root,mat){
 const parts=[]
 function add(g,x=0,y=0,z=0){
  const p=g.index?g.toNonIndexed():g.clone()
  p.deleteAttribute('uv');parts.push(p.translate(x,y,z))
 }
 function line(points,r){
  add(new T.TubeGeometry(new T.CatmullRomCurve3(points),10,r,5,false))
 }
 function finish(){return mesh(root,mergeGeometries(parts),mat)}
 return {add,line,finish}
}
function baobab(root,gold,fade){
 const green=crystal(0x00934e,fade),trunk=batch(root,green),trim=batch(root,gold)
 const crown=new T.Group();root.add(crown)
 const leaves=batch(crown,green),edges=batch(crown,gold)
 const profile=[[.109,-.25],[.076,-.21],[.058,-.09],[.071,.008],[.104,.047]]
 trunk.add(new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),12))
 const at=(a,r,y)=>new V(r*Math.cos(a),y,r*Math.sin(a))
 for(let i=0;i<9;i++){
  const a=i*tau/9,d=i%3===0?.18:.255,y=i%3===0?.19:.125+.018*Math.sin(i*8)
  const path=[at(a,.033,-.062),at(a,.083,.026),at(a+.15,d*.8,.078),at(a,d,y)]
  trunk.line(path,.021)
  trim.line([at(a,.108,-.247),at(a+.17,.064,-.1),at(a,.084,.015),at(a+.15,d*.85,.067),at(a,d+.016,y)],.006)
  for(let k=-1;k<=1;k++){
   const p=at(a+k*.23,d-.035*Math.abs(k),y+.038+.019*k)
   leaves.add(gem.clone().scale(.108,.052,.086).rotateZ(.21*k).rotateY(a),...p.toArray())
   edges.line([p.clone().add(new V(-.078,.004,0)),p.clone().add(new V(0,.045,0)),p.clone().add(new V(.077,0,0))],.003)
  }
 }
 leaves.add(round.clone().scale(.157,.067,.154),0,.249,0)
 const wood=trunk.finish(),veins=trim.finish()
 leaves.finish();edges.finish()
 return (t,c)=>{
  const a=smooth(t,0,.82),b=smooth(t,.36,1.26)
  for(const o of [wood,veins]){o.scale.y=a;o.position.y=-.25*(1-a)}
  crown.scale.setScalar(b);crown.rotation.y=(1-b)*.48
  root.rotation.y=.25*Math.sin(c*.82)
 }
}
function lantern(root,gold,fade){
 const frame=batch(root,gold),bronze=batch(root,crystal(0xb46516,fade))
 const ring=(y,r,h,r2=r)=>frame.add(new T.CylinderGeometry(r,r2,h,6),0,y,0)
 ring(-.18,.155,.048,.088);ring(-.148,.176,.022);ring(-.122,.15,.016)
 ring(.133,.18,.025);ring(.166,.162,.024,.18);ring(.244,.051,.038,.097)
 bronze.add(new T.CylinderGeometry(.06,.165,.077,6),0,.204,0)
 frame.add(new T.TorusGeometry(.046,.009,6,24),0,.304,0)
 frame.add(gem.clone().scale(.039,.068,.039),0,-.229,0)
 const point=(a,y,r=.151)=>new V(r*Math.sin(a),y,r*Math.cos(a))
 for(let i=0;i<6;i++){
  const a=tau*i/6,b=a+tau/6
  frame.add(new T.CylinderGeometry(.009,.012,.277,6),...point(a,0).toArray())
  frame.line([point(a,.172,.17),point(a,.218,.11),point(a,.25,.055)],.007)
  for(const sign of [-1,1]){
   frame.line([point(a,.044*sign),point((a+b)/2,.112*sign,.136),point(b,.044*sign)],.006)
  }
 }
 frame.finish();bronze.finish()
 const core=mesh(root,round,crystal(0xffdc68,fade))
 return (t,c)=>{
  root.rotation.y=.53+.26*Math.sin(c*1.1)
  root.rotation.z=.066*Math.sin(c*1.9)
  const r=smooth(t,.22,.85)*(.083+.007*Math.sin(c*6))
  core.scale.set(r,r*1.45,r)
 }
}
function orbit(root,gold,fade){
 const ruby=crystal(0xd40122,fade)
 const pair=[0,1].map(()=>{
  const ball=mesh(root,round,ruby);ball.scale.setScalar(.089)
  mesh(ball,new T.TorusGeometry(1,.048,5,32),gold).rotation.x=1.26
  return ball
 })
 const p=new V()
 return (t,c,dot)=>{
  const f=smooth(t,.12,2.32)
  root.updateWorldMatrix(true,false)
  for(let i=0;i<2;i++){
   const ball=pair[i]
   for(let j=0;j<=96;j++){
    const a=t*2.35+i*Math.PI-j*.032
    p.set(.29*Math.cos(a),.143*Math.sin(a)*((1-f)+2*f*Math.cos(a)),.093*Math.sin(a))
    if(!j){ball.position.copy(p);ball.rotation.set(.5,c*1.7,a);continue}
    p.applyMatrix4(root.matrixWorld)
    dot(p,j%8===0?.11:.077,j%8===0?3:2,(.94-.59*j/96)*smooth(t,0,.55)*(1-fade.value))
   }
  }
 }
}
export function symbol(index,obj,h,lamp){
 const root=new T.Group(),fade={value:0};obj.add(root)
 const update=[baobab,lantern,orbit][index](root,crystal(0xf6981a,fade),fade)
 const q=new T.Quaternion(),p=new V()
 root.visible=false
 const run=(t,clock,camera,final=-1,dot)=>{
  fade.value=smooth(final,.06,.88)
  root.visible=t>.9&&fade.value<1
  if(!root.visible)return
  const f=smooth(t,.9,1.94)
  root.position.set(0,h-.09+f*((index===2?.818:.956)+.026*Math.sin(clock*2.3+index)),.07)
  root.scale.setScalar(f*(1+.1*Math.sin(f*Math.PI)))
  root.rotation.set(0,0,0)
  const roll=.32*(1-smooth(t-.9,.12,2.32))+.07*Math.sin(clock)
  if(index===2){
   obj.getWorldQuaternion(q)
   root.quaternion.copy(q.invert().multiply(camera.quaternion));root.rotateZ(roll)
  }
  update(t-.9,clock,dot)
  if(index===1){
   root.getWorldPosition(p)
   lamp.copy(p)
   const shine=smooth(t,1.33,1.94)*(1-smooth(t,2.17,3.79))*(1-fade.value)
   if(shine>0)for(let k=0;k<7;k++){
    const a=k*tau/7+.33*clock
    for(let j=0;j<30;j++){
     const r=j*.022
     dot(p,.07+.11*r,1,shine*.39*(1-j/30),Math.cos(a)*r,r*.37*Math.sin(2*a),Math.sin(a)*r)
    }
   }
   dot(p,1.65,1,(1-fade.value)*smooth(t,1.1,1.85)*(.52+.1*Math.sin(clock*6)))
  }
 }
 run.sample=points=>{
  root.updateWorldMatrix(true,true)
  const meshes=[]
  root.traverse(m=>{if(m.isMesh)meshes.push(m)})
  points.forEach((pt,j)=>{
   const m=meshes[j%meshes.length],a=m.geometry.attributes.position
   pt.fromBufferAttribute(a,Math.floor(Math.random()*a.count)).applyMatrix4(m.matrixWorld)
  })
 }
 return run
}
