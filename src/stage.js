// Les coordonnées projetées, le pointeur et le halo partagent le même cadre.
export const view={x:0,y:0,w:0,h:0}
export function fit(canvas){
 const tall=matchMedia('(max-aspect-ratio:13/10)').matches
 const narrow=matchMedia('(max-height:520px), (max-width:900px)').matches
 const rail=!tall&&narrow
 view.x=rail?Math.round(innerWidth*.30):0
 view.y=tall?Math.min(78,Math.round(innerHeight*.102)):0
 view.w=innerWidth-view.x
 const band=tall?Math.min(204,Math.max(162,Math.round(innerHeight*.26))):0
 view.h=Math.max(100,innerHeight-view.y-band)
 document.documentElement.style.setProperty('--band',band+'px')
 canvas.style.left=view.x+'px';canvas.style.top=view.y+'px'
}
