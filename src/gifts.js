import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import asset from './coffret.glb'
import diffuse from './papier.jpg'
import finish from './finitions.jpg'

// Conversion du FBX fourni. Les trois paquets partagent les mêmes maillages et textures.
export async function makeGifts(scene){
 const loader=new T.TextureLoader()
 const [model,albedo,channels]=await Promise.all([
  new GLTFLoader().loadAsync(asset),loader.loadAsync(diffuse),loader.loadAsync(finish)
 ])
 for(const texture of [albedo,channels]){
  texture.flipY=false;texture.anisotropy=4;texture.needsUpdate=true
 }
 const set=new T.Group()
 set.name='Les présents de Luma';scene.add(set)
 const geo=name=>model.scene.getObjectByName(name).geometry
 const belt=mergeGeometries([geo('Belt_X'),geo('Belt_Z')])
 // Les extrémités des bandes sont dissimulées sous le rebord de la boîte.
 const pos=belt.attributes.position
 for(let i=0;i<pos.count;i++)pos.setY(i,Math.min(pos.getY(i),-.405))
 const cross=mergeGeometries([geo('Top_X'),geo('Top_Z')])
 const shadow=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.003,.002,.001,.96*exp(-18.*dot(v,v)));}'
 })
 const plane=new T.PlaneGeometry(1,1)
 function surface(color,gold,pulse,mirror=false){
  return new T.ShaderMaterial({
   side:mirror?T.BackSide:T.DoubleSide,depthWrite:true,transparent:mirror,
   blending:mirror?T.AdditiveBlending:T.NormalBlending,
   uniforms:{albedo:{value:albedo},channels:{value:channels},tint:{value:new T.Color(color)},
    foil:{value:+gold},pulse,mirror:{value:+mirror}},
   vertexShader:`
    varying vec2 tex;varying vec3 N,V,local;varying float level;uniform float mirror;
    void main(){
     vec4 w=modelMatrix*vec4(position,1.);
     local=position;level=w.y;tex=uv;N=normalMatrix*normal;V=-(viewMatrix*w).xyz;
     if(mirror>.5)w.y=-w.y;
     gl_Position=projectionMatrix*viewMatrix*w;
    }`,
   fragmentShader:`
    varying vec2 tex;varying vec3 N,V,local;varying float level;
    uniform sampler2D albedo,channels;uniform vec3 tint;uniform float foil,pulse,mirror;
    float softbox(vec3 r,vec3 lamp,vec2 size){
     vec3 d=r-normalize(lamp);return exp(-dot(d.xz,d.xz)/size.x-d.y*d.y/size.y);
    }
    void main(){
     vec3 n=normalize(N),v=normalize(V);if(dot(n,v)<0.)n=-n;
     vec3 r=reflect(-v,n);
     vec3 texel=texture2D(albedo,tex).rgb;
     vec2 maps=texture2D(channels,tex).gb;
     float rough=.15+.64*maps.x,metal=clamp(.67*foil+.48*maps.y,0.,1.);
     float ndv=max(0.,dot(n,v));
     float edge=pow(1.-ndv,3.);
     vec3 base=pow(texel,vec3(2.2))*tint;
     float key=max(0.,dot(n,normalize(vec3(-.65,1.,.68))));
     float fill=max(0.,dot(n,normalize(vec3(.86,.3,.4))));
     float s=.012+.25*rough*rough;
     float spec=softbox(r,vec3(-.8,.55,.54),vec2(s,.44))*1.35
               +softbox(r,vec3(.94,.2,-.28),vec2(.75*s,.62))
               +softbox(r,vec3(.2,.88,.5),vec2(.42,s))*.92
               +softbox(r,vec3(-.46,.07,-.86),vec2(s,.7))*.96;
     vec3 glint=mix(vec3(.085),vec3(1.,.64,.26),metal);
     vec3 col=base*(.29+key*.95+fill*.49+edge*.21+foil*.55);
     col+=glint*(spec*(1.12-.45*rough)+edge*.16);
     // Ombre portée sous le rebord et le long du ruban de satin.
     float shadow=1.-smoothstep(.0,.16,abs(local.y+.418));
     float band=min(abs(local.x),abs(local.z));
     float overlap=exp(-18.*max(0.,band-.19));
     float grain=fract(52.982*fract(dot(floor(tex*1536.),vec2(.06711,.005838))));
     col*=1.-.28*shadow*step(local.y,-.397);
     col*=1.-(1.-foil)*(.23*overlap+.046*grain);
     col*=.43+.57*smoothstep(0.,.23,level);
     col+=pulse*(.26+foil*.45)*vec3(1.,.51,.13);
     if(mirror>.5){
       if(cameraPosition.y<0.)discard;
       gl_FragColor=vec4(sqrt(col),.38*exp(-level*6.)*(.8+.2*sin(gl_FragCoord.y*2.)));return;
     }
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
    }`
  })
 }
 function make(x,z,turn,w,h,paper,ribbon){
  const obj=new T.Group(),base=new T.Group(),hinge=new T.Group(),lid=new T.Group()
  const pulse={value:0},wrapMat=surface(paper,false,pulse),satin=surface(ribbon,true,pulse)
  const scale=w/2.21,sy=h/1.81
  const holder=new T.Group()
  holder.scale.set(scale,sy,scale);obj.add(holder)
  base.position.y=1.639;holder.add(base)
  hinge.position.set(0,1.22,-.994);holder.add(hinge)
  lid.position.set(0,.419,.994);hinge.add(lid)
  function part(parent,g,mat){
   const mesh=new T.Mesh(g,mat);parent.add(mesh);return mesh
  }
  const wrap=part(base,geo('Box'),wrapMat),cap=part(lid,geo('Lid'),wrapMat)
  part(base,belt,satin);part(lid,cross,satin)
  const paperReflection=surface(paper,false,pulse,true)
  const foilReflection=surface(ribbon,true,pulse,true)
  part(base,geo('Box'),paperReflection)
  part(base,belt,foilReflection)
  part(lid,geo('Lid'),paperReflection)
  part(lid,cross,foilReflection)
  const bow=new T.Group()
  bow.position.y=.19;lid.add(bow)
  const loops=['Loop_L','Loop_R'].map(name=>part(bow,geo(name),satin))
  const knot=part(bow,geo('Knot'),satin)
  for(const m of [...loops,knot]){
   m.position.y=-.19
   part(m,m.geometry,foilReflection)
  }
  const liner=part(lid,new T.BoxGeometry(2.04,.045,1.92),new T.MeshStandardMaterial({color:paper,roughness:.66}))
  liner.position.y=-.37
  const inside=part(base,new T.BoxGeometry(1.79,.01,1.645),new T.MeshBasicMaterial({color:0xffce77}))
  inside.position.y=-.59
  const shade=part(obj,plane,shadow)
  shade.rotation.x=-Math.PI/2;shade.scale.set(w*2.2,w*2.1,1)
  obj.position.set(x,.005,z);obj.rotation.y=turn
  obj.visible=false;set.add(obj)
  const light=new T.Color(0xffdb94)
  function open(t,hover){
   const smooth=T.MathUtils.smoothstep
   const lift=smooth(t,.42,1.37),spark=smooth(t,0,.18)*(1-smooth(t,.18,.82))
   pulse.value=.31*hover+spark*.91+.24*Math.sin(Math.PI*lift)
   // Les boucles s’écartent et se relâchent puis restent sur le couvercle.
   for(let i=0;i<2;i++){
    const k=i?1:-1,loose=smooth(t,.02+i*.06,.58+i*.06)
    const loop=loops[i]
    loop.position.x=k*.055*loose
    loop.rotation.z=-k*.095*loose
    loop.scale.set(1+.11*loose,1-.22*loose+.15*spark,1)
    loop.position.y=-.19*loop.scale.y+.095*loose
   }
   knot.scale.setScalar(1+.12*spark)
   hinge.position.y=1.22+.052*hover+.61*Math.sin(lift*Math.PI)+.08*lift
   hinge.position.z=-.994-.26*lift
   hinge.rotation.x=-2.42*lift-.11*Math.sin(lift*Math.PI)
   inside.material.color.setHex(0x3b1d09).lerp(light,Math.min(1,.24+spark*.66+.75*Math.sin(lift*Math.PI)))
  }
  return {obj,h,wrap,cap,open,pickable:[wrap,cap,knot,...loops],aim:new T.Vector3(0,1.90*sy,0)}
 }
 const items=[
  make(-1.52,1.60,.36,.54,.47,0x018460,0xfff2c4),
  make(0,2.45,-.18,.46,.345,0xe9a443,0xfff9ee),
  make(1.52,1.60,-.38,.56,.42,0xc51137,0xffefbf)
 ]
 return {set,items}
}
