import * as THREE from "three";
import { bendAt, createKatana, KATANA } from "../katana/createKatana";
import { createStudio } from "../katana/createStudio";
import { traceLogoHalf } from "./logoShape";
import {
  CUT_ANGLE,
  lerp,
  smooth,
  span,
  stageAt,
  swordPose,
  TIMING,
  UNCOVER_AT,
} from "./timeline";
import {
  BACKDROP_FRAGMENT,
  BLOOM_DOWN_FRAGMENT,
  BLOOM_UP_FRAGMENT,
  COMPOSE_FRAGMENT,
  DUST_FRAGMENT,
  DUST_VERTEX,
  FINISH_FRAGMENT,
  RAYS_FRAGMENT,
  SCREEN_VERTEX,
  SPARK_FRAGMENT,
  SPARK_VERTEX,
  TRAIL_FRAGMENT,
  TRAIL_VERTEX,
} from "./shaders";

const FIELD_OF_VIEW = 30;
const CAMERA_Z = 10;
const HALF_HEIGHT = CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
const SWORD_Z = 1.4;
const SWORD_PLANE = (CAMERA_Z - SWORD_Z) / CAMERA_Z;
// Where along the blade the cut is made.
const CONTACT = KATANA.tip * 0.7;
const MAX_PIXEL_RATIO = 1.5;
const QUALITY_STEPS = [1, 0.75, 0.55];
const SLOW_FRAME_MS = 24;
const REWIND_SPEED = 1.3;
const BLOOM_LEVELS = 6;
const TRAIL_STEPS = 44;
const TRAIL_SECONDS = 0.085;
const SPARKS = 70;

const DIRECTION = new THREE.Vector2(Math.cos(CUT_ANGLE), Math.sin(CUT_ANGLE));
const NORMAL = new THREE.Vector2(-DIRECTION.y, DIRECTION.x);
const TOWARD_VIEWER = new THREE.Vector3(0, 0, 1);

// Yields to the browser without the 4ms floor that chained timeouts have.
const nextTask = () =>
  new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });

// Repeatable randomness, so every visit gets the same well-composed burst.
const createRandom = (seed) => {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
};

// Adds light without adding coverage, so it glows over the page in the gap.
const LIGHT_ONLY = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
};

