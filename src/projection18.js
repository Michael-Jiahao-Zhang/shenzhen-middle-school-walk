import * as T from 'three'
// Nearest characters cast ground silhouettes from their animated landmarks.
// An atlas avoids re-rendering the entire static campus shadow map per step.
export function shadows(group,low){
 const grid=low?2:4,cell=low?128:192,N=grid*grid
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=cell*grid
 const texture=new T.CanvasTexture(canvas)
 texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
 const ctx=canvas.getContext('2d')
 const geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 const map=new T.InstancedBufferAttribute(new Float32Array(N*2),2)
 geo.setAttribute('atlasPos',map)
 const mat=new T.MeshBasicMaterial({map:texture,color:0x1a1c2c,transparent:true,opacity:.34,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 mat.onBeforeCompile=s=>{
  s.vertexShader='attribute vec2 atlasPos;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv=(atlasPos+vMapUv)/'+grid+'.0;')
 }
 const draw=new T.InstancedMesh(geo,mat,N)
 draw.count=0;draw.frustumCulled=false;group.add(draw)
 let p=new T.Vector3(),m=new T.Matrix4()
 function begin(){
  if(draw.count)ctx.clearRect(0,0,canvas.width,canvas.height)
  draw.count=0
 }
 function cast(root,P,a,x,y,z,warm){
  let i=draw.count
  if(i>=N)return false
  const dx=warm?2.56:-.533,dz=warm?-1.44:-.689,w=warm?6.45:3.18,h=warm?4.16:3.33
  const midX=x+dx*.87*a.size,midZ=z+dz*.87*a.size
  const u=i%grid,v=Math.floor(i/grid)
  map.setXY(i,u,grid-v-1)
  draw.setMatrixAt(i,m.makeScale(w,1,h).setPosition(midX,y+.012,midZ))
  draw.count++
  ctx.save();ctx.translate((u+.5)*cell,(v+.5)*cell)
  ctx.beginPath();ctx.rect(-cell/2+1,-cell/2+1,cell-2,cell-2);ctx.clip()
  ctx.scale(cell/w,cell/h)
  ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#fff'
  function point(k,X,Y,Z=0){
   p.set(X,Y,Z).applyMatrix4(P[k]).applyMatrix4(root)
   return [p.x-midX+dx*(p.y-y),p.z-midZ+dz*(p.y-y)]
  }
  function path(width,...points){
   ctx.beginPath();ctx.lineWidth=width*a.size;ctx.moveTo(...points[0])
   for(let q of points.slice(1))ctx.lineTo(...q)
   ctx.stroke()
  }
  path(.331,point('body',0,.919),point('body',0,1.31))
  if(a.id<12&&![9,10].includes(a.id))path(.28,point('body',0,1.047,-.159),point('body',0,1.301,-.159))
  path(.124,point('body',0,1.34),point('head',0,1.62))
  path(.201,point('head',0,1.57),point('head',0,1.66))
  for(let s of [-1,1]){
   let arm=a.sx*.211*s,hip=.094*s
   path(.13,point('body',s*.128,1.371),point('upper'+s,arm,1.359),point('upper'+s,arm,1.079))
   path(.091,point('lower'+s,arm,1.08),point('lower'+s,arm,.753))
   path(.174,point('thigh'+s,hip,.902),point('thigh'+s,hip,.476))
   path(a.id>=12&&a.id<16?.1:.14,point('shin'+s,hip,.476),point('shin'+s,hip,.084))
   path(.109,point('shoe'+s,hip,.056,-.02),point('shoe'+s,hip,.037,.139))
  }
  ctx.restore();return true
 }
 return {begin,cast,end(){draw.visible=!!draw.count;if(draw.visible){draw.instanceMatrix.needsUpdate=map.needsUpdate=texture.needsUpdate=true}}}
}
