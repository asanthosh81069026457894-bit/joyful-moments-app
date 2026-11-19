import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function MoraOrb({ active, speaking }: { active: boolean; speaking: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const motion = useRef({ active, speaking });
  useEffect(() => { motion.current = { active, speaking }; }, [active, speaking]);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0, 0);
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 30);
    camera.position.z = 5.5;
    const css = getComputedStyle(document.documentElement);
    const resolveColor = (token: string) => {
      const probe = document.createElement("span");
      probe.style.color = css.getPropertyValue(token).trim();
      document.body.appendChild(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      const context = document.createElement("canvas").getContext("2d");
      if (!context) return new THREE.Color(0.3, 0.3, 1);
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      const data = context.getImageData(0, 0, 1, 1).data;
      return new THREE.Color((data[0] ?? 0) / 255, (data[1] ?? 0) / 255, (data[2] ?? 0) / 255);
    };
    const uniforms = {
      time: { value: 0 }, energy: { value: 0.2 },
      blue: { value: resolveColor("--orb-blue") },
      lightBlue: { value: resolveColor("--orb-light") },
      deepBlue: { value: resolveColor("--orb-deep") },
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `uniform float time; uniform float energy; varying vec3 vNormal; varying vec3 vPosition;
        void main() {
          vec3 p = position;
          float latitude = asin(clamp(normalize(p).y,-1.0,1.0));
          float rings = sin(latitude * 19.0 + time * 1.5 + p.x * 1.3) * 0.07;
          float wave = sin(p.y * 6.0 + time * 2.0) * sin(p.x * 3.0 - time) * energy * 0.06;
          p += normal * (rings + wave);
          p.x += sin(p.y * 3.0 + time * 1.3) * 0.04 * energy;
          vNormal = normalize(normalMatrix * normal); vPosition = p;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0);
        }`,
      fragmentShader: `uniform vec3 blue; uniform vec3 lightBlue; uniform vec3 deepBlue; uniform float time;
        varying vec3 vNormal; varying vec3 vPosition;
        void main(){
          float latitude=asin(clamp(normalize(vPosition).y,-1.0,1.0));
          float band=sin(latitude*19.0+time*1.5+vPosition.x*1.3);
          float light=pow(max(dot(normalize(vNormal),normalize(vec3(-0.4,1.0,1.6))),0.0),1.3);
          vec3 color=mix(deepBlue,blue,light);
          color=mix(color,lightBlue,clamp((band*0.5+0.5)*0.55+max(vPosition.y,0.0)*0.2,0.0,0.8));
          float rim=pow(1.0-max(vNormal.z,0.0),3.0);
          color=mix(color,lightBlue,rim*0.45);
          gl_FragColor=vec4(color,1.0);
        }`,
    });
    const geometry = new THREE.SphereGeometry(1, 128, 128);
    const orb = new THREE.Mesh(geometry, material);
    orb.rotation.z = -0.18;
    scene.add(orb);
    const resize = () => {
      const { width, height } = element.getBoundingClientRect();
      renderer.setSize(width, height); camera.aspect = width / Math.max(height, 1); camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize); observer.observe(element); resize();
    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      const t = reduced ? 0 : clock.getElapsedTime();
      const energy = motion.current.speaking ? 1.4 : motion.current.active ? 0.8 : 0.25;
      uniforms.time.value = t;
      uniforms.energy.value += (energy - uniforms.energy.value) * 0.04;
      orb.rotation.y = t * 0.16;
      orb.rotation.z = -0.18 + Math.sin(t * 0.65) * 0.1;
      orb.position.y = Math.sin(t * 1.1) * 0.025;
      orb.scale.setScalar(1 + Math.sin(t * 2.2) * 0.025 * energy);
      renderer.render(scene, camera);
    });
    return () => { observer.disconnect(); renderer.setAnimationLoop(null); geometry.dispose(); material.dispose(); renderer.dispose(); renderer.domElement.remove(); };
  }, []);
  return <div ref={host} className="orb-canvas" aria-label="Animated light orange Mora sphere" role="img" />;
}