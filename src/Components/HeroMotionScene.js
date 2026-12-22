import { useEffect, useRef } from "react";
import * as THREE from "three";
import { bendAt, createKatana, CURVATURE, fbm, KATANA } from "./katana/createKatana";
import styles from "../CSS-Files/HeroMotionScene.module.css";

const REST_TILT = -0.4;
const STRIKE_SECONDS = 2.3;
const WIND_UP = 0.72;
const INTRO_DELAY = 0.5;
const MAX_PIXEL_RATIO = 1.5;
// Resolution steps used when a device cannot keep the scene smooth.
const QUALITY_STEPS = [1, 0.75, 0.55];
const SLOW_FRAME_MS = 22;

const nextTask = () => new Promise((resolve) => { window.setTimeout(resolve, 0); });

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - (1 - t) ** 4;

// Wind up, cut edge-first, follow through, then settle back to rest.
const strikePose = (time) => {
  if (time < 0.62) {
    const t = easeInOut(Math.max(time, 0) / 0.62);
    return { swing: WIND_UP * t, roll: 0.5 * t, reach: -0.12 * t };
  }
  if (time < 0.86) {
    const t = easeOut((time - 0.62) / 0.24);
    return { swing: lerp(WIND_UP, -0.42, t), roll: lerp(0.5, -0.12, t), reach: lerp(-0.12, 0.2, t) };
  }
  const t = clamp01((time - 0.86) / (STRIKE_SECONDS - 0.86));
  const settle = (1 - easeInOut(t)) * Math.cos(t * 4.2);
  return { swing: -0.42 * settle, roll: -0.12 * settle, reach: 0.2 * settle };
};

// A photographic studio, baked into a reflection map: long softboxes in a dark room.
const createStudio = (renderer) => {
  const studio = new THREE.Scene();
  const disposables = [];
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(12, 32, 16),
    new THREE.MeshBasicMaterial({ color: 0x15151a, side: THREE.BackSide }),
  );
  studio.add(room);
  disposables.push(room.geometry, room.material);

  const softbox = (color, intensity, width, height, position) => {
    const geometry = new THREE.PlaneGeometry(width, height);
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    studio.add(mesh);
    disposables.push(geometry, material);
  };
  softbox(0xfff4e8, 3.4, 2.6, 11, [-6, 2, 5]);
  softbox(0xe6eeff, 2.2, 1.2, 10, [2.4, 3, 8]);
  softbox(0xffffff, 0.8, 6, 3, [0, -1, 9]);
  softbox(0xff2436, 7, 1.8, 9, [8, 0, 1.5]);
  softbox(0xdfe8ff, 5, 2, 9, [-5, 1, -7]);
  softbox(0xff3040, 3, 3, 7, [6, -2, -6]);
  softbox(0xffffff, 4, 7, 2, [0, 9, 1]);

  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(studio, 0.015);
  generator.dispose();
  disposables.forEach((item) => item.dispose());
  return target;
};

const createSprite = (size, sample) => {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const offset = (y * size + x) * 4;
      data.fill(255, offset, offset + 3);
      data[offset + 3] =
        clamp01(sample((x / (size - 1)) * 2 - 1, (y / (size - 1)) * 2 - 1)) * 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
};

// Heights on the sword that the hero's callouts point at: tip, blade and guard.
const TRACKED_HEIGHTS = [KATANA.tip * 0.955, KATANA.tip * 0.5, 0];

