// GLSL for the intro. Screen coordinates "p" have y in [-1, 1] and x scaled by
// the aspect ratio; the cut runs along uDir with uNormal pointing to the upper half.

const NOISE = `
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float sum = 0.0, gain = 0.5;
    for (int i = 0; i < 4; i++) {
      sum += gain * noise(p);
      p = mat2(1.6, 1.2, -1.2, 1.6) * p;
      gain *= 0.5;
    }
    return sum;
  }`;

export const SCREEN_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

// Smoke lit from behind the logo.
export const BACKDROP_FRAGMENT = `
  uniform float uClock, uCharge, uAspect;
  varying vec2 vUv;
  ${NOISE}
  void main() {
    vec2 p = (vUv * 2.0 - 1.0) * vec2(uAspect, 1.0);
    float r = length(p * vec2(0.8, 1.0));
    vec2 drift = vec2(uClock * 0.035, -uClock * 0.02);
    float warp = fbm(p * 1.1 + drift);
    float smoke = fbm(p * 1.7 + warp * 1.8 - drift * 1.6);
    float dense = smoothstep(0.3, 0.85, smoke);
    float breathe = 0.86 + 0.14 * sin(uClock * 0.9);

    vec3 color = vec3(0.0035, 0.0028, 0.0045);
    color += vec3(0.030, 0.018, 0.024) * dense * exp(-r * 0.9);
    // Crimson key from the upper right, cold steel fill from the lower left.
    color += vec3(0.20, 0.010, 0.020) * exp(-length(p - vec2(uAspect * 0.62, 0.55)) * 1.9) * (0.35 + dense);
    color += vec3(0.018, 0.034, 0.062) * exp(-length(p + vec2(uAspect * 0.66, 0.5)) * 1.7) * (0.35 + dense);
    float core = exp(-r * r * 5.0);
    color += vec3(0.42, 0.045, 0.05) * core * (0.26 * breathe + uCharge * 0.75) * (0.45 + dense);
    color += vec3(1.8, 1.0, 0.8) * exp(-r * r * 60.0) * uCharge * uCharge * 1.1;
    // Anamorphic streak through the light source.
    color += vec3(1.0, 0.13, 0.13) * exp(-abs(p.y) * 60.0) * exp(-abs(p.x) * 1.6) * uCharge * 0.7;
    gl_FragColor = vec4(color, 1.0);
  }`;

export const DUST_VERTEX = `
  attribute float aSeed;
  uniform float uClock, uCharge, uScale;
  varying float vLight;
  void main() {
    vec3 p = position;
    float t = uClock * (0.25 + aSeed * 0.5);
    p += vec3(sin(t + aSeed * 40.0), cos(t * 0.8 + aSeed * 70.0), sin(t * 0.6 + aSeed * 20.0)) * 0.22;
    // The charge draws the air toward the logo in a slow spiral.
    float pull = uCharge * (0.35 + aSeed * 0.55);
    float a = pull * 1.4;
    p.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xy * (1.0 - pull);
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    vLight = (0.35 + 0.65 * sin(uClock * (0.5 + aSeed) + aSeed * 90.0)) * (0.5 + uCharge * 2.6);
    gl_PointSize = uScale * (0.010 + 0.026 * aSeed * aSeed) / -view.z;
    gl_Position = projectionMatrix * view;
  }`;

export const DUST_FRAGMENT = `
  varying float vLight;
  void main() {
    float d = length(gl_PointCoord * 2.0 - 1.0);
    float soft = pow(max(0.0, 1.0 - d), 2.0);
    gl_FragColor = vec4(vec3(1.0, 0.55, 0.46) * soft * max(vLight, 0.0) * 0.8, 1.0);
  }`;

// Sparks are stretched along their own velocity, and cool from white to red.
export const SPARK_VERTEX = `
  attribute vec3 aOrigin;
  attribute vec3 aVelocity;
  attribute vec4 aLife; // birth, lifespan, width, seed
  uniform float uTime;
  varying vec2 vShape;
  varying float vAge;
  varying float vSeed;
  vec3 at(float age) {
    float drag = 2.3;
    vec3 p = aOrigin + aVelocity * (1.0 - exp(-drag * age)) / drag;
    p.y -= 1.5 * age * age;
    p.x += sin(age * 9.0 + aLife.w * 60.0) * 0.05 * age;
    return p;
  }
  void main() {
    float age = uTime - aLife.x;
    vAge = age / aLife.y;
    vShape = position.xy;
    vSeed = aLife.w;
    if (age < 0.0 || vAge > 1.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    vec4 head = modelViewMatrix * vec4(at(age), 1.0);
    vec4 tail = modelViewMatrix * vec4(at(max(age - 0.035, 0.0)), 1.0);
    vec2 axis = head.xy - tail.xy;
    float len = length(axis);
    axis = len > 0.0001 ? axis / len : vec2(1.0, 0.0);
    float width = aLife.z * (1.0 - vAge * 0.6);
    vec4 view = mix(tail, head, position.x * 0.5 + 0.5);
    view.xy += axis * position.x * width + vec2(-axis.y, axis.x) * position.y * width;
    gl_Position = projectionMatrix * view;
  }`;

