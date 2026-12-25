import * as THREE from 'three';

export function createFirstPersonArms(teamColor) {
  const root = new THREE.Group();
  const jersey = new THREE.MeshStandardMaterial({ color: teamColor, roughness: 0.88 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xb87b58, roughness: 0.92 });
  const cuff = new THREE.MeshStandardMaterial({ color: 0xf1f0e7, roughness: 0.86 });
  const boot = new THREE.MeshStandardMaterial({ color: 0x252923, roughness: 0.8 });

  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.38, -0.37, -0.58);
    pivot.rotation.z = side * -0.18;
    root.add(pivot);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.32, 5, 10), jersey);
    sleeve.position.set(0, -0.06, 0);
    sleeve.rotation.z = side * -0.48;
    pivot.add(sleeve);

    const cuffMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.077, 0.082, 0.07, 10), cuff);
    cuffMesh.position.set(side * 0.16, -0.19, 0);
    cuffMesh.rotation.z = side * -0.48;
    pivot.add(cuffMesh);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.30, 5, 10), skin);
    forearm.position.set(side * 0.25, -0.34, 0.02);
    forearm.rotation.z = side * -0.34;
    pivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 9), skin);
    hand.position.set(side * 0.36, -0.50, -0.005);
    hand.scale.set(0.8, 1.05, 0.72);
    pivot.add(hand);

    // Subtle knuckle details keep the close POV arms from looking like cylinders.
    for (let finger = 0; finger < 3; finger++) {
      const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.022, 7, 6), skin);
      knuckle.position.set(side * (0.31 + finger * 0.035), -0.56, 0.035);
      pivot.add(knuckle);
    }
    arms.push({ pivot, side });
  }
  root.userData.arms = arms;
  root.position.set(0, 0, 0);
  root.renderOrder = 3;
  return root;
}

export function animateFirstPersonArms(root, speed, elapsed, sprint = false, carrying = false) {
  if (!root || !root.userData.arms) return;
  const amount = THREE.MathUtils.clamp(speed / 8, 0, 1);
  const swing = Math.sin(elapsed * (sprint ? 12.5 : 8.5)) * amount;
  root.userData.arms.forEach((arm) => {
    arm.pivot.rotation.x = swing * arm.side * 0.18;
    arm.pivot.rotation.z = arm.side * (-0.18 + (sprint ? 0.07 : 0));
    if (carrying) arm.pivot.rotation.x += arm.side * -0.045;
  });
}
