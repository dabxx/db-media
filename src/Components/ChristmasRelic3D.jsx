import { useEffect, useRef } from "react";
import * as THREE from "three";
import styles from "../CSS-Files/ChristmasPage.module.css";

function createStarRelic() {
  const shape = new THREE.Shape();

  for (let point = 0; point < 16; point += 1) {
    const angle = (point / 16) * Math.PI * 2 - Math.PI / 2;
    const radius = point % 2 === 0 ? 0.9 : 0.36;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (point === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.045,
    bevelThickness: 0.05,
    steps: 1,
  });
  geometry.center();

  const centerpiece = new THREE.Mesh(
    geometry,
    new THREE.MeshPhysicalMaterial({
      color: 0xb9c0c4,
      metalness: 0.78,
      roughness: 0.3,
      clearcoat: 0.82,
      clearcoatRoughness: 0.24,
    }),
  );
  const relic = new THREE.Group();
  centerpiece.rotation.set(0.24, 0.42, 0);
  relic.add(centerpiece);

  const orbitMaterial = new THREE.MeshBasicMaterial({
    color: 0xe7ebed,
    transparent: true,
    opacity: 0.42,
  });
  const orbit = new THREE.Mesh(
    new THREE.TorusGeometry(1.23, 0.009, 8, 128),
    orbitMaterial,
  );
  orbit.rotation.x = 0.7;
  orbit.rotation.y = 0.35;
  relic.add(orbit);

  const secondOrbit = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.006, 8, 128),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.25,
    }),
  );
  secondOrbit.rotation.x = -0.62;
  secondOrbit.rotation.y = -0.48;
  relic.add(secondOrbit);

  const beadGeometry = new THREE.SphereGeometry(0.035, 12, 12);
  const beadMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let index = 0; index < 3; index += 1) {
    const angle = (index / 3) * Math.PI * 2;
    const bead = new THREE.Mesh(beadGeometry, beadMaterial);
    bead.position.set(Math.cos(angle) * 1.48, Math.sin(angle) * 1.48, 0);
    relic.add(bead);
  }

  return relic;
}

function createWoodTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("A 2D canvas context is required to texture the wooden cross.");
  }

  const base = context.createLinearGradient(0, 0, canvas.width, 0);
  base.addColorStop(0, "#342116");
  base.addColorStop(0.18, "#765236");
  base.addColorStop(0.36, "#49301f");
  base.addColorStop(0.62, "#89613e");
  base.addColorStop(0.83, "#503421");
  base.addColorStop(1, "#2c1c13");
  context.fillStyle = base;
  context.fillRect(0, 0, canvas.width, canvas.height);

  const glaze = context.createLinearGradient(0, 0, 0, canvas.height);
  glaze.addColorStop(0, "rgba(227, 181, 125, 0.18)");
  glaze.addColorStop(0.48, "rgba(32, 18, 11, 0.08)");
  glaze.addColorStop(1, "rgba(16, 10, 7, 0.32)");
  context.fillStyle = glaze;
  context.fillRect(0, 0, canvas.width, canvas.height);

  for (let line = 0; line < 360; line += 1) {
    const seed = line + 1;
    const x = (seed * 83.173) % canvas.width;
    const bend = Math.sin(seed * 4.71) * 18;
    context.beginPath();
    context.moveTo(x, 0);
    context.bezierCurveTo(
      x + bend,
      canvas.height * 0.28,
      x - bend * 0.7,
      canvas.height * 0.68,
      x + Math.sin(seed * 2.19) * 12,
      canvas.height,
    );
    context.strokeStyle =
      seed % 4 === 0
        ? "rgba(226, 179, 120, 0.24)"
        : "rgba(24, 13, 8, 0.3)";
    context.lineWidth = seed % 9 === 0 ? 3 : 1;
    context.stroke();
  }

  [
    [246, 276, 1],
    [734, 702, -1],
    [516, 486, 1],
  ].forEach(([x, y, direction]) => {
    for (let ring = 0; ring < 8; ring += 1) {
      context.beginPath();
      context.ellipse(
        x + ring * direction * 1.3,
        y,
        25 + ring * 10,
        30 + ring * 15,
        direction * 0.08,
        0,
        Math.PI * 2,
      );
      context.strokeStyle =
        ring % 2 === 0
          ? "rgba(28, 15, 9, 0.62)"
          : "rgba(216, 164, 107, 0.3)";
      context.lineWidth = ring % 3 === 0 ? 2 : 1;
      context.stroke();
    }
    context.beginPath();
    context.ellipse(x, y, 4, 8, 0, 0, Math.PI * 2);
    context.fillStyle = "rgba(29, 15, 8, 0.58)";
    context.fill();
  });

  for (let crack = 0; crack < 22; crack += 1) {
    const x = (crack * 131.7 + 34) % canvas.width;
    const y = (crack * 227.3 + 80) % canvas.height;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + Math.sin(crack) * 3, y + 60 + (crack % 5) * 30);
    context.strokeStyle = "rgba(21, 12, 8, 0.42)";
    context.lineWidth = 1;
    context.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function createTimber(width, height, depth, material) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2 + 0.01, -height / 2);
  shape.lineTo(width / 2 - 0.025, -height / 2 + 0.012);
  shape.lineTo(width / 2, -height / 2 + 0.04);
  shape.lineTo(width / 2 - 0.012, height / 2 - 0.035);
  shape.lineTo(width / 2 - 0.04, height / 2);
  shape.lineTo(-width / 2 + 0.02, height / 2 - 0.012);
  shape.lineTo(-width / 2, height / 2 - 0.045);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.025,
    bevelThickness: 0.035,
    steps: 1,
  });
  geometry.center();
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox;
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const geometryWidth = bounds.max.x - bounds.min.x;
  const geometryHeight = bounds.max.y - bounds.min.y;
  for (let vertex = 0; vertex < position.count; vertex += 1) {
    uv.setXY(
      vertex,
      (position.getX(vertex) - bounds.min.x) / geometryWidth,
      (position.getY(vertex) - bounds.min.y) / geometryHeight,
    );
  }
  uv.needsUpdate = true;
  return new THREE.Mesh(geometry, material);
}

