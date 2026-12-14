// Deterministic, camera-local meadow. A small moving tile of the actual baked
// terrain image is all that is needed to mask turf, paved areas and sports fields.
export function meadow(T,scene,terrainTexture,ground,model,ng,trees){
  if (!terrainTexture?.image) return {update(){}};
  const image=terrainTexture.image, w=image.width, h=image.height;
  const c=document.createElement('canvas'); c.width=384;c.height=336;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  const {cos,sin,PI,floor,imul}=Math;
  const tau=2*PI,clamp=T.MathUtils.clamp;
  let randState=23;
  function random(){randState=(imul(randState,1664525)+1013904223)>>>0;return randState/4294967296;}
  function shape(draw){
    const p=[],n=[],rgb=[],indices=[];
    function point(x,y,z,r,g=r,b=r,dx=0,dz=0){
      p.push(x,y,z);
      const k=1/Math.sqrt(1+dx*dx+dz*dz);
      n.push(dx*k,k,dz*k);rgb.push(r,g,b);
      return p.length/3-1;
    }
    draw(point,(...idx)=>indices.push(...idx));
    const geo=new T.BufferGeometry();
    for(const [k,a] of [['position',p],['normal',n],['color',rgb]])geo.setAttribute(k,new T.Float32BufferAttribute(a,3));
    geo.setIndex(indices);return geo;
  }
  // C4 warm-season turf, with narrow leaves radiating in pairs from
  // runners. A folded ridge, curled tip and waxy lighter margins catch the
  // light when viewed against the sky. Short-cut pitch leaves have blunt ends.
  function rosette(lod,pitch=false){
   const n=[23,18,15,11][lod]
   return shape((point,tri)=>{
    for(let j=0;j<n;j++){
     const r=Math.sqrt(random())*[pitch?.101:.066,.088,.104,.124][lod],angle=tau*random()
     const x=r*sin(angle),z=r*cos(angle),a=j*2.39996+.92*random(),dx=sin(a),dz=cos(a)
     const W=(.00156+.00199*random())*[1,1.125,1.385,1.655][lod]
     const fresh=random(),dry=fresh<.061&&!pitch
     const h=(pitch?.057+.022*random():.032+.063*random())*(dry?.72:1)
     const lean=(pitch?.021:.023)+random()*(pitch?.031:.073)
     const bend=(pitch?.17:.67)+random()*(pitch?.286:.796)
     const twist=(random()-.5)*2.26,turn=.62*random()-.31
     const steps=[4,3,2,1][lod],sections=lod===0?3:2
     let last
     for(let k=0;k<=steps;k++){
      const t=k/steps,phase=a+turn+t*twist
      const reach=lean*t*(.153+.847*t),u=x+dx*reach,v=z+dz*reach
      const y=-.004+h*t*(1+bend*(1-t)),w=W*(.66+.51*sin(t*2.916))*(k===steps?(pitch?.735:.014):1-.324*t*t)
      const light=(.241+1.031*t+.275*sin(3.16*t))*(.708+.464*fresh+.034*random())
      const R=light*(dry?2.166:.541+.345*fresh+.272*t),G=light*(dry?.688:1.02+.196*t),B=light*(dry?.442:.835+.218*t)
      const xx=cos(phase),zz=-sin(phase),roll=.37*sin(phase+.17)*t
      let start
      for(let q=0;q<sections;q++){
       const s=q/(sections-1)*2-1,ridge=(1-Math.abs(s))*.37,br=(q===0?.906:q===sections-1?1.018:1.213)
       const ny=(1.63*t-.78)*.852,torsion=.478*s+roll
       const id=point(u+xx*w*s,y+w*(ridge+roll*s),v+zz*w*s,R*br,G*br,B*br,dx*ny+xx*torsion,dz*ny+zz*torsion)
       if(!q)start=id
       if(q&&k)tri(last+q-1,id-1,id,last+q-1,id,last+q)
      }
      last=start
     }
    }
   })
  }
  // Short secondary leaves radiate from runner nodes underneath the
  // longer blades. One small unshadowed mesh keeps the root layer cheap.
  const matGrass=shape((P,I)=>{
   for(let j=0;j<13;j++){
    const a=j*2.39996,r=.083*Math.sqrt((j+.5)/13),x=r*cos(a),z=r*sin(a)
    const k=.43+.37*random()
    for(let n=0;n<3;n++){
     const t=a+n*2.094+.38*random(),u=sin(t),v=cos(t),h=.009+random()*.011
     const len=.022+.024*random(),dx=.0031*v,dz=-.0031*u
     const b=P(x-dx,-.001,z-dz,.139,.174,.093)
     P(x+dx,-.001,z+dz,.24,.27,.143)
     P(x+u*len,h,z+v*len,k*.71,k,k*.692,u*.57,v*.57)
     I(b,b+1,b+2)
    }
   }
  })
  const turf=rosette(3)
  // A slender stem between two grass-local points, with a thickness gradient.
  function stalk(P,I,x,y,z,u,v,w,r,tint){
   const a=Math.atan2(u-x,w-z)
   for(let q of [a,a+1.570796]){
    const dx=cos(q)*r,dz=-sin(q)*r
    const put=(x,y,z,b)=>P(x,y,z,tint[0]*b,tint[1]*b,tint[2]*b)
    const i=put(x-dx,y,z,.52)
    put(x+dx,y,z,.68);put(u+.6*dx,v,w+.6*dz,1.13);put(u-.6*dx,v,w-.6*dz,1)
    I(i,i+1,i+2,i,i+2,i+3)
   }
  }
  const clover=shape((P,I)=>{
   for(let cluster=0;cluster<5;cluster++){
    const a=cluster*2.39996+.613*random(),len=.031+.06*random()
    const u=len*cos(a),v=len*sin(a),h=.044+.044*random()
    stalk(P,I,.349*u,-.005,.349*v,u,h,v,.001,[.46,.91,.465])
    for(let j=0;j<3;j++){
     const b=a+tau*j/3,dx=sin(b),dz=cos(b),l=.014+random()*.014,hang=(random()-.22)*.68
     for(let k=0;k<=6;k++){
      const t=k/6,W=l*[.025,.184,.35,.395,.419,.324,.041][k]
      for(let q=-1;q<=1;q++){
       const f=t-(q===0&&k===6?.115:0),mid=q===0
       const x=u+l*f*dx+q*dz*W,z=v+l*f*dz-q*dx*W,y=h+l*(hang*f+.09*Math.sin(PI*t)+.16*Math.abs(q)*t)
       const br=(.46+.59*t+.117*(mid?1:0))*(q===1?.84:1)
       const mark=mid&&k===3||!mid&&k===4
       const id=P(x,y,z,br*(mark?1.25:.612),br*(mark?1.59:1.02),br*(mark?1.24:.815),-.57*q*dz-.21*dx,.57*q*dx-.21*dz)
       if(q>-1&&k)I(id-4,id-3,id,id-4,id,id-1)
      }
     }
    }
   }
  })
  const panicle=shape((P,I)=>{
   for(let n=0;n<3;n++){
    let a=tau*random(),dx=sin(a),dz=cos(a),x=.052*dx,z=.052*dz,h=.098+random()*.079
    const hue=[.768,.833,.561]
    stalk(P,I,x*.35,0,z*.35,x*.54,h*.574,z*.54,.00082,hue)
    stalk(P,I,x*.54,h*.574,z*.54,x,h,z,.00079,hue)
    for(let j=0;j<3;j++){
     let b=a+j*2.2,u=sin(b),v=cos(b)
     for(let k=0;k<10;k++){
      const t=k/10,w=.00173*(1-.37*t)
      const X=x+u*.018*t+dx*.022*t,Z=z+v*.018*t+dz*.022*t,Y=h+.027*t+.007*t*t
      const id=P(X,Y,Z,.59,.68,.38)
      P(X+u*.003+v*w,Y+.003,Z+v*.003-u*w,1.11,.91,.48)
      P(X+u*.004,Y+.008,Z+v*.004,1.39,1.217,.73)
      P(X+u*.003-v*w,Y+.003,Z+v*.003+u*w,1.02,.948,.481)
      I(id,id+1,id+2,id,id+2,id+3)
     }
    }
   }
  })
  // Overtopping grass and small rosettes grow in damp, unswept patches.
  const rough=shape((point,tri)=>{
    for(let j=0;j<6;j++){
     const a=j*2.39996+random()*.58,dx=cos(a),dz=sin(a)
     const len=.027+random()*.054,up=.036+random()*.047,W=.007+random()*.008
     for(let k=0;k<4;k++){
      const t=k/3,x=t*len*dx,z=t*len*dz,y=-.009+up*(1.53*t-.63*t*t)
      const w=W*[.09,.932,.831,.037][k],br=.277+.78*t
      const q=point(x+w*dz,y,z-w*dx,br*.853,br,br*.747,dz-.211*dx,-dx-.211*dz)
      point(x-w*dz,y+.001,z+w*dx,br*.94,br*.892,br*.712,-dz-.211*dx,dx-.211*dz)
      if(k)tri(q-2,q-1,q,q,q-1,q+1)
     }
    }
    for(let j=0;j<4;j++){
     const a=j*2.4,dx=cos(a),dz=sin(a),len=.026+.038*random(),h=.086+.059*random()
     const u=.023*dx,v=.023*dz
     const k=point(u-.002,-.004,v,.31,.406,.225)
     point(u+.002,-.004,v,.329,.412,.236)
     point(u+len*dx,h,v+len*dz,1.46,1.13,.631,dx*.4,dz*.4);tri(k,k+1,k+2)
    }
  })
  const leaf=shape((P,I)=>{
   // Broad evergreen litter curls upward on one side. The petiole rests in
   // the thatch while the opposite tip and midrib catch a little side light.
   stalk(P,I,-.067,.008,.002,-.034,.014,.001,.0012,[.59,.45,.33])
   for(let i=0;i<13;i++){
    const t=i/12,x=t*.094-.038,y=.018+.021*(t-.35)**2+.013*t*t
    for(let j=-2;j<=2;j++){
     const r=j*.5,w=sin(t*PI)**.658*(.017+.005*random())
     const z=.006*sin(3*t)+w*r,up=y+w*(.52*r*r+.25*r*cos(7*t))
     const b=(!j?1.271:.652+.452*random())*(1+.172*sin(x*64+j))
     const k=P(x-.009*Math.abs(r)*sin(PI*t),up,z,b,b*.926,b*.73,.23-.49*t,-r*.86)
     if(i&&j>-2)I(k-6,k-5,k,k-6,k,k-1)
    }
   }
  })
  const blossom=shape((point,tri)=>{
    for(let j=0;j<3;j++){
      const a=tau*j/3,xc=.05*sin(a),zc=.05*cos(a),y=.078+random()*.064;
      const i=point(xc-.003,-.012,zc,.099,.22,.024);
      point(xc+.003,-.012,zc,.099,.22,.024);point(xc,y,zc,.239,.462,.061);tri(i,i+1,i+2);
      for(let m=0;m<6;m++){
        const a=tau*m/6,dx=cos(a),dz=sin(a),r=.013+random()*.01;
        const j=point(xc,y,zc,.94,.645,.122);
        point(xc+r*dx-.007*dz,y+.009,zc+r*dz+.007*dx,1,.981,.843);
        point(xc+r*dx+.007*dz,y+.012,zc+r*dz-.007*dx,1,.972,.835);
        tri(j,j+1,j+2);
      }
    }
  });
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying float bladeTop;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbladeTop=smoothstep(.002,.054,position.y);')
    shader.fragmentShader='varying float bladeTop;\n'+shader.fragmentShader.replace('#include <normal_fragment_begin>',
      T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''))
      .replace('#include <lights_lambert_fragment>', 'diffuseColor.rgb*=.66+.34*bladeTop; float translucency=pow(max(.0,-dot(normalize(vViewPosition),directionalLights[0].direction)),3.); totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.052,.071,.037)+vec3(.24,.29,.078)*bladeTop*translucency);\n#include <lights_lambert_fragment>');
  };
  function instanced(geo,count,title){
    const m=new T.InstancedMesh(geo,material,count);
    m.name=title;m.receiveShadow=true;m.castShadow=/seed ears|buttercups|trifoliate|ridged grass|pitch cut/.test(title);m.frustumCulled=false;m.count=0;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,new T.Color());m.instanceColor.setUsage(T.DynamicDrawUsage);
    m.visible=false;scene.add(m);return m;
  }
  const blades=instanced(turf,37800,'Lawn • fine grass')
  const bends=instanced(rosette(2),11900,'Lawn • bent grass')
  const fine=instanced(rosette(1),6500,'Lawn • tapered grass')
  const split=instanced(rosette(0),3634,'Lawn • ridged grass')
  const sports=instanced(rosette(0,true),7180,'Lawn • pitch cut')
  const trifolium=instanced(clover,458,'Lawn • trifoliate clover')
  const runner=instanced(matGrass,5300,'Lawn • root shoots')
  const seeds=instanced(panicle,365,'Lawn • seed ears')
  const litter=instanced(leaf,1750,'Lawn • fallen leaves');
  litter.material=material.clone();litter.material.onBeforeCompile=material.onBeforeCompile
  const flowers=instanced(blossom,480,'Lawn • buttercups');
  const rosettes=instanced(rough,2700,'Lawn • low ground cover');
  const layers=[blades,litter,flowers,rosettes,bends,fine,split,sports,trifolium,seeds,runner],matrix=new T.Matrix4(),color=new T.Color();
  function add(m,x,y,z,a,s,sy,tint){
    const c=s*cos(a),b=s*sin(a);
    matrix.set(c,0,b,x, 0,sy,0,y, -b,0,c,z, 0,0,0,1);
    if(m.count>=m.instanceMatrix.count)return;
    m.setMatrixAt(m.count,matrix);m.setColorAt(m.count++,tint);
  }
  let pixels=null,x0=0,z0=0,lx=Infinity,lz=Infinity,ly=Infinity,quality=null;
  // Project ground-level paving into the same local coordinate frame as the
  // grass sampler. Keep the planting clean even on diagonal and narrow paths.
  const hard=new Path2D()
  // Continue the same irregular patches past the blade draw distance.
  // Surface coordinates are in metres, so the pattern does not swim or
  // grow with camera motion. Only grass receives the drier, straw-toned mix.
  const turfMaterials=new Set()
  model.traverse(o=>{if(o.isMesh&&['terrain','grass'].includes(o.material.name))turfMaterials.add(o.material)})
  for(const m of turfMaterials){
   const source=m.onBeforeCompile
   m.onBeforeCompile=(shader,renderer)=>{
    source.call(m,shader,renderer)
    if(!shader.fragmentShader.includes('float siteNoise('))return
    const lawn=m.name==='terrain'?'plant':'smoothstep(.002,.041,diffuseColor.g-diffuseColor.r)*(1.-smoothstep(.16,.27,surfPos.y))'
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     float turfAmount=(${lawn})*(1.-smoothstep(54.,133.,sight));
     if(turfAmount>.005){
      vec2 soilXY=surfPos.xz;
      float patches=siteNoise(soilXY*.203)+.42*siteNoise(soilXY*.613+1.32)-.71;
      float grassDry=smoothstep(.09,.413,patches+.316*(siteNoise(soilXY*2.4)-.5));
      float thatch=siteNoise(soilXY*10.)-.5;
      float bladeShade=siteNoise(soilXY*38.2)-.5;
      float bladeMix=1.-smoothstep(4.,16.,sight);
      float wear=thatch*.241+bladeMix*bladeShade*.363+patches*.413;
      float angular=siteNoise(.72*soilXY)*1.116-.558;
      vec2 bladesUv=mat2(.81,.586,-.586,.81)*soilXY;
      float mottle=(siteNoise(soilXY*1.33+.117)-.5)*.278;
      float stalks=(siteNoise(bladesUv*vec2(228.,41.)+angular*7.)-.5)*.775;
      stalks+=(siteNoise(soilXY*vec2(52.,202.)+angular*9.)-.5)*.579;
      wear+=mottle+stalks*(1.-smoothstep(.01,.105,length(fwidth(soilXY))));
      float fibres=siteNoise(bladesUv*vec2(48.,117.)+thatch*1.7);
      float litter=siteNoise(soilXY*67.+bladesUv*.59);
      float pin=clamp(1.-smoothstep(.009,.059,length(fwidth(soilXY))),.0,1.);
      // At standing height the cut pitch is mostly its coloured substrate.
      // The deep shadow between close blades should not follow the eye.
      vec2 fieldLocal=${ng?'soilXY-vec2(-163.086,-30.5345)':'mat2(.995538,-.094359,.094359,.995538)*(soilXY-vec2(-120.5,-10.98))'};
      vec2 fieldEdge=abs(fieldLocal)-${ng?'vec2(34.375,52.194)':'vec2(34.235,52.144)'};
      float standing=smoothstep(.71,1.49,cameraPosition.y)
        *(1.-smoothstep(.0,.25,max(fieldEdge.x,fieldEdge.y)))
        *(1.-smoothstep(.018,.029,abs(surfPos.y-.085)));
      wear+=pin*(.84*(fibres-.5)+.51*(litter-.5))*(1.-standing);
      float cushion=mix(.248,1.,smoothstep(1.35,10.1,sight));
      cushion=mix(cushion,1.,standing);
      // Restore the original strength of wear on painted turf. The near
      // grass mask is much stronger and includes the shadow of the roots.
      float fieldWear=smoothstep(.025,.147,diffuseColor.g-diffuseColor.r);
      turfAmount=mix(turfAmount,fieldWear*(1.-smoothstep(54.,133.,sight)),standing);
      wear=clamp(cushion*(1.+wear),.107,1.71)-1.;
      vec3 moist=mix(vec3(.722,.822,.984),vec3(1.118,.73,.971),grassDry);
      diffuseColor.rgb*=mix(vec3(1.),moist*(1.+wear),turfAmount);
     }
    `)
   }
  }
  model.traverse(o=>{
    if(!o.isMesh||!['plaza','concrete','walk','asphalt','stone','tile','track'].includes(o.material.name))return
    const p=o.geometry.attributes.position,idx=o.geometry.index.array
    for(let j=0;j<idx.length;j+=3){
      let a=idx[j],b=idx[j+1],d=idx[j+2]
      if(p.getY(a)<.005||p.getY(a)>.24||Math.abs(p.getY(b)-p.getY(a))>.17||Math.abs(p.getY(d)-p.getY(a))>.17)continue
      let x=p.getX(a),z=p.getZ(a),u=p.getX(b),v=p.getZ(b),e=p.getX(d),f=p.getZ(d)
      if((v-z)*(e-x)-(u-x)*(f-z)<.04)continue
      hard.moveTo(x,z);hard.lineTo(u,v);hard.lineTo(e,f);hard.closePath()
    }
  })
  const ox=-600,oz=-600,sx=1200,sz=1200,dx=96,dz=84;
  function mask(x,z) {
    if(!pixels||x<x0+20||x>x0+dx-20||z<z0+20||z>z0+dz-20){
      x0=floor(x)-dx/2;z0=floor(z)-dz/2;
      ctx.clearRect(0,0,c.width,c.height);
      ctx.drawImage(image,w*(x0-ox)/sx,h*(z0-oz)/sz,w*dx/sx,h*dz/sz,0,0,c.width,c.height);
      ctx.save()
      ctx.setTransform(4,0,0,4,-4*x0,-4*z0)
      ctx.fillStyle=ctx.strokeStyle='#999';ctx.lineWidth=.24;ctx.lineJoin='round'
      ctx.fill(hard);ctx.stroke(hard);ctx.restore()
      pixels=ctx.getImageData(0,0,c.width,c.height).data;
    }
  }
  const mulch=[0xe0aa47,0xae702d,0xc69537,0x9a6529,0xb57631,0xb79a3d,0xaa5228,0xd8ab55];
  const pitchX=ng?-163.086:-120.5,pitchZ=ng?-30.5345:-10.98;
  const pitchC=ng?1:cos(-.0945),pitchS=ng?0:sin(-.0945);
  const pitchW=ng?33.2:33.06,pitchL=ng?51:50.95;
  const heights=new Float32Array(12*12);
  // Tree coordinates have already been corrected by the bed survey.
  const collars=new Map()
  const keyAt=(x,z)=>floor(x)*4096+floor(z)
  for(const [x,y,z,h,r] of trees){
   if(y>.379||Math.max(Math.abs(x),Math.abs(z))>350)continue
   const rr=clamp(r*.146,.23,.92)
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const key=keyAt(x+i,z+j)
    if(!collars.has(key))collars.set(key,[])
    collars.get(key).push([x,z,rr])
   }
  }
  function update(camera,low=false){
    const {x:px,y:py,z:pz}=camera.position;
    if(py>ground(px,pz)+10||px<ox||px>ox+sx||pz<oz||pz>oz+sz){
      if(lx!==Infinity){for(const m of layers)m.visible=false;lx=Infinity;}
      return;
    }
    if(quality===low&&(px-lx)**2+(pz-lz)**2+(py-ly)**2<.185)return;
    lx=px;lz=pz;ly=py;quality=low;
    mask(px,pz);
    for(const m of layers)m.count=0;
    // The ground mesh uses a five-metre grid. Interpolate its two triangles,
    // including the diagonal, so small leaves rest on slopes instead of floating.
    const gx=floor(px/5)*5-25,gz=floor(pz/5)*5-25;
    for(let j=0;j<12;j++)for(let i=0;i<12;i++)heights[i+j*12]=ground(gx+i*5,gz+j*5);
    const radius=low?11.3:18.1, step=low?.258:.201;
    const rng=radius/step, tx=floor(px/step),tz=floor(pz/step),S=c.width;
    const threshold=(.63*radius)**2;
    for(let iz=tz-Math.ceil(rng);iz<tz+rng;iz++)for(let ix=tx-Math.ceil(rng);ix<tx+rng;ix++){
      const a=ix*step,b=iz*step;
      const d=(a-px)**2+(b-pz)**2;
      if(d>radius*radius)continue;
      // Nested cohorts are tied to the ground, independent of travel direction.
      // A radius around the whole camera keeps them visible in glass too.
      const dist=Math.sqrt(d+py*py)
      const scale=low?.694:1
      const edge=dist/scale
      const reps=edge<2.18?11:edge<4.26?5:edge<8.7?2:1;
      for(let ci=0;ci<reps;ci++){
        // Stable seed even if a neighboring blade is masked by a white line
        // or dropped at the edge of the moving detail rings.
        randState=imul(ix,1628197)^imul(iz,217373)^imul(ci,74832799)^0x7da4c2
        const uSeed=random(),vSeed=random()
        // Keep the sparse long-range sample free. Stagger the next four
        // shoots in separate quarters to prevent bare patches underfoot.
        const stagger=ci>=1&&ci<=4
        const x=a+step*(stagger?.075+.35*uSeed+.5*((ci-1)%2):uSeed)
        const z=b+step*(stagger?.075+.35*vSeed+.5*floor((ci-1)/2):vSeed)
        const taper=ci===0?1:clamp(1.8*((ci<2?8.7:ci<5?4.26:2.18)-edge),0,1)
        const detail=edge<1.56+.478*random()?0:edge<3.67+.57*random()?1:edge<7.37+1.19*random()?2:3
        const crop=detail===0?split:detail===1?fine:detail===2?bends:blades
        if(taper<.031)continue
        const ax=(x-pitchX)*pitchC-(z-pitchZ)*pitchS,az=(x-pitchX)*pitchS+(z-pitchZ)*pitchC;
        if(Math.abs(ax)<pitchW&&Math.abs(az)<pitchL){
          const stripe=floor(9.+az*9./pitchL)%2;
          const tx=Math.abs(ax),tz=Math.abs(az),g=pitchL-tz;
          if(pitchW-tx<.143||tz<.143||g<.143||Math.abs(Math.hypot(tx,tz)-9.15)<.148||
             Math.hypot(tx,tz)<.254||Math.hypot(tx,g-11)<.247||
             (g>16.5&&Math.abs(Math.hypot(tx,g-11)-9.15)<.125)||
             Math.abs(Math.hypot(pitchW-tx,g)-1)<.124||
             ((Math.abs(tx-20.16)<.124&&g<16.6)||(Math.abs(g-16.5)<.124&&tx<20.22))||
             ((Math.abs(tx-9.16)<.124&&g<5.6)||(Math.abs(g-5.5)<.124&&tx<9.22)))continue;
          const pressure=Math.exp(-.116*tx*tx-.029*g*g)+.36*Math.exp(-.93*(tx-pitchW+1)**2)
          const mottled=.56*sin(ax*4.2+az*.47)*cos(az*3.84)+.44*sin(ax*.7-az*1.79)
          const hh=taper*.334*(1-.49*pressure)*(.802+random()*.387+.16*mottled)*(1-clamp((d-radius*radius*.7)/(radius*radius*.3),0,1));
          color.setHex(ng?(stripe?0x608b3a:0x6e9943):(stripe?0x50793e:0x5d8641)).multiplyScalar(.611+random()*.55+.18*mottled);
          const heading=(stripe?0:PI)+1.25*mottled+2.97*(random()-.5)
          if(edge<2.94&&ci<9)add(runner,x,.0904,z,heading+.35,1.01+.13*random(),Math.min(1,(2.94-edge)*2.5)*hh*3.27,color)
          add(detail?crop:sports,x,.09,z,heading,detail?.88:.782,hh,color)
          if(!detail)add(sports,x+.026*sin(heading+1.4),.09,z+.026*cos(heading+1.4),heading+1.91,.589,hh*.789,color)
          continue
        }
        if(ng){
          const border=Math.max(Math.abs(x),Math.abs(z-140.494))
          if(border<8.32){
            if(border>5.93&&border<8.145){
              const t=sin(x*3.2+z*.31)*cos(z*2.23+x*.3)
              color.setHex(t>.33?0x677738:0x67873b).multiplyScalar(.58+random()*.73)
              add(crop,x,.109,z,random()*tau,.82,taper*(.586+random()*.39+.12*t),color)
              if(random()<.003){color.setHex(0xba8432);add(litter,x,.113,z,random()*tau,.89,1,color)}
            }
            continue
          }
          if(Math.abs(z-5.5)<.59||Math.abs(z-44.5)<.59)continue
        }
        if(ng&&Math.abs(x)>12.24&&Math.abs(x)<13.7&&z>5&&z<45)continue;
        const q=(floor((x-x0)*4)+S*floor((z-z0)*4))*4;
        const red=pixels[q],green=pixels[q+1],blue=pixels[q+2];
        // The Dongmen lawns include two narrow stone mowing edges, only
        // two texels wide. Suppress roots in the apron rather than relying
        // on the compressed terrain raster at a mixed-color boundary.
        if(!ng&&z>20&&z<46&&x>-9&&x<102){
         const X=Math.abs(x-(x<38?9:77)),Z=Math.abs(z-33),W=x<38?16.5:22.5
         if(X<W+.63&&Z<12.16){
          const ring=(a,b)=>Math.max(X-a,Z-b)
          const near=ring(W-1.5,9.5),far=ring(W,11.5)
          if((near>-.056&&near<.609)||(far>-.038&&far<.67))continue
         }
        }
        if(detail<2){
          const greenAt=i=>pixels[i+1]-pixels[i]>10&&pixels[i+1]-pixels[i+2]>30
          const sx=(x-x0)*4%1,sz=(z-z0)*4%1
          if((sx<.413&&!greenAt(q-4))||(sx>.587&&!greenAt(q+4))||(sz<.413&&!greenAt(q-4*S))||(sz>.587&&!greenAt(q+4*S)))continue
        }
        if(green-red<9 || green-blue<29 || red<blue+11 || green<53)continue;
        const u=(x-gx)/5,v=(z-gz)/5,i=u|0,j=v|0,k=i+j*12,du=u-i,dv=v-j;
        const y=du+dv<1?heights[k]*(1-du-dv)+heights[k+1]*du+heights[k+12]*dv:
          heights[k+13]*(du+dv-1)+heights[k+12]*(1-du)+heights[k+1]*(1-dv);
        const patch=sin(x*1.391+z*.713)*cos(z*2.179-x*.314)
        const rust=.48*sin(.92*x+1.036*z)+.34*cos(z*.551-x*.486)+.18*sin(x*4.141-z*1.891)
        const clump=.47*sin(5.21*x+2.72*z+patch)*cos(4.85*z-x*3.571)+.53*patch
        let cover=1
        const roots=collars.get(keyAt(x,z))
        if(roots)for(const [cx,cz,r] of roots){
          const radial=Math.hypot(cx-x,cz-z)/r+.12*sin(x*14.6-z*10.61)+.18*clump
          cover=Math.min(cover,T.MathUtils.smoothstep(radial,.51,1.37))
        }
        if(cover<.03||random()>cover*(.94+.31*clump))continue
        const faded=clamp(.52*rust+random()*.53-.159-.28*clump,0,1)
        const angle=patch*2.51+.88*clump+random()*4.1,light=(.74+.54*random()+.31*clump)*(.69+.31*cover),height=taper*(.49+random()*.77+.21*patch+.37*clump)*(.33+.67*cover)*(1.-.32*faded)*(d>threshold?Math.max(.001,(radius*radius-d)/(radius*radius-threshold)):1);
        color.setRGB((red/255)*(.925+.352*faded),(green/255)*(.947-.196*faded),(blue/255)*(1.013+.178*faded),T.SRGBColorSpace).multiplyScalar(light);
        add(crop,x,y,z,angle,.765+.525*random(),Math.max(.004,height),color);
        if(edge<2.94&&ci<6)add(runner,x,y,z,angle+.34,.93,Math.min(1,(2.94-edge)*2.5)*Math.max(.05,height)*1.73,color)
        if(ci>0)continue;
        const p=random();
        if(p<.022*clamp(.55+.58*sin(x*.9+z*.7)+.61*cos(z*1.46-x*.37),.17,1.72)){
          color.setHex(mulch[(random()*mulch.length)|0]).multiplyScalar(.586);
          add(litter,x,y+.012,z,angle,.772+random()*.772,1.481,color);
        }else if(p>.9967&&edge<11.1){
          color.setHex(random()<.72?0xfffcde:0xfed256);
          add(flowers,x,y,z,angle,.747+random()*.588,.827+random()*.361,color);
        }else if(p>.876&&edge<8.6&&p> .942-.058*patch){
          color.setHex(random()<.55?0x57883d:0x629849).multiplyScalar(.846+.277*random())
          add(trifolium,x,y,z,angle,.751+.649*random(),(1.044+.419*random())*clamp((8.6-edge)/2,.001,1),color)
        }else if(p>.783&&p<.811+.023*rust&&edge<9.75){
          color.setHex(random()<.55?0xc7b87a:0xb3b269)
          add(seeds,x,y,z,angle,.713+.534*random(),(.763+.42*random())*clamp((9.75-edge)/2,.001,1),color)
        }else if(p<clamp(.106+.216*patch-.126*rust,.027,.545)&&d<169){
          const f=clamp((169-d)/73,0,1)
          color.setHex(random()<.61?0x758841:0x688647).multiplyScalar(.71+random()*.46)
          add(rosettes,x,y,z,angle,.69+.76*random(),(.58+random()*.727+.29*patch)*f,color)
        }
      }
    }
    for(const m of layers){
      m.visible=m.count>0;
      if(!m.visible)continue;
      for(const attr of [m.instanceMatrix,m.instanceColor]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,m.count*attr.itemSize);attr.needsUpdate=true;
      }
      m.boundingSphere=null;
    }
  }
  return {update};
}
