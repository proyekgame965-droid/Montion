import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const CLIPS=[
  ['Idle','Idle.fbx'],['Walk','Walking.fbx'],['Run','Running.fbx'],
  ['Sprint','Sprinting.fbx'],['Pass','Soccer Pass.fbx'],['Shoot','Soccer Shot.fbx'],
  ['Tackle','Standing Tackle.fbx'],['Celebrate','Cheering.fbx']
];

function prepare(root){
  root.scale.setScalar(.01);
  root.traverse(node=>{
    if(!node.isMesh)return;
    node.castShadow=true;node.receiveShadow=true;
    if(node.material)(Array.isArray(node.material)?node.material:[node.material]).forEach(m=>{
      m.roughness=Math.max(.4,m.roughness??.8);m.needsUpdate=true;
    });
  });
  return root;
}

/** Load a character exported from Mixamo plus compatible "Without Skin" FBX clips. */
export async function loadMixamoPack(base='/assets/mixamo/'){
  const loader=new FBXLoader();
  const character=prepare(await loader.loadAsync(base+'player.fbx'));
  const clips={};
  await Promise.allSettled(CLIPS.map(async([name,file])=>{
    const fbx=await loader.loadAsync(base+'animations/'+file);
    if(fbx.animations?.length)clips[name]=fbx.animations[0];
  }));
  if(!Object.keys(clips).length)throw new Error('No Mixamo animation clips found');
  return {character,clips,available:Object.keys(clips)};
}

export function createMixamoActor(pack){
  const root=SkeletonUtils.clone(pack.character);
  const mixer=new THREE.AnimationMixer(root),actions={};
  Object.entries(pack.clips).forEach(([name,clip])=>{actions[name]=mixer.clipAction(clip);});
  const first=actions.Idle||actions.Walk||actions.Run||Object.values(actions)[0];
  first?.play();
  let active=first;
  return {
    root,mixer,actions,activeName:first===actions.Idle?'Idle':'',
    play(name,fade=.18){
      const next=actions[name]||actions.Idle||actions.Walk||actions.Run;
      if(!next||next===active)return;
      next.reset().fadeIn(fade).play();active?.fadeOut(fade);active=next;this.activeName=name;
    },
    update(dt){mixer.update(dt);},
    dispose(){mixer.stopAllAction();}
  };
}
