import React,{useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

function Arena(){
 const host=useRef(null);
 useEffect(()=>{
  const el=host.current;if(!el)return;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#9aa9ad');scene.fog=new THREE.FogExp2('#9aa9ad',.012);
  const camera=new THREE.PerspectiveCamera(62,el.clientWidth/el.clientHeight,.1,180);camera.position.set(0,4.3,7.2);
  const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setSize(el.clientWidth,el.clientHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;el.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xd9e8ef,0x555044,2.0));
  const sun=new THREE.DirectionalLight(0xffe2b7,3.1);sun.position.set(-28,42,20);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-48;sun.shadow.camera.right=48;sun.shadow.camera.top=48;sun.shadow.camera.bottom=-48;scene.add(sun);
  const mat=(color,roughness=.85,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const asphalt=mat('#343b3e'),concrete=mat('#777b78'),sand=mat('#8b806c'),dark=mat('#222a2c'),metal=mat('#46565a',.48,.65),olive=mat('#555b48'),glass= new THREE.MeshStandardMaterial({color:'#263c43',roughness:.22,metalness:.35});
  function box(x,y,z,w,h,d,material,cast=true){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m;}
  function ground(x,z,w,d,material,y=-.08){const m=new THREE.Mesh(new THREE.BoxGeometry(w,.16,d),material);m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m;}
  ground(0,0,100,100,sand,-.22);ground(0,0,58,58,asphalt,-.1);
  // Central road markings and lane separators
  for(let z=-25;z<27;z+=7)box(0,.0,z,.18,.025,3.2,mat('#c5bda7'),false);
  // Perimeter retaining walls
  for(let x=-29;x<=29;x+=5){box(x,1.35,-29,4.8,2.7,.8,concrete);box(x,1.35,29,4.8,2.7,.8,concrete);}
  for(let z=-24;z<=24;z+=5){box(-29,1.35,z,.8,2.7,4.8,concrete);box(29,1.35,z,.8,2.7,4.8,concrete);}
  // Main warehouse, loading bay, roof and metal shutters
  box(-17,2.7,-15,16,5.4,10,mat('#596267'));box(-17,5.55,-15,16.4,.35,10.4,metal);
  for(let x=-22;x<=-12;x+=5){box(x,2.4,-9.88,3.2,3.8,.12,dark);for(let yy=.8;yy<4.2;yy+=.48)box(x,yy,-9.78,3.0,.055,.08,metal,false);}
  for(let x=-23;x<=-11;x+=4){box(x,4.1,-9.75,2.1,1.1,.12,glass,false);}
  // Secondary two-storey concrete building
  box(17,2.1,-18,13,4.2,12,mat('#777b78'));box(17,4.35,-18,13.5,.3,12.5,mat('#42494a'));
  for(let floor=0;floor<2;floor++)for(let x=12;x<=22;x+=3.3){box(x,1.35+floor*2.0,-11.92,1.5,1.15,.08,glass,false);box(x,1.92+floor*2.0,-11.82,1.7,.09,.18,metal,false);}
  // Rooftop parapet and stair tower
  box(17,4.8,-24,13,.6,.35,concrete);box(23,5.1,-16,2,1.8,2,mat('#555d60'));
  // shipping containers in team spawn areas
  function container(x,z,color){const c=mat(color,.62,.35);box(x,1.25,z,8,2.5,2.8,c);for(let i=-3.5;i<=3.5;i+=.55)box(x+i,1.25,z-1.43,.045,2.35,.05,metal,false);box(x,2.55,z,8.1,.12,2.9,dark,false);}
  container(-17,8,'#536b70');container(17,8,'#786044');container(-7,-20,'#59645a');container(8,21,'#596b70');
  // central cover blocks, jersey barriers and sandbag bunkers
  for(const p of [[-8,-5],[8,-5],[-8,5],[8,5]]){box(p[0],.85,p[1],4,1.7,2.2,concrete);box(p[0],1.75,p[1],4.1,.12,2.3,metal);}
  function barrier(x,z,rot=0){const b=box(x,.55,z,4.2,1.1,.65,mat('#b3a58b'));b.rotation.y=rot;for(let i=-1.5;i<=1.5;i+=1) {const stripe=box(x+i,.57,z-.34,.42,.8,.035,mat('#343a3b'),false);stripe.rotation.y=rot;}}
  barrier(-2,-13,.15);barrier(3,13,-.12);barrier(-22,1,Math.PI/2);barrier(22,-1,Math.PI/2);
  // Sandbag stacks
  for(const [x,z] of [[-12,1],[12,1],[-3,21],[3,-21]])for(let row=0;row<2;row++)for(let i=0;i<4;i++){const b=box(x+(i-1.5)*.72,.35+row*.48,z+(row%2)*.25, .78,.55,.55,mat('#8b8067'));b.rotation.y=(i%2)*.04;}
  // crates and oil drums
  for(const [x,z] of [[-4,-7],[4,-7],[-20,16],[20,16],[-3,17],[4,17]]){box(x,.65,z,1.3,1.3,1.3,mat('#65543d'));for(let k=-.4;k<=.4;k+=.4)box(x+k,.66,z-.67,.06,1.25,.04,metal,false);}
  function barrel(x,z,color){const m=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,1.15,16),mat(color,.55,.35));m.position.set(x,.58,z);m.castShadow=true;scene.add(m);for(const y of [.25,.85]){const ring=new THREE.Mesh(new THREE.TorusGeometry(.425,.035,8,20),metal);ring.rotation.x=Math.PI/2;ring.position.set(x,y,z);scene.add(ring);}}
  barrel(-11,-12,'#56665e');barrel(11,-12,'#795d43');barrel(-24,-7,'#4e6266');barrel(24,7,'#7c6549');
  // Light poles with glowing fixtures
  for(const [x,z] of [[-26,-25],[26,-25],[-26,25],[26,25],[0,-26],[0,26]]){box(x,5.2,z,.16,10.4,.16,dark);box(x,10.5,z,.9,.18,.45,metal);const lamp=new THREE.PointLight(0xffd89a,8,13);lamp.position.set(x,10,z);scene.add(lamp);}
  // scattered low vegetation outside the combat lanes
  for(const [x,z] of [[-26,-14],[-26,14],[26,-14],[26,14],[-13,25],[13,-25]]){const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(.7,1),mat('#4d5948'));shrub.position.set(x,.35,z);shrub.scale.set(1.4,.6,1);shrub.castShadow=true;scene.add(shrub);}
  // Tactical zone signage
  const sign=box(0,3.5,-28.45,7,1.1,.18,dark);const accent=box(0,3.5,-28.32,6.6,.06,.04,mat('#42d7b2'),false);
  // Player character: external GLB tactical operative
  const player=new THREE.Group();scene.add(player);const loader=new GLTFLoader();
  loader.load('https://cdn.3dassets.dev/assets/27591/v1/model.glb',(gltf)=>{const soldier=gltf.scene;soldier.scale.setScalar(1);soldier.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});player.add(soldier);},undefined,e=>console.error('Operative model load error',e));
  let yaw=0;const keys={};const onKey=e=>{keys[e.key.toLowerCase()]=e.type==='keydown';};window.addEventListener('keydown',onKey);window.addEventListener('keyup',onKey);
  let down=false,lastX=0;const onDown=e=>{down=true;lastX=e.clientX;};const onMove=e=>{if(down){yaw-=(e.clientX-lastX)*.006;lastX=e.clientX;}};const onUp=()=>down=false;
  renderer.domElement.addEventListener('pointerdown',onDown);window.addEventListener('pointermove',onMove);window.addEventListener('pointerup',onUp);
  const onResize=()=>{if(!el.clientWidth||!el.clientHeight)return;camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight);};window.addEventListener('resize',onResize);
  let frame;const tick=()=>{frame=requestAnimationFrame(tick);const v=new THREE.Vector3();if(keys.w||keys.arrowup)v.z-=1;if(keys.s||keys.arrowdown)v.z+=1;if(keys.a||keys.arrowleft)v.x-=1;if(keys.d||keys.arrowright)v.x+=1;if(v.lengthSq()){v.normalize().multiplyScalar(.12).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);player.position.add(v);}player.position.x=THREE.MathUtils.clamp(player.position.x,-25,25);player.position.z=THREE.MathUtils.clamp(player.position.z,-25,25);player.rotation.y=yaw;camera.position.lerp(new THREE.Vector3(player.position.x+Math.sin(yaw)*6.5,player.position.y+3.5,player.position.z+Math.cos(yaw)*6.5),.08);camera.lookAt(player.position.x,1.05,player.position.z);renderer.render(scene,camera);};tick();
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',onKey);window.removeEventListener('keyup',onKey);window.removeEventListener('resize',onResize);window.removeEventListener('pointermove',onMove);window.removeEventListener('pointerup',onUp);renderer.domElement.removeEventListener('pointerdown',onDown);renderer.dispose();if(renderer.domElement.parentNode)renderer.domElement.parentNode.removeChild(renderer.domElement);};
 },[]);
 return <div className="arena" ref={host}/>;
}
export default function App(){
 const [view,setView]=useState('home');const [room,setRoom]=useState('');const [copied,setCopied]=useState(false);const tg=window.Telegram?.WebApp;
 useEffect(()=>{tg?.ready?.();tg?.expand?.();},[]);
 function create(){const code=Math.random().toString(36).slice(2,8).toUpperCase();setRoom(code);setView('lobby');}
 return <main><header><div className="brand"><span className="mark">✦</span><div>STRIKE <b>ARENA</b><small>TACTICAL COMBAT • EARLY ACCESS</small></div></div><span className="online"><i/> ONLINE</span></header>
 {view==='home'?<section className="hero"><div className="eyebrow">OPERATION: FRONTLINE</div><h1>ENTER THE<br/><em>ARENA.</em></h1><p>Do‘stlaring bilan taktik jangga tayyorlan. Xonani yarat yoki kod orqali qo‘shil.</p><div className="actions"><button onClick={create}>XONA YARAT <span>↗</span></button><button className="secondary" onClick={()=>setView('join')}>KOD BILAN KIRISH</button></div><div className="features"><span>◈ THIRD-PERSON</span><span>◈ 3D COMPOUND</span><span>◈ 1 VS 1</span></div><div className="preview"><Arena/><div className="preview-label">STRIKE FACILITY • DESERT OUTPOST <b>MAP 01</b></div></div></section>
 :view==='join'?<section className="panel"><button className="back" onClick={()=>setView('home')}>← ORQAGA</button><h2>JANGGA QO‘SHILISH</h2><p>Do‘sting yuborgan xona kodini kiriting.</p><input value={room} onChange={e=>setRoom(e.target.value.toUpperCase())} placeholder="ROOM CODE" maxLength={8}/><button onClick={()=>room.trim()&&setView('lobby')}>DAVOM ET →</button></section>
 :<section className="panel"><button className="back" onClick={()=>setView('home')}>← CHIQISH</button><div className="eyebrow">ROOM CREATED</div><h2>JANG XONASI</h2><p>Do‘stingga ushbu kodni yubor.</p><div className="roomcode">{room}</div><button onClick={()=>{navigator.clipboard?.writeText(room);setCopied(true);}}>{copied?'NUSXALANDI ✓':'KODNI NUSXALASH'}</button><div className="notice">Hozircha prototip: multiplayer server va haqiqiy ovozli aloqa keyingi bosqichda ulanadi.</div></section>}
 <footer>STRIKE ARENA <span>BUILD 0.3 • DESERT OUTPOST</span></footer></main>;
}