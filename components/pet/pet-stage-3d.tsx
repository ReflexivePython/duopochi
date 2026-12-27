'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  buildProceduralPet,
  buildRoomProps,
  createRadialShadowTexture,
} from '@/lib/pet/three-pet-builder';
import type { PetActionType, PetMood, PetSpecies } from '@/types/pet';

interface PetStage3DProps {
  species: PetSpecies;
  mood: PetMood;
  activeAction: PetActionType | null;
  actionTriggerId: number;
  onPetTap?: () => void;
  interactive?: boolean;
  paused?: boolean;
  className?: string;
}

interface FloatingParticle {
  mesh: THREE.Mesh;
  velocityY: number;
  life: number;
  maxLife: number;
}

const _pointer = new THREE.Vector2();

function createHeartGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.08);
  s.bezierCurveTo(0, 0.15, -0.11, 0.15, -0.11, 0.06);
  s.bezierCurveTo(-0.11, -0.02, 0, -0.07, 0, -0.13);
  s.bezierCurveTo(0, -0.07, 0.11, -0.02, 0.11, 0.06);
  s.bezierCurveTo(0.11, 0.15, 0, 0.15, 0, 0.08);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.04,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  });
  geo.center();
  return geo;
}

export function PetStage3D({
  species,
  mood,
  activeAction,
  actionTriggerId,
  onPetTap,
  interactive = true,
  paused = false,
  className = '',
}: PetStage3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const moodRef = useRef<PetMood>(mood);
  const pausedRef = useRef<boolean>(paused);
  const resumeLoopRef = useRef<(() => void) | null>(null);
  const actionRef = useRef<{ type: PetActionType | null; timer: number }>({
    type: null,
    timer: 0,
  });
  const onPetTapRef = useRef(onPetTap);
  const spawnBurstRef = useRef<((type: PetActionType) => void) | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    pausedRef.current = paused;
    if (!paused) {
      resumeLoopRef.current?.();
    }
  }, [paused]);

  useEffect(() => {
    onPetTapRef.current = onPetTap;
  }, [onPetTap]);

  useEffect(() => {
    if (activeAction && actionTriggerId > 0) {
      actionRef.current = { type: activeAction, timer: 1.65 };
      spawnBurstRef.current?.(activeAction);
    }
  }, [activeAction, actionTriggerId]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const isDarkNow = document.documentElement.classList.contains('dark');
    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(isDarkNow ? 0x181e2b : 0xc4d3cc, 0.042);
    scene.fog = fog;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 340;
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, 2.25, 4.95);
    camera.lookAt(0, 0.72, 0);
    renderer.setSize(width, height, false);

    // Three-point studio lighting
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0xb8a389, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.48);
    keyLight.position.set(3.2, 5.4, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    const d = 2.6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbfd8ff, 0.65);
    rimLight.position.set(-3.5, 3.0, -3.2);
    scene.add(rimLight);

    // Grounded circular stage pedestal with contrasting wood/slate tones
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const floorGeo = new THREE.CylinderGeometry(2.15, 2.25, 0.22, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: isDarkNow ? 0x343e52 : 0xd6b792,
      roughness: 0.8,
      metalness: 0.04,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.11;
    floorMesh.receiveShadow = true;
    stageGroup.add(floorMesh);

    const rimGeo = new THREE.TorusGeometry(2.16, 0.055, 12, 56);
    const rimMat = new THREE.MeshStandardMaterial({
      color: isDarkNow ? 0x4b5770 : 0xbd9b73,
      roughness: 0.62,
      metalness: 0.06,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = -0.01;
    stageGroup.add(rimMesh);

    const applyThemePalette = (dark: boolean) => {
      fog.color.setHex(dark ? 0x181e2b : 0xc4d3cc);
      floorMat.color.setHex(dark ? 0x343e52 : 0xd6b792);
      rimMat.color.setHex(dark ? 0x4b5770 : 0xbd9b73);
      hemiLight.intensity = dark ? 0.72 : 0.85;
    };

    const themeObserver = new MutationObserver(() => {
      applyThemePalette(document.documentElement.classList.contains('dark'));
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    // Contact shadow plane directly under pet
    const shadowTexture = createRadialShadowTexture();
    const shadowPlaneGeo = new THREE.PlaneGeometry(1.35, 1.35);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.9,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.012;
    stageGroup.add(shadowPlane);

    const petRig = buildProceduralPet(species);
    stageGroup.add(petRig.root);

    const propsRig = buildRoomProps();
    stageGroup.add(propsRig.bowlGroup, propsRig.ballGroup, propsRig.cushionGroup);

    // Particle burst system
    const heartGeo = createHeartGeometry();
    const starGeo = new THREE.OctahedronGeometry(0.09, 0);
    const zzzGeo = new THREE.BoxGeometry(0.11, 0.11, 0.05);
    const heartMat = new THREE.MeshStandardMaterial({
      color: 0xf26b5b,
      roughness: 0.32,
      metalness: 0.1,
      transparent: true,
    });
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xf6be44,
      roughness: 0.25,
      metalness: 0.3,
      transparent: true,
    });
    const zzzMat = new THREE.MeshStandardMaterial({
      color: 0x5f9df5,
      roughness: 0.4,
      metalness: 0.05,
      transparent: true,
    });

    const particles: FloatingParticle[] = [];
    spawnBurstRef.current = (type: PetActionType) => {
      const count = 4;
      for (let i = 0; i < count; i++) {
        const geo = type === 'sleep' ? zzzGeo : type === 'play' ? starGeo : heartGeo;
        const baseMat = type === 'sleep' ? zzzMat : type === 'play' ? starMat : heartMat;
        const mat = baseMat.clone();
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(
          (Math.random() - 0.5) * 0.85,
          1.35 + Math.random() * 0.3,
          0.25 + (Math.random() - 0.5) * 0.35
        );
        mesh.scale.setScalar(0.85 + Math.random() * 0.4);
        stageGroup.add(mesh);
        particles.push({
          mesh,
          velocityY: 0.55 + Math.random() * 0.35,
          life: 0,
          maxLife: 1.15 + Math.random() * 0.4,
        });
      }
    };

    // Interactive orbit drag + tap raycast
    const raycaster = new THREE.Raycaster();
    let targetYaw = 0;
    let currentYaw = 0;
    let isDragging = false;
    let dragDistance = 0;
    let lastX = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (!interactive) return;
      isDragging = true;
      dragDistance = 0;
      lastX = e.clientX;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging || !interactive) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      dragDistance += Math.abs(dx);
      targetYaw = THREE.MathUtils.clamp(targetYaw + dx * 0.0085, -1.1, 1.1);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (dragDistance < 8 && interactive && onPetTapRef.current) {
        const rect = renderer.domElement.getBoundingClientRect();
        _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(_pointer, camera);
        const hits = raycaster.intersectObject(petRig.root, true);
        if (hits.length > 0) {
          onPetTapRef.current();
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, entry.contentRect.width);
      const h = Math.max(1, entry.contentRect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    let isRunning = false;
    const clock = new THREE.Clock();

    function shouldPause(): boolean {
      return disposed || pausedRef.current || document.hidden;
    }

    function afterDraw(cb: () => void) {
      if (shouldPause()) {
        isRunning = false;
        return;
      }
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (shouldPause()) {
          if (sync) gl.deleteSync(sync);
          isRunning = false;
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (shouldPause()) {
        isRunning = false;
        return;
      }
      isRunning = true;
      const delta = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();

      if (actionRef.current.timer > 0) {
        actionRef.current.timer = Math.max(0, actionRef.current.timer - delta);
        if (actionRef.current.timer === 0) {
          actionRef.current.type = null;
        }
      }

      const active = actionRef.current.type;
      const currentMood = moodRef.current;

      if (!isDragging) {
        targetYaw = THREE.MathUtils.damp(targetYaw, Math.sin(t * 0.45) * 0.14, 1.8, delta);
      }
      currentYaw = THREE.MathUtils.damp(currentYaw, targetYaw, 6, delta);
      stageGroup.rotation.y = currentYaw;

      let targetY = 0;
      let targetX = 0;
      let targetZ = 0;
      let targetScaleY = 1 + Math.sin(t * 3.1) * 0.025;
      let headTilt = Math.sin(t * 1.4) * 0.06;
      let eyeScaleY = 1.15;

      const blinkWave = t % 4.2;
      if (blinkWave > 4.02) {
        eyeScaleY = 0.18;
      }

      if (active === 'play') {
        targetY = Math.abs(Math.sin(t * 9)) * 0.42;
        targetX = Math.sin(t * 4) * 0.25;
        targetScaleY = 1 + Math.sin(t * 18) * 0.07;
        propsRig.ballGroup.position.y = 0.25 + Math.abs(Math.sin(t * 9.5)) * 0.45;
        propsRig.ballGroup.rotation.z -= delta * 7;
      } else if (active === 'feed') {
        targetX = -0.36;
        targetZ = 0.24;
        headTilt = Math.sin(t * 12) * 0.18;
        propsRig.kibbleGroup.position.y = Math.abs(Math.sin(t * 14)) * 0.06;
      } else if (active === 'sleep') {
        targetX = -0.45;
        targetZ = -0.35;
        targetScaleY = 0.88 + Math.sin(t * 1.8) * 0.03;
        eyeScaleY = 0.15;
      } else if (active === 'pet') {
        targetY = Math.abs(Math.sin(t * 7)) * 0.16;
        headTilt = Math.sin(t * 8) * 0.14;
        eyeScaleY = 0.45;
      } else if (currentMood === 'sleepy') {
        eyeScaleY = 0.35;
        targetScaleY = 0.94 + Math.sin(t * 1.6) * 0.02;
      } else if (currentMood === 'radiant') {
        targetY = Math.abs(Math.sin(t * 4.5)) * 0.12;
      } else if (currentMood === 'sad' || currentMood === 'hungry') {
        headTilt = -0.14;
        targetScaleY = 0.96 + Math.sin(t * 2) * 0.015;
      }

      if (active !== 'play') {
        propsRig.ballGroup.position.y = THREE.MathUtils.damp(
          propsRig.ballGroup.position.y,
          0.25,
          6,
          delta
        );
      }
      if (active !== 'feed') {
        propsRig.kibbleGroup.position.y = THREE.MathUtils.damp(
          propsRig.kibbleGroup.position.y,
          0,
          8,
          delta
        );
      }

      petRig.root.position.x = THREE.MathUtils.damp(petRig.root.position.x, targetX, 5, delta);
      petRig.root.position.y = THREE.MathUtils.damp(petRig.root.position.y, targetY, 9, delta);
      petRig.root.position.z = THREE.MathUtils.damp(petRig.root.position.z, targetZ, 5, delta);
      petRig.bodyGroup.scale.y = THREE.MathUtils.damp(petRig.bodyGroup.scale.y, targetScaleY, 8, delta);
      petRig.headGroup.rotation.z = THREE.MathUtils.damp(petRig.headGroup.rotation.z, headTilt, 7, delta);
      petRig.leftEye.scale.y = THREE.MathUtils.damp(petRig.leftEye.scale.y, eyeScaleY, 18, delta);
      petRig.rightEye.scale.y = THREE.MathUtils.damp(petRig.rightEye.scale.y, eyeScaleY, 18, delta);

      petRig.leftEar.rotation.x = Math.sin(t * 2.5) * 0.08;
      petRig.rightEar.rotation.x = Math.cos(t * 2.5) * 0.08;
      petRig.tail.rotation.y = Math.sin(t * 5.2) * 0.32;
      petRig.collarTag.rotation.z = Math.sin(t * 3.1) * 0.15;

      shadowPlane.position.x = petRig.root.position.x;
      shadowPlane.position.z = petRig.root.position.z;
      const shadowScale = THREE.MathUtils.clamp(1 - petRig.root.position.y * 0.55, 0.55, 1);
      shadowPlane.scale.setScalar(shadowScale);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += delta;
        p.mesh.position.y += p.velocityY * delta;
        p.mesh.rotation.y += delta * 2.4;
        const progress = p.life / p.maxLife;
        (p.mesh.material as THREE.MeshStandardMaterial).opacity = Math.max(0, 1 - progress);
        if (p.life >= p.maxLife) {
          stageGroup.remove(p.mesh);
          (p.mesh.material as THREE.Material).dispose();
          particles.splice(i, 1);
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    const resumeLoop = () => {
      if (isRunning || shouldPause()) return;
      clock.getDelta();
      tick();
    };
    resumeLoopRef.current = resumeLoop;

    const onVisibilityChange = () => {
      if (!document.hidden) {
        resumeLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Render one initial frame so the stage is never blank even if mounted paused
    if (shouldPause()) {
      renderer.render(scene, camera);
    } else {
      tick();
    }

    return () => {
      disposed = true;
      resumeLoopRef.current = null;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      themeObserver.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);

      particles.forEach((p) => (p.mesh.material as THREE.Material).dispose());
      petRig.disposables.forEach((dItem) => dItem.dispose());
      propsRig.disposables.forEach((dItem) => dItem.dispose());
      floorGeo.dispose();
      floorMat.dispose();
      rimGeo.dispose();
      rimMat.dispose();
      shadowTexture.dispose();
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
      heartGeo.dispose();
      starGeo.dispose();
      zzzGeo.dispose();
      heartMat.dispose();
      starMat.dispose();
      zzzMat.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [species, interactive]);

  if (webglFailed) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-[28px] bg-gradient-to-b from-[#CEDBD5] to-[#BCCBC4] p-6 text-center dark:from-[#202736] dark:to-[#151A25] ${className}`}
      >
        <p className="text-base font-semibold text-[#2B231D] dark:text-[#F4EFE6]">
          Vista 3D no disponible
        </p>
        <p className="mt-1 text-sm text-[#52463C] dark:text-[#A7B0C0]">
          Tu navegador desactivó WebGL temporalmente, pero puedes seguir cuidando a tu mascota.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full touch-none select-none bg-gradient-to-b from-[#CEDBD5] to-[#BCCBC4] dark:from-[#202736] dark:to-[#151A25] ${interactive ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
      aria-label="Escenario 3D interactivo de la mascota"
    />
  );
}
