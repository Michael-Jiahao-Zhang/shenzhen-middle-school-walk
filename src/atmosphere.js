import * as T from 'three'
const vs='varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
const fs=`
varying vec3 dir;
uniform sampler2D scattering;
uniform float evening;
const float tau=6.28318531;
void main(){
 vec3 d=normalize(dir);
 vec3 sunDir=normalize(mix(vec3(.48,.90,.62),vec3(-.82,.32,.46),evening));
 float c=max(0.,dot(d,sunDir)),h=max(d.y,0.);
 float altitude=asin(clamp(h,0.,1.));
 float azimuth=atan(d.z,d.x)/tau;
 vec4 p=textureLod(scattering,vec2(azimuth,altitude*4./tau),.42);
 float thin=1.-smoothstep(.02,.28,h);
 float forward=pow(c,4.);
 float lightSun=mix(p.g,p.b,evening);
 vec3 blue=mix(vec3(.026,.152,.43),vec3(.14,.192,.402),evening);
 vec3 glow=mix(vec3(.72,.867,1.07),vec3(1.33,.612,.305),evening);
 vec3 lowSky=mix(vec3(.62,.769,.903),vec3(.81,.535,.43),evening);
 vec3 sky=mix(blue,lowSky,exp(-h*3.92));
 vec3 tint=mix(vec3(1.,.91,.762),vec3(1.,.539,.215),evening);
 sky+=glow*(.225+.37*evening)*forward*(.7+.49*thin);
 sky+=tint*(.112+evening*.397)*pow(c,14.);
 vec3 shade=mix(vec3(.322,.415,.564),vec3(.314,.238,.269),evening);
 vec3 cloud=shade*(p.r*.77+.865*p.a)+lightSun*tint*(1.46+.75*forward+.54*pow(c,25.));
 float mist=smoothstep(.012,.22,h);
 vec3 result=sky*(1.-p.r*mist)+cloud*mist;
 result+=tint*(.66*pow(c,74.)+2.6*pow(c,816.)+21.*pow(c,18350.)+54.*smoothstep(.99994,.999959,c))*(1.-p.r*.918);
 if(d.y<0.)result=mix(result,vec3(.074,.094,.12),smoothstep(0.,.39,-d.y));
 gl_FragColor=vec4(result,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export async function atmosphere(){
 const raw=true,data=new Uint8Array(await window.campusBytes('sky'))
 const dome=new T.DataTexture(data,raw?4096:1,raw?1024:1,T.RGBAFormat)
 dome.magFilter=T.LinearFilter;dome.minFilter=T.LinearMipmapLinearFilter;dome.wrapS=T.RepeatWrapping;dome.generateMipmaps=true;dome.needsUpdate=true
 const material=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,side:T.BackSide,depthWrite:false,uniforms:{scattering:{value:dome},evening:{value:0}}})
 const sky=new T.Mesh(new T.SphereGeometry(5000,48,32),material)
 sky.frustumCulled=false;sky.renderOrder=-100
 return sky
}
