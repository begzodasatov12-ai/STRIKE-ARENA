import React,{useCallback,useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {VoiceChat} from './voice.js';

// Guard against malformed GLTF geometries whose morphAttributes field is null.
// Three.Mesh calls updateMorphTargets() in its constructor, before GLTF scene
// traversal can repair the geometry, so normalize it at the prototype boundary.
const originalUpdateMorphTargets = THREE.Mesh.prototype.updateMorphTargets;
THREE.Mesh.prototype.updateMorphTargets = function safeUpdateMorphTargets() {
  const geometry = this.geometry;
  if (!geometry || typeof geometry !== 'object') {
    this.morphTargetInfluences = undefined;
    this.morphTargetDictionary = undefined;
    return;
  }
  if (!geometry.morphAttributes || typeof geometry.morphAttributes !== 'object') {
    geometry.morphAttributes = {};
  }
  return originalUpdateMorphTargets.call(this);
};

// Final safety net for Three.js frustum culling. Some imported GLTF mesh
// variants can reach the renderer with a missing bounding sphere. The engine's
// culling path copies that sphere and expects a valid .center vector.
const originalIntersectsObject = THREE.Frustum.prototype.intersectsObject;
THREE.Frustum.prototype.intersectsObject = function safeIntersectsObject(object) {
  if (object && object.isMesh) {
    const geometry = object.geometry;
    if (geometry && (!geometry.boundingSphere || !geometry.boundingSphere.center)) {
      const position = geometry.attributes?.position;
      if (position && position.count > 0) {
        try {
          geometry.computeBoundingSphere();
        } catch (error) {
          geometry.boundingSphere = null;
        }
      }
      if (!geometry.boundingSphere || !geometry.boundingSphere.center) {
        geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 0);
      }
    }
    if (object.boundingSphere !== undefined &&
        (!object.boundingSphere || !object.boundingSphere.center)) {
      object.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 0);
    }
  }
  return originalIntersectsObject.call(this, object);
};

