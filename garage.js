// Virtual garage: loads three.js only when the section is near the screen.
const stage=document.getElementById('garageStage'),msg=document.getElementById('garageMsg'),bar=document.getElementById('garageControls');
const io=new IntersectionObserver(([e])=>{if(!e.isIntersecting)return;io.disconnect();start().catch(err=>{console.warn(err);msg.hidden=false;msg.textContent='3D view is not available on this device.'})},{rootMargin:'300px'});
if(stage)io.observe(stage);

async function start(){
const THREE=await import('three');
const load=p=>import('three/addons/'+p);
const [{OrbitControls},{EffectComposer},{RenderPass},{SSRPass},{UnrealBloomPass},{OutputPass},{GLTFLoader}]=await Promise.all([
 load('controls/OrbitControls.js'),load('postprocessing/EffectComposer.js'),load('postprocessing/RenderPass.js'),load('postprocessing/SSRPass.js'),load('postprocessing/UnrealBloomPass.js'),load('postprocessing/OutputPass.js'),load('loaders/GLTFLoader.js')]);
const lite=matchMedia('(pointer:coarse)').matches||innerWidth<800;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const R=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,lite?1.25:1.75));
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.15;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,.1,200);cam.position.set(5,2.2,5.4);

// Volumetric clouds: a short ray march through 3D noise on a sky dome
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{t:{value:0},on:{value:1}},
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float t,on;varying vec3 d;
 float h(vec3 p){return fract(sin(dot(p,vec3(17.1,113.5,61.7)))*43758.5);}
 float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 void main(){vec3 r=normalize(d);vec3 c=mix(vec3(.035,.028,.03),vec3(.004,.008,.022),smoothstep(0.,.5,r.y));
  float a=0.;if(on>.5&&r.y>.02)for(int i=0;i<${lite?5:12};i++){vec3 p=r*(2.+float(i)*.16)/(r.y+.18)+vec3(t*.04,0,0);
   float q=n(p)*.6+n(p*2.3)*.3+n(p*5.1)*.1;float k=smoothstep(.52,.8,q)*.22;
   c=mix(c,mix(vec3(.02,.025,.045),vec3(.2,.14,.1),q*q),k*(1.-a));a+=k*(1.-a);}
  gl_FragColor=vec4(c,1.);}`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(90,32,16),skyMat);scene.add(sky);

// Indirect light (approximate global illumination): the sky and two softboxes baked into an environment map
const envScene=new THREE.Scene();envScene.add(sky.clone());
for(const [x,col] of [[-6,0x9fbfff],[6,0xffc875]]){const b=new THREE.Mesh(new THREE.PlaneGeometry(5,3),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(8),side:THREE.DoubleSide}));b.position.set(x,4,2);b.lookAt(0,0,0);envScene.add(b)}
scene.environment=new THREE.PMREMGenerator(R).fromScene(envScene,.04).texture;
scene.add(new THREE.HemisphereLight(0x8fa8d8,0x3a2a18,1.2));
const sun=new THREE.DirectionalLight(0xffe2b0,2.8);sun.position.set(4,7,3);sun.castShadow=true;
sun.shadow.mapSize.setScalar(lite?1024:2048);Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6});sun.shadow.bias=-.0005;scene.add(sun);

// Normal map: carbon-fibre weave generated in code
const S=64,px=new Uint8Array(S*S*4);
for(let y=0;y<S;y++)for(let x=0;x<S;x++){const w=((x>>3)+(y>>3))&1,v=Math.sin(((w?x:y)%8+.5)/8*Math.PI*2)*50;px.set([128+(w?v:0),128+(w?0:v),235,255],(y*S+x)*4)}
const weave=new THREE.DataTexture(px,S,S);weave.wrapS=weave.wrapT=THREE.RepeatWrapping;weave.repeat.set(6,3);weave.magFilter=THREE.LinearFilter;weave.needsUpdate=true;

// PBR materials
const paint=new THREE.MeshPhysicalMaterial({color:0x2a4578,metalness:.55,roughness:.28,clearcoat:1,normalMap:weave});
const rubber=new THREE.MeshStandardMaterial({color:0x0a0a0c,roughness:.85});
const alloy=new THREE.MeshStandardMaterial({color:0xc9cdd6,metalness:1,roughness:.25});
const gold=new THREE.MeshStandardMaterial({color:0xf0b33d,metalness:.9,roughness:.3});
const glow=new THREE.MeshStandardMaterial({color:0x000000,emissive:0xffa928,emissiveIntensity:5});

let car=new THREE.Group();const wheels=[];
function add(g,m,x,y,z,parent=car){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
const box=(w,h,d,m,x,y,z)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z);
box(2.2,.34,.8,paint,-.3,.48,0);
const nose=add(new THREE.CylinderGeometry(.09,.34,1.5,4),paint,1.52,.46,0);nose.rotation.set(0,0,-Math.PI/2);
for(const z of[-.62,.62]){box(1.15,.3,.36,paint,-.5,.42,z);box(1.15,.03,.02,gold,-.5,.52,z*1.3)}
box(.45,.06,1.7,paint,2.15,.2,0);box(.5,.07,1.4,paint,-1.75,.98,0);
for(const z of[-.72,.72]){box(.55,.45,.04,paint,-1.75,.82,z);box(.45,.2,.04,gold,2.15,.27,z*1.18)}
box(.1,.5,.1,alloy,-1.65,.68,0);box(.7,.35,.34,paint,-.85,.8,0);
const hoop=add(new THREE.TorusGeometry(.27,.035,8,24,Math.PI),alloy,-.45,.65,0);hoop.rotation.y=Math.PI/2;
add(new THREE.SphereGeometry(.17,24,16),gold,-.18,.77,0);
box(.04,.07,.3,glow,-1.93,.5,0);
for(const x of[-1.25,1.35])for(const z of[-.95,.95]){const w=new THREE.Group();w.position.set(x,.38,z);car.add(w);wheels.push(w);
 add(new THREE.TorusGeometry(.27,.11,16,40),rubber,0,0,0,w);
 const hub=add(new THREE.CylinderGeometry(.19,.19,.2,24),alloy,0,0,0,w);hub.rotation.x=Math.PI/2;
 for(let i=0;i<3;i++){const s=add(new THREE.BoxGeometry(.36,.05,.23),gold,0,0,0,w);s.rotation.z=i*Math.PI/3}
 box(.06,.04,Math.abs(z)-.3,alloy,x,.42,z/2)}
scene.add(car);
// Blender: if assets/car.glb exists, it replaces the built-in car
new GLTFLoader().load('/assets/car.glb',g=>{const m=g.scene,b=new THREE.Box3().setFromObject(m),s=4.4/Math.max(...b.getSize(new THREE.Vector3()));m.scale.setScalar(s);
 const c=new THREE.Box3().setFromObject(m),mid=c.getCenter(new THREE.Vector3());m.position.set(-mid.x,-c.min.y,-mid.z);
 m.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});scene.remove(car);wheels.length=0;car=m;scene.add(m)},undefined,()=>{});

const floor=add(new THREE.CircleGeometry(14,64),new THREE.MeshStandardMaterial({color:0x1a1f2a,roughness:.35,metalness:.6,envMapIntensity:.4}),0,0,0,scene);
floor.rotation.x=-Math.PI/2;floor.castShadow=false;

// Instancing: 96 kerb blocks drawn in one call
const kerb=new THREE.InstancedMesh(new THREE.BoxGeometry(.5,.08,.22),new THREE.MeshStandardMaterial({roughness:.6}),96),o=new THREE.Object3D();
for(let i=0;i<96;i++){const a=i/96*Math.PI*2;o.position.set(Math.cos(a)*4.6,.04,Math.sin(a)*4.6);o.rotation.y=-a+Math.PI/2;o.updateMatrix();kerb.setMatrixAt(i,o.matrix);kerb.setColorAt(i,new THREE.Color(i%2?0xf0b33d:0xe8e6e0))}
kerb.receiveShadow=true;scene.add(kerb);

// Particle system: rising sparks
const N=lite?120:350,pos=new Float32Array(N*3);
const seed=i=>{const a=Math.random()*6.28,r=2.5+Math.random()*4;pos.set([Math.cos(a)*r,Math.random()*3,Math.sin(a)*r],i*3)};
for(let i=0;i<N;i++)seed(i);
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pos,3));
const dot=new THREE.DataTexture(new Uint8Array(Array.from({length:256},(_,i)=>[255,255,255,Math.hypot(i%16-7.5,(i>>4)-7.5)<7?255:0]).flat()),16,16);dot.needsUpdate=true;
const sparks=new THREE.Points(pg,new THREE.PointsMaterial({map:dot,color:new THREE.Color(0xffb63d).multiplyScalar(2),size:.035,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(sparks);

// Post-processing: screen space reflections, then bloom
const composer=new EffectComposer(R),plain=new RenderPass(scene,cam);
const ssr=new SSRPass({renderer:R,scene,camera:cam,width:512,height:512,selects:[floor],groundReflector:null});
ssr.opacity=.45;ssr.maxDistance=4;ssr.thickness=.05;
const bloom=new UnrealBloomPass(new THREE.Vector2(512,512),.4,.35,1.8);
plain.enabled=lite;ssr.enabled=!lite;
for(const p of[plain,ssr,bloom,new OutputPass()])composer.addPass(p);

const ctl=new OrbitControls(cam,R.domElement);ctl.target.set(0,.5,0);ctl.enableZoom=false;ctl.enablePan=false;ctl.enableDamping=true;
ctl.minPolarAngle=.6;ctl.maxPolarAngle=1.48;ctl.autoRotate=!calm;ctl.autoRotateSpeed=.8;
R.domElement.style.touchAction='pan-y';
R.domElement.setAttribute('aria-label','3D model of a formula student race car');
const size=()=>{const w=stage.clientWidth,h=stage.clientHeight;cam.aspect=w/h;cam.fov=w<h*1.3?52:38;cam.updateProjectionMatrix();R.setSize(w,h);composer.setPixelRatio(R.getPixelRatio());composer.setSize(w,h)};
stage.append(R.domElement);msg.hidden=true;size();new ResizeObserver(size).observe(stage);

const toggle=(label,on,fn)=>{const b=bar.appendChild(document.createElement('button'));b.type='button';b.textContent=label;b.setAttribute('aria-pressed',on);b.onclick=()=>{on=!on;b.setAttribute('aria-pressed',on);fn(on);draw()}};
toggle('Volumetric clouds',true,v=>skyMat.uniforms.on.value=+v);
toggle('Shadows',true,v=>sun.castShadow=v);
toggle('Reflections',!lite,v=>{ssr.enabled=v;plain.enabled=!v});
toggle('Bloom',true,v=>bloom.enabled=v);
toggle('Particles',true,v=>sparks.visible=v);
toggle('Carbon normal map',true,v=>{paint.normalMap=v?weave:null;paint.needsUpdate=true});
toggle('Spin',!calm,v=>ctl.autoRotate=v);
bar.hidden=false;

const clock=new THREE.Clock();
function draw(){ctl.update();composer.render()}
function frame(){const dt=Math.min(clock.getDelta(),.05);
 if(!calm){skyMat.uniforms.t.value+=dt;for(const w of wheels)w.rotation.z-=dt*3;
  for(let i=0;i<N;i++){pos[i*3+1]+=dt*.4;if(pos[i*3+1]>3){seed(i);pos[i*3+1]=0}}pg.attributes.position.needsUpdate=true}
 draw()}
// Render only while visible, to save battery
new IntersectionObserver(([e])=>{clock.getDelta();R.setAnimationLoop(e.isIntersecting?frame:null)}).observe(stage);
}