export const SPARK_FRAGMENT = `
  varying vec2 vShape;
  varying float vAge;
  varying float vSeed;
  void main() {
    float body = pow(max(1.0 - abs(vShape.y), 0.0), 2.0) * smoothstep(-1.0, 0.8, vShape.x) * smoothstep(1.0, 0.8, vShape.x);
    vec3 hot = mix(vec3(1.0, 0.86, 0.72), vec3(1.0, 0.34, 0.10), smoothstep(0.0, 0.35, vAge));
    vec3 color = mix(hot, vec3(0.75, 0.03, 0.03), smoothstep(0.3, 1.0, vAge));
    float flicker = 0.75 + 0.25 * sin(vAge * 70.0 + vSeed * 80.0);
    gl_FragColor = vec4(color * body * flicker * (1.0 - vAge) * 5.0, 0.0);
  }`;

// The ribbon of light that the edge leaves behind it.
export const TRAIL_VERTEX = `
  attribute vec2 aTrail; // age 0..1, position across the blade 0..1
  varying vec2 vTrail;
  void main() {
    vTrail = aTrail;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

export const TRAIL_FRAGMENT = `
  varying vec2 vTrail;
  void main() {
    // Multisampling can interpolate just outside 0..1, which pow() cannot take.
    float fade = pow(clamp(1.0 - vTrail.x, 0.0, 1.0), 2.0);
    float across = clamp(vTrail.y, 0.0, 1.0);
    vec3 color = vec3(1.0, 0.90, 0.88) * (pow(across, 6.0) * 0.10 + smoothstep(0.975, 0.995, across) * 0.9);
    gl_FragColor = vec4(color * fade, 0.0);
  }`;

// Light shafts: the logo's own silhouette, smeared outward from the light.
export const RAYS_FRAGMENT = `
  uniform sampler2D tWorld;
  uniform float uCharge;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 stepUv = (vec2(0.5) - vUv) / 30.0 * 0.92;
    vec2 at = vUv + stepUv * hash(gl_FragCoord.xy);
    vec3 sum = vec3(0.0);
    float weight = 1.0;
    for (int i = 0; i < 30; i++) {
      sum += min(texture2D(tWorld, at).rgb, vec3(3.0)) * weight;
      weight *= 0.955;
      at += stepUv;
    }
    gl_FragColor = vec4(sum / 30.0 * (0.35 + uCharge * 0.55), 1.0);
  }`;

export const COMPOSE_FRAGMENT = `
  uniform sampler2D tWorld, tRays, tFx;
  uniform float uAspect, uSlash, uFlash, uSeam, uSlip, uGap, uParting, uHeat, uLength, uClear;
  uniform vec2 uDir, uNormal;
  varying vec2 vUv;

  vec2 turn(vec2 p, float a) {
    float c = cos(a), s = sin(a);
    return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  }
  vec3 world(vec2 p) {
    vec2 uv = clamp(p / vec2(uAspect, 1.0) * 0.5 + 0.5, 0.0, 1.0);
    vec3 color = texture2D(tWorld, uv).rgb;
    // Shafts fill the air; bright metal in front of them keeps its contrast.
    color += texture2D(tRays, uv).rgb * (1.0 - 0.85 * min(max(color.r, max(color.g, color.b)) * 1.6, 1.0));
    float r = length(p / vec2(uAspect, 1.0));
    return color * mix(1.0, 0.45, smoothstep(0.55, 1.4, r));
  }
  vec3 ember(float heat) {
    return mix(vec3(0.55, 0.012, 0.014), mix(vec3(2.0, 0.30, 0.28), vec3(3.4, 2.7, 2.2), smoothstep(0.55, 1.0, heat)),
               smoothstep(0.0, 0.7, heat));
  }

  void main() {
    vec2 p = (vUv * 2.0 - 1.0) * vec2(uAspect, 1.0);
    float along = dot(p, uDir);
    float off = dot(p, uNormal);
    float px = 2.0 / float(textureSize(tWorld, 0).y);

    // Each half is a rigid sheet: slid along the cut, lifted away, tipped a little.
    vec2 move = uNormal * uGap * uClear + uDir * (uSlip + uParting * uParting * 0.16);
    float tip = uGap * 0.10;
    vec2 upper = turn(p - move, -tip);
    vec2 lower = turn(p + move, tip);
    float upperEdge = dot(upper, uNormal);
    float lowerEdge = -dot(lower, uNormal);
    float upperMask = clamp(upperEdge / px + 0.5, 0.0, 1.0);
    float lowerMask = clamp(lowerEdge / px + 0.5, 0.0, 1.0);
    // A closed cut must stay watertight.
    if (uGap <= 0.0) lowerMask = 1.0;

    bool isUpper = upperEdge > 0.0;
    vec2 at = isUpper ? upper : lower;
    float edge = max(isUpper ? upperEdge : lowerEdge, 0.0);
    float side = isUpper ? 1.0 : -1.0;

    // The seam bends the image very slightly, like the edge of a lens.
    float lens = exp(-edge * 16.0) * uSeam * 0.008;
    vec3 color = world(at + uNormal * side * lens);

    // A hairline of light along each cut face, cooling as they part.
    float taper = pow(max(0.0, 1.0 - pow(abs(along) / (uLength * 1.12), 2.0)), 0.6);
    float drawn = smoothstep(-0.12, 0.03, along - mix(uLength * 1.15, -uLength * 1.3, uSlash)) * step(0.0001, uSlash);
    float opened = step(0.0001, uSlip);
    color += ember(uHeat) * exp(-edge * 480.0) * drawn * opened;

    float alpha = max(upperMask, lowerMask);
    color *= alpha;

    // Inside the gap: the sheets' thickness, then their shadow on the page.
    float thickness = 0.006 * smoothstep(0.0, 0.16, uGap);
    float nearest = min(max(-upperEdge, 0.0), max(-lowerEdge, 0.0));
    if (alpha < 1.0) {
      float wall = (1.0 - smoothstep(thickness - px, thickness + px, nearest)) * step(0.0005, thickness);
      float depth = clamp(nearest / max(thickness, 0.001), 0.0, 1.0);
      vec3 face = ember(uHeat * (1.0 - depth * 0.45)) * (1.0 - depth * 0.7);
      face += vec3(0.10, 0.11, 0.13) * (1.0 - depth);
      float shadow = exp(-max(nearest - thickness, 0.0) * 7.0) * 0.8 * (1.0 - smoothstep(0.8, 1.0, uParting));
      vec4 inside = mix(vec4(0.0, 0.0, 0.0, shadow), vec4(face, 1.0), wall);
      color += inside.rgb * (1.0 - alpha);
      alpha += inside.a * (1.0 - alpha);
    }

    // The slash itself: a single fine line, drawn by the point of the blade.
    float core = 0.0016 / (abs(off) + 0.0012);
    float closed = 1.0 - smoothstep(0.0, 0.03, uGap);
    vec3 light = mix(vec3(1.0, 0.14, 0.14), vec3(1.0, 0.94, 0.9), min(core, 1.0));
    light *= min(core, 1.6) * (uSeam + uFlash) * closed * taper;

    color += light * drawn;

    vec4 fx = texture2D(tFx, vUv);
    color = color * (1.0 - fx.a) + fx.rgb;
    alpha = alpha + fx.a * (1.0 - alpha);
    gl_FragColor = vec4(color, alpha);
  }`;

export const BLOOM_DOWN_FRAGMENT = `
  uniform sampler2D tInput;
  uniform vec2 uTexel;
  uniform float uThreshold;
  varying vec2 vUv;
  vec3 tap(vec2 o) {
    vec3 c = min(texture2D(tInput, vUv + o * uTexel).rgb, vec3(24.0));
    float peak = max(c.r, max(c.g, c.b));
    return c * max(peak - uThreshold, 0.0) / max(peak, 0.0001);
  }
  void main() {
    vec3 sum = tap(vec2(0.0)) * 4.0;
    sum += tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0));
    gl_FragColor = vec4(sum / 8.0, 1.0);
  }`;

export const BLOOM_UP_FRAGMENT = `
  uniform sampler2D tInput, tBase;
  uniform vec2 uTexel;
  varying vec2 vUv;
  vec3 tap(vec2 o) { return texture2D(tInput, vUv + o * uTexel).rgb; }
  void main() {
    vec3 sum = tap(vec2(-2.0, 0.0)) + tap(vec2(2.0, 0.0)) + tap(vec2(0.0, -2.0)) + tap(vec2(0.0, 2.0));
    sum += (tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0)) + tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0))) * 2.0;
    gl_FragColor = vec4(texture2D(tBase, vUv).rgb + sum / 12.0 * 0.85, 1.0);
  }`;

// Lens and film. Output is premultiplied, so
// glow lands additively on the page showing through the gap.
export const FINISH_FRAGMENT = `
  uniform sampler2D tInput, tBloom;
  uniform float uClock;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 film(vec3 x) {
    return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  }
  void main() {
    vec2 centred = vUv - 0.5;
    float fringe = 0.0012 * dot(centred, centred) * 4.0;
    vec4 middle = texture2D(tInput, vUv);
    vec3 color = vec3(
      texture2D(tInput, vUv - centred * fringe).r,
      middle.g,
      texture2D(tInput, vUv + centred * fringe).b
    );
    color += texture2D(tBloom, vUv).rgb * 0.16;

    color = pow(film(color * 1.05), vec3(1.0 / 2.2));

    color += (hash(gl_FragCoord.xy + fract(uClock) * 91.0) - 0.5) * 0.028 * middle.a;
    gl_FragColor = vec4(max(color, 0.0), middle.a);
  }`;
