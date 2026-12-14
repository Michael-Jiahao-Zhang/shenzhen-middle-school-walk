import * as THREE from 'three'
// Two irradiance volumes, XZY texture axes. Alpha carries upper hemisphere visibility.
export async function lightField(site){
 const buffer=await window.campusBytes(site+'-gi')
 const length=320*240*28*4
 if(buffer.byteLength!==length*2)throw Error('Irradiance data mismatch')
 const sources=[0,1].map(i=>{
   const t=new THREE.Data3DTexture(new Uint8Array(buffer,length*i,length),320,240,28)
   t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType
   t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true
   return t
 })
 const giTex={value:sources[0]},giScale={value:.4}
 const sight=new THREE.Vector3()
 function meter(pos){
   const x=pos.x/1.8+160,z=pos.z/1.8+120,y=(pos.y-.38)/1.5
   if(x<0||x>=319||z<0||z>=239||y<0||y>=27)return 1
   const i=Math.floor(x),j=Math.floor(z),k=Math.floor(y)
   const data=giTex.value.image.data
   let sky=0
   for(let a=0;a<=1;a++)for(let b=0;b<=1;b++)for(let c=0;c<=1;c++)
     sky+=data[4*(i+a+320*(j+b+240*(k+c)))+3]/255*(1-Math.abs(x-i-a))*(1-Math.abs(z-j-b))*(1-Math.abs(y-k-c))
   return 1+.51*Math.pow(Math.max(0,1-sky),3.35)
 }
 return {
  exposure(pos,direction){
   return .62*meter(pos)+.24*meter(sight.copy(pos).addScaledVector(direction,2.4))+.14*meter(sight.copy(pos).addScaledVector(direction,6.3))
  },
  warm(v){giTex.value=sources[+v];giScale.value=v?1/3.25:.4},
  dispose(){sources.forEach(t=>t.dispose())},
  inject(shader,leaf){
   Object.assign(shader.uniforms,{giTex,giScale})
   const point=leaf?'grovPos':'cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz'
   const source=`
    vec3 giN=normalize((vec4(nonPerturbedNormal,0.)*viewMatrix).xyz);
    vec3 giPoint=${point};
    vec3 giCell=((giPoint+giN*vec3(.32,.27,.32)).xzy-vec3(-288.,-216.,.38))/vec3(1.8,1.8,1.5);
    vec3 giUV=(giCell+.5)/vec3(320.,240.,28.);
    float giFade=1.-smoothstep(.418,.499,max(max(abs(giUV.x-.5),abs(giUV.y-.5)),giUV.z-.5));
    vec4 giL=texture(giTex,giUV);
    // Hemisphere-facing probes. Reject bright samples across occluders
    // when sky visibility differs strongly from the surface cell.
    vec3 giStep=giN.xzy/vec3(320.,240.,28.);
    vec4 front=texture(giTex,giUV+giStep*.68);
    vec4 lower=texture(giTex,giUV+giStep*.5-vec3(0.,0.,.026));
    float support=1.-smoothstep(.14,.51,abs(front.a-giL.a));
    giL=mix(giL,front,.36*support);
    float giSky=smoothstep(.0,1.13,giL.a);
    float floorWeight=(1.-smoothstep(-.85,.88,giN.y))*(1.-smoothstep(.13,.49,abs(lower.a-giL.a)));
    giL.rgb=mix(giL.rgb,lower.rgb,.62*floorWeight);
    vec3 giLit=reflectedLight.indirectDiffuse;
    vec3 giBounce=giL.rgb*giScale;
    // Weight the lower hemisphere more strongly on soffits and walls.
    giLit*=.57+.345*giSky;
    vec3 reflectedGround=mix(vec3(1.,.68,.42),vec3(1.,.86,.68),smoothstep(.31,.4,giScale));
    giLit+=diffuseColor.rgb*reflectedGround*(.021+.057*floorWeight)*(1.-giSky);
    giLit+=diffuseColor.rgb*giBounce*(.94-.50*giN.y);
    reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,giLit,giFade*${leaf?'.58':'1.'});
    reflectedLight.indirectSpecular*=mix(1.,.49+.51*giSky,giFade);
   `
   shader.fragmentShader='uniform highp sampler3D giTex;uniform float giScale;\n'+shader.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+source)
  }
 }
}
