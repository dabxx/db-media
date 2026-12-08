import { useEffect, useRef } from "react";
import * as THREE from "three";
import styles from "../CSS-Files/HeroMotionScene.module.css";

const HeroMotionScene = () => {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch (error) {
      mount.dataset.webgl = "unavailable";
      console.warn("WebGL is unavailable; showing the static hero artwork.", error);
      return undefined;
    }

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const reflectionCanvas = document.createElement("canvas");
    reflectionCanvas.width = 512;
    reflectionCanvas.height = 256;
    const reflectionContext = reflectionCanvas.getContext("2d");
    if (!reflectionContext) {
      mount.dataset.webgl = "unavailable";
      console.warn("Canvas textures are unavailable; showing the static hero artwork.");
      renderer.dispose();
      renderer.domElement.remove();
      return undefined;
    }
    const reflectionGradient = reflectionContext.createLinearGradient(0, 0, 0, 256);
    reflectionGradient.addColorStop(0, "#363236");
    reflectionGradient.addColorStop(0.42, "#101014");
    reflectionGradient.addColorStop(1, "#050507");
    reflectionContext.fillStyle = reflectionGradient;
    reflectionContext.fillRect(0, 0, 512, 256);
    [
      { x: 54, width: 28, color: "rgba(255, 248, 239, 0.86)" },
      { x: 98, width: 7, color: "rgba(255, 255, 255, 0.42)" },
      { x: 198, width: 56, color: "rgba(177, 174, 181, 0.58)" },
      { x: 211, width: 30, color: "rgba(255, 255, 255, 0.7)" },
      { x: 346, width: 14, color: "rgba(226, 37, 50, 0.72)" },
      { x: 424, width: 38, color: "rgba(255, 255, 255, 0.32)" },
    ].forEach(({ x, width, color }) => {
      const reflection = reflectionContext.createLinearGradient(x, 0, x + width, 0);
      reflection.addColorStop(0, "transparent");
      reflection.addColorStop(0.5, color);
      reflection.addColorStop(1, "transparent");
      reflectionContext.fillStyle = reflection;
      reflectionContext.fillRect(x, 20, width, 216);
    });
    const reflectionTexture = new THREE.CanvasTexture(reflectionCanvas);
    reflectionTexture.mapping = THREE.EquirectangularReflectionMapping;
    reflectionTexture.colorSpace = THREE.SRGBColorSpace;
    scene.environment = reflectionTexture;

    const gripCanvas = document.createElement("canvas");
    gripCanvas.width = 256;
    gripCanvas.height = 256;
    const gripContext = gripCanvas.getContext("2d");
    if (!gripContext) {
      mount.dataset.webgl = "unavailable";
      console.warn("Canvas textures are unavailable; showing the static hero artwork.");
      reflectionTexture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      return undefined;
    }
    gripContext.fillStyle = "#191516";
    gripContext.fillRect(0, 0, 256, 256);
    gripContext.strokeStyle = "#625153";
    gripContext.lineWidth = 14;
    for (let offset = -256; offset < 512; offset += 64) {
      gripContext.beginPath();
      gripContext.moveTo(offset, 0);
      gripContext.lineTo(offset + 256, 256);
      gripContext.stroke();
    }
    gripContext.strokeStyle = "#09090a";
    gripContext.lineWidth = 10;
    for (let offset = -256; offset < 512; offset += 64) {
      gripContext.beginPath();
      gripContext.moveTo(offset, 0);
      gripContext.lineTo(offset - 256, 256);
      gripContext.stroke();
    }
    const gripTexture = new THREE.CanvasTexture(gripCanvas);
    gripTexture.colorSpace = THREE.SRGBColorSpace;
    gripTexture.wrapS = THREE.RepeatWrapping;
    gripTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 30);
    camera.position.set(0, 0, 4.8);

    scene.add(new THREE.HemisphereLight(0xf4f0ea, 0x24080c, 1.8));
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
    keyLight.position.set(-3, 4, 5);
    scene.add(keyLight);
    const spiritLight = new THREE.PointLight(0xf02d3a, 3.6, 8);
    spiritLight.position.set(2.4, 0.8, 2.2);
    scene.add(spiritLight);
    const edgeLight = new THREE.PointLight(0xffe7d9, 2.1, 7);
    edgeLight.position.set(-2, -1.5, 1.2);
    scene.add(edgeLight);

    const sculpture = new THREE.Group();
    scene.add(sculpture);

    const blade = new THREE.Group();
    sculpture.add(blade);

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.085, 0);
    bladeShape.quadraticCurveTo(-0.105, 0.18, -0.078, 0.4);
    bladeShape.quadraticCurveTo(-0.036, 1.1, 0.014, 1.56);
    bladeShape.quadraticCurveTo(0.032, 1.73, 0.075, 1.9);
    bladeShape.quadraticCurveTo(0.124, 1.68, 0.105, 1.46);
    bladeShape.lineTo(0.064, 0.22);
    bladeShape.quadraticCurveTo(0.058, 0.04, 0.05, 0);
    bladeShape.closePath();

    const bladeGeometry = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.022,
      bevelThickness: 0.02,
    });
    const bladeBody = new THREE.Mesh(
      bladeGeometry,
      new THREE.MeshPhysicalMaterial({
        color: 0xe2e1de,
        metalness: 0.94,
        roughness: 0.16,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.45,
      }),
    );
    bladeBody.position.y = 0.04;
    blade.add(bladeBody);

    const bladeEdge = new THREE.Mesh(
      new THREE.BoxGeometry(0.009, 1.48, 0.009),
      new THREE.MeshPhysicalMaterial({
        color: 0xf8f5ee,
        metalness: 0.96,
        roughness: 0.11,
        envMapIntensity: 1.6,
      }),
    );
    bladeEdge.position.set(0.082, 0.82, 0.075);
    blade.add(bladeEdge);

    const hamonPoints = [];
    for (let index = 0; index <= 36; index += 1) {
      const progress = index / 36;
      const wave = Math.sin(progress * Math.PI * 12) * 0.012;
      hamonPoints.push(
        new THREE.Vector3(
          -0.039 + progress * 0.014 + wave,
          0.16 + progress * 1.46,
          0.078,
        ),
      );
    }
    const hamon = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hamonPoints), 96, 0.006, 6, false),
      new THREE.MeshBasicMaterial({
        color: 0xf3eeea,
        transparent: true,
        opacity: 0.72,
      }),
    );
    blade.add(hamon);

    const spine = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 1.43, 0.012),
      new THREE.MeshPhysicalMaterial({
        color: 0x77777b,
        metalness: 0.91,
        roughness: 0.24,
        envMapIntensity: 1.2,
      }),
    );
    spine.position.set(0.005, 0.82, 0.074);
    blade.add(spine);

    const guard = new THREE.Mesh(
      new THREE.TorusGeometry(0.205, 0.035, 12, 64),
      new THREE.MeshPhysicalMaterial({
        color: 0x7d6851,
        metalness: 0.78,
        roughness: 0.26,
        clearcoat: 1,
        envMapIntensity: 1.1,
      }),
    );
    guard.position.set(0, 0.02, 0.025);
    guard.scale.y = 0.78;
    blade.add(guard);

    const guardDetail = new THREE.Mesh(
      new THREE.TorusGeometry(0.155, 0.009, 8, 64),
      new THREE.MeshStandardMaterial({
        color: 0xc2a47d,
        metalness: 0.82,
        roughness: 0.28,
      }),
    );
    guardDetail.position.set(0, 0.02, 0.026);
    guardDetail.scale.y = 0.78;
    blade.add(guardDetail);

    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.054, 0.07, 0.62, 24),
      new THREE.MeshStandardMaterial({
        map: gripTexture,
        color: 0xe2d4d0,
        roughness: 0.78,
        metalness: 0.04,
      }),
    );
    grip.position.y = -0.34;
    blade.add(grip);

    const collarMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x9d8468,
      metalness: 0.35,
      roughness: 0.3,
      clearcoat: 0.7,
    });
    [0.075, -0.025, -0.62].forEach((positionY) => {
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.074, 0.074, 0.035, 24),
        collarMaterial,
      );
      collar.position.y = positionY;
      blade.add(collar);
    });

    const pommel = new THREE.Mesh(
      new THREE.SphereGeometry(0.074, 24, 18),
      new THREE.MeshPhysicalMaterial({
        color: 0x7d6851,
        metalness: 0.78,
        roughness: 0.24,
        clearcoat: 0.8,
      }),
    );
    pommel.position.y = -0.71;
    blade.add(pommel);

    const rings = [
      new THREE.Mesh(
        new THREE.TorusGeometry(1.17, 0.009, 8, 128),
        new THREE.MeshBasicMaterial({
          color: 0xf12c3a,
          transparent: true,
          opacity: 0.64,
        }),
      ),
      new THREE.Mesh(
        new THREE.TorusGeometry(1.02, 0.009, 8, 128),
        new THREE.MeshBasicMaterial({
          color: 0xf3eee8,
          transparent: true,
          opacity: 0.42,
        }),
      ),
    ];
    rings[0].rotation.set(1.03, 0, -0.3);
    rings[1].rotation.set(0.48, 0.6, 0.7);
    rings.forEach((ring) => sculpture.add(ring));

    const satelliteMaterial = new THREE.MeshBasicMaterial({ color: 0xf12c3a });
    const satellites = Array.from({ length: 3 }, (_, index) => {
      const satellite = new THREE.Mesh(
        new THREE.OctahedronGeometry(index === 1 ? 0.065 : 0.045, 0),
        satelliteMaterial,
      );
      sculpture.add(satellite);
      return satellite;
    });

    const particleCount = 110;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let index = 0; index < particleCount; index += 1) {
      particlePositions[index * 3] = (Math.random() - 0.5) * 4.6;
      particlePositions[index * 3 + 1] = (Math.random() - 0.5) * 4.2;
      particlePositions[index * 3 + 2] = (Math.random() - 0.5) * 2.5;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(particlePositions, 3),
    );
    const particles = new THREE.Points(
      particleGeometry,
      new THREE.PointsMaterial({
        color: 0xf3eee8,
        size: 0.012,
        transparent: true,
        opacity: 0.62,
        sizeAttenuation: true,
      }),
    );
    scene.add(particles);

    const pointer = new THREE.Vector2();
    const onPointerMove = (event) => {
      const bounds = mount.getBoundingClientRect();
      pointer.set(
        ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
        -(((event.clientY - bounds.top) / bounds.height) * 2 - 1),
      );
    };
    const onPointerLeave = () => pointer.set(0, 0);
    mount.addEventListener("pointermove", onPointerMove, { passive: true });
    mount.addEventListener("pointerleave", onPointerLeave);

    const resize = () => {
      const { width, height } = mount.getBoundingClientRect();
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.position.z = width < 360 ? 5.4 : 4.8;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderer.render(scene, camera);
    };
    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    if (resizeObserver) resizeObserver.observe(mount);
    else window.addEventListener("resize", resize);
    resize();

    let frameId = null;
    let isInView = true;
    const render = (time = 0) => {
      frameId = null;
      const seconds = time * 0.001;
      sculpture.rotation.y = seconds * 0.18 + pointer.x * 0.16;
      sculpture.rotation.x = Math.sin(seconds * 0.28) * 0.09 + pointer.y * 0.1;
      blade.rotation.z = Math.sin(seconds * 0.42) * 0.13 + pointer.y * 0.08;
      blade.rotation.x = Math.cos(seconds * 0.3) * 0.08 - pointer.x * 0.08;
      blade.rotation.y = Math.sin(seconds * 0.35) * 0.18 + pointer.x * 0.12;
      rings[0].rotation.z = -0.3 + seconds * 0.12;
      rings[1].rotation.x = 0.48 + Math.sin(seconds * 0.22) * 0.08;
      satellites.forEach((satellite, index) => {
        const angle = seconds * (0.32 + index * 0.04) + (index * Math.PI * 2) / 3;
        satellite.position.set(
          Math.cos(angle) * (1.35 + index * 0.08),
          Math.sin(angle * 0.82) * 0.48,
          Math.sin(angle) * 0.42,
        );
        satellite.rotation.set(angle, angle * 0.7, -angle * 0.4);
      });
      particles.rotation.y = -seconds * 0.025;
      renderer.render(scene, camera);
      if (isInView && !reducedMotion) {
        frameId = window.requestAnimationFrame(render);
      }
    };
    const visibilityObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => {
            isInView = entry.isIntersecting;
            if (!isInView && frameId !== null) {
              window.cancelAnimationFrame(frameId);
              frameId = null;
            } else if (isInView && frameId === null && !reducedMotion) {
              frameId = window.requestAnimationFrame(render);
            }
          }, { threshold: 0.01 })
        : null;
    visibilityObserver?.observe(mount);
    render();

    return () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      visibilityObserver?.disconnect();
      window.removeEventListener("resize", resize);
      mount.removeEventListener("pointermove", onPointerMove);
      mount.removeEventListener("pointerleave", onPointerLeave);
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      reflectionTexture.dispose();
      gripTexture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={mountRef} className={styles.scene} aria-hidden="true" />;
};

export default HeroMotionScene;