function Arena({onHud,controlsRef,networkRef,remotePlayersRef}){
 const host=useRef(null);
 useEffect(()=>{
  const el=host.current;if(!el)return;
  let dead=false,raf=0,lastHud=0,score=0,kills=0,ammo=30,reserve=120,health=100,reloading=false,reloadUntil=0;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#8c9698');scene.fog=new THREE.FogExp2('#96958a',.0042);
  const camera=new THREE.PerspectiveCamera(78,el.clientWidth/Math.max(1,el.clientHeight),.1,320);
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));renderer.setSize(el.clientWidth,el.clientHeight);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;
  renderer.useLegacyLights=false;
  el.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xc8d0d2,0x302b24,.62));
  const fill=new THREE.DirectionalLight(0xb8c3c8,.28);fill.position.set(24,18,-20);scene.add(fill);
  const sun=new THREE.DirectionalLight(0xffdfb0,2.15);sun.position.set(-34,58,31);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-62;sun.shadow.camera.right=62;sun.shadow.camera.top=62;sun.shadow.camera.bottom=-62;sun.shadow.bias=-.00018;sun.shadow.normalBias=.025;scene.add(sun);
  let envTarget=null;
  new RGBELoader().load('/hdri/desert_hdri.hdr',hdr=>{if(dead){hdr.dispose();return;}hdr.mapping=THREE.EquirectangularReflectionMapping;envTarget=new THREE.PMREMGenerator(renderer).fromEquirectangular(hdr);scene.environment=envTarget.texture;scene.background=hdr;},undefined,()=>{});
  const tex=(url,repeat=12,srgb=false)=>{const t=new THREE.TextureLoader().load(url,undefined,undefined,()=>{});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat,repeat);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;};
  const groundMat=new THREE.MeshStandardMaterial({map:tex('/textures/sand_color.jpg',13,true),normalMap:tex('/textures/sand_normal.jpg',13),roughnessMap:tex('/textures/sand_roughness.jpg',13),roughness:1,metalness:0});
  // Broad sculpted terrain: flat playable centre, gently rising uneven perimeter.
  const terrainGeometry=new THREE.PlaneGeometry(160,160,128,128);
  const terrainPos=terrainGeometry.attributes.position;
  for(let i=0;i<terrainPos.count;i++){
   const x=terrainPos.getX(i),z=terrainPos.getY(i);
   const edge=Math.max(Math.abs(x),Math.abs(z))/80;
   const fade=THREE.MathUtils.smoothstep(edge,.28,1);
   const ridge=(Math.sin(x*.105+Math.cos(z*.07))*1.8+Math.cos(z*.13-x*.035)*1.25+Math.sin((x+z)*.22)*.38)*fade;
   terrainPos.setZ(i,-.08+ridge+fade*fade*2.2);
  }
  terrainPos.needsUpdate=true;terrainGeometry.computeVertexNormals();terrainGeometry.computeBoundingSphere();
  const ground=new THREE.Mesh(terrainGeometry,groundMat);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  const asphalt=new THREE.Mesh(new THREE.MeshStandardMaterial({map:tex('/textures/ground_color.jpg',6,true),normalMap:tex('/textures/ground_normal.jpg',6),roughnessMap:tex('/textures/ground_roughness.jpg',6),roughness:1,metalness:0}),new THREE.PlaneGeometry(58,58));asphalt.rotation.x=-Math.PI/2;asphalt.position.y=-.055;asphalt.receiveShadow=true;scene.add(asphalt);
  const mat=(color,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const concrete=mat('#777b78'),dark=mat('#30383a'),yellow=mat('#c49a4d'),olive=mat('#555c4b');
  function block(x,y,z,w,h,d,m,rot=0){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.y=rot;o.castShadow=true;o.receiveShadow=true;scene.add(o);return o;}
  // Original tactical cover geometry supplements the imported environment assets.
  for(let i=-2;i<=2;i++){block(i*7,.65,-29,5,1.3,.8,concrete);block(i*7,.65,29,5,1.3,.8,concrete);}
  block(-29,1,0,.8,2,58,concrete);block(29,1,0,.8,2,58,concrete);
  block(-7,.55,-4,5,1.1,1.2,olive,.12);block(8,.55,3,4.5,1.1,1.2,concrete,-.18);block(0,.55,13,6,1.1,1.1,olive);
  block(-22,.7,13,2,1.4,2,dark);block(22,.7,-11,2,1.4,2,dark);
  for(let i=0;i<8;i++){const x=-25+(i%4)*16,z=-23+Math.floor(i/4)*46;const pole=new THREE.Group();pole.position.set(x,0,z);const stem=new THREE.Mesh(new THREE.CylinderGeometry(.07,.11,7,8),dark);stem.position.y=3.5;stem.castShadow=true;pole.add(stem);const lamp=new THREE.Mesh(new THREE.BoxGeometry(.8,.18,.35),yellow);lamp.position.set(0,7,0);pole.add(lamp);scene.add(pole);}
  const loader=new GLTFLoader();
  // WebGLRenderer/Frustum expects geometry.boundingSphere to be null (not
  // undefined) when it has not been calculated yet. Normalize imported GLTFs.
  function normalizeRenderGeometry(root){
   root.traverse(node=>{
    if(!node.isMesh||!node.geometry)return;
    const geometry=node.geometry;
    if(geometry.boundingSphere===undefined)geometry.boundingSphere=null;
    if(geometry.boundingBox===undefined)geometry.boundingBox=null;
    if(!geometry.attributes||!geometry.attributes.position)return;
    if(geometry.boundingSphere===null){
     try{geometry.computeBoundingSphere();}catch(error){geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),0);}
    }
   });
  }
  const player=new THREE.Group();player.visible=false;scene.add(player);let mixer=null,actions={},active=null,soldierTemplate=null;const remoteAvatars=new Map();let lastNetworkSend=0;const enemies=[];
  const play=name=>{const next=actions[name]||actions.idle;if(!next||next===active)return;next.reset().fadeIn(.18).play();if(active)active.fadeOut(.18);active=next;};
  loader.load('/models/mint-animated-special-forces-soldier.glb',g=>{if(dead)return;const model=g.scene;soldierTemplate=model;normalizeRenderGeometry(model);model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material)o.material.envMapIntensity=1;}});player.add(model);if(g.animations?.length){mixer=new THREE.AnimationMixer(model);for(const clip of g.animations){const n=clip.name.toLowerCase();const key=n.includes('idle')?'idle':n.includes('sprint')?'sprint':n.includes('jog')?'jog':n.includes('walk')?'walk':n.includes('jump')?'jump':n.includes('roll')?'roll':n.includes('death')?'death':null;if(key&&!actions[key])actions[key]=mixer.clipAction(clip);}play('idle');}spawnEnemies();enemies.forEach(enemy=>setEnemyAnimations(enemy,g.animations));},undefined,()=>{const body=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,1.65,12),mat('#26353b'));body.position.y=.95;body.castShadow=true;player.add(body);const helmet=new THREE.Mesh(new THREE.SphereGeometry(.27,12,10),mat('#172329'));helmet.position.y=1.72;helmet.castShadow=true;player.add(helmet);});
  const map=[['/models/warehouse.glb',[-17,0,-15],0],['/models/container_40ft.glb',[-17,0,8],Math.PI/2],['/models/container_40ft.glb',[17,0,8],Math.PI/2],['/models/container_40ft.glb',[-7,0,-20],0],['/models/container_40ft.glb',[8,0,21],0]];
  map.forEach(([url,pos,rot])=>loader.load(url,g=>{if(dead)return;const o=g.scene;normalizeRenderGeometry(o);o.position.set(...pos);o.rotation.y=rot;o.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;if(n.material)n.material.envMapIntensity=1;}});scene.add(o);},undefined,()=>{}));
  // Hostile AI soldiers use the same rigged, animated GLB as the player.
  const targets=[];
  function spawnEnemies(){
   if(!soldierTemplate||enemies.length)return;
   const positions=[[-10,-9],[0,-13],[11,-10],[-21,3],[20,17],[0,24]];
   positions.forEach(([x,z],index)=>{
    const root=cloneSkeleton(soldierTemplate);normalizeRenderGeometry(root);root.position.set(x,0,z);root.rotation.y=Math.PI;
    root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    scene.add(root);
    const enemy={root,mixer:new THREE.AnimationMixer(root),actions:{},active:null,hp:100,alive:true,respawn:0,nextShot:performance.now()+1800+index*550,parts:[],speed:1.15+index%3*.18};
    root.traverse(o=>{if(o.isMesh)enemy.parts.push(o);});
    enemy.play=(name)=>{const a=enemy.actions[name]||enemy.actions.idle;if(a&&a!==enemy.active){a.reset().fadeIn(.2).play();enemy.active?.fadeOut(.2);enemy.active=a;}};
    targets.push(enemy);enemies.push(enemy);
   });
  }
  function setEnemyAnimations(enemy,clips){
   for(const clip of clips||[]){const n=clip.name.toLowerCase();const key=n.includes('idle')?'idle':n.includes('sprint')?'sprint':n.includes('jog')?'jog':n.includes('walk')?'walk':n.includes('death')?'death':null;if(key&&!enemy.actions[key])enemy.actions[key]=enemy.mixer.clipAction(clip);}
   enemy.play('idle');
  }
  const ray=new THREE.Raycaster();const center=new THREE.Vector2(0,0);
  function shoot(){if(reloading||ammo<=0){if(ammo<=0)reload();return;}ammo--;ray.setFromCamera(center,camera);if(networkRef?.current?.readyState===1)networkRef.current.send(JSON.stringify({type:'shot',origin:{x:camera.position.x,y:camera.position.y,z:camera.position.z},direction:{x:ray.ray.direction.x,y:ray.ray.direction.y,z:ray.ray.direction.z}}));const live=targets.filter(t=>t.alive);const hits=ray.intersectObjects(live.flatMap(t=>t.parts),false);const end=hits.length?hits[0].point:ray.ray.origin.clone().addScaledVector(ray.ray.direction,65);const traceGeo=new THREE.BufferGeometry().setFromPoints([camera.position.clone(),end]);const trace=new THREE.Line(traceGeo,new THREE.LineBasicMaterial({color:0xffd18b,transparent:true,opacity:.8}));scene.add(trace);setTimeout(()=>{scene.remove(trace);traceGeo.dispose();trace.material.dispose();},75);if(hits.length){const target=live.find(t=>t.parts.includes(hits[0].object));if(target){target.hp-=50;score+=10;if(target.hp<=0){target.alive=false;target.root.visible=false;target.respawn=performance.now()+2600;kills++;score+=40;}}}if(onHudRef)onHudRef({score,kills,ammo,reserve,health});}
  let onHudRef=onHud;
  function reload(){if(reloading||ammo===30||reserve<=0)return;reloading=true;reloadUntil=performance.now()+1350;}
  const state=controlsRef.current;state.shoot=shoot;state.reload=reload;
  let yaw=0,pitch=-.05,drag=false,lastX=0,lastY=0,vy=0,onGround=true,jumpQueued=false;
  const keys={};const keyDown=e=>{keys[e.key.toLowerCase()]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault();if(e.key.toLowerCase()==='r')reload();if(e.key===' '&&onGround)jumpQueued=true;};const keyUp=e=>{keys[e.key.toLowerCase()]=false;};
  const down=e=>{if(e.button===2)return;if(e.pointerType==='mouse'&&e.button===0){shoot();renderer.domElement.requestPointerLock?.();}drag=true;lastX=e.clientX;lastY=e.clientY;};const move=e=>{if(drag||document.pointerLockElement===renderer.domElement){const dx=document.pointerLockElement===renderer.domElement?e.movementX:e.clientX-lastX;const dy=document.pointerLockElement===renderer.domElement?e.movementY:e.clientY-lastY;yaw-=dx*.0025;pitch=THREE.MathUtils.clamp(pitch-dy*.002,-.62,.42);lastX=e.clientX;lastY=e.clientY;}};const up=()=>{if(document.pointerLockElement!==renderer.domElement)drag=false;};
  const context=e=>e.preventDefault();renderer.domElement.addEventListener('pointerdown',down);window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);renderer.domElement.addEventListener('contextmenu',context);window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);
  // Fine airborne dust catches the sun and gives the range real depth.
  const dustCount=window.matchMedia('(max-width: 700px)').matches?110:260;
  const dustPositions=new Float32Array(dustCount*3);
  for(let i=0;i<dustCount;i++){dustPositions[i*3]=(Math.random()-.5)*58;dustPositions[i*3+1]=.35+Math.random()*5.5;dustPositions[i*3+2]=(Math.random()-.5)*58;}
  const dustGeometry=new THREE.BufferGeometry();dustGeometry.setAttribute('position',new THREE.BufferAttribute(dustPositions,3));
  const dust=new THREE.Points(dustGeometry,new THREE.PointsMaterial({color:0xe5d5b5,size:.055,transparent:true,opacity:.24,depthWrite:false,sizeAttenuation:true}));scene.add(dust);
  const clock=new THREE.Clock();const forward=new THREE.Vector3();const camOffset=new THREE.Vector3();let hudAt=0;
  function tick(){raf=requestAnimationFrame(tick);const dt=Math.min(clock.getDelta(),.04),now=performance.now();
   const dustAttr=dustGeometry.attributes.position;
   for(let i=0;i<dustCount;i++){const y=dustAttr.getY(i)+dt*.12;dustAttr.setY(i,y>6?.35:y);}
   dustAttr.needsUpdate=true;dust.rotation.y+=dt*.008;
   const moveVec=new THREE.Vector3();if(keys.w||keys.arrowup||state.forward)moveVec.z-=1;if(keys.s||keys.arrowdown||state.back)moveVec.z+=1;if(keys.a||keys.arrowleft||state.left)moveVec.x-=1;if(keys.d||keys.arrowright||state.right)moveVec.x+=1;
   const moving=moveVec.lengthSq()>0,sprint=keys.shift; if(moving){moveVec.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);player.position.addScaledVector(moveVec,dt*(sprint?6.1:3.5));}
   player.position.x=THREE.MathUtils.clamp(player.position.x,-26,26);player.position.z=THREE.MathUtils.clamp(player.position.z,-26,26);player.rotation.y=yaw;
   if((jumpQueued||state.jump)&&onGround){vy=5.5;onGround=false;jumpQueued=false;state.jump=false;play('jump');}player.position.y+=vy*dt;vy-=14*dt;if(player.position.y<=0){player.position.y=0;vy=0;onGround=true;}
   if(mixer){if(onGround)play(moving?(sprint?(actions.sprint?'sprint':'jog'):(actions.jog?'jog':'walk')):'idle');mixer.update(dt);}
   if(reloading&&now>=reloadUntil){const need=30-ammo,take=Math.min(need,reserve);ammo+=take;reserve-=take;reloading=false;}
   targets.forEach(t=>{
    if(!t.alive){if(now>=t.respawn){t.alive=true;t.hp=100;t.root.visible=true;t.root.position.set((Math.random()-.5)*34,0,(Math.random()-.5)*34);t.nextShot=now+1200;}return;}
    const dx=player.position.x-t.root.position.x,dz=player.position.z-t.root.position.z,dist=Math.hypot(dx,dz);
    t.root.rotation.y=Math.atan2(dx,dz);
    if(dist>11){t.root.position.x+=dx/dist*t.speed*dt;t.root.position.z+=dz/dist*t.speed*dt;t.play('jog');}
    else{t.play('idle');}
    // Visible enemy rifle fire: short tracer from the soldier's chest toward the player.
    if(dist<32&&now>t.nextShot){
     t.nextShot=now+1250+Math.random()*950;
     const muzzle=t.root.position.clone().add(new THREE.Vector3(0,1.42,0));
     const aim=player.position.clone().add(new THREE.Vector3((Math.random()-.5)*1.8,1.15+(Math.random()-.5)*1.2,(Math.random()-.5)*1.8));
     const tracerGeo=new THREE.BufferGeometry().setFromPoints([muzzle,aim]);
     const tracer=new THREE.Line(tracerGeo,new THREE.LineBasicMaterial({color:0xffa64d,transparent:true,opacity:.95}));
     scene.add(tracer);
     const flash=new THREE.Mesh(new THREE.SphereGeometry(.13,8,8),new THREE.MeshBasicMaterial({color:0xffc36a}));
     flash.position.copy(muzzle);scene.add(flash);
     setTimeout(()=>{scene.remove(tracer,flash);tracerGeo.dispose();tracer.material.dispose();flash.geometry.dispose();flash.material.dispose();},115);
     if(dist<25&&Math.random()<.58){
      health=Math.max(0,health-7);
      onHudRef?.({score,kills,ammo,reserve,health,reloading});
      if(health<=0){health=100;player.position.set(0,0,8);}
     }
    }
    t.mixer.update(dt);
   });
   if(networkRef?.current?.readyState===1&&now-lastNetworkSend>50){networkRef.current.send(JSON.stringify({type:'state',position:{x:player.position.x,y:player.position.y,z:player.position.z},rotation:yaw}));lastNetworkSend=now;}
   const remoteList=remotePlayersRef?.current||[];const seen=new Set();for(const remote of remoteList){if(!remote?.id)continue;seen.add(remote.id);let avatar=remoteAvatars.get(remote.id);if(!avatar&&soldierTemplate){avatar=soldierTemplate.clone(true);avatar.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});scene.add(avatar);remoteAvatars.set(remote.id,avatar);}if(avatar){const p=remote.position||{};avatar.position.set(Number(p.x)||0,Number(p.y)||0,Number(p.z)||0);avatar.rotation.y=Number(remote.rotation)||0;}}for(const [id,avatar] of remoteAvatars){if(!seen.has(id)){scene.remove(avatar);remoteAvatars.delete(id);}}
   camOffset.set(0,1.68,0);const desired=player.position.clone().add(camOffset);camera.position.lerp(desired,1-Math.pow(.00001,dt));const aim=new THREE.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));camera.lookAt(camera.position.clone().add(aim));
   if(now-hudAt>120){onHudRef?.({score,kills,ammo,reserve,health,reloading});hudAt=now;}
   renderer.render(scene,camera);
  }tick();
  const resize=()=>{if(!el.clientWidth||!el.clientHeight)return;camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight);};window.addEventListener('resize',resize);
  return()=>{dead=true;cancelAnimationFrame(raf);window.removeEventListener('resize',resize);window.removeEventListener('keydown',keyDown);window.removeEventListener('keyup',keyUp);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);renderer.domElement.removeEventListener('pointerdown',down);renderer.domElement.removeEventListener('contextmenu',context);mixer?.stopAllAction();remoteAvatars.forEach(a=>scene.remove(a));remoteAvatars.clear();renderer.dispose();envTarget?.dispose();scene.traverse(o=>{o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();});if(renderer.domElement.parentNode)renderer.domElement.parentNode.removeChild(renderer.domElement);if(state.shoot===shoot){delete state.shoot;delete state.reload;}};
 },[]);
 return <div className="arena" ref={host}><div className="crosshair"><i/><i/><i/><i/></div><div className="game-help">WASD: HARAKAT · SHIFT: YUGURISH · SPACE: SAKRASH · R: O‘Q ALMASHTIRISH · SICHQONCHA: NISHON</div></div>;
}
export default function App(){
 const [view,setView]=useState('home'),[room,setRoom]=useState(''),[copied,setCopied]=useState(false),[hud,setHud]=useState({score:0,kills:0,ammo:30,reserve:120,health:100,reloading:false});
 const [network,setNetwork]=useState({status:'offline',players:[],message:''});
 const controls=useRef({}),socketRef=useRef(null),remotePlayersRef=useRef([]),playerIdRef=useRef(''),voiceRef=useRef(null);
 const [voiceOn,setVoiceOn]=useState(false),[voiceError,setVoiceError]=useState('');
 useEffect(()=>{
  if(!room||!['lobby','game'].includes(view))return;
  const endpoint=import.meta.env.VITE_WS_URL;
  if(!endpoint){setNetwork({status:'setup',players:[],message:'Onlayn server manzili hali ulanmagan'});return;}
  let active=true;setNetwork({status:'connecting',players:[],message:'Serverga ulanmoqda…'});
  const ws=new WebSocket(endpoint);socketRef.current=ws;
  ws.onopen=()=>{if(active)ws.send(JSON.stringify({type:'join',room,name:'Operative'}));};
  ws.onmessage=event=>{let data;try{data=JSON.parse(event.data)}catch{return}if(!active)return;
   if(data.type==='joined'){playerIdRef.current=data.playerId;const others=(data.players||[]).filter(p=>p.id!==data.playerId);remotePlayersRef.current=others;setNetwork({status:'online',players:data.players||[],message:'Jang serveriga ulandi'});}
   else if(data.type==='player-joined'){remotePlayersRef.current=[...(remotePlayersRef.current||[]).filter(p=>p.id!==data.player?.id),data.player].filter(p=>p.id!==playerIdRef.current);if(data.player?.id&&voiceRef.current)voiceRef.current.connect(data.player.id,String(playerIdRef.current)<String(data.player.id)).catch(()=>{});setNetwork(n=>({...n,players:data.players||[]}));}
   else if(data.type==='player-left'){remotePlayersRef.current=(remotePlayersRef.current||[]).filter(p=>p.id!==data.playerId);voiceRef.current?.drop(data.playerId);setNetwork(n=>({...n,players:data.players||[]}));}
   else if(data.type==='voice-signal'){voiceRef.current?.handleSignal(data.from,data.signal).catch(()=>{});}
   else if(data.type==='player-state'){remotePlayersRef.current=(remotePlayersRef.current||[]).map(p=>p.id===data.playerId?{...p,position:data.position,rotation:data.rotation}:p);}
   else if(data.type==='damage'){setHud(h=>({...h,health:data.health}));}
   else if(data.type==='respawn'){setHud(h=>({...h,health:100}));}
   else if(data.type==='elimination'){setHud(h=>({...h,kills:data.kills,score:h.score+100}));}
   else if(data.type==='shot-result'&&data.hit){setHud(h=>({...h,score:h.score+10}));}
   else if(data.type==='error'){setNetwork(n=>({...n,status:'error',message:data.message||data.code}));}
  };
  ws.onerror=()=>{if(active)setNetwork(n=>({...n,status:'error',message:'Serverga ulanib bo‘lmadi'}));};
  ws.onclose=()=>{if(active)setNetwork(n=>({...n,status:'offline',message:'Server aloqasi uzildi'}));};
  return()=>{active=false;if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:'leave'}));ws.close();if(socketRef.current===ws)socketRef.current=null;remotePlayersRef.current=[];};
 },[room,view]);const tg=window.Telegram?.WebApp;
 useEffect(()=>{tg?.ready?.();tg?.expand?.();tg?.setHeaderColor?.('#090d14');tg?.setBackgroundColor?.('#090d14');},[]);
 const create=()=>{setRoom(Math.random().toString(36).slice(2,8).toUpperCase());setView('lobby');};
 const join=()=>{if(room.trim())setView('lobby');};
 const hold=(name,value)=>{controls.current[name]=value;};
 const fire=()=>controls.current.shoot?.();
 const reload=()=>controls.current.reload?.();
 const toggleVoice=async()=>{
  if(voiceRef.current){voiceRef.current.stop();voiceRef.current=null;setVoiceOn(false);setVoiceError('');return;}
  if(socketRef.current?.readyState!==WebSocket.OPEN){setVoiceError('Avval jang serveriga ulaning.');return;}
  if(!navigator.mediaDevices?.getUserMedia){setVoiceError('Bu qurilmada mikrofon ruxsati mavjud emas.');return;}
  const voice=new VoiceChat((to,signal)=>{if(socketRef.current?.readyState===WebSocket.OPEN)socketRef.current.send(JSON.stringify({type:'voice-signal',to,signal}));});
  voiceRef.current=voice;
  try{await voice.start(remotePlayersRef.current.map(p=>p.id),playerIdRef.current);setVoiceOn(true);setVoiceError('');}
  catch(error){voice.stop();voiceRef.current=null;setVoiceOn(false);setVoiceError(error?.name==='NotAllowedError'?'Mikrofonga ruxsat berilmadi.':'Mikrofonni ishga tushirib bo‘lmadi.');}
 };
 const share=()=>{const url='https://t.me/share/url?url='+encodeURIComponent('https://t.me/StrikeArena_uz_bot')+'&text='+encodeURIComponent('STRIKE ARENA jang xonam: '+room+' — qo‘shil!');window.open(url,'_blank');};
 return <main className="app-shell">
  <header><button className="brand" onClick={()=>setView('home')}><span className="brand-mark">✦</span><span>STRIKE <b>ARENA</b><small>TACTICAL COMBAT EXPERIENCE</small></span></button><span className="online"><i/> SYSTEM ONLINE</span></header>
  {view==='home'&&<section className="home-screen"><div className="hero-copy"><div className="eyebrow">OPERATION • FRONTLINE</div><h1>OWN THE<br/><em>GROUND.</em></h1><p>BIRINCHI SHAXS KAMERA. Taktik jang maydoni. Qurol nishoni, tezkor harakat va jamoaviy jang.</p><div className="actions"><button className="primary" onClick={create}>XONA YARAT <span>↗</span></button><button className="secondary" onClick={()=>setView('join')}>KOD BILAN KIRISH</button></div><div className="feature-row"><span>◈ FIRST PERSON</span><span>◈ 3D ENVIRONMENT</span><span>◈ TARGET PRACTICE</span></div></div><div className="preview-frame"><Arena onHud={setHud} controlsRef={controls}/><div className="preview-tag">STRIKE FACILITY <b>DESERT OUTPOST</b></div></div><div className="home-foot">EARLY ACCESS <span>BUILD 0.6 • REALTIME SERVER CLIENT</span></div></section>}
  {view==='join'&&<section className="panel"><button className="back" onClick={()=>setView('home')}>← ORQAGA</button><div className="eyebrow">JOIN OPERATION</div><h2>JANGGA QO‘SHILISH</h2><p>Do‘sting yuborgan xona kodini kiriting.</p><input value={room} onChange={e=>setRoom(e.target.value.toUpperCase())} placeholder="ROOM CODE" maxLength={8}/><button className="primary wide" onClick={join}>DAVOM ET →</button><small className="muted-note">Hozircha xona kodi lokal prototip uchun. Onlayn matchmaking keyingi server bosqichida ulanadi.</small></section>}
  {view==='lobby'&&<section className="panel lobby"><button className="back" onClick={()=>setView('home')}>← CHIQISH</button><div className="eyebrow">OPERATION READY</div><h2>JANG XONASI</h2><p>Do‘stingga xona kodini yubor. Hozircha mashq maydoni yakka o‘yin rejimida ishlaydi.</p><div className="room-code">{room}</div><div className="lobby-actions"><button className="secondary" onClick={()=>{navigator.clipboard?.writeText(room);setCopied(true);}}>{copied?'KOD NUSXALANDI ✓':'KODNI NUSXALASH'}</button><button className="secondary" onClick={share}>DO‘STNI TAKLIF QIL ↗</button></div><button className="primary wide start-match" onClick={()=>setView('game')}>MASHQNI BOSHLASH <span>▶</span></button><div className="notice"><b>{network.status==="online"?"● SERVERGA ULANDI":network.status==="connecting"?"◌ ULANMOQDA":network.status==="error"?"! ULANISH XATOSI":"○ SERVER SOZLAMASI"}</b><br/>{network.message||"Jang xonasi holati"}<br/>O‘yinchilar: {network.players.length}/10. Server manzili ulanmaguncha mashq rejimi ishlaydi.</div></section>}
  {view==='game'&&<section className="game-screen"><Arena onHud={setHud} controlsRef={controls} networkRef={socketRef} remotePlayersRef={remotePlayersRef}/><div className="hud-top"><div><small>ELIMINATIONS</small><strong>{hud.kills}</strong></div><div><small>SCORE</small><strong>{hud.score}</strong></div><div><small>MODE</small><strong>RANGE</strong></div></div><div className="hud-bottom"><div className="health-box"><small>VITALS</small><b>{hud.health}%</b><div className="health-track"><i style={{width:hud.health+'%'}}/></div></div><div className="ammo-box"><strong>{hud.reloading?'RELOADING':hud.ammo}</strong><span>/ {hud.reserve}</span><button onClick={reload}>RELOAD</button></div></div><div className="mobile-controls"><div className="dpad"><button onPointerDown={()=>hold('forward',true)} onPointerUp={()=>hold('forward',false)} onPointerLeave={()=>hold('forward',false)}>▲</button><div><button onPointerDown={()=>hold('left',true)} onPointerUp={()=>hold('left',false)} onPointerLeave={()=>hold('left',false)}>◀</button><button onPointerDown={()=>hold('back',true)} onPointerUp={()=>hold('back',false)} onPointerLeave={()=>hold('back',false)}>▼</button><button onPointerDown={()=>hold('right',true)} onPointerUp={()=>hold('right',false)} onPointerLeave={()=>hold('right',false)}>▶</button></div></div><div className="action-controls"><button onPointerDown={fire}>FIRE</button><button onClick={()=>hold('jump',true)}>JUMP</button></div></div><button className="voice-toggle" onClick={toggleVoice}>{voiceOn?'MIC ON':'MIC OFF'}</button>{voiceError&&<div className="voice-error">{voiceError}</div>}<button className="exit-game" onClick={()=>{voiceRef.current?.stop();voiceRef.current=null;setVoiceOn(false);setView('lobby');}}>EXIT</button></section>}
  <footer>STRIKE ARENA <span>INDEPENDENT GAME PROTOTYPE</span></footer>
 </main>;
}
