import React,{useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

function Arena(){
  const host=useRef(null);
  useEffect(()=>{
    const el=host.current;
    if(!el)return;
    const scene=new THREE.Scene();
    scene.background=new THREE.Color('#111b27');
    scene.fog=new THREE.Fog('#111b27',22,65);
    const camera=new THREE.PerspectiveCamera(62,el.clientWidth/el.clientHeight,.1,100);
    camera.position.set(0,4.3,7.2);
    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    renderer.setSize(el.clientWidth,el.clientHeight);
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.15;
    el.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xb9d9ff,0x26313b,2.1));
    const sun=new THREE.DirectionalLight(0xffffff,3.2);
    sun.position.set(-7,12,5);sun.castShadow=true;
    sun.shadow.mapSize.set(1024,1024);
    scene.add(sun);

    const floor=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.MeshStandardMaterial({color:'#303b43',roughness:.92}));
    floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
    const grid=new THREE.GridHelper(60,60,'#52616a','#3b4850');grid.position.y=.015;scene.add(grid);

    function block(x,z,w,h,d,c){
      const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:c,roughness:.82}));
      m.position.set(x,h/2,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);
    }
    for(let i=-2;i<=2;i++){block(i*7,-12,3,3,2,'#53616a');block(i*7,12,3,4,2,'#414f59');}
    block(-10,0,4,2,4,'#59656b');block(10,1,4,2.5,4,'#59656b');

    const player=new THREE.Group();
    scene.add(player);
    let soldier=null;
    const loader=new GLTFLoader();
    loader.load(
      'https://cdn.3dassets.dev/assets/27591/v1/model.glb',
      (gltf)=>{
        soldier=gltf.scene;
        soldier.scale.setScalar(1);
        soldier.position.set(0,0,0);
        soldier.rotation.y=0;
        soldier.traverse((node)=>{
          if(node.isMesh){node.castShadow=true;node.receiveShadow=true;}
        });
        player.add(soldier);
      },
      undefined,
      (error)=>{console.error('STRIKE operative model failed to load',error);}
    );

    let yaw=0;
    const keys={};
    const onKey=e=>{keys[e.key.toLowerCase()]=e.type==='keydown';};
    window.addEventListener('keydown',onKey);
    window.addEventListener('keyup',onKey);
    let down=false,lastX=0;
    const onDown=e=>{down=true;lastX=e.clientX;};
    const onMove=e=>{if(down){yaw-=(e.clientX-lastX)*.006;lastX=e.clientX;}};
    const onUp=()=>{down=false;};
    renderer.domElement.addEventListener('pointerdown',onDown);
    window.addEventListener('pointermove',onMove);
    window.addEventListener('pointerup',onUp);
    const onResize=()=>{
      if(!el.clientWidth||!el.clientHeight)return;
      camera.aspect=el.clientWidth/el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth,el.clientHeight);
    };
    window.addEventListener('resize',onResize);
    let frame;
    const tick=()=>{
      frame=requestAnimationFrame(tick);
      const v=new THREE.Vector3();
      if(keys.w||keys.arrowup)v.z-=1;
      if(keys.s||keys.arrowdown)v.z+=1;
      if(keys.a||keys.arrowleft)v.x-=1;
      if(keys.d||keys.arrowright)v.x+=1;
      if(v.lengthSq()>0){
        v.normalize().multiplyScalar(.12).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
        player.position.add(v);
      }
      player.position.x=THREE.MathUtils.clamp(player.position.x,-24,24);
      player.position.z=THREE.MathUtils.clamp(player.position.z,-24,24);
      player.rotation.y=yaw;
      camera.position.lerp(new THREE.Vector3(player.position.x+Math.sin(yaw)*6.5,player.position.y+3.5,player.position.z+Math.cos(yaw)*6.5),.08);
      camera.lookAt(player.position.x,1.05,player.position.z);
      renderer.render(scene,camera);
    };
    tick();
    return()=>{
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown',onKey);
      window.removeEventListener('keyup',onKey);
      window.removeEventListener('resize',onResize);
      window.removeEventListener('pointermove',onMove);
      window.removeEventListener('pointerup',onUp);
      renderer.domElement.removeEventListener('pointerdown',onDown);
      renderer.dispose();
      if(renderer.domElement.parentNode)renderer.domElement.parentNode.removeChild(renderer.domElement);
    };
  },[]);
  return <div className="arena" ref={host}/>;
}

export default function App(){
  const [view,setView]=useState('home');
  const [room,setRoom]=useState('');
  const [copied,setCopied]=useState(false);
  const tg=window.Telegram?.WebApp;
  useEffect(()=>{tg?.ready?.();tg?.expand?.();},[]);
  function create(){
    const code=Math.random().toString(36).slice(2,8).toUpperCase();
    setRoom(code);setView('lobby');
  }
  return <main>
    <header><div className="brand"><span className="mark">✦</span><div>STRIKE <b>ARENA</b><small>TACTICAL COMBAT • EARLY ACCESS</small></div></div><span className="online"><i/> ONLINE</span></header>
    {view==='home'?<section className="hero">
      <div className="eyebrow">OPERATION: FRONTLINE</div><h1>ENTER THE<br/><em>ARENA.</em></h1>
      <p>Do‘stlaring bilan taktik jangga tayyorlan. Xonani yarat yoki kod orqali qo‘shil.</p>
      <div className="actions"><button onClick={create}>XONA YARAT <span>↗</span></button><button className="secondary" onClick={()=>setView('join')}>KOD BILAN KIRISH</button></div>
      <div className="features"><span>◈ THIRD-PERSON</span><span>◈ 3D ARENA</span><span>◈ 1 VS 1</span></div>
      <div className="preview"><Arena/><div className="preview-label">STRIKE OPERATIVE <b>01</b></div></div>
    </section>:view==='join'?<section className="panel">
      <button className="back" onClick={()=>setView('home')}>← ORQAGA</button><h2>JANGGA QO‘SHILISH</h2><p>Do‘sting yuborgan xona kodini kiriting.</p>
      <input value={room} onChange={e=>setRoom(e.target.value.toUpperCase())} placeholder="ROOM CODE" maxLength={8}/>
      <button onClick={()=>room.trim()&&setView('lobby')}>DAVOM ET →</button>
    </section>:<section className="panel">
      <button className="back" onClick={()=>setView('home')}>← CHIQISH</button><div className="eyebrow">ROOM CREATED</div><h2>JANG XONASI</h2><p>Do‘stingga ushbu kodni yubor.</p>
      <div className="roomcode">{room}</div><button onClick={()=>{navigator.clipboard?.writeText(room);setCopied(true);}}>{copied?'NUSXALANDI ✓':'KODNI NUSXALASH'}</button>
      <div className="notice">Hozircha prototip: multiplayer server va haqiqiy ovozli aloqa keyingi bosqichda ulanadi.</div>
    </section>}
    <footer>STRIKE ARENA <span>BUILD 0.2 • OPERATIVE MODEL</span></footer>
  </main>;
}