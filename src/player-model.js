import * as THREE from 'three';

const geometry = {
  torso: new THREE.CapsuleGeometry(0.285, 0.48, 7, 12),
  chest: new THREE.SphereGeometry(1, 12, 10),
  head: new THREE.SphereGeometry(0.19, 16, 12),
  hair: new THREE.SphereGeometry(0.195, 14, 10),
  neck: new THREE.CylinderGeometry(0.075, 0.09, 0.15, 10),
  upperArm: new THREE.CapsuleGeometry(0.082, 0.28, 5, 9),
  lowerArm: new THREE.CapsuleGeometry(0.067, 0.27, 5, 9),
  thigh: new THREE.CapsuleGeometry(0.12, 0.35, 5, 10),
  calf: new THREE.CapsuleGeometry(0.085, 0.34, 5, 10),
  shorts: new THREE.BoxGeometry(0.52, 0.27, 0.37),
  hand: new THREE.SphereGeometry(0.075, 10, 8),
  boot: new THREE.SphereGeometry(1, 12, 9),
  eye: new THREE.SphereGeometry(0.022, 8, 6),
  ear: new THREE.SphereGeometry(0.052, 8, 7),
  glove: new THREE.SphereGeometry(0.105, 10, 8),
  stripe: new THREE.BoxGeometry(0.035, 0.26, 0.018),
  badge: new THREE.CircleGeometry(0.068, 12)
};

function material(color, roughness = 0.82, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}
function part(parent, geo, mat, position, scale) {
  const mesh = new THREE.Mesh(geo, mat);
  if (position) mesh.position.set(position[0], position[1], position[2]);
  if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function makeNumberTexture(number, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 160);
  ctx.fillStyle = color;
  ctx.font = '900 104px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,.3)';
  ctx.shadowBlur = 4;
  ctx.fillText(String(number || 10), 64, 81);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Procedural, articulated footballer. Geometry is shared between models;
 * shirt numbers and kit colors are generated at runtime, not downloaded.
 */
export function createFootballerModel(teamColor, accentColor = 0xffffff, options = {}) {
  const group = new THREE.Group();
  const goalkeeper = Boolean(options.goalkeeper);
  const skinColor = options.skinTone || [0xb87b58, 0x8d573d, 0xd29a72, 0x70452f][Math.abs(Number(options.seed) || 0) % 4];
  const skin = material(skinColor, 0.94);
  const shirt = material(teamColor, 0.88);
  const accent = material(accentColor, 0.78);
  const shortsMat = material(goalkeeper ? 0x20262d : accentColor, 0.94);
  const socks = material(goalkeeper ? teamColor : 0xf0f0e8, 0.9);
  const bootMat = material(0x171d1b, 0.48);
  const hairMat = material([0x191714, 0x35251c, 0x5b3926][Math.abs(Number(options.seed) || 0) % 3], 0.96);
  const dark = material(0x171a18, 0.72);
  const white = material(0xf5f4ed, 0.55);
  const trim = material(goalkeeper ? 0xf2d765 : 0xf4f1e6, 0.75);

  const torso = new THREE.Group();
  torso.position.y = 1.12;
  group.add(torso);
  part(torso, geometry.torso, shirt, [0, 0, 0], [1, 1, 0.88]);
  part(torso, geometry.chest, shirt, [0, 0.13, 0.015], [0.32, 0.31, 0.30]);
  part(torso, geometry.neck, skin, [0, 0.39, 0]);
  // Collar, sleeve cuffs and two fine shirt seams.
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.018, 6, 16), trim);
  collar.position.set(0, 0.345, 0.015);
  collar.rotation.x = Math.PI / 2;
  torso.add(collar);
  for (const side of [-1, 1]) {
    part(torso, geometry.stripe, trim, [side * 0.245, 0.02, 0.208], [1, 1, 1]);
  }
  const numberTexture = makeNumberTexture(options.number || 10, '#f7f6ed');
  const numberMat = new THREE.MeshBasicMaterial({ map: numberTexture, transparent: true, depthWrite: false });
  const numberFront = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.19), numberMat);
  numberFront.position.set(0, 0.075, 0.267);
  torso.add(numberFront);
  const numberBack = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.22), numberMat);
  numberBack.position.set(0, 0.07, -0.252);
  numberBack.rotation.y = Math.PI;
  torso.add(numberBack);
  const badge = part(torso, geometry.badge, trim, [-0.205, 0.19, 0.251]);
  badge.rotation.z = 0;
  // The shorts have a waistband and vertical side piping.
  part(group, geometry.shorts, shortsMat, [0, 0.69, 0]);
  const waist = part(group, new THREE.BoxGeometry(0.5, 0.035, 0.37), trim, [0, 0.835, 0]);
  waist.material = trim;

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.61, 0);
  group.add(headPivot);
  part(headPivot, geometry.head, skin, [0, 0.16, 0.015], [1, 1.12, 0.92]);
  part(headPivot, geometry.hair, hairMat, [0, 0.27, -0.005], [1.02, 0.53, 1.0]);
  // Hairline fringe, ears, eyes and nose make the face readable at pitch distance.
  part(headPivot, new THREE.SphereGeometry(0.09, 10, 7), hairMat, [0, 0.235, 0.155], [1.15, 0.5, 0.52]);
  for (const side of [-1, 1]) {
    part(headPivot, geometry.ear, skin, [side * 0.185, 0.13, 0.005], [0.68, 1, 0.8]);
    part(headPivot, geometry.eye, dark, [side * 0.064, 0.175, 0.181], [1, 1, 0.7]);
  }
  part(headPivot, new THREE.SphereGeometry(0.026, 8, 6), skin, [0, 0.105, 0.195], [0.9, 1.25, 1.4]);
  // Simple mouth line.
  part(headPivot, new THREE.BoxGeometry(0.055, 0.009, 0.012), dark, [0, 0.045, 0.187]);

  const arms = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.345, 1.39, 0);
    group.add(shoulder);
    part(shoulder, geometry.upperArm, shirt, [0, -0.19, 0], [1.12, 1, 1]);
    const elbow = new THREE.Group();
    elbow.position.y = -0.38;
    shoulder.add(elbow);
    part(elbow, geometry.lowerArm, skin, [0, -0.16, 0]);
    part(elbow, new THREE.CylinderGeometry(0.071, 0.071, 0.055, 9), socks, [0, -0.01, 0]);
    part(elbow, geometry.hand, skin, [0, -0.34, 0.015]);
    if (goalkeeper) {
      part(elbow, geometry.glove, trim, [0, -0.34, 0.04], [1.18, 1.12, 1.15]);
    }
    arms.push({ shoulder, elbow, side });
  }

  const legs = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.15, 0.62, 0);
    group.add(hip);
    part(hip, geometry.thigh, shortsMat, [0, -0.215, 0], [0.98, 1, 0.98]);
    const knee = new THREE.Group();
    knee.position.y = -0.43;
    hip.add(knee);
    part(knee, geometry.calf, socks, [0, -0.205, 0]);
    // Sock band and shin guard highlight.
    part(knee, new THREE.CylinderGeometry(0.085, 0.085, 0.06, 10), trim, [0, -0.055, 0]);
    part(knee, new THREE.BoxGeometry(0.072, 0.19, 0.025), white, [0, -0.2, 0.079]);
    part(knee, geometry.boot, bootMat, [0, -0.405, 0.085], [0.72, 0.36, 1.25]);
    part(knee, new THREE.BoxGeometry(0.11, 0.018, 0.24), dark, [0, -0.47, 0.09]);
    legs.push({ hip, knee, side });
  }

  if (goalkeeper) group.scale.set(1.04, 1.04, 1.04);
  group.userData.rig = {
    torso, head: headPivot, arms, legs, numberTexture,
    goalkeeper, gait: 0
  };
  return group;
}

