import * as THREE from "three";

/*
 * A procedurally modelled katana, roughly 0.04 units per centimetre.
 * Local axes: +Y runs to the tip, +X is the cutting edge, Z is the flat.
 * The origin sits where the blade meets the guard.
 */
const BLADE_LENGTH = 2.9;
const HANDLE_LENGTH = 1.06;
export const CURVATURE = 0.043;
const KISSAKI_START = 0.935;
const RIDGE = 0.34;

export const KATANA = {
  tip: BLADE_LENGTH,
  pommel: -HANDLE_LENGTH - 0.09,
  grip: -0.5,
};

// The whole sword follows one shallow arc, bending toward the spine.
export const bendAt = (y) => -CURVATURE * y * y;

const bend = (geometry) => {
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i += 1) {
    position.setX(i, position.getX(i) + bendAt(position.getY(i)));
  }
  position.needsUpdate = true;
  return geometry;
};

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const smooth = (from, to, value) => {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

const hash = (x, y) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const noise = (x, y) => {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  return mix(
    mix(hash(ix, iy), hash(ix + 1, iy), ux),
    mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), ux),
    uy,
  );
};
export const fbm = (x, y) =>
  noise(x, y) * 0.53 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.17;

// Paints one or more textures from a single pass over the pixels, handing the
// main thread back every few milliseconds so the page never stalls.
const SLICE_MS = 7;
const paintTextures = async (width, height, sample, outputs, pause) => {
  const buffers = outputs.map(() => new Uint8Array(width * height * 4));
  let sliceStart = performance.now();
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const colors = sample((x + 0.5) / width, (y + 0.5) / height);
      const offset = (y * width + x) * 4;
      for (let i = 0; i < buffers.length; i += 1) {
        buffers[i][offset] = clamp01(colors[i][0]) * 255;
        buffers[i][offset + 1] = clamp01(colors[i][1]) * 255;
        buffers[i][offset + 2] = clamp01(colors[i][2]) * 255;
        buffers[i][offset + 3] = 255;
      }
    }
    if (performance.now() - sliceStart > SLICE_MS) {
      await pause();
      sliceStart = performance.now();
    }
  }
  return outputs.map(({ srgb = false, anisotropy = 1 }, i) => {
    const texture = new THREE.DataTexture(buffers[i], width, height);
    texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = anisotropy;
    texture.needsUpdate = true;
    return texture;
  });
};

// u runs hilt to tip, v runs spine to edge.
const steelAt = (u, v) => {
  const wave =
    Math.sin(u * 61) * 0.028 +
    Math.sin(u * 137 + 1.3) * 0.02 +
    (noise(u * 46, 3) - 0.5) * 0.1;
  const temperLine = 0.69 + wave + (noise(u * 420, v * 14) - 0.5) * 0.025;
  const hardened = smooth(temperLine - 0.012, temperLine + 0.06, v);
  const mistLine = Math.exp(-(((v - temperLine - 0.018) / 0.022) ** 2));
  const flat = smooth(RIDGE - 0.006, RIDGE + 0.006, v);
  const grain = fbm(u * 70 + fbm(u * 18, v * 5) * 4, v * 17) - 0.5;
  const polish = noise(u * 900, v * 9) - 0.5;
  // Yokote: the crisp line where the point is polished separately.
  const yokote = Math.exp(-(((u - KISSAKI_START - 0.004) / 0.0011) ** 2)) * flat;
  return { hardened, mistLine, flat, grain, polish, yokote };
};

const createSteelTextures = async (anisotropy, pause) => {
  const [map, roughnessMap] = await paintTextures(
    2048,
    128,
    (u, v) => {
      const { hardened, mistLine, flat, grain, polish, yokote } = steelAt(u, v);
      const body = mix(0.72, 0.67 + grain * 0.13, flat);
      const tone = mix(body, 0.84, hardened * 0.85) + mistLine * 0.14 + polish * 0.025 - yokote * 0.4;
      const satin = mix(0.15, 0.24 + grain * 0.1, flat);
      const roughness = mix(satin, 0.4, hardened) + mistLine * 0.1 + polish * 0.05;
      return [
        [tone * 0.985, tone * 0.995, tone * 1.015],
        [1, roughness, 1],
      ];
    },
    [{ srgb: true, anisotropy }, { anisotropy }],
    pause,
  );
  return { map, roughnessMap };
};

