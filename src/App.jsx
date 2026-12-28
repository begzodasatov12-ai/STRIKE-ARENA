import React,{useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

function Arena(){
 const host=useRef(null);
 const [assetState,setAssetState]=useState('ASSETLAR KUTILMOQDA');
 useEffect(()=>{
  const el=host.current;if(!el)return;
  let disposed=false;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color('#a8b0ad');
  scene.fog=new THREE.FogExp2('#a8b0ad',.0065);
  const camera=new THREE.PerspectiveCamera(65,el.clientWidth/Math.max(el.clientHeight,1),.1,220);
  camera.position.set(0,4.2,7);
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.setSize(el.clientWidth,el.clientHeight);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.0;
  el.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xdce8ee,0x62594a,1.05));
  const sun=new THREE.DirectionalLight(0xffe0b5,2.7);
  sun.position.set(-32,48,24);sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.camera.left=-55;sun.shadow.camera.right=55;
  sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;
  sun.shadow.bias=-0.00018;scene.add(sun);

  const pmrem=new THREE.PMREMGenerator(renderer);
  new RGBELoader().load('/hdri/desert_hdri.hdr',hdr=>{
   if(disposed){hdr.dispose();return;}
   hdr.mapping=THREE.EquirectangularReflectionMapping;
   const env=pmrem.fromEquirectangular(hdr);
   scene.environment=env.texture;
   scene.background=hdr;
   hdr.userData.pmrem=env;
   pmrem.dispose();
  },undefined,err=>console.warn('HDRI topilmadi: /public/hdri/desert_hdri.hdr',err));

  const textureLoader=new THREE.TextureLoader();
  const loadTex=(path,repeat=12,color=false)=>{
   const t=textureLoader.load(path,undefined,undefined,()=>console.warn('Texture topilmadi:',path));
   t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat,repeat);
   if(color)t.colorSpace=THREE.SRGBColorSpace;
   t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
   return t;
  };
  const sandMat=new THREE.MeshStandardMaterial({
   map:loadTex('/textures/sand_color.jpg',18,true),
   normalMap:loadTex('/textures/sand_normal.jpg',18),
   roughnessMap:loadTex('/textures/sand_roughness.jpg',18),
   roughness:1,metalness:0
  });
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(110,110,1,1),sandMat);
  ground.rotation.x=-Math.PI/2;ground.position.y=-.12;ground.receiveShadow=true;scene.add(ground);

  const asphaltMat=new THREE.MeshStandardMaterial({
   map:loadTex('/textures/ground_color.jpg',10,true),
   normalMap:loadTex('/textures/ground_normal.jpg',10),
   roughnessMap:loadTex('/textures/ground_roughness.jpg',10),
   roughness:.94,metalness:0
  });
  const yard=new THREE.Mesh(new THREE.PlaneGeometry(58,58),asphaltMat);
  yard.rotation.x=-Math.PI/2;yard.position.y=-.095;yard.receiveShadow=true;scene.add(yard);

  const loader=new GLTFLoader();
  const player=new THREE.Group();scene.add(player);
  const mixers=[];
  let activeActions={},currentAction=null,playerReady=false;
  const findClip=(clips,terms)=>clips.find(c=>terms.some(t=>c.name.toLowerCase().includes(t)));
  function play(name){
   const next=activeActions[name]||activeActions.idle;
   if(!next||next===currentAction)return;
   next.reset().fadeIn(.22).play();
   if(currentAction)currentAction.fadeOut(.22);
   currentAction=next;
  }
  loader.load('/models/strike_soldier.glb',gltf=>{
   if(disposed)return;
   const model=gltf.scene;
   model.scale.setScalar(1);
   model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){o.material.envMapIntensity=1.0;}}});
   player.add(model);playerReady=true;
   if(gltf.animations?.length){
    const mixer=new THREE.AnimationMixer(model);mixers.push(mixer);
    const idle=findClip(gltf.animations,['idle','stand']);
    const walk=findClip(gltf.animations,['walk']);
    const run=findClip(gltf.animations,['run']);
    const jump=findClip(gltf.animations,['jump']);
    for(const [key,clip] of Object.entries({idle,walk,run,jump})){
     if(clip)activeActions[key]=mixer.clipAction(clip);
    }
    play('idle');
   }
   setAssetState('3D ASSETLAR YUKLANDI');
  },undefined,err=>{console.error('Soldier GLB load error',err);setAssetState('ASKAR MODELI TOPILMADI — strike_soldier.glb faylini tekshiring');});

  const mapAssets=[
   {path:'/models/warehouse.glb',position:[-17,0,-15],scale:1,rotation:0},
   {path:'/models/container_40ft.glb',position:[-17,0,8],scale:1,rotation:Math.PI/2},
   {path:'/models/container_40ft.glb',position:[17,0,8],scale:1,rotation:Math.PI/2},
   {path:'/models/container_40ft.glb',position:[-7,0,-20],scale:1,rotation:0},
   {path:'/models/container_40ft.glb',position:[8,0,21],scale:1,rotation:0}
  ];
  let mapLoaded=0;
  mapAssets.forEach(asset=>loader.load(asset.path,gltf=>{
   if(disposed)return;
   const obj=gltf.scene;obj.position.set(...asset.position);obj.scale.setScalar(asset.scale);obj.rotation.y=asset.rotation;
   obj.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material)o.material.envMapIntensity=1.0;}});
   scene.add(obj);mapLoaded++;
   if(mapLoaded===mapAssets.length)setAssetState('XARITA MODELLARI YUKLANDI');
  },undefined,err=>console.warn('Map GLB yuklanmadi:',asset.path,err)));

  // Lightweight dust motes, emitted around the moving player.
  const particleCount=220;
  const particlePositions=new Float32Array(particleCount*3);
  const particleLife=new Float32Array(particleCount);
  for(let i=0;i<particleCount;i++){particlePositions[i*3]=999;particlePositions[i*3+1]=-10;particlePositions[i*3+2]=999;particleLife[i]=0;}
  const particleGeo=new THREE.BufferGeometry();
  particleGeo.setAttribute('position',new THREE.BufferAttribute(particlePositions,3));
  const dust=new THREE.Points(particleGeo,new THREE.PointsMaterial({color:0xc7b18b,size:.085,transparent:true,opacity:.34,depthWrite:false}));
  scene.add(dust);
  const sparkCount=90;
  const sparkPositions=new Float32Array(sparkCount*3);
  const sparkVelocity=Array.from({length:sparkCount},()=>new THREE.Vector3());
  const sparkLife=new Float32Array(sparkCount);
  for(let i=0;i<sparkCount;i++){sparkPositions[i*3+1]=-10;sparkLife[i]=0;}
  const sparkGeo=new THREE.BufferGeometry();
  sparkGeo.setAttribute('position',new THREE.BufferAttribute(sparkPositions,3));
  const sparks=new THREE.Points(sparkGeo,new THREE.PointsMaterial({color:0xffbd72,size:.105,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));
  scene.add(sparks);
  function emitSparks(){
   for(let n=0;n<10;n++){
    const i=Array.from(sparkLife).findIndex(v=>v<=0);if(i<0)break;
    sparkPositions[i*3]=player.position.x+Math.sin(yaw)*.8;
    sparkPositions[i*3+1]=1.0+Math.random()*.45;
    sparkPositions[i*3+2]=player.position.z+Math.cos(yaw)*.8;
    sparkVelocity[i].set((Math.random()-.5)*3,Math.random()*2+1,(Math.random()-.5)*3);
    sparkLife[i]=.28+Math.random()*.25;
   }
  }

  let yaw=0;const keys={};let down=false,lastX=0;
  const onKey=e=>{keys[e.key.toLowerCase()]=e.type==='keydown';};
  const onDown=e=>{down=true;lastX=e.clientX;renderer.domElement.setPointerCapture?.(e.pointerId);emitSparks();};
  const onMove=e=>{if(down){yaw-=(e.clientX-lastX)*.005;lastX=e.clientX;}};
  const onUp=()=>down=false;
  window.addEventListener('keydown',onKey);window.addEventListener('keyup',onKey);
  renderer.domElement.addEventListener('pointerdown',onDown);
  window.addEventListener('pointermove',onMove);window.addEventListener('pointerup',onUp);
  const onResize=()=>{
   if(!el.clientWidth||!el.clientHeight)return;
   camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();
   renderer.setSize(el.clientWidth,el.clientHeight);composer.setSize(el.clientWidth,el.clientHeight);
  };
  window.addEventListener('resize',onResize);

  const composer=new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene,camera));
  const ssao=new SSAOPass(scene,camera,Math.max(1,el.clientWidth),Math.max(1,el.clientHeight));
  ssao.kernelRadius=12;ssao.minDistance=.002;ssao.maxDistance=.12;composer.addPass(ssao);
  const bloom=new UnrealBloomPass(new THREE.Vector2(el.clientWidth,el.clientHeight),.22,.35,.88);
  composer.addPass(bloom);
  const bokeh=new BokehPass(scene,camera,{focus:18,aperture:.000012,maxblur:.0012});
  composer.addPass(bokeh);
  composer.addPass(new OutputPass());

  const clock=new THREE.Clock();
  let frame=0, dustCursor=0;
  const forward=new THREE.Vector3(0,0,-1);
  function emitDust(){
   for(let n=0;n<3;n++){
    const i=dustCursor++%particleCount;
    particlePositions[i*3]=player.position.x+(Math.random()-.5)*.45;
    particlePositions[i*3+1]=.08+Math.random()*.12;
    particlePositions[i*3+2]=player.position.z+(Math.random()-.5)*.45;
    particleLife[i]=1;
   }
  }
  const tick=()=>{
   frame=requestAnimationFrame(tick);
   const dt=Math.min(clock.getDelta(),.04);
   const move=new THREE.Vector3();
   if(keys.w||keys.arrowup)move.z-=1;if(keys.s||keys.arrowdown)move.z+=1;
   if(keys.a||keys.arrowleft)move.x-=1;if(keys.d||keys.arrowright)move.x+=1;
   const moving=move.lengthSq()>0;
   const sprint=moving&&(keys.shift||keys['shift']);
   if(moving){
    move.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
    player.position.addScaledVector(move,dt*(sprint?6.0:3.4));
    emitDust();
   }
   player.position.x=THREE.MathUtils.clamp(player.position.x,-25,25);
   player.position.z=THREE.MathUtils.clamp(player.position.z,-25,25);
   player.rotation.y=yaw;
   play(moving?(sprint?'run':'walk'):'idle');
   mixers.forEach(m=>m.update(dt));
   for(let i=0;i<particleCount;i++){
    if(particleLife[i]>0){particleLife[i]-=dt*1.15;particlePositions[i*3+1]+=.24*dt;particlePositions[i*3]+=(Math.random()-.5)*dt*.25;}
    else particlePositions[i*3+1]=-10;
   }
   particleGeo.attributes.position.needsUpdate=true;
   for(let i=0;i<sparkCount;i++){
    if(sparkLife[i]>0){sparkLife[i]-=dt;sparkPositions[i*3]+=sparkVelocity[i].x*dt;sparkPositions[i*3+1]+=sparkVelocity[i].y*dt;sparkPositions[i*3+2]+=sparkVelocity[i].z*dt;sparkVelocity[i].y-=5*dt;}
    else sparkPositions[i*3+1]=-10;
   }
   sparkGeo.attributes.position.needsUpdate=true;
   const offset=new THREE.Vector3(Math.sin(yaw)*6.2,3.2,Math.cos(yaw)*6.2);
   const target=player.position.clone().add(offset);
   camera.position.lerp(target,1-Math.pow(.001,dt));
   camera.lookAt(player.position.x,1.12,player.position.z);
   composer.render();
  };
  tick();
  return()=>{
   disposed=true;cancelAnimationFrame(frame);
   window.removeEventListener('keydown',onKey);window.removeEventListener('keyup',onKey);
   window.removeEventListener('resize',onResize);window.removeEventListener('pointermove',onMove);window.removeEventListener('pointerup',onUp);
   renderer.domElement.removeEventListener('pointerdown',onDown);
   mixers.forEach(m=>m.stopAllAction());composer.dispose();renderer.dispose();
   if(renderer.domElement.parentNode)renderer.domElement.parentNode.removeChild(renderer.domElement);
   scene.traverse(o=>{if(o.geometry)o.geometry.dispose();});
  };
 },[]);
 return <div className="arena" ref={host}><div className="asset-status">{assetState}</div><div className="control-hint">W A S D — HARAKAT · SICHQONCHA — KAMERA</div></div>;
}
export default function App(){
 const [view,setView]=useState('home');const [room,setRoom]=useState('');const [copied,setCopied]=useState(false);const tg=window.Telegram?.WebApp;
 useEffect(()=>{tg?.ready?.();tg?.expand?.();},[]);
 function create(){const code=Math.random().toString(36).slice(2,8).toUpperCase();setRoom(code);setView('lobby');}
 return <main><header><div className="brand"><span className="mark">✦</span><div>STRIKE <b>ARENA</b><small>TACTICAL COMBAT • EARLY ACCESS</small></div></div><span className="online"><i/> ONLINE</span></header>
 {view==='home'?<section className="hero"><div className="eyebrow">OPERATION: FRONTLINE</div><h1>ENTER THE<br/><em>ARENA.</em></h1><p>Do‘stlaring bilan taktik jangga tayyorlan. Xonani yarat yoki kod orqali qo‘shil.</p><div className="actions"><button onClick={create}>XONA YARAT <span>↗</span></button><button className="secondary" onClick={()=>setView('join')}>KOD BILAN KIRISH</button></div><div className="features"><span>◈ THIRD-PERSON</span><span>◈ CINEMATIC 3D</span><span>◈ 1 VS 1</span></div><div className="preview"><Arena/><div className="preview-label">STRIKE FACILITY • DESERT OUTPOST <b>REALISTIC BUILD</b></div></div></section>
 :view==='join'?<section className="panel"><button className="back" onClick={()=>setView('home')}>← ORQAGA</button><h2>JANGGA QO‘SHILISH</h2><p>Do‘sting yuborgan xona kodini kiriting.</p><input value={room} onChange={e=>setRoom(e.target.value.toUpperCase())} placeholder="ROOM CODE" maxLength={8}/><button onClick={()=>room.trim()&&setView('lobby')}>DAVOM ET →</button></section>
 :<section className="panel"><button className="back" onClick={()=>setView('home')}>← CHIQISH</button><div className="eyebrow">ROOM CREATED</div><h2>JANG XONASI</h2><p>Do‘stingga ushbu kodni yubor.</p><div className="roomcode">{room}</div><button onClick={()=>{navigator.clipboard?.writeText(room);setCopied(true);}}>{copied?'NUSXALANDI ✓':'KODNI NUSXALASH'}</button><div className="notice">Hozircha prototip: multiplayer server va haqiqiy ovozli aloqa keyingi bosqichda ulanadi.</div></section>}
 <footer>STRIKE ARENA <span>BUILD 0.4 • CINEMATIC ASSET PIPELINE</span></footer></main>;
}
