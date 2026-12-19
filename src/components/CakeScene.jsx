import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { WISHES } from '../data/wishes.js';

const TAU = Math.PI * 2;
const SLICES = 6;
const STEP = TAU / SLICES;
const SLICE_GAP = 0.026;
const TOP = 1.13;
const SPONGE = '#E4A05E';
const CREAM = '#FFF1D9';
const DRIP_A = '#FF9BAE';
const DRIP_B = '#FFB1C0';
const SPRINKLE_COLORS = ['#FFD36B', '#8FD7C4', '#B7A2F2', '#FFF9F2', '#FF9EBB', '#FFAE78'];

function damp(current, target, lambda, dt) {
  return THREE.MathUtils.damp(current, target, lambda, dt);
}

function easeOutBack(x) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function findSlice(object) {
  let current = object;
  while (current) {
    if (typeof current.userData?.slice === 'number') return current.userData.slice;
    current = current.parent;
  }
  return -1;
}

/* ------------------------------ camera ------------------------------ */

function CameraRig() {
  const { camera, size } = useThree();

  useEffect(() => {
    const aspect = size.width / size.height;
    let targetWidth;

    if (size.width < 640) targetWidth = 4.62;
    else if (aspect < 0.95) targetWidth = 5.3;
    else if (size.width < 1100) targetWidth = 7.0;
    else targetWidth = 7.9;

    const visibleHeight = Math.max(size.width < 900 ? 0 : 5.2, targetWidth / aspect);
    const fov = (28 * Math.PI) / 180;
    const distance = visibleHeight / 2 / Math.tan(fov / 2);
    const pitch = (16 * Math.PI) / 180;
    const cakeCenterY = 0.5;
    const shift = size.width < 640 ? 0.075 : 0.068;
    const targetY = cakeCenterY + shift * visibleHeight;

    camera.position.set(0, targetY + Math.sin(pitch) * distance, Math.cos(pitch) * distance);
    camera.lookAt(0, targetY, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  return null;
}

/* ------------------------------ sprinkles ------------------------------ */

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeSprinkles(index) {
  const rand = mulberry32(1000 + index * 77);
  const mid = (index + 0.5) * STEP;
  const flameX = Math.sin(mid - 0.25) * 0.64;
  const flameZ = Math.cos(mid - 0.25) * 0.64;
  const creamX = Math.sin(mid + 0.06) * 1.04;
  const creamZ = Math.cos(mid + 0.06) * 1.04;
  const berryX = Math.sin(mid + 0.27) * 1.3;
  const berryZ = Math.cos(mid + 0.27) * 1.3;
  const list = [];
  let guard = 0;

  while (list.length < 9 && guard < 80) {
    guard += 1;
    const offset = (rand() - 0.5) * 0.82;
    const radius = 0.3 + rand() * 1.08;
    const angle = mid + offset;
    const x = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius;

    if (Math.hypot(x - flameX, z - flameZ) < 0.19) continue;
    if (Math.hypot(x - creamX, z - creamZ) < 0.24) continue;
    if (Math.hypot(x - berryX, z - berryZ) < 0.22) continue;

    list.push({
      x,
      z,
      rot: rand() * TAU,
      color: SPRINKLE_COLORS[Math.floor(rand() * SPRINKLE_COLORS.length)],
    });
  }

  return list;
}

/* ------------------------------ one slice ------------------------------ */

function Slice({ index, selected, hovered, cutRef, gapBase, gapSel, liftBase, liftSel }) {
  const group = useRef(null);
  const flame = useRef(null);
  const light = useRef(null);
  const sprinkles = useMemo(() => makeSprinkles(index), [index]);

  const icingMaterials = useMemo(
    () => [
      new THREE.MeshStandardMaterial({ color: '#F58DA4', roughness: 0.36 }),
      new THREE.MeshStandardMaterial({ color: '#FFA9BA', roughness: 0.34 }),
      new THREE.MeshStandardMaterial({ color: '#F58DA4', roughness: 0.42 }),
    ],
    [],
  );

  useEffect(() => () => icingMaterials.forEach((material) => material.dispose()), [icingMaterials]);

  const mid = (index + 0.5) * STEP;
  const dirX = Math.sin(mid);
  const dirZ = Math.cos(mid);
  const thetaStart = index * STEP + SLICE_GAP / 2;
  const thetaLength = STEP - SLICE_GAP;

  const candleAngle = mid - 0.25;
  const candleRadius = 0.64;
  const candleX = Math.sin(candleAngle) * candleRadius;
  const candleZ = Math.cos(candleAngle) * candleRadius;
  const candleColor = WISHES[index].color;

  const creamAngle = mid + 0.06;
  const creamX = Math.sin(creamAngle) * 1.04;
  const creamZ = Math.cos(creamAngle) * 1.04;
  const creamLeftX = Math.sin(creamAngle - 0.15) * 1.02;
  const creamLeftZ = Math.cos(creamAngle - 0.15) * 1.02;
  const creamRightX = Math.sin(creamAngle + 0.15) * 1.02;
  const creamRightZ = Math.cos(creamAngle + 0.15) * 1.02;

  const berryAngle = mid + 0.27;
  const berryX = Math.sin(berryAngle) * 1.3;
  const berryZ = Math.cos(berryAngle) * 1.3;

  const drips = [
    [-0.35, 0.045, DRIP_B],
    [-0.21, 0.1, DRIP_A],
    [-0.06, 0.06, DRIP_B],
    [0.1, 0.12, DRIP_A],
    [0.24, 0.07, DRIP_B],
    [0.37, 0.04, DRIP_A],
  ];

  const seeds = [
    [-0.075, 0.055, 0.11],
    [0.075, 0.05, 0.11],
    [0, -0.025, 0.142],
    [-0.065, 0.125, 0.085],
    [0.07, 0.12, 0.088],
    [0.02, -0.1, 0.125],
  ];

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = state.clock.elapsedTime;
    const cut = cutRef.current;
    const mesh = group.current;
    if (!mesh) return;

    const gap = cut * (gapBase + (selected ? gapSel : 0));
    const lift =
      cut * (liftBase + (selected ? liftSel : 0)) +
      (selected ? Math.sin(t * 2.1 + index) * 0.022 : 0);

    mesh.position.x = damp(mesh.position.x, dirX * gap, 7, dt);
    mesh.position.z = damp(mesh.position.z, dirZ * gap, 7, dt);
    mesh.position.y = damp(mesh.position.y, lift, 7, dt);

    const tiltZ = -(dirX >= 0 ? 1 : -1) * cut * (selected ? 0.1 : 0.022);
    const tiltX = (dirZ >= 0 ? 1 : -1) * cut * (selected ? 0.035 : 0.012);
    mesh.rotation.z = damp(mesh.rotation.z, tiltZ, 6, dt);
    mesh.rotation.x = damp(mesh.rotation.x, tiltX, 6, dt);

    const scaleTarget = 1 + (selected ? 0.035 : 0) + (hovered && !selected ? 0.02 : 0);
    const nextScale = damp(mesh.scale.x, scaleTarget, 8, dt);
    mesh.scale.setScalar(nextScale);

    const flicker = Math.sin(t * 11 + index * 2.1) * 0.09 + Math.sin(t * 17 + index) * 0.05;
    if (flame.current) {
      flame.current.scale.set(1 + flicker * 0.5, 1 + flicker, 1 + flicker * 0.5);
      flame.current.position.x = candleX + Math.sin(t * 6 + index) * 0.007;
      flame.current.position.z = candleZ + Math.cos(t * 5 + index) * 0.007;
    }
    if (light.current) {
      light.current.intensity = Math.max(0, 0.9 + flicker * 1.6);
    }
  });

  return (
    <group ref={group} userData={{ slice: index }}>
      {/* bottom sponge */}
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[1.55, 1.55, 0.48, 28, 1, false, thetaStart, thetaLength]} />
        <meshStandardMaterial color={SPONGE} roughness={0.78} />
      </mesh>

      {/* cream filling stripe */}
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[1.552, 1.552, 0.13, 28, 1, false, thetaStart, thetaLength]} />
        <meshStandardMaterial color={CREAM} roughness={0.55} />
      </mesh>

      {/* top sponge */}
      <mesh castShadow receiveShadow position={[0, 0.81, 0]}>
        <cylinderGeometry args={[1.55, 1.55, 0.36, 28, 1, false, thetaStart, thetaLength]} />
        <meshStandardMaterial color={SPONGE} roughness={0.78} />
      </mesh>

      {/* strawberry icing */}
      <mesh castShadow receiveShadow position={[0, 1.055, 0]} material={icingMaterials}>
        <cylinderGeometry args={[1.58, 1.58, 0.15, 28, 1, false, thetaStart, thetaLength]} />
      </mesh>

      {/* glossy drips around the outside */}
      {drips.map(([offset, length, color], dripIndex) => {
        const angle = mid + offset;
        const scaleY = 0.1 + length;
        return (
          <mesh
            key={dripIndex}
            castShadow
            position={[Math.sin(angle) * 1.59, TOP - scaleY + 0.005, Math.cos(angle) * 1.59]}
            scale={[0.07, scaleY, 0.07]}
          >
            <sphereGeometry args={[1, 14, 12]} />
            <meshStandardMaterial color={color} roughness={0.26} />
          </mesh>
        );
      })}

      {/* piped cream */}
      <group>
        <mesh castShadow position={[creamX, 1.29, creamZ]} scale={[1, 0.9, 1]}>
          <sphereGeometry args={[0.16, 18, 14]} />
          <meshStandardMaterial color="#FFF8EA" roughness={0.48} />
        </mesh>
        <mesh castShadow position={[creamLeftX, 1.235, creamLeftZ]} scale={[1, 0.86, 1]}>
          <sphereGeometry args={[0.105, 16, 12]} />
          <meshStandardMaterial color="#FFF8EA" roughness={0.48} />
        </mesh>
        <mesh castShadow position={[creamRightX, 1.235, creamRightZ]} scale={[1, 0.86, 1]}>
          <sphereGeometry args={[0.105, 16, 12]} />
          <meshStandardMaterial color="#FFF8EA" roughness={0.48} />
        </mesh>
        <mesh castShadow position={[creamX, 1.44, creamZ]}>
          <sphereGeometry args={[0.085, 16, 12]} />
          <meshStandardMaterial color="#FFF8EA" roughness={0.48} />
        </mesh>
      </group>

      {/* strawberry */}
      <group position={[berryX, 1.36, berryZ]} rotation={[0.12, berryAngle, 0.3]}>
        <mesh castShadow scale={[0.145, 0.18, 0.145]}>
          <sphereGeometry args={[1, 20, 16]} />
          <meshStandardMaterial color="#E8465C" roughness={0.3} />
        </mesh>
        {seeds.map(([x, y, z], seedIndex) => (
          <mesh key={seedIndex} position={[x, y, z]} scale={[0.012, 0.017, 0.012]}>
            <sphereGeometry args={[1, 6, 6]} />
            <meshStandardMaterial color="#FFE0A0" roughness={0.5} />
          </mesh>
        ))}
        {Array.from({ length: 5 }, (_, leafIndex) => {
          const angle = (leafIndex / 5) * TAU;
          return (
            <mesh
              key={leafIndex}
              castShadow
              position={[Math.cos(angle) * 0.065, 0.155, Math.sin(angle) * 0.065]}
              rotation={[0.15, -angle, 0.22]}
              scale={[0.085, 0.026, 0.044]}
            >
              <sphereGeometry args={[1, 8, 6]} />
              <meshStandardMaterial color="#5F9D65" roughness={0.6} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.166, 0]} scale={[0.035, 0.022, 0.035]}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial color="#86B96E" roughness={0.6} />
        </mesh>
      </group>

      {/* candle */}
      <mesh castShadow position={[candleX, 1.35, candleZ]}>
        <cylinderGeometry args={[0.047, 0.05, 0.44, 16]} />
        <meshStandardMaterial color={candleColor} roughness={0.42} />
      </mesh>
      {[1.205, 1.32, 1.435].map((y, bandIndex) => (
        <mesh key={bandIndex} position={[candleX, y, candleZ]}>
          <cylinderGeometry args={[0.051, 0.051, 0.032, 16, 1, true]} />
          <meshStandardMaterial color="#FFF9F2" roughness={0.5} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[candleX, 1.595, candleZ]}>
        <cylinderGeometry args={[0.01, 0.01, 0.06, 8]} />
        <meshStandardMaterial color="#4A2C2A" roughness={0.7} />
      </mesh>

      {/* flame */}
      <group ref={flame} position={[candleX, 1.675, candleZ]}>
        <mesh scale={[0.064, 0.105, 0.064]}>
          <sphereGeometry args={[1, 14, 12]} />
          <meshBasicMaterial color="#FFB43F" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.095, 0]}>
          <coneGeometry args={[0.043, 0.12, 12]} />
          <meshBasicMaterial color="#FFD36B" toneMapped={false} />
        </mesh>
        <mesh position={[0, -0.012, 0]} scale={[0.034, 0.062, 0.034]}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshBasicMaterial color="#FFF9DE" toneMapped={false} />
        </mesh>
      </group>
      <pointLight
        ref={light}
        position={[candleX, 1.72, candleZ]}
        color="#FFC56B"
        intensity={1.1}
        distance={2.3}
        decay={2}
      />

      {/* sprinkles */}
      {sprinkles.map((sprinkle, sprinkleIndex) => (
        <mesh
          key={sprinkleIndex}
          castShadow
          position={[sprinkle.x, TOP + 0.02, sprinkle.z]}
          rotation={[0, sprinkle.rot, Math.PI / 2]}
        >
          <capsuleGeometry args={[0.022, 0.078, 4, 8]} />
          <meshStandardMaterial color={sprinkle.color} roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------ cake stand ------------------------------ */

function CakeStand() {
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, -0.055, 0]}>
        <cylinderGeometry args={[2.16, 2.02, 0.11, 64]} />
        <meshStandardMaterial color="#FFF8EE" roughness={0.34} />
      </mesh>
      <mesh position={[0, -0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.06, 0.045, 12, 80]} />
        <meshStandardMaterial color="#F6B6C3" roughness={0.4} />
      </mesh>
      <mesh castShadow position={[0, -0.37, 0]}>
        <cylinderGeometry args={[0.42, 0.6, 0.54, 40]} />
        <meshStandardMaterial color="#FFF2E4" roughness={0.4} />
      </mesh>
      <mesh position={[0, -0.62, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.56, 0.065, 12, 48]} />
        <meshStandardMaterial color="#FFF2E4" roughness={0.45} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, -0.7, 0]}>
        <cylinderGeometry args={[1.0, 0.95, 0.11, 56]} />
        <meshStandardMaterial color="#F8B6C4" roughness={0.42} />
      </mesh>
    </group>
  );
}

/* ------------------------------ cake + controls ------------------------------ */

function CakeModel({ phase, selected, onCut, onSelect, scrollRef }) {
  const { gl, size } = useThree();
  const narrow = size.width < 640;

  const gapBase = narrow ? 0.14 : 0.3;
  const gapSel = narrow ? 0.12 : 0.34;
  const liftBase = narrow ? 0.08 : 0.13;
  const liftSel = narrow ? 0.16 : 0.27;

  const assembly = useRef(null);
  const cutRef = useRef(0);
  const introRef = useRef(0);
  const rotY = useRef(0.35);
  const velocity = useRef(0);
  const drag = useRef({ active: false, pointerId: null, lastX: 0, moved: 0, slice: -1 });

  const hoveredRef = useRef(-1);
  const [hovered, setHovered] = useState(-1);
  const [dragging, setDragging] = useState(false);

  const phaseRef = useRef(phase);
  const onCutRef = useRef(onCut);
  const onSelectRef = useRef(onSelect);
  phaseRef.current = phase;
  onCutRef.current = onCut;
  onSelectRef.current = onSelect;

  const tapRef = useRef(null);
  tapRef.current = (slice) => {
    if (slice < 0) return;
    if (phaseRef.current === 'whole') onCutRef.current?.();
    else if (phaseRef.current === 'cut') onSelectRef.current?.(slice);
  };

  useEffect(() => {
    const handleMove = (event) => {
      const state = drag.current;
      if (!state.active || event.pointerId !== state.pointerId) return;
      const dx = event.clientX - state.lastX;
      state.lastX = event.clientX;
      state.moved += Math.abs(dx);
      const delta = dx * 0.0085;
      rotY.current += delta;
      velocity.current = delta * 1.05;
    };

    const finish = (event, cancelled) => {
      const state = drag.current;
      if (!state.active) return;
      if (event && event.pointerId !== undefined && event.pointerId !== state.pointerId) return;
      state.active = false;
      setDragging(false);
      if (!cancelled && state.moved < 7) tapRef.current(state.slice);
    };

    const handleUp = (event) => finish(event, false);
    const handleCancel = (event) => finish(event, true);

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
    };
  }, []);

  useEffect(() => {
    const element = gl.domElement;
    let cursor = 'default';
    if (dragging) cursor = 'grabbing';
    else if (hovered >= 0) cursor = phase === 'whole' ? 'grab' : 'pointer';
    element.style.cursor = cursor;
  }, [dragging, hovered, phase, gl]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = state.clock.elapsedTime;
    const mesh = assembly.current;
    if (!mesh) return;

    cutRef.current = damp(cutRef.current, phase === 'cut' ? 1 : 0, 5, dt);
    introRef.current = Math.min(1, introRef.current + dt / 1.05);
    const intro = easeOutBack(introRef.current);

    const stateDrag = drag.current;
    const hasSelection = selected !== null && phase === 'cut';

    if (!stateDrag.active) {
      velocity.current = damp(velocity.current, 0, 2.6, dt);
      rotY.current += velocity.current * dt * 60;
      if (!hasSelection) {
        rotY.current += dt * (phase === 'whole' ? 0.32 : 0.075);
      }
    }

    const scroll = Math.min(1, Math.max(0, scrollRef?.current || 0));

    mesh.scale.setScalar((0.72 + 0.28 * intro) * (1 - scroll * 0.07));
    mesh.position.x = scroll * (narrow ? 0.08 : 0.28);
    mesh.position.y =
      -0.05 * (1 - intro) +
      Math.sin(t * 1.15) * 0.03 * (1 - cutRef.current) +
      scroll * 0.26;
    mesh.rotation.y =
      rotY.current -
      (1 - intro) * 0.75 +
      Math.sin(t * 0.35) * 0.045 * (phase === 'whole' ? 1 : 0.4) +
      scroll * 1.0;
    mesh.rotation.x = -scroll * 0.08;
  });

  const handlePointerDown = (event) => {
    event.stopPropagation?.();
    const slice = findSlice(event.object);
    if (slice < 0) return;
    const pointerId = event.pointerId ?? 1;
    drag.current = { active: true, pointerId, lastX: event.clientX, moved: 0, slice };
    velocity.current = 0;
    setDragging(true);
  };

  const handlePointerOver = (event) => {
    event.stopPropagation?.();
    const slice = findSlice(event.object);
    if (slice < 0) return;
    hoveredRef.current = slice;
    setHovered(slice);
  };

  const handlePointerOut = (event) => {
    event.stopPropagation?.();
    hoveredRef.current = -1;
    setHovered(-1);
  };

  return (
    <>
      <CameraRig />

      <ambientLight intensity={1.1} color="#FFF4E8" />
      <hemisphereLight args={['#FFF7EC', '#F3B6B8', 0.55]} />
      <directionalLight
        position={[4.5, 7.5, 5.5]}
        intensity={2.1}
        color="#FFF6E8"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-4.5}
        shadow-camera-right={4.5}
        shadow-camera-top={5}
        shadow-camera-bottom={-4}
        shadow-camera-near={0.5}
        shadow-camera-far={25}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />
      <directionalLight position={[-5, 3, -3]} intensity={0.75} color="#FFD6C8" />
      <directionalLight position={[0, 2, 6]} intensity={0.35} color="#FFFFFF" />

      <group ref={assembly} position={[0, -0.05, 0]}>
        <CakeStand />
        <group
          onPointerDown={handlePointerDown}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          {Array.from({ length: SLICES }, (_, index) => (
            <Slice
              key={index}
              index={index}
              selected={selected === index && phase === 'cut'}
              hovered={hovered === index}
              cutRef={cutRef}
              gapBase={gapBase}
              gapSel={gapSel}
              liftBase={liftBase}
              liftSel={liftSel}
            />
          ))}
        </group>
      </group>

      <ContactShadows
        position={[0, -0.765, 0]}
        opacity={0.3}
        scale={narrow ? 5.2 : 8}
        blur={2.6}
        far={3.8}
        resolution={512}
        color="#5E2530"
      />
    </>
  );
}

export default function CakeScene(props) {
  return (
    <Canvas
      className="cake-canvas"
      dpr={[1, 2]}
      shadows
      camera={{ fov: 28, near: 0.1, far: 100, position: [0, 3.7, 10] }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      style={{ touchAction: 'pan-y' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.12;
      }}
    >
      <CakeModel {...props} />
    </Canvas>
  );
}
