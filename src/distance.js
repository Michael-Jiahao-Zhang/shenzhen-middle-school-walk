import * as T from 'three'
// Cache a second, district-scale depth pass. The tightly fitted near map is
// still responsible for the contacts at the observer's feet.
export function distanceShade(renderer,scene,model,low){
 const dim=low?1536:3072
 const depth=new T.DepthTexture(dim,dim)
 depth.compareFunction=T.LessEqualCompare;depth.minFilter=depth.magFilter=T.LinearFilter
 const rt=new T.WebGLRenderTarget(dim,dim,{depthTexture:depth,format:T.RedFormat})
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
 const camera=new T.OrthographicCamera(-570,570,570,-570,20,1900)
 model.traverse(o=>{if(o.castShadow)o.layers.enable(2)})
 camera.layers.set(2)
 const farVP={value:new T.Matrix4()},farZ={value:depth},farStart={value:68},farEye={value:new T.Vector3()}
 let prev=null
 return {
  update(warm,origin,span){
   farStart.value=span;farEye.value.copy(origin)
   if(prev===warm)return
   prev=warm
   let saved=renderer.getRenderTarget(),sv=scene.overrideMaterial
   camera.position.set(...(warm?[-.82,.32,.46]:[.48,.90,.62])).normalize().multiplyScalar(985)
   camera.lookAt(0,0,0);camera.updateMatrixWorld()
   farVP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   try{
    scene.overrideMaterial=mat
    renderer.setRenderTarget(rt);renderer.render(scene,camera)
   }finally{
    renderer.setRenderTarget(saved);scene.overrideMaterial=sv
   }
  },
  inject(s){
   Object.assign(s.uniforms,{farVP,farZ,farStart,farEye})
   s.fragmentShader='uniform mat4 farVP;uniform highp sampler2DShadow farZ;uniform float farStart;uniform vec3 farEye;\n'+s.fragmentShader.replace('vec3 giCell=',`
    vec3 farDir=giPoint-farEye;
    vec3 vd=(farVP*vec4(farDir,0.)).xyz;
    float outside=max(abs(vd.x),abs(vd.y))*570./farStart;
    if(outside>.834){
      vec3 q=(farVP*vec4(giPoint+giN*${low?'.44':'.235'},1.)).xyz*.5+.5;
      q.z-=.000097;
      float fCov=texture(farZ,q);
      float fRamp=smoothstep(.834,1.022,outside)*(1.-smoothstep(.418,.497,max(abs(q.x-.5),abs(q.y-.5))));
      float fLight=1.-(.895*fRamp)*(1.-fCov);
      reflectedLight.directDiffuse*=fLight;
      reflectedLight.directSpecular*=fLight;
    }
    vec3 giCell=`)
  },
  dispose(){rt.dispose();depth.dispose();mat.dispose()}
 }
}