function createWoodenCross(textures) {
  const verticalTexture = createWoodTexture();
  const horizontalTexture = verticalTexture.clone();
  horizontalTexture.center.set(0.5, 0.5);
  horizontalTexture.rotation = Math.PI / 2;
  horizontalTexture.needsUpdate = true;
  textures.push(verticalTexture, horizontalTexture);

  const makeMaterial = (map) =>
    new THREE.MeshStandardMaterial({
      map,
      bumpMap: map,
      bumpScale: 0.035,
      roughness: 0.88,
      metalness: 0,
    });
  const relic = new THREE.Group();
  const verticalBeam = createTimber(
    0.36,
    2.58,
    0.28,
    makeMaterial(verticalTexture),
  );
  const crossBeam = createTimber(
    1.72,
    0.31,
    0.34,
    makeMaterial(horizontalTexture),
  );
  crossBeam.position.set(0, 0.43, 0.09);
  relic.add(verticalBeam, crossBeam);
  return relic;
}

function createRelic(variant, textures) {
  return variant === "cross" ? createWoodenCross(textures) : createStarRelic();
}

function ChristmasRelic3D({ variant, className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (
      !canvas ||
      (typeof window.WebGLRenderingContext === "undefined" &&
        typeof window.WebGL2RenderingContext === "undefined")
    ) {
      return undefined;
    }

    const context = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    if (!context) return undefined;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      context,
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 20);
    camera.position.z = 5.7;
    const isWoodenCross = variant === "cross";
    scene.add(
      new THREE.HemisphereLight(
        isWoodenCross ? 0xffead3 : 0xe8edf0,
        isWoodenCross ? 0x21150e : 0x141414,
        isWoodenCross ? 2 : 1.7,
      ),
    );

    const keyLight = new THREE.DirectionalLight(
      isWoodenCross ? 0xffdfbd : 0xffffff,
      isWoodenCross ? 3.5 : 3.2,
    );
    keyLight.position.set(2, 3, 4);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(
      isWoodenCross ? 0xd8a56f : 0xc5d4e0,
      isWoodenCross ? 8 : 12,
      9,
      2,
    );
    rimLight.position.set(-2, 1.5, -1);
    scene.add(rimLight);

    const textures = [];
    const relic = createRelic(variant, textures);
    scene.add(relic);

    let dust = null;
    if (!isWoodenCross) {
      const dustPositions = new Float32Array(270);
      for (let index = 0; index < dustPositions.length; index += 3) {
        const seed = index + 1;
        dustPositions[index] = Math.sin(seed * 12.9898) * 2.3;
        dustPositions[index + 1] = Math.cos(seed * 7.233) * 1.8;
        dustPositions[index + 2] = Math.sin(seed * 4.117) * 1.5 - 0.5;
      }
      const dustGeometry = new THREE.BufferGeometry();
      dustGeometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(dustPositions, 3),
      );
      dust = new THREE.Points(
        dustGeometry,
        new THREE.PointsMaterial({
          color: 0xe8edf0,
          size: 0.018,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        }),
      );
      scene.add(dust);
    }

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = false;
    let frameId = null;

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const width = Math.max(1, bounds.width);
      const height = Math.max(1, bounds.height);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (!visible || reducedMotion) renderer.render(scene, camera);
    };

    const renderFrame = (time) => {
      frameId = null;
      if (!visible || document.hidden) return;

      if (!reducedMotion) {
        const seconds = time * 0.001;
        relic.rotation.y =
          (isWoodenCross ? 0.08 : 0.42) +
          Math.sin(seconds * 0.24) * (isWoodenCross ? 0.1 : 0.2);
        relic.rotation.x =
          Math.sin(seconds * 0.18) * (isWoodenCross ? 0.035 : 0.08);
        if (dust) dust.rotation.y = seconds * 0.025;
      }
      renderer.render(scene, camera);
      if (!reducedMotion) frameId = window.requestAnimationFrame(renderFrame);
    };

    const setVisible = (nextVisible) => {
      visible = nextVisible;
      if (!visible && frameId !== null) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }
      if (visible && frameId === null) {
        if (reducedMotion) renderer.render(scene, camera);
        else frameId = window.requestAnimationFrame(renderFrame);
      }
    };

    resize();
    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(resize);
    resizeObserver?.observe(canvas);

    const intersectionObserver =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            (entries) => setVisible(entries.some((entry) => entry.isIntersecting)),
            { threshold: 0.05 },
          );
    if (intersectionObserver) intersectionObserver.observe(canvas);
    else setVisible(true);

    const handleVisibilityChange = () => setVisible(visible);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("resize", resize);

    return () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("resize", resize);
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      textures.forEach((texture) => texture.dispose());
      renderer.dispose();
    };
  }, [variant]);

  return (
    <div
      className={`${styles.relicStage} ${className}`}
      data-3d-relic={variant}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} />
    </div>
  );
}

export default ChristmasRelic3D;
