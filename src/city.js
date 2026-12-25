import * as THREE from 'three';
import { createFootballerModel, animateFootballer } from './player-model.js';
import { loadMixamoPack, createMixamoActor } from './mixamo-character.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const seeded=(n)=>{let s=n>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};};
function box(parent,geo,mat,x,y,z){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function labelTexture(title,sub){
  const c=document.createElement('canvas');c.width=512;c.height=160;const g=c.getContext('2d');
  g.fillStyle='#0a1c14';g.fillRect(0,0,512,160);g.fillStyle='#c8fa63';g.fillRect(0,0,11,160);
  g.fillStyle='#f2f5ef';g.font='900 46px Arial';g.fillText(title,29,73);
  g.fillStyle='#a9c0b0';g.font='700 18px Arial';g.fillText(sub,31,111);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function createBuilding(scene,o){
  const wall=new THREE.MeshStandardMaterial({color:o.color,roughness:.89});
  const glass=new THREE.MeshStandardMaterial({color:0x263d45,metalness:.15,roughness:.28,emissive:0x101c20});
  const trim=new THREE.MeshStandardMaterial({color:0xb4beb2,roughness:.7});
  box(scene,new THREE.BoxGeometry(o.w,o.h,o.d),wall,o.x,o.h/2,o.z);
  box(scene,new THREE.BoxGeometry(o.w+.5,.32,o.d+.5),new THREE.MeshStandardMaterial({color:0x303b36}),o.x,o.h+.16,o.z);
  const cols=Math.max(2,Math.floor(o.w/2.8)),floors=Math.max(2,Math.floor(o.h/3.5));
  for(let y=0;y<floors;y++)for(let x=0;x<cols;x++){
    const wx=o.x-o.w/2+1.1+x*(o.w-2.2)/Math.max(1,cols-1),wy=1.45+y*3.3;
    if(wy>o.h-1)continue;
    box(scene,new THREE.BoxGeometry(1.02,1.45,.08),glass,wx,wy,o.z+o.d/2+.045);
    box(scene,new THREE.BoxGeometry(1.1,.06,.11),trim,wx,wy-.76,o.z+o.d/2+.09);
    box(scene,new THREE.BoxGeometry(.055,1.5,.1),trim,wx-.55,wy,o.z+o.d/2+.09);
    box(scene,new THREE.BoxGeometry(.055,1.5,.1),trim,wx+.55,wy,o.z+o.d/2+.09);
  }
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(o.w*.82,8),1.6),new THREE.MeshBasicMaterial({map:labelTexture(o.title,o.sub)}));
  sign.position.set(o.x,2.9,o.z+o.d/2+.11);scene.add(sign);
}
function createTree(scene,x,z,s=1){
  const trunk=new THREE.MeshStandardMaterial({color:0x6a4f37,roughness:1});
  const leaves=[0x326b45,0x477b4c,0x285c40].map(color=>new THREE.MeshStandardMaterial({color,roughness:1}));
  box(scene,new THREE.CylinderGeometry(.15*s,.22*s,2.1*s,8),trunk,x,1.05*s,z);
  for(let i=0;i<5;i++){
    const crown=new THREE.Mesh(new THREE.IcosahedronGeometry((.8+Math.random()*.18)*s,1),leaves[i%3]);
    crown.position.set(x+(Math.random()-.5)*.7*s,2.25*s+Math.random()*.55*s,z+(Math.random()-.5)*.7*s);crown.castShadow=true;scene.add(crown);
  }
}
function createStreetLamp(scene,x,z){
  const metal=new THREE.MeshStandardMaterial({color:0x2d3a34,metalness:.68,roughness:.4});
  const glow=new THREE.MeshStandardMaterial({color:0xffedb6,emissive:0xf3c96b,emissiveIntensity:1.2});
  box(scene,new THREE.CylinderGeometry(.07,.11,5.5,8),metal,x,2.75,z);
  box(scene,new THREE.BoxGeometry(1,.08,.1),metal,x+.45,5.38,z);
  box(scene,new THREE.BoxGeometry(.58,.16,.36),glow,x+.78,5.3,z);
}
function createCar(scene,x,z,color,rot=0){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;scene.add(g);
  const paint=new THREE.MeshStandardMaterial({color,metalness:.25,roughness:.36});
  const windows=new THREE.MeshStandardMaterial({color:0x20363e,metalness:.2,roughness:.2});
  const rubber=new THREE.MeshStandardMaterial({color:0x151a18,roughness:.9});
  box(g,new THREE.BoxGeometry(3.5,.72,1.65),paint,0,.8,0);
  box(g,new THREE.BoxGeometry(1.95,.66,1.42),windows,-.12,1.39,0);
  for(const side of [-1,1])for(const end of [-1,1]){
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.2,12),rubber);wheel.rotation.z=Math.PI/2;wheel.position.set(end*1.05,.4,side*.78);g.add(wheel);
  }
}
function roadTexture(){
  const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');
  g.fillStyle='#303733';g.fillRect(0,0,512,512);let s=55;
  for(let i=0;i<6500;i++){s=(s*1664525+1013904223)>>>0;const x=s%512;s=(s*1664525+1013904223)>>>0;const y=s%512;g.fillStyle=(s&1)?'rgba(255,255,255,.035)':'rgba(0,0,0,.07)';g.fillRect(x,y,1+(s%2),1);}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(5,5);return t;
}
function miniMap(canvas,pos,yaw,places){
  const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;g.clearRect(0,0,w,h);g.fillStyle='#0a1812';g.fillRect(0,0,w,h);
  g.strokeStyle='#68756c';g.lineWidth=9;g.beginPath();g.moveTo(0,72);g.lineTo(w,72);g.moveTo(72,0);g.lineTo(72,h);g.stroke();
  const X=x=>w/2+x*1.1,Y=z=>h/2+z*1.1;
  places.forEach(p=>{g.fillStyle=p.color;g.beginPath();g.arc(X(p.x),Y(p.z),4,0,Math.PI*2);g.fill();});
  g.fillStyle='#d5ff7a';g.beginPath();g.arc(X(pos.x),Y(pos.z),5,0,Math.PI*2);g.fill();
  g.strokeStyle='#d5ff7a';g.lineWidth=2;g.beginPath();g.moveTo(X(pos.x),Y(pos.z));g.lineTo(X(pos.x+Math.sin(yaw)*5),Y(pos.z-Math.cos(yaw)*5));g.stroke();
}