const startScene = async (mount, announce, reportPoints) => {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch (error) {
    mount.dataset.webgl = "unavailable";
    console.warn("WebGL is unavailable; showing the static hero artwork.", error);
    return undefined;
  }

  const reducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const basePixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  renderer.setPixelRatio(basePixelRatio);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  await nextTask();
  const studio = createStudio(renderer);
  scene.environment = studio.texture;

  const keyLight = new THREE.DirectionalLight(0xfff1e2, 1.9);
  keyLight.position.set(-3, 4, 5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  Object.assign(keyLight.shadow.camera, {
    left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 14,
  });
  keyLight.shadow.normalBias = 0.006;
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0xff2c3c, 3);
  rimLight.position.set(4, 0.5, -1.5);
  scene.add(rimLight);

  // rig places the sword; swing pivots at the grip; roll turns it on its own axis.
  const katana = await createKatana({
    anisotropy: Math.min(renderer.capabilities.getMaxAnisotropy(), 8),
    pause: nextTask,
  });
  const rig = new THREE.Group();
  const swing = new THREE.Group();
  const roll = new THREE.Group();
  katana.group.position.y = -KATANA.grip;
  roll.add(katana.group);
  swing.add(roll);
  rig.add(swing);
  scene.add(rig);
  const reachToCentre = (KATANA.tip + KATANA.pommel) / 2 - KATANA.grip;

  // The arc of displaced light left behind by the cut.
  const tipRadius = KATANA.tip - KATANA.grip;
  const arcUniforms = {
    uHead: { value: 0 },
    uTail: { value: 0 },
    uOpacity: { value: 0 },
    uRadius: { value: tipRadius },
  };
  const arc = new THREE.Mesh(
    new THREE.RingGeometry(0.7, tipRadius, 160, 1, 0, Math.PI),
    new THREE.ShaderMaterial({
      uniforms: arcUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 vPoint;
        void main() {
          vPoint = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform float uHead, uTail, uOpacity, uRadius;
        varying vec2 vPoint;
        void main() {
          float reach = length(vPoint);
          float radius = reach / uRadius;
          // Follow the curve of the blade so the trail leaves from its edge.
          float along_blade = reach + float(${KATANA.grip.toFixed(3)});
          float bow = ${CURVATURE.toFixed(4)} * along_blade * along_blade / reach;
          float angle = atan(vPoint.y, vPoint.x) - bow;
          float along = 1.0 - clamp((angle - uHead) / max(uTail - uHead, 0.001), 0.0, 1.0);
          float inside = step(uHead, angle);
          float lip = smoothstep(0.93, 0.992, radius) * smoothstep(1.0, 0.994, radius);
          float veil = smoothstep(0.35, 1.0, radius) * smoothstep(1.0, 0.97, radius);
          float streaks = 0.88 + 0.12 * sin(radius * 260.0 + angle * 3.0);
          float alpha = inside * along * along * (veil * veil * 0.3 * streaks + lip * 0.8) * uOpacity;
          vec3 color = mix(vec3(0.95, 0.12, 0.17), vec3(1.0, 0.94, 0.9), lip * along);
          gl_FragColor = vec4(color, alpha);
        }`,
    }),
  );
  arc.position.z = -0.03;
  arc.visible = false;
  rig.add(arc);

  // A small lens flare that fires as the travelling glint reaches the tip.
  const flareTexture = createSprite(128, (x, y) => {
    const distance = Math.hypot(x, y);
    const fade = Math.max(0, 1 - distance) ** 2;
    const spikes =
      Math.exp(-Math.abs(y) * 90) * fade + Math.exp(-Math.abs(x) * 110) * fade * 0.7;
    return spikes + Math.exp(-distance * distance * 160) + Math.exp(-distance * 11) * 0.22 * fade;
  });
  const flare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flareTexture,
      color: 0xfff1e8,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      opacity: 0,
    }),
  );
  const flareY = KATANA.tip * 0.955;
  flare.position.set(bendAt(flareY), flareY, 0);
  katana.group.add(flare);

  const mistTexture = createSprite(128, (x, y) => {
    const falloff = Math.max(0, 1 - Math.hypot(x, y)) ** 1.4;
    return falloff * Math.max(0, fbm(x * 3.2 + 9, y * 3.2 + 4) * 2 - 0.55);
  });
  const mist = [
    { color: 0x9b2a33, opacity: 0.2, scale: 5.2, x: 0.5, y: -0.4, z: -1.4, speed: 0.022 },
    { color: 0xb9aeb0, opacity: 0.09, scale: 4.4, x: -0.5, y: 0.3, z: -0.9, speed: -0.03 },
    { color: 0xc4b6b6, opacity: 0.07, scale: 3.4, x: 0.2, y: -0.9, z: 0.8, speed: 0.04 },
  ].map((layer) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(layer.scale, layer.scale),
      new THREE.MeshBasicMaterial({
        map: mistTexture,
        color: layer.color,
        transparent: true,
        opacity: layer.opacity,
        depthWrite: false,
      }),
    );
    scene.add(mesh);
    return { mesh, ...layer };
  });

  const emberTexture = createSprite(48, (x, y) => {
    const distance = Math.hypot(x, y);
    return Math.max(0, 1 - distance) ** 2.2 * 1.3;
  });
  const emberLayers = [
    { count: 70, size: 0.022, color: 0xd9cfc9, opacity: 0.42, rise: 0.035 },
    { count: 26, size: 0.042, color: 0xff4a35, opacity: 0.85, rise: 0.13 },
  ].map(({ count, size, color, opacity, rise }) => {
    const positions = new Float32Array(count * 3);
    const seeds = Array.from({ length: count }, (_, index) => {
      positions[index * 3] = (Math.random() - 0.5) * 5;
      positions[index * 3 + 1] = (Math.random() - 0.5) * 4.4;
      positions[index * 3 + 2] = (Math.random() - 0.5) * 3;
      return Math.random();
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        map: emberTexture,
        color,
        size,
        opacity,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    points.frustumCulled = false;
    scene.add(points);
    return { positions, seeds, geometry, rise };
  });

  const pointer = new THREE.Vector2();
  const lean = new THREE.Vector2();
  let elapsed = 0;
  let strikeTime = reducedMotion ? STRIKE_SECONDS : -INTRO_DELAY;
  let gust = 0;
  let wasCutting = false;
  let arcTail = 0;
  const mountSize = { width: 1, height: 1 };

  const onPointerMove = (event) => {
    pointer.set(
      (event.clientX / window.innerWidth) * 2 - 1,
      -((event.clientY / window.innerHeight) * 2 - 1),
    );
  };
  const onStrike = () => {
    if (strikeTime >= STRIKE_SECONDS) strikeTime = 0;
  };
  if (!reducedMotion) {
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    mount.addEventListener("click", onStrike);
  }

  // Reports where the tracked points appear, in thousandths of the scene's
  // shorter side, measured from its centre.
  const trackedPoint = new THREE.Vector3();
  const trackBlade = () => {
    const { width, height } = mountSize;
    const unit = 500 / Math.min(width, height);
    reportPoints(
      TRACKED_HEIGHTS.map((y) => {
        trackedPoint.set(bendAt(y), y, 0);
        katana.group.localToWorld(trackedPoint).project(camera);
        return [trackedPoint.x * width * unit, -trackedPoint.y * height * unit];
      }),
    );
  };

  const draw = (delta) => {
    elapsed += delta;
    const damping = 1 - Math.exp(-delta * 3.5);
    lean.lerp(pointer, damping);
    if (strikeTime <= 0 && strikeTime + delta > 0) announce("windUp");
    strikeTime = Math.min(strikeTime + delta, STRIKE_SECONDS);
    const pose = strikePose(strikeTime);
    const cutting = strikeTime > 0.62 && strikeTime < 0.86;
    if (cutting && !wasCutting) announce("cut");
    wasCutting = cutting;
    const scrolled = reducedMotion
      ? 0
      : clamp01(window.scrollY / Math.max(window.innerHeight, 1));

    const tilt = REST_TILT + Math.sin(elapsed * 0.45) * 0.018 + pose.swing - lean.x * 0.035;
    swing.rotation.z = tilt;
    swing.rotation.x = Math.sin(elapsed * 0.36) * 0.035 - lean.y * 0.09;
    roll.rotation.y =
      -0.22 + Math.sin(elapsed * 0.31) * 0.38 + lean.x * 0.3 + pose.roll + scrolled * 1.1;
    rig.position.set(
      Math.sin(REST_TILT) * reachToCentre + 0.1 + pose.reach,
      -Math.cos(REST_TILT) * reachToCentre + Math.sin(elapsed * 0.6) * 0.03,
      0,
    );

    // Drifting the studio around the sword makes reflections slide along the steel.
    scene.environmentRotation.y = Math.sin(elapsed * 0.23) * 0.42;
    scene.environmentRotation.x = Math.sin(elapsed * 0.17) * 0.16;

    const cycle = ((elapsed + 3.4) % 6.5) / 1.7;
    const travelling = cycle < 1.25;
    const sweep = easeInOut(Math.min(cycle, 1)) * 1.06 - 0.04;
    katana.glint.uSweep.value = sweep;
    katana.glint.uGlint.value = travelling && !reducedMotion ? clamp01(cycle * 5) : 0;
    const flash = travelling ? Math.exp(-(((sweep - 0.96) / 0.05) ** 2)) : 0;
    flare.material.opacity = reducedMotion ? 0 : flash * 0.9;
    flare.material.rotation = elapsed * 0.12;
    flare.scale.setScalar(0.35 + flash * 0.75);

    const bladeAngle = Math.PI / 2 + tilt;
    if (cutting) {
      arcTail = Math.PI / 2 + REST_TILT + WIND_UP;
      gust = 1;
    } else {
      arcTail = lerp(arcTail, bladeAngle, 1 - Math.exp(-delta * 3));
    }
    arcUniforms.uHead.value = bladeAngle - 0.01;
    arcUniforms.uTail.value = arcTail;
    arcUniforms.uOpacity.value = cutting ? 1 : clamp01(1 - (strikeTime - 0.86) / 0.65);
    arc.visible = strikeTime > 0.62 && strikeTime < 1.5;

    gust *= Math.exp(-delta * 1.8);
    mist.forEach(({ mesh, x, y, z, speed }, index) => {
      mesh.position.set(
        x + Math.sin(elapsed * 0.11 + index * 2) * 0.3 + gust * 0.12,
        y + Math.cos(elapsed * 0.09 + index) * 0.16,
        z,
      );
      mesh.rotation.z = elapsed * speed + index;
    });
    emberLayers.forEach(({ positions, seeds, geometry, rise }) => {
      seeds.forEach((seed, index) => {
        const i = index * 3;
        positions[i] +=
          delta * (Math.sin(elapsed * (0.4 + seed) + seed * 20) * 0.06 + gust * (0.5 + seed));
        positions[i + 1] += delta * (rise * (0.5 + seed) - gust * 0.3 * seed);
        if (positions[i] > 2.5) positions[i] -= 5;
        if (positions[i + 1] > 2.2) positions[i + 1] -= 4.4;
        if (positions[i + 1] < -2.2) positions[i + 1] += 4.4;
      });
      geometry.attributes.position.needsUpdate = true;
    });

    renderer.render(scene, camera);
    trackBlade();
  };

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = mount;
    if (!width || !height) return;
    Object.assign(mountSize, { width, height });
    camera.aspect = width / height;
    // Keep the full sword framed in both wide and narrow panels.
    camera.position.z = Math.max(8.1, 5.6 / camera.aspect);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    draw(0);
  };

  // Build the shaders off the main thread where the browser can, then reveal.
  await renderer.compileAsync(scene, camera);
  mount.appendChild(renderer.domElement);
  const resizeObserver =
    typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
  if (resizeObserver) resizeObserver.observe(mount);
  else window.addEventListener("resize", resize);
  resize();

  let frameId = null;
  let lastTime = null;
  let quality = 0;
  let qualitySettled = false;
  let previousAverage = Infinity;
  let sampledFrames = 0;
  let sampledTime = 0;
  const setQuality = (level) => {
    quality = level;
    renderer.setPixelRatio(basePixelRatio * QUALITY_STEPS[level]);
  };
  const watchFrameRate = (frameMs) => {
    // Long gaps are a hidden or throttled tab, not a slow device.
    if (qualitySettled || frameMs > 200) return;
    sampledFrames += 1;
    if (sampledFrames <= 15) return;
    sampledTime += frameMs;
    if (sampledFrames < 60) return;
    const average = sampledTime / 45;
    sampledFrames = 0;
    sampledTime = 0;
    if (average > previousAverage * 0.9) {
      // Fewer pixels did not help, so the limit is elsewhere (a 30 Hz screen or
      // battery saver, say). Go back to the sharp image.
      setQuality(0);
      qualitySettled = true;
    } else if (average > SLOW_FRAME_MS && quality < QUALITY_STEPS.length - 1) {
      previousAverage = average;
      setQuality(quality + 1);
    } else if (quality > 0) {
      qualitySettled = true;
    }
  };
  const loop = (time) => {
    if (lastTime !== null) watchFrameRate(time - lastTime);
    const delta = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;
    draw(delta);
    frameId = window.requestAnimationFrame(loop);
  };
  const start = () => {
    if (frameId !== null || reducedMotion) return;
    lastTime = null;
    frameId = window.requestAnimationFrame(loop);
  };
  const stop = () => {
    if (frameId !== null) window.cancelAnimationFrame(frameId);
    frameId = null;
  };
  const visibilityObserver =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(
          ([entry]) => (entry.isIntersecting ? start() : stop()),
          { threshold: 0.01 },
        )
      : null;
  if (visibilityObserver) visibilityObserver.observe(mount);
  else start();

  return () => {
    stop();
    resizeObserver?.disconnect();
    visibilityObserver?.disconnect();
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", onPointerMove);
    mount.removeEventListener("click", onStrike);
    katana.dispose();
    scene.traverse((object) => {
      object.geometry?.dispose();
      object.material?.dispose();
    });
    [flareTexture, mistTexture, emberTexture].forEach((texture) => texture.dispose());
    keyLight.dispose();
    studio.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
};

const HeroMotionScene = ({ onStrike, onTrack }) => {
  const mountRef = useRef(null);
  const onStrikeRef = useRef(onStrike);
  onStrikeRef.current = onStrike;
  const onTrackRef = useRef(onTrack);
  onTrackRef.current = onTrack;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;
    let unmounted = false;
    let cleanup;
    startScene(
      mount,
      (moment) => onStrikeRef.current?.(moment),
      (points) => onTrackRef.current?.(points),
    )
      .then((dispose) => {
        if (unmounted) dispose?.();
        else cleanup = dispose;
      })
      .catch((error) => {
        mount.dataset.webgl = "unavailable";
        console.warn("The hero scene could not start; showing the static artwork.", error);
      });
    return () => {
      unmounted = true;
      cleanup?.();
    };
  }, []);

  return <div ref={mountRef} className={styles.scene} aria-hidden="true" />;
};

export default HeroMotionScene;
