// Context outside the survey. The aerial atlas, building footprints, projected
// shadows and local avenues share a world frame. No parcel here is a survey.
import * as T from 'three'
export function farDistrict(scene,ng,low){
 const {sin,cos,abs,max}=Math
 let seed=ng?72197:13219
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const sheet=document.createElement('canvas'),size=low?1024:2048
 sheet.width=sheet.height=size
 const ctx=sheet.getContext('2d'),towers=[]
 ctx.fillStyle='#727878';ctx.fillRect(0,0,size,size)
 ctx.setTransform(size/4200,0,0,size/4200,size/2,size/2)
 const land=(x,z)=>{
  const t=T.MathUtils.smoothstep(max(abs(x),abs(z)),653,1070)
  return -.5+t*(135+48*sin(.009*x+.003*z)+17*sin(.021*z-.007*x)+20*cos(.014*x+.024*z)+12*sin(.033*x-.037*z)+7*cos(.079*x+.048*z))*(ng?1:.61)
 }
 const greys=['#918d85','#adada2','#888e8f','#8a9086','#949991']
 const crowns=['#627956','#7a8c61','#546e50','#637958','#758257']
 const pick=a=>a[~~(r()*a.length)]
 const yaw=ng?.271:-.072,c=cos(yaw),s=sin(yaw)
 for(let a=-2300;a<2300;){
  let W=87+73*r()
  for(let b=-2300;b<2300;){
   let D=75+59*r(),A=a+W/2,B=b+D/2;b+=D
   const x=c*A+s*B,z=c*B-s*A,range=max(abs(x),abs(z))
   if(range<352||range>2070)continue
   const width=W-9,depth=D-10,park=r()<.09+.19*T.MathUtils.smoothstep(land(x,z),51,128)
   ctx.save();ctx.translate(x,z);ctx.rotate(-yaw)
   ctx.fillStyle=park?'#62774f':pick(greys);ctx.fillRect(-width/2,-depth/2,width,depth)
   const n=width>113?3:2
   for(let j=0;j<n;j++)for(let k=0;k<2;k++){
    const u=width*((j+.5)/n-.5)+8*r()-4,v=depth*(k-.5)*.5+9*r()-4
    const px=x+c*u+s*v,pz=z+c*v-s*u,d=max(abs(px),abs(pz))
    const w=width/n*(.48+r()*.34),length=depth*(.20+.18*r())
    if(!park&&r()>.14){
     const h=11+21*r()+(ng?72:105)*r()**3,base=land(px,pz)
     ctx.fillStyle='#2630346b';ctx.fillRect(u-w/2-h*.35,v-length/2-h*.25,w+h*.35,length+h*.25)
     ctx.fillStyle=pick(['#b6b9ae','#a9a398','#bbc2c4','#c5bdb3'])
     ctx.fillRect(u-w/2,v-length/2,w,length)
     if(d>571&&d<(low?1220:1710)){
      const tone=.73+.32*r()
      towers.push([px,pz,w,length,base,h,tone])
      // Keep the original parcel stream. Offset rooftop plant in the local frame.
      const cap=h>38?5+r()*6:0
      const phase=Math.abs(Math.sin(px*3.111+pz*7.89))
      const plant=(a,b,u,v,H,color)=>towers.push([px+c*a+s*b,pz+c*b-s*a,u,v,base+h-.32,H,color,true])
      if(cap)plant(w*(phase-.5)*.44,length*.12,w*(.32+.3*phase),length*(.62-.3*phase),cap*(1.-phase*.42),tone*.86)
      if(phase<.63||cap&&phase>.9)plant(-w*.19,-length*.29,w*.29,length*.16,1.85+1.9*phase,tone*.71)
      if(phase>.56&&!low)plant(w*.23,-length*.25,w*.16,length*.22,2.58,tone*.94)
     }
    }
    for(let i=0;i<(park?11:5);i++){
     const U=park?u+(r()-.5)*width/n:(r()-.5)*width,V=park?v+(r()-.5)*depth*.5:(depth*.5-3)*(k===0?-1:1)+(r()-.5)*6
     const rad=3+r()*(park?12:5)
     ctx.fillStyle='#28313177';ctx.beginPath();ctx.arc(U-rad*.5,V-rad*.38,rad*1.17,0,6.284);ctx.fill()
     ctx.fillStyle=pick(crowns);ctx.beginPath();ctx.arc(U,V,rad,0,6.284);ctx.fill()
    }
   }
   ctx.restore()
  }
  a+=W
 }
 const atlas=new T.CanvasTexture(sheet);atlas.flipY=false
 const material=new T.MeshLambertMaterial({color:0xbebbb2})
 const mass=new T.InstancedMesh(new T.BoxGeometry(),material,towers.length),q=new T.Object3D()
 const traits=new Float32Array(towers.length*4)
 towers.forEach(([x,z,w,d,y,h,t,plant],i)=>{
  // Per-building constants keep mullions and roof colours anchored while moving.
  const seed=Math.abs(Math.sin(.417*x+.182*z)),style=plant?-1:Math.floor(seed*3.99)
  traits.set([style,2.65+1.54*Math.abs(Math.cos(z*.42)),3.08+.58*seed,seed],i*4)
  const bottom=h<11?0:4+Math.max(0,y*.32)
  q.position.set(x,y+(h-bottom)*.5,z);q.scale.set(w,h+bottom,d);q.rotation.y=yaw;q.updateMatrix()
  mass.setMatrixAt(i,q.matrix);mass.setColorAt(i,new T.Color(t,t*.997,t*.976))
 })
 mass.geometry.setAttribute('blockTraits',new T.InstancedBufferAttribute(traits,4))
 mass.name='Luohu • distant blocks'
 // Use the main eye height for both the main pass and reflected views.
 // Every tower at a given pixel uses the same threshold, so additional
 // buildings behind it cannot turn a partially covered pixel opaque.
 const coverage={value:0}
 material.onBeforeCompile=shader=>{
  shader.uniforms.towerCoverage=coverage
  shader.vertexShader='attribute vec4 blockTraits; varying vec4 blockStyle; varying vec3 plot;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   blockStyle=blockTraits;plot=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));`)
  shader.fragmentShader='uniform float towerCoverage; varying vec4 blockStyle; varying vec3 plot;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 cells=vec2(plot.x+plot.z,plot.y)/blockStyle.yz;
   float roof=abs((vec4(normalize(vNormal),0.)*viewMatrix).y);
   float style=blockStyle.x,seed=blockStyle.w;
   vec2 footprint=fwidth(cells);
   vec2 inset=abs(fract(cells)-.5);
   vec2 opening=vec2(style>2.5?.463:style>1.5?.26:.315,style<.5?.39:.272);
   vec2 aa=clamp(footprint*.54,.018,.48);
   vec2 coverage=1.-smoothstep(opening-aa,opening+aa,inset);
   float subpixel=smoothstep(.29,1.08,max(footprint.x,footprint.y));
   float glass=mix(coverage.x*coverage.y,4.*opening.x*opening.y,subpixel);
   float band=step(1.5,style)*(.5-.5*cos(cells.y*6.283))*(1.-subpixel);
   vec3 trim=mix(vec3(.74,.79,.8),vec3(.97,.81,.68),seed)*(.95-.09*band);
   vec3 panes=mix(vec3(.25,.327,.38),vec3(.39,.47,.51),seed);
   float shade=.5+.5*sin(floor(cells.x)*6.12+floor(cells.y)*1.8+seed*19.);
   panes*=1.+.22*(shade-.5)*(1.-subpixel);
   vec3 lid=mix(vec3(.485,.53,.55),vec3(.77,.72,.64),fract(seed*4.7));
   diffuseColor.rgb*=mix(style<0.?trim*.76:mix(trim,panes,glass),lid,roof);`)
   .replace('#include <fog_fragment>',`#include <fog_fragment>
    vec3 blockPos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    float beyond=max(abs(blockPos.x),abs(blockPos.z));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.09+.89*smoothstep(708.,1710.,beyond));
    if(towerCoverage<1.){
      float rank=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
      if(rank>=towerCoverage)discard;
    }
   `)
 }
 scene.add(mass)
 return {atlas,update(y){
  coverage.value=T.MathUtils.smoothstep(y,13,27)
  mass.visible=coverage.value>0
 },dispose(){mass.dispose();atlas.dispose()}}
}