/** Lightweight procedural gait with upper/lower limb counter-swing. */
export function animateFootballer(model, speed, elapsed, options = {}) {
  const rig = model && model.userData && model.userData.rig;
  if (!rig) return;
  const amount = THREE.MathUtils.clamp(speed / 7.8, 0, 1);
  const phase = elapsed * (options.sprint ? 12.5 : 9.0) + (options.phase || 0);
  const stride = Math.sin(phase) * amount;
  const lift = Math.max(0, Math.cos(phase)) * amount;
  rig.torso.position.y = 1.12 + Math.abs(stride) * 0.025;
  rig.torso.rotation.z = options.carrying ? Math.sin(phase * 0.5) * 0.025 : 0;
  rig.head.rotation.x = options.carrying ? -0.045 : Math.sin(phase * 0.5) * 0.012;
  rig.legs.forEach((leg, index) => {
    const sign = index === 0 ? 1 : -1;
    leg.hip.rotation.x = stride * 0.58 * sign;
    leg.knee.rotation.x = Math.max(0, -stride * sign) * 0.82 + lift * 0.08;
  });
  rig.arms.forEach((arm, index) => {
    const sign = index === 0 ? -1 : 1;
    arm.shoulder.rotation.x = -stride * 0.48 * sign;
    arm.shoulder.rotation.z = arm.side * (options.sprint ? 0.08 : 0.025);
    arm.elbow.rotation.x = -0.12 - Math.max(0, stride * sign) * 0.24;
  });
  if (rig.goalkeeper && amount < 0.08) {
    rig.arms[0].shoulder.rotation.z = -0.22;
    rig.arms[1].shoulder.rotation.z = 0.22;
  }
}
