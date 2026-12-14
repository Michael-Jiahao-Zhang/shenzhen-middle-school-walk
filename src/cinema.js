import * as T from 'three'
// The baked field carries large-scale transport. Gather contact shadows and a short-range
// diffuse contribution from the linear HDR target, then denoise only those two signals.
export function cinema(R,scene,camera,low){
 const color=R.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
 const rt=new T.WebGLRenderTarget(16,16,{type:color,depthTexture:new T.DepthTexture(16,16),samples:low?0:4})
 const local=new T.WebGLRenderTarget(16,16,{depthBuffer:false,type:T.UnsignedByteType})
 const film=new T.WebGLRenderTarget(16,16,{depthBuffer:false,type:color})
 const dim=new T.Vector2()
 const blend={value:1},plate={value:film.texture}
 const fullscreen=new T.Scene(),screenCamera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={portrait:{value:0},blend,plate,colorBuf:{value:rt.texture},contactBuf:{value:local.texture},zBuf:{value:rt.depthTexture},size:{value:dim},range:{value:new T.Vector2()},proj:{value:new T.Vector2()}}
 const header=`varying vec2 coord;
  uniform sampler2D colorBuf,zBuf;
  uniform vec2 size,range,proj;
  float zdist(vec2 uv){float z=texture2D(zBuf,uv).r;return range.x*range.y/(range.y-z*(range.y-range.x));}
  vec3 pointAt(vec2 uv){return vec3((uv*2.-1.)*proj,-1.)*zdist(uv);}`
 const pass=source=>new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:header+source})
 const gather=pass(`
  void main(){
    vec3 p=pointAt(coord);
    if(p.z< -215.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
    vec2 dx=vec2(1./size.x,0.),dy=vec2(0.,1./size.y);
    vec3 a=pointAt(coord+dx)-p,b=p-pointAt(coord-dx),c=pointAt(coord+dy)-p,d=p-pointAt(coord-dy);
    vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
    float angle=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
    vec2 v=vec2(cos(angle),sin(angle));
    float radius=clamp(.89-.015*p.z,.75,3.8);
    float r=clamp(.5*radius/(-p.z*proj.y)*size.y,4.,78.);
    float j=0.;vec3 bleed=vec3(0.);
    for(int i=0;i<16;i++){
      float f=(float(i)+.53)/16.;
      vec2 uv=coord+(max(1.7,r*f*f)*v)/size;
      vec3 mp=pointAt(uv)-p;
      float dist=length(mp);
      float w=max(0.,dot(n,mp)/(dist+.0001)-.093)*max(0.,1.-dist/radius);
      j+=w;
      bleed+=w*clamp(texture2D(colorBuf,uv).rgb,vec3(0.),vec3(1.4));
      v=mat2(-.737369,.67549,-.67549,-.737369)*v;
    }
    float fade=1.-smoothstep(120.,215.,-p.z);
    gl_FragColor=vec4(bleed*fade*.217,max(.49,1.-j*.176*fade));
  }`)
 const compose=pass(`uniform sampler2D contactBuf; uniform float blend,portrait;
  void main(){
    float base=zdist(coord);
    vec3 rgb=texture2D(colorBuf,coord).rgb;
    vec4 occ=texture2D(contactBuf,coord)*1.5;
    float weight=1.5;
    vec3 bloom=vec3(0.);
    for(int i=0;i<8;i++){
      float a=6.28318*float(i)/8.;
      vec2 off=vec2(cos(a),sin(a))/size;
      vec2 uv=coord+off*1.65;
      float r=abs(zdist(uv)-base)/(.011+.0051*base);
      float w=1./(1.+r*r);
      occ+=texture2D(contactBuf,uv)*w;weight+=w;
      bloom+=max(vec3(0.),texture2D(colorBuf,coord+off*5.).rgb-1.12);
    }
    occ/=weight;
    // A depth-gated pupil gather keeps the metal silhouette in focus. Reject
    // foreground samples across occluding edges to prevent bright outlines.
    if(portrait>0. && base>portrait+.40){
      float coc=smoothstep(.40,portrait*.81,base-portrait)*min(7.8,size.y*.009);
      vec3 defocus=rgb;
      float mass=1.;
      vec2 spoke=vec2(1.,0.);
      for(int k=0;k<20;k++){
       vec2 at=coord+spoke*sqrt((float(k)+.5)/20.)*coc/size;
       float w=smoothstep(portrait+.40,portrait+.92,zdist(at));
       defocus+=texture2D(colorBuf,at).rgb*w;mass+=w;
       spoke=mat2(-.737369,.67549,-.67549,-.737369)*spoke;
      }
      rgb=defocus/mass;occ.a=mix(occ.a,1.,.07*coc);
    }
    // Preserve bright direct light and reflected highlights.
    float lit=smoothstep(.045,.51,dot(rgb,vec3(.213,.715,.072)));
    rgb*=mix(occ.a,1.,.16+.71*lit);
    rgb+=occ.rgb*min(vec3(.132),.026+rgb*.286);
    rgb+=min(bloom*.012,vec3(.144));
    rgb*=vec3(1.012,1.,.989);
    rgb*=1.-.084*dot(coord-.5,coord-.5);
    gl_FragColor=vec4(rgb,blend);
  }`)
 // Add one sample to the running arithmetic mean in linear colour.
 compose.transparent=true;compose.blending=T.CustomBlending
 compose.blendSrc=T.SrcAlphaFactor;compose.blendDst=T.OneMinusSrcAlphaFactor
 compose.blendEquation=T.AddEquation
 const display=pass(`uniform sampler2D plate;
  void main(){
    gl_FragColor=vec4(texture2D(plate,coord).rgb,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>

  }`)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),gather)
 fullscreen.add(quad)
 const eye=new T.Vector3(),mat=new T.Matrix4(),jitter=[[0,0],[1,-1],[-1,1],[-1,-1],[1,1],[0,-1],[0,1],[1,0],[-1,0]]
 function draw(i=0,focus=0){
  if(low||color===T.UnsignedByteType||camera.position.y>104){R.render(scene,camera);return}
  R.getDrawingBufferSize(dim);rt.setSize(dim.x,dim.y);local.setSize(dim.x,dim.y);film.setSize(dim.x,dim.y)
  uniforms.range.value.set(camera.near,camera.far);uniforms.proj.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5])
  const [a,b]=jitter[i%9]
  eye.copy(camera.position);mat.copy(camera.projectionMatrix)
  if(i){
   const radius=focus>0?Math.sqrt(i/8)*Math.min(.009,.0068*focus):0
   const x=radius*Math.cos(2.39996*i),y=radius*Math.sin(2.39996*i)
   camera.translateX(x);camera.translateY(y)
   camera.projectionMatrix.elements[8]+=2*a/(3*dim.x)-mat.elements[0]*x/Math.max(.1,focus)
   camera.projectionMatrix.elements[9]+=2*b/(3*dim.y)-mat.elements[5]*y/Math.max(.1,focus)
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
   camera.updateMatrixWorld()
  }
  try{
   R.setRenderTarget(rt);R.render(scene,camera)
  }finally{
   camera.position.copy(eye);camera.projectionMatrix.copy(mat);camera.projectionMatrixInverse.copy(mat).invert();camera.updateMatrixWorld()
  }
  quad.material=gather;R.setRenderTarget(local);R.render(fullscreen,screenCamera)
  blend.value=1/(i+1)
  const clear=R.autoClear
  try{
   quad.material=compose;R.setRenderTarget(film);R.autoClear=!i;R.render(fullscreen,screenCamera)
  }finally{R.autoClear=clear}
  quad.material=display;R.setRenderTarget(null);R.render(fullscreen,screenCamera)
 }
 draw.portrait=uniforms.portrait
 draw.dispose=()=>{film.dispose();display.dispose();rt.dispose();local.dispose();gather.dispose();compose.dispose();quad.geometry.dispose()}
 return draw
}
