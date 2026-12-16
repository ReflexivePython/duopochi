import * as THREE from 'three';
import type { PetSpecies } from '@/types/pet';

export interface BuiltPetRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftEar: THREE.Object3D;
  rightEar: THREE.Object3D;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  tail: THREE.Object3D;
  collarTag: THREE.Mesh;
  disposables: Array<{ dispose: () => void }>;
}

export interface BuiltPropsRig {
  bowlGroup: THREE.Group;
  kibbleGroup: THREE.Group;
  ballGroup: THREE.Group;
  cushionGroup: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
}

function createRoundedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number,
  segments = 4
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const eps = 0.00001;
  const r = radius - eps;
  const w = width - radius * 2;
  const h = height - radius * 2;

  shape.absarc(-w / 2, -h / 2, r, Math.PI, Math.PI * 1.5, false);
  shape.absarc(w / 2, -h / 2, r, Math.PI * 1.5, Math.PI * 2, false);
  shape.absarc(w / 2, h / 2, r, 0, Math.PI * 0.5, false);
  shape.absarc(-w / 2, h / 2, r, Math.PI * 0.5, Math.PI, false);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth - radius * 2,
    bevelEnabled: true,
    bevelSegments: segments,
    steps: 1,
    bevelSize: r,
    bevelThickness: r,
    curveSegments: segments,
  });
  geo.center();
  return geo;
}

