/*
 * The whole intro is a pure function of one clock, so playing the clock
 * backwards un-cuts the page exactly: halves meet, the line closes, the sword retreats.
 */
export const TIMING = {
  glint: [0.42, 0.88],
  slash: [1.24, 1.38],
  part: 1.8,
  end: 3.15,
};
// The page behind wakes during the hold after the cut, before any gap opens.
export const UNCOVER_AT = 1.44;

export const CUT_ANGLE = 0.44;

export const clamp01 = (value) => Math.min(1, Math.max(0, value));
export const lerp = (a, b, t) => a + (b - a) * t;
export const span = (from, to, time) => clamp01((time - from) / (to - from));
export const smooth = (t) => t * t * (3 - 2 * t);
export const easeIn = (t) => t ** 3;
export const easeOut = (t) => 1 - (1 - t) ** 3;
const linear = (t) => t;

// Each key is [time, value, easing used to arrive there].
const track = (keys, time) => {
  if (time <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i += 1) {
    const [end, value, ease = linear] = keys[i];
    if (time < end) {
      const [start, previous] = keys[i - 1];
      return lerp(previous, value, ease((time - start) / (end - start)));
    }
  }
  return keys[keys.length - 1][1];
};

// `reach` is half the length of the cut line; `size` is the sword's scale.
export const swordPose = (time, reach, size) => {
  const [slashStart, slashEnd] = TIMING.slash;
  return {
    // Position along the cut line, from lower left (-) to upper right (+).
    along: track([
      [0, -reach - 2.4 * size],
      [0.5, 0.75 * size, easeOut],
      [0.98, 1.2 * size],
      [slashStart, reach + 2.6 * size, easeIn],
      [slashEnd, -reach * 0.72],
      [TIMING.part, -reach * 0.8, easeOut],
      [TIMING.part + 0.6, -reach - 5 * size, easeIn],
    ], time),
    // Blade direction relative to the cut's normal: +90deg lies along the cut.
    swing: track([
      [0, 1.571],
      [0.98, 1.571],
      [slashStart, 1.75, easeIn],
      [slashEnd, -1.3],
      [TIMING.part, -1.42, easeOut],
    ], time),
    roll: track([
      [0, 1.1],
      [0.5, 0.3, easeOut],
      [0.98, -0.18],
      [slashStart, 0.2],
      [slashEnd, -0.25],
      [TIMING.part, 0.1, easeOut],
    ], time),
  };
};

export const stageAt = (time) => {
  const [slashStart, slashEnd] = TIMING.slash;
  // A quiet gathering of light behind the logo, gone once the cut is made.
  const charge = 0.3 * smooth(span(0.05, slashStart, time)) * (1 - span(slashEnd, slashEnd + 0.3, time));
  const sinceCut = Math.max(0, time - slashEnd);
  const parting = span(TIMING.part, TIMING.end, time);
  return {
    charge,
    slash: span(slashStart, slashEnd, time),
    // Bright at the cut, then a thin hot seam that lingers through the hold.
    flash: time < slashStart ? 0 : span(slashStart, slashStart + 0.03, time) * Math.exp(-sinceCut * 7),
    seam: span(slashStart, slashEnd, time) * lerp(1, 0.55, span(slashEnd, TIMING.part, time)),
    slip: easeOut(span(1.56, 1.72, time)) * 0.022,
    gap: parting ** 2.3,
    parting,
    heat: Math.exp(-parting * 2.1),
  };
};