export function startCityMode({career,onExit,onActivity,onMatch}){
  document.querySelector('#cityMode')?.remove();
  document.querySelector('.app-shell')?.style.setProperty('display','none');
  const root=document.createElement('div');root.id='cityMode';
  root.innerHTML=`
    <div id="cityScene"></div><div class="city-shade"></div>
    <header class="city-top">
      <div class="city-brand"><b>M</b><span>MONTION CITY<small>CAREER LIFE · DISTRICT 01</small></span></div>
      <div class="city-location"><strong id="cityLocation">MONTION BOULEVARD</strong><small>DAY ${career.day} · ${career.player?.country||'HOME'}</small></div>
      <button class="city-exit" id="cityExit">✕ MENU</button>
    </header>
    <div class="city-info"><div><small>WALLET</small><strong>₡ <span id="cityMoney">${career.money.toLocaleString('id-ID')}</span></strong></div><div><small>ENERGY</small><strong><span id="cityEnergy">${Math.round(career.stamina)}</span>%</strong></div><div><small>FANS</small><strong>${career.fans.toLocaleString('id-ID')}</strong></div></div>
    <canvas id="cityMap" width="144" height="144"></canvas>
    <div class="city-hint" id="cityHint">JELAJAHI KOTA · TEMUKAN TEMPAT AKTIVITASMU</div>
    <div class="city-prompt" id="cityPrompt"><strong id="cityPromptTitle">TEMPAT TERDEKAT</strong><span id="cityPromptDesc">Dekati lokasi untuk berinteraksi</span></div>
    <div class="city-stick" id="cityStick"><div class="city-knob" id="cityKnob"></div></div>
    <div class="city-actions"><button id="cityRun"><b>»</b><span>SPRINT</span></button><button id="cityInteract" disabled><b>↗</b><span>INTERACT</span></button></div>
    <div class="city-footnote">GESER KANAN UNTUK MELIHAT · JOYSTICK KIRI UNTUK BERGERAK</div>
    <div class="city-toast" id="cityToast"></div>
  `;
  document.body.appendChild(root);
  const mount=root.querySelector('#cityScene'),scene=new THREE.Scene();
  scene.background=new THREE.Color(0x9bbbc4);scene.fog=new THREE.Fog(0xa7bdc0,90,215);
  const camera=new THREE.PerspectiveCamera(67,innerWidth/innerHeight,.1,320);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;mount.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xe8f3ff,0x4d6652,1.75));
  const sun=new THREE.DirectionalLight(0xffedce,2.05);sun.position.set(-55,90,35);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-90;sun.shadow.camera.right=90;sun.shadow.camera.top=90;sun.shadow.camera.bottom=-90;scene.add(sun);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(190,190),new THREE.MeshStandardMaterial({color:0x687d5d,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.08;ground.receiveShadow=true;scene.add(ground);
  const asphalt=new THREE.MeshStandardMaterial({map:roadTexture(),roughness:.96}),lane=new THREE.MeshStandardMaterial({color:0xd8d6bd}),sidewalk=new THREE.MeshStandardMaterial({color:0xb3b6aa,roughness:1});
  box(scene,new THREE.BoxGeometry(190,.05,15),asphalt,0,0,0);box(scene,new THREE.BoxGeometry(15,.05,190),asphalt,0,.01,0);
  box(scene,new THREE.BoxGeometry(190,.05,2),asphalt,0,.02,36);box(scene,new THREE.BoxGeometry(190,.05,2),asphalt,0,.02,-36);
  for(const side of [-1,1]){box(scene,new THREE.BoxGeometry(190,.24,3.2),sidewalk,0,.08,side*9.2);box(scene,new THREE.BoxGeometry(190,.24,3.2),sidewalk,0,.08,side*39.2);box(scene,new THREE.BoxGeometry(3.2,.24,190),sidewalk,side*9.2,.08,0);}
  for(let x=-88;x<88;x+=13){box(scene,new THREE.BoxGeometry(6,.025,.13),lane,x,.052,-1.9);box(scene,new THREE.BoxGeometry(6,.025,.13),lane,x,.052,1.9);}
  for(let i=-5;i<=5;i++)box(scene,new THREE.BoxGeometry(.65,.035,5.5),lane,i*1.2,.055,8.1);
  const bldgs=[
    {x:-35,z:-29,w:25,d:19,h:14,title:'MONTION GYM',sub:'FITNESS & RECOVERY',color:0x65766f},
    {x:1,z:-29,w:23,d:19,h:22,title:'MONTION PLAZA',sub:'SHOPS · SERVICES',color:0x8d9186},
    {x:35,z:-29,w:25,d:19,h:17,title:'CITY CAFE',sub:'FOOD · HYDRATION',color:0x9b7f5d},
    {x:-52,z:29,w:25,d:20,h:20,title:'ACADEMY',sub:'YOUTH DEVELOPMENT',color:0x829081},
    {x:-17,z:29,w:22,d:20,h:12,title:'MONTION PARK',sub:'TRAINING GROUNDS',color:0x71826b},
    {x:17,z:29,w:24,d:20,h:25,title:'RESIDENCE 08',sub:'PLAYER APARTMENTS',color:0x8e9a99},
    {x:51,z:29,w:26,d:20,h:16,title:'MONTION ARENA',sub:'HOME OF THE CLUB',color:0x6b8180}
  ];
  bldgs.forEach(o=>createBuilding(scene,o));
  const rng=seeded(8724);
  for(let i=0;i<22;i++){const x=(rng()-.5)*165,z=(rng()-.5)*165;if(Math.abs(z)<13||Math.abs(x)<13)continue;const h=12+rng()*34;box(scene,new THREE.BoxGeometry(11+rng()*10,h,10+rng()*11),new THREE.MeshStandardMaterial({color:[0x89958e,0x9d9a8b,0x71818a,0x7e897e][i%4],roughness:.9}),x,h/2,z);}
  for(let i=0;i<30;i++){const x=(rng()-.5)*170,z=(rng()-.5)*170;if(Math.abs(z)<13||Math.abs(x)<13)continue;createTree(scene,x,z,.72+rng()*.42);}
  for(let x=-80;x<=80;x+=22){createStreetLamp(scene,x,-10.8);createStreetLamp(scene,x,10.8);}
  for(let z=-70;z<=70;z+=23){createStreetLamp(scene,-10.8,z);createStreetLamp(scene,10.8,z);}
  createCar(scene,-65,4,0x3b6678,.03);createCar(scene,60,-4,0x8f4436,Math.PI);createCar(scene,-43,-5,0xd7d7c8,0);createCar(scene,39,5,0x2f3535,Math.PI);
  box(scene,new THREE.BoxGeometry(34,.22,23),new THREE.MeshStandardMaterial({color:0x47724b}),-17,.04,66);
  for(const x of [-27,-7])for(const z of [59,73])createTree(scene,x,z,.85);

  const places=[
    {x:-35,z:-17,title:'MONTION GYM',desc:'Latihan kekuatan dan kebugaran',color:'#e8c15b',action:'gym'},
    {x:35,z:-17,title:'CITY CAFE',desc:'Makan bergizi dan minum',color:'#ed9862',action:'meal'},
    {x:17,z:43,title:'RESIDENCE 08',desc:'Pulang, tidur dan recovery',color:'#8bc9ef',action:'sleep'},
    {x:-52,z:43,title:'FOOTBALL ACADEMY',desc:'Latihan teknik dan kontrol bola',color:'#b6ef76',action:'train'},
    {x:-17,z:79,title:'MONTION PARK',desc:'Recovery dan aktivitas santai',color:'#76dfa7',action:'rest'},
    {x:51,z:43,title:'MONTION ARENA',desc:'Masuk ke pertandingan',color:'#e28d7c',action:'stadium'}
  ];
  let player=createFootballerModel(0x245be2,0x15223c,{number:career.player?.number||10,seed:3});player.position.set(0,0,17);scene.add(player);
  const npcs=[],npcColors=[0x795c45,0x8b4f39,0x496b66,0x6a718b,0x96714c,0x435b43];
  for(let i=0;i<8;i++){const npc=createFootballerModel(npcColors[i%6],0x202c2a,{number:i+1,seed:i+1});npc.position.set(-62+(i%4)*38,0,i<4?-5:49);npc.scale.setScalar(.92);scene.add(npc);npcs.push({mesh:npc,x:npc.position.x,z:npc.position.z,phase:i*1.37});}
  const state={player,npcs,clock:new THREE.Clock(),yaw:Math.PI,pitch:-.12,input:{x:0,y:0},sprint:false,elapsed:0,activePlace:null,disposed:false,keys:{}};
  let mixamo=null;
  loadMixamoPack().then(pack=>{
    if(state.disposed)return;
    mixamo=createMixamoActor(pack);const pos=player.position.clone();
    scene.remove(player);mixamo.root.position.copy(pos);mixamo.root.rotation.y=player.rotation.y;scene.add(mixamo.root);player=mixamo.root;state.player=player;
  }).catch(()=>{});
  const $=id=>root.querySelector('#'+id),notify=(txt)=>{const t=$('cityToast');t.textContent=txt;t.classList.add('show');clearTimeout(t._timer);t._timer=setTimeout(()=>t.classList.remove('show'),2200);};
  const forward=()=>new THREE.Vector3(Math.sin(state.yaw),0,-Math.cos(state.yaw));
  const blocked=(x,z)=>bldgs.some(b=>Math.abs(x-b.x)<b.w*.5+1.1&&Math.abs(z-b.z)<b.d*.5+1.1);
  const interact=()=>{
    const p=state.activePlace;if(!p)return;
    if(p.action==='stadium'){notify('MENUJU MONTION ARENA');setTimeout(()=>{dispose();onMatch?.();},450);}
    else{onActivity?.(p.action);notify(p.action==='gym'?'SESI GYM SELESAI':p.action==='meal'?'KAMU MENGISI NUTRISI':'AKTIVITAS SELESAI');$('cityMoney').textContent=career.money.toLocaleString('id-ID');$('cityEnergy').textContent=Math.round(career.stamina);}
  };
  $('cityInteract').addEventListener('click',interact);
  $('cityExit').addEventListener('click',()=>{dispose();onExit?.();});
  $('cityRun').addEventListener('pointerdown',()=>state.sprint=true);
  ['pointerup','pointercancel','pointerleave'].forEach(e=>$('cityRun').addEventListener(e,()=>state.sprint=false));
  let joyPointer=null;const joy=$('cityStick'),knob=$('cityKnob');
  const joyMove=e=>{if(joyPointer!==e.pointerId)return;const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy,lim=r.width*.34,len=Math.hypot(dx,dy);if(len>lim){dx=dx/len*lim;dy=dy/len*lim;}knob.style.transform=`translate(${dx}px,${dy}px)`;state.input.x=dx/lim;state.input.y=-dy/lim;};
  joy.addEventListener('pointerdown',e=>{joyPointer=e.pointerId;joy.setPointerCapture(e.pointerId);joyMove(e);});joy.addEventListener('pointermove',joyMove);
  const joyEnd=e=>{if(joyPointer!==e.pointerId)return;joyPointer=null;knob.style.transform='';state.input.x=0;state.input.y=0;};joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);
  let lookPointer=null,lastX=0,lastY=0;
  renderer.domElement.addEventListener('pointerdown',e=>{if(e.clientX<innerWidth*.34)return;lookPointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
  renderer.domElement.addEventListener('pointermove',e=>{if(lookPointer!==e.pointerId)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;state.yaw-=dx*.0045;state.pitch=clamp(state.pitch+dy*.0025,-.42,.1);});
  const lookEnd=e=>{if(lookPointer===e.pointerId)lookPointer=null;};renderer.domElement.addEventListener('pointerup',lookEnd);renderer.domElement.addEventListener('pointercancel',lookEnd);
  const keyDown=e=>{state.keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();};
  const keyUp=e=>{state.keys[e.code]=false;};addEventListener('keydown',keyDown);addEventListener('keyup',keyUp);
  const mapPlaces=places.map(p=>({x:p.x,z:p.z,color:p.color}));let lastMap=0;
  function tick(){
    if(state.disposed)return;const dt=Math.min(.035,state.clock.getDelta());state.elapsed+=dt;
    const k=state.keys,ix=state.input.x+(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0),iy=state.input.y+(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0);
    const dir=forward().multiplyScalar(iy).add(new THREE.Vector3(Math.cos(state.yaw),0,Math.sin(state.yaw)).multiplyScalar(ix));
    const amount=Math.min(1,dir.length());if(amount>0)dir.normalize();const running=state.sprint||k.ShiftLeft;
    const speed=(running?8.8:5.1)*(career.stamina<20?.78:career.stamina<45?.9:1),nx=player.position.x+dir.x*speed*dt*amount,nz=player.position.z+dir.z*speed*dt*amount;
    if(!blocked(nx,player.position.z))player.position.x=clamp(nx,-86,86);if(!blocked(player.position.x,nz))player.position.z=clamp(nz,-86,86);
    if(amount>.02)player.rotation.y=state.yaw+Math.PI;
    if(mixamo){mixamo.play(running?'Run':amount>.12?'Walk':'Idle');mixamo.update(dt);}else animateFootballer(player,amount*speed,state.elapsed,{sprint:running});
    npcs.forEach(n=>{const phase=state.elapsed*.55+n.phase;n.mesh.position.x=n.x+Math.sin(phase)*2.3;n.mesh.position.z=n.z+Math.cos(phase*.8)*1.6;n.mesh.rotation.y=Math.atan2(Math.cos(phase),-Math.sin(phase));animateFootballer(n.mesh,1.1,state.elapsed,{phase:n.phase});});
    const nearest=places.map(p=>({p,d:Math.hypot(player.position.x-p.x,player.position.z-p.z)})).sort((a,b)=>a.d-b.d)[0];
    if(nearest&&nearest.d<8){state.activePlace=nearest.p;$('cityPrompt').classList.add('active');$('cityPromptTitle').textContent=nearest.p.title;$('cityPromptDesc').textContent=nearest.p.desc;$('cityInteract').disabled=false;$('cityInteract').classList.add('ready');$('cityLocation').textContent=nearest.p.title;}
    else{state.activePlace=null;$('cityPrompt').classList.remove('active');$('cityInteract').disabled=true;$('cityInteract').classList.remove('ready');$('cityLocation').textContent=player.position.z>52?'MONTION PARK':player.position.z<-10?'NORTH BOULEVARD':Math.abs(player.position.x)<12?'MONTION BOULEVARD':'CITY DISTRICT';}
    const f=forward();const target=new THREE.Vector3(player.position.x-f.x*5.4,player.position.y+3.0,player.position.z-f.z*5.4);camera.position.lerp(target,.18);camera.lookAt(player.position.x,1.15,player.position.z);
    if(state.elapsed-lastMap>.32){lastMap=state.elapsed;miniMap($('cityMap'),player.position,state.yaw,mapPlaces);}
    renderer.render(scene,camera);
  }
  renderer.setAnimationLoop(tick);
  const resize=()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);};addEventListener('resize',resize);
  function dispose(){
    if(state.disposed)return;state.disposed=true;renderer.setAnimationLoop(null);renderer.dispose();removeEventListener('resize',resize);removeEventListener('keydown',keyDown);removeEventListener('keyup',keyUp);mixamo?.dispose();
    scene.traverse(o=>{o.geometry?.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{m.map?.dispose();m.dispose();});});root.remove();
  }
  return {dispose,notify,scene,renderer};
}