const createBladeGeometry = ({ from = 0, to = 1, inflate = 1 } = {}) => {
  const lengthSteps = Math.max(8, Math.round((to - from) * 260));
  const positions = [];
  const uvs = [];
  const indices = [];

  // Each facet is its own strip, so the ridge lines stay crisp.
  const facets = [];
  [1, -1].forEach((side) => {
    facets.push({ side, vs: [0, 0.07] });
    facets.push({ side, vs: [0.07, 0.16, 0.25, RIDGE] });
    facets.push({
      side,
      vs: Array.from({ length: 11 }, (_, i) => RIDGE + ((1 - RIDGE) * i) / 10),
    });
  });

  const pointAt = (u, v, side) => {
    const tip = clamp01((u - KISSAKI_START) / (1 - KISSAKI_START));
    const fullWidth = mix(0.164, 0.118, Math.min(u / KISSAKI_START, 1)) * inflate;
    const fullDepth = mix(0.044, 0.031, Math.min(u / KISSAKI_START, 1)) * inflate;
    const edgeWidth = fullWidth * (1 - tip ** 1.75);
    const ridgeWidth = fullWidth * RIDGE * (1 - tip);
    const depth = fullDepth * (1 - tip ** 1.4);
    let x;
    let z;
    if (v <= RIDGE) {
      x = ridgeWidth * (v / RIDGE);
      z = v <= 0.07
        ? depth * 0.41 * (v / 0.07)
        : mix(depth * 0.41, depth * 0.5, (v - 0.07) / (RIDGE - 0.07));
    } else {
      const across = (v - RIDGE) / (1 - RIDGE);
      x = mix(ridgeWidth, edgeWidth, across);
      z = depth * 0.5 * (1 - across + across * (1 - across) * 0.24);
    }
    const y = u * BLADE_LENGTH;
    return [x - fullWidth / 2 + bendAt(y), y, z * side];
  };

  facets.forEach(({ side, vs }) => {
    const start = positions.length / 3;
    for (let i = 0; i <= lengthSteps; i += 1) {
      const u = mix(from, to, i / lengthSteps);
      vs.forEach((v) => {
        positions.push(...pointAt(u, v, side));
        uvs.push(u, v);
      });
    }
    const row = vs.length;
    for (let i = 0; i < lengthSteps; i += 1) {
      for (let j = 0; j < row - 1; j += 1) {
        const a = start + i * row + j;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        if (side === 1) indices.push(a, b, c, b, d, c);
        else indices.push(a, c, b, b, c, d);
      }
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
};

// Revolves [radiusScale, y] pairs around an oval footprint.
const createOval = (profile, halfWidth, halfDepth) => {
  const geometry = new THREE.LatheGeometry(
    profile.map(([radius, y]) => new THREE.Vector2(Math.max(radius, 0.0001), y)),
    72,
  );
  geometry.scale(halfWidth, 1, halfDepth);
  geometry.computeVertexNormals();
  return bend(geometry);
};

const createGuardShape = (radius, withHoles) => {
  const shape = new THREE.Shape();
  for (let i = 0; i <= 128; i += 1) {
    const angle = (i / 128) * Math.PI * 2;
    const lobed = radius * (1 + 0.045 * Math.cos(angle * 4));
    const x = Math.cos(angle) * lobed;
    const y = Math.sin(angle) * lobed * 0.95;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  if (withHoles) {
    [1, -1].forEach((side) => {
      const hole = new THREE.Path();
      hole.absellipse(0, side * 0.112, 0.048, 0.02, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    });
    [0.25, 0.75, 1.25, 1.75].forEach((turn) => {
      const hole = new THREE.Path();
      hole.absarc(
        Math.cos(turn * Math.PI) * radius * 0.76,
        Math.sin(turn * Math.PI) * radius * 0.72,
        0.0145,
        0,
        Math.PI * 2,
        true,
      );
      shape.holes.push(hole);
    });
  }
  return shape;
};

const createGuard = (shape, thickness, y, bevel) => {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 28,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, y, 0);
  return geometry;
};

const HANDLE_X = 0.083;
const HANDLE_Z = 0.062;
const WRAP_TOP = -0.115;
const WRAP_BOTTOM = -HANDLE_LENGTH + 0.03;
const CROSSINGS = 10;

// One silk ribbon, spiralling around the oval core and pinched at each crossing.
const createWrapRibbon = (pair, direction) => {
  const spacing = (WRAP_TOP - WRAP_BOTTOM) / CROSSINGS;
  const pitch = spacing * 2;
  const positions = [];
  const uvs = [];
  const indices = [];
  const across = 8;
  const turns = CROSSINGS / 2 + 1;
  const steps = turns * 72;
  let rows = 0;

  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * turns * Math.PI * 2;
    const y =
      WRAP_BOTTOM - spacing + pair * spacing +
      (pitch / (Math.PI * 2)) * (t + 0.34 * Math.sin(2 * t));
    if (y >= WRAP_BOTTOM && y <= WRAP_TOP) {
      const angle = t * direction;
      const face = Math.cos(t) ** 2;
      const onTopAtFace = (pair + (direction > 0 ? 0 : 1)) % 2;
      const lift = mix(direction > 0 ? 0.006 : 0.001, onTopAtFace * 0.0085, face);
      const pinch = face ** 7;
      const width = 0.05 * (1 - pinch * 0.36);
      const thickness = 0.0085 + pinch * 0.0035;
      const normal = new THREE.Vector3(
        Math.sin(angle) / HANDLE_X, 0, Math.cos(angle) / HANDLE_Z,
      ).normalize();
      const tangent = new THREE.Vector3(
        Math.cos(angle) * HANDLE_X * direction,
        (pitch / (Math.PI * 2)) * (1 + 0.68 * Math.cos(2 * t)),
        -Math.sin(angle) * HANDLE_Z * direction,
      ).normalize();
      const side = new THREE.Vector3().crossVectors(normal, tangent).normalize();
      for (let j = 0; j <= across; j += 1) {
        const s = (j / across) * 2 - 1;
        const height = lift + thickness * (1 - s ** 6) - 0.001;
        positions.push(
          Math.sin(angle) * HANDLE_X + side.x * s * width * 0.5 + normal.x * height,
          y + side.y * s * width * 0.5,
          Math.cos(angle) * HANDLE_Z + side.z * s * width * 0.5 + normal.z * height,
        );
        uvs.push(t * 1.5, j / across);
      }
      rows += 1;
    }
  }
  for (let i = 0; i < rows - 1; i += 1) {
    for (let j = 0; j < across; j += 1) {
      const a = i * (across + 1) + j;
      const c = a + across + 1;
      indices.push(a, c, a + 1, a + 1, c, c + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return bend(geometry);
};

// Ray skin: tightly packed, irregular nodules.
const raySkinHeight = (u, v) => {
  const cells = 26;
  const x = u * cells;
  const y = v * cells;
  let nearest = 1;
  for (let ox = -1; ox <= 1; ox += 1) {
    for (let oy = -1; oy <= 1; oy += 1) {
      const cx = Math.floor(x) + ox;
      const cy = Math.floor(y) + oy;
      const wx = (cx + cells) % cells;
      const wy = (cy + cells) % cells;
      const dx = cx + 0.5 + (hash(wx, wy) - 0.5) * 0.6 - x;
      const dy = cy + 0.5 + (hash(wx + 40, wy) - 0.5) * 0.6 - y;
      nearest = Math.min(nearest, Math.sqrt(dx * dx + dy * dy));
    }
  }
  return Math.sqrt(Math.max(0, 1 - (nearest / 0.62) ** 2));
};

export const createKatana = async ({ anisotropy = 1, pause = async () => {} } = {}) => {
  const group = new THREE.Group();
  const textures = [];
  const track = (texture) => {
    textures.push(texture);
    return texture;
  };
  const add = (geometry, material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  const steelTextures = await createSteelTextures(anisotropy, pause);
  track(steelTextures.map);
  track(steelTextures.roughnessMap);

  // A band of light that can be slid along the polished steel.
  const glint = { uSweep: { value: -1 }, uGlint: { value: 0 } };
  const steel = new THREE.MeshStandardMaterial({
    ...steelTextures,
    metalness: 1,
    roughness: 1,
    side: THREE.DoubleSide,
  });
  steel.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, glint);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uSweep;\nuniform float uGlint;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float glintOffset = vMapUv.x - uSweep + vMapUv.y * 0.035;
        float glintCore = exp(-pow(glintOffset / 0.012, 2.0));
        float glintHalo = exp(-pow(glintOffset / 0.07, 2.0));
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.95, 0.9)
          * (glintCore * 1.5 + glintHalo * 0.35) * uGlint;`,
      )
      // Flat polished steel mirrors a point light across its whole face and
      // clips to white, so its highlights come from the studio reflections.
      .replace(
        "#include <lights_fragment_end>",
        "#include <lights_fragment_end>\nreflectedLight.directSpecular *= 0.14;",
      );
  };

  const [hammered] = await paintTextures(
    128,
    128,
    (u, v) => {
      const value = fbm(u * 22, v * 22) * 0.75 + noise(u * 90, v * 90) * 0.25;
      return [[value, value, value]];
    },
    [{}],
    pause,
  );
  track(hammered);
  hammered.repeat.set(3, 3);
  const gold = new THREE.MeshStandardMaterial({
    color: 0xc79a55,
    metalness: 1,
    roughness: 0.3,
    bumpMap: hammered,
    bumpScale: 0.25,
  });
  const iron = new THREE.MeshStandardMaterial({
    color: 0x4b4543,
    metalness: 0.92,
    roughness: 0.46,
    bumpMap: hammered,
    bumpScale: 1.4,
  });

  await pause();
  add(createBladeGeometry(), steel);

  // Habaki, the wedge-shaped collar that locks the blade in place.
  const collar = gold.clone();
  collar.side = THREE.DoubleSide;
  collar.bumpMap = null;
  add(createBladeGeometry({ from: 0, to: 0.041, inflate: 1.17 }), collar);

  await pause();
  // Guard assembly: gold washers either side of a lobed iron tsuba.
  const washer = [[0, -0.006], [0.96, -0.006], [1, 0], [0.96, 0.006], [0, 0.006]];
  const washerAt = (y) => washer.map(([radius, offset]) => [radius, y + offset]);
  add(createOval(washerAt(0.002), 0.112, 0.072), gold);
  add(createOval(washerAt(-0.058), 0.112, 0.072), gold);
  add(createGuard(createGuardShape(0.182, true), 0.018, -0.037, 0.008), iron);
  const rimShape = createGuardShape(0.19, false);
  rimShape.holes.push(new THREE.Path(createGuardShape(0.181, false).getPoints().reverse()));
  add(createGuard(rimShape, 0.014, -0.035, 0.004), gold);

  await pause();
  // Fuchi and kashira, the fittings that cap the handle.
  add(
    createOval(
      [[1.02, -0.128], [1.1, -0.124], [1.13, -0.112], [1.13, -0.076], [1.08, -0.064], [0, -0.064]],
      HANDLE_X,
      HANDLE_Z,
    ),
    iron,
  );
  add(
    createOval([[1.12, -0.13], [1.17, -0.124], [1.12, -0.118]], HANDLE_X, HANDLE_Z),
    gold,
  );
  const bottom = -HANDLE_LENGTH;
  add(
    createOval(
      [
        [0, bottom - 0.066], [0.45, bottom - 0.063], [0.8, bottom - 0.05],
        [1.03, bottom - 0.022], [1.13, bottom + 0.014], [1.13, bottom + 0.032],
        [1.05, bottom + 0.042],
      ],
      HANDLE_X,
      HANDLE_Z,
    ),
    iron,
  );
  add(
    createOval(
      [[1.12, bottom + 0.032], [1.17, bottom + 0.038], [1.12, bottom + 0.044]],
      HANDLE_X,
      HANDLE_Z,
    ),
    gold,
  );

  const [skinColor, skinBump] = await paintTextures(
    256,
    256,
    (u, v) => {
      const height = raySkinHeight(u, v);
      const tone = 0.42 + height * 0.46;
      return [
        [tone, tone * 0.95, tone * 0.85],
        [height, height, height],
      ];
    },
    [{ srgb: true, anisotropy }, {}],
    pause,
  );
  track(skinColor);
  track(skinBump);
  [skinColor, skinBump].forEach((texture) => texture.repeat.set(2, 5));
  add(
    createOval([[1, bottom], [0.97, bottom / 2], [1, -0.1]], HANDLE_X, HANDLE_Z),
    new THREE.MeshStandardMaterial({
      map: skinColor,
      bumpMap: skinBump,
      bumpScale: 2,
      roughness: 0.52,
    }),
  );

  const [weave] = await paintTextures(
    64,
    64,
    (u, v) => {
      const thread = 0.5 + 0.5 * Math.sin((u * 8 + Math.abs(v - 0.5) * 5) * Math.PI * 2);
      const tone = 0.55 + thread * 0.45;
      return [[tone, tone, tone]];
    },
    [{ anisotropy }],
    pause,
  );
  track(weave);
  const silk = new THREE.MeshPhysicalMaterial({
    color: 0x3a070d,
    map: weave,
    bumpMap: weave,
    bumpScale: 0.9,
    roughness: 0.68,
    sheen: 0.4,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(0xa8323a),
    side: THREE.DoubleSide,
  });
  for (const pair of [0, 1]) {
    for (const direction of [1, -1]) {
      await pause();
      add(createWrapRibbon(pair, direction), silk);
    }
  }

  // Menuki, the small gold ornaments tucked beneath the wrap.
  [1, -1].forEach((side) => {
    const ornament = new THREE.SphereGeometry(1, 28, 18);
    ornament.scale(0.021, 0.085, 0.012);
    ornament.translate(0, -0.5 + side * 0.13, side * (HANDLE_Z + 0.003));
    add(bend(ornament), gold);
  });

  return {
    group,
    glint,
    dispose() {
      group.traverse((object) => {
        object.geometry?.dispose();
        object.material?.dispose();
      });
      textures.forEach((texture) => texture.dispose());
    },
  };
};
