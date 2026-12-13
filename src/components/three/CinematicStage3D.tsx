import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function hasWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

class CanvasErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

const AmbientDust: React.FC<{ count?: number }> = ({ count = 140 }) => {
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const gold = new THREE.Color('#F5C451');
    const blue = new THREE.Color('#38BDF8');

    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random scatter so particle layout stays pure across renders
      const rx = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
      const ry = ((Math.sin(i * 78.233) * 24634.6345) % 1 + 1) % 1;
      const rz = ((Math.sin(i * 39.425) * 19532.1234) % 1 + 1) % 1;
      pos[i * 3] = (rx - 0.5) * 16;
      pos[i * 3 + 1] = (ry - 0.5) * 9;
      pos[i * 3 + 2] = (rz - 0.5) * 8;
      const c = i % 3 === 0 ? blue : gold;
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return { positions: pos, colors: col };
  }, [count]);

  useFrame((state) => {
    if (!pointsRef.current) return;
    const t = state.clock.getElapsedTime();
    pointsRef.current.rotation.y = t * 0.025;
    pointsRef.current.rotation.x = Math.sin(t * 0.08) * 0.04;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        size={0.045}
        vertexColors
        transparent
        opacity={0.55}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
};

const CinemaPrismRings: React.FC = () => {
  const outerRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (outerRef.current) {
      outerRef.current.rotation.z = t * 0.08;
      outerRef.current.rotation.x = Math.sin(t * 0.22) * 0.16 + 0.35;
    }
    if (innerRef.current) {
      innerRef.current.rotation.z = -t * 0.12;
      innerRef.current.rotation.y = Math.cos(t * 0.18) * 0.25;
    }
  });

  return (
    <group position={[3.2, 0.2, -2.5]}>
      <mesh ref={outerRef}>
        <torusGeometry args={[2.35, 0.018, 12, 96]} />
        <meshBasicMaterial color="#F5C451" transparent opacity={0.22} />
      </mesh>
      <mesh ref={innerRef}>
        <torusGeometry args={[1.65, 0.014, 12, 80]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.24} />
      </mesh>
    </group>
  );
};

interface CinematicStage3DProps {
  variant?: 'hero' | 'ambient';
  className?: string;
}

export const CinematicStage3D: React.FC<CinematicStage3DProps> = ({
  variant = 'hero',
  className = '',
}) => {
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    setSupported(hasWebGLSupport());
  }, []);

  const cssFallback = (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <div className="absolute -right-24 top-8 h-96 w-96 rounded-full bg-[#F5C451]/10 blur-[110px]" />
      <div className="absolute left-1/4 top-1/3 h-80 w-80 rounded-full bg-[#38BDF8]/10 blur-[120px]" />
    </div>
  );

  if (!supported) {
    return cssFallback;
  }

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      <CanvasErrorBoundary fallback={cssFallback}>
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 7], fov: 48 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        >
          <AmbientDust count={variant === 'hero' ? 140 : 90} />
          {variant === 'hero' && <CinemaPrismRings />}
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
};