export function createRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(30, 24, 20, 0.38)');
  grad.addColorStop(0.55, 'rgba(30, 24, 20, 0.16)');
  grad.addColorStop(1, 'rgba(30, 24, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function buildProceduralPet(species: PetSpecies): BuiltPetRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const headGroup = new THREE.Group();
  root.add(bodyGroup);
  bodyGroup.add(headGroup);

  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x221b17,
    roughness: 0.16,
    metalness: 0.12,
  });
  const cheekMat = new THREE.MeshStandardMaterial({
    color: 0xf79d94,
    roughness: 0.72,
    metalness: 0.0,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf6be44,
    roughness: 0.24,
    metalness: 0.82,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xf26b5b,
    roughness: 0.42,
    metalness: 0.08,
  });
  disposables.push(eyeMat, cheekMat, goldMat, collarMat);

  const leftEar = new THREE.Group();
  const rightEar = new THREE.Group();
  const tailGroup = new THREE.Group();

  const eyeGeo = new THREE.SphereGeometry(0.068, 16, 14);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  disposables.push(eyeGeo);

  const collarGeo = new THREE.TorusGeometry(0.32, 0.04, 10, 24);
  const collar = new THREE.Mesh(collarGeo, collarMat);
  collar.rotation.x = Math.PI / 2;

  const tagGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.032, 16);
  const collarTag = new THREE.Mesh(tagGeo, goldMat);
  collarTag.rotation.x = Math.PI / 2 - 0.2;
  disposables.push(collarGeo, tagGeo);

  if (species === 'mochi') {
    // CONEJO: Redondito, orejas largas y colita esponjosa
    const furMat = new THREE.MeshStandardMaterial({
      color: 0xfffaf2,
      roughness: 0.65,
      metalness: 0.02,
    });
    const pinkMat = new THREE.MeshStandardMaterial({
      color: 0xf7a198,
      roughness: 0.55,
      metalness: 0.02,
    });
    const noseMat = new THREE.MeshStandardMaterial({
      color: 0xf26b5b,
      roughness: 0.35,
      metalness: 0.05,
    });
    disposables.push(furMat, pinkMat, noseMat);

    const torsoGeo = new THREE.SphereGeometry(0.52, 28, 22);
    const torso = new THREE.Mesh(torsoGeo, furMat);
    torso.scale.set(1.06, 0.92, 1.02);
    torso.position.set(0, 0.48, 0);
    torso.castShadow = true;
    torso.receiveShadow = true;
    bodyGroup.add(torso);

    const bellyGeo = new THREE.SphereGeometry(0.34, 20, 16);
    const belly = new THREE.Mesh(bellyGeo, pinkMat);
    belly.scale.set(0.95, 0.9, 0.42);
    belly.position.set(0, 0.45, 0.41);
    bodyGroup.add(belly);

    const pawGeo = new THREE.SphereGeometry(0.14, 16, 14);
    const frontPawPos: Array<[number, number, number]> = [
      [-0.25, 0.12, 0.34],
      [0.25, 0.12, 0.34],
      [-0.31, 0.12, -0.15],
      [0.31, 0.12, -0.15],
    ];
    frontPawPos.forEach(([x, y, z]) => {
      const paw = new THREE.Mesh(pawGeo, furMat);
      paw.scale.set(0.95, 0.72, 1.25);
      paw.position.set(x, y, z);
      paw.castShadow = true;
      bodyGroup.add(paw);
    });

    // Colita esponjosa tipo pompón
    const puffGeo = new THREE.SphereGeometry(0.15, 16, 14);
    const puffMain = new THREE.Mesh(puffGeo, furMat);
    const puffTop = new THREE.Mesh(puffGeo, furMat);
    puffTop.scale.setScalar(0.76);
    puffTop.position.set(0, 0.09, -0.04);
    const puffSide = new THREE.Mesh(puffGeo, furMat);
    puffSide.scale.setScalar(0.72);
    puffSide.position.set(0.06, -0.03, -0.05);
    puffMain.castShadow = true;
    tailGroup.add(puffMain, puffTop, puffSide);
    tailGroup.position.set(0, 0.34, -0.56);
    bodyGroup.add(tailGroup);

    collar.position.set(0, 0.84, 0.03);
    collarTag.position.set(0, 0.78, 0.37);
    bodyGroup.add(collar, collarTag);

    headGroup.position.set(0, 1.18, 0.05);
    const headGeo = new THREE.SphereGeometry(0.47, 28, 22);
    const headMesh = new THREE.Mesh(headGeo, furMat);
    headMesh.scale.set(1.08, 0.94, 0.98);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    headGroup.add(headMesh);

    const earGeo = new THREE.CapsuleGeometry(0.105, 0.56, 8, 16);
    const innerEarGeo = new THREE.CapsuleGeometry(0.052, 0.38, 6, 12);

    const earLMesh = new THREE.Mesh(earGeo, furMat);
    const innerL = new THREE.Mesh(innerEarGeo, pinkMat);
    innerL.position.set(0, -0.02, 0.062);
    earLMesh.castShadow = true;
    leftEar.add(earLMesh, innerL);
    leftEar.position.set(-0.22, 0.64, -0.02);
    leftEar.rotation.z = 0.24;

    const earRMesh = new THREE.Mesh(earGeo, furMat);
    const innerR = new THREE.Mesh(innerEarGeo, pinkMat);
    innerR.position.set(0, -0.02, 0.062);
    earRMesh.castShadow = true;
    rightEar.add(earRMesh, innerR);
    rightEar.position.set(0.22, 0.64, -0.02);
    rightEar.rotation.z = -0.24;
    headGroup.add(leftEar, rightEar);

    leftEye.position.set(-0.2, 0.06, 0.42);
    leftEye.scale.set(1, 1.15, 0.65);
    rightEye.position.set(0.2, 0.06, 0.42);
    rightEye.scale.set(1, 1.15, 0.65);
    headGroup.add(leftEye, rightEye);

    const cheekGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.024, 16);
    const cheekL = new THREE.Mesh(cheekGeo, cheekMat);
    cheekL.rotation.x = Math.PI / 2;
    cheekL.position.set(-0.31, -0.06, 0.39);
    const cheekR = new THREE.Mesh(cheekGeo, cheekMat);
    cheekR.rotation.x = Math.PI / 2;
    cheekR.position.set(0.31, -0.06, 0.39);
    headGroup.add(cheekL, cheekR);

    const noseGeo = new THREE.SphereGeometry(0.055, 14, 12);
    const nose = new THREE.Mesh(noseGeo, noseMat);
    nose.scale.set(1.25, 0.85, 0.8);
    nose.position.set(0, -0.02, 0.47);
    headGroup.add(nose);

    disposables.push(
      torsoGeo,
      bellyGeo,
      pawGeo,
      puffGeo,
      headGeo,
      earGeo,
      innerEarGeo,
      cheekGeo,
      noseGeo
    );
  } else if (species === 'kumo') {
    // ZORRO: Cuerpo redondeado y tierno, pechera crema, hocico saliente y cola tupida
    const foxOrangeMat = new THREE.MeshStandardMaterial({
      color: 0xee7836,
      roughness: 0.56,
      metalness: 0.04,
    });
    const creamMat = new THREE.MeshStandardMaterial({
      color: 0xfff5e4,
      roughness: 0.64,
      metalness: 0.02,
    });
    const darkTipMat = new THREE.MeshStandardMaterial({
      color: 0x2c221d,
      roughness: 0.45,
      metalness: 0.06,
    });
    const noseMat = new THREE.MeshStandardMaterial({
      color: 0x1e1815,
      roughness: 0.22,
      metalness: 0.15,
    });
    disposables.push(foxOrangeMat, creamMat, darkTipMat, noseMat);

    // Cuerpo redondeado de zorrito
    const torsoGeo = new THREE.SphereGeometry(0.49, 28, 22);
    const torso = new THREE.Mesh(torsoGeo, foxOrangeMat);
    torso.scale.set(1.02, 0.96, 1.04);
    torso.position.set(0, 0.48, 0);
    torso.castShadow = true;
    torso.receiveShadow = true;
    bodyGroup.add(torso);

    // Pechera crema redondeada
    const ruffGeo = new THREE.SphereGeometry(0.34, 20, 18);
    const ruff = new THREE.Mesh(ruffGeo, creamMat);
    ruff.scale.set(0.95, 0.92, 0.5);
    ruff.position.set(0, 0.5, 0.36);
    bodyGroup.add(ruff);

    // Patitas oscuras redondeadas
    const pawGeo = new THREE.SphereGeometry(0.13, 16, 14);
    const pawPos: Array<[number, number, number]> = [
      [-0.24, 0.12, 0.3],
      [0.24, 0.12, 0.3],
      [-0.27, 0.12, -0.18],
      [0.27, 0.12, -0.18],
    ];
    pawPos.forEach(([x, y, z]) => {
      const paw = new THREE.Mesh(pawGeo, darkTipMat);
      paw.scale.set(0.95, 0.78, 1.2);
      paw.position.set(x, y, z);
      paw.castShadow = true;
      bodyGroup.add(paw);
    });

    // Cola grande y tupida con punta crema
    const tailBaseGeo = new THREE.CapsuleGeometry(0.17, 0.42, 8, 14);
    const tailTipGeo = new THREE.SphereGeometry(0.17, 16, 14);
    const tailBase = new THREE.Mesh(tailBaseGeo, foxOrangeMat);
    tailBase.castShadow = true;
    const tailTip = new THREE.Mesh(tailTipGeo, creamMat);
    tailTip.scale.set(0.95, 1.2, 0.95);
    tailTip.position.set(0, 0.26, 0);
    tailGroup.add(tailBase, tailTip);
    tailGroup.position.set(0.14, 0.38, -0.5);
    tailGroup.rotation.set(-0.78, 0, -0.35);
    bodyGroup.add(tailGroup);

    collar.scale.set(0.96, 0.96, 0.96);
    collar.position.set(0, 0.84, 0.02);
    collarTag.position.set(0, 0.78, 0.36);
    bodyGroup.add(collar, collarTag);

    // Cabeza redonda de zorrito + hocico 3D
    headGroup.position.set(0, 1.16, 0.06);
    const headGeo = new THREE.SphereGeometry(0.45, 26, 20);
    const headMesh = new THREE.Mesh(headGeo, foxOrangeMat);
    headMesh.scale.set(1.1, 0.92, 0.96);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    headGroup.add(headMesh);

    const cheekFurGeo = new THREE.SphereGeometry(0.22, 16, 14);
    const cheekFurL = new THREE.Mesh(cheekFurGeo, creamMat);
    cheekFurL.scale.set(0.95, 0.65, 0.65);
    cheekFurL.position.set(-0.26, -0.14, 0.24);
    const cheekFurR = new THREE.Mesh(cheekFurGeo, creamMat);
    cheekFurR.scale.set(0.95, 0.65, 0.65);
    cheekFurR.position.set(0.26, -0.14, 0.24);
    headGroup.add(cheekFurL, cheekFurR);

    // Hocico saliente redondeado
    const snoutGroup = new THREE.Group();
    const snoutTopGeo = new THREE.CapsuleGeometry(0.115, 0.18, 8, 14);
    const snoutTop = new THREE.Mesh(snoutTopGeo, foxOrangeMat);
    snoutTop.rotation.x = Math.PI / 2;
    snoutTop.scale.set(1.15, 1, 0.82);
    snoutTop.position.set(0, 0.02, 0.02);

    const snoutBottomGeo = new THREE.CapsuleGeometry(0.1, 0.16, 8, 14);
    const snoutBottom = new THREE.Mesh(snoutBottomGeo, creamMat);
    snoutBottom.rotation.x = Math.PI / 2;
    snoutBottom.scale.set(1.08, 1, 0.68);
    snoutBottom.position.set(0, -0.04, 0.01);

    const foxNoseGeo = new THREE.SphereGeometry(0.06, 14, 12);
    const foxNose = new THREE.Mesh(foxNoseGeo, noseMat);
    foxNose.position.set(0, 0.01, 0.19);

    snoutGroup.add(snoutTop, snoutBottom, foxNose);
    snoutGroup.position.set(0, -0.08, 0.42);
    headGroup.add(snoutGroup);

    // Orejas triangulares altas con punta oscura
    const earOuterGeo = new THREE.ConeGeometry(0.18, 0.42, 4);
    const earInnerGeo = new THREE.ConeGeometry(0.1, 0.26, 4);
    const earTipGeo = new THREE.ConeGeometry(0.08, 0.14, 4);

    const buildFoxEar = (isRight: boolean) => {
      const g = new THREE.Group();
      const outer = new THREE.Mesh(earOuterGeo, foxOrangeMat);
      outer.castShadow = true;
      const inner = new THREE.Mesh(earInnerGeo, creamMat);
      inner.position.set(0, -0.04, 0.055);
      const tip = new THREE.Mesh(earTipGeo, darkTipMat);
      tip.position.set(0, 0.16, 0);
      g.add(outer, inner, tip);
      g.rotation.set(0.08, isRight ? -Math.PI * 0.25 : Math.PI * 0.25, isRight ? -0.28 : 0.28);
      return g;
    };

    leftEar.add(buildFoxEar(false));
    leftEar.position.set(-0.27, 0.46, -0.02);
    rightEar.add(buildFoxEar(true));
    rightEar.position.set(0.27, 0.46, -0.02);
    headGroup.add(leftEar, rightEar);

    leftEye.position.set(-0.2, 0.07, 0.39);
    leftEye.scale.set(0.95, 1.15, 0.65);
    rightEye.position.set(0.2, 0.07, 0.39);
    rightEye.scale.set(0.95, 1.15, 0.65);
    headGroup.add(leftEye, rightEye);

    disposables.push(
      torsoGeo,
      ruffGeo,
      pawGeo,
      tailBaseGeo,
      tailTipGeo,
      headGeo,
      cheekFurGeo,
      snoutTopGeo,
      snoutBottomGeo,
      foxNoseGeo,
      earOuterGeo,
      earInnerGeo,
      earTipGeo
    );
  } else if (species === 'pipo') {
    // BÚHO: Cuerpo ovalado emplumado, discos faciales, pico dorado, penachos y alas
    const featherMat = new THREE.MeshStandardMaterial({
      color: 0x5c7da8,
      roughness: 0.62,
      metalness: 0.04,
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0x45638c,
      roughness: 0.58,
      metalness: 0.05,
    });
    const chestMat = new THREE.MeshStandardMaterial({
      color: 0xfbf3e2,
      roughness: 0.68,
      metalness: 0.02,
    });
    const beakMat = new THREE.MeshStandardMaterial({
      color: 0xf5a01d,
      roughness: 0.32,
      metalness: 0.1,
    });
    disposables.push(featherMat, wingMat, chestMat, beakMat);

    const torsoGeo = new THREE.SphereGeometry(0.52, 26, 22);
    const torso = new THREE.Mesh(torsoGeo, featherMat);
    torso.scale.set(1.04, 1.14, 0.94);
    torso.position.set(0, 0.62, 0);
    torso.castShadow = true;
    torso.receiveShadow = true;
    bodyGroup.add(torso);

    const chestGeo = new THREE.SphereGeometry(0.39, 20, 18);
    const chest = new THREE.Mesh(chestGeo, chestMat);
    chest.scale.set(0.95, 1.05, 0.45);
    chest.position.set(0, 0.58, 0.34);
    bodyGroup.add(chest);

    const wingGeo = new THREE.SphereGeometry(0.3, 18, 16);
    const wingL = new THREE.Mesh(wingGeo, wingMat);
    wingL.scale.set(0.42, 1.28, 0.76);
    wingL.position.set(-0.5, 0.6, -0.02);
    wingL.rotation.z = 0.22;
    wingL.castShadow = true;

    const wingR = new THREE.Mesh(wingGeo, wingMat);
    wingR.scale.set(0.42, 1.28, 0.76);
    wingR.position.set(0.5, 0.6, -0.02);
    wingR.rotation.z = -0.22;
    wingR.castShadow = true;
    bodyGroup.add(wingL, wingR);

    const toeGeo = new THREE.CapsuleGeometry(0.045, 0.14, 6, 10);
    [-0.22, 0.22].forEach((footX) => {
      [-0.07, 0, 0.07].forEach((toeOffset, idx) => {
        const toe = new THREE.Mesh(toeGeo, beakMat);
        toe.rotation.x = Math.PI / 2;
        toe.rotation.z = (idx - 1) * -0.28;
        toe.position.set(footX + toeOffset, 0.05, 0.28);
        toe.castShadow = true;
        bodyGroup.add(toe);
      });
    });

    const tailFeatherGeo = new THREE.BoxGeometry(0.28, 0.08, 0.32);
    const tailFeather = new THREE.Mesh(tailFeatherGeo, wingMat);
    tailFeather.castShadow = true;
    tailGroup.add(tailFeather);
    tailGroup.position.set(0, 0.24, -0.48);
    tailGroup.rotation.x = -0.32;
    bodyGroup.add(tailGroup);

    collar.scale.set(0.9, 0.9, 0.9);
    collar.position.set(0, 0.95, 0.04);
    collarTag.position.set(0, 0.9, 0.35);
    bodyGroup.add(collar, collarTag);

    headGroup.position.set(0, 1.24, 0.05);
    const headGeo = new THREE.SphereGeometry(0.44, 24, 20);
    const headMesh = new THREE.Mesh(headGeo, featherMat);
    headMesh.scale.set(1.14, 0.88, 0.94);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    headGroup.add(headMesh);

    const discGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.05, 22);
    const discL = new THREE.Mesh(discGeo, chestMat);
    discL.rotation.x = Math.PI / 2;
    discL.position.set(-0.18, 0.04, 0.37);
    const discR = new THREE.Mesh(discGeo, chestMat);
    discR.rotation.x = Math.PI / 2;
    discR.position.set(0.18, 0.04, 0.37);
    headGroup.add(discL, discR);

    leftEye.position.set(-0.18, 0.04, 0.42);
    leftEye.scale.set(1.15, 1.2, 0.7);
    rightEye.position.set(0.18, 0.04, 0.42);
    rightEye.scale.set(1.15, 1.2, 0.7);
    headGroup.add(leftEye, rightEye);

    const beakGeo = new THREE.ConeGeometry(0.105, 0.24, 4);
    const beak = new THREE.Mesh(beakGeo, beakMat);
    beak.rotation.x = Math.PI * 0.62;
    beak.rotation.y = Math.PI * 0.25;
    beak.position.set(0, -0.05, 0.47);
    beak.castShadow = true;
    headGroup.add(beak);

    const tuftGeo = new THREE.ConeGeometry(0.11, 0.26, 6);
    const tuftL = new THREE.Mesh(tuftGeo, wingMat);
    tuftL.castShadow = true;
    leftEar.add(tuftL);
    leftEar.position.set(-0.28, 0.36, 0.05);
    leftEar.rotation.z = 0.55;

    const tuftR = new THREE.Mesh(tuftGeo, wingMat);
    tuftR.castShadow = true;
    rightEar.add(tuftR);
    rightEar.position.set(0.28, 0.36, 0.05);
    rightEar.rotation.z = -0.55;
    headGroup.add(leftEar, rightEar);

    disposables.push(
      torsoGeo,
      chestGeo,
      wingGeo,
      toeGeo,
      tailFeatherGeo,
      headGeo,
      discGeo,
      beakGeo,
      tuftGeo
    );
  } else {
    // GATO (Michi): Estilo Siamés / Atigrado crema y chocolate, bigotes 3D, hocico ":3" y cola curva larga
    const creamCatMat = new THREE.MeshStandardMaterial({
      color: 0xf4e8d8,
      roughness: 0.6,
      metalness: 0.03,
    });
    const cocoaMat = new THREE.MeshStandardMaterial({
      color: 0x6b5346,
      roughness: 0.56,
      metalness: 0.04,
    });
    const pinkNoseMat = new THREE.MeshStandardMaterial({
      color: 0xf27d88,
      roughness: 0.38,
      metalness: 0.04,
    });
    const whiskerMat = new THREE.MeshStandardMaterial({
      color: 0x3b2f28,
      roughness: 0.4,
      metalness: 0.05,
    });
    const catCollarMat = new THREE.MeshStandardMaterial({
      color: 0x4588e0,
      roughness: 0.42,
      metalness: 0.08,
    });
    disposables.push(creamCatMat, cocoaMat, pinkNoseMat, whiskerMat, catCollarMat);

    // Cuerpo redondeado de gatito
    const torsoGeo = new THREE.SphereGeometry(0.47, 28, 22);
    const torso = new THREE.Mesh(torsoGeo, creamCatMat);
    torso.scale.set(0.98, 0.96, 1.05);
    torso.position.set(0, 0.47, 0);
    torso.castShadow = true;
    torso.receiveShadow = true;
    bodyGroup.add(torso);

    // Patitas con calcetines color chocolate
    const pawGeo = new THREE.SphereGeometry(0.13, 16, 14);
    const pawPos: Array<[number, number, number]> = [
      [-0.22, 0.12, 0.3],
      [0.22, 0.12, 0.3],
      [-0.25, 0.12, -0.18],
      [0.25, 0.12, -0.18],
    ];
    pawPos.forEach(([x, y, z]) => {
      const paw = new THREE.Mesh(pawGeo, cocoaMat);
      paw.scale.set(0.92, 0.76, 1.18);
      paw.position.set(x, y, z);
      paw.castShadow = true;
      bodyGroup.add(paw);
    });

    // Cola larga y curva de gato (TubeGeometry)
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.12, -0.22),
      new THREE.Vector3(0.08, 0.42, -0.32),
      new THREE.Vector3(0.18, 0.68, -0.22),
    ]);
    const tailGeo = new THREE.TubeGeometry(tailCurve, 20, 0.075, 12, false);
    const tailMesh = new THREE.Mesh(tailGeo, cocoaMat);
    tailMesh.castShadow = true;
    const tailTipGeo = new THREE.SphereGeometry(0.08, 12, 12);
    const tailTip = new THREE.Mesh(tailTipGeo, cocoaMat);
    tailTip.position.set(0.18, 0.68, -0.22);
    tailGroup.add(tailMesh, tailTip);
    tailGroup.position.set(0, 0.32, -0.42);
    bodyGroup.add(tailGroup);

    // Collar azul con cascabel dorado
    const catCollar = new THREE.Mesh(collarGeo, catCollarMat);
    catCollar.rotation.x = Math.PI / 2;
    catCollar.scale.set(0.92, 0.92, 0.92);
    catCollar.position.set(0, 0.83, 0.03);
    collarTag.position.set(0, 0.77, 0.35);
    bodyGroup.add(catCollar, collarTag);

    // Cabeza redonda de gato + máscara siamés suave
    headGroup.position.set(0, 1.16, 0.06);
    const headGeo = new THREE.SphereGeometry(0.45, 28, 22);
    const headMesh = new THREE.Mesh(headGeo, creamCatMat);
    headMesh.scale.set(1.08, 0.92, 0.96);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    headGroup.add(headMesh);

    const maskGeo = new THREE.SphereGeometry(0.28, 20, 16);
    const mask = new THREE.Mesh(maskGeo, cocoaMat);
    mask.scale.set(1.05, 0.78, 0.42);
    mask.position.set(0, -0.04, 0.31);
    headGroup.add(mask);

    // Cachetitos de hocico ":3" crema
    const muzzlePuffGeo = new THREE.SphereGeometry(0.085, 14, 12);
    const muzzleL = new THREE.Mesh(muzzlePuffGeo, creamCatMat);
    muzzleL.scale.set(1.1, 0.85, 0.85);
    muzzleL.position.set(-0.075, -0.11, 0.41);
    const muzzleR = new THREE.Mesh(muzzlePuffGeo, creamCatMat);
    muzzleR.scale.set(1.1, 0.85, 0.85);
    muzzleR.position.set(0.075, -0.11, 0.41);
    headGroup.add(muzzleL, muzzleR);

    // Nariz triangular rosada
    const catNoseGeo = new THREE.ConeGeometry(0.052, 0.075, 3);
    const catNose = new THREE.Mesh(catNoseGeo, pinkNoseMat);
    catNose.rotation.x = Math.PI / 2;
    catNose.rotation.z = Math.PI;
    catNose.position.set(0, -0.05, 0.46);
    headGroup.add(catNose);

    // Bigotes 3D (3 de cada lado)
    const whiskerGeo = new THREE.CylinderGeometry(0.008, 0.006, 0.25, 8);
    [-1, 1].forEach((side) => {
      [-0.18, 0, 0.18].forEach((tilt, idx) => {
        const w = new THREE.Mesh(whiskerGeo, whiskerMat);
        w.rotation.z = Math.PI / 2 + side * tilt;
        w.rotation.y = side * -0.18;
        w.position.set(side * 0.34, -0.08 + (idx - 1) * 0.035, 0.36);
        headGroup.add(w);
      });
    });

    // Orejas puntiagudas de gato
    const earGeo = new THREE.ConeGeometry(0.17, 0.34, 4);
    const innerEarGeo = new THREE.ConeGeometry(0.095, 0.21, 4);
    const buildCatEar = (isRight: boolean) => {
      const g = new THREE.Group();
      const outer = new THREE.Mesh(earGeo, cocoaMat);
      outer.castShadow = true;
      const inner = new THREE.Mesh(innerEarGeo, pinkNoseMat);
      inner.position.set(0, -0.03, 0.048);
      g.add(outer, inner);
      g.rotation.set(0.08, isRight ? -Math.PI * 0.25 : Math.PI * 0.25, isRight ? -0.34 : 0.34);
      return g;
    };

    leftEar.add(buildCatEar(false));
    leftEar.position.set(-0.28, 0.43, 0.01);
    rightEar.add(buildCatEar(true));
    rightEar.position.set(0.28, 0.43, 0.01);
    headGroup.add(leftEar, rightEar);

    leftEye.position.set(-0.19, 0.04, 0.41);
    leftEye.scale.set(1.05, 1.15, 0.65);
    rightEye.position.set(0.19, 0.04, 0.41);
    rightEye.scale.set(1.05, 1.15, 0.65);
    headGroup.add(leftEye, rightEye);

    disposables.push(
      torsoGeo,
      pawGeo,
      tailGeo,
      tailTipGeo,
      headGeo,
      maskGeo,
      muzzlePuffGeo,
      catNoseGeo,
      whiskerGeo,
      earGeo,
      innerEarGeo
    );
  }

  return {
    root,
    bodyGroup,
    headGroup,
    leftEar,
    rightEar,
    leftEye,
    rightEye,
    tail: tailGroup,
    collarTag,
    disposables,
  };
}

