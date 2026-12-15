"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function Particles() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number>();

  useEffect(() => {
    if (!containerRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      50,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.z = 5;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    containerRef.current.appendChild(renderer.domElement);

    // Particle system
    const particleCount = 2000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);

    // Shape functions - Heart and Lungs
    const shapes = {
      heart: (i: number, t: number) => {
        const x = 16 * Math.sin(t) ** 3;
        const y =
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t);
        const z = Math.sin(t * 3) * 0.5;
        return new THREE.Vector3(x * 0.08, y * 0.08, z);
      },
      lungs: (i: number, t: number) => {
        // Split particles between left and right lung
        const isLeftLung = i < particleCount / 2;
        const lungIndex = isLeftLung ? i : i - particleCount / 2;
        const particlesPerLung = particleCount / 2;

        // Use golden angle spiral for even distribution on lung surface
        const goldenAngle = Math.PI * (3 - Math.sqrt(5));
        const normalizedIndex = lungIndex / particlesPerLung;

        // Vertical position (lung height)
        const y = 1 - normalizedIndex * 2; // -1 to 1

        // Create lung-like shape: wider at top, narrower at bottom
        const widthFactor = Math.sqrt(1 - Math.abs(y) * 0.7); // Wider at top
        const radius = widthFactor * 0.7;

        // Spiral angle for even distribution
        const angle = goldenAngle * lungIndex;

        // Lung shape: slightly flattened, with lobe-like variations
        const lobeVariation = Math.sin(normalizedIndex * Math.PI * 3) * 0.15;
        const finalRadius = radius + lobeVariation;

        // X position: left lung on left, right lung on right
        const xOffset = isLeftLung ? -0.9 : 0.9;
        const x = xOffset + Math.cos(angle) * finalRadius;

        // Y position: vertical distribution (lungs are taller)
        const yPos = y * 1.5;

        // Z position: depth (lungs are deeper)
        const z = Math.sin(angle) * finalRadius * 0.8;

        return new THREE.Vector3(x, yPos, z);
      },
    };

    // Initialize particles
    const originalPositions: THREE.Vector3[] = [];
    const targetPositions: THREE.Vector3[] = [];
    const shapeKeys = Object.keys(shapes);
    let currentShapeIndex = 0; // Start with heart
    let targetShapeIndex = 1; // Morph to lungs

    const updateTargetPositions = () => {
      const shapeFunc =
        shapes[shapeKeys[targetShapeIndex] as keyof typeof shapes];
      for (let i = 0; i < particleCount; i++) {
        const t = (i / particleCount) * Math.PI * 2;
        const newPos = shapeFunc(i, t);
        if (!targetPositions[i]) {
          targetPositions[i] = new THREE.Vector3();
        }
        targetPositions[i].copy(newPos);
      }
    };

    // Initialize with heart shape
    for (let i = 0; i < particleCount; i++) {
      const t = (i / particleCount) * Math.PI * 2;
      const pos = shapes.heart(i, t);
      originalPositions.push(pos.clone());
      targetPositions.push(pos.clone());

      positions[i * 3] = pos.x;
      positions[i * 3 + 1] = pos.y;
      positions[i * 3 + 2] = pos.z;

      // Color gradient - pink/red for heart, can transition to different colors
      const hue = (i / particleCount) * 0.3 + 0.9; // Pink to red
      const color = new THREE.Color().setHSL(hue, 0.8, 0.6);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;

      sizes[i] = Math.random() * 0.5 + 0.5;
    }

    // Initialize target to next shape
    updateTargetPositions();

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));

    // Material with shaders
    const material = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        mouse: { value: new THREE.Vector2(0, 0) },
      },
      vertexShader: `
        attribute float size;
        varying vec3 vColor;
        uniform float time;
        uniform vec2 mouse;
        
        void main() {
          vColor = color;
          vec3 pos = position;
          
          // Mouse interaction
          vec2 mouseEffect = (mouse - vec2(pos.x * 0.5, pos.y * 0.5)) * 0.5;
          pos.xy += mouseEffect * 0.1;
          
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = size * (300.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        
        void main() {
          float distanceToCenter = distance(gl_PointCoord, vec2(0.5));
          float alpha = 1.0 - smoothstep(0.0, 0.5, distanceToCenter);
          gl_FragColor = vec4(vColor, alpha * 0.9);
        }
      `,
      transparent: true,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    // Mouse interaction
    const mouse = new THREE.Vector2();
    const handleMouseMove = (event: MouseEvent) => {
      mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
      material.uniforms.mouse.value = mouse;
    };

    window.addEventListener("mousemove", handleMouseMove);

    // Morphing animation
    let time = 0;
    let morphProgress = 0;
    const morphSpeed = 0.002; // Slower for smoother transitions between heart and lungs

    // Animation loop
    const animate = () => {
      animationFrameRef.current = requestAnimationFrame(animate);
      time += 0.01;
      material.uniforms.time.value = time;

      // Update morph progress
      morphProgress += morphSpeed;

      if (morphProgress >= 1) {
        morphProgress = 0;
        // Switch to next shape
        currentShapeIndex = targetShapeIndex;
        targetShapeIndex = (targetShapeIndex + 1) % shapeKeys.length;

        // Update original positions to current target
        for (let i = 0; i < particleCount; i++) {
          originalPositions[i].copy(targetPositions[i]);
        }

        // Set new target
        updateTargetPositions();
      }

      // Interpolate between shapes
      const positions = geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        const original = originalPositions[i];
        const target = targetPositions[i];

        // Smooth interpolation
        const easeProgress = 0.5 - 0.5 * Math.cos(morphProgress * Math.PI);

        positions[i * 3] = original.x + (target.x - original.x) * easeProgress;
        positions[i * 3 + 1] =
          original.y + (target.y - original.y) * easeProgress;
        positions[i * 3 + 2] =
          original.z + (target.z - original.z) * easeProgress;
      }

      geometry.attributes.position.needsUpdate = true;

      // Rotate slowly
      particles.rotation.y = time * 0.1;
      particles.rotation.x = Math.sin(time * 0.2) * 0.1;

      renderer.render(scene, camera);
    };

    // Handle window resize
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener("resize", handleResize);
    animate();

    // Cleanup
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", handleResize);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      renderer.dispose();
      material.dispose();
      geometry.dispose();
      if (containerRef.current && renderer.domElement.parentNode) {
        containerRef.current.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className='relative w-full h-screen'>
      <div ref={containerRef} className='absolute inset-0 w-full h-full' />
    </div>
  );
}
