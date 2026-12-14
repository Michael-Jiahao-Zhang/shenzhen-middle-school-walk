// Wind passes through the stand in world coordinates. Bending is applied
// in object space so that each rotated instance responds to the same gust.
export function breeze(scene){
 const seconds={value:0},done=new Set()
 scene.traverse(o=>{
  if(!o.isInstancedMesh||!o.material||done.has(o.material))return
  const lawn=o.name.startsWith('Lawn • ')&&!o.name.includes('fallen')
  const leaf=o.name.startsWith('Arboretum • foliage')
  const bush=o.name.startsWith('Arboretum • shrubs')
  if(!leaf&&!lawn&&!bush)return
  done.add(o.material)
  const m=o.material,prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-gust-'+(lawn?'blade':leaf?'leaf':'flower')
  m.onBeforeCompile=(s,r)=>{
   prior.call(m,s,r)
   s.uniforms.gustClock=seconds
   s.vertexShader='uniform float gustClock;\n'+s.vertexShader.replace('#include <project_vertex>',`
    vec3 hereWind=(instanceMatrix*vec4(transformed,1.)).xyz;
    float gustRange=dot(hereWind-cameraPosition,hereWind-cameraPosition);
    if(gustRange<2601.){
     float wave=dot(hereWind.xz,vec2(-1.086,.621))+.104*hereWind.y;
     float swell=sin(.52*wave+gustClock*1.68);
     float ripple=sin(wave*3.77+gustClock*4.114+hereWind.y*3.173);
     float beat=sin(1.19*wave+gustClock*2.62+hereWind.z*.96);
     float strength=(.658*swell+.241*ripple+.416*beat+.327)*(1.-smoothstep(690.,2601.,gustRange));
     float gain=${lawn?'min(.012,.0075*pow(max(0.,position.y*length(instanceMatrix[1].xyz))/.105,1.58))':leaf?'.028*smoothstep(.87,2.65,position.y)':'.011*smoothstep(-.62,.83,position.y)'};
     vec3 offset=vec3(strength,.119*ripple*strength,-.3*beat-.373*strength)*gain;
     mat3 baseWind=mat3(instanceMatrix);
     transformed+=vec3(dot(offset,baseWind[0]),dot(offset,baseWind[1]),dot(offset,baseWind[2]))/
       max(vec3(.000001),vec3(dot(baseWind[0],baseWind[0]),dot(baseWind[1],baseWind[1]),dot(baseWind[2],baseWind[2])));
    }
    #include <project_vertex>`)
  }
 })
 return seconds
}
