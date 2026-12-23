import * as T from 'three'

// Repères du ruban de sapin.glb dans le plan XZ, en radians.
export const startAngle=2.6, sweep=4.45*Math.PI*2, tip=.93
export function prepareSpiral(meshes){
 const n=400, height=new Float64Array(n+1), radius=new Float64Array(n+1), hits=new Uint32Array(n+1)
 for(const m of meshes){
  const g=m.geometry,p=g.attributes.position, data=new Float32Array(p.count*3)
  g.computeBoundingBox()
  const star=g.boundingBox.min.y>3
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z)
   // La hauteur et le rayon identifient la spire. L'angle donne le point précis.
   const near=.5*((y-.093)/3.15+1-r/1.375), angle=startAngle-Math.atan2(z,x)
   const turn=Math.round((near*sweep-angle)/(2*Math.PI))
   const t=T.MathUtils.clamp((angle+2*Math.PI*turn)/sweep,0,1)
   data[i*3]=star?tip+.0699*T.MathUtils.clamp((y-3.11)/.60,0,1):t*tip
   if(p.count>15000){
    const k=Math.round(t*n)
    height[k]+=y;radius[k]+=r;hits[k]++
   }
  }
  // MeshSurfaceSampler interpole le canal rouge pour synchroniser les étincelles.
  g.setAttribute('color',new T.BufferAttribute(data,3))
  g.setAttribute('reveal',g.attributes.color)
 }
 const points=[]
 for(let i=0;i<=n;i++){
  let h=0,r=0,c=0
  for(let k=Math.max(0,i-5);k<=Math.min(n,i+5);k++){
   const w=6-Math.abs(k-i)
   h+=w*height[k];r+=w*radius[k];c+=w*hits[k]
  }
  points.push(new T.Vector2(r/c,h/c))
 }
 return (t,v)=>{
  const u=t*n,k=Math.min(n-1,Math.floor(u))
  return v.lerpVectors(points[k],points[k+1],u-k)
 }
}
