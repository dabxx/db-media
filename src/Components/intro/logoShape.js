// The DB Media mark, after public/images/logo-trans.png, drawn in a fine line.
// The "b" is the "d" mirrored about LOGO.centreX.
export const LOGO = { centreX: 613.5, centreY: 200.5, width: 665, height: 355 };

// Line weight, in the same units as LOGO (the original mark is 54).
const STROKE = 20;
const CORNER = 64;

const LEFT = 281;
const RIGHT = 589;
const TOP = 23;
const BAR = 174;
const BOTTOM = 378;
const inner = LEFT + STROKE;

// [x, y] is a straight line; [controlX, controlY, x, y] is a rounded corner.
const OUTLINE = [
  [RIGHT - STROKE, TOP],
  [RIGHT, TOP],
  [RIGHT, BAR + STROKE],
  [LEFT + CORNER, BAR + STROKE],
  [inner, BAR + STROKE, inner, BAR + CORNER],
  [inner, BOTTOM - CORNER],
  [inner, BOTTOM - STROKE, LEFT + CORNER, BOTTOM - STROKE],
  [RIGHT, BOTTOM - STROKE],
  [RIGHT, BOTTOM],
  [LEFT + CORNER, BOTTOM],
  [LEFT, BOTTOM, LEFT, BOTTOM - CORNER],
  [LEFT, BAR + CORNER],
  [LEFT, BAR, LEFT + CORNER, BAR],
  [RIGHT - STROKE, BAR],
];

export const LOGO_D_PATH = `${OUTLINE.map((step, i) => {
  if (i === 0) return `M${step.join(" ")}`;
  return `${step.length === 4 ? "Q" : "L"}${step.join(" ")}`;
}).join("")}Z`;
export const LOGO_B_TRANSFORM = `translate(${LOGO.centreX * 2} 0) scale(-1 1)`;

// Same outline for THREE.Shape, centred, y up, one unit tall.
export const traceLogoHalf = (shape, mirror) => {
  const place = (value, i) =>
    i % 2 === 0
      ? ((value - LOGO.centreX) * mirror) / LOGO.height
      : (LOGO.centreY - value) / LOGO.height;
  OUTLINE.forEach((step, i) => {
    const points = step.map(place);
    if (i === 0) shape.moveTo(...points);
    else if (points.length === 4) shape.quadraticCurveTo(...points);
    else shape.lineTo(...points);
  });
  shape.closePath();
  return shape;
};
