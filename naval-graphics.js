/* IRON TIDE visual layer. All geometry/textures generated locally, no downloads. */
(function(){
'use strict';
window.NavalGraphics=function(B,N,scene,sun,mobile){
 const V=(x,y,z)=>new B.Vector3(x,y,z),C=h=>B.Color3.FromHexString(h),cache={};let ocean;
 sun.position=new B.Vector3(85,150,-90);sun.shadowFrustumSize=300;sun.shadowMinZ=1;sun.shadowMaxZ=350;
 const shadows=new B.ShadowGenerator(mobile?1024:2048,sun);shadows.usePoissonSampling=true;shadows.bias=.001;shadows.normalBias=.025;shadows.setDarkness(.3);
 function cast(mesh){mesh.receiveShadows=true;shadows.addShadowCaster(mesh);mesh.onDisposeObservable.add(()=>shadows.removeShadowCaster(mesh));}
 function material(name,hex,alpha=1){if(cache[name])return cache[name];const m=new B.StandardMaterial(name,scene);m.diffuseColor=C(hex);m.specularColor=C('#25363c');m.specularPower=48;m.alpha=alpha;return cache[name]=m;}
 function merge(meshes,parent){const groups=new Map();for(const m of meshes){if(!m.material||m.material.alpha<1)continue;const key=m.material.uniqueId+':'+m.getVerticesDataKinds().sort().join(',');const a=groups.get(key)||[];a.push(m);groups.set(key,a);}for(const a of groups.values())if(a.length>1){const merged=B.Mesh.MergeMeshes(a,true,true,undefined,false,false);if(merged){merged.parent=parent||null;merged.isPickable=false;}}}
 function meshData(name,positions,indices,colors,uvs){const mesh=new B.Mesh(name,scene),d=new B.VertexData(),normals=[];B.VertexData.ComputeNormals(positions,indices,normals);d.positions=positions;d.indices=indices;d.normals=normals;if(colors)d.colors=colors;if(uvs)d.uvs=uvs;d.applyToMesh(mesh);mesh.isPickable=false;return mesh;}
 const shore=(a,seed)=>1+.045*Math.sin(a*5+seed)+.035*Math.sin(a*9-seed*.7)+.018*Math.cos(a*13);
 function island(i){const before=new Set(scene.meshes),rand=N.rng(i.seed*1723),pos=[],idx=[],colors=[],count=64;
   const rings=[{r:0,y:5.7,c:'#77866e'},{r:.23,y:5.1,c:'#677d61'},{r:.49,y:3.3,c:'#4e7856'},{r:.75,y:1.2,c:'#62864f'},{r:.86,y:.45,c:'#b7ae79'},{r:1,y:.10,c:'#c8bb8c'}];
   rings.forEach((ring,k)=>{for(let j=0;j<count;j++){const a=j/count*N.TAU,r=i.r*ring.r*shore(a,i.seed),h=ring.y*(i.r/13)*(1+.12*Math.sin(a*3+i.seed)*ring.r);pos.push(i.x+Math.sin(a)*r,h,i.z+Math.cos(a)*r);const col=C(ring.c).scale(.96+rand()*.06);colors.push(col.r,col.g,col.b,1);if(k){const b=k*count+j,p=(k-1)*count+j,n=(j+1)%count;idx.push(p,k*count+n,b,p,(k-1)*count+n,k*count+n);}}});
   const ground=meshData('sculpted-island',pos,idx,colors);ground.material=material('island-vertex','#ffffff');
   const stone=material('basalt','#7c8175'),trunkMat=material('bark','#625444');
   for(let j=0;j<20;j++){const a=rand()*N.TAU,r=.3+rand()*.45,x=i.x+Math.sin(a)*i.r*r,z=i.z+Math.cos(a)*i.r*r,y=(5.4-5.3*r)*(i.r/13);const rock=B.MeshBuilder.CreateIcoSphere('coastal-rock',{radius:.65+rand()*1.7,subdivisions:1,flat:true},scene);rock.position.set(x,y-.2,z);rock.scaling.set(1,.7+rand(),.7);rock.rotation.y=a;rock.material=stone;
     if(j%2===0){const height=2.2+rand()*2;const trunk=B.MeshBuilder.CreateCylinder('pine-trunk',{height,diameter:.22,tessellation:5},scene);trunk.position.set(x,y+height*.4,z);trunk.material=trunkMat;for(let t=0;t<3;t++){const tree=B.MeshBuilder.CreateCylinder('pine-canopy',{height:height*.7,diameterBottom:height*(.73-t*.14),diameterTop:0,tessellation:7},scene);tree.position.set(x,y+height*(.52+t*.23),z);tree.material=material('pine-'+(j%3),['#244e3e','#35634a','#467452'][j%3]);}}
   }
   if(i.seed===4){const x=i.x+4,z=i.z-2,base=4.5;for(const [diameter,height,y,hex]of [[2.3,6,base+3,'#dedac5'],[2.34,.9,base+4.4,'#a24f39'],[3.1,.2,base+6.1,'#263b3e'],[2.1,1,base+6.7,'#e3bf72'],[3.1,.5,base+7.4,'#384b4d']]){const m=B.MeshBuilder.CreateCylinder('lighthouse',{diameter,height,tessellation:16},scene);m.position.set(x,y,z);m.material=material('lighthouse-'+hex,hex);}}
   const added=scene.meshes.filter(m=>!before.has(m));merge(added);for(const m of scene.meshes)if(!before.has(m)){m.isPickable=false;m.freezeWorldMatrix();cast(m);}
 }
 function createOcean(){
  B.Effect.ShadersStore.ironOceanVertexShader=`precision highp float;attribute vec3 position;uniform mat4 worldViewProjection;varying vec3 p;void main(){p=position;gl_Position=worldViewProjection*vec4(position,1.0);}`;
  B.Effect.ShadersStore.ironOceanFragmentShader=`precision highp float;varying vec3 p;uniform float time;uniform vec3 eye;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float coast(vec3 island,float seed){vec2 q=p.xz-island.xy;float a=atan(q.x,q.y);float r=island.z*(1.+.045*sin(a*5.+seed)+.035*sin(a*9.-seed*.7)+.018*cos(a*13.));return length(q)-r;}
  void main(){vec2 q=p.xz;float t=time;float a=q.x*.36+q.y*.22-t*1.1,b=q.x*.71-q.y*.53+t*.8,c=q.x*1.8+q.y*1.4-t*1.6;
  vec3 n=normalize(vec3(-.16*cos(a)-.085*cos(b)-.036*cos(c),1.,-.1*cos(a)+.063*cos(b)-.028*cos(c)));
  float swell=sin(a)*.5+sin(b)*.23;float detail=noise(q*.65+vec2(t*.06,-t*.04));
  vec3 deep=mix(vec3(.025,.16,.22),vec3(.045,.31,.36),.5+swell*.19+detail*.24);
  float d=1000.;
  ${N.ISLANDS.map(i=>`d=min(d,coast(vec3(${i.x.toFixed(2)},${i.z.toFixed(2)},${i.r.toFixed(2)}),${i.seed.toFixed(2)}));`).join('\n')}
  float shallow=1.-smoothstep(-.5,9.,d);vec3 col=mix(deep,vec3(.11,.47,.44),shallow*.85);
  float caustic=pow(abs(sin(q.x*1.5+sin(q.y*1.3+t*.3))*sin(q.y*1.7+sin(q.x+t*.3))),12.);col+=caustic*shallow*.045;
  vec3 viewDir=normalize(eye-p);vec3 halfDir=normalize(viewDir+normalize(vec3(-.35,1.,-.45)));float spec=pow(max(dot(n,halfDir),0.),85.);col+=vec3(.72,.76,.62)*spec*.6;
  float crest=pow(max(0.,sin(a+sin(b)*.45)),22.)*smoothstep(.6,.9,detail);col+=crest*.065;
  float surf=(1.-smoothstep(.2,2.4,d)) * smoothstep(-.3,.15,d);float foam=smoothstep(.35,.8,sin(d*5.-t*1.5+noise(q*.8)*3.));col=mix(col,vec3(.68,.85,.77),surf*(.25+foam*.6));
  gl_FragColor=vec4(col,1.);}`;
  ocean=new B.ShaderMaterial('living-ocean',scene,{vertex:'ironOcean',fragment:'ironOcean'},{attributes:['position'],uniforms:['worldViewProjection','time','eye']});ocean.setFloat('time',0);ocean.setVector3('eye',V(0,95,-65));
  const mesh=B.MeshBuilder.CreateGround('ocean',{width:1100,height:1100},scene);mesh.material=ocean;mesh.isPickable=false;return mesh;
 }
 function decorateShip(root,s,h,flag){const w=s.width,l=s.length,steel=material('detail-steel','#627c85'),dark=material('detail-dark','#21343e'),wood=material('lifeboat','#bfa67a'),rail=material('rail','#a3b8b8');
  const addBox=(name,width,height,depth,x,y,z,m)=>{const a=B.MeshBuilder.CreateBox(name,{width,height,depth},scene);a.position.set(x,y,z);a.parent=root;a.material=m;return a;};
  // Longitudinal deck planking, capstans, vents, railings, davits and torpedo launchers.
  for(let j=-3;j<=3;j++)addBox('deck-seam',.018,.012,l*.66,j*w*.12,h+.12,-l*.05,dark);
  for(const side of [-1,1]){
   const x=side*w*.59;addBox('railing',.035,.035,l*.51,x,h+.46,-l*.06,rail);
   for(let j=0;j<8;j++)addBox('stanchion',.035,.36,.035,x,h+.28,-l*.30+j*l*.065,rail);
   for(let j=0;j<5;j++)addBox('porthole',.028,.13,.19,side*w*.655,h*.62,-l*.21+j*l*.085,dark);
   const boat=B.MeshBuilder.CreateCapsule('lifeboat',{height:1.5,radius:.2,tessellation:8,subdivisions:1},scene);boat.rotation.x=Math.PI/2;boat.position.set(side*w*.47,h+.29,-l*.13);boat.parent=root;boat.material=wood;
   for(let j=0;j<2;j++){const tube=B.MeshBuilder.CreateCylinder('torpedo-tube',{height:1.4,diameter:.15,tessellation:8},scene);tube.rotation.x=Math.PI/2;tube.position.set(side*w*.36+j*.18,h+.26,-l*.25);tube.parent=root;tube.material=steel;}
  }
  for(const z of [-l*.41,l*.39])for(const x of [-w*.2,w*.2])addBox('bollard',.16,.22,.16,x,h+.2,z,dark);
  for(let j=0;j<5;j++)addBox('vent',w*.42,.10,.045,0,h+.89,-l*.06+j*.12,dark);
  addBox('mast-yard',1.6,.06,.06,0,h+2.55,0,steel);
  const direct=root.getChildMeshes().filter(m=>m.parent===root&&m!==flag&&m.name!=='ship-shadow');
  // Merge in local coordinates; animated turrets and flag stay independent.
  merge(direct,root);
  for(const turret of root.getChildren().filter(n=>n.name==='turret')){
   const local=turret.position.clone();turret.position.set(0,0,0);merge(turret.getChildMeshes(),turret);turret.position.copyFrom(local);
  }
  root.getChildMeshes().forEach(m=>{m.isPickable=false;if(m.material?.alpha===1)cast(m);});
  const foam=material('wake-foam','#c0e8df',.65);foam.disableLighting=true;foam.emissiveColor=C('#b5d8d2');
  if(!foam.diffuseTexture){const tex=new B.DynamicTexture('propeller-foam',{width:128,height:256},scene,false),ctx=tex.getContext(),random=N.rng(37);ctx.clearRect(0,0,128,256);const gradient=ctx.createRadialGradient(64,128,0,64,128,65);if(gradient?.addColorStop){gradient.addColorStop(0,'rgba(215,246,236,.65)');gradient.addColorStop(.4,'rgba(215,246,236,.28)');gradient.addColorStop(1,'rgba(215,246,236,0)');ctx.save();ctx.translate(0,-128);ctx.scale(1,2);ctx.fillStyle=gradient;ctx.fillRect(0,0,128,256);ctx.restore();for(let j=0;j<180;j++){const y=random()*256,x=64+(random()-.5)*70;ctx.fillStyle='rgba(225,250,242,'+(.12*Math.sin(y/256*Math.PI))+')';ctx.beginPath();ctx.ellipse(x,y,1+random()*3,2+random()*6,0,0,Math.PI*2);ctx.fill();}}tex.hasAlpha=true;tex.update();foam.diffuseTexture=tex;foam.useAlphaFromDiffuseTexture=true;foam.transparencyMode=B.Material.MATERIAL_ALPHABLEND;}

  const positions=[-.18,.06,-l*.42,.18,.06,-l*.42,-w*1.7,.06,-l*2.15,w*1.7,.06,-l*2.15];
  const colors=[1,1,1,.55,1,1,1,.55,1,1,1,0,1,1,1,0];
  const wake=meshData('tapered-wake',positions,[0,2,1,1,2,3],colors,[0,1,1,1,0,0,1,0]);wake.hasVertexAlpha=true;wake.material=foam;wake.parent=root;wake.visibility=0;
  return wake;
 }
 let puffTexture;
 function puff(name,size,x,y,z,hex,glow=false){if(!puffTexture){puffTexture=new B.DynamicTexture('soft-particles',{width:64,height:64},scene,false);const ctx=puffTexture.getContext(),g=ctx.createRadialGradient(32,32,1,32,32,31);if(g?.addColorStop){g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);}puffTexture.hasAlpha=true;puffTexture.update();}
  const m=material('puff-'+hex,hex);m.diffuseTexture=puffTexture;m.useAlphaFromDiffuseTexture=true;m.disableLighting=true;m.emissiveColor=C(hex).scale(glow?1:.7);m.backFaceCulling=false;m.transparencyMode=B.Material.MATERIAL_ALPHABLEND;
  const mesh=B.MeshBuilder.CreatePlane(name,{size},scene);mesh.position.set(x,y,z);mesh.material=m;mesh.billboardMode=B.Mesh.BILLBOARDMODE_ALL;mesh.isPickable=false;return mesh;
 }
 return {island,createOcean,decorateShip,puff,update:(time,camera)=>{ocean?.setFloat('time',time);ocean?.setVector3('eye',camera.position);}};
};
})();