const createLogo = () => {
  const group = new THREE.Group();
  const uniforms = { uScan: { value: -2 }, uCharge: { value: 0 } };
  const half = (mirror, settings, glow) => {
    const geometry = new THREE.ExtrudeGeometry(traceLogoHalf(new THREE.Shape(), mirror), {
      depth: 0.035,
      bevelEnabled: true,
      bevelSize: 0.004,
      bevelOffset: -0.004,
      bevelThickness: 0.004,
      bevelSegments: 3,
      curveSegments: 20,
    });
    geometry.translate(0, 0, -0.0175);
    const material = new THREE.MeshStandardMaterial({ metalness: 0.2, roughness: 0.6, envMapIntensity: 0.5, ...settings });
    // A soft sheen drifts across at rest; the line only heats up with the charge.
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms, { uGlow: { value: new THREE.Color(glow) } });
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vMark;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMark = position;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying vec3 vMark;\nuniform float uScan, uCharge;\nuniform vec3 uGlow;",
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          float scan = vMark.x + vMark.y * 0.55 - uScan;
          totalEmissiveRadiance += vec3(1.0, 0.9, 0.86)
            * exp(-pow(scan / 0.14, 2.0)) * 0.12;
          float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0);
          totalEmissiveRadiance += uGlow * (rim * uCharge * 4.0 + uCharge * uCharge * 0.10);`,
        );
    };
    const mesh = new THREE.Mesh(geometry, material);
    group.add(mesh);
  };
  half(1, { color: 0xe0202f }, 0xff2a22);
  half(-1, { color: 0xf3f0ed }, 0xff5a44);
  return { group, uniforms };
};

const createDust = (random) => {
  const count = 420;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    positions.set([(random() - 0.5) * 13, (random() - 0.5) * 7, (random() - 0.5) * 7], i * 3);
    seeds[i] = random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  const uniforms = { uClock: { value: 0 }, uCharge: { value: 0 }, uScale: { value: 1 } };
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      ...LIGHT_ONLY, uniforms, vertexShader: DUST_VERTEX, fragmentShader: DUST_FRAGMENT,
    }),
  );
  points.frustumCulled = false;
  return { points, uniforms };
};

const createSparks = (random) => {
  const quad = new THREE.PlaneGeometry(2, 2);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute("position", quad.attributes.position);
  const origins = new Float32Array(SPARKS * 3);
  const velocities = new Float32Array(SPARKS * 3);
  const lives = new Float32Array(SPARKS * 4);
  // `reach` sets how far along the screen the cut runs, so this is re-laid on resize.
  const [slashStart, slashEnd] = TIMING.slash;
  const recipes = Array.from({ length: SPARKS }, () => ({
    place: random() * 2 - 1,
    late: random() < 0.3,
    side: random() < 0.5 ? -1 : 1,
    spread: random(),
    speed: random(),
    depth: random(),
    life: random(),
    size: random(),
    seed: random(),
  }));
  const lay = (reach) => {
    recipes.forEach((item, i) => {
      const along = item.place * reach;
      origins.set([DIRECTION.x * along, DIRECTION.y * along, 0.2], i * 3);
      // Thrown off the edge: forward along the stroke, and out to either side.
      const speed = (item.late ? 1.2 : 2.5) + item.speed ** 3 * (item.late ? 5 : 15);
      const out = item.side * (0.12 + item.spread * 0.75);
      const forward = item.late ? (item.depth - 0.5) * 0.8 : -(1 - item.spread * 0.6);
      velocities.set([
        (DIRECTION.x * forward + NORMAL.x * out) * speed,
        (DIRECTION.y * forward + NORMAL.y * out) * speed + 0.5,
        (item.depth - 0.25) * speed * 0.55,
      ], i * 3);
      const birth = item.late
        ? TIMING.part - 0.05 + item.life * 0.45
        : lerp(slashStart, slashEnd, (1 - item.place) / 2);
      lives.set([birth, 0.35 + item.life * (item.late ? 0.65 : 1.1), 0.008 + item.size ** 3 * 0.022, item.seed], i * 4);
    });
    ["aOrigin", "aVelocity", "aLife"].forEach((name) => {
      geometry.attributes[name].needsUpdate = true;
    });
  };
  geometry.setAttribute("aOrigin", new THREE.InstancedBufferAttribute(origins, 3));
  geometry.setAttribute("aVelocity", new THREE.InstancedBufferAttribute(velocities, 3));
  geometry.setAttribute("aLife", new THREE.InstancedBufferAttribute(lives, 4));
  const uniforms = { uTime: { value: 0 } };
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      ...LIGHT_ONLY, side: THREE.DoubleSide, uniforms, vertexShader: SPARK_VERTEX, fragmentShader: SPARK_FRAGMENT,
    }),
  );
  mesh.frustumCulled = false;
  return { mesh, uniforms, lay };
};

const createTrail = () => {
  const positions = new Float32Array(TRAIL_STEPS * 2 * 3);
  const trail = new Float32Array(TRAIL_STEPS * 2 * 2);
  const indices = [];
  for (let i = 0; i < TRAIL_STEPS; i += 1) {
    const age = i / (TRAIL_STEPS - 1);
    trail.set([age, 0, age, 1], i * 4);
    if (i < TRAIL_STEPS - 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aTrail", new THREE.BufferAttribute(trail, 2));
  geometry.setIndex(indices);
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      ...LIGHT_ONLY, side: THREE.DoubleSide, vertexShader: TRAIL_VERTEX, fragmentShader: TRAIL_FRAGMENT,
    }),
  );
  mesh.frustumCulled = false;
  return { mesh, positions, geometry };
};

/**
 * Builds the intro. `onCover(covered)` fires as the clock passes the cut in
 * either direction; `onFinish(open)` fires when a playthrough completes.
 */
export const createIntroScene = async (mount, { onCover, onFinish }) => {
  // Throws when WebGL is unavailable; the caller then keeps the flat logo.
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "high-performance" });
  const basePixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  renderer.autoClear = false;
  renderer.setClearColor(0x000000, 0);
  const random = createRandom(7);

  await nextTask();
  const studio = createStudio(renderer);
  await nextTask();

  // ---- The page that gets cut: smoke, dust and the logo ----
  const world = new THREE.Scene();
  world.environment = studio.texture;
  const worldCamera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 60);
  const backdropUniforms = {
    uClock: { value: 0 }, uCharge: { value: 0 }, uAspect: { value: 1 },
  };
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: backdropUniforms,
      vertexShader: SCREEN_VERTEX,
      fragmentShader: BACKDROP_FRAGMENT,
      depthTest: false,
      depthWrite: false,
    }),
  );
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -1;
  const logo = createLogo();
  const dust = createDust(random);
  const logoKey = new THREE.DirectionalLight(0xfff0e4, 1.6);
  logoKey.position.set(-3, 4, 5);
  const logoRim = new THREE.PointLight(0xff2418, 0, 12, 1.6);
  logoRim.position.set(0, 0, -1.2);
  world.add(backdrop, logo.group, dust.points, logoKey, logoRim);

  // ---- In front of the page: the sword, its trail and a few sparks ----
  const front = new THREE.Scene();
  front.environment = studio.texture;
  front.environmentIntensity = 1.6;
  const frontCamera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 60);
  frontCamera.position.z = CAMERA_Z;
  const swordKey = new THREE.DirectionalLight(0xfff1e2, 2.2);
  swordKey.position.set(-3, 5, 5);
  const swordRim = new THREE.DirectionalLight(0xff2c3c, 4);
  swordRim.position.set(4, -1.5, -1.5);
  const katana = await createKatana({
    anisotropy: Math.min(renderer.capabilities.getMaxAnisotropy(), 8),
    pause: nextTask,
  });
  const sword = new THREE.Group();
  sword.add(katana.group);
  const trail = createTrail();
  const sparks = createSparks(random);
  front.add(swordKey, swordRim, sword, trail.mesh, sparks.mesh);

  // ---- Screen passes ----
  const screenCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const screenQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  screenQuad.frustumCulled = false;
  const screenPass = (fragmentShader, uniforms) =>
    new THREE.ShaderMaterial({
      uniforms: Object.fromEntries(Object.entries(uniforms).map(([key, value]) => [key, { value }])),
      vertexShader: SCREEN_VERTEX,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
    });
  const drawPass = (material, target) => {
    screenQuad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(screenQuad, screenCamera);
  };
  const createTarget = (options) =>
    new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, ...options });
  const worldTarget = createTarget({ depthBuffer: true, samples: 4 });
  const frontTarget = createTarget({ depthBuffer: true, samples: 4 });
  const raysTarget = createTarget();
  const composeTarget = createTarget();
  const downTargets = Array.from({ length: BLOOM_LEVELS }, () => createTarget());
  const upTargets = Array.from({ length: BLOOM_LEVELS - 1 }, () => createTarget());
  const targets = [worldTarget, frontTarget, raysTarget, composeTarget, ...downTargets, ...upTargets];

  const rays = screenPass(RAYS_FRAGMENT, { tWorld: worldTarget.texture, uCharge: 0 });
  const compose = screenPass(COMPOSE_FRAGMENT, {
    tWorld: worldTarget.texture, tRays: raysTarget.texture, tFx: frontTarget.texture,
    uAspect: 1, uSlash: 0, uFlash: 0, uSeam: 0, uSlip: 0, uGap: 0,
    uParting: 0, uHeat: 0, uLength: 1, uClear: 1,
    uDir: DIRECTION, uNormal: NORMAL,
  });
  const bloomDown = screenPass(BLOOM_DOWN_FRAGMENT, { tInput: null, uTexel: new THREE.Vector2(), uThreshold: 0 });
  const bloomUp = screenPass(BLOOM_UP_FRAGMENT, { tInput: null, tBase: null, uTexel: new THREE.Vector2() });
  const finish = screenPass(FINISH_FRAGMENT, {
    tInput: composeTarget.texture, tBloom: upTargets[0].texture,
    uClock: 0,
  });

  // ---- Layout ----
  const view = { aspect: 1, reach: 1, swordSize: 1, logoSize: 1 };

  const bladeAxis = new THREE.Vector3();
  const edgeAxis = new THREE.Vector3();
  const flatAxis = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const placeSword = (time) => {
    const { along, swing, roll } = swordPose(time, view.reach * SWORD_PLANE, view.swordSize);
    bladeAxis.set(
      NORMAL.x * Math.cos(swing) + DIRECTION.x * Math.sin(swing),
      NORMAL.y * Math.cos(swing) + DIRECTION.y * Math.sin(swing),
      // The point leans into the page as it passes through it.
      -0.32 * Math.max(0, Math.cos(swing)),
    ).normalize();
    // Edge leads the stroke; the flat of the blade faces the viewer.
    edgeAxis.crossVectors(TOWARD_VIEWER, bladeAxis).normalize();
    flatAxis.crossVectors(edgeAxis, bladeAxis);
    basis.makeBasis(edgeAxis, bladeAxis, flatAxis);
    sword.quaternion.setFromRotationMatrix(basis);
    sword.scale.setScalar(view.swordSize);
    sword.position
      .set(DIRECTION.x * along, DIRECTION.y * along, SWORD_Z)
      .addScaledVector(bladeAxis, -CONTACT * view.swordSize);
    katana.group.rotation.y = roll;
    sword.updateMatrixWorld(true);
  };

  const trailPoint = new THREE.Vector3();
  const layTrail = (time) => {
    const [slashStart, slashEnd] = TIMING.slash;
    trail.mesh.visible = time > slashStart && time < slashEnd + TRAIL_SECONDS;
    if (!trail.mesh.visible) return;
    for (let i = 0; i < TRAIL_STEPS; i += 1) {
      placeSword(Math.max(slashStart, time - (i / (TRAIL_STEPS - 1)) * TRAIL_SECONDS));
      [KATANA.tip * 0.25, KATANA.tip].forEach((y, end) => {
        trailPoint.set(bendAt(y) + 0.06 * (1 - end), y, 0);
        katana.group.localToWorld(trailPoint).toArray(trail.positions, (i * 2 + end) * 3);
      });
    }
    trail.geometry.attributes.position.needsUpdate = true;
  };

  const pointer = new THREE.Vector2();
  const lean = new THREE.Vector2();
  const onPointerMove = (event) => {
    pointer.set(
      (event.clientX / window.innerWidth) * 2 - 1,
      1 - (event.clientY / window.innerHeight) * 2,
    );
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  let clock = 0;
  let time = 0;

  const setUniforms = (material, values) => {
    Object.entries(values).forEach(([key, value]) => { material.uniforms[key].value = value; });
  };

  const draw = () => {
    const stage = stageAt(time);
    const { charge, flash } = stage;

    // Logo: slow drift at rest, drawn toward the viewer as the charge builds.
    const calm = 1 - charge * 0.85;
    logo.group.rotation.set(
      (-lean.y * 0.16 + Math.sin(clock * 0.5) * 0.035) * calm,
      (lean.x * 0.3 + Math.sin(clock * 0.37) * 0.12) * calm,
      0,
    );
    logo.group.position.y = Math.sin(clock * 0.8) * 0.03 * calm;
    logo.group.scale.setScalar(view.logoSize * (1 + charge * 0.06));
    logo.uniforms.uScan.value = ((clock * 0.62 + 0.8) % 3.4) - 1.6;
    logo.uniforms.uCharge.value = charge;
    logoRim.intensity = 4 + charge * 70;
    world.environmentRotation.set(0, Math.sin(clock * 0.21) * 0.55 + lean.x * 0.35, 0);
    worldCamera.position.set(lean.x * 0.16, lean.y * 0.1, CAMERA_Z - charge * 0.35);
    worldCamera.lookAt(0, 0, 0);
    backdropUniforms.uClock.value = clock;
    backdropUniforms.uCharge.value = charge;
    dust.uniforms.uClock.value = clock;
    dust.uniforms.uCharge.value = charge;

    // Sword and debris.
    const active = time > 0 && time < TIMING.end;
    front.visible = active;
    if (active) {
      layTrail(time);
      placeSword(time);
      sword.visible = time < TIMING.part + 0.62;
      const [glintStart, glintEnd] = TIMING.glint;
      const sweep = span(glintStart, glintEnd, time);
      katana.glint.uSweep.value = lerp(-0.05, 1.02, smooth(sweep));
      katana.glint.uGlint.value = sweep > 0 && sweep < 1 ? 1.6 : 0;
      front.environmentRotation.y = -0.5 + time * 0.75;
      sparks.uniforms.uTime.value = time;
    }

    renderer.setRenderTarget(worldTarget);
    renderer.clear();
    renderer.render(world, worldCamera);
    renderer.setRenderTarget(frontTarget);
    renderer.clear();
    renderer.render(front, frontCamera);

    setUniforms(rays, { uCharge: charge });
    drawPass(rays, raysTarget);
    setUniforms(compose, {
      uSlash: stage.slash, uFlash: flash, uSeam: stage.seam, uSlip: stage.slip,
      uGap: stage.gap, uParting: stage.parting, uHeat: stage.heat,
    });
    drawPass(compose, composeTarget);

    let source = composeTarget;
    downTargets.forEach((target, level) => {
      bloomDown.uniforms.tInput.value = source.texture;
      bloomDown.uniforms.uTexel.value.set(1 / source.width, 1 / source.height);
      bloomDown.uniforms.uThreshold.value = level === 0 ? 0.55 : 0;
      drawPass(bloomDown, target);
      source = target;
    });
    for (let level = BLOOM_LEVELS - 2; level >= 0; level -= 1) {
      bloomUp.uniforms.tInput.value = source.texture;
      bloomUp.uniforms.tBase.value = downTargets[level].texture;
      bloomUp.uniforms.uTexel.value.set(0.5 / source.width, 0.5 / source.height);
      drawPass(bloomUp, upTargets[level]);
      source = upTargets[level];
    }

    setUniforms(finish, { uClock: clock });
    drawPass(finish, null);
  };

  let quality = 0;
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = mount;
    if (!width || !height) return;
    renderer.setPixelRatio(basePixelRatio * QUALITY_STEPS[quality]);
    renderer.setSize(width, height, false);
    const pixels = renderer.getDrawingBufferSize(new THREE.Vector2());
    [worldTarget, frontTarget, composeTarget].forEach((target) => target.setSize(pixels.x, pixels.y));
    const scaled = (target, divisor) =>
      target.setSize(Math.max(1, Math.floor(pixels.x / divisor)), Math.max(1, Math.floor(pixels.y / divisor)));
    scaled(raysTarget, 2);
    downTargets.forEach((target, level) => scaled(target, 2 ** (level + 1)));
    upTargets.forEach((target, level) => scaled(target, 2 ** (level + 1)));

    const aspect = width / height;
    const cutLength = Math.min(aspect / DIRECTION.x, 1 / DIRECTION.y);
    view.aspect = aspect;
    view.reach = cutLength * HALF_HEIGHT;
    view.swordSize = Math.min(1.65, Math.max(0.55, aspect * 0.85));
    // Mirrors .poster svg in SlashIntro.module.css: min(30vh, 35.3vw) tall.
    view.logoSize = Math.min(0.3, 0.353 * aspect) * 2 * HALF_HEIGHT;
    [worldCamera, frontCamera].forEach((camera) => {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    });
    backdropUniforms.uAspect.value = aspect;
    dust.uniforms.uScale.value = pixels.y * 1.9;
    sparks.lay(view.reach);
    setUniforms(compose, {
      uAspect: aspect,
      uLength: cutLength,
      // Far enough for each half to leave the screen completely.
      uClear: (aspect * DIRECTION.y + DIRECTION.x) * 1.12,
    });
  };

  resize();
  // Compile every shader and upload every buffer before the first click.
  await Promise.all([
    renderer.compileAsync(world, worldCamera),
    renderer.compileAsync(front, frontCamera),
  ]);
  for (const warmTime of [0.86, TIMING.slash[1] - 0.02, TIMING.part + 0.3, 0]) {
    time = warmTime;
    draw();
    await nextTask();
  }

  mount.appendChild(renderer.domElement);
  let frameId = null;
  let lastTime = null;
  let playing = 0;
  let sampledFrames = 0;
  let sampledTime = 0;

  const watchFrameRate = (frameMs) => {
    // Only judge the idle scene, and never resize in the middle of the cut.
    if (playing || frameMs > 200 || quality >= QUALITY_STEPS.length - 1) return;
    sampledFrames += 1;
    if (sampledFrames <= 15) return;
    sampledTime += frameMs;
    if (sampledFrames < 60) return;
    if (sampledTime / 45 > SLOW_FRAME_MS) {
      quality += 1;
      resize();
    }
    sampledFrames = 0;
    sampledTime = 0;
  };

  const stop = () => {
    if (frameId !== null) window.cancelAnimationFrame(frameId);
    frameId = null;
  };
  const loop = (now) => {
    const frameMs = lastTime === null ? 0 : now - lastTime;
    lastTime = now;
    if (frameMs) watchFrameRate(frameMs);
    const delta = Math.min(frameMs / 1000, 0.05);
    clock += delta;
    lean.lerp(pointer, 1 - Math.exp(-delta * 3));

    const previous = time;
    time = Math.min(TIMING.end, Math.max(0, time + delta * playing));
    draw();
    if ((previous < UNCOVER_AT) !== (time < UNCOVER_AT)) onCover(time < UNCOVER_AT);

    frameId = window.requestAnimationFrame(loop);
    if (playing > 0 && time >= TIMING.end) {
      playing = 0;
      stop();
      mount.style.visibility = "hidden";
      onFinish(true);
    } else if (playing < 0 && time <= 0) {
      playing = 0;
      onFinish(false);
    }
  };
  const start = () => {
    if (frameId !== null) return;
    lastTime = null;
    frameId = window.requestAnimationFrame(loop);
  };

  const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
  observer?.observe(mount);

  return {
    /** Shows the scene at rest, either closed on the logo or already cut open. */
    rest(open) {
      time = open ? TIMING.end : 0;
      mount.style.visibility = open ? "hidden" : "visible";
      if (open) stop();
      else start();
    },
    play(open) {
      playing = open ? 1 : -REWIND_SPEED;
      mount.style.visibility = "visible";
      start();
    },
    dispose() {
      stop();
      observer?.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      katana.dispose();
      [world, front].forEach((scene) =>
        scene.traverse((object) => {
          object.geometry?.dispose();
          object.material?.dispose();
        }),
      );
      screenQuad.geometry.dispose();
      [rays, compose, bloomDown, bloomUp, finish].forEach((material) => material.dispose());
      targets.forEach((target) => target.dispose());
      studio.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
};