export function buildRoomProps(): BuiltPropsRig {
  const disposables: Array<{ dispose: () => void }> = [];

  // Platito de comida (frente izquierda)
  const bowlGroup = new THREE.Group();
  const bowlMat = new THREE.MeshStandardMaterial({
    color: 0xf26b5b,
    roughness: 0.35,
    metalness: 0.08,
  });
  const kibbleMat = new THREE.MeshStandardMaterial({
    color: 0x9b643b,
    roughness: 0.8,
    metalness: 0.0,
  });
  const bowlPoints = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.28, 0),
    new THREE.Vector2(0.34, 0.18),
    new THREE.Vector2(0.28, 0.18),
    new THREE.Vector2(0.23, 0.06),
    new THREE.Vector2(0, 0.06),
  ];
  const bowlGeo = new THREE.LatheGeometry(bowlPoints, 24);
  const bowlMesh = new THREE.Mesh(bowlGeo, bowlMat);
  bowlMesh.castShadow = true;
  bowlMesh.receiveShadow = true;
  bowlGroup.add(bowlMesh);

  const kibbleGroup = new THREE.Group();
  const kibbleGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const kibbleOffsets: Array<[number, number, number]> = [
    [-0.08, 0.1, 0.05],
    [0.08, 0.1, 0.04],
    [0, 0.12, -0.05],
    [-0.04, 0.14, 0.01],
    [0.05, 0.13, -0.02],
  ];
  kibbleOffsets.forEach(([x, y, z]) => {
    const k = new THREE.Mesh(kibbleGeo, kibbleMat);
    k.position.set(x, y, z);
    kibbleGroup.add(k);
  });
  bowlGroup.add(kibbleGroup);
  bowlGroup.position.set(-1.18, 0.02, 0.72);
  disposables.push(bowlMat, kibbleMat, bowlGeo, kibbleGeo);

  // Pelota rayada (frente derecha)
  const ballGroup = new THREE.Group();
  const ballMat = new THREE.MeshStandardMaterial({
    color: 0x4a8fe7,
    roughness: 0.28,
    metalness: 0.12,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    roughness: 0.3,
    metalness: 0.1,
  });
  const ballGeo = new THREE.SphereGeometry(0.24, 24, 20);
  const stripeGeo = new THREE.TorusGeometry(0.235, 0.028, 10, 28);
  const ballMesh = new THREE.Mesh(ballGeo, ballMat);
  ballMesh.castShadow = true;
  const stripeMesh = new THREE.Mesh(stripeGeo, stripeMat);
  ballGroup.add(ballMesh, stripeMesh);
  ballGroup.position.set(1.18, 0.25, 0.68);
  disposables.push(ballMat, stripeMat, ballGeo, stripeGeo);

  // Cojín suave (atrás izquierda)
  const cushionGroup = new THREE.Group();
  const cushionMat = new THREE.MeshStandardMaterial({
    color: 0x73c7a7,
    roughness: 0.78,
    metalness: 0.02,
  });
  const buttonMat = new THREE.MeshStandardMaterial({
    color: 0xfff8eb,
    roughness: 0.5,
    metalness: 0.05,
  });
  const cushionGeo = createRoundedBoxGeometry(0.95, 0.18, 0.78, 0.08, 3);
  const cushionMesh = new THREE.Mesh(cushionGeo, cushionMat);
  cushionMesh.position.y = 0.09;
  cushionMesh.castShadow = true;
  cushionMesh.receiveShadow = true;
  const cBtnGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.04, 14);
  const cBtn = new THREE.Mesh(cBtnGeo, buttonMat);
  cBtn.position.set(0, 0.18, 0);
  cushionGroup.add(cushionMesh, cBtn);
  cushionGroup.position.set(-1.05, 0.01, -0.82);
  cushionGroup.rotation.y = 0.35;
  disposables.push(cushionMat, buttonMat, cushionGeo, cBtnGeo);

  return {
    bowlGroup,
    kibbleGroup,
    ballGroup,
    cushionGroup,
    disposables,
  };
}
