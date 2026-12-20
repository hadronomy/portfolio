// The eye centers turn on a sphere inside the 36px head.
const RADIUS = 13;
const EYE_ANGLE = 0.41;
const CENTER = Math.cos(EYE_ANGLE);
const OFFSET = Math.sin(EYE_ANGLE);
const CAMERA_DISTANCE = 4;
const YAW = 0.64;
const PITCH = 0.49;

/** Project a gaze in the unit disc to offsets in CSS pixels and roll in radians. */
export function projectEye(side: -1 | 1, horizontal: number, vertical: number) {
  const x = Math.sin(horizontal * YAW);
  const y = Math.sin(vertical * PITCH);
  const z = Math.sqrt(1 - x * x - y * y);

  // Turn the line between the eyes with the head, keeping it tangent to
  // the sphere. Its slope also tells each eye how far to lean.
  const rightX = 1 - (x * x) / (1 + z);
  const rightY = (-x * y) / (1 + z);
  const offset = side * OFFSET;
  const depth = z * CENTER - x * offset;

  // A camera four radii in front of the surface gives the far eye depth.
  // Keep the eye rounded even when its center nears the silhouette.
  const scale = CAMERA_DISTANCE / (CAMERA_DISTANCE + 1 - depth);
  return {
    x: RADIUS * (x * CENTER + rightX * offset) * scale,
    y: RADIUS * (y * CENTER + rightY * offset) * scale,
    roll: Math.atan2(rightY, rightX),
    scaleX: scale * (0.8 + 0.2 * depth),
    scaleY: scale,
  };
}
